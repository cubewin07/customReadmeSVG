import { displaySize, displayWidth, fitDisplay, mixColor, plate, plateText } from '../../svg/plate.js';
import { count, firstName, hexOr, inks, ownTheme, px } from '../variants.js';
import { keyframes } from './signature/motion.js';

const OWN = { bg: '#F7F6F1', text: '#131313', secondaryText: '#5B5B57', accent: '#FF5A1F', cardBg: '#F7F6F1', barBg: '#E4E2DA' };
const W = 840;
const H = 640;
const LOOP = 11;
const GROUND = 592;
const BUILT = 5.6; // everything is in place
const APART = LOOP - 1; // and comes apart again

/** A flat-pack instruction sheet that builds a developer's desk from the real counts. */
export function renderManual(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const line = c.text;
  const paper = c.bg;
  const at = (s) => (s / LOOP) * 100;
  const full = options.name || data?.name || data?.login || options.username || 'Developer';

  // Parts drop in from below upwards, each with a small thump.
  let css = '';
  const part = (i, lift, art) => {
    const t = 1.3 + i * 0.75;
    css += `.mn-${i}{animation:mn-${i} ${LOOP}s linear infinite}${keyframes(`mn-${i}`, [[0, `transform:translateY(${-lift}px)`], [at(t), `transform:translateY(${-lift}px);animation-timing-function:ease-in`], [at(t + 0.38), 'transform:none'], [at(t + 0.48), `transform:translateY(-5px)`], [at(t + 0.58), 'transform:none'], [at(APART), 'transform:none;animation-timing-function:ease-in-out'], [at(APART + 0.6), `transform:translateY(${-lift}px)`], [100, `transform:translateY(${-lift}px)`]])}`;
    return `<g class="mn-${i}">${art}</g>`;
  };
  css += `
.mn-guide{opacity:0;animation:mn-guide ${LOOP}s linear infinite}${keyframes('mn-guide', [[0, 'opacity:1'], [at(BUILT - 1.2), 'opacity:1'], [at(BUILT - 0.8), 'opacity:0'], [at(APART + 0.4), 'opacity:0'], [at(APART + 0.8), 'opacity:1'], [100, 'opacity:1']])}
.mn-on{animation:mn-on ${LOOP}s linear infinite}${keyframes('mn-on', [[0, 'opacity:0'], [at(BUILT - 0.6), 'opacity:0'], [at(BUILT - 0.5), 'opacity:1'], [at(BUILT - 0.42), 'opacity:.2'], [at(BUILT - 0.3), 'opacity:1'], [at(APART - 0.3), 'opacity:1'], [at(APART - 0.2), 'opacity:0'], [100, 'opacity:0']])}
.mn-arm{transform-origin:476px 462px;transform:rotate(158deg);animation:mn-arm ${LOOP}s ease-in-out infinite}${keyframes('mn-arm', [[0, 'transform:none'], [at(BUILT - 0.3), 'transform:none'], [at(BUILT), 'transform:rotate(168deg)'], [at(BUILT + 0.4), 'transform:rotate(146deg)'], [at(BUILT + 0.8), 'transform:rotate(168deg)'], [at(BUILT + 1.2), 'transform:rotate(146deg)'], [at(BUILT + 1.6), 'transform:rotate(158deg)'], [at(APART), 'transform:rotate(158deg)'], [at(APART + 0.5), 'transform:none'], [100, 'transform:none']])}
.mn-spare{transform-box:fill-box;transform-origin:center;animation:mn-spare 1.8s ease-in-out infinite}@keyframes mn-spare{0%,60%,100%{transform:none}70%{transform:rotate(-14deg)}80%{transform:rotate(12deg)}90%{transform:rotate(-6deg)}}
.mn-hop{animation:mn-hop ${LOOP}s ease-in-out infinite}${keyframes('mn-hop', [[0, 'transform:none'], [at(BUILT), 'transform:none'], [at(BUILT + 0.2), 'transform:translateY(-13px)'], [at(BUILT + 0.4), 'transform:none'], [at(BUILT + 0.6), 'transform:translateY(-9px)'], [at(BUILT + 0.8), 'transform:none'], [100, 'transform:none']])}`;

  const box = `fill="${paper}" stroke="${line}" stroke-width="5" stroke-linejoin="round"`;
  const tube = (d) => `<path d="${d}" stroke="${line}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${paper}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
  const step = (n, x, y) => `<circle cx="${x}" cy="${y}" r="15" fill="${c.hot}"/>${plateText(x, y + 8, n, 'd', `font-size="21" fill="${mixColor(paper, '#FFFFFF', 0.6)}" text-anchor="middle"`)}`;

  // The screen shows the top languages as lines of code, as long as their share.
  const langs = (Array.isArray(data?.topLanguages) ? data.topLanguages : []).slice(0, 5);
  const most = Math.max(1, ...langs.map((l) => Number(l?.percentage) || 0));
  const code = (langs.length ? langs : [{}, {}, {}]).map((l, i) => `<rect x="${166 + (i % 3) * 13}" y="${346 + i * 18}" width="${px(24 + ((Number(l?.percentage) || most * 0.5) / most) * 96)}" height="9" rx="4.5" fill="${hexOr(l?.color, c.hot)}"/>`).join('');
  const desk = [
    `<path class="mn-guide" d="M110 ${GROUND - 128}V300M400 ${GROUND - 128}V330M236 440V230" stroke="${line}" stroke-width="2.5" stroke-dasharray="3 8" stroke-linecap="round"/>`,
    part(0, 0, `${tube(`M72 ${GROUND - 6}L104 474L136 ${GROUND - 6}M84 546H124`)}${tube(`M352 ${GROUND - 6}L384 474L416 ${GROUND - 6}M364 546H404`)}${step(1, 244, 556)}`),
    part(1, 34, `<rect x="42" y="454" width="404" height="22" rx="4" ${box}/><path d="M60 465h64M150 465h22" stroke="${line}" stroke-width="2.5" stroke-linecap="round"/>${step(2, 420, 440)}`),
    part(2, 68, `<path d="M212 452v-18h56v18z" ${box}/><rect x="140" y="324" width="200" height="118" rx="9" ${box}/><g class="mn-on">${code}</g>${step(3, 340, 324)}`),
    part(3, 92, `<path d="M66 452h44" stroke="${line}" stroke-width="12" stroke-linecap="round"/>${tube('M88 446L70 384L104 342')}<path d="M84 334l34 -22l22 34l-40 14z" ${box}/><g class="mn-on" stroke="${c.hot}" stroke-width="5" stroke-linecap="round"><path d="M112 372l6 13M130 362l11 9M138 347l14 2"/></g>`),
    part(4, 74, `<path d="M388 424h28v28h-28zM416 430q14 0 14 9t-14 9" ${box}/><path d="M396 414q-5 -6 0 -12t0 -12M408 414q-5 -6 0 -12t0 -12" stroke="${line}" stroke-width="3" stroke-linecap="round"/>`),
  ].join('');
  // The person every manual has.
  const man = `<g class="mn-hop"><path d="M468 ${GROUND - 2}V446q0 -20 30 -20t30 20V${GROUND - 2}h-24V526h-12v${GROUND - 528}z" ${box}/><circle cx="498" cy="396" r="25" ${box}/><path d="M489 393v.1M507 393v.1" stroke="${line}" stroke-width="6" stroke-linecap="round"/><path d="M488 404q10 9 20 0" stroke="${line}" stroke-width="3.5" stroke-linecap="round"/>${tube('M520 452L536 498L528 520')}
    <g class="mn-arm">${tube('M476 452L460 498L466 522')}<path d="M467 534v26" stroke="${c.hot}" stroke-width="8" stroke-linecap="round"/><path d="M467 560v16" stroke="${line}" stroke-width="4" stroke-linecap="round"/></g></g>`;

  // The parts list. A part there are none of is left out.
  const years = Number(data?.accountAgeYears) || 0;
  const screw = `<path d="M-11 -17h22l-4 9h-14z" fill="${paper}"/><path d="M-6 -8h12v18l-6 8l-6 -8z" fill="${paper}"/><path d="M-6 -2l12 4M-6 5l12 4M-3 -17v4h6v-4"/>`;
  const parts = [
    [data?.calendar?.totalContributions, 'contribution', screw],
    [data?.repositories, 'repo', `<path d="M-20 -8L0 -18L20 -8V11L0 20L-20 11z" fill="${paper}"/><path d="M-20 -8L0 2L20 -8M0 2V20M-10 -13L10 -3"/>`],
    [langs.length, langs.length === 5 ? 'main language' : 'language', `<rect x="-20" y="-8" width="40" height="16" rx="5" fill="${paper}"/><path d="M-10 -8v16M0 -8v16M10 -8v16"/>`],
    [data?.totalStars, 'star', `<path d="M0 -19L6 -6L20 -5L9 4L13 18L0 10L-13 18L-9 4L-20 -5L-6 -6z" fill="${paper}"/><circle r="4.5"/>`],
    [years, 'year', `<path d="M-15 17V-4q0 -11 11 -11H18v9H-3q-3 0 -3 4V17z" fill="${paper}"/>`],
  ].filter(([n]) => Number(n) > 0).slice(0, 5);
  const listH = 54 + Math.max(1, parts.length) * 53;
  const list = `<rect x="574" y="178" width="238" height="${listH}" rx="10" ${box}/>${plateText(594, 212, 'IN THE BOX', 'd ink', 'font-size="25"')}${parts.map(([n, label, icon], i) => {
    const y = 250 + i * 53;
    const value = `${count(n)}x`;
    const size = displaySize(value, 160, 34);
    return `<g transform="translate(612 ${y})" stroke="${line}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${icon}</g>${plateText(642, y + 6, value, 'd ink', `font-size="${size}"`)}${plateText(643, y + 23, `${label}${Number(n) === 1 ? '' : 's'}`, 'm ink', 'font-size="13"')}`;
  }).join('')}${parts.length ? '' : plateText(594, 252, 'Parts on their way', 'd ink', 'font-size="22"')}`;
  const spareY = Math.max(512, 178 + listH + 14);
  const spare = `<rect x="574" y="${spareY}" width="238" height="${GROUND + 22 - spareY}" rx="10" fill="${c.hot}"/><g class="mn-spare"><g transform="translate(612 ${px((spareY + GROUND + 22) / 2)}) scale(1.25)" stroke="#131313" stroke-width="3.2" stroke-linejoin="round">${screw}</g></g>${plateText(646, px((spareY + GROUND + 22) / 2 - 4), 'ONE SCREW LEFT?', 'd', `font-size="22" fill="#131313"`)}${plateText(646, px((spareY + GROUND + 22) / 2 + 21), "THAT'S NORMAL.", 'd', `font-size="22" fill="#131313"`)}`;

  // Every flat-pack name needs an accent. The first vowel gets it.
  const name = firstName(full).toUpperCase();
  const size = Math.max(48, displaySize(name, 500, 132));
  const shown = fitDisplay(name, size, 520);
  const base = 52 + size * 0.8;
  const v = shown.search(/[AEIOUY]/);
  const vx = v < 0 ? 0 : 26 + displayWidth(shown.slice(0, v), size) + displayWidth(shown[v], size) / 2;
  const accent = v < 0 ? '' : shown[v] === 'A' ? `<circle cx="${px(vx)}" cy="34" r="11" stroke="${line}" stroke-width="7"/>` : `<path d="M${px(vx - 15)} 36v.1M${px(vx + 15)} 36v.1" stroke="${line}" stroke-width="16" stroke-linecap="round"/>`;
  const body = `
    ${plateText(26, px(base), shown, 'd ink', `font-size="${size}"`)}${accent}
    ${plateText(28, px(base + 32), 'Developer. Some assembly required.', 'm ink', 'font-size="17"')}
    ${plateText(W - 28, 74, 'PAGE 1', 'd ink', 'font-size="34" text-anchor="end"')}${plateText(W - 28, 100, 'keep this sheet', 'm mut', 'font-size="15" text-anchor="end"')}
    <path d="M26 ${GROUND}H552" stroke="${line}" stroke-width="5" stroke-linecap="round"/>${desk}${man}${list}${spare}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${full}: flat-pack instructions. In the box: ${parts.map(([n, label]) => `${count(n)} ${label}${Number(n) === 1 ? '' : 's'}`).join(', ') || 'nothing yet'}` });
}
