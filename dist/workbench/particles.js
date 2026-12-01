/*
 * 個人游標粒子｜Canvas 2D，由四個游標合力排成姓名。
 * 01 品牌與畫布  02 姓名取樣  03 進場、分工與謝幕  04 操作與生命週期。
 * 全程由組裝進度驅動；完成後只在滑過／輕點時散開歸位。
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
  const cursor = new Path2D('M-6 -9 L6 2 L0.5 2.6 L3.5 7.5 L0.8 9 L-2.25 3.8 L-6 7 Z');
  const cursorWidth = 12;
  const cursorHeight = 18;
  const CREW = [
    { color: COLORS[0], entryX: 0.06, entryY: 0.24, sweep: -1 },
    { color: COLORS[1], entryX: 0.23, entryY: 0.91, sweep: 1 },
    { color: COLORS[2], entryX: 0.79, entryY: 0.12, sweep: -1 },
    { color: COLORS[3], entryX: 0.94, entryY: 0.81, sweep: 1 }
  ];
  const WORK_START = 0.29;
  const WORK_END = 0.82;
  const unit = value => Math.max(0, Math.min(1, value));
  const mix = (start, end, progress) => start + (end - start) * progress;
  const smooth = value => value * value * (3 - 2 * value);
  const phase = (value, start, end) => unit((value - start) / (end - start));
  const pointer = { x: 0, y: 0, until: 0 };
  let width = 0;
  let height = 0;
  let particles = [];
  let nameLayout = null;
  let particleSize = 0.5;
  let buildProgress = 0;
  let frame = 0;
  let previousTime = 0;
  let motionUntil = 0;
  let visible = false;
  let assemblyBusy = document.body.classList.contains('is-building');
  panel.dataset.shape = 'name';

  // 02｜手機增加姓名占寬，拉丁字距 0.1em、單字間隔 0.55em，避免游標擠到相鄰字。
  function layoutName(ink) {
    const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
    const words = name.split(' ').map(word => {
      // 非拉丁詞保持整段繪製，保留中文、阿拉伯文等的字型回退與連字塑形。
      if (!/^[\p{Script=Latin}\p{Mark}]+$/u.test(word)) return [word];
      return segmenter ? [...segmenter.segment(word)].map(part => part.segment) : Array.from(word);
    });
    const font = size => `700 ${size}px Arial, system-ui, "Microsoft JhengHei", sans-serif`;
    // 窄手機將兩個單字分行，保留足夠的筆畫高度放下大型箭頭。
    const stacked = compact.matches && width < 440 && words.length === 2;
    const lines = stacked ? words.map(word => [word]) : [words];
    function measureLine(line, size) {
      const runs = [];
      let advance = 0;
      let ascent = 0;
      let descent = 0;
      for (let wordIndex = 0; wordIndex < line.length; wordIndex++) {
        if (wordIndex) advance += size * 0.55;
        line[wordIndex].forEach((text, index) => {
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
    function measure(size) {
      ink.font = font(size);
      const measured = lines.map(line => measureLine(line, size));
      const gap = stacked ? size * 0.23 : 0;
      const width = Math.max(...measured.map(line => line.width));
      const height = measured.reduce((sum, line) => sum + line.ascent + line.descent, gap);
      return { lines: measured, width, height, gap };
    }
    let size = height * (stacked ? 0.49 : 0.62);
    let layout = measure(size);
    if (!Number.isFinite(layout.width) || layout.width <= 0) return null;
    size *= Math.min(1, width * (compact.matches ? 0.85 : 0.78) / layout.width, height / layout.height);
    layout = measure(size);
    const left = (width - layout.width) / 2;
    let top = (height - layout.height) / 2;
    const positioned = layout.lines.map(line => {
      const lineLeft = (width - line.width) / 2;
      const baseline = top + line.ascent;
      const lineHeight = line.ascent + line.descent;
      const placed = { top, height: lineHeight, runs: line.runs.map(run => ({ text: run.text, x: lineLeft + run.x, y: baseline })) };
      top += lineHeight + layout.gap;
      return placed;
    });
    return {
      left, width: layout.width, font: font(size), lines: positioned
    };
  }
  function sampleName() {
    const sample = document.createElement('canvas');
    sample.width = width;
    sample.height = height;
    const ink = sample.getContext('2d', { willReadFrequently: true });
    nameLayout = ink ? layoutName(ink) : null;
    if (!nameLayout) return [];
    // 文字只畫到未插入網頁的取樣畫布。舞台畫布始終只畫游標。
    ink.font = nameLayout.font;
    ink.textAlign = 'left';
    ink.textBaseline = 'alphabetic';
    ink.fillStyle = '#fff';
    nameLayout.lines.forEach(line => line.runs.forEach(run => ink.fillText(run.text, run.x, run.y)));
    const pixels = ink.getImageData(0, 0, width, height).data;
    const preferredHeight = compact.matches ? 11.4 : 19.5;
    const sampleLines = nameLayout.lines.map(line => {
      const rows = Math.max(1, Math.round(line.height / (preferredHeight + 2.5)));
      return { top: line.top, rows, rowSpacing: line.height / rows };
    });
    particleSize = Math.min(preferredHeight, ...sampleLines.map(line => line.rowSpacing * 0.86)) / cursorHeight;
    const columnSpacing = (cursorWidth + 1) * particleSize + 2;
    const points = [];
    // 沿每列的實際筆畫排放，讓細筆畫也能放到游標，每顆之間保留空隙。
    for (const line of sampleLines) {
      for (let row = 0; row < line.rows; row++) {
        const y = line.top + (row + 0.5) * line.rowSpacing;
        const scanY = Math.floor(y) * width * 4;
        let previousX = -Infinity;
        let start = -1;
        for (let x = 0; x <= width; x++) {
          if (x < width && pixels[scanY + x * 4 + 3] > 128) {
            if (start < 0) start = x;
          } else if (start >= 0) {
            const length = x - start;
            const count = Math.max(1, Math.floor(length / columnSpacing));
            for (let slot = 0; slot < count; slot++) {
              const center = start + (slot + 0.5) * length / count;
              if (center - previousX < columnSpacing) continue;
              points.push({ x: center, y });
              previousX = center;
            }
            start = -1;
          }
        }
      }
    }
    return points;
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
    const points = sampleName();
    particles = points.map((point, index) => {
      const column = unit((point.x - nameLayout.left) / nameLayout.width) * CREW.length;
      const worker = Math.min(CREW.length - 1, Math.floor(column));
      return { x: point.x, y: point.y, targetX: point.x, targetY: point.y, velocityX: 0, velocityY: 0, worker, offset: column - worker, color: COLORS[index % COLORS.length] };
    });
    if (particles.length) panel.classList.add('is-ready');
    else panel.classList.remove('is-ready');
    draw();
    updateState();
  }

  // 03｜同一進度驅動進場、鞠躬、四區分工與謝幕，能暫停和重播。
  function paintCursor(density, x, y, size, color, opacity = 1, angle = 0) {
    const scale = density * size;
    const cosine = Math.cos(angle) * scale;
    const sine = Math.sin(angle) * scale;
    context.setTransform(cosine, sine, -sine, cosine, x * density, y * density);
    context.globalAlpha = opacity;
    context.fillStyle = color;
    context.fill(cursor);
    context.stroke(cursor);
  }
  function drawCrew(density, work) {
    const centerIndex = (CREW.length - 1) / 2;
    const centerGap = Math.min(52, width * 0.125);
    const range = nameLayout.width / CREW.length;
    const waveHeight = Math.min(34, height * 0.12);
    const cursorScale = compact.matches ? 1.77 : 2.32;
    // 放大領隊後保留翻轉幅度所需的空間，避免窄手機上的游標在舞台邊緣被裁掉。
    const edgeX = Math.min(width / 2, cursorScale * 11);
    const edgeY = Math.min(height / 2, cursorScale * 11);
    CREW.forEach((agent, index) => {
      const position = index - centerIndex;
      const bowX = width / 2 + position * centerGap;
      const bowY = height * 0.57 + Math.abs(position) * waveHeight * 0.22;
      const startX = nameLayout.left + index * range;
      const traceY = height / 2 + agent.sweep * waveHeight * 0.46;
      const finishY = height / 2 + agent.sweep * waveHeight * 0.7;
      const thanksY = height * 0.25 + Math.abs(position) * waveHeight * 0.28;
      let x, y, rotation = 0, opacity = 1, bow = 0;
      const p = buildProgress;
      if (p < 0.15) {
        const arrival = smooth(phase(p, index * 0.009, 0.15));
        opacity = unit(arrival * 3.7);
        x = mix(width * agent.entryX, bowX, arrival);
        y = mix(height * agent.entryY, bowY, arrival) - Math.sin(arrival * Math.PI) * waveHeight;
        rotation = -Math.sign(position) * (1 - arrival) * 0.44;
      } else if (p < 0.22) {
        bow = Math.sin(phase(p, 0.15, 0.22) * Math.PI);
        x = bowX;
        y = bowY;
      } else if (p < WORK_START) {
        const split = smooth(phase(p, 0.22, WORK_START));
        x = mix(bowX, startX, split);
        y = mix(bowY, traceY, split) - Math.sin(split * Math.PI) * waveHeight * 1.15;
      } else if (p < WORK_END) {
        const progress = work[index];
        x = startX + progress * range;
        y = mix(traceY, finishY, progress) + Math.sin(progress * Math.PI * 2) * waveHeight * agent.sweep;
        rotation = Math.sin(progress * Math.PI * 2) * 0.22;
      } else if (p < 0.92) {
        const regroup = smooth(phase(p, WORK_END, 0.92));
        x = mix(startX + range, bowX, regroup);
        y = mix(finishY, thanksY, regroup) - Math.sin(regroup * Math.PI) * waveHeight;
      } else {
        const leave = smooth(phase(p, 0.96, 1));
        bow = Math.sin(phase(p, 0.92, 0.96) * Math.PI);
        x = mix(bowX, width * agent.entryX, leave);
        y = thanksY - waveHeight * leave * 1.3;
        opacity = 1 - leave;
      }
      const safeX = Math.max(edgeX, Math.min(width - edgeX, x));
      const safeY = Math.max(edgeY, Math.min(height - edgeY, y + bow * waveHeight * 0.48));
      paintCursor(density, safeX, safeY, cursorScale * (1 - bow * 0.14), agent.color, opacity, rotation + bow * 0.42);
    });
  }

  function draw() {
    if (!width || !height) return;
    const density = canvas.width / width;
    context.setTransform(density, 0, 0, density, 0, 0);
    context.clearRect(0, 0, width, height);
    if (buildProgress === 0 || !particles.length) return;

    const assembling = buildProgress < 1;
    const work = CREW.map((_, index) => phase(buildProgress, WORK_START + index * 0.035, WORK_END));
    context.lineWidth = 0.85;
    context.lineJoin = 'round';
    context.strokeStyle = '#f4f8ffec';
    if (buildProgress >= WORK_START) {
      for (const particle of particles) {
        // 四位游標相差少許時間寫入各自的一段。只有游標附近的少量粒子先移入。
        const progress = work[particle.worker];
        if (progress <= 0) continue;
        const travel = unit((particle.offset - progress) / 0.13);
        if (travel >= 1) continue;
        const x = particle.x + travel * Math.min(width * 0.032, 14);
        const y = particle.y + travel * (particle.targetY - height / 2) * 0.75;
        paintCursor(density, x, y, particleSize, particle.color, 1 - travel);
      }
    }
    if (assembling) drawCrew(density, work);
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
