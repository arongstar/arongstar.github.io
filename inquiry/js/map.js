/* 우리 학년 개념 지도 — 내 단원들의 개념적 렌즈·핵심어·핵심 문장을 한 표로 모아요.
   여러 단원에 나오는 개념은 같은 색으로 묶어 보여 줘요. (이 기기에 저장된 단원만 써요) */
(function () {
  const { $, esc, T, loadUnits, qs } = window.CI;

  const COLORS = [['#ffe8a3', '#7a5a00'], ['#cdebd9', '#0b5e43'], ['#d6e4ff', '#1e4fa8'], ['#ffd9e3', '#9c2650'], ['#e6dcff', '#5a3ab0'], ['#ffe0cc', '#9a4a12'], ['#d4f1f4', '#136b78'], ['#eceef6', '#3d4366']];
  const norm = (s) => String(s || '').replace(/\s+/g, '').toLowerCase();
  const gradeNum = (g) => parseInt(String(g || '').replace(/[^0-9]/g, ''), 10) || 99;
  const termNum = (p) => (/2/.test(p || '') ? 2 : /1/.test(p || '') ? 1 : 3);

  const all = loadUnits();
  const grades = [...new Set(all.map((u) => (u.grade || '').trim()).filter(Boolean))].sort((a, b) => gradeNum(a) - gradeNum(b));
  const state = { grade: grades.includes(qs('grade')) ? qs('grade') : '' };

  function conceptsOf(u) {
    const list = [...u.keywords, u.lens].map((x) => String(x || '').trim()).filter(Boolean);
    const seen = new Set();
    return list.filter((x) => { const k = norm(x); if (seen.has(k)) return false; seen.add(k); return true; });
  }
  function render() {
    const units = all.filter((u) => !state.grade || (u.grade || '').trim() === state.grade)
      .sort((a, b) => gradeNum(a.grade) - gradeNum(b.grade) || termNum(a.period) - termNum(b.period) || String(a.title).localeCompare(String(b.title), 'ko'));
    const host = $('#map');
    if (!units.length) { host.innerHTML = `<div class="empty">${all.length ? '이 학년 단원이 없어요.' : '아직 단원이 없어요. <a href="unit.html?new=1">새 단원</a>을 만들거나 <a href="index.html#examples">예시 단원</a>을 불러와 주세요.'}</div>`; return; }

    // 여러 단원에 나오는 개념 (같은 이름의 단원 — 사본·받은 단원 — 은 하나로 셉니다)
    const where = new Map();
    units.forEach((u) => conceptsOf(u).forEach((c) => {
      const k = norm(c);
      if (!where.has(k)) where.set(k, { name: c, units: [], titles: new Set() });
      const w = where.get(k), t = norm(u.title) || u.id;
      if (!w.titles.has(t)) { w.titles.add(t); w.units.push(u); }
    }));
    const shared = [...where.values()].filter((x) => x.units.length > 1).sort((a, b) => b.units.length - a.units.length || a.name.localeCompare(b.name, 'ko'));
    const color = new Map(shared.map((x, i) => [norm(x.name), COLORS[i % COLORS.length]]));
    const chip = (c) => { const col = color.get(norm(c)); return `<span class="cc${col ? ' on' : ''}"${col ? ` style="background:${col[0]};color:${col[1]}"` : ''}>${esc(c)}</span>`; };
    const marked = (text) => {
      let h = esc(text);
      shared.forEach((x) => {
        const w = esc(x.name); if (w.length < 2) return;
        const col = color.get(norm(x.name));
        h = h.split(w).join(`<mark style="background:${col[0]};color:${col[1]}">${w}</mark>`);
      });
      return h;
    };

    host.innerHTML = `
      <h1>🗺️ ${esc(state.grade || '우리 학년')} 개념 지도 <small>${units.length}개 단원</small></h1>
      <section class="shared">
        <h2>🔗 여러 단원에 나오는 개념</h2>
        ${shared.length ? `<ul>${shared.map((x) => `<li>${chip(x.name)} <b>${x.units.length}개 단원</b> <span class="muted">${x.units.map((u) => esc(u.title || '(제목 없음)')).join(' · ')}</span></li>`).join('')}</ul>`
          : '<p class="muted">아직 두 단원 이상에 함께 나오는 개념이 없어요. 핵심어나 개념적 렌즈를 같은 낱말로 적으면 여기에 모여요.</p>'}
      </section>
      <table>
        <thead><tr><th style="width:19%">단원</th><th style="width:11%">개념적 렌즈</th><th style="width:20%">${esc(T('keyword'))}</th><th>${esc(T('gen'))}</th><th style="width:17%">${esc(T('unitQ'))}</th></tr></thead>
        <tbody>${units.map((u) => {
          const gens = u.gens.filter((g) => g.text.trim());
          return `<tr>
            <td><a class="ut" href="unit.html?unit=${encodeURIComponent(u.id)}">${esc(u.title || '(제목 없는 단원)')}</a><div class="meta">${esc([u.grade, u.subjects, u.period].filter(Boolean).join(' · '))}</div></td>
            <td>${u.lens ? chip(u.lens) : '<span class="muted">—</span>'}</td>
            <td>${u.keywords.length ? u.keywords.map(chip).join(' ') : '<span class="muted">—</span>'}</td>
            <td>${gens.length ? `<ol>${gens.map((g) => `<li>${marked(g.text)}</li>`).join('')}</ol>` : '<span class="muted">—</span>'}</td>
            <td class="q">${u.unitQuestion ? esc(u.unitQuestion) : '<span class="muted">—</span>'}</td></tr>`;
        }).join('')}</tbody>
      </table>
      <p class="foot">개념 탐구 공방(arongstar.kr/inquiry) · 이 기기에 저장된 단원으로 만들었어요. 같은 색은 여러 단원에 함께 나오는 개념이에요.</p>`;
    document.title = `${state.grade || '우리 학년'} 개념 지도 · 개념 탐구 공방`;
  }

  const sel = $('#grade-sel');
  sel.innerHTML = `<option value="">모든 학년 (${all.length}개 단원)</option>` + grades.map((g) => `<option value="${esc(g)}" ${g === state.grade ? 'selected' : ''}>${esc(g)} (${all.filter((u) => (u.grade || '').trim() === g).length}개)</option>`).join('');
  sel.addEventListener('change', () => { state.grade = sel.value; history.replaceState(null, '', state.grade ? `?grade=${encodeURIComponent(state.grade)}` : location.pathname); render(); });
  render();
})();
