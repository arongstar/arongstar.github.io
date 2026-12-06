/* 개념 탐구 공방 — 공통 기능
   - 저장: 이 기기 브라우저의 localStorage 에만 저장해요. 서버로 보내지 않아요.
   - 윗줄(아롱별 교실 링크 + 메뉴), 알림, 용어 바꾸기(핵심 문장/일반화) */
(function () {
  const KEY_UNITS = 'ci.units.v1';
  const KEY_SET = 'ci.settings.v1';
  const APP_NAME = '개념 탐구 공방';

  /* ── 작은 도구 ── */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = (p = 'id') => p + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  const qs = (k) => new URLSearchParams(location.search).get(k);
  const clean = (arr) => (arr || []).map((s) => String(s || '').trim()).filter(Boolean);
  function debounce(fn, ms = 300) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
  /* 받침에 맞는 조사: josa('변화','은는') → '변화는' */
  function josa(word, pair) {
    const w = String(word || '');
    const ch = w.charCodeAt(w.length - 1);
    const has = ch >= 0xac00 && ch <= 0xd7a3 ? (ch - 0xac00) % 28 !== 0 : false;
    const [a, b] = { '은는': ['은', '는'], '이가': ['이', '가'], '을를': ['을', '를'], '과와': ['과', '와'], '으로로': ['으로', '로'] }[pair] || ['', ''];
    if (pair === '으로로' && has && (ch - 0xac00) % 28 === 8) return w + '로'; // ㄹ 받침
    return w + (has ? a : b);
  }

  /* ── 설정 ── */
  function settings() {
    try { return Object.assign({ term: 'gg', currentId: null }, JSON.parse(localStorage.getItem(KEY_SET) || '{}')); }
    catch { return { term: 'gg', currentId: null }; }
  }
  function saveSettings(patch) {
    const s = Object.assign(settings(), patch);
    try { localStorage.setItem(KEY_SET, JSON.stringify(s)); } catch {}
    return s;
  }
  /* 용어: gg = 경기도식(핵심 문장·핵심 질문), gen = 일반(일반화·단원 질문) */
  function T(key) {
    const gg = settings().term !== 'gen';
    const map = {
      gen: gg ? '핵심 문장' : '일반화',
      genLong: gg ? '핵심 문장(일반화)' : '일반화(핵심 문장)',
      keyword: gg ? '핵심어' : '개념(핵심어)',
      lens: gg ? '연결개념(개념적 렌즈)' : '개념적 렌즈',
      lensShort: gg ? '개념적 렌즈' : '개념적 렌즈',
      unitQ: gg ? '핵심 질문' : '단원 질문',
    };
    return map[key] || key;
  }

  /* ── 단원 저장소 ── */
  function blankUnit() {
    return {
      id: uid('u'), v: 1, createdAt: Date.now(), updatedAt: Date.now(), example: false,
      title: '', grade: '', subjects: '', hours: '', period: '', theme: '', themeNote: '', learner: [], note: '',
      standards: [], // {code, text, subject, gradeBand, verified}
      coreIdeas: [], know: [], doSkills: [], values: [], // 핵심 아이디어, 내용 요소(지식·이해 / 과정·기능 / 가치·태도)
      keywords: [], // 핵심어(개념)
      lens: '', lensQuestion: '',
      unitQuestion: '',
      gens: [], // {id, text}
      questions: [], // {id, type:'F'|'C'|'D', text, genId}
      kud: { know: [], do: [], understand: [] },
      grasps: { goal: '', role: '', audience: '', situation: '', product: '', standards: '', levels: ['매우 잘함', '잘함', '보통', '노력 필요'], rubric: [] },
      lessons: { total: '', phases: {} }, // phases[id] = {hours, routines:[], activities, questions}
    };
  }
  function normalizeUnit(u) {
    const b = blankUnit();
    const out = Object.assign(b, u || {});
    out.kud = Object.assign(b.kud, (u && u.kud) || {});
    out.grasps = Object.assign(blankUnit().grasps, (u && u.grasps) || {});
    out.lessons = Object.assign({ total: '', phases: {} }, (u && u.lessons) || {});
    ['standards', 'coreIdeas', 'know', 'doSkills', 'values', 'keywords', 'gens', 'questions', 'learner'].forEach((k) => { if (!Array.isArray(out[k])) out[k] = []; });
    if (!out.id) out.id = uid('u');
    return out;
  }
  function loadUnits() {
    try { const a = JSON.parse(localStorage.getItem(KEY_UNITS) || '[]'); return Array.isArray(a) ? a.map(normalizeUnit) : []; }
    catch { return []; }
  }
  function saveUnits(list) {
    try { localStorage.setItem(KEY_UNITS, JSON.stringify(list)); return true; }
    catch (e) { toast('저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.'); return false; }
  }
  function getUnit(id) { return loadUnits().find((u) => u.id === id) || null; }
  function putUnit(unit) {
    unit.updatedAt = Date.now();
    const list = loadUnits();
    const i = list.findIndex((u) => u.id === unit.id);
    if (i >= 0) list[i] = unit; else list.unshift(unit);
    saveUnits(list);
    saveSettings({ currentId: unit.id });
    return unit;
  }
  function deleteUnit(id) {
    saveUnits(loadUnits().filter((u) => u.id !== id));
    if (settings().currentId === id) saveSettings({ currentId: null });
  }
  function currentUnit() {
    const id = qs('unit') || qs('id') || settings().currentId;
    return id ? getUnit(id) : null;
  }
  function download(filename, text, type = 'application/json') {
    const blob = new Blob([text], { type: type + ';charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function exportUnits(units, name) {
    const payload = { app: 'concept-inquiry', version: 1, exportedAt: new Date().toISOString(), units };
    const safe = (name || 'units').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40);
    download(`개념탐구_${safe}.json`, JSON.stringify(payload, null, 2));
  }
  function importUnitsFromText(text) {
    const data = JSON.parse(text);
    const arr = Array.isArray(data) ? data : Array.isArray(data.units) ? data.units : data && data.title !== undefined ? [data] : null;
    if (!arr) throw new Error('단원 파일 모양이 아니에요.');
    const list = loadUnits();
    let n = 0;
    arr.forEach((raw) => {
      const u = normalizeUnit(raw);
      if (list.some((x) => x.id === u.id)) u.id = uid('u');
      u.example = false;
      list.unshift(u); n++;
    });
    saveUnits(list);
    return n;
  }

  /* ── 교육과정 데이터(있으면) ── */
  function curriculum() {
    const C = window.CURRICULUM;
    if (!C || !Array.isArray(C.subjects)) return null;
    return C;
  }
  /* 1~2학년 통합교과는 두 판이 있어요.
     - 현행(기본): 2022.12 원고시본 — 2024.3.1.~2028.2.29. 적용 → CURRICULUM.alternates[0]
     - 2026 개정: 국가교육위원회 고시 제2026-1호 — 2028.3.1.부터 적용 → CURRICULUM.subjects 안의 통합교과(건강한 생활 포함)
     settings().integ = 'current' | 'rev2026' */
  const INTEG = ['바른 생활', '슬기로운 생활', '즐거운 생활', '건강한 생활'];
  const isInteg = (s) => INTEG.includes(s.subject) && String(s.gradeBand || '').includes('1');
  function integAlternate() {
    const C = curriculum();
    return C && Array.isArray(C.alternates) && C.alternates[0] && Array.isArray(C.alternates[0].subjects) ? C.alternates[0] : null;
  }
  function subjectEntries(integ) {
    const C = curriculum();
    if (!C) return [];
    const alt = integAlternate();
    const v = integ || settings().integ || 'current';
    if (!alt || v === 'rev2026') return C.subjects.map((s) => ({ ...s, version: alt && isInteg(s) ? '2026 개정(2028.3.~)' : '' }));
    return [...C.subjects.filter((s) => !isInteg(s)), ...alt.subjects.map((s) => ({ ...s, version: '현행(2022.12 고시)' }))];
  }
  const _idx = {};
  function standardsIndex(integ) {
    const v = integ || settings().integ || 'current';
    if (_idx[v]) return _idx[v];
    const out = [];
    subjectEntries(v).forEach((s) => (s.standards || []).forEach((st) => {
      if (st && st.code) out.push({ code: st.code, text: st.text || '', subject: s.subject || '', gradeBand: s.gradeBand || '', area: s.area || '', coreIdeas: s.coreIdeas || [], content: s.content || null, version: s.version || '' });
    }));
    return (_idx[v] = out);
  }
  function findStandard(code) {
    const norm = (c) => String(c || '').replace(/[\s\[\]]/g, '');
    const v = settings().integ || 'current';
    return standardsIndex(v).find((s) => norm(s.code) === norm(code)) || standardsIndex(v === 'current' ? 'rev2026' : 'current').find((s) => norm(s.code) === norm(code)) || null;
  }

  /* ── 알림 ── */
  let toastEl;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch {}
      ta.remove(); return ok;
    }
  }

  /* ── 윗줄 ── */
  const NAV = [
    ['index.html', '처음', 'home'],
    ['unit.html', '단원 설계', 'unit'],
    ['print.html', '교실 꾸미기', 'print'],
    ['sheets.html', '활동지', 'sheets'],
    ['board.html', '칠판 자료', 'board'],
    ['routines.html', '사고루틴', 'routines'],
    ['downloads.html', '내려받기', 'downloads'],
    ['guide.html', '도움말', 'guide'],
  ];
  function renderTopbar() {
    const host = document.querySelector('header.topbar');
    if (!host) return;
    const page = host.dataset.page || '';
    host.innerHTML = `<div class="topbar-in">
      <a class="hub-pill" href="https://arongstar.kr/">⭐ 아롱별 교실</a>
      <a class="app-name" href="index.html">${APP_NAME}<small>개념기반 탐구학습 도우미</small></a>
      <nav class="mainnav" aria-label="주 메뉴">${NAV.map(([href, label, key]) => `<a href="${href}"${key === page ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
    </div>`;
    const skip = document.createElement('a');
    skip.className = 'skip'; skip.href = '#main'; skip.textContent = '본문으로 건너뛰기';
    document.body.prepend(skip);
  }
  function renderFooter() {
    const f = document.querySelector('footer.site');
    if (!f) return;
    f.innerHTML = `<p>🔒 입력한 내용은 <b>이 기기의 브라우저에만</b> 저장돼요. 서버로 보내지 않아요. 학생 이름·사진·평가 기록은 넣지 마세요.</p>
      <p><a href="sources.html">출처와 저작권</a> · <a href="guide.html">도움말</a> · <a href="https://arongstar.kr/">아롱별 교실</a></p>`;
  }
  document.addEventListener('DOMContentLoaded', () => { renderTopbar(); renderFooter(); });

  window.CI = { $, $$, esc, uid, qs, clean, debounce, josa, settings, saveSettings, T, blankUnit, normalizeUnit, loadUnits, saveUnits, getUnit, putUnit, deleteUnit, currentUnit, download, exportUnits, importUnitsFromText, curriculum, standardsIndex, subjectEntries, integAlternate, findStandard, toast, copyText, APP_NAME };
})();
