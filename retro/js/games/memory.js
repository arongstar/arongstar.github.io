(function () {
  'use strict';
  const FACES = ['snake', 'heart', 'maze', 'star', 'cat', 'invaders', 'blocks', 'mines', 'gomoku', 'memory', 'breakout', '2048'];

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
      { key: 'size', label: '카드', values: [['16', '16장'], ['24', '24장']], initial: '16' },
    ],
    mount(ctx) {
      const two = ctx.opts.mode === 'two'; const count = +ctx.opts.size; const s = create(count / 2, two ? 2 : 1);
      const cols = 4; const root = ctx.panel(cols / (count / cols), 'cards'); root.style.setProperty('--cols', cols);
      const cards = s.cards.map((face, i) => { const b = document.createElement('button'); b.type = 'button'; root.append(b); b.addEventListener('click', () => flip(i)); return b; });
      const paint = () => {
        cards.forEach((b, i) => {
          const open = s.done[i] || s.up.includes(i); const cls = open ? (s.done[i] ? 'open done' : 'open') : '';
          if (b.className !== cls || !b.firstChild) { b.className = cls; b.innerHTML = open ? Arcade.spriteSVG(s.cards[i]) : '<i></i>'; }
          b.setAttribute('aria-label', `${i + 1}번 카드 ${open ? s.cards[i] : '뒷면'}`);
        });
        ctx.info(two ? `${s.turn ? '파랑' : '빨강'} 차례 · 빨강 ${s.got[0]} : ${s.got[1]} 파랑` : `${s.tries}번 뒤집음`);
      };
      const flip = (i) => {
        const r = s.flip(i); if (!r) return;
        ctx.sfx(r === 'match' ? 'eat' : 'tick'); paint();
        if (r === 'miss') ctx.later(() => { s.settle(); paint(); }, 850);
        if (!s.over()) return;
        const [a, b] = s.got;
        ctx.later(() => ctx.over(two ? { win: true, title: a === b ? '비겼어요!' : `${a > b ? '빨강' : '파랑'}이 이겼어요!`, text: `빨강 ${a} : ${b} 파랑` } : { win: true, title: '모두 찾았어요!', score: s.tries }), 600);
      };
      paint();
      return { key(name, down) { if (!down) return; const i = Arcade.moveFocus(cards, cols, name); if (i >= 0 && name === 'a') flip(i); } };
    },
  });
})();
