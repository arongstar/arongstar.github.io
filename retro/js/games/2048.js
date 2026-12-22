(function () {
  'use strict';
  const { colors: C } = Arcade; const N = 4;

  /* 한 줄을 앞으로 민다. 한 칸은 한 번만 합쳐진다 */
  function slide(line, record) {
    const sources = line.flatMap((v, i) => v ? [i] : []);
    const out = Array(line.length).fill(0);
    let gain = 0; let dest = 0;
    for (let i = 0; i < sources.length; i++, dest++) {
      const from = sources[i]; const value = line[from];
      const merged = value === line[sources[i + 1]];
      out[dest] = merged ? value * 2 : value;
      if (record) record(from, dest, merged);
      if (merged) {
        gain += out[dest]; i++;
        if (record) record(sources[i], dest, true);
      }
    }
    return { line: out, gain };
  }
  const track = (dir, i) => Array.from({ length: N }, (_, k) => {
    const j = dir === 'right' || dir === 'down' ? N - 1 - k : k;
    return dir === 'left' || dir === 'right' ? i * N + j : j * N + i;
  });
  function move(grid, dir, paths) {
    const next = grid.slice(); let gain = 0;
    for (let i = 0; i < N; i++) {
      const cells = track(dir, i);
      const r = slide(cells.map((c) => grid[c]), paths && ((a, b, merged) => {
        paths.push({ from: cells[a], to: cells[b], value: grid[cells[a]], merged });
      }));
      gain += r.gain;
      cells.forEach((c, k) => { next[c] = r.line[k]; });
    }
    return { grid: next, gain, moved: next.some((v, i) => v !== grid[i]) };
  }
  function trace(grid, dir) {
    const paths = [];
    move(grid, dir, paths);
    return paths;
  }
  function add(grid, rng = Math.random) {
    const free = grid.flatMap((v, i) => (v ? [] : [i])); if (!free.length) return -1;
    const i = free[Math.floor(rng() * free.length)]; grid[i] = rng() < 0.9 ? 2 : 4; return i;
  }
  const stuck = (grid) => ['left', 'right', 'up', 'down'].every((d) => !move(grid, d).moved);
  Arcade.logic['2048'] = { slide, move, trace, add, stuck };

  const TINT = { 2: C.chalk, 4: C.sky, 8: C.yellow, 16: C.orange, 32: C.pink, 64: C.red, 128: C.mint, 256: C.violet, 512: C.sky, 1024: C.mint, 2048: C.yellow };
  Arcade.register({
    id: '2048', title: '2048', kind: 'puzzle', players: 1, best: 'max', swipe: 'once', pad: 'cross',
    desc: '같은 숫자를 합쳐 2048까지', how: '방향키나 화면 밀기로 모든 타일을 한쪽으로 밀어요. 같은 숫자끼리 만나면 합쳐져요. 되돌리기 버튼이나 F로 방금 한 수만 무를 수 있어요.',
    mount(ctx) {
      const { g } = ctx.canvas(432, 432);
      const fx = Arcade.fx();
      const x = (i) => 60 + i % N * 104;
      const y = (i) => 60 + Math.floor(i / N) * 104;
      const queue = [];
      let grid = Array(16).fill(0); let score = 0; let previous = null;
      let motion = null; let ending = false; let over = false;
      add(grid); add(grid);
      let peak = Math.max(...grid);
      const undo = ctx.tool('되돌리기', rewind);
      function hud() {
        ctx.score(score);
        ctx.info('가장 큰 수 ' + peak);
        undo.disabled = !previous;
      }
      function rect(color, a, b, w, h) {
        g.fillStyle = color; g.fillRect(a, b, w, h);
      }
      function tile(value, cx, cy, scale = 1) {
        if (scale <= 0) return;
        g.save(); g.translate(Math.round(cx), Math.round(cy)); g.scale(scale, scale);
        // 모서리를 두 칸씩 깎은 도트 테두리와 윗면
        rect(C.ink, -50, -42, 100, 84); rect(C.ink, -42, -50, 84, 100);
        rect(C.ink, -46, -46, 92, 92);
        const tint = TINT[value] || C.yellow;
        rect(tint, -47, -40, 94, 80); rect(tint, -40, -47, 80, 94);
        rect(tint, -44, -44, 88, 88);
        rect(C.ink + '55', -40, 38, 80, 9); rect(C.ink + '55', 39, -38, 8, 76);
        rect(C.chalk + '99', -39, -46, 78, 7); rect(C.chalk + '99', -46, -39, 7, 74);
        rect(C.chalk, -37, -36, 12, 4); rect(C.chalk, -37, -32, 4, 4);
        if (value >= 128) {
          for (const a of [-30, 30]) {
            rect(C.ink, a - 6, 28, 12, 4); rect(C.ink, a - 2, 24, 4, 12);
          }
        }
        g.font = 'bold ' + (value < 100 ? 46 : value < 1000 ? 37 : 30) + 'px Galmuri11, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = C.ink; g.fillText(value, 0, -1, 79);
        g.restore();
      }
      function draw() {
        rect(C.ink, 0, 0, 432, 432);
        grid.forEach((_, i) => {
          rect(C.deep, x(i) - 48, y(i) - 48, 96, 96);
          rect(C.board, x(i) - 7, y(i) - 2, 14, 4);
          rect(C.board, x(i) - 2, y(i) - 7, 4, 14);
        });
        if (motion && motion.age < 0.1) {
          const t = 1 - (1 - motion.age / 0.1) ** 2;
          for (const { from, to, value } of motion.paths) {
            tile(value, x(from) + (x(to) - x(from)) * t, y(from) + (y(to) - y(from)) * t);
          }
        } else {
          const t = motion ? Math.min(1, (motion.age - 0.1) / 0.12) : 1;
          grid.forEach((v, i) => {
            if (!v) return;
            let scale = 1;
            if (motion && motion.fresh === i) scale = 1 - (1 - t) ** 3;
            else if (motion && motion.merges.has(i)) scale += Math.sin(t * Math.PI) * 0.11;
            tile(v, x(i), y(i), scale);
          });
        }
        fx.draw(g);
      }
      function rewind() {
        if (!previous || over) return;
        ({ grid, score } = previous);
        previous = motion = null; ending = false; queue.length = 0;
        fx.clear(); ctx.sfx('tick'); hud(); draw();
      }
      function advance() {
        while (queue.length && !ending) {
          const paths = []; const r = move(grid, queue.shift(), paths);
          if (!r.moved) continue;
          previous = { grid, score };
          grid = r.grid; score += r.gain;
          const merges = new Set(paths.filter((p) => p.merged).map((p) => p.to));
          motion = { paths, merges, age: 0, fresh: add(grid), win: peak < 2048 && grid.includes(2048) };
          peak = Math.max(peak, ...grid); ending = stuck(grid);
          hud(); ctx.sfx('move'); break;
        }
      }
      hud(); draw(); ctx.fontReady(draw);
      ctx.loop((dt) => {
        if (over || (!motion && !fx.busy())) return;
        fx.step(dt);
        if (motion) {
          const before = motion.age; motion.age += dt;
          if (before < 0.1 && motion.age >= 0.1 && motion.merges.size) {
            ctx.sfx(motion.win ? 'win' : 'pop');
            for (const i of motion.merges) fx.burst(x(i), y(i), [C.chalk, C.yellow], 7, 175);
            if (motion.win) fx.text(216, 216, '2048 완성!', C.yellow, 32);
          }
          if (ending && motion.age >= 0.75) {
            over = true;
            ctx.over({ win: peak >= 2048, title: '더 움직일 수 없어요', score, text: '가장 큰 숫자는 ' + peak });
            return;
          }
          if (!ending && motion.age >= (queue.length ? 0.16 : 0.22)) {
            motion = null; advance();
          }
        }
        draw();
      });
      return {
        key(name, down) {
          if (!down || over) return;
          if (name === 'b') rewind();
          else if (!ending && Arcade.DIRS[name]) {
            queue.push(name);
            if (!motion || motion.age >= 0.16) advance();
          }
        },
      };
    },
  });
})();
