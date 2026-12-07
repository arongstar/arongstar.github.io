// 🔢 수 놀이터 — 학년 고르기 → 단계 고르기 → 배우기·문제 풀기
import { topbar, router, el, store, footer, resultView, speak, sfx, burst, stars } from '../kit/kit.js';
import { G1, G1_SECTIONS } from './g1.js';
import { G2, G2_SECTIONS } from './g2.js';
import { G4, G4_SECTIONS } from './g4.js';

const st = store('numbers');
const main = document.getElementById('main');

const GRADES = [
  { g: '1', e: '🍎', t: '1학년', s: '0부터 100까지 세고, 읽고, 써요', stages: G1, sections: G1_SECTIONS, color: 'var(--peach)' },
  { g: '2', e: '🧱', t: '2학년', s: '세 자리 수, 네 자리 수', stages: G2, sections: G2_SECTIONS, color: 'var(--sky)' },
  { g: '4', e: '🚀', t: '4학년 큰 수', s: '만, 억, 조', stages: G4, sections: G4_SECTIONS, color: 'var(--lilac)' },
];
const ALL = Object.fromEntries(GRADES.flatMap((G) => G.stages.map((s) => [s.id, { ...s, grade: G }])));
const doneMap = () => st.get('done', {});
function markDone(id, n) { const d = doneMap(); d[id] = Math.max(d[id] || 0, n); st.set('done', d); }

const HELP = '수 놀이터예요. 학년을 고르고, 해 보고 싶은 단계를 눌러요. 🔊 단추를 누르면 다시 읽어 줘요.';

/* ── 처음: 학년 고르기 ───────────────────────────── */
function home() {
  topbar({ title: '수 놀이터', emoji: '🔢', home: '../', help: HELP });
  const d = doneMap();
  main.replaceChildren(
    el('div', { class: 'nb-hero' },
      el('div', { class: 'nb-hero-num', 'aria-hidden': 'true' }, '1 2 3'),
      el('h2', { class: 'k-h' }, '몇 학년이에요?'),
      el('p', { class: 'k-sub' }, '학년을 골라요. 어느 학년이든 들어가 볼 수 있어요.')),
    el('div', { class: 'nb-grades' }, GRADES.map((G) => {
      const n = G.stages.filter((s) => d[s.id]).length;
      return el('a', { class: 'k-tile nb-grade', href: `#g/${G.g}`, style: { background: G.color }, onclick: () => sfx.tap() },
        el('span', { class: 'e', 'aria-hidden': 'true' }, G.e),
        el('b', {}, G.t),
        el('small', {}, G.s),
        el('span', { class: 'k-badge' + (n === G.stages.length ? ' done' : '') }, `⭐ ${n} / ${G.stages.length}`));
    })),
  );
  speak('수 놀이터에 온 걸 환영해요! 몇 학년인지 골라요.');
}

/* ── 학년: 단계 고르기 ───────────────────────────── */
function grade(g) {
  const G = GRADES.find((x) => x.g === g) || GRADES[0];
  st.set('grade', G.g);
  topbar({ title: `수 놀이터 · ${G.t}`, emoji: '🔢', home: '../', back: () => (location.hash = ''), help: HELP });
  const d = doneMap();
  const wrap = el('div', {}, el('h2', { class: 'k-h' }, `${G.e} ${G.t}`), el('p', { class: 'k-sub' }, '해 보고 싶은 단계를 눌러요. 끝낸 단계에는 별(⭐)이 붙어요.'));
  for (const sec of G.sections) {
    wrap.append(el('h3', { class: 'nb-sec' }, el('span', { 'aria-hidden': 'true' }, sec.e), ' ', sec.t));
    wrap.append(el('div', { class: 'k-tiles nb-tiles' }, G.stages.filter((s) => s.sec === sec.id).map((s) =>
      el('a', { class: 'k-tile', href: `#s/${s.id}`, onclick: () => sfx.tap() },
        d[s.id] ? el('span', { class: 'k-badge done' }, '⭐'.repeat(d[s.id])) : null,
        el('span', { class: 'e', 'aria-hidden': 'true' }, s.e),
        el('b', {}, s.t),
        el('small', {}, s.s)))));
  }
  main.replaceChildren(wrap);
  speak(`${G.g}학년이에요. 해 보고 싶은 단계를 골라요.`);
}

