// 모양·규칙 놀이터 공용 도우미 — 문제 진행, 고르기 단추, 누르고 놓기(끌기도 됨), 저장
import { el, speak, cheer, oops, resultView, dots, store, sfx } from '../kit/kit.js';

export const S = store('shapes');

/** 활동 기록: 별 1~3 (가장 좋은 것만 남겨요) */
export function markDone(id, n = 3) {
  const d = S.get('done', {});
  d[id] = Math.max(d[id] || 0, n);
  S.set('done', d);
}
export const doneOf = (id) => S.get('done', {})[id] || 0;

/** 소리로 읽을 때 □△○ 기호를 말로 바꿔요 */
export function sayify(t) {
  return String(t)
    .replace(/□/g, '네모').replace(/△/g, '세모').replace(/○/g, '동그라미')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '')
    .replace(/\s+/g, ' ').trim();
}
export const say = (t, o) => speak(sayify(t), o);

/** 소리 단추 */
export function sayBtn(text, cls = 'k-icon') {
  return el('button', { class: cls, type: 'button', 'aria-label': '소리로 듣기', onclick: (e) => { e.stopPropagation(); sfx.tap(); say(typeof text === 'function' ? text() : text); } }, '🔊');
}

/** 문제 머리: 글 + 🔊, 열리면 한 번 읽어 줘요 */
export function head(text, sayText, { auto = true } = {}) {
  const t = sayText || text;
  if (auto) setTimeout(() => say(t), 120);
  return el('div', { class: 'q-head' }, sayBtn(t), el('h2', { class: 'q-text' }, text));
}

/** svg 문자열 → 요소 */
export const svgEl = (str, cls = 'svgw') => el('span', { class: cls, html: str, 'aria-hidden': 'true' });

/**
 * 문제 여러 개 진행하기.
 * questions: [{ text, say, render(area, api) }]
 *   api.right(target, msg?)  맞혔어요 → 칭찬하고 다음 문제
 *   api.wrong(target, hint?) 틀렸어요 → 부드럽게, 힌트 읽어 주기 (다시 할 수 있어요)
 */
export function runQuiz(root, { id, questions, again, next, home, onEnd }) {
  let i = 0, right = 0;
  const show = () => {
    root.replaceChildren();
    if (i >= questions.length) {
      const total = questions.length, ratio = right / total;
      const n = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : 1;
      if (id) markDone(id, n);
      onEnd?.(right, total);
      root.append(resultView({ right, total, again, next, home }));
      return;
    }
    const q = questions[i];
    let missed = false, locked = false;
    const hint = el('p', { class: 'q-hint', 'aria-live': 'polite' });
    const area = el('div', { class: 'q-area' });
    root.append(el('div', { class: 'q-wrap k-pop' }, dots(questions.length, i, i), head(q.text, q.say), area, hint));
    q.render(area, {
      right(target, msg) {
        if (locked) return; locked = true;
        if (!missed) right++;
        cheer(target, msg ? { msg: msg.short || '딩동댕!', sayText: sayify(msg.say || msg.short) } : {});
        if (msg?.show) hint.textContent = msg.show;
        setTimeout(() => { i++; show(); }, msg?.say ? 2600 : 1500);
      },
      wrong(target, h) {
        if (locked) return;
        missed = true;
        oops(target);
        if (h) { hint.textContent = '💡 ' + h; setTimeout(() => say(h), 350); }
      },
      get missed() { return missed; },
    });
  };
  show();
  return { restart() { i = 0; right = 0; show(); } };
}

/** 고르기 단추 묶음 */
export function choiceRow(items, { label, correct, onPick, cls = '' }) {
  const box = el('div', { class: 'k-choices ' + cls });
  for (const it of items) {
    const b = el('button', { class: 'k-choice', type: 'button' }, label(it));
    b.addEventListener('click', () => onPick(it, b, correct(it)));
    box.append(b);
  }
  return box;
}

/** 고르기 문제 하나 만들기(가장 흔한 꼴) */
export function pickQ({ text, say: sayText, show, items, label, isRight, hint, cls, msg }) {
  return {
    text, say: sayText,
    render(area, api) {
      if (show) area.append(typeof show === 'function' ? show() : show);
      area.append(choiceRow(items, {
        label, correct: isRight, cls,
        onPick: (it, b, ok) => {
          if (ok) { b.classList.add('good'); api.right(b, typeof msg === 'function' ? msg(it) : msg); }
          else { b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 500); api.wrong(b, typeof hint === 'function' ? hint(it) : hint); }
        },
      }));
    },
  };
}

/**
 * 누르고 놓기: 물건을 누른 다음 바구니를 눌러요. 끌어다 놓아도 돼요.
 * items: 요소들(.dd-item), targets: 요소들(.dd-target), onDrop(itemEl, targetEl)
 */
export function tapDrop({ items, targets, onDrop, onSelect }) {
  let sel = null;
  const select = (it) => {
    if (sel) sel.classList.remove('sel');
    sel = it === sel ? null : it;
    if (sel) { sel.classList.add('sel'); sfx.tap(); }
    targets.forEach((t) => t.classList.toggle('ready', !!sel));
    onSelect?.(sel);
  };
  const drop = (t) => {
    if (!sel) { t.classList.remove('k-shake'); void t.offsetWidth; t.classList.add('k-shake'); return; }
    const it = sel; select(it); // 고른 것 풀기
    targets.forEach((x) => x.classList.remove('ready'));
    onDrop(it, t);
  };
  targets.forEach((t) => t.addEventListener('click', () => drop(t)));
  items.forEach((it) => {
    let start = null, ghost = null, moved = false;
    it.addEventListener('pointerdown', (e) => {
      if (it.disabled) return;
      start = [e.clientX, e.clientY]; moved = false;
      try { it.setPointerCapture(e.pointerId); } catch {}
    });
    it.addEventListener('pointermove', (e) => {
      if (!start) return;
      if (!moved && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 12) {
        moved = true;
        if (sel !== it) select(it);
        ghost = it.cloneNode(true);
        ghost.className = 'dd-ghost';
        document.body.append(ghost);
      }
      if (ghost) { ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px'; }
    });
    const end = (e) => {
      if (!start) return;
      start = null;
      if (moved) {
        ghost?.remove(); ghost = null;
        const under = document.elementFromPoint(e.clientX, e.clientY)?.closest('.dd-target');
        if (under && targets.includes(under)) drop(under);
        it.dataset.dragged = '1';
        setTimeout(() => delete it.dataset.dragged, 50);
      }
    };
    it.addEventListener('pointerup', end);
    it.addEventListener('pointercancel', (e) => { ghost?.remove(); ghost = null; start = null; });
    it.addEventListener('click', () => { if (!it.dataset.dragged && !it.disabled) select(it); });
  });
  return { get selected() { return sel; }, clear() { if (sel) select(sel); } };
}

/** 가·나·다 이름 */
export const NAMES = ['가', '나', '다', '라', '마'];

/** 화면에 맞는 크기 */
export const fit = (max, padW = 48, padH = 330) => Math.max(220, Math.min(max, innerWidth - padW, innerHeight - padH));
