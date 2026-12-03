# 主站結構、原版保留與改版維護

更新：2026-12-01。正式維護版次為 2.1.0；`dist/index.html` 為工程工作台，`dist/library.html` 提供深色知識庫、履歷與作品閱讀，原 1.1.1 入口保留於 `dist/classic.html`。所有前端資源仍可在本機直接修改，不需安裝前端套件或執行建置。

## 先找到修改位置

| 想改什麼 | 檔案／欄位 |
| --- | --- |
| 姓名、職稱、簡介、Email、GitHub、LINE | `dist/data/site.js` 的 `profile` |
| 網站名稱 | `dist/data/site.js` 的 `siteName` |
| 新版Logo、導覽名稱／順序／網址、聯絡入口 | `dist/data/header.js` 的 `brandImage`、`navigation`、`contact` |
| 頁尾短句、版權設定、GitHub與原版入口 | `dist/data/footer.js` 的 `copyright`、`tagline`、`links`、`navigation` |
| 正式版次與日期 | `dist/data/version.js` 的 `version`、`updatedAt`、`summary` |
| 新版頁首頁尾HTML、metadata及舊hash轉址 | `dist/components/workbench-shell.js` |
| 新版固定內容、圖片與增加工具入口 | `dist/index.html` |
| 新版資料綁定、手機選單與工具網址 | `dist/workbench/content.js` |
| 新版深色外觀、字級、手機版及選框 | `dist/workbench/styles.css` |
| 新版組裝動畫、鍵盤、速度與跟隨 | `dist/workbench/motion.js` |
| 知識庫、作品及履歷的頁面結構 | `dist/library.html` |
| 搜尋、分類、完整閱讀與履歷資料輸出 | `dist/workbench/library.js` |
| 閱讀頁深色／手機外觀與白底列印 | `dist/workbench/library.css` |
| 作品、工具、筆記與履歷共用資料 | `dist/content.js` |
| 原版切頁、搜尋、詳情與履歷列印 | `dist/app.js` |
| 原版外觀及列印 | `dist/styles.css`、`studio.css`、`tools.css`、`work.css` |
| 原版頁首頁尾元件 | `dist/components/header.js`、`footer.js`、`site-shell.js` |
| 品牌原稿與重新匯出 | `dist/assets/brand/louis-li-mark.svg`；見 [品牌文件](brand-logo.md) |

`SITE_CONTENT.profile` 仍引用 `SITE_SETTINGS.profile`，沒有另一份姓名或聯絡資料。工具的表單、計算核心、資料來源與手機介面各自在 `dist/tools/`，不由主站頁首頁尾元件接管。

## 檔案分層

```text
dist/
├─ index.html                   正式工作台，保留靜態後備內容
├─ library.html                 深色知識庫、履歷、作品列表與閱讀頁
├─ workbench/
│  ├─ styles.css                首頁與閱讀頁共用深色基礎、首頁手機版與動畫層
│  ├─ content.js               首頁資料綁定與手機選單
│  ├─ motion.js                首頁組裝演示，不在閱讀頁載入
│  ├─ library.js               閱讀頁四個view、搜尋、分類、返回與列印
│  └─ library.css              閱讀頁桌機／手機版及白底列印
├─ data/                        site.js／header.js／footer.js／version.js
├─ components/
│  ├─ shared.js                 共用文字、連結及本機資源處理
│  ├─ workbench-shell.js        新版外框、版次及舊網址相容
│  └─ header.js／footer.js／site-shell.js 原版外框
├─ content.js                   兩版共用內容資料
├─ classic.html                 原版入口、知識庫、詳情及履歷
├─ versions/1.1.1/
│  ├─ header.js                 原版凍結導覽與藍版Logo設定
│  └─ version.js                原版凍結1.1.1版次
├─ app.js及原CSS                 原版行為與外觀
├─ assets/                      共用配色、照片、圖示與截圖
├─ tools/                       三個既有小工具
└─ experiments/assembly/        升版前的獨立概念預覽
```

正式工作台的defer順序為data → content → shared → workbench-shell → workbench/content → workbench/motion。外框先完成掛載，再由動畫擷取演出圖層。不要把原版的site-shell／app與新工作台同時初始化。

閱讀頁的 defer 順序則為 `data/` → 頂層 `content.js` → `components/shared.js` → `components/workbench-shell.js` → `workbench/library.js`，不載入首頁的 `workbench/content.js`、`motion.js` 或原版 `app.js`。先掛載外框，再由閱讀頁綁定手機選單及內容事件，避免重複處理同一次點擊。

原版classic沿用舊CSS、site-shell與app，改讀 `versions/1.1.1/header.js`、`version.js`。凍結範圍是原版HTML與這兩份設定；其他舊資源保留，作品、工具、個人資料及共用頁尾仍可隨專案維護。classic是可用的原版入口，不等於完整不可變快照。

