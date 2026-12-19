import { displayWidth, fitMonoText, plate, plateText } from '../../svg/plate.js';
import { signatureFacts } from '../plates/signature/facts.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#E9E1D0', text: '#191613', secondaryText: '#6A6053', accent: '#E23D28', cardBg: '#E9E1D0', barBg: '#D8CDB8' };
const W = 840;
const H = 430;
const LOOP = 14;
const PLAYED = 12.2;
const C = { x: 412, y: 215 };
const OUTER = 182;
const INNER = 76;
const PIVOT = { x: 762, y: 78 };
const ARM = 322;

/** Arm angle that puts the needle on the groove of radius `r`. */
function armAngle(r) {
  const dx = C.x - PIVOT.x;
  const dy = C.y - PIVOT.y;
  const d = Math.hypot(dx, dy);
  const toCentre = Math.atan2(dy, dx);
  return ((toCentre - Math.acos(Math.min(1, (d * d + ARM * ARM - r * r) / (2 * d * ARM)))) * 180) / Math.PI;
}

/** The year pressed into a record: one groove per week, one notch per active day, louder when busier. */
function grooves(facts, shades) {
  const n = Math.max(1, facts.weeks.length);
  const step = (OUTER - INNER) / n;
  const paths = shades.map(() => '');
  for (const day of facts.days) {
    if (!day.count) continue;
    const r = OUTER - (day.week + 0.5) * step;
    const a0 = (day.weekday / 7) * Math.PI * 2 + 0.05;
    const a1 = ((day.weekday + 1) / 7) * Math.PI * 2 - 0.05;
    const level = Math.min(shades.length - 1, Math.floor(Math.sqrt(day.count / facts.maxCount) * shades.length));
    paths[level] += `M${px(Math.cos(a0) * r)} ${px(Math.sin(a0) * r)}A${px(r)} ${px(r)} 0 0 1 ${px(Math.cos(a1) * r)} ${px(Math.sin(a1) * r)}`;
  }
  return { step, svg: paths.map((d, i) => (d ? `<path d="${d}" stroke="${shades[i]}" stroke-width="${px(step * 0.72)}"/>` : '')).join('') };
}

