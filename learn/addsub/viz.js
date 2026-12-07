// 덧셈 뺄셈 놀이터 — 눈으로 보는 모형: 물건(이모지), 10칸 틀, 수직선, 십 모형·낱개, 막대, 묶음·배열
import { el, sfx, sleep, speak } from '../kit/kit.js';
import { sino, counter } from '../kit/ko.js';
import { jn } from './gen.js';
const suf = (n, pair) => jn(n, pair).slice(String(n).length);

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => (reduce() ? Promise.resolve() : sleep(ms));

/* ── 물건 ───────────────────────────── */
export const obj = (emoji, cls = '') => el('span', { class: 'obj ' + cls, 'aria-hidden': 'true' }, emoji);
export function plate(n, emoji, opts = {}) {
  const p = el('div', { class: 'plate ' + (opts.cls || '') });
  const box = el('div', { class: 'plate-in' });
  for (let i = 0; i < n; i++) box.append(obj(emoji, opts.objCls?.(i) || ''));
  p.append(box);
  if (opts.count !== false) p.append(el('div', { class: 'plate-n' }, opts.label ?? String(n)));
  return p;
}

/* ── 가르기 (누르면 다른 접시로) ───────────────────────────── */
export function splitScene({ n, emoji, a }, onChange) {
  const wrap = el('div', { class: 'split' });
  const L = el('div', { class: 'plate big' }, el('div', { class: 'plate-in' }), el('div', { class: 'plate-n' }));
  const R = el('div', { class: 'plate big' }, el('div', { class: 'plate-in' }), el('div', { class: 'plate-n' }));
  const top = el('div', { class: 'split-top' }, el('span', { class: 'bubble' }, String(n)));
  wrap.append(top, el('div', { class: 'split-plates' }, L, R));
  const side = Array(n).fill(0); // 0: 왼쪽, 1: 오른쪽
  const render = () => {
    const ls = [], rs = [];
    side.forEach((s, i) => {
      const b = el('button', { class: 'obj tap', type: 'button', 'aria-label': `${i + 1}번째 물건 옮기기`, onclick: () => { side[i] = 1 - side[i]; sfx.pop(); render(); onChange?.(counts()); } }, emoji);
      (s ? rs : ls).push(b);
    });
    L.firstChild.replaceChildren(...ls); R.firstChild.replaceChildren(...rs);
    const c = counts();
    L.lastChild.textContent = c[0]; R.lastChild.textContent = c[1];
  };
  const counts = () => [side.filter((s) => !s).length, side.filter((s) => s).length];
  render();
  return { el: wrap, counts, set(left) { side.fill(0); for (let i = left; i < n; i++) side[i] = 1; render(); onChange?.(counts()); }, flash() { wrap.classList.remove('flash'); void wrap.offsetWidth; wrap.classList.add('flash'); } };
}

/* ── 모으기 ───────────────────────────── */
export function joinScene({ a, b, emoji, missing }) {
  const wrap = el('div', { class: 'join' });
  const pa = missing === 'left' ? hidePlate(a, emoji) : plate(a, emoji);
  const pb = missing === 'right' ? hidePlate(b, emoji, 'b') : plate(b, emoji, { objCls: () => 'b' });
  const row = el('div', { class: 'split-plates' }, pa, pb);
  wrap.append(row);
  let merged = null;
  const api = {
    el: wrap,
    async merge() {
      if (merged) return;
      sfx.pop();
      row.classList.add('merging');
      await wait(380);
      merged = plate(a + b, emoji, { cls: 'big wide k-pop', objCls: (i) => (i >= a ? 'b' : '') });
      row.replaceWith(merged);
      speak(`모두 ${counter(a + b)} 개`);
    },
    reveal() { wrap.querySelectorAll('.plate.hid').forEach((p) => p.classList.add('show')); },
  };
  if (!missing) wrap.append(el('div', { class: 'k-row center' }, el('button', { class: 'k-btn small blue', type: 'button', onclick: (e) => { e.currentTarget.remove(); api.merge(); } }, '🧺 모으기')));
  return api;
}
function hidePlate(n, emoji, cls = '') {
  const p = plate(n, emoji, { cls: 'hid', objCls: () => 'ghost ' + cls, label: '?' });
  return p;
}

