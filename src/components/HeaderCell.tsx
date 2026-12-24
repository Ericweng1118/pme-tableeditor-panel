// 表頭：點欄名排序；點漏斗可選排序方向與篩選
import React from 'react';
import { cx } from '@emotion/css';
import { Button, Icon, Input, RadioButtonGroup, Toggletip } from '@grafana/ui';
import { isNumeric } from '../cells';
import { Column } from '../types';
import { BlankFilter, ColumnFilter, isActive, nextSort, NO_FILTER, Sort } from '../view';
import { Styles } from './styles';

const BLANK_OPTIONS: Array<{ label: string; value: BlankFilter }> = [
  { label: '全部', value: 'all' },
  { label: '只看空白', value: 'blank' },
  { label: '只看有值', value: 'filled' },
];

type Direction = 'none' | 'ascending' | 'descending';
const SORT_OPTIONS: Array<{ label: string; value: Direction }> = [
  { label: '預設順序', value: 'none' },
  { label: '升冪 ↑', value: 'ascending' },
  { label: '降冪 ↓', value: 'descending' },
];
const SORT_ICON = { none: 'arrows-v', ascending: 'arrow-up', descending: 'arrow-down' } as const;

interface Props {
  column: Column;
  sort: Sort | null;
  filter?: ColumnFilter;
  styles: Styles;
  onSort: (sort: Sort | null) => void;
  onFilter: (f: ColumnFilter) => void;
}

export function HeaderCell({ column: c, sort, filter = NO_FILTER, styles, onSort, onFilter }: Props) {
  const sorted: Direction = sort?.column === c.name ? (sort.desc ? 'descending' : 'ascending') : 'none';
  const active = isActive(filter);
  return (
    <th aria-sort={sorted} className={cx(isNumeric(c) && styles.num)}>
      <span className={styles.header}>
        <button
          type="button"
          className={styles.headerButton}
          title={`${c.comment ?? c.name}（${c.type}）\n點擊排序：升冪 → 降冪 → 恢復預設`}
          onClick={() => onSort(nextSort(sort, c.name))}
        >
          {c.name}
          <Icon
            name={SORT_ICON[sorted]}
            size="sm"
            className={sorted === 'none' ? styles.iconOff : styles.iconOn}
          />
        </button>
        <Toggletip
          placement="bottom-start"
          closeButton={false}
          fitContent
          content={
            // 避免在篩選框打字觸發 Grafana 的快捷鍵；Esc 要放行才能關閉
            <div className={styles.filter} onKeyDown={(e) => e.key !== 'Escape' && e.stopPropagation()}>
              <RadioButtonGroup
                size="sm"
                aria-label={`${c.name} 排序`}
                options={SORT_OPTIONS}
                value={sorted}
                onChange={(d) => onSort(d === 'none' ? null : { column: c.name, desc: d === 'descending' })}
              />
              <Input
                aria-label={`${c.name} 包含文字`}
                placeholder="包含文字…"
                value={filter.text}
                onChange={(e) => onFilter({ ...filter, text: e.currentTarget.value })}
              />
              <RadioButtonGroup
                size="sm"
                options={BLANK_OPTIONS}
                value={filter.blank}
                onChange={(blank) => onFilter({ ...filter, blank })}
              />
              <Button size="sm" variant="secondary" disabled={!active} onClick={() => onFilter(NO_FILTER)}>
                清除此欄篩選
              </Button>
            </div>
          }
        >
          <button
            type="button"
            className={cx(styles.headerButton, active ? styles.iconOn : styles.iconOff)}
            title={active ? '篩選中' : '排序與篩選'}
            aria-label={`排序與篩選 ${c.name}${active ? '（篩選中）' : ''}`}
          >
            <Icon name="filter" size="sm" />
          </button>
        </Toggletip>
      </span>
    </th>
  );
}
