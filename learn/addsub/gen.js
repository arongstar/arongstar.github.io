// 덧셈 뺄셈 놀이터 — 문제 만들기 (화면과 상관없는 순수 함수라 node 에서도 돌려 볼 수 있어요)
// 문제 하나 = { key, kind:'pad'|'choice'|'explore', text, say, eq|tree, answer, scene, hint, hintSay, after, choices }
import { sino, counter, josa } from '../kit/ko.js';

export const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ── 말 도우미 ───────────────────────────── */
/** 숫자 뒤 조사: jn(7,'을/를') → '7을', jn(1,'으로/로') → '1로' (읽는 소리 기준) */
export function jn(n, pair) {
  const w = sino(n);
  return String(n) + josa(w, pair).slice(w.length);
}
/** 읽는 소리 + 조사: js(7,'을/를') → '칠을' */
export const js = (n, pair) => josa(sino(n), pair);
/** 세는 말: cnt(3,'마리') → { t:'3마리', s:'세 마리' } */
const cnt = (n, unit) => ({ t: `${n}${unit}`, s: `${counter(n)} ${unit}` });

const OPW = { '+': '더하기', '-': '빼기', '×': '곱하기' };
const isOp = (x) => x === '+' || x === '-' || x === '×' || x === '=';
/** 식 읽기: [3,'+',2,'=',5] → '삼 더하기 이는 오와 같습니다' (digits:true → '3 더하기 2는 5와 같습니다') */
export function readEq(t, { digits = false } = {}) {
  const w = (x) => (x === null ? '네모' : digits ? String(x) : sino(x));
  const sfx = (x, pair) => (x === null ? josa('네모', pair) : digits ? jn(x, pair) : js(x, pair));
  const k = t.indexOf('=');
  const left = t.slice(0, k);
  const words = left.map((x, i) => (i === left.length - 1 ? sfx(x, '은/는') : isOp(x) ? OPW[x] : w(x)));
  return `${words.join(' ')} ${sfx(t[k + 1], '과/와')} 같습니다`;
}
/** 묻는 말: 답 자리가 비면 '삼 더하기 이는 얼마일까요?', 아니면 식을 읽고 '네모에 알맞은 수는 얼마일까요?' */
export function askEq(t) {
  const k = t.indexOf('=');
  if (t[k + 1] === null && t.length === k + 2) {
    const left = t.slice(0, k);
    return left.map((x, i) => (i === left.length - 1 ? js(x, '은/는') : isOp(x) ? OPW[x] : sino(x))).join(' ') + ' 얼마일까요?';
  }
  return readEq(t) + '. 네모에 알맞은 수는 얼마일까요?';
}
/** 십삼이에요 / 십이예요 */
export const ida = (n) => josa(sino(n), '이에요/예요');
const fill = (t, v) => t.map((x) => (x === null ? v : x));
const eqStr = (t) => t.join(' ');

function uniq(n, make) {
  const out = [], seen = new Set();
  for (let i = 0; out.length < n && i < 3000; i++) {
    const p = make(out.length);
    if (!p || seen.has(p.key)) continue;
    seen.add(p.key); out.push(p);
  }
  return out;
}
const THINGS = ['🍪', '🍓', '🍬', '🌼', '🍎', '🍩', '🐞', '🐟', '🧁', '🍊'];

/* ── 이야기 (모두 새로 지은 짧은 이야기) ───────────────────────────── */
// {a},{b}: 수+단위. 단위는 모두 받침이 없어서(마리·개·대·자루·송이) 조사를 고정해 써요. 명은 '이/과'.
const ADD_STORIES = [
  { e1: '🐥', unit: '마리', t: '병아리 {a}가 모이를 먹고 있었어요. {b}가 더 왔어요.', q: '병아리는 모두 몇 마리일까요?', arrive: true },
  { e1: '🍎', e2: '🍐', unit: '개', t: '바구니에 사과 {a}와 배 {b}가 있어요.', q: '과일은 모두 몇 개일까요?' },
  { e1: '🐟', unit: '마리', t: '어항에 물고기 {a}가 있어요. 친구가 {b}를 더 넣었어요.', q: '물고기는 모두 몇 마리일까요?', arrive: true },
  { e1: '🍓', e2: '🍊', unit: '개', t: '접시에 딸기 {a}와 귤 {b}가 있어요.', q: '과일은 모두 몇 개일까요?' },
  { e1: '🚗', unit: '대', t: '주차장에 자동차 {a}가 있었어요. {b}가 더 들어왔어요.', q: '자동차는 모두 몇 대일까요?', arrive: true },
  { e1: '🐸', unit: '마리', t: '연잎 위에 개구리 {a}가 앉아 있었는데 {b}가 폴짝 뛰어 올라왔어요.', q: '개구리는 모두 몇 마리일까요?', arrive: true },
  { e1: '🧒', unit: '명', t: '놀이터에 어린이 {a}이 있었어요. {b}이 더 놀러 왔어요.', q: '어린이는 모두 몇 명일까요?', arrive: true },
  { e1: '✏️', unit: '자루', t: '필통에 연필 {a}가 있어요. 언니가 {b}를 더 넣어 주었어요.', q: '연필은 모두 몇 자루일까요?', arrive: true },
  { e1: '🌷', e2: '🌻', unit: '송이', t: '화분에 튤립 {a}와 해바라기 {b}가 피었어요.', q: '꽃은 모두 몇 송이일까요?' },
];
const SUB_STORIES = [
  { e1: '🎈', unit: '개', t: '풍선 {a}가 있었는데 {b}가 하늘로 날아갔어요.', q: '남은 풍선은 몇 개일까요?' },
  { e1: '🍪', unit: '개', t: '접시에 쿠키 {a}가 있었어요. 그중에서 {b}를 먹었어요.', q: '남은 쿠키는 몇 개일까요?' },
  { e1: '🐦', unit: '마리', t: '나뭇가지에 새 {a}가 앉아 있었는데 {b}가 날아갔어요.', q: '나뭇가지에 남은 새는 몇 마리일까요?' },
  { e1: '🍩', unit: '개', t: '도넛 {a} 가운데 {b}를 친구에게 나누어 주었어요.', q: '남은 도넛은 몇 개일까요?' },
  { e1: '🦆', unit: '마리', t: '연못에 오리 {a}가 있었는데 {b}가 집으로 돌아갔어요.', q: '연못에 남은 오리는 몇 마리일까요?' },
  { e1: '🍦', unit: '개', t: '가게에 아이스크림 {a}가 있었는데 {b}가 팔렸어요.', q: '남은 아이스크림은 몇 개일까요?' },
];
const CMP_STORIES = [
  { e1: '🐶', e2: '🐱', unit: '마리', t: '강아지 {a}와 고양이 {b}가 있어요.', q: '강아지는 고양이보다 몇 마리 더 많을까요?' },
  { e1: '🍎', e2: '🍌', unit: '개', t: '사과 {a}와 바나나 {b}가 있어요.', q: '사과는 바나나보다 몇 개 더 많을까요?' },
  { e1: '🌷', e2: '🌻', unit: '송이', t: '튤립 {a}와 해바라기 {b}가 피었어요.', q: '튤립은 해바라기보다 몇 송이 더 많을까요?' },
  { e1: '🧒', e2: '🪑', unit: '', t: '어린이가 {a}이고, 의자가 {b}예요.', q: '의자에 앉지 못하는 어린이는 몇 명일까요?', units: ['명', '개'] },
];
function story(st, a, b) {
  const [ua, ub] = st.units || [st.unit, st.unit];
  const A = cnt(a, ua), B = cnt(b, ub);
  const t = st.t.replace('{a}', A.t).replace('{b}', B.t);
  const s = st.t.replace('{a}', A.s).replace('{b}', B.s);
  return { text: `${t} ${st.q}`, say: `${s} ${st.q}` };
}

