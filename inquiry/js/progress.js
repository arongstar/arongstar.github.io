/* 🏫 반별 진도표 — 우리 학년 반(설정) × 단원 차시. 칸을 누르면 「그 차시까지 했어요」.
   기록: localStorage 'ci.progress.v1' = { 단원 id: { 반 이름: { upTo: 차시, dates: { 차시: 'YYYY-MM-DD' } } } }
   반 이름만 써요(학생·선생님 이름 없음). 이 기기에만 저장해요. */
(function () {
  const { $, $$, esc, qs, loadUnits, getUnit, settings, saveSettings, gradeClasses, toast } = window.CI;
  const D = window.CI_DATA;
  const KEY = 'ci.progress.v1';

  const load = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } };
  const save = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { toast('저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.'); } };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const md = (s) => { const m = /^\d{4}-(\d\d)-(\d\d)$/.exec(s || ''); return m ? `${+m[1]}/${+m[2]}` : ''; };

  /* 단원 차시 → [{no, ph, n}] (n = 그 단계 안에서 몇 번째) */
  function columns(u) {
    const out = [];
    D.PHASES.forEach((ph) => {
      const h = Math.max(0, Math.min(40, parseInt(((u.lessons.phases || {})[ph.id] || {}).hours, 10) || 0));
      for (let n = 1; n <= h; n++) out.push({ no: out.length + 1, ph, n });
    });
    if (!out.length) { const h = Math.max(0, Math.min(40, parseInt(u.hours, 10) || 0)); for (let i = 1; i <= h; i++) out.push({ no: i, ph: null, n: i }); }
    return out;
  }

  /* ── 우리 학년 반 정하기 ── */
  function renderClassSet() {
    const list = gradeClasses();
    $('#cls-now').textContent = list.length ? `— 지금 ${list.length}개 반 (${list.slice(0, 4).join(', ')}${list.length > 4 ? ' …' : ''})` : '— 아직 정하지 않았어요';
    $('#cls-count').innerHTML = Array.from({ length: 15 }, (_, i) => `<option value="${i + 1}">${i + 1}개 반</option>`).join('');
    $('#cls-count').value = String(list.length || 6);
    $('#cls-names').value = list.join(', ');
    if (!list.length) $('#cls-set').open = true;
  }
  $('#cls-fill').addEventListener('click', () => { const n = +$('#cls-count').value || 1; $('#cls-names').value = Array.from({ length: n }, (_, i) => `${i + 1}반`).join(', '); });
  $('#cls-save').addEventListener('click', () => {
    const names = [...new Set($('#cls-names').value.split(/[,，\n]/).map((x) => x.replace(/[#<>]/g, '').trim().slice(0, 12)).filter(Boolean))].slice(0, 20);
    if (!names.length) { toast('반 이름을 하나 이상 적어 주세요.'); return; }
    saveSettings({ classes: names });
    renderClassSet(); $('#cls-set').open = false; render();
    toast(`우리 학년 반 ${names.length}개를 저장했어요.`);
  });

  /* ── 단원 고르기 ── */
  const units = loadUnits();
  let unit = getUnit(qs('unit') || settings().currentId || '') || units[0] || null;
  const sel = $('#unit-sel');
  sel.innerHTML = units.length ? units.map((u) => `<option value="${esc(u.id)}">${esc(u.title || '(제목 없는 단원)')}${u.grade ? ' · ' + esc(u.grade) : ''}</option>`).join('') : '<option value="">단원이 없어요</option>';
  if (unit) sel.value = unit.id;
  sel.addEventListener('change', () => { unit = getUnit(sel.value); if (unit) { saveSettings({ currentId: unit.id }); history.replaceState(null, '', '?unit=' + encodeURIComponent(unit.id)); } render(); });

  function render() {
    const host = $('#prog');
    $('#edit-link').href = unit ? `unit.html?unit=${encodeURIComponent(unit.id)}#lessons` : 'unit.html';
    $('#req-link').href = unit ? `request.html?unit=${encodeURIComponent(unit.id)}` : 'request.html';
    if (!unit) { host.innerHTML = '<div class="empty">진도표를 만들 단원이 없어요. 처음 화면에서 새 단원을 만들거나 예시 단원을 불러와 주세요.</div>'; return; }
    const cls = gradeClasses();
    const cols = columns(unit);
    const title = `<h1>🏫 반별 진도표 — ${esc(unit.title || '제목 없는 단원')}</h1><p class="sub">${esc([unit.grade, unit.subjects, cols.length ? cols.length + '차시' : ''].filter(Boolean).join(' · '))} · ${esc(today())} 기준</p>`;
    if (!cls.length) { host.innerHTML = title + '<div class="empty">먼저 위 「🏫 우리 학년 반 정하기」에서 반을 정해 주세요.</div>'; return; }
    if (!cols.length) { host.innerHTML = title + `<div class="empty">이 단원에 차시 수가 없어요. <a href="unit.html?unit=${encodeURIComponent(unit.id)}#lessons">차시 흐름</a>에서 단계별 시간을 적으면 진도표가 생겨요.</div>`; return; }
    const all = load(), rec = all[unit.id] || {};
    const groups = [];
    cols.forEach((c) => { const g = groups[groups.length - 1]; if (g && g.ph === c.ph) g.n++; else groups.push({ ph: c.ph, n: 1 }); });
    const phRow = cols[0].ph ? `<tr><th rowspan="2" class="cn">반</th>${groups.map((g) => `<th class="ph" colspan="${g.n}" style="background:${g.ph.color}">${esc(g.ph.name)}</th>`).join('')}<th rowspan="2">다음 차시</th></tr>` : '';
    const noRow = `<tr>${cols[0].ph ? '' : '<th class="cn">반</th>'}${cols.map((c) => `<th scope="col">${c.no}</th>`).join('')}${cols[0].ph ? '' : '<th>다음 차시</th>'}</tr>`;
    const body = cls.map((name) => {
      const r = rec[name] || { upTo: 0, dates: {} }, up = Math.min(r.upTo || 0, cols.length);
      const next = cols[up];
      const nx = next ? `<b>${next.no}차시</b>${next.ph ? ` <span class="tiny muted">${esc(next.ph.name)}</span>` : ''}<br>
        <a class="tiny" href="plan.html?unit=${encodeURIComponent(unit.id)}${next.ph ? `&phase=${next.ph.id}&n=${next.n}` : ''}">📝 약안</a><a class="tiny" href="board.html?unit=${encodeURIComponent(unit.id)}&cls=${encodeURIComponent(name)}">🖐️ 칠판</a>` : '<b>✅ 다 했어요</b>';
      return `<tr><th scope="row" class="cn">${esc(name)}</th>${cols.map((c) => {
        const done = c.no <= up, isNext = c.no === up + 1;
        return `<td class="cell${done ? ' done' : ''}${isNext ? ' next' : ''}"${done && c.ph ? ` style="--phc:${c.ph.soft}"` : ''}><button type="button" data-c="${esc(name)}" data-no="${c.no}" aria-label="${esc(name)} ${c.no}차시 ${done ? '했어요' : '아직'}" aria-pressed="${done}">${done ? `✓<small>${md((r.dates || {})[c.no])}</small>` : ''}</button></td>`;
      }).join('')}<td class="nx">${nx}</td></tr>`;
    }).join('');
    const ups = cls.map((n) => Math.min((rec[n] || {}).upTo || 0, cols.length));
    const foot = `<tr><td class="cn tiny">마친 반</td>${cols.map((c) => `<td>${ups.filter((u) => u >= c.no).length || ''}</td>`).join('')}<td></td></tr>`;
    const lead = Math.max(...ups), lag = Math.min(...ups);
    host.innerHTML = title + `<div class="pg-scroll"><table class="pg"><thead>${phRow}${noRow}</thead><tbody>${body}</tbody><tfoot>${foot}</tfoot></table></div>
      <p class="sub" style="margin-top:2mm">가장 앞선 반 ${lead}차시 · 가장 늦은 반 ${lag}차시${lead - lag >= 2 ? ` · <b>반 사이 차이 ${lead - lag}차시</b>` : ''}</p>
      <p class="foot">개념 탐구 공방 · 반별 진도표 · 반 이름만 적어요</p>`;
    $$('[data-no]', host).forEach((b) => b.addEventListener('click', () => mark(b.dataset.c, +b.dataset.no)));
  }

  function mark(name, no) {
    const all = load(), rec = all[unit.id] = all[unit.id] || {};
    const r = rec[name] = rec[name] || { upTo: 0, dates: {} };
    r.dates = r.dates || {};
    const old = r.upTo || 0;
    r.upTo = old === no ? no - 1 : no;
    for (let k = old + 1; k <= r.upTo; k++) if (!r.dates[k]) r.dates[k] = today();
    Object.keys(r.dates).forEach((k) => { if (+k > r.upTo) delete r.dates[k]; });
    save(all); render();
    const b = $(`[data-c="${CSS.escape(name)}"][data-no="${no}"]`); if (b) b.focus();
  }

  renderClassSet();
  render();
})();
