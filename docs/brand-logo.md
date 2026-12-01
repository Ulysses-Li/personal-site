# Louis Li 個人標誌與主畫面圖示

更新：2026-12-01，正式維護版次2.0.0。I3三層幾何改為深色底／負形，正式資源採louis-li-i3-dark；1.1.1藍版及全部提案保留。沿用lab.cwli.dev的GitHub Pages流程，部署狀態以對應提交為準。

## 藍版設計歷程與比較頁

以下記錄1.1.1藍版的選稿過程；比較頁及方案資料夾保留，不隨2.0深色主標誌覆寫。

開啟 `dist/brand-options.html` 可並排看 A「雙 L 刀路」、B「切角單 L」、C「LL 連線」、D「CW 字母章」，每款都有 48px／32px 顯示及大圖入口。原稿和 32／180／512px PNG 分別保存在 `dist/assets/brand/concepts/` 的四個方案資料夾。

第二輪依使用者喜歡的 A／B 延伸，開啟 `dist/brand-options-round2.html` 比較 E「直角雙 L」、F「並列雙 L」、G「斜肩單 L」、H「內嵌刀路」。新增四個方案資料夾保存各自原稿與 PNG，第一輪檔案全部保留。

第三輪沿著 G／H 增加創意構圖，開啟 `dist/brand-options-round3.html` 比較 I「負形刻線」、J「斜縫拼接」、K「折返刀路」、L「切面立體」。每款同樣保留 SVG、32／180／512px PNG 與小尺寸預覽；I 使用三層多邊形形成疊片與負形，其餘維持兩層。

使用者選定 I 方向後，`dist/brand-options-i-refined.html` 提供原稿與三款細修對照：I1 將前後疊片精準錯位 32；I2 採 104 厚 L、40 寬刻線及直線段兩側各 32 白邊；I3 在尾端加入一致的 45° 切角。精修原稿位於 `concepts/i1-aligned-layers/`、`i2-small-size/`、`i3-precision-chamfer/`，各有 32／180／512／1024px PNG。

1.1.1選定I3，藍版來源保留於 `dist/assets/brand/concepts/i3-precision-chamfer/mark.svg`，日常維護原稿為 `dist/assets/brand/louis-li-mark.svg`。四個比較頁保留全部舊稿，I3 標示為「正式使用」，其他方向供回看設計過程。

提案輸出可使用 `export-brand-icons.ps1` 的 `SvgPath`、`TargetDirectory`、`Sizes` 參數，寫入指定方案資料夾，避免覆寫現用圖檔；未指定參數時保留原來的正式輸出行為。

## 設計與深色原稿

2.0採I3「切角精修」相同三層多邊形：白色L、青色背片與負形刻線。只將原底色及刻線的 `#0369a1` 改為 `#101214`；白 `#ffffff`、青 `#67e8f9` 及全部points不變。原稿title為「Louis Li I3深色切角標誌」。

主L厚96、刻線寬32；主切角32×32、內切角16×16，均為45°。必要頂點最遠距中心約177.09，小於maskable安全圓半徑204.8。SVG不依賴字型，PNG為滿版不透明背景，不預裁圓角、不加外框或陰影。

## 現行檔案與藍版保留

| 檔案 | 用途 |
| --- | --- |
| `dist/assets/brand/louis-li-mark.svg` | 深色I3唯一日常維護原稿 |
| `dist/assets/brand/louis-li-i3-dark.svg` | 新工作台頁首及SVG favicon的正式版本資源 |
| `dist/assets/brand/louis-li-i3-dark-{16,32,180,192,512,1024}.png` | 六尺寸深色輸出；180px供Apple，192／512px供Manifest |
| `dist/assets/brand/louis-li-i3-dark.ico` | 深色32px PNG內嵌ICO |
| `dist/assets/brand/louis-li-i3.svg`及同名六PNG／ICO | 1.1.1藍版版本資源，保留供classic與歷史參考，不覆寫為深色 |
| `dist/assets/brand/louis-li-i3-blue-original.svg` | 改色前完整藍底master，與當時I3 SVG逐位元組相同 |
| `dist/assets/brand/louis-li-icon-{16,32,180,192,512,1024}.png` | 穩定維護輸出別名，正常匯出時同步目前深色原稿 |
| `dist/assets/mark.svg` | 工具沿用的共用SVG別名，匯出時同步深色原稿 |
| `dist/apple-touch-icon.png`／`favicon.ico` | 根目錄相容入口，與目前深色180／32px輸出一致 |
| `dist/site.webmanifest` | 安裝名稱、啟動設定與深色192／512px圖示清單 |
| `dist/data/header.js`的 `brandImage` | 新版指向 `assets/brand/louis-li-i3-dark.svg` |
| `dist/versions/1.1.1/header.js` | classic凍結設定，維持藍版I3路徑 |

深色切換前另有完整專案ZIP及Git備份tag，位置見 [主站結構](project-structure.md)。方案比較頁與 `concepts/` 的藍版原稿保留設計歷程，不因主站改色同步改寫。

## 重新匯出

在Windows專案根目錄執行：

```powershell
node scripts/build-brand-icons.mjs
node scripts/check-brand-icons.mjs
node scripts/check-site-shell.mjs
node scripts/check-workbench.mjs
```

匯出器從同一份master讀取滿版底色及polygon，透過Windows System.Drawing四倍取樣後縮小，不安裝圖片套件。正式版本檔名取自 `data/header.js.brandImage`；目前須保持dark路徑，避免把保留的藍版輸出當作本次目的檔。

一般維護會同步目前的穩定PNG／SVG別名、dark版本SVG／PNG／ICO、根目錄相容圖示、HTML圖示入口與Manifest；不把另一份手改座標保存在PNG匯出程式。原藍版 `louis-li-i3.*` 及 `blue-original.svg` 作保留檔，不是dark輸出的目的路徑。

目前匯出器支援512×512、單一實色底色與多個polygon。若改為曲線、漸層等其他SVG元素，需同步調整 `scripts/export-brand-icons.ps1`；該檔保留UTF-8 BOM供Windows PowerShell 5.1讀取中文。單純改網頁文字不需重新匯出；只有圖示或安裝名稱相關資料變動時才執行。

## 安裝身分與快取

新版HTML指向 `louis-li-i3-dark.svg`、`.ico`、`-180.png`，Manifest指向dark的192／512px PNG。新版元件與頁首資料使用同一個dark SVG；classic保留藍版圖示及1.1.1頁首／版次設定。

Manifest的 `id: './'`、`scope: './'`、`start_url: './index.html#home'` 維持不變；`#home` 現在是2.0工作台hero。換圖示資源網址不另建立App身分。相對資源支援網域根目錄及部署子目錄；安裝名稱仍取自共用profile與站名。

深色版本檔名讓瀏覽器請求新的圖示網址；穩定相容別名仍可能受既有快取影響。既有iPhone捷徑也可能保留系統圖示，不能保證換檔名立即更新。未以本機檔案或桌機瀏覽器結果冒稱實體iPhone安裝驗證；需要時由Safari分享選單重新加入主畫面。

本次沒有新增Service Worker或保證整站離線快取。部署結果以GitHub Actions對應提交為準，線上頁首、版次及圖檔核對另存 `.preview/workbench-v2-release.json`。

Apple的 [Web Clip設定](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html) 與 [W3C Manifest圖示遮罩規範](https://www.w3.org/TR/appmanifest/#icon-masks) 為原有設定參考。
