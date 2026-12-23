import { PanelPlugin } from '@grafana/data';
import { ColumnsOption, TableOption } from './components/OptionEditors';
import { TableEditorPanel } from './components/TableEditorPanel';
import { PanelOptions } from './types';

export const plugin = new PanelPlugin<PanelOptions>(TableEditorPanel).setPanelOptions((builder) =>
  builder
    .addCustomEditor({
      id: 'table',
      path: 'table',
      name: '資料表',
      description: '清單由後端資料庫帳號的授權決定',
      editor: TableOption,
      defaultValue: '',
    })
    .addCustomEditor({
      id: 'columns',
      path: 'columns',
      name: '顯示欄位',
      description: '不選 = 全部；主鍵一定顯示',
      editor: ColumnsOption,
      defaultValue: [],
    })
    .addNumberInput({
      path: 'limit',
      name: '最多筆數',
      description: '由新到舊，上限 500',
      defaultValue: 50,
      settings: { min: 1, max: 500, integer: true },
    })
    .addBooleanSwitch({
      path: 'useTimeRange',
      name: '跟隨儀表板時間範圍',
      description: '只對主鍵是日期的資料表有效',
      defaultValue: false,
    })
);
