// 배움 놀이터 공용 도구 — 소리 내어 읽기, 효과음, 칭찬, 별 모으기, 기기 안 저장.
// 학생 이름·답을 서버로 보내지 않아요. 모든 기록은 이 기기(localStorage)에만 남아요.
import { counter } from './ko.js';
import { ART } from './art/e/list.js';
// 사용: import { topbar, speak, sfx, toast, burst, store, stars, shuffle, el } from '../kit/kit.js';

/* ── 작은 도우미 ───────────────────────────── */
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const sample = (arr, n) => shuffle(arr).slice(0, n);
/** 정답 1개 + 오답 n-1개를 섞은 보기 */
export function choicesWith(answer, pool, n = 3, key = (x) => x) {
  const others = shuffle(pool.filter((x) => key(x) !== key(answer)));
  const uniq = [];
  for (const o of others) { if (!uniq.some((u) => key(u) === key(o))) uniq.push(o); if (uniq.length >= n - 1) break; }
  return shuffle([answer, ...uniq]);
}

/** el('button', { class: 'k-btn', onclick }, '글자', child) */
export function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else if (k === 'class') n.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(n.style, v);
    else if (k === 'html') n.innerHTML = v;
    else if (k === 'dataset') Object.assign(n.dataset, v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(String(c)));
  return n;
}

/* ── 클레이 그림 아이콘 ─────────────────────────
   메뉴 카드(.k-tile)와 제목 띠의 이모지를 kit/art/e/<코드>.webp 그림으로 바꿔요.
   그림이 없는 이모지는 그대로 둬요. 새 그림을 넣으면 art/e/list.js 에도 이름을 적어요. */
