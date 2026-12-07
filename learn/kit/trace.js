// 따라 쓰기 판 — 손가락·펜·마우스로 글자를 써요.
//  · 획순 자료가 있는 글자(자음·모음·숫자): 획마다 시작점(①②)과 쓰는 방향을 보고, 맞게 쓰면 다음 획으로.
//  · 획순 자료가 없는 글자·낱말·문장: 흐린 글씨 위에 자유롭게 쓰고, 「다 썼어요」에서 얼마나 겹치는지 봐요.
//
// const pad = createTracePad({ text: 'ㄱ', size: 360 });   // 글자 하나 (획순 있으면 자동으로 획순 모드)
// const pad = createTracePad({ text: '나무', width: 640, height: 320 });
// pad.el 을 화면에 붙이고, pad.demo() 획순 보기, pad.clear() 지우기, pad.check() → {score 0~3, ...}
// 옵션: guide(true: 흐린 글씨 보이기 / false: 안 보이고 혼자 쓰기), grid(십자 칸), font, onDone(result), onStroke(i, ok)

import { strokesFor } from './strokes.js';

const FONT = "'Pretendard Variable', Pretendard, 'Malgun Gothic', sans-serif";
const NEXT = '#ffe08a', GUIDE = '#d9dbe8', DONE = '#4152d9', INK = '#1b1f3b', WRONG = '#ef5350';

function resample(pts, n = 32) {
  if (pts.length < 2) return Array.from({ length: n }, () => pts[0] || [0, 0]);
  const d = [0];
  for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = d[d.length - 1] || 1, out = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const t = (L * k) / (n - 1);
    while (j < d.length - 1 && d[j] < t) j++;
    const seg = d[j] - d[j - 1] || 1, r = (t - d[j - 1]) / seg;
    out.push([pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * r, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * r]);
  }
  return out;
}
const meanDist = (a, b) => a.reduce((s, p, i) => s + Math.hypot(p[0] - b[i][0], p[1] - b[i][1]), 0) / a.length;
const pathLen = (p) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);

