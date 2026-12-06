/* 처음 화면: 내 단원 목록, 가져오기/내보내기, 예시 단원 불러오기 */
(function () {
  const { $, $$, esc, loadUnits, deleteUnit, exportUnits, importUnitsFromText, toast, putUnit, T } = window.CI;

  function fmt(ts) { try { return new Date(ts).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }); } catch { return ''; } }
  function renderUnits() {
    const list = loadUnits();
    const host = $('#unit-list');
    if (!list.length) { host.innerHTML = '<div class="empty">아직 만든 단원이 없어요. 「새 단원」을 누르거나 아래 예시 단원을 불러와 보세요.</div>'; return; }
    host.innerHTML = list.map((u) => `<div class="unit-row">
      <div class="grow"><div class="title">${esc(u.title || '(제목 없는 단원)')}</div>
        <div class="meta">${esc([u.grade, u.subjects, u.hours ? u.hours + '차시' : ''].filter(Boolean).join(' · '))} · ${T('gen')} ${u.gens.filter((g) => g.text.trim()).length}개 · 질문 ${u.questions.length}개 · ${fmt(u.updatedAt)} 고침</div></div>
      <a class="btn sm primary" href="unit.html?unit=${encodeURIComponent(u.id)}">이어서 설계</a>
      <a class="btn sm" href="summary.html?unit=${encodeURIComponent(u.id)}">한 장 요약</a>
      <a class="btn sm" href="print.html?unit=${encodeURIComponent(u.id)}">게시물</a>
      <button class="btn sm ghost" type="button" data-exp="${esc(u.id)}">내보내기</button>
      <button class="btn sm danger" type="button" data-del="${esc(u.id)}">지우기</button>
    </div>`).join('');
    $$('[data-exp]', host).forEach((b) => b.addEventListener('click', () => { const u = list.find((x) => x.id === b.dataset.exp); exportUnits([u], u.title || '단원'); }));
    $$('[data-del]', host).forEach((b) => b.addEventListener('click', () => {
      const u = list.find((x) => x.id === b.dataset.del);
      if (!confirm(`「${u.title || '제목 없는 단원'}」을(를) 지울까요?\n이 단원으로 직접 입력한 게시물·활동지 글도 함께 지워져요.\n지운 단원은 되살릴 수 없어요. 필요하면 먼저 「내보내기」로 파일을 남겨 두세요.`)) return;
      deleteUnit(u.id); renderUnits(); toast('단원을 지웠어요.');
    }));
  }
  function renderExamples() {
    const host = $('#example-list');
    const ex = (window.CI_EXAMPLES && window.CI_EXAMPLES.list()) || [];
    if (!ex.length) { host.innerHTML = '<div class="empty">예시 단원을 불러오지 못했어요.</div>'; return; }
    host.innerHTML = ex.map((u, i) => `<div class="card ${['y', 'g', 'b', 'p'][i % 4]}">
      <span class="tag">${esc(u.grade)} · ${esc(u.subjects)}</span>
      <h3 style="margin-top:8px">${esc(u.title)}</h3>
      <p class="small">${esc(u.blurb || '')}</p>
      <p class="tiny muted">렌즈: ${esc(u.lens || '없음')} · ${T('gen')} ${u.gens.length}개 · ${u.hours}차시</p>
      ${u.standards.some((s) => s.verified === false) ? '<p class="tiny" style="color:var(--warn)">⚠️ 성취기준 확인 필요 표시가 있어요.</p>' : ''}
      <button class="btn sm star" type="button" data-ex="${i}">불러와서 설계하기</button></div>`).join('');
    $$('[data-ex]', host).forEach((b) => b.addEventListener('click', () => {
      const u = window.CI_EXAMPLES.make(+b.dataset.ex);
      putUnit(u);
      location.href = `unit.html?unit=${encodeURIComponent(u.id)}#summary`;
    }));
  }
  $('#btn-import').addEventListener('click', () => $('#file-import').click());
  $('#file-import').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const r = importUnitsFromText(await f.text());
      const parts = [r.units ? `단원 ${r.units}개` : '', r.free ? `단원 없이 쓴 게시물·활동지 ${r.free}개` : ''].filter(Boolean);
      toast(parts.length ? `${parts.join(', ')}를 가져왔어요.` : '가져올 내용이 없었어요.'); renderUnits();
    }
    catch (err) { toast('가져오지 못했어요: ' + err.message); }
    e.target.value = '';
  });
  $('#btn-export-all').addEventListener('click', () => {
    const list = loadUnits();
    if (!list.length && !window.CI.typed.ofSlot(window.CI.typed.FREE)) return toast('내보낼 단원이 없어요.');
    exportUnits(list, '모든단원_' + new Date().toISOString().slice(0, 10), true);
  });
  renderUnits();
  renderExamples();
})();
