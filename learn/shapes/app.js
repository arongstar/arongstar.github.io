// 🔷 모양·규칙 놀이터 — 1·2학년 수학: 모양, 규칙, 비교하기, 분류하기
import { el, topbar, footer, router } from '../kit/kit.js';
import { doneOf, head, sayify } from './lib.js';
import * as solid from './solid.js';
import * as flat from './flat.js';
import * as draw from './draw.js';
import * as pattern from './pattern.js';
import * as make from './make.js';
import * as compare from './compare.js';
import * as sort from './sort.js';

const STAGES = [
  { id: 'solid', emoji: '📦', name: '여러 가지 모양', sub: '상자·둥근 기둥·공 모양', acts: [
    { id: 'solid-sort', emoji: '🧺', name: '모양 나누기', sub: '같은 모양끼리 바구니에', run: solid.sortRun },
    { id: 'solid-feel', emoji: '🤔', name: '어떤 모양일까?', sub: '굴러가요? 쌓을 수 있어요?', run: solid.feelRun },
  ] },
  { id: 'flat', emoji: '🔺', name: '□ △ ○ 모양', sub: '모양 찾기·꾸미기', acts: [
    { id: 'flat-find', emoji: '🔍', name: '모양 찾기', sub: '물건에서 □ △ ○ 찾기', run: flat.findRun },
    { id: 'flat-stamp', emoji: '🎨', name: '모양으로 꾸미기', sub: '□ △ ○ 도장으로 그림 만들기', run: flat.stampRun },
  ] },
  { id: 'draw', emoji: '✏️', name: '모양 그리기', sub: '따라 그리기·점 잇기', acts: [
    { id: 'draw-trace', emoji: '✍️', name: '따라 그리기', sub: '빨간 점에서 시작해요', run: draw.traceRun },
    { id: 'draw-dots', emoji: '🔵', name: '점 잇기', sub: '삼각형·사각형 만들기', grade: 2, run: draw.dotsRun },
  ] },
  { id: 'pattern', emoji: '🔁', name: '규칙 찾기', sub: '다음에 올 것은?', acts: [
    { id: 'pattern-next', emoji: '❓', name: '다음은 무엇?', sub: '색깔·모양·소리·수', run: pattern.nextRun },
    { id: 'pattern-chart', emoji: '🔢', name: '수 배열표', sub: '1부터 30까지 규칙', run: pattern.chartRun },
  ] },
  { id: 'make', emoji: '🧩', name: '규칙 만들기', sub: '나만의 규칙으로 늘어놓기', acts: [
    { id: 'make-free', emoji: '🍎', name: '규칙 만들기', sub: '도장을 늘어놓아요', run: make.makeRun },
  ] },
  { id: 'compare', emoji: '⚖️', name: '비교하기', sub: '길이·키·무게·넓이·들이', acts: [
    { id: 'cmp-len', emoji: '✏️', name: '길이', sub: '더 길다, 더 짧다', run: compare.lenRun },
    { id: 'cmp-hgt', emoji: '🏢', name: '높이와 키', sub: '더 높다, 키가 더 크다', run: compare.hgtRun },
    { id: 'cmp-wgt', emoji: '⚖️', name: '무게', sub: '더 무겁다, 더 가볍다', run: compare.wgtRun },
    { id: 'cmp-area', emoji: '🟩', name: '넓이', sub: '더 넓다, 더 좁다', run: compare.areaRun },
    { id: 'cmp-cap', emoji: '🥛', name: '들이', sub: '더 많다, 더 적다', run: compare.capRun },
  ] },
  { id: 'sort', emoji: '🗂️', name: '분류하기', sub: '기준 정해 나누고 세기', acts: [
    { id: 'sort-shape', emoji: '🔷', name: '모양 카드 나누기', sub: '색깔이나 모양으로', run: (r, n) => sort.sortRun(r, n, 'shape') },
    { id: 'sort-thing', emoji: '🍎', name: '물건 카드 나누기', sub: '종류에 따라', run: (r, n) => sort.sortRun(r, n, 'thing') },
    { id: 'sort-graph', emoji: '📊', name: '표와 ○ 그래프', sub: '세어서 표·그래프로', grade: 2, run: (r, n) => sort.sortRun(r, n, 'graph') },
  ] },
];
const ACTS = Object.fromEntries(STAGES.flatMap((s) => s.acts.map((a) => [a.id, { ...a, stage: s }])));

const main = document.getElementById('main');
const HELP = '모양·규칙 놀이터예요. 하고 싶은 놀이를 눌러요.';

