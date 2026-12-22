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
  const COLS = MAP[0].length; const ROWS = MAP.length;
  const wrap = (x) => (x + COLS) % COLS;
  const open = (x, y) => y >= 0 && y < ROWS && !'#-'.includes(MAP[y][wrap(x)]);
  const catCan = (cat, d) => { const x = cat.x + DIRS[d][0]; const y = cat.y + DIRS[d][1]; return open(x, y) || (d === 'up' && MAP[y] && MAP[y][wrap(x)] === '-'); };
  const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

  /* 고양이가 갈림길에서 고르는 방향. 되돌아가기는 막다른 길에서만 */
  function choose(cat, target, flee) {
    let ways = Object.keys(DIRS).filter((d) => catCan(cat, d));
    if (ways.length > 1) ways = ways.filter((d) => d !== OPP[cat.dir]);
    const dist = (d) => (cat.x + DIRS[d][0] - target[0]) ** 2 + (cat.y + DIRS[d][1] - target[1]) ** 2;
    return ways.sort((a, b) => (flee ? dist(b) - dist(a) : dist(a) - dist(b)))[0];
  }
  Arcade.logic.maze = { MAP, COLS, ROWS, open, wrap, choose };

  Arcade.register({
    id: 'maze', title: '콩 먹는 병아리', kind: 'action', players: 1, best: 'max', swipe: true, pad: 'cross',
    desc: '고양이를 피해 콩을 다 먹어요', how: '방향키나 화면 밀기로 움직여요. 빨간 고추를 먹으면 잠깐 고양이를 쫓을 수 있어요!',
    mount(ctx) {
      const U = 26; const { g } = ctx.canvas(COLS * U, ROWS * U);
      let n = 1; let lives = 3; let score = 0; let beans; let left; let hot = 0; let combo = 0; let hen; let cats; let want = null; let ready = 1.2; let t = 0;
      const place = () => {
        const homes = [];
        MAP.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'P') hen = { x, y, dir: 'left', p: 0, moving: false }; if (c === 'G') homes.push([x, y]); }));
        cats = homes.map(([x, y], i) => ({ x, y, dir: 'up', p: 0, home: [x, y], tint: [C.red, C.sky, C.pink][i], wait: [0, 3, 6][i], i }));
        want = null; hot = 0; ready = 1.2;
      };
      const fill = () => { beans = MAP.map((r) => [...r]); left = beans.flat().filter((c) => c === '.' || c === 'o').length; };
      const hud = () => { ctx.score(score); ctx.info(`${n}판 · 목숨 ${'♥'.repeat(lives)}`); };
      /* 칸에서 칸으로 p(0~1)만큼 움직인다 */
      const walk = (a, amount, atCell) => {
        while (amount > 0) {
          if (a.p === 0 && !atCell(a)) return;
          const s = Math.min(1 - a.p, amount); a.p += s; amount -= s;
          if (a.p >= 0.9999) { a.x = wrap(a.x + DIRS[a.dir][0]); a.y += DIRS[a.dir][1]; a.p = 0; if (a === hen) eat(); }
        }
      };
      const can = (a, d) => open(a.x + DIRS[d][0], a.y + DIRS[d][1]);
      const eat = () => {
        const c = beans[hen.y][hen.x]; if (c !== '.' && c !== 'o') return;
        beans[hen.y][hen.x] = ' '; left--; score += c === 'o' ? 50 : 10;
        if (c === 'o') { hot = Math.max(3, 7 - n * 0.6); combo = 0; ctx.sfx('eat'); } else ctx.sfx('move');
        hud();
      };
      const pos = (a) => [a.x + DIRS[a.dir][0] * a.p, a.y + DIRS[a.dir][1] * a.p];
      const target = (cat) => {
        const [dx, dy] = DIRS[hen.dir];
        if (cat.i === 1) return [hen.x + dx * 4, hen.y + dy * 4];
        if (cat.i === 2 && Math.hypot(cat.x - hen.x, cat.y - hen.y) < 5) return [1, ROWS - 2];
        return [hen.x, hen.y];
      };
      const draw = () => {
        g.fillStyle = C.ink; g.fillRect(0, 0, COLS * U, ROWS * U);
        for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
          const c = beans[y][x];
          if (c === '#') { g.fillStyle = C.board; g.fillRect(x * U, y * U, U, U); if (open(x, y + 1)) { g.fillStyle = C.line; g.fillRect(x * U, y * U + U - 5, U, 5); } }
          else if (c === '-') { g.fillStyle = C.pink; g.fillRect(x * U, y * U + 11, U, 4); }
          else if (c === '.') { g.fillStyle = C.chalk; g.fillRect(x * U + U / 2 - 2, y * U + U / 2 - 2, 5, 5); }
          else if (c === 'o' && Math.floor(t * 4) % 4) { g.fillStyle = C.red; g.fillRect(x * U + 8, y * U + 9, 10, 11); g.fillStyle = C.mint; g.fillRect(x * U + 11, y * U + 5, 4, 5); }
        }
        const [hx, hy] = pos(hen); g.save(); g.translate(hx * U + U / 2, hy * U + U / 2 + (hen.moving ? Math.sin(t * 24) : 0)); if (hen.dir === 'left') g.scale(-1, 1);
        Arcade.drawSprite(g, 'maze', -13, -13, 26); g.restore();
        cats.forEach((c) => { const [x, y] = pos(c); const scared = hot > 0 && !c.brave; Arcade.drawSprite(g, 'cat', x * U + 1, y * U + 1, 24, scared ? (hot < 2 && Math.floor(t * 8) % 2 ? C.chalk : '#5b7cff') : c.tint); });
        if (ready > 0) { g.fillStyle = C.yellow; g.font = '24px Galmuri11, sans-serif'; g.textAlign = 'center'; g.fillText('준비!', COLS * U / 2, 11.8 * U); g.textAlign = 'left'; }
      };
      fill(); place(); hud();
      ctx.loop((dt) => {
        t += dt;
        if (ready > 0) { ready -= dt; draw(); return; }
        if (hot > 0) { hot -= dt; if (hot <= 0) cats.forEach((c) => { c.brave = false; }); }
        if (want && want === OPP[hen.dir] && hen.p > 0) { // 길 중간에서도 바로 돌아선다
          hen.x = wrap(hen.x + DIRS[hen.dir][0]); hen.y += DIRS[hen.dir][1]; hen.p = 1 - hen.p; hen.dir = want; want = null;
        }
        hen.moving = true;
        walk(hen, 6.4 * dt, (a) => { if (want && can(a, want)) { a.dir = want; want = null; } a.moving = can(a, a.dir); return a.moving; });
        cats.forEach((c) => {
          if (c.wait > 0) { c.wait -= dt; return; }
          const scared = hot > 0 && !c.brave;
          walk(c, (scared ? 3.4 : Math.min(4.7 + n * 0.3, 6.3)) * dt, (a) => {
            const home = MAP[a.y][a.x] === 'G';
            a.dir = choose(a, home ? [9, 7] : c.i === 0 && Math.random() < 0.12 ? [Math.random() * COLS, Math.random() * ROWS] : target(c), scared && !home); return true;
          });
        });
        const [hx, hy] = pos(hen);
        for (const c of cats) {
          const [x, y] = pos(c); if (Math.hypot(x - hx, y - hy) > 0.65) continue;
          if (hot > 0 && !c.brave) { combo++; score += 100 * 2 ** combo; Object.assign(c, { x: c.home[0], y: c.home[1], p: 0, dir: 'up', wait: 1.5, brave: true }); ctx.sfx('clear'); hud(); continue; }
          lives--; hud();
          if (!lives) { draw(); ctx.over({ title: '고양이에게 잡혔어요', score, text: `${n}판까지 갔어요` }); return; }
          ctx.sfx('boom'); place(); break;
        }
        if (!left) { n++; fill(); place(); ctx.sfx('win'); hud(); }
        draw();
      });
      return { key(name, down) { if (down && DIRS[name]) want = name; } };
    },
  });
})();
