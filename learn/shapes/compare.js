// 6. 비교하기 — 길이, 높이·키, 무게, 넓이, 들이 (그림은 모두 직접 그린 SVG)
import { el, shuffle, sample, pick, randInt } from '../kit/kit.js';
import { runQuiz, pickQ, svgEl, NAMES } from './lib.js';

const LINE = '#2b3062';
const PAL = ['#ff6b6b', '#4c8dff', '#3cc78a', '#ffd23f', '#a77bff', '#ff9f43'];
const txt = (x, y, t, size = 34, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" dominant-baseline="middle" font-family="Jua, 'Pretendard Variable', sans-serif" fill="${LINE}" ${extra}>${t}</text>`;
const tag = (x, y, t) => `<g><circle cx="${x}" cy="${y}" r="22" fill="#fff" stroke="${LINE}" stroke-width="3"/>${txt(x, y + 2, t, 26)}</g>`;

/** 그림 + 가·나·다 단추 문제. 그림 속 [data-i]를 눌러도 돼요 */
function sceneQ({ text, say, svg, n, ans, hint, why, labels }) {
  return {
    text, say,
    render(area, api) {
      const sc = svgEl(svg, 'scene');
      const btns = Array.from({ length: n }, (_, i) => el('button', { class: 'k-choice', type: 'button' }, labels ? labels[i] : NAMES[i]));
      const pickI = (i) => {
        const b = btns[i];
        if (i === ans) { b.classList.add('good'); sc.querySelector(`[data-i="${i}"]`)?.classList.add('picked'); api.right(b, { short: '딩동댕!', say: why }); }
        else { b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 500); api.wrong(b, hint); }
      };
      btns.forEach((b, i) => b.addEventListener('click', () => pickI(i)));
      sc.addEventListener('click', (e) => { const g = e.target.closest('[data-i]'); if (g) pickI(+g.dataset.i); });
      area.append(sc, el('div', { class: 'k-choices cmp-choices' }, btns));
    },
  };
}
const svgWrap = (w, h, inner) => `<svg viewBox="0 0 ${w} ${h}" width="100%" preserveAspectRatio="xMidYMid meet">${inner}</svg>`;

/* ── 길이 ───────────────────────────── */
const U = 50, X0 = 80, ROW = 92;
function pencil(i, y, s, len, color) {
  const x = X0 + s * U, L = len * U;
  return `<g data-i="${i}" class="pk"><rect x="0" y="${y - 40}" width="800" height="80" fill="transparent"/>
    <rect x="${x}" y="${y - 15}" width="18" height="30" rx="5" fill="#ffb3c7" stroke="${LINE}" stroke-width="3"/>
    <rect x="${x + 18}" y="${y - 15}" width="${L - 18 - 30}" height="30" fill="${color}" stroke="${LINE}" stroke-width="3"/>
    <polygon points="${x + L - 30},${y - 15} ${x + L},${y} ${x + L - 30},${y + 15}" fill="#f5d7a1" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>
    <polygon points="${x + L - 10},${y - 5} ${x + L},${y} ${x + L - 10},${y + 5}" fill="${LINE}"/>${tag(34, y, NAMES[i])}</g>`;
}
function rope(i, y, s, len, color) {
  const x = X0 + s * U, L = len * U;
  return `<g data-i="${i}" class="pk"><rect x="0" y="${y - 40}" width="800" height="80" fill="transparent"/>
    <rect x="${x}" y="${y - 9}" width="${L}" height="18" rx="9" fill="${color}" stroke="${LINE}" stroke-width="3"/>${tag(34, y, NAMES[i])}</g>`;
}
function gridLines(rows) {
  let s = '';
  for (let k = 0; k <= 14; k++) s += `<line x1="${X0 + k * U}" y1="14" x2="${X0 + k * U}" y2="${30 + rows * ROW}" stroke="#c9d6ee" stroke-width="2"/>`;
  return s;
}
function lenScene(items, draw, grid) {
  const h = 40 + items.length * ROW;
  return svgWrap(800, h, (grid ? gridLines(items.length) : `<line x1="${X0}" y1="10" x2="${X0}" y2="${h - 10}" stroke="#ef5350" stroke-width="3" stroke-dasharray="8 6"/>`) + items.map((it, i) => draw(i, 50 + i * ROW, it.s, it.len, PAL[(i * 2 + it.c) % PAL.length])).join(''));
}
const distinct = (n, a, b, gap = 2) => { for (;;) { const v = Array.from({ length: n }, () => randInt(a, b)); const s = [...v].sort((x, y) => x - y); if (s.every((x, i) => !i || x - s[i - 1] >= gap)) return v; } };

