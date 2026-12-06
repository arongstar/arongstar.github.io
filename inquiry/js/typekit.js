/* 직접 입력 공용 도구: 종이 위 칸에 바로 쓰기 + 글 정렬(왼쪽·가운데·오른쪽)
   - 입력값은 각 페이지가 가진 객체(get())에 { 칸 이름: 글 } 으로, 정렬은 { '칸 이름@a': 'left'|'center'|'right' } 로 저장해요.
   - 저장 자체(localStorage)는 페이지가 save() 로 해요. 학생 정보는 다루지 않아요. */
(function () {
  const AL = ['left', 'center', 'right'];
  const AL_NAME = { left: '왼쪽 정렬', center: '가운데 정렬', right: '오른쪽 정렬' };
  const ICON = {
    left: '<path d="M3 5h18M3 10h12M3 15h18M3 20h12"/>',
    center: '<path d="M3 5h18M6 10h12M3 15h18M6 20h12"/>',
    right: '<path d="M3 5h18M9 10h12M3 15h18M9 20h12"/>',
  };
  const svg = (a) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">${ICON[a]}</svg>`;
  const esc = (s) => window.CI.esc(s);

  /* 입력 칸 만들기: 저장된 정렬이 있으면 그대로 그려요 */
  function field(data, key, ph, min = 10, cls = '', label = '') {
    const a = data && data[key + '@a'];
    const st = AL.includes(a) ? ` style="text-align:${a}"` : '';
    const z = data && +data[key + '@z']; // 글자 크기 단계 (-4 ~ +4, 0이면 기본)
    const zs = z ? ` data-z="${Math.max(-4, Math.min(4, z))}"` : '';
    const txt = esc((data && data[key]) || '').replace(/\n/g, '<br>');
    return `<div class="edit fit ${cls}" contenteditable="true" data-k="${esc(key)}" data-ph="${esc(ph)}" data-min="${min}"${st}${zs} spellcheck="false" role="textbox" aria-multiline="true" aria-label="${esc(label || ph)}">${txt}</div>`;
  }
  /* 직접 입력한 글은 단원마다 따로 저장해요 (common.js CI.typed).
     직접 입력 때는 「단원 없이 쓰기」(CI.typed.FREE)도 고를 수 있어요. */
  function pickUnit(units, id, typeMode) {
    const FREE = window.CI.typed.FREE;
    if (units.some((u) => u.id === id)) return id;
    if (typeMode && (id === FREE || !units.length)) return FREE;
    return units[0] ? units[0].id : typeMode ? FREE : '';
  }
  function unitSelect(units, cur, typeMode) {
    const FREE = window.CI.typed.FREE;
    const opts = units.map((u) => `<option value="${esc(u.id)}" ${u.id === cur ? 'selected' : ''}>${esc(u.title || '(제목 없음)')}</option>`).join('')
      + (typeMode ? `<option value="${FREE}" ${cur === FREE ? 'selected' : ''}>단원 없이 쓰기</option>` : '');
    const lab = typeMode ? '어느 단원 것인가요? <span class="tiny muted">(단원마다 따로 저장돼요)</span>' : '단원';
    return `<label for="unit-sel" class="small" style="margin-top:8px">${lab}</label><select id="unit-sel">${opts}</select>`;
  }

  /* 정렬(@a)·글자 크기(@z) 값은 입력 내용이 아니에요 (비었는지 셀 때 빼요) */
  const hasText = (data) => Object.keys(data || {}).some((k) => !k.includes('@') && String(data[k] || '').trim());

  let plainOK = false;
  try { const t = document.createElement('div'); t.contentEditable = 'plaintext-only'; plainOK = t.contentEditable === 'plaintext-only'; } catch { plainOK = false; }
  const textOf = (el) => el.innerText.replace(/ /g, ' ').replace(/\n+$/, '');
  const alignOf = (el) => {
    const a = getComputedStyle(el).textAlign;
    if (a === 'center' || a === '-webkit-center') return 'center';
    if (a === 'right' || a === 'end' || a === '-webkit-right') return 'right';
    return 'left';
  };

  /* root(종이 묶음)에 입력·붙여넣기·정렬 막대를 연결해요
     o = { get: () => 입력값 객체, save: () => 저장, boxSel: '바깥 상자 선택자', fit: (el) => 글자 맞춤, onInput: (el, 글) => 추가 처리, toast } */
  function wire(root, o) {
    const bar = document.createElement('div');
    bar.className = 'align-bar no-print';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', '글 정렬');
    bar.hidden = true;
    bar.innerHTML = AL.map((a) => `<button type="button" data-al="${a}" title="${AL_NAME[a]}" aria-label="${AL_NAME[a]}" aria-pressed="false">${svg(a)}</button>`).join('')
      + '<span class="sep" aria-hidden="true"></span><button type="button" data-all="1" class="all" title="지금 정렬을 이 게시물·활동지의 모든 칸에 똑같이 적용해요">모든 칸에</button>'
      + '<span class="sep" aria-hidden="true"></span><button type="button" data-zs="-1" class="zs" title="글자 작게" aria-label="글자 작게">가<small>−</small></button><button type="button" data-zs="1" class="zs" title="글자 크게 (칸에 들어가는 만큼만 커져요)" aria-label="글자 크게">가<small>+</small></button>';
    document.body.appendChild(bar);
    let cur = null; // 지금 막대가 붙어 있는 칸
    let last = null; // 마지막으로 쓰던 칸 (터치로 단추를 누르는 사이 칸에서 커서가 빠져도 기억해요)
    let saved = null; // 그 칸의 커서 위치
    let pressing = false; // 막대 단추를 누르는 중 (이때는 막대를 숨기지 않아요)
    let pressT = 0;

    const place = () => {
      if (!cur || bar.hidden) return;
      if (!document.body.contains(cur)) { hide(); return; }
      const r = cur.getBoundingClientRect();
      const bh = bar.offsetHeight || 40, bw = bar.offsetWidth || 220;
      let top = r.top - bh - 8;
      if (top < 8) top = r.bottom + 8;
      top = Math.min(Math.max(8, top), innerHeight - bh - 8);
      const left = Math.min(Math.max(8, r.left), innerWidth - bw - 8);
      bar.style.top = top + 'px';
      bar.style.left = left + 'px';
    };
    const sync = () => {
      if (!cur) return;
      const a = alignOf(cur);
      bar.querySelectorAll('[data-al]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.al === a)));
    };
    const show = (el) => { if (el !== last) saved = null; cur = last = el; bar.hidden = false; sync(); place(); };
    const hide = () => { bar.hidden = true; cur = null; };
    const setAlign = (el, a) => { el.style.textAlign = a; o.get()[el.dataset.k + '@a'] = a; };
    /* 단추를 누른 뒤 칸으로 커서를 되돌려요 (전자칠판·태블릿 화면 키보드가 닫혔다 열리지 않게, 쓰던 자리 그대로) */
    const refocus = (el) => {
      if (!document.body.contains(el)) return;
      if (document.activeElement !== el) el.focus({ preventScroll: true });
      if (saved && el.contains(saved.startContainer)) { const s = getSelection(); s.removeAllRanges(); s.addRange(saved); }
      show(el);
    };
    document.addEventListener('selectionchange', () => {
      const s = getSelection();
      if (cur && s.rangeCount && cur.contains(s.anchorNode)) saved = s.getRangeAt(0).cloneRange();
    });

    /* 누르는 동안 입력 칸에서 커서가 빠지지 않게: 마우스(mousedown)·손가락·펜(pointerdown) 모두 막아요 */
    const press = (e) => { e.preventDefault(); pressing = true; clearTimeout(pressT); pressT = setTimeout(() => {
      pressing = false;
      const a = document.activeElement; // 누르다 말았는데 커서가 칸 밖에 있으면 막대를 숨겨요
      if (!bar.hidden && !bar.contains(a) && !(a && a.closest && a.closest('.edit'))) hide();
    }, 800); };
    bar.addEventListener('pointerdown', press);
    bar.addEventListener('mousedown', press);
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      const el = cur || last;
      if (!b || !el || !document.body.contains(el)) return;
      if (b.dataset.al) setAlign(el, b.dataset.al);
      else if (b.dataset.zs) {
        const z = Math.max(-4, Math.min(4, (+el.dataset.z || 0) + +b.dataset.zs));
        const k = el.dataset.k + '@z';
        if (z) { el.dataset.z = z; o.get()[k] = z; } else { delete el.dataset.z; delete o.get()[k]; }
        if (o.fit) o.fit(el);
        if (o.toast && (z === 4 || z === -4)) o.toast(z > 0 ? '가장 크게 맞췄어요.' : '가장 작게 맞췄어요.');
      } else if (b.dataset.all) {
        const a = alignOf(el);
        root.querySelectorAll('.edit').forEach((x) => setAlign(x, a));
        if (o.toast) o.toast(`모든 칸을 ${AL_NAME[a]}로 맞췄어요.`);
      }
      o.save();
      refocus(el);
      pressing = false;
    });
    const leaving = (to) => !pressing && !(to && (bar.contains(to) || (to.closest && to.closest('.edit'))));
    bar.addEventListener('focusout', (e) => { if (leaving(e.relatedTarget)) hide(); });

    root.addEventListener('focusin', (e) => {
      const el = e.target.closest && e.target.closest('.edit');
      if (!el) return;
      if (plainOK && el.contentEditable !== 'plaintext-only') el.contentEditable = 'plaintext-only';
      show(el);
    });
    root.addEventListener('focusout', (e) => { if (leaving(e.relatedTarget)) hide(); });
    root.addEventListener('input', (e) => {
      const el = e.target.closest && e.target.closest('.edit');
      if (!el) return;
      const v = textOf(el);
      if (!v.trim() && el.innerHTML !== '') el.innerHTML = '';
      o.get()[el.dataset.k] = v; o.save();
      if (o.fit) o.fit(el);
      if (o.onInput) o.onInput(el, v);
      place();
    });
    root.addEventListener('paste', (e) => {
      const el = e.target.closest && e.target.closest('.edit');
      if (!el) return;
      e.preventDefault();
      const t = (e.clipboardData || window.clipboardData).getData('text/plain');
      document.execCommand('insertText', false, t);
    });
    /* 칸 둘레(바깥 상자)를 눌러도 글 칸으로 들어가요 */
    root.addEventListener('click', (e) => {
      if (e.target.closest('.edit, button, a, input, select')) return;
      const box = o.boxSel && e.target.closest(o.boxSel);
      const ed = box && box.querySelector('.edit');
      if (!ed) return;
      ed.focus();
      const r = document.createRange(); r.selectNodeContents(ed); r.collapse(false);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
    });
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    if (window.visualViewport) { visualViewport.addEventListener('resize', place); visualViewport.addEventListener('scroll', place); } // 화면 키보드가 열리고 닫힐 때
    window.addEventListener('beforeprint', hide);
    return { hide };
  }

  window.CI_TYPE = { field, wire, hasText, pickUnit, unitSelect };
})();
