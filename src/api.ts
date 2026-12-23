// 呼叫 PME 後端。面板在 PME 的 /grafana/ 底下執行，與 /api 同網址，瀏覽器會自動帶登入 cookie
import { Draft, HistoryItem, Row, TablesResponse } from './types';

const BASE = '/api/energy-edit';

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let resp: Response;
  try {
    resp = await fetch(BASE + path, {
      ...init,
      credentials: 'same-origin',
      headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
    });
  } catch {
    throw new Error('無法連線到 PME');
  }
  if (resp.ok) {
    return resp.json();
  }
  if (resp.status === 401) {
    throw new Error('登入已逾時，請重新登入 PME');
  }
  const detail = await resp
    .json()
    .then((b) => b?.detail)
    .catch(() => null);
  throw new Error(typeof detail === 'string' ? detail : `PME 回應錯誤（${resp.status}）`);
}

const rowsPath = (table: string) => `/tables/${encodeURIComponent(table)}/rows`;

export const getTables = () => call<TablesResponse>('/tables');

export function getRows(table: string, limit: number, start?: string, end?: string) {
  const q = new URLSearchParams({ limit: String(limit) });
  if (start && end) {
    q.set('start', start);
    q.set('end', end);
  }
  return call<Row[]>(`${rowsPath(table)}?${q}`);
}

export const insertRow = (table: string, values: Row) =>
  call<Row>(rowsPath(table), { method: 'POST', body: JSON.stringify({ values }) });

export const updateRow = (table: string, draft: Draft) =>
  call<Row>(rowsPath(table), { method: 'PATCH', body: JSON.stringify(draft) });

export const HISTORY_PAGE = 50;
export const getHistory = (table: string, before?: number) =>
  call<HistoryItem[]>(
    `/tables/${encodeURIComponent(table)}/history?limit=${HISTORY_PAGE}${before ? `&before=${before}` : ''}`
  );
