# 工程工作台與多游標組裝維護

更新：2026-12-01，版次 2.10.0。正式首頁為 `dist/index.html`，日常修改使用 `dist/workbench/`。深色知識庫、履歷及作品閱讀頁見 [閱讀頁維護說明](library-pages.md)。原 `dist/experiments/assembly/` 保留作設計過程參考。

本機瀏覽器與資料回歸見 [QA.md](../QA.md)；工作台結構檢查執行 `node scripts/check-workbench.mjs`，閱讀頁檢查執行 `node scripts/check-library.mjs`。2.1.0 本機 QA 已完成。發布沿用 `lab.cwli.dev` 的 GitHub Pages 流程，部署結果以 GitHub Actions 對應提交及發布後核對為準，本文件不以本機結果宣稱線上成功。

2.2.0 的部署終態及線上檔案核對保存於 `.preview/motion-v2.2-release.json`。先前 `.preview/library-v2.1-release.json` 與 `.preview/workbench-v2-release.json` 作為各版歷史紀錄。

## 使用與入口

在專案根目錄執行 `node scripts/preview.mjs`，開啟 <http://127.0.0.1:5503/>。新版知識庫、作品列表與履歷分別在 `/library.html#notes`、`/library.html#work`、`/library.html#resume`。原版在 <http://127.0.0.1:5503/classic.html#home>；獨立設計預覽仍在 `/experiments/assembly/index.html`。

首次開啟根網址或 `#home` 會顯示進站準備畫面。點「開始組裝」或按空白鍵，彩色游標收束後接續既有組裝演出。點「直接進入」或按 Escape 隨即顯示首頁。同一分頁已進入後，重新整理會顯示完整頁面。分享網址、減少動態模式及停用 JavaScript 時直接顯示內容。

進入後可按「看它組裝起來」或控制列「組裝」。控制列提供暫停、繼續、跟隨、速度、略過及重播，手機使用單排操作和細進度線。Space 播放／暫停、R 重播、A 切換跟隨，1／2／3 分別為 0.75／1／1.5 倍，Escape 略過動畫。焦點在按鈕時保留原生鍵盤操作。

聯絡區開場由鋼筆逐筆寫出「你好，我是 Louis。」。書寫結束後，游標排出 `data/site.js` 的姓名並散場。畫面清空後由鋼筆獨自寫出「謝謝觀看」，1× 播放時停留 4.8 秒。時序在 `motion.js` 的 `signatureTiming`，招呼及謝幕的手寫筆畫分別在 `greeting-strokes.js` 與 `farewell-strokes.js`。直接進入、提前略過或啟用減少動態時，聯絡區直接提供標題與聯絡入口。

## 正式版檔案

| 檔案 | 責任 |
| --- | --- |
| `dist/index.html` | 介紹、作品、工具、技術與聯絡的語意結構、固定文案、圖片及靜態後備內容 |
| `dist/library.html` | 知識、作品、履歷及詳情四個閱讀區塊，搜尋與列印入口、無 JavaScript 後備提示 |
| `dist/workbench/styles.css` | 深色工作台、輪廓大字、手機排版、游標與選框外觀 |
| `dist/workbench/arrival.css` | 首頁準備畫面、游標待命與退場動態 |
| `dist/workbench/content.js` | 共用個人資料、案例摘要、工具連結及手機導覽綁定 |
| `dist/workbench/motion.js` | 進站狀態、多游標、圖層排程、播放控制、跟隨及動態偏好 |
| `dist/workbench/particles.js` | 個人粒子文字、彈簧運動、手機互動與可見狀態排程 |
| `dist/workbench/greeting-strokes.js` | 開場中文與 Louis 的鋼筆筆畫座標 |
| `dist/workbench/farewell-strokes.js` | 鋼筆與箭頭謝幕共用的繁體字筆畫座標 |
| `scripts/check-particles.mjs` | 執行真實粒子程式，核對靜止、互動歸位、減少動態、離屏／背景與尺寸調整 |
| `dist/workbench/library.js` | 共用資料的搜尋、分類、清單與全文輸出，閱讀路由、返回狀態、手機選單及列印綁定 |
| `dist/workbench/library.css` | 深色閱讀頁、手機單欄、詳情與履歷排版，以及獨立的白底黑字列印規則 |
| `dist/components/workbench-shell.js` | 首頁與閱讀頁共用頁首頁尾、導覽選取、版次 metadata 及舊分享網址轉址；選單事件由各頁內容程式管理 |
| `dist/data/site.js` | 首頁、閱讀頁與經典版共用姓名、職稱、簡介及聯絡方式 |
| `dist/data/header.js`、`footer.js`、`version.js` | 新版導覽、頁尾與正式版次 |
| `dist/content.js` | 首頁、閱讀頁與經典版共用作品、工具、技術索引及履歷內容 |
| `scripts/check-library.mjs` | 用 Node 內建 VM 與記憶體 DOM 執行真實閱讀頁腳本，核對搜尋、路由、事件、返回、安全輸出與本機連結 |

兩頁的共用 defer 前段依序為 `data/site.js` → `data/header.js` → `data/footer.js` → `data/version.js` → 頂層 `content.js` → `components/shared.js` → `components/workbench-shell.js`；之後依頁面分開：

- 首頁 `index.html` 接著載入 `workbench/content.js` → `workbench/motion.js`，管理首頁資料、選單與組裝動畫。
- 閱讀頁 `library.html` 最後只載入 `workbench/library.js`，不載入首頁的 `workbench/content.js`、`workbench/motion.js`；頂層 `dist/content.js` 仍照常共用，不另複製資料。

兩頁使用一般 defer script，不載入經典版的 `app.js`，也不以 fetch 插入頁面。首頁工具網址依工作台腳本位置解析至網站根目錄，不以目前 hash 或預覽資料夾猜路徑。

