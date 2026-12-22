(function () {
  'use strict';
  const { colors: C } = Arcade;
  const W = 10; const H = 20;
  const SHAPES = {
    I: ['....', 'xxxx', '....', '....'], O: ['xx', 'xx'], T: ['.x.', 'xxx', '...'], S: ['.xx', 'xx.', '...'],
    Z: ['xx.', '.xx', '...'], J: ['x..', 'xxx', '...'], L: ['..x', 'xxx', '...'],
  };
  const TINT = { I: C.sky, O: C.yellow, T: C.violet, S: C.mint, Z: C.red, J: C.pink, L: C.orange };
  const toCells = (shape) => shape.map((row) => [...row].map((c) => c === 'x'));
  const spin = (m) => m.map((_, r) => m.map((row, c) => m[m.length - 1 - c][r]));

  /* 규칙 */
  function create(rng = Math.random) {
    const s = { grid: Array.from({ length: H }, () => Array(W).fill(null)), bag: [], piece: null, held: null, next: null, score: 0, lines: 0, level: 1, dead: false };
    const draw = () => { if (!s.bag.length) s.bag = Arcade.shuffle(Object.keys(SHAPES), rng); return s.bag.pop(); };
    s.fits = (cells, x, y) => cells.every((row, r) => row.every((on, c) => !on ||
      (x + c >= 0 && x + c < W && y + r < H && (y + r < 0 || !s.grid[y + r][x + c]))));
    let used = false;
    const spawn = (kind) => {
      if (!kind) { kind = s.next || draw(); s.next = draw(); }
      const cells = toCells(SHAPES[kind]);
      s.piece = { kind, cells, x: Math.floor((W - cells.length) / 2), y: kind === 'I' ? -1 : 0 };
      if (!s.fits(cells, s.piece.x, s.piece.y)) s.dead = true;
    };
    s.hold = () => {
      if (s.dead || used) return false;
      const saved = s.held;
      s.held = s.piece.kind; used = true;
      spawn(saved);
      return true;
    };
    s.move = (dx) => { const p = s.piece; if (s.dead || !s.fits(p.cells, p.x + dx, p.y)) return false; p.x += dx; return true; };
    s.rotate = () => {
      const p = s.piece; if (s.dead) return false;
      const cells = spin(p.cells);
      for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0]]) {
        if (s.fits(cells, p.x + dx, p.y + dy)) { p.cells = cells; p.x += dx; p.y += dy; return true; }
      }
      return false;
    };
    const lock = () => {
      const p = s.piece;
      p.cells.forEach((row, r) => row.forEach((on, c) => { if (!on) return; if (p.y + r < 0) s.dead = true; else s.grid[p.y + r][p.x + c] = p.kind; }));
      const kept = s.grid.filter((row) => row.some((c) => !c)); const cleared = H - kept.length;
      s.grid = [...Array.from({ length: cleared }, () => Array(W).fill(null)), ...kept];
      s.score += [0, 100, 300, 500, 800][cleared] * s.level;
      s.lines += cleared; s.level = 1 + Math.floor(s.lines / 10);
      used = false;
      if (!s.dead) spawn();
      return { locked: true, cleared };
    };
    s.fall = (soft) => {
      if (s.dead) return { locked: false, cleared: 0 };
      const p = s.piece;
      if (s.fits(p.cells, p.x, p.y + 1)) { p.y++; if (soft) s.score++; return { locked: false, cleared: 0 }; }
      return lock();
    };
    s.ghostY = () => { const p = s.piece; let y = p.y; while (s.fits(p.cells, p.x, y + 1)) y++; return y; };
    s.drop = () => { if (s.dead) return { locked: false, cleared: 0 }; const y = s.ghostY(); s.score += (y - s.piece.y) * 2; s.piece.y = y; return lock(); };
    spawn();
    return s;
  }
  Arcade.logic.blocks = { create, spin, W, H };

  Arcade.register({
    id: 'blocks', title: '블록 쌓기', kind: 'action', players: 1, best: 'max', pad: 'blocks',
    desc: '한 줄을 꽉 채워 없애요', how: '←→로 옮기고 ↑로 돌려요. ↓로 빨리 내리거나 스페이스로 한 번에 놓아요. 바닥에 닿아도 잠깐 옮길 수 있고, 조각마다 한 번씩 F나 맡기기 버튼으로 맡기거나 바꿔요.',
    mount(ctx) {
      const U = 24; const width = W * U; const height = H * U;
      const { g } = ctx.canvas(width + 110, height);
      const s = create(); const fx = Arcade.fx();
      const keys = {};
      let fall = 0; let repeat = 0; let grounded = 0;
      let px = s.piece.x; let py = s.piece.y;
      let collapse = null; let trail = null; let ended = false;
      const button = ctx.tool('맡기기 (F)', hold);
      function rect(color, x, y, w, h) {
        g.fillStyle = color; g.fillRect(x, y, w, h);
      }
      function cell(x, y, tint, u = U) {
        rect(C.ink, x, y, u, u);
        rect(tint, x + 1, y + 1, u - 2, u - 2);
        rect(C.ink + '66', x + 1, y + u - 5, u - 2, 4);
        rect(C.ink + '44', x + u - 4, y + 2, 3, u - 7);
        rect(C.chalk + '99', x + 2, y + 1, u - 4, 3);
        rect(C.chalk + '66', x + 1, y + 4, 3, u - 9);
        rect(C.chalk, x + 4, y + 4, 4, 3);
        rect(C.ink + '33', x + u - 8, y + u - 8, 4, 3);
      }
      function label(text, y, color = C.chalk, size = 18) {
        g.font = 'bold ' + size + 'px Galmuri11, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = color; g.fillText(text, width + 55, y);
      }
      function preview(title, kind, top) {
        label(title, top + 18);
        rect(C.line, width + 7, top + 35, 96, 75);
        rect(C.ink, width + 9, top + 35, 92, 72);
        if (!kind) { label('–', top + 71, C.line); return; }
        const rows = SHAPES[kind].filter((r) => r.includes('x'));
        const left = width + 55 - rows[0].length * 10;
        const y = top + 71 - rows.length * 10;
        rows.forEach((row, r) => [...row].forEach((v, c) => {
          if (v === 'x') cell(left + c * 20, y + r * 20, TINT[kind], 20);
        }));
      }
      function draw() {
        rect(C.ink, 0, 0, width, height);
        g.save(); g.translate(...fx.offset());
        for (let y = U; y < height; y += U) {
          for (let x = U; x < width; x += U) rect(C.deep, x - 1, y - 1, 2, 2);
        }
        if (trail) {
          const { piece, start, left } = trail;
          g.globalAlpha = left / 0.12;
          piece.cells.forEach((row, r) => row.forEach((on, c) => {
            if (!on || (r && piece.cells[r - 1][c])) return;
            const x = (piece.x + c) * U; const y = (piece.y + r) * U;
            const h = Math.round((piece.y - start) * U * left / 0.12);
            rect(TINT[piece.kind] + '44', x + 2, y - h, U - 4, h);
            rect(C.chalk + '99', x + 5, y - h, 3, h);
          }));
          g.globalAlpha = 1;
        }
        // 지우기 직전 판을 아래부터 훑으며 사라진 줄 수만큼 내린다.
        const grid = collapse ? collapse.grid : s.grid;
        const t = collapse ? Math.max(0, (collapse.age - 0.1) / 0.15) : 0;
        let gaps = 0;
        for (let r = H - 1; r >= 0; r--) {
          if (collapse && grid[r].every(Boolean)) {
            if (!t) rect(C.chalk, 0, r * U + 1, width, U - 2);
            gaps++; continue;
          }
          const y = Math.round((r + gaps * t * t) * U);
          grid[r].forEach((k, c) => { if (k) cell(c * U, y, TINT[k]); });
        }
        if (!collapse && !s.dead) {
          const p = s.piece; const gy = s.ghostY(); const color = TINT[p.kind];
          p.cells.forEach((row, r) => row.forEach((on, c) => {
            if (!on) return;
            const x = (p.x + c) * U; const y = (gy + r) * U;
            rect(color, x + 2, y + 2, U - 4, U - 4);
            rect(C.ink, x + 4, y + 4, U - 8, U - 8);
            rect(color + '33', x + 4, y + 4, U - 8, U - 8);
          }));
          p.cells.forEach((row, r) => row.forEach((on, c) => {
            if (on) cell(Math.round((px + c) * U), Math.round((py + r) * U), color);
          }));
        }
        fx.draw(g); g.restore();
        rect(C.deep, width, 0, 110, height);
        preview('다음', s.next, 8);
        g.globalAlpha = button.disabled ? 0.6 : 1;
        preview('맡긴 조각', s.held, 133); g.globalAlpha = 1;
        label('단계', 282); label(s.level, 316, C.yellow, 30);
        for (let i = 0; i < 10; i++) rect(i < s.lines % 10 ? C.yellow : C.ink, width + 11 + i * 9, 342, 7, 10);
        label('지운 줄', 389); label(s.lines, 427, C.mint, 32);
      }
      function finish() {
        if (ended) return;
        ended = true; draw();
        ctx.over({ title: '꼭대기까지 쌓였어요', score: s.score, text: s.lines + '줄을 없앴어요' });
      }
      function resetPiece() {
        px = s.piece.x; py = s.piece.y;
        grounded = fall = 0; keys.down = false;
      }
      function hold() {
        if (collapse || ended || !s.hold()) return;
        resetPiece(); button.disabled = true; ctx.sfx('flip');
        if (s.dead) finish();
      }
      function descend(hard) {
        const grid = s.grid; const level = s.level; const p = s.piece;
        const start = p.y;
        const result = hard ? s.drop() : s.fall(keys.down);
        ctx.score(s.score);
        if (!result.locked) return;
        resetPiece();
        if (hard) {
          trail = { piece: p, start, left: 0.12 };
          ctx.sfx('drop');
          p.cells.forEach((row, r) => row.forEach((on, c) => {
            if (!on) return;
            fx.burst((p.x + c + 0.5) * U, (p.y + r + 1) * U - 4, [TINT[p.kind], C.chalk], 5, 95);
          }));
        }
        const n = result.cleared;
        if (n) {
          collapse = { grid, age: 0 };
          ctx.sfx('clear');
          grid.forEach((row, r) => {
            if (row.every(Boolean)) fx.burst(width / 2, (r + 0.5) * U, [C.yellow, C.chalk], 18, 240);
          });
          if (n >= 2) {
            fx.text(width / 2, 205, ['', '', '두 줄!', '세 줄!', '네 줄!'][n], C.yellow, 28);
            fx.shake(3, 0.13);
          }
          if (s.level > level) fx.text(width / 2, 249, s.level + '단계!', C.mint, 25);
        } else if (!hard) ctx.sfx('hit');
        button.disabled = !!collapse;
        if (s.dead && !collapse) finish();
      }
      ctx.score(0); draw();
      ctx.loop((dt) => {
        if (ended) return;
        fx.step(dt);
        if (trail) { trail.left -= dt; if (trail.left <= 0) trail = null; }
        if (collapse) {
          collapse.age += dt;
          if (collapse.age >= 0.25) {
            collapse = null; button.disabled = false;
            if (s.dead) return finish();
          }
          draw(); return;
        }
        const side = keys.left ? -1 : keys.right ? 1 : 0;
        if (side) {
          repeat -= dt;
          if (repeat <= 0) { s.move(side); repeat = 0.065; }
        }
        const p = s.piece;
        // 같은 조각이 바닥에 닿은 시간은 옆으로 옮기거나 돌려도 누적한다.
        if (!s.fits(p.cells, p.x, p.y + 1)) {
          grounded += dt;
          if (grounded >= 0.4) descend(false);
        } else {
          fall += dt;
          const pace = keys.down ? 0.04 : Math.max(0.07, 0.85 * Math.pow(0.85, s.level - 1));
          if (fall >= pace) { fall = 0; descend(false); }
        }
        if (ended) return;
        const approach = (a, b, speed) => a + Math.sign(b - a) * Math.min(Math.abs(b - a), speed * dt);
        px = approach(px, s.piece.x, 18); py = approach(py, s.piece.y, keys.down ? 30 : 14);
        draw();
      });
      return {
        key(name, down) {
          if (!down) { keys[name] = false; return; }
          if (ended || collapse) return;
          if (name === 'left' || name === 'right') {
            keys[name] = true; keys[name === 'left' ? 'right' : 'left'] = false;
            if (s.move(name === 'left' ? -1 : 1)) ctx.sfx('move');
            repeat = 0.18;
          } else if (name === 'down') {
            keys.down = true; fall = 0;
            if (s.piece.y < s.ghostY()) descend(false);
          } else if (name === 'up' && s.rotate()) ctx.sfx('tick');
          else if (name === 'a') descend(true);
          else if (name === 'b') hold();
        },
        pause() { keys.left = keys.right = keys.down = false; },
      };
    },
  });
})();
