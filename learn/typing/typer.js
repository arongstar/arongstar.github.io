// ⌨️ 타자 놀이터 — 한 판 치기(목표 글 보여 주기 · 내가 친 글 · 다음 글쇠 · 타수 · 정확도).
import { el, sfx } from '../kit/kit.js';
import { createIME, makeGuide, symbolOf } from './hangul.js';
import { howTo, symLabel } from './keyboard.js';

const GAP_CAP = 3000; // 3초 넘게 쉬면 그 시간은 빼고 재요

/** 시간 재기 + 바르게 친 글쇠·틀린 글쇠 세기 */
export function createMeter() {
  const m = { correct: 0, wrong: 0, miss: {}, hit: {}, active: 0, last: 0, started: false };
  return {
    tick() { const now = performance.now(); if (m.started) m.active += Math.min(now - m.last, GAP_CAP); m.started = true; m.last = now; },
    good(sym) { m.correct++; if (sym) m.hit[sym] = (m.hit[sym] || 0) + 1; },
    bad(sym) { m.wrong++; if (sym) m.miss[sym] = (m.miss[sym] || 0) + 1; },
    /** 지금까지 시간(쉬는 중이면 지금까지 흐른 시간도 3초까지 넣어요) */
    ms() { return m.started ? m.active + Math.min(performance.now() - m.last, GAP_CAP) : 0; },
    cpm() { const t = this.ms(); return t < 1500 ? 0 : Math.round(m.correct / (t / 60000)); },
    acc() { const n = m.correct + m.wrong; return n ? Math.round((m.correct / n) * 1000) / 10 : 100; },
    get data() { return m; },
    get started() { return m.started; },
  };
}
export const fmtTime = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/**
 * createTyper({ lines, strict, mode, kb, hands, onProgress, onDone })
 * - strict: 틀린 글쇠는 들어가지 않아요(자리 연습). 아니면 ⌫ 로 고쳐요.
 * - mode: 'line'(문장·글) | 'word'(낱말 하나씩, 크게)
 * - handle(code, shift, repeat) 로 글쇠를 넣어요. 쓴 글쇠면 true.
 */
