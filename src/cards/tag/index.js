import { displayWidth, fitDisplay, fitMonoText, inkOn, mixColor, monoTextWidth, plate, plateText } from '../../svg/plate.js';
import { hexOr, ownTheme, px } from '../variants.js';
import { drawIcon } from './icons.js';

/**
 * One fact as a picture: a label, a value and an animated icon. The height is fixed and the width follows
 * the words, so tags set to the same `height` in a README line up in a row, and each can have its own link.
 */
const H = 132;
const VALUE_MAX = 640;
const VALUE_SIZES = [58, 36];
/** Smaller, for frames with a border under the words. */
const BORDERED_SIZES = [52, 36];
const LABEL_SIZE = 22;
const CREAM = '#FFF8EE';
const NIGHT = '#120D08';
const OWN = { bg: '#1238B8', text: CREAM, secondaryText: '#C9D3F5', accent: '#FF7A2F' };

const luminance = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
/** The first colour that reads on every surface, or else the one that comes closest. */
function readable(colors, surfaces, enough = 3) {
  const worst = (color) => Math.min(...surfaces.map((s) => contrast(color, s)));
  return colors.find((color) => worst(color) >= enough) || [...colors].sort((a, b) => worst(b) - worst(a))[0];
}

/** Letters the embedded fonts lack are squeezed to the measured width, so no alphabet can overflow. */
const covered = (value) => /^[ -~]*$/.test(value);
const wide = (value) => [...value].filter((char) => char.codePointAt(0) >= 0x1100).length;
const squeeze = (value, width) => (covered(value) ? '' : ` textLength="${px(width)}" lengthAdjust="spacingAndGlyphs"`);

function setWords(label, value, [largest, smallest]) {
  const shownLabel = fitMonoText(label, LABEL_SIZE, VALUE_MAX);
  const measure = (text, size) => displayWidth(text, size) + wide(text) * size * 0.45;
  const natural = measure(value, 1);
  const size = Math.floor(Math.max(smallest, Math.min(largest, VALUE_MAX / Math.max(0.01, natural))));
  const shown = natural * size <= VALUE_MAX ? value : fitDisplay(value, size, VALUE_MAX - wide(value) * size * 0.45);
  const valueWidth = measure(shown, size);
  const labelWidth = monoTextWidth(shownLabel, LABEL_SIZE) + wide(shownLabel) * LABEL_SIZE * 0.45;
  return {
    width: Math.ceil(Math.max(valueWidth, labelWidth, 60)),
    draw(x, ink, labelInk) {
      const lift = largest === VALUE_SIZES[0] ? 0 : 3;
      const y = shownLabel ? 104 - lift * 2 : H / 2 + size * 0.4;
      return `${shownLabel ? plateText(x, 45 - lift / 3, shownLabel, 'm', `font-size="${LABEL_SIZE}" fill="${labelInk}"${squeeze(shownLabel, labelWidth)}`) : ''}${plateText(px(x), px(y), shown, 'd', `font-size="${size}" fill="${ink}"${squeeze(shown, valueWidth)}`)}`;
    },
  };
}

/** An admission ticket: the icon on the stub, a dashed tear line, and a bitten right edge. */
function ticket(words, icon, { fill, hot }) {
  const tear = icon ? 130 : 0;
  const x = tear + (icon ? 30 : 34);
  const w = Math.ceil(x + words.width + 42);
  const [left, right, top, foot] = [4, w - 4, 6, H - 6];
  const notch = (y, sweep) => (icon ? `H${tear + (sweep ? -11 : 11)}a11 11 0 0 0 ${sweep ? 22 : -22} 0` : '') + (y === top ? `H${right}` : `H${left + 12}`);
  const bites = Array.from({ length: 5 }, () => 'v8a8 8 0 0 0 0 16').join('');
  const shape = `M${left + 12} ${top}${notch(top, 1)}${bites}H${right}${notch(foot, 0)}a12 12 0 0 1 -12 -12V${top + 12}a12 12 0 0 1 12 -12z`;
  const ink = readable([CREAM, NIGHT], [fill], 4.5);
  const k = readable([fill, NIGHT, CREAM], [hot], 3);
  const a = readable([CREAM, NIGHT, fill], [k, hot], 2);
  return {
    w,
    css: `.tg-shine{transform:translateX(-160px);animation:tg-shine 7s ease-in-out infinite}@keyframes tg-shine{0%,62%{transform:translateX(-160px)}88%,100%{transform:translateX(${w + 60}px)}}`,
    defs: `<clipPath id="tg-shape"><path d="${shape}"/></clipPath>`,
    colors: { k, a, s: hot },
    at: [68, 66],
    under: `<g clip-path="url(#tg-shape)"><rect width="${w}" height="${H}" fill="${fill}"/>${icon ? `<rect width="${tear}" height="${H}" fill="${hot}"/>` : ''}</g>`,
    over: `${icon ? `<path d="M${tear} 24V${H - 20}" stroke="${ink}" stroke-width="4" stroke-dasharray="3 9" stroke-linecap="round"/>` : ''}${words.draw(x, ink, readable([mixColor(hot, CREAM, 0.45), ink], [fill], 4.5))}<g clip-path="url(#tg-shape)"><path class="tg-shine" d="M40 0H84L44 ${H}H0z" fill="#FFFFFF" fill-opacity=".22"/></g>`,
  };
}

