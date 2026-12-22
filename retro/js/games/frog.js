(function () {
  'use strict';
  const { DIRS, colors: C } = Arcade;
  const U = 40;
  // 화면 밖 네 칸까지 이어서 긴 통나무도 다 지나간 뒤 반대쪽에서 들어온다.
  const cycle = x => x - 15 * Math.floor((x + 4) / 15);

  function create(rng = Math.random) {
    let elapsed = 0;
    const lanes = Array.from({ length: 13 }, (_, y) => {
      if (y % 6 === 0) return { type: y ? 'safe' : 'goal', speed: 0, items: [] };
      const river = y < 6;
      const speed = (y % 2 ? 1 : -1) * (river ? 0.38 + y * 0.04 : 0.86 + (11 - y) * 0.13);
      const w = river ? (y % 2 ? 3.9 : 3.5) : (y === 8 || y === 10 ? 2.3 : 1.45);
      const count = river ? 3 : 2;
      const center = 5.5 + (river ? 0 : 3.75) - speed * (river ? 3.8 : (13 - y) * 0.36) + (rng() - 0.5) * 0.65;
      const items = Array.from({ length: count }, (_, i) => ({ x: cycle(center - w / 2 + i * 15 / count), w }));
      return { type: river ? 'river' : 'road', speed, items };
    });
    const base = lanes.map(l => l.speed);
    const s = { x: 5, y: 12, lives: 3, score: 0, dead: false, lanes, hop, step };
    function pace() {
      const factor = 1 + Math.min(0.9, Math.max(0, elapsed - 20) / 90) + Math.min(0.8, s.score / 1000);
      lanes.forEach((l, i) => { l.speed = base[i] * factor; });
    }
    function check() {
      const l = lanes[s.y];
      const c = s.x + 0.5;
      const pad = l.type === 'road' ? 0.18 : 0.05;
      const on = l.items.some(it => c >= it.x - pad && c <= it.x + it.w + pad);
      if (l.type === 'goal') { s.score += 100; pace(); }
      else if (l.type === 'road' ? on : l.type === 'river' && (!on || c < 0 || c >= 11)) {
        s.lives--; s.dead = !s.lives;
      } else return;
      s.x = 5; s.y = 12;
    }
    function hop(dir) {
      if (s.dead || !DIRS[dir]) return false;
      const [dx, dy] = DIRS[dir];
      const x = s.x + dx; const y = s.y + dy;
      if (x < -0.5 || x >= 10.5 || y < 0 || y > 12) return false;
      s.y = y; s.x = lanes[y].type === 'river' ? x : Math.round(x);
      check(); return true;
    }
    function step(dt) {
      if (s.dead) return;
      elapsed += dt; pace();
      s.x += lanes[s.y].type === 'river' ? lanes[s.y].speed * dt : 0;
      for (const l of lanes) for (const it of l.items) it.x = cycle(it.x + l.speed * dt);
      check();
    }
    return s;
  }
  Arcade.logic.frog = { create };

  const turtle = [
    '.....kkkk.....','....kggggk....','....kwggwk....','....kkggkk....',
    '.kk.kggggk.kk.','kggkkyyyykkggk','kggybbggbbyggk','..kygbbbbgyk..',
    '..kybggggbyk..','..kybggggbyk..','..kygbbbbgyk..','.kgybbggbbygk.',
    '.kggkyyyykggk.','..kk.kkkk.kk..'
  ];
  const ink = { k: C.ink, g: C.mint, y: C.yellow, b: C.board, w: C.chalk };
  Arcade.register({
    id: 'frog', title: '길 건너기', kind: 'action', players: 1, best: 'max', swipe: true, pad: 'cross',
    desc: '거북이와 강을 건너요', how: '방향키나 화면 밀기로 한 칸씩 뛰어요. 차를 피하고 통나무와 연잎을 타고 맨 위까지 가요. 가운데 풀밭에서 쉬어도 돼요!',
    mount(ctx) {
      const { g } = ctx.canvas(440, 520);
      const s = create(); const queue = [];
      let t = 0; let jump = 0; let dir = 'up'; let effect = null;
      const hud = () => { ctx.score(s.score); ctx.info(`건넌 횟수 ${s.score / 100} · 목숨 ${'♥'.repeat(s.lives)}`); };
      function box(color, x, y, w, h) { g.fillStyle = color; g.fillRect(x, y, w, h); }
      function car(w, color) {
        const bus = w > 80;
        for (const x of [7, w - 18]) box(C.ink, x, -17, 11, 34);
        box(C.ink, 0, -13, w, 27); box(color, 2, -11, w - 4, 23);
        box(C.chalk, 5, -11, w - 10, 3);
        box(C.deep, 8, -8, w - 22, 17);
        box(C.sky, w - 22, -6, 6, 13);
        if (bus) {
          for (let x = 10; x < w - 25; x += 12) box(C.sky, x, -6, 8, 13);
          box(C.yellow, 6, -2, w - 30, 6);
        } else box(color, 14, -8, 19, 17);
        for (const y of [-9, 5]) { box(C.chalk, w - 5, y, 5, 5); box(C.red, 0, y, 4, 5); }
      }
      function raft(w, leaves) {
        if (leaves) {
          for (let i = 0; i < 4; i++) {
            const x = i * 35;
            box(C.deep, x + 5, -14, 25, 32); box(C.deep, x, -9, 35, 22);
            box(C.mint, x + 6, -14, 23, 27); box(C.mint, x + 2, -9, 31, 17);
            box(C.board, x + 18, -2, 15, 4); box(C.board, x + 24, -6, 8, 10);
            if (i === 1) { box(C.pink, x + 4, -6, 16, 8); box(C.pink, x + 8, -10, 8, 16); box(C.yellow, x + 9, -5, 6, 6); }
          }
        } else {
          box(C.ink, 0, -14, w, 30); box(C.orange, 2, -12, w - 4, 24);
          box(C.yellow, 5, -10, w - 10, 3);
          for (let x = 16; x < w - 22; x += 32) { box(C.ink, x, 4, 17, 2); box(C.ink, x + 9, -3, 12, 2); }
          for (const x of [4, w - 12]) { box(C.yellow, x, -9, 8, 18); box(C.orange, x + 2, -5, 4, 10); }
        }
      }
      function draw() {
        s.lanes.forEach((l, y) => {
          g.save(); g.translate(0, y * U + 20);
          const river = l.type === 'river';
          if (river || l.type === 'road') {
            box(river ? C.sky : C.ink, 0, -20, 440, U);
            if (river) {
              g.globalAlpha = y % 2 ? 0.51 : 0.42; box(C.deep, 0, -20, 440, U); g.globalAlpha = 1;
              for (let i = 0; i < 15; i++) box(C.sky, (i * 31 + y * 17 + Math.sin(t * 2 + i) * 6) % 440, i * 13 % 36 - 18, 10, 2);
            } else for (let x = 6; x < 440; x += 40) box(y === 7 ? C.yellow : C.line, x, -20, 20, 3);
            l.items.forEach(it => {
              g.save(); g.translate(Math.round(it.x * U), 0);
              if (river) raft(it.w * U, y % 2 === 0);
              else {
                if (l.speed < 0) { g.translate(it.w * U, 0); g.scale(-1, 1); }
                car(it.w * U, [C.red, C.yellow, C.violet, C.yellow, C.sky][y - 7]);
              }
              g.restore();
            });
          } else {
            box(C.board, 0, -20, 440, U); box(C.mint, 0, -20, 440, 4);
            for (let x = 0; x < 440; x += 40) {
              if (!y) { box(C.chalk, x, 10, 10, 10); box(C.chalk, x + 20, 0, 10, 10); Arcade.drawSprite(g, 'star', x + 10, -17, 19); }
              else {
                box(C.line, x + 8, 4, 7, 7); box(C.line, x + 15, 1, 4, 10);
                if (x % 120 === 0) { box(C.pink, x + 6, -5, 12, 6); box(C.yellow, x + 9, -8, 6, 10); }
              }
            }
          }
          g.restore();
        });
        if (effect && effect.age >= 0) {
          const { x, y, age, win, water } = effect;
          const color = win ? C.yellow : water ? C.sky : C.red;
          for (let i = 0; i < 12; i++) {
            const r = 10 + age * 68;
            box(i % 2 ? color : C.chalk, x + Math.cos(i * Math.PI / 6) * r, y + Math.sin(i * Math.PI / 6) * r, 6, 6);
          }
          g.font = 'bold 21px Galmuri11, sans-serif'; g.textAlign = 'center';
          const px = Math.max(36, Math.min(404, x)); const py = Math.max(26, y - age * 40);
          box(C.ink, px - 34, py - 21, 68, 27); g.fillStyle = color;
          g.fillText(win ? '+100' : water ? '퐁당!' : '쿵!', px, py);
          if (!win && age < 0.32) return;
        }
        const [dx, dy] = DIRS[dir]; const p = jump / 0.13;
        const lift = Math.sin(p * Math.PI);
        const landing = effect && effect.age < 0;
        const x = (landing ? effect.x : s.x * U + 20) - dx * p * U;
        const y = (landing ? effect.y : s.y * U + 20) - dy * p * U;
        g.save(); g.globalAlpha = 0.5; box(C.ink, x - 14, y + 8, 28, 10); g.globalAlpha = 1;
        g.translate(x, y - lift * 8); g.rotate(Math.atan2(dx, -dy)); g.scale(1 + lift * 0.2, 1 + lift * 0.2);
        turtle.forEach((row, j) => {
          for (let i = 0; i < row.length; i++) if (ink[row[i]]) box(ink[row[i]], (i - 7) * 2.6, (j - 7) * 2.6, 2.85, 2.85);
        });
        g.restore();
      }
      hud();
      ctx.loop(dt => {
        t += dt; jump = Math.max(0, jump - dt);
        if (effect) {
          const before = effect.age;
          effect.age += dt;
          if (before < 0 && effect.age >= 0) { dir = 'up'; ctx.sfx(effect.win ? 'clear' : 'boom'); }
        }
        if (effect && effect.age >= 0.62) {
          effect = null;
          if (s.dead) { ctx.over({ title: '거북이가 쉬러 가요', score: s.score }); return; }
        }
        const { lives, score } = s;
        let x = s.x; let y = s.y;
        if (!jump && queue.length && (!effect || effect.age > 0.35)) {
          const next = queue.shift();
          if (s.hop(next)) {
            dir = next; jump = 0.13; x += DIRS[dir][0]; y += DIRS[dir][1]; ctx.sfx('move');
          }
        }
        s.step(dt);
        if (s.lives !== lives || s.score !== score) {
          const win = s.score !== score;
          effect = { x: x * U + 20, y: y * U + 20, water: y < 6, win, age: -jump };
          if (!jump) { dir = 'up'; ctx.sfx('boom'); }
          queue.length = 0; hud();
        }
        draw();
      });
      return { key(name, down) { if (down && DIRS[name] && queue.length < 4) queue.push(name); }, pause() { queue.length = 0; } };
    },
  });
})();
