// 🕐 시계 놀이터 — 짧은바늘(시침)·긴바늘(분침) 읽기부터 걸린 시간, 초, 시간 계산까지
import { topbar, footer, router, el, $, speak, stopSpeak, sayButton, sfx, cheer, oops, toast, store, dots, resultView, sleep, randInt, pick } from '../kit/kit.js';
import { timeSay, sino, counter, josa } from '../kit/ko.js';
import { createClock, clockButtons, handLegend, T, parts } from './clock.js';
import { STAGES, GRADES, dayBar, calcTable } from './stages.js';
import { tt, ts, promptEl, countBy5, durText } from './lib.js';

const db = store('clock');
const main = $('#main');
let cleanups = [];
const onLeave = (fn) => cleanups.push(fn);
function leave() { cleanups.forEach((f) => { try { f(); } catch {} }); cleanups = []; document.body.classList.remove('c-board-mode'); }
const doneMap = () => db.get('done', {});
function markDone(id, n) { const d = doneMap(); d[id] = Math.max(d[id] || 0, n); db.set('done', d); }
const stageOf = (id) => STAGES.find((s) => s.id === id);
const later = (fn, ms) => { const t = setTimeout(fn, ms); onLeave(() => clearTimeout(t)); };

const HELP = '시계 놀이터예요. 짧은바늘은 몇 시, 긴바늘은 몇 분을 알려 줘요. 학년을 고르고 단계를 골라요.';

/* ═════════════ 처음 화면 ═════════════ */
function home() {
  leave();
  topbar({ title: '시계 놀이터', emoji: '🕐', home: '../', help: HELP });
  const now = new Date();
  const hero = createClock({ t: T(now.getHours(), now.getMinutes(), now.getSeconds()), seconds: true, label: '지금 시각' });
  const iv = setInterval(() => { const d = new Date(); hero.set(T(d.getHours(), d.getMinutes(), d.getSeconds())); }, 1000);
  onLeave(() => clearInterval(iv));
  const done = doneMap();
  const grades = el('div', { class: 'c-grades' });
  for (const g of [1, 2, 3]) {
    const list = STAGES.filter((s) => s.grade === g);
    const n = list.filter((s) => done[s.id]).length;
    grades.append(el('a', { class: `c-grade g${g}`, href: `#g/${g}`, onclick: () => sfx.tap() },
      el('span', { class: 'n' }, GRADES[g].emoji),
      el('div', {}, el('div', { class: 'n' }, GRADES[g].name), el('small', {}, GRADES[g].sub), el('div', { class: 'prog' }, `⭐ ${n} / ${list.length}`))));
  }
  main.replaceChildren(
    el('div', { class: 'c-hero' }, hero.el, el('div', {},
      el('h2', { class: 'k-h' }, '몇 학년이에요?'),
      el('p', { class: 'k-sub' }, '짧은바늘(시침)과 긴바늘(분침)을 움직이며 시계 읽기를 배워요.'),
      handLegend())),
    grades,
    el('div', { class: 'k-card c-board-link' },
      el('div', {}, el('b', { style: { fontFamily: 'var(--round)', fontSize: '26px', fontWeight: 400 } }, '👩‍🏫 선생님 칠판'), el('p', {}, '전자칠판에 큰 시계를 띄워 함께 읽어요.')),
      el('a', { class: 'k-btn blue', href: '#board' }, '큰 시계 열기 ➜')));
  later(() => speak('시계 놀이터예요. 몇 학년이에요? 학년을 골라요.'), 300);
}

/* ═════════════ 학년별 단계 ═════════════ */
function gradePage(g) {
  leave();
  g = Number(g) || 1;
  db.set('grade', g);
  topbar({ title: `시계 놀이터 · ${GRADES[g].name}`, emoji: '🕐', home: '../', back: () => (location.hash = ''), help: '배울 단계를 골라요. 다 끝낸 단계에는 별이 붙어요.' });
  const done = doneMap();
  const tiles = el('div', { class: 'k-tiles' });
  STAGES.filter((s) => s.grade === g).forEach((s, i) => {
    const n = done[s.id] || 0;
    tiles.append(el('a', { class: 'k-tile' + (n ? ' done' : ''), href: `#s/${s.id}`, onclick: () => sfx.tap() },
      n ? el('span', { class: 'k-badge done', 'aria-label': `별 ${n}개` }, '⭐'.repeat(n)) : null,
      el('span', { class: 'e', 'aria-hidden': 'true' }, s.e),
      el('span', { class: 'num' }, `${i + 1}단계`),
      el('b', {}, s.title),
      el('small', {}, s.sub)));
  });
  const other = el('div', { class: 'k-row center', style: { marginTop: '22px' } },
    ...[1, 2, 3].filter((x) => x !== g).map((x) => el('a', { class: 'k-btn small', href: `#g/${x}` }, `${GRADES[x].emoji} ${GRADES[x].name}`)),
    el('a', { class: 'k-btn small', href: '#board' }, '👩‍🏫 선생님 칠판'));
  main.replaceChildren(el('h2', { class: 'k-h' }, `${GRADES[g].emoji} ${GRADES[g].name} — 단계를 골라요`), el('p', { class: 'k-sub' }, GRADES[g].sub), tiles, other);
  later(() => speak(`${sino(g)} 학년이에요. 배울 단계를 골라요.`), 300);
}

