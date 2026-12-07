// ➕ 덧셈 뺄셈 놀이터 — 물건·10칸 틀·수직선·십 모형으로 보고, 큰 숫자 판으로 답해요.
import { topbar, speak, stopSpeak, sayButton, sfx, cheer, oops, toast, store, router, el, $, dots, resultView, footer, burst } from '../kit/kit.js';
import { sino, counter } from '../kit/ko.js';
import { STAGES, makeSet, DANS, danName, readEq, js, jn, ida } from './gen.js';
import * as V from './viz.js';

const APP = 'addsub';
const db = store(APP);
const main = $('#main');
const S = Object.fromEntries(STAGES.map((s) => [s.id, s]));
const PRAISE = ['잘했어요!', '멋져요!', '딩동댕!', '훌륭해요!', '척척박사!', '최고예요!'];
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];

const best = () => db.get('best', {});
const bestOf = (k) => best()[k] || 0;
function saveBest(k, n) { const b = best(); if ((b[k] || 0) < n) { b[k] = n; db.set('best', b); } }
const starsFor = (right, total) => { const r = total ? right / total : 1; return r >= 0.9 ? 3 : r >= 0.6 ? 2 : 1; };
const starText = (n) => (n ? '⭐'.repeat(n) + '☆'.repeat(3 - n) : '');
const stageStars = (id) => (id === 'times' ? Math.max(0, ...DANS.map((d) => bestOf('times-' + d))) : bestOf(id));

let keyHandler = null;
function setKeys(fn) { keyHandler = fn; }
addEventListener('keydown', (e) => keyHandler?.(e));

/* ── 숫자 판 ───────────────────────────── */
function numPad({ maxLen = 2, onChange, onOk }) {
  let v = '';
  const upd = () => onChange?.(v);
  const press = (k) => {
    if (k === '⌫') { v = v.slice(0, -1); sfx.tap(); }
    else if (k === 'ok') { if (v !== '') onOk?.(v); return; }
    else { if (v.length >= maxLen) v = ''; v = (v === '0' ? '' : v) + k; sfx.tap(); }
    upd();
  };
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'ok'];
  const pad = el('div', { class: 'pad', role: 'group', 'aria-label': '숫자 판' }, keys.map((k) => el('button', { type: 'button', class: 'pkey' + (k === 'ok' ? ' ok' : k === '⌫' ? ' del' : ''), 'aria-label': k === 'ok' ? '확인' : k === '⌫' ? '지우기' : k, dataset: { k }, onclick: () => press(k) }, k === 'ok' ? '확인' : k)));
  setKeys((e) => {
    if (/^[0-9]$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') press('⌫');
    else if (e.key === 'Enter') { e.preventDefault(); press('ok'); }
  });
  return { el: pad, clear() { v = ''; upd(); }, press };
}

/* ── 식 · 가르기 그림 ───────────────────────────── */
const OPS = { '+': '+', '-': '−', '×': '×', '=': '=', '→': '→' };
function eqView(tokens, blank) {
  return el('div', { class: 'eq', 'aria-label': tokens.map((t) => (t === null ? '네모' : t)).join(' ') }, tokens.map((t) => {
    if (t === null) return blank;
    if (typeof t === 'number') return el('span', { class: 'num' }, String(t));
    if (OPS[t]) return el('span', { class: 'op' }, OPS[t]);
    return el('span', { class: 'word' }, t);
  }));
}
function treeView({ top, left, right }, blank) {
  const c = (v) => (v === null ? blank : el('span', { class: 'tnum' }, String(v)));
  return el('div', { class: 'tree' }, el('div', { class: 'tree-top' }, c(top)), el('div', { class: 'tree-lines', 'aria-hidden': 'true' }, el('i'), el('i')), el('div', { class: 'tree-bot' }, c(left), c(right)));
}
const NUMEQ = (t) => t && t.every((x) => typeof x === 'number' || ['+', '-', '×', '=', null].includes(x));
/** 화면에 보이는 풀이 문장(숫자로) */
const afterText = (p) => { const t = afterText0(p); return /[가-힣]$/.test(t) ? t + '.' : t; };
const afterText0 = (p) => p.afterText || (p.kind !== 'choice' && NUMEQ(p.eq) ? readEq(p.eq.map((x) => (x === null ? p.answer : x)), { digits: true }) : p.kind === 'choice' && NUMEQ(p.eq) ? readEq(p.eq, { digits: true }) : p.after);
const blankBox = () => el('span', { class: 'blank', 'aria-label': '답 칸' }, '');

