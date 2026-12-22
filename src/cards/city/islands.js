import { displaySize, fitDisplay, mixColor, plate, plateText } from '../../svg/plate.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, hexOr, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#18A7A0', text: '#FFF6DC', secondaryText: '#BFF0E4', accent: '#E8372C', cardBg: '#18A7A0', barBg: '#12918B' };
const W = 840;
const H = 606;
const LOOP = 20;
const INK = '#17313B';
// The route snakes, so the ship never has to cross its own wake.
const BERTHS = [[112, 218], [312, 238], [518, 212], [726, 236], [726, 424], [520, 446], [314, 420], [112, 444]];

/** A chart of repositories as islands. The ship calls at them from oldest to newest; X marks the most commits. */
export function renderIslands({ name, repos }, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const age = (r) => Date.parse(r.createdAt || '') || 0;
  const chosen = [...repos].sort((a, b) => (b.commits || 0) - (a.commits || 0)).slice(0, BERTHS.length);
  const isles = [...chosen].sort((a, b) => age(a) - age(b));
  const most = Math.max(1, ...isles.map((r) => r.commits || 0));
  const gold = isles.findIndex((r) => r === chosen[0]);
  const at = (s) => (s / LOOP) * 100;
  const n = isles.length;

  let css = `
.is-w{animation:is-w 4s ease-in-out infinite alternate}@keyframes is-w{from{transform:translateX(-10px)}to{transform:translateX(12px)}}
.is-bob{animation:is-bob .9s ease-in-out infinite alternate}@keyframes is-bob{from{transform:rotate(-4deg)}to{transform:rotate(4deg) translateY(-3px)}}
.is-palm{transform-box:fill-box;transform-origin:50% 100%;animation:is-palm 2.6s ease-in-out infinite alternate}@keyframes is-palm{from{transform:rotate(-4deg)}to{transform:rotate(5deg)}}
.is-fire{transform-box:fill-box;transform-origin:50% 100%;animation:is-fire .35s ease-in-out infinite alternate}@keyframes is-fire{from{transform:scale(1,.8)}to{transform:scale(.85,1.15)}}
.is-x{transform-box:fill-box;transform-origin:center;animation:is-x 1.2s ease-in-out infinite alternate}@keyframes is-x{from{transform:scale(.92)}to{transform:scale(1.12)}}
.is-rose{animation:is-rose 7s ease-in-out infinite alternate}@keyframes is-rose{from{transform:rotate(-14deg)}to{transform:rotate(16deg)}}`;

  // The route runs behind the names, so they carry an outline in the colour of the sea.
  const halo = `stroke="${c.bg}" stroke-width="7" stroke-linejoin="round" paint-order="stroke"`;
  const land = isles.map((repo, i) => {
    const [x, y] = BERTHS[i];
    const r = Math.round(44 + Math.sqrt((repo.commits || 0) / most) * 38);
    const green = hexOr(repo.language?.color, '#4FB05A');
    const hill = repo.state.quiet ? mixColor(green, '#D9CFA8', 0.5) : green;
    const ry = px(r * 0.46);
    const wobble = (k) => `M${-r * k} 0C${px(-r * k)} ${px(-ry * k * 1.25)} ${px(-r * 0.3 * k)} ${px(-ry * k * 0.9)} 0 ${px(-ry * k)}S${px(r * k)} ${px(-ry * k * 1.1)} ${px(r * k)} 0S${px(r * 0.35 * k)} ${px(ry * k)} 0 ${px(ry * k)}S${px(-r * k)} ${px(ry * k * 1.1)} ${px(-r * k)} 0z`.replace(/M(-?[\d.]+)/, (_, v) => `M${px(Number(v))}`);
    const hut = `<path d="M${px(-r * 0.62)} ${px(-ry * 0.2)}Q${px(-r * 0.3)} ${px(-r * 0.86)} ${px(r * 0.02)} ${px(-ry * 0.3)}Q${px(r * 0.3)} ${px(-r * 0.62)} ${px(r * 0.6)} ${px(-ry * 0.05)}Q0 ${px(ry * 0.5)} ${px(-r * 0.62)} ${px(-ry * 0.2)}z" fill="${hill}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;
    const palm = `<g transform="translate(${px(r * 0.56)} ${px(-ry * 0.02)})"><g class="is-palm" style="animation-delay:${px(-i * 0.4)}s"><path d="M0 4Q7 -18 1 -38" stroke="#7A4A22" stroke-width="6" stroke-linecap="round"/><path d="M1 -38q-16 -12 -24 4q14 -6 24 -4q-6 -20 10 -22q-4 10 -10 22q18 -10 25 5q-14 -5 -25 -5z" fill="#1E8A4C" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/></g></g>`;
    const fire = repo.state.lit ? `<g transform="translate(${px(-r * 0.7)} ${px(ry * 0.3)})"><path class="is-fire" d="M-8 2Q-12 -10 0 -24Q12 -10 8 2z" fill="#FF7A1A" stroke="${INK}" stroke-width="2.5"/><path d="M-11 4h22" stroke="#5A3517" stroke-width="6" stroke-linecap="round"/></g>` : '';
    const mark = i === gold ? `<g transform="translate(0 ${px(ry * 0.42)})"><path class="is-x" d="M-13 -10L13 10M13 -10L-13 10" stroke="${c.hot}" stroke-width="9" stroke-linecap="round"/></g>` : '';
    const nameSize = Math.max(17, displaySize(repo.name, 190, 23));
    const label = fitDisplay(repo.name, nameSize, 190);
    return `<g transform="translate(${x} ${y})"><g class="is-w" style="animation-delay:${px(-i * 0.7)}s"><path d="${wobble(1.22)}" stroke="#FFFFFF" stroke-opacity=".5" stroke-width="4"/></g><path d="${wobble(1)}" fill="#F4DDA0" stroke="${INK}" stroke-width="4"/>${hut}${palm}${fire}${mark}${plateText(0, 74, label, 'd ink', `font-size="${nameSize}" text-anchor="middle" ${halo}`)}${plateText(0, 96, `${count(repo.commits)} commit${repo.commits === 1 ? '' : 's'}`, 'm ink', `font-size="15" text-anchor="middle" ${halo}`)}</g>`;
  }).join('');

  // The ship ties up on the near shore of each island, waits a moment, and sails on.
  const dock = isles.map((_, i) => [BERTHS[i][0] - 46, BERTHS[i][1] + 28]);
  const route = dock.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
  let ship = '';
  if (n) {
    const leg = (LOOP - 1.4) / n;
    const pos = ([x, y]) => `transform:translate(${x}px,${y}px)`;
    const frames = dock.flatMap((d, i) => [[at(0.6 + i * leg), `${pos(d)};opacity:1`], [at(0.6 + i * leg + leg * 0.3), `${pos(d)};opacity:1`]]);
    css += `.is-ship{${pos(dock[gold])};animation:is-ship ${LOOP}s ease-in-out infinite}${keyframes('is-ship', [[0, `${pos(dock[0])};opacity:0`], ...frames, [at(LOOP - 0.8), `${pos(dock[n - 1])};opacity:1`], [at(LOOP - 0.3), `${pos(dock[n - 1])};opacity:0`], [100, `${pos(dock[0])};opacity:0`]])}`;
    // Sails point the way it is going: right along the top row, left along the bottom one.
    if (n > 4) css += `.is-turn{animation:is-turn ${LOOP}s step-end infinite}${keyframes('is-turn', [[0, 'transform:none'], [at(0.6 + 4 * leg + leg * 0.28), 'transform:scaleX(-1)'], [100, 'transform:none']])}`;
    ship = `<g class="is-ship"><g class="is-turn"><g class="is-bob"><path d="M-30 -2H30L20 16H-20z" fill="#8A4B22" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M0 -4V-46" stroke="${INK}" stroke-width="5"/><path d="M4 -42Q30 -30 26 -10H4z" fill="#FFFFFF" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M-3 -38Q-20 -26 -20 -10H-3z" fill="#FFFFFF" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M0 -46h17l-5 6l5 6H0z" fill="${c.hot}"/></g></g></g>`;
  }

  const waves = Array.from({ length: 26 }, (_, i) => `M${(i * 233) % 800} ${142 + ((i * 97) % 420)}q9 -9 18 0t18 0`).join('');
  const title = n ? `THE ISLES OF ${String(name).split(/\s+/)[0].toUpperCase()}` : 'UNCHARTED WATERS';
  const size = displaySize(title, 640, 88);
  const best = isles[gold];
  const note = best ? 'Sail from oldest to newest. X marks the most commits.' : 'Create a public repository to put an island here.';
  const lit = isles.some((r) => r.state.lit);
  const body = `
    <g class="is-w"><path d="${waves}" stroke="#FFFFFF" stroke-opacity=".3" stroke-width="4" stroke-linecap="round"/></g>
    ${plateText(28, px(20 + size * 0.75), title, 'd ink', `font-size="${size}"`)}
    ${plateText(30, px(46 + size * 0.75), note, 'm ink', 'font-size="17"')}
    <g transform="translate(766 72)"><circle r="44" fill="#F4DDA0" stroke="${INK}" stroke-width="4"/><g class="is-rose"><path d="M0 -36L10 0L0 36L-10 0z" fill="#FFFFFF" stroke="${INK}" stroke-width="3"/><path d="M0 -36L10 0H-10z" fill="${c.hot}" stroke="${INK}" stroke-width="3"/></g></g>
    <path d="${route}" stroke="#FFFFFF" stroke-width="5" stroke-dasharray="3 14" stroke-linecap="round" stroke-linejoin="round"/>
    ${land}${ship}
    ${lit ? `<g transform="translate(40 ${H - 16})"><path d="M-8 0Q-12 -9 0 -20Q12 -9 8 0z" fill="#FF7A1A" stroke="${INK}" stroke-width="2.5"/>${plateText(18, -2, 'campfire: pushed this week', 'm ink', 'font-size="15"')}</g>` : ''}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${name}'s repositories as islands: ${isles.map((r) => r.name).join(', ') || 'none yet'}` });
}
