/* AI 에이전트 공방 — 공통 도구 (전역 AW)
 * 모든 기록은 이 기기의 브라우저(localStorage)에만 저장된다. 서버로 보내지 않는다.
 * 파일로 열어도(file://) 동작하도록 모듈이 아닌 일반 스크립트로 쓴다.
 */
(function () {
  'use strict';
  const PREFIX = 'aw.';
  const SESSIONS = {
    1: { name: '에이전트 해부실', color: 'var(--s1)', path: 's1/index.html' },
    2: { name: '데이터 탐정 실험실', color: 'var(--s2)', path: 's2/index.html' },
    3: { name: '꼬마 언어모델 공방 · 판단 설계실', color: 'var(--s3)', path: 's3/index.html' },
    4: { name: '에이전트 조립실', color: 'var(--s4)', path: 's4/index.html' },
    5: { name: '레드팀 경기장 · 모델 카드', color: 'var(--s5)', path: 's5/index.html' },
  };

  // 회차 화면 머리(히어로): 회차 색·그림·오늘의 질문. 주소 끝으로 찾는다.
  const PAGES = {
    's1/index.html': { no: 1, emoji: '🔍', kicker: 'AI 에이전트 해부와 마을 문제 발견', q: '자동문도 스스로 열리는데, AI 에이전트일까?' },
    's2/index.html': { no: 2, emoji: '🕵️', kicker: 'AI의 눈과 귀', title: '데이터 탐정 실험실', q: 'AI는 손을 본 걸까, 밝기를 본 걸까?' },
    's3/index.html': { no: 3, emoji: '🧠', kicker: 'AI의 두뇌', title: '꼬마 언어모델 공방 · 판단 설계실', q: 'AI는 왜 모르는 것도 아는 척할까?' },
    's3/lm.html': { no: 3, emoji: '🎲', kicker: 'AI의 두뇌 · 활동 2', q: '글을 10배 많이 주면 거짓말이 줄어들까, 늘어날까?' },
    's3/judge.html': { no: 3, emoji: '⚖️', kicker: 'AI의 두뇌 · 활동 3', q: '우리 에이전트는 언제 사람에게 넘겨야 할까?' },
    's4/index.html': { no: 4, emoji: '🦾', kicker: 'AI의 몸', title: '에이전트 조립실', q: '확신도가 51%일 때 우리 에이전트는 무엇을 해야 할까?' },
    's5/index.html': { no: 5, emoji: '🛡️', kicker: '믿을 수 있는 AI', title: '레드팀 경기장 · 모델 카드', q: '우리 에이전트를 믿어도 될까?' },
    's5/redteam.html': { no: 5, emoji: '🛡️', kicker: '믿을 수 있는 AI · 활동 1~2', q: '우리 에이전트가 속았을 때, 그게 왜 좋은 일일까?' },
    's5/card.html': { no: 5, emoji: '🪪', kicker: '믿을 수 있는 AI · 활동 3', q: '못하는 것을 적으면 사람들이 안 쓰지 않을까?' },
  };
  function pageKey() {
    const m = location.pathname.match(/(s\d\/[\w-]+\.html)$/) || location.pathname.match(/(s\d)\/?$/);
    if (!m) return '';
    return m[1].includes('.html') ? m[1] : m[1] + '/index.html';
  }

  function load(key, fallback) {
    try {
      const v = localStorage.getItem(PREFIX + key);
      return v == null ? fallback : JSON.parse(v);
    } catch (e) {
      return fallback;
    }
  }
  function save(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (e) {
      toast('저장 공간이 부족해요. 오래된 데이터를 지워 주세요.');
      return false;
    }
  }
  function remove(key) { localStorage.removeItem(PREFIX + key); }
  function keys() {
    const out = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) out.push(k.slice(PREFIX.length));
    }
    return out;
  }

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  let toastTimer;
  function toast(msg) {
    let el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), 2200);
  }

  function team() { return load('team', { name: '', members: '' }); }

  // 상단 띠: 홈 링크, 회차 배지, 제목, 팀 이름
  function header(no, title, rootPrefix) {
    const pre = rootPrefix == null ? '../' : rootPrefix;
    const s = SESSIONS[no];
    const t = team();
    const bar = document.createElement('header');
    bar.className = 'topbar';
    bar.innerHTML =
      // 아롱별 교실(arongstar.kr)로 돌아가는 길
      `<a class="hub-back no-print" href="https://arongstar.kr/" title="아롱별 교실 첫 화면으로 돌아가기"><span aria-hidden="true">⭐</span><span class="hub-back-t"> 아롱별 교실</span></a><span class="crumb no-print" aria-hidden="true">›</span>` +
      `<a class="home" href="${pre}index.html">🛠 AI 에이전트 공방</a>` +
      (s ? `<span class="badge" style="background:${s.color}">${no}회차</span>` : '') +
      `<span class="title">${esc(title || (s && s.name) || '')}</span><span class="spacer"></span>` +
      `<span class="team">${t.name ? '👥 ' + esc(t.name) : '<a href="' + pre + 'index.html#team">팀 이름 정하기</a>'}</span>` +
      (no ? `<a class="btn ghost small no-print" href="${pre}worksheets/${no}.html" target="_blank">📝 학습지</a>` : '');
    document.body.prepend(bar);
    if (s) {
      document.body.dataset.s = no;
      const p = PAGES[pageKey()] || { no, emoji: '🛠', kicker: '' };
      const hero = document.createElement('section');
      hero.className = 's-hero no-print';
      hero.innerHTML =
        '<span class="s-hero-deco" aria-hidden="true"></span>' +
        '<div class="s-hero-text">' +
        '<p class="s-hero-kicker"><b>' + no + '회차</b>' + (p.kicker ? ' ' + esc(p.kicker) : '') + '</p>' +
        '<h1><span class="s-hero-emoji" aria-hidden="true">' + p.emoji + '</span>' + esc(p.title || title || s.name) + '</h1>' +
        (p.q ? '<p class="s-hero-q"><span>오늘의 질문</span>' + esc(p.q) + '</p>' : '') +
        '</div>' +
        '<img class="s-hero-img" src="' + pre + 'assets/img/s' + no + '.jpg" alt="">';
      const main = document.querySelector('main');
      if (main) main.prepend(hero);
    }
  }

  // 탭: 버튼 [data-tab=x] ↔ 패널 [data-panel=x]. 고른 탭은 주소(#x)에도 남는다.
  // 탭 단추를 「미션 카드」 모양으로: ① 같은 번호는 동그라미로, 한 번 열어 본 미션에는 ✓ (이 창을 닫으면 사라짐)
  const CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩';
  function decorateTabs(btns) {
    btns.forEach((b) => {
      if (b.querySelector('.tab-no')) return;
      const txt = b.textContent.trim();
      const i = CIRCLED.indexOf(txt[0]);
      if (i < 0) return;
      b.innerHTML = '<span class="tab-no">' + (i + 1) + '</span><span class="tab-label">' + esc(txt.slice(1).trim()) + '</span>';
    });
  }
  function tabs(root, onChange) {
    const btns = $$('[data-tab]', root);
    decorateTabs(btns);
    const seenKey = 'aw.seen:' + location.pathname;
    let seen = [];
    try { seen = JSON.parse(sessionStorage.getItem(seenKey) || '[]'); } catch (e) { seen = []; }
    function select(id, push) {
      if (!seen.includes(id)) { seen.push(id); try { sessionStorage.setItem(seenKey, JSON.stringify(seen)); } catch (e) { /* 무시 */ } }
      btns.forEach((b) => b.classList.toggle('seen', seen.includes(b.dataset.tab) && b.dataset.tab !== id));
      btns.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === id)));
      $$('[data-panel]').forEach((p) => (p.hidden = p.dataset.panel !== id));
      if (push) history.replaceState(null, '', '#' + id);
      if (onChange) onChange(id);
    }
    btns.forEach((b) => b.addEventListener('click', () => select(b.dataset.tab, true)));
    const fromHash = location.hash.slice(1);
    select(btns.some((b) => b.dataset.tab === fromHash) ? fromHash : btns[0].dataset.tab, false);
    return select;
  }

  function download(filename, text, type) {
    const blob = new Blob([text], { type: type || 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // 포트폴리오: 이 기기의 aw.* 기록을 파일 하나로
  function exportAll() {
    const data = {};
    keys().forEach((k) => (data[k] = load(k)));
    const t = team();
    download(`AI에이전트공방_${t.name || '우리팀'}_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ app: 'ai-agent-workshop', version: 1, data }, null, 1));
  }
  function importAll(file, done) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const j = JSON.parse(r.result);
        if (j.app !== 'ai-agent-workshop' || !j.data) throw new Error('형식이 달라요');
        Object.keys(j.data).forEach((k) => save(k, j.data[k]));
        toast('불러왔어요!');
        if (done) done();
      } catch (e) {
        toast('이 파일은 불러올 수 없어요: ' + e.message);
      }
    };
    r.readAsText(file);
  }
  function clearAll() { keys().forEach(remove); }

  // 소리·음성
  let audioCtx;
  function beep(freq, ms, times) {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const n = times || 1;
      for (let i = 0; i < n; i++) {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.frequency.value = freq || 880;
        g.gain.value = 0.12;
        o.connect(g); g.connect(audioCtx.destination);
        const t0 = audioCtx.currentTime + i * ((ms || 200) / 1000 + 0.08);
        o.start(t0); o.stop(t0 + (ms || 200) / 1000);
      }
    } catch (e) { /* 소리 장치 없음 */ }
  }
  function speak(text) {
    if (!('speechSynthesis' in window)) return false;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ko-KR';
    u.rate = 1;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    return true;
  }

  // 개인정보가 들어간 것 같은 글 찾기(전화번호·이메일·주소·학교 이름 등)
  function piiCheck(text) {
    const found = [];
    if (/01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/.test(text)) found.push('전화번호');
    if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text)) found.push('이메일');
    if (/\d{6}[-\s]?[1-4]\d{6}/.test(text)) found.push('주민등록번호');
    if (/[가-힣]+(초등학교|중학교|고등학교)/.test(text)) found.push('학교 이름');
    if (/[가-힣]+(로|길)\s?\d+/.test(text)) found.push('주소');
    return found;
  }

  function uid() { return Math.random().toString(36).slice(2, 9); }

  window.AW = { SESSIONS, load, save, remove, keys, esc, $, $$, toast, team, header, tabs, download, exportAll, importAll, clearAll, beep, speak, piiCheck, uid };
})();
