/* 입력 장치(웹캠 / 그림판) — 4·5회차가 함께 쓴다 (전역 SOURCE)
 * 필요한 요소: video, canvas.pad, 안내문 요소, [data-src] 버튼 묶음, 그림판 도구 묶음([data-ink], .padClear)
 * 카메라 영상은 이 브라우저 안에서만 계산하고 저장·전송하지 않는다.
 */
(function () {
  'use strict';
  function create(opt) {
    const { video, pad, msg, seg, tools, onChange } = opt;
    const pctx = pad.getContext('2d');
    let stream = null, src = null, ink = '#111';
    const say = (t) => { if (msg) msg.textContent = t; };

    function clearPad() { pctx.fillStyle = '#fff'; pctx.fillRect(0, 0, pad.width, pad.height); }
    clearPad();
    let down = false, last = null;
    const pos = (e) => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height]; };
    const stroke = (a, b) => { pctx.strokeStyle = ink; pctx.lineWidth = 22; pctx.lineCap = 'round'; pctx.beginPath(); pctx.moveTo(a[0], a[1]); pctx.lineTo(b[0], b[1]); pctx.stroke(); };
    pad.addEventListener('pointerdown', (e) => { down = true; last = pos(e); pad.setPointerCapture(e.pointerId); stroke(last, last); });
    pad.addEventListener('pointermove', (e) => { if (!down) return; const p = pos(e); stroke(last, p); last = p; });
    pad.addEventListener('pointerup', () => (down = false));
    pad.addEventListener('pointercancel', () => (down = false));
    if (tools) {
      tools.querySelectorAll('[data-ink]').forEach((b) => b.addEventListener('click', () => { ink = b.dataset.ink; }));
      const c = tools.querySelector('.padClear'); if (c) c.addEventListener('click', clearPad);
    }

    function stopCam() { if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; video.srcObject = null; } }
    async function use(next) {
      src = next;
      if (seg) seg.querySelectorAll('[data-src]').forEach((b) => b.classList.toggle('on', b.dataset.src === next));
      const isCam = next === 'cam', isPad = next === 'pad';
      video.hidden = !isCam; pad.hidden = !isPad; if (tools) tools.hidden = !isPad;
      if (onChange) onChange(next);
      if (!isCam) { stopCam(); if (isPad) say('그림판에 그림을 그려 에이전트에게 보여 줘요.'); return; }
      if (stream) return;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { fallback('이 브라우저는 카메라를 쓸 수 없어요.'); return; }
      say('카메라를 켜는 중… (허용을 눌러 주세요)');
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 320, facingMode: 'user' }, audio: false });
        if (src !== 'cam') { stopCam(); return; }
        video.srcObject = stream;
        say('네모 칸 가운데에 손이나 물건을 크게 비춰요.');
      } catch (e) {
        fallback('카메라를 쓸 수 없어서 그림판으로 바꿨어요. (' + (e.name || '오류') + ')');
      }
    }
    function fallback(t) { use('pad'); say(t); }
    function grab() {
      if (src === 'pad') return KNN.capture(pad, false);
      if (src === 'cam' && stream && video.readyState >= 2) return KNN.capture(video, true);
      return null;
    }
    if (seg) seg.querySelectorAll('[data-src]').forEach((b) => b.addEventListener('click', () => use(b.dataset.src)));
    window.addEventListener('pagehide', stopCam);
    return { use, grab, stop: stopCam, clearPad, get src() { return src; }, pad };
  }
  window.SOURCE = { create };
})();