const ART_DIR = new URL('./art/e/', import.meta.url);
const ART_SEL = '.k-tile .e, .k-tile span.n, .k-title span.e';
export const artSlug = (t) => [...t.replace(/️/g, '')].map((c) => c.codePointAt(0).toString(16)).join('-');
function artifyOne(s) {
  if (s.firstElementChild) return;
  const k = artSlug(s.textContent.trim());
  if (!ART.has(k)) return;
  s.replaceChildren(el('img', { class: 'art', src: new URL(k + '.webp', ART_DIR).href, alt: '', draggable: 'false' }));
}
// 소제목: 글 맨 앞의 이모지 하나만 그림으로 바꿔요. 예) '🍎 1학년' → [그림] 1학년
const HEAD_SEL = 'h2.k-h, h3.nb-sec, h2.q-text';
const LEAD = /^\s*((?:\p{Extended_Pictographic}|[0-9#*]️?⃣)️?(?:‍\p{Extended_Pictographic}️?)*)\s*/u;
function artifyHead(h) {
  const t = h.firstChild;
  if (t?.nodeType === 1 && t.tagName === 'SPAN' && !t.firstElementChild) { // <h3><span>🍎</span> 제목</h3>
    const k = artSlug(t.textContent.trim());
    if (ART.has(k)) t.replaceChildren(el('img', { class: 'art lead', src: new URL(k + '.webp', ART_DIR).href, alt: '', draggable: 'false' }));
    return;
  }
  if (!t || t.nodeType !== 3) return;
  const m = t.data.match(LEAD);
  if (!m) return;
  const k = artSlug(m[1]);
  if (!ART.has(k)) return;
  t.data = t.data.slice(m[0].length);
  h.insertBefore(el('img', { class: 'art lead', src: new URL(k + '.webp', ART_DIR).href, alt: '', draggable: 'false' }), t);
}
export function artify(root = document) {
  if (root.matches?.(ART_SEL)) artifyOne(root);
  if (root.matches?.(HEAD_SEL)) artifyHead(root);
  root.querySelectorAll?.(ART_SEL).forEach(artifyOne);
  root.querySelectorAll?.(HEAD_SEL).forEach(artifyHead);
}
if (typeof MutationObserver !== 'undefined') {
  new MutationObserver((recs) => {
    for (const r of recs) for (const n of r.addedNodes) {
      if (n.nodeType === 1) artify(n);
      else if (n.nodeType === 3 && n.parentElement?.matches(HEAD_SEL)) artifyHead(n.parentElement);
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
}

/* ── 기기 안 저장 ───────────────────────────── */
export function store(appId) {
  const KEY = `learn.${appId}.v1`;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  return {
    get(k, d) { const v = read()[k]; return v === undefined ? d : v; },
    set(k, v) { const o = read(); o[k] = v; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} return v; },
    all: read,
    clear() { try { localStorage.removeItem(KEY); } catch {} },
  };
}
const shared = store('_kit');

/* ── 별 모으기 (모든 앱이 함께 쓰는 별 수) ───────────────────────────── */
export const stars = {
  get count() { return shared.get('stars', 0); },
  add(n = 1) { const v = shared.set('stars', this.count + n); document.querySelectorAll('[data-k-stars]').forEach((e) => (e.textContent = `⭐ ${v}`)); return v; },
};

/* ── 소리 ───────────────────────────── */
let soundOn = shared.get('sound', true);
export const isSoundOn = () => soundOn;
let koVoice = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices().filter((v) => /^ko(-|_|$)/i.test(v.lang));
  // 기기 안 목소리를 먼저(인터넷이 없어도 됨), 없으면 아무 한국어 목소리
  koVoice = vs.find((v) => v.localService) || vs[0] || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.addEventListener?.('voiceschanged', pickVoice); }
export const canSpeak = () => 'speechSynthesis' in window;

/** 한국어로 소리 내어 읽기. 끝나면 resolve. opts.rate(기본 0.85), opts.pitch */
// 크롬은 화면을 한 번 누르기 전에는 소리를 내지 않아요 → 처음 안내는 기억해 두었다가 첫 터치 때 읽어 줘요.
let pendingFirst = null;
const activated = () => !navigator.userActivation || navigator.userActivation.hasBeenActive;
addEventListener('pointerdown', () => {
  if (!pendingFirst) return;
  const t = pendingFirst; pendingFirst = null;
  setTimeout(() => { try { if (!speechSynthesis.speaking && !speechSynthesis.pending) speak(t); } catch {} }, 120);
}, { capture: true, once: true });

export function speak(text, opts = {}) {
  return new Promise((resolve) => {
    if (!soundOn || !canSpeak() || !text) return resolve(false);
    if (!activated()) { pendingFirst = String(text); return resolve(false); }
    try {
      if (!opts.queue) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = 'ko-KR';
      if (koVoice) u.voice = koVoice;
      u.rate = opts.rate ?? 0.85;
      u.pitch = opts.pitch ?? 1.05;
      let done = false;
      const fin = () => { if (!done) { done = true; resolve(true); } };
      u.onend = fin; u.onerror = fin;
      setTimeout(fin, 900 + String(text).length * 380); // 끝 신호가 안 오는 기기 대비
      speechSynthesis.speak(u);
    } catch { resolve(false); }
  });
}
export const stopSpeak = () => { try { speechSynthesis.cancel(); } catch {} };

/** 🔊 단추: 누르면 text(또는 함수 결과)를 읽어 줌 */
export function sayButton(text, label = '🔊', cls = 'k-icon') {
  return el('button', { class: cls, type: 'button', 'aria-label': '소리로 듣기', onclick: (e) => { e.stopPropagation(); speak(typeof text === 'function' ? text() : text); } }, label);
}

/* 효과음 — 파일 없이 WebAudio로 만들어요 */
let actx = null;
function tone(freqs, dur = 0.12, type = 'sine', gap = 0.09, vol = 0.18) {
  if (!soundOn) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    freqs.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = f;
      const t = actx.currentTime + i * gap;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(actx.destination);
      o.start(t); o.stop(t + dur + 0.02);
    });
  } catch {}
}
export const sfx = {
  tap: () => tone([660], 0.06, 'triangle', 0, 0.1),
  good: () => tone([660, 880, 1320], 0.16, 'triangle'),
  bad: () => tone([300, 220], 0.18, 'sine', 0.12, 0.14),
  pop: () => tone([520, 780], 0.08, 'triangle', 0.05, 0.12),
  win: () => tone([523, 659, 784, 1047, 1319], 0.22, 'triangle', 0.11),
};

/* ── 칭찬 ───────────────────────────── */
const PRAISE = ['잘했어요!', '멋져요!', '최고예요!', '훌륭해요!', '딩동댕!', '척척박사!'];
const RETRY = ['다시 해 볼까요?', '한 번 더!', '천천히 다시!'];
let toastEl, toastT;
export function toast(msg, ms = 1100) {
  if (!toastEl) { toastEl = el('div', { class: 'k-toast', role: 'status', 'aria-live': 'polite' }); document.body.append(toastEl); }
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove('show'), ms);
}
/** 별 터뜨리기. target: 요소 또는 {x,y} */
export function burst(target, n = 10, chars = ['⭐', '✨', '🌟']) {
  let x = innerWidth / 2, y = innerHeight / 3;
  if (target?.getBoundingClientRect) { const r = target.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
  else if (target && 'x' in target) ({ x, y } = target);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.5, d = 80 + Math.random() * 90;
    const s = el('span', { class: 'k-burst', style: { left: x - 17 + 'px', top: y - 17 + 'px' } }, pick(chars));
    s.style.setProperty('--dx', Math.cos(a) * d + 'px');
    s.style.setProperty('--dy', Math.sin(a) * d + 'px');
    document.body.append(s);
    setTimeout(() => s.remove(), 1050);
  }
}
/** 맞았을 때 한 번에: 소리 + 칭찬 + 별 + 별 수 +1 */
export function cheer(target, opts = {}) {
  sfx.good();
  const msg = opts.msg || pick(PRAISE);
  toast(msg);
  burst(target);
  if (opts.star !== false) stars.add(1);
  if (opts.say !== false) speak(opts.sayText || msg);
}
/** 틀렸을 때: 부드럽게 */
export function oops(target, opts = {}) {
  sfx.bad();
  if (target?.classList) { target.classList.remove('k-shake'); void target.offsetWidth; target.classList.add('k-shake'); }
  const msg = opts.msg || pick(RETRY);
  if (opts.toast !== false) toast(msg, 900);
  if (opts.say) speak(opts.sayText || msg);
}

