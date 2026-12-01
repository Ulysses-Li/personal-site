/*
 * 正式工作台頁首／頁尾｜資料取自 data/，本檔只管理結構、版次與舊網址。
 * 01 安全連結  02 頁首  03 頁尾  04 掛載與分享網址相容。
 * 保留 HTML 靜態後備；JavaScript 可用時才同步個人設定。
 */
(() => {
  'use strict';
  const { escape, safeHref, safeAssetPath } = window.SiteComponentUtils;

  // 僅接受錨點、明確站內 HTML 入口或 HTTPS／Email，不接受任意相對路徑。
  function localHref(value) {
    if (typeof value !== 'string') return '';
    if (/^#[a-z][a-z0-9-]*$/.test(value)) return value;
    if (/^(?:index|classic|library)\.html#[a-z][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)?$/.test(value)) return value;
    return safeHref(value, { allowMail: true });
  }
  function renderHeader(settings, header, { page = 'home' } = {}) {
    const name = settings.profile.name;
    const image = safeAssetPath(header.brandImage);
    const navigation = header.navigation.filter(item => item.visible !== false).map(item => {
      let href = localHref(item.href ?? `#${item.id}`);
      if (page === 'library') {
        if (['work', 'notes', 'resume'].includes(item.id)) href = `#${item.id}`;
        else if (href.startsWith('#')) href = 'index.html' + href;
      }
      return href ? `<a href="${escape(href)}" data-view="${escape(item.id)}">${escape(item.label)}</a>` : '';
    }).join('');
    const contact = header.contact;
    const contactHref = localHref(contact?.href);
    const homeHref = page === 'library' ? 'index.html#home' : '#home';
    const contactTarget = page === 'library' && contactHref.startsWith('#') ? 'index.html' + contactHref : contactHref;
    return `<a class="brand" href="${homeHref}" aria-label="${escape(name)} 首頁" data-build>
      ${image ? `<img src="${escape(image)}" width="40" height="40" alt="">` : ''}
      <span>${escape(name.toUpperCase())}<small>${escape(settings.siteName)}</small></span>
    </a>
    <button class="menu-toggle" type="button" aria-label="${escape(header.menu.expandLabel)}" aria-expanded="false" aria-controls="main-nav"><span></span><span></span><span></span></button>
    <nav id="main-nav" aria-label="${escape(header.navigationLabel)}" data-build>${navigation}</nav>
    ${contact?.visible !== false && contactTarget ? `<a class="original-link" href="${escape(contactTarget)}" data-build>${escape(contact.label)}</a>` : ''}`;
  }
  function renderFooter(settings, footer) {
    const year = Math.max(footer.copyright.startYear, new Date().getFullYear());
    const name = footer.copyright.uppercaseName ? settings.profile.name.toUpperCase() : settings.profile.name;
    const links = footer.links.map(link => {
      const href = localHref(settings.profile[link.profileKey]);
      const aria = String(link.ariaLabel ?? link.label).replace('{name}', settings.profile.name);
      return href ? `<a href="${escape(href)}" aria-label="${escape(aria)}"${link.external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escape(link.label)}</a>` : '';
    });
    for (const link of footer.navigation ?? []) {
      const href = localHref(link.href);
      if (href) links.push(`<a href="${escape(href)}">${escape(link.label)}</a>`);
    }
    return `<p data-build>© ${year} ${escape(name)}<span class="footer-divider">/</span>${escape(footer.tagline)}</p><div data-build>${links.join('')}</div>`;
  }

  // 舊分享網址進入新版閱讀頁；#work、#tools 仍是主首頁的段落。
  function resolveLegacyHash(hash) {
    let decoded;
    try { decoded = decodeURIComponent(hash); } catch { return ''; }
    return /^#(?:notes(?:\/[a-z0-9][a-z0-9-]*)?|resume|work\/[a-z0-9][a-z0-9-]*)$/.test(decoded) ? `library.html${decoded}` : '';
  }
  function followLegacyRoute() {
    if (document.body.dataset.page === 'library') return;
    const target = resolveLegacyHash(location.hash);
    if (target) location.replace(target);
  }
  function mount() {
    const { SITE_SETTINGS: settings, SITE_HEADER: header, SITE_FOOTER: footer, SITE_VERSION: version } = window;
    const headerNode = document.querySelector('[data-site-header]');
    const footerNode = document.querySelector('[data-site-footer]');
    const page = document.body.dataset.page === 'library' ? 'library' : 'home';
    if (headerNode) headerNode.innerHTML = renderHeader(settings, header, { page });
    if (footerNode) footerNode.innerHTML = renderFooter(settings, footer);
    // 只同步選取與收合狀態，點擊／鍵盤事件由各頁的內容程式管理。
    shell.header = {
      closeMenu() {
        headerNode?.classList.remove('is-open');
        const toggle = headerNode?.querySelector('.menu-toggle');
        toggle?.setAttribute('aria-expanded', 'false');
        toggle?.setAttribute('aria-label', header.menu.expandLabel);
      },
      setActive(view) {
        headerNode?.querySelectorAll('a[data-view]').forEach(link => {
          if (link.dataset.view === view) link.setAttribute('aria-current', 'page');
          else link.removeAttribute('aria-current');
        });
        this.closeMenu();
      }
    };
    document.documentElement.dataset.siteVersion = version.version;
    document.documentElement.dataset.siteSchemaVersion = String(settings.schemaVersion);
  }
  const shell = { mount, renderHeader, renderFooter, resolveLegacyHash, header: null };
  window.WorkbenchShell = shell;
  mount();
  followLegacyRoute();
  window.addEventListener('hashchange', followLegacyRoute);
})();
