// 규칙 찾기 도우미 — 늘어놓은 것에서 되풀이되는 묶음(반복 단위)을 찾아요.
// 같은 묶음이 두 번 이상 나와야 규칙으로 봐요. (마지막 묶음은 덜 끝나도 돼요: 🍎🍌🍎🍌🍎)

/** 가장 짧은 반복 묶음 길이 (없으면 0) */
export function period(seq) {
  const n = seq.length;
  for (let p = 1; p * 2 <= n; p++) {
    let ok = true;
    for (let i = p; i < n; i++) if (seq[i] !== seq[i % p]) { ok = false; break; }
    if (ok) return p;
  }
  return 0;
}

/**
 * analyze(['🍎','🍌','🍎','🍌']) →
 *  { kind: 'pattern', unit: ['🍎','🍌'], reps: 2, full: true, next: '🍎' }
 *  { kind: 'same' }      한 가지만 늘어놓았어요
 *  { kind: 'short' }     아직 너무 짧아요(4개 미만)
 *  { kind: 'broken', at, expect, unit }  앞에서는 규칙이 있었는데 at번째가 달라요
 *  { kind: 'none' }      아직 되풀이되는 묶음이 없어요
 */
export function analyze(seq) {
  const n = seq.length;
  if (n < 4) return { kind: 'short', n };
  const p = period(seq);
  if (p === 1) return { kind: 'same' };
  if (p > 1) return { kind: 'pattern', unit: seq.slice(0, p), reps: Math.floor(n / p), full: n % p === 0, next: seq[n % p] };
  // 앞부분에 규칙이 있었다면 어디서 어긋났는지 찾아요
  for (let m = n - 1; m >= 4; m--) {
    const q = period(seq.slice(0, m));
    if (q > 1) return { kind: 'broken', at: m, expect: seq[m % q], unit: seq.slice(0, q) };
  }
  return { kind: 'none' };
}
