/**
 * The drawings, keyed by repository name. Each gets a 240x240 area on the right of the card and may
 * run off its edges. Without its animation, every scene has to look finished: that is what reduced motion shows.
 */
const r = (x, y, w, h, fill, rx = 0, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const c = (cx, cy, radius, fill, extra = '') => `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="${fill}" ${extra}/>`;
const f = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const s = (d, stroke, width = 4, extra = '') => `<path d="${d}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const g = (transform, body, extra = '') => `<g transform="${transform}" ${extra}>${body}</g>`;
const moving = (name, body) => `<g class="a ${name}">${body}</g>`;
const word = (x, y, px, value, fill, anchor = 'middle') => `<text x="${x}" y="${y}" class="d" font-size="${px}" fill="${fill}" text-anchor="${anchor}">${value}</text>`;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const cursor = (x, y, p) => g(`translate(${x} ${y})`, f('M0 0L0 30L8 23L13 35L20 32L15 20L25 19Z', p.hot, `stroke="${p.bg}" stroke-width="3" stroke-linejoin="round"`));

/** A desktop window: frame, title bar and three buttons. */
const frame = (x, y, w, h, p, { fill = p.sheet, bar = p.hi } = {}) =>
  `${r(x, y, w, h, fill, 8)}${f(`M${x} ${y + 20}V${y + 8}Q${x} ${y} ${x + 8} ${y}H${x + w - 8}Q${x + w} ${y} ${x + w} ${y + 8}V${y + 20}Z`, bar)}${range(3).map((i) => c(x + 12 + i * 11, y + 10, 3, p.bg)).join('')}`;

/** Isometric box: (x, y) on the floor, z up. */
const iso = (x, y, z) => `${(120 + (x - y) * 0.866).toFixed(1)} ${(196 + (x + y) * 0.5 - z).toFixed(1)}`;
const box = (x, y, z, w, d, h, [top, left, right]) =>
  f(`M${iso(x, y, z + h)}L${iso(x + w, y, z + h)}L${iso(x + w, y + d, z + h)}L${iso(x, y + d, z + h)}Z`, top)
  + f(`M${iso(x, y + d, z + h)}L${iso(x + w, y + d, z + h)}L${iso(x + w, y + d, z)}L${iso(x, y + d, z)}Z`, left)
  + f(`M${iso(x + w, y, z + h)}L${iso(x + w, y + d, z + h)}L${iso(x + w, y + d, z)}L${iso(x + w, y, z)}Z`, right);

const SEGMENTS = { a: [4, 0, 18, 5], b: [21, 4, 5, 19], c: [21, 27, 5, 19], d: [4, 45, 18, 5], e: [0, 27, 5, 19], f: [0, 4, 5, 19], g: [4, 22.5, 18, 5] };
const DIGITS = { C: 'adef', 0: 'abcdef', d: 'bcdeg', E: 'adefg' };

const KITSUNE = [
  '..H.........H..',
  '.HHH.......HHH.',
  '.HEHH.....HHEH.',
  '.HEEHHHHHHHEEH.',
  '.HHHHHHHHHHHHH.',
  '.HHHHHHHHHHHHH.',
  '.HHFHHFFFHHFHH.',
  '.HFFFFFFFFFFFH.',
  '.HFBBFFFFFBBFH.',
  '.HFBBFFFFFBBFH.',
  '.HEFFFFBFFFFEH.',
  '.HHFFFFFFFFFHH.',
  '.HH.FFFFFFF.HH.',
  '.H.RRWWWWWRR.H.',
  '...RRRWWWRRR...',
  '...RRRRWRRRR...',
];
const pixels = (map, size, colours) => map.map((row, y) => [...row].map((key, x) =>
  (colours[key] ? r(x * size, y * size, size + 0.4, size + 0.4, colours[key]) : '')).join('')).join('');

export const SCENES = {
  // The back row of a cinema. The film leader counts down while two seats are already chatting.
  'movie-explorer': (p) => ({
    art: `${f('M30 28L232 28L300 240L-40 240Z', p.mid, 'opacity=".35"')}${r(28, 26, 206, 112, p.sheet, 4)}
      ${s('M28 82H234M131 26V138', p.hi, 2)}${c(131, 82, 46, 'none', `stroke="${p.on}" stroke-width="3"`)}${c(131, 82, 38, 'none', `stroke="${p.on}" stroke-width="3"`)}
      <g class="hand">${s('M131 82V38', p.hot, 5)}</g>${word(131, 102, 54, '3', p.on)}
      ${range(4).map((i) => `${c(22 + i * 68, 176, 15, p.mid)}${r(-6 + i * 68, 190, 56, 60, p.mid, 14)}`).join('')}
      ${range(4).map((i) => `${c(-12 + i * 68, 206, 18, p.lo)}${r(-44 + i * 68, 222, 62, 60, p.lo, 14)}`).join('')}
      ${moving('say', f('M150 134H206Q214 134 214 142V160Q214 168 206 168H176L164 180V168H150Q142 168 142 160V142Q142 134 150 134Z', p.hot) + range(3).map((i) => c(164 + i * 14, 151, 4, p.sheet)).join(''))}
      ${f('M34 146H74Q81 146 81 153V166Q81 173 74 173H54L44 183V173H34Q27 173 27 166V153Q27 146 34 146Z', p.sun)}${s('M40 160H68', p.lo, 4)}`,
    css: '.hand{transform-origin:131px 82px;animation:hand 6s linear infinite}@keyframes hand{to{transform:rotate(360deg)}}.say{animation:say 6s ease-in-out infinite}@keyframes say{50%{transform:translateY(-4px)}}',
  }),

  // Curtains drawn back on the call to action.
  'movie-explorer-showcase': (p) => ({
    art: `${r(20, 30, 260, 176, p.lo)}${r(66, 74, 128, 84, p.sheet, 6)}${f('M118 98L118 134L148 116Z', p.on)}${r(66, 170, 128, 8, p.mid, 4)}${r(66, 170, 52, 8, p.sun, 4)}
      <g class="left">${f('M20 30H92Q84 120 46 206H20Z', p.hot)}${s('M42 40Q42 120 30 206M66 40Q62 120 38 206', p.ember, 4)}</g>
      <g class="right">${f('M250 30H170Q178 120 216 206H250Z', p.hot)}${s('M218 40Q218 120 232 206M194 40Q198 120 224 206', p.ember, 4)}</g>
      ${range(7).map((i) => c(32 + i * 34, 40, 17, p.ember)).join('')}${r(8, 14, 260, 26, p.sun, 4)}${r(-4, 206, 260, 14, p.mid, 3)}`,
    css: '.left{transform-origin:20px 0;animation:draw 9s ease-in-out infinite}.right{transform-origin:250px 0;animation:draw 9s ease-in-out infinite}@keyframes draw{50%{transform:scaleX(1.12)}}',
  }),

  // One sunrise across two monitors, unbroken by the gap between them.
  'macos-video-wallpaper': (p) => ({
    defs: '<clipPath id="screens"><rect x="8" y="76" width="112" height="78" rx="3"/><rect x="136" y="36" width="150" height="106" rx="3"/></clipPath>',
    art: `${r(2, 70, 124, 90, p.sheet, 7)}${r(130, 30, 162, 118, p.sheet, 7)}
      ${f('M52 160H76L82 188H46Z', p.hi)}${r(34, 186, 60, 7, p.hi, 3)}${f('M196 148H226L234 188H188Z', p.hi)}${r(172, 186, 78, 7, p.hi, 3)}
      <g clip-path="url(#screens)">${r(0, 30, 300, 140, p.mid)}${r(0, 96, 300, 60, '#B5506A', 0, 'opacity=".55"')}<g class="rise">${c(128, 104, 46, p.hot)}${c(128, 104, 34, p.sun)}</g>
      ${f('M-10 134Q40 96 92 122T190 112T300 104V170H-10Z', '#3D2F73')}${f('M-10 152Q60 122 120 142T240 126T300 132V170H-10Z', p.lo)}</g>
      ${word(212, 74, 30, '9:41', p.sheet)}`,
    css: '.rise{animation:rise 12s ease-in-out infinite}@keyframes rise{50%{transform:translateY(-14px)}}',
  }),

  // A chip under its own menu bar reading. Warmer cores are busier.
  iStats: (p) => {
    const heat = [p.hot, p.sun, p.hot, p.hi];
    const pins = range(6).map((i) => r(63 + i * 21, 66, 9, 156, p.hi, 2) + r(42, 87 + i * 21, 156, 9, p.hi, 2)).join('');
    return {
      art: `${r(-6, 22, 260, 28, p.mid, 6)}${range(6).map((i) => r(12 + i * 8, 44 - [8, 14, 11, 17, 9, 13][i], 5, [8, 14, 11, 17, 9, 13][i], i === 3 ? p.hot : p.sheet, 1)).join('')}${word(98, 43, 19, '42%', p.sheet)}${s('M136 40L144 32L152 36L162 28', p.sun, 3)}${word(196, 43, 19, 'Fine', p.sheet)}
        ${pins}${r(50, 74, 140, 140, p.sheet, 10)}${r(62, 86, 116, 116, p.on, 5)}
        ${range(4).map((i) => r(70 + (i % 2) * 53, 94 + Math.floor(i / 2) * 36, 47, 30, heat[i], 4, `class="core" style="animation-delay:${-i * 1.7}s"`)).join('')}
        ${range(4).map((i) => r(70 + i * 26.5, 168, 20.5, 26, p.mid, 3)).join('')}`,
      css: '.core{animation:core 7s ease-in-out infinite}@keyframes core{50%{opacity:.55}}',
    };
  },

  // The tray hanging under the chevron holds everything the bar no longer shows.
  MacMenu: (p) => {
    const icon = [
      (fill) => c(0, 0, 9, fill), (fill) => r(-9, -9, 18, 18, fill, 4), (fill) => f('M0 -10L10 8H-10Z', fill),
      (fill) => s('M-9 -2Q0 -11 9 -2M-4 4Q0 0 4 4', fill, 4), (fill) => r(-10, -6, 20, 12, fill, 3), (fill) => f('M-2 -11L8 -2H2L4 11L-8 1H-1Z', fill),
    ];
    return {
      art: `${r(-6, 44, 260, 38, p.sheet, 8)}${r(56, 48, 34, 30, p.hot, 7)}${s('M69 58L77 66L85 58', p.sheet, 0)}${s('M66 60L73 67L80 60', p.sheet, 4)}${g('translate(24 63)', icon[0](p.on))}
        ${word(222, 70, 19, '9:41', p.on)}${g('translate(120 63)', icon[3](p.on))}${g('translate(158 63)', icon[4](p.on))}
        ${f('M73 86L86 102H60Z', p.mid)}${r(34, 100, 160, 104, p.mid, 12)}
        ${range(6).map((i) => `${r(48 + (i % 3) * 46, 114 + Math.floor(i / 3) * 42, 38, 34, p.bg, 7)}${g(`translate(${67 + (i % 3) * 46} ${131 + Math.floor(i / 3) * 42})`, i === 4 ? moving('tuck', icon[i](p.sun)) : icon[i](p.hi))}`).join('')}`,
      css: '.tuck{animation:tuck 7s ease-in-out infinite}@keyframes tuck{0%,60%,100%{transform:none}75%{transform:translateY(-5px)}}',
    };
  },

  // A receipt under the scanner.
  'financial-management': (p) => ({
    art: `${g('rotate(5 130 120)', `${f(`M62 18H198V204${range(8).map((i) => `L${189.5 - i * 17} ${i % 2 ? 204 : 216}`).join('')}L62 204Z`, p.sheet)}
      ${r(100, 34, 60, 10, p.on, 3)}${range(4).map((i) => r(78, 64 + i * 22, [58, 44, 66, 38][i], 7, p.hi, 3) + r(158, 64 + i * 22, 24, 7, p.on, 3)).join('')}
      ${s('M78 156H182', p.on, 2, 'stroke-dasharray="4 6"')}${word(78, 188, 24, 'TOTAL', p.on, 'start')}${r(136, 168, 48, 24, p.hot, 5)}`)}
      ${s('M36 52V30H58M206 30H228V52M36 188V210H58M228 188V210H206', p.sun, 5)}
      <g class="scan">${r(28, 108, 208, 26, p.hot, 0, 'opacity=".22"')}${r(28, 132, 208, 4, p.hot, 2)}</g>`,
    css: '.scan{animation:scan 7s ease-in-out infinite}@keyframes scan{0%,100%{transform:translateY(-62px)}50%{transform:translateY(52px)}}',
  }),

  // A cutaway of the building, boss on the top floor.
  'Dashboard-N8N-tasks': (p) => {
    const slab = [p.hi, p.mid, p.lo];
    const desk = [p.sheet, p.hi, p.mid];
    const person = (x, y, z, fill) => {
      const [px, py] = iso(x, y, z).split(' ').map(Number);
      return `${r(px - 6, py - 22, 12, 22, fill, 6)}${c(px, py - 28, 7, '#FFD9BD')}`;
    };
    const level = (z, staff) => `${f(`M${iso(0, 0, z)}L${iso(110, 0, z)}L${iso(110, 0, z + 50)}L${iso(0, 0, z + 50)}Z`, p.mid)}${f(`M${iso(0, 0, z)}L${iso(0, 110, z)}L${iso(0, 110, z + 50)}L${iso(0, 0, z + 50)}Z`, p.lo)}
      ${range(2).map((i) => f(`M${iso(18 + i * 44, 0, z + 18)}L${iso(48 + i * 44, 0, z + 18)}L${iso(48 + i * 44, 0, z + 40)}L${iso(18 + i * 44, 0, z + 40)}Z`, p.sun, 'opacity=".85"')).join('')}
      ${box(0, 0, z - 7, 110, 110, 7, slab)}${staff}`;
    return {
      art: g('translate(26 0) scale(.77)', `${level(2, `${person(26, 30, 2, p.hot)}${box(34, 22, 2, 34, 18, 13, desk)}${person(24, 76, 2, p.sheet)}${box(32, 68, 2, 34, 18, 13, desk)}<g class="walk">${person(88, 66, 2, p.sun)}</g>`)}
        ${level(64, `${person(24, 34, 64, p.sun)}${box(32, 26, 64, 34, 18, 13, desk)}${person(84, 44, 64, p.sheet)}${person(66, 84, 64, p.hot)}`)}
        ${level(126, `${person(38, 42, 126, p.sheet)}${box(46, 26, 126, 20, 46, 14, [p.hot, p.ember, p.ember])}`)}`),
      css: '.walk{animation:walk 9s ease-in-out infinite}@keyframes walk{50%{transform:translate(-26px,15px)}}',
    };
  },

  // Three shopfronts, one conversation, and the owner's tick on the phone.
  shopdesk: (p) => {
    const front = (x, a, b) => `${r(x + 5, 52, 58, 44, p.mid, 3)}${r(x + 12, 62, 20, 34, p.lo, 2)}${r(x + 38, 62, 18, 16, p.sun, 2)}${range(4).map((i) => f(`M${x + i * 17} 28H${x + 17 + i * 17}V50A8.5 8.5 0 0 1 ${x + i * 17} 50Z`, i % 2 ? b : a)).join('')}`;
    return {
      art: `${front(6, p.hot, p.sheet)}${front(84, p.sun, p.sheet)}${front(162, p.hi, p.sheet)}
        ${s('M40 98V112H118V126M118 98V126M196 98V112H118', p.hi, 4)}
        ${f('M22 126H160Q172 126 172 138V186Q172 198 160 198H62L40 218V198H22Q10 198 10 186V138Q10 126 22 126Z', p.sheet)}
        ${r(26, 142, 92, 8, p.hi, 4)}${r(26, 157, 66, 8, p.hi, 4)}${r(26, 174, 112, 12, p.on, 6)}
        ${r(162, 136, 62, 100, p.bg, 14)}${r(167, 141, 52, 90, p.lo, 10)}${moving('ok', c(193, 182, 19, p.hot) + s('M184 182L191 189L203 175', p.sheet, 5))}`,
      css: '.ok{animation:ok 6s ease-in-out infinite}@keyframes ok{0%,70%,100%{transform:scale(1)}80%{transform:scale(1.14)}}',
    };
  },

  // An open journal: a screen sketched on the left page, the thought it left on the right.
  animeLog: (p) => ({
    art: `${f('M8 60Q66 40 124 62Q182 40 240 60V204Q182 184 124 206Q66 184 8 204Z', p.mid)}
      ${f('M16 50Q70 32 124 54V196Q70 174 16 192Z', p.sheet)}${f('M232 50Q178 32 124 54V196Q178 174 232 192Z', '#E4E0D6')}
      ${g('rotate(-2 70 90)', `${r(34, 62, 72, 52, p.on, 5)}${c(80, 84, 12, p.sun)}${f('M34 114V104L54 84L72 104L84 94L106 112V114Z', p.hot)}${s('M56 60L48 48M82 60L92 48', p.on, 3)}`)}
      ${range(5).map((i) => f('M0 -7L2 -2L7 -2L3 1.5L4.5 7L0 3.5L-4.5 7L-3 1.5L-7 -2L-2 -2Z', i < 4 ? p.hot : p.hi, `transform="translate(${40 + i * 15} ${132 - i * 0.2})"`)).join('')}${s('M36 150Q66 146 100 154M36 166Q60 162 84 167', p.hi, 4)}
      ${range(4).map((i) => s(`M142 ${78 + i * 20}Q176 ${69 + i * 20} ${[214, 206, 216, 198][i]} ${70 + i * 20}`, p.on, 4)).join('')}${s('M142 158Q170 150 194 150', p.hot, 4, 'class="ink-line" pathLength="1"')}
      ${f('M116 50H132V220L124 210L116 220Z', p.hot)}${g('translate(196 148) rotate(38)', `${f('M0 0L-6 -14H6Z', p.lo)}${r(-6, -76, 12, 62, p.sun, 2)}${r(-6, -84, 12, 10, p.hot, 3)}`)}`,
    css: '.ink-line{stroke-dasharray:1 2;animation:ink 8s ease-in-out infinite}@keyframes ink{0%{stroke-dashoffset:1.05}40%,100%{stroke-dashoffset:0}}',
  }),

  // A shrine fox who has taken over the terminal.
  'anime-stage': (p) => ({
    art: `${frame(8, 28, 250, 190, p, { fill: p.lo, bar: p.mid })}${c(196, 86, 24, p.sun)}${r(8, 186, 250, 32, p.mid)}${range(8).map((i) => r(12 + i * 32, 186, 16, 6, p.hi)).join('')}
      <g class="bob">${g('translate(54 58)', pixels(KITSUNE, 8, { H: p.hot, E: p.sun, F: '#FFE3CC', B: p.on, R: p.hi, W: p.sheet }), 'shape-rendering="crispEdges"')}
      <g class="wink">${r(78, 122, 16, 8, '#FFE3CC')}${r(134, 122, 16, 8, '#FFE3CC')}</g></g>
      ${[[28, 72], [206, 132], [186, 164], [34, 146], [222, 60]].map(([x, y]) => r(x, y, 8, 8, '#F7A9B8')).join('')}`,
    css: '.wink{opacity:0;animation:wink 6s steps(1) infinite}@keyframes wink{92%{opacity:1}96%{opacity:0}}.bob{animation:bob 3s steps(1) infinite}@keyframes bob{50%{transform:translateY(3px)}}',
  }),

  // Half mesh, half finished shading.
  '3D-anime-wallpaper': (p) => ({
    defs: '<clipPath id="mesh"><path d="M12 140Q48 74 116 70V198Q50 196 12 140Z"/></clipPath><clipPath id="done"><path d="M116 70Q184 72 218 132Q196 196 116 198Z"/></clipPath>',
    art: `<g class="blink"><g clip-path="url(#done)">${r(110, 60, 120, 150, p.sheet)}${r(110, 60, 120, 44, '#C3CAE6')}
      <ellipse cx="116" cy="134" rx="50" ry="62" fill="${p.ember}"/><ellipse cx="116" cy="146" rx="42" ry="50" fill="${p.hot}"/><ellipse cx="116" cy="170" rx="30" ry="24" fill="${p.sun}"/><ellipse cx="116" cy="130" rx="18" ry="28" fill="${p.lo}"/></g>
      <g clip-path="url(#mesh)">${range(9).map((i) => s(`M${i * 14 + 4} 60V210`, p.mid, 1.5)).join('')}${range(10).map((i) => s(`M0 ${70 + i * 14}H120`, p.mid, 1.5)).join('')}
      ${range(4).map((i) => `<ellipse cx="116" cy="134" rx="${50 - i * 12}" ry="${62 - i * 14}" stroke="${p.hi}" stroke-width="2.5"/>`).join('')}${s('M66 134H116M80 90L116 134M80 178L116 134', p.hi, 2.5)}</g>
      ${s('M116 70V198', p.hi, 2.5)}${s('M116 70Q48 74 12 140Q50 196 116 198', p.hi, 3)}
      ${f('M116 56Q192 56 232 116L240 110L222 150Q184 80 116 80Z', p.hi)}${s('M130 198Q184 194 208 160', p.hi, 5)}${c(140, 104, 13, p.sheet)}${c(134, 162, 6, p.sheet)}</g>
      ${s('M116 38Q180 38 216 72', p.hi, 5)}${[[12, 140], [54, 92], [116, 70], [50, 178], [116, 198]].map(([x, y]) => c(x, y, 5, p.sun)).join('')}`,
    css: '.blink{transform-origin:116px 160px;animation:blink 8s ease-in-out infinite}@keyframes blink{0%,93%,100%{transform:none}96.5%{transform:scaleY(.08)}}',
  }),

  // A path being drawn over a contribution graph, handles still showing.
  customReadmeSVG: (p) => ({
    art: `${range(7).map((y) => range(8).map((x) => r(12 + x * 30, 24 + y * 30, 24, 24, [p.lo, p.lo, p.mid, p.lo, p.mid][(x * 3 + y * 5 + x * y) % 5], 5)).join('')).join('')}
      ${s('M34 176L74 76M150 172L112 214M150 172L176 141', p.hi, 2.5)}
      ${s('M34 176C74 76 112 214 150 172C172 146 160 122 184 104', p.hot, 11, 'class="pen" pathLength="1"')}
      ${[[34, 176], [150, 172]].map(([x, y]) => r(x - 8, y - 8, 16, 16, p.sheet, 2)).join('')}${[[74, 76], [112, 214], [176, 141]].map(([x, y]) => c(x, y, 6, p.sun)).join('')}
      ${g('translate(184 104) rotate(32)', `${f('M0 0L-15 -30Q-17 -44 -10 -60H10Q17 -44 15 -30Z', p.sheet)}${s('M0 -4V-28', p.on, 3)}${c(0, -32, 5, p.on)}${r(-12, -76, 24, 16, p.hot, 3)}`)}`,
    css: '.pen{stroke-dasharray:1 2;animation:pen 9s ease-in-out infinite}@keyframes pen{0%{stroke-dashoffset:1.05}45%,100%{stroke-dashoffset:0}}',
  }),

  // A diff, marked by hand.
  AI_Code_reviewer: (p) => ({
    art: `${g('rotate(-4 120 130)', `${r(24, 26, 190, 230, p.sheet, 8)}${range(8).map((i) => {
      const y = 46 + i * 24;
      const kind = '  -++ - '[i];
      const tint = { '-': '#F6C9B4', '+': '#C9D8F6' }[kind];
      return `${tint ? r(24, y - 7, 190, 22, tint) : ''}${tint ? word(40, y + 11, 20, kind, p.on) : ''}${r(56 + [0, 14, 28, 28, 28, 14, 14, 0][i], y, [96, 74, 88, 104, 62, 90, 54, 40][i], 8, tint ? p.on : p.hi, 4)}`;
    }).join('')}`)}
      ${s('M186 104C150 88 74 98 72 118C70 142 190 140 198 116C202 102 170 94 138 96', p.hot, 6, 'class="mark" pathLength="1"')}
      ${g('translate(140 98) rotate(148)', `${f('M0 0L-9 -20H9Z', '#FFD9BD')}${f('M0 0L-4 -8H4Z', p.ember)}${r(-9, -108, 18, 88, p.sun)}${r(-3, -108, 6, 88, '#FFD98A')}${r(-9, -122, 18, 16, p.hot, 3)}`)}`,
    css: '.mark{stroke-dasharray:1 2;animation:mark 9s ease-in-out infinite}@keyframes mark{0%{stroke-dashoffset:1.05}30%,100%{stroke-dashoffset:0}}',
  }),

  // One cartridge in, four harnesses out.
  'skills-hub': (p) => ({
    art: `${range(4).map((i) => s(`M${84 + i * 24} 170C${84 + i * 24} 206 ${24 + i * 64} 190 ${24 + i * 64} 224`, [p.hot, p.sun, p.hi, p.sheet][i], 7)).join('')}${range(4).map((i) => r(11 + i * 64, 218, 26, 30, p.lo, 5)).join('')}
      <g class="slot">${r(68, 24, 104, 110, p.sheet, 10)}${r(80, 36, 80, 56, p.hot, 6)}${word(120, 73, 26, 'SKILL', p.sheet)}${range(5).map((i) => r(84 + i * 15.5, 102, 9, 30, p.hi, 2)).join('')}</g>
      ${r(40, 122, 160, 60, p.lo, 12)}${r(40, 122, 160, 14, p.mid, 7)}${c(62, 159, 6, p.sun)}${range(6).map((i) => r(98 + i * 15, 152, 7, 14, p.mid, 3)).join('')}`,
    css: '.slot{animation:slot 7s ease-in-out infinite}@keyframes slot{0%,55%,100%{transform:none}70%{transform:translateY(-12px)}}',
  }),

  // Intervals that overlap, because most models can't be told apart yet.
  'llm-bench-reports': (p) => ({
    art: `${r(12, 26, 260, 188, p.lo, 10)}${range(4).map((i) => s(`M${54 + i * 50} 42V198`, p.mid, 2)).join('')}${s('M154 34V206', p.sheet, 3, 'stroke-dasharray="2 9"')}
      ${[[196, 26], [172, 36], [160, 24], [146, 42], [118, 30], [84, 34]].map(([x, half], i) => {
      const y = 52 + i * 27;
      const fill = i === 0 ? p.hot : p.hi;
      return `<g${i === 0 ? ' class="lead"' : ''}>${s(`M${x - half} ${y}H${x + half}M${x - half} ${y - 6}V${y + 6}M${x + half} ${y - 6}V${y + 6}`, fill, 4)}${i === 0 ? r(x - 9, y - 9, 18, 18, fill, 3, `transform="rotate(45 ${x} ${y})"`) : c(x, y, 7, p.sheet)}</g>`;
    }).join('')}`,
    css: '.lead{animation:lead 8s ease-in-out infinite}@keyframes lead{50%{transform:translateX(-12px)}}',
  }),

  // Think, act, observe, and round again.
  'AI-agent': (p) => {
    const stops = [['THINK', 120, 40], ['ACT', 189, 160], ['LOOK', 51, 160]];
    return {
      art: `${c(120, 120, 80, 'none', `stroke="${p.lo}" stroke-width="18"`)}${c(120, 120, 80, 'none', `stroke="${p.mid}" stroke-width="3" stroke-dasharray="3 11" stroke-linecap="round"`)}
        <g class="lap">${c(189.3, 80, 11, p.hot)}${c(176, 63, 6, p.hot, 'opacity=".6"')}${c(162, 52, 4, p.hot, 'opacity=".35"')}</g>
        ${f('M94 98H146Q154 98 154 106V130Q154 138 146 138H122L108 151V138H94Q86 138 86 130V106Q86 98 94 98Z', p.sheet)}${range(3).map((i) => c(104 + i * 16, 118, 4.5, p.on)).join('')}
        ${stops.map(([label, x, y], i) => `${r(x - 39, y - 18, 78, 36, [p.sun, p.hot, p.hi][i], 18, `stroke="${p.bg}" stroke-width="6"`)}${word(x, y + 8, 22, label, i === 1 ? p.sheet : p.on)}`).join('')}`,
      css: '.lap{transform-origin:120px 120px;animation:lap 10s linear infinite}@keyframes lap{to{transform:rotate(360deg)}}',
    };
  },

  // A model kit: snap the parts off the frame and build.
  'springboot-template': (p) => ({
    art: `${r(22, 24, 232, 192, 'none', 12, `stroke="${p.hi}" stroke-width="8"`)}${s('M22 120H254M98 24V216M176 24V120M148 120V216', p.hi, 6)}
      ${c(60, 52, 15, 'none', `stroke="${p.sun}" stroke-width="9"`)}${s('M60 70V104M60 90H72M60 102H70', p.sun, 8)}
      ${f('M116 52V92A21 9 0 0 0 158 92V52Z', p.sheet)}<ellipse cx="137" cy="52" rx="21" ry="9" fill="#C9D3F0"/>${s('M116 66A21 9 0 0 0 158 66M116 80A21 9 0 0 0 158 80', p.on, 3)}
      ${moving('bolt', f('M218 38L194 78H212L206 108L234 66H215Z', p.hot))}
      ${c(60, 168, 27, p.sheet)}${s('M44 174A17 17 0 1 1 76 174', p.on, 4)}${s('M60 170L70 157', p.hot, 5)}
      ${range(3).map((i) => r(111 + (i % 2) * 14 - (i === 2 ? 0 : 7), i === 2 ? 142 : 166, 24, 22, [p.sun, p.hot, p.sheet][i], 3)).join('')}
      ${s('M166 144H236M166 162H222M166 180H230', p.sheet, 7)}${s('M60 24V32M137 24V42M218 24V36M60 120V138M22 168H30M236 144H252', p.hi, 5)}`,
    css: '.bolt{animation:bolt 7s ease-in-out infinite}@keyframes bolt{0%,70%,100%{transform:none}76%{transform:rotate(-9deg)}84%{transform:rotate(7deg)}}',
  }),

  // The teaching board: hex on the displays, a binary counter on the lamps.
  wramp_simulator: (p) => ({
    art: `${r(8, 24, 270, 192, p.lo, 10)}${[[22, 38], [22, 202]].map(([x, y]) => c(x, y, 5, p.hi)).join('')}${s('M120 126V142M168 126V136H210V146M72 126V136H46V146', p.mid, 3)}
      ${r(36, 38, 196, 88, '#0B1433', 8)}${[...'C0dE'].map((digit, i) => g(`translate(${54 + i * 45} 57) skewX(-5)`, Object.entries(SEGMENTS).map(([key, [x, y, w, h]]) => r(x, y, w, h, DIGITS[digit].includes(key) ? p.hot : '#1C2850', 2.5)).join(''))).join('')}
      ${range(8).map((i) => c(48 + i * 24, 152, 6, i > 3 ? p.sun : p.mid, i > 3 ? `class="lamp" style="animation-duration:${2 ** (8 - i)}s"` : '')).join('')}
      ${range(8).map((i) => r(40 + i * 24, 170, 16, 32, p.mid, 4) + r(42 + i * 24, '10110010'[i] === '1' ? 172 : 186, 12, 14, p.sheet, 3)).join('')}`,
    css: '.lamp{animation:lamp 2s steps(1) infinite}@keyframes lamp{50%{opacity:.2}}',
  }),

  // Requests spend tokens; the tap refills the bucket.
  'LearningSpringBoot-JVA-': (p) => ({
    art: `${r(-4, 26, 116, 18, p.mid, 4)}${f('M96 26H122Q138 26 138 42V60H114V48Q114 44 110 44H96Z', p.mid)}${r(108, 56, 36, 9, p.hi, 4)}${r(56, 12, 12, 16, p.hi, 3)}${r(42, 6, 40, 9, p.hi, 4)}
      ${c(126, 88, 12, p.hot, 'class="drop"')}${s('M66 128A60 52 0 0 1 186 128', p.mid, 6)}
      ${[[86, 126], [112, 118], [140, 120], [166, 127], [98, 112], [152, 109]].map(([x, y]) => c(x, y, 13, p.sun) + c(x, y, 7, 'none', `stroke="${p.hot}" stroke-width="2.5"`)).join('')}
      ${f('M58 128H194L180 214Q179 222 170 222H82Q73 222 72 214Z', p.sheet)}${r(52, 122, 148, 14, p.hi, 7)}${word(126, 190, 34, '10 / MIN', p.on)}`,
    css: '.drop{animation:drop 5s ease-in infinite}@keyframes drop{0%{transform:translateY(-16px);opacity:0}12%{opacity:1}45%,100%{transform:translateY(26px);opacity:0}}',
  }),

  // A long road with a flag at every phase.
  'backend-roadmap': (p) => {
    const road = 'M20 250C20 196 210 214 206 164C202 118 48 136 56 90C62 54 160 72 196 34';
    const flag = (x, y, fill, size = 1) => g(`translate(${x} ${y}) scale(${size})`, `${s('M0 0V-44', p.sheet, 5)}${f('M2 -44L34 -34L2 -22Z', fill)}${c(0, 0, 5, p.sheet)}`);
    return {
      art: `${s(road, p.mid, 38)}${s(road, p.sheet, 30)}${s(road, p.on, 3, 'stroke-dasharray="10 12" class="dash"')}${flag(92, 196, p.hi)}${flag(210, 150, p.hi)}${flag(50, 82, p.hi, 0.9)}${flag(200, 40, p.hot, 0.85)}`,
      css: '.dash{animation:dash 6s linear infinite}@keyframes dash{to{stroke-dashoffset:-44}}',
    };
  },

  // A full trolley.
  EcommercialWeb_clone_simple: (p) => ({
    art: `${r(74, 66, 50, 58, p.hot, 4)}${r(94, 66, 10, 58, p.sun)}${r(128, 84, 58, 40, p.hi, 4)}${s('M128 100H186', p.lo, 4)}${moving('put', r(136, 40, 38, 40, p.sun, 4) + s('M155 40V80', p.hot, 5))}
      ${s('M18 62H42L68 172H190', p.sheet, 9)}${f('M50 96H212L196 152H63Z', p.sheet)}${range(5).map((i) => s(`M${80 + i * 26} 104L${84 + i * 23} 144`, p.on, 4)).join('')}${s('M60 124H200', p.on, 4)}
      ${c(88, 196, 15, p.sheet)}${c(88, 196, 5, p.on)}${c(172, 196, 15, p.sheet)}${c(172, 196, 5, p.on)}${c(212, 62, 20, p.hot)}${word(212, 71, 25, '3', '#FFFFFF')}`,
    css: '.put{animation:put 7s ease-in-out infinite}@keyframes put{0%,60%,100%{transform:none}75%{transform:translateY(-12px)}}',
  }),

  // Candles, and the coin everyone is chasing.
  Nexvora: (p) => ({
    art: `${range(4).map((i) => s(`M0 ${52 + i * 46}H250`, p.lo, 2)).join('')}
      ${[[150, 40, 0], [130, 46, 1], [142, 28, 0], [112, 44, 1], [92, 52, 1], [104, 34, 0], [70, 58, 1]].map(([y, h, up], i) => {
      const x = 12 + i * 32;
      const body = s(`M${x + 9} ${y - 16}V${y + h + 16}`, up ? p.hot : p.sheet, 4) + r(x, y, 18, h, up ? p.hot : p.sheet, 3);
      return i === 6 ? moving('tick', body) : body;
    }).join('')}
      ${c(66, 72, 36, p.sun)}${c(66, 72, 27, 'none', `stroke="${p.hot}" stroke-width="4"`)}${word(66, 87, 42, 'N', p.sheet)}`,
    css: '.tick{animation:tick 5s ease-in-out infinite}@keyframes tick{50%{transform:translateY(10px)}}',
  }),

  // Workflow nodes on one side, someone typing on the other.
  n8n_publicChatUI: (p) => ({
    art: `${s('M34 62H70Q84 62 84 76V104Q84 118 98 118M34 176H70Q84 176 84 162V132Q84 118 98 118', p.mid, 6)}
      ${r(6, 38, 46, 46, p.sheet, 12)}${f('M32 48L20 64H28L25 76L39 58H30Z', p.sun)}${r(6, 152, 46, 46, p.sheet, 12)}${c(29, 175, 10, 'none', `stroke="${p.hi}" stroke-width="5"`)}
      ${r(98, 28, 160, 184, p.sheet, 14)}${c(98, 118, 9, p.hot, `stroke="${p.bg}" stroke-width="4"`)}
      ${r(116, 46, 84, 30, p.hi, 12)}${s('M130 61H184', p.on, 5)}${r(150, 88, 84, 30, p.hot, 12)}${s('M164 103H218', '#FFFFFF', 5)}
      ${r(116, 130, 62, 30, p.hi, 12)}${range(3).map((i) => c(132 + i * 15, 145, 4.5, p.on, `class="a type" style="animation-delay:${i * 0.25}s"`)).join('')}${r(116, 176, 122, 22, 'none', 11, `stroke="${p.hi}" stroke-width="3"`)}`,
    css: '.type{animation:type 3s ease-in-out infinite}@keyframes type{0%,50%,100%{transform:none}25%{transform:translateY(-5px)}}',
  }),

  // A ribbon under the scanner, with one early finding.
  'Early-Detection-of-Bone-Metastasis-in-Breast-Cancer': (p) => ({
    art: `${range(6).map((i) => s(`M${30 + i * 38} 26V214M22 ${34 + i * 34}H232`, p.lo, 1.5)).join('')}${s('M22 58V26H54M200 26H232V58M22 182V214H54M232 182V214H200', p.sheet, 6)}
      ${s('M160 196L104 98C88 68 102 44 127 44C152 44 166 68 150 98L94 196', p.hot, 25, 'style="stroke-linecap:butt"')}${f('M112 112L132 147L145 125L128 95Z', p.ember)}
      <g class="a find">${c(176, 122, 19, 'none', `stroke="${p.sheet}" stroke-width="4"`)}</g>${c(176, 122, 6, p.sheet)}`,
    css: '.find{animation:find 6s ease-in-out infinite}@keyframes find{50%{transform:scale(1.25);opacity:.45}}',
  }),

  // Four sheets from a desk calendar.
  'csharp-practice': (p) => {
    const leaf = (x, y, turn, head, big, label, value) => g(`translate(${x} ${y}) rotate(${turn})`, `${r(-41, -46, 82, 96, p.bg, 9)}${r(-37, -42, 74, 88, big, 7)}${f('M-37 -20V-35Q-37 -42 -30 -42H30Q37 -42 37 -35V-20Z', head)}${word(0, -24, 16, label, '#FFFFFF')}${word(0, 29, 46, value, '#FFFFFF')}`);
    return {
      art: `${leaf(50, 74, -8, p.mid, p.hi, 'DAY', '1')}${leaf(106, 106, 4, p.hi, p.sheet, 'DAY', '2')}${leaf(154, 78, -5, p.mid, p.hi, 'DAY', '3')}<g class="last">${leaf(190, 154, 7, p.ember, p.hot, 'FINAL', 'C#')}</g>`,
      css: '.last{transform-origin:190px 110px;animation:last 7s ease-in-out infinite}@keyframes last{50%{transform:rotate(-3deg)}}',
    };
  },

  // Grades in order. The median steps forward.
  'FinalTest-Hard': (p) => ({
    art: `${['B', 'B+', 'A-', 'A', 'A+'].map((grade, i) => {
      const mid = i === 2;
      const tile = r(4 + i * 46, mid ? 62 : 104, 42, 54, mid ? p.hot : p.sheet, 6) + word(25 + i * 46, mid ? 99 : 141, 29, grade, '#FFFFFF');
      return mid ? moving('step', tile) : tile;
    }).join('')}${r(-2, 158, 238, 16, p.hi, 4)}${r(-2, 174, 238, 9, p.mid, 4)}${s('M117 126V150M108 142L117 151L126 142', p.hot, 5)}`,
    css: '.step{animation:step 7s ease-in-out infinite}@keyframes step{50%{transform:translateY(-8px)}}',
  }),

  // The process list, with one process opened in its own window.
  OSMetrics_monitor: (p) => ({
    defs: '<clipPath id="plot"><rect x="82" y="126" width="172" height="76"/></clipPath>',
    art: `${frame(6, 26, 178, 150, p)}${range(6).map((i) => r(18, 58 + i * 18, [62, 48, 70, 54, 40, 58][i], 7, i === 1 ? p.hot : p.hi, 3) + r(136, 58 + i * 18, 30, 7, i === 1 ? p.hot : p.mid, 3)).join('')}
      ${r(70, 98, 200, 120, p.bg, 12)}${frame(75, 103, 190, 110, p, { fill: p.hi, bar: p.mid })}
      <g clip-path="url(#plot)"><g class="flow">${f(`M82 210${range(17).map((i) => `L${82 + i * 21.5} ${[176, 160, 182, 140, 168, 150, 186, 164][i % 8]}`).join('')}V210Z`, p.sheet)}${s(`M82 176${range(16).map((i) => `L${103.5 + i * 21.5} ${[160, 182, 140, 168, 150, 186, 164, 176][i % 8]}`).join('')}`, p.sun, 4)}</g></g>`,
    css: '.flow{animation:flow 14s linear infinite}@keyframes flow{to{transform:translateX(-172px)}}',
  }),

  // Row three did not survive the click.
  'WinForms-Testing': (p) => ({
    art: `${frame(10, 26, 250, 186, p)}${range(6).map((i) => (i === 2 ? r(24, 114, 200, 20, p.hi, 4, 'opacity=".25"') : `${r(24, 62 + i * 26, 146, 9, p.hi, 4)}${r(196, 58 + i * 26, 28, 17, p.mid, 4)}`)).join('')}
      <g class="gone">${g('rotate(-9 110 124)', `${r(14, 108, 206, 30, p.hot, 6)}${r(28, 118, 104, 9, '#FFFFFF', 4)}${s('M194 115L206 131M206 115L194 131', '#FFFFFF', 5)}`)}</g>${cursor(204, 122, p)}`,
    css: '.gone{transform-origin:210px 120px;animation:gone 7s ease-in-out infinite}@keyframes gone{0%,55%,100%{transform:none}70%{transform:rotate(-5deg)}}',
  }),
};