export function createTyper({ lines, strict = false, mode = 'line', kb, hands, meter = createMeter(), onProgress, onLine, onDone }) {
  const ime = createIME();
  let li = 0, guide = makeGuide(lines[0]), swallow = false, finished = false;
  let lineErr = 0;

  const bar = el('div', { class: 'ty-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(lines.length) }, el('i'));
  const count = el('span', { class: 'ty-count' });
  const target = el('p', { class: 'ty-target', 'aria-label': '칠 글' });
  const typed = el('p', { class: 'ty-typed', 'aria-label': '내가 친 글', 'aria-live': 'off' });
  const hint = el('p', { class: 'ty-hint', 'aria-live': 'polite' });
  const next = el('div', { class: 'ty-next', 'aria-hidden': 'true' });
  const done = el('div', { class: 'ty-done', 'aria-hidden': 'true' });
  const box = el('section', { class: `ty-board k-card mode-${mode}` },
    el('div', { class: 'ty-head' }, count, bar), done, target, typed, hint, next);

  function render() {
    const G = [...guide.target];
    const D = [...ime.text()];
    const comp = ime.composing() ? 1 : 0;
    const fixed = D.length - comp;
    target.replaceChildren(...G.map((ch, i) => {
      let c = 'rest';
      if (i < fixed) c = D[i] === ch ? 'ok' : 'bad';
      else if (i === fixed) c = 'cur';
      return el('span', { class: c + (ch === ' ' ? ' sp' : '') }, ch === ' ' ? ' ' : ch);
    }));
    typed.replaceChildren(...D.map((ch, i) => {
      const isComp = comp && i === D.length - 1;
      const c = i >= G.length ? 'bad' : isComp ? (guide.at(ime.text()) >= 0 ? 'comp' : 'comp bad') : D[i] === G[i] ? 'ok' : 'bad';
      return el('span', { class: c + (ch === ' ' ? ' sp' : '') }, ch === ' ' ? ' ' : ch);
    }), el('span', { class: 'caret', 'aria-hidden': 'true' }));
    count.textContent = `${li + 1} / ${lines.length}`;
    bar.firstChild.style.width = `${(li / lines.length) * 100}%`;
    bar.setAttribute('aria-valuenow', String(li));
    const rest = lines.slice(li + 1, li + (mode === 'word' ? 5 : 2));
    next.replaceChildren(...rest.map((t) => el('span', {}, t)));
    // 다음에 누를 글쇠
    const k = guide.at(ime.text());
    let sym = null, what = '';
    if (k >= 0 && k < guide.syms.length) { sym = guide.syms[k]; what = sym === ' ' ? '띄어쓰기를 눌러요' : `${symLabel(sym)} 글쇠를 눌러요`; }
    else if (k < 0) { sym = 'Backspace'; what = '⌫ 지우기를 눌러 고쳐요'; }
    const h = kb?.glow(sym);
    hands?.show(h || (sym ? howTo(sym) : null), what);
    hint.textContent = k < 0 ? '틀린 글자가 있어요. ⌫ 지우기로 고쳐요.' : '';
    hint.classList.toggle('warn', k < 0);
  }

  function finishLine(withErr = 0) {
    done.replaceChildren(el('span', { class: withErr ? 'bad' : 'ok' }, lines[li]));
    done.classList.remove('k-pop'); void done.offsetWidth; done.classList.add('k-pop');
    onLine?.(li, lines[li], withErr);
    li++;
    ime.reset();
    if (li >= lines.length) {
      finished = true;
      kb?.glow(null); hands?.show(null);
      bar.firstChild.style.width = '100%';
      onDone?.(meter);
      return;
    }
    guide = makeGuide(lines[li]);
    swallow = true;
    sfx.pop();
    render();
  }

  function handle(code, shift = false, repeat = false) {
    if (finished) return false;
    if (code === 'Backspace') {
      if (strict) return true;
      meter.tick();
      ime.backspace();
      swallow = false;
      kb?.flash(code);
      render(); onProgress?.();
      return true;
    }
    if (code === 'Enter' || code === 'NumpadEnter') {
      const D = ime.text();
      if (D === guide.target) { finishLine(); return true; }
      if (swallow) { swallow = false; return true; }
      if (!strict && [...D].length >= [...guide.target].length) { // 틀린 채로 넘기기
        const G = [...guide.target], T = [...D];
        const err = G.filter((ch, i) => T[i] !== ch).length + Math.max(0, T.length - G.length);
        lineErr += err;
        finishLine(err);
        return true;
      }
      hint.textContent = '아직 덜 쳤어요. 끝까지 쳐요.';
      return true;
    }
    if (repeat) return true;
    const sym = symbolOf(code, shift);
    if (sym == null) return false;
    if (swallow && sym === ' ') { swallow = false; return true; } // 낱말 뒤 습관처럼 누른 띄어쓰기
    swallow = false;
    meter.tick();
    const k = guide.at(ime.text());
    const want = k >= 0 && k < guide.syms.length ? guide.syms[k] : null;
    if (strict) {
      if (want !== null && sym !== want) {
        meter.bad(want);
        kb?.flash(code, 'bad');
        sfx.bad();
        target.querySelector('.cur')?.classList.add('miss');
        onProgress?.();
        return true;
      }
      ime.input(sym);
      meter.good(sym);
      kb?.flash(code);
    } else {
      ime.input(sym);
      const k2 = guide.at(ime.text());
      if (k >= 0 && k2 === k + 1) { meter.good(sym); kb?.flash(code); }
      else { meter.bad(want); kb?.flash(code, 'bad'); }
    }
    if (ime.text() === guide.target) { finishLine(); onProgress?.(); return true; }
    render(); onProgress?.();
    return true;
  }

  render();
  return {
    el: box, handle, meter,
    /** 지금까지 바르게 친 기호 수(달리기 위치) */
    progress() {
      const k = Math.max(0, guide.at(ime.text()));
      return { line: li, k, len: guide.syms.length };
    },
    get finished() { return finished; },
    get lineErr() { return lineErr; },
  };
}

/** 줄 목록의 전체 기호 수 */
export const totalSyms = (lines) => lines.reduce((n, l) => n + makeGuide(l).syms.length, 0);
