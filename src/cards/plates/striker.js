import { displaySize, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { count, inks, ownTheme, px } from '../variants.js';
import { signatureFacts } from './signature/facts.js';
import { keyframes } from './signature/motion.js';

const OWN = { bg: '#BFEBD3', text: '#2B1038', secondaryText: '#44664F', accent: '#E5304F', cardBg: '#BFEBD3', barBg: '#9AD6B5' };
const W = 840;
const H = 570;
const INK = '#2B1038';
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TOWER = 648; // centre of the tower
const REST = 456; // where the puck sits before a swing
const RISE = 330; // from there up to the bell
const TURN = 1.25;

/** A fairground high striker: each weekday swings once, and the busiest one rings the bell. */
export function renderStriker(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const totals = DAYS.map((_, i) => facts.days.filter((d) => d.weekday === i).reduce((s, d) => s + d.count, 0));
  const most = Math.max(...totals);
  // Weakest first, so the bell is always the last thing to happen.
  const turns = DAYS.map((day, i) => ({ day, total: totals[i], lift: most ? Math.round((totals[i] / most) * RISE) : 0 })).sort((a, b) => a.total - b.total);
  const best = turns[6];

  const loop = px(0.7 + turns.length * TURN + 2.2);
  const at = (s) => (s / loop) * 100;
  const hit = (k) => 0.7 + k * TURN + 0.5;
  const up = (n) => `transform:translateY(${-n}px)`;

  const puck = [[0, up(0)]];
  const swing = [[0, 'transform:rotate(-112deg)']];
  let css = '';
  turns.forEach((turn, k) => {
    const t = hit(k);
    const bell = most > 0 && k === 6;
    puck.push([at(t), up(0)], [at(t + 0.1), up(px(turn.lift * 0.62))], [at(t + 0.2), up(px(turn.lift * 0.9))], [at(t + 0.32), up(turn.lift)], ...(bell ? [[at(t + 1.9), up(turn.lift)], [at(t + 2.2), up(0)]] : [[at(t + 0.48), up(px(turn.lift * 0.8))], [at(t + 0.66), up(0)]]));
    swing.push([at(t - 0.34), 'transform:rotate(-124deg)'], [at(t), 'transform:rotate(0deg)'], [at(t + 0.08), 'transform:rotate(-7deg)'], [at(t + 0.2), 'transform:none'], [at(t + (bell ? 1.6 : 0.55)), bell ? 'transform:none' : 'transform:rotate(-112deg)']);
    css += `.sk-l${k}{animation:sk-l${k} ${loop}s linear infinite}${keyframes(`sk-l${k}`, [[0, 'opacity:0'], [at(t + 0.28), 'opacity:0'], [at(t + 0.34), 'opacity:1'], [at(loop - 0.25), 'opacity:1'], [100, 'opacity:0']])}`;
  });
  puck.push([100, up(0)]);
  swing.push([100, 'transform:rotate(-112deg)']);
  const ring = hit(6) + 0.32;
  css += `.sk-p{${up(best.lift)};animation:sk-p ${loop}s linear infinite}${keyframes('sk-p', puck)}
.sk-a{transform-origin:468px 356px;animation:sk-a ${loop}s ease-in infinite}${keyframes('sk-a', swing)}
.sk-bell{transform-origin:${TOWER}px 66px;animation:sk-bell ${loop}s linear infinite}${keyframes('sk-bell', [[0, 'transform:none'], [at(ring), 'transform:none'], ...Array.from({ length: 8 }, (_, i) => [at(ring + 0.08 + i * 0.13), `transform:rotate(${(i % 2 ? 1 : -1) * (15 - i * 1.7)}deg)`]), [at(ring + 1.3), 'transform:none'], [100, 'transform:none']])}
.sk-ding{animation:sk-ding ${loop}s linear infinite}${keyframes('sk-ding', [[0, 'opacity:0'], [at(ring), 'opacity:0'], [at(ring + 0.05), 'opacity:1'], [at(loop - 0.25), 'opacity:1'], [100, 'opacity:0']])}
.sk-o{animation:sk-o .9s step-end infinite}@keyframes sk-o{50%{opacity:.35}}.sk-f{transform-origin:138px 268px;animation:sk-f 1.4s ease-in-out infinite alternate}@keyframes sk-f{to{transform:skewY(7deg)}}`;

  // Marks sit at their true height; the names beside them are nudged apart so none overlap.
  const spots = [];
  [...turns].reverse().forEach((turn, i) => { spots.push(Math.max(REST - turn.lift + 9, i ? spots[i - 1] + 39 : 0)); });
  for (let i = spots.length - 1, floor = 494; i >= 0; i--, floor -= 39) spots[i] = Math.min(spots[i], floor);
  const marks = !most ? '' : [...turns].reverse().map((turn, i) => {
    const y = REST - turn.lift;
    const tone = i ? c.text : c.hot;
    return `<g class="sk-l${6 - i}"><path d="M${TOWER + 25} ${y}h14L${TOWER + 52} ${px(spots[i] - 9)}h8" stroke="${tone}" stroke-width="4" stroke-linejoin="round"/>${plateText(TOWER + 66, px(spots[i]), turn.day.slice(0, 3).toUpperCase(), `d ${i ? 'ink' : 'hot'}`, 'font-size="29"')}${plateText(W - 18, px(spots[i]), count(turn.total), `d ${i ? 'ink' : 'hot'}`, `font-size="${displaySize(count(turn.total), 56, 29)}" text-anchor="end"`)}</g>`;
  }).join('');

  const bulbs = Array.from({ length: 12 }, (_, i) => [-1, 1].map((s) => `<circle${(i + (s > 0 ? 1 : 0)) % 2 ? ' class="sk-o"' : ''} cx="${TOWER + s * 29}" cy="${116 + i * 31}" r="5" fill="#FFE27A" stroke="${INK}" stroke-width="2"/>`).join('')).join('');
  const tower = `<rect x="${TOWER - 40}" y="92" width="80" height="404" rx="10" fill="${c.hot}" stroke="${INK}" stroke-width="5"/><rect x="${TOWER - 17}" y="102" width="34" height="372" rx="6" fill="#FFF4DC" stroke="${INK}" stroke-width="4"/><path d="M${TOWER} 112V462" stroke="${INK}" stroke-width="3" stroke-dasharray="3 13"/>${bulbs}
    <path d="M${TOWER - 62} 496h124l14 30H${TOWER - 76}z" fill="${mixColor(c.hot, '#000000', 0.3)}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <g class="sk-bell"><path d="M${TOWER - 40} 92q4 -46 40 -46t40 46z" fill="#FFC62E" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="${TOWER}" cy="42" r="8" fill="#FFC62E" stroke="${INK}" stroke-width="4"/><path d="M${TOWER - 24} 82q3 -22 16 -26" stroke="#FFF4DC" stroke-width="5" stroke-linecap="round"/></g>
    <g class="sk-p"><rect x="${TOWER - 23}" y="${REST - 11}" width="46" height="22" rx="7" fill="#3D7BFF" stroke="${INK}" stroke-width="5"/></g>`;
  const ding = most ? `<g class="sk-ding"><path d="M${TOWER - 62} 60l-26 -10M${TOWER - 54} 34l-19 -18M${TOWER + 62} 60l26 -10M${TOWER + 54} 34l19 -18" stroke="${c.text}" stroke-width="6" stroke-linecap="round"/>${plateText(W - 16, 56, 'DING!', 'd hot', 'font-size="36" text-anchor="end"')}</g>` : '';

  // The strongman faces the tower. His arms and the mallet are one piece that swings from the shoulder.
  const man = `<ellipse cx="452" cy="522" rx="74" ry="10" fill="${INK}" fill-opacity=".2"/>
    <path d="M436 440L418 512M468 440L488 512" stroke="${INK}" stroke-width="37" stroke-linecap="round"/><path d="M436 440L418 512M468 440L488 512" stroke="#F2B48C" stroke-width="28" stroke-linecap="round"/><path d="M402 508h38v16h-46q0 -12 8 -16zM474 508h30q12 4 14 16h-44z" fill="${INK}"/>
    <path d="M404 340q46 -26 92 0q8 58 -14 118h-60q-24 -58 -18 -118z" fill="#FFF4DC" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M405 366h92M408 394h86M414 422h75M421 448h63" stroke="${c.hot}" stroke-width="12"/><path d="M404 340q46 -26 92 0q8 58 -14 118h-60q-24 -58 -18 -118z" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="456" cy="290" r="37" fill="#F2B48C" stroke="${INK}" stroke-width="5"/><path d="M420 280q2 -30 36 -30q26 0 34 22q-34 -8 -70 8z" fill="${INK}"/><circle cx="476" cy="286" r="4.5" fill="${INK}"/><path d="M462 306q8 -9 17 -1q9 -8 19 1q5 -1 8 -8q3 18 -14 17q-8 0 -13 -4q-6 5 -15 4q-17 0 -14 -16q4 7 12 7z" fill="${INK}"/>
    <g class="sk-a"><path d="M522 397L600 461" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M522 397L600 461" stroke="#B9763B" stroke-width="8" stroke-linecap="round"/><g transform="translate(592 454) rotate(39)"><rect x="-22" y="-36" width="44" height="72" rx="8" fill="#8B5A2B" stroke="${INK}" stroke-width="5"/><path d="M-22 -20h44M-22 20h44" stroke="#FFC62E" stroke-width="7"/></g>
      <path d="M468 356L530 404M452 368L516 396" stroke="${INK}" stroke-width="31" stroke-linecap="round"/><path d="M468 356L530 404M452 368L516 396" stroke="#F2B48C" stroke-width="22" stroke-linecap="round"/></g>`;

  const tent = `<path d="M138 268L18 372H258z" fill="#FFF4DC"/><path d="M138 268L66 372H42zM138 268L114 372H90zM138 268L162 372H186zM138 268L210 372H234z" fill="${c.hot}" transform="translate(0 0)"/><path d="M30 372H246V526H30z" fill="#FFF4DC"/><path d="M30 372h27v154H30zM84 372h27v154H84zM165 372h27v154h-27zM219 372h27v154h-27z" fill="${c.hot}"/><path d="M111 526V430q27 -34 54 0v96z" fill="${INK}"/><path d="M18 372q20 30 40 0q20 30 40 0q20 30 40 0q20 30 40 0q20 30 40 0q20 30 40 0z" fill="#FFC62E" stroke="${INK}" stroke-width="4"/><path d="M138 268L18 372M138 268L258 372M30 384V526M246 384V526" stroke="${INK}" stroke-width="4"/><path d="M138 270v-38" stroke="${INK}" stroke-width="5"/><path class="sk-f" d="M138 232l40 11l-40 13z" fill="#3D7BFF" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;

  const first = most ? best.day.toUpperCase() : 'STEP RIGHT UP';
  const size = displaySize(first, 400, 108);
  const second = most ? 'RINGS THE BELL' : 'AND SWING';
  const size2 = displaySize(second, 400, 60);
  const note = most ? `${count(best.total)} of ${count(facts.total)} contributions` : 'No weekday has scored yet.';
  const y1 = 26 + size * 0.75;
  const y2 = y1 + 14 + size2 * 0.75;
  const body = `
    <path d="M0 500Q220 476 440 494T${W} 484V${H}H0z" fill="${mixColor(c.bg, '#1F7A4D', 0.35)}"/><path d="M0 526H${W}V${H}H0z" fill="${mixColor(c.bg, '#1F7A4D', 0.6)}"/>
    ${tent}${tower}${ding}${marks}${man}
    ${plateText(28, px(y1), first, 'd hot', `font-size="${size}"`)}${plateText(28, px(y2), second, 'd ink', `font-size="${size2}"`)}
    ${plateText(30, px(y2 + 28), fitMonoText(note, 16, 400), 'm ink', 'font-size="16"')}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${facts.fullName}'s contributions by weekday on a high striker: ${DAYS.map((d, i) => `${d} ${count(totals[i])}`).join(', ')}` });
}
