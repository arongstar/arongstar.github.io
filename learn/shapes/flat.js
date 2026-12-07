// 2. □ △ ○ 모양 — 물건에서 모양 찾기, 모양 도장으로 꾸미기
import { el, shuffle, sample, pick, cheer, oops, sfx, toast } from '../kit/kit.js';
import { josa } from '../kit/ko.js';
import { head, svgEl, runQuiz, pickQ, markDone, say, sayify } from './lib.js';
import { flatSvg, solidSvg, OBJECTS, FLAT, COLORS } from './svg.js';

const SHAPES = ['sq', 'tri', 'cir'];
const shapeChoice = (k) => el('span', { class: 'flat-pick' }, svgEl(flatSvg(k, k === 'sq' ? 'blue' : k === 'tri' ? 'red' : 'yellow', 64)), el('small', {}, FLAT[k].name));
const objCard = (o, big) => el('span', { class: 'obj' + (big ? ' big' : '') }, svgEl(o.svg, 'obj-svg'), el('small', {}, o.name));

const HINT = {
  sq: '곧은 선이 4개, 뾰족한 곳이 4군데 있어요.',
  tri: '곧은 선이 3개, 뾰족한 곳이 3군데 있어요.',
  cir: '뾰족한 곳이 없고 둥글어요.',
};

export function findRun(root, nav) {
  const objs = shuffle(OBJECTS);
  const q1 = objs.slice(0, 3).map((o) => pickQ({
    text: `${o.name}에서 찾을 수 있는 모양은?`,
    show: () => el('div', { class: 'center' }, objCard(o, true)),
    items: SHAPES, label: shapeChoice, isRight: (k) => k === o.shape, cls: 'three',
    hint: `테두리를 손가락으로 따라가 봐요. ${HINT[o.shape]}`,
    msg: { short: '딩동댕!', say: `${josa(o.name, '은/는')} ${FLAT[o.shape].say}이에요.` },
  }));
  const q2 = sample(SHAPES, 2).map((k) => {
    const pickSet = shuffle(SHAPES.map((s) => (s === k ? objs.find((o) => o.shape === s) : sample(OBJECTS.filter((o) => o.shape === s), 1)[0])));
    return pickQ({
      text: `${FLAT[k].name}인 물건을 골라요.`,
      show: () => el('div', { class: 'center' }, svgEl(flatSvg(k, 'green', 90))),
      items: pickSet, label: (o) => objCard(o), isRight: (o) => o.shape === k, cls: 'three objs',
      hint: HINT[k], msg: (o) => ({ short: '딩동댕!', say: `${josa(o.name, '은/는')} ${FLAT[k].say}이에요.` }),
    });
  });
  const props = [
    ['뾰족한 곳이 3군데 있는 모양은?', 'tri'], ['뾰족한 곳이 없는 모양은?', 'cir'], ['곧은 선이 4개 있는 모양은?', 'sq'],
  ];
  const [pt, pa] = sample(props, 1)[0];
  const q3 = pickQ({ text: pt, items: SHAPES, label: shapeChoice, isRight: (k) => k === pa, cls: 'three', hint: '모양의 테두리를 손가락으로 따라가며 세어 봐요.', msg: { short: '딩동댕!', say: `${FLAT[pa].say}이에요. ${sayify(HINT[pa])}` } });
  const [sk, sa] = sample([['box', 'sq', '상자 모양'], ['cyl', 'cir', '둥근 기둥 모양']], 1)[0];
  const q4 = pickQ({
    text: `${sk === 'box' ? '상자' : '둥근 기둥'} 모양의 바닥을 종이에 대고 따라 그리면 어떤 모양이 나올까요?`,
    show: () => el('div', { class: 'center stamp-demo' }, svgEl(solidSvg(sk, 110, 1)), el('span', { class: 'arrow' }, '➜ ✏️ ➜'), el('span', { class: 'qbox' }, '?')),
    items: SHAPES, label: shapeChoice, isRight: (k) => k === sa, cls: 'three',
    hint: sk === 'box' ? '상자의 바닥은 평평하고 곧은 선이 4개예요.' : '둥근 기둥의 바닥은 동그래요.',
    msg: { short: '딩동댕!', say: `${FLAT[sa].say}이 나와요.` },
  });
  runQuiz(root, { id: 'flat-find', questions: [...q1, ...q2, q3, q4, sceneQ(pick(SHAPES))], ...nav });
}

