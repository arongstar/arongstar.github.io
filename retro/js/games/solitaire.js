(function () {
  'use strict';
  const C = Arcade.colors;
  const red = s => s === 1 || s === 2;
  const top = a => a[a.length - 1];
  const columns = n => Array.from({ length: n }, () => []);
  const fits = (a, b) => a.up && b.up && a.r === b.r + 1 && red(a.s) !== red(b.s);

  function create(rng = Math.random) {
    const stock = Arcade.shuffle(Array.from({ length: 52 }, (_, k) =>
      ({ s: Math.floor(k / 13), r: k % 13 + 1, up: false })), rng);
    const waste = [], found = columns(4), tab = columns(7), history = [];
    for (let row = 0; row < 7; row++) {
      for (let i = row; i < 7; i++) {
        const c = stock.pop();
        c.up = i === row;
        tab[i].push(c);
      }
    }

    function flip(a, b, count) {
      while (count--) {
        const card = a.pop();
        card.up = !card.up;
        b.push(card);
      }
    }
    function draw() {
      if (!stock.length && !waste.length) return false;
      const [a, b, count] = stock.length ? [stock, waste, 1] : [waste, stock, waste.length];
      flip(a, b, count);
      history.push(() => flip(b, a, count));
      return true;
    }
    const pile = loc => loc.p === 'waste' ? waste : loc.p === 'tab' ? tab[loc.i] : loc.p === 'found' ? found[loc.i] : null;
    const start = from => from.p === 'tab' ? from.n : pile(from).length - 1;
    function can(from, to) {
      if (!from || !to || to.p === 'waste') return false;
      const a = pile(from), b = pile(to);
      if (!a || !b || a === b) return false;
      const n = start(from), card = a[n];
      if (!Number.isInteger(n) || !card || !card.up) return false;
      if (to.p === 'found') return n === a.length - 1 && card.s === to.i && card.r === b.length + 1;
      for (let k = n + 1; k < a.length; k++) if (!fits(a[k - 1], a[k])) return false;
      return b.length ? fits(top(b), card) : card.r === 13;
    }
    function move(from, to) {
      if (!can(from, to)) return false;
      const a = pile(from), b = pile(to), old = b.length;
      b.push(...a.splice(start(from)));
      const exposed = top(a);
      const turned = exposed && !exposed.up;
      if (turned) exposed.up = true;
      history.push(() => {
        if (turned) exposed.up = false;
        a.push(...b.splice(old));
      });
      return true;
    }
    function auto(from) {
      return found.some((_, i) => move(from, { p: 'found', i })) ||
        tab.some((_, i) => move(from, { p: 'tab', i }));
    }
    function undo() {
      if (!history.length) return false;
      history.pop()();
      return true;
    }
    const won = () => found.every(a => a.length === 13);
    return { stock, waste, found, tab, draw, can, move, auto, undo, won };
  }
  /* 눈에 보이는 수만 차례로 둬 보고, 풀리면 처음으로 되돌린다 */
  function easyWin(s) {
    const tab = i => ({ p: 'tab', i });
    const step = () => {
      const heads = s.tab.map((a, i) => ({ p: 'tab', i, n: a.length - 1 })).filter(a => a.n >= 0);
      for (const a of [...heads, { p: 'waste' }]) for (let f = 0; f < 4; f++) if (s.move(a, { p: 'found', i: f })) return true;
      for (let i = 0; i < 7; i++) {
        const n = s.tab[i].findIndex(c => c.up);
        if (n < 0 || (!n && s.tab[i][0].r === 13)) continue;
        for (let j = 0; j < 7; j++) if ((n || s.tab[j].length) && s.move({ p: 'tab', i, n }, tab(j))) return true;
      }
      return s.tab.some((_, j) => s.move({ p: 'waste' }, tab(j)));
    };
    for (let idle = 0, n = 0; !s.won() && idle < 50 && n < 600; n++) {
      if (step()) idle = 0; else { idle++; if (!s.draw()) break; }
    }
    const ok = s.won();
    while (s.undo()) { /* 처음 상태로 */ }
    return ok;
  }
  function deal(rng = Math.random) {
    let s = create(rng);
    for (let k = 0; k < 60 && !easyWin(s); k++) s = create(rng);
    return s;
  }
  Arcade.logic.solitaire = { create, deal };

  const suits = [
    ['000010000','000111000','001111100','011111110','111111111','111111111','011101110','000010000','000111000'],
    ['011000110','111101111','111111111','111111111','111111111','011111110','001111100','000111000','000010000'],
    ['000010000','000111000','001111100','011111110','111111111','011111110','001111100','000111000','000010000'],
    ['000111000','001111100','001111100','000111000','011101110','111111111','111111111','011101110','000111000'],
  ];
  const ranks = ['', 'A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  Arcade.register({
    id: 'solitaire', title: '솔리테어', kind: 'puzzle', players: 1, cursor: true, best: 'min', unit: '초',
    desc: '무늬별로 카드를 모아요',
    how: '위에는 같은 무늬를 A부터 K까지, 아래에는 빨강과 검정을 번갈아 한 수씩 작게 놓아요. 빈 줄은 K로 시작하고 왼쪽 위에서 한 장씩 뽑아요. 카드를 눌러 자동으로 옮기거나, 직접 끌거나 방향키와 스페이스로 골라 놓아요.',
    mount(ctx) {
      const s = deal();
      const W = 420, H = 525, step = 60, w = 54, h = 78, base = 104;
      const { g, el, at } = ctx.canvas(W, H);
      // 밝은 카드 위에서는 빨강을 한 톤 낮춰 숫자가 또렷하게 보이게 한다.
      g.fillStyle = C.red;
      g.fillStyle = `color-mix(in srgb, ${C.red} 78%, ${C.ink})`;
      const faceRed = g.fillStyle;
      let time = 0, ended = false, press = null, selected = null, cursor = null;
      const stock = { p: 'stock' }, waste = { p: 'waste' };
      const upper = [stock, waste, null, ...s.found.map((_, i) => ({ p: 'found', i }))];
      const column = i => ({ p: 'tab', i, n: s.tab[i].length - 1 });
      const xOf = a => (a.p === 'tab' ? a.i : a.p === 'found' ? a.i + 3 : a.p === 'stock' ? 0 : 1) * step + 3;
      const cards = a => a.p === 'tab' || a.p === 'found' ? s[a.p][a.i] : s[a.p];
      const index = a => a.p === 'tab' ? a.n : cards(a).length - 1;
      const movable = a => a && a.p !== 'stock' && cards(a)[index(a)]?.up;
      const same = (a, b) => a && b && a.p === b.p && a.i === b.i;
      // 긴 줄은 뒷면을 좁게 겹치고 숫자가 보이는 간격을 확보한다.
      function gap(a) {
        const down = a.filter(c => !c.up).length;
        return Math.min(34, Math.floor((H - base - h - 6 - down * 14) / Math.max(1, a.length - down - 1)));
      }
      function yOf(loc) {
        if (loc.p !== 'tab') return 6;
        const a = cards(loc), dy = gap(a);
        let y = base;
        for (let k = 0; k < loc.n; k++) y += a[k].up ? dy : 14;
        return y;
      }
      function hit({ x, y }, drop = false) {
        if (x < 0 || x >= W || y < 0 || y >= H) return null;
        const i = Math.floor(x / step);
        if (y < 94) return upper[i];
        const a = column(i);
        if (drop) return a;
        if (y > yOf(a) + h + 5) return null;
        while (a.n > 0 && y < yOf(a)) a.n--;
        return a;
      }

      function box(color, x, y, width, height) {
        g.fillStyle = color;
        g.fillRect(x, y, width, height);
      }
      function label(str, x, y, size, color, max) {
        g.fillStyle = color;
        g.font = 'bold ' + size + 'px Galmuri11, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(str, x, y, max);
      }
      function suit(i, x, y, u, color) {
        suits[i].forEach((row, j) => {
          for (let k = 0; k < 9; k++) if (row[k] === '1') box(color, x + k*u, y + j*u, u, u);
        });
      }
      function slot(a) {
        const x = xOf(a), y = a.p === 'tab' ? base : 6;
        box(C.line, x, y, w, h);
        box(C.deep, x+2, y+2, w-4, h-4);
        if (a.p === 'found') {
          label('A', x+27, y+20, 23, C.chalk, 30);
          suit(a.i, x+14, y+36, 3, red(a.i) ? C.red : C.sky);
        } else if (a.p === 'tab') label('K', x+27, y+40, 26, C.line, 30);
        else if (a.p === 'stock') label('다시', x+27, y+40, 20, C.yellow, 46);
      }
      function card(c, x, y, dy, visible = h) {
        box(C.ink, x, y, w, h+2);
        box(C.chalk, x+1, y+1, w-2, h-2);
        if (!c.up) {
          box(C.deep, x+4, y+4, 46, 70);
          for (let j = 0; j < 11 && 6+j*6 < visible; j++) for (let k = 0; k < 7; k++)
            box((j+k)%2 ? C.sky : C.line, x+6+k*6, y+6+j*6, 6, 6);
          return;
        }
        const color = red(c.s) ? faceRed : C.ink;
        const mid = Math.min(16, dy/2);
        label(ranks[c.r], x+16, y+mid, Math.min(28, dy-2), color, 26);
        suit(c.s, x+32, y+mid-9, 2, color);
        if (visible === h) suit(c.s, x+9, y+34, 4, color);
      }
      function mark(a, color, group = false) {
        const end = group && a.p === 'tab' ? column(a.i) : a;
        const y = yOf(a);
        g.lineWidth = 4;
        g.strokeStyle = color;
        g.strokeRect(xOf(a), y, w, yOf(end) + h - y);
      }
      function draw() {
        box(C.board, 0, 0, W, H);
        box(C.deep, 0, 92, W, 3);
        const drag = press?.drag && movable(press.from) ? press.from : null;
        for (const a of upper) {
          if (!a) continue;
          slot(a);
          const pile = cards(a), c = pile[pile.length - (same(a, drag) ? 2 : 1)];
          if (c) card(c, xOf(a), 6, 34);
        }
        label('남은 패', 150, 30, 13, C.chalk, 50);
        label(String(s.stock.length), 150, 55, 25, C.yellow, 48);
        s.tab.forEach((pile, i) => {
          const a = column(i), dy = gap(pile);
          slot(a);
          let y = base;
          const count = same(a, drag) ? drag.n : pile.length;
          for (let n = 0; n < count; n++) {
            const height = pile[n].up ? dy : 14;
            card(pile[n], xOf(a), y, dy, n === count-1 ? h : height);
            y += height;
          }
        });
        const pick = drag || selected || press?.from;
        if (movable(pick)) {
          for (const a of [...upper, ...s.tab.map((_, i) => column(i))]) {
            if (s.can(pick, a)) mark(a, C.mint);
          }
          if (!drag) {
            mark(pick, C.yellow, true);
            box(C.yellow, xOf(pick)+8, yOf(pick)-3, w-16, 6);
          }
        }
        if (cursor && !same(cursor, selected)) mark(cursor, C.sky);
        if (drag) {
          const x = xOf(drag) + press.dx, y = yOf(drag) + press.dy;
          const pile = cards(drag), dy = drag.p === 'tab' ? gap(pile) : 34;
          const group = pile.slice(index(drag));
          box(C.yellow, x-3, y-3, w+6, h+8+(group.length-1)*dy);
          group.forEach((c, k) => card(c, x, y+k*dy, dy));
        }
      }

      const hud = () => ctx.info(Math.floor(time) + '초 · ' + s.found.reduce((n, a) => n+a.length, 0) + '/52장');
      function update(ok) {
        selected = press = null;
        if (cursor?.p === 'tab') cursor = column(cursor.i);
        if (ok) ctx.sfx('tick');
        finish.disabled = s.tab.some(a => a.some(c => !c.up));
        draw();
        hud();
        if (!ended && s.won()) {
          ended = true;
          ctx.over({ win: true, title: '52장을 모두 모았어요!', score: Math.max(1, Math.floor(time)) });
        }
      }
      function undo() { update(s.undo()); }
      ctx.tool('되돌리기', undo);
      const finish = ctx.tool('자동 마무리', () => {
        if (finish.disabled || ended) return;
        // 한 장씩 넘길 수 있으므로 남은 더미도 순서대로 돌면 모두 꺼낼 수 있다.
        while (!s.won()) {
          const moved = [waste, ...s.tab.map((_, i) => column(i))].some(a => {
            const c = top(cards(a));
            return c && s.move(a, upper[c.s + 3]);
          });
          if (!moved && !s.draw()) break;
        }
        update(true);
      });
      function cancel() {
        press = selected = null;
        draw();
      }
      el.addEventListener('pointerdown', e => {
        if (ended || press || e.button !== 0) return;
        const point = at(e), from = hit(point);
        selected = cursor = null;
        if (from) {
          el.setPointerCapture(e.pointerId);
          press = { id: e.pointerId, from, point, x: e.clientX, y: e.clientY };
        }
        draw();
      });
      function track(e) {
        const p = at(e);
        if (Math.hypot(e.clientX - press.x, e.clientY - press.y) >= 7) press.drag = true;
        press.dx = p.x - press.point.x;
        press.dy = p.y - press.point.y;
      }
      el.addEventListener('pointermove', e => {
        if (press?.id !== e.pointerId) return;
        track(e);
        if (press.drag) draw();
      });
      el.addEventListener('pointerup', e => {
        if (press?.id !== e.pointerId) return;
        track(e);
        const { from, drag } = press;
        if (drag) update(s.move(from, hit(at(e), true)));
        else update(from === stock ? s.draw() : s.auto(from));
      });
      for (const type of ['pointercancel', 'lostpointercapture']) {
        el.addEventListener(type, e => { if (press?.id === e.pointerId) cancel(); });
      }

      function key(name, down) {
        if (!down || ended || press) return;
        el.parentElement?.focus({ preventScroll: true });
        if (name === 'b') {
          if (selected) cancel(); else undo();
          return;
        }
        if (!cursor) cursor = stock;
        if (name === 'a') {
          if (selected) update(s.move(selected, cursor));
          else if (cursor === stock) update(s.draw());
          else if (movable(cursor)) selected = cursor;
        } else {
          const [dx, dy] = Arcade.DIRS[name];
          const i = Math.floor(xOf(cursor) / step);
          if (dx) {
            let j = i + dx;
            if (cursor.p !== 'tab' && j === 2) j += dx;
            if (j >= 0 && j < 7) cursor = cursor.p === 'tab' ? column(j) : upper[j];
          } else if (cursor.p !== 'tab') {
            if (dy > 0) cursor = column(i);
          } else {
            const n = cursor.n + dy;
            if (!selected && s.tab[i][n]?.up) cursor = { ...cursor, n };
            else if (dy < 0) cursor = upper[i] || waste;
          }
        }
        draw();
      }
      update(false);
      ctx.fontReady(draw);
      ctx.loop((dt, real) => {
        const old = Math.floor(time);
        time += real;
        if (old !== Math.floor(time)) hud();
      });
      return { key, pause: cancel, destroy: cancel };
    },
  });
})();
