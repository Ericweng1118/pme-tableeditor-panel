import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cx } from '@emotion/css';
import { dateTimeFormat, PanelProps } from '@grafana/data';
import { Alert, Button, Modal, useStyles2 } from '@grafana/ui';
import { getRows, getTables, insertRow, updateRow } from '../api';
import { display, inputType, isJson, isNumeric, nextKey, parse, rowId } from '../cells';
import { Column, Draft, PanelOptions, Row, TableInfo, TablesResponse } from '../types';
import { Filters, isActive, nextSort, Sort, viewRows } from '../view';
import { EditCell } from './EditCell';
import { HeaderCell } from './HeaderCell';
import { HistoryModal } from './HistoryModal';
import { getStyles } from './styles';

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function TableEditorPanel({ options, timeRange, timeZone }: PanelProps<PanelOptions>) {
  const [info, setInfo] = useState<TablesResponse>();
  const [error, setError] = useState('');
  useEffect(() => {
    getTables()
      .then(setInfo)
      .catch((e) => setError(message(e)));
  }, []);

  if (error) {
    return <Alert severity="error" title={error} />;
  }
  if (!info) {
    return <div>載入中…</div>;
  }
  if (!options.table) {
    return <Alert severity="info" title="請在面板設定選擇資料表" />;
  }
  const table = info.tables.find((t) => t.name === options.table);
  if (!table) {
    return <Alert severity="warning" title={`資料表「${options.table}」不存在或未開放編輯`} />;
  }
  const follow = options.useTimeRange && table.date_key;
  const day = (t: PanelProps['timeRange']['from']) => dateTimeFormat(t, { format: 'YYYY-MM-DD', timeZone });
  return (
    <Editor
      key={table.name} // 換表時整個重來，不把草稿帶到另一張表
      table={table}
      canWrite={info.can_write}
      canHistory={info.can_history}
      timeZone={timeZone}
      columns={options.columns}
      limit={options.limit}
      start={follow ? day(timeRange.from) : undefined}
      end={follow ? day(timeRange.to) : undefined}
      tick={timeRange.to.valueOf()}
    />
  );
}

interface EditorProps {
  table: TableInfo;
  canWrite: boolean;
  canHistory: boolean;
  timeZone: string;
  columns?: string[];
  limit: number;
  start?: string;
  end?: string;
  /** 儀表板重新整理時會變，用來觸發重新讀取 */
  tick: number;
}

