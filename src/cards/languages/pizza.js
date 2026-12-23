import { displaySize, fitDisplay, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { keyframes } from '../plates/signature/motion.js';
import { hexOr, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#1E8A5A', text: '#FFF6E0', secondaryText: '#C9F0D8', accent: '#FFD23F', cardBg: '#1E8A5A', barBg: '#176E47' };
const W = 840;
const H = 580;
const LOOP = 9;
const INK = '#2A120C';
const PIE = { x: 580, y: 298, r: 222 };
const CHEESE = '#FFC94A';
const MOST = 6; // slices with a name of their own

/** Repeatable noise in 0..1. */
const noise = (n) => { const x = Math.sin(n * 57.3 + 4.1) * 7919.17; return x - Math.floor(x); };
const share = (p) => (p >= 1 ? `${Math.round(p)}%` : '<1%');

/** One topping, drawn around 0,0 in the colour of its language. */
const TOPPINGS = [
  (f, d) => `<circle r="17" fill="${f}" stroke="${INK}" stroke-width="3.5"/><circle cx="-5" cy="-5" r="3" fill="${d}"/><circle cx="6" cy="1" r="2.6" fill="${d}"/><circle cx="-2" cy="7" r="2.4" fill="${d}"/>`,
  (f) => `<circle r="10.5" stroke="${INK}" stroke-width="13"/><circle r="10.5" stroke="${f}" stroke-width="7"/>`,
  (f, d) => `<path d="M-17 3Q-10 -16 17 -10Q12 15 -17 3z" fill="${f}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M-12 2Q0 -4 11 -7" stroke="${d}" stroke-width="2.6" stroke-linecap="round"/>`,
  (f, d) => `<path d="M-15 1Q-15 -15 0 -15T15 1Q9 5 5 3V14H-5V3Q-9 5 -15 1z" fill="${f}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M-8 -3Q0 -10 8 -3" stroke="${d}" stroke-width="2.6" stroke-linecap="round"/>`,
  (f) => `<path d="M-14 9Q-13 -10 4 -9Q15 -8 14 5" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M-14 9Q-13 -10 4 -9Q15 -8 14 5" stroke="${f}" stroke-width="6.5" stroke-linecap="round"/>`,
  (f, d) => `<path d="M-14 -9L13 -13L15 8L-9 12z" fill="${f}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M-6 -8L-2 9M4 -10L7 8" stroke="${d}" stroke-width="2.6"/>`,
];

/** A pie chart you can eat: a slice for each language, cut to its share of the code. */
export function renderPizza(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const all = (Array.isArray(data?.languages) ? data.languages : []).filter((l) => l && l.percentage > 0)
    .map((l) => ({ name: String(l.name || 'Code'), percentage: Number(l.percentage) || 0, color: hexOr(l.color, '#9AA0B4') }));
  const rest = all.slice(MOST - 1);
  const slices = all.length > MOST
    ? [...all.slice(0, MOST - 1), { name: `${rest.length} others`, percentage: rest.reduce((s, l) => s + l.percentage, 0), color: '#B7A7C9' }]
    : all;
  const sum = slices.reduce((s, l) => s + l.percentage, 0) || 1;
  const at = (s) => (s / LOOP) * 100;
  const polar = (deg, r) => [PIE.x + r * Math.cos((deg * Math.PI) / 180), PIE.y + r * Math.sin((deg * Math.PI) / 180)];
  const wedge = (a, b, r) => {
    if (b - a >= 359.9) return `M${PIE.x - r} ${PIE.y}a${r} ${r} 0 1 1 ${r * 2} 0a${r} ${r} 0 1 1 -${r * 2} 0z`;
    const [x1, y1] = polar(a, r);
    const [x2, y2] = polar(b, r);
    return `M${PIE.x} ${PIE.y}L${px(x1)} ${px(y1)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${px(x2)} ${px(y2)}z`;
  };

  // The first slice is centred on the side nearest the reader, so it comes away towards the menu.
  const spans = [];
  let deg = 180 - (slices[0]?.percentage || 0) / sum * 180;
  for (const l of slices) { const span = (l.percentage / sum) * 360; spans.push([deg, deg + span]); deg += span; }
  // A whole pizza of one language has nothing to pull away, and more than half would drag the table with it.
  const taken = slices.length > 1 ? spans.findIndex(([a, b]) => b - a <= 170 && b - a >= 14) : -1;

  const slice = (l, i) => {
    const [a, b] = spans[i];
    const topping = TOPPINGS[i % TOPPINGS.length](l.color, mixColor(l.color, INK, 0.4));
    const placed = [];
    for (let k = 0, tries = 0; k < Math.max(1, Math.round((b - a) / 14)) && tries < 260; tries++) {
      const r = 40 + Math.sqrt(noise(i * 31 + tries)) * 132;
      const margin = Math.min((b - a) * 0.36, (21 / r) * 57.3);
      const [x, y] = polar(a + margin + noise(i * 17 + tries * 3 + 5) * (b - a - margin * 2), r);
      if (placed.some(([qx, qy]) => Math.hypot(qx - x, qy - y) < 37)) continue;
      placed.push([x, y]);
      k += 1;
    }
    return `<path d="${wedge(a, b, PIE.r)}" fill="#D98A3D" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="${wedge(a, b, PIE.r - 22)}" fill="${CHEESE}" stroke="#E9A02E" stroke-width="4" stroke-linejoin="round"/>
      ${placed.map(([x, y], k) => `<g transform="translate(${px(x)} ${px(y)}) rotate(${Math.round(noise(k * 7 + i) * 360)})${b - a < 16 ? ' scale(.62)' : ''}">${topping}</g>`).join('')}`;
  };

  let css = `.pz-steam{animation:pz-steam 3.6s ease-in-out infinite}@keyframes pz-steam{0%{opacity:0;transform:translateY(16px)}35%{opacity:.75}100%{opacity:0;transform:translateY(-30px)}}`;
  let strings = '';
  if (taken >= 0) {
    const [a, b] = spans[taken];
    const mid = (a + b) / 2;
    const dx = Math.cos((mid * Math.PI) / 180);
    const dy = Math.sin((mid * Math.PI) / 180);
    const go = (d, turn = 0) => `transform:translate(${px(dx * d)}px,${px(dy * d)}px) rotate(${turn}deg)`;
    css += `.pz-go{transform-origin:${PIE.x}px ${PIE.y}px;${go(30)};animation:pz-go ${LOOP}s ease-in-out infinite}${keyframes('pz-go', [[0, 'transform:none'], [at(1), 'transform:none'], [at(2.2), go(24)], [at(2.7), go(20)], [at(4), go(36, 2)], [at(5.4), go(32, -1)], [at(7), go(36, 1)], [at(8.2), 'transform:none'], [100, 'transform:none']])}
.pz-pull{animation:pz-pull ${LOOP}s ease-in-out infinite}${keyframes('pz-pull', [[0, 'opacity:0'], [at(1), 'opacity:0'], [at(1.5), 'opacity:1'], [at(7.6), 'opacity:1'], [at(8.1), 'opacity:0'], [100, 'opacity:0']])}`;
    // Cheese hangs between the cut edges, thick at the ends and thin in the middle.
    strings = `<g class="pz-pull">${[a, b].flatMap((edge, e) => [0.36, 0.56, 0.75].map((k, i) => {
      const [x, y] = polar(edge, (PIE.r - 22) * k);
      const [tx, ty] = [x + dx * 32, y + dy * 32];
      const sag = 5 + i * 3;
      return `<path d="M${px(x)} ${px(y)}Q${px((x + tx) / 2)} ${px((y + ty) / 2 + sag)} ${px(tx)} ${px(ty)}" stroke="${CHEESE}" stroke-width="${[8, 5.5, 7][(i + e) % 3]}" stroke-linecap="round"/>`;
    })).join('')}</g>`;
  }

  const plateRing = `<ellipse cx="${PIE.x}" cy="${PIE.y + 18}" rx="254" ry="252" fill="${INK}" fill-opacity=".3"/><circle cx="${PIE.x}" cy="${PIE.y}" r="250" fill="#E9EEF2" stroke="${INK}" stroke-width="6"/><circle cx="${PIE.x}" cy="${PIE.y}" r="234" stroke="#BCC7D1" stroke-width="4"/>`;
  const crumbs = Array.from({ length: 14 }, (_, i) => { const [x, y] = polar(i * 137, 40 + noise(i) * 165); return `<circle cx="${px(x)}" cy="${px(y)}" r="${px(2 + noise(i + 9) * 4)}" fill="#C98B45"/>`; }).join('');
  const pie = slices.length
    ? `${plateRing}${slices.map((l, i) => (i === taken ? '' : slice(l, i))).join('')}${strings}${taken >= 0 ? `<g class="pz-go">${slice(slices[taken], taken)}</g>` : ''}`
    : `${plateRing}${crumbs}`;
  const steam = slices.length ? [500, 590, 680].map((x, i) => `<path class="pz-steam" style="animation-delay:-${i * 1.2}s" d="M${x} 150q-22 -26 0 -52t0 -52" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" stroke-opacity=".8"/>`).join('') : '';

  const first = slices[0];
  const lines = !first ? ['CLEAN', 'PLATE'] : first.percentage >= 99.5 ? ['PLAIN', first.name.toUpperCase()] : [`${share(first.percentage)} OF`, 'THE PIE IS', first.name.toUpperCase()];
  let y = 24;
  const head = lines.map((line, i) => {
    const size = Math.max(36, displaySize(line, 286, i === 1 && lines.length > 2 ? 58 : 104));
    y += size * 0.8;
    const out = plateText(28, px(y), fitDisplay(line, size, 296), `d ${i === lines.length - 1 && first ? 'hot' : 'ink'}`, `font-size="${size}"`);
    y += 14;
    return out;
  }).join('');
  const menu = slices.map((l, i) => {
    const rowY = px(H - 66 - (slices.length - 1 - i) * 42);
    return `<g transform="translate(46 ${rowY - 9}) scale(.86)">${TOPPINGS[i % TOPPINGS.length](l.color, mixColor(l.color, INK, 0.4))}</g>${plateText(76, rowY, fitDisplay(l.name, 25, 146), 'd ink', 'font-size="25"')}${plateText(286, rowY, share(l.percentage), 'd ink', 'font-size="25" text-anchor="end"')}`;
  }).join('');
  const odd = slices.length > 2 ? slices[slices.length - 1] : null;
  const foot = !first ? 'Push some code to order.' : odd ? `${odd === slices[MOST - 1] && all.length > MOST ? `The ${odd.name} are` : `${fitMonoText(odd.name, 16, 220)} is`} the pineapple.` : 'Cut by bytes of code.';
  const cloth = `<path d="${Array.from({ length: 11 }, (_, i) => `M${i * 84 - 20} 0V${H}`).join('')}${Array.from({ length: 7 }, (_, i) => `M0 ${i * 84 + 30}H${W}`).join('')}" stroke="${mixColor(c.bg, '#FFFFFF', 0.12)}" stroke-width="38"/>`;
  const body = `${cloth}${pie}${steam}${head}${menu}${plateText(28, H - 22, fitMonoText(foot, 16, 420), 'm ink', 'font-size="16"')}`;
  return plate({ width: W, height: H, theme: own, css, body, title: first ? `A pizza cut by language: ${slices.map((l) => `${l.name} ${share(l.percentage)}`).join(', ')}` : 'An empty pizza plate' });
}
