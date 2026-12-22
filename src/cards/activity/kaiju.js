import { displaySize, fitDisplay, mixColor, plate, plateText } from '../../svg/plate.js';
import { signatureFacts } from '../plates/signature/facts.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, firstName, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#F2542D', text: '#FFF3D6', secondaryText: '#FFD0A8', accent: '#FFE14D', cardBg: '#F2542D', barBg: '#D9441F' };
const W = 840;
const H = 540;
const LOOP = 15;
const GROUND = 462;
const TALL = 236;
const INK = '#1B1033';
const HIDE = '#2FA36B';
// The monster arrives at 0.4 s, reaches the tower at WALK, is hit at ZAP and is gone by DOWN.
const START = 0.4;
const WALK = 7.6;
const ZAP = 9;
const DOWN = 11;

/** The monster faces right, with its feet at 0,0. */
function monster() {
  const leg = (x, cls) => `<g class="${cls}"><path d="M${x - 15} -46h30l5 38h12v8h-46z" fill="${HIDE}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/></g>`;
  const plates = [[-96, -34, 14], [-76, -58, 20], [-60, -88, 25], [-46, -120, 27], [-30, -146, 23]].map(([x, y, s]) => `<path d="M${x - s * 0.5} ${y + s * 0.5}L${x - s} ${y - s * 0.7}L${x + s * 0.6} ${y - s * 0.35}z"/>`).join('');
  return `<g fill="#FF9A3D" stroke="${INK}" stroke-width="4" stroke-linejoin="round">${plates}</g>${leg(-16, 'kj-l1')}
    <path d="M-30 -22C-80 -14 -110 6 -142 -10C-112 -26 -78 -44 -60 -86C-48 -124 -36 -138 -16 -150C-18 -184 14 -196 40 -188L74 -176Q84 -168 76 -158L38 -152L70 -144Q66 -132 40 -130C36 -116 48 -98 48 -66C48 -40 40 -26 32 -22z" fill="${HIDE}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M20 -122Q42 -90 36 -40Q12 -34 0 -48Q14 -88 20 -122z" fill="#D8F0A0"/><path d="M12 -60q14 5 25 1M17 -80q12 5 24 1M20 -100q10 4 18 1" stroke="${HIDE}" stroke-width="4" stroke-linecap="round"/>
    <path d="M44 -155l5 8l6 -10l5 8l6 -10" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="30" cy="-171" r="8.5" fill="#FFF3D6" stroke="${INK}" stroke-width="3.5"/><circle cx="33" cy="-170" r="3.6" fill="${INK}"/><path d="M18 -184l24 7" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
    ${leg(16, 'kj-l2')}<g class="kj-arm"><path d="M22 -104q20 -2 34 10" stroke="${INK}" stroke-width="19" stroke-linecap="round"/><path d="M22 -104q20 -2 34 10" stroke="${HIDE}" stroke-width="10" stroke-linecap="round"/></g>`;
}

