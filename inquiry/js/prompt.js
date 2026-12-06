/* 「AI에게 도움받기」 — 선생님이 직접 Claude·ChatGPT 등에 붙여 넣을 질문(프롬프트)을 만들어요.
   이 앱은 AI를 직접 부르지 않아요. 학생 정보는 넣지 않아요. */
(function () {
  const { T, clean } = window.CI;

  function unitSnapshot(u) {
    const L = [];
    const line = (k, v) => { if (v && String(v).trim()) L.push(`- ${k}: ${v}`); };
    const list = (k, arr) => { const a = clean(arr); if (a.length) { L.push(`- ${k}:`); a.forEach((x) => L.push(`  · ${x}`)); } };
    line('단원명', u.title);
    line('학년', u.grade);
    line('교과', u.subjects);
    line('차시 수', u.hours);
    line('초학문 주제(선택)', u.theme);
    if (u.standards.length) {
      L.push('- 성취기준:');
      u.standards.forEach((s) => L.push(`  · ${s.code ? '[' + s.code.replace(/[\[\]]/g, '') + '] ' : ''}${s.text}${s.verified === false ? ' (원문 확인 필요)' : ''}`));
    }
    list('핵심 아이디어', u.coreIdeas);
    list('내용 요소 - 지식·이해', u.know);
    list('내용 요소 - 과정·기능', u.doSkills);
    list('내용 요소 - 가치·태도', u.values);
    if (u.keywords.length) line(T('keyword'), u.keywords.join(', '));
    line(T('lensShort'), u.lens + (u.lensQuestion ? ` (렌즈 질문: ${u.lensQuestion})` : ''));
    line(T('unitQ'), u.unitQuestion);
    const gens = u.gens.filter((g) => g.text && g.text.trim());
    if (gens.length) { L.push(`- ${T('gen')}:`); gens.forEach((g, i) => L.push(`  ${i + 1}. ${g.text}`)); }
    const qs = u.questions.filter((q) => q.text && q.text.trim());
    if (qs.length) {
      L.push('- 탐구 질문:');
      qs.forEach((q) => {
        const gi = u.gens.findIndex((g) => g.id === q.genId);
        L.push(`  · (${{ F: '사실', C: '개념', D: '논쟁' }[q.type]}${gi >= 0 ? `, ${T('gen')} ${gi + 1}` : ''}) ${q.text}`);
      });
    }
    list('KUD - 알 것(Know)', u.kud.know);
    list('KUD - 할 것(Do)', u.kud.do);
    list('KUD - 이해할 것(Understand)', u.kud.understand);
    const g = u.grasps;
    if (g.goal || g.role || g.product) {
      L.push('- 전이 과제(GRASPS):');
      [['목표', g.goal], ['역할', g.role], ['청중', g.audience], ['상황', g.situation], ['결과물', g.product], ['기준', g.standards]].forEach(([k, v]) => v && L.push(`  · ${k}: ${v}`));
    }
    return L.length ? L.join('\n') : '- (아직 적은 내용이 없어요)';
  }

  const ROLE = `당신은 초등학교 교사를 돕는 개념기반 탐구학습(Erickson·Lanning의 개념기반 교육과정, 경기도교육청 「초등 깊이있는 수업 프레임워크」) 단원 설계 코치입니다.
- 2022 개정 교육과정 성취기준에서 출발합니다. 성취기준 코드와 문장을 바꾸거나 새로 지어내지 마세요. 모르면 "확인 필요"라고 쓰세요.
- 모든 수업을 개념기반 탐구 모형으로 바꾸라고 하지 말고, 교과 특성과 학생 수준에 맞는 넓은 의미의 탐구를 존중하세요.
- 초등학생이 이해할 수 있는 쉬운 말로, 짧은 문장으로 답해 주세요.`;

  const PRIVACY = '※ 이 요청에는 학생 개인정보(이름, 번호, 사진, 평가 기록)가 들어 있지 않습니다. 답변에도 실제 학생 정보를 요구하지 마세요.';

  const TASKS = {
    info: '위 단원 정보를 보고, 이 단원에 어울리는 단원명 후보 3개와 초학문 주제(선택) 후보를 이유와 함께 제안해 주세요.',
    standards: '위 성취기준을 분석해 주세요. (1) 성취기준 속 핵심 개념어, (2) 학생이 알아야 할 지식, (3) 할 수 있어야 할 기능, (4) 길러야 할 가치·태도를 표로 정리해 주세요. 성취기준 문장은 바꾸지 마세요.',
    ideas: '성취기준과 핵심 아이디어를 바탕으로 이 단원에서 다룰 내용 요소를 지식·이해 / 과정·기능 / 가치·태도로 나누어 3개씩 제안해 주세요.',
    keywords: `성취기준과 핵심 아이디어에서 이 단원의 ${T('keyword')}(한두 낱말로 된 추상적인 개념) 후보 6~8개를 뽑고, 각각 왜 중요한지 한 줄로 설명해 주세요. 사실이나 주제어(예: 특정 지명, 사건 이름)가 아니라 개념어여야 합니다.`,
    lens: `이 단원에 어울리는 ${T('lensShort')} 후보 3개(예: 변화, 관계, 관점, 책임, 연결, 형태, 기능, 원인)를 고르고, 각각을 렌즈로 썼을 때 단원이 어떻게 달라지는지와 대표 질문을 제안해 주세요.`,
    gens: `이 단원의 ${T('gen')}(일반화) 후보 5개를 써 주세요.
조건: ① 두 개 이상의 개념 사이의 관계를 말할 것 ② 현재형 완결 문장 ③ 특정 사례·고유명사·숫자 없이 여러 사례에 두루 통할 것 ④ "영향을 미친다, ~할 수 있다, 관련이 있다, 중요하다" 같은 약한 서술어 대신 구체적인 동사 쓰기 ⑤ 초등학생이 이해할 수 있는 말.
이미 적은 ${T('gen')}이 있으면 각각을 위 조건으로 검토하고 더 나은 문장을 제안해 주세요.`,
    questions: `각 ${T('gen')}마다 사실 질문 2~3개와 개념 질문 2개를, 단원 전체에 논쟁 질문 2~3개를 만들어 주세요. 사실 질문은 답이 정해진 질문, 개념 질문은 여러 사례에 통하는 "왜/어떻게" 질문, 논쟁 질문은 근거를 들어 토론할 수 있는 질문입니다. ${T('unitQ')} 후보도 하나 제안해 주세요. 표로 정리해 주세요.`,
    kud: 'KUD를 정리해 주세요. Know(알 것: 사실·지식), Do(할 것: 기능), Understand(이해할 것: 일반화)로 나누고, 각 항목은 학생 입장에서 짧은 문장으로 써 주세요.',
    grasps: `이 단원의 이해를 새로운 상황에 적용하는 전이 평가 과제를 GRASPS(목표, 역할, 청중, 상황, 결과물, 기준)로 설계해 주세요. 그리고 기준별 4단계 루브릭(매우 잘함/잘함/보통/노력 필요)을 표로 만들어 주세요. 학생에게 나눠 줄 과제 안내문도 해요체로 짧게 써 주세요.`,
    lessons: `총 차시를 도입 → 탐구 → 일반화 → 전이 → 정리 흐름으로 나누어 차시별 활동을 제안해 주세요. 각 단계에 어울리는 Project Zero 사고루틴(예: 보기-생각-궁금, 생각-퍼즐-탐구, 연결-확장-도전, 전에는…이제는…)을 하나씩 넣고, 차시마다 다룰 탐구 질문을 연결해 주세요. 표로 정리해 주세요.`,
    summary: `이 단원 설계를 검토해 주세요. (1) 성취기준-${T('gen')}-탐구 질문-전이 과제-수업 활동이 서로 맞물리는지, (2) 빠지거나 약한 부분, (3) 바로 고칠 수 있는 제안 3가지를 짧게 알려 주세요.`,
  };

  function buildPrompt(unit, step) {
    return `${ROLE}

[지금까지 설계한 단원]
${unitSnapshot(unit)}

[부탁]
${TASKS[step] || TASKS.summary}

${PRIVACY}`;
  }

  window.CI_PROMPT = { buildPrompt, unitSnapshot };
})();
