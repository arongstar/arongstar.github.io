(function () {
  'use strict';
  const { colors: C } = Arcade;
  const W = 560; const H = 400; const PH = 76; const PW = 12; const R = 7; const GOAL = 7;
  const LX = 22; const RX = W - 22 - PW;

  /* 규칙: 공을 dt만큼 움직이고 'hit' | 'wall' | 'left' | 'right'(점수 낸 쪽) | null */
  function step(b, ly, ry, dt) {
    const px = b.x; b.x += b.vx * dt; b.y += b.vy * dt; let r = null;
    if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy); r = 'wall'; }
    if (b.y > H - R) { b.y = H - R; b.vy = -Math.abs(b.vy); r = 'wall'; }
    const bounce = (y, dir) => {
      const speed = Math.min(Math.hypot(b.vx, b.vy) * 1.05, 720); const a = ((b.y - y) / (PH / 2 + R)) * 0.9;
      b.vx = Math.cos(a) * speed * dir; b.vy = Math.sin(a) * speed; return 'hit';
    };
    if (b.vx < 0 && px - R >= LX + PW && b.x - R < LX + PW && Math.abs(b.y - ly) < PH / 2 + R) { b.x = LX + PW + R; return bounce(ly, 1); }
    if (b.vx > 0 && px + R <= RX && b.x + R > RX && Math.abs(b.y - ry) < PH / 2 + R) { b.x = RX - R; return bounce(ry, -1); }
    if (b.x < -20) return 'right';
    if (b.x > W + 20) return 'left';
    return r;
  }
  Arcade.logic.pong = { step, W, H, PH, PW, R, LX, RX };

  Arcade.register({
    id: 'pong', title: '탁구', kind: 'action', players: 2, best: null,
    desc: '7점을 먼저 내면 이겨요', how: '화면에서 내 쪽을 위아래로 끌어요. 키보드는 왼쪽 W·S, 오른쪽 ↑·↓. 혼자 할 땐 어느 키든 돼요.',
    options: [
      { key: 'mode', label: '누구랑', values: [['ai', '컴퓨터랑'], ['two', '둘이서']], initial: 'ai' },
      { key: 'level', label: '컴퓨터 실력', values: [['easy', '쉬움'], ['normal', '보통'], ['hard', '어려움']], initial: 'normal', when: (o) => o.mode === 'ai' },
    ],
    mount(ctx) {
      const { g, at, el } = ctx.canvas(W, H);
      const two = ctx.opts.mode === 'two'; const ai = { easy: 150, normal: 220, hard: 310 }[ctx.opts.level];
      let ly = H / 2; let ry = H / 2; let a = 0; let b = 0; let wait = 1; const down = {}; const ball = {};
      const clamp = (y) => Math.max(PH / 2, Math.min(H - PH / 2, y));
      const serve = (dir) => { const t = (Math.random() - 0.5) * 0.7; Object.assign(ball, { x: W / 2, y: H / 2, vx: Math.cos(t) * 300 * dir, vy: Math.sin(t) * 300 }); wait = 0.9; };
      const hud = () => ctx.info(two ? `왼쪽 ${a} : ${b} 오른쪽` : `나 ${a} : ${b} 컴퓨터`);
      const owner = new Map(); // 손가락마다 처음 짚은 쪽 채만 움직인다
      const drag = (e) => {
        const p = at(e); const hover = e.pointerType === 'mouse' && !two;
        if (e.type === 'pointerdown') { owner.set(e.pointerId, two && p.x > W / 2 ? 'r' : 'l'); try { el.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ } }
        const side = owner.get(e.pointerId) || (hover ? 'l' : ''); if (side === 'r') ry = clamp(p.y); if (side === 'l') ly = clamp(p.y);
      };
      el.addEventListener('pointermove', drag); el.addEventListener('pointerdown', drag);
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, (e) => owner.delete(e.pointerId));
      serve(Math.random() < 0.5 ? 1 : -1); hud();
      ctx.loop((dt) => {
        const v = 380 * dt;
        if (down.KeyW || (!two && down.ArrowUp)) ly -= v; if (down.KeyS || (!two && down.ArrowDown)) ly += v;
        if (two) { if (down.ArrowUp) ry -= v; if (down.ArrowDown) ry += v; }
        else { const goal = ball.vx > 0 ? ball.y : H / 2; if (Math.abs(goal - ry) > 10) ry += Math.sign(goal - ry) * Math.min(ai * dt, Math.abs(goal - ry)); }
        ly = clamp(ly); ry = clamp(ry);
        if (wait > 0) wait -= dt;
        else for (let i = 0; i < 3; i++) {
          const r = step(ball, ly, ry, dt / 3);
          if (r === 'hit') ctx.sfx('hit'); if (r === 'wall') ctx.sfx('tick');
          if (r !== 'left' && r !== 'right') continue;
          if (r === 'left') a++; else b++; hud(); ctx.sfx('eat');
          if (a >= GOAL || b >= GOAL) {
            const won = a > b; ctx.over({ win: two || won, title: two ? `${won ? '왼쪽' : '오른쪽'}이 이겼어요!` : won ? '이겼어요!' : '컴퓨터가 이겼어요', text: `${a} : ${b}` }); return;
          }
          serve(r === 'left' ? 1 : -1); break;
        }
        g.fillStyle = C.deep; g.fillRect(0, 0, W, H);
        g.fillStyle = C.line; g.fillRect(0, 0, W, 5); g.fillRect(0, H - 5, W, 5); for (let y = 12; y < H; y += 28) g.fillRect(W / 2 - 3, y, 6, 14);
        g.font = '48px Galmuri11, sans-serif'; g.textAlign = 'center'; g.fillText(a, W / 2 - 60, 74); g.fillText(b, W / 2 + 60, 74);
        g.fillStyle = C.red; g.fillRect(LX, ly - PH / 2, PW, PH); g.fillStyle = C.sky; g.fillRect(RX, ry - PH / 2, PW, PH);
        g.fillStyle = C.yellow; g.fillRect(ball.x - R, ball.y - R, R * 2, R * 2);
      });
      return { key(name, on, code) { down[code] = on; } };
    },
  });
})();
