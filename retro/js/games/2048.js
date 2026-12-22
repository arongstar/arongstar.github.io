(function () {
  'use strict';
  const { colors: C } = Arcade; const N = 4;

  /* 한 줄을 앞으로 민다. 한 칸은 한 번만 합쳐진다 */
  function slide(line) {
    const nums = line.filter(Boolean); const out = []; let gain = 0;
    for (let i = 0; i < nums.length; i++) {
      if (nums[i] === nums[i + 1]) { out.push(nums[i] * 2); gain += nums[i] * 2; i++; } else out.push(nums[i]);
    }
    while (out.length < line.length) out.push(0);
    return { line: out, gain };
  }
  const track = (dir, i) => Array.from({ length: N }, (_, k) => {
    const j = dir === 'right' || dir === 'down' ? N - 1 - k : k;
    return dir === 'left' || dir === 'right' ? i * N + j : j * N + i;
  });
  function move(grid, dir) {
    const next = grid.slice(); let gain = 0;
    for (let i = 0; i < N; i++) { const cells = track(dir, i); const r = slide(cells.map((c) => grid[c])); gain += r.gain; cells.forEach((c, k) => { next[c] = r.line[k]; }); }
    return { grid: next, gain, moved: next.some((v, i) => v !== grid[i]) };
  }
  function add(grid, rng = Math.random) {
    const free = grid.flatMap((v, i) => (v ? [] : [i])); if (!free.length) return -1;
    const i = free[Math.floor(rng() * free.length)]; grid[i] = rng() < 0.9 ? 2 : 4; return i;
  }
  const stuck = (grid) => ['left', 'right', 'up', 'down'].every((d) => !move(grid, d).moved);
  Arcade.logic['2048'] = { slide, move, add, stuck };

  const TINT = { 2: '#e9e4cf', 4: '#ffe99a', 8: C.yellow, 16: C.orange, 32: '#ff7f50', 64: C.red, 128: C.pink, 256: C.violet, 512: C.sky, 1024: C.mint, 2048: C.chalk };
  Arcade.register({
    id: '2048', title: '2048', kind: 'puzzle', players: 1, best: 'max', swipe: 'once', pad: 'cross',
    desc: '같은 숫자를 합쳐 2048까지', how: '방향키나 화면 밀기로 모든 타일을 한쪽으로 밀어요. 같은 숫자끼리 만나면 합쳐져요.',
    mount(ctx) {
      const { g } = ctx.canvas(432, 432); let grid = Array(16).fill(0); let score = 0; let reached = false; let pop = {}; let over = false;
      add(grid); add(grid); ctx.score(0); ctx.info('');
      const draw = () => {
        g.fillStyle = C.ink; g.fillRect(0, 0, 432, 432);
        grid.forEach((v, i) => {
          const x = 10 + (i % N) * 104; const y = 10 + Math.floor(i / N) * 104; const k = pop[i] ? 1 - pop[i] * 0.35 : 1; const d = 50 * (1 - k);
          g.fillStyle = '#1f3a32'; g.fillRect(x, y, 100, 100); if (!v) return;
          g.fillStyle = TINT[v] || C.yellow; g.fillRect(x + d, y + d, 100 * k, 100 * k);
          g.fillStyle = C.ink; g.font = `${(v < 100 ? 44 : v < 1000 ? 36 : 28) * k}px Galmuri11, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v, x + 50, y + 53);
        });
      };
      ctx.loop((dt) => { for (const i in pop) { pop[i] -= dt * 8; if (pop[i] <= 0) delete pop[i]; } draw(); });
      return {
        key(name, down) {
          if (!down || over || !Arcade.DIRS[name]) return;
          const r = move(grid, name); if (!r.moved) return;
          grid = r.grid; score += r.gain; pop = { [add(grid)]: 1 }; ctx.score(score); ctx.sfx(r.gain ? 'eat' : 'move');
          if (!reached && grid.includes(2048)) { reached = true; ctx.info('2048 완성! 계속할 수 있어요'); ctx.sfx('win'); }
          if (stuck(grid)) { over = true; ctx.later(() => ctx.over({ win: reached, title: '더 움직일 수 없어요', score, text: `가장 큰 숫자는 ${Math.max(...grid)}` }), 500); }
        },
      };
    },
  });
})();
