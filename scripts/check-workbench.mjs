/*
 * 正式工程工作台離線檢查｜node scripts/check-workbench.mjs
 * 使用正式 HTML／資料／程式及共用精簡 DOM；不連線、不啟動瀏覽器。
 * 驗證靜態入口、真實 shell／內容更新與網址遷移；動畫節奏、焦點及畫面由瀏覽器 QA 檢查。
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { parse } from './check-site-shell.mjs';

// 01｜本機依賴：查詢參數用於快取識別，讀檔時移除 query／hash。
const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
const html = await readFile(new URL('index.html', dist), 'utf8');
const css = await readFile(new URL('workbench/styles.css', dist), 'utf8');
const required = [
  'data/site.js', 'data/header.js', 'data/footer.js', 'data/version.js',
  'content.js', 'components/shared.js', 'components/workbench-shell.js',
  'workbench/content.js', 'workbench/motion.js', 'workbench/greeting-strokes.js',
  'workbench/farewell-strokes.js', 'workbench/particles.js'
];
const source = new Map(await Promise.all(required.map(async path => [path, await readFile(new URL(path, dist), 'utf8')])));
function localFile(reference) {
  assert.ok(typeof reference === 'string' && reference && !/^(?:[a-z][a-z\d+.-]*:|[\\/])/i.test(reference), `須使用站內相對資源：${reference}`);
  const url = new URL(reference, dist);
  assert.ok(url.href.startsWith(dist.href), `不可離開 dist：${reference}`);
  url.search = '';
  url.hash = '';
  return url;
}
function assetPath(reference) {
  return decodeURIComponent(localFile(reference).pathname.slice(dist.pathname.length));
}
const hasClass = (element, name) => element.classList.contains(name);
const navigationIds = ['home', 'work', 'tools', 'notes', 'resume'];
const toolIds = ['machining-calculator', 'fanuc-macro', 'badminton'];

// 02｜只提供正式 shell／內容程式會使用的 DOM 和事件登記，不模擬動畫或互動結果。
function boot({ href = 'https://example.invalid/index.html', content = false, mutate } = {}) {
  const document = parse(html);
  const location = new URL(href);
  const redirects = [];
  location.replace = target => redirects.push(new URL(target, location.href).href);
  document.activeElement = document.body;
  const listeners = new Map();
  const addEventListener = (name, callback) => {
    if (!listeners.has(name)) listeners.set(name, new Set());
    listeners.get(name).add(callback);
  };
  const context = vm.createContext({
    URL, document, location, addEventListener,
    removeEventListener: (name, callback) => listeners.get(name)?.delete(callback),
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    history: { replaceState(_state, _title, target) { location.href = new URL(target, location.href).href; } }
  });
  context.window = context;
  for (const path of required) {
    if (['workbench/motion.js', 'workbench/particles.js'].includes(path) || (path === 'workbench/content.js' && !content)) continue;
    if (path === 'components/workbench-shell.js') mutate?.(context);
    document.currentScript = { src: new URL(path, new URL('./', location.href)).href };
    vm.runInContext(source.get(path), context, { filename: path, timeout: 1000 });
  }
  document.currentScript = null;
  return { context, document, redirects, listeners };
}

const results = [];
async function check(label, operation) {
  try { await operation(); results.push(true); console.log(`通過｜${label}`); }
  catch (error) { results.push(false); console.error(`失敗｜${label}\n${String(error.stack ?? error).slice(0, 2300)}`); }
}

// 03｜文件結構與資料契約。
await check('新首頁本機依賴可讀、defer 順序正確，不混載舊 SPA', async () => {
  const document = parse(html);
  const scripts = document.querySelectorAll('script');
  const paths = scripts.map(script => assetPath(script.getAttribute('src')));
  assert.equal(new Set(paths).size, paths.length);
  for (const path of required) assert.ok(paths.includes(path), `缺少 ${path}`);
  for (const script of scripts) {
    assert.notEqual(script.getAttribute('defer'), null);
    assert.equal(script.getAttribute('async'), null);
    assert.notEqual(script.getAttribute('type'), 'module');
    await readFile(localFile(script.getAttribute('src')));
  }
  for (const [path, code] of source) {
    new vm.Script(code, { filename: path });
    assert.ok(!/\b(?:fetch|importScripts)\s*\(|\bnew\s+(?:XMLHttpRequest|WebSocket|Worker)\s*\(|\bimport\s*\(/.test(code), `${path} 不可有動態網路／模組依賴`);
  }
  const before = (first, second) => assert.ok(paths.indexOf(first) < paths.indexOf(second), `${first} 必須先於 ${second}`);
  before('data/site.js', 'content.js');
  for (const path of ['data/site.js', 'data/header.js', 'data/footer.js', 'data/version.js', 'components/shared.js']) before(path, 'components/workbench-shell.js');
  before('content.js', 'workbench/content.js');
  before('components/workbench-shell.js', 'workbench/content.js');
  before('workbench/content.js', 'workbench/motion.js');
  for (const [path, dataKey, glyphs] of [
    ['workbench/greeting-strokes.js', 'SignatureGreetingStrokes', '你好，我是Louis。'],
    ['workbench/farewell-strokes.js', 'SignatureFarewellStrokes', '謝觀看']
  ]) {
    before(path, 'workbench/particles.js');
    const penData = {};
    vm.runInNewContext(source.get(path), { window: penData }, { timeout: 1000 });
    for (const glyph of glyphs) {
      const strokes = penData[dataKey][glyph];
      assert.ok(Array.isArray(strokes) && strokes.length > 0);
      assert.ok(strokes.every(stroke => stroke.length > 1 && stroke.every(point =>
        point.length === 2 && point.every(value => Number.isFinite(value) && value >= 0 && value <= 100))));
    }
  }
  assert.ok(!paths.includes('app.js') && !paths.includes('components/site-shell.js'));
  assert.ok(!paths.some(path => path.startsWith('experiments/')));
  const styles = document.querySelectorAll('link').filter(link => link.getAttribute('rel') === 'stylesheet').map(link => assetPath(link.getAttribute('href')));
  assert.ok(styles.includes('workbench/styles.css'));
  assert.ok(!styles.some(path => ['styles.css', 'studio.css', 'tools.css', 'work.css'].includes(path)));
});

await check('HTML 圖片與圖示均可讀，站內錨點及唯一 ID 完整', async () => {
  const document = parse(html);
  for (const element of [...document.querySelectorAll('link'), ...document.querySelectorAll('img')]) {
    const reference = element.getAttribute(element.tagName === 'link' ? 'href' : 'src');
    await readFile(localFile(reference));
  }
  const ids = document.querySelectorAll('[id]').map(element => element.getAttribute('id'));
  assert.equal(new Set(ids).size, ids.length, 'HTML id 不可重複');
  for (const id of ['home', 'about', 'work', 'tools', 'stack', 'contact', 'main']) assert.ok(ids.includes(id), `缺少 #${id}`);
  for (const link of document.querySelectorAll('a')) {
    const href = link.getAttribute('href') ?? '';
    if (href.startsWith('#')) assert.ok(ids.includes(decodeURIComponent(href.slice(1))), `錨點不存在：${href}`);
    else if (href && !/^[a-z][a-z\d+.-]*:/i.test(href)) await readFile(localFile(href));
  }
  assert.equal(document.querySelector('.skip-link').getAttribute('href'), '#main');
  assert.equal(document.querySelector('#main').getAttribute('tabindex'), '-1');
  assert.equal(document.querySelectorAll('h1').length, 1);
  for (const section of document.querySelectorAll('section')) {
    const titleId = section.getAttribute('aria-labelledby');
    if (titleId) assert.ok(section.contains(document.querySelector('#' + titleId)), `章節標題不存在：${titleId}`);
  }
});

await check('保留八個語意段落，署名圖層在組裝前隱藏', () => {
  const document = parse(html);
  const layers = document.querySelectorAll('[data-build]');
  const groups = document.querySelectorAll('[data-build-group]');
  const signature = document.querySelector('[data-signature]');
  assert.ok(signature.querySelector('canvas.signature-greeting-ink'));
  assert.equal(layers.length, 42);
  assert.equal(signature.closest('[data-build-group]').dataset.buildGroup, 'contact');
  assert.notEqual(signature.getAttribute('hidden'), null);
  assert.deepEqual(signature.querySelectorAll('.signature-greeting .signature-word').map(word => word.textContent), ['你好，', '我是', 'Louis。']);
  assert.deepEqual(signature.querySelectorAll('.signature-thanks .signature-word').map(word => word.textContent), ['謝謝', '觀看！']);
  assert.deepEqual(signature.querySelectorAll('.signature-greeting .signature-glyph').map(glyph => glyph.textContent), Array.from('你好，我是Louis。'));
  assert.deepEqual(signature.querySelectorAll('.signature-thanks .signature-glyph').map(glyph => glyph.textContent), Array.from('謝謝觀看！'));
  assert.deepEqual(groups.map(group => group.dataset.buildGroup), ['header', 'hero', 'about', 'work', 'tools', 'stack', 'contact', 'footer']);
  assert.ok(layers.every(layer => layer.closest('[data-build-group]')));
  assert.ok(layers.filter(layer => layer !== signature).every(layer => layer.getAttribute('hidden') === null && !/opacity\s*:\s*0/.test(layer.getAttribute('style') ?? '')));
  assert.ok(!hasClass(document.body, 'is-building') && !hasClass(document.body, 'is-playing'));
  const header = document.querySelector('[data-site-header]');
  const footer = document.querySelector('[data-site-footer]');
  assert.equal(header.parentElement, document.body);
  assert.equal(footer.parentElement, document.body);
  assert.equal(header.querySelectorAll('[data-build]').length, 3);
  assert.equal(footer.querySelectorAll('[data-build]').length, 2);
  assert.ok(header.textContent.trim() && footer.textContent.trim(), '停用 JS 時仍須有完整外框');
});

await check('保留共用 profile／原作品工具資料及新頁面的真實綁定 ID', () => {
  const { context, document } = boot();
  assert.equal(context.SITE_CONTENT.profile, context.SITE_SETTINGS.profile);
  assert.equal(context.SITE_CONTENT.projects.length, 5);
  assert.equal(context.SITE_CONTENT.tools.length, 3);
  assert.equal(context.SITE_CONTENT.knowledge.length, 8);
  for (const node of document.querySelectorAll('[data-project-summary]')) assert.ok(context.SITE_CONTENT.projects.some(item => item.id === node.dataset.projectSummary));
  for (const node of document.querySelectorAll('[data-profile]')) assert.equal(typeof context.SITE_SETTINGS.profile[node.dataset.profile], 'string');
  assert.deepEqual(document.querySelectorAll('[data-tool]').map(node => node.dataset.tool), toolIds);
});

await check('新導覽維持五個資料 ID，href 將錨點與經典版入口分開', () => {
  const { context, document } = boot();
  const config = context.SITE_HEADER;
  assert.deepEqual(Array.from(config.navigation, item => item.id), navigationIds);
  const expected = { home: '#about', work: '#work', tools: '#tools', notes: 'library.html#notes', resume: 'library.html#resume' };
  const links = document.querySelector('[data-site-header]').querySelectorAll('nav a');
  for (const item of config.navigation) {
    assert.equal(item.href, expected[item.id]);
    assert.ok(links.some(link => link.getAttribute('href') === item.href && link.textContent === item.label));
  }
  const menu = document.querySelector('.menu-toggle');
  assert.equal(menu.getAttribute('type'), 'button');
  assert.equal(menu.getAttribute('aria-expanded'), 'false');
  assert.ok(document.querySelector('#' + menu.getAttribute('aria-controls')));
});

await check('品牌資料與 root favicon／Apple／Manifest 使用相同正式圖示', async () => {
  const { context, document } = boot();
  const image = document.querySelector('[data-site-header]').querySelector('.brand img');
  assert.equal(image.getAttribute('src'), context.SITE_HEADER.brandImage);
  assert.equal(image.getAttribute('alt'), '');
  await readFile(localFile(context.SITE_HEADER.brandImage));
  const icons = document.querySelectorAll('link').filter(link => link.getAttribute('rel') === 'icon');
  assert.ok(icons.some(link => link.getAttribute('href') === context.SITE_HEADER.brandImage));
  const manifestLink = document.querySelector('link[rel="manifest"]');
  const manifest = JSON.parse(await readFile(localFile(manifestLink.getAttribute('href')), 'utf8'));
  assert.equal(manifest.short_name, context.SITE_SETTINGS.profile.name);
  assert.equal(manifest.name, `${context.SITE_SETTINGS.profile.name}｜${context.SITE_SETTINGS.siteName}`);
  assert.equal(document.querySelector('title').textContent, manifest.name);
  const apple = document.querySelector('link[rel="apple-touch-icon"]');
  assert.equal(apple.getAttribute('sizes'), '180x180');
  await readFile(localFile(apple.getAttribute('href')));
});

// 04｜執行正式 shell 與內容程式，不另寫一套品牌或路由邏輯。
await check('真實 shell API 與 metadata，重新掛載仍為 42 層及同層外框', () => {
  const { context, document } = boot();
  for (const key of ['mount', 'renderHeader', 'renderFooter', 'resolveLegacyHash']) assert.equal(typeof context.WorkbenchShell?.[key], 'function', key);
  assert.equal(document.documentElement.dataset.siteVersion, context.SITE_VERSION.version);
  assert.equal(document.documentElement.dataset.siteSchemaVersion ?? document.documentElement.dataset.schemaVersion, String(context.SITE_SETTINGS.schemaVersion));
  context.WorkbenchShell.mount();
  assert.equal(document.querySelectorAll('[data-build]').length, 42);
  assert.equal(document.querySelectorAll('[data-site-header]').length, 1);
  assert.equal(document.querySelectorAll('[data-site-footer]').length, 1);
  assert.equal(document.querySelector('[data-site-header]').parentElement, document.body);
  assert.equal(document.querySelector('[data-site-footer]').parentElement, document.body);
});

await check('實際內容更新使工具網址在網域根、子目錄與 file 皆正確', () => {
  for (const href of ['https://example.invalid/index.html', 'https://example.invalid/personal-site/index.html', 'file:///C:/portfolio/index.html']) {
    const { context, document } = boot({ href, content: true });
    const siteRoot = new URL('./', href);
    for (const node of document.querySelectorAll('[data-tool]')) {
      const tool = context.SITE_CONTENT.tools.find(item => item.id === node.dataset.tool);
      assert.equal(node.href, new URL(tool.url, siteRoot).href, `${href} / ${tool.id}`);
      assert.equal(node.querySelector('[data-tool-title]').textContent, tool.title);
      assert.equal(node.querySelector('[data-tool-description]').textContent, tool.description);
    }
    for (const node of document.querySelectorAll('[data-project-summary]')) assert.equal(node.textContent, context.SITE_CONTENT.projects.find(item => item.id === node.dataset.projectSummary).summary);
  }
});

await check('共用 profile 更新姓名／aria／聯絡，文字跳脫及危險網址不注入', () => {
  const name = '測試 & <img src=x onerror="alert(1)">';
  const { context, document } = boot({ content: true, mutate: context => {
    Object.assign(context.SITE_SETTINGS.profile, { name, github: 'https://github.com/example?tab=repositories&sort=updated', email: 'test@example.com' });
  } });
  const brand = document.querySelector('[data-site-header]').querySelector('.brand');
  assert.equal(brand.getAttribute('aria-label'), name + ' 首頁');
  assert.ok(brand.textContent.includes(name.toUpperCase()));
  assert.equal(brand.querySelectorAll('img').length, 1, '只允許資料指定的合法品牌圖');
  for (const node of document.querySelectorAll('[data-profile="name"]')) assert.equal(node.textContent, name);
  const github = document.querySelector('[data-site-footer]').querySelectorAll('a').find(link => link.getAttribute('href') === context.SITE_SETTINGS.profile.github);
  assert.ok(github, '頁尾須使用變更後的 profile GitHub');
  assert.equal(github.getAttribute('href'), context.SITE_SETTINGS.profile.github);
  assert.equal(github.getAttribute('aria-label'), name + ' 的 GitHub');
  assert.equal(github.getAttribute('target'), '_blank');
  assert.ok(github.getAttribute('rel').split(/\s+/).includes('noopener'));
  assert.equal(document.querySelector('[data-contact="email"]').href, 'mailto:test@example.com');
  for (const value of ['javascript:alert(1)', 'data:text/html,x', 'http://example.invalid']) {
    const settings = { ...context.SITE_SETTINGS, profile: { ...context.SITE_SETTINGS.profile, github: value } };
    const footer = parse(context.WorkbenchShell.renderFooter(settings, context.SITE_FOOTER));
    assert.ok(!footer.querySelectorAll('a').some(link => link.getAttribute('href') === value));
    const unsafeHeader = { ...context.SITE_HEADER, brandImage: value, contact: { ...context.SITE_HEADER.contact, href: value }, navigation: [{ id: 'unsafe', href: value, label: name }] };
    const header = parse(context.WorkbenchShell.renderHeader(settings, unsafeHeader));
    assert.equal(header.querySelectorAll('img').length, 0);
    assert.ok(!header.querySelectorAll('a').some(link => link.getAttribute('href') === value));
  }
  const injectedHeader = parse(context.WorkbenchShell.renderHeader(context.SITE_SETTINGS, { ...context.SITE_HEADER, navigation: [{ id: 'work', href: '#work', label: name }] }));
  assert.equal(injectedHeader.querySelector('nav a').textContent, name);
  assert.equal(injectedHeader.querySelectorAll('img').length, 1);
  assert.equal(injectedHeader.querySelectorAll('script').length, 0);
  const walk = node => {
    for (const child of node.children) {
      assert.ok([...child.attributes.keys()].every(attribute => !/^on/i.test(attribute)));
      walk(child);
    }
  };
  walk(injectedHeader);
});

await check('真實舊網址解析保留 notes／resume／作品詳情，其他新頁面不轉址', () => {
  const { context } = boot();
  const resolve = context.WorkbenchShell.resolveLegacyHash;
  for (const hash of ['#notes', '#notes/cnc-problem-record', '#resume', '#work/support-center', '#work/engineering-notebook']) assert.equal(resolve(hash), 'library.html' + hash, hash);
  for (const hash of ['', '#home', '#about', '#work', '#tools', '#stack', '#contact', '#unknown', '#tools/machining-calculator']) assert.equal(resolve(hash), '', hash);
  for (const hash of ['#work%2Fsupport-center', '#%6Eotes/cnc-problem-record']) {
    const result = resolve(hash);
    assert.ok(result.startsWith('library.html#'), `原 SPA 可解碼的深鏈也須遷移：${hash}`);
  }
  for (const hash of ['javascript:alert(1)', '//example.invalid', '#https://example.invalid', '#notes/<img src=x>', '#work/../../index', '#notes/a/b', '#%E0%A4%A', '#work%ZZ']) assert.equal(resolve(hash), '');
});

await check('真實外框初始化將舊深鏈導向同站 library 並保留 hash', () => {
  for (const base of ['https://example.invalid/', 'https://example.invalid/personal-site/', 'file:///C:/portfolio/']) {
    for (const hash of ['#notes/cnc-problem-record', '#resume', '#work/support-center']) {
      const { redirects } = boot({ href: new URL('index.html' + hash, base).href });
      assert.deepEqual(redirects, [new URL('library.html' + hash, base).href]);
    }
    const { context, redirects, listeners } = boot({ href: new URL('index.html#work', base).href });
    assert.deepEqual(redirects, []);
    assert.ok(listeners.get('hashchange')?.size, '必須保留使用期間的舊 hash 導向');
    context.location.hash = '#resume';
    for (const callback of listeners.get('hashchange')) callback();
    assert.deepEqual(redirects, [new URL('library.html#resume', base).href]);
    context.location.hash = '#tools';
    for (const callback of listeners.get('hashchange')) callback();
    assert.equal(redirects.length, 1, '新頁面 #tools 不可轉回經典版');
  }
});

await check('正式版／日期／CHANGELOG 與三份資料快取版號一致', async () => {
  const { context, document } = boot();
  const version = context.SITE_VERSION;
  assert.equal(version.version, '2.10.1');
  assert.equal(version.updatedAt, '2026-12-01');
  assert.equal(version.schemaVersion, 1);
  const changelog = await readFile(new URL('CHANGELOG.md', root), 'utf8');
  assert.ok(changelog.split(/\r?\n/).some(line => /^##\s/.test(line) && line.includes(version.version) && line.includes(version.updatedAt)));
  for (const path of ['data/header.js', 'data/footer.js', 'data/version.js']) {
    const script = document.querySelectorAll('script').find(script => assetPath(script.getAttribute('src')) === path);
    assert.equal(new URL(script.getAttribute('src'), dist).searchParams.get('v'), version.version, path);
  }
});

await check('動畫控制保留可讀靜態起點、輔助標籤與播放期間樣式契約', () => {
  const document = parse(html);
  const arrival = document.querySelector('#arrival-dialog');
  assert.equal(arrival.tagName, 'dialog');
  assert.equal(arrival.getAttribute('open'), null);
  assert.equal(arrival.getAttribute('aria-labelledby'), 'arrival-title');
  assert.ok(arrival.contains(document.querySelector('#arrival-title')));
  assert.notEqual(arrival.querySelector('#arrival-start').getAttribute('autofocus'), null);
  for (const id of ['arrival-start', 'arrival-skip']) assert.equal(arrival.querySelector('#' + id).getAttribute('type'), 'button');
  const dock = document.querySelector('.motion-dock');
  assert.equal(dock.getAttribute('hidden'), '');
  assert.ok(dock.getAttribute('aria-label'));
  for (const id of ['motion-play', 'motion-auto', 'motion-speed', 'motion-skip', 'motion-replay']) {
    const button = document.querySelector('#' + id);
    assert.equal(button.getAttribute('type'), 'button');
    assert.ok(button.getAttribute('aria-label') || button.getAttribute('title') || button.textContent.trim());
  }
  assert.equal(document.querySelector('.cursor-stage').getAttribute('aria-hidden'), 'true');
  const swatches = document.querySelector('#type-swatches');
  assert.notEqual(swatches.getAttribute('hidden'), null);
  assert.equal(swatches.getAttribute('aria-hidden'), 'true');
  assert.deepEqual(swatches.querySelectorAll('[data-tone]').map(node => node.dataset.tone), ['violet', 'mint', 'cyan']);
  assert.equal(document.querySelector('#identity-particles').getAttribute('aria-hidden'), 'true');
  const picture = document.querySelector('.particle-panel');
  assert.equal(picture.getAttribute('aria-hidden'), 'true');
  assert.equal(picture.querySelectorAll('button').length, 0);
  assert.equal(picture.querySelectorAll('.particle-toolbar, .particle-caption').length, 0);
  assert.ok(picture.querySelector('.particle-fallback').textContent.trim());
  assert.equal(document.querySelector('.dock-speed-value').textContent.trim(), '1×');
  assert.equal(document.querySelector('.progress-track').getAttribute('role'), 'progressbar');
  assert.ok(document.querySelector('noscript')?.textContent.trim());
  assert.match(css, /html\.assembly-playing\s*\{[^}]*scroll-behavior:\s*auto/s);
  assert.match(css, /body\.is-building\s+\[data-build\]\s*\{[^}]*transition:\s*none/s);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});

const passed = results.filter(Boolean).length;
console.log(`\n工程工作台：${passed}/${results.length} 組通過。`);
console.log('範圍：離線結構、正式 VM shell／內容更新、靜態資源與網址遷移；未以記憶體 DOM 宣稱瀏覽器動畫或真實 file:// 操作通過。');
if (passed !== results.length) process.exitCode = 1;
