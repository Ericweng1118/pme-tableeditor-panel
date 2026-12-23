export interface PanelOptions {
  table: string;
  /** 要顯示的欄位；空的 = 全部。主鍵一定顯示 */
  columns: string[];
  limit: number;
  useTimeRange: boolean;
}

/** 儲存格一律是文字（或 NULL），由 PostgreSQL 依欄位型別轉換，避免數字經過 JS 失真 */
export type Cell = string | null;
export type Row = Record<string, Cell>;

export interface Column {
  name: string;
  type: string;
  not_null: boolean;
  has_default: boolean;
  generated: boolean;
  comment: string | null;
}

export interface TableInfo {
  name: string;
  comment: string | null;
  key: string[];
  columns: Column[];
  /** 主鍵是日期時的欄名，可跟隨儀表板時間範圍 */
  date_key: string | null;
  /** 每月一筆的表：日期以 YYYY-MM 編輯 */
  month_key: string | null;
}

export interface TablesResponse {
  can_write: boolean;
  can_history: boolean;
  tables: TableInfo[];
}

/** 一筆未儲存的修改；original 是開始編輯時的值，後端用來判斷有沒有被別人改過 */
export interface Draft {
  key: Row;
  original: Row;
  changes: Row;
}

/** 一次新增或修改的記錄 */
export interface HistoryItem {
  id: number;
  ts: string;
  username: string;
  action: 'insert' | 'update';
  detail: {
    key?: Row;
    values?: Row;
    changes?: Record<string, { before: Cell; after: Cell }>;
  } | null;
}
