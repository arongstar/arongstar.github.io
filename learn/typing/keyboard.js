// ⌨️ 타자 놀이터 — 화면 자판(손가락별 색, 다음 글쇠 반짝임)과 손 그림(SVG).
import { el } from '../kit/kit.js';
import { KEYMAP, KEY_OF } from './hangul.js';

/* ── 손가락 나누기 ───────────────────────────── */
// L5 왼손 새끼 · L4 약지 · L3 중지 · L2 검지 · R2 오른손 검지 · R3 · R4 · R5 · T 엄지
export const FINGER = {
  Backquote: 'L5', Digit1: 'L5', Tab: 'L5', KeyQ: 'L5', CapsLock: 'L5', KeyA: 'L5', ShiftLeft: 'L5', KeyZ: 'L5',
  Digit2: 'L4', KeyW: 'L4', KeyS: 'L4', KeyX: 'L4',
  Digit3: 'L3', KeyE: 'L3', KeyD: 'L3', KeyC: 'L3',
  Digit4: 'L2', Digit5: 'L2', KeyR: 'L2', KeyT: 'L2', KeyF: 'L2', KeyG: 'L2', KeyV: 'L2', KeyB: 'L2',
  Digit6: 'R2', Digit7: 'R2', KeyY: 'R2', KeyU: 'R2', KeyH: 'R2', KeyJ: 'R2', KeyN: 'R2', KeyM: 'R2',
  Digit8: 'R3', KeyI: 'R3', KeyK: 'R3', Comma: 'R3',
  Digit9: 'R4', KeyO: 'R4', KeyL: 'R4', Period: 'R4',
  Digit0: 'R5', Minus: 'R5', Equal: 'R5', Backspace: 'R5', KeyP: 'R5', BracketLeft: 'R5', BracketRight: 'R5', Backslash: 'R5',
  Semicolon: 'R5', Quote: 'R5', Enter: 'R5', Slash: 'R5', ShiftRight: 'R5',
  Space: 'T', Lang: 'T',
};
export const FINGER_NAME = {
  L5: '왼손 새끼손가락', L4: '왼손 약지', L3: '왼손 중지', L2: '왼손 검지',
  R2: '오른손 검지', R3: '오른손 중지', R4: '오른손 약지', R5: '오른손 새끼손가락', T: '엄지',
};
/** 기본 자리(손가락을 올려 두는 곳) */
export const HOME_KEY = { L5: 'KeyA', L4: 'KeyS', L3: 'KeyD', L2: 'KeyF', R2: 'KeyJ', R3: 'KeyK', R4: 'KeyL', R5: 'Semicolon', T: 'Space' };
/** Shift 는 누르는 글쇠와 반대쪽 새끼손가락으로 */
export const shiftFor = (code) => (FINGER[code]?.[0] === 'L' ? 'ShiftRight' : 'ShiftLeft');

const ROWS = [
  [['Backquote'], ['Digit1'], ['Digit2'], ['Digit3'], ['Digit4'], ['Digit5'], ['Digit6'], ['Digit7'], ['Digit8'], ['Digit9'], ['Digit0'], ['Minus'], ['Equal'], ['Backspace', 2]],
  [['Tab', 1.5], ['KeyQ'], ['KeyW'], ['KeyE'], ['KeyR'], ['KeyT'], ['KeyY'], ['KeyU'], ['KeyI'], ['KeyO'], ['KeyP'], ['BracketLeft'], ['BracketRight'], ['Backslash', 1.5]],
  [['CapsLock', 1.8], ['KeyA'], ['KeyS'], ['KeyD'], ['KeyF'], ['KeyG'], ['KeyH'], ['KeyJ'], ['KeyK'], ['KeyL'], ['Semicolon'], ['Quote'], ['Enter', 2.2]],
  [['ShiftLeft', 2.35], ['KeyZ'], ['KeyX'], ['KeyC'], ['KeyV'], ['KeyB'], ['KeyN'], ['KeyM'], ['Comma'], ['Period'], ['Slash'], ['ShiftRight', 2.65]],
  [['Gap', 3.6], ['Space', 6.4], ['Lang', 1.5], ['Gap', 3.5]],
];
const WORD_KEY = { Backspace: '⌫ 지우기', Tab: 'Tab', CapsLock: 'Caps', Enter: '엔터 ↵', ShiftLeft: '⇧ Shift', ShiftRight: '⇧ Shift', Space: '띄어쓰기', Lang: '한/영' };
const LATIN = (code) => (code.startsWith('Key') ? code.slice(3) : '');

