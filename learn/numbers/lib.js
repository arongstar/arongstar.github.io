// 수 놀이터 도우미 — 그림(물건·10칸 틀·묶음·수 모형·자릿값 표), 숫자판, 문제 틀.
import { el, speak, sayButton, cheer, oops, dots, sleep, shuffle, pick, randInt, stopSpeak, sfx } from '../kit/kit.js';
import { sino, native } from '../kit/ko.js';

export { sino, native };

/* ── 물건 ───────────────────────────── */
export const THINGS = [
  { e: '🍎', name: '사과', unit: '개' },
  { e: '🍓', name: '딸기', unit: '개' },
  { e: '🍪', name: '과자', unit: '개' },
  { e: '🎈', name: '풍선', unit: '개' },
  { e: '⭐', name: '별', unit: '개' },
  { e: '⚽', name: '공', unit: '개' },
  { e: '🍩', name: '도넛', unit: '개' },
  { e: '🐟', name: '물고기', unit: '마리' },
  { e: '🐥', name: '병아리', unit: '마리' },
  { e: '🐞', name: '무당벌레', unit: '마리' },
  { e: '🐰', name: '토끼', unit: '마리' },
  { e: '🚗', name: '자동차', unit: '대' },
  { e: '🌷', name: '꽃', unit: '송이' },
];
export const josaIGa = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c % 28 ? '이' : '가'); };
export const josaEunNeun = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c % 28 ? '은' : '는'); };
/** 숫자 뒤 조사: 3은/2는 (한자어 읽기 기준: 영·일·삼·육·칠·팔·십·백·천·만·억·조는 받침) */
export function numJosa(n, pair = '은/는') {
  const [a, b] = pair.split('/');
  const r = sino(n);
  const last = r[r.length - 1];
  const c = last.charCodeAt(0) - 0xac00;
  return `${n}${c >= 0 && c % 28 ? a : b}`;
}

/** 물건 n개 — rows: 한 줄에 몇 개(기본 5). tap: 누르면 하나, 둘… 세기 */
export function things(n, thing, opts = {}) {
  const per = opts.per || 5;
  const box = el('div', { class: 'nb-things' + (opts.tap ? ' tap' : ''), style: { '--per': Math.min(per, Math.max(n, 1)) } });
  let count = 0;
  const items = [];
  for (let i = 0; i < n; i++) {
    const b = el(opts.tap ? 'button' : 'span', { class: 'nb-thing', type: opts.tap ? 'button' : null, 'aria-label': thing.name }, el('span', { class: 'e', 'aria-hidden': 'true' }, thing.e));
    if (opts.tap) b.addEventListener('click', () => {
      if (b.dataset.n) { speak(native(+b.dataset.n)); return; }
      count++;
      b.dataset.n = count;
      b.append(el('span', { class: 'nb-num' }, String(count)));
      b.classList.add('counted');
      sfx.pop();
      speak(native(count));
      opts.onCount?.(count, count === n);
    });
    items.push(b);
    box.append(b);
  }
  box.reset = () => { count = 0; items.forEach((b) => { delete b.dataset.n; b.classList.remove('counted'); b.querySelector('.nb-num')?.remove(); }); };
  return box;
}

/** 10칸 틀 */
export function tenFrame(n, opts = {}) {
  const f = el('div', { class: 'nb-frame', 'aria-label': `10칸 틀에 ${n}개` });
  for (let i = 0; i < 10; i++) f.append(el('i', { class: i < n ? 'on' : '' }, i < n ? el('b', { style: { animationDelay: (opts.anim ? i * 0.08 : 0) + 's' } }) : null));
  return f;
}

/* ── 10개씩 묶음(1학년) ───────────────────────────── */
function rodSvg(cls = 'nb-rod') {
  let r = '';
  for (let i = 0; i < 10; i++) r += `<rect x="2" y="${2 + i * 18}" width="18" height="18" rx="3"/>`;
  return el('span', { class: cls, html: `<svg viewBox="0 0 22 184" aria-hidden="true">${r}<rect class="band" x="0" y="84" width="22" height="16" rx="3"/></svg>` });
}
export function tensOnes(t, o) {
  const box = el('div', { class: 'nb-to', 'aria-label': `10개씩 묶음 ${t}개, 낱개 ${o}개` });
  const tens = el('div', { class: 'nb-to-tens' });
  for (let i = 0; i < t; i++) tens.append(rodSvg());
  const ones = el('div', { class: 'nb-to-ones' });
  for (let i = 0; i < o; i++) ones.append(el('span', { class: 'nb-cube' }));
  if (t) box.append(tens);
  if (o) box.append(ones);
  return box;
}

