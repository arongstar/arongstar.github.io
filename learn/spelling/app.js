// ✏️ 맞춤법 놀이터 — 1~6학년 맞춤법·띄어쓰기·문장 부호
// 화면: 학년 고르기 → 주제 고르기 → 연습(학생) / 칠판(선생님) / 받아쓰기 / 모아 보기(인쇄)
import { topbar, speak, stopSpeak, canSpeak, cheer, oops, store, dots, resultView, footer, router, el, $, $$, shuffle, sample, pick } from '../kit/kit.js';
import { hasBatchim } from '../kit/ko.js';
import { GRADES, TOPICS, ITEMS, DICTATION, BLANK, topicOf } from './data.js';

const S = store('spelling');
const main = $('#main');
const PUNCT_NAME = { '.': '마침표', '?': '물음표', '!': '느낌표', ',': '쉼표' };
const PRAISE = ['잘했어요!', '딩동댕!', '멋져요!', '훌륭해요!', '척척박사!'];
const go = (h) => { if (location.hash === '#' + h) nav.refresh(); else location.hash = h; };
let keyHandler = null;
addEventListener('keydown', (e) => keyHandler && keyHandler(e));

const fullSentence = (it) => it.s.replace(BLANK, it.a);
const gradeTopics = (g) => TOPICS.filter((t) => t.grade === g);
const bestOf = (key) => S.get('best', {})[key] || 0;
function saveBest(key, n) { const b = S.get('best', {}); if ((b[key] || 0) < n) { b[key] = n; S.set('best', b); } }
const starsFor = (ratio) => (ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : 1);

function screen(cls = '') {
  stopSpeak();
  keyHandler = null;
  document.body.classList.toggle('is-board', cls === 'board');
  document.body.classList.toggle('is-print', cls === 'print');
  main.className = 'k-main ' + cls;
  main.replaceChildren();
}

/* ── 보기·문장 그리기 ───────────────────────────── */
/** 띄어쓰기 주제: 어절마다 상자로 보여 줘요 */
const chunks = (text) => el('span', { class: 'chunks' }, text.split(' ').map((w) => el('span', { class: 'chunk' }, w)));
function label(it, v) {
  const tp = topicOf(it.topic);
  if (tp.punct) return el('span', { class: 'punct' }, el('b', {}, v), el('small', {}, PUNCT_NAME[v] || ''));
  if (tp.space) return chunks(v);
  return el('span', {}, v);
}
/** 빈칸 문장. fill: 채울 값(없으면 빈 칸 — 물음표와 헷갈리지 않게), state: 'good' | 'bad' */
function sentence(it, fill, state = '') {
  const [a, b] = it.s.split(BLANK);
  const blank = el('span', { class: `blank ${fill ? 'filled ' + state : ''}`, 'aria-label': fill ? `빈칸: ${fill}` : '빈칸' }, fill ? label(it, fill) : ' ');
  return el('p', { class: 'sentence' + (topicOf(it.topic).punct ? ' is-punct' : ''), dataset: { id: it.id } }, a, blank, b);
}
const longChoice = (it) => Math.max(...it.c.map((c) => c.length)) > 5;

/* ── 처음: 학년 고르기 ───────────────────────────── */
function home() {
  screen('home');
  topbar({ title: '맞춤법 놀이터', emoji: '✏️', home: '../', help: '몇 학년이에요? 학년을 골라요.' });
  const last = S.get('grade', 0);
  main.append(
    el('h2', { class: 'k-h' }, '몇 학년이에요?'),
    el('p', { class: 'k-sub' }, '학년을 고르면 그 학년에 맞는 맞춤법을 공부해요.'),
    el('div', { class: 'k-tiles grades' }, GRADES.map((g) => {
      const tps = gradeTopics(g.n);
      const done = tps.filter((t) => bestOf(t.id) > 0).length;
      return el('a', { class: 'k-tile grade-tile' + (last === g.n ? ' last' : ''), href: `#g/${g.n}` },
        done ? el('span', { class: 'k-badge' + (done === tps.length ? ' done' : '') }, `⭐ ${done}/${tps.length}`) : null,
        el('span', { class: 'e', 'aria-hidden': 'true' }, g.emoji),
        el('b', {}, `${g.n}학년`),
        el('small', {}, g.sub));
    })));
  speak('몇 학년이에요? 학년을 골라요.');
}

