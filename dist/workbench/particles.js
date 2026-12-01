/*
 * 個人游標粒子｜Canvas 2D，固定姓名取樣與短暫互動。
 * 01 品牌與畫布  02 姓名座標  03 靜態繪圖與短動畫  04 操作與生命週期。
 * 依組裝時間軸寫入姓名；完成後只在滑過／輕點時散開歸位。
 */
(() => {
  'use strict';

  // 01｜只依賴舞台與畫布；沒有工具列、標籤或自動換形。
  const panel = document.querySelector('.particle-panel');
  const canvas = document.querySelector('#identity-particles');
  if (!panel || !canvas) return;
  const stage = panel.querySelector('.particle-stage');
  const fallback = panel.querySelector('.particle-fallback');
  const name = (window.SITE_SETTINGS?.profile?.name || 'Louis Li').trim().replace(/\s+/gu, ' ').toUpperCase() || 'LOUIS LI';
  if (fallback) fallback.textContent = name;
  const context = canvas.getContext('2d');
  if (!stage || !context || typeof Path2D !== 'function') return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const compact = window.matchMedia('(max-width:760px)');
  const COLORS = ['#7ddfff', '#d3f690', '#cab0ff', '#ffbc8b', '#8ce2c5', '#eaa4d3'];
  const cursor = new Path2D('M-3-5V6L0 3L2 8L4 7L2 2H6Z');
  const pointer = { x: 0, y: 0, until: 0 };
  let width = 0;
  let height = 0;
  let particles = [];
  let nameLayout = null;
  let buildProgress = 0;
  let frame = 0;
  let previousTime = 0;
  let motionUntil = 0;
  let visible = false;
  let assemblyBusy = document.body.classList.contains('is-building');
  panel.dataset.shape = 'name';

  // 02｜以實際字寬排版：拉丁字距 0.1em、單字間隔 0.55em，總寬不超過舞台 74%。
  function layoutName(ink) {
    const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
    const words = name.split(' ').map(word => {
      // 非拉丁詞保持整段繪製，保留中文、阿拉伯文等的字型回退與連字塑形。
      if (!/^[\p{Script=Latin}\p{Mark}]+$/u.test(word)) return [word];
      return segmenter ? [...segmenter.segment(word)].map(part => part.segment) : Array.from(word);
    });
    const font = size => `700 ${size}px Arial, system-ui, "Microsoft JhengHei", sans-serif`;
    function measure(size) {
      ink.font = font(size);
      const runs = [];
      let advance = 0;
      let ascent = 0;
      let descent = 0;
      for (let wordIndex = 0; wordIndex < words.length; wordIndex++) {
        if (wordIndex) advance += size * 0.55;
        words[wordIndex].forEach((text, index) => {
          if (index) advance += size * 0.1;
          const metrics = ink.measureText(text);
          runs.push({ text, x: advance });
          advance += metrics.width;
          ascent = Math.max(ascent, metrics.actualBoundingBoxAscent || size * 0.75);
          descent = Math.max(descent, metrics.actualBoundingBoxDescent || 0);
        });
      }
      return { runs, width: advance, ascent, descent };
    }
    let size = height * 0.62;
    let layout = measure(size);
    if (!Number.isFinite(layout.width) || layout.width <= 0) return null;
    size *= Math.min(1, width * 0.74 / layout.width);
    layout = measure(size);
    const left = (width - layout.width) / 2;
    const baseline = (height + layout.ascent - layout.descent) / 2;
    return { left, width: layout.width, font: font(size), runs: layout.runs.map(run => ({ text: run.text, x: left + run.x, y: baseline })) };
  }
  function paintName(ink, color) {
    if (!nameLayout) return;
    ink.font = nameLayout.font;
    ink.textAlign = 'left';
    ink.textBaseline = 'alphabetic';
    ink.fillStyle = color;
    nameLayout.runs.forEach(run => ink.fillText(run.text, run.x, run.y));
  }

  function sampleName(budget) {
    const sample = document.createElement('canvas');
    sample.width = width;
    sample.height = height;
    const ink = sample.getContext('2d', { willReadFrequently: true });
    nameLayout = ink ? layoutName(ink) : null;
    if (!nameLayout) return [];
    // 同一份 layout 同時用於白色取樣與主畫布底字，避免兩層字距或基準線不一致。
    paintName(ink, '#fff');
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
    const budget = compact.matches ? 160 : 440;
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

  // 03｜組裝時計算寫入邊界。完成後只在互動期間畫新一幀，安定即停止排程。
  function draw() {
    if (!width || !height) return;
    const density = canvas.width / width;
    context.setTransform(density, 0, 0, density, 0, 0);
    context.clearRect(0, 0, width, height);
    if (buildProgress === 0 || !particles.length) return;

    const assembling = buildProgress < 1;
    const front = nameLayout.left + nameLayout.width * buildProgress;
    const lead = Math.min(width * 0.08, 46);
    if (assembling) {
      context.save();
      context.beginPath();
      context.rect(0, 0, front, height);
      context.clip();
    }
    // 低亮度的實心底字保持可讀，即使粒子暫時被推開也不會失去姓名輪廓。
    paintName(context, '#578a9e');
    if (assembling) context.restore();

    context.lineWidth = 0.65;
    context.strokeStyle = '#f1f5fac0';
    const size = compact.matches ? 0.38 : 0.5;
    for (const particle of particles) {
      // 只顯示已就位與最前方一小列粒子，避免整個姓名提早浮現。
      const travel = assembling ? Math.max(0, (particle.targetX - front) / lead) : 0;
      if (travel >= 1) continue;
      context.globalAlpha = 1 - travel;
      const x = particle.x + travel * lead * 0.4;
      const y = particle.y + travel * (particle.targetY - height / 2) * 0.35;
      context.setTransform(density * size, 0, 0, density * size, x * density, y * density);
      context.fillStyle = particle.color;
      context.fill(cursor);
      context.stroke(cursor);
    }
    context.globalAlpha = 1;
  }
  function available() {
    return buildProgress === 1 && visible && !document.hidden && !assemblyBusy && !reducedMotion.matches && particles.length > 0;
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
  panel.addEventListener('signature:build', ({ detail }) => {
    if (!Number.isFinite(detail)) return;
    const next = Math.max(0, Math.min(1, detail));
    if (next === buildProgress) return;
    buildProgress = next;
    if (next === 0) stopMotion();
    else draw();
  });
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