export function renderVinyl(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const disc = '#171412';
  const { step, svg } = grooves(facts, ['#4A423B', '#857768', '#D9CBB2', c.hot]);
  const weeks = Math.max(1, facts.weeks.length);
  const radius = (week) => OUTER - (week + 0.5) * step;
  const at = (s) => (s / LOOP) * 100;
  const weekAt = (week) => 0.5 + ((week + 0.5) / weeks) * (PLAYED - 0.7);

  // The needle tracks inward week by week and hops on the loudest one.
  const rest = `transform:rotate(${px(armAngle(OUTER) - 5)}deg)`;
  const on = (week) => `transform:rotate(${px(armAngle(radius(week)))}deg)`;
  const arm = [[0, `transform:rotate(${px(armAngle(OUTER) - 3)}deg)`], [at(0.45), on(0)]];
  for (let i = 1; i <= 12; i++) arm.push([at(weekAt((i / 12) * (weeks - 1))), on((i / 12) * (weeks - 1))]);
  arm.push([at(PLAYED + 0.5), `transform:rotate(${px(armAngle(INNER))}deg)`], [at(LOOP - 0.5), rest], [100, `transform:rotate(${px(armAngle(OUTER) - 3)}deg)`]);

  let skip = '';
  let jump = '';
  if (facts.peak) {
    const t = weekAt(facts.peak.week);
    skip = `.vn-hop{animation:vn-hop ${LOOP}s linear infinite}${keyframes('vn-hop', [[0, 'transform:none'], [at(t - 0.02), 'transform:none'], [at(t + 0.08), 'transform:rotate(-5deg)'], [at(t + 0.2), 'transform:rotate(1deg)'], [at(t + 0.3), 'transform:rotate(-2.4deg)'], [at(t + 0.42), 'transform:none'], [100, 'transform:none']])}
.vn-pop{animation:vn-pop ${LOOP}s linear infinite}${keyframes('vn-pop', [[0, 'opacity:0;transform:scale(.4) rotate(-14deg)'], [at(t), 'opacity:0;transform:scale(.4) rotate(-14deg)'], [at(t + 0.14), 'opacity:1;transform:scale(1.14) rotate(-5deg)'], [at(t + 0.3), 'opacity:1;transform:scale(1) rotate(-8deg)'], [at(LOOP - 0.5), 'opacity:1;transform:scale(1) rotate(-8deg)'], [at(LOOP - 0.3), 'opacity:0;transform:scale(.8) rotate(-8deg)'], [100, 'opacity:0;transform:scale(.4) rotate(-14deg)']])}`;
    const label = `PEAK: ${count(facts.peak.count)} ON ${facts.peak.label}`;
    const size = 27;
    const w = displayWidth(label, size) + 30;
    jump = `<g transform="translate(706 374)"><g class="vn-pop"><rect x="${px(-w / 2)}" y="-26" width="${px(w)}" height="50" fill="${c.hot}"/>${plateText(0, 10, label, 'd', `font-size="${size}" text-anchor="middle" fill="#FFF8EE"`)}</g></g>`;
  }

  // The month under the needle.
  const months = facts.months.filter((m) => m.days.length > 3);
  const starts = months.map((m) => weekAt(m.days[0].week));
  const readout = months.map((m, i) => {
    const from = i ? at(starts[i]) : 0;
    const to = i < months.length - 1 ? at(starts[i + 1]) : 100;
    const stops = [[0, `opacity:${i ? 0 : 1}`], [from, 'opacity:1'], [to, `opacity:${i === months.length - 1 ? 1 : 0}`]];
    return {
      css: `.vn-m${i}{opacity:${i === months.length - 1 ? 1 : 0};animation:vn-m${i} ${LOOP}s step-end infinite}${keyframes(`vn-m${i}`, stops)}`,
      svg: `<g class="vn-m${i}">${plateText(806, 292, m.label, 'd ink', 'font-size="78" text-anchor="end"')}${plateText(806, 320, count(m.total), 'm hot', 'font-size="21" text-anchor="end"')}</g>`,
    };
  });

  const title = count(facts.total);
  const titleSize = Math.min(172, (300 / displayWidth(title, 100)) * 100);
  const maxMonth = Math.max(1, ...months.map((m) => m.total));
  const bar = 316 / Math.max(1, months.length);
  const bars = months.map((m, i) => `<rect x="${px(46 + i * bar)}" y="${px(394 - 8 - (m.total / maxMonth) * 108)}" width="${px(bar - 5)}" height="${px(8 + (m.total / maxMonth) * 108)}" fill="${i % 2 ? '#FFF8EE' : '#191613'}"/>`).join('');

  const css = `
.vn-disc{animation:vn-spin 1.8s linear infinite}@keyframes vn-spin{to{transform:rotate(360deg)}}
.vn-arm{transform-origin:${PIVOT.x}px ${PIVOT.y}px;transform:rotate(${px(armAngle(radius(facts.peak ? facts.peak.week : weeks - 1)))}deg);animation:vn-arm ${LOOP}s linear infinite}${keyframes('vn-arm', arm)}
.vn-hop{transform-origin:${PIVOT.x}px ${PIVOT.y}px}.vn-pop{transform:rotate(-8deg)}
${skip}${readout.map((r) => r.css).join('')}`;

  const body = `
    <g transform="translate(${C.x} ${C.y})">
      <circle r="${OUTER + 9}" fill="${disc}"/>
      <g class="vn-disc">${svg}<circle r="${INNER - 10}" fill="${c.hot}"/><path d="M0 ${-(INNER - 10)}A${INNER - 10} ${INNER - 10} 0 0 1 0 ${INNER - 10}z" fill="#FFF8EE"/><text x="30" y="5" class="m" font-size="13" text-anchor="middle" fill="#191613">SIDE A</text><path d="M-46 -8h26M-46 0h32M-46 8h20" stroke="#FFF8EE" stroke-width="3"/><circle r="7" fill="${c.bg}"/></g>
      <path d="M0 0L${px(Math.cos(-0.42) * (OUTER + 9))} ${px(Math.sin(-0.42) * (OUTER + 9))}A${OUTER + 9} ${OUTER + 9} 0 0 1 ${px(Math.cos(-0.2) * (OUTER + 9))} ${px(Math.sin(-0.2) * (OUTER + 9))}z" fill="#FFF8EE" fill-opacity=".1"/>
    </g>
    <rect x="30" y="30" width="370" height="370" fill="${c.hot}"/><rect x="392" y="30" width="8" height="370" fill="#000000" fill-opacity=".22"/>
    ${plateText(46, 60, fitMonoText(facts.fullName, 18, 330), 'm', 'font-size="18" fill="#FFF8EE"')}
    ${plateText(43, px(84 + titleSize * 0.72), title, 'd', `font-size="${px(titleSize)}" fill="#FFF8EE"`)}
    ${plateText(46, px(126 + titleSize * 0.72), `contributions, ${months.length} tracks`, 'm', 'font-size="18" fill="#191613"')}
    ${bars}
    ${readout.map((r) => r.svg).join('')}
    <g class="vn-arm"><g class="vn-hop"><g transform="translate(${PIVOT.x} ${PIVOT.y})"><path d="M-34 0H${ARM - 22}" stroke="${c.text}" stroke-width="7"/><rect x="-58" y="-13" width="36" height="26" rx="4" fill="${c.text}"/><path d="M${ARM - 40} -9h34l8 9-8 9h-34z" fill="${c.hot}" stroke="${c.text}" stroke-width="3"/></g></g></g>
    <circle cx="${PIVOT.x}" cy="${PIVOT.y}" r="27" fill="${c.text}"/><circle cx="${PIVOT.x}" cy="${PIVOT.y}" r="10" fill="${c.bg}"/>
    ${facts.peak ? jump : plateText(640, 380, 'Silence so far.', 'm mut', 'font-size="18"')}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${facts.fullName}: ${title} contributions pressed into a record` });
}
