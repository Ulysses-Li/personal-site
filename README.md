# Louis Li｜工程實踐與技術筆記

這是放在你電腦裡的完整網站專案，位置是 `C:\Users\Louis\Desktop\CWLI\personal-site`。本站作為個人介紹、作品集、面試履歷與長期技術索引，原 `C:\Users\Louis\Desktop\links` 保留。

目前版次為 **2.2.0（2026-12-01）**，首頁整合進站準備、多游標組裝與可互動的個人粒子文字。手機可輕點推開粒子，並以按鈕暫停或切換構圖。維護位置與設定見 [動畫維護說明](docs/assembly-concept.md)。本輪發布結果以 GitHub Actions 的對應提交及 `.preview/motion-v2.2-release.json` 的線上比對為準。

2.1.0 已將工作台首頁與 `dist/library.html` 的技術知識庫、個人履歷、作品列表和詳情統一為深色風格，並提供手機排版。知識搜尋、分類與履歷列印仍保留，列印採白底黑字。藍版在 `dist/classic.html`。本機功能與手機排版已核對，尚未實際輸出 PDF。正式網址沿用 `lab.cwli.dev`。

I3「切角精修」保留三層幾何，底色與負形改為 `#101214`，白／青原色不變。原稿為 `dist/assets/brand/louis-li-mark.svg`，正式輸出採 `louis-li-i3-dark.*`；原藍版 `louis-li-i3.*` 及 `louis-li-i3-blue-original.svg` 均保留。詳見 [品牌圖示說明](docs/brand-logo.md)。

## 新首頁、原版與完整備份

- 新工作台：`dist/index.html`；HTTP預覽為 <http://127.0.0.1:5503/>。
- 原版入口：`dist/classic.html`；HTTP預覽為 <http://127.0.0.1:5503/classic.html#home>。原版HTML及 `versions/1.1.1/header.js`、`version.js` 保留舊版設定，其他舊資源不刪除。
- 新版閱讀入口：`library.html#notes`、`library.html#resume`、`library.html#work`；完整內容為 `library.html#notes/<id>`、`library.html#work/<id>`。修改方式見 [深色閱讀頁說明](docs/library-pages.md)。
- 舊 `#notes`、`#notes/<id>`、`#resume`、`#work/<id>` 轉至 library 的相同 hash；首頁 `#work`、`#tools` 仍為工作台段落，`#home` 為主視覺。
- 原 `dist/experiments/assembly/index.html` 保留作設計過程參考；目前日常修改位置是 `dist/index.html`、`dist/library.html` 與 `dist/workbench/`。操作見 [工作台維護說明](docs/assembly-concept.md)。

改版前完整ZIP：`C:\Users\Louis\Desktop\CWLI\backups\personal-site-1.1.1-2026-12-01.zip`，共231項。SHA-256：`C310288267EA99618049AF2FA38B3EC69AE2B5691FEDD8395F935B88D5DD9D00`。

Git備份tag：`backup/v1.1.1-before-workbench-2026-12-01`，對應提交 `4c68fcb01f0400d291d173a72dfe858c2d1e77cd`。classic仍與專案共用內容及工具；要取得完整改版前狀態，使用ZIP或該tag。

2.0.0 升為深色閱讀頁前的另一份完整 ZIP、校驗碼與 Git tag，記於 [閱讀頁備份說明](docs/library-pages.md)。既有備份均保留。

## 開啟網站

**直接雙擊根目錄的 `開啟網站.html`**，就會開啟 `dist/index.html`。也可以直接將 `dist/index.html` 拖進瀏覽器。

所有前端資源均在本專案內，不需要 CDN、安裝套件或建置；介紹、工具入口、深色閱讀頁與原版備份皆使用本機檔案。瀏覽器回歸結果見 QA。外部作品連結、Email 與 LINE 則連到對應網站或應用程式。

需要 HTTP 預覽時，在本資料夾執行：

```powershell
node scripts/preview.mjs
```

