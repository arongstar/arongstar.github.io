// 7. 분류하기 — 기준 정하기 → 나누기 → 세기 → (2학년) 표와 ○ 그래프
import { el, shuffle, sample, pick, cheer, oops, resultView, sfx, sleep } from '../kit/kit.js';
import { josa } from '../kit/ko.js';
import { head, svgEl, tapDrop, markDone, say } from './lib.js';
import { flatSvg, COLORS, FLAT } from './svg.js';

const KIND = {
  fruit: { name: '과일', e: '🍎', items: ['🍎', '🍌', '🍇', '🍓', '🍑', '🍐'] },
  animal: { name: '동물', e: '🐶', items: ['🐶', '🐱', '🐰', '🐻', '🐼', '🐷'] },
  ride: { name: '탈것', e: '🚗', items: ['🚗', '🚌', '🚲', '🚂', '✈️', '🚀'] },
};
const SURVEY = [['🍎', '사과'], ['🍌', '바나나'], ['🍇', '포도'], ['🍓', '딸기']];

/** 행 합·열 합이 정해진 3×3 개수표(북서쪽 모서리 방법) */
function matrix(rows, cols) {
  const r = [...rows], c = [...cols], m = rows.map(() => cols.map(() => 0));
  let i = 0, j = 0;
  while (i < r.length && j < c.length) { const v = Math.min(r[i], c[j]); m[i][j] = v; r[i] -= v; c[j] -= v; if (!r[i]) i++; else j++; }
  return m;
}

function makeDeck(mode) {
  if (mode === 'shape') {
    const colors = ['red', 'yellow', 'blue'], shapes = ['sq', 'tri', 'cir'];
    const m = matrix(shuffle([2, 3, 4]), shuffle([2, 3, 4]));
    const cards = [];
    colors.forEach((co, i) => shapes.forEach((sh, j) => { for (let k = 0; k < m[i][j]; k++) cards.push({ color: co, shape: sh, view: () => svgEl(flatSvg(sh, co, 64), 'card-svg'), name: `${COLORS[co].name} ${FLAT[sh].say}` }); }));
    return shuffle(cards);
  }
  const counts = shuffle([2, 3, 5]);
  return shuffle(Object.keys(KIND).flatMap((k, i) => sample(KIND[k].items, counts[i]).map((e) => ({ kind: k, view: () => el('span', { class: 'card-emo' }, e), name: KIND[k].name }))));
}
const CRIT = {
  color: { label: '🎨 색깔', name: '색깔', key: 'color', groups: ['red', 'yellow', 'blue'].map((k) => ({ k, name: COLORS[k].name, view: () => el('span', { class: 'swatch-dot', style: { background: COLORS[k].fill } }) })) },
  shape: { label: '🔷 모양', name: '모양', key: 'shape', groups: ['sq', 'tri', 'cir'].map((k) => ({ k, name: FLAT[k].name, view: () => el('span', { class: 'nov' }) })) },
  kind: { label: '🧺 종류', name: '종류', key: 'kind', groups: Object.entries(KIND).map(([k, v]) => ({ k, name: v.name, view: () => el('span', {}, v.e) })) },
};
const BAD_CRIT = { shape: { label: '😍 예쁜 것', why: '예쁜 것은 사람마다 생각이 달라요. 누가 나누어도 똑같이 나눌 수 있는 기준을 골라요.' }, thing: { label: '😍 좋아하는 것', why: '좋아하는 것은 사람마다 달라요. 누가 나누어도 똑같이 나눌 수 있는 기준을 골라요.' } };

const numChoices = (ans) => shuffle([...new Set([ans, ans + 1, Math.max(0, ans - 1), ans + 2])].slice(0, 3));
const unitOf = (mode) => (mode === 'graph' ? '명' : '개');

