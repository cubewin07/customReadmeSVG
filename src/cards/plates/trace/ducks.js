import { displaySize, fitDisplay, mixColor, plate, plateText } from '../../../svg/plate.js';
import { count, inks, ownTheme, px } from '../../variants.js';
import { MONTHS } from '../signature/facts.js';
import { keyframes } from '../signature/motion.js';

const OWN = { bg: '#1FA3D8', text: '#062B45', secondaryText: '#0A4A70', accent: '#FFD21F', cardBg: '#1FA3D8', barBg: '#1690C2' };
const W = 1200;
const LOOP = 15;
const RACE = 9.6;
const START = 392;
const FINISH = 1050;
const TOP = 178;
const LANE = 62;
const MAX_DUCKS = 6;
const CAPS = ['#FF4D3D', '#7B4DFF', '#00A36C', '#FF7AB8', '#FF8A00', '#2B3A8F'];

/** The last twelve calendar months, ending with the month of `now`. */
function yearOf(now) {
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1));
    return { key: d.toISOString().slice(0, 7), label: MONTHS[d.getUTCMonth()] };
  });
}

/** A duck race: each repository paddles as far as its running total of commits, month by month. */
export function renderDucks(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const parsed = options.now ? new Date(options.now) : new Date();
  const months = yearOf(Number.isNaN(parsed.getTime()) ? new Date() : parsed);
  const at = (s) => (s / LOOP) * 100;
  const ducks = (Array.isArray(data?.repos) ? data.repos : []).filter((r) => r && !r.isPrivate).map((repo) => {
    let sum = 0;
    const seen = months.map((m) => { sum += (repo.commitDates || []).filter((d) => String(d).startsWith(m.key)).length; return sum; });
    return { name: String(repo.name || 'untitled'), seen, commits: repo.commitCount || sum };
  }).filter((d) => d.commits > 0 && d.seen[11] > 0).sort((a, b) => b.commits - a.commits).slice(0, MAX_DUCKS);
  const most = Math.max(1, ...ducks.map((d) => d.commits));
  const H = TOP + LANE * Math.max(3, ducks.length) + 62;
  const beat = RACE / 12;
  let css = '';

  const lanes = ducks.map((duck, i) => {
    const y = TOP + i * LANE + LANE / 2;
    // Dates can be capped for very busy repositories, so the shape comes from them and the distance from the exact count.
    const xAt = (m) => px(START + (m < 0 ? 0 : (duck.seen[m] / duck.seen[11]) * (duck.commits / most)) * (FINISH - START));
    const end = xAt(11);
    css += `.dk-r${i}{transform:translateX(${end}px);animation:dk-r${i} ${LOOP}s linear infinite}${keyframes(`dk-r${i}`, [[0, `transform:translateX(${START}px)`], [at(0.8), `transform:translateX(${START}px)`], ...months.map((_, m) => [at(0.8 + (m + 1) * beat), `transform:translateX(${xAt(m)}px)`]), [at(LOOP - 0.5), `transform:translateX(${end}px)`], [100, `transform:translateX(${START}px)`]])}`;
    const size = Math.min(displaySize(duck.name, 262, 30), 30);
    const cap = CAPS[i];
    return `<path d="M${START - 40} ${y + 20}H${FINISH}" stroke="#FFFFFF" stroke-opacity=".45" stroke-width="3" stroke-dasharray="4 14" stroke-linecap="round"/>
      ${plateText(28, px(y + 11), fitDisplay(duck.name, Math.max(17, size), 262), 'd ink', `font-size="${Math.max(17, size)}"`)}
      <g class="dk-r${i}"><g transform="translate(0 ${y})"><path class="dk-wake" d="M-34 14l-34 -8M-34 18l-48 4" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/><g class="dk-bob" style="animation-delay:${px(-i * 0.23)}s"><path d="M-34 -6Q-32 18 -4 18Q26 18 26 -2Q18 -8 6 -6Q-14 4 -34 -6z" fill="${c.hot}"/><circle cx="15" cy="-14" r="14" fill="${c.hot}"/><path d="M27 -14l15 4l-15 5z" fill="#FF7A1A"/><circle cx="19" cy="-17" r="2.8" fill="#10212B"/><path d="M-18 2q12 -8 22 2q-10 8 -22 -2z" fill="${mixColor(c.hot, '#000000', 0.16)}"/><path d="M2 -20a13 13 0 0 1 26 -2z" fill="${cap}"/></g></g></g>
      <g class="dk-end">${plateText(W - 28, px(y + 12), count(duck.commits), 'd ink', 'font-size="34" text-anchor="end"')}</g>`;
  }).join('');

  const clock = months.map((m, i) => {
    const from = i ? at(0.8 + i * beat) : 0;
    const to = i < 11 ? at(0.8 + (i + 1) * beat) : 100;
    css += `.dk-m${i}{opacity:${i === 11 ? 1 : 0};animation:dk-m${i} ${LOOP}s step-end infinite}${keyframes(`dk-m${i}`, [[0, `opacity:${i ? 0 : 1}`], [from, 'opacity:1'], [to, `opacity:${i === 11 ? 1 : 0}`]])}`;
    return `<g class="dk-m${i}">${plateText(W - 28, 112, m.label, 'd', 'font-size="92" text-anchor="end" fill="#FFFFFF"')}</g>`;
  }).join('');

  const won = at(0.8 + RACE);
  css += `
.dk-bob{animation:dk-bob .7s ease-in-out infinite alternate}@keyframes dk-bob{from{transform:translateY(2px) rotate(-5deg)}to{transform:translateY(-3px) rotate(5deg)}}
.dk-wake{animation:dk-wake .5s linear infinite alternate}@keyframes dk-wake{from{opacity:.9}to{opacity:.3}}
.dk-water{animation:dk-water 5s linear infinite}@keyframes dk-water{to{transform:translateX(-120px)}}
.dk-end{animation:dk-end ${LOOP}s step-end infinite}${keyframes('dk-end', [[0, 'opacity:0'], [won, 'opacity:1'], [100, 'opacity:0']])}
.dk-win{transform-box:fill-box;transform-origin:0 50%;animation:dk-win ${LOOP}s linear infinite}${keyframes('dk-win', [[0, 'opacity:0;transform:scale(.4)'], [won, 'opacity:0;transform:scale(.4)'], [won + 1.4, 'opacity:1;transform:scale(1.1)'], [won + 2.4, 'opacity:1;transform:scale(1)'], [at(LOOP - 0.5), 'opacity:1;transform:scale(1)'], [at(LOOP - 0.3), 'opacity:0;transform:scale(1)'], [100, 'opacity:0;transform:scale(.4)']])}`;

  const ripples = Array.from({ length: 5 }, (_, r) => `M${-20 - r * 30} ${TOP + 30 + r * ((H - TOP - 90) / 5)}${'q15 -9 30 0t30 0m60 0'.repeat(12)}`).join('');
  const flags = Array.from({ length: Math.ceil((H - TOP - 40) / 16) }, (_, i) => `M${FINISH + (i % 2 ? 0 : 12)} ${TOP - 6 + i * 16}h12v16h-12z`).join('');
  const winner = ducks[0];
  const winText = winner ? `${winner.name} wins by ${count(winner.commits - (ducks[1]?.commits || 0))}` : '';
  const winSize = displaySize(winText, 620, 32);
  const body = `
    <g class="dk-water"><path d="${ripples}" stroke="#FFFFFF" stroke-opacity=".28" stroke-width="4" stroke-linecap="round"/></g>
    <rect width="${W}" height="146" fill="${mixColor(c.bg, '#000000', 0.16)}"/><path d="M0 146${'q20 14 40 0t40 0'.repeat(15)}V140H0z" fill="${mixColor(c.bg, '#000000', 0.16)}"/>
    ${plateText(28, 92, 'THE GREAT REPO DUCK RACE', 'd', `font-size="${displaySize('THE GREAT REPO DUCK RACE', 860, 84)}" fill="#FFFFFF"`)}
    ${plateText(30, 124, 'Every commit in the last 12 months is a paddle.', 'm', 'font-size="19" fill="#FFFFFF"')}
    ${clock}
    <path d="M${FINISH} ${TOP - 6}h24V${H - 46}h-24z" fill="#FFFFFF"/><path d="${flags}" fill="#10212B" clip-path="url(#dk-line)"/>
    ${lanes || `<rect x="${W / 2 - 390}" y="${TOP + 74}" width="780" height="38" rx="19" fill="${c.bg}"/>` + plateText(W / 2, TOP + 100, 'The ducks are still in the box: no public commits yet.', 'm', 'font-size="22" text-anchor="middle" fill="#FFFFFF"')}
    ${winner ? `<g transform="translate(28 ${H - 47})"><g class="dk-win">${plateText(0, 30, winText, 'd', `font-size="${winSize}" fill="#FFFFFF"`)}</g></g>` : ''}`;
  return plate({ width: W, height: H, theme: own, css, defs: `<clipPath id="dk-line"><rect x="${FINISH}" y="${TOP - 6}" width="24" height="${H - 40 - TOP}"/></clipPath>`, body, title: `A duck race between repositories: ${ducks.map((d) => `${d.name} ${count(d.commits)}`).join(', ') || 'no entrants yet'}` });
}