/* ── 학년: 주제 고르기 ───────────────────────────── */
function gradePage(nStr) {
  const n = Number(nStr);
  const g = GRADES.find((x) => x.n === n);
  if (!g) return home();
  S.set('grade', n);
  screen('grade');
  topbar({ title: `${n}학년 맞춤법`, emoji: g.emoji, back: () => go(''), help: '공부할 주제를 골라요.' });
  const tps = gradeTopics(n);
  main.append(
    el('nav', { class: 'grade-switch', 'aria-label': '학년 바꾸기' }, GRADES.map((x) => el('a', { class: 'k-btn small' + (x.n === n ? ' star' : ''), href: `#g/${x.n}`, 'aria-current': x.n === n ? 'page' : null }, `${x.n}학년`))),
    el('h2', { class: 'k-h' }, '✏️ 혼자 연습하기'),
    el('p', { class: 'k-sub' }, '주제를 골라요. 한 번에 10문제까지 풀어요.'),
    el('div', { class: 'k-tiles' },
      tps.map((t) => {
        const b = bestOf(t.id);
        const cnt = ITEMS.filter((i) => i.topic === t.id).length;
        return el('a', { class: 'k-tile', href: `#play/${t.id}` },
          b ? el('span', { class: 'k-badge done', 'aria-label': `별 ${b}개` }, '⭐'.repeat(b)) : null,
          el('span', { class: 'e', 'aria-hidden': 'true' }, t.emoji),
          el('b', {}, t.name),
          el('small', {}, `${t.desc} · ${cnt}문제`));
      }),
      el('a', { class: 'k-tile mix', href: `#play/mix-${n}` },
        bestOf(`mix-${n}`) ? el('span', { class: 'k-badge done' }, '⭐'.repeat(bestOf(`mix-${n}`))) : null,
        el('span', { class: 'e', 'aria-hidden': 'true' }, '🎲'),
        el('b', {}, '모두 섞어서'),
        el('small', {}, `${n}학년 주제를 골고루 10문제`))),
    el('h2', { class: 'k-h' }, '🧑‍🏫 함께 하기 · 더 해 보기'),
    el('div', { class: 'k-tiles more' },
      el('a', { class: 'k-tile', href: `#dict/${n}` }, el('span', { class: 'e', 'aria-hidden': 'true' }, '📝'), el('b', {}, '받아쓰기'), el('small', {}, n <= 2 ? '잘 듣고 낱말 카드로 문장을 만들어요' : '잘 듣고 문장을 바르게 써요')),
      el('a', { class: 'k-tile', href: `#board/${n}/all` }, el('span', { class: 'e', 'aria-hidden': 'true' }, '🖥️'), el('b', {}, '칠판으로 함께'), el('small', {}, '선생님용: 큰 화면에 한 문제씩, 정답 보기')),
      el('a', { class: 'k-tile', href: `#list/${n}` }, el('span', { class: 'e', 'aria-hidden': 'true' }, '📋'), el('b', {}, '모아 보기'), el('small', {}, '헷갈리는 낱말과 풀이를 한눈에 · 인쇄'))));
  if (n <= 2) speak('공부할 주제를 골라요.');
}

