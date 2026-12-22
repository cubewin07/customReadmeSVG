import { displayWidth, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#16203F', text: '#F7EEDB', secondaryText: '#A8B2D6', accent: '#FFB52E', cardBg: '#16203F', barBg: '#24305A' };
const W = 840;
const H = 470;
const LOOP = 12;
const DAY = 9.6; // one swept day; the rest of the loop holds the whole week lit
const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const ROWS = [1, 2, 3, 4, 5, 6, 0];
const X0 = 82;
const Y0 = 204;
const CELL_W = 30;
const CELL_H = 30;

const clock12 = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;

/** An apartment block, a floor per weekday and a window per hour. A window is lit when commits land in it. */
export function renderWindows({ stats, who, zone, name }, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const at = (s) => (s / LOOP) * 100;
  const max = Math.max(1, ...stats.grid.flat());
  const wall = c.step(0.1);
  const dark = mixColor(c.bg, '#000000', 0.28);
  let best = null;
  stats.grid.forEach((row, day) => row.forEach((v, hour) => { if (v > (best?.v || 0)) best = { v, day, hour }; }));

  // Each hour is one column of windows, so the whole week switches on together as the day passes.
  let css = '';
  const columns = Array.from({ length: 24 }, (_, h) => {
    const lit = ROWS.map((day, r) => {
      const v = stats.grid[day][h];
      if (!v) return '';
      return `<rect x="${X0 + h * CELL_W + 4}" y="${Y0 + r * CELL_H + 4}" width="${CELL_W - 8}" height="${CELL_H - 8}" fill="${mixColor(wall, c.hot, 0.3 + 0.7 * Math.sqrt(v / max))}"/>`;
    }).join('');
    const t = 0.1 + (h / 24) * DAY;
    css += `.ws-h${h}{animation:ws-h${h} ${LOOP}s linear infinite}${keyframes(`ws-h${h}`, [[0, 'opacity:0'], [at(t), 'opacity:0'], [at(t + 0.08), 'opacity:1'], [at(LOOP - 0.5), 'opacity:1'], [at(LOOP - 0.1), 'opacity:0'], [100, 'opacity:0']])}`;
    return lit ? `<g class="ws-h${h}">${lit}</g>` : '';
  }).join('');
  const panes = ROWS.map((_, r) => Array.from({ length: 24 }, (__, h) => `M${X0 + h * CELL_W + 4} ${Y0 + r * CELL_H + 4}h${CELL_W - 8}v${CELL_H - 8}h${8 - CELL_W}z`).join('')).join('');

  // Sky: night, dawn, day, dusk, night, stepping through flat print tones.
  const night = c.bg;
  const tones = [[0, night], [5, night], [7, mixColor(night, '#FF8F5A', 0.55)], [9, mixColor(night, '#6FC3F2', 0.6)], [16, mixColor(night, '#6FC3F2', 0.6)], [18.5, mixColor(night, '#FF6A4D', 0.6)], [20.5, night], [24, night]];
  css += `.ws-sky{fill:${night};animation:ws-sky ${LOOP}s linear infinite}${keyframes('ws-sky', tones.map(([h, fill]) => [at((h / 24) * DAY), `fill:${fill}`]).concat([[100, `fill:${night}`]]))}`;
  const arc = (from, to) => Array.from({ length: 13 }, (_, i) => {
    const u = i / 12;
    return [at(((from + (to - from) * u) / 24) * DAY), `transform:translate(${px(556 + 214 * u)}px,${px(262 - Math.sin(u * Math.PI) * 172)}px)`];
  });
  const under = 'transform:translate(556px,262px)';
  css += `.ws-sun{transform:translate(770px,300px);animation:ws-sun ${LOOP}s linear infinite}${keyframes('ws-sun', [[0, under], ...arc(6, 19.5), [at((19.8 / 24) * DAY), 'transform:translate(770px,300px)'], [100, 'transform:translate(770px,300px)']])}`;
  css += `.ws-moon{animation:ws-moon ${LOOP}s linear infinite}${keyframes('ws-moon', [[0, 'transform:translateY(0)'], [at((5 / 24) * DAY), 'transform:translateY(0)'], [at((7 / 24) * DAY), 'transform:translateY(210px)'], [at((19 / 24) * DAY), 'transform:translateY(210px)'], [at((21.5 / 24) * DAY), 'transform:translateY(0)'], [100, 'transform:translateY(0)']])}`;
  // The hour hand of the building: a marker that runs along the roof.
  css += `.ws-now{transform:translateX(${best ? best.hour * CELL_W : 0}px);animation:ws-now ${LOOP}s linear infinite}${keyframes('ws-now', [[0, 'transform:translateX(0)'], [at(DAY), `transform:translateX(${23.5 * CELL_W}px)`], [at(LOOP - 0.4), `transform:translateX(${23.5 * CELL_W}px)`], [at(LOOP - 0.1), 'transform:translateX(0)'], [100, 'transform:translateX(0)']])}`;

  let tenant = '';
  if (best) {
    const r = ROWS.indexOf(best.day);
    const t = 0.1 + (best.hour / 24) * DAY;
    css += `.ws-cat{animation:ws-cat ${LOOP}s linear infinite;transform-box:fill-box;transform-origin:50% 100%}${keyframes('ws-cat', [[0, 'transform:scaleY(0)'], [at(t + 0.1), 'transform:scaleY(0)'], [at(t + 0.3), 'transform:scaleY(1.15)'], [at(t + 0.42), 'transform:scaleY(1)'], [at(LOOP - 0.5), 'transform:scaleY(1)'], [at(LOOP - 0.3), 'transform:scaleY(0)'], [100, 'transform:scaleY(0)']])}
.ws-tail{transform-box:fill-box;transform-origin:0 100%;animation:ws-tail 1.1s ease-in-out infinite alternate}@keyframes ws-tail{from{transform:rotate(-16deg)}to{transform:rotate(22deg)}}`;
    const x = X0 + best.hour * CELL_W + CELL_W / 2;
    const y = Y0 + r * CELL_H + CELL_H - 2;
    // Twice the window's size, sitting on the sill of the busiest hour of the week.
    tenant = `<g transform="translate(${x} ${y})"><path d="M${-CELL_W / 2 - 4} 1h${CELL_W + 8}" stroke="${c.text}" stroke-width="4"/><g class="ws-cat"><path class="ws-tail" d="M9 -3q16 -4 12 -20" stroke="${dark}" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M-13 0V-20l-3 -16 9 6h10l9 -6 -2 16V0z" fill="${dark}"/><path d="M-9 -24h3M0 -24h3" stroke="${c.hot}" stroke-width="3.4"/></g></g>`;
  }

  const title = who.name.toUpperCase();
  const size = Math.min(96, (440 / displayWidth(title, 100)) * 100);
  const note = best ? `${count(best.v)} commits, ${DAYS[ROWS.indexOf(best.day)]} ${clock12(best.hour)}` : 'No commits in the last year';
  const body = `
    <rect class="ws-sky" width="${W}" height="${H}"/>
    <g class="ws-moon"><circle cx="720" cy="84" r="40" fill="${c.text}"/><circle cx="738" cy="72" r="34" class="ws-sky"/></g>
    <circle class="ws-sun" r="46" fill="${OWN.accent}"/>
    ${plateText(44, 48, fitMonoText(name, 18, 420), 'm ink', 'font-size="18"')}
    ${plateText(42, px(62 + size * 0.76), title, 'd ink', `font-size="${px(size)}"`)}
    <rect x="18" y="${Y0 - 14}" width="${W - 36}" height="${H}" fill="${wall}"/><rect x="18" y="${Y0 - 14}" width="${W - 36}" height="7" fill="${c.text}"/>
    <g transform="translate(${X0 + CELL_W / 2} ${Y0 - 14})"><g class="ws-now"><path d="M-12 -16h24l-12 16z" fill="${c.hot}"/></g></g>
    <path d="${panes}" fill="${dark}"/>${columns}${tenant}
    ${DAYS.map((d, r) => plateText(32, Y0 + r * CELL_H + 21, d, 'm ink', 'font-size="17"')).join('')}
    ${[0, 6, 12, 18].map((h) => plateText(X0 + h * CELL_W + 4, Y0 + 7 * CELL_H + 23, clock12(h), 'm ink', 'font-size="17"')).join('')}
    ${plateText(W - 34, Y0 + 7 * CELL_H + 23, zone.label, 'm mut', 'font-size="17" text-anchor="end"')}
    ${plateText(44, Y0 - 34, best ? `Busiest window: ${note}` : note, 'm ink', 'font-size="18"')}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${name}: ${who.name}, ${note}` });
}
