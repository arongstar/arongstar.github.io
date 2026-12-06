/* 👥 작업 공간(공용 컴퓨터) 막대 + 💾 파일로 챙기기 알림 — 처음 화면에서만 써요.
   공간 자료는 이 컴퓨터 안에서만 바꿔 끼워요(common.js CI.workspaces). 사람 이름 대신 역할로 적어요. */
(function () {
  const { $, esc, loadUnits, exportUnits, toast, workspaces, typed } = window.CI;
  const DAY = 864e5;
  const flash = (msg) => { try { sessionStorage.setItem('ci-flash', msg); sessionStorage.removeItem('ci-home-filter'); } catch {} }; // 공간을 바꾸면 찾기·거르기도 처음으로
  const askName = (msg, def = '') => {
    const v = prompt(msg + '\n사람 이름 대신 역할로 적어 주세요. (예: 4-2 담임, 과학 전담, 5학년 협의)', def);
    return v == null ? null : v.replace(/[<>#"]/g, '').trim().slice(0, 20);
  };
  const dateTag = () => new Date().toISOString().slice(0, 10);

  function renderBar() {
    const host = $('#ws'); if (!host) return;
    const list = workspaces.list(), cur = workspaces.current();
    host.innerHTML = `<div class="ws-bar" role="group" aria-label="작업 공간">
      <label for="ws-sel"><b>👥 작업 공간</b></label>
      <select id="ws-sel">${list.map((w) => `<option value="${esc(w.id)}"${w.current ? ' selected' : ''}>${esc(w.name)}</option>`).join('')}<option value="__add">＋ 새 공간 만들기…</option></select>
      <button class="btn sm ghost" type="button" id="ws-rename">이름 바꾸기</button>
      <button class="btn sm" type="button" id="ws-leave">🧳 정리하고 나가기</button>
      <span class="tiny muted ws-help">공용 컴퓨터를 여럿이 쓸 때 공간을 나누면 단원·칠판·진도표·직접 입력한 글이 공간마다 따로 저장돼요.</span>
    </div>`;
    const sel = $('#ws-sel');
    sel.addEventListener('change', () => {
      if (sel.value === '__add') {
        const name = askName('새 작업 공간 이름을 적어 주세요.');
        if (!name) { sel.value = cur.id; return; }
        if (workspaces.add(name)) { flash(`「${name}」 공간을 만들었어요. 여기서 만든 단원은 이 공간에만 보여요.`); location.reload(); } else sel.value = cur.id;
        return;
      }
      if (workspaces.switchTo(sel.value)) { flash(`「${workspaces.current().name}」 공간으로 바꿨어요.`); location.reload(); } else sel.value = cur.id;
    });
    $('#ws-rename').addEventListener('click', () => {
      const name = askName('지금 공간의 새 이름을 적어 주세요.', cur.name);
      if (!name) return;
      workspaces.rename(name); renderBar(); toast('공간 이름을 바꿨어요.');
      const pill = document.querySelector('.ws-pill'); if (pill) pill.textContent = '👥 ' + name;
    });
    $('#ws-leave').addEventListener('click', openLeave);
  }

  /* 🧳 정리하고 나가기: ① 파일로 챙기기 → ② 확인 → ③ 이 컴퓨터에서 지우기 */
  function openLeave() {
    const cur = workspaces.current(), units = loadUnits();
    const hasAny = units.length > 0 || !!typed.ofSlot(typed.FREE);
    let dlg = document.getElementById('leave-dlg');
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.id = 'leave-dlg'; dlg.setAttribute('aria-labelledby', 'leave-title');
      document.body.appendChild(dlg);
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    }
    const others = workspaces.list().filter((w) => !w.current);
    dlg.innerHTML = `<div class="dlg-head"><h2 id="leave-title">🧳 「${esc(cur.name)}」 정리하고 나가기</h2><span class="spacer"></span><button class="btn ghost sm" type="button" data-close>닫기</button></div>
      <div class="dlg-body">
        <p class="small">공용 컴퓨터를 다 쓴 뒤, 내 자료를 파일로 챙기고 이 컴퓨터에서 지워요. 다음에 다른 컴퓨터에서 「⬆️ 파일에서 가져오기」로 열면 단원·직접 입력한 글·칠판 기록·반별 진도가 그대로 돌아와요.</p>
        <ol class="small leave-steps">
          <li><b>파일로 챙기기</b> — 단원 ${units.length}개${hasAny ? '' : ' (챙길 것이 없어요)'}<br><button class="btn star sm" type="button" id="lv-save" ${hasAny ? '' : 'disabled'}>⬇️ 「${esc(cur.name)}」 파일 내려받기</button></li>
          <li><b>파일을 확인하기</b> — 내려받은 파일을 USB·메일·클라우드 등 내 자리로 옮겨요.<br><label class="small" style="display:flex;gap:8px;align-items:center;font-weight:600;margin:6px 0 0"><input type="checkbox" id="lv-ok" ${hasAny ? '' : 'checked'}> 파일을 잘 챙겼어요</label></li>
          <li><b>이 컴퓨터에서 지우기</b> — 「최근에 지운 단원」까지 모두 지워져 되살릴 수 없어요.${others.length ? ` 지우고 나면 「${esc((others.find((w) => w.id === 'w0') || others[0]).name)}」 공간으로 돌아가요.` : ''}</li>
        </ol>
      </div>
      <div class="dlg-foot"><button class="btn ghost" type="button" data-close>그만두기</button><button class="btn danger" type="button" id="lv-go" ${hasAny ? 'disabled' : ''}>🗑️ 이 컴퓨터에서 지우고 나가기</button></div>`;
    dlg.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => dlg.close()));
    const ok = $('#lv-ok', dlg), go = $('#lv-go', dlg);
    ok.addEventListener('change', () => { go.disabled = !ok.checked; });
    $('#lv-save', dlg).addEventListener('click', () => { exportUnits(loadUnits(), `공간_${cur.name}_${dateTag()}`, true); toast('파일을 내려받았어요. 내 자리로 옮겨 두세요.'); renderReminder(); });
    go.addEventListener('click', () => {
      if (!confirm(`「${cur.name}」 공간의 단원 ${units.length}개와 칠판·진도 기록을 이 컴퓨터에서 지울까요?\n지운 뒤에는 되살릴 수 없어요. 챙긴 파일로만 다시 열 수 있어요.`)) return;
      const next = workspaces.removeCurrent();
      flash(`「${cur.name}」 공간을 이 컴퓨터에서 지웠어요.` + (next && next.name ? ` 지금 공간: 「${next.name}」` : ''));
      location.reload();
    });
    dlg.showModal();
  }

  /* 💾 오래 내보내지 않으면 알려 줘요: 고친 단원이 있고, 마지막으로 챙긴 지(또는 처음 만든 지) 7일이 넘으면 */
  function renderReminder() {
    const host = $('#backup-note'); if (!host) return;
    host.innerHTML = '';
    const units = loadUnits(); if (!units.length) return;
    const w = workspaces.current(), now = Date.now();
    const exp = +w.exportedAt || 0, last = Math.max(...units.map((u) => +u.updatedAt || 0));
    if (last <= exp || (w.remindAfter && now < w.remindAfter)) return;
    const since = exp || Math.min(...units.map((u) => +u.createdAt || +u.updatedAt || now));
    const days = Math.floor((now - since) / DAY);
    if (days < 7) return;
    host.innerHTML = `<div class="note backup small" role="status"><span>💾 <b>「${esc(w.name)}」 단원을 파일로 챙긴 지 ${exp ? days + '일이 지났어요' : '아직 한 번도 없어요'}.</b> 브라우저 기록을 지우거나 공용 컴퓨터가 정리되면 사라질 수 있어요.</span>
      <span class="row" style="gap:6px"><button class="btn sm star" type="button" id="bk-now">⬇️ 지금 모두 내보내기</button><button class="btn sm ghost" type="button" id="bk-later">3일 뒤에 다시 알려 주기</button></span></div>`;
    $('#bk-now').addEventListener('click', () => { $('#btn-export-all').click(); });
    $('#bk-later').addEventListener('click', () => { workspaces.patch({ remindAfter: now + 3 * DAY }); renderReminder(); });
  }

  renderBar();
  renderReminder();
  try { const m = sessionStorage.getItem('ci-flash'); if (m) { sessionStorage.removeItem('ci-flash'); setTimeout(() => toast(m), 300); } } catch {}
  if (location.hash === '#ws') setTimeout(() => { const h = $('#ws'); if (h) h.scrollIntoView({ block: 'center' }); }, 100);
  window.CI_SPACE = { renderBar, renderReminder };
})();
