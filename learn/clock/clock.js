// 시계 놀이터 — 아날로그 시계 부품(SVG).
// 시각은 하루 안의 '초'(t, 0 ~ 86399)로 기억해요. 바늘 각도는 모두 t에서 계산하므로
// 긴바늘(분침)을 돌리면 짧은바늘(시침)도 그만큼 따라 움직여요(3시 30분 → 시침 105°).
import { el, sfx } from '../kit/kit.js';

const NS = 'http://www.w3.org/2000/svg';
const DAY = 86400;
export const HOUR_COLOR = '#ef5d24';
export const MINUTE_COLOR = '#2f5be6';
export const SECOND_COLOR = '#0f9d6a';

function s(tag, attrs = {}, ...kids) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) n.setAttribute(k, v);
  for (const c of kids.flat()) if (c != null) n.append(c.nodeType ? c : document.createTextNode(String(c)));
  return n;
}
const mod = (a, n) => ((a % n) + n) % n;
/** 각도 차이를 -half ~ +half 로 */
const wrap = (d, n) => { d = mod(d, n); return d > n / 2 ? d - n : d; };

/** 시·분·초 → t */
export const T = (h, m = 0, sec = 0) => mod(h * 3600 + m * 60 + sec, DAY);
/** t → { h24, h (1~12), m, s, pm } */
export function parts(t) {
  t = mod(Math.round(t), DAY);
  const h24 = Math.floor(t / 3600);
  return { h24, h: ((h24 + 11) % 12) + 1, m: Math.floor((t % 3600) / 60), s: t % 60, pm: h24 >= 12 };
}
/** 바늘 각도(도, 12시 방향 0°, 시계 방향) */
export function anglesOf(t) {
  return { hour: mod(t, 43200) / 120, minute: mod(t, 3600) / 10, second: mod(t, 60) * 6 };
}

/**
 * createClock({ t, ring, seconds, drag, snap, digital, ampm, numbers, onChange, onRelease, label })
 * - ring: 바깥 테두리에 5·10·15…55 분 숫자
 * - drag: true(둘 다) | 'minute' | 'hour' | false
 * - snap: 긴바늘을 끌 때 몇 분 단위로 맞출지 (기본 1)
 * - secSnap: 초바늘 끌기 단위(기본 1)
 */