function home() {
  topbar({ title: '모양·규칙 놀이터', emoji: '🔷', home: '../', help: HELP });
  document.title = '모양·규칙 놀이터 · 배움 놀이터 · 아롱별 교실';
  main.replaceChildren(
    el('section', { class: 'home-hero' }, head('하고 싶은 놀이를 골라요', HELP)),
    el('div', { class: 'k-tiles stage-tiles' }, STAGES.map((s, i) => {
      const n = s.acts.filter((a) => doneOf(a.id)).length;
      const all = n === s.acts.length;
      return el('a', { class: 'k-tile stage-tile', href: `#st/${s.id}` },
        el('span', { class: 'num' }, String(i + 1)),
        el('span', { class: 'e', 'aria-hidden': 'true' }, s.emoji),
        el('b', {}, s.name), el('small', {}, s.sub),
        n ? el('span', { class: 'k-badge' + (all ? ' done' : '') }, all ? '⭐ 다 했어요' : `⭐ ${n}/${s.acts.length}`) : null);
    })),
    el('p', { class: 'grade-note' }, '모두 1학년 내용이에요. ', el('span', { class: 'g2' }, '2학년'), ' 표시는 2학년 더 하기예요.'));
}

function stage(id) {
  const s = STAGES.find((x) => x.id === id);
  if (!s) return home();
  if (s.acts.length === 1) { location.replace(`#go/${s.acts[0].id}`); return; }
  topbar({ title: s.name, emoji: s.emoji, home: '../', back: () => (location.hash = ''), help: `${s.name}. 놀이를 골라요.` });
  main.replaceChildren(
    head(`${s.emoji} ${s.name} — 놀이를 골라요`, `${s.name}. 놀이를 골라요.`),
    el('div', { class: 'k-tiles act-tiles' }, s.acts.map((a) => {
      const d = doneOf(a.id);
      return el('a', { class: 'k-tile', href: `#go/${a.id}` },
        el('span', { class: 'e', 'aria-hidden': 'true' }, a.emoji),
        el('b', {}, a.name), el('small', {}, a.sub),
        a.grade === 2 ? el('span', { class: 'g2 tile-g2' }, '2학년') : null,
        d ? el('span', { class: 'k-badge done' }, '⭐'.repeat(d)) : null);
    })));
}

function act(id) {
  const a = ACTS[id];
  if (!a) return home();
  const s = a.stage;
  const back = () => (location.hash = s.acts.length > 1 ? `#st/${s.id}` : '');
  const narrow = innerWidth < 600;
  topbar({ title: a.name === s.name || narrow ? a.name : `${s.name} · ${a.name}`, emoji: a.emoji, home: '../', back, help: () => sayify(main.querySelector('.q-text')?.textContent || a.name) });
  document.title = `${a.name} · 모양·규칙 놀이터`;
  const idx = s.acts.indexOf(s.acts.find((x) => x.id === id));
  const nextAct = s.acts[idx + 1];
  const nav = {
    again: () => r.refresh(),
    next: nextAct ? () => (location.hash = `#go/${nextAct.id}`) : (() => { const si = STAGES.indexOf(s); const ns = STAGES[si + 1]; return ns ? () => (location.hash = `#st/${ns.id}`) : null; })(),
    home: back,
  };
  main.replaceChildren();
  const box = el('div', { class: 'act' });
  main.append(box);
  a.run(box, nav);
}

footer(`<p><b>관련 성취기준</b><br>
[2수03-01] 교실 및 생활 주변에서 직육면체, 원기둥, 구의 모양을 찾고, 그것들을 이용하여 여러 가지 모양을 만들 수 있다. (1학년: 상자·둥근 기둥·공 모양)<br>
[2수03-03] 삼각형, 사각형, 원의 모양을 찾고, 그것들을 이용하여 여러 가지 모양을 꾸밀 수 있다. (1학년: □·△·○ 모양)<br>
[2수03-04] 삼각형, 사각형, 원 등의 모양을 그릴 수 있다. · [2수03-06] 길이·들이·무게·넓이를 비교하여 말로 나타낼 수 있다.<br>
[2수02-01] 물체, 무늬, 수 등의 배열에서 규칙을 찾아 여러 가지 방법으로 나타낼 수 있다. · [2수02-02] 자신이 정한 규칙에 따라 물체, 무늬, 수 등을 배열할 수 있다.<br>
[2수04-01] 교실 및 생활 주변의 사물을 정해진 기준 또는 자신이 정한 기준으로 분류하여 개수를 세어 보고, 기준에 따른 결과를 말할 수 있다. · [2수04-02~03] 분류한 자료를 표와 ○ 그래프로 나타내고 해석할 수 있다. (2학년)</p>
<p><b>이렇게 써 보세요</b><br>
· <b>전자칠판으로 함께</b>: ⛶ 전체 화면을 누르고 한 문제씩 함께 풀어요. 「규칙 만들기」는 한 명씩 나와서 규칙을 만들고, 친구들이 다음에 올 것을 말해 보게 해요. 「모양으로 꾸미기」 그림은 📷 사진으로 저장해 모을 수 있어요.<br>
· <b>태블릿으로 혼자</b>: 안내를 소리로 읽어 주니 글을 몰라도 할 수 있어요. 물건을 누르고 바구니를 누르면 옮겨져요(끌어다 놓아도 돼요). 시간 제한과 점수 순위는 없어요.<br>
· 단계 타일의 ⭐는 이 기기에만 저장돼요. 이름이나 답을 어디에도 보내지 않아요.<br>
· 「2학년」 표시: 점 잇기(삼각형·사각형), 표와 ○ 그래프.</p>`);

const r = router({ '': home, st: stage, go: act });
