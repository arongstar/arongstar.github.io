(function () {
  'use strict';
  const { colors: C } = Arcade;
  const W = 480; const H = 540; const SIZE = 30; const SHIP_Y = H - 44;

  /* 규칙 */
  function wave(n) {
    const rows = Math.min(3 + Math.floor((n - 1) / 2), 5); const foes = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < 8; c++) foes.push({ x: 30 + c * 46, y: 50 + r * 40, row: r });
    return { foes, dir: 1, speed: 22 + n * 8, total: foes.length };
  }
  /* 끝에 닿으면 한 줄 내려오고 방향을 바꾼다. 적이 줄수록 빨라진다 */
  function march(w, dt) {
    if (!w.foes.length) return false;
    const v = w.speed * (1 + 2.2 * (1 - w.foes.length / w.total)) * w.dir * dt;
    const edge = w.foes.some((f) => (w.dir > 0 ? f.x + SIZE + v > W - 8 : f.x + v < 8));
    if (edge) { w.dir *= -1; w.foes.forEach((f) => { f.y += 16; }); } else w.foes.forEach((f) => { f.x += v; });
    return w.foes.some((f) => f.y + SIZE >= SHIP_Y);
  }
  const TILE = 8, SHIELD_Y = 396, SHIELD_BOTTOM = SHIELD_Y + 5 * TILE;
  function shields() {
    const list = [];
    const arch = ['..######..', '.########.', '##########', '###....###', '##......##'];
    for (const cx of [88, 240, 392]) {
      arch.forEach((row, r) => {
        for (let i = 0; i < row.length; i++) {
          if (row[i] === '#') list.push({ x: cx + (i - 5) * TILE, y: SHIELD_Y + r * TILE, w: TILE, h: TILE });
        }
      });
    }
    return list;
  }
  function chip(list, x, y) {
    const hit = list.find((p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h);
    if (!hit) return false;
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      if (Math.abs(p.x - hit.x) + Math.abs(p.y - hit.y) <= TILE) list.splice(i, 1);
    }
    return true;
  }
  Arcade.logic.invaders = { wave, march, SIZE, SHIP_Y, W, shields, chip };

  // 같은 색이 이어진 가로줄을 미리 묶고 둘레에 한 픽셀씩 테두리를 두른다.
  const paint = { k: C.ink, w: C.chalk, y: C.yellow, o: C.orange, r: C.red, b: C.sky, d: C.board };
  function sprite(rows, size, tint, shade) {
    const runs = [];
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length;) {
        let end = x + 1;
        while (row[end] === row[x]) end++;
        if (row[x] !== '.') runs.push([x * size, y * size, (end - x) * size, row[x] === 's' ? shade : paint[row[x]] || tint]);
        x = end;
      }
    });
    return (g, x, y) => {
      x = Math.round(x); y = Math.round(y);
      g.fillStyle = C.ink;
      for (const [dx, dy, width] of runs) g.fillRect(x + dx - 1, y + dy - 1, width + 2, size + 2);
      for (const [dx, dy, width, color] of runs) {
        g.fillStyle = color; g.fillRect(x + dx, y + dy, width + 0.3, size + 0.3);
      }
    };
  }
  const tints = [C.pink, C.violet, C.sky, C.mint, C.orange];
  const shades = ['#bc6894', '#826bbf', '#438eb8', '#4ca669', '#bf6935'];
  const aliens = tints.map((color, row) => [0, 1].map((pose) => {
    const body = Arcade.sprites.invaders.slice();
    body[0] = ['..y.vv.y..', '...vvvv...', '.v.vvvv.v.', '..vvvvvv..', '....yy....'][row];
    body[2] = ['.vwvvvvvv.', '.vwvyyvvv.', '.vwvvvvwv.', '.vwvkkvvv.', '.vwyvvyvv.'][row];
    body[3] = 'vvvvvvvvvs';
    body[5] = 'svvvkkvvvs';
    body[6] = '.ssssssss.';
    if (pose) body.splice(7, 3, 'v.vv..vv.v', '.v..vv..v.', '.y..yy..y.');
    return sprite(body, 3, color, shades[row]);
  }));
  const ship = sprite([
    '......r......', '......y......', '.....www.....', '.....wbw.....',
    '..r.wwkbw.r..', '..w.wkkkw.w..', '.bwwwbbbwwwb.', '.wwwbwwwbwww.',
    'rwwbwwywwbwwr', 'rbbddwwwddbbr', 'b..kkbbbkk..b',
  ], 3);
  const bolt = sprite(['.w.', 'ywy', 'ywy', 'oyo', '.o.', '.r.'], 2);
  const bomb = sprite(['r.r', '.o.', 'ror', 'ryr', 'rwr', '.r.'], 3);
  const saucer = sprite([
    '......bbb......', '.....bwwbb.....', '....bwbbbbd....', '..yyyyyyyyyyy..',
    '.ywwyyyyyyyyoy.', 'oookoookoookooo', '..rooooooooor..', '....rrrrrrr....',
  ], 3);
  const flash = sprite(['....y....', '.o..w..o.', '..y.w.y..', '...www...', 'ywwwwwwwy', '...www...', '..y.w.y..', '.o..w..o.', '....y....'], 3);

  Arcade.register({
    id: 'invaders', title: '우주 방어대', kind: 'action', players: 1, best: 'max', pad: 'lra',
    desc: '내려오는 외계인을 막아요', how: '←→로 움직이고 스페이스로 쏘거나 화면을 꾹 누르고 끌어요. 방패는 내 총알에도 부서져요. 금빛 비행접시를 맞히면 100점이에요!',
    mount(ctx) {
      const { g, at, el } = ctx.canvas(W, H);
      const fx = Arcade.fx();
      const held = {};
      let n = 1, w = wave(n), blocks = shields(), score = 0, lives = 3;
      let x = W / 2, target = null, pointer = null, fire = false, cool = 0, safe = 0;
      let shots = [], bombs = [], flashes = [], ufo = null, nextUfo = 20, direction = 1;
      let time = 0, rest = 0, ended = false, paused = false;
      const stars = Array.from({ length: 76 }, () => [Math.random() * W, Math.random() * H, 1 + Math.floor(Math.random() * 3)]);
      const hud = () => { ctx.score(score); ctx.info(`${n}번째 침공 · 목숨 ${'♥'.repeat(lives)}`); };
      el.addEventListener('pointerdown', (e) => {
        if (paused || ended || pointer !== null) return;
        pointer = e.pointerId; target = at(e).x; fire = true;
        try { el.setPointerCapture(pointer); } catch (err) { /* 이미 뗀 경우 */ }
      });
      el.addEventListener('pointermove', (e) => { if (pointer === e.pointerId) target = at(e).x; });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        el.addEventListener(type, (e) => { if (pointer === e.pointerId) pointer = target = null; });
      }

      function explode(cx, cy, color) {
        flashes.push({ x: cx, y: cy, left: 0.12 });
        fx.burst(cx, cy, [color, C.chalk, C.yellow], 14);
      }
      // 진행 방향의 앞끝부터 조각보다 짧은 간격으로 검사한다.
      function move(p, distance, tip) {
        const steps = Math.ceil(Math.abs(distance) / TILE);
        for (let i = 0; i < steps; i++) {
          p.y += distance / steps;
          if (p.y + tip >= SHIELD_Y && p.y + tip < SHIELD_BOTTOM && chip(blocks, p.x, p.y + tip)) {
            fx.burst(p.x, p.y + tip, [C.mint, C.sky], 6, 80); ctx.sfx('tick'); return false;
          }
        }
        return true;
      }
      function battle(dt) {
        if ((fire || held.a || target !== null) && cool <= 0) {
          fire = false; shots.push({ x, y: SHIP_Y - 14 }); cool = 0.31; ctx.sfx('shoot');
        }
        const landed = march(w, dt);
        for (const f of w.foes) {
          if (f.y + SIZE < SHIELD_Y || f.y > SHIELD_BOTTOM) continue;
          blocks = blocks.filter((p) => p.x >= f.x + SIZE || p.x + p.w <= f.x || p.y >= f.y + SIZE || p.y + p.h <= f.y);
        }
        if (time >= nextUfo) {
          ufo = { x: direction > 0 ? -23 : W + 23, vx: direction * 104 };
          direction *= -1; nextUfo = time + 20; ctx.sfx('power');
        }
        if (ufo) {
          ufo.x += ufo.vx * dt;
          if (ufo.x < -24 || ufo.x > W + 24) ufo = null;
        }
        shots = shots.filter((s) => {
          if (!move(s, -460 * dt, -6)) return false;
          const i = w.foes.findIndex((f) => Math.abs(s.x - f.x - 15) < 18 && Math.abs(s.y - f.y - 15) < 21);
          if (i >= 0) {
            const [f] = w.foes.splice(i, 1);
            explode(f.x + 15, f.y + 15, tints[f.row]);
            score += 30 - f.row * 5; ctx.sfx('hit'); hud(); return false;
          }
          if (ufo && Math.abs(s.x - ufo.x) <= 25 && Math.abs(s.y - 24) <= 18) {
            explode(ufo.x, 24, C.orange);
            fx.text(Math.max(48, Math.min(W - 48, ufo.x)), 58, '+100', C.yellow, 26);
            score += 100; ufo = null; ctx.sfx('gold'); hud(); return false;
          }
          return s.y > -6;
        });
        const ramp = Math.min(1, time / 30);
        if (time > 3 && w.foes.length && bombs.length < 2 + n && Math.random() < dt * (0.35 + ramp * 0.35 + n * 0.2)) {
          const f = w.foes[Math.floor(Math.random() * w.foes.length)];
          bombs.push({ x: f.x + 15, y: f.y + SIZE });
        }
        let hurt = false;
        bombs = bombs.filter((b) => {
          if (!move(b, (110 + ramp * 40 + n * 12) * dt, 9)) return false;
          if (safe <= 0 && Math.abs(b.x - x) < 18 && Math.abs(b.y - SHIP_Y - 8) < 16) hurt = true;
          return b.y < H + 10;
        });
        if (hurt) {
          lives--; safe = 1.6; bombs = []; explode(x, SHIP_Y, C.red);
          fx.shake(4, 0.16); ctx.sfx('boom'); hud();
        }
        if (landed || !lives) {
          ended = true;
          ctx.over({ title: landed ? '외계인이 착륙했어요' : '우주선이 부서졌어요', score, text: `${n}번째 침공까지 버텼어요` });
        } else if (!w.foes.length) {
          n++; rest = 1.6; bombs = []; shots = []; ufo = null;
          score += 100; ctx.sfx('clear'); hud();
        }
      }
      function rect(color, left, top, width, height) {
        g.fillStyle = color; g.fillRect(Math.round(left), Math.round(top), width, height);
      }
      function space() {
        for (const [sx, sy, size] of stars) {
          const y = (sy + time * size * 4) % H;
          rect(size === 3 ? C.line : C.board, sx, y, size, size);
          if (size === 3 && Math.sin(sx + time * 2) > 0.92) {
            rect(C.sky, sx - 2, y + 1, 7, 1); rect(C.sky, sx + 1, y - 2, 1, 7);
          }
        }
        // 먼 고리 행성과 아래쪽 기지
        for (let i = -7; i <= 7; i++) {
          const half = Math.floor(Math.sqrt(56 - i * i)) * 6;
          rect(C.deep, 390 - half, 281 + i * 6, half * 2, 6);
          rect(C.board, 390 - half, 281 + i * 6, i < -3 ? half : 6, 6);
        }
        for (let i = -10; i <= 10; i++) rect(C.line, 387 + i * 6, 289 - i * 2, 6, 4);
        for (let i = 0; i < 30; i++) {
          const y = 526 + (i * 7 % 12);
          rect(C.deep, i * 16, y, 16, 16); rect(C.board, i * 16, y, 16, 3);
          if (i % 3 === 0) rect(C.sky, i * 16 + 4, y + 6, 4, 2);
        }
      }
      function draw() {
        rect(C.ink, 0, 0, W, H);
        g.save(); g.translate(...fx.offset()); space();
        for (const p of blocks) {
          rect(C.board, p.x, p.y, TILE, TILE);
          rect(C.mint, p.x, p.y, 7, 6); rect(C.chalk, p.x, p.y, 5, 2);
        }
        for (const f of w.foes) {
          const pose = (Math.floor(time * 2.8) + f.row) % 2;
          aliens[f.row][pose](g, f.x, f.y + Math.sin(time * 4 + f.row) * 2);
        }
        if (ufo) {
          saucer(g, ufo.x - 22, 12);
          rect(C.chalk, ufo.x - 14 + Math.floor(time * 9) % 3 * 12, 27, 4, 3);
        }
        shots.forEach((s) => bolt(g, s.x - 3, s.y - 6));
        bombs.forEach((b) => bomb(g, b.x - 4, b.y - 9));
        if (lives) {
          const y = SHIP_Y - 9 + Math.max(0, cool - 0.22) * 34;
          if (safe > 0 && Math.floor(time * 12) % 2) g.globalAlpha = 0.45;
          for (const dx of [-6, 6]) {
            rect(C.orange, x + dx - 3, y + 29, 6, 7 + Math.round(3 * Math.sin(time * 40)));
            rect(C.yellow, x + dx - 1, y + 29, 3, 5);
          }
          ship(g, x - 19, y); g.globalAlpha = 1;
        }
        flashes.forEach((p) => flash(g, p.x - 13, p.y - 13));
        fx.draw(g);
        if (rest > 0) {
          rect(C.board, 94, 224, 292, 82); rect(C.ink, 98, 228, 284, 74);
          g.textAlign = 'center'; g.font = 'bold 30px Galmuri11, sans-serif';
          g.fillStyle = C.yellow; g.fillText(`${n}번째 침공`, W / 2, 275);
          rect(C.mint, 98, 298, 284 * rest / 1.6, 4);
        }
        g.restore();
      }
      hud(); draw();
      ctx.loop((dt) => {
        if (ended) return;
        paused = false; time += dt; cool -= dt; safe -= dt; fx.step(dt);
        flashes = flashes.filter((p) => (p.left -= dt) > 0);
        if (held.left) x -= 260 * dt;
        if (held.right) x += 260 * dt;
        if (target !== null) x += Math.max(-340 * dt, Math.min(340 * dt, target - x));
        x = Math.max(20, Math.min(W - 20, x));
        if (rest > 0) {
          rest -= dt;
          if (rest <= 0) { w = wave(n); blocks = shields(); }
        } else battle(dt);
        draw();
      });
      return {
        key(name, down) {
          if (ended || paused) return;
          held[name] = down;
          if (down && name === 'a') fire = true;
        },
        pause() { paused = true; held.left = held.right = held.a = fire = false; target = pointer = null; },
      };
    },
  });
})();