export function sortRun(root, nav, mode) {
  let right = 0, total = 0;
  const id = mode === 'shape' ? 'sort-shape' : mode === 'thing' ? 'sort-thing' : 'sort-graph';
  const finish = (extra) => {
    const ratio = total ? right / total : 1;
    markDone(id, ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : 1);
    root.replaceChildren(resultView({ right, total, ...nav }));
    if (extra) root.querySelector('.k-result .k-row')?.prepend(extra);
  };
  if (mode === 'graph') return survey();

  const deck = makeDeck(mode);
  // 1) 기준 정하기
  const crits = mode === 'shape' ? [CRIT.color, CRIT.shape] : [CRIT.kind];
  const bad = BAD_CRIT[mode];
  const preview = el('div', { class: 'deck mini' }, deck.map((c) => el('span', { class: 'card' }, c.view())));
  let missed = false;
  const opts = shuffle([...crits.map((c) => ({ c })), { bad }]);
  root.append(head('어떤 기준으로 나눌까요?', '카드를 나누려고 해요. 어떤 기준으로 나눌까요? 누가 나누어도 똑같이 나눌 수 있는 기준을 골라요.'), preview,
    el('div', { class: 'k-choices crit' }, opts.map((o) => {
      const b = el('button', { class: 'k-choice', type: 'button' }, o.c ? o.c.label : o.bad.label);
      b.addEventListener('click', () => {
        if (o.bad) { missed = true; b.classList.add('bad'); oops(b); say(o.bad.why); hintP.textContent = '💡 ' + o.bad.why; return; }
        total++; if (!missed) right++;
        b.classList.add('good'); sfx.good();
        say(`좋아요. ${josa(o.c.name, '으로/로')} 나누어 봐요.`);
        setTimeout(() => sortStep(o.c), 900);
      });
      return b;
    })));
  const hintP = el('p', { class: 'q-hint' });
  root.append(hintP);

  // 2) 나누기
  function sortStep(crit) {
    root.replaceChildren();
    const tray = el('div', { class: 'deck' }, deck.map((c) => el('button', { class: 'card dd-item', type: 'button', 'aria-label': c.name }, c.view())));
    const boxes = crit.groups.map((g) => el('button', { class: 'group dd-target', type: 'button', 'aria-label': g.name },
      el('div', { class: 'g-head' }, g.view(), el('b', {}, g.name)), el('div', { class: 'g-in' })));
    const hint = el('p', { class: 'q-hint', 'aria-live': 'polite' });
    const missedCards = new Set();
    let placed = 0;
    root.append(head(`${josa(crit.name, '을/를')} 기준으로 나누어요`, `카드를 누르고, ${josa(crit.name, '이/가')} 같은 칸을 눌러요.`),
      tray, el('div', { class: 'groups' }, boxes), hint);
    const cardEls = [...tray.children];
    tapDrop({
      items: cardEls, targets: boxes,
      onDrop(it, box) {
        const c = deck[cardEls.indexOf(it)];
        const g = crit.groups[boxes.indexOf(box)];
        if (c[crit.key] === g.k) {
          placed++;
          if (!missedCards.has(c)) right++;
          total++;
          it.disabled = true; it.classList.add('gone');
          box.querySelector('.g-in').append(el('span', { class: 'card small k-pop' }, c.view()));
          sfx.pop(); hint.textContent = '';
          if (placed === deck.length) setTimeout(() => countStep(crit, 0), 800);
        } else {
          missedCards.add(c);
          oops(box);
          const realG = crit.groups.find((x) => x.k === c[crit.key]);
          const h = crit.key === 'kind' ? `이것은 ${realG.name}이에요.` : `이 카드의 ${crit.name}은 ${realG.name}이에요.`;
          hint.textContent = '💡 ' + h; say(h);
        }
      },
    });
  }

  // 3) 세기
  function countStep(crit, gi) {
    const counts = crit.groups.map((g) => deck.filter((c) => c[crit.key] === g.k).length);
    if (gi >= crit.groups.length) return summary(crit, counts);
    root.replaceChildren();
    const g = crit.groups[gi];
    const box = el('div', { class: 'group show' }, el('div', { class: 'g-head' }, g.view(), el('b', {}, g.name)),
      el('div', { class: 'g-in' }, deck.filter((c) => c[crit.key] === g.k).map((c) => el('button', { class: 'card small tick', type: 'button', onclick: (e) => { e.currentTarget.classList.toggle('ticked'); sfx.tap(); } }, c.view()))));
    let miss = false;
    const ans = counts[gi];
    const hint = el('p', { class: 'q-hint' });
    root.append(head(`${g.name} 칸에는 몇 개 있나요?`, `${g.name} 칸에는 몇 개 있나요? 카드를 하나씩 누르면서 세어 봐요.`), box,
      el('div', { class: 'k-choices nums' }, numChoices(ans).map((v) => {
        const b = el('button', { class: 'k-choice', type: 'button' }, `${v}개`);
        b.addEventListener('click', () => {
          if (v === ans) { total++; if (!miss) right++; b.classList.add('good'); cheer(b, { msg: `${ans}개!`, sayText: `${g.name} ${ans}개` }); setTimeout(() => countStep(crit, gi + 1), 1400); }
          else { miss = true; b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 500); oops(b); hint.textContent = '💡 카드를 하나씩 눌러서 표시하며 세어 봐요.'; say('카드를 하나씩 눌러서 표시하며 세어 봐요.'); }
        });
        return b;
      })), hint);
  }

  function summary(crit, counts) {
    root.replaceChildren();
    const line = crit.groups.map((g, i) => `${g.name} ${counts[i]}개`).join(', ');
    say(`${josa(crit.name, '으로/로')} 나누어 세었더니 ${line}예요.`);
    root.append(head('나누어 세어 보았어요', `${josa(crit.name, '으로/로')} 나누어 세었더니 ${line}예요.`, { auto: false }),
      el('div', { class: 'sum-row' }, crit.groups.map((g, i) => el('div', { class: 'sum' }, g.view(), el('b', {}, g.name), el('span', { class: 'n' }, `${counts[i]}개`)))),
      el('div', { class: 'k-row center' },
        el('button', { class: 'k-btn star', type: 'button', onclick: () => finish(el('button', { class: 'k-btn', type: 'button', onclick: () => graphStep(crit.name, crit.groups, counts, '개', () => finish()) }, '📊 표와 ○ 그래프 (2학년)')) }, '다 했어요 ➜'),
        el('button', { class: 'k-btn', type: 'button', onclick: () => graphStep(crit.name, crit.groups, counts, '개', () => finish()) }, el('span', { class: 'g2' }, '2학년'), '📊 표와 ○ 그래프로')));
  }

  // 2학년: 좋아하는 과일 조사 → 세기 → 표 → ○ 그래프 → 물음
  function survey() {
    const counts = shuffle([5, 3, 4, 2]);
    const stickers = shuffle(SURVEY.flatMap(([e, n], i) => Array.from({ length: counts[i] }, () => ({ e, n }))));
    const groups = SURVEY.map(([e, n]) => ({ k: e, name: n, view: () => el('span', {}, e) }));
    const board = el('div', { class: 'deck survey' }, stickers.map((s) => el('button', { class: 'card tick', type: 'button', 'aria-label': s.n, onclick: (ev) => { ev.currentTarget.classList.toggle('ticked'); sfx.tap(); } }, el('span', { class: 'card-emo' }, s.e))));
    let gi = 0;
    const qArea = el('div', {});
    const ask = () => {
      if (gi >= groups.length) return graphStep('좋아하는 과일', groups, counts, '명', () => finish());
      const g = groups[gi], ans = counts[gi];
      let miss = false;
      board.querySelectorAll('.ticked').forEach((b) => b.classList.remove('ticked'));
      const hint = el('p', { class: 'q-hint' });
      qArea.replaceChildren(head(`${g.view().textContent} ${josa(g.name, '을/를')} 좋아하는 친구는 몇 명인가요?`, `${josa(g.name, '을/를')} 좋아하는 친구는 몇 명인가요? 붙임 딱지를 누르면서 세어 봐요.`),
        el('div', { class: 'k-choices nums' }, numChoices(ans).map((v) => {
          const b = el('button', { class: 'k-choice', type: 'button' }, `${v}명`);
          b.addEventListener('click', () => {
            if (v === ans) { total++; if (!miss) right++; b.classList.add('good'); cheer(b, { msg: `${ans}명!`, sayText: `${g.name} ${ans}명` }); gi++; setTimeout(ask, 1400); }
            else { miss = true; b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 500); oops(b); hint.textContent = `💡 ${g.view().textContent} 딱지를 하나씩 눌러 표시하며 세어 봐요.`; say(`${g.name} 딱지를 하나씩 눌러 표시하며 세어 봐요.`); }
          });
          return b;
        })), hint);
    };
    root.append(el('p', { class: 'k-sub center' }, '우리 반 친구들이 좋아하는 과일을 붙임 딱지로 붙였어요.'), board, qArea);
    ask();
  }

  // 표와 ○ 그래프 + 물음
  function graphStep(critName, groups, counts, unit, done) {
    root.replaceChildren();
    const sum = counts.reduce((a, b) => a + b, 0);
    const max = Math.max(...counts);
    const table = el('table', { class: 'tbl' },
      el('caption', {}, `${critName}별 수`),
      el('tr', {}, el('th', {}, critName), groups.map((g) => el('th', {}, g.view(), el('br'), g.name)), el('th', {}, '합계')),
      el('tr', {}, el('th', {}, `수(${unit})`), counts.map((c) => el('td', {}, String(c))), el('td', {}, String(sum))));
    const rows = Math.max(max, 5);
    const graph = el('div', { class: 'graph', style: { gridTemplateColumns: `auto repeat(${groups.length}, 1fr)` } });
    for (let r = rows; r >= 1; r--) {
      graph.append(el('span', { class: 'ax' }, String(r)));
      groups.forEach((g, i) => graph.append(el('span', { class: 'gc', 'data-on': counts[i] >= r ? '1' : '', style: { '--d': `${(counts[i] >= r ? r : 0) * 0.12 + i * 0.05}s` } }, counts[i] >= r ? '○' : '')));
    }
    graph.append(el('span', { class: 'ax corner' }, el('small', {}, `(${unit})`), el('small', {}, critName)));
    groups.forEach((g) => graph.append(el('span', { class: 'gx' }, g.view(), el('small', {}, g.name))));
    const qArea = el('div', {});
    root.append(head('표와 ○ 그래프로 나타냈어요', `표와 동그라미 그래프로 나타냈어요. 그래프는 한 칸에 동그라미를 하나씩, 아래에서 위로 그려요.`), el('div', { class: 'tg' }, table, graph), qArea);
    const most = counts.indexOf(max), least = counts.indexOf(Math.min(...counts));
    const [a, b] = [most, least];
    const qs = [
      { t: `가장 많은 ${critName === '좋아하는 과일' ? '과일' : '것'}은 무엇인가요?`, items: groups.map((g, i) => i), label: (i) => el('span', {}, groups[i].view(), ' ', groups[i].name), ok: (i) => i === most, why: `${groups[most].name}의 ○가 가장 높이 올라갔어요.` },
      { t: `가장 적은 ${critName === '좋아하는 과일' ? '과일' : '것'}은 무엇인가요?`, items: groups.map((g, i) => i), label: (i) => el('span', {}, groups[i].view(), ' ', groups[i].name), ok: (i) => i === least, why: `${groups[least].name}의 ○가 가장 낮아요.` },
      { t: `${groups[a].name}는 ${groups[b].name}보다 몇 ${unit} 더 많나요?`, items: numChoices(counts[a] - counts[b]), label: (v) => `${v}${unit}`, ok: (v) => v === counts[a] - counts[b], why: `${counts[a]}에서 ${counts[b]}을 빼면 ${counts[a] - counts[b]}이에요.` },
    ];
    qs[2].t = unit === '명' ? `${josa(groups[a].name, '을/를')} 좋아하는 친구는 ${josa(groups[b].name, '을/를')} 좋아하는 친구보다 몇 명 더 많나요?` : `${josa(groups[a].name, '은/는')} ${groups[b].name}보다 몇 ${unit} 더 많나요?`;
    qs[2].why = `○를 비교하면 ${counts[a] - counts[b]}${unit} 더 많아요.`;
    let qi = 0;
    const ask = async () => {
      if (qi >= qs.length) { await sleep(300); return done(); }
      const q = qs[qi];
      let miss = false;
      const hint = el('p', { class: 'q-hint' });
      qArea.replaceChildren(head(q.t, q.t.replace(/○/g, '동그라미')), el('div', { class: 'k-choices g-q' }, q.items.map((it) => {
        const b2 = el('button', { class: 'k-choice', type: 'button' }, q.label(it));
        b2.addEventListener('click', () => {
          if (q.ok(it)) { total++; if (!miss) right++; b2.classList.add('good'); cheer(b2, { msg: '딩동댕!', sayText: q.why.replace(/○/g, '동그라미') }); qi++; setTimeout(ask, 2600); }
          else { miss = true; b2.classList.add('bad'); setTimeout(() => b2.classList.remove('bad'), 500); oops(b2); hint.textContent = '💡 그래프에서 ○의 높이를 비교해 봐요.'; say('그래프에서 동그라미의 높이를 비교해 봐요.'); }
        });
        return b2;
      })), hint);
    };
    setTimeout(ask, 400);
  }
}
