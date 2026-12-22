/* 고르기 화면과 공통 게임 틀 */
(function () {
  'use strict';
  const { games, store, sfx, saveBest } = Arcade;
  const $ = (s) => document.querySelector(s);
  const hub = $('#hub'); const play = $('#play'); const stage = $('#stage'); const cover = $('#cover'); const tools = $('#tools'); const pad = $('#pad');
  const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

  let swipe = null; // 화면 밀기의 시작점
  let run = null; // 지금 돌아가는 게임 한 판
  let game = null; // 지금 열어 둔 게임

  /* ---------- 기록 ---------- */
  const optionsFor = (gm) => {
    const saved = store.get('opts:' + gm.id, {}) || {}; const out = {};
    for (const o of gm.options || []) out[o.key] = o.values.some(([v]) => v === saved[o.key]) ? saved[o.key] : o.initial;
    return out;
  };
  const bestKey = (gm, opts) => [gm.id, ...(gm.options || []).map((o) => opts[o.key])].join('/');
  const unit = (gm) => gm.unit || '점';
  const bestText = (gm, opts) => {
    if (!gm.best || opts.mode === 'two') return '';
    const v = store.get('best:' + bestKey(gm, opts), null); return v === null ? '' : `최고 ${v.toLocaleString()}${unit(gm)}`;
  };

  /* ---------- 고르기 화면 ---------- */
  let filter = 'all';
  function drawHub() {
    const list = $('#games'); list.textContent = '';
    for (const gm of games) {
      if (filter === 'two' ? gm.players < 2 : filter !== 'all' && gm.kind !== filter) continue;
      const art = make('span', { className: 'art' }); art.innerHTML = Arcade.spriteSVG(gm.id);
      const img = make('img', { alt: '', width: 800, height: 600, decoding: 'async' });
      img.onload = () => { art.textContent = ''; art.append(img); }; img.src = `images/${gm.id}.webp`;
      const card = make('a', { href: '#' + gm.id, className: 'card' }, art,
        make('strong', { textContent: gm.title }), make('span', { className: 'desc', textContent: gm.desc }),
        make('span', { className: 'meta' }, make('span', { textContent: gm.players > 1 ? '혼자 · 둘이서' : '혼자' }), make('span', { className: 'best', textContent: bestText(gm, optionsFor(gm)) })));
      list.append(make('li', {}, card));
    }
  }
  document.querySelectorAll('[data-filter]').forEach((b) => b.addEventListener('click', () => {
    filter = b.dataset.filter; document.querySelectorAll('[data-filter]').forEach((o) => o.setAttribute('aria-pressed', o === b)); drawHub();
  }));

  /* ---------- 한 판 ---------- */
  function stop() {
    swipe = null; if (!run) return;
    const r = run; run = null; r.dead = true; cancelAnimationFrame(r.frame); r.timers.forEach((t) => clearTimeout(t.id));
    if (r.api && r.api.destroy) r.api.destroy();
  }
  function start() {
    stop(); stage.textContent = ''; tools.textContent = ''; $('#score').textContent = ''; $('#info').textContent = '';
    closeCover();
    const opts = optionsFor(game); const gm = game;
    const r = run = { api: null, frame: 0, timers: new Set(), paused: false, ended: false, dead: false, held: new Map(), fit: null };
    const arm = (t) => { t.from = performance.now(); t.id = setTimeout(() => { r.timers.delete(t); t.fn(); }, t.left); };
    r.pauseTimers = () => r.timers.forEach((t) => { clearTimeout(t.id); t.left = Math.max(0, t.left - (performance.now() - t.from)); });
    r.resumeTimers = () => r.timers.forEach(arm);
    const fitTo = (el, ratio, after) => {
      r.fit = () => {
        const w = Math.max(1, Math.min(stage.clientWidth, stage.clientHeight * ratio)); el.style.width = Math.floor(w) + 'px'; el.style.height = Math.floor(w / ratio) + 'px'; if (after) after(w);
      };
      r.fit();
    };
    const ctx = {
      opts, sfx,
      canvas(w, h) {
        const el = make('canvas', { className: 'screen' }); const g = el.getContext('2d'); stage.append(el);
        const scale = Math.min(3, Math.max(1, Math.ceil(window.devicePixelRatio || 1)) * (w < 500 ? 1.5 : 1.25));
        el.width = Math.round(w * scale); el.height = Math.round(h * scale); g.scale(scale, scale);
        el.setAttribute('role', 'img'); el.setAttribute('aria-label', gm.title + ' 게임 화면'); fitTo(el, w / h);
        return { el, g, at(e) { const b = el.getBoundingClientRect(); return { x: (e.clientX - b.left) * w / b.width, y: (e.clientY - b.top) * h / b.height }; } };
      },
      panel(ratio, className) { const el = make('div', { className: 'panel ' + className }); stage.append(el); fitTo(el, ratio); return el; },
      tool(label, fn) { const b = make('button', { type: 'button', className: 'chip', textContent: label }); b.addEventListener('click', () => { if (run === r && !r.paused && !r.ended) fn(); }); tools.append(b); if (r.fit) r.fit(); return b; },
      loop(fn) {
        r.last = performance.now();
        const tick = (now) => {
          if (r.dead || r.ended) return;
          const real = Math.max(0, (now - r.last) / 1000); r.last = Math.max(now, r.last); // 움직임은 dt, 기록 시간은 real로 잰다
          if (!r.paused) fn(Math.min(0.05, real), real);
          if (!r.dead && !r.ended) r.frame = requestAnimationFrame(tick);
        };
        r.frame = requestAnimationFrame(tick);
      },
      later(fn, ms) { const t = { fn, left: ms }; r.timers.add(t); if (!r.paused) arm(t); },
      fontReady(fn) { if (document.fonts) document.fonts.load('16px Galmuri11').then(() => { if (!r.dead) fn(); }, () => {}); },
      score(n) { $('#score').textContent = `${n.toLocaleString()}점`; },
      info(text) { $('#info').textContent = text; },
      over(res) {
        if (r.dead || r.ended) return;
        r.ended = true; release(); if (r.api && r.api.pause) r.api.pause(); let record = false;
        if (gm.best && res.score !== undefined && opts.mode !== 'two') record = saveBest(bestKey(gm, opts), gm.best, res.score);
        sfx(res.win || record ? 'win' : 'lose'); showResult(res, record, opts);
      },
    };
    r.api = gm.mount(ctx) || {}; $('#pause').disabled = false; stage.focus({ preventScroll: true });
  }

  /* ---------- 덮개: 시작, 일시정지, 결과 ---------- */
  /* 덮개가 떠 있는 동안 뒤의 게임판은 누르거나 초점을 줄 수 없다 */
  const block = (on) => { for (const el of [stage, tools, pad]) el.inert = on; };
  function closeCover() { cover.hidden = true; block(false); }
  function openCover(...kids) { block(true); cover.textContent = ''; cover.append(make('div', { className: 'sheet' }, ...kids)); cover.hidden = false; const b = cover.querySelector('.go'); if (b) b.focus({ preventScroll: true }); }
  const go = (label, fn) => { const b = make('button', { type: 'button', className: 'go', textContent: label }); b.addEventListener('click', fn); return b; };
  const back = () => make('a', { href: '#home', className: 'chip', textContent: '다른 게임 고르기' });

  function showStart() {
    stop(); stage.textContent = ''; tools.textContent = ''; $('#score').textContent = ''; $('#info').textContent = ''; $('#pause').disabled = true;
    const gm = game; const opts = optionsFor(gm); const best = make('p', { className: 'best' }); const groups = [];
    const refresh = () => { best.textContent = bestText(gm, opts); groups.forEach(([o, el]) => { el.hidden = !!o.when && !o.when(opts); }); };
    for (const o of gm.options || []) {
      const box = make('fieldset', {}, make('legend', { textContent: o.label }));
      for (const [value, label] of o.values) {
        const radio = make('input', { type: 'radio', name: o.key, value, checked: opts[o.key] === value });
        radio.addEventListener('change', () => { opts[o.key] = value; store.set('opts:' + gm.id, opts); refresh(); });
        box.append(make('label', {}, radio, make('span', { textContent: label })));
      }
      groups.push([o, box]);
    }
    refresh();
    openCover(make('h2', { textContent: gm.title }), make('p', { textContent: gm.how }), ...groups.map(([, el]) => el), best, go('시작하기', start));
  }
  function showResult(res, record, opts) {
    $('#pause').disabled = true; const kids = [make('h2', { textContent: res.title })];
    if (res.score !== undefined) kids.push(make('p', { className: 'big', textContent: res.score.toLocaleString() + unit(game) }));
    if (record) kids.push(make('p', { className: 'record', textContent: '새 최고 기록!' })); else if (bestText(game, opts)) kids.push(make('p', { className: 'best', textContent: bestText(game, opts) }));
    if (res.text) kids.push(make('p', { textContent: res.text }));
    const row = make('div', { className: 'row' }, back()); if (game.options) { const b = make('button', { type: 'button', className: 'chip', textContent: '설정 바꾸기' }); b.addEventListener('click', showStart); row.append(b); }
    openCover(...kids, go('한 판 더', start), row);
  }
  function pause() {
    if (!run || run.paused || run.ended) return;
    run.paused = true; swipe = null; run.pauseTimers(); release(); if (run.api && run.api.pause) run.api.pause();
    const again = make('button', { type: 'button', className: 'chip', textContent: '처음부터' }); again.addEventListener('click', start);
    openCover(make('h2', { textContent: '잠깐 멈춤' }), go('계속하기', resume), make('div', { className: 'row' }, again, back()));
  }
  function resume() { if (!run || !run.paused) return; run.paused = false; run.last = performance.now(); closeCover(); run.resumeTimers(); stage.focus({ preventScroll: true }); }

  /* ---------- 입력: 글쇠 자리(code)로 읽어 한글 상태에서도 된다 ---------- */
  const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'a', Enter: 'a', KeyF: 'b' };
  const live = () => run && run.api && !run.paused && !run.ended;
  function press(name, down, code) {
    if (!run || !run.api || !run.api.key) return;
    if (down) { if (!live() || run.held.has(code)) return; run.held.set(code, name); } else if (!run.held.delete(code)) return;
    /* 같은 뜻의 다른 글쇠가 아직 눌려 있으면 뗀 것으로 치지 않는다 (탁구는 글쇠별로 읽는다) */
    if (!down && game.id !== 'pong' && [...run.held.values()].includes(name)) return;
    run.api.key(name, down, code);
  }
  function release() { if (run) for (const [code, name] of [...run.held]) press(name, false, code); }
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !game) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (e.repeat) return; if (run && run.paused) resume(); else pause(); return; }
    const name = KEYS[e.code]; if (!name || !live()) return;
    const f = document.activeElement; if (name === 'a' && f && f !== document.body && f !== stage && !stage.contains(f)) return; // 버튼·링크의 원래 동작
    e.preventDefault(); if (!e.repeat) press(name, true, e.code); else if (game.cursor && Arcade.DIRS[name]) run.api.key(name, true, e.code);
  });
  window.addEventListener('keyup', (e) => { const name = KEYS[e.code]; if (name) press(name, false, e.code); });
  window.addEventListener('blur', () => { release(); pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  /* 화면 밀기 */
  stage.addEventListener('pointerdown', (e) => { if (game && game.swipe) swipe = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  window.addEventListener('pointermove', (e) => {
    if (!swipe || !live() || e.pointerId !== swipe.id) return;
    const dx = e.clientX - swipe.x; const dy = e.clientY - swipe.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
    const name = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    press(name, true, 'swipe'); press(name, false, 'swipe');
    if (game.swipe === 'once') swipe = null; else { swipe.x = e.clientX; swipe.y = e.clientY; }
  });
  for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, () => { swipe = null; });

  /* 터치 버튼 */
  const FACE = { up: ['▲', '위'], down: ['▼', '아래'], left: ['◀', '왼쪽'], right: ['▶', '오른쪽'], a: ['●', '쏘기'] };
  const PADS = { cross: ['left', 'up', 'down', 'right'], lr: ['left', 'right'], lra: ['left', 'right', 'a'], jump: ['a'], ship: ['left', 'right', 'up', 'a'], blocks: ['left', 'right', 'down', 'up', 'a'] };
  function drawPad() {
    pad.textContent = ''; pad.className = 'pad'; pad.hidden = !game.pad; if (!game.pad) return;
    for (const name of PADS[game.pad]) {
      let [face, label] = FACE[name]; if (game.pad === 'blocks' && name === 'up') [face, label] = ['↻', '돌리기']; if (game.pad === 'blocks' && name === 'a') [face, label] = ['⤓', '떨어뜨리기'];
      if (game.pad === 'jump') [face, label] = ['뛰기', '뛰기']; if (game.pad === 'ship' && name === 'up') label = '앞으로';
      const b = make('button', { type: 'button', textContent: face }); b.setAttribute('aria-label', label); b.tabIndex = -1;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ } press(name, true, 'pad-' + name); });
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => press(name, false, 'pad-' + name));
      pad.append(b);
    }
  }
  pad.addEventListener('contextmenu', (e) => e.preventDefault());

  /* ---------- 소리, 버튼, 크기 ---------- */
  function drawSound() { const on = store.get('sound', false); document.querySelectorAll('.sound').forEach((b) => { b.textContent = on ? '소리 켜짐' : '소리 꺼짐'; b.setAttribute('aria-pressed', on); }); }
  document.querySelectorAll('.sound').forEach((b) => b.addEventListener('click', () => { store.set('sound', !store.get('sound', false)); drawSound(); sfx('eat'); }));
  $('#pause').addEventListener('click', pause);
  document.querySelectorAll('.full').forEach((b) => {
    b.hidden = !document.fullscreenEnabled;
    b.addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); b.blur(); });
  });
  document.addEventListener('fullscreenchange', () => document.querySelectorAll('.full').forEach((b) => { b.textContent = document.fullscreenElement ? '작은 화면' : '전체 화면'; }));
  const refit = () => { if (run && run.fit) run.fit(); };
  if (window.ResizeObserver) new ResizeObserver(refit).observe(stage); else window.addEventListener('resize', refit);

  /* ---------- 주소 ---------- */
  function route() {
    let id = ''; try { id = decodeURIComponent(location.hash.replace(/^#\/?/, '')); } catch (e) { /* 잘못된 주소 */ }
    const next = games.find((gm) => gm.id === id) || null; stop();
    if (id && id !== 'home' && !next) { location.replace('#home'); return; }
    game = next; hub.hidden = !!game; play.hidden = !game; document.body.classList.toggle('playing', !!game);
    document.title = game ? `${game.title} · 레트로 오락실` : '레트로 오락실';
    if (!game) { closeCover(); drawHub(); return; }
    window.scrollTo(0, 0); $('#title').textContent = game.title; drawPad(); showStart();
  }
  window.addEventListener('hashchange', route); drawSound(); route();

  if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