/* ── 장면 만들기 ───────────────────────────── */
function buildScene(p) {
  const s = p.scene;
  if (!s) return null;
  switch (s.type) {
    case 'split': return V.splitScene(s);
    case 'join': return V.joinScene(s);
    case 'story': return V.storyScene(s);
    case 'compare': return V.compareScene(s);
    case 'objs': return V.objsScene(s);
    case 'frames': return V.frames(s.cells);
    case 'make10': return V.make10Scene(s);
    case 'sub10': return V.sub10Scene(s);
    case 'blocks': return V.blocksScene(s);
    case 'family': return V.familyScene(s);
    case 'groups': return V.groups(s);
    case 'storyIcon': return { el: el('div', { class: 'story-icon', 'aria-hidden': 'true' }, s.emoji) };
  }
  return null;
}
/** 힌트: 장면을 움직이거나, 힌트 칸에 모형을 그려요 */
function runHint(p, scene, box) {
  const h = p.hint;
  if (!h) return;
  const put = (node) => { box.replaceChildren(node); box.hidden = false; };
  switch (h.type) {
    case 'splitSet': scene.set(p.scene.a); scene.flash(); break;
    case 'joinMerge': scene.merge(); break;
    case 'joinReveal': scene.reveal(); break;
    case 'pair': scene.pair(); break;
    case 'make10Run': case 'sub10Run': scene.run(); break;
    case 'blocksJoin': case 'blocksCross': if (!box.dataset.done) { scene.hint(); box.dataset.done = 1; } break;
    case 'groupsShow': scene.show?.(); put(V.skipLine(p.scene)); break;
    case 'line': put(V.numberLine(h).el); break;
    case 'objsHint': { const [a, op, b] = p.eq; put(V.numberLine({ min: 0, max: 10, start: a, hops: b ? [op === '+' ? b : -b] : [] }).el); break; }
    case 'frames': {
      const nf = V.frames(h.cells, { label: h.label });
      if (p.scene?.type === 'frames' && scene?.el?.isConnected) { nf.el.classList.add('k-pop'); scene.el.replaceWith(nf.el); scene.el = nf.el; } // 같은 틀이면 그 자리에서 바꿔요
      else put(nf.el);
      break;
    }
    case 'regroupAdd': if (box.hidden) put(V.regroupAdd(h).el); break;
    case 'regroupSub': if (box.hidden) put(V.regroupSub(h).el); break;
    case 'bar': put(V.bar(h)); break;
    case 'skip': put(el('div', {}, V.skipLine(h))); break;
    case 'array': put(V.arrayView(h)); break;
  }
}

