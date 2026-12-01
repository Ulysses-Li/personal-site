# 工程工作台・多游標動態概念版

日期：2026-12-01。獨立預覽入口：`dist/experiments/assembly/index.html`。正式主站 `dist/index.html` 與 1.1.1 版次不變；本輪不推送或替換正式網站。

## 使用

在專案根目錄執行 `node scripts/preview.mjs`，開啟：

<http://127.0.0.1:5503/experiments/assembly/index.html>

預設直接顯示完整頁面。按「看它組裝起來」或底部「組裝」即可播放；控制列提供暫停、跟隨、速度、直接完成及重播。Space 播放／暫停，R 重播，A 切換跟隨，1／2／3 分別為 1／2／0.5 倍，Escape 直接完成。焦點在按鈕時使用原生鍵盤操作，不攔截輸入欄位。

## 檔案劃分

| 檔案 | 修改位置 |
| --- | --- |
| `dist/experiments/assembly/index.html` | 頁首、介紹、作品、工具、技術與聯絡的語意結構；保留可讀靜態內容 |
| `dist/experiments/assembly/styles.css` | 深色工作台、輪廓大字、實際作品畫面、手機版及動畫選框 |
| `dist/experiments/assembly/content.js` | 綁定共用姓名、職稱、聯絡、工具與作品說明；手機導覽 |
| `dist/experiments/assembly/motion.js` | 游標、圖層排程、虛擬時鐘、捲動跟隨及鍵盤控制 |
| `dist/data/site.js` | 主站與概念版共用個人資料 |
| `dist/content.js` | 主站與概念版共用作品與工具內容 |

動畫以 `[data-build-group]` 分段、`[data-build]` 選取圖層。修改排列時保留語意區塊；新增需演出的元素可加 `data-build`，不必手寫每個座標。桌機六個游標、手機三個；標籤是設計演示角色，不是真實多人連線或 AI 派工。

## 參考與實作

視覺方向參考 [Ravi Paribrajak 的公開網站](https://ravi-paribrajak.vercel.app/)：深色點陣、輪廓大字、多游標選框及組裝播放控制。該站公開回應為單一 HTML、內嵌 CSS 與 JavaScript，未見 React／Next.js 載入標記；18 個 DOM 游標配合時間軸顯示事先寫好的內容。技能清單裡出現 Next.js 不代表網站本身用 Next.js。

本概念版重新編寫版面與動畫，使用自己的 I3 標誌、個人資料、作品及圖片；沒有複製參考站的照片、文案或腳本。使用原生 DOM、CSS 和 `requestAnimationFrame`，不依賴外部字型、動畫套件、網路 AI 或後端。暫停取消 RAF，完成後不持續跑游標迴圈；使用者自行捲動會關閉跟隨，點段落連結則先顯示全部內容。

預設內容可直接閱讀，JavaScript 未載入仍保留靜態頁面；`prefers-reduced-motion: reduce` 直接使用靜態版，不建立游標動畫。既有小工具連結直接開啟正式工具檔案，沒有另做假的計算或資料結果。

本機瀏覽器已確認完整頁面、41 個演出圖層、6 張圖片載入、桌機六游標／手機三游標、暫停後進度不變、繼續與自然完成、直接結束及重播。430px／320px 沒有橫向溢出；手機漢堡、切換段落、自動收合與 Escape 焦點返回正常。內文至少 16px，主要操作至少 14px。

組裝開始會將焦點移至持續可用的播放控制；尚未顯示的圖層設為 inert，顯示後或完成時解除。「完成」按鈕隱藏前會將其焦點移回播放按鈕。減少動態模式及播放狀態另外以執行正式腳本的 Node VM 檢查，不冒稱已調整真實裝置的系統設定。

本機瀏覽器驗證與畫面另存專案忽略目錄 `.preview/assembly-concept-*.jpg`。未發布前，只有本機預覽網址可看見這一版。
