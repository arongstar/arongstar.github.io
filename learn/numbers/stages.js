// 2학년·4학년이 함께 쓰는 문제 틀: 읽기, 쓰기, 뛰어 세기, 크기 비교, 정해진 문제
import { el, speak, sfx, shuffle, pick, randInt } from '../kit/kit.js';
import { sino } from '../kit/ko.js';
import { runQuiz, opts, nearNumbers, keypad, readingOk, numEl, placeName, bigTable, placeTable } from './lib.js';

export const hasB = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c % 28 > 0; };
export const ieyo = (w) => w + (hasB(w) ? '이에요' : '예요');
export const irago = (w) => w + (hasB(w) ? '이라고' : '라고');
export const eun = (w) => w + (hasB(w) ? '은' : '는');
export const eul = (w) => w + (hasB(w) ? '을' : '를');
/** 수 뒤 조사(읽는 소리 기준) */
export const nj = (n, pair = '은/는') => { const [a, b] = pair.split('/'); return hasB(sino(n)) ? a : b; };

/** 자릿수 L, 0이 섞인 무작위 수 */
export function randNum(L, zero = 0.25) {
  let s = String(randInt(1, 9));
  for (let i = 1; i < L; i++) s += Math.random() < zero ? '0' : String(randInt(1, 9));
  return +s;
}
const big = (n) => numEl(n, { group: String(n).length > 4 ? 4 : 0 });

/* ── 정해진 문제 목록 ───────────────────────────── */
/** list: [{ say, q, body?, answer, choices, label?, good, hint }] */
export function fixedQuiz(title, list, extra) {
  return (ctx) => {
    const qs = typeof list === 'function' ? list() : list;
    runQuiz(ctx.main, { title, n: qs.length, onEnd: ctx.end, gen: (i) => ({ key: i, cls: 'digits', ...qs[i], choices: shuffle(qs[i].choices) }) });
  };
}

/* ── 수 읽기: 보기 고르기 + 한글로 직접 쓰기 ───────────────────────────── */
export function readQuiz({ title, make, n = 8, typeEvery = 3, hint }) {
  return (ctx) => runQuiz(ctx.main, {
    title, n, onEnd: ctx.end,
    gen: (i, used) => {
      let x; let g = 0; do { x = make(i); } while (used.includes(x) && g++ < 20);
      const R = sino(x);
      const wrongs = [...nearNumbers(x, 6), x * 10, Math.floor(x / 10)].filter((m) => m !== x && String(m).length >= 3 && m < 1e13 && (x >= 10000 || m < 10000));
      const choiceVals = opts(x, wrongs, 4);
      const good = `맞아요! ${String(x)}${nj(x)} ${irago(R)} 읽어요.`;
      const typed = typeEvery && i % typeEvery === typeEvery - 1;
      const base = { key: x, body: el('div', { class: 'nb-show' }, big(x)), good };
      if (!typed) {
        return { ...base, say: '이 수를 어떻게 읽을까요? 알맞은 것을 골라요.', q: '이 수를 어떻게 읽을까요?', choices: choiceVals, answer: x, label: (v) => sino(v), cls: 'reading', cols: 1, hint };
      }
      return {
        ...base,
        say: '이 수를 읽는 말을 한글로 써 봐요. 띄어 쓰지 않아도 괜찮아요.',
        q: '읽는 말을 한글로 써 봐요',
        custom: (api) => {
          const inp = el('input', { class: 'nb-input', type: 'text', lang: 'ko', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: '예: 삼천이백', 'aria-label': '읽는 말 쓰기' });
          const go = el('button', { class: 'k-btn star', type: 'button' }, '확인');
          const ans = el('p', { class: 'nb-answer' });
          const submit = () => {
            if (!inp.value.trim()) { inp.focus(); return; }
            if (readingOk(inp.value, x)) { inp.classList.add('good'); go.disabled = true; api.right(go, good); }
            else {
              const t = api.wrong(inp, hint || '높은 자리부터 읽어요. 0인 자리는 읽지 않아요.');
              if (t >= 2) ans.textContent = `정답: ${R}`;
            }
          };
          go.addEventListener('click', submit);
          inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) submit(); });
          const grid = el('div', { class: 'k-choices nb-choices reading', style: { gridTemplateColumns: '1fr' }, hidden: true },
            choiceVals.map((v) => {
              const b = el('button', { class: 'k-choice', type: 'button' }, sino(v));
              b.addEventListener('click', () => {
                if (v === x) { b.classList.add('good'); api.right(b, good); }
                else { b.classList.add('bad'); b.disabled = true; api.wrong(b, hint); }
              });
              return b;
            }));
          const fallback = el('button', { class: 'k-btn small ghost', type: 'button', onclick: () => { typeArea.hidden = true; grid.hidden = false; fallback.hidden = true; } }, '📋 보기에서 고를래요');
          const typeArea = el('div', { class: 'nb-typearea' }, el('div', { class: 'k-row center' }, inp, go), ans);
          setTimeout(() => { if (matchMedia('(pointer: fine)').matches) inp.focus(); }, 400);
          return el('div', {}, typeArea, grid, el('div', { class: 'k-row center' }, fallback));
        },
      };
    },
  });
}

