// ⌨️ 타자 놀이터 — 3~6학년 한글 두벌식 자판 익히기
// 화면: 처음 → 단계(①~⑦) → 연습 판 → 결과 / 게임(떨어지는 낱말 · 문장 이어 달리기) / 내 기록
// 기록은 이 기기(localStorage `learn.typing.v1`)에만, 이름 없이 남아요.
import { topbar, speak, stopSpeak, sfx, toast, burst, stars, store, footer, router, el, $, shuffle, sayButton } from '../kit/kit.js';
import { createIME, makeGuide, symbolOf, KEY_OF } from './hangul.js';
import { createKeyboard, createHands, howTo, FINGER, FINGER_NAME, symLabel } from './keyboard.js';
import { createTyper, createMeter, fmtTime, totalSyms } from './typer.js';
import { josa } from '../kit/ko.js';
import { STAGES, LESSONS, lessonById, nextLesson, buildLines, RAIN_SETS, RACE_LINES } from './data.js';

const S = store('typing');
const main = $('#main');
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const touchOnly = matchMedia('(hover: none) and (pointer: coarse)').matches;
const go = (h) => { if (location.hash === '#' + h) nav.refresh(); else location.hash = h; };

/* ── 글쇠 받기: 한/영 상태와 상관없이 글쇠 위치(e.code)로 읽어요 ── */
let keyHandler = null;
let cleanup = null;
addEventListener('keydown', (e) => {
  if (!keyHandler || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target?.closest?.('input, textarea, select, [contenteditable]')) return;
  if (/^(Shift|Control|Alt|Meta|CapsLock|Tab|F\d+|Lang\d|HangulMode|Hanja)/.test(e.code) || e.key === 'HangulMode') return;
  if (keyHandler(e.code, e.shiftKey, e.repeat, e) === true) e.preventDefault();
}, true);

function screen(cls = '') {
  stopSpeak();
  cleanup?.(); cleanup = null;
  keyHandler = null;
  main.className = 'k-main ' + cls;
  main.replaceChildren();
}

/* ── 기록 ───────────────────────────── */
const bestOf = (id) => S.get('best', {})[id] || null;
const starsFor = (acc) => (acc >= 95 ? 3 : acc >= 85 ? 2 : 1);
function saveResult(id, r) {
  const all = S.get('best', {});
  const old = all[id] || { stars: 0, cpm: 0, acc: 0 };
  const rec = { stars: Math.max(old.stars, r.stars), cpm: Math.max(old.cpm, r.cpm), acc: Math.max(old.acc, r.acc) };
  all[id] = rec; S.set('best', all);
  const log = S.get('log', []); log.push({ id, cpm: r.cpm, acc: r.acc, at: Date.now() }); S.set('log', log.slice(-40));
  const miss = S.get('miss', {}), hit = S.get('hit', {});
  for (const [k, v] of Object.entries(r.miss || {})) miss[k] = (miss[k] || 0) + v;
  for (const [k, v] of Object.entries(r.hit || {})) hit[k] = (hit[k] || 0) + v;
  S.set('miss', miss); S.set('hit', hit);
  return { newCpm: r.cpm > old.cpm && old.cpm > 0, newAcc: r.acc > old.acc && old.acc > 0, first: !old.stars };
}
const stageDone = (st) => st.lessons.filter((l) => bestOf(l.id)).length;
const nextTodo = () => LESSONS.find((l) => !bestOf(l.id)) || null;

/* ── 공용 조각 ───────────────────────────── */
const ORD = ['①', '②', '③', '④', '⑤', '⑥', '⑦'];
function stat(label, value, unit = '') {
  return el('div', { class: 'stat' }, el('small', {}, label), el('b', {}, value, unit ? el('em', {}, unit) : null));
}
function keyChip(sym, n) {
  const h = howTo(sym);
  return el('li', { class: 'miss-chip' },
    el('span', { class: `kc f-${h?.finger || 'T'}` }, symLabel(sym)),
    el('span', {}, el('b', {}, h ? FINGER_NAME[h.finger] : ''), h?.shift ? ' + Shift' : '', n ? el('small', {}, ` · ${n}번`) : null));
}
const topMiss = (miss, n = 5) => Object.entries(miss || {}).sort((a, b) => b[1] - a[1]).slice(0, n);
/** 화면이 낮으면(노트북) 치는 판이 위쪽에 오게 살짝 내려요 — 글·자판·손 그림이 한눈에 */
function fitView(node) {
  setTimeout(() => {
    if (document.documentElement.scrollHeight <= innerHeight + 4) return;
    const top = node.getBoundingClientRect().top + scrollY - ($('.k-top')?.offsetHeight || 0) - 8;
    window.scrollTo({ top, behavior: 'instant' });
  }, 80);
}
function noKeyboardNote() {
  return touchOnly ? el('p', { class: 'note-touch', role: 'note' }, '⌨️ 키보드가 있는 기기에서 해요. 태블릿은 키보드를 연결하면 돼요. 지금은 아래 화면 자판을 눌러 구경할 수 있어요.') : null;
}

