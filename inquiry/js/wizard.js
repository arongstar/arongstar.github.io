/* 단원 설계 도우미 — 경기도 「깊이있는 수업 프레임워크」 3단계 흐름 + Erickson 용어 */
(function () {
  const { $, $$, esc, uid, qs, clean, debounce, josa, T, putUnit, getUnit, settings, saveSettings, blankUnit, toast, copyText, exportUnits, standardsIndex, subjectEntries, integAlternate, findStandard, curriculum } = window.CI;
  const D = window.CI_DATA;
  const K = window.CI_CHECK;

  let unit = null;
  let step = 'info';

  const STEPS = [
    { id: 'info', stage: '1단계 · 교육과정 살펴보기', title: () => '단원 정보' },
    { id: 'standards', title: () => '성취기준 고르기' },
    { id: 'ideas', title: () => '핵심 아이디어·내용 요소' },
    { id: 'keywords', title: () => T('keyword') + ' 뽑기' },
    { id: 'lens', title: () => '개념적 렌즈' },
    { id: 'gens', title: () => T('gen') },
    { id: 'questions', title: () => '탐구 질문 사다리' },
    { id: 'kud', stage: '2단계 · 학습으로의 평가 설계', title: () => 'KUD 정하기' },
    { id: 'grasps', title: () => 'GRASPS 전이 과제' },
    { id: 'lessons', stage: '3단계 · 수업 설계', title: () => '차시 흐름' },
    { id: 'summary', title: () => '한 장 요약·내보내기' },
  ];

  function isDone(id) {
    const u = unit;
    switch (id) {
      case 'info': return !!u.title.trim();
      case 'standards': return u.standards.length > 0;
      case 'ideas': return clean(u.coreIdeas).length + clean(u.know).length > 0;
      case 'keywords': return u.keywords.length >= 2;
      case 'lens': return !!u.lens;
      case 'gens': return u.gens.filter((g) => g.text.trim()).length >= 2;
      case 'questions': return u.questions.filter((q) => q.text.trim()).length >= 3;
      case 'kud': return clean(u.kud.know).length + clean(u.kud.do).length + clean(u.kud.understand).length > 0;
      case 'grasps': return !!(u.grasps.goal.trim() && u.grasps.product.trim());
      case 'lessons': return Object.values(u.lessons.phases || {}).some((p) => p && (p.activities || (p.routines || []).length));
      default: return false;
    }
  }

  /* ── 저장 ── */
  const saveNow = () => {
    putUnit(unit);
    $('#side-saved').textContent = '저장했어요 · ' + new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    $('#side-title').textContent = unit.title || '새 단원';
    renderSteps(false);
  };
  const save = debounce(saveNow, 350);

  /* ── 단계 목록 ── */
  function renderSteps(full = true) {
    const ol = $('#step-list');
    ol.innerHTML = STEPS.map((s, i) => `${s.stage ? `<li class="stage" aria-hidden="true">${s.stage}</li>` : ''}<li class="${isDone(s.id) ? 'done' : ''}"><button type="button" data-step="${s.id}" ${s.id === step ? 'aria-current="step"' : ''}><span class="n">${isDone(s.id) ? '✓' : i + 1}</span>${esc(s.title())}</button></li>`).join('');
    $$('#step-list button').forEach((b) => b.addEventListener('click', () => go(b.dataset.step)));
    const sel = $('#step-select');
    sel.innerHTML = STEPS.map((s, i) => `<option value="${s.id}" ${s.id === step ? 'selected' : ''}>${i + 1}. ${esc(s.title())}${isDone(s.id) ? ' ✓' : ''}</option>`).join('');
  }
  function go(id) {
    step = id;
    history.replaceState(null, '', `?unit=${encodeURIComponent(unit.id)}#${id}`);
    renderSteps();
    renderPanel();
    const p = $('#panel');
    if (p.getBoundingClientRect().top < 0) window.scrollTo({ top: 0, behavior: 'smooth' });
    const h = p.querySelector('h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }

  /* ── 공통 조각 ── */
  function termToggle() {
    const gg = settings().term !== 'gen';
    return `<div class="term-toggle" role="group" aria-label="용어 고르기">
      <button type="button" data-term="gg" aria-pressed="${gg}">경기도식: 핵심 문장</button>
      <button type="button" data-term="gen" aria-pressed="${!gg}">일반: 일반화</button></div>`;
  }
  function head(title, why) {
    return `<div class="panel-head"><div style="flex:1;min-width:240px"><h2>${title}</h2>${why ? `<p class="why">${why}</p>` : ''}</div>${termToggle()}</div>`;
  }
  function foot() {
    const i = STEPS.findIndex((s) => s.id === step);
    const prev = STEPS[i - 1], next = STEPS[i + 1];
    return `<div class="panel-foot">
      ${prev ? `<button class="btn ghost" type="button" data-go="${prev.id}">← ${esc(prev.title())}</button>` : ''}
      <span class="spacer"></span>
      <button class="btn" type="button" data-ai>🤖 AI에게 도움받기</button>
      ${next ? `<button class="btn primary" type="button" data-go="${next.id}">${esc(next.title())} →</button>` : ''}
    </div>`;
  }
  function bindCommon(panel) {
    $$('[data-go]', panel).forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
    $$('[data-ai]', panel).forEach((b) => b.addEventListener('click', openAI));
    $$('[data-term]', panel).forEach((b) => b.addEventListener('click', () => { saveSettings({ term: b.dataset.term }); renderSteps(); renderPanel(); }));
  }

  /* 목록 편집기: arr 를 직접 고쳐요 (입력 중에는 다시 그리지 않아 커서가 유지돼요) */
  function listEditor(host, arr, opts = {}) {
    const { placeholder = '', addLabel = '＋ 추가', multiline = false, label = '항목' } = opts;
    function draw() {
      host.innerHTML = `<div class="list-edit">${arr.map((v, i) => `<div class="item">
        ${multiline ? `<textarea rows="2" aria-label="${esc(label)} ${i + 1}" data-i="${i}" placeholder="${esc(placeholder)}">${esc(v)}</textarea>` : `<input type="text" aria-label="${esc(label)} ${i + 1}" data-i="${i}" value="${esc(v)}" placeholder="${esc(placeholder)}">`}
        <button class="btn ghost icon-only" type="button" data-del="${i}" aria-label="${esc(label)} ${i + 1} 지우기">✕</button></div>`).join('')}
        <div><button class="btn sm" type="button" data-add>${addLabel}</button></div></div>`;
      $$('[data-i]', host).forEach((el) => el.addEventListener('input', () => { arr[+el.dataset.i] = el.value; save(); opts.onInput && opts.onInput(); }));
      $$('[data-del]', host).forEach((b) => b.addEventListener('click', () => { arr.splice(+b.dataset.del, 1); draw(); save(); opts.onInput && opts.onInput(); }));
      $('[data-add]', host).addEventListener('click', () => { arr.push(''); draw(); const els = $$('[data-i]', host); els[els.length - 1].focus(); });
    }
    if (!arr.length && opts.startOne !== false) arr.push('');
    draw();
    return { redraw: draw };
  }

  /* ───────────── 1. 단원 정보 ───────────── */
  function rInfo(p) {
    p.innerHTML = head('단원 정보', '어떤 단원을 설계하는지 적어요. 모든 칸이 필수는 아니에요. 개념기반 탐구는 여러 수업 방식 가운데 하나예요. 단원 성격에 맞을 때 골라 써요.') + `
      <div class="inline-fields">
        <div class="field" style="grid-column:1/-1"><label for="f-title">단원명</label><input id="f-title" type="text" placeholder="예: 우리 지역의 변화" value="${esc(unit.title)}"></div>
        <div class="field"><label for="f-grade">학년</label><input id="f-grade" type="text" placeholder="예: 4학년" value="${esc(unit.grade)}"></div>
        <div class="field"><label for="f-subj">교과</label><input id="f-subj" type="text" placeholder="예: 사회 (여러 교과면 쉼표로)" value="${esc(unit.subjects)}"></div>
        <div class="field"><label for="f-hours">차시 수</label><input id="f-hours" type="number" min="1" max="80" placeholder="예: 10" value="${esc(unit.hours)}"></div>
        <div class="field"><label for="f-period">시기</label><input id="f-period" type="text" placeholder="예: 2학기 9~10월" value="${esc(unit.period)}"></div>
      </div>
      <div class="field"><label for="f-theme">초학문 주제 (선택)</label>
        <select id="f-theme"><option value="">고르지 않음</option>${D.THEMES.map((t) => `<option ${unit.theme === t.name ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}<option value="__custom" ${unit.theme && !D.THEMES.some((t) => t.name === unit.theme) ? 'selected' : ''}>직접 쓰기</option></select>
        <div class="hint" id="theme-desc"></div>
        <input id="f-theme-custom" type="text" class="${unit.theme && !D.THEMES.some((t) => t.name === unit.theme) ? '' : 'hidden'}" style="margin-top:6px" aria-label="초학문 주제 직접 쓰기" placeholder="예: 우리가 함께 사는 방법" value="${esc(unit.theme && !D.THEMES.some((t) => t.name === unit.theme) ? unit.theme : '')}">
      </div>
      <div class="field"><span style="font-weight:800;font-size:.92rem">기르고 싶은 학습자 모습 (선택, 칠판 안내표에 들어가요)</span>
        <div class="chips" style="margin-top:6px" id="learner">${D.LEARNER_TRAITS.map((t) => `<button type="button" class="chip" aria-pressed="${unit.learner.includes(t)}" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
        <div class="hint">IB 학습자상을 참고한 예시예요. 학교·학급에서 쓰는 말로 바꿔도 돼요.</div>
      </div>
      <div class="field"><label for="f-note">메모 (선택)</label><textarea id="f-note" placeholder="단원을 이렇게 설계한 까닭, 학생들의 관심사 등 (학생 개인정보는 쓰지 마세요)">${esc(unit.note)}</textarea></div>
      <div class="note privacy"><b>🔒 개인정보</b><span>이 도우미에는 학생 이름·번호·사진·평가 기록을 넣지 않아요. 입력한 내용은 이 기기 브라우저에만 저장돼요.</span></div>` + foot();
    const bind = (id, key) => $(id, p).addEventListener('input', (e) => { unit[key] = e.target.value; save(); });
    bind('#f-title', 'title'); bind('#f-grade', 'grade'); bind('#f-subj', 'subjects'); bind('#f-hours', 'hours'); bind('#f-period', 'period'); bind('#f-note', 'note');
    const themeSel = $('#f-theme', p), custom = $('#f-theme-custom', p), desc = $('#theme-desc', p);
    const showDesc = () => { const t = D.THEMES.find((x) => x.name === themeSel.value); desc.textContent = t ? t.desc : '여러 교과를 묶는 큰 주제예요. 단일 교과 단원이면 비워 둬도 돼요.'; };
    showDesc();
    themeSel.addEventListener('change', () => {
      if (themeSel.value === '__custom') { custom.classList.remove('hidden'); custom.focus(); unit.theme = custom.value; }
      else { custom.classList.add('hidden'); unit.theme = themeSel.value; }
      showDesc(); save();
    });
    custom.addEventListener('input', () => { unit.theme = custom.value; save(); });
    $$('#learner .chip', p).forEach((b) => b.addEventListener('click', () => {
      const t = b.dataset.t; const on = unit.learner.includes(t);
      unit.learner = on ? unit.learner.filter((x) => x !== t) : [...unit.learner, t];
      b.setAttribute('aria-pressed', String(!on)); save();
    }));
  }

  /* ───────────── 2. 성취기준 ───────────── */
  function rStandards(p) {
    const C = curriculum();
    const idx = standardsIndex();
    const subjects = [...new Set(idx.map((s) => s.subject))].filter(Boolean);
    const bands = [...new Set(idx.map((s) => s.gradeBand))].filter(Boolean);
    const guessSubj = subjects.find((s) => unit.subjects.includes(s)) || '';
    const g = parseInt(unit.grade, 10);
    const guessBand = bands.find((b) => (g && (b.includes(String(g)) || (g <= 2 && b.includes('1~2')) || (g >= 3 && g <= 4 && b.includes('3~4')) || (g >= 5 && b.includes('5~6'))))) || '';
    p.innerHTML = head('성취기준 고르기', '단원은 성취기준에서 출발해요. 성취기준 코드와 문장은 원문 그대로 써요.') + `
      ${C && idx.length ? `<div class="note blue small" style="margin-bottom:12px">📚 2022 개정 교육과정 성취기준 ${idx.length.toLocaleString()}개를 불러왔어요. (출처: NCIC 국가교육과정정보센터 원문 · <a href="sources.html">자세히</a>) 코드, 교과, 학년군, 낱말로 찾아요.</div>
      <div class="inline-fields">
        <div class="field"><label for="s-subj">교과</label><select id="s-subj"><option value="">전체</option>${subjects.map((s) => `<option ${s === guessSubj ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>
        <div class="field"><label for="s-band">학년군</label><select id="s-band"><option value="">전체</option>${bands.map((b) => `<option ${b === guessBand ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></div>
        <div class="field" style="grid-column: span 2"><label for="s-q">코드나 낱말</label><input id="s-q" type="search" placeholder="예: 4사01, 지역, 생태계"></div>
      </div>
      ${integAlternate() ? `<div class="row small" style="margin:-4px 0 10px"><span style="font-weight:800">1~2학년 통합교과</span>
        <div class="term-toggle" role="group" aria-label="통합교과 판 고르기">
          <button type="button" data-integ="current" aria-pressed="${(settings().integ || 'current') === 'current'}">현행 (2022.12 고시)</button>
          <button type="button" data-integ="rev2026" aria-pressed="${settings().integ === 'rev2026'}">2026 개정 (2028.3.부터)</button></div>
        <span class="tiny muted">지금 학교에서 쓰는 것은 「현행」(2024.3.~2028.2. 적용)이에요. 2026 개정판에는 「건강한 생활」이 새로 생겨요.</span></div>` : ''}
      <div class="std-results" id="s-results" role="list" aria-label="찾은 성취기준"></div>
      <p class="tiny muted" id="s-count" style="margin-top:4px"></p>`
      : `<div class="note" style="margin-bottom:12px">📭 성취기준 자료 파일(data/curriculum.js)을 찾지 못했어요. 아래에 성취기준 코드와 문장을 직접 적어 주세요. 직접 적은 성취기준은 「원문 확인 필요」로 표시돼요. <a href="https://ncic.re.kr/" target="_blank" rel="noopener">국가교육과정정보센터(NCIC)</a>에서 원문을 확인할 수 있어요.</div>`}
      <h3 style="margin-top:20px">고른 성취기준 <span class="tag" id="picked-n">${unit.standards.length}개</span></h3>
      <div class="picked" id="picked"></div>
      <details style="margin-top:16px" ${C && idx.length ? '' : 'open'}><summary style="font-weight:800;cursor:pointer">✍️ 직접 적기</summary>
        <div class="inline-fields" style="margin-top:10px">
          <div class="field"><label for="m-code">코드</label><input id="m-code" type="text" placeholder="예: [4사01-01]"></div>
          <div class="field" style="grid-column: span 3"><label for="m-text">성취기준 문장</label><input id="m-text" type="text" placeholder="원문 그대로 적어 주세요"></div>
        </div>
        <button class="btn sm" type="button" id="m-add">＋ 성취기준 추가</button>
        <p class="hint tiny muted">코드를 모르면 비워 두세요. 코드를 지어내지 마세요.</p>
      </details>` + foot();

    function drawPicked() {
      $('#picked-n', p).textContent = unit.standards.length + '개';
      const host = $('#picked', p);
      if (!unit.standards.length) { host.innerHTML = '<div class="empty">아직 고른 성취기준이 없어요.</div>'; return; }
      host.innerHTML = unit.standards.map((s, i) => {
        const official = s.code ? findStandard(s.code, s.text) : null;
        const differs = official && official.text.replace(/\s/g, '') !== String(s.text).replace(/\s/g, '');
        return `<div class="std-item"><div class="code">${esc(s.code || '코드 없음')}</div><div class="txt">${esc(s.text)}
          <div class="sub">${esc([s.subject, s.gradeBand, s.version].filter(Boolean).join(' · '))} ${s.verified === false ? '<span class="tag" style="background:var(--warn-soft);color:var(--warn)">원문 확인 필요</span>' : '<span class="tag" style="background:var(--ok-soft);color:var(--ok)">자료에서 고름</span>'}
          ${differs ? `<button class="btn sm" type="button" data-fix="${i}" style="margin-left:6px">자료 원문으로 바꾸기</button>` : ''}</div></div>
          <button class="btn ghost icon-only" type="button" data-rm="${i}" aria-label="${esc(s.code || '성취기준')} 빼기">✕</button></div>`;
      }).join('');
      $$('[data-rm]', host).forEach((b) => b.addEventListener('click', () => { unit.standards.splice(+b.dataset.rm, 1); drawPicked(); drawResults(); save(); }));
      $$('[data-fix]', host).forEach((b) => b.addEventListener('click', () => {
        const s = unit.standards[+b.dataset.fix]; const o = findStandard(s.code);
        Object.assign(s, { code: o.code, text: o.text, subject: o.subject, gradeBand: o.gradeBand, version: o.version || '', verified: true }); drawPicked(); save();
      }));
    }
    function drawResults() {
      const host = $('#s-results', p); if (!host) return;
      const subj = $('#s-subj', p).value, band = $('#s-band', p).value, q = $('#s-q', p).value.trim();
      const terms = q.split(/\s+/).filter(Boolean);
      const norm = (x) => x.replace(/[\[\]\s-]/g, '').toLowerCase();
      let res = idx.filter((s) => (!subj || s.subject === subj) && (!band || s.gradeBand === band) &&
        terms.every((t) => norm(s.code).includes(norm(t)) || s.text.includes(t) || s.subject.includes(t) || (s.area || '').includes(t)));
      const total = res.length;
      res = res.slice(0, 80);
      const hl = (txt) => { let h = esc(txt); terms.forEach((t) => { if (t.length >= 1 && !/[\[\]-]/.test(t)) h = h.split(esc(t)).join(`<mark>${esc(t)}</mark>`); }); return h; };
      host.innerHTML = res.length ? res.map((s) => {
        const picked = unit.standards.some((x) => norm(x.code || '') === norm(s.code));
        return `<div class="std-item" role="listitem"><div class="code">${esc(s.code)}</div><div class="txt">${hl(s.text)}<div class="sub">${esc([s.subject, s.gradeBand, s.area, s.version].filter(Boolean).join(' · '))}</div></div>
          <button class="btn sm ${picked ? 'ghost' : 'star'}" type="button" data-add="${esc(s.code)}" ${picked ? 'disabled' : ''}>${picked ? '고름' : '＋ 고르기'}</button></div>`;
      }).join('') : '<div class="empty">찾는 성취기준이 없어요. 낱말을 바꾸거나 교과·학년군을 「전체」로 바꿔 보세요.</div>';
      $('#s-count', p).textContent = total > 80 ? `${total}개 가운데 80개를 보여 줘요. 낱말을 더 넣어 좁혀 보세요.` : `${total}개를 찾았어요.`;
      $$('[data-add]', host).forEach((b) => b.addEventListener('click', () => {
        const s = idx.find((x) => x.code === b.dataset.add);
        unit.standards.push({ code: s.code, text: s.text, subject: s.subject, gradeBand: s.gradeBand, version: s.version || '', verified: true });
        if (!unit.subjects && s.subject) unit.subjects = s.subject;
        drawPicked(); drawResults(); save();
      }));
    }
    $$('[data-integ]', p).forEach((b) => b.addEventListener('click', () => { saveSettings({ integ: b.dataset.integ }); renderPanel(); }));
    if ($('#s-results', p)) {
      ['#s-subj', '#s-band'].forEach((id) => $(id, p).addEventListener('change', drawResults));
      $('#s-q', p).addEventListener('input', debounce(drawResults, 200));
      drawResults();
    }
    $('#m-add', p).addEventListener('click', () => {
      const code = $('#m-code', p).value.trim(), text = $('#m-text', p).value.trim();
      if (!text) { toast('성취기준 문장을 적어 주세요.'); $('#m-text', p).focus(); return; }
      const off = code ? findStandard(code) : null;
      if (off) { unit.standards.push({ code: off.code, text: off.text, subject: off.subject, gradeBand: off.gradeBand, version: off.version || '', verified: true }); toast('자료에 있는 원문으로 넣었어요.'); }
      else unit.standards.push({ code, text, verified: false });
      $('#m-code', p).value = ''; $('#m-text', p).value = '';
      drawPicked(); if ($('#s-results', p)) drawResults(); save();
    });
    drawPicked();
  }

  /* ───────────── 3. 핵심 아이디어·내용 요소 ───────────── */
  function rIdeas(p) {
    const C = curriculum();
    // 고른 성취기준이 속한 교과·영역의 핵심 아이디어와 내용 요소 후보
    const sugg = [];
    const content = { know: [], doSkills: [], values: [] };
    if (C) {
      const codes = unit.standards.map((s) => String(s.code || '').replace(/[\[\]\s]/g, ''));
      subjectEntries().forEach((s) => {
        if (!(s.standards || []).some((st) => codes.includes(String(st.code).replace(/[\[\]\s]/g, '')))) return;
        (s.coreIdeas || []).forEach((ci) => { if (ci && !sugg.includes(ci)) sugg.push(ci); });
        const ct = s.content || {};
        [['knowledge', 'know'], ['process', 'doSkills'], ['values', 'values']].forEach(([from, to]) => (ct[from] || []).forEach((x) => { if (x && !content[to].includes(x)) content[to].push(x); }));
      });
    }
    const chipList = (arr, key) => (arr.length ? `<div class="chips" data-sg="${key}" style="margin-bottom:8px">${arr.slice(0, 14).map((c, i) => `<button type="button" class="chip" data-i="${i}" style="font-size:.82rem;text-align:left;border-radius:10px">＋ ${esc(c)}</button>`).join('')}</div>` : '');
    p.innerHTML = head('핵심 아이디어·내용 요소', '교육과정 내용 체계에서 이 단원과 이어지는 핵심 아이디어와 내용 요소(지식·이해 / 과정·기능 / 가치·태도)를 적어요. 다음 단계에서 핵심어를 뽑는 재료가 돼요.') + `
      <h3>핵심 아이디어</h3>
      ${sugg.length ? `<p class="small muted">고른 성취기준이 속한 영역의 핵심 아이디어예요(교육과정 원문). 누르면 아래에 들어가요.</p><div class="chips" id="ci-sugg" style="margin-bottom:10px">${sugg.map((c, i) => `<button type="button" class="chip" data-s="${i}" style="text-align:left;border-radius:12px">＋ ${esc(c)}</button>`).join('')}</div>` : `<p class="small muted">${C ? '성취기준을 고르면 그 영역의 핵심 아이디어를 보여 드려요.' : '교육과정 문서(내용 체계)의 핵심 아이디어를 옮겨 적어 주세요.'}</p>`}
      <div id="ed-ci"></div>
      <h3 style="margin-top:22px">내용 요소</h3>
      ${content.know.length + content.doSkills.length + content.values.length ? '<p class="small muted">내용 체계에 있는 내용 요소 후보예요. 이 단원에 맞는 것만 골라 넣어요.</p>' : ''}
      <div class="grid c3">
        <div><label>지식·이해</label>${chipList(content.know, 'know')}<div id="ed-know"></div></div>
        <div><label>과정·기능</label>${chipList(content.doSkills, 'doSkills')}<div id="ed-do"></div></div>
        <div><label>가치·태도</label>${chipList(content.values, 'values')}<div id="ed-val"></div></div>
      </div>` + foot();
    const eds = {
      coreIdeas: listEditor($('#ed-ci', p), unit.coreIdeas, { multiline: true, placeholder: '핵심 아이디어 문장', label: '핵심 아이디어' }),
      know: listEditor($('#ed-know', p), unit.know, { placeholder: '예: 지역의 변화 모습', label: '지식·이해' }),
      doSkills: listEditor($('#ed-do', p), unit.doSkills, { placeholder: '예: 자료 비교하기', label: '과정·기능' }),
      values: listEditor($('#ed-val', p), unit.values, { placeholder: '예: 지역에 대한 관심', label: '가치·태도' }),
    };
    const put = (key, text) => {
      const arr = unit[key];
      if (arr.includes(text)) return toast('이미 들어 있어요.');
      const emptyAt = arr.findIndex((x) => !x.trim());
      if (emptyAt >= 0) arr[emptyAt] = text; else arr.push(text);
      eds[key].redraw(); save(); toast('넣었어요.');
    };
    $$('#ci-sugg [data-s]', p).forEach((b) => b.addEventListener('click', () => put('coreIdeas', sugg[+b.dataset.s])));
    $$('[data-sg]', p).forEach((box) => $$('[data-i]', box).forEach((b) => b.addEventListener('click', () => put(box.dataset.sg, content[box.dataset.sg][+b.dataset.i]))));
  }

  /* ───────────── 4. 핵심어(개념) ───────────── */
  function rKeywords(p) {
    const texts = [...unit.standards.map((s) => s.text), ...unit.coreIdeas, ...unit.know, ...unit.doSkills, ...unit.values];
    const sugg = K.suggestKeywords(texts, unit.subjects);
    const subj = Object.keys(D.CONCEPT_BANK).filter((k) => k !== '공통' && unit.subjects.includes(k));
    const bank = [...new Set([...(subj.flatMap((k) => D.CONCEPT_BANK[k])), ...D.CONCEPT_BANK['공통']])];
    p.innerHTML = head(`${T('keyword')} 뽑기`, '핵심어는 한두 낱말로 된 추상적인 개념이에요. (예: 변화, 공동체, 에너지) 특정 지명·사건 이름 같은 사실은 개념이 아니에요. 단원에 3~6개 정도가 알맞아요.') + `
      <h3>이 단원의 ${T('keyword')} <span class="tag" id="kw-n"></span></h3>
      <div class="chips" id="kw-list" style="margin-bottom:10px"></div>
      <div class="row" style="max-width:520px"><input id="kw-in" type="text" aria-label="${T('keyword')} 직접 넣기" placeholder="직접 넣기 (예: 상호의존)" style="flex:1"><button class="btn" type="button" id="kw-add">넣기</button></div>
      <h3 style="margin-top:22px">성취기준과 내용 요소에서 찾은 후보</h3>
      ${sugg.length ? `<div class="chips" id="kw-sugg">${sugg.map((w) => `<button type="button" class="chip" data-w="${esc(w)}">${esc(w)}</button>`).join('')}</div><p class="tiny muted" style="margin-top:6px">규칙으로 찾은 후보예요. 개념이 아닌 낱말도 섞일 수 있어요.</p>` : '<p class="small muted">성취기준이나 내용 요소를 먼저 적으면 후보를 찾아 드려요.</p>'}
      <details style="margin-top:14px"><summary style="font-weight:800;cursor:pointer">${esc(subj.join('·') || '공통')} 개념어 더 보기</summary>
        <div class="chips" id="kw-bank" style="margin-top:8px">${bank.map((w) => `<button type="button" class="chip" data-w="${esc(w)}">${esc(w)}</button>`).join('')}</div></details>` + foot();
    function draw() {
      $('#kw-n', p).textContent = unit.keywords.length + '개';
      $('#kw-list', p).innerHTML = unit.keywords.length ? unit.keywords.map((w, i) => `<button type="button" class="chip" aria-pressed="true" data-rm="${i}" aria-label="${esc(w)} 빼기">${esc(w)} <span class="x" aria-hidden="true">✕</span></button>`).join('') : '<span class="muted small">아래 후보를 누르거나 직접 넣어 주세요.</span>';
      $$('#kw-list [data-rm]', p).forEach((b) => b.addEventListener('click', () => { unit.keywords.splice(+b.dataset.rm, 1); draw(); save(); }));
      $$('#kw-sugg [data-w], #kw-bank [data-w]', p).forEach((b) => b.setAttribute('aria-pressed', String(unit.keywords.includes(b.dataset.w))));
    }
    const add = (w) => { w = w.trim(); if (!w) return; if (unit.keywords.includes(w)) unit.keywords = unit.keywords.filter((x) => x !== w); else unit.keywords.push(w); draw(); save(); };
    $$('#kw-sugg [data-w], #kw-bank [data-w]', p).forEach((b) => b.addEventListener('click', () => add(b.dataset.w)));
    $('#kw-add', p).addEventListener('click', () => { add($('#kw-in', p).value); $('#kw-in', p).value = ''; $('#kw-in', p).focus(); });
    $('#kw-in', p).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#kw-add', p).click(); } });
    draw();
  }

  /* ───────────── 5. 개념적 렌즈 ───────────── */
  function rLens(p) {
    const all = [...D.KEY_CONCEPTS.map((c) => ({ ...c, pyp: true })), ...D.OTHER_LENSES];
    const isCustom = unit.lens && !all.some((c) => c.name === unit.lens);
    p.innerHTML = head('개념적 렌즈 고르기', '개념적 렌즈는 단원 전체를 바라보는 “안경” 같은 큰 개념 하나예요. 사실 학습을 개념 수준의 생각으로 끌어올려 줘요. (경기도 프레임워크에서는 「연결개념」, 선택 사항이에요.)') + `
      <p class="small"><span class="pyp tag" style="background:var(--star);color:#5a4100">PYP</span> 표시는 IB PYP의 7가지 핵심 개념이에요.</p>
      <div class="lens-grid" id="lens-grid">${all.map((c) => `<button type="button" class="lens" data-l="${esc(c.name)}" aria-pressed="${unit.lens === c.name}"><b>${esc(c.name)}${c.pyp ? '<span class="pyp">PYP</span>' : ''}</b><span class="m">${esc(c.meaning)}</span><span class="q">${esc(c.question)}</span></button>`).join('')}</div>
      <div class="inline-fields" style="margin-top:16px">
        <div class="field"><label for="lens-custom">직접 쓰기</label><input id="lens-custom" type="text" placeholder="예: 정체성" value="${esc(isCustom ? unit.lens : '')}"></div>
        <div class="field" style="grid-column: span 2"><label for="lens-q">렌즈 질문 (칠판·개념벽에 들어가요)</label><input id="lens-q" type="text" placeholder="예: 우리 지역은 어떻게 바뀌고 있나요?" value="${esc(unit.lensQuestion)}"><div class="hint">렌즈 대표 질문을 단원 내용에 맞게 바꿔 써 보세요.</div></div>
      </div>
      <button class="btn ghost sm" type="button" id="lens-clear">렌즈 쓰지 않기</button>` + foot();
    const setLens = (name, q) => {
      const prevAuto = all.find((c) => c.name === unit.lens);
      unit.lens = name;
      if (q && (!unit.lensQuestion || (prevAuto && unit.lensQuestion === prevAuto.question))) { unit.lensQuestion = q; $('#lens-q', p).value = q; }
      $$('#lens-grid .lens', p).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l === name)));
      save();
    };
    $$('#lens-grid .lens', p).forEach((b) => b.addEventListener('click', () => { const c = all.find((x) => x.name === b.dataset.l); $('#lens-custom', p).value = ''; setLens(c.name, c.question); }));
    $('#lens-custom', p).addEventListener('input', (e) => setLens(e.target.value.trim()));
    $('#lens-q', p).addEventListener('input', (e) => { unit.lensQuestion = e.target.value; save(); });
    $('#lens-clear', p).addEventListener('click', () => { unit.lens = ''; unit.lensQuestion = ''; $('#lens-q', p).value = ''; $('#lens-custom', p).value = ''; setLens(''); });
  }

  /* ───────────── 6. 핵심 문장(일반화) ───────────── */
  function rGens(p) {
    const concepts = [...new Set([...unit.keywords, unit.lens].filter(Boolean))];
    p.innerHTML = head(`${T('gen')} 쓰기`, `${T('gen')}은 단원이 끝났을 때 학생이 이해하길 바라는 “큰 생각”이에요. 두 개 이상의 개념이 어떤 관계인지 현재형 완결 문장으로 써요. 단원에 2~5개가 알맞아요. (Erickson은 큰 단원에 5~9개를 권해요.)`) + `
      <div class="note green small" style="margin-bottom:14px">💡 <b>잘 쓴 예</b> “사람들은 환경에 맞추어 생활 방식을 바꾼다.” (개념: 사람·환경·생활) &nbsp; <b>고칠 예</b> “환경은 생활에 영향을 미친다.” → 어떤 영향인지 동사로 드러내요.<br>더 깊게 다듬기: 쓴 문장에 <b>“어떻게?” “왜?” “그래서?”</b>를 물어 한 단계씩 구체적으로 바꿔 보세요.</div>
      <div id="gen-list"></div>
      <button class="btn" type="button" id="gen-add">＋ ${T('gen')} 추가</button>
      <div class="card soft" style="margin-top:20px">
        <h3>🧩 문장 틀로 만들기</h3>
        <p class="small muted">개념 두 개와 동사를 고르면 문장 뼈대를 만들어 줘요. 만든 뒤에 자연스럽게 다듬어 주세요.</p>
        <div class="inline-fields">
          <div class="field"><label for="fr-a">개념 ①</label><select id="fr-a">${concepts.map((c) => `<option>${esc(c)}</option>`).join('')}<option value="">(직접)</option></select></div>
          <div class="field"><label for="fr-b">개념 ②</label><select id="fr-b">${concepts.map((c, i) => `<option ${i === 1 ? 'selected' : ''}>${esc(c)}</option>`).join('')}<option value="">(직접)</option></select></div>
          <div class="field"><label for="fr-v">동사</label><select id="fr-v">${D.STRONG_VERBS.map((v) => `<option>${esc(v)}</option>`).join('')}</select></div>
        </div>
        <div class="row"><output id="fr-out" class="small" style="flex:1;font-weight:700"></output><button class="btn sm star" type="button" id="fr-use">이 뼈대로 추가</button></div>
        ${concepts.length < 2 ? `<p class="tiny muted">${T('keyword')} 단계에서 개념을 2개 이상 고르면 더 편해요.</p>` : ''}
      </div>` + foot();
    if (!unit.gens.length) unit.gens.push({ id: uid('g'), text: '' });
    function checkHTML(g) {
      const r = K.checkGeneralization(g.text, { keywords: unit.keywords, lens: unit.lens });
      if (!g.text.trim()) return '<p class="tiny muted" style="margin:6px 0 0">쓰면 바로 살펴봐 드려요.</p>';
      return `<div class="row" style="margin-top:8px"><span class="verdict ${r.level}">${K.LEVEL_LABEL[r.level]}</span><span class="tiny muted">규칙으로 살펴본 결과예요. 참고만 해 주세요.</span></div>
        <ul class="check-list">${r.items.map((i) => `<li class="${i.lv}"><span class="ic" aria-hidden="true">${i.lv === 'ok' ? '✓' : i.lv === 'warn' ? '!' : '✕'}</span><span>${esc(i.msg)}</span></li>`).join('')}</ul>
        ${r.suggestVerbs ? `<div class="small" style="margin-top:6px">이런 동사는 어때요? (누르면 복사돼요)</div><div class="verb-sugg">${D.STRONG_VERBS.slice(0, 14).map((v) => `<button type="button" data-verb="${esc(v)}">${esc(v)}</button>`).join('')}</div>` : ''}`;
    }
    function draw() {
      const host = $('#gen-list', p);
      host.innerHTML = unit.gens.map((g, i) => `<div class="gen-item" data-id="${g.id}">
        <div class="head"><span class="num">${T('gen')} ${i + 1}</span><span class="spacer"></span>
          ${i > 0 ? `<button class="btn ghost sm" type="button" data-up="${i}" aria-label="${i + 1}번 위로">↑</button>` : ''}
          <button class="btn ghost sm danger" type="button" data-del="${i}" aria-label="${T('gen')} ${i + 1} 지우기">지우기</button></div>
        <label class="sr-only" for="g-${g.id}">${T('gen')} ${i + 1}</label>
        <textarea id="g-${g.id}" rows="2" data-i="${i}" placeholder="예: 공동체 구성원은 서로 다른 관점을 조정하며 규칙을 만든다.">${esc(g.text)}</textarea>
        <div class="chk" aria-live="polite">${checkHTML(g)}</div></div>`).join('');
      $$('textarea[data-i]', host).forEach((ta) => ta.addEventListener('input', debounce(() => {
        const g = unit.gens[+ta.dataset.i]; g.text = ta.value.replace(/\n/g, ' ');
        ta.closest('.gen-item').querySelector('.chk').innerHTML = checkHTML(g); bindVerbs(); save();
      }, 250)));
      $$('[data-del]', host).forEach((b) => b.addEventListener('click', () => {
        const g = unit.gens[+b.dataset.del];
        if (g.text.trim() && !confirm(`${T('gen')} ${+b.dataset.del + 1}을(를) 지울까요? 이 문장에 붙은 탐구 질문은 「단원 전체」로 옮겨져요.`)) return;
        unit.questions.forEach((q) => { if (q.genId === g.id) q.genId = null; });
        unit.gens.splice(+b.dataset.del, 1); draw(); save();
      }));
      $$('[data-up]', host).forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.up; [unit.gens[i - 1], unit.gens[i]] = [unit.gens[i], unit.gens[i - 1]]; draw(); save(); }));
      bindVerbs();
    }
    function bindVerbs() { $$('[data-verb]', p).forEach((b) => { b.onclick = async () => { await copyText(b.dataset.verb); toast(`「${b.dataset.verb}」를 복사했어요. 문장에 붙여 넣어 보세요.`); }; }); }
    const frame = () => {
      const a = $('#fr-a', p).value || '(개념①)', b = $('#fr-b', p).value || '(개념②)', v = $('#fr-v', p).value;
      return `${josa(a, '은는')} ${josa(b, '을를')} ${v}.`;
    };
    const showFrame = () => { $('#fr-out', p).textContent = '→ ' + frame(); };
    ['#fr-a', '#fr-b', '#fr-v'].forEach((id) => $(id, p).addEventListener('change', showFrame));
    showFrame();
    $('#fr-use', p).addEventListener('click', () => {
      const empty = unit.gens.find((g) => !g.text.trim());
      if (empty) empty.text = frame(); else unit.gens.push({ id: uid('g'), text: frame() });
      draw(); save(); toast('뼈대를 넣었어요. 자연스럽게 다듬어 주세요.');
    });
    $('#gen-add', p).addEventListener('click', () => {
      if (unit.gens.length >= 9) return toast('9개까지 쓸 수 있어요.');
      unit.gens.push({ id: uid('g'), text: '' }); draw();
      const tas = $$('#gen-list textarea', p); tas[tas.length - 1].focus();
    });
    draw();
  }

  /* ───────────── 7. 탐구 질문 사다리 ───────────── */
  function rQuestions(p) {
    const gens = unit.gens.filter((g) => g.text.trim());
    p.innerHTML = head('탐구 질문 사다리', `사실 질문에서 개념 질문, 논쟁 질문으로 사다리를 오르듯 생각을 키워요. ${T('gen')}마다 사실+개념 질문 3~5개, 단원 전체에 논쟁 질문 2~3개를 목표로 해요.`) + `
      <div class="grid c3" style="margin-bottom:16px">${['F', 'C', 'D'].map((t) => `<div class="card soft" style="border-left:6px solid ${D.QTYPES[t].color};padding:12px"><b>${D.QTYPES[t].name}</b><div class="small">${esc(D.QTYPES[t].what)}</div></div>`).join('')}</div>
      <div class="field"><label for="uq">${T('unitQ')} (단원 전체를 꿰는 큰 질문 하나)</label><input id="uq" type="text" placeholder="예: 우리 지역은 왜, 어떻게 변해 왔을까?" value="${esc(unit.unitQuestion)}"></div>
      <div id="q-gens"></div>
      <div class="ladder-gen" style="border-color:var(--c-debate)"><div class="g">🗣️ 단원 전체 질문 (논쟁 질문 등)</div>
        <div class="meter-row" id="meter-d"></div>
        <div id="q-unit" style="margin-top:8px"></div>
        <div class="row" style="margin-top:6px"><button class="btn sm" type="button" data-addq="D" data-gen="">＋ 논쟁 질문</button></div>
        <div class="stems" style="margin-top:8px" aria-label="논쟁 질문 시작말">${D.QTYPES.D.stems.map((s) => `<button type="button" data-stem="${esc(s)}" data-t="D" data-gen="">${esc(s)}</button>`).join('')}</div>
      </div>
      ${!gens.length ? `<div class="note">${T('gen')}을 먼저 쓰면 문장마다 질문을 묶어 볼 수 있어요.</div>` : ''}` + foot();
    $('#uq', p).addEventListener('input', (e) => { unit.unitQuestion = e.target.value; save(); });
    const typeSel = (q) => `<select aria-label="질문 종류" data-type="${q.id}">${['F', 'C', 'D'].map((t) => `<option value="${t}" ${q.type === t ? 'selected' : ''}>${D.QTYPES[t].short}</option>`).join('')}</select>`;
    const qRow = (q) => {
      const guess = q.text.trim() ? K.guessQuestionType(q.text) : q.type;
      return `<div><div class="q-row">${typeSel(q)}<input type="text" data-q="${q.id}" aria-label="질문" value="${esc(q.text)}" placeholder="${esc(D.QTYPES[q.type].stems[0])}">
        <button class="btn ghost icon-only" type="button" data-rmq="${q.id}" aria-label="질문 지우기">✕</button></div>
        <div class="tiny" data-hint="${q.id}" style="margin:-2px 0 6px 118px;color:var(--warn)">${guess !== q.type ? `혹시 ${D.QTYPES[guess].name}일까요?` : ''}</div></div>`;
    };
    function meter(n, lo, hi, label) {
      const pct = Math.min(100, Math.round((n / hi) * 100));
      return `<span>${label}</span><div class="meter ${n >= lo ? 'full' : ''}" role="meter" aria-valuemin="0" aria-valuemax="${hi}" aria-valuenow="${n}" aria-label="${label}"><span style="width:${pct}%"></span></div><span>${n}개 / 목표 ${lo}~${hi}개 ${n >= lo ? '✓' : ''}</span>`;
    }
    function draw() {
      $('#q-gens', p).innerHTML = gens.map((g, i) => {
        const qs = unit.questions.filter((q) => q.genId === g.id);
        const fc = qs.filter((q) => q.type !== 'D').length;
        return `<div class="ladder-gen"><div class="g"><span class="tag C">${T('gen')} ${unit.gens.indexOf(g) + 1}</span> ${esc(g.text)}</div>
          <div class="meter-row">${meter(fc, 3, 5, '사실+개념')}</div>
          <div style="margin-top:8px">${qs.map(qRow).join('')}</div>
          <div class="row" style="margin-top:6px"><button class="btn sm" type="button" data-addq="F" data-gen="${g.id}">＋ 사실 질문</button><button class="btn sm" type="button" data-addq="C" data-gen="${g.id}">＋ 개념 질문</button></div>
          <div class="stems" style="margin-top:8px">${[...D.QTYPES.F.stems.slice(0, 3).map((s) => ['F', s]), ...D.QTYPES.C.stems.slice(0, 3).map((s) => ['C', s])].map(([t, s]) => `<button type="button" data-stem="${esc(s)}" data-t="${t}" data-gen="${g.id}"><span class="tag ${t}">${D.QTYPES[t].short}</span> ${esc(s)}</button>`).join('')}</div></div>`;
      }).join('');
      const unitQs = unit.questions.filter((q) => !q.genId || !gens.some((g) => g.id === q.genId));
      $('#q-unit', p).innerHTML = unitQs.map(qRow).join('') || '<p class="small muted">아직 없어요.</p>';
      $('#meter-d', p).innerHTML = meter(unit.questions.filter((q) => q.type === 'D').length, 2, 3, '논쟁');
      bindRows();
    }
    function bindRows() {
      $$('[data-q]', p).forEach((inp) => inp.addEventListener('input', () => {
        const q = unit.questions.find((x) => x.id === inp.dataset.q); q.text = inp.value;
        const g = q.text.trim() ? K.guessQuestionType(q.text) : q.type;
        $(`[data-hint="${q.id}"]`, p).textContent = g !== q.type ? `혹시 ${D.QTYPES[g].name}일까요?` : '';
        save();
      }));
      $$('[data-type]', p).forEach((sel) => sel.addEventListener('change', () => { const q = unit.questions.find((x) => x.id === sel.dataset.type); q.type = sel.value; draw(); save(); }));
      $$('[data-rmq]', p).forEach((b) => b.addEventListener('click', () => { unit.questions = unit.questions.filter((x) => x.id !== b.dataset.rmq); draw(); save(); }));
    }
    const addQ = (type, genId, text = '') => {
      const q = { id: uid('q'), type, text, genId: genId || null };
      unit.questions.push(q); draw(); save();
      const inp = $(`[data-q="${q.id}"]`, p); if (inp) { inp.focus(); inp.setSelectionRange(0, 0); }
    };
    p.addEventListener('click', (e) => {
      const a = e.target.closest('[data-addq]'); if (a) return addQ(a.dataset.addq, a.dataset.gen);
      const s = e.target.closest('[data-stem]'); if (s) return addQ(s.dataset.t, s.dataset.gen, s.dataset.stem);
    });
    draw();
  }

  /* ───────────── 8. KUD ───────────── */
  function rKud(p) {
    p.innerHTML = head('KUD 정하기', '단원이 끝났을 때 학생이 알 것(Know), 할 수 있을 것(Do), 이해할 것(Understand)을 정해요. 평가는 이 세 가지를 모두 살펴봐요.') + `
      <div class="grid c3">
        <div class="card soft"><h3>📘 알 것 (Know)</h3><p class="small muted">사실과 지식</p><button class="btn sm ghost" type="button" id="k-from">내용 요소(지식·이해)에서 가져오기</button><div id="ed-k" style="margin-top:8px"></div></div>
        <div class="card soft"><h3>🛠️ 할 것 (Do)</h3><p class="small muted">기능과 과정</p><button class="btn sm ghost" type="button" id="d-from">내용 요소(과정·기능)에서 가져오기</button><div id="ed-d" style="margin-top:8px"></div></div>
        <div class="card soft"><h3>💡 이해할 것 (Understand)</h3><p class="small muted">${T('gen')} — “학생은 ~을 이해한다.”</p><button class="btn sm ghost" type="button" id="u-from">${T('gen')} 가져오기</button><div id="ed-u" style="margin-top:8px"></div></div>
      </div>` + foot();
    const ek = listEditor($('#ed-k', p), unit.kud.know, { label: '알 것', placeholder: '예: 지역의 옛 모습과 오늘날 모습' });
    const ed = listEditor($('#ed-d', p), unit.kud.do, { label: '할 것', placeholder: '예: 옛 사진과 지금 사진 비교하기' });
    const eu = listEditor($('#ed-u', p), unit.kud.understand, { label: '이해할 것', multiline: true, placeholder: `${T('gen')}과 같은 문장` });
    const merge = (target, src, editor) => { const t = clean(target); clean(src).forEach((s) => { if (!t.includes(s)) t.push(s); }); target.splice(0, target.length, ...t); editor.redraw(); save(); toast('가져왔어요.'); };
    $('#k-from', p).addEventListener('click', () => merge(unit.kud.know, unit.know, ek));
    $('#d-from', p).addEventListener('click', () => merge(unit.kud.do, unit.doSkills, ed));
    $('#u-from', p).addEventListener('click', () => merge(unit.kud.understand, unit.gens.map((g) => g.text), eu));
  }

  /* ───────────── 9. GRASPS ───────────── */
  function rGrasps(p) {
    const g = unit.grasps;
    const F = [
      ['goal', 'G 목표 (Goal)', '무엇을 해내야 하나요?', '예: 우리 지역의 변화를 알리고 앞으로의 모습을 제안해요.'],
      ['role', 'R 역할 (Role)', '학생은 누가 되나요?', '예: 지역 박물관의 어린이 해설사'],
      ['audience', 'A 청중 (Audience)', '누구에게 보여 주나요?', '예: 박물관을 찾은 1~2학년 동생들'],
      ['situation', 'S 상황 (Situation)', '어떤 상황, 어떤 문제인가요?', '예: 박물관에 “우리 동네 어제와 오늘” 코너를 새로 만들어요.'],
      ['product', 'P 결과물 (Product)', '무엇을 만들거나 하나요?', '예: 비교 안내판과 1분 해설'],
      ['standards', 'S 기준 (Standards)', '무엇으로 잘했는지 판단하나요?', `예: ${T('gen')}을 새 사례에 적용했나요? 근거 자료를 썼나요?`],
    ];
    if (!g.rubric.length) g.rubric.push({ name: '', cells: g.levels.map(() => '') });
    p.innerHTML = head('GRASPS 전이 과제', '전이 평가는 배운 이해를 새로운 상황에 써 보게 하는 과제예요. GRASPS 여섯 칸을 채우면 학생용 과제 안내지가 만들어져요.') + `
      <div class="grid c2">${F.map(([k, l, h, ph]) => `<div class="field"><label for="gr-${k}">${l}</label><textarea id="gr-${k}" data-k="${k}" rows="2" placeholder="${esc(ph)}">${esc(g[k])}</textarea><div class="hint">${h}</div></div>`).join('')}</div>
      <h3 style="margin-top:10px">루브릭 (평가 기준표)</h3>
      <div class="row small" style="margin-bottom:8px"><label for="lv-n" style="margin:0">단계 수</label><select id="lv-n" style="width:auto"><option value="3" ${g.levels.length === 3 ? 'selected' : ''}>3단계</option><option value="4" ${g.levels.length === 4 ? 'selected' : ''}>4단계</option></select>
        <button class="btn sm ghost" type="button" id="rb-auto">기본 기준 넣기</button></div>
      <div class="table-scroll"><table class="grid-table" id="rubric"></table></div>
      <div class="row" style="margin-top:8px"><button class="btn sm" type="button" id="rb-add">＋ 기준 추가</button><span class="spacer"></span>
        <a class="btn sm star" href="sheets.html?kind=grasps&unit=${encodeURIComponent(unit.id)}">📄 학생용 과제 안내지 보기</a></div>` + foot();
    $$('[data-k]', p).forEach((ta) => ta.addEventListener('input', () => { g[ta.dataset.k] = ta.value; save(); }));
    function drawTable() {
      const t = $('#rubric', p);
      t.innerHTML = `<thead><tr><th style="width:18%">기준</th>${g.levels.map((l, i) => `<th><input type="text" data-lv="${i}" value="${esc(l)}" aria-label="${i + 1}단계 이름"></th>`).join('')}<th style="width:44px"><span class="sr-only">지우기</span></th></tr></thead>
        <tbody>${g.rubric.map((r, ri) => `<tr><td><textarea data-rn="${ri}" aria-label="기준 ${ri + 1} 이름" placeholder="예: 개념 이해">${esc(r.name)}</textarea></td>${g.levels.map((_, li) => `<td><textarea data-rc="${ri}-${li}" aria-label="기준 ${ri + 1}, ${esc(g.levels[li])}">${esc(r.cells[li] || '')}</textarea></td>`).join('')}<td><button class="btn ghost icon-only" type="button" data-rrm="${ri}" aria-label="기준 ${ri + 1} 지우기">✕</button></td></tr>`).join('')}</tbody>`;
      $$('[data-lv]', t).forEach((i) => i.addEventListener('input', () => { g.levels[+i.dataset.lv] = i.value; save(); }));
      $$('[data-rn]', t).forEach((i) => i.addEventListener('input', () => { g.rubric[+i.dataset.rn].name = i.value; save(); }));
      $$('[data-rc]', t).forEach((i) => i.addEventListener('input', () => { const [r, l] = i.dataset.rc.split('-').map(Number); g.rubric[r].cells[l] = i.value; save(); }));
      $$('[data-rrm]', t).forEach((b) => b.addEventListener('click', () => { g.rubric.splice(+b.dataset.rrm, 1); drawTable(); save(); }));
    }
    $('#rb-add', p).addEventListener('click', () => { g.rubric.push({ name: '', cells: g.levels.map(() => '') }); drawTable(); save(); });
    $('#lv-n', p).addEventListener('change', (e) => {
      g.levels = e.target.value === '3' ? ['잘함', '보통', '노력 필요'] : ['매우 잘함', '잘함', '보통', '노력 필요'];
      g.rubric.forEach((r) => { r.cells = g.levels.map((_, i) => r.cells[i] || ''); });
      drawTable(); save();
    });
    $('#rb-auto', p).addEventListener('click', () => {
      const four = g.levels.length === 4;
      const rows = [
        { name: '개념 이해와 적용', cells: four ? [`${T('gen')}을 새 상황에 정확히 적용하고 까닭을 자세히 설명해요.`, `${T('gen')}을 새 상황에 적용해 설명해요.`, '핵심 개념을 쓰지만 관계 설명이 부족해요.', '도움을 받아 핵심 개념을 말해요.'] : [`${T('gen')}을 새 상황에 적용해 까닭을 설명해요.`, '핵심 개념을 쓰지만 관계 설명이 부족해요.', '도움을 받아 핵심 개념을 말해요.'] },
        { name: '근거 활용', cells: four ? ['믿을 만한 자료 여러 개를 골라 주장과 잘 이어요.', '자료를 근거로 써요.', '자료를 쓰지만 주장과 잘 이어지지 않아요.', '근거 없이 주장해요.'] : ['알맞은 자료를 근거로 주장과 이어요.', '자료를 쓰지만 연결이 약해요.', '근거 없이 주장해요.'] },
        { name: '결과물과 소통', cells: four ? ['청중에 맞게 짜임새 있고 창의적으로 표현해요.', '청중에 맞게 알기 쉽게 표현해요.', '내용은 있지만 전달이 어려워요.', '결과물을 완성하지 못했어요.'] : ['청중에 맞게 알기 쉽게 표현해요.', '내용은 있지만 전달이 어려워요.', '결과물을 완성하지 못했어요.'] },
      ];
      g.rubric = g.rubric.filter((r) => r.name.trim() || r.cells.some((c) => c.trim()));
      rows.forEach((r) => { if (!g.rubric.some((x) => x.name === r.name)) g.rubric.push(r); });
      drawTable(); save(); toast('기본 기준을 넣었어요. 단원에 맞게 고쳐 주세요.');
    });
    drawTable();
  }

  /* ───────────── 10. 차시 흐름 ───────────── */
  function rLessons(p) {
    const L = unit.lessons;
    if (!L.total && unit.hours) L.total = unit.hours;
    D.PHASES.forEach((ph) => { if (!L.phases[ph.id]) L.phases[ph.id] = { hours: '', routines: [], activities: '', questions: [] }; if (!L.phases[ph.id].questions) L.phases[ph.id].questions = []; });
    const qs = unit.questions.filter((q) => q.text.trim());
    p.innerHTML = head('차시 흐름', '도입 → 탐구 → 일반화 → 전이 → 정리 흐름으로 차시를 나누고, 단계마다 사고루틴과 활동, 다룰 질문을 정해요. 모든 차시를 이 흐름에 꼭 맞출 필요는 없어요.') + `
      <div class="row" style="margin-bottom:14px"><label for="ls-total" style="margin:0">총 차시</label><input id="ls-total" type="number" min="1" max="80" style="width:100px" value="${esc(L.total)}"><div class="meter-row" style="flex:1;min-width:220px" id="ls-meter"></div></div>
      ${D.PHASES.map((ph) => {
        const st = L.phases[ph.id];
        const rec = D.ROUTINES.filter((r) => r.phases.includes(ph.id));
        const others = D.ROUTINES.filter((r) => !r.phases.includes(ph.id));
        return `<div class="phase" style="border-left-color:${ph.color}"><h3><span>${esc(ph.name)}</span><span class="tiny muted">${ph.en}</span><span class="spacer"></span>
          <a class="btn sm ghost" style="min-height:32px;padding:4px 10px" href="sheets.html?kind=pack&phase=${ph.id}&src=unit&unit=${encodeURIComponent(unit.id)}" title="이 단계에 쓰는 활동지를 한꺼번에 인쇄해요">📦 이 단계 자료</a>
          <a class="btn sm ghost" style="min-height:32px;padding:4px 10px" href="plan.html?unit=${encodeURIComponent(unit.id)}&phase=${ph.id}" title="이 단계 한 차시의 교수·학습 과정안(약안)을 만들어요">📝 약안</a>
          <label class="small" for="h-${ph.id}" style="margin:0;font-weight:700">차시</label><input id="h-${ph.id}" data-h="${ph.id}" type="number" min="0" max="40" style="width:80px;min-height:36px" value="${esc(st.hours)}"></h3>
          <div class="purpose">${esc(ph.purpose)}</div>
          <div class="small" style="font-weight:800;margin-bottom:4px">사고루틴 <span class="muted tiny">(★ 이 단계에 잘 어울려요)</span></div>
          <div class="routine-pick">${[...rec.map((r) => [r, true]), ...others.map((r) => [r, false])].map(([r, star]) => `<button type="button" class="chip" data-ph="${ph.id}" data-r="${r.id}" aria-pressed="${st.routines.includes(r.id)}">${star ? '★ ' : ''}${esc(r.name)}</button>`).join('')}</div>
          <div class="field" style="margin-top:10px"><label for="a-${ph.id}">활동</label><textarea id="a-${ph.id}" data-a="${ph.id}" rows="3" placeholder="${esc(ph.ideas.join(' / '))}">${esc(st.activities)}</textarea></div>
          ${qs.length ? `<div class="small" style="font-weight:800;margin-bottom:4px">이 단계에서 다룰 질문</div><div class="chips">${qs.map((q) => `<button type="button" class="chip" style="font-weight:600;font-size:.85rem" data-ph="${ph.id}" data-q="${q.id}" aria-pressed="${st.questions.includes(q.id)}"><span class="tag ${q.type}">${D.QTYPES[q.type].short}</span> ${esc(q.text.length > 34 ? q.text.slice(0, 33) + '…' : q.text)}</button>`).join('')}</div>` : ''}
        </div>`;
      }).join('')}` + foot();
    function meter() {
      const sum = D.PHASES.reduce((a, ph) => a + (parseInt(L.phases[ph.id].hours, 10) || 0), 0);
      const total = parseInt(L.total, 10) || 0;
      const pct = total ? Math.min(100, Math.round((sum / total) * 100)) : 0;
      $('#ls-meter', p).innerHTML = `<div class="meter ${total && sum === total ? 'full' : ''}"><span style="width:${pct}%"></span></div><span>나눈 차시 ${sum} / ${total || '?'}${total && sum > total ? ' (넘쳐요!)' : total && sum === total ? ' ✓' : ''}</span>`;
    }
    $('#ls-total', p).addEventListener('input', (e) => { L.total = e.target.value; meter(); save(); });
    $$('[data-h]', p).forEach((i) => i.addEventListener('input', () => { L.phases[i.dataset.h].hours = i.value; meter(); save(); }));
    $$('[data-a]', p).forEach((i) => i.addEventListener('input', () => { L.phases[i.dataset.a].activities = i.value; save(); }));
    $$('[data-r]', p).forEach((b) => b.addEventListener('click', () => {
      const arr = L.phases[b.dataset.ph].routines; const i = arr.indexOf(b.dataset.r);
      if (i >= 0) arr.splice(i, 1); else arr.push(b.dataset.r);
      b.setAttribute('aria-pressed', String(i < 0)); save();
    }));
    $$('.chip[data-q]', p).forEach((b) => b.addEventListener('click', () => {
      const arr = L.phases[b.dataset.ph].questions; const i = arr.indexOf(b.dataset.q);
      if (i >= 0) arr.splice(i, 1); else arr.push(b.dataset.q);
      b.setAttribute('aria-pressed', String(i < 0)); save();
    }));
    meter();
  }

  /* ───────────── 11. 요약·내보내기 ───────────── */
  function rSummary(p) {
    const hints = {
      info: '단원명을 적어 주세요.', standards: '성취기준을 1개 이상 골라 주세요.', ideas: '핵심 아이디어나 내용 요소를 적어 주세요.', keywords: `${T('keyword')}를 2개 이상 골라 주세요.`,
      lens: '개념적 렌즈는 선택이에요.', gens: `${T('gen')}을 2개 이상 써 주세요.`, questions: '탐구 질문을 3개 이상 만들어 주세요.', kud: 'KUD를 적어 주세요.',
      grasps: 'GRASPS의 목표와 결과물을 적어 주세요.', lessons: '차시 흐름에 활동이나 사고루틴을 넣어 주세요.',
    };
    const id = encodeURIComponent(unit.id);
    p.innerHTML = head('한 장 요약·내보내기', '설계한 단원을 한 장짜리 설계서로 보고, 교실 게시물과 활동지로 이어 가요.') + `
      <div class="grid c2">
        <div class="card soft"><h3>✅ 설계 점검</h3><ul class="check-list">${STEPS.filter((s) => s.id !== 'summary').map((s) => `<li class="${isDone(s.id) ? 'ok' : s.id === 'lens' ? 'warn' : 'bad'}"><span class="ic">${isDone(s.id) ? '✓' : '·'}</span><span><button type="button" class="btn ghost sm" data-go="${s.id}" style="min-height:28px">${esc(s.title())}</button> ${isDone(s.id) ? '' : esc(hints[s.id] || '')}</span></li>`).join('')}</ul></div>
        <div class="card soft"><h3>🖨️ 만들기</h3>
          <div class="grid" style="gap:10px">
            <a class="btn primary" href="summary.html?unit=${id}">📄 한 장 요약(단원 설계서) 보기·인쇄</a>
            <a class="btn" href="plan.html?unit=${id}">📝 차시별 교수·학습 과정안(약안)</a>
            <a class="btn" href="print.html?unit=${id}">🏫 교실 게시물 만들기 (칠판·개념벽·질문벽)</a>
            <a class="btn" href="sheets.html?unit=${id}">✏️ 활동지 만들기</a>
            <a class="btn" href="board.html?unit=${id}">🖐️ 칠판 인터랙티브 자료 열기</a>
          </div>
          <h3 style="margin-top:18px">💾 저장·옮기기</h3>
          <div class="row"><button class="btn" type="button" id="share">🔗 링크로 나누기</button><button class="btn" type="button" id="exp">⬇️ 이 단원 파일로 내보내기(JSON)</button></div>
          <p class="tiny muted" style="margin-top:6px">🔗 링크는 메신저로 동료에게 보낼 때, ⬇️ 파일은 다른 컴퓨터로 옮기거나 보관할 때 좋아요. 받은 파일은 <a href="index.html#units">처음 화면</a>에서 「가져오기」로 열어요.</p>
        </div>
      </div>` + foot();
    $('#exp', p).addEventListener('click', () => exportUnits([unit], unit.title || '단원'));
    $('#share', p).addEventListener('click', () => window.CI.openShareDialog(unit));
  }

  const RENDER = { info: rInfo, standards: rStandards, ideas: rIdeas, keywords: rKeywords, lens: rLens, gens: rGens, questions: rQuestions, kud: rKud, grasps: rGrasps, lessons: rLessons, summary: rSummary };
  function renderPanel() {
    const p = $('#panel');
    const fresh = p.cloneNode(false); p.replaceWith(fresh); // 이전 이벤트 정리
    RENDER[step](fresh);
    bindCommon(fresh);
    document.title = `${STEPS.find((s) => s.id === step).title()} · 단원 설계 도우미`;
  }

  /* ── AI 도움 ── */
  function openAI() {
    const dlg = $('#ai-dlg');
    $('#ai-text').value = window.CI_PROMPT.buildPrompt(unit, step);
    dlg.showModal();
  }
  $('#ai-copy').addEventListener('click', async () => { const ok = await copyText($('#ai-text').value); toast(ok ? '복사했어요. AI 채팅 창에 붙여 넣으세요.' : '복사하지 못했어요. 글을 직접 선택해 복사해 주세요.'); });
  $$('#ai-dlg [data-close]').forEach((b) => b.addEventListener('click', () => $('#ai-dlg').close()));

  /* ── 시작 ── */
  function start() {
    const id = qs('unit');
    if (qs('new') === '1') { unit = blankUnit(); putUnit(unit); history.replaceState(null, '', `?unit=${unit.id}`); }
    else unit = id ? getUnit(id) : (settings().currentId ? getUnit(settings().currentId) : null);
    if (!unit) {
      $('#no-unit').classList.remove('hidden');
      $('#btn-new-here').addEventListener('click', () => { location.href = 'unit.html?new=1'; });
      return;
    }
    saveSettings({ currentId: unit.id });
    $('#wiz').classList.remove('hidden');
    $('#side-title').textContent = unit.title || '새 단원';
    const h = location.hash.slice(1);
    if (STEPS.some((s) => s.id === h)) step = h;
    $('#step-select').addEventListener('change', (e) => go(e.target.value));
    renderSteps();
    renderPanel();
  }
  start();
})();
