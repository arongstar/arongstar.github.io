// 🔤 한글 놀이터 — 자음·모음 → 글자 만들기 → 받침 → 낱말 → 문장
// 기록은 이 기기(localStorage 'learn.hangul.v1')에만 남아요. 서버로 아무것도 보내지 않아요.
import {
  topbar, speak, stopSpeak, sayButton, sfx, cheer, oops, toast, burst, dots, resultView,
  store, router, el, shuffle, sample, pick, choicesWith, sleep, footer,
} from '../kit/kit.js';
import { createTracePad } from '../kit/trace.js';
import { compose, decompose, CONSONANT_NAME, VOWEL_NAME, jamoSay, josa } from '../kit/ko.js';
import * as D from './data.js';

const S = store('hangul');
const main = document.getElementById('main');

/* ── 화면 도우미 ───────────────────────────── */
let tok = 0; // 화면이 바뀌면 늦게 오는 일(setTimeout)을 버려요
const later = (fn, ms) => { const t = tok; setTimeout(() => { if (t === tok) fn(); }, ms); };
const alive = (t) => t === tok;
const autoSay = (text) => later(() => speak(text), 350);
const go = (h) => { if (location.hash.replace(/^#\/?/, '') === h) R.refresh(); else location.hash = h; };

function newScreen({ title, emoji, back = null, help = null, cls = '' }) {
  tok++;
  stopSpeak();
  topbar({ title, emoji, home: '../', back: back != null ? () => { sfx.tap(); go(back); } : null, help });
  main.className = 'k-main hg ' + cls;
  main.replaceChildren();
  return tok;
}
const tabs = (base, cur, items) => el('nav', { class: 'hg-tabs', 'aria-label': '활동 고르기' },
  items.map(([id, label]) => el('a', { class: 'k-btn small' + (id === cur ? ' star' : ''), href: `#${base}/${id}`, 'aria-current': id === cur ? 'page' : null, onclick: () => sfx.tap() }, label)));
const btn = (label, onclick, cls = '') => el('button', { class: 'k-btn ' + cls, type: 'button', onclick }, label);

const done = () => S.get('done', {});
function setDone(id) { const d = done(); if (!d[id]) { d[id] = true; S.set('done', d); } }
const traced = () => S.get('traced', {});
function markTraced(j) { const t = traced(); if (!t[j]) { t[j] = true; S.set('traced', t); } }

/** 예시 낱말에서 그 글자만 색칠 */
function markWord(word, hi) {
  let used = false;
  return [...word].map((ch) => (!used && ch === hi ? ((used = true), el('mark', {}, ch)) : ch));
}
const vw = () => document.documentElement.clientWidth || innerWidth;

/* ── 단계 ───────────────────────────── */
const firstUndone = (list) => Math.max(0, list.findIndex((x) => !traced()[x.j]));
const STAGES = [
  { id: 'cons', n: 1, e: '🐣', name: '자음 알기', sub: 'ㄱ ㄴ ㄷ … ㅎ 이름과 소리', list: () => D.CONSONANTS, start: () => `cons/${firstUndone(D.CONSONANTS)}` },
  { id: 'vow', n: 2, e: '🌈', name: '모음 알기', sub: 'ㅏ ㅑ ㅓ ㅕ … ㅣ 소리', list: () => D.VOWELS, start: () => `vow/${firstUndone(D.VOWELS)}` },
  { id: 'listen', n: 3, e: '👂', name: '소리 듣고 고르기', sub: '듣고 맞는 글자 찾기', start: () => 'listen' },
  { id: 'make', n: 4, e: '🧩', name: '글자 만들기', sub: '자음 + 모음 = 글자', start: () => 'make/play' },
  { id: 'bat', n: 5, e: '🧱', name: '받침 글자', sub: '곰 · 밥 · 공 · 달', start: () => 'bat/play' },
  { id: 'word', n: 6, e: '🍎', name: '낱말', sub: '그림 보고 읽고 쓰기', start: () => 'word' },
  { id: 'sent', n: 7, e: '💬', name: '문장', sub: '띄어쓰기와 문장 부호', start: () => 'sent' },
  { id: 'more', n: 8, e: '🚀', name: '더 배우기', sub: 'ㄲ ㄸ ㅃ · ㅐ ㅔ ㅘ ㅢ', list: () => D.MORE, start: () => `more/${firstUndone(D.MORE)}` },
];
const STAGE = Object.fromEntries(STAGES.map((s) => [s.id, s]));

/* ── 처음 화면 ───────────────────────────── */
const HOME_SAY = '한글 놀이터예요. 1단계부터 차례로 눌러 보세요. 끝낸 단계에는 별이 붙어요.';
function home() {
  newScreen({ title: '한글 놀이터', emoji: '✏️', help: HOME_SAY, cls: 'hg-home' });
  const d = done(), tr = traced();
  main.append(
    el('section', { class: 'hg-hero' },
      el('div', { class: 'hg-hero-e', 'aria-hidden': 'true' }, 'ㄱ ㅏ 가'),
      el('div', { class: 'hg-hero-t' },
        el('h2', { class: 'k-h' }, '한글 놀이터'),
        el('p', { class: 'k-sub' }, '자음·모음부터 낱말, 문장까지 차례로 배워요.')),
      sayButton(HOME_SAY, '🔊', 'k-icon hg-say')),
    el('div', { class: 'k-tiles hg-tiles' }, STAGES.map((st) => {
      let badge = null;
      if (d[st.id]) badge = el('span', { class: 'k-badge done' }, '⭐ 끝');
      else if (st.list) {
        const k = st.list().filter((x) => tr[x.j]).length;
        if (k) badge = el('span', { class: 'k-badge' }, `${k}/${st.list().length}`);
      } else if (st.id === 'word') {
        const k = ['pick', 'build', 'write'].filter((x) => d['word.' + x]).length;
        if (k) badge = el('span', { class: 'k-badge' }, `${k}/3`);
      }
      return el('a', { class: 'k-tile' + (d[st.id] ? ' is-done' : ''), href: '#' + st.start(), onclick: () => sfx.tap() },
        badge,
        el('span', { class: 'e', 'aria-hidden': 'true' }, st.e),
        el('b', {}, el('span', { class: 'hg-n' }, st.n), st.name),
        el('small', {}, st.sub));
    })));
  autoSay(HOME_SAY);
}

/* ── 1·2·8단계: 자모 하나씩 ───────────────────────────── */
function padSize() {
  const W = vw(), H = innerHeight;
  if (W < 760) return Math.round(Math.max(230, Math.min(W - 60, 400)));
  const col = Math.min(W, 1500) / 2 - 80;
  return Math.round(Math.max(260, Math.min(col, H - 290, 560)));
}

function jamoView(kind, idx) {
  const st = STAGE[kind];
  const list = st.list();
  const i = Math.min(Math.max(parseInt(idx, 10) || 0, 0), list.length - 1);
  const it = list[i];
  const isCons = !!CONSONANT_NAME[it.j];
  const name = jamoSay(it.j);
  const pron = isCons ? (it.sound ? `${name}. ${it.sound}.` : `${name}. 이응은 첫소리에서는 소리가 나지 않아요.`) : `${name}.`;
  const exSay = `${it.word}의 ${it.hi}.`;
  const full = `${pron} ${exSay}`;

  const resLine = el('div', { class: 'jm-res', 'aria-live': 'polite' });
  const nextBtn = btn(i < list.length - 1 ? '다음 글자 ▶' : '🏁 다 했어요', () => { sfx.tap(); go(i < list.length - 1 ? `${kind}/${i + 1}` : ''); }, 'star');
  const prevBtn = btn('◀ 앞 글자', () => { sfx.tap(); go(`${kind}/${i - 1}`); });
  prevBtn.disabled = i === 0;

  const finishOne = (score) => {
    markTraced(it.j);
    const chip = main.querySelector(`.jm-chip[data-i="${i}"]`);
    chip?.classList.add('done');
    resLine.textContent = '⭐'.repeat(Math.max(1, score));
    cheer(pad.el, { msg: score === 3 ? '완벽해요!' : '잘했어요!' });
    nextBtn.classList.add('hg-pulse');
    if (list.every((x) => traced()[x.j]) && !done()[kind]) {
      setDone(kind);
      later(() => { sfx.win(); toast(`🏁 ${josa(st.name, '을/를')} 다 했어요!`, 1800); burst(nextBtn, 16); speak(`${josa(st.name, '을/를')} 다 했어요! 정말 잘했어요.`); }, 1500);
    }
  };

  const pad = createTracePad({
    text: it.j, size: padSize(),
    onStroke: (n, ok, why) => {
      if (pad?.mode !== 'strokes') { sfx.tap(); return; }
      if (ok) sfx.pop(); else { sfx.bad(); speak(why); }
    },
    onDone: (r) => { if (r.mode === 'strokes') finishOne(r.score); },
  });
  const strokeMode = pad.mode === 'strokes';
  const how = strokeMode ? '빨간 점에서 시작해서 노란 길을 따라 써 봐요.' : '흐린 글씨 위에 따라 쓰고, 다 썼어요를 눌러요.';

  newScreen({ title: st.name, emoji: st.e, back: '', help: `${full} ${how}`, cls: 'hg-jamo' });

  const demoBtn = btn('▶ 획순 보기', async () => {
    sfx.tap(); demoBtn.disabled = true;
    if (strokeMode) speak(`${name}, 쓰는 순서를 잘 보세요.`);
    await pad.demo();
    demoBtn.disabled = false;
  }, 'small blue');
  if (!strokeMode) demoBtn.textContent = '▶ 보기';
  const clearBtn = btn('🧽 지우기', () => { sfx.tap(); pad.clear(); resLine.textContent = ''; }, 'small');
  const checkBtn = strokeMode ? null : btn('✅ 다 썼어요', () => {
    if (pad.isEmpty()) { speak('먼저 흐린 글씨 위에 써 봐요.'); toast('✏️ 먼저 써 봐요'); return; }
    const r = pad.check();
    if (r.score >= 1) finishOne(r.score);
    else oops(pad.el, { say: true, msg: '흐린 글씨를 따라 다시 써 봐요' });
  }, 'small star');

  const tr = traced();
  main.append(
    el('nav', { class: 'jm-strip', 'aria-label': '글자 고르기' }, list.map((x, k) =>
      el('a', { class: 'jm-chip' + (k === i ? ' now' : '') + (tr[x.j] ? ' done' : ''), href: `#${kind}/${k}`, 'data-i': k, 'aria-label': `${x.j} ${jamoSay(x.j)}`, 'aria-current': k === i ? 'true' : null, onclick: () => sfx.tap() }, x.j))),
    el('div', { class: 'jm-wrap' },
      el('section', { class: 'k-card jm-card' },
        el('div', { class: 'jm-top' },
          el('button', { class: 'jm-glyph', type: 'button', 'aria-label': `${it.j} ${name} 소리 듣기`, onclick: () => speak(full) }, it.j),
          el('div', { class: 'jm-info' },
            el('div', { class: 'jm-name' }, el('span', {}, name), sayButton(pron)),
            el('div', { class: 'jm-sound' }, isCons ? (it.sound ? ['소리 ', el('b', {}, `[${it.sound}]`)] : '첫소리에서는 소리가 없어요 🤫') : ['소리 ', el('b', {}, `[${name}]`)]))),
        el('button', { class: 'jm-ex', type: 'button', onclick: () => speak(exSay), 'aria-label': `${it.word} 듣기` },
          el('span', { class: 'e', 'aria-hidden': 'true' }, it.e),
          el('span', { class: 'w' }, markWord(it.word, it.hi)),
          el('span', { class: 's', 'aria-hidden': 'true' }, '🔊'))),
      el('section', { class: 'jm-pad' },
        el('p', { class: 'jm-how' }, strokeMode ? '✏️ 빨간 점부터 따라 써요' : '✏️ 흐린 글씨를 따라 써요'),
        pad.el,
        el('div', { class: 'k-row center' }, demoBtn, clearBtn, checkBtn),
        resLine)),
    el('div', { class: 'k-row center jm-nav' }, prevBtn, nextBtn));
  autoSay(`${full} ${how}`);
}

/* ── 문제 돌리기 (5~10문제 → 결과) ───────────────────────────── */
function runQuiz(cfg) {
  const { id, title, emoji, back = '', make, view, next, nextLabel } = cfg;
  const qs = make();
  let k = 0, right = 0;
  const show = () => {
    let curSay = '';
    newScreen({ title, emoji, back, help: () => curSay, cls: 'hg-quiz' });
    if (k >= qs.length) {
      if (id) setDone(id);
      if (cfg.onFinish) cfg.onFinish();
      main.append(resultView({ right, total: qs.length, again: () => { sfx.tap(); runQuiz(cfg); }, next: next ? () => go(next) : null, nextLabel, home: () => go(back) }));
      return;
    }
    let first = true, over = false;
    const adv = () => { k++; show(); };
    const api = {
      ok(target, opts = {}) {
        if (over) return;
        if (opts.advance === false) { cheer(target, opts); return; }
        over = true; if (first) right++;
        cheer(target, opts);
        later(adv, opts.wait ?? 1700);
      },
      no(target, opts = {}) { first = false; oops(target, opts); },
      miss() { first = false; },
      next() { if (over) return; over = true; if (first) right++; adv(); },
      say(t) { curSay = t; },
    };
    const v = view(qs[k], api, k);
    curSay = curSay || v.say;
    main.append(dots(qs.length, k, k), v.node);
    if (v.say) autoSay(v.say);
  };
  show();
}

/* ── 3단계: 소리 듣고 고르기 ───────────────────────────── */
function listenQuiz() {
  const st = STAGE.listen;
  const C = D.CONSONANTS.map((x) => ({ j: x.j, say: CONSONANT_NAME[x.j], c: 1 }));
  const V = D.VOWELS.map((x) => ({ j: x.j, say: VOWEL_NAME[x.j], c: 0 }));
  runQuiz({
    id: 'listen', title: st.name, emoji: st.e, back: '', next: 'make/play', nextLabel: '글자 만들기',
    make: () => shuffle([...sample(C, 4), ...sample(V, 4)]),
    view: (q, api) => {
      const ch = choicesWith(q, q.c ? C : V, 4, (x) => x.j);
      const say = `${q.say}. ${josa(q.say, '을/를')} 찾아 눌러요.`;
      const node = el('div', { class: 'hg-q' },
        el('p', { class: 'k-sub hg-ask' }, '👂 잘 듣고 알맞은 글자를 눌러요.'),
        el('button', { class: 'k-btn star hg-listen', type: 'button', onclick: () => speak(q.say) }, '🔊 다시 듣기'),
        el('div', { class: 'k-choices hg-glyphs' }, ch.map((c) => el('button', {
          class: 'k-choice hg-glyph', type: 'button', 'aria-label': c.j,
          onclick: (e) => {
            const b = e.currentTarget;
            if (c.j === q.j) { b.classList.add('good'); api.ok(b, { sayText: `${q.say}! ${pick(['맞아요.', '딩동댕!', '잘했어요.'])}` }); }
            else {
              b.classList.add('bad'); api.no(b);
              later(() => { b.classList.remove('bad'); speak(`이건 ${josa(c.say, '이에요/예요')}. 다시 들어 봐요. ${q.say}.`); }, 450);
            }
          },
        }, c.j))));
      return { node, say };
    },
  });
}

/* ── 자음·모음(·받침) 고르기 판 ───────────────────────────── */
const C14 = D.CONSONANTS.map((x) => x.j);
const V10 = D.VOWELS.map((x) => x.j);
function builder({ jong = false, onPick }) {
  const sel = { c: null, v: null, t: '' };
  const groups = [];
  const group = (kind, label, list) => {
    const g = el('div', { class: `bd-group bd-${kind}` },
      el('div', { class: 'bd-label' }, label),
      el('div', { class: 'bd-keys' }, list.map((j) => el('button', {
        class: 'bd-key', type: 'button', 'data-j': j, 'aria-label': j ? jamoSay(j) : '받침 없음',
        onclick: () => { sel[kind] = j; paint(); onPick?.(sel, kind, j); },
      }, j || '없음'))));
    g.kind = kind; groups.push(g); return g;
  };
  const node = el('div', { class: 'bd' + (jong ? ' has-jong' : '') },
    group('c', '자음', C14), group('v', '모음', V10), jong ? group('t', '받침', ['', ...D.BATCHIM]) : null);
  function paint() {
    for (const g of groups) for (const b of g.querySelectorAll('.bd-key')) b.classList.toggle('on', sel[g.kind] === b.dataset.j || (g.kind === 't' && sel.t === '' && b.dataset.j === '' && sel.c));
  }
  return {
    el: node, sel,
    set(c, v, t = '') { sel.c = c; sel.v = v; sel.t = t; paint(); },
    reset() { sel.c = null; sel.v = null; sel.t = ''; paint(); },
    syl: () => (sel.c && sel.v ? compose(sel.c, sel.v, sel.t) : ''),
  };
}
/** ㄱ + ㅏ (+ ㅁ) = 감 식 보여 주기 */
function equation() {
  const box = (cls) => el('span', { class: 'eq-box ' + cls });
  const c = box('c'), v = box('v'), t = box('t'), r = el('button', { class: 'eq-out', type: 'button', 'aria-label': '만든 글자 듣기' });
  const tPart = [el('span', { class: 'eq-op t-op' }, '+'), t];
  const node = el('div', { class: 'eq' }, c, el('span', { class: 'eq-op' }, '+'), v, ...tPart, el('span', { class: 'eq-op' }, '='), r);
  r.onclick = () => r.textContent && speak(r.textContent);
  return {
    el: node,
    show(sel, withJong) {
      c.textContent = sel.c || '?'; v.textContent = sel.v || '?';
      t.textContent = sel.t || '없음'; tPart.forEach((x) => (x.hidden = !withJong));
      const s = sel.c && sel.v ? compose(sel.c, sel.v, withJong ? sel.t : '') : '';
      r.textContent = s; r.classList.toggle('empty', !s);
      r.classList.remove('k-pop'); void r.offsetWidth; if (s) r.classList.add('k-pop');
      return s;
    },
  };
}

/* ── 4단계: 글자 만들기 ───────────────────────────── */
const MAKE_TABS = [['play', '🧩 만들어 보기'], ['table', '📋 가갸거겨 표'], ['quiz', '✏️ 문제 풀기']];
function makeView(tab = 'play') {
  if (tab === 'quiz') return makeQuiz();
  const st = STAGE.make;
  if (tab === 'table') return makeTable();
  const say = '자음 하나, 모음 하나를 눌러서 글자를 만들어요. 만든 글자를 누르면 읽어 줘요.';
  newScreen({ title: st.name, emoji: st.e, back: '', help: say, cls: 'hg-make' });
  const eq = equation();
  const b = builder({ onPick: (sel, kind, j) => { const s = eq.show(sel, false); sfx.tap(); speak(s ? (kind === 'c' ? `${jamoSay(j)}, ${s}` : s) : jamoSay(j)); } });
  b.set('ㄱ', 'ㅏ'); eq.show(b.sel, false);
  main.append(tabs('make', 'play', MAKE_TABS), el('section', { class: 'k-card mk-card' }, eq.el, b.el));
  autoSay(say);
}

function makeTable() {
  const st = STAGE.make;
  const say = '글자를 누르면 읽어 줘요. 왼쪽 자음을 누르면 한 줄을 차례로 읽어 줘요.';
  newScreen({ title: st.name, emoji: st.e, back: '', help: say, cls: 'hg-make' });
  const t = tok;
  let hl = [];
  const clearHl = () => { hl.forEach((x) => x.classList.remove('hl')); hl = []; };
  const light = (...els) => { clearHl(); els.forEach((x) => x?.classList.add('hl')); hl = els.filter(Boolean); };
  const cells = [];
  const tbl = el('table', { class: 'gt' },
    el('thead', {}, el('tr', {}, el('th', { class: 'gt-corner', 'aria-hidden': 'true' }, ''), V10.map((v) => el('th', {}, el('button', { class: 'gt-h v', type: 'button', onclick: (e) => { light(e.currentTarget); speak(VOWEL_NAME[v]); } }, v))))),
    el('tbody', {}, C14.map((c, r) => {
      cells[r] = [];
      return el('tr', {},
        el('th', {}, el('button', { class: 'gt-h c', type: 'button', 'aria-label': `${CONSONANT_NAME[c]} 줄 읽기`, onclick: () => readRow(r) }, c)),
        V10.map((v, ci) => el('td', {}, cells[r][ci] = el('button', { class: 'gt-c', type: 'button', onclick: (e) => { light(e.currentTarget); speak(compose(c, v)); } }, compose(c, v)))));
    })));
  let reading = 0;
  async function readRow(r) {
    const my = ++reading;
    for (let ci = 0; ci < V10.length; ci++) {
      if (!alive(t) || my !== reading) return;
      light(cells[r][ci]);
      await speak(compose(C14[r], V10[ci]), { rate: 0.8 });
      await sleep(120);
    }
    if (alive(t) && my === reading) clearHl();
  }
  main.append(tabs('make', 'table', MAKE_TABS),
    el('p', { class: 'k-sub hg-ask' }, '👆 글자를 누르면 읽어 줘요. 왼쪽 자음을 누르면 한 줄을 읽어요.'),
    el('div', { class: 'gt-wrap' }, tbl));
  autoSay(say);
}

function makeQuiz() {
  const st = STAGE.make;
  runQuiz({
    id: 'make', title: st.name + ' 문제', emoji: st.e, back: 'make/play', next: 'bat/play', nextLabel: '받침 글자',
    make: () => {
      const all = [];
      for (const c of C14) for (const v of V10) all.push(compose(c, v));
      return sample(all, 6);
    },
    view: (target, api) => {
      const d = decompose(target);
      const say = `${target} 글자를 만들어 보세요. 자음과 모음을 하나씩 눌러요.`;
      const eq = equation();
      let lock = false;
      const b = builder({
        onPick: (sel) => {
          if (lock) return;
          sfx.tap();
          const s = eq.show(sel, false);
          if (!s) return;
          if (s === target) { lock = true; api.ok(eq.el, { sayText: `${s}! ${pick(['딩동댕!', '잘 만들었어요.', '맞아요.'])}` }); }
          else {
            lock = true;
            api.no(eq.el, { msg: `'${s}' 글자가 됐어요` });
            speak(`${josa(s, '이/가')} 됐어요. 다시 해 봐요.`);
            later(() => { b.reset(); eq.show(b.sel, false); lock = false; }, 1300);
          }
        },
      });
      eq.show(b.sel, false);
      const node = el('div', { class: 'hg-q' },
        el('div', { class: 'mk-target' },
          el('span', { class: 'lbl' }, '만들 글자'),
          el('button', { class: 'mk-goal', type: 'button', onclick: () => speak(target) }, target),
          sayButton(target),
          el('button', { class: 'k-btn small ghost', type: 'button', onclick: () => speak(`${josa(CONSONANT_NAME[d.cho], '과/와')} ${VOWEL_NAME[d.jung]}를 골라요.`) }, '💡 도움')),
        el('section', { class: 'k-card mk-card' }, eq.el, b.el));
      return { node, say };
    },
  });
}

/* ── 5단계: 받침 글자 ───────────────────────────── */
const PIC = Object.fromEntries([...D.WORDS.map((x) => [x.w, x.e]), ...D.BATCHIM_WORDS.map((x) => [x.w, x.e])]);
const BAT_TABS = [['play', '🧱 받침 붙여 보기'], ['quiz', '✏️ 문제 풀기']];
function batView(tab = 'play') {
  if (tab === 'quiz') return batQuiz();
  const st = STAGE.bat;
  const say = '글자 아래에 받침을 붙여 봐요. 받침을 바꾸면 소리가 달라져요.';
  newScreen({ title: st.name, emoji: st.e, back: '', help: say, cls: 'hg-make' });
  const eq = equation();
  const pic = el('div', { class: 'bt-pic', 'aria-hidden': 'true' });
  const showPic = (s) => { pic.textContent = PIC[s] || ''; };
  const b = builder({
    jong: true,
    onPick: (sel, kind, j) => {
      sfx.tap();
      const s = eq.show(sel, true); showPic(s);
      if (!s) return speak(jamoSay(j));
      speak(kind === 't' && j ? `${jamoSay(j)} 받침, ${s}` : s);
    },
  });
  b.set('ㄱ', 'ㅗ', 'ㅁ'); showPic(eq.show(b.sel, true));
  main.append(tabs('bat', 'play', BAT_TABS),
    el('section', { class: 'k-card mk-card' }, el('div', { class: 'bt-row' }, eq.el, pic), b.el));
  autoSay(say);
}

function batQuiz() {
  const st = STAGE.bat;
  runQuiz({
    id: 'bat', title: st.name + ' 문제', emoji: st.e, back: 'bat/play', next: 'word', nextLabel: '낱말',
    make: () => {
      const singles = shuffle(D.BATCHIM_WORDS.filter((x) => x.w.length === 1));
      const listen = singles.slice(0, 4).map((x) => ({ ...x, type: 'listen' }));
      const rest = D.BATCHIM_WORDS.filter((x) => !listen.some((l) => l.w === x.w));
      const build = sample(rest, 4).map((x) => ({ ...x, type: 'build' }));
      return build.flatMap((b, i) => [b, listen[i]]);
    },
    view: (q, api) => {
      const syl = q.w[q.at], d = decompose(syl), base = compose(d.cho, d.jung);
      if (q.type === 'build') {
        const say = `${q.w}. ${base}에 어떤 받침을 붙일까요?`;
        const slot = el('span', { class: 'bt-slot' }, base, el('i', { 'aria-hidden': 'true' }, '?'));
        const word = el('div', { class: 'bt-word' }, [...q.w].map((ch, k) => (k === q.at ? slot : el('span', {}, ch))));
        const node = el('div', { class: 'hg-q' },
          el('div', { class: 'q-emoji', 'aria-hidden': 'true' }, q.e),
          el('div', { class: 'k-row center' }, word, sayButton(q.w)),
          el('p', { class: 'k-sub hg-ask' }, '🧱 알맞은 받침을 골라요.'),
          el('div', { class: 'k-choices hg-glyphs' }, choicesWith(d.jong, D.BATCHIM, 4).map((j) => el('button', {
            class: 'k-choice hg-glyph', type: 'button', 'aria-label': `${jamoSay(j)} 받침`,
            onclick: (e) => {
              const b = e.currentTarget;
              if (j === d.jong) { b.classList.add('good'); slot.replaceWith(el('span', { class: 'bt-got k-pop' }, syl)); api.ok(b, { sayText: `${q.w}! ${pick(['맞아요.', '딩동댕!'])}` }); }
              else { b.classList.add('bad'); api.no(b); later(() => { b.classList.remove('bad'); speak(`${josa(compose(d.cho, d.jung, j), '이/가')} 돼요. 다시 들어 봐요. ${q.w}.`); }, 450); }
            },
          }, j))));
        return { node, say };
      }
      const say = `잘 듣고 알맞은 글자를 골라요. ${q.w}.`;
      const node = el('div', { class: 'hg-q' },
        el('div', { class: 'q-emoji', 'aria-hidden': 'true' }, q.e),
        el('button', { class: 'k-btn star hg-listen', type: 'button', onclick: () => speak(q.w) }, '🔊 다시 듣기'),
        el('div', { class: 'k-choices hg-glyphs' }, choicesWith(d.jong, D.BATCHIM, 3).map((j) => {
          const s = compose(d.cho, d.jung, j);
          return el('button', {
            class: 'k-choice hg-glyph', type: 'button',
            onclick: (e) => {
              const b = e.currentTarget;
              if (s === syl) { b.classList.add('good'); api.ok(b, { sayText: `${s}! ${pick(['맞아요.', '딩동댕!'])}` }); }
              else { b.classList.add('bad'); api.no(b); later(() => { b.classList.remove('bad'); speak(`이건 ${josa(s, '이에요/예요')}. 다시 들어 봐요. ${q.w}.`); }, 450); }
            },
          }, s);
        })));
      return { node, say };
    },
  });
}

/* ── 6단계: 낱말 ───────────────────────────── */
const WORD_ACTS = [
  { id: 'pick', e: '🖼️', name: '그림 보고 고르기', sub: '그림에 맞는 낱말' },
  { id: 'build', e: '🧩', name: '낱말 만들기', sub: '글자 카드를 차례로' },
  { id: 'write', e: '✏️', name: '낱말 따라 쓰기', sub: '흐린 글씨 위에 써요' },
];
function wordDone(act) {
  setDone('word.' + act);
  if (WORD_ACTS.every((a) => done()['word.' + a.id])) setDone('word');
}
function wordView(act) {
  if (act === 'pick') return wordPick();
  if (act === 'build') return wordBuild();
  if (act === 'write') return wordWrite();
  const st = STAGE.word;
  const say = '낱말 놀이를 골라요. 그림 보고 고르기, 낱말 만들기, 낱말 따라 쓰기가 있어요.';
  newScreen({ title: st.name, emoji: st.e, back: '', help: say });
  const d = done();
  main.append(
    el('h2', { class: 'k-h' }, '🍎 낱말 놀이'),
    el('p', { class: 'k-sub' }, '그림을 보고 낱말을 읽고, 만들고, 써 봐요.'),
    el('div', { class: 'k-tiles hg-tiles three' }, WORD_ACTS.map((a, k) => el('a', { class: 'k-tile' + (d['word.' + a.id] ? ' is-done' : ''), href: `#word/${a.id}`, onclick: () => sfx.tap() },
      d['word.' + a.id] ? el('span', { class: 'k-badge done' }, '⭐ 끝') : null,
      el('span', { class: 'e', 'aria-hidden': 'true' }, a.e),
      el('b', {}, el('span', { class: 'hg-n' }, k + 1), a.name),
      el('small', {}, a.sub)))));
  autoSay(say);
}

function wordPick() {
  runQuiz({
    title: '그림 보고 고르기', emoji: '🖼️', back: 'word', next: 'word/build', nextLabel: '낱말 만들기', onFinish: () => wordDone('pick'),
    make: () => sample(D.WORDS, 8),
    view: (q, api) => {
      const say = '그림에 맞는 낱말을 골라요.';
      const node = el('div', { class: 'hg-q' },
        el('div', { class: 'q-emoji', 'aria-hidden': 'true' }, q.e),
        el('p', { class: 'k-sub hg-ask' }, '🖼️ 그림에 맞는 낱말을 골라요.'),
        el('div', { class: 'k-choices hg-words' }, choicesWith(q, D.WORDS, 3, (x) => x.w).map((c) => el('button', {
          class: 'k-choice', type: 'button',
          onclick: (e) => {
            const b = e.currentTarget;
            if (c.w === q.w) { b.classList.add('good'); api.ok(b, { sayText: `${q.w}! ${pick(['맞아요.', '딩동댕!', '잘 읽었어요.'])}` }); }
            else { b.classList.add('bad'); api.no(b); later(() => { b.classList.remove('bad'); speak(`이건 ${josa(c.w, '이에요/예요')}. 다시 찾아봐요.`); }, 450); }
          },
        }, c.w))));
      return { node, say };
    },
  });
}

function wordBuild() {
  const SYL = [...new Set(D.WORDS.flatMap((x) => [...x.w]))];
  runQuiz({
    title: '낱말 만들기', emoji: '🧩', back: 'word', next: 'word/write', nextLabel: '낱말 따라 쓰기', onFinish: () => wordDone('build'),
    make: () => sample(D.WORDS.filter((x) => x.w.length >= 2), 6),
    view: (q, api) => {
      const syl = [...q.w];
      const extra = sample(SYL.filter((s) => !syl.includes(s)), syl.length >= 3 ? 2 : 3);
      const slots = syl.map(() => el('span', { class: 'wb-slot' }));
      const row = el('div', { class: 'wb-slots' }, slots);
      let n = 0;
      const say = '그림을 보고, 글자 카드를 차례대로 눌러 낱말을 만들어요.';
      const node = el('div', { class: 'hg-q' },
        el('div', { class: 'q-emoji', 'aria-hidden': 'true' }, q.e),
        el('div', { class: 'k-row center' }, row, el('button', { class: 'k-icon', type: 'button', 'aria-label': '낱말 듣기(도움)', onclick: () => speak(q.w) }, '💡')),
        el('div', { class: 'wb-pool' }, shuffle([...syl, ...extra]).map((s) => el('button', {
          class: 'wb-tile', type: 'button',
          onclick: (e) => {
            const b = e.currentTarget;
            if (n >= syl.length) return;
            if (s === syl[n]) {
              slots[n].textContent = s; slots[n].classList.add('on', 'k-pop'); b.disabled = true; b.classList.add('used'); n++;
              if (n === syl.length) api.ok(row, { sayText: `${q.w}! ${pick(['잘 만들었어요.', '딩동댕!'])}` });
              else { sfx.pop(); speak(s); }
            } else { api.no(b); speak(`${josa(s, '이에요/예요')}. 다시 찾아봐요.`); }
          },
        }, s))));
      return { node, say };
    },
  });
}

/** 자유 모드 따라 쓰기 칸 크기 */
function wordPadDims(text) {
  const n = [...text].length;
  const avail = Math.min(vw() - 48, 900);
  const h = Math.round(Math.min(vw() >= 1600 ? 300 : 250, Math.max(140, avail / n)));
  // 글자 칸(W/n)과 글씨 크기(H×0.78)를 맞추면 칸 나눔 선이 글자 사이에 와요
  const w = Math.round(Math.min(avail, n * h * 0.85));
  return { width: w, height: h };
}

function wordWrite() {
  runQuiz({
    title: '낱말 따라 쓰기', emoji: '✏️', back: 'word', next: 'sent', nextLabel: '문장', onFinish: () => wordDone('write'),
    make: () => sample(D.WORDS.filter((x) => x.w.length <= 3), 5),
    view: (q, api) => {
      const say = `${q.w}. 흐린 글씨 위에 또박또박 따라 쓰고, 다 썼어요를 눌러요.`;
      const pad = createTracePad({ text: q.w, ...wordPadDims(q.w), onStroke: () => sfx.tap() });
      const res = el('div', { class: 'jm-res', 'aria-live': 'polite' });
      let scored = false;
      const nextB = btn('다음 ▶', () => { sfx.tap(); if (!scored) api.miss(); api.next(); }, 'star');
      const node = el('div', { class: 'hg-q' },
        el('div', { class: 'k-row center ww-head' }, el('span', { class: 'q-emoji sm', 'aria-hidden': 'true' }, q.e), el('b', { class: 'ww-word' }, q.w), sayButton(q.w)),
        el('div', { class: 'ww-pad' }, pad.el),
        el('div', { class: 'k-row center' },
          btn('▶ 보기', () => { sfx.tap(); pad.demo(); }, 'small blue'),
          btn('↩ 한 획', () => { sfx.tap(); pad.undo(); }, 'small'),
          btn('🧽 지우기', () => { sfx.tap(); pad.clear(); res.textContent = ''; }, 'small'),
          btn('✅ 다 썼어요', () => {
            if (pad.isEmpty()) { speak('먼저 흐린 글씨 위에 써 봐요.'); toast('✏️ 먼저 써 봐요'); return; }
            const r = pad.check();
            if (r.score >= 1) { scored = true; res.textContent = '⭐'.repeat(r.score); api.ok(pad.el, { advance: false, msg: r.score === 3 ? '아주 바르게 썼어요!' : '잘 썼어요!' }); nextB.classList.add('hg-pulse'); }
            else { api.no(pad.el, { say: true, msg: '흐린 글씨를 따라 다시 써 봐요' }); }
          }, 'small star')),
        res,
        el('div', { class: 'k-row center' }, nextB));
      return { node, say };
    },
  });
}

/* ── 7단계: 문장 ───────────────────────────── */
function sentLines(words, mark) {
  const W = vw();
  const avail = Math.min(W - 48, 1180);
  const cpx = W < 600 ? 54 : W < 1100 ? 66 : W < 1600 ? 80 : 96;
  const max = Math.max(4, Math.floor(avail / cpx));
  const lines = [];
  let cur = '';
  words.forEach((w, i) => {
    const piece = w + (i === words.length - 1 ? mark : '');
    const tryL = cur ? cur + ' ' + piece : piece;
    if (cur && [...tryL].length > max) { lines.push(cur); cur = piece; } else cur = tryL;
  });
  if (cur) lines.push(cur);
  return lines.map((t) => ({ t, width: Math.round(Math.min(avail, [...t].length * cpx * 1.05 + 40)), height: Math.round(cpx * 1.35) }));
}

function sentQuiz() {
  const st = STAGE.sent;
  runQuiz({
    id: 'sent', title: st.name, emoji: st.e, back: '', next: 'more/0', nextLabel: '더 배우기',
    make: () => {
      const by = (m) => D.SENTENCES.filter((s) => s.t.endsWith(m));
      const picked = [...sample(by('.'), 2), ...sample(by('?'), 1), ...sample(by('!'), 1)];
      const rest = D.SENTENCES.filter((s) => !picked.includes(s));
      return shuffle([...picked, pick(rest)]);
    },
    view: (q, api) => {
      const t0 = tok;
      const mark = q.t.slice(-1), body = q.t.slice(0, -1), words = body.split(' ');
      const M = D.MARKS.find((x) => x.m === mark);
      let n = 0, markMiss = 0;
      const slots = words.map((w) => el('span', { class: 'st-slot', style: { minWidth: `${[...w].length * 0.8 + 0.3}em` } }));
      const markSlot = el('span', { class: 'st-slot st-mark' });
      const line = el('div', { class: 'st-line', 'aria-live': 'polite' });
      slots.forEach((s, i) => {
        if (i === words.length - 1) line.append(el('span', { class: 'st-end' }, s, markSlot)); // 문장 부호는 마지막 낱말에 붙여 써요
        else line.append(s, el('span', { class: 'st-gap', title: '띄어 써요' }, '∨'));
      });
      const stage2 = el('div', { class: 'st-stage' });
      const pool = el('div', { class: 'st-pool' }, shuffle(words.map((w, i) => ({ w, i }))).map((o) => el('button', {
        class: 'st-card', type: 'button',
        onclick: (e) => {
          const b = e.currentTarget;
          if (n >= words.length) return;
          if (o.w === words[n]) {
            slots[n].textContent = o.w; slots[n].style.minWidth = '0'; slots[n].classList.add('on', 'k-pop'); b.disabled = true; b.classList.add('used'); n++;
            sfx.pop(); speak(o.w);
            if (n === words.length) later(askMark, 700);
          } else { api.no(b, { msg: '다시 들어 봐요' }); later(() => speak(body), 500); }
        },
      }, o.w)));
      const say = `잘 듣고 낱말 카드를 차례대로 눌러 문장을 만들어요. ${q.t}`;
      function askMark() {
        pool.hidden = true;
        speak('문장 끝에 어떤 문장 부호를 쓸까요?');
        api.say('문장 끝에 어떤 문장 부호를 쓸까요?');
        stage2.replaceChildren(
          el('p', { class: 'k-sub hg-ask' }, '❓ 문장 끝에 어떤 문장 부호를 쓸까요?'),
          el('div', { class: 'st-marks' }, D.MARKS.map((m) => el('button', {
            class: 'k-choice st-markbtn', type: 'button', 'aria-label': m.name,
            onclick: (e) => {
              const b = e.currentTarget;
              if (m.m === mark) {
                b.classList.add('good'); markSlot.textContent = mark; markSlot.classList.add('on', 'k-pop');
                api.ok(b, { advance: false, sayText: `${m.say}! ${M.tip}` });
                later(readPhase, 3600);
              } else {
                b.classList.add('bad'); api.no(b);
                markMiss++;
                later(() => { b.classList.remove('bad'); speak(markMiss >= 2 ? `${M.tip} ${q.t}` : `문장을 다시 잘 들어 봐요. ${q.t}`); }, 450);
              }
            },
          }, el('span', { class: 'mk' }, m.m), el('small', {}, m.name)))));
        stage2.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
      }
      async function readAloud() {
        const parts = [...slots, markSlot];
        for (let i = 0; i < words.length; i++) {
          if (!alive(t0)) return;
          parts.forEach((p) => p.classList.remove('hl'));
          slots[i].classList.add('hl');
          await speak(words[i] + (i === words.length - 1 ? mark : ''), { rate: 0.8 });
          await sleep(220);
        }
        if (!alive(t0)) return;
        parts.forEach((p) => p.classList.remove('hl'));
        await sleep(200);
        if (alive(t0)) speak(q.t);
      }
      function readPhase() {
        api.say(`띄어 읽어요. ${q.t} 그리고 흐린 글씨를 따라 써요.`);
        const pads = sentLines(words, mark).map((L) => createTracePad({ text: L.t, width: L.width, height: L.height, grid: false, onStroke: () => sfx.tap() }));
        const res = el('div', { class: 'jm-res', 'aria-live': 'polite' });
        let scored = false;
        const nextB = btn('다음 문장 ▶', () => { sfx.tap(); api.next(); }, 'star');
        stage2.replaceChildren(
          el('div', { class: 'k-row center' }, btn('🔊 띄어 읽기', () => { sfx.tap(); readAloud(); }, 'small blue'), el('span', { class: 'st-tip' }, '∨에서 띄어 쓰고, 조금 쉬어 읽어요.')),
          el('p', { class: 'k-sub hg-ask' }, '✏️ 흐린 글씨를 따라 써요.'),
          el('div', { class: 'st-pads' }, pads.map((p) => p.el)),
          el('div', { class: 'k-row center' },
            btn('🧽 지우기', () => { sfx.tap(); pads.forEach((p) => p.clear()); res.textContent = ''; }, 'small'),
            btn('✅ 다 썼어요', () => {
              if (pads.every((p) => p.isEmpty())) { speak('먼저 흐린 글씨 위에 써 봐요.'); toast('✏️ 먼저 써 봐요'); return; }
              const sc = Math.round(pads.reduce((s, p) => s + p.check().score, 0) / pads.length);
              if (sc >= 1) { res.textContent = '⭐'.repeat(sc); if (!scored) { scored = true; cheer(pads[0].el, { msg: sc === 3 ? '아주 바르게 썼어요!' : '잘 썼어요!' }); } else sfx.good(); nextB.classList.add('hg-pulse'); }
              else oops(pads[0].el, { say: true, msg: '흐린 글씨를 따라 다시 써 봐요' });
            }, 'small star')),
          res,
          el('div', { class: 'k-row center' }, nextB));
        readAloud();
      }
      const node = el('div', { class: 'hg-q st' },
        el('div', { class: 'st-head' },
          el('span', { class: 'q-emoji sm', 'aria-hidden': 'true' }, q.e),
          el('button', { class: 'k-btn star hg-listen', type: 'button', onclick: () => speak(q.t) }, '🔊 문장 듣기')),
        line, pool, stage2);
      return { node, say };
    },
  });
}

/* ── 바닥글 ───────────────────────────── */
footer(`
<p><b>관련 성취기준</b><br>
[2국04-01] 한글 자모의 이름과 소릿값을 알고 정확하게 발음하고 쓴다.<br>
[2국03-01] 글자와 단어를 바르게 쓴다.<br>
[2국02-01] 글자, 단어, 문장을 소리 내어 읽는다.<br>
[2국02-02] 알맞게 띄어 읽기<br>
[2국04-03] 문장과 문장 부호를 알맞게 쓴다.</p>
<p><b>단계</b> 1 자음 알기(이름·소리·획순 따라 쓰기) → 2 모음 알기 → 3 소리 듣고 고르기 → 4 글자 만들기(가갸거겨 표) → 5 받침 글자 → 6 낱말(고르기·만들기·쓰기) → 7 문장(낱말 카드 늘어놓기·문장 부호·띄어 읽기·따라 쓰기) → 8 더 배우기(쌍자음, ㅐ ㅔ ㅘ ㅢ 등)</p>
<p><b>📺 전자칠판으로 함께</b> ⛶ 전체 화면으로 띄우고, 큰 글자를 함께 소리 내어 읽어요. 한 학생이 나와 획순대로 따라 쓰고, 반 전체는 허공에 손가락으로 같이 써요. 가갸거겨 표에서 왼쪽 자음을 누르면 한 줄을 차례로 읽어 줘요.</p>
<p><b>📱 태블릿으로 혼자</b> 이어폰을 끼고 1단계부터 차례로 해요. 모든 안내는 소리로 읽어 주고(❓ 단추로 다시 듣기), 끝낸 단계에는 ⭐가 붙어요. 시간 제한·점수 순위는 없어요.</p>
<p>읽어 주는 목소리는 기기에 깔린 한국어 음성을 써요. 소리가 안 나면 기기의 음성(TTS) 설정에서 한국어를 확인해 주세요. 낱말과 문장은 이 앱을 위해 새로 쓴 것이에요.</p>
<p><button type="button" class="k-btn small ghost" data-hg-reset>🗑️ 이 기기의 한글 놀이터 기록 지우기</button></p>`);
document.addEventListener('click', (e) => {
  if (!e.target.closest?.('[data-hg-reset]')) return;
  if (confirm('이 기기에 저장된 한글 놀이터 기록(끝낸 단계·따라 쓴 글자)을 지울까요?')) { S.clear(); toast('기록을 지웠어요'); go(''); }
});

/* ── 길 찾기 ───────────────────────────── */
const R = router({
  '': home,
  cons: (i) => jamoView('cons', i),
  vow: (i) => jamoView('vow', i),
  more: (i) => jamoView('more', i),
  listen: listenQuiz,
  make: (t) => makeView(t),
  bat: (t) => batView(t),
  word: (a) => wordView(a),
  sent: sentQuiz,
});