/* ── 연습 ───────────────────────────── */
function practice(key) {
  const topic = topicOf(key);
  const grade = topic ? topic.grade : Number(String(key).replace('mix-', ''));
  if (!GRADES.some((g) => g.n === grade)) return home();
  const pool = topic ? ITEMS.filter((i) => i.topic === key) : ITEMS.filter((i) => i.grade === grade);
  let qs = [];
  const low = grade <= 2;
  let wrong = [];
  let i = 0, right = 0;
  const HELP = '빈칸에 들어갈 바른 말을 골라요.';

  const start = () => {
    qs = sample(pool, Math.min(10, pool.length)); i = 0; right = 0; wrong = [];
    screen('play');
    topbar({ title: topic ? topic.name : `${grade}학년 모두 섞어서`, emoji: topic ? topic.emoji : '🎲', back: () => go(`g/${grade}`), help: HELP });
    show();
  };

  const show = () => {
    main.replaceChildren();
    if (i >= qs.length) return finish();
    const it = qs[i];
    const tp = topicOf(it.topic);
    const tip = tp.punct ? '알맞은 문장 부호를 골라요' : tp.space ? '바르게 띄어 쓴 것을 골라요' : '바르게 쓴 말을 골라요';
    const sayQ = () => (low && tp.say === 'full' ? `잘 듣고 ${tip}. ${fullSentence(it)}` : `${tip}.`);
    const sBox = el('div', { class: 'sbox' }, sentence(it));
    const fb = el('div', { class: 'fb', 'aria-live': 'polite' });
    const order = tp.punct ? it.c : shuffle(it.c);
    const btns = order.map((v) => el('button', { class: 'k-choice', type: 'button', dataset: { v }, onclick: () => answer(v) }, label(it, v)));
    const card = el('section', { class: 'k-card qcard k-pop' },
      dots(qs.length, i, i),
      el('div', { class: 'qhead' },
        el('span', { class: 'qnum' }, `${i + 1} / ${qs.length}`),
        el('span', { class: 'qtip' }, tip),
        el('button', { class: 'k-icon', type: 'button', 'aria-label': '문제 듣기', onclick: () => speak(sayQ()) }, '🔊')),
      sBox,
      el('div', { class: 'k-choices' + (longChoice(it) ? ' long' : '') + (it.c.length === 3 ? ' three' : '') }, btns),
      fb);
    main.append(card);
    if (low) setTimeout(() => speak(sayQ()), 250);

    function answer(v) {
      if (card.dataset.done) return;
      card.dataset.done = '1';
      const ok = v === it.a;
      const mine = btns.find((b) => b.dataset.v === v);
      const good = btns.find((b) => b.dataset.v === it.a);
      btns.forEach((b) => b.classList.add('locked'));
      good.classList.add('good');
      sBox.replaceChildren(sentence(it, it.a, 'good'));
      const full = fullSentence(it);
      if (ok) {
        right++;
        const msg = pick(PRAISE);
        cheer(mine, { msg, sayText: low ? `${msg} ${full}` : msg });
      } else {
        wrong.push(it);
        mine.classList.add('bad');
        oops(mine, { toast: false });
        if (low) speak(`정답은 ${tp.punct ? PUNCT_NAME[it.a] : it.a}. ${full}`);
      }
      const nextBtn = el('button', { class: 'k-btn star', type: 'button', onclick: () => { i++; show(); } }, i + 1 >= qs.length ? '결과 보기 🏁' : '다음 문제 ➜');
      const ansWord = tp.punct ? PUNCT_NAME[it.a] : it.a;
      fb.append(
        el('div', { class: 'fb-box ' + (ok ? 'ok' : 'no') },
          el('p', { class: 'fb-head' }, ok ? '⭕ 맞았어요!' : ['❌ 아쉬워요. 정답은 「', el('b', {}, tp.punct ? `${it.a} ${ansWord}` : it.a), `」${hasBatchim(ansWord.slice(-1)) ? '이에요' : '예요'}.`]),
          el('p', { class: 'fb-exp' }, '💡 ', it.e),
          el('p', { class: 'fb-full' }, el('span', { class: 'lbl' }, '바른 문장'), el('span', { class: 'txt' }, full), el('button', { class: 'k-icon', type: 'button', 'aria-label': '바른 문장 듣기', onclick: () => speak(full) }, '🔊'))),
        el('div', { class: 'k-row center' }, nextBtn));
      setTimeout(() => { nextBtn.focus({ preventScroll: true }); fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60);
    }
  };

  const finish = () => {
    const n = starsFor(right / qs.length);
    saveBest(key, n);
    const tps = gradeTopics(grade);
    const idx = topic ? tps.findIndex((t) => t.id === key) : -1;
    const nextT = topic ? tps[idx + 1] : null;
    main.append(resultView({
      right, total: qs.length,
      again: start,
      next: nextT ? () => go(`play/${nextT.id}`) : null,
      nextLabel: nextT ? `${nextT.emoji} ${nextT.name}` : '',
      home: () => go(`g/${grade}`),
    }));
    if (wrong.length) {
      main.append(el('section', { class: 'k-card review' },
        el('h3', {}, '📖 다시 읽어 볼 문장'),
        el('ul', {}, wrong.map((w) => el('li', {}, el('span', { class: 'txt' }, fullSentence(w)), el('small', {}, w.e))))));
    }
  };
  start();
}

/* ── 칠판 (선생님) ───────────────────────────── */
function board(nStr, topicId = 'all') {
  const grade = Number(nStr);
  if (!GRADES.some((g) => g.n === grade)) return home();
  screen('board');
  topbar({ title: `${grade}학년 맞춤법 칠판`, emoji: '🖥️', back: () => go(`g/${grade}`), help: '모두 함께 생각해 보고, 정답 보기를 눌러요.' });
  const tps = gradeTopics(grade);
  const base = topicId === 'all' ? ITEMS.filter((i) => i.grade === grade) : ITEMS.filter((i) => i.topic === topicId);
  if (!base.length) return go(`board/${grade}/all`);
  let mixed = S.get('boardShuffle', false);
  let list = mixed ? shuffle(base) : base.slice();
  let i = 0, shown = false;
  const orders = new Map();

  const sel = el('select', { class: 'b-select', 'aria-label': '주제 고르기', onchange: (e) => go(`board/${grade}/${e.target.value}`) },
    el('option', { value: 'all' }, `${grade}학년 모든 주제 (${ITEMS.filter((x) => x.grade === grade).length})`),
    tps.map((t) => el('option', { value: t.id, selected: t.id === topicId }, `${t.emoji} ${t.name} (${ITEMS.filter((x) => x.topic === t.id).length})`)));
  const mixBtn = el('button', { class: 'k-btn small', type: 'button', 'aria-pressed': String(mixed), onclick: () => {
    mixed = !mixed; S.set('boardShuffle', mixed); mixBtn.setAttribute('aria-pressed', String(mixed));
    mixBtn.textContent = mixed ? '🔀 섞어서' : '➡️ 차례대로';
    list = mixed ? shuffle(base) : base.slice(); i = 0; render();
  } }, mixed ? '🔀 섞어서' : '➡️ 차례대로');
  const counter = el('span', { class: 'b-count' });
  const stage = el('section', { class: 'k-card b-stage' });
  const prev = el('button', { class: 'k-btn', type: 'button', 'aria-label': '이전 문제', onclick: () => move(-1) }, '◀ 이전');
  const reveal = el('button', { class: 'k-btn star b-reveal', type: 'button', onclick: () => toggle() }, '👀 정답 보기');
  const next = el('button', { class: 'k-btn', type: 'button', 'aria-label': '다음 문제', onclick: () => move(1) }, '다음 ▶');
  main.append(
    el('div', { class: 'b-tools' }, sel, mixBtn, counter),
    stage,
    el('div', { class: 'b-nav' }, prev, reveal, next),
    el('p', { class: 'b-keys' }, '⌨️ ← → 문제 넘기기 · 스페이스/엔터 정답 보기'));

  function move(d) { i = (i + d + list.length) % list.length; shown = false; render(); }
  function toggle() { shown = !shown; render(); if (shown) speak(fullSentence(list[i])); }
  function render() {
    const it = list[i];
    const tp = topicOf(it.topic);
    if (!orders.has(it.id)) orders.set(it.id, tp.punct ? it.c : shuffle(it.c));
    const order = orders.get(it.id);
    counter.textContent = `${i + 1} / ${list.length}`;
    reveal.textContent = shown ? '🙈 정답 가리기' : '👀 정답 보기';
    stage.replaceChildren(
      el('div', { class: 'b-topic' }, `${tp.emoji} ${tp.name}`, el('button', { class: 'k-icon', type: 'button', 'aria-label': '문장 읽기', onclick: () => speak(tp.say === 'full' ? fullSentence(it) : '어느 것이 바를까요?') }, '🔊')),
      sentence(it, shown ? it.a : null, shown ? 'good' : ''),
      el('div', { class: 'b-choices' }, order.map((v, k) => el('div', { class: 'b-choice' + (shown ? (v === it.a ? ' good' : ' dim') : '') },
        el('span', { class: 'num' }, '①②③'[k]), label(it, v)))),
      shown ? el('div', { class: 'b-exp k-pop' }, el('p', {}, '💡 ', it.e), el('p', { class: 'b-full' }, '바른 문장: ', el('b', {}, fullSentence(it)))) : null);
  }
  keyHandler = (e) => {
    if (e.target.closest && e.target.closest('select, input, textarea')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); move(-1); }
    else if ((e.key === ' ' || e.key === 'Enter') && !(e.target.closest && e.target.closest('button, a'))) { e.preventDefault(); toggle(); }
  };
  render();
}