export function createTracePad(opts = {}) {
  const text = opts.text ?? '';
  const W = opts.width || opts.size || 360, H = opts.height || opts.size || 360;
  const strokes = opts.strokes || (text.length === 1 ? strokesFor(text) : null);
  const mode = strokes ? 'strokes' : 'free';
  const showGuide = opts.guide !== false;
  const font = opts.font || FONT;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const wrap = document.createElement('div');
  wrap.className = 'k-trace';
  const cv = document.createElement('canvas');
  cv.width = W * dpr; cv.height = H * dpr;
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', `${text} 따라 쓰기 칸`);
  const msg = document.createElement('div');
  msg.className = 'k-trace-msg';
  wrap.append(cv, msg);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);

  // 획순 칸: 정사각형 안쪽 여백
  const box = Math.min(W, H) * 0.84, ox = (W - box) / 2, oy = (H - box) / 2;
  const toPx = ([x, y]) => [ox + (x / 100) * box, oy + (y / 100) * box];
  const toU = ([x, y]) => [((x - ox) / box) * 100, ((y - oy) / box) * 100];
  const penW = Math.max(10, Math.min(W, H) * (mode === 'strokes' ? 0.075 : 0.05));

  let ink = [];       // 자유 모드: 쓴 획들(px)
  let cur = null;     // 지금 쓰는 획(px)
  let step = 0;       // 획순 모드: 다음에 쓸 획 번호
  let mistakes = 0;
  let flash = null;   // 틀린 획 잠깐 보여 주기
  let demoT = null, demoing = false;
  let finished = false;

  function grid() {
    if (opts.grid === false) return;
    ctx.save();
    ctx.strokeStyle = '#e7d9b4'; ctx.lineWidth = 1.5; ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(W / 2, 8); ctx.lineTo(W / 2, H - 8); ctx.moveTo(8, H / 2); ctx.lineTo(W - 8, H / 2); ctx.stroke();
    if (text.length > 1 && mode === 'free') { // 낱말: 글자 칸 나누기
      // 실제 글씨 폭에 맞춰 글자 사이에 선 (띄어쓰기 칸에는 긋지 않음)
      const chars = [...text]; ctx.setLineDash([]); ctx.strokeStyle = '#efe3c3';
      ctx.font = `600 ${fitFont()}px ${font}`;
      let x = W / 2 - ctx.measureText(text).width / 2;
      chars.forEach((c, i) => {
        x += ctx.measureText(c).width;
        if (i < chars.length - 1 && c !== ' ' && chars[i + 1] !== ' ') { ctx.beginPath(); ctx.moveTo(x, 6); ctx.lineTo(x, H - 6); ctx.stroke(); }
      });
    }
    ctx.restore();
  }
  function line(pts, color, w, alpha = 1) {
    if (!pts || pts.length < 1) return;
    ctx.save();
    ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 1) ctx.lineTo(pts[0][0] + 0.1, pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke(); ctx.restore();
  }
  function startMark(i, s) {
    const [x, y] = toPx(s[0]);
    const r = Math.max(13, penW * 0.75);
    ctx.save();
    ctx.fillStyle = i === step ? '#ef5350' : '#9aa1b9';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `800 ${r * 1.25}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), x, y + 1);
    ctx.restore();
    if (i === step) arrow(s);
  }
  function arrow(s) { // 첫 부분 방향 화살표
    const P = s.map(toPx), a = P[0];
    let b = P[Math.min(P.length - 1, 1)];
    for (const q of P) if (Math.hypot(q[0] - a[0], q[1] - a[1]) > penW * 2.2) { b = q; break; }
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), len = Math.min(Math.hypot(b[0] - a[0], b[1] - a[1]), penW * 2.6);
    const tip = [a[0] + Math.cos(ang) * len, a[1] + Math.sin(ang) * len];
    ctx.save(); ctx.strokeStyle = '#ef5350'; ctx.fillStyle = '#ef5350'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tip[0], tip[1]);
    ctx.lineTo(tip[0] - Math.cos(ang - 0.5) * 12, tip[1] - Math.sin(ang - 0.5) * 12);
    ctx.lineTo(tip[0] - Math.cos(ang + 0.5) * 12, tip[1] - Math.sin(ang + 0.5) * 12);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function fitFont() {
    const n = [...text].length || 1;
    let size = Math.min(H * 0.78, (W / n) * 0.92);
    ctx.font = `600 ${size}px ${font}`;
    const w = ctx.measureText(text).width;
    if (w > W * 0.94) size *= (W * 0.94) / w;
    return size;
  }
  function drawText(color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha; ctx.fillStyle = color;
    ctx.font = `600 ${fitFont()}px ${font}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, H / 2 + H * 0.03);
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    grid();
    if (mode === 'strokes') {
      strokes.forEach((s, i) => {
        const P = s.map(toPx);
        if (i < step) line(P, DONE, penW);
        else if (showGuide || i === step) line(P, i === step ? NEXT : GUIDE, penW * 1.05, showGuide || i === step ? 1 : 0);
      });
      if (!finished) {
        // 뒤 획 번호를 먼저, 지금 쓸 획 번호를 맨 위에(시작점이 겹치면 뒤 번호는 숨김)
        const cs = strokes[step]?.[0];
        for (let i = strokes.length - 1; i > step; i--) {
          const s0 = strokes[i][0];
          if (showGuide && !(cs && Math.hypot(s0[0] - cs[0], s0[1] - cs[1]) < 7)) startMark(i, strokes[i]);
        }
        if (strokes[step]) startMark(step, strokes[step]);
      }
    } else {
      if (showGuide) drawText('#c9ccdd', 0.55);
      ink.forEach((s) => line(s, INK, penW));
    }
    if (flash) line(flash, WRONG, penW * 0.8, 0.8);
    if (cur) line(cur, INK, penW * 0.85);
  }

  /* 쓰기 */
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  cv.addEventListener('pointerdown', (e) => {
    if (finished || demoing) return;
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch {}
    cur = [pos(e)];
    render();
  });
  cv.addEventListener('pointermove', (e) => {
    if (!cur) return;
    e.preventDefault();
    let evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    if (!evs || !evs.length) evs = [e];
    for (const ev of evs) cur.push(pos(ev));
    render();
  });
  const up = () => {
    if (!cur) return;
    const s = cur; cur = null;
    if (mode === 'strokes') judge(s); else { ink.push(s); render(); opts.onStroke?.(ink.length - 1, true); }
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);

  function judge(s) {
    const exp = strokes[step];
    // 손떨림 줄이기: 3칸(100칸 기준)보다 가까운 점은 건너뛰기
    const U = [];
    for (const p of s.map(toU)) if (!U.length || Math.hypot(p[0] - U.at(-1)[0], p[1] - U.at(-1)[1]) >= 3) U.push(p);
    if (s.length && U.length === 1) U.push(toU(s.at(-1)));
    const tooShort = pathLen(U) < Math.max(6, pathLen(exp) * 0.35);
    const a = resample(U), b = resample(exp);
    const fwd = meanDist(a, b), rev = meanDist(a, [...b].reverse());
    const closed = Math.hypot(exp[0][0] - exp.at(-1)[0], exp[0][1] - exp.at(-1)[1]) < 8;
    const tol = opts.tolerance ?? 14;
    let ok = !tooShort && fwd < tol;
    let why = '';
    if (!ok && !tooShort && closed && fwd < tol * 1.5) ok = true; // 동그라미는 조금 더 너그럽게
    if (!ok) why = tooShort ? '끝까지 쭉 그어요' : rev < fwd && rev < tol ? '반대 방향이에요. 빨간 점에서 시작해요' : '빨간 점에서 시작해서 노란 길을 따라가요';
    if (ok) {
      step++;
      opts.onStroke?.(step - 1, true);
      msg.textContent = '';
      if (step >= strokes.length) { finished = true; render(); opts.onDone?.(result()); return; }
    } else {
      mistakes++;
      flash = s;
      msg.textContent = why;
      opts.onStroke?.(step, false, why);
      setTimeout(() => { flash = null; render(); }, 600);
    }
    render();
  }

  function result() {
    if (mode === 'strokes') return { mode, done: finished, mistakes, score: !finished ? 0 : mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1 };
    return freeCheck();
  }

  // 자유 모드 채점: 흐린 글씨(정답 모양)와 쓴 글씨가 얼마나 겹치는지
  function freeCheck() {
    if (!ink.length) return { mode, done: false, score: 0, recall: 0, precision: 0 };
    const s = 0.25, w = Math.max(1, Math.round(W * s)), h = Math.max(1, Math.round(H * s));
    const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
    const g = mk(), k = mk(), gD = mk(), kD = mk();
    const glyph = (c, extra = 0) => {
      c.save(); c.scale(s, s); c.fillStyle = '#000'; c.strokeStyle = '#000'; c.lineJoin = 'round';
      c.font = `600 ${fitFont()}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, W / 2, H / 2 + H * 0.03);
      if (extra) { c.lineWidth = extra; c.strokeText(text, W / 2, H / 2 + H * 0.03); }
      c.restore();
    };
    const inkDraw = (c, width) => {
      c.save(); c.scale(s, s); c.strokeStyle = '#000'; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round';
      for (const st of ink) { c.beginPath(); c.moveTo(st[0][0], st[0][1]); st.forEach((p) => c.lineTo(p[0], p[1])); if (st.length === 1) c.lineTo(st[0][0] + 0.1, st[0][1]); c.stroke(); }
      c.restore();
    };
    ctx.save(); ctx.font = `600 ${fitFont()}px ${font}`; ctx.restore();
    glyph(g); glyph(gD, penW * 2.2); inkDraw(k, penW); inkDraw(kD, penW * 3.2);
    const A = (c) => c.getImageData(0, 0, w, h).data;
    const G = A(g), K = A(k), GD = A(gD), KD = A(kD);
    let gN = 0, gHit = 0, kN = 0, kHit = 0;
    for (let i = 3; i < G.length; i += 4) {
      if (G[i] > 100) { gN++; if (KD[i] > 100) gHit++; }
      if (K[i] > 100) { kN++; if (GD[i] > 100) kHit++; }
    }
    const recall = gN ? gHit / gN : 0, precision = kN ? kHit / kN : 0;
    const score = recall >= 0.72 && precision >= 0.8 ? 3 : recall >= 0.5 && precision >= 0.65 ? 2 : recall >= 0.3 && precision >= 0.45 ? 1 : 0;
    return { mode, done: true, score, recall: +recall.toFixed(2), precision: +precision.toFixed(2) };
  }

  /** 획순 보기: 붓이 한 획씩 그려요 */
  function demo() {
    if (mode !== 'strokes') { // 글씨는 천천히 진하게 보여 주기
      let a = 0; cancelAnimationFrame(demoT); demoing = true;
      const tick = () => { a += 0.04; render(); drawText(DONE, Math.min(a, 1)); if (a < 1.3) demoT = requestAnimationFrame(tick); else { demoing = false; render(); } };
      tick();
      return new Promise((r) => setTimeout(r, 900));
    }
    cancelAnimationFrame(demoT);
    demoing = true;
    const saved = step;
    const parts = strokes.map((s) => resample(s, 40).map(toPx));
    let i = 0, k = 0;
    return new Promise((resolve) => {
      const tick = () => {
        ctx.clearRect(0, 0, W, H); grid();
        strokes.forEach((s) => line(s.map(toPx), GUIDE, penW * 1.05));
        for (let j = 0; j < i; j++) line(parts[j], DONE, penW);
        line(parts[i].slice(0, k + 1), DONE, penW);
        const [x, y] = parts[i][k];
        ctx.save(); ctx.fillStyle = '#ef5350'; ctx.beginPath(); ctx.arc(x, y, penW * 0.45, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        k += 1;
        if (k >= parts[i].length) { i++; k = 0; }
        if (i < parts.length) demoT = requestAnimationFrame(tick);
        else setTimeout(() => { demoing = false; step = saved; render(); resolve(); }, 450);
      };
      tick();
    });
  }

  function clear() { ink = []; cur = null; step = 0; mistakes = 0; finished = false; flash = null; msg.textContent = ''; render(); }

  // 글꼴이 늦게 오면 다시 그리기
  if (mode === 'free' && document.fonts?.load) document.fonts.load(`600 40px ${font}`, text).then(render).catch(() => {});
  render();

  return {
    el: wrap, canvas: cv, mode, get strokeCount() { return strokes?.length || 0; }, get step() { return step; },
    demo, clear, check: result, render,
    undo() { if (mode === 'free') { ink.pop(); render(); } else if (step > 0 && !finished) { step--; render(); } },
    isEmpty: () => (mode === 'free' ? ink.length === 0 : step === 0),
  };
}
