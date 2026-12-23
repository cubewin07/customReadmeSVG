import { displaySize, displayWidth, mixColor, plate, plateText } from '../../svg/plate.js';
import { signatureFacts } from '../plates/signature/facts.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#62C4FF', text: '#10233F', secondaryText: '#1F4E78', accent: '#C2183B', cardBg: '#62C4FF', barBg: '#3FAEF0' };
const W = 840;
const H = 580;
const INK = '#10233F';
const CLOTH = ['#FF5C6C', '#FFD23F', '#FFFFFF', '#3E5BFF', '#FF9340', '#B06BFF'];
const LINES = [164, 372]; // where the two washing lines are tied
const SAG = 20;

/** Each garment hangs from 0,0, about 100 wide. `wash` picks the size for how busy the month was. */
const GARMENTS = {
  sock: { w: 44, h: 88, d: 'M-18 0H18V48Q20 58 36 62Q46 67 42 77Q38 89 22 86L-4 80Q-18 75 -18 60z', trim: 'M-18 17H18' },
  shorts: { w: 84, h: 86, d: 'M-42 0H42L49 84H8L0 56L-8 84H-49z', trim: 'M-42 17H42' },
  shirt: { w: 96, h: 92, d: 'M-24 0Q0 16 24 0L54 18L42 44L29 37V92H-29V37L-42 44L-54 18z', trim: 'M-24 0Q0 24 24 0' },
  trousers: { w: 76, h: 126, d: 'M-38 0H38L44 126H10L0 58L-10 126H-44z', trim: 'M-38 17H38' },
  dress: { w: 82, h: 124, d: 'M-20 0Q0 16 20 0L27 40L50 124Q0 108 -50 124L-27 40z', trim: 'M-28 43Q0 51 28 43' },
};
const KINDS = [[0.2, 'sock'], [0.4, 'shorts'], [0.62, 'shirt'], [0.82, 'trousers'], [1.01, 'dress']];

