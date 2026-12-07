// 직접 그린 그림(SVG) — 평면 모양, 입체 모양, 물건 그림
export const COLORS = {
  red: { fill: '#ff6b6b', name: '빨간색', short: '빨강' },
  yellow: { fill: '#ffd23f', name: '노란색', short: '노랑' },
  blue: { fill: '#4c8dff', name: '파란색', short: '파랑' },
  green: { fill: '#3cc78a', name: '초록색', short: '초록' },
  purple: { fill: '#a77bff', name: '보라색', short: '보라' },
  orange: { fill: '#ff9f43', name: '주황색', short: '주황' },
};
const LINE = '#2b3062';

export const FLAT = {
  sq: { sym: '□', name: '□ 모양', say: '네모 모양', grade2: '사각형' },
  tri: { sym: '△', name: '△ 모양', say: '세모 모양', grade2: '삼각형' },
  cir: { sym: '○', name: '○ 모양', say: '동그라미 모양', grade2: '원' },
};

/** 평면 모양 하나 (viewBox 0 0 100 100) */
export function flatPath(kind, fill, sw = 5) {
  if (kind === 'sq') return `<rect x="14" y="14" width="72" height="72" rx="3" fill="${fill}" stroke="${LINE}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  if (kind === 'tri') return `<polygon points="50,10 92,86 8,86" fill="${fill}" stroke="${LINE}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  return `<circle cx="50" cy="50" r="38" fill="${fill}" stroke="${LINE}" stroke-width="${sw}"/>`;
}
export function flatSvg(kind, color = 'blue', size = 60) {
  const f = COLORS[color]?.fill || color;
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}">${flatPath(kind, f)}</svg>`;
}

/** 입체 모양 (상자·둥근 기둥·공) viewBox 0 0 120 120 */
export const SOLID = {
  box: { name: '상자 모양', emoji: '📦' },
  cyl: { name: '둥근 기둥 모양', emoji: '🥫' },
  ball: { name: '공 모양', emoji: '⚽' },
};
export function solidSvg(kind, size = 90, tone = 0) {
  const pal = [['#ffb84d', '#ffd591', '#e0912a'], ['#6fb1ff', '#a9d0ff', '#3f86e0'], ['#ff8fa3', '#ffc2cd', '#e0607a']][tone % 3];
  let g = '';
  if (kind === 'box') {
    g = `<polygon points="20,42 78,42 78,104 20,104" fill="${pal[0]}" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="20,42 44,20 102,20 78,42" fill="${pal[1]}" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="78,42 102,20 102,82 78,104" fill="${pal[2]}" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/>`;
  } else if (kind === 'cyl') {
    g = `<path d="M24,30 L24,94 A36,13 0 0 0 96,94 L96,30" fill="${pal[0]}" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/>
      <ellipse cx="60" cy="30" rx="36" ry="13" fill="${pal[1]}" stroke="${LINE}" stroke-width="4"/>
      <path d="M84,40 L84,98" stroke="${pal[2]}" stroke-width="7" stroke-linecap="round" opacity=".7"/>`;
  } else {
    g = `<circle cx="60" cy="62" r="44" fill="${pal[0]}" stroke="${LINE}" stroke-width="4"/>
      <path d="M30,92 A44,44 0 0 0 104,62" fill="none" stroke="${pal[2]}" stroke-width="8" opacity=".55" stroke-linecap="round"/>
      <ellipse cx="44" cy="44" rx="12" ry="8" fill="#fff" opacity=".75" transform="rotate(-30 44 44)"/>`;
  }
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}">${g}</svg>`;
}

