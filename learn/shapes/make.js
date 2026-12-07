// 5. 규칙 만들기 — 도장을 늘어놓으면 되풀이되는 묶음을 찾아 읽어 줘요
import { el, cheer, sfx, toast } from '../kit/kit.js';
import { head, svgEl, markDone, say, S } from './lib.js';
import { analyze } from './detect.js';
import { flatSvg } from './svg.js';
import { playSeq } from './sounds.js';

const em = (id, name) => ({ id, name, view: () => el('span', { class: 'mk-emo' }, id) });
const SETS = [
  { id: 'fruit', label: '🍎 과일', items: [em('🍎', '사과'), em('🍌', '바나나'), em('🍇', '포도'), em('🍓', '딸기')] },
  { id: 'shape', label: '🔷 모양', items: [['sq', '네모', 'blue'], ['tri', '세모', 'orange'], ['cir', '동그라미', 'green']].map(([k, n, c]) => ({ id: k, name: n, view: () => svgEl(flatSvg(k, c, 48), 'mk-svg') })) },
  { id: 'color', label: '🎨 색깔', items: [em('🔴', '빨강'), em('🟡', '노랑'), em('🔵', '파랑'), em('🟢', '초록')] },
  { id: 'action', label: '👏 동작', items: [em('👏', '짝'), em('🦶', '쿵'), em('🙌', '만세')] },
  { id: 'animal', label: '🐶 동물', items: [em('🐶', '강아지'), em('🐱', '고양이'), em('🐰', '토끼'), em('🐥', '병아리')] },
];
const MAX = 12;

export function makeRun(root) {
  let set = SETS[0], seq = [], made = S.get('made', 0);
  const row = el('div', { class: 'mk-row', 'aria-live': 'polite' });
  const result = el('div', { class: 'mk-result', 'aria-live': 'polite' });
  const palette = el('div', { class: 'mk-palette' });
  const setTabs = el('div', { class: 'mk-sets' });
  const madeBadge = el('span', { class: 'k-badge' });
  const find = (id) => set.items.find((x) => x.id === id);

  function drawTabs() {
    setTabs.replaceChildren(...SETS.map((s) => el('button', { class: 'tool tab' + (s === set ? ' on' : ''), type: 'button', onclick: () => { if (s === set) return; set = s; seq = []; sfx.tap(); drawTabs(); drawPalette(); update(); } }, s.label)));
  }
  function drawPalette() {
    palette.replaceChildren(...set.items.map((it) => el('button', { class: 'mk-stamp', type: 'button', 'aria-label': it.name, onclick: () => {
      if (seq.length >= MAX) { toast('12개까지 놓을 수 있어요'); return; }
      seq.push(it.id); if (set.id === 'action') playSeq([it.id]); else sfx.pop(); update(true);
    } }, it.view())));
  }
  function update(added) {
    const a = analyze(seq);
    const p = a.kind === 'pattern' ? a.unit.length : 0;
    row.replaceChildren(...Array.from({ length: Math.max(seq.length + 1, 6) }, (_, i) => {
      const id = seq[i];
      const cls = ['mk-cell'];
      if (id && p) cls.push(Math.floor(i / p) % 2 ? 'grp-b' : 'grp-a');
      if (a.kind === 'broken' && i === a.at) cls.push('wrong');
      if (!id) cls.push('empty');
      return el('span', { class: cls.join(' ') }, id ? find(id).view() : i === seq.length && a.kind === 'pattern' ? el('span', { class: 'ghost' }, find(a.next).view()) : '');
    }));
    const names = (ids) => ids.map((x) => find(x).name).join(', ');
    let txt = '', sayTxt = '', ok = false;
    if (!seq.length) { txt = '아래 도장을 눌러서 늘어놓아요.'; }
    else if (a.kind === 'short') { txt = '더 늘어놓아요. 같은 묶음이 두 번 나오면 규칙이 돼요.'; }
    else if (a.kind === 'same') { txt = '한 가지만 있어요. 다른 것도 섞어서 규칙을 만들어 봐요.'; sayTxt = txt; }
    else if (a.kind === 'none') { txt = '아직 되풀이되는 묶음이 없어요. 같은 묶음을 한 번 더 놓아 볼까요?'; sayTxt = txt; }
    else if (a.kind === 'broken') { txt = `${a.at + 1}번째가 앞의 규칙과 달라요. 앞의 규칙대로라면 ${find(a.expect).id} 차례예요.`; sayTxt = `${a.at + 1}번째가 앞의 규칙과 달라요. 앞의 규칙대로라면 ${find(a.expect).name} 차례예요. 새 규칙을 만들고 있다면 계속 놓아 봐요.`; }
    else { ok = true; txt = ''; sayTxt = `${names(a.unit)}, 묶음이 되풀이돼요! 다음에는 ${find(a.next).name} 차례예요.`; }
    result.replaceChildren(ok
      ? el('div', { class: 'mk-ok k-pop' }, el('span', { class: 'unit' }, a.unit.map((x) => find(x).view())), el('b', {}, ' 묶음이 되풀이돼요!'), el('small', {}, ` 다음은 `, find(a.next).view(), ' 차례'))
      : a.kind === 'broken'
        ? el('p', { class: 'mk-msg' }, `${a.at + 1}번째가 앞의 규칙과 달라요. 앞의 규칙대로라면 `, el('span', { class: 'inline' }, find(a.expect).view()), ' 차례예요.')
        : el('p', { class: 'mk-msg' }, txt));
    doneBtn.disabled = !ok;
    if (added && sayTxt && (ok || seq.length >= 4)) say(sayTxt);
    return a;
  }
  const doneBtn = el('button', { class: 'k-btn star', type: 'button', onclick: () => {
    const a = analyze(seq);
    if (a.kind !== 'pattern') return;
    made = S.set('made', made + 1);
    madeBadge.textContent = `내가 만든 규칙 ${made}개`;
    markDone('make-free', 3);
    const names = a.unit.map((x) => find(x).name).join(', ');
    cheer(row, { msg: '규칙 완성!', sayText: `${names}, 묶음이 되풀이되는 규칙을 만들었어요!` });
  } }, '✅ 규칙 완성!');
  const readBtn = el('button', { class: 'k-btn small', type: 'button', onclick: () => { if (!seq.length) return; if (set.id === 'action') playSeq(seq); else say(seq.map((x) => find(x).name).join(', '), { rate: 0.75 }); } }, '🔊 읽어 주기');
  madeBadge.textContent = `내가 만든 규칙 ${made}개`;
  drawTabs(); drawPalette();
  root.append(
    head('나만의 규칙을 만들어요', '도장을 눌러서 늘어놓아요. 같은 묶음이 되풀이되게 놓으면 규칙이 돼요. 무엇이 되풀이되는지 알려 줄게요.'),
    el('div', { class: 'k-row center' }, madeBadge),
    setTabs, row, result, palette,
    el('div', { class: 'k-row center' },
      readBtn,
      el('button', { class: 'k-btn small', type: 'button', onclick: () => { seq.pop(); sfx.tap(); update(); } }, '↩ 하나 빼기'),
      el('button', { class: 'k-btn small', type: 'button', onclick: () => { seq = []; sfx.tap(); update(); } }, '🧽 모두 지우기'),
      doneBtn));
  update();
}
