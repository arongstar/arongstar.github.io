(function () {
  'use strict';
  const { colors: C } = Arcade; const N = 15; const LINES = [[1, 0], [0, 1], [1, 1], [1, -1]];
  const get = (b, x, y) => (x < 0 || y < 0 || x >= N || y >= N ? -1 : b[y * N + x]);

  /* 방금 둔 돌로 다섯 이상 이어졌으면 그 칸들 */
  function winLine(b, i) {
    const x = i % N; const y = Math.floor(i / N); const who = b[i]; if (!who) return null;
    for (const [dx, dy] of LINES) {
      const cells = [i];
      for (const s of [1, -1]) for (let k = 1; get(b, x + dx * k * s, y + dy * k * s) === who; k++) cells.push((y + dy * k * s) * N + x + dx * k * s);
      if (cells.length >= 5) return cells;
    }
    return null;
  }
  /* 이 칸을 지나는 다섯 칸짜리 창마다, 상대 돌이 없으면 내 돌 수만큼 값을 준다 */
  const VALUE = [1, 12, 120, 1500, 100000];
  function worth(b, i, who) {
    const x = i % N; const y = Math.floor(i / N); let sum = 0;
    for (const [dx, dy] of LINES) for (let s = -4; s <= 0; s++) {
      let mine = 0;
      for (let k = s; k < s + 5; k++) { const v = k === 0 ? 0 : get(b, x + dx * k, y + dy * k); if (v === who) mine++; else if (v !== 0) { mine = -1; break; } }
      if (mine >= 0) sum += VALUE[mine];
    }
    return sum;
  }
  function think(b, who, level = 'normal', rng = Math.random) {
    let best = -1; let top = -1; const blur = level === 'easy' ? 0.9 : 0.05;
    if (!b.some(Boolean)) return Math.floor(N * N / 2);
    for (let i = 0; i < N * N; i++) {
      if (b[i]) continue;
      const v = (worth(b, i, who) * 1.15 + worth(b, i, 3 - who)) * (1 - rng() * blur);
      if (v > top) { top = v; best = i; }
    }
    return best;
  }
  Arcade.logic.gomoku = { N, winLine, worth, think };

  Arcade.register({
    id: 'gomoku', title: '오목', kind: 'board', players: 2, cursor: true, best: null,
    desc: '돌 다섯 개를 먼저 이어요', how: '가로, 세로, 대각선 어디든 다섯 개를 먼저 이으면 이겨요. 검은 돌이 먼저 두고, 금지된 수는 없어요.',
    options: [
      { key: 'mode', label: '누구랑', values: [['ai', '컴퓨터랑'], ['two', '둘이서']], initial: 'ai' },
      { key: 'level', label: '컴퓨터 실력', values: [['easy', '쉬움'], ['normal', '보통']], initial: 'easy', when: (o) => o.mode === 'ai' },
    ],
    mount(ctx) {
      const U = 34; const S = N * U; const { g, at, el } = ctx.canvas(S, S);
      const b = Array(N * N).fill(0); let turn = 1; let last = -1; let win = null; let end = false; let cur = -1; const two = ctx.opts.mode === 'two'; const past = [];
      const hud = () => ctx.info(two ? `${turn === 1 ? '검은' : '흰'} 돌 차례` : turn === 1 ? '내 차례 (검은 돌)' : '컴퓨터가 생각 중');
      const stone = (i, who, alpha = 1) => {
        const x = (i % N) * U + U / 2; const y = Math.floor(i / N) * U + U / 2; g.globalAlpha = alpha;
        g.fillStyle = who === 1 ? C.ink : C.chalk; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.5; g.stroke();
        g.fillStyle = who === 1 ? '#4d7467' : '#fff'; g.fillRect(x - 7, y - 8, 5, 5); g.globalAlpha = 1;
      };
      const draw = () => {
        g.fillStyle = '#e8b465'; g.fillRect(0, 0, S, S); g.fillStyle = '#80552a';
        for (let k = 0; k < N; k++) { g.fillRect(U / 2, k * U + U / 2 - 0.5, S - U, 1.4); g.fillRect(k * U + U / 2 - 0.5, U / 2, 1.4, S - U); }
        for (const [x, y] of [[3, 3], [11, 3], [7, 7], [3, 11], [11, 11]]) g.fillRect(x * U + U / 2 - 3, y * U + U / 2 - 3, 6, 6);
        b.forEach((v, i) => v && stone(i, v));
        const mark = (i, color) => { g.strokeStyle = color; g.lineWidth = 3; g.strokeRect((i % N) * U + 2, Math.floor(i / N) * U + 2, U - 4, U - 4); };
        if (cur >= 0 && !end) { if (!b[cur] && (two || turn === 1)) stone(cur, turn, 0.45); mark(cur, C.sky); }
        if (win) win.forEach((i) => mark(i, C.red)); else if (last >= 0) mark(last, C.red);
      };
      const put = (i) => {
        if (end || b[i]) return false;
        b[i] = turn; last = i; past.push(i); ctx.sfx('hit'); win = winLine(b, i);
        if (win || !b.includes(0)) {
          end = true; const who = turn;
          ctx.later(() => ctx.over({ win: !!win && (two || who === 1), title: !win ? '비겼어요' : two ? `${who === 1 ? '검은' : '흰'} 돌이 이겼어요!` : who === 1 ? '이겼어요!' : '컴퓨터가 이겼어요', text: `${past.length}수 만에 끝났어요` }), 1000);
        } else { turn = 3 - turn; hud(); if (!two && turn === 2) ctx.later(() => put(think(b, 2, ctx.opts.level)), 380); }
        draw(); return true;
      };
      const human = (i) => { if (two || turn === 1) put(i); };
      const cell = (e) => { const p = at(e); const x = Math.floor(p.x / U); const y = Math.floor(p.y / U); return get(b, x, y) < 0 ? -1 : y * N + x; };
      el.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { cur = cell(e); draw(); } });
      el.addEventListener('click', (e) => { const i = cell(e); if (i >= 0) human(i); });
      const undo = ctx.tool('한 수 무르기', () => {
        if (end || !past.length || (!two && turn === 2)) return;
        for (let k = two ? 1 : 2; k > 0 && past.length; k--) { b[past.pop()] = 0; if (two) turn = 3 - turn; }
        last = past.length ? past[past.length - 1] : -1; hud(); draw();
      });
      undo.title = '마지막에 둔 돌을 되돌려요';
      hud(); draw(); ctx.fontReady(draw);
      return {
        key(name, down) {
          if (!down) return;
          if (name === 'a' && cur >= 0) { human(cur); return; }
          const d = Arcade.DIRS[name]; if (!d) return;
          if (cur < 0) cur = Math.floor(N * N / 2); else if (get(b, cur % N + d[0], Math.floor(cur / N) + d[1]) >= 0) cur += d[0] + d[1] * N;
          draw();
        },
      };
    },
  });
})();