/* ── 이야기 장면 ───────────────────────────── */
export function storyScene({ mode, a, b, e1, e2, arrive }) {
  const wrap = el('div', { class: 'story' });
  if (mode === 'add') {
    const row = el('div', { class: 'objrow' });
    for (let i = 0; i < a; i++) row.append(obj(e1));
    if (arrive) row.append(el('span', { class: 'plus-gap', 'aria-hidden': 'true' }, ''));
    for (let i = 0; i < b; i++) { const o = obj(e2, 'b ' + (arrive ? 'arrive' : '')); o.style.animationDelay = (0.5 + i * 0.25) + 's'; row.append(o); }
    wrap.append(row);
  } else if (mode === 'remove') {
    const row = el('div', { class: 'objrow' });
    for (let i = 0; i < a; i++) { const o = obj(e1, i >= a - b ? 'leave' : ''); if (i >= a - b) o.style.animationDelay = (0.6 + (i - (a - b)) * 0.25) + 's'; row.append(o); }
    wrap.append(row);
  }
  return { el: wrap };
}
export function compareScene({ a, b, e1, e2 }) {
  const g = el('div', { class: 'compare', style: { gridTemplateColumns: `repeat(${a}, calc(var(--obj) * 1.16))` } });
  for (let i = 0; i < a; i++) g.append(el('span', { class: 'cell r1', dataset: { i } }, obj(e1)));
  for (let i = 0; i < a; i++) g.append(el('span', { class: 'cell r2', dataset: { i } }, i < b ? obj(e2) : ''));
  return { el: el('div', { class: 'compare-wrap' }, g), pair() { g.classList.add('paired'); [...g.querySelectorAll('.r1')].forEach((c, i) => { if (i >= b) c.classList.add('extra'); }); } };
}
/** 식 쓰기용 물건: 덧셈은 접시 둘, 뺄셈은 한 줄에서 지우기 */
export function objsScene({ op, a, b, emoji }) {
  const wrap = el('div', { class: 'objs' });
  if (op === '+') wrap.append(el('div', { class: 'split-plates' }, plate(a, emoji, { cls: a ? '' : 'empty' }), el('span', { class: 'op-big' }, '+'), plate(b, emoji, { cls: b ? '' : 'empty', objCls: () => 'b' })));
  else {
    const row = el('div', { class: 'objrow' });
    for (let i = 0; i < a; i++) row.append(obj(emoji, i >= a - b ? 'cross' : ''));
    wrap.append(el('div', { class: 'plate wide' }, row, el('div', { class: 'plate-n' }, b ? `${a}개 중 ${b}개를 지웠어요` : `${a}개, 지운 것은 없어요`)));
  }
  return { el: wrap };
}

/* ── 10칸 틀 ───────────────────────────── */
// 칸: 'a' 빨강, 'b' 파랑, 'c' 초록, 'e' 빈칸, 'x' 지운 것
export function frames(cells, opts = {}) {
  const n = Math.max(10, Math.ceil(cells.length / 10) * 10);
  const wrap = el('div', { class: 'frames' });
  const fs = [];
  for (let f = 0; f < n / 10; f++) {
    const fr = el('div', { class: 'frame' });
    for (let i = 0; i < 10; i++) fr.append(el('span', { class: 'fc' }));
    fs.push(fr); wrap.append(fr);
  }
  const all = fs.flatMap((f) => [...f.children]);
  const set = (cs, popIdx = []) => all.forEach((c, i) => { const v = cs[i] || 'e'; c.className = 'fc ' + v + (popIdx.includes(i) ? ' k-pop' : ''); });
  set(cells);
  if (opts.label) {
    const cnt = (k) => cells.filter((c) => c === k).length;
    const parts = ['a', 'b', 'c'].map((k) => [k, cnt(k)]).filter(([, v]) => v);
    const x = cnt('x');
    wrap.append(el('div', { class: 'frame-label' }, parts.map(([k, v]) => el('span', { class: 'chip ' + k }, String(v))), x ? el('span', { class: 'chip x' }, `지운 것 ${x}`) : null));
  }
  return { el: wrap, set, frames: fs };
}

