# 深色知識庫、履歷與作品閱讀頁

維護版次：2.1.0（2026-12-01）。正式入口為 `dist/library.html`；共用首頁的深色 I3、頁首、頁尾、字體與色彩。

## 檔案劃分

| 檔案 | 修改內容 |
| --- | --- |
| `dist/library.html` | 知識庫、作品、履歷與完整閱讀頁的語意結構 |
| `dist/workbench/library.css` | 桌機、手機、閱讀行長與白底列印版 |
| `dist/workbench/library.js` | 搜尋、分類、內容輸出、閱讀網址與手機選單 |
| `dist/components/workbench-shell.js` | 首頁／閱讀頁的頁首頁尾、導覽選取與舊網址接續 |
| `dist/data/site.js` | 姓名、職稱、聯絡方式等共用資料 |
| `dist/content.js` | 真實作品、知識範本、能力與履歷內容 |

## 入口與操作

- `library.html#notes`：搜尋與分類技術知識；清除條件後恢復全部條目。
- `library.html#notes/<id>`：完整筆記。條目維持「整理範本」狀態，不當作已驗證教學。
- `library.html#work`：作品列表。
- `library.html#work/<id>`：作品背景、參與範圍、方法、驗證與後續工作。
- `library.html#resume`：個人履歷及列印／另存 PDF。

閱讀頁提供返回列表的入口；瀏覽器返回會回到先前的搜尋狀態。手機分類列可左右捲動，內容改為單欄。履歷在螢幕使用深色，列印使用白底黑字並隱藏操作列。

舊首頁分享網址 `index.html#notes`、`#notes/<id>`、`#resume`、`#work/<id>` 會接到新版閱讀頁。首頁 `#work`、`#tools` 仍是工作台段落；藍版 `classic.html` 與原工具保持獨立。

## 驗證與備份

執行 `node scripts/check-library.mjs` 檢查正式程式的內容輸出、搜尋、分類、路由及列印事件；瀏覽器另行檢查實際手機排版、操作和分享網址。部署沿用 GitHub Pages，結果以對應提交為準。

2.0.0 完整備份：`C:\Users\Louis\Desktop\CWLI\backups\personal-site-2.0.0-before-library-2026-12-01.zip`。SHA-256：`CA42283F79F193CF4A498BB2976E3C335FA387B461920D9642A5635193F6BD97`。Git 標籤為 `backup/v2.0.0-before-dark-library-2026-12-01`，指向 `97bb3ee1fbdcc95725f52c479e1397cde573b851`。

先前 1.1.1 的 ZIP、標籤與 `classic.html` 都繼續保留；這次不覆寫任何既有備份。
