import { displayWidth, fitDisplay, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#101B3D', text: '#FFF4DC', secondaryText: '#9DA9D6', accent: '#FFB52E', cardBg: '#101B3D', barBg: '#223063' };
const W = 840;
const H = 500;
const LOOP = 12;
const C = { x: 250, y: 250 };
const INNER = 74;
const OUTER = 200;
const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

// Midnight indigo, dawn rose, noon gold, dusk ember.
const SKY = [[0, '#6C63FF'], [6, '#FF6F91'], [12, '#FFD23F'], [18, '#FF7A2F'], [24, '#6C63FF']];
function skyAt(hour) {
  const i = SKY.findIndex(([h]) => h > hour);
  const [h0, a] = SKY[i - 1];
  const [h1, b] = SKY[i];
  return mixColor(a, b, (hour - h0) / (h1 - h0));
}

/** Point on the 24-hour dial: midnight at the bottom, noon at the top. */
const spot = (r, hour) => {
  const a = ((hour * 15 + 90) * Math.PI) / 180;
  return `${px(Math.cos(a) * r)} ${px(Math.sin(a) * r)}`;
};

/** A day as a sundial: a ray for each hour, lit as the sun comes past. */
export function renderSundial({ zone, stats, who, name }, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const at = (s) => (s / LOOP) * 100;
  const most = Math.max(1, ...stats.hours);
  const peak = stats.total ? stats.peakHour : null;
  const TURN = 8;
  let css = '';

  const rays = stats.hours.map((n, h) => {
    const r = n ? INNER + 16 + Math.sqrt(n / most) * (OUTER - INNER - 16) : INNER + 6;
    const t = 0.2 + (h / 24) * TURN;
    css += `.sd-r${h}{animation:sd-r${h} ${LOOP}s linear infinite}${keyframes(`sd-r${h}`, [[0, 'transform:scale(.34)'], [at(t), 'transform:scale(.34)'], [at(t + 0.25), 'transform:scale(1.07)'], [at(t + 0.4), 'transform:scale(1)'], [at(LOOP - 0.6), 'transform:scale(1)'], [at(LOOP - 0.1), 'transform:scale(.34)'], [100, 'transform:scale(.34)']])}`;
    const d = `M${spot(INNER, h + 0.08)}L${spot(r, h + 0.08)}A${px(r)} ${px(r)} 0 0 1 ${spot(r, h + 0.92)}L${spot(INNER, h + 0.92)}z`;
    return `<g class="sd-r${h}"><path d="${d}" fill="${n ? skyAt(h + 0.5) : c.step(0.18)}"${h === peak ? ` stroke="${c.text}" stroke-width="4" stroke-linejoin="round"` : ''}/></g>`;
  }).join('');

  const ticks = Array.from({ length: 24 }, (_, h) => `M${spot(OUTER + 8, h)}L${spot(OUTER + (h % 6 ? 13 : 18), h)}`).join('');
  const labels = [[0, '00'], [6, '06'], [12, '12'], [18, '18']].map(([h, label]) => {
    const [x, y] = spot(INNER - 17, h).split(' ').map(Number);
    return plateText(x, px(y + 4.5), label, 'm mut', 'font-size="13" text-anchor="middle"');
  }).join('');

  // The sun or moon rides the rim for one turn, then parks on the peak hour.
  const park = peak === null ? 12 : peak + 0.5;
  const turn = (hour) => `transform:rotate(${px(hour * 15)}deg)`;
  // It is the sun from six to six, and the moon for the rest.
  const isDay = (hour) => hour >= 6 && hour < 18;
  const hourAt = (hour) => at(0.2 + (hour / 24) * TURN);
  const parkAt = (hour) => at(0.2 + TURN + (hour / park) * 1.4);
  const orbDay = (sun) => [
    [0, false], [hourAt(6), true], [hourAt(18), false],
    ...(park > 6 ? [[parkAt(6), true]] : []), ...(park > 18 ? [[parkAt(18), false]] : []),
  ].flatMap(([p, day], i, all) => [[p + (i ? 0.6 : 0), `opacity:${day === !!sun ? 1 : 0}`], [i + 1 < all.length ? all[i + 1][0] : 100, `opacity:${day === !!sun ? 1 : 0}`]]);
  css += `.sd-orb{${turn(park)};animation:sd-orb ${LOOP}s linear infinite}${keyframes('sd-orb', [[0, turn(0)], [at(0.2), turn(0)], [at(0.2 + TURN), turn(24)], [at(TURN + 1.6), turn(24 + park)], [at(LOOP - 0.5), turn(24 + park)], [100, turn(48)]])}
.sd-sun{opacity:${isDay(park) ? 1 : 0};animation:sd-sun ${LOOP}s linear infinite}${keyframes('sd-sun', orbDay(1))}
.sd-moon{opacity:${isDay(park) ? 0 : 1};animation:sd-moon ${LOOP}s linear infinite}${keyframes('sd-moon', orbDay(0))}
.sd-glow{transform-box:fill-box;transform-origin:center;animation:sd-glow 2.4s ease-in-out infinite}@keyframes sd-glow{0%,100%{transform:scale(1);opacity:.35}50%{transform:scale(1.6);opacity:.1}}
.sd-tw{animation:sd-tw 3s ease-in-out infinite}@keyframes sd-tw{0%,100%{opacity:1}50%{opacity:.15}}`;
  const orbit = OUTER + 16;
  // Stars keep to the corners around the dial, clear of the rays and the words.
  const spots = Array.from({ length: 160 }, (_, i) => [(i * 197) % 496, (i * 113) % H]).filter(([sx, sy]) => Math.hypot(sx - C.x, sy - C.y) > OUTER + 36);
  const stars = spots.map(([sx, sy], i) => `<circle class="sd-tw" cx="${sx}" cy="${sy}" r="${1 + (i % 3) * 0.6}" fill="${c.text}" style="animation-delay:${px(-i * 0.37)}s"/>`).join('');

  const x = 508;
  const room = W - 28 - x;
  const words = who.name.toUpperCase().split(' ');
  const size = Math.floor(Math.min(words.length > 2 ? 74 : 96, ...words.map((w) => (room / displayWidth(w, 100)) * 100)));
  const hourText = peak === null ? '--:--' : `${String(peak).padStart(2, '0')}:00`;
  const facts = [
    ['BUSIEST DAY', stats.busiestDay >= 0 ? DAYS[stats.busiestDay] : 'NONE YET'],
    ['AFTER DARK', `${Math.round(stats.nightShare * 100)}%`],
    ['WEEKENDS', `${Math.round(stats.weekendShare * 100)}%`],
  ];
  const factSvg = facts.map(([label, value], i) => {
    const y = 368 + i * 40;
    return `<path d="M${x} ${y - 24}H${W - 28}" stroke="${c.step(0.22)}" stroke-width="1.5"/>${plateText(x, y, label, 'm mut', 'font-size="13"')}${plateText(W - 28, y + 3, value, 'd ink', 'font-size="26" text-anchor="end"')}`;
  }).join('');

  const body = `
    ${stars}
    <g transform="translate(${C.x} ${C.y})">
      <circle r="${OUTER + 16}" stroke="${c.step(0.2)}" stroke-width="2" stroke-dasharray="2 8"/>
      <path d="${ticks}" stroke="${c.step(0.45)}" stroke-width="2"/>
      ${rays}
      <circle r="${INNER - 4}" fill="${c.bg}" stroke="${c.step(0.3)}" stroke-width="2"/>
      ${labels}
      ${plateText(0, -1, hourText, 'd ink', 'font-size="33" text-anchor="middle"')}
      ${plateText(0, 19, 'PEAK HOUR', 'm hot', 'font-size="11" text-anchor="middle"')}
      <g class="sd-orb"><g transform="translate(0 ${orbit})"><circle class="sd-glow" r="17" fill="${c.hot}"/><circle class="sd-sun" r="14" fill="${c.hot}" stroke="${c.text}" stroke-width="3"/><g class="sd-moon"><circle r="14" fill="#FFF4DC" stroke="${c.text}" stroke-width="3"/><circle cx="-4" cy="-3" r="3.5" fill="#B9B3C9"/><circle cx="5" cy="4" r="2.5" fill="#B9B3C9"/></g></g></g>
    </g>
    ${plateText(x, 54, fitMonoText(name, 17, room), 'm mut', 'font-size="17"')}
    ${words.map((w, i) => plateText(x, px(74 + size * 0.78 + i * size * 0.94), fitDisplay(w, size, room), `d ${i ? 'hot' : 'ink'}`, `font-size="${size}"`)).join('')}
    ${plateText(x, 310, fitMonoText(who.blurb, 13.5, room), 'm ink', 'font-size="13.5"')}
    ${factSvg}
    ${plateText(W - 28, H - 14, fitMonoText(`${count(stats.total)} commits, ${zone.label} time`, 12, room), 'm mut', 'font-size="12" text-anchor="end"')}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${name}: ${who.name}, peak hour ${hourText}` });
}