/* ── 단계별 문제 ───────────────────────────── */
const G = {};

// ① 가르기 (2~9)
G.split = () => {
  const ex = shuffle([4, 5, 6]).slice(0, 2).map((n) => {
    const e = pick(THINGS);
    return { key: 'ex' + n, kind: 'explore', n, text: `${jn(n, '을/를')} 두 접시에 나누어 담는 방법을 모두 찾아요.`, say: `${js(n, '을/를')} 두 접시에 나누어 담아요. 물건을 누르면 다른 접시로 옮겨 가요. 나누어 담을 때마다 기록하기 단추를 눌러요. 방법을 모두 찾아봐요.`, scene: { type: 'split', n, emoji: e, explore: true }, answer: n - 1 };
  });
  const pads = uniq(6, () => {
    const n = rnd(2, 9), a = rnd(1, n - 1), b = n - a, e = pick(THINGS);
    const leftBlank = Math.random() < 0.35;
    const tree = leftBlank ? { top: n, left: null, right: b } : { top: n, left: a, right: null };
    const text = leftBlank ? `${jn(n, '을/를')} 몇과 ${jn(b, '으로/로')} 가를 수 있을까요?` : `${jn(n, '을/를')} ${jn(a, '과/와')} 몇으로 가를 수 있을까요?`;
    const say = leftBlank ? `${js(n, '을/를')} 몇과 ${js(b, '으로/로')} 가를 수 있을까요? 물건을 눌러서 옮겨 보세요.` : `${js(n, '을/를')} ${js(a, '과/와')} 몇으로 가를 수 있을까요? 물건을 눌러서 옮겨 보세요.`;
    return { key: `${n}-${a}-${leftBlank}`, kind: 'pad', text, say, tree, answer: leftBlank ? a : b, scene: { type: 'split', n, a, emoji: e }, hint: { type: 'splitSet' }, hintSay: `접시 하나에 ${counter(leftBlank ? b : a)} 개를 담고, 다른 접시에 남은 것을 세어 봐요.`, after: `${js(n, '은/는')} ${js(a, '과/와')} ${js(b, '으로/로')} 가를 수 있어요.`, afterText: `${jn(n, '은/는')} ${jn(a, '과/와')} ${jn(b, '으로/로')} 가를 수 있어요.` };
  });
  return [ex[0], ...pads.slice(0, 3), ex[1], ...pads.slice(3)];
};

// ② 모으기 (합 9까지)
G.join = () => uniq(8, (i) => {
  const c = rnd(2, 9), a = rnd(1, c - 1), b = c - a, e = pick(THINGS);
  const missing = i >= 5 ? (Math.random() < 0.5 ? 'left' : 'right') : null;
  if (!missing) return { key: `${a}+${b}`, kind: 'pad', text: `${jn(a, '과/와')} ${jn(b, '을/를')} 모으면 몇이 될까요?`, say: `${js(a, '과/와')} ${js(b, '을/를')} 모으면 몇이 될까요?`, tree: { top: null, left: a, right: b }, answer: c, scene: { type: 'join', a, b, emoji: e }, hint: { type: 'joinMerge' }, hintSay: '모으기 단추를 눌러서 모두 세어 봐요.', after: `${js(a, '과/와')} ${js(b, '을/를')} 모으면 ${js(c, '이/가')} 돼요.`, afterText: `${jn(a, '과/와')} ${jn(b, '을/를')} 모으면 ${jn(c, '이/가')} 돼요.` };
  const known = missing === 'left' ? b : a, ans = missing === 'left' ? a : b;
  const text = missing === 'left' ? `몇과 ${jn(b, '을/를')} 모으면 ${jn(c, '이/가')} 될까요?` : `${jn(a, '과/와')} 몇을 모으면 ${jn(c, '이/가')} 될까요?`;
  const say = missing === 'left' ? `몇과 ${js(b, '을/를')} 모으면 ${js(c, '이/가')} 될까요?` : `${js(a, '과/와')} 몇을 모으면 ${js(c, '이/가')} 될까요?`;
  return { key: `${a}+${b}m${missing}`, kind: 'pad', text, say, tree: { top: c, left: missing === 'left' ? null : a, right: missing === 'right' ? null : b }, answer: ans, scene: { type: 'join', a, b, emoji: e, missing }, hint: { type: 'joinReveal' }, hintSay: `모두 ${counter(c)} 개가 되려면 몇 개가 더 있어야 할까요? ${counter(known)} 개 다음부터 세어 봐요.`, after: `${js(a, '과/와')} ${js(b, '을/를')} 모으면 ${js(c, '이/가')} 돼요.`, afterText: `${jn(a, '과/와')} ${jn(b, '을/를')} 모으면 ${jn(c, '이/가')} 돼요.` };
});

