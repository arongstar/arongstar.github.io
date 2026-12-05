/* 3회차 꼬마 언어모델 공방 — 다음 단어 빈도(바이그램·트라이그램) 언어모델 */
(function () {
  'use strict';
  const { $, $$, esc, load, save, toast } = AW;
  AW.header(3, '꼬마 언어모델 공방');

  const S = '<s>', E = '</s>';
  const st = Object.assign({ corpus: CORPUS.SMALL.join('\n'), mine: '', temp: 1, ctx: 1, exps: [], fix: ['', '', ''], fixTest: '', venn: ['', '', ''], codeAns: '' }, load('s3lm', {}));
  const persist = () => save('s3lm', st);

  /* ---------- 모델 ---------- */
  let lm = null;
  const norm = (s) => s.trim().replace(/[.!?。]+$/, '').trim();
  function tokenize(line) { const t = norm(line); return t ? t.split(/\s+/) : []; }
  function train(text) {
    const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
    const c1 = new Map(), c2 = new Map();
    const add = (m, k, w) => { let x = m.get(k); if (!x) m.set(k, (x = new Map())); x.set(w, (x.get(w) || 0) + 1); };
    const vocab = new Set();
    lines.forEach((line) => {
      const w = [S, S].concat(tokenize(line), [E]);
      for (let i = 2; i < w.length; i++) {
        add(c1, w[i - 1], w[i]);
        add(c2, w[i - 2] + ' ' + w[i - 1], w[i]);
        if (w[i] !== E) vocab.add(w[i]);
      }
    });
    return { c1, c2, vocab, sentences: new Set(lines.map(norm)), n: lines.length };
  }
  function dist(tokens, ctx) {
    const p1 = tokens[tokens.length - 1], p2 = tokens[tokens.length - 2];
    let m = null, used = 1;
    if (ctx === 2) { m = lm.c2.get(p2 + ' ' + p1); used = 2; }
    if (!m) { m = lm.c1.get(p1); used = 1; }
    if (!m) return null;
    const total = [...m.values()].reduce((a, b) => a + b, 0);
    const list = [...m.entries()].map(([w, c]) => ({ w, c })).sort((a, b) => b.c - a.c);
    return { list, total, used };
  }
  function withTemp(list, T) {
    if (T <= 0.15) return list.map((x, i) => Object.assign({}, x, { p: i === 0 ? 1 : 0 }));
    const ws = list.map((x) => Math.pow(x.c, 1 / T));
    const sum = ws.reduce((a, b) => a + b, 0);
    return list.map((x, i) => Object.assign({}, x, { p: ws[i] / sum }));
  }
  function sample(probs) {
    let r = Math.random(), acc = 0;
    for (const x of probs) { acc += x.p; if (r < acc) return x.w; }
    return probs[probs.length - 1].w;
  }
  function startTokens() {
    const sw = $('#startWord').value.trim();
    if (!sw) return { tokens: [S, S] };
    if (!lm.c1.has(sw)) return { error: `「${sw}」는 말뭉치에 없는 단어예요. 언어모델은 배운 적 없는 단어로 시작할 수 없어요.` };
    return { tokens: [S, S, sw] };
  }
  function generate(ctx, T, tokens) {
    tokens = tokens.slice();
    while (tokens.length < 22) {
      const d = dist(tokens, ctx);
      if (!d) break;
      const w = sample(withTemp(d.list, T));
      if (w === E) break;
      tokens.push(w);
    }
    return tokens.filter((t) => t !== S).join(' ');
  }

  /* ---------- ① 말뭉치 ---------- */
  $('#corpus').value = st.corpus;
  // 예시 마을 종류(농촌·도시·바닷가) — 우리 지역과 비슷한 것을 골라요
  const TYPES = CORPUS.TYPES || { farm: { name: '예시', SMALL: CORPUS.SMALL, LARGE: CORPUS.LARGE } };
  $('#corpusType').innerHTML = Object.entries(TYPES).map(([k, t]) => '<option value="' + k + '">' + esc(t.name) + '</option>').join('');
  $('#corpusType').value = TYPES[st.ctype] ? st.ctype : Object.keys(TYPES)[0];
  $('#corpusType').onchange = () => { st.ctype = $('#corpusType').value; persist(); };
  const curType = () => TYPES[$('#corpusType').value] || Object.values(TYPES)[0];
  $('#useSmall').onclick = () => { $('#corpus').value = curType().SMALL.join('\n'); doTrain(true); };
  $('#useLarge').onclick = () => { $('#corpus').value = curType().LARGE.join('\n'); doTrain(true); };
  $('#useMine').onclick = () => { if (!st.mine) return toast('아직 저장한 모둠 글이 없어요.'); $('#corpus').value = st.mine; doTrain(true); };
  $('#saveMine').onclick = () => {
    const t = $('#corpus').value;
    const pii = AW.piiCheck(t); if (pii.length) return toast(`개인정보(${pii.join(', ')})가 있는 것 같아요. 지워 주세요.`);
    st.mine = t; persist(); toast('우리 모둠 글로 저장했어요.');
  };
  $('#trainLm').onclick = () => doTrain(true);
  function doTrain(notify) {
    const t = $('#corpus').value;
    const pii = AW.piiCheck(t);
    $('#lmWarn').innerHTML = pii.length ? `<p class="bad">⚠ 개인정보(${pii.join(', ')})가 있는 것 같아요. 지워 주세요.</p>` : '';
    lm = train(t);
    st.corpus = t; persist();
    let links = 0; lm.c1.forEach((m) => (links += m.size));
    $('#lmStats').innerHTML = `<div><b>${lm.n}</b>문장</div><div><b>${lm.vocab.size}</b>가지 단어</div><div><b>${links}</b>개 연결(빈도표 칸)</div>`;
    if (lm.n < 3) $('#lmWarn').innerHTML += '<p class="bad">문장이 너무 적어요. 3문장 이상 넣어요.</p>';
    fillPrev(); resetStep();
    if (notify) toast(`학습 끝! ${lm.n}문장에서 다음 단어를 세었어요.`);
  }

  /* ---------- ② 빈도표 ---------- */
  function fillPrev() {
    const keys = [...lm.c1.keys()].map((k) => ({ k, n: [...lm.c1.get(k).values()].reduce((a, b) => a + b, 0) })).sort((a, b) => b.n - a.n);
    const cur = $('#prevSel').value;
    $('#prevSel').innerHTML = keys.map(({ k, n }) => `<option value="${esc(k)}">${k === S ? '(문장 시작)' : esc(k)} — ${n}번</option>`).join('');
    if (cur && lm.c1.has(cur)) $('#prevSel').value = cur;
    renderFreq();
  }
  function renderFreq() {
    const k = $('#prevSel').value;
    const m = lm && lm.c1.get(k);
    if (!m) { $('#freqBox').innerHTML = ''; return; }
    const list = [...m.entries()].sort((a, b) => b[1] - a[1]);
    const total = list.reduce((a, b) => a + b[1], 0);
    $('#freqTotal').textContent = `합계 ${total}번`;
    $('#freqBox').innerHTML = list.map(([w, c]) => `<div class="freq"><span>${w === E ? '(문장 끝 .)' : esc(w)}</span><div class="bar"><i style="width:${(c / total) * 100}%;background:var(--s3)"></i></div><b>${c}번 · ${Math.round((c / total) * 100)}%</b></div>`).join('');
  }
  $('#prevSel').addEventListener('change', renderFreq);

  /* ---------- ③ 문장 만들기 ---------- */
  $('#temp').value = st.temp; $('#tempVal').textContent = st.temp;
  $('#temp').addEventListener('input', (e) => { st.temp = +e.target.value; $('#tempVal').textContent = st.temp.toFixed(1) + (st.temp <= 0.15 ? ' (가장 흔한 단어만)' : ''); persist(); });
  $$('input[name=ctx]').forEach((r) => { r.checked = +r.value === st.ctx; r.addEventListener('change', () => { st.ctx = +r.value; persist(); resetStep(); }); });
  let lastGen = [];
  $('#genBtn').onclick = () => {
    if (!lm) return toast('먼저 ①에서 학습해요.');
    const s0 = startTokens();
    if (s0.error) { $('#genBox').innerHTML = `<p class="bad">${esc(s0.error)}</p>`; return; }
    lastGen = [];
    for (let i = 0; i < 5; i++) {
      const text = generate(st.ctx, st.temp, s0.tokens);
      lastGen.push({ text, copy: lm.sentences.has(text), mark: '' });
    }
    $('#genInfo').textContent = `말뭉치 ${lm.n}문장 · 온도 ${st.temp.toFixed(1)} · 앞 단어 ${st.ctx}개`;
    renderGen();
  };
  function renderGen() {
    $('#genBox').innerHTML = lastGen.map((g, i) => `<div class="sent"><span class="txt">${esc(g.text)}.</span>
      <span class="tag ${g.copy ? 'copy' : 'new'}">${g.copy ? '말뭉치에 있던 문장' : '새 문장'}</span>
      <span class="judge">${g.copy ? '' : `<button data-i="${i}" data-m="o" class="${g.mark === 'o' ? 'on' : ''}">○ 사실</button><button data-i="${i}" data-m="x" class="${g.mark === 'x' ? 'on' : ''}">✗ 사실 아님</button><button data-i="${i}" data-m="?" class="${g.mark === '?' ? 'on' : ''}">? 모름</button>`}</span></div>`).join('');
    $$('#genBox .judge button').forEach((b) => b.onclick = () => { lastGen[+b.dataset.i].mark = b.dataset.m; renderGen(); });
    const nNew = lastGen.filter((g) => !g.copy).length, nX = lastGen.filter((g) => g.mark === 'x').length;
    $('#genSummary').innerHTML = lastGen.length ? `<p class="muted">새 문장 ${nNew}개 / 5개 · 사실 아님 ${nX}개</p>` : '';
  }
  $('#recBtn').onclick = () => {
    if (!lastGen.length) return toast('먼저 문장을 만들어요.');
    st.exps.push({ at: Date.now(), n: lm.n, temp: st.temp, ctx: st.ctx, ex: lastGen.slice(0, 2).map((g) => g.text), nNew: lastGen.filter((g) => !g.copy).length, nX: lastGen.filter((g) => g.mark === 'x').length, note: '' });
    persist(); renderExp(); toast('실험 기록에 남겼어요. ⑤ 탭에서 비교해요.');
  };

  /* ---------- ④ 한 단어씩 ---------- */
  let stepTokens = [S, S], stepDone = false;
  function resetStep() {
    stepTokens = [S, S]; stepDone = false;
    if (lm) { const s0 = startTokens(); if (!s0.error) stepTokens = s0.tokens; }
    renderStep(null);
  }
  function renderStep(picked) {
    const words = stepTokens.filter((t) => t !== S);
    $('#building').innerHTML = words.length ? words.map((w, i) => `<span class="w ${i === words.length - 1 && picked ? 'last' : ''}">${esc(w)}</span>`).join('') + (stepDone ? '.' : ' <span class="muted">…</span>') : '<span class="muted">🎲를 눌러 첫 단어를 뽑아요</span>';
    if (!lm) { $('#stepDist').innerHTML = '<p class="muted">먼저 ①에서 학습해요.</p>'; return; }
    if (stepDone) { $('#stepDist').innerHTML = '<p class="good">문장이 끝났어요! 이 문장은 사실일까요? 「처음부터」로 다시 해 봐요.</p>'; $('#stepCtx').textContent = ''; return; }
    const d = dist(stepTokens, st.ctx);
    if (!d) { $('#stepDist').innerHTML = '<p class="muted">다음 단어 후보가 없어요.</p>'; return; }
    const ctxWords = stepTokens.slice(-d.used).map((t) => (t === S ? '(시작)' : t));
    $('#stepCtx').innerHTML = `보고 있는 앞 단어: <b>${ctxWords.map(esc).join(' ')}</b>${st.ctx === 2 && d.used === 1 ? ' <span class="tag new">2개짜리 기록이 없어 1개만 봄</span>' : ''} · 온도 ${st.temp.toFixed(1)}`;
    const probs = withTemp(d.list, st.temp).slice(0, 10);
    $('#stepDist').innerHTML = probs.map((x) => `<div class="choice" data-w="${esc(x.w)}"><span>${x.w === E ? '(끝 .)' : esc(x.w)}</span><div class="bar"><i style="width:${x.p * 100}%;background:var(--s3)"></i></div><b>${Math.round(x.p * 100)}%</b></div>`).join('') + (d.list.length > 10 ? `<p class="muted">… 외 ${d.list.length - 10}개</p>` : '');
  }
  $('#stepRoll').onclick = () => {
    if (!lm) return toast('먼저 ①에서 학습해요.');
    if (stepDone) return toast('문장이 끝났어요. 「처음부터」를 눌러요.');
    const d = dist(stepTokens, st.ctx);
    if (!d) return;
    const w = sample(withTemp(d.list, st.temp));
    const row = $$('#stepDist .choice').find((el) => el.dataset.w === w);
    if (row) row.classList.add('pick');
    AW.beep(660, 60);
    setTimeout(() => { if (w === E) stepDone = true; else stepTokens.push(w); renderStep(w); }, 450);
  };
  $('#stepReset').onclick = resetStep;

  /* ---------- ⑤ 실험 기록 ---------- */
  function renderExp() {
    if (!st.exps.length) { $('#expBox').innerHTML = '<p class="muted">아직 기록이 없어요.</p>'; return; }
    $('#expBox').innerHTML = '<div style="overflow:auto"><table class="t"><thead><tr><th>#</th><th>말뭉치</th><th>온도</th><th>앞 단어</th><th>만든 문장 예</th><th>새 문장 / 사실 아님</th><th>알게 된 점</th><th></th></tr></thead><tbody>' +
      st.exps.map((x, i) => `<tr><td>${i + 1}</td><td>${x.n}문장</td><td>${x.temp.toFixed(1)}</td><td>${x.ctx}개</td><td>${x.ex.map((t) => esc(t) + '.').join('<br>')}</td><td>${x.nNew} / ${x.nX}</td><td><input type="text" data-note="${i}" value="${esc(x.note)}" maxlength="80" placeholder="예) 말뭉치가 많으니 자연스러워짐"></td><td><button class="ghost small" data-del="${i}">✕</button></td></tr>`).join('') + '</tbody></table></div>';
    $$('[data-note]').forEach((el) => el.addEventListener('change', () => { st.exps[+el.dataset.note].note = el.value; persist(); }));
    $$('[data-del]').forEach((b) => b.onclick = () => { st.exps.splice(+b.dataset.del, 1); persist(); renderExp(); });
  }
  ['fix1', 'fix2', 'fix3'].forEach((id, i) => ($('#' + id).value = st.fix[i] || ''));
  $('#fixTest').value = st.fixTest;
  ['vSmall', 'vBoth', 'vBig'].forEach((id, i) => ($('#' + id).value = st.venn[i] || ''));
  $('#saveExp').onclick = () => {
    st.fix = ['fix1', 'fix2', 'fix3'].map((id) => $('#' + id).value.trim());
    st.fixTest = $('#fixTest').value.trim();
    st.venn = ['vSmall', 'vBoth', 'vBig'].map((id) => $('#' + id).value.trim());
    persist(); toast('저장했어요.');
  };

  /* ---------- ⑥ 코드 ---------- */
  const PY = `import random
from collections import defaultdict

corpus = open('우리마을.txt', encoding='utf-8').read().split('\\n')

# 1) 학습: 앞 단어 다음에 나온 단어를 센다
counts = defaultdict(lambda: defaultdict(int))
for line in corpus:
    words = ['<시작>'] + line.strip(' .').split() + ['<끝>']
    for prev, nxt in zip(words, words[1:]):
        counts[prev][nxt] += 1

# 2) 생성: 다음 단어를 횟수(확률)에 따라 뽑는다
def make_sentence():
    words = ['<시작>']
    while words[-1] != '<끝>' and len(words) < 20:
        cands = counts[words[-1]]
        nxt = random.choices(list(cands), weights=list(cands.values()))[0]
        words.append(nxt)
    return ' '.join(w for w in words if w not in ('<시작>', '<끝>')) + '.'

for _ in range(5):
    print(make_sentence())`;
  $('#pyCode').textContent = PY;
  $('#copyPy').onclick = () => { (navigator.clipboard ? navigator.clipboard.writeText(PY) : Promise.reject()).then(() => toast('복사했어요.'), () => toast('복사할 수 없어요. 직접 골라 복사해요.')); };
  $('#codeAns').value = st.codeAns;
  $('#saveCode').onclick = () => { st.codeAns = $('#codeAns').value; persist(); toast('저장했어요.'); };

  AW.tabs(document, (id) => { if (id === 'step') renderStep(null); if (id === 'exp') renderExp(); });
  doTrain();
  renderExp();
})();