/** ⑨ 10을 만들어 더하기: 두 틀, 단추를 누르면 작은 쪽에서 큰 쪽으로 옮겨 10을 만들어요 */
export function make10Scene({ a, b }) {
  const f1 = [...Array(a).fill('a'), ...Array(10 - a).fill('e')];
  const f2 = [...Array(b).fill('b'), ...Array(10 - b).fill('e')];
  const fr = frames([...f1, ...f2]);
  const note = el('div', { class: 'note' }, el('span', { class: 'chip a' }, String(a)), ' + ', el('span', { class: 'chip b' }, String(b)));
  const btn = el('button', { class: 'k-btn small blue', type: 'button' }, '🔟 10 만들기');
  const wrap = el('div', { class: 'mk10' }, fr.el, note, el('div', { class: 'k-row center' }, btn));
  let done = false;
  async function run() {
    if (done) return; done = true; btn.disabled = true;
    const fillFirst = a >= b;
    const big = fillFirst ? f1 : f2, small = fillFirst ? f2 : f1;
    const bigN = fillFirst ? a : b, smallN = fillFirst ? b : a, need = 10 - bigN;
    const movedCls = fillFirst ? 'b' : 'a';
    speak(`${sino(smallN)}에서 ${counter(need)} 개를 옮겨서 십을 만들어요.`);
    for (let k = 0; k < need; k++) {
      await wait(420);
      small[smallN - 1 - k] = 'e';
      big[bigN + k] = movedCls;
      fr.set(fillFirst ? [...big, ...small] : [...small, ...big], [fillFirst ? bigN + k : 10 + bigN + k]);
      sfx.tap();
    }
    await wait(300);
    const rest = smallN - need;
    const way = fillFirst ? `${a} + ${b} → ${a} + ${need} + ${rest}` : `${a} + ${b} → ${rest} + ${need} + ${b}`;
    note.replaceChildren(el('div', { class: 'way' }, way), el('span', { class: 'chip ten' }, '10'), '과', el('span', { class: 'chip ' + movedCls }, String(rest)), ' → ', el('b', {}, '?'));
    note.classList.add('k-pop');
    btn.textContent = '✔ 10이 되었어요';
  }
  btn.onclick = run;
  return { el: wrap, run };
}

/** ⑩ (십몇)-(몇): 10에서 빼고 남은 것을 더해요 */
export function sub10Scene({ m, s }) {
  const o = m - 10;
  const cells = [...Array(10).fill('a'), ...Array(o).fill('b'), ...Array(10 - o).fill('e')];
  const fr = frames(cells);
  const note = el('div', { class: 'note' }, el('span', { class: 'chip ten' }, '10'), '과', el('span', { class: 'chip b' }, String(o)), `에서 ${s}개를 빼요`);
  const btn = el('button', { class: 'k-btn small blue', type: 'button' }, '🧽 10에서 빼기');
  const wrap = el('div', { class: 'mk10' }, fr.el, note, el('div', { class: 'k-row center' }, btn));
  let done = false;
  async function run() {
    if (done) return; done = true; btn.disabled = true;
    speak(`십에서 ${counter(s)} 개를 지워요.`);
    for (let k = 0; k < s; k++) { await wait(380); cells[9 - k] = 'x'; fr.set(cells, [9 - k]); sfx.tap(); }
    await wait(300);
    note.replaceChildren(el('div', { class: 'way' }, `${m} − ${s} → 10 − ${s} + ${o}`), el('span', { class: 'chip a' }, String(10 - s)), suf(10 - s, '과/와'), el('span', { class: 'chip b' }, String(o)), ' → ', el('b', {}, '?'));
    note.classList.add('k-pop');
    btn.textContent = `✔ 10에서 ${s}개를 뺐어요`;
  }
  btn.onclick = run;
  return { el: wrap, run };
}

