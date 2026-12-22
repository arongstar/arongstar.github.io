(function () {
  'use strict';
  const { colors: C } = Arcade;
  const W = 480; const H = 540; const COLS = 8; const BW = W / COLS; const BH = 24; const TOP = 48; const R = 7;
  const TINTS = [C.red, C.orange, C.yellow, C.mint, C.sky, C.violet];

  /* 규칙: 판마다 벽돌 모양이 다르다. 2는 두 번 맞아야 깨진다 */
  function level(n) {
    const rows = Math.min(4 + Math.floor((n - 1) / 2), 7);
    return Array.from({ length: rows }, (_, r) => Array.from({ length: COLS }, (_, c) => {
      const kind = (n - 1) % 4;
      if (kind === 1 && (r + c) % 2) return 0;
      if (kind === 2 && (c === 1 || c === 6)) return 0;
      if (kind === 3 && Math.abs(c - 3.5) < 1 && r > 1) return 0;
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
    desc: '공을 튕겨 벽돌을 모두 깨요', how: '마우스나 손가락, ←→로 막대를 움직여요. 스페이스나 화면을 누르면 공이 출발!',
    mount(ctx) {
      const { g, at, el } = ctx.canvas(W, H);
      const PY = H - 34; const PW = 88; let px = W / 2; let n = 1; let bricks = level(1); let lives = 3; let score = 0;
      const held = {}; let stuck = true; const ball = { x: 0, y: 0, vx: 0, vy: 0 };
      const inside = (x) => Math.max(PW / 2, Math.min(W - PW / 2, x));
      const speed = () => Math.min(300 + n * 25, 460);
      const hud = () => { ctx.score(score); ctx.info(`${n}판 · 목숨 ${'♥'.repeat(lives)}`); };
      const launch = () => { if (!stuck) return; stuck = false; px = inside(px); ball.x = px; ball.y = PY - R - 1; const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.8; ball.vx = Math.cos(a) * speed(); ball.vy = Math.sin(a) * speed(); ctx.sfx('tick'); };
      const point = (e) => { px = at(e).x; };
      el.addEventListener('pointermove', point);
      el.addEventListener('pointerdown', (e) => { point(e); launch(); });
      const tick = (dt) => {
        if (held.left) px -= 420 * dt; if (held.right) px += 420 * dt;
        px = inside(px);
        if (stuck) { ball.x = px; ball.y = PY - R - 1; return true; }
        ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        if (ball.x < R) { ball.x = R; ball.vx = Math.abs(ball.vx); } if (ball.x > W - R) { ball.x = W - R; ball.vx = -Math.abs(ball.vx); }
        if (ball.y < R) { ball.y = R; ball.vy = Math.abs(ball.vy); }
        if (ball.vy > 0 && ball.y + R >= PY && ball.y < PY + 14 && Math.abs(ball.x - px) < PW / 2 + R) {
          const a = -Math.PI / 2 + ((ball.x - px) / (PW / 2 + R)) * 1.05;
          ball.vx = Math.cos(a) * speed(); ball.vy = Math.sin(a) * speed(); ball.y = PY - R; ctx.sfx('move');
        }
        const h = hitBrick(bricks, ball);
        if (h) {
          ball['v' + h.axis] = h.side * Math.abs(ball['v' + h.axis]);
          bricks[h.r][h.c]--; score += 10; ctx.sfx('hit'); hud();
          if (bricks.every((row) => row.every((b) => !b))) { n++; bricks = level(n); stuck = true; score += 100; ctx.sfx('clear'); hud(); }
        }
        if (ball.y > H + 20) {
          lives--; stuck = true; hud();
          if (!lives) { ctx.over({ title: '공을 모두 놓쳤어요', score, text: `${n}판까지 갔어요` }); return false; }
          ctx.sfx('boom');
        }
        return true;
      };
      const draw = () => {
        g.fillStyle = C.ink; g.fillRect(0, 0, W, H);
        bricks.forEach((row, r) => row.forEach((b, c) => {
          if (!b) return;
          g.fillStyle = TINTS[r % TINTS.length]; g.fillRect(c * BW + 2, TOP + r * BH + 2, BW - 4, BH - 4);
          if (b > 1) { g.strokeStyle = C.chalk; g.lineWidth = 3; g.strokeRect(c * BW + 4, TOP + r * BH + 4, BW - 8, BH - 8); }
        }));
        g.fillStyle = C.chalk; g.fillRect(px - PW / 2, PY, PW, 12); g.fillStyle = C.red; g.fillRect(px - PW / 2, PY, 12, 12); g.fillRect(px + PW / 2 - 12, PY, 12, 12);
        g.fillStyle = C.yellow; g.fillRect(ball.x - R, ball.y - R, R * 2, R * 2);
        if (stuck) { g.fillStyle = C.chalk; g.font = '20px Galmuri11, sans-serif'; g.textAlign = 'center'; g.fillText('누르면 출발!', W / 2, H * 0.62); g.textAlign = 'left'; }
      };
      hud();
      ctx.loop((dt) => { for (let i = 0; i < 4; i++) if (!tick(dt / 4)) return; draw(); });
      return { key(name, down) { held[name] = down; if (down && (name === 'a' || name === 'up')) launch(); } };
    },
  });
})();