export function lenRun(root, nav) {
  const c = randInt(0, 5);
  const qs = [];
  { const [a, b] = distinct(2, 5, 13); const it = [{ s: 0, len: a, c }, { s: 0, len: b, c }]; const ans = a > b ? 0 : 1;
    qs.push(sceneQ({ text: '더 긴 연필은 어느 것일까요?', svg: lenScene(it, pencil), n: 2, ans, hint: '왼쪽 끝이 맞추어져 있어요. 오른쪽 끝을 비교해요.', why: `${NAMES[ans]} 연필이 더 길어요.` })); }
  { const [a, b] = distinct(2, 5, 13); const it = [{ s: 0, len: a, c: c + 2 }, { s: 0, len: b, c: c + 2 }]; const ans = a < b ? 0 : 1;
    qs.push(sceneQ({ text: '더 짧은 연필은 어느 것일까요?', svg: lenScene(it, pencil), n: 2, ans, hint: '오른쪽 끝이 덜 나간 것이 더 짧아요.', why: `${NAMES[ans]} 연필이 더 짧아요.` })); }
  { const v = distinct(3, 4, 13); const longest = pick([true, false]); const it = v.map((len) => ({ s: 0, len, c: c + 1 }));
    const ans = v.indexOf(longest ? Math.max(...v) : Math.min(...v));
    qs.push(sceneQ({ text: longest ? '가장 긴 끈은 어느 것일까요?' : '가장 짧은 끈은 어느 것일까요?', svg: lenScene(it, rope), n: 3, ans, hint: '세 개를 모두 비교해요. 왼쪽 끝이 맞추어져 있어요.', why: `${NAMES[ans]} 끈이 가장 ${longest ? '길어요' : '짧아요'}.` })); }
  for (const [kind, ask] of [[pencil, 'long'], [rope, 'short']]) {
    const long = randInt(7, 10), short = long - randInt(1, 2), ls = randInt(0, 1), ss = ls + (long - short) + randInt(1, 2);
    const order = shuffle([0, 1]);
    const it = order.map((o) => (o === 0 ? { s: ls, len: long, c: c + 3 } : { s: ss, len: short, c: c + 4 }));
    const ans = order.indexOf(ask === 'long' ? 0 : 1);
    const nm = kind === pencil ? '연필' : '끈';
    qs.push(sceneQ({
      text: `칸을 세어 보고, 더 ${ask === 'long' ? '긴' : '짧은'} ${nm}을 골라요`, svg: lenScene(it, kind, true), n: 2, ans,
      hint: '시작하는 곳이 달라요. 오른쪽 끝만 보면 안 돼요. 몇 칸인지 세어 봐요.',
      why: `${NAMES[order.indexOf(0)]} ${nm}은 ${long}칸, ${NAMES[order.indexOf(1)]} ${nm}은 ${short}칸이에요. ${NAMES[ans]} ${nm}이 더 ${ask === 'long' ? '길어요' : '짧아요'}.`,
    }));
  }
  runQuiz(root, { id: 'cmp-len', questions: qs, ...nav });
}

