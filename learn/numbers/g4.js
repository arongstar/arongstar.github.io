// 4학년 큰 수: 만·십만·백만·천만·억·조 — 자릿값(네 자리씩), 읽고 쓰기, 뛰어 세기, 크기 비교
import { el, randInt, pick, shuffle, speak } from '../kit/kit.js';
import { sino } from '../kit/ko.js';
import { block, bigTable, runQuiz, opts, numEl, placeName, keypad } from './lib.js';
import { fixedQuiz, readQuiz, writeQuiz, skipQuiz, compareQuiz, randNum, ieyo, nj } from './stages.js';

const cubes = (k) => el('div', { class: 'nb-blocks' }, el('div', { class: 'nb-bgroup th' }, Array.from({ length: k }, () => block('th'))));
const bigLabel = (v) => el('span', { class: 'nb-lbig' }, numEl(v, { group: 4 }), el('small', {}, sino(v)));
const tokens = (label, k) => el('div', { class: 'nb-tokens' }, Array.from({ length: k }, () => el('span', { class: 'nb-token' }, label)));

const withCls = (qs) => qs.map((q) => (q.label === bigLabel ? { cls: 'nums', ...q } : q));
const manQs = () => {
  const k = randInt(2, 9), m = randInt(2, 9), c = randInt(1, 9);
  return [
    { say: '천 모형이 열 개 있어요. 천이 열 개이면 얼마일까요?', q: '1000이 10개이면?', body: cubes(10), choices: [10000, 1010, 100000, 2000], answer: 10000, label: bigLabel, good: '맞아요! 천이 열 개이면 만이에요. 10000이라고 써요.', hint: '천, 이천, 삼천… 하고 열 번 세어 봐요.' },
    { say: '구천구백구십구보다 1 큰 수는 무엇일까요?', q: '9999보다 1 큰 수는?', choices: [10000, 9998, 99991, 1000], answer: 10000, label: bigLabel, good: '맞아요! 9999 다음 수는 만이에요.', hint: '9999 바로 다음 수예요.' },
    { say: '구천구백구십보다 10 큰 수는 무엇일까요?', q: '9990보다 10 큰 수는?', choices: [10000, 9991, 10090, 9900], answer: 10000, label: bigLabel, good: '맞아요! 구천구백구십보다 십 큰 수는 만이에요.', hint: '10씩 세어 봐요. 9970, 9980, 9990, 그다음은?' },
    { say: '구천보다 1000 큰 수는 무엇일까요?', q: '9000보다 1000 큰 수는?', choices: [10000, 9100, 9001, 19000], answer: 10000, label: bigLabel, good: '맞아요! 구천보다 천 큰 수도 만이에요.', hint: '1000씩 세어 봐요. 7000, 8000, 9000, 그다음은?' },
    { say: '10000은 어떻게 읽을까요?', q: el('span', {}, el('b', { class: 'nb-inline-num' }, '10000'), '은 어떻게 읽을까요?'), choices: ['만', '천', '십만', '백'], answer: '만', good: '맞아요! 10000은 만 또는 일만이라고 읽어요.', hint: '1000이 10개인 수예요.' },
    { say: `만이 ${['', '', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'][k]} 개이면 얼마일까요?`, q: `10000이 ${k}개이면?`, body: tokens('10000', k), choices: [k * 10000, k * 1000, k * 100000, 10000 + k], answer: k * 10000, label: bigLabel, good: `맞아요! ${ieyo(sino(k * 10000))}.`, hint: '만, 이만, 삼만… 하고 세어 봐요.' },
    { say: `${sino(m * 10000 + c * 1000)}은 만이 몇 개, 천이 몇 개인 수일까요?`, q: el('span', {}, el('b', { class: 'nb-inline-num' }, String(m * 10000 + c * 1000)), '은?'), choices: [`${m}|${c}`, `${c}|${m}`, `${m}|0`, `${m * 10 + c}|0`].filter((v, i, a) => a.indexOf(v) === i), answer: `${m}|${c}`, label: (v) => { const [a, b] = v.split('|'); return `만 ${a}개, 천 ${b}개`; }, cols: 1, cls: 'reading', good: `맞아요! 만이 ${m}개, 천이 ${c}개예요.`, hint: '만의 자리 숫자와 천의 자리 숫자를 봐요.' },
    { say: '만이 열 개이면 얼마일까요?', q: '10000이 10개이면?', body: tokens('10000', 10), choices: [100000, 10010, 1000000, 20000], answer: 100000, label: bigLabel, good: '맞아요! 만이 열 개이면 십만이에요.', hint: '0이 하나 더 붙어요.' },
  ];
};
const unitQs = () => [
  { say: '십만이 열 개이면 얼마일까요?', q: '10만이 10개이면?', body: tokens('10만', 10), choices: [1000000, 100000, 10000000, 1100000], answer: 1000000, label: bigLabel, good: '맞아요! 십만이 열 개이면 백만이에요.', hint: '10만, 20만, 30만… 하고 세어 봐요.' },
  { say: '백만이 열 개이면 얼마일까요?', q: '100만이 10개이면?', body: tokens('100만', 10), choices: [10000000, 1000000, 100000000, 1010000], answer: 10000000, label: bigLabel, good: '맞아요! 백만이 열 개이면 천만이에요.', hint: '100만, 200만, 300만… 하고 세어 봐요.' },
  { say: '천만이 열 개이면 얼마일까요?', q: '1000만이 10개이면?', body: tokens('1000만', 10), choices: [100000000, 10000000, 1000000000, 10010000], answer: 100000000, label: bigLabel, good: '맞아요! 천만이 열 개이면 억이에요. 1억 또는 일억이라고 읽어요.', hint: '1000만보다 0이 하나 더 많아요.' },
  { say: '1억은 천만이 몇 개인 수일까요?', q: '1억은 1000만이 몇 개?', choices: ['10', '100', '1000', '1'], answer: '10', label: (v) => `${v}개`, good: '맞아요! 1억은 천만이 열 개인 수예요.', hint: '천만이 10개이면 1억이었어요.' },
  { say: '1억을 숫자로 쓰면 0이 몇 개일까요?', q: '100000000 — 1억에는 0이 몇 개?', choices: ['8', '7', '9', '12'], answer: '8', label: (v) => `${v}개`, good: '맞아요! 1억은 1 뒤에 0이 여덟 개예요.', hint: '네 자리씩 끊어 세어 봐요. 1 / 0000 / 0000' },
  { say: '천억이 열 개이면 얼마일까요?', q: '1000억이 10개이면?', choices: [1e12, 1e11, 1e13, 1e10], answer: 1e12, label: bigLabel, good: '맞아요! 천억이 열 개이면 조예요. 1조 또는 일조라고 읽어요.', hint: '1000억보다 0이 하나 더 많아요.' },
  { say: '1조를 숫자로 쓰면 0이 몇 개일까요?', q: '1조에는 0이 몇 개?', choices: ['12', '8', '10', '16'], answer: '12', label: (v) => `${v}개`, good: '맞아요! 1조는 1 뒤에 0이 열두 개예요.', hint: '1 / 0000 / 0000 / 0000 — 네 자리씩 세 묶음이에요.' },
  { say: '만이 만 개이면 얼마일까요?', q: '10000이 10000개이면?', choices: [1e8, 1e6, 1e12, 2e4], answer: 1e8, label: bigLabel, good: '맞아요! 만이 만 개이면 억이에요.', hint: '만 단위가 한 번 더 넘어가요. 만 → 억 → 조' },
];