/* ── 처음 ───────────────────────────── */
function home() {
  screen('home');
  topbar({ title: '타자 놀이터', emoji: '⌨️', home: '../', help: '한글 자판을 단계별로 익혀요. 처음이면 자리 익히기부터 시작해요.' });
  const todo = nextTodo();
  const all = S.get('best', {});
  const bestCpm = Math.max(0, ...Object.entries(all).filter(([id]) => /^[sl]-/.test(id)).map(([, r]) => r.cpm));
  main.append(
    el('div', { class: 'hero' },
      el('div', {},
        el('h2', { class: 'k-h' }, '손가락이 길을 기억해요'),
        el('p', { class: 'k-sub' }, '기본 자리부터 긴 글까지, 한글 자판을 한 단계씩 익혀요. 한/영 상태는 신경 쓰지 않아도 돼요.'),
        el('div', { class: 'k-row' },
          todo ? el('a', { class: 'k-btn star', href: `#go/${todo.id}` }, Object.keys(all).length ? `이어서 하기: ${todo.name} ➜` : '① 자리 익히기 시작 ➜') : el('a', { class: 'k-btn star', href: '#race' }, '모두 끝냈어요! 이어 달리기 ➜'),
          sayButton('한글 자판을 단계별로 익혀요. 처음이면 자리 익히기부터 시작해요. 자판을 보지 말고 화면을 보며 쳐요.', '🔊 안내 듣기', 'k-btn small'))),
      el('div', { class: 'hero-stat', 'aria-label': '내 기록 요약' },
        stat('끝낸 연습', `${Object.keys(all).filter((id) => lessonById(id)).length}`, `/${LESSONS.length}`),
        stat('최고 타수', bestCpm ? String(bestCpm) : '–', bestCpm ? '타' : ''))),
    noKeyboardNote() || '',
    el('h2', { class: 'k-h' }, '🖐️ 단계별 연습'),
    el('div', { class: 'k-tiles stages' }, STAGES.map((st) => {
      const d = stageDone(st);
      return el('a', { class: 'k-tile stage-tile', href: `#st/${st.n}` },
        d ? el('span', { class: 'k-badge' + (d === st.lessons.length ? ' done' : '') }, `⭐ ${d}/${st.lessons.length}`) : null,
        el('span', { class: 'e', 'aria-hidden': 'true' }, st.emoji),
        el('b', {}, `${ORD[st.n - 1]} ${st.name}`),
        el('small', {}, st.desc));
    })),
    el('h2', { class: 'k-h' }, '🎯 타자 게임'),
    el('div', { class: 'k-tiles games' },
      el('a', { class: 'k-tile game-tile', href: '#rain' }, el('span', { class: 'e', 'aria-hidden': 'true' }, '🎯'), el('b', {}, '떨어지는 낱말'), el('small', {}, '바닥에 닿기 전에 낱말을 쳐요. 갈수록 빨라져요!')),
      el('a', { class: 'k-tile game-tile', href: '#race' }, el('span', { class: 'e', 'aria-hidden': 'true' }, '⏱️'), el('b', {}, '문장 이어 달리기'), el('small', {}, '문장을 쳐서 거북이·토끼·치타와 달리기 시합!')),
      el('a', { class: 'k-tile game-tile rec', href: '#rec' }, el('span', { class: 'e', 'aria-hidden': 'true' }, '📊'), el('b', {}, '내 기록'), el('small', {}, '최고 타수, 정확도, 자주 틀리는 글쇠'))),
    postureCard());
  speak('타자 놀이터예요. 처음이면 자리 익히기부터 시작해요.');
}
function postureCard() {
  const tips = ['허리를 펴고 의자 깊숙이 앉아요.', '화면은 눈높이보다 조금 아래, 팔 길이만큼 떨어뜨려요.', '손목은 자판에 대지 말고 살짝 띄워요.', '두 검지를 돌기가 있는 ㄹ과 ㅓ에 올려요.', '자판 말고 화면을 보며 쳐요.'];
  return el('details', { class: 'k-card posture' },
    el('summary', {}, '🧑‍💻 바른 자세와 손 자리'),
    el('div', { class: 'posture-body' },
      el('ol', {}, tips.map((t) => el('li', {}, t))),
      sayButton(tips.join(' ').replace('ㄹ과 ㅓ', '리을과 어'), '🔊 들어 보기', 'k-btn small')));
}

/* ── 단계 ───────────────────────────── */
function stagePage(nStr) {
  const st = STAGES.find((s) => s.n === Number(nStr));
  if (!st) return home();
  screen('stage');
  topbar({ title: `${ORD[st.n - 1]} ${st.name}`, emoji: st.emoji, back: () => go(''), help: `${st.name}. 연습할 판을 골라요.` });
  const fresh = [...new Set(st.lessons.flatMap((l) => l.keys || []))];
  const learned = st.lessons[st.lessons.length - 1].learned;
  main.append(el('nav', { class: 'stage-switch', 'aria-label': '단계 바꾸기' }, STAGES.map((s) => el('a', { class: 'k-btn small' + (s.n === st.n ? ' star' : ''), href: `#st/${s.n}`, 'aria-current': s.n === st.n ? 'page' : null }, `${ORD[s.n - 1]} ${s.name}`))));
  if (learned) {
    const kb = createKeyboard({});
    kb.focus(learned, fresh);
    main.append(el('section', { class: 'k-card preview' },
      el('p', { class: 'preview-cap' }, fresh.length ? el('span', {}, '이번 단계에서 배우는 글쇠: ', el('b', {}, fresh.join(' '))) : '지금까지 배운 글쇠를 모두 써요.',
        st.n === 1 ? el('span', { class: 'bump-note' }, ' · ㄹ과 ㅓ에는 작은 돌기가 있어요') : null),
      kb.el));
  }
  main.append(el('div', { class: 'k-tiles lessons' }, st.lessons.map((l, i) => {
    const b = bestOf(l.id);
    return el('a', { class: 'k-tile lesson-tile', href: `#go/${l.id}` },
      b ? el('span', { class: 'k-badge done', 'aria-label': `별 ${b.stars}개` }, '⭐'.repeat(b.stars)) : null,
      el('span', { class: 'e' + (l.emoji ? '' : ' num'), 'aria-hidden': 'true' }, l.emoji || String(i + 1)),
      el('b', {}, l.name),
      el('small', {}, l.desc),
      b ? el('small', { class: 'best' }, `최고 ${b.cpm}타 · 정확도 ${b.acc}%`) : null);
  })));
  speak(`${st.name}. 연습할 판을 골라요.`);
}