/* ═════════════ 단계 시작 ═════════════ */
function stagePage(id) {
  leave();
  const st = stageOf(id);
  if (!st) { location.hash = ''; return; }
  const back = () => (location.hash = `#g/${st.grade}`);
  topbar({ title: st.title, emoji: st.e, home: '../', back, help: '스피커 단추를 누르면 다시 읽어 줘요. 바늘은 손가락으로 끌거나, 빼기 더하기 단추로 움직여요.' });
  if (st.tour) return tour(st);
  if (st.learn && LEARN[st.learn]) return learnPage(st);
  quiz(st);
}

/* ── 문제 풀기 ── */
function quiz(st) {
  leave();
  const qs = st.questions();
  let i = 0, right = 0;
  const show = () => {
    stopSpeak();
    if (i >= qs.length) return finish();
    const box = el('div', { class: 'c-qbox' });
    main.replaceChildren(
      el('div', { class: 'c-topline' }, el('span', { class: 'c-stage-name' }, `${st.e} ${st.title}`), dots(qs.length, i, i)),
      box);
    let first = true;
    const ctx = {
      box, solved: false,
      layout(cls = '') {
        const L = el('div', { class: 'c-left ' + cls }), R = el('div', { class: 'c-right' });
        box.append(el('div', { class: 'c-play' }, L, R));
        ctx.L = L; ctx.R = R;
        return { L, R };
      },
      hint(h) {
        if (!h) return;
        const msg = typeof h === 'string' ? h : h.msg;
        const say = typeof h === 'string' ? h : h.say;
        ctx.R.querySelector('.c-hint')?.remove();
        const p = el('p', { class: 'c-hint', role: 'status' }, '💡 ', msg);
        const anchor = ctx.R.querySelector('.c-choices, .k-btn.blue');
        if (anchor) anchor.after(p); else ctx.R.append(p);
        if (say !== '') setTimeout(() => speak(say ?? msg), 500);
      },
      ok(target, sayText) {
        if (ctx.solved) return;
        ctx.solved = true;
        if (first) right++;
        ctx.R.querySelector('.c-hint')?.remove();
        cheer(target, { sayText });
        const last = i === qs.length - 1;
        const nb = el('button', { class: 'k-btn star c-next', type: 'button', onclick: () => { sfx.tap(); i++; show(); } }, last ? '결과 보기 🏁' : '다음 ➜');
        ctx.R.append(nb);
        setTimeout(() => nb.focus({ preventScroll: true }), 50);
      },
      bad(target, h) {
        first = false;
        oops(target);
        ctx.hint(h);
      },
    };
    qs[i](ctx);
  };
  const finish = () => {
    const n = right / qs.length >= 0.9 ? 3 : right / qs.length >= 0.6 ? 2 : 1;
    markDone(st.id, n);
    const list = STAGES.filter((s) => s.grade === st.grade);
    const nx = list[list.indexOf(st) + 1];
    main.replaceChildren(resultView({
      right, total: qs.length,
      again: () => quiz(st),
      next: nx ? () => (location.hash = `#s/${nx.id}`) : null,
      home: () => (location.hash = `#g/${st.grade}`),
    }));
  };
  show();
}

