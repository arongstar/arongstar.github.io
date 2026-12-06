/* 📋 학년 협의회 한 장 — 학년 단원의 월별 일정 · 맡은 반 · 이어지는 개념 · 공통본과 같은지를 A4 가로 한 장으로.
   기록: localStorage 'ci.council.v1' = { 학년: { months: { 단원 id: [달] }, owner: { 단원 id: 반 }, memo: { 학기: 글 }, date: { 학기: 글 } } }
   반 이름만 써요(사람 이름 없음). 이 기기에만 저장해요. */
(function () {
  const { $, $$, esc, qs, T, loadUnits, gradeClasses, bases, unitDiff, debounce, toast } = window.CI;
  const KEY = 'ci.council.v1';
  const TERMS = { 1: [3, 4, 5, 6, 7], 2: [8, 9, 10, 11, 12, 1, 2], 0: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2] };
  const TERM_NAME = { 1: '1학기', 2: '2학기', 0: '한 해' };
  const COLORS = ['#ffd98a', '#a9e3c4', '#b9d3ff', '#ffc2d1', '#d6c8ff', '#ffcfae', '#b5e6ec', '#dfe2ee'];
  const norm = (s) => String(s || '').replace(/\s+/g, '').toLowerCase();
  const gnum = (g) => parseInt(String(g || '').replace(/\D/g, ''), 10) || 99;

  const load = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } };
  const save = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { toast('저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.'); } };
  const gstore = (all, g) => { const s = all[g] = all[g] || {}; s.months = s.months || {}; s.owner = s.owner || {}; s.memo = s.memo || {}; s.date = s.date || {}; return s; };

  /* 「2학기 9~10월」 「11~2월」 「4월」 → 달 목록 */
  function parseMonths(period) {
    const p = String(period || ''), out = new Set();
    for (const m of p.matchAll(/(\d{1,2})\s*월?\s*[~∼\-–]\s*(\d{1,2})\s*월/g)) {
      let a = +m[1], b = +m[2]; if (a < 1 || a > 12 || b < 1 || b > 12) continue;
      for (let i = 0; i < 12; i++) { out.add(a); if (a === b) break; a = a % 12 + 1; }
    }
    if (!out.size) for (const m of p.matchAll(/(\d{1,2})\s*월/g)) { const a = +m[1]; if (a >= 1 && a <= 12) out.add(a); }
    return [...out];
  }
  const termOf = (u, months) => (/1\s*학기/.test(u.period || '') ? 1 : /2\s*학기/.test(u.period || '') ? 2 : months.length ? (months.some((m) => m >= 3 && m <= 7) ? 1 : 2) : 0);

  /* ── 고르기 ── */
  const all = loadUnits();
  const grades = [...new Set(all.map((u) => (u.grade || '').trim()).filter(Boolean))].sort((a, b) => gnum(a) - gnum(b));
  const most = grades.slice().sort((a, b) => all.filter((u) => u.grade === b).length - all.filter((u) => u.grade === a).length)[0] || '';
  const mo = new Date().getMonth() + 1;
  const state = { grade: grades.includes(qs('grade')) ? qs('grade') : most, term: ['0', '1', '2'].includes(qs('term')) ? +qs('term') : (mo >= 3 && mo <= 7 ? 1 : 2) };
  const gsel = $('#grade-sel'), tsel = $('#term-sel');
  gsel.innerHTML = grades.length ? grades.map((g) => `<option value="${esc(g)}">${esc(g)} (${all.filter((u) => u.grade === g).length}개 단원)</option>`).join('') : '<option value="">단원이 없어요</option>';
  gsel.value = state.grade; tsel.value = String(state.term);
  const sync = () => history.replaceState(null, '', `?grade=${encodeURIComponent(state.grade)}&term=${state.term}`);
  gsel.addEventListener('change', () => { state.grade = gsel.value; sync(); render(); });
  tsel.addEventListener('change', () => { state.term = +tsel.value; sync(); render(); });

  function render() {
    const host = $('#doc');
    if (!state.grade) { host.innerHTML = '<div class="empty">학년이 적힌 단원이 없어요. 단원 설계 도우미 「단원 정보」에서 학년을 적거나 <a href="index.html#examples">예시 단원</a>을 불러와 주세요.</div>'; return; }
    const st = gstore(load(), state.grade);
    const cols = TERMS[state.term];
    const rows = all.filter((u) => (u.grade || '').trim() === state.grade).map((u) => {
      const months = Array.isArray(st.months[u.id]) ? st.months[u.id] : parseMonths(u.period);
      return { u, months, term: termOf(u, months) };
    }).filter((r) => !state.term || r.term === state.term || (r.term === 0 && (!r.months.length || r.months.some((m) => cols.includes(m)))))
      .sort((a, b) => {
        const fa = a.months.filter((m) => cols.includes(m)).map((m) => cols.indexOf(m)), fb = b.months.filter((m) => cols.includes(m)).map((m) => cols.indexOf(m));
        return (fa.length ? Math.min(...fa) : 99) - (fb.length ? Math.min(...fb) : 99) || String(a.u.subjects).localeCompare(String(b.u.subjects), 'ko') || String(a.u.title).localeCompare(String(b.u.title), 'ko');
      });
    const cls = gradeClasses();
    // 여러 단원에 나오는 개념 (같은 제목 사본은 한 번만)
    const where = new Map();
    rows.forEach(({ u }) => [u.lens, ...u.keywords].map((x) => String(x || '').trim()).filter(Boolean).forEach((c) => {
      const k = norm(c); if (!where.has(k)) where.set(k, { name: c, titles: new Set() }); where.get(k).titles.add(norm(u.title) || u.id);
    }));
    const shared = [...where.values()].filter((x) => x.titles.size > 1).sort((a, b) => b.titles.size - a.titles.size || a.name.localeCompare(b.name, 'ko'));
    const subjColor = new Map(); [...new Set(rows.map((r) => r.u.subjects || ''))].forEach((s, i) => subjColor.set(s, COLORS[i % COLORS.length]));

    const body = rows.map(({ u, months }) => {
      const b = bases.get(u.id);
      let status = '<span class="muted">—</span>';
      if (b) { const d = unitDiff(b.unit, u); const rub = d.some((x) => x.startsWith('루브릭')); status = d.length ? `<a href="compare.html?unit=${encodeURIComponent(u.id)}" class="warn">${d.length}곳 다름</a>${rub ? '<br><span class="warn">루브릭 다름</span>' : ''}` : '<span class="ok">같음</span>'; }
      const own = st.owner[u.id] !== undefined ? st.owner[u.id] : (b && b.from ? (cls.find((c) => b.from.endsWith(c)) || '') : '');
      const opts = [...new Set(['', ...cls, own].filter((x, i) => i === 0 || x))];
      const gens = u.gens.filter((g) => g.text.trim()).length;
      return `<tr>
        <td class="ut"><b>${esc(u.title || '(제목 없는 단원)')}</b><small>${esc([u.subjects, u.hours ? u.hours + '차시' : '', u.period].filter(Boolean).join(' · '))}</small></td>
        <td class="cs">${u.lens ? `<span class="chip-c cl-lens">${esc(u.lens)}</span>` : ''}${u.keywords.slice(0, 4).map((k) => `<span class="chip-c">${esc(k)}</span>`).join('')}${gens ? `<br><span class="muted">${esc(T('gen'))} ${gens}개</span>` : ''}</td>
        <td class="ow"><select data-own="${esc(u.id)}" aria-label="${esc(u.title)} 맡은 반">${opts.map((o) => `<option value="${esc(o)}"${o === own ? ' selected' : ''}>${o ? esc(o) : '—'}</option>`).join('')}</select></td>
        ${cols.map((m) => `<td class="mo${months.includes(m) ? ' on' : ''}" style="--c:${subjColor.get(u.subjects || '')}"><button type="button" data-u="${esc(u.id)}" data-m="${m}" aria-pressed="${months.includes(m)}" aria-label="${esc(u.title)} ${m}월"></button></td>`).join('')}
        <td class="st">${status}</td></tr>`;
    }).join('');
    const tKey = String(state.term);
    host.innerHTML = `<div class="top"><h1>📋 ${esc(state.grade)} 교육과정 협의회 자료 · ${TERM_NAME[state.term]}</h1>
        <div class="meta">협의한 날 <span contenteditable="true" data-f="date">${esc(st.date[tKey] || '')}</span> · 단원 ${rows.length}개${cls.length ? ` · 우리 학년 ${cls.length}개 반` : ''}</div></div>
      <h2>🗓️ 단원 일정과 맡은 반</h2>
      ${rows.length ? `<table><colgroup><col style="width:23%"><col style="width:21%"><col style="width:9%">${cols.map(() => '<col>').join('')}<col style="width:9%"></colgroup>
        <thead><tr><th>단원</th><th>개념적 렌즈 · ${esc(T('keyword'))}</th><th>맡은 반</th>${cols.map((m) => `<th>${m}월</th>`).join('')}<th>공통본과</th></tr></thead>
        <tbody>${body}</tbody></table>` : `<div class="empty">${esc(state.grade)} ${TERM_NAME[state.term]} 단원이 없어요. 단원의 「시기」에 학기를 적거나 학기를 「한 해」로 바꿔 보세요.</div>`}
      <h2>🔗 여러 단원에 이어지는 개념</h2>
      <div class="shared">${shared.length ? shared.map((x) => `<span><span class="chip-c">${esc(x.name)}</span>${x.titles.size}개 단원</span>`).join('') : '<span class="muted">아직 두 단원 이상에 함께 나오는 개념이 없어요. 자세한 것은 🗺️ 개념 지도에서 봐요.</span>'}</div>
      <h2>📝 협의할 것 · 정한 것</h2>
      <div class="memo" contenteditable="true" data-f="memo">${esc(st.memo[tKey] || '')}</div>
      <p class="foot">개념 탐구 공방 · 학년 협의회 한 장 · 「공통본과」는 학년 꾸러미로 받은 판과 지금 판을 견준 결과예요 · 반 이름만 적어요</p>`;
    $$('[data-m]', host).forEach((b) => b.addEventListener('click', () => {
      const all2 = load(), s = gstore(all2, state.grade), id = b.dataset.u, m = +b.dataset.m;
      const u = rows.find((r) => r.u.id === id);
      const cur = Array.isArray(s.months[id]) ? s.months[id] : u.months.slice();
      s.months[id] = cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m];
      save(all2); render();
      const again = $(`[data-u="${CSS.escape(id)}"][data-m="${m}"]`); if (again) again.focus();
    }));
    $$('[data-own]', host).forEach((sel) => sel.addEventListener('change', () => { const all2 = load(); gstore(all2, state.grade).owner[sel.dataset.own] = sel.value; save(all2); }));
    $$('[data-f]', host).forEach((el) => {
      try { el.contentEditable = 'plaintext-only'; } catch { /* 지원 안 하면 그대로 */ }
      el.addEventListener('input', debounce(() => { const all2 = load(); gstore(all2, state.grade)[el.dataset.f][tKey] = el.innerText.trim().slice(0, 2000); save(all2); }, 400));
    });
    document.title = `${state.grade} 협의회 한 장 · 개념 탐구 공방`;
  }
  render();
})();
