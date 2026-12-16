// Inline SVG artwork (animated with CSS in site.css): the challenge infographics, the looping motion icons of the
// solutions, and the small UI icons of the platform buttons. Strokes use currentColor so both themes work; the accent
// is Ngage Blue (var(--blue)). No figures are invented: the graphics show the idea, not data.

const NODE_RING = (n, r, cx = 200, cy = 200) => Array.from({ length: n }, (_, i) => {
  const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
});

// one group per challenge (index 0..7) plus the overview (-1), stacked; .is-on shows one
export function challengeGraphic() {
  const ring = NODE_RING(8, 138);
  const overview = `
    <g class="ig is-on" data-ig="-1">
      ${ring.map(([x, y], i) => `<line class="ig-flicker" style="animation-delay:${i * 0.35}s" x1="200" y1="200" x2="${x}" y2="${y}" stroke-dasharray="4 7"/>`).join('')}
      <circle cx="200" cy="200" r="38" class="ig-accent-fill"/>
      <text x="200" y="205" class="ig-label ig-label--on" text-anchor="middle">CLUB</text>
      ${ring.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="10" class="ig-node"/><text x="${200 + (x - 200) * 1.2}" y="${204 + (y - 200) * 1.2}" class="ig-label" text-anchor="middle">${String(i + 1).padStart(2, '0')}</text>`).join('')}
    </g>`;

  const feed = Array.from({ length: 8 }, (_, i) => `<rect x="160" y="${92 + i * 30}" width="80" height="20" rx="4" class="ig-soft"/>`).join('');
  const g0 = `
    <g class="ig" data-ig="0">
      <defs><clipPath id="ig-phone"><rect x="152" y="80" width="96" height="190" rx="12"/></clipPath></defs>
      <rect x="146" y="70" width="108" height="208" rx="18" class="ig-line"/>
      <g clip-path="url(#ig-phone)"><g class="ig-scroll">${feed}${feed}</g></g>
      <text x="200" y="314" class="ig-label" text-anchor="middle">ENGAGEMENT</text>
      <rect x="100" y="326" width="200" height="8" rx="4" class="ig-soft"/>
      <rect x="100" y="326" width="200" height="8" rx="4" class="ig-accent-fill ig-drain"/>
    </g>`;

  const fans3 = [[318, 110], [318, 200], [318, 290]];
  const g1 = `
    <g class="ig" data-ig="1">
      ${fans3.map(([x, y], i) => `
        <path id="ig-out${i}" d="M118 200 C 200 200, 230 ${y}, ${x - 14} ${y}" class="ig-line"/>
        <path d="M${x - 14} ${y + 10} C 230 ${y + 10}, 200 214, 118 214" class="ig-line ig-faint" stroke-dasharray="3 6"/>
        <circle r="5" class="ig-accent-fill"><animateMotion dur="1.8s" begin="${i * 0.45}s" repeatCount="indefinite"><mpath href="#ig-out${i}"/></animateMotion></circle>
        <circle cx="${x}" cy="${y}" r="13" class="ig-node"/>`).join('')}
      <circle cx="88" cy="200" r="32" class="ig-accent-fill"/>
      <text x="88" y="205" class="ig-label ig-label--on" text-anchor="middle">CLUB</text>
      <text x="318" y="335" class="ig-label" text-anchor="middle">FANS</text>
      <text x="200" y="350" class="ig-label ig-faint" text-anchor="middle">NO WAY BACK</text>
    </g>`;

  const g2 = `
    <g class="ig" data-ig="2">
      <line x1="140" y1="200" x2="262" y2="200" class="ig-line ig-fray"/>
      <circle cx="108" cy="200" r="32" class="ig-accent-fill"/>
      <text x="108" y="205" class="ig-label ig-label--on" text-anchor="middle">CLUB</text>
      <g class="ig-drift"><circle cx="268" cy="200" r="14" class="ig-node"/><text x="268" y="236" class="ig-label" text-anchor="middle">FAN</text></g>
      ${[120, 200, 280].map((y, i) => `<rect x="330" y="${y - 16}" width="32" height="32" rx="8" class="ig-line ig-pulse" style="animation-delay:${i * 0.5}s"/>`).join('')}
      <text x="346" y="330" class="ig-label" text-anchor="middle">OTHER</text>
      <text x="346" y="344" class="ig-label" text-anchor="middle">OPTIONS</text>
    </g>`;

  // engagement over a season: smooth peaks on matchdays, long quiet valleys between them (sampled, then drawn
  // as a Catmull-Rom spline so the curve has no corners)
  const PEAKS = [100, 220, 340], TOP = 100, LOW = 296;
  const level = (x) => LOW - 6 * Math.sin(x / 23) - PEAKS.reduce((s, p) => s + (LOW - TOP - 8) * Math.exp(-(((x - p) / 17) ** 2)), 0);
  const pts = [];
  for (let x = 40; x <= 360; x += 5) pts.push([x, level(x)]);
  const f = (n) => n.toFixed(1);
  let wave = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]];
    wave += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  const g3 = `
    <g class="ig" data-ig="3">
      <defs><linearGradient id="ig-season" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#007BFF" stop-opacity="0.42"/><stop offset="1" stop-color="#007BFF" stop-opacity="0"/></linearGradient></defs>
      ${[140, 180, 220, 260].map((y) => `<line x1="40" y1="${y}" x2="360" y2="${y}" class="ig-line ig-grid"/>`).join('')}
      <line x1="40" y1="${LOW + 8}" x2="360" y2="${LOW + 8}" class="ig-line ig-faint"/>
      <path d="${wave} L360 ${LOW + 8} L40 ${LOW + 8} Z" fill="url(#ig-season)" class="ig-area"/>
      <path d="${wave}" class="ig-accent ig-draw" pathLength="1"/>
      ${PEAKS.map((x, i) => `<circle cx="${x}" cy="${f(level(x))}" r="5" class="ig-accent-fill ig-peak"/><text x="${x}" y="332" class="ig-label" text-anchor="middle">MATCHDAY</text>`).join('')}
      <text x="160" y="282" class="ig-label ig-faint" text-anchor="middle">QUIET</text>
      <text x="280" y="282" class="ig-label ig-faint" text-anchor="middle">QUIET</text>
    </g>`;

  const g4 = `
    <g class="ig" data-ig="4">
      <line x1="70" y1="120" x2="330" y2="120" class="ig-line ig-faint" stroke-dasharray="5 6"/>
      <text x="330" y="108" class="ig-label ig-faint" text-anchor="end">POTENTIAL</text>
      ${['SPONSORS', 'MERCH', 'PASSES'].map((l, i) => `
        <rect x="${92 + i * 80}" y="120" width="56" height="200" rx="6" class="ig-soft"/>
        <rect x="${92 + i * 80}" y="120" width="56" height="200" rx="6" class="ig-accent-fill ig-bar" style="animation-delay:${i * 0.3}s"/>
        <text x="${120 + i * 80}" y="346" class="ig-label" text-anchor="middle">${l}</text>`).join('')}
    </g>`;

  const remote = [[106, 120], [112, 282], [298, 286], [312, 126]];
  const g5 = `
    <g class="ig" data-ig="5">
      <circle cx="200" cy="200" r="124" class="ig-line ig-faint"/>
      <ellipse cx="200" cy="200" rx="56" ry="124" class="ig-line ig-faint"/>
      <ellipse cx="200" cy="200" rx="124" ry="40" class="ig-line ig-faint"/>
      ${remote.map(([x, y], i) => `<path d="M228 172 Q ${(x + 228) / 2} ${Math.min(y, 172) - 50} ${x} ${y}" class="ig-line ig-flicker" stroke-dasharray="4 6" style="animation-delay:${i * 0.4}s"/><circle cx="${x}" cy="${y}" r="9" class="ig-node"/>`).join('')}
      <circle cx="228" cy="172" r="10" class="ig-accent-fill"/>
      <circle cx="228" cy="172" r="10" class="ig-accent ig-ping"/>
      <text x="228" y="150" class="ig-label" text-anchor="middle">HOME</text>
    </g>`;

  const apps = NODE_RING(6, 118);
  const g6 = `
    <g class="ig" data-ig="6">
      <circle cx="200" cy="200" r="34" class="ig-line ig-faint" stroke-dasharray="3 5"/>
      <text x="200" y="205" class="ig-label ig-faint" text-anchor="middle">ONE APP?</text>
      ${apps.map(([x, y], i) => `
        <line x1="200" y1="200" x2="${x}" y2="${y}" class="ig-line ig-flicker" stroke-dasharray="2 6" style="animation-delay:${i * 0.3}s"/>
        <g class="ig-scatter" style="--dx:${(x - 200) * 0.18}px;--dy:${(y - 200) * 0.18}px;animation-delay:${i * 0.2}s"><rect x="${x - 22}" y="${y - 22}" width="44" height="44" rx="11" class="ig-node"/></g>`).join('')}
      <text x="200" y="370" class="ig-label" text-anchor="middle">TICKETS · SOCIAL · FORUMS · SHOP</text>
    </g>`;

  const g7 = `
    <g class="ig" data-ig="7">
      <defs><filter id="ig-blur"><feGaussianBlur stdDeviation="5"/></filter></defs>
      <rect x="60" y="90" width="280" height="220" rx="12" class="ig-line"/>
      <g filter="url(#ig-blur)">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${88 + i * 40}" y="${290 - (40 + ((i * 53) % 120))}" width="24" height="${40 + ((i * 53) % 120)}" rx="3" class="ig-soft"/>`).join('')}</g>
      <text x="200" y="226" class="ig-q" text-anchor="middle">?</text>
      <g class="ig-scan"><circle cx="120" cy="160" r="26" class="ig-accent"/><line x1="139" y1="179" x2="160" y2="200" class="ig-accent"/></g>
    </g>`;

  return `<svg class="infographic__svg" viewBox="0 0 400 400" role="img" aria-hidden="true">${overview}${g0}${g1}${g2}${g3}${g4}${g5}${g6}${g7}</svg>`;
}

// looping motion icons for the six solutions (viewBox 160)
const MOTION = {
  phone: `
    <rect x="52" y="22" width="56" height="116" rx="12" class="mi-line"/>
    <rect x="70" y="30" width="20" height="4" rx="2" class="mi-fill"/>
    <g class="mi-drop" style="animation-delay:0s"><rect x="68" y="0" width="24" height="14" rx="3" class="mi-accent-fill"/></g>
    <g class="mi-drop" style="animation-delay:.6s"><circle cx="80" cy="6" r="7" class="mi-accent-fill"/></g>
    <g class="mi-drop" style="animation-delay:1.2s"><path d="M70 0 h20 l-4 14 h-12z" class="mi-accent-fill"/></g>
    <path d="M66 112 l9 9 l19 -19" class="mi-accent mi-check"/>`,
  handshake: `
    <circle cx="80" cy="80" r="56" class="mi-accent mi-ring"/>
    <circle cx="80" cy="80" r="56" class="mi-accent mi-ring" style="animation-delay:1s"/>
    <g class="mi-shake"><g transform="translate(32 32) scale(4)">
      <path d="m11 17 2 2a1 1 0 1 0 3-3" class="mi-line mi-thin"/>
      <path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4" class="mi-line mi-thin"/>
      <path d="m21 3 1 11h-2" class="mi-line mi-thin"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3" class="mi-line mi-thin"/><path d="M3 4h8" class="mi-line mi-thin"/>
    </g></g>`,
  people: (() => {
    const pts = [[80, 30], [130, 62], [118, 122], [42, 122], [30, 62]];
    return `<g class="mi-spin">${pts.map(([x, y], i) => pts.slice(i + 1).map(([x2, y2]) => `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" class="mi-line mi-faint"/>`).join('')).join('')}
      ${pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="9" class="${i === 0 ? 'mi-accent-fill' : 'mi-fill'} mi-pop" style="animation-delay:${i * 0.25}s"/>`).join('')}</g>
      <circle cx="80" cy="82" r="12" class="mi-accent-fill"/>`;
  })(),
  chart: `
    <line x1="22" y1="132" x2="138" y2="132" class="mi-line mi-faint"/>
    ${[0, 1, 2, 3].map((i) => `<rect x="${30 + i * 28}" y="40" width="18" height="92" rx="3" class="mi-accent-fill mi-grow" style="animation-delay:${i * 0.2}s"/>`).join('')}
    <path d="M28 100 L56 84 L84 92 L112 58 L134 44" class="mi-line mi-draw" pathLength="1"/>
    <circle cx="134" cy="44" r="6" class="mi-accent-fill mi-live"/>`,
  bolt: `
    <circle cx="80" cy="80" r="58" class="mi-line mi-faint" stroke-dasharray="2 9"/>
    <g class="mi-spin-slow">${NODE_RING(6, 58, 80, 80).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" class="mi-accent-fill"/>`).join('')}</g>
    <path class="mi-accent-fill mi-badge" d="M80 38 L91 64 L119 66 L97 84 L104 112 L80 97 L56 112 L63 84 L41 66 L69 64 Z"/>
    <text x="80" y="30" class="mi-plus" text-anchor="middle">+</text>`,
  search: `
    <rect x="26" y="40" width="108" height="72" rx="10" class="mi-line"/>
    <path d="M72 60 L94 76 L72 92 Z" class="mi-accent-fill mi-pulse"/>
    <line x1="26" y1="128" x2="134" y2="128" class="mi-line mi-faint"/>
    <line x1="26" y1="128" x2="134" y2="128" class="mi-accent mi-progress" pathLength="1"/>`,
};
export const motionIcon = (name) => `<svg class="motion-icon" viewBox="0 0 160 160" aria-hidden="true">${MOTION[name] || ''}</svg>`;

// 24px stroke icons for the platform buttons
const UI = {
  news: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/>',
  squad: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.9.3 5 2.6 5 5.8"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 9v11"/>',
  ticket: '<path d="M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 1 0-4V4H3z" transform="translate(0 2)"/><path d="M14 6v12" stroke-dasharray="2 2"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  // the challenges, one each (CHALLENGE_ICONS in page.js)
  megaphone: '<path d="M3 10v4h3l7 4V6L6 10z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
  heartbreak: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/><path d="M12 7.3l-1.5 3.7 3 2-1.5 3.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="15.5" cy="15.5" r="1.6"/>',
  coins: '<ellipse cx="9" cy="7" rx="5.5" ry="2.5"/><path d="M3.5 7v4c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5V7"/><path d="M9.5 16.3c.9.6 2.4 1 4 1 3 0 5.5-1.1 5.5-2.5v-4c0-1-1.3-1.9-3.3-2.3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z"/>',
  apps: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>',
  eyeoff: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 20L20 4"/>',
};
export const uiIcon = (name) => `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true">${UI[name] || ''}</svg>`;
