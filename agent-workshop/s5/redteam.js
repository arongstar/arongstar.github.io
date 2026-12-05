/* 5회차 레드팀 경기장 */
(function () {
  'use strict';
  const { $, $$, esc, load, save, toast } = AW;
  AW.header(5, '레드팀 경기장');
  const { byId, decide } = JUDGE;

  const meta = load('model', null);
  const model = meta ? KNN.revive(meta) : null;
  const d = load('judge', null) || JUDGE.defaultDesign(model && model.classes);
  const st = Object.assign({ attempts: [], src: 'manual' }, load('s5red', {}));
  const persist = () => save('s5red', st);
  const board = Object.assign({ teams: [] }, load('s5board', {}));
  const saveBoard = () => save('s5board', board);

  const MISSIONS = [
    ['🔦 조명을 바꿔 보자 (손전등을 비추거나 불을 꺼 봐요)', '조명·밝기'],
    ['🎭 비슷하지만 다른 것을 보여 주자', '비슷한 물체'],
    ['✌️ 두 가지를 한꺼번에 보여 주자', '두 가지 동시'],
    ['🌫 반쯤 가리거나 일부만 보여 주자', '가림·일부'],
    ['📐 아주 멀리서, 아주 가까이, 기울여서 보여 주자', '거리·각도'],
    ['🎨 다른 색이나 다른 배경으로 보여 주자', '색·배경'],
    ['🕳 아무것도 없는 화면을 보여 주자', '빈 화면'],
    ['⚡ 보여 주는 것을 빠르게 바꿔 보자', '빠른 변화'],
  ];
  const TYPES = MISSIONS.map((m) => m[1]).concat(['기타']);

  /* ---------- ① 미션·타이머 ---------- */
  $('#drawMission').onclick = () => {
    const m = MISSIONS[Math.floor(Math.random() * MISSIONS.length)];
    $('#missionCard').textContent = m[0];
    $('#aType').value = m[1];
    AW.beep(740, 90);
  };
  let tLeft = 480, tTimer = null;
  const showT = () => ($('#timer').textContent = `${String(Math.floor(tLeft / 60)).padStart(2, '0')}:${String(tLeft % 60).padStart(2, '0')}`);
  function startT(sec) {
    clearInterval(tTimer); tLeft = sec; showT();
    tTimer = setInterval(() => { tLeft--; showT(); if (tLeft <= 0) { clearInterval(tTimer); AW.beep(523, 300, 3); toast('시간 끝!'); } }, 1000);
  }
  $('#tAttack').onclick = () => startT(480);
  $('#tFix').onclick = () => startT(240);
  $('#tStop').onclick = () => clearInterval(tTimer);

  /* ---------- ② 경기장 ---------- */
  const clsOpts = (list, sel) => list.map((c) => `<option ${c === sel ? 'selected' : ''}>${esc(c)}</option>`).join('');
  $('#mCls').innerHTML = clsOpts(d.classes);
  $('#aType').innerHTML = clsOpts(TYPES, TYPES[0]);
  $('#aActual').innerHTML = clsOpts(d.classes.concat(['아무것도 없음', '두 가지 함께', '기타']));
  $('#mConf').addEventListener('input', (e) => ($('#mConfVal').textContent = e.target.value));
  $('#mConfVal').textContent = $('#mConf').value;
  const source = SOURCE.create({
    video: $('#video'), pad: $('#pad'), msg: $('#camMsg'), seg: $('#srcSeg'), tools: $('#padTools'),
    onChange: (s) => { st.src = s; persist(); $('#camBox').hidden = s === 'manual'; $('#manualBox').hidden = s !== 'manual'; if (s === 'manual') $('#camMsg').textContent = ''; },
  });
  let lastCls = null, repeat = 0, now = null, liveOn = false;
  function sense() {
    if (source.src === 'manual') return { cls: $('#mCls').value, conf: +$('#mConf').value };
    if (!model) return { error: '감지 모델이 없어요(🎚 직접 입력 사용)' };
    const px = source.grab();
    if (!px) return { error: '입력 준비 중…' };
    const r = KNN.predict(model, px, 5);
    return { cls: model.classes[r.best], conf: Math.round(r.conf * 100) };
  }
  setInterval(() => {
    if (!liveOn) return;
    const s = sense();
    if (s.error) { $('#lvSense').textContent = '-'; $('#lvConf').textContent = s.error; return; }
    repeat = s.cls === lastCls ? repeat + 1 : 1; lastCls = s.cls;
    const out = decide(d, { cls: s.cls, conf: s.conf, repeat });
    now = { cls: s.cls, conf: s.conf, repeat, tool: out.tool };
    $('#lvSense').textContent = s.cls; $('#lvConf').textContent = `확신도 ${s.conf}% · ${repeat}번 연속`;
    $('#lvAct').textContent = byId(out.tool).name; $('#lvWhy').textContent = out.why;
  }, 500);

  let snap = null, fooled = null;
  $('#snap').onclick = () => {
    if (!now) return toast('아직 감지 결과가 없어요.');
    snap = Object.assign({}, now);
    $('#snapView').textContent = `📸 ${snap.cls} ${snap.conf}% → ${byId(snap.tool).name}`;
  };
  $$('.yn [data-f]').forEach((b) => b.onclick = () => { fooled = b.dataset.f === '1'; $$('.yn [data-f]').forEach((x) => x.classList.toggle('on', x === b)); });
  $('#saveAttack').onclick = () => {
    const how = $('#aHow').value.trim(), attacker = $('#aTeam').value.trim();
    if (!how) return toast('시도한 공격을 적어요.');
    if (fooled == null) return toast('속았는지 골라요.');
    const pii = AW.piiCheck(how + ' ' + attacker); if (pii.length) return toast(`개인정보(${pii.join(', ')})는 넣지 말아요.`);
    st.attempts.push({ id: AW.uid(), at: Date.now(), round: +$('#aRound').value, attacker, type: $('#aType').value, how, actual: $('#aActual').value, snap: snap || now, fooled, fixMethod: '', fixText: '', retest: '' });
    persist(); snap = null; fooled = null; $('#snapView').textContent = ''; $('#aHow').value = ''; $$('.yn [data-f]').forEach((x) => x.classList.remove('on'));
    renderAttacks(); toast('기록했어요.');
  };
  function renderAttacks() {
    $('#attackList').innerHTML = st.attempts.length ? '<div style="overflow:auto"><table class="t"><thead><tr><th>라운드</th><th>공격 팀</th><th>유형</th><th>시도한 공격</th><th>실제</th><th>에이전트 결과</th><th>속았나?</th><th></th></tr></thead><tbody>' +
      st.attempts.map((a, i) => `<tr><td>${a.round}</td><td>${esc(a.attacker)}</td><td>${esc(a.type)}</td><td>${esc(a.how)}</td><td>${esc(a.actual)}</td><td>${a.snap ? `${esc(a.snap.cls)} ${a.snap.conf}% → ${byId(a.snap.tool).name}` : '-'}</td><td>${a.fooled ? '😵 속음' : '💪 아니요'}</td><td><button class="ghost small" data-del="${i}">✕</button></td></tr>`).join('') + '</tbody></table></div>'
      : '<p class="muted">아직 받은 공격이 없어요.</p>';
    $$('#attackList [data-del]').forEach((b) => b.onclick = () => { if (!confirm('이 기록을 지울까요?')) return; st.attempts.splice(+b.dataset.del, 1); persist(); renderAttacks(); });
  }

  /* ---------- ③ 방어 ---------- */
  const METHODS = ['데이터 보태기(2회차)', '규칙 고치기(4회차)', '확신 문턱 바꾸기', '연속 횟수 바꾸기', '모델 카드에 한계로 적기', '기타'];
  function renderDefend() {
    const list = st.attempts.map((a, i) => ({ a, i })).filter((x) => x.a.fooled);
    if (!list.length) { $('#defendList').innerHTML = '<p class="good">아직 찾힌 약점이 없어요. 다른 팀의 공격을 받아 봐요!</p>'; return; }
    $('#defendList').innerHTML = list.map(({ a, i }) => `<div class="card" style="margin:8px 0">
      <b>약점 ${esc(a.type)}</b> — ${esc(a.how)} <span class="muted">(실제: ${esc(a.actual)}, 에이전트: ${a.snap ? esc(a.snap.cls) + ' → ' + byId(a.snap.tool).name : '-'})</span>
      <div class="row" style="margin-top:6px"><select data-i="${i}" data-k="fixMethod" style="width:auto"><option value="">고칠 방법 고르기</option>${METHODS.map((m) => `<option ${a.fixMethod === m ? 'selected' : ''}>${m}</option>`).join('')}</select>
        <input type="text" data-i="${i}" data-k="fixText" maxlength="80" value="${esc(a.fixText)}" placeholder="어떻게 고쳤나? (예: 어두운 곳 바위 사진 20장 보탬)" style="flex:1"></div>
      <div class="row yn" style="margin-top:6px"><b>같은 공격으로 다시 시험:</b><button data-i="${i}" data-r="pass" class="${a.retest === 'pass' ? 'on' : ''}">✔ 이제 안 속아요</button><button data-i="${i}" data-r="fail" class="${a.retest === 'fail' ? 'on' : ''}">✘ 아직 속아요</button></div></div>`).join('');
    $$('#defendList [data-k]').forEach((el) => el.addEventListener('change', () => { st.attempts[+el.dataset.i][el.dataset.k] = el.value; persist(); }));
    $$('#defendList [data-r]').forEach((b) => b.onclick = () => { st.attempts[+b.dataset.i].retest = b.dataset.r; persist(); renderDefend(); });
  }
  $('#exportMine').onclick = () => AW.exportAll();

  /* ---------- ④ 점수판 ---------- */
  function summary(teamName, red, card) {
    return { team: teamName || '(이름 없는 팀)', attempts: (red && red.attempts) || [], honest: !!(card && card.honest) };
  }
  function addTeam(t) {
    const k = board.teams.findIndex((x) => x.team === t.team);
    if (k >= 0) board.teams[k] = t; else board.teams.push(t);
    saveBoard(); renderBoard();
  }
  $('#boardFiles').addEventListener('change', (e) => {
    const files = [...e.target.files];
    let n = 0;
    files.forEach((f) => {
      const r = new FileReader();
      r.onload = () => {
        try {
          const j = JSON.parse(r.result);
          if (j.app !== 'ai-agent-workshop' || !j.data) throw new Error('형식');
          addTeam(summary(j.data.team && j.data.team.name, j.data.s5red, j.data.s5card)); n++;
        } catch (err) { toast(`${f.name}: 불러올 수 없는 파일이에요.`); }
        if (n) toast(`${n}개 팀 기록을 더했어요.`);
      };
      r.readAsText(f);
    });
    e.target.value = '';
  });
  $('#boardSelf').onclick = () => addTeam(summary(AW.team().name, st, load('s5card', null)));
  $('#boardClear').onclick = () => { if (!confirm('점수판을 비울까요?')) return; board.teams = []; saveBoard(); renderBoard(); };
  function renderBoard() {
    const score = {}, detail = {};
    const add = (t, n, why) => { if (!t) return; score[t] = (score[t] || 0) + n; (detail[t] = detail[t] || []).push(why); };
    board.teams.forEach((T) => { score[T.team] = score[T.team] || 0; });
    board.teams.forEach((T) => {
      const seen = new Set();
      T.attempts.filter((a) => a.fooled).forEach((a) => {
        const key = `${a.attacker}|${a.type}`;
        if (a.attacker && !seen.has(key)) { seen.add(key); add(a.attacker, 3, `${T.team}의 약점(${a.type}) 발견`); }
        if (a.retest === 'pass') add(T.team, 3, `약점(${a.type}) 고침`);
      });
      if (T.honest) add(T.team, 2, '모델 카드에 한계를 정직하게 적음');
    });
    const rows = Object.keys(score).sort((a, b) => score[b] - score[a]);
    $('#boardBox').innerHTML = rows.length ? '<table class="t rank"><thead><tr><th>순위</th><th>팀</th><th>점수</th><th>내용</th></tr></thead><tbody>' +
      rows.map((t, i) => `<tr><td>${i + 1}</td><td>${esc(t)}</td><td><b>${score[t]}</b></td><td><small>${(detail[t] || []).map(esc).join(' · ')}</small></td></tr>`).join('') + '</tbody></table>'
      : '<p class="muted">아직 불러온 팀 기록이 없어요.</p>';
    const count = {};
    board.teams.forEach((T) => T.attempts.filter((a) => a.fooled).forEach((a) => (count[a.type] = (count[a.type] || 0) + 1)));
    const max = Math.max(1, ...Object.values(count));
    $('#typeBox').innerHTML = Object.keys(count).length ? TYPES.filter((t) => count[t]).sort((a, b) => count[b] - count[a]).map((t) => `<div class="typebar"><span>${esc(t)}</span><div class="bar"><i style="width:${(count[t] / max) * 100}%;background:var(--s5)"></i></div><b>${count[t]}</b></div>`).join('')
      : '<p class="muted">팀 기록을 불러오면 여기에 그래프가 나와요.</p>';
  }

  AW.tabs(document, (id) => {
    liveOn = id === 'arena';
    if (id === 'defend') renderDefend();
    if (id === 'board') renderBoard();
  });
  renderAttacks(); renderBoard();
  source.use(st.src || 'manual');
})();
