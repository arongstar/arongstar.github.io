/* 단원 설계서 한 장 요약 (A4) */
(function () {
  const { $, esc, clean, T, loadUnits, currentUnit, saveSettings } = window.CI;
  const D = window.CI_DATA;

  const li = (arr) => { const a = clean(arr); return a.length ? `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<span class="empty-c">—</span>'; };
  const val = (v) => (v && String(v).trim() ? esc(v) : '<span class="empty-c">—</span>');

  function render(u) {
    const gens = u.gens.filter((g) => g.text.trim());
    const qs = u.questions.filter((q) => q.text.trim());
    const qOf = (gid, t) => qs.filter((q) => q.genId === gid && q.type === t);
    const unitQs = qs.filter((q) => !q.genId || !gens.some((g) => g.id === q.genId));
    const L = u.lessons || { phases: {} };
    const g = u.grasps;
    $('#doc').innerHTML = `
      <h1>${val(u.title)}</h1>
      <div class="meta"><span><b>학년</b> ${val(u.grade)}</span><span><b>교과</b> ${val(u.subjects)}</span><span><b>차시</b> ${val(u.hours)}</span><span><b>시기</b> ${val(u.period)}</span>${u.theme ? `<span><b>초학문 주제</b> ${esc(u.theme)}</span>` : ''}${u.learner.length ? `<span><b>학습자 모습</b> ${u.learner.map(esc).join(', ')}</span>` : ''}</div>

      <div class="stage">1. 교육과정 살펴보기</div>
      <table>
        <tr><th>성취기준</th><td>${u.standards.length ? `<ul>${u.standards.map((s) => `<li><span class="code">${esc(s.code || '')}</span> ${esc(s.text)} ${s.verified === false ? '<span class="warn">[성취기준 확인 필요]</span>' : ''}</li>`).join('')}</ul>` : '<span class="empty-c">—</span>'}</td></tr>
        <tr><th>핵심 아이디어</th><td>${li(u.coreIdeas)}</td></tr>
      </table>
      <table><thead><tr><th>지식·이해</th><th>과정·기능</th><th>가치·태도</th></tr></thead><tbody><tr><td>${li(u.know)}</td><td>${li(u.doSkills)}</td><td>${li(u.values)}</td></tr></tbody></table>
      <table>
        <tr><th>${T('keyword')}</th><td>${u.keywords.length ? u.keywords.map(esc).join(' · ') : '<span class="empty-c">—</span>'}</td><th>개념적 렌즈</th><td>${val(u.lens)}${u.lensQuestion ? `<br><small>${esc(u.lensQuestion)}</small>` : ''}</td></tr>
        <tr><th>${T('unitQ')}</th><td colspan="3"><b>${val(u.unitQuestion)}</b></td></tr>
      </table>
      <table><thead><tr><th style="width:38%">${T('gen')}</th><th>사실 질문</th><th>개념 질문</th></tr></thead><tbody>
        ${gens.length ? gens.map((gg, i) => `<tr><td class="gen">${i + 1}. ${esc(gg.text)}</td><td>${li(qOf(gg.id, 'F').map((q) => q.text))}</td><td>${li(qOf(gg.id, 'C').map((q) => q.text))}</td></tr>`).join('') : '<tr><td colspan="3" class="empty-c">—</td></tr>'}
        <tr><td><span class="D">단원 전체 질문 (논쟁 질문 등)</span></td><td colspan="2">${unitQs.length ? `<ul>${unitQs.map((q) => `<li><span class="${q.type}">[${D.QTYPES[q.type].short}]</span> ${esc(q.text)}</li>`).join('')}</ul>` : '<span class="empty-c">—</span>'}</td></tr>
      </tbody></table>

      <div class="stage">2. 학습으로의 평가 설계</div>
      <table><thead><tr><th>알 것 (Know)</th><th>할 것 (Do)</th><th>이해할 것 (Understand)</th></tr></thead><tbody><tr><td>${li(u.kud.know)}</td><td>${li(u.kud.do)}</td><td>${li(u.kud.understand)}</td></tr></tbody></table>
      <table>
        <tr><th>전이 과제<br>(GRASPS)</th><td>
          <b>목표</b> ${val(g.goal)}<br><b>역할</b> ${val(g.role)} · <b>청중</b> ${val(g.audience)}<br><b>상황</b> ${val(g.situation)}<br><b>결과물</b> ${val(g.product)}<br><b>기준</b> ${val(g.standards)}</td></tr>
        ${g.rubric.filter((r) => r.name.trim()).length ? `<tr><th>루브릭</th><td><table style="margin:0"><thead><tr><th>기준</th>${g.levels.map((l) => `<th>${esc(l)}</th>`).join('')}</tr></thead><tbody>${g.rubric.filter((r) => r.name.trim()).map((r) => `<tr><td><b>${esc(r.name)}</b></td>${g.levels.map((_, i) => `<td>${esc(r.cells[i] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table></td></tr>` : ''}
      </table>

      <div class="stage">3. 수업 설계</div>
      <table><thead><tr><th>단계</th><th>차시</th><th>사고루틴</th><th>활동과 질문</th></tr></thead><tbody>
        ${D.PHASES.map((ph) => {
          const st = (L.phases || {})[ph.id] || {};
          const rs = (st.routines || []).map((id) => (D.ROUTINES.find((r) => r.id === id) || {}).name).filter(Boolean);
          const pq = (st.questions || []).map((id) => qs.find((q) => q.id === id)).filter(Boolean);
          return `<tr><td><b style="color:${ph.color}">${ph.name}</b></td><td style="text-align:center">${val(st.hours)}</td><td>${rs.length ? rs.map(esc).join(', ') : '<span class="empty-c">—</span>'}</td><td>${val(st.activities)}${pq.length ? `<br><small>${pq.map((q) => `<span class="${q.type}">[${D.QTYPES[q.type].short}]</span> ${esc(q.text)}`).join(' / ')}</small>` : ''}</td></tr>`;
        }).join('')}
      </tbody></table>
      <div class="foot">개념 탐구 공방(arongstar.kr/inquiry)으로 만든 단원 설계서 · 경기도교육청 「초등 깊이있는 수업 프레임워크」 흐름과 Erickson·Lanning의 개념기반 용어를 따랐어요. 사고루틴: Project Zero, Harvard Graduate School of Education (CC BY-NC-SA 4.0)</div>`;
    document.title = `${u.title || '단원'} · 단원 설계서`;
  }

  const units = loadUnits();
  const sel = $('#unit-sel');
  let u = currentUnit();
  if (!u && units.length) u = units[0];
  if (!u) { $('#doc').innerHTML = '<div class="empty">아직 단원이 없어요. <a href="unit.html?new=1">새 단원</a>을 만들거나 <a href="index.html#examples">예시 단원</a>을 불러와 주세요.</div>'; sel.classList.add('hidden'); return; }
  sel.innerHTML = units.map((x) => `<option value="${esc(x.id)}" ${x.id === u.id ? 'selected' : ''}>${esc(x.title || '(제목 없음)')}</option>`).join('');
  const show = (unit) => { render(unit); $('#edit-link').href = `unit.html?unit=${encodeURIComponent(unit.id)}`; $('#plan-link').href = `plan.html?unit=${encodeURIComponent(unit.id)}`;saveSettings({ currentId: unit.id }); history.replaceState(null, '', `?unit=${encodeURIComponent(unit.id)}`); };
  sel.addEventListener('change', () => show(units.find((x) => x.id === sel.value)));
  show(u);
})();
