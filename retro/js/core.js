/* 공통 도구: 게임 등록, 저장, 효과음, 도트 그림 */
(function (root) {
  'use strict';

  const Arcade = { games: [], logic: {}, sprites: {} };

  Arcade.register = (game) => { Arcade.games.push(game); };

  /* 색은 모든 게임이 함께 쓴다 */
  const C = Arcade.colors = {
    ink: '#13251f', board: '#1f5c4a', deep: '#17463a', line: '#2f7560',
    chalk: '#fbf7e6', yellow: '#ffd23f', red: '#ff5a45', sky: '#6fd3ff',
    mint: '#7be495', orange: '#ff9f45', pink: '#ff9ecb', violet: '#b79bff',
  };

  /* ---------- 저장 (막혀 있어도 게임은 되게) ---------- */
  const memory = {}; const unsaved = new Set(); // 저장하지 못한 값은 메모리 쪽이 더 새 값이다
  Arcade.store = {
    get(key, fallback) {
      try {
        if (unsaved.has(key)) return memory[key];
        const raw = root.localStorage.getItem('retro-arcade:' + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) { return key in memory ? memory[key] : fallback; }
    },
    set(key, value) {
      memory[key] = value;
      try { root.localStorage.setItem('retro-arcade:' + key, JSON.stringify(value)); unsaved.delete(key); } catch (e) { unsaved.add(key); }
    },
  };

  /* 새 기록이면 저장하고 true */
  Arcade.saveBest = (key, type, value) => {
    const old = Arcade.store.get('best:' + key, null);
    const better = old === null || (type === 'min' ? value < old : value > old);
    if (!better || (type === 'max' && value <= 0)) return false;
    Arcade.store.set('best:' + key, value);
    return true;
  };

  /* ---------- 효과음 ---------- */
  let audio = null;
  const NOTES = {
    tick: [[440, 0.03]], move: [[220, 0.03]], eat: [[520, 0.05], [780, 0.07]],
    hit: [[180, 0.06]], shoot: [[880, 0.04], [440, 0.05]], boom: [[110, 0.16]],
    clear: [[523, 0.07], [659, 0.07], [784, 0.1]], lose: [[330, 0.12], [247, 0.12], [165, 0.25]],
    win: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.25]],
    gold: [[784, 0.05], [988, 0.05], [1175, 0.1]], power: [[330, 0.05], [440, 0.05], [587, 0.05], [784, 0.12]],
    drop: [[262, 0.03], [131, 0.06]], flip: [[587, 0.025], [698, 0.03]], pop: [[659, 0.04], [880, 0.05]], bad: [[196, 0.08], [165, 0.12]],
  };
  Arcade.sfx = (name) => {
    if (!Arcade.store.get('sound', false) || !NOTES[name]) return;
    try {
      audio = audio || new (root.AudioContext || root.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      let t = audio.currentTime;
      for (const [freq, len] of NOTES[name]) {
        const osc = audio.createOscillator(); const gain = audio.createGain();
        osc.type = 'square'; osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.05, t); gain.gain.exponentialRampToValueAtTime(0.001, t + len);
        osc.connect(gain).connect(audio.destination);
        osc.start(t); osc.stop(t + len); t += len;
      }
    } catch (e) { /* 소리가 안 나도 게임은 계속 */ }
  };

  /* ---------- 도트 그림: 글자 하나가 점 하나 ---------- */
  const INKS = { k: C.ink, w: C.chalk, y: C.yellow, r: C.red, s: C.sky, g: C.mint, o: C.orange, p: C.pink, v: C.violet };
  const S = Arcade.sprites;
  S.snake = ['..........', '.gggggg...', '.gkgggg...', '.gggggg...', 'r...ggg...', '....ggg...', '.gggggg.r.', '.ggg...rrr', '.gggggggr.', '..ggggggg.'];
  S.blocks = ['...ss.....', '...ss.....', '...ss.....', '...ss..yy.', '.......yy.', 'rr..vv.yy.', 'rr..vv.yy.', 'rrrrvvvvoo', 'rrrrvvvvoo', 'ggggggoooo'];
  S.breakout = ['rrr.rrr.rr', 'rrr.rrr.rr', '..........', 'yy.yyy.yyy', 'yy.yyy.yyy', '..........', '....ww....', '....ww....', '..........', '..ssssss..'];
  S.invaders = ['...vvvv...', '.vvvvyyvv.', '.vyvvvvvv.', 'vvvvvvvvvv', 'vvkvvvvkvv', 'vvvvkkvvvv', '.vvvvvvvv.', '.v.v..v.v.', 'v..v..v..v', 'y..y..y..y'];
  S.maze = ['...yyyy...', '..yyyyyy..', '.yyykyyyy.', '.yyyyyyyoo', '.yyyyyyoo.', 'yyyooyyyy.', '.yyyyyyyy.', '..yyyyyy..', '...o..o...', '..oo.oo...'];
  S.cat = ['r........r', 'rr......rr', 'rrrrrrrrrr', 'rwwrrrrwwr', 'rwkrrrrwkr', 'rrrrkkrrrr', 'rrrrrrrrrr', '.rrrrrrrr.', '.rrrrrrrr.', '.rr.rr.rr.'];
  S.pong = ['w.........', 'w.........', 'w....yy...', 'w....yy...', '..........', '.........s', '.........s', '.........s', '.........s', '..........'];
  S.mines = ['.....kk...', '....k..o..', '....k.....', '..kkkkk...', '.kkwkkkk..', 'kkwwkkkkk.', 'kkkkkkkkk.', 'kkkkkkkkk.', '.kkkkkkk..', '..kkkkk...'];
  S['2048'] = ['yyyy.oooo.', 'yyyy.oooo.', 'yyyy.oooo.', 'yyyy.oooo.', '..........', 'rrrr.wwww.', 'rrrr.wwww.', 'rrrr.wwww.', 'rrrr.wwww.', '..........'];
  S.gomoku = ['kkk.......', 'kkk.......', 'kkkwww....', '...www....', '...wwwkkk.', '......kkk.', '.www..kkk.', '.www......', '.www......', '..........'];
  S.memory = ['sssss.....', 'srsrs.....', 'srrrsyyyyy', 'ssrssywwwy', 'sssssywywy', 'sssssywwwy', 'sssssywywy', '.....ywwwy', '.....yyyyy', '..........'];
  S.heart = ['.rr...rr..', 'rrrr.rrrr.', 'rwrrrrrrr.', 'rrrrrrrrr.', 'rrrrrrrrr.', '.rrrrrrr..', '..rrrrr...', '...rrr....', '....r.....', '..........'];
  S.star = ['....y.....', '....y.....', '...yyy....', 'yyyyyyyyy.', '.yyyyyyy..', '..yyyyy...', '..yyyyy...', '.yyy.yyy..', '.yy...yy..', '..........'];

  S.tictactoe = ['r..r..sss.', '.rr...s.s.', '.rr...s.s.', 'r..r..sss.', '..........', '.sss..r..r', '.s.s...rr.', '.s.s...rr.', '.sss..r..r', '..........'];
  S.connect4 = ['ssssssssss', 'swwsswwsws', 'swwsswwsws', 'ssssssssss', 'sryssrrsys', 'srrssyysys', 'ssssssssss', 'syysrrssrs', 'syysrrssrs', 'ssssssssss'];
  S.reversi = ['gggggggggg', 'gkkggwwggg', 'gkkggwwggg', 'gggggggggg', 'gwwggkkggg', 'gwwggkkggg', 'gggggggkkg', 'gggggggkkg', 'gggggggggg', '..........'];
  S.sliding = ['yyyy.wwww.', 'ykky.wkkw.', 'yyky.wkww.', 'yyyy.wwww.', '..........', 'ssss......', 'sksk......', 'skks......', 'ssss......', '..........'];
  S.sokoban = ['..........', '.oooooooo.', '.oyooooyo.', '.ooyooyoo.', '.oooyyooo.', '.oooyyooo.', '.ooyooyoo.', '.oyooooyo.', '.oooooooo.', '..........'];
  S.solitaire = ['.wwwwwwww.', '.wkwwwwww.', '.wwwkkwww.', '.wwkkkkww.', '.wkkkkkkw.', '.wkkkkkkw.', '.wwwkkwww.', '.wwkkkkww.', '.wwwwwwkw.', '.wwwwwwww.'];
  S.runner = ['....rr....', '....oo....', '...sss....', '...ss.ss..', '..rssrrr..', '..r.ss.r..', '.wwwrrwww.', 'w.k.w.k.w.', 'w...w...w.', '.www.www..'];
  S.frog = ['..........', '...gggg...', '..gyggyg..', '.ggggggggg', '.gyggyggkg', '.ggggggggg', 'gooooooogg', '.oo...oo..', '.oo...oo..', '..........'];
  S.meteor = ['...oooo...', '..oowooo..', '.ooooooko.', 'oowoookkoo', 'oooooookoo', 'okkooooooo', 'okkoowoooo', '.oooooooo.', '..ookooo..', '...ooo....'];
  S.whack = ['...oooo...', '..oooooo..', '..okookoo.', '..oooooo..', '..oopkoo..', '..opppoo..', '..oooooo..', '.kookkook.', 'kkkkkkkkkk', '.kkkkkkkk.'];

  Arcade.drawSprite = (g, name, x, y, size, tint) => {
    const rows = S[name]; const p = size / rows.length;
    rows.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        if (row[c] === '.') continue;
        g.fillStyle = tint && !'kwy'.includes(row[c]) ? tint : INKS[row[c]];
        g.fillRect(x + c * p, y + r * p, p + 0.4, p + 0.4);
      }
    });
  };

  Arcade.spriteSVG = (name) => {
    const rows = S[name]; let out = '';
    rows.forEach((row, r) => {
      for (let c = 0; c < row.length;) {
        let n = 1; while (row[c + n] === row[c]) n++;
        if (row[c] !== '.') out += `<rect x="${c}" y="${r}" width="${n}" height="1" fill="${INKS[row[c]]}"/>`;
        c += n;
      }
    });
    return `<svg viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">${out}</svg>`;
  };

  /* ---------- 화면 효과: 튀는 조각, 떠오르는 글자, 흔들림 ----------
     const fx = Arcade.fx(); 매 프레임 fx.step(dt), 판을 그린 뒤 fx.draw(g). 규칙에는 영향을 주지 않는다 */
  Arcade.fx = () => {
    const calm = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let bits = []; let words = []; let shake = 0; let power = 0;
    return {
      burst(x, y, color, n = 10, speed = 140) {
        for (let i = 0; i < (calm ? Math.min(n, 4) : n) && bits.length < 160; i++) {
          const a = Math.random() * Math.PI * 2; const v = speed * (0.4 + Math.random() * 0.6);
          bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, color: Array.isArray(color) ? color[i % color.length] : color, size: 3 + Math.floor(Math.random() * 3), age: 0, life: 0.35 + Math.random() * 0.3 });
        }
      },
      text(x, y, value, color = C.yellow, size = 20) { words.push({ x, y, value: String(value), color, size, age: 0 }); if (words.length > 12) words.shift(); },
      shake(amount = 5, time = 0.2) { if (!calm) { power = amount; shake = time; } },
      /* 판을 그리기 전에 g.translate(...fx.offset()) */
      offset() { return shake > 0 ? [Math.round((Math.random() - 0.5) * 2 * power), Math.round((Math.random() - 0.5) * 2 * power)] : [0, 0]; },
      step(dt) {
        shake -= dt;
        bits.forEach((b) => { b.age += dt; b.vy += 320 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }); bits = bits.filter((b) => b.age < b.life);
        words.forEach((w) => { w.age += dt; }); words = words.filter((w) => w.age < 0.8);
      },
      draw(g) {
        g.save();
        for (const b of bits) { g.globalAlpha = Math.min(1, (b.life - b.age) * 5); g.fillStyle = b.color; g.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size); }
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
        for (const w of words) { g.globalAlpha = Math.min(1, (0.8 - w.age) * 4); g.font = `bold ${w.size}px Galmuri11, sans-serif`; const y = w.y - (calm ? 0 : w.age * 40); g.strokeStyle = C.ink; g.lineWidth = 5; g.strokeText(w.value, w.x, y); g.fillStyle = w.color; g.fillText(w.value, w.x, y); }
        g.restore();
      },
      busy: () => bits.length > 0 || words.length > 0 || shake > 0,
      clear() { bits = []; words = []; shake = 0; },
    };
  };

  Arcade.shuffle = (list, rng = Math.random) => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  Arcade.DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  root.Arcade = Arcade;
})(typeof window !== 'undefined' ? window : globalThis);

/* 버튼 격자에서 방향키로 초점을 옮긴다. 지금 초점이 있는 번호를 돌려준다 */
Arcade.moveFocus = (buttons, cols, name) => {
  let i = buttons.indexOf(document.activeElement); const d = Arcade.DIRS[name];
  if (!d) return i;
  if (i < 0) i = 0;
  else {
    const x = i % cols + d[0]; const y = Math.floor(i / cols) + d[1];
    if (x >= 0 && x < cols && y >= 0 && y * cols + x < buttons.length) i = y * cols + x;
  }
  buttons[i].focus(); return i;
};