/* ── 처음 화면 ───────────────────────────── */
function home() {
  setKeys(null);
  topbar({ title: '덧셈 뺄셈 놀이터', emoji: '➕', home: '../', help: '학년을 고르고, 해 보고 싶은 놀이를 눌러요. 칠판 단추를 누르면 선생님과 함께 큰 화면으로 풀 수 있어요.' });
  const grade = db.get('grade', 1), mode = db.get('mode', 'play');
  const gBtn = (g) => el('button', { type: 'button', class: 'seg' + (grade === g ? ' on' : ''), 'aria-pressed': String(grade === g), onclick: () => { db.set('grade', g); sfx.tap(); home(); } }, `${g}학년`);
  const mBtn = (m, label) => el('button', { type: 'button', class: 'seg' + (mode === m ? ' on' : ''), 'aria-pressed': String(mode === m), onclick: () => { db.set('mode', m); sfx.tap(); home(); } }, label);
  const list = STAGES.filter((s) => s.g === grade);
  const sems = [...new Set(list.map((s) => s.sem))];
  main.replaceChildren(
    el('div', { class: 'hero' },
      el('h2', { class: 'k-h' }, '➕ 덧셈 뺄셈 놀이터 ', sayButton('덧셈 뺄셈 놀이터예요. 학년을 고르고, 해 보고 싶은 놀이를 눌러요.')),
      el('p', { class: 'k-sub' }, '물건 · 10칸 틀 · 수직선으로 보면서 풀어요')),
    el('div', { class: 'segs' }, el('div', { class: 'segbox', role: 'group', 'aria-label': '학년' }, gBtn(1), gBtn(2)), el('div', { class: 'segbox', role: 'group', 'aria-label': '하는 방법' }, mBtn('play', '✏️ 혼자 풀기'), mBtn('board', '📺 칠판으로 함께'))),
    ...sems.map((sem) => el('section', { class: 'sem' },
      el('h3', { class: 'sem-h' }, grade === 1 ? `1학년 ${sem}` : `2학년 · ${sem}`),
      el('div', { class: 'k-tiles' }, list.filter((s) => s.sem === sem).map((s) => {
        const n = stageStars(s.id);
        return el('a', { class: 'k-tile', href: `#${mode}/${s.id}`, onclick: () => sfx.tap() },
          n ? el('span', { class: 'k-badge done' }, starText(n)) : null,
          el('span', { class: 'e', 'aria-hidden': 'true' }, s.e),
          el('b', {}, `${s.no} ${s.name}`),
          el('small', {}, s.desc));
      })))));
  speakOnce('home', '학년을 고르고, 해 보고 싶은 놀이를 눌러요.');
}
let lastSpoken = '';
function speakOnce(key, text) { if (lastSpoken === key) return; lastSpoken = key; setTimeout(() => speak(text), 250); }

/* ── 곱셈구구 단 고르기 ───────────────────────────── */
function timesPicker(mode) {
  setKeys(null);
  topbar({ title: '곱셈구구', emoji: '✖️', home: '../', back: () => (location.hash = ''), help: '연습하고 싶은 단을 골라요. 살펴보기를 누르면 곱셈구구를 그림으로 볼 수 있어요.' });
  main.replaceChildren(
    el('h2', { class: 'k-h' }, '✖️ 몇 단을 해 볼까요? ', sayButton('연습하고 싶은 단을 골라요.')),
    el('p', { class: 'k-sub' }, mode === 'board' ? '📺 칠판으로 함께 풀어요' : '단마다 8문제예요'),
    el('div', { class: 'k-tiles dans' },
      el('a', { class: 'k-tile look', href: '#look/2' }, el('span', { class: 'e', 'aria-hidden': 'true' }, '👀'), el('b', {}, '살펴보기'), el('small', {}, '묶음 그림으로 보기')),
      DANS.map((d) => { const n = bestOf('times-' + d); return el('a', { class: 'k-tile', href: `#${mode}/times/${d}` }, n ? el('span', { class: 'k-badge done' }, starText(n)) : null, el('span', { class: 'e dan' }, d === 'mix' ? '🎲' : d === '01' ? '0·1' : d), el('b', {}, danName(d)), el('small', {}, d === 'mix' ? '2~9단 섞어서' : d === '01' ? '0의 곱, 1의 곱' : `${d}씩 뛰어 세기`)); })));
  speakOnce('picker', '연습하고 싶은 단을 골라요.');
}

