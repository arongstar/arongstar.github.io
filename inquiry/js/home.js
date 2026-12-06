/* 처음 화면: 내 단원 목록, 가져오기/내보내기, 예시 단원 불러오기 */
(function () {
  const { $, $$, esc, loadUnits, deleteUnit, exportUnits, importUnitsFromText, toast, putUnit, T, decodeShare, openShareDialog, restoreUnit, loadTrash, emptyTrash, duplicateUnit, planImport, applyImport } = window.CI;
  const B = window.CI_BUNDLE;

  function fmt(ts) { try { return new Date(ts).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }); } catch { return ''; } }
  /* 🔎 내 단원 찾기·거르기 (단원이 4개 넘으면 보여요). 고른 값은 이 창을 닫을 때까지 기억해요 */
  const F_KEY = 'ci-home-filter';
  const F = Object.assign({ q: '', grade: '', subj: '', term: '', sort: '' }, (() => { try { return JSON.parse(sessionStorage.getItem(F_KEY) || '{}'); } catch { return {}; } })());
  const saveF = () => { try { sessionStorage.setItem(F_KEY, JSON.stringify(F)); } catch {} };
  const subjOf = (u) => String(u.subjects || '').split(/[,·/、]+/).map((s) => s.trim()).filter(Boolean);
  const termOf = (u) => { const m = /([12])\s*학기/.exec(String(u.period || '')); return m ? m[1] + '학기' : ''; };
  const gnum = (g) => parseInt(String(g || '').replace(/\D/g, ''), 10) || 99;
  const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');
  function filtered(list) {
    const q = norm(F.q);
    let out = list.filter((u) => (!F.grade || u.grade === F.grade) && (!F.subj || subjOf(u).includes(F.subj)) && (!F.term || termOf(u) === F.term)
      && (!q || norm([u.title, u.subjects, u.grade, u.period, u.lens, ...(u.keywords || []), ...(u.gens || []).map((g) => g.text)].join(' ')).includes(q)));
    if (F.sort === 'recent') out = out.slice().sort((a, b) => (+b.updatedAt || 0) - (+a.updatedAt || 0));
    else if (F.sort === 'grade') out = out.slice().sort((a, b) => gnum(a.grade) - gnum(b.grade) || String(a.subjects).localeCompare(String(b.subjects), 'ko') || String(a.title).localeCompare(String(b.title), 'ko'));
    else if (F.sort === 'title') out = out.slice().sort((a, b) => String(a.title).localeCompare(String(b.title), 'ko', { numeric: true }));
    return out;
  }
  function renderFilter(list) {
    const host = $('#unit-filter'); if (!host) return;
    if (list.length < 4 && !F.q) { host.innerHTML = ''; host.dataset.sig = ''; Object.assign(F, { grade: '', subj: '', term: '' }); saveF(); return; }
    const grades = [...new Set(list.map((u) => u.grade).filter(Boolean))].sort((a, b) => gnum(a) - gnum(b));
    const subjs = [...new Set(list.flatMap(subjOf))].sort((a, b) => a.localeCompare(b, 'ko'));
    const terms = [...new Set(list.map(termOf).filter(Boolean))].sort();
    /* 지금 단원에 없는 값으로 걸러 두었으면 풀어요 (단원을 지웠거나 공간을 바꿨을 때) */
    if (F.grade && !grades.includes(F.grade)) F.grade = '';
    if (F.subj && !subjs.includes(F.subj)) F.subj = '';
    if (F.term && !terms.includes(F.term)) F.term = '';
    saveF();
    const opt = (v, label, cur) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(label)}</option>`;
    const sig = JSON.stringify([grades, subjs, terms]);
    if (host.dataset.sig !== sig) {
      host.dataset.sig = sig;
      host.innerHTML = `<div class="unit-filter" role="search" aria-label="내 단원 찾기">
        <input type="search" id="uf-q" placeholder="🔎 제목·핵심어·핵심 문장으로 찾기" aria-label="단원 찾기">
        <select id="uf-grade" aria-label="학년">${opt('', '모든 학년', F.grade)}${grades.map((g) => opt(g, g, F.grade)).join('')}</select>
        <select id="uf-subj" aria-label="교과">${opt('', '모든 교과', F.subj)}${subjs.map((s) => opt(s, s, F.subj)).join('')}</select>
        <select id="uf-term" aria-label="학기">${opt('', '모든 학기', F.term)}${terms.map((t) => opt(t, t, F.term)).join('')}</select>
        <select id="uf-sort" aria-label="차례">${opt('', '처음 차례', F.sort)}${opt('recent', '최근 고친 순', F.sort)}${opt('grade', '학년·교과순', F.sort)}${opt('title', '이름순', F.sort)}</select>
        <span class="tiny muted" id="uf-count" aria-live="polite"></span>
        <button class="btn sm ghost" type="button" id="uf-clear">거르기 풀기</button></div>`;
      $('#uf-q', host).value = F.q;
      $('#uf-q', host).addEventListener('input', (e) => { F.q = e.target.value; saveF(); renderUnits(); });
      [['#uf-grade', 'grade'], ['#uf-subj', 'subj'], ['#uf-term', 'term'], ['#uf-sort', 'sort']].forEach(([id, k]) => $(id, host).addEventListener('change', (e) => { F[k] = e.target.value; saveF(); renderUnits(); }));
      $('#uf-clear', host).addEventListener('click', () => { Object.assign(F, { q: '', grade: '', subj: '', term: '', sort: '' }); saveF(); host.dataset.sig = ''; renderUnits(); });
    }
    [['#uf-grade', 'grade'], ['#uf-subj', 'subj'], ['#uf-term', 'term'], ['#uf-sort', 'sort']].forEach(([id, k]) => { const el = $(id, host); if (el && el.value !== F[k]) el.value = F[k]; });
  }
  function renderUnits() {
    const all = loadUnits();
    const host = $('#unit-list');
    renderTrash();
    renderFilter(all);
    if (!all.length) { host.innerHTML = '<div class="empty">아직 만든 단원이 없어요. 「새 단원」을 누르거나 아래 예시 단원을 불러와 보세요.</div>'; return; }
    const list = filtered(all);
    const cnt = $('#uf-count'); if (cnt) cnt.textContent = list.length === all.length ? `단원 ${all.length}개` : `${all.length}개 중 ${list.length}개`;
    if (!list.length) { host.innerHTML = '<div class="empty">찾는 단원이 없어요. 위에서 「거르기 풀기」를 눌러 보세요.</div>'; return; }
    host.innerHTML = list.map((u) => `<div class="unit-row">
      <div class="grow"><div class="title">${esc(u.title || '(제목 없는 단원)')}</div>
        <div class="meta">${esc([u.grade, u.subjects, u.hours ? u.hours + '차시' : ''].filter(Boolean).join(' · '))} · ${T('gen')} ${u.gens.filter((g) => g.text.trim()).length}개 · 질문 ${u.questions.length}개 · ${fmt(u.updatedAt)} 고침</div></div>
      <a class="btn sm primary" href="unit.html?unit=${encodeURIComponent(u.id)}">이어서 설계</a>
      <a class="btn sm" href="summary.html?unit=${encodeURIComponent(u.id)}">한 장 요약</a>
      <a class="btn sm" href="print.html?unit=${encodeURIComponent(u.id)}">게시물</a>
      ${(() => { const b = window.CI.bases.get(u.id); if (!b) return ''; const d = window.CI.unitDiff(b.unit, u); return `<a class="btn sm ghost" href="compare.html?unit=${encodeURIComponent(u.id)}" title="학년 꾸러미로 받은 공통본과 지금 판을 견줘요">🔍 공통본과 ${d.length ? d.length + '곳 다름' : '같음'}</a>`; })()}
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
        <div class="meta">${esc([t.unit.grade, t.unit.subjects].filter(Boolean).join(' · '))}${t.typed ? ' · 직접 입력한 글 포함' : ''} · ${fmt(t.deletedAt)} ${t.why === 'replaced' ? '새 판으로 바꾸기 전 판' : '지움'}</div></div>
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
    try { B.review(planImport(await f.text()), renderUnits); }
    catch (err) { toast('가져오지 못했어요: ' + (err instanceof SyntaxError ? '단원 파일(.json)이 아니거나 망가졌어요.' : err.message)); }
    e.target.value = '';
  });
  $('#btn-bundle').addEventListener('click', () => B.openExport());
  $('#btn-export-all').addEventListener('click', () => {
    const list = loadUnits();
    if (!list.length && !window.CI.typed.ofSlot(window.CI.typed.FREE)) return toast('내보낼 단원이 없어요.');
    const ws = window.CI.workspaces.many() ? window.CI.workspaces.current().name + '_' : '';
    exportUnits(list, ws + '모든단원_' + new Date().toISOString().slice(0, 10), true);
    if (window.CI_SPACE) window.CI_SPACE.renderReminder();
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
    const plan = planImport({ units: [Object.assign({}, u, data.typed ? { typed: data.typed } : {})] });
    const it = plan.items[0], have = it.match;
    const host = document.createElement('section');
    host.className = 'card y'; host.id = 'share-in'; host.setAttribute('role', 'region'); host.setAttribute('aria-label', '받은 단원');
    host.style.marginBottom = '22px';
    host.innerHTML = `<span class="tag">🔗 링크로 받은 단원</span>
      <h2 style="margin:8px 0 4px">「${esc(u.title || '제목 없는 단원')}」</h2>
      <p class="small">${esc([u.grade, u.subjects, u.hours ? u.hours + '차시' : ''].filter(Boolean).join(' · '))}${gens ? ` · ${T('gen')} ${gens}개` : ''}${data.typed ? ' · 직접 입력한 게시물·활동지 글 포함' : ''}</p>
      <p class="tiny muted">가져오면 이 컴퓨터(이 브라우저)에만 저장돼요. 보낸 선생님의 단원과는 따로라서, 고쳐도 서로 영향이 없어요.</p>
      ${have ? `<div class="note small" style="margin-top:8px">🔁 이 컴퓨터에 이미 같은 단원(「${esc(have.title || '제목 없는 단원')}」, ${esc(fmt(have.updatedAt))} 고침)이 있어요. ${it.same ? '내용도 <b>똑같아요</b>.' : `바뀐 곳: ${it.diff.map((d) => `<span class="ir-tag">${esc(d)}</span>`).join(' ')}${it.newer === 'mine' ? ' · ⚠️ 내 단원이 더 최근에 고친 거예요.' : ''}`} <a href="unit.html?unit=${encodeURIComponent(have.id)}">있는 단원 열기</a></div>` : ''}
      <div class="row" style="margin-top:10px">${have ? `${it.same ? '' : '<button class="btn star" type="button" data-take="replace">🔄 새 판으로 바꾸기</button>'}<button class="btn${it.same ? ' star' : ''}" type="button" data-take="copy">📄 사본으로 받기</button>` : '<button class="btn star" type="button" data-take="new" id="share-take">📥 내 단원으로 가져오기</button>'}<button class="btn ghost" type="button" id="share-skip">그만두기</button></div>
      ${have && !it.same ? '<p class="tiny muted" style="margin-top:6px">새 판으로 바꿔도 지금 판은 「최근에 지운 단원」에 남아요.</p>' : ''}`;
    const main = $('#units') || document.querySelector('main');
    main.parentNode.insertBefore(host, main);
    host.scrollIntoView({ block: 'center' });
    $('#share-skip').addEventListener('click', () => { host.remove(); clearHash(); });
    $$('[data-take]', host).forEach((b) => b.addEventListener('click', () => {
      let r;
      try { r = applyImport(plan, [b.dataset.take]); } catch (err) { toast('가져오지 못했어요: ' + err.message); return; }
      clearHash(); host.remove(); renderUnits();
      toast(B.doneMsg(r));
      if (r.firstId) location.href = `unit.html?unit=${encodeURIComponent(r.firstId)}#summary`;
    }));
  }
  window.addEventListener('hashchange', receiveShare);
  renderUnits();
  renderExamples();
  receiveShare();
})();
