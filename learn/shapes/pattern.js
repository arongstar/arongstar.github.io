// 4. 규칙 찾기 — 다음에 올 것 고르기(색깔·모양·물건·소리·수), 수 배열표 규칙
import { el, shuffle, sample, pick, randInt } from '../kit/kit.js';
import { runQuiz, pickQ, svgEl, say } from './lib.js';
import { flatSvg, COLORS } from './svg.js';
import { playSeq } from './sounds.js';

/* 늘어놓을 것들: { id, view(), name(읽을 때) } */
const emo = (e, n) => ({ id: e, name: n, view: () => el('span', { class: 'pt-emo' }, e) });
const THEMES = {
  fruit: [emo('🍎', '사과'), emo('🍌', '바나나'), emo('🍇', '포도'), emo('🍓', '딸기')],
  animal: [emo('🐶', '강아지'), emo('🐱', '고양이'), emo('🐰', '토끼'), emo('🐥', '병아리')],
  color: ['red', 'yellow', 'blue', 'green'].map((c) => ({ id: c, name: COLORS[c].name, view: () => svgEl(flatSvg('cir', c, 56), 'pt-svg') })),
  shape: ['sq', 'tri', 'cir'].map((k) => ({ id: k, name: { sq: '네모', tri: '세모', cir: '동그라미' }[k], view: () => svgEl(flatSvg(k, k === 'sq' ? 'blue' : k === 'tri' ? 'orange' : 'green', 56), 'pt-svg') })),
  action: [
    { id: 'clap', name: '짝', view: () => el('span', { class: 'pt-emo act' }, '👏', el('small', {}, '짝')) },
    { id: 'stomp', name: '쿵', view: () => el('span', { class: 'pt-emo act' }, '🦶', el('small', {}, '쿵')) },
    { id: 'hurray', name: '만세', view: () => el('span', { class: 'pt-emo act' }, '🙌', el('small', {}, '만세')) },
  ],
};
const UNITS = { AB: [0, 1], AAB: [0, 0, 1], ABB: [0, 1, 1], ABC: [0, 1, 2], AABB: [0, 0, 1, 1] };

function patternQ(theme, type, blankEnd) {
  const pool = THEMES[theme];
  const unitIdx = UNITS[type];
  const kinds = sample(pool, Math.max(...unitIdx) + 1);
  const unit = unitIdx.map((k) => kinds[k]);
  const L = unit.length * 2 + randInt(1, unit.length) - (blankEnd ? 0 : 0);
  const seq = Array.from({ length: L + 1 }, (_, i) => unit[i % unit.length]);
  const blank = blankEnd ? L : randInt(unit.length, L - 1);
  const shown = blankEnd ? seq.slice(0, L + 1) : seq.slice(0, L);
  const ans = seq[blank];
  const extra = pool.filter((p) => !kinds.includes(p));
  const items = shuffle([...kinds, ...(kinds.length < 3 && extra.length ? [pick(extra)] : [])]);
  const unitSay = unit.map((u) => u.name).join(', ');
  const isAction = theme === 'action';
  const text = isAction ? (blankEnd ? '소리를 듣고, 다음에 할 동작을 골라요' : '소리를 듣고, 빈칸에 들어갈 동작을 골라요') : blankEnd ? '규칙을 찾아 다음에 올 것을 골라요' : '규칙을 찾아 빈칸에 알맞은 것을 골라요';
  const seqSay = shown.map((s, i) => (i === blank ? '무엇?' : s.name)).join(', ');
  return pickQ({
    text, say: isAction ? `${text}. ${seqSay}` : text,
    show: () => {
      const row = el('div', { class: 'pt-row' + (isAction ? ' action' : '') }, shown.map((s, i) => el('span', { class: 'pt-cell' + (i === blank ? ' blank' : '') }, i === blank ? el('span', { class: 'q' }, '?') : s.view())));
      const wrap = el('div', { class: 'pt-wrap' }, row);
      if (isAction) wrap.append(el('button', { class: 'k-btn small', type: 'button', onclick: () => playSeq(shown.map((s, i) => (i === blank ? null : s.id))) }, '👏 소리 듣기'));
      return wrap;
    },
    items, label: (it) => it.view(), isRight: (it) => it === ans, cls: 'pt-choices',
    hint: `되풀이되는 묶음을 찾아봐요. 손가락으로 짚으며 소리 내어 읽어 봐요.`,
    msg: { short: '딩동댕!', say: `${unitSay}${isAction ? '' : ''} 묶음이 되풀이돼요.`, show: '' },
  });
}