開啟程式顯示的 `http://127.0.0.1:5503`。關閉預覽可按 Ctrl+C。一般修改內容不需要執行發佈工具。

## 檔案結構

```text
personal-site/
├─ 開啟網站.html                雙擊開啟本機正式首頁
├─ README.md／CHANGELOG.md／QA.md 維護、版次與歷史驗證
├─ dist/
│  ├─ index.html               正式工程工作台與靜態後備內容
│  ├─ library.html             深色知識庫、作品列表／詳情及履歷
│  ├─ classic.html             1.1.1原版入口、知識庫與履歷
│  ├─ workbench/
│  │  ├─ styles.css            新版深色外觀、手機版與選框
│  │  ├─ content.js            共用資料綁定與手機導覽
│  │  ├─ motion.js             多游標組裝、時鐘與播放控制
│  │  ├─ library.js            搜尋、分類、閱讀路由、返回與履歷列印
│  │  └─ library.css           閱讀頁深色／手機版與白底列印
│  ├─ data/                    site.js／header.js／footer.js／version.js
│  ├─ versions/1.1.1/          原版凍結的header.js／version.js
│  ├─ components/
│  │  ├─ shared.js             共用文字與網址處理
│  │  ├─ workbench-shell.js    新版頁首頁尾、版次及舊hash轉址
│  │  └─ header.js／footer.js／site-shell.js 原版元件
│  ├─ content.js               首頁、閱讀頁與classic共用作品、工具、知識及履歷
│  ├─ app.js                   原版切頁、搜尋、詳情與列印
│  ├─ styles.css／studio.css／tools.css／work.css 原版樣式
│  ├─ tools/                   羽球、FANUC查找、加工計算工具
│  ├─ assets/                  照片、專案截圖、共用theme.css與品牌圖
│  └─ experiments/assembly/    升版前的獨立概念預覽
├─ docs/
│  ├─ project-structure.md     新舊版分層、網址及修改流程
│  ├─ assembly-concept.md      正式工作台及組裝動畫維護
│  ├─ library-pages.md         深色閱讀頁、網址與升版前備份
│  ├─ brand-logo.md            深色I3、藍版保留與圖示匯出
│  └─ 其餘案例與工具文件      Support Center、羽球、FANUC、加工及公差
├─ scripts/
│  ├─ check-workbench.mjs      工作台、相容網址、資源與共用外框檢查
│  ├─ check-library.mjs        閱讀頁搜尋、路由、返回焦點與列印事件檢查
│  └─ 其餘預覽／匯出／檢查  原版外框、品牌及各工具資料驗證
└─ .github/workflows/pages.yml GitHub Pages驗證、封裝與發布
```

`.git/` 保存版本紀錄；`.preview/` 與 `.staging/` 為已忽略的本機驗證／封裝資料，不是日常編輯位置。原有工具資料檔、SVG及授權皆保留；細部結構見各工具文件。

## 維護內容

個人資料、導覽、頁尾及版次集中於 `dist/data/site.js`、`header.js`、`footer.js`、`version.js`。新工作台由 `components/workbench-shell.js` 產生頁首頁尾並處理舊分享網址；`workbench/content.js` 綁定資料與手機導覽，`workbench/motion.js` 管理組裝演示。

深色閱讀頁由 `library.html` 提供四個內容容器，`workbench/library.js` 處理知識清單、作品、完整閱讀與履歷；`workbench/library.css` 管理手機版及白底列印。閱讀頁不載入首頁組裝程式或原版 `app.js`，但共用相同資料與頁首頁尾。

原版 `classic.html` 使用凍結的 `versions/1.1.1/header.js`、`version.js`，沿用 `app.js`、`components/site-shell.js` 及舊CSS。不要把原版切頁程式載入新版首頁。完整維護流程見 [主站結構說明](docs/project-structure.md)。

`dist/content.js` 繼續作為共用內容來源：