/* ── 단계 ───────────────────────────── */
function stage(id) {
  const S = ALL[id];
  if (!S) { location.hash = ''; return; }
  const G = S.grade;
  const list = G.stages;
  const idx = list.findIndex((s) => s.id === id);
  const next = list[idx + 1];
  const back = () => (location.hash = `g/${G.g}`);
  topbar({ title: S.t, emoji: S.e, home: '../', back, help: S.help || HELP });
  const ctx = {
    main,
    /** 문제 단계 끝 */
    end({ right, total }) {
      const ratio = total ? right / total : 1;
      markDone(id, ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : 1);
      main.replaceChildren(resultView({ right, total, again: () => stage(id), next: next ? () => (location.hash = `s/${next.id}`) : null, home: back }));
    },
    /** 배우는 단계 끝 */
    learned(msg = '다 배웠어요!') {
      markDone(id, 3);
      stars.add(1);
      sfx.win();
      const card = el('div', { class: 'k-card k-result k-pop' },
        el('div', { class: 'big' }, '🎉'),
        el('p', { class: 'k-h' }, msg),
        el('div', { class: 'k-row center' },
          el('button', { class: 'k-btn', onclick: () => stage(id) }, '🔁 다시 보기'),
          next ? el('button', { class: 'k-btn star', onclick: () => (location.hash = `s/${next.id}`) }, `다음 단계 ➜`) : null,
          el('button', { class: 'k-btn ghost', onclick: back }, '📋 단계 고르기')));
      main.replaceChildren(card);
      setTimeout(() => burst(card, 16), 100);
      speak(msg + ' 별을 하나 받았어요.');
    },
  };
  S.run(ctx);
}

footer(`
<p><b>성취기준</b><br>
[2수01-01] 수의 필요성을 인식하면서 0과 100까지의 수 개념을 이해하고, 수를 세고 읽고 쓸 수 있다.<br>
[2수01-02] 일, 십, 백, 천의 자릿값과 위치적 기수법을 이해하고, 네 자리 이하의 수를 읽고 쓸 수 있다.<br>
[2수01-03] 네 자리 이하의 수의 범위에서 수의 계열을 이해하고, 수의 크기를 비교할 수 있다.<br>
[4수01-01] 큰 수의 필요성을 인식하면서 10000 이상의 큰 수에 대한 자릿값과 위치적 기수법을 이해하고, 수를 읽고 쓸 수 있다.<br>
[4수01-02] 다섯 자리 이상의 수의 범위에서 수의 계열을 이해하고, 수의 크기를 비교하며 그 방법을 설명할 수 있다.</p>
<p><b>이렇게 써요</b></p>
<ul>
<li><b>전자칠판으로 함께</b>: ⛶ 전체 화면으로 띄우고, 학생 한 명씩 나와 물건을 눌러 세거나 답을 골라요. 모두 함께 「하나, 둘, 셋」 소리 내어 세면 좋아요.</li>
<li><b>태블릿으로 혼자</b>: 1학년은 「1~5 알기」부터 차례로 해요. 모든 안내를 소리로 읽어 주니 글을 몰라도 할 수 있어요. 숫자 쓰기는 손가락으로 빨간 점에서 시작해 노란 길을 따라가요.</li>
<li>1학년 읽기는 두 가지예요: 한자어(일·이·삼)와 고유어(하나·둘·셋). 10은 「십·열」, 20은 「이십·스물」처럼 둘 다 익혀요.</li>
<li>큰 수 읽기는 한글 맞춤법 제44항에 따라 만 단위로 띄어 써요(예: 일억 이천삼백만). 직접 써서 답할 때는 띄어쓰기가 달라도, 10000을 「만」이나 「일만」으로 써도 맞게 쳐요.</li>
<li>시간 제한·순위가 없어요. 틀리면 힌트를 보고 다시 골라요. 끝낸 단계의 ⭐는 이 기기에만 저장돼요.</li>
</ul>`);

router({ '': home, g: grade, s: stage });
