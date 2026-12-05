/* 4회차 에이전트 조립실 */
(function () {
  'use strict';
  const { $, $$, esc, load, save, toast } = AW;
  AW.header(4);
  const { TOOLS, byId, decide, ruleText } = JUDGE;

  let meta = load('model', null);
  let model = meta ? KNN.revive(meta) : null;
  let d = load('judge', null) || JUDGE.defaultDesign(model && model.classes);
  if (d.cooldown == null) d.cooldown = 10;
  const st = Object.assign({ marks: [], checked: false, fixes: [false, false, false], bugTests: null, bugNotes: [{}, {}, {}], spec: {}, tests: [], versions: [], src: 'manual' }, load('s4', {}));
  const persist = () => save('s4', st);
  const saveD = () => save('judge', d);
  const toolOpts = (sel) => TOOLS.map((t) => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>${t.name}</option>`).join('');
  const clsOpts = (sel, any) => (any ? [`<option value="*" ${sel === '*' ? 'selected' : ''}>무엇이든</option>`] : []).concat(d.classes.map((c) => `<option ${c === sel ? 'selected' : ''}>${esc(c)}</option>`)).join('');
  const toolWord = (id) => byId(id).name.replace(/^\S+\s/, '');

  /* ---------- ① 부품·설계도 ---------- */
  function renderParts() {
    const eye = $('#partEye');
    if (model) {
      eye.className = 'part ok';
      eye.innerHTML = `<h3>👀 눈과 귀(감지 모델)</h3><p><b>${esc(meta.name || '이름 없는 모델')}</b><br>${model.classes.map(esc).join(' · ')}<br><span class="muted">학습 그림 ${model.train.length}장</span></p>`;
    } else {
      eye.className = 'part no';
      eye.innerHTML = '<h3>👀 눈과 귀(감지 모델)</h3><p>이 기기에 2회차 모델이 없어요. <b>모델 파일 불러오기</b>를 하거나, ④에서 <b>🎚 직접 입력</b>으로 시험할 수 있어요.</p>';
    }
    const brain = $('#partBrain');
    brain.className = 'part ok';
    const mismatch = model && model.classes.join('|') !== d.classes.join('|');
    brain.innerHTML = `<h3>🧠 두뇌(판단 설계서)</h3><p><b>${esc(d.name || '이름 없는 에이전트')}</b><br>규칙 ${d.rules.length}개 · 확신 문턱 ${d.thr}%<br><span class="muted">${esc(d.role || '')}</span></p>` +
      (mismatch ? `<p class="bad" style="font-size:0.88rem">설계서의 감지 결과(${d.classes.map(esc).join(', ')})와 모델의 클래스가 달라요.</p><button class="small" id="syncCls">모델 클래스로 맞추기</button>` : '');
    const b = $('#syncCls');
    if (b) b.onclick = () => {
      const old = d.classes, list = model.classes.slice();
      d.rules.forEach((r) => { if (r.cls !== '*' && !list.includes(r.cls)) { const nc = list[old.indexOf(r.cls)] || list[0]; if (r.msg) r.msg = r.msg.split(r.cls).join(nc); r.cls = nc; } });
      st.tests.forEach((t) => { if (!list.includes(t.cls)) t.cls = list[old.indexOf(t.cls)] || list[0]; });
      d.classes = list; saveD(); persist(); renderAll(); toast('감지 결과를 모델에 맞췄어요.');
    };
    blueprint();
  }
  function wrap(text, n) {
    const out = []; let s = String(text);
    while (s.length > n) { out.push(s.slice(0, n)); s = s.slice(n); }
    if (s) out.push(s);
    return out;
  }
  function blueprint() {
    const box = (x, w, title, lines, color) => {
      let y = 84;
      const ts = lines.slice(0, 13).map((l) => { const t = `<text x="${x + 12}" y="${y}">${esc(l)}</text>`; y += 19; return t; }).join('');
      return `<rect x="${x}" y="30" width="${w}" height="300" rx="16" fill="#fff" stroke="${color}" stroke-width="3"/><text x="${x + 12}" y="58" style="font-size:16px;font-weight:800" fill="${color}">${title}</text>${ts}`;
    };
    const sense = d.classes.map((c) => '• ' + c).concat(['', '+ 확신도(0~100%)', '+ 같은 결과 연속 횟수']);
    const judge = [`확신도 < ${d.thr}% → ${toolWord(d.unsureTool)}`].concat(
      d.rules.flatMap((r, i) => wrap(`${i + 1}) ${r.cls === '*' ? '무엇이든' : r.cls} ${r.minConf}%↑ ${r.minRepeat || 1}번↑ → ${toolWord(r.tool)}`, 22)),
      [`그 밖에 → ${toolWord(d.otherTool)}`], d.never ? wrap('⛔ ' + d.never, 22) : []);
    const used = [...new Set([d.unsureTool, d.otherTool].concat(d.rules.map((r) => r.tool)))];
    const act = used.map((t) => byId(t).name).concat(['', `⏲ 같은 행동 ${d.cooldown}초 쉼`]);
    $('#blueprint').innerHTML = `<defs><marker id="ah" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#64748b"/></marker></defs>` +
      box(10, 230, '👀 감지(입력)', sense, '#1c9ad6') + box(320, 290, '🧠 판단(규칙)', judge, '#e8a10b') + box(690, 200, '🦾 행동(출력)', act, '#2f9e6e') +
      `<line x1="242" y1="180" x2="316" y2="180" stroke="#64748b" stroke-width="3" marker-end="url(#ah)"/><text x="279" y="168" text-anchor="middle" style="font-size:11px">감지 결과</text><text x="279" y="200" text-anchor="middle" style="font-size:11px">확신도</text>` +
      `<line x1="612" y1="180" x2="686" y2="180" stroke="#64748b" stroke-width="3" marker-end="url(#ah)"/><text x="649" y="168" text-anchor="middle" style="font-size:11px">고른 행동</text><text x="649" y="200" text-anchor="middle" style="font-size:11px">메시지</text>` +
      `<path d="M785,332 C785,352 125,352 125,334" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6 5" marker-end="url(#ah)"/><text x="450" y="352" text-anchor="middle" style="font-size:11px" fill="#64748b">🔁 행동한 뒤 다시 감지</text>`;
  }
  $('#importModel').addEventListener('change', (e) => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const m = JSON.parse(r.result);
        if (m.app !== 'ai-agent-workshop-model' || !Array.isArray(m.classes) || !Array.isArray(m.train)) throw new Error('감지 모델 파일이 아니에요');
        save('model', m); meta = m; model = KNN.revive(m); toast('모델을 불러왔어요!'); renderAll();
      } catch (err) { toast('불러올 수 없어요: ' + err.message); }
      e.target.value = '';
    };
    r.readAsText(f);
  });

  /* ---------- ② 버그 찾기 ---------- */
  const SPEC = '「연기」를 <b>80% 이상</b> 확신하며 <b>2번 이어서</b> 보면 이장님께 <b>알림</b>을 보낸다. 확신도가 <b>50% 미만</b>이면 <b>사람에게 넘긴다</b>. 알림을 보낸 뒤 <b>30초 동안</b>은 다시 보내지 않는다.';
  const CODE = [
    { t: '// AI가 명세를 보고 만든 코드', c: true },
    { t: '// 지난시간 = 마지막 알림을 보낸 뒤 지난 시간(초)', c: true },
    { t: 'function 판단(감지, 확신도, 연속, 지난시간) {' },
    { t: '  if (감지 == "연기" && 확신도 < 80 && 연속 >= 2) {', bug: 0, fixT: '  if (감지 == "연기" && 확신도 >= 80 && 연속 >= 2) {' },
    { t: '    if (지난시간 >= 0) {', bug: 2, fixT: '    if (지난시간 >= 30) {' },
    { t: '      return "알림 보내기";' },
    { t: '    }' },
    { t: '  }' },
    { t: '  return "계속 지켜보기";', bug: 1, fixT: '  if (확신도 < 50) return "사람에게 넘기기";\n  return "계속 지켜보기";' },
    { t: '}' },
  ];
  const BUGS = [
    { lines: [3], name: '확신도 비교 방향이 반대예요 (< 가 아니라 >=)' },
    { lines: [2, 8], name: '확신이 없을 때(50% 미만) 사람에게 넘기는 처리가 빠졌어요' },
    { lines: [4], name: '30초 쉬는 조건이 없어 알림이 끝없이 반복돼요' },
  ];
  function bugFn(c, conf, rep, since) {
    const f = st.fixes;
    if (f[1] && conf < 50) return '사람에게 넘기기';
    if (c === '연기' && (f[0] ? conf >= 80 : conf < 80) && rep >= 2) { if (f[2] ? since >= 30 : since >= 0) return '알림 보내기'; }
    return '계속 지켜보기';
  }
  function specFn(c, conf, rep, since) {
    if (conf < 50) return '사람에게 넘기기';
    if (c === '연기' && conf >= 80 && rep >= 2 && since >= 30) return '알림 보내기';
    return '계속 지켜보기';
  }
  if (!st.bugTests) st.bugTests = [{ c: '연기', conf: 90, rep: 2, since: 60 }, { c: '맑은 하늘', conf: 95, rep: 1, since: 60 }];
  function renderCode() {
    $('#specBox').innerHTML = '📄 <b>명세</b>: ' + SPEC;
    $('#bugCode').innerHTML = CODE.map((l, i) => {
      const fixed = l.bug != null && st.fixes[l.bug];
      const text = fixed ? l.fixT : l.t;
      return `<div class="ln ${st.marks.includes(i) ? 'mark' : ''} ${fixed ? 'fixed' : ''}" data-ln="${i}"><span class="n">${i + 1}</span><span class="${l.c ? 'cm' : ''}">${esc(text)}</span></div>`;
    }).join('');
    $$('#bugCode .ln').forEach((el) => el.onclick = () => {
      const i = +el.dataset.ln, k = st.marks.indexOf(i);
      if (k >= 0) st.marks.splice(k, 1); else st.marks.push(i);
      persist(); renderCode();
    });
  }
  function renderBugTests() {
    $('#bugTests').innerHTML = st.bugTests.map((t, i) => {
      const a = bugFn(t.c, t.conf, t.rep, t.since), s = specFn(t.c, t.conf, t.rep, t.since);
      return `<tr data-i="${i}"><td><select data-k="c" style="width:auto"><option ${t.c === '연기' ? 'selected' : ''}>연기</option><option ${t.c === '맑은 하늘' ? 'selected' : ''}>맑은 하늘</option></select></td>
        <td><input type="number" data-k="conf" min="0" max="100" value="${t.conf}" style="width:66px"></td>
        <td><input type="number" data-k="rep" min="1" max="10" value="${t.rep}" style="width:56px"></td>
        <td><input type="number" data-k="since" min="0" max="300" value="${t.since}" style="width:66px"></td>
        <td>${t.ran ? esc(a) : ''}</td><td>${t.ran ? esc(s) : ''}</td><td>${t.ran ? (a === s ? '<span class="pass">같음</span>' : '<span class="fail">다름! 🐞</span>') : ''}</td></tr>`;
    }).join('');
    $$('#bugTests [data-k]').forEach((el) => el.addEventListener('change', () => {
      const t = st.bugTests[+el.closest('tr').dataset.i];
      t[el.dataset.k] = el.type === 'number' ? Math.max(+el.min, Math.min(+el.max, +el.value || 0)) : el.value;
      t.ran = false; persist(); renderBugTests();
    }));
  }
  $('#addBugTest').onclick = () => { if (st.bugTests.length >= 10) return toast('테스트는 10개까지예요.'); st.bugTests.push({ c: '연기', conf: 70, rep: 1, since: 60 }); persist(); renderBugTests(); };
  $('#runBugTests').onclick = () => {
    st.bugTests.forEach((t) => (t.ran = true)); persist(); renderBugTests();
    const diff = st.bugTests.filter((t) => bugFn(t.c, t.conf, t.rep, t.since) !== specFn(t.c, t.conf, t.rep, t.since)).length;
    toast(diff ? `결과가 다른 테스트 ${diff}개! 어느 줄 때문일까?` : (st.fixes.every(Boolean) ? '모두 같아요! 버그를 다 고쳤어요.' : '모두 같아요. 다른 입력으로도 시험해 봐요.'));
  };
  $('#checkBugs').onclick = () => { st.checked = true; persist(); renderBugResult(); };
  function renderBugResult() {
    if (!st.checked) return;
    const found = BUGS.map((b) => b.lines.some((l) => st.marks.includes(l)));
    const allBugLines = BUGS.flatMap((b) => b.lines);
    const wrong = st.marks.filter((m) => !allBugLines.includes(m)).length;
    const n = found.filter(Boolean).length;
    $('#bugResult').innerHTML = `<b>찾은 버그 ${n} / 3</b>${wrong ? ` <span class="muted">(버그가 아닌 줄 ${wrong}개 표시)</span>` : ''}`;
    $('#fixBox').innerHTML = BUGS.map((b, i) => found[i]
      ? `<div class="${st.fixes[i] ? 'good' : 'hint'}" style="margin:4px 0">🐞 ${i + 1}. ${esc(b.name)} <button class="small" data-fix="${i}">${st.fixes[i] ? '되돌리기' : '🔧 고치기'}</button></div>`
      : `<div class="muted" style="margin:4px 0">🐞 ${i + 1}. 아직 못 찾은 버그 — 테스트를 더 해 봐요.</div>`).join('') +
      (st.fixes.every(Boolean) ? '<p class="good">🎉 모두 고쳤어요! <b>AI가 코드를 써 줘도, 무엇을 만들지 정하고(명세) 맞는지 확인하는(테스트) 일은 사람의 몫</b>이에요.</p>' : '');
    $$('[data-fix]').forEach((btn) => btn.onclick = () => { const i = +btn.dataset.fix; st.fixes[i] = !st.fixes[i]; st.bugTests.forEach((t) => (t.ran = false)); persist(); renderCode(); renderBugTests(); renderBugResult(); });
    renderBugNotes(found);
  }
  function renderBugNotes(found) {
    $('#bugNotes').innerHTML = '<table class="t"><thead><tr><th>찾은 버그(줄)</th><th>어떤 테스트로 찾았나?</th><th>고친 방법</th></tr></thead><tbody>' +
      BUGS.map((b, i) => `<tr><td>${found && found[i] ? (b.lines.filter((l) => st.marks.includes(l)).map((l) => l + 1).join(', ') + '번째 줄') : '-'}</td>
        <td><input type="text" data-bn="${i}" data-k="test" maxlength="60" value="${esc(st.bugNotes[i].test || '')}"></td>
        <td><input type="text" data-bn="${i}" data-k="how" maxlength="60" value="${esc(st.bugNotes[i].how || '')}"></td></tr>`).join('') + '</tbody></table>';
    $$('[data-bn]').forEach((el) => el.addEventListener('change', () => { st.bugNotes[+el.dataset.bn][el.dataset.k] = el.value; persist(); }));
  }
  ['What', 'When', 'How', 'Not'].forEach((k) => ($('#sp' + k).value = st.spec[k] || ''));
  $('#saveSpec').onclick = () => { ['What', 'When', 'How', 'Not'].forEach((k) => (st.spec[k] = $('#sp' + k).value.trim())); persist(); toast('명세서를 저장했어요.'); };

  /* ---------- ③ 규칙 조립 ---------- */
  function renderRules() {
    $('#thr').value = d.thr; $('#thrVal').textContent = d.thr;
    $('#cooldown').value = d.cooldown; $('#cdVal').textContent = d.cooldown;
    $('#unsureTool').innerHTML = toolOpts(d.unsureTool); $('#unsureMsg').value = d.unsureMsg || '';
    $('#otherTool').innerHTML = toolOpts(d.otherTool); $('#otherMsg').value = d.otherMsg || '';
    $('#ruleList').innerHTML = d.rules.map((r, i) => `<div class="rule" data-r="${i}"><b style="color:var(--s4)">${i + 1}</b>
      <select data-k="cls">${clsOpts(r.cls, true)}</select>
      <input type="number" data-k="minConf" min="0" max="100" value="${r.minConf}">
      <input type="number" data-k="minRepeat" min="1" max="10" value="${r.minRepeat || 1}">
      <select data-k="tool">${toolOpts(r.tool)}</select>
      <input type="text" data-k="msg" maxlength="60" value="${esc(r.msg || '')}" placeholder="메시지">
      <span class="row" style="gap:2px"><button class="ghost small" data-up="${i}" title="위로">▲</button><button class="ghost small" data-rm="${i}" title="지우기">✕</button></span></div>`).join('');
    $$('#ruleList [data-k]').forEach((el) => el.addEventListener('change', () => {
      const r = d.rules[+el.closest('[data-r]').dataset.r];
      r[el.dataset.k] = el.type === 'number' ? Math.max(+el.min, Math.min(+el.max, +el.value || 0)) : el.value;
      saveD(); refreshDerived();
    }));
    $$('[data-up]').forEach((b) => b.onclick = () => { const i = +b.dataset.up; if (!i) return; [d.rules[i - 1], d.rules[i]] = [d.rules[i], d.rules[i - 1]]; saveD(); renderRules(); refreshDerived(); });
    $$('[data-rm]').forEach((b) => b.onclick = () => { d.rules.splice(+b.dataset.rm, 1); saveD(); renderRules(); refreshDerived(); });
  }
  $('#thr').addEventListener('input', (e) => { d.thr = +e.target.value; $('#thrVal').textContent = d.thr; saveD(); refreshDerived(); });
  $('#cooldown').addEventListener('input', (e) => { d.cooldown = +e.target.value; $('#cdVal').textContent = d.cooldown; saveD(); refreshDerived(); });
  ['unsureTool', 'unsureMsg', 'otherTool', 'otherMsg'].forEach((k) => $('#' + k).addEventListener('change', (e) => { d[k] = e.target.value; saveD(); refreshDerived(); }));
  $('#addRule').onclick = () => {
    if (d.rules.length >= 8) return toast('규칙은 8개까지 만들 수 있어요.');
    d.rules.push({ id: AW.uid(), cls: d.classes[0], minConf: 70, minRepeat: 1, tool: 'log', msg: '' }); saveD(); renderRules(); refreshDerived();
  };
  function refreshDerived() { blueprint(); renderGenCode(); }

  /* ---------- ④ 실행 ---------- */
  const source = SOURCE.create({
    video: $('#video'), pad: $('#pad'), msg: $('#camMsg'), seg: $('#srcSeg'), tools: $('#padTools'),
    onChange: (s) => {
      st.src = s; persist();
      $('#camBox').hidden = s === 'manual'; $('#manualBox').hidden = s !== 'manual';
      if (s === 'manual') $('#camMsg').textContent = '';
    },
  });
  $('#mConf').addEventListener('input', (e) => ($('#mConfVal').textContent = e.target.value));
  $('#mConfVal').textContent = $('#mConf').value;
  let running = false, timer = null, lastCls = null, repeat = 0, lastLoggedTool = null;
  const lastDone = {};
  function sense() {
    if (source.src === 'manual') return { cls: $('#mCls').value, conf: +$('#mConf').value };
    if (!model) return { error: '감지 모델이 없어요. 🎚 직접 입력을 쓰거나 ①에서 모델을 불러와요.' };
    const px = source.grab();
    if (!px) return { error: '입력 화면이 아직 준비되지 않았어요.' };
    const r = KNN.predict(model, px, 5);
    return { cls: model.classes[r.best], conf: Math.round(r.conf * 100) };
  }
  function tick() {
    const s = sense();
    if (s.error) { $('#pSense').textContent = s.error; return; }
    repeat = s.cls === lastCls ? repeat + 1 : 1; lastCls = s.cls;
    const out = decide(d, { cls: s.cls, conf: s.conf, repeat });
    $('#pSense').innerHTML = `<b>${esc(s.cls)}</b><br>확신도 ${s.conf}% · ${repeat}번 연속`;
    $('#pJudge').innerHTML = `<small>${esc(out.why)}</small>`;
    act(out, s);
  }
  function act(out, s) {
    const now = Date.now();
    const quiet = out.tool === 'watch';
    const rest = !quiet && lastDone[out.tool] && now - lastDone[out.tool] < d.cooldown * 1000;
    $('#pAct').innerHTML = `<div class="actionbig">${byId(out.tool).name}</div>${out.msg ? `<small>"${esc(out.msg)}"</small>` : ''}${rest ? `<br><small class="muted">⏲ 쉬는 중 (${Math.ceil((d.cooldown * 1000 - (now - lastDone[out.tool])) / 1000)}초)</small>` : ''}`;
    if (rest) return;
    if (!quiet) {
      lastDone[out.tool] = now;
      const sound = $('#useSound').checked, voice = $('#useVoice').checked;
      if (out.tool === 'alert') { banner('alert', `🔔 알림: ${out.msg || '확인해 주세요!'}`); if (sound) AW.beep(988, 180, 3); }
      if (out.tool === 'sound' && sound) AW.beep(660, 120, 4);
      if (out.tool === 'speak' || (voice && out.msg && out.tool !== 'log')) { if (voice || out.tool === 'speak') AW.speak(out.msg || '안내합니다.'); }
      if (out.tool === 'human') banner('human', `🙋 사람 확인 필요: ${out.msg || '확인해 주세요.'}`, true);
      if (out.tool === 'search' || out.tool === 'calc') banner('human', `${byId(out.tool).name} 도구를 불렀어요 (흉내 내기)`);
      mbSend(out.tool);
    }
    if (!quiet || out.tool !== lastLoggedTool) {
      lastLoggedTool = out.tool;
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${new Date().toLocaleTimeString('ko-KR')}</td><td>${esc(s.cls)}</td><td>${s.conf}%</td><td>${repeat}</td><td>${byId(out.tool).name}</td><td><small>${esc(out.why)}</small></td>`;
      const body = $('#actLog'); body.prepend(tr); while (body.children.length > 60) body.lastChild.remove();
    }
  }
  function banner(kind, text, needOk) {
    $('#banner').innerHTML = `<div class="banner ${kind}">${esc(text)} ${needOk ? '<button class="small" id="okBtn">확인했어요</button>' : ''}</div>`;
    const ok = $('#okBtn'); if (ok) ok.onclick = () => ($('#banner').innerHTML = '');
    if (!needOk) setTimeout(() => { const b = $('#banner .banner.' + kind); if (b) b.remove(); }, 4000);
  }
  function setRunning(on) {
    running = on;
    clearInterval(timer);
    $('#runBtn').textContent = on ? '⏸ 에이전트 끄기' : '▶ 에이전트 켜기';
    if (on) { lastCls = null; repeat = 0; timer = setInterval(tick, 500); tick(); }
    else { $('#pSense').textContent = '꺼짐'; }
  }
  $('#runBtn').onclick = () => setRunning(!running);
  $('#clearLog').onclick = () => ($('#actLog').innerHTML = '');
  function renderManual() { $('#mCls').innerHTML = clsOpts($('#mCls').value || d.classes[0]); }

  // 마이크로비트(Web Serial)
  let port = null, writer = null;
  $('#mbBtn').onclick = async () => {
    if (writer) { try { writer.releaseLock(); await port.close(); } catch (e) { /* 무시 */ } writer = null; port = null; $('#mbState').textContent = ''; $('#mbBtn').textContent = '🔌 마이크로비트 연결'; return; }
    if (!('serial' in navigator)) return toast('이 브라우저는 마이크로비트 연결을 지원하지 않아요. 크롬·엣지를 써요.');
    try {
      port = await navigator.serial.requestPort({ filters: [{ usbVendorId: 0x0d28 }] });
      await port.open({ baudRate: 115200 });
      writer = port.writable.getWriter();
      $('#mbState').textContent = '연결됨 ✅'; $('#mbBtn').textContent = '연결 끊기';
      mbSend('hello');
    } catch (e) { toast('연결하지 못했어요: ' + (e.message || e.name)); port = null; writer = null; }
  };
  function mbSend(t) { if (writer) writer.write(new TextEncoder().encode(t + '\n')).catch(() => { $('#mbState').textContent = '연결이 끊겼어요'; writer = null; }); }

  /* ---------- ⑤ 코드 보기 ---------- */
  const fnName = (id) => toolWord(id).replace(/\s+/g, '_');
  function cond(r) {
    const p = [];
    if (r.cls !== '*') p.push(`감지 == "${r.cls}"`);
    p.push(`확신도 >= ${r.minConf}`);
    if ((r.minRepeat || 1) > 1) p.push(`연속 >= ${r.minRepeat}`);
    return p.join(' && ');
  }
  function renderGenCode() {
    const L = [`// ${d.name || '우리 팀 에이전트'} — 0.5초마다 감지 → 판단 → 행동`, 'function 판단(감지, 확신도, 연속) {',
      `  if (확신도 < ${d.thr}) {   // 확신이 없을 때`, `    return ${fnName(d.unsureTool)}(${d.unsureMsg ? JSON.stringify(d.unsureMsg) : ''});`, '  }'];
    for (let i = 0; i < d.rules.length;) {
      const r = d.rules[i];
      let j = i + 1;
      while (j < d.rules.length && d.rules[j].tool === r.tool && (d.rules[j].msg || '') === (r.msg || '')) j++;
      const group = d.rules.slice(i, j);
      const c = group.length > 1 ? group.map((g) => `(${cond(g)})`).join(' || ') : cond(r);
      L.push(`  if (${c}) {   // 규칙 ${group.length > 1 ? `${i + 1}~${j}번 (또는)` : `${i + 1}번`}`, `    return ${fnName(r.tool)}(${r.msg ? JSON.stringify(r.msg) : ''});`, '  }');
      i = j;
    }
    L.push(`  return ${fnName(d.otherTool)}(${d.otherMsg ? JSON.stringify(d.otherMsg) : ''});   // 그 밖의 경우`, '}', '',
      `// 같은 행동은 ${d.cooldown}초 동안 다시 하지 않아요(쉬는 시간).`);
    $('#genCode').textContent = L.join('\n');
  }
  const MB = `// 조립실이 보낸 행동 이름을 한 줄씩 받아 LED·소리로 행동해요
serial.setBaudRate(BaudRate.BaudRate115200)
basic.showIcon(IconNames.Happy)
serial.onDataReceived(serial.delimiters(Delimiters.NewLine), function () {
    let cmd = serial.readUntil(serial.delimiters(Delimiters.NewLine)).trim()
    if (cmd == "alert") {
        basic.showString("!")
        music.playTone(988, music.beat(BeatFraction.Whole))
    } else if (cmd == "sound") {
        music.playTone(659, music.beat(BeatFraction.Half))
        music.playTone(659, music.beat(BeatFraction.Half))
    } else if (cmd == "human") {
        basic.showString("?")
    } else if (cmd == "speak") {
        basic.showIcon(IconNames.Happy)
    } else if (cmd == "log") {
        basic.showIcon(IconNames.SmallDiamond)
    } else {
        basic.clearScreen()
    }
})`;
  $('#mbCode').textContent = MB;
  $('#copyMb').onclick = () => { (navigator.clipboard ? navigator.clipboard.writeText(MB) : Promise.reject()).then(() => toast('복사했어요.'), () => toast('직접 골라 복사해요.')); };

  /* ---------- ⑥ 테스트 기록 ---------- */
  function defaultTests() {
    const [a, b] = d.classes;
    const r0 = d.rules[0] || { cls: a, minConf: 80, minRepeat: 1, tool: 'alert' };
    const rc = r0.cls === '*' ? a : r0.cls;
    const row = (kind, sit, cls, conf, repeat, expect) => ({ id: AW.uid(), kind, sit, cls, conf, repeat, expect, fix: '' });
    return [
      row('정상', `분명한 「${rc}」가 계속 보임`, rc, 95, 3, r0.tool),
      row('정상', `분명한 「${b}」가 보임`, b, 92, 1, 'watch'),
      row('정상', `「${rc}」가 한 번 스쳐 지나감`, rc, 90, 1, (r0.minRepeat || 1) > 1 ? 'watch' : r0.tool),
      row('경계', '확신도가 문턱 바로 아래', rc, Math.max(0, d.thr - 1), 3, d.unsureTool),
      row('경계', `확신도가 규칙 기준(${r0.minConf}%) 바로 아래`, rc, Math.max(0, r0.minConf - 1), 3, 'watch'),
      row('경계', `확신도가 규칙 기준(${r0.minConf}%)과 같음`, rc, r0.minConf, 3, r0.tool),
      row('예외', '아무것도 안 보임(빈 화면)', b, 35, 5, 'human'),
      row('예외', '두 가지가 함께 보임', rc, 52, 1, 'human'),
      row('예외', '카메라가 가려져 어두움', b, 45, 4, 'human'),
    ];
  }
  if (!st.tests.length) { st.tests = defaultTests(); persist(); }
  const results = {};
  function renderTests() {
    $('#testBody').innerHTML = st.tests.map((t, i) => {
      const r = results[t.id];
      return `<tr data-i="${i}"><td><select data-k="kind" style="width:auto">${['정상', '경계', '예외'].map((k) => `<option ${k === t.kind ? 'selected' : ''}>${k}</option>`).join('')}</select></td>
        <td><input type="text" data-k="sit" maxlength="40" value="${esc(t.sit)}" style="min-width:160px"></td>
        <td><select data-k="cls" style="width:auto">${clsOpts(t.cls)}</select></td>
        <td><input type="number" data-k="conf" min="0" max="100" value="${t.conf}" style="width:64px"></td>
        <td><input type="number" data-k="repeat" min="1" max="10" value="${t.repeat}" style="width:56px"></td>
        <td><select data-k="expect" style="width:auto">${toolOpts(t.expect)}</select></td>
        <td>${r ? byId(r.tool).name : ''}</td>
        <td>${r ? (r.tool === t.expect ? '<span class="pass">✔</span>' : '<span class="fail">✘</span>') : ''}</td>
        <td><input type="text" data-k="fix" maxlength="50" value="${esc(t.fix || '')}" style="min-width:120px"></td>
        <td><button class="ghost small" data-del="${i}">✕</button></td></tr>`;
    }).join('');
    $$('#testBody [data-k]').forEach((el) => el.addEventListener('change', () => {
      const t = st.tests[+el.closest('tr').dataset.i];
      t[el.dataset.k] = el.type === 'number' ? Math.max(+el.min, Math.min(+el.max, +el.value || 0)) : el.value;
      delete results[t.id]; persist(); if (el.dataset.k !== 'fix' && el.dataset.k !== 'sit') renderTests();
    }));
    $$('#testBody [data-del]').forEach((b) => b.onclick = () => { st.tests.splice(+b.dataset.del, 1); persist(); renderTests(); });
    const ran = st.tests.filter((t) => results[t.id]);
    const pass = ran.filter((t) => results[t.id].tool === t.expect).length;
    const byKind = ['정상', '경계', '예외'].map((k) => { const x = ran.filter((t) => t.kind === k); return `${k} ${x.filter((t) => results[t.id].tool === t.expect).length}/${x.length}`; }).join(' · ');
    $('#testSum').innerHTML = ran.length ? `<b>통과 ${pass} / ${ran.length}</b> <span class="muted">(${byKind})</span>` : '';
    return { pass, total: ran.length };
  }
  $('#runTests').onclick = () => {
    st.tests.forEach((t) => (results[t.id] = decide(d, t)));
    st.tests.forEach((t) => { t.last = results[t.id].tool; t.pass = results[t.id].tool === t.expect; });
    persist();
    const { pass, total } = renderTests();
    AW.beep(pass === total ? 880 : 330, 150, pass === total ? 2 : 1);
  };
  $('#addTest').onclick = () => { if (st.tests.length >= 20) return toast('테스트는 20개까지예요.'); st.tests.push({ id: AW.uid(), kind: '정상', sit: '', cls: d.classes[0], conf: 80, repeat: 1, expect: 'watch', fix: '' }); persist(); renderTests(); };
  $('#saveVer').onclick = () => {
    st.tests.forEach((t) => (results[t.id] = decide(d, t)));
    const pass = st.tests.filter((t) => results[t.id].tool === t.expect).length;
    st.versions.push({ v: st.versions.length + 1, at: Date.now(), note: $('#verNote').value.trim(), pass, total: st.tests.length, design: JSON.parse(JSON.stringify(d)) });
    $('#verNote').value = ''; persist(); renderTests(); renderVersions(); toast(`프로토타입 v${st.versions.length}을 저장했어요.`);
  };
  function renderVersions() {
    $('#verBox').innerHTML = st.versions.length ? '<table class="t"><thead><tr><th>버전</th><th>저장한 때</th><th>테스트 통과</th><th>바뀐 점</th><th></th></tr></thead><tbody>' +
      st.versions.map((v, i) => `<tr><td><b>v${v.v}</b></td><td>${new Date(v.at).toLocaleString('ko-KR')}</td><td><div class="bar" style="width:80px;display:inline-block;vertical-align:middle"><i style="width:${v.total ? (v.pass / v.total) * 100 : 0}%;background:var(--s4)"></i></div> ${v.pass}/${v.total}</td><td>${esc(v.note)}</td><td><button class="ghost small" data-load="${i}">이 버전 규칙 불러오기</button></td></tr>`).join('') + '</tbody></table>'
      : '<p class="muted">아직 저장한 버전이 없어요. 테스트한 뒤 v1을 저장하고, 고친 뒤 v2를 저장해요.</p>';
    $$('[data-load]').forEach((b) => b.onclick = () => {
      if (!confirm('지금 규칙을 이 버전의 규칙으로 바꿀까요?')) return;
      d = JSON.parse(JSON.stringify(st.versions[+b.dataset.load].design)); saveD(); renderAll(); toast('불러왔어요.');
    });
  }

  function renderAll() { renderParts(); renderCode(); renderBugTests(); renderBugNotes(); renderBugResult(); renderRules(); renderGenCode(); renderManual(); renderTests(); renderVersions(); }
  AW.tabs(document, (id) => {
    if (id !== 'run' && running) setRunning(false);
    if (id === 'run') renderManual();
    if (id === 'parts') renderParts();
  });
  renderAll();
  source.use(st.src || 'manual');
})();