export function createClock(opts = {}) {
  let t = opts.t ?? T(3, 0);
  let ring = !!opts.ring, showSec = !!opts.seconds, drag = opts.drag ?? false;
  let snap = opts.snap || 1, secSnap = opts.secSnap || 1;
  const listeners = [];
  if (opts.onChange) listeners.push(opts.onChange);
  const releaseFns = [];
  if (opts.onRelease) releaseFns.push(opts.onRelease);

  const svg = s('svg', { class: 'c-svg', role: 'img', 'aria-label': opts.label || '아날로그 시계' });
  // 바깥 분 숫자 띠
  const ringG = s('g', { class: 'c-ring' });
  ringG.append(s('circle', { r: 121, class: 'c-ring-bg' }));
  const ringLabels = [];
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 * Math.PI) / 180;
    const x = Math.sin(a) * 110.5, y = -Math.cos(a) * 110.5;
    const g = s('g', { class: 'c-ring-l' });
    g.append(s('circle', { cx: x.toFixed(2), cy: y.toFixed(2), r: 9.6, class: 'c-ring-dot' }));
    g.append(s('text', { x: x.toFixed(2), y: (y + 0.4).toFixed(2), 'text-anchor': 'middle', 'dominant-baseline': 'central' }, String(i * 5)));
    ringG.append(g);
    ringLabels.push(g);
  }
  svg.append(ringG);
  // 시계 판
  svg.append(s('circle', { r: 100, class: 'c-face' }));
  svg.append(s('circle', { r: 95, class: 'c-face-in' }));
  const sectorP = s('path', { class: 'c-sector', d: '' });
  svg.append(sectorP);
  // 눈금
  const ticks = s('g', { class: 'c-ticks' });
  for (let i = 0; i < 60; i++) {
    const big = i % 5 === 0;
    const a = (i * 6 * Math.PI) / 180, r1 = big ? 84 : 88.5, r2 = 94;
    ticks.append(s('line', { x1: (Math.sin(a) * r1).toFixed(2), y1: (-Math.cos(a) * r1).toFixed(2), x2: (Math.sin(a) * r2).toFixed(2), y2: (-Math.cos(a) * r2).toFixed(2), class: big ? 'big' : '' }));
  }
  svg.append(ticks);
  const tickMarks = s('g', { class: 'c-tickmarks' });
  svg.append(tickMarks);
  // 숫자 1~12
  const numG = s('g', { class: 'c-nums' });
  const nums = [];
  for (let n = 1; n <= 12; n++) {
    const a = (n * 30 * Math.PI) / 180;
    const x = Math.sin(a) * 71, y = -Math.cos(a) * 71;
    const g = s('g', { class: 'c-num' });
    g.append(s('circle', { cx: x.toFixed(2), cy: y.toFixed(2), r: 12.5, class: 'c-num-bg' }));
    g.append(s('text', { x: x.toFixed(2), y: (y + 0.8).toFixed(2), 'text-anchor': 'middle', 'dominant-baseline': 'central' }, String(n)));
    numG.append(g);
    nums[n] = g;
  }
  svg.append(numG);
  // 바늘
  const hourG = s('g', { class: 'c-hand c-hour' },
    s('line', { x1: 0, y1: 8, x2: 0, y2: -50, class: 'c-hit' }),
    s('path', { d: 'M-3 10 L-5.6 0 L-5 -36 L0 -51 L5 -36 L5.6 0 L3 10 Z', fill: HOUR_COLOR, stroke: HOUR_COLOR, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }));
  const minG = s('g', { class: 'c-hand c-minute' },
    s('line', { x1: 0, y1: 10, x2: 0, y2: -80, class: 'c-hit' }),
    s('path', { d: 'M-2 13 L-3.4 0 L-2.9 -68 L0 -83 L2.9 -68 L3.4 0 L2 13 Z', fill: MINUTE_COLOR, stroke: MINUTE_COLOR, 'stroke-width': 1.8, 'stroke-linejoin': 'round' }));
  const secG = s('g', { class: 'c-hand c-second' },
    s('line', { x1: 0, y1: 16, x2: 0, y2: -88, class: 'c-hit' }),
    s('line', { x1: 0, y1: 18, x2: 0, y2: -89, stroke: SECOND_COLOR, 'stroke-width': 1.7, 'stroke-linecap': 'round' }),
    s('circle', { cx: 0, cy: 14, r: 3.6, fill: SECOND_COLOR }));
  svg.append(hourG, minG, secG);
  svg.append(s('circle', { r: 6.5, fill: '#1b1f3b' }), s('circle', { r: 2.4, fill: '#fff' }));

  const digital = el('div', { class: 'c-digital', hidden: !opts.digital, 'aria-live': 'off' });
  const wrapEl = el('div', { class: 'c-clock' + (opts.cls ? ' ' + opts.cls : '') }, svg, digital);

  function render() {
    const a = anglesOf(t);
    hourG.setAttribute('transform', `rotate(${a.hour.toFixed(3)})`);
    minG.setAttribute('transform', `rotate(${a.minute.toFixed(3)})`);
    secG.setAttribute('transform', `rotate(${a.second.toFixed(3)})`);
    secG.style.display = showSec ? '' : 'none';
    ringG.style.display = ring ? '' : 'none';
    const vb = ring ? 123 : 101.5;
    svg.setAttribute('viewBox', `${-vb} ${-vb} ${vb * 2} ${vb * 2}`);
    const p = parts(t);
    const hh = opts.digital24 ? String(p.h24).padStart(2, '0') : String(p.h);
    digital.textContent = (opts.ampm ? (p.pm ? '오후 ' : '오전 ') : '') + `${hh}:${String(p.m).padStart(2, '0')}` + (showSec ? `:${String(p.s).padStart(2, '0')}` : '');
    svg.classList.toggle('c-can-drag', !!drag);
    svg.setAttribute('aria-label', (opts.label || '아날로그 시계') + (opts.hideAria ? '' : ` ${p.h}시 ${p.m}분${showSec ? ` ${p.s}초` : ''}`));
  }
  function setT(nt, src = 'set') {
    nt = mod(nt, DAY);
    const changed = Math.round(nt) !== Math.round(t);
    t = nt;
    render();
    if (changed) listeners.forEach((f) => f(t, src));
  }

  /* ── 끌기 ── */
  let grab = null, lastTickT = null;
  function pt(e) {
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  }
  const angleOf = (p) => mod((Math.atan2(p.x, -p.y) * 180) / Math.PI, 360);
  function chooseHand(p) {
    if (drag === 'minute' || drag === 'hour') return drag;
    const r = Math.hypot(p.x, p.y), ang = angleOf(p), a = anglesOf(t);
    const dM = Math.abs(wrap(ang - a.minute, 360)), dH = Math.abs(wrap(ang - a.hour, 360)), dS = Math.abs(wrap(ang - a.second, 360));
    if (showSec && drag === true && r > 40 && dS < 12 && dS < dM) return 'second';
    if (r > 62) return 'minute'; // 바깥쪽은 긴바늘
    if (r < 18) return dM < dH ? 'minute' : 'hour';
    return dH <= dM + 8 ? 'hour' : 'minute';
  }
  function moveHand(hand, ang) {
    const p = parts(t);
    if (hand === 'minute') {
      const target = mod(Math.round(ang / 6 / snap) * snap, 60);
      const d = wrap(target - (p.m + p.s / 60), 60);
      // 초는 그대로, 분만 바꿔요
      const nd = Math.round(wrap(target - p.m, 60));
      const drop = showSec ? 0 : p.s; // 초바늘이 없으면 긴바늘은 눈금에 딱 맞춰요
      if (Math.abs(d) < 0.01 && nd === 0 && !drop) return;
      setT(t + nd * 60 - drop, 'drag');
    } else if (hand === 'hour') {
      const frac = (p.m * 60 + p.s) / 3600; // 시침은 분만큼 더 가 있어요
      const target = mod(Math.round(ang / 30 - frac), 12);
      const d = Math.round(wrap(target - (p.h24 % 12), 12));
      if (d) setT(t + d * 3600, 'drag');
    } else if (hand === 'second') {
      const target = mod(Math.round(ang / 6 / secSnap) * secSnap, 60);
      const d = Math.round(wrap(target - p.s, 60));
      if (d) setT(t + d, 'drag');
    }
  }
  svg.addEventListener('pointerdown', (e) => {
    if (!drag) return;
    const p = pt(e);
    if (Math.hypot(p.x, p.y) > (ring ? 123 : 102)) return;
    e.preventDefault();
    grab = chooseHand(p);
    lastTickT = Math.round(t);
    try { svg.setPointerCapture(e.pointerId); } catch {}
    svg.classList.add('c-dragging');
    wrapEl.dataset.grab = grab;
    moveHand(grab, angleOf(p));
  });
  svg.addEventListener('pointermove', (e) => {
    if (!grab) return;
    e.preventDefault();
    const before = Math.round(t);
    moveHand(grab, angleOf(pt(e)));
    if (Math.round(t) !== before && Math.abs(Math.round(t) - lastTickT) >= (grab === 'second' ? 5 : 300)) { sfx.tap(); lastTickT = Math.round(t); }
  });
  const end = () => {
    if (!grab) return;
    const g = grab;
    grab = null;
    svg.classList.remove('c-dragging');
    delete wrapEl.dataset.grab;
    releaseFns.forEach((f) => f(t, g));
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
  svg.addEventListener('lostpointercapture', end);

  /* ── 애니메이션 ── */
  let anim = 0, animating = false;
  function animateTo(target, ms = 1200, { forward = true } = {}) {
    cancelAnimationFrame(anim);
    const from = t;
    let delta = target - from;
    if (forward) delta = mod(delta, DAY);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = Math.min(ms, 200);
    animating = true;
    return new Promise((res) => {
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / ms);
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        t = mod(from + delta * (api.linear ? k : e), DAY);
        render();
        listeners.forEach((f) => f(t, 'anim'));
        if (k < 1) anim = requestAnimationFrame(step);
        else { animating = false; t = mod(Math.round(from + delta), DAY); render(); res(t); }
      };
      anim = requestAnimationFrame(step);
    });
  }

  /** 부채꼴: 분 단위(0~60, 12시에서 시계 방향) from → to. 60을 넘으면 한 바퀴로 가득 */
  function sector(fromMin, toMin, color) {
    if (fromMin == null) { sectorP.setAttribute('d', ''); return; }
    let span = toMin - fromMin;
    if (span <= 0) { sectorP.setAttribute('d', ''); return; }
    sectorP.style.fill = color || '';
    const R = 94;
    if (span >= 59.999) { sectorP.setAttribute('d', `M0 ${-R} A${R} ${R} 0 1 1 0 ${R} A${R} ${R} 0 1 1 0 ${-R} Z`); return; }
    const a1 = (fromMin * 6 * Math.PI) / 180, a2 = (toMin * 6 * Math.PI) / 180;
    const x1 = Math.sin(a1) * R, y1 = -Math.cos(a1) * R, x2 = Math.sin(a2) * R, y2 = -Math.cos(a2) * R;
    sectorP.setAttribute('d', `M0 0 L${x1.toFixed(2)} ${y1.toFixed(2)} A${R} ${R} 0 ${span > 30 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`);
  }

  const api = {
    el: wrapEl, svg,
    get t() { return t; },
    set t(v) { setT(v); },
    linear: false,
    set: (nt) => setT(nt),
    parts: () => parts(t),
    angles: () => anglesOf(t),
    on(f) { listeners.push(f); return api; },
    onRelease(f) { releaseFns.push(f); return api; },
    setRing(b) { ring = !!b; render(); },
    get ring() { return ring; },
    setSeconds(b) { showSec = !!b; render(); },
    setDrag(d) { drag = d; render(); },
    setSnap(n) { snap = n || 1; },
    setDigital(b) { digital.hidden = !b; },
    get digitalShown() { return !digital.hidden; },
    animateTo,
    /** 애니메이션을 멈춰요. 도중에 멈추면 바늘을 눈금에 맞춰요(초바늘이 없으면 분 눈금). */
    stop() {
      cancelAnimationFrame(anim);
      if (!animating) return;
      animating = false;
      setT(showSec ? Math.round(t) : Math.round(t / 60) * 60, 'stop');
    },
    get showSeconds() { return showSec; },
    sector,
    /** 바깥 띠 숫자 0..k 까지 밝히기 (k = 0~11), null 이면 끔 */
    markRing(k, only = false) { ringLabels.forEach((g, i) => g.classList.toggle('on', k != null && (only ? i === k : i >= 1 && i <= k))); },
    markNumber(n, on = true) { nums.forEach((g, i) => g && g.classList.toggle('on', on && (Array.isArray(n) ? n.includes(i) : i === n))); },
    clearMarks() { api.markRing(null); api.markNumber(null, false); sector(null); api.focus(null); tickMarks.replaceChildren(); },
    /** 작은 눈금 강조: fromMin..toMin (분) */
    markTicks(fromMin, toMin) {
      tickMarks.replaceChildren();
      for (let i = fromMin; i <= toMin; i++) {
        const a = ((i % 60) * 6 * Math.PI) / 180;
        tickMarks.append(s('circle', { cx: (Math.sin(a) * 91).toFixed(2), cy: (-Math.cos(a) * 91).toFixed(2), r: 2.6 }));
      }
    },
    /** 바늘 하나를 반짝이고 다른 바늘은 흐리게: 'hour' | 'minute' | 'second' | null */
    focus(hand) {
      svg.classList.toggle('c-focus', !!hand);
      [['hour', hourG], ['minute', minG], ['second', secG]].forEach(([k, g]) => g.classList.toggle('lit', hand === k));
    },
    hideHands(b) { svg.classList.toggle('c-nohands', !!b); },
  };
  svg.__clock = api; // 시험·디버깅용
  render();
  return api;
}

