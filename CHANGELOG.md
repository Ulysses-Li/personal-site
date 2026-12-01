# 改版紀錄

本檔記錄可維護的網站版次，與 `dist/data/version.js` 同步。此前的完整修改紀錄保存在 Git；`1.0.0` 是首次建立此版次欄位，不代表此前沒有網站或 Git 版本。

## 2.1.1 — 2026-12-01

- 首頁名字旁的頭像恢復原圖色彩，並更新共用樣式的快取版號。

## 2.1.0 — 2026-12-01

- 新增 `library.html`，將技術知識庫、個人履歷、作品列表與詳情統一為工作台深色風格；資料仍共用 `data/site.js` 與 `content.js`。
- 知識搜尋保留關鍵字、分類及無結果狀態，筆記與作品改為可分享網址的完整閱讀頁；手機採單欄、較大的操作區域與清楚的返回入口。
- 履歷螢幕版採深色，列印／另存 PDF 保留白底黑字；不新增未確認的經歷、年份或成果。
- 共用頁首依首頁／閱讀頁調整連結，舊 `#notes`、`#resume`、`#work/<id>` 分享網址接到新版閱讀頁；`classic.html` 及 1.1.1 凍結設定保留。
- 升版前保存 2.0.0 完整 ZIP 與 `backup/v2.0.0-before-dark-library-2026-12-01` 標籤；線上部署結果以 GitHub Actions 的對應提交與本機發布驗證紀錄為準。

## 2.0.0 — 2026-12-01

- 將工程工作台升為正式 `dist/index.html`：深色大字、本人介紹、代表作品、三個既有工具與可選的多游標組裝演示；正式樣式、資料綁定及動畫分為 `workbench/styles.css`、`content.js`、`motion.js`。
- 新增 `components/workbench-shell.js`，沿用共用data/header、footer、version，處理新版頁首頁尾、版本metadata及舊hash相容。
- 原1.1.1入口保留為 `classic.html`，配合凍結的 `versions/1.1.1/header.js`、`version.js`；原版CSS、程式、資料與工具保留。
- 舊 `#notes`／`#notes/<id>`、`#resume`、`#work/<id>` 轉往classic相同hash；新版 `#work`／`#tools` 改為首頁段落，Manifest仍由 `index.html#home` 啟動，id與scope不變。
- I3維持原三層幾何，底色及負形改 `#101214`，正式圖示改用 `louis-li-i3-dark` 的SVG、六個PNG及ICO；原藍版 `louis-li-i3.*` 與完整藍底原稿 `louis-li-i3-blue-original.svg` 保留。
- 改版前已建立231項完整ZIP `personal-site-1.1.1-2026-12-01.zip`，及Git備份tag `backup/v1.1.1-before-workbench-2026-12-01`；路徑、SHA-256及提交碼見README與主站結構文件。
- 本機驗證結果記於QA；部署沿用 `lab.cwli.dev` 的GitHub Pages流程，以Actions對應提交為準。線上核對另存 `.preview/workbench-v2-release.json`，本機定版不等於部署成功。

## 1.1.1 — 2026-11-24

- 選定 I3「切角精修」為正式個人標誌，以白色 L、青色背片、藍色負形刻線三層構成；主切角 32、內切角 16，均為 45°。
- 正式頁首、favicon、Apple 圖示及 Manifest 改用 `louis-li-i3` 檔名；維護原稿、六尺寸 PNG 與舊路徑相容圖示繼續同步，降低沿用舊圖示快取的機會。
- 保留 A–L、I1／I2／I3 的全部提案原稿與比較頁；I3 標示「正式使用」，同步品牌維護說明。
- 提案過程依序保留 A–D、依 A／B 延伸的 E–H、依 G／H 延伸的 I–L，及 I 方向的對齊、小圖與切角精修；各稿保留 SVG／PNG，小尺寸預覽及精修 1024px 圖檔。
- 沿用 `lab.cwli.dev` 的 GitHub Pages 發布流程，加入品牌圖示與主站外框檢查；每次部署結果以 GitHub Actions 的對應提交為準。

## 1.1.0 — 2026-11-24

- 新增個人「雙 L 刀路」標誌，白色與青色幾何 L 對應 Louis Li，原稿為可編輯 SVG。
- 同步頁首、分頁圖示、iPhone 主畫面 PNG、ICO 與 Web App Manifest；安裝名稱由共用個人資料匯出。
- 提供 16、32、180、192、512、1024px 圖檔及免外部套件的 Windows 重新匯出工具。
- 新增圖示結構、尺寸與部署子目錄檢查，頁首保留文字後備與原有導覽。

## 1.0.0 — 2026-11-23

- 將主站頁首、頁尾的文字、導覽、聯絡與版權設定分離到 `dist/data/`。
- 姓名、網站名稱及聯絡方式集中於 `data/site.js`；原 `SITE_CONTENT.profile` 保留相同資料引用，首頁、作品與履歷正常使用。
- 頁首／頁尾 HTML 及漢堡選單行為分離到 `dist/components/`；`index.html` 只保留掛載點。
- 保留五個導覽網址、詳情連結、手機漢堡、既有外觀、頁首固定與履歷列印；本機直接開 HTML 仍可使用。
- 新增結構維護文件及共用元件檢查器。小工具維持各自的資料、計算及介面模組。
- 重構前的 Git 基準：`98bec49`（新增國際公差查表與手機查詢介面）。

## 待發布

下次改版時將實際完成項目記入此處；定版後移到新版本標題，並更新 `data/version.js`。這裡的「發布」指版次整理，不會自動推送或部署網站。
