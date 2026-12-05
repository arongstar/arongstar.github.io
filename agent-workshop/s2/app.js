/* 2회차 데이터 탐정 실험실 */
(function () {
  'use strict';
  const { $, $$, esc, load, save, toast } = AW;
  AW.header(2);

  const MAX_SAMPLES = 600;
  const ENVS = ['밝은 곳', '어두운 곳', '다른 사람 손', '다른 배경', '기타'];
  const st = Object.assign({
    classes: ['가위', '바위', '보'],
    samples: [], // {id, c, set:'train'|'test', env, px(base64)}
    thr: 50,
    important: 0,
    log: [],
    bias: [],
    game: { order: [], idx: 0, placed: [] },
    ui: { src: 'cam', set: 'train', env: '밝은 곳' },
    dirty: false,
  }, load('s2', {}));
  const meta = load('model', null);
  let model = meta ? KNN.revive(meta) : null;
  const persist = () => save('s2', st);
  const pxCache = new Map();
  const pxOf = (s) => { let p = pxCache.get(s.id); if (!p) { p = KNN.fromB64(s.px); pxCache.set(s.id, p); } return p; };

  /* ---------- 입력 장치: 웹캠 / 그림판 ---------- */
  const video = $('#video');
  const pad = $('#pad');
  const pctx = pad.getContext('2d');
  let stream = null;
  let ink = '#111';

  function clearPad() { pctx.fillStyle = '#fff'; pctx.fillRect(0, 0, pad.width, pad.height); }
  clearPad();
  (function padDraw() {
    let down = false, last = null;
    const pos = (e) => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height]; };
    pad.addEventListener('pointerdown', (e) => { down = true; last = pos(e); pad.setPointerCapture(e.pointerId); stroke(last, last); });
    pad.addEventListener('pointermove', (e) => { if (!down) return; const p = pos(e); stroke(last, p); last = p; });
    const up = () => { down = false; };
    pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    function stroke(a, b) { pctx.strokeStyle = ink; pctx.lineWidth = 22; pctx.lineCap = 'round'; pctx.beginPath(); pctx.moveTo(a[0], a[1]); pctx.lineTo(b[0], b[1]); pctx.stroke(); }
  })();
  $$('[data-ink]').forEach((b) => b.addEventListener('click', () => { ink = b.dataset.ink; }));
  $('#padClear').addEventListener('click', clearPad);

  async function useSource(src) {
    st.ui.src = src; persist();
    $$('#srcSeg button').forEach((b) => b.classList.toggle('on', b.dataset.src === src));
    const isPad = src === 'pad';
    pad.hidden = !isPad; video.hidden = isPad; $('#padTools').hidden = !isPad;
    if (isPad) { stopCam(); $('#camMsg').textContent = '그림판에 그림을 그리고 클래스 버튼을 눌러 모아요. (예: 연기 ↔ 맑은 하늘, ○ ↔ ×)'; return; }
    if (stream) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { fallback('이 브라우저는 카메라를 쓸 수 없어요.'); return; }
    $('#camMsg').textContent = '카메라를 켜는 중… (허용을 눌러 주세요)';
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 320, facingMode: 'user' }, audio: false });
      if (st.ui.src !== 'cam') { stopCam(); return; }
      video.srcObject = stream;
      $('#camMsg').textContent = '네모 칸 가운데에 손이나 물건을 크게 비춰요.';
    } catch (e) {
      fallback('카메라를 쓸 수 없어서 그림판으로 바꿨어요. (' + (e.name || '오류') + ')');
    }
  }
  function fallback(msg) { useSource('pad'); $('#camMsg').textContent = msg; }
  function stopCam() { if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; video.srcObject = null; } }
  function grab() {
    if (st.ui.src === 'pad') return KNN.capture(pad, false);
    if (!stream || video.readyState < 2) return null;
    return KNN.capture(video, true);
  }
  $$('#srcSeg button').forEach((b) => b.addEventListener('click', () => useSource(b.dataset.src)));

  /* ---------- 클래스·데이터 모으기 ---------- */
  function seg(id, key) {
    $$('#' + id + ' button').forEach((b) => {
      b.classList.toggle('on', b.dataset[key] === st.ui[key]);
      b.onclick = () => { st.ui[key] = b.dataset[key]; persist(); seg(id, key); };
    });
  }
  seg('setSeg', 'set');
  $('#envSel').value = st.ui.env;
  $('#envSel').addEventListener('change', (e) => { st.ui.env = e.target.value; persist(); });

  function counts(ci) {
    const tr = st.samples.filter((s) => s.c === ci && s.set === 'train').length;
    const te = st.samples.filter((s) => s.c === ci && s.set === 'test').length;
    return { tr, te };
  }
  function classCard(ci) {
    const { tr, te } = counts(ci);
    return `<div class="cls" data-ci="${ci}">
      <div class="row" style="justify-content:space-between"><b>${esc(st.classes[ci])}</b>
        <span class="muted cnt">학습 ${tr} · 시험 ${te}</span>
        ${st.classes.length > 2 ? `<button class="ghost small" data-del="${ci}" title="클래스 지우기">✕</button>` : ''}</div>
      <button class="hold" data-hold="${ci}" style="width:100%;margin-top:6px;background:var(--s2)">누르고 있기: 「${esc(st.classes[ci])}」 모으기</button>
      <div class="thumbs" data-thumbs="${ci}"></div></div>`;
  }
  function thumbsFor(ci) {
    const box = $(`[data-thumbs="${ci}"]`);
    if (!box) return;
    box.innerHTML = '';
    st.samples.filter((s) => s.c === ci).slice(-80).forEach((s) => box.appendChild(thumb(s)));
  }
  function thumb(s) {
    const cv = document.createElement('canvas');
    KNN.draw(cv, pxOf(s));
    cv.title = `${s.set === 'test' ? '시험용' : '학습용'} · ${s.env} (눌러서 지우기)`;
    if (s.set === 'test') cv.classList.add('test');
    cv.addEventListener('click', () => {
      st.samples = st.samples.filter((x) => x.id !== s.id); st.dirty = true; persist();
      cv.remove(); updateCount(s.c); renderBalance();
    });
    return cv;
  }
  function updateCount(ci) {
    const card = $(`.cls[data-ci="${ci}"] .cnt`);
    if (card) { const { tr, te } = counts(ci); card.textContent = `학습 ${tr} · 시험 ${te}`; }
  }
  function renderClasses() {
    $('#classBox').innerHTML = st.classes.map((_, i) => classCard(i)).join('');
    st.classes.forEach((_, i) => thumbsFor(i));
    $$('[data-del]').forEach((b) => b.addEventListener('click', () => {
      const ci = +b.dataset.del;
      if (!confirm(`「${st.classes[ci]}」 클래스와 그 데이터를 지울까요?`)) return;
      st.samples = st.samples.filter((s) => s.c !== ci).map((s) => (s.c > ci ? Object.assign(s, { c: s.c - 1 }) : s));
      st.classes.splice(ci, 1); st.dirty = true; st.important = 0; persist(); renderClasses(); renderImportant(); renderBalance();
    }));
    $$('[data-hold]').forEach((b) => holdToCapture(b, +b.dataset.hold));
  }
  function holdToCapture(btn, ci) {
    let timer = null;
    const once = () => {
      if (st.samples.length >= MAX_SAMPLES) { stop(); toast(`데이터는 ${MAX_SAMPLES}장까지 모을 수 있어요. 필요 없는 것을 지워 주세요.`); return; }
      const px = grab();
      if (!px) { toast('입력 화면이 아직 준비되지 않았어요.'); stop(); return; }
      const s = { id: AW.uid(), c: ci, set: st.ui.set, env: st.ui.env, px: KNN.toB64(px) };
      pxCache.set(s.id, px);
      st.samples.push(s); st.dirty = true;
      const box = $(`[data-thumbs="${ci}"]`);
      if (box) { box.appendChild(thumb(s)); while (box.children.length > 80) box.firstChild.remove(); box.scrollTop = box.scrollHeight; }
      updateCount(ci);
    };
    const start = (e) => { e.preventDefault(); if (timer) return; btn.classList.add('busy'); once(); timer = setInterval(once, 200); };
    const stop = () => { if (!timer) return; clearInterval(timer); timer = null; btn.classList.remove('busy'); persist(); renderBalance(); };
    btn.addEventListener('pointerdown', start);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, stop));
  }
  $('#addCls').addEventListener('click', () => {
    const name = $('#newCls').value.trim();
    if (!name) return toast('클래스 이름을 써 주세요.');
    if (st.classes.includes(name)) return toast('이미 있는 이름이에요.');
    if (st.classes.length >= 6) return toast('클래스는 6개까지 만들 수 있어요.');
    st.classes.push(name); $('#newCls').value = ''; st.dirty = true; persist(); renderClasses(); renderImportant(); renderBalance();
  });

  /* ---------- 학습하기 ---------- */
  $('#trainBtn').addEventListener('click', () => {
    const train = st.samples.filter((s) => s.set === 'train');
    const empty = st.classes.filter((_, i) => !train.some((s) => s.c === i));
    if (empty.length) return toast(`학습용 데이터가 없는 클래스가 있어요: ${empty.join(', ')}`);
    const old = load('model', {}) || {};
    const saved = {
      app: 'ai-agent-workshop-model', version: 1,
      name: old.name || '', purpose: old.purpose || '',
      classes: st.classes.slice(), train: train.map((s) => ({ c: s.c, px: s.px })),
      trainedAt: new Date().toISOString(),
    };
    if (!save('model', saved)) return;
    model = KNN.revive(saved);
    st.dirty = false; persist();
    $('#trainMsg').innerHTML = `<span class="good" style="display:inline-block">✅ 학습 끝! 학습용 ${train.length}장을 기억했어요. 이제 화면에 비추면 예측이 나와요. 다음은 <b>② 평가</b>!</span>`;
    AW.beep(880, 120, 2);
    renderModelInfo();
  });
  function showTrainState() {
    if (!model) $('#trainMsg').textContent = '데이터를 모은 뒤 「학습하기」를 눌러요.';
    else if (st.dirty) $('#trainMsg').innerHTML = '<span class="bad" style="display:inline-block">데이터가 바뀌었어요. 다시 「학습하기」를 눌러야 반영돼요.</span>';
    else $('#trainMsg').textContent = `학습된 모델: ${model.classes.join(' · ')} (학습용 ${model.train.length}장)`;
  }

  /* ---------- 실시간 예측 ---------- */
  function predBars(r, classes) {
    const unknown = r.conf * 100 < st.thr;
    return classes.map((c, i) => {
      const p = Math.round(r.scores[i] * 100);
      return `<div class="pred"><span>${esc(c)}</span><div class="bar"><i style="width:${p}%;background:${i === r.best && !unknown ? 'var(--s2)' : '#b8c2d6'}"></i></div><b>${p}%</b></div>`;
    }).join('') + `<p style="margin:4px 0 0"><b>${unknown ? '🤔 모르겠음' : '👉 ' + esc(classes[r.best])}</b> <span class="muted">(확신도 ${Math.round(r.conf * 100)}%, 문턱 ${st.thr}%)</span></p>`;
  }
  let liveOn = true;
  function live() {
    if (!liveOn) return;
    const px = grab();
    if (px) {
      KNN.draw($('#aiview'), px);
      if (model && model.train.length) $('#predBox').innerHTML = predBars(KNN.predict(model, px, 5), model.classes);
    }
  }
  setInterval(live, 250);

  /* ---------- 평가 ---------- */
  $('#thr').value = st.thr; $('#thrVal').textContent = st.thr;
  $('#thr').addEventListener('input', (e) => { st.thr = +e.target.value; $('#thrVal').textContent = st.thr; persist(); });
  function renderImportant() {
    if (st.important >= st.classes.length) st.important = 0;
    $('#important').innerHTML = st.classes.map((c, i) => `<option value="${i}">${esc(c)}</option>`).join('');
    $('#important').value = st.important;
  }
  $('#important').addEventListener('change', (e) => { st.important = +e.target.value; persist(); });

  let lastEval = null;
  function evaluate() {
    if (!model) { toast('먼저 ① 탭에서 「학습하기」를 눌러요.'); return null; }
    const test = st.samples.filter((s) => s.set === 'test' && s.c < model.classes.length);
    if (!test.length) { toast('시험용 데이터가 없어요. ① 탭에서 「시험용」을 고르고 모아요.'); return null; }
    const K = model.classes.length;
    const cm = Array.from({ length: K }, () => Array.from({ length: K + 1 }, () => []));
    test.forEach((s) => {
      const r = KNN.predict(model, pxOf(s), 5);
      const col = r.conf * 100 < st.thr ? K : r.best;
      cm[s.c][col].push(s);
    });
    const imp = st.important < K ? st.important : 0;
    let correct = 0, unk = 0, miss = 0, fa = 0;
    for (let a = 0; a < K; a++) for (let p = 0; p <= K; p++) {
      const n = cm[a][p].length;
      if (a === p) correct += n;
      if (p === K) unk += n;
      if (a === imp && p !== imp) miss += n;
      if (a !== imp && p === imp) fa += n;
    }
    const byEnv = {};
    test.forEach((s) => {
      byEnv[s.env] = byEnv[s.env] || { n: 0, ok: 0 };
      byEnv[s.env].n++;
    });
    for (let a = 0; a < K; a++) cm[a][a].forEach((s) => byEnv[s.env].ok++);
    lastEval = { cm, K, total: test.length, correct, unk, miss, fa, imp, byEnv, nTrain: model.train.length, thr: st.thr };
    return lastEval;
  }
  function pct(a, b) { return b ? Math.round((a / b) * 100) : 0; }
  function renderEval(ev) {
    if (!ev) return;
    const { cm, K, total, correct, unk, miss, fa, imp, byEnv } = ev;
    const names = model.classes.concat(['🤔 모르겠음']);
    let h = '<table class="t cm"><thead><tr><th>실제 ↓ / AI 예측 →</th>' + names.map((n) => `<th>${esc(n)}</th>`).join('') + '</tr></thead><tbody>';
    for (let a = 0; a < K; a++) {
      h += `<tr><th>${esc(model.classes[a])}</th>`;
      for (let p = 0; p <= K; p++) {
        const n = cm[a][p].length;
        h += `<td class="${a === p ? 'diag' : n ? 'off' : ''}">${n ? `<a href="#eval" data-a="${a}" data-p="${p}">${n}</a>` : 0}</td>`;
      }
      h += '</tr>';
    }
    h += '</tbody></table>';
    $('#cmBox').innerHTML = h;
    $$('#cmBox a').forEach((el) => el.addEventListener('click', (e) => {
      e.preventDefault();
      const list = cm[+el.dataset.a][+el.dataset.p];
      $('#cmDetail').innerHTML = `<p><b>실제 「${esc(model.classes[+el.dataset.a])}」 → AI 「${esc(names[+el.dataset.p])}」</b> ${list.length}장 — ${el.dataset.a === el.dataset.p ? '잘 맞힌 그림이에요.' : '왜 헷갈렸을까?'} (환경: ${[...new Set(list.map((s) => s.env))].map(esc).join(', ')})</p><div class="row" id="cmThumbs"></div>`;
      list.forEach((s) => { const cv = document.createElement('canvas'); KNN.draw(cv, pxOf(s)); cv.className = 'aiview'; cv.style.width = cv.style.height = '64px'; cv.title = s.env; $('#cmThumbs').appendChild(cv); });
    }));
    const envRows = Object.keys(byEnv).map((k) => `<div class="pred"><span>${esc(k)}</span><div class="bar"><i style="width:${pct(byEnv[k].ok, byEnv[k].n)}%"></i></div><b>${pct(byEnv[k].ok, byEnv[k].n)}%</b></div>`).join('');
    $('#evalSummary').innerHTML = `
      <div class="good"><b>정확도 ${pct(correct, total)}%</b> — 시험 ${total}장 중 ${correct}장 맞힘</div>
      <div class="hint" style="margin-top:6px">🤔 모르겠음 ${unk}장 · 중요 클래스 「${esc(model.classes[imp])}」 <b>놓침 ${miss}</b> · <b>헛경보 ${fa}</b></div>
      <p style="margin:8px 0 2px"><b>환경별 정확도</b> <span class="muted">(어느 환경에서 약할까?)</span></p>${envRows}
      ${st.dirty ? '<p class="bad" style="margin-top:6px">데이터가 바뀌었는데 아직 다시 학습하지 않았어요.</p>' : ''}`;
    $('#cmDetail').innerHTML = '<p class="muted">표의 숫자를 누르면 그 그림들이 보여요. 대각선(초록) 칸이 맞힌 것이에요.</p>';
  }
  $('#evalBtn').addEventListener('click', () => renderEval(evaluate()));
  $('#logBtn').addEventListener('click', () => {
    const ev = lastEval || evaluate();
    if (!ev) return;
    const label = $('#logLabel').value.trim() || `실험 ${st.log.length + 1}`;
    const envs = [...new Set(st.samples.filter((s) => s.set === 'train').map((s) => s.env))];
    st.log.push({ label, acc: pct(ev.correct, ev.total), unk: ev.unk, miss: ev.miss, fa: ev.fa, nTrain: ev.nTrain, nTest: ev.total, envs, thr: ev.thr, at: new Date().toISOString() });
    persist(); $('#logLabel').value = ''; renderLog(); toast('실험 기록에 남겼어요. ③ 탭에서 비교해 봐요.');
  });

  /* ---------- 편향 챌린지 ---------- */
  const BIAS = [
    '<b>밝은 곳</b>에서만, 한 사람의 손으로만 <b>학습용</b> 데이터를 모으고 학습해요.',
    '환경을 <b>어두운 곳·다른 사람 손·다른 배경</b>으로 바꿔 <b>시험용</b> 데이터를 모아요.',
    '② 탭에서 평가하고 「편향된 데이터」라는 이름으로 기록해요. 어떤 환경에서 많이 틀렸나요?',
    '<b>무엇이 부족했는지</b> 팀과 이야기하고, 부족한 환경의 학습용 데이터를 보태요.',
    '다시 학습하고 평가한 뒤 「다양한 데이터」로 기록해 두 실험을 비교해요.',
    '정리: 데이터가 치우치면 AI는 ______ 판단을 한다. 우리 마을 에이전트를 만들 때 주의할 점은?',
  ];
  function renderBias() {
    $('#biasSteps').innerHTML = BIAS.map((t, i) => `<li><label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" data-b="${i}" ${st.bias[i] ? 'checked' : ''} style="width:auto;margin-top:4px"><span>${t}</span></label></li>`).join('');
    $$('[data-b]').forEach((c) => c.addEventListener('change', () => { st.bias[+c.dataset.b] = c.checked; persist(); }));
  }
  function renderBalance() {
    const train = st.samples.filter((s) => s.set === 'train');
    const envs = ENVS.filter((e) => st.samples.some((s) => s.env === e));
    let h = '<table class="t"><thead><tr><th>클래스</th>' + envs.map((e) => `<th>${esc(e)}</th>`).join('') + '<th>학습 합계</th><th>시험</th></tr></thead><tbody>';
    const totals = st.classes.map((c, i) => {
      const { tr, te } = counts(i);
      h += `<tr><th>${esc(c)}</th>` + envs.map((e) => `<td>${train.filter((s) => s.c === i && s.env === e).length}</td>`).join('') + `<td><b>${tr}</b></td><td>${te}</td></tr>`;
      return tr;
    });
    h += '</tbody></table>';
    const warn = [];
    const max = Math.max(...totals), min = Math.min(...totals);
    if (min === 0) warn.push('학습용 데이터가 하나도 없는 클래스가 있어요.');
    else if (max >= min * 2) warn.push(`클래스마다 데이터 수 차이가 커요(${min}장 ↔ ${max}장). AI가 많은 쪽으로 치우칠 수 있어요.`);
    const trEnvs = [...new Set(train.map((s) => s.env))];
    if (train.length && trEnvs.length === 1) warn.push(`학습용 데이터가 모두 「${trEnvs[0]}」에서 모였어요. 다른 환경에서는 틀리기 쉬워요.`);
    if (!st.samples.some((s) => s.set === 'test')) warn.push('시험용 데이터가 없어요. 평가하려면 따로 모아야 해요.');
    h += warn.length ? warn.map((w) => `<p class="bad" style="margin:6px 0">⚠ ${w}</p>`).join('') : (train.length ? '<p class="good" style="margin:6px 0">👍 균형이 괜찮아요.</p>' : '');
    $('#balanceBox').innerHTML = h;
  }
  function renderLog() {
    if (!st.log.length) { $('#logBox').innerHTML = '<p class="muted">② 탭에서 평가한 뒤 「기록하기」를 누르면 여기에 쌓여요.</p>'; return; }
    $('#logBox').innerHTML = '<table class="t"><thead><tr><th>실험</th><th>정확도</th><th>모르겠음</th><th>놓침</th><th>헛경보</th><th>학습 환경</th><th></th></tr></thead><tbody>' +
      st.log.map((r, i) => `<tr><td>${esc(r.label)}</td><td><div class="bar" style="width:80px;display:inline-block;vertical-align:middle"><i style="width:${r.acc}%"></i></div> ${r.acc}%</td><td>${r.unk}</td><td>${r.miss}</td><td>${r.fa}</td><td>${esc(r.envs.join(', '))}</td><td><button class="ghost small" data-dl="${i}">✕</button></td></tr>`).join('') + '</tbody></table>';
    $$('[data-dl]').forEach((b) => b.addEventListener('click', () => { st.log.splice(+b.dataset.dl, 1); persist(); renderLog(); }));
  }

  /* ---------- 혼동행렬 카드 게임 ---------- */
  const SITS = [
    ['산에서 진짜 연기가 피어오르는데 AI가 「연기 있음」이라고 알렸다.', 'TP', '진짜 연기를 제대로 알아챘어요. 가장 좋은 경우!'],
    ['안개 낀 아침, 불은 없는데 AI가 「연기 있음」 경보를 울렸다.', 'FP', '안개가 연기처럼 뿌옇게 보여 헷갈렸어요. 헛경보!'],
    ['해 질 녘 붉은 하늘에 섞인 옅은 연기를 AI가 「연기 없음」이라고 했다.', 'FN', '학습 데이터에 저녁 하늘 사진이 적었다면 놓치기 쉬워요.'],
    ['맑은 하늘을 보고 AI가 「연기 없음」이라고 했다.', 'TN', '없는 것을 없다고 했으니 맞혔어요.'],
    ['밤이라 어두워서, 실제로 난 연기를 AI가 알아보지 못했다.', 'FN', '어두운 곳 데이터가 부족하면 생기는 놓침이에요.'],
    ['뭉게구름을 보고 AI가 「연기 있음」이라고 했다.', 'FP', '구름과 연기는 색과 모양이 비슷해요.'],
    ['카메라 렌즈에 먼지가 끼어 화면이 뿌옇자 AI가 「연기 있음」이라고 했다.', 'FP', '센서(눈)의 문제도 헛경보를 만들어요.'],
    ['멀리 작은 연기 기둥을 AI가 「연기 있음」이라고 알렸다.', 'TP', '작은 연기도 일찍 찾으면 큰 산불을 막을 수 있어요.'],
    ['비 오는 흐린 날, 불이 없는데 AI가 「연기 없음」이라고 했다.', 'TN', '흐린 날 데이터도 배웠다면 맞힐 수 있어요.'],
    ['나뭇가지가 카메라를 가려서 그 뒤의 연기를 AI가 놓쳤다.', 'FN', '보이지 않으면 알 수 없어요. 카메라 위치도 중요해요.'],
    ['굴뚝의 하얀 수증기를 보고 AI가 「연기 있음」이라고 했다.', 'FP', '수증기는 연기와 비슷해 보이지만 불이 아니에요.'],
    ['논두렁에서 피어오르는 진짜 연기를 AI가 「연기 있음」이라고 알렸다.', 'TP', '진짜 연기를 맞혔어요. 다음 판단(사람에게 알리기)이 중요해요.'],
  ];
  const CELL_NAME = { TP: '○ 맞힘(연기 있음)', FN: '× 놓침', FP: '× 헛경보', TN: '○ 맞힘(연기 없음)' };
  function newGame() {
    const order = SITS.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    st.game = { order, idx: 0, placed: [] }; persist();
  }
  if (!st.game.order || st.game.order.length !== SITS.length) newGame();
  let answered = false;
  function renderGame() {
    const g = st.game;
    if (g.idx >= SITS.length) {
      $('#sitCard').innerHTML = '🎉 카드를 모두 놓았어요! 오른쪽 토론 질문으로 이야기해 봐요.';
      $('#nextSit').textContent = '처음부터 다시 ↺';
    } else {
      $('#sitCard').textContent = `(${g.idx + 1}/${SITS.length}) ${SITS[g.order[g.idx]][0]}`;
      $('#nextSit').textContent = '다음 카드 ▶';
    }
    const ok = g.placed.filter((p) => p.ok).length;
    $('#gameScore').textContent = `맞게 놓은 카드 ${ok} / ${g.placed.length}`;
    const tally = { TP: [], FN: [], FP: [], TN: [] };
    g.placed.forEach((p) => tally[SITS[p.sit][1]].push(p));
    $('#gameTally').innerHTML = '<div class="gameboard"><div></div><div class="hd">AI: 연기 있음</div><div class="hd">AI: 연기 없음</div>' +
      [['실제: 연기 있음', 'TP', 'FN'], ['실제: 연기 없음', 'FP', 'TN']].map(([h, a, b]) =>
        `<div class="hd">${h}</div>` + [a, b].map((k) => `<div class="cls" style="min-height:70px"><b>${CELL_NAME[k]}</b> <span class="muted">${tally[k].length}장</span><ul style="margin:4px 0 0;padding-left:18px;font-size:0.82rem">${tally[k].map((p) => `<li>${esc(SITS[p.sit][0].slice(0, 22))}…</li>`).join('')}</ul></div>`).join('')).join('') + '</div>';
  }
  $$('.gameboard button.cell').forEach((b) => b.addEventListener('click', () => {
    const g = st.game;
    if (answered || g.idx >= SITS.length) return;
    const sit = g.order[g.idx];
    const right = SITS[sit][1];
    const ok = b.dataset.cell === right;
    g.placed.push({ sit, chose: b.dataset.cell, ok }); answered = true; persist();
    $('#gameFeedback').innerHTML = ok
      ? `<div class="good">⭕ 맞아요! <b>${CELL_NAME[right]}</b> — ${esc(SITS[sit][2])}</div>`
      : `<div class="bad">다시 생각해 봐요. 정답은 <b>${CELL_NAME[right]}</b> — ${esc(SITS[sit][2])}</div>`;
    AW.beep(ok ? 880 : 300, 150);
    renderGame();
  }));
  $('#nextSit').addEventListener('click', () => {
    if (st.game.idx >= SITS.length) newGame();
    else if (!answered) return toast('먼저 카드를 네 칸 중 하나에 놓아요.');
    else st.game.idx++;
    answered = false; persist(); $('#gameFeedback').innerHTML = ''; renderGame();
  });

  /* ---------- 우리 팀 모델 ---------- */
  function renderModelInfo() {
    const m = load('model', null);
    $('#modelName').value = (m && m.name) || '';
    $('#modelPurpose').value = (m && m.purpose) || '';
    if (!m) { $('#modelInfo').innerHTML = '<p class="muted">아직 학습한 모델이 없어요. ① 탭에서 「학습하기」를 눌러요.</p>'; return; }
    const per = m.classes.map((c, i) => `${esc(c)} ${m.train.filter((t) => t.c === i).length}장`).join(' · ');
    const last = st.log[st.log.length - 1];
    $('#modelInfo').innerHTML = `<table class="t"><tbody>
      <tr><th>클래스</th><td>${per}</td></tr>
      <tr><th>학습한 때</th><td>${new Date(m.trainedAt).toLocaleString('ko-KR')}</td></tr>
      <tr><th>마지막 실험 기록</th><td>${last ? `${esc(last.label)} — 정확도 ${last.acc}%, 놓침 ${last.miss}, 헛경보 ${last.fa}` : '아직 없음'}</td></tr>
      <tr><th>방식</th><td>k-최근접 이웃(k=5), 20×20 색 비교</td></tr></tbody></table>`;
  }
  $('#saveModelMeta').addEventListener('click', () => {
    const m = load('model', null);
    if (!m) return toast('먼저 학습해야 모델이 생겨요.');
    const name = $('#modelName').value.trim(), purpose = $('#modelPurpose').value.trim();
    const pii = AW.piiCheck(name + ' ' + purpose);
    if (pii.length) return toast(`개인정보(${pii.join(', ')})는 넣지 말아요.`);
    m.name = name; m.purpose = purpose; save('model', m); if (model) { model.name = name; model.purpose = purpose; }
    toast('저장했어요.');
  });
  $('#exportModel').addEventListener('click', () => {
    const m = load('model', null);
    if (!m) return toast('내려받을 모델이 없어요.');
    AW.download(`감지모델_${(m.name || '우리팀').replace(/[\\/:*?"<>|\s]+/g, '_')}.json`, JSON.stringify(m));
  });
  $('#importModel').addEventListener('change', (e) => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const m = JSON.parse(r.result);
        if (m.app !== 'ai-agent-workshop-model' || !Array.isArray(m.classes) || !Array.isArray(m.train)) throw new Error('감지 모델 파일이 아니에요');
        save('model', m); model = KNN.revive(m);
        toast('모델을 불러왔어요!'); renderModelInfo(); showTrainState();
      } catch (err) { toast('불러올 수 없어요: ' + err.message); }
      e.target.value = '';
    };
    r.readAsText(f);
  });
  $('#resetData').addEventListener('click', () => {
    if (!confirm('이 실험실에서 모은 데이터·기록·모델을 모두 지울까요? 되돌릴 수 없어요.')) return;
    AW.remove('s2'); AW.remove('model'); location.reload();
  });

  /* ---------- 시작 ---------- */
  AW.tabs(document, (id) => {
    liveOn = id === 'collect';
    if (id === 'eval') { renderImportant(); if (lastEval) renderEval(lastEval); }
    if (id === 'bias') { renderBalance(); renderLog(); }
    if (id === 'model') renderModelInfo();
  });
  renderClasses(); renderImportant(); renderBias(); renderBalance(); renderLog(); renderGame(); renderModelInfo(); showTrainState();
  useSource(st.ui.src);
  window.addEventListener('pagehide', stopCam);
})();
