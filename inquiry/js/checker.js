/* 규칙 기반 도우미 — AI가 아니라 정해진 규칙으로 살펴봐요. 참고만 하고 최종 판단은 선생님이 해요.
   1) 핵심 문장(일반화) 살펴보기  2) 질문 종류 추천  3) 성취기준에서 핵심어 후보 뽑기 */
(function () {
  const D = window.CI_DATA;

  const PARTICLES = ['으로써', '에서는', '에게서', '으로부터', '로부터', '이라는', '라는', '에서', '에게', '으로', '하고', '이나', '이며', '이고', '처럼', '까지', '부터', '보다', '마다', '과의', '와의', '에의', '의', '을', '를', '이', '가', '은', '는', '에', '로', '과', '와', '도', '만', '나', '들'];
  const STOP = new Set(['것', '수', '등', '및', '대한', '대하여', '관한', '위해', '위한', '통해', '통하여', '있다', '한다', '이해한다', '탐구한다', '설명한다', '비교한다', '조사한다', '파악한다', '알고', '알아본다', '태도를', '태도', '기른다', '가진다', '활용하여', '바탕으로', '여러', '다양한', '자신', '자신의', '우리', '중심으로', '사례', '방법', '과정', '특징', '모습', '다른', '사람', '생활', '활동', '내용', '경우', '하여', '이를', '그', '이', '더', '잘', '말', '글', '수행한다', '표현한다', '실천한다', '살펴본다', '구분한다', '찾는다', '안다', '중요성', '필요성', '의미를', '가치를', '태도를', '따른', '따라', '오늘날', '옛날', '오늘날까지', '옛날부터', '나타나는', '일상', '주변']);

  function stripParticle(w) {
    w = w.replace(/[.,!?·「」『』()\[\]“”"'‘’:;~]/g, '');
    for (const p of PARTICLES) {
      if (w.length > p.length + 1 && w.endsWith(p)) return w.slice(0, -p.length);
    }
    return w;
  }

  function allConceptWords(extra = []) {
    const set = new Set();
    Object.values(D.CONCEPT_BANK).forEach((arr) => arr.forEach((w) => set.add(w)));
    D.KEY_CONCEPTS.forEach((c) => set.add(c.name));
    D.OTHER_LENSES.forEach((c) => set.add(c.name));
    extra.forEach((w) => w && set.add(String(w).trim()));
    return Array.from(set).filter((w) => w.length >= 1);
  }

  /* 핵심어 후보: 개념어 사전에 있는 말을 먼저, 그다음 자주 나온 명사 비슷한 말 */
  function suggestKeywords(texts, subjectHint = '') {
    const joined = texts.filter(Boolean).join(' ');
    const bankWords = allConceptWords();
    const found = new Map();
    bankWords.forEach((w) => {
      if (w.length < 2 && !['수', '비', '색', '열', '빛', '물', '힘'].includes(w)) return;
      if (w.length === 1) return; // 한 글자는 오탐이 많아서 제외
      const n = joined.split(w).length - 1;
      if (n > 0) found.set(w, (found.get(w) || 0) + n * 3);
    });
    // 자주 나온 낱말
    const counts = new Map();
    joined.split(/\s+/).map(stripParticle).forEach((w) => {
      if (w.length < 2 || STOP.has(w) || /^\d|[a-zA-Z]/.test(w) || /(한다|된다|하는|하며|하고|하기|하여|있는|없는|이다)$/.test(w)) return;
      counts.set(w, (counts.get(w) || 0) + 1);
    });
    counts.forEach((n, w) => { if (n >= 2 && !found.has(w)) found.set(w, n); });
    const subj = Object.keys(D.CONCEPT_BANK).find((k) => subjectHint.includes(k));
    if (subj) D.CONCEPT_BANK[subj].forEach((w) => { if (found.has(w)) found.set(w, found.get(w) + 2); });
    return Array.from(found.entries()).sort((a, b) => b[1] - a[1]).map(([w]) => w).slice(0, 18);
  }

  /* ── 핵심 문장 살펴보기 ── */
  function checkGeneralization(text, ctx = {}) {
    const s = String(text || '').trim();
    const out = { items: [], concepts: [], level: 'ok', suggestVerbs: false };
    const add = (lv, msg) => out.items.push({ lv, msg });
    if (!s) { out.level = 'bad'; add('bad', '아직 비어 있어요.'); return out; }

    // 1. 한 문장, 완결된 문장
    const sentences = s.split(/(?<=[.!?])\s+/).filter(Boolean);
    if (sentences.length > 1) add('warn', '두 문장 이상이에요. 하나의 문장으로 다듬어 보세요.');
    if (/\?$/.test(s)) add('bad', '질문 모양이에요. 핵심 문장은 “~한다.”처럼 끝나는 서술문이에요. (질문은 탐구 질문 칸으로!)');
    else if (!/다\.?$/.test(s)) add('warn', '“~한다.”, “~된다.”처럼 완결된 문장으로 끝내 보세요.');
    else add('ok', '완결된 문장이에요.');

    // 2. 현재형
    const jong = (ch) => { const k = (ch || '').charCodeAt(0); return k >= 0xac00 && k <= 0xd7a3 ? (k - 0xac00) % 28 : -1; };
    const end = s.replace(/[.!\s]+$/, '');
    const beforeDa = end.endsWith('다') ? end.charAt(end.length - 2) : '';
    const futureM = end.match(/(\S)\s*것이다$/);
    if (beforeDa && jong(beforeDa) === 20) add('warn', '과거형이에요. 언제나 통하는 생각이 되도록 현재형(“~한다”)으로 써 보세요.');
    else if ((futureM && jong(futureM[1]) === 8) || /겠다$/.test(end)) add('warn', '미래나 추측 표현이에요. 현재형(“~한다”)으로 써 보세요.');
    else if (/다\.?$/.test(s)) add('ok', '현재형이에요.');

    // 3. 개념 2개 이상
    const vocab = allConceptWords([...(ctx.keywords || []), ctx.lens || '']);
    const used = vocab.filter((w) => w.length >= 2 && s.includes(w));
    // 긴 낱말에 포함된 짧은 낱말은 빼기 (예: 상호작용 ⊃ 작용)
    out.concepts = used.filter((w) => !used.some((o) => o !== w && o.includes(w)));
    if (out.concepts.length >= 2) add('ok', `개념이 ${out.concepts.length}개 들어 있어요: ${out.concepts.join(', ')}`);
    else if (out.concepts.length === 1) add('warn', `개념이 하나(${out.concepts[0]})만 보여요. 두 개 이상의 개념이 어떤 관계인지 말해 보세요.`);
    else add('warn', '개념어가 잘 보이지 않아요. 핵심어 두 개 이상을 넣어 관계를 말해 보세요. (사전에 없는 개념어라면 핵심어 단계에 추가해 주세요.)');

    // 4. 약한 서술어
    const weak = D.WEAK_VERBS.filter((w) => w.re.test(s));
    if (weak.length) {
      weak.forEach((w) => add('warn', `「${w.label}」 — ${w.why}`));
      out.suggestVerbs = true;
    } else add('ok', '서술어가 관계를 분명하게 말해요.');

    // 5. 정의 문장인지
    if (/(이란|란|이라는\s*것은|라는\s*것은)\s/.test(s) || /(을|를)\s*(말한다|뜻한다|의미한다)\.?$/.test(s) || /(이|가)?\s*바로\s/.test(s) || (/^[^ ]+(은|는)\s+[^ ]+(이다|다)\.?$/.test(s) && s.length < 25)) {
      add('warn', '낱말 뜻을 풀이하는 정의처럼 보여요. 정의가 아니라 개념 사이의 관계를 말해 보세요.');
    }

    // 6. 사실 나열·특정 사례
    if (/\d/.test(s)) add('warn', '숫자가 들어 있어요. 특정 사실이 아니라 여러 사례에 두루 통하는 문장인지 살펴보세요.');
    const commaCount = (s.match(/[,，、]/g) || []).length;
    if (commaCount >= 2) add('warn', '쉼표로 여러 개를 늘어놓았어요. 사실 나열이 되지 않게 관계 하나에 집중해 보세요.');
    if (/(예를 들어|예컨대|등이 있다|와 같은)/.test(s)) add('warn', '예시가 들어 있어요. 예시는 빼고 큰 생각만 남겨 보세요.');
    if (/^(나는|저는|우리\s*반|내가)/.test(s)) add('warn', '“나”나 “우리 반”이 주어예요. 누구에게나 통하는 주어(사람들은, 생물은, 공동체는 …)로 바꿔 보세요.');

    // 7. 길이
    if (s.length < 14) add('warn', '너무 짧아요. 개념과 개념의 관계가 드러나게 조금 더 써 보세요.');
    if (s.length > 90) add('warn', '조금 길어요. 학생이 기억할 수 있게 짧게 다듬어 보세요.');

    const bad = out.items.some((i) => i.lv === 'bad');
    const warns = out.items.filter((i) => i.lv === 'warn').length;
    out.level = bad ? 'bad' : warns >= 3 ? 'bad' : warns >= 1 ? 'warn' : 'ok';
    return out;
  }
  const LEVEL_LABEL = { ok: '좋아요', warn: '다듬어 봐요', bad: '다시 봐요' };

  /* ── 질문 종류 추천 ── */
  function guessQuestionType(q) {
    const s = String(q || '');
    if (/(야\s*(할까|하나|한다고|될까|하는가)|(어도|아도|해도|여도)\s*(될까|되나|괜찮을까)|하는\s*것이\s*(옳|좋|맞)|옳을까|옳은가|좋을까|나을까|행복할까|행복했을까|더\s*(중요|좋|나을|큰)|찬성|반대|꼭\s*필요|바람직|누구의\s*책임|어느\s*쪽|정당|공정할까)/.test(s)) return 'D';
    if (/(왜|어떻게|어떤\s*관계|무엇이\s*달라|바뀌면|영향|공통점|까닭|이유|무엇을\s*위해|어떤\s*역할)/.test(s)) return 'C';
    if (/(무엇|언제|어디|누가|누구|몇|얼마|어떤\s*(종류|것|모양|특징)|있나요|인가요)/.test(s)) return 'F';
    return 'C';
  }

  window.CI_CHECK = { checkGeneralization, LEVEL_LABEL, guessQuestionType, suggestKeywords, allConceptWords };
})();
