(function () {
  'use strict';
  const { colors: C } = Arcade;
  const W = 480; const H = 540; const COLS = 8; const BW = W / COLS; const BH = 24; const TOP = 48; const R = 7;
  const TINTS = [C.red, C.orange, C.yellow, C.mint, C.sky, C.violet];

  /* 규칙: 판마다 벽돌 모양이 다르다. 2는 두 번 맞아야 깨진다 */
  function level(n) {
    const rows = Math.min(4 + Math.floor((n - 1) / 2), 7);
    return Array.from({ length: rows }, (_, r) => Array.from({ length: COLS }, (_, c) => {
      const kind = (n - 1) % 6;
      if (kind === 1 && (r + c) % 2) return 0;
      if (kind === 2 && (c === 1 || c === 6)) return 0;
      if (kind === 3 && Math.abs(c - 3.5) < 1 && r > 1) return 0;
      if (kind === 4 && Math.abs(2 * c - 7) > 2 * r + 1) return 0;
      if (kind === 5 && (r === 1 || r === 4) && c > 0 && c < 7) return 0;
      return n > 1 && r === 0 ? 2 : 1;
    }));
  }
  /* 공이 닿은 벽돌과 튕길 축 */
  function hitBrick(bricks, ball) {
    for (let r = 0; r < bricks.length; r++) for (let c = 0; c < COLS; c++) {
      if (!bricks[r][c]) continue;
      const x = c * BW; const y = TOP + r * BH;
      const nx = Math.max(x, Math.min(ball.x, x + BW)); const ny = Math.max(y, Math.min(ball.y, y + BH));
      if ((ball.x - nx) ** 2 + (ball.y - ny) ** 2 > R * R) continue;
      const overX = Math.min(ball.x + R - x, x + BW - (ball.x - R)); const overY = Math.min(ball.y + R - y, y + BH - (ball.y - R));
      return { r, c, axis: overX < overY ? 'x' : 'y', side: overX < overY ? (ball.x < x + BW / 2 ? -1 : 1) : (ball.y < y + BH / 2 ? -1 : 1) };
    }
    return null;
  }
  Arcade.logic.breakout = { level, hitBrick, BW, BH, TOP, COLS };

  Arcade.register({
    id: 'breakout', title: '벽돌 깨기', kind: 'action', players: 1, best: 'max', pad: 'lr',
    desc: '공을 튕겨 벽돌을 모두 깨요', how: '마우스나 손가락, ←→로 막대를 움직여요. 스페이스나 화면을 눌러 공을 쏴요. 선물을 받으면 막대가 넓어지거나 공이 세 개가 되거나 느려져요.',
    mount(ctx) {
      const { g, at, el } = ctx.canvas(W, H);
      const fx = Arcade.fx();
      const PY = H - 34;
      const names = ['넓은 막대', '공 세 개', '느린 공'];
      const colors = [C.mint, C.pink, C.sky];
      const held = {};
      let tap = 0;
      let n = 1, lives = 3, score = 0, elapsed = 0;
      let layout = level(n), bricks = layout.map(row => row.slice());
      let balls = [], gifts = [], broken = 0, dropped = false;
      let px = W / 2, wide = 0, slow = 0, squash = 0, banner = 1.3;
      let ended = false, paused = false;
      const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
      const width = () => wide > 0 ? 164 : 112 - Math.min(24, Math.max(0, elapsed - 20) * 0.3);
      const inside = x => clamp(x, width() / 2, W - width() / 2);
      const hud = () => { ctx.score(score); ctx.info(`${n}판 · 목숨 ${'♥'.repeat(lives)}`); };
      // 속력과 방향을 분리해 감속 중에도 반사각과 효과가 끝난 뒤의 속력을 지킨다.
      function aim(ball, angle) {
        const a = clamp(angle, -1.05, 1.05);
        ball.vx = Math.sin(a);
        ball.vy = -Math.cos(a);
      }
      function addBall(x, y, angle) {
        const ball = { x, y, trail: [] };
        aim(ball, angle); balls.push(ball);
      }
      function launch() {
        if (balls.length || ended || paused) return;
        const sign = px > W / 2 ? -1 : 1;
        addBall(px, PY - R, sign * (0.21 + Math.random() * 0.16));
        ctx.sfx('tick');
      }
      function point(e) {
        if (!ended && !paused) px = inside(at(e).x);
      }
      el.addEventListener('pointermove', point);
      el.addEventListener('pointerdown', e => { point(e); launch(); });

      function collect({ type, x }) {
        if (type === 0) { wide = 12; px = inside(px); }
        if (type === 1) {
          for (const a of [-0.57, 0.57]) if (balls.length < 3) addBall(px, PY - R, a);
        }
        if (type === 2) slow = 8;
        fx.text(clamp(x, 64, W - 64), PY - 42, names[type], colors[type], 23);
        fx.burst(x, PY, [colors[type], C.chalk], 14);
        ctx.sfx('power');
      }
      function strike(ball, { r, c, axis, side }) {
        // 벽돌 밖으로 빼서 한 번에 두 겹이 깨지지 않게 한다.
        const edge = axis === 'x' ? (c + 0.5) * BW : TOP + (r + 0.5) * BH;
        ball[axis] = edge + side * ((axis === 'x' ? BW : BH) / 2 + R + 0.01);
        ball['v' + axis] = side * Math.abs(ball['v' + axis]);
        const x = (c + 0.5) * BW, y = TOP + (r + 0.5) * BH;
        score += 10;
        const gone = --bricks[r][c] === 0;
        fx.burst(x, y, [TINTS[r % TINTS.length], C.chalk], gone ? 13 : 4, gone ? 135 : 65);
        ctx.sfx(gone ? 'pop' : 'hit');
        if (gone) {
          broken++;
          if (Math.random() < 0.12 || (n <= 2 && !dropped && broken >= 6)) {
            dropped = true;
            gifts.push({ x, y, type: Math.floor(Math.random() * 3) });
          }
        }
        if (gone && bricks.every(row => row.every(v => !v))) {
          n++; score += 100; banner = 1.5;
          layout = level(n); bricks = layout.map(row => row.slice());
          broken = 0; dropped = false; balls = []; gifts = [];
          ctx.sfx('clear');
        }
        hud();
      }
      function moveBall(ball, distance) {
        ball.x += ball.vx * distance; ball.y += ball.vy * distance;
        if (ball.x < R || ball.x > W - R) {
          ball.x = clamp(ball.x, R, W - R); ball.vx *= -1;
        }
        if (ball.y < R) { ball.y = R; ball.vy = Math.abs(ball.vy); }
        const offset = (ball.x - px) / (width() / 2 + R);
        if (ball.vy > 0 && ball.y + R >= PY && ball.y < PY + 10 && Math.abs(offset) <= 1) {
          // 정중앙에 맞아도 같은 길로만 왕복하지 않는다.
          aim(ball, Math.abs(offset) < 0.1 ? Math.sign(ball.vx || 1) * 0.14 : offset * 1.05);
          ball.y = PY - R; squash = 0.14;
          fx.burst(ball.x, PY, [C.sky, C.chalk], 5, 70); ctx.sfx('move');
        }
        if (ball.y <= TOP + bricks.length * BH + R) {
          const hit = hitBrick(bricks, ball);
          if (hit) strike(ball, hit);
        }
      }
      function tick(dt) {
        banner -= dt; squash -= dt;
        // 한 프레임 사이에 눌렀다 뗀 방향키도 짧게 움직인다.
        if (held.left || held.right) px += (Number(!!held.right) - Number(!!held.left)) * 460 * dt;
        else px += tap;
        tap = 0;
        px = inside(px);
        if (!balls.length) return;
        elapsed += dt; wide -= dt; slow -= dt;
        const speed = Math.min(460, 255 + Math.max(0, elapsed - 20) * 1.25 + 14 * (n - 1));
        for (let i = balls.length - 1; i >= 0; i--) {
          const ball = balls[i];
          moveBall(ball, dt * speed * (slow > 0 ? 0.68 : 1));
          if (!balls.length) return; // 다음 판
          if (ball.y > H + R) balls.splice(i, 1);
        }
        if (!balls.length) {
          lives--; gifts = []; hud();
          fx.shake(5, 0.18); fx.burst(px, PY, [C.red, C.orange], 18); ctx.sfx('boom');
          if (!lives) ended = true;
          return;
        }
        gifts = gifts.filter(gift => {
          gift.y += dt * 146;
          if (gift.y + 15 >= PY && gift.y - 15 <= PY + 12 && Math.abs(gift.x - px) <= width() / 2 + 15) {
            collect(gift); return false;
          }
          return gift.y < H + 18;
        });
      }
      function rect(color, x, y, w, h) {
        g.fillStyle = color;
        g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
      }
      function label(value, x, y, color, size) {
        g.textAlign = 'center'; g.font = `bold ${size}px Galmuri11, sans-serif`;
        g.fillStyle = color; g.fillText(value, x, y);
      }
      function brick(hp, r, c) {
        if (!hp) return;
        const x = c * BW, y = TOP + r * BH, color = TINTS[r % TINTS.length];
        rect(C.ink, x, y, BW, BH);
        rect(color, x + 2, y + 2, 56, 20);
        rect(C.ink, x + 2, y + 2, 2, 2); rect(C.ink, x + 56, y + 20, 2, 2);
        g.globalAlpha = 0.46;
        rect(C.chalk, x + 4, y + 2, 52, 3); rect(C.chalk, x + 2, y + 5, 3, 11);
        rect(C.ink, x + 5, y + 18, 51, 4); rect(C.ink, x + 54, y + 5, 4, 13);
        g.globalAlpha = 1;
        rect(C.chalk, x + 6, y + 5, 8, 2);
        if (hp === 2) {
          for (const k of [10, 44]) {
            rect(C.ink, x + k, y + 2, 7, 20);
            rect(C.chalk, x + k + 1, y + 2, 5, 16);
            rect(C.ink, x + k + 2, y + 9, 3, 3);
          }
        } else if (layout[r][c] === 2) {
          for (const [u, v, w, h] of [[31, 2, 4, 5], [26, 6, 7, 4], [23, 9, 13, 3], [32, 12, 4, 4], [27, 15, 7, 4], [24, 18, 5, 4], [18, 12, 6, 3]]) {
            rect(C.ink, x + u, y + v, w, h);
          }
        }
      }
      function gift({ x, y, type }) {
        g.save(); g.translate(x, Math.round(y));
        const color = colors[type];
        // 양쪽 화살표가 있는 긴 상자, 공 세 개가 든 마름모, 모래시계
        const w = [21, 17, 14][type];
        for (const border of [2, 0]) {
          for (let i = 0; i < 8; i++) {
            const inset = type === 1 ? Math.abs(3.5 - i) * 3 : i === 0 || i === 7 ? 3 : 0;
            const half = w - inset + border;
            const shade = border ? C.ink : i === 0 ? C.chalk : color;
            rect(shade, -half, i * 4 - 16 - border, half * 2, 4 + border * 2);
          }
        }
        if (type === 0) {
          rect(C.ink, -15, -2, 30, 4);
          for (const d of [-1, 1]) for (let i = 0; i < 3; i++) rect(C.ink, d * (13 - i * 3) - 2, -3 - i * 2, 4, 6 + i * 4);
        } else if (type === 1) {
          for (const [a, b] of [[0, -5], [-5, 4], [5, 4]]) {
            rect(C.ink, a - 3, b - 3, 7, 7); rect(C.chalk, a - 2, b - 2, 3, 3);
          }
        } else {
          for (const d of [-1, 1]) {
            rect(C.ink, -9, d * 9 - 2, 18, 4);
            for (let i = 0; i < 4; i++) rect(C.ink, -2 - i * 2, d * i * 2 - 1, 4 + i * 4, 3);
          }
          rect(C.chalk, -4, 5, 8, 2);
        }
        g.restore();
      }
      function orb({ x, y, trail }) {
        const color = slow > 0 ? C.sky : C.yellow;
        if (trail) {
          trail.forEach(([a, b], i) => {
            g.globalAlpha = (i + 1) * 0.065;
            rect(color, a - i / 2 - 2, b - i / 2 - 2, i + 4, i + 4);
          });
          g.globalAlpha = 1;
        }
        rect(C.ink, x - 9, y - 6, 18, 12); rect(C.ink, x - 6, y - 9, 12, 18);
        rect(color, x - 7, y - 4, 14, 8); rect(color, x - 4, y - 7, 8, 14);
        rect(C.chalk, x - 4, y - 5, 6, 5);
      }
      function paddle() {
        const w = Math.round(width()), x = Math.round(px - w / 2);
        const y = PY + Math.round(5 * Math.max(0, squash) / 0.14);
        const color = wide > 0 ? C.mint : C.sky;
        rect(C.ink, x - 2, y - 2, w + 4, PY + 19 - y);
        rect(C.line, x, y, w, PY + 15 - y);
        rect(color, x, y, w, PY + 11 - y);
        rect(C.chalk, x + 4, y, w - 8, 4);
        for (const k of [x, x + w - 14]) {
          rect(C.red, k, y, 14, PY + 13 - y);
          rect(C.orange, k + 2, y, 10, 4);
        }
        for (let i = -2; i <= 2; i++) rect(C.ink, px + i * 6 - 1, y + 5, 3, 4);
      }
      function draw() {
        rect(C.ink, 0, 0, W, H);
        g.save(); g.translate(...fx.offset());
        for (let y = 18; y < H; y += 32) for (let x = 16; x < W; x += 32) rect(C.deep, x, y, 3, 3);
        for (const x of [0, W - 5]) {
          rect(C.board, x, 0, 5, H);
          for (let y = 0; y < H; y += 48) rect(C.line, x, y, 5, 16);
        }
        if (wide > 0) label(`넓은 막대 ${Math.ceil(wide)}초`, 94, 30, C.mint, 20);
        if (slow > 0) label(`느린 공 ${Math.ceil(slow)}초`, W - 94, 30, C.sky, 20);
        bricks.forEach((row, r) => row.forEach((hp, c) => brick(hp, r, c)));
        gifts.forEach(gift); paddle();
        if (!balls.length && !ended) {
          orb({ x: px, y: PY - R });
          label('누르면 출발!', W / 2, 351, C.chalk, 24);
        }
        if (banner > 0) {
          g.globalAlpha = Math.min(1, banner * 4);
          rect(C.ink, W / 2 - 62, 250, 124, 60);
          rect(C.yellow, W / 2 - 58, 254, 116, 52);
          label(`${n}판`, W / 2, 291, C.ink, 30);
          g.globalAlpha = 1;
        }
        balls.forEach(orb); fx.draw(g); g.restore();
      }
      hud(); draw();
      ctx.loop(dt => {
        if (ended) return;
        paused = false;
        fx.step(dt);
        for (const ball of balls) {
          ball.trail.push([ball.x, ball.y]);
          if (ball.trail.length > 8) ball.trail.shift();
        }
        for (let i = 0; i < 6 && !ended; i++) tick(dt / 6);
        draw();
        if (ended) ctx.over({ title: '공을 모두 놓쳤어요', score, text: `${n}판까지 갔어요` });
      });
      return {
        key(name, down) {
          if (paused || ended) return;
          if (down && (name === 'left' || name === 'right')) tap = name === 'left' ? -12 : 12;
          held[name] = down;
          if (down && (name === 'a' || name === 'up')) launch();
        },
        pause() { paused = true; tap = 0; held.left = held.right = false; },
      };
    },
  });
})();
