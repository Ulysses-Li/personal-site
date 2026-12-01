/*
 * 多游標組裝演示｜原生 DOM + requestAnimationFrame，不呼叫 AI 或外部服務。
 * 01 設定與節點  02 游標／選框  03 時間軸  04 播放狀態  05 進站與操作。
 * 首次進站先顯示準備畫面，組裝由訪客啟動；Escape 可跳過或結束。
 */
(() => {
  'use strict';
  // 01｜可調設定：角色數、每層時長、段落間隔；所有時間使用毫秒。
  const CONFIG = {
    duration: 1000,
    sectionGap: 360,
    agents: [
      { label: 'layout', color: '#7ddfff' },
      { label: 'toolpath', color: '#d3f690' },
      { label: 'type', color: '#cab0ff' },
      { label: 'data', color: '#ffbc8b' },
      { label: 'interface', color: '#8ce2c5' },
      { label: 'detail', color: '#eaa4d3' }
    ]
  };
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
  let agents = [], tasks = [], totalTime = 0, elapsed = 0, previousTime = 0;
  let state = 'ready', speed = 1, follow = true, raf = 0, lastPercent = -1;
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
      return { cursor, frame, label, x: innerWidth * (.16 + index * .12), y: innerHeight * (.3 + index % 3 * .14), job: null, from: null };
    });
  }

  // 03｜依語意段落排程。游標數較少的手機會拉開派工，避免同一游標任務重疊。
  function plan() {
    tasks = [];
    let offset = 0;
    const stagger = Math.ceil(CONFIG.duration / agents.length) + 25;
    for (const group of groups) {
      const items = layers.filter(layer => layer.closest('[data-build-group]') === group);
      items.forEach((element, index) => tasks.push({ element, group, start: offset + index * stagger, end: offset + index * stagger + CONFIG.duration, agent: index % agents.length, built: false }));
      offset += Math.max(0, items.length - 1) * stagger + CONFIG.duration + CONFIG.sectionGap;
    }
    totalTime = tasks.at(-1)?.end ?? 0;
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
    followButton.setAttribute('aria-pressed', String(follow));
  }
  function followTask(task) {
    if (!follow || !task) return;
    const box = task.element.getBoundingClientRect();
    const groupTop = task.group.getBoundingClientRect().top + scrollY;
    const top = task.group.dataset.buildGroup === 'header' ? 0 : Math.max(groupTop - 72, box.top + scrollY - innerHeight * .28);
    const target = clamp(top, 0, Math.max(0, document.documentElement.scrollHeight - innerHeight));
    const delta = target - scrollY;
    if (Math.abs(delta) > 1) window.scrollTo({ top: scrollY + delta * .075, behavior: 'instant' });
  }
  function moveAgent(agent, task, now) {
    if (!task) {
      agent.cursor.classList.remove('is-active');
      agent.frame.classList.remove('is-active');
      agent.job = null;
      return;
    }
    if (agent.job !== task) {
      agent.job = task;
      agent.from = { x: agent.x, y: agent.y };
    }
    const p = clamp((now - task.start) / CONFIG.duration);
    const box = task.element.getBoundingClientRect();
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
  function tick(time) {
    if (state !== 'playing') return;
    // 按實際時間前進，低更新率視窗也維持指定速度；回到分頁時由 pause/resume 重設時鐘。
    elapsed += Math.max(0, time - previousTime) * speed;
    previousTime = time;
    let focus = null;
    for (const task of tasks) {
      if (elapsed < task.start) continue;
      if (elapsed <= task.end) focus = task;
      if (task.built) continue;
      const p = (elapsed - task.start) / CONFIG.duration;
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
    followTask(focus);
    agents.forEach((agent, index) => moveAgent(agent, tasks.find(task => task.agent === index && elapsed >= task.start && elapsed <= task.end), elapsed));
    updateProgress();
    if (elapsed >= totalTime) { finish(); return; }
    raf = requestAnimationFrame(tick);
  }

  // 04｜單一虛擬時鐘：暫停會取消 RAF，不留下游標漂移或長時間空迴圈。
  function start() {
    if (media.matches || arrival?.open) return;
    cancelAnimationFrame(raf);
    createAgents();
    plan();
    elapsed = 0;
    lastPercent = -1;
    layers.forEach(layer => { layer.classList.remove('is-built', 'is-wiring'); layer.style.removeProperty('opacity'); layer.inert = true; });
    document.body.classList.add('is-building');
    document.documentElement.classList.add('assembly-playing');
    window.scrollTo({ top: 0, behavior: 'instant' });
    state = 'playing';
    // 起點按鈕也會進入組裝，焦點移至持續可用的控制列，Space 才會暫停。
    play.focus({ preventScroll: true });
    previousTime = performance.now();
    updateProgress();
    updateControls();
    raf = requestAnimationFrame(tick);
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
    elapsed = totalTime;
    document.body.classList.remove('is-building', 'is-playing');
    document.documentElement.classList.remove('assembly-playing');
    layers.forEach(layer => { layer.classList.remove('is-built', 'is-wiring'); layer.style.removeProperty('opacity'); layer.inert = false; });
    agents.forEach(agent => { agent.cursor.classList.remove('is-active'); agent.frame.classList.remove('is-active'); });
    updateControls();
    lastPercent = -1;
    updateProgress();
    if (focusWasOnSkip) play.focus({ preventScroll: true });
  }
  function setSpeed(value) {
    speed = value;
    speedButton.textContent = `${value}×`;
    speedButton.setAttribute('aria-label', `播放速度，目前 ${value} 倍`);
  }
  function setFollow(value) { follow = value; followButton.setAttribute('aria-pressed', String(follow)); }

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
  speedButton.addEventListener('click', () => { const options = [1, 2, .5]; setSpeed(options[(options.indexOf(speed) + 1) % options.length]); });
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
    else if (['1', '2', '3'].includes(event.key)) setSpeed({ 1: 1, 2: 2, 3: .5 }[event.key]);
    else if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(event.key) && state === 'playing') setFollow(false);
  });
  // 使用者自行捲動時關閉跟隨；點導覽則完成組裝，讓目的段落立即可讀。
  window.addEventListener('wheel', () => { if (state === 'playing') setFollow(false); }, { passive: true });
  window.addEventListener('touchstart', event => { if (state === 'playing' && !dock.contains(event.target)) setFollow(false); }, { passive: true });
  document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', () => { if (state === 'playing' || state === 'paused') finish(); }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  media.addEventListener('change', () => {
    if (media.matches) finish();
    dock.hidden = media.matches;
    if (media.matches && dock.contains(document.activeElement)) document.querySelector('#main').focus({ preventScroll: true });
  });
  dock.hidden = media.matches;
  count.textContent = `${layers.length} layers`;
  updateControls();
  setUpArrival();
})();
