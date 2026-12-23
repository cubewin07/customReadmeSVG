import { displaySize, mixColor, plate, plateText } from '../../svg/plate.js';
import { count, inks, ownTheme, px } from '../variants.js';
import { signatureFacts } from './signature/facts.js';
import { keyframes } from './signature/motion.js';

const OWN = { bg: '#FF3F6C', text: '#FFF4DC', secondaryText: '#FFD3DB', accent: '#FFE14D', cardBg: '#FF3F6C', barBg: '#E02C57' };
const W = 840;
const H = 560;
const INK = '#1C1226';
const CASE = '#F3E7CF';
const PANEL = '#2A2036';
const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const COLORS = ['#FF5C7A', '#FF9340', '#FFD23F', '#8FE052', '#35DCC5', '#57A8FF', '#C993FF'];
const STEPS = 16;
const BEAT = 0.25; // seconds per step
const LOOP = STEPS * BEAT;
const PAD = { x: 104, y: 246, w: 31, h: 33, gapX: 34, gapY: 37 };

/** A drum machine: weekdays are the tracks and the last sixteen weeks are the steps. */
export function renderBeatbox(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const weeks = facts.weeks.slice(-STEPS);
  const blank = STEPS - weeks.length;
  const hits = DAYS.map((_, d) => Array.from({ length: STEPS }, (__, s) => weeks[s - blank]?.days.find((day) => day.weekday === d)?.count || 0));
  const loudest = Math.max(1, ...hits.flat());
  const steps = Array.from({ length: STEPS }, (_, s) => hits.reduce((sum, row) => sum + row[s], 0));
  const peak = Math.max(1, ...steps);
  const all = DAYS.map((_, d) => facts.days.filter((day) => day.weekday === d).reduce((s, day) => s + day.count, 0));
  const best = Math.max(...all) > 0 ? all.indexOf(Math.max(...all)) : -1;
  const level = (n) => (n ? Math.min(4, Math.ceil(4 * Math.sqrt(n / loudest))) : 0);
  const padX = (s) => PAD.x + s * PAD.gapX;
  const padY = (d) => PAD.y + d * PAD.gapY;

  // The speakers move by what each week really adds up to.
  const thump = (name, most) => keyframes(name, steps.flatMap((n, s) => [[(s / STEPS) * 100, `transform:scale(${px((1 + (most - 1) * Math.sqrt(n / peak)) * 100) / 100})`], [((s + 0.8) / STEPS) * 100, 'transform:none']]).concat([[100, `transform:scale(${px((1 + (most - 1) * Math.sqrt(steps[0] / peak)) * 100) / 100})`]]));
  const css = `
.bb-play{transform:translateX(${(STEPS - 4) * PAD.gapX}px);animation:bb-play ${LOOP}s steps(${STEPS}) infinite}@keyframes bb-play{from{transform:none}to{transform:translateX(${STEPS * PAD.gapX}px)}}
.bb-f{opacity:0;animation:bb-f ${LOOP}s linear infinite}@keyframes bb-f{0%{opacity:.9}11%,100%{opacity:0}}
.bb-cone,.bb-cap{transform-box:fill-box;transform-origin:center;animation:bb-cone ${LOOP}s linear infinite}${thump('bb-cone', 1.1)}.bb-cap{animation-name:bb-cap}${thump('bb-cap', 1.26)}
.bb-k{transform-box:fill-box;transform-origin:center;animation:bb-k 4s ease-in-out infinite alternate}@keyframes bb-k{from{transform:rotate(-70deg)}to{transform:rotate(80deg)}}
.bb-n{opacity:0;animation:bb-n 4s ease-out infinite}@keyframes bb-n{0%{opacity:0;transform:none}12%{opacity:1}100%{opacity:0;transform:translate(26px,-96px) rotate(24deg)}}
.bb-row{animation:bb-row ${LOOP / 4}s linear infinite}@keyframes bb-row{0%,49%{opacity:1}50%,100%{opacity:.55}}`;

  const pads = hits.map((row, d) => row.map((n, s) => `<rect x="${padX(s)}" y="${padY(d)}" width="${PAD.w}" height="${PAD.h}" rx="6" fill="${n ? mixColor(PANEL, COLORS[d], [0, 0.36, 0.58, 0.8, 1][level(n)]) : '#3A3048'}" stroke="${INK}" stroke-width="2.5"/>`).join('')).join('');
  const flashes = steps.map((n, s) => (n ? `<path class="bb-f" style="animation-delay:${px((s * BEAT - LOOP) * 100) / 100}s" d="${hits.map((row, d) => (row[s] ? `M${padX(s) + 3} ${padY(d) + 3}h${PAD.w - 6}v${PAD.h - 6}h-${PAD.w - 6}z` : '')).join('')}" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round"/>` : '')).join('');
  const labels = DAYS.map((day, d) => plateText(PAD.x - 12, padY(d) + 24, day.slice(0, 3), `d${d === best ? ' bb-row' : ''}`, `font-size="21" fill="${d === best ? INK : mixColor(INK, CASE, 0.3)}" text-anchor="end"`)).join('');
  let last = '';
  const months = weeks.map((w, i) => {
    const key = w.days[w.days.length - 1]?.date.slice(0, 7) || '';
    const month = facts.months.find((m) => m.key === key)?.label;
    if (!month || key === last || i + blank > STEPS - 2) return '';
    last = key;
    return plateText(padX(i + blank) + 1, padY(6) + PAD.h + 20, month, 'm', `font-size="13" fill="${INK}"`);
  }).join('');

  const speaker = (cy) => `<circle cx="736" cy="${cy}" r="67" fill="${INK}"/><g class="bb-cone"><circle cx="736" cy="${cy}" r="55" fill="${PANEL}" stroke="${CASE}" stroke-opacity=".35" stroke-width="3"/><circle cx="736" cy="${cy}" r="39" stroke="${CASE}" stroke-opacity=".25" stroke-width="3"/></g><g class="bb-cap"><circle cx="736" cy="${cy}" r="21" fill="${c.hot}" stroke="${INK}" stroke-width="4"/><path d="M725 ${cy - 6}q4 -8 11 -8" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/></g>`;
  const knob = (x, i) => `<circle cx="${x}" cy="198" r="21" fill="${INK}"/><g class="bb-k" style="animation-delay:-${px(i * 1.3)}s"><circle cx="${x}" cy="198" r="16" fill="${[COLORS[0], COLORS[2], COLORS[4]][i]}"/><path d="M${x} 196v-11" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/></g>`;
  const note = (x, y, delay) => `<g class="bb-n" style="animation-delay:-${delay}s"><path d="M${x} ${y}v-30l20 -5v28" stroke="${c.text}" stroke-width="5" stroke-linejoin="round"/><ellipse cx="${x - 6}" cy="${y}" rx="8" ry="6" fill="${c.text}"/><ellipse cx="${x + 14}" cy="${y - 6}" rx="8" ry="6" fill="${c.text}"/></g>`;
  const head = best < 0 ? 'WAITING FOR THE FIRST BEAT' : `${DAYS[best]} HITS HARDEST`;
  const size = displaySize(head, W - 56, 112);
  const heard = steps.reduce((s, n) => s + n, 0);
  const body = `
    ${plateText(28, px(26 + size * 0.8), head, 'd ink', `font-size="${size}"`)}
    ${plateText(29, px(58 + size * 0.8), 'Weekdays are the tracks. Weeks are the steps.', 'm ink', 'font-size="17"')}${note(640, 178, 0.4)}${note(706, 170, 1.9)}${note(752, 182, 3.1)}
    <rect x="22" y="152" width="796" height="398" rx="26" fill="${INK}"/><rect x="28" y="150" width="784" height="386" rx="24" fill="${CASE}" stroke="${INK}" stroke-width="6"/><path d="M52 160H788" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
    <rect x="${PAD.x - 7}" y="172" width="318" height="52" rx="8" fill="#C5E86C" stroke="${INK}" stroke-width="5"/>${plateText(PAD.x + 8, 211, `${count(heard)} HITS`, 'd', `font-size="35" fill="${INK}"`)}${plateText(PAD.x + 298, 206, `${STEPS} weeks`, 'm', `font-size="16" fill="${INK}" text-anchor="end"`)}
    ${[494, 550, 606].map(knob).join('')}
    <rect x="${PAD.x - 7}" y="${PAD.y - 7}" width="${STEPS * PAD.gapX + 11}" height="${7 * PAD.gapY + 10}" rx="10" fill="${PANEL}" stroke="${INK}" stroke-width="4"/>${labels}${pads}${flashes}
    <g class="bb-play"><rect x="${PAD.x - 3.5}" y="${PAD.y - 5}" width="${PAD.w + 7}" height="${7 * PAD.gapY + 6}" rx="8" stroke="#FFFFFF" stroke-width="4"/></g>${months}
    ${speaker(252)}${speaker(408)}<path d="${[0, 1, 2].map((i) => `M700 ${490 + i * 11}h72`).join('')}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${facts.fullName}: a drum machine with a track for each weekday over ${STEPS} weeks. ${best < 0 ? 'No beats yet' : `${DAYS[best][0]}${DAYS[best].slice(1).toLowerCase()} is the busiest`}` });
}