/* ── 곱셈구구 살펴보기 ───────────────────────────── */
function look(dArg) {
  setKeys(null);
  let d = Math.max(0, Math.min(9, +dArg || 2)), m = 1;
  topbar({ title: '곱셈구구 살펴보기', emoji: '👀', home: '../', back: () => (location.hash = '#play/times'), help: '단을 고르고, 더하기와 빼기 단추로 묶음 수를 바꾸어 봐요.' });
  const view = el('div', { class: 'k-card look-card' });
  const draw = (sayIt = true) => {
    const p = d * m;
    view.replaceChildren(
      el('div', { class: 'eq big' }, el('span', { class: 'num' }, String(d)), el('span', { class: 'op' }, '×'), el('span', { class: 'num' }, String(m)), el('span', { class: 'op' }, '='), el('span', { class: 'num ans' }, String(p))),
      V.arrayView({ size: d, count: m }),
      el('div', { class: 'k-row center' },
        el('button', { class: 'k-btn', type: 'button', disabled: m <= 0, onclick: () => { m--; sfx.tap(); draw(); } }, '➖ 한 묶음 빼기'),
        el('button', { class: 'k-btn star', type: 'button', disabled: m >= 9, onclick: () => { m++; sfx.pop(); draw(); } }, '➕ 한 묶음 더')));
    if (sayIt) speak(readEq([d, '×', m, '=', p]));
  };
  main.replaceChildren(
    el('div', { class: 'danbar', role: 'group', 'aria-label': '단 고르기' }, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => el('button', { type: 'button', class: 'seg' + (k === d ? ' on' : ''), 'aria-pressed': String(k === d), onclick: () => { location.hash = '#look/' + k; } }, `${k}단`))),
    view);
  draw(false);
  speakOnce('look' + d, `${sino(d)}단을 살펴봐요. 한 묶음 더 단추를 눌러 봐요.`);
}

