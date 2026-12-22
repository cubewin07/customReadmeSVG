import { displayWidth, fitMonoText, plate, plateText } from '../../svg/plate.js';
import { signatureFacts } from '../plates/signature/facts.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#10143A', text: '#FBF1DC', secondaryText: '#A9AEDB', accent: '#FF5A3C', cardBg: '#10143A', barBg: '#1D2358' };
const W = 840;
const H = 450;
const LOOP = 14;
const GROUND = 366;
const INKS = ['#FF5A3C', '#FFC53D', '#5CC8FF', '#FF8FB8', '#7BE0A3'];

/** One shell: petals around a centre, drawn at full size so CSS only has to scale it up. */
function shell(r, petals, colors, big) {
  const ring = (from, to, n, turn, color, width) => `<path d="${Array.from({ length: n }, (_, i) => {
    const a = ((i + turn) / n) * Math.PI * 2;
    return `M${px(Math.cos(a) * from)} ${px(Math.sin(a) * from)}L${px(Math.cos(a) * to)} ${px(Math.sin(a) * to)}`;
  }).join('')}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
  const dots = (at, n, turn, color, size) => Array.from({ length: n }, (_, i) => {
    const a = ((i + turn) / n) * Math.PI * 2;
    return `<circle cx="${px(Math.cos(a) * at)}" cy="${px(Math.sin(a) * at)}" r="${px(size)}" fill="${color}"/>`;
  }).join('');
  const w = px(Math.max(2.4, r * 0.055));
  return `${ring(r * 0.34, r * 0.8, petals, 0, colors[0], w)}${ring(r * 0.14, r * 0.46, petals, 0.5, colors[1], w)}${dots(r * 0.95, petals, 0, colors[0], w * 0.95)}${dots(r * 0.6, petals, 0.5, colors[1], w * 0.8)}${big ? ring(r * 0.88, r * 1.06, petals, 0.5, colors[2], w) : ''}<circle r="${px(w * 1.3)}" fill="${colors[2]}"/>`;
}

/** A fireworks festival: one rocket a month, as high as its total, bursting as wide as its best day. */
export function renderHanabi(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const months = facts.months.filter((m) => m.days.length > 3).slice(-12);
  const maxTotal = Math.max(1, ...months.map((m) => m.total));
  const maxDay = Math.max(1, ...months.map((m) => m.busiest?.count || 0));
  const top = months.reduce((best, m, i) => (m.total > (months[best]?.total ?? -1) ? i : best), 0);
  const at = (s) => Math.min(100, (s / LOOP) * 100);
  const colW = (W - 72) / Math.max(1, months.length);

  // Months go up in calendar order; the biggest waits for the finale.
  const order = months.map((_, i) => i).filter((i) => i !== top).concat(months.length ? [top] : []);
  const gap = 9.2 / Math.max(1, months.length);
  const last = months.length > 5 ? 10.3 : 0.2 + months.length * gap * 0.3;
  let css = '';
  const art = order.map((index, slot) => {
    const m = months[index];
    const isTop = index === top;
    const t = isTop ? last : 0.15 + slot * gap;
    const x = 36 + (index + 0.5) * colW;
    const reach = Math.sqrt(m.total / maxTotal);
    const r = !m.total ? 0 : isTop ? 138 : 30 + Math.sqrt((m.busiest?.count || 0) / maxDay) * 66;
    const cx = Math.min(W - 24 - r, Math.max(24 + r, x));
    const cy = isTop ? 172 : Math.max(62 + r * 0.4, GROUND - 62 - reach * 226);
    if (!m.total) return '';
    const dist = GROUND - cy;
    const fly = 0.62;
    css += `.hb-r${index}{stroke-dasharray:54 900;stroke-dashoffset:58;animation:hb-r${index} ${LOOP}s linear infinite}${keyframes(`hb-r${index}`, [[0, 'stroke-dashoffset:58'], [at(t), 'stroke-dashoffset:58'], [at(t + fly), `stroke-dashoffset:${px(-dist)}`], [100, `stroke-dashoffset:${px(-dist)}`]])}
.hb-b${index}{animation:hb-b${index} ${LOOP}s linear infinite}${keyframes(`hb-b${index}`, [
  [0, 'transform:scale(.02);opacity:0'], [at(t + fly), 'transform:scale(.02);opacity:1'], [at(t + fly + 0.14), 'transform:scale(.78);opacity:1'],
  [at(t + fly + 0.5), 'transform:scale(1.02);opacity:1'], [at(t + fly + (isTop ? 2 : 2.1)), `transform:translateY(${px(r * 0.06)}px) scale(1.06);opacity:1`],
  [at(t + fly + (isTop ? 2.9 : 3.6)), `transform:translateY(${px(r * 0.3)}px) scale(1.1);opacity:0`], [100, 'transform:scale(.02);opacity:0'],
])}`;
    const colors = isTop ? [c.hot, '#FFC53D', c.text] : [INKS[(index * 3) % INKS.length], INKS[(index * 3 + 1) % INKS.length], c.text];
    return `<path class="hb-r${index}" d="M${px(cx)} ${GROUND}V${px(cy)}" stroke="${c.text}" stroke-width="4" stroke-linecap="round"/><g transform="translate(${px(cx)} ${px(cy)})"><g class="hb-b${index}">${shell(r, isTop ? 24 : 12, colors, isTop)}</g></g>`;
  });

  // The town is the year itself, one roof per week.
  const totals = facts.weeks.map((w) => w.total);
  const maxWeek = Math.max(1, ...totals);
  const roof = W / Math.max(1, totals.length);
  const town = `<path d="M0 ${H}V${GROUND}${totals.map((v) => `V${px(GROUND + 4 - 10 - Math.sqrt(v / maxWeek) * 34)}h${px(roof)}`).join('')}V${H}z" fill="${c.step(0.2)}"/>`;
  const lamps = Array.from({ length: totals.length }, (_, i) => (totals[i] && i % 2 === 0 ? `M${px(i * roof + roof * 0.35)} ${GROUND + 6}v5` : '')).join('');
  const labels = months.map((m, i) => `<g class="${i === top ? 'hot' : 'ink'}">${plateText(px(36 + (i + 0.5) * colW), 408, m.label, i === top ? 'm hot' : 'm mut', 'font-size="17" text-anchor="middle"')}${plateText(px(36 + (i + 0.5) * colW), 432, count(m.total), i === top ? 'd hot' : 'd ink', 'font-size="22" text-anchor="middle"')}</g>`).join('');

  const total = count(facts.total);
  const finale = months[top];
  const t = last + 0.62;
  css += `.hb-sky{opacity:0;animation:hb-sky ${LOOP}s linear infinite}${keyframes('hb-sky', [[0, 'opacity:0'], [at(t), 'opacity:0'], [at(t + 0.06), 'opacity:1'], [at(t + 0.7), 'opacity:0'], [100, 'opacity:0']])}
.hb-win{animation:hb-win ${LOOP}s linear infinite}${keyframes('hb-win', [[0, 'opacity:0;transform:scale(.7)'], [at(t + 0.1), 'opacity:0;transform:scale(.7)'], [at(t + 0.3), 'opacity:1;transform:scale(1.08)'], [at(t + 0.45), 'opacity:1;transform:scale(1)'], [at(LOOP - 0.4), 'opacity:1;transform:scale(1)'], [at(LOOP - 0.15), 'opacity:0;transform:scale(.96)'], [100, 'opacity:0;transform:scale(.7)']])}
.hb-win{transform-box:fill-box;transform-origin:0 50%}
.hb-tw{animation:hb-tw 2.6s ease-in-out infinite alternate}@keyframes hb-tw{from{opacity:.25}to{opacity:.9}}`;
  const stars = Array.from({ length: 34 }, (_, i) => `M${(i * i * 37 + i * 211) % W} ${20 + ((i * i * 53 + i * 29) % 270)}h.1`).join('');
  const label = finale ? `${finale.label}: ${count(finale.total)}` : '';
  const labelW = displayWidth(label, 34) + 28;
  const body = `
    <path class="hb-tw" d="${stars}" stroke="${c.mut}" stroke-width="3" stroke-linecap="round"/>
    ${finale?.total ? `<rect class="hb-sky" width="${W}" height="${H}" fill="${c.hot}" fill-opacity=".34"/>` : plateText(W / 2, 230, 'A quiet sky, so far.', 'm ink', 'font-size="20" text-anchor="middle"')}
    ${art.join('')}
    ${town}<path d="${lamps}" stroke="#FFC53D" stroke-width="4"/>
    <rect y="384" width="${W}" height="${H - 384}" fill="${c.bg}"/>
    ${labels}
    ${plateText(36, 92, total, 'd ink', 'font-size="84"')}
    ${plateText(38, 128, 'contributions', 'm ink', 'font-size="18"')}${plateText(38, 151, fitMonoText(facts.fullName, 18, 260), 'm mut', 'font-size="18"')}
    ${finale?.total ? `<g class="hb-win"><rect x="36" y="172" width="${px(labelW)}" height="46" fill="${c.hot}"/>${plateText(50, 207, label, 'd', 'font-size="34" fill="#1A0D05"')}</g>` : ''}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${facts.fullName}: a year of fireworks, ${total} contributions` });
}
