(function () {
  'use strict';
  const { colors: C } = Arcade;
  const W = 480, H = 320, ground = 260;
  const types = [
    { kind: 'water', w: 48, h: 7 },
    { kind: 'cone', w: 28, h: 32 },
    { kind: 'box', w: 36, h: 36 },
  ];

  function create(rng = Math.random) {
    let elapsed = 0, velocity = 0, held = false, next = 2.5;
    const s = {
      x: 68, w: 56, h: 70, y: 0, distance: 0, speed: 190, score: 0, lives: 3, safe: 0, dead: false,
      obstacles: [{ ...types[0], x: W }],
      jump() {
        if (s.dead || s.y || velocity) return false;
        velocity = 410; held = true; return true;
      },
      release() { held = false; },
      step(dt) {
        // 빠른 속도에서도 충돌을 건너뛰지 않도록 나눠 움직인다.
        while (dt > 0 && !s.dead) {
          const t = Math.min(dt, 1 / 120); dt -= t; elapsed += t; s.safe -= t;
          const ramp = Math.min(1, Math.max(0, (elapsed - 20) / 55));
          s.speed = 190 + Math.min(elapsed, 20) + 200 * ramp;
          const dx = s.speed * t;
          s.distance += dx; s.score = Math.floor(s.distance / 20);
          if (velocity || s.y) {
            velocity -= (held && velocity > 280 ? 500 : 1000) * t;
            s.y = Math.max(0, s.y + velocity * t);
            if (!s.y) velocity = 0;
          }
          for (const o of s.obstacles) {
            o.x -= dx;
            if (s.safe <= 0 && !o.hit && o.x < s.x + s.w && o.x + o.w > s.x && s.y < o.h) {
              o.hit = true; s.lives--; s.safe = 1.6; // 부딪힌 뒤 잠깐은 다시 다치지 않는다
              if (!s.lives) { s.dead = true; break; }
            }
          }
          while (s.obstacles.length && s.obstacles[0].x + s.obstacles[0].w < 0) s.obstacles.shift();
          next -= t;
          if (next <= 0) {
            s.obstacles.push({ ...types[Math.floor(rng() * types.length)], x: W });
            // 가장 긴 점프(약 1초) 뒤에도 착지할 여유를 둔다.
            next += 2.1 - 0.8 * ramp + rng() * 0.6;
          }
        }
      },
    };
    return s;
  }
  Arcade.logic.runner = { create };

  Arcade.register({
    id: 'runner', title: '장애물 달리기', kind: 'action', players: 1, best: 'max', pad: 'jump',
    desc: '자전거로 장애물을 넘어요',
    how: '화면이나 스페이스를 눌러 뛰어요. 길게 누르면 더 높이 뛰어요. 물웅덩이와 상자, 교통콘에 세 번 부딪히면 끝나요!',
    mount(ctx) {
      const { el, g } = ctx.canvas(W, H);
      const s = create(), held = new Set(), fx = Arcade.fx();
      let dust = 0, lastScore = -1, cleared = 0, lives = s.lives;
      const hud = () => ctx.info('목숨 ' + ('♥'.repeat(s.lives) || '0'));
      function press(id, down) {
        if (down) {
          held.add(id);
          if (s.jump()) { ctx.sfx('move'); dust = 0.24; }
        } else {
          held.delete(id);
          if (!held.size) s.release();
        }
      }
      el.addEventListener('pointerdown', (e) => {
        press(e.pointerId, true);
        try { el.setPointerCapture(e.pointerId); } catch (err) { /* 이미 뗀 경우 */ }
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        el.addEventListener(type, (e) => press(e.pointerId, false));
      }
      function rect(c, x, y, w, h) {
        g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h);
      }
      function layer(period, speed, draw) {
        for (let x = -Math.floor(s.distance * speed % period); x < W; x += period) draw(x);
      }
      function scene() {
        rect(C.sky, 0, 0, W, H);
        rect(C.yellow, 376, 28, 42, 58); rect(C.yellow, 368, 36, 58, 42);
        layer(280, 0.07, (x) => {
          rect(C.chalk, x, 66, 92, 10); rect(C.chalk, x + 14, 54, 58, 12);
          rect(C.chalk, x + 26, 44, 28, 10); rect(C.chalk, x + 174, 98, 56, 8);
          rect(C.chalk, x + 188, 90, 26, 8);
        });
        layer(240, 0.18, (x) => {
          for (let i = 0; i < 24; i++) {
            const y = 106 + Math.abs(i - 11) * 6;
            rect('#55b7be', x + i * 10, y, 10, 200 - y);
            if (i < 12) rect('#91e4de', x + i * 10, y, 10, 15);
          }
        });
        rect(C.mint, 0, 182, W, 60);
        layer(168, 0.42, (x) => {
          rect(C.board, x + 50, 160, 10, 48);
          rect(C.line, x + 26, 144, 58, 32); rect(C.line, x + 36, 130, 38, 54);
          rect(C.mint, x + 32, 144, 42, 14); rect(C.mint, x + 40, 134, 28, 14);
          rect(C.line, x + 96, 178, 64, 20); rect(C.line, x + 108, 168, 30, 12);
        });
        rect(C.chalk, 0, 214, W, 5);
        layer(52, 0.72, (x) => {
          rect(C.chalk, x, 205, 8, 28); rect(C.chalk, x + 2, 202, 4, 4);
          rect(C.line, x + 24, 227, 3, 8); rect(C.yellow, x + 22, 224, 7, 6);
        });
        rect(C.deep, 0, 236, W, H - 236); rect(C.board, 0, 240, W, 54);
        rect(C.yellow, 0, 294, W, 4);
        layer(80, 1, (x) => {
          rect(C.chalk, x, 278, 42, 5); rect(C.line, x + 60, 250, 12, 3);
          rect(C.line, x + 12, 306, 56, 5);
        });
      }
      function obstacle(o) {
        const x = Math.round(o.x), y = ground - o.h;
        rect(C.ink, x - 2, ground - 3, o.w + 4, 6);
        if (o.kind === 'water') {
          rect(C.sky, x, y + 3, 48, 6); rect(C.sky, x + 6, y, 36, 12);
          rect(C.chalk, x + 10, y + 2, 16, 3); rect(C.chalk, x + 30, y + 7, 8, 2);
        } else if (o.kind === 'cone') {
          for (let i = 0; i < 5; i++) {
            rect(C.ink, x + 9 - i * 2, y + i * 6, 10 + i * 4, 7);
            rect(i % 2 ? C.chalk : C.red, x + 11 - i * 2, y + i * 6 + 1, 6 + i * 4, 6);
          }
          rect(C.red, x, ground - 4, 28, 4);
        } else {
          rect(C.ink, x, y, 36, 36); rect(C.orange, x + 3, y + 3, 30, 30);
          rect('#a55335', x + 7, y + 7, 22, 22);
          for (let i = 0; i < 6; i++) {
            rect(C.orange, x + 6 + i * 4, y + 6 + i * 4, 5, 5);
            rect(C.orange, x + 26 - i * 4, y + 6 + i * 4, 5, 5);
          }
          rect(C.yellow, x + 3, y + 3, 30, 3);
        }
      }
      function bike() {
        const angle = s.distance / 13, pedal = angle / 2.5;
        rect(C.ink, s.x, ground, s.w, 4);
        for (let i = 0; i < 4 && dust > 0; i++) {
          rect(C.chalk, s.x - (0.24 - dust) * (90 + 45 * i), ground - 4 - i * 3, 6 * dust / 0.24, 3);
        }
        g.save(); g.translate(s.x + 28, ground - Math.round(s.y));
        function bar(c, x, y, u, v, size) {
          const n = Math.ceil(Math.hypot(u - x, v - y) / 2);
          for (let i = 0; i <= n; i++) rect(c, x + (u - x) * i / n - size / 2, y + (v - y) * i / n - size / 2, size, size);
        }
        for (const x of [-18, 18]) {
          for (let i = 0; i < 32; i++) {
            const a = i * Math.PI / 16;
            rect(C.ink, x + 12 * Math.cos(a) - 2, -16 + 12 * Math.sin(a), 4, 4);
            if (i % 8 === 0) bar(C.chalk, x, -14, x + 10 * Math.cos(angle + a), -14 + 10 * Math.sin(angle + a), 2);
          }
          rect(C.yellow, x - 2, -16, 4, 4);
        }
        const px = 7 * Math.cos(pedal), py = 7 * Math.sin(pedal);
        function leg(side, color) {
          const x = side * px, y = -15 + side * py;
          const knee = 6 + side * px / 2;
          bar(color, -8, -35, knee, y - 10, 7); bar(color, knee, y - 10, x, y, 6);
          rect(C.ink, x - 4, y, 12, 4); rect(C.chalk, x - 3, y - 3, 10, 4);
        }
        leg(-1, C.deep);
        bar(C.red, -18, -14, -8, -33, 4); bar(C.red, -18, -14, 0, -15, 4);
        bar(C.red, -8, -33, 0, -15, 4); bar(C.red, 0, -15, 13, -30, 4);
        bar(C.red, 18, -14, 12, -37, 4); rect(C.ink, 8, -39, 10, 4);
        rect(C.ink, -16, -36, 15, 5); rect(C.yellow, -4, -19, 8, 8);
        leg(1, C.violet);
        g.translate(0, Math.round(Math.sin(pedal * 2)));
        bar(C.ink, -8, -38, -2, -51, 16); bar(C.yellow, -8, -38, -2, -51, 12);
        rect(C.red, -17, -52, 10, 13); rect(C.pink, -16, -50, 7, 3);
        bar(C.orange, 1, -47, 13, -39, 6); rect(C.yellow, -2, -51, 9, 9);
        rect(C.ink, -9, -68, 23, 18); rect(C.orange, -2, -64, 15, 13);
        rect(C.orange, -5, -59, 5, 5); rect(C.ink, 8, -61, 3, 4); rect(C.pink, 4, -56, 5, 3);
        rect(C.red, -10, -69, 24, 7); rect(C.red, -6, -73, 16, 6);
        rect(C.ink, -10, -64, 29, 3); rect(C.chalk, -5, -70, 8, 3);
        g.restore();
      }
      hud();
      ctx.loop((dt) => {
        const airborne = s.y > 0;
        s.step(dt); dust -= dt;
        if (airborne && !s.y) dust = 0.2;
        if (lastScore !== s.score) { ctx.score(s.score); lastScore = s.score; }
        fx.step(dt);
        if (lives !== s.lives) {
          lives = s.lives; hud(); fx.shake(5, 0.2); fx.burst(s.x + s.w, ground - 24, [C.yellow, C.chalk, C.red], 14);
          if (!s.dead) { ctx.sfx('bad'); fx.text(s.x + 40, 150, '아야!', C.red, 24); }
        }
        g.save(); g.translate(...fx.offset());
        scene();
        for (const o of s.obstacles) {
          obstacle(o);
          if (!o.passed && o.x + o.w <= s.x) { o.passed = true; if (!o.hit) { cleared++; ctx.sfx('eat'); } }
          const lead = (o.x - s.x - s.w) / s.speed;
          if (s.speed < 210 && !s.y && lead > 0 && lead < 0.40) {
            g.font = 'bold 20px Galmuri11, sans-serif'; g.textAlign = 'center';
            rect(C.ink, 58, 144, 76, 30); g.fillStyle = C.yellow; g.fillText('뛰어요!', 96, 166);
          }
        }
        if (s.safe <= 0 || Math.floor(s.safe * 10) % 2 === 0) bike();
        fx.draw(g); g.restore();
        if (s.dead) {
          ctx.over({ title: '장애물에 걸렸어요', score: s.score, text: '장애물을 ' + cleared + '개 넘었어요!' });
        }
      });
      return {
        key(name, down) { if (name === 'a' || name === 'up') press(name, down); },
        pause() { held.clear(); s.release(); },
      };
    },
  });
})();
