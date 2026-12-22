import { displaySize, fitMonoText, plate, plateText } from '../../svg/plate.js';
import { count, inks, ownTheme, px } from '../variants.js';
import { shortDate, signatureFacts } from './signature/facts.js';
import { keyframes } from './signature/motion.js';

const OWN = { bg: '#FFC94D', text: '#2A1636', secondaryText: '#7A4B12', accent: '#E23D5B', cardBg: '#FFC94D', barBg: '#F0B02E' };
const W = 840;
const H = 470;
const INK = '#2A1636';
const DAY = 8; // pixels per day of ground
const RUN = 13; // seconds for the year
const LEAD = 1.2;
const HOLD = 1.6;
const DOG = 230; // where the dog's middle is
const FLOOR = 382;
const REST_DAYS = 3;
const AIR = 0.5; // take off this long before the sofa, so the nose clears it too
const SOFAS = ['#3D7BFF', '#2FA36B', '#8A4FD8', '#E8702A'];

/** Stretches of days without a contribution, oldest first. */
function rests(days) {
  const out = [];
  let from = -1;
  days.forEach((d, i) => {
    if (!d.count && from < 0) from = i;
    if (from >= 0 && (d.count || i === days.length - 1)) { out.push({ from, days: (d.count ? i : i + 1) - from }); from = -1; }
  });
  return out;
}

