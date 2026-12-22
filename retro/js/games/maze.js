(function () {
  'use strict';
  const { DIRS, colors: C } = Arcade;
  /* # 벽, - 고양이 집 문(안에서 밖으로만), . 콩, o 고추, P 병아리, G 고양이 집, 빈칸은 길. 가운데 줄은 양옆이 이어진다 */
  const MAP = [
    '###################',
    '#........#........#',
    '#o##.###.#.###.##o#',
    '#.................#',
    '#.##.#.#####.#.##.#',
    '#....#...#...#....#',
    '####.###.#.###.####',
    '####.#.......#.####',
    '####.#.##-##.#.####',
    '    ...#GGG#...    ',
    '####.#.#####.#.####',
    '####.#.......#.####',
    '####.#.#####.#.####',
    '#........#........#',
    '#.##.###.#.###.##.#',
    '#o.#.....P.....#.o#',
    '##.#.#.#####.#.#.##',
    '#....#...#...#....#',
    '#.######.#.######.#',
    '#.................#',
    '###################',
  ];
  const MAPS = [MAP, [
    '###################',
    '#.................#',
    '#.####.#####.####.#',
    '#...#...###...#...#',
    '###.#.#.###.#.#.###',
    '#o....#.....#....o#',
    '#.#.###########.#.#',
    '#.#.............#.#',
    '#.##.#.##-##.#.##.#',
    '#....#.#GGG#.#....#',
    '#.##.#.#####.#.##.#',
    '#.#.............#.#',
    '#.#.###.###.###.#.#',
    '#.....#.....#.....#',
    '###.#.###.###.#.###',
    '#...#....P....#...#',
    '#.#####.###.#####.#',
    '#o..#...###...#..o#',
    '#.#.#.#######.#.#.#',
    '#.................#',
    '###################',
  ], [
    '###################',
    '#.....#.....#.....#',
    '#.###.#.###.#.###.#',
    '#.#o....###....o#.#',
    '#.#.###########.#.#',
    '#.................#',
    '###.##.#####.##.###',
    ' ...##.......##... ',
    '#.#.##.##-##.##.#.#',
    '#.#....#GGG#....#.#',
    '#.####.#####.####.#',
    '#....#.......#....#',
    '#.##.###.#.###.##.#',
    '#..#.....#.....#..#',
    '##.#.###.#.###.#.##',
    '#........P........#',
    '#.###.#######.###.#',
    '#.#o....###....o#.#',
    '#.#.###.###.###.#.#',
    '#.................#',
    '###################',
  ]];
  const COLS = MAP[0].length; const ROWS = MAP.length;
  const wrap = (x) => (x + COLS) % COLS;
  const open = (x, y, map = MAP) => y >= 0 && y < ROWS && !'#-'.includes(map[y][wrap(x)]);
  const catCan = (cat, d, map) => { const x = cat.x + DIRS[d][0]; const y = cat.y + DIRS[d][1]; return open(x, y, map) || (d === 'up' && map[y] && map[y][wrap(x)] === '-'); };
  const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

  /* 고양이가 갈림길에서 고르는 방향. 되돌아가기는 막다른 길에서만 */
  function choose(cat, target, flee, map = MAP) {
    let ways = Object.keys(DIRS).filter((d) => catCan(cat, d, map));
    if (ways.length > 1) ways = ways.filter((d) => d !== OPP[cat.dir]);
    const dist = (d) => (cat.x + DIRS[d][0] - target[0]) ** 2 + (cat.y + DIRS[d][1] - target[1]) ** 2;
    return ways.sort((a, b) => (flee ? dist(b) - dist(a) : dist(a) - dist(b)))[0];
  }
  Arcade.logic.maze = { MAP, MAPS, COLS, ROWS, open, wrap, choose };

  Arcade.register({
    id: 'maze', title: '콩 먹는 병아리', kind: 'action', players: 1, best: 'max', swipe: true, pad: 'cross',
    desc: '고양이를 피해 콩을 다 먹어요', how: '방향키나 화면 밀기로 세 가지 미로의 콩을 다 먹어요. 고추를 먹으면 잠깐 고양이를 잡을 수 있어요. 가운데에 잠깐 나타나는 과일은 100점이에요!',
    mount(ctx) {
      const U = 26; const { g } = ctx.canvas(COLS * U, ROWS * U);
      const fx = Arcade.fx();
      let map = MAP; let elapsed = 0; let ended = false;
      let fruit = 0; let nextFruit = 0;
      let n = 1; let lives = 3; let score = 0; let beans; let left; let hot = 0; let combo = 0; let hen; let cats; let want = null; let ready = 1.2; let t = 0;
      const place = () => {
        const homes = [];
        map.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'P') hen = { x, y, dir: 'left', p: 0, moving: false }; if (c === 'G') homes.push([x, y]); }));
        cats = homes.map(([x, y], i) => ({ x, y, dir: 'up', p: 0, home: [x, y], tint: [C.red, C.sky, C.pink][i], wait: (n === 1 ? [2, 9, 17] : [0, 3, 6])[i], i }));
        want = null; hot = 0; ready = 1.2;
      };
      const fill = () => {
        map = MAPS[(n - 1) % MAPS.length];
        beans = map.map((r) => [...r]);
        left = beans.flat().filter((c) => c === '.' || c === 'o').length;
        fruit = 0; nextFruit = 14;
      };
      const hud = () => { ctx.score(score); ctx.info(`${n}판 · 목숨 ${'♥'.repeat(lives)}`); };
      /* 칸에서 칸으로 p(0~1)만큼 움직인다 */
      const walk = (a, amount, atCell) => {
        while (amount > 0) {
          if (a.p === 0 && !atCell(a)) return;
          const s = Math.min(1 - a.p, amount); a.p += s; amount -= s;
          if (a.p >= 0.9999) { a.x = wrap(a.x + DIRS[a.dir][0]); a.y += DIRS[a.dir][1]; a.p = 0; if (a === hen) eat(); }
        }
      };
      const can = (a, d) => open(a.x + DIRS[d][0], a.y + DIRS[d][1], map);
      const eat = () => {
        const x = (hen.x + 0.5) * U; const y = (hen.y + 0.5) * U;
        const gotFruit = fruit > 0 && hen.x === 9 && hen.y === 11;
        if (gotFruit) {
          fruit = 0; score += 100; ctx.sfx('gold');
          fx.burst(x, y, [C.pink, C.yellow]); fx.text(x, y - 14, '+100', C.yellow, 24);
          hud();
        }
        const c = beans[hen.y][hen.x]; if (c !== '.' && c !== 'o') return;
        beans[hen.y][hen.x] = ' '; left--; score += c === 'o' ? 50 : 10;
        if (c === 'o') {
          hot = Math.max(3, 8.6 - n * 0.8); combo = 0;
          cats.forEach((cat) => { cat.brave = false; });
          ctx.sfx('power'); fx.burst(x, y, [C.orange, C.red], 12, 82);
        } else {
          if (!gotFruit) ctx.sfx('move');
          fx.burst(x, y, C.chalk, 2, 28);
        }
        hud();
      };
      const pos = (a) => [a.x + DIRS[a.dir][0] * a.p, a.y + DIRS[a.dir][1] * a.p];
      const target = (cat) => {
        const [dx, dy] = DIRS[hen.dir];
        if (cat.i === 1) return [hen.x + dx * 4, hen.y + dy * 4];
        if (cat.i === 2 && Math.hypot(cat.x - hen.x, cat.y - hen.y) < 5) return [1, ROWS - 2];
        return [hen.x, hen.y];
      };
      const box = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
      const hedge = (x, y) => {
        const a = x * U; const b = y * U;
        const leaf = (x * 7 + y * 11) % 5;
        box(C.deep, a, b, U, U);
        box(C.board, a + 1, b + 2, 24, 20);
        box(C.line, a + 4, b + 1, 18, 16);
        box(C.line, a + 1, b + 5, 24, 8);
        box('#48987c', a + 3 + leaf * 3, b + 4, 6, 4);
        box('#48987c', a + 9 + leaf * 3, b + 8, 3, 3);
        box(C.board, a + 15 - leaf, b + 14, 5, 4);
        if (map[y + 1]?.[x] !== '#') box(C.ink, a, b + 24, U, 2);
      };
      const food = (c, x, y) => {
        if (c === '.') {
          box(C.orange, x - 5, y - 2, 10, 5); box(C.orange, x - 3, y + 3, 6, 2);
          box(C.chalk, x - 5, y - 2, 7, 4); box(C.chalk, x - 3, y - 4, 6, 3);
          box(C.chalk, x + 2, y - 1, 3, 3); box(C.yellow, x - 3, y + 1, 3, 2);
        } else if (c === 'o') {
          y += Math.round(1.5 * Math.sin(t * 6));
          box(C.mint, x + 2, y - 10, 3, 6); box(C.mint, x - 1, y - 7, 8, 3);
          box('#b64031', x - 2, y - 4, 9, 8); box(C.red, x - 3, y - 4, 8, 9);
          box(C.red, x - 6, y + 3, 9, 4); box(C.red, x - 9, y + 6, 6, 2);
          box(C.chalk, x - 2, y - 2, 2, 4);
        } else if (c === '-') {
          box(C.pink, x - 13, y - 2, 26, 4);
          for (let i = -10; i <= 10; i += 5) box(C.chalk, x + i, y - 3, 2, 6);
        }
      };
      const peach = () => {
        const x = 9.5 * U; const y = 11.5 * U + Math.round(2 * Math.sin(t * 5));
        box(C.mint, x, y - 9, 6, 4); box(C.mint, x + 4, y - 12, 5, 4);
        box(C.red, x - 10, y - 3, 20, 10); box(C.red, x - 6, y + 7, 12, 3);
        box(C.pink, x - 8, y - 6, 7, 13); box(C.pink, x + 1, y - 6, 7, 11);
        box(C.chalk, x - 6, y - 4, 3, 4);
        box(C.yellow, x - 11, y + 12, Math.ceil(22 * fruit / 10), 2);
      };
      // 오른쪽을 기준으로 그린 뒤 왼쪽으로 갈 때만 뒤집는다.
      const chick = (dir, step) => {
        const side = dir === 'left' || dir === 'right';
        box(C.orange, -7, 8 + step, 6, 3); box(C.orange, 2, 8 - step, 6, 3);
        box(C.ink, -10, -7, 20, 16); box(C.ink, -7, -10, 14, 20);
        box(C.orange, -8, -5, 16, 13); box(C.yellow, -8, -6, 16, 12);
        box(C.yellow, -6, -9, 12, 16); box(C.yellow, -3, -12, 4, 4);
        box(C.chalk, -5, -8, 6, 2);
        if (dir !== 'up') {
          box(C.ink, side ? 3 : -5, -5, 3, 4);
          if (!side) box(C.ink, 2, -5, 3, 4);
          box(C.red, side ? 7 : -3, side ? -2 : 1, 6, 4);
          box(C.orange, side ? 7 : -4, side ? -2 : 1, 7, 2);
          box(C.pink, side ? 1 : -7, 0, 3, 2);
        } else {
          box(C.orange, -3, 4, 6, 3); box(C.chalk, -2, 3, 4, 2);
        }
        box(C.orange, -10, 1 + step, side ? 8 : 4, 5);
        box(C.yellow, -10, step, side ? 7 : 4, 4);
        if (!side) box(C.orange, 6, 1 - step, 4, 5);
      };
      const catFace = (cat, step) => {
        const scared = hot > 0 && !cat.brave;
        const tint = scared ? (hot < 2 && Math.floor(t * 8) % 2 ? C.chalk : C.violet) : cat.tint;
        const [dx, dy] = DIRS[cat.dir];
        box(C.ink, -12, -6, 24, 14); box(C.ink, -9, -8, 18, 18);
        for (const sign of [-1, 1]) {
          const ear = sign * 7;
          box(C.ink, ear - 4, -12, 8, 9);
          box(tint, ear - 3, scared ? -8 : -11, 6, 9);
          box(C.ink, ear - 1, -8, 2, 3);
          box(tint, sign * 5 - 3, 7 + step * sign, 6, 4);
        }
        box(tint, -10, -5, 20, 11); box(tint, -7, -7, 14, 15);
        box(C.chalk, -6, 3, 12, 4);
        if (scared) {
          for (const sign of [-1, 1]) {
            box(C.ink, sign * 5 - 2, -3, 4, 5); box(C.ink, sign * 3 - 1, -5, 3, 2);
          }
          box(C.ink, -4, 5, 8, 2); box(C.ink, -2, 3, 4, 2);
          box(C.sky, 8, -8, 3, 5);
        } else {
          for (const eye of [-5, 5]) {
            box(C.chalk, eye - 3, -4, 6, 6);
            box(C.ink, eye - 2 + Math.abs(dx) * 2, -3 + dy * 2, 3, 4);
          }
          box(C.ink, -2, 2, 4, 2); box(C.ink, -1, 4, 2, 2);
        }
      };
      const actor = (a) => {
        const [x, y] = pos(a);
        const step = (a === hen ? a.moving : a.wait <= 0) ? (Math.floor(t * 9) % 2 ? 1 : -1) : 0;
        const paint = (col) => {
          g.save(); g.translate(Math.round((col + 0.5) * U), Math.round((y + 0.5) * U) + Math.min(0, step));
          if (a.dir === 'left') g.scale(-1, 1);
          if (a === hen) chick(a.dir, step); else catFace(a, step);
          g.restore();
        };
        paint(x);
        if (x < 0) paint(x + COLS);
        if (x > COLS - 1) paint(x - COLS);
      };
      const draw = () => {
        box(C.ink, 0, 0, COLS * U, ROWS * U);
        g.save(); g.translate(...fx.offset());
        for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
          const c = beans[y][x];
          if (c === '#') hedge(x, y);
          else if (fruit > 0 && x === 9 && y === 11) peach();
          else food(c, x * U + 13, y * U + 13);
        }
        cats.forEach(actor); actor(hen);
        if (ready > 0) {
          box(C.ink, 6.5 * U, 10.8 * U, 6 * U, 36);
          g.fillStyle = C.yellow; g.font = 'bold 24px Galmuri11, sans-serif'; g.textAlign = 'center';
          g.fillText(n + '판 준비!', COLS * U / 2, 11.8 * U);
        }
        fx.draw(g); g.restore();
      };
      fill(); place(); hud();
      ctx.loop((dt) => {
        if (ended) return;
        t += dt; fx.step(dt);
        if (ready > 0) { ready -= dt; draw(); return; }
        elapsed += dt;
        nextFruit -= dt; fruit = Math.max(0, fruit - dt);
        if (nextFruit <= 0) {
          fruit = 10; nextFruit = 30;
          fx.burst(9.5 * U, 11.5 * U, C.pink, 8, 64);
          if (hen.x === 9 && hen.y === 11 && !hen.p) eat();
        }
        if (hot > 0) { hot -= dt; if (hot <= 0) cats.forEach((c) => { c.brave = false; }); }
        if (want && want === OPP[hen.dir] && hen.p > 0) { // 길 중간에서도 바로 돌아선다
          hen.x = wrap(hen.x + DIRS[hen.dir][0]); hen.y += DIRS[hen.dir][1]; hen.p = 1 - hen.p; hen.dir = want; want = null;
        }
        hen.moving = true;
        walk(hen, 6.4 * dt, (a) => { if (want && can(a, want)) { a.dir = want; want = null; } a.moving = can(a, a.dir); return a.moving; });
        if (!left) {
          n++; fill(); place(); ctx.sfx('win'); hud(); draw(); return;
        }
        cats.forEach((c) => {
          if (c.wait > 0) { c.wait -= dt; return; }
          const scared = hot > 0 && !c.brave;
          const speed = Math.min(2.7 + elapsed / 24, 4 + n * 0.35, 6.3);
          walk(c, (scared ? Math.min(speed, 3.4) : speed) * dt, (a) => {
            const home = map[a.y][a.x] === 'G';
            const patrol = elapsed < 25 && !scared;
            const goal = patrol ? [[1, 1], [17, 1], [17, 19]][c.i] : target(c);
            a.dir = choose(a, home ? [9, 7] : goal, scared && !home, map);
            return true;
          });
        });
        const [hx, hy] = pos(hen);
        for (const c of cats) {
          const [x, y] = pos(c); const dx = Math.abs(x - hx);
          if (Math.hypot(Math.min(dx, COLS - dx), y - hy) > 0.65) continue;
          const px = Math.max(36, Math.min(COLS * U - 36, (hx + 0.5) * U));
          const py = (hy + 0.5) * U;
          if (hot > 0 && !c.brave) {
            const bonus = 100 * 2 ** ++combo; score += bonus;
            fx.burst(px, py, [C.sky, C.chalk]); fx.text(px, Math.max(52, py - 14), '+' + bonus, C.yellow, 24);
            Object.assign(c, { x: c.home[0], y: c.home[1], p: 0, dir: 'up', wait: 1.5, brave: true });
            ctx.sfx('clear'); hud(); continue;
          }
          fx.shake(4, 0.18); fx.burst(px, py, [C.orange, C.yellow], 16);
          lives--; hud();
          if (!lives) { ended = true; draw(); ctx.over({ title: '고양이에게 잡혔어요', score, text: `${n}판까지 갔어요` }); return; }
          ctx.sfx('boom'); place(); break;
        }
        draw();
      });
      return { key(name, down) { if (!ended && down && DIRS[name]) want = name; } };
    },
  });
})();
