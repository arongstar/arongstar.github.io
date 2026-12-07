// 1학년: 0~10 세기·읽기·쓰기 → 한글로 쓰기 → 고르기 → 순서·크기 → 50·100까지
import { el, speak, sayButton, cheer, oops, sfx, shuffle, sample, pick, randInt, dots, sleep, toast } from '../kit/kit.js';
import { createTracePad } from '../kit/trace.js';
import { sino, native, counter } from '../kit/ko.js';
import { THINGS, things, tenFrame, tensOnes, runQuiz, opts, numJosa, nearNumbers } from './lib.js';

/* ── 말 다듬기 ───────────────────────────── */
const hasB = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c % 28 > 0; };
const irago = (w) => w + (hasB(w) ? '이라고' : '라고');
const ieyo = (w) => w + (hasB(w) ? '이에요' : '예요');
const eul = (w) => w + (hasB(w) ? '을' : '를');
const eun = (w) => w + (hasB(w) ? '은' : '는');
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const things4 = (n, i) => THINGS[(n * 5 + i * 3 + 2) % THINGS.length];
/** 물건 세는 말: 사과 세 개 */
const countSay = (th, n) => `${th.name} ${counter(n)} ${th.unit}`;

function padSize() {
  const w = document.documentElement.clientWidth || innerWidth;
  if (w >= 1600) return 380;
  if (w >= 1000) return 330;
  return Math.max(220, Math.min(320, w - 90));
}
const head = (title, total, now) => el('div', { class: 'nb-qhead' }, el('h2', { class: 'k-h nb-qtitle' }, title), dots(total, now, now));

/* ── 1. 수 알기(세기 + 읽기 + 쓰기) ───────────────────────────── */
function learnStage(nums, title) {
  return (ctx) => {
    const { main } = ctx;
    let k = 0;
    const show = () => {
      const n = nums[k];
      const th = things4(n, k);
      const S = sino(n), N = n ? native(n) : '';

      // ① 세어 봐요
      const readCard = el('section', { class: 'k-card nb-readcard' });
      let countArea;
      const sayDone = () => {
        readCard.classList.remove('k-pop'); void readCard.offsetWidth; readCard.classList.add('k-pop', 'lit');
        if (n === 0) speak(`접시에 아무것도 없어요. 아무것도 없으면 영이에요. 숫자로는 이렇게 써요.`);
        else speak(`${countSay(th, n)}! ${numJosa(n)} ${S}, 또는 ${irago(N)} 읽어요.`);
      };
      if (n === 0) {
        countArea = el('button', { type: 'button', class: 'nb-plate', 'aria-label': '빈 접시', onclick: () => { sfx.pop(); sayDone(); } }, el('span', { 'aria-hidden': 'true' }, '🍽️'));
      } else {
        countArea = things(n, th, { tap: true, onCount: (c, all) => { if (all) setTimeout(sayDone, 700); } });
      }
      const countCard = el('section', { class: 'k-card nb-countcard' },
        el('h3', { class: 'nb-step' }, el('span', { class: 'nb-stepno' }, '1'), n === 0 ? '접시를 봐요' : '하나씩 눌러 세어요', sayButton(() => instr)),
        countArea,
        n ? el('button', { class: 'k-btn small ghost', type: 'button', onclick: () => countArea.reset() }, '🔁 다시 세기') : null);

      // ② 읽어 봐요
      readCard.append(
        el('h3', { class: 'nb-step' }, el('span', { class: 'nb-stepno' }, '2'), '읽어 봐요'),
        el('div', { class: 'nb-readrow' },
          el('button', { type: 'button', class: 'nb-digit', 'aria-label': `숫자 ${n}`, onclick: () => speak(n ? `${S}, ${N}` : S) }, String(n)),
          tenFrame(n)),
        el('div', { class: 'nb-words' },
          el('span', { class: 'nb-wnum', 'aria-hidden': 'true' }, String(n)),
          el('span', { class: 'nb-dash', 'aria-hidden': 'true' }, '—'),
          el('button', { type: 'button', class: 'nb-word sino', onclick: () => speak(S) }, el('b', {}, S), el('small', {}, '일·이·삼')),
          n ? el('span', { class: 'nb-dash', 'aria-hidden': 'true' }, '—') : null,
          n ? el('button', { type: 'button', class: 'nb-word native', onclick: () => speak(N) }, el('b', {}, N), el('small', {}, '하나·둘·셋')) : null));

      // ③ 써 봐요
      const sz = padSize();
      const chars = String(n).split('');
      let doneCount = 0;
      const pads = chars.map((ch) => createTracePad({
        text: ch, size: chars.length > 1 ? Math.round(sz * 0.62) : sz,
        onStroke: (i, ok, why) => { if (!ok && why) speak(why); },
        onDone: () => {
          doneCount++;
          if (doneCount >= pads.length) {
            cheer(writeCard, { sayText: `${S}, ${n} 잘 썼어요!` });
            nextBtn.classList.add('nb-glow');
          } else speak('잘했어요. 옆 칸도 써 봐요.');
        },
      }));
      const writeCard = el('section', { class: 'k-card nb-writecard' },
        el('h3', { class: 'nb-step' }, el('span', { class: 'nb-stepno' }, '3'), '숫자를 써 봐요', sayButton('빨간 점에서 시작해서 노란 길을 따라 써요.')),
        el('div', { class: 'nb-pads' }, pads.map((p) => p.el)),
        el('div', { class: 'k-row center' },
          el('button', { class: 'k-btn small', type: 'button', onclick: async () => { for (const p of pads) await p.demo(); } }, '👀 쓰는 순서'),
          el('button', { class: 'k-btn small', type: 'button', onclick: () => { pads.forEach((p) => p.clear()); doneCount = 0; } }, '🧽 지우기')));

      const prevBtn = k > 0 ? el('button', { class: 'k-btn', type: 'button', onclick: () => { k--; show(); } }, '⬅ 앞 수') : null;
      const nextBtn = el('button', { class: 'k-btn star', type: 'button', onclick: () => { if (k < nums.length - 1) { k++; show(); } else ctx.learned(`${title}, 다 배웠어요!`); } }, k < nums.length - 1 ? '다음 수 ➜' : '다 했어요 ✔');

      const instr = n === 0 ? '접시를 눌러 봐요. 접시에 무엇이 있나요?' : `${eul(th.name)} 하나씩 눌러서 세어 봐요.`;
      main.replaceChildren(
        head(title, nums.length, k),
        el('div', { class: 'nb-learn' }, el('div', { class: 'nb-col' }, countCard, readCard), writeCard),
        el('div', { class: 'k-row center nb-nav' }, prevBtn, nextBtn));
      window.scrollTo(0, 0);
      setTimeout(() => speak(instr), 300);
    };
    show();
  };
}

