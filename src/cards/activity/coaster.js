import { displaySize, displayWidth, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { signatureFacts } from '../plates/signature/facts.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#FF8A5B', text: '#2A1140', secondaryText: '#6B2A4C', accent: '#FFF1CF', cardBg: '#FF8A5B', barBg: '#F2774A' };
const W = 840;
const H = 500;
const LOOP = 14;
const RIDE = 11.4;
const LOW = 398;
const HIGH = 176;
const GROUND = 440;
const CARS = ['#E5264B', '#FFC61A', '#17B7A6'];

/** A roller coaster whose track is the year: the busier the week, the higher the climb. */
export function renderCoaster(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const at = (s) => (s / LOOP) * 100;
  const weeks = facts.weeks.map((w) => w.total);
  const n = Math.max(2, weeks.length);
  // Neighbouring weeks are blended, or the ride would be all spikes.
  const smooth = Array.from({ length: n }, (_, i) => ((weeks[i - 1] ?? weeks[i] ?? 0) + (weeks[i] || 0) * 2 + (weeks[i + 1] ?? weeks[i] ?? 0)) / 4);
  const most = Math.max(1, ...smooth);
  const xOf = (i) => (i / (n - 1)) * W;
  const height = (i) => LOW - Math.sqrt(smooth[i] / most) * (LOW - HIGH);
  const track = (x) => {
    const f = Math.min(n - 1, Math.max(0, (x / W) * (n - 1)));
    const i = Math.min(n - 2, Math.floor(f));
    const t = (1 - Math.cos((f - i) * Math.PI)) / 2;
    return height(i) + (height(i + 1) - height(i)) * t;
  };
  const line = Array.from({ length: W / 5 + 1 }, (_, i) => `${i ? 'L' : 'M'}${i * 5} ${px(track(i * 5))}`).join('');

  // Slow on the climbs, quick on the drops: each step takes as long as its height and slope ask for.
  const span = [-120, W + 40];
  const steps = 90;
  const xs = Array.from({ length: steps + 1 }, (_, i) => span[0] + ((span[1] - span[0]) * i) / steps);
  const cost = xs.slice(1).map((x, i) => {
    const climb = track(xs[i]) - track(x);
    return Math.max(0.4, 1 + climb / 14 + ((LOW - track(x)) / (LOW - HIGH)) * 0.7);
  });
  const whole = cost.reduce((a, b) => a + b, 0);
  let clock = 0;
  const times = [0, ...cost.map((v) => (clock += (v / whole) * RIDE))];
  let css = '';
  const cars = CARS.map((color, k) => {
    const lag = (CARS.length - 1 - k) * 37;
    const pose = (x) => {
      const here = x + lag - 37;
      const tilt = (Math.atan2(track(here + 9) - track(here - 9), 18) * 180) / Math.PI;
      return `transform:translate(${px(here)}px,${px(track(here))}px) rotate(${px(tilt)}deg)`;
    };
    const peakX = facts.peak ? xOf(facts.peak.week) - 40 : 400;
    css += `.co-c${k}{${pose(Math.max(60, peakX))};animation:co-c${k} ${LOOP}s linear infinite}${keyframes(`co-c${k}`, [...xs.map((x, i) => [at(times[i]), pose(x)]), [100, pose(xs[steps])]])}`;
    return `<g class="co-c${k}"><g class="co-arms"><path d="M-9 -28l-5 -13M-1 -28l5 -13M7 -28l6 -12" stroke="#2A1140" stroke-width="4" stroke-linecap="round"/></g><circle cx="-6" cy="-26" r="6" fill="#FFD9B8"/><circle cx="7" cy="-26" r="6" fill="#C98A5E"/><path d="M-17 -22H${k === 2 ? 14 : 17}l${k === 2 ? 8 : 0} 13H-17z" fill="${color}" stroke="#2A1140" stroke-width="3" stroke-linejoin="round"/><circle cx="-9" cy="-6" r="4.5" fill="#2A1140"/><circle cx="9" cy="-6" r="4.5" fill="#2A1140"/></g>`;
  }).join('');

  // One post a week, with bracing where the track is high enough to need it.
  let posts = '';
  let braces = '';
  for (let i = 0; i < n; i++) {
    const x = px(xOf(i));
    const y = px(track(xOf(i)));
    posts += `M${x} ${y}V${GROUND}`;
    if (i < weeks.length - 1) for (let b = Math.max(y, track(xOf(i + 1))) + 14; b < GROUND - 18; b += 34) braces += `M${x} ${px(b)}L${px(xOf(i + 1))} ${px(Math.min(GROUND, b + 26))}`;
  }
  // A month with only a few days at the edge would print its label over the next one.
  const months = facts.months.filter((m) => m.days.length > 14).map((m) => plateText(Math.min(W - 18, Math.max(18, px(xOf(m.days[0].week) + 14))), GROUND + 24, m.label, 'm', 'font-size="13" text-anchor="middle" fill="#FFF1CF"')).join('');

  // The headline takes the side of the sky the peak leaves free.
  const right = Boolean(facts.peak) && xOf(facts.peak.week) < W / 2;
  const side = right ? W - 28 : 28;
  const anchor = right ? ' text-anchor="end"' : '';
  let flag = '';
  if (facts.peak) {
    const fx = xOf(facts.peak.week);
    const fy = track(fx);
    const text = `${count(facts.peak.count)} ON ${facts.peak.label}`;
    const w = displayWidth(text, 22) + 20;
    const left = right ? fx - w - 8 > 0 : fx + w + 8 > W;
    flag = `<path d="M${px(fx)} ${px(fy)}V${px(fy - 74)}" stroke="${c.text}" stroke-width="4"/><g transform="translate(${px(fx)} ${px(fy - 74)})"><g class="co-flag"><rect x="${px(left ? -w : 0)}" width="${px(w)}" height="30" fill="#E5264B"/>${plateText(px(left ? -w / 2 : w / 2), 23, text, 'd', 'font-size="22" text-anchor="middle" fill="#FFF1CF"')}</g></g>`;
  }
  css += `
.co-arms{animation:co-arms .32s ease-in-out infinite alternate}@keyframes co-arms{from{transform:translateY(0)}to{transform:translateY(-4px)}}
.co-flag{animation:co-flag 1.1s ease-in-out infinite alternate}@keyframes co-flag{from{transform:skewY(-3deg)}to{transform:skewY(3deg)}}
.co-wheel{animation:co-wheel 22s linear infinite}@keyframes co-wheel{to{transform:rotate(360deg)}}
.co-l{animation:co-l 1.2s steps(1) infinite}@keyframes co-l{0%,100%{opacity:1}50%{opacity:.25}}`;

  const total = count(facts.total);
  const size = displaySize(total, 330, 112);
  const base = px(22 + size * 0.75);
  const back = mixColor(c.bg, c.text, 0.16);
  const spokes = Array.from({ length: 12 }, (_, i) => `<g transform="rotate(${i * 30})"><path d="M0 0V-92" stroke="${back}" stroke-width="3"/><circle cy="-92" r="9" fill="${back}"/></g>`).join('');
  const bulbs = Array.from({ length: 28 }, (_, i) => `<circle class="co-l" style="animation-delay:${i % 2 ? -0.6 : 0}s" cx="${15 + i * 30}" cy="${GROUND + 44}" r="4.5" fill="#FFC61A"/>`).join('');
  const body = `
    <circle cx="420" cy="${GROUND}" r="236" fill="${mixColor(c.bg, '#FFE08A', 0.5)}"/>
    <g transform="translate(470 330)"><path d="M-46 110L0 0L46 110" stroke="${back}" stroke-width="7"/><g class="co-wheel"><circle r="92" stroke="${back}" stroke-width="6"/>${spokes}</g></g>
    <path d="${posts}" stroke="${c.text}" stroke-opacity=".62" stroke-width="2.5"/><path d="${braces}" stroke="${c.text}" stroke-opacity=".3" stroke-width="1.8"/>
    ${flag}${cars}
    <path d="${line}" stroke="${c.text}" stroke-width="9" stroke-linejoin="round"/><path d="${line}" stroke="#FFF1CF" stroke-width="3.5" stroke-linejoin="round"/>
    <rect y="${GROUND}" width="${W}" height="${H - GROUND}" fill="#2A1140"/>${months}${bulbs}
    ${plateText(side - 2, base, total, 'd ink', `font-size="${size}"${anchor}`)}
    ${plateText(side, px(base + 36), 'contributions, one ride', 'm ink', `font-size="17"${anchor}`)}
    ${plateText(side, px(base + 58), fitMonoText(facts.peak ? facts.fullName : `${facts.fullName}. Flat track so far.`, 15, 380), 'm mut', `font-size="15"${anchor}`)}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${facts.fullName}: ${total} contributions as a roller coaster` });
}
