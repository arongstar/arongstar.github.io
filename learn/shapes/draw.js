// 3. 모양 그리기 — 따라 그리기(kit 따라 쓰기 판 + 모양 획 자료), 점 잇기(2학년)
import { el, cheer, oops, resultView, dots, sfx } from '../kit/kit.js';
import { createTracePad } from '../kit/trace.js';
import { head, markDone, say, fit } from './lib.js';

/* 모양 획 자료 (100×100 칸). 점에서 시작해 한 바퀴 이어서 그려요. */
function arc(cx, cy, rx, ry, a0, a1, n = 36) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; pts.push([+(cx + rx * Math.cos(a)).toFixed(1), +(cy + ry * Math.sin(a)).toFixed(1)]); }
  return pts;
}
const loop = (pts) => pts.map((p, i) => [p, pts[(i + 1) % pts.length]]);
export const SHAPE_STROKES = {
  sq: loop([[20, 20], [80, 20], [80, 80], [20, 80]]),
  tri: loop([[50, 14], [86, 80], [14, 80]]),
  cir: [arc(50, 50, 34, 34, -90, -450)],
  rect: loop([[8, 28], [92, 28], [92, 72], [8, 72]]),
  tri2: loop([[20, 14], [20, 84], [86, 84]]),
};
const TASKS = [
  { k: 'sq', t: '□ 모양을 따라 그려요', s: '네모 모양을 따라 그려요. 빨간 점에서 시작해서 노란 길을 따라가요. 한 줄을 다 그으면 다음 점에서 이어서 그어요.' },
  { k: 'tri', t: '△ 모양을 따라 그려요', s: '세모 모양을 따라 그려요. 빨간 점에서 시작해요.' },
  { k: 'cir', t: '○ 모양을 따라 그려요', s: '동그라미 모양을 따라 그려요. 위에 있는 빨간 점에서 시작해서 한 번에 빙 돌려요.' },
  { k: 'rect', t: '길쭉한 □ 모양을 따라 그려요', s: '길쭉한 네모 모양을 따라 그려요.' },
  { k: 'tri2', t: '다른 △ 모양을 따라 그려요', s: '다른 세모 모양을 따라 그려요.' },
];

export function traceRun(root, nav) {
  let i = 0, right = 0;
  const show = () => {
    root.replaceChildren();
    if (i >= TASKS.length) {
      const n = right >= 5 ? 3 : right >= 3 ? 2 : 1;
      markDone('draw-trace', n);
      root.append(resultView({ right, total: TASKS.length, ...nav }));
      return;
    }
    const T = TASKS[i];
    const size = fit(560, 40, 360);
    let done = false;
    const pad = createTracePad({ strokes: SHAPE_STROKES[T.k], size, tolerance: 15, onDone: (r) => {
      if (done) return; done = true;
      if (r.mistakes <= 2) right++;
      cheer(pad.el, { msg: r.mistakes === 0 ? '한 번에 그렸어요!' : '잘 그렸어요!' });
      setTimeout(() => { i++; show(); }, 1700);
    }, onStroke: (k, ok, why) => { if (ok) sfx.pop(); else if (why) say(why); } });
    root.append(el('div', { class: 'q-wrap' },
      dots(TASKS.length, i, i), head(T.t, T.s),
      el('div', { class: 'center' }, pad.el),
      el('div', { class: 'k-row center' },
        el('button', { class: 'k-btn small', type: 'button', onclick: () => pad.demo() }, '👀 그리는 순서 보기'),
        el('button', { class: 'k-btn small', type: 'button', onclick: () => { pad.clear(); sfx.tap(); } }, '🔁 처음부터'))));
  };
  show();
}

/* ── 점 잇기 (2학년: 삼각형·사각형) ───────────────────────────── */
const COLS = 6, ROWS = 5, GAP = 100, M = 50;
const DOT_TASKS = [
  { n: 3, t: '점을 이어 삼각형을 그려요', s: '점을 차례로 눌러서 삼각형을 그려요. 처음 누른 점을 다시 누르면 모양이 닫혀요.' },
  { n: 4, t: '점을 이어 사각형을 그려요', s: '점을 차례로 눌러서 사각형을 그려요. 처음 점을 다시 누르면 끝나요.' },
  { n: 3, t: '크기나 모양이 다른 삼각형을 그려요', s: '아까와 크기나 모양이 다른 삼각형을 그려 봐요.' },
  { n: 4, t: '꼭짓점이 4개인 도형을 그려요', s: '꼭짓점이 네 개인 도형을 그려요. 무엇이라고 부를까요?' },
];
const NAME = { 3: '삼각형', 4: '사각형' };
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
/** 한 줄 위에 있는 점은 꼭짓점이 아니에요 */
export function corners(pts) {
  let p = pts.slice();
  let changed = true;
  while (changed && p.length >= 3) {
    changed = false;
    for (let i = 0; i < p.length; i++) {
      const a = p[(i - 1 + p.length) % p.length], b = p[i], c = p[(i + 1) % p.length];
      if (cross(a, b, c) === 0) { p.splice(i, 1); changed = true; break; }
    }
  }
  return p.length >= 3 ? p : [];
}
function segX(a, b, c, d) {
  const d1 = cross(a, b, c), d2 = cross(a, b, d), d3 = cross(c, d, a), d4 = cross(c, d, b);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}