/* ── 수 모형(2학년): 천·백·십·일 ───────────────────────────── */
const SVG_ONE = '<svg viewBox="0 0 12 12"><rect x="1" y="1" width="10" height="10" rx="1.5"/></svg>';
function svgTen() {
  let s = '<svg viewBox="0 0 12 102"><rect x="1" y="1" width="10" height="100" rx="1.5"/>';
  for (let i = 1; i < 10; i++) s += `<line x1="1" x2="11" y1="${1 + i * 10}" y2="${1 + i * 10}"/>`;
  return s + '</svg>';
}
function svgHundred() {
  let s = '<svg viewBox="0 0 102 102"><rect x="1" y="1" width="100" height="100" rx="2"/>';
  for (let i = 1; i < 10; i++) s += `<line x1="1" x2="101" y1="${1 + i * 10}" y2="${1 + i * 10}"/><line y1="1" y2="101" x1="${1 + i * 10}" x2="${1 + i * 10}"/>`;
  return s + '</svg>';
}
function svgThousand() {
  // 비스듬히 본 정육면체: 앞면 + 윗면 + 옆면
  const d = 30, a = 80;
  let s = `<svg viewBox="0 0 ${a + d + 4} ${a + d + 4}">`;
  s += `<polygon class="top" points="2,${d + 2} ${d + 2},2 ${a + d + 2},2 ${a + 2},${d + 2}"/>`;
  s += `<polygon class="side" points="${a + 2},${d + 2} ${a + d + 2},2 ${a + d + 2},${a + 2} ${a + 2},${a + d + 2}"/>`;
  s += `<rect x="2" y="${d + 2}" width="${a}" height="${a}"/>`;
  for (let i = 1; i < 10; i++) {
    const t = (a / 10) * i;
    s += `<line x1="${2 + t}" x2="${2 + t}" y1="${d + 2}" y2="${a + d + 2}"/><line x1="2" x2="${a + 2}" y1="${d + 2 + t}" y2="${d + 2 + t}"/>`;
    s += `<line x1="${2 + t}" y1="${d + 2}" x2="${2 + t + d}" y2="2"/>`;
    s += `<line x1="${a + 2}" y1="${d + 2 + t}" x2="${a + d + 2}" y2="${2 + t}"/>`;
  }
  return s + '</svg>';
}
const BLOCK = {
  th: { svg: svgThousand, name: '천 모형', cls: 'th' },
  h: { svg: svgHundred, name: '백 모형', cls: 'h' },
  t: { svg: svgTen, name: '십 모형', cls: 't' },
  o: { svg: () => SVG_ONE, name: '일 모형', cls: 'o' },
};
export function block(kind) { return el('span', { class: `nb-blk ${BLOCK[kind].cls}`, html: BLOCK[kind].svg() }); }
/** 수 모형으로 n 나타내기 (n < 10000) */
export function blocks(n, opts = {}) {
  const ds = { th: Math.floor(n / 1000) % 10, h: Math.floor(n / 100) % 10, t: Math.floor(n / 10) % 10, o: n % 10 };
  const box = el('div', { class: 'nb-blocks', 'aria-label': `수 모형 ${n}` });
  for (const k of ['th', 'h', 't', 'o']) {
    if (!ds[k] && !opts.empty) continue;
    const g = el('div', { class: `nb-bgroup ${k}` });
    for (let i = 0; i < ds[k]; i++) g.append(block(k));
    box.append(g);
  }
  return box;
}

/* ── 숫자 보이기 ───────────────────────────── */
/** 큰 수를 네 자리씩 떼어 보이기(4학년). group=0이면 그대로 */
export function numEl(n, opts = {}) {
  const s = String(n);
  const g = opts.group ?? (s.length > 4 ? 4 : 0);
  const box = el('span', { class: 'nb-num-big' + (opts.cls ? ' ' + opts.cls : '') });
  const parts = [];
  if (!g) parts.push([0, s]);
  else for (let i = s.length; i > 0; i -= g) parts.unshift([Math.max(0, i - g), s.slice(Math.max(0, i - g), i)]);
  for (const [start, p] of parts) {
    const kids = opts.hlPos == null ? [p] : [...p].map((c, j) => el('span', { class: s.length - 1 - (start + j) === opts.hlPos ? 'hl' : '' }, c));
    box.append(g ? el('span', { class: 'grp' }, kids) : el('span', {}, kids));
  }
  return box;
}
export const fmt = (n) => String(n);

