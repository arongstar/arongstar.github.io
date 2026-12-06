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
  window.CI_SHEET = { setPage, fitAll, layout, applyRenderMode, foot };
})();