/* ── 수직선 ───────────────────────────── */
export function numberLine({ min = 0, max = 10, start, hops = [] }) {
  const W = 760, H = 168, pad = 30, y = 116;
  const x = (v) => pad + ((v - min) / (max - min)) * (W - pad * 2);
  const ns = 'http://www.w3.org/2000/svg';
  const S = (t, a = {}, txt) => { const n = document.createElementNS(ns, t); for (const [k, v] of Object.entries(a)) n.setAttribute(k, v); if (txt != null) n.textContent = txt; return n; };
  const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, class: 'nline', role: 'img', 'aria-label': '수직선' });
  svg.append(S('line', { x1: pad - 10, y1: y, x2: W - pad + 10, y2: y, class: 'axis' }));
  for (let v = min; v <= max; v++) {
    svg.append(S('line', { x1: x(v), y1: y - 9, x2: x(v), y2: y + 9, class: 'tick' }));
    svg.append(S('text', { x: x(v), y: y + 40, class: 'tl' + (v % 5 === 0 ? ' b' : '') }, String(v)));
  }
  let cur = start;
  svg.append(S('circle', { cx: x(cur), cy: y, r: 9, class: 'pt s' }));
  hops.filter((h) => h !== 0).forEach((h, i) => {
    const to = cur + h, x1 = x(cur), x2 = x(to), mid = (x1 + x2) / 2, top = y - 30 - Math.min(60, Math.abs(x2 - x1) * 0.35);
    const g = S('g', { class: 'hop ' + (h > 0 ? 'p' : 'm'), style: `animation-delay:${0.2 + i * 0.7}s` });
    g.append(S('path', { d: `M${x1},${y - 6} Q${mid},${top} ${x2},${y - 6}`, class: 'arc' }));
    g.append(S('path', { d: `M${x2},${y - 6} l${h > 0 ? -12 : 12},-8 l${h > 0 ? 2 : -2},12 z`, class: 'head' }));
    g.append(S('text', { x: mid, y: (top + y - 6) / 2 - 10, class: 'hl' }, (h > 0 ? '+' : '−') + Math.abs(h)));
    svg.append(g);
    cur = to;
  });
  svg.append(S('circle', { cx: x(cur), cy: y, r: 9, class: 'pt e', style: `animation-delay:${0.2 + hops.length * 0.7}s` }));
  return { el: el('div', { class: 'nline-wrap' }, svg) };
}

/* ── 십 모형·낱개 ───────────────────────────── */
export function blocks({ tens, ones, crossTens = 0, crossOnes = 0, newTens = 0, newOnes = 0, hideCount = false }) {
  const w = el('div', { class: 'blocks' });
  const T = el('div', { class: 'tens' }), O = el('div', { class: 'ones' });
  for (let i = 0; i < tens; i++) {
    const rod = el('span', { class: 'rod' + (i >= tens - crossTens ? ' x' : '') + (i >= tens - newTens && newTens ? ' new' : '') });
    for (let k = 0; k < 10; k++) rod.append(el('i'));
    T.append(rod);
  }
  for (let i = 0; i < ones; i++) O.append(el('span', { class: 'cube' + (i >= ones - crossOnes ? ' x' : '') + (i >= ones - newOnes && newOnes ? ' new' : '') }));
  w.append(T, O);
  if (!hideCount) w.append(el('div', { class: 'bl-n' }, `십 모형 ${tens} · 낱개 ${ones}`));
  return w;
}
const split10 = (n) => [Math.floor(n / 10), n % 10];

/** ⑪ 두 자리 수 (받아올림·받아내림 없음) */
export function blocksScene({ a, b, op }) {
  const [ta, oa] = split10(a), [tb, ob] = split10(b);
  const wrap = el('div', { class: 'bscene' });
  if (op === '+') {
    wrap.append(el('div', { class: 'bpair' }, el('div', { class: 'bnum' }, el('b', {}, String(a)), blocks({ tens: ta, ones: oa })), el('span', { class: 'op-big' }, '+'), el('div', { class: 'bnum' }, el('b', {}, String(b)), blocks({ tens: tb, ones: ob }))));
    return { el: wrap, hint() { wrap.append(el('div', { class: 'note k-pop' }, (tb ? `십 모형 ${ta} + ${tb} = ${ta + tb}개` : `십 모형 ${ta}개는 그대로`) + `, 낱개 ${oa} + ${ob} = ${oa + ob}개`)); } };
  }
  const box = el('div', { class: 'bnum' }, el('b', {}, String(a)), blocks({ tens: ta, ones: oa }));
  wrap.append(el('div', { class: 'bpair' }, box));
  return { el: wrap, hint() { box.replaceChildren(el('b', {}, `${a} − ${b}`), blocks({ tens: ta, ones: oa, crossTens: tb, crossOnes: ob, hideCount: true })); wrap.append(el('div', { class: 'note k-pop' }, (tb ? `십 모형 ${ta} − ${tb} = ${ta - tb}개` : `십 모형 ${ta}개는 그대로`) + `, 낱개 ${oa} − ${ob} = ${oa - ob}개`)); } };
}