/* 그림 속에서 모양 모두 찾기 */
const L = 'stroke="#2b3062" stroke-width="4" stroke-linejoin="round"';
const SCENE = [
  ['sq', `<rect x="150" y="190" width="220" height="200" fill="#ffe0a3" ${L}/>`],
  ['tri', `<polygon points="130,190 260,80 390,190" fill="#ff6b6b" ${L}/>`],
  ['sq', `<rect x="180" y="230" width="60" height="60" fill="#9fd8ff" ${L}/>`],
  ['sq', `<rect x="280" y="290" width="60" height="100" fill="#c98a4b" ${L}/>`],
  ['cir', `<circle cx="260" cy="148" r="22" fill="#9fd8ff" ${L}/>`],
  ['cir', `<circle cx="640" cy="80" r="48" fill="#ffd23f" ${L}/>`],
  ['tri', `<polygon points="520,140 460,300 580,300" fill="#3cc78a" ${L}/>`],
  ['sq', `<rect x="505" y="300" width="30" height="90" fill="#a0643a" ${L}/>`],
  ['cir', `<circle cx="660" cy="350" r="40" fill="#4c8dff" ${L}/>`],
  ['tri', `<polygon points="62,200 62,260 120,230" fill="#a77bff" ${L}/>`],
];
function sceneQ(k) {
  const total = SCENE.filter(([x]) => x === k).length;
  return {
    text: `그림에서 ${FLAT[k].name}을 모두 찾아 눌러요`,
    say: `그림에서 ${FLAT[k].say}을 모두 찾아 눌러요. 모두 ${total}개 있어요.`,
    render(area, api) {
      let found = 0;
      const cnt = el('div', { class: 'find-count' });
      const show = () => cnt.replaceChildren(svgEl(flatSvg(k, 'green', 34)), ` ${found} / ${total}`);
      const sc = svgEl(`<svg viewBox="0 0 760 420" width="100%"><rect width="760" height="390" fill="#eef8ff"/><rect y="390" width="760" height="30" fill="#b5e3c3"/>
        <line x1="62" y1="200" x2="62" y2="390" stroke="#2b3062" stroke-width="6" stroke-linecap="round"/>
        ${SCENE.map(([x, g], i) => `<g class="pk" data-k="${x}" data-i="${i}">${g}</g>`).join('')}</svg>`, 'scene find-scene');
      sc.addEventListener('click', (e) => {
        const g = e.target.closest('g.pk');
        if (!g || g.classList.contains('found')) return;
        if (g.dataset.k === k) {
          g.classList.add('found'); found++; sfx.pop(); show();
          if (found === total) api.right(sc, { short: '다 찾았어요!', say: `${FLAT[k].say} ${total}개를 모두 찾았어요.` });
        } else { g.classList.add('nope'); setTimeout(() => g.classList.remove('nope'), 500); api.wrong(null, `그것은 ${FLAT[g.dataset.k].say}이에요. ${HINT[k]}`); }
      });
      show();
      area.append(cnt, sc);
    },
  };
}

/* ── 모양으로 꾸미기 ───────────────────────────── */
const NS = 'http://www.w3.org/2000/svg';
const STAMPS = {
  sq: { label: '□', count: 'sq', d: (s) => `<rect x="${-s}" y="${-s}" width="${2 * s}" height="${2 * s}" rx="2"/>` },
  rect: { label: '▭', count: 'sq', d: (s) => `<rect x="${-s * 1.5}" y="${-s * 0.7}" width="${3 * s}" height="${1.4 * s}" rx="2"/>` },
  tri: { label: '△', count: 'tri', d: (s) => `<polygon points="0,${-s * 1.1} ${s * 1.15},${s * 0.9} ${-s * 1.15},${s * 0.9}"/>` },
  cir: { label: '○', count: 'cir', d: (s) => `<circle r="${s}"/>` },
};
const SIZES = [{ k: 22, n: '작게' }, { k: 40, n: '보통' }, { k: 64, n: '크게' }];