/* ── 물건 그림 (□ △ ○ 모양 찾기) viewBox 0 0 120 120 ── */
const S = (inner) => `<svg viewBox="0 0 120 120" width="100%" height="100%">${inner}</svg>`;
export const OBJECTS = [
  // □ 모양
  { id: 'frame', name: '액자', shape: 'sq', svg: S(`<rect x="16" y="16" width="88" height="88" rx="3" fill="#c98a4b" stroke="${LINE}" stroke-width="4"/><rect x="28" y="28" width="64" height="64" fill="#cfeaff" stroke="${LINE}" stroke-width="3"/><polygon points="30,90 52,58 68,76 78,64 90,90" fill="#5cc28a"/><circle cx="76" cy="44" r="7" fill="#ffd23f"/>`) },
  { id: 'window', name: '창문', shape: 'sq', svg: S(`<rect x="18" y="18" width="84" height="84" fill="#9fd8ff" stroke="${LINE}" stroke-width="6"/><path d="M60,18 V102 M18,60 H102" stroke="${LINE}" stroke-width="6"/><path d="M28,30 l14,-6 M68,30 l14,-6" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`) },
  { id: 'note', name: '공책', shape: 'sq', svg: S(`<rect x="26" y="12" width="70" height="96" rx="4" fill="#7ed3a4" stroke="${LINE}" stroke-width="4"/><rect x="40" y="30" width="44" height="20" rx="3" fill="#fff" stroke="${LINE}" stroke-width="3"/>${[22, 38, 54, 70, 86, 100].map((y) => `<circle cx="26" cy="${y}" r="4" fill="#fff" stroke="${LINE}" stroke-width="2.5"/>`).join('')}`) },
  { id: 'cal', name: '달력', shape: 'sq', svg: S(`<rect x="14" y="20" width="92" height="84" rx="4" fill="#fff" stroke="${LINE}" stroke-width="4"/><rect x="14" y="20" width="92" height="20" fill="#ff6b6b" stroke="${LINE}" stroke-width="4"/>${[0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4].map((c) => `<rect x="${22 + c * 16}" y="${48 + r * 13}" width="11" height="8" fill="#d9dbe8"/>`).join('')).join('')}<path d="M36,12 V28 M84,12 V28" stroke="${LINE}" stroke-width="5" stroke-linecap="round"/>`) },
  { id: 'tile', name: '색종이', shape: 'sq', svg: S(`<rect x="20" y="20" width="80" height="80" fill="#ffb3c7" stroke="${LINE}" stroke-width="4" transform="rotate(-6 60 60)"/><rect x="26" y="26" width="68" height="68" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 5" transform="rotate(-6 60 60)"/>`) },
  // △ 모양
  { id: 'gimbap', name: '삼각김밥', shape: 'tri', svg: S(`<path d="M60,14 Q66,14 70,22 L104,90 Q108,100 96,100 L24,100 Q12,100 16,90 L50,22 Q54,14 60,14 Z" fill="#fff" stroke="${LINE}" stroke-width="4"/><rect x="42" y="66" width="36" height="34" fill="#2f3b2f"/><circle cx="60" cy="48" r="4" fill="#ff6b6b"/>`) },
  { id: 'hanger', name: '옷걸이', shape: 'tri', svg: S(`<path d="M60,40 V30 A9,9 0 1 1 69,21" fill="none" stroke="${LINE}" stroke-width="5" stroke-linecap="round"/><polygon points="60,40 106,92 14,92" fill="none" stroke="#a0643a" stroke-width="7" stroke-linejoin="round"/>`) },
  { id: 'sign', name: '표지판', shape: 'tri', svg: S(`<polygon points="60,10 108,94 12,94" fill="#ffd23f" stroke="#e8423f" stroke-width="10" stroke-linejoin="round"/><polygon points="60,10 108,94 12,94" fill="none" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/><rect x="55" y="40" width="10" height="28" rx="4" fill="${LINE}"/><circle cx="60" cy="79" r="5.5" fill="${LINE}"/>`) },
  { id: 'triangle', name: '트라이앵글', shape: 'tri', svg: S(`<path d="M54,18 L100,98 H20 L48,49" fill="none" stroke="#9aa1b9" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><path d="M54,18 L54,6" stroke="${LINE}" stroke-width="3"/><path d="M78,112 L102,58" stroke="#c98a4b" stroke-width="5" stroke-linecap="round"/>`) },
  { id: 'flag', name: '삼각 깃발', shape: 'tri', svg: S(`<path d="M24,10 V112" stroke="#a0643a" stroke-width="6" stroke-linecap="round"/><polygon points="28,16 100,40 28,64" fill="#4c8dff" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/>`) },
  // ○ 모양
  { id: 'clock', name: '시계', shape: 'cir', svg: S(`<circle cx="60" cy="60" r="46" fill="#fff" stroke="${LINE}" stroke-width="6"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((k) => { const a = (k * Math.PI) / 6; return `<circle cx="${(60 + 37 * Math.sin(a)).toFixed(1)}" cy="${(60 - 37 * Math.cos(a)).toFixed(1)}" r="${k % 3 ? 2 : 3.5}" fill="${LINE}"/>`; }).join('')}<path d="M60,60 V34 M60,60 L78,68" stroke="${LINE}" stroke-width="5" stroke-linecap="round"/>`) },
  { id: 'coin', name: '동전', shape: 'cir', svg: S(`<circle cx="60" cy="60" r="44" fill="#ffd23f" stroke="${LINE}" stroke-width="4"/><circle cx="60" cy="60" r="33" fill="none" stroke="#e0a400" stroke-width="4"/><text x="60" y="72" text-anchor="middle" font-size="32" font-weight="800" fill="#b07d00" font-family="sans-serif">10</text>`) },
  { id: 'plate', name: '접시', shape: 'cir', svg: S(`<circle cx="60" cy="60" r="48" fill="#fff" stroke="${LINE}" stroke-width="4"/><circle cx="60" cy="60" r="32" fill="#eef3ff" stroke="#9aa1b9" stroke-width="3"/>`) },
  { id: 'button', name: '단추', shape: 'cir', svg: S(`<circle cx="60" cy="60" r="42" fill="#a77bff" stroke="${LINE}" stroke-width="4"/><circle cx="60" cy="60" r="30" fill="none" stroke="#7d55d6" stroke-width="3"/>${[[50, 50], [70, 50], [50, 70], [70, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff" stroke="${LINE}" stroke-width="2"/>`).join('')}`) },
  { id: 'wheel', name: '바퀴', shape: 'cir', svg: S(`<circle cx="60" cy="60" r="46" fill="#3d4258" stroke="${LINE}" stroke-width="4"/><circle cx="60" cy="60" r="24" fill="#c9ccdd" stroke="${LINE}" stroke-width="3"/><circle cx="60" cy="60" r="7" fill="${LINE}"/>`) },
];