/* ═════════════ 1학년 ① 시계 알아보기 (둘러보기) ═════════════ */
function tour(st) {
  const c = createClock({ t: T(3, 0), label: '시계' });
  const legend = handLegend();
  const say = el('p', { class: 'c-say-now', 'aria-live': 'polite' });
  const left = el('div', { class: 'c-left' }, c.el, legend);
  const right = el('div', { class: 'c-right' });
  main.replaceChildren(el('div', { class: 'c-play' }, left, right));
  let k = 0, run = 0;
  const STEPS = [
    { text: '시계에는 1부터 12까지 숫자가 있어요.', say: '시계에는 일부터 십이까지 숫자가 있어요. 함께 세어 봐요.',
      act: async (my) => { c.clearMarks(); c.set(T(3, 0)); await sleep(1600); for (let n = 1; n <= 12 && my === run; n++) { c.markNumber(n); sfx.pop(); await sleep(450); } if (my === run) c.markNumber(null, false); } },
    { text: el('span', {}, el('span', { class: 'c-h' }, '짧은바늘'), '은 시침이에요. ', el('b', {}, '몇 시'), '인지 알려 줘요.'), say: '짧은바늘은 시침이에요. 몇 시인지 알려 줘요. 짧은바늘이 삼을 가리키니까 세 시예요.',
      act: async () => { c.clearMarks(); c.set(T(3, 0)); c.focus('hour'); c.markNumber(3); } },
    { text: el('span', {}, el('span', { class: 'c-m' }, '긴바늘'), '은 분침이에요. ', el('b', {}, '몇 분'), '인지 알려 줘요.'), say: '긴바늘은 분침이에요. 몇 분인지 알려 줘요. 긴바늘이 십이에 있으면 딱 몇 시예요.',
      act: async () => { c.clearMarks(); c.set(T(3, 0)); c.focus('minute'); c.markNumber(12); } },
    { text: '긴바늘이 한 바퀴 돌면, 짧은바늘은 숫자 한 칸을 가요.', say: '긴바늘이 한 바퀴 돌면, 짧은바늘은 숫자 한 칸을 가요. 세 시에서 네 시가 돼요.',
      act: async (my) => { c.clearMarks(); c.set(T(3, 0)); c.markNumber([3, 4]); await sleep(900); if (my !== run) return; c.linear = true; c.sector(0, 0.01); const off = (t, src) => { if (src === 'anim' && my === run) c.sector(0, Math.max(0.01, ((t - T(3, 0)) / 60))); }; c.on(off); await c.animateTo(T(4, 0), 6000); c.linear = false; if (my === run) { c.sector(0, 60); say.textContent = '60분 = 1시간'; } },
      replay: true },
    { text: '바늘을 손가락으로 움직여 보세요. 시각을 읽어 줄게요.', say: '이제 바늘을 손가락으로 움직여 보세요. 바깥쪽을 잡으면 긴바늘, 안쪽을 잡으면 짧은바늘이 움직여요. 손을 떼면 시각을 읽어 줄게요.',
      act: async () => { c.clearMarks(); c.setDrag(true); markDone(st.id, 3); }, free: true },
  ];
  const ctl = el('div', { class: 'c-tools' });
  const btns = clockButtons(c, { hour: true, minute: 5, after: (t) => { const p = parts(t); say.textContent = tt(p.h, p.m); speak(timeSay(p.h, p.m)); } });
  c.onRelease((t) => { const p = parts(t); say.textContent = tt(p.h, p.m); speak(timeSay(p.h, p.m)); });
  const digBtn = el('button', { class: 'k-btn small c-toggle', type: 'button', 'aria-pressed': 'false', onclick: () => { sfx.tap(); c.setDigital(!c.digitalShown); digBtn.setAttribute('aria-pressed', String(c.digitalShown)); } }, '🔢 숫자 시계');
  const ringBtn = el('button', { class: 'k-btn small c-toggle', type: 'button', 'aria-pressed': 'false', onclick: () => { sfx.tap(); c.setRing(!c.ring); ringBtn.setAttribute('aria-pressed', String(c.ring)); } }, '5·10·15 분 숫자');
  ctl.append(ringBtn, digBtn);
  const render = () => {
    run++;
    const my = run;
    const s = STEPS[k];
    c.stop(); c.setDrag(false); c.linear = false;
    say.textContent = '';
    btns.remove(); ctl.remove();
    left.classList.toggle('small', !!s.free); if (s.free) { left.append(btns, ctl, say); }
    else left.append(say);
    right.replaceChildren(
      el('div', { class: 'c-steps' }, dots(STEPS.length, k, k)),
      promptEl(s.text, s.say),
      el('div', { class: 'k-row' },
        k > 0 ? el('button', { class: 'k-btn', type: 'button', onclick: () => { sfx.tap(); k--; render(); } }, '◀ 앞으로') : null,
        s.replay ? el('button', { class: 'k-btn', type: 'button', onclick: () => { sfx.tap(); render(); } }, '▶ 다시 보기') : null,
        k < STEPS.length - 1 ? el('button', { class: 'k-btn star', type: 'button', onclick: () => { sfx.tap(); k++; render(); } }, '다음 ▶')
          : el('a', { class: 'k-btn star', href: '#s/g1-oclock' }, '몇 시 읽기 ➜')));
    s.act(my);
  };
  onLeave(() => { run++; c.stop(); });
  render();
}