/* 자릿값 표 */
function tableQuiz(ctx) {
  runQuiz(ctx.main, {
    title: '큰 수의 자릿값', n: 8, onEnd: ctx.end,
    gen: (i, used) => {
      const L = i < 4 ? randInt(6, 9) : randInt(9, 13);
      let x, pos, d;
      do { x = randNum(L, 0.2); pos = randInt(4, L - 1); d = +String(x)[L - 1 - pos]; } while (!d || used.includes(x));
      const near = [pos - 1, pos + 1, pos - 4, pos + 4, pos - 2].filter((p) => p >= 0 && p <= 12);
      const body = el('div', { class: 'nb-show' }, numEl(x, { group: 4, hlPos: pos }), bigTable(x, { hl: pos }));
      if (i % 2 === 0) {
        return {
          key: x,
          say: `빨간 숫자 ${d}${nj(d)} 어느 자리 숫자일까요?`, q: `빨간 숫자 ${d}${nj(d)} 어느 자리 숫자일까요?`, body,
          choices: opts(pos, near), answer: pos, label: (p) => `${placeName(p)}의 자리`, cls: 'reading',
          good: `맞아요! ${d}${nj(d)} ${placeName(pos)}의 자리 숫자예요.`, hint: '네 자리씩 끊으면 일, 만, 억, 조 묶음이에요. 묶음 안에서는 일, 십, 백, 천이에요.',
        };
      }
      const val = d * 10 ** pos;
      return {
        key: x,
        say: `빨간 숫자 ${d}${nj(d)} 얼마를 나타낼까요?`, q: `빨간 숫자 ${d}${nj(d)} 나타내는 값은?`, body,
        choices: opts(val, near.map((p) => d * 10 ** p)), answer: val, label: bigLabel, cls: 'reading',
        good: `맞아요! ${placeName(pos)}의 자리 숫자 ${d}${nj(d)} ${sino(val)}${nj(val, '을/를')} 나타내요.`, hint: '빨간 숫자 뒤에 있는 자리만큼 0을 붙여요.',
      };
    },
  });
}

