/*
 * 多游標組裝演示｜原生 DOM + requestAnimationFrame，不呼叫 AI 或外部服務。
 * 01 設定與節點  02 游標／選框  03 時間軸  04 播放狀態  05 進站與操作。
 * 首次進站先顯示準備畫面，組裝由訪客啟動；Escape 可跳過或結束。
 */
(() => {
  'use strict';
  // 01｜可調設定：先轉場、再組裝、最後停留閱讀；所有時間使用毫秒。
  const CONFIG = {
    duration: 1100,
    sectionPreparation: 760,
    scrollDuration: 650,
    readingMinimum: 1100,
    readingMaximum: 1500,
    compactReadingExtra: 250,
    speeds: [.75, 1, 1.5],
    agents: [
      { label: 'layout', color: '#7ddfff' },
      { label: 'toolpath', color: '#d3f690' },
      { label: 'type', color: '#cab0ff' },
      { label: 'data', color: '#ffbc8b' },
      { label: 'interface', color: '#8ce2c5' },
      { label: 'detail', color: '#eaa4d3' }
    ]
  };
  // 聯絡區和首頁共用播放時鐘。讀完謝幕文字才往下捲動。
  const signatureTiming = {
    greetingStart: 520,
    greetingEnd: 3600,
    nameStart: 4250,
    nameEnd: 7450,
    relayStart: 8450,
    relayEnd: 14250,
    readingEnd: 19050
  };
  // 以詞組分配移動、整字預覽、確認和停留的比例。
  const composition = { approach: 1, character: .72, touch: .42, verify: .95, mark: 1.15 };
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const compact = window.matchMedia('(max-width:760px)');
  const layers = [...document.querySelectorAll('[data-build]')];
  const groups = [...document.querySelectorAll('[data-build-group]')];
  const stage = document.querySelector('.cursor-stage');
  const dock = document.querySelector('.motion-dock');
  const play = document.querySelector('#motion-play');
  const skip = document.querySelector('#motion-skip');
  const followButton = document.querySelector('#motion-auto');
  const speedButton = document.querySelector('#motion-speed');
  const status = document.querySelector('#motion-status');
  const progress = document.querySelector('#motion-progress');
  const progressbar = document.querySelector('.progress-track');
  const count = document.querySelector('#layer-count');
  const arrival = document.querySelector('#arrival-dialog');
  const hero = document.querySelector('#home');
  const heroCopy = hero?.querySelector('.hero-copy');
  const heroActions = heroCopy?.querySelector('.hero-actions');
  const signature = document.querySelector('[data-signature]');
  const signatureStage = signature?.querySelector('.particle-stage');
  const signatureLines = {
    greeting: readSignatureLine('.signature-greeting .signature-word'),
    thanks: readSignatureLine('.signature-thanks .signature-word')
  };
  const swatches = document.querySelector('#type-swatches');
  const typeColors = [...(swatches?.querySelectorAll('[data-tone]') ?? [])];
  // 每顆色票留有可辨識的停留時間，與組裝、暫停及倍速共用時鐘。
  const typeTiming = { move: 250, step: 1150, settle: 520 };
  let agents = [], tasks = [], sections = [], totalTime = 0, elapsed = 0, previousTime = 0;
  let state = 'ready', speed = 1, follow = true, raf = 0, lastPercent = -1;
  let currentSection = null, followMotion = null, typeReview = null;
  let followNeedsFraming = false;
  let lastSignatureProgress;
  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const ease = value => 1 - Math.pow(1 - clamp(value), 3);

  // 02｜每個角色各有一個固定定位游標和一個選框；動畫中不新增大量 DOM。
  function createAgents() {
    stage.replaceChildren();
    agents = CONFIG.agents.slice(0, compact.matches ? 3 : 6).map((item, index) => {
      const cursor = document.createElement('div');
      cursor.className = 'builder-cursor';
      cursor.style.setProperty('--cursor-color', item.color);
      cursor.innerHTML = '<svg viewBox="0 0 20 24"><path d="M2 1v19l5-6 4 8 3-2-4-7h8Z"/></svg><span class="cursor-label"></span>';
      cursor.querySelector('span').textContent = item.label;
      const frame = document.createElement('div');
      frame.className = 'build-frame';
      frame.style.setProperty('--cursor-color', item.color);
      const label = document.createElement('span');
      label.className = 'frame-label';
      frame.append(label);
      stage.append(frame, cursor);
      return { role: item.label, cursor, frame, label, x: innerWidth * (.16 + index * .12), y: innerHeight * (.3 + index % 3 * .14), job: null, from: null };
    });
  }

  // 03｜依 data-build-group 語意段落排程，不追逐每個圖層的位置。
  // 每段先預留轉場，再派工；全部圖層完成後留一段閱讀時間，手機稍加長。
  function plan() {
    tasks = [];
    sections = [];
    typeReview = null;
    const typographer = agents.find(agent => agent.role === 'type');
    let offset = 0;
    const stagger = Math.ceil(CONFIG.duration / agents.length) + 25;
    for (const group of groups) {
      const items = layers.filter(layer => layer.closest('[data-build-group]') === group);
      if (!items.length) continue;
      const isHeader = group.dataset.buildGroup === 'header';
      const preparation = isHeader ? 160 : CONFIG.sectionPreparation;
      const reading = isHeader ? 450 : Math.min(CONFIG.readingMaximum, CONFIG.readingMinimum + items.length * 40) + (compact.matches ? CONFIG.compactReadingExtra : 0);
      const contentStart = offset + preparation;
      const makesSignature = !!signature && items.includes(signature);
      const regularItems = makesSignature ? items.filter(item => item !== signature) : items;
      // 署名獨佔 Type 游標一段時間，避免手機上同一角色同時點兩個圖層。
      const regularStart = contentStart + (makesSignature ? signatureTiming.readingEnd : 0);
      const buildEnd = regularStart + (regularItems.length ? (regularItems.length - 1) * stagger + CONFIG.duration : 0);
      const headingId = group.getAttribute('aria-labelledby');
      const heading = headingId ? document.getElementById(headingId) : null;
      // 首頁的輪廓字與段落眉題是裝飾／導讀，定位優先採真正標題或實質內容。
      const anchor = makesSignature ? signature : heading || items.find(element => !element.matches('.hero-outline, .eyebrow')) || group;
      const typeDuration = group === hero && typographer && typeColors.length ? typeColors.length * typeTiming.step + typeTiming.settle : 0;
      if (typeDuration) typeReview = { start: buildEnd, end: buildEnd + typeDuration, agent: typographer, from: null, picked: -1 };
      sections.push({ group, anchor, start: offset, contentStart, buildEnd, end: buildEnd + typeDuration + reading });
      if (makesSignature) tasks.push({ element: signature, group, start: contentStart, end: regularStart, duration: signatureTiming.readingEnd, agent: agents.indexOf(typographer), built: false });
      regularItems.forEach((element, index) => {
        const start = regularStart + index * stagger;
        tasks.push({ element, group, start, end: start + CONFIG.duration, duration: CONFIG.duration, agent: index % agents.length, built: false });
      });
      offset = buildEnd + typeDuration + reading;
    }
    totalTime = sections.at(-1)?.end ?? 0;
  }
  function updateProgress() {
    const done = state === 'finished' ? layers.length : tasks.filter(task => task.built).length;
    const percent = state === 'finished' ? 100 : Math.round(clamp(elapsed / (totalTime || 1)) * 100);
    if (percent !== lastPercent) {
      progress.style.transform = `scaleX(${percent / 100})`;
      progressbar.setAttribute('aria-valuenow', String(percent));
      count.textContent = `${done} / ${layers.length}`;
      lastPercent = percent;
    }
  }
  function updateControls() {
    document.body.classList.toggle('is-playing', state === 'playing');
    const names = { ready: '多游標組裝', playing: '組裝中', paused: '已暫停', finished: '組裝完成' };
    status.textContent = names[state];
    play.setAttribute('aria-label', state === 'playing' ? '暫停組裝動畫（空白鍵）' : state === 'paused' ? '繼續組裝動畫（空白鍵）' : '播放組裝動畫（空白鍵）');
    play.querySelector('.dock-play-label').textContent = state === 'playing' ? '暫停' : state === 'paused' ? '繼續' : state === 'finished' ? '重播' : '組裝';
    updateFollowControl();
  }
  function updateFollowControl() {
    followButton.textContent = follow ? '跟隨開' : '跟隨關';
    followButton.setAttribute('aria-pressed', String(follow));
    followButton.setAttribute('aria-label', `自動畫面跟隨：${follow ? '已開啟' : '已關閉'}（A 切換）`);
    followButton.setAttribute('title', `${follow ? '關閉' : '開啟'}畫面跟隨（A）`);
  }
  // 捲動和組裝共用 elapsed 時鐘：暫停不前進、改速不重算起點，也不排入原生 smooth 佇列。
  function heroFollowTop() {
    // 桌機從文件頂端看完整雙欄。短手機只捲動閱讀所需的距離，並保留開頭眉題。
    if (!compact.matches || !heroCopy) return 0;
    const box = heroCopy.getBoundingClientRect();
    const dockTop = dock.getBoundingClientRect().top || innerHeight;
    const mostScroll = Math.max(0, box.top + scrollY - 42);
    const actionsBottom = heroActions?.getBoundingClientRect().bottom ?? box.bottom;
    return clamp(actionsBottom + scrollY - dockTop + 12, 0, mostScroll);
  }
  function beginFollow(section) {
    followMotion = null;
    if (!follow || !section) return;
    const headerHeight = document.querySelector('.site-header')?.getBoundingClientRect().height || 64;
    const topInset = clamp(headerHeight + 24, 80, 144);
    let top = 0;
    if (section.group === hero) top = heroFollowTop();
    else if (section.group.dataset.buildGroup !== 'header') top = section.anchor.getBoundingClientRect().top + scrollY - topInset;
    const target = clamp(top, 0, Math.max(0, document.documentElement.scrollHeight - innerHeight));
    if (Math.abs(target - scrollY) <= 1) return;
    followMotion = { from: scrollY, to: target, start: elapsed, duration: CONFIG.scrollDuration };
  }
  function updateFollow() {
    if (!follow || !followMotion) return;
    const p = clamp((elapsed - followMotion.start) / followMotion.duration);
    const top = followMotion.from + (followMotion.to - followMotion.from) * ease(p);
    window.scrollTo({ top, behavior: 'instant' });
    if (p >= 1) followMotion = null;
  }
  function moveAgent(agent, task, now) {
    if (!task) {
      agent.cursor.classList.remove('is-active', 'is-signature-agent', 'is-label-left');
      agent.frame.classList.remove('is-active');
      agent.job = null;
      return;
    }
    if (agent.job !== task) {
      agent.job = task;
      agent.from = { x: agent.x, y: agent.y };
    }
    if (task.element === signature) {
      moveSignatureAgent(agent, now - task.start);
      return;
    }
    const p = clamp((now - task.start) / task.duration);
    const box = task.element.getBoundingClientRect();
    agent.cursor.classList.remove('is-signature-agent', 'is-label-left');
    const end = { x: box.left + Math.min(box.width, innerWidth - box.left - 20) * .78, y: box.top + Math.min(box.height, 240) * .76 };
    const target = p < .48 ? { x: box.left + 8, y: box.top + 8 } : end;
    if (p < .48) {
      const u = ease(p / .48), inverse = 1 - u;
      const control = { x: (agent.from.x + target.x) / 2, y: Math.min(agent.from.y, target.y) - 62 };
      agent.x = inverse * inverse * agent.from.x + 2 * inverse * u * control.x + u * u * target.x;
      agent.y = inverse * inverse * agent.from.y + 2 * inverse * u * control.y + u * u * target.y;
    } else {
      const u = ease((p - .48) / .52);
      agent.x = box.left + 8 + (target.x - box.left - 8) * u;
      agent.y = box.top + 8 + (target.y - box.top - 8) * u;
    }
    const visible = box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth;
    agent.cursor.classList.toggle('is-active', visible);
    agent.cursor.style.transform = `translate3d(${agent.x.toFixed(2)}px,${agent.y.toFixed(2)}px,0)`;
    const draw = clamp((p - .25) / .32);
    agent.frame.classList.toggle('is-active', visible && p > .25 && p < .94);
    agent.frame.style.transform = `translate3d(${box.left.toFixed(2)}px,${box.top.toFixed(2)}px,0)`;
    agent.frame.style.width = `${Math.max(0, box.width * draw).toFixed(2)}px`;
    agent.frame.style.height = `${Math.max(0, box.height * draw).toFixed(2)}px`;
    agent.label.textContent = `${Math.round(box.width)} × ${Math.round(box.height)}`;
  }
  function readSignatureLine(selector) {
    let duration = 0;
    const words = [];
    for (const element of signature?.querySelectorAll(selector) ?? []) {
      const glyphs = [...element.querySelectorAll('.signature-glyph')];
      if (!glyphs.length) continue;
      const typed = composition.approach + glyphs.length * composition.character;
      const confirm = typed + composition.verify;
      const start = duration;
      duration += confirm + composition.mark;
      words.push({ element, glyphs, start, typed, confirm, end: duration, count: 0, active: -1, state: '' });
    }
    return { words, duration };
  }
  function glyphAdvance(line, local, start, end) {
    return clamp((local - start) / (end - start)) * line.duration;
  }
  // 先逐字加入預覽，整個詞組核定後才換下一組。切換只依播放進度，暫停時提示也停止。
  function paintLine(line, advance) {
    for (const word of line.words) {
      const offset = advance - word.start;
      const count = clamp(Math.floor((offset - composition.approach) / composition.character + 1 - composition.touch), 0, word.glyphs.length);
      const previewing = offset >= composition.approach && offset < word.confirm;
      const state = previewing ? 'preview' : offset >= word.confirm && advance < word.end ? 'confirmed' : '';
      if (state !== word.state) {
        if (state) word.element.dataset.composition = state;
        else delete word.element.dataset.composition;
        word.state = state;
      }
      for (let i = Math.min(count, word.count); i < Math.max(count, word.count); i++) {
        word.glyphs[i].style.setProperty('--signature-reveal', i < count ? '100%' : '0%');
      }
      word.count = count;
      const active = previewing ? count - 1 : -1;
      if (active !== word.active) {
        word.glyphs[word.active]?.classList.remove('is-composing');
        word.glyphs[active]?.classList.add('is-composing');
        word.active = active;
      }
    }
  }
  function glide(from, to, p, lift = 0) {
    const u = ease(p);
    return { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u - Math.sin(u * Math.PI) * lift };
  }
  function glyphPoint(glyph, fraction) {
    const box = glyph.getBoundingClientRect();
    return { x: box.left - 3 + box.width * fraction, y: box.bottom - Math.min(12, box.height * .16) };
  }
  function writingPoint(line, advance, fallback) {
    if (!line.words.length) return fallback;
    let index = line.words.findIndex(word => advance < word.end);
    if (index < 0) index = line.words.length - 1;
    const word = line.words[index];
    const offset = advance - word.start;
    if (offset < composition.approach) {
      const to = glyphPoint(word.glyphs[0], 0);
      const previous = line.words[index - 1]?.glyphs.at(-1);
      return previous ? glide(glyphPoint(previous, 1), to, offset / composition.approach, 12) : to;
    }
    if (offset < word.typed) {
      const step = (offset - composition.approach) / composition.character;
      const glyph = word.glyphs[Math.min(word.glyphs.length - 1, Math.floor(step))];
      const u = step % 1;
      return glide(glyphPoint(glyph, 0), glyphPoint(glyph, 1), u, 3);
    }
    const point = glyphPoint(word.glyphs.at(-1), 1);
    const tap = clamp((offset - word.confirm + .30) / .60);
    return { x: point.x, y: point.y + Math.sin(tap * Math.PI) * 9 };
  }
  function moveSignatureAgent(agent, local) {
    const t = signatureTiming;
    const fountainPenReady = signature.dataset.farewellReady === 'true';
    const active = local < (fountainPenReady ? t.relayStart : t.relayEnd);
    agent.frame.classList.remove('is-active');
    const box = signature.getBoundingClientRect();
    agent.cursor.classList.toggle('is-active', active && box.bottom > 0 && box.top < innerHeight);
    agent.cursor.classList.toggle('is-signature-agent', active);
    if (!active) return;

    const stageBox = (signatureStage ?? signature).getBoundingClientRect();
    const { greeting, thanks } = signatureLines;
    const lane = p => ({
      x: stageBox.left + stageBox.width * (.12 + .74 * p),
      y: stageBox.top + stageBox.height * (.58 - .10 * Math.sin(p * Math.PI * 2))
    });
    let point;
    if (local < t.greetingStart) {
      point = glide(agent.from, writingPoint(greeting, 0, lane(0)), local / t.greetingStart, 34);
    } else if (local < t.nameStart) {
      const advance = glyphAdvance(greeting, local, t.greetingStart, t.greetingEnd);
      point = writingPoint(greeting, advance, lane(0));
      if (local > t.nameStart - 360) point = glide(point, lane(0), (local - (t.nameStart - 360)) / 360, 20);
    } else if (local < t.nameEnd) {
      point = lane((local - t.nameStart) / (t.nameEnd - t.nameStart));
    } else if (fountainPenReady) {
      // 完成署名後將舞台交給鋼筆。這段離場也隨播放、暫停和倍速前進。
      const end = lane(1);
      point = glide(end, { x: end.x + 60, y: end.y - 43 }, (local - (t.relayStart - 400)) / 400, 12);
    } else if (local < t.relayStart) {
      point = glide(lane(1), writingPoint(thanks, 0, lane(1)), (local - t.nameEnd) / (t.relayStart - t.nameEnd), 36);
    } else {
      const advance = glyphAdvance(thanks, local, t.relayStart, t.relayEnd);
      point = writingPoint(thanks, advance, lane(1));
    }
    agent.x = clamp(point.x, 5, innerWidth - 48);
    agent.y = point.y;
    agent.cursor.classList.toggle('is-label-left', agent.x > innerWidth - 86);
    agent.cursor.style.transform = `translate3d(${agent.x.toFixed(2)}px,${agent.y.toFixed(2)}px,0)`;
  }
  function paintSignature(progress) {
    if (progress === lastSignatureProgress) return;
    lastSignatureProgress = progress;
    signature.dispatchEvent(new CustomEvent('signature:build', { detail: progress }));
  }
  function buildSignature(task, local) {
    const t = signatureTiming;
    const fountainPenReady = signature.dataset.farewellReady === 'true';
    const showingGreeting = local < t.relayStart;
    const phase = showingGreeting ? 'greeting' : fountainPenReady && local < t.relayEnd ? 'relay' : 'thanks';
    signature.classList.add('is-built');
    if (signature.dataset.signaturePhase !== phase) signature.dataset.signaturePhase = phase;
    if (showingGreeting) paintLine(signatureLines.greeting, glyphAdvance(signatureLines.greeting, local, t.greetingStart, t.greetingEnd));
    else if (!fountainPenReady) paintLine(signatureLines.thanks, glyphAdvance(signatureLines.thanks, local, t.relayStart, t.relayEnd));

    // 0–1 排出姓名，1–2 由同一批箭頭接力。畫布失效時留在原本的署名。
    const name = clamp((local - t.nameStart) / (t.nameEnd - t.nameStart));
    const relay = fountainPenReady ? clamp((local - t.relayStart) / (t.relayEnd - t.relayStart)) : 0;
    paintSignature(name + relay);
    if (local >= t.relayEnd) {
      task.built = true;
      signature.inert = false;
      signature.classList.add('is-signature-revealed');
    }
  }
  function clearTypeReview(keepBrand = false) {
    if (swatches) swatches.hidden = true;
    if (hero) {
      if (keepBrand && typeColors.length) hero.dataset.typeTone = 'cyan';
      else delete hero.dataset.typeTone;
    }
    typeColors.forEach(color => color.classList.remove('is-active'));
  }
  function swatchPosition(color) {
    const box = color.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  }
  function updateTypeReview() {
    if (!typeReview || elapsed < typeReview.start || elapsed >= typeReview.end) {
      if (swatches && !swatches.hidden) clearTypeReview(true);
      return null;
    }
    const { agent } = typeReview;
    if (swatches.hidden) {
      typeReview.from = { x: agent.x, y: agent.y };
      swatches.hidden = false;
    }

    const local = elapsed - typeReview.start;
    const last = typeColors.length - 1;
    const index = Math.min(last, Math.floor(local / typeTiming.step));
    const selected = Math.min(last, Math.floor((local - typeTiming.move) / typeTiming.step));
    if (selected >= 0 && selected !== typeReview.picked) {
      typeReview.picked = selected;
      hero.dataset.typeTone = typeColors[selected].dataset.tone;
      typeColors.forEach((color, i) => color.classList.toggle('is-active', i === selected));
    }

    // 色票隨不同寬度重排。每幀取當下的座標，游標不會指到前一次的版面。
    const start = index === 0 ? typeReview.from : swatchPosition(typeColors[index - 1]);
    const target = swatchPosition(typeColors[index]);
    const p = ease((local - index * typeTiming.step) / typeTiming.move);
    agent.x = start.x + (target.x - start.x) * p;
    agent.y = start.y + (target.y - start.y) * p - Math.sin(p * Math.PI) * 14;
    const box = swatches.getBoundingClientRect();
    agent.cursor.classList.toggle('is-active', box.bottom > 0 && box.top < innerHeight);
    agent.cursor.style.transform = `translate3d(${agent.x.toFixed(2)}px,${agent.y.toFixed(2)}px,0)`;
    agent.frame.classList.remove('is-active');
    agent.job = null;
    return agent;
  }
  function tick(time) {
    if (state !== 'playing') return;
    // 按實際時間前進，低更新率視窗也維持指定速度；回到分頁時由 pause/resume 重設時鐘。
    elapsed += Math.max(0, time - previousTime) * speed;
    previousTime = time;
    const section = sections.find(item => elapsed >= item.start && elapsed < item.end) || sections.at(-1);
    if (section !== currentSection || followNeedsFraming) {
      currentSection = section;
      followNeedsFraming = false;
      beginFollow(section);
    }
    updateFollow();
    for (const task of tasks) {
      if (elapsed < task.start) continue;
      if (task.built) continue;
      if (task.element === signature) {
        buildSignature(task, elapsed - task.start);
        continue;
      }
      const p = (elapsed - task.start) / task.duration;
      if (p > .25) task.element.classList.add('is-wiring');
      if (p > .6) {
        task.element.classList.add('is-built');
        task.element.style.opacity = String(clamp((p - .6) / .26));
      }
      if (p >= .9) {
        task.built = true;
        task.element.inert = false;
        task.element.classList.remove('is-wiring');
        task.element.style.removeProperty('opacity');
      }
    }
    const colorAgent = updateTypeReview();
    agents.forEach((agent, index) => {
      if (agent !== colorAgent) moveAgent(agent, tasks.find(task => task.agent === index && elapsed >= task.start && elapsed <= task.end), elapsed);
    });
    updateProgress();
    if (elapsed >= totalTime) { finish(); return; }
    raf = requestAnimationFrame(tick);
  }

  // 04｜單一虛擬時鐘：暫停會取消 RAF，不留下游標漂移或長時間空迴圈。
  function start() {
    if (media.matches || arrival?.open) return;
    cancelAnimationFrame(raf);
    clearTypeReview();
    createAgents();
    plan();
    elapsed = 0;
    lastPercent = -1;
    currentSection = null;
    followMotion = null;
    followNeedsFraming = false;
    layers.forEach(layer => { layer.classList.remove('is-built', 'is-wiring'); layer.style.removeProperty('opacity'); layer.inert = true; });
    document.body.classList.add('is-building');
    if (signature) {
      signature.classList.remove('is-signature-revealed');
      delete signature.dataset.signaturePhase;
      paintLine(signatureLines.greeting, 0);
      paintLine(signatureLines.thanks, 0);
      paintSignature(0);
      signature.hidden = false;
    }
    document.documentElement.classList.add('assembly-playing');
    state = 'playing';
    // 起點按鈕也會進入組裝，焦點移至持續可用的控制列，Space 才會暫停。
    play.focus({ preventScroll: true });
    previousTime = performance.now();
    updateProgress();
    updateControls();
    if (document.hidden) pause();
    else raf = requestAnimationFrame(tick);
  }
  function pause() {
    if (state !== 'playing') return;
    cancelAnimationFrame(raf);
    state = 'paused';
    updateControls();
  }
  function togglePlay() {
    if (state === 'playing') pause();
    else if (state === 'paused') {
      state = 'playing';
      previousTime = performance.now();
      updateControls();
      raf = requestAnimationFrame(tick);
    } else start();
  }
  function finish() {
    const focusWasOnSkip = document.activeElement === skip;
    cancelAnimationFrame(raf);
    state = 'finished';
    clearTypeReview(true);
    if (signature && !signature.classList.contains('is-signature-revealed')) {
      signature.hidden = true;
      delete signature.dataset.signaturePhase;
      paintSignature(0);
    }
    followMotion = null;
    followNeedsFraming = false;
    elapsed = totalTime;
    document.body.classList.remove('is-building', 'is-playing');
    document.documentElement.classList.remove('assembly-playing');
    layers.forEach(layer => { layer.classList.remove('is-built', 'is-wiring'); layer.style.removeProperty('opacity'); layer.inert = false; });
    agents.forEach(agent => { agent.cursor.classList.remove('is-active', 'is-signature-agent', 'is-label-left'); agent.frame.classList.remove('is-active'); });
    updateControls();
    lastPercent = -1;
    updateProgress();
    if (focusWasOnSkip) play.focus({ preventScroll: true });
  }
  function setSpeed(value) {
    if (!CONFIG.speeds.includes(value)) return;
    speed = value;
    const label = speedButton.querySelector('.dock-speed-value') || speedButton;
    label.textContent = `${value}×`;
    speedButton.setAttribute('aria-label', `播放速度，目前 ${value} 倍；點擊切換`);
    speedButton.setAttribute('title', '切換速度（1：0.75×、2：1×、3：1.5×）');
  }
  function setFollow(value) {
    const changed = follow !== Boolean(value);
    follow = Boolean(value);
    if (!follow) followMotion = null;
    else if (changed && (state === 'playing' || state === 'paused')) beginFollow(currentSection);
    updateFollowControl();
  }

  // 05｜首次進站。原生 dialog 負責焦點與背景互動，分享錨點直接顯示內容。
  function setUpArrival() {
    const isHome = () => !location.hash || location.hash === '#home';
    if (typeof arrival?.showModal !== 'function' || media.matches || !isHome()) return;

    const storageKey = 'cwli-arrival-seen-v1';
    try { if (sessionStorage.getItem(storageKey) === '1') return; }
    catch { /* 瀏覽器限制工作階段儲存時，仍可操作準備畫面。 */ }

    const begin = arrival.querySelector('#arrival-start');
    const enter = arrival.querySelector('#arrival-skip');
    if (!begin || !enter) return;

    // 與 arrival.css 的退場時間一致。跳過時取消等待，立即恢復首頁。
    let departureTimer = 0;
    function leave({ assemble = false, focus = true } = {}) {
      if (!arrival.open) return;
      clearTimeout(departureTimer);
      arrival.close();
      arrival.classList.remove('is-departing');
      try { sessionStorage.setItem(storageKey, '1'); }
      catch { /* 儲存失敗時，這次仍可繼續閱讀。 */ }
      if (assemble && !media.matches) {
        start();
        if (document.hidden) pause();
      } else if (focus) {
        document.querySelector('#main').focus({ preventScroll: true });
      }
    }

    begin.addEventListener('click', () => {
      if (arrival.classList.contains('is-departing')) return;
      arrival.classList.add('is-departing');
      departureTimer = setTimeout(() => leave({ assemble: true }), 360);
    });
    enter.addEventListener('click', () => leave());
    document.addEventListener('keydown', event => {
      if (!arrival.open || event.code !== 'Space' || event.altKey || event.ctrlKey || event.metaKey || event.target.closest('button')) return;
      event.preventDefault();
      if (!event.repeat) begin.click();
    });
    arrival.addEventListener('cancel', event => {
      event.preventDefault();
      leave();
    });
    window.addEventListener('hashchange', () => { if (!isHome()) leave({ focus: false }); });
    media.addEventListener('change', () => { if (media.matches) leave(); });
    // 減少動態設定或舊瀏覽器的限制不應阻止首頁閱讀。
    try { arrival.showModal(); }
    catch { return; /* 例如未啟用的文件，仍保留原本首頁。 */ }
    begin.focus({ preventScroll: true });
  }

  // 可見按鈕及鍵盤。正在輸入、快捷鍵組合與按鍵重複不攔截。
  play.addEventListener('click', togglePlay);
  document.querySelectorAll('[data-action="play"]').forEach(button => button.addEventListener('click', start));
  document.querySelector('#motion-replay').addEventListener('click', start);
  skip.addEventListener('click', finish);
  followButton.addEventListener('click', () => setFollow(!follow));
  speedButton.addEventListener('click', () => setSpeed(CONFIG.speeds[(CONFIG.speeds.indexOf(speed) + 1) % CONFIG.speeds.length]));
  document.addEventListener('keydown', event => {
    if (arrival?.open || event.altKey || event.ctrlKey || event.metaKey || event.repeat || event.target.closest('input,textarea,select,[contenteditable="true"]')) return;
    if (event.code === 'Space') {
      // 焦點在按鈕／連結時，保留瀏覽器原生 Space 啟動，避免觸發兩次。
      if (event.target.closest('button,a')) return;
      event.preventDefault();
      togglePlay();
    } else if (event.key.toLowerCase() === 'r') start();
    else if (event.key.toLowerCase() === 'a') setFollow(!follow);
    else if (event.key === 'Escape' && (state === 'playing' || state === 'paused')) finish();
    else if (['1', '2', '3'].includes(event.key)) setSpeed(CONFIG.speeds[Number(event.key) - 1]);
    else if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(event.key) && (state === 'playing' || state === 'paused')) setFollow(false);
  });
  // 暫停期間的手動閱讀也會取消剩餘捲動；繼續時不把視窗拉回舊位置。
  window.addEventListener('wheel', () => { if (state === 'playing' || state === 'paused') setFollow(false); }, { passive: true });
  window.addEventListener('touchstart', event => { if ((state === 'playing' || state === 'paused') && !dock.contains(event.target)) setFollow(false); }, { passive: true });
  window.addEventListener('resize', () => {
    if (state === 'playing' && follow) followNeedsFraming = true;
  }, { passive: true });
  document.addEventListener('focusin', event => { if ((state === 'playing' || state === 'paused') && !dock.contains(event.target)) setFollow(false); });
  document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', () => { if (state === 'playing' || state === 'paused') finish(); }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  media.addEventListener('change', () => {
    if (media.matches) finish();
    dock.hidden = media.matches;
    if (media.matches && dock.contains(document.activeElement)) document.querySelector('#main').focus({ preventScroll: true });
  });
  dock.hidden = media.matches;
  count.textContent = `${layers.length} 層`;
  setSpeed(1);
  updateControls();
  setUpArrival();
})();
