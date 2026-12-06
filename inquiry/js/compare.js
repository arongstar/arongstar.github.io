/* 🔍 학년 공통본과 다른 점 — 받은 그대로의 판(CI.bases)과 내 판을 칸마다 나란히 견줘요.
   칸마다 「공통본으로 되돌리기」를 할 수 있고, 루브릭(평가 기준)이 같은지 맨 위에 알려 줘요.
   모두 이 기기 안에서만 해요. */
(function () {
  const { $, $$, esc, qs, T, loadUnits, getUnit, putUnit, normalizeUnit, settings, saveSettings, bases, planImport, toast } = window.CI;
  const D = window.CI_DATA;
  const txt = (s) => String(s == null ? '' : s).trim();
  const clean = (a) => (Array.isArray(a) ? a : []).map(txt).filter(Boolean);
  const fmtDay = (ts) => { try { return new Date(ts).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }); } catch { return ''; } };
  const QT = (t) => (D.QTYPES[t] ? D.QTYPES[t].short : '질문');
  const rname = (id) => { const r = D.ROUTINES.find((x) => x.id === id); return r ? r.name : id; };

  /* 칸 정의: 보여 줄 값(kv·목록·묶음)과 되돌릴 때 옮길 자리 */
  const G = ['goal', 'role', 'audience', 'situation', 'product', 'standards'];
  const SECTIONS = [
    { id: 'info', name: '단원 정보', fields: ['title', 'grade', 'subjects', 'hours', 'period'], kv: (u) => [['단원명', u.title], ['학년', u.grade], ['교과', u.subjects], ['차시', u.hours], ['시기', u.period]] },
    { id: 'std', name: '성취기준', fields: ['standards'], list: (u) => u.standards.map((s) => `${txt(s.code)} ${txt(s.text)}`.trim()) },
    { id: 'ideas', name: '핵심 아이디어·내용 요소', fields: ['coreIdeas', 'know', 'doSkills', 'values'], groups: (u) => [['핵심 아이디어', u.coreIdeas], ['지식·이해', u.know], ['과정·기능', u.doSkills], ['가치·태도', u.values]] },
    { id: 'kw', name: T('keyword'), fields: ['keywords'], list: (u) => u.keywords },
    { id: 'lens', name: T('lensShort'), fields: ['lens', 'lensQuestion'], kv: (u) => [['렌즈', u.lens], ['렌즈 질문', u.lensQuestion]] },
    { id: 'uq', name: T('unitQ'), fields: ['unitQuestion'], kv: (u) => [['', u.unitQuestion]] },
    { id: 'gens', name: T('gen'), fields: ['gens'], list: (u) => u.gens.map((g) => g.text) },
    { id: 'qs', name: '탐구 질문', fields: ['questions'], list: (u) => u.questions.filter((q) => txt(q.text)).map((q) => `[${QT(q.type)}] ${txt(q.text)}`) },
    { id: 'kud', name: 'KUD', fields: ['kud'], groups: (u) => [['알 것(K)', u.kud.know], ['할 것(D)', u.kud.do], ['이해할 것(U)', u.kud.understand]] },
    { id: 'grasps', name: 'GRASPS 전이 과제', grasps: G, kv: (u) => [['목표', u.grasps.goal], ['역할', u.grasps.role], ['대상', u.grasps.audience], ['상황', u.grasps.situation], ['결과물', u.grasps.product], ['기준', u.grasps.standards]] },
    { id: 'rubric', name: '루브릭 (평가 기준)', rubric: true },
    { id: 'lessons', name: '차시 흐름', fields: ['lessons'], kv: (u) => D.PHASES.map((ph) => { const p = (u.lessons.phases || {})[ph.id] || {}; return [ph.name, [p.hours ? p.hours + '차시' : '', txt(p.activities), (p.routines || []).length ? '💭 ' + p.routines.map(rname).join(', ') : ''].filter(Boolean).join(' · ')]; }) },
  ];

  /* 칸별 값 → 비교용 글 */
  const rubricCells = (u) => {
    const g = u.grasps, rows = (g.rubric || []).filter((r) => txt(r.name) || (r.cells || []).some((c) => txt(c)));
    return { levels: clean(g.levels), rows: rows.map((r) => ({ name: txt(r.name), cells: (g.levels || []).map((_, i) => txt((r.cells || [])[i])) })) };
  };
  function sig(sec, u) {
    if (sec.rubric) return JSON.stringify(rubricCells(u));
    if (sec.kv) return JSON.stringify(sec.kv(u).map(([, v]) => txt(v)));
    if (sec.list) return JSON.stringify(clean(sec.list(u)));
    return JSON.stringify(sec.groups(u).map(([, a]) => clean(a)));
  }
  const listDiff = (mine, base) => {
    const A = clean(base), B = clean(mine);
    return { base: A.length ? `<ul>${A.map((x) => `<li${B.includes(x) ? '' : ' class="del"'}>${esc(x)}</li>`).join('')}</ul>` : '<span class="muted">—</span>',
      mine: B.length ? `<ul>${B.map((x) => `<li${A.includes(x) ? '' : ' class="add"'}>${esc(x)}</li>`).join('')}</ul>` : '<span class="muted">—</span>' };
  };
  function cells(sec, mine, base) {
    if (sec.rubric) {
      const a = rubricCells(base), b = rubricCells(mine);
      const table = (r, other) => r.rows.length ? `<table class="rb"><thead><tr><th>기준</th>${r.levels.map((l) => `<th>${esc(l)}</th>`).join('')}</tr></thead><tbody>${r.rows.map((row, i) => {
        const o = other.rows[i] || { name: '', cells: [] };
        return `<tr><th${row.name !== o.name ? ' class="ch"' : ''}>${esc(row.name)}</th>${row.cells.map((c, j) => `<td${c !== (o.cells[j] || '') ? ' class="ch"' : ''}>${esc(c) || '<span class="muted">—</span>'}</td>`).join('')}</tr>`;
      }).join('')}</tbody></table>` : '<span class="muted">루브릭이 없어요</span>';
      return { base: table(a, b), mine: table(b, a) };
    }
    if (sec.kv) {
      const A = sec.kv(base), B = sec.kv(mine);
      const side = (X, Y, cls) => X.map(([k, v], i) => { const d = txt(v) !== txt(Y[i][1]); return txt(v) || d ? `<div>${k ? `<span class="k">${esc(k)}</span>` : ''}<span${d ? ` class="${cls}"` : ''}>${esc(txt(v)) || '<span class="muted">(비어 있음)</span>'}</span></div>` : ''; }).join('') || '<span class="muted">—</span>';
      return { base: side(A, B, 'del'), mine: side(B, A, 'add') };
    }
    if (sec.list) return listDiff(sec.list(mine), sec.list(base));
    const A = sec.groups(base), B = sec.groups(mine);
    const out = { base: '', mine: '' };
    A.forEach(([k], i) => { const d = listDiff(B[i][1], A[i][1]); if (clean(A[i][1]).length || clean(B[i][1]).length) { out.base += `<div><span class="k">${esc(k)}</span>${d.base}</div>`; out.mine += `<div><span class="k">${esc(k)}</span>${d.mine}</div>`; } });
    return { base: out.base || '<span class="muted">—</span>', mine: out.mine || '<span class="muted">—</span>' };
  }

  /* ── 고르기 ── */
  const units = loadUnits();
  let unit = getUnit(qs('unit') || settings().currentId || '') || units.find((u) => bases.get(u.id)) || units[0] || null;
  let against = qs('against') || '';
  const usel = $('#unit-sel'), bsel = $('#base-sel');
  usel.innerHTML = units.length ? units.map((u) => `<option value="${esc(u.id)}">${bases.get(u.id) ? '📌 ' : ''}${esc(u.title || '(제목 없는 단원)')}${u.grade ? ' · ' + esc(u.grade) : ''}</option>`).join('') : '<option value="">단원이 없어요</option>';
  if (unit) usel.value = unit.id;
  usel.addEventListener('change', () => { unit = getUnit(usel.value); against = ''; if (unit) saveSettings({ currentId: unit.id }); fillBase(); render(); });
  bsel.addEventListener('change', () => { against = bsel.value; render(); });
  $('#show-all').addEventListener('change', (e) => { $('#cmp').classList.toggle('show-all', e.target.checked); });

  function fillBase() {
    if (!unit) { bsel.innerHTML = ''; return; }
    const b = bases.get(unit.id);
    const others = loadUnits().filter((u) => u.id !== unit.id);
    const same = others.filter((u) => u.originId === unit.originId), rest = others.filter((u) => u.originId !== unit.originId);
    bsel.innerHTML = (b ? `<option value="base">📌 학년 공통본 (${esc(b.from ? b.from + ' · ' : '')}${esc(fmtDay(b.at))})</option>` : '<option value="">공통본 없음 — 아래에서 고르거나 파일에서 불러오기</option>')
      + (same.length ? `<optgroup label="같은 단원 번호">${same.map((u) => `<option value="${esc(u.id)}">${esc(u.title || '(제목 없음)')}</option>`).join('')}</optgroup>` : '')
      + (rest.length ? `<optgroup label="다른 단원">${rest.map((u) => `<option value="${esc(u.id)}">${esc(u.title || '(제목 없음)')}</option>`).join('')}</optgroup>` : '');
    if (!against || (against === 'base' && !b) || (against !== 'base' && !others.some((u) => u.id === against))) against = b ? 'base' : same[0] ? same[0].id : '';
    bsel.value = against;
  }
  function baseUnit() {
    if (!unit || !against) return null;
    if (against === 'base') { const b = bases.get(unit.id); return b ? { u: normalizeUnit(JSON.parse(JSON.stringify(b.unit))), label: '학년 공통본', meta: `${b.from ? b.from + '에서 · ' : ''}${fmtDay(b.at)} 받음` } : null; }
    const o = getUnit(against); return o ? { u: o, label: '견줄 단원', meta: o.title || '' } : null;
  }

  function render() {
    const host = $('#cmp');
    $('#set-base').disabled = !unit;
    if (!unit) { host.innerHTML = '<div class="empty">견줄 단원이 없어요. 처음 화면에서 학년 꾸러미를 받거나 단원을 만들어 주세요.</div>'; return; }
    const B = baseUnit(), mine = normalizeUnit(JSON.parse(JSON.stringify(unit)));
    const head = `<h1>🔍 ${esc(unit.title || '제목 없는 단원')} — 공통본과 다른 점</h1>`;
    if (!B) { host.innerHTML = head + `<div class="empty">이 단원에는 아직 공통본이 없어요.<br>학년 꾸러미·링크로 받은 단원은 받은 그대로가 공통본으로 남아요. 지금 받은 파일이 있으면 「📂 파일에서 공통본 불러오기」, 내가 학년 대표로 만든 단원이면 「📌 지금 판을 공통본으로」를 눌러 주세요.</div>`; return; }
    const rows = SECTIONS.map((sec) => ({ sec, changed: sig(sec, mine) !== sig(sec, B.u) }));
    const nChanged = rows.filter((r) => r.changed).length;
    const rb = rows.find((r) => r.sec.id === 'rubric');
    const isBase = against === 'base', back = isBase ? '공통본으로' : '이 판으로';
    host.innerHTML = head + `<p class="sub">왼쪽: <b>${esc(B.label)}</b> (${esc(B.meta)}) · 오른쪽: <b>내 판</b> (${esc(fmtDay(unit.updatedAt))} 고침) · ${esc(unit.grade || '')} ${esc(unit.subjects || '')}</p>
      <div class="verdict ${rb.changed ? 'warn' : 'ok'}">${rb.changed ? '⚠️ 루브릭(평가 기준)이 ' + (isBase ? '공통본' : '견줄 판') + '과 달라요. 학년이 같은 기준으로 평가하려면 맞춰 주세요.' : '✅ 루브릭(평가 기준)이 ' + (isBase ? '공통본' : '견줄 판') + '과 같아요.'}
        <span style="font-weight:600">· 전체 ${SECTIONS.length}칸 가운데 <b>${nChanged}칸</b>이 달라요.</span>
        ${rb.changed ? `<button class="btn sm no-print" type="button" data-revert="rubric">↩️ 루브릭 ${back} 되돌리기</button>` : ''}</div>
      ${nChanged ? '' : `<p class="small">내 판이 ${isBase ? '공통본' : '견줄 판'}과 모두 같아요.</p>`}
      <table><thead><tr><th class="sec">칸</th><th>${esc(B.label)}</th><th>내 판</th><th class="act no-print" style="width:30mm"></th></tr></thead>
      <tbody>${rows.map(({ sec, changed }) => { const c = cells(sec, mine, B.u); return `<tr class="${changed ? 'changed' : 'same-row'}"><th class="sec">${esc(sec.name)}<small class="${changed ? 'diff' : 'same'}">${changed ? '✏️ 달라요' : '✓ 같아요'}</small></th><td class="base">${c.base}</td><td class="mine">${c.mine}</td><td class="act no-print">${changed ? `<button class="btn sm ghost" type="button" data-revert="${sec.id}">↩️ ${back}</button>` : ''}</td></tr>`; }).join('')}</tbody></table>
      <p class="foot">개념 탐구 공방 · 학년 공통본과 다른 점 · <span class="del">빠진 것</span> <span class="add">더한 것</span> · 이 기기에 저장된 단원으로 만들었어요</p>`;
    host.classList.toggle('show-all', $('#show-all').checked);
    $$('[data-revert]', host).forEach((b) => b.addEventListener('click', () => revert(b.dataset.revert, B)));
  }

  function revert(id, B) {
    const sec = SECTIONS.find((s) => s.id === id);
    if (!confirm(`「${sec.name}」을(를) ${against === 'base' ? '공통본' : '견줄 판'} 내용으로 되돌릴까요?\n지금 내 판의 이 칸 내용은 사라져요.`)) return;
    const u = normalizeUnit(JSON.parse(JSON.stringify(getUnit(unit.id)))), src = JSON.parse(JSON.stringify(B.u));
    if (sec.rubric) { u.grasps.levels = src.grasps.levels; u.grasps.rubric = src.grasps.rubric; }
    else if (sec.grasps) sec.grasps.forEach((k) => { u.grasps[k] = src.grasps[k]; });
    else sec.fields.forEach((k) => { u[k] = src[k]; });
    unit = putUnit(u); render(); toast(`「${sec.name}」을(를) 되돌렸어요.`);
  }

  $('#set-base').addEventListener('click', () => {
    if (!unit) return;
    if (bases.get(unit.id) && !confirm('이미 공통본이 있어요. 지금 내 판으로 공통본을 바꿀까요?')) return;
    bases.set(unit.id, getUnit(unit.id), '내가 정한 공통본'); against = 'base'; fillBase(); render(); toast('지금 판을 공통본으로 남겼어요. 고친 뒤에 무엇이 달라졌는지 여기서 볼 수 있어요.');
  });
  $('#base-file').addEventListener('click', () => $('#base-input').click());
  $('#base-input').addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f || !unit) return;
    let plan;
    try { plan = planImport(await f.text()); } catch (err) { toast('파일을 읽지 못했어요: ' + (err instanceof SyntaxError ? '단원 파일(.json)이 아니에요.' : err.message)); return; }
    let it = plan.items.find((x) => x.unit.originId === unit.originId);
    if (!it) {
      if (!plan.items.length) { toast('파일 속에 단원이 없어요.'); return; }
      it = plan.items[0];
      if (!confirm(`파일에 이 단원과 같은 단원 번호가 없어요.\n그래도 「${it.unit.title || '제목 없는 단원'}」을(를) 이 단원의 공통본으로 쓸까요?`)) return;
    }
    bases.set(unit.id, it.unit, plan.from || f.name.replace(/\.json$/i, '').slice(0, 30)); against = 'base'; fillBase(); render();
    toast('파일의 단원을 공통본으로 불러왔어요.');
  });

  fillBase();
  render();
})();
