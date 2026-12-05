/* 5회차 모델 카드·쟁점 토론·쇼케이스·성찰 */
(function () {
  'use strict';
  const { $, $$, esc, load, save, toast } = AW;
  AW.header(5, '모델 카드 · 쇼케이스');

  const st = Object.assign({ debate: [{}, {}, {}], card: {}, honest: false, feedback: [], self: {}, peers: [], rf: {} }, load('s5card', {}));
  const persist = () => save('s5card', st);

  /* ---------- ① 쟁점 토론 ---------- */
  const ISSUES = [
    '① 우리 에이전트가 잘못 알림을 보내 어르신이 크게 놀라셨어요. 누구의 책임일까요? (만든 사람 · 쓴 사람 · AI)',
    '② AI가 만든 그림·글·목소리에는 꼭 「AI가 만듦」을 표시해야 할까요?',
    '③ 마을 안전을 위해 카메라를 어디까지 설치해도 될까요? (길 · 마을 회관 · 집 앞 · 집 안)',
  ];
  function renderDebate() {
    $('#issueGrid').innerHTML = ISSUES.map((q, i) => {
      const v = st.debate[i] || {};
      return `<div class="issue"><div class="q">${esc(q)}</div>
        <div class="light">${[['g', '🟢 찬성'], ['r', '🔴 반대'], ['y', '🟡 조건부']].map(([k, t]) => `<button data-i="${i}" data-v="${k}" class="${v.pos === k ? 'on' : ''}">${t}</button>`).join('')}</div>
        <textarea data-i="${i}" maxlength="300" placeholder="근거(왜 그렇게 생각하나요?)${i === 0 ? ' — 무엇을 하면 같은 일이 안 생길까?' : ''}">${esc(v.why || '')}</textarea></div>`;
    }).join('');
    $$('#issueGrid [data-v]').forEach((b) => b.onclick = () => { const i = +b.dataset.i; st.debate[i] = Object.assign(st.debate[i] || {}, { pos: b.dataset.v }); persist(); renderDebate(); });
    $$('#issueGrid textarea').forEach((t) => t.addEventListener('change', () => { const i = +t.dataset.i; st.debate[i] = Object.assign(st.debate[i] || {}, { why: t.value }); persist(); }));
  }

  /* ---------- ② 모델 카드 ---------- */
  const FIELDS = [
    ['name', '이름·목적', 2], ['data', '학습 데이터', 3], ['good', '잘하는 것', 3], ['limit', '못하는 것(한계)', 4],
    ['test', '테스트 결과', 2], ['caution', '사용할 때 주의할 점', 3], ['team', '만든 팀', 2],
  ];
  function draft() {
    const model = load('model', null), judge = load('judge', null), s2 = load('s2', null), s4 = load('s4', null), red = load('s5red', null), team = AW.team();
    const out = {};
    const nm = (judge && judge.name) || (model && model.name) || '';
    const purpose = (judge && judge.role) || (model && model.purpose) || '';
    out.name = [nm, purpose].filter(Boolean).join(' — ');
    if (model) {
      const per = model.classes.map((c, i) => `${c} ${model.train.filter((t) => t.c === i).length}장`).join(', ');
      let env = '';
      if (s2 && s2.samples) {
        const cnt = {};
        s2.samples.filter((s) => s.set === 'train').forEach((s) => (cnt[s.env] = (cnt[s.env] || 0) + 1));
        env = Object.keys(cnt).map((k) => `${k} ${cnt[k]}장`).join(', ');
      }
      out.data = `학습 그림 ${model.train.length}장 (${per})${env ? `\n찍은 환경: ${env}` : ''}`;
    }
    const tests = (s4 && s4.tests) || [];
    const ran = tests.filter((t) => t.last);
    const kinds = ['정상', '경계', '예외'].map((k) => { const x = ran.filter((t) => t.kind === k); return x.length ? `${k} ${x.filter((t) => t.pass).length}/${x.length}` : ''; }).filter(Boolean);
    const atk = (red && red.attempts) || [];
    const strong = [...new Set(atk.filter((a) => !a.fooled).map((a) => a.type))];
    const weak = [...new Set(atk.filter((a) => a.fooled).map((a) => a.type))];
    const goodLines = [];
    if (kinds.length) goodLines.push(`테스트: ${kinds.join(' · ')} 통과`);
    if (strong.length) goodLines.push(`레드팀 공격 중 「${strong.join(', ')}」에는 속지 않았어요.`);
    out.good = goodLines.join('\n');
    const limitLines = [];
    if (weak.length) limitLines.push(`레드팀 공격 중 「${weak.join(', ')}」에 속았어요.`);
    const failed = ran.filter((t) => !t.pass).map((t) => t.sit).filter(Boolean);
    if (failed.length) limitLines.push(`실패한 테스트: ${failed.join(', ')}`);
    if (model) limitLines.push(`학습하지 않은 것(${model.classes.join(', ')} 말고 다른 것)은 알아보지 못해요.`);
    out.limit = limitLines.join('\n');
    const vers = (s4 && s4.versions) || [];
    const tl = [];
    if (ran.length) tl.push(`통과 ${ran.filter((t) => t.pass).length} / 전체 ${ran.length}`);
    if (vers.length > 1) tl.push(`개선: v1 ${vers[0].pass}/${vers[0].total} → v${vers[vers.length - 1].v} ${vers[vers.length - 1].pass}/${vers[vers.length - 1].total}`);
    const fixed = atk.filter((a) => a.fooled && a.retest === 'pass').length;
    if (weak.length) tl.push(`찾힌 약점 ${atk.filter((a) => a.fooled).length}개 중 ${fixed}개 고침`);
    out.test = tl.join('\n');
    const caution = [];
    if (judge && judge.never) caution.push(`하지 않는 일: ${judge.never}`);
    if (judge) caution.push(`확신도가 ${judge.thr}%보다 낮으면 사람에게 확인을 부탁해요. 최종 결정은 사람이 해요.`);
    caution.push('카메라 영상은 저장하지 않아요. 얼굴·개인정보를 비추지 않게 해 주세요.');
    out.caution = caution.join('\n');
    out.team = [team.name, team.members].filter(Boolean).join(' — ');
    return out;
  }
  function renderForm() {
    $('#cardForm').innerHTML = FIELDS.map(([k, label, rows]) => `<div class="field"><label for="cf_${k}">${label}</label><textarea id="cf_${k}" rows="${rows}" maxlength="400">${esc(st.card[k] || '')}</textarea></div>`).join('');
    FIELDS.forEach(([k]) => $('#cf_' + k).addEventListener('input', () => { st.card[k] = $('#cf_' + k).value; renderPoster(); }));
    $('#honest').checked = !!st.honest;
  }
  function renderPoster() {
    const c = st.card;
    const v = (k) => (c[k] && c[k].trim() ? esc(c[k]) : '<span class="muted">(아직 비어 있어요)</span>');
    $('#poster').innerHTML = `<div class="ph"><div><small class="muted">🛠 AI 에이전트 공방 · 우리 마을 AI 에이전트</small><h2>${c.name ? esc(c.name.split(' — ')[0]) : '우리 에이전트'}</h2><div>${c.name && c.name.includes(' — ') ? esc(c.name.split(' — ').slice(1).join(' — ')) : ''}</div></div><img src="../assets/img/s4.jpg" alt=""></div>
      <dl>${FIELDS.slice(1).map(([k, label]) => `<dt>${label}</dt><dd class="${k === 'limit' ? 'limit' : ''}">${v(k)}</dd>`).join('')}</dl>
      <p class="muted" style="margin-top:12px;font-size:0.85rem">이 에이전트는 수업에서 만든 시험용 프로토타입이에요. 중요한 결정은 꼭 사람이 확인해요.</p>`;
  }
  $('#autofill').onclick = () => {
    const dr = draft();
    let n = 0;
    FIELDS.forEach(([k]) => { if (!(st.card[k] || '').trim() && dr[k]) { st.card[k] = dr[k]; n++; } });
    renderForm(); renderPoster();
    toast(n ? `${n}칸을 채웠어요. 우리 말로 다듬어 주세요.` : '채울 빈 칸이 없거나 기록이 없어요.');
  };
  $('#saveCard').onclick = () => {
    const pii = AW.piiCheck(Object.values(st.card).join(' '));
    if (pii.length) return toast(`개인정보(${pii.join(', ')})는 넣지 말아요.`);
    st.honest = $('#honest').checked;
    if (st.honest && !(st.card.limit || '').trim()) { st.honest = false; $('#honest').checked = false; return toast('「못하는 것」 칸을 먼저 채워요.'); }
    persist(); toast('모델 카드를 저장했어요.');
  };
  $('#printCard').onclick = () => { document.body.classList.add('print-poster'); window.print(); };
  window.addEventListener('afterprint', () => document.body.classList.remove('print-poster'));

  /* ---------- ③ 쇼케이스 피드백 ---------- */
  const KIND = { good: '👍 좋은 점', fix: '🔧 고칠 점', idea: '💡 새 아이디어' };
  $('#fbAdd').onclick = () => {
    const text = $('#fbText').value.trim();
    if (!text) return toast('의견을 적어 주세요.');
    const pii = AW.piiCheck(text); if (pii.length) return toast(`개인정보(${pii.join(', ')})는 적지 말아 주세요.`);
    st.feedback.push({ id: AW.uid(), at: Date.now(), who: $('#fbWho').value, kind: $('#fbKind').value, text });
    $('#fbText').value = ''; persist(); renderFb(); toast('고마워요!');
  };
  function renderFb() {
    if (!st.feedback.length) { $('#fbList').innerHTML = '<p class="muted">아직 피드백이 없어요.</p>'; return; }
    $('#fbList').innerHTML = Object.keys(KIND).map((k) => {
      const list = st.feedback.filter((f) => f.kind === k);
      return `<h3>${KIND[k]} <span class="muted">${list.length}</span></h3>` + list.map((f) => `<div class="fb ${k}">${esc(f.text)} <small class="muted">— ${esc(f.who)}</small> <button class="ghost small" data-del="${f.id}">✕</button></div>`).join('');
    }).join('');
    $$('#fbList [data-del]').forEach((b) => b.onclick = () => { st.feedback = st.feedback.filter((f) => f.id !== b.dataset.del); persist(); renderFb(); });
  }

  /* ---------- ④ 성찰 ---------- */
  const CRIT = ['독창성', '유용성', '완성도', '안전성', '협업'];
  const starRow = (name, val, attr) => `<div class="row" style="gap:4px"><span style="width:64px">${name}</span><span class="stars">${[1, 2, 3, 4, 5].map((n) => `<button ${attr}="${name}" data-n="${n}" aria-label="${name} ${n}점">${n <= (val || 0) ? '★' : '☆'}</button>`).join('')}</span></div>`;
  function renderSelf() {
    $('#selfEval').innerHTML = CRIT.map((c) => starRow(c, st.self[c], 'data-self')).join('');
    $$('[data-self]').forEach((b) => b.onclick = () => { st.self[b.dataset.self] = +b.dataset.n; persist(); renderSelf(); });
  }
  const peerTmp = {};
  function renderPeerStars() {
    $('#peerStars').innerHTML = CRIT.map((c) => starRow(c, peerTmp[c], 'data-peer')).join('');
    $$('[data-peer]').forEach((b) => b.onclick = () => { peerTmp[b.dataset.peer] = +b.dataset.n; renderPeerStars(); });
  }
  $('#peerAdd').onclick = () => {
    const team = $('#peerTeam').value.trim(); if (!team) return toast('평가할 팀 이름을 적어요.');
    st.peers.push({ team, note: $('#peerNote').value.trim(), stars: Object.assign({}, peerTmp) });
    $('#peerTeam').value = ''; $('#peerNote').value = ''; CRIT.forEach((c) => delete peerTmp[c]);
    persist(); renderPeerStars(); renderPeers();
  };
  function renderPeers() {
    $('#peerList').innerHTML = st.peers.map((p, i) => `<div class="fb idea"><b>${esc(p.team)}</b> ${CRIT.filter((c) => p.stars[c]).map((c) => `${c} ${'★'.repeat(p.stars[c])}`).join(' · ') || '<span class="muted">(별점 없음)</span>'}<br>${esc(p.note)} <button class="ghost small" data-pdel="${i}">✕</button></div>`).join('');
    $$('[data-pdel]').forEach((b) => b.onclick = () => { st.peers.splice(+b.dataset.pdel, 1); persist(); renderPeers(); });
  }
  $('#rfChange').value = st.rf.change || ''; $('#rfNext').value = st.rf.next || '';
  $('#rfSave').onclick = () => { st.rf = { change: $('#rfChange').value, next: $('#rfNext').value }; persist(); toast('저장했어요.'); };
  $('#exportAll').onclick = () => { persist(); AW.exportAll(); };
  $('#wipeAll').onclick = () => {
    if (!confirm('포트폴리오를 내려받았나요? 이 기기의 「AI 에이전트 공방」 기록(모델·설계서·테스트·카드 등)을 모두 지워요. 되돌릴 수 없어요.')) return;
    AW.clearAll(); toast('모두 지웠어요.'); setTimeout(() => (location.href = '../index.html'), 800);
  };

  AW.tabs(document, (id) => { if (id === 'card') renderPoster(); });
  renderDebate(); renderForm(); renderPoster(); renderFb(); renderSelf(); renderPeerStars(); renderPeers();
})();