/* ── 2. 한글로 쓰기 ───────────────────────────── */
function wordPadDims(word) {
  const L = [...word].length;
  const vw = document.documentElement.clientWidth || innerWidth;
  const avail = vw < 900 ? vw - 84 : Math.min(640, vw * 0.55 - 80);
  const h = Math.round(Math.max(130, Math.min(vw >= 1600 ? 300 : 250, (avail / L) * 0.98)));
  const w = Math.round(Math.min(avail, Math.max(h, h * L * 0.98)));
  return { width: w, height: h };
}
function writeStage(kind) {
  const isS = kind === 'sino';
  const title = isS ? '일·이·삼 쓰기' : '하나·둘·셋 쓰기';
  return (ctx) => runQuiz(ctx.main, {
    title, n: 10, onEnd: ctx.end,
    gen: (i) => {
      const n = i + 1;
      const w = isS ? sino(n) : native(n);
      const th = things4(n, 1);
      return {
        key: n,
        say: `${numJosa(n)} ${w}! 흐린 글씨 위에 ${eul(w)} 따라 써 봐요. 다 쓰면 다 썼어요 단추를 눌러요.`,
        q: el('span', {}, `‘${w}’${hasB(w) ? '을' : '를'} 따라 써요`),
        custom: (api) => {
          const pad = createTracePad({ text: w, ...wordPadDims(w) });
          const ok = el('button', { class: 'k-btn star', type: 'button' }, '✅ 다 썼어요');
          ok.addEventListener('click', () => {
            if (pad.isEmpty()) { toast('먼저 써 봐요 ✏️'); speak('손가락으로 흐린 글씨 위를 따라 써 봐요.'); return; }
            const r = pad.check();
            if (r.score >= 1) { ok.disabled = true; api.right(ok, r.score >= 3 ? `${w}, 아주 반듯하게 썼어요!` : `${w}, 잘 썼어요!`); }
            else api.wrong(ok, '흐린 글씨 위를 꼭꼭 눌러 따라 써 봐요.');
          });
          return el('div', { class: 'nb-write' },
            el('div', { class: 'nb-wpic' },
              el('div', { class: 'nb-digit small' }, String(n)),
              things(n, th, { per: 5 }),
              el('button', { type: 'button', class: 'nb-word ' + kind, onclick: () => speak(w) }, el('b', {}, w), el('small', {}, '🔊 듣기'))),
            el('div', { class: 'nb-wpad' }, pad.el,
              el('div', { class: 'k-row center' },
                el('button', { class: 'k-btn small', type: 'button', onclick: () => pad.demo() }, '👀 보기'),
                el('button', { class: 'k-btn small', type: 'button', onclick: () => pad.undo() }, '↩ 한 획'),
                el('button', { class: 'k-btn small', type: 'button', onclick: () => pad.clear() }, '🧽 지우기'),
                ok)));
        },
      };
    },
  });
}