/* ── 자릿값 표 ───────────────────────────── */
const PLACE4 = ['천', '백', '십', '일'];
/** 네 자리 이하 자릿값 표. hl: 강조할 자리(0=일의 자리) */
export function placeTable(n, opts = {}) {
  const len = opts.len || Math.max(String(n).length, 1);
  const s = String(n).padStart(len, ' ');
  const names = PLACE4.slice(4 - len);
  const t = el('table', { class: 'nb-ptable' });
  t.append(el('tr', {}, names.map((nm) => el('th', {}, `${nm}의 자리`))));
  t.append(el('tr', { class: 'd' }, [...s].map((d, i) => el('td', { class: (len - 1 - i === opts.hl ? 'hl ' : '') + 'c' + (len - 1 - i) }, opts.hide?.includes(len - 1 - i) ? '?' : d.trim()))));
  if (opts.values) t.append(el('tr', { class: 'v' }, [...s].map((d, i) => el('td', {}, d.trim() ? String(+d * 10 ** (len - 1 - i)) : ''))));
  return t;
}
const BIGG = ['일', '만', '억', '조'];
/** 큰 수 자릿값 표: 네 자리씩 묶음(일·만·억·조) */
export function bigTable(n, opts = {}) {
  const s = String(n);
  const groups = Math.ceil(Math.max(s.length, opts.len || 0) / 4);
  const len = groups * 4;
  const p = s.padStart(len, ' ');
  const t = el('table', { class: 'nb-btable' });
  const r1 = el('tr', { class: 'g' });
  for (let g = groups - 1; g >= 0; g--) r1.append(el('th', { colspan: 4, class: 'gi' + g }, g === 0 ? '일' : BIGG[g]));
  const r2 = el('tr', { class: 'p' }), r3 = el('tr', { class: 'd' });
  for (let i = 0; i < len; i++) {
    const pos = len - 1 - i, g = Math.floor(pos / 4), k = pos % 4;
    r2.append(el('th', { class: 'gi' + g + (k === 0 ? ' end' : '') }, k === 0 && g > 0 ? BIGG[g] : ['일', '십', '백', '천'][k]));
    const d = p[i].trim();
    r3.append(el('td', { class: 'gi' + g + (k === 0 ? ' end' : '') + (pos === opts.hl ? ' hl' : ''), dataset: { pos } }, opts.hide?.includes(pos) ? '?' : d));
  }
  t.append(r1, r2, r3);
  return t;
}
/** 자리 이름: pos 0=일, 1=십, … 4=만, 5=십만 … */
export function placeName(pos) {
  const k = pos % 4, g = Math.floor(pos / 4);
  const small = ['일', '십', '백', '천'][k];
  if (g === 0) return small;
  return (k === 0 ? '' : small) + BIGG[g];
}

/* ── 숫자판 ───────────────────────────── */
export function keypad({ max = 4, group = 0, onSubmit, placeholder = '' }) {
  let v = '';
  const disp = el('div', { class: 'nb-kdisp', 'aria-live': 'polite' });
  const paint = () => {
    disp.replaceChildren(v ? numEl(v, { group: group && v.length > 4 ? group : 0 }) : el('span', { class: 'ph' }, placeholder || '숫자를 눌러요'));
  };
  const add = (d) => { if (v.length >= max) return; if (v === '0') v = ''; v += d; sfx.tap(); paint(); };
  const keys = el('div', { class: 'nb-keys' });
  for (const d of ['1', '2', '3', '4', '5', '6', '7', '8', '9']) keys.append(el('button', { type: 'button', class: 'nb-key', onclick: () => add(d) }, d));
  keys.append(el('button', { type: 'button', class: 'nb-key fn', 'aria-label': '하나 지우기', onclick: () => { v = v.slice(0, -1); paint(); } }, '⌫'));
  keys.append(el('button', { type: 'button', class: 'nb-key', onclick: () => add('0') }, '0'));
  const ok = el('button', { type: 'button', class: 'nb-key ok', 'aria-label': '확인', onclick: () => v && onSubmit?.(v) }, '확인');
  keys.append(ok);
  paint();
  const box = el('div', { class: 'nb-keypad' }, disp, keys);
  box.clear = () => { v = ''; paint(); };
  box.disp = disp;
  return box;
}

/* ── 읽기 맞추기 ───────────────────────────── */
export const squash = (s) => String(s).replace(/\s+/g, '');
/** 학생이 쓴 읽기가 맞는지: 띄어쓰기는 상관없이, '만/일만' 둘 다 */
export function readingOk(typed, n) {
  const t = squash(typed);
  if (!t) return false;
  const ok = [sino(n), sino(n, { ilman: true })].map(squash);
  return ok.includes(t);
}

