/*
 * 個人游標粒子｜Canvas 2D，固定姓名取樣與短暫互動。
 * 01 品牌與畫布  02 姓名座標  03 靜態繪圖與短動畫  04 操作與生命週期。
 * 預設即為可讀構圖；只在滑過／輕點時散開歸位，安定後不排程 RAF。
 */
(() => {
  'use strict';

  // 01｜只依賴舞台與畫布；沒有工具列、標籤或自動換形。
  const panel = document.querySelector('.particle-panel');
  const canvas = document.querySelector('#identity-particles');
  if (!panel || !canvas) return;
  const stage = panel.querySelector('.particle-stage');
  const fallback = panel.querySelector('.particle-fallback');
  const context = canvas.getContext('2d');
  if (!stage || !context) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const compact = window.matchMedia('(max-width:760px)');
  const name = (window.SITE_SETTINGS?.profile?.name || 'Louis Li').trim().toUpperCase() || 'LOUIS LI';
  // 僅在連續拉丁字母間加極細空白；原有單字間距與後備姓名保持不變。
  const lettering = name.replace(/[A-Z]+/g, word => [...word].join('\u200a'));
  const COLORS = ['#7ddfff', '#d3f690', '#cab0ff', '#ffbc8b', '#8ce2c5', '#eaa4d3'];
  const cursor = new Path2D('M-3-5V6L0 3L2 8L4 7L2 2H6Z');
  const pointer = { x: 0, y: 0, until: 0 };
  let width = 0;
  let height = 0;
  let particles = [];
  let frame = 0;
  let previousTime = 0;
  let motionUntil = 0;
  let visible = false;
  let assemblyBusy = document.body.classList.contains('is-building');
  if (fallback) fallback.textContent = name;
  panel.dataset.shape = 'name';

  // 02｜文字寬最多為舞台的 74%；較疏的取樣保留清楚筆畫與四周留白。
  function sampleName(budget) {
    const sample = document.createElement('canvas');
    sample.width = width;
    sample.height = height;
    const ink = sample.getContext('2d', { willReadFrequently: true });
    if (!ink) return [];
    let fontSize = height * 0.64;
    const font = size => `900 ${size}px Impact, "Arial Narrow", "Microsoft JhengHei", sans-serif`;
    ink.font = font(fontSize);
    const measured = ink.measureText(lettering).width;
    if (!Number.isFinite(measured) || measured <= 0) return [];
    fontSize *= Math.min(1, width * 0.74 / measured);
    ink.font = font(fontSize);
    ink.textAlign = 'center';
    ink.fillStyle = '#fff';
    const metrics = ink.measureText(lettering);
    const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.75;
    const descent = metrics.actualBoundingBoxDescent || 0;
    ink.fillText(lettering, width / 2, (height + ascent - descent) / 2);
    const pixels = ink.getImageData(0, 0, width, height).data;
    let area = 0;
    for (let y = 0; y < height; y += 2) {
      for (let x = 0; x < width; x += 2) {
        if (pixels[(y * width + x) * 4 + 3] > 128) area += 4;
      }
    }
    const spacing = Math.max(compact.matches ? 3.5 : 4.5, Math.sqrt(area / budget));
    const points = [];
    for (let y = spacing / 2, row = 0; y < height; y += spacing, row++) {
      for (let x = spacing / 2 + (row % 2) * spacing / 2; x < width; x += spacing) {
        if (pixels[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] > 128) points.push({ x, y });
      }
    }
    // 若取樣略超預算，沿整個點集均勻取點，不截掉姓名右側。
    if (points.length <= budget) return points;
    return Array.from({ length: budget }, (_, index) => points[Math.floor(index * points.length / budget)]);
  }

  function resize() {
    stopMotion();
    const box = stage.getBoundingClientRect();
    const nextWidth = Math.round(box.width);
    const nextHeight = Math.round(box.height);
    if (nextWidth <= 0 || nextHeight <= 0) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    if (nextWidth === width && nextHeight === height && canvas.width === Math.round(width * density) && canvas.height === Math.round(height * density)) return;
    width = nextWidth;
    height = nextHeight;
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    const budget = compact.matches ? 200 : 480;
    const points = sampleName(budget);
    particles = points.map((point, index) => ({
      x: point.x, y: point.y,
      targetX: point.x, targetY: point.y,
      velocityX: 0, velocityY: 0,
      color: COLORS[index % COLORS.length]
    }));
    if (particles.length) panel.classList.add('is-ready');
    else panel.classList.remove('is-ready');
    draw();
    updateState();
  }

  // 03｜穩定時只畫一次。沒有正弦漂移或換字計時器，短動畫也有最長期限。
  function draw() {
    if (!width || !height) return;
    const density = canvas.width / width;
    context.setTransform(density, 0, 0, density, 0, 0);
    context.clearRect(0, 0, width, height);
    context.lineWidth = 0.65;
    context.strokeStyle = '#f1f5fac0';
    const size = compact.matches ? 0.38 : 0.5;
    for (const particle of particles) {
      context.setTransform(density * size, 0, 0, density * size, particle.x * density, particle.y * density);
      context.fillStyle = particle.color;
      context.fill(cursor);
      context.stroke(cursor);
    }
  }
  function available() {
    return visible && !document.hidden && !assemblyBusy && !reducedMotion.matches && particles.length > 0;
  }
  function updateState() {
    panel.dataset.state = reducedMotion.matches ? 'reduced' : assemblyBusy ? 'assembly' : document.hidden ? 'background' : !visible ? 'offscreen' : frame ? 'interacting' : 'idle';
  }
  function stopMotion() {
    cancelAnimationFrame(frame);
    frame = 0;
    motionUntil = 0;
    pointer.until = 0;
    particles.forEach(particle => {
      particle.x = particle.targetX;
      particle.y = particle.targetY;
      particle.velocityX = 0;
      particle.velocityY = 0;
    });
    draw();
    updateState();
  }
  function tick(now) {
    frame = 0;
    if (!available() || now >= motionUntil) { stopMotion(); return; }
    const seconds = Math.min(Math.max((now - previousTime) / 1000, 0), 0.032);
    previousTime = now;
    let moving = now < pointer.until;
    const radius = compact.matches ? 52 : 88;
    for (const particle of particles) {
      let accelerationX = (particle.targetX - particle.x) * 100 - particle.velocityX * 21;
      let accelerationY = (particle.targetY - particle.y) * 100 - particle.velocityY * 21;
      const dx = particle.x - pointer.x;
      const dy = particle.y - pointer.y;
      const distance = Math.hypot(dx, dy);
      if (now < pointer.until && distance < radius) {
        const force = (1 - distance / radius) * 1400 / Math.max(distance, 1);
        accelerationX += dx * force;
        accelerationY += dy * force;
      }
      particle.velocityX += accelerationX * seconds;
      particle.velocityY += accelerationY * seconds;
      particle.x += particle.velocityX * seconds;
      particle.y += particle.velocityY * seconds;
      if (Math.hypot(particle.x - particle.targetX, particle.y - particle.targetY) > 0.12 || Math.hypot(particle.velocityX, particle.velocityY) > 0.3) moving = true;
    }
    if (!moving) { stopMotion(); return; }
    draw();
    frame = requestAnimationFrame(tick);
    updateState();
  }

  // 04｜只對實際滑過或輕點回應；重新進屏／回前景不自動播放。
  function interact(event) {
    if (!available()) return;
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const radius = compact.matches ? 52 : 88;
    if (!particles.some(particle => Math.hypot(particle.x - x, particle.y - y) < radius)) return;
    pointer.x = x;
    pointer.y = y;
    const now = performance.now();
    pointer.until = now + (event.pointerType === 'touch' ? 260 : 180);
    motionUntil = now + 1600;
    if (!frame) {
      previousTime = now;
      frame = requestAnimationFrame(tick);
    }
    updateState();
  }
  stage.addEventListener('pointermove', event => {
    if (event.pointerType !== 'touch') interact(event);
  }, { passive: true });
  stage.addEventListener('pointerdown', interact, { passive: true });
  stage.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'touch') pointer.until = 0;
  });
  stage.addEventListener('pointercancel', () => { pointer.until = 0; });
  reducedMotion.addEventListener('change', stopMotion);
  document.addEventListener('visibilitychange', stopMotion);
  new MutationObserver(() => {
    const busy = document.body.classList.contains('is-building');
    if (busy !== assemblyBusy) { assemblyBusy = busy; stopMotion(); }
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  new IntersectionObserver(entries => {
    const nextVisible = entries[0].isIntersecting;
    if (visible === nextVisible) return;
    visible = nextVisible;
    if (!visible) stopMotion();
    else updateState();
  }, { threshold: 0.05 }).observe(stage);
  new ResizeObserver(resize).observe(stage);
  resize();
})();