/* ── 문제 풀기 ───────────────────────────── */
function play(id, arg) {
  const st = S[id];
  if (!st) return (location.hash = '');
  if (id === 'times' && !DANS.includes(arg)) return timesPicker('play');
  const key = id === 'times' ? 'times-' + arg : id;
  const title = id === 'times' ? `곱셈구구 ${danName(arg)}` : st.name;
  const probs = makeSet(id, arg);
  let i = 0, right = 0;
  const back = () => (location.hash = id === 'times' ? '#play/times' : '');
  topbar({ title, emoji: st.e, home: '../', back, help: () => probs[i]?.say || '' });

  const show = () => {
    if (i >= probs.length) return finish();
    const p = probs[i];
    globalThis.__addsub = { p }; // 시험(e2e)용으로 지금 문제를 읽을 수 있게 둬요
    let tries = 0, done = false;
    const blank = blankBox();
    const scene = buildScene(p);
    const hintBox = el('div', { class: 'hintbox', hidden: true });
    const afterBox = el('div', { class: 'after', hidden: true });
    const side = el('div', { class: 'side' });
    const card = el('div', { class: 'k-card qcard' });
    const hintBtn = p.hint ? el('button', { class: 'k-btn small hint-btn', type: 'button', onclick: () => { sfx.tap(); runHint(p, scene, hintBox); if (p.hintSay) speak(p.hintSay); } }, '💡 힌트') : null;
    const prompt = el('div', { class: 'prompt' }, el('p', { class: 'qtext' }, p.text), sayButton(() => p.say));
    card.append(prompt);
    if (p.given) card.append(el('div', { class: 'given' }, eqView(p.given, null)));
    if (scene) card.append(el('div', { class: 'scene' }, scene.el));
    card.append(hintBox);
    if (p.eq && p.kind !== 'explore') card.append(el('div', { class: 'eqrow' }, eqView(p.eq, p.kind === 'choice' ? null : blank)));
    if (p.tree) card.append(el('div', { class: 'eqrow' }, treeView(p.tree, blank)));
    card.append(afterBox);

    const nextBtn = () => el('button', { class: 'k-btn star next-btn k-pop', type: 'button', onclick: () => { i++; show(); } }, i + 1 >= probs.length ? '결과 보기 🏁' : '다음 ➜');
    const finishProblem = (gotIt, sayFirst) => {
      done = true;
      if (gotIt) right++;
      const msg = pickOne(PRAISE);
      if (gotIt) cheer(card, { msg, sayText: `${msg} ${p.after || ''}` });
      else speak(`${sayFirst} ${p.after || ''}`);
      if (p.after) { afterBox.textContent = '🔊 ' + afterText(p); afterBox.hidden = false; afterBox.onclick = () => speak(p.after); }
      side.replaceChildren(nextBtn());
      setKeys((e) => { if (e.key === 'Enter') { e.preventDefault(); i++; show(); } });
      side.querySelector('.next-btn')?.focus({ preventScroll: true });
    };

    if (p.kind === 'pad') {
      const maxLen = 2;
      const pad = numPad({
        maxLen,
        onChange: (v) => { blank.textContent = v; blank.classList.toggle('typing', !!v); blank.classList.remove('bad'); },
        onOk: (v) => {
          if (done) return;
          if (+v === p.answer) { blank.classList.add('good'); finishProblem(tries === 0); return; }
          tries++;
          blank.classList.add('bad');
          oops(blank, { say: true, sayText: tries === 1 ? '다시 해 볼까요? 힌트를 보여 줄게요.' : '' , toast: true });
          setTimeout(() => { if (!done) pad.clear(); }, 600);
          if (tries === 1 && p.hint) { runHint(p, scene, hintBox); if (p.hintSay) speak(p.hintSay, { queue: true }); }
          if (tries >= 2) {
            setTimeout(() => { blank.textContent = String(p.answer); blank.classList.remove('bad'); blank.classList.add('shown'); }, 650);
            finishProblem(false, `정답은 ${ida(p.answer)}.`);
          }
        },
      });
      side.append(pad.el);
    } else if (p.kind === 'choice') {
      const box = el('div', { class: 'choices' + (p.wide ? ' wide' : '') });
      p.choices.forEach((c) => {
        const b = el('button', { type: 'button', class: 'k-choice', onclick: () => {
          if (done || b.classList.contains('bad')) return;
          if (c.ok) { b.classList.add('good'); finishProblem(tries === 0); return; }
          tries++; b.classList.add('bad'); oops(b, { say: true });
          if (tries >= 2) { [...box.querySelectorAll('.k-choice')][p.choices.findIndex((x) => x.ok)].classList.add('good'); finishProblem(false, '정답은 이것이에요.'); }
        } }, c.label.replace(/ - /g, ' − '));
        box.append(el('div', { class: 'choice-row' }, b, p.wide ? sayButton(c.say || c.label) : null));
      });
      side.append(box);
    } else if (p.kind === 'explore') {
      const n = p.n, found = new Set();
      const chips = el('div', { class: 'found' });
      const prog = el('p', { class: 'prog' });
      const updProg = () => { prog.textContent = `${n - 1}가지 중 ${found.size}가지를 찾았어요`; };
      updProg();
      const rec = el('button', { class: 'k-btn star rec', type: 'button', onclick: () => {
        if (done) return;
        const [l, r] = scene.counts();
        if (!l || !r) { oops(rec, { msg: '두 접시에 모두 담아요', say: true, sayText: '두 접시에 모두 담아야 해요.' }); return; }
        const k = `${l}-${r}`;
        if (found.has(k)) { toast('이미 찾았어요'); speak('이미 찾은 방법이에요. 물건을 옮겨서 다른 방법을 찾아봐요.'); return; }
        found.add(k); sfx.good(); burst(rec, 6);
        chips.replaceChildren(...[...found].sort((x, y) => +x.split('-')[0] - +y.split('-')[0]).map((f) => { const [x, y] = f.split('-'); return el('span', { class: 'fchip k-pop' }, `${jn(+x, '과/와')} ${y}`); }));
        updProg();
        speak(`${js(n, '은/는')} ${js(l, '과/와')} ${js(r, '으로/로')} 가를 수 있어요.`);
        if (found.size === n - 1) { done = true; setTimeout(() => { done = false; finishProblem(true); }, 900); }
      } }, '📝 기록하기');
      p.after = `${js(n, '을/를')} 가르는 방법을 모두 찾았어요.`; p.afterText = `${jn(n, '을/를')} 가르는 방법을 모두 찾았어요.`;
      side.append(rec);
      card.insertBefore(el('div', { class: 'found-box' }, prog, chips), afterBox);
      if (hintBtn) hintBtn.remove();
      p.hint = null;
      // 탐험 힌트: 아직 못 찾은 방법을 접시에 놓아 줘요
      const exHint = el('button', { class: 'k-btn small hint-btn', type: 'button', onclick: () => {
        for (let l = 1; l < n; l++) if (!found.has(`${l}-${n - l}`)) { scene.set(l); scene.flash(); speak(`이렇게 나누어 볼까요? ${js(l, '과/와')} ${sino(n - l)}. 기록하기를 눌러요.`); return; }
      } }, '💡 힌트');
      card.querySelector('.prompt').append(exHint);
    }
    if (hintBtn) prompt.append(hintBtn);

    main.replaceChildren(
      el('div', { class: 'play-head' }, el('span', { class: 'k-badge' }, `${st.g}학년 ${st.no}`), dots(probs.length, i, i)),
      el('div', { class: 'play-grid' + (p.kind === 'choice' && p.wide ? ' stack' : '') }, card, side));
    if (p.kind !== 'pad') setKeys(null);
    setTimeout(() => speak(p.say), 200);
  };

  const finish = () => {
    setKeys(null);
    const n = starsFor(right, probs.length);
    saveBest(key, n);
    let next = null, nextLabel = '다음 단계';
    if (id === 'times') { const k = DANS.indexOf(arg); if (k >= 0 && k < DANS.length - 1) { next = () => (location.hash = `#play/times/${DANS[k + 1]}`); nextLabel = danName(DANS[k + 1]); } }
    else { const k = STAGES.indexOf(st), nx = STAGES[k + 1]; if (nx && nx.g === st.g) next = () => (location.hash = `#play/${nx.id}`); }
    main.replaceChildren(resultView({ right, total: probs.length, again: () => play(id, arg), next, nextLabel, home: () => (location.hash = id === 'times' ? '#play/times' : '') }));
  };
  show();
}

