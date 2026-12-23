import { displaySize, displayWidth, mixColor, plate, plateText } from '../../svg/plate.js';
import { signatureFacts } from '../plates/signature/facts.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#6B3FE8', text: '#FFF4DC', secondaryText: '#D9CBFF', accent: '#FFD23F', cardBg: '#6B3FE8', barBg: '#5630C4' };
const W = 840;
const H = 540;
const LOOP = 12;
const INK = '#1C1038';
const CREAM = '#FFF4DC';
const TABLE = 446;
const LEFT = 104; // the first domino
const BOX = { x: 730, top: TABLE - 46 }; // what the last one falls on
const TALL = 204;
const PUSH = 1.1; // the finger arrives
const RUN = 5; // how long the chain takes
const FALL = 0.5; // how long one domino takes
const STAND = LOOP - 1.5; // when they get up again

const cross = (a, b, p, q) => {
  const d = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
  return d(a, b, p) * d(a, b, q) <= 0 && d(p, q, a) * d(p, q, b) <= 0;
};

/** How far each domino tips before it rests on what is already down, worked out from the last to the first. */
export function settle(heights, pitch, thick) {
  const angles = new Array(heights.length).fill(90);
  const things = [[[BOX.x, TABLE], [BOX.x, BOX.top]], [[BOX.x, BOX.top], [W, BOX.top]]];
  for (let i = heights.length - 1; i >= 0; i--) {
    const foot = [LEFT + i * pitch + thick, TABLE];
    const h = heights[i];
    const tip = (deg) => { const r = (deg * Math.PI) / 180; return [foot[0] + h * Math.sin(r), foot[1] - h * Math.cos(r)]; };
    const near = things.filter(([p, q]) => Math.min(p[0], q[0]) <= foot[0] + h + 1);
    let deg = 2;
    while (deg < 90 && !near.some(([p, q]) => cross(foot, tip(deg), p, q))) deg += 1.5;
    angles[i] = Math.min(90, deg);
    const r = (angles[i] * Math.PI) / 180;
    const heel = [foot[0] - thick * Math.cos(r), foot[1] - thick * Math.sin(r)];
    const head = [heel[0] + h * Math.sin(r), heel[1] - h * Math.cos(r)];
    things.unshift([heel, head], [head, tip(angles[i])]);
  }
  return angles;
}

