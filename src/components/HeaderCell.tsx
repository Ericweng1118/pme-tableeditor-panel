// 表頭：點欄名排序，點漏斗篩選
import React from 'react';
import { cx } from '@emotion/css';
import { Button, Icon, Input, RadioButtonGroup, Toggletip } from '@grafana/ui';
import { isNumeric } from '../cells';
import { Column } from '../types';
import { BlankFilter, ColumnFilter, isActive, NO_FILTER, Sort } from '../view';
import { Styles } from './styles';

const BLANK_OPTIONS: Array<{ label: string; value: BlankFilter }> = [
  { label: '全部', value: 'all' },
  { label: '只看空白', value: 'blank' },
  { label: '只看有值', value: 'filled' },
];

interface Props {
  column: Column;
  sort: Sort | null;
  filter?: ColumnFilter;
  styles: Styles;
  onSort: () => void;
  onFilter: (f: ColumnFilter) => void;
}

export function HeaderCell({ column: c, sort, filter = NO_FILTER, styles, onSort, onFilter }: Props) {
  const sorted = sort?.column === c.name ? (sort.desc ? 'descending' : 'ascending') : 'none';
  const active = isActive(filter);
  return (
    <th aria-sort={sorted} className={cx(isNumeric(c) && styles.num)}>
      <span className={styles.header}>
        <button
          type="button"
          className={styles.headerButton}
          title={`${c.comment ?? c.name}（${c.type}）\n點擊排序：升冪 → 降冪 → 恢復預設`}
          onClick={onSort}
        >
          {c.name}
          {sorted !== 'none' && <Icon name={sorted === 'descending' ? 'arrow-down' : 'arrow-up'} size="sm" />}
        </button>
        <Toggletip
          placement="bottom-start"
          closeButton={false}
          fitContent
          content={
            // 避免在篩選框打字觸發 Grafana 的快捷鍵；Esc 要放行才能關閉
            <div className={styles.filter} onKeyDown={(e) => e.key !== 'Escape' && e.stopPropagation()}>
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
            className={cx(styles.headerButton, active ? styles.filterOn : styles.filterOff)}
            title={active ? '篩選中' : '篩選'}
            aria-label={`篩選 ${c.name}${active ? '（篩選中）' : ''}`}
          >
            <Icon name="filter" size="sm" />
          </button>
        </Toggletip>
      </span>
    </th>
  );
}
