import { displaySize, fitDisplay, inkOn, mixColor, plate, plateText } from '../../svg/plate.js';
import { signatureFacts } from '../plates/signature/facts.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#FFB400', text: '#1C1250', secondaryText: '#6B4A00', accent: '#FF2E63', cardBg: '#FFB400', barBg: '#F0A300' };
const W = 840;
const H = 580;
const LOOP = 9.5;
const FELT = '#1C1250';
const BALL = 9;
const GRAVITY = 620;

/** A game of pinball: every bumper is worth what you really did, and the score adds them up. */
export function renderPinball(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const at = (s) => (s / LOOP) * 100;
  const value = (v) => Math.max(0, Number(v) || 0);
  const raw = [
    { label: 'COMMITS', n: value(facts.commits), x: 150, y: 196, color: '#FF2E63' },
    { label: 'PULLS', n: value(facts.pullRequests), x: 298, y: 152, color: '#21D4C2' },
    { label: 'ISSUES', n: value(data?.issues), x: 306, y: 300, color: '#FFD23F' },
    { label: 'REVIEWS', n: value(data?.reviews), x: 120, y: 344, color: '#9B5CFF' },
  ];
  const most = Math.max(1, ...raw.map((b) => b.n));
  const bumpers = raw.map((b) => ({ ...b, r: Math.round(33 + Math.sqrt(b.n / most) * 25) }));

  // Contact points sit on each bumper's rim, on the side between where the ball came from and goes next.
  const flip = { x: 178, y: 478 };
  const order = [bumpers[0], bumpers[1], bumpers[2], flip, bumpers[3]];
  const stops = [{ x: 200, y: 66 }, ...order, { x: 222, y: 500 }];
  const contact = stops.map((s, i) => {
    if (!s.r) return s;
    const unit = (p) => { const d = Math.hypot(p.x - s.x, p.y - s.y) || 1; return [(p.x - s.x) / d, (p.y - s.y) / d]; };
    const [a, b] = [unit(stops[i - 1]), unit(stops[i + 1])];
    const d = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1;
    return { x: s.x + ((a[0] + b[0]) / d) * (s.r + BALL), y: s.y + ((a[1] + b[1]) / d) * (s.r + BALL) };
  });
  const pos = (x, y) => `transform:translate(${px(x)}px,${px(y)}px)`;
  const LANE = 386;
  const frames = [[0, pos(LANE, 500)], [at(0.9), pos(LANE, 512)], [at(1.35), pos(LANE, 110)], [at(1.45), pos(376, 82)], [at(1.55), pos(350, 68)], [at(1.95), pos(200, 66)]];
  let t = 1.95;
  const hits = [];
  for (let i = 1; i < contact.length; i++) {
    const [p, q] = [contact[i - 1], contact[i]];
    const T = 0.42 + Math.hypot(q.x - p.x, q.y - p.y) / 520;
    const vy = (q.y - p.y - 0.5 * GRAVITY * T * T) / T;
    for (let k = 1; k <= 8; k++) { const s = (T * k) / 8; frames.push([at(t + s), pos(p.x + ((q.x - p.x) * k) / 8, p.y + vy * s + 0.5 * GRAVITY * s * s)]); }
    t += T;
    hits.push(t);
  }
  const out = t + 0.3;
  frames.push([at(out), pos(222, 590)], [100, pos(222, 590)]);
  const [hitCommits, hitPulls, hitIssues, hitFlip, hitReviews] = hits;
  const when = [hitCommits, hitPulls, hitIssues, hitReviews];

  let css = `
.pb-ball{${pos(contact[3].x, contact[3].y)};animation:pb-ball ${LOOP}s linear infinite}${keyframes('pb-ball', frames)}
.pb-plunge{animation:pb-plunge ${LOOP}s linear infinite}${keyframes('pb-plunge', [[0, 'transform:none'], [at(0.9), 'transform:translateY(14px)'], [at(0.96), 'transform:translateY(-6px)'], [at(1.2), 'transform:none'], [100, 'transform:none']])}
.pb-fl{transform-origin:128px 478px;animation:pb-fl ${LOOP}s linear infinite}${keyframes('pb-fl', [[0, 'transform:none'], [at(hitFlip - 0.05), 'transform:none'], [at(hitFlip + 0.04), 'transform:rotate(-46deg)'], [at(hitFlip + 0.22), 'transform:rotate(-46deg)'], [at(hitFlip + 0.35), 'transform:none'], [100, 'transform:none']])}
.pb-fr{transform-origin:312px 478px;animation:pb-fr ${LOOP}s linear infinite}${keyframes('pb-fr', [[0, 'transform:none'], [at(out - 0.35), 'transform:none'], [at(out - 0.25), 'transform:rotate(46deg)'], [at(out - 0.1), 'transform:none'], [100, 'transform:none']])}
.pb-bulb{animation:pb-bulb .8s step-end infinite}@keyframes pb-bulb{0%{opacity:1}50%{opacity:.3}}
.pb-star{animation:pb-star 18s linear infinite}@keyframes pb-star{to{transform:rotate(360deg)}}`;
  const knobs = bumpers.map((b, i) => {
    const h = when[i];
    css += `.pb-k${i}{animation:pb-k${i} ${LOOP}s linear infinite}${keyframes(`pb-k${i}`, [[0, 'transform:none'], [at(h), 'transform:none'], [at(h + 0.07), 'transform:scale(1.2)'], [at(h + 0.2), 'transform:scale(.95)'], [at(h + 0.32), 'transform:none'], [100, 'transform:none']])}
.pb-r${i}{opacity:0;animation:pb-r${i} ${LOOP}s linear infinite}${keyframes(`pb-r${i}`, [[0, 'opacity:0;transform:none'], [at(h - 0.01), 'opacity:0;transform:none'], [at(h), 'opacity:1;transform:none'], [at(h + 0.6), 'opacity:0;transform:scale(1.75)'], [100, 'opacity:0;transform:none']])}
.pb-a${i}{opacity:0;animation:pb-a${i} ${LOOP}s linear infinite}${keyframes(`pb-a${i}`, [[0, 'opacity:0;transform:none'], [at(h), 'opacity:0;transform:none'], [at(h + 0.05), 'opacity:1;transform:translateY(-6px)'], [at(h + 0.8), 'opacity:1;transform:translateY(-26px)'], [at(h + 1), 'opacity:0;transform:translateY(-30px)'], [100, 'opacity:0;transform:none']])}`;
    const text = count(b.n);
    const size = Math.min(34, displaySize(text, b.r * 1.35, 34));
    return `<g transform="translate(${b.x} ${b.y})"><circle class="pb-r${i}" r="${b.r + 4}" stroke="${b.color}" stroke-width="6"/><g class="pb-k${i}"><circle r="${b.r}" fill="${mixColor(b.color, '#000000', 0.35)}"/><circle r="${b.r - 2}" cy="-3" fill="${b.color}" stroke="#FFFFFF" stroke-width="4"/>${plateText(0, px(size * 0.36 - 3), text, 'd', `font-size="${size}" text-anchor="middle" fill="${inkOn(b.color)}"`)}</g>${plateText(0, b.r + 20, b.label, 'd', 'font-size="18" text-anchor="middle" fill="#FFFFFF"')}</g>`;
  }).join('');
  const pops = bumpers.map((b, i) => `<g class="pb-a${i}">${plateText(b.x + [0, 0, -1, 1][i] * (b.r + 36), i > 1 ? b.y + 14 : b.y - b.r - 6, `+${count(b.n)}`, 'd', `font-size="32" text-anchor="middle" fill="#FFFFFF" stroke="${FELT}" stroke-width="7" stroke-linejoin="round" paint-order="stroke"`)}</g>`).join('');

  // The display holds each running total until the next bumper is hit.
  let sum = 0;
  const scores = [0, ...bumpers.map((b) => (sum += b.n))];
  const edges = [0, ...when, LOOP];
  const digits = displaySize(count(sum), 296, 84);
  const board = scores.map((s, i) => {
    const last = i === scores.length - 1;
    css += `.pb-s${i}{opacity:${last ? 1 : 0};animation:pb-s${i} ${LOOP}s step-end infinite}${keyframes(`pb-s${i}`, [[0, `opacity:${i ? 0 : 1}`], ...(i ? [[at(edges[i]), 'opacity:1']] : []), ...(last ? [[at(LOOP - 0.3), 'opacity:0']] : [[at(edges[i + 1]), 'opacity:0']]), [100, 'opacity:0']])}`;
    return `<g class="pb-s${i}">${plateText(792, 330, count(s), 'd', `font-size="${digits}" text-anchor="end" fill="#FF8A1F"`)}</g>`;
  }).join('');

  const name = facts.fullName.toUpperCase();
  const words = name.split(/\s+/);
  const lines = words.length > 1 ? [words[0], words.slice(1).join(' ')] : [name];
  const nameSize = Math.max(38, Math.min(...lines.map((l) => displaySize(l, 340, 104))));
  const bulbs = Array.from({ length: 13 }, (_, i) => `<circle class="pb-bulb" style="animation-delay:${i % 2 ? -0.4 : 0}s" cx="${462 + i * 28}" cy="236" r="6" fill="#FFFFFF" stroke="${FELT}" stroke-width="3"/>`).join('');
  const star = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; const r = i % 2 ? 30 : 74; return `${i ? 'L' : 'M'}${px(Math.sin(a) * r)} ${px(-Math.cos(a) * r)}`; }).join('');
  const lamps = [[206, 262], [226, 300], [214, 340], [222, 382], [206, 420]].map(([x, y], i) => `<path class="pb-bulb" style="animation-delay:${px(-i * 0.16)}s" d="M${x} ${y - 9}l9 14h-18z" fill="${c.hot}"/>`).join('');
  const row = (y, label, text) => `${plateText(456, y, label, 'd ink', 'font-size="26"')}${plateText(804, y, text, 'd ink', 'font-size="26" text-anchor="end"')}`;
  const body = `
    <path d="M22 ${H}V120Q22 22 120 22H320Q418 22 418 120V${H}z" fill="${mixColor(c.hot, '#000000', 0.12)}"/><path d="M36 ${H}V122Q36 36 122 36H318Q404 36 404 122V${H}z" fill="${FELT}"/>
    <g transform="translate(220 300)" opacity=".5"><g class="pb-star"><path d="${star}z" fill="${mixColor(FELT, '#9B5CFF', 0.4)}" transform="scale(2.1)"/></g></g>${lamps}
    <path d="M368 ${H}V140" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/><path d="M36 400L128 462M368 400L312 462" stroke="#21D4C2" stroke-width="9" stroke-linecap="round"/>
    ${knobs}
    <g class="pb-plunge"><path d="M386 524v40" stroke="#FFFFFF" stroke-width="7"/><rect x="375" y="518" width="22" height="9" rx="3" fill="${c.hot}"/></g>
    <g class="pb-fl"><path d="M128 478L200 500" stroke="#FFFFFF" stroke-width="20" stroke-linecap="round"/><circle cx="128" cy="478" r="5" fill="${c.hot}"/></g><g class="pb-fr"><path d="M312 478L242 500" stroke="#FFFFFF" stroke-width="20" stroke-linecap="round"/><circle cx="312" cy="478" r="5" fill="${c.hot}"/></g>
    <g class="pb-ball"><circle r="${BALL}" fill="#E8ECF5" stroke="#8D93A8" stroke-width="2"/><circle cx="-3" cy="-3" r="3" fill="#FFFFFF"/></g>${pops}
    ${lines.map((l, i) => plateText(452, px(30 + nameSize * 0.76 + i * nameSize * 0.92), fitDisplay(l, nameSize, 352), 'd ink', `font-size="${nameSize}"`)).join('')}
    ${bulbs}<rect x="452" y="256" width="356" height="98" rx="10" fill="#120A33" stroke="${FELT}" stroke-width="5"/>${board}
    ${plateText(456, 386, sum ? 'Each bumper pays what it says.' : 'Insert a commit to play.', 'm ink', 'font-size="17"')}
    <path d="M456 408H804" stroke="${c.text}" stroke-width="4"/>
    ${row(446, 'CONTRIBUTIONS', count(facts.total))}${row(484, 'LONGEST RUN', `${count(facts.maxStreak)} DAY${facts.maxStreak === 1 ? '' : 'S'}`)}${row(522, 'BUSIEST DAY', facts.peak ? `${count(facts.peak.count)} ON ${facts.peak.label}` : 'NONE YET')}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${facts.fullName} plays pinball: ${bumpers.map((b) => `${count(b.n)} ${b.label.toLowerCase()}`).join(', ')}, score ${count(sum)}` });
}