/** Twelve months on the washing line: a sock for a quiet one, and the bed sheet for the busiest. */
export function renderLaundry(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const months = facts.months.slice(-12);
  const most = Math.max(0, ...months.map((m) => m.total));
  const best = most ? months.findIndex((m) => m.total === most) : -1;
  const lineY = (row, x) => LINES[row] + SAG * (1 - ((x - W / 2) / (W / 2 - 34)) ** 2);

  const css = `.ld-g{animation:ld-g 2.7s ease-in-out infinite alternate}@keyframes ld-g{from{transform:rotate(-3.4deg) skewX(3deg)}to{transform:rotate(4deg) skewX(-5deg)}}
.ld-sheet{animation-name:ld-s}@keyframes ld-s{from{transform:skewX(3deg)}to{transform:skewX(-4deg) scaleY(.97)}}
.ld-wind{opacity:0;stroke-dasharray:1;animation:ld-w 5.4s ease-in-out infinite}@keyframes ld-w{0%{stroke-dashoffset:1;opacity:0}15%{opacity:.9}55%{stroke-dashoffset:0;opacity:.9}80%,100%{stroke-dashoffset:-1;opacity:0}}
.ld-c{animation:ld-c 34s linear infinite}${keyframes('ld-c', [[0, 'transform:translateX(-220px)'], [100, `transform:translateX(${W + 220}px)`]])}
.ld-bird{animation:ld-bird 6s ease-in-out infinite}@keyframes ld-bird{0%,60%,100%{transform:none}66%{transform:translateY(-10px)}72%{transform:none}80%{transform:translateY(-6px)}86%{transform:none}}
.ld-head{transform-box:fill-box;transform-origin:30% 80%;animation:ld-head 4s steps(1) infinite}@keyframes ld-head{0%{transform:none}45%{transform:rotate(-18deg)}60%{transform:none}80%{transform:rotate(14deg)}}`;

  // Twelve months would not fit one line, so the year hangs on two.
  const half = Math.ceil(months.length / 2);
  const hung = months.map((month, i) => {
    const row = i < half ? 0 : 1;
    const inRow = row ? months.length - half : half;
    const x = 50 + ((i - (row ? half : 0)) + 0.5) * ((W - 100) / inRow);
    const y = lineY(row, x);
    const color = CLOTH[i % CLOTH.length];
    const label = plateText(px(x), px(LINES[row] + SAG + 162), month.label, 'd', `font-size="22" fill="${c.text}" text-anchor="middle"`);
    const peg = (dx) => `<rect x="${px(x + dx - 4)}" y="${px(lineY(row, x + dx) - 9)}" width="8" height="23" rx="3" fill="#E9B872" stroke="${INK}" stroke-width="2.8"/>`;
    if (!month.total) return `${peg(-16)}${peg(16)}${plateText(px(x), px(y + 42), '0', 'd', `font-size="25" fill="${c.text}" text-anchor="middle"`)}${label}`;
    const isBest = i === best;
    const swing = `style="transform-origin:${px(x)}px ${px(y)}px;animation-delay:-${px((i * 0.83) % 5.4)}s"`;
    const num = count(month.total);
    if (isBest) {
      const w = 112;
      const size = displaySize(num, w - 22, 58);
      const d = `M${px(x - w / 2)} ${px(lineY(row, x - w / 2))}Q${px(x)} ${px(y + 5)} ${px(x + w / 2)} ${px(lineY(row, x + w / 2))}V${px(y + 134)}q-14 9 -28 0t-28 0t-28 0t-28 0z`;
      return `<g class="ld-g ld-sheet" ${swing}><path d="${d}" fill="#FFFFFF" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M${px(x - 30)} ${px(y + 12)}q5 60 -2 116M${px(x + 32)} ${px(y + 12)}q-6 60 2 116" stroke="#C9DDF0" stroke-width="5" stroke-linecap="round"/>${plateText(px(x), px(y + 62 + size * 0.38), num, 'd', `font-size="${size}" fill="#E0304A" text-anchor="middle"`)}</g>${peg(-w / 2 + 8)}${peg(0)}${peg(w / 2 - 8)}${label}`;
    }
    const kind = KINDS.find(([limit]) => month.total / most <= limit)[1];
    const g = GARMENTS[kind];
    const print = color === '#3E5BFF' || color === '#B06BFF' ? '#FFFFFF' : INK;
    const wide = { sock: 30, shorts: 62, shirt: 50, trousers: 60, dress: 46 }[kind];
    const size = displaySize(num, wide, 30);
    const textY = { sock: 45, shorts: 46, shirt: 62, trousers: 47, dress: 86 }[kind];
    return `<g class="ld-g" ${swing}><g transform="translate(${px(x)} ${px(y)})"><path d="${g.d}" fill="${color}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="${g.trim}" stroke="${mixColor(color, INK, 0.35)}" stroke-width="4"/>${plateText(0, px(textY), num, 'd', `font-size="${size}" fill="${print}" text-anchor="middle"`)}</g></g>${peg(kind === 'sock' ? 0 : -g.w * 0.24)}${kind === 'sock' ? '' : peg(g.w * 0.24)}${label}`;
  }).join('');

  const rope = (row) => `<path d="M34 ${LINES[row]}Q${W / 2} ${LINES[row] + SAG * 2} ${W - 34} ${LINES[row]}" stroke="${INK}" stroke-width="7"/><path d="M34 ${LINES[row]}Q${W / 2} ${LINES[row] + SAG * 2} ${W - 34} ${LINES[row]}" stroke="#FFFFFF" stroke-width="3"/>`;
  const pole = (x) => `<path d="M${x} ${LINES[0] - 30}V${H}" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M${x} ${LINES[0] - 30}V${H}" stroke="#B4652F" stroke-width="10" stroke-linecap="round"/>`;
  const cloud = (x, y, s) => `<path d="M${x} ${y}q-34 0 -34 -24t32 -24q10 -34 46 -28q30 -22 56 6q36 -4 36 34q0 36 -40 36z" fill="#FFFFFF" fill-opacity=".8" transform="translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})"/>`;
  const wind = [[70, 330, 0], [440, 150, 1.7], [300, 548, 3.4]].map(([x, y, d]) => `<path class="ld-wind" pathLength="1" style="animation-delay:-${d}s" d="M${x} ${y}h150q34 0 34 -20t-20 -18q-15 2 -13 14" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/>`).join('');
  const bx = W - 34;
  const by = LINES[0] - 34;
  const bird = `<g class="ld-bird"><path d="M${bx - 10} ${by}v-8M${bx + 2} ${by}v-8" stroke="${INK}" stroke-width="4"/><path d="M${bx - 26} ${by - 22}Q${bx - 20} ${by - 46} ${bx + 4} ${by - 42}L${bx + 24} ${by - 50}L${bx + 14} ${by - 20}Q${bx - 4} ${by} ${bx - 26} ${by - 22}z" fill="#FF5C6C" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><g class="ld-head"><circle cx="${bx - 22}" cy="${by - 38}" r="13" fill="#FF5C6C" stroke="${INK}" stroke-width="4.5"/><path d="M${bx - 34} ${by - 41}l-14 5l13 5z" fill="#FFD23F" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="${bx - 25}" cy="${by - 41}" r="3" fill="${INK}"/></g></g>`;

  const total = count(facts.total);
  const head = facts.total ? 'THE YEAR ON THE LINE' : 'NOTHING TO WASH';
  const totalSize = displaySize(total, 180, 76);
  const size = displaySize(head, W - 120 - displayWidth(total, totalSize) - 40, 76);
  const say = best >= 0 ? `One wash per month. ${months[best].label[0]}${months[best].label.slice(1).toLowerCase()} needed the big sheet.` : 'The first contribution goes on the line.';
  const right = W - 92;
  const body = `<g class="ld-c">${cloud(60, 116, 1)}${cloud(-420, 310, 0.8)}</g>
    ${plateText(28, px(20 + size * 0.8), head, 'd ink', `font-size="${size}"`)}${plateText(29, 112, say, 'm ink', 'font-size="17"')}
    ${plateText(right, px(20 + totalSize * 0.8), total, 'd hot', `font-size="${totalSize}" text-anchor="end"`)}${plateText(right, 112, 'contributions', 'm ink', 'font-size="17" text-anchor="end"')}
    ${wind}${pole(34)}${pole(W - 34)}${rope(0)}${rope(1)}${hung}${bird}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${facts.fullName}: twelve months on a washing line, ${total} contributions${best >= 0 ? `, ${months[best].label} the biggest` : ''}` });
}
