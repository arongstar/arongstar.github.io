// 2학년: 백, 세 자리 수, 천, 네 자리 수 — 자릿값, 읽고 쓰기, 뛰어 세기, 크기 비교
import { el, speak, sfx, pick, randInt, shuffle } from '../kit/kit.js';
import { sino, counter } from '../kit/ko.js';
import { blocks, block, placeTable, runQuiz, opts, nearNumbers, numEl } from './lib.js';
import { fixedQuiz, readQuiz, writeQuiz, skipQuiz, compareQuiz, randNum, ieyo, irago, nj, eun } from './stages.js';

const rods = (k, kind = 't') => el('div', { class: `nb-blocks` }, el('div', { class: `nb-bgroup ${kind}` }, Array.from({ length: k }, () => block(kind))));
const PN = ['일', '십', '백', '천'];
const blkLabel = (n) => {
  const ds = String(n).padStart(4, '0').split('').map(Number);
  const parts = [];
  if (ds[0]) parts.push(`천 ${ds[0]}`);
  parts.push(`백 ${ds[1]}`, `십 ${ds[2]}`, `일 ${ds[3]}`);
  return el('span', { class: 'nb-blabel' }, parts.map((p) => el('span', {}, p)));
};

/* 백과 몇백 */
const hundredQs = () => {
  const ks = shuffle([2, 3, 4, 5, 6, 7, 8, 9]);
  const many = (k) => ({
    say: '백 모형이 몇 개인지 세어 봐요. 모두 얼마일까요?', q: '모두 얼마일까요?', body: rods(k, 'h'),
    choices: [k * 100, k * 10, (k + 1) * 100, k * 1000 > 9999 ? (k - 1) * 100 : k * 1000], answer: k * 100,
    good: `맞아요! 백이 ${counter(k)} 개이면 ${ieyo(sino(k * 100))}.`, hint: '백, 이백, 삼백… 하고 세어 봐요.',
  });
  return [
    { say: '십 모형이 열 개 있어요. 십이 열 개이면 얼마일까요?', q: '10이 10개이면?', body: rods(10, 't'), choices: [100, 20, 1000, 110], answer: 100, good: '맞아요! 십이 열 개이면 백이에요. 100이라고 써요.', hint: '십, 이십, 삼십… 하고 열 번 세어 봐요.' },
    { say: '구십구보다 1 큰 수는 무엇일까요?', q: '99보다 1 큰 수는?', choices: [100, 98, 90, 1000], answer: 100, good: '맞아요! 구십구 다음 수는 백이에요.', hint: '99 바로 다음 수예요.' },
    { say: '구십보다 10 큰 수는 무엇일까요?', q: '90보다 10 큰 수는?', choices: [100, 91, 80, 190], answer: 100, good: '맞아요! 구십보다 십 큰 수는 백이에요.', hint: '10씩 세어 봐요. 70, 80, 90, 그다음은?' },
    many(ks[0]), many(ks[1]), many(ks[2]),
    { say: `${sino(ks[3] * 100)}은 백이 몇 개인 수일까요?`, q: el('span', {}, el('b', { class: 'nb-inline-num' }, String(ks[3] * 100)), '은 100이 몇 개?'), choices: [ks[3], ks[3] * 10, ks[3] * 100, ks[3] + 1].map(String), answer: String(ks[3]), label: (v) => `${v}개`, good: `맞아요! 백이 ${counter(ks[3])} 개예요.`, hint: '백의 자리 숫자를 봐요.' },
    { say: '백 모형과 십 모형을 세어 봐요. 모두 얼마일까요?', q: '모두 얼마일까요?', body: blocks(ks[4] * 100 + 30), choices: [ks[4] * 100 + 30, ks[4] * 10 + 3, ks[4] * 100 + 3, (ks[4] + 1) * 100 + 30], answer: ks[4] * 100 + 30, good: `맞아요! ${ieyo(sino(ks[4] * 100 + 30))}.`, hint: '백 모형부터 세고, 십 모형을 세어요. 일 모형이 없으면 일의 자리에 0을 써요.' },
  ];
};

