// 시계 놀이터 — 학년별 단계와 문제 만들기
import { el, speak, sleep, shuffle, sample, pick, randInt, sfx } from '../kit/kit.js';
import { createClock, clockButtons, handLegend, T, parts } from './clock.js';
import { tt, ts, durText, durSay, secText, secSay, h12, jo, promptEl, choiceGrid, opts, quizClock, makeTask, readTask, countBy5 } from './lib.js';
import { sino, counter, timeSay, josa } from '../kit/ko.js';

const nh = (h) => h12(h + 1); // 다음 시
const ph = (h) => h12(h - 1); // 앞 시
const hours = (n, avoid = []) => sample([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((x) => !avoid.includes(x)), n);
const otherStart = (target, step = 5) => { let t; do { t = T(randInt(1, 12), Math.floor(randInt(0, 59) / step) * step); } while (Math.abs(t - target) < 1800); return t; };
/** '세 시' → '세 시예요', '세 시 삼십 분' → '세 시 삼십 분이에요' */
const ie = (w) => josa(w, '이에요/예요');

/* ═════════════ 1학년 ═════════════ */

/** ② 몇 시 읽기 */
function g1Oclock() {
  return hours(8).map((h) => (ctx) => {
    readTask(ctx, {
      t: T(h, 0), ring: false,
      prompt: '시계를 보고 몇 시인지 골라요.', say: '시계를 보고 몇 시인지 골라요.',
      options: opts(`${h}시`, shuffle([h === 12 ? null : '12시', `${nh(h)}시`, `${ph(h)}시`, `${h12(h + 6)}시`]), 3, () => timeSay(h, 0)),
      rightSay: `딩동댕! ${timeSay(h, 0)}예요.`,
      hint: (o, c) => { c.markNumber(h); c.focus('hour'); return { msg: `긴바늘이 12에 있으면 '몇 시'예요. 짧은바늘이 가리키는 숫자를 읽어요.`, say: `긴바늘이 십이에 있으면 몇 시예요. 짧은바늘이 가리키는 숫자를 읽어요.` }; },
    });
  });
}

/** ③ 몇 시 만들기 */
function g1MakeOclock() {
  return hours(6).map((h) => (ctx) => {
    let s; do { s = T(randInt(1, 12), 0); } while (parts(s).h === h);
    makeTask(ctx, {
      prompt: `${h}시를 만들어 보세요.`, say: `${timeSay(h, 0)}를 만들어 보세요.`, start: s, ring: false, minuteStep: 5,
      check: (p) => {
        if (p.m !== 0) return { msg: '긴바늘(분침)을 12에 놓아요.', say: '긴바늘을 십이에 놓아요.', mark: (c) => { c.markNumber(12); c.focus('minute'); } };
        if (p.h !== h) return { msg: `짧은바늘(시침)을 ${h}에 놓아요.`, say: `짧은바늘을 ${sino(h)}에 놓아요.`, mark: (c) => { c.markNumber(h); c.focus('hour'); } };
        return null;
      },
      rightSay: `딩동댕! ${timeSay(h, 0)}예요.`,
    });
  });
}

const halfHint = (h) => ({
  msg: `긴바늘이 6을 가리키면 30분이에요. 짧은바늘은 ${jo(h, '과/와')} ${nh(h)} 사이에 있으니까 ${h}시 30분이에요.`,
  say: `긴바늘이 육을 가리키면 삼십 분이에요. 짧은바늘은 ${sino(h)}${jo(sino(h), '과/와').slice(-1)} ${sino(nh(h))} 사이에 있으니까 ${timeSay(h, 30)}이에요.`,
});

/** ④ 몇 시 30분 읽기·만들기 */
function g1Half() {
  const hs = hours(8);
  return hs.map((h, i) => (ctx) => {
    if (i % 2 === 0) {
      readTask(ctx, {
        t: T(h, 30), ring: false,
        prompt: '시계를 보고 몇 시 몇 분인지 골라요.',
        options: opts(`${h}시 30분`, shuffle([`${nh(h)}시 30분`, `${h}시`, `${h12(h + 6)}시 30분`, `6시`]).slice(0, 2), 3),
        rightSay: `딩동댕! ${timeSay(h, 30)}이에요.`,
        hint: (o, c) => { c.markNumber([h, nh(h)]); c.focus('hour'); return halfHint(h); },
      });
    } else {
      makeTask(ctx, {
        prompt: `${h}시 30분을 만들어 보세요.`, say: `${timeSay(h, 30)}을 만들어 보세요.`, start: otherStart(T(h, 30), 30), ring: false, minuteStep: 5,
        check: (p) => {
          if (p.m !== 30) return { msg: '30분은 긴바늘(분침)이 6을 가리켜요.', say: '삼십 분은 긴바늘이 육을 가리켜요.', mark: (c) => { c.markNumber(6); c.focus('minute'); } };
          if (p.h !== h) return { msg: `짧은바늘(시침)이 ${jo(h, '과/와')} ${nh(h)} 사이에 오게 해요.`, say: `짧은바늘이 ${josa(sino(h), '과/와')} ${sino(nh(h))} 사이에 오게 해요.`, mark: (c) => { c.markNumber([h, nh(h)]); c.focus('hour'); } };
          return null;
        },
        rightSay: `딩동댕! ${timeSay(h, 30)}이에요.`,
      });
    }
  });
}

/** ⑤ 하루 생활 */
export const ROUTINE = [
  { e: '⏰', what: '일어나기', h: 7, m: 0 },
  { e: '🍚', what: '아침 먹기', h: 7, m: 30 },
  { e: '🎒', what: '학교 가기', h: 8, m: 30 },
  { e: '📚', what: '공부 시작', h: 9, m: 0 },
  { e: '🍱', what: '점심 먹기', h: 12, m: 30 },
  { e: '🏠', what: '집에 오기', h: 1, m: 30 },
  { e: '🛝', what: '놀이터에서 놀기', h: 3, m: 0 },
  { e: '🍽️', what: '저녁 먹기', h: 6, m: 30 },
  { e: '🛁', what: '씻기', h: 8, m: 0 },
  { e: '😴', what: '잠자기', h: 9, m: 0 },
];
function routineCard(r) {
  return el('div', { class: 'c-routine' }, el('span', { class: 'c-card-emoji', 'aria-hidden': 'true' }, r.e), el('b', {}, r.what));
}
function g1Day() {
  return ROUTINE.map((r, i) => (ctx) => {
    const say = (r.m ? timeSay(r.h, 30) : timeSay(r.h, 0));
    if (i % 2 === 0) {
      const wrong = [r.m ? `${r.h}시` : `${r.h}시 30분`, `${nh(r.h)}시${r.m ? ' 30분' : ''}`, `${ph(r.h)}시${r.m ? ' 30분' : ''}`];
      readTask(ctx, {
        t: T(r.h, r.m), ring: false,
        prompt: `${r.what}! 몇 시일까요?`, say: `${r.what}. 시계를 보고 몇 시인지 골라요.`,
        before: routineCard(r),
        options: opts(tt(r.h, r.m), shuffle(wrong), 3),
        rightSay: `딩동댕! ${ie(say)}.`,
        hint: (o, c) => { c.markNumber(r.m ? [r.h, nh(r.h)] : r.h); c.focus('hour'); return r.m ? halfHint(r.h) : { msg: `긴바늘이 12에 있어요. 짧은바늘이 가리키는 숫자를 읽어요.`, say: '긴바늘이 십이에 있어요. 짧은바늘이 가리키는 숫자를 읽어요.' }; },
      });
    } else {
      makeTask(ctx, {
        before: routineCard(r),
        prompt: `${josa(r.what, '은/는')} ${ie(tt(r.h, r.m))}. 시계를 맞춰 보세요.`,
        say: `${josa(r.what, '은/는')} ${ie(say)}. 시계를 맞춰 보세요.`,
        start: otherStart(T(r.h, r.m), 30), ring: false, minuteStep: 5,
        check: (p) => {
          if (p.m !== r.m) return r.m ? { msg: '30분은 긴바늘이 6을 가리켜요.', say: '삼십 분은 긴바늘이 육을 가리켜요.', mark: (c) => { c.markNumber(6); c.focus('minute'); } } : { msg: '긴바늘을 12에 놓아요.', say: '긴바늘을 십이에 놓아요.', mark: (c) => { c.markNumber(12); c.focus('minute'); } };
          if (p.h !== r.h) return { msg: r.m ? `짧은바늘이 ${jo(r.h, '과/와')} ${nh(r.h)} 사이에 오게 해요.` : `짧은바늘을 ${r.h}에 놓아요.`, mark: (c) => { c.markNumber(r.m ? [r.h, nh(r.h)] : r.h); c.focus('hour'); } };
          return null;
        },
        rightSay: `딩동댕! ${ie(say)}.`,
      });
    }
  });
}

/* ═════════════ 2학년 ═════════════ */

function readMinuteOptions(h, m, n = 4) {
  const near = m % 5 ? [m + 1, m - 1] : [m + 5, m - 5];
  const others = [
    m >= 5 && m % 5 === 0 && m / 5 !== m ? `${h}시 ${m / 5}분` : null, // 숫자를 그대로 읽은 실수
    m > 30 ? `${nh(h)}시 ${m}분` : `${ph(h)}시 ${m}분`,
    ...near.filter((x) => x > 0 && x < 60).map((x) => `${h}시 ${x}분`),
    m % 5 ? `${h}시 ${Math.round(m / 5)}분` : null,
    `${h}시 ${(m + 15) % 60 || 15}분`,
  ];
  return opts(`${h}시 ${m}분`, shuffle(others.slice(0, 3)).concat(others.slice(3)), n);
}

/** 5분 단위 읽기 */
function g2Five() {
  const list = shuffle([5, 10, 15, 20, 25, 35, 40, 45, 50, 55]).slice(0, 8);
  const hs = hours(8);
  return list.map((m, i) => (ctx) => {
    const h = hs[i];
    if (i % 3 !== 2) {
      readTask(ctx, {
        t: T(h, m), ring: true,
        prompt: '몇 시 몇 분일까요?',
        options: readMinuteOptions(h, m),
        rightSay: `딩동댕! ${timeSay(h, m)}이에요.`,
        hint: (o, c) => { countBy5(c, m); return { msg: '긴바늘이 가리키는 숫자까지 5, 10, 15 … 5씩 세어 봐요. 짧은바늘은 지나온 숫자를 읽어요.', say: '' }; },
      });
    } else {
      makeTask(ctx, {
        prompt: `${h}시 ${m}분을 만들어 보세요.`, say: `${timeSay(h, m)}을 만들어 보세요.`,
        start: otherStart(T(h, m)), ring: true, minuteStep: 5,
        check: (p) => {
          if (p.m !== m) return { msg: `${m}분은 긴바늘이 ${jo(m / 5, '을/를')} 가리켜요. 5, 10, 15 … 세어 봐요.`, say: `${sino(m)} 분은 긴바늘이 ${sino(m / 5)}${jo(sino(m / 5), '을/를').slice(-1)} 가리켜요.`, mark: (c) => { c.setRing(true); c.markRing(m / 5, true); c.focus('minute'); } };
          if (p.h !== h) return { msg: `짧은바늘이 ${jo(h, '과/와')} ${nh(h)} 사이에 오게 해요.`, mark: (c) => { c.markNumber([h, nh(h)]); c.focus('hour'); } };
          return null;
        },
        rightSay: `딩동댕! ${timeSay(h, m)}이에요.`,
      });
    }
  });
}

/** 1분 단위 */
function g2One() {
  const hs = hours(8);
  return hs.map((h, i) => (ctx) => {
    let m; do { m = randInt(1, 59); } while (m % 5 === 0);
    if (i % 3 !== 2) {
      readTask(ctx, {
        t: T(h, m), ring: true,
        prompt: '몇 시 몇 분일까요?',
        options: readMinuteOptions(h, m),
        rightSay: `딩동댕! ${timeSay(h, m)}이에요.`,
        hint: (o, c) => {
          const k = Math.floor(m / 5);
          countBy5(c, m, { say: false });
          if (!k) return { msg: `12에서 작은 눈금을 하나씩 세어 봐요. ${m}칸이면 ${m}분이에요.`, say: `십이에서 작은 눈금을 하나씩 세어 봐요.` };
          return { msg: `큰 눈금까지 5씩 세면 ${k * 5}분, 작은 눈금 ${m - k * 5}칸을 더 가면 ${m}분이에요.`, say: `큰 눈금까지 오씩 세면 ${sino(k * 5)} 분, 작은 눈금 ${counter(m - k * 5)} 칸을 더 가면 ${sino(m)} 분이에요.` };
        },
      });
    } else {
      makeTask(ctx, {
        prompt: `${h}시 ${m}분을 만들어 보세요.`, say: `${timeSay(h, m)}을 만들어 보세요.`,
        start: otherStart(T(h, m), 1), ring: true, minuteStep: 1, snap: 1,
        check: (p) => {
          if (p.m !== m) return { msg: `긴바늘이 ${m}분 눈금을 가리키게 해요. 지금은 ${p.m}분이에요.`, say: `긴바늘이 ${sino(m)} 분 눈금을 가리키게 해요. 지금은 ${sino(p.m)} 분이에요.`, mark: (c) => { c.markTicks(m, m); c.focus('minute'); } };
          if (p.h !== h) return { msg: `짧은바늘이 ${jo(h, '과/와')} ${nh(h)} 사이에 오게 해요.`, mark: (c) => { c.markNumber([h, nh(h)]); c.focus('hour'); } };
          return null;
        },
        rightSay: `딩동댕! ${timeSay(h, m)}이에요.`,
      });
    }
  });
}

/** 몇 시 몇 분 전 */
function g2Before() {
  const hs = hours(8);
  return hs.map((h, i) => (ctx) => {
    const k = pick([5, 10, 15]); // 몇 분 전
    const H = nh(h); // 다가오는 시
    const m = 60 - k;
    if (i % 2 === 0) {
      readTask(ctx, {
        t: T(h, m), ring: true,
        prompt: `${h}시 ${m}분이에요. 몇 시 몇 분 전일까요?`, say: `${timeSay(h, m)}이에요. 몇 시 몇 분 전일까요?`,
        options: opts(`${H}시 ${k}분 전`, shuffle([`${h}시 ${k}분 전`, `${H}시 ${m}분 전`, `${H}시 ${k === 15 ? 10 : k + 5}분 전`]), 4),
        rightSay: `딩동댕! ${timeSay(H, k)} 전이에요.`,
        hint: (o, c) => { c.sector(m, 60, '#ef5d24'); c.markNumber(H === 12 ? 12 : H); return { msg: `긴바늘이 12까지 ${k}분 더 가면 ${H}시가 돼요. 그래서 ${H}시 ${k}분 전이에요.`, say: `긴바늘이 십이까지 ${sino(k)} 분 더 가면 ${timeSay(H, 0)}가 돼요.` }; },
      });
    } else {
      makeTask(ctx, {
        prompt: `${H}시 ${k}분 전을 만들어 보세요.`, say: `${timeSay(H, k)} 전을 만들어 보세요.`,
        start: otherStart(T(h, m)), ring: true, minuteStep: 5,
        check: (p) => {
          if (p.m !== m) return { msg: `${H}시가 되기 ${k}분 전이에요. 긴바늘을 12에서 거꾸로 ${k}분만큼 놓아요(${m}분).`, say: `${timeSay(H, 0)}가 되기 ${sino(k)} 분 전이에요. 긴바늘을 십이에서 거꾸로 ${sino(k)} 분만큼 놓아요.`, mark: (c) => { c.sector(m, 60, '#ef5d24'); c.focus('minute'); } };
          if (p.h !== h) return { msg: `아직 ${H}시가 안 됐어요. 짧은바늘은 ${H}에 조금 못 미쳐요(${h}시 ${m}분).`, say: `아직 ${timeSay(H, 0)}가 안 됐어요. 짧은바늘은 ${sino(H)}에 조금 못 미쳐요.`, mark: (c) => { c.markNumber([h, H]); c.focus('hour'); } };
          return null;
        },
        rightSay: `딩동댕! ${timeSay(h, m)}, ${timeSay(H, k)} 전이에요.`,
      });
    }
  });
}

/** 1시간 = 60분 */
function hourVisual(ctx, t = T(2, 0)) {
  const { L, R } = ctx.layout();
  const c = createClock({ t, ring: true });
  c.sector(0, 60);
  L.append(c.el, el('p', { class: 'c-elapsed' }, '긴바늘 한 바퀴 = 60분 = 1시간'));
  return { L, R, c };
}
function g2Hour() {
  const qs = [];
  // 한 바퀴 돌면?
  qs.push((ctx) => {
    const h = randInt(1, 10);
    const { L, R } = ctx.layout();
    const c = createClock({ t: T(h, 0), ring: true });
    L.append(c.el);
    R.append(promptEl(`지금은 ${h}시예요. 긴바늘이 한 바퀴 돌면 몇 시가 될까요?`, `지금은 ${timeSay(h, 0)}예요. 긴바늘이 한 바퀴 돌면 몇 시가 될까요?`));
    R.append(choiceGrid(ctx, opts(`${h + 1}시`, [`${h}시 30분`, `${h + 2}시`, `${h}시 1분`], 4), {
      rightSay: `딩동댕! 한 시간이 지나서 ${timeSay(h + 1, 0)}가 돼요.`,
      hint: { msg: '긴바늘이 한 바퀴 돌면 짧은바늘은 숫자 한 칸만큼 가요.' },
      onRight: () => { c.linear = true; c.animateTo(T(h + 1, 0), 4000); },
    }));
  });
  qs.push((ctx) => {
    const { R } = hourVisual(ctx);
    R.append(promptEl('1시간은 몇 분일까요?', '한 시간은 몇 분일까요?'));
    R.append(choiceGrid(ctx, opts('60분', ['100분', '12분', '30분'], 4), { rightSay: '딩동댕! 한 시간은 육십 분이에요.', hint: { msg: '긴바늘이 한 바퀴 도는 동안 작은 눈금 60칸을 지나요.' } }));
  });
  const toMin = (ctx) => {
    const x = pick([10, 15, 20, 25, 30, 40, 45, 50]);
    const { R } = hourVisual(ctx);
    R.append(promptEl(`1시간 ${x}분은 몇 분일까요?`, `한 시간 ${sino(x)} 분은 몇 분일까요?`));
    R.append(choiceGrid(ctx, opts(`${60 + x}분`, [`${100 + x}분`, `${50 + x}분`, `${70 + x}분`, `${60 + x + 10}분`], 4), { rightSay: `딩동댕! 육십 분 더하기 ${sino(x)} 분, ${sino(60 + x)} 분이에요.`, hint: { msg: `1시간은 60분이에요. 60분과 ${x}분을 더해요.` } }));
  };
  const toHour = (ctx) => {
    const x = pick([5, 10, 20, 25, 30, 35, 40, 50]);
    const { R } = hourVisual(ctx);
    R.append(promptEl(`${60 + x}분은 몇 시간 몇 분일까요?`, `${sino(60 + x)} 분은 몇 시간 몇 분일까요?`));
    R.append(choiceGrid(ctx, opts(`1시간 ${x}분`, [`1시간 ${x + 10}분`, `${Math.floor((60 + x) / 10)}시간 ${(60 + x) % 10}분`.replace(' 0분', ''), `2시간 ${x}분`, `1시간 ${x + 5}분`], 4), { rightSay: `딩동댕! 한 시간 ${sino(x)} 분이에요.`, hint: { msg: `60분이 1시간이에요. ${60 + x}분에서 60분을 빼면 ${x}분이 남아요.` } }));
  };
  qs.push(toMin, toHour);
  qs.push((ctx) => {
    const { L, R } = ctx.layout();
    const c = createClock({ t: T(4, 0), ring: true });
    L.append(c.el);
    R.append(promptEl('긴바늘이 12에서 6까지 반 바퀴 돌면 몇 분이 지날까요?', '긴바늘이 십이에서 육까지 반 바퀴 돌면 몇 분이 지날까요?'));
    R.append(choiceGrid(ctx, opts('30분', ['6분', '60분', '15분'], 4), { rightSay: '딩동댕! 반 바퀴는 삼십 분이에요.', hint: () => { countBy5(c, 30); return { msg: '5, 10, 15 … 5씩 세어 봐요.', say: '' }; }, onRight: () => { c.linear = true; c.animateTo(T(4, 30), 2500); c.sector(0, 30); } }));
  });
  qs.push(toMin, toHour);
  qs.push((ctx) => {
    const { R } = hourVisual(ctx);
    R.append(promptEl('2시간은 몇 분일까요?', '두 시간은 몇 분일까요?'));
    R.append(choiceGrid(ctx, opts('120분', ['200분', '60분', '24분'], 4), { rightSay: '딩동댕! 육십 분이 두 번, 백이십 분이에요.', hint: { msg: '1시간이 60분이니까 60분이 두 번이에요. 60 + 60 = ?' } }));
  });
  return qs;
}

/** 걸린 시간 */
const ACTS = [
  ['🎨', '그림 그리기'], ['📚', '책 읽기'], ['🧩', '퍼즐 맞추기'], ['🚲', '자전거 타기'], ['🍪', '쿠키 만들기'], ['🏊', '수영하기'], ['🧹', '방 정리하기'], ['🎹', '피아노 치기'], ['🌱', '꽃밭 가꾸기'], ['⚽', '공차기'],
];
function g2Elapsed() {
  const acts = sample(ACTS, 8);
  const plan = shuffle([0, 0, 0, 0, 0, 1, 1, 2]);
  return acts.map(([e, what], i) => (ctx) => {
    let sh = randInt(1, 9), sm = pick([0, 5, 10, 15, 20, 30]), dur;
    if (plan[i] === 0) dur = pick([10, 15, 20, 25, 30, 35, 40, 45, 50]);
    else if (plan[i] === 1) dur = pick([60, 70, 80, 90, 100]);
    else dur = pick([120, 130, 150]);
    if (plan[i] === 0 && sm + dur > 60 && Math.random() < 0.5) sm = pick([0, 5, 10]);
    const start = T(sh, sm), end = start + dur * 60;
    const ep = parts(end);
    const { L, R } = ctx.layout('small');
    const c1 = createClock({ t: start, ring: true, label: '시작한 시각' });
    const c2 = createClock({ t: end, ring: true, label: '끝난 시각' });
    L.append(el('div', { class: 'c-pair' },
      el('figure', {}, c1.el, el('figcaption', {}, '시작 ', el('span', { class: 'c-m' }, tt(sh, sm)))),
      el('span', { class: 'arrow', 'aria-hidden': 'true' }, '➜'),
      el('figure', {}, c2.el, el('figcaption', {}, '끝 ', el('span', { class: 'c-m' }, tt(ep.h, ep.m))))));
    const out = el('p', { class: 'c-elapsed', 'aria-live': 'polite' });
    L.append(out);
    let playing = false;
    c1.on((t, src) => {
      if (src !== 'anim') return;
      const passedMin = Math.max(0, (t - start) / 60);
      out.textContent = '⏱ ' + durText(Math.min(Math.floor(passedMin), dur));
      c1.sector(sm, sm + (passedMin % 60));
    });
    const play = async (sayIt = true) => {
      if (playing) return;
      playing = true;
      c1.set(start); c1.sector(null);
      c1.linear = true;
      const sec = Math.min(9000, 1200 + dur * 55);
      await c1.animateTo(end, sec);
      c1.sector(sm, sm + (dur % 60 || (dur ? 60 : 0)));
      out.textContent = '⏱ ' + durText(dur);
      if (sayIt) speak(`걸린 시간은 ${durSay(dur)}이에요.`);
      await sleep(2500);
      c1.set(start); // 시작 시각으로 돌아오고, 지나간 부채꼴은 남겨요
      playing = false;
    };
    R.append(el('div', { class: 'c-routine' }, el('span', { class: 'c-card-emoji', 'aria-hidden': 'true' }, e), el('b', {}, what)));
    R.append(promptEl(`${what}에 걸린 시간은 얼마일까요?`, `${josa(what, '을/를')} ${ts(sh, sm)}에 시작해서 ${ts(ep.h, ep.m)}에 끝냈어요. 걸린 시간은 얼마일까요?`));
    const others = [durText(dur + 10), durText(Math.max(5, dur - 10)), dur < 60 ? durText(ep.m || 60) : durText(dur - 60 + 5), durText(dur + 60), durText(dur + 5)];
    R.append(choiceGrid(ctx, opts(durText(dur), others, 4), {
      rightSay: `딩동댕! 걸린 시간은 ${durSay(dur)}이에요.`,
      hint: () => { play(false); return { msg: '시작한 시계의 긴바늘이 끝난 시각까지 움직이는 것을 보세요. 긴바늘이 한 바퀴 돌면 1시간이에요.', say: '긴바늘이 움직이는 것을 보세요. 긴바늘이 한 바퀴 돌면 한 시간이에요.' }; },
      onRight: () => play(),
    }));
    R.append(el('button', { class: 'k-btn small', type: 'button', onclick: () => { sfx.tap(); play(); } }, '🔍 시계로 보기'));
  });
}

/** 오전·오후 */
export function dayBar({ mark, span } = {}) {
  const bar = el('div', { class: 'c-day-bar' }, el('div', { class: 'am' }), el('div', { class: 'pm' }),
    el('span', { class: 'lab', style: { left: '25%' } }, '오전'), el('span', { class: 'lab', style: { left: '75%' } }, '오후'));
  const m = el('div', { class: 'c-day-mark', hidden: mark == null });
  bar.append(m);
  let sp = null;
  const setSpan = (a, b) => { sp?.remove(); if (a == null) return; sp = el('div', { class: 'span', style: { left: (a / 24) * 100 + '%', width: ((b - a) / 24) * 100 + '%' } }); bar.insertBefore(sp, bar.children[2]); };
  if (span) setSpan(span[0], span[1]);
  const scale = el('div', { class: 'c-day-scale' });
  [0, 3, 6, 9, 12, 15, 18, 21, 24].forEach((h) => scale.append(el('span', { style: { left: (h / 24) * 100 + '%' } }, h === 0 ? '밤 12시' : h === 12 ? '낮 12시' : h === 24 ? '밤 12시' : `${h12(h)}시`)));
  const root = el('div', { class: 'c-day' }, el('div', { class: 'c-day-ends' }, el('span', {}, '🌙 하루 시작'), el('span', {}, '☀️ 낮'), el('span', {}, '하루 끝 🌙')), bar, scale);
  root.setMark = (hFloat) => { m.hidden = hFloat == null; if (hFloat != null) m.style.left = (hFloat / 24) * 100 + '%'; };
  root.setSpan = setSpan;
  if (mark != null) root.setMark(mark);
  return root;
}
const AMPM_ITEMS = [
  { e: '🌅', what: '아침에 일어나기', h: 7, m: 0, pm: false },
  { e: '🏫', what: '학교에서 첫 수업 시작', h: 9, m: 0, pm: false },
  { e: '🍱', what: '학교에서 점심 먹기', h: 12, m: 30, pm: true },
  { e: '🛝', what: '학교 끝나고 놀이터 가기', h: 3, m: 0, pm: true },
  { e: '🍽️', what: '가족과 저녁 먹기', h: 6, m: 30, pm: true },
  { e: '😴', what: '밤에 잠자기', h: 9, m: 30, pm: true },
  { e: '🐓', what: '새벽에 닭이 울기', h: 5, m: 0, pm: false },
  { e: '🥛', what: '아침에 우유 마시기', h: 8, m: 0, pm: false },
];
function g2Ampm() {
  const items = sample(AMPM_ITEMS, 4);
  const qs = items.map((it) => (ctx) => {
    const { L, R } = ctx.layout();
    const c = createClock({ t: T(it.h, it.m) });
    const day = dayBar();
    L.append(c.el, day);
    R.append(el('div', { class: 'c-routine' }, el('span', { class: 'c-card-emoji', 'aria-hidden': 'true' }, it.e), el('b', {}, `${it.what} · ${tt(it.h, it.m)}`)));
    R.append(promptEl('오전일까요, 오후일까요?', `${it.what}, ${ts(it.h, it.m)}. 오전일까요, 오후일까요?`));
    R.append(choiceGrid(ctx, [{ label: '🌤 오전', right: !it.pm }, { label: '🌇 오후', right: it.pm }], {
      rightSay: `딩동댕! ${it.pm ? '오후' : '오전'} ${ie(ts(it.h, it.m))}.`,
      hint: { msg: '밤 12시부터 낮 12시까지는 오전, 낮 12시부터 밤 12시까지는 오후예요.' },
      onRight: () => { const h24 = (it.h % 12) + (it.pm ? 12 : 0) + it.m / 60; day.setMark(h24); },
    }));
  });
  qs.push((ctx) => {
    const { L, R } = ctx.layout();
    L.append(dayBar({ span: [0, 24] }));
    R.append(promptEl('하루는 몇 시간일까요?', '하루는 몇 시간일까요?'));
    R.append(choiceGrid(ctx, opts('24시간', ['12시간', '60시간', '7시간'], 4), { rightSay: '딩동댕! 오전 열두 시간, 오후 열두 시간, 하루는 스물네 시간이에요.', hint: { msg: '오전 12시간과 오후 12시간을 더해요.' } }));
  });
  qs.push((ctx) => {
    const { L, R } = ctx.layout();
    const c = createClock({ t: T(0, 0) });
    L.append(c.el);
    R.append(promptEl('짧은바늘은 하루에 몇 바퀴 돌까요?', '짧은바늘은 하루에 몇 바퀴 돌까요?'));
    R.append(choiceGrid(ctx, opts('2바퀴', ['1바퀴', '12바퀴', '24바퀴'], 4), {
      rightSay: '딩동댕! 오전에 한 바퀴, 오후에 한 바퀴, 두 바퀴 돌아요.',
      hint: { msg: '짧은바늘은 12시간 동안 한 바퀴 돌아요. 하루는 24시간이에요.' },
      onRight: () => { c.linear = true; c.animateTo(T(0, 0) + 86399, 6000).then(() => c.set(0)); },
    }));
  });
  for (let k = 0; k < 2; k++) {
    qs.push((ctx) => {
      const a = randInt(8, 11), b = randInt(1, 5), ans = 12 - a + b;
      const { L, R } = ctx.layout();
      L.append(dayBar({ span: null }));
      R.append(promptEl(`오전 ${a}시부터 오후 ${b}시까지는 몇 시간일까요?`, `오전 ${timeSay(a, 0)}부터 오후 ${timeSay(b, 0)}까지는 몇 시간일까요?`));
      R.append(choiceGrid(ctx, opts(`${ans}시간`, [`${Math.abs(a - b)}시간`, `${ans + 1}시간`, `${ans - 1}시간`, `${a + b}시간`], 4), {
        rightSay: `딩동댕! ${counter(ans)} 시간이에요.`,
        hint: () => { L.querySelector('.c-day').setSpan(a, 12 + b); return { msg: `오전 ${a}시부터 낮 12시까지 ${12 - a}시간, 낮 12시부터 오후 ${b}시까지 ${b}시간이에요.` }; },
        onRight: () => L.querySelector('.c-day').setSpan(a, 12 + b),
      }));
    });
  }
  return shuffle(qs.slice(0, 4)).concat(qs.slice(4));
}

/** 달력 */
const WD = ['일', '월', '화', '수', '목', '금', '토'];
function calendar(month, startWd, days, { hl = [], hl2 = [] } = {}) {
  const tb = el('table', { class: 'c-cal' }, el('caption', {}, `📅 ${month}월`));
  tb.append(el('tr', {}, WD.map((w) => el('th', {}, w))));
  let d = 1 - startWd;
  while (d <= days) {
    const tr = el('tr');
    for (let i = 0; i < 7; i++, d++) tr.append(d >= 1 && d <= days ? el('td', { class: hl.includes(d) ? 'hl' : hl2.includes(d) ? 'hl2' : '' }, String(d)) : el('td', { class: 'empty' }));
    tb.append(tr);
  }
  return tb;
}
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function g2Calendar() {
  const qs = [];
  const month = randInt(3, 11), start = randInt(0, 6), days = MONTH_DAYS[month - 1];
  qs.push((ctx) => {
    const { L, R } = ctx.layout();
    L.append(calendar(month, start, days, { hl: [1, 2, 3, 4, 5, 6, 7] }));
    R.append(promptEl('1주일은 며칠일까요?', '일 주일은 며칠일까요?'));
    R.append(choiceGrid(ctx, opts('7일', ['5일', '10일', '12일'], 4), { rightSay: '딩동댕! 일요일부터 토요일까지, 일 주일은 칠 일이에요.', hint: { msg: '일, 월, 화, 수, 목, 금, 토 — 요일을 세어 봐요.' } }));
  });
  const dd = randInt(2, 20);
  qs.push((ctx) => {
    const { L, R } = ctx.layout();
    L.append(calendar(month, start, days, { hl: [dd] }));
    const ans = WD[(start + dd - 1) % 7] + '요일';
    R.append(promptEl(`${month}월 ${dd}일은 무슨 요일일까요?`, `${sino(month)}월 ${sino(dd)}일은 무슨 요일일까요?`.replace('육월', '유월').replace('십월', '시월')));
    R.append(choiceGrid(ctx, opts(ans, shuffle(WD.map((w) => w + '요일')), 4), { rightSay: `딩동댕! ${ans}이에요.`, hint: { msg: '노란 칸에서 위로 올라가 요일을 읽어요.' } }));
  });
  qs.push((ctx) => {
    const a = randInt(1, days - 7);
    const { L, R } = ctx.layout();
    L.append(calendar(month, start, days, { hl: [a] }));
    R.append(promptEl(`${month}월 ${a}일에서 1주일 뒤는 며칠일까요?`, `${sino(month)}월 ${sino(a)}일에서 일 주일 뒤는 며칠일까요?`.replace('육월', '유월').replace('십월', '시월')));
    const tbl = L.querySelector('table');
    R.append(choiceGrid(ctx, opts(`${a + 7}일`, [`${a + 1}일`, `${a + 6}일`, `${a + 8}일`, `${a + 14}일`].filter((x) => parseInt(x) <= days), 4), {
      rightSay: `딩동댕! 칠 일 뒤, ${sino(a + 7)}일이에요.`, hint: { msg: '1주일 뒤는 같은 요일, 바로 아래 칸이에요. 7일을 더해요.' },
      onRight: () => tbl.replaceWith(calendar(month, start, days, { hl: [a], hl2: [a + 7] })),
    }));
  });
  qs.push((ctx) => {
    const { L, R } = ctx.layout();
    L.append(el('div', { class: 'c-big', style: { fontSize: 'clamp(28px,4vw,46px)', textAlign: 'center' } }, '1월 2월 3월 4월', el('br'), '5월 6월 7월 8월', el('br'), '9월 10월 11월 12월'));
    R.append(promptEl('1년은 몇 개월일까요?', '일 년은 몇 개월일까요?'));
    R.append(choiceGrid(ctx, opts('12개월', ['10개월', '7개월', '24개월'], 4), { rightSay: '딩동댕! 일 년은 십이 개월이에요.', hint: { msg: '1월부터 12월까지 세어 봐요.' } }));
  });
  qs.push((ctx) => {
    const w = randInt(2, 3);
    const { L, R } = ctx.layout();
    L.append(calendar(month, start, days, { hl: Array.from({ length: 7 * w }, (_, i) => i + 1) }));
    R.append(promptEl(`${w}주일은 며칠일까요?`, `${sino(w)} 주일은 며칠일까요?`));
    R.append(choiceGrid(ctx, opts(`${7 * w}일`, [`${7 * w - 1}일`, `${w * 10}일`, `${w + 7}일`], 4), { rightSay: `딩동댕! 칠 일이 ${counter(w)} 번, ${sino(7 * w)}일이에요.`, hint: { msg: `1주일은 7일이에요. 7을 ${w}번 더해요.` } }));
  });
  qs.push((ctx) => {
    const x = randInt(1, 6), n = 7 + x;
    const { L, R } = ctx.layout();
    L.append(calendar(month, start, days, { hl: Array.from({ length: n }, (_, i) => i + 1) }));
    R.append(promptEl(`${n}일은 몇 주일 며칠일까요?`, `${sino(n)}일은 몇 주일 며칠일까요?`));
    R.append(choiceGrid(ctx, opts(`1주일 ${x}일`, [`${n}주일`, `1주일 ${n}일`, `2주일 ${x}일`, `1주일 ${x + 1}일`], 4), { rightSay: `딩동댕! 일 주일 ${sino(x)}일이에요.`, hint: { msg: `7일이 1주일이에요. ${n}일에서 7일을 빼 봐요.` } }));
  });
  qs.push((ctx) => {
    const mm = pick([[4, 30], [6, 30], [9, 30], [11, 30], [1, 31], [3, 31], [5, 31], [7, 31], [8, 31], [10, 31], [12, 31]]);
    const { L, R } = ctx.layout();
    L.append(calendar(mm[0], randInt(0, 6), mm[1]));
    R.append(promptEl(`${mm[0]}월은 며칠까지 있을까요?`, `달력을 보고, 이 달은 며칠까지 있는지 골라요.`));
    R.append(choiceGrid(ctx, opts(`${mm[1]}일`, [`${mm[1] === 31 ? 30 : 31}일`, '28일', '35일'], 4), { rightSay: `딩동댕! ${sino(mm[1])}일까지 있어요.`, hint: { msg: '달력의 마지막 날짜를 찾아요.' } }));
  });
  return qs;
}

/* ═════════════ 3학년 ═════════════ */
function g3Sec() {
  const qs = [];
  const readSec = (ctx) => {
    const h = randInt(1, 12), m = randInt(1, 59), s = randInt(1, 11) * 5;
    const others = [tt(h, m, (s + 5) % 60 || 5), tt(h, m, s / 5), tt(h, (m + 1) % 60 || 1, s), tt(h, m, (s + 30) % 60 || 30), tt(nh(h), m, s)];
    readTask(ctx, {
      t: T(h, m, s), seconds: true, ring: true,
      prompt: '몇 시 몇 분 몇 초일까요?',
      options: opts(tt(h, m, s), shuffle(others), 4),
      rightSay: `딩동댕! ${ie(ts(h, m, s))}.`,
      hint: (o, c) => { c.focus('second'); return { msg: `초록 초바늘이 ${jo(s / 5, '을/를')} 가리키면 5씩 세어서 ${s}초예요. 작은 눈금 한 칸은 1초예요.`, say: `초바늘이 ${sino(s / 5)}${jo(sino(s / 5), '을/를').slice(-1)} 가리키면 ${sino(s)} 초예요.` }; },
    });
  };
  qs.push((ctx) => {
    const { L, R } = ctx.layout();
    const c = createClock({ t: T(10, 0), seconds: true, ring: true });
    L.append(c.el);
    R.append(promptEl('초바늘이 한 바퀴 도는 데 걸리는 시간은 몇 초일까요?', '초바늘이 한 바퀴 도는 데 걸리는 시간은 몇 초일까요?'));
    R.append(choiceGrid(ctx, opts('60초', ['12초', '100초', '30초'], 4), { rightSay: '딩동댕! 육십 초는 일 분이에요.', hint: { msg: '작은 눈금 한 칸이 1초예요. 작은 눈금은 모두 60칸이에요.' }, onRight: () => { c.linear = true; c.animateTo(T(10, 1), 5000); } }));
  });
  qs.push(readSec);
  const toSec = (ctx) => {
    const x = randInt(1, 11) * 5, mi = randInt(1, 2);
    const { L, R } = ctx.layout();
    const c = createClock({ t: T(10, 0), seconds: true, ring: true });
    L.append(c.el, el('p', { class: 'c-elapsed' }, '1분 = 60초'));
    R.append(promptEl(`${mi}분 ${x}초는 몇 초일까요?`, `${sino(mi)} 분 ${sino(x)} 초는 몇 초일까요?`));
    R.append(choiceGrid(ctx, opts(`${mi * 60 + x}초`, [`${mi * 100 + x}초`, `${mi + x}초`, `${mi * 60 + x + 10}초`, `${mi * 60}초`], 4), { rightSay: `딩동댕! ${sino(mi * 60 + x)} 초예요.`, hint: { msg: `1분은 60초예요. ${mi}분은 ${mi * 60}초, 여기에 ${x}초를 더해요.` } }));
  };
  const toMinSec = (ctx) => {
    const mi = randInt(1, 3), x = randInt(1, 11) * 5, n = mi * 60 + x;
    const { L, R } = ctx.layout();
    const c = createClock({ t: T(10, 0), seconds: true, ring: true });
    L.append(c.el, el('p', { class: 'c-elapsed' }, '60초 = 1분'));
    R.append(promptEl(`${n}초는 몇 분 몇 초일까요?`, `${sino(n)} 초는 몇 분 몇 초일까요?`));
    R.append(choiceGrid(ctx, opts(`${mi}분 ${x}초`, [`${Math.floor(n / 100)}분 ${n % 100}초`, `${mi + 1}분 ${x}초`, `${mi}분 ${x + 10}초`, `${n}분`], 4), { rightSay: `딩동댕! ${sino(mi)} 분 ${sino(x)} 초예요.`, hint: { msg: `60초가 1분이에요. ${n}초에서 60초씩 묶어 봐요.` } }));
  };
  qs.push(toSec, readSec, toMinSec);
  qs.push((ctx) => {
    const h = randInt(1, 11), m = randInt(1, 11) * 5, s = randInt(1, 11) * 5;
    makeTask(ctx, {
      prompt: `${tt(h, m, s)}를 만들어 보세요.`, say: `${ts(h, m, s)}를 만들어 보세요.`,
      start: T(randInt(1, 12), randInt(0, 11) * 5, 0), ring: true, seconds: true, minuteStep: 5, secondStep: 5,
      check: (p) => {
        if (p.s !== s) return { msg: `초록 초바늘이 ${s}초를 가리키게 해요(${jo(s / 5, '을/를')} 가리켜요).`, mark: (c) => { c.focus('second'); c.markRing(s / 5, true); } };
        if (p.m !== m) return { msg: `긴바늘이 ${m}분을 가리키게 해요.`, mark: (c) => { c.focus('minute'); c.markRing(m / 5, true); } };
        if (p.h !== h) return { msg: `짧은바늘이 ${jo(h, '과/와')} ${nh(h)} 사이에 오게 해요.`, mark: (c) => { c.markNumber([h, nh(h)]); c.focus('hour'); } };
        return null;
      },
    });
  });
  qs.push(readSec, toSec);
  return qs;
}

/** 시간의 덧셈과 뺄셈 */
const hmsOf = (sec) => [Math.floor(sec / 3600), Math.floor((sec % 3600) / 60), sec % 60];
function calcTable(a, b, op, res, { unitsTop = ['시', '분', '초'], showAns = false, carries = ['', '', ''] } = {}) {
  const row = (cls, opc, vals, u) => el('tr', { class: cls }, el('td', { class: 'op' }, opc), ...vals.flatMap((v, i) => [el('td', {}, v), el('td', { class: 'u' }, v === '' ? '' : u[i])]));
  const units = unitsTop;
  const tb = el('table', { class: 'c-calc', 'aria-label': '세로셈' });
  tb.append(el('tr', {}, el('td'), ...carries.flatMap((c) => [el('td', {}, el('span', { class: 'carry' }, c)), el('td')])));
  tb.append(row('', '', a, units[0]));
  tb.append(row('', op, b, units[1]));
  tb.append(row('sum', '', showAns ? res.map((v) => el('span', { class: 'ans' }, v)) : res.map(() => '?'), units[2]));
  return tb;
}
function g3Calc() {
  const kinds = shuffle(['tp', 'tp', 'dd', 'dd', 'tm', 'tm', 'td', 'tp']);
  return kinds.map((k) => (ctx) => {
    let A, B, R0, units, op, prompt, say, ansText, ansSay, isPoint, wrongs;
    const P = ['시', '분', '초'], D = ['시간', '분', '초'];
    if (k === 'tp') { // 시각 + 시간 = 시각
      A = T(randInt(1, 9), randInt(10, 50), randInt(10, 55)); B = randInt(10, 45) * 60 + randInt(15, 55);
      R0 = A + B; op = '+'; units = [P, D, P]; isPoint = true;
      const [h, m, s] = hmsOf(A), [bm, bs] = [Math.floor(B / 60), B % 60];
      prompt = `${tt(h, m, s)}에서 ${bm}분 ${bs}초가 지난 시각은?`; say = `${ts(h, m, s)}에서 ${sino(bm)} 분 ${sino(bs)} 초가 지난 시각은 몇 시 몇 분 몇 초일까요?`;
    } else if (k === 'td') { // 시각 - 시간 = 시각
      A = T(randInt(2, 10), randInt(5, 40), randInt(5, 40)); B = randInt(10, 50) * 60 + randInt(15, 55);
      R0 = A - B; op = '−'; units = [P, D, P]; isPoint = true;
      const [h, m, s] = hmsOf(A), [bm, bs] = [Math.floor(B / 60), B % 60];
      prompt = `${tt(h, m, s)}에서 ${bm}분 ${bs}초 전의 시각은?`; say = `${ts(h, m, s)}에서 ${sino(bm)} 분 ${sino(bs)} 초 전의 시각은 몇 시 몇 분 몇 초일까요?`;
    } else if (k === 'dd') { // 시간 + 시간
      A = randInt(10, 50) * 60 + randInt(10, 55); B = randInt(10, 40) * 60 + randInt(20, 55);
      R0 = A + B; op = '+'; units = [D, D, D]; isPoint = false;
      prompt = `${secText(A)} + ${secText(B)} = ?`; say = `${secSay(A)} 더하기 ${secSay(B)}는 얼마일까요?`;
    } else { // 시각 - 시각 = 걸린 시간
      const st = T(randInt(1, 9), randInt(5, 55), randInt(5, 55));
      const dur = randInt(15, 80) * 60 + randInt(5, 55);
      A = st + dur; B = st; R0 = dur; op = '−'; units = [P, P, D]; isPoint = false;
      const [h1, m1, s1] = hmsOf(B), [h2, m2, s2] = hmsOf(A);
      prompt = `${tt(h1, m1, s1)}에 시작해서 ${tt(h2, m2, s2)}에 끝났어요. 걸린 시간은?`; say = `${ts(h1, m1, s1)}에 시작해서 ${ts(h2, m2, s2)}에 끝났어요. 걸린 시간은 얼마일까요?`;
    }
    const fmt = (sec) => { if (isPoint) { const [h, m, s] = hmsOf(sec); return tt(h, m, s); } return secText(sec); };
    const fsay = (sec) => { if (isPoint) { const [h, m, s] = hmsOf(sec); return ts(h, m, s); } return secSay(sec); };
    ansText = fmt(R0); ansSay = fsay(R0);
    wrongs = [fmt(R0 + 60), fmt(R0 - 60), fmt(isPoint || R0 > 3600 ? R0 + 3600 : R0 + 600), fmt(R0 + 40), fmt(R0 - 40)];
    // 받아올림/받아내림
    const a = hmsOf(A), b = hmsOf(B), r = hmsOf(R0);
    const carries = ['', '', ''];
    if (op === '+') { if (a[2] + b[2] >= 60) carries[1] = '+1'; if (a[1] + b[1] + (a[2] + b[2] >= 60 ? 1 : 0) >= 60) carries[0] = '+1'; }
    else { if (a[2] < b[2]) { carries[2] = '+60'; carries[1] = '−1'; } const am = a[1] - (a[2] < b[2] ? 1 : 0); if (am < b[1]) { carries[1] = (carries[1] ? '−1 ' : '') + '+60'; carries[0] = '−1'; } }
    const { L, R } = ctx.layout();
    const noHour = !a[0] && !b[0] && !r[0];
    if (noHour) units = units.map((u) => u.slice(1));
    if (noHour) carries.shift();
    const shown = (v) => (noHour ? v.slice(1) : v).map((x) => String(x));
    const shownOp = (v) => shown(v).map((x, i) => (!noHour && i === 0 && x === '0' ? '' : x));
    let tbl = calcTable(shownOp(a), shownOp(b), op, shown(r), { unitsTop: units });
    L.append(tbl);
    if (isPoint) {
      const c = createClock({ t: A, seconds: true, ring: true });
      c.el.style.width = 'min(100%, 300px)';
      L.append(c.el);
      ctx.onSolved = () => { c.linear = false; c.animateTo(R0, 2200, { forward: op === '+' }); };
    }
    R.append(promptEl(prompt, say));
    R.append(choiceGrid(ctx, opts(ansText, shuffle(wrongs), 4), {
      cls: 'two',
      rightSay: `딩동댕! ${ie(ansSay)}.`,
      hint: { msg: op === '+' ? '초는 초끼리, 분은 분끼리 더해요. 60초는 1분, 60분은 1시간으로 받아올려요.' : '초는 초끼리, 분은 분끼리 빼요. 모자라면 1분을 60초로, 1시간을 60분으로 받아내려요.' },
      onRight: () => { const nt = calcTable(shownOp(a), shownOp(b), op, shown(r), { unitsTop: units, showAns: true, carries }); tbl.replaceWith(nt); tbl = nt; ctx.onSolved?.(); },
    }));
  });
}

/* ═════════════ 단계 목록 ═════════════ */
export const GRADES = {
  1: { name: '1학년', emoji: '🐣', sub: '몇 시, 몇 시 30분' },
  2: { name: '2학년', emoji: '🐥', sub: '몇 시 몇 분, 걸린 시간, 하루' },
  3: { name: '3학년', emoji: '🦉', sub: '초, 시간 더하기·빼기' },
};
export const STAGES = [
  { id: 'g1-intro', grade: 1, e: '👀', title: '시계 알아보기', sub: '짧은바늘·긴바늘', tour: true },
  { id: 'g1-oclock', grade: 1, e: '🕓', title: '몇 시 읽기', sub: '긴바늘이 12에 있을 때', questions: g1Oclock, learn: 'oclock' },
  { id: 'g1-make', grade: 1, e: '✋', title: '몇 시 만들기', sub: '바늘을 움직여요', questions: g1MakeOclock },
  { id: 'g1-half', grade: 1, e: '🕞', title: '몇 시 30분', sub: '긴바늘이 6에 있을 때', questions: g1Half, learn: 'half' },
  { id: 'g1-day', grade: 1, e: '🌞', title: '하루 생활', sub: '일어나기부터 잠자기까지', questions: g1Day },
  { id: 'g2-five', grade: 2, e: '🖐️', title: '5분씩 세기', sub: '긴바늘이 1이면 5분', questions: g2Five, learn: 'five' },
  { id: 'g2-one', grade: 2, e: '☝️', title: '1분 단위', sub: '작은 눈금 한 칸 = 1분', questions: g2One, learn: 'one' },
  { id: 'g2-before', grade: 2, e: '⏪', title: '몇 시 몇 분 전', sub: '3시 10분 전', questions: g2Before, learn: 'before' },
  { id: 'g2-hour', grade: 2, e: '🔄', title: '1시간 = 60분', sub: '긴바늘 한 바퀴', questions: g2Hour, learn: 'hour' },
  { id: 'g2-elapsed', grade: 2, e: '⏱️', title: '걸린 시간', sub: '시작과 끝 시계', questions: g2Elapsed },
  { id: 'g2-ampm', grade: 2, e: '🌗', title: '오전·오후', sub: '하루는 24시간', questions: g2Ampm, learn: 'ampm' },
  { id: 'g2-cal', grade: 2, e: '📅', title: '달력', sub: '1주일 = 7일, 1년 = 12개월', questions: g2Calendar },
  { id: 'g3-sec', grade: 3, e: '💚', title: '초바늘과 초', sub: '1분 = 60초', questions: g3Sec, learn: 'sec' },
  { id: 'g3-calc', grade: 3, e: '➕', title: '시간 더하기·빼기', sub: '시·분·초 계산', questions: g3Calc, learn: 'calc' },
];
export { hmsOf, calcTable };