新增工具時，先改 `dist/content.js` 的 `tools`，再在正式HTML增加對應的 `data-tool` 入口及有效的靜態網址；新版不會自動生成原版的工具分類／搜尋頁。

## 動畫與焦點

首頁圖層組裝後，Type 游標依序選取淡紫、薄荷綠及品牌青藍。1× 播放時，兩次換色相隔約 1.15 秒，試色結束或略過演出時保留品牌青藍。色票順序在 `dist/index.html` 的 `#type-swatches`，色彩在 `dist/workbench/styles.css`，停留時間在 `motion.js` 的 `typeTiming`。聯絡區沿用同一條時間軸，`signature:greeting` 驅動開場書寫，`signature:build` 的 0–1 進度組成姓名、1–2 進度使游標散場，`signature:farewell` 驅動謝幕書寫。

動畫以 `[data-build-group]` 分段、`[data-build]` 選取圖層；桌機六個游標、手機三個。新增演出元素時保留語意分組，不必手寫每個游標座標。游標標籤是設計演示角色，不是真實多人連線或AI派工。

開始時把焦點移至播放控制。未顯示圖層設為 inert，顯示完成或結束演出時解除。暫停會取消 RAF，繼續沿同一時間軸播放。「略過」按鈕收起前把焦點移回播放按鈕。手機選單可用 Escape 返回展開按鈕；選段落後，焦點移到目的區塊。

開啟跟隨時，桌機播放首頁從頂端取景，短手機以介紹和主要按鈕為優先。播放中調整視窗會重新取景，後續各段在標題或內容開頭停留供閱讀。手動滾輪、觸控與捲動鍵可關閉跟隨。點站內段落連結會先結束組裝。切到背景會暫停，`prefers-reduced-motion: reduce` 直接顯示靜態內容。

## 閱讀頁搜尋、返回與列印

知識搜尋涵蓋標題、分類、摘要、標籤及完整段落，採 NFKC 正規化、大小寫折疊及多詞 AND，並與分類取交集。`library.html#notes?q=關鍵字&category=分類` 保存搜尋條件；輸入與分類使用 `history.replaceState`，不為每次按鍵新增歷史紀錄。清除條件會同步輸入框、分類、結果與網址，無結果時顯示空態。

開啟 `#notes/<id>` 或 `#work/<id>` 完整內容前保存來源列表 hash、捲動位置與入口識別。返回時僅在列表及條件吻合時恢復 scroll 與可見入口焦點；改由主導覽開啟其他條件的列表則重新定位。直接深連結也有返回清單入口，無效 id 或網址顯示找不到內容，不沿用上一份文章。

履歷螢幕版沿用深色閱讀外框，`library.css` 的 `@media print` 另處理白底黑字、頁面邊距、履歷欄位及分頁規則。列印按鈕與 `beforeprint` 會重新整理共用履歷資料；列印版不等同螢幕深色版，也不以 CSS 規則檢查代替實際 PDF 輸出驗證。

## 新舊網址相容

| 首頁入口 | 2.1.0 處理方式 |
| --- | --- |
| `#home` | 新版主視覺，沿用Manifest啟動入口 |
| `#about`、`#work`、`#tools`、`#stack`、`#contact` | 新版同頁段落 |
| `#notes`、`#notes/<id>` | 轉至 `library.html` 的相同 hash |
| `#resume` | 轉至 `library.html#resume` |
| `#work/<id>` | 轉至 `library.html#work/<id>` |

新頁首／頁尾的技術筆記與履歷入口直接指向深色 library。`library.html` 的 `<body data-page="library">` 讓共用外框略過舊網址轉址，由 `workbench/library.js` 處理本頁路由，避免閱讀頁反覆轉址；請保留這個標記。原版自身的 `classic.html#work`、`classic.html#tools` 分類與搜尋功能繼續保留。

## 2.1.0 本機驗證與發布狀態

- `node scripts/check-library.mjs` 已以真實 HTML、資料與腳本執行，13／13 組通過，包含 8 筆筆記、5 筆作品、搜尋交集／清除／空態、深連結、導覽與事件、history 返回、scroll／focus 恢復、安全文字及根目錄／子目錄／file 相對連結。
- 本機瀏覽器已驗證桌面搜尋交集、清除與詳情返回；430px 單欄閱讀正文為 16px、返回操作至少 44px，320px 履歷與作品頁沒有橫向溢出。
- 已完成 21 項 print CSS 規則檢查。尚未實際輸出 PDF 或核對 PDF 分頁，亦未以實體 iOS／Android 裝置驗證；這些本機與規則檢查不作為實機列印結果。
- 本輪本機 QA 已完成；發布與線上核對須另完成本輪紀錄，不能引用舊 2.0 發布紀錄代替。

## 參考與保留範圍

最初視覺研究參考 [Ravi Paribrajak公開網站](https://ravi-paribrajak.vercel.app/) 的深色點陣、輪廓字、多游標與播放控制。本專案重新編寫版面及動畫，使用Louis Li的標誌、資料與專案畫面，沒有複製參考站的照片、文案或腳本。

新版維持原生 DOM、CSS 與 requestAnimationFrame，不依賴外部字型、動畫套件、AI 服務或後端。首頁在 JavaScript 未載入時保留 HTML 靜態內容；閱讀頁保留靜態外框與 noscript 首頁／聯絡入口，搜尋與資料內容需要 JavaScript。三個工具直接連到既有實作，不另造展示結果。手機尺寸與減少動態的本機驗證不等同實體 iPhone／Android 測試。

完整備份位置、Git tag與凍結範圍見 [主站結構](project-structure.md)；品牌深色原稿及藍版保留見 [品牌文件](brand-logo.md)。
