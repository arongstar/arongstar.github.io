/* 처음 화면: 내 단원 목록, 가져오기/내보내기, 예시 단원 불러오기 */
(function () {
  const { $, $$, esc, loadUnits, deleteUnit, exportUnits, importUnitsFromText, toast, putUnit, T, decodeShare, importShared, openShareDialog, restoreUnit, loadTrash, emptyTrash, duplicateUnit } = window.CI;

  function fmt(ts) { try { return new Date(ts).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }); } catch { return ''; } }
  function renderUnits() {
    const list = loadUnits();
    const host = $('#unit-list');
    renderTrash();
    if (!list.length) { host.innerHTML = '<div class="empty">아직 만든 단원이 없어요. 「새 단원」을 누르거나 아래 예시 단원을 불러와 보세요.</div>'; return; }
    host.innerHTML = list.map((u) => `<div class="unit-row">
      <div class="grow"><div class="title">${esc(u.title || '(제목 없는 단원)')}</div>
        <div class="meta">${esc([u.grade, u.subjects, u.hours ? u.hours + '차시' : ''].filter(Boolean).join(' · '))} · ${T('gen')} ${u.gens.filter((g) => g.text.trim()).length}개 · 질문 ${u.questions.length}개 · ${fmt(u.updatedAt)} 고침</div></div>
      <a class="btn sm primary" href="unit.html?unit=${encodeURIComponent(u.id)}">이어서 설계</a>
      <a class="btn sm" href="summary.html?unit=${encodeURIComponent(u.id)}">한 장 요약</a>
      <a class="btn sm" href="print.html?unit=${encodeURIComponent(u.id)}">게시물</a>
      <button class="btn sm ghost" type="button" data-share="${esc(u.id)}">🔗 링크</button>
      <button class="btn sm ghost" type="button" data-dup="${esc(u.id)}" title="같은 내용으로 새 단원을 하나 더 만들어요">사본</button>
      <button class="btn sm ghost" type="button" data-exp="${esc(u.id)}">내보내기</button>
      <button class="btn sm danger" type="button" data-del="${esc(u.id)}">지우기</button>
    </div>`).join('');
    $$('[data-exp]', host).forEach((b) => b.addEventListener('click', () => { const u = list.find((x) => x.id === b.dataset.exp); exportUnits([u], u.title || '단원'); }));
    $$('[data-dup]', host).forEach((b) => b.addEventListener('click', () => { const c = duplicateUnit(b.dataset.dup); if (c) { renderUnits(); toast(`「${c.title}」을(를) 만들었어요.`); } }));
    $$('[data-share]', host).forEach((b) => b.addEventListener('click', () => openShareDialog(list.find((x) => x.id === b.dataset.share))));
    $$('[data-del]', host).forEach((b) => b.addEventListener('click', () => {
      const u = list.find((x) => x.id === b.dataset.del);
      if (!confirm(`「${u.title || '제목 없는 단원'}」을(를) 지울까요?\n이 단원으로 직접 입력한 게시물·활동지 글도 함께 지워져요.\n지운 단원은 아래 「최근에 지운 단원」에서 되살릴 수 있어요(최근 10개, 이 기기에서만).`)) return;
      deleteUnit(u.id); renderUnits(); toast('단원을 지웠어요. 「최근에 지운 단원」에서 되살릴 수 있어요.');
    }));
  }
  function renderTrash() {
    const host = $('#trash'); if (!host) return;
    const trash = loadTrash();
    if (!trash.length) { host.innerHTML = ''; return; }
    const open = !!(host.querySelector('details') && host.querySelector('details').open);
    host.innerHTML = `<details class="trash"${open ? ' open' : ''}><summary>🗑️ 최근에 지운 단원 (${trash.length})</summary>
      <p class="tiny muted">이 기기에 최근 10개까지 남아 있어요. 더 지우면 오래된 것부터 사라져요.</p>
      <div class="unit-list">${trash.map((t) => `<div class="unit-row"><div class="grow"><div class="title">${esc(t.unit.title || '(제목 없는 단원)')}</div>
        <div class="meta">${esc([t.unit.grade, t.unit.subjects].filter(Boolean).join(' · '))}${t.typed ? ' · 직접 입력한 글 포함' : ''} · ${fmt(t.deletedAt)} 지움</div></div>
        <button class="btn sm" type="button" data-restore="${esc(t.unit.id)}">↩️ 되살리기</button></div>`).join('')}</div>
      <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn sm danger" type="button" id="trash-empty">휴지통 비우기</button></div></details>`;
    $$('[data-restore]', host).forEach((b) => b.addEventListener('click', () => { const u = restoreUnit(b.dataset.restore); if (u) { renderUnits(); toast(`「${u.title || '제목 없는 단원'}」을(를) 되살렸어요.`); } }));
    $('#trash-empty').addEventListener('click', () => {
      if (!confirm(`최근에 지운 단원 ${trash.length}개를 완전히 지울까요?\n완전히 지우면 다시 되살릴 수 없어요.`)) return;
      emptyTrash(); renderTrash(); toast('휴지통을 비웠어요.');
    });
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
  /* 받은 링크(#share=…) → 「내 단원으로 가져오기」 */
  async function receiveShare() {
    const m = /^#share=(.+)$/.exec(location.hash);
    if (!m) return;
    const prev = document.getElementById('share-in'); if (prev) prev.remove();
    const clearHash = () => history.replaceState(null, '', location.pathname + location.search);
    let data;
    try { data = await decodeShare(decodeURIComponent(m[1])); }
    catch (err) { clearHash(); toast('링크를 열지 못했어요: ' + (err && err.message && /[가-힣]/.test(err.message) ? err.message : '링크가 잘렸거나 모양이 달라요.')); return; }
    const u = data.unit, gens = Array.isArray(u.gens) ? u.gens.filter((g) => g && String(g.text || '').trim()).length : 0;
    const have = loadUnits().find((x) => x.id === u.id);
    const host = document.createElement('section');
    host.className = 'card y'; host.id = 'share-in'; host.setAttribute('role', 'region'); host.setAttribute('aria-label', '받은 단원');
    host.style.marginBottom = '22px';
    host.innerHTML = `<span class="tag">🔗 링크로 받은 단원</span>
      <h2 style="margin:8px 0 4px">「${esc(u.title || '제목 없는 단원')}」</h2>
      <p class="small">${esc([u.grade, u.subjects, u.hours ? u.hours + '차시' : ''].filter(Boolean).join(' · '))}${gens ? ` · ${T('gen')} ${gens}개` : ''}${data.typed ? ' · 직접 입력한 게시물·활동지 글 포함' : ''}</p>
      <p class="tiny muted">가져오면 이 컴퓨터(이 브라우저)에만 저장돼요. 보낸 선생님의 단원과는 따로라서, 고쳐도 서로 영향이 없어요.</p>
      ${have ? `<div class="note small" style="margin-top:8px">ℹ️ 이 컴퓨터에 이미 같은 단원(「${esc(have.title || '제목 없는 단원')}」, ${esc(fmt(have.updatedAt))} 고침)이 있어요. 가져오면 지금 단원은 그대로 두고 <b>하나 더</b> 생겨요. <a href="unit.html?unit=${encodeURIComponent(have.id)}">있는 단원 열기</a></div>` : ''}
      <div class="row" style="margin-top:10px"><button class="btn star" type="button" id="share-take">📥 내 단원으로 가져오기</button><button class="btn ghost" type="button" id="share-skip">그만두기</button></div>`;
    const main = $('#units') || document.querySelector('main');
    main.parentNode.insertBefore(host, main);
    host.scrollIntoView({ block: 'center' });
    $('#share-skip').addEventListener('click', () => { host.remove(); clearHash(); });
    $('#share-take').addEventListener('click', () => {
      try { importShared(data); } catch (err) { toast('가져오지 못했어요: ' + err.message); return; }
      clearHash(); host.remove(); renderUnits();
      const first = loadUnits()[0];
      toast('내 단원으로 가져왔어요.');
      if (first) location.href = `unit.html?unit=${encodeURIComponent(first.id)}#summary`;
    });
  }
  window.addEventListener('hashchange', receiveShare);
  renderUnits();
  renderExamples();
  receiveShare();
})();
