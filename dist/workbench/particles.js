/*
 * 個人游標粒子｜Canvas 2D，文字取樣與彈簧運動。
 * 01 品牌與畫布  02 文字座標  03 繪圖與運動  04 操作及生命週期。
 * 調整 WORDS／COLORS 即可修改構圖；姓名沿用 data/site.js。
 */
(() => {
  'use strict';

  // 01｜元件只處理聯絡區的畫布，操作按鈕使用原生鍵盤行為。
  const panel = document.querySelector('.particle-panel');
  const canvas = document.querySelector('#identity-particles');
  if (!panel || !canvas) return;
  const context = canvas.getContext('2d');
  if (!context) return;
  const stage = panel.querySelector('.particle-stage');
  const controls = panel.querySelector('.particle-controls');
  const toggle = panel.querySelector('#particle-toggle');
  const next = panel.querySelector('#particle-next');
  const label = panel.querySelector('#particle-label');
  const fallback = panel.querySelector('.particle-fallback');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const compact = window.matchMedia('(max-width:760px)');
  const WORDS = [window.SITE_SETTINGS.profile.name.toUpperCase(), 'CNC × WEB'];
  const COLORS = ['#7ddfff', '#d3f690', '#cab0ff', '#ffbc8b', '#8ce2c5', '#eaa4d3'];
  const cursor = new Path2D('M-3-5V6L0 3L2 8L4 7L2 2H6Z');
  const pointer = { x: 0, y: 0, until: 0 };
  let width = 0;
  let height = 0;
  let targets = [];
  let particles = [];
  let shape = 0;
  let shapeTime = 0;
  let frame = 0;
  let previousTime = 0;
  let visible = false;
  let playing = !reducedMotion.matches;
  let assemblyBusy = document.body.classList.contains('is-building');

  // 02｜只讀取本機文字像素，不依賴字型下載或外部圖片。
  function sampleWord(word, budget) {
    const sample = document.createElement('canvas');
    sample.width = width;
    sample.height = height;
    const ink = sample.getContext('2d', { willReadFrequently: true });
    let fontSize = height * 0.74;
    ink.font = `900 ${fontSize}px Impact, "Arial Narrow", sans-serif`;
    fontSize *= Math.min(1, width * 0.87 / ink.measureText(word).width);
    ink.font = `900 ${fontSize}px Impact, "Arial Narrow", sans-serif`;
    ink.textAlign = 'center';
    ink.fillStyle = '#fff';
    const metrics = ink.measureText(word);
    const baseline = (height + metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
    ink.fillText(word, width / 2, baseline);
    const pixels = ink.getImageData(0, 0, width, height).data;
    let area = 0;
    for (let y = 0; y < height; y += 2) {
      for (let x = 0; x < width; x += 2) {
        if (pixels[(y * width + x) * 4 + 3] > 128) area += 4;
      }
    }
    const spacing = Math.max(3, Math.sqrt(area / budget));
    const points = [];
    for (let y = spacing / 2, row = 0; y < height; y += spacing, row++) {
      for (let x = spacing / 2 + (row % 2) * spacing / 2; x < width; x += spacing) {
        if (pixels[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] > 128) points.push({ x, y });
      }
    }
    for (let index = points.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [points[index], points[other]] = [points[other], points[index]];
    }
    return points;
  }

  function setShape(index, scatter = true) {
    shape = index;
    shapeTime = 0;
    const points = targets[shape];
    particles.forEach((particle, index) => {
      // 各構圖已分別洗牌，轉換時會交錯流動，目標座標仍逐一對應。
      const point = points[index];
      particle.targetX = point.x;
      particle.targetY = point.y;
      if (scatter) {
        particle.velocityX += (Math.random() - 0.5) * 260;
        particle.velocityY += (Math.random() - 0.5) * 260;
      } else {
        particle.x = point.x;
        particle.y = point.y;
        particle.velocityX = 0;
        particle.velocityY = 0;
      }
    });
    label.textContent = WORDS[shape];
    panel.dataset.shape = shape === 0 ? 'name' : 'craft';
  }

  function resize() {
    const box = stage.getBoundingClientRect();
    const nextWidth = Math.round(box.width);
    const nextHeight = Math.round(box.height);
    if (!nextWidth || !nextHeight) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    if (nextWidth === width && nextHeight === height && canvas.width === Math.round(width * density)) return;
    const oldWidth = width;
    const oldHeight = height;
    width = nextWidth;
    height = nextHeight;
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    const budget = compact.matches ? 300 : 720;
    targets = WORDS.map(word => sampleWord(word, budget));
    const count = Math.min(budget, ...targets.map(points => points.length));
    if (!count) return;
    const previous = particles;
    particles = Array.from({ length: count }, (_, index) => ({
      x: previous[index] ? previous[index].x * width / oldWidth : Math.random() * width,
      y: previous[index] ? previous[index].y * height / oldHeight : Math.random() * height,
      velocityX: 0,
      velocityY: 0,
      targetX: 0,
      targetY: 0,
      color: COLORS[index % COLORS.length],
      spring: 28 + Math.random() * 12,
      phase: Math.random() * Math.PI * 2
    }));
    setShape(shape, playing);
    panel.classList.add('is-ready');
    controls.hidden = false;
    draw();
    syncPlayback();
  }

  // 03｜位置以 CSS px 計算，繪圖才套用像素密度，避免手機高解析造成過量運算。
  function draw() {
    const density = canvas.width / width;
    context.setTransform(density, 0, 0, density, 0, 0);
    context.clearRect(0, 0, width, height);
    context.lineWidth = 0.65;
    context.strokeStyle = '#f1f5fac0';
    const size = compact.matches ? 0.38 : 0.54;
    for (const particle of particles) {
      context.setTransform(density * size, 0, 0, density * size, particle.x * density, particle.y * density);
      context.fillStyle = particle.color;
      context.fill(cursor);
      context.stroke(cursor);
    }
  }

  function tick(now) {
    frame = 0;
    const seconds = Math.min((now - previousTime) / 1000, 0.032);
    previousTime = now;
    shapeTime += seconds;
    if (shapeTime > 6) setShape((shape + 1) % WORDS.length);
    for (const particle of particles) {
      const targetX = particle.targetX + Math.sin(now * 0.0015 + particle.phase) * 0.7;
      const targetY = particle.targetY + Math.cos(now * 0.0012 + particle.phase) * 0.7;
      let accelerationX = (targetX - particle.x) * particle.spring - particle.velocityX * 9;
      let accelerationY = (targetY - particle.y) * particle.spring - particle.velocityY * 9;
      const dx = particle.x - pointer.x;
      const dy = particle.y - pointer.y;
      const distance = Math.hypot(dx, dy);
      const radius = compact.matches ? 58 : 90;
      if (now < pointer.until && distance < radius) {
        const force = (1 - distance / radius) * 1600 / Math.max(distance, 1);
        accelerationX += dx * force;
        accelerationY += dy * force;
      }
      particle.velocityX += accelerationX * seconds;
      particle.velocityY += accelerationY * seconds;
      particle.x += particle.velocityX * seconds;
      particle.y += particle.velocityY * seconds;
    }
    draw();
    frame = requestAnimationFrame(tick);
  }

  function syncPlayback() {
    cancelAnimationFrame(frame);
    frame = 0;
    const running = playing && visible && !document.hidden && !assemblyBusy && particles.length > 0;
    panel.dataset.state = playing ? (running ? 'playing' : 'offscreen') : 'paused';
    toggle.textContent = playing ? '暫停' : '播放';
    toggle.setAttribute('aria-label', playing ? '暫停粒子動畫' : '播放粒子動畫');
    toggle.setAttribute('aria-pressed', String(!playing));
    if (running) {
      previousTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  // 04｜原生 pointer 事件保留手機捲動；離屏、背景與整頁組裝期間取消 RAF。
  function movePointer(event) {
    if (!playing) return;
    const box = canvas.getBoundingClientRect();
    pointer.x = event.clientX - box.left;
    pointer.y = event.clientY - box.top;
    pointer.until = performance.now() + (event.pointerType === 'touch' ? 550 : 180);
  }
  stage.addEventListener('pointermove', movePointer, { passive: true });
  stage.addEventListener('pointerdown', movePointer, { passive: true });
  stage.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'touch') pointer.until = 0;
  });
  toggle.addEventListener('click', () => {
    playing = !playing;
    syncPlayback();
  });
  next.addEventListener('click', () => {
    setShape((shape + 1) % WORDS.length, playing);
    draw();
  });
  reducedMotion.addEventListener('change', () => {
    playing = !reducedMotion.matches;
    if (!playing) setShape(shape, false);
    draw();
    syncPlayback();
  });
  document.addEventListener('visibilitychange', syncPlayback);
  new MutationObserver(() => {
    const busy = document.body.classList.contains('is-building');
    if (busy === assemblyBusy) return;
    assemblyBusy = busy;
    syncPlayback();
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    syncPlayback();
  }, { threshold: 0.05 }).observe(stage);
  new ResizeObserver(resize).observe(stage);
  fallback.textContent = WORDS[0];
  resize();
})();
