# 工程工作台與多游標組裝維護

更新：2026-12-01，正式版2.0.0。原獨立概念版已升為 `dist/index.html` 正式首頁；日常修改使用 `dist/workbench/`。原 `dist/experiments/assembly/` 保留作設計過程參考，修改該目錄不會更新正式首頁。

本機瀏覽器與資料回歸見 [QA.md](../QA.md)；工作台結構檢查執行 `node scripts/check-workbench.mjs`。發布沿用 `lab.cwli.dev` 的GitHub Pages流程，部署結果以GitHub Actions對應提交為準，線上核對另存 `.preview/workbench-v2-release.json`；本文件不以本機結果宣稱部署成功。

## 使用與入口

在專案根目錄執行 `node scripts/preview.mjs`，開啟 <http://127.0.0.1:5503/>。原版在 <http://127.0.0.1:5503/classic.html#home>；獨立設計預覽仍在 `/experiments/assembly/index.html`。

預設直接顯示完整內容。按「看它組裝起來」或控制列「組裝」才開始演出；控制列提供暫停／繼續、跟隨、速度、完成及重播。Space播放／暫停、R重播、A切換跟隨，1／2／3分別為1／2／0.5倍，Escape直接完成。焦點在按鈕時保留原生鍵盤操作，輸入欄位及組合快捷鍵不攔截。

## 正式版檔案

| 檔案 | 責任 |
| --- | --- |
| `dist/index.html` | 介紹、作品、工具、技術與聯絡的語意結構、固定文案、圖片及靜態後備內容 |
| `dist/workbench/styles.css` | 深色工作台、輪廓大字、手機排版、游標與選框外觀 |
| `dist/workbench/content.js` | 共用個人資料、案例摘要、工具連結及手機導覽綁定 |
| `dist/workbench/motion.js` | 多游標、圖層排程、虛擬時鐘、播放控制、跟隨及動態偏好 |
| `dist/components/workbench-shell.js` | 新版頁首頁尾、版次metadata與舊分享網址轉址 |
| `dist/data/site.js` | 兩版共用姓名、職稱、簡介及聯絡方式 |
| `dist/data/header.js`、`footer.js`、`version.js` | 新版導覽、頁尾與2.0版次 |
| `dist/content.js` | 兩版共用作品、工具、技術索引及履歷內容 |

正式版載入順序為共用data → `content.js` → `components/shared.js` → `components/workbench-shell.js` → `workbench/content.js` → `workbench/motion.js`。使用一般defer script，不載入原版的 `app.js`，也不以fetch插入頁面。工具網址依工作台腳本位置解析至網站根目錄，不以目前hash或預覽資料夾猜路徑。

新增工具時，先改 `dist/content.js` 的 `tools`，再在正式HTML增加對應的 `data-tool` 入口及有效的靜態網址；新版不會自動生成原版的工具分類／搜尋頁。

## 動畫與焦點

動畫以 `[data-build-group]` 分段、`[data-build]` 選取圖層；桌機六個游標、手機三個。新增演出元素時保留語意分組，不必手寫每個游標座標。游標標籤是設計演示角色，不是真實多人連線或AI派工。

開始時把焦點移至持續可用的播放控制，未顯示圖層設為inert；顯示完成或結束演出時解除。暫停取消RAF，繼續沿同一虛擬時鐘播放，完成後不保留游標迴圈。「完成」按鈕收起前把其焦點移回播放按鈕；手機選單Escape返回展開按鈕，選段落後焦點移到目的區塊。

手動滾輪、觸控及方向／Page／Home／End捲動會關閉跟隨。點站內段落連結時先結束組裝，讓目標完整可讀。頁面切到背景會暫停；`prefers-reduced-motion: reduce` 使用靜態內容，動態切換偏好時也會完成演出並移開隱藏控制列的焦點。

## 新舊網址相容

| 入口 | 2.0處理方式 |
| --- | --- |
| `#home` | 新版主視覺，沿用Manifest啟動入口 |
| `#about`、`#work`、`#tools`、`#stack`、`#contact` | 新版同頁段落 |
| `#notes`、`#notes/<id>` | 轉至 `classic.html` 的相同hash |
| `#resume` | 轉至 `classic.html#resume` |
| `#work/<id>` | 轉至 `classic.html#work/<id>` |

新頁首／頁尾的技術筆記與履歷入口直接指向classic。原版自身的 `classic.html#work`、`classic.html#tools` 分類與搜尋功能繼續保留。

## 參考與保留範圍

最初視覺研究參考 [Ravi Paribrajak公開網站](https://ravi-paribrajak.vercel.app/) 的深色點陣、輪廓字、多游標與播放控制。本專案重新編寫版面及動畫，使用Louis Li的標誌、資料與專案畫面，沒有複製參考站的照片、文案或腳本。

新版維持原生DOM、CSS與requestAnimationFrame，不依賴外部字型、動畫套件、AI服務或後端。JavaScript未載入時保留HTML靜態內容；三個工具直接連到既有實作，不另造展示結果。手機尺寸與減少動態的本機驗證不等同實體iPhone／Android測試。

完整備份位置、Git tag與凍結範圍見 [主站結構](project-structure.md)；品牌深色原稿及藍版保留見 [品牌文件](brand-logo.md)。
