import { calculateRank } from '../../core/stats/rank.js';
import { displayWidth, fitDisplay, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { signatureFacts } from '../plates/signature/facts.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#2B2350', text: '#FFF6E2', secondaryText: '#B7ADE2', accent: '#FFB300', cardBg: '#2B2350', barBg: '#3B3170' };
const W = 840;
const H = 500;
const LOOP = 9;
const CARD = { w: 306, h: 432 };
const BANDS = ['#FF5C8A', '#FFB300', '#5BE0A8', '#4DB8FF', '#B784FF'];
const RARITY = { S: 'LEGENDARY', A: 'ULTRA RARE', B: 'RARE', C: 'UNCOMMON' };

/** The portrait is the year itself: its last eight weeks, mirrored into a mask. */
function portrait(facts, c) {
  const weeks = facts.weeks.slice(-8);
  const cell = 15.5;
  let out = '';
  weeks.slice().reverse().forEach((week, i) => week.days.forEach((day) => {
    if (!day.count) return;
    const tone = mixColor('#FFF6E2', c.hot, Math.min(1, 0.25 + Math.sqrt(day.count / facts.maxCount)));
    for (const side of [1, -1]) out += `<rect x="${px(side > 0 ? 1 + i * cell : -(i + 1) * cell + 1)}" y="${px((day.weekday - 3.5) * cell)}" width="${cell - 2}" height="${cell - 2}" fill="${tone}"/>`;
  }));
  return out;
}

