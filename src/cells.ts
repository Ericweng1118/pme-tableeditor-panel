// 儲存格的顯示與輸入轉換（純函式）
import { Cell, Column, Row, TableInfo } from './types';

const NUMERIC = /^(double precision|real|numeric|bigint|integer|smallint)/;
const THOUSANDS = /^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/;

export const isNumeric = (c: Column) => NUMERIC.test(c.type);
export const isJson = (c: Column) => c.type === 'json' || c.type === 'jsonb';

export const rowId = (t: TableInfo, row: Row) => JSON.stringify(t.key.map((k) => row[k]));

export function display(t: TableInfo, c: Column, v: Cell | undefined): string {
  if (v == null) {
    return '';
  }
  return t.month_key === c.name ? v.slice(0, 7) : v;
}

/** 輸入文字 → 儲存值：空白 = NULL（不是 0）；數字去掉從 Excel 貼上的千分位逗號 */
export function parse(c: Column, text: string): Cell {
  const v = text.trim();
  if (!v) {
    return null;
  }
  return isNumeric(c) && THOUSANDS.test(v) ? v.replace(/,/g, '') : v;
}

export function inputType(t: TableInfo, c: Column): string {
  if (t.month_key === c.name) {
    return 'month';
  }
  return c.type === 'date' ? 'date' : 'text';
}

/** 新增一筆時預填的日期：目前最新一筆的下一天 / 下個月 */
export function nextKey(t: TableInfo, rows: Row[]): Row {
  const k = t.date_key;
  const last = k && rows[0]?.[k];
  const m = last && /^(\d{4})-(\d{2})-(\d{2})/.exec(last);
  if (!k || !m) {
    return {};
  }
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  // 用 UTC 計算，避免瀏覽器時區把日期往前推一天
  const next = t.month_key === k ? new Date(Date.UTC(y, mo, 1)) : new Date(Date.UTC(y, mo - 1, d + 1));
  return { [k]: next.toISOString().slice(0, t.month_key === k ? 7 : 10) };
}
