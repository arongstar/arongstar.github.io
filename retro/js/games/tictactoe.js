(function () {
  'use strict';
  const { colors: C } = Arcade;
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];
  function line(b) {
    for (const [i, j, k] of lines) {
      if (b[i] && b[i] === b[j] && b[j] === b[k]) return [i, j, k];
    }
    return null;
  }

  // 상대가 최선으로 받아쳤을 때의 점수. 빨리 이길수록 높은 점수를 준다.
  const scores = new Map();
  function value(b, who, left) {
    if (line(b)) return -1 - left;
    if (!left) return 0;
    const key = who + b.join('');
    if (scores.has(key)) return scores.get(key);
    let best = -10;
    for (let i = 0; i < 9; i++) {
      if (b[i]) continue;
      b[i] = who;
      best = Math.max(best, -value(b, 3 - who, left - 1));
      b[i] = 0;
    }
    scores.set(key, best);
    return best;
  }

  function think(b, who, level = 'easy', rng = Math.random) {
    const free = [4, 0, 2, 6, 8, 1, 3, 5, 7].filter((i) => !b[i]);
    if (!free.length || line(b)) return -1;
    if (rng() < ({ easy: 0.65, normal: 0.3 }[level] || 0)) return free[Math.floor(rng() * free.length)];
    const board = b.slice();
    let top = -10; let moves = [];
    for (const i of free) {
      board[i] = who;
      const score = -value(board, 3 - who, free.length - 1);
      board[i] = 0;
      if (score > top) { top = score; moves = []; }
      if (score === top) moves.push(i);
    }
    return moves[Math.floor(rng() * moves.length)];
  }
  Arcade.logic.tictactoe = { line, think };

  Arcade.register({
    id: 'tictactoe', title: '틱택토', kind: 'board', players: 2, best: null, cursor: true,
    desc: '가위표와 동그라미 한판',
    how: '가위표부터 빈칸을 번갈아 눌러요. 가로, 세로, 대각선으로 세 칸을 먼저 이으면 이겨요. 방향키로 고르고 스페이스로 놓아도 돼요.',
    options: [
      { key: 'mode', label: '누구랑', values: [['ai', '컴퓨터랑'], ['two', '둘이서']], initial: 'ai' },
      { key: 'level', label: '컴퓨터 실력', values: [['easy', '쉬움'], ['normal', '보통'], ['hard', '어려움']], initial: 'easy', when: (o) => o.mode === 'ai' },
    ],
    mount(ctx) {
      const U = 160; const S = 3 * U;
      const { g, at, el } = ctx.canvas(S, S);
      const two = ctx.opts.mode === 'two';
      const b = Array(9).fill(0); const past = [];
      const names = ['', '가위표', '동그라미'];
      let turn = 1; let cur = 4; let pop = 1; let win = null; let end = false;
      const ready = () => !end && pop === 1 && (two || turn === 1);
      const hud = () => ctx.info(two ? names[turn] + ' 차례' : turn === 1 ? '내 차례 (가위표)' : '컴퓨터가 생각 중');
      const rect = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };

      function piece(x, y, who, size) {
        // 네모 조각을 겹쳐 굵은 가위표와 계단 모양 고리를 그린다.
        const unit = size / 10;
        const block = (color, a, b, w, h) => rect(color, x + a * unit, y + b * unit, w * unit, h * unit);
        for (const shadow of [true, false]) {
          const color = shadow ? C.ink : who === 1 ? C.red : C.sky;
          const dy = shadow ? 0.6 : 0;
          if (who === 1) {
            for (let k = 0; k <= 8; k++) {
              block(color, k - 5, k - 5 + dy, 2, 2);
              block(color, 3 - k, k - 5 + dy, 2, 2);
            }
          } else {
            for (const s of [-1, 1]) {
              block(color, -3, s * 3.75 - 1.25 + dy, 6, 2.5);
              block(color, s * 3.75 - 1.25, -3 + dy, 2.5, 6);
              for (const t of [-1, 1]) block(color, s * 3 - 1, t * 3 - 1 + dy, 2, 2);
            }
          }
        }
        block(C.chalk, who === 1 ? -4.5 : -2.5, -4.5, 1.5, 0.8);
      }

      function draw() {
        rect(C.ink, 0, 0, S, S);
        const last = past[past.length - 1];
        b.forEach((v, i) => {
          const x = (i % 3) * U; const y = Math.floor(i / 3) * U;
          const selected = ready() && i === cur;
          const lit = win && win.includes(i);
          rect(lit ? C.yellow : C.deep, x + 4, y + 4, 152, 152);
          rect(lit ? C.ink : selected ? C.line : C.board, x + 10, y + 10, 140, 136);
          rect(lit ? C.chalk : C.line, x + 10, y + 6, 140, 4);
          if (v) {
            const t = i === last ? pop : 1;
            piece(x + 80, y + 76, v, Math.round(100 * (1 - 0.65 * (1 - t) ** 3 + 0.1 * Math.sin(Math.PI * t))));
          } else if (selected) {
            g.globalAlpha = 0.36;
            piece(x + 80, y + 76, turn, 90);
            g.globalAlpha = 1;
          } else rect(C.deep, x + 76, y + 74, 8, 8);
          if (selected) {
            for (const a of [0, 1]) for (const d of [0, 1]) {
              rect(C.chalk, x + (a ? 122 : 10), y + (d ? 140 : 10), 28, 6);
              rect(C.chalk, x + (a ? 144 : 10), y + (d ? 118 : 10), 6, 28);
            }
          }
          if (i === last) rect(C.yellow, x + 62, y + 136, 36, 6);
        });
      }

      function put(i) {
        if (i < 0 || i >= 9 || b[i]) return;
        b[i] = turn; past.push(i); pop = 0;
        ctx.sfx('hit'); draw();
      }
      function settle() {
        win = line(b);
        if (win || past.length === 9) {
          end = true;
          const title = !win ? '비겼어요' : two ? names[turn] + '가 이겼어요!' : turn === 1 ? '이겼어요!' : '컴퓨터가 이겼어요';
          ctx.info(title);
          ctx.later(() => ctx.over({ title, win: !!win && (two || turn === 1), text: past.length + '수 만에 끝났어요' }), 1100);
        } else {
          turn = 3 - turn; hud();
          if (!two && turn === 2) ctx.later(() => put(think(b, turn, ctx.opts.level)), 400);
        }
      }
      ctx.loop((dt) => {
        if (pop === 1) return;
        pop = Math.min(1, pop + dt / 0.16);
        if (pop === 1) settle();
        draw();
      });

      function cell(e) {
        const { x, y } = at(e);
        return x >= 0 && x < S && y >= 0 && y < S ? Math.floor(y / U) * 3 + Math.floor(x / U) : -1;
      }
      el.addEventListener('pointermove', (e) => {
        if (ready() && e.pointerType === 'mouse') { cur = cell(e); draw(); }
      });
      el.addEventListener('pointerleave', () => { cur = -1; draw(); });
      el.addEventListener('click', (e) => {
        if (!ready()) return;
        cur = cell(e); put(cur);
      });
      function undo() {
        if (!ready() || !past.length) return;
        if (!two) b[past.pop()] = 0;
        cur = past.pop(); b[cur] = 0;
        if (two) turn = 3 - turn;
        hud(); draw();
        el.parentElement?.focus({ preventScroll: true });
      }
      ctx.tool('한 수 무르기 (F)', undo);
      hud(); draw(); ctx.fontReady(draw);
      return {
        key(name, down) {
          if (!down || !ready()) return;
          if (name === 'b') return undo();
          if (name === 'a') { if (cur < 0) cur = 4; put(cur); draw(); return; }
          const d = Arcade.DIRS[name]; if (!d) return;
          if (cur < 0) cur = 4;
          else {
            const x = cur % 3 + d[0]; const y = Math.floor(cur / 3) + d[1];
            if (x >= 0 && x < 3 && y >= 0 && y < 3) cur = y * 3 + x;
          }
          draw();
        },
      };
    },
  });
})();
