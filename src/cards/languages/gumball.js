import { displaySize, displayWidth, fitDisplay, mixColor, plate, plateText } from '../../svg/plate.js';
import { allocateCells } from '../../svg/kit.js';
import { keyframes } from '../plates/signature/motion.js';
import { hexOr, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#D9C2FF', text: '#2A1458', secondaryText: '#5F4A92', accent: '#E8304A', cardBg: '#D9C2FF', barBg: '#C4A6F7' };
const W = 840;
const H = 580;
const LOOP = 12;
const INK = '#2A1458';
const RED = '#F0384F';
const FLOOR = 520;
const GLOBE = { x: 636, y: 212, r: 172 };
const BALL = 13; // in the globe
const BIG = 18; // on the floor
const MOST = 6; // flavours named one by one
const FIRST = 0.8; // the first turn of the handle
const EVERY = 1.8;

/** A hundred places in the globe, filled from the bottom up. */
function pile() {
  const room = GLOBE.r - 8 - BALL;
  const spots = [];
  for (let row = 0; row < 14; row++) {
    const y = room - row * 23;
    for (let x = -13 * 26.6 + (row % 2) * 13.3; x < room; x += 26.6) if (Math.hypot(x, y) <= room) spots.push([GLOBE.x + x, GLOBE.y + y]);
  }
  return spots.slice(0, 100);
}

/** A machine with a hundred gumballs, one for each percent of the code. */
export function renderGumball(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const all = (Array.isArray(data?.languages) ? data.languages : []).filter((l) => l && l.percentage > 0)
    .map((l) => ({ name: String(l.name || 'Code'), percentage: Number(l.percentage) || 0, color: hexOr(l.color, '#9AA0B4') }));
  const others = all.slice(MOST - 1);
  const flavours = all.length > MOST
    ? [...all.slice(0, MOST - 1), { name: `${others.length} others`, percentage: others.reduce((s, l) => s + l.percentage, 0), color: '#8C86A3' }]
    : all;
  const counts = allocateCells(flavours, 100);
  const order = flavours.flatMap((l, i) => Array.from({ length: counts[i] }, () => l.color));
  const at = (s) => (s / LOOP) * 100;
  const rolls = flavours.slice(0, 5);
  const turn = (k) => FIRST + k * EVERY;

  const shine = (x, y, r) => `<path d="M${px(x - r * 0.5)} ${px(y - r * 0.12)}q${px(r * 0.06)} -${px(r * 0.42)} ${px(r * 0.5)} -${px(r * 0.44)}" stroke="#FFFFFF" stroke-opacity=".85" stroke-width="${px(r * 0.22)}" stroke-linecap="round"/>`;
  // 37 has no factor in common with 100, so this mixes the flavours without a random number.
  const balls = order.length ? pile().map(([x, y], i) => ({ x, y, fill: order[(i * 37) % 100] })) : [];
  const inside = Array.from({ length: 4 }, (_, g) => `<g class="gu-j${g}">${balls.filter((_b, i) => i % 4 === g).map((b) => `<circle cx="${px(b.x)}" cy="${px(b.y)}" r="${BALL}" fill="${b.fill}" stroke="${INK}" stroke-width="2.4"/>${shine(b.x, b.y, BALL)}`).join('')}</g>`).join('');

  let css = '';
  if (rolls.length) {
    const shake = (g) => rolls.flatMap((_, k) => [[at(turn(k)), 'transform:none'], [at(turn(k) + 0.14), `transform:translate(${g % 2 ? 2.4 : -2.4}px,${-3 - g * 1.4}px)`], [at(turn(k) + 0.3), `transform:translate(${g % 2 ? -1.6 : 1.6}px,1px)`], [at(turn(k) + 0.42), `transform:translate(0,${-1 - g * 0.6}px)`], [at(turn(k) + 0.55), 'transform:none']]);
    css += Array.from({ length: 4 }, (_, g) => `.gu-j${g}{animation:gu-j${g} ${LOOP}s linear infinite}${keyframes(`gu-j${g}`, [[0, 'transform:none'], ...shake(g), [100, 'transform:none']])}`).join('');
    css += `.gu-key{transform-origin:${GLOBE.x}px 446px;animation:gu-key ${LOOP}s linear infinite}${keyframes('gu-key', [[0, 'transform:none'], ...rolls.flatMap((_, k) => [[at(turn(k)), `transform:rotate(${k * 180}deg);animation-timing-function:ease-in-out`], [at(turn(k) + 0.55), `transform:rotate(${(k + 1) * 180}deg)`]]), [100, `transform:rotate(${rolls.length * 180}deg)`]])}`;
  }
  const floorBalls = rolls.map((l, k) => {
    const x = 50 + k * 46;
    const far = GLOBE.x - 30 - x;
    const t = turn(k) + 0.6;
    const spin = Math.round((far / BIG) * 57.3);
    const drop = `opacity:1;transform:translate(${px(far)}px,-20px) rotate(${spin}deg)`;
    css += `.gu-r${k}{transform-box:fill-box;transform-origin:center;animation:gu-r${k} ${LOOP}s linear infinite}${keyframes(`gu-r${k}`, [
      [0, `opacity:0;transform:translate(${px(far)}px,-20px)`], [at(t) - 0.02, `opacity:0;transform:translate(${px(far)}px,-20px) rotate(${spin}deg)`], [at(t), `${drop};animation-timing-function:ease-in`],
      [at(t + 0.16), `opacity:1;transform:translate(${px(far - 26)}px,0) rotate(${px(spin * 0.95)}deg);animation-timing-function:cubic-bezier(.25,.6,.5,1)`], [at(t + 1.5), 'opacity:1;transform:none'], [at(LOOP - 0.5), 'opacity:1;transform:none'], [at(LOOP - 0.2), 'opacity:0;transform:none'], [100, 'opacity:0;transform:none']])}`;
    return `<g class="gu-r${k}"><circle cx="${x}" cy="${FLOOR - BIG - 1}" r="${BIG}" fill="${l.color}" stroke="${INK}" stroke-width="4"/>${shine(x, FLOOR - BIG - 1, BIG)}</g>`;
  }).join('');

  const g = GLOBE;
  const machine = `<ellipse cx="${g.x}" cy="${FLOOR + 4}" rx="150" ry="9" fill="${INK}" fill-opacity=".25"/>
    <circle cx="${g.x}" cy="${g.y}" r="${g.r}" fill="#F3FBFF" stroke="${INK}" stroke-width="6"/>${inside}
    <path d="M${g.x - 138} ${g.y - 46}a146 146 0 0 1 62 -78" stroke="#FFFFFF" stroke-width="13" stroke-linecap="round"/><path d="M${g.x - 146} ${g.y - 14}v6" stroke="#FFFFFF" stroke-width="13" stroke-linecap="round"/>
    <path d="M${g.x - 62} 52q8 -30 62 -30t62 30q-62 -14 -124 0z" fill="${RED}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="${g.x}" cy="17" r="9" fill="#FFD23F" stroke="${INK}" stroke-width="4.5"/>
    <path d="M${g.x - 104} 366H${g.x + 104}L${g.x + 126} ${FLOOR}H${g.x - 126}z" fill="${RED}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M${g.x - 116} 352h232v22h-232z" fill="#FFD23F" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M${g.x - 90} 388L${g.x - 104} 500" stroke="#FFFFFF" stroke-opacity=".45" stroke-width="9" stroke-linecap="round"/>
    <circle cx="${g.x}" cy="446" r="37" fill="#C9D3DF" stroke="${INK}" stroke-width="5"/><g class="gu-key"><rect x="${g.x - 47}" y="435" width="94" height="22" rx="11" fill="#FFFFFF" stroke="${INK}" stroke-width="5"/><circle cx="${g.x}" cy="446" r="6" fill="${INK}"/></g>
    <path d="M${g.x - 60} ${FLOOR - 3}v-16q0 -14 14 -14h32q14 0 14 14v16z" fill="${INK}"/>
    ${plateText(g.x + 62, 410, 'ONE', 'd', `font-size="17" fill="#FFFFFF" text-anchor="middle"`)}${plateText(g.x + 64, 427, 'EACH', 'd', `font-size="17" fill="#FFFFFF" text-anchor="middle"`)}`;

  const top = flavours[0];
  const lines = top ? [`${counts[0]} OF 100`, counts[0] === 1 ? 'TASTES LIKE' : 'TASTE LIKE', top.name.toUpperCase()] : ['OUT OF', 'GUMBALLS'];
  let y = 26;
  const heading = lines.map((line, i) => {
    const size = Math.max(34, displaySize(line, 404, i === 1 ? 62 : 108));
    y += size * 0.8;
    const out = plateText(28, px(y), fitDisplay(line, size, 410), `d ${i === 1 || !top ? 'ink' : 'hot'}`, `font-size="${size}"`);
    y += 15;
    return out;
  }).join('');
  const menuY = y + 32;
  const menu = flavours.map((l, i) => {
    const x = 30 + (i % 2) * 206;
    const rowY = px(menuY + Math.floor(i / 2) * 42);
    const n = String(counts[i]);
    return `<circle cx="${x + 11}" cy="${px(rowY - 9)}" r="11" fill="${l.color}" stroke="${INK}" stroke-width="3"/>${plateText(x + 31, rowY, n, 'd ink', 'font-size="26"')}${plateText(px(x + 39 + displayWidth(n, 26)), rowY, fitDisplay(l.name, 21, 156 - displayWidth(n, 26)), 'd ink', 'font-size="21"')}`;
  }).join('');
  const body = `
    <rect y="${FLOOR}" width="${W}" height="${H - FLOOR}" fill="${mixColor(c.bg, INK, 0.7)}"/><path d="M0 ${FLOOR}H${W}" stroke="${INK}" stroke-width="5"/>
    ${heading}${menu}${machine}${floorBalls}
    ${plateText(28, H - 22, top ? 'One gumball for each percent of the code.' : 'Push some code to fill the machine.', 'm', `font-size="16" fill="#FFFFFF"`)}`;
  return plate({ width: W, height: H, theme: own, css, body, title: top ? `A gumball machine with one ball per percent of code: ${flavours.map((l, i) => `${counts[i]} ${l.name}`).join(', ')}` : 'An empty gumball machine' });
}
