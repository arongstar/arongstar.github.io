(function () {
  'use strict';
  const { colors: C } = Arcade;
  const col = (i) => i % 8;
  const row = (i) => Math.floor(i / 8);
  const inside = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8;

  // 각 칸에서 판 끝까지 이어지는 여덟 방향을 미리 구한다.
  const rays = Array.from({ length: 64 }, (_, i) => {
    const lines = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const line = [];
      for (let x = col(i) + dx, y = row(i) + dy; inside(x, y); x += dx, y += dy) line.push(y * 8 + x);
      if (line.length >= 2) lines.push(line);
    }
    return lines;
  });
  function start() {
    const b = Array(64).fill(0);
    b[28] = b[35] = 1; b[27] = b[36] = 2;
    return b;
  }
  function flips(b, i, who) {
    const out = [];
    if (b[i] !== 0) return out;
    for (const line of rays[i]) {
      let k = 0;
      while (k < line.length && b[line[k]] === 3 - who) k++;
      if (k && b[line[k]] === who) for (let j = 0; j < k; j++) out.push(line[j]);
    }
    return out;
  }
  function moves(b, who) {
    const out = [];
    for (let i = 0; i < 64; i++) if (!b[i] && flips(b, i, who).length) out.push(i);
    return out;
  }
  function play(b, i, who) {
    const taken = flips(b, i, who);
    if (!taken.length) return null;
    const next = b.slice(); next[i] = who;
    for (const j of taken) next[j] = who;
    return next;
  }

  // 모서리를 지키고, 빈 모서리 바로 옆은 피한다.
  const corners = [0, 7, 56, 63];
  function value(b, who) {
    const mine = moves(b, who).length; const theirs = moves(b, 3 - who).length;
    let diff = 0; let score = 7 * (mine - theirs); let empty = 0;
    for (let i = 0; i < 64; i++) {
      if (!b[i]) { empty++; continue; }
      const sign = b[i] === who ? 1 : -1;
      diff += sign;
      if ([0, 7].includes(col(i)) || [0, 7].includes(row(i))) score += sign * 5;
    }
    if (!mine && !theirs) return Math.sign(diff) * 10000 + diff;
    for (const c of corners) {
      if (b[c]) { score += b[c] === who ? 150 : -150; continue; }
      const dx = col(c) ? -1 : 1; const dy = row(c) ? -8 : 8;
      for (const j of [c + dx, c + dy, c + dx + dy]) {
        if (b[j]) score += b[j] === who ? -32 : 32;
      }
    }
    return score + diff * (empty < 10 ? 6 : -1);
  }
  function think(b, who, level = 'normal', rng = Math.random) {
    const legal = moves(b, who);
    if (!legal.length) return -1;
    if (level === 'easy' || (level === 'normal' && rng() < 0.15)) return legal[Math.floor(rng() * legal.length)];
    const deep = level === 'hard' && rng() < 0.85; // 가끔 얕게 봐서 이길 틈을 준다
    let pick = -1; let best = -Infinity;
    for (const i of legal) {
      const next = play(b, i, who);
      let score = flips(b, i, who).length + (corners.includes(i) ? 64 : 0);
      if (deep) {
        const replies = moves(next, 3 - who);
        score = replies.length ? Infinity : value(next, who) + 20;
        for (const j of replies) {
          score = Math.min(score, value(play(next, j, 3 - who), who));
          if (score + 1 < best) break;
        }
      }
      score += rng();
      if (score > best) { best = score; pick = i; }
    }
    return pick;
  }
  Arcade.logic.reversi = { start, flips, moves, play, think };

  Arcade.register({
    id: 'reversi', title: '리버시', kind: 'board', players: 2, best: null, cursor: true,
    desc: '사이에 낀 돌을 뒤집어요',
    how: '노란 점을 누르거나 방향키로 골라 스페이스를 눌러요. 내 돌 사이에 낀 상대 돌이 뒤집혀요. 둘 다 놓을 곳이 없으면 돌이 많은 쪽이 이겨요.',
    options: [
      { key: 'mode', label: '누구랑', values: [['ai', '컴퓨터랑'], ['two', '둘이서']], initial: 'ai' },
      { key: 'level', label: '컴퓨터 실력', values: [['easy', '쉬움'], ['normal', '보통'], ['hard', '어려움']], initial: 'normal', when: (o) => o.mode === 'ai' },
    ],
    mount(ctx) {
      const U = 64; const { g, el, at } = ctx.canvas(512, 512);
      const two = ctx.opts.mode === 'two'; const past = [];
      let b = start(); let turn = 1; let legal = moves(b, turn);
      let last = -1; let cur = -1; let anim = null; let ended = false; let winner = 0;
      const human = () => two || turn === 1;
      const ready = () => !ended && !anim && human();
      const counts = () => '검정 ' + b.filter((v) => v === 1).length + ' · 흰색 ' + b.filter((v) => v === 2).length;
      const color = (v) => v === 1 ? '검은 돌' : '흰 돌';
      function hud(pass = false) {
        const label = two ? color(turn) + ' 차례' : human() ? '내 차례 (검정)' : '컴퓨터 차례';
        ctx.info((pass ? color(3 - turn) + '은 쉴게요 · ' : counts() + ' · ') + label);
        undo.disabled = !ready() || !past.length;
      }
      function rect(c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }
      function stone(x, y, who, scale = 1) {
        g.save(); g.translate(x, y); g.scale(scale, 1);
        const face = who === 1 ? C.ink : C.chalk;
        const rim = C.sky; // 어두운 판에서도 검은 돌이 보이게
        function disk(c, offset) {
          rect(c, -12, offset - 24, 24, 48); rect(c, -19, offset - 20, 38, 40);
          rect(c, -23, offset - 15, 46, 30); rect(c, -26, offset - 9, 52, 18);
        }
        disk(C.ink, 4); disk(rim, 1); disk(face, -3);
        const shine = who === 1 ? C.line : C.sky;
        rect(shine, -16, -15, 6, 9); rect(shine, -10, -19, 10, 5);
        g.restore();
      }
      function draw() {
        rect(C.ink, 0, 0, 512, 512);
        const preview = ready() ? flips(b, cur, turn) : [];
        b.forEach((v, i) => {
          const x = col(i) * U + 32; const y = row(i) * U + 32;
          const focus = ready() && cur === i;
          rect(focus ? C.sky : (col(i) + row(i)) % 2 ? C.board : C.line, x - 30, y - 30, 60, 60);
          if (focus) rect(C.deep, x - 25, y - 25, 50, 50);
          if (ready() && legal.includes(i)) {
            if (focus) { g.globalAlpha = 0.65; stone(x, y, turn); g.globalAlpha = 1; }
            rect(C.ink, x - 9, y - 9, 18, 18); rect(C.yellow, x - 6, y - 6, 12, 12);
          }
          if (!v) return;
          const delay = anim?.delays.get(i);
          if (delay !== undefined) {
            const p = Math.max(0, Math.min(1, (anim.time - delay) / 0.22));
            stone(x, y, p < 0.5 ? 3 - v : v, Math.max(0.08, Math.abs(Math.cos(Math.PI * p))));
          } else {
            const lift = anim && i === last ? 16 * Math.max(0, 1 - anim.time / 0.1) ** 2 : 0;
            stone(x, y - lift, v);
          }
          if (preview.includes(i) || (ended && winner === v)) rect(C.yellow, x - 9, y + 12, 18, 5);
          if (i === last && (!anim || anim.time >= 0.1)) {
            rect(v === 1 ? C.chalk : C.ink, x - 8, y - 8, 16, 16);
            rect(C.red, x - 5, y - 5, 10, 10);
          }
        });
      }
      function put(i) {
        const next = play(b, i, turn);
        if (!next) return;
        if (human()) past.push({ b, turn, last });
        const delays = new Map();
        for (const j of flips(b, i, turn)) {
          const distance = Math.max(Math.abs(col(j) - col(i)), Math.abs(row(j) - row(i)));
          delays.set(j, 0.06 + 0.035 * distance);
        }
        anim = { time: 0, delays, duration: Math.max(...delays.values()) + 0.22 };
        b = next; last = i; cur = -1; undo.disabled = true; ctx.sfx('hit'); draw();
      }
      function advance() {
        turn = 3 - turn; legal = moves(b, turn);
        const pass = !legal.length;
        if (pass) { turn = 3 - turn; legal = moves(b, turn); }
        if (!legal.length) {
          ended = true;
          const diff = b.filter((v) => v === 1).length - b.filter((v) => v === 2).length;
          winner = diff > 0 ? 1 : diff < 0 ? 2 : 0;
          const title = !winner ? '비겼어요' : two ? color(winner) + '이 이겼어요!' : winner === 1 ? '이겼어요!' : '컴퓨터가 이겼어요';
          ctx.info(counts());
          ctx.later(() => ctx.over({ win: !!winner && (two || winner === 1), title, text: counts() }), 1100);
          return;
        }
        hud(pass);
        if (!human()) ctx.later(() => put(think(b, turn, ctx.opts.level)), pass ? 1000 : 400);
      }
      function rewind() {
        if (!ready() || !past.length) return;
        ({ b, turn, last } = past.pop()); legal = moves(b, turn); cur = -1;
        ctx.sfx('tick'); hud(); draw();
      }
      const undo = ctx.tool('한 수 무르기', rewind);
      ctx.loop((dt) => {
        if (!anim) return;
        anim.time += dt;
        if (anim.time >= anim.duration) { anim = null; advance(); }
        draw();
      });
      function cell(e) {
        const p = at(e); const x = Math.floor(p.x / U); const y = Math.floor(p.y / U);
        return inside(x, y) ? y * 8 + x : -1;
      }
      el.addEventListener('pointermove', (e) => {
        if (ready() && e.pointerType === 'mouse' && cur !== cell(e)) { cur = cell(e); draw(); }
      });
      el.addEventListener('pointerleave', () => { cur = -1; draw(); });
      el.addEventListener('click', (e) => { if (ready()) put(cell(e)); });
      hud(); draw(); ctx.fontReady(draw);
      return {
        key(name, down) {
          if (!down || !ready()) return;
          if (name === 'b') { rewind(); return; }
          const d = Arcade.DIRS[name];
          if (!d && name !== 'a') return;
          if (cur < 0) cur = legal[0];
          else if (d && inside(col(cur) + d[0], row(cur) + d[1])) cur += d[0] + 8 * d[1];
          if (name === 'a') put(cur);
          draw();
        },
      };
    },
  });
})();