/* ── 2-3. 글자 조각 맞추기 ───────────────────────────── */
const BUILD_WORDS = [[1, '하나'], [5, '다섯'], [6, '여섯'], [7, '일곱'], [8, '여덟'], [9, '아홉']];
const BUILD_TENS = [[20, '스물'], [30, '서른'], [40, '마흔'], [20, '이십'], [30, '삼십'], [40, '사십']];
const LOOKALIKE = { 하: ['허', '아'], 나: ['너', '다'], 다: ['따', '타'], 섯: ['섣', '셋'], 여: ['어', '요'], 일: ['알', '얼'], 곱: ['곰', '굽'], 덟: ['덜', '덥'], 아: ['어', '야'], 홉: ['홈', '흡'], 스: ['수', '시'], 물: ['불', '울'], 서: ['사', '세'], 른: ['를', '늘'], 마: ['머', '모'], 흔: ['훈', '혼'], 이: ['아', '오'], 삼: ['상', '섬'], 사: ['서', '시'], 십: ['심', '실'] };
function buildStage(ctx) {
  const order = [...sample(BUILD_WORDS, 6), ...sample(BUILD_TENS, 2)];
  runQuiz(ctx.main, {
    title: '글자 조각 맞추기', n: order.length, onEnd: ctx.end,
    gen: (i) => {
      const [n, w] = order[i];
      const syl = [...w];
      const pool = new Set();
      syl.forEach((s) => (LOOKALIKE[s] || []).forEach((x) => pool.add(x)));
      BUILD_WORDS.concat(BUILD_TENS).forEach(([, x]) => [...x].forEach((s) => pool.add(s)));
      syl.forEach((s) => pool.delete(s));
      const extra = sample([...new Set(syl.flatMap((s) => LOOKALIKE[s] || []))].filter((x) => !syl.includes(x)), 2);
      while (extra.length < 4) { const x = pick([...pool]); if (!extra.includes(x)) extra.push(x); }
      const tiles = shuffle([...syl, ...extra]);
      const isTen = n >= 20;
      const th = things4(n, 2);
      return {
        key: w,
        say: `${w}! 글자 조각을 골라서 ${eul(w)} 만들어 봐요.`,
        q: '글자 조각으로 낱말을 만들어요',
        custom: (api) => {
          const slots = syl.map(() => el('button', { type: 'button', class: 'nb-slot', 'aria-label': '빈칸' }));
          const slotRow = el('div', { class: 'nb-slots' }, slots);
          const filled = syl.map(() => null);
          const tileBtns = tiles.map((t) => {
            const b = el('button', { type: 'button', class: 'nb-ttile' }, t);
            b.addEventListener('click', () => {
              const j = filled.indexOf(null);
              if (j < 0 || b.disabled) return;
              sfx.tap(); speak(t);
              filled[j] = b; b.disabled = true; slots[j].textContent = t; slots[j].classList.add('full');
              if (!filled.includes(null)) check();
            });
            return b;
          });
          slots.forEach((s, j) => s.addEventListener('click', () => {
            if (!filled[j]) return;
            filled[j].disabled = false; filled[j] = null; s.textContent = ''; s.classList.remove('full');
          }));
          const check = () => {
            const made = filled.map((b) => b.textContent).join('');
            if (made === w) { slotRow.classList.add('good'); api.right(slotRow, `${w}! 잘 만들었어요.`); }
            else {
              api.wrong(slotRow, `${w}. 소리를 잘 듣고 다시 만들어 봐요.`);
              setTimeout(() => filled.forEach((b, j) => { if (b && b.textContent !== syl[j]) { b.disabled = false; filled[j] = null; slots[j].textContent = ''; slots[j].classList.remove('full'); } }), 700);
            }
          };
          return el('div', { class: 'nb-build' },
            el('div', { class: 'nb-bpic' },
              el('div', { class: 'nb-digit small' }, String(n)),
              isTen ? tensOnes(n / 10, 0) : things(n, th, { per: 5 }),
              el('button', { type: 'button', class: 'k-btn small', onclick: () => speak(w) }, '🔊 다시 듣기')),
            el('div', { class: 'nb-bwork' }, slotRow, el('div', { class: 'nb-ttiles' }, tileBtns)));
        },
      };
    },
  });
}