/** A holographic trading card: rank is the rarity, and the moves are the real counts. */
export function renderTrading(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const rank = calculateRank(data || {});
  const rarity = RARITY[String(rank.level || 'C')[0]] || 'COMMON';
  const at = (s) => (s / LOOP) * 100;
  const ink = '#1D1735';

  const moves = [
    ['COMMITS', facts.commits, 1600], ['PULL REQUESTS', facts.pullRequests, 65], ['ISSUES', facts.issues, 35],
    ['BEST STREAK', facts.maxStreak, 30], ['ACTIVE DAYS', facts.activeDays, 180],
  ];
  let css = '';
  const x0 = 400;
  const barW = W - 40 - x0;
  const rows = moves.map(([label, value, middle], i) => {
    const y = 168 + i * 58;
    // Half the bar is a solid year, so nobody's bar is empty or overflows.
    const ratio = value > 0 ? Math.max(0.04, value / (value + middle)) : 0;
    const t = 0.35 + i * 0.34;
    css += `.tc-m${i}{animation:tc-m${i} ${LOOP}s linear infinite}${keyframes(`tc-m${i}`, [[0, 'transform:scaleX(0)'], [at(t), 'transform:scaleX(0)'], [at(t + 0.2), 'transform:scaleX(1.07)'], [at(t + 0.32), 'transform:scaleX(1)'], [at(LOOP - 0.5), 'transform:scaleX(1)'], [at(LOOP - 0.2), 'transform:scaleX(0)'], [100, 'transform:scaleX(0)']])}`;
    return `${plateText(x0, y, label, 'd ink', 'font-size="25"')}${plateText(W - 40, y + 1, count(value), 'd ink', 'font-size="32" text-anchor="end"')}<rect x="${x0}" y="${y + 9}" width="${barW}" height="16" fill="${c.step(0.16)}"/><g transform="translate(${x0} 0)"><rect class="tc-m${i}" y="${y + 9}" width="${px(barW * ratio)}" height="16" fill="${BANDS[i]}"/></g>`;
  }).join('');

  const title = facts.name;
  const hp = `HP ${count(facts.activeDays)}`;
  const nameRoom = 244 - displayWidth(hp, 25);
  const nameSize = Math.round(Math.min(40, Math.max(20, (nameRoom / displayWidth(title, 100)) * 100 - 0.5)));
  const level = String(rank.level || 'C');
  const rankSize = Math.round(Math.min(74, (86 / displayWidth(level, 100)) * 100));

  // Two sets of hard-edged stripes slide against each other, which reads as foil without a gradient.
  const stripes = (offset, alpha) => Array.from({ length: 16 }, (_, i) => `<path d="M${i * 62 + offset - 460} 440l250 -470h${22 + (i % 3) * 8}l-250 470z" fill="${BANDS[i % 5]}" fill-opacity="${alpha}"/>`).join('');
  css += `
.tc-tilt{animation:tc-tilt ${LOOP / 2}s ease-in-out infinite}${keyframes('tc-tilt', [[0, 'transform:rotate(-5deg) skewY(0deg) scaleX(1)'], [25, 'transform:rotate(-3deg) skewY(2.2deg) scaleX(.93)'], [50, 'transform:rotate(-5deg) skewY(0deg) scaleX(1)'], [75, 'transform:rotate(-7deg) skewY(-2.2deg) scaleX(.93)'], [100, 'transform:rotate(-5deg) skewY(0deg) scaleX(1)']])}
.tc-tilt{transform:rotate(-5deg)}
.tc-foil{animation:tc-foil ${LOOP / 2}s ease-in-out infinite}${keyframes('tc-foil', [[0, 'transform:translateX(0)'], [25, 'transform:translateX(150px)'], [50, 'transform:translateX(0)'], [75, 'transform:translateX(-150px)'], [100, 'transform:translateX(0)']])}
.tc-foil2{animation-direction:reverse}
.tc-glare{animation:tc-glare ${LOOP / 2}s linear infinite}${keyframes('tc-glare', [[0, 'transform:translateX(-420px)'], [40, 'transform:translateX(-420px)'], [62, 'transform:translateX(520px)'], [100, 'transform:translateX(520px)']])}
.tc-glare{transform:translateX(-420px)}
.tc-star{transform-box:fill-box;transform-origin:center;animation:tc-star 1.5s ease-in-out infinite}@keyframes tc-star{0%,100%{transform:scale(.25) rotate(0)}50%{transform:scale(1) rotate(90deg)}}
.tc-stamp{transform-box:fill-box;transform-origin:center;animation:tc-stamp ${LOOP}s linear infinite}${keyframes('tc-stamp', [[0, 'transform:scale(3);opacity:0'], [at(2.3), 'transform:scale(3);opacity:0'], [at(2.48), 'transform:scale(.9);opacity:1'], [at(2.6), 'transform:scale(1);opacity:1'], [at(LOOP - 0.45), 'transform:scale(1);opacity:1'], [at(LOOP - 0.2), 'transform:scale(1);opacity:0'], [100, 'transform:scale(3);opacity:0']])}`;

  const star = (x, y, r, delay) => `<path class="tc-star" style="animation-delay:${delay}s" d="M${x} ${y - r}L${x + r * 0.22} ${y - r * 0.22}L${x + r} ${y}L${x + r * 0.22} ${y + r * 0.22}L${x} ${y + r}L${x - r * 0.22} ${y + r * 0.22}L${x - r} ${y}L${x - r * 0.22} ${y - r * 0.22}z" fill="#FFF6E2"/>`;
  const rays = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `M0 0L${px(Math.cos(a - 0.13) * 260)} ${px(Math.sin(a - 0.13) * 260)}L${px(Math.cos(a + 0.13) * 260)} ${px(Math.sin(a + 0.13) * 260)}z`; }).join('');
  const stampSize = 46;
  const stampW = displayWidth(rarity, stampSize) + 34;
  const defs = `<clipPath id="tc-card"><rect x="${-CARD.w / 2}" y="${-CARD.h / 2}" width="${CARD.w}" height="${CARD.h}" rx="18"/></clipPath><clipPath id="tc-art"><rect x="-131" y="-138" width="262" height="192"/></clipPath>`;
  const body = `
    <g transform="translate(200 250)"><g class="tc-tilt">
      <rect x="${-CARD.w / 2 + 12}" y="${-CARD.h / 2 + 14}" width="${CARD.w}" height="${CARD.h}" rx="18" fill="#000000" fill-opacity=".3"/>
      <g clip-path="url(#tc-card)"><rect x="${-CARD.w / 2}" y="${-CARD.h / 2}" width="${CARD.w}" height="${CARD.h}" fill="#FFD34D"/><g transform="translate(${-CARD.w / 2} ${-CARD.h / 2})"><g class="tc-foil">${stripes(0, 0.75)}</g></g></g>
      <rect x="-141" y="-204" width="282" height="408" rx="10" fill="#FFF6E2"/>
      ${plateText(-128, -160, fitDisplay(title, nameSize, nameRoom), 'd', `font-size="${nameSize}" fill="${ink}"`)}${plateText(128, -162, hp, 'd', 'font-size="25" text-anchor="end" fill="#D8321F"')}
      <g clip-path="url(#tc-art)"><rect x="-131" y="-138" width="262" height="192" fill="#3A2D7A"/><g transform="translate(0 -42)"><path d="${rays}" fill="#4B3B99"/></g><g transform="translate(-200 -200)"><g class="tc-foil tc-foil2">${stripes(30, 0.34)}</g></g><g transform="translate(0 -34) scale(1.02)">${portrait(facts, { hot: '#FF7A1A' })}</g></g>
      <rect x="-131" y="-138" width="262" height="192" stroke="${ink}" stroke-width="5"/>
      ${plateText(-128, 84, 'CONTRIBUTIONS', 'm', `font-size="16" fill="${ink}"`)}${plateText(-129, 150, count(facts.total), 'd', `font-size="${Math.round(Math.min(82, (150 / displayWidth(count(facts.total), 100)) * 100))}" fill="${ink}"`)}
      <path d="M86 70l46 18v40q0 34 -46 52q-46 -18 -46 -52V88z" fill="${ink}"/>${plateText(86, px(122 + rankSize * 0.36), level, 'd', `font-size="${rankSize}" text-anchor="middle" fill="#FFD34D"`)}
      <path d="M-128 176H20" stroke="${ink}" stroke-width="3"/>${plateText(-128, 194, fitMonoText(facts.login ? `@${facts.login}` : 'unnamed', 15, 170), 'm', `font-size="15" fill="${ink}"`)}
      <g clip-path="url(#tc-card)"><g class="tc-glare"><path d="M-60 -230h70l-110 460h-70z" fill="#FFFFFF" fill-opacity=".5"/><path d="M34 -230h20l-110 460h-20z" fill="#FFFFFF" fill-opacity=".5"/></g></g>
      ${star(-138, -190, 20, 0)}${star(136, 46, 24, -0.6)}${star(-120, 60, 15, -1)}
    </g></g>
    ${rows}
    <g transform="translate(${x0} 40)"><g class="tc-stamp"><rect width="${px(stampW)}" height="66" fill="${c.hot}"/>${plateText(17, 50, rarity, 'd', `font-size="${stampSize}" fill="#1D1735"`)}</g></g>
    ${plateText(x0, 468, fitMonoText(facts.peak ? `Special move: ${count(facts.peak.count)} on ${facts.peak.label}` : 'Special move: none yet', 17, barW), 'm mut', 'font-size="17"')}`;
  return plate({ width: W, height: H, theme: own, css, defs, body, title: `${facts.fullName}, ${rarity.toLowerCase()} trading card, rank ${level}, ${count(facts.total)} contributions` });
}
