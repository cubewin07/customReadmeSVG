import { displaySize, displayWidth, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { count, inks, ownTheme, px } from '../variants.js';
import { signatureFacts } from './signature/facts.js';
import { keyframes } from './signature/motion.js';

const OWN = { bg: '#BCD7EE', text: '#16294D', secondaryText: '#3E5A86', accent: '#D42B3A', cardBg: '#BCD7EE', barBg: '#A5C6E2' };
const W = 840;
const H = 492;
const LOOP = 18;
const KNIT = 6; // seconds to knit the whole year
const KEEP = 11; // seconds a column stays before it unravels
const COL = 13.6;
const ROW = 27;
const X0 = 58;
const Y0 = 194;
const WOOL = '#FBF5E6';

/** A scarf with a stitch for every day, in deeper wool the busier the day was. */
export function renderScarf(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const weeks = facts.weeks.slice(-53);
  const n = weeks.length;
  const days = weeks.flatMap((w) => w.days);
  const wool = [WOOL, ...[0.35, 0.62, 0.85].map((t) => mixColor(WOOL, c.hot, t)), mixColor(c.hot, '#000000', 0.12)];
  const shade = (v) => (v ? wool[Math.min(4, 1 + Math.floor(Math.sqrt(v / facts.maxCount) * 4))] : wool[0]);
  const end = X0 + (n ? n * COL : 380); // with nothing to knit, the needles wait mid-card

  // Every column shares one animation and starts a little later, so the scarf grows and unravels in the same order.
  const columns = weeks.map((week, i) => {
    const x = px(X0 + i * COL);
    const byShade = new Map();
    for (const d of week.days) {
      const y = Y0 + d.weekday * ROW;
      const v = `M${x} ${y}l${COL / 2} 12v13l${-COL / 2} -12zm${COL} 0l${-COL / 2} 12v13l${COL / 2} -12z`;
      byShade.set(shade(d.count), (byShade.get(shade(d.count)) || '') + v);
    }
    return `<g class="sf-c" style="animation-delay:${px((i / Math.max(1, n)) * KNIT - LOOP)}s"><path d="M${x} ${Y0 + 7}h${COL + 0.6}v${7 * ROW - 2}h${-COL - 0.6}z" fill="${mixColor(WOOL, '#8A6B4A', 0.38)}"/>${[...byShade].map(([color, d]) => `<path d="${d}" fill="${color}"/>`).join('')}</g>`;
  }).join('');

  const at = (s) => (s / LOOP) * 100;
  let tag = '';
  if (facts.peak && weeks.some((w) => w.index === facts.peak.week)) {
    const x = X0 + (facts.peak.week - weeks[0].index) * COL + COL / 2;
    const text = `${count(facts.peak.count)} ON ${facts.peak.label}`;
    const w = displayWidth(text, 24) + 24;
    const left = Math.min(W - 120 - w, Math.max(X0, x - w / 2));
    const from = ((facts.peak.week - weeks[0].index) / n) * KNIT + 0.3;
    tag = `<g class="sf-tag"><path d="M${px(x)} ${Y0 + 7 * ROW - 2}V${Y0 + 7 * ROW + 24}" stroke="${c.text}" stroke-width="3"/><rect x="${px(left)}" y="${Y0 + 7 * ROW + 20}" width="${px(w)}" height="36" rx="4" fill="${c.text}"/>${plateText(px(left + w / 2), Y0 + 7 * ROW + 47, text, 'd', `font-size="24" text-anchor="middle" fill="${c.bg}"`)}</g>`;
    tag = { svg: tag, from };
  }
  const travel = px(n * COL);
  const css = `
.sf-c{animation:sf-c ${LOOP}s step-end infinite}@keyframes sf-c{0%{opacity:1}${px(at(KEEP))}%,100%{opacity:0}}
.sf-go{animation:sf-go ${LOOP}s linear infinite}${keyframes('sf-go', [[0, `transform:translateX(${-travel}px)`], [at(KNIT), 'transform:none'], [at(LOOP - 0.8), 'transform:none'], [100, `transform:translateX(${-travel}px)`]])}
.sf-a{transform-box:fill-box;transform-origin:0 50%;animation:sf-a .3s ease-in-out infinite alternate}@keyframes sf-a{from{transform:rotate(-5deg)}to{transform:rotate(4deg)}}
.sf-b{transform-box:fill-box;transform-origin:0 50%;animation:sf-b .3s ease-in-out infinite alternate}@keyframes sf-b{from{transform:rotate(5deg)}to{transform:rotate(-4deg)}}
.sf-ball{transform-box:fill-box;transform-origin:center;animation:sf-ball 3s linear infinite}@keyframes sf-ball{to{transform:rotate(-360deg)}}
.sf-snow{animation:sf-snow 9s linear infinite}@keyframes sf-snow{from{transform:translate(0,-30px)}to{transform:translate(-40px,${H + 20}px)}}
${tag ? `.sf-tag{animation:sf-tag ${LOOP}s step-end infinite}${keyframes('sf-tag', [[0, 'opacity:0'], [at(tag.from), 'opacity:1'], [at(tag.from + KEEP - 0.6), 'opacity:0'], [100, 'opacity:0']])}` : ''}`;

  const snow = Array.from({ length: 34 }, (_, i) => `<circle class="sf-snow" cx="${Math.round(((i * 0.7549) % 1) * (W + 40))}" cy="${-10}" r="${2 + (i % 3) * 1.4}" fill="#FFFFFF" style="animation-duration:${8 + (i % 5) * 1.6}s;animation-delay:${px(-i * 1.37)}s"/>`).join('');
  const fringe = Array.from({ length: 10 }, (_, i) => { const y = Y0 + 16 + i * 19; return `M${X0} ${y}q-16 ${i % 2 ? 7 : -3} -34 ${i % 2 ? -2 : 7}`; }).join('');
  const needle = (cls, y, turn) => `<g transform="translate(${px(end - 62)} ${y}) rotate(${turn})"><g class="${cls}"><path d="M0 0H112" stroke="#8A5A2B" stroke-width="8" stroke-linecap="round"/><circle cx="114" r="9" fill="${c.hot}"/></g></g>`;
  const ballY = Y0 + 7 * ROW + 62;
  const title = days.length ? `${count(days.length)} STITCHES` : 'NO WOOL YET';
  const size = displaySize(title, 560, 108);
  const base = px(24 + size * 0.75);
  const body = `
    ${snow}
    ${plateText(28, base, title, 'd ink', `font-size="${size}"`)}
    ${plateText(31, base + 30, fitMonoText(facts.total ? 'One for each day. The deeper the red, the busier the day.' : `${facts.fullName} has the needles ready.`, 17, W - 62), 'm ink', 'font-size="17"')}
    ${n ? `<path d="${fringe}" stroke="${wool[2]}" stroke-width="6" stroke-linecap="round"/>${columns}${tag ? tag.svg : ''}` : ''}
    <g class="sf-go"><path d="M${px(end + 4)} ${Y0 + 7 * ROW - 10}q18 40 -10 ${ballY - Y0 - 7 * ROW}" stroke="${c.hot}" stroke-width="4"/>
      ${needle('sf-a', Y0 + 40, 38)}${needle('sf-b', Y0 + 150, -34)}
      <g transform="translate(${px(end - 20)} ${ballY})"><circle r="38" fill="${c.hot}"/><g class="sf-ball"><circle r="38" fill="${c.hot}"/><path d="M-32 -18Q0 -2 30 -22M-37 -2Q0 16 36 -6M-32 18Q0 32 33 14M-14 -35Q-26 0 -12 35M6 -37Q-6 0 8 36" stroke="${mixColor(c.hot, '#000000', 0.28)}" stroke-width="3.5"/></g></g></g>
    ${facts.total ? plateText(31, base + 53, fitMonoText(`${count(facts.total)} contributions on ${count(facts.activeDays)} days, by ${facts.fullName}`, 17, W - 62), 'm mut', 'font-size="17"') : ''}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${facts.fullName}'s year as a knitted scarf: ${count(facts.total)} contributions on ${count(facts.activeDays)} days` });
}