/* ═════════════ 배우기 화면 ═════════════ */
function learnShell(st, { visual, title, say, explain, actions = [] }) {
  visual.classList.add('c-vis');
  const left = el('div', { class: 'c-left' }, visual);
  const right = el('div', { class: 'c-right' },
    promptEl(title, say),
    ...(explain || []).map((x) => el('p', { class: 'c-explain' }, x)),
    el('div', { class: 'k-row' }, ...actions),
    el('div', { class: 'k-row' }, el('button', { class: 'k-btn star', type: 'button', onclick: () => { sfx.tap(); quiz(st); } }, '✏️ 문제 풀기 ➜')));
  main.replaceChildren(el('div', { class: 'c-topline' }, el('span', { class: 'c-stage-name' }, `${st.e} ${st.title} · 알아보기`)), el('div', { class: 'c-play' }, left, right));
  return { left, right };
}
const actBtn = (label, fn) => el('button', { class: 'k-btn', type: 'button', onclick: () => { sfx.tap(); fn(); } }, label);
let learnRun = 0;

const LEARN = {
  oclock(st) {
    const c = createClock({ t: T(3, 0) });
    const cap = el('p', { class: 'c-say-now' }, '3시');
    c.markNumber(3); c.focus('hour');
    learnShell(st, {
      visual: el('div', { class: 'c-clock-wrap' }, c.el, handLegend(), cap),
      title: '긴바늘이 12에 있으면 몇 시!', say: '긴바늘이 십이에 있으면 딱 몇 시예요. 짧은바늘이 가리키는 숫자를 읽어요. 짧은바늘이 삼을 가리키니까 세 시예요.',
      explain: [el('span', {}, el('span', { class: 'c-m' }, '긴바늘'), '이 12를 가리키면 ', el('b', {}, "'몇 시'"), '예요.'), el('span', {}, el('span', { class: 'c-h' }, '짧은바늘'), '이 가리키는 숫자를 읽어요.')],
      actions: [actBtn('🎲 다른 시각', async () => {
        let h; do { h = randInt(1, 12); } while (h === c.parts().h);
        c.clearMarks(); cap.textContent = '';
        await c.animateTo(T(h, 0), 1500, { forward: false });
        c.markNumber(h); c.focus('hour'); cap.textContent = `${h}시`; speak(`짧은바늘이 ${josa(sino(h), '을/를')} 가리켜요. ${timeSay(h, 0)}예요.`);
      })],
    });
  },
  half(st) {
    const c = createClock({ t: T(3, 0) });
    const cap = el('p', { class: 'c-say-now' }, '');
    const play = async () => {
      const my = ++learnRun;
      c.clearMarks(); c.set(T(3, 0)); cap.textContent = '3시'; c.linear = true;
      await sleep(600);
      if (my !== learnRun) return;
      await c.animateTo(T(3, 30), 3500);
      if (my !== learnRun) return;
      c.sector(0, 30); c.markNumber([3, 4, 6]); cap.textContent = '3시 30분';
    };
    learnShell(st, {
      visual: el('div', {}, c.el, handLegend(), cap),
      title: '긴바늘이 6에 있으면 30분!', say: '긴바늘이 반 바퀴 돌아 육을 가리키면 삼십 분이에요. 짧은바늘은 삼과 사 사이에 있어요. 그래서 세 시 삼십 분이에요.',
      explain: [el('span', {}, el('span', { class: 'c-m' }, '긴바늘'), '이 반 바퀴 돌아 6을 가리키면 ', el('b', {}, '30분'), '이에요.'), el('span', {}, el('span', { class: 'c-h' }, '짧은바늘'), '은 3과 4 사이에 있어요. 지나온 숫자 3을 읽어요 → ', el('b', {}, '3시 30분'))],
      actions: [actBtn('▶ 다시 보기', play)],
    });
    onLeave(() => { learnRun++; c.stop(); });
    play();
  },
  five(st) {
    const c = createClock({ t: T(2, 0), ring: true });
    const cap = el('p', { class: 'c-say-now' }, '');
    const play = async () => {
      const my = ++learnRun;
      c.clearMarks(); c.set(T(2, 0));
      speak('오, 십, 십오, 이십, 이십오, 삼십, 삼십오, 사십, 사십오, 오십, 오십오, 육십', { rate: 0.8 });
      for (let k = 1; k <= 12 && my === learnRun; k++) {
        await c.animateTo(T(2, 0) + k * 300, 450);
        if (my !== learnRun) return;
        c.markRing(k % 12 === 0 ? 11 : k); cap.textContent = `${k * 5}분`; sfx.pop();
        await sleep(250);
      }
      if (my === learnRun) { cap.textContent = '60분 → 한 바퀴!'; c.markRing(null); }
    };
    learnShell(st, {
      visual: el('div', {}, c.el, cap),
      title: '숫자 한 칸은 5분!', say: '긴바늘이 숫자 한 칸을 가면 오 분이에요. 긴바늘이 일을 가리키면 오 분, 이를 가리키면 십 분. 오씩 세어 봐요.',
      explain: [el('span', {}, el('span', { class: 'c-m' }, '긴바늘'), '이 1을 가리키면 5분, 2를 가리키면 10분, 3을 가리키면 15분 …'), '바깥 노란 띠의 숫자를 보며 5씩 세어요.'],
      actions: [actBtn('▶ 5씩 세어 보기', play)],
    });
    onLeave(() => { learnRun++; c.stop(); });
  },
  one(st) {
    const c = createClock({ t: T(4, 15), ring: true });
    const cap = el('p', { class: 'c-say-now' }, '');
    const play = async () => {
      const my = ++learnRun;
      c.clearMarks(); c.set(T(4, 0)); cap.textContent = '';
      await countBy5(c, 15, { say: false });
      speak('오, 십, 십오. 그리고 작은 눈금 두 칸, 십육, 십칠. 네 시 십칠 분이에요.', { rate: 0.85 });
      await c.animateTo(T(4, 15), 600);
      cap.textContent = '15분';
      for (const m of [16, 17]) {
        await sleep(900); if (my !== learnRun) return;
        await c.animateTo(T(4, m), 400); c.markTicks(16, m); cap.textContent = `${m}분`; sfx.pop();
      }
      if (my === learnRun) cap.textContent = '4시 17분';
    };
    learnShell(st, {
      visual: el('div', {}, c.el, cap),
      title: '작은 눈금 한 칸은 1분!', say: '작은 눈금 한 칸은 일 분이에요. 큰 숫자까지 오씩 세고, 작은 눈금을 하나씩 더 세어요.',
      explain: ['큰 숫자까지 5씩 세고(5, 10, 15), 작은 눈금을 1씩 더 세어요(16, 17).', '긴바늘이 한 바퀴 돌면 작은 눈금 60칸 = 60분이에요.'],
      actions: [actBtn('▶ 4시 17분 세어 보기', play)],
    });
    onLeave(() => { learnRun++; c.stop(); });
  },
  before(st) {
    const c = createClock({ t: T(2, 50), ring: true });
    c.sector(50, 60, '#ef5d24'); c.markNumber(3);
    learnShell(st, {
      visual: el('div', {}, c.el, el('p', { class: 'c-say-now' }, '2시 50분 = 3시 10분 전')),
      title: '2시 50분은 3시 10분 전!', say: '두 시 오십 분에서 긴바늘이 십 분 더 가면 세 시가 돼요. 그래서 두 시 오십 분을 세 시 십 분 전이라고도 해요.',
      explain: ['2시 50분에서 10분이 더 지나면 3시가 돼요.', el('span', {}, '그래서 2시 50분을 ', el('b', {}, '3시 10분 전'), '이라고도 말해요.')],
      actions: [actBtn('🎲 다른 시각', async () => {
        const k = pick([5, 10, 15]), h = randInt(1, 12), H = (h % 12) + 1;
        c.clearMarks(); await c.animateTo(T(h, 60 - k), 1200, { forward: false });
        c.sector(60 - k, 60, '#ef5d24'); c.markNumber(H);
        const cap = main.querySelector('.c-say-now'); cap.textContent = `${h}시 ${60 - k}분 = ${H}시 ${k}분 전`;
        speak(`${timeSay(h, 60 - k)}은 ${timeSay(H, k)} 전이에요.`);
      })],
    });
  },
  hour(st) {
    const c = createClock({ t: T(2, 0), ring: true });
    const cap = el('p', { class: 'c-say-now' }, '');
    const play = async () => {
      const my = ++learnRun;
      c.clearMarks(); c.set(T(2, 0)); c.markNumber([2, 3]); cap.textContent = '0분';
      c.linear = true;
      const off = (t, src) => { if (src === 'anim' && my === learnRun) { const m = Math.floor((t - T(2, 0)) / 60); cap.textContent = `${Math.min(60, m)}분`; c.sector(0, Math.max(0.01, (t - T(2, 0)) / 60)); } };
      c.on(off);
      await sleep(400);
      await c.animateTo(T(3, 0), 7000);
      c.linear = false;
      if (my === learnRun) { cap.textContent = '60분 = 1시간'; c.sector(0, 60); }
    };
    learnShell(st, {
      visual: el('div', {}, c.el, cap),
      title: '긴바늘 한 바퀴 = 60분 = 1시간', say: '긴바늘이 한 바퀴 도는 데 육십 분이 걸려요. 그동안 짧은바늘은 이에서 삼으로 한 칸 가요. 육십 분은 한 시간이에요.',
      explain: [el('span', {}, el('span', { class: 'c-m' }, '긴바늘'), '이 한 바퀴 도는 동안 ', el('span', { class: 'c-h' }, '짧은바늘'), '은 숫자 한 칸(2 → 3)을 가요.'), el('span', {}, el('b', {}, '60분 = 1시간'), ' · 1시간 20분 = 80분')],
      actions: [actBtn('▶ 한 바퀴 돌려 보기', play)],
    });
    onLeave(() => { learnRun++; c.stop(); });
    play();
  },
  ampm(st) {
    const c = createClock({ t: T(0, 0), digital: true, ampm: true });
    const day = dayBar({ mark: 0 });
    c.on((t) => day.setMark(t / 3600));
    const play = async () => {
      const my = ++learnRun;
      c.set(T(0, 0)); c.linear = true;
      await sleep(300);
      if (my !== learnRun) return;
      await c.animateTo(T(23, 59, 59), 12000);
      c.linear = false;
    };
    learnShell(st, {
      visual: el('div', { style: { width: '100%' } }, el('div', { style: { width: 'min(100%, calc(100vh - 420px), 480px)', margin: '0 auto' } }, c.el), day),
      title: '하루는 24시간이에요', say: '밤 열두 시부터 낮 열두 시까지는 오전, 낮 열두 시부터 밤 열두 시까지는 오후예요. 짧은바늘은 하루에 두 바퀴 돌아요. 하루는 스물네 시간이에요.',
      explain: [el('span', {}, '밤 12시 → 낮 12시는 ', el('b', {}, '오전'), '(12시간)'), el('span', {}, '낮 12시 → 밤 12시는 ', el('b', {}, '오후'), '(12시간)'), el('span', {}, el('span', { class: 'c-h' }, '짧은바늘'), '은 하루에 두 바퀴 돌아요. 하루 = 24시간')],
      actions: [actBtn('▶ 하루 돌려 보기', play)],
    });
    onLeave(() => { learnRun++; c.stop(); });
  },
  sec(st) {
    const c = createClock({ t: T(10, 10, 0), seconds: true, ring: true });
    const cap = el('p', { class: 'c-say-now' }, '');
    const play = async () => {
      const my = ++learnRun;
      c.set(T(10, 10, 0)); c.linear = true; cap.textContent = '0초';
      const off = (t, src) => { if (src === 'anim' && my === learnRun) { const s = Math.floor(t - T(10, 10, 0)); cap.textContent = s >= 60 ? '60초 = 1분' : `${s}초`; } };
      c.on(off);
      await sleep(300);
      await c.animateTo(T(10, 11, 0), 8000);
      c.linear = false;
      if (my === learnRun) { cap.textContent = '60초 = 1분'; c.markTicks(11, 11); }
    };
    learnShell(st, {
      visual: el('div', {}, c.el, handLegend(true), cap),
      title: '초바늘 한 바퀴 = 60초 = 1분', say: '초록색 초바늘은 가장 가늘고 빨리 돌아요. 작은 눈금 한 칸이 일 초예요. 초바늘이 한 바퀴 돌면 육십 초, 일 분이 지나서 긴바늘이 작은 눈금 한 칸을 가요.',
      explain: [el('span', {}, el('span', { class: 'c-s' }, '초바늘'), '은 가장 가늘고 빨리 돌아요. 작은 눈금 한 칸 = ', el('b', {}, '1초')), el('span', {}, '초바늘이 한 바퀴 돌면 ', el('b', {}, '60초 = 1분'), ', 긴바늘이 한 칸 가요.')],
      actions: [actBtn('▶ 1분 지켜보기', play)],
    });
    onLeave(() => { learnRun++; c.stop(); });
    play();
  },
  calc(st) {
    const a = ['1', '40', '30'], b = ['', '20', '45'], r = ['2', '1', '15'];
    let tb = calcTable(a, b, '+', r, { unitsTop: [['시', '분', '초'], ['시간', '분', '초'], ['시', '분', '초']] });
    const steps = [
      ['초끼리 더해요: 30초 + 45초 = 75초. 60초는 1분이니까 15초를 쓰고 1분을 받아올려요.', ['', '+1', ''], ['?', '?', '15']],
      ['분끼리 더해요: 1 + 40분 + 20분 = 61분. 60분은 1시간이니까 1분을 쓰고 1시간을 받아올려요.', ['+1', '+1', ''], ['?', '1', '15']],
      ['시를 써요: 1 + 1 = 2시. 답은 2시 1분 15초예요.', ['+1', '+1', ''], ['2', '1', '15']],
    ];
    const box = el('div', {}, tb);
    const note = el('p', { class: 'c-hint' }, '단추를 눌러 한 단계씩 풀어 봐요.');
    let k = 0;
    learnShell(st, {
      visual: el('div', {}, box),
      title: '1시 40분 30초에서 20분 45초 뒤는?', say: '시간은 초는 초끼리, 분은 분끼리 계산해요. 육십 초는 일 분, 육십 분은 한 시간으로 받아올려요.',
      explain: ['초는 초끼리, 분은 분끼리, 시는 시끼리 계산해요.', '60초 = 1분, 60분 = 1시간으로 받아올리고, 뺄 때 모자라면 받아내려요.', note],
      actions: [actBtn('▶ 한 단계씩', () => {
        const s = steps[Math.min(k, steps.length - 1)];
        const nt = calcTable(a, ['', '20', '45'], '+', s[2], { unitsTop: [['시', '분', '초'], ['', '분', '초'], ['시', '분', '초']], showAns: true, carries: s[1] });
        tb.replaceWith(nt); tb = nt; note.textContent = s[0]; speak(s[0].replace(/(\d+)/g, (x) => sino(+x)).replace(/\+/g, ' 더하기 ').replace(/=/g, ', '));
        k = (k + 1) % (steps.length + 1);
        if (k === 0) { const t0 = calcTable(a, b, '+', ['?', '?', '?'], { unitsTop: [['시', '분', '초'], ['', '분', '초'], ['시', '분', '초']] }); tb.replaceWith(t0); tb = t0; note.textContent = '처음부터 다시 풀어 봐요.'; }
      })],
    });
  },
};
function learnPage(st) {
  LEARN[st.learn](st);
}

