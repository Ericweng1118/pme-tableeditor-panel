# PME 資料表編輯（Grafana 面板）

在儀表板上直接新增、修改資料表內容。需要搭配 PME 後端（或提供相同 API 的服務），面板本身不連資料庫。

- 讀寫都走與 Grafana **同網址**的 `/api/energy-edit`，登入身分由瀏覽器 cookie 帶入。
- 可以寫入的人只由後端決定；面板沒有刪除功能。
- 點格子修改，儲存前列出「舊值 → 新值」確認；別人先改過的格子不會被覆蓋。
- 點欄名排序，點漏斗圖示可選排序方向與篩選（包含文字、只看空白、只看有值），只作用在已載入的資料；有未儲存修改的列不會因篩選而隱藏。
- 工具列的「修改記錄」列出誰在何時改了什麼（後端允許時才顯示）。

需要 Grafana 12 以上。面板未經 Grafana 官方簽章。

## 安裝

在 Grafana 容器設定兩個環境變數（`<版本>` 換成 [Releases](https://github.com/Ericweng1118/pme-tableeditor-panel/releases) 上的版本號），啟動時自動下載安裝：

```yaml
GF_PLUGINS_PREINSTALL: pme-tableeditor-panel@<版本>@https://github.com/Ericweng1118/pme-tableeditor-panel/releases/download/v<版本>/pme-tableeditor-panel-<版本>.zip
GF_PLUGINS_ALLOW_LOADING_UNSIGNED_PLUGINS: pme-tableeditor-panel
```

不能連外網時，把 zip 解壓到 Grafana 的 plugins 目錄（`/var/lib/grafana/plugins/`）後重啟。

## 面板設定

| 項目 | 說明 |
|---|---|
| 資料表 | 清單由後端提供 |
| 顯示欄位 | 不選 = 全部；主鍵一定顯示 |
| 最多筆數 | 由新到舊，上限 500 |
| 跟隨儀表板時間範圍 | 只對主鍵是日期的資料表有效 |

## 後端 API

儲存格一律是字串或 `null`。錯誤回應為 `{"detail": "給使用者看的訊息"}`。

| 方法與路徑（前綴 `/api/energy-edit`） | 內容 |
|---|---|
| `GET /tables` | `{can_write, can_history, tables: [{name, comment, key, columns: [{name, type, not_null, has_default, generated, comment}], date_key, month_key}]}` |
| `GET /tables/{table}/rows?limit=&start=&end=` | 列陣列，主鍵新到舊；`start` / `end` 為 `YYYY-MM-DD` |
| `POST /tables/{table}/rows` | body `{values}`，回傳新增後的整列；主鍵重複回 409 |
| `PATCH /tables/{table}/rows` | body `{key, original, changes}`，回傳修改後的整列；原值不符回 409 |
| `GET /tables/{table}/history?limit=&before=` | `[{id, ts, username, action: "insert"\|"update", detail: {key, values \| changes}}]`，新到舊 |

## 開發

需要 Node.js 22.18 以上。

```bash
npm ci
npm run typecheck
npm run dev     # 監看並輸出到 dist/
npm run build   # 正式建置
```

`.config/` 由 `@grafana/create-plugin` 產生，不要直接改。

## 發版

1. `npm version <版本> --no-git-tag-version`，更新 `CHANGELOG.md` 後 commit。
2. `git tag v<版本> && git push origin main v<版本>`。
3. GitHub Actions 建置並在 Releases 附上 zip 與 SHA256。

## 授權

Apache-2.0
