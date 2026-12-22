import { displayWidth, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { signatureFacts } from '../plates/signature/facts.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#BFE3E0', text: '#10302A', secondaryText: '#3D635B', accent: '#FF5D47', cardBg: '#BFE3E0', barBg: '#A5D2CE' };
const W = 840;
const H = 520;
const LOOP = 14;
const PER_HILL = 18;
const HILLS = [
  { y: 262, amp: 10, phase: 0.4, scale: 0.86, fill: '#8FD0A0' },
  { y: 356, amp: 12, phase: 2.6, scale: 1.02, fill: '#56AF7B' },
  { y: 468, amp: 9, phase: 4.4, scale: 1.24, fill: '#2B7F59' },
];
// One flower colour per month, so a colour change along a hill is a new month.
const PETALS = ['#FF5D47', '#FFF8EE', '#8E5CE6', '#FFB000', '#FF7FB2', '#3F6FE8'];
const STEM = '#14523A';
const SEED = '#6B4330';

/** Height of a hill at `x`. */
const slope = (hill, x) => hill.y + Math.sin(x / 150 + hill.phase) * hill.amp;

/** A flower head at the origin. */
function bloom(r, petals, color, core) {
  const parts = Array.from({ length: petals }, (_, i) => `<ellipse cy="${px(-r * 0.62)}" rx="${px(r * 0.36)}" ry="${px(r * 0.6)}" transform="rotate(${px((i / petals) * 360)})"/>`).join('');
  return `<g fill="${color}">${parts}</g><circle r="${px(r * 0.4)}" fill="${core}"/>`;
}

