// 한국어 도우미 — 수 읽기(일·이·삼 / 하나·둘·셋), 시각 읽기, 한글 자모 나누기·합치기.

const SINO = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
const SMALL = ['', '십', '백', '천'];
const BIG = ['', '만', '억', '조'];

/** 4자리 묶음 하나 읽기 (1~9999). 십·백·천 앞의 '일'은 읽지 않아요. */
function group4(n) {
  let s = '';
  const ds = String(n).padStart(4, '0').split('').map(Number);
  ds.forEach((d, i) => {
    const pos = 3 - i;
    if (!d) return;
    s += (d === 1 && pos > 0 ? '' : SINO[d]) + SMALL[pos];
  });
  return s;
}

/**
 * 한자어 수 읽기: 3 → '삼', 15 → '십오', 2051 → '이천오십일', 10000 → '만', 120000000 → '일억 이천만'
 * opts.space: 만 단위로 띄어 쓰기(기본 true, 한글 맞춤법 제44항)
 * opts.ilman: 10000을 '일만'으로 (기본 false → '만')
 */
export function sino(n, opts = {}) {
  n = Math.floor(Number(n));
  if (!Number.isFinite(n)) return '';
  if (n === 0) return '영';
  if (n < 0) return '마이너스 ' + sino(-n, opts);
  const parts = [];
  let i = 0;
  while (n > 0) {
    const g = n % 10000;
    if (g) {
      let t = group4(g);
      if (i > 0 && g === 1 && i === 1 && !opts.ilman) t = '';
      parts.unshift(t + BIG[i]);
    }
    n = Math.floor(n / 10000);
    i++;
  }
  return parts.join(opts.space === false ? '' : ' ');
}

const NATIVE_1 = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'];
const NATIVE_10 = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
/** 고유어 수 (1~99): 3 → '셋', 21 → '스물하나'. 100 이상은 한자어로 */
export function native(n) {
  n = Math.floor(Number(n));
  if (n <= 0 || n >= 100) return sino(n);
  return NATIVE_10[Math.floor(n / 10)] + NATIVE_1[n % 10];
}
const COUNTER_1 = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'];
/** 세는 말 앞에 붙는 꼴: 1 → '한'(한 개), 2 → '두', 20 → '스무', 21 → '스물한' */
export function counter(n) {
  n = Math.floor(Number(n));
  if (n <= 0 || n >= 100) return sino(n);
  if (n === 20) return '스무';
  return NATIVE_10[Math.floor(n / 10)] + COUNTER_1[n % 10];
}

/** 시각 읽기: (3, 30) → '세 시 삼십 분', (12, 0) → '열두 시'. opts.half: 30분을 '반'으로 */
export function timeSay(h, m = 0, opts = {}) {
  const hh = ((h + 11) % 12) + 1;
  let s = counter(hh) + ' 시';
  if (m === 30 && opts.half) s += ' 반';
  else if (m) s += ' ' + sino(m) + ' 분';
  return s;
}
/** 숫자 시각: (3, 5) → '3시 5분', (3, 0) → '3시' */
export const timeText = (h, m = 0) => `${((h + 11) % 12) + 1}시${m ? ` ${m}분` : ''}`;

/* ── 한글 자모 ───────────────────────────── */
export const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
export const JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
export const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

/** 자모 합치기: ('ㄱ','ㅏ') → '가', ('ㄱ','ㅏ','ㅁ') → '감' */
export function compose(cho, jung, jong = '') {
  const a = CHO.indexOf(cho), b = JUNG.indexOf(jung), c = JONG.indexOf(jong || '');
  if (a < 0 || b < 0 || c < 0) return '';
  return String.fromCharCode(0xac00 + (a * 21 + b) * 28 + c);
}
/** 글자 나누기: '감' → { cho:'ㄱ', jung:'ㅏ', jong:'ㅁ' } (한글 음절이 아니면 null) */
export function decompose(ch) {
  const code = ch.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return null;
  return { cho: CHO[Math.floor(code / 588)], jung: JUNG[Math.floor((code % 588) / 28)], jong: JONG[code % 28] };
}
export const isSyllable = (ch) => /^[가-힣]$/.test(ch);

/** 자음 이름 */
export const CONSONANT_NAME = {
  ㄱ: '기역', ㄴ: '니은', ㄷ: '디귿', ㄹ: '리을', ㅁ: '미음', ㅂ: '비읍', ㅅ: '시옷', ㅇ: '이응', ㅈ: '지읒', ㅊ: '치읓', ㅋ: '키읔', ㅌ: '티읕', ㅍ: '피읖', ㅎ: '히읗',
  ㄲ: '쌍기역', ㄸ: '쌍디귿', ㅃ: '쌍비읍', ㅆ: '쌍시옷', ㅉ: '쌍지읒',
};
/** 모음 이름(소리) */
export const VOWEL_NAME = {
  ㅏ: '아', ㅑ: '야', ㅓ: '어', ㅕ: '여', ㅗ: '오', ㅛ: '요', ㅜ: '우', ㅠ: '유', ㅡ: '으', ㅣ: '이',
  ㅐ: '애', ㅒ: '얘', ㅔ: '에', ㅖ: '예', ㅘ: '와', ㅙ: '왜', ㅚ: '외', ㅝ: '워', ㅞ: '웨', ㅟ: '위', ㅢ: '의',
};
/** 소리 내어 읽을 때 쓸 말: 자음은 이름, 모음은 소리, 글자는 그대로 */
export function jamoSay(j) {
  return CONSONANT_NAME[j] || VOWEL_NAME[j] || j;
}
/** 받침 있는 글자인가 */
export const hasBatchim = (ch) => !!decompose(ch)?.jong;
/** 조사 고르기: josa('사과','을/를') → '사과를' */
export function josa(word, pair) {
  const [a, b] = pair.split('/');
  const last = word[word.length - 1];
  const d = decompose(last);
  const has = d ? !!d.jong : /[013678]$/.test(last); // 숫자: 영·일·삼·육·칠·팔은 받침
  if (pair === '으로/로' && (d?.jong === 'ㄹ' || /[178]$/.test(last))) return word + b; // 일·칠·팔은 ㄹ 받침
  return word + (has ? a : b);
}
