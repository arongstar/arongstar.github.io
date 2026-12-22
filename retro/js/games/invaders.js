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
  Arcade.logic.invaders = { wave, march, SIZE, SHIP_Y, W };

  Arcade.register({
    id: 'invaders', title: '우주 방어대', kind: 'action', players: 1, best: 'max', pad: 'lra',
    desc: '내려오는 외계인을 막아요', how: '←→로 움직이고 스페이스로 쏴요. 화면을 누르고 끌면 움직이면서 자동으로 쏴요.',
    mount(ctx) {
      const { g, at, el } = ctx.canvas(W, H);
      const held = {}; let n = 1; let w = wave(1); let x = W / 2; let shots = []; let bombs = []; let cool = 0; let lives = 3; let score = 0; let safe = 0; let target = null; let t = 0; let fire = false; // 짧게 눌러도 한 발은 나간다
      const stars = Array.from({ length: 40 }, () => [Math.random() * W, Math.random() * H, Math.random() < 0.3 ? 3 : 2]);
      const hud = () => { ctx.score(score); ctx.info(`${n}번째 침공 · 목숨 ${'♥'.repeat(lives)}`); };
      el.addEventListener('pointerdown', (e) => { target = at(e).x; fire = true; try { el.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ } });
      el.addEventListener('pointermove', (e) => { if (target !== null) target = at(e).x; });
      for (const type of ['pointerup', 'pointercancel']) el.addEventListener(type, () => { target = null; });
      const near = (a, bx, by, pad) => bx > a.x - pad && bx < a.x + SIZE + pad && by > a.y - pad && by < a.y + SIZE + pad;
      hud();
      ctx.loop((dt) => {
        t += dt; cool -= dt; safe -= dt;
        if (held.left) x -= 260 * dt; if (held.right) x += 260 * dt;
        if (target !== null) x += Math.max(-340 * dt, Math.min(340 * dt, target - x));
        x = Math.max(18, Math.min(W - 18, x));
        if ((fire || held.a || target !== null) && cool <= 0) { fire = false; shots.push({ x, y: SHIP_Y - 8 }); cool = 0.38; ctx.sfx('shoot'); }
        const landed = march(w, dt);
        shots.forEach((s) => { s.y -= 460 * dt; }); bombs.forEach((b) => { b.y += (150 + n * 12) * dt; });
        shots = shots.filter((s) => {
          const i = w.foes.findIndex((f) => near(f, s.x, s.y, 2));
          if (i < 0) return s.y > -10;
          score += 10 + (4 - Math.min(w.foes[i].row, 4)) * 5; w.foes.splice(i, 1); ctx.sfx('hit'); hud(); return false;
        });
        if (w.foes.length && bombs.length < 2 + n && Math.random() < dt * (0.7 + n * 0.2)) {
          const f = w.foes[Math.floor(Math.random() * w.foes.length)]; bombs.push({ x: f.x + SIZE / 2, y: f.y + SIZE });
        }
        let hurt = false;
        bombs = bombs.filter((b) => { if (safe <= 0 && !hurt && Math.abs(b.x - x) < 17 && Math.abs(b.y - SHIP_Y - 8) < 14) { hurt = true; return false; } return b.y < H + 10; });
        if (hurt) { lives--; safe = 1.6; bombs = []; ctx.sfx('boom'); hud(); }
        if (landed || !lives) { ctx.over({ title: landed ? '외계인이 착륙했어요' : '우주선이 부서졌어요', score, text: `${n}번째 침공까지 막았어요` }); return; }
        if (!w.foes.length) { n++; w = wave(n); shots = []; bombs = []; score += 100; ctx.sfx('clear'); hud(); }

        g.fillStyle = C.ink; g.fillRect(0, 0, W, H);
        g.fillStyle = '#4d7467'; stars.forEach(([a, b, s]) => g.fillRect(a, b, s, s));
        const tints = [C.pink, C.violet, C.sky, C.mint, C.orange];
        w.foes.forEach((f) => Arcade.drawSprite(g, 'invaders', f.x, f.y + (Math.floor(t * 2) % 2) * 2, SIZE, tints[f.row]));
        g.fillStyle = C.yellow; shots.forEach((s) => g.fillRect(s.x - 2, s.y - 8, 4, 12));
        g.fillStyle = C.red; bombs.forEach((b) => g.fillRect(b.x - 3, b.y - 6, 6, 12));
        if (safe <= 0 || Math.floor(t * 12) % 2) {
          g.fillStyle = C.chalk; g.fillRect(x - 17, SHIP_Y + 6, 34, 12); g.fillRect(x - 10, SHIP_Y, 20, 8); g.fillStyle = C.red; g.fillRect(x - 3, SHIP_Y - 8, 6, 12);
        }
      });
      return { key(name, down) { held[name] = down; if (down && name === 'a') fire = true; } };
    },
  });
})();
