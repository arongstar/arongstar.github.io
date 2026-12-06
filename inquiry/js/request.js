/* 🖨️ 인쇄실 요청서 — 활동지·게시물을 고르고 반 수·반 인원을 적으면 쪽수·부수·장수를 계산해요.
   쪽수는 지금 단원으로 활동지를 실제로 만들어(보이지 않는 틀 안에서) 세요. 모두 이 기기 안에서만 해요. */
(function () {
  const { $, $$, esc, qs, loadUnits, getUnit, settings, saveSettings, gradeClasses, debounce } = window.CI;
  const D = window.CI_DATA;

  const SHEETS = [['frayer', '프레이어 모형'], ['stw', '보기-생각-궁금'], ['kwl', 'KWL (알고-궁금-배운)'], ['sort', '개념 분류 (같은 점·다른 점)'], ['genframe', '일반화 문장 틀'], ['grasps', '전이 과제 안내지 + 자기평가'], ['reflect', '성찰지 (전에는…이제는…)']];
  const POSTERS = [['board', '칠판 단원 안내표'], ['conceptwall', '개념벽'], ['questionwall', '탐구 질문 벽'], ['routines', '사고루틴 포스터'], ['phases', '탐구 단계 포스터']];
  const PACK = { intro: ['stw', 'kwl'], explore: ['frayer', 'sort'], generalize: ['genframe'], transfer: ['grasps'], wrap: ['kwl', 'reflect'] };
  const ITEMS = [...SHEETS.map(([id, name]) => ({ key: 's:' + id, area: 'sheets', id, name })), ...POSTERS.map(([id, name]) => ({ key: 'p:' + id, area: 'print', id, name }))];

  const saved = Object.assign({ picks: [], kids: 28, spare: 2, duplex: true, due: '', paper: 'A4 · 흑백', note: '반별로 나누어 묶어 주세요.', who: '' }, settings().printReq || {});
  const st = {
    picks: new Set(qs('kinds') ? qs('kinds').split(',').map((k) => 's:' + k) : saved.picks),
    cls: gradeClasses().length || 1,
    kids: saved.kids, spare: saved.spare, duplex: saved.duplex,
  };
  if (!qs('kinds') && qs('phase') && PACK[qs('phase')]) st.picks = new Set(PACK[qs('phase')].map((k) => 's:' + k));
  const remember = () => saveSettings({ printReq: Object.assign({}, settings().printReq || saved, { picks: [...st.picks], kids: st.kids, spare: st.spare, duplex: st.duplex }) });
  const rememberDoc = debounce(() => {
    const v = (k) => { const el = $(`[data-f="${k}"]`); return el ? el.textContent.trim().slice(0, 200) : ''; };
    saveSettings({ printReq: Object.assign({}, settings().printReq || saved, { due: v('due'), paper: v('paper'), note: v('note'), who: v('who') }) });
  }, 400);

  /* ── 단원 ── */
  const units = loadUnits();
  let unit = getUnit(qs('unit') || settings().currentId || '') || null;
  const sel = $('#unit-sel');
  sel.innerHTML = `<option value="">단원 없이 (빈 양식)</option>${units.map((u) => `<option value="${esc(u.id)}">${esc(u.title || '(제목 없는 단원)')}${u.grade ? ' · ' + esc(u.grade) : ''}</option>`).join('')}`;
  sel.value = unit ? unit.id : '';
  sel.addEventListener('change', () => { unit = sel.value ? getUnit(sel.value) : null; history.replaceState(null, '', unit ? '?unit=' + encodeURIComponent(unit.id) : location.pathname); count(); });

  /* ── 쪽수 세기: 보이지 않는 틀에서 실제 인쇄 화면을 만들어 .sheet 수를 세요 ── */
  const pages = {}; // key + unit → 쪽수
  const pkey = (it) => it.key + '@' + (unit ? unit.id : '');
  let frame = null, queue = [], busy = false;
  function srcOf(it) {
    const page = it.area === 'sheets' ? 'sheets.html' : 'print.html';
    return `${page}?kind=${it.id}&src=${unit ? 'unit&unit=' + encodeURIComponent(unit.id) : 'blank'}&render=1`;
  }
  function pump() {
    if (busy || !queue.length) return;
    busy = true;
    const it = queue.shift(), k = pkey(it);
    if (!frame) { frame = document.createElement('iframe'); frame.className = 'calc-frame'; frame.setAttribute('aria-hidden', 'true'); frame.tabIndex = -1; document.body.appendChild(frame); }
    const done = (n) => { pages[k] = n; busy = false; render(); pump(); };
    const timer = setTimeout(() => done(pages[k] || 0), 8000);
    frame.onload = () => {
      setTimeout(() => {
        clearTimeout(timer);
        let n = 0;
        try { n = frame.contentDocument.querySelectorAll('#sheets .sheet').length; } catch { n = 0; }
        done(n);
      }, 120);
    };
    frame.src = srcOf(it);
  }
  function count() {
    ITEMS.filter((it) => st.picks.has(it.key) && pages[pkey(it)] === undefined && !queue.includes(it)).forEach((it) => queue.push(it));
    render(); pump();
  }

  /* ── 설정 칸 ── */
  function renderCtrl() {
    $('#ph-chips').innerHTML = D.PHASES.map((p) => `<button class="chip" type="button" data-ph="${p.id}" style="border-color:${p.color}">${esc(p.name)}</button>`).join('') + '<button class="chip" type="button" data-ph="">모두 빼기</button>';
    const row = (it) => `<label><input type="checkbox" data-k="${it.key}" ${st.picks.has(it.key) ? 'checked' : ''}> <span>${esc(it.name)}</span><span class="pg" data-pg="${it.key}"></span></label>`;
    $('#pick-sheets').innerHTML = ITEMS.filter((it) => it.area === 'sheets').map(row).join('');
    $('#pick-posters').innerHTML = ITEMS.filter((it) => it.area === 'print').map(row).join('');
    $('#n-cls').value = st.cls; $('#n-kids').value = st.kids; $('#n-spare').value = st.spare; $('#duplex').checked = !!st.duplex;
    const g = gradeClasses();
    $('#cls-hint').innerHTML = g.length ? `우리 학년 반 ${g.length}개(${esc(g.slice(0, 3).join(', '))}${g.length > 3 ? ' …' : ''})로 채웠어요. <a href="progress.html">반 바꾸기</a>` : '우리 학년 반을 <a href="progress.html">반별 진도표</a>에서 정해 두면 반 수가 저절로 채워져요.';
    $$('[data-k]').forEach((b) => b.addEventListener('change', () => { if (b.checked) st.picks.add(b.dataset.k); else st.picks.delete(b.dataset.k); remember(); count(); }));
    $$('[data-ph]').forEach((b) => b.addEventListener('click', () => {
      const ph = b.dataset.ph;
      [...st.picks].filter((k) => k.startsWith('s:')).forEach((k) => st.picks.delete(k));
      if (ph) PACK[ph].forEach((k) => st.picks.add('s:' + k));
      $$('[data-k]').forEach((x) => { x.checked = st.picks.has(x.dataset.k); });
      remember(); count();
    }));
    const num = (id, key, lo, hi) => $(id).addEventListener('input', () => { const v = parseInt($(id).value, 10); if (Number.isFinite(v)) { st[key] = Math.max(lo, Math.min(hi, v)); if (key !== 'cls') remember(); render(); } });
    num('#n-cls', 'cls', 1, 30); num('#n-kids', 'kids', 1, 60); num('#n-spare', 'spare', 0, 20);
    $('#duplex').addEventListener('change', () => { st.duplex = $('#duplex').checked; remember(); render(); });
  }

  /* ── 요청서 ── */
  const today = () => { const d = new Date(); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`; };
  function rows() {
    const per = st.kids + st.spare;
    return ITEMS.filter((it) => st.picks.has(it.key)).map((it) => {
      const p = pages[pkey(it)];
      const poster = it.area === 'print';
      const copies = poster ? st.cls : st.cls * per;
      const duplex = !poster && st.duplex && p >= 2;
      const sheets = p ? (duplex ? Math.ceil(p / 2) : p) * copies : 0;
      return { it, p, poster, copies, duplex, sheets, by: poster ? `반마다 1부 × ${st.cls}반` : `반마다 ${per}부(${st.kids}명+여분 ${st.spare}) × ${st.cls}반` };
    });
  }
  function render() {
    // 설정 칸 옆 쪽수
    ITEMS.forEach((it) => { const el = $(`[data-pg="${it.key}"]`); if (el) { const p = pages[pkey(it)]; el.textContent = p === undefined ? (st.picks.has(it.key) ? '세는 중…' : '') : p ? `${p}쪽` : '?'; } });
    const R = rows();
    const pending = R.some((r) => r.p === undefined);
    const totalCopies = R.reduce((a, r) => a + r.copies, 0), totalSheets = R.reduce((a, r) => a + r.sheets, 0);
    const keep = (k, d) => { const el = $(`[data-f="${k}"]`); return el ? el.textContent : d; };
    const who = keep('who', saved.who || (unit && unit.grade ? unit.grade : ''));
    $('#doc').innerHTML = `<h1>인쇄 요청서</h1>
      <table class="info"><tbody>
        <tr><th>요청</th><td data-f="who" contenteditable="true">${esc(who)}</td><th>요청일</th><td>${esc(today())}</td></tr>
        <tr><th>단원</th><td colspan="3">${esc(unit ? unit.title || '제목 없는 단원' : '빈 양식(단원 없이)')}${unit && unit.subjects ? ` <span class="by">(${esc(unit.subjects)})</span>` : ''}</td></tr>
        <tr><th>필요한 날</th><td data-f="due" contenteditable="true">${esc(keep('due', saved.due))}</td><th>용지·색</th><td data-f="paper" contenteditable="true">${esc(keep('paper', saved.paper))}</td></tr>
      </tbody></table>
      <table class="items"><thead><tr><th style="width:9mm">번호</th><th>자료</th><th style="width:15mm">쪽수</th><th style="width:15mm">인쇄</th><th style="width:17mm">부수</th><th style="width:20mm">장수(A4)</th></tr></thead>
      <tbody>${R.length ? R.map((r, i) => `<tr><td class="n">${i + 1}</td><td><b>${esc(r.it.name)}</b>${r.poster ? ' <span class="by">(게시물)</span>' : ''}<br><span class="by">${esc(r.by)}</span></td>
        <td class="n">${r.p === undefined ? '…' : r.p || '?'}</td><td class="n">${r.poster ? '단면' : r.duplex ? '양면' : '단면'}</td><td class="n">${r.copies.toLocaleString()}</td><td class="n">${r.p ? r.sheets.toLocaleString() : '…'}</td></tr>`).join('')
        : '<tr><td colspan="6" style="text-align:center;color:#8a8fac;padding:6mm">왼쪽에서 인쇄할 자료를 골라 주세요.</td></tr>'}</tbody>
      ${R.length ? `<tfoot><tr><td colspan="4" style="text-align:right">합계${pending ? ' (세는 중)' : ''}</td><td class="n">${totalCopies.toLocaleString()}부</td><td class="n">${totalSheets.toLocaleString()}장</td></tr></tfoot>` : ''}</table>
      <table class="info"><tbody><tr><th>부탁 말씀</th><td data-f="note" contenteditable="true">${esc(keep('note', saved.note))}</td></tr></tbody></table>
      <div class="sign"><div>요청한 사람 <span></span></div><div>받은 날 <span></span></div></div>
      <p class="foot">개념 탐구 공방 · 인쇄실 요청서 · 장수 = (양면이면 쪽수÷2 올림) × 부수</p>`;
    $$('#doc [data-f]').forEach((el) => {
      if (el.contentEditable === 'true' && 'contentEditable' in el) { try { el.contentEditable = 'plaintext-only'; } catch { /* 지원 안 하면 그대로 */ } }
      el.addEventListener('input', rememberDoc);
    });
  }

  renderCtrl();
  count();
})();