/** The year as a run. Every sofa is a rest, exactly as long as the rest was, and the dog clears them all. */
export function renderDash(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const n = Math.max(1, facts.days.length);
  const speed = (n * DAY) / RUN;
  const loop = px(LEAD + RUN + HOLD);
  const at = (s) => (s / loop) * 100;
  const when = (day) => LEAD + (day * DAY) / speed;

  // Longest rests first, as long as there is room to land between two jumps.
  const all = facts.total ? rests(facts.days) : [];
  const longest = [...all].sort((a, b) => b.days - a.days);
  const jumps = [];
  for (const rest of longest) {
    const t0 = when(rest.from) - AIR;
    const t1 = when(rest.from + rest.days) + AIR;
    if (rest.days >= REST_DAYS && t1 < LEAD + RUN + HOLD - 0.1 && jumps.length < 12 && jumps.every((j) => t1 < j.t0 || t0 > j.t1)) jumps.push({ ...rest, t0, t1 });
  }
  jumps.sort((a, b) => a.from - b.from);
  const top = jumps.length ? [...jumps].sort((a, b) => b.days - a.days)[0] : null;
  const height = (rest) => Math.min(118, 82 + rest.days * 2);

  const frames = [[0, 'transform:none']];
  jumps.forEach((j) => {
    const lift = height(j);
    for (const [f, k, tilt] of [[0, 0, 0], [0.12, 0.62, -13], [0.3, 0.96, -6], [0.5, 1, 0], [0.7, 0.96, 6], [0.88, 0.62, 13], [1, 0, 0]]) frames.push([at(j.t0 + (j.t1 - j.t0) * f), `transform:translateY(${px(-lift * k)}px) rotate(${tilt}deg)`]);
  });
  frames.push([100, 'transform:none']);
  const shift = (day) => `transform:translateX(${px(-day * DAY)}px)`;
  const still = top ? top.from + top.days / 2 : n * 0.5;
  let css = `
.dg-w{${shift(still)};animation:dg-w ${loop}s linear infinite}${keyframes('dg-w', [[0, `transform:translateX(${px(speed * LEAD)}px)`], [at(LEAD + RUN), shift(n)], [100, shift(n)]])}
.dg-j{transform:${top ? `translateY(${-height(top)}px)` : 'none'};transform-origin:${DOG}px ${FLOOR - 40}px;animation:dg-j ${loop}s linear infinite}${keyframes('dg-j', frames)}
.dg-a,.dg-b{transform-box:fill-box;transform-origin:50% 0;animation:dg-leg .34s ease-in-out infinite alternate}.dg-b{animation-delay:-.34s}@keyframes dg-leg{from{transform:rotate(42deg)}to{transform:rotate(-42deg)}}
.dg-ear{transform-origin:${DOG + 40}px ${FLOOR - 92}px;animation:dg-ear .34s ease-in-out infinite alternate}@keyframes dg-ear{from{transform:rotate(-8deg)}to{transform:rotate(26deg)}}
.dg-t{transform-origin:${DOG - 50}px ${FLOOR - 62}px;animation:dg-t .2s ease-in-out infinite alternate}@keyframes dg-t{from{transform:rotate(-16deg)}to{transform:rotate(14deg)}}`;

  // One mark per day in the ground: a bone-white tick for each active one, deeper for a busy one.
  const x = (day) => px(DOG + day * DAY);
  const ticks = [1, 0.25, 0.6].map((min, k) => facts.days.filter((d) => { const r = d.count / facts.maxCount; return d.count && (k === 1 ? r < min : k === 2 ? r >= 0.25 && r < min : r >= 0.6); }).map((d) => `M${x(d.index + 0.5)} ${FLOOR + 52}v${[-38, -12, -24][k]}`).join(''));
  const signs = facts.months.map((m) => `<g transform="translate(${x(m.days[0].index)} ${FLOOR})"><path d="M0 14V-6" stroke="${INK}" stroke-width="4"/>${plateText(8, 78, m.label, 'd ink', 'font-size="26"')}</g>`).join('');
  const sofas = jumps.map((j, i) => {
    const w = j.days * DAY;
    const color = SOFAS[i % SOFAS.length];
    const label = `${j.days} DAYS OFF`;
    const cushions = Math.max(1, Math.round(w / 60));
    const seams = Array.from({ length: cushions - 1 }, (_, k) => `M${px(((k + 1) * w) / cushions)} -52v34`).join('');
    return `<g transform="translate(${x(j.from)} ${FLOOR})"><path d="M4 -8v12M${w - 4} -8v12" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><rect y="-54" width="${w}" height="48" rx="9" fill="${color}" stroke="${INK}" stroke-width="4.5"/>${seams ? `<path d="${seams}" stroke="${INK}" stroke-width="3.5"/>` : ''}<path d="M0 -28H${w}" stroke="${INK}" stroke-width="3.5"/><rect x="-7" y="-40" width="${Math.min(18, w / 2)}" height="36" rx="8" fill="${color}" stroke="${INK}" stroke-width="4.5"/><rect x="${px(w + 7 - Math.min(18, w / 2))}" y="-40" width="${Math.min(18, w / 2)}" height="36" rx="8" fill="${color}" stroke="${INK}" stroke-width="4.5"/>${j.days >= 6 ? plateText(px(w / 2), 34, label, 'd', `font-size="${w > 90 ? 24 : 18}" text-anchor="middle" fill="${INK}"`) : ''}</g>`;
  }).join('');
  const flag = `<g transform="translate(${x(n)} ${FLOOR})"><path d="M52 6V-172" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M56 -170h96v60H56z" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5"/><path d="M56 -170h24v20H56zM104 -170h24v20h-24zM80 -150h24v20H80zM128 -150h24v20h-24zM56 -130h24v20H56zM104 -130h24v20h-24z" fill="${INK}"/></g>`;

  // The score is the running total, one step per month.
  let run = 0;
  const steps = facts.months.map((m) => { const from = when(m.days[0].index); run += m.total; return { t: from + (m.days.length * DAY) / speed, total: run }; });
  const score = [{ t: 0, total: 0 }, ...steps].map((s, i, list) => {
    const off = list[i + 1]?.t;
    const last = off === undefined;
    const id = `dg-s${i}`;
    css += `.${id}{opacity:${last ? 1 : 0};animation:${id} ${loop}s step-end infinite}${keyframes(id, [[0, `opacity:${i ? 0 : 1}`], ...(i ? [[at(Math.min(s.t, loop - 0.2)), 'opacity:1']] : []), ...(last ? [] : [[at(Math.min(off, loop - 0.2)), 'opacity:0']]), [100, `opacity:${last ? 1 : 0}`]])}`;
    const text = last ? count(facts.total) : count(s.total);
    return `<g class="${id}">${plateText(W - 28, 78, text, 'd hot', `font-size="${displaySize(text, 200, 66)}" text-anchor="end"`)}</g>`;
  }).join('');

  const coat = '#FFF4E0';
  const patch = '#C8652B';
  const F = FLOOR;
  const leg = (lx, cls, fill) => `<g class="${cls}"><path d="M${lx} ${F - 42}v32q0 8 10 8" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M${lx} ${F - 42}v32q0 8 10 8" stroke="${fill}" stroke-width="11" stroke-linecap="round"/></g>`;
  const dog = `<g class="dg-j">${leg(DOG - 34, 'dg-b', '#E3CDB0')}${leg(DOG + 24, 'dg-a', '#E3CDB0')}
      <path class="dg-t" d="M${DOG - 50} ${F - 62}q-30 -4 -34 -34" stroke="${INK}" stroke-width="19" stroke-linecap="round"/><path class="dg-t" d="M${DOG - 50} ${F - 62}q-30 -4 -34 -34" stroke="${coat}" stroke-width="10" stroke-linecap="round"/>
      <rect x="${DOG - 60}" y="${F - 80}" width="108" height="48" rx="24" fill="${coat}" stroke="${INK}" stroke-width="5"/><path d="M${DOG - 26} ${F - 78}h36q4 24 -18 25t-18 -25z" fill="${patch}"/>
      ${leg(DOG - 42, 'dg-a', coat)}${leg(DOG + 32, 'dg-b', coat)}
      <path d="M${DOG + 26} ${F - 58}q-2 -56 38 -58q22 0 26 22l26 8q8 26 -20 28l-24 2q-10 18 -32 14z" fill="${coat}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="${DOG + 114}" cy="${F - 84}" r="8" fill="${INK}"/><circle cx="${DOG + 76}" cy="${F - 92}" r="5" fill="${INK}"/><path d="M${DOG + 90} ${F - 58}q4 20 16 14q8 -6 -2 -16z" fill="${c.hot}" stroke="${INK}" stroke-width="3.5"/>
      <path d="M${DOG + 28} ${F - 50}q16 12 36 5" stroke="${c.hot}" stroke-width="9" stroke-linecap="round"/><path class="dg-ear" d="M${DOG + 48} ${F - 106}q-34 0 -36 34q14 16 32 -10z" fill="${patch}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g>`;

  const title = !facts.total ? 'OFF THE LEASH' : top ? 'GET OFF THE SOFA' : 'NEVER SAT DOWN';
  const size = displaySize(title, 560, 88);
  const big = longest[0];
  const note = !facts.total ? 'One contribution starts the run.'
    : top ? `The longest rest: ${count(big.days)} days, from ${shortDate(facts.days[big.from].date)}` : `Never ${REST_DAYS} days off in a row.`;
  const hills = Array.from({ length: 5 }, (_, i) => `q105 -${70 + (i % 3) * 26} 210 0`).join('');
  const body = `
    <circle cx="640" cy="196" r="74" fill="#FFFFFF" fill-opacity=".45"/><path d="M-60 ${F}${hills}z" fill="${c.step(0.12)}"/>
    <path d="M0 ${F}H${W}V${H}H0z" fill="${c.step(0.2)}"/><path d="M0 ${F}H${W}" stroke="${INK}" stroke-width="5"/>
    <g class="dg-w"><path d="${ticks[1]}" stroke="${c.step(0.42)}" stroke-width="4"/><path d="${ticks[2]}" stroke="${c.step(0.6)}" stroke-width="4"/><path d="${ticks[0]}" stroke="${c.hot}" stroke-width="5"/>${signs}${sofas}${facts.total ? flag : ''}</g>
    ${dog}
    ${plateText(28, px(26 + size * 0.75), title, 'd ink', `font-size="${size}"`)}${plateText(30, px(54 + size * 0.75), fitMonoText(note, 17, 570), 'm ink', 'font-size="17"')}
    ${score}${plateText(W - 28, 102, 'contributions', 'm ink', 'font-size="15" text-anchor="end"')}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${facts.fullName}'s year as a run: ${count(facts.total)} contributions${top ? `, and rests of ${jumps.map((j) => `${j.days} days`).join(', ')} to jump over` : ''}` });
}