function numberQ() {
  const kind = pick(['up2', 'up5', 'up10', 'up1', 'down2', 'up3']);
  let d, start;
  if (kind === 'up2') { d = 2; start = pick([2, 1, 4]); }
  else if (kind === 'up5') { d = 5; start = 5; }
  else if (kind === 'up10') { d = 10; start = pick([10, 3, 5]); }
  else if (kind === 'up1') { d = 1; start = randInt(11, 20); }
  else if (kind === 'up3') { d = 3; start = 3; }
  else { d = -2; start = pick([20, 14, 12]); }
  const seq = Array.from({ length: 6 }, (_, i) => start + d * i);
  const blank = pick([5, 5, 3, 4]);
  const ans = seq[blank];
  const opts = shuffle([ans, ans + (d > 0 ? 1 : -1), ans + d === ans + 1 ? ans + 2 : ans + d].filter((v, i, a) => v > 0 && a.indexOf(v) === i));
  while (opts.length < 3) { const v = ans + randInt(-3, 3); if (v > 0 && !opts.includes(v)) opts.push(v); }
  const rule = d > 0 ? `${d}씩 커져요` : `${-d}씩 작아져요`;
  return pickQ({
    text: blank === 5 ? '규칙을 찾아 다음에 올 수를 골라요' : '규칙을 찾아 빈칸에 알맞은 수를 골라요',
    show: () => el('div', { class: 'pt-wrap' }, el('div', { class: 'pt-row nums' }, seq.map((v, i) => el('span', { class: 'pt-cell num' + (i === blank ? ' blank' : '') }, i === blank ? el('span', { class: 'q' }, '?') : String(v))))),
    items: shuffle(opts), label: (v) => String(v), isRight: (v) => v === ans, cls: 'pt-choices',
    hint: '옆의 수와 얼마만큼 차이가 나는지 세어 봐요.',
    msg: { short: '딩동댕!', say: `${rule}. 빈칸에는 ${ans}이 들어가요.`.replace(/(\d+)이 /, (m, n) => `${n}${/[013678]$/.test(n) ? '이' : '가'} `) },
  });
}

export function nextRun(root, nav) {
  const qs = [
    patternQ('fruit', 'AB', true),
    patternQ('color', pick(['ABB', 'AAB']), true),
    patternQ('shape', pick(['ABC', 'AAB']), false),
    patternQ('action', pick(['AB', 'AAB', 'ABB']), true),
    numberQ(),
    patternQ('animal', pick(['ABC', 'AABB']), pick([true, false])),
    patternQ(pick(['fruit', 'shape', 'color']), pick(['ABB', 'ABC']), false),
    numberQ(),
  ];
  runQuiz(root, { id: 'pattern-next', questions: qs, ...nav });
}

/* ── 수 배열표 (1~30) ───────────────────────────── */
function chart(marked, { onTap, next } = {}) {
  const box = el('div', { class: 'chart', role: 'group', 'aria-label': '1부터 30까지 수 배열표' });
  for (let n = 1; n <= 30; n++) {
    const c = el(onTap ? 'button' : 'span', { class: 'cell' + (marked.includes(n) ? ' on' : ''), type: onTap ? 'button' : null }, String(n));
    if (onTap) c.addEventListener('click', () => onTap(n, c));
    box.append(c);
  }
  return box;
}
const RULES = [
  { d: 2, starts: [2], say: '2씩 커져요' },
  { d: 5, starts: [5], say: '5씩 커져요' },
  { d: 10, starts: [1, 3, 4, 6, 7, 8], say: '10씩 커져요' },
  { d: 1, starts: [11, 21], say: '1씩 커져요', len: 10 },
  { d: 3, starts: [3], say: '3씩 커져요' },
];
const seqOf = (r, s, len = 30) => { const a = []; for (let v = s; v <= 30 && a.length < len; v += r.d) a.push(v); return a; };

function chartRuleQ(r) {
  const s = pick(r.starts);
  const marked = seqOf(r, s, r.len);
  const all = ['1씩', '2씩', '3씩', '5씩', '10씩'];
  const ans = `${r.d}씩`;
  const items = shuffle([ans, ...sample(all.filter((x) => x !== ans), 2)]);
  return pickQ({
    text: '색칠한 수에는 어떤 규칙이 있을까요?',
    say: '색칠한 수에는 어떤 규칙이 있을까요? 몇씩 커지는지 골라요.',
    show: () => chart(marked),
    items, label: (x) => `${x} 커져요`, isRight: (x) => x === ans, cls: 'rule-choices',
    hint: `${marked[0]}에서 ${marked[1]}까지 몇 칸 가는지 세어 봐요.`,
    msg: { short: '딩동댕!', say: `색칠한 수는 ${r.say}.` },
  });
}
function chartNextQ(r) {
  const s = pick(r.starts);
  const full = seqOf(r, s, r.len);
  const k = Math.min(full.length - 1, Math.max(2, randInt(2, full.length - 2)));
  const marked = full.slice(0, k), ans = full[k];
  return {
    text: '규칙에 따라 다음에 색칠할 수를 눌러요',
    render(area, api) {
      area.append(chart(marked, {
        onTap: (n, c) => {
          if (n === ans) { c.classList.add('on', 'good'); api.right(c, { short: '딩동댕!', say: `${r.say}. 다음은 ${ans}이에요.`.replace(/(\d+)이에요/, (m, x) => `${x}${/[013678]$/.test(x) ? '이에요' : '예요'}`) }); }
          else if (marked.includes(n)) api.wrong(c, '벌써 색칠한 수예요. 마지막으로 색칠한 수 다음을 찾아요.');
          else { c.classList.add('bad'); setTimeout(() => c.classList.remove('bad'), 600); api.wrong(c, `색칠한 수가 몇씩 커지는지 세어 봐요. ${marked[0]}, ${marked[1]}, ${marked[2] ?? ''}`); }
        },
      }));
    },
  };
}
export function chartRun(root, nav) {
  const rs = shuffle(RULES);
  const qs = [chartRuleQ(rs[0]), chartNextQ(rs[1]), chartRuleQ(rs[2]), chartNextQ(rs[3]), chartRuleQ(rs[4]), chartNextQ(rs[0])];
  runQuiz(root, { id: 'pattern-chart', questions: qs, ...nav });
}
