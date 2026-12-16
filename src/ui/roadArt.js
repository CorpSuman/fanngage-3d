// Looping 3D infographics for the Why FanNgage roadmap, one per stop, shown opposite the hovered stop.
// Pure HTML + CSS 3D (preserve-3d) so they can sit above the ink wash, which covers the WebGL canvas.
// Each scene is an isometric floor (.a3__floor) holding cuboids, plates and billboards; animated in site.css.
// Decoration only (aria-hidden); no figures are invented.

// a cuboid standing on the floor: footprint x, y, w, d (px) and height h; `c` picks the colour (blue | fg | soft)
const box = ({ x, y, w, d, h, c = 'blue', cls = '', style = '' }) => `
  <div class="a3__box a3--${c} ${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:${d}px;--h:${h}px;${style}">
    <i class="t"></i><i class="n" style="height:${h}px"></i><i class="s" style="height:${h}px"></i><i class="e" style="width:${h}px"></i><i class="w" style="width:${h}px"></i>
  </div>`;
// a flat plate lying at height z
const plate = ({ x, y, w, d, z = 0, c = 'soft', cls = '', inner = '', style = '' }) =>
  `<div class="a3__plate a3--${c} ${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:${d}px;--z:${z}px;${style}">${inner}</div>`;
// something that always faces the viewer (a ball, a coin), standing at x, y, height z
const board = ({ x, y, z = 0, cls = '', inner = '', style = '' }) =>
  `<div class="a3__board ${cls}" style="left:${x}px;top:${y}px;--z:${z}px;${style}"><div class="a3__face">${inner}</div></div>`;

const MARK = '<svg viewBox="0 0 108 60"><path d="M43.433 60H15.6949L23.8088 33.3187L9.15527 22.6665H54.7872L43.433 60Z"/><path d="M87.3324 0C100.703 0 110.268 12.9938 106.359 25.848L95.9715 60H68.2342L78.7083 25.56C79.7505 22.1325 77.1991 18.6667 73.6337 18.6667H27.4646L0 0H87.3324Z"/></svg>';
const GLYPH = {
  football: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18"/><path d="M24 15l7 5-3 8h-8l-3-8z"/><path d="M24 6v9M31 20l9-3M28 28l5 8M20 28l-5 8M17 20l-9-3"/></svg>',
  basketball: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18"/><path d="M6 24h36M24 6v36M11 11c6 6 6 20 0 26M37 11c-6 6-6 20 0 26"/></svg>',
  cricket: '<svg viewBox="0 0 48 48"><path d="M30 6l6 6-18 18-6-6z"/><path d="M12 30l-6 6 4 4 6-6"/><circle cx="36" cy="36" r="5"/></svg>',
  hockey: '<svg viewBox="0 0 48 48"><path d="M30 6l-14 28c-1 3 1 6 4 6h14"/><ellipse cx="14" cy="38" rx="6" ry="3"/></svg>',
};

