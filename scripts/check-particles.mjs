/*
 * 游標粒子生命週期｜執行真實 particles.js，驗證排程、操作與動態偏好。
 * Canvas 替身只提供可取樣區域及繪圖座標；文字形狀、字型及觸控手感由瀏覽器驗收。
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../dist/workbench/particles.js', import.meta.url), 'utf8');

function element() {
  const listeners = new Map();
  const classes = new Set();
  return {
    dataset: {}, attributes: {}, hidden: false, textContent: '',
    classList: { add: name => classes.add(name), remove: name => classes.delete(name), contains: name => classes.has(name) },
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(name, callback) {
      if (!listeners.has(name)) listeners.set(name, []);
      listeners.get(name).push(callback);
    },
    emit(name, event = {}) { for (const callback of listeners.get(name) ?? []) callback(event); }
  };
}

function boot({ reduced = false, compact = false, contextAvailable = true, building = false } = {}) {
  let now = 0;
  let nextFrame = 0;
  let seed = 12345;
  const scheduled = new Map();
  const panel = element();
  const stage = element();
  const controls = element();
  controls.hidden = true;
  const toggle = element();
  const next = element();
  const label = element();
  const fallback = element();
  fallback.textContent = 'LOUIS LI';
  const body = element();
  if (building) body.classList.add('is-building');
  const box = { width: 160, height: 100, left: 10, top: 20 };
  stage.getBoundingClientRect = () => ({ ...box });
  const positions = [];
  let transform;
  const context = {
    setTransform(...values) { transform = values; },
    clearRect() { positions.length = 0; },
    fill() { positions.push([transform[4], transform[5]]); },
    stroke() {}
  };
  const canvas = { width: 0, height: 0, getContext: () => contextAvailable ? context : null, getBoundingClientRect: () => ({ ...box }) };
  const selectors = { '.particle-stage': stage, '.particle-controls': controls, '#particle-toggle': toggle, '#particle-next': next, '#particle-label': label, '.particle-fallback': fallback };
  panel.querySelector = selector => selectors[selector];
  const document = element();
  document.body = body;
  document.hidden = false;
  document.querySelector = selector => ({ '.particle-panel': panel, '#identity-particles': canvas })[selector];
  document.createElement = () => ({
    getContext: () => ({
      measureText: text => ({ width: text.length * 10, actualBoundingBoxAscent: 30, actualBoundingBoxDescent: 0 }),
      fillText() {},
      getImageData: (_x, _y, width, height) => ({ data: new Uint8ClampedArray(width * height * 4).fill(255) })
    })
  });
  const motion = element();
  motion.matches = reduced;
  const media = element();
  media.matches = compact;
  const observers = {};
  function observer(type) {
    return class {
      constructor(callback) { observers[type] = callback; }
      observe() {}
    };
  }
  const random = Object.create(Math);
  random.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  const sandbox = {
    document, Math: random, Uint8ClampedArray,
    performance: { now: () => now },
    Path2D: class {},
    MutationObserver: observer('mutation'),
    IntersectionObserver: observer('intersection'),
    ResizeObserver: observer('resize'),
    requestAnimationFrame(callback) { const id = ++nextFrame; scheduled.set(id, callback); return id; },
    cancelAnimationFrame(id) { scheduled.delete(id); },
    matchMedia: query => query.includes('reduced-motion') ? motion : media,
    devicePixelRatio: 3,
    SITE_SETTINGS: { profile: { name: 'Louis Li' } }
  };
  sandbox.window = sandbox;
  vm.runInNewContext(source, sandbox, { timeout: 1000, filename: 'workbench/particles.js' });
  return {
    panel, canvas, controls, toggle, next, label, fallback, positions,
    pending: () => scheduled.size,
    visible(value) { observers.intersection([{ isIntersecting: value }]); },
    background(value) { document.hidden = value; document.emit('visibilitychange'); },
    reduced(value) { motion.matches = value; motion.emit('change'); },
    building(value) {
      body.classList[value ? 'add' : 'remove']('is-building');
      observers.mutation();
    },
    resize(width = box.width, height = box.height) { box.width = width; box.height = height; observers.resize(); },
    pointer(name, type) { stage.emit(name, { clientX: 80, clientY: 60, pointerType: type }); },
    step(milliseconds = 16) {
      now += milliseconds;
      const callbacks = [...scheduled.values()];
      scheduled.clear();
      callbacks.forEach(callback => callback(now));
    }
  };
}

let passed = 0;
function check(name, run) {
  run();
  passed++;
  console.log(`通過｜${name}`);
}

check('離屏不排程，重複進屏通知及逐幀運行皆只有一個 RAF', () => {
  const app = boot();
  assert.equal(app.pending(), 0);
  app.visible(true);
  app.visible(true);
  assert.equal(app.pending(), 1);
  app.step();
  assert.equal(app.pending(), 1);
  app.visible(false);
  assert.equal(app.pending(), 0);
});

check('背景停止，回到前景依可見狀態恢復', () => {
  const app = boot();
  app.visible(true);
  app.background(true);
  assert.equal(app.pending(), 0);
  app.background(false);
  assert.equal(app.pending(), 1);
  app.visible(false);
  app.background(true);
  app.background(false);
  assert.equal(app.pending(), 0);
});

check('暫停取消排程，切換構圖可繪製而不恢復播放', () => {
  const app = boot();
  app.visible(true);
  app.toggle.emit('click');
  assert.equal(app.pending(), 0);
  const name = app.label.textContent;
  app.next.emit('click');
  assert.notEqual(app.label.textContent, name);
  assert.equal(app.pending(), 0);
  assert.ok(app.positions.length > 0);
  app.toggle.emit('click');
  assert.equal(app.pending(), 1);
});

check('減少動態預設靜態，可手動播放並回應偏好變更', () => {
  const app = boot({ reduced: true });
  app.visible(true);
  assert.equal(app.pending(), 0);
  assert.ok(app.positions.length > 0);
  app.toggle.emit('click');
  assert.equal(app.pending(), 1);
  app.reduced(true);
  assert.equal(app.pending(), 0);
  app.reduced(false);
  assert.equal(app.pending(), 1);
});

check('整頁組裝期間停止，結束後只恢復原本的播放意圖', () => {
  const app = boot({ building: true });
  app.visible(true);
  assert.equal(app.pending(), 0);
  app.building(false);
  assert.equal(app.pending(), 1);
  app.toggle.emit('click');
  app.building(true);
  app.building(false);
  assert.equal(app.pending(), 0);
});

check('手機輕點後的 pointerleave 不會立即清除排斥作用', () => {
  const baseline = boot({ compact: true });
  const tapped = boot({ compact: true });
  for (const app of [baseline, tapped]) { app.visible(true); app.step(); }
  tapped.pointer('pointerdown', 'touch');
  tapped.pointer('pointerleave', 'touch');
  baseline.step();
  tapped.step();
  assert.equal(tapped.positions.length, baseline.positions.length);
  assert.ok(tapped.positions.some((position, index) => Math.hypot(position[0] - baseline.positions[index][0], position[1] - baseline.positions[index][1]) > 0.01));
  assert.ok(tapped.positions.every(position => position.every(Number.isFinite)));
});

check('尺寸通知不累積排程，改尺寸後解析度仍限制為兩倍', () => {
  const app = boot();
  app.visible(true);
  app.resize();
  app.resize(180, 120);
  app.resize(180, 120);
  assert.equal(app.pending(), 1);
  assert.equal(app.canvas.width, 360);
  assert.equal(app.canvas.height, 240);
});

check('Canvas 不可用時保留文字後備及隱藏控制', () => {
  const app = boot({ contextAvailable: false });
  assert.equal(app.pending(), 0);
  assert.equal(app.controls.hidden, true);
  assert.equal(app.panel.classList.contains('is-ready'), false);
  assert.equal(app.fallback.textContent, 'LOUIS LI');
});

console.log(`\n游標粒子生命週期：${passed}/8 組通過。`);
console.log('範圍：真實腳本排程與事件。Canvas 替身不驗證文字外觀、字型或實機觸控手感。');
