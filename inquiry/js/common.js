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
  /* 우리 학년 반 목록 (도움말·진도표·칠판·인쇄실 요청서가 함께 써요). 반 이름만, 사람 이름은 넣지 않아요 */
  function gradeClasses() {
    const c = settings().classes;
    return Array.isArray(c) ? c.map((x) => String(x || '').replace(/[#<>]/g, '').trim().slice(0, 12)).filter(Boolean).slice(0, 20) : [];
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
    if (!out.originId) out.originId = out.id; // 단원 번호: 주고받아도 그대로라서 「같은 단원의 새 판」을 알아봐요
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
  /* 지운 단원은 이 기기의 「최근에 지운 단원」에 10개까지 남겨 두었다가 되살릴 수 있어요 */
  const KEY_TRASH = 'ci.trash.v1', TRASH_MAX = 10;
  function loadTrash() {
    try { const a = JSON.parse(localStorage.getItem(KEY_TRASH) || '[]'); return Array.isArray(a) ? a.filter((t) => t && t.unit) : []; }
    catch { return []; }
  }
  function saveTrash(list) { try { localStorage.setItem(KEY_TRASH, JSON.stringify(list.slice(0, TRASH_MAX))); } catch { /* 공간이 모자라면 휴지통은 건너뛰어요 */ } }
  function deleteUnit(id) {
    const u = getUnit(id);
    if (u) saveTrash([{ unit: u, typed: typed.ofSlot(id), deletedAt: Date.now() }, ...loadTrash().filter((t) => t.unit.id !== id)]);
    saveUnits(loadUnits().filter((x) => x.id !== id));
    typed.dropSlot(id); // 이 단원으로 직접 입력한 게시물·활동지 글도 함께 (휴지통에 같이 남아요)
    if (settings().currentId === id) saveSettings({ currentId: null });
  }
  function restoreUnit(id) {
    const trash = loadTrash();
    const t = trash.find((x) => x.unit.id === id);
    if (!t) return null;
    const u = normalizeUnit(t.unit);
    const list = loadUnits();
    if (list.some((x) => x.id === u.id)) { u.id = uid('u'); if (t.why === 'replaced') u.title = (u.title || '제목 없는 단원') + ' (이전 판)'; }
    u.updatedAt = Date.now();
    list.unshift(u); saveUnits(list);
    if (t.typed) typed.putSlot(u.id, t.typed);
    saveTrash(trash.filter((x) => x !== t));
    return u;
  }
  function emptyTrash() { try { localStorage.removeItem(KEY_TRASH); } catch {} }
  /* 사본: 같은 내용으로 새 단원 하나 더 (직접 입력한 글도 함께) */
  function duplicateUnit(id) {
    const src = getUnit(id);
    if (!src) return null;
    const u = normalizeUnit(JSON.parse(JSON.stringify(src)));
    u.id = uid('u'); u.originId = u.id; u.createdAt = u.updatedAt = Date.now(); u.example = false;
    u.title = (src.title || '제목 없는 단원') + ' (사본)';
    const list = loadUnits();
    const at = list.findIndex((x) => x.id === id);
    list.splice(at < 0 ? 0 : at, 0, u); saveUnits(list);
    const t = typed.ofSlot(id);
    if (t) typed.putSlot(u.id, t);
    return u;
  }

  /* ── 직접 입력한 글 (교실 꾸미기 = 'print', 활동지 = 'sheets') ──
     단원마다 따로 저장해요: { slots: { 단원 id 또는 '_free'(단원 없이): { 종류: { 칸: 글, '칸@a': 정렬 } } }, _counts }
     예전(v1)에는 종류마다 하나뿐이었어요. 처음 열 때 지금 단원(없으면 첫 단원, 그것도 없으면 '단원 없이')으로 옮겨요. */
  const TYPED_KEYS = { print: ['ci.print.typed.v2', 'ci.print.typed.v1'], sheets: ['ci.sheets.typed.v2', 'ci.sheets.typed.v1'] };
  const FREE = '_free';
  const AREAS = Object.keys(TYPED_KEYS);
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const filled = (d) => isObj(d) && Object.keys(d).length > 0;
  function typedRead(area) {
    const [k2, k1] = TYPED_KEYS[area];
    let st = null;
    try { st = JSON.parse(localStorage.getItem(k2) || 'null'); } catch { st = null; }
    if (isObj(st) && isObj(st.slots)) return st;
    st = { slots: {} };
    let old = null;
    try { old = JSON.parse(localStorage.getItem(k1) || 'null'); } catch { old = null; }
    if (isObj(old)) {
      const cur = settings().currentId;
      const units = loadUnits();
      const slot = cur && units.some((u) => u.id === cur) ? cur : units[0] ? units[0].id : FREE;
      const kinds = {};
      Object.keys(old).forEach((k) => { if (k === '_counts') st._counts = old[k]; else if (filled(old[k])) kinds[k] = old[k]; });
      if (filled(kinds)) st.slots[slot] = kinds;
      try { localStorage.setItem(k2, JSON.stringify(st)); localStorage.removeItem(k1); } catch {}
    }
    return st;
  }
  function typedWrite(area, st) {
    try { localStorage.setItem(TYPED_KEYS[area][0], JSON.stringify(st)); return true; }
    catch { toast('저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.'); return false; }
  }
  const typed = {
    FREE,
    get(area, slot, kind) { const s = typedRead(area).slots[slot || FREE]; return isObj(s) && isObj(s[kind]) ? s[kind] : {}; },
    set(area, slot, kind, data) {
      const st = typedRead(area), k = slot || FREE;
      const s = isObj(st.slots[k]) ? st.slots[k] : {};
      if (filled(data)) s[kind] = data; else delete s[kind];
      if (filled(s)) st.slots[k] = s; else delete st.slots[k];
      return typedWrite(area, st);
    },
    counts(area) { return typedRead(area)._counts || {}; },
    setCounts(area, c) { const st = typedRead(area); st._counts = c; return typedWrite(area, st); },
    /* 내보내기용: { print: { 종류: … }, sheets: { … } } 또는 null */
    ofSlot(slot) { const out = {}; AREAS.forEach((a) => { const s = typedRead(a).slots[slot]; if (filled(s)) out[a] = s; }); return filled(out) ? out : null; },
    /* 가져오기용. keep = 이미 쓴 종류는 그대로 두기. 들여온 종류 수를 돌려줘요 */
    putSlot(slot, data, keep) {
      if (!isObj(data)) return 0;
      let n = 0;
      AREAS.forEach((a) => {
        if (!isObj(data[a])) return;
        const st = typedRead(a);
        const s = isObj(st.slots[slot]) ? st.slots[slot] : {};
        Object.keys(data[a]).forEach((kind) => { if (!filled(data[a][kind]) || (keep && filled(s[kind]))) return; s[kind] = data[a][kind]; n++; });
        if (filled(s)) { st.slots[slot] = s; typedWrite(a, st); }
      });
      return n;
    },
    dropSlot(slot) { AREAS.forEach((a) => { const st = typedRead(a); if (st.slots[slot]) { delete st.slots[slot]; typedWrite(a, st); } }); },
  };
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
  /* withFree = 「단원 없이」 직접 입력한 글도 함께 (모두 내보내기) */
  /* from = 받는 분께 보일 「보낸 곳」(예: 4학년 3반). 사람 이름은 넣지 않아요 */
  function exportUnits(units, name, withFree, from, noTyped) {
    const list = units.map((u) => { const t = noTyped ? null : typed.ofSlot(u.id); const o = Object.assign({}, u); delete o.example; if (t) o.typed = t; return o; });
    const payload = { app: 'concept-inquiry', version: 1, exportedAt: new Date().toISOString(), units: list };
    if (from) payload.from = String(from).slice(0, 30);
    if (withFree) { const f = typed.ofSlot(FREE); if (f) payload.typedFree = f; }
    const safe = (name || 'units').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40);
    download(`개념탐구_${safe}.json`, JSON.stringify(payload, null, 2));
  }
  /* ── 같은 단원의 두 판 견주기: 바뀐 곳 이름 목록 (예: ['핵심 문장 1곳', '루브릭 2칸']) ── */
  const J = (v) => JSON.stringify(v == null ? '' : v);
  const txt = (s) => String(s == null ? '' : s).trim();
  function countChanged(a, b) { // 두 목록에서 서로 없는 것 = 바뀐 곳 수 (바꾼 것 1개는 1곳)
    const A = a.map(J), B = b.map(J);
    const add = B.filter((x) => !A.includes(x)).length, del = A.filter((x) => !B.includes(x)).length;
    return Math.max(add, del);
  }
  function unitDiff(a, b, ta, tb) {
    a = normalizeUnit(JSON.parse(JSON.stringify(a))); b = normalizeUnit(JSON.parse(JSON.stringify(b)));
    const out = [];
    const same = (keys) => keys.every((k) => J(a[k]) === J(b[k]));
    if (!same(['title', 'grade', 'subjects', 'hours', 'period', 'theme', 'themeNote', 'note', 'learner'])) out.push('단원 정보');
    if (J(a.standards.map((s) => [s.code, txt(s.text)])) !== J(b.standards.map((s) => [s.code, txt(s.text)]))) out.push('성취기준');
    if (!same(['coreIdeas', 'know', 'doSkills', 'values'])) out.push('핵심 아이디어·내용 요소');
    if (!same(['keywords'])) out.push(T('keyword'));
    if (!same(['lens', 'lensQuestion'])) out.push(T('lensShort'));
    if (txt(a.unitQuestion) !== txt(b.unitQuestion)) out.push(T('unitQ'));
    const g = countChanged(a.gens.map((x) => txt(x.text)).filter(Boolean), b.gens.map((x) => txt(x.text)).filter(Boolean));
    if (g) out.push(`${T('gen')} ${g}곳`);
    const q = countChanged(a.questions.map((x) => [x.type, txt(x.text)]).filter((x) => x[1]), b.questions.map((x) => [x.type, txt(x.text)]).filter((x) => x[1]));
    if (q) out.push(`탐구 질문 ${q}개`);
    if (J(a.kud) !== J(b.kud)) out.push('KUD');
    const ga = a.grasps, gb = b.grasps;
    if (['goal', 'role', 'audience', 'situation', 'product', 'standards'].some((k) => txt(ga[k]) !== txt(gb[k]))) out.push('GRASPS');
    const cells = (gg) => { const m = {}; (gg.rubric || []).forEach((r, i) => { m[i + ':n'] = txt(r.name); (r.cells || []).forEach((c, j) => { m[i + ':' + j] = txt(c); }); }); return m; };
    const ca = cells(ga), cb = cells(gb);
    const rc = new Set([...Object.keys(ca), ...Object.keys(cb)].filter((k) => (ca[k] || '') !== (cb[k] || ''))).size + (J(ga.levels) !== J(gb.levels) ? 1 : 0);
    if (rc) out.push(`루브릭 ${rc}칸`);
    if (J(a.lessons) !== J(b.lessons)) out.push('차시 흐름');
    if (tb && J(ta || null) !== J(tb)) out.push('직접 입력한 게시물·활동지 글');
    return out;
  }
  /* 가져오기 계획: 파일(또는 링크) 속 단원마다 「내 단원 가운데 같은 단원 번호」를 찾아 둬요 */
  function planImport(text) {
    const data = typeof text === 'string' ? JSON.parse(text) : text;
    const arr = Array.isArray(data) ? data : data && Array.isArray(data.units) ? data.units : data && data.title !== undefined ? [data] : null;
    if (!arr) throw new Error('단원 파일 모양이 아니에요.');
    const list = loadUnits();
    const items = arr.filter(isObj).map((raw) => {
      const t = isObj(raw.typed) ? raw.typed : null;
      const unit = normalizeUnit(JSON.parse(JSON.stringify(raw)));
      delete unit.typed; delete unit.example; // 직접 입력한 글은 단원과 따로 저장해요
      const match = list.find((x) => x.originId === unit.originId) || null;
      const diff = match ? unitDiff(match, unit, typed.ofSlot(match.id), t) : [];
      return { unit, typed: t, match, diff, same: !!match && !diff.length, newer: match ? ((+unit.updatedAt || 0) > (+match.updatedAt || 0) ? 'in' : (+unit.updatedAt || 0) < (+match.updatedAt || 0) ? 'mine' : '') : '' };
    });
    return { from: !Array.isArray(data) && data && data.from ? String(data.from).slice(0, 30) : '', exportedAt: (data && data.exportedAt) || '', items, free: !Array.isArray(data) && data && isObj(data.typedFree) ? data.typedFree : null };
  }
  /* choices[i] = 'new'(그냥 더하기) | 'replace'(새 판으로 바꾸기) | 'copy'(사본으로 받기) | 'skip'(건너뛰기) */
  function applyImport(plan, choices) {
    const list = loadUnits();
    const r = { units: 0, added: 0, replaced: 0, copied: 0, skipped: 0, free: 0, firstId: null };
    const fresh = [];
    plan.items.forEach((it, i) => {
      const c = (choices && choices[i]) || (it.match ? 'copy' : 'new');
      if (c === 'skip') { r.skipped++; return; }
      const u = normalizeUnit(JSON.parse(JSON.stringify(it.unit)));
      u.example = false;
      if (c === 'replace' && it.match) {
        const at = list.findIndex((x) => x.id === it.match.id);
        if (at >= 0) {
          const old = list[at];
          saveTrash([{ unit: old, typed: typed.ofSlot(old.id), deletedAt: Date.now(), why: 'replaced' }, ...loadTrash().filter((t) => t.unit.id !== old.id)]);
          u.id = old.id; u.originId = old.originId; u.updatedAt = Date.now();
          list[at] = u;
          if (it.typed) { typed.dropSlot(u.id); typed.putSlot(u.id, it.typed); }
          r.replaced++; r.units++; if (!r.firstId) r.firstId = u.id;
          return;
        }
      }
      if (c === 'copy') { u.id = uid('u'); u.originId = u.id; u.title = (u.title || '제목 없는 단원') + ' (받은 판)'; r.copied++; }
      else { if (list.some((x) => x.id === u.id) || fresh.some((x) => x.id === u.id)) u.id = uid('u'); r.added++; }
      fresh.push(u); r.units++; if (!r.firstId) r.firstId = u.id;
      if (it.typed) typed.putSlot(u.id, it.typed);
    });
    saveUnits([...fresh, ...list]); // 파일 속 차례 그대로 맨 위에
    if (plan.free) r.free = typed.putSlot(FREE, plan.free, true);
    return r;
  }
  function importUnitsFromText(text) {
    const plan = planImport(text);
    return applyImport(plan, plan.items.map(() => 'new'));
  }

  /* ── 링크로 나누기: 단원을 주소(# 뒤)에 담아요. 서버로 가지 않아요(# 뒤는 서버에 전달되지 않음) ── */
  const b64u = {
    enc(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
    dec(str) { const s = atob(String(str).replace(/-/g, '+').replace(/_/g, '/')); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; },
  };
  async function pipeBytes(bytes, stream) {
    const out = new Blob([bytes]).stream().pipeThrough(stream);
    return new Uint8Array(await new Response(out).arrayBuffer());
  }
  const canZip = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
  /* 'z' + 압축 또는 'p' + 그냥 글자 */
  async function encodeShare(unit, withTyped) {
    const u = Object.assign({}, unit); delete u.typed; delete u.example;
    const payload = { app: 'concept-inquiry', v: 1, unit: u };
    if (withTyped) { const t = typed.ofSlot(unit.id); if (t) payload.typed = t; }
    const raw = new TextEncoder().encode(JSON.stringify(payload));
    if (canZip()) { try { return 'z' + b64u.enc(await pipeBytes(raw, new CompressionStream('deflate-raw'))); } catch { /* 아래로 */ } }
    return 'p' + b64u.enc(raw);
  }
  async function decodeShare(code) {
    const c = String(code || '').trim();
    const kind = c[0], body = c.slice(1);
    let bytes = b64u.dec(body);
    if (kind === 'z') {
      if (!canZip()) throw new Error('이 브라우저는 압축된 링크를 열 수 없어요. 크롬·엣지·웨일 최신판으로 열어 주세요.');
      bytes = await pipeBytes(bytes, new DecompressionStream('deflate-raw'));
    } else if (kind !== 'p') throw new Error('링크 모양이 아니에요.');
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!isObj(data) || data.app !== 'concept-inquiry' || !isObj(data.unit)) throw new Error('개념 탐구 단원 링크가 아니에요.');
    return data;
  }
  async function shareLink(unit, withTyped) {
    const url = new URL('index.html', location.href);
    url.search = ''; url.hash = 'share=' + (await encodeShare(unit, withTyped));
    return url.href;
  }
  /* 받은 링크 → 내 단원으로 (같은 id 가 있으면 새 id) */
  function importShared(data) {
    const u = Object.assign({}, data.unit);
    if (isObj(data.typed)) u.typed = data.typed;
    return importUnitsFromText(JSON.stringify({ units: [u] }));
  }
  /* 「🔗 링크로 나누기」 대화상자 (처음 화면·단원 설계 도우미 공용) */
  function openShareDialog(unit) {
    let dlg = document.getElementById('share-dlg');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'share-dlg'; dlg.setAttribute('aria-labelledby', 'share-title');
      dlg.innerHTML = `
        <div class="dlg-head"><h2 id="share-title">🔗 링크로 나누기</h2><span class="spacer"></span><button class="btn ghost sm" type="button" data-close>닫기</button></div>
        <div class="dlg-body">
          <p class="small" id="share-what"></p>
          <label class="small" style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" id="share-typed"> 게시물·활동지에 직접 입력한 글도 함께 담기</label>
          <label for="share-url" style="margin-top:10px">나눌 링크</label>
          <textarea id="share-url" rows="4" readonly style="font-size:.8rem;word-break:break-all"></textarea>
          <p class="tiny muted" id="share-len" style="margin-top:4px"></p>
          <div class="note small" style="margin-top:10px">🔒 링크를 받은 사람은 누구나 이 단원 내용을 볼 수 있어요. 학생 이름·번호·평가 기록이 들어 있지 않은지 확인해 주세요. 내용은 링크 안에만 담기고 어떤 서버에도 저장되지 않아요.</div>
        </div>
        <div class="dlg-foot"><button class="btn star" type="button" id="share-copy">📋 링크 복사하기</button></div>`;
      document.body.appendChild(dlg);
      dlg.querySelector('[data-close]').addEventListener('click', () => dlg.close());
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    }
    const box = dlg.querySelector('#share-typed'), out = dlg.querySelector('#share-url'), len = dlg.querySelector('#share-len');
    const hasTyped = !!typed.ofSlot(unit.id);
    box.checked = false; box.disabled = !hasTyped;
    box.parentElement.title = hasTyped ? '' : '이 단원에 직접 입력한 글이 아직 없어요.';
    dlg.querySelector('#share-what').innerHTML = `「${esc(unit.title || '제목 없는 단원')}」 단원 설계를 링크 하나에 담아요. 받은 선생님이 링크를 열면 <b>「내 단원으로 가져오기」</b> 를 눌러 자기 컴퓨터에 저장할 수 있어요.`;
    const make = async () => {
      out.value = '링크 만드는 중…';
      const href = await shareLink(unit, box.checked);
      out.value = href;
      len.textContent = `링크 길이 ${href.length.toLocaleString()}자` + (href.length > 6000 ? ' — 길어서 메신저에 따라 잘릴 수 있어요. 잘리면 「파일로 내보내기」를 써 주세요.' : '');
      return href;
    };
    box.onchange = make;
    dlg.querySelector('#share-copy').onclick = async () => { const href = out.value.startsWith('http') ? out.value : await make(); toast((await copyText(href)) ? '링크를 복사했어요. 메신저나 메일에 붙여 넣으세요.' : '복사가 안 됐어요. 링크 칸을 눌러 직접 복사해 주세요.'); };
    out.onfocus = () => out.select();
    make();
    dlg.showModal();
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
  /* text 를 주면, 같은 코드가 두 판(현행·2026 개정)에 있을 때 문장이 같은 쪽을 먼저 골라요 (1~2학년 통합교과) */
  function findStandard(code, text) {
    const norm = (c) => String(c || '').replace(/[\s\[\]]/g, '');
    const v = settings().integ || 'current';
    if (text) {
      const t = String(text).replace(/\s/g, '');
      const same = ['current', 'rev2026'].map((x) => standardsIndex(x).find((s) => norm(s.code) === norm(code) && s.text.replace(/\s/g, '') === t)).find(Boolean);
      if (same) return same;
    }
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
  /* 인터넷이 끊겨도 한 번 연 화면은 열리게 (sw.js — 인터넷이 되면 늘 새것부터) */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    const swURL = new URL('../sw.js', (document.currentScript && document.currentScript.src) || location.href).href; // js/common.js 옆 폴더의 위 = 사이트 뿌리
    window.addEventListener('load', () => { navigator.serviceWorker.register(swURL).catch(() => {}); });
  }

  window.CI = { $, $$, esc, uid, qs, clean, debounce, josa, settings, saveSettings, T, blankUnit, normalizeUnit, loadUnits, saveUnits, getUnit, putUnit, deleteUnit, restoreUnit, loadTrash, emptyTrash, duplicateUnit, currentUnit, typed, download, exportUnits, importUnitsFromText, unitDiff, planImport, applyImport, gradeClasses, encodeShare, decodeShare, shareLink, importShared, openShareDialog, curriculum, standardsIndex, subjectEntries, integAlternate, findStandard, toast, copyText, APP_NAME };
})();