// ③ 이야기 덧셈 (합 9까지)
G.storyAdd = () => {
  const sts = shuffle(ADD_STORIES);
  return uniq(8, (i) => {
    const st = sts[i % sts.length], c = rnd(3, 9), a = rnd(1, c - 1), b = c - a;
    const { text, say } = story(st, a, b);
    const eq = [a, '+', b, '=', null];
    return { key: `${st.e1}${a}+${b}`, kind: 'pad', text, say, eq, answer: c, scene: { type: 'story', mode: 'add', a, b, e1: st.e1, e2: st.e2 || st.e1, arrive: !!st.arrive }, hint: { type: 'line', min: 0, max: 10, start: a, hops: [b] }, hintSay: `수직선에서 ${sino(a)}부터 ${counter(b)} 칸 더 가 봐요.`, after: readEq(fill(eq, c)) };
  });
};

// ④ 이야기 뺄셈 (남은 것 · 차이)
G.storySub = () => {
  const rs = shuffle(SUB_STORIES), cs = shuffle(CMP_STORIES);
  const order = shuffle(['r', 'r', 'r', 'r', 'r', 'c', 'c', 'c']);
  return uniq(8, (i) => {
    const kind = order[i] || 'r';
    const a = rnd(3, 9), b = rnd(1, a - 1), c = a - b;
    const st = kind === 'r' ? rs[i % rs.length] : cs[i % cs.length];
    const { text, say } = story(st, a, b);
    const eq = [a, '-', b, '=', null];
    if (kind === 'r') return { key: `r${st.e1}${a}-${b}`, kind: 'pad', text, say, eq, answer: c, scene: { type: 'story', mode: 'remove', a, b, e1: st.e1 }, hint: { type: 'line', min: 0, max: 10, start: a, hops: [-b] }, hintSay: `${sino(a)}에서 ${counter(b)} 칸 뒤로 가 봐요.`, after: readEq(fill(eq, c)) };
    return { key: `c${st.e1}${a}-${b}`, kind: 'pad', text, say, eq, answer: c, scene: { type: 'compare', a, b, e1: st.e1, e2: st.e2 }, hint: { type: 'pair' }, hintSay: '하나씩 짝을 지어 봐요. 짝이 없는 것이 몇 개인지 세어요.', after: readEq(fill(eq, c)) };
  });
};

// ⑤ 덧셈식·뺄셈식 쓰기와 읽기 (0 포함)
G.equation = () => {
  const out = [];
  const seen = new Set();
  const push = (p) => { if (!seen.has(p.key)) { seen.add(p.key); out.push(p); return true; } return false; };
  const plan = shuffle(['pic', 'pic', 'read', 'read']).concat(shuffle(['z1', 'z2', 'z3', 'z4']));
  const ordered = [plan[0], plan[4], plan[1], plan[5], plan[2], plan[6], plan[3], plan[7]];
  for (const kind of ordered) {
    for (let tries = 0; tries < 100; tries++) {
      const e = pick(THINGS);
      if (kind === 'pic') {
        const plus = Math.random() < 0.5;
        const a = plus ? rnd(1, 6) : rnd(3, 9), b = plus ? rnd(1, 9 - a) : rnd(1, a - 1);
        const r = plus ? a + b : a - b;
        const good = plus ? `${a} + ${b} = ${r}` : `${a} - ${b} = ${r}`;
        const w1 = plus ? (a > b ? `${a} - ${b} = ${a - b}` : `${a + 1} + ${b} = ${r + 1}`) : `${a} + ${b} = ${a + b}`;
        const w2 = plus ? `${a} + ${b + 1} = ${r + 1}` : (r >= 1 ? `${a} - ${b + 1} = ${r - 1}` : `${a + 1} - ${b} = ${r + 1}`);
        if (new Set([good, w1, w2]).size < 3) continue;
        if (push({ key: 'pic' + good, kind: 'choice', text: '그림에 알맞은 식을 골라요.', say: '그림을 보고 알맞은 식을 골라요.', scene: { type: 'objs', op: plus ? '+' : '-', a, b, emoji: e }, choices: shuffle([{ label: good, ok: true }, { label: w1 }, { label: w2 }]), answer: good, after: readEq([a, plus ? '+' : '-', b, '=', r]), afterText: readEq([a, plus ? '+' : '-', b, '=', r], { digits: true }) })) break;
      } else if (kind === 'read') {
        const plus = Math.random() < 0.5;
        const a = plus ? rnd(1, 6) : rnd(3, 9), b = plus ? rnd(1, 9 - a) : rnd(1, a - 1);
        const r = plus ? a + b : a - b, op = plus ? '+' : '-';
        const t = [a, op, b, '=', r];
        const good = readEq(t, { digits: true });
        const w1 = readEq([a, plus ? '-' : '+', b, '=', r], { digits: true });
        const w2 = plus ? readEq([a, '+', r, '=', b], { digits: true }) : readEq([r, '-', b, '=', a], { digits: true });
        if (new Set([good, w1, w2]).size < 3) continue;
        if (push({ key: 'read' + eqStr(t), kind: 'choice', wide: true, text: '식을 바르게 읽은 것을 골라요.', say: '식을 바르게 읽은 것을 골라요.', eq: t, choices: shuffle([{ label: good, ok: true, say: readEq(t) }, { label: w1, say: readEq([a, plus ? '-' : '+', b, '=', r]) }, { label: w2, say: plus ? readEq([a, '+', r, '=', b]) : readEq([r, '-', b, '=', a]) }]), answer: good, after: readEq(t) })) break;
      } else {
        const n = rnd(1, 9);
        const t = kind === 'z1' ? [n, '+', 0, '=', null] : kind === 'z2' ? [0, '+', n, '=', null] : kind === 'z3' ? [n, '-', 0, '=', null] : [n, '-', n, '=', null];
        const ans = kind === 'z4' ? 0 : n;
        const sceneAB = kind === 'z2' ? { a: 0, b: n } : kind === 'z4' ? { a: n, b: n } : { a: n, b: 0 };
        const hs = { z1: '아무것도 더하지 않으면 그대로예요.', z2: '빈 접시에 더하면 몇 개가 될까요?', z3: '하나도 빼지 않으면 그대로예요.', z4: '모두 빼면 몇 개가 남을까요?' }[kind];
        if (push({ key: eqStr(t), kind: 'pad', text: '□에 알맞은 수를 넣어요.', say: askEq(t), eq: t, answer: ans, scene: { type: 'objs', op: t[1], ...sceneAB, emoji: e }, hint: { type: 'objsHint' }, hintSay: hs, after: readEq(fill(t, ans)) })) break;
      }
    }
  }
  return out;
};

