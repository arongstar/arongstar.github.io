/* 교실 환경구성 인쇄 꾸러미: 칠판 단원 안내표, 개념벽, 탐구 질문 벽, 사고루틴 포스터, 탐구 단계 포스터 */
(function () {
  const { $, $$, esc, qs, T, loadUnits, getUnit, settings, toast } = window.CI;
  const D = window.CI_DATA;
  const S = window.CI_SHEET;
  const SITE = '개념 탐구 공방 · arongstar.kr/inquiry';

  /* ───── 직접 입력하기: 종이 위 점선 칸에 바로 써요. 이 기기(localStorage)에만 저장 ───── */
  const TKEY = 'ci.print.typed.v1';
  const typedAll = () => { try { return JSON.parse(localStorage.getItem(TKEY) || '{}') || {}; } catch { return {}; } };
  let TYPED = {}; // 지금 고른 종류의 입력값 { 칸 이름: 글 }
  function saveTyped(kind) { const all = typedAll(); all[kind] = TYPED; try { localStorage.setItem(TKEY, JSON.stringify(all)); } catch { toast('저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.'); } }
  const multi = (t) => esc(t || '').replace(/\n/g, '<br>');
  /* 입력 칸: 바깥 상자(모양) 안에 넣는 글 칸. 넘치면 글자가 작아져요(fit). */
  const ed = (key, ph, min = 10, cls = '') => `<div class="edit fit ${cls}" contenteditable="true" data-k="${esc(key)}" data-ph="${esc(ph)}" data-min="${min}" spellcheck="false" role="textbox" aria-multiline="true" aria-label="${esc(ph)}">${multi(TYPED[key])}</div>`;

  const CAT = {
    title: { label: '단원명', icon: '📘', c: '#141838', soft: '#eef0ff' },
    theme: { label: '초학문 주제', icon: '🌏', c: '#7a55c7', soft: '#f1ebff' },
    unitQ: { label: () => T('unitQ'), icon: '❓', c: '#ffc83d', ci: '#141838', soft: '#fff6d6' },
    lens: { label: '개념적 렌즈', icon: '🔍', c: '#2f7fd1', soft: '#e6f2ff' },
    keywords: { label: () => T('keyword'), icon: '🔑', c: '#12936a', soft: '#dff6eb' },
    gen: { label: () => T('gen'), icon: '💡', c: '#c8631a', soft: '#fff0e3' },
    question: { label: '탐구 질문', icon: '🧭', c: '#c0476b', soft: '#ffe9f0' },
    routine: { label: '오늘의 사고루틴', icon: '💭', c: '#1f8a9e', soft: '#e0f5f8' },
    learner: { label: '우리가 기를 모습', icon: '🌱', c: '#4f6a8f', soft: '#eaf0f7' },
  };
  const label = (k) => (typeof CAT[k].label === 'function' ? CAT[k].label() : CAT[k].label);

  const KINDS = [
    { id: 'board', name: '칠판 단원 안내표', icon: '🧲', desc: 'A4 가로 반 장짜리 자석 띠. 같은 종류는 같은 색이에요.' },
    { id: 'conceptwall', name: '개념벽', icon: '🧱', desc: '7가지 핵심 개념 카드, 개념 은행 머리글, 빈 개념 카드' },
    { id: 'questionwall', name: '탐구 질문 벽', icon: '🙋', desc: '머리글, 질문 종류 띠, 질문 카드, 궁금해요 판, 질문 이어달리기' },
    { id: 'routines', name: '사고루틴 포스터', icon: '💭', desc: '12가지 사고루틴 A4 포스터' },
    { id: 'phases', name: '탐구 단계 포스터', icon: '🪜', desc: '도입→탐구→일반화→전이→정리, 7단계 탐구, 「지금 여기」 카드' },
  ];

  /* ───── 칠판 안내표 ───── */
  function stripHTML(cat, pos, opts) {
    const C = CAT[cat];
    const style = `--c:${C.c};--soft:${C.soft};${C.ci ? `--ci:${C.ci};` : ''}`;
    const lb = opts.label || label(cat);
    const body = opts.edit ? `<div class="txt">${ed(opts.key, `여기를 눌러 ${lb} 입력`, 14)}</div>`
      : opts.blank ? `<div class="txt blank"><div class="lines"></div></div>` : `<div class="txt fit" data-min="14"><div>${opts.html}</div></div>`;
    return `<div class="strip ${pos}" style="${style}"><div class="lab"><span class="ic" aria-hidden="true">${C.icon}</span><b>${esc(opts.label || label(cat))}</b>${opts.small ? `<small>${esc(opts.small)}</small>` : ''}</div>${body}</div>`;
  }
  function boardSheets(unit, o) {
    const strips = [];
    const inc = o.cats;
    if (o.typing) {
      const blanks = [['title', 1], ['theme', 1], ['unitQ', 1], ['lens', 1], ['keywords', 1], ['gen', o.counts.gen], ['question', o.counts.question], ['routine', 1], ['learner', 1]];
      blanks.forEach(([k, n]) => { if (!inc[k]) return; for (let i = 0; i < n; i++) strips.push([k, { edit: true, key: `${k}-${i}`, label: n > 1 ? `${label(k)} ${i + 1}` : undefined }]); });
    } else if (unit) {
      if (inc.title && unit.title) strips.push(['title', { html: esc(unit.title), small: [unit.grade, unit.subjects].filter(Boolean).join(' ') }]);
      if (inc.theme && unit.theme) strips.push(['theme', { html: esc(unit.theme) }]);
      if (inc.unitQ && unit.unitQuestion) strips.push(['unitQ', { html: esc(unit.unitQuestion) }]);
      if (inc.lens && unit.lens) strips.push(['lens', { html: `${esc(unit.lens)}${unit.lensQuestion ? `<span class="sub">${esc(unit.lensQuestion)}</span>` : ''}` }]);
      if (inc.keywords && unit.keywords.length) strips.push(['keywords', { html: unit.keywords.map(esc).join(' · ') }]);
      if (inc.gen) unit.gens.filter((g) => g.text.trim()).forEach((g, i, arr) => strips.push(['gen', { html: esc(g.text), label: arr.length > 1 ? `${label('gen')} ${i + 1}` : label('gen') }]));
      if (inc.question) unit.questions.filter((q) => q.text.trim() && q.type !== 'F').slice(0, 8).forEach((q) => strips.push(['question', { html: esc(q.text), small: D.QTYPES[q.type].name }]));
      if (inc.routine) {
        const ids = [...new Set(Object.values(unit.lessons.phases || {}).flatMap((p) => (p && p.routines) || []))];
        ids.map((id) => D.ROUTINES.find((r) => r.id === id)).filter(Boolean).forEach((r) => strips.push(['routine', { html: `${esc(r.name)}<span class="sub">${r.steps.map((s) => esc(s.k)).join(' → ')}</span>` }]));
        if (!ids.length) strips.push(['routine', { blank: true }]);
      }
      if (inc.learner && unit.learner.length) strips.push(['learner', { html: unit.learner.map(esc).join(' · ') }]);
    } else {
      const blanks = [['title', 1], ['theme', 1], ['unitQ', 1], ['lens', 1], ['keywords', 1], ['gen', 3], ['question', 3], ['routine', 1], ['learner', 1]];
      blanks.forEach(([k, n]) => { if (!inc[k]) return; for (let i = 0; i < n; i++) strips.push([k, { blank: true, label: n > 1 ? `${label(k)} ${i + 1}` : undefined }]); });
    }
    const pages = [];
    for (let i = 0; i < strips.length; i += 2) {
      const a = strips[i], b = strips[i + 1];
      pages.push(`<div class="sheet l">${stripHTML(a[0], 'top', a[1])}<div class="cut-h"></div>${b ? stripHTML(b[0], 'bot', b[1]) : ''}<div class="pagetag">${SITE}</div></div>`);
    }
    return pages;
  }

  /* ───── 개념벽 ───── */
  function conceptCard(c, kind) {
    return `<div class="sheet p"><div class="concept-card" style="--c:${c.color};--soft:${c.soft}">
      <div class="band"><b>${esc(c.name)}</b>${c.en ? `<span>${esc(c.en)}</span>` : ''}<span class="kind">${esc(kind)}</span></div>
      ${c.img ? `<div class="img"><img src="${c.img}" alt=""></div>` : ''}
      <div class="body">
        <div class="meaning fit" data-min="12" style="max-height:calc(36 * var(--u))">${esc(c.meaning || '')}</div>
        <div class="bigq"><small>생각을 여는 질문</small>${esc(c.question || '')}</div>
        ${c.more && c.more.length ? `<ul class="more">${c.more.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}
        ${c.blankLines ? '<div class="blank-line"></div><div class="blank-line"></div><div class="blank-line"></div>' : ''}
      </div></div>${S.foot(c.credit || D.PYP_CREDIT)}</div>`;
  }
  /* 직접 입력용 큰 개념 카드 (7가지 밖의 렌즈나 우리 반 개념) */
  function editConceptCard() {
    return `<div class="sheet p"><div class="concept-card" style="--c:#141838;--soft:#fff6d6">
      <div class="band"><b class="eband">${ed('cc-name', '개념 이름', 20, 'one')}</b><span class="kind">우리 반 개념</span></div>
      <div class="body">
        <div class="meaning" style="height:calc(60 * var(--u))">${ed('cc-mean', '이 개념의 뜻을 아이들 말로 써요', 12)}</div>
        <div class="bigq"><small>생각을 여는 질문</small><div style="height:calc(36 * var(--u))">${ed('cc-q', '생각을 여는 질문을 써요', 12)}</div></div>
        <div class="more" style="flex:1;min-height:0">${ed('cc-more', '더 생각해 볼 질문이나 예를 써요', 10)}</div>
      </div></div>${S.foot('개념 탐구 공방에서 직접 입력해 만든 개념 카드예요.')}</div>`;
  }
  function miniEdit(key, color) {
    return `<div class="cell"><div class="mini" style="--c:${color}"><div class="mh"><span>개념 카드</span><span>🔑</span></div><div class="mb">
      <div class="word">${ed(key + '-w', '개념', 16, 'one')}</div>
      <div class="row-l">뜻 (내 말로)</div><div class="mfield" style="flex:2">${ed(key + '-m', '', 8)}</div>
      <div class="row-l">예</div><div class="mfield">${ed(key + '-e', '', 8)}</div>
      <div class="row-l">질문</div><div class="mfield">${ed(key + '-q', '', 8)}</div></div></div></div>`;
  }
  function miniConcept(word, color) {
    return `<div class="cell"><div class="mini" style="--c:${color}"><div class="mh"><span>개념 카드</span><span>🔑</span></div><div class="mb">
      <div class="word ${word ? 'fit' : ''}" data-min="16">${esc(word || '')}</div>
      <div class="row-l">뜻 (내 말로)</div><div class="ln"></div><div class="ln"></div>
      <div class="row-l">예</div><div class="ln"></div>
      <div class="row-l">질문</div><div class="ln"></div></div></div></div>`;
  }
  function quadPage(cells) { return `<div class="sheet p"><div class="quad">${cells.join('')}</div><div class="cut-h"></div><div class="cut-v"></div><div class="pagetag">${SITE}</div></div>`; }
  function conceptSheets(unit, o) {
    const pages = [];
    pages.push(`<div class="sheet l"><div class="banner" style="--c:#141838"><div class="star" aria-hidden="true">⭐🔑⭐</div><h1>우리 반 개념 은행</h1><p>새로 만난 개념을 모으고, 내 말로 뜻을 써 붙여요.</p></div><div class="pagetag">${SITE}</div></div>`);
    if (o.typing) {
      pages.push(editConceptCard());
      D.KEY_CONCEPTS.forEach((c) => pages.push(conceptCard(c, '핵심 개념')));
      const colors = ['#12936a', '#2f7fd1', '#c0476b', '#7a55c7'];
      const cells = Array.from({ length: o.counts.cards }, (_, i) => miniEdit(`mini-${i}`, colors[i % 4]));
      for (let i = 0; i < cells.length; i += 4) pages.push(quadPage(cells.slice(i, i + 4)));
      return pages;
    }
    if (unit && unit.lens && !D.KEY_CONCEPTS.some((c) => c.name === unit.lens)) {
      const o = D.OTHER_LENSES.find((c) => c.name === unit.lens);
      pages.push(conceptCard({ name: unit.lens, color: '#141838', soft: '#eef0ff', meaning: o ? o.meaning : '', question: unit.lensQuestion || (o ? o.question : ''), blankLines: !o, credit: '이 단원의 개념적 렌즈예요.' }, '개념적 렌즈'));
    }
    D.KEY_CONCEPTS.forEach((c) => {
      const isLens = unit && unit.lens === c.name;
      pages.push(conceptCard({ ...c, question: isLens && unit.lensQuestion ? unit.lensQuestion : c.question }, isLens ? '이 단원의 렌즈' : '핵심 개념'));
    });
    const colors = ['#12936a', '#2f7fd1', '#c0476b', '#7a55c7'];
    const words = unit ? unit.keywords.slice() : [];
    const cells = words.map((w, i) => miniConcept(w, colors[i % 4]));
    const blankCount = Math.max(4, (4 - (cells.length % 4)) % 4 || 4);
    for (let i = 0; i < blankCount; i++) cells.push(miniConcept('', colors[(words.length + i) % 4]));
    for (let i = 0; i < cells.length; i += 4) pages.push(quadPage(cells.slice(i, i + 4)));
    return pages;
  }

  /* ───── 탐구 질문 벽 ───── */
  function qHead(t, pos) {
    const q = D.QTYPES[t];
    return `<div class="qhead ${pos}" style="--c:${q.color};--soft:${q.soft}"><div class="l"><b>${esc(q.name)}</b><span>${esc(q.en)} question</span></div>
      <div class="r"><div class="kid">${esc(q.kid)}</div><div class="st">${q.stems.slice(0, 4).map((s) => `<span>${esc(s)}</span>`).join('')}</div></div></div>`;
  }
  function wonderHead(pos) {
    return `<div class="qhead ${pos}" style="--c:#141838;--soft:#fff6d6"><div class="l" style="background:#ffc83d;color:#141838"><b>궁금해요!</b><span>Wonder wall</span></div>
      <div class="r"><div class="kid">궁금한 것을 붙임쪽지에 써서 붙여요.</div><div class="st"><span>왜 그럴까?</span><span>만약 ~라면?</span><span>어떻게 알 수 있을까?</span><span>무엇이 다를까?</span></div></div></div>`;
  }
  function qCard(q) {
    const t = q ? D.QTYPES[q.type] : null;
    const c = t ? t.color : '#141838';
    return `<div class="cell"><div class="mini" style="--c:${c}"><div class="mh"><span>${t ? esc(t.name) : '우리의 질문'}</span><span>🧭</span></div>
      <div class="mb">${q && q.text ? `<div class="qtext fit" data-min="14">${esc(q.text)}</div>` : '<div class="ln"></div><div class="ln"></div><div class="ln"></div><div class="ln"></div>'}</div></div></div>`;
  }
  /* 직접 입력용 질문 카드: 머리띠를 누르면 사실 → 개념 → 논쟁 → 우리의 질문 순서로 바뀌어요 */
  const QT_ORDER = ['F', 'C', 'D', ''];
  const qtInfo = (t) => (t && D.QTYPES[t] ? { name: D.QTYPES[t].name, c: D.QTYPES[t].color } : { name: '우리의 질문', c: '#141838' });
  function qEdit(i) {
    const t = TYPED[`qt-${i}`] !== undefined ? TYPED[`qt-${i}`] : QT_ORDER[i % 4];
    const inf = qtInfo(t);
    return `<div class="cell"><div class="mini" style="--c:${inf.c}"><button type="button" class="mh qt-switch" data-qt="${i}" title="눌러서 질문 종류 바꾸기"><span>${esc(inf.name)}</span><span class="no-print-i">🔄 종류 바꾸기</span><span class="print-only-i">🧭</span></button>
      <div class="mb"><div class="qtext">${ed(`q-${i}`, '질문을 입력하세요', 14)}</div></div></div></div>`;
  }
  function questionSheets(unit, o) {
    const pages = [];
    if (o.typing) {
      pages.push(`<div class="sheet l"><div class="banner" style="--c:#c0476b"><div class="star" aria-hidden="true">🙋‍♀️❓🙋‍♂️</div><h1>우리의 탐구 질문</h1><div class="uq">${ed('uq', '여기를 눌러 단원의 큰 질문 입력', 16)}</div></div><div class="pagetag">${SITE}</div></div>`);
      pages.push(`<div class="sheet l">${qHead('F', 'top')}<div class="cut-h"></div>${qHead('C', 'bot')}<div class="pagetag">${SITE}</div></div>`);
      pages.push(`<div class="sheet l">${qHead('D', 'top')}<div class="cut-h"></div>${wonderHead('bot')}<div class="pagetag">${SITE}</div></div>`);
      const cells = Array.from({ length: o.counts.qcards }, (_, i) => qEdit(i));
      for (let i = 0; i < cells.length; i += 4) pages.push(quadPage(cells.slice(i, i + 4)));
      const legs = [['처음 질문', '#2f7fd1'], ['이어진 질문', '#12936a'], ['더 깊은 질문', '#c0476b'], ['우리의 탐구 질문', '#7a55c7']];
      pages.push(`<div class="sheet l"><div class="relay"><h2>🏃 질문 이어달리기 <small>친구 질문에 이어서 더 깊은 질문을 만들어요. “왜?” “그러면?” “만약?”</small></h2>
        <div class="track">${legs.map(([n, c], i) => `${i ? '<div class="arrow" aria-hidden="true">➜</div>' : ''}<div class="leg" style="--c:${c}"><div class="lh">${i + 1}. ${n}</div><div class="lb">${ed(`relay-${i}`, '질문 입력', 10)}</div></div>`).join('')}</div></div><div class="pagetag">${SITE}</div></div>`);
      return pages;
    }
    pages.push(`<div class="sheet l"><div class="banner" style="--c:#c0476b"><div class="star" aria-hidden="true">🙋‍♀️❓🙋‍♂️</div><h1>우리의 탐구 질문</h1>${unit && unit.unitQuestion ? `<div class="uq fit" data-min="16">${esc(unit.unitQuestion)}</div>` : '<p>질문이 탐구를 이끌어요. 사실 → 개념 → 논쟁으로 생각을 키워요.</p>'}</div><div class="pagetag">${SITE}</div></div>`);
    pages.push(`<div class="sheet l">${qHead('F', 'top')}<div class="cut-h"></div>${qHead('C', 'bot')}<div class="pagetag">${SITE}</div></div>`);
    pages.push(`<div class="sheet l">${qHead('D', 'top')}<div class="cut-h"></div>${wonderHead('bot')}<div class="pagetag">${SITE}</div></div>`);
    const qsList = unit ? unit.questions.filter((q) => q.text.trim()) : [];
    const order = { F: 0, C: 1, D: 2 };
    const cells = qsList.sort((a, b) => order[a.type] - order[b.type]).map(qCard);
    if (!cells.length) ['F', 'C', 'D', null].forEach((t) => cells.push(qCard(t ? { type: t, text: '' } : null)));
    while (cells.length % 4) cells.push(qCard(null));
    for (let i = 0; i < cells.length; i += 4) pages.push(quadPage(cells.slice(i, i + 4)));
    const legs = [['처음 질문', '#2f7fd1'], ['이어진 질문', '#12936a'], ['더 깊은 질문', '#c0476b'], ['우리의 탐구 질문', '#7a55c7']];
    pages.push(`<div class="sheet l"><div class="relay"><h2>🏃 질문 이어달리기 <small>친구 질문에 이어서 더 깊은 질문을 만들어요. “왜?” “그러면?” “만약?”</small></h2>
      <div class="track">${legs.map(([n, c], i) => `${i ? '<div class="arrow" aria-hidden="true">➜</div>' : ''}<div class="leg" style="--c:${c}"><div class="lh">${i + 1}. ${n}</div><div class="lb"></div></div>`).join('')}</div></div><div class="pagetag">${SITE}</div></div>`);
    return pages;
  }

  /* ───── 사고루틴 포스터 ───── */
  const PURPOSE_COLOR = { '탐색': ['#2f7fd1', '#e6f2ff'], '종합': ['#12936a', '#dff6eb'], '심화': ['#7a55c7', '#f1ebff'] };
  function routinePoster(r) {
    const [c, soft] = PURPOSE_COLOR[r.purpose] || ['#141838', '#eef0ff'];
    return `<div class="sheet p"><div class="rposter" style="--c:${c};--soft:${soft}">
      <div class="top"><div class="tt"><span class="ptag">${esc(r.purpose)}하는 루틴 · ${esc(r.time)}</span><h1>${esc(r.name)}</h1><div class="en">${esc(r.en)}</div><div class="when">이럴 때: ${esc(r.when)}</div></div>${r.img ? `<img src="${r.img}" alt="">` : ''}</div>
      <div class="rsteps">${r.steps.map((s, i) => `<div class="step"><div class="k"><span class="n">${i + 1}</span><b>${esc(s.k)}</b></div><div class="q"><div class="qq fit" data-min="12">${esc(s.q)}</div><div class="tp">💬 ${esc(s.tip)}</div></div></div>`).join('')}</div>
      <div class="tbox"><b>👩‍🏫 선생님 팁</b> ${esc(r.teacher)}</div>
    </div>${S.foot(D.PZ_CREDIT + ' · ' + SITE)}</div>`;
  }
  function routineSheets(_unit, o) {
    const ids = o.routines && o.routines.length ? o.routines : D.ROUTINES.map((r) => r.id);
    return D.ROUTINES.filter((r) => ids.includes(r.id)).map(routinePoster);
  }

  /* ───── 탐구 단계 포스터 ───── */
  function phaseSheets() {
    const pages = [];
    const PH_CREDIT = '경기도교육청 「초등 깊이있는 수업 프레임워크」(2024)의 수업 설계 흐름을 우리말로 정리 · ' + SITE;
    pages.push(`<div class="sheet l"><div class="phposter"><h1>🗺️ 우리의 탐구 여정</h1><div class="flow">${D.PHASES.map((p, i) => `${i ? '<div class="arr" aria-hidden="true">➜</div>' : ''}<div class="ph" style="--c:${p.color};--soft:${p.soft}"><span class="no">${i + 1}</span><img src="${p.img}" alt=""><div class="nm">${esc(p.name)}</div><div class="en">${p.en}</div><div class="kd fit" data-min="10">${esc(p.kid)}</div></div>`).join('')}</div></div>${S.foot(PH_CREDIT)}</div>`);
    pages.push(`<div class="sheet l"><div class="phposter"><h1>🌱 개념기반 탐구 7단계</h1><div class="grid7">${D.PHASES7.slice(0, 6).map((p, i) => `<div class="ph" style="--c:${p.color};--soft:#fff"><span class="no">${i + 1}</span><div style="flex:1;min-width:0"><div class="nm">${esc(p.name)} <span class="en">${p.en}</span></div><div class="kd">${esc(p.kid)}</div></div></div>`).join('')}</div>
      <div class="reflect">🔄 ${esc(D.PHASES7[6].name)} — ${esc(D.PHASES7[6].kid)}</div></div>${S.foot('Marschall & French, Concept-Based Inquiry in Action(2018)의 탐구 단계를 바탕으로 우리말로 다시 정리 · ' + SITE)}</div>`);
    pages.push(`<div class="sheet l"><div class="here-card top">👇 지금 우리는 여기!</div><div class="cut-h"></div><div class="here-card bot" style="background:#fff">🎯 다음은 여기!</div><div class="pagetag">${SITE}</div></div>`);
    return pages;
  }

  const BUILD = { board: boardSheets, conceptwall: conceptSheets, questionwall: questionSheets, routines: routineSheets, phases: phaseSheets };

  /* ───── 화면 ───── */
  const state = {
    kind: qs('kind') || 'board',
    src: qs('src') || (qs('unit') ? 'unit' : (settings().currentId && getUnit(settings().currentId) ? 'unit' : 'blank')),
    unitId: qs('unit') || settings().currentId || '',
    size: qs('size') === 'A3' ? 'A3' : 'A4',
    cats: Object.fromEntries(Object.keys(CAT).map((k) => [k, true])),
    routines: (qs('routines') || '').split(',').filter(Boolean),
    counts: Object.assign({ gen: 3, question: 3, cards: 8, qcards: 8 }, typedAll()._counts || {}),
  };
  if (!KINDS.some((k) => k.id === state.kind)) state.kind = 'board';
  if (!['unit', 'blank', 'type'].includes(state.src)) state.src = 'blank';
  function saveCounts() { const all = typedAll(); all._counts = state.counts; try { localStorage.setItem(TKEY, JSON.stringify(all)); } catch {} }

  /* 직접 입력 칸에 단원 내용을 한 번에 넣어요 (그다음 마음대로 고쳐 써요) */
  function fillFromUnit(unit) {
    const T2 = {};
    if (state.kind === 'board') {
      T2['title-0'] = unit.title || '';
      T2['theme-0'] = unit.theme || '';
      T2['unitQ-0'] = unit.unitQuestion || '';
      T2['lens-0'] = [unit.lens, unit.lensQuestion].filter(Boolean).join('\n');
      T2['keywords-0'] = unit.keywords.join(' · ');
      const gens = unit.gens.filter((g) => g.text.trim());
      const qsl = unit.questions.filter((q) => q.text.trim() && q.type !== 'F');
      state.counts.gen = Math.min(8, Math.max(1, gens.length));
      state.counts.question = Math.min(8, Math.max(1, qsl.length));
      gens.forEach((g, i) => { if (i < 8) T2[`gen-${i}`] = g.text; });
      qsl.forEach((q, i) => { if (i < 8) T2[`question-${i}`] = q.text; });
      const ids = [...new Set(Object.values(unit.lessons.phases || {}).flatMap((p) => (p && p.routines) || []))];
      T2['routine-0'] = ids.map((id) => (D.ROUTINES.find((r) => r.id === id) || {}).name).filter(Boolean).join(' · ');
      T2['learner-0'] = unit.learner.join(' · ');
    } else if (state.kind === 'conceptwall') {
      if (unit.lens) {
        const o = D.OTHER_LENSES.find((c) => c.name === unit.lens) || D.KEY_CONCEPTS.find((c) => c.name === unit.lens);
        T2['cc-name'] = unit.lens; T2['cc-mean'] = o ? o.meaning : ''; T2['cc-q'] = unit.lensQuestion || (o ? o.question : '');
      }
      unit.keywords.forEach((w, i) => { T2[`mini-${i}-w`] = w; });
      state.counts.cards = Math.min(24, Math.max(4, Math.ceil(unit.keywords.length / 4) * 4));
    } else if (state.kind === 'questionwall') {
      T2.uq = unit.unitQuestion || '';
      const order = { F: 0, C: 1, D: 2 };
      const qsl = unit.questions.filter((q) => q.text.trim()).sort((a, b) => order[a.type] - order[b.type]).slice(0, 24);
      qsl.forEach((q, i) => { T2[`q-${i}`] = q.text; T2[`qt-${i}`] = q.type; });
      state.counts.qcards = Math.min(24, Math.max(4, Math.ceil(qsl.length / 4) * 4));
    }
    TYPED = T2; saveTyped(state.kind); saveCounts();
  }

  function typeOptsHTML(units) {
    if (state.src !== 'type') return '';
    if (state.kind === 'routines' || state.kind === 'phases') return '<p class="note small" style="margin-top:10px">이 게시물은 내용이 정해져 있어서 입력 칸이 없어요. 그대로 인쇄해 쓰세요.</p>';
    const num = (k, lab, max, step = 1) => `<label class="small" style="display:flex;align-items:center;gap:8px;margin-top:6px">${lab}<input type="number" data-count="${k}" min="${step}" max="${max}" step="${step}" value="${state.counts[k]}" style="width:72px"></label>`;
    const counts = state.kind === 'board' ? num('gen', `${esc(T('gen'))} 띠 수`, 8) + num('question', '탐구 질문 띠 수', 8)
      : state.kind === 'conceptwall' ? num('cards', '작은 개념 카드 수 (4장씩)', 24, 4) : num('qcards', '질문 카드 수 (4장씩)', 24, 4);
    return `<div class="note blue small" style="margin-top:10px"><b>✏️ 종이 위 칸을 눌러 바로 입력하세요.</b> 글이 길면 글자가 저절로 작아져요. 입력한 내용은 이 기기에만 저장되고, 인쇄할 때는 칸 표시가 사라져요.${state.kind === 'questionwall' ? ' 질문 카드 머리띠를 누르면 질문 종류가 바뀌어요.' : ''}</div>
      ${counts}
      <div class="row" style="margin-top:10px">${units.length ? '<button type="button" class="btn sm" id="btn-fill">📥 단원 내용으로 채우기</button>' : ''}<button type="button" class="btn sm ghost" id="btn-clear">🧹 입력 지우기</button></div>`;
  }

  function renderControls() {
    const units = loadUnits();
    if (!units.some((u) => u.id === state.unitId)) state.unitId = units[0] ? units[0].id : '';
    if (!units.length && state.src === 'unit') state.src = 'blank';
    const c = $('#controls');
    c.innerHTML = `<div class="card">
      <h2 style="font-size:1.05rem">1. 무엇을 만들까요?</h2>
      <div class="radio-list" role="radiogroup" aria-label="게시물 종류">${KINDS.map((k) => `<label><input type="radio" name="kind" value="${k.id}" ${state.kind === k.id ? 'checked' : ''}> <span>${k.icon} ${esc(k.name)}</span></label>`).join('')}</div>
      <p class="tiny muted" style="margin-top:6px" id="kind-desc"></p>
      <h2 style="font-size:1.05rem;margin-top:16px">2. 내용</h2>
      <div class="radio-list">
        <label><input type="radio" name="src" value="unit" ${state.src === 'unit' ? 'checked' : ''} ${units.length ? '' : 'disabled'}> <span>내 단원으로 채우기</span></label>
        <label><input type="radio" name="src" value="type" ${state.src === 'type' ? 'checked' : ''}> <span>✏️ 직접 입력하기</span></label>
        <label><input type="radio" name="src" value="blank" ${state.src === 'blank' ? 'checked' : ''}> <span>빈 양식 (손으로 쓰기)</span></label>
      </div>
      ${units.length ? `<label for="unit-sel" class="small" style="margin-top:8px">단원</label><select id="unit-sel">${units.map((u) => `<option value="${esc(u.id)}" ${u.id === state.unitId ? 'selected' : ''}>${esc(u.title || '(제목 없음)')}</option>`).join('')}</select>` : '<p class="tiny muted">아직 만든 단원이 없어요. 빈 양식을 쓰거나 <a href="index.html#examples">예시 단원</a>을 불러와 보세요.</p>'}
      <div id="type-opts">${typeOptsHTML(units)}</div>
      <h2 style="font-size:1.05rem;margin-top:16px">3. 종이</h2>
      <div class="seg" role="group" aria-label="종이 크기">${['A4', 'A3'].map((s) => `<button type="button" class="chip" data-size="${s}" aria-pressed="${state.size === s}">${s}</button>`).join('')}</div>
      <div id="kind-opts"></div>
      <button class="btn primary" type="button" id="btn-print" style="width:100%;margin-top:16px">🖨️ 인쇄하기</button>
      <p class="tiny muted" style="margin-top:8px">인쇄 창에서 <b>여백: 없음</b>, <b>배경 그래픽: 켜기</b>, <b>배율: 100%(기본)</b>로 맞춰 주세요. PDF로 저장하려면 대상(프린터)을 「PDF로 저장」으로 고르세요.</p>
      <p class="tiny muted">자석 띠는 코팅한 뒤 뒤에 고무자석을 붙이면 칠판에 붙여 쓸 수 있어요.</p>
    </div>`;
    $('#kind-desc').textContent = KINDS.find((k) => k.id === state.kind).desc;
    $$('input[name=kind]', c).forEach((r) => r.addEventListener('change', () => { state.kind = r.value; renderControls(); draw(); }));
    $$('input[name=src]', c).forEach((r) => r.addEventListener('change', () => { state.src = r.value; renderControls(); draw(); }));
    const us = $('#unit-sel', c); if (us) us.addEventListener('change', () => { state.unitId = us.value; if (state.src === 'type') return; state.src = 'unit'; $$('input[name=src]', c).forEach((r) => (r.checked = r.value === 'unit')); draw(); });
    $$('[data-size]', c).forEach((b) => b.addEventListener('click', () => { state.size = b.dataset.size; $$('[data-size]', c).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); draw(); }));
    const ko = $('#kind-opts', c);
    if (state.kind === 'board') {
      ko.innerHTML = `<h2 style="font-size:1.05rem;margin-top:16px">넣을 띠</h2><div class="radio-list">${Object.keys(CAT).map((k) => `<label><input type="checkbox" data-cat="${k}" ${state.cats[k] ? 'checked' : ''}> <span>${CAT[k].icon} ${esc(label(k))}</span></label>`).join('')}</div>`;
      $$('[data-cat]', ko).forEach((cb) => cb.addEventListener('change', () => { state.cats[cb.dataset.cat] = cb.checked; draw(); }));
    } else if (state.kind === 'routines') {
      ko.innerHTML = `<h2 style="font-size:1.05rem;margin-top:16px">고를 루틴 <span class="tiny muted">(안 고르면 전부)</span></h2><div class="radio-list">${D.ROUTINES.map((r) => `<label><input type="checkbox" data-rt="${r.id}" ${state.routines.includes(r.id) ? 'checked' : ''}> <span>${esc(r.name)}</span></label>`).join('')}</div>`;
      $$('[data-rt]', ko).forEach((cb) => cb.addEventListener('change', () => { state.routines = $$('[data-rt]', ko).filter((x) => x.checked).map((x) => x.dataset.rt); draw(); }));
    } else ko.innerHTML = '';
    $$('[data-count]', c).forEach((inp) => inp.addEventListener('change', () => {
      const k = inp.dataset.count, step = +inp.step || 1, max = +inp.max;
      let v = Math.round((parseInt(inp.value, 10) || step) / step) * step; v = Math.min(max, Math.max(step, v)); inp.value = v;
      state.counts[k] = v; saveCounts(); draw();
    }));
    const bf = $('#btn-fill', c); if (bf) bf.addEventListener('click', () => {
      const u = getUnit(state.unitId); if (!u) return;
      const has = Object.values(TYPED).some((v) => String(v || '').trim());
      if (has && !confirm('지금 입력한 내용을 단원 내용으로 바꿀까요?')) return;
      fillFromUnit(u); renderControls(); draw(); toast('단원 내용으로 채웠어요. 칸을 눌러 고쳐 쓰세요.');
    });
    const bc = $('#btn-clear', c); if (bc) bc.addEventListener('click', () => {
      if (!confirm('이 게시물에 입력한 내용을 모두 지울까요?')) return;
      TYPED = {}; saveTyped(state.kind); draw();
    });
    $('#btn-print', c).addEventListener('click', () => window.print());
  }

  function draw() {
    const unit = state.src === 'unit' && state.unitId ? getUnit(state.unitId) : null;
    const el = $('#sheets');
    el.className = 'sheets ' + state.size + (state.src === 'type' ? ' typing' : '');
    S.setPage(state.size);
    const typing = state.src === 'type' && ['board', 'conceptwall', 'questionwall'].includes(state.kind);
    TYPED = state.src === 'type' ? typedAll()[state.kind] || {} : {};
    const pages = BUILD[state.kind](unit, { cats: state.cats, routines: state.routines, typing, counts: state.counts });
    el.innerHTML = pages.join('') || '<div class="empty" style="background:#fff">보여 줄 내용이 없어요. 단원에 내용을 채우거나 「빈 양식」을 골라 주세요.</div>';
    S.applyRenderMode(el);
    $('#page-count') && ($('#page-count').textContent = `${$$('.sheet', el).length}장`);
    if (document.body.classList.contains('render')) S.layout(el); else requestAnimationFrame(() => S.layout(el, $('#preview')));
    if (!document.body.classList.contains('render')) {
      const u = new URL(location.href);
      u.searchParams.set('kind', state.kind); u.searchParams.set('size', state.size); u.searchParams.set('src', state.src);
      if (unit) u.searchParams.set('unit', unit.id); else u.searchParams.delete('unit');
      history.replaceState(null, '', u);
    }
  }

  /* 직접 입력: 쓰는 대로 저장하고, 넘치면 글자를 줄여요 */
  const sheetsEl = $('#sheets');
  let plainOK = false;
  try { const t = document.createElement('div'); t.contentEditable = 'plaintext-only'; plainOK = t.contentEditable === 'plaintext-only'; } catch { plainOK = false; }
  const textOf = (el) => el.innerText.replace(/ /g, ' ').replace(/\n+$/, '');
  sheetsEl.addEventListener('focusin', (e) => { const el = e.target.closest && e.target.closest('.edit'); if (el && plainOK && el.contentEditable !== 'plaintext-only') el.contentEditable = 'plaintext-only'; });
  sheetsEl.addEventListener('input', (e) => {
    const el = e.target.closest && e.target.closest('.edit');
    if (!el) return;
    const v = textOf(el);
    if (!v.trim() && el.innerHTML !== '') el.innerHTML = '';
    TYPED[el.dataset.k] = v; saveTyped(state.kind);
    S.fitAll(el.parentElement);
  });
  sheetsEl.addEventListener('paste', (e) => {
    const el = e.target.closest && e.target.closest('.edit');
    if (!el) return;
    e.preventDefault();
    const t = (e.clipboardData || window.clipboardData).getData('text/plain');
    document.execCommand('insertText', false, t);
  });
  sheetsEl.addEventListener('click', (e) => {
    const sw = e.target.closest('.qt-switch');
    if (sw) {
      const i = sw.dataset.qt;
      const cur = TYPED[`qt-${i}`] !== undefined ? TYPED[`qt-${i}`] : QT_ORDER[i % 4];
      const next = QT_ORDER[(QT_ORDER.indexOf(cur) + 1) % QT_ORDER.length];
      TYPED[`qt-${i}`] = next; saveTyped(state.kind);
      const inf = qtInfo(next);
      sw.closest('.mini').style.setProperty('--c', inf.c);
      sw.firstElementChild.textContent = inf.name;
      return;
    }
    if (e.target.closest('.edit')) return;
    const box = e.target.closest('.txt, .word, .qtext, .mfield, .lb, .uq, .meaning, .bigq, .more, .band');
    const ed2 = box && box.querySelector('.edit');
    if (ed2) { ed2.focus(); const r = document.createRange(); r.selectNodeContents(ed2); r.collapse(false); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); }
  });

  if (qs('render') !== '1') renderControls();
  else document.body.classList.add('render');
  draw();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => S.layout($('#sheets'), $('#preview')));
  window.addEventListener('resize', () => S.layout($('#sheets'), $('#preview')));
  window.addEventListener('beforeprint', () => { $('#sheets').style.zoom = 1; });
  window.addEventListener('afterprint', () => S.layout($('#sheets'), $('#preview')));
  window.CI_PRINT = { KINDS, BUILD };
})();
