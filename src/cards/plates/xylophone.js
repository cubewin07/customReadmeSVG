import { displaySize, fitMonoText, inkOn, mixColor, plate, plateText } from '../../svg/plate.js';
import { count, ownTheme, px } from '../variants.js';
import { signatureFacts } from './signature/facts.js';
import { keyframes } from './signature/motion.js';

const OWN = { bg: '#4A1E8C', text: '#FFF6E5', secondaryText: '#CDB4F2', accent: '#FFCF33', cardBg: '#4A1E8C', barBg: '#5E2EA6' };
const W = 840;
const H = 520;
const MID = 330;
const BAR = 90;
const PITCH = 109;
const X0 = 48;
const BEAT = 0.42;
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TONES = ['#FF5147', '#FF9226', '#FFD52E', '#3FC967', '#2EB8E6', '#5C7CFF', '#F06BC8'];

/** A xylophone with a bar per weekday: the more contributions fall on that day, the longer the bar. */
export function renderXylophone(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const facts = signatureFacts(data, options);
  const totals = DAYS.map((_, i) => facts.days.filter((d) => d.weekday === i).reduce((s, d) => s + d.count, 0));
  const most = Math.max(...totals);
  const best = totals.indexOf(most);
  const length = (i) => Math.round(128 + (most ? totals[i] / most : 0) * 172);
  const xOf = (i) => X0 + i * PITCH + BAR / 2;

  // Up the scale and back down, with a rest before it starts over.
  const tune = [0, 1, 2, 3, 4, 5, 6, 6, 5, 4, 3, 2, 1, 0];
  const loop = px(0.5 + tune.length * BEAT + 1.2);
  const at = (s) => (s / loop) * 100;
  const hit = (k) => 0.5 + k * BEAT;
  let css = '';
  const bars = DAYS.map((day, i) => {
    const h = length(i);
    const color = TONES[i];
    const ink = inkOn(color);
    const strikes = tune.map((n, k) => (n === i ? hit(k) : null)).filter((t) => t !== null);
    // The two strikes on Saturday touch, so a settle never runs past the next strike.
    const shake = strikes.flatMap((t) => [[at(t - 0.02), 'transform:none'], [at(t + 0.05), 'transform:translateY(8px)'], [at(t + 0.14), 'transform:translateY(-3px)'], [at(t + 0.24), 'transform:none']]);
    const float = strikes.flatMap((t) => [[at(t - 0.01), 'transform:none;opacity:0'], [at(t + 0.03), 'transform:none;opacity:1'], [at(t + 0.38), 'transform:translateY(-54px) rotate(12deg);opacity:0']]);
    css += `.xy-b${i}{animation:xy-b${i} ${loop}s linear infinite}${keyframes(`xy-b${i}`, [[0, 'transform:none'], ...shake, [100, 'transform:none']])}
.xy-n${i}{opacity:0;animation:xy-n${i} ${loop}s linear infinite}${keyframes(`xy-n${i}`, [[0, 'transform:none;opacity:0'], ...float, [100, 'transform:none;opacity:0']])}`;
    const top = MID - h / 2;
    return `<g class="xy-b${i}"><rect x="${xOf(i) - BAR / 2 + 6}" y="${top + 8}" width="${BAR}" height="${h}" rx="14" fill="#000000" fill-opacity=".28"/><rect x="${xOf(i) - BAR / 2}" y="${top}" width="${BAR}" height="${h}" rx="14" fill="${color}"/><rect x="${xOf(i) - BAR / 2 + 9}" y="${top + 12}" width="8" height="${h - 24}" rx="4" fill="#FFFFFF" fill-opacity=".4"/>
      <circle cx="${xOf(i)}" cy="${top + 17}" r="6" fill="${mixColor(color, '#000000', 0.45)}"/><circle cx="${xOf(i)}" cy="${top + h - 17}" r="6" fill="${mixColor(color, '#000000', 0.45)}"/>
      ${plateText(xOf(i) + 3, top + 58, day.slice(0, 3).toUpperCase(), 'd', `font-size="36" text-anchor="middle" fill="${ink}"`)}${plateText(xOf(i) + 3, top + 82, count(totals[i]), 'd', `font-size="${displaySize(count(totals[i]), 58, 24)}" text-anchor="middle" fill="${ink}"`)}</g>
      <g transform="translate(${xOf(i) + 22} ${top - 12})"><g class="xy-n${i}"><path d="M0 0a8 6 -20 1 1 -3 -5V-34l18 8v9l-13 -6V0z" fill="${color}"/></g></g>`;
  }).join('');

  const strikeY = (i) => MID + length(i) / 2 - 34;
  const pose = (i, lift) => `transform:translate(${xOf(i)}px,${px(strikeY(i) - lift)}px) rotate(${lift ? -9 : 0}deg)`;
  const swing = tune.flatMap((n, k) => [[at(hit(k)), pose(n, 0)], ...(k < tune.length - 1 ? [[at(hit(k) + BEAT / 2), `transform:translate(${px((xOf(n) + xOf(tune[k + 1])) / 2)}px,${px(Math.min(strikeY(n), strikeY(tune[k + 1])) - 46)}px) rotate(-9deg)`]] : [])]);
  css += `.xy-m{${pose(best, 46)};animation:xy-m ${loop}s ease-in-out infinite}${keyframes('xy-m', [[0, pose(0, 60)], ...swing, [at(hit(tune.length - 1) + 0.3), pose(0, 60)], [100, pose(0, 60)]])}`;

  const headline = most ? `${DAYS[best].toUpperCase()} HITS HARDEST` : 'A QUIET INSTRUMENT';
  const size = displaySize(headline, W - 60, 92);
  const weekend = facts.total ? Math.round(((totals[0] + totals[6]) / Math.max(1, totals.reduce((a, b) => a + b, 0))) * 100) : 0;
  const note = most ? `${count(facts.total)} contributions by weekday, ${weekend}% of them at weekends` : `${facts.fullName} has not played a note yet.`;
  // The rails taper with the outer bars, as on a real one.
  const rail = (side) => `M${X0 - 22} ${MID + side * (length(0) / 2 - 17)}${DAYS.map((_, i) => `L${xOf(i)} ${MID + side * (length(i) / 2 - 17)}`).join('')}L${W - 26} ${MID + side * (length(6) / 2 - 17)}`;
  const body = `
    ${plateText(28, px(20 + size * 0.75), headline, 'd ink', `font-size="${size}"`)}
    ${plateText(31, px(48 + size * 0.75), fitMonoText(note, 17, W - 62), 'm mut', 'font-size="17"')}
    <path d="${rail(-1)}${rail(1)}" stroke="#E9B872" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"/>
    ${bars}
    <g class="xy-m"><path d="M4 8L74 300" stroke="#F3DDB0" stroke-width="9" stroke-linecap="round"/><circle r="21" fill="#FFF6E5" stroke="#2A0F55" stroke-width="5"/></g>`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${facts.fullName}'s contributions by weekday as a xylophone: ${DAYS.map((d, i) => `${d} ${count(totals[i])}`).join(', ')}` });
}
