/* 칠판 인터랙티브 자료: 개념 분류, 질문 벽, 사고루틴 진행(타이머), 프레이어 함께 채우기, 일반화 문장 퍼즐 */
(function () {
  const { $, $$, esc, uid, qs, josa, loadUnits, getUnit, settings, saveSettings, toast } = window.CI;
  const D = window.CI_DATA;
  const K = window.CI_CHECK;
  const KEY = 'ci.board.v1';

  const TOOLS = [
    { id: 'sort', name: '개념 분류', icon: '🗂️' },
    { id: 'qwall', name: '질문 벽', icon: '🙋' },
    { id: 'routine', name: '사고루틴 진행', icon: '⏱️' },
    { id: 'frayer', name: '프레이어 모형', icon: '🔷' },
    { id: 'puzzle', name: '문장 퍼즐', icon: '🧩' },
  ];
  const COLORS = ['c-y', 'c-b', 'c-g', 'c-p', 'c-v'];

  let unit = null;
  let tool = TOOLS.some((t) => t.id === qs('tool')) ? qs('tool') : 'sort';
  let all = {};
  try { all = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { all = {}; }
  const key = () => (unit ? unit.id : 'blank');
  const st = () => { all[key()] = all[key()] || {}; return all[key()]; };
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {} };

  /* ── 끌어 옮기기 (마우스·터치·펜 모두) ── */
  function enableDrag(root, onDrop) {
    root.querySelectorAll('.dcard').forEach((card) => {
      card.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        e.preventDefault();
        const rect = card.getBoundingClientRect();
        const ghost = card.cloneNode(true);
        ghost.classList.add('ghost');
        ghost.style.width = rect.width + 'px';
        document.body.appendChild(ghost);
        const dx = e.clientX - rect.left, dy = e.clientY - rect.top;
        const move = (ev) => {
          ghost.style.left = ev.clientX - dx + 'px'; ghost.style.top = ev.clientY - dy + 'px';
          $$('.over', root).forEach((z) => z.classList.remove('over'));
          const z = zoneAt(ev.clientX, ev.clientY); if (z) z.classList.add('over');
        };
        move(e);
        card.classList.add('dragging');
        card.setPointerCapture(e.pointerId);
        const up = (ev) => {
          card.removeEventListener('pointermove', move); card.removeEventListener('pointerup', up); card.removeEventListener('pointercancel', up);
          const z = zoneAt(ev.clientX, ev.clientY);
          ghost.remove(); card.classList.remove('dragging');
          $$('.over', root).forEach((x) => x.classList.remove('over'));
          if (z) onDrop(card.dataset.id, z.dataset.zone);
        };
        card.addEventListener('pointermove', move); card.addEventListener('pointerup', up); card.addEventListener('pointercancel', up);
      });
      // 키보드: ←/→ 로 칸 옮기기, Delete 로 지우기
      card.addEventListener('keydown', (e) => {
        const zones = $$('[data-zone]', root).map((z) => z.dataset.zone);
        const cur = card.closest('[data-zone]').dataset.zone;
        const i = zones.indexOf(cur);
        if (e.key === 'ArrowRight' && i < zones.length - 1) { e.preventDefault(); onDrop(card.dataset.id, zones[i + 1], true); }
        if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); onDrop(card.dataset.id, zones[i - 1], true); }
        if (e.key === 'Delete' || e.key === 'Backspace') { const b = card.querySelector('.del'); if (b) { e.preventDefault(); b.click(); } }
      });
    });
    function zoneAt(x, y) { const el = document.elementFromPoint(x, y); return el ? el.closest('[data-zone]') : null; }
  }
  const refocus = (id) => { const c = document.querySelector(`.dcard[data-id="${id}"]`); if (c) c.focus(); };

  /* ───── 1. 개념 분류 ───── */
  function toolSort(host) {
    const s = st();
    if (!s.sort) {
      const words = unit ? [...unit.keywords, ...unit.know].filter(Boolean) : ['나비', '참새', '고양이', '개구리', '금붕어', '박쥐'];
      s.sort = { zones: [{ id: 'z1', name: '같은 무리 ①' }, { id: 'z2', name: '같은 무리 ②' }, { id: 'z3', name: '예가 아닌 것' }], cards: words.map((w, i) => ({ id: uid('c'), text: w, zone: 'pool', color: COLORS[i % 5] })) };
    }
    const S = s.sort;
    host.innerHTML = `<div class="addrow"><label for="sort-in" class="sr-only">카드 내용</label><input id="sort-in" class="binput" placeholder="카드에 쓸 낱말·사례를 입력하고 「카드 추가」"><button class="bbtn y" type="button" id="sort-add">＋ 카드 추가</button><button class="bbtn" type="button" id="sort-zone">＋ 칸 추가</button></div>
      <div class="pool" data-zone="pool"><span class="pl">🃏 카드 모음 — 끌어서 칸으로 옮겨요 (키보드: ← → 키)</span>${S.cards.filter((c) => c.zone === 'pool').map(cardHTML).join('')}</div>
      <div class="zones">${S.zones.map((z) => `<div class="zone" data-zone="${z.id}"><div class="zh"><input aria-label="칸 이름" value="${esc(z.name)}" data-zn="${z.id}"><button class="bbtn sm" type="button" data-zdel="${z.id}" aria-label="칸 지우기">✕</button></div><div class="items">${S.cards.filter((c) => c.zone === z.id).map(cardHTML).join('')}</div></div>`).join('')}</div>`;
    function cardHTML(c) { return `<div class="dcard ${c.color}" tabindex="0" data-id="${c.id}" role="button" aria-label="${esc(c.text)} 카드">${esc(c.text)}<button class="del" type="button" data-del="${c.id}" aria-label="${esc(c.text)} 지우기">✕</button></div>`; }
    const add = () => { const v = $('#sort-in').value.trim(); if (!v) return; S.cards.push({ id: uid('c'), text: v, zone: 'pool', color: COLORS[S.cards.length % 5] }); persist(); render(); $('#sort-in').focus(); };
    $('#sort-add').onclick = add;
    $('#sort-in').addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
    $('#sort-zone').onclick = () => { S.zones.push({ id: uid('z'), name: '새 칸' }); persist(); render(); };
    $$('[data-zn]', host).forEach((i) => i.addEventListener('input', () => { S.zones.find((z) => z.id === i.dataset.zn).name = i.value; persist(); }));
    $$('[data-zdel]', host).forEach((b) => b.addEventListener('click', () => { S.cards.forEach((c) => { if (c.zone === b.dataset.zdel) c.zone = 'pool'; }); S.zones = S.zones.filter((z) => z.id !== b.dataset.zdel); persist(); render(); }));
    $$('[data-del]', host).forEach((b) => b.addEventListener('click', () => { S.cards = S.cards.filter((c) => c.id !== b.dataset.del); persist(); render(); }));
    enableDrag(host, (id, zone, kb) => { S.cards.find((c) => c.id === id).zone = zone; persist(); render(); if (kb) refocus(id); });
  }

  /* ───── 2. 질문 벽 ───── */
  function toolQwall(host) {
    const s = st();
    if (!s.qwall) s.qwall = { cards: [] };
    const S = s.qwall;
    host.innerHTML = `<div class="addrow"><label for="q-in" class="sr-only">질문</label><input id="q-in" class="binput" placeholder="학생 질문을 입력해요 (이름은 쓰지 않아요)">
      <button class="bbtn y" type="button" id="q-add">＋ 질문 붙이기</button>${unit && unit.questions.length ? '<button class="bbtn" type="button" id="q-load">📥 단원 질문 불러오기</button>' : ''}</div>
      <div class="pool" data-zone="new"><span class="pl">🆕 새 질문 — 함께 읽고 어떤 질문인지 분류해 봐요</span>${S.cards.filter((c) => c.zone === 'new').map(cardHTML).join('')}</div>
      <div class="zones">${['F', 'C', 'D'].map((t) => `<div class="zone" data-zone="${t}" style="border-color:${D.QTYPES[t].color}"><div class="zh"><span class="zt" style="color:${t === 'F' ? '#9ccaff' : t === 'C' ? '#8ce0b6' : '#ffb3ae'}">${D.QTYPES[t].name}</span></div><small>${esc(D.QTYPES[t].kid)}</small><div class="items">${S.cards.filter((c) => c.zone === t).map(cardHTML).join('')}</div></div>`).join('')}</div>`;
    function cardHTML(c) {
      const hint = c.zone === 'new' ? K.guessQuestionType(c.text) : null;
      return `<div class="dcard ${c.zone !== 'new' ? c.zone : ''}" style="background:#fffdf3" tabindex="0" data-id="${c.id}" role="button" aria-label="질문: ${esc(c.text)}">${esc(c.text)}${hint ? `<span class="tg" style="background:${D.QTYPES[hint].color}" title="규칙으로 짐작한 종류">${D.QTYPES[hint].short}?</span>` : ''}<button class="del" type="button" data-del="${c.id}" aria-label="질문 지우기">✕</button></div>`;
    }
    const add = () => { const v = $('#q-in').value.trim(); if (!v) return; S.cards.push({ id: uid('q'), text: v, zone: 'new' }); persist(); render(); $('#q-in').focus(); };
    $('#q-add').onclick = add;
    $('#q-in').addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
    const ld = $('#q-load'); if (ld) ld.onclick = () => { unit.questions.filter((q) => q.text.trim() && !S.cards.some((c) => c.text === q.text)).forEach((q) => S.cards.push({ id: uid('q'), text: q.text, zone: 'new' })); persist(); render(); toast('단원 질문을 「새 질문」에 붙였어요.'); };
    $$('[data-del]', host).forEach((b) => b.addEventListener('click', () => { S.cards = S.cards.filter((c) => c.id !== b.dataset.del); persist(); render(); }));
    enableDrag(host, (id, zone, kb) => { S.cards.find((c) => c.id === id).zone = zone; persist(); render(); if (kb) refocus(id); });
  }

  /* ───── 3. 사고루틴 진행 ───── */
  let timer = { left: 180, total: 180, run: false, h: null };
  function toolRoutine(host) {
    const s = st();
    if (!s.routine) {
      const fromUnit = unit ? Object.values(unit.lessons.phases || {}).flatMap((p) => (p && p.routines) || [])[0] : null;
      s.routine = { id: fromUnit || 'stw', step: 0 };
    }
    const S = s.routine;
    const r = D.ROUTINES.find((x) => x.id === S.id) || D.ROUTINES[0];
    if (S.step >= r.steps.length) S.step = 0;
    const stp = r.steps[S.step];
    const fmt = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    host.innerHTML = `<div class="addrow"><label for="rt-sel" class="sr-only">사고루틴 고르기</label><select id="rt-sel" class="bselect">${D.ROUTINES.map((x) => `<option value="${x.id}" ${x.id === r.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
      <div class="rt-dots" role="tablist" aria-label="단계">${r.steps.map((x, i) => `<button type="button" data-step="${i}" ${i === S.step ? 'aria-current="step"' : ''}>${i + 1}. ${esc(x.k)}</button>`).join('')}</div></div>
      <div class="rt-wrap">
        <div class="rt-main">
          <div class="stepno">${esc(r.name)} · ${S.step + 1} / ${r.steps.length}</div>
          <div class="stepk">${esc(stp.k)}</div>
          <div class="stepq">${esc(stp.q)}</div>
          <div class="steptip">💬 ${esc(stp.tip)}</div>
          <div class="row" style="justify-content:center;margin-top:8px"><button class="bbtn" type="button" id="rt-prev" ${S.step === 0 ? 'disabled' : ''}>◀ 이전</button><button class="bbtn y" type="button" id="rt-next" ${S.step === r.steps.length - 1 ? 'disabled' : ''}>다음 ▶</button></div>
        </div>
        <div class="timer"><div style="font-weight:800;font-size:1.2rem">⏱️ 타이머</div>
          <div class="tv ${timer.left === 0 ? 'end' : ''}" id="tv" role="timer" aria-live="off">${fmt(timer.left)}</div>
          <div class="presets">${[1, 2, 3, 5, 10].map((m) => `<button class="bbtn sm" type="button" data-min="${m}">${m}분</button>`).join('')}</div>
          <div class="row" style="justify-content:center"><button class="bbtn y" type="button" id="t-go">${timer.run ? '⏸ 멈춤' : '▶ 시작'}</button><button class="bbtn" type="button" id="t-reset">↺ 다시</button></div>
          <div class="credit-b">${esc(D.PZ_CREDIT)}</div>
        </div>
      </div>`;
    $('#rt-sel').onchange = (e) => { S.id = e.target.value; S.step = 0; persist(); render(); };
    $$('[data-step]', host).forEach((b) => b.addEventListener('click', () => { S.step = +b.dataset.step; persist(); render(); }));
    $('#rt-prev').onclick = () => { S.step--; persist(); render(); };
    $('#rt-next').onclick = () => { S.step++; persist(); render(); };
    $$('[data-min]', host).forEach((b) => b.addEventListener('click', () => { stopT(); timer.total = timer.left = +b.dataset.min * 60; render(); }));
    $('#t-go').onclick = () => { if (timer.run) stopT(); else startT(); render(); };
    $('#t-reset').onclick = () => { stopT(); timer.left = timer.total; render(); };
    function startT() {
      if (timer.left === 0) timer.left = timer.total;
      timer.run = true;
      timer.h = setInterval(() => {
        timer.left = Math.max(0, timer.left - 1);
        const tv = $('#tv'); if (tv) { tv.textContent = fmt(timer.left); tv.classList.toggle('end', timer.left === 0); }
        if (timer.left === 0) { stopT(); beep(); const g = $('#t-go'); if (g) g.textContent = '▶ 시작'; }
      }, 1000);
    }
    function stopT() { timer.run = false; clearInterval(timer.h); }
  }
  function beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.35, 0.7].forEach((t) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.value = 880; g.gain.value = 0.15; o.connect(g); g.connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.2); });
    } catch {}
  }

  /* ───── 4. 프레이어 ───── */
  function toolFrayer(host) {
    const s = st();
    if (!s.frayer) s.frayer = { concept: unit && unit.keywords[0] ? unit.keywords[0] : '', notes: { def: [], attr: [], ex: [], non: [] } };
    const S = s.frayer;
    const Q = [['def', '뜻 (내 말로)', '#9ccaff'], ['attr', '특징', '#8ce0b6'], ['ex', '예', '#ffcf9a'], ['non', '예가 아닌 것', '#ffb3ae']];
    host.innerHTML = `<div class="fr-grid">${Q.map(([k, l, c]) => `<div class="fr-q" style="border-color:${c}"><div class="fh"><span style="color:${c}">${l}</span><span class="spacer"></span><button class="bbtn sm" type="button" data-add="${k}" aria-label="${l}에 붙임쪽지 추가">＋ 붙이기</button></div>
      <div class="notes">${S.notes[k].map((n, i) => `<span class="note-s">${esc(n)}<button type="button" data-rm="${k}-${i}" aria-label="지우기">✕</button></span>`).join('')}</div></div>`).join('')}
      <div class="fr-center"><label for="fr-c" class="sr-only">가운데 개념</label><input id="fr-c" value="${esc(S.concept)}" placeholder="개념"></div></div>`;
    $('#fr-c').addEventListener('input', (e) => { S.concept = e.target.value; persist(); });
    $$('[data-add]', host).forEach((b) => b.addEventListener('click', () => {
      const v = prompt('붙임쪽지에 쓸 내용을 입력하세요. (학생 이름은 쓰지 않아요)');
      if (v && v.trim()) { S.notes[b.dataset.add].push(v.trim()); persist(); render(); }
    }));
    $$('[data-rm]', host).forEach((b) => b.addEventListener('click', () => { const [k, i] = b.dataset.rm.split('-'); S.notes[k].splice(+i, 1); persist(); render(); }));
  }

  /* ───── 5. 일반화 문장 퍼즐 ───── */
  function toolPuzzle(host) {
    const s = st();
    if (!s.puzzle) s.puzzle = { tokens: [], extra: [] };
    const S = s.puzzle;
    const concepts = [...new Set([...(unit ? unit.keywords : ['환경', '생물', '변화', '관계', '사람', '생활']), ...(unit && unit.lens ? [unit.lens] : []), ...S.extra])];
    const joins = ['은/는', '이/가', '을/를', '와/과', '의', '에', '에 따라', '때문에', '할수록', '-면', '서로', '더', '함께', '그리고'];
    const PAIR = { '은/는': '은는', '이/가': '이가', '을/를': '을를', '와/과': '과와' };
    const verbs = D.STRONG_VERBS.slice(0, 16);
    const sentence = () => {
      let out = '';
      S.tokens.forEach((t) => {
        if (t.t === 'j' && PAIR[t.v]) out = josa(out, PAIR[t.v]);
        else if (t.t === 'j' && ['의', '에'].includes(t.v)) out += t.v;
        else if (t.t === 'j' && t.v === '-면') out += '면';
        else out += (out ? ' ' : '') + t.v;
      });
      return out ? out.replace(/\s*\.$/, '') + '.' : '';
    };
    host.innerHTML = `<div class="pz-strip" aria-live="polite" aria-label="만든 문장">${S.tokens.length ? S.tokens.map((t, i) => { const shown = PAIR[t.v] && i > 0 ? josa(S.tokens[i - 1].v, PAIR[t.v]).slice(S.tokens[i - 1].v.length) : t.v; return `<button class="pz-tok ${t.t}" type="button" data-rm="${i}" aria-label="${esc(shown)} 빼기">${esc(shown)}</button>`; }).join('') : '<span class="ph">아래 카드를 눌러 문장을 만들어요. 문장 속 카드를 누르면 빠져요.</span>'}</div>
      <div class="row" style="margin-bottom:12px"><button class="bbtn y" type="button" id="pz-check">🔍 문장 살펴보기</button><button class="bbtn" type="button" id="pz-undo">↩ 한 칸 지우기</button><button class="bbtn" type="button" id="pz-clear">🧹 비우기</button></div>
      <div class="pz-rows">
        <div class="pz-row"><span class="lab">🔑 개념</span>${concepts.map((w) => `<button class="pz-tok k" type="button" data-t="k" data-v="${esc(w)}">${esc(w)}</button>`).join('')}<input id="pz-new" class="binput" style="max-width:220px;min-height:52px;font-size:1.1rem" placeholder="개념 추가" aria-label="개념 카드 추가"></div>
        <div class="pz-row"><span class="lab">🔗 이음말</span>${joins.map((w) => `<button class="pz-tok j" type="button" data-t="j" data-v="${esc(w)}">${esc(w)}</button>`).join('')}</div>
        <div class="pz-row"><span class="lab">🏃 동사</span>${verbs.map((w) => `<button class="pz-tok v" type="button" data-t="v" data-v="${esc(w)}">${esc(w)}</button>`).join('')}</div>
      </div>
      <div class="pz-result" id="pz-res">${S.tokens.length ? `만든 문장: <b>${esc(sentence())}</b>` : '💡 예: 「사람」+「은/는」+「환경」+「에 따라」+「생활」+「을/를」+「바꾼다」 → 사람은 환경에 따라 생활을 바꾼다. 조사(은/는, 을/를)는 받침에 맞게 저절로 바뀌어요.'}</div>`;
    $$('[data-t]', host).forEach((b) => b.addEventListener('click', () => { S.tokens.push({ t: b.dataset.t, v: b.dataset.v }); persist(); render(); }));
    $$('[data-rm]', host).forEach((b) => b.addEventListener('click', () => { S.tokens.splice(+b.dataset.rm, 1); persist(); render(); }));
    $('#pz-undo').onclick = () => { S.tokens.pop(); persist(); render(); };
    $('#pz-clear').onclick = () => { S.tokens = []; persist(); render(); };
    $('#pz-new').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.value.trim()) { S.extra.push(e.target.value.trim()); persist(); render(); $('#pz-new').focus(); } });
    $('#pz-check').onclick = () => {
      const sent = sentence();
      if (!sent) return toast('먼저 카드를 골라 문장을 만들어요.');
      const r = K.checkGeneralization(sent, { keywords: concepts, lens: unit ? unit.lens : '' });
      $('#pz-res').innerHTML = `만든 문장: <b>${esc(sent)}</b> — <b>${K.LEVEL_LABEL[r.level]}</b><ul>${r.items.map((i) => `<li class="${i.lv}">${esc(i.msg)}</li>`).join('')}</ul>`;
    };
  }

  const RENDER = { sort: toolSort, qwall: toolQwall, routine: toolRoutine, frayer: toolFrayer, puzzle: toolPuzzle };
  function render() {
    $('#tabs').innerHTML = TOOLS.map((t) => `<button class="chip" role="tab" type="button" data-tool="${t.id}" aria-selected="${t.id === tool}" aria-pressed="${t.id === tool}">${t.icon} ${t.name}</button>`).join('');
    $$('#tabs [data-tool]').forEach((b) => b.addEventListener('click', () => { tool = b.dataset.tool; history.replaceState(null, '', `?tool=${tool}${unit ? '&unit=' + encodeURIComponent(unit.id) : ''}`); render(); }));
    const t = TOOLS.find((x) => x.id === tool);
    $('#tool-title').textContent = `${t.icon} ${t.name}${unit && unit.title ? ' — ' + unit.title : ''}`;
    RENDER[tool]($('#tool'));
  }

  // 단원 고르기
  const units = loadUnits();
  const sel = $('#unit-sel');
  const id = qs('unit') || settings().currentId;
  unit = (id && getUnit(id)) || null;
  sel.innerHTML = `<option value="">단원 없이 (연습용)</option>${units.map((u) => `<option value="${esc(u.id)}" ${unit && u.id === unit.id ? 'selected' : ''}>${esc(u.title || '(제목 없음)')}</option>`).join('')}`;
  sel.addEventListener('change', () => { unit = sel.value ? getUnit(sel.value) : null; if (unit) saveSettings({ currentId: unit.id }); render(); });

  $('#btn-reset').addEventListener('click', () => {
    if (!confirm('이 도구의 칠판 내용을 지우고 처음부터 시작할까요?')) return;
    delete st()[tool]; persist(); render();
  });
  $('#btn-full').addEventListener('click', () => {
    const el = $('#stage');
    if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => toast('전체 화면을 열 수 없어요.'));
  });
  document.addEventListener('fullscreenchange', () => { $('#btn-full').textContent = document.fullscreenElement ? '⛶ 전체 화면 닫기' : '⛶ 전체 화면'; });
  render();
})();
