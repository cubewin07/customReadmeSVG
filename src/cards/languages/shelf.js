import { displayWidth, fitDisplay, fitMonoText, inkOn, mixColor, plate, plateText } from '../../svg/plate.js';
import { keyframes } from '../plates/signature/motion.js';
import { hexOr, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#F2E6CF', text: '#2A1B12', secondaryText: '#75604C', accent: '#C8402B', cardBg: '#F2E6CF', barBg: '#E2D2B4' };
const W = 840;
const H = 450;
const LOOP = 12;
const BOARD = 372;
const LEFT = 44;
const ROOM = W - LEFT * 2;
const MAX = 8;

/** A little mark for each spine, the way paperback imprints have one. */
const MARKS = [
  (r) => `<circle r="${r}"/>`,
  (r) => `<path d="M0 ${-r}L${r} ${r}H${-r}z"/>`,
  (r) => `<path d="M${-r} ${-r}h${2 * r}v${2 * r}h${-2 * r}z"/>`,
  (r) => `<path d="M0 ${-r}L${r} 0L0 ${r}L${-r} 0z"/>`,
];

/** Languages as books on a shelf: the more code, the thicker the spine. */
export function renderShelf(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const at = (s) => (s / LOOP) * 100;
  const all = (Array.isArray(data?.languages) ? data.languages : []).filter((l) => l && l.percentage > 0);
  const shown = all.slice(0, MAX);
  const sum = Math.max(1, shown.reduce((s, l) => s + Number(l.percentage), 0));
  const gap = 5;
  const free = ROOM - 64 - shown.length * (44 + gap);

  let x = LEFT;
  let css = '';
  const turn = shown.length ? (LOOP - 1) / shown.length : 1;
  const books = shown.map((lang, i) => {
    const share = Number(lang.percentage);
    const w = Math.round(44 + (share / sum) * free);
    const h = [262, 226, 248, 208, 238, 216, 254, 222][i % 8];
    const color = hexOr(lang.color, '#8A7B6A');
    const ink = inkOn(color);
    const shade = mixColor(color, '#000000', 0.26);
    const full = String(lang.name || 'Code').toUpperCase();
    const room = h - (i % 3 === 2 ? 82 : 116);
    const size = Math.floor(Math.max(24, Math.min(w * 0.72, 66, (room / displayWidth(full, 100)) * 100)));
    const name = fitDisplay(full, size, room + 2);
    const t = 0.25 + i * turn;
    // Each book is pulled up in turn, and its bookmark pops out with the real share.
    css += `.sh-b${i}{animation:sh-b${i} ${LOOP}s linear infinite}${keyframes(`sh-b${i}`, [[0, 'transform:translateY(0)'], [at(t), 'transform:translateY(0)'], [at(t + 0.18), 'transform:translateY(-34px)'], [at(t + 0.28), 'transform:translateY(-27px)'], [at(t + turn * 0.82), 'transform:translateY(-29px)'], [at(t + turn * 0.82 + 0.16), 'transform:translateY(3px)'], [at(t + turn * 0.82 + 0.24), 'transform:translateY(0)'], [100, 'transform:translateY(0)']])}
.sh-t${i}{animation:sh-t${i} ${LOOP}s linear infinite}${keyframes(`sh-t${i}`, [[0, 'transform:translateY(40px) scale(.2)'], [at(t + 0.1), 'transform:translateY(40px) scale(.2)'], [at(t + 0.3), 'transform:translateY(-6px) scale(1.06)'], [at(t + 0.4), 'transform:none'], [at(t + turn * 0.78), 'transform:none'], [at(t + turn * 0.78 + 0.14), 'transform:translateY(40px) scale(.2)'], [100, 'transform:translateY(40px) scale(.2)']])}`;
    const pct = `${share >= 10 ? Math.round(share) : px(share)}%`;
    const tagW = Math.max(44, displayWidth(pct, 30) + 18);
    const band = i % 3 === 0 ? `<path d="M0 ${-h + 22}h${w}M0 ${-h + 34}h${w}" stroke="${ink}" stroke-width="4"/>` : i % 3 === 1 ? `<rect y="${-h + 14}" width="${w}" height="30" fill="${shade}"/>` : `<rect y="-60" width="${w}" height="60" fill="${shade}"/>`;
    const svg = `<g transform="translate(${x} ${BOARD})"><g class="sh-b${i}">
      <g transform="translate(${px(w / 2)} ${-h})"><g class="sh-t${i}"><path d="M${px(-tagW / 2)} 12v-58h${px(tagW)}v58z" fill="${i ? c.text : c.hot}"/>${plateText(0, -14, pct, 'd', `font-size="30" text-anchor="middle" fill="${i ? c.bg : '#FFF8EE'}"`)}</g></g>
      <rect y="${-h}" width="${w}" height="${h}" rx="3" fill="${color}"/><rect y="${-h}" width="6" height="${h}" fill="${shade}"/>${band}
      <g transform="translate(${px(w / 2 + 3 + size * 0.36)} -70) rotate(-90)">${plateText(0, 0, name, 'd', `font-size="${size}" fill="${ink}"`)}</g>
      <g transform="translate(${px(w / 2 + 3)} -32)" fill="${ink}">${MARKS[i % MARKS.length](Math.min(13, w * 0.2))}</g></g></g>`;
    x += w + gap;
    return svg;
  });

  // Whatever is left is one thin volume, leaning on the rest.
  const extra = all.length - shown.length;
  const lean = extra > 0 ? `<g transform="translate(${x + 6} ${BOARD}) rotate(9 0 0)"><rect y="-196" width="34" height="196" rx="3" fill="${c.mut}"/><g transform="translate(26 -22) rotate(-90)">${plateText(0, 0, `${extra} MORE`, 'd', `font-size="28" fill="${c.bg}"`)}</g></g>` : '';
  // A bookworm commutes along the front of the shelf.
  const worm = `<g class="sh-w"><g fill="${c.hot}">${[0, 1, 2, 3].map((i) => `<circle class="sh-s" cx="${-i * 15}" cy="0" r="${11 - i}" style="animation-delay:${px(-i * 0.14)}s"/>`).join('')}</g><g class="sh-s"><circle cx="2" cy="-3" r="6" fill="#FFF8EE" stroke="${c.text}" stroke-width="2.5"/><circle cx="4" cy="-3" r="2" fill="${c.text}"/></g></g>`;
  css += `.sh-w{transform:translate(${W - 120}px,${BOARD - 9}px);animation:sh-w ${LOOP}s linear infinite}${keyframes('sh-w', [[0, `transform:translate(-20px,${BOARD - 9}px)`], [100, `transform:translate(${W + 70}px,${BOARD - 9}px)`]])}
.sh-s{animation:sh-s .56s ease-in-out infinite alternate}@keyframes sh-s{from{transform:translateY(0)}to{transform:translateY(-9px)}}`;

  const title = shown.length ? `${all.length} ${all.length === 1 ? 'LANGUAGE' : 'LANGUAGES'}, READ AND WRITTEN` : 'AN EMPTY SHELF';
  const body = `
    <rect y="${BOARD}" width="${W}" height="${H - BOARD}" fill="${mixColor(c.bg, '#7A4A22', 0.85)}"/><rect y="${BOARD}" width="${W}" height="9" fill="${mixColor(c.bg, '#4A2A12', 0.9)}"/>
    ${books.join('')}${lean}${worm}
    ${plateText(LEFT, 422, fitDisplay(title, 36, 560), 'd', 'font-size="36" fill="#FFF4DE"')}
    ${plateText(W - LEFT, 420, fitMonoText(options.username ? `@${options.username}` : '', 18, 210), 'm', 'font-size="18" text-anchor="end" fill="#FFE0B0"')}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `A bookshelf of languages: ${shown.map((l) => `${l.name} ${px(Number(l.percentage))}%`).join(', ') || 'none yet'}` });
}
