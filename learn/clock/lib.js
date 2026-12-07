// 시계 놀이터 — 말·글 도우미와 문제 화면 부품
import { el, speak, sayButton, sleep, shuffle, sfx } from '../kit/kit.js';
import { timeSay, timeText, sino, counter, josa } from '../kit/ko.js';
import { createClock, clockButtons, parts, T } from './clock.js';

export const h12 = (h) => ((h + 11) % 12) + 1;
/** '3시 30분', 초가 있으면 '3시 5분 20초' */
export const tt = (h, m = 0, s = null) => (s == null ? timeText(h, m) : `${h12(h)}시 ${m}분 ${s}초`);
/** '세 시 삼십 분', 초: '세 시 오 분 이십 초' */
export const ts = (h, m = 0, s = null) => timeSay(h, m) + (s ? ` ${sino(s)} 초` : '');
/** 걸린 시간 글: (90) → '1시간 30분', (40) → '40분' (분 단위) */
export function durText(min) {
  const H = Math.floor(min / 60), M = min % 60;
  return [H ? `${H}시간` : '', M || !H ? `${M}분` : ''].filter(Boolean).join(' ');
}
export function durSay(min) {
  const H = Math.floor(min / 60), M = min % 60;
  return [H ? `${counter(H)} 시간` : '', M || !H ? `${sino(M)} 분` : ''].filter(Boolean).join(' ');
}
/** 초 단위 길이: (3725) → '1시간 2분 5초' */
export function secText(sec) {
  const H = Math.floor(sec / 3600), M = Math.floor((sec % 3600) / 60), S = sec % 60;
  const a = [];
  if (H) a.push(`${H}시간`);
  if (M) a.push(`${M}분`);
  if (S || !a.length) a.push(`${S}초`);
  return a.join(' ');
}
export function secSay(sec) {
  const H = Math.floor(sec / 3600), M = Math.floor((sec % 3600) / 60), S = sec % 60;
  const a = [];
  if (H) a.push(`${counter(H)} 시간`);
  if (M) a.push(`${sino(M)} 분`);
  if (S || !a.length) a.push(`${sino(S)} 초`);
  return a.join(' ');
}
/** 한자어로 읽은 숫자 뒤 조사: 과/와, 을/를, 이/가 … (숫자는 josa가 처리) */
export const jo = (w, pair) => josa(String(w), pair);

/** 문제 글 + 🔊 단추. 화면이 열리면 한 번 읽어 줘요. */
export function promptEl(text, say, { auto = true } = {}) {
  const sayText = say || (typeof text === 'string' ? text : '');
  const h = el('h2', { class: 'k-h' });
  if (typeof text === 'string') h.textContent = text; else h.append(text);
  if (auto) setTimeout(() => speak(sayText), 300);
  return el('div', { class: 'c-prompt' }, h, sayButton(sayText));
}

/** 고르기 단추 묶음. options: [{ label, say?, right }] */
export function choiceGrid(ctx, options, { hint, onRight, rightSay, cls = '' } = {}) {
  const grid = el('div', { class: 'k-choices c-choices ' + cls });
  for (const o of options) {
    const b = el('button', { class: 'k-choice', type: 'button', onclick: () => {
      if (ctx.solved) return;
      if (o.right) {
        b.classList.add('good');
        grid.querySelectorAll('button').forEach((x) => (x.disabled = x !== b));
        ctx.ok(b, rightSay || o.say || o.label);
        onRight?.();
      } else {
        b.classList.add('bad');
        b.disabled = true;
        const hh = typeof hint === 'function' ? hint(o) : hint;
        ctx.bad(b, hh);
      }
    } }, o.label);
    grid.append(b);
  }
  return grid;
}
/** 정답 1개 + 다른 보기(중복·정답 같은 것 빼고) n개를 섞어요. */
export function opts(answer, others, n = 4, sayFn) {
  const seen = new Set([answer]);
  const out = [{ label: answer, right: true, say: sayFn?.(answer) }];
  for (const o of others) {
    if (out.length >= n) break;
    if (o == null || seen.has(o)) continue;
    seen.add(o);
    out.push({ label: o, right: false });
  }
  return shuffle(out);
}