- `profile`：引用 `SITE_SETTINGS.profile`，姓名與聯絡方式只改 `data/site.js`。
- `projects`：背景、參與範圍、方法、證據及下一步；首頁取用案例摘要，新版詳情在 `library.html#work/<id>`，classic 舊入口保留。
- `tools`：三個既有工具的名稱、用途、分類與網址。原版自動產生分類與搜尋；新版更新現有工具列，新增工具時需同步增加 `index.html` 的 `data-tool` 入口。
- `showcase`：供案例封面與原版作品預覽使用；新版首頁的固定圖像及技術區排版在 `index.html`。`competencies`：新版及原版履歷共用的能力資料。
- `knowledge`：技術分類、關鍵字與文章段落。現有8篇是整理範本，不作已驗證實績。
- `resume`：個人摘要、技術標籤與待補資料，呈現在新版 `library.html#resume`，原版 `classic.html#resume` 同樣保留。

知識搜尋涵蓋標題、分類、介紹、標籤與文章段落，採多詞 AND 與分類交集；條件可保存在 `#notes?q=…&category=…`。閱讀文章後返回會恢復列表條件、捲動與原入口焦點。清除條件會回到全部八個整理範本，不會將範本改稱已驗證教學。履歷的年資、學經歷與成果待補欄位也繼續保留。

## 最常用的修改方式

下列路徑均相對 `dist/`。

| 想修改什麼 | 編輯位置 |
| --- | --- |
| 姓名、職稱、簡介、聯絡方式與網站名稱 | `data/site.js` |
| 新版導覽、聯絡入口與Logo路徑 | `data/header.js` |
| 頁尾短句、版權起始年與連結 | `data/footer.js` |
| 新版頁首頁尾HTML、舊分享網址轉址 | `components/workbench-shell.js` |
| 新版固定文案、作品圖片、增加工具列 | `index.html` |
| 新版資料綁定、手機選單與相對網址 | `workbench/content.js` |
| 新版深色配色、字級及手機版 | `workbench/styles.css` |
| 知識庫、作品、履歷及閱讀頁的結構 | `library.html` |
| 知識搜尋／分類、完整內容、返回與列印操作 | `workbench/library.js` |
| 閱讀頁手機排版、正文與白底列印 | `workbench/library.css` |
| 多游標、暫停／重播、速度與跟隨 | `workbench/motion.js` |
| 作品、工具、技術主題與履歷資料 | `content.js` |
| 原版首頁、工具列表及作品詳情外觀 | `studio.css`、`tools.css`、`work.css` |
| 原版共用版面與履歷列印 | `styles.css` |
| 原版切頁、搜尋、詳情及列印操作 | `app.js` |
| 工具共用淺藍色系 | `assets/theme.css` |
| 個人Logo與手機主畫面圖示 | `assets/brand/louis-li-mark.svg`；執行 `node scripts/build-brand-icons.mjs` 匯出 |
| 版次與改版摘要 | `data/version.js`、根目錄 `CHANGELOG.md` |
| 工具核心、來源及資料 | `tools/` 對應目錄，詳見工具文件 |

以支援UTF-8的編輯器開啟整個專案，儲存後重新整理；必要時按Ctrl+F5。新增資料保留欄位、逗號與穩定id，避免舊作品／筆記網址失效。

## 新增自己的小工具

新版「小工具」連到首頁 `#tools` 段落；分類與搜尋保留在 `classic.html#tools`。羽球工具程式位於 `dist/tools/badminton/`，詳見 `docs/badminton-tool.md`。

「FANUC Macro B 指令手冊」位於 `dist/tools/fanuc-macro/`，涵蓋 Macro B 與銑床／加工中心常用 G、M 指令。條目與來源分別在 `macro-data.js`、`command-data.js` 維護；支援代碼別名、變數範圍、中文及多詞搜尋、用途分類、收藏、複製與 G65 引數對照。修改後可執行 `node scripts/check-fanuc.mjs` 檢查資料。完整說明見 `docs/fanuc-macro-tool.md`。

FANUC 手機版的 App 外觀集中於同目錄 `mobile.css`；固定搜尋、底部「查指令／引數表／收藏／說明」、分頁查詢記憶及詳情返回由 `app.js` 管理，800px 以下啟用。