/* ── 높이·키 ───────────────────────────── */
const GROUND = 380;
const ground = (w = 800) => `<rect x="0" y="${GROUND}" width="${w}" height="52" fill="#b5e3c3"/><line x1="0" y1="${GROUND}" x2="${w}" y2="${GROUND}" stroke="${LINE}" stroke-width="3"/>`;
function building(i, cx, h, color) {
  const w = 130, x = cx - w / 2, y = GROUND - h;
  let win = '';
  for (let yy = y + 20; yy < GROUND - 40; yy += 46) for (const xx of [x + 22, x + 76]) win += `<rect x="${xx}" y="${yy}" width="32" height="26" rx="3" fill="#cfeaff" stroke="${LINE}" stroke-width="2"/>`;
  return `<g data-i="${i}" class="pk"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}" stroke="${LINE}" stroke-width="3"/>${win}${tag(cx, GROUND + 22, NAMES[i])}</g>`;
}
function tree(i, cx, h) {
  const r = Math.max(30, h * 0.28);
  return `<g data-i="${i}" class="pk"><rect x="${cx - 60}" y="${GROUND - h}" width="120" height="${h}" fill="transparent"/><rect x="${cx - 12}" y="${GROUND - h + r}" width="24" height="${h - r}" fill="#a0643a" stroke="${LINE}" stroke-width="3"/>
    <circle cx="${cx}" cy="${GROUND - h + r}" r="${r}" fill="#3cc78a" stroke="${LINE}" stroke-width="3"/>${tag(cx, GROUND + 22, NAMES[i])}</g>`;
}
function person(i, cx, h, color, lift = 0) {
  const base = GROUND - lift, top = base - h, r = h * 0.13;
  const bodyTop = top + r * 2 + 2, bodyBot = top + h * 0.62;
  return `<g data-i="${i}" class="pk"><rect x="${cx - 60}" y="${top}" width="120" height="${h + lift}" fill="transparent"/>
    ${lift ? `<rect x="${cx - 62}" y="${base}" width="124" height="${lift}" fill="#c98a4b" stroke="${LINE}" stroke-width="3"/>` : ''}
    <line x1="${cx - 12}" y1="${bodyBot - 4}" x2="${cx - 14}" y2="${base}" stroke="${LINE}" stroke-width="9" stroke-linecap="round"/>
    <line x1="${cx + 12}" y1="${bodyBot - 4}" x2="${cx + 14}" y2="${base}" stroke="${LINE}" stroke-width="9" stroke-linecap="round"/>
    <rect x="${cx - h * 0.17}" y="${bodyTop}" width="${h * 0.34}" height="${bodyBot - bodyTop}" rx="12" fill="${color}" stroke="${LINE}" stroke-width="3"/>
    <line x1="${cx - h * 0.17}" y1="${bodyTop + 14}" x2="${cx - h * 0.3}" y2="${bodyTop + h * 0.25}" stroke="${LINE}" stroke-width="7" stroke-linecap="round"/>
    <line x1="${cx + h * 0.17}" y1="${bodyTop + 14}" x2="${cx + h * 0.3}" y2="${bodyTop + h * 0.25}" stroke="${LINE}" stroke-width="7" stroke-linecap="round"/>
    <circle cx="${cx}" cy="${top + r}" r="${r}" fill="#ffe0bd" stroke="${LINE}" stroke-width="3"/>
    <circle cx="${cx - r * 0.35}" cy="${top + r * 0.95}" r="2.6" fill="${LINE}"/><circle cx="${cx + r * 0.35}" cy="${top + r * 0.95}" r="2.6" fill="${LINE}"/>
    ${tag(cx, GROUND + 22, NAMES[i])}</g>`;
}
function tower(i, cx, n) {
  let s = `<g data-i="${i}" class="pk"><rect x="${cx - 50}" y="${GROUND - n * 40}" width="100" height="${n * 40}" fill="transparent"/>`;
  for (let k = 0; k < n; k++) s += `<rect x="${cx - 36}" y="${GROUND - (k + 1) * 40}" width="72" height="40" rx="5" fill="${PAL[(k + i) % PAL.length]}" stroke="${LINE}" stroke-width="3"/>`;
  return s + tag(cx, GROUND + 22, NAMES[i]) + '</g>';
}
const hScene = (inner) => svgWrap(800, 432, `<rect width="800" height="${GROUND}" fill="#eef8ff"/>${ground()}${inner}`);

