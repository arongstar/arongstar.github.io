/* 판단 엔진 — 3회차 판단 설계실(시뮬레이터)과 4회차 에이전트 조립실이 함께 쓴다 (전역 JUDGE)
 * 입력: { cls: 감지 결과 이름, conf: 확신도(0~100), repeat: 같은 결과가 이어진 횟수 }
 * 판단 순서: ① 확신도가 문턱보다 낮으면 「확신이 없을 때」 행동 ② 위에서부터 처음 맞는 규칙 ③ 아무 규칙도 안 맞으면 「그 밖에」 행동
 */
(function () {
  'use strict';
  const TOOLS = [
    { id: 'alert', name: '🔔 알림 보내기', desc: '보호자·관리자에게 알림 메시지' },
    { id: 'sound', name: '🔊 경고음 울리기', desc: '주변 사람에게 소리로 알리기' },
    { id: 'speak', name: '💬 말하기', desc: '스피커로 말 걸기' },
    { id: 'human', name: '🙋 사람에게 넘기기', desc: '사람이 직접 확인하고 결정' },
    { id: 'log', name: '📝 기록하기', desc: '나중에 확인하도록 기록만' },
    { id: 'watch', name: '👀 계속 지켜보기', desc: '아무것도 하지 않고 다시 감지' },
    { id: 'search', name: '🔍 검색하기', desc: '날씨·정보 찾아보기' },
    { id: 'calc', name: '🧮 계산하기', desc: '숫자 계산' },
  ];
  const byId = (id) => TOOLS.find((t) => t.id === id) || { id, name: id, desc: '' };

  function defaultDesign(classes) {
    const cls = classes && classes.length ? classes.slice() : ['연기', '맑은 하늘', '안개'];
    return {
      name: '', role: '', todo: '', never: '', unsure: '', tools: ['alert', 'human', 'watch'],
      classes: cls,
      thr: 40,
      unsureTool: 'human', unsureMsg: '확실하지 않아요. 사람이 확인해 주세요.',
      otherTool: 'watch', otherMsg: '',
      rules: [{ id: 'r1', cls: cls[0], minConf: 80, minRepeat: 2, tool: 'alert', msg: `「${cls[0]}」이(가) 감지됐어요! 확인해 주세요.` }],
    };
  }

  function decide(d, input) {
    const conf = Number(input.conf) || 0, repeat = Number(input.repeat) || 1;
    if (conf < d.thr) return { tool: d.unsureTool, msg: d.unsureMsg, rule: -1, why: `확신도 ${conf}% < 문턱 ${d.thr}% → 확신이 없을 때 행동` };
    for (let i = 0; i < d.rules.length; i++) {
      const r = d.rules[i];
      if ((r.cls === '*' || r.cls === input.cls) && conf >= r.minConf && repeat >= (r.minRepeat || 1)) {
        return { tool: r.tool, msg: r.msg, rule: i, why: `규칙 ${i + 1}번: 「${r.cls === '*' ? '무엇이든' : r.cls}」, 확신도 ${r.minConf}% 이상, ${r.minRepeat || 1}번 이상 연속` };
      }
    }
    return { tool: d.otherTool, msg: d.otherMsg, rule: -2, why: '맞는 규칙이 없음 → 그 밖의 경우 행동' };
  }

  function ruleText(r) {
    return `만약 감지 결과가 「${r.cls === '*' ? '무엇이든' : r.cls}」이고 확신도 ${r.minConf}% 이상이 ${r.minRepeat || 1}번 이어지면 → ${byId(r.tool).name}${r.msg ? ` "${r.msg}"` : ''}`;
  }

  window.JUDGE = { TOOLS, byId, defaultDesign, decide, ruleText };
})();