/* ── 연습 ───────────────────────────── */
function lessonPage(id) {
  const lesson = lessonById(id);
  if (!lesson) return home();
  const st = STAGES.find((s) => s.n === lesson.stage);
  screen('lesson');
  topbar({ title: lesson.name, emoji: lesson.emoji || st.emoji, back: () => go(`st/${st.n}`), help: lesson.say });

  const strict = lesson.stage <= 4;
  const mode = lesson.kind === 'theme' ? 'word' : 'line';
  const lines = buildLines(lesson);
  let showHands = S.get('hands', true);

  const needNums = lines.some((l) => /[0-9!@#$%^&*()_+=-]/.test(l));
  const kb = createKeyboard({ numbers: needNums, onPress: (code, shift) => typer.handle(code, shift) });
  if (lesson.learned) kb.focus(lesson.learned, lesson.keys);
  const hands = createHands();
  const live = { cpm: el('b', {}, '0'), acc: el('b', {}, '100'), time: el('b', {}, '0:00') };
  const typer = createTyper({
    lines, strict, mode, kb, hands,
    onProgress: () => paint(),
    onDone: (meter) => finish(meter),
  });
  const paint = () => {
    live.cpm.textContent = String(typer.meter.cpm());
    live.acc.textContent = String(typer.meter.acc());
    live.time.textContent = fmtTime(typer.meter.ms());
  };
  const timer = setInterval(paint, 500);
  cleanup = () => clearInterval(timer);

  const handBtn = el('button', { class: 'k-btn small ghost hand-toggle', type: 'button', 'aria-pressed': String(showHands), onclick: () => {
    showHands = !showHands; S.set('hands', showHands);
    handBtn.setAttribute('aria-pressed', String(showHands));
    hands.el.hidden = !showHands;
  } }, '🖐️ 손 그림');
  hands.el.hidden = !showHands;

  main.append(
    el('div', { class: 'ls-head' },
      el('div', { class: 'ls-tip' },
        el('span', { class: 'ls-step' }, `${ORD[st.n - 1]} ${st.name}`),
        el('p', {}, lesson.tip),
        sayButton(lesson.say)),
      el('div', { class: 'live', 'aria-label': '지금 기록' },
        el('span', {}, '타수 ', live.cpm),
        el('span', {}, '정확도 ', live.acc, '%'),
        el('span', {}, '⏱ ', live.time))),
    noKeyboardNote() || '',
    typer.el,
    el('div', { class: 'kb-area' }, kb.el, hands.el),
    el('div', { class: 'k-row center ls-tools' },
      el('button', { class: 'k-btn small ghost', type: 'button', onclick: () => go(`go/${id}`) }, '🔁 처음부터'),
      handBtn,
      el('span', { class: 'ls-note' }, strict ? '틀린 글쇠는 들어가지 않아요. 반짝이는 글쇠를 찾아 눌러요.' : '틀리면 ⌫ 지우기로 고쳐요. 줄 끝에서 엔터를 누르면 틀린 채로 넘어가요.')));
  keyHandler = (code, shift, repeat) => typer.handle(code, shift, repeat);
  document.activeElement?.blur?.();
  fitView(typer.el);
  speak(lesson.say);

  function finish(meter) {
    keyHandler = null;
    clearInterval(timer);
    const d = meter.data;
    const r = { cpm: meter.cpm(), acc: meter.acc(), ms: meter.ms(), miss: d.miss, hit: d.hit };
    r.stars = starsFor(r.acc);
    const saved = saveResult(id, r);
    stars.add(r.stars);
    const nx = nextLesson(id);
    showResult({
      title: '다 쳤어요!', r, saved,
      again: () => go(`go/${id}`),
      next: nx ? () => go(`go/${nx.id}`) : null, nextLabel: nx ? `${nx.name}` : '',
      back: () => go(`st/${st.n}`), backLabel: '📋 단계 고르기',
    });
  }
}

/* ── 결과 ───────────────────────────── */
function showResult({ title, r, saved = {}, extra, again, next, nextLabel = '다음 연습', back, backLabel = '처음으로' }) {
  screen('result');
  const n = r.stars ?? starsFor(r.acc);
  sfx.win();
  const miss = topMiss(r.miss);
  const card = el('section', { class: 'k-card k-result res k-pop' },
    el('div', { class: 'big', 'aria-hidden': 'true' }, n === 3 ? '🏆' : n === 2 ? '🎉' : '💪'),
    el('div', { class: 'stars', 'aria-label': `별 ${n}개` }, '⭐'.repeat(n) + '☆'.repeat(3 - n)),
    el('p', { class: 'k-h' }, title),
    extra || '',
    el('div', { class: 'res-stats' },
      stat('1분 타수', String(r.cpm), '타'),
      stat('정확도', String(r.acc), '%'),
      stat('걸린 시간', fmtTime(r.ms))),
    saved.newCpm || saved.newAcc ? el('p', { class: 'new-rec' }, `🎊 새 기록! ${saved.newCpm ? '타수' : ''}${saved.newCpm && saved.newAcc ? '·' : ''}${saved.newAcc ? '정확도' : ''}가 올랐어요`) : null,
    miss.length ? el('div', { class: 'res-miss' }, el('h3', {}, '자주 틀린 글쇠'), el('ul', {}, miss.map(([s, c]) => keyChip(s, c))), el('p', { class: 'k-sub' }, '이 글쇠를 누를 손가락을 떠올리며 한 번 더 해 봐요.')) : el('p', { class: 'k-sub' }, '틀린 글쇠가 하나도 없어요. 대단해요!'),
    el('div', { class: 'k-row center' },
      again ? el('button', { class: 'k-btn', type: 'button', onclick: again }, '🔁 다시 하기') : null,
      next ? el('button', { class: 'k-btn star', type: 'button', onclick: next }, `${nextLabel} ➜`) : null,
      back ? el('button', { class: 'k-btn ghost', type: 'button', onclick: back }, backLabel) : null));
  main.append(card);
  burst(card.querySelector('.big'), 12);
  const say = `${title} 정확도 ${r.acc}퍼센트, 1분에 ${r.cpm}타예요. ${n === 3 ? '정말 잘했어요!' : n === 2 ? '잘했어요! 조금 더 정확하게 해 봐요.' : '천천히, 바르게 다시 해 봐요.'}`;
  setTimeout(() => speak(say), 350);
  card.querySelector('.k-btn.star, .k-btn')?.focus({ preventScroll: true });
}

/* ── 게임 ① 떨어지는 낱말 ───────────────────────────── */
function rainPage() {
  screen('rain-setup');
  topbar({ title: '떨어지는 낱말', emoji: '🎯', back: () => go(''), help: '낱말이 바닥에 닿기 전에 쳐요. 다 치고 띄어쓰기나 엔터를 눌러요.' });
  const best = S.get('rain', {});
  main.append(
    el('h2', { class: 'k-h' }, '어떤 낱말로 할까요?'),
    el('p', { class: 'k-sub' }, '낱말이 바닥에 닿기 전에 치고 띄어쓰기나 엔터를 눌러요. 목숨은 다섯 개, 갈수록 빨라져요.'),
    noKeyboardNote() || '',
    el('div', { class: 'k-tiles' }, RAIN_SETS.map((s) => el('a', { class: 'k-tile', href: `#rainplay/${s.id}` },
      best[s.id] ? el('span', { class: 'k-badge done' }, `최고 ${best[s.id].score}점`) : null,
      el('span', { class: 'e', 'aria-hidden': 'true' }, s.emoji), el('b', {}, s.name), el('small', {}, s.desc)))));
  speak('어떤 낱말로 할까요? 골라요.');
}
function rainPlay(setId) {
  const set = RAIN_SETS.find((s) => s.id === setId);
  if (!set) return rainPage();
  screen('rain');
  topbar({ title: `떨어지는 낱말 · ${set.name}`, emoji: '🎯', back: () => go('rain'), help: '낱말이 바닥에 닿기 전에 쳐요. 다 치고 띄어쓰기나 엔터를 눌러요. 멈추려면 Esc.' });
  let pool = set.words(), pi = 0;
  const nextWord = () => { if (pi >= pool.length) { pool = shuffle(pool); pi = 0; } return pool[pi++]; };
  const ime = createIME();
  const meter = createMeter();
  const g = { level: 1, score: 0, cleared: 0, lives: 5, words: [], t: 0, spawnIn: 0.4, paused: true, over: false, raf: 0, last: 0, lane: [] };

  const hearts = el('span', { class: 'hearts', 'aria-label': '목숨' });
  const score = el('b', {}, '0'), level = el('b', {}, '1'), cleared = el('b', {}, '0');
  const field = el('div', { class: 'rain-field', 'aria-label': '낱말이 떨어지는 곳' }, el('div', { class: 'ground' }));
  const inputText = el('span', { class: 'ri-text' });
  const input = el('div', { class: 'rain-input', 'aria-live': 'polite' }, inputText, el('span', { class: 'caret' }));
  const overlay = el('div', { class: 'rain-over' });
  const kb = createKeyboard({ small: true, numbers: false, onPress: (c, s) => onKey(c, s) });
  const pauseBtn = el('button', { class: 'k-btn small', type: 'button', onclick: () => togglePause() }, '⏸ 멈춤');
  main.append(
    el('div', { class: 'rain-hud' }, hearts, el('span', {}, '점수 ', score), el('span', {}, '단계 ', level), el('span', {}, '맞힌 낱말 ', cleared), pauseBtn),
    el('div', { class: 'rain-stage' }, field, overlay),
    input,
    noKeyboardNote() || '',
    el('div', { class: 'kb-area' }, kb.el));
  const drawHearts = () => hearts.replaceChildren(...Array.from({ length: 5 }, (_, i) => el('i', { class: i < g.lives ? 'on' : '' }, '♥')));
  drawHearts();

  const fallTime = () => Math.max(4.2, 11 - (g.level - 1) * 0.85);      // 위에서 바닥까지(초)
  const spawnGap = () => Math.max(0.85, 2.7 - (g.level - 1) * 0.22);
  const maxWords = () => Math.min(3 + g.level, 9);
  function spawn() {
    const w = nextWord();
    const lanes = [0, 1, 2, 3, 4].filter((l) => !g.lane.includes(l));
    const lane = lanes[Math.floor(Math.random() * lanes.length)];
    g.lane = [...g.lane, lane].slice(-2);
    const node = el('span', { class: 'drop' }, w);
    node.style.left = `${4 + lane * 18.5}%`;
    field.append(node);
    g.words.push({ w, y: -10, node, guide: makeGuide(w) });
  }
  function aim() {
    const text = ime.text();
    const live = [...g.words].sort((a, b) => b.y - a.y);
    let target = null, k = -1;
    for (const o of live) { const kk = o.guide.at(text); if (kk >= 0) { target = o; k = kk; break; } }
    g.words.forEach((o) => o.node.classList.toggle('aim', o === target && !!text));
    g.words.forEach((o) => { const kk = text ? o.guide.at(text) : -1; o.node.classList.toggle('typing', kk > 0); });
    kb.glow(target ? (k < target.guide.syms.length ? target.guide.syms[k] : 'Enter') : text ? 'Backspace' : null);
    inputText.textContent = text;
    input.classList.toggle('bad', !!text && !target);
  }
  function loop(now) {
    g.raf = requestAnimationFrame(loop);
    step(now);
  }
  function step(now) {
    const dt = Math.min(0.12, (now - g.last) / 1000 || 0);
    g.last = now;
    if (g.paused || g.over) return;
    const H = field.clientHeight;
    const v = H / fallTime();
    g.spawnIn -= dt;
    if (g.spawnIn <= 0 && g.words.length < maxWords()) { spawn(); g.spawnIn = spawnGap(); }
    for (const o of [...g.words]) {
      o.y += v * dt;
      o.node.style.transform = `translateY(${o.y}px)`;
      if (o.y > H - o.node.offsetHeight - 8) {  // 바닥에 닿았어요
        g.words = g.words.filter((x) => x !== o);
        o.node.classList.add('fell');
        setTimeout(() => o.node.remove(), 450);
        g.lives--; drawHearts(); sfx.bad();
        hearts.classList.remove('k-shake'); void hearts.offsetWidth; hearts.classList.add('k-shake');
        if (g.lives <= 0) return gameOver();
        aim();
      }
    }
  }
  function submit() {
    const text = ime.text().trim();
    ime.reset();
    if (!text) return aim();
    const hits = g.words.filter((o) => o.w === text).sort((a, b) => b.y - a.y);
    if (hits.length) {
      const o = hits[0];
      g.words = g.words.filter((x) => x !== o);
      o.node.classList.add('popped');
      if (!reduced()) burst(o.node, 8);
      setTimeout(() => o.node.remove(), 320);
      g.score += [...o.w.replace(/ /g, '')].length * 10 * g.level;
      g.cleared++;
      sfx.pop();
      if (g.cleared % 6 === 0) { g.level++; toast(`${g.level}단계! 더 빨라져요`); sfx.win(); }
      score.textContent = String(g.score); level.textContent = String(g.level); cleared.textContent = String(g.cleared);
    } else {
      sfx.bad();
      input.classList.remove('k-shake'); void input.offsetWidth; input.classList.add('k-shake');
    }
    aim();
  }
  function onKey(code, shift, repeat) {
    if (code === 'Escape') { if (!g.over) togglePause(); return true; }
    if (g.paused || g.over) {
      if ((code === 'Space' || code === 'Enter') && g.paused && !g.over && g.ready) { togglePause(); return true; }
      return code === 'Space' || code === 'Enter' ? true : false;
    }
    if (code === 'Backspace') { meter.tick(); ime.backspace(); kb.flash(code); aim(); return true; }
    if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') { kb.flash('Space'); submit(); return true; }
    if (repeat) return true;
    const sym = symbolOf(code, shift);
    if (sym == null) return false;
    meter.tick();
    const before = ime.text();
    ime.input(sym);
    const now = ime.text();
    // 떨어지는 낱말 가운데 하나라도 바르게 이어 치고 있으면 맞은 글쇠
    const ok = g.words.some((o) => { const b = o.guide.at(before); return b >= 0 && o.guide.at(now) === b + 1; });
    if (ok) { meter.good(sym); kb.flash(code); }
    else {
      const low = [...g.words].sort((a, b) => b.y - a.y).find((o) => o.guide.at(before) >= 0);
      meter.bad(low ? low.guide.syms[low.guide.at(before)] : null);
      kb.flash(code, 'bad');
    }
    aim();
    return true;
  }
  function showOverlay(...kids) { overlay.replaceChildren(el('div', { class: 'k-card over-card k-pop' }, ...kids)); overlay.hidden = false; }
  function togglePause() {
    if (g.over || !g.ready) return;
    g.paused = !g.paused;
    pauseBtn.textContent = g.paused ? '▶ 계속' : '⏸ 멈춤';
    if (g.paused) showOverlay(el('p', { class: 'k-h' }, '잠깐 멈췄어요'), el('p', { class: 'k-sub' }, '띄어쓰기나 Esc를 누르면 계속해요.'), el('button', { class: 'k-btn star', type: 'button', onclick: togglePause }, '▶ 계속하기'));
    else { overlay.hidden = true; document.activeElement?.blur?.(); }
  }
  async function countdown() {
    for (const n of ['3', '2', '1']) {
      showOverlay(el('p', { class: 'count' }, n));
      sfx.tap();
      await new Promise((r) => setTimeout(r, 650));
      if (g.over) return;
    }
    overlay.hidden = true;
    g.ready = true; g.paused = false;
  }
  function gameOver() {
    g.over = true;
    kb.glow(null);
    const best = S.get('rain', {});
    const old = best[set.id]?.score || 0;
    if (g.score > old) { best[set.id] = { score: g.score, level: g.level }; S.set('rain', best); }
    const r = { cpm: meter.cpm(), acc: meter.acc(), ms: meter.ms(), miss: meter.data.miss, hit: meter.data.hit };
    const miss = S.get('miss', {}), hit = S.get('hit', {});
    for (const [k, v] of Object.entries(r.miss)) miss[k] = (miss[k] || 0) + v;
    for (const [k, v] of Object.entries(r.hit)) hit[k] = (hit[k] || 0) + v;
    S.set('miss', miss); S.set('hit', hit);
    stars.add(Math.min(3, 1 + Math.floor(g.cleared / 10)));
    sfx.win();
    showOverlay(
      el('p', { class: 'k-h' }, g.score > old && old > 0 ? '🏆 새 최고 점수!' : '끝났어요!'),
      el('div', { class: 'res-stats' }, stat('점수', String(g.score), '점'), stat('맞힌 낱말', String(g.cleared), '개'), stat('도착 단계', String(g.level)), stat('정확도', String(r.acc), '%')),
      el('p', { class: 'k-sub' }, `최고 점수 ${Math.max(old, g.score)}점 · 1분 타수 ${r.cpm}타`),
      el('div', { class: 'k-row center' },
        el('button', { class: 'k-btn star', type: 'button', onclick: () => go(`rainplay/${set.id}`) }, '🔁 다시 하기'),
        el('button', { class: 'k-btn ghost', type: 'button', onclick: () => go('rain') }, '다른 낱말')));
    speak(`끝났어요! ${g.cleared}개를 맞혀서 ${g.score}점이에요.`);
    overlay.querySelector('.k-btn')?.focus({ preventScroll: true });
    keyHandler = null;
  }
  const onVis = () => { if (document.hidden && !g.paused && !g.over && g.ready) togglePause(); };
  document.addEventListener('visibilitychange', onVis);
  // 화면 그리기 신호(requestAnimationFrame)가 멈추는 기기(일부 전자칠판·내장 브라우저)를 위한 예비 시계
  const backup = setInterval(() => { const now = performance.now(); if (now - g.last > 150) step(now); }, 100);
  cleanup = () => { cancelAnimationFrame(g.raf); clearInterval(backup); document.removeEventListener('visibilitychange', onVis); g.over = true; };
  keyHandler = onKey;
  document.activeElement?.blur?.();
  g.last = performance.now();
  g.raf = requestAnimationFrame(loop);
  speak('낱말이 바닥에 닿기 전에 쳐요.');
  countdown();
  aim();
}

/* ── 게임 ② 문장 이어 달리기 ───────────────────────────── */
const PACERS = [
  { id: 'turtle', name: '거북이', emoji: '🐢', cpm: 60, desc: '1분에 60타 — 처음이라면' },
  { id: 'rabbit', name: '토끼', emoji: '🐇', cpm: 120, desc: '1분에 120타 — 손에 익었다면' },
  { id: 'cheetah', name: '치타', emoji: '🐆', cpm: 200, desc: '1분에 200타 — 자신 있다면' },
];
function racePage() {
  screen('race-setup');
  topbar({ title: '문장 이어 달리기', emoji: '⏱️', back: () => go(''), help: '함께 달릴 친구를 골라요. 문장 다섯 개를 먼저 다 치면 이겨요.' });
  const rec = S.get('race', {});
  const mine = rec.bestCpm ? [{ id: 'me', name: '내 최고 기록', emoji: '⭐', cpm: rec.bestCpm, desc: `1분에 ${rec.bestCpm}타 — 나를 넘어 보기` }] : [];
  main.append(
    el('h2', { class: 'k-h' }, '누구와 달릴까요?'),
    el('p', { class: 'k-sub' }, '문장 다섯 개를 치는 동안 친구도 함께 달려요. 바르게 칠수록 앞으로 나가요. 첫 글쇠를 누르면 출발!'),
    noKeyboardNote() || '',
    el('div', { class: 'k-tiles' }, [...PACERS, ...mine].map((p) => el('a', { class: 'k-tile', href: `#raceplay/${p.id}` },
      rec.wins?.[p.id] ? el('span', { class: 'k-badge done' }, `🏆 ${rec.wins[p.id]}번 이김`) : null,
      el('span', { class: 'e', 'aria-hidden': 'true' }, p.emoji), el('b', {}, p.name), el('small', {}, p.desc)))));
  speak('누구와 달릴까요? 골라요.');
}
function racePlay(pid) {
  const rec = S.get('race', {});
  const p = pid === 'me' && rec.bestCpm ? { id: 'me', name: '내 최고 기록', emoji: '⭐', cpm: rec.bestCpm } : PACERS.find((x) => x.id === pid);
  if (!p) return racePage();
  screen('race');
  topbar({ title: `이어 달리기 · ${p.name}`, emoji: '⏱️', back: () => go('race'), help: '문장을 바르게 칠수록 앞으로 나가요. 먼저 결승선에 닿으면 이겨요.' });
  const lines = shuffle(RACE_LINES).slice(0, 5);
  const sizes = lines.map((l) => makeGuide(l).syms.length);
  const total = totalSyms(lines);
  const goal = (total / p.cpm) * 60000; // 친구가 도착하는 시간(ms)
  let t0 = 0, raf = 0, meDone = 0;
  const kb = createKeyboard({ onPress: (c, s) => typer.handle(c, s) });
  const hands = createHands();
  hands.el.hidden = !S.get('hands', true);
  const meTok = el('span', { class: 'runner me', 'aria-hidden': 'true' }, '나');
  const paceTok = el('span', { class: 'runner pacer', 'aria-hidden': 'true' }, p.emoji);
  const track = el('div', { class: 'track', 'aria-label': '달리기 길' },
    el('div', { class: 'lane' }, meTok, el('span', { class: 'lane-name' }, '나')),
    el('div', { class: 'lane' }, paceTok, el('span', { class: 'lane-name' }, p.name)),
    el('div', { class: 'finish', 'aria-hidden': 'true' }));
  const typer = createTyper({ lines, strict: false, mode: 'line', kb, hands,
    onLine: (i) => { meDone = sizes.slice(0, i + 1).reduce((a, b) => a + b, 0); },
    onDone: (meter) => end(meter) });
  const place = (tok, f) => { tok.style.left = `calc(${Math.min(1, f) * 100}% - ${Math.min(1, f) * 44}px)`; };
  function tick() {
    if (!t0 && typer.meter.started) t0 = performance.now() - typer.meter.ms(); // 첫 글쇠를 누른 때
    const pr = typer.progress();
    place(meTok, typer.finished ? 1 : (meDone + pr.k) / total);
    place(paceTok, t0 ? (performance.now() - t0) / goal : 0);
  }
  raf = setInterval(tick, 100); // 0.1초마다 자리 옮기기(움직임은 CSS 로 부드럽게)
  cleanup = () => clearInterval(raf);
  main.append(track, typer.el, el('div', { class: 'kb-area' }, kb.el, hands.el));
  keyHandler = (c, s, r) => typer.handle(c, s, r);
  document.activeElement?.blur?.();
  fitView(track);
  speak(`${josa(p.name, '과/와')} 달려요. 첫 글쇠를 누르면 출발해요.`);

  function end(meter) {
    keyHandler = null;
    const myTime = t0 ? performance.now() - t0 : meter.ms();
    clearInterval(raf);
    const win = myTime <= goal;
    const r = { cpm: meter.cpm(), acc: meter.acc(), ms: meter.ms(), miss: meter.data.miss, hit: meter.data.hit };
    r.stars = win ? starsFor(r.acc) : Math.min(2, starsFor(r.acc));
    const R = S.get('race', {});
    const newBest = r.cpm > (R.bestCpm || 0) && r.acc >= 80;
    if (newBest) R.bestCpm = r.cpm;
    if (win) { R.wins = R.wins || {}; R.wins[p.id] = (R.wins[p.id] || 0) + 1; }
    S.set('race', R);
    const miss = S.get('miss', {}), hit = S.get('hit', {});
    for (const [k, v] of Object.entries(r.miss)) miss[k] = (miss[k] || 0) + v;
    for (const [k, v] of Object.entries(r.hit)) hit[k] = (hit[k] || 0) + v;
    S.set('miss', miss); S.set('hit', hit);
    stars.add(r.stars);
    const diff = Math.abs(goal - myTime) / 1000;
    showResult({
      title: win ? `${p.name}보다 먼저 도착했어요!` : `아깝게 ${josa(p.name, '이/가')} 먼저 도착했어요`,
      extra: el('p', { class: 'k-sub' }, win ? `${diff.toFixed(1)}초 앞섰어요.` : `${diff.toFixed(1)}초 늦었어요. 다시 도전!`, newBest ? ' · 내 최고 타수 기록이에요!' : ''),
      r, saved: {},
      again: () => go(`raceplay/${p.id}`),
      next: () => go('race'), nextLabel: '다른 친구와 달리기',
      back: () => go(''), backLabel: '처음으로',
    });
  }
}

/* ── 내 기록 ───────────────────────────── */
function recPage() {
  screen('rec');
  topbar({ title: '내 기록', emoji: '📊', back: () => go(''), help: '내 타수와 정확도, 자주 틀리는 글쇠를 볼 수 있어요.' });
  const best = S.get('best', {}), log = S.get('log', []), miss = S.get('miss', {}), hit = S.get('hit', {});
  const rain = S.get('rain', {}), race = S.get('race', {});
  const recent = log.slice(-12);
  const avgAcc = recent.length ? Math.round(recent.reduce((a, b) => a + b.acc, 0) / recent.length) : 0;
  const bestCpm = Math.max(0, ...Object.entries(best).filter(([id]) => /^[sl]-/.test(id)).map(([, r]) => r.cpm));
  main.append(
    el('div', { class: 'res-stats rec-sum' },
      stat('끝낸 연습', String(Object.keys(best).filter((id) => lessonById(id)).length), `/${LESSONS.length}`),
      stat('문장·글 최고 타수', bestCpm ? String(bestCpm) : '–', bestCpm ? '타' : ''),
      stat('최근 정확도', avgAcc ? String(avgAcc) : '–', avgAcc ? '%' : ''),
      stat('모은 별', String(stars.count))));
  if (!log.length && !Object.keys(rain).length) {
    main.append(el('section', { class: 'k-card empty' }, el('p', { class: 'k-h' }, '아직 기록이 없어요'), el('p', { class: 'k-sub' }, '연습을 한 판 끝내면 여기에 기록이 쌓여요.'), el('a', { class: 'k-btn star', href: '#st/1' }, '① 자리 익히기 시작 ➜')));
  }
  if (recent.length) {
    const max = Math.max(60, ...recent.map((x) => x.cpm));
    main.append(el('section', { class: 'k-card chart' },
      el('h3', {}, '최근 연습 (1분 타수)'),
      el('ol', { class: 'bars' }, recent.map((x) => {
        const l = lessonById(x.id);
        return el('li', { title: `${l?.name || x.id} · ${x.cpm}타 · 정확도 ${x.acc}%` },
          el('span', { class: 'v' }, String(x.cpm)),
          el('i', { style: { height: `${Math.max(4, (x.cpm / max) * 100)}%` }, class: x.acc >= 95 ? 'g3' : x.acc >= 85 ? 'g2' : 'g1' }),
          el('small', {}, l?.name || x.id));
      })),
      el('p', { class: 'legend' }, el('i', { class: 'g3' }), '정확도 95% 이상 ', el('i', { class: 'g2' }), '85% 이상 ', el('i', { class: 'g1' }), '85% 아래')));
  }
  const rate = Object.entries(miss).map(([s, m]) => [s, m, m / (m + (hit[s] || 0))]).filter(([, m]) => m >= 2).sort((a, b) => b[2] - a[2]).slice(0, 6);
  if (Object.keys(miss).length) {
    const kb = createKeyboard({});
    kb.heat(miss);
    main.append(el('section', { class: 'k-card heatbox' },
      el('h3', {}, '자주 틀리는 글쇠 지도'),
      el('p', { class: 'k-sub' }, '빨갈수록 많이 틀린 글쇠예요. 그 글쇠를 누를 손가락을 떠올리며 연습해요.'),
      kb.el,
      rate.length ? el('ul', { class: 'miss-list' }, rate.map(([s, m, r]) => { const li = keyChip(s); li.append(el('small', {}, ` · ${Math.round(r * 100)}% 틀림`)); return li; })) : null));
  }
  main.append(el('section', { class: 'k-card' },
    el('h3', {}, '단계별 별'),
    el('div', { class: 'stage-rec' }, STAGES.map((st) => el('div', { class: 'sr' },
      el('b', {}, `${ORD[st.n - 1]} ${st.name}`),
      el('span', {}, st.lessons.map((l) => { const b = best[l.id]; return el('a', { class: 'pill' + (b ? ' on' : ''), href: `#go/${l.id}`, title: b ? `${b.cpm}타 · ${b.acc}%` : '아직 안 했어요' }, l.name, b ? ` ${'⭐'.repeat(b.stars)}` : ''); })))))));
  if (Object.keys(rain).length || race.bestCpm) {
    main.append(el('section', { class: 'k-card' }, el('h3', {}, '게임 기록'),
      el('ul', { class: 'game-rec' },
        RAIN_SETS.filter((s) => rain[s.id]).map((s) => el('li', {}, `🎯 떨어지는 낱말 · ${s.name}: 최고 ${rain[s.id].score}점 (${rain[s.id].level}단계)`)),
        race.bestCpm ? el('li', {}, `⏱️ 문장 이어 달리기: 최고 ${race.bestCpm}타${race.wins ? ` · 이긴 횟수 ${Object.values(race.wins).reduce((a, b) => a + b, 0)}번` : ''}`) : null)));
  }
  // 백업: 컴퓨터실처럼 기기가 바뀔 때
  const fileIn = el('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: async () => {
    const f = fileIn.files?.[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (data?.app !== 'typing' || typeof data.data !== 'object') throw new Error('형식');
      if (!confirm('이 파일의 기록으로 바꿀까요? 지금 기기의 타자 기록은 사라져요.')) return;
      for (const [k, v] of Object.entries(data.data)) S.set(k, v);
      toast('기록을 불러왔어요'); go('rec');
    } catch { toast('타자 놀이터 기록 파일이 아니에요', 1800); }
    fileIn.value = '';
  } });
  main.append(el('section', { class: 'k-card backup' },
    el('h3', {}, '기록 옮기기 · 지우기'),
    el('p', { class: 'k-sub' }, '기록은 이 기기(브라우저)에만 있어요. 다른 컴퓨터에서 이어 하려면 파일로 받아 가져가요. 이름은 들어 있지 않아요.'),
    el('div', { class: 'k-row' },
      el('button', { class: 'k-btn small', type: 'button', onclick: () => {
        const blob = new Blob([JSON.stringify({ app: 'typing', v: 1, at: new Date().toISOString(), data: S.all() }, null, 1)], { type: 'application/json' });
        const a = el('a', { href: URL.createObjectURL(blob), download: `타자놀이터-기록-${new Date().toISOString().slice(0, 10)}.json` });
        document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      } }, '💾 파일로 받기'),
      el('button', { class: 'k-btn small', type: 'button', onclick: () => fileIn.click() }, '📂 파일 열기'),
      el('button', { class: 'k-btn small ghost danger', type: 'button', onclick: () => {
        if (!confirm('타자 놀이터 기록(별·타수·틀린 글쇠)을 모두 지울까요? 되돌릴 수 없어요.')) return;
        const hands = S.get('hands', true); S.clear(); S.set('hands', hands); toast('기록을 지웠어요'); go('rec');
      } }, '🗑️ 기록 지우기'),
      fileIn)));
}