/** 글쇠 이름(소리·글로 알려 줄 때): 'KeyR' → 'ㄱ', 'Space' → '띄어쓰기' */
export function keyName(code) {
  if (WORD_KEY[code]) return WORD_KEY[code].replace(/[⌫↵⇧]\s?|\s?[⌫↵⇧]/g, '').trim();
  return KEYMAP[code]?.[0] || code;
}
/** 기호 하나 → 어느 손가락으로 무엇을 누르는지 */
export function howTo(sym) {
  if (sym === 'Backspace' || sym === 'Enter') return { code: sym, shift: false, finger: FINGER[sym] };
  const k = KEY_OF[sym];
  if (!k) return null;
  return { ...k, finger: FINGER[k.code], shiftKey: k.shift ? shiftFor(k.code) : null };
}
export const symLabel = (sym) => (sym === ' ' ? '띄어쓰기' : sym);

/**
 * 화면 자판
 * opts.onPress(code, shift): 화면 글쇠를 손가락으로 눌렀을 때(터치 기기용)
 * opts.small: 작게(게임용) · opts.numbers: false 면 숫자 줄을 빼요(화면이 낮을 때 자리 아끼기)
 */
export function createKeyboard(opts = {}) {
  const keys = {};
  let latch = false; // 화면 Shift 고정
  const board = el('div', { class: 'kb' + (opts.small ? ' small' : ''), role: 'group', 'aria-label': '화면 자판' });
  for (const row of opts.numbers === false ? ROWS.slice(1) : ROWS) {
    const r = el('div', { class: 'kb-row' });
    for (const [code, w = 1] of row) {
      if (code === 'Gap') { r.append(el('span', { class: 'kb-gap', style: { flexGrow: w } })); continue; }
      const map = KEYMAP[code];
      const f = FINGER[code] || 'T';
      const k = el('button', {
        class: `kb-key f-${f}` + (map ? '' : ' word') + (code === 'KeyF' || code === 'KeyJ' ? ' bump' : ''),
        type: 'button', tabindex: '-1', dataset: { code }, style: { flexGrow: w },
        'aria-label': map ? `${map[0]}${map[1] && map[1] !== map[0] && /[ㄱ-ㅣ]/.test(map[1]) ? `, Shift ${map[1]}` : ''}` : (WORD_KEY[code] || code),
      });
      if (map && /[ㄱ-ㅣ]/.test(map[0])) {
        if (map[1] && map[1] !== map[0]) k.append(el('span', { class: 'sh' }, map[1]));
        k.append(el('span', { class: 'm' }, map[0]), el('span', { class: 'la' }, LATIN(code)));
      } else if (map) {
        k.append(el('span', { class: 'sh' }, code === 'Space' ? '' : map[1]), el('span', { class: 'm' }, map[0]));
      } else k.append(el('span', { class: 'w' }, WORD_KEY[code] || ''));
      if (code === 'Lang') k.disabled = true;
      k.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (!opts.onPress) return;
        if (code === 'ShiftLeft' || code === 'ShiftRight') { latch = !latch; board.classList.toggle('latched', latch); return; }
        const s = latch; latch = false; board.classList.remove('latched');
        opts.onPress(code, s);
      });
      keys[code] = k;
      r.append(k);
    }
    board.append(r);
  }
  const flashT = {};
  return {
    el: board,
    keys,
    /** 다음에 누를 기호(자모·문자·'Backspace'·'Enter')를 반짝이게. null 이면 끄기 */
    glow(sym) {
      board.querySelectorAll('.next, .next-shift').forEach((k) => k.classList.remove('next', 'next-shift'));
      const h = sym == null ? null : howTo(sym);
      if (!h) return null;
      keys[h.code]?.classList.add('next');
      if (h.shiftKey) keys[h.shiftKey]?.classList.add('next-shift');
      return h;
    },
    /** 누른 글쇠 깜빡임: kind 'ok' | 'bad' */
    flash(code, kind = 'ok') {
      const k = keys[code];
      if (!k) return;
      k.classList.remove('hit-ok', 'hit-bad'); void k.offsetWidth;
      k.classList.add('hit-' + kind);
      clearTimeout(flashT[code]);
      flashT[code] = setTimeout(() => k.classList.remove('hit-' + kind), kind === 'bad' ? 420 : 160);
    },
    /** 배우는 글쇠만 또렷하게: learned(이미 배운 기호들), fresh(이번에 새로 배우는 기호들) */
    focus(learned, fresh = []) {
      const on = (set) => new Set([...set].map((s) => KEY_OF[s]?.code).filter(Boolean));
      const L = learned ? on(learned) : null, F = on(fresh);
      for (const [code, k] of Object.entries(keys)) {
        const isChar = !!KEYMAP[code] && code !== 'Space';
        k.classList.toggle('dim', !!L && isChar && !L.has(code) && !F.has(code));
        k.classList.toggle('fresh', F.has(code));
      }
    },
    /** 틀린 횟수 지도: { 기호: 횟수 } */
    heat(map) {
      const byCode = {};
      for (const [sym, n] of Object.entries(map || {})) { const c = KEY_OF[sym]?.code; if (c) byCode[c] = (byCode[c] || 0) + n; }
      const max = Math.max(1, ...Object.values(byCode));
      board.classList.add('heatmode');
      for (const [code, k] of Object.entries(keys)) {
        const v = byCode[code] || 0;
        k.style.setProperty('--heat', v ? (0.18 + 0.82 * (v / max)).toFixed(2) : 0);
        k.classList.toggle('heat', v > 0);
        if (v) k.title = `${v}번 틀렸어요`; else k.removeAttribute('title');
      }
    },
  };
}