/** One domino per week, as tall as the week was busy. One push takes the whole year down. */
export function renderDominoes(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const totals = facts.weeks.map((w) => w.total);
  const most = Math.max(0, ...totals);
  const best = most ? totals.indexOf(most) : -1;
  const n = totals.length || 40;
  const pitch = (BOX.x - 10 - LEFT) / n;
  const thick = px(Math.min(12, pitch * 0.56));
  const heights = Array.from({ length: n }, (_, i) => (most ? px(16 + ((totals[i] || 0) / most) ** 0.6 * (TALL - 16)) : 40));
  const angles = settle(heights, pitch, thick);
  const at = (s) => (s / LOOP) * 100;
  const start = (i) => PUSH + (i / n) * RUN;
  const bang = start(n - 1) + FALL * 0.8;
  const still = start(Math.max(1, best) - 3); // with animation off, the busiest week is next to go

  let css = `.dm-d,.dm-c{animation:0s linear infinite;animation-duration:${LOOP}s}.dm-c{opacity:0;transform-box:fill-box;transform-origin:center}`;
  const chain = heights.map((h, i) => {
    const x = px(LEFT + i * pitch);
    const fill = i === best ? c.hot : facts.weeks[i] && Number(facts.weeks[i].days[0]?.date.slice(5, 7)) % 2 ? '#FFB9D2' : CREAM;
    const pips = h > 44 ? `<path d="M${px(x + thick / 2)} ${px(TABLE - h + 9)}v.1M${px(x + thick / 2)} ${px(TABLE - h + 18)}v.1M${px(x + thick / 2)} ${px(TABLE - 12)}v.1" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>` : '';
    const turn = most ? `transform:rotate(${px(angles[i] * Math.min(1, Math.max(0, (still - start(i)) / FALL)) ** 2)}deg);` : '';
    if (most) {
      const up = STAND + (1 - i / n) * 0.7;
      css += `.dm-${i}{animation-name:dm-${i}}${keyframes(`dm-${i}`, [[0, 'transform:none'], [at(start(i)), 'transform:none;animation-timing-function:cubic-bezier(.5,0,.9,.6)'], [at(start(i) + FALL), `transform:rotate(${px(angles[i])}deg)`], [at(up), `transform:rotate(${px(angles[i])}deg);animation-timing-function:ease-out`], [at(up + 0.35), 'transform:rotate(-3deg)'], [at(up + 0.5), 'transform:none'], [100, 'transform:none']])}`;
    }
    return `<g class="dm-d dm-${i}" style="transform-origin:${px(x + thick)}px ${TABLE}px;${turn}"><rect x="${x}" y="${px(TABLE - h)}" width="${thick}" height="${h}" rx="2" fill="${fill}" stroke="${INK}" stroke-width="2.4"/>${pips}</g>`;
  }).join('');

  const poke = most
    ? [[0, 'transform:translateX(-54px)'], [at(PUSH - 0.45), 'transform:translateX(-66px)'], [at(PUSH), 'transform:none'], [at(PUSH + 0.35), 'transform:translateX(5px)'], [at(PUSH + 1.2), 'transform:translateX(-54px)'], [100, 'transform:translateX(-54px)']]
    : [[0, 'transform:translateX(-30px)'], [25, 'transform:translateX(-8px)'], [50, 'transform:translateX(-30px)'], [75, 'transform:translateX(-8px)'], [100, 'transform:translateX(-30px)']];
  css += `
.dm-hand{animation:dm-hand ${LOOP}s ease-in-out infinite}${keyframes('dm-hand', poke)}
.dm-lid{transform-origin:${BOX.x + 62}px ${BOX.top}px;animation:dm-lid ${LOOP}s linear infinite}${keyframes('dm-lid', [[0, 'transform:none'], [at(bang), 'transform:none'], [at(bang + 0.12), 'transform:rotate(112deg)'], [at(bang + 0.24), 'transform:rotate(96deg)'], [at(STAND), 'transform:rotate(100deg)'], [at(STAND + 0.4), 'transform:none'], [100, 'transform:none']])}
.dm-sum{transform-box:fill-box;transform-origin:100% 100%;animation:dm-sum ${LOOP}s linear infinite}${keyframes('dm-sum', [[0, 'transform:none'], [at(bang + 0.25), 'transform:none'], [at(bang + 0.4), 'transform:scale(1.22) rotate(-3deg)'], [at(bang + 0.6), 'transform:scale(.96)'], [at(bang + 0.8), 'transform:none'], [100, 'transform:none']])}`;

  // Confetti goes up out of the box and drifts back down over the year.
  const bits = most ? Array.from({ length: 34 }, (_, i) => {
    const far = -30 - ((i * 97) % 560);
    const high = -150 - ((i * 53) % 230);
    const t = bang + 0.08 + (i % 5) * 0.03;
    css += `.dm-c${i}{animation-name:dm-c${i}}${keyframes(`dm-c${i}`, [[0, 'opacity:0;transform:none'], [at(t) - 0.02, 'opacity:0;transform:none'], [at(t), 'opacity:1;transform:none;animation-timing-function:cubic-bezier(.1,.7,.4,1)'], [at(t + 0.7), `opacity:1;transform:translate(${px(far * 0.7)}px,${high}px) rotate(${i * 40}deg);animation-timing-function:ease-in`], [at(t + 3), `opacity:1;transform:translate(${far}px,${40 - (i % 4) * 6}px) rotate(${i * 40 + 500}deg)`], [at(t + 3.3), `opacity:0;transform:translate(${far}px,44px)`], [100, 'opacity:0;transform:none']])}`;
    return `<rect class="dm-c dm-c${i}" x="${BOX.x + 26}" y="${BOX.top - 6}" width="${i % 3 ? 9 : 6}" height="${i % 2 ? 6 : 12}" fill="${[c.hot, '#FF6B8B', '#5CE1C6', CREAM][i % 4]}"/>`;
  }).join('') : '';

  const hand = `<g class="dm-hand"><g transform="translate(${LEFT - 5} ${TABLE - 24})"><rect x="-150" y="-25" width="84" height="50" fill="${c.hot}" stroke="${INK}" stroke-width="4.5"/><rect x="-74" y="-29" width="15" height="58" rx="5" fill="${CREAM}" stroke="${INK}" stroke-width="4.5"/>
    <path d="M-60 -20h26q12 0 14 6H-7a7 7 0 0 1 0 15H-20q2 22 -14 22h-26z" fill="#F2B48C" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-22 1h-14M-24 10h-12" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/></g></g>`;
  const box = `<rect x="${BOX.x}" y="${BOX.top}" width="66" height="${TABLE - BOX.top}" rx="3" fill="#FF6B8B" stroke="${INK}" stroke-width="4.5"/><path d="M${BOX.x + 33} ${BOX.top + 2}V${TABLE - 2}" stroke="${c.hot}" stroke-width="11"/><g class="dm-lid"><rect x="${BOX.x - 3}" y="${BOX.top - 9}" width="72" height="13" rx="3" fill="#FF8FA8" stroke="${INK}" stroke-width="4.5"/><path d="M${BOX.x + 33} ${BOX.top - 11}q-20 -20 -21 -5q2 8 21 5q20 -20 21 -5q-2 8 -21 5z" fill="${c.hot}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/></g>`;

  const lines = most ? ['ONE PUSH LED', 'TO ANOTHER'] : ['ONE PUSH IS', 'ALL IT TAKES'];
  const size = Math.min(...lines.map((l) => displaySize(l, 470, 98)));
  const sum = count(facts.total);
  const sumSize = displaySize(sum, 270, 98);
  const tag = `${count(most)} IN A WEEK`;
  const tagW = displayWidth(tag, 21) + 18;
  const tagX = px(Math.min(W - 14 - tagW, Math.max(14, LEFT + best * pitch + thick / 2 - tagW / 2)));
  const flag = best < 0 ? '' : `<path d="M${px(LEFT + best * pitch + thick / 2)} ${TABLE - TALL - 3}v-9" stroke="${c.hot}" stroke-width="4"/><rect x="${tagX}" y="${TABLE - TALL - 40}" width="${px(tagW)}" height="29" rx="5" fill="${c.hot}"/>${plateText(px(tagX + tagW / 2), TABLE - TALL - 18, tag, 'd', `font-size="21" fill="${INK}" text-anchor="middle"`)}`;
  // Skip a month name that would run into the one before it.
  let last = -99;
  const months = facts.months.map((m) => {
    const x = LEFT + (m.days[0]?.week || 0) * pitch;
    if (x - last < 38) return '';
    last = x;
    return plateText(px(x), TABLE + 42, m.label, 'm', `font-size="13" fill="${CREAM}"`);
  }).join('');
  const wood = mixColor(c.bg, INK, 0.62);
  const body = `
    <rect y="${TABLE}" width="${W}" height="${H - TABLE}" fill="${wood}"/><path d="M0 ${TABLE + 9}H${W}" stroke="${mixColor(wood, '#FFFFFF', 0.22)}" stroke-width="18"/><path d="M0 ${TABLE + 1}H${W}" stroke="${INK}" stroke-width="4.5"/>
    ${bits}${plateText(28, px(26 + size * 0.8), lines[0], 'd ink', `font-size="${size}"`)}${plateText(28, px(38 + size * 1.6), lines[1], 'd ink', `font-size="${size}"`)}
    <g class="dm-sum">${plateText(W - 26, px(26 + sumSize * 0.8), sum, 'd hot', `font-size="${sumSize}" text-anchor="end"`)}</g>${plateText(W - 26, px(54 + sumSize * 0.8), facts.total === 1 ? 'contribution' : 'contributions', 'm ink', 'font-size="17" text-anchor="end"')}
    ${flag}${box}${chain}${hand}${months}
    ${plateText(28, H - 18, 'One domino for each week. The busier the week, the taller it stands.', 'm', `font-size="15" fill="${CREAM}"`)}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${facts.fullName}: ${sum} contributions as ${n} toppling dominoes, one for each week` });
}