/* ── 위쪽 띠 ───────────────────────────── */
/**
 * topbar({ title, emoji, home: '../', back: () => {} | null, help: '읽어 줄 안내' })
 * - 🏠 : home 주소로 (배움 놀이터 첫 화면). back 이 있으면 ⬅ 단추가 먼저 보임.
 * - 🔊 : 소리 켜고 끄기(모든 앱 공통), ⛶ : 전체 화면(전자칠판)
 */
export function topbar(opts = {}) {
  const bar = el('header', { class: 'k-top' });
  if (opts.back) bar.append(el('button', { class: 'k-icon', type: 'button', 'aria-label': '뒤로', onclick: opts.back }, '⬅'));
  bar.append(el('a', { class: 'k-icon', href: opts.home ?? '../', 'aria-label': '배움 놀이터 처음으로' }, '🏠'));
  const mark = opts.img ? el('img', { class: 'e', src: opts.img, alt: '', 'aria-hidden': 'true', width: 96, height: 96 })
    : opts.emoji ? el('span', { class: 'e', 'aria-hidden': 'true' }, opts.emoji) : null;
  bar.append(el('h1', { class: 'k-title' }, mark, el('span', { class: 't' }, opts.title || '')));
  bar.append(el('span', { class: 'k-stars', 'data-k-stars': '', title: '모은 별' }, `⭐ ${stars.count}`));
  if (opts.help) bar.append(sayButton(opts.help, '❓'));
  const snd = el('button', { class: 'k-icon', type: 'button', 'aria-label': '소리 켜기/끄기', 'aria-pressed': String(soundOn), onclick: () => {
    soundOn = !soundOn; shared.set('sound', soundOn); snd.setAttribute('aria-pressed', String(soundOn)); snd.textContent = soundOn ? '🔊' : '🔇';
    if (!soundOn) stopSpeak();
  } }, soundOn ? '🔊' : '🔇');
  bar.append(snd);
  if (document.fullscreenEnabled) bar.append(el('button', { class: 'k-icon k-fs', type: 'button', 'aria-label': '전체 화면', onclick: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {})) }, '⛶'));
  const old = document.querySelector('.k-top');
  if (old) old.replaceWith(bar); else document.body.prepend(bar);
  bar.setTitle = (t) => (bar.querySelector('.k-title .t').textContent = t);
  return bar;
}

