(function () {
  'use strict';
  const { colors: C } = Arcade;
  const solved = (b) => b.every((v, i) => v === (i + 1) % b.length);
  function move(b, n, i) {
    const hole = b.indexOf(0);
    if (!Number.isInteger(i) || i < 0 || i >= b.length || i === hole) return null;
    const horizontal = Math.floor(i / n) === Math.floor(hole / n);
    if (!horizontal && i % n !== hole % n) return null;
    const step = Math.sign(i - hole) * (horizontal ? 1 : n);
    const next = b.slice();
    for (let j = hole; j !== i; j += step) next[j] = b[j + step];
    next[i] = 0;
    return next;
  }
  function create(n, rng = Math.random) {
    // 완성된 판에서 바로 직전 수만 피하며 섞으면 언제나 거꾸로 풀 수 있다.
    let b = Array.from({ length: n * n }, (_, i) => (i + 1) % (n * n));
    let prev = -1;
    for (let k = 0; k < 12 * n * n; k++) {
      const hole = b.indexOf(0);
      const choices = [hole - n, hole + n];
      if (hole % n) choices.push(hole - 1);
      if (hole % n < n - 1) choices.push(hole + 1);
      const legal = choices.filter((i) => i >= 0 && i < b.length && i !== prev);
      b = move(b, n, legal[Math.floor(rng() * legal.length)]);
      prev = hole;
    }
    return solved(b) ? move(b, n, b.length - 2) : b;
  }
  Arcade.logic.sliding = { create, solved, move };

  Arcade.register({
    id: 'sliding', title: '숫자 밀기', kind: 'puzzle', players: 1, best: 'min', unit: '번', swipe: 'once',
    desc: '숫자를 차례대로 맞춰요',
    how: '왼쪽 위부터 숫자를 차례로 맞추면 초록색이 돼요. 빈칸과 같은 줄의 숫자를 누르면 한꺼번에 밀려요. 방향키로 밀거나 스페이스로 선택을 시작하고 한 번 더 눌러 밀어요.',
    options: [{ key: 'size', label: '크기', values: [['3', '3×3'], ['4', '4×4']], initial: '3' }],
    mount(ctx) {
      const n = Number(ctx.opts.size); const U = 480 / n;
      const { g, el, at } = ctx.canvas(480, 480);
      const x = (i) => i % n * U; const y = (i) => Math.floor(i / n) * U;
      const past = [];
      let b = create(n); let anim = null; let finish = null;
      let hover = -1; let cursor = -1; let last = 0; let swiped = false;
      const ready = () => !anim && finish === null;
      function hud() {
        const right = b.filter((v, i) => v === i + 1).length;
        ctx.info(past.length + '번 · ' + (cursor >= 0 ? '방향키로 골라요' : '제자리 ' + right + '/' + (b.length - 1)));
        undo.disabled = !ready() || !past.length;
      }
      function rect(c, left, top, w, h) { g.fillStyle = c; g.fillRect(left, top, w, h); }
      function tile(v, i, left, top) {
        const correct = v === i + 1;
        const target = cursor >= 0 ? cursor : hover;
        const focus = ready() && target === i;
        const delay = (i % n + Math.floor(i / n)) * 0.08;
        const wave = finish > delay && finish < delay + 0.36 ? Math.sin(Math.PI * (finish - delay) / 0.36) : 0;
        const face = wave > 0 ? C.yellow : correct ? C.mint : C.chalk;
        g.save(); g.translate(Math.round(left), Math.round(top - 7 * wave));
        rect(correct ? C.line : C.board, 6, 11, U - 12, U - 15);
        rect(face, 6, 6, U - 12, U - 20);
        rect(C.ink, 6, 6, 5, 5); rect(C.ink, U - 11, 6, 5, 5);
        rect(correct ? C.chalk : C.sky, 13, 12, U - 26, 5);
        if (correct) {
          for (const [a, d] of [[0, 1], [1, 2], [2, 1], [3, 0]]) rect(C.deep, U - 33 + a * 5, U - 35 + d * 5, 6, 6);
        }
        if (last === v && finish === null) rect(C.red, 16, U - 32, 10, 10);
        g.fillStyle = C.ink; g.fillText(String(v), U / 2, U / 2 - 4);
        if (focus) {
          g.strokeStyle = move(b, n, i) ? C.orange : C.red;
          g.lineWidth = 7; g.strokeRect(6, 6, U - 12, U - 12);
        }
        g.restore();
      }
      function draw() {
        rect(C.ink, 0, 0, 480, 480);
        g.font = 'bold ' + Math.round(U * 0.46) + 'px Galmuri11, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        b.forEach((v, i) => rect(C.deep, x(i) + 6, y(i) + 6, U - 12, U - 12));
        const hole = b.indexOf(0); const cx = x(hole) + U / 2; const cy = y(hole) + U / 2;
        if (finish !== null) {
          // 마지막 빈칸에 도트 별이 피어난다.
          const star = ['0001000', '0011100', '1111111', '0111110', '0111110', '0110110', '0100010'];
          const size = Math.round(U / 11 * Math.min(1, finish * 3));
          star.forEach((line, j) => [...line].forEach((c, k) => {
            if (c === '1') rect(C.yellow, cx + (k - 3.5) * size, cy + (j - 3.5) * size, size, size);
          }));
        } else if (!anim) {
          const target = cursor >= 0 ? cursor : hover;
          if (target === hole) {
            g.strokeStyle = C.sky; g.lineWidth = 6; g.strokeRect(x(hole) + 6, y(hole) + 6, U - 12, U - 12);
          }
          for (const [dx, dy] of Object.values(Arcade.DIRS)) {
            if (cx + dx * U < 0 || cx + dx * U >= 480 || cy + dy * U < 0 || cy + dy * U >= 480) continue;
            for (let k = 0; k < 3; k++) for (const sign of [-1, 1]) {
              rect(C.mint, cx - 3 + dx * (17 + k * 6) + dy * sign * k * 6,
                cy - 3 + dy * (17 + k * 6) + dx * sign * k * 6, 6, 6);
            }
          }
        }
        const t = anim ? 1 - (1 - anim.time / 0.18) ** 3 : 1;
        b.forEach((v, i) => {
          if (!v) return;
          const from = anim ? anim.before.indexOf(v) : i;
          tile(v, i, x(from) + (x(i) - x(from)) * t, y(from) + (y(i) - y(from)) * t);
        });
      }
      function slide(next, mark) {
        anim = { before: b, time: 0 }; b = next; last = mark;
        cursor = hover = -1; ctx.sfx('move'); hud(); draw();
      }
      function push(i) {
        if (!ready()) return;
        const next = move(b, n, i);
        if (!next) return;
        past.push({ b, last }); slide(next, b[i]);
      }
      function rewind() {
        if (!ready() || !past.length) return;
        const prev = past.pop(); slide(prev.b, prev.last);
      }
      const undo = ctx.tool('한 번 무르기', rewind);
      ctx.loop((dt) => {
        if (anim) {
          anim.time += dt;
          if (anim.time >= 0.18) {
            anim = null;
            if (solved(b)) { finish = 0; ctx.sfx('clear'); }
            hud();
          }
        } else if (finish !== null && finish < 1.15) {
          finish += dt;
          if (finish >= 1.15) {
            ctx.over({ win: true, title: '모두 제자리예요!', score: past.length });
            return;
          }
        } else return;
        draw();
      });
      function cell(e) {
        const p = at(e);
        return p.x >= 0 && p.y >= 0 && p.x < 480 && p.y < 480 ? Math.floor(p.y / U) * n + Math.floor(p.x / U) : -1;
      }
      el.addEventListener('pointermove', (e) => {
        if (ready() && e.pointerType === 'mouse' && hover !== cell(e)) { hover = cell(e); draw(); }
      });
      el.addEventListener('pointerleave', () => { hover = -1; draw(); });
      // 공통 틀이 밀기를 처리한 뒤 따라오는 click은 한 번 더 세지 않는다.
      el.addEventListener('pointerdown', () => { swiped = !ready(); });
      el.addEventListener('click', (e) => { if (!swiped) push(cell(e)); swiped = false; });
      hud(); draw(); ctx.fontReady(draw);
      return {
        key(name, down, code) {
          if (!down) return;
          if (code === 'swipe') swiped = true;
          if (!ready()) return;
          const hole = b.indexOf(0);
          if (name === 'b') { rewind(); return; }
          if (name === 'a') {
            if (cursor < 0) cursor = hole;
            else { push(cursor); cursor = -1; }
            hud(); draw(); return;
          }
          const d = Arcade.DIRS[name]; if (!d) return;
          const selecting = cursor >= 0 && code !== 'swipe';
          const origin = selecting ? cursor : hole;
          const dx = selecting ? d[0] : -d[0]; const dy = selecting ? d[1] : -d[1];
          const col = origin % n + dx; const row = Math.floor(origin / n) + dy;
          if (col < 0 || row < 0 || col >= n || row >= n) return;
          if (selecting) { cursor = row * n + col; draw(); }
          else push(row * n + col);
        },
      };
    },
  });
})();