/* ── 받아쓰기 ───────────────────────────── */
const norm = (s) => s.normalize('NFC').replace(/\s+/g, ' ').trim();
/** 글자 단위 비교(LCS). 결과: [{t:'same'|'del'|'ins', ch}] — del: 쓴 것에만, ins: 바른 문장에만 */
function diff(a, b) {
  const A = Array.isArray(a) ? a : [...a], B = Array.isArray(b) ? b : [...b], n = A.length, m = B.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let x = n - 1; x >= 0; x--) for (let y = m - 1; y >= 0; y--) dp[x][y] = A[x] === B[y] ? dp[x + 1][y + 1] + 1 : Math.max(dp[x + 1][y], dp[x][y + 1]);
  const out = [];
  let x = 0, y = 0;
  while (x < n && y < m) {
    if (A[x] === B[y]) { out.push({ t: 'same', ch: A[x] }); x++; y++; }
    else if (dp[x + 1][y] >= dp[x][y + 1]) out.push({ t: 'del', ch: A[x++] });
    else out.push({ t: 'ins', ch: B[y++] });
  }
  while (x < n) out.push({ t: 'del', ch: A[x++] });
  while (y < m) out.push({ t: 'ins', ch: B[y++] });
  return out;
}
const mark = (ch, cls) => (ch === ' ' ? el('span', { class: cls + ' sp', title: '띄어쓰기' }, '∨') : el('span', { class: cls }, ch));

