// ⌨️ 타자 놀이터 — 두벌식 자판 배열과 한글 조합기(직접 만든 것).
// 컴퓨터의 한/영 상태와 상관없이 쓰려고, 글쇠 위치(e.code)를 직접 읽어 자모로 바꾸고 여기서 글자를 조합해요.
// 화면(DOM)을 쓰지 않아서 node 로도 시험할 수 있어요.
import { compose, decompose, CHO, JUNG, JONG } from '../kit/ko.js';

/* ── 두벌식 배열: 글쇠 위치 → [그냥, Shift] ───────────────────────────── */
export const KEYMAP = {
  KeyQ: ['ㅂ', 'ㅃ'], KeyW: ['ㅈ', 'ㅉ'], KeyE: ['ㄷ', 'ㄸ'], KeyR: ['ㄱ', 'ㄲ'], KeyT: ['ㅅ', 'ㅆ'],
  KeyY: ['ㅛ'], KeyU: ['ㅕ'], KeyI: ['ㅑ'], KeyO: ['ㅐ', 'ㅒ'], KeyP: ['ㅔ', 'ㅖ'],
  KeyA: ['ㅁ'], KeyS: ['ㄴ'], KeyD: ['ㅇ'], KeyF: ['ㄹ'], KeyG: ['ㅎ'],
  KeyH: ['ㅗ'], KeyJ: ['ㅓ'], KeyK: ['ㅏ'], KeyL: ['ㅣ'],
  KeyZ: ['ㅋ'], KeyX: ['ㅌ'], KeyC: ['ㅊ'], KeyV: ['ㅍ'], KeyB: ['ㅠ'], KeyN: ['ㅜ'], KeyM: ['ㅡ'],
  Space: [' ', ' '],
  Digit1: ['1', '!'], Digit2: ['2', '@'], Digit3: ['3', '#'], Digit4: ['4', '$'], Digit5: ['5', '%'],
  Digit6: ['6', '^'], Digit7: ['7', '&'], Digit8: ['8', '*'], Digit9: ['9', '('], Digit0: ['0', ')'],
  Minus: ['-', '_'], Equal: ['=', '+'], BracketLeft: ['[', '{'], BracketRight: [']', '}'], Backslash: ['\\', '|'],
  Semicolon: [';', ':'], Quote: ["'", '"'], Comma: [',', '<'], Period: ['.', '>'], Slash: ['/', '?'], Backquote: ['`', '~'],
};
/** 글쇠 하나 누르면 나오는 기호(자모·문자). 모르는 글쇠면 null */
export function symbolOf(code, shift = false) {
  const k = KEYMAP[code];
  if (!k) return null;
  return (shift && k[1]) || k[0];
}
/** 기호 → 눌러야 할 글쇠 { code, shift } */
export const KEY_OF = {};
for (const [code, [a, b]] of Object.entries(KEYMAP)) {
  if (!(a in KEY_OF)) KEY_OF[a] = { code, shift: false };
  if (b && b !== a && !(b in KEY_OF)) KEY_OF[b] = { code, shift: true };
}

/* ── 조합 규칙 ───────────────────────────── */
const isCons = (j) => CHO.includes(j) || JONG.includes(j) && j !== '';
const isVowel = (j) => JUNG.includes(j);
/** 모음 두 개로 만드는 겹모음 */
export const VOWEL_PAIR = { 'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ', 'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ', 'ㅡㅣ': 'ㅢ' };
/** 자음 두 개로 만드는 겹받침 */
export const JONG_PAIR = { 'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ', 'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ' };
const SPLIT_VOWEL = Object.fromEntries(Object.entries(VOWEL_PAIR).map(([k, v]) => [v, [...k]]));
const SPLIT_JONG = Object.fromEntries(Object.entries(JONG_PAIR).map(([k, v]) => [v, [...k]]));
const canJong = (c) => JONG.includes(c) && c !== '';

/** 낱자(호환 자모) 하나 → 누를 기호들. 'ㅘ' → ['ㅗ','ㅏ'], 'ㄺ' → ['ㄹ','ㄱ'] */
function jamoSymbols(j) {
  if (SPLIT_VOWEL[j]) return SPLIT_VOWEL[j];
  if (SPLIT_JONG[j]) return SPLIT_JONG[j];
  return [j];
}
/** 글(문자열) → 차례로 눌러야 할 기호 목록. '닭' → ['ㄷ','ㅏ','ㄹ','ㄱ'] */
export function symbolsOf(text) {
  const out = [];
  for (const ch of String(text)) {
    const d = decompose(ch);
    if (d) {
      out.push(d.cho, ...jamoSymbols(d.jung));
      if (d.jong) out.push(...jamoSymbols(d.jong));
    } else out.push(...jamoSymbols(ch));
  }
  return out;
}

/**
 * 한글 조합기. input(기호)로 한 글쇠씩 넣고, text()로 화면에 보일 글을 읽어요.
 * - 받침 뒤에 모음이 오면 받침을 다음 글자로 넘겨요(각+ㅏ → 가가, 닭+ㅣ → 달기).
 * - backspace(): 조합 중이면 마지막 자모 하나를, 아니면 글자 하나를 지워요(갃 → 각 → 가 → ㄱ).
 */
