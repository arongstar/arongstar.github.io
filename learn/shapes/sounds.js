// 동작 소리 — 👏 짝(손뼉), 🦶 쿵(발 구르기), 🙌 만세. 파일 없이 WebAudio로 만들어요.
import { isSoundOn, speak } from '../kit/kit.js';

let ctx = null;
const ac = () => { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };

function clap(t) {
  const a = ac(), len = 0.12;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * len), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.8;
  const g = a.createGain(); g.gain.value = 0.9;
  src.connect(f).connect(g).connect(a.destination); src.start(t);
}
function stomp(t) {
  const a = ac(), o = a.createOscillator(), g = a.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.22);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.32);
}
function hurray(t) {
  const a = ac();
  [523, 659, 784].forEach((fr, i) => {
    const o = a.createOscillator(), g = a.createGain();
    o.type = 'triangle'; o.frequency.value = fr;
    g.gain.setValueAtTime(0.0001, t + i * 0.06); g.gain.exponentialRampToValueAtTime(0.25, t + i * 0.06 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.06 + 0.25);
    o.connect(g).connect(a.destination); o.start(t + i * 0.06); o.stop(t + i * 0.06 + 0.3);
  });
}
const PLAY = { clap, '👏': clap, stomp, '🦶': stomp, hurray, '🙌': hurray };
export const hasSound = (id) => !!PLAY[id];

/** 동작 소리를 차례로 들려줘요. ids 중 null은 쉬기(빈칸) */
export function playSeq(ids, gap = 0.55) {
  if (!isSoundOn()) return;
  try {
    const a = ac(), t0 = a.currentTime + 0.05;
    ids.forEach((id, i) => { const f = PLAY[id]; if (f) f(t0 + i * gap); });
  } catch {}
}
/** 소리가 없는 것은 말로 읽어 줘요 */
export function playOrSay(ids, names) {
  if (ids.every((id) => hasSound(id) || id == null)) playSeq(ids);
  else speak(names.join(', '), { rate: 0.75 });
}