// ⑥ 10 가르기·모으기, 10이 되는 더하기
G.ten = () => {
  const kinds = shuffle(['make', 'make', 'make', 'split', 'split', 'addb', 'addb', 'sum']);
  return uniq(8, (i) => {
    const k = kinds[i] || pick(['make', 'split', 'addb']);
    const a = rnd(1, 9), b = 10 - a;
    const cells = (x) => [...Array(x).fill('a'), ...Array(10 - x).fill('e')];
    if (k === 'make') return { key: 'm' + a, kind: 'pad', text: `${jn(a, '과/와')} 몇을 모으면 10이 될까요?`, say: `${js(a, '과/와')} 몇을 모으면 십이 될까요?`, tree: { top: 10, left: a, right: null }, answer: b, scene: { type: 'frames', cells: cells(a) }, hint: { type: 'frames', cells: [...Array(a).fill('a'), ...Array(b).fill('b')], label: true }, hintSay: '빈칸이 몇 개인지 세어 봐요.', after: `${js(a, '과/와')} ${js(b, '을/를')} 모으면 십이 돼요.`, afterText: `${jn(a, '과/와')} ${jn(b, '을/를')} 모으면 10이 돼요.` };
    if (k === 'split') return { key: 's' + a, kind: 'pad', text: `10을 ${jn(a, '과/와')} 몇으로 가를 수 있을까요?`, say: `십을 ${js(a, '과/와')} 몇으로 가를 수 있을까요?`, tree: { top: 10, left: a, right: null }, answer: b, scene: { type: 'frames', cells: Array(10).fill('a') }, hint: { type: 'frames', cells: [...Array(a).fill('a'), ...Array(b).fill('b')], label: true }, hintSay: `앞에서부터 ${counter(a)} 개를 빼고 남은 것을 세어 봐요.`, after: `십은 ${js(a, '과/와')} ${js(b, '으로/로')} 가를 수 있어요.`, afterText: `10은 ${jn(a, '과/와')} ${jn(b, '으로/로')} 가를 수 있어요.` };
    if (k === 'addb') { const t = [a, '+', null, '=', 10]; return { key: 'ab' + a, kind: 'pad', text: '10이 되는 덧셈이에요. □에 알맞은 수는?', say: askEq(t), eq: t, answer: b, scene: { type: 'frames', cells: cells(a) }, hint: { type: 'frames', cells: [...Array(a).fill('a'), ...Array(b).fill('b')], label: true }, hintSay: '빈칸을 채우려면 몇 개가 더 있어야 할까요?', after: readEq(fill(t, b)) }; }
    const t = [a, '+', b, '=', null];
    return { key: 'su' + a, kind: 'pad', text: '두 수를 더해요.', say: askEq(t), eq: t, answer: 10, scene: { type: 'frames', cells: [...Array(a).fill('a'), ...Array(b).fill('b')] }, hint: { type: 'frames', cells: [...Array(a).fill('a'), ...Array(b).fill('b')], label: true }, hintSay: '10칸 틀이 꽉 찼어요. 모두 몇 개일까요?', after: readEq(fill(t, 10)) };
  });
};

// ⑦ 10에서 빼기
G.tenSub = () => {
  const kinds = shuffle(['r', 'r', 'r', 'r', 'r', 'r', 'm', 'm']);
  return uniq(8, (i) => {
    const s = rnd(1, 9), r = 10 - s;
    const hintCells = [...Array(r).fill('a'), ...Array(s).fill('x')];
    if (kinds[i] === 'm') { const t = [10, '-', null, '=', r]; return { key: 'm' + s, kind: 'pad', text: '□에 알맞은 수를 넣어요.', say: askEq(t), eq: t, answer: s, scene: { type: 'frames', cells: Array(10).fill('a') }, hint: { type: 'frames', cells: hintCells, label: true }, hintSay: `${counter(r)} 개가 남으려면 몇 개를 지워야 할까요?`, after: readEq(fill(t, s)) }; }
    const t = [10, '-', s, '=', null];
    return { key: 'r' + s, kind: 'pad', text: '10에서 빼요.', say: askEq(t), eq: t, answer: r, scene: { type: 'frames', cells: Array(10).fill('a') }, hint: { type: 'frames', cells: hintCells, label: true }, hintSay: `${counter(s)} 개를 지우고 남은 것을 세어 봐요.`, after: readEq(fill(t, r)) };
  });
};