/* ── 칠판 (함께 풀기) ───────────────────────────── */
function board(id, arg) {
  const st = S[id];
  if (!st) return (location.hash = '');
  if (id === 'times' && !DANS.includes(arg)) return timesPicker('board');
  setKeys(null);
  let probs = [], i = 0;
  const title = (id === 'times' ? `곱셈구구 ${danName(arg)}` : st.name) + ' · 칠판';
  topbar({ title, emoji: '📺', home: '../', back: () => (location.hash = id === 'times' ? '#board/times' : ''), help: '모두 함께 생각해 보고, 정답 보기 단추를 눌러요.' });
  const nextP = () => {
    if (i >= probs.length) { probs = makeSet(id, arg).filter((p) => p.kind !== 'explore'); i = 0; }
    return probs[i++];
  };
  const show = () => {
    const p = nextP();
    const blank = el('span', { class: 'blank q' }, '?');
    const scene = buildScene(p);
    const hintBox = el('div', { class: 'hintbox', hidden: true });
    const afterBox = el('div', { class: 'after', hidden: true });
    const card = el('div', { class: 'k-card bcard' });
    card.append(el('div', { class: 'prompt' }, el('p', { class: 'qtext' }, p.text), sayButton(() => p.say)));
    if (p.given) card.append(el('div', { class: 'given' }, eqView(p.given, null)));
    if (scene) card.append(el('div', { class: 'scene' }, scene.el));
    card.append(hintBox);
    if (p.eq) card.append(el('div', { class: 'eqrow' }, eqView(p.eq, p.kind === 'choice' ? null : blank)));
    if (p.tree) card.append(el('div', { class: 'eqrow' }, treeView(p.tree, blank)));
    let chBox = null;
    if (p.kind === 'choice') { chBox = el('div', { class: 'choices wide' }, p.choices.map((c) => el('div', { class: 'choice-row' }, el('span', { class: 'k-choice static', dataset: { ok: c.ok ? 1 : '' } }, c.label.replace(/ - /g, ' − ')), sayButton(c.say || c.label)))); card.append(chBox); }
    card.append(afterBox);
    const reveal = () => {
      if (p.kind === 'choice') chBox.querySelectorAll('[data-ok="1"]').forEach((b) => b.classList.add('good'));
      else { blank.textContent = String(p.answer); blank.classList.add('good', 'k-pop'); }
      sfx.good(); burst(card, 8);
      if (p.after) { afterBox.textContent = '🔊 ' + afterText(p); afterBox.hidden = false; speak(p.after); }
    };
    main.replaceChildren(card, el('div', { class: 'k-row center board-btns' },
      p.hint ? el('button', { class: 'k-btn', type: 'button', onclick: () => { runHint(p, scene, hintBox); if (p.hintSay) speak(p.hintSay); } }, '💡 모형 보기') : null,
      el('button', { class: 'k-btn star', type: 'button', onclick: reveal }, '👀 정답 보기'),
      el('button', { class: 'k-btn blue', type: 'button', onclick: () => { sfx.tap(); show(); } }, '다음 문제 ➜')));
    // 선생님 키보드: Enter·스페이스 = 정답 보기, → = 다음 문제
    setKeys((e) => { if (e.key === 'ArrowRight') show(); else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reveal(); } });
    setTimeout(() => speak(p.say), 200);
  };
  show();
}