function Editor({ table, canWrite, canHistory, timeZone, columns, limit, start, end, tick }: EditorProps) {
  const styles = useStyles2(getStyles);
  const [rows, setRows] = useState<Row[]>();
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [added, setAdded] = useState<Row | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [sort, setSort] = useState<Sort | null>(null);
  const [filters, setFilters] = useState<Filters>({});

  const changeCount = Object.values(drafts).reduce((n, d) => n + Object.keys(d.changes).length, 0);
  const dirty = changeCount > 0 || added !== null;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const requestNo = useRef(0);

  const load = useCallback(async () => {
    const no = ++requestNo.current;
    try {
      const data = await getRows(table.name, limit, start, end);
      // 只採用最後一次請求的結果，避免較慢的舊回應蓋掉新的
      if (no === requestNo.current) {
        setRows(data);
        setError('');
      }
    } catch (e) {
      if (no === requestNo.current) {
        setError(message(e));
      }
    }
  }, [table.name, limit, start, end]);

  // 有未儲存內容時不自動重新讀取；儲存或放棄後會再讀一次
  useEffect(() => {
    if (!dirtyRef.current) {
      load();
    }
  }, [load, tick]);

  useEffect(() => {
    if (!dirty) {
      return;
    }
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const shown = useMemo(() => {
    const picked = new Set((columns ?? []).filter((n) => table.columns.some((c) => c.name === n)));
    return table.columns.filter((c) => !picked.size || picked.has(c.name) || table.key.includes(c.name));
  }, [columns, table]);

  const visible = useMemo(
    () => rows && viewRows(table, shown, rows, sort, filters, (r) => rowId(table, r) in drafts),
    [table, shown, rows, sort, filters, drafts]
  );
  const filtering = shown.some((c) => isActive(filters[c.name]));

  const edit = (row: Row, c: Column, text: string) => {
    const id = rowId(table, row);
    const value = parse(c, text);
    setSaved('');
    setDrafts((prev) => {
      const old = prev[id] ?? { key: Object.fromEntries(table.key.map((k) => [k, row[k]])), original: {}, changes: {} };
      const original = { ...old.original };
      const changes = { ...old.changes };
      const base = c.name in original ? original[c.name] : row[c.name];
      if (value === base) {
        delete original[c.name]; // 改回原值 = 沒有變更
        delete changes[c.name];
      } else {
        original[c.name] = base;
        changes[c.name] = value;
      }
      const next = { ...prev, [id]: { ...old, original, changes } };
      if (!Object.keys(changes).length) {
        delete next[id];
      }
      return next;
    });
  };

  const discard = () => {
    setDrafts({});
    setAdded(null);
    setError('');
    load();
  };

  const save = async () => {
    setSaving(true);
    const errors: string[] = [];
    let done = 0;
    // 逐筆送出：成功的移除草稿，失敗的留著讓使用者修正
    for (const [id, d] of Object.entries(drafts)) {
      try {
        const row = await updateRow(table.name, d);
        done++;
        // 直接換成後端回傳的新內容，避免重新讀取完成前閃回舊值
        setRows((prev) => prev?.map((r) => (rowId(table, r) === id ? row : r)));
        setDrafts((prev) => {
          const { [id]: _, ...rest } = prev;
          return rest;
        });
      } catch (e) {
        errors.push(`${keyText(d.key)}：${message(e)}`);
      }
    }
    if (added) {
      try {
        await insertRow(table.name, added);
        done++;
        setAdded(null);
      } catch (e) {
        errors.push(`新增：${message(e)}`);
      }
    }
    setSaving(false);
    setConfirming(false);
    if (done) {
      await load();
    }
    setSaved(done ? `已儲存 ${done} 筆` : '');
    setError(errors.join('\n'));
  };

  const keyText = (row: Row) =>
    table.columns
      .filter((c) => table.key.includes(c.name))
      .map((c) => display(table, c, row[c.name]))
      .join(' / ');
  const columnOf = (name: string) => table.columns.find((c) => c.name === name)!;
  const shownValue = (name: string, v: string | null) => display(table, columnOf(name), v) || '（空白）';

  return (
    <div className={styles.root}>
      <div className={styles.bar}>
        <span className={styles.muted}>
          {table.name}
          {rows && (filtering ? `・顯示 ${visible?.length} / ${rows.length} 筆` : `・${rows.length} 筆`)}
          {!canWrite && '・只能檢視'}
        </span>
        {filtering && (
          <Button size="sm" variant="secondary" fill="text" icon="times" onClick={() => setFilters({})}>
            清除篩選
          </Button>
        )}
        <span className={styles.spacer} />
        <span role="status" className={styles.muted}>
          {dirty ? `未儲存：修改 ${changeCount} 格${added ? '、新增 1 筆' : ''}` : saved}
        </span>
        {canHistory && (
          <Button size="sm" variant="secondary" icon="history" onClick={() => setShowHistory(true)}>
            修改記錄
          </Button>
        )}
        {canWrite && (
          <>
            <Button
              size="sm"
              variant="secondary"
              icon="plus"
              disabled={!rows || added !== null}
              onClick={() => {
                setSaved('');
                setAdded(nextKey(table, rows ?? []));
              }}
            >
              新增一筆
            </Button>
            {dirty && (
              <>
                <Button size="sm" variant="secondary" fill="outline" onClick={discard}>
                  放棄變更
                </Button>
                <Button size="sm" onClick={() => setConfirming(true)}>
                  儲存…
                </Button>
              </>
            )}
          </>
        )}
        {!dirty && <Button size="sm" variant="secondary" icon="sync" tooltip="重新整理" aria-label="重新整理" onClick={load} />}
      </div>
      {error && (
        // 多包一層：Alert 自帶 flex-grow，直接放在直向 flex 裡會撐出大片空白
        <div>
          <Alert severity="error" title="未完成" onRemove={() => setError('')}>
            <div style={{ whiteSpace: 'pre-wrap' }}>{error}</div>
          </Alert>
        </div>
      )}
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              {shown.map((c) => (
                <HeaderCell
                  key={c.name}
                  column={c}
                  sort={sort}
                  filter={filters[c.name]}
                  styles={styles}
                  onSort={() => setSort((prev) => nextSort(prev, c.name))}
                  onFilter={(f) => setFilters((prev) => ({ ...prev, [c.name]: f }))}
                />
              ))}
            </tr>
          </thead>
          <tbody>
            {added && (
              <tr className={styles.newRow}>
                {shown.map((c) =>
                  c.generated ? (
                    <td key={c.name} className={styles.placeholder}>
                      自動
                    </td>
                  ) : (
                    <EditCell
                      key={c.name}
                      styles={styles}
                      label={`新增 ${c.name}`}
                      text={display(table, c, added[c.name])}
                      type={inputType(table, c)}
                      multiline={isJson(c)}
                      numeric={isNumeric(c)}
                      changed={false}
                      placeholder={c.has_default ? '自動' : c.not_null ? '必填' : undefined}
                      onCommit={(text) => setAdded((prev) => ({ ...prev, [c.name]: parse(c, text) }))}
                    />
                  )
                )}
              </tr>
            )}
            {visible?.map((row) => {
              const id = rowId(table, row);
              const changes = drafts[id]?.changes ?? {};
              return (
                <tr key={id}>
                  {shown.map((c) => {
                    const isKey = table.key.includes(c.name);
                    const text = display(table, c, c.name in changes ? changes[c.name] : row[c.name]);
                    if (!canWrite || isKey || c.generated) {
                      return (
                        <td key={c.name} title={text} className={cx(isNumeric(c) && styles.num, isKey && styles.key)}>
                          <span className={styles.text}>{text}</span>
                        </td>
                      );
                    }
                    return (
                      <EditCell
                        key={c.name}
                        styles={styles}
                        label={`${keyText(row)} ${c.name}`}
                        text={text}
                        type={inputType(table, c)}
                        multiline={isJson(c)}
                        numeric={isNumeric(c)}
                        changed={c.name in changes}
                        onCommit={(v) => edit(row, c, v)}
                      />
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows?.length === 0 && <div className={styles.muted}>這個範圍沒有資料</div>}
        {!!rows?.length && !visible?.length && <div className={styles.muted}>沒有符合篩選的資料</div>}
      </div>

      {showHistory && <HistoryModal table={table} timeZone={timeZone} onClose={() => setShowHistory(false)} />}

      <Modal title={`確認寫入 ${table.name}`} isOpen={confirming} onDismiss={() => !saving && setConfirming(false)}>
        <div className={styles.diff}>
          {Object.entries(drafts).map(([id, d]) => (
            <section key={id}>
              <h6>修改 {keyText(d.key)}</h6>
              <ul>
                {Object.keys(d.changes).map((name) => (
                  <li key={name}>
                    {name}：<del>{shownValue(name, d.original[name])}</del> → <b>{shownValue(name, d.changes[name])}</b>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {added && (
            <section>
              <h6>新增一筆</h6>
              <ul>
                {Object.entries(added)
                  .filter(([, v]) => v !== null)
                  .map(([name, v]) => (
                    <li key={name}>
                      {name}：<b>{shownValue(name, v)}</b>
                    </li>
                  ))}
              </ul>
            </section>
          )}
        </div>
        <Modal.ButtonRow>
          <Button variant="secondary" fill="outline" disabled={saving} onClick={() => setConfirming(false)}>
            返回修改
          </Button>
          <Button disabled={saving} onClick={save}>
            {saving ? '寫入中…' : '寫入資料庫'}
          </Button>
        </Modal.ButtonRow>
      </Modal>
    </div>
  );
}
