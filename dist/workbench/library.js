/*
 * 深色內容閱讀頁｜共用 content.js，不另存一份作品、筆記或履歷資料。
 * 01 安全輸出與搜尋  02 清單  03 履歷  04 完整閱讀  05 網址與返回  06 互動。
 * #notes、#work、#resume 與 #notes/id、#work/id 可直接分享；經典版程式不受影響。
 */
(() => {
  'use strict';
  const data = window.SITE_CONTENT;
  const profile = window.SITE_SETTINGS?.profile;
  const utils = window.SiteComponentUtils;
  if (!data || !profile || !utils) return;
  const { escape, safeHref } = utils;
  const $ = selector => document.querySelector(selector);
  const main = $('#main-content');
  const categories = ['全部', ...new Set(data.knowledge.map(note => note.category))];
  const state = { query: '', category: '全部', view: null, kind: null, returnTo: null };
  const headings = { notes: '技術知識庫', work: '作品案例', resume: '個人履歷' };
  const fold = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase();
  const tags = values => (values ?? []).map(value => `<span class="tag">${escape(value)}</span>`).join('');
  const itemHash = (kind, id) => `#${kind === 'project' ? 'work' : 'notes'}/${encodeURIComponent(id)}`;

  // 01｜只接受明確的圖片／連結格式；資料文字一律跳脫，不當作 HTML。
  function imageHref(value) {
    if (typeof value !== 'string' || !/^(?:assets|tools)\/[a-zA-Z0-9_./-]+\.(?:svg|png|jpe?g|webp)$/.test(value)) return '';
    if (value.split('/').some(part => !part || part === '.' || part === '..')) return '';
    return value;
  }
  function sourceHref(value) {
    if (typeof value !== 'string') return '';
    if (/^#(?:home|about|tools|stack|contact)$/.test(value)) return 'index.html' + value;
    if (/^#(?:notes|work|resume)(?:\/[a-z0-9][a-z0-9-]*)?$/.test(value)) return value;
    if (/^tools\/[a-z0-9/_-]+\.html$/.test(value) && !value.split('/').includes('..')) return value;
    return safeHref(value);
  }
  function link(href, label, className = '') {
    if (!href) return '';
    const external = href.startsWith('https:');
    return `<a${className ? ` class="${escape(className)}"` : ''} href="${escape(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escape(label)}</a>`;
  }
  function filterNotes(query = '', category = '全部', items = data.knowledge) {
    const tokens = fold(query).trim().split(/\s+/).filter(Boolean);
    return items.filter(note => {
      const text = fold([note.title, note.category, note.description, ...(note.tags ?? []), ...(note.sections ?? []).flatMap(section => [section.heading, section.body])].join(' '));
      return (category === '全部' || note.category === category) && tokens.every(token => text.includes(token));
    });
  }
  function notesHash() {
    const params = new URLSearchParams();
    if (state.query.trim()) params.set('q', state.query.trim());
    if (state.category !== '全部') params.set('category', state.category);
    return '#notes' + (params.size ? '?' + params.toString() : '');
  }
  function syncSearchURL() {
    if (state.view !== 'notes') return;
    try { history.replaceState(history.state, '', notesHash()); }
    catch { /* 部分直接開檔環境可能限制 History API，仍保留本次搜尋與返回條件。 */ }
  }

  // 02｜搜尋／分類採交集；範本與待補案例狀態保留在清單上。
  function renderFilters() {
    $('#knowledge-filters').innerHTML = categories.map(category => `<button class="filter-button" type="button" data-category="${escape(category)}" aria-pressed="${category === state.category}">${escape(category)}</button>`).join('');
  }
  function renderNotes() {
    const filtered = filterNotes(state.query, state.category);
    const markup = filtered.map(note => `<button class="note-card" type="button" data-note="${escape(note.id)}">
      <span class="note-card-meta"><span>${escape(note.category)}</span><span>整理範本</span></span>
      <h2>${escape(note.title)}</h2><p>${escape(note.description.replace(/^整理範本[｜|]\s*/, ''))}</p>
      <span class="tag-list">${tags(note.tags)}</span><span class="note-card-footer">閱讀整理架構</span>
    </button>`).join('');
    $('#knowledge-list').innerHTML = markup;
    $('#results-count').textContent = `${filtered.length} 個整理主題 / 全部 ${data.knowledge.length} 個主題範本`;
    $('#knowledge-empty').hidden = filtered.length > 0;
    $('#reset-search').disabled = !state.query.trim() && state.category === '全部';
    document.querySelectorAll('[data-category]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.category === state.category)));
    return markup;
  }
  function coverFor(project) {
    const preview = (data.showcase ?? []).find(item => project.previewIds?.includes(item.id));
    const src = imageHref(project.cover) || imageHref(preview?.image);
    return { src, alt: project.coverAlt || (preview ? `${project.title}：${preview.label}的實際畫面` : '') };
  }
  function renderProjects() {
    const markup = data.projects.map(project => {
      const cover = coverFor(project);
      return `<a class="project-card" href="${escape(itemHash('project', project.id))}" data-project="${escape(project.id)}">
        <div class="project-card-media${cover.src ? '' : ' project-card-placeholder'}">${cover.src ? `<img src="${escape(cover.src)}" alt="${escape(cover.alt)}" width="1280" height="900" loading="lazy">` : `<span>${escape(project.category)}</span>`}</div>
        <div class="project-card-body"><p class="eyebrow">${escape(project.category)}</p><h2>${escape(project.title)}</h2><p>${escape(project.summary)}</p>
          <div class="tag-list">${tags(project.tags)}</div><div class="project-card-footer"><span>${escape(project.status)}</span><span>閱讀案例</span></div>
        </div></a>`;
    }).join('');
    $('#project-list').innerHTML = markup;
    return markup;
  }

  // 03｜履歷共用結構化資料，日期與成效以本人提供的內容為準。
  function renderResume() {
    const email = safeHref('mailto:' + profile.email, { allowMail: true });
    const contacts = [link(email, profile.email), link(safeHref(profile.github), 'GitHub'), link(safeHref(profile.website), profile.website)].filter(Boolean).join('');
    const employment = data.resume.employment;
    const education = data.resume.education ?? [];
    const certifications = data.resume.certifications ?? [];
    const skillGroups = data.resume.skillGroups ?? [];
    const projectOrder = data.resume.projectOrder ?? data.projects.map(project => project.id);
    const projects = projectOrder.map(id => data.projects.find(project => project.id === id)).filter(Boolean);
    const otherProjects = data.projects.filter(project => !projectOrder.includes(project.id));
    const markup = `<header class="resume-heading"><div><p class="eyebrow">${escape(profile.name.toUpperCase())} / CURRICULUM VITAE</p><h1 id="resume-title">${escape(profile.name)}</h1><p>${escape(profile.role)}</p></div><div class="resume-contact">${contacts}</div></header>
      <div class="resume-grid"><div class="resume-main">
        <section class="resume-section"><h2>個人摘要</h2><p>${escape(data.resume.summary)}</p>${data.resume.aiSummary ? `<p>${escape(data.resume.aiSummary)}</p>` : ''}</section>
        ${employment ? `<section class="resume-section"><h2>工作經歷</h2><div class="resume-item"><h3>${escape(employment.company)}</h3><p class="resume-meta resume-job-meta"><span>${escape(profile.role)}</span><span>${escape(employment.period || employment.status)}</span></p>${employment.responsibilities?.length ? `<ul>${employment.responsibilities.map(item => `<li>${escape(item)}</li>`).join('')}</ul>` : ''}</div></section>` : ''}
        ${data.resume.background ? `<section class="resume-section"><h2>加工與 CAD/CAM 背景</h2><p>${escape(data.resume.background)}</p></section>` : `<section class="resume-section"><h2>能力與應用</h2>${data.competencies.map(item => `<div class="resume-item"><h3>${escape(item.english)} / ${escape(item.title)}</h3><p>${escape(item.description)}</p></div>`).join('')}</section>`}
        <section class="resume-section"><h2>代表作品與實作</h2>${projects.map(project => `<article class="resume-item resume-project"><h3><a href="${escape(itemHash('project', project.id))}" data-project="${escape(project.id)}">${escape(project.title)}</a></h3><p>${escape(project.summary)}</p>${project.role ? `<p class="resume-scope">${escape(project.role)}</p>` : ''}<p class="resume-meta">${escape(project.status)}${project.roadmap ? ` · ${escape(project.roadmap)}` : ''}</p></article>`).join('')}</section>
        ${otherProjects.length ? `<section class="resume-section"><h2>其他作品與整理</h2><ul class="resume-other-projects">${otherProjects.map(project => `<li><a href="${escape(itemHash('project', project.id))}" data-project="${escape(project.id)}">${escape(project.title)}</a><p>${escape(project.summary)}</p></li>`).join('')}</ul></section>` : ''}
      </div><aside class="resume-aside">
        ${education.length ? `<section class="resume-section"><h2>學歷</h2>${education.map(item => `<div class="resume-item"><p><strong>${escape(item.school)}</strong><br>${escape(item.program)} · ${escape(item.status)}</p></div>`).join('')}</section>` : ''}
        ${certifications.length ? `<section class="resume-section"><h2>專業證照</h2>${certifications.map(item => `<div class="resume-item"><p><strong>${escape(item.name)}</strong><br>${escape(item.level)}</p></div>`).join('')}</section>` : ''}
        <section class="resume-section"><h2>技術與工具</h2>${skillGroups.length ? skillGroups.map(group => `<div class="resume-skill-group"><h3>${escape(group.title)}</h3><p>${group.items.map(escape).join('、')}</p></div>`).join('') : `<div class="tag-list">${tags(data.resume.skills)}</div>`}</section>
      </aside></div>`;
    $('#resume-content').innerHTML = markup;
    return markup;
  }

  // 04｜完整內容是一般文件頁；不使用舊版 dialog，也不移除文章的範本提醒。
  function backTarget(kind) {
    if (state.returnTo) return { href: state.returnTo.hash, label: '返回' + (headings[state.returnTo.view] || '清單') };
    return { href: kind === 'project' ? '#work' : notesHash(), label: kind === 'project' ? '返回作品案例' : '返回技術知識庫' };
  }
  function renderDetail(kind, item) {
    const back = backTarget(kind);
    if (!item) {
      const markup = `<div class="reader-toolbar">${link(back.href, back.label, 'reader-back')}${link('index.html#home', '回到首頁')}</div>
        <header class="reader-header"><p class="eyebrow">CONTENT NOT FOUND</p><h1 id="reader-title">找不到這份內容。</h1><p class="reader-lead">網址可能已變更，請返回清單重新選擇主題。</p></header><div class="reader-end">${link(back.href, back.label)}</div>`;
      $('#detail-content').innerHTML = markup;
      return markup;
    }
    const project = kind === 'project';
    const sections = (project ? [
      { heading: '問題與背景', body: item.context },
      ...(item.role ? [{ heading: '我的參與', body: item.role }] : []),
      { heading: '採用方法與實作', body: item.approach },
      { heading: '已知證據與限制', body: item.evidence },
      { heading: '接下來要完成的事', body: item.nextStep }
    ] : item.sections ?? []).filter(section => section.body);
    const cover = project ? coverFor(item) : { src: '' };
    const source = project ? sourceHref(item.url) : '';
    const previews = project ? (data.showcase ?? []).filter(preview => item.previewIds?.includes(preview.id)) : [];
    const tools = data.tools.map(tool => link(sourceHref(tool.url), tool.title)).join('');
    const markup = `<div class="reader-toolbar">${link(back.href, back.label, 'reader-back')}${link('index.html#home', '回到首頁')}</div>
      <header class="reader-header"><p class="eyebrow">${escape(item.category)} / ${escape(project ? item.status : '整理範本')}</p><h1 id="reader-title">${escape(item.title)}</h1><p class="reader-lead">${escape(project ? item.summary : item.description)}</p><div class="tag-list">${tags(item.tags)}</div></header>
      ${cover.src ? `<figure class="reader-cover"><img src="${escape(cover.src)}" alt="${escape(cover.alt)}" width="1280" height="900"></figure>` : ''}
      <div class="reader-layout"><article class="reader-body">${sections.map(section => `<section class="reader-section"><h2>${escape(section.heading)}</h2><p>${escape(section.body)}</p></section>`).join('')}</article>
        <aside class="reader-aside">${project ? `<section class="reader-aside-block"><h2>專案狀態</h2><p>${escape(item.status)}</p>${link(source, source.startsWith('https:') ? '查看網站' : '開啟專案入口')}${previews.map(preview => link(sourceHref(preview.url), preview.label)).join('')}</section>` : '<section class="reader-aside-block"><h2>內容狀態</h2><p>這是一份整理範本，尚不是已驗證的技術教學。補上自己的案例、適用條件、核對結果與來源後，再作為技術文章使用。</p></section>'}
          <section class="reader-aside-block"><h2>順手的小工具</h2>${tools}</section>
        </aside></div><div class="reader-end"><p>${project ? '案例內容依目前可公開的資料持續補充。' : '保留問題、條件與來源，讓下一次查找有依據。整理範本仍需補入實際案例與驗證紀錄。'}</p>${link(back.href, back.label, 'reader-back')}</div>`;
    $('#detail-content').innerHTML = markup;
    return markup;
  }

  // 05｜以 hash 保存頁面與搜尋條件；無效網址顯示空態，不沿用上一份文章。
  function parseRoute(hash) {
    let path;
    const raw = String(hash ?? '').replace(/^#/, '');
    const separator = raw.indexOf('?');
    const search = separator < 0 ? '' : raw.slice(separator + 1);
    const params = new URLSearchParams(search);
    const base = { kind: null, id: '', query: params.get('q') ?? '', category: params.get('category') || '全部', invalid: false };
    try { path = decodeURIComponent(separator < 0 ? raw : raw.slice(0, separator)); }
    catch { return { ...base, view: 'detail', invalid: true }; }
    if (!path) path = 'notes';
    if (['notes', 'work', 'resume'].includes(path)) return { ...base, view: path };
    const detail = path.match(/^(notes|work)\/([a-z0-9][a-z0-9-]*)$/);
    if (detail) {
      const kind = detail[1] === 'work' ? 'project' : 'note';
      const items = kind === 'project' ? data.projects : data.knowledge;
      return { ...base, view: 'detail', kind, id: detail[2], invalid: !items.some(item => item.id === detail[2]) };
    }
    return { ...base, view: 'detail', invalid: true };
  }
  function closeMenu() {
    window.WorkbenchShell?.header?.closeMenu();
    const header = $('[data-site-header]');
    header.classList.remove('is-open');
    $('.menu-toggle').setAttribute('aria-expanded', 'false');
    $('.menu-toggle').setAttribute('aria-label', window.SITE_HEADER.menu.expandLabel);
  }
  function focusMain() { main.focus({ preventScroll: true }); }
  function route({ initial = false } = {}) {
    const previousView = state.view;
    const parsed = parseRoute(location.hash);
    if (parsed.view === 'notes') {
      state.query = parsed.query;
      state.category = categories.includes(parsed.category) ? parsed.category : '全部';
      $('#knowledge-search').value = state.query;
      renderNotes();
    }
    const item = parsed.kind === 'project' ? data.projects.find(project => project.id === parsed.id) : parsed.kind === 'note' ? data.knowledge.find(note => note.id === parsed.id) : null;
    if (parsed.view === 'detail') renderDetail(parsed.kind, item);
    document.querySelectorAll('.library-view').forEach(section => {
      const current = section.dataset.view === parsed.view;
      section.hidden = !current;
      section.classList.toggle('is-active', current);
    });
    $('[data-view="detail"]').setAttribute('aria-labelledby', 'reader-title');
    const active = parsed.view === 'detail' ? parsed.kind === 'project' ? 'work' : 'notes' : parsed.view;
    window.WorkbenchShell?.header?.setActive(active);
    closeMenu();
    document.title = `${profile.name}｜${parsed.view === 'detail' ? item?.title || '找不到內容' : headings[parsed.view]}`;
    state.view = parsed.view;
    state.kind = parsed.kind;
    if (!initial) {
      const saved = state.returnTo;
      const currentListHash = parsed.view === 'notes' ? notesHash() : location.hash || `#${parsed.view}`;
      const restore = previousView === 'detail' && parsed.view === saved?.view && currentListHash === saved.hash;
      window.scrollTo({ top: restore ? saved.scrollY : 0, behavior: 'instant' });
      const opener = restore ? [...document.querySelectorAll('[data-note]')].find(node => node.dataset.note === saved.id) : null;
      const projectOpener = restore && !opener ? [...document.querySelectorAll('[data-project]')].find(node => node.dataset.project === saved.id && !node.closest('[hidden]')) : null;
      if (opener || projectOpener) (opener || projectOpener).focus({ preventScroll: true });
      else focusMain();
      if (parsed.view !== 'detail' && !restore) state.returnTo = null;
    }
  }
  function openDetail(kind, id, opener = null) {
    if (!['note', 'project'].includes(kind)) return '';
    if (state.view !== 'detail') state.returnTo = {
      view: state.view || (kind === 'project' ? 'work' : 'notes'),
      hash: state.view === 'notes' ? notesHash() : location.hash || '#work',
      scrollY: window.scrollY || 0,
      id
    };
    const hash = itemHash(kind, id);
    if (location.hash === hash) route();
    else location.hash = hash;
    return hash;
  }

  // 06｜事件委派保留重繪後的卡片；搜尋只 replace，開詳情才新增瀏覽器歷史。
  function bindEvents() {
    $('#knowledge-search').addEventListener('input', event => {
      state.query = event.target.value;
      renderNotes();
      syncSearchURL();
    });
    $('#reset-search').addEventListener('click', () => {
      state.query = '';
      state.category = '全部';
      $('#knowledge-search').value = '';
      renderNotes();
      syncSearchURL();
      $('#knowledge-search').focus({ preventScroll: true });
    });
    $('#print-resume').addEventListener('click', () => { renderResume(); window.print(); });
    window.addEventListener('beforeprint', renderResume);
    const header = $('[data-site-header]');
    const toggle = $('.menu-toggle');
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      header.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? window.SITE_HEADER.menu.collapseLabel : window.SITE_HEADER.menu.expandLabel);
    });
    document.addEventListener('click', event => {
      const target = event.target;
      if (!target?.closest) return;
      if (!$('#main-nav').contains(target) && !toggle.contains(target)) closeMenu();
      const skip = target.closest('.skip-link');
      if (skip) { event.preventDefault(); focusMain(); return; }
      const category = target.closest('[data-category]');
      if (category) {
        state.category = categories.includes(category.dataset.category) ? category.dataset.category : '全部';
        renderNotes();
        syncSearchURL();
        return;
      }
      const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || (event.button !== undefined && event.button !== 0);
      if (modified) return;
      const note = target.closest('[data-note]');
      const project = target.closest('[data-project]');
      if (note || project) {
        event.preventDefault();
        openDetail(project ? 'project' : 'note', (project || note).dataset[project ? 'project' : 'note'], project || note);
        return;
      }
      const back = target.closest('.reader-back');
      if (back && state.returnTo) {
        event.preventDefault();
        history.back();
        return;
      }
      const navLink = target.closest('a');
      if (navLink && header.contains(navLink)) {
        closeMenu();
        if (navLink.getAttribute('href') === location.hash) { event.preventDefault(); route(); }
      }
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || toggle.getAttribute('aria-expanded') !== 'true') return;
      const inMenu = $('#main-nav').contains(document.activeElement);
      closeMenu();
      if (inMenu) toggle.focus({ preventScroll: true });
    });
    window.addEventListener('hashchange', () => route());
    window.matchMedia('(min-width:761px)').addEventListener('change', closeMenu);
  }

  window.LibraryApp = {
    parseRoute, filterNotes, renderNotes, renderProjects, renderResume, renderDetail, route, openDetail,
    getState: () => ({ ...state, returnTo: state.returnTo ? { ...state.returnTo } : null })
  };
  renderFilters();
  renderNotes();
  renderProjects();
  renderResume();
  bindEvents();
  route({ initial: true });
})();
