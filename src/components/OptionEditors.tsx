// 面板設定：資料表、欄位下拉選單（選項來自 PME）
import React, { useEffect, useState } from 'react';
import { StandardEditorProps } from '@grafana/data';
import { MultiSelect, Select } from '@grafana/ui';
import { getTables } from '../api';
import { PanelOptions, TableInfo } from '../types';

function useTables() {
  const [tables, setTables] = useState<TableInfo[]>();
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    getTables()
      .then((r) => alive && setTables(r.tables))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);
  return { tables, error };
}

export function TableOption({ value, onChange }: StandardEditorProps<string>) {
  const { tables, error } = useTables();
  return (
    <Select
      aria-label="資料表"
      value={value || null}
      isLoading={!tables && !error}
      placeholder={error || '選擇資料表'}
      options={(tables ?? []).map((t) => ({ label: t.name, value: t.name, description: t.comment ?? undefined }))}
      onChange={(o) => onChange(o?.value ?? '')}
    />
  );
}

export function ColumnsOption({ value, onChange, context }: StandardEditorProps<string[], unknown, PanelOptions>) {
  const { tables, error } = useTables();
  const table = tables?.find((t) => t.name === context.options?.table);
  const names = new Set(table?.columns.map((c) => c.name));
  return (
    <MultiSelect
      aria-label="顯示欄位"
      // 換資料表後，舊表的欄位不再列出
      value={(value ?? []).filter((c) => names.has(c))}
      placeholder={error || '全部欄位'}
      options={(table?.columns ?? [])
        .filter((c) => !table?.key.includes(c.name))
        .map((c) => ({ label: c.name, value: c.name, description: c.comment ?? undefined }))}
      onChange={(items) => onChange(items.map((i) => i.value!))}
    />
  );
}
