import { displayWidth, fitDisplay, fitMonoText, inkOn, plate, plateText } from '../../svg/plate.js';
import { keyframes } from '../plates/signature/motion.js';
import { firstName, hexOr, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#141414', text: '#F7F3E9', secondaryText: '#9C968A', accent: '#FF5A36', cardBg: '#141414', barBg: '#2B2A27' };
const W = 840;
const H = 500;
const LOOP = 12;
const SYMBOLS = {
  javascript: 'Js', typescript: 'Ts', python: 'Py', java: 'Ja', swift: 'Sw', html: 'Ht', css: 'Cs', scss: 'Sc', 'c#': 'C#', 'c++': 'C+',
  c: 'C', go: 'Go', rust: 'Rs', ruby: 'Rb', php: 'Ph', kotlin: 'Kt', shell: 'Sh', dart: 'Da', vue: 'Vu', svelte: 'Sv', 'jupyter notebook': 'Nb',
  dockerfile: 'Dk', metal: 'Mt', 'objective-c': 'Oc', lua: 'Lu', r: 'R', scala: 'Sa', elixir: 'Ex', haskell: 'Hs', zig: 'Zg',
};

export const symbolFor = (name) => SYMBOLS[String(name).toLowerCase()]
  || (String(name).replace(/[^A-Za-z0-9]/g, '').slice(0, 2) || '??').replace(/^./, (s) => s.toUpperCase()).replace(/.$/, (s, i) => (i ? s.toLowerCase() : s));

const share = (n) => n < 0.1 ? '<0.1%' : `${n >= 10 ? Math.round(n) : Math.round(n * 10) / 10}%`;

/** The languages as a periodic table: one element each, numbered by rank. */
export function renderElements(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const at = (s) => (s / LOOP) * 100;
  const all = (Array.isArray(data?.languages) ? data.languages : []).filter((l) => l && l.percentage > 0)
    .map((l) => ({ name: String(l.name || 'Code'), share: Number(l.percentage) || 0, color: hexOr(l.color, '#8A8A8A') }));
  const owner = firstName(options.name || options.username || data?.login || 'my code');

  let css = '';
  const tile = (lang, i, x, y, w, h) => {
    const ink = inkOn(lang.color);
    const big = w > 200;
    const sym = symbolFor(lang.name);
    const symSize = px(Math.min(big ? 170 : 48, ((w - 20) / displayWidth(sym, 100)) * 100));
    const t = 0.2 + i * 0.16;
    css += `.el-t${i}{transform-box:fill-box;transform-origin:center;animation:el-t${i} ${LOOP}s linear infinite}${keyframes(`el-t${i}`, [[0, 'transform:scaleX(0)'], [at(t), 'transform:scaleX(0)'], [at(t + 0.22), 'transform:scaleX(1.08)'], [at(t + 0.34), 'transform:scaleX(1)'], [at(LOOP - 0.5), 'transform:scaleX(1)'], [at(LOOP - 0.2), 'transform:scaleX(0)'], [100, 'transform:scaleX(0)']])}
.el-g${i}{opacity:0;animation:el-g${i} ${LOOP}s linear infinite}${keyframes(`el-g${i}`, [[0, 'opacity:0'], [at(4 + i * 0.45), 'opacity:0'], [at(4.2 + i * 0.45), 'opacity:.45'], [at(4.55 + i * 0.45), 'opacity:0'], [100, 'opacity:0']])}`;
    return `<g class="el-t${i}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${lang.color}"/><g fill="${ink}">
      ${plateText(x + 8, y + (big ? 30 : 17), i + 1, 'm', `font-size="${big ? 22 : 13}"`)}
      ${plateText(x + w - 8, y + (big ? 42 : 19), share(lang.share), 'd', `font-size="${big ? 40 : 17}" text-anchor="end"`)}
      ${plateText(px(x + w / 2), px(y + (big ? h * 0.68 : h * 0.72)), sym, 'd', `font-size="${symSize}" text-anchor="middle"`)}
      ${plateText(px(x + w / 2), y + h - (big ? 22 : 8), fitMonoText(lang.name, big ? 22 : 12, w - 12), 'm', `font-size="${big ? 22 : 12}" text-anchor="middle"`)}
    </g><rect class="el-g${i}" x="${x}" y="${y}" width="${w}" height="${h}" fill="#FFFFFF"/></g>`;
  };

  // The leading element is drawn large; the next twelve fill a 4 by 3 block.
  const top = 108;
  const small = { w: 114.5, h: 96, gap: 8 };
  const heroW = 292;
  const heroH = small.h * 3 + small.gap * 2;
  const shown = all.slice(0, 13);
  const tiles = shown.map((lang, i) => {
    if (i === 0) return tile(lang, 0, 28, top, heroW, heroH);
    const n = i - 1;
    return tile(lang, i, 28 + heroW + 10 + (n % 4) * (small.w + small.gap), top + Math.floor(n / 4) * (small.h + small.gap), small.w, small.h);
  }).join('');
  const empties = Array.from({ length: Math.max(0, 13 - Math.max(1, shown.length)) }, (_, k) => {
    const n = Math.max(0, shown.length - 1) + k;
    return `<rect x="${28 + heroW + 10 + (n % 4) * (small.w + small.gap) + 1}" y="${top + Math.floor(n / 4) * (small.h + small.gap) + 1}" width="${small.w - 2}" height="${small.h - 2}" stroke="${c.step(0.2)}" stroke-width="2" stroke-dasharray="6 6"/>`;
  }).join('');

  // Every share laid end to end.
  const sum = Math.max(1, all.reduce((s, l) => s + l.share, 0));
  let x = 28;
  const bar = all.map((l) => {
    const w = (l.share / sum) * (W - 56);
    const part = `<rect x="${px(x)}" y="440" width="${px(w)}" height="20" fill="${l.color}"/>`;
    x += w;
    return part;
  }).join('');
  css += `
.el-bar{transform-origin:28px 450px;animation:el-bar ${LOOP}s linear infinite}${keyframes('el-bar', [[0, 'transform:scaleX(0)'], [at(2.2), 'transform:scaleX(0)'], [at(3.6), 'transform:scaleX(1)'], [at(LOOP - 0.5), 'transform:scaleX(1)'], [at(LOOP - 0.2), 'transform:scaleX(0)'], [100, 'transform:scaleX(0)']])}`;

  const title = `THE ELEMENTS OF ${owner.toUpperCase()}`;
  const size = Math.floor(Math.min(62, ((W - 56) / displayWidth(title, 100)) * 100));
  const formula = all.filter((l) => Math.round(l.share) > 0).slice(0, 6).map((l) => `${symbolFor(l.name)}${Math.round(l.share)}`).join(' ');
  const body = `
    ${plateText(28, 70, fitDisplay(title, size, W - 56), 'd ink', `font-size="${size}"`)}
    ${plateText(28, 94, all.length ? `${all.length} language${all.length === 1 ? '' : 's'}, numbered by share of code` : 'Nothing has been isolated yet', 'm mut', 'font-size="14"')}
    ${tiles || `<rect x="28" y="${top}" width="${heroW}" height="${heroH}" stroke="${c.step(0.3)}" stroke-width="3"/>${plateText(174, 278, '?', 'd mut', 'font-size="140" text-anchor="middle"')}`}
    ${empties}
    <g class="el-bar">${bar}</g>
    ${plateText(28, 486, fitMonoText(formula ? `Formula: ${formula}` : 'Formula: unknown', 15, W - 56), 'm mut', 'font-size="15"')}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `Languages as elements: ${all.slice(0, 13).map((l) => `${l.name} ${share(l.share)}`).join(', ') || 'none yet'}` });
}