/* ── 수 쓰기: 읽는 말을 보고(듣고) 숫자판으로 ───────────────────────────── */
export function writeQuiz({ title, make, n = 8, max = 4, hint }) {
  return (ctx) => runQuiz(ctx.main, {
    title, n, onEnd: ctx.end,
    gen: (i, used) => {
      let x; let g = 0; do { x = make(i); } while (used.includes(x) && g++ < 20);
      const R = sino(x);
      return {
        key: x,
        say: `${R}! 숫자로 써 봐요.`,
        q: '읽는 말을 듣고 숫자로 써요',
        body: el('button', { type: 'button', class: 'nb-hear wide', onclick: () => speak(R) }, el('span', { 'aria-hidden': 'true' }, '👂'), el('b', {}, R)),
        custom: (api) => {
          const kp = keypad({
            max, group: max > 4 ? 4 : 0,
            onSubmit: (v) => {
              if (v === String(x)) { kp.disp.classList.add('good'); api.right(kp.disp, `맞아요! ${R}, ${x}.`); }
              else {
                const lenHint = v.length !== String(x).length ? `자리 수가 달라요. ${max > 4 ? '네 자리씩 끊어 생각하고, ' : ''}빈 자리에는 0을 써요.` : (hint || '높은 자리부터 차례로 써요.');
                const t = api.wrong(kp.disp, lenHint);
                if (t >= 2) ansEl.replaceChildren('정답: ', big(x));
              }
            },
          });
          const ansEl = el('p', { class: 'nb-answer' });
          return el('div', { class: 'nb-kpwrap' }, kp, ansEl);
        },
      };
    },
  });
}

