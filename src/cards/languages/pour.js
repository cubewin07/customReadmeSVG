import { displayWidth, fitDisplay, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { keyframes } from '../plates/signature/motion.js';
import { hexOr, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#F6C445', text: '#1C1410', secondaryText: '#5A3D16', accent: '#D8321F', cardBg: '#F6C445', barBg: '#E0AC2C' };
const W = 840;
const H = 480;
const LOOP = 13;
const FILLED = 7;
const GLASS = { top: 118, bottom: 424, cx: 210, wTop: 132, wBottom: 98 };
const DEPTH = GLASS.bottom - GLASS.top - 18;

/** An aperitivo poster: the languages are poured into one glass, as deep as their share. */
export function renderPour(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const at = (s) => (s / LOOP) * 100;
  const all = (Array.isArray(data?.languages) ? data.languages : []).filter((l) => l && l.percentage > 0);
  const head = all.slice(0, 5).map((l) => ({ name: String(l.name || 'Code'), share: Number(l.percentage) || 0, color: hexOr(l.color, '#8A8A8A') }));
  const rest = all.slice(5).reduce((s, l) => s + (Number(l.percentage) || 0), 0);
  if (rest > 0.5) head.push({ name: `${all.length - 5} more`, share: rest, color: mixColor(c.text, c.bg, 0.25) });
  const sum = Math.max(1, head.reduce((s, l) => s + l.share, 0));

  // Heaviest at the bottom, each with its own stretch of the pour.
  let y = GLASS.bottom;
  let t = 0.1;
  let css = '';
  const layers = head.map((lang, i) => {
    const h = Math.max(9, (lang.share / sum) * DEPTH);
    const took = Math.max(0.4, (lang.share / sum) * (FILLED - 0.4));
    const top = y - h;
    css += `.pr-l${i}{transform-box:fill-box;transform-origin:50% 100%;animation:pr-l${i} ${LOOP}s linear infinite}${keyframes(`pr-l${i}`, [[0, 'transform:scaleY(0)'], [at(t), 'transform:scaleY(0)'], [at(t + took), 'transform:scaleY(1)'], [100, 'transform:scaleY(1)']])}
.pr-s${i}{opacity:0;animation:pr-s${i} ${LOOP}s step-end infinite}${keyframes(`pr-s${i}`, [[0, 'opacity:0'], [at(t), 'opacity:1'], [at(t + took), 'opacity:0'], [100, 'opacity:0']])}
.pr-n${i}{animation:pr-n${i} ${LOOP}s linear infinite}${keyframes(`pr-n${i}`, [[0, 'opacity:0;transform:translateX(34px)'], [at(t + 0.05), 'opacity:0;transform:translateX(34px)'], [at(t + 0.3), 'opacity:1;transform:translateX(-5px)'], [at(t + 0.4), 'opacity:1;transform:none'], [at(LOOP - 0.45), 'opacity:1;transform:none'], [at(LOOP - 0.2), 'opacity:0;transform:none'], [100, 'opacity:0;transform:translateX(34px)']])}`;
    const layer = { ...lang, top, h, i };
    y = top;
    t += took;
    return layer;
  });
  const surface = y;

  const half = (yy) => GLASS.wBottom + (GLASS.wTop - GLASS.wBottom) * ((GLASS.bottom - yy) / (GLASS.bottom - GLASS.top));
  const outline = `M${GLASS.cx - GLASS.wTop} ${GLASS.top}L${GLASS.cx - GLASS.wBottom} ${GLASS.bottom}H${GLASS.cx + GLASS.wBottom}L${GLASS.cx + GLASS.wTop} ${GLASS.top}`;
  const fill = layers.map((l) => `<g class="pr-l${l.i}"><rect x="${GLASS.cx - GLASS.wTop}" y="${px(l.top)}" width="${GLASS.wTop * 2}" height="${px(l.h + 1)}" fill="${l.color}"/><path d="M${GLASS.cx - GLASS.wTop} ${px(l.top)}h${GLASS.wTop * 2}" stroke="#FFFFFF" stroke-opacity=".45" stroke-width="4"/></g>`).join('');
  const stream = layers.map((l) => `<path class="pr-s${l.i}" d="M${GLASS.cx + 22} 0V${px(l.top + l.h)}" stroke="${l.color}" stroke-width="20"/>`).join('');
  const bubbles = Array.from({ length: 12 }, (_, i) => `<circle class="pr-b" cx="${px(GLASS.cx - 78 + ((i * 47) % 158))}" cy="${GLASS.bottom - 14}" r="${3 + (i % 4) * 1.6}" style="animation-delay:${px(-i * 0.43)}s;--up:${px(-(GLASS.bottom - surface - 26) * (0.7 + (i % 3) * 0.14))}px"/>`).join('');

  // Rows line up with the list, not the liquid, so thin layers stay readable.
  const rowH = 336 / Math.max(6, layers.length);
  const list = layers.map((l, i) => {
    const yy = 168 + i * rowH;
    const share = `${l.share >= 10 ? Math.round(l.share) : px(l.share)}%`;
    const line = `${l.name.toUpperCase()}  ${share}`;
    const big = i === 0 ? Math.round(Math.min(62, Math.max(40, (362 / displayWidth(line, 100)) * 100))) : 40;
    const base = i === 0 ? yy - 6 : yy + 2;
    return `<g class="pr-n${i}"><rect x="396" y="${px(base - big * 0.72)}" width="${i === 0 ? 24 : 16}" height="${px(big * 0.72)}" fill="${l.color}" stroke="${c.text}" stroke-width="3"/>${plateText(436, px(base), fitDisplay(l.name.toUpperCase(), big, 350 - displayWidth(share, big)), 'd ink', `font-size="${big}"`)}${plateText(W - 38, px(base), share, `d ${i ? 'ink' : 'hot'}`, `font-size="${big}" text-anchor="end"`)}</g>`;
  }).join('');

  css += `
.pr-all{animation:pr-all ${LOOP}s linear infinite}${keyframes('pr-all', [[0, 'transform:none'], [at(LOOP - 1.1), 'transform:none'], [at(LOOP - 0.12), `transform:translateY(${GLASS.bottom - GLASS.top + 10}px)`], [100, `transform:translateY(${GLASS.bottom - GLASS.top + 10}px)`]])}
.pr-b{opacity:0;animation:pr-b 5.2s linear infinite}@keyframes pr-b{0%{transform:translateY(0);opacity:0}10%{opacity:.8}85%{opacity:.8}100%{transform:translateY(var(--up));opacity:0}}
.pr-slice{animation:pr-slice ${LOOP}s linear infinite}${keyframes('pr-slice', [[0, 'transform:translate(30px,-190px) rotate(60deg)'], [at(FILLED), 'transform:translate(30px,-190px) rotate(60deg)'], [at(FILLED + 0.4), 'transform:translateY(12px) rotate(-8deg)'], [at(FILLED + 0.58), 'transform:translateY(-6px) rotate(4deg)'], [at(FILLED + 0.75), 'transform:none'], [at(LOOP - 0.5), 'transform:none'], [at(LOOP - 0.1), 'transform:translate(30px,-190px) rotate(60deg)'], [100, 'transform:translate(30px,-190px) rotate(60deg)']])}
.pr-straw{animation:pr-straw ${LOOP}s linear infinite}${keyframes('pr-straw', [[0, 'transform:translateY(-440px)'], [at(FILLED + 0.7), 'transform:translateY(-440px)'], [at(FILLED + 1), 'transform:translateY(8px)'], [at(FILLED + 1.15), 'transform:none'], [at(LOOP - 0.15), 'transform:none'], [100, 'transform:translateY(-440px)']])}`;

  const top = layers[0];
  const tagline = top ? `House blend, ${all.length} language${all.length === 1 ? '' : 's'}` : 'An empty glass';
  const slice = `<g transform="translate(${GLASS.cx - 104} ${GLASS.top + 4})"><g class="pr-slice"><circle r="46" fill="#FF8A1F" stroke="${c.text}" stroke-width="5"/><circle r="36" fill="#FFD9A0"/>${Array.from({ length: 8 }, (_, i) => `<path d="M0 0L${px(Math.cos((i * Math.PI) / 4 + 0.1) * 33)} ${px(Math.sin((i * Math.PI) / 4 + 0.1) * 33)}L${px(Math.cos((i * Math.PI) / 4 + 0.68) * 33)} ${px(Math.sin((i * Math.PI) / 4 + 0.68) * 33)}z" fill="#FF8A1F"/>`).join('')}</g></g>`;
  const straw = `<g class="pr-straw"><path d="M${GLASS.cx + 34} ${GLASS.bottom - 10}L${GLASS.cx + 84} 64L${GLASS.cx + 128} 40" stroke="${c.text}" stroke-width="18" stroke-linejoin="round" fill="none"/><path d="M${GLASS.cx + 34} ${GLASS.bottom - 10}L${GLASS.cx + 84} 64L${GLASS.cx + 128} 40" stroke="#FFF8EE" stroke-width="10" stroke-dasharray="14 12" fill="none"/></g>`;
  const defs = `<clipPath id="pr-glass"><path d="${outline}z"/></clipPath>`;
  const body = `
    <circle cx="${GLASS.cx}" cy="264" r="178" fill="${mixColor(c.bg, c.hot, c.bg === OWN.bg ? 0.88 : 0.3)}"/>
    ${stream}
    <g clip-path="url(#pr-glass)"><path d="${outline}z" fill="#FFFFFF" fill-opacity=".3"/>${layers.length ? straw : ''}<g class="pr-all">${fill}<g fill="#FFFFFF" fill-opacity=".7">${bubbles}</g></g></g>
    <g>${layers.length ? `<clipPath id="pr-over"><rect width="${W}" height="${GLASS.top}"/></clipPath><g clip-path="url(#pr-over)">${straw}</g>` : ''}</g>
    <path d="${outline}" stroke="${c.text}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" fill="none"/>
    <path d="M${px(GLASS.cx - half(170) + 22)} 170L${px(GLASS.cx - half(330) + 20)} 330" stroke="#FFFFFF" stroke-opacity=".75" stroke-width="10" stroke-linecap="round"/>
    ${layers.length ? slice : ''}
    <path d="M60 ${GLASS.bottom + 8}H360" stroke="${c.text}" stroke-width="9" stroke-linecap="round"/>
    ${plateText(396, 56, fitMonoText(options.username ? `@${options.username}` : 'Languages', 18, 400), 'm ink', 'font-size="18"')}
    ${plateText(396, 92, fitDisplay(tagline.toUpperCase(), 34, 406), 'd hot', 'font-size="34"')}
    ${list || plateText(396, 190, 'No languages to pour yet.', 'm ink', 'font-size="18"')}`;
  return plate({ width: W, height: H, theme: own, css, defs, body, title: `Languages poured into a glass: ${layers.map((l) => `${l.name} ${px(l.share)}%`).join(', ') || 'none yet'}` });
}
