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
    const s = { grid: Array.from({ length: H }, () => Array(W).fill(null)), bag: [], piece: null, next: null, score: 0, lines: 0, level: 1, dead: false };
    const draw = () => { if (!s.bag.length) s.bag = Arcade.shuffle(Object.keys(SHAPES), rng); return s.bag.pop(); };
    s.fits = (cells, x, y) => cells.every((row, r) => row.every((on, c) => !on ||
      (x + c >= 0 && x + c < W && y + r < H && (y + r < 0 || !s.grid[y + r][x + c]))));
    const spawn = () => {
      const kind = s.next || draw(); s.next = draw();
      const cells = toCells(SHAPES[kind]);
      s.piece = { kind, cells, x: Math.floor((W - cells.length) / 2), y: kind === 'I' ? -1 : 0 };
      if (!s.fits(cells, s.piece.x, s.piece.y)) s.dead = true;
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
    desc: '한 줄을 꽉 채워 없애요', how: '←→ 옮기기, ↑ 돌리기, ↓ 빨리 내리기, 스페이스 한 번에 떨어뜨리기.',
    mount(ctx) {
      const U = 24; const SIDE = 110; const s = create();
      const { g } = ctx.canvas(W * U + SIDE, H * U);
      const held = {}; let fall = 0; let repeat = 0;
      const cell = (x, y, tint, alpha = 1) => {
        g.globalAlpha = alpha; g.fillStyle = tint; g.fillRect(x + 1, y + 1, U - 2, U - 2);
        g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 1, y + 1, U - 2, 4); g.globalAlpha = 1;
      };
      const draw = () => {
        g.fillStyle = C.ink; g.fillRect(0, 0, W * U, H * U);
        g.fillStyle = '#1a312a'; for (let x = 0; x < W; x += 2) g.fillRect(x * U, 0, U, H * U);
        g.fillStyle = C.deep; g.fillRect(W * U, 0, SIDE, H * U);
        s.grid.forEach((row, r) => row.forEach((k, c) => k && cell(c * U, r * U, TINT[k])));
        if (!s.dead) {
          const p = s.piece; const gy = s.ghostY();
          p.cells.forEach((row, r) => row.forEach((on, c) => {
            if (!on) return;
            cell((p.x + c) * U, (gy + r) * U, TINT[p.kind], 0.25); cell((p.x + c) * U, (p.y + r) * U, TINT[p.kind]);
          }));
        }
        const left = W * U + 14; g.fillStyle = C.chalk; g.font = '16px Galmuri11, sans-serif'; g.textBaseline = 'top';
        g.fillText('다음', left, 16); g.fillText('단계', left, 160); g.fillText('줄', left, 226);
        g.fillStyle = C.yellow; g.font = '26px Galmuri11, sans-serif'; g.fillText(s.level, left, 182); g.fillText(s.lines, left, 248);
        toCells(SHAPES[s.next]).forEach((row, r) => row.forEach((on, c) => { if (on) { g.fillStyle = TINT[s.next]; g.fillRect(left + c * 20, 46 + r * 20, 18, 18); } }));
      };
      const after = (r) => {
        ctx.score(s.score);
        if (r.cleared) ctx.sfx('clear'); else if (r.locked) ctx.sfx('hit');
        if (r.locked) { fall = 0; held.down = false; }
        if (s.dead) { draw(); ctx.over({ title: '꼭대기까지 쌓였어요', score: s.score, text: `${s.lines}줄을 없앴어요` }); }
      };
      ctx.score(0);
      ctx.loop((dt) => {
        const side = held.left ? -1 : held.right ? 1 : 0;
        if (side) { repeat -= dt; if (repeat <= 0) { s.move(side); repeat = 0.05; } }
        fall += dt;
        const pace = held.down ? 0.04 : Math.max(0.07, 0.8 * Math.pow(0.82, s.level - 1));
        if (fall >= pace) { fall = 0; after(s.fall(held.down)); }
        if (!s.dead) draw();
      });
      return {
        key(name, down) {
          if (name === 'left' || name === 'right') {
            held[name] = down;
            if (down) { held[name === 'left' ? 'right' : 'left'] = false; if (s.move(name === 'left' ? -1 : 1)) ctx.sfx('move'); repeat = 0.18; }
          } else if (name === 'down') { held.down = down; if (down) fall = 1; }
          else if (name === 'up' && down) { if (s.rotate()) ctx.sfx('tick'); }
          else if (name === 'a' && down) after(s.drop());
        },
      };
    },
  });
})();