export function hgtRun(root, nav) {
  const qs = [];
  { const v = distinct(3, 120, 330, 50); const ans = v.indexOf(Math.max(...v));
    qs.push(sceneQ({ text: '가장 높은 건물은 어느 것일까요?', svg: hScene(v.map((h, i) => building(i, 170 + i * 230, h, PAL[i + 1])).join('')), n: 3, ans, hint: '땅에서 꼭대기까지 비교해요.', why: `${NAMES[ans]} 건물이 가장 높아요.` })); }
  { const v = distinct(2, 130, 320, 60); const ans = v.indexOf(Math.min(...v));
    qs.push(sceneQ({ text: '더 낮은 나무는 어느 것일까요?', svg: hScene(v.map((h, i) => tree(i, 260 + i * 280, h)).join('')), n: 2, ans, hint: '꼭대기가 땅에 더 가까운 것이 더 낮아요.', why: `${NAMES[ans]} 나무가 더 낮아요.` })); }
  { const v = distinct(2, 200, 320, 40); const ans = v.indexOf(Math.max(...v));
    qs.push(sceneQ({ text: '키가 더 큰 친구는 누구일까요?', svg: hScene(v.map((h, i) => person(i, 280 + i * 240, h, PAL[i * 3])).join('')), n: 2, ans, hint: '발끝이 맞추어져 있어요. 머리 끝을 비교해요.', why: `${NAMES[ans]} 친구가 키가 더 커요.` })); }
  { const tall = randInt(270, 300), small = tall - randInt(40, 60), lift = 110, smallFirst = pick([true, false]);
    const ps = smallFirst ? [[small, lift], [tall, 0]] : [[tall, 0], [small, lift]];
    const ans = smallFirst ? 1 : 0;
    qs.push(sceneQ({ text: '키가 더 큰 친구는 누구일까요? 조심! 한 친구는 상자 위에 서 있어요.', say: '키가 더 큰 친구는 누구일까요? 조심해요. 한 친구는 상자 위에 서 있어요.', svg: hScene(ps.map(([h, l], i) => person(i, 280 + i * 240, h, PAL[i * 2 + 1], l)).join('')), n: 2, ans, hint: '상자 위에 올라가면 머리가 높아 보여요. 발끝부터 머리까지만 비교해요.', why: `상자 높이는 키가 아니에요. ${NAMES[ans]} 친구가 키가 더 커요.` })); }
  { const v = distinct(3, 3, 8, 1); const hi = pick([true, false]); const ans = v.indexOf(hi ? Math.max(...v) : Math.min(...v));
    qs.push(sceneQ({ text: hi ? '가장 높이 쌓은 것은 어느 것일까요?' : '가장 낮게 쌓은 것은 어느 것일까요?', svg: hScene(v.map((n, i) => tower(i, 170 + i * 230, n)).join('')), n: 3, ans, hint: '쌓기나무 개수를 세어 봐도 돼요.', why: `${NAMES[ans]}를 가장 ${hi ? '높이' : '낮게'} 쌓았어요.` })); }
  runQuiz(root, { id: 'cmp-hgt', questions: qs, ...nav });
}

/* ── 무게 (시소) ───────────────────────────── */
function seesaw(L, R, heavy, { tx = 0, ty = 0, sc = 1 } = {}) {
  const ang = heavy === 'L' ? -11 : heavy === 'R' ? 11 : 0;
  return `<g transform="translate(${tx} ${ty}) scale(${sc})">
    <polygon points="400,268 350,360 450,360" fill="#a77bff" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/>
    <g transform="rotate(${ang} 400 262)">
      <rect x="120" y="254" width="560" height="18" rx="9" fill="#ff9f43" stroke="${LINE}" stroke-width="4"/>
      <g transform="translate(200 250)">${L}</g><g transform="translate(600 250)">${R}</g>
    </g></g>`;
}
const onBeam = (i, e) => `<g data-i="${i}" class="pk"><rect x="-80" y="-130" width="160" height="130" fill="transparent"/>${txt(0, -58, e, 96)}</g>`;
const boxItem = (i, color) => `<g data-i="${i}" class="pk"><rect x="-56" y="-108" width="112" height="108" rx="10" fill="${color}" stroke="${LINE}" stroke-width="4"/>${txt(0, -52, NAMES[i], 50)}</g>`;
const PAIRS = [[['🍎', '사과'], ['🍊', '귤']], [['🎁', '선물 상자'], ['📦', '택배 상자']], [['🐱', '고양이'], ['🐶', '강아지']], [['📕', '빨간 책'], ['📘', '파란 책']], [['🧸', '곰 인형'], ['⚽', '공']]];

