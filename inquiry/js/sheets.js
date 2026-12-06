/* 활동지 (A4) — 단원으로 채우거나, 화면에서 직접 입력하거나, 빈 양식으로 */
(function () {
  const { $, $$, esc, qs, T, josa, loadUnits, getUnit, settings, toast } = window.CI;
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
    { id: 'pack', name: '탐구 단계별 묶음', icon: '📦', desc: '탐구 단계를 고르면 그 단계에 쓰는 활동지를 한꺼번에 인쇄해요. 그 단계의 사고루틴 포스터·칠판 자료로도 바로 갈 수 있어요.' },
  ];
  /* 탐구 단계마다 기본으로 묶는 활동지 (고쳐 고를 수 있어요) */
  const PACK = { intro: ['stw', 'kwl'], explore: ['frayer', 'sort'], generalize: ['genframe'], transfer: ['grasps'], wrap: ['kwl', 'reflect'] }; // 아래 SHEET_IDS 순서대로
  const SHEET_IDS = ['frayer', 'stw', 'kwl', 'sort', 'genframe', 'grasps', 'reflect'];

  /* ───── 직접 입력하기: 활동지 칸에 바로 써요. 이 기기(localStorage)에만, 단원마다 따로 저장 (common.js CI.typed) ───── */
  const TY = window.CI.typed;
  let TYPED = {}; // 지금 고른 단원·활동지의 입력값 { 칸 이름: 글, '칸 이름@a': 정렬 }
  let typing = false;
  function saveTyped(kind) { TY.set('sheets', state.unitId, kind, TYPED); }
  const ed = (key, ph, min = 9, cls = '', label = '') => window.CI_TYPE.field(TYPED, key, ph, min, cls, label);
  /* 처음 보일 글이 있는 칸 (지우면 빈칸으로 저장돼요) */
  const edDef = (key, def, ph, min = 9, cls = '') => window.CI_TYPE.field(Object.assign({}, TYPED, { [key]: TYPED[key] !== undefined ? TYPED[key] : def }), key, ph, min, cls);
  const has = (k) => String(TYPED[k] || '').trim() !== '';

  const header = (title, unit, extra = '') => `<div class="wh"><h1 class="fit" data-min="14">${typing ? `<span class="unitname">${ed('unit', '단원 이름 (비워 두면 인쇄에 안 나와요)', 8, 'one')}</span>` : unit && unit.title ? `<span class="unitname">${esc(unit.title)}${unit.grade ? ' · ' + esc(unit.grade) : ''}</span>` : ''}${title}</h1>
    <div class="who">${extra || '<span></span>학년 <span></span>반 <span></span>번 이름<span style="min-width:calc(22 * var(--u))"></span>'}</div></div>`;
  /* 줄 칸: 직접 입력이면 줄 위에 바로 써요 */
  const fill = (key, st = '', ph = '여기를 눌러 입력해요') => typing && key
    ? `<div class="fill has-ed"${st ? ` style="${st}"` : ''}>${ed(key, ph, 9, 'lined')}</div>`
    : `<div class="fill"${st ? ` style="${st}"` : ''}></div>`;
  const box = (t, q, c, style = '', key = '') => `<div class="box" style="--c:${c || '#141838'};${style}"><div class="bt"><span class="chip-c"></span>${t}</div>${q ? `<div class="bq">${q}</div>` : ''}${fill(key)}</div>`;
  const page = (inner, credit) => `<div class="sheet p"><div class="ws">${inner}</div>${S.foot((credit ? credit + ' · ' : '') + SITE)}</div>`;
  /* 글 사이 빈칸: 직접 입력이면 밑줄 위에 바로 써요 */
  const inl = (key, label, blank, cls = '') => (typing ? ed(key, '', 8, 'inl one ' + cls, label) : blank);

  function frayer(unit, o) {
    const words = typing ? [''] : o.concept ? [o.concept] : unit && unit.keywords.length ? [unit.keywords[0]] : [''];
    return words.map((w) => page(`${header('🔷 프레이어 모형으로 개념 다지기', unit)}
      <div class="guide">가운데 개념에 대해 네 칸을 채워요. 예가 아닌 것을 찾으면 개념의 경계가 또렷해져요.</div>
      <div class="frayer">
        ${box('뜻 (내 말로)', '이 개념은 무엇일까요?', '#2f7fd1', '', 'f-mean')}
        ${box('특징', '꼭 있어야 하는 성질은 무엇일까요?', '#12936a', '', 'f-feat')}
        ${box('예', '이 개념에 들어가는 것', '#c8631a', '', 'f-ex')}
        ${box('예가 아닌 것', '비슷하지만 이 개념이 아닌 것', '#c0476b', '', 'f-non')}
        ${typing ? `<div class="center">${ed('f-c', '개념 입력', 12)}</div>` : `<div class="center ${w ? 'fit' : 'empty'}" data-min="12">${w ? esc(w) : '개념:<br>________'}</div>`}
      </div>
      <div class="box" style="flex:0 0 auto"><div class="bt">✍️ 그래서 ${typing ? '이 개념은' : w ? esc(josa(w, '은는')) : '이 개념은'} …</div>${fill('f-so', 'min-height:calc(19 * var(--u))')}</div>`, '프레이어 모형(Frayer, Frederick & Klausmeier, 1969)을 바탕으로 만든 활동지'));
  }
  function stw(unit) {
    return [page(`${header('👀 보기 - 생각 - 궁금', unit)}
      <div class="guide">자료를 천천히 살펴봐요. 먼저 보이는 것만, 그다음 생각, 마지막으로 궁금한 것을 적어요.</div>
      <div class="box" style="flex:0 0 calc(70 * var(--u))"><div class="bt">🖼️ 오늘 살펴볼 자료</div><div class="bq">그림을 붙이거나 자료 이름을 적어요.</div>${typing ? `<div class="fill has-ed plain">${ed('s-mat', '자료 이름이나 설명을 적어요 (그림은 인쇄한 뒤 붙여요)', 9)}</div>` : ''}</div>
      <div class="cols3">
        ${box('보기', '무엇이 보이나요?', '#2f7fd1', '', 's-see')}
        ${box('생각', '무슨 생각이 드나요?', '#12936a', '', 's-think')}
        ${box('궁금', '무엇이 궁금한가요?', '#c0476b', '', 's-wonder')}
      </div>
      <div class="box" style="flex:0 0 auto"><div class="bt">⭐ 가장 궁금한 질문 하나 (질문 벽에 붙여요)</div>${fill('s-best', 'min-height:calc(10 * var(--u))')}</div>`, D.PZ_CREDIT)];
  }
  function kwl(unit) {
    const topic = unit ? unit.unitQuestion || unit.title : '';
    return [page(`${header('📒 KWL — 알고 · 궁금하고 · 배웠어요', unit)}
      ${typing ? `<div class="guide ged">탐구 주제: ${ed('k-topic', '탐구 주제를 적어요', 8)}</div>` : `<div class="guide">${topic ? `탐구 주제: <b>${esc(topic)}</b>` : '탐구 주제: ______________________________________________'}</div>`}
      <div class="cols3">
        ${box('K 알고 있어요', '이미 알고 있는 것', '#2f7fd1', '', 'k-k')}
        ${box('W 궁금해요', '알고 싶은 것, 궁금한 것', '#c8631a', '', 'k-w')}
        ${box('L 배웠어요', '단원이 끝나고 새로 알게 된 것', '#12936a', '', 'k-l')}
      </div>
      <div class="box" style="flex:0 0 calc(34 * var(--u))"><div class="bt">🔭 더 알고 싶은 것 / 어떻게 알아볼까요?</div>${fill('k-more')}</div>`, 'KWL 차트(Ogle, 1986)를 바탕으로 만든 활동지')];
  }
  function sort(unit) {
    const kw = unit && unit.keywords.length ? unit.keywords.slice(0, 6) : [];
    const grp = (n) => (typing ? `모둠 ${n}: ${inl('s-g' + n, `모둠 ${n} 이름`, '', 'grp')}` : `모둠 ${n}: ___________`);
    const cell = (n, st = '') => `<td${st}>${typing ? ed('s-c' + n, '', 8, 'cell', `모둠 ${n}에 들어가는 것`) : ''}</td>`;
    return [page(`${header('🗂️ 개념 분류하기 — 같은 점과 다른 점', unit)}
      <div class="guide">두 사례를 비교해요. 같은 점을 찾으면 개념이 보이고, 다른 점을 찾으면 개념의 범위가 보여요.${kw.length ? ` 생각할 개념: <b>${kw.map(esc).join(', ')}</b>` : ''}</div>
      <div class="grid2" style="flex:0 0 auto"><div class="box"><div class="bt">사례 ①</div>${fill('s-1', 'min-height:calc(9 * var(--u))')}</div><div class="box"><div class="bt">사례 ②</div>${fill('s-2', 'min-height:calc(9 * var(--u))')}</div></div>
      <div class="cols3" style="flex:0 0 calc(92 * var(--u))">
        ${box('①만의 특징', '', '#2f7fd1', '', 's-o1')}
        ${box('같은 점', '둘 다 가진 특징', '#12936a', 'background:#f2fbf6', 's-same')}
        ${box('②만의 특징', '', '#c0476b', '', 's-o2')}
      </div>
      <div class="box grow"><div class="bt">📦 분류하기</div>${typing ? `<div class="bq ged">분류 기준: ${ed('s-crit', '무엇을 기준으로 나눌까요?', 8)}</div>` : '<div class="bq">분류 기준: ______________________________</div>'}
        <table style="margin-top:calc(2 * var(--u));flex:1"><thead><tr><th>${grp(1)}</th><th>${grp(2)}</th><th>${grp(3)}</th></tr></thead><tbody><tr>${cell(1, ' style="height:calc(40 * var(--u))"')}${cell(2)}${cell(3)}</tr></tbody></table></div>
      <div class="box" style="flex:0 0 auto"><div class="bt">💡 그래서 알게 된 것</div><div class="bq">같은 점을 묶어 한 문장으로: “○○은/는 모두 ~한다.”</div>${fill('s-learn', 'min-height:calc(18 * var(--u))')}</div>`)];
  }
  function genframe(unit) {
    const kw = unit && unit.keywords.length ? unit.keywords : [];
    const verbs = D.STRONG_VERBS.slice(0, 12);
    let n = 0;
    const bl = (s) => (typing ? `<span class="bl ${s ? 's' : ''}">${ed('g-b' + n, '', 8, 'inl one', `빈칸 ${++n}`)}</span>` : `<span class="bl ${s ? 's' : ''}"></span>`);
    let nw = 6; for (let i = 6; i < 16; i++) if (has('g-w' + i)) nw = i + 1;
    const words = typing
      ? Array.from({ length: nw }, (_, i) => `<span class="wchip">${ed('g-w' + i, '낱말', 8, 'inl one', `개념 낱말 ${i + 1}`)}</span>`).join('')
      : kw.length ? kw.map((w) => `<span>${esc(w)}</span>`).join('') : '<span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span>';
    return [page(`${header(`🧩 ${T('gen')} 만들기`, unit)}
      <div class="guide">탐구에서 찾은 것을 <b>“큰 생각” 문장</b>으로 만들어요. 개념 낱말 두 개 이상과 힘 있는 동사를 써요.</div>
      <div class="box" style="flex:0 0 auto"><div class="bt">🔑 개념 낱말</div><div class="wordbank" style="margin:calc(1.5 * var(--u)) 0">${words}</div>
        <div class="bt">🏃 힘 있는 동사</div><div class="wordbank" style="margin-top:calc(1.5 * var(--u))">${verbs.map((v) => `<span class="v">${esc(v)}</span>`).join('')}</div></div>
      <div class="box" style="flex:0 0 auto"><div class="bt">✏️ 문장 틀에 넣어 보기</div>
        <div class="frame-line">① ${bl()}은/는 ${bl()} 때문에 ${bl()}한다.</div>
        <div class="frame-line">② ${bl()}이/가 바뀌면 ${bl()}도 ${bl()}.</div>
        <div class="frame-line">③ ${bl(1)}와/과 ${bl(1)}은/는 서로 ${bl()}.</div>
        <div class="frame-line">④ ${bl()}할수록 ${bl()}은/는 더 ${bl()}.</div></div>
      <div class="box grow"><div class="bt">🌟 나의 ${T('gen')}</div>${fill('g-mine')}</div>
      <div class="box" style="flex:0 0 auto"><div class="bt">✅ 스스로 점검해요</div>
        <table class="check" style="margin-top:calc(1.5 * var(--u))"><tbody>
          <tr><td>개념 낱말이 두 개 이상 들어 있나요?</td><td style="width:18%">□ 네 □ 아직</td></tr>
          <tr><td>“~한다”처럼 지금 쓰는 말로 끝나나요?</td><td>□ 네 □ 아직</td></tr>
          <tr><td>“영향을 미친다”, “중요하다” 대신 구체적인 동사를 썼나요?</td><td>□ 네 □ 아직</td></tr>
          <tr><td>다른 사례에도 맞는 문장인가요? 예: ${inl('g-ex', '다른 사례', '______________________', 'wide')}</td><td>□ 네 □ 아직</td></tr>
        </tbody></table></div>`)];
  }
  const GR_ROWS = [['🎯 목표 (Goal)', 'goal'], ['🧑‍🔬 역할 (Role)', 'role'], ['👥 청중 (Audience)', 'audience'], ['🗺️ 상황 (Situation)', 'situation'], ['🎁 결과물 (Product)', 'product'], ['📏 기준 (Standards)', 'standards']];
  const GR_LEVELS = ['매우 잘함', '잘함', '보통', '노력 필요'];
  function grasps(unit) {
    const g = unit ? unit.grasps : null;
    const v = (k) => (typing ? ed('gr-' + k, '여기를 눌러 입력해요', 8) : g && g[k] && g[k].trim() ? esc(g[k]) : '<span style="display:inline-block;width:100%;border-bottom:calc(.3 * var(--u)) solid #9aa0bf;height:calc(6 * var(--u))"></span>');
    const intro = typing ? ed('gr-intro', '과제 상황을 적어요. 예: 여러분은 ○○예요. ○○에게 ○○을 만들어 보여 주세요.', 9)
      : g && g.role ? `여러분은 <b>${esc(g.role)}</b>예요. ${g.situation ? esc(g.situation) : ''} ${g.audience ? `<b>${esc(g.audience)}</b>에게 ` : ''}${g.product ? `<b>${esc(g.product)}</b>을(를) 만들어 보여 주세요.` : ''}` : '여러분은 ______________________예요. ______________________________________________. ______________에게 ______________을(를) 만들어 보여 주세요.';
    const levels = g && g.levels && g.levels.length ? g.levels : GR_LEVELS;
    const rubric = g && g.rubric.filter((r) => r.name.trim()).length ? g.rubric.filter((r) => r.name.trim()) : [{ name: '', cells: [] }, { name: '', cells: [] }, { name: '', cells: [] }];
    let nr = 4; for (let i = 4; i < 8; i++) if (has('gr-r' + i)) nr = i + 1;
    const thead = typing ? GR_LEVELS.map((l, j) => `<th>${edDef('gr-l' + j, l, `단계 ${j + 1}`, 8)}</th>`).join('') : levels.map((l) => `<th>${esc(l)}</th>`).join('');
    const tbody = typing
      ? Array.from({ length: nr }, (_, i) => `<tr><td><b>${ed('gr-r' + i, '기준', 8, '', `기준 ${i + 1}`)}</b></td>${GR_LEVELS.map((_, j) => `<td>${ed(`gr-r${i}-${j}`, '', 8, '', `기준 ${i + 1} 단계 ${j + 1}`)}</td>`).join('')}</tr>`).join('')
      : rubric.map((r) => `<tr><td class="${r.name ? '' : 'blank-cell'}"><b>${esc(r.name)}</b></td>${levels.map((_, i) => `<td>${esc((r.cells || [])[i] || '')}</td>`).join('')}</tr>`).join('');
    const p1 = page(`${header('🎯 전이 과제 안내지', unit)}
      <div class="guide" style="font-size:calc(4.6 * var(--u));line-height:1.6;padding:calc(4 * var(--u)) calc(5 * var(--u));background:#fff6d6;border:calc(.5 * var(--u)) solid #f0a500">${intro}</div>
      <div class="box" style="flex:0 0 auto">
        ${GR_ROWS.map(([l, k]) => `<div class="grasps-row"><div class="gl">${l}</div><div class="gv">${v(k)}</div></div>`).join('')}
      </div>
      <div class="box grow"><div class="bt">📊 이렇게 평가해요 (루브릭)</div>
        <table${typing ? ' class="fixed" style="margin-top:calc(2 * var(--u));flex:1"' : ' style="margin-top:calc(2 * var(--u))"'}><thead><tr><th style="width:20%">기준</th>${thead}</tr></thead>
        <tbody>${tbody}</tbody></table></div>`);
    /* 자기평가 첫 줄들은 루브릭 기준 이름을 따라가요 (직접 입력이면 쓰는 대로 바로 바뀌어요) */
    const crit = typing
      ? Array.from({ length: nr }, (_, i) => `<span class="mirror" data-of="gr-r${i}"${has('gr-r' + i) ? '' : ' hidden'}>나는 「<span>${esc(TYPED['gr-r' + i] || '')}</span>」을(를) 잘 해냈나요?</span>`)
      : rubric.filter((r) => r.name).map((r) => `나는 「${esc(r.name)}」을(를) 잘 해냈나요?`);
    const items = [...crit, '과제의 목표와 청중을 생각하며 만들었나요?', `${T('gen')}을 새로운 상황에 써 보았나요?`, '친구의 의견을 듣고 결과물을 고쳐 보았나요?'];
    const p2 = page(`${header('✅ 전이 과제 자기평가', unit)}
      <div class="guide">솔직하게 체크해요. ★ 하나는 “아직”, ★★는 “조금”, ★★★는 “잘했어요”예요.</div>
      <table class="check"><thead><tr><th>스스로 물어봐요</th><th style="width:28%">별점</th></tr></thead><tbody>
        ${items.map((t) => `<tr${typing && t.includes('class="mirror"') && t.includes(' hidden>') ? ' hidden' : ''}><td>${t}</td><td style="font-size:calc(6 * var(--u));letter-spacing:.2em;color:#c9a000">☆☆☆</td></tr>`).join('')}
      </tbody></table>
      ${box('가장 잘한 점', '', '#12936a', 'flex:1', 'gr-best')}
      ${box('다음에 더 잘하고 싶은 점', '', '#c8631a', 'flex:1', 'gr-next')}
      ${box('친구에게 받은 도움말', '', '#2f7fd1', 'flex:1', 'gr-help')}`, 'GRASPS(Wiggins & McTighe, 이해를 위한 교육과정 설계)를 바탕으로 만든 안내지');
    return [p1, p2];
  }
  function reflect(unit) {
    const q = typing ? `<div class="guide ged">생각해 볼 질문: ${ed('r-q', '이 단원을 배우기 전과 후, 내 생각은 어떻게 달라졌나요?', 8)}</div>`
      : `<div class="guide">${unit && unit.unitQuestion ? `생각해 볼 질문: <b>${esc(unit.unitQuestion)}</b>` : '이 단원(차시)을 배우기 전과 후, 내 생각은 어떻게 달라졌나요?'}</div>`;
    return [page(`${header('🔄 전에는… 이제는…', unit)}
      ${q}
      ${box('전에는 … 라고 생각했어요.', '처음에 가졌던 생각', '#9aa0bf', 'flex:1', 'r-before')}
      ${box('이제는 … 라고 생각해요.', '바뀐 생각 (더 확실해진 생각도 좋아요)', '#12936a', 'flex:1', 'r-now')}
      ${box('생각이 바뀐 까닭은 …', '어떤 활동, 자료, 친구 말 덕분인가요?', '#2f7fd1', 'flex:1', 'r-why')}
      <div class="grid2" style="flex:0 0 calc(42 * var(--u))">${box('아직 궁금한 것', '', '#c0476b', 'height:100%', 'r-wonder')}${box('오늘의 나에게 별점', '★ ★ ★ ★ ★ 에 색칠해요', '#f0a500', 'height:100%')}</div>`, D.PZ_CREDIT)];
  }

  const BUILD = { frayer, stw, kwl, sort, genframe, grasps, reflect };

  /* 단원 내용으로 입력 칸을 채워요 (정렬은 그대로) */
  function fillFromUnit(unit, kind) {
    const T2 = { unit: unit.title + (unit.grade ? ' · ' + unit.grade : '') };
    const g = unit.grasps || {};
    if (kind === 'frayer') T2['f-c'] = state.concept || unit.keywords[0] || '';
    else if (kind === 'kwl') T2['k-topic'] = unit.unitQuestion || unit.title;
    else if (kind === 'genframe') unit.keywords.slice(0, 16).forEach((w, i) => { T2['g-w' + i] = w; });
    else if (kind === 'reflect') { if (unit.unitQuestion) T2['r-q'] = unit.unitQuestion; }
    else if (kind === 'grasps') {
      GR_ROWS.forEach(([, k]) => { if (g[k]) T2['gr-' + k] = g[k]; });
      if (g.role) T2['gr-intro'] = `여러분은 ${g.role}예요.${g.situation ? ' ' + g.situation : ''}${g.audience || g.product ? ` ${g.audience ? g.audience + '에게 ' : ''}${g.product ? g.product + '을(를) 만들어 보여 주세요.' : ''}` : ''}`;
      (g.levels && g.levels.length ? g.levels : GR_LEVELS).slice(0, 4).forEach((l, j) => { T2['gr-l' + j] = l; });
      (g.rubric || []).filter((r) => r.name.trim()).slice(0, 8).forEach((r, i) => {
        T2['gr-r' + i] = r.name;
        (r.cells || []).slice(0, 4).forEach((c, j) => { if (c) T2[`gr-r${i}-${j}`] = c; });
      });
    }
    Object.keys(TYPED).forEach((k) => { if (k.includes('@')) T2[k] = TYPED[k]; }); // 정렬·글자 크기는 그대로 둬요
    TYPED = T2; saveTyped(kind);
  }

  const state = {
    kind: qs('kind') || 'frayer',
    src: qs('src') || (qs('unit') || (settings().currentId && getUnit(settings().currentId)) ? 'unit' : 'blank'),
    unitId: qs('unit') || settings().currentId || '',
    concept: qs('concept') || '',
    phase: D.PHASES.some((p) => p.id === qs('phase')) ? qs('phase') : 'intro',
    pack: null,
  };
  if (!BUILD[state.kind] && state.kind !== 'pack') state.kind = 'frayer';
  state.pack = qs('kinds') ? SHEET_IDS.filter((k) => qs('kinds').split(',').includes(k)) : PACK[state.phase].slice();
  const packMode = () => state.kind === 'pack';
  const CLS = S.classState(); // 🏷️ 반 이름 넣기
  function packHTML(unit) {
    const ph = D.PHASES.find((p) => p.id === state.phase);
    const plan = unit && unit.lessons && unit.lessons.phases ? unit.lessons.phases[state.phase] || {} : {};
    let rids = (plan.routines || []).filter((id) => D.ROUTINES.some((r) => r.id === id));
    const mine = rids.length > 0;
    if (!mine) rids = D.ROUTINES.filter((r) => r.phases.includes(state.phase)).map((r) => r.id);
    const rnames = rids.map((id) => D.ROUTINES.find((r) => r.id === id).name);
    const uq = unit ? '&unit=' + encodeURIComponent(unit.id) : '';
    return `<h2 style="font-size:1.05rem;margin-top:16px">탐구 단계</h2>
      <div class="radio-list">${D.PHASES.map((p) => `<label><input type="radio" name="phase" value="${p.id}" ${p.id === state.phase ? 'checked' : ''}> <span><b style="color:${p.color}">${esc(p.name)}</b> <span class="tiny muted">${esc(p.kid)}</span></span></label>`).join('')}</div>
      ${unit && (plan.hours || plan.activities) ? `<div class="note small" style="margin-top:8px"><b>내 단원 계획 · ${esc(ph.name)}${plan.hours ? ' ' + esc(plan.hours) + '차시' : ''}</b><br>${esc(String(plan.activities || '').slice(0, 160))}${String(plan.activities || '').length > 160 ? '…' : ''}</div>` : ''}
      <h2 style="font-size:1.05rem;margin-top:16px">묶을 활동지 <span class="tiny muted">(★ 이 단계에 잘 어울려요)</span></h2>
      <div class="radio-list">${KINDS.filter((k) => SHEET_IDS.includes(k.id)).map((k) => `<label><input type="checkbox" data-pk="${k.id}" ${state.pack.includes(k.id) ? 'checked' : ''}> <span>${PACK[state.phase].includes(k.id) ? '★ ' : ''}${k.icon} ${esc(k.name)}</span></label>`).join('')}</div>
      <div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap">
        <a class="btn sm" href="print.html?kind=routines&src=blank&routines=${rids.join(',')}" title="${esc(rnames.join(', '))}">💭 사고루틴 포스터 ${rids.length}장 →</a>
        <a class="btn sm ghost" href="board.html?tool=routine${uq}">🖐️ 칠판에서 진행 →</a>
        <a class="btn sm ghost" href="request.html?kinds=${state.pack.join(',')}${uq}" title="반 수·반 인원으로 부수와 장수를 계산해요">🖨️ 인쇄실 요청서 →</a>
      </div>
      <p class="tiny muted" style="margin-top:6px">${mine ? '내 단원 계획에 고른 사고루틴' : '이 단계에 잘 어울리는 사고루틴'}: ${esc(rnames.join(', '))}. 포스터는 종이 방향이 달라서 따로 인쇄해요.</p>`;
  }
  if (!['unit', 'type', 'blank'].includes(state.src)) state.src = 'blank';

  function renderControls() {
    const units = loadUnits();
    if (packMode() && state.src === 'type') state.src = units.length ? 'unit' : 'blank'; // 묶음은 단원 내용·빈 양식으로 인쇄해요
    if (!units.length && state.src === 'unit') state.src = 'blank';
    state.unitId = window.CI_TYPE.pickUnit(units, state.unitId, state.src === 'type');
    const unit = state.src === 'unit' ? getUnit(state.unitId) : null;
    const typeMode = state.src === 'type';
    const c = $('#controls');
    c.innerHTML = `<div class="card">
      <h2 style="font-size:1.05rem">1. 어떤 활동지?</h2>
      <div class="radio-list">${KINDS.map((k) => `<label><input type="radio" name="kind" value="${k.id}" ${state.kind === k.id ? 'checked' : ''}> <span>${k.icon} ${esc(k.name)}</span></label>`).join('')}</div>
      <p class="tiny muted" style="margin-top:6px">${esc(KINDS.find((k) => k.id === state.kind).desc)}</p>
      <h2 style="font-size:1.05rem;margin-top:16px">2. 내용</h2>
      <div class="radio-list">
        <label><input type="radio" name="src" value="unit" ${state.src === 'unit' ? 'checked' : ''} ${units.length ? '' : 'disabled'}> <span>내 단원으로 채우기</span></label>
        ${packMode() ? '' : `<label><input type="radio" name="src" value="type" ${typeMode ? 'checked' : ''}> <span>✏️ 직접 입력하기</span></label>`}
        <label><input type="radio" name="src" value="blank" ${state.src === 'blank' ? 'checked' : ''}> <span>빈 양식 (손으로 쓰기)</span></label>
      </div>
      ${units.length ? window.CI_TYPE.unitSelect(units, state.unitId, typeMode) : ''}
      ${typeMode ? `<div class="note small" style="margin-top:10px">오른쪽 활동지의 칸을 눌러 바로 쓰세요. 칸을 누르면 위에 <b>정렬 단추</b>(왼쪽·가운데·오른쪽)가 나와요. 쓴 내용은 이 기기에 단원마다 따로 저장되고(처음 화면 「내보내기」 파일에도 함께 담겨요), 인쇄하면 칸 표시는 사라져요.</div>
      <div class="row" style="margin-top:8px;gap:6px;flex-wrap:wrap">${getUnit(state.unitId) ? '<button class="btn sm" type="button" id="btn-fill">📥 고른 단원 내용으로 채우기</button>' : ''}<button class="btn sm ghost" type="button" id="btn-clear">🧹 모두 지우기</button></div>` : ''}
      ${packMode() ? packHTML(unit) + '<p class="tiny muted" style="margin-top:6px">✏️ 화면에서 직접 입력하려면 위에서 활동지를 하나씩 골라 주세요.</p>' : ''}
      ${state.kind === 'frayer' && !typeMode ? `<label for="concept" class="small" style="margin-top:8px">가운데 개념</label><input id="concept" type="text" list="kw-list" value="${esc(state.concept)}" placeholder="${unit && unit.keywords[0] ? esc(unit.keywords[0]) : '비우면 빈칸'}"><datalist id="kw-list">${(unit ? unit.keywords : []).map((w) => `<option value="${esc(w)}">`).join('')}</datalist>` : ''}
      <div id="cls-opts">${S.classHTML(CLS)}</div>
      <button class="btn primary" type="button" id="btn-print" style="width:100%;margin-top:16px">🖨️ 인쇄하기 (A4)</button>
      <p class="tiny muted" style="margin-top:8px">인쇄 창에서 여백 「없음」, 배경 그래픽 「켜기」로 맞춰 주세요. 활동지의 이름 칸은 종이에만 써요. 이 앱은 학생 정보를 저장하지 않아요.</p>
    </div>`;
    $$('input[name=kind]', c).forEach((r) => r.addEventListener('change', () => { state.kind = r.value; renderControls(); draw(); }));
    $$('input[name=src]', c).forEach((r) => r.addEventListener('change', () => { state.src = r.value; renderControls(); draw(); }));
    const us = $('#unit-sel', c); if (us) us.addEventListener('change', () => { state.unitId = us.value; if (state.src !== 'type') state.src = 'unit'; renderControls(); draw(); });
    $$('input[name=phase]', c).forEach((r) => r.addEventListener('change', () => { state.phase = r.value; state.pack = PACK[state.phase].slice(); renderControls(); draw(); }));
    $$('[data-pk]', c).forEach((cb) => cb.addEventListener('change', () => { state.pack = SHEET_IDS.filter((k) => $(`[data-pk="${k}"]`, c).checked); draw(); }));
    const ci = $('#concept', c); if (ci) ci.addEventListener('input', window.CI.debounce(() => { state.concept = ci.value.trim(); draw(); }, 300));
    const bf = $('#btn-fill', c); if (bf) bf.addEventListener('click', () => {
      const u = getUnit(state.unitId); if (!u) return;
      if (window.CI_TYPE.hasText(TYPED) && !confirm('지금 입력한 내용을 단원 내용으로 바꿀까요?')) return;
      fillFromUnit(u, state.kind); draw(); toast('단원 내용으로 채웠어요. 칸을 눌러 고쳐 쓰세요.');
    });
    const bc = $('#btn-clear', c); if (bc) bc.addEventListener('click', () => {
      if (!confirm('이 활동지에 입력한 내용을 모두 지울까요?')) return;
      TYPED = {}; saveTyped(state.kind); draw();
    });
    S.classWire($('#cls-opts', c), CLS, draw);
    $('#btn-print', c).addEventListener('click', () => window.print());
  }

  function draw() {
    const unit = state.src === 'unit' && state.unitId ? getUnit(state.unitId) : null;
    const el = $('#sheets');
    typing = state.src === 'type' && !packMode();
    TYPED = typing ? TY.get('sheets', state.unitId, state.kind) : {};
    el.className = 'sheets A4' + (typing ? ' typing' : '');
    S.setPage('A4');
    const lu = unit || getUnit(state.unitId); // 반 이름표에 붙일 학년
    el.innerHTML = packMode()
      ? S.withClasses(() => state.pack.flatMap((k) => BUILD[k](unit, { concept: state.concept })), CLS, lu).join('') || '<div class="empty" style="background:#fff">묶을 활동지를 하나 이상 골라 주세요.</div>'
      : S.withClasses(() => BUILD[state.kind](unit, { concept: state.concept }), CLS, lu).join('');
    S.applyRenderMode(el);
    $('#page-count').textContent = `${$$('.sheet', el).length}장` + (S.classCount(CLS) ? ` (${S.classCount(CLS)}개 반)` : '');
    if (document.body.classList.contains('render')) S.layout(el); else requestAnimationFrame(() => S.layout(el, $('#preview')));
    if (!document.body.classList.contains('render')) {
      const u = new URL(location.href);
      u.searchParams.set('kind', state.kind); u.searchParams.set('src', state.src);
      if (packMode()) { u.searchParams.set('phase', state.phase); if (state.pack.join() !== PACK[state.phase].join()) u.searchParams.set('kinds', state.pack.join(',')); else u.searchParams.delete('kinds'); }
      else { u.searchParams.delete('phase'); u.searchParams.delete('kinds'); }
      const uid = unit ? unit.id : typing ? state.unitId : '';
      if (uid) u.searchParams.set('unit', uid); else u.searchParams.delete('unit');
      S.classURL(u, CLS);
      history.replaceState(null, '', u);
    }
  }

  /* 직접 입력: 쓰는 대로 저장하고, 넘치면 글자를 줄여요. 칸을 누르면 정렬 막대가 떠요 (typekit.js) */
  window.CI_TYPE.wire($('#sheets'), {
    get: () => TYPED,
    save: () => saveTyped(state.kind),
    boxSel: '.fill, .center, .gv, .ws td, .ws th, .bl, .wchip, .guide.ged, .bq.ged, .unitname',
    fit: (el) => S.fitAll(el.parentElement),
    onInput: (el, v) => {
      $$(`.mirror[data-of="${el.dataset.k}"]`).forEach((m) => {
        m.firstElementChild.textContent = v;
        const show = !!v.trim();
        m.hidden = !show; m.closest('tr').hidden = !show;
      });
    },
    toast,
  });

  if (qs('render') === '1') document.body.classList.add('render'); else renderControls();
  draw();
  window.addEventListener('resize', () => S.layout($('#sheets'), $('#preview')));
  window.addEventListener('beforeprint', () => { $('#sheets').style.zoom = 1; });
  window.addEventListener('afterprint', () => S.layout($('#sheets'), $('#preview')));
  window.CI_SHEETS = { KINDS };
})();