/* ── 3. 세어 보고 고르기 ───────────────────────────── */
function countQuiz(ctx) {
  let last = 0;
  runQuiz(ctx.main, {
    title: '세어 보고 고르기', n: 8, onEnd: ctx.end,
    gen: (i) => {
      let n; do { n = i < 3 ? randInt(1, 5) : randInt(3, 10); } while (n === last); last = n;
      const th = pick(THINGS);
      return {
        say: `${eun(th.name)} 모두 몇 ${th.unit}일까요? 하나씩 눌러서 세어 봐도 돼요.`,
        q: `${eun(th.name)} 모두 몇 ${th.unit}일까요?`,
        body: things(n, th, { tap: true, per: pick([3, 4, 5]) }),
        choices: opts(n, [n - 2, n - 1, n + 1, n + 2].filter((x) => x >= 1 && x <= 10)),
        answer: n,
        cls: 'digits',
        good: `맞아요! ${countSay(th, n)}.`,
        hint: '하나씩 눌러서 세어 봐요.',
      };
    },
  });
}
const CONFUSE = { 1: [7], 7: [1, 8], 6: [8], 8: [6, 7], 2: [3], 3: [2, 4], 4: [3], 5: [6], 9: [10], 10: [9], 0: [1] };
function hearQuiz(ctx) {
  const ns = [...sample(range(1, 10), 7), pick([0, 10])];
  runQuiz(ctx.main, {
    title: '듣고 고르기', n: 8, onEnd: ctx.end,
    gen: (i) => {
      const n = ns[i];
      const useN = n !== 0 && i % 2 === 0;
      const w = useN ? native(n) : sino(n);
      return {
        say: `잘 들어 봐요. ${w}! ${w}${hasB(w) ? '은' : '는'} 어떤 수일까요?`,
        q: '잘 듣고 알맞은 수를 골라요',
        body: el('button', { type: 'button', class: 'nb-hear', onclick: () => speak(w) }, el('span', { 'aria-hidden': 'true' }, '👂'), el('b', {}, w), el('small', {}, useN ? '하나·둘·셋으로 읽었어요' : '일·이·삼으로 읽었어요')),
        choices: opts(n, [...(CONFUSE[n] || []), n - 1, n + 1, n + 2].filter((x) => x >= 0 && x <= 10)),
        answer: n,
        cls: 'digits',
        good: `맞아요! ${w}, ${n}.`,
        hint: `${w}. 손가락으로 하나씩 세어 봐요.`,
      };
    },
  });
}
const MATCH_KINDS = ['ds', 'dn', 'sn', 'ds', 'dn', 'sn'];
const LBL = { d: (n) => String(n), s: (n) => sino(n), n: (n) => native(n) };
const KIND_NAME = { ds: '숫자와 일·이·삼', dn: '숫자와 하나·둘·셋', sn: '일·이·삼과 하나·둘·셋' };
function matchQuiz(ctx) {
  runQuiz(ctx.main, {
    title: '짝 맞추기', n: MATCH_KINDS.length, onEnd: ctx.end,
    gen: (i) => {
      const kind = MATCH_KINDS[i];
      const nums = sample(range(1, 10), 4);
      return {
        key: i,
        say: `${KIND_NAME[kind]}${kind === 'sn' ? '을' : '를'} 짝지어요. 왼쪽에서 하나, 오른쪽에서 하나를 눌러요.`,
        q: `${KIND_NAME[kind]} 짝 짓기`,
        custom: (api) => {
          let sel = null, matched = 0;
          const L = nums.map((n) => ({ n, side: 0, t: LBL[kind[0]](n) }));
          const R = shuffle(nums).map((n) => ({ n, side: 1, t: LBL[kind[1]](n) }));
          const mk = (o) => {
            const b = el('button', { type: 'button', class: 'nb-mcard' + (kind[o.side] === 'd' ? ' d' : '') }, o.t);
            b.addEventListener('click', () => {
              if (b.classList.contains('matched')) return;
              if (kind[o.side] === 'd') sfx.tap(); else speak(o.t);
              if (!sel || sel.o.side === o.side) { sel?.b.classList.remove('sel'); sel = { o, b }; b.classList.add('sel'); return; }
              if (sel.o.n === o.n) {
                const c = 'm' + matched;
                [sel.b, b].forEach((x) => { x.classList.remove('sel'); x.classList.add('matched', c); x.disabled = true; });
                matched++; sel = null; sfx.good();
                if (matched === nums.length) api.right(box, '모두 짝을 맞췄어요!');
              } else {
                const a = sel.b; a.classList.remove('sel'); sel = null;
                api.wrong(b, '소리 내어 읽어 보고 다시 짝을 찾아요.');
                a.classList.add('k-shake'); setTimeout(() => a.classList.remove('k-shake'), 450);
              }
            });
            return b;
          };
          const box = el('div', { class: 'nb-match' }, el('div', { class: 'nb-mcol' }, L.map(mk)), el('div', { class: 'nb-mlines', 'aria-hidden': 'true' }, '↔'), el('div', { class: 'nb-mcol' }, R.map(mk)));
          return box;
        },
      };
    },
  });
}