// ⑧ 세 수의 덧셈·뺄셈
G.three = () => {
  const kinds = shuffle(['add', 'add', 'sub', 'sub', 'mix', 'ten1', 'ten2', 'ten1']);
  return uniq(8, (i) => {
    const k = kinds[i];
    let a, b, c, o1, o2;
    if (k === 'add') { a = rnd(1, 5); b = rnd(1, 7 - a); c = rnd(1, 9 - a - b); o1 = '+'; o2 = '+'; }
    else if (k === 'sub') { a = rnd(4, 9); b = rnd(1, a - 2); c = rnd(1, a - b); o1 = '-'; o2 = '-'; }
    else if (k === 'mix') {
      if (Math.random() < 0.5) { a = rnd(1, 7); b = rnd(1, 9 - a); c = rnd(1, a + b); o1 = '+'; o2 = '-'; }
      else { a = rnd(3, 9); b = rnd(1, a - 1); c = rnd(1, 9 - (a - b)); o1 = '-'; o2 = '+'; }
    } else if (k === 'ten1') { a = rnd(1, 9); b = 10 - a; c = rnd(1, 9); o1 = '+'; o2 = '+'; }
    else { b = rnd(1, 9); c = 10 - b; a = rnd(1, 9); o1 = '+'; o2 = '+'; }
    const v1 = o1 === '+' ? a + b : a - b;
    const r = o2 === '+' ? v1 + c : v1 - c;
    const t = [a, o1, b, o2, c, '=', null];
    const ten = k === 'ten1' || k === 'ten2';
    let hint, hintSay;
    if (ten) {
      hint = { type: 'frames', cells: k === 'ten1' ? [...Array(a).fill('a'), ...Array(b).fill('b'), ...Array(c).fill('c'), ...Array(10 - c).fill('e')] : [...Array(b).fill('b'), ...Array(c).fill('c'), ...Array(a).fill('a'), ...Array(10 - a).fill('e')], label: true };
      hintSay = k === 'ten1' ? `${js(a, '과/와')} ${js(b, '을/를')} 먼저 더하면 십이 돼요.` : `뒤의 두 수 ${js(b, '과/와')} ${js(c, '을/를')} 먼저 더하면 십이 돼요.`;
    } else {
      hint = { type: 'line', min: 0, max: 10, start: a, hops: [o1 === '+' ? b : -b, o2 === '+' ? c : -c] };
      hintSay = '앞에서부터 차례로 계산해요. 수직선에서 뛰어 세어 봐요.';
    }
    return { key: eqStr(t), kind: 'pad', text: ten ? '10을 만들어 계산해 봐요.' : '앞에서부터 차례로 계산해요.', say: askEq(t), eq: t, answer: r, hint, hintSay, after: readEq(fill(t, r)), meta: { k, v1 } };
  });
};

// ⑨ 받아올림이 있는 (몇)+(몇): 10을 만들어 더하기
G.carry = () => uniq(8, () => {
  const a = rnd(2, 9), b = rnd(Math.max(2, 11 - a), 9);
  const t = [a, '+', b, '=', null], r = a + b;
  const big = a >= b ? a : b, small = a >= b ? b : a, need = 10 - big;
  return { key: eqStr(t), kind: 'pad', text: '10을 만들어 더해 봐요.', say: askEq(t) + ' 10 만들기 단추를 눌러 봐요.', eq: t, answer: r, scene: { type: 'make10', a, b }, hint: { type: 'make10Run' }, hintSay: `${js(small, '을/를')} ${js(need, '과/와')} ${js(small - need, '으로/로')} 갈라서 ${sino(big)}에 ${js(need, '을/를')} 먼저 더해 봐요. 그러면 십이 돼요.`, after: `${readEq(fill(t, r))}. 십과 ${js(r - 10, '을/를')} 모으면 ${ida(r)}.` };
});

// ⑩ 받아내림이 있는 (십몇)-(몇)
G.borrow = () => uniq(8, () => {
  const o = rnd(1, 8), m = 10 + o, s = rnd(o + 1, 9);
  const t = [m, '-', s, '=', null], r = m - s;
  return { key: eqStr(t), kind: 'pad', text: '10에서 빼고 남은 것을 더해요.', say: askEq(t) + ' 10에서 빼기 단추를 눌러 봐요.', eq: t, answer: r, scene: { type: 'sub10', m, s }, hint: { type: 'sub10Run' }, hintSay: `십에서 ${js(s, '을/를')} 빼면 ${js(10 - s, '이/가')} 남아요. 남은 ${js(10 - s, '과/와')} ${js(o, '을/를')} 더해 봐요.`, after: `${readEq(fill(t, r))}.` };
});

// ⑪ 두 자리 수 덧셈·뺄셈 (받아올림·받아내림 없음)
G.twoDigit = () => {
  const kinds = shuffle(['tA', 'B', 'C', 'C', 'D', 'E', 'E', 'F']);
  return uniq(8, (i) => {
    const k = kinds[i];
    let a, b, op;
    if (k === 'tA') { a = rnd(1, 9) * 10; b = rnd(1, 9); op = '+'; }
    else if (k === 'B') { const t = rnd(1, 9), o1 = rnd(0, 8); a = t * 10 + o1; b = rnd(1, 9 - o1); op = '+'; }
    else if (k === 'C') { const t1 = rnd(1, 7), t2 = rnd(1, 8 - t1), o1 = rnd(0, 8), o2 = rnd(1, 9 - o1); a = t1 * 10 + o1; b = t2 * 10 + o2; op = '+'; }
    else if (k === 'D') { const t = rnd(1, 9), o1 = rnd(2, 9); a = t * 10 + o1; b = rnd(1, o1); op = '-'; }
    else if (k === 'E') { const t1 = rnd(2, 9), t2 = rnd(1, t1 - 1), o1 = rnd(1, 9), o2 = rnd(0, o1); a = t1 * 10 + o1; b = t2 * 10 + o2; op = '-'; }
    else { const t1 = rnd(2, 9), t2 = rnd(1, t1 - 1); a = t1 * 10; b = t2 * 10; op = '-'; }
    const r = op === '+' ? a + b : a - b;
    const t = [a, op, b, '=', null];
    return { key: eqStr(t), kind: 'pad', text: op === '+' ? '십 모형은 십 모형끼리, 낱개는 낱개끼리 더해요.' : '십 모형은 십 모형끼리, 낱개는 낱개끼리 빼요.', say: askEq(t), eq: t, answer: r, scene: { type: 'blocks', a, b, op }, hint: { type: op === '+' ? 'blocksJoin' : 'blocksCross' }, hintSay: op === '+' ? '십 모형과 낱개를 따로 세어 봐요.' : `${sino(b)}만큼 지우고 남은 것을 세어 봐요.`, after: readEq(fill(t, r)) };
  });
};