/** A monster tramples the year, one week at a time, until the busiest week fights back. */
export function renderKaiju(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const totals = facts.weeks.map((w) => w.total);
  const most = Math.max(0, ...totals);
  const best = most ? totals.indexOf(most) : -1;
  const n = Math.max(1, totals.length);
  const step = (W - 24) / n;
  const mid = (i) => 12 + (i + 0.5) * step;
  const at = (s) => (s / LOOP) * 100;
  // It comes from whichever side leaves it more city to walk through.
  const dir = best < 0 || mid(best) > W / 2 ? 1 : -1;
  const from = dir > 0 ? -150 : W + 150;
  const stop = best < 0 ? W / 2 : mid(best) - dir * 142;
  const pose = (x, extra = '') => `transform:translate(${px(x)}px,${GROUND}px)${extra}`;
  const beats = 14;

  const walk = Array.from({ length: beats * 2 + 1 }, (_, i) => {
    const f = i / (beats * 2);
    return [at(START + f * (WALK - START)), `${pose(from + (stop - from) * f, ` translateY(${i % 2 ? -7 : 0}px) rotate(${i % 4 === 1 ? -2 : i % 4 === 3 ? 2 : 0}deg)`)};opacity:1`];
  });
  const end = best < 0
    ? [[at(LOOP - 2), `${pose(stop)};opacity:1`], [at(LOOP - 0.4), `${pose(W + 170)};opacity:1`], [100, `${pose(W + 170)};opacity:0`]]
    : [[at(ZAP), `${pose(stop)};opacity:1`], [at(ZAP + 0.15), `${pose(stop - dir * 12, ` rotate(${-dir * 8}deg)`)};opacity:1`], [at(ZAP + 1), `${pose(stop - dir * 20, ` rotate(${-dir * 14}deg)`)};opacity:1;animation-timing-function:ease-in`], [at(DOWN), `${pose(stop - dir * 90, ` translateY(20px) rotate(${-dir * 88}deg)`)};opacity:1`], [at(DOWN + 0.5), `${pose(stop - dir * 90, ` translateY(20px) rotate(${-dir * 88}deg)`)};opacity:1`], [at(DOWN + 1.1), `${pose(stop - dir * 90, ` translateY(170px) rotate(${-dir * 88}deg)`)};opacity:1`], [at(DOWN + 1.12), `${pose(from)};opacity:0`], [100, `${pose(from)};opacity:0`]];
  let css = `
.kj-m{${pose(stop)};animation:kj-m ${LOOP}s linear infinite}${keyframes('kj-m', [[0, `${pose(from)};opacity:1`], ...walk, ...end])}
.kj-l1{animation:kj-l ${px((2 * (WALK - START)) / beats)}s ease-in-out infinite}.kj-l2{animation:kj-l ${px((2 * (WALK - START)) / beats)}s ease-in-out -.5s infinite}@keyframes kj-l{0%,50%,100%{transform:none}25%{transform:translate(8px,-13px)}}
.kj-arm{transform-origin:22px -104px;animation:kj-arm .5s ease-in-out infinite alternate}@keyframes kj-arm{from{transform:rotate(-14deg)}to{transform:rotate(18deg)}}
.kj-sun{animation:kj-sun 60s linear infinite}@keyframes kj-sun{to{transform:rotate(360deg)}}`;

  const city = totals.map((total, i) => {
    if (!total) return '';
    const h = px(16 + Math.pow(total / most, 0.62) * (TALL - 16));
    const x = px(mid(i) - step / 2 + 0.8);
    const w = px(step - 1.6);
    const hero = i === best;
    const wall = hero ? c.hot : ['#2B1A55', '#3A2470', '#241447'][i % 3];
    let lights = '';
    for (let y = GROUND - h + 9; y < GROUND - 10; y += 13) for (const k of [0.2, 0.58]) if ((i * 7 + Math.round(y) * 3 + k * 10) % 5 > 1) lights += `M${px(x + w * k)} ${px(y)}h${px(w * 0.24)}v5h${px(-w * 0.24)}z`;
    const doomed = best >= 0 && !hero && (dir > 0 ? mid(i) < stop + 20 : mid(i) > stop - 20);
    if (doomed) {
      const t = START + ((mid(i) - 24 * dir - from) / (stop - from)) * (WALK - START);
      const back = DOWN + 1.2 + (i / n) * 1.6;
      // With motion off the flattened weeks stay flat, but keep enough height to compare.
      css += `.kj-b${i}{transform-origin:${px(mid(i))}px ${GROUND}px;animation:kj-b${i} ${LOOP}s linear infinite}${keyframes(`kj-b${i}`, [[0, 'transform:none'], [at(t), 'transform:none'], [at(t + 0.16), `transform:rotate(${dir * 9}deg) scale(1.1,.5)`], [at(t + 0.3), 'transform:scale(1.25,.09)'], [at(back), 'transform:scale(1.25,.09)'], [at(back + 0.3), 'transform:scale(1,1.08)'], [at(back + 0.42), 'transform:none'], [100, 'transform:none']])}`;
    }
    return `<g${doomed ? ` class="kj-b${i}"` : ''}><path d="M${x} ${GROUND}v${-h}h${w}v${h}z" fill="${wall}"/><path d="${lights}" fill="${hero ? INK : '#FFC857'}"/></g>`;
  }).join('');

  let fight = '';
  if (best >= 0) {
    const x = mid(best);
    const top = GROUND - TALL;
    const mouth = [stop + dir * 20, GROUND - 160];
    const show = (cls, a, b, rest = 0) => `.${cls}{opacity:${rest};animation:${cls} ${LOOP}s step-end infinite}${keyframes(cls, [[0, 'opacity:0'], [at(a), 'opacity:1'], [at(b), 'opacity:0'], [100, 'opacity:0']])}`;
    css += `${show('kj-beam', ZAP, ZAP + 1, 1)}${show('kj-roar', WALK, ZAP - 0.1)}
.kj-jit{animation:kj-jit .12s linear infinite alternate}@keyframes kj-jit{from{opacity:1}to{opacity:.55}}
.kj-dish{transform-box:fill-box;transform-origin:50% 100%;animation:kj-dish ${LOOP}s linear infinite}${keyframes('kj-dish', [[0, 'transform:none'], [at(WALK + 0.2), 'transform:none'], [at(ZAP - 0.2), 'transform:scale(1.5)'], [at(ZAP + 1), 'transform:scale(1.5)'], [at(ZAP + 1.3), 'transform:none'], [100, 'transform:none']])}`;
    const roarX = px(Math.min(W - 96, Math.max(96, stop - dir * 26)));
    fight = `<g class="kj-dish"><path d="M${px(x)} ${top}v-14" stroke="${INK}" stroke-width="5"/><circle cx="${px(x)}" cy="${top - 18}" r="9" fill="#FFFFFF" stroke="${INK}" stroke-width="4"/></g>
      <g class="kj-beam"><g class="kj-jit"><path d="M${px(x)} ${top - 18}L${px(mouth[0])} ${mouth[1]}" stroke="${c.hot}" stroke-width="22" stroke-linecap="round"/><path d="M${px(x)} ${top - 18}L${px(mouth[0])} ${mouth[1]}" stroke="#FFFFFF" stroke-width="9" stroke-linecap="round"/><path transform="translate(${px(mouth[0])} ${mouth[1]})" d="M0 -46L10 -16L40 -26L18 0L40 26L10 16L0 46L-10 16L-40 26L-18 0L-40 -26L-10 -16z" fill="#FFFFFF" stroke="${c.hot}" stroke-width="6" stroke-linejoin="round"/></g></g>
      <g class="kj-roar">${plateText(roarX, GROUND - 212, 'RAAAWR', 'd', `font-size="44" text-anchor="middle" fill="#FFFFFF" stroke="${INK}" stroke-width="9" stroke-linejoin="round" paint-order="stroke"`)}</g>`;
  }

  const first = firstName(facts.fullName).toUpperCase();
  const title = best < 0 ? 'THE MONSTER IS EARLY' : `IT CAME FOR ${first}'S YEAR`;
  const size = displaySize(title, W - 56, 96);
  const line = best < 0 ? 'There is no city to flatten yet. Start building.' : 'Every building is a week. Only the busiest one can stop it.';
  const months = facts.months.filter((m) => m.days.length > 14).map((m) => plateText(px(mid(m.days[0].week) + step), GROUND + 24, m.label, 'd', `font-size="19" fill="${OWN.text}"`)).join('');
  const rays = Array.from({ length: 16 }, (_, i) => `<path d="M0 0L-26 -520H26z" transform="rotate(${px(i * 22.5)})"/>`).join('');
  const foot = best < 0 ? facts.fullName : `${fitDisplay(facts.fullName.toUpperCase(), 25, 300)}: ${count(facts.total)} CONTRIBUTIONS`;
  const body = `
    <g transform="translate(${W / 2} ${GROUND})"><g class="kj-sun" fill="${mixColor(c.bg, c.hot, 0.24)}">${rays}</g></g><circle cx="${W / 2}" cy="${GROUND}" r="206" fill="${mixColor(c.bg, c.hot, 0.55)}"/>
    ${plateText(26, px(20 + size * 0.75), title, 'd ink', `font-size="${size}"`)}${plateText(28, px(48 + size * 0.75), line, 'm ink', 'font-size="17"')}
    ${city}<g class="kj-m"><g transform="scale(${dir} 1)">${monster()}</g></g>${fight}
    <rect y="${GROUND}" width="${W}" height="${H - GROUND}" fill="${INK}"/>${months}
    ${plateText(28, 522, foot, 'd', `font-size="25" fill="${OWN.text}"`)}${best < 0 ? '' : plateText(W - 28, 522, `BEST WEEK: ${count(most)}`, 'd', `font-size="25" text-anchor="end" fill="${OWN.accent}"`)}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${facts.fullName}: a monster tramples ${count(facts.total)} contributions${best < 0 ? '' : ` until the best week, with ${count(most)}, stops it`}` });
}
