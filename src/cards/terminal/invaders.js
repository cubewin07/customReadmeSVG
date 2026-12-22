import { fitDisplay, mixColor, monoTextWidth, plate, plateText } from '../../svg/plate.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, hexOr, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#04140B', text: '#E4FFE9', secondaryText: '#6FBF86', accent: '#3DFF7C', cardBg: '#04140B', barBg: '#0B2C19' };
const W = 840;
const H = 500;
const LOOP = 12;
const COLS = 10;
const ROWS = 4;
const X0 = 40;
const Y0 = 118;
const DX = 50;
const DY = 54;
const CELL = 3.4;
const MARCH = [0, 10, 20, 30, 40, 30, 20, 10]; // the fleet's sideways steps, one every half second
const SHOTS = 5;

// Two poses of three species, one string per row of pixels.
const SPRITES = [
  [['..#.....#..', '...#...#...', '..#######..', '.##.###.##.', '###########', '#.#######.#', '#.#.....#.#', '...##.##...'], ['..#.....#..', '#..#...#..#', '#.#######.#', '###.###.###', '###########', '.#########.', '..#.....#..', '.#.......#.']],
  [['....###....', '.#########.', '###########', '###..#..###', '###########', '...##.##...', '..##.#.##..', '##.......##'], ['....###....', '.#########.', '###########', '###..#..###', '###########', '..###.###..', '.##..#..##.', '..##...##..']],
  [['....###....', '...#####...', '..#######..', '.##.###.##.', '.#########.', '...#...#...', '..#.###.#..', '.#.#...#.#.'], ['....###....', '...#####...', '..#######..', '.##.###.##.', '.#########.', '..#.###.#..', '.#.......#.', '..#.....#..']],
];
// A fourth language must not look like the first, so the order shifts on the second round.
const species = (k) => (k + Math.floor(k / 3)) % 3;
const pixels = (rows) => rows.flatMap((row, y) => [...row.matchAll(/#+/g)].map((m) => `M${px(m.index * CELL)} ${px(y * CELL)}h${px(m[0].length * CELL)}v${CELL + 0.2}h${px(-m[0].length * CELL)}z`)).join('');

/** Splits the fleet by share. Every language shown gets a ship, and the largest remainders fill the rest. */
function muster(languages, seats) {
  const whole = languages.reduce((s, l) => s + l.percentage, 0) || 1;
  const crew = languages.map((l) => { const exact = (l.percentage / whole) * seats; return { ...l, exact, n: Math.max(1, Math.floor(exact)) }; });
  let left = seats - crew.reduce((s, l) => s + l.n, 0);
  const order = [...crew].sort((a, b) => (b.exact - b.n) - (a.exact - a.n));
  for (let i = 0; left > 0 && order.length; i = (i + 1) % order.length, left--) order[i].n++;
  for (; left < 0; left++) crew.reduce((a, b) => (b.n > a.n ? b : a)).n--;
  return crew;
}

/** The languages invade: forty ships shared out by percentage, and the contributions are the score. */
export function renderInvaders(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const languages = (Array.isArray(data?.topLanguages) ? data.topLanguages : []).filter((l) => l && l.percentage > 0).slice(0, 6)
    .map((l) => ({ name: String(l.name || 'Code'), percentage: Number(l.percentage), color: hexOr(l.color, '#9AA0B4') }));
  const crew = languages.length ? muster(languages, COLS * ROWS) : [];
  // A dark language colour would vanish against the screen, so it is lifted to be seen.
  const glow = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return 0.3 * r + 0.6 * g + 0.1 * b < 110 ? mixColor(hex, c.text, 0.45) : hex; };
  const fleet = crew.flatMap((l, k) => Array.from({ length: l.n }, () => ({ color: glow(l.color), kind: species(k) }))).map((ship, i) => ({ ...ship, x: X0 + (i % COLS) * DX, y: Y0 + Math.floor(i / COLS) * DY }));

  const at = (s) => (s / LOOP) * 100;
  const marchAt = (t) => MARCH[Math.floor(t / 0.5) % MARCH.length];
  let css = `
.iv-f{animation:iv-f 4s step-end infinite}${keyframes('iv-f', [...MARCH.map((dx, i) => [(i / MARCH.length) * 100, `transform:translateX(${dx}px)`]), [100, 'transform:none']])}
.iv-p{animation:iv-p 1s step-end infinite}@keyframes iv-p{0%{opacity:1}50%{opacity:0}}.iv-q{opacity:0;animation:iv-q 1s step-end infinite}@keyframes iv-q{0%{opacity:0}50%{opacity:1}}
.iv-c{animation:iv-c 1s step-end infinite}@keyframes iv-c{0%{opacity:1}50%{opacity:0}}`;
  // The front row takes the hits, and each shot leads its target by the time the laser needs.
  const FLY = 0.4;
  const targets = fleet.length ? [3, 7, 1, 8, 5].slice(0, SHOTS).map((col, k) => ({ i: (ROWS - 1) * COLS + col, t: 1.3 + k * 1.9 })) : [];
  const gun = [[0, 'transform:translateX(260px)']];
  const shots = targets.map(({ i, t }, k) => {
    const ship = fleet[i];
    const x = ship.x + 18.7 + marchAt(t + FLY);
    gun.push([at(t - 0.35), `transform:translateX(${px(x)}px)`], [at(t + 0.15), `transform:translateX(${px(x)}px)`]);
    css += `.iv-h${i}{animation:iv-h${i} ${LOOP}s step-end infinite}${keyframes(`iv-h${i}`, [[0, 'opacity:1'], [at(t + FLY), 'opacity:0'], [at(LOOP - 0.5), 'opacity:1'], [100, 'opacity:1']])}
.iv-l${k}{opacity:0;animation:iv-l${k} ${LOOP}s linear infinite}${keyframes(`iv-l${k}`, [[0, 'opacity:0;transform:none'], [at(t - 0.01), 'opacity:0;transform:none'], [at(t), 'opacity:1;transform:none'], [at(t + FLY), `opacity:1;transform:translateY(${ship.y + 26 - 420}px)`], [at(t + FLY + 0.01), 'opacity:0;transform:none'], [100, 'opacity:0;transform:none']])}
.iv-x${k}{opacity:0;animation:iv-x${k} ${LOOP}s step-end infinite}${keyframes(`iv-x${k}`, [[0, 'opacity:0'], [at(t + FLY), 'opacity:1'], [at(t + FLY + 0.28), 'opacity:0'], [100, 'opacity:0']])}`;
    return `<rect class="iv-l${k}" x="${px(x - 2.5)}" y="406" width="5" height="20" fill="${c.text}"/><path class="iv-x${k}" transform="translate(${px(x)} ${ship.y + 13})" d="M-20 0h9M11 0h9M0 -18v8M0 10v8M-14 -13l6 6M14 -13l-6 6M-14 13l6 -6M14 13l-6 -6" stroke="${c.text}" stroke-width="5"/>`;
  }).join('');
  gun.push([100, 'transform:translateX(260px)']);
  css += `.iv-g{transform:translateX(260px);animation:iv-g ${LOOP}s ease-in-out infinite}${keyframes('iv-g', gun)}`;

  const hit = new Set(targets.map((t) => t.i));
  const ships = fleet.map((s, i) => `<g${hit.has(i) ? ` class="iv-h${i}"` : ''} transform="translate(${s.x} ${s.y})" fill="${s.color}"><use href="#iv-${s.kind}a" class="iv-p"/><use href="#iv-${s.kind}b" class="iv-q"/></g>`).join('');
  const roster = crew.map((l, k) => { const y = Y0 + 24 + k * Math.min(48, 250 / crew.length); return `<g transform="translate(580 ${px(y - 22)}) scale(.74)" fill="${glow(l.color)}"><use href="#iv-${species(k)}a"/></g>${plateText(616, px(y), fitDisplay(l.name.toUpperCase(), 25, 144), 'd ink', 'font-size="25"')}${plateText(W - 26, px(y), l.percentage < 1 ? '<1%' : `${Math.round(l.percentage)}%`, 'd hot', 'font-size="25" text-anchor="end"')}`; }).join('');
  const total = data?.calendar?.totalContributions ?? data?.totalContributions ?? 0;
  const streak = data?.calendar?.longestStreak || 0;
  const bunker = (x) => `<path transform="translate(${x} 356)" d="M10 0H62V8H72V40H54V28H46V22H26V28H18V40H0V8H10z" fill="${mixColor(c.bg, c.hot, 0.62)}"/>`;
  const scan = Array.from({ length: Math.floor(H / 5) }, (_, i) => `M0 ${i * 5}H${W}`).join('');
  const player = data?.login || options.username || 'player one';
  const prompt = `$ ./invaders --fleet ${fleet.length ? 'languages' : 'none'}`;
  const body = `
    ${plateText(28, 40, 'SCORE', 'd mut', 'font-size="24"')}${plateText(28, 88, count(total), 'd ink', 'font-size="52"')}
    ${plateText(W / 2, 40, 'PLAYER', 'd mut', 'font-size="24" text-anchor="middle"')}${plateText(W / 2, 80, fitDisplay(String(player).toUpperCase(), 40, 330), 'd ink', 'font-size="40" text-anchor="middle"')}
    ${plateText(W - 26, 40, 'BEST STREAK', 'd mut', 'font-size="24" text-anchor="end"')}${plateText(W - 26, 88, `${count(streak)} DAY${streak === 1 ? '' : 'S'}`, 'd ink', 'font-size="52" text-anchor="end"')}
    ${fleet.length ? `<g class="iv-f">${ships}</g>${roster}` : `${plateText(300, 230, 'NO INVADERS', 'd ink', 'font-size="72" text-anchor="middle"')}${plateText(300, 262, 'Push some code to start a game.', 'm mut', 'font-size="17" text-anchor="middle"')}`}
    ${[70, 264, 458].map(bunker).join('')}${shots}
    <g class="iv-g"><path d="M-24 446V432H-20V427H-5V417H5V427H20V432H24V446z" fill="${c.hot}"/></g>
    <path d="M28 456H${W - 26}" stroke="${c.hot}" stroke-width="4"/>
    ${plateText(28, 486, prompt, 'm mut', 'font-size="17"')}<rect class="iv-c" x="${px(36 + monoTextWidth(prompt, 17))}" y="472" width="10" height="18" fill="${c.hot}"/>
    <path d="${scan}" stroke="#000000" stroke-opacity=".16" stroke-width="1.6"/>`;
  const defs = SPRITES.map(([a, b], i) => `<path id="iv-${i}a" d="${pixels(a)}"/><path id="iv-${i}b" d="${pixels(b)}"/>`).join('');
  return plate({ width: W, height: H, theme: own, css, defs, body, title: `Languages as space invaders: ${crew.map((l) => `${l.name} ${Math.round(l.percentage)}%, ${l.n} ships`).join('; ') || 'none yet'}. Score ${count(total)}.` });
}