// ⑫ 받아올림이 있는 두 자리 수 덧셈 (합 99까지)
G.add2 = () => {
  const kinds = shuffle(['1', '1', '1', '2', '2', '2', '2', '2']);
  return uniq(8, (i) => {
    let a, b;
    if (kinds[i] === '1') { const t = rnd(1, 8), o = rnd(2, 9); a = t * 10 + o; b = rnd(Math.max(2, 10 - o), 9); }
    else { const o1 = rnd(2, 9), o2 = rnd(10 - o1, 9), t1 = rnd(1, 7), t2 = rnd(1, 8 - t1); a = t1 * 10 + o1; b = t2 * 10 + o2; }
    const r = a + b, t = [a, '+', b, '=', null];
    if (r > 99 || (a % 10) + (b % 10) < 10) return null;
    const so = (a % 10) + (b % 10);
    return { key: eqStr(t), kind: 'pad', text: '낱개가 10개 모이면 십 모형 1개로 바꿔요.', say: askEq(t), eq: t, answer: r, hint: { type: 'regroupAdd', a, b }, hintSay: `낱개끼리 더하면 ${sino(so)}이에요. 낱개 열 개를 십 모형 한 개로 바꾸어 십의 자리로 받아올려요.`, after: readEq(fill(t, r)) };
  });
};

// ⑬ 받아내림이 있는 두 자리 수 뺄셈
G.sub2 = () => {
  const kinds = shuffle(['1', '1', '1', '0', '0', '2', '2', '2']);
  return uniq(8, (i) => {
    let a, b;
    if (kinds[i] === '1') { const t = rnd(2, 9), o = rnd(0, 8); a = t * 10 + o; b = rnd(o + 1, 9); }
    else if (kinds[i] === '0') { const t1 = rnd(3, 9), t2 = rnd(1, t1 - 1), o2 = rnd(1, 9); a = t1 * 10; b = t2 * 10 + o2; }
    else { const t1 = rnd(3, 9), t2 = rnd(1, t1 - 1), o1 = rnd(0, 8), o2 = rnd(o1 + 1, 9); a = t1 * 10 + o1; b = t2 * 10 + o2; }
    const r = a - b, t = [a, '-', b, '=', null];
    if (r <= 0 || (a % 10) >= (b % 10)) return null;
    return { key: eqStr(t), kind: 'pad', text: '낱개끼리 뺄 수 없으면 십 모형 1개를 낱개 10개로 바꿔요.', say: askEq(t), eq: t, answer: r, hint: { type: 'regroupSub', a, b }, hintSay: `${a % 10 ? `낱개 ${counter(a % 10)} 개에서는` : '낱개가 하나도 없어서'} ${counter(b % 10)} 개를 뺄 수 없어요. 십 모형 한 개를 낱개 열 개로 바꾸어 받아내려요.`, after: readEq(fill(t, r)) };
  });
};

// ⑭ 덧셈과 뺄셈의 관계
G.family = () => uniq(8, (i) => {
  let a, b;
  if (i < 5) { a = rnd(2, 9); b = rnd(2, 9); if (a + b < 5) return null; }
  else { a = rnd(11, 45); b = rnd(5, 40); if (a + b > 99) return null; }
  const c = a + b;
  const fromAdd = Math.random() < 0.55;
  const given = fromAdd ? [a, '+', b, '=', c] : [c, '-', a, '=', b];
  const askT = pick(fromAdd ? [[c, '-', b, '=', null], [c, '-', a, '=', null]] : [[b, '+', a, '=', null], [a, '+', b, '=', null], [c, '-', b, '=', null]]);
  if (eqStr(askT) === eqStr(given.slice(0, 4).concat([null]))) return null;
  const ans = askT[1] === '-' ? askT[0] - askT[2] : askT[0] + askT[2];
  return { key: eqStr(given) + '/' + eqStr(askT), kind: 'pad', text: '노란 칸의 식을 보고 □에 알맞은 수를 넣어요.', say: `${readEq(given)}. 이 식을 보고, ${askEq(askT)}`, given, eq: askT, answer: ans, scene: { type: 'family', nums: [a, b, c] }, hint: { type: 'bar', whole: c, parts: [a, b] }, hintSay: `전체는 ${sino(c)}, 부분은 ${js(a, '과/와')} ${sino(b)}예요. 막대를 보고 생각해 봐요.`, after: readEq(fill(askT, ans)) };
});

// ⑮ □가 사용된 식
G.box = () => {
  const kinds = shuffle(['pa', 'pb', 'ma', 'mb', 'pa2', 'mb2', 'sA', 'sS']);
  return uniq(8, (i) => {
    const k = kinds[i];
    const big = k.endsWith('2');
    const a = big ? rnd(12, 48) : rnd(3, 9), b = big ? rnd(8, 39) : rnd(2, 9), c = a + b;
    let t, ans, unk;
    if (k.startsWith('pa') || k === 'sA') { t = [null, '+', b, '=', c]; ans = a; unk = 0; }
    else if (k === 'pb') { t = [a, '+', null, '=', c]; ans = b; unk = 1; }
    else if (k === 'ma') { t = [null, '-', b, '=', a]; ans = c; unk = 'w'; }
    else { t = [c, '-', null, '=', a]; ans = b; unk = 1; }
    let text = '□에 알맞은 수를 구해요.', say = askEq(t), sc = null;
    if (k === 'sA') { text = `구슬이 몇 개 있었는데 ${b}개를 더 받았더니 ${c}개가 되었어요. 처음에 있던 구슬은 몇 개일까요?`; say = `구슬이 몇 개 있었는데 ${counter(b)} 개를 더 받았더니 ${counter(c)} 개가 되었어요. 처음에 있던 구슬은 몇 개일까요?`; sc = '🔮'; }
    if (k === 'sS') { text = `사탕 ${c}개 가운데 몇 개를 먹었더니 ${a}개가 남았어요. 먹은 사탕은 몇 개일까요?`; say = `사탕 ${counter(c)} 개 가운데 몇 개를 먹었더니 ${counter(a)} 개가 남았어요. 먹은 사탕은 몇 개일까요?`; sc = '🍬'; }
    const parts = [a, b];
    return { key: eqStr(t), kind: 'pad', text, say, eq: t, answer: ans, scene: sc ? { type: 'storyIcon', emoji: sc } : null, hint: { type: 'bar', whole: c, parts, unknown: unk }, hintSay: unk === 'w' ? '모르는 수가 전체예요. 두 부분을 더하면 전체가 돼요.' : '모르는 수가 부분이에요. 전체에서 아는 부분을 빼 봐요.', after: readEq(fill(t, ans)) };
  });
};

