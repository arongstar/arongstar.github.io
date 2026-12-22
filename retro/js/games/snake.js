(function () {
  'use strict';
  const { DIRS, colors: C } = Arcade;

  /* 규칙 */
  function create(size, rng = Math.random) {
    const mid = Math.floor(size / 2);
    const s = { size, body: [[mid, mid], [mid - 1, mid], [mid - 2, mid]], dir: 'right', queue: [], food: null, gold: null, dead: false, score: 0 };
    let apples = 0;
    const matches = (p, x, y) => p && p[0] === x && p[1] === y;
    function vacant(exclude) {
      const occupied = new Set(s.body.map(([x, y]) => y * size + x));
      const free = [];
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        if (!occupied.has(y * size + x) && !matches(exclude, x, y)) free.push([x, y]);
      }
      return free.length ? free[Math.floor(rng() * free.length)] : null;
    }
    const placeFood = () => {
      s.food = vacant(s.gold?.at);
      if (!s.food && s.gold) {
        s.gold = null;
        s.food = vacant();
      }
    };
    s.turn = (dir) => {
      const last = s.queue.length ? s.queue[s.queue.length - 1] : s.dir;
      const [ax, ay] = DIRS[last]; const [bx, by] = DIRS[dir];
      if (s.dead || dir === last || (ax + bx === 0 && ay + by === 0) || s.queue.length >= 2) return;
      s.queue.push(dir);
    };
    s.step = () => {
      if (s.dead) return 'dead';
      if (s.queue.length) s.dir = s.queue.shift();
      const [dx, dy] = DIRS[s.dir];
      const x = s.body[0][0] + dx; const y = s.body[0][1] + dy;
      const gold = matches(s.gold?.at, x, y);
      const eating = gold || matches(s.food, x, y);
      const solid = eating ? s.body : s.body.slice(0, -1); // 꼬리는 이번에 비켜난다
      if (x < 0 || y < 0 || x >= size || y >= size || solid.some(([a, b]) => a === x && b === y)) { s.dead = true; return 'dead'; }
      s.body.unshift([x, y]);
      if (gold) {
        s.gold = null;
        s.score += 30;
        return 'gold';
      }
      if (s.gold && --s.gold.left === 0) s.gold = null;
      if (!eating) { s.body.pop(); return 'move'; }
      s.score += 10;
      placeFood();
      if (++apples % 5 === 0 && s.food) {
        const at = vacant(s.food);
        s.gold = at ? { at, left: 40 } : null;
      }
      return s.food ? 'eat' : 'win';
    };
    s.placeFood = placeFood;
    placeFood();
    return s;
  }
  Arcade.logic.snake = { create };

  Arcade.register({
    id: 'snake', title: '뱀 게임', kind: 'action', players: 1, best: 'max', swipe: true, pad: 'cross',
    desc: '사과를 먹을수록 길어져요', how: '방향키나 화면 밀기로 움직여요. 벽과 내 몸을 피해요. 사과 5개마다 나오는 황금 사과를 40걸음 안에 먹으면 30점을 받아요.',
    options: [{ key: 'speed', label: '빠르기', values: [['slow', '느리게'], ['normal', '보통'], ['fast', '빠르게']], initial: 'normal' }],
    mount(ctx) {
      const N = 17; const U = 24;
      const s = create(N); const { g } = ctx.canvas(N * U, N * U);
      const fx = Arcade.fx();
      const base = { slow: 0.24, normal: 0.18, fast: 0.125 }[ctx.opts.speed];
      let time = 0, progress = 0, motion = 1, meal = -10, finish = null;
      let path = s.body;
      const center = v => v * U + U / 2;
      function rect(color, x, y, w, h) {
        g.fillStyle = color;
        g.fillRect(Math.round(x), Math.round(y), w, h);
      }
      function garden() {
        g.save();
        rect(C.deep, 0, 0, N * U, N * U);
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          if ((x + y) % 2) rect('#194e40', x * U, y * U, U, U);
          if ((x * 17 + y * 7) % 23 === 0) {
            rect(C.board, center(x) - 4, center(y), 3, 4);
            rect(C.board, center(x), center(y) - 3, 3, 6);
          }
        }
        for (let i = 0; i < 4; i++) {
          rect(C.ink, 0, 0, N * U, 4);
          for (let j = 0; j < N; j++) rect(C.line, j * U + 2, 0, U - 4, 2);
          g.translate(N * U, 0); g.rotate(Math.PI / 2);
        }
        g.restore();
        // 가까운 벽에서 부딪힐 자리를 미리 알려 준다.
        const [x, y] = s.body[0], [dx, dy] = DIRS[s.dir];
        const gap = dx ? (dx > 0 ? N - 1 - x : x) : (dy > 0 ? N - 1 - y : y);
        if (gap <= 2) {
          const color = gap === 0 ? C.red : C.orange;
          if (dx) rect(color, dx > 0 ? N * U - 4 : 0, y * U, 4, U);
          else rect(color, x * U, dy > 0 ? N * U - 4 : 0, U, 4);
        }
      }
      function apple([x, y], gold) {
        g.save(); g.translate(center(x), center(y));
        if (gold && s.gold.left <= 10 && Math.floor(time * 9) % 2) g.globalAlpha = 0.45;
        const skin = gold ? C.yellow : C.red;
        rect(C.ink, -8, -7, 16, 18); rect(C.ink, -11, -4, 22, 12);
        rect(gold ? C.orange : '#b53e30', -6, -4, 12, 13);
        rect(skin, -9, -3, 18, 9); rect(skin, -6, -5, 12, 12);
        rect(C.ink, -1, -10, 3, 7); rect(C.mint, 2, -11, 6, 3);
        rect(C.chalk, -6, -2, 4, 4);
        if (gold) {
          const k = Math.round(4 + 2 * Math.sin(time * 10));
          rect(C.chalk, 8 - k, -7, k * 2, 2); rect(C.chalk, 7, -6 - k, 2, k * 2);
        }
        g.restore();
      }
      // 머리에서 꼬리까지 같은 경로를 따라 그려 모퉁이에서도 몸이 이어진다.
      function snake() {
        const start = 1 - motion;
        const end = path.length - 1 - (path.length > s.body.length ? motion : 0);
        const dots = [];
        for (let i = 0; i <= Math.round((end - start) * 6); i++) {
          const d = Math.min(end, start + i / 6);
          const j = Math.floor(d), t = d - j;
          const a = path[j], b = path[j + 1] || a;
          const x = center(a[0] + (b[0] - a[0]) * t);
          const y = center(a[1] + (b[1] - a[1]) * t);
          const swell = Math.max(0, 4 - Math.abs(i - (time - meal) * 32) * 0.8);
          const r = Math.round(Math.min(9, 2 + (end - d) * 7) + swell);
          dots.push({ x, y, r });
        }
        for (const { x, y, r } of dots) rect(C.ink, x - r - 2, y - r - 2, r * 2 + 4, r * 2 + 4);
        for (const { x, y, r } of dots) rect('#419d60', x - r, y - r, r * 2, r * 2);
        for (const { x, y, r } of dots) rect(C.mint, x - r, y - r, r * 2 - 1, r * 2 - 3);
        dots.forEach(({ x, y, r }, i) => {
          if (i % 5 || r < 5) return;
          rect(C.board, x - 3, y - 3, 6, 5); rect(C.yellow, x - 2, y - 4, 4, 3);
        });
        const [dx, dy] = DIRS[s.dir];
        g.save(); g.translate(Math.round(dots[0].x), Math.round(dots[0].y)); g.rotate(Math.atan2(dy, dx));
        if (Math.sin(time * 7) > 0 && !s.dead) {
          rect(C.red, 9, -1, 9, 2);
          for (const side of [-1, 1]) rect(C.red, 17, side * 2 - 1, 4, 2);
        }
        rect(C.ink, -10, -12, 18, 24); rect(C.ink, 8, -8, 4, 16);
        rect(C.mint, -9, -10, 15, 20); rect(C.mint, 5, -6, 5, 12);
        rect(C.yellow, -7, -3, 6, 6);
        for (const side of [-1, 1]) {
          rect(C.ink, -3, side * 7 - 5, 10, 10);
          rect(C.chalk, -2, side * 7 - 4, 8, 8);
          rect(C.ink, 1, side * 7 - 2, 5, 5);
          rect(C.pink, -7, side * 7 - 2, 3, 4);
        }
        g.restore();
      }
      function draw() {
        g.save(); g.translate(...fx.offset());
        garden();
        if (s.food) apple(s.food, false);
        if (s.gold) apple(s.gold.at, true);
        snake(); fx.draw(g); g.restore();
      }
      ctx.score(0);
      draw();
      ctx.loop(dt => {
        time += dt; fx.step(dt);
        if (finish) {
          draw();
          if (time >= finish.at) {
            finish.at = Infinity;
            ctx.over({ win: !s.dead, title: s.dead ? '쿵! 부딪혔어요' : '화면을 가득 채웠어요!', score: s.score });
          }
          return;
        }
        const pace = Math.max(base * (ctx.opts.speed === 'fast' ? 0.75 : 0.62), base - Math.max(0, time - 20) * 0.0007);
        motion = Math.min(1, motion + dt / pace);
        const [x, y] = s.body[0], [dx, dy] = DIRS[s.dir];
        const wall = x + dx < 0 || x + dx >= N || y + dy < 0 || y + dy >= N;
        // 처음에는 벽 앞에서 방향을 바꿀 여유를 준다.
        progress += dt / (wall && !s.queue.length && time < 20 ? pace + 0.35 : pace);
        if (progress >= 1) {
          progress--;
          const tail = s.body.at(-1), hadGold = !!s.gold;
          const result = s.step();
          const [hx, hy] = s.body[0].map(center);
          if (s.dead) {
            fx.shake(4, 0.16); fx.burst(hx, hy, [C.red, C.yellow]);
            ctx.sfx('bad');
          } else {
            path = result === 'move' ? [...s.body, tail] : s.body;
            motion = progress;
            if (result !== 'move') {
              meal = time;
              const bonus = result === 'gold';
              ctx.sfx(bonus ? 'gold' : 'eat'); ctx.score(s.score);
              fx.burst(hx, hy, [bonus ? C.yellow : C.red, C.chalk], bonus ? 18 : 8, 85);
              fx.text(Math.max(26, Math.min(N * U - 26, hx)), Math.max(48, hy - 12), bonus ? '+30' : '+10');
            }
            if (hadGold || s.gold) ctx.info(s.gold ? `황금 사과 · ${s.gold.left}걸음` : '');
          }
          if (s.dead || result === 'win') {
            motion = 1;
            finish = { at: time + 0.24 };
          }
        }
        draw();
      });
      return { key(name, down) { if (!finish && down && DIRS[name]) s.turn(name); } };
    },
  });
})();