/**
 * 큰 +/- 단추 줄: clockButtons(clock, { hour: true, minute: 5, second: 0 })
 * 누를 때마다 onChange 가 불리고, opts.after(t) 가 있으면 함께 불러요.
 */
export function clockButtons(clock, o = {}) {
  const row = el('div', { class: 'c-btns' });
  const bump = (fn) => () => { sfx.tap(); clock.set(fn(clock.parts())); o.after?.(clock.t); };
  const group = (cls, name, minus, plus, lblMinus, lblPlus) => el('div', { class: 'c-bgroup ' + cls },
    el('button', { class: 'c-bbtn', type: 'button', 'aria-label': lblMinus, onclick: bump(minus) }, '−'),
    el('span', { class: 'c-blabel' }, el('i', { class: 'c-dot' }), name),
    el('button', { class: 'c-bbtn', type: 'button', 'aria-label': lblPlus, onclick: bump(plus) }, '+'));
  if (o.hour !== false) row.append(group('hour', '짧은바늘', () => clock.t - 3600, () => clock.t + 3600, '짧은바늘을 한 시간 뒤로', '짧은바늘을 한 시간 앞으로'));
  if (o.minute) {
    const st = o.minute;
    const base = (p) => clock.t - (clock.showSeconds ? 0 : p.s); // 초바늘이 없으면 초는 버려요
    row.append(group('minute', '긴바늘', (p) => {
      const m = p.m % st ? p.m - (p.m % st) : p.m - st;
      return base(p) + (m - p.m) * 60;
    }, (p) => base(p) + (st - (p.m % st)) * 60, `긴바늘을 ${st}분 뒤로`, `긴바늘을 ${st}분 앞으로`));
  }
  if (o.second) {
    const st = o.second;
    row.append(group('second', '초바늘', (p) => {
      const v = p.s % st ? p.s - (p.s % st) : p.s - st;
      return clock.t + (v - p.s);
    }, (p) => clock.t + (st - (p.s % st)), `초바늘을 ${st}초 뒤로`, `초바늘을 ${st}초 앞으로`));
  }
  return row;
}

/** 바늘 이름 안내 칩 */
export function handLegend(withSec = false) {
  return el('div', { class: 'c-legend' },
    el('span', { class: 'c-chip hour' }, el('i', { class: 'c-dot' }), '짧은바늘(시침)'),
    el('span', { class: 'c-chip minute' }, el('i', { class: 'c-dot' }), '긴바늘(분침)'),
    withSec ? el('span', { class: 'c-chip second' }, el('i', { class: 'c-dot' }), '초바늘(초침)') : null);
}