// ⑯ 곱셈의 의미 (묶어 세기, 몇의 몇 배)
G.mulMean = () => {
  const kinds = shuffle(['cnt', 'cnt', 'grp', 'grp', 'bae', 'bae', 'add', 'add']);
  const items = shuffle([['🍓', '딸기'], ['🍎', '사과'], ['🍪', '쿠키'], ['🐟', '물고기'], ['🌼', '꽃'], ['🍬', '사탕'], ['🧁', '컵케이크']]);
  return uniq(8, (i) => {
    const k = kinds[i], size = rnd(2, 5), n = rnd(2, 5), p = size * n;
    const [e, name] = items[i % items.length];
    const unit = ['🐟'].includes(e) ? '마리' : ['🌼'].includes(e) ? '송이' : '개';
    const scene = { type: 'groups', size, count: n, emoji: e };
    const hint = { type: 'skip', size, count: n };
    if (k === 'cnt') return { key: `cnt${size}x${n}`, kind: 'pad', text: `${name} ${size}${unit}씩 ${n}묶음이 있어요. 모두 몇 ${unit}일까요?`, say: `${name} ${counter(size)} ${unit}씩 ${counter(n)} 묶음이 있어요. 모두 몇 ${unit}일까요?`, eq: [`${size}씩 ${n}묶음`, '→', null], answer: p, scene, hint, hintSay: `${sino(size)}씩 뛰어 세어 봐요.`, after: `${sino(size)}씩 ${counter(n)} 묶음은 ${ida(p)}. ${sino(size)} 곱하기 ${js(n, '은/는')} ${js(p, '과/와')} 같습니다.`, afterText: `${size}씩 ${n}묶음은 ${p} → ${size} × ${n} = ${p}` };
    if (k === 'grp') return { key: `grp${size}x${n}`, kind: 'pad', text: `${name} ${p}${unit}를 ${size}${unit}씩 묶으면 몇 묶음일까요?`, say: `${name} ${counter(p)} ${unit}를 ${counter(size)} ${unit}씩 묶으면 몇 묶음일까요?`, eq: [`${jn(p, '은/는')} ${size}씩`, null, '묶음'], answer: n, scene: { ...scene, loose: true }, hint: { type: 'groupsShow' }, hintSay: `${counter(size)} ${unit}씩 동그라미로 묶어 봐요.`, after: `${js(p, '은/는')} ${sino(size)}씩 ${counter(n)} 묶음이에요.`, afterText: `${jn(p, '은/는')} ${size}씩 ${n}묶음이에요.` };
    if (k === 'bae') return { key: `bae${size}x${n}`, kind: 'pad', text: `${size}의 ${n}배는 얼마일까요?`, say: `${sino(size)}의 ${sino(n)} 배는 얼마일까요?`, eq: [`${size}의 ${n}배`, '=', null], answer: p, scene: { type: 'groups', size, count: n, emoji: '🟦', bae: true }, hint, hintSay: `${sino(size)}의 ${sino(n)} 배는 ${sino(size)}씩 ${counter(n)} 묶음이에요.`, after: `${sino(size)}의 ${sino(n)} 배는 ${ida(p)}. ${sino(size)} 곱하기 ${js(n, '은/는')} ${js(p, '과/와')} 같습니다.`, afterText: `${size}의 ${n}배는 ${p} → ${size} × ${n} = ${p}` };
    const t = [...Array(n).fill(0).flatMap((_, j) => (j ? ['+', size] : [size])), '=', size, '×', null];
    return { key: `add${size}x${n}`, kind: 'pad', text: '덧셈식을 곱셈식으로 나타내요.', say: `${Array(n).fill(sino(size)).join(' 더하기 ')}를 곱셈식으로 나타내요. ${sino(size)} 곱하기 몇일까요?`, eq: t, answer: n, scene, hint: { type: 'groupsShow' }, hintSay: `${js(size, '이/가')} 몇 번 더해졌는지 세어 봐요.`, after: `${Array(n).fill(sino(size)).join(' 더하기 ')}는 ${sino(size)} 곱하기 ${js(n, '과/와')} 같아요.`, afterText: `${Array(n).fill(size).join(' + ')} = ${size} × ${n}` };
  });
};