/* ── 바닥글 ───────────────────────────── */
footer(`
<p><b>이렇게 써 보세요</b></p>
<ul>
<li><b>컴퓨터실·노트북으로 혼자</b>: ① 자리 익히기부터 차례로 해요. ①~④ 자리 연습은 틀린 글쇠가 들어가지 않고 반짝이는 글쇠를 찾아 누르면 돼요. ⑤~⑦은 틀리면 ⌫ 지우기로 고쳐요.</li>
<li><b>전자칠판으로 함께</b>: ⛶ 전체 화면으로 화면 자판과 손 그림을 크게 보여 주며 기본 자리·손가락 나누기를 함께 익혀요. 「바른 자세와 손 자리」를 함께 읽어도 좋아요.</li>
<li><b>게임</b>: 「떨어지는 낱말」은 정해진 시간 끝에 몇 점인지, 「문장 이어 달리기」는 거북이(60타)·토끼(120타)·치타(200타) 중 누구를 이겼는지로 목표를 정해 보세요.</li>
<li><b>한/영 상태와 상관없이</b> 글쇠 위치로 읽어서 한글로 조합해요. 한국어 입력기를 따로 켜지 않아도 돼요. 휴대폰·태블릿은 키보드를 연결해야 제대로 연습할 수 있어요.</li>
<li><b>타수</b> = 1분 동안 바르게 누른 글쇠 수(띄어쓰기·Shift 글쇠 포함, 3초 넘게 쉰 시간은 빼요). <b>정확도</b> = 바르게 누른 글쇠 ÷ 누른 글쇠. 별은 정확도 95% 이상 3개, 85% 이상 2개예요. 빠르기보다 바르게 치는 습관을 먼저 칭찬해 주세요.</li>
<li>기록은 이름 없이 이 기기에만 남아요. 「내 기록」에서 파일로 받아 다른 컴퓨터로 옮기거나 지울 수 있어요.</li>
</ul>
<p>정보 교육(실과 5~6학년 정보 영역, 3~4학년 창의적 체험활동 정보 교육)의 「컴퓨터 기본 사용·자판 익히기」 활동에 쓸 수 있어요. 낱말·문장·긴 글은 이 앱을 위해 새로 썼고, 속담은 예부터 전해 오는 말이에요.</p>`);

const nav = router({ '': home, st: stagePage, go: lessonPage, rain: rainPage, rainplay: rainPlay, race: racePage, raceplay: racePlay, rec: recPage });
// 시험용
window.__typing = { KEY_OF, FINGER };
