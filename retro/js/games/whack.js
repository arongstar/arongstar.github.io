(function () {
  'use strict';
  const { colors: C, DIRS } = Arcade;
  const points = { mole: 10, gold: 30, bunny: -20 };

  function create(level, rng = Math.random) {
    const difficulty = level === 'easy' ? 0 : level === 'hard' ? 2 : 1;
    let next = 0.25, last = -1, bag = ['mole'];
    function spawn() {
      const free = [];
      s.holes.forEach((h, i) => { if (!h && i !== last) free.push(i); });
      if (!free.length) return;
      // 한 묶음마다 금두더지와 토끼가 꼭 한 번씩 나온다.
      if (!bag.length) bag = Arcade.shuffle(['mole', 'mole', 'mole', 'mole', 'gold', 'bunny'], rng);
      const ramp = Math.max(0, 1 - s.time / 10);
      const life = [2.25, 1.85, 1.35][difficulty] - ramp * [0.7, 0.8, 0.6][difficulty];
      last = free[Math.floor(rng() * free.length)];
      s.holes[last] = { kind: bag.pop(), life, duration: life };
    }
    const s = {
      time: 30, score: 0, holes: Array(9).fill(null), over: false,
      step(dt) {
        while (dt > 0 && !s.over) {
          const t = Math.min(dt, next, s.time);
          dt -= t; next -= t; s.time -= t;
          if (s.time < 1e-9) {
            s.time = 0; s.over = true; s.holes.fill(null); return;
          }
          s.holes.forEach((h, i) => {
            if (h && (h.life -= t) <= 0) s.holes[i] = null;
          });
          if (next <= 0) {
            spawn();
            next = [1.26, 1.02, 0.78][difficulty] - [0.4, 0.42, 0.32][difficulty] * Math.max(0, 1 - s.time / 10);
          }
        }
      },
      hit(i) {
        if (s.over || !s.holes[i]) return null;
        const kind = s.holes[i].kind;
        s.holes[i] = null;
        s.score = Math.max(0, s.score + points[kind]);
        return kind;
      },
    };
    return s;
  }
  Arcade.logic.whack = { create };

  Arcade.register({
    id: 'whack', title: '두더지 잡기', kind: 'action', players: 1, best: 'max', cursor: true,
    desc: '30초 동안 두더지를 톡톡!',
    how: '구멍을 누르거나 방향키로 골라 스페이스를 눌러요. 두더지는 10점, 금두더지는 30점이에요. 토끼를 때리면 20점을 잃어요!',
    options: [{ key: 'level', label: '난이도', initial: 'normal', values: [['easy', '쉬움'], ['normal', '보통'], ['hard', '어려움']] }],
    mount(ctx) {
      const { el, at, g } = ctx.canvas(450, 480);
      const s = create(ctx.opts.level), effects = Array(9).fill(null);
      let cursor = 4, seconds = 30, caught = 0;
      ctx.score(0); ctx.info('남은 시간 30초');
      function strike(i) {
        cursor = i;
        const kind = s.hit(i);
        if (kind && kind !== 'bunny') caught++;
        if (kind || !effects[i]) effects[i] = { kind, age: 0 };
        ctx.sfx(!kind ? 'tick' : kind === 'bunny' ? 'boom' : kind === 'gold' ? 'clear' : 'eat');
        ctx.score(s.score);
      }
      el.addEventListener('pointerdown', (e) => {
        const { x, y } = at(e);
        if (x >= 0 && x < 450 && y >= 30 && y < 480) strike(Math.floor(x / 150) + 3 * Math.floor((y - 30) / 150));
      });
      function rect(c, x, y, w, h) {
        g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h);
      }
      function oval(c, w, y) {
        rect(c, -w, y - 8, w * 2, 16);
        rect(c, 8 - w, y - 14, w * 2 - 16, 28);
        rect(c, 20 - w, y - 18, w * 2 - 40, 36);
      }
      function animal(kind, rise, hit) {
        const bunny = kind === 'bunny', gold = kind === 'gold';
        const fur = bunny ? C.chalk : gold ? C.yellow : '#bd6940';
        const shade = bunny ? '#e6c8ce' : gold ? C.orange : '#89412f';
        g.save(); g.beginPath(); g.rect(-60, -112, 120, 119); g.clip();
        g.translate(0, Math.round((1 - rise) * 110));
        if (hit) g.scale(1.18, 0.52);
        for (const d of [-1, 1]) {
          const x = d * 21;
          if (bunny) {
            rect(C.ink, x - 10, -104, 20, 46); rect(C.chalk, x - 6, -100, 12, 40);
            rect(C.pink, x - 3, -94, 6, 30);
          } else {
            rect(C.ink, x - 11, -68, 22, 22); rect(shade, x - 7, -64, 14, 14);
          }
        }
        rect(C.ink, -38, -49, 76, 60); rect(C.ink, -30, -60, 60, 56); rect(C.ink, -20, -68, 40, 36);
        rect(shade, -34, -46, 68, 56); rect(fur, -30, -46, 60, 46);
        rect(fur, -26, -56, 52, 30); rect(fur, -16, -64, 32, 26);
        if (gold) {
          rect(C.ink, -20, -83, 40, 22); rect(C.yellow, -16, -77, 32, 12);
          for (const x of [-16, -4, 8]) rect(C.yellow, x, -89, 8, 16);
          rect(C.red, -4, -76, 8, 8);
          Arcade.drawSprite(g, 'star', 32, -80 + 4 * Math.sin(s.time * 12), 24);
        }
        for (const d of [-1, 1]) {
          const x = d * 17;
          if (hit) {
            rect(C.ink, x - 6, -42, 12, 5); rect(C.ink, x - d * 6 - 2, -46, 5, 5);
          } else {
            rect(C.ink, x - 4, -46, 8, 13); rect(C.chalk, x - 3, -45, 3, 4);
          }
          rect(C.pink, d * 24 - 5, -30, 10, 5);
          rect(C.ink, d * 32 - 10, -10, 20, 16);
          rect(fur, d * 32 - 7, -7, 14, 12);
          rect(shade, d * 32 - 2, -2, 4, 7);
        }
        rect(bunny ? shade : C.chalk, -15, -30, 30, 17);
        rect(C.ink, -9, -35, 18, 10); rect(C.pink, -6, -34, 12, 6);
        rect(C.ink, -2, -25, 4, 6); rect(C.ink, -7, -21, 14, 3);
        if (bunny) rect(C.chalk, -4, -18, 8, 7);
        g.restore();
      }
      function drawHole(h, i) {
        g.save(); g.translate(75 + i % 3 * 150, 146 + Math.floor(i / 3) * 150);
        const fx = effects[i];
        oval(C.deep, 62, 5); oval(C.orange, 60, 0); oval(C.ink, 54, -4);
        if (h) {
          const p = Math.min(1, (h.duration - h.life) / 0.16, h.life / 0.2);
          animal(h.kind, 1 - (1 - p) ** 2, false);
        } else if (fx && fx.kind && fx.age < 0.22) {
          animal(fx.kind, Math.min(1, (0.22 - fx.age) / 0.12), true);
        }
        if (cursor === i) {
          for (const d of [-1, 1]) {
            for (const y of [-110, 22]) {
              rect(C.yellow, d > 0 ? 46 : -69, y, 23, 6);
              rect(C.yellow, d > 0 ? 63 : -69, y < 0 ? y : y - 16, 6, 22);
            }
          }
        }
        if (fx && fx.kind) {
          const p = fx.age / 0.58;
          g.globalAlpha = Math.min(1, (1 - p) * 3);
          for (const d of [-1, 1]) Arcade.drawSprite(g, 'star', d * (26 + p * 26) - 10, -52 - 40 * p, 20);
          const label = fx.kind === 'bunny' ? '-20' : '+' + points[fx.kind];
          g.font = 'bold 30px Galmuri11, sans-serif'; g.textAlign = 'center';
          g.strokeStyle = C.ink; g.lineWidth = 6;
          g.strokeText(label, 0, -52 - 32 * p);
          g.fillStyle = fx.kind === 'bunny' ? C.pink : C.yellow;
          g.fillText(label, 0, -52 - 32 * p);
        } else if (fx) {
          rect(C.chalk, -10, -8, 20, 4); rect(C.chalk, -2, -16, 4, 20);
        }
        g.restore();
      }
      function draw() {
        rect(C.board, 0, 0, 450, 480);
        for (let i = 0; i < 9; i++) {
          const x = 14 + i % 3 * 150, y = 74 + Math.floor(i / 3) * 150;
          rect(C.line, x, y, 6, 10); rect(C.line, x + 6, y - 6, 5, 12);
          rect(C.mint, x + 104, y + 14, 4, 12);
          rect(i % 2 ? C.pink : C.chalk, x + 99, y + 6, 14, 6);
          rect(C.yellow, x + 103, y + 3, 6, 12);
        }
        rect(C.deep, 0, 0, 450, 30); rect(C.ink, 10, 7, 430, 16);
        rect(s.time <= 5 ? C.red : C.yellow, 13, 10, Math.ceil(424 * s.time / 30), 10);
        s.holes.forEach(drawHole);
      }
      draw();
      ctx.loop((dt, real) => {
        s.step(real);
        effects.forEach((fx, i) => {
          if (fx && (fx.age += dt) >= (fx.kind ? 0.58 : 0.14)) effects[i] = null;
        });
        if (seconds !== Math.ceil(s.time)) {
          seconds = Math.ceil(s.time); ctx.info('남은 시간 ' + seconds + '초');
          if (seconds <= 5 && seconds) ctx.sfx('tick');
        }
        draw();
        if (s.over) ctx.over({ win: s.score > 0, title: '시간이 다 됐어요!', score: s.score, text: '두더지를 ' + caught + '마리 잡았어요.' });
      });
      return {
        key(name, down) {
          if (!down) return;
          if (name === 'a') strike(cursor);
          if (DIRS[name]) {
            const x = cursor % 3 + DIRS[name][0], y = Math.floor(cursor / 3) + DIRS[name][1];
            if (x >= 0 && x < 3 && y >= 0 && y < 3) cursor = x + 3 * y;
          }
        },
      };
    },
  });
})();