/** 2학년 받아올림: 모으기 → 낱개 10개를 십 모형 1개로 */
export function regroupAdd({ a, b }) {
  const [ta, oa] = split10(a), [tb, ob] = split10(b);
  const wrap = el('div', { class: 'bscene' });
  const stage = el('div', { class: 'bpair' }, el('div', { class: 'bnum' }, el('b', {}, String(a)), blocks({ tens: ta, ones: oa })), el('span', { class: 'op-big' }, '+'), el('div', { class: 'bnum' }, el('b', {}, String(b)), blocks({ tens: tb, ones: ob })));
  const note = el('div', { class: 'note' }, '낱개끼리 먼저 더해요.');
  const btn = el('button', { class: 'k-btn small blue', type: 'button' }, '🧺 모두 모으기');
  let step = 0;
  btn.onclick = async () => {
    sfx.pop();
    if (step === 0) {
      stage.replaceChildren(el('div', { class: 'bnum k-pop' }, blocks({ tens: ta + tb, ones: oa + ob, newOnes: 0 })));
      note.textContent = `낱개가 ${oa + ob}개예요. 10개를 묶을 수 있어요!`;
      btn.textContent = '🔄 낱개 10개 → 십 모형 1개';
      speak(`낱개가 ${counter(oa + ob)} 개예요. 열 개를 십 모형 한 개로 바꾸어요.`);
      step = 1;
    } else if (step === 1) {
      stage.replaceChildren(el('div', { class: 'bnum k-pop' }, blocks({ tens: ta + tb + 1, ones: oa + ob - 10, newTens: 1 })));
      note.replaceChildren(vertical(a, b, '+'));
      btn.textContent = '✔ 받아올림 했어요'; btn.disabled = true;
      step = 2;
    }
  };
  wrap.append(stage, note, el('div', { class: 'k-row center' }, btn));
  return { el: wrap };
}
/** 2학년 받아내림: 십 모형 1개를 낱개 10개로 → 빼기 */
export function regroupSub({ a, b }) {
  const [ta, oa] = split10(a), [tb, ob] = split10(b);
  const wrap = el('div', { class: 'bscene' });
  const stage = el('div', { class: 'bpair' }, el('div', { class: 'bnum' }, el('b', {}, `${a} − ${b}`), blocks({ tens: ta, ones: oa })));
  const note = el('div', { class: 'note' }, `낱개 ${oa}개에서 ${ob}개를 뺄 수 없어요.`);
  const btn = el('button', { class: 'k-btn small blue', type: 'button' }, '🔄 십 모형 1개 → 낱개 10개');
  let step = 0;
  btn.onclick = () => {
    sfx.pop();
    if (step === 0) {
      stage.replaceChildren(el('div', { class: 'bnum k-pop' }, el('b', {}, `${a} − ${b}`), blocks({ tens: ta - 1, ones: oa + 10, newOnes: 10 })));
      note.textContent = `이제 낱개가 ${oa + 10}개예요.`;
      btn.textContent = `🧽 ${b}만큼 지우기`;
      speak(`십 모형 한 개를 낱개 열 개로 바꾸었어요. 이제 낱개가 ${counter(oa + 10)} 개예요.`);
      step = 1;
    } else if (step === 1) {
      stage.replaceChildren(el('div', { class: 'bnum k-pop' }, el('b', {}, `${a} − ${b}`), blocks({ tens: ta - 1, ones: oa + 10, crossTens: tb, crossOnes: ob, hideCount: true })));
      note.replaceChildren(vertical(a, b, '-'));
      btn.textContent = '✔ 다 지웠어요'; btn.disabled = true;
      step = 2;
    }
  };
  wrap.append(stage, note, el('div', { class: 'k-row center' }, btn));
  return { el: wrap };
}
/** 세로셈 (답 자리는 ?) */
export function vertical(a, b, op) {
  const carry = op === '+' && (a % 10) + (b % 10) >= 10;
  const borrow = op === '-' && (a % 10) < (b % 10);
  const d = (n) => String(n).padStart(2, ' ').split('');
  const A = d(a), B = d(b);
  const t = el('div', { class: 'vert', 'aria-label': `${a} ${op === '+' ? '더하기' : '빼기'} ${b} 세로셈` });
  t.append(el('span', { class: 'vc mark' }), el('span', { class: 'vc mark' }, carry ? '1' : borrow ? String(Math.floor(a / 10) - 1) : ''), el('span', { class: 'vc mark' }, borrow ? '10' : ''));
  t.append(el('span', { class: 'vc' }), el('span', { class: 'vc' + (borrow ? ' strike' : '') }, A[0].trim()), el('span', { class: 'vc' }, A[1]));
  t.append(el('span', { class: 'vc' }, op === '+' ? '+' : '−'), el('span', { class: 'vc' }, B[0].trim()), el('span', { class: 'vc' }, B[1]));
  t.append(el('span', { class: 'vc line' }), el('span', { class: 'vc line' }, '?'), el('span', { class: 'vc line' }, '?'));
  return t;
}