/* ── 4. 수의 순서와 크기 ───────────────────────────── */
function train(seq, blank) {
  return el('div', { class: 'nb-train', 'aria-label': '수 기차' },
    el('span', { class: 'nb-engine', 'aria-hidden': 'true' }, '🚂'),
    seq.map((v, j) => el('span', { class: 'nb-car' + (j === blank ? ' blank' : '') }, j === blank ? '?' : String(v))));
}
function orderQuiz(ctx) {
  runQuiz(ctx.main, {
    title: '수의 순서', n: 8, onEnd: ctx.end,
    gen: (i) => {
      const max = i < 4 ? 10 : 20, desc = i >= 6;
      const s = randInt(i < 4 ? 1 : 6, max - 4);
      let seq = range(s, s + 4);
      if (desc) seq = seq.reverse();
      const b = randInt(1, 4);
      const ans = seq[b];
      return {
        say: (desc ? '거꾸로 세어요. ' : '') + seq.map((v, j) => (j === b ? '빈칸' : sino(v))).join(', ') + '. 물음표에 들어갈 수는 무엇일까요?',
        q: desc ? '거꾸로 세어요. ?에 알맞은 수는?' : '?에 들어갈 수는 무엇일까요?',
        body: train(seq, b),
        choices: opts(ans, [ans - 1, ans + 1, ans + 2, ans - 2, ans + 10].filter((x) => x >= 0 && x <= 20 && x !== ans)),
        answer: ans,
        cls: 'digits',
        good: `맞아요! ${seq.map((v) => sino(v)).join(', ')}.`,
        hint: desc ? '하나씩 작아져요. 거꾸로 세어 봐요.' : '하나씩 커져요. 앞에서부터 세어 봐요.',
      };
    },
  });
}
function moreLessQuiz(ctx) {
  runQuiz(ctx.main, {
    title: '하나 더, 하나 덜', n: 8, onEnd: ctx.end,
    gen: (i) => {
      const more = i % 2 === 0;
      if (i < 6) {
        const n = more ? randInt(1, 9) : randInt(2, 10);
        const th = pick(THINGS);
        const ans = more ? n + 1 : n - 1;
        const pic = things(n, th, { per: 5 });
        if (more) pic.append(el('span', { class: 'nb-thing ghost' }, el('span', { class: 'e' }, th.e), el('span', { class: 'nb-plus' }, '+1')));
        else pic.lastChild?.classList.add('gone');
        return {
          say: `${countSay(th, n)}가 있어요. ${more ? '하나 더 있으면' : '하나 덜 있으면'} 몇 ${th.unit}일까요?`,
          q: `${th.e} ${n}${th.unit}에서 ${more ? '하나 더' : '하나 덜'} 있으면?`,
          body: pic,
          choices: opts(ans, [n, ans + 1, ans - 1, ans + 2].filter((x) => x >= 0 && x <= 11 && x !== ans)),
          answer: ans, cls: 'digits',
          good: `맞아요! ${native(n)}에서 ${more ? '하나 더' : '하나 덜'} 있으면 ${ieyo(native(ans))}.`,
          hint: more ? '하나를 더 세어 봐요.' : '하나를 빼고 세어 봐요.',
        };
      }
      const n = randInt(11, 19), ans = more ? n + 1 : n - 1;
      return {
        say: `${n}보다 1 ${more ? '큰' : '작은'} 수는 무엇일까요?`,
        q: `${n}보다 1 ${more ? '큰' : '작은'} 수는?`,
        body: el('div', { class: 'nb-numline' }, el('span', { class: 'nb-car' + (more ? '' : ' blank') }, more ? String(n) : '?'), el('span', { class: 'nb-arrow' }, '➜'), el('span', { class: 'nb-car' + (more ? ' blank' : '') }, more ? '?' : String(n))),
        choices: opts(ans, [n, ans + 1, ans - 1, ans + 10, ans - 10].filter((x) => x > 0 && x !== ans)),
        answer: ans, cls: 'digits',
        good: `맞아요! ${n}보다 1 ${more ? '큰' : '작은'} 수는 ${ieyo(sino(ans))}.`,
        hint: more ? '바로 다음 수예요.' : '바로 앞의 수예요.',
      };
    },
  });
}
function compareQuiz(ctx) {
  runQuiz(ctx.main, {
    title: '어느 쪽이 클까요', n: 8, onEnd: ctx.end,
    gen: (i) => {
      const big = i % 2 === 0;
      if (i < 4) {
        const a = randInt(2, 10); let b; do { b = randInt(1, 10); } while (Math.abs(a - b) < 1);
        const th = pick(THINGS);
        const ans = big ? Math.max(a, b) : Math.min(a, b);
        const q = big ? '어느 쪽이 더 많을까요?' : '어느 쪽이 더 적을까요?';
        return {
          say: `${q} 더 ${big ? '많은' : '적은'} 쪽을 눌러요.`, q,
          choices: [a, b], answer: ans, cols: 2, cls: 'two',
          label: (v) => things(v, th, { per: 5 }),
          good: `맞아요! ${countSay(th, Math.max(a, b))}가 ${countSay(th, Math.min(a, b)).replace(th.name + ' ', '')}보다 많아요.`,
          hint: '하나씩 짝지어 보면 남는 쪽이 더 많아요.',
        };
      }
      const a = randInt(10, 50); let b; do { b = i < 6 ? randInt(Math.floor(a / 10) * 10, Math.floor(a / 10) * 10 + 9) : randInt(10, 50); } while (b === a || b > 50);
      const ans = big ? Math.max(a, b) : Math.min(a, b);
      return {
        say: `${big ? '더 큰' : '더 작은'} 수를 골라요.`,
        q: `${big ? '더 큰' : '더 작은'} 수를 골라요`,
        choices: [a, b], answer: ans, cols: 2, cls: 'two digits',
        good: `맞아요! ${eun(sino(Math.max(a, b)))} ${sino(Math.min(a, b))}보다 커요.`,
        hint: '10개씩 묶음의 수를 먼저 비교하고, 같으면 낱개를 비교해요.',
      };
    },
  });
}