/** A year in the garden: one plant for each week, as tall as that week was busy. */
export function renderGarden(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const at = (s) => (s / LOOP) * 100;
  const weeks = facts.weeks.slice(-PER_HILL * HILLS.length);
  const most = Math.max(1, ...weeks.map((w) => w.total));
  const champion = weeks.reduce((best, w) => (w.total > (best?.total || 0) ? w : best), null);
  const step = (W - 40) / PER_HILL;
  const monthOf = (week) => facts.months.findIndex((m) => (week.days[0]?.date || '').startsWith(m.key));
  let css = '';
  const best = weeks.indexOf(champion);
  // The sunflower is tall enough to cover a month label on the hill behind it.
  const covered = (row, i) => best >= 0 && row === Math.floor(best / PER_HILL) - 1 && Math.abs(i - (best % PER_HILL)) < 2;

  const hills = HILLS.map((hill, row) => {
    const planted = weeks.slice(row * PER_HILL, (row + 1) * PER_HILL);
    let ground = `M0 ${H}`;
    for (let x = 0; x <= W; x += 40) ground += `L${x} ${px(slope(hill, x))}`;
    let lastMonth = -1;
    let labels = '';
    const plants = planted.map((week, i) => {
      const n = row * PER_HILL + i;
      const x = px(20 + step * (i + 0.5));
      const y = px(slope(hill, x));
      const month = monthOf(week);
      if (month !== lastMonth && month >= 0) {
        if (!covered(row, i)) labels += plateText(x, px(y + 21), facts.months[month].label, 'm', `font-size="13" text-anchor="middle" fill="${row === 2 ? '#E9FFF1' : STEM}"`);
        lastMonth = month;
      }
      if (!week.total) return `<ellipse cx="${x}" cy="${y}" rx="${px(6 * hill.scale)}" ry="${px(3.5 * hill.scale)}" fill="${SEED}"/>`;
      const grown = Math.sqrt(week.total / most);
      const isBest = week === champion;
      const h = px((isBest ? 92 : 16 + grown * 62) * hill.scale);
      const r = px((isBest ? 27 : 9 + grown * 11) * hill.scale);
      const t = 0.3 + n * 0.09;
      css += `.gd-p${n}{animation:gd-p${n} ${LOOP}s linear infinite}${keyframes(`gd-p${n}`, [[0, 'transform:scale(0)'], [at(t), 'transform:scale(0)'], [at(t + 0.4), 'transform:scale(1.1)'], [at(t + 0.6), 'transform:scale(1)'], [at(LOOP - 0.8), 'transform:scale(1)'], [at(LOOP - 0.2), 'transform:scale(0)'], [100, 'transform:scale(0)']])}`;
      const side = n % 2 ? 1 : -1;
      const l = px((6 + grown * 12) * hill.scale);
      const leaf = `<path d="M0 ${px(-h * 0.3)}q${side * l} 0 ${side * l * 1.2} ${-l}q${-side * l} 0 ${-side * l * 1.2} ${l}M0 ${px(-h * 0.14)}q${-side * l} 0 ${-side * l * 1.2} ${-l}q${side * l} 0 ${side * l * 1.2} ${l}" fill="${STEM}"/>`;
      return `<g transform="translate(${x} ${px(y + 2)})"><g class="gd-p${n}"><g class="gd-sway" style="animation-delay:${px(-(n % 9) * 0.4)}s"><path d="M0 0Q${side * 5} ${px(-h / 2)} 0 ${-h}" stroke="${STEM}" stroke-width="${isBest ? 7 : px(3.2 * hill.scale)}" stroke-linecap="round"/>${leaf}<g transform="translate(0 ${-h})">${isBest ? bloom(r, 16, '#FFC400', SEED) : bloom(r, 6, PETALS[Math.max(0, month) % PETALS.length], '#FFD95A')}</g></g></g></g>`;
    });
    // The sunflower stands in front of its neighbours.
    const front = planted.indexOf(champion);
    if (front >= 0) plants.push(plants.splice(front, 1)[0]);
    return `<path d="${ground}L${W} ${H}z" fill="${mixColor(hill.fill, c.bg, c.bg === OWN.bg ? 0 : 0.12)}"/>${labels}${plants.join('')}`;
  }).join('');

  css += `
.gd-sway{animation:gd-sway 3.6s ease-in-out infinite alternate}@keyframes gd-sway{from{transform:rotate(-2.6deg)}to{transform:rotate(2.6deg)}}
.gd-fly{transform:translate(560px,190px);animation:gd-fly ${LOOP}s ease-in-out infinite}${keyframes('gd-fly', [[0, 'transform:translate(-40px,250px)'], [22, 'transform:translate(210px,196px)'], [42, 'transform:translate(400px,168px)'], [62, 'transform:translate(560px,190px)'], [82, 'transform:translate(720px,176px)'], [100, 'transform:translate(890px,120px)']])}
.gd-wing{animation:gd-wing .36s ease-in-out infinite alternate}@keyframes gd-wing{from{transform:scaleX(1)}to{transform:scaleX(.3)}}
.gd-sun{animation:gd-sun 40s linear infinite}@keyframes gd-sun{to{transform:rotate(360deg)}}
.gd-cloud{animation:gd-cloud 18s ease-in-out infinite alternate}@keyframes gd-cloud{to{transform:translateX(46px)}}`;

  const total = count(facts.total);
  const size = Math.floor(Math.min(112, (350 / displayWidth(total, 100)) * 100));
  const base = px(24 + size * 0.74);
  const sunRays = Array.from({ length: 12 }, (_, i) => `<path d="M-6 -56L0 -80L6 -56z" transform="rotate(${i * 30})"/>`).join('');
  const note = champion ? `Best week, the sunflower: ${count(champion.total)}` : 'Seeds are in. Nothing is up yet.';
  const body = `
    <g transform="translate(742 96)" fill="#FFC400"><g class="gd-sun">${sunRays}</g><circle r="49"/></g>
    <g class="gd-cloud" fill="${mixColor(c.bg, '#FFFFFF', 0.6)}"><path d="M462 92h118a25 25 0 0 0 -20 -39a40 40 0 0 0 -70 -4a24 24 0 0 0 -28 43z"/><path d="M584 174h84a18 18 0 0 0 -15 -27a28 28 0 0 0 -49 0a16 16 0 0 0 -20 27z"/></g>
    ${plateText(26, base, total, 'd ink', `font-size="${size}"`)}
    ${plateText(30, px(base + 40), 'contributions, one plant a week', 'm ink', 'font-size="17"')}
    ${plateText(30, px(base + 63), fitMonoText(note, 15, 420), 'm mut', 'font-size="15"')}
    ${hills}
    <g class="gd-fly"><g class="gd-wing"><path d="M0 0C-26 -28 -32 6 0 3C-22 10 -14 28 0 7C14 28 22 10 0 3C32 6 26 -28 0 0z" fill="${c.hot}" stroke="${c.text}" stroke-width="2.5"/></g></g>
    ${plateText(W - 24, H - 12, fitMonoText(facts.fullName, 14, 300), 'm', 'font-size="14" text-anchor="end" fill="#E9FFF1"')}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${facts.fullName}: ${total} contributions as a garden, one plant a week` });
}