export function wgtRun(root, nav) {
  const qs = [];
  for (const [pair, ask] of sample(PAIRS, 3).map((p, k) => [shuffle(p), k === 1 ? 'light' : 'heavy'])) {
    const heavyI = randInt(0, 1);
    const ans = ask === 'heavy' ? heavyI : 1 - heavyI;
    qs.push(sceneQ({
      text: `시소를 보고 더 ${ask === 'heavy' ? '무거운' : '가벼운'} 것을 골라요`,
      svg: svgWrap(800, 380, seesaw(onBeam(0, pair[0][0]), onBeam(1, pair[1][0]), heavyI ? 'R' : 'L')),
      n: 2, ans, labels: pair.map((p) => `${p[0]} ${p[1]}`),
      hint: '시소는 무거운 쪽이 아래로 내려가요.',
      why: `시소가 ${pair[heavyI][1]} 쪽으로 내려갔어요. ${pair[ans][1]}${/[가-힣]$/.test(pair[ans][1]) && (pair[ans][1].charCodeAt(pair[ans][1].length - 1) - 0xac00) % 28 ? '이' : '가'} 더 ${ask === 'heavy' ? '무거워요' : '가벼워요'}.`,
    }));
  }
  qs.push(pickQ({
    text: '🐘 코끼리와 🐭 생쥐 중에서 더 무거운 것은?', items: [['🐘', '코끼리'], ['🐭', '생쥐']], label: (x) => `${x[0]} ${x[1]}`, isRight: (x) => x[1] === '코끼리',
    hint: '손으로 들 수 있을지 생각해 봐요.', msg: { short: '딩동댕!', say: '코끼리가 생쥐보다 훨씬 무거워요.' },
  }));
  { // 시소 두 개로 세 상자 비교: 가 > 나, 나 > 다
    const order = shuffle([0, 1, 2]); // order[0] 가장 무거움
    const col = ['#ff6b6b', '#4c8dff', '#3cc78a'];
    const [h, m, l] = order;
    const s1 = seesaw(boxItem(h, col[h]), boxItem(m, col[m]), 'L', { tx: -20, ty: 10, sc: 0.5 });
    const s2 = seesaw(boxItem(l, col[l]), boxItem(m, col[m]), 'R', { tx: 380, ty: 10, sc: 0.5 });
    qs.push(sceneQ({
      text: '두 시소를 보고, 가장 무거운 상자를 골라요', svg: svgWrap(800, 200, s1 + s2), n: 3, ans: h,
      hint: `두 시소에 모두 ${NAMES[m]} 상자가 있어요. ${NAMES[m]} 상자보다 무거운 것을 찾아요.`,
      why: `${NAMES[h]} 상자가 ${NAMES[m]} 상자보다 무겁고, ${NAMES[m]} 상자가 ${NAMES[l]} 상자보다 무거워요. ${NAMES[h]} 상자가 가장 무거워요.`,
    }));
  }
  runQuiz(root, { id: 'cmp-wgt', questions: qs, ...nav });
}