/* ═════════════ 선생님 칠판 ═════════════ */
function board() {
  leave();
  document.body.classList.add('c-board-mode');
  topbar({ title: '선생님 칠판', emoji: '👩‍🏫', home: '../', back: () => (location.hash = `#g/${db.get('grade', 1)}`), help: '바늘을 움직이거나 단추로 시각을 만들고, 정답을 보여 주세요.' });
  const cfg = Object.assign({ ring: true, sec: false, level: 5, hidden: true, digital: false, ampm: false }, db.get('board', {}));
  const save = () => db.set('board', cfg);
  const c = createClock({ t: db.get('boardT', T(3, 30)), ring: cfg.ring, seconds: cfg.sec, drag: true, snap: cfg.level >= 5 ? 5 : 1, label: '칠판 시계' });
  c.setDigital(cfg.digital);
  const ans = el('div', { class: 'c-answer' + (cfg.hidden ? ' hidden-ans' : ''), 'aria-live': 'polite' });
  const upd = (t, src) => { const p = c.parts(); ans.textContent = tt(p.h, p.m, cfg.sec ? p.s : null); if (src !== 'anim') db.set('boardT', Math.round(c.t)); };
  c.on(upd);
  const tg = (label, key, fn) => {
    const b = el('button', { class: 'k-btn small c-toggle', type: 'button', 'aria-pressed': String(!!cfg[key]), onclick: () => { sfx.tap(); cfg[key] = !cfg[key]; b.setAttribute('aria-pressed', String(!!cfg[key])); save(); fn(cfg[key]); } }, label);
    return b;
  };
  const levelBtns = el('div', { class: 'c-seg', role: 'group', 'aria-label': '무작위 시각 단위' });
  const LV = [[60, '정각'], [30, '30분'], [5, '5분'], [1, '1분']];
  const drawLv = () => { levelBtns.replaceChildren(...LV.map(([v, l]) => el('button', { type: 'button', 'aria-pressed': String(cfg.level === v), onclick: () => { sfx.tap(); cfg.level = v; c.setSnap(v >= 5 ? 5 : 1); save(); drawLv(); btnRow.replaceWith(btnRow = mkBtns()); } }, l))); };
  const mkBtns = () => clockButtons(c, { hour: true, minute: cfg.level >= 5 ? 5 : 1, second: cfg.sec ? 5 : 0 });
  let btnRow = mkBtns();
  drawLv();
  const showBtn = el('button', { class: 'k-btn star', type: 'button', onclick: () => {
    sfx.tap(); cfg.hidden = !cfg.hidden; save(); ans.classList.toggle('hidden-ans', cfg.hidden); showBtn.textContent = cfg.hidden ? '👀 정답 보이기' : '🙈 정답 가리기';
    if (!cfg.hidden) { const p = c.parts(); speak(ts(p.h, p.m, cfg.sec ? p.s : null)); }
  } }, cfg.hidden ? '👀 정답 보이기' : '🙈 정답 가리기');
  const rnd = async () => {
    sfx.pop();
    const st = cfg.level;
    const m = st === 60 ? 0 : st === 30 ? pick([0, 30]) : Math.floor(randInt(0, 59) / st) * st;
    const s = cfg.sec ? randInt(0, 59) : 0;
    if (!cfg.hidden) { cfg.hidden = true; ans.classList.add('hidden-ans'); showBtn.textContent = '👀 정답 보이기'; save(); }
    await c.animateTo(T(randInt(1, 12), m, s), 1400);
    db.set('boardT', Math.round(c.t));
  };
  const panel = el('div', { class: 'c-panel' },
    ans,
    showBtn,
    el('button', { class: 'k-btn blue', type: 'button', onclick: rnd }, '🎲 아무 시각'),
    el('h2', {}, '무작위 단위'), levelBtns,
    el('h2', {}, '바늘 움직이기'), btnRow,
    el('h2', {}, '보이기'),
    el('div', { class: 'c-tg3' },
      tg('분 숫자 띠', 'ring', (v) => c.setRing(v)),
      tg('🔢 숫자 시계', 'digital', (v) => c.setDigital(v)),
      tg('💚 초바늘', 'sec', (v) => { c.setSeconds(v); btnRow.replaceWith(btnRow = mkBtns()); upd(); })),
    el('button', { class: 'k-btn small', type: 'button', onclick: () => { const p = c.parts(); speak(ts(p.h, p.m, cfg.sec ? p.s : null)); } }, '🔊 시각 읽어 주기'));
  main.replaceChildren(el('div', { class: 'c-board' }, el('div', { class: 'c-left' }, c.el), panel));
  onLeave(() => c.stop());
  // 칠판 자판: R = 아무 시각, Enter = 정답 보이기/가리기, ←/→ = 긴바늘, ↑/↓ = 짧은바늘
  const onKey = (e) => {
    if (e.target.closest?.('input, textarea')) return;
    const st = cfg.level >= 5 ? 5 : 1;
    if (e.key === 'r' || e.key === 'R') rnd();
    else if (e.key === 'Enter' && e.target === document.body) showBtn.click();
    else if (e.key === 'ArrowRight') c.set(c.t + st * 60);
    else if (e.key === 'ArrowLeft') c.set(c.t - st * 60);
    else if (e.key === 'ArrowUp') c.set(c.t + 3600);
    else if (e.key === 'ArrowDown') c.set(c.t - 3600);
    else return;
    e.preventDefault();
  };
  addEventListener('keydown', onKey);
  onLeave(() => removeEventListener('keydown', onKey));
  panel.append(el('p', { class: 'c-keys' }, '⌨️ R 아무 시각 · Enter 정답 · ←→ 긴바늘 · ↑↓ 짧은바늘'));
  upd();
}