/* 세 자리·네 자리 수 모형 */
function blocksQuiz(title, L) {
  return (ctx) => runQuiz(ctx.main, {
    title, n: 8, onEnd: ctx.end,
    gen: (i, used) => {
      let x; do { x = randNum(L, 0.2); } while (used.includes(x));
      const showBlocks = i % 2 === 0;
      if (showBlocks) {
        return {
          key: x,
          say: '수 모형을 세어 봐요. 모두 얼마일까요?', q: '수 모형이 나타내는 수는?',
          body: el('div', { class: 'nb-blkbox' }, blocks(x), placeTable(x, { len: L, hide: [...Array(L).keys()] })),
          choices: opts(x, nearNumbers(x, 5)), answer: x, cls: 'digits',
          good: `맞아요! ${ieyo(sino(x))}.`, hint: L === 4 ? '천 모형, 백 모형, 십 모형, 일 모형 차례로 세어요. 없는 모형은 0이에요.' : '백 모형, 십 모형, 일 모형 차례로 세어요. 없는 모형은 0이에요.',
        };
      }
      const wrongs = nearNumbers(x, 5);
      return {
        key: x,
        say: `${sino(x)}! 이 수를 수 모형으로 나타내면 어떻게 될까요?`,
        q: el('span', {}, el('b', { class: 'nb-inline-num' }, String(x)), '을(를) 수 모형으로 나타내면?'.replace('을(를)', nj(x, '을/를'))),
        body: placeTable(x, { len: L, values: false }),
        choices: opts(x, wrongs), answer: x, label: blkLabel, cols: 2, cls: 'blk',
        good: `맞아요! ${ieyo(sino(x))}.`, hint: '자릿값 표에서 각 자리 숫자만큼 모형이 있어요.',
      };
    },
  });
}

const fourQs = () => [
  { say: '백 모형이 열 개 있어요. 백이 열 개이면 얼마일까요?', q: '100이 10개이면?', body: rods(10, 'h'), choices: [1000, 110, 10000, 200], answer: 1000, good: '맞아요! 백이 열 개이면 천이에요. 1000이라고 써요.', hint: '백, 이백, 삼백… 하고 열 번 세어 봐요.' },
  { say: '구백구십구보다 1 큰 수는 무엇일까요?', q: '999보다 1 큰 수는?', choices: [1000, 998, 100, 9991], answer: 1000, good: '맞아요! 구백구십구 다음 수는 천이에요.', hint: '999 바로 다음 수예요.' },
  { say: '구백보다 100 큰 수는 무엇일까요?', q: '900보다 100 큰 수는?', choices: [1000, 901, 910, 800], answer: 1000, good: '맞아요! 구백보다 백 큰 수는 천이에요.', hint: '100씩 세어 봐요. 700, 800, 900, 그다음은?' },
];
function fourQuiz(ctx) {
  const fixed = fourQs();
  // 앞의 3문제는 천 알아보기, 뒤의 5문제는 모형 보고 수 찾기
  runQuiz(ctx.main, {
    title: '천과 네 자리 수', n: 8, onEnd: ctx.end,
    gen: (i, used) => {
      if (i < 3) return { key: 'f' + i, cls: 'digits', ...fixed[i], choices: shuffle(fixed[i].choices) };
      let x; do { x = randNum(4, 0.2); } while (used.includes(x));
      return {
        key: x, say: '수 모형을 세어 봐요. 모두 얼마일까요?', q: '수 모형이 나타내는 수는?',
        body: el('div', { class: 'nb-blkbox' }, blocks(x), placeTable(x, { len: 4, hide: [0, 1, 2, 3] })),
        choices: opts(x, nearNumbers(x, 5)), answer: x, cls: 'digits',
        good: `맞아요! ${ieyo(sino(x))}.`, hint: '천 모형, 백 모형, 십 모형, 일 모형 차례로 세어요. 없는 모형은 0이에요.',
      };
    },
  });
}

