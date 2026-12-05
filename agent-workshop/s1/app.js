/* 1회차 에이전트 해부실 */
(function () {
  'use strict';
  const { $, $$, esc, load, save, toast } = AW;
  AW.header(1, '에이전트 해부실');
  AW.tabs(document, () => {});

  // ───────── ① 사전 진단 ─────────
  const QUIZ = [
    { q: 'AI가 "학습한다"는 것은 무엇일까?', opts: ['사람이 모든 규칙을 미리 입력해 둔다', '많은 데이터에서 규칙(패턴)을 스스로 찾아낸다', '인터넷에서 정답을 검색해 온다', 'AI에게 사람 같은 마음이 생긴다'], a: 1 },
    { q: '다음 순서대로 하면 마지막 x는?\n① x = 3\n② 만약 x가 2보다 크면 x = x × 2, 아니면 x = x + 1', opts: ['4', '5', '6', '3'], a: 2 },
    { q: '밝은 곳에서 찍은 사진으로만 배운 물건 인식 AI가 있어요. 어떤 일이 생길까?', opts: ['어디서든 똑같이 잘 맞힌다', '어두운 곳에서는 자주 틀릴 수 있다', '밝은 곳에서 더 자주 틀린다', '사진을 많이 볼수록 느려진다'], a: 1 },
    { q: '코딩 경험이 어느 정도인가요? (정답 없음)', opts: ['거의 없어요', '블록 코딩(엔트리·스크래치)을 해 봤어요', '파이썬 같은 글자 코딩도 해 봤어요'], a: -1 },
  ];
  const quizState = load('s1.quiz', { picks: {} });
  function renderQuiz() {
    $('#quizBox').innerHTML = QUIZ.map((item, i) => `
      <div class="field"><p><b>${i + 1}.</b> ${esc(item.q).replace(/\n/g, '<br>')}</p>
      ${item.opts.map((o, j) => `<button class="opt ${quizState.picks[i] === j ? 'sel' : ''}" data-q="${i}" data-o="${j}">${'ⓐⓑⓒⓓ'[j]} ${esc(o)}</button>`).join('')}</div>`).join('');
    $$('#quizBox .opt').forEach((b) => b.addEventListener('click', () => {
      quizState.picks[b.dataset.q] = Number(b.dataset.o);
      save('s1.quiz', quizState);
      renderQuiz();
    }));
  }
  function quizResult() {
    if (Object.keys(quizState.picks).length < QUIZ.length) return toast('모든 문제에 답해 주세요.');
    let score = 0;
    QUIZ.forEach((item, i) => { if (item.a >= 0 && quizState.picks[i] === item.a) score++; });
    const exp = quizState.picks[3];
    const track = score === 3 && exp === 2 ? '도전' : score >= 2 ? '심화' : '기본';
    quizState.track = track; quizState.score = score;
    save('s1.quiz', quizState);
    const msg = { 기본: '원리를 차근차근 몸으로 익히는 과제부터 시작해요.', 심화: '원리를 비교하고 직접 실험을 설계하는 과제에 도전해요.', 도전: '코드를 읽고 고치며 원리를 더 깊이 파고드는 과제에 도전해요.' };
    $('#quizResult').innerHTML = `<div class="good"><b>원리 문제 ${score}/3</b> · 추천 트랙: <b>${track}</b> — ${msg[track]}<br><small>선생님께 트랙을 알려 주세요. 수업 중에 언제든 바꿀 수 있어요.</small></div>
      <div class="hint" style="margin-top:8px">정답 풀이: 1번 ⓑ AI는 데이터에서 패턴을 찾아요 · 2번 ⓒ 3은 2보다 크니까 3×2=6 · 3번 ⓑ 배운 적 없는 환경에서는 틀리기 쉬워요(데이터 편향, 2회차에서 실험!)</div>`;
  }
  renderQuiz();
  $('#quizDone').addEventListener('click', quizResult);
  if (quizState.track) quizResult();

  // ───────── ② 에이전트일까? ─────────
  const CARDS = [
    { id: 'door', e: '🚪', n: '자동문', ref: [1, 0, 1], v: '아님', why: '사람을 감지해 열리지만 "사람이 오면 연다"는 규칙 하나뿐이라 스스로 판단한다고 보기 어려워요. 자동 기계에 가까워요.' },
    { id: 'vacuum', e: '🤖', n: '로봇청소기', ref: [1, 1, 1], v: '에이전트', why: '장애물·먼지를 감지하고, 어디로 갈지 스스로 정하고, 움직여 청소한 뒤 결과를 다시 감지해요.' },
    { id: 'speaker', e: '🔊', n: 'AI 스피커', ref: [1, 1, 1], v: '에이전트', why: '말을 듣고 뜻을 판단해 음악 틀기·날씨 검색·전등 켜기 같은 도구를 골라 써요.' },
    { id: 'calc', e: '🧮', n: '계산기', ref: [0, 0, 1], v: '아님', why: '스스로 감지하지 않고 사람이 누른 대로만 계산해요. 도구예요.' },
    { id: 'car', e: '🚗', n: '자율주행차', ref: [1, 1, 1], v: '에이전트', why: '카메라·레이더로 주변을 감지하고, 순간순간 판단해 운전하는 대표적인 에이전트예요.' },
    { id: 'trans', e: '🌐', n: '번역 앱', ref: [1, 1, 0], v: '토론', why: 'AI가 뜻을 판단해 번역하지만, 스스로 목표를 갖고 행동하지는 않아요. "AI 도구"와 "에이전트"의 경계에 있어요.' },
    { id: 'pot', e: '🪴', n: '스마트 화분', ref: [1, 1, 1], v: '토론', why: '흙의 물기를 감지해 물을 줘요. 규칙이 단순하면 자동 기계, 날씨·식물 상태까지 따져 정하면 간단한 에이전트예요.' },
    { id: 'light', e: '🚦', n: '신호등', ref: [0, 0, 1], v: '아님', why: '정해진 시간마다 바뀌어요. 다만 차와 사람을 감지해 신호 시간을 바꾸는 "스마트 신호등"은 에이전트에 가까워요.' },
    { id: 'chat', e: '💬', n: '챗봇', ref: [1, 1, 0], v: '토론', why: '대답만 하면 AI 도구, 예약하기·검색하기·메일 보내기처럼 도구를 써서 일까지 하면 에이전트예요.' },
    { id: 'drone', e: '🚁', n: '배송 드론', ref: [1, 1, 1], v: '에이전트', why: '위치·장애물·바람을 감지하고 길을 판단해 날아가 물건을 전해요.' },
  ];
  const sortState = load('s1.sort', {});
  let showRef = false;
  const LAB = ['감지', '판단', '행동'];
  function renderSort() {
    $('#sortGrid').innerHTML = CARDS.map((c) => {
      const st = sortState[c.id] || { t: [0, 0, 0], v: '' };
      return `<div class="card acard" data-id="${c.id}">
        <div class="big-emoji">${c.e}</div><b>${esc(c.n)}</b>
        <div class="toggles">${LAB.map((l, i) => `<button class="${st.t[i] ? 'on' : ''}" data-t="${i}">${l}</button>`).join('')}</div>
        <div class="verdict">${['에이전트', '아님', '토론'].map((v) => `<button class="${st.v === v ? 'on' : ''}" data-v="${v}">${v === '토론' ? '잘 모르겠다' : v}</button>`).join('')}</div>
        ${showRef ? `<div class="ref hint"><b>선생님 생각: ${c.v === '토론' ? '토론해 볼 만해요' : c.v}</b><br>${esc(c.why)}</div>` : ''}
      </div>`;
    }).join('');
    $$('#sortGrid .acard').forEach((el) => {
      const id = el.dataset.id;
      $$('[data-t]', el).forEach((b) => b.addEventListener('click', () => {
        const st = sortState[id] || { t: [0, 0, 0], v: '' };
        st.t[b.dataset.t] = st.t[b.dataset.t] ? 0 : 1;
        sortState[id] = st; save('s1.sort', sortState); renderSort();
      }));
      $$('[data-v]', el).forEach((b) => b.addEventListener('click', () => {
        const st = sortState[id] || { t: [0, 0, 0], v: '' };
        st.v = b.dataset.v; sortState[id] = st; save('s1.sort', sortState); renderSort();
      }));
    });
    const done = CARDS.filter((c) => sortState[c.id] && sortState[c.id].v).length;
    $('#sortCount').textContent = `${done}/${CARDS.length}장 정함`;
  }
  $('#showRef').addEventListener('click', () => { showRef = !showRef; renderSort(); });
  renderSort();

  // ───────── ③ 해부 도우미 ─────────
  const HINTS = {
    로봇청소기: ['범퍼 센서(부딪힘), 바닥 낭떠러지 센서, 먼지 센서, 카메라·레이저로 방 모양', '어디가 아직 안 치워졌나, 막혔으면 어디로 돌아갈까, 배터리가 부족하면?', '바퀴로 움직이기, 솔 돌리기, 충전기로 돌아가기, 앱으로 알림 보내기', '청소한 곳을 지도에 표시하고, 다시 먼지를 감지해 덜 치운 곳을 또 청소'],
    자율주행차: ['카메라(신호등·차선), 레이더·라이다(거리), GPS(위치)', '멈출까 갈까, 차선을 바꿀까, 사람이 갑자기 나오면?', '핸들·브레이크·가속 페달 조작, 깜빡이 켜기', '움직인 뒤 다시 주변을 감지해 계속 판단(1초에 수십 번!)'],
    'AI 비서(스피커·휴대폰)': ['마이크로 사람 말 듣기, 시간·위치 정보', '사람이 원하는 게 무엇인지, 어떤 도구(검색·음악·알람)를 쓸지', '대답하기, 음악 틀기, 알람 맞추기, 메시지 보내기, 전등 켜기', '사람이 "아니 그거 말고"라고 하면 다시 듣고 고치기'],
  };
  const ana = load('s1.anatomy', { pick: '로봇청소기', custom: '', sense: '', think: '', act: '', feed: '' });
  function anaName() { return ana.pick === '직접 정하기' ? (ana.custom || '우리 에이전트') : ana.pick; }
  function fillAna() {
    $('#anaPick').value = ana.pick;
    $('#anaCustomWrap').hidden = ana.pick !== '직접 정하기';
    $('#anaCustom').value = ana.custom;
    $('#anaSense').value = ana.sense; $('#anaThink').value = ana.think; $('#anaAct').value = ana.act; $('#anaFeed').value = ana.feed;
    drawLoop();
  }
  function readAna() {
    ana.pick = $('#anaPick').value; ana.custom = $('#anaCustom').value.trim();
    ana.sense = $('#anaSense').value.trim(); ana.think = $('#anaThink').value.trim(); ana.act = $('#anaAct').value.trim(); ana.feed = $('#anaFeed').value.trim();
  }
  function wrapText(t, max) {
    const words = String(t || '…').split(/\s+/);
    const lines = [];
    let cur = '';
    words.forEach((w) => {
      if ((cur + ' ' + w).trim().length > max) { if (cur) lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
    });
    if (cur) lines.push(cur);
    return lines.slice(0, 3).map((l, i, a) => (i === 2 && a.length === 3 && lines.length > 3 ? l + '…' : l));
  }
  function drawLoop() {
    const nodes = [
      { x: 210, y: 60, c: '#00a3c4', t: '👀 감지', d: ana.sense },
      { x: 360, y: 190, c: '#f0a500', t: '🧠 판단', d: ana.think },
      { x: 210, y: 320, c: '#e8590c', t: '🦾 행동', d: ana.act },
      { x: 60, y: 190, c: '#7b61ff', t: '🔁 되먹임', d: ana.feed },
    ];
    let s = `<defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#5b6475"/></marker></defs>`;
    s += `<circle cx="210" cy="190" r="118" fill="none" stroke="#d9dee8" stroke-width="10"/>`;
    const arcs = [[260, 80, 340, 140], [340, 240, 260, 300], [160, 300, 80, 240], [80, 140, 160, 80]];
    arcs.forEach((a) => (s += `<path d="M${a[0]},${a[1]} Q${(a[0] + a[2]) / 2 + (a[2] > a[0] ? 20 : -20)},${(a[1] + a[3]) / 2 + (a[3] > a[1] ? -20 : 20)} ${a[2]},${a[3]}" fill="none" stroke="#5b6475" stroke-width="2" marker-end="url(#ar)"/>`));
    s += `<text x="210" y="186" text-anchor="middle" font-weight="700" font-size="15">${esc(anaName())}</text>`;
    nodes.forEach((n) => {
      s += `<rect x="${n.x - 56}" y="${n.y - 40}" width="112" height="80" rx="12" fill="#fff" stroke="${n.c}" stroke-width="2.5"/>`;
      s += `<text x="${n.x}" y="${n.y - 20}" text-anchor="middle" font-weight="700" fill="${n.c}">${n.t}</text>`;
      wrapText(n.d, 9).forEach((l, i) => (s += `<text x="${n.x}" y="${n.y + i * 16}" text-anchor="middle" fill="#1d2433" font-size="11">${esc(l)}</text>`));
    });
    $('#loopSvg').innerHTML = s;
  }
  $('#anaPick').addEventListener('change', () => { readAna(); fillAna(); $('#anaHintBox').innerHTML = ''; });
  ['#anaCustom', '#anaSense', '#anaThink', '#anaAct', '#anaFeed'].forEach((id) => $(id).addEventListener('input', () => { readAna(); drawLoop(); }));
  $('#anaHint').addEventListener('click', () => {
    const h = HINTS[ana.pick];
    $('#anaHintBox').innerHTML = h
      ? `<div class="hint"><b>힌트(다 맞는 답은 아니에요. 우리말로 바꿔 써요)</b><br>👀 ${esc(h[0])}<br>🧠 ${esc(h[1])}<br>🦾 ${esc(h[2])}<br>🔁 ${esc(h[3])}</div>`
      : '<div class="hint">직접 정한 에이전트는 힌트가 없어요. "이 에이전트가 없으면 사람이 무엇을 해야 할까?"를 생각해 보세요.</div>';
  });
  $('#anaSave').addEventListener('click', () => { readAna(); save('s1.anatomy', ana); toast('해부표를 저장했어요.'); });
  fillAna();

  // ───────── ④ 인간 에이전트 게임 ─────────
  const MISSIONS = [
    '🗑 격자판의 쓰레기(■)를 모두 주워 쓰레기통(▲)에 넣어라',
    '🔥 불(★)을 발견하면 가장 가까운 소화기(◆) 칸으로 가서 "불이야!"라고 외쳐라',
    '💊 할머니(●) 칸에 약(♥)을 전해 드려라. 단, 웅덩이(×)는 밟으면 안 된다',
    '🥬 텃밭(▦)의 채소 3개를 모두 거두어 창고(⌂)로 옮겨라',
    '🚸 학생(○)을 학교(⌂)까지 안전하게 데려가라. 차가 다니는 칸(=)은 피한다',
    '📦 택배(□)를 주소가 같은 집(⌂)에 하나씩 배달하라',
  ];
  const SURPRISES = [
    '🚧 길이 막혔다! 가려던 칸에 장애물이 생겼다',
    '❓ 처음 보는 물건(?)이 나타났다. 쓰레기일까, 아닐까?',
    '🔥🗑 불과 쓰레기가 동시에 보인다',
    '🙋 할머니가 원래 자리에 안 계신다',
    '🔊 시끄러워서 명령이 잘 안 들린다(눈 역할은 손짓만!)',
    '🔋 배터리가 얼마 안 남았다(5번만 움직일 수 있다)',
  ];
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  $('#drawMission').addEventListener('click', () => { $('#missionCard').textContent = pick(MISSIONS); });
  $('#drawSurprise').addEventListener('click', () => {
    $('#missionCard').innerHTML = `<span style="color:var(--warn)">⚡ ${esc(pick(SURPRISES))}</span><br><small class="muted">두뇌 역할: 규칙표에 이 상황이 있나요?</small>`;
    AW.beep(660, 150, 2);
  });
  const game = load('s1.game', { rules: [], records: [] });
  function renderGame() {
    $('#ruleList').innerHTML = game.rules.length
      ? '<ol>' + game.rules.map((r, i) => `<li>만약 <b>${esc(r.if)}</b> → <b>${esc(r.then)}</b> <button class="ghost small" data-del-rule="${i}">지우기</button></li>`).join('') + '</ol>'
      : '<p class="muted">아직 규칙이 없어요.</p>';
    $$('[data-del-rule]').forEach((b) => b.addEventListener('click', () => { game.rules.splice(b.dataset.delRule, 1); save('s1.game', game); renderGame(); }));
    $('#recBody').innerHTML = game.records.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.time)}</td><td>${esc(r.mistake)}</td><td>${esc(r.stuck)}</td><td>${esc(r.fix)}</td><td><button class="ghost small" data-del-rec="${i}">×</button></td></tr>`).join('');
    $$('[data-del-rec]').forEach((b) => b.addEventListener('click', () => { game.records.splice(b.dataset.delRec, 1); save('s1.game', game); renderGame(); }));
  }
  $('#ruleAdd').addEventListener('click', () => {
    const r = { if: $('#ruleIf').value.trim(), then: $('#ruleThen').value.trim() };
    if (!r.if || !r.then) return toast('"만약"과 "그러면"을 모두 써 주세요.');
    game.rules.push(r); save('s1.game', game); $('#ruleIf').value = ''; $('#ruleThen').value = ''; renderGame();
  });
  let tStart = 0, tAcc = 0, tTimer = null;
  const fmt = (ms) => { const s = Math.floor(ms / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  const tNow = () => tAcc + (tTimer ? Date.now() - tStart : 0);
  $('#tStart').addEventListener('click', () => { if (tTimer) return; tStart = Date.now(); tTimer = setInterval(() => ($('#timer').textContent = fmt(tNow())), 250); });
  $('#tStop').addEventListener('click', () => { if (!tTimer) return; tAcc = tNow(); clearInterval(tTimer); tTimer = null; $('#timer').textContent = fmt(tAcc); });
  $('#tReset').addEventListener('click', () => { clearInterval(tTimer); tTimer = null; tAcc = 0; $('#timer').textContent = '00:00'; });
  $('#recAdd').addEventListener('click', () => {
    game.records.push({ time: fmt(tNow()), mistake: $('#recMistake').value || '0', stuck: $('#recStuck').value.trim(), fix: $('#recFix').value.trim() });
    save('s1.game', game);
    $('#recMistake').value = ''; $('#recStuck').value = ''; $('#recFix').value = '';
    renderGame(); toast('라운드를 기록했어요.');
  });
  renderGame();

  // ───────── ⑤ 문제 보드 ─────────
  // 우리 지역 데이터 카드: 전국 시·군·구 값(region-all.js)에서 고른 지역을 보여 준다
  const RS = window.REGION || {};
  const ALL = window.REGION_ALL;
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b); };
  const nfmt = (v) => (v == null ? '-' : Number(v).toLocaleString('ko-KR'));
  const cmp = (a, b) => (a > b * 1.15 ? '높아요' : a < b * 0.85 ? '낮아요' : '비슷해요');
  const rgState = load('s1.region', { code: RS.defaultCode || '' });
  function cardHtml(c) {
    const has = c.ours != null && c.compare != null;
    const max = has ? Math.max(c.ours, c.compare) || 1 : 1;
    const bars = has
      ? [[c.labels[0], c.ours, 'var(--sc, var(--s1))'], [c.labels[1], c.compare, '#9aa3b5']].map((x) => '<div class="databar"><span>' + esc(x[0]) + '</span><div class="bar"><i style="width:' + Math.max(2, (x[1] / max) * 100) + '%;background:' + x[2] + '"></i></div><b>' + nfmt(x[1]) + esc(c.unit) + '</b></div>').join('')
      : '<p class="muted">이 지역은 이 통계가 따로 없어요.</p>';
    return '<div class="card dcard" style="margin:0"><div class="row"><span class="big-emoji">' + c.emoji + '</span><b>' + esc(c.title) + '</b></div>' + bars +
      '<p style="font-size:0.92rem">' + esc(c.note) + '</p><small>🙋 관련된 사람: ' + esc(c.people) + '</small><span class="src">' + esc(c.src) + '</span></div>';
  }
  function renderRegion() {
    if (!ALL) { $('#regionNote').textContent = '지역 데이터 파일(region-all.js)을 찾지 못했어요.'; return; }
    const r = ALL.regions.find((x) => x.code === rgState.code);
    $('#rgSido').value = r ? r.sido : (rgState.sido || '');
    fillSgg();
    $('#rgSgg').value = r ? r.code : '';
    if (!r) {
      $('#regionNote').textContent = '먼저 우리 지역(시·도 → 시·군·구)을 골라요. 그러면 우리 지역의 숫자가 카드에 나와요.';
      $('#dataCards').innerHTML = '';
      $('#regionSrc').textContent = '';
      return;
    }
    const sd = ALL.sido[r.sido] || {};
    const N = ALL.nation, Y = ALL.years;
    const name = r.name === sd.name ? sd.name : r.name;
    const farmV = r.farm != null ? r.farm : sd.farm;
    const farmFromSido = r.farm == null && sd.farm != null;
    const fire = sd.fire || {};
    const extra = (RS.notes && RS.notes[r.code]) || {};
    const plus = (id, s) => (extra[id] ? s + ' ' + extra[id] : s);
    const change = r.school != null && r.schoolPast ? Math.round(((r.school - r.schoolPast) / r.schoolPast) * 100) : null;
    const cards = [
      { id: 'aging', emoji: '👵', title: '65세 이상 인구 비율', unit: '%', labels: [name, '전국'], ours: r.aging, compare: N.aging,
        note: josa(name, '은', '는') + ' 10명 중 약 ' + Math.round((r.aging || 0) / 10) + '명이 65세 이상 어르신이에요. 전국보다 ' + cmp(r.aging, N.aging) + '.',
        people: '혼자 사시는 어르신, 멀리 사는 가족, 돌봄 선생님', src: Y.aging + '년 · 주민등록인구' },
      { id: 'alone', emoji: '🏠', title: '혼자 사는 어르신 가구 비율', unit: '%', labels: [name, '전국'], ours: r.alone, compare: N.alone,
        note: '가구 100곳 중 약 ' + Math.round(r.alone || 0) + '곳이 65세 이상 어르신 혼자 사는 집이에요.',
        people: '홀로 사시는 어르신, 이웃, 생활지원사', src: Y.alone + '년 · 인구총조사' },
      { id: 'farm', emoji: '🌾', title: '농가에 사는 사람 비율', unit: '%', labels: [farmFromSido ? sd.name + '(시·도)' : name, '전국'], ours: farmV, compare: N.farm,
        note: farmV == null ? '' : (farmV < 1 ? '농가에 사는 사람이 100명 중 1명도 안 돼요.' : '100명 중 약 ' + Math.round(farmV) + '명이 농가에 살아요.') + (farmFromSido ? ' (이 지역 값이 따로 없어 시·도 값을 보여 줘요)' : ''),
        people: '농사짓는 어르신, 농산물을 사 먹는 사람', src: Y.farm + '년 · 농림어업조사 ÷ 주민등록인구' },
      { id: 'school', emoji: '🏫', title: '초등학생 수 변화', unit: '명', labels: [Y.school + '년', Y.schoolPast + '년'], ours: r.school, compare: r.schoolPast,
        note: change == null ? '10년 전 값이 없어요(지역 이름이 바뀌었을 수 있어요).' : '10년 동안 초등학생이 ' + Math.abs(change) + '% ' + (change < 0 ? '줄었어요.' : change > 0 ? '늘었어요.' : '그대로예요.'),
        people: '먼 길을 통학하는 학생, 작은 학교, 새로 이사 온 가족', src: Y.schoolPast + '·' + Y.school + '년 · 교육기본통계' },
      { id: 'fire', emoji: '🔥', title: sd.name + ' 산불 피해 면적', unit: 'ha', labels: [Y.fire + '년', '10년 평균'], ours: fire.nowArea == null ? null : Math.round(fire.nowArea), compare: fire.avgArea == null ? null : Math.round(fire.avgArea),
        note: fire.nowCount != null ? sd.name + '에서 ' + Y.fire + '년에 산불이 ' + nfmt(fire.nowCount) + '건 났어요. (10년 평균 ' + nfmt(fire.avgCount) + '건) 산불은 시·도 단위로만 집계해요.' : '',
        people: '산 가까이 사는 주민, 소방관, 산림 감시원', src: Y.fire + '년 · 산림청 산불통계' },
    ].map((c) => ({ ...c, note: plus(c.id, c.note) }));
    $('#regionNote').textContent = (sd.name === name ? name : sd.name + ' ' + name) + ' 데이터 카드예요. 숫자 뒤에 어떤 사람들이 있는지 생각해 봐요.';
    $('#dataCards').innerHTML = cards.map(cardHtml).join('');
    $('#regionSrc').textContent = '출처: 국가통계포털(KOSIS) — ' + Object.values(ALL.sources).join(' · ') + ' · 지역 코드 ' + r.code + ' · ' + ALL.built + ' 받음';
  }
  function fillSgg() {
    const sc = $('#rgSido').value;
    const list = ALL.regions.filter((x) => x.sido === sc).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    $('#rgSgg').innerHTML = '<option value="">시·군·구 고르기</option>' + list.map((x) => '<option value="' + x.code + '">' + esc(x.name) + '</option>').join('');
    $('#rgSgg').disabled = !sc;
  }
  if (ALL) {
    $('#rgSido').innerHTML = '<option value="">시·도 고르기</option>' + Object.entries(ALL.sido).map(([c, s]) => '<option value="' + c + '">' + esc(s.name) + '</option>').join('');
    $('#rgSido').addEventListener('change', () => {
      rgState.sido = $('#rgSido').value;
      const only = ALL.regions.filter((x) => x.sido === rgState.sido);
      rgState.code = only.length === 1 ? only[0].code : '';
      save('s1.region', rgState);
      renderRegion();
    });
    $('#rgSgg').addEventListener('change', () => { rgState.code = $('#rgSgg').value; save('s1.region', rgState); renderRegion(); });
  }
  renderRegion();
  const board = load('s1.board', { notes: [], empathy: {} });
  const GROUP_COLOR = { '돌봄·건강': '#ffe3ec', '재난·안전': '#ffe8d6', '농사·일': '#e6f4d7', '학교·이동': '#dff1ff', 환경: '#e3f7f1', 기타: '#f0eaff' };
  function renderBoard() {
    const groups = {};
    board.notes.forEach((n) => (groups[n.g] = groups[n.g] || []).push(n));
    $('#noteBoard').innerHTML = Object.keys(groups).length
      ? Object.keys(groups).map((g) => `<h4 style="margin:8px 0 6px">${esc(g)} (${groups[g].length})</h4><div class="grid c4">${groups[g].map((n) => `
        <div class="note" style="background:${GROUP_COLOR[g] || '#fff'}">${esc(n.t)}
        <div class="tools"><button data-vote="${n.id}" data-d="1">👍</button><b>${n.v}</b><button data-vote="${n.id}" data-d="-1">−</button><span class="spacer" style="flex:1"></span><button data-del="${n.id}">×</button></div></div>`).join('')}</div>`).join('')
      : '<p class="muted">첫 포스트잇을 붙여 보세요.</p>';
    $$('[data-vote]').forEach((b) => b.addEventListener('click', () => {
      const n = board.notes.find((x) => x.id === b.dataset.vote);
      n.v = Math.max(0, n.v + Number(b.dataset.d)); save('s1.board', board); renderBoard();
    }));
    $$('[data-del]').forEach((b) => b.addEventListener('click', () => { board.notes = board.notes.filter((x) => x.id !== b.dataset.del); save('s1.board', board); renderBoard(); }));
    const top = board.notes.slice().sort((a, b) => b.v - a.v).slice(0, 3);
    $('#topNotes').innerHTML = top.length ? top.map((n) => `<li>${esc(n.t)} <span class="chip">${esc(n.g)}</span> <b>${n.v}표</b></li>`).join('') : '<li class="muted">아직 없어요</li>';
  }
  $('#noteAdd').addEventListener('click', () => {
    const t = $('#noteText').value.trim();
    if (!t) return;
    const pii = AW.piiCheck(t);
    if (pii.length) return toast(pii.join('·') + '처럼 보이는 내용은 빼 주세요.');
    board.notes.push({ id: AW.uid(), t, g: $('#noteGroup').value, v: 0 });
    save('s1.board', board); $('#noteText').value = ''; renderBoard();
  });
  $('#noteText').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#noteAdd').click(); });
  ['Who', 'When', 'Why', 'Now'].forEach((k) => ($('#em' + k).value = board.empathy[k] || ''));
  $('#emSave').addEventListener('click', () => {
    ['Who', 'When', 'Why', 'Now'].forEach((k) => (board.empathy[k] = $('#em' + k).value.trim()));
    save('s1.board', board); toast('공감 지도를 저장했어요.');
  });
  renderBoard();

  // ───────── ⑥ 팀 제안서 ─────────
  const FIELDS = [
    ['problem', '해결할 문제', '예) 혼자 계신 어르신이 쓰러져도 한참 뒤에야 알게 된다'],
    ['hmw', '어떻게 하면 ~할까? (우리 질문)', '위의 「질문 만들기」로 만들 수 있어요'],
    ['who', '도울 사람', '예) 혼자 사시는 어르신과 멀리 사는 가족'],
    ['sense', '👀 에이전트가 감지할 것', '예) 방 안의 움직임이 오랫동안 없는지'],
    ['think', '🧠 에이전트가 판단할 것', '예) 평소와 다르게 오래 안 움직이면 위험한 상황인지'],
    ['act', '🦾 에이전트가 할 행동', '예) 먼저 소리로 안부를 묻고, 대답이 없으면 가족에게 알린다'],
    ['worry', '⚠️ 걱정되는 점(안전·개인정보)', '예) 집 안을 카메라로 찍으면 사생활 침해 → 사진 대신 움직임만 감지'],
  ];
  const prop = load('s1.proposal', {});
  $('#propForm').innerHTML = FIELDS.map((f) => `<div class="field"><label for="p_${f[0]}">${esc(f[1])}</label><textarea id="p_${f[0]}" placeholder="${esc(f[2])}">${esc(prop[f[0]] || '')}</textarea></div>`).join('');
  function renderProp() {
    const t = AW.team();
    $('#propPreview').innerHTML = `<h2>📄 팀 프로젝트 제안서</h2><p><b>팀</b>: ${esc(t.name || '(팀 이름은 홈에서 정해요)')} ${t.members ? '· ' + esc(t.members) : ''}</p>` +
      FIELDS.map((f) => `<h3>${esc(f[1])}</h3><p>${esc(prop[f[0]] || '—').replace(/\n/g, '<br>')}</p>`).join('');
  }
  FIELDS.forEach((f) => $('#p_' + f[0]).addEventListener('input', (e) => { prop[f[0]] = e.target.value; renderProp(); }));
  $('#propSave').addEventListener('click', () => {
    const pii = AW.piiCheck(Object.values(prop).join(' '));
    if (pii.length) return toast(pii.join('·') + '처럼 보이는 내용은 빼 주세요.');
    save('s1.proposal', prop); toast('제안서를 저장했어요.');
  });
  $('#hmMake').addEventListener('click', () => {
    const who = $('#hmWho').value.trim(), when = $('#hmWhen').value.trim(), what = $('#hmWhat').value.trim();
    const tips = [];
    if (!who || !when || !what) tips.push('세 칸을 모두 채워 보세요.');
    if (/모든|모두|세상|사람들/.test(who)) tips.push('"누가"가 너무 넓어요. 도울 사람을 좁혀 보세요(예: 혼자 사시는 어르신).');
    if (what && what.length < 4) tips.push('"무엇을"을 조금 더 구체적으로 써 보세요.');
    if (/해결|없애/.test(what)) tips.push('AI가 문제를 "완전히 해결"하기는 어려워요. "빨리 알 수 있도록"처럼 바꿔 보면 어때요?');
    if (what && !/도록$/.test(what)) tips.push('"어떻게 되도록"은 "~할 수 있도록"으로 끝내 보세요(예: 빨리 도움을 받을 수 있도록).');
    // 받침에 따라 이/가 고르기
    const hasBatchim = (w) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0; };
    const whoJ = who ? who + (hasBatchim(who) ? '이' : '가') : '[누가]';
    const whenT = when ? (/때$/.test(when) ? when : when + ' 때') : '[어떤 상황일 때]';
    const q = `어떻게 하면 ${whoJ} ${whenT} ${what || '[어떻게 되도록]'} AI 에이전트가 도울 수 있을까?`;
    $('#hmCheck').innerHTML = `<div class="good">${esc(q)}</div>` + (tips.length ? `<div class="hint" style="margin-top:6px">${tips.map(esc).join('<br>')}</div>` : '<div class="hint" style="margin-top:6px">좋은 질문이에요! 제안서의 질문 칸에 넣었어요.</div>');
    if (!tips.length) { prop.hmw = q; $('#p_hmw').value = q; renderProp(); }
  });
  renderProp();
})();