function dictation(nStr) {
  const grade = Number(nStr);
  if (!GRADES.some((g) => g.n === grade)) return home();
  const low = grade <= 2;
  const pool = DICTATION.filter((d) => d.grade === grade);
  let qs = [];
  let i = 0, right = 0;
  let mode = S.get('dictMode' + grade, low ? 'cards' : 'type');

  const start = () => {
    qs = sample(pool, Math.min(5, pool.length)); i = 0; right = 0;
    screen('dict');
    topbar({ title: `${grade}학년 받아쓰기`, emoji: '📝', back: () => go(`g/${grade}`), help: low ? '잘 듣고 낱말 카드를 차례대로 눌러 문장을 만들어요.' : '잘 듣고 문장을 바르게 써요. 띄어쓰기와 문장 부호도 지켜요.' });
    show();
  };
  const show = () => {
    main.replaceChildren();
    if (i >= qs.length) return finish();
    const d = qs[i];
    const words = d.text.split(' ');
    const hear = (rate = 0.75) => speak(d.text, { rate });
    let checked = false;
    const area = el('div', { class: 'd-area' });
    const fb = el('div', { class: 'fb', 'aria-live': 'polite' });
    const checkBtn = el('button', { class: 'k-btn blue', type: 'button', onclick: () => check() }, '✅ 확인하기');
    const peek = el('details', { class: 'd-peek' }, el('summary', {}, '👩‍🏫 선생님이 읽어 줄 문장 보기'), el('p', {}, d.text));
    const modeBtn = el('button', { class: 'k-btn small ghost', type: 'button', onclick: () => { mode = mode === 'cards' ? 'type' : 'cards'; S.set('dictMode' + grade, mode); show(); } },
      mode === 'cards' ? '⌨️ 직접 써 볼래요' : '🃏 낱말 카드로 할래요');
    main.append(el('section', { class: 'k-card qcard k-pop' },
      dots(qs.length, i, i),
      el('div', { class: 'qhead' }, el('span', { class: 'qnum' }, `${i + 1} / ${qs.length}`), el('span', { class: 'qtip' }, mode === 'cards' ? '듣고 낱말 카드를 차례대로 눌러요' : '듣고 문장을 써요 (띄어쓰기·문장 부호까지)')),
      el('div', { class: 'k-row center d-listen' },
        el('button', { class: 'k-btn star', type: 'button', onclick: () => hear() }, '🔊 문장 듣기'),
        el('button', { class: 'k-btn', type: 'button', onclick: () => hear(0.5) }, '🐢 천천히 듣기')),
      area,
      el('div', { class: 'k-row center' }, checkBtn),
      fb,
      el('div', { class: 'k-row center d-foot' }, modeBtn),
      peek));

    let getAnswer;
    if (mode === 'cards') {
      const tray = el('div', { class: 'd-tray', 'aria-label': '내가 만든 문장' });
      const deck = el('div', { class: 'd-deck', 'aria-label': '낱말 카드' });
      const cards = shuffle([...words.map((w, k) => ({ w, k })), ...Object.values(d.traps).map((w) => ({ w, k: -1 }))]);
      const picked = [];
      const paint = () => {
        tray.replaceChildren(...(picked.length ? picked.map((c, k) => el('button', { class: 'd-card in', type: 'button', 'aria-label': `${c.w} 빼기`, onclick: () => { if (checked) return; picked.splice(k, 1); paint(); } }, c.w)) : [el('span', { class: 'd-hint' }, '여기에 문장이 만들어져요')]));
        deck.replaceChildren(...cards.map((c) => el('button', { class: 'd-card', type: 'button', disabled: picked.includes(c) || checked, onclick: () => { picked.push(c); paint(); } }, c.w)));
      };
      paint();
      area.append(tray, deck, el('div', { class: 'k-row center' }, el('button', { class: 'k-btn small ghost', type: 'button', onclick: () => { if (!checked) { picked.length = 0; paint(); } } }, '🧹 모두 지우기')));
      getAnswer = () => ({ text: picked.map((c) => c.w).join(' '), picked, paint, tray });
    } else {
      const input = el('input', { class: 'd-input', type: 'text', lang: 'ko', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': '들은 문장 쓰기', placeholder: '여기에 써요', onkeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); check(); } } });
      area.append(input);
      getAnswer = () => ({ text: input.value, input });
      setTimeout(() => input.focus({ preventScroll: true }), 50);
    }
    setTimeout(() => { if (low) speak('잘 듣고 써 보세요.').then(() => hear()); else hear(); }, 300);

    function check() {
      if (checked) return;
      const ans = getAnswer();
      const typed = norm(ans.text);
      if (!typed) { oops(area, { msg: mode === 'cards' ? '카드를 눌러 문장을 만들어요' : '문장을 먼저 써요', say: low }); return; }
      checked = true;
      checkBtn.disabled = true;
      const target = norm(d.text);
      const ok = typed === target || (d.alt || []).map(norm).includes(typed);
      if (ok) { right++; cheer(checkBtn, { sayText: low ? `잘했어요! ${d.text}` : undefined }); } else { oops(checkBtn, { toast: false }); if (low) speak(`바른 문장은, ${d.text}`); }
      if (ans.input) ans.input.readOnly = true;
      const box = el('div', { class: 'fb-box ' + (ok ? 'ok' : 'no') }, el('p', { class: 'fb-head' }, ok ? '⭕ 바르게 썼어요!' : '❌ 틀린 곳을 살펴봐요.'));
      const sayBtn = () => el('button', { class: 'k-icon', type: 'button', 'aria-label': '바른 문장 듣기', onclick: () => speak(d.text) }, '🔊');
      const join = (arr) => arr.flatMap((s, k) => (k ? [' ', s] : [s]));
      if (ok) {
        box.append(el('p', { class: 'fb-full' }, el('span', { class: 'lbl' }, '바른 문장'), el('span', { class: 'txt' }, d.text), sayBtn()));
      } else if (mode === 'cards') {
        // 카드: 낱말 단위로 비교(LCS) — 하나만 틀려도 뒤가 모두 빨개지지 않게
        const ops = diff(ans.picked.map((c) => c.w), words);
        const keep = new Set();
        let p = 0;
        ops.forEach((o) => { if (o.t === 'same') keep.add(p++); else if (o.t === 'del') p++; });
        $$('.d-card.in', ans.tray).forEach((b, k) => b.classList.add(keep.has(k) ? 'good' : 'bad'));
        box.append(
          el('p', { class: 'd-line' }, el('span', { class: 'lbl' }, '내가 만든 문장'), el('span', { class: 'txt' }, join(ops.filter((o) => o.t !== 'ins').map((o) => el('span', { class: o.t === 'del' ? 'x' : '' }, o.ch))))),
          el('p', { class: 'd-line' }, el('span', { class: 'lbl' }, '바른 문장'), el('span', { class: 'txt' }, join(ops.filter((o) => o.t !== 'del').map((o) => el('span', { class: o.t === 'ins' ? 'miss' : '' }, o.ch)))), sayBtn()),
          el('p', { class: 'd-legend' }, el('span', { class: 'x' }, '빨간 카드'), ' 잘못 고른 카드 · ', el('span', { class: 'miss' }, '초록 낱말'), ' 골라야 할 카드'));
      } else {
        const ops = diff(typed, target);
        box.append(
          el('p', { class: 'd-line' }, el('span', { class: 'lbl' }, '내가 쓴 문장'), el('span', { class: 'txt' }, ops.filter((o) => o.t !== 'ins').map((o) => (o.t === 'del' ? mark(o.ch, 'x') : o.ch)))),
          el('p', { class: 'd-line' }, el('span', { class: 'lbl' }, '바른 문장'), el('span', { class: 'txt' }, ops.filter((o) => o.t !== 'del').map((o) => (o.t === 'ins' ? mark(o.ch, 'miss') : o.ch))), sayBtn()),
          el('p', { class: 'd-legend' }, el('span', { class: 'x' }, '빨간 글자'), ' 고칠 곳 · ', el('span', { class: 'miss' }, '초록 글자'), ' 빠뜨린 곳 · ', el('span', { class: 'miss sp' }, '∨'), ' 띄어쓰기 자리'));
      }
      const nextBtn = el('button', { class: 'k-btn star', type: 'button', onclick: () => { i++; show(); } }, i + 1 >= qs.length ? '결과 보기 🏁' : '다음 문장 ➜');
      fb.append(box, el('div', { class: 'k-row center' }, nextBtn));
      if (ans.paint) $$('.d-deck .d-card').forEach((b) => (b.disabled = true));
      setTimeout(() => { nextBtn.focus({ preventScroll: true }); fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60);
    }
  };
  const finish = () => {
    saveBest(`dict-${grade}`, starsFor(right / qs.length));
    main.append(resultView({ right, total: qs.length, again: start, home: () => go(`g/${grade}`) }));
  };
  start();
}

/* ── 모아 보기 (인쇄) ───────────────────────────── */
function listPage(nStr) {
  const grade = Number(nStr);
  const g = GRADES.find((x) => x.n === grade);
  if (!g) return home();
  screen('print');
  topbar({ title: `${grade}학년 모아 보기`, emoji: '📋', back: () => go(`g/${grade}`) });
  const tps = gradeTopics(grade);
  main.append(
    el('div', { class: 'k-row no-print list-tools' },
      el('button', { class: 'k-btn star', type: 'button', onclick: () => print() }, '🖨️ 인쇄하기'),
      el('span', { class: 'k-sub' }, 'A4 종이에 맞게 인쇄돼요.')),
    el('article', { class: 'sheet' },
      el('header', { class: 'sheet-head' }, el('h1', {}, `✏️ ${grade}학년 맞춤법 모아 보기`), el('p', {}, '아롱별 교실 · 맞춤법 놀이터')),
      tps.map((t) => {
        const items = ITEMS.filter((x) => x.topic === t.id);
        return el('section', { class: 'sheet-sec' },
          el('h2', {}, `${t.emoji} ${t.name}`),
          el('ul', { class: 'rules' }, t.notes.map((r) => el('li', {}, r))),
          el('table', {},
            el('thead', {}, el('tr', {}, el('th', {}, t.punct ? '문장 부호' : '바르게'), el('th', {}, '헷갈리는 말'), el('th', {}, '예문'))),
            el('tbody', {}, items.map((it) => {
              const [a, b] = it.s.split(BLANK);
              const show = (v) => (t.punct ? `${v} ${PUNCT_NAME[v]}` : t.space ? v.split(' ').join(' ∨ ') : v);
              return el('tr', {},
                el('td', { class: 'ok' }, show(it.a)),
                el('td', { class: 'no' }, it.c.filter((c) => c !== it.a).map(show).join(', ')),
                el('td', {}, a, el('b', {}, it.a), b, el('small', { class: 'exp' }, it.e)));
            }))));
      }),
      el('p', { class: 'sheet-note' }, sheetNote(grade))));
}
const sheetNote = (g) => [g <= 2 ? '[ ] 안의 글자는 소리 나는 대로 적은 것이에요. 쓸 때는 바른 글자로 써요.' : '', gradeTopics(g).some((t) => t.space) ? '∨ 표시는 띄어 쓰는 자리예요.' : ''].filter(Boolean).join(' ');

/* ── 바닥글 ───────────────────────────── */
footer(`
<p><b>관련 성취기준 (2022 개정 국어)</b></p>
<ul>
<li>[2국04-02] 소리와 표기가 다를 수 있음을 알고 단어를 바르게 읽고 쓴다. — 1학년 「소리 나는 대로? 바르게!」, 「받침」 · 2학년 「겹받침」, 「된소리」</li>
<li>[2국04-03] 문장과 문장 부호를 알맞게 쓰고 한글에 호기심을 가진다. — 1학년 「문장 부호」 · 2학년 「띄어쓰기 첫걸음」</li>
<li>[4국04-02] 단어를 분류하고 국어사전을 활용하여 능동적인 국어 활동을 한다. — 3·4학년 헷갈리는 낱말, -이/-히, 띄어쓰기</li>
<li>[6국04-06] 글과 담화에 쓰인 단어 및 문장, 띄어쓰기를 민감하게 살펴 바르게 고치는 태도를 지닌다. — 5·6학년 전체</li>
</ul>
<p><b>이렇게 써 보세요</b></p>
<ul>
<li><b>전자칠판으로 함께</b>: 학년 화면의 「칠판으로 함께」 → 한 문제씩 크게 띄우고 ①②③ 중 손을 들게 한 뒤 「정답 보기」(스페이스 키). ← → 키로 넘기고 「섞어서」로 순서를 바꿔요.</li>
<li><b>태블릿으로 혼자</b>: 주제를 골라 10문제씩 연습해요. 답을 고르면 바로 풀이와 바른 문장이 나와요(1·2학년은 소리로 읽어 줘요). 주제마다 별(⭐ 1~3개)이 이 기기에 남아요.</li>
<li><b>받아쓰기</b>: 1·2학년은 헷갈리는 카드가 섞인 낱말 카드로 문장을 만들고, 3~6학년은 직접 써서 띄어쓰기까지 비교해요. 소리가 나지 않는 기기에서는 「선생님이 읽어 줄 문장 보기」를 열어 읽어 주세요.</li>
<li><b>모아 보기</b>: 학년별 규칙과 예문을 A4로 인쇄해 알림장·복습지로 써요.</li>
</ul>
<p>모든 문장은 이 앱을 위해 새로 썼고, 한글 맞춤법·표준어 규정·문장 부호 규정(국립국어원)을 따랐어요. 발음 [ ]는 표준 발음이에요. 숫자로 쓰면 붙여 쓸 수 있는 말(예: 2개)처럼 허용 규정이 있는 경우는 문제로 내지 않았어요.</p>`);

const nav = router({ '': home, g: gradePage, play: practice, board, dict: dictation, list: listPage });
// 시험용: 소리 엔진이 없을 때도 앱은 그대로 돌아가요
window.__spelling = { ITEMS, TOPICS, DICTATION, diff, canSpeak: canSpeak() };
