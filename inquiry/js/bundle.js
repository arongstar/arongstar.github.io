/* 📦 학년 꾸러미: 여러 단원을 골라 파일 하나로 나누고, 받은 꾸러미에서 「같은 단원의 새 판」을 알아봐요.
   - 단원 번호(originId)는 주고받아도 그대로예요. 받은 단원과 번호가 같은 내 단원이 있으면 고르게 해요:
     새 판으로 바꾸기(지금 판은 「최근에 지운 단원」에 남아요) / 사본으로 받기 / 건너뛰기
   - 모두 이 기기 안에서만 일어나요. 서버로 보내지 않아요. */
(function () {
  const { $, $$, esc, loadUnits, exportUnits, planImport, applyImport, toast, settings, saveSettings } = window.CI;
  const fmtDay = (ts) => { try { return new Date(ts).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }); } catch { return ''; } };
  const unitMeta = (u) => [u.grade, u.subjects, u.hours ? u.hours + '차시' : ''].filter(Boolean).join(' · ');

  function makeDialog(id, title) {
    let dlg = document.getElementById(id);
    if (dlg) return dlg;
    dlg = document.createElement('dialog');
    dlg.id = id; dlg.setAttribute('aria-labelledby', id + '-title');
    dlg.innerHTML = `<div class="dlg-head"><h2 id="${id}-title">${title}</h2><span class="spacer"></span><button class="btn ghost sm" type="button" data-close>닫기</button></div>
      <div class="dlg-body"></div><div class="dlg-foot"></div>`;
    document.body.appendChild(dlg);
    dlg.querySelector('[data-close]').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    return dlg;
  }

  /* ── 골라서 꾸러미 만들기 ── */
  function openExport() {
    const list = loadUnits();
    if (!list.length) { toast('꾸러미에 담을 단원이 없어요.'); return; }
    const dlg = makeDialog('bundle-dlg', '📦 학년 꾸러미 만들기');
    const grades = [...new Set(list.map((u) => u.grade).filter(Boolean))];
    const body = dlg.querySelector('.dlg-body'), foot = dlg.querySelector('.dlg-foot');
    body.innerHTML = `<p class="small">동학년 선생님께 나눌 단원을 골라 <b>파일 하나</b>로 내려받아요. 받은 선생님은 처음 화면 「⬆️ 파일에서 가져오기」로 열면 돼요. 고친 단원을 다시 보내면 <b>「같은 단원의 새 판」</b>으로 알아봐요.</p>
      <div class="row" style="gap:6px;margin:10px 0" id="bd-quick">
        <button class="chip" type="button" data-all="1">모두 고르기</button><button class="chip" type="button" data-all="0">모두 빼기</button>
        ${grades.map((g) => `<button class="chip" type="button" data-grade="${esc(g)}">${esc(g)}만</button>`).join('')}
      </div>
      <div class="bd-list">${list.map((u) => `<label class="bd-item"><input type="checkbox" value="${esc(u.id)}">
        <span><b>${esc(u.title || '(제목 없는 단원)')}</b><br><span class="tiny muted">${esc(unitMeta(u))}${u.updatedAt ? ' · ' + esc(fmtDay(u.updatedAt)) + ' 고침' : ''}</span></span></label>`).join('')}</div>
      <div class="grid c2" style="margin-top:12px;gap:10px">
        <div><label for="bd-from">보내는 곳 <span class="tiny muted">(골라 쓰기 · 반 이름만)</span></label><input id="bd-from" maxlength="30" placeholder="예: 4학년 3반" style="width:100%"></div>
        <div><label for="bd-name">파일 이름</label><input id="bd-name" maxlength="40" style="width:100%"></div>
      </div>
      <label class="small" style="display:flex;gap:8px;align-items:center;font-weight:400;margin-top:8px"><input type="checkbox" id="bd-typed" checked> 게시물·활동지에 직접 입력한 글도 함께 담기</label>
      <div class="note small" style="margin-top:10px">🔒 학생 이름·번호·평가 기록이 들어 있지 않은지 확인해 주세요. 파일은 이 컴퓨터에 내려받기만 하고 어디에도 올리지 않아요.</div>`;
    foot.innerHTML = `<span class="small muted" id="bd-count" style="margin-right:auto;align-self:center"></span><button class="btn star" type="button" id="bd-go">⬇️ 꾸러미 내려받기</button>`;
    const boxes = $$('input[type=checkbox][value]', body);
    const pick = () => boxes.filter((b) => b.checked).map((b) => b.value);
    const st = settings();
    $('#bd-from', body).value = st.bundleFrom || '';
    const defName = () => { const g = [...new Set(list.filter((u) => pick().includes(u.id)).map((u) => u.grade).filter(Boolean))]; return (g.length === 1 ? g[0] + '_' : '') + '학년꾸러미_' + new Date().toISOString().slice(0, 10); };
    let named = false;
    const refresh = () => { const n = pick().length; $('#bd-count', foot).textContent = n ? `단원 ${n}개를 골랐어요` : '단원을 골라 주세요'; $('#bd-go', foot).disabled = !n; if (!named) $('#bd-name', body).value = defName(); };
    $('#bd-name', body).addEventListener('input', () => { named = true; });
    boxes.forEach((b) => b.addEventListener('change', refresh));
    $$('[data-all]', body).forEach((b) => b.addEventListener('click', () => { boxes.forEach((x) => { x.checked = b.dataset.all === '1'; }); refresh(); }));
    $$('[data-grade]', body).forEach((b) => b.addEventListener('click', () => { boxes.forEach((x) => { const u = list.find((y) => y.id === x.value); x.checked = !!u && u.grade === b.dataset.grade; }); refresh(); }));
    $('#bd-go', foot).addEventListener('click', () => {
      const ids = pick(); if (!ids.length) return;
      const from = $('#bd-from', body).value.replace(/[<>#]/g, '').trim();
      saveSettings({ bundleFrom: from });
      exportUnits(list.filter((u) => ids.includes(u.id)), $('#bd-name', body).value || defName(), false, from, !$('#bd-typed', body).checked);
      dlg.close(); toast(`단원 ${ids.length}개를 꾸러미 파일로 내려받았어요.`);
    });
    refresh();
    dlg.showModal();
  }

  /* ── 받은 꾸러미 살펴보기: 같은 단원이 있으면 고르기 ── */
  function defaultChoice(it) {
    if (!it.match) return 'new';
    if (it.same) return 'skip';
    return it.newer === 'mine' ? 'copy' : 'replace';
  }
  function itemHTML(it, i) {
    const u = it.unit, m = it.match;
    const head = `<div><b>${esc(u.title || '(제목 없는 단원)')}</b> <span class="tiny muted">${esc(unitMeta(u))}</span></div>`;
    if (!m) return `<div class="ir-item" data-i="${i}">${head}
      <p class="tiny muted" style="margin:4px 0 6px">🆕 처음 받는 단원이에요.</p>
      <div class="ir-choices" role="radiogroup" aria-label="${esc(u.title || '단원')} 어떻게 받을까요">
        <label><input type="radio" name="ir-${i}" value="new"> 내 단원에 더하기</label>
        <label><input type="radio" name="ir-${i}" value="skip"> 건너뛰기</label></div></div>`;
    const when = it.newer === 'in' ? '받은 판이 더 최근에 고친 거예요.' : it.newer === 'mine' ? '⚠️ 내 단원이 더 최근에 고친 거예요.' : '';
    const diff = it.same ? '<span class="ir-same">내용이 같아요</span>' : `바뀐 곳: ${it.diff.map((d) => `<span class="ir-tag">${esc(d)}</span>`).join(' ')}`;
    return `<div class="ir-item match" data-i="${i}">${head}
      <p class="small" style="margin:6px 0 2px">🔁 내 단원 「${esc(m.title || '제목 없는 단원')}」(${esc(fmtDay(m.updatedAt))} 고침)과 <b>같은 단원</b>이에요. ${esc(when)}</p>
      <p class="small" style="margin:0 0 6px">${diff}</p>
      <div class="ir-choices" role="radiogroup" aria-label="${esc(u.title || '단원')} 어떻게 받을까요">
        <label><input type="radio" name="ir-${i}" value="replace"> 🔄 새 판으로 바꾸기</label>
        <label><input type="radio" name="ir-${i}" value="copy"> 📄 사본으로 받기</label>
        <label><input type="radio" name="ir-${i}" value="skip"> 건너뛰기</label></div></div>`;
  }
  function doneMsg(r) {
    const parts = [r.added ? `새 단원 ${r.added}개` : '', r.replaced ? `새 판으로 바꾼 단원 ${r.replaced}개` : '', r.copied ? `사본 ${r.copied}개` : '', r.free ? `단원 없이 쓴 게시물·활동지 ${r.free}개` : ''].filter(Boolean);
    return parts.length ? `${parts.join(', ')}를 받았어요.` + (r.replaced ? ' 바꾸기 전 판은 「최근에 지운 단원」에 있어요.' : '') : '받은 단원이 없어요.';
  }
  /* plan = CI.planImport(...) · 같은 단원이 하나도 없으면 바로 더해요. onDone(결과) */
  function review(plan, onDone) {
    if (!plan.items.length && !plan.free) { toast('파일 속에 단원이 없어요.'); return; }
    if (!plan.items.some((it) => it.match)) { const r = applyImport(plan, plan.items.map(() => 'new')); toast(doneMsg(r)); if (onDone) onDone(r); return; }
    const dlg = makeDialog('import-dlg', '📥 받은 단원 살펴보기');
    const body = dlg.querySelector('.dlg-body'), foot = dlg.querySelector('.dlg-foot');
    const nMatch = plan.items.filter((it) => it.match).length;
    body.innerHTML = `<p class="small">${plan.from ? `<b>${esc(plan.from)}</b>에서 보낸 ` : ''}꾸러미에 단원 ${plan.items.length}개가 있어요${plan.exportedAt ? ` (${esc(fmtDay(plan.exportedAt))} 내보냄)` : ''}. 그 가운데 <b>${nMatch}개</b>는 이 컴퓨터에 이미 있는 단원의 다른 판이에요. 단원마다 어떻게 받을지 골라 주세요.</p>
      <div class="ir-list">${plan.items.map(itemHTML).join('')}</div>
      <p class="tiny muted" style="margin-top:10px">「새 판으로 바꾸기」를 해도 지금 판은 「최근에 지운 단원」에 남아 되살릴 수 있어요. 칠판 기록·반별 진도는 그대로 이어져요.</p>`;
    plan.items.forEach((it, i) => { const r = body.querySelector(`input[name="ir-${i}"][value="${defaultChoice(it)}"]`); if (r) r.checked = true; });
    foot.innerHTML = '<button class="btn ghost" type="button" id="ir-cancel">그만두기</button><button class="btn star" type="button" id="ir-go">📥 고른 대로 받기</button>';
    $('#ir-cancel', foot).addEventListener('click', () => dlg.close());
    $('#ir-go', foot).addEventListener('click', () => {
      const choices = plan.items.map((it, i) => { const r = body.querySelector(`input[name="ir-${i}"]:checked`); return r ? r.value : defaultChoice(it); });
      const r = applyImport(plan, choices);
      dlg.close(); toast(doneMsg(r)); if (onDone) onDone(r);
    });
    dlg.showModal();
  }

  window.CI_BUNDLE = { openExport, review, doneMsg, defaultChoice };
})();
