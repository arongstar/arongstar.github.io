(function () {
  'use strict';
  const { DIRS, colors: C } = Arcade;

  /* 규칙 */
  function create(size, rng = Math.random) {
    const mid = Math.floor(size / 2);
    const s = { size, body: [[mid, mid], [mid - 1, mid], [mid - 2, mid]], dir: 'right', queue: [], food: null, dead: false, score: 0 };
    const placeFood = () => {
      const free = [];
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!s.body.some(([a, b]) => a === x && b === y)) free.push([x, y]);
      s.food = free.length ? free[Math.floor(rng() * free.length)] : null;
    };
    s.turn = (dir) => {
      const last = s.queue.length ? s.queue[s.queue.length - 1] : s.dir;
      const [ax, ay] = DIRS[last]; const [bx, by] = DIRS[dir];
      if (dir === last || (ax + bx === 0 && ay + by === 0) || s.queue.length >= 2) return;
      s.queue.push(dir);
    };
    s.step = () => {
      if (s.dead) return 'dead';
      if (s.queue.length) s.dir = s.queue.shift();
      const [dx, dy] = DIRS[s.dir];
      const x = s.body[0][0] + dx; const y = s.body[0][1] + dy;
      const eating = !!s.food && s.food[0] === x && s.food[1] === y;
      const solid = eating ? s.body : s.body.slice(0, -1); // 꼬리는 이번에 비켜난다
      if (x < 0 || y < 0 || x >= size || y >= size || solid.some(([a, b]) => a === x && b === y)) { s.dead = true; return 'dead'; }
      s.body.unshift([x, y]);
      if (!eating) { s.body.pop(); return 'move'; }
      s.score += 10; placeFood();
      return s.food ? 'eat' : 'win';
    };
    s.placeFood = placeFood;
    placeFood();
    return s;
  }
  Arcade.logic.snake = { create };

  Arcade.register({
    id: 'snake', title: '뱀 게임', kind: 'action', players: 1, best: 'max', swipe: true, pad: 'cross',
    desc: '사과를 먹을수록 길어져요', how: '방향키나 화면 밀기로 움직여요. 벽과 내 몸에 닿으면 끝!',
    options: [{ key: 'speed', label: '빠르기', values: [['slow', '느리게'], ['normal', '보통'], ['fast', '빠르게']], initial: 'normal' }],
    mount(ctx) {
      const N = 17; const U = 24;
      const s = create(N); const { g } = ctx.canvas(N * U, N * U);
      let pace = { slow: 0.19, normal: 0.13, fast: 0.085 }[ctx.opts.speed]; let wait = 0;
      const draw = () => {
        g.fillStyle = C.ink; g.fillRect(0, 0, N * U, N * U);
        g.fillStyle = '#1a312a';
        for (let y = 0; y < N; y++) for (let x = y % 2; x < N; x += 2) g.fillRect(x * U, y * U, U, U);
        if (s.food) {
          const [x, y] = s.food;
          g.fillStyle = C.red; g.fillRect(x * U + 4, y * U + 6, U - 8, U - 9); g.fillRect(x * U + 6, y * U + 4, U - 12, U - 5);
          g.fillStyle = C.mint; g.fillRect(x * U + 12, y * U + 1, 4, 5);
        }
        s.body.forEach(([x, y], i) => {
          g.fillStyle = i === 0 ? C.yellow : i % 2 ? C.mint : '#5fcf7c';
          g.fillRect(x * U + 1, y * U + 1, U - 2, U - 2);
        });
        const [hx, hy] = s.body[0]; const [dx, dy] = DIRS[s.dir]; g.fillStyle = C.ink;
        for (const side of [-5, 5]) g.fillRect(hx * U + 10 + dx * 4 + (dy ? side : 0), hy * U + 10 + dy * 4 + (dx ? side : 0), 4, 4);
      };
      ctx.score(0);
      ctx.loop((dt) => {
        wait += dt;
        while (wait >= pace) {
          wait -= pace;
          const r = s.step();
          if (r === 'eat' || r === 'win') { ctx.sfx('eat'); ctx.score(s.score); pace = Math.max(0.06, pace * 0.985); }
          if (r === 'dead' || r === 'win') { draw(); ctx.over({ win: r === 'win', title: r === 'win' ? '화면을 가득 채웠어요!' : '쿵! 부딪혔어요', score: s.score }); return; }
        }
        draw();
      });
      return { key(name, down) { if (down && DIRS[name]) s.turn(name); } };
    },
  });
})();
