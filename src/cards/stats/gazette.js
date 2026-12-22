import { calculateRank } from '../../core/stats/rank.js';
import { displaySize, fitDisplay, fitMonoText, monoTextWidth, plate, plateText } from '../../svg/plate.js';
import { signatureFacts } from '../plates/signature/facts.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, firstName, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#EFE8D8', text: '#16130F', secondaryText: '#5C5446', accent: '#D7301F', cardBg: '#EFE8D8', barBg: '#D9D0BB' };
const W = 840;
const H = 540;
const LOOP = 14;
const COL = 586;

/** A front page: the year is the headline, its months are the photograph. */
export function renderGazette(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const rank = calculateRank(data || {});
  const at = (s) => (s / LOOP) * 100;
  const first = firstName(facts.fullName).toUpperCase();

  const headline = facts.total ? `${first} SHIPS ${count(facts.total)}` : `${first} PLANS A BIG YEAR`;
  const headSize = displaySize(headline, W - 56, 104);
  const deck = facts.peak
    ? `Best run: ${count(facts.maxStreak)} days. Busiest day: ${count(facts.peak.count)} on ${facts.peak.label}.`
    : 'No contributions on record yet. The presses are warm.';

  // The photograph: one column per month, printed with a halftone screen.
  const months = facts.months.filter((m) => m.days.length > 3).slice(-12);
  const most = Math.max(1, ...months.map((m) => m.total));
  const top = 282;
  const base = 444;
  const step = (COL - 56) / Math.max(1, months.length);
  let css = '';
  const columns = months.map((m, i) => {
    const h = Math.max(3, (m.total / most) * (base - top - 24));
    const x = 28 + i * step;
    const best = m.total === most && m.total > 0;
    const t = 1.3 + i * 0.12;
    css += `.gz-c${i}{transform-box:fill-box;transform-origin:50% 100%;animation:gz-c${i} ${LOOP}s linear infinite}${keyframes(`gz-c${i}`, [[0, 'transform:scaleY(0)'], [at(t), 'transform:scaleY(0)'], [at(t + 0.35), 'transform:scaleY(1.08)'], [at(t + 0.5), 'transform:scaleY(1)'], [100, 'transform:scaleY(1)']])}`;
    return `<g class="gz-c${i}"><rect x="${px(x + 4)}" y="${px(base - h)}" width="${px(step - 8)}" height="${px(h)}" fill="${best ? c.hot : c.text}"/><rect x="${px(x + 4)}" y="${px(base - h)}" width="${px(step - 8)}" height="${px(h)}" fill="url(#gz-dots)"/></g>
      ${plateText(px(x + step / 2), px(base - h - 6), count(m.total), 'm ink', 'font-size="11" text-anchor="middle"')}
      ${plateText(px(x + step / 2), base + 17, m.label, `m ${best ? 'hot' : 'mut'}`, 'font-size="12" text-anchor="middle"')}`;
  }).join('');

  const score = [
    ['COMMITS', facts.commits], ['PULL REQUESTS', facts.pullRequests], ['ISSUES', facts.issues], ['ACTIVE DAYS', facts.activeDays],
  ];
  const side = score.map(([label, value], i) => {
    const y = 302 + i * 40;
    return `${plateText(COL + 20, y, label, 'm mut', 'font-size="12"')}${plateText(W - 28, y + 4, count(value), 'd ink', 'font-size="30" text-anchor="end"')}<path d="M${COL + 20} ${y + 13}H${W - 28}" stroke="${c.step(0.25)}"/>`;
  }).join('');

  const grade = String(rank.level || 'C');
  const ticker = months.length
    ? months.map((m) => `${m.label} ${count(m.total)}`).join('   +++   ')
    : 'STOP PRESS: AWAITING THE FIRST COMMIT';
  const line = `+++   ${ticker}   `;
  // Copies sit exactly one line apart, so the loop has no seam.
  const run = px(monoTextWidth(line, 15));

  css += `
.gz-page{transform-origin:${W / 2}px ${H / 2}px;animation:gz-page ${LOOP}s linear infinite}${keyframes('gz-page', [[0, 'transform:scale(.06) rotate(-900deg)'], [at(0.9), 'transform:scale(1.03) rotate(4deg)'], [at(1.05), 'transform:scale(1) rotate(0deg)'], [at(LOOP - 0.5), 'transform:scale(1) rotate(0deg)'], [at(LOOP - 0.05), 'transform:scale(.06) rotate(720deg)'], [100, 'transform:scale(.06) rotate(-900deg)']])}
.gz-stamp{transform-box:fill-box;transform-origin:center;animation:gz-stamp ${LOOP}s linear infinite}${keyframes('gz-stamp', [[0, 'opacity:0;transform:scale(3)'], [at(3.2), 'opacity:0;transform:scale(3)'], [at(3.38), 'opacity:1;transform:scale(.92)'], [at(3.5), 'opacity:1;transform:scale(1)'], [100, 'opacity:1;transform:scale(1)']])}
.gz-run{animation:gz-run ${px(Math.max(12, line.length / 7))}s linear infinite}@keyframes gz-run{to{transform:translateX(-${run}px)}}`;

  const defs = `<pattern id="gz-dots" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.4" fill="${c.bg}" fill-opacity=".45"/></pattern>`;
  const body = `<g class="gz-page">
    <rect width="${W}" height="${H}" fill="${c.bg}"/>
    <path d="M28 22H${W - 28}M28 92H${W - 28}M28 120H${W - 28}" stroke="${c.text}" stroke-width="3"/>
    ${plateText(W / 2, 80, 'THE COMMIT GAZETTE', 'd ink', `font-size="${displaySize('THE COMMIT GAZETTE', W - 90, 66)}" text-anchor="middle"`)}
    ${plateText(28, 111, fitMonoText(facts.login ? `@${facts.login}` : facts.fullName, 14, 240), 'm ink', 'font-size="14"')}
    ${plateText(W / 2, 111, facts.range || 'FIRST EDITION', 'm mut', 'font-size="14" text-anchor="middle"')}
    ${plateText(W - 28, 111, 'PRICE: 1 STAR', 'm ink', 'font-size="14" text-anchor="end"')}
    ${plateText(W / 2, px(132 + headSize * 0.74), fitDisplay(headline, headSize, W - 56), 'd ink', `font-size="${headSize}" text-anchor="middle"`)}
    ${plateText(W / 2, 254, fitMonoText(deck, 17, W - 60), 'm ink', 'font-size="17" text-anchor="middle"')}
    <path d="M28 270H${W - 28}M${COL} 280V${base + 30}" stroke="${c.text}" stroke-width="1.5"/>
    ${columns || plateText(COL / 2, 368, 'Photograph to follow.', 'm mut', 'font-size="16" text-anchor="middle"')}
    <path d="M28 ${base + 1}H${COL - 28}" stroke="${c.text}" stroke-width="3"/>
    ${plateText(28, base + 37, 'Above: contributions, month by month.', 'm mut', 'font-size="12"')}
    ${side}
    ${plateText(COL + 20, 468, "EDITOR'S GRADE", 'm mut', 'font-size="12"')}${plateText(W - 28, 474, grade, 'd hot', 'font-size="38" text-anchor="end"')}
    <rect y="${H - 46}" width="${W}" height="46" fill="${c.text}"/>
    <g class="gz-run" fill="${c.bg}">${[0, 1, 2].map((i) => plateText(px(i * run), H - 18, line, 'm', 'font-size="15" xml:space="preserve"')).join('')}</g>
    <g transform="translate(748 57) rotate(14) scale(.7)"><g class="gz-stamp"><path d="${Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; const r = i % 2 ? 42 : 54; return `${i ? 'L' : 'M'}${px(Math.cos(a) * r)} ${px(Math.sin(a) * r)}`; }).join('')}z" fill="${c.hot}"/>${plateText(0, 9, 'EXTRA!', 'd', 'font-size="27" text-anchor="middle" fill="#FFF8EE"')}</g></g>
  </g>`;
  // The page spins over a dark desk, so the corners are never bare while it turns.
  return plate({ width: W, height: H, theme: own, css, defs, body: `<rect width="${W}" height="${H}" fill="${c.step(0.82)}"/>${body}`, title: `${facts.fullName}: ${count(facts.total)} contributions on the front page` });
}