「加工計算工具箱」位於 `dist/tools/machining-calculator/`，提供銑削、鑽削、車削、螺紋資料、公差與配合五個分類，支援公英制、結果複製及收藏。螺紋入口目前收錄 **15 個牙系、336 個規格**，可依「一般牙／管牙／其他」用途及牙系查找。

資料包含 M 粗牙 40、MF 細牙 70、UNC 29、UNF 24、UNEF 18、BA 17、BSW 22、BSF 9、G／BSPP 19、R／Rc 15、Rp 15、NPT 19、NPTF 12、Tr 17、Pg 10 筆。R／Rc 與 Rp 收錄 1/16″–6″；NPT 至 12″，NPTF 至 3″。PT、PS 作歷史名稱查找，分別導向 R／Rc、Rp，不建立重複規格，也不宣稱所有舊版公差與量規相同。

其中 **60 筆** M／MF／UNC／UNF 收錄已核對的工件限界；公差等級依各筆顯示，新增 M1–M1.4 為內牙 5H／外牙 6h，其餘已收錄公制為 6H／6g、統一牙為 2B／2A。其餘 **276 筆** 為基本牙型、基準平面或公稱資料；Tr 17 筆與 Pg 10 筆僅有公稱規格及牙距。來源未列的限界或尺寸以「—」顯示，不以基本尺寸、預鑽孔、絲攻或量規尺寸補值。

管牙尺寸連同基準面呈現：R 為外錐牙、Rc 為內錐牙，Rp 僅內平行牙；錐管牙直徑錐度為 1:16。R 的距離 `a` 只適用外牙。NPT／NPTF 顯示 `L1` 平面的基本節徑 `E₁`，並標示 **NBS H28（1957）歷史基本表**。19 筆 NPT 提供 `h = 0.8P` 對稱最大基本牙高模型參考；12 筆 NPTF 則採自己的牙頂／牙底截短表，依內外牙計算固定基本 `E₁` 的截形參考範圍。例如 NPTF 1/16-27 內牙大徑參考約 7.693～7.779 mm。畫面與複製內容均標明參考性質，原始基本徑與工件限界未收錄欄仍留空，管材外徑另列。版本、頁碼與官方連結集中在五份資料檔的 `sources`。

查表支援 Unicode／全形字元、乘號、完整分數尺寸、編號牙與前後置牙系，例如 `Ｍ１０×１．５`、`¼-20 UNC`、`UNC #6-32`、`BA 0`／`0BA`、`PT 1/2`／`1/2 PT`、`NPT 1/4`。NPT 與 NPTF 分開比對；`R` 選外牙、`Rc`／`Rp`／`PS` 選內牙，Rp 外牙停用。可切 mm／in、收藏規格，並複製尺寸、基準說明、單位及來源；規格收藏同時出現在工具的主「收藏」頁。`#thread` 進入查表，`#thread/metric-coarse-m10-p1-5/internal` 等網址可直接開指定規格與內外牙。

舊公制螺距／TPI 與切削攻牙 `D−P` 粗估仍保留於 `#thread-calculator`，也可從公制查表規格開啟；它不產生工件小徑限界。公差入口已改為國際公差查表：孔 2,826／軸 2,984 筆，各 28 帶；另有 IT01、IT0、IT1–IT18 共 260 筆寬度。支援代號搜尋、尺寸段、孔軸配合、單位、收藏及來源版本。孔軸資料為 GB/T 1800.2—2020（修改採用 ISO 286-2:2010、含 2013 勘誤），IT 寬度依 Schaeffler 2025 的 ISO 286-1:2010 原表；只查已收錄組合至 500 mm，空白不外推。手動偏差計算保留在 `#tolerance-calculator`。檔案與資料限制見 [公差維護說明](docs/iso-tolerance.md)。

