(function () {
  'use strict';
  /* 흰 카드 위에서도 뚜렷하고 서로 헷갈리지 않는 그림만 쓴다 */
  Object.assign(Arcade.sprites, {
    apple: ['.....kk...', '....k.ggg.', '....kggg..', '.rrrrrrrr.', 'rrrrrrrrrr', 'rwrrrrrrrr', 'rwrrrrrrrr', 'rrrrrrrrrr', '.rrrrrrrr.', '..rrr.rr..'],
    fish: ['..........', '...ssss...', 's.ssssssk.', 'ssssssssss', 'sssysysskk', 'sssysyssss', 'ssssssssss', 's.sssssss.', '...ssss...', '..........'],
    flower: ['...ppp....', '.pppppppp.', '.ppyyyypp.', '.ppyyyypp.', '.pppppppp.', '...pppp...', '....gg....', '.gg.gg.gg.', '..gggggg..', '....gg....'],
    mushroom: ['...vvvv...', '.vvvvvvvv.', 'vvyyvvvyyv', 'vvyyvvvyyv', 'vvvvyyvvvv', 'vvvvyyvvvv', 'kkkkkkkkkk', '...oooo...', '...oooo...', '..oooooo..'],
    umbrella: ['....kk....', '..rryyrr..', '.rrryyrrr.', 'rrryyyyrrr', 'rrryyyyrrr', 'k..k..k..k', '.....k....', '.....k....', '..k..k....', '..kkkk....'],
    key: ['..yyyy....', '.yykkyy...', '.yk..ky...', '.yk..ky...', '.yykkyy...', '..yyyy....', '...yy.....', '...yyyy...', '...yy.....', '...yyyy...'],
  });
  const FACES = ['snake', 'heart', 'maze', 'star', 'cat', 'invaders', 'blocks', 'mines', 'frog', 'meteor', 'whack', 'sokoban',
    'apple', 'fish', 'flower', 'mushroom', 'umbrella', 'key'];

  /* 규칙 */
  function create(pairs, players, rng = Math.random) {
    const faces = Arcade.shuffle(FACES, rng).slice(0, pairs);
    const s = { cards: Arcade.shuffle([...faces, ...faces], rng), done: Array(pairs * 2).fill(false), up: [], turn: 0, got: Array(players).fill(0), tries: 0 };
    /* 'first' | 'match' | 'miss' | null(뒤집을 수 없음) */
    s.flip = (i) => {
      if (s.up.length === 2 || s.done[i] || s.up.includes(i)) return null;
      s.up.push(i); if (s.up.length === 1) return 'first';
      s.tries++; const [a, b] = s.up;
      if (s.cards[a] !== s.cards[b]) return 'miss';
      s.done[a] = s.done[b] = true; s.got[s.turn]++; s.up = []; return 'match';
    };
    s.settle = () => { if (s.up.length === 2) { s.up = []; s.turn = (s.turn + 1) % players; } };
    s.over = () => s.done.every(Boolean);
    return s;
  }
  Arcade.logic.memory = { create, FACES };

  Arcade.register({
    id: 'memory', title: '카드 짝맞추기', kind: 'puzzle', players: 2, cursor: true, best: 'min', unit: '번',
    desc: '같은 그림 두 장을 찾아요', how: '카드를 두 장씩 뒤집어요. 둘이서 할 때는 짝을 맞히면 한 번 더 할 수 있어요.',
    options: [
      { key: 'mode', label: '몇 명', values: [['one', '혼자'], ['two', '둘이서']], initial: 'one' },
      { key: 'size', label: '카드', values: [['12', '12장'], ['16', '16장'], ['24', '24장'], ['36', '36장']], initial: '16' },
    ],
    mount(ctx) {
      const two = ctx.opts.mode === 'two'; const count = +ctx.opts.size; const s = create(count / 2, two ? 2 : 1);
      const cols = count === 36 ? 6 : 4;
      const rows = count / cols;
      const root = ctx.panel(cols / (rows + (two ? 0.6 : 0)), 'cards');
      root.style.setProperty('--cols', cols);
      const fx = Arcade.fx();
      const C = Arcade.colors;
      let pending = null;
      const cards = s.cards.map((face, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = '<span><i></i><strong>' + Arcade.spriteSVG(face) + '</strong></span>';
        b.addEventListener('click', () => flip(i));
        root.append(b);
        return b;
      });
      const scores = [];
      if (two) {
        const bar = document.createElement('div');
        bar.className = 'scores';
        bar.setAttribute('aria-live', 'polite');
        for (const color of ['red', 'blue']) {
          const label = document.createElement('span');
          label.className = color;
          bar.append(label);
          scores.push(label);
        }
        root.append(bar);
        root.style.gridTemplateRows = '0.6fr repeat(' + rows + ', 1fr)';
      }
      const layer = document.createElement('canvas');
      layer.width = cols * 100;
      layer.height = rows * 100 + (two ? 60 : 0);
      layer.setAttribute('aria-hidden', 'true');
      root.append(layer);
      const g = layer.getContext('2d');
      ctx.loop((dt) => {
        if (!fx.busy()) return;
        fx.step(dt);
        g.clearRect(0, 0, layer.width, layer.height);
        fx.draw(g);
      });
      const paint = () => {
        cards.forEach((b, i) => {
          if (s.done[i]) return;
          const open = s.up.includes(i);
          b.className = open ? (s.up.length === 2 ? 'open miss' : 'open') : '';
          b.setAttribute('aria-label', `${i + 1}번 카드 ${open ? s.cards[i] : '뒷면'}`);
        });
        scores.forEach((label, i) => {
          const active = !s.over() && i === s.turn;
          label.classList.toggle('active', active);
          label.textContent = (i ? '파랑' : '빨강') + (active ? ' 차례 ' : ' ') + s.got[i] + '짝';
        });
        ctx.info(`${s.tries}번 시도 · 남은 짝 ${count / 2 - s.got[0] - (s.got[1] || 0)}`);
      };
      const flip = (i) => {
        if (root.closest('[inert]') || s.done[i] || s.up.includes(i)) return;
        if (s.up.length === 2) { pending = i; return; }
        const first = s.up[0];
        const result = s.flip(i);
        ctx.sfx('flip');
        if (result === 'match') {
          for (const j of [first, i]) {
            cards[j].className = 'open done' + (two ? (s.turn ? ' blue' : ' red') : '');
            cards[j].setAttribute('aria-label', `${j + 1}번 카드 ${s.cards[j]} 맞힘`);
          }
          ctx.later(() => {
            ctx.sfx('gold');
            for (const j of [first, i]) {
              const b = cards[j];
              const x = (b.offsetLeft + b.offsetWidth / 2) / root.clientWidth * layer.width;
              const y = (b.offsetTop + b.offsetHeight / 2) / root.clientHeight * layer.height;
              fx.burst(x, y, [C.yellow, C.chalk, C.orange], 16, 160);
            }
          }, 180);
        } else if (result === 'miss') {
          ctx.later(() => ctx.sfx('bad'), 190);
          ctx.later(() => {
            s.settle();
            paint();
            const next = pending;
            pending = null;
            if (next !== null) flip(next);
          }, 850);
        }
        paint();
        if (!s.over()) return;
        const [a, b] = s.got;
        ctx.later(() => ctx.over(two ? { win: true, title: a === b ? '비겼어요!' : `${a > b ? '빨강' : '파랑'}이 이겼어요!`, text: `빨강 ${a} : ${b} 파랑` } : { win: true, title: '모두 찾았어요!', score: s.tries }), 800);
      };
      paint();
      return { key(name, down) { if (!down || s.over()) return; const i = Arcade.moveFocus(cards, cols, name); if (i >= 0 && name === 'a') flip(i); } };
    },
  });
})();