/** 진행 점: dots(전체, 지금(0부터), 맞힌 수) */
export function dots(total, now, done = now) {
  return el('div', { class: 'k-dots', 'aria-label': `${total}개 중 ${now + 1}번째` }, Array.from({ length: total }, (_, i) => el('i', { class: (i < done ? 'on ' : '') + (i === now ? 'now' : '') })));
}

/** 끝 화면: 별 1~3개 */
export function resultView({ right, total, again, next, nextLabel = '다음 단계', home, homeLabel = '📋 단계 고르기' }) {
  const ratio = total ? right / total : 1;
  const n = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : 1;
  toastEl?.classList.remove('show'); // 칭찬 글자가 트로피를 가리지 않게
  sfx.win();
  setTimeout(() => speak(`${counter(total)} 문제 중에 ${right ? counter(right) + ' 문제' : '하나도 못'} 맞혔어요. ${n === 3 ? '정말 잘했어요!' : '조금만 더 연습해요!'}`), 400);
  return el('div', { class: 'k-card k-result k-pop' },
    el('div', { class: 'big' }, n === 3 ? '🏆' : n === 2 ? '🎉' : '💪'),
    el('div', { class: 'stars', 'aria-label': `별 ${n}개` }, '⭐'.repeat(n) + '☆'.repeat(3 - n)),
    el('p', { class: 'k-h' }, `${total}문제 중 ${right}문제!`),
    el('div', { class: 'k-row center' },
      again ? el('button', { class: 'k-btn', onclick: again }, '🔁 다시 하기') : null,
      next ? el('button', { class: 'k-btn star', onclick: next }, `${nextLabel} ➜`) : null,
      home ? el('button', { class: 'k-btn ghost', onclick: home }, homeLabel) : null));
}

/** 바닥글: 선생님 안내(접기) + 저작권 */
export function footer(teacherHtml) {
  const f = el('footer', { class: 'k-foot' });
  if (teacherHtml) f.append(el('details', { class: 'k-teacher', style: { textAlign: 'left', maxWidth: '900px', margin: '0 auto 16px' } }, el('summary', {}, '👩‍🏫 선생님께'), el('div', { html: teacherHtml })));
  f.append(el('div', { html: '아롱별 교실 · <a href="https://arongstar.kr/">arongstar.kr</a> · 로그인 없이, 기록은 이 기기에만 저장돼요' }));
  document.body.append(f);
  return f;
}

/** 해시(#) 주소로 화면 바꾸기: route({ '': home, 'lv': (arg) => ... }) */
export function router(routes) {
  const go = () => {
    const [name, ...rest] = location.hash.replace(/^#\/?/, '').split('/');
    stopSpeak();
    (routes[name] || routes[''])(...rest.map(decodeURIComponent));
    window.scrollTo(0, 0);
  };
  addEventListener('hashchange', go);
  go();
  return { go: (h) => (location.hash = h), refresh: go };
}

// 첫 터치 때 소리 장치 깨우기(아이패드 등)
addEventListener('pointerdown', () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch {} }, { once: true });
