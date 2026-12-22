(function () {
  'use strict';
  const { colors: C } = Arcade;
  const W = 7; const H = 6;
  const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
  const inside = (x, y) => x >= 0 && x < W && y >= 0 && y < H;

  function landing(b, x) {
    if (!Number.isInteger(x) || x < 0 || x >= W || b[x]) return -1;
    let i = x;
    while (i + W < W * H && !b[i + W]) i += W;
    return i;
  }
  function drop(b, x, who) {
    const i = landing(b, x);
    if (i >= 0) b[i] = who;
    return i;
  }
  function winLine(b, i) {
    if (!b[i]) return null;
    const x = i % W; const y = Math.floor(i / W);
    for (const [dx, dy] of dirs) {
      const cells = [i];
      for (const s of [-1, 1]) {
        let a = x + dx * s; let d = y + dy * s;
        while (inside(a, d) && b[d * W + a] === b[i]) {
          if (s < 0) cells.unshift(d * W + a); else cells.push(d * W + a);
          a += dx * s; d += dy * s;
        }
      }
      if (cells.length >= 4) return cells;
    }
    return null;
  }

  // 네 칸짜리 줄을 미리 모아 두고 한쪽 돌만 있는 줄에 점수를 준다.
  const groups = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    for (const [dx, dy] of dirs) {
      if (inside(x + dx * 3, y + dy * 3)) {
        groups.push([0, 1, 2, 3].map((k) => y * W + x + k * (dy * W + dx)));
      }
    }
  }
  const weights = [0, 1, 9, 55];
  function evaluate(b, who) {
    let total = 0;
    for (const group of groups) {
      let mine = 0; let theirs = 0;
      for (const i of group) {
        if (b[i] === who) mine++; else if (b[i]) theirs++;
      }
      if (!theirs) total += weights[mine];
      if (!mine) total -= weights[theirs];
    }
    return total;
  }

  const order = [3, 2, 4, 1, 5, 0, 6];
  function search(b, who, depth, alpha, beta) {
    if (!depth) return evaluate(b, who);
    let best = -Infinity;
    for (const x of order) {
      const i = drop(b, x, who);
      if (i < 0) continue;
      const score = winLine(b, i) ? 10000 + depth : -search(b, 3 - who, depth - 1, -beta, -alpha);
      b[i] = 0;
      best = Math.max(best, score);
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return best === -Infinity ? 0 : best;
  }
  function think(b, who, level = 'normal', rng = Math.random) {
    const moves = order.filter((x) => !b[x]);
    if (!moves.length) return -1;
    const board = b.slice();
    for (const side of [who, 3 - who]) {
      if (side !== who && level === 'easy' && rng() < 0.6) break;
      for (const x of moves) {
        const i = drop(board, x, side);
        const win = winLine(board, i);
        board[i] = 0;
        if (win) return x;
      }
    }
    // 학생이 이길 틈이 생기도록 쉬움은 늘, 보통은 가끔 아무 데나 두고, 어려움은 가끔 얕게 본다.
    if (level === 'easy' || (level === 'normal' && rng() < 0.12)) return moves[Math.floor(rng() * moves.length)];
    const deep = level === 'hard' && rng() < 0.7;
    let best = -Infinity; let choice = -1;
    for (const x of moves) {
      const i = drop(board, x, who);
      const score = deep ? -search(board, 3 - who, 4, -Infinity, -best) : evaluate(board, who) + rng() * 8;
      board[i] = 0;
      if (score > best) { best = score; choice = x; }
    }
    return choice;
  }
  Arcade.logic.connect4 = { W, H, drop, winLine, think };

  Arcade.register({
    id: 'connect4', title: '사목', kind: 'board', players: 2, cursor: true, best: null,
    desc: '돌을 떨어뜨려 넷을 이어요',
    how: '원하는 세로줄을 누르면 돌이 아래로 떨어져요. 빨간 돌부터 번갈아 놓고 가로, 세로, 대각선으로 네 개를 먼저 이으면 이겨요. 좌우 방향키로 고르고 스페이스로 놓아도 돼요.',
    options: [
      { key: 'mode', label: '누구랑', values: [['ai', '컴퓨터랑'], ['two', '둘이서']], initial: 'ai' },
      { key: 'level', label: '컴퓨터 실력', values: [['easy', '쉬움'], ['normal', '보통'], ['hard', '어려움']], initial: 'normal', when: (o) => o.mode === 'ai' },
    ],
    mount(ctx) {
      const U = 80; const S = 576;
      const { g, at, el } = ctx.canvas(S, S);
      const two = ctx.opts.mode === 'two';
      const b = Array(W * H).fill(0); const past = [];
      const names = ['', '빨간 돌', '노란 돌'];
      let turn = 1; let cur = 3; let fall = null; let end = false; let win = null;
      const ready = () => !end && !fall && (two || turn === 1);
      const hud = () => ctx.info(two ? names[turn] + ' 차례' : turn === 1 ? '내 차례 (빨간 돌)' : '컴퓨터가 생각 중');
      const cx = (x) => 48 + x * U;
      const cy = (i) => 124 + Math.floor(i / W) * U;
      const rect = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };

      function disc(color, x, y, r) {
        rect(color, x - r, y - r + 12, r * 2, r * 2 - 24);
        rect(color, x - r + 6, y - r + 6, r * 2 - 12, r * 2 - 12);
        rect(color, x - r + 12, y - r, r * 2 - 24, r * 2);
      }
      function stone(x, y, who) {
        disc(C.ink, x, y, 31);
        disc(who === 1 ? C.red : C.yellow, x, y - 2, 27);
        rect(C.chalk, x - 14, y - 22, 14, 5);
        rect(C.chalk, x - 19, y - 17, 5, 6);
        // 중앙 무늬로도 두 돌을 구별한다.
        if (who === 1) {
          rect(C.ink, x - 10, y - 5, 20, 8);
          rect(C.ink, x - 4, y - 11, 8, 20);
        } else {
          rect(C.ink, x - 10, y - 11, 20, 20);
          rect(C.yellow, x - 5, y - 6, 10, 10);
        }
      }

      function draw() {
        rect(C.ink, 0, 0, S, S);
        rect(C.sky, 4, 80, S - 8, 484);
        rect(C.chalk, 4, 80, S - 8, 5);
        rect(C.line, 4, 564, S - 8, 8);
        g.font = '28px Galmuri11, sans-serif'; g.textAlign = 'center';
        const target = ready() && cur >= 0 ? landing(b, cur) : -1;
        for (let x = 0; x < W; x++) {
          const center = cx(x);
          if (ready() && x === cur) {
            rect(C.chalk, center - 38, 80, 76, 484);
            if (target >= 0) stone(center, 38, turn);
            else { g.fillStyle = C.red; g.fillText('×', center, 50); }
          } else {
            g.fillStyle = b[x] ? C.line : C.chalk;
            g.fillText(String(x + 1), center, 50);
          }
        }
        b.forEach((v, i) => {
          const x = cx(i % W); const y = cy(i);
          if (win && win.includes(i)) rect(C.mint, x - 40, y - 40, 80, 80);
          disc(C.line, x, y + 2, 34);
          disc(C.ink, x, y - 1, 33);
          if (v && i !== fall?.i) {
            stone(x, y, v);
            if (i === past[past.length - 1]) {
              rect(C.ink, x - 17, y + 13, 34, 10);
              rect(C.chalk, x - 14, y + 15, 28, 6);
            }
          } else if (i === target) {
            stone(x, y, turn);
            g.globalAlpha = 0.55; rect(C.ink, x - 27, y - 29, 54, 54); g.globalAlpha = 1;
          }
          if (win && win.includes(i)) {
            for (const s of [-1, 1]) for (const t of [-1, 1]) {
              rect(C.ink, x + s * 30 - 5, y + t * 30 - 5, 10, 10);
            }
          }
        });
        if (fall) {
          const t = fall.time / fall.duration;
          const y = t < 0.8 ? 38 + (cy(fall.i) - 38) * (t / 0.8) ** 2 : cy(fall.i) - 7 * Math.sin((t - 0.8) * Math.PI * 5);
          stone(cx(fall.i % W), Math.round(y), turn);
        }
      }

      function put(x) {
        const i = drop(b, x, turn);
        if (i < 0) return;
        past.push(i);
        fall = { i, time: 0, duration: 0.16 * Math.sqrt(1 + Math.floor(i / W)) };
        draw();
      }
      function settle(i) {
        fall = null; ctx.sfx('hit');
        win = winLine(b, i);
        if (win || past.length === W * H) {
          end = true;
          const title = !win ? '비겼어요' : two ? names[turn] + '이 이겼어요!' : turn === 1 ? '이겼어요!' : '컴퓨터가 이겼어요';
          ctx.info(title);
          ctx.later(() => ctx.over({ title, win: !!win && (two || turn === 1), text: past.length + '수 만에 끝났어요' }), 1200);
        } else {
          turn = 3 - turn; hud();
          if (!two && turn === 2) ctx.later(() => put(think(b, turn, ctx.opts.level)), 400);
        }
      }
      ctx.loop((dt) => {
        if (!fall) return;
        fall.time += dt;
        if (fall.time >= fall.duration) settle(fall.i);
        draw();
      });
      function column(e) {
        const { x, y } = at(e);
        if (x < 0 || x >= S || y < 0 || y >= S) return -1;
        return Math.min(W - 1, Math.max(0, Math.floor((x - 8) / U)));
      }
      el.addEventListener('pointermove', (e) => {
        if (ready() && e.pointerType === 'mouse') { cur = column(e); draw(); }
      });
      el.addEventListener('pointerleave', () => { cur = -1; draw(); });
      el.addEventListener('click', (e) => {
        if (!ready()) return;
        cur = column(e); put(cur);
      });
      function undo() {
        if (!ready() || !past.length) return;
        if (!two) b[past.pop()] = 0;
        const i = past.pop(); b[i] = 0; cur = i % W;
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
          if (cur < 0) cur = 3;
          if (name === 'a' || name === 'down') put(cur);
          if (name === 'left' || name === 'right') cur = Math.max(0, Math.min(W - 1, cur + Arcade.DIRS[name][0]));
          draw();
        },
      };
    },
  });
})();