/* ── 넓이 ───────────────────────────── */
function polyomino(k) {
  const cells = [[0, 0]];
  const has = (x, y) => cells.some((c) => c[0] === x && c[1] === y);
  while (cells.length < k) {
    const [x, y] = pick(cells);
    const [dx, dy] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx > 3 || ny > 3 || has(nx, ny)) continue;
    cells.push([nx, ny]);
  }
  return cells;
}
function polyScene(counts) {
  const C = 44, gap = 800 / counts.length;
  return svgWrap(800, 260, counts.map((k, i) => {
    const cells = polyomino(k);
    const ox = gap * i + (gap - 4 * C) / 2, oy = 16;
    return `<g data-i="${i}" class="pk"><rect x="${gap * i}" y="0" width="${gap}" height="260" fill="transparent"/>${cells.map(([x, y]) => `<rect x="${ox + x * C}" y="${oy + y * C}" width="${C}" height="${C}" fill="${PAL[i + 1]}" stroke="${LINE}" stroke-width="3"/>`).join('')}${tag(gap * i + gap / 2, 228, NAMES[i])}</g>`;
  }).join(''));
}
export function areaRun(root, nav) {
  const qs = [];
  { // 겹쳐 보기 1: 종이 두 장
    const bigFirst = pick([true, false]);
    const big = `<rect x="200" y="30" width="400" height="280" fill="#ffd23f" stroke="${LINE}" stroke-width="4"/>`;
    const small = `<rect x="200" y="30" width="250" height="180" fill="#4c8dff" fill-opacity=".85" stroke="${LINE}" stroke-width="4"/>`;
    const bi = bigFirst ? 0 : 1, si = 1 - bi;
    qs.push(sceneQ({
      text: '두 종이를 겹쳐 보았어요. 더 넓은 종이는 어느 것일까요?',
      svg: svgWrap(800, 340, `<g data-i="${bi}" class="pk">${big}${tag(540, 270, NAMES[bi])}</g><g data-i="${si}" class="pk">${small}${tag(325, 120, NAMES[si])}</g>`),
      n: 2, ans: bi, hint: '겹쳤을 때 남는 부분이 있는 쪽이 더 넓어요.', why: `${NAMES[bi]} 종이가 남는 부분이 있으니까 더 넓어요.`,
    }));
  }
  { // 겹쳐 보기 2: 네모 안에 동그라미
    const ci = pick([0, 1]), qi = 1 - ci;
    qs.push(sceneQ({
      text: '두 모양을 겹쳐 보았어요. 더 좁은 것은 어느 것일까요?',
      svg: svgWrap(800, 340, `<g data-i="${qi}" class="pk"><rect x="250" y="20" width="300" height="300" fill="#3cc78a" stroke="${LINE}" stroke-width="4"/>${tag(290, 60, NAMES[qi])}</g><g data-i="${ci}" class="pk"><circle cx="410" cy="180" r="120" fill="#ff9f43" fill-opacity=".9" stroke="${LINE}" stroke-width="4"/>${tag(410, 180, NAMES[ci])}</g>`),
      n: 2, ans: ci, hint: '다른 모양 안에 쏙 들어가는 것이 더 좁아요.', why: `${NAMES[ci]}가 ${NAMES[qi]} 안에 쏙 들어가요. ${NAMES[ci]}가 더 좁아요.`,
    }));
  }
  { const v = distinct(2, 4, 9, 2); const ans = v.indexOf(Math.max(...v));
    qs.push(sceneQ({ text: '작은 칸을 세어 보고, 더 넓은 것을 골라요', svg: polyScene(v), n: 2, ans, hint: '칸이 더 많은 쪽이 더 넓어요. 하나씩 세어 봐요.', why: `${NAMES[0]}는 ${v[0]}칸, ${NAMES[1]}는 ${v[1]}칸이에요. ${NAMES[ans]}가 더 넓어요.` })); }
  { const v = distinct(3, 4, 10, 1); const ans = v.indexOf(Math.max(...v));
    qs.push(sceneQ({ text: '가장 넓은 것은 어느 것일까요?', svg: polyScene(v), n: 3, ans, hint: '칸 수를 세어 비교해요.', why: `${NAMES[ans]}가 ${v[ans]}칸으로 가장 넓어요.` })); }
  { const v = distinct(3, 4, 10, 1); const ans = v.indexOf(Math.min(...v));
    qs.push(sceneQ({ text: '가장 좁은 것은 어느 것일까요?', svg: polyScene(v), n: 3, ans, hint: '칸이 가장 적은 것을 찾아요.', why: `${NAMES[ans]}가 ${v[ans]}칸으로 가장 좁아요.` })); }
  runQuiz(root, { id: 'cmp-area', questions: qs, ...nav });
}