## 導覽與舊分享網址

新版 `data/header.js` 的每個導覽項目可明確設定 `href`：

```js
{ id: 'tools', label: '小工具', href: '#tools' }
{ id: 'notes', label: '技術筆記', href: 'library.html#notes' }
```

首頁的 `#work`、`#tools` 是同頁段落，`#home` 是主視覺。舊 `#notes`／`#notes/<id>`、`#resume`、`#work/<id>` 由 workbench-shell 轉往 library 的相同 hash。閱讀頁本身不再觸發轉址，避免重載迴圈；案例與筆記 id 保持穩定。

`library.html` 使用 `data-page="library"` 識別閱讀情境，四個 `.library-view` 分別為 `notes`、`work`、`resume`、`detail`。知識與作品詳情仍使用 `#notes/<id>`、`#work/<id>`，不增加另一套條目 ID；無效 ID 或損壞編碼顯示找不到內容，不保留上一份文章。頁首的知識／作品／履歷在本頁切換，其餘入口回 `index.html` 對應段落。

知識搜尋由 `workbench/library.js` 對標題、分類、介紹、標籤與全文執行 NFKC、大小寫及多詞 AND 篩選，再與分類取交集。`#notes?q=…&category=…` 保存列表條件；輸入時使用 `replaceState`，開詳情才新增 hash 歷史。文章返回與瀏覽器返回／前進會恢復條件、捲動及可見的原入口焦點；從主導覽重新進入清單則依該網址顯示條件。這些狀態不寫入另一份 localStorage 資料。

履歷在初始化時已填入，列印前再同步資料。`library.css` 的 print 規則僅顯示履歷，採白底黑字並隱藏導覽與操作；螢幕維持深色。履歷資料以 `resume.employment`、`background`、`projectOrder` 與 `skillGroups` 分欄維護，作品內容仍共用 `projects`。未確認的年資、經歷及分工整理於審稿回覆，公開履歷不顯示內部待補清單。實際列印結果見 `QA.md`。

導覽的 `visible:false` 只隱藏入口，不刪除既有內容或相容網址。新增新版段落時需同步新增正式HTML的id；新增原版功能頁時需調整classic及app，不能只加一個選單項目。

`data/footer.js` 的外部連結用 `profileKey` 引用共用profile，站內入口放 `navigation`。網址不散落複製到另一份個人資料。版權起始年仍為2026；原版與新版的顯示格式分別由各自外框元件處理。

## 完整改版前備份

已建立完整ZIP，共231項：

`C:\Users\Louis\Desktop\CWLI\backups\personal-site-1.1.1-2026-12-01.zip`

SHA-256：

`C310288267EA99618049AF2FA38B3EC69AE2B5691FEDD8395F935B88D5DD9D00`

Git備份tag：`backup/v1.1.1-before-workbench-2026-12-01`，提交 `4c68fcb01f0400d291d173a72dfe858c2d1e77cd`。ZIP與tag用於取得完整升版前狀態，與站內classic入口的用途不同；不以刪除舊資料夾管理版本。

## 修改與發布流程

1. 修改對應data、HTML或元件，儲存後用 `node scripts/preview.mjs` 預覽。
2. 執行 `node scripts/check-workbench.mjs`、`node scripts/check-library.mjs`、`node scripts/check-site-shell.mjs`、`node scripts/check-brand-icons.mjs` 及工具檢查；另驗桌機／手機、搜尋、分類、返回焦點、分享網址與列印操作。
3. 同步 `data/version.js`、根目錄 `CHANGELOG.md` 與 `QA.md`；QA只記已執行結果，保留每次歷史紀錄。
4. 用 Git 建立繁體中文提交，再沿既有 GitHub Pages 流程發布。2.1.0 的本機核對已完成；本輪對應提交、部署終態及線上檔案核對結果保存於 `.preview/library-v2.1-release.json`。原 `.preview/workbench-v2-release.json` 保留為 2.0 歷史，不當作本輪證據。

`schemaVersion:1` 是資料格式版本，不是網站 2.1.0 版號。新版版本資訊由 `window.SITE_VERSION` 與 `<html data-site-version>` 查詢；classic保留自己的1.1.1metadata，不在頁面新增版本徽章。首頁與閱讀頁的共用 header／footer／version 及外框腳本以 `?v=2.1.0` 識別本輪資源，版次更新時需同步 HTML 引用。

Manifest的 `id: './'`、`scope: './'`、`start_url: './index.html#home'` 保持不變，圖示改用深色I3版本網址。沒有新增Service Worker或宣稱整站離線快取；既有手機捷徑的系統圖示更新仍需與本機檔案驗證分開記錄。
