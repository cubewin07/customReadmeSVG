import { displaySize, fitDisplay, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { count, hexOr, inks, ownTheme, px } from '../variants.js';
import { keyframes } from './signature/motion.js';

const OWN = { bg: '#D9362B', text: '#FFF4DC', secondaryText: '#FFC9A8', accent: '#FFD23F', cardBg: '#D9362B', barBg: '#B92A20' };
const W = 840;
const H = 570;
const LOOP = 13;
const MAX_LAYERS = 7;
const X = 44; // left edge of the buns
const BUN = 380;
const BASE = 520; // where the bottom bun sits
const FILLING = 214;
const THIN = 17;

const percent = (n) => (n < 0.1 ? '<0.1%' : `${n >= 10 ? Math.round(n) : Math.round(n * 10) / 10}%`);
const weigh = (bytes) => (bytes >= 1e9 ? `${px(bytes / 1e9)} GB` : bytes >= 1e6 ? `${px(bytes / 1e6)} MB` : bytes >= 1e3 ? `${Math.round(bytes / 1e3)} KB` : `${count(bytes)} B`);

/** Fillings take turns at being a patty, cheese, lettuce and tomato. Each is drawn from its top edge down. */
const FILLINGS = [
  (h, color) => `<rect x="${X + 4}" width="${BUN - 8}" height="${h}" rx="${px(Math.min(20, h / 2))}" fill="${color}"/><path d="M${X + 40} ${px(h * 0.55)}h26m40 ${px(-h * 0.12)}h18m52 ${px(h * 0.16)}h30m48 ${px(-h * 0.1)}h20m40 ${px(h * 0.08)}h16" stroke="${mixColor(color, '#000000', 0.3)}" stroke-width="5" stroke-linecap="round"/>`,
  (h, color) => `<path d="M${X - 8} 0H${X + BUN + 8}V${px(h)}H${X + 330}l-26 15l-26 -15H${X + 170}l-34 22l-34 -22H${X - 8}z" fill="${color}" stroke="${color}" stroke-width="4" stroke-linejoin="round"/>`,
  (h, color) => `<path d="M${X - 12} 3Q${X + BUN / 2} -5 ${X + BUN + 12} 3V${px(h - 3)}${'q-10 13 -20.2 0t-20.2 0'.repeat(10)}z" fill="${color}"/><path d="M${X + 6} ${px(h * 0.45)}H${X + BUN - 6}" stroke="${mixColor(color, '#FFFFFF', 0.35)}" stroke-width="3" stroke-dasharray="30 16"/>`,
  (h, color) => `<rect x="${X + 14}" width="172" height="${h}" rx="${px(Math.min(9, h / 2))}" fill="${color}"/><rect x="${X + 194}" width="172" height="${h}" rx="${px(Math.min(9, h / 2))}" fill="${color}"/><path d="M${X + 30} 5h140M${X + 210} 5h140" stroke="${mixColor(color, '#FFFFFF', 0.4)}" stroke-width="3" stroke-linecap="round"/>`,
];

/** The stack as a burger: one filling per language, as thick as its share, with the biggest at the bottom. */
export function renderBurger(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const hidden = new Set(String(options.hide || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean));
  const all = (Array.isArray(data?.languages) ? data.languages : []).filter((l) => l && l.size > 0 && !hidden.has(String(l.name).toLowerCase())).sort((a, b) => b.size - a.size);
  const bytes = all.reduce((s, l) => s + l.size, 0);
  const shown = all.length > MAX_LAYERS ? all.slice(0, MAX_LAYERS - 1) : all;
  const rest = all.slice(shown.length);
  const layers = shown.map((l) => ({ name: String(l.name || 'Code'), color: hexOr(l.color, '#8A8A8A'), size: l.size }));
  if (rest.length) layers.push({ name: `${rest.length} more`, color: '#F7E7B4', size: rest.reduce((s, l) => s + l.size, 0) });
  const spare = FILLING - THIN * layers.length;
  layers.forEach((l) => { l.share = (l.size / bytes) * 100; l.h = Math.round(THIN + (l.size / bytes) * spare); });

  const at = (s) => (s / LOOP) * 100;
  const gone = LOOP - 0.9;
  // Everything falls from above the card, lands with a squash, and leaves together at the end.
  const drop = (id, t) => `.bg-${id}{transform-box:fill-box;transform-origin:50% 100%;animation:bg-${id} ${LOOP}s linear infinite}${keyframes(`bg-${id}`, [[0, 'transform:translateY(-620px)'], [at(t), 'transform:translateY(-620px)'], [at(t + 0.32), 'transform:none'], [at(t + 0.4), 'transform:scale(1.05,.8)'], [at(t + 0.52), 'transform:scale(.98,1.06)'], [at(t + 0.64), 'transform:none'], [100, 'transform:none']])}`;
  const show = (id, t) => `.bg-${id}{animation:bg-${id} ${LOOP}s linear infinite}${keyframes(`bg-${id}`, [[0, 'opacity:0'], [at(t), 'opacity:0'], [at(t + 0.15), 'opacity:1'], [at(gone), 'opacity:1'], [at(gone + 0.3), 'opacity:0'], [100, 'opacity:0']])}`;

  let y = BASE;
  let css = '';
  const step = Math.min(44, 300 / Math.max(1, layers.length));
  const listTop = BASE + 6 - step * (layers.length - 1);
  const burger = [];
  const menu = [];
  layers.forEach((layer, i) => {
    y -= layer.h;
    const t = 0.5 + i * 0.55;
    css += drop(`l${i}`, t) + show(`t${i}`, t + 0.35);
    const rowY = listTop + (layers.length - 1 - i) * step;
    const mid = y + layer.h / 2;
    burger.push(`<g transform="translate(0 ${px(y)})"><g class="bg-l${i}">${FILLINGS[i % FILLINGS.length](layer.h, layer.color)}</g></g>`);
    menu.push(`<g class="bg-t${i}"><path d="M${X + BUN + 14} ${px(mid)}H458L484 ${px(rowY - 9)}H500" stroke="${c.mut}" stroke-width="2.5"/>${plateText(510, px(rowY), fitDisplay(layer.name, 27, 190), 'd ink', 'font-size="27"')}${plateText(W - 30, px(rowY), percent(layer.share), 'd hot', 'font-size="27" text-anchor="end"')}</g>`);
  });
  const lid = 0.5 + layers.length * 0.55;
  css += `${drop('lid', lid)}${drop('pick', lid + 0.5)}
.bg-all{animation:bg-all ${LOOP}s linear infinite}${keyframes('bg-all', [[0, 'transform:none'], [at(gone), 'transform:none'], [at(gone + 0.2), 'transform:translateX(24px)'], [at(LOOP - 0.12), 'transform:translateX(-620px)'], [100, 'transform:translateX(-620px)']])}
.bg-flag{animation:bg-flag 1s ease-in-out infinite alternate}@keyframes bg-flag{from{transform:skewY(-4deg)}to{transform:skewY(4deg)}}`;

  const seeds = [[86, -58], [128, -78], [176, -62], [214, -86], [262, -66], [306, -78], [346, -50], [240, -40], [146, -40]].map(([sx, sy]) => `<ellipse cx="${X + sx - 24}" cy="${sy}" rx="8" ry="4.5" transform="rotate(${(sx % 40) - 20} ${X + sx - 24} ${sy})" fill="#FFF0C9"/>`).join('');
  const title = all.length ? 'THE FULL STACK' : 'JUST THE BUN';
  const size = displaySize(title, W - 60, 104);
  const owner = data?.login || options.username || '';
  const order = all.length ? `${owner ? `@${owner}'s order: ` : ''}${all.length} language${all.length === 1 ? '' : 's'}, ${weigh(bytes)} of code` : 'No code to put in it yet.';
  const tiles = Array.from({ length: 22 }, (_, i) => `M${i * 40} ${i % 2 ? H - 13 : H - 26}h40v13h-40z`).join('');
  const body = `
    <rect y="${H - 26}" width="${W}" height="26" fill="#FFF4DC"/><path d="${tiles}" fill="#1D1410"/>
    ${plateText(28, px(22 + size * 0.75), title, 'd ink', `font-size="${size}"`)}
    ${plateText(31, px(50 + size * 0.75), fitMonoText(order, 18, W - 62), 'm mut', 'font-size="18"')}
    <g class="bg-all"><ellipse cx="${X + BUN / 2}" cy="${BASE + 32}" rx="236" ry="13" fill="#FFFFFF"/><path d="M${X} ${BASE}H${X + BUN}V${BASE + 8}q0 24 -26 24H${X + 26}q-26 0 -26 -24z" fill="#D98E3F"/>
      ${burger.join('')}
      <g transform="translate(0 ${px(y)})"><g class="bg-pick"><path d="M${X + BUN / 2} -84V-150" stroke="#F3DDB0" stroke-width="5"/><g transform="translate(${X + BUN / 2} -150)"><g class="bg-flag"><path d="M0 0H64L50 14L64 28H0z" fill="${c.hot}"/></g></g></g>
      <g class="bg-lid"><path d="M${X - 4} 0Q${X - 6} -104 ${X + BUN / 2} -104T${X + BUN + 4} 0q0 4 -6 4H${X + 2}q-6 0 -6 -4z" fill="#E8A44C"/><path d="M${X + 34} -52Q${X + 70} -88 ${X + 140} -92" stroke="#F6C57E" stroke-width="9" stroke-linecap="round"/>${seeds}</g></g>
    </g>
    ${menu.join('')}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `A stack of languages as a burger: ${layers.map((l) => `${l.name} ${percent(l.share)}`).join(', ') || 'only the bun'}` });
}
