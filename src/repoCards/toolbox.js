import { escapeXml } from '../svg/escape.js';
import { FONT_UI, uiWidth } from '../svg/kit.js';
import { plate, plateText } from '../svg/plate.js';
import { PALETTES } from './card.js';

/**
 * The toolbox: four tags hanging on a pegboard. It comes in one row for desktop and two by two for phones,
 * so the words stay readable at either width.
 */
const p = PALETTES.apps;
const TAG = { width: 188, height: 214, gap: 16 };
const TEXT_PX = 14.5;

const r = (x, y, w, h, fill, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const c = (cx, cy, radius, fill) => `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="${fill}"/>`;

export const TOOLS = [
  {
    title: 'Backend', ground: p.hot, lines: ['Java, Spring Boot 3', 'Spring Security, JPA', 'Python, Django', 'C#, .NET, C++'],
    icon: [0, 1, 2].map((i) => r(-34, -26 + i * 19, 68, 15, p.sheet, 4) + c(-24, -18.5 + i * 19, 3, p.hot) + r(-14, -20.5 + i * 19, 38, 4, p.hi, 2)).join(''),
  },
  {
    title: 'Frontend', ground: p.hi, lines: ['React 19, TypeScript', 'TanStack Query', 'Tailwind CSS', 'three.js'],
    icon: `${r(-38, -27, 76, 54, p.sheet, 6)}${r(-38, -27, 76, 12, p.on, 5)}${r(-30, -8, 26, 27, p.hot, 3)}${r(2, -8, 28, 6, p.mid, 3)}${r(2, 3, 28, 6, p.hi, 3)}${r(2, 14, 18, 6, p.hi, 3)}`,
  },
  {
    title: 'Apple', ground: p.lo, lines: ['Swift 6', 'AppKit', 'SwiftUI', 'Metal'],
    icon: `${r(-30, -27, 60, 41, p.sheet, 5)}${r(-25, -22, 50, 31, p.mid, 2)}${r(-25, -22, 50, 7, p.hot, 2)}${r(-42, 14, 84, 9, p.hi, 4)}${r(-9, 14, 18, 4, p.sheet, 2)}`,
  },
  {
    title: 'Data and ops', ground: p.sun, lines: ['PostgreSQL, Supabase', 'Redis, Flyway', 'Docker, Linux', 'Prometheus'],
    icon: `<path d="M-26 -18V18A26 9 0 0 0 26 18V-18Z" fill="${p.on}"/><ellipse cy="-18" rx="26" ry="9" fill="${p.mid}"/><path d="M-26 -4A26 9 0 0 0 26 -4M-26 9A26 9 0 0 0 26 9" stroke="${p.sun}" stroke-width="3"/>`,
  },
];

export const widestLine = () => Math.max(...TOOLS.flatMap((tool) => tool.lines).map((line) => uiWidth(line, TEXT_PX)));
export const LINE_ROOM = TAG.width - 28;

function tag({ title, ground, lines, icon }, x, y, index) {
  const { width: w, height: h } = TAG;
  return `<g transform="translate(${x} ${y})"><g class="tag" style="animation-delay:${-index * 1.9}s">
${r(0, 0, w, h, p.sheet, 10)}<path d="M0 82V10Q0 0 10 0H${w - 10}Q${w} 0 ${w} 10V82Z" fill="${ground}"/>
<g transform="translate(${w / 2} 47)">${icon}</g>
${plateText(14, 112, title, 'd', `font-size="25" fill="${p.on}"`)}
${lines.map((line, i) => `<text x="14" y="${135 + i * 20}" class="line">${escapeXml(line)}</text>`).join('')}</g>
${c(w / 2, 6, 9, p.lo)}${c(w / 2, 4, 7, p.sheet)}</g>`;
}

export function renderToolbox({ columns = 4 } = {}) {
  const rows = Math.ceil(TOOLS.length / columns);
  const width = columns === 4 ? 846 : 410;
  const height = 26 + rows * (TAG.height + 22);
  const left = (width - columns * TAG.width - (columns - 1) * TAG.gap) / 2;
  const holes = `<rect width="${width}" height="${height}" fill="url(#holes)"/>`;
  return plate({
    width,
    height,
    title: `Toolbox. ${TOOLS.map((tool) => `${tool.title}: ${tool.lines.join(', ')}`).join('. ')}`,
    theme: { bg: p.bg, text: p.text, secondaryText: p.muted, accent: p.hot },
    css: `.line{font:${TEXT_PX}px ${FONT_UI};fill:${p.on};}.tag{transform-origin:${TAG.width / 2}px 4px;animation:sway 8s ease-in-out infinite}@keyframes sway{0%,100%{transform:rotate(-.7deg)}50%{transform:rotate(.7deg)}}`,
    defs: `<pattern id="holes" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="2" fill="${p.lo}"/></pattern>`,
    body: holes + TOOLS.map((tool, i) => tag(tool, left + (i % columns) * (TAG.width + TAG.gap), 22 + Math.floor(i / columns) * (TAG.height + 22), i)).join(''),
  });
}
