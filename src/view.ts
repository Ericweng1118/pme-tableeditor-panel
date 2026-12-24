// 表頭排序與篩選（純函式）：只作用在已載入的資料列
import { display, isNumeric, parse } from './cells';
import { Cell, Column, Row, TableInfo } from './types';

export interface Sort {
  column: string;
  desc: boolean;
}
export type BlankFilter = 'all' | 'blank' | 'filled';
export interface ColumnFilter {
  text: string;
  blank: BlankFilter;
}
export type Filters = Record<string, ColumnFilter>;

export const NO_FILTER: ColumnFilter = { text: '', blank: 'all' };
export const isActive = (f?: ColumnFilter) => !!f && (f.blank !== 'all' || f.text.trim() !== '');

const isBlank = (v: Cell | undefined) => v == null || v === '';

/** 升冪 → 降冪 → 恢復預設順序 */
export function nextSort(sort: Sort | null, column: string): Sort | null {
  if (sort?.column !== column) {
    return { column, desc: false };
  }
  return sort.desc ? null : { column, desc: true };
}

function matches(t: TableInfo, c: Column, row: Row, f: ColumnFilter): boolean {
  const v = row[c.name];
  if (f.blank !== 'all' && isBlank(v) !== (f.blank === 'blank')) {
    return false;
  }
  // 與輸入儲存格相同的規則：數字欄可以貼上有千分位的數字
  const text = parse(c, f.text);
  return text === null || display(t, c, v).toLowerCase().includes(text.toLowerCase());
}

function compare(c: Column, a: string, b: string): number {
  if (isNumeric(c)) {
    const [x, y] = [Number(a), Number(b)];
    return x < y ? -1 : x > y ? 1 : 0;
  }
  return a.localeCompare(b, 'zh-Hant', { numeric: true });
}

/**
 * 依「已儲存的值」篩選與排序，未儲存的修改不影響順序，填寫時列才不會跳動。
 * keep：不論是否符合篩選都要留著的列（有未儲存修改的）。
 */
export function viewRows(
  t: TableInfo,
  columns: Column[],
  rows: Row[],
  sort: Sort | null,
  filters: Filters,
  keep: (row: Row) => boolean
): Row[] {
  const active = columns.filter((c) => isActive(filters[c.name]));
  const result = rows.filter((r) => keep(r) || active.every((c) => matches(t, c, r, filters[c.name])));
  const by = sort && columns.find((c) => c.name === sort.column);
  if (!by) {
    return result;
  }
  // 沒有大小可比的值（空白、NaN）不論升降冪都排最後
  const last = (v: Cell | undefined) => isBlank(v) || (isNumeric(by) && Number.isNaN(Number(v)));
  return result.sort((ra, rb) => {
    const [a, b] = [ra[by.name], rb[by.name]];
    if (last(a) || last(b)) {
      return Number(last(a)) - Number(last(b));
    }
    return compare(by, a!, b!) * (sort.desc ? -1 : 1);
  });
}
