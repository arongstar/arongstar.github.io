/*! hub-bar.js — 아롱별 교실(Arongstar class) 공통 띠 (Web Component, 의존성 없음)
 * 사용법: <script src="https://<허브 주소>/hub-bar.js" defer data-current="lessons"></script>
 *   data-current: lessons | games | ai-tamheom | hub (생략하면 현재 주소로 자동 판별)
 *   <hub-bar> 태그를 직접 써 두면 그 자리에, 없으면 <body> 맨 위에 자동으로 들어간다.
 * 쿠키·추적·네트워크 요청 없음. 링크만 보여 준다. */
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.customElements || customElements.get('hub-bar')) return;

  // 허브 주소는 이 스크립트가 실린 주소에서 얻는다 → 도메인을 바꿔도 그대로 동작.
  var script = document.currentScript;
  var HUB_URL = 'https://arongstar.kr/';
  try {
    var base = new URL('./', script.src);
    if (/^https?:$/.test(base.protocol)) HUB_URL = base.href;
  } catch (e) { /* 기본값 사용 */ }
  var SCRIPT_CURRENT = (script && script.getAttribute('data-current')) || '';

  var LINKS = [
    { id: 'tools', label: '교실 도구', emoji: '⏱️', url: HUB_URL + 'tools/' },
    { id: 'lessons', label: '연수 교안', emoji: '📚', url: 'https://arongstar.kr/-/' },
    { id: 'games', label: '수업 게임', emoji: '🎲', url: 'https://arongstar.kr/arongstar-game-site/' },
    // 교사용 띠이므로 교사 화면으로 연결. 다른 주소라 새 창으로 연다. 현재 사이트 판별은 도메인 전체(match)로 한다.
    { id: 'ai-tamheom', label: 'AI 탐험 기지', emoji: '🧭', url: 'https://ai-tamheom-giji.web.app/teacher.html', match: 'https://ai-tamheom-giji.web.app/', ext: true }
  ];

  // 「별빛 스티커」 허브 머리글과 같은 모양: 흰 바탕 + 남색 1.5px 선 + 둥근 알약 링크
  var CSS =
    ':host{all:initial;display:block}' +
    '@media print{:host{display:none}}' +
    'nav{display:flex;align-items:center;gap:8px;box-sizing:border-box;min-height:44px;padding:0 12px;' +
      'background:#fff;color:#1b1f3b;border-bottom:1.5px solid #2b3062;' +
      'font:700 14px/1.2 "Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif}' +
    'a{display:inline-flex;align-items:center;gap:5px;padding:6px 11px;border-radius:999px;' +
      'color:#565c78;text-decoration:none;white-space:nowrap;transition:background-color .12s,color .12s}' +
    'a:hover{background:#f3f2fa;color:#1b1f3b}' +
    'a:focus-visible{outline:3px solid #4152d9;outline-offset:1px}' +
    'a[aria-current]{background:#eaedff;color:#4152d9}' +
    '.home{flex:none;gap:7px;padding-left:4px;color:#1b1f3b;font-weight:800}' +
    '.home:hover{background:transparent}' +
    '.home svg{flex:none;width:22px;height:22px}' +
    '.ext{font-size:11px;opacity:.55}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}' +
    'ul{display:flex;gap:2px;min-width:0;margin:0 0 0 auto;padding:4px 0;list-style:none;' +
      'overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}' +
    'ul::-webkit-scrollbar{display:none}' +
    'li{flex:none}' +
    '@media (max-width:480px){nav{gap:2px;padding:0 6px;font-size:13px}a{padding:5px 7px}' +
      '.name{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}}' +
    '@media (prefers-reduced-motion:reduce){a{transition:none}}';

  var STAR =
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z" ' +
    'fill="#ffc83d" stroke="#2b3062" stroke-width="1.6" stroke-linejoin="round"/></svg>';

  function detectCurrent() {
    var here = location.href;
    for (var i = 0; i < LINKS.length; i++) if (here.indexOf(LINKS[i].match || LINKS[i].url) === 0) return LINKS[i].id;
    return here.indexOf(HUB_URL) === 0 ? 'hub' : '';
  }

  function HubBar() { return Reflect.construct(HTMLElement, [], HubBar); }
  HubBar.prototype = Object.create(HTMLElement.prototype);
  HubBar.prototype.constructor = HubBar;
  Object.setPrototypeOf(HubBar, HTMLElement);
  HubBar.observedAttributes = ['current'];

  HubBar.prototype.connectedCallback = function () {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.render();
  };
  HubBar.prototype.attributeChangedCallback = function () {
    if (this.shadowRoot) this.render();
  };
  HubBar.prototype.render = function () {
    var current = this.getAttribute('current') || SCRIPT_CURRENT || detectCurrent();
    var html = '<style>' + CSS + '</style><nav aria-label="아롱별 교실 사이트 이동">' +
      '<a class="home" href="' + HUB_URL + '"' + (current === 'hub' ? ' aria-current="page"' : '') +
      ' title="아롱별 교실 허브로 가기">' + STAR + '<span class="name">아롱별 교실</span></a><ul>';
    for (var i = 0; i < LINKS.length; i++) {
      var l = LINKS[i];
      // 아롱별 교실 가족 사이트는 같은 창(한 사이트처럼), 다른 주소만 새 창
      var ext = l.ext && l.id !== current;
      html += '<li><a href="' + l.url + '"' + (l.id === current ? ' aria-current="page"' : '') +
        (ext ? ' target="_blank" rel="noopener"' : '') + '>' +
        '<span aria-hidden="true">' + l.emoji + '</span>' + l.label +
        (ext ? '<span class="ext" aria-hidden="true">↗</span><span class="sr">(새 창)</span>' : '') + '</a></li>';
    }
    this.shadowRoot.innerHTML = html + '</ul></nav>';

    // 좁은 화면에서 현재 사이트 링크가 가려져 있으면 띠 안에서만 옆으로 밀어 보여 준다(페이지는 스크롤하지 않음).
    var ul = this.shadowRoot.querySelector('ul');
    var cur = ul.querySelector('[aria-current]');
    if (cur && ul.scrollWidth > ul.clientWidth) {
      ul.scrollLeft += cur.getBoundingClientRect().left - ul.getBoundingClientRect().left - 8;
    }
  };

  customElements.define('hub-bar', HubBar);

  function mount() {
    if (!document.body || document.querySelector('hub-bar')) return;
    document.body.insertBefore(document.createElement('hub-bar'), document.body.firstChild);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
