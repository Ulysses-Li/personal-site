/*
 * 游標粒子生命週期｜執行真實 particles.js，驗證分工排字及短暫互動。
 * Canvas 替身以量測後的文字矩形提供可取樣像素，記錄游標位置、尺寸及透明度。
 * 實際字型、字母筆畫和觸控觀感仍由瀏覽器驗收，不以矩形替身宣稱視覺通過。
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../dist/workbench/particles.js', import.meta.url), 'utf8');
const strokes = await readFile(new URL('../dist/workbench/farewell-strokes.js', import.meta.url), 'utf8');
const greetingStrokes = await readFile(new URL('../dist/workbench/greeting-strokes.js', import.meta.url), 'utf8');

function element() {
  const listeners = new Map();
  const classes = new Set();
  return {
    dataset: {}, attributes: {}, textContent: '',
    classList: { add: name => classes.add(name), remove: name => classes.delete(name), contains: name => classes.has(name) },
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(name, callback) {
      if (!listeners.has(name)) listeners.set(name, []);
      listeners.get(name).push(callback);
    },
    emit(name, event = {}) { for (const callback of listeners.get(name) ?? []) callback(event); }
  };
}

function boot({ reduced = false, compact = false, contextAvailable = true, building = false, sampleAvailable = true, revealed = true, farewell = false, greeting = false, width = compact ? 340 : 800, height = compact ? 190 : 300, name = 'Louis Li' } = {}) {
  let now = 0;
  let nextFrame = 0;
  const scheduled = new Map();
  const panel = element();
  const stage = element();
  const fallback = element();
  fallback.textContent = 'LOUIS LI';
  const body = element();
  if (building) body.classList.add('is-building');
  const box = { width, height, left: 10, top: 20 };
  stage.getBoundingClientRect = () => ({ ...box });
  const sprites = [];
  const layouts = [];
  const queries = [];
  let draws = 0;
  let pen = false;
  let inkSegments = 0;
  let transform;
  const context = {
    setTransform(...values) { transform = values; },
    clearRect() { sprites.length = 0; pen = false; inkSegments = 0; draws++; },
    beginPath() {},
    moveTo() {},
    lineTo(x, y) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y));
      inkSegments++;
    },
    fillText() { assert.fail('舞台畫布使用手寫筆畫及游標，不可直接填滿文字'); },
    fill(path) {
      assert.ok(path instanceof Path2D);
      if (!path.source.startsWith('M-6 -9')) {
        if (path.source.startsWith('M0 0')) pen = true;
        return;
      }
      const density = canvas.width / box.width || 1;
      sprites.push({
        x: transform[4] / density,
        y: transform[5] / density,
        size: Math.hypot(transform[0], transform[1]) / density,
        angle: Math.atan2(transform[1], transform[0]),
        color: this.fillStyle,
        opacity: this.globalAlpha,
        stroke: this.strokeStyle,
        lineWidth: this.lineWidth
      });
    },
    stroke() {}
  };
  const canvas = { width: 0, height: 0, getContext: () => contextAvailable ? context : null, getBoundingClientRect: () => ({ ...box }) };
  const greetingInk = [];
  let greetingNib;
  let greetingTransform;
  const greetingBox = { width, height: compact ? 126 : 145 };
  const greetingContext = {
    setTransform(...values) { greetingTransform = values; },
    clearRect() { greetingInk.length = 0; greetingNib = null; },
    beginPath() {},
    moveTo() {},
    lineTo(x, y) { greetingInk.push({ x, y, color: this.strokeStyle }); },
    fill(path) {
      if (!path.source.startsWith('M0 0')) return;
      const density = greetingCanvas.width / greetingBox.width;
      greetingNib = greetingTransform.map(value => value / density);
    },
    stroke() {}
  };
  const greetingCanvas = greeting ? {
    width: 0, height: 0, getContext: () => contextAvailable ? greetingContext : null,
    getBoundingClientRect: () => ({ ...greetingBox })
  } : null;
  panel.querySelector = selector => {
    queries.push(selector);
    return { '.particle-stage': stage, '.particle-fallback': fallback, '.signature-greeting-ink': greetingCanvas }[selector] ?? null;
  };
  const document = element();
  document.body = body;
  document.hidden = false;
  document.querySelector = selector => ({ '.particle-panel': panel, '#identity-particles': canvas })[selector] ?? null;
  document.createElement = name => {
    assert.equal(name, 'canvas');
    const sample = { width: 0, height: 0 };
    const rendered = [];
    layouts.push(rendered);
    const ink = {
      font: '',
      measureText(text) {
        const size = Number(this.font.match(/([\d.]+)px/)?.[1] ?? 10);
        const measured = [...text].reduce((sum, char) => sum + size * (char === '\u200a' ? 0.07 : char === ' ' ? 0.28 : 0.56), 0);
        return { width: measured, actualBoundingBoxAscent: size * 0.76, actualBoundingBoxDescent: size * 0.04 };
      },
      fillText(text, x, y) {
        const metrics = this.measureText(text);
        const glyph = { text, x, y, width: metrics.width, ascent: metrics.actualBoundingBoxAscent, descent: metrics.actualBoundingBoxDescent, font: this.font };
        rendered.push(glyph);
      },
      getImageData(_x, _y, w, h) {
        const pixels = new Uint8ClampedArray(w * h * 4);
        if (sampleAvailable) {
          for (const glyph of rendered) {
            const origin = this.textAlign === 'center' ? glyph.x - glyph.width / 2 : glyph.x;
            const left = Math.max(0, Math.ceil(origin));
            const right = Math.min(w - 1, Math.floor(origin + glyph.width));
            const top = Math.max(0, Math.ceil(glyph.y - glyph.ascent));
            const bottom = Math.min(h - 1, Math.floor(glyph.y + glyph.descent));
            for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) pixels[(y * w + x) * 4 + 3] = 255;
          }
        }
        return { data: pixels };
      }
    };
    sample.getContext = () => ink;
    return sample;
  };
  const motion = element();
  motion.matches = reduced;
  const media = element();
  media.matches = compact;
  const observers = {};
  function observer(type) {
    return class {
      constructor(callback) { this.callback = callback; }
      observe(target) { observers[target === greetingCanvas ? 'greetingResize' : type] = this.callback; }
    };
  }
  class Path2D {
    constructor(source) { this.source = source; }
  }
  const sandbox = {
    document, Uint8ClampedArray,
    performance: { now: () => now },
    Path2D,
    MutationObserver: observer('mutation'),
    IntersectionObserver: observer('intersection'),
    ResizeObserver: observer('resize'),
    requestAnimationFrame(callback) { const id = ++nextFrame; scheduled.set(id, callback); return id; },
    cancelAnimationFrame(id) { scheduled.delete(id); },
    matchMedia: query => query.includes('reduced-motion') ? motion : media,
    devicePixelRatio: 3,
    SITE_SETTINGS: { profile: { name } }
  };
  sandbox.window = sandbox;
  if (farewell) vm.runInNewContext(strokes, sandbox, { timeout: 1000, filename: 'workbench/farewell-strokes.js' });
  if (greeting) vm.runInNewContext(greetingStrokes, sandbox, { timeout: 1000, filename: 'workbench/greeting-strokes.js' });
  vm.runInNewContext(source, sandbox, { timeout: 1000, filename: 'workbench/particles.js' });
  const build = detail => panel.emit('signature:build', { detail });
  if (revealed) build(1);
  const snapshot = () => sprites.map(({ x, y }) => [x, y]);
  return {
    panel, canvas, fallback, queries, box, sprites, layouts, greetingInk, greetingCanvas, greetingBox,
    layout: () => layouts.at(-1) ?? [],
    build, pending: () => scheduled.size,
    ink: () => inkSegments,
    pen: () => pen,
    writeFarewell(detail) { panel.emit('signature:farewell', { detail }); },
    greet(detail) { panel.emit('signature:greeting', { detail }); },
    greetingNib: () => greetingNib,
    resizeGreeting(width) { greetingBox.width = width; observers.greetingResize(); },
    draws: () => draws,
    snapshot,
    visible(value) { observers.intersection([{ isIntersecting: value }]); },
    background(value) { document.hidden = value; document.emit('visibilitychange'); },
    reduced(value) { motion.matches = value; motion.emit('change'); },
    building(value) {
      body.classList[value ? 'add' : 'remove']('is-building');
      observers.mutation();
    },
    resize(w = box.width, h = box.height) { box.width = w; box.height = h; observers.resize(); },
    pointer(name, type = 'mouse', point = snapshot()[Math.floor(sprites.length / 2)]) {
      const [x, y] = point ?? [box.width / 2, box.height / 2];
      stage.emit(name, { clientX: box.left + x, clientY: box.top + y, pointerType: type });
    },
    step(milliseconds = 16) {
      now += milliseconds;
      const callbacks = [...scheduled.values()];
      scheduled.clear();
      callbacks.forEach(callback => callback(now));
    }
  };
}

function settle(app) {
  for (let time = 0; app.pending() && time < 2000; time += 16) app.step();
  assert.equal(app.pending(), 0, '短暫互動必須在兩秒內安定，不可持續 RAF');
}
function differs(first, second) {
  return first.some((point, index) => Math.hypot(point[0] - second[index][0], point[1] - second[index][1]) > 0.01);
}
let passed = 0;
function check(name, run) {
  run();
  passed++;
  console.log(`通過｜${name}`);
}

check('沒有 toolbar 也能顯示固定姓名；進屏、重複通知與久置均無 RAF', () => {
  const app = boot();
  assert.ok(app.panel.classList.contains('is-ready'));
  assert.equal(app.fallback.textContent, 'LOUIS LI');
  assert.equal(app.panel.dataset.shape, 'name');
  assert.ok(app.snapshot().length > 0 && app.snapshot().length <= 460);
  assert.ok(!app.queries.some(query => /controls|toggle|next|label/.test(query)));
  assert.equal(app.pending(), 0);
  app.visible(true);
  app.visible(true);
  const original = app.snapshot();
  const draws = app.draws();
  app.step(12000);
  assert.equal(app.pending(), 0);
  assert.equal(app.draws(), draws);
  assert.deepEqual(app.snapshot(), original);
  assert.equal(app.layouts.length, 1, '久置不可重新取樣或自動換構圖');
  const runs = app.layout();
  assert.deepEqual(runs.map(run => run.text), ['L', 'O', 'U', 'I', 'S', 'L', 'I']);
  assert.ok(runs.every(run => /^700 [\d.]+px Arial, system-ui/.test(run.font) && !/Impact/.test(run.font)));
  const size = Number(runs[0].font.match(/([\d.]+)px/)[1]);
  for (const index of [0, 1, 2, 3, 5]) assert.ok(Math.abs(runs[index + 1].x - runs[index].x - runs[index].width - size * 0.1) < 0.001);
  assert.ok(Math.abs(runs[5].x - runs[4].x - runs[4].width - size * 0.55) < 0.001);
  assert.ok(runs.at(-1).x + runs.at(-1).width - runs[0].x <= app.box.width * 0.78 + 0.001);
  assert.ok(app.sprites.every(sprite => sprite.opacity === 1));
  for (const run of runs) {
    assert.ok(app.sprites.some(sprite => sprite.x >= run.x && sprite.x <= run.x + run.width), `每個字都必須有游標：${run.text}`);
  }
});

check('滑過才短暫散開；同時僅一 RAF，安定後完全歸位並停止', () => {
  const app = boot();
  app.visible(true);
  const original = app.snapshot();
  app.pointer('pointermove');
  app.pointer('pointermove');
  app.visible(true);
  assert.equal(app.pending(), 1);
  app.step(32);
  assert.ok(differs(app.snapshot(), original));
  assert.equal(app.sprites.length, original.length, '互動時游標數量不變');
  assert.equal(app.pending(), 1);
  settle(app);
  assert.deepEqual(app.snapshot(), original);
  assert.equal(app.panel.dataset.state, 'idle');
  const draws = app.draws();
  app.step(7000);
  assert.equal(app.draws(), draws);
  app.pointer('pointermove');
  assert.equal(app.pending(), 1, '安定後仍可再次回應真正的互動');
  settle(app);
});

check('離屏／背景立即停止並歸位；回前景或再次進屏不自動續播', () => {
  const app = boot();
  app.visible(true);
  const original = app.snapshot();
  app.pointer('pointermove');
  app.step();
  app.visible(false);
  assert.equal(app.pending(), 0);
  assert.deepEqual(app.snapshot(), original);
  app.pointer('pointerdown');
  assert.equal(app.pending(), 0);
  app.visible(true);
  assert.equal(app.pending(), 0);
  app.pointer('pointermove');
  app.step();
  app.background(true);
  assert.equal(app.pending(), 0);
  assert.deepEqual(app.snapshot(), original);
  app.pointer('pointerdown');
  app.background(false);
  assert.equal(app.pending(), 0);
  app.pointer('pointerdown');
  assert.equal(app.pending(), 1);
});

check('減少動態初始及偏好變更皆無 RAF；解除偏好後也只等真正互動', () => {
  const app = boot({ reduced: true });
  app.visible(true);
  assert.ok(app.snapshot().length > 0);
  app.pointer('pointerdown');
  assert.equal(app.pending(), 0);
  app.reduced(false);
  assert.equal(app.pending(), 0);
  app.pointer('pointerdown');
  assert.equal(app.pending(), 1);
  app.step();
  app.reduced(true);
  assert.equal(app.pending(), 0);
  app.pointer('pointermove');
  assert.equal(app.pending(), 0);
  app.reduced(false);
  assert.equal(app.pending(), 0);
});

check('整頁組裝期間禁止互動；結束或再次組裝不會自動恢復粒子動畫', () => {
  const app = boot({ building: true });
  app.visible(true);
  app.pointer('pointerdown');
  assert.equal(app.pending(), 0);
  app.building(false);
  assert.equal(app.pending(), 0);
  app.pointer('pointermove');
  app.step();
  assert.equal(app.pending(), 1);
  app.building(true);
  assert.equal(app.pending(), 0);
  app.building(false);
  app.building(false);
  assert.equal(app.pending(), 0);
});

check('手機只在輕點短暫散開；touch leave 可歸位，觸控捲動不啟動', () => {
  const app = boot({ compact: true });
  app.visible(true);
  const original = app.snapshot();
  assert.ok(original.length > 0 && original.length <= 200);
  app.pointer('pointermove', 'touch');
  assert.equal(app.pending(), 0);
  app.pointer('pointerdown', 'touch');
  app.pointer('pointerleave', 'touch');
  app.step();
  assert.ok(differs(app.snapshot(), original));
  assert.ok(app.snapshot().every(point => point.every(Number.isFinite)));
  settle(app);
  assert.deepEqual(app.snapshot(), original);
  app.pointer('pointerdown', 'touch');
  app.step();
  app.pointer('pointercancel', 'touch');
  settle(app);
});

check('尺寸變更歸位靜止、DPR 上限兩倍；手機／平板／桌面文字不超寬', () => {
  const app = boot();
  app.visible(true);
  app.pointer('pointermove');
  app.step();
  app.resize(900, 300);
  app.resize(900, 300);
  assert.equal(app.pending(), 0);
  assert.equal(app.canvas.width, 1800);
  assert.equal(app.canvas.height, 600);
  app.pointer('pointermove');
  assert.equal(app.pending(), 1);
  app.resize(0, 0);
  assert.equal(app.pending(), 0);
  app.resize(700, 220);
  assert.equal(app.pending(), 0);
  for (const model of [app, boot({ compact: true, width: 300, height: 170 }), boot({ compact: true, width: 390, height: 220 }), boot({ width: 700, height: 300 }), boot({ name: '李 小明', width: 300, height: 170 })]) {
    assert.ok(model.snapshot().length > 0);
    assert.ok(model.snapshot().every(point => point.every(Number.isFinite)));
    const runs = model.layout();
    assert.ok(runs.at(-1).x + runs.at(-1).width - runs[0].x <= model.box.width * 0.85 + 0.001);
    assert.ok(model.sprites.every(sprite => sprite.x > 0 && sprite.x < model.box.width && sprite.y > 0 && sprite.y < model.box.height));
  }
  const unicode = boot({ name: '李 小明' });
  assert.equal(unicode.fallback.textContent, '李 小明');
  assert.deepEqual(unicode.layout().map(run => run.text), ['李', '小明'], '非拉丁詞不可拆散原有塑形');
});

check('Canvas 不可用或沒有可取樣像素時，保留文字後備且不排程', () => {
  for (const options of [{ contextAvailable: false }, { sampleAvailable: false }]) {
    const app = boot(options);
    assert.equal(app.pending(), 0);
    assert.equal(app.panel.classList.contains('is-ready'), false);
    assert.equal(app.fallback.textContent, 'LOUIS LI');
    assert.equal(app.sprites.length, 0, '後備文字顯示時，舞台保留為空');
  }
});

check('四游標依同一條時間軸進場、鞠躬、分工及謝幕；重播清空畫面', () => {
  const lead = sprite => sprite.size > 1.5;
  const app = boot({ compact: true, revealed: false, width: 0, height: 0 });
  app.visible(true);
  assert.equal(app.snapshot().length, 0);
  app.build(0.09);
  app.resize(300, 170);
  const arrival = app.snapshot();
  assert.equal(arrival.length, 4);
  assert.equal(new Set(app.sprites.map(sprite => sprite.color)).size, 4);
  app.build(0.185);
  const bow = app.snapshot();
  assert.ok(differs(arrival, bow));
  assert.ok(bow.every(([, y]) => y > app.box.height * 0.55));
  assert.ok(app.sprites.every(sprite => sprite.size * 18 >= 27 && sprite.size * 18 < 32));
  app.build(0.27);
  const split = app.snapshot();
  assert.ok(differs(bow, split));
  assert.equal(split.length, 4, '分工前只能看見帶隊游標');
  app.build(0.52);
  const partial = app.sprites.length;
  assert.ok(partial > 4 && partial < 200);
  const partialPose = app.snapshot();
  app.step(8000);
  assert.deepEqual(app.snapshot(), partialPose, '播放暫停時不能靠內部時鐘繼續');
  app.pointer('pointerdown', 'touch');
  assert.equal(app.pending(), 0);
  app.resize(480, 220);
  assert.equal(app.sprites.filter(lead).length, 4);
  app.build(0.9);
  const endParticles = app.sprites.filter(sprite => !lead(sprite));
  assert.equal(app.sprites.filter(lead).length, 4);
  assert.ok(app.sprites.filter(lead).every(sprite => sprite.y < app.box.height * 0.5));
  app.build(0.985);
  assert.ok(app.sprites.filter(lead).every(sprite => sprite.opacity < 0.5));
  app.build(1);
  assert.deepEqual(app.sprites, endParticles, '謝幕後只保留已組成的姓名游標');
  assert.ok(app.snapshot().length > partial && app.snapshot().length <= 200);
  app.pointer('pointerdown', 'touch');
  assert.equal(app.pending(), 1);
  app.build(0);
  assert.equal(app.pending(), 0);
  assert.equal(app.snapshot().length, 0);
});

check('領隊游標在 265×144 舞台保留旋轉空間，集合時排列清楚', () => {
  const desktop = boot({ revealed: false });
  desktop.build(0.15);
  assert.ok(desktop.sprites.every(sprite => sprite.size * 18 >= 40));

  const mobile = boot({ compact: true, revealed: false, width: 265, height: 144 });
  const vertices = [[-6, -9], [6, 2], [0.5, 2.6], [3.5, 7.5], [0.8, 9], [-2.25, 3.8], [-6, 7]];
  for (const time of [0.04, 0.15, 0.185, 0.27, 0.52, 0.92, 0.98]) {
    mobile.build(time);
    const crew = mobile.sprites.filter(sprite => sprite.size > 1.5);
    assert.equal(crew.length, 4);
    for (const sprite of crew) {
      const cosine = Math.cos(sprite.angle);
      const sine = Math.sin(sprite.angle);
      for (const [x, y] of vertices) {
        const px = sprite.x + (x * cosine - y * sine) * sprite.size;
        const py = sprite.y + (x * sine + y * cosine) * sprite.size;
        assert.ok(px > 1 && px < mobile.box.width - 1 && py > 1 && py < mobile.box.height - 1);
      }
    }
  }
  mobile.build(0.15);
  const crew = mobile.sprites;
  assert.ok(crew.every(sprite => sprite.size * 18 >= 31));
  for (let i = 1; i < crew.length; i++) assert.ok(crew[i].x - crew[i - 1].x >= 32);
});

check('署名箭頭保留留白，窄舞台分兩行置中且逐行取樣', () => {
  for (const [options, minimumHeight, maximumHeight, maximumCount, lineCount] of [
    [{ width: 800, height: 300 }, 21, 26, 110, 1],
    [{ compact: true, width: 480, height: 188 }, 12, 15, 135, 1],
    [{ compact: true, width: 375, height: 188 }, 12, 15, 150, 2],
    [{ compact: true, width: 265, height: 144 }, 12, 15, 91, 2],
    [{ compact: true, width: 265, height: 188 }, 12, 15, 91, 2]
  ]) {
    const app = boot(options);
    assert.ok(app.sprites.length > 0 && app.sprites.length <= maximumCount, `${options.width}×${options.height} 的箭頭數為 ${app.sprites.length}，上限為 ${maximumCount}`);
    for (const sprite of app.sprites) {
      const outerWidth = (12 + sprite.lineWidth) * sprite.size;
      const outerHeight = (18 + sprite.lineWidth) * sprite.size;
      assert.ok(sprite.size * 18 >= minimumHeight && sprite.size * 18 <= maximumHeight, `${options.width}×${options.height} 的箭頭高度為 ${sprite.size * 18}`);
      assert.equal(sprite.stroke, '#f4f8ffec');
      assert.ok(sprite.x > outerWidth / 2 && sprite.x < app.box.width - outerWidth / 2);
      assert.ok(sprite.y > outerHeight / 2 && sprite.y < app.box.height - outerHeight / 2);
      for (const other of app.sprites) {
        if (other === sprite) continue;
        assert.ok(Math.abs(other.x - sprite.x) > outerWidth || Math.abs(other.y - sprite.y) > outerHeight);
      }
    }
    const runs = app.layout();
    const baselines = [...new Set(runs.map(run => run.y))];
    assert.equal(baselines.length, lineCount);
    const lines = baselines.map(baseline => runs.filter(run => run.y === baseline));
    if (lineCount === 2) assert.deepEqual(lines.map(line => line.map(run => run.text).join('')), ['LOUIS', 'LI']);
    for (const line of lines) {
      const first = line[0];
      const last = line.at(-1);
      assert.ok(Math.abs((first.x + last.x + last.width) / 2 - app.box.width / 2) < 0.001);
      const sprites = app.sprites.filter(sprite => sprite.y >= first.y - first.ascent && sprite.y <= first.y + first.descent);
      if (lineCount === 2) assert.ok(new Set(sprites.map(sprite => sprite.y)).size >= 3);
      for (const run of line) {
        assert.ok(sprites.some(sprite => sprite.x >= run.x && sprite.x <= run.x + run.width), `每個字都須有游標：${run.text}`);
      }
    }
  }
});

check('箭頭離場與鋼筆謝幕分開，只有箭頭完全離開才顯示筆畫', () => {
  for (const dimensions of [{ width: 1240, height: 315 }, { compact: true, width: 265, height: 240 }, { compact: true, width: 375, height: 240 }]) {
    const app = boot({ farewell: true, ...dimensions });
    assert.equal(app.panel.dataset.farewellReady, 'true');
    app.visible(true);
    const identity = app.sprites.map(({ color, size }) => [color, size]);
    const name = app.snapshot();
    assert.equal(app.ink(), 0);
    app.writeFarewell(.43);
    assert.deepEqual(app.snapshot(), name, '謝幕事件提早送到時維持姓名隊形');
    assert.ok(!app.pen());
    assert.equal(app.ink(), 0);
    app.build(1.12);
    assert.ok(differs(name, app.snapshot()), '名字先解散成飛行的游標');
    assert.ok(!app.pen());
    assert.equal(app.ink(), 0);
    assert.deepEqual(app.sprites.map(({ color, size }) => [color, size]), identity);
    app.writeFarewell(0);
    app.build(1.72);
    assert.ok(app.sprites.some(({ opacity }) => opacity > 0 && opacity < 1));
    assert.ok(!app.pen());
    assert.equal(app.ink(), 0);
    app.build(2);
    assert.equal(app.sprites.length, 0);
    assert.ok(!app.pen());
    assert.equal(app.ink(), 0);
    app.writeFarewell(.43);
    assert.equal(app.sprites.length, 0);
    assert.ok(app.pen());
    assert.ok(app.ink() > 0);
    const inkPart = app.ink();
    app.writeFarewell(.72);
    assert.ok(app.ink() > inkPart);
    assert.equal(app.sprites.length, 0);
    const mid = app.ink();
    app.step(12000);
    assert.equal(app.ink(), mid);
    assert.equal(app.pending(), 0);
    app.writeFarewell(1);
    assert.ok(!app.pen());
    assert.ok(app.ink() > inkPart);
    assert.equal(app.sprites.length, 0);
    const complete = app.ink();
    app.pointer('pointerdown', dimensions.compact ? 'touch' : 'mouse');
    assert.equal(app.pending(), 0);
    assert.equal(app.ink(), complete);
    app.writeFarewell(0);
    app.build(0);
    assert.equal(app.sprites.length, 0);
    assert.equal(app.ink(), 0);
    app.build(1);
    assert.deepEqual(app.snapshot(), name);
  }
  const withoutName = boot({ farewell: true, sampleAvailable: false });
  assert.ok(!withoutName.panel.classList.contains('is-ready'));
  assert.equal(withoutName.panel.dataset.farewellReady, 'true');
  withoutName.build(2);
  withoutName.writeFarewell(1);
  assert.ok(withoutName.ink() > 0);
  assert.equal(withoutName.sprites.length, 0);

  const fallback = boot();
  assert.ok(!fallback.panel.dataset.farewellReady);
  fallback.build(2);
  fallback.writeFarewell(1);
  assert.equal(fallback.sprites.length, 0);
  assert.equal(fallback.ink(), 0);
});

check('招呼逐筆書寫，提筆可定位而且重播會重置；窄手機以兩行呈現', () => {
  for (const dimensions of [{ width: 1240 }, { width: 265, compact: true }]) {
    const app = boot({ ...dimensions, farewell: true, greeting: true });
    const initialName = app.snapshot();
    assert.equal(app.panel.dataset.greetingReady, 'true');
    assert.equal(app.greetingCanvas.width, dimensions.width * 2);
    assert.equal(app.greetingInk.length, 0);
    app.greet(.04);
    const approach = app.greetingNib();
    assert.ok(approach?.every(Number.isFinite));
    assert.ok(app.greetingInk.length > 0, '提筆階段先顯示定位提示');
    app.greet(.3);
    assert.ok(app.greetingNib());
    assert.notDeepEqual(app.greetingNib(), approach);
    const partial = app.greetingInk.map(point => [point.x, point.y]);
    app.step(12000);
    assert.deepEqual(app.greetingInk.map(point => [point.x, point.y]), partial, '停住時不能靠獨立時鐘繼續書寫');
    assert.equal(app.pending(), 0);
    app.greet(1);
    assert.equal(app.greetingNib(), null);
    assert.ok(app.greetingInk.length > partial.length);
    assert.ok(app.greetingInk.every(({ x, y }) => x > 0 && x < dimensions.width && y > 0 && y < app.greetingBox.height));
    if (dimensions.compact) {
      assert.ok(app.greetingInk.some(({ y }) => y < 51) && app.greetingInk.some(({ y }) => y > 76), '窄手機兩行分開');
      app.resizeGreeting(375);
      assert.equal(app.greetingCanvas.width, 750);
      assert.ok(app.greetingInk.every(({ x, y }) => x > 0 && x < 375 && y > 0 && y < app.greetingBox.height));
    }
    assert.deepEqual(app.snapshot(), initialName);
    app.greet(0);
    assert.equal(app.greetingInk.length, 0);
    assert.equal(app.greetingNib(), null);
    assert.equal(app.pending(), 0);
  }
  assert.notEqual(boot().panel.dataset.greetingReady, 'true');
  assert.notEqual(boot({ greeting: true, contextAvailable: false }).panel.dataset.greetingReady, 'true');
});

console.log(`\n游標粒子生命週期：${passed}/13 組通過。`);
console.log('範圍：真實腳本的組裝繪製、靜態／短互動、排程、字寬設定與生命週期。實際字型外觀與觸控於瀏覽器驗收。');
