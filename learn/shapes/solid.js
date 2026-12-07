// 1. 여러 가지 모양 (상자 모양·둥근 기둥 모양·공 모양)
import { el, shuffle, sample, cheer, oops, resultView, sfx } from '../kit/kit.js';
import { josa } from '../kit/ko.js';
import { head, svgEl, tapDrop, runQuiz, pickQ, markDone, say } from './lib.js';
import { solidSvg, SOLID } from './svg.js';

export const THINGS = [
  { e: '📦', n: '택배 상자', s: 'box' }, { e: '🎁', n: '선물 상자', s: 'box' }, { e: '🧊', n: '얼음', s: 'box' }, { e: '🎲', n: '주사위', s: 'box' },
  { e: '🥫', n: '통조림', s: 'cyl' }, { e: '🔋', n: '건전지', s: 'cyl' }, { e: '🥁', n: '북', s: 'cyl' }, { e: '🧻', n: '두루마리 휴지', s: 'cyl' }, { e: '🕯️', n: '양초', s: 'cyl' },
  { e: '⚽', n: '축구공', s: 'ball' }, { e: '🏀', n: '농구공', s: 'ball' }, { e: '🎾', n: '테니스공', s: 'ball' }, { e: '🍊', n: '귤', s: 'ball' }, { e: '🌍', n: '지구본', s: 'ball' }, { e: '🎱', n: '당구공', s: 'ball' },
];
const KINDS = ['box', 'cyl', 'ball'];
const FEEL = {
  box: '평평한 부분이 있고 뾰족한 곳도 있어요.',
  cyl: '위와 아래는 평평하고, 옆은 둥글어요.',
  ball: '모든 곳이 둥글어요.',
};

/** 모양 나누기: 물건을 누르고 → 바구니를 눌러요 */
export function sortRun(root, nav) {
  const items = shuffle(KINDS.flatMap((k) => sample(THINGS.filter((t) => t.s === k), 3)));
  let firstTry = 0, placed = 0;
  const missed = new Set();
  const intro = '물건을 누르고, 같은 모양 바구니를 눌러요.';
  const tray = el('div', { class: 'tray' }, items.map((t) =>
    el('button', { class: 'thing dd-item', type: 'button', 'data-s': t.s, 'aria-label': t.n }, el('span', { class: 'emo' }, t.e))));
  const baskets = KINDS.map((k, i) => el('button', { class: 'basket dd-target', type: 'button', 'data-s': k, 'aria-label': SOLID[k].name + ' 바구니' },
    svgEl(solidSvg(k, 84, i)), el('b', {}, SOLID[k].name), el('div', { class: 'in' })));
  const hint = el('p', { class: 'q-hint', 'aria-live': 'polite' });
  root.append(head('같은 모양끼리 모아요', intro), el('p', { class: 'k-sub center' }, '물건 누르기 → 바구니 누르기 (끌어도 돼요)'), tray, el('div', { class: 'baskets' }, baskets), hint);
  tapDrop({
    items: [...tray.children], targets: baskets,
    onSelect: (it) => { if (it) { const t = items[[...tray.children].indexOf(it)]; say(t.n); } },
    onDrop(it, b) {
      const t = items[[...tray.children].indexOf(it)];
      if (b.dataset.s === t.s) {
        if (!missed.has(t)) firstTry++;
        placed++;
        it.disabled = true; it.classList.add('gone');
        b.querySelector('.in').append(el('span', { class: 'k-pop' }, t.e));
        hint.textContent = '';
        sfx.pop();
        say(`${t.n}, ${SOLID[t.s].name}`);
        if (placed === items.length) {
          markDone('solid-sort', firstTry >= 8 ? 3 : firstTry >= 6 ? 2 : 1);
          setTimeout(() => {
            cheer(root, { msg: '다 모았어요!' });
            setTimeout(() => root.replaceChildren(resultView({ right: firstTry, total: items.length, ...nav })), 1400);
          }, 700);
        }
      } else {
        missed.add(t);
        oops(b);
        hint.textContent = `💡 ${t.e} ${josa(t.n, "은/는")} ${FEEL[t.s]}`;
        setTimeout(() => say(`${josa(t.n, "은/는")} ${FEEL[t.s]}`), 300);
      }
    },
  });
}