/* 모형으로 만들기 */
function buildQuiz(ctx) {
  runQuiz(ctx.main, {
    title: '수 모형으로 만들기', n: 6, onEnd: ctx.end,
    gen: (i, used) => {
      const L = i < 2 ? 3 : 4;
      let x; do { x = +Array.from({ length: L }, (_, k) => (k === 0 ? randInt(1, 5) : Math.random() < 0.2 ? 0 : randInt(1, 6))).join(''); } while (used.includes(x));
      const R = sino(x);
      return {
        key: x,
        say: `${R}! 더하기, 빼기 단추를 눌러서 수 모형으로 만들어 봐요.`,
        q: el('span', {}, '모형으로 만들어요: ', el('b', { class: 'nb-inline-word' }, R)),
        custom: (api) => {
          const cnt = [0, 0, 0, 0]; // 천 백 십 일
          const kinds = ['th', 'h', 't', 'o'];
          const names = ['천', '백', '십', '일'];
          const use = L === 4 ? [0, 1, 2, 3] : [1, 2, 3];
          const view = el('div', { class: 'nb-buildview' });
          const now = el('div', { class: 'nb-buildnow' });
          const paint = () => {
            const v = cnt[0] * 1000 + cnt[1] * 100 + cnt[2] * 10 + cnt[3];
            view.replaceChildren(v ? blocks(v) : el('span', { class: 'ph' }, '아래 ➕ 단추를 눌러요'));
            now.textContent = `지금: ${v}`;
          };
          const rows = use.map((k) => {
            const num = el('b', { class: 'nb-cnt' }, '0');
            const ch = (d) => { cnt[k] = Math.max(0, Math.min(9, cnt[k] + d)); num.textContent = cnt[k]; sfx.tap(); paint(); };
            return el('div', { class: 'nb-ctrl ' + kinds[k] },
              el('span', { class: 'nb-ctrl-ico' }, block(kinds[k])),
              el('span', { class: 'nb-ctrl-name' }, `${names[k]} 모형`),
              el('button', { type: 'button', class: 'nb-pm', 'aria-label': `${names[k]} 모형 빼기`, onclick: () => ch(-1) }, '−'),
              num,
              el('button', { type: 'button', class: 'nb-pm', 'aria-label': `${names[k]} 모형 더하기`, onclick: () => ch(1) }, '+'));
          });
          const done = el('button', { class: 'k-btn star', type: 'button' }, '✅ 다 만들었어요');
          done.addEventListener('click', () => {
            const v = cnt[0] * 1000 + cnt[1] * 100 + cnt[2] * 10 + cnt[3];
            if (v === x) { done.disabled = true; api.right(view, `맞아요! ${R}, ${x}.`); }
            else {
              const ds = String(x).padStart(4, '0').split('').map(Number);
              const k = [0, 1, 2, 3].find((j) => cnt[j] !== ds[j]);
              api.wrong(view, `${names[k]} 모형의 수를 다시 봐요. ${R}에서 ${names[k]}의 자리를 찾아봐요.`);
            }
          });
          paint();
          return el('div', { class: 'nb-buildq' }, el('div', { class: 'nb-buildl' }, view, now), el('div', { class: 'nb-buildr' }, rows, done));
        },
      };
    },
  });
}

/* 자릿값 */
function placeQuiz(ctx) {
  runQuiz(ctx.main, {
    title: '자릿값', n: 8, onEnd: ctx.end,
    gen: (i, used) => {
      const L = i < 3 ? 3 : 4;
      let x, pos, d;
      do { x = randNum(L, 0.1); pos = randInt(0, L - 1); d = +String(x)[L - 1 - pos]; } while (!d || used.includes(x) || String(x).split('').filter((c) => +c === d).length > 1);
      const val = d * 10 ** pos;
      const s = String(x);
      const num = el('span', { class: 'nb-num-big' }, [...s].map((c, j) => el('span', { class: L - 1 - j === pos ? 'hl' : '' }, c)));
      const wrongs = [0, 1, 2, 3].filter((p) => p < L + 1 && p !== pos).map((p) => d * 10 ** p);
      return {
        key: x,
        say: `빨간 숫자 ${d}${nj(d)} 얼마를 나타낼까요?`,
        q: `빨간 숫자 ${d}${nj(d)} 얼마를 나타낼까요?`,
        body: el('div', { class: 'nb-show' }, num, placeTable(x, { len: L })),
        choices: opts(val, wrongs), answer: val, cls: 'digits nums',
        good: `맞아요! ${d}${nj(d)} ${PN[pos]}의 자리 숫자이고, ${sino(val)}${nj(val, '을/를')} 나타내요.`,
        hint: `${d}${nj(d, '이/가')} 어느 자리에 있는지 자릿값 표에서 찾아봐요.`,
      };
    },
  });
}

