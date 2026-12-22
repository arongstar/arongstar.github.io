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
  // 탐색 중 매번 좌표를 계산하지 않도록 다섯 칸씩 미리 묶는다.
  const windows = [];
  const sixes = [];
  for (const [dx, dy] of LINES) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (x + dx * 4 >= N || y + dy * 4 < 0 || y + dy * 4 >= N) continue;
      const line = Array.from({ length: 5 }, (_, k) => y * N + x + k * (dy * N + dx));
      windows.push(line);
      if (x + dx * 5 < N && y + dy * 5 >= 0 && y + dy * 5 < N) {
        sixes.push([...line, line[4] + dy * N + dx]);
      }
    }
  }

  function hardMove(board, who) {
    const b = board.slice();
    const attack = new Int32Array(b.length);
    const defend = new Int32Array(b.length);
    const mate = 10000000;
    let choice = -1;

    // 내가 둔 수, 상대의 응수, 내 다음 수까지 비교한다.
    function search(side, depth, alpha, beta) {
      attack.fill(0);
      defend.fill(0);
      let balance = 0;
      for (const line of windows) {
        let mine = 0; let theirs = 0;
        for (const i of line) {
          if (b[i] === side) mine++;
          else if (b[i]) theirs++;
        }
        if (mine && theirs) continue;
        const value = VALUE[mine + theirs];
        if (mine || theirs) balance += mine ? value : -value;
        for (const i of line) if (!b[i]) {
          if (!theirs) attack[i] += value;
          if (!mine) defend[i] += value;
        }
      }
      const moves = [];
      let block = -1; let threat = 0;
      for (let i = 0; i < b.length; i++) {
        if (b[i]) continue;
        if (attack[i] >= VALUE[4]) {
          if (depth === 3) choice = i;
          return mate + depth;
        }
        if (defend[i] >= VALUE[4]) block = i;
        if (attack[i] > threat) threat = attack[i];
        moves.push(i);
      }
      if (!moves.length) return 0;
      // 양끝이 빈 네 칸에 셋이 있으면 빈칸을 채워 양쪽 승리 자리를 만든다.
      const stops = new Set();
      if (block < 0) for (const line of sixes) {
        if (b[line[0]] || b[line[5]]) continue;
        let count = 0; let gap = -1;
        for (let k = 1; k <= 4; k++) {
          const stone = b[line[k]];
          if (!stone) gap = line[k];
          else count += stone === side ? 1 : -1;
        }
        if (gap < 0) continue;
        if (count === 3) {
          if (depth === 3) choice = gap;
          return mate + depth - 2;
        }
        if (count === -3) {
          stops.add(gap);
          stops.add(line[0]);
          stops.add(line[5]);
        }
      }
      if (!depth) return balance + threat * 2;
      // 두 개의 다섯 칸 구간에서 동시에 넷을 만들 수 있는 자리(열린 셋 등)를 우선한다.
      const rank = (i) => attack[i] * 1.1 + defend[i];
      moves.sort((a, b) => rank(b) - rank(a));
      const replies = stops.size ? moves.filter(i => stops.has(i) || attack[i] >= VALUE[3]) : moves;
      const candidates = block >= 0 ? [block] : replies.slice(0, 8);
      let best = -Infinity;
      for (const i of candidates) {
        b[i] = side;
        const score = -search(3 - side, depth - 1, -beta, -alpha);
        b[i] = 0;
        if (score > best) {
          best = score;
          if (depth === 3) choice = i;
        }
        if (best >= beta) break;
        if (best > alpha) alpha = best;
      }
      return best;
    }
    search(who, 3, -Infinity, Infinity);
    return choice;
  }

  function think(b, who, level = 'normal', rng = Math.random) {
    let best = -1; let top = -1; const blur = level === 'easy' ? 0.9 : 0.05;
    if (!b.some(Boolean)) return Math.floor(N * N / 2);
    // 가끔 한눈을 팔아 학생이 이길 틈을 준다. 쉬움이 아니면 다섯이 될 자리는, 어려움은 셋이 놓인 줄도 놓치지 않는다.
    const alarm = level === 'hard' ? VALUE[3] : VALUE[4];
    const urgent = () => b.some((v, i) => !v && (worth(b, i, who) >= alarm || worth(b, i, 3 - who) >= alarm));
    const slip = rng() < { easy: 0.27, normal: 0.13, hard: 0.45 }[level] && (level === 'easy' || !urgent());
    if (level === 'hard' && !slip) return hardMove(b, who);
    if (slip) {
      const near = b.flatMap((v, i) => {
        if (v) return [];
        const x = i % N; const y = Math.floor(i / N);
        return [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => get(b, x + dx, y + dy) > 0)) ? [i] : [];
      });
      if (near.length) return near[Math.floor(rng() * near.length)];
    }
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
    desc: '돌 다섯 개를 먼저 이어요', how: '가로, 세로, 대각선 어디든 다섯 개를 먼저 이으면 이겨요. 검은 돌이 먼저 두고, 금지된 수는 없어요. 손가락으로 자리를 짚어 보고 같은 자리를 한 번 더 누르면 돌을 놓아요.',
    options: [
      { key: 'mode', label: '누구랑', values: [['ai', '컴퓨터랑'], ['two', '둘이서']], initial: 'ai' },
      { key: 'level', label: '컴퓨터 실력', values: [['easy', '쉬움'], ['normal', '보통'], ['hard', '어려움']], initial: 'easy', when: (o) => o.mode === 'ai' },
    ],
    mount(ctx) {
      const U = 34; const S = N * U; const { g, at, el } = ctx.canvas(S, S);
      const fx = Arcade.fx();
      const b = Array(N * N).fill(0);
      const past = [];
      const drops = new Map();
      const two = ctx.opts.mode === 'two';
      let turn = 1; let cur = -1; let preview = -1;
      let end = false; let win = []; let elapsed = 0; let lit = 0;
      const ready = () => !end && (two || turn === 1) && !el.parentElement?.inert;
      const color = () => turn === 1 ? '검은' : '흰';
      function hud() {
        if (preview >= 0) ctx.info('한 번 더 누르면 놓아요');
        else ctx.info(two ? `${color()} 돌 차례` : turn === 1 ? '내 차례 (검은 돌)' : '컴퓨터가 생각 중');
      }

      const X = i => (i % N) * U + U / 2;
      const Y = i => Math.floor(i / N) * U + U / 2;
      function rect(x, y, w, h, fill) {
        g.fillStyle = fill;
        g.fillRect(x, y, w, h);
      }
      function board() {
        rect(0, 0, S, S, C.ink);
        rect(2, 2, S - 4, S - 4, '#925329');
        rect(2, 2, S - 7, S - 7, '#ffdc91');
        rect(5, 5, S - 10, S - 10, '#efb96a');
        // 나뭇결은 매번 같은 자리에 짧게 끊어 그린다.
        for (let k = 0; k < 135; k++) {
          const x = 8 + (k * 137) % (S - 65);
          const y = 8 + (k * 43) % (S - 16);
          rect(x, y, 10 + k % 41, 2, k % 3 ? '#e8ae60' : '#f8c77c');
        }
        for (let k = 0; k < N; k++) {
          rect(16, X(k) - 1, S - 32, 2, '#915628');
          rect(X(k) - 1, 16, 2, S - 32, '#915628');
        }
        for (const i of [3 * N + 3, 3 * N + 11, 7 * N + 7, 11 * N + 3, 11 * N + 11]) {
          rect(X(i) - 4, Y(i) - 4, 8, 8, '#62391e');
        }
      }
      // 계단 모양 윤곽을 겹쳐 돌의 두께와 윗면을 표현한다.
      function disc(x, y, r, fill) {
        rect(x - r, y - r + 8, r * 2, r * 2 - 16, fill);
        rect(x - r + 2, y - r + 4, r * 2 - 4, r * 2 - 8, fill);
        rect(x - r + 4, y - r + 2, r * 2 - 8, r * 2 - 4, fill);
        rect(x - r + 8, y - r, r * 2 - 16, r * 2, fill);
      }
      function stone(i, who, ghost = false) {
        const x = X(i); const floor = Y(i);
        const age = drops.get(i) ?? 1;
        const lift = age < 0.1 ? 13 * (1 - (age / 0.1) ** 2)
          : age < 0.18 ? 3 * Math.sin((age - 0.1) * Math.PI / 0.08) : 0;
        const y = floor - Math.round(lift);
        const dark = who === 1;
        if (!ghost) disc(x + 1, floor + 2, 14, '#aa6936');
        g.globalAlpha = ghost ? 0.56 : 1;
        disc(x, y, 15, '#091510');
        disc(x, y, 13, dark ? C.ink : '#a7b9a9');
        disc(x - 1, y - 2, 11, dark ? '#30463f' : C.chalk);
        rect(x - 8, y - 7, 4, 4, dark ? '#739085' : '#fff');
        rect(x - 6, y - 9, 7, 3, dark ? '#94ada3' : '#fff');
        g.globalAlpha = 1;
      }
      function brackets(i, fill) {
        for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
          const x = X(i) + dx * 15; const y = Y(i) + dy * 15;
          rect(x - 2 - (dx > 0 ? 7 : 0), y - 2, 11, 4, fill);
          rect(x - 2, y - 2 - (dy > 0 ? 7 : 0), 4, 11, fill);
        }
      }
      function draw() {
        board();
        for (const i of past) stone(i, b[i]);
        const last = past[past.length - 1];
        if (!end && last !== undefined && !drops.has(last)) {
          rect(X(last) - 4, Y(last) - 4, 8, 8, C.ink);
          rect(X(last) - 3, Y(last) - 3, 6, 6, C.red);
        }
        if (ready() && cur >= 0) {
          if (!b[cur]) stone(cur, turn, true);
          brackets(cur, C.sky);
        }
        for (let k = 0; k < lit; k++) {
          const i = win[k];
          const glow = Math.max(0, 1 - (elapsed - 0.18 - k * 0.13) / 0.32);
          g.globalAlpha = glow * 0.85;
          disc(X(i), Y(i), 14, C.chalk);
          g.globalAlpha = 1;
          brackets(i, C.yellow);
          rect(X(i) - 4, Y(i) - 4, 8, 8, C.red);
        }
        fx.draw(g);
      }

      function put(i) {
        if (end || b[i] !== 0) return;
        preview = -1;
        b[i] = turn;
        past.push(i);
        drops.set(i, 0);
        const line = winLine(b, i);
        if (line || past.length === b.length) {
          end = true;
          if (line) {
            line.sort((a, b) => a - b);
            const start = Math.min(line.indexOf(i), line.length - 5);
            win = line.slice(start, start + 5);
          }
          const title = !line ? '비겼어요' : two ? `${color()} 돌이 이겼어요!`
            : turn === 1 ? '이겼어요!' : '컴퓨터가 이겼어요';
          ctx.info(title);
          ctx.later(() => ctx.over({ win: !!line && (two || turn === 1), title,
            text: `${past.length}수 만에 끝났어요` }), 1350);
        } else {
          turn = 3 - turn;
          hud();
          if (!two && turn === 2) ctx.later(() => put(think(b, 2, ctx.opts.level)), 380);
        }
        draw();
      }
      ctx.loop(dt => {
        if (!drops.size && !win.length && !fx.busy()) return;
        fx.step(dt);
        for (const [i, age] of drops) {
          if (age < 0.1 && age + dt >= 0.1) ctx.sfx('drop');
          if (age + dt >= 0.18) drops.delete(i);
          else drops.set(i, age + dt);
        }
        if (win.length) {
          elapsed += dt;
          while (lit < win.length && elapsed >= 0.18 + lit * 0.13) {
            const i = win[lit++];
            fx.burst(X(i), Y(i), [C.yellow, C.chalk], 7, 82);
          }
        }
        draw();
      });

      function cell(e) {
        const p = at(e);
        const x = Math.floor(p.x / U); const y = Math.floor(p.y / U);
        return get(b, x, y) < 0 ? -1 : y * N + x;
      }
      function cancelPreview() {
        if (preview < 0) return;
        preview = -1;
        hud();
      }
      el.addEventListener('pointermove', e => {
        if (!ready() || e.pointerType !== 'mouse') return;
        cancelPreview();
        if (cur !== cell(e)) { cur = cell(e); draw(); }
      });
      el.addEventListener('pointerleave', e => {
        if (e.pointerType === 'mouse' && preview < 0) { cur = -1; draw(); }
      });
      // 일부 휴대폰에서는 click에 pointerType이 없으므로 누를 때 종류를 기억한다.
      let touch = false;
      el.addEventListener('pointerdown', e => { touch = e.pointerType === 'touch'; });
      el.addEventListener('click', e => {
        const finger = e.pointerType === 'touch' || touch;
        touch = false;
        if (!ready()) return;
        const i = cell(e);
        if (i < 0) return;
        cur = i;
        if (finger && preview !== i && !b[i]) {
          preview = i;
          hud();
          draw();
          return;
        }
        cancelPreview();
        if (b[i]) { draw(); return; }
        if (finger) cur = -1;
        put(i);
      });
      const undo = ctx.tool('한 수 무르기', () => {
        if (!ready() || !past.length) return;
        for (let k = two ? 1 : 2; k > 0 && past.length; k--) {
          const i = past.pop();
          drops.delete(i);
          b[i] = 0;
          turn = 3 - turn;
        }
        preview = cur = -1;
        hud();
        draw();
      });
      undo.title = '마지막에 둔 돌을 되돌려요';
      hud(); draw();
      return {
        key(name, down) {
          if (!down || !ready()) return;
          if (name === 'a' && cur >= 0) { put(cur); return; }
          const d = Arcade.DIRS[name];
          if (!d) return;
          cancelPreview();
          if (cur < 0) cur = Math.floor(N * N / 2);
          else if (get(b, cur % N + d[0], Math.floor(cur / N) + d[1]) >= 0) cur += d[0] + d[1] * N;
          draw();
        },
      };
    },
  });
})();