export function crossed(p) {
  const n = p.length;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    if (segX(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n])) return true;
  }
  return false;
}

export function dotsRun(root, nav) {
  let i = 0, right = 0;
  const show = () => {
    root.replaceChildren();
    if (i >= DOT_TASKS.length) {
      markDone('draw-dots', right >= 4 ? 3 : right >= 3 ? 2 : 1);
      root.append(resultView({ right, total: DOT_TASKS.length, ...nav }));
      return;
    }
    const T = DOT_TASKS[i];
    let path = [], missed = false, locked = false;
    const W = M * 2 + GAP * (COLS - 1), H = M * 2 + GAP * (ROWS - 1);
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'dot-board');
    const msg = el('p', { class: 'q-hint', 'aria-live': 'polite' });
    const render = (closed = false, good = null) => {
      const P = path.map(([c, r]) => [M + c * GAP, M + r * GAP]);
      let s = '';
      if (P.length > 1) s += `<polyline points="${P.map((p) => p.join(',')).join(' ')}${closed ? ' ' + P[0].join(',') : ''}" fill="${closed ? (good ? 'rgba(18,163,112,.22)' : 'rgba(239,83,80,.15)') : 'none'}" stroke="${closed ? (good ? '#12a370' : '#ef5350') : '#4152d9'}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>`;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const k = path.findIndex(([a, b]) => a === c && b === r);
        const first = k === 0;
        s += `<g class="dot" data-c="${c}" data-r="${r}"><circle cx="${M + c * GAP}" cy="${M + r * GAP}" r="44" fill="transparent"/>
          <circle cx="${M + c * GAP}" cy="${M + r * GAP}" r="${k >= 0 ? 15 : 11}" fill="${first && !closed ? '#ef5350' : k >= 0 ? '#4152d9' : '#2b3062'}" ${first && !closed && path.length > 2 ? 'class="blink"' : ''}/></g>`;
      }
      svg.innerHTML = s;
    };
    const finish = () => {
      const pts = path.map(([c, r]) => [c, r]);
      const cs = corners(pts);
      locked = true;
      let ok = false, why = '';
      if (cs.length < 3) why = '점들이 한 줄 위에 있어서 도형이 되지 않아요.';
      else if (crossed(cs)) why = '선이 서로 엇갈렸어요. 테두리가 엇갈리지 않게 그려요.';
      else if (cs.length !== T.n) why = `꼭짓점이 ${cs.length}개인 도형이에요. ${NAME[T.n]}은 꼭짓점이 ${T.n}개예요.`;
      else ok = true;
      render(true, ok);
      if (ok) {
        if (!missed) right++;
        cheer(svg, { msg: `${NAME[T.n]}이에요!`, sayText: `꼭짓점이 ${T.n}개, 변이 ${T.n}개인 ${NAME[T.n]}이에요!` });
        msg.textContent = `✔ 꼭짓점 ${T.n}개, 변 ${T.n}개 → ${NAME[T.n]}`;
        setTimeout(() => { i++; show(); }, 2300);
      } else {
        missed = true;
        oops(svg);
        msg.textContent = '💡 ' + why;
        say(why);
        setTimeout(() => { path = []; locked = false; render(); }, 2200);
      }
    };
    svg.addEventListener('click', (e) => {
      if (locked) return;
      const g = e.target.closest('g.dot');
      if (!g) return;
      const c = +g.dataset.c, r = +g.dataset.r;
      const k = path.findIndex(([a, b]) => a === c && b === r);
      if (k === 0 && path.length >= 3) { sfx.pop(); finish(); return; }
      if (k >= 0) { sfx.bad(); return; }
      path.push([c, r]); sfx.tap(); msg.textContent = path.length >= 3 ? '처음 점(빨간 점)을 누르면 모양이 닫혀요.' : ''; render();
    });
    render();
    root.append(el('div', { class: 'q-wrap' },
      dots(DOT_TASKS.length, i, i), head(T.t, T.s),
      el('div', { class: 'center' }, svg), msg,
      el('div', { class: 'k-row center' },
        el('button', { class: 'k-btn small', type: 'button', onclick: () => { if (!locked) { path.pop(); render(); sfx.tap(); } } }, '↩ 한 점 지우기'),
        el('button', { class: 'k-btn small', type: 'button', onclick: () => { if (!locked) { path = []; render(); sfx.tap(); } } }, '🔁 처음부터'))));
  };
  show();
}