/* ── 손 그림 ───────────────────────────── */
// 손등이 보이게 위에서 본 두 손. 누를 손가락만 진하게 칠해요.
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
// 왼손 기준 손가락(새끼→검지, 엄지) 모양: [x, y, 너비, 높이, 기울기]
const FINGERS_L = [
  ['L5', 18, 62, 25, 66, -8],
  ['L4', 48, 30, 27, 92, -3],
  ['L3', 80, 16, 28, 104, 0],
  ['L2', 113, 30, 27, 92, 4],
  ['T', 140, 104, 26, 62, 52],
];
export function createHands() {
  const root = svg('svg', { viewBox: '0 0 520 210', class: 'hands', role: 'img', 'aria-label': '손가락 안내 그림' });
  const parts = {};
  const hand = (side) => {
    const g = svg('g', side === 'R' ? { transform: 'translate(520 0) scale(-1 1)' } : {});
    for (const [id, x, y, w, h, rot] of FINGERS_L) {
      const fid = id === 'T' ? 'T' : side + id.slice(1);
      const cx = x + w / 2, by = y + h;
      const f = svg('rect', { x, y, width: w, height: h, rx: w / 2, class: `fg f-${fid}`, transform: `rotate(${rot} ${cx} ${by})` });
      (parts[fid] ||= []).push(f);
      g.append(f);
      if (id !== 'T') g.append(svg('ellipse', { cx, cy: y + 13, rx: w / 2 - 6, ry: 8, class: 'nail', transform: `rotate(${rot} ${cx} ${by})` }));
    }
    g.append(svg('path', { d: 'M14 122 Q14 98 40 96 L142 96 Q170 98 172 128 L170 176 Q166 204 132 206 L52 206 Q16 204 14 176 Z', class: 'palm' }));
    return g;
  };
  root.append(hand('L'), hand('R'));
  const cap = el('p', { class: 'hand-cap', 'aria-live': 'polite' });
  const wrap = el('div', { class: 'hand-wrap' }, root, cap);
  return {
    el: wrap,
    /** 손가락 보이기: show(h) — h 는 howTo() 결과 */
    show(h, what = '') {
      root.querySelectorAll('.fg.on').forEach((n) => n.classList.remove('on'));
      if (!h) { cap.textContent = ''; return; }
      (parts[h.finger] || []).forEach((n) => n.classList.add('on'));
      if (h.shiftKey) (parts[FINGER[h.shiftKey]] || []).forEach((n) => n.classList.add('on'));
      const name = FINGER_NAME[h.finger] || '';
      cap.textContent = h.shiftKey
        ? `${FINGER_NAME[FINGER[h.shiftKey]]}으로 Shift를 누른 채 ${name}${josaRo(name)} ${what}`
        : `${name}${josaRo(name)} ${what}`;
    },
  };
}
const josaRo = (name) => (/지$/.test(name) ? '로' : '으로'); // 검지로 · 새끼손가락으로 · 엄지로
