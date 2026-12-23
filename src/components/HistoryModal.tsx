// 修改記錄：這張表經面板新增 / 修改的內容，新到舊
import React, { useCallback, useEffect, useState } from 'react';
import { dateTimeFormat } from '@grafana/data';
import { Alert, Button, Modal, useStyles2 } from '@grafana/ui';
import { getHistory, HISTORY_PAGE } from '../api';
import { display } from '../cells';
import { Cell, HistoryItem, TableInfo } from '../types';
import { getStyles } from './styles';

interface Props {
  table: TableInfo;
  timeZone: string;
  onClose: () => void;
}

export function HistoryModal({ table, timeZone, onClose }: Props) {
  const styles = useStyles2(getStyles);
  const [items, setItems] = useState<HistoryItem[]>();
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(
    async (before?: number) => {
      setLoading(true);
      try {
        const page = await getHistory(table.name, before);
        setItems((prev) => (before ? [...(prev ?? []), ...page] : page));
        setMore(page.length === HISTORY_PAGE);
        setError('');
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setLoading(false);
      }
    },
    [table.name]
  );
  useEffect(() => {
    load();
  }, [load]);

  // 欄位可能後來被改名或刪除，找不到時照原文顯示
  const show = (name: string, v: Cell | undefined) => {
    const c = table.columns.find((x) => x.name === name);
    return (c ? display(table, c, v) : v) || '（空白）';
  };

  return (
    <Modal title={`修改記錄：${table.name}`} isOpen onDismiss={onClose} className={styles.wide}>
      {error && <Alert severity="error" title={error} />}
      <div className={styles.history}>
        {items && items.length > 0 && (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>時間</th>
                <th>人員</th>
                <th>動作</th>
                <th>資料</th>
                <th>內容</th>
              </tr>
            </thead>
            <tbody>
              {items.map((h) => {
                const key = h.detail?.key ?? {};
                return (
                  <tr key={h.id}>
                    <td>{dateTimeFormat(h.ts, { format: 'YYYY-MM-DD HH:mm:ss', timeZone })}</td>
                    <td>{h.username}</td>
                    <td>{h.action === 'insert' ? '新增' : '修改'}</td>
                    <td>
                      {Object.entries(key)
                        .map(([k, v]) => show(k, v))
                        .join(' / ')}
                    </td>
                    <td className={styles.wrap}>
                      {Object.entries(h.detail?.changes ?? {}).map(([name, c]) => (
                        <div key={name}>
                          {name}：<del>{show(name, c.before)}</del> → <b>{show(name, c.after)}</b>
                        </div>
                      ))}
                      {Object.entries(h.detail?.values ?? {})
                        .filter(([name]) => !(name in key))
                        .map(([name, v]) => (
                          <div key={name}>
                            {name}：<b>{show(name, v)}</b>
                          </div>
                        ))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {items?.length === 0 && <div className={styles.muted}>還沒有修改記錄</div>}
        {!items && loading && <div className={styles.muted}>載入中…</div>}
      </div>
      <p className={styles.muted}>只包含經由這個面板的新增與修改，不含 pgAdmin 或其他程式的寫入。</p>
      <Modal.ButtonRow>
        {more && (
          <Button variant="secondary" disabled={loading} onClick={() => load(items?.[items.length - 1]?.id)}>
            載入更早的記錄
          </Button>
        )}
        <Button variant="secondary" fill="outline" onClick={onClose}>
          關閉
        </Button>
      </Modal.ButtonRow>
    </Modal>
  );
}