/* 자릿값 표 놀이: 수를 넣고, 칸을 눌러 듣기 */
function exploreStage(ctx) {
  const { main } = ctx;
  let x = 352070000;
  const show = el('div', { class: 'nb-show' });
  const paint = () => {
    const t = bigTable(x);
    t.querySelectorAll('td').forEach((td) => {
      if (!td.textContent) return;
      td.classList.add('tap');
      td.addEventListener('click', () => {
        t.querySelectorAll('td.hl').forEach((c) => c.classList.remove('hl'));
        td.classList.add('hl');
        const pos = +td.dataset.pos, d = +td.textContent;
        speak(d ? `${placeName(pos)}의 자리 숫자 ${d}${nj(d)} ${sino(d * 10 ** pos)}${nj(d * 10 ** pos, '을/를')} 나타내요.` : `${placeName(pos)}의 자리 숫자는 영이에요. 읽지 않아요.`);
      });
    });
    show.replaceChildren(numEl(x, { group: 4 }), t,
      el('button', { type: 'button', class: 'nb-readout', onclick: () => speak(sino(x)) }, el('b', {}, sino(x)), el('small', {}, '🔊 눌러서 듣기')));
  };
  const kp = keypad({ max: 13, group: 4, placeholder: '수를 넣어 봐요', onSubmit: (v) => { x = +v; paint(); speak(sino(x)); kp.clear(); } });
  paint();
  main.replaceChildren(
    el('div', { class: 'nb-qhead' }, el('h2', { class: 'k-h nb-qtitle' }, '자릿값 표 놀이'), el('p', { class: 'k-sub' }, '수를 넣으면 네 자리씩 끊어 표에 나타내요. 칸을 누르면 그 숫자가 나타내는 값을 읽어 줘요.')),
    el('div', { class: 'nb-explore' },
      el('section', { class: 'k-card' }, show),
      el('section', { class: 'k-card nb-exkp' }, kp,
        el('button', { class: 'k-btn small', type: 'button', onclick: () => { x = randNum(randInt(5, 13), 0.3); paint(); speak(sino(x)); } }, '🎲 아무 수나'))),
    el('div', { class: 'k-row center nb-nav' }, el('button', { class: 'k-btn star', type: 'button', onclick: () => ctx.learned('자릿값 표를 잘 살펴봤어요!') }, '다 해 봤어요 ✔')));
  setTimeout(() => speak('수를 넣거나 주사위 단추를 눌러요. 표의 칸을 누르면 그 숫자가 나타내는 값을 읽어 줘요.'), 300);
}