/** 뛰어 세기 시작 수: 받아올림이 일어나는 곳을 지나가게 */
function skipStart2(s) {
  if (s === 1) return randInt(100, 999) * 10 - randInt(1, 3);
  if (s === 10) return randInt(10, 99) * 100 - randInt(1, 3) * 10 + randInt(0, 9);
  if (s === 100) return randInt(1, 9) * 1000 - randInt(1, 3) * 100 + randInt(0, 99);
  return randInt(1, 5) * 1000 + randInt(0, 9) * 100 + randInt(0, 99);
}

export const G2_SECTIONS = [
  { id: 'three', e: '💯', t: '백과 세 자리 수' },
  { id: 'four', e: '🧊', t: '천과 네 자리 수' },
  { id: 'rw', e: '🗣️', t: '읽고 쓰기' },
  { id: 'seq', e: '🦘', t: '뛰어 세기와 크기 비교' },
];
export const G2 = [
  { id: 'h-100', sec: 'three', e: '💯', t: '백 알아보기', s: '10이 10개면 100, 몇백', run: fixedQuiz('백 알아보기', hundredQs) },
  { id: 'h-3digit', sec: 'three', e: '🧱', t: '세 자리 수', s: '백·십·일 모형과 자릿값 표', run: blocksQuiz('세 자리 수', 3) },
  { id: 'h-4digit', sec: 'four', e: '🧊', t: '천과 네 자리 수', s: '100이 10개면 1000', run: fourQuiz },
  { id: 'h-place', sec: 'four', e: '🔦', t: '자릿값', s: '3251에서 2는 200', run: placeQuiz },
  { id: 'h-build', sec: 'four', e: '🏗️', t: '모형으로 만들기', s: '듣고 수 모형 놓기', run: buildQuiz },
  { id: 'h-read', sec: 'rw', e: '📖', t: '수 읽기', s: '3251 → 삼천이백오십일', run: readQuiz({ title: '수 읽기', make: (i) => randNum(i < 3 ? 3 : 4, 0.25), hint: '높은 자리부터 읽어요. 0인 자리는 읽지 않아요.' }) },
  { id: 'h-write', sec: 'rw', e: '✏️', t: '듣고 수 쓰기', s: '삼천이백오십일 → 3251', run: writeQuiz({ title: '듣고 수 쓰기', make: (i) => randNum(i < 3 ? 3 : 4, 0.25), max: 4 }) },
  { id: 'h-skip', sec: 'seq', e: '🦘', t: '뛰어 세기', s: '1씩, 10씩, 100씩, 1000씩', run: skipQuiz({ title: '뛰어 세기', steps: [100, 10, 1000, 1, 100, 10, 1000, 100], start: skipStart2 }) },
  { id: 'h-compare', sec: 'seq', e: '⚖️', t: '크기 비교', s: '어느 수가 더 클까요', run: compareQuiz({ title: '크기 비교', table: (n, len) => placeTable(n, { len }), pair: (i) => {
    const L = i < 2 ? 3 : 4;
    const a = randNum(L, 0.15);
    const s = String(a).split('');
    const p = randInt(0, L - 1);
    let b;
    do { const t = [...s]; t[p] = String(randInt(p === 0 ? 1 : 0, 9)); for (let k = p + 1; k < L; k++) t[k] = String(randInt(0, 9)); b = +t.join(''); } while (b === a);
    return Math.random() < 0.5 ? [a, b] : [b, a];
  } }) },
];
