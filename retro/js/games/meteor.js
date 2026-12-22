(function () {
  'use strict';
  const { colors: C } = Arcade;
  const W = 480; const H = 540; const TAU = 2 * Math.PI;
  const radius = [0, 12, 22, 36];
  function wrap(o) {
    o.x -= W * Math.floor(o.x / W);
    o.y -= H * Math.floor(o.y / H);
    return o;
  }
  function distance(a, b) {
    const dx = Math.abs(a.x - b.x); const dy = Math.abs(a.y - b.y);
    return Math.hypot(Math.min(dx, W - dx), Math.min(dy, H - dy));
  }
  function rock(x, y, size, angle, speed) {
    return { x, y, size, vx: speed * Math.cos(angle), vy: speed * Math.sin(angle) };
  }
  function split(r, rng = Math.random) {
    if (r.size <= 1) return [];
    const angle = Math.atan2(r.vy, r.vx) + (rng() - 0.5) * 0.8;
    const speed = Math.hypot(r.vx, r.vy) + 14;
    return [-1, 1].map(d => rock(r.x, r.y, r.size - 1, angle + d * 1.15, speed));
  }
  function wave(n, ship, rng = Math.random) {
    // 반지름이 화면의 짧은 쪽 절반보다 작아 모서리에서도 안전 거리가 유지된다.
    const count = Math.min(8, 2 + Math.floor(n / 2));
    const start = -Math.PI / 2 + (rng() - 0.5) * 0.2;
    return Array.from({ length: count }, (_, i) => {
      const a = start + TAU * i / count;
      const d = 178 + rng() * 44;
      return wrap(rock(ship.x + d * Math.cos(a), ship.y + d * Math.sin(a), 3,
        a + 2 + rng() * 0.65, 22 + Math.min(44, (n - 1) * 5) + rng() * 8));
    });
  }
  function move(o, dt) { o.x += o.vx * dt; o.y += o.vy * dt; wrap(o); }
  function create(rng = Math.random) {
    const start = () => ({ x: W / 2, y: H / 2, vx: 0, vy: 0, angle: -Math.PI / 2 });
    const ship = start();
    const s = { ship, lives: 3, score: 0, n: 1, safe: 3, rocks: wave(1, ship, rng), shots: [], step, thrust: false };
    let time = 0; let cool = 0;
    function step(dt, input, emit) {
      if (!s.lives) return;
      time += dt; cool -= dt; s.safe -= dt;
      const target = input.target;
      let aligned = true;
      s.thrust = input.up;
      if (target) {
        const dx = target.x - ship.x; const dy = target.y - ship.y;
        const a = Math.atan2(dy, dx) - ship.angle;
        const turn = Math.atan2(Math.sin(a), Math.cos(a));
        const max = 9 * dt;
        ship.angle += Math.max(-max, Math.min(max, turn));
        aligned = Math.abs(turn) < max + 0.07;
        s.thrust = aligned && Math.hypot(dx, dy) > 145;
      } else ship.angle += ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * 3.8 * dt;
      const dx = Math.cos(ship.angle); const dy = Math.sin(ship.angle);
      if (s.thrust) { ship.vx += dx * dt * 242; ship.vy += dy * dt * 242; }
      const drag = Math.min(Math.exp(-1.2 * dt), 190 / Math.max(1, Math.hypot(ship.vx, ship.vy)));
      ship.vx *= drag; ship.vy *= drag; move(ship, dt);
      if (cool <= 0 && (input.a || (target && aligned))) {
        cool = 0.17;
        s.shots.push(wrap({ x: ship.x + dx * 17, y: ship.y + dy * 17, vx: dx * 410, vy: dy * 410, life: 1.28 }));
        emit('shoot', ship);
      }
      const rate = 1 + Math.min(0.65, Math.max(0, time - 20) / 85);
      for (const r of s.rocks) move(r, dt * rate);
      s.shots = s.shots.filter(b => {
        move(b, dt); b.life -= dt;
        const i = s.rocks.findIndex(r => distance(b, r) <= radius[r.size] + 4);
        if (i < 0) return b.life > 0;
        const r = s.rocks.splice(i, 1)[0];
        s.rocks.push(...split(r, rng));
        s.score += [0, 50, 25, 10][r.size]; emit('hit', r);
        return false;
      });
      if (s.safe <= 0 && s.rocks.some(r => distance(ship, r) < radius[r.size] + 8)) {
        s.lives--; emit('boom', ship);
        Object.assign(ship, start()); s.safe = 2.6; s.thrust = false;
      }
      if (!s.rocks.length) {
        s.n++; s.rocks = wave(s.n, ship, rng); s.shots = [];
        s.score += 100; emit('clear', ship);
      }
    }
    return s;
  }
  Arcade.logic.meteor = { W, H, wrap, split, wave, create };

  Arcade.register({
    id: 'meteor', title: '운석 부수기', kind: 'action', players: 1, best: 'max', pad: 'ship',
    desc: '운석을 쏴서 잘게 쪼개요', how: '←→로 돌고 ↑로 나아가요. 스페이스를 누르면 쏴요. 화면을 누르면 그쪽으로 돌며 쏘고, 멀리 누르면 앞으로 가요!',
    mount(ctx) {
      const { g, el, at } = ctx.canvas(W, H);
      const s = create(); const held = {}; const taps = {};
      const shapes = new WeakMap();
      const stars = Array.from({ length: 108 }, () => [Math.random() * W, Math.random() * H]);
      let pointer = null; let target = null; let pending = false;
      let t = 0; let debris = []; let flash = 0; let recoil = 0;
      const hud = () => { ctx.score(s.score); ctx.info(`${s.n}판 · 목숨 ${'♥'.repeat(s.lives)}`); };
      el.addEventListener('pointerdown', e => {
        pointer = e.pointerId; target = at(e); pending = true;
        try { el.setPointerCapture(pointer); } catch (err) { /* 화면 밖 입력 */ }
      });
      el.addEventListener('pointermove', e => { if (e.pointerId === pointer) target = at(e); });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        el.addEventListener(type, e => { if (e.pointerId === pointer) { pointer = null; if (!pending) target = null; } });
      }
      function emit(name, o) {
        ctx.sfx(name);
        if (name === 'shoot') {
          pending = false; if (pointer === null) target = null;
          if (taps.a > 0) taps.a--;
          recoil = 0.07; return;
        }
        hud();
        if (name === 'clear') return;
        if (name === 'boom') { flash = 0.46; target = null; pending = false; pointer = null; }
        const count = o.size ? 6 + o.size * 4 : 32;
        for (let i = 0; i < count; i++) {
          const a = TAU * i / count; const v = 40 + Math.random() * 120;
          debris.push({ x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
            life: 0.25 + Math.random() * 0.36, color: [C.chalk, C.yellow, o.size ? C.orange : C.sky, C.red][i % 4] });
        }
      }
      function box(c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }
      function poly(color, pts) {
        g.fillStyle = color; g.beginPath();
        for (const [x, y] of pts) g.lineTo(x, y);
        g.closePath(); g.fill();
      }
      // 경계에 걸친 물체는 양쪽에 나누어 그린다.
      function copies(o, r, draw) {
        const xs = [o.x]; const ys = [o.y];
        if (o.x < r) xs.push(o.x + W); if (o.x > W - r) xs.push(o.x - W);
        if (o.y < r) ys.push(o.y + H); if (o.y > H - r) ys.push(o.y - H);
        for (const x of xs) for (const y of ys) { g.save(); g.translate(x, y); draw(o); g.restore(); }
      }
      function drawRock(r) {
        if (!shapes.has(r)) {
          shapes.set(r, Array.from({ length: 16 }, (_, i) => {
            const a = i * TAU / 16; const d = 0.76 + Math.random() * 0.31;
            return [Math.cos(a) * d, Math.sin(a) * d];
          }));
        }
        const size = radius[r.size]; const pts = shapes.get(r);
        g.scale(size, size); g.rotate(t * (r.vx > 0 ? 0.4 : -0.45) + r.vy);
        poly(C.yellow, pts);
        g.scale(0.9, 0.9); poly(C.orange, pts);
        poly(C.red, [pts[1], pts[2], pts[3], pts[4], pts[5], pts[6], [-0.16, 0.48], [0.32, 0.55]]);
        for (const [x, y, k] of [[-0.35, -0.2, 0.29], [0.37, 0.22, 0.22], [0.24, -0.5, 0.13]]) {
          g.save(); g.translate(x, y); g.scale(k, k);
          box(C.yellow, -0.7, -0.5, 1.4, 1.65);
          box(C.deep, -1, -0.55, 2, 1.1); box(C.deep, -0.63, -0.92, 1.26, 1.8);
          box(C.ink, -0.6, -0.55, 1, 0.65); g.restore();
        }
      }
      function drawShip() {
        if (s.safe > 0) {
          g.globalAlpha = 0.65 + 0.3 * Math.sin(t * 8);
          for (let i = 0; i < 20; i++) box(C.mint, 26 * Math.cos(i * TAU / 20 + t), 26 * Math.sin(i * TAU / 20 + t), 3, 3);
          g.globalAlpha = 1;
        }
        g.rotate(s.ship.angle); g.translate(-recoil * 32, 0);
        if (s.thrust) {
          const length = 28 + Math.sin(t * 52) * 6;
          poly(C.red, [[-9,-7],[-length,0],[-9,7]]);
          poly(C.yellow, [[-9,-4],[-length + 7,0],[-9,4]]);
        }
        poly(C.sky, [[10,0],[-15,-16],[-12,0],[-15,16]]);
        box(C.red, -16, -15, 8, 5); box(C.red, -16, 10, 8, 5);
        poly(C.chalk, [[20,0],[3,-7],[-11,-6],[-11,6],[3,7]]);
        box(C.deep, -4, -4, 10, 8); box(C.sky, -2, -3, 6, 4);
        if (recoil > 0) box(C.yellow, 18, -3, 6, 6);
      }
      function draw() {
        box(C.ink, 0, 0, W, H);
        stars.forEach(([x, y], i) => {
          box(C.line, x, y, 2, 2);
          if (i % 10 === 0) {
            g.globalAlpha = 0.6 + Math.sin(t * 2 + i) * 0.3;
            box(C.sky, x - 2, y, 6, 2); box(C.sky, x, y - 2, 2, 6); g.globalAlpha = 1;
          }
        });
        for (const r of s.rocks) copies(r, 42, drawRock);
        for (const b of s.shots) copies(b, 12, () => {
          g.rotate(Math.atan2(b.vy, b.vx)); box(C.orange, -11, -2, 11, 4); box(C.yellow, -5, -3, 8, 6); box(C.chalk, -2, -2, 5, 4);
        });
        for (const p of debris) {
          g.save(); g.translate(p.x, p.y); g.rotate(p.life * 12);
          const k = p.life * 16; box(p.color, -k / 2, -k / 2, k, k); g.restore();
        }
        if (s.lives) copies(s.ship, 38, drawShip);
        if (target) {
          for (const d of [-1, 1]) { box(C.mint, target.x + d * 13 - 4, target.y - 1, 8, 2); box(C.mint, target.x - 1, target.y + d * 13 - 4, 2, 8); }
        }
        if (flash > 0) { g.globalAlpha = flash * 0.5; box(C.red, 0, 0, W, H); g.globalAlpha = 1; }
      }
      hud();
      ctx.loop(dt => {
        t += dt; recoil -= dt; flash -= dt;
        for (const p of debris) { move(p, dt); p.life -= dt; }
        debris = debris.filter(p => p.life > 0);
        if (s.lives) {
          const input = { target };
          for (const name of ['left', 'right', 'up', 'a']) {
            input[name] = held[name] || taps[name] > 0;
            if (name !== 'a' && taps[name] > 0) taps[name] -= dt;
          }
          s.step(dt, input, emit);
        } else if (flash <= 0) { ctx.over({ title: '우주 탐험을 마쳤어요', score: s.score, text: `${s.n}판까지 갔어요` }); return; }
        draw();
      });
      return {
        key(name, down) {
          held[name] = down;
          if (down) {
            const pulse = name === 'a' ? 1 : name === 'up' ? 0.11 : 0.045;
            taps[name] = Math.min(3 * pulse, Math.max(0, taps[name] || 0) + pulse);
            target = null; pending = false;
          }
        },
        pause() {
          for (const name in taps) { held[name] = false; taps[name] = 0; }
          target = null; pending = false; pointer = null;
        },
      };
    },
  });
})();