/* ── 막대 모형 (전체·부분) ───────────────────────────── */
export function bar({ whole, parts: [p1, p2], unknown }) {
  const lab = (v, k) => (unknown === k ? '?' : String(v));
  const w = el('div', { class: 'bar' });
  w.append(el('div', { class: 'bar-whole' + (unknown === 'w' ? ' unk' : '') }, el('span', {}, `전체 ${lab(whole, 'w')}`)));
  const row = el('div', { class: 'bar-parts' });
  row.append(el('div', { class: 'bar-p a' + (unknown === 0 ? ' unk' : ''), style: { flex: p1 } }, lab(p1, 0)));
  row.append(el('div', { class: 'bar-p b' + (unknown === 1 ? ' unk' : ''), style: { flex: p2 } }, lab(p2, 1)));
  w.append(row);
  return w;
}
/** 덧셈과 뺄셈의 관계: 세 수 카드 */
export function familyScene({ nums: [a, b, c] }) {
  return { el: el('div', { class: 'family' }, el('span', { class: 'fam-card w' }, String(c)), el('span', { class: 'fam-card a' }, String(a)), el('span', { class: 'fam-card b' }, String(b))) };
}

/* ── 묶음 · 배열 ───────────────────────────── */
export function groups({ size, count, emoji, loose, bae }) {
  const w = el('div', { class: 'groups' + (loose ? ' loose' : '') + (bae ? ' bae' : '') });
  for (let g = 0; g < count; g++) {
    const grp = el('div', { class: 'grp' });
    for (let i = 0; i < size; i++) grp.append(obj(emoji));
    w.append(grp);
  }
  return { el: w, show() { w.classList.remove('loose'); w.classList.add('k-pop'); } };
}
export function skipLine({ size, count }) {
  const row = el('div', { class: 'skip' });
  let s = 0;
  for (let i = 0; i < count; i++) { s += size; row.append(el('span', { class: 'skip-n', style: { animationDelay: i * 0.35 + 's' } }, String(s))); }
  return row;
}
export function arrayView({ size, count, ask }) {
  const w = el('div', { class: 'arr' });
  if (count === 0) { w.append(el('div', { class: 'note' }, `${size}씩 0묶음 → 아무것도 없어요`)); return w; }
  w.append(el('div', { class: 'arr-cap' }, ask ? `${size}씩 몇 묶음이면 ${size * count}일까요?` : `${size}씩 ${count}묶음`));
  let s = 0;
  for (let r = 0; r < count; r++) {
    s += size;
    const row = el('div', { class: 'arr-row' });
    if (size === 0) row.append(el('span', { class: 'plate-empty' }, '빈 접시'));
    for (let i = 0; i < size; i++) row.append(el('i'));
    row.append(el('span', { class: 'arr-n' }, String(s)));
    w.append(row);
  }
  return w;
}
