/* 인쇄물 공통 도구: 종이 크기, 글자 맞춤, 미리보기 배율, @page 설정 */
(function () {
  const { $, $$ } = window.CI;

  function setPage(size) {
    let st = document.getElementById('page-style');
    if (!st) { st = document.createElement('style'); st.id = 'page-style'; document.head.appendChild(st); }
    st.textContent = `@page { margin: 0; } @page pp { size: ${size} portrait; margin: 0; } @page ll { size: ${size} landscape; margin: 0; }`;
  }

  /* 상자를 넘치지 않을 때까지 글자를 줄여요 */
  function fitAll(root) {
    $$('.fit', root).forEach((el) => {
      el.style.fontSize = '';
      let size = parseFloat(getComputedStyle(el).fontSize);
      const z = +el.dataset.z || 0; // 직접 입력 칸의 글자 크기 단계 (한 단계에 15%씩)
      if (z) { size *= Math.pow(1.15, z); el.style.fontSize = size + 'px'; }
      const min = parseFloat(el.dataset.min || 9);
      let guard = 0;
      while ((el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) && size > min && guard < 60) {
        size *= 0.93; el.style.fontSize = size + 'px'; guard++;
      }
    });
  }

  function layout(sheetsEl, area) {
    sheetsEl.style.zoom = 1;
    fitAll(sheetsEl);
    if (document.body.classList.contains('render') || !area) return;
    const first = sheetsEl.querySelector('.sheet');
    if (!first) return;
    const widest = Math.max(...$$('.sheet', sheetsEl).map((s) => s.offsetWidth));
    const avail = area.clientWidth - 30;
    const z = Math.min(1, avail / widest);
    sheetsEl.style.zoom = z;
  }

  /* render=1 이면 종이만 보여 줘요 (파일로 굽기용), only=N 이면 N번째 장만 */
  function applyRenderMode(sheetsEl) {
    const p = new URLSearchParams(location.search);
    if (p.get('render') === '1') document.body.classList.add('render');
    const only = parseInt(p.get('only'), 10);
    if (only) $$('.sheet', sheetsEl).forEach((s, i) => { if (i !== only - 1) s.remove(); });
  }

  const foot = (txt) => `<div class="credit-line">${txt}</div>`;

  /* ── 🏷️ 반 이름 넣기 (넣지 않기 / 한 반만 / 우리 학년 모든 반) ──
     반 목록은 「반별 진도표」에서 정한 우리 학년 반(CI.gradeClasses). 반 이름만 쓰고 사람 이름은 넣지 않아요. */
  const P = new URLSearchParams(location.search);
  const classState = () => ({ mode: ['one', 'all'].includes(P.get('clsmode')) ? P.get('clsmode') : '', one: P.get('cls') || '' });
  const classLabel = (name, unit) => (unit && unit.grade && !/학년|-/.test(name) ? unit.grade + ' ' : '') + name;
  function classHTML(st) {
    const list = window.CI.gradeClasses();
    if (st.one && !list.includes(st.one)) st.one = list[0] || '';
    const dis = list.length ? '' : 'disabled';
    return `<h2 style="font-size:1.05rem;margin-top:16px">🏷️ 반 이름 넣기</h2>
      <div class="radio-list" role="radiogroup" aria-label="반 이름 넣기">
        <label><input type="radio" name="clsmode" value="" ${st.mode ? '' : 'checked'}> <span>넣지 않기</span></label>
        <label><input type="radio" name="clsmode" value="one" ${st.mode === 'one' ? 'checked' : ''} ${dis}> <span>한 반만 <select id="cls-one" aria-label="넣을 반" style="width:auto;min-height:32px;padding:2px 8px" ${dis}>${list.map((n) => `<option${n === st.one ? ' selected' : ''}>${window.CI.esc(n)}</option>`).join('')}</select></span></label>
        <label><input type="radio" name="clsmode" value="all" ${st.mode === 'all' ? 'checked' : ''} ${dis}> <span>우리 학년 모든 반 한꺼번에${list.length ? ` <span class="tiny muted">(${list.length}개 반)</span>` : ''}</span></label>
      </div>
      <p class="tiny muted" style="margin-top:4px">${list.length ? '종이마다 「4학년 3반」처럼 반 이름이 들어가요. 활동지는 이름 줄의 학년·반 칸이 채워져요.' : '반 목록은 <a href="progress.html">🏫 반별 진도표</a>의 「우리 학년 반 정하기」에서 정해요.'}</p>`;
  }
  function classWire(root, st, onChange) {
    root.querySelectorAll('input[name=clsmode]').forEach((r) => r.addEventListener('change', () => { st.mode = r.value; onChange(); }));
    const one = root.querySelector('#cls-one');
    if (one) one.addEventListener('change', () => { st.one = one.value; st.mode = 'one'; const r = root.querySelector('input[name=clsmode][value=one]'); if (r) r.checked = true; onChange(); });
  }
  /* 종이 한 장에 반 이름표 붙이기. 활동지의 「○학년 ○반」 줄이 있으면 거기를 채워요 */
  const WHO_FULL = '<span></span>학년 <span></span>반 ', WHO_CLS = '<span></span>반 ';
  function tagPage(html, label) {
    const e = window.CI.esc(label);
    if (html.includes(WHO_FULL)) return /학년|-/.test(label) ? html.replace(WHO_FULL, `<b class="who-cls">${e}</b> `) : html.replace(WHO_CLS, `<b class="who-cls">${e}</b> `);
    const spots = html.includes('cut-v') ? ['', 'r', 'b', 'b r'] : html.includes('cut-h') ? ['', 'b'] : [''];
    const tags = spots.map((s) => `<div class="clstag ${s}">${e}</div>`).join('');
    return html.replace(/^(\s*<div class="sheet[^>]*>)/, `$1${tags}`);
  }
  /* build() → 종이 배열. 모드에 따라 그대로 / 한 반 / 반마다 되풀이 */
  function withClasses(build, st, unit) {
    const list = window.CI.gradeClasses();
    if (st.mode === 'one' && st.one) return build().map((h) => tagPage(h, classLabel(st.one, unit)));
    if (st.mode === 'all' && list.length) return list.flatMap((n) => build().map((h) => tagPage(h, classLabel(n, unit))));
    return build();
  }
  function classURL(u, st) {
    if (st.mode) u.searchParams.set('clsmode', st.mode); else u.searchParams.delete('clsmode');
    if (st.mode === 'one' && st.one) u.searchParams.set('cls', st.one); else u.searchParams.delete('cls');
  }
  const classCount = (st) => (st.mode === 'all' ? window.CI.gradeClasses().length : 0);
  window.CI_SHEET = { setPage, fitAll, layout, applyRenderMode, foot, classState, classHTML, classWire, withClasses, classURL, classCount, classLabel };
})();
