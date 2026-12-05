/* 감지 모델(k-최근접 이웃) — 2회차 실험실과 4회차 조립실이 함께 쓴다 (전역 KNN)
 * 그림 1장 = 20×20 칸 × RGB = 1200개의 숫자(0~255)
 */
(function () {
  'use strict';
  const SIZE = 20;
  const DIM = SIZE * SIZE * 3;
  let work;

  // 영상·캔버스의 가운데 정사각형을 20×20으로 줄여 RGB 바이트로
  function capture(source, mirror) {
    const w = source.videoWidth || source.width;
    const h = source.videoHeight || source.height;
    if (!w || !h) return null;
    work = work || Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
    const ctx = work.getContext('2d', { willReadFrequently: true });
    const s = Math.min(w, h);
    ctx.save();
    if (mirror) { ctx.translate(SIZE, 0); ctx.scale(-1, 1); }
    ctx.drawImage(source, (w - s) / 2, (h - s) / 2, s, s, 0, 0, SIZE, SIZE);
    ctx.restore();
    const d = ctx.getImageData(0, 0, SIZE, SIZE).data;
    const px = new Uint8Array(DIM);
    for (let i = 0, j = 0; i < d.length; i += 4) { px[j++] = d[i]; px[j++] = d[i + 1]; px[j++] = d[i + 2]; }
    return px;
  }

  function toB64(px) {
    let s = '';
    for (let i = 0; i < px.length; i++) s += String.fromCharCode(px[i]);
    return btoa(s);
  }
  function fromB64(b) {
    const s = atob(b);
    const px = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) px[i] = s.charCodeAt(i);
    return px;
  }

  // 20×20 바이트 → 캔버스에 그리기
  function draw(canvas, px) {
    canvas.width = SIZE; canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(SIZE, SIZE);
    for (let i = 0, j = 0; j < px.length; i += 4) { img.data[i] = px[j++]; img.data[i + 1] = px[j++]; img.data[i + 2] = px[j++]; img.data[i + 3] = 255; }
    ctx.putImageData(img, 0, 0);
  }

  function dist(a, b) {
    let s = 0;
    for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; s += d * d; }
    return Math.sqrt(s / a.length) / 255; // 0(같음) ~ 1(완전히 다름)
  }

  /** model = { classes:[이름], train:[{c:클래스번호, px:Uint8Array}] }
   *  돌려줌: { scores:[클래스별 확신도 0~1], best, conf, neighbors } */
  function predict(model, px, k) {
    const n = model.train.length;
    const scores = model.classes.map(() => 0);
    if (!n) return { scores, best: -1, conf: 0, neighbors: [] };
    const kk = Math.min(k || 5, n);
    const ds = model.train.map((t, i) => ({ i, c: t.c, d: dist(px, t.px) }));
    ds.sort((a, b) => a.d - b.d);
    const nb = ds.slice(0, kk);
    let total = 0;
    nb.forEach((x) => { const w = 1 / (x.d + 0.02); scores[x.c] += w; total += w; });
    for (let i = 0; i < scores.length; i++) scores[i] = total ? scores[i] / total : 0;
    let best = 0;
    scores.forEach((v, i) => { if (v > scores[best]) best = i; });
    return { scores, best, conf: scores[best], neighbors: nb };
  }

  // 저장용 모델 → 계산용 모델
  function revive(saved) {
    if (!saved || !saved.classes) return null;
    return { name: saved.name, purpose: saved.purpose, classes: saved.classes, train: (saved.train || []).map((t) => ({ c: t.c, px: fromB64(t.px) })) };
  }

  window.KNN = { SIZE, DIM, capture, toB64, fromB64, draw, dist, predict, revive };
})();
