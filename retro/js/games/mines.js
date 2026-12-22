(function () {
  'use strict';
  const SIZES = { easy: [9, 9, 10], normal: [12, 12, 24], hard: [16, 16, 44] };

  /* 규칙 */
  function create(w, h, count, rng = Math.random) {
    const s = { w, h, count, mines: null, open: Array(w * h).fill(false), flag: Array(w * h).fill(false), state: 'play' };
    s.around = (i) => {
      const x = i % w; const y = Math.floor(i / w); const out = [];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((dx || dy) && x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) out.push((y + dy) * w + x + dx);
      }
      return out;
    };
    s.near = (i) => s.around(i).filter((j) => s.mines.has(j)).length;
    const check = () => { if (s.open.filter(Boolean).length === w * h - count) s.state = 'win'; };
    const dig = (first) => {
      const stack = [first];
      while (stack.length) {
        const i = stack.pop(); if (s.open[i] || s.flag[i]) continue;
        s.open[i] = true;
        if (s.mines.has(i)) { s.state = 'lose'; s.boom = i; return; }
        if (!s.near(i)) stack.push(...s.around(i));
      }
    };
    s.reveal = (i) => {
      if (s.state !== 'play' || s.flag[i]) return;
      if (!s.mines) { // 첫 칸과 그 주변을 비워 두고 지뢰를 묻는다
        const safe = new Set([i, ...s.around(i)]);
        s.mines = new Set(Arcade.shuffle([...Array(w * h).keys()].filter((j) => !safe.has(j)), rng).slice(0, count));
      }
      if (s.open[i]) { // 숫자만큼 깃발이 꽂혔으면 나머지를 한 번에 연다
        if (s.near(i) && s.around(i).filter((j) => s.flag[j]).length === s.near(i)) for (const j of s.around(i)) if (s.state === 'play') dig(j);
      } else dig(i);
      if (s.state === 'play') check();
    };
    s.toggleFlag = (i) => { if (s.state === 'play' && !s.open[i]) s.flag[i] = !s.flag[i]; };
    s.left = () => count - s.flag.filter(Boolean).length;
    return s;
  }
  Arcade.logic.mines = { create, SIZES };

  Arcade.register({
    id: 'mines', title: '지뢰 찾기', kind: 'puzzle', players: 1, cursor: true, best: 'min', unit: '초',
    desc: '숫자를 보고 지뢰를 피해요', how: '숫자는 주변 8칸에 있는 지뢰 수예요. 깃발은 오른쪽 클릭, 길게 누르기, F 키 또는 깃발 버튼으로 꽂아요.',
    options: [{ key: 'size', label: '크기', values: [['easy', '9×9'], ['normal', '12×12'], ['hard', '16×16']], initial: 'easy' }],
    mount(ctx) {
      const [w, h, count] = SIZES[ctx.opts.size]; const s = create(w, h, count);
      const root = ctx.panel(w / h, 'mines'); let time = 0; let flagMode = false; let hold = null; let held = false; let ended = false;
      root.style.setProperty('--cols', w);
      const cells = Array.from({ length: w * h }, (_, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; root.append(b); return b; });
      const tool = ctx.tool('⚑ 깃발 모드', () => { flagMode = !flagMode; tool.setAttribute('aria-pressed', flagMode); });
      tool.setAttribute('aria-pressed', 'false');
      const hud = () => ctx.info(`남은 지뢰 ${s.left()} · ${Math.floor(time)}초`);
      const paint = () => cells.forEach((b, i) => {
        const show = s.open[i] || (s.state === 'lose' && s.mines.has(i)); const mine = show && s.mines.has(i); const n = show && !mine ? s.near(i) : 0;
        b.className = [show ? 'open' : '', mine ? 'mine' : '', s.boom === i ? 'boom' : '', n ? 'n' + n : ''].join(' ').trim();
        b.textContent = mine ? '✹' : n || (!show && s.flag[i] ? '⚑' : '');
        b.setAttribute('aria-label', `${Math.floor(i / w) + 1}줄 ${i % w + 1}칸 ${mine ? '지뢰' : show ? (n || '빈칸') : s.flag[i] ? '깃발' : '닫힘'}`);
      });
      const act = (i, flag) => {
        if (ended) return;
        if (flag) { if (s.open[i]) return; s.toggleFlag(i); } else s.reveal(i);
        ctx.sfx('tick'); paint(); hud();
        if (s.state === 'play') return;
        ended = true; const win = s.state === 'win'; const secs = Math.max(1, Math.floor(time + 0.001)); if (!win) ctx.sfx('boom');
        ctx.later(() => ctx.over({ win, title: win ? '지뢰를 모두 피했어요!' : '지뢰를 밟았어요', score: win ? secs : undefined, text: win ? '' : '다시 도전해 봐요' }), win ? 300 : 1100);
      };
      const idx = (e) => { const b = e.target.closest('button'); return b ? +b.dataset.i : -1; };
      const drop = () => { clearTimeout(hold); hold = null; };
      root.addEventListener('pointerdown', (e) => {
        held = false; const i = idx(e); if (i < 0 || e.pointerType === 'mouse') return;
        drop(); hold = setTimeout(() => { held = true; if (!s.open[i]) act(i, true); }, 380);
      });
      for (const type of ['pointerup', 'pointercancel', 'pointerleave']) root.addEventListener(type, drop);
      root.addEventListener('click', (e) => { const i = idx(e); if (i >= 0 && !held) act(i, flagMode); held = false; });
      root.addEventListener('contextmenu', (e) => { e.preventDefault(); const i = idx(e); if (i >= 0 && !held && !hold) act(i, true); });
      paint(); hud();
      let shown = -1;
      ctx.loop((dt, real) => { if (s.mines && !ended) time += real; if (Math.floor(time) !== shown) { shown = Math.floor(time); hud(); } });
      return {
        key(name, down) {
          if (!down) return;
          const i = Arcade.moveFocus(cells, w, name);
          if (i >= 0 && (name === 'a' || name === 'b')) act(i, name === 'b' || flagMode);
        },
        pause: drop, destroy: drop,
      };
    },
  });
})();
