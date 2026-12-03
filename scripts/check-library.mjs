/*
 * 新版閱讀頁離線檢查｜node scripts/check-library.mjs
 * 載入 library.html 的真實 defer 腳本；以記憶體 DOM 執行搜尋、路由與事件。
 * 僅使用 Node 內建模組，不啟動瀏覽器、伺服器或網路，不改寫內容資料。
 * 此模型核對互動契約；實際排版、原生瀏覽器焦點與列印輸出仍由 UI QA 驗證。
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { Element, parse } from './check-site-shell.mjs';

const dist = new URL('../dist/', import.meta.url);
const html = await readFile(new URL('library.html', dist), 'utf8');
const scriptNodes = parse(html).querySelectorAll('script[src]');
const scripts = await Promise.all(scriptNodes.map(async node => {
  const src = node.getAttribute('src');
  const url = new URL(src, dist);
  url.search = '';
  return { src, path: url.pathname.slice(dist.pathname.length), code: await readFile(url, 'utf8') };
}));
const baseQuery = Element.prototype.querySelectorAll;
const documents = new WeakMap();
const documentOf = node => node ? documents.get(node) ?? documentOf(node.parentElement) : null;

// 01｜擴充共用的精簡 DOM；所有畫面仍由正式 HTML 與正式 render 建立。
function descendants(node) { return node.children.flatMap(child => [child, ...descendants(child)]); }
// 原生 NodeList 可迭代且有 forEach，但沒有 Array 的 find／map；避免模型掩蓋瀏覽器錯誤。
function nodeList(items) {
  const list = { length: items.length, item: index => items[index] ?? null,
    forEach: callback => items.forEach((item, index) => callback(item, index, list)),
    entries: () => items.entries(), keys: () => items.keys(), values: () => items.values(),
    [Symbol.iterator]: () => items[Symbol.iterator]() };
  items.forEach((item, index) => { list[index] = item; });
  return list;
}
function matches(node, selector) {
  return selector.split(/,(?![^\[]*\])/).some(group => {
    const excluded = [...group.matchAll(/:not\(([^)]+)\)/g)].map(match => match[1]);
    const plain = group.replace(/:not\([^)]+\)/g, '').trim();
    if (excluded.some(part => matches(node, part))) return false;
    if (plain === '*') return true;
    if (plain.includes('>')) {
      const pieces = plain.split('>').map(part => part.trim());
      let current = node;
      for (const part of pieces.reverse()) {
        if (!current || !matches(current, part)) return false;
        current = current.parentElement;
      }
      return true;
    }
    const parent = node.parentElement;
    if (!parent) return false;
    return baseQuery.call(parent, plain).includes(node);
  });
}
Element.prototype.matches = function (selector) { return matches(this, selector); };
Element.prototype.closest = function (selector) {
  for (let node = this; node; node = node.parentElement) if (matches(node, selector)) return node;
  return null;
};
Element.prototype.querySelectorAll = function (selector) {
  if (!selector.includes(',') && !selector.includes('>') && !selector.includes(':') && selector !== '*') return nodeList(baseQuery.call(this, selector));
  return nodeList(descendants(this).filter(node => matches(node, selector)));
};
Element.prototype.querySelector = function (selector) { return this.querySelectorAll(selector)[0] ?? null; };
Element.prototype.hasAttribute = function (name) { return this.getAttribute(name) !== null; };
Element.prototype.focus = function () { documentOf(this).activeElement = this; };
Element.prototype.blur = function () { documentOf(this).activeElement = documentOf(this).body; };
Element.prototype.scrollIntoView = function () { documentOf(this)._environment.lastScrollTarget = this; };
Element.prototype.getBoundingClientRect = function () { return { top: 0, left: 0, width: 800, height: 44, right: 800, bottom: 44 }; };
Element.prototype.dispatchEvent = function (event) {
  event.target ??= this;
  event.preventDefault ??= function () { this.defaultPrevented = true; };
  event.stopPropagation ??= function () { this.cancelBubble = true; };
  for (let current = this; current; current = event.bubbles === false || event.cancelBubble ? null : current.parentElement) {
    event.currentTarget = current;
    for (const callback of [...(current.listeners.get(event.type) ?? [])]) callback.call(current, event);
  }
  return !event.defaultPrevented;
};
Element.prototype.click = function () {
  if (this.disabled) return;
  const event = { type: 'click', button: 0, bubbles: true };
  this.dispatchEvent(event);
  const anchor = this.closest('a[href]');
  if (anchor && !event.defaultPrevented) documentOf(this)._environment.location.href = anchor.href;
};
for (const name of ['hidden', 'disabled']) Object.defineProperty(Element.prototype, name, {
  configurable: true,
  get() { return this.hasAttribute(name); },
  set(value) { if (value) this.setAttribute(name, ''); else this.removeAttribute(name); }
});
Object.defineProperties(Element.prototype, {
  id: { configurable: true, get() { return this.getAttribute('id') ?? ''; } },
  value: { configurable: true, get() { return this._value ?? this.getAttribute('value') ?? ''; }, set(value) { this._value = String(value); } },
  href: { configurable: true, get() { return new URL(this.getAttribute('href') ?? '', documentOf(this).baseURI).href; }, set(value) { this.setAttribute('href', value); } },
  isConnected: { configurable: true, get() { return Boolean(documentOf(this)?.contains(this)); } },
  dataset: { configurable: true, get() {
    return this._liveDataset ??= new Proxy({}, {
      get: (_, key) => this.getAttribute('data-' + String(key).replace(/[A-Z]/g, char => '-' + char.toLowerCase())) ?? undefined,
      set: (_, key, value) => { this.setAttribute('data-' + String(key).replace(/[A-Z]/g, char => '-' + char.toLowerCase()), value); return true; }
    });
  } }
});

function boot({ hash = '#notes', url = 'https://example.test/library.html' } = {}) {
  const document = parse(html);
  const events = new Map(), queue = [], historyEntries = [], historyCalls = [];
  let currentURL = new URL(url), historyIndex = 0, printCalls = 0;
  currentURL.hash = hash;
  historyEntries.push({ url: currentURL.href, state: null });
  const environment = { document, historyCalls, historyEntries, flush, printCount: () => printCalls };
  document._environment = environment;
  documents.set(document, document);
  document.activeElement = document.body;
  document.title = document.querySelector('title').textContent;
  Object.defineProperty(document, 'baseURI', { get: () => currentURL.href });
  document.getElementById = id => document.querySelector('#' + id);
  document.createElement = tag => { const node = new Element(tag); documents.set(node, document); return node; };
  const schedule = callback => { queue.push(callback); return queue.length; };
  const dispatchWindow = event => { for (const callback of [...(events.get(event.type) ?? [])]) callback(event); };
  function navigate(value, { replace = false, history = false } = {}) {
    const previous = currentURL.href;
    currentURL = new URL(value, previous);
    if (previous === currentURL.href && !history) return;
    if (replace) historyEntries[historyIndex] = { url: currentURL.href, state: null };
    else if (!history) {
      historyEntries.splice(historyIndex + 1);
      historyEntries.push({ url: currentURL.href, state: null });
      historyIndex++;
    }
    if (new URL(previous).hash !== currentURL.hash) schedule(() => dispatchWindow({ type: 'hashchange', oldURL: previous, newURL: currentURL.href }));
  }
  const location = {
    get href() { return currentURL.href; }, set href(value) { navigate(value); },
    get hash() { return currentURL.hash; }, set hash(value) { const next = new URL(currentURL); next.hash = value; navigate(next.href); },
    get pathname() { return currentURL.pathname; }, get search() { return currentURL.search; },
    get origin() { return currentURL.origin; }, get protocol() { return currentURL.protocol; },
    replace: value => navigate(value, { replace: true }), assign: value => navigate(value),
    toString: () => currentURL.href
  };
  environment.location = location;
  const history = {
    get length() { return historyEntries.length; }, get state() { return historyEntries[historyIndex].state; },
    replaceState(state, _title, value = currentURL.href) {
      currentURL = new URL(value, currentURL); historyEntries[historyIndex] = { url: currentURL.href, state };
      historyCalls.push({ type: 'replaceState', url: currentURL.href, state });
    },
    pushState(state, _title, value = currentURL.href) {
      currentURL = new URL(value, currentURL); historyEntries.splice(historyIndex + 1);
      historyEntries.push({ url: currentURL.href, state }); historyIndex++;
      historyCalls.push({ type: 'pushState', url: currentURL.href, state });
    },
    go(delta) {
      const nextIndex = historyIndex + delta;
      if (nextIndex < 0 || nextIndex >= historyEntries.length) return;
      const previous = currentURL.href;
      historyIndex = nextIndex;
      currentURL = new URL(historyEntries[historyIndex].url);
      schedule(() => dispatchWindow({ type: 'popstate', state: history.state }));
      if (new URL(previous).hash !== currentURL.hash) schedule(() => dispatchWindow({ type: 'hashchange', oldURL: previous, newURL: currentURL.href }));
    },
    back() { history.go(-1); }, forward() { history.go(1); }
  };
  const context = vm.createContext({
    document, location, history, URL, URLSearchParams, console,
    setTimeout: callback => schedule(callback), clearTimeout() {},
    requestAnimationFrame: callback => schedule(callback), cancelAnimationFrame() {},
    matchMedia: query => ({ matches: /max-width/.test(query), addEventListener() {}, removeEventListener() {} }),
    addEventListener(type, callback) { if (!events.has(type)) events.set(type, new Set()); events.get(type).add(callback); },
    removeEventListener(type, callback) { events.get(type)?.delete(callback); },
    print() { printCalls++; }, scrollX: 0, scrollY: 0,
    scrollTo(first, second) { context.scrollX = typeof first === 'object' ? first.left ?? context.scrollX : first; context.scrollY = typeof first === 'object' ? first.top ?? context.scrollY : second; }
  });
  context.window = context;
  environment.context = context;
  environment.history = history;
  environment.fire = (node, type, options = {}) => node.dispatchEvent({ type, bubbles: true, ...options });
  function flush() { for (let count = 0; queue.length; count++) { assert.ok(count < 100, '事件佇列不可無限循環'); queue.shift()(); } }
  for (const script of scripts) {
    document.currentScript = { src: new URL(script.src, currentURL).href };
    vm.runInContext(script.code, context, { filename: script.path, timeout: 2000 });
  }
  document.currentScript = null;
  flush();
  environment.app = context.LibraryApp;
  assert.ok(environment.app, '必須由真實 library.js 公開 LibraryApp');
  return environment;
}

const ids = items => Array.from(items, item => item.id);
const $ = (env, id) => env.document.getElementById(id);
const state = env => env.app.getState();
const results = [];
async function check(label, operation) {
  try { await operation(); results.push({ label, passed: true }); console.log(`通過｜${label}`); }
  catch (error) { results.push({ label, passed: false }); console.error(`失敗｜${label}\n${String(error.stack ?? error).slice(0, 2400)}`); }
}
function show(env, hash) { env.location.hash = hash; env.flush(); }
function input(env, value) { $(env, 'knowledge-search').value = value; env.fire($(env, 'knowledge-search'), 'input'); env.flush(); }
function assertView(env, view, active = view) {
  const views = env.document.querySelectorAll('section.library-view');
  assert.equal(views.length, 4);
  for (const node of views) assert.equal(node.hidden, node.dataset.view !== view, `可見頁面應為 ${view}`);
  const nav = env.document.querySelector('header nav');
  const selected = nav.querySelectorAll('[aria-current="page"]');
  assert.equal(selected.length, 1, '主導覽僅有一個目前頁面');
  assert.equal(new URL(selected[0].href).hash, '#' + active);
  assert.equal(state(env).view, view);
}
function actionIn(node, pattern) { return descendants(node).find(item => ['a', 'button'].includes(item.tagName) && pattern.test(item.textContent)); }
function assertNoUnsafeHTML(markup) {
  const rendered = parse(markup);
  assert.equal(rendered.querySelectorAll('script,iframe,object,embed').length, 0);
  for (const node of descendants(rendered)) {
    for (const [name, value] of node.attributes) {
      assert.ok(!/^on/i.test(name), '文字不可產生事件屬性');
      if (['href', 'src'].includes(name)) assert.ok(!/^(?:javascript|data|vbscript):/i.test(value), '不得產生可執行 URL');
    }
  }
}

// 02｜真正依賴、資料筆數、搜尋交集與實際 UI 更新。
await check('正式 HTML 載入本機 defer 依賴，閱讀頁與可存取節點完整', async () => {
  const expected = ['data/site.js', 'data/header.js', 'data/footer.js', 'data/version.js', 'content.js', 'components/shared.js', 'components/workbench-shell.js', 'workbench/library.js'];
  assert.deepEqual(scripts.map(script => script.path), expected);
  for (const node of scriptNodes) { assert.ok(node.hasAttribute('defer')); assert.ok(!node.hasAttribute('async')); }
  for (const script of scripts) { new vm.Script(script.code); assert.ok(!/\b(?:fetch|importScripts)\s*\(|\bnew\s+(?:XMLHttpRequest|WebSocket|Worker)\s*\(/.test(script.code)); }
  const env = boot();
  for (const id of ['main-content', 'knowledge-search', 'reset-search', 'knowledge-filters', 'results-count', 'knowledge-list', 'knowledge-empty', 'project-list', 'print-resume', 'resume-content', 'detail-content']) assert.ok($(env, id), '缺少 #' + id);
  assert.equal($(env, 'main-content').getAttribute('tabindex'), '-1');
  assert.equal($(env, 'results-count').getAttribute('aria-live'), 'polite');
  const allIds = Array.from(env.document.querySelectorAll('[id]'), node => node.id);
  assert.equal(new Set(allIds).size, allIds.length, '動態內容不得重複 id');
  assertView(env, 'notes');
});

await check('實際 8 筆筆記、9 筆作品與 profile 共用引用保持', () => {
  const env = boot(), data = env.context.SITE_CONTENT;
  assert.equal(data.knowledge.length, 8); assert.equal(data.projects.length, 9);
  for (const id of ['support-center', 'engineering-notebook', 'personal-website', 'study', 'cnc-tools', 'workhub', 'nc-helix-drill', 'thread-insert-selector', 'business-card-recognition']) {
    assert.ok(data.projects.some(project => project.id === id), `保留作品 ${id}`);
  }
  assert.equal(data.profile, env.context.SITE_SETTINGS.profile);
  assert.deepEqual(ids(env.app.filterNotes()), ['cnc-problem-record', 'cam-review-checklist', 'chamfer-deburr-selection', 'thread-milling-application', 'workflow-to-web-tool', 'web-data-maintenance', 'technical-translation-review', 'ai-document-to-action']);
  const notesHTML = env.app.renderNotes();
  assert.equal(typeof notesHTML, 'string');
  for (const note of data.knowledge) assert.ok($(env, 'knowledge-list').textContent.includes(note.title));
  const projectsHTML = env.app.renderProjects();
  assert.equal(typeof projectsHTML, 'string');
  for (const project of data.projects) assert.ok($(env, 'project-list').textContent.includes(project.title));
});

await check('NFKC、大小寫、多詞 AND、全文與分類交集由真實 filterNotes 執行', () => {
  const { app } = boot();
  assert.deepEqual(ids(app.filterNotes('ＣＡＭ 刀路')), ['cam-review-checklist']);
  assert.deepEqual(ids(app.filterNotes('ｊａｖａｓｃｒｉｐｔ')), ['workflow-to-web-tool']);
  assert.deepEqual(ids(app.filterNotes('匿名化', 'CNC / CAM')), ['cnc-problem-record']);
  assert.deepEqual(ids(app.filterNotes('Firebase', 'Web 開發')), ['web-data-maintenance']);
  assert.deepEqual(ids(app.filterNotes('', '刀具應用')), ['chamfer-deburr-selection', 'thread-milling-application']);
  assert.deepEqual(ids(app.filterNotes('CAM', 'AI 工作流')), []);
  assert.deepEqual(ids(app.filterNotes('不存在的交集字詞')), []);
});

await check('搜尋與分類事件更新結果、URL 與 aria，逐鍵輸入不增加歷史', () => {
  const env = boot();
  input(env, 'Firebase');
  assert.equal(state(env).query, 'Firebase');
  assert.equal(env.app.filterNotes(state(env).query, state(env).category).length, 1);
  assert.ok($(env, 'knowledge-list').textContent.includes('網站資料怎麼存'));
  const category = actionIn($(env, 'knowledge-filters'), /^Web 開發$/);
  assert.ok(category); category.click(); env.flush();
  assert.equal(state(env).category, 'Web 開發');
  assert.equal(actionIn($(env, 'knowledge-filters'), /^Web 開發$/).getAttribute('aria-pressed'), 'true');
  const parsed = env.app.parseRoute(env.location.hash);
  assert.equal(parsed.query, state(env).query); assert.equal(parsed.category, state(env).category);
  input(env, 'Firebase 不存在的詞');
  assert.equal($(env, 'knowledge-empty').hidden, false);
  assert.equal($(env, 'knowledge-list').textContent.trim(), '');
  assert.match($(env, 'results-count').textContent, /0/);
  assert.equal(env.historyEntries.length, 1, '搜尋／分類使用 replaceState');
  assert.ok(env.historyCalls.filter(call => call.type === 'replaceState').length >= 2);
  $(env, 'reset-search').click(); env.flush();
  assert.equal($(env, 'knowledge-search').value, '');
  assert.equal(state(env).query, ''); assert.equal(state(env).category, '全部');
  assert.equal($(env, 'knowledge-empty').hidden, true);
  assert.equal(env.app.filterNotes(state(env).query, state(env).category).length, 8);
});

// 03｜分享網址、獨立頁面、詳情返回與事件綁定。
await check('有效、編碼與帶搜尋參數的深連結解析正確', () => {
  const { app } = boot();
  for (const [hash, view, kind, id] of [['#notes', 'notes', null, null], ['#work', 'work', null, null], ['#resume', 'resume', null, null], ['#notes/cnc-problem-record', 'detail', 'note', 'cnc-problem-record'], ['#work/support-center', 'detail', 'project', 'support-center'], ['#notes/%63nc-problem-record', 'detail', 'note', 'cnc-problem-record']]) {
    const route = app.parseRoute(hash);
    assert.equal(route.view, view, hash); assert.equal(route.kind, kind, hash);
    assert.equal(route.id || null, id, hash); assert.equal(route.invalid, false, hash);
  }
  const route = app.parseRoute('#notes?q=CAM%20%E5%88%80%E8%B7%AF&category=CNC%20%2F%20CAM');
  assert.equal(route.query, 'CAM 刀路'); assert.equal(route.category, 'CNC / CAM');
});

await check('未知 id、未知頁與損壞編碼都呈現無效詳情空態', () => {
  for (const hash of ['#notes/does-not-exist', '#work/does-not-exist', '#unknown', '#notes/%zz']) {
    const env = boot({ hash });
    assert.equal(env.app.parseRoute(hash).invalid, true, hash);
    assertView(env, 'detail', hash.startsWith('#work/') ? 'work' : 'notes');
    assert.match($(env, 'detail-content').textContent, /找不到|不存在|無法|無效/);
    assert.ok(actionIn($(env, 'detail-content'), /返回|回到|知識|作品/));
  }
});

await check('路由切換四個 section、導覽 aria 與完整筆記／作品內容', () => {
  const env = boot();
  show(env, '#work'); assertView(env, 'work');
  show(env, '#resume'); assertView(env, 'resume');
  const resume = $(env, 'resume-content');
  const data = env.context.SITE_CONTENT;
  assert.ok(resume.textContent.includes(env.context.SITE_SETTINGS.profile.name));
  assert.ok(resume.textContent.includes(data.resume.employment.period));
  for (const responsibility of data.resume.employment.responsibilities) assert.ok(resume.textContent.includes(responsibility));
  assert.ok(resume.textContent.includes(data.resume.background));
  assert.ok(resume.textContent.includes(data.resume.aiSummary));
  assert.deepEqual(Array.from(resume.querySelectorAll('.resume-project a'), anchor => anchor.dataset.project), Array.from(data.resume.projectOrder));
  for (const group of data.resume.skillGroups) {
    assert.ok(resume.textContent.includes(group.title));
    for (const item of group.items) assert.ok(resume.textContent.includes(item));
  }
  for (const project of data.projects) assert.ok(resume.textContent.includes(project.title), `履歷保留 ${project.id}`);
  assert.ok(!resume.textContent.includes('資料待補'));
  for (const gap of data.resume.gaps) assert.ok(!resume.textContent.includes(gap));
  for (const field of ['projectOrder', 'skillGroups', 'aiSummary', 'background']) delete data.resume[field];
  delete data.resume.employment.period;
  delete data.resume.employment.responsibilities;
  assert.doesNotThrow(() => env.app.renderResume(), '舊版履歷資料仍可輸出');
  assert.ok(resume.textContent.includes(data.resume.skills[0]));
  assert.equal(resume.querySelectorAll('.resume-project').length, data.projects.length);
  show(env, '#notes/cnc-problem-record'); assertView(env, 'detail', 'notes');
  const note = env.context.SITE_CONTENT.knowledge[0];
  for (const part of note.sections) assert.ok($(env, 'detail-content').textContent.includes(part.body));
  assert.ok(env.document.title.includes(note.title));
  show(env, '#work/support-center'); assertView(env, 'detail', 'work');
  assert.ok($(env, 'detail-content').textContent.includes(env.context.SITE_CONTENT.projects[0].evidence));
});

await check('詳情返回保留列表 URL、搜尋分類、捲動與原入口焦點', () => {
  const env = boot({ hash: '#notes?q=CAM&category=CNC%20%2F%20CAM' });
  const initialHash = env.location.hash;
  const opener = actionIn($(env, 'knowledge-list'), /CAM/);
  assert.ok(opener); opener.focus(); env.context.scrollY = 487;
  env.app.openDetail('note', 'cam-review-checklist', opener); env.flush();
  assertView(env, 'detail', 'notes'); assert.ok(state(env).returnTo);
  const back = actionIn($(env, 'detail-content'), /返回|回到/);
  assert.ok(back); back.click(); env.flush();
  assertView(env, 'notes');
  assert.equal(env.location.hash, initialHash);
  assert.equal(state(env).query, 'CAM'); assert.equal(state(env).category, 'CNC / CAM');
  assert.equal(env.context.scrollY, 487);
  assert.ok(env.document.activeElement !== env.document.body);
  assert.ok(env.document.activeElement.isConnected, '恢復焦點不得落在已移除的舊節點');
  assert.match(env.document.activeElement.textContent, /CAM/);
});

await check('原生 back／forward 保留搜尋，從詳情改點主導覽則重設條件與捲動', () => {
  const env = boot({ hash: '#notes?q=CAM&category=CNC%20%2F%20CAM' });
  const listHash = env.location.hash;
  env.context.scrollY = 392;
  const opener = $(env, 'knowledge-list').querySelector('[data-note="cam-review-checklist"]');
  env.app.openDetail('note', 'cam-review-checklist', opener); env.flush();
  assert.equal(env.history.length, 2);
  env.history.back(); env.flush();
  assert.equal(env.location.hash, listHash); assertView(env, 'notes');
  assert.equal(env.context.scrollY, 392);
  assert.equal(env.document.activeElement.dataset.note, 'cam-review-checklist');
  env.history.forward(); env.flush(); assertView(env, 'detail', 'notes');
  const notesNav = [...env.document.querySelectorAll('header nav a')].find(link => new URL(link.href).hash === '#notes');
  notesNav.click(); env.flush();
  assertView(env, 'notes'); assert.equal(env.location.hash, '#notes');
  assert.equal(state(env).query, ''); assert.equal(state(env).category, '全部');
  assert.equal(env.context.scrollY, 0, '清單條件不同時不得恢復舊捲動');
});

await check('從履歷開作品再返回，恢復履歷及可見的原入口焦點', () => {
  const env = boot({ hash: '#resume' });
  const opener = $(env, 'resume-content').querySelector('[data-project="support-center"]');
  assert.ok(opener); opener.focus(); env.context.scrollY = 615;
  opener.click(); env.flush(); assertView(env, 'detail', 'work');
  actionIn($(env, 'detail-content'), /返回/).click(); env.flush();
  assertView(env, 'resume'); assert.equal(env.context.scrollY, 615);
  assert.ok($(env, 'resume-content').contains(env.document.activeElement));
  assert.equal(env.document.activeElement.dataset.project, 'support-center');
  assert.equal(env.document.activeElement.closest('[hidden]'), null);
});

await check('真實列印按鈕、手機選單、Escape 與同頁導覽事件可執行', () => {
  const env = boot({ hash: '#resume' });
  $(env, 'print-resume').click(); env.flush(); assert.equal(env.printCount(), 1);
  const toggle = env.document.querySelector('.menu-toggle'), nav = env.document.querySelector('header nav');
  toggle.click(); assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  nav.querySelector('a').focus(); env.fire(env.document, 'keydown', { key: 'Escape' }); env.flush();
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  toggle.click(); assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  const samePage = [...nav.querySelectorAll('a')].find(link => new URL(link.href).hash === '#resume');
  assert.ok(samePage); samePage.click(); env.flush();
  assert.equal(toggle.getAttribute('aria-expanded'), 'false'); assertView(env, 'resume');
});

// 04｜只在記憶體提供惡意文字及 URL；不污染正式 schema／內容。
await check('正式詳情 render 跳脫文字，不把惡意文字或 URL 當成 HTML 執行', () => {
  const env = boot(), data = env.context.SITE_CONTENT;
  const payload = '<img src=x onerror="alert(1)"><script>alert(1)</script> & "文字"';
  const note = { ...data.knowledge[0], title: payload, description: payload, tags: [payload], sections: [{ heading: payload, body: payload }] };
  const noteHTML = env.app.renderDetail('note', note);
  assert.equal(typeof noteHTML, 'string'); assertNoUnsafeHTML(noteHTML);
  assert.ok($(env, 'detail-content').textContent.includes(payload));
  for (const url of ['javascript:alert(1)', 'data:text/html,<svg onload=alert(1)>', 'vbscript:msgbox(1)']) {
    const project = { ...data.projects[0], title: payload, summary: payload, context: payload, url };
    const markup = env.app.renderDetail('project', project);
    assert.equal(typeof markup, 'string'); assertNoUnsafeHTML(markup);
  }
  data.resume.aiSummary = payload;
  data.resume.background = payload;
  data.resume.employment.period = payload;
  data.resume.employment.responsibilities = [payload];
  data.resume.skillGroups = [{ title: payload, items: [payload] }];
  const resumeHTML = env.app.renderResume();
  assertNoUnsafeHTML(resumeHTML);
  assert.ok($(env, 'resume-content').textContent.includes(payload));
});

await check('根目錄、部署子目錄與 file 開檔的首頁／工具／作品路徑正確', async () => {
  for (const base of ['https://example.test/library.html', 'https://example.test/sub/project/library.html', 'file:///C:/site/library.html']) {
    const env = boot({ url: base, hash: '#work/engineering-notebook' });
    const siteRoot = new URL('./', base);
    for (const link of env.document.querySelectorAll('a[href]')) {
      const raw = link.getAttribute('href');
      if (/^(?:[a-z]+:|#)/i.test(raw)) continue;
      const target = new URL(raw, base);
      assert.ok(target.href.startsWith(siteRoot.href), `站內連結不可離開部署目錄：${raw}`);
      const relativePath = target.pathname.slice(siteRoot.pathname.length);
      await readFile(new URL(relativePath, dist));
    }
    const project = env.context.SITE_CONTENT.projects.find(item => item.id === 'engineering-notebook');
    env.app.renderDetail('project', project);
    const home = [...$(env, 'detail-content').querySelectorAll('a[href]')].find(link => new URL(link.href).hash === '#home');
    assert.ok(home, '本站作品需提供首頁入口');
    assert.equal(home.href, new URL('index.html#home', siteRoot).href);
  }
});

const failures = results.filter(result => !result.passed);
console.log(`\n新版閱讀頁：${results.length - failures.length}/${results.length} 組通過。`);
console.log('範圍：真實腳本的資料、搜尋、render、路由、history／事件、文字安全與相對網址；不代替瀏覽器排版與列印 QA。');
if (failures.length) process.exitCode = 1;