/* ═════════════ 시작 ═════════════ */
footer(`
<p><b>관련 성취기준</b><br>
[2수03-07] 시계를 보고 시각을 ‘몇 시 몇 분’까지 읽을 수 있다.<br>
[2수03-08] 1시간과 1분의 관계를 이해하고, 시간을 ‘시간’, ‘분’으로 표현할 수 있다.<br>
[2수03-09] 실생활 문제 상황과 연결하여 1분, 1시간, 1일, 1주일, 1개월, 1년 사이의 관계를 이해한다.<br>
[4수03-13] 1분과 1초의 관계를 이해하고, 초 단위까지 시각을 읽을 수 있다.<br>
[4수03-14] 실생활 문제 상황과 연결하여 초 단위까지의 시간의 덧셈과 뺄셈을 할 수 있다.</p>
<p><b>단계</b> 1학년: 시계 알아보기 → 몇 시 → 몇 시 만들기 → 몇 시 30분 → 하루 생활 · 2학년: 5분 → 1분 → 몇 시 몇 분 전 → 1시간=60분 → 걸린 시간 → 오전·오후 → 달력 · 3학년: 초 → 시간 더하기·빼기</p>
<p><b>전자칠판으로 함께</b> 「👩‍🏫 선생님 칠판」에서 큰 시계를 띄우고 🎲로 시각을 만든 뒤, 학생들이 읽으면 「정답 보이기」로 확인해요. 바늘은 손가락으로 끌거나 −/+ 단추로 움직여요. 긴바늘을 돌리면 짧은바늘도 함께 조금씩 움직여서, 3시 30분에 짧은바늘이 3과 4 사이에 있는 까닭을 보여 줄 수 있어요.<br>
<b>태블릿으로 혼자</b> 학년 → 단계를 고르면 안내를 읽어 주고 문제 8개 안팎을 풀어요. 틀리면 힌트가 나오고 다시 고를 수 있어요. 시간 제한·순위는 없어요.<br>
짧은바늘(시침)은 주황, 긴바늘(분침)은 파랑, 초바늘은 초록으로 늘 같은 색을 써요. 기록(⭐)은 이 기기에만 저장돼요.</p>`);

router({ '': home, g: gradePage, s: stagePage, board });
