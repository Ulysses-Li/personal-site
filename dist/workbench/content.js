/*
 * 內容與導覽｜01 共用資料、02 個人資訊、03 工具／作品、04 手機選單。
 * 正式個人資料仍改 data/site.js；工具與作品仍改 content.js。
 * 本檔只把共用資料帶入正式版，不增加另一份履歷或工具資料庫。
 */
(() => {
  'use strict';
  const siteRoot = new URL('../', document.currentScript.src);
  const profile = window.SITE_SETTINGS?.profile;
  const content = window.SITE_CONTENT;
  if (profile) {
    document.querySelectorAll('[data-profile]').forEach(node => {
      const value = profile[node.dataset.profile];
      if (typeof value === 'string') node.textContent = value;
    });
    const email = document.querySelector('[data-contact="email"]');
    if (email && /^[^\s@<>?]+@[^\s@<>?]+$/.test(profile.email)) email.href = `mailto:${profile.email}`;
    const github = document.querySelector('[data-contact="github"]');
    try {
      const url = new URL(profile.github);
      if (github && url.protocol === 'https:') github.href = url.href;
    } catch { /* 無效資料時保留 HTML 的可用入口。 */ }
  }
  document.querySelectorAll('[data-year]').forEach(node => { node.textContent = String(new Date().getFullYear()); });

  // 使用 textContent 更新文字；相對網址以正式主站根目錄解析。
  document.querySelectorAll('[data-tool]').forEach(node => {
    const tool = content?.tools?.find(item => item.id === node.dataset.tool);
    if (!tool) return;
    node.querySelector('[data-tool-title]').textContent = tool.title;
    node.querySelector('[data-tool-description]').textContent = tool.description;
    const url = new URL(tool.url, siteRoot);
    if (url.origin === location.origin || url.protocol === 'https:') node.href = url.href;
  });
  document.querySelectorAll('[data-project-summary]').forEach(node => {
    const project = content?.projects?.find(item => item.id === node.dataset.projectSummary);
    if (project) node.textContent = project.summary;
  });

  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  function closeMenu() {
    header.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', '展開導覽');
  }
  function syncNavigation() {
    const hash = location.hash || '#home';
    const current = [...header.querySelectorAll('nav a')].find(link => link.getAttribute('href') === hash);
    window.WorkbenchShell?.header?.setActive(current?.dataset.view ?? (hash === '#home' ? 'home' : ''));
  }
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '收合導覽' : '展開導覽');
  });
  header.querySelectorAll('nav a').forEach(link => link.addEventListener('click', () => {
    closeMenu();
    const href = link.getAttribute('href');
    const destination = href?.startsWith('#') ? document.querySelector(href) : null;
    if (destination) {
      destination.setAttribute('tabindex', '-1');
      destination.focus({ preventScroll: true });
    }
  }));
  document.addEventListener('click', event => {
    if (!header.querySelector('nav').contains(event.target) && !toggle.contains(event.target)) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || toggle.getAttribute('aria-expanded') !== 'true') return;
    const focusWasInsideMenu = header.querySelector('nav').contains(document.activeElement);
    closeMenu();
    if (focusWasInsideMenu) toggle.focus({ preventScroll: true });
  });
  window.addEventListener('hashchange', syncNavigation);
  window.matchMedia('(min-width:761px)').addEventListener('change', closeMenu);
  syncNavigation();
})();
