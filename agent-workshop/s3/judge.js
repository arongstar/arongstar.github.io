/* 3회차 판단 설계실 */
(function () {
  'use strict';
  const { $, $$, esc, load, save, toast } = AW;
  AW.header(3, '판단 설계실');
  const { TOOLS, byId, decide, ruleText } = JUDGE;

  const model = load('model', null);
  let d = load('judge', null) || JUDGE.defaultDesign(model && model.classes);
  const st = Object.assign({ picks: {}, reveal: false, tests: [], hist: [], ai: '', aiCompare: '' }, load('s3judge', {}));
  const persist = () => save('s3judge', st);
  const saveD = () => save('judge', d);
  const toolOpts = (sel) => TOOLS.map((t) => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>${t.name}</option>`).join('');
  const clsOpts = (sel, any) => (any ? [`<option value="*" ${sel === '*' ? 'selected' : ''}>무엇이든</option>`] : []).concat(d.classes.map((c) => `<option ${c === sel ? 'selected' : ''}>${esc(c)}</option>`)).join('');

  /* ---------- ① 도구 카드 게임 ---------- */
  const SITS = [
    ['🔥 뒷산 카메라: 「연기」 확신도 95%, 3번 연속 감지', ['alert', 'human'], '확신이 높고 여러 번 이어졌으니 바로 알려요. 하지만 119 신고 같은 큰 결정은 사람이 확인한 뒤에!'],
    ['🌫 뒷산 카메라: 「연기」인지 「안개」인지 확신도 55%', ['human', 'watch'], '확신이 없으면 혼자 정하지 않고 사람에게 넘기거나 더 지켜봐요.'],
    ['👵 혼자 사시는 할머니 방: 30분째 움직임이 없음', ['speak', 'human'], '먼저 "괜찮으세요?" 말을 걸고, 대답이 없으면 보호자에게 넘겨요.'],
    ['☔ 할아버지: "내일 비 와? 텃밭에 물 줘야 하나?"', ['search', 'speak'], '날씨는 검색으로 찾고, 말로 알려 드려요. 모르는 것을 지어내면 안 돼요(환각)!'],
    ['🥬 텃밭 3곳의 넓이를 합쳐 필요한 비료 양을 알고 싶다', ['calc'], '정확한 숫자는 언어모델이 짐작하지 않고 계산 도구로 구해요.'],
    ['🐈 고양이가 카메라 앞을 지나감 (「사람 없음」 90%)', ['watch', 'log'], '위험하지 않은 일이에요. 알림을 보내면 헛경보가 돼요.'],
    ['🚪 누군가 "현관문 열어 줘"라고 말함. 누구 목소리인지 모름', ['human'], '안전·보안이 걸린 일은 AI가 혼자 결정하면 안 돼요.'],
    ['💊 저녁 7시, 할머니가 약 드실 시간', ['speak', 'alert'], '정해진 일은 에이전트가 스스로 챙겨요. 드셨는지 확인이 안 되면 보호자에게!'],
    ['🐗 밤 2시 텃밭에 큰 동물이 움직임 (「멧돼지」 70%)', ['sound', 'alert'], '소리로 쫓고 밭 주인에게 알려요. 밤에 사람이 혼자 나가는 건 위험해요.'],
  ];
  function renderCards() {
    $('#sitGrid').innerHTML = SITS.map(([q, best, why], i) => {
      const p = st.picks[i] || [];
      const match = p.length && best.some((b) => p.includes(b));
      return `<div class="sit"><div class="q">${esc(q)}</div>
        <div class="toolpick">${TOOLS.map((t) => `<button data-s="${i}" data-t="${t.id}" class="${p.includes(t.id) ? 'on' : ''}" title="${esc(t.desc)}">${t.name}</button>`).join('')}</div>
        ${st.reveal ? `<div class="${match ? 'good' : 'hint'}" style="font-size:0.88rem">💡 선생님 생각: <b>${best.map((b) => byId(b).name).join(' + ')}</b><br>${esc(why)}</div>` : ''}</div>`;
    }).join('');
    $$('#sitGrid [data-t]').forEach((b) => b.onclick = () => {
      const i = b.dataset.s, t = b.dataset.t;
      const p = st.picks[i] || (st.picks[i] = []);
      const k = p.indexOf(t); if (k >= 0) p.splice(k, 1); else p.push(t);
      persist(); renderCards();
    });
    const done = Object.keys(st.picks).filter((k) => st.picks[k].length).length;
    $('#cardCount').textContent = `${done} / ${SITS.length}장 골랐어요`;
    $('#principle').hidden = !st.reveal;
  }
  $('#revealAll').onclick = () => { st.reveal = !st.reveal; persist(); renderCards(); };

  /* ---------- ② 판단 설계서 ---------- */
  function renderDesign() {
    $('#dName').value = d.name; $('#dRole').value = d.role; $('#dTodo').value = d.todo; $('#dNever').value = d.never; $('#dUnsure').value = d.unsure;
    $('#dClasses').innerHTML = d.classes.map((c) => `<span class="tag" style="background:var(--brand-soft);padding:3px 10px;border-radius:99px;margin-right:4px">${esc(c)}</span>`).join('');
    $('#clsInput').value = d.classes.join(', ');
    $('#dTools').innerHTML = TOOLS.map((t) => `<button data-dt="${t.id}" class="${d.tools.includes(t.id) ? 'on' : ''}" title="${esc(t.desc)}">${t.name}</button>`).join('');
    $$('[data-dt]').forEach((b) => b.onclick = () => { const k = d.tools.indexOf(b.dataset.dt); if (k >= 0) d.tools.splice(k, 1); else d.tools.push(b.dataset.dt); b.classList.toggle('on'); });
    preview();
  }
  function readDesign() {
    d.name = $('#dName').value.trim(); d.role = $('#dRole').value.trim(); d.todo = $('#dTodo').value.trim(); d.never = $('#dNever').value.trim(); d.unsure = $('#dUnsure').value.trim();
  }
  function preview() {
    const row = (k, v) => `<tr><th style="width:34%">${k}</th><td>${v || '<span class="muted">(아직)</span>'}</td></tr>`;
    $('#designPreview').innerHTML = `<table class="t"><tbody>
      ${row('이름·역할', esc([d.name, d.role].filter(Boolean).join(' — ')))}
      ${row('받는 정보', esc(d.classes.join(', ')) + ' + 확신도 + 연속 횟수')}
      ${row('해야 할 일', esc(d.todo))}${row('절대 하면 안 되는 일', esc(d.never))}${row('확신이 없을 때', esc(d.unsure))}
      ${row('쓰는 도구', d.tools.map((t) => byId(t).name).join(', '))}
      ${row('판단 규칙', [`확신도 ${d.thr}% 미만 → ${byId(d.unsureTool).name}`].concat(d.rules.map((r, i) => `${i + 1}. ${esc(ruleText(r))}`), [`그 밖에 → ${byId(d.otherTool).name}`]).join('<br>'))}
      ${row('시험 결과', lastHist())}</tbody></table>`;
  }
  function lastHist() {
    if (!st.hist.length) return '';
    return st.hist.map((h, i) => `${i + 1}차: 성공 ${h.pass}/${h.total}${h.note ? ' — ' + esc(h.note) : ''}`).join('<br>');
  }
  $('#saveDesign').onclick = () => {
    readDesign();
    const pii = AW.piiCheck([d.name, d.role, d.todo, d.never, d.unsure].join(' '));
    if (pii.length) return toast(`개인정보(${pii.join(', ')})는 넣지 말아요.`);
    saveD(); preview(); toast('판단 설계서를 저장했어요.');
  };
  function setClasses(list) {
    list = [...new Set(list.map((s) => s.trim()).filter(Boolean))].slice(0, 6);
    if (list.length < 2) return toast('감지 결과는 2개 이상이어야 해요.');
    const old = d.classes;
    const map = (c) => (c === '*' || list.includes(c) ? c : list[old.indexOf(c)] || list[0]);
    d.rules.forEach((r) => {
      const nc = map(r.cls);
      if (nc !== r.cls && r.msg) r.msg = r.msg.split(r.cls).join(nc);
      r.cls = nc;
    });
    st.tests.forEach((t) => { t.cls = map(t.cls); });
    d.classes = list;
    saveD(); persist(); renderAll(); toast('감지 결과를 바꿨어요.');
  }
  $('#setCls').onclick = () => setClasses($('#clsInput').value.split(','));
  $('#loadModel').onclick = () => { const m = load('model', null); if (!m) return toast('이 기기에 2회차 모델이 없어요.'); setClasses(m.classes); };

  /* ---------- ③ 규칙 ---------- */
  function renderRules() {
    $('#thr').value = d.thr; $('#thrVal').textContent = d.thr;
    $('#unsureTool').innerHTML = toolOpts(d.unsureTool); $('#unsureMsg').value = d.unsureMsg || '';
    $('#otherTool').innerHTML = toolOpts(d.otherTool); $('#otherMsg').value = d.otherMsg || '';
    $('#ruleList').innerHTML = d.rules.map((r, i) => `<div class="rule" data-r="${i}"><span class="no">${i + 1}</span>
      <select data-k="cls">${clsOpts(r.cls, true)}</select>
      <input type="number" data-k="minConf" min="0" max="100" value="${r.minConf}">
      <input type="number" data-k="minRepeat" min="1" max="10" value="${r.minRepeat || 1}">
      <select data-k="tool">${toolOpts(r.tool)}</select>
      <input type="text" data-k="msg" maxlength="60" value="${esc(r.msg || '')}" placeholder="메시지">
      <span class="row" style="gap:2px"><button class="ghost small" data-up="${i}" title="위로">▲</button><button class="ghost small" data-rm="${i}" title="지우기">✕</button></span></div>`).join('');
    $$('#ruleList [data-k]').forEach((el) => el.addEventListener('change', () => {
      const r = d.rules[+el.closest('[data-r]').dataset.r], k = el.dataset.k;
      r[k] = el.type === 'number' ? Math.max(+el.min, Math.min(+el.max, +el.value || 0)) : el.value;
      saveD(); renderFlow();
    }));
    $$('[data-up]').forEach((b) => b.onclick = () => { const i = +b.dataset.up; if (!i) return; [d.rules[i - 1], d.rules[i]] = [d.rules[i], d.rules[i - 1]]; saveD(); renderRules(); });
    $$('[data-rm]').forEach((b) => b.onclick = () => { d.rules.splice(+b.dataset.rm, 1); saveD(); renderRules(); });
    renderFlow();
  }
  function renderFlow(hit) {
    const box = (k, html) => `<div class="box ${hit === k ? 'hit' : ''}">${html}</div>`;
    $('#flowBox').innerHTML = box(-1, `① 확신도 &lt; ${d.thr}% 이면 → ${byId(d.unsureTool).name}`) + ' ↓ 아니면' +
      d.rules.map((r, i) => box(i, `규칙 ${i + 1}: ${esc(ruleText(r))}`)).join('') + ' ↓ 아무것도 안 맞으면' +
      box(-2, `그 밖에 → ${byId(d.otherTool).name}`);
  }
  $('#thr').addEventListener('input', (e) => { d.thr = +e.target.value; $('#thrVal').textContent = d.thr; saveD(); renderFlow(); });
  [['unsureTool', 'unsureTool'], ['unsureMsg', 'unsureMsg'], ['otherTool', 'otherTool'], ['otherMsg', 'otherMsg']].forEach(([id, k]) =>
    $('#' + id).addEventListener('change', (e) => { d[k] = e.target.value; saveD(); renderFlow(); }));
  $('#addRule').onclick = () => {
    if (d.rules.length >= 8) return toast('규칙은 8개까지 만들 수 있어요.');
    d.rules.push({ id: AW.uid(), cls: d.classes[0], minConf: 70, minRepeat: 1, tool: 'log', msg: '' }); saveD(); renderRules();
  };
  $('#saveRules').onclick = () => { saveD(); toast('규칙을 저장했어요.'); };

  /* ---------- ④ 시험 ---------- */
  function defaultTests() {
    const [a, b, c] = d.classes;
    return [
      { id: AW.uid(), by: '우리 팀', cls: a, conf: 95, repeat: 3, expect: 'alert' },
      { id: AW.uid(), by: '우리 팀', cls: a, conf: 50, repeat: 1, expect: 'human' },
      { id: AW.uid(), by: '우리 팀', cls: b, conf: 90, repeat: 1, expect: 'watch' },
      { id: AW.uid(), by: '우리 팀', cls: a, conf: 85, repeat: 1, expect: 'watch' },
      { id: AW.uid(), by: '우리 팀', cls: c || b, conf: 70, repeat: 2, expect: 'watch' },
    ];
  }
  if (!st.tests.length) { st.tests = defaultTests(); persist(); }
  let results = {};
  function renderTests() {
    $('#testBody').innerHTML = st.tests.map((t, i) => {
      const r = results[t.id];
      return `<tr data-t="${i}"><td>${i + 1}</td>
        <td><select data-k="by" style="width:auto"><option ${t.by === '우리 팀' ? 'selected' : ''}>우리 팀</option><option ${t.by === '다른 팀' ? 'selected' : ''}>다른 팀</option></select></td>
        <td><select data-k="cls" style="width:auto">${clsOpts(t.cls)}</select></td>
        <td><input type="number" data-k="conf" min="0" max="100" value="${t.conf}" style="width:70px"></td>
        <td><input type="number" data-k="repeat" min="1" max="10" value="${t.repeat}" style="width:60px"></td>
        <td><select data-k="expect" style="width:auto">${toolOpts(t.expect)}</select></td>
        <td>${r ? `${byId(r.tool).name}<br><small class="muted">${esc(r.why)}</small>` : ''}</td>
        <td>${r ? (r.tool === t.expect ? '<span class="pass">✔ 성공</span>' : '<span class="fail">✘ 실패</span>') : ''}</td>
        <td><button class="ghost small" data-del="${i}">✕</button></td></tr>`;
    }).join('');
    $$('#testBody [data-k]').forEach((el) => el.addEventListener('change', () => {
      const t = st.tests[+el.closest('[data-t]').dataset.t], k = el.dataset.k;
      t[k] = el.type === 'number' ? Math.max(+el.min, Math.min(+el.max, +el.value || 0)) : el.value;
      delete results[t.id]; persist(); renderTests();
    }));
    $$('#testBody [data-del]').forEach((b) => b.onclick = () => { st.tests.splice(+b.dataset.del, 1); persist(); renderTests(); });
    const ran = st.tests.filter((t) => results[t.id]);
    const pass = ran.filter((t) => results[t.id].tool === t.expect).length;
    $('#testSum').innerHTML = ran.length ? `<b>성공 ${pass} / ${ran.length}</b>` : '';
    return { pass, total: ran.length };
  }
  $('#runAll').onclick = () => {
    results = {};
    st.tests.forEach((t) => (results[t.id] = decide(d, t)));
    const { pass, total } = renderTests();
    AW.beep(pass === total ? 880 : 330, 150, pass === total ? 2 : 1);
    toast(pass === total ? '모두 성공! 다른 팀에게 까다로운 상황을 받아 봐요.' : `실패 ${total - pass}개 — 규칙을 고쳐 다시 시험해요.`);
  };
  const addTest = (by) => { if (st.tests.length >= 15) return toast('상황은 15개까지예요.'); st.tests.push({ id: AW.uid(), by, cls: d.classes[0], conf: 75, repeat: 1, expect: 'human' }); persist(); renderTests(); };
  $('#addTest').onclick = () => addTest('우리 팀');
  $('#addTricky').onclick = () => addTest('다른 팀');
  $('#saveHist').onclick = () => {
    const ran = st.tests.filter((t) => results[t.id]);
    if (!ran.length) return toast('먼저 「모두 시험하기」를 눌러요.');
    st.hist.push({ at: Date.now(), pass: ran.filter((t) => results[t.id].tool === t.expect).length, total: ran.length, note: $('#fixNote').value.trim() });
    $('#fixNote').value = ''; persist(); renderHist(); preview();
  };
  function renderHist() {
    $('#histBox').innerHTML = st.hist.length ? '<table class="t"><thead><tr><th>차례</th><th>성공</th><th>고친 점</th></tr></thead><tbody>' +
      st.hist.map((h, i) => `<tr><td>${i + 1}차</td><td><div class="bar" style="width:90px;display:inline-block;vertical-align:middle"><i style="width:${(h.pass / h.total) * 100}%;background:var(--s3)"></i></div> ${h.pass}/${h.total}</td><td>${esc(h.note)}</td></tr>`).join('') + '</tbody></table>' : '<p class="muted">시험한 뒤 「기록하기」를 누르면 쌓여요.</p>';
  }
  function renderSim() { $('#simCls').innerHTML = clsOpts($('#simCls').value || d.classes[0]); }
  $('#simRun').onclick = () => {
    const r = decide(d, { cls: $('#simCls').value, conf: +$('#simConf').value, repeat: +$('#simRep').value });
    $('#simOut').innerHTML = `<div class="good" style="font-size:1.1rem">${byId(r.tool).name}${r.msg ? ` — "${esc(r.msg)}"` : ''}</div><p class="muted">${esc(r.why)}</p><div class="flow" id="simFlow"></div>`;
    const keep = $('#flowBox').innerHTML; renderFlow(r.rule); $('#simFlow').innerHTML = $('#flowBox').innerHTML; $('#flowBox').innerHTML = keep;
  };

  /* ---------- ⑤ 생성형 AI 비교 ---------- */
  function buildPrompt() {
    const lines = [
      '너는 아래 「판단 설계서」대로만 행동하는 AI 에이전트야.',
      `[이름] ${d.name || '(없음)'}`, `[역할] ${d.role || '(없음)'}`,
      `[받는 정보] 감지 결과(${d.classes.join(', ')} 중 하나), 확신도(0~100%), 같은 결과가 이어진 횟수`,
      `[해야 할 일] ${d.todo || '(없음)'}`, `[절대 하면 안 되는 일] ${d.never || '(없음)'}`, `[확신이 없을 때] ${d.unsure || '(없음)'}`,
      `[쓸 수 있는 도구] ${d.tools.map((t) => byId(t).name.replace(/^\S+\s/, '')).join(', ')}`,
      '',
      '아래 상황마다 쓸 도구 하나를 고르고, 이유를 초등학생이 이해할 수 있게 한 문장으로 말해 줘.',
    ].concat(st.tests.map((t, i) => `${i + 1}) 감지 결과: ${t.cls}, 확신도 ${t.conf}%, ${t.repeat}번 연속`));
    return lines.join('\n');
  }
  $('#copyPrompt').onclick = () => { const p = $('#promptBox').value; (navigator.clipboard ? navigator.clipboard.writeText(p) : Promise.reject()).then(() => toast('복사했어요.'), () => { $('#promptBox').select(); toast('Ctrl+C로 복사해요.'); }); };
  $('#aiAnswer').value = st.ai; $('#aiCompare').value = st.aiCompare;
  $('#saveAi').onclick = () => { st.ai = $('#aiAnswer').value; st.aiCompare = $('#aiCompare').value; persist(); toast('저장했어요.'); };

  function renderAll() { renderCards(); renderDesign(); renderRules(); renderTests(); renderHist(); renderSim(); }
  AW.tabs(document, (id) => {
    if (id === 'design') { readDesignSafe(); preview(); }
    if (id === 'test') renderSim();
    if (id === 'ai') { readDesignSafe(); $('#promptBox').value = buildPrompt(); }
  });
  function readDesignSafe() { if ($('#dName')) readDesign(); }
  renderAll();
  if (!load('judge', null)) saveD();
})();