/* ── 시작 ───────────────────────────── */
footer(`
<p><b>관련 성취기준(2022 개정 수학 1~2학년군)</b><br>
[2수01-04] 하나의 수를 두 수로 분해하고 두 수를 하나의 수로 합성하는 활동을 통하여 수 감각을 기른다. (① 가르기 ② 모으기 ⑥ 10 만들기)<br>
[2수01-05] 덧셈과 뺄셈이 이루어지는 실생활 상황과 연결하여 덧셈과 뺄셈의 의미를 이해한다. (③ ④ ⑤)<br>
[2수01-06] 두 자리 수의 범위에서 덧셈과 뺄셈의 계산 원리를 이해하고 그 계산을 할 수 있다. (⑦ ⑨ ⑩ ⑪, 2학년 ① ②)<br>
[2수01-07] 덧셈과 뺄셈의 관계를 이해한다. (2학년 ③) · [2수01-08] 세 수의 덧셈과 뺄셈을 할 수 있다. (⑧)<br>
[2수01-09] □가 사용된 덧셈식과 뺄셈식을 만들고, □의 값을 구할 수 있다. (2학년 ④)<br>
[2수01-10] 곱셈이 이루어지는 실생활 상황과 연결하여 곱셈의 의미를 이해한다. · [2수01-11] 곱셈구구를 이해하고 외운다. (2학년 ⑤ ⑥)</p>
<p><b>이렇게 써 보세요</b><br>
· <b>전자칠판으로 함께</b>: 처음 화면에서 「📺 칠판으로 함께」를 고르면 큰 문제가 한 개씩 나와요. 다 함께 생각한 뒤 「💡 모형 보기」(10칸 틀·수직선·십 모형)로 확인하고 「👀 정답 보기」를 눌러요.<br>
· <b>태블릿으로 혼자</b>: 한 단계는 6~10문제예요. 키보드 없이 화면의 숫자 판으로 답해요. 한 번 틀리면 모형 힌트가 나오고, 두 번 틀리면 정답을 알려 주고 다음으로 넘어가요. 시간 제한과 순위는 없어요.<br>
· 계산보다 <b>모형으로 이해하기</b>가 먼저예요. ⑨에서는 「10 만들기」, ⑩에서는 「10에서 빼기」, 2학년에서는 「낱개 10개 → 십 모형」 단추로 움직이는 과정을 보여 주세요.<br>
· 1학년 1학기 문제는 9까지의 수, ⑨ ⑩은 받아올림·받아내림이 꼭 있는 문제만 나와요. 2학년 덧셈은 합이 99까지예요.<br>
· 이야기 문제는 모두 새로 지은 짧은 이야기예요. 모은 별은 이 기기에만 저장돼요.</p>`);

router({ '': home, play, board, look });