/** 문제용 시계 + 도구 줄(분 숫자 띠, 숫자 시계) */
export function quizClock(o = {}) {
  const c = createClock({ t: o.t, ring: o.ring, seconds: o.seconds, drag: o.drag ?? false, snap: o.snap, secSnap: o.secSnap, digital: false, ampm: o.ampm, label: o.label, hideAria: o.hideAria });
  const tools = el('div', { class: 'c-tools' });
  if (o.ringToggle !== false) {
    const b = el('button', { class: 'k-btn small c-toggle', type: 'button', 'aria-pressed': String(!!o.ring), onclick: () => { sfx.tap(); c.setRing(!c.ring); b.setAttribute('aria-pressed', String(c.ring)); } }, '5·10·15 분 숫자');
    tools.append(b);
  }
  if (o.digitalToggle) {
    const b = el('button', { class: 'k-btn small c-toggle', type: 'button', 'aria-pressed': 'false', onclick: () => { sfx.tap(); c.setDigital(!c.digitalShown); b.setAttribute('aria-pressed', String(c.digitalShown)); } }, '🔢 숫자 시계');
    tools.append(b);
  }
  c.tools = tools;
  return c;
}

/**
 * 시계 맞추기 문제: 왼쪽 시계(끌기 + 단추), 오른쪽 문제 글과 '다 했어요'.
 * check(parts) → null(맞음) 또는 { msg, say?, mark?() }
 */
export function makeTask(ctx, { prompt, say, start, ring, seconds, minuteStep = 5, secondStep = 0, snap, check, rightSay, before, after }) {
  const { L, R } = ctx.layout('small');
  const c = quizClock({ t: start, ring, seconds, drag: true, snap: snap || minuteStep, secSnap: secondStep || 1, digitalToggle: true });
  const btns = clockButtons(c, { hour: true, minute: minuteStep, second: secondStep, after: () => { c.clearMarks(); } });
  c.onRelease(() => { c.clearMarks(); });
  L.append(c.el, btns, c.tools);
  if (before) R.append(before);
  R.append(promptEl(prompt, say));
  R.append(el('p', { class: 'c-explain' }, '바늘을 손가락으로 끌거나 ', el('b', {}, '−  +'), ' 단추를 눌러요.'));
  const done = el('button', { class: 'k-btn blue', type: 'button', onclick: () => {
    if (ctx.solved) return;
    const p = c.parts();
    const res = check(p, c);
    if (!res) {
      c.setDrag(false);
      ctx.ok(c.svg, rightSay || `${ts(p.h, p.m, seconds ? p.s : null)}. 잘 맞췄어요!`);
      done.hidden = true;
    } else {
      ctx.bad(c.el, res);
      res.mark?.(c);
    }
  } }, '✔ 다 했어요');
  R.append(done);
  if (after) R.append(after);
  return c;
}

/** 읽기 문제: 왼쪽 시계, 오른쪽 문제 글 + 보기 */
export function readTask(ctx, { t, ring, seconds, prompt, say, options, hint, ringToggle, rightSay, onRight, extra, before }) {
  const { L, R } = ctx.layout();
  const c = quizClock({ t, ring, seconds, ringToggle, hideAria: true });
  L.append(c.el, c.tools);
  if (before) R.append(before);
  R.append(promptEl(prompt, say));
  if (extra) R.append(extra);
  R.append(choiceGrid(ctx, options, { hint: typeof hint === 'function' ? (o) => hint(o, c) : hint, rightSay, onRight: () => onRight?.(c) }));
  return c;
}

/** 5씩 세기: 긴바늘까지 바깥 숫자를 하나씩 밝혀요 */
export async function countBy5(c, m, { say = true } = {}) {
  const k = Math.floor(m / 5);
  const wasRing = c.ring;
  c.setRing(true);
  const words = [];
  for (let i = 1; i <= k; i++) words.push(sino(i * 5));
  if (say) speak(words.join(', ') + (m % 5 ? '' : ' 분'), { rate: 0.95 });
  for (let i = 1; i <= k; i++) { c.markRing(i); sfx.pop(); await sleep(520); }
  if (m % 5) { c.markTicks(k * 5 + 1, m); }
  return wasRing;
}

export { T, parts, sino, counter, timeSay };