const SCENES = [
  // 01 Flexible Plans: three plan tiers rise in turn; a one-time ticket flips above them
  () => `
    ${plate({ x: 20, y: 20, w: 220, d: 220, c: 'grid' })}
    ${box({ x: 40, y: 120, w: 50, d: 70, h: 50, c: 'soft', cls: 'a3-grow', style: 'animation-delay:0s' })}
    ${box({ x: 105, y: 100, w: 50, d: 70, h: 90, c: 'fg', cls: 'a3-grow', style: 'animation-delay:.4s' })}
    ${box({ x: 170, y: 80, w: 50, d: 70, h: 130, c: 'blue', cls: 'a3-grow', style: 'animation-delay:.8s' })}
    ${board({ x: 70, y: 60, z: 150, cls: 'a3-flip', inner: '<span class="a3__ticket">ONE-TIME</span>' })}
    ${board({ x: 190, y: 40, z: 190, cls: 'a3-float', inner: '<span class="a3__ticket a3__ticket--blue">MONTHLY</span>' })}`,
  // 02 Ongoing Support: updates orbit a core while a pulse ring spreads on the floor
  () => `
    ${plate({ x: 20, y: 20, w: 220, d: 220, c: 'grid' })}
    <div class="a3__ring a3-pulse"></div><div class="a3__ring a3-pulse" style="animation-delay:1.2s"></div>
    ${box({ x: 105, y: 105, w: 50, d: 50, h: 70, c: 'blue', cls: 'a3-bob' })}
    <div class="a3__orbit a3-spin">
      ${Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return box({ x: 122 + Math.cos(a) * 92, y: 122 + Math.sin(a) * 92, w: 16, d: 16, h: 16, c: i % 2 ? 'fg' : 'soft' }); }).join('')}
    </div>
    ${board({ x: 130, y: 130, z: 120, cls: 'a3-float', inner: '<span class="a3__ticket a3__ticket--blue">v2.4 ↑</span>' })}`,
  // 03 Custom Branding: logo, colour and layout layers part and merge into one club app
  () => `
    ${plate({ x: 55, y: 55, w: 150, d: 150, z: 0, c: 'grid', cls: 'a3-layer', style: '--to:0px' })}
    ${plate({ x: 55, y: 55, w: 150, d: 150, z: 14, c: 'soft', cls: 'a3-layer', style: '--to:60px', inner: '<span class="a3__bars"></span>' })}
    ${plate({ x: 55, y: 55, w: 150, d: 150, z: 28, c: 'blue', cls: 'a3-layer', style: '--to:120px' })}
    ${plate({ x: 80, y: 80, w: 100, d: 100, z: 42, c: 'clear', cls: 'a3-layer a3__logo', style: '--to:180px', inner: MARK })}`,
  // 04 Sports Expertise: a pitch where the ball is passed between players
  () => `
    ${plate({ x: 10, y: 40, w: 240, d: 180, c: 'pitch', inner: '<i class="a3__mid"></i><i class="a3__circle"></i><i class="a3__box18 l"></i><i class="a3__box18 r"></i>' })}
    ${[[50, 80], [50, 170], [120, 120], [180, 70], [190, 175], [225, 125]].map(([x, y], i) => box({ x, y, w: 12, d: 12, h: 30, c: i < 3 ? 'blue' : 'fg' })).join('')}
    ${board({ x: 0, y: 0, z: 0, cls: 'a3-pass', inner: '<i class="a3__ball"></i>' })}`,
  // 05 Revenue-Driven: revenue streams rise as bars while coins float up
  () => `
    ${plate({ x: 20, y: 20, w: 220, d: 220, c: 'grid' })}
    ${['soft', 'fg', 'soft', 'blue'].map((c, i) => box({ x: 40 + i * 48, y: 150 - i * 30, w: 34, d: 34, h: 40 + i * 34, c, cls: 'a3-grow', style: `animation-delay:${i * 0.3}s` })).join('')}
    ${[0, 1, 2].map((i) => board({ x: 70 + i * 60, y: 120 - i * 20, z: 60, cls: 'a3-coin', inner: '<i class="a3__coin">$</i>', style: `animation-delay:${i * 0.8}s` })).join('')}`,
  // 06 Data Insights: a live dashboard: a chart panel draws, a donut turns, bars tick
  () => `
    ${plate({ x: 20, y: 20, w: 220, d: 220, c: 'grid' })}
    <div class="a3__panel"><svg viewBox="0 0 160 100"><path class="a3-line" d="M8 82 C30 80 34 52 54 56 S82 30 100 42 S130 14 152 18" pathLength="1"/><path d="M8 92H152" class="a3__axis"/></svg></div>
    <div class="a3__donut a3-spin-slow"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" class="a3__donut-bg"/><circle cx="20" cy="20" r="14" class="a3__donut-fg" pathLength="100"/></svg></div>
    ${[0, 1, 2, 3].map((i) => box({ x: 150 + (i % 2) * 34, y: 150 + Math.floor(i / 2) * 34, w: 22, d: 22, h: 24 + i * 14, c: i === 3 ? 'blue' : 'soft', cls: 'a3-tick', style: `animation-delay:${i * 0.25}s` })).join('')}`,
  // 07 Multi-Sport Ready: one platform cube turning through the sports on its faces
  () => `
    ${plate({ x: 20, y: 20, w: 220, d: 220, c: 'grid' })}
    <div class="a3__ring a3-pulse" style="animation-duration:3.2s"></div>
    <div class="a3__cube a3-turn">
      <i class="t">${MARK}</i><i class="n">${GLYPH.football}</i><i class="s">${GLYPH.basketball}</i><i class="e">${GLYPH.cricket}</i><i class="w">${GLYPH.hockey}</i>
    </div>`,
];

export const roadArt = (i) => `<div class="a3"><div class="a3__floor">${SCENES[i] ? SCENES[i]() : ''}</div></div>`;
