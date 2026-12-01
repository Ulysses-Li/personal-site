# 主站結構、原版保留與改版維護

更新：2026-12-01。正式維護版次為2.0.0；`dist/index.html` 為工程工作台，原1.1.1入口保留於 `dist/classic.html`。所有前端資源仍可在本機直接修改，不需安裝前端套件或執行建置。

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
| 作品、工具、筆記與履歷共用資料 | `dist/content.js` |
| 原版切頁、搜尋、詳情與履歷列印 | `dist/app.js` |
| 原版外觀及列印 | `dist/styles.css`、`studio.css`、`tools.css`、`work.css` |
| 原版頁首頁尾元件 | `dist/components/header.js`、`footer.js`、`site-shell.js` |
| 品牌原稿與重新匯出 | `dist/assets/brand/louis-li-mark.svg`；見 [品牌文件](brand-logo.md) |

`SITE_CONTENT.profile` 仍引用 `SITE_SETTINGS.profile`，沒有另一份姓名或聯絡資料。工具的表單、計算核心、資料來源與手機介面各自在 `dist/tools/`，不由主站頁首頁尾元件接管。

## 檔案分層

```text
dist/
├─ index.html                   2.0正式工作台，保留靜態後備內容
├─ workbench/                   styles.css／content.js／motion.js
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

原版classic沿用舊CSS、site-shell與app，改讀 `versions/1.1.1/header.js`、`version.js`。凍結範圍是原版HTML與這兩份設定；其他舊資源保留，作品、工具、個人資料及共用頁尾仍可隨專案維護。classic是可用的原版入口，不等於完整不可變快照。

## 導覽與舊分享網址

新版 `data/header.js` 的每個導覽項目可明確設定 `href`：

```js
{ id: 'tools', label: '小工具', href: '#tools' }
{ id: 'notes', label: '技術筆記', href: 'classic.html#notes' }
```

`#work`、`#tools` 在新版是同頁段落；`#home` 是新版hero。舊 `#notes`／`#notes/<id>`、`#resume`、`#work/<id>` 由workbench-shell轉往classic的相同hash。案例與筆記id保持穩定，不因版面改版重新命名。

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
2. 執行 `node scripts/check-workbench.mjs`、`node scripts/check-site-shell.mjs`、`node scripts/check-brand-icons.mjs` 及工具檢查；有動畫或導覽修改時，另驗桌機／手機、鍵盤焦點、暫停／重播／完成、減少動態及原版深連結。
3. 同步 `data/version.js`、根目錄 `CHANGELOG.md` 與 `QA.md`；QA只記已執行結果，保留每次歷史紀錄。
4. 用Git建立繁體中文提交，再沿既有GitHub Pages流程發布。2.0部署結果以GitHub Actions對應提交為準，線上核對另存 `.preview/workbench-v2-release.json`。

`schemaVersion:1` 是資料格式版本，不是網站2.0.0版號。新版版本資訊由 `window.SITE_VERSION` 與 `<html data-site-version>` 查詢；classic保留自己的1.1.1metadata，不在頁面新增版本徽章。

Manifest的 `id: './'`、`scope: './'`、`start_url: './index.html#home'` 保持不變，圖示改用深色I3版本網址。沒有新增Service Worker或宣稱整站離線快取；既有手機捷徑的系統圖示更新仍需與本機檔案驗證分開記錄。