export function createIME() {
  let done = '';            // 다 만든 글
  let cur = null;           // 만들고 있는 글자 { cho, jung, jong }
  let hist = [];            // 지금 글자의 지난 모습들(지우기용)

  const curText = () => {
    if (!cur) return '';
    if (cur.cho && cur.jung) return compose(cur.cho, cur.jung, cur.jong || '');
    return cur.cho || cur.jung || '';
  };
  const commit = () => { done += curText(); cur = null; hist = []; };
  const set = (next) => { hist.push(cur && { ...cur }); cur = next; };
  const start = (next, before = []) => { commit(); hist = before; cur = next; };

  function input(s) {
    if (s == null) return;
    if (isVowel(s)) {
      if (!cur) return start({ jung: s });
      if (cur.cho && !cur.jung) return set({ ...cur, jung: s });
      if (cur.jung && !cur.jong) {
        const v = VOWEL_PAIR[cur.jung + s];
        if (v) return set({ ...cur, jung: v });
        return start({ jung: s });
      }
      if (cur.jong) { // 받침을 떼어 다음 글자 첫소리로
        const sp = SPLIT_JONG[cur.jong];
        const keep = sp ? sp[0] : '', move = sp ? sp[1] : cur.jong;
        cur = { ...cur, jong: keep };
        return start({ cho: move, jung: s }, [{ cho: move }]);
      }
      return start({ jung: s });
    }
    if (isCons(s)) {
      if (!cur) return start({ cho: s });
      if (cur.cho && cur.jung && !cur.jong) {
        if (canJong(s)) return set({ ...cur, jong: s });
        return start({ cho: s });
      }
      if (cur.jong) {
        const j = JONG_PAIR[cur.jong + s];
        if (j) return set({ ...cur, jong: j });
        return start({ cho: s });
      }
      return start({ cho: s });
    }
    // 띄어쓰기·문장 부호·숫자: 글자를 마치고 그대로 붙여요
    commit();
    done += s;
  }
  function backspace() {
    const arr = [...done];
    if (cur) {
      cur = hist.pop() || null;
      if (cur) return;
      hist = [];
      // 지금 글자를 다 지웠으면 앞 글자를 다시 조합 중으로 열어요(넥ㅌ → 지우기 → ㅏ → 네가)
    } else arr.pop();
    // 바로 앞 글자가 한글 음절·낱자면 다시 조합 중으로 열어요(가+띄어쓰기 → 지우기 → ㄴ → 간, ㅎㄱ → 지우기 → ㅏ → 하)
    const last = arr[arr.length - 1];
    if (last && (decompose(last) || (/^[ㄱ-ㅣ]$/.test(last) && !SPLIT_JONG[last]))) {
      arr.pop();
      done = arr.join('');
      for (const s of symbolsOf(last)) input(s);
      return;
    }
    done = arr.join('');
  }
  return {
    input, backspace,
    text: () => done + curText(),
    composing: () => curText(),
    committed: () => done,
    reset() { done = ''; cur = null; hist = []; },
    /** 조합 중인 글자를 끝내요 */
    flush: commit,
  };
}

/** 기호 목록을 차례로 친 결과(시험용) */
export function typeSymbols(list) {
  const ime = createIME();
  for (const s of list) s === '\b' ? ime.backspace() : ime.input(s);
  return ime.text();
}

/**
 * 목표 글 하나를 칠 때의 길잡이.
 * - syms: 눌러야 할 기호 순서
 * - shown[k]: 앞에서 k개를 바르게 눌렀을 때 화면에 보이는 글
 * - at(text): 지금 화면 글이 바르게 친 몇 번째 단계인지(틀린 상태면 -1)
 */
export function makeGuide(target) {
  const syms = symbolsOf(target);
  const ime = createIME();
  const shown = [''];
  for (const s of syms) { ime.input(s); shown.push(ime.text()); }
  const index = new Map();
  shown.forEach((t, k) => index.set(t, k)); // 같은 글이면 더 뒤 단계로
  const at = (text) => {
    if (index.has(text)) return index.get(text);
    // 틀린 모음을 지우면 「가ㄴ」「달ㄱ」처럼 자음만 남아요. 다음에 모음이 올 차례면 「간」「닭」과 같은 단계로 봐요.
    const a = [...text];
    const c = a.pop(), prev = a.pop(), d = prev && decompose(prev);
    if (!d || !isCons(c)) return -1;
    const jong = d.jong ? JONG_PAIR[d.jong + c] : c;
    const merged = jong && canJong(jong) ? a.join('') + compose(d.cho, d.jung, jong) : null;
    const k = merged != null && index.has(merged) ? index.get(merged) : -1;
    return k >= 0 && isVowel(syms[k]) ? k : -1;
  };
  return {
    target, syms, shown,
    ok: shown[shown.length - 1] === target, // 조합기로 그대로 칠 수 있는 글인가
    at,
  };
}

export { compose, decompose };
