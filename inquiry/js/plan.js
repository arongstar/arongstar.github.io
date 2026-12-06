/* 교수·학습 과정안(약안) — 단원 설계(차시 흐름)에서 한 차시 지도안을 만들어요.
   칸을 눌러 바로 고칠 수 있고, 고친 칸만 이 기기에 단원마다 따로 저장해요 (CI.typed 'sheets', 종류 'plan:단계:차시').
   고치지 않은 칸은 단원 설계를 고치면 저절로 따라 바뀌어요. */
(function () {
  const { $, esc, qs, T, loadUnits, currentUnit, saveSettings, toast, debounce } = window.CI;
  const D = window.CI_DATA;
  const TY = window.CI.typed;

  const PACK = { intro: ['보기-생각-궁금 활동지', 'KWL 활동지'], explore: ['프레이어 모형 활동지', '개념 분류 활동지'], generalize: ['일반화 문장 틀'], transfer: ['전이 과제 안내지 + 자기평가'], wrap: ['KWL 활동지(배운 것)', '성찰지'] };
  const GOAL = {
    intro: (k) => `${k ? k + '에 대해 ' : ''}이미 아는 것과 궁금한 것을 나누고, 단원 질문을 함께 세울 수 있다.`,
    explore: (k) => `여러 사례를 조사하고 비교하여 ${k ? k + '의 ' : '개념의 '}특징을 찾을 수 있다.`,
    generalize: () => '탐구한 사례를 바탕으로 개념 사이의 관계를 핵심 문장으로 나타낼 수 있다.',
    transfer: () => '단원에서 얻은 이해를 새로운 상황의 과제에 적용하여 해결할 수 있다.',
    wrap: () => '단원에서 배운 것을 돌아보고 생각이 어떻게 바뀌었는지 설명할 수 있다.',
  };
  const TIP = {
    intro: '※ 정답을 확인하기보다 학생의 생각과 궁금증을 꺼내는 데 집중해요.',
    explore: '※ 핵심 문장을 먼저 알려 주지 않고, 사례에서 학생이 공통점을 찾게 해요.',
    generalize: '※ 학생 문장을 「개념 2개 이상 · 현재형 · 관계」 기준으로 함께 다듬어요.',
    transfer: '※ 루브릭을 미리 함께 읽고, 자기평가로 마무리해요.',
    wrap: '※ 처음 생각(KWL, 사전 개념 지도)과 비교해 변화를 말하게 해요.',
  };

  const state = { unitId: '', phase: 'intro', n: 1, min: 40 };
  let units = [], unit = null, SAVED = {};
  const kindKey = () => `plan:${state.phase}:${state.n}`;

  /* 활동 글 나누기. 「(3차시) …」「(8~9차시) …」처럼 차시 표시가 있으면 이 차시 것만 골라요.
     차시 표시가 없으면 줄바꿈, 한 줄이면 쉼표로 나눠요 (「가마·소달구지」 같은 가운뎃점은 그대로). */
  function lines(t, no) {
    const s = String(t || '').trim();
    if (!s) return [];
    const re = /\((\d+)\s*(?:[~∼\-–]\s*(\d+)\s*)?차시\)/g;
    const marks = [...s.matchAll(re)];
    let part = s;
    if (marks.length) {
      const segs = marks.map((m, i) => ({ a: +m[1], b: +(m[2] || m[1]), text: s.slice(m.index + m[0].length, i + 1 < marks.length ? marks[i + 1].index : s.length).trim() }));
      const hit = segs.find((x) => no >= x.a && no <= x.b);
      part = hit ? hit.text : segs.map((x) => `(${x.a}${x.b !== x.a ? '~' + x.b : ''}차시) ${x.text}`).join('\n');
    }
    const a = part.split(/\n+/).map((x) => x.trim()).filter(Boolean);
    if (a.length > 1) return a;
    return splitOutside(part).map((x) => x.trim()).filter(Boolean);
  }
  /* 괄호 밖의 쉼표에서만 나눠요 */
  function splitOutside(s) {
    const out = []; let depth = 0, cur = '';
    for (const ch of s) {
      if ('(（[「'.includes(ch)) depth++;
      if (')）]」'.includes(ch)) depth = Math.max(0, depth - 1);
      if ((ch === ',' || ch === ';') && !depth) { out.push(cur); cur = ''; } else cur += ch;
    }
    out.push(cur);
    return out;
  }
  const bullet = (arr, mark = '◦') => arr.map((x) => (/^[◦•\-※■❓💭]/u.test(x) ? x : `${mark} ${x}`)).join('\n');

  function phaseHours(u) { return D.PHASES.map((ph) => ({ ph, h: Math.max(0, parseInt(((u.lessons.phases || {})[ph.id] || {}).hours, 10) || 0) })); }
  function lessonNo(u) {
    let n = 0;
    for (const { ph, h } of phaseHours(u)) { if (ph.id === state.phase) return n + state.n; n += h; }
    return state.n;
  }
  function totalHours(u) { return parseInt(u.hours, 10) || phaseHours(u).reduce((a, b) => a + b.h, 0) || ''; }

  /* 단원 설계로 채운 처음 글 */
  function defaults(u) {
    const ph = D.PHASES.find((p) => p.id === state.phase);
    const st = (u.lessons.phases || {})[state.phase] || {};
    const allQ = u.questions.filter((q) => q.text.trim());
    const pq = (st.questions || []).map((id) => allQ.find((q) => q.id === id)).filter(Boolean);
    const rs = (st.routines || []).map((id) => D.ROUTINES.find((r) => r.id === id)).filter(Boolean);
    const kw = u.keywords.slice(0, 2).join('·');
    const gens = u.gens.filter((g) => g.text.trim());
    const intro = state.min >= 80 ? 10 : 5, wrap = state.min >= 80 ? 10 : 5;
    const acts = lines(st.activities, lessonNo(u));
    const dev = [];
    (acts.length ? acts : ph.ideas.slice(0, 2)).forEach((a, i) => dev.push(`◦ 활동 ${i + 1}: ${a.replace(/^[◦•\-]\s*/, '')}`));
    rs.forEach((r) => dev.push(`💭 사고루틴 「${r.name}」: ${r.steps.map((s) => s.k).join(' → ')}`));
    pq.slice(0, 4).forEach((q) => dev.push(`❓ [${D.QTYPES[q.type].short}] ${q.text}`));
    const topic = (pq.find((q) => q.type === 'C') || pq[0] || {}).text || u.unitQuestion || '';
    const g = u.grasps;
    const rub = g.rubric.filter((r) => r.name.trim()).map((r) => r.name);
    const evalRow = state.phase === 'transfer'
      ? { what: rub.length ? rub.join(', ') : (g.product || '전이 과제 결과물'), how: '수행평가(결과물·발표), 자기평가', crit: g.levels.join(' / ') }
      : state.phase === 'generalize'
        ? { what: '개념 사이의 관계를 핵심 문장으로 나타내기', how: '활동지(일반화 문장 틀) · 관찰', crit: '개념 2개 이상의 관계를 현재형 문장으로 바르게 나타냄 / 관계가 흐림 / 사실만 적음' }
        : { what: state.phase === 'explore' ? `${kw || '개념'}의 특징 찾기` : state.phase === 'intro' ? '아는 것·궁금한 것 나누기' : '배운 것과 생각의 변화 돌아보기', how: '관찰 · 활동지 · 자기평가', crit: '잘함 / 보통 / 노력 필요' };
    return {
      date: '20  .   .   .', target: `${u.grade || '○학년'} ○반`, place: '○학년 ○반 교실', teacher: '',
      topic, goal: GOAL[state.phase](kw),
      gen: gens.map((x, i) => `${gens.length > 1 ? i + 1 + '. ' : ''}${x.text}`).join('\n'), unitQ: u.unitQuestion || '',
      'i-step': '동기 유발\n학습 문제 확인',
      'i-act': bullet([u.unitQuestion ? `단원 질문 함께 읽기: 「${u.unitQuestion}」` : '단원 질문 함께 읽기', state.phase === 'intro' ? '흥미로운 자료(사진·물건·영상) 보며 생각 나누기' : '지난 차시에 배운 것 떠올리기', '학습 문제 확인하기']),
      'i-time': `${intro}′`, 'i-mat': '■ 단원 질문 띠(칠판 단원 안내표)',
      'd-step': `${ph.name}\n(${ph.en})`, 'd-act': dev.join('\n'), 'd-time': `${state.min - intro - wrap}′`,
      'd-mat': [`■ ${(PACK[state.phase] || []).join(', ')}`, rs.length ? `■ 사고루틴 포스터(${rs.map((r) => r.name).join(', ')})` : '', TIP[state.phase]].filter(Boolean).join('\n'),
      'w-step': '정리\n차시 예고', 'w-act': bullet(['오늘 알게 된 것 한 문장으로 나누기', state.phase === 'generalize' ? '모둠 핵심 문장을 질문 벽·개념벽에 붙이기' : '새로 생긴 질문을 질문 벽에 붙이기', '다음 차시 안내하기']),
      'w-time': `${wrap}′`, 'w-mat': '■ 질문 벽\n※ 학생 이름 대신 번호·모둠 이름을 써요.',
      'e-what': evalRow.what, 'e-how': evalRow.how, 'e-crit': evalRow.crit,
    };
  }

  /* 칸: 고친 글이 있으면 그것, 없으면 처음 글 */
  const DEF = {};
  function cell(key, label, cls = '') {
    const own = Object.prototype.hasOwnProperty.call(SAVED, key);
    const v = own ? SAVED[key] : DEF[key] || '';
    return `<div class="pc ${cls}${own ? ' mine' : ''}" contenteditable="${plainOK ? 'plaintext-only' : 'true'}" data-k="${key}" role="textbox" aria-multiline="true" aria-label="${esc(label)}" spellcheck="false">${esc(v).replace(/\n/g, '<br>')}</div>`;
  }
  let plainOK = false;
  try { const t = document.createElement('div'); t.contentEditable = 'plaintext-only'; plainOK = t.contentEditable === 'plaintext-only'; } catch { plainOK = false; }

  function render() {
    const doc = $('#doc');
    if (!unit) { doc.innerHTML = '<div class="empty">아직 단원이 없어요. <a href="unit.html?new=1">새 단원</a>을 만들거나 <a href="index.html#examples">예시 단원</a>을 불러와 주세요.</div>'; return; }
    Object.assign(DEF, defaults(unit));
    SAVED = TY.get('sheets', unit.id, kindKey());
    const ph = D.PHASES.find((p) => p.id === state.phase);
    const std = unit.standards.length ? unit.standards.map((s) => `<div><b class="code">${esc(s.code || '')}</b> ${esc(s.text)}</div>`).join('') : '<span class="muted">—</span>';
    doc.innerHTML = `
      <h1>교수·학습 과정안 <small>(약안)</small></h1>
      <table class="info">
        <tr><th>단원</th><td colspan="3"><b>${esc(unit.title || '(제목 없는 단원)')}</b> <span class="muted">${esc([unit.subjects, unit.period].filter(Boolean).join(' · '))}</span></td><th>차시</th><td class="c"><b>${lessonNo(unit)}</b> / ${esc(String(totalHours(unit) || '○'))}<div class="tiny" style="color:${ph.color}">${ph.name} 단계 ${state.n}차시째</div></td></tr>
        <tr><th>일시</th><td>${cell('date', '일시')}</td><th>대상</th><td>${cell('target', '대상')}</td><th>장소</th><td>${cell('place', '장소')}</td></tr>
        <tr><th>학습 주제</th><td colspan="5">${cell('topic', '학습 주제', 'strong')}</td></tr>
        <tr><th>성취기준</th><td colspan="5" class="std">${std}</td></tr>
        <tr><th>학습 목표</th><td colspan="5">${cell('goal', '학습 목표', 'strong')}</td></tr>
        <tr><th>${esc(T('gen'))}</th><td colspan="3">${cell('gen', T('gen'))}</td><th>${esc(T('unitQ'))}</th><td>${cell('unitQ', T('unitQ'))}</td></tr>
        <tr><th>수업 모형</th><td colspan="3">개념기반 탐구학습 (도입 → 탐구 → 일반화 → 전이 → 정리) 중 <b style="color:${ph.color}">${ph.name}</b></td><th>지도 교사</th><td>${cell('teacher', '지도 교사')}</td></tr>
      </table>
      <table class="flow">
        <thead><tr><th style="width:15%">단계<br><small>(학습 과정)</small></th><th>교수·학습 활동</th><th style="width:8%">시간</th><th style="width:24%">자료(■) 및<br>유의점(※)</th></tr></thead>
        <tbody>
          <tr><td class="stg">도입<br>${cell('i-step', '도입 학습 과정', 'sm')}</td><td>${cell('i-act', '도입 활동')}</td><td class="c">${cell('i-time', '도입 시간')}</td><td>${cell('i-mat', '도입 자료와 유의점', 'sm')}</td></tr>
          <tr><td class="stg">전개<br>${cell('d-step', '전개 학습 과정', 'sm')}</td><td>${cell('d-act', '전개 활동', 'tall')}</td><td class="c">${cell('d-time', '전개 시간')}</td><td>${cell('d-mat', '전개 자료와 유의점', 'sm')}</td></tr>
          <tr><td class="stg">정리<br>${cell('w-step', '정리 학습 과정', 'sm')}</td><td>${cell('w-act', '정리 활동')}</td><td class="c">${cell('w-time', '정리 시간')}</td><td>${cell('w-mat', '정리 자료와 유의점', 'sm')}</td></tr>
        </tbody>
      </table>
      <table class="ev">
        <thead><tr><th style="width:15%"></th><th>평가 요소</th><th style="width:24%">평가 방법</th><th style="width:30%">평가 기준</th></tr></thead>
        <tbody><tr><th>평가 계획</th><td>${cell('e-what', '평가 요소')}</td><td>${cell('e-how', '평가 방법')}</td><td>${cell('e-crit', '평가 기준', 'sm')}</td></tr></tbody>
      </table>
      <div class="foot">개념 탐구 공방(arongstar.kr/inquiry)으로 만든 과정안 · 사고루틴: Project Zero, Harvard Graduate School of Education (CC BY-NC-SA 4.0)</div>`;
    document.title = `${unit.title || '단원'} ${lessonNo(unit)}차시 · 교수·학습 과정안`;
    const mine = Object.keys(SAVED).length;
    $('#plan-reset').disabled = !mine;
    $('#plan-state').textContent = mine ? `✏️ 고친 칸 ${mine}개 · 이 기기에 저장됨` : '단원 설계로 채웠어요. 칸을 눌러 고칠 수 있어요.';
  }

  const save = debounce(() => { TY.set('sheets', unit.id, kindKey(), SAVED); $('#plan-reset').disabled = !Object.keys(SAVED).length; $('#plan-state').textContent = `✏️ 고친 칸 ${Object.keys(SAVED).length}개 · 이 기기에 저장됨`; }, 400);
  function onInput(e) {
    const el = e.target.closest('.pc'); if (!el || !unit) return;
    const v = el.innerText.replace(/ /g, ' ').replace(/\n+$/, '');
    if (v === (DEF[el.dataset.k] || '')) delete SAVED[el.dataset.k]; else SAVED[el.dataset.k] = v;
    el.classList.toggle('mine', Object.prototype.hasOwnProperty.call(SAVED, el.dataset.k));
    save();
  }
  function onPaste(e) {
    if (plainOK) return;
    const el = e.target.closest('.pc'); if (!el) return;
    e.preventDefault();
    document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain'));
  }

  function controls() {
    const hours = phaseHours(unit).find((x) => x.ph.id === state.phase).h || 1;
    if (state.n > hours) state.n = hours;
    $('#phase-sel').innerHTML = D.PHASES.map((p) => { const h = phaseHours(unit).find((x) => x.ph.id === p.id).h; return `<option value="${p.id}" ${p.id === state.phase ? 'selected' : ''}>${p.name}${h ? ` (${h}차시)` : ''}</option>`; }).join('');
    $('#n-sel').innerHTML = Array.from({ length: hours }, (_, i) => `<option value="${i + 1}" ${i + 1 === state.n ? 'selected' : ''}>${state.phase ? D.PHASES.find((p) => p.id === state.phase).name : ''} ${i + 1}차시째</option>`).join('');
    $('#edit-link').href = `unit.html?unit=${encodeURIComponent(unit.id)}#lessons`;
    history.replaceState(null, '', `?unit=${encodeURIComponent(unit.id)}&phase=${state.phase}&n=${state.n}&min=${state.min}`);
    saveSettings({ currentId: unit.id });
  }
  function show() { if (unit) controls(); render(); }

  units = loadUnits();
  unit = currentUnit() || units[0] || null;
  if (D.PHASES.some((p) => p.id === qs('phase'))) state.phase = qs('phase');
  state.n = Math.max(1, parseInt(qs('n'), 10) || 1);
  state.min = qs('min') === '80' ? 80 : 40;
  if (!unit) { $('#ctrl').classList.add('hidden'); render(); return; }
  $('#unit-sel').innerHTML = units.map((x) => `<option value="${esc(x.id)}" ${x.id === unit.id ? 'selected' : ''}>${esc(x.title || '(제목 없음)')}</option>`).join('');
  $('#min-sel').value = String(state.min);
  $('#unit-sel').addEventListener('change', (e) => { unit = units.find((x) => x.id === e.target.value); state.n = 1; show(); });
  $('#phase-sel').addEventListener('change', (e) => { state.phase = e.target.value; state.n = 1; show(); });
  $('#n-sel').addEventListener('change', (e) => { state.n = +e.target.value; show(); });
  $('#min-sel').addEventListener('change', (e) => { state.min = +e.target.value; show(); });
  $('#plan-reset').addEventListener('click', () => {
    if (!confirm('이 차시에서 고친 칸을 모두 지우고, 단원 설계로 채운 처음 글로 되돌릴까요?')) return;
    TY.set('sheets', unit.id, kindKey(), {}); render(); toast('처음 글로 되돌렸어요.');
  });
  $('#doc').addEventListener('input', onInput);
  $('#doc').addEventListener('paste', onPaste);
  show();
})();
