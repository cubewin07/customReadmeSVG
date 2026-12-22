import { displaySize, fitDisplay, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { signatureFacts } from '../plates/signature/facts.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, inks, ownTheme, px } from '../variants.js';
import { isPicture, likeness } from './passport.js';

const OWN = { bg: '#6B3F22', text: '#2B1A0E', secondaryText: '#7A5836', accent: '#B3261E', cardBg: '#6B3F22', barBg: '#7D4C2B' };
const W = 840;
const H = 560;
const LOOP = 13;
const PAPER = '#EBD5A3';
const INK = '#2B1A0E';
const SHOTS = [[738, 82], [50, 372], [770, 404], [372, 512], [636, 158], [60, 150]];

/** Paper with torn edges, drawn from a fixed pattern so that it never changes. */
function torn(x0, y0, x1, y1) {
  const bite = (i) => ((i * 37) % 11) - 5;
  const points = [];
  for (let x = x0, i = 0; x < x1; x += 34, i++) points.push([x, y0 + bite(i)]);
  for (let y = y0, i = 3; y < y1; y += 34, i++) points.push([x1 + bite(i), y]);
  for (let x = x1, i = 5; x > x0; x -= 34, i++) points.push([x, y1 + bite(i)]);
  for (let y = y1, i = 8; y > y0; y -= 34, i++) points.push([x0 + bite(i), y]);
  return `M${points.map(([x, y]) => `${x} ${y}`).join('L')}z`;
}

/** A wanted poster: the charge is the year's contributions, the reward is what the account has earned. */
export function renderWanted(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const wood = inks(own).bg;
  const hot = inks(own).hot;
  const calendar = data?.calendar || {};
  const facts = signatureFacts({ ...data, weeks: calendar.weeks || data?.weeks, totalContributions: calendar.totalContributions ?? data?.totalContributions ?? 0 }, options);
  const at = (s) => (s / LOOP) * 100;
  const language = data?.topLanguages?.[0]?.name || '';
  const streak = calendar.longestStreak || data?.maxStreak || 0;
  const stars = data?.totalStars || 0;

  const charge = facts.total ? `${count(facts.total)} CONTRIBUTIONS` : 'LYING LOW';
  const rap = [
    ['Known as', facts.login ? `@${facts.login}` : 'nobody yet'],
    ['Last seen', data?.location || 'on the internet'],
    ['Weapon', language || 'unknown'],
    ['Record', streak ? `${count(streak)} days without rest` : 'clean'],
  ];
  const reward = stars ? `${count(stars)} STAR${stars === 1 ? '' : 'S'}` : 'ONE CODE REVIEW';

  let css = '';
  const holes = SHOTS.map(([x, y], i) => {
    const t = 2.2 + i * 0.36 + (i > 2 ? 0.7 : 0);
    css += `.wt-h${i}{animation:wt-h${i} ${LOOP}s step-end infinite}${keyframes(`wt-h${i}`, [[0, 'opacity:0'], [at(t), 'opacity:1'], [at(LOOP - 0.4), 'opacity:0'], [100, 'opacity:0']])}
.wt-f${i}{opacity:0;animation:wt-f${i} ${LOOP}s step-end infinite}${keyframes(`wt-f${i}`, [[0, 'opacity:0'], [at(t), 'opacity:1'], [at(t + 0.09), 'opacity:0'], [100, 'opacity:0']])}`;
    const spikes = Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * Math.PI * 2; const r = k % 2 ? 10 : 34; return `${k ? 'L' : 'M'}${px(Math.cos(a) * r)} ${px(Math.sin(a) * r)}`; }).join('');
    return `<g transform="translate(${x} ${y})"><g class="wt-h${i}"><path d="M-13 -4l7 -9l10 -1l9 8l-2 11l-9 8l-11 -3z" fill="${mixColor(PAPER, INK, 0.35)}"/><circle r="7.5" fill="#120A05"/><path d="M8 -6l14 -9M-9 6l-15 7M3 10l5 15" stroke="${INK}" stroke-width="2"/></g><path class="wt-f${i}" d="${spikes}z" fill="#FFD84A"/></g>`;
  }).join('');
  const jolt = SHOTS.flatMap((_, i) => { const t = 2.2 + i * 0.36 + (i > 2 ? 0.7 : 0); return [[at(t - 0.01), 'transform:none'], [at(t + 0.05), `transform:translate(${i % 2 ? 4 : -4}px,3px) rotate(${i % 2 ? 0.5 : -0.5}deg)`], [at(t + 0.14), 'transform:none']]; });
  css += `
.wt-sheet{transform-origin:420px 30px;animation:wt-sheet ${LOOP}s linear infinite}${keyframes('wt-sheet', [[0, 'transform:translateY(-600px) rotate(-7deg)'], [at(0.5), 'transform:translateY(12px) rotate(2deg)'], [at(0.8), 'transform:rotate(-1.2deg)'], [at(1.1), 'transform:none'], ...jolt, [at(LOOP - 0.5), 'transform:none'], [100, 'transform:translateY(620px) rotate(9deg)']])}
.wt-stamp{transform-box:fill-box;transform-origin:center;animation:wt-stamp ${LOOP}s linear infinite}${keyframes('wt-stamp', [[0, 'opacity:0;transform:scale(2.6)'], [at(5.6), 'opacity:0;transform:scale(2.6)'], [at(5.78), 'opacity:1;transform:scale(.94)'], [at(5.9), 'opacity:1;transform:none'], [100, 'opacity:1;transform:none']])}`;

  const picture = data?.avatarBase64 || data?.avatarUrl;
  const portrait = isPicture(picture)
    ? `<image href="${picture}" width="262" height="262" preserveAspectRatio="xMidYMid slice"/><rect width="262" height="262" fill="#9A6A2F" fill-opacity=".28"/>`
    : `<g transform="translate(23 21) scale(1.35)"><path d="${likeness(facts)}" fill="${INK}"/></g>`;
  const planks = Array.from({ length: 5 }, (_, i) => `<path d="M0 ${i * 118 - 6}H${W}" stroke="#000000" stroke-opacity=".35" stroke-width="5"/><path d="M${(i * 173) % 300} ${i * 118 + 40}h${240 + i * 40}M${380 + ((i * 97) % 200)} ${i * 118 + 74}h${200}" stroke="#000000" stroke-opacity=".14" stroke-width="4" stroke-linecap="round"/>`).join('');
  const nail = (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="#3B3B3B"/><circle cx="${x - 2}" cy="${y - 2}" r="2.5" fill="#B9B9B9"/>`;
  const name = fitDisplay(facts.name, Math.max(30, displaySize(facts.name, 406, 66)), 406);
  const chargeSize = displaySize(charge, 406, 46);
  const body = `
    <rect width="${W}" height="${H}" fill="${wood}"/>${planks}
    <g class="wt-sheet">
      <path d="${torn(38, 36, 806, 534)}" fill="#000000" fill-opacity=".35"/><path d="${torn(30, 26, 798, 524)}" fill="${PAPER}"/>
      ${plateText(414, 144, 'WANTED', 'd', `font-size="${displaySize('W A N T E D', 700, 138)}" text-anchor="middle" letter-spacing="14" fill="${INK}"`)}
      <path d="M62 162H766M62 170H766" stroke="${INK}" stroke-width="3"/>
      <g transform="translate(66 192)"><rect x="-6" y="-6" width="274" height="274" fill="${INK}"/><rect width="262" height="262" fill="#D7B877"/>${portrait}</g>
      ${plateText(360, 240, name, 'd', `font-size="${Math.max(30, displaySize(facts.name, 406, 66))}" fill="${INK}"`)}
      ${plateText(362, 268, facts.total ? 'for shipping, in a single year,' : 'for', 'm', `font-size="18" fill="${INK}"`)}
      ${plateText(360, 316, charge, 'd', `font-size="${chargeSize}" fill="${hot}"`)}
      ${rap.map(([label, value], i) => `${plateText(362, 350 + i * 27, label, 'm', `font-size="16" fill="#7A5836"`)}${plateText(478, 350 + i * 27, fitMonoText(value, 16, 288), 'm', `font-size="16" fill="${INK}"`)}`).join('')}
      ${plateText(66, 500, 'Bring a pull request.', 'm', `font-size="15" fill="${INK}"`)}
      <g transform="translate(362 456)"><g class="wt-stamp"><rect width="404" height="50" fill="${hot}"/>${plateText(202, 37, `REWARD: ${reward}`, 'd', `font-size="${displaySize(`REWARD: ${reward}`, 380, 36)}" text-anchor="middle" fill="${PAPER}"`)}</g></g>
      ${nail(56, 52)}${nail(772, 52)}
      ${holes}
    </g>`;
  return plate({ width: W, height: H, theme: own, css, body, title: `Wanted: ${facts.fullName}, for ${count(facts.total)} contributions in a year` });
}
