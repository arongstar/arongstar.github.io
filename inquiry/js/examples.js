/* 예시 단원 3개 — 성취기준 코드와 문장은 data/curriculum/elementary-2022.json(NCIC 2022 개정 교육과정 원문)에서 그대로 옮겼어요.
   불러올 때 curriculum.js 가 있으면 한 번 더 원문과 맞춰 봐요. 핵심 문장·질문·과제는 예시예요. 학급에 맞게 고쳐 쓰세요. */
(function () {
  const { uid, normalizeUnit, findStandard, curriculum } = window.CI;

  const RAW = [
    {
      title: '교통과 통신이 바꾼 생활', grade: '4학년', subjects: '사회', hours: '10', period: '2학기',
      blurb: '옛날과 오늘날의 교통·통신을 비교하며 「변화」 렌즈로 생활 모습이 달라지는 까닭을 탐구해요.',
      theme: '우리가 속한 시간과 장소', learner: ['탐구하는 사람', '생각하는 사람', '소통하는 사람'],
      standards: [
        { code: '[4사04-02]', text: '옛날부터 오늘날까지 교통의 변화에 따른 이동과 생활 모습의 변화를 이해한다.', subject: '사회', gradeBand: '3~4' },
        { code: '[4사04-03]', text: '옛날부터 오늘날까지 통신수단의 변화에 따른 정보 교류와 의사소통 방식의 변화를 설명한다.', subject: '사회', gradeBand: '3~4' },
      ],
      coreIdeas: ['시대에 따라 지역, 교통⋅통신, 풍습 등 생활 모습이 달라진다.', '인간의 경제활동은 자원이나 산업구조 등 지역의 특성에 따라 다양한 모습으로 나타나며, 교통과 통신은 시⋅공간적 제약을 감소시키고 지역을 변화시킨다.'],
      know: ['교통, 통신과 생활의 변화', '변화와 지속(교통⋅통신)'],
      doSkills: ['자료를 바탕으로 교통과 통신의 변화를 찾고, 생활 변화와의 관계 파악하기', '역사적 질문 생성하기'],
      values: ['교통과 통신의 변화에 따른 미래 사회에 대한 호기심'],
      keywords: ['교통', '통신', '이동', '정보', '소통', '생활', '기술'],
      lens: '변화', lensQuestion: '교통과 통신은 우리 생활을 어떻게 바꾸고 있나요?',
      unitQuestion: '교통과 통신은 사람들의 생활을 어떻게 바꾸어 왔을까?',
      gens: [
        '교통수단이 발달하면 사람들이 이동하는 거리와 시간이 바뀌고 생활하는 범위가 넓어진다.',
        '통신수단의 변화는 사람들이 정보를 주고받는 방식과 속도를 바꾼다.',
        '새로운 기술은 생활을 편리하게 만드는 동시에 새로운 문제를 만들어 낸다.',
      ],
      questions: [
        ['F', 0, '옛날 사람들은 먼 곳까지 무엇을 타고 이동했나요?'],
        ['F', 0, '오늘날 우리 지역에서 볼 수 있는 교통수단에는 무엇이 있나요?'],
        ['C', 0, '교통수단이 빨라지면 사람들의 생활은 어떻게 달라질까요?'],
        ['C', 0, '이동 시간이 줄어들면 지역과 지역의 관계는 어떻게 바뀔까요?'],
        ['F', 1, '옛날에는 먼 곳에 있는 사람에게 어떻게 소식을 전했나요?'],
        ['F', 1, '봉수와 파발은 무엇인가요?'],
        ['C', 1, '통신수단이 바뀌면 사람들이 소통하는 방식은 왜 달라질까요?'],
        ['C', 2, '새로운 교통·통신수단은 어떤 새로운 문제를 만들까요?'],
        ['F', 2, '스마트폰을 쓰면서 생긴 문제에는 어떤 것이 있나요?'],
        ['D', null, '스마트폰이 없던 시절의 생활이 더 행복했을까요?'],
        ['D', null, '새로운 교통·통신 기술은 빨리 받아들일수록 좋을까요?'],
      ],
      kud: {
        know: ['옛날과 오늘날의 교통수단과 통신수단', '교통·통신의 발달로 달라진 생활 모습'],
        do: ['옛날과 오늘날의 자료를 비교하기', '자료에서 변화를 찾아 질문 만들기'],
      },
      grasps: {
        goal: '교통과 통신의 변화가 생활을 어떻게 바꾸었는지 알리고, 앞으로의 변화를 제안해요.',
        role: '어린이 박물관의 꼬마 큐레이터',
        audience: '박물관을 찾은 1~2학년 동생들과 보호자',
        situation: '박물관에 「교통·통신 어제와 오늘」 코너를 새로 열어요. 동생들이 변화의 까닭을 쉽게 이해할 수 있어야 해요.',
        product: '옛날과 오늘을 비교하는 전시 카드 1장과 「미래의 교통·통신」 제안 1분 해설',
        standards: '핵심 문장을 새로운 사례에 적용했나요? 자료를 근거로 설명했나요? 동생들이 이해하기 쉽게 표현했나요?',
      },
      lessons: {
        intro: { hours: '1', routines: ['stw'], activities: '옛날 장터 그림과 오늘날 택배 사진을 보고 보기-생각-궁금으로 질문 모으기, 단원 질문 만나기' },
        explore: { hours: '4', routines: ['tpe', 'mmyst'], activities: '교통수단 변화 자료 조사, 통신수단 변화 연표 만들기, 어른 인터뷰(가족·이웃), 사례 비교표 채우기' },
        generalize: { hours: '2', routines: ['headline', 'cec'], activities: '개념 카드와 동사 카드로 핵심 문장 만들기, 다른 사례로 문장 검증하기' },
        transfer: { hours: '2', routines: ['circle'], activities: 'GRASPS 과제: 꼬마 큐레이터 전시 카드와 해설 만들기, 서로 관람하고 피드백' },
        wrap: { hours: '1', routines: ['used'], activities: '전에는…이제는… 성찰, 자기평가 체크리스트, 처음 질문 다시 보기' },
      },
    },
    {
      title: '생물과 환경, 서로 이어진 생태계', grade: '4학년', subjects: '과학', hours: '10', period: '2학기',
      blurb: '먹이그물과 생태계 구성 요소를 조사하며 「관계」 렌즈로 생물과 환경의 이어짐을 탐구해요.',
      theme: '지구를 함께 나누기', learner: ['탐구하는 사람', '배려하는 사람', '성찰하는 사람'],
      standards: [
        { code: '[4과14-01]', text: '생태계의 구성 요소를 조사하여 생물 요소와 비생물 요소로 분류할 수 있다.', subject: '과학', gradeBand: '3~4' },
        { code: '[4과14-02]', text: '생물 요소들의 먹고 먹히는 관계를 조사하여 먹이그물로 표현할 수 있다.', subject: '과학', gradeBand: '3~4' },
        { code: '[4과14-03]', text: '인간 활동이 생태계에 미치는 영향을 조사하고, 생태계 보전을 위해 우리가 할 수 있는 일을 토의하여 실천할 수 있다.', subject: '과학', gradeBand: '3~4' },
      ],
      coreIdeas: ['우리 주변의 다양한 생물은 환경과 영향을 주고받으며 밀접한 관계를 맺고 있으며, 생물다양성은 생태계와 인간의 삶과도 밀접하게 관련되어 있다.'],
      know: ['생물 요소와 비생물 요소', '먹이사슬과 먹이그물', '환경오염이 생물에 미치는 영향'],
      doSkills: ['생물 관찰 및 분류하기', '모형으로 설명하기', '자신의 생각과 주장을 과학적 언어를 사용하여 협력적 소통하기'],
      values: ['자연과 과학에 대한 감수성', '안전⋅지속가능 사회에 기여'],
      keywords: ['생태계', '생물', '환경', '먹이그물', '균형', '상호의존'],
      lens: '관계', lensQuestion: '생물과 환경은 서로 어떤 사이일까요?',
      unitQuestion: '생태계 속 생물과 환경은 어떻게 이어져 있을까?',
      gens: [
        '생태계의 생물은 먹고 먹히는 관계로 서로 이어져 균형을 이룬다.',
        '환경 요소가 바뀌면 그곳에 사는 생물의 종류와 수가 달라진다.',
        '사람의 활동은 생태계의 균형을 무너뜨리기도 하고 되살리기도 한다.',
      ],
      questions: [
        ['F', 0, '학교 화단에 사는 생물에는 무엇이 있나요?'],
        ['F', 0, '먹이사슬과 먹이그물은 어떻게 다른가요?'],
        ['C', 0, '먹이그물에서 한 생물이 사라지면 왜 다른 생물도 달라질까요?'],
        ['C', 0, '생물들은 서로에게 어떻게 기대어 살아갈까요?'],
        ['F', 1, '생태계의 비생물 요소에는 무엇이 있나요?'],
        ['C', 1, '환경이 바뀌면 생물은 어떻게 달라질까요?'],
        ['F', 2, '사람의 활동으로 생태계가 망가진 사례에는 무엇이 있나요?'],
        ['C', 2, '망가진 생태계는 어떻게 다시 균형을 찾을까요?'],
        ['D', null, '생태계를 지키기 위해 개발을 멈추어야 할까요?'],
        ['D', null, '사람이 특정 생물을 일부러 늘리거나 줄여도 될까요?'],
      ],
      kud: {
        know: ['생태계를 이루는 생물 요소와 비생물 요소', '먹이사슬과 먹이그물'],
        do: ['생태계 구성 요소를 분류하기', '먹이그물 모형으로 관계 표현하기', '생태계 보전 방법을 토의하기'],
      },
      grasps: {
        goal: '우리 학교의 작은 생태계를 지키는 방법을 제안하고 실천해요.',
        role: '학교 생태 지킴이 위원',
        audience: '전교 학생과 선생님',
        situation: '학교 화단에 쓰레기가 늘고 곤충이 줄었다는 소식이 들려요. 화단 생태계를 되살릴 방법이 필요해요.',
        product: '화단 먹이그물 안내판과 「생태계 지킴 약속」 제안서',
        standards: '먹이그물로 생물 사이의 관계를 정확히 나타냈나요? 환경 변화와 생물의 관계를 근거로 설명했나요? 실천할 수 있는 제안인가요?',
      },
      lessons: {
        intro: { hours: '1', routines: ['stw'], activities: '학교 화단 사진(또는 직접 관찰)을 보고 보기-생각-궁금, 궁금해요 벽 만들기' },
        explore: { hours: '5', routines: ['gsce', 'mmyst'], activities: '생태계 구성 요소 분류, 먹이사슬 카드 놀이, 먹이그물 모형 만들기, 환경 변화 사례 조사' },
        generalize: { hours: '1', routines: ['cec'], activities: '문장 퍼즐로 핵심 문장 만들기, 다른 생태계(바다·숲)에 적용해 보기' },
        transfer: { hours: '2', routines: ['compass'], activities: 'GRASPS 과제: 화단 먹이그물 안내판과 지킴 약속 제안서 만들기' },
        wrap: { hours: '1', routines: ['used'], activities: '전에는…이제는…, 실천 다짐 나누기' },
      },
    },
    {
      title: '모두의 인권, 함께 지키는 법', grade: '6학년', subjects: '사회', hours: '12', period: '1학기',
      blurb: '일상 속 인권 사례와 법의 역할을 살펴보며 「책임」 렌즈로 권리와 책임의 관계를 탐구해요.',
      theme: '우리가 조직하는 방식', learner: ['원칙을 지키는 사람', '배려하는 사람', '열린 마음을 가진 사람'],
      standards: [
        { code: '[6사03-01]', text: '일상 사례에서 법의 의미와 역할을 이해하고, 헌법에 규정된 인권이 일상생활에서 구현되는 사례를 조사하여 인권 친화적 태도를 기른다.', subject: '사회', gradeBand: '5~6' },
        { code: '[6사03-02]', text: '일상생활에서 인권이 침해되는 사례를 찾아 그 해결 방안을 탐색하고, 인권을 보호하는 활동에 참여한다.', subject: '사회', gradeBand: '5~6' },
      ],
      coreIdeas: [],
      know: ['법의 의미와 역할', '인권의 의미', '헌법상 인권의 내용', '인권 침해 문제의 해결'],
      doSkills: ['법적 문제 관련 정보를 수집⋅분석하기', '인권 침해 문제를 합리적으로 해결하기'],
      values: ['권리와 책임의 조화', '인권 친화적 태도', '시민으로서의 준법 태도'],
      keywords: ['인권', '법', '권리', '책임', '존중', '공동체', '참여'],
      lens: '책임', lensQuestion: '모두의 인권을 지키기 위한 우리의 책임은 무엇일까요?',
      unitQuestion: '모든 사람의 인권은 어떻게 지켜질까?',
      gens: [
        '법은 사람들의 권리를 지키고 공동체의 질서를 유지한다.',
        '인권은 서로의 권리를 존중하는 구성원의 책임으로 지켜진다.',
        '시민의 관심과 참여는 인권 침해를 줄이고 법과 제도를 바꾼다.',
      ],
      questions: [
        ['F', 0, '우리 생활 속에서 법이 적용되는 사례에는 무엇이 있나요?'],
        ['F', 0, '헌법에는 어떤 권리가 적혀 있나요?'],
        ['C', 0, '법이 없다면 공동체에는 어떤 일이 생길까요?'],
        ['C', 1, '나의 권리와 다른 사람의 권리가 부딪칠 때 어떻게 해야 할까요?'],
        ['F', 1, '학교에서 인권이 지켜지지 않는 경우에는 어떤 것이 있나요?'],
        ['C', 1, '권리와 책임은 왜 함께 가야 할까요?'],
        ['F', 2, '인권을 지키기 위해 활동하는 기관과 단체에는 어떤 곳이 있나요?'],
        ['C', 2, '시민의 참여는 어떻게 법과 제도를 바꿀까요?'],
        ['D', null, '모두의 안전을 위해 개인의 자유를 제한해도 될까요?'],
        ['D', null, '규칙을 어긴 친구를 다른 사람 앞에서 알려도 될까요?'],
        ['D', null, '어린이에게도 어른과 똑같은 권리가 있어야 할까요?'],
      ],
      kud: {
        know: ['법의 의미와 역할', '헌법에 담긴 인권의 내용', '인권 침해 사례와 해결 방법'],
        do: ['인권 관련 자료를 모으고 분석하기', '인권 침해 문제의 해결 방안을 토의하기'],
      },
      grasps: {
        goal: '우리 학교의 인권 문제를 찾아 해결 방안을 제안해요.',
        role: '학교 인권 지킴이 모둠',
        audience: '학생 자치회와 학교 구성원',
        situation: '학생 자치회에서 「모두가 존중받는 학교」 캠페인을 열어요. 실제로 바꿀 수 있는 제안을 모으고 있어요.',
        product: '인권 문제 분석 카드와 해결 제안 발표(포스터 또는 짧은 영상)',
        standards: '권리와 책임의 관계로 문제를 설명했나요? 근거 자료를 썼나요? 다른 관점을 존중하며 제안했나요?',
      },
      lessons: {
        intro: { hours: '1', routines: ['tpe'], activities: '「이것도 인권일까?」 사진 보고 생각-퍼즐-탐구, 단원 질문 만나기' },
        explore: { hours: '5', routines: ['circle', 'chalk'], activities: '생활 속 법 찾기, 헌법 속 권리 조사, 인권 침해 사례 분석, 관점의 원으로 여러 입장 살피기' },
        generalize: { hours: '2', routines: ['headline', 'cec'], activities: '사례를 묶어 핵심 문장 만들기, 논쟁 질문 토론' },
        transfer: { hours: '3', routines: ['compass'], activities: 'GRASPS 과제: 학교 인권 문제 해결 제안 준비와 발표' },
        wrap: { hours: '1', routines: ['used'], activities: '전에는…이제는…, 인권 실천 다짐' },
      },
    },
  ];

  function build(raw) {
    const u = normalizeUnit({});
    const C = curriculum();
    Object.assign(u, {
      title: raw.title, grade: raw.grade, subjects: raw.subjects, hours: raw.hours, period: raw.period, theme: raw.theme, learner: raw.learner.slice(),
      note: '예시 단원이에요. 핵심 문장·질문·과제는 예시이니 학급에 맞게 고쳐 쓰세요.', example: true,
      coreIdeas: raw.coreIdeas.slice(), know: raw.know.slice(), doSkills: raw.doSkills.slice(), values: raw.values.slice(),
      keywords: raw.keywords.slice(), lens: raw.lens, lensQuestion: raw.lensQuestion, unitQuestion: raw.unitQuestion,
    });
    u.standards = raw.standards.map((s) => {
      const off = C ? findStandard(s.code) : null;
      if (off) return { code: off.code, text: off.text, subject: off.subject, gradeBand: off.gradeBand, verified: true };
      // 자료 파일이 없으면 원문에서 옮겨 둔 문장을 그대로 써요. 자료 파일이 있는데 코드가 없으면 「확인 필요」로 표시해요.
      return { ...s, verified: !C };
    });
    if (!u.coreIdeas.length && C) {
      const codes = u.standards.map((s) => s.code.replace(/[\[\]\s]/g, ''));
      window.CI.subjectEntries().forEach((s) => { if ((s.standards || []).some((st) => codes.includes(String(st.code).replace(/[\[\]\s]/g, '')))) (s.coreIdeas || []).forEach((c) => { if (!u.coreIdeas.includes(c)) u.coreIdeas.push(c); }); });
    }
    u.gens = raw.gens.map((t) => ({ id: uid('g'), text: t }));
    u.questions = raw.questions.map(([type, gi, text]) => ({ id: uid('q'), type, text, genId: gi === null ? null : u.gens[gi].id }));
    u.kud = { know: raw.kud.know.slice(), do: raw.kud.do.slice(), understand: raw.gens.slice() };
    u.grasps = Object.assign(u.grasps, raw.grasps, {
      levels: ['매우 잘함', '잘함', '보통', '노력 필요'],
      rubric: [
        { name: '개념 이해와 적용', cells: ['핵심 문장을 새 상황에 정확히 적용하고 까닭을 자세히 설명해요.', '핵심 문장을 새 상황에 적용해 설명해요.', '핵심 개념을 쓰지만 관계 설명이 부족해요.', '도움을 받아 핵심 개념을 말해요.'] },
        { name: '근거 활용', cells: ['믿을 만한 자료 여러 개를 골라 주장과 잘 이어요.', '자료를 근거로 써요.', '자료를 쓰지만 주장과 잘 이어지지 않아요.', '근거 없이 주장해요.'] },
        { name: '결과물과 소통', cells: ['청중에 맞게 짜임새 있고 창의적으로 표현해요.', '청중에 맞게 알기 쉽게 표현해요.', '내용은 있지만 전달이 어려워요.', '결과물을 완성하지 못했어요.'] },
      ],
    });
    const phases = {};
    Object.entries(raw.lessons).forEach(([k, v]) => { phases[k] = { hours: v.hours, routines: v.routines.slice(), activities: v.activities, questions: [] }; });
    const byType = (t) => u.questions.filter((q) => q.type === t).map((q) => q.id);
    phases.intro.questions = byType('C').slice(0, 1);
    phases.explore.questions = byType('F');
    phases.generalize.questions = byType('C');
    phases.transfer.questions = byType('D');
    u.lessons = { total: raw.hours, phases };
    return u;
  }

  window.CI_EXAMPLES = {
    list: () => RAW.map((r, i) => Object.assign(build(r), { blurb: RAW[i].blurb })),
    make: (i) => { const u = build(RAW[i]); u.id = uid('u'); u.createdAt = u.updatedAt = Date.now(); return u; },
  };
})();
