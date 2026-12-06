/* 활동지 (A4) — 단원으로 채우거나 빈 양식으로 */
(function () {
  const { $, $$, esc, qs, T, josa, loadUnits, getUnit, settings } = window.CI;
  const D = window.CI_DATA;
  const S = window.CI_SHEET;
  const SITE = '개념 탐구 공방 · arongstar.kr/inquiry';

  const KINDS = [
    { id: 'frayer', name: '프레이어 모형', icon: '🔷', desc: '개념 하나를 뜻·특징·예·예가 아닌 것으로 다져요.' },
    { id: 'stw', name: '보기-생각-궁금', icon: '👀', desc: '자료를 보고 본 것, 생각한 것, 궁금한 것을 나눠 적어요.' },
    { id: 'kwl', name: 'KWL (알고-궁금-배운)', icon: '📒', desc: '단원 처음과 끝에 아는 것, 궁금한 것, 배운 것을 적어요.' },
    { id: 'sort', name: '개념 분류 (같은 점·다른 점)', icon: '🗂️', desc: '두 사례를 비교하고 기준을 세워 분류해요.' },
    { id: 'genframe', name: '일반화 문장 틀', icon: '🧩', desc: '개념 낱말과 동사로 핵심 문장을 만들어요.' },
    { id: 'grasps', name: '전이 과제 안내지 + 자기평가', icon: '🎯', desc: 'GRASPS 과제 안내와 루브릭, 자기평가 체크리스트' },
    { id: 'reflect', name: '성찰지 (전에는…이제는…)', icon: '🔄', desc: '생각이 어떻게 바뀌었는지 돌아봐요.' },
  ];

  const header = (title, unit, extra = '') => `<div class="wh"><h1 class="fit" data-min="14">${unit && unit.title ? `<span class="unitname">${esc(unit.title)}${unit.grade ? ' · ' + esc(unit.grade) : ''}</span>` : ''}${title}</h1>
    <div class="who">${extra || '<span></span>학년 <span></span>반 <span></span>번 이름<span style="min-width:calc(22 * var(--u))"></span>'}</div></div>`;
  const box = (t, q, c, style = '') => `<div class="box" style="--c:${c || '#141838'};${style}"><div class="bt"><span class="chip-c"></span>${t}</div>${q ? `<div class="bq">${q}</div>` : ''}<div class="fill"></div></div>`;
  const page = (inner, credit) => `<div class="sheet p"><div class="ws">${inner}</div>${S.foot((credit ? credit + ' · ' : '') + SITE)}</div>`;

  function frayer(unit, o) {
    const words = o.concept ? [o.concept] : unit && unit.keywords.length ? [unit.keywords[0]] : [''];
    return words.map((w) => page(`${header('🔷 프레이어 모형으로 개념 다지기', unit)}
      <div class="guide">가운데 개념에 대해 네 칸을 채워요. 예가 아닌 것을 찾으면 개념의 경계가 또렷해져요.</div>
      <div class="frayer">
        ${box('뜻 (내 말로)', '이 개념은 무엇일까요?', '#2f7fd1')}
        ${box('특징', '꼭 있어야 하는 성질은 무엇일까요?', '#12936a')}
        ${box('예', '이 개념에 들어가는 것', '#c8631a')}
        ${box('예가 아닌 것', '비슷하지만 이 개념이 아닌 것', '#c0476b')}
        <div class="center ${w ? 'fit' : 'empty'}" data-min="12">${w ? esc(w) : '개념:<br>________'}</div>
      </div>
      <div class="box" style="flex:0 0 auto"><div class="bt">✍️ 그래서 ${w ? esc(josa(w, '은는')) : '이 개념은'} …</div><div class="fill" style="min-height:calc(19 * var(--u))"></div></div>`, '프레이어 모형(Frayer, Frederick & Klausmeier, 1969)을 바탕으로 만든 활동지'));
  }
  function stw(unit) {
    return [page(`${header('👀 보기 - 생각 - 궁금', unit)}
      <div class="guide">자료를 천천히 살펴봐요. 먼저 보이는 것만, 그다음 생각, 마지막으로 궁금한 것을 적어요.</div>
      <div class="box" style="flex:0 0 calc(70 * var(--u))"><div class="bt">🖼️ 오늘 살펴볼 자료</div><div class="bq">그림을 붙이거나 자료 이름을 적어요.</div></div>
      <div class="cols3">
        ${box('보기', '무엇이 보이나요?', '#2f7fd1')}
        ${box('생각', '무슨 생각이 드나요?', '#12936a')}
        ${box('궁금', '무엇이 궁금한가요?', '#c0476b')}
      </div>
      <div class="box" style="flex:0 0 auto"><div class="bt">⭐ 가장 궁금한 질문 하나 (질문 벽에 붙여요)</div><div class="fill" style="min-height:calc(10 * var(--u))"></div></div>`, D.PZ_CREDIT)];
  }
  function kwl(unit) {
    const topic = unit ? unit.unitQuestion || unit.title : '';
    return [page(`${header('📒 KWL — 알고 · 궁금하고 · 배웠어요', unit)}
      <div class="guide">${topic ? `탐구 주제: <b>${esc(topic)}</b>` : '탐구 주제: ______________________________________________'}</div>
      <div class="cols3">
        ${box('K 알고 있어요', '이미 알고 있는 것', '#2f7fd1')}
        ${box('W 궁금해요', '알고 싶은 것, 궁금한 것', '#c8631a')}
        ${box('L 배웠어요', '단원이 끝나고 새로 알게 된 것', '#12936a')}
      </div>
      <div class="box" style="flex:0 0 calc(34 * var(--u))"><div class="bt">🔭 더 알고 싶은 것 / 어떻게 알아볼까요?</div><div class="fill"></div></div>`, 'KWL 차트(Ogle, 1986)를 바탕으로 만든 활동지')];
  }
  function sort(unit) {
    const kw = unit && unit.keywords.length ? unit.keywords.slice(0, 6) : [];
    return [page(`${header('🗂️ 개념 분류하기 — 같은 점과 다른 점', unit)}
      <div class="guide">두 사례를 비교해요. 같은 점을 찾으면 개념이 보이고, 다른 점을 찾으면 개념의 범위가 보여요.${kw.length ? ` 생각할 개념: <b>${kw.map(esc).join(', ')}</b>` : ''}</div>
      <div class="grid2" style="flex:0 0 auto"><div class="box"><div class="bt">사례 ①</div><div class="fill" style="min-height:calc(9 * var(--u))"></div></div><div class="box"><div class="bt">사례 ②</div><div class="fill" style="min-height:calc(9 * var(--u))"></div></div></div>
      <div class="cols3" style="flex:0 0 calc(92 * var(--u))">
        ${box('①만의 특징', '', '#2f7fd1')}
        ${box('같은 점', '둘 다 가진 특징', '#12936a', 'background:#f2fbf6')}
        ${box('②만의 특징', '', '#c0476b')}
      </div>
      <div class="box grow"><div class="bt">📦 분류하기</div><div class="bq">분류 기준: ______________________________</div>
        <table style="margin-top:calc(2 * var(--u));flex:1"><thead><tr><th>모둠 1: ___________</th><th>모둠 2: ___________</th><th>모둠 3: ___________</th></tr></thead><tbody><tr><td style="height:calc(40 * var(--u))"></td><td></td><td></td></tr></tbody></table></div>
      <div class="box" style="flex:0 0 auto"><div class="bt">💡 그래서 알게 된 것</div><div class="bq">같은 점을 묶어 한 문장으로: “○○은/는 모두 ~한다.”</div><div class="fill" style="min-height:calc(18 * var(--u))"></div></div>`)];
  }
  function genframe(unit) {
    const kw = unit && unit.keywords.length ? unit.keywords : [];
    const verbs = D.STRONG_VERBS.slice(0, 12);
    const bl = (s) => `<span class="bl ${s ? 's' : ''}"></span>`;
    return [page(`${header(`🧩 ${T('gen')} 만들기`, unit)}
      <div class="guide">탐구에서 찾은 것을 <b>“큰 생각” 문장</b>으로 만들어요. 개념 낱말 두 개 이상과 힘 있는 동사를 써요.</div>
      <div class="box" style="flex:0 0 auto"><div class="bt">🔑 개념 낱말</div><div class="wordbank" style="margin:calc(1.5 * var(--u)) 0">${kw.length ? kw.map((w) => `<span>${esc(w)}</span>`).join('') : '<span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span>'}</div>
        <div class="bt">🏃 힘 있는 동사</div><div class="wordbank" style="margin-top:calc(1.5 * var(--u))">${verbs.map((v) => `<span class="v">${esc(v)}</span>`).join('')}</div></div>
      <div class="box" style="flex:0 0 auto"><div class="bt">✏️ 문장 틀에 넣어 보기</div>
        <div class="frame-line">① ${bl()}은/는 ${bl()} 때문에 ${bl()}한다.</div>
        <div class="frame-line">② ${bl()}이/가 바뀌면 ${bl()}도 ${bl()}.</div>
        <div class="frame-line">③ ${bl(1)}와/과 ${bl(1)}은/는 서로 ${bl()}.</div>
        <div class="frame-line">④ ${bl()}할수록 ${bl()}은/는 더 ${bl()}.</div></div>
      <div class="box grow"><div class="bt">🌟 나의 ${T('gen')}</div><div class="fill"></div></div>
      <div class="box" style="flex:0 0 auto"><div class="bt">✅ 스스로 점검해요</div>
        <table class="check" style="margin-top:calc(1.5 * var(--u))"><tbody>
          <tr><td>개념 낱말이 두 개 이상 들어 있나요?</td><td style="width:18%">□ 네 □ 아직</td></tr>
          <tr><td>“~한다”처럼 지금 쓰는 말로 끝나나요?</td><td>□ 네 □ 아직</td></tr>
          <tr><td>“영향을 미친다”, “중요하다” 대신 구체적인 동사를 썼나요?</td><td>□ 네 □ 아직</td></tr>
          <tr><td>다른 사례에도 맞는 문장인가요? 예: ______________________</td><td>□ 네 □ 아직</td></tr>
        </tbody></table></div>`)];
  }
  function grasps(unit) {
    const g = unit ? unit.grasps : null;
    const v = (k) => (g && g[k] && g[k].trim() ? esc(g[k]) : '<span style="display:inline-block;width:100%;border-bottom:calc(.3 * var(--u)) solid #9aa0bf;height:calc(6 * var(--u))"></span>');
    const intro = g && g.role ? `여러분은 <b>${esc(g.role)}</b>예요. ${g.situation ? esc(g.situation) : ''} ${g.audience ? `<b>${esc(g.audience)}</b>에게 ` : ''}${g.product ? `<b>${esc(g.product)}</b>을(를) 만들어 보여 주세요.` : ''}` : '여러분은 ______________________예요. ______________________________________________. ______________에게 ______________을(를) 만들어 보여 주세요.';
    const levels = g && g.levels && g.levels.length ? g.levels : ['매우 잘함', '잘함', '보통', '노력 필요'];
    const rubric = g && g.rubric.filter((r) => r.name.trim()).length ? g.rubric.filter((r) => r.name.trim()) : [{ name: '', cells: [] }, { name: '', cells: [] }, { name: '', cells: [] }];
    const p1 = page(`${header('🎯 전이 과제 안내지', unit)}
      <div class="guide" style="font-size:calc(4.6 * var(--u));line-height:1.6;padding:calc(4 * var(--u)) calc(5 * var(--u));background:#fff6d6;border:calc(.5 * var(--u)) solid #f0a500">${intro}</div>
      <div class="box" style="flex:0 0 auto">
        ${[['🎯 목표 (Goal)', 'goal'], ['🧑‍🔬 역할 (Role)', 'role'], ['👥 청중 (Audience)', 'audience'], ['🗺️ 상황 (Situation)', 'situation'], ['🎁 결과물 (Product)', 'product'], ['📏 기준 (Standards)', 'standards']].map(([l, k]) => `<div class="grasps-row"><div class="gl">${l}</div><div class="gv">${v(k)}</div></div>`).join('')}
      </div>
      <div class="box grow"><div class="bt">📊 이렇게 평가해요 (루브릭)</div>
        <table style="margin-top:calc(2 * var(--u))"><thead><tr><th style="width:20%">기준</th>${levels.map((l) => `<th>${esc(l)}</th>`).join('')}</tr></thead>
        <tbody>${rubric.map((r) => `<tr><td class="${r.name ? '' : 'blank-cell'}"><b>${esc(r.name)}</b></td>${levels.map((_, i) => `<td>${esc((r.cells || [])[i] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    const crit = rubric.filter((r) => r.name).map((r) => `나는 「${esc(r.name)}」을(를) 잘 해냈나요?`);
    const items = [...crit, '과제의 목표와 청중을 생각하며 만들었나요?', `${T('gen')}을 새로운 상황에 써 보았나요?`, '친구의 의견을 듣고 결과물을 고쳐 보았나요?'];
    const p2 = page(`${header('✅ 전이 과제 자기평가', unit)}
      <div class="guide">솔직하게 체크해요. ★ 하나는 “아직”, ★★는 “조금”, ★★★는 “잘했어요”예요.</div>
      <table class="check"><thead><tr><th>스스로 물어봐요</th><th style="width:28%">별점</th></tr></thead><tbody>
        ${items.map((t) => `<tr><td>${t}</td><td style="font-size:calc(6 * var(--u));letter-spacing:.2em;color:#c9a000">☆☆☆</td></tr>`).join('')}
      </tbody></table>
      ${box('가장 잘한 점', '', '#12936a', 'flex:1')}
      ${box('다음에 더 잘하고 싶은 점', '', '#c8631a', 'flex:1')}
      ${box('친구에게 받은 도움말', '', '#2f7fd1', 'flex:1')}`, 'GRASPS(Wiggins & McTighe, 이해를 위한 교육과정 설계)를 바탕으로 만든 안내지');
    return [p1, p2];
  }
  function reflect(unit) {
    return [page(`${header('🔄 전에는… 이제는…', unit)}
      <div class="guide">${unit && unit.unitQuestion ? `생각해 볼 질문: <b>${esc(unit.unitQuestion)}</b>` : '이 단원(차시)을 배우기 전과 후, 내 생각은 어떻게 달라졌나요?'}</div>
      ${box('전에는 … 라고 생각했어요.', '처음에 가졌던 생각', '#9aa0bf', 'flex:1')}
      ${box('이제는 … 라고 생각해요.', '바뀐 생각 (더 확실해진 생각도 좋아요)', '#12936a', 'flex:1')}
      ${box('생각이 바뀐 까닭은 …', '어떤 활동, 자료, 친구 말 덕분인가요?', '#2f7fd1', 'flex:1')}
      <div class="grid2" style="flex:0 0 calc(42 * var(--u))">${box('아직 궁금한 것', '', '#c0476b', 'height:100%')}${box('오늘의 나에게 별점', '★ ★ ★ ★ ★ 에 색칠해요', '#f0a500', 'height:100%')}</div>`, D.PZ_CREDIT)];
  }

  const BUILD = { frayer, stw, kwl, sort, genframe, grasps, reflect };

  const state = {
    kind: qs('kind') || 'frayer',
    src: qs('src') || (qs('unit') || (settings().currentId && getUnit(settings().currentId)) ? 'unit' : 'blank'),
    unitId: qs('unit') || settings().currentId || '',
    concept: qs('concept') || '',
  };
  if (!BUILD[state.kind]) state.kind = 'frayer';

  function renderControls() {
    const units = loadUnits();
    if (!units.some((u) => u.id === state.unitId)) state.unitId = units[0] ? units[0].id : '';
    if (!units.length) state.src = 'blank';
    const unit = state.src === 'unit' ? getUnit(state.unitId) : null;
    const c = $('#controls');
    c.innerHTML = `<div class="card">
      <h2 style="font-size:1.05rem">1. 어떤 활동지?</h2>
      <div class="radio-list">${KINDS.map((k) => `<label><input type="radio" name="kind" value="${k.id}" ${state.kind === k.id ? 'checked' : ''}> <span>${k.icon} ${esc(k.name)}</span></label>`).join('')}</div>
      <p class="tiny muted" style="margin-top:6px">${esc(KINDS.find((k) => k.id === state.kind).desc)}</p>
      <h2 style="font-size:1.05rem;margin-top:16px">2. 내용</h2>
      <div class="radio-list">
        <label><input type="radio" name="src" value="unit" ${state.src === 'unit' ? 'checked' : ''} ${units.length ? '' : 'disabled'}> <span>내 단원으로 채우기</span></label>
        <label><input type="radio" name="src" value="blank" ${state.src === 'blank' ? 'checked' : ''}> <span>빈 양식</span></label>
      </div>
      ${units.length ? `<label for="unit-sel" class="small" style="margin-top:8px">단원</label><select id="unit-sel">${units.map((u) => `<option value="${esc(u.id)}" ${u.id === state.unitId ? 'selected' : ''}>${esc(u.title || '(제목 없음)')}</option>`).join('')}</select>` : ''}
      ${state.kind === 'frayer' ? `<label for="concept" class="small" style="margin-top:8px">가운데 개념</label><input id="concept" type="text" list="kw-list" value="${esc(state.concept)}" placeholder="${unit && unit.keywords[0] ? esc(unit.keywords[0]) : '비우면 빈칸'}"><datalist id="kw-list">${(unit ? unit.keywords : []).map((w) => `<option value="${esc(w)}">`).join('')}</datalist>` : ''}
      <button class="btn primary" type="button" id="btn-print" style="width:100%;margin-top:16px">🖨️ 인쇄하기 (A4)</button>
      <p class="tiny muted" style="margin-top:8px">인쇄 창에서 여백 「없음」, 배경 그래픽 「켜기」로 맞춰 주세요. 활동지의 이름 칸은 종이에만 써요. 이 앱은 학생 정보를 저장하지 않아요.</p>
    </div>`;
    $$('input[name=kind]', c).forEach((r) => r.addEventListener('change', () => { state.kind = r.value; renderControls(); draw(); }));
    $$('input[name=src]', c).forEach((r) => r.addEventListener('change', () => { state.src = r.value; renderControls(); draw(); }));
    const us = $('#unit-sel', c); if (us) us.addEventListener('change', () => { state.unitId = us.value; state.src = 'unit'; renderControls(); draw(); });
    const ci = $('#concept', c); if (ci) ci.addEventListener('input', window.CI.debounce(() => { state.concept = ci.value.trim(); draw(); }, 300));
    $('#btn-print', c).addEventListener('click', () => window.print());
  }

  function draw() {
    const unit = state.src === 'unit' && state.unitId ? getUnit(state.unitId) : null;
    const el = $('#sheets');
    S.setPage('A4');
    el.innerHTML = BUILD[state.kind](unit, { concept: state.concept }).join('');
    S.applyRenderMode(el);
    $('#page-count').textContent = `${$$('.sheet', el).length}장`;
    if (document.body.classList.contains('render')) S.layout(el); else requestAnimationFrame(() => S.layout(el, $('#preview')));
    if (!document.body.classList.contains('render')) {
      const u = new URL(location.href);
      u.searchParams.set('kind', state.kind); u.searchParams.set('src', state.src);
      if (unit) u.searchParams.set('unit', unit.id); else u.searchParams.delete('unit');
      history.replaceState(null, '', u);
    }
  }
  if (qs('render') === '1') document.body.classList.add('render'); else renderControls();
  draw();
  window.addEventListener('resize', () => S.layout($('#sheets'), $('#preview')));
  window.addEventListener('beforeprint', () => { $('#sheets').style.zoom = 1; });
  window.addEventListener('afterprint', () => S.layout($('#sheets'), $('#preview')));
  window.CI_SHEETS = { KINDS };
})();