/* ── 5. 50까지, 100까지 ───────────────────────────── */
function tensQuiz(ctx) {
  runQuiz(ctx.main, {
    title: '10개씩 묶어 세기', n: 8, onEnd: ctx.end,
    gen: (i) => {
      const t = i < 6 ? randInt(1, 4) : randInt(5, 9), o = randInt(i < 6 ? 0 : 1, 9);
      const n = t * 10 + o;
      const sayTO = `열 개씩 묶음 ${counter(t)} 개${o ? `와 낱개 ${counter(o)} 개` : ''}`;
      const goodSay = `맞아요! ${sayTO}는 ${ieyo(sino(n))}.`;
      const type = i % 3;
      if (type === 1) {
        return {
          say: `${numJosa(n, '은/는')} 열 개씩 묶음이 몇 개이고 낱개가 몇 개일까요? 열 개씩 묶음의 수를 골라요.`,
          q: el('span', {}, el('b', { class: 'nb-inline-num' }, String(n)), '에서 10개씩 묶음은 몇 개?'),
          choices: opts(t, [t - 1, t + 1, o, t + 2].filter((x) => x >= 0 && x <= 9 && x !== t)),
          answer: t, cls: 'digits', label: (v) => `${v}묶음`,
          good: `맞아요! ${numJosa(n)} ${sayTO}예요.`,
          hint: '앞의 숫자가 10개씩 묶음의 수예요.',
        };
      }
      return {
        say: type === 0 ? '모두 몇일까요? 열 개씩 묶음과 낱개를 세어 봐요.' : `${sayTO}는 얼마일까요?`,
        q: type === 0 ? '모두 몇일까요?' : `10개씩 묶음 ${t}개와 낱개 ${o}개는?`,
        body: type === 0 ? tensOnes(t, o) : el('div', { class: 'nb-tobox' }, el('span', {}, `📦 10개씩 묶음 ${t}개`), el('span', {}, `🧩 낱개 ${o}개`)),
        choices: opts(n, [o * 10 + t, n + 10, n - 10, n + 1, n - 1].filter((x) => x >= 10 && x < 100 && x !== n)),
        answer: n, cls: 'digits', good: goodSay,
        hint: '10개씩 묶음의 수를 앞에, 낱개의 수를 뒤에 써요.',
      };
    },
  });
}

function tensReadStage(ctx) {
  const { main } = ctx;
  const rows = range(1, 10).map((t) => {
    const n = t * 10;
    const r = el('button', { type: 'button', class: 'nb-trow', onclick: () => speak(n < 100 ? `${sino(n)}, ${native(n)}` : '백') },
      el('span', { class: 'nb-trods' }, tensOnes(t, 0)),
      el('b', { class: 'nb-tnum' }, String(n)),
      el('span', { class: 'nb-word sino' }, el('b', {}, sino(n))),
      n < 100 ? el('span', { class: 'nb-word native' }, el('b', {}, native(n))) : el('span', { class: 'nb-word none' }, el('small', {}, '99 다음 수')));
    return r;
  });
  main.replaceChildren(
    el('div', { class: 'nb-qhead' }, el('h2', { class: 'k-h nb-qtitle' }, '몇십 읽기'), el('p', { class: 'k-sub' }, '줄을 누르면 읽어 줘요. 10개씩 묶음이 하나 늘 때마다 10씩 커져요.')),
    el('section', { class: 'k-card nb-ttable' },
      el('div', { class: 'nb-thead' }, el('span', {}, '10개씩 묶음'), el('span', {}, '수'), el('span', {}, '일·이·삼'), el('span', {}, '하나·둘·셋')),
      rows),
    el('div', { class: 'k-row center nb-nav' }, el('button', { class: 'k-btn star', type: 'button', onclick: () => tensReadQuiz(ctx) }, '🎯 문제 풀기 ➜')));
  setTimeout(() => speak('열 개씩 묶음이 하나면 십, 또는 열이에요. 둘이면 이십, 또는 스물이에요. 줄을 눌러서 들어 봐요.'), 300);
}
function pairLabel(n) { return el('span', { class: 'nb-pair' }, el('b', {}, sino(n)), el('i', {}, '·'), el('b', {}, native(n))); }
function tensReadQuiz(ctx) {
  const tensOrder = sample(range(1, 9), 5);
  runQuiz(ctx.main, {
    title: '몇십·몇십몇 읽기', n: 8, onEnd: ctx.end,
    gen: (i) => {
      if (i < 2) {
        const t = tensOrder[i], n = t * 10;
        return {
          say: '열 개씩 묶음을 세어 봐요. 모두 몇일까요?', q: '모두 몇일까요?', body: tensOnes(t, 0),
          choices: opts(n, range(1, 9).map((x) => x * 10).filter((x) => Math.abs(x - n) <= 20)), answer: n, cls: 'digits',
          good: `맞아요! ${sino(n)}, ${native(n)}.`, hint: '열, 스물, 서른… 하고 세어 봐요.',
        };
      }
      if (i < 4) {
        const n = tensOrder[i] * 10;
        return {
          say: `${numJosa(n)} 하나, 둘, 셋처럼 읽으면 무엇일까요?`,
          q: el('span', {}, el('b', { class: 'nb-inline-num' }, String(n)), '을 하나·둘·셋처럼 읽으면?'),
          choices: opts(native(n), range(1, 9).map((x) => native(x * 10))), answer: native(n),
          good: `맞아요! ${numJosa(n)} ${ieyo(native(n))}.`, hint: '열, 스물, 서른, 마흔, 쉰, 예순, 일흔, 여든, 아흔.',
        };
      }
      if (i === 4) {
        const n = tensOrder[4] * 10, w = native(n);
        return {
          say: `${w}! ${w}${hasB(w) ? '은' : '는'} 몇일까요?`, q: el('span', {}, el('b', { class: 'nb-inline-word' }, w), '은 몇일까요?'),
          body: el('button', { type: 'button', class: 'nb-hear', onclick: () => speak(w) }, el('span', { 'aria-hidden': 'true' }, '👂'), el('b', {}, w)),
          choices: opts(n, range(1, 9).map((x) => x * 10)), answer: n, cls: 'digits',
          good: `맞아요! ${w}${hasB(w) ? '은' : '는'} ${ieyo(sino(n))}.`, hint: '열, 스물, 서른… 하고 세어 봐요.',
        };
      }
      if (i === 7) {
        return {
          say: '구십구 다음의 수는 무엇일까요?', q: '99 다음의 수는?', body: el('div', { class: 'nb-numline' }, el('span', { class: 'nb-car' }, '98'), el('span', { class: 'nb-car' }, '99'), el('span', { class: 'nb-car blank' }, '?')),
          choices: [100, 90, 98, 101].sort(() => Math.random() - 0.5), answer: 100, cls: 'digits',
          good: '맞아요! 구십구 다음의 수는 백이에요. 100이라고 써요.', hint: '99보다 1 큰 수예요.',
        };
      }
      let n; do { n = randInt(11, 99); } while (n % 10 === 0);
      return {
        say: `${numJosa(n, '을/를')} 어떻게 읽을까요? 두 가지로 읽는 말을 골라요.`,
        q: el('span', {}, el('b', { class: 'nb-inline-num' }, String(n)), numJosa(n, '을/를').slice(String(n).length) + ' 어떻게 읽을까요?'),
        choices: opts(n, nearNumbers(n, 5).filter((x) => x % 10 && x < 100)), answer: n, label: pairLabel, cols: 1, cls: 'pairs',
        good: `맞아요! ${sino(n)}, ${native(n)}.`, hint: '앞의 숫자는 몇십, 뒤의 숫자는 낱개예요.',
      };
    },
  });
}