/* ── 뛰어 세기 ───────────────────────────── */
export const stepName = (s) => {
  if (s >= 1e12) return `${s / 1e12 === 1 ? '1' : s / 1e12}조`;
  if (s >= 1e8) return `${s / 1e8 === 1 ? '1' : s / 1e8}억`;
  if (s >= 1e4) return `${s / 1e4}만`;
  return String(s);
};
export function skipQuiz({ title, steps, start, n = 8 }) {
  return (ctx) => runQuiz(ctx.main, {
    title, n, onEnd: ctx.end,
    gen: (i) => {
      const step = steps[i % steps.length];
      const s0 = start(step);
      const seq = [0, 1, 2, 3, 4].map((k) => s0 + step * k);
      const askStep = i >= n - 2;
      const b = askStep ? -1 : randInt(1, 4);
      const ans = askStep ? step : seq[b];
      const body = el('div', { class: 'nb-skip' }, seq.flatMap((v, j) => [
        j ? el('span', { class: 'nb-hop', 'aria-hidden': 'true' }, askStep ? '?' : `+${stepName(step)}`) : null,
        el('span', { class: 'nb-car' + (j === b ? ' blank' : '') }, j === b ? '?' : big(v)),
      ]));
      if (askStep) {
        const choices = opts(step, steps.filter((x) => x !== step).concat([step * 10, step / 10].filter((x) => x >= 1)), 4);
        return {
          say: '몇씩 뛰어 세었을까요? 어느 자리 숫자가 바뀌는지 봐요.', q: '몇씩 뛰어 세었나요?', body,
          choices, answer: step, label: (v) => `${stepName(v)}씩`, cls: 'digits',
          good: `맞아요! ${sino(step)}씩 뛰어 세었어요.`, hint: '어느 자리 숫자가 1씩 커지는지 봐요.',
        };
      }
      const wrongs = [ans + step, ans - step, ans + step / 10, ans - step / 10, ans + step * 10].filter((x) => x > 0 && Number.isInteger(x));
      return {
        key: ans,
        say: `${sino(step)}씩 뛰어 세어요. 물음표에 들어갈 수는 무엇일까요?`,
        q: `${stepName(step)}씩 뛰어 세어요. ?에 알맞은 수는?`,
        body, choices: opts(ans, wrongs, 4), answer: ans, label: (v) => big(v), cls: 'digits nums',
        good: `맞아요! ${ieyo(sino(ans))}.`,
        hint: `${sino(step)}씩 커져요. ${placeName(Math.round(Math.log10(step)))}의 자리 숫자가 1씩 커져요.`,
      };
    },
  });
}

/* ── 크기 비교 ───────────────────────────── */
function firstDiff(a, b) {
  const s = String(a), t = String(b);
  for (let i = 0; i < s.length; i++) if (s[i] !== t[i]) return s.length - 1 - i;
  return -1;
}
export function compareQuiz({ title, pair, n = 8, table }) {
  return (ctx) => runQuiz(ctx.main, {
    title, n, onEnd: ctx.end,
    gen: (i) => {
      const [a, b] = pair(i);
      const bigger = Math.max(a, b), smaller = Math.min(a, b);
      const sameLen = String(a).length === String(b).length;
      const why = sameLen
        ? `자리 수가 같아요. 높은 자리부터 비교하면 ${placeName(firstDiff(a, b))}의 자리 숫자가 더 큰 ${sino(bigger)}${nj(bigger, '이/가')} 더 커요.`
        : `자리 수가 더 많은 ${sino(bigger)}${nj(bigger, '이/가')} 더 커요.`;
      const tables = table ? el('div', { class: 'nb-cmptables' }, table(a, Math.max(String(a).length, String(b).length)), table(b, Math.max(String(a).length, String(b).length))) : null;
      if (i % 2 === 0) {
        const wantBig = i % 4 === 0;
        return {
          say: `두 수 가운데 ${wantBig ? '더 큰' : '더 작은'} 수를 골라요.`,
          q: `${wantBig ? '더 큰' : '더 작은'} 수를 골라요`,
          body: tables, choices: [a, b], answer: wantBig ? bigger : smaller, cols: 2, cls: 'two digits nums', label: (v) => big(v),
          good: `맞아요! ${why}`, hint: sameLen ? '높은 자리 숫자부터 차례로 비교해요.' : '먼저 자리 수를 세어 봐요.',
        };
      }
      const sym = a > b ? '>' : '<';
      return {
        say: '동그라미 안에 알맞은 기호를 골라요. 벌어진 쪽에 더 큰 수가 있어요.',
        q: '○ 안에 > 와 < 중 알맞은 것은?',
        body: el('div', {}, el('div', { class: 'nb-cmp' }, big(a), el('span', { class: 'nb-circle' }, '○'), big(b)), tables),
        choices: ['>', '<'], answer: sym, cols: 2, cls: 'digits',
        good: `맞아요! ${why}`, hint: '벌어진 입이 큰 수 쪽을 향해요.',
      };
    },
  });
}

export { bigTable, placeTable };