export function stampRun(root) {
  let cur = 'sq', color = 'red', size = 40, selected = null, idSeq = 0;
  const W = 800, H = 500;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('class', 'stamp-board');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', '모양으로 꾸미는 도화지');
  svg.innerHTML = `<rect class="paper" x="0" y="0" width="${W}" height="${H}" fill="#fffdf6"/><g class="layer"></g>`;
  const layer = svg.querySelector('.layer');
  const counts = el('div', { class: 'counts', 'aria-live': 'polite' });

  const stampBtns = Object.entries(STAMPS).map(([k, s]) => el('button', { class: 'tool stamp' + (k === cur ? ' on' : ''), type: 'button', 'aria-label': k === 'rect' ? '길쭉한 네모 모양 도장' : `${FLAT[k].say} 도장`, onclick: () => { cur = k; stampBtns.forEach((b) => b.classList.toggle('on', b === stampBtns[Object.keys(STAMPS).indexOf(k)])); sfx.tap(); say(k === 'rect' ? '길쭉한 네모' : FLAT[k].say); } },
    svgEl(`<svg viewBox="-60 -60 120 120" width="46" height="46"><g fill="${COLORS.blue.fill}" stroke="#2b3062" stroke-width="6" stroke-linejoin="round">${s.d(44)}</g></svg>`)));
  const colorBtns = Object.entries(COLORS).map(([k, c]) => el('button', { class: 'tool swatch' + (k === color ? ' on' : ''), type: 'button', style: { background: c.fill }, 'aria-label': c.name, onclick: () => {
    color = k; colorBtns.forEach((b) => b.classList.toggle('on', b.getAttribute('aria-label') === c.name)); sfx.tap();
    if (selected) { selected.setAttribute('fill', c.fill); selected.dataset.color = k; }
  } }));
  const sizeBtns = SIZES.map((z) => el('button', { class: 'tool size' + (z.k === size ? ' on' : ''), type: 'button', onclick: () => {
    size = z.k; sizeBtns.forEach((b) => b.classList.toggle('on', b.textContent === z.n)); sfx.tap();
    if (selected) { selected.dataset.size = z.k; draw(selected); }
  } }, z.n));

  function draw(g) {
    const s = +g.dataset.size;
    g.innerHTML = STAMPS[g.dataset.kind].d(s);
    g.setAttribute('transform', `translate(${g.dataset.x} ${g.dataset.y}) rotate(${g.dataset.rot})`);
  }
  function update() {
    const n = { sq: 0, tri: 0, cir: 0 };
    layer.querySelectorAll('g.sh').forEach((g) => n[STAMPS[g.dataset.kind].count]++);
    counts.replaceChildren(...SHAPES.map((k) => el('span', { class: 'cnt' }, svgEl(flatSvg(k, '#ffffff', 30)), ` ${n[k]}개`)));
    return n;
  }
  function select(g) {
    if (selected) selected.classList.remove('sel');
    selected = g;
    if (g) { g.classList.add('sel'); layer.append(g); }
    editRow.hidden = !g;
  }
  function place(x, y) {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'sh k-pop');
    Object.assign(g.dataset, { kind: cur, size, x: Math.round(x), y: Math.round(y), rot: 0, color, id: ++idSeq });
    g.setAttribute('fill', COLORS[color].fill);
    g.setAttribute('stroke', '#2b3062'); g.setAttribute('stroke-width', '4'); g.setAttribute('stroke-linejoin', 'round');
    draw(g); layer.append(g); sfx.pop(); update();
    select(null);
  }
  const pt = (e) => { const m = svg.getScreenCTM().inverse(); const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [Math.max(0, Math.min(W, p.x)), Math.max(0, Math.min(H, p.y))]; };
  let drag = null;
  svg.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const g = e.target.closest('g.sh');
    const [x, y] = pt(e);
    drag = { g, x0: x, y0: y, gx: g ? +g.dataset.x : 0, gy: g ? +g.dataset.y : 0, moved: false };
    try { svg.setPointerCapture(e.pointerId); } catch {}
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag || !drag.g) return;
    const [x, y] = pt(e);
    if (!drag.moved && Math.hypot(x - drag.x0, y - drag.y0) < 6) return;
    drag.moved = true;
    drag.g.dataset.x = Math.round(drag.gx + x - drag.x0); drag.g.dataset.y = Math.round(drag.gy + y - drag.y0);
    draw(drag.g);
  });
  svg.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.g) { if (!d.moved) { select(selected === d.g ? null : d.g); sfx.tap(); } else select(d.g); }
    else if (selected) select(null);
    else place(d.x0, d.y0);
  });

  const editRow = el('div', { class: 'k-row center edit-row', hidden: true },
    el('span', { class: 'edit-lab' }, '고른 모양:'),
    el('button', { class: 'k-btn small', type: 'button', onclick: () => { if (!selected) return; selected.dataset.rot = (+selected.dataset.rot + 30) % 360; draw(selected); sfx.tap(); } }, '🔄 돌리기'),
    el('button', { class: 'k-btn small', type: 'button', onclick: () => { if (!selected) return; const c = selected.cloneNode(true); c.classList.remove('sel'); c.dataset.x = +c.dataset.x + 30; c.dataset.y = +c.dataset.y + 30; draw(c); layer.append(c); select(c); update(); sfx.pop(); } }, '📄 하나 더'),
    el('button', { class: 'k-btn small', type: 'button', onclick: () => { if (!selected) return; selected.remove(); select(null); update(); sfx.tap(); } }, '🗑️ 지우기'),
    el('button', { class: 'k-btn small ghost', type: 'button', onclick: () => select(null) }, '✔ 그만 고르기'));

  async function savePng() {
    select(null);
    const clone = svg.cloneNode(true);
    clone.setAttribute('xmlns', NS); clone.setAttribute('width', W * 2); clone.setAttribute('height', H * 2);
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }));
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => {
        const a = el('a', { href: URL.createObjectURL(b), download: '모양으로-꾸미기.png' });
        document.body.append(a); a.click(); a.remove();
        toast('📷 사진으로 저장했어요');
      }, 'image/png');
    };
    img.src = url;
  }
  const tell = () => {
    const n = update();
    const total = n.sq + n.tri + n.cir;
    if (total < 3) { toast('모양을 3개 넘게 찍어 봐요'); say('모양을 세 개보다 많이 찍어서 그림을 만들어 봐요.'); return; }
    markDone('flat-stamp', 3);
    cheer(svg, { msg: '멋진 그림이에요!', sayText: `네모 모양 ${n.sq}개, 세모 모양 ${n.tri}개, 동그라미 모양 ${n.cir}개로 꾸몄어요. 멋진 그림이에요!` });
  };
  const intro = '□, △, ○ 도장을 고르고 도화지를 눌러서 그림을 만들어요. 찍은 모양을 누르면 옮기거나 돌릴 수 있어요.';
  let wipeT = null;
  const wipeBtn = el('button', { class: 'k-btn small', type: 'button', onclick: () => {
    if (!layer.children.length) return;
    if (!wipeT) { wipeBtn.textContent = '❗ 정말 지울까요?'; say('한 번 더 누르면 모두 지워요.'); wipeT = setTimeout(() => { wipeT = null; wipeBtn.textContent = '🧽 모두 지우기'; }, 3000); return; }
    clearTimeout(wipeT); wipeT = null; wipeBtn.textContent = '🧽 모두 지우기';
    layer.replaceChildren(); select(null); update(); sfx.tap();
  } }, '🧽 모두 지우기');
  root.append(
    head('□ △ ○ 모양으로 꾸며요', intro),
    el('p', { class: 'k-sub center idea' }, '💡 집, 로봇, 물고기, 자동차… 무엇이든 만들어 봐요'),
    el('div', { class: 'stamp-layout' },
      el('div', { class: 'stamp-tools' },
        el('div', { class: 'tool-group' }, stampBtns),
        el('div', { class: 'tool-group colors' }, colorBtns),
        el('div', { class: 'tool-group' }, sizeBtns),
        editRow),
      el('div', { class: 'stamp-main' },
        el('div', { class: 'board-wrap' }, svg),
        el('div', { class: 'k-row center stamp-actions' },
          counts,
          el('button', { class: 'k-btn small', type: 'button', onclick: () => { const last = [...layer.querySelectorAll('g.sh')].pop(); if (last) { last.remove(); select(null); update(); sfx.tap(); } } }, '↩ 하나 지우기'),
          wipeBtn,
          el('button', { class: 'k-btn small', type: 'button', onclick: savePng }, '📷 사진으로 저장'),
          el('button', { class: 'k-btn star', type: 'button', onclick: tell }, '✅ 다 만들었어요')))));
  update();
}