// ⑰ 곱셈구구 (dan: '2'~'9', '01', 'mix')
export const DANS = ['2', '3', '4', '5', '6', '7', '8', '9', '01', 'mix'];
export const danName = (d) => (d === '01' ? '0·1단' : d === 'mix' ? '섞어서' : `${d}단`);
G.times = (dan = 'mix') => {
  const plates = shuffle([['🍩', '도넛', '개', '접시'], ['🐞', '무당벌레', '마리', '잎'], ['🍙', '주먹밥', '개', '도시락'], ['🌼', '꽃', '송이', '꽃병']]);
  const kinds = dan === '01' ? shuffle(['0', '0', '0', '1', '1', '1', 'n0', 'n1']) : shuffle(['p', 'p', 'p', 'p', 'p', 'p', 'box', 'story']);
  return uniq(8, (i) => {
    const k = kinds[i];
    let d = dan === 'mix' ? rnd(2, 9) : dan === '01' ? (k.endsWith('0') ? 0 : 1) : +dan;
    let m = rnd(1, 9);
    let t, ans, key;
    if (k === 'n0' || k === 'n1') { t = [m, '×', d, '=', null]; ans = m * d; key = eqStr(t); return { key, kind: 'pad', text: '□에 알맞은 수를 넣어요.', say: askEq(t), eq: t, answer: ans, hint: { type: 'array', size: m, count: d }, hintSay: d === 0 ? `${sino(m)}씩 영 묶음은 아무것도 없어요.` : `${sino(m)}씩 한 묶음이에요.`, after: readEq(fill(t, ans)), meta: { d, m } }; }
    if (k === 'box') { if (d * m === 0) return null; t = [d, '×', null, '=', d * m]; ans = m; key = eqStr(t); return { key, kind: 'pad', text: '□에 알맞은 수를 넣어요.', say: askEq(t), eq: t, answer: ans, hint: { type: 'array', size: d, count: m, ask: true }, hintSay: `${sino(d)}씩 몇 번 뛰어 세면 ${js(d * m, '이/가')} 될까요?`, after: readEq(fill(t, ans)), meta: { d, m } }; }
    if (k === 'story') { if (m < 2) return null; const [e, nm, u, pl] = plates[0]; t = [d, '×', m, '=', null]; ans = d * m; return { key: 'st' + eqStr(t), kind: 'pad', text: `${pl} 하나에 ${nm} ${d}${u}씩 있어요. ${pl} ${m}개에는 ${nm}${josa(nm, '이/가').slice(nm.length)} 모두 몇 ${u}일까요?`, say: `${pl} 하나에 ${nm} ${counter(d)} ${u}씩 있어요. ${pl} ${counter(m)} 개에는 ${josa(nm, '이/가')} 모두 몇 ${u}일까요?`, eq: t, answer: ans, scene: { type: 'groups', size: d, count: m, emoji: e }, hint: { type: 'array', size: d, count: m }, hintSay: `${sino(d)}씩 ${counter(m)} 묶음이에요. ${sino(d)}씩 뛰어 세어 봐요.`, after: readEq(fill(t, ans)), meta: { d, m } }; }
    t = [d, '×', m, '=', null]; ans = d * m;
    return { key: eqStr(t), kind: 'pad', text: d === 0 ? '0과 어떤 수의 곱이에요.' : `${d}단 곱셈구구예요.`, say: askEq(t), eq: t, answer: ans, hint: { type: 'array', size: d, count: m }, hintSay: d === 0 ? '영이 몇 번 있어도 영이에요.' : `${sino(d)}씩 ${counter(m)} 번 뛰어 세어 봐요.`, after: readEq(fill(t, ans)), meta: { d, m } };
  });
};

/* ── 단계 목록 ───────────────────────────── */
export const STAGES = [
  { id: 'split', g: 1, sem: '1학기', no: '①', e: '🍪', name: '가르기', desc: '2~9를 두 수로 갈라요', std: '2수01-04' },
  { id: 'join', g: 1, sem: '1학기', no: '②', e: '🧺', name: '모으기', desc: '두 수를 모아요', std: '2수01-04' },
  { id: 'storyAdd', g: 1, sem: '1학기', no: '③', e: '🐥', name: '이야기 덧셈', desc: '더 오면, 모두 몇?', std: '2수01-05' },
  { id: 'storySub', g: 1, sem: '1학기', no: '④', e: '🎈', name: '이야기 뺄셈', desc: '남은 것, 몇 개 더 많을까?', std: '2수01-05' },
  { id: 'equation', g: 1, sem: '1학기', no: '⑤', e: '✏️', name: '식 쓰고 읽기', desc: '덧셈식·뺄셈식, 0의 계산', std: '2수01-05' },
  { id: 'ten', g: 1, sem: '2학기', no: '⑥', e: '🔟', name: '10 만들기', desc: '10 가르기·모으기', std: '2수01-04' },
  { id: 'tenSub', g: 1, sem: '2학기', no: '⑦', e: '🧽', name: '10에서 빼기', desc: '10 - 몇', std: '2수01-06' },
  { id: 'three', g: 1, sem: '2학기', no: '⑧', e: '🎲', name: '세 수의 계산', desc: '앞에서부터 차례로', std: '2수01-08' },
  { id: 'carry', g: 1, sem: '2학기', no: '⑨', e: '🧮', name: '10을 만들어 더하기', desc: '(몇)+(몇)=(십몇)', std: '2수01-06' },
  { id: 'borrow', g: 1, sem: '2학기', no: '⑩', e: '🍬', name: '10에서 빼고 더하기', desc: '(십몇)-(몇)', std: '2수01-06' },
  { id: 'twoDigit', g: 1, sem: '2학기', no: '⑪', e: '🧱', name: '두 자리 수 계산', desc: '받아올림 없는 덧셈·뺄셈', std: '2수01-06' },
  { id: 'add2', g: 2, sem: '덧셈과 뺄셈', no: '①', e: '⬆️', name: '받아올림 덧셈', desc: '낱개 10개 → 십 모형 1개', std: '2수01-06' },
  { id: 'sub2', g: 2, sem: '덧셈과 뺄셈', no: '②', e: '⬇️', name: '받아내림 뺄셈', desc: '십 모형 1개 → 낱개 10개', std: '2수01-06' },
  { id: 'family', g: 2, sem: '덧셈과 뺄셈', no: '③', e: '🔁', name: '덧셈과 뺄셈의 관계', desc: '세 수로 식 바꾸기', std: '2수01-07' },
  { id: 'box', g: 2, sem: '덧셈과 뺄셈', no: '④', e: '📦', name: '□ 구하기', desc: '모르는 수를 □로', std: '2수01-09' },
  { id: 'mulMean', g: 2, sem: '곱셈', no: '⑤', e: '🍡', name: '곱셈의 의미', desc: '묶어 세기, 몇의 몇 배', std: '2수01-10' },
  { id: 'times', g: 2, sem: '곱셈', no: '⑥', e: '✖️', name: '곱셈구구', desc: '2~9단, 0·1단', std: '2수01-11' },
];
export const makeSet = (id, arg) => G[id](arg);