/* 1~100 수 배열표 */
function chart(opts2 = {}) {
  const g = el('div', { class: 'nb-chart' + (opts2.small ? ' small' : '') });
  for (let n = 1; n <= 100; n++) {
    const hidden = opts2.hide?.has(n), target = n === opts2.target;
    const c = el(opts2.tap ? 'button' : 'span', { class: 'nb-cell' + (hidden ? ' hid' : '') + (target ? ' target' : ''), type: opts2.tap ? 'button' : null, dataset: { n } }, target ? '?' : hidden ? '' : String(n));
    if (opts2.tap) c.addEventListener('click', () => { opts2.tap(n, c); });
    g.append(c);
  }
  return g;
}
const PATTERNS = [
  { e: '🔟', t: '몇십', f: (n) => n % 10 === 0, say: '맨 오른쪽 줄은 십, 이십, 삼십… 몇십이에요. 아래로 한 칸 내려가면 10씩 커져요.' },
  { e: '5️⃣', t: '끝이 5인 수', f: (n) => n % 10 === 5, say: '끝자리가 5인 수예요. 위에서 아래로 10씩 커져요. 오, 십오, 이십오, 삼십오.' },
  { e: '➡️', t: '30부터 40까지', f: (n) => n >= 31 && n <= 40, say: '한 줄을 오른쪽으로 가면 1씩 커져요. 삼십일, 삼십이, 삼십삼… 사십.' },
  { e: '👫', t: '짝수', f: (n) => n % 2 === 0, say: '둘씩 짝을 지을 수 있는 수를 짝수라고 해요. 이, 사, 육, 팔, 십. 끝자리가 0, 2, 4, 6, 8이에요.' },
  { e: '1️⃣', t: '홀수', f: (n) => n % 2 === 1, say: '둘씩 짝을 지으면 하나가 남는 수를 홀수라고 해요. 일, 삼, 오, 칠, 구. 끝자리가 1, 3, 5, 7, 9예요.' },
];
function chartStage(ctx) {
  const { main } = ctx;
  let g;
  const paint = (f) => g.querySelectorAll('.nb-cell').forEach((c) => c.classList.toggle('pat', !!f && f(+c.dataset.n)));
  g = chart({ tap: (n, c) => { sfx.tap(); g.querySelectorAll('.on').forEach((x) => x.classList.remove('on')); c.classList.add('on'); speak(n < 100 ? `${sino(n)}, ${native(n)}` : '백'); } });
  main.replaceChildren(
    el('div', { class: 'nb-qhead' }, el('h2', { class: 'k-h nb-qtitle' }, '100까지 수 배열표'), el('p', { class: 'k-sub' }, '수를 누르면 읽어 줘요. 아래 단추로 규칙을 찾아봐요.')),
    el('div', { class: 'nb-chartwrap' },
      el('section', { class: 'k-card nb-chartcard' }, g),
      el('section', { class: 'k-card nb-patterns' },
        el('h3', { class: 'nb-step' }, '🔎 규칙 찾기'),
        PATTERNS.map((p) => el('button', { class: 'k-btn small', type: 'button', onclick: () => { paint(p.f); speak(p.say); } }, `${p.e} ${p.t}`)),
        el('button', { class: 'k-btn small ghost', type: 'button', onclick: () => paint(null) }, '🧹 지우기'),
        el('hr'),
        el('button', { class: 'k-btn star', type: 'button', onclick: () => chartQuiz(ctx) }, '🔍 숨은 수 찾기 ➜'))));
  setTimeout(() => speak('1부터 100까지 수 배열표예요. 수를 누르면 읽어 줘요. 오른쪽으로 가면 1씩, 아래로 가면 10씩 커져요.'), 300);
}
function chartQuiz(ctx) {
  runQuiz(ctx.main, {
    title: '숨은 수 찾기', n: 6, onEnd: ctx.end,
    gen: (i, used) => {
      let t; do { t = randInt(12, 99); } while (used.includes(t) || t % 10 === 0 && i < 2);
      const hide = new Set(sample(range(1, 100), 14));
      [t - 1, t + 1, t - 10, t + 10].forEach((x) => hide.delete(x));
      hide.delete(t);
      const near = [t - 1, t + 1, t - 10, t + 10, t + 11, t - 9].filter((x) => x >= 1 && x <= 100);
      return {
        key: t,
        say: '노란 물음표 자리에 들어갈 수는 무엇일까요? 옆의 수와 위아래 수를 봐요.',
        q: '노란 ? 자리에 들어갈 수는?',
        body: chart({ hide, target: t, small: true }),
        choices: opts(t, near), answer: t, cls: 'digits',
        good: `맞아요! ${ieyo(sino(t))}.`,
        hint: '오른쪽으로 한 칸 가면 1 커지고, 아래로 한 칸 가면 10 커져요.',
      };
    },
  });
}