/** 비슷한 오답 수 만들기 (자릿수 같게) */
export function nearNumbers(n, count = 3, opts = {}) {
  const s = String(n), L = s.length, out = new Set();
  let guard = 0;
  while (out.size < count && guard++ < 200) {
    const a = [...s];
    const kind = randInt(0, 3);
    if (kind === 0 && L > 1) { // 두 자리 바꾸기
      const i = randInt(0, L - 1), j = randInt(0, L - 1); [a[i], a[j]] = [a[j], a[i]];
    } else if (kind === 1) { // 한 자리 바꾸기
      const i = randInt(0, L - 1); a[i] = String((+a[i] + pick([1, 2, 8, 9])) % 10);
    } else if (kind === 2 && L > 1) { // 0 자리 옮기기
      const zi = a.indexOf('0'); const i = randInt(1, L - 1);
      if (zi > 0) { [a[zi], a[i]] = [a[i], a[zi]]; } else { a[i] = '0'; }
    } else { const i = randInt(0, L - 1); a[i] = String((+a[i] + 1) % 10); }
    if (a[0] === '0') continue;
    const m = +a.join('');
    if (m !== n && (!opts.min || m >= opts.min)) out.add(m);
  }
  return [...out];
}

/* ── 문제 틀 ───────────────────────────── */
/**
 * runQuiz(main, { title, n, gen(i, used) → 문제, onEnd({right,total}) })
 * 문제: { say, q, body, choices, answer, label(v), cols, good(v) 맞았을 때 읽어 줄 말, hint, custom(api) }
 */
export function runQuiz(main, cfg) {
  const total = cfg.n || 8;
  let i = 0, right = 0;
  const used = [];
  const step = () => {
    if (i >= total) { cfg.onEnd({ right, total }); return; }
    const p = cfg.gen(i, used);
    used.push(p.key ?? p.answer);
    let tries = 0, over = false;
    const card = el('section', { class: 'k-card nb-qcard k-pop' });
    const qtext = el('div', { class: 'nb-q' }, sayButton(() => p.say, '🔊', 'k-icon nb-say'), el('div', { class: 'nb-qt' }, p.q));
    card.append(qtext);
    if (p.body) card.append(el('div', { class: 'nb-body' }, p.body));
    const hintEl = el('p', { class: 'nb-hint', 'aria-live': 'polite' });
    const finish = async (ok, target, sayText) => {
      if (over) return; over = true;
      if (ok && tries === 0) right++;
      if (ok) {
        cheer(target, { say: false });
        await Promise.all([speak(sayText || p.good || '맞았어요!'), sleep(1200)]);
      }
      i++;
      if (document.body.contains(card)) step();
    };
    const miss = (target, hint) => {
      tries++;
      oops(target, { say: true, sayText: hint || p.hint || '다시 해 볼까요?' });
      if (hint || p.hint) hintEl.textContent = '💡 ' + (hint || p.hint);
      return tries;
    };
    if (p.choices) {
      const grid = el('div', { class: 'k-choices nb-choices' + (p.cls ? ' ' + p.cls : ''), style: p.cols ? { gridTemplateColumns: `repeat(${p.cols}, minmax(0, 1fr))` } : null });
      for (const v of p.choices) {
        const b = el('button', { class: 'k-choice', type: 'button' }, p.label ? p.label(v) : String(v));
        b.addEventListener('click', () => {
          if (over || b.classList.contains('bad')) return;
          const ok = p.check ? p.check(v) : v === p.answer;
          if (ok) { b.classList.add('good'); finish(true, b, typeof p.good === 'function' ? p.good(v) : p.good); }
          else {
            b.classList.add('bad'); b.disabled = true;
            const t = miss(b, typeof p.hintFor === 'function' ? p.hintFor(v) : null);
            if (t >= 2) grid.querySelectorAll('.k-choice').forEach((x, k) => { if ((p.check ? p.check(p.choices[k]) : p.choices[k] === p.answer)) x.classList.add('nb-glow'); });
          }
        });
        grid.append(b);
      }
      card.append(grid);
    }
    if (p.custom) card.append(p.custom({ right: (target, sayText) => finish(true, target, sayText), wrong: (target, hint) => miss(target, hint), get tries() { return tries; } }));
    card.append(hintEl);
    main.replaceChildren(
      el('div', { class: 'nb-qhead' }, el('h2', { class: 'k-h nb-qtitle' }, cfg.title), dots(total, i, i)),
      card,
    );
    window.scrollTo(0, 0);
    setTimeout(() => { if (document.body.contains(card)) speak(p.say); }, 350);
  };
  step();
  return { stop: () => { i = total + 1; stopSpeak(); } };
}

/** 고르기 보기: 정답 + 오답들을 섞기 */
export function opts(answer, wrongs, n = 4) {
  const w = [...new Set(wrongs.filter((x) => x !== answer))];
  return shuffle([answer, ...shuffle(w).slice(0, n - 1)]);
}