本機偏好使用三鍵：`cwli-machining-preferences-v1` 保存顯示單位與工具收藏；`cwli-thread-reference-v1` 保存螺紋與規格收藏；`cwli-iso-tolerance-v1` 保存公差查詢與規格收藏。原手動計算輸入只留在本次開啟期間。修改後執行 `node scripts/check-machining.mjs`、`node scripts/check-thread-data.mjs`、`node scripts/check-thread-library.mjs` 及 `node scripts/check-iso-tolerance.mjs`，分別檢查原核心、螺紋與公差。完整維護方式見 `docs/machining-calculator.md` 及 `docs/iso-tolerance.md`。

歷史紀錄（2026-11-23）：當輪保存在本機，未推送遠端或發佈線上版本。完整資料庫與搜尋的 50 組檢查、原資料 18 組、原計算 14 組皆通過；本次 NPTF 截形範圍另完成 12 項介面檢查。各次歷史驗證與最新截圖位置見 `QA.md`。

加工工具首頁與收藏頁的五張原創加工插圖放在同目錄 `illustrations/`，使用 SVG 保持放大清晰；桌機與手機的插圖尺寸由 `app.css` 的 `.category-art` 調整。

羽球工具的手機介面集中在 `dist/tools/badminton/mobile.css`（四分頁、底部導覽、觸控尺寸）與 `mobile-app.js`（切頁、焦點、操作按鈕位置）；本機 Bootstrap Icons 由 `icons.js` 管理，原始 SVG 與授權放在 `vendor/icons/`。修改手機版不需要另建一份名單、比分或儲存資料。

在 `dist/content.js` 找到 `tools` 陣列，保留既有工具，再依下列格式加入新物件。以下為填寫範例，需替換成自己的名稱與可開啟網址：

```javascript
tools: [
  {
    id: 'my-tool',
    title: '我的工具名稱',
    category: '日常工具',
    description: '簡短說明這個工具能幫忙完成什麼事情。',
    url: 'tools/my-tool/index.html',
    icon: 'grid',
    tags: ['關鍵字'],
    source: '個人工具'
  }
],
```

- 自己的 HTML 工具可放在 `dist/tools/my-tool/index.html`，相關 CSS、JavaScript、圖片放在同一工具子資料夾；`url` 使用相對於 `dist/index.html` 的路徑。
- 已上線工具的 `url` 可填完整HTTP(S)網址；原版工具清單以新分頁開啟，新版依HTML入口設定。
- `icon` 可填 `calculator`、`code`、`document`、`grid`、`badminton`；未指定時使用方格圖示。
- 原版分類會從 `category` 自動建立，搜尋涵蓋名稱、分類、說明、來源與標籤；新版新增工具需另加HTML入口。
- 原版工具網址未填好時顯示「入口待補」；新版固定工具列需保留有效的靜態後備網址。
- 此版透過本機程式檔維護工具清單，沒有線上新增／刪除後台。

## 配色設定

