/*
 * 主站頁首資料｜改選單名稱、排列、聯絡按鈕與漢堡選單朗讀文字。
 * id 保留既有分享路由識別；href 指定首頁段落或 library.html 的新版功能頁。
 * visible:false 可隱藏入口，但保留該頁的網址與標題。
 * 首頁標題共用 data/site.js 的 siteName；舊版凍結設定在 versions/1.1.1/。
 */
window.SITE_HEADER = {
  schemaVersion: 1,
  brandMark: 'L.',
  // 深色 I3 正式版本；原稿編輯 louis-li-mark.svg，再執行 build-brand-icons.mjs 同步。
  // 完整藍底原稿保留於 assets/brand/louis-li-i3-blue-original.svg。
  // 換新標誌時更換此檔名，可讓瀏覽器及新安裝的主畫面捷徑讀取新版。
  brandImage: 'assets/brand/louis-li-i3-dark.svg',
  homeView: 'home',
  navigationLabel: '主要導覽',
  menu: {
    expandLabel: '展開導覽',
    collapseLabel: '收合導覽'
  },
  navigation: [
    { id: 'home', label: '關於我', href: '#about' },
    { id: 'work', label: '作品', href: '#work' },
    { id: 'tools', label: '小工具', href: '#tools' },
    { id: 'notes', label: '技術筆記', href: 'library.html#notes' },
    { id: 'resume', label: '個人履歷', href: 'library.html#resume' }
  ],
  contact: {
    visible: true,
    label: '與我聯絡',
    href: '#contact',
    profileKey: 'email'
  }
};