/** A postage stamp: perforated paper, and a postmark that comes down on the corner. */
function stamp(words, icon, { fill, hot }) {
  const pitch = 17;
  const x = icon ? 142 : 40;
  const across = Math.ceil((x + words.width + 122) / pitch);
  const w = across * pitch + 12;
  const down = 7;
  const side = (n, dx, dy) => Array.from({ length: n }, () => `l${dx * 3} ${dy * 3}a5.5 5.5 0 0 0 ${dx * 11} ${dy * 11}l${dx * 3} ${dy * 3}`).join('');
  const shape = `M6 6${side(across, 1, 0)}${side(down, 0, 1)}${side(across, -1, 0)}${side(down, 0, -1)}z`;
  const ink = readable([CREAM, NIGHT], [fill], 4.5);
  const k = readable([CREAM, NIGHT], [fill], 3);
  const a = readable([hot, CREAM, NIGHT], [k, fill], 1.8);
  const mark = readable([CREAM, NIGHT], [fill], 3);
  return {
    w,
    css: `.tg-post{transform-origin:${w - 74}px 66px;animation:tg-post 9s ease-in infinite}@keyframes tg-post{0%,3%{transform:scale(1.7);opacity:0}6%{transform:scale(1);opacity:.75}7%{transform:scale(1.05)}8.5%,94%{transform:scale(1);opacity:.75}98%,100%{transform:scale(1);opacity:0}}`,
    defs: '',
    colors: { k, a, s: fill },
    at: [78, 66],
    under: `<path d="${shape}" fill="#FBF1DC" stroke="#CDB98F" stroke-width="1.5"/><rect x="18" y="18" width="${w - 36}" height="${H - 37}" fill="${fill}"/>`,
    over: `${words.draw(x, ink, readable([mixColor(hot, CREAM, 0.45), ink], [fill], 4.5))}<g class="tg-post" opacity=".75" stroke="${mark}" stroke-width="4"><circle cx="${w - 74}" cy="66" r="34"/><circle cx="${w - 74}" cy="66" r="23"/><path d="${[-21, -7, 7, 21].map((d) => `M${w - 122} ${66 + d}q12 -8 24 0t24 0t24 0t24 0`).join('')}"/></g>`,
  };
}

/** A neon sign: a glowing tube round a dark board, with a letter that flickers now and then. */
function neon(words, icon, { fill, hot }) {
  const x = icon ? 138 : 38;
  const w = Math.ceil(x + words.width + 40);
  const board = mixColor(fill, '#000000', 0.82);
  const tube = readable([hot, mixColor(hot, '#FFFFFF', 0.4), CREAM], [board], 4);
  const lit = mixColor(tube, '#FFFFFF', 0.82);
  const glow = (body) => `<g filter="url(#tg-glow)">${body}</g>${body}`;
  const second = readable([mixColor(fill, '#FFFFFF', 0.55)], [board]);
  return {
    w,
    css: '.tg-tube{animation:tg-tube 6s linear infinite}@keyframes tg-tube{0%,70%,73%,76%,81%,100%{opacity:1}71.5%,74.5%{opacity:.35}79%{opacity:.7}}.tg-hum{animation:tg-hum 3s ease-in-out infinite alternate}@keyframes tg-hum{from{opacity:1}to{opacity:.72}}',
    defs: `<filter id="tg-glow" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>`,
    colors: { k: lit, a: tube, s: board },
    at: [78, 66],
    under: `<rect x="3" y="3" width="${w - 6}" height="${H - 6}" rx="20" fill="${board}"/><g class="tg-hum">${glow(`<rect x="12" y="12" width="${w - 24}" height="${H - 24}" rx="14" stroke="${second}" stroke-width="5"/>`)}</g>${icon ? `<circle cx="78" cy="66" r="40" fill="${tube}" fill-opacity=".5" filter="url(#tg-glow)"/>` : ''}`,
    over: `<g class="tg-tube"><g filter="url(#tg-glow)">${words.draw(x, tube, second)}</g>${words.draw(x, lit, mixColor(second, '#FFFFFF', 0.5))}</g>`,
  };
}

const LAYOUTS = { ticket: [ticket, VALUE_SIZES], stamp: [stamp, BORDERED_SIZES], neon: [neon, BORDERED_SIZES] };
const clean = (value, max) => [...String(value ?? '').replace(/\s+/g, ' ').trim()].slice(0, max).join('');

export const tagCard = {
  id: 'tag',
  title: 'Tag',
  cacheTtlMs: 3600000,

  // Everything on a tag comes from its options, so nothing is asked of GitHub.
  async fetchData(username) {
    return { login: username };
  },

  renderSvg(data, theme, options = {}) {
    const own = ownTheme(OWN, theme, options);
    const base = hexOr(own.bg, OWN.bg);
    // A theme's background is the page's own colour, so the tag is lifted off it.
    const fill = options.theme && !options.bg ? mixColor(base, hexOr(own.text, inkOn(base)), 0.14) : base;
    const colors = { fill, hot: hexOr(own.accent, OWN.accent) };

    const value = clean(options.value, 80) || `@${data?.login || options.username || 'github'}`;
    const label = clean(options.value ? options.label : options.label || 'GitHub', 40);
    const icon = clean(options.icon, 16);

    const layout = String(options.layout || '').toLowerCase();
    const [draw, sizes] = Object.hasOwn(LAYOUTS, layout) ? LAYOUTS[layout] : LAYOUTS.ticket;
    const frame = draw(setWords(label, value, sizes), icon, colors);
    const picture = icon ? drawIcon(icon, frame.colors) : { css: '', defs: '', body: '' };
    return plate({
      width: frame.w,
      height: H,
      theme: { ...own, bg: 'transparent' },
      css: `${frame.css}${picture.css}`,
      defs: `${frame.defs}${picture.defs || ''}`,
      body: `${frame.under}<g transform="translate(${frame.at.join(' ')})">${picture.body}</g>${frame.over}`,
      title: label ? `${label}: ${value}` : value,
    });
  },
};

export default tagCard;