/* ── 단계 목록 ───────────────────────────── */
export const G1_SECTIONS = [
  { id: 'know', e: '🍎', t: '0부터 10까지 알기' },
  { id: 'write', e: '✏️', t: '한글로 쓰기' },
  { id: 'pick', e: '🎯', t: '세어 보고 고르기' },
  { id: 'order', e: '🚂', t: '수의 순서와 크기' },
  { id: 'big', e: '💯', t: '50까지, 100까지' },
];
export const G1 = [
  { id: 'n1-5', sec: 'know', e: '🖐️', t: '1~5 알기', s: '세고, 읽고, 숫자 쓰기', run: learnStage([1, 2, 3, 4, 5], '1~5 알기') },
  { id: 'n6-9', sec: 'know', e: '🌈', t: '6~9 알기', s: '여섯, 일곱, 여덟, 아홉', run: learnStage([6, 7, 8, 9], '6~9 알기') },
  { id: 'n0-10', sec: 'know', e: '🔟', t: '0과 10', s: '아무것도 없으면 0, 열은 10', run: learnStage([0, 10], '0과 10') },
  { id: 'w-sino', sec: 'write', e: '✍️', t: '일·이·삼 쓰기', s: '일, 이, 삼 … 십', run: writeStage('sino') },
  { id: 'w-native', sec: 'write', e: '🖍️', t: '하나·둘·셋 쓰기', s: '하나, 둘, 셋 … 열', run: writeStage('native') },
  { id: 'w-build', sec: 'write', e: '🧩', t: '글자 조각 맞추기', s: '조각을 골라 「여덟」 만들기', run: buildStage },
  { id: 'q-count', sec: 'pick', e: '🔍', t: '세어 보고 고르기', s: '몇 개인지 세고 숫자 고르기', run: countQuiz },
  { id: 'q-hear', sec: 'pick', e: '👂', t: '듣고 고르기', s: '「일곱」을 듣고 7 고르기', run: hearQuiz },
  { id: 'q-match', sec: 'pick', e: '🔗', t: '짝 맞추기', s: '7 — 칠 — 일곱', run: matchQuiz },
  { id: 'o-order', sec: 'order', e: '🚂', t: '수의 순서', s: '빈칸 채우기 (20까지)', run: orderQuiz },
  { id: 'o-moreless', sec: 'order', e: '➕', t: '하나 더, 하나 덜', s: '1 큰 수, 1 작은 수', run: moreLessQuiz },
  { id: 'o-compare', sec: 'order', e: '⚖️', t: '어느 쪽이 클까요', s: '더 많은 쪽, 더 큰 수', run: compareQuiz },
  { id: 'b-tens', sec: 'big', e: '📦', t: '10개씩 묶어 세기', s: '묶음과 낱개 (50까지)', run: tensQuiz },
  { id: 'b-read', sec: 'big', e: '🗣️', t: '몇십 읽기', s: '이십·스물, 삼십·서른 …', run: tensReadStage },
  { id: 'b-chart', sec: 'big', e: '💯', t: '100까지 수 배열표', s: '누르고 듣기, 규칙, 숨은 수', run: chartStage },
];