/* ── 들이 ───────────────────────────── */
function cup(i, cx, w, h, level, base = 330) {
  const x = cx - w / 2, top = base - h, wy = base - h * level;
  return `<g data-i="${i}" class="pk"><rect x="${cx - Math.max(w, 120) / 2}" y="${top - 10}" width="${Math.max(w, 120)}" height="${h + 20}" fill="transparent"/>
    <rect x="${x + 5}" y="${wy}" width="${w - 10}" height="${Math.max(0, base - wy - 5)}" fill="#6fb8ff" opacity=".85"/>
    <path d="M${x},${top} V${base - 12} Q${x},${base} ${x + 12},${base} H${x + w - 12} Q${x + w},${base} ${x + w},${base - 12} V${top}" fill="none" stroke="${LINE}" stroke-width="5" stroke-linecap="round"/>
    <path d="M${x + 14},${top + 14} V${base - 26}" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>
    ${tag(cx, base + 30, NAMES[i])}</g>`;
}
export function capRun(root, nav) {
  const qs = [];
  { const v = distinct(3, 3, 9, 2).map((x) => x / 10); const ans = v.indexOf(Math.max(...v));
    qs.push(sceneQ({ text: '똑같은 컵이에요. 물이 가장 많이 들어 있는 컵은?', svg: svgWrap(800, 396, v.map((l, i) => cup(i, 170 + i * 230, 120, 220, l)).join('')), n: 3, ans, hint: '컵이 똑같으면 물의 높이를 비교해요.', why: `${NAMES[ans]} 컵의 물이 가장 높으니까 가장 많아요.` })); }
  { const v = distinct(2, 2, 9, 2).map((x) => x / 10); const ans = v.indexOf(Math.min(...v));
    qs.push(sceneQ({ text: '똑같은 컵이에요. 물이 더 적게 들어 있는 컵은?', svg: svgWrap(800, 396, v.map((l, i) => cup(i, 260 + i * 280, 130, 220, l)).join('')), n: 2, ans, hint: '물의 높이가 더 낮은 쪽이 더 적어요.', why: `${NAMES[ans]} 컵의 물이 더 적어요.` })); }
  { const wideI = pick([0, 1]); const lv = 0.55;
    qs.push(sceneQ({ text: '물의 높이가 같아요. 물이 더 많이 들어 있는 것은?', svg: svgWrap(800, 396, [0, 1].map((i) => (i === wideI ? cup(i, 260 + i * 280, 240, 200, lv) : cup(i, 260 + i * 280, 100, 200, lv))).join('') + `<line x1="60" y1="${330 - 200 * lv}" x2="740" y2="${330 - 200 * lv}" stroke="#ef5350" stroke-width="3" stroke-dasharray="10 8"/>`), n: 2, ans: wideI, hint: '물의 높이가 같으면 그릇이 더 넓은 쪽에 물이 더 많아요.', why: `물의 높이가 같으니까 더 넓은 ${NAMES[wideI]} 그릇에 물이 더 많아요.` })); }
  { // 부어 보기: 가에 가득 담은 물을 나에 부었더니 넘쳤어요
    const svg = svgWrap(800, 396, `${cup(0, 200, 190, 160, 0)}
      <text x="200" y="150" font-size="26" text-anchor="middle" fill="#565c78" font-family="Jua, sans-serif">가득 → 부었어요</text>
      ${txt(400, 230, '➜', 70)}
      ${cup(1, 600, 110, 170, 1)}
      <path d="M545,165 q-14,30 -6,60 M655,165 q14,30 6,60" stroke="#6fb8ff" stroke-width="10" fill="none" stroke-linecap="round"/>
      <ellipse cx="600" cy="338" rx="110" ry="10" fill="#6fb8ff" opacity=".7"/>
      <text x="600" y="120" font-size="28" text-anchor="middle" fill="#ef5350" font-family="Jua, sans-serif">넘쳤어요!</text>`);
    qs.push(sceneQ({ text: '가에 물을 가득 담아 나에 부었더니 넘쳤어요. 담을 수 있는 양이 더 많은 그릇은?', svg, n: 2, ans: 0, hint: '물이 넘쳤다는 것은 나 그릇에 다 들어가지 않았다는 뜻이에요.', why: '나 그릇이 넘쳤으니까, 가 그릇에 담을 수 있는 양이 더 많아요.' }));
  }
  qs.push(pickQ({
    text: '🛁 욕조와 🍵 찻잔 중에서 물을 더 많이 담을 수 있는 것은?', items: [['🛁', '욕조'], ['🍵', '찻잔']], label: (x) => `${x[0]} ${x[1]}`, isRight: (x) => x[1] === '욕조',
    hint: '어느 쪽이 더 큰 그릇인지 생각해 봐요.', msg: { short: '딩동댕!', say: '욕조에 물을 훨씬 더 많이 담을 수 있어요.' },
  }));
  runQuiz(root, { id: 'cmp-cap', questions: qs, ...nav });
}
