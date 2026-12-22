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
    desc: '7점을 먼저 내면 이겨요', how: '화면에서 내 쪽을 위아래로 끌어요. 왼쪽은 W·S, 오른쪽은 ↑·↓를 쓰고 혼자 할 땐 둘 다 돼요. 5번부터 랠리 횟수가 보여요.',
    options: [
      { key: 'mode', label: '누구랑', values: [['ai', '컴퓨터랑'], ['two', '둘이서']], initial: 'ai' },
      { key: 'level', label: '컴퓨터 실력', values: [['easy', '쉬움'], ['normal', '보통'], ['hard', '어려움']], initial: 'normal', when: (o) => o.mode === 'ai' },
    ],
    mount(ctx) {
      const { g, at, el } = ctx.canvas(W, H);
      const two = ctx.opts.mode === 'two'; const ai = { easy: 150, normal: 220, hard: 310 }[ctx.opts.level];
      const fx = Arcade.fx();
      const ball = {}, down = new Set(), owner = new Map(), trail = [];
      let ly = H / 2, ry = H / 2, a = 0, b = 0, wait = 0, serveDelay = 0, elapsed = 0;
      let rally = 0, longest = 0, leftHit = 0, rightHit = 0, aim = 0;
      let ended = false, paused = false;
      const clamp = (y) => Math.max(PH / 2, Math.min(H - PH / 2, y));
      const finalPoint = () => a >= 6 && b >= 6;
      function serve(dir) {
        const angle = (Math.random() - 0.5) * 0.7;
        const speed = 195 + Math.min(120, elapsed * 2.5);
        Object.assign(ball, { x: W / 2, y: H / 2, vx: Math.cos(angle) * speed * dir, vy: Math.sin(angle) * speed });
        serveDelay = finalPoint() ? 1.8 : Math.max(0.95, 1.72 - Math.max(0, elapsed - 20) * 0.04);
        wait = serveDelay;
        rally = 0; trail.length = 0;
        ctx.info(two ? `왼쪽 ${a} : ${b} 오른쪽` : `나 ${a} : ${b} 컴퓨터`);
      }
      function drag(e) {
        if (paused || ended) return;
        const p = at(e);
        if (e.type === 'pointerdown') {
          owner.set(e.pointerId, two && p.x > W / 2 ? 'r' : 'l');
          try { el.setPointerCapture(e.pointerId); } catch (err) { /* 이미 뗀 경우 */ }
        }
        const side = owner.get(e.pointerId) || (e.pointerType === 'mouse' && !two ? 'l' : '');
        if (side === 'r') ry = clamp(p.y);
        if (side === 'l') ly = clamp(p.y);
      }
      el.addEventListener('pointermove', drag); el.addEventListener('pointerdown', drag);
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, (e) => owner.delete(e.pointerId));

      function paddles(dt) {
        const v = 380 * dt;
        if (down.has('KeyW') || (!two && down.has('ArrowUp'))) ly -= v;
        if (down.has('KeyS') || (!two && down.has('ArrowDown'))) ly += v;
        if (two) {
          if (down.has('ArrowUp')) ry -= v;
          if (down.has('ArrowDown')) ry += v;
        } else {
          const goal = ball.vx > 0 ? ball.y + aim : H / 2;
          if (Math.abs(goal - ry) > 8) ry += Math.sign(goal - ry) * Math.min(ai * dt, Math.abs(goal - ry));
        }
        ly = clamp(ly); ry = clamp(ry);
      }
      function point(left) {
        if (left) a++; else b++;
        ctx.sfx('eat');
        if (a >= GOAL || b >= GOAL) {
          ended = true;
          const won = a > b;
          ctx.over({
            win: two || won, title: two ? `${won ? '왼쪽' : '오른쪽'}이 이겼어요!` : won ? '이겼어요!' : '컴퓨터가 이겼어요',
            text: `${a} : ${b} · 가장 긴 랠리 ${longest}번`,
          });
          return;
        }
        fx.burst(left ? 196 : 364, 66, [C.chalk, left ? C.red : C.sky], 16);
        fx.text(left ? 196 : 364, 110, '+1', C.yellow, 26);
        serve(left ? 1 : -1);
      }
      function play(dt) {
        // 이동 거리를 기준으로 꼬리를 남겨 화면 주사율과 상관없이 길이가 일정하다.
        const steps = Math.max(1, Math.ceil(Math.hypot(ball.vx, ball.vy) * dt / 5));
        for (let i = 0; i < steps; i++) {
          const last = trail[trail.length - 1];
          if (!last || Math.hypot(last.x - ball.x, last.y - ball.y) >= 5) {
            trail.push({ x: ball.x, y: ball.y });
            if (trail.length > 7) trail.shift();
          }
          const r = step(ball, ly, ry, dt / steps);
          if (r === 'hit') {
            const left = ball.vx > 0;
            if (left) {
              leftHit = 0.12;
              aim = (Math.random() - 0.5) * (22 + Math.min(32, elapsed));
            } else rightHit = 0.12;
            rally++; longest = Math.max(longest, rally);
            fx.burst(ball.x, ball.y, [left ? C.red : C.sky, C.chalk], 9, 105);
            ctx.sfx(rally % 5 === 0 ? 'power' : 'hit');
          } else if (r === 'wall') {
            fx.burst(ball.x, ball.y, C.chalk, 5, 80); ctx.sfx('tick');
          } else if (r) {
            point(r === 'left'); return;
          }
        }
      }

      function rect(color, x, y, width, height) {
        g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), width, height);
      }
      function label(value, x, y, size, color) {
        g.font = `bold ${size}px Galmuri11, sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = color; g.fillText(value, x, y);
      }
      function table() {
        rect(C.board, 0, 0, W, H);
        for (let i = 0; i < 8; i += 2) rect(C.line, i * 70, 0, 70, H);
        rect(C.chalk, 0, 0, W, 5); rect(C.chalk, 0, H - 5, W, 5);
        rect(C.chalk, 0, 0, 4, H); rect(C.chalk, W - 4, 0, 4, H);
        rect(C.chalk, 0, H / 2 - 1, W, 2);
        rect(C.deep, 272, 0, 19, H); rect(C.ink, 273, 0, 14, H);
        rect(C.line, 279, 0, 2, H);
        for (let y = 8; y < H; y += 9) rect(C.line, 273, y, 14, 2);
        for (const x of [272, 285]) rect(C.chalk, x, 0, 3, H);
        for (const y of [0, H - 12]) {
          rect(C.ink, 266, y, 28, 12); rect(C.sky, 270, y + 3, 20, 5);
        }
      }
      function card(x, value, color) {
        rect(C.deep, x - 39, 23, 78, 74);
        rect(C.ink, x - 39, 18, 78, 74);
        rect(color, x - 39, 18, 78, 5);
        for (const dx of [-39, 31]) rect(C.line, x + dx, 53, 8, 6);
        label(value, x, 59, 54, C.chalk);
      }
      function paddle(x, y, left, hit) {
        const color = left ? C.red : C.sky;
        const shade = left ? '#a73b2d' : '#387fa8';
        const top = y - PH / 2;
        const grip = left ? x - 19 : x + PW - 2;
        rect(C.ink, grip, y - 7, 21, 14);
        rect(C.orange, grip + 2, y - 5, 17, 10);
        rect(C.yellow, grip + 2, y - 5, 17, 3);
        for (let i = 5; i < 19; i += 5) rect(C.ink, grip + i, y - 4, 2, 8);
        rect(C.ink, x + 2, top - 1, PW - 4, PH + 2);
        rect(C.ink, x - 1, top + 4, PW + 2, PH - 8);
        rect(shade, x + 2, top, PW - 4, PH);
        rect(shade, x, top + 5, PW, PH - 10);
        rect(hit > 0.065 ? C.chalk : color, x + 1, top + 5, PW - 2, PH - 12);
        rect(C.chalk, left ? x + 8 : x + 2, top + 7, 2, PH - 17);
        for (let i = 15; i < PH - 8; i += 8) rect(shade, left ? x + 2 : x + 6, top + i, 3, 3);
      }
      function draw() {
        table(); card(196, a, C.red); card(364, b, C.sky);
        if (finalPoint() && !ended) {
          rect(C.ink, 176, 303, 208, 42); label('마지막 한 점!', 280, 325, 24, C.yellow);
        }
        if (rally >= 5) {
          rect(C.ink, 197, 351, 166, 36); label(`랠리 ${rally}번`, 280, 370, 22, C.chalk);
        }
        paddle(LX, ly, true, leftHit); paddle(RX, ry, false, rightHit);
        if (wait > 0 && !ended) {
          rect(C.ink, 240, 222, 80, 8);
          rect(C.yellow, 243, 224, 74 * wait / serveDelay, 4);
          const d = Math.sign(ball.vx);
          for (let i = -2; i <= 2; i++) {
            const x = 280 + d * (36 - Math.abs(i) * 4);
            rect(C.ink, x - 2, 196 + i * 4, 9, 8); rect(C.yellow, x, 198 + i * 4, 5, 4);
          }
        }
        fx.draw(g);
        trail.forEach((p, i) => {
          const s = 2 + i;
          g.globalAlpha = (i + 1) / 10;
          rect(C.yellow, p.x - s / 2, p.y - s / 2, s, s);
        });
        g.globalAlpha = 1;
        const { x, y } = ball;
        rect(C.ink, x - 5, y - 8, 10, 16); rect(C.ink, x - 8, y - 5, 16, 10);
        rect(C.orange, x - 4, y - R, 8, R * 2); rect(C.orange, x - R, y - 4, R * 2, 8);
        rect(C.yellow, x - 5, y - 5, 10, 9); rect(C.chalk, x - 4, y - 5, 5, 4);
      }
      serve(Math.random() < 0.5 ? 1 : -1); draw();
      ctx.loop((dt) => {
        if (ended) return;
        paused = false; elapsed += dt; fx.step(dt);
        leftHit -= dt; rightHit -= dt;
        paddles(dt);
        if (wait > 0) wait -= dt;
        else play(dt);
        draw();
      });
      return {
        key(name, on, code) {
          if (ended || paused) return;
          if (on) down.add(code); else down.delete(code);
        },
        pause() { paused = true; down.clear(); owner.clear(); },
      };
    },
  });
})();