const bigMake = (i) => randNum(i < 3 ? randInt(5, 8) : randInt(9, 13), 0.35);
const writeMake = (i) => randNum(i < 3 ? randInt(5, 7) : randInt(8, 12), 0.4);
function skipStart4(s) {
  const lead = randInt(1, 8) * 10 + randInt(7, 9); // 8~9에서 시작해 받아올림이 일어나게
  return lead * s + (s >= 10 ? randInt(0, 9) * (s / 10) : 0);
}

export const G4_SECTIONS = [
  { id: 'unit', e: '🚀', t: '만, 억, 조 알기' },
  { id: 'place', e: '📊', t: '자릿값과 읽고 쓰기' },
  { id: 'seq', e: '🦘', t: '뛰어 세기와 크기 비교' },
];
export const G4 = [
  { id: 'm-man', sec: 'unit', e: '🔟', t: '만 알아보기', s: '1000이 10개면 10000', run: fixedQuiz('만 알아보기', () => withCls(manQs())) },
  { id: 'm-units', sec: 'unit', e: '🌌', t: '십만부터 조까지', s: '10만, 100만, 1000만, 1억, 1조', run: fixedQuiz('십만부터 조까지', () => withCls(unitQs())) },
  { id: 'm-explore', sec: 'place', e: '🧮', t: '자릿값 표 놀이', s: '수를 넣고 칸을 눌러 듣기', run: exploreStage },
  { id: 'm-table', sec: 'place', e: '📊', t: '큰 수의 자릿값', s: '네 자리씩 끊어 보기', run: tableQuiz },
  { id: 'm-read', sec: 'place', e: '📖', t: '큰 수 읽기', s: '일억 이천삼백만', run: readQuiz({ title: '큰 수 읽기', make: bigMake, hint: '오른쪽부터 네 자리씩 끊고, 왼쪽부터 만, 억, 조를 붙여 읽어요.' }) },
  { id: 'm-write', sec: 'place', e: '✏️', t: '큰 수 쓰기', s: '읽는 말을 숫자로', run: writeQuiz({ title: '큰 수 쓰기', make: writeMake, max: 13, hint: '네 자리씩 묶어 생각해요. 읽지 않은 자리에는 0을 써요.' }) },
  { id: 'm-skip', sec: 'seq', e: '🦘', t: '큰 수 뛰어 세기', s: '만씩, 10만씩, 1억씩, 1조씩', run: skipQuiz({ title: '큰 수 뛰어 세기', steps: [1e4, 1e5, 1e6, 1e8, 1e7, 1e12, 1e5, 1e8], start: skipStart4 }) },
  { id: 'm-compare', sec: 'seq', e: '⚖️', t: '큰 수 크기 비교', s: '자리 수, 높은 자리부터', run: compareQuiz({ title: '큰 수 크기 비교', table: (n, len) => bigTable(n, { len }), pair: (i) => {
    const L = randInt(6, 12);
    const a = randNum(L, 0.25);
    if (i === 0 || i === 3) { const b = randNum(L + pick([-1, 1]), 0.25); return shuffle([a, b]); }
    const s = String(a).split('');
    const p = randInt(0, Math.min(L - 1, 5));
    let b;
    do { const t = [...s]; t[p] = String(randInt(p === 0 ? 1 : 0, 9)); for (let k = p + 1; k < L; k++) t[k] = String(randInt(0, 9)); b = +t.join(''); } while (b === a);
    return shuffle([a, b]);
  } }) },
];