目前工作台與閱讀頁使用 `workbench/styles.css`、`workbench/library.css` 的深色背景、大字及青色重點；I3圖示底色與負形為 `#101214`。原版與小工具保留參考 [links.cwli.dev](https://links.cwli.dev/) 的淺藍、白、青及淡紫系，共用變數在 `assets/theme.css`：

- 背景 `#eef8ff`、文字 `#172033`。
- 重點藍 `#0ea5e9`、深藍 `#0369a1`、青色 `#67e8f9`。

新版深色首頁與工具淺藍介面分開維護，避免修改首頁時連帶改變計算工具的狀態分色。

## Git 版本管理（繁體中文）

本資料夾已是獨立 Git 儲存庫。本次以繁體中文提交訊息記錄修改；先前版本紀錄完整保留。日後修改完成，可在此資料夾執行：

```powershell
git status
git add --all
git commit -m "更新個人履歷與作品內容"
git log --oneline -5
```

`git commit` 會把版本保存在這台電腦；完成下方的 GitHub 推送後，正式網站才會更新。本機預覽仍會直接讀取本機檔案。

程式碼、註解與文件採 UTF-8；本儲存庫也設定 Git 提交與紀錄輸出使用 UTF-8，中文檔名直接顯示。

## 上傳與發布 GitHub Pages

正式網站：[https://lab.cwli.dev/](https://lab.cwli.dev/)。原始碼儲存庫：[Ulysses-Li/personal-site](https://github.com/Ulysses-Li/personal-site)。

在本機修改、檢查並提交完成後執行：

```powershell
git push origin main
```

`.github/workflows/pages.yml` 會驗證網站與品牌資源、FANUC、加工計算、螺紋及ISO公差資料，再將 `dist/` 裡的網站內容發布到根網址。驗證失敗時不會執行發布。可在儲存庫的 [Actions](https://github.com/Ulysses-Li/personal-site/actions) 查看進度，也可手動執行「發布個人網站」。

GitHub Pages 的發布來源使用 **GitHub Actions**，自訂網域保留 `lab.cwli.dev`，並啟用 HTTPS。不要改回 `main / (root)` 的分支發布，否則根目錄的 README 會再次被當成首頁。根目錄的 `CNAME` 保存網域名稱；工作流程會將它放入網站封裝。

網站檔案繼續在本機的 `dist/` 維護，正式網址不需要加 `/dist/`。`.openai/hosting.json` 與 `scripts/publish-source.mjs` 保留原 Sites 設定，與這個 GitHub Pages 發布流程分開。

## 1.1.1原版功能（保留於classic.html）

以下為原版功能紀錄：五個導覽頁面、作品詳情、小工具分類與搜尋、可分享主題網址（例如 `classic.html#notes/cam-review-checklist`）、搜尋與分類交集、空結果提示、手機選單、鍵盤操作、可列印的履歷版面。

首頁改為個人數位工作室：Support Center 真實畫面手動切換、方向鍵選擇、對應實際工具連結、錯落作品與筆記入口、捲動進場與桌機作品卡輕微傾角。啟用「減少動態效果」時，保留功能並停止漂浮、進場與傾角動畫。

Nine9 Support Center 為目前代表案例，共有 5 項作品入口。專案截圖於 2026-11-18 由正式網站擷取，畫面來源與可確認的參與範圍記錄在 `docs/support-center-case.md`。首頁預覽是本站儲存的截圖，點選右上角箭頭可開啟實際工具。

作品頁以大型代表作展示 Support Center，三個預覽按鈕共用 `showcase` 的本機截圖；切換操作使用獨立的 `data-work-preview`，不影響首頁選圖。個人工程網站使用 2026-11-21 擷取的 `assets/personal-site-preview.jpg`；若首頁大幅改版，可重新擷取後替換同名圖片。其他三個舊網站入口保留「案例待補」與整理架構，未加入尚未核對的畫面或成果。

## 下一步優先順序

1. 補上實際工作經歷、任職日期、學歷與證照，整理可投遞的履歷。
2. 選三個代表案例，提供自己的角色、畫面、決策過程與可核對的結果。
3. 將最常查用的技術逐篇寫成文章，記錄前提、方法、驗證、限制與來源。
4. 依需求建立真正的私人儲存與登入權限，承載未公開工作筆記。

## 內容與儲存範圍

網站目前為靜態展示網站，內容以本機檔案維護。瀏覽器搜尋不會將輸入送往伺服器。沒有線上編輯器、帳號系統、雲端筆記或私人後台。先前的 Sites 版本設為僅擁有者可看；這是託管平台的存取設定，不代表本機前端內建私人筆記保護。未來公開前，應把私人草稿放在分離且經身分驗證的儲存系統。

年資、公司經歷與成效數字尚未提供；頁面以待補狀態呈現。既有外部網站僅沿用原連結，沒有把其功能視為已驗證。履歷目前是能力摘要初版，補齊待確認資料後再用於正式投遞。

## 封裝說明

為遵守本工作區「禁止批量刪除文件或目錄」的規則，封裝流程採新增 staging 目錄並保留，不執行遞迴清理。發佈憑證僅由 stdin 輸入並存於程序記憶體，不寫入專案。