const solidChoice = (k, i) => el('span', { class: 'solid-pick' }, svgEl(solidSvg(k, 80, i)), el('small', {}, SOLID[k].name));
const qSolid = (text, ans, hint, why, show) => pickQ({
  text, show, items: KINDS, label: (k) => solidChoice(k, KINDS.indexOf(k)), isRight: (k) => k === ans, hint, cls: 'three',
  msg: { short: '딩동댕!', say: why },
});

/** 주머니 밖으로 일부분만 보여요 */
function peek(k) {
  const inner = solidSvg(k, 160, KINDS.indexOf(k)).replace(/^<svg[^>]*>|<\/svg>$/g, '');
  return svgEl(`<svg viewBox="0 0 120 120" width="200" height="200"><g transform="translate(0,4)">${inner}</g>
    <path d="M6,${k === 'ball' ? 62 : 54} Q60,${k === 'ball' ? 52 : 46} 114,${k === 'ball' ? 62 : 54} L108,118 L12,118 Z" fill="#c98a4b" stroke="#2b3062" stroke-width="4" stroke-linejoin="round"/>
    <path d="M20,${k === 'ball' ? 70 : 62} Q60,${k === 'ball' ? 62 : 54} 100,${k === 'ball' ? 70 : 62}" fill="none" stroke="#8a5a2b" stroke-width="3" stroke-dasharray="6 5"/></svg>`, 'peek');
}

export function feelRun(root, nav) {
  const pk = sample(KINDS, 1)[0];
  const qs = [
    qSolid('어느 쪽으로 굴려도 잘 굴러가는 모양은?', 'ball', '모든 곳이 둥근 모양을 찾아요.', '공 모양은 모든 곳이 둥글어서 어느 쪽으로도 잘 굴러가요.'),
    qSolid('평평한 부분이 있어서 잘 쌓을 수 있고, 잘 굴러가지 않는 모양은?', 'box', '뾰족한 곳이 있는 모양을 찾아요.', '상자 모양은 평평한 부분이 있어서 잘 쌓을 수 있어요.'),
    qSolid('눕히면 잘 굴러가고, 세우면 쌓을 수 있는 모양은?', 'cyl', '평평한 부분과 둥근 부분이 모두 있는 모양이에요.', '둥근 기둥 모양은 눕히면 굴러가고 세우면 쌓을 수 있어요.'),
    qSolid('뾰족한 곳이 있는 모양은?', 'box', '모서리가 뾰족한 모양을 찾아요.', '상자 모양은 뾰족한 곳이 있어요.'),
    qSolid('평평한 부분이 하나도 없는 모양은?', 'ball', '어디를 만져도 둥근 모양이에요.', '공 모양은 평평한 부분이 없어요.'),
    ...sample(THINGS, 2).map((t) => qSolid(`${t.e} ${josa(t.n, "은/는")} 어떤 모양일까요?`, t.s, FEEL[t.s], `${josa(t.n, "은/는")} ${SOLID[t.s].name}이에요.`)),
  ];
  const bag = qSolid('주머니 밖으로 보이는 부분을 보고 어떤 모양인지 골라요.', pk,
    pk === 'ball' ? '보이는 부분이 모두 둥글어요.' : pk === 'box' ? '평평하고 뾰족한 곳이 보여요.' : '위가 평평하고 동그래요.',
    `${SOLID[pk].name}이에요.`, () => el('div', { class: 'center' }, peek(pk)));
  runQuiz(root, { id: 'solid-feel', questions: [...shuffle(qs), bag], ...nav });
}
