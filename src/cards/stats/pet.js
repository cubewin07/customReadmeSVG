import { displaySize, fitDisplay, fitMonoText, mixColor, monoTextWidth, plate, plateText } from '../../svg/plate.js';
import { shortDate, signatureFacts } from '../plates/signature/facts.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, firstName, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#FFC2E2', text: '#2B1145', secondaryText: '#7A3F75', accent: '#E0207A', cardBg: '#FFC2E2', barBg: '#F59CCB' };
const W = 840;
const H = 560;
const LOOP = 8;
const INK = '#2B1145';
const SHELL = '#3E6BFF';
const SCREEN = { x: 118, y: 190, w: 232, h: 204 };
const LCD = '#CFE3A4';
const PIXEL = '#2C3B1D';
const DOT = 9; // one LCD pixel

const EGG = ['....XXXXX....', '..XX.....XX..', '.X..XX.....X.', '.X..XX..X..X.', 'X...........X', 'X.X....XX...X', 'X......XX...X', 'X...X......XX', '.X......X..X.', '.X..X......X.', '..XX.....XX..', '....XXXXX....'];
// Eyes and mouth are holes in the body, and the feet swap sides as it bounces.
const BODY = ['.X.........X.', '.XX.......XX.', '.XXXXXXXXXXX.', 'XXXXXXXXXXXXX', 'XXXXXXXXXXXXX', 'XXXXXXXXXXXXX', 'XXXXXXXXXXXXX', 'XXXXXXXXXXXXX', '.XXXXXXXXXXX.', '..XXXXXXXXX..'];
const FACES = {
  fed: [[3, 4], [9, 4], [3, 5], [9, 5], [5, 6], [6, 7], [7, 6]],
  peckish: [[3, 4], [9, 4], [3, 5], [9, 5], [5, 7], [6, 7], [7, 7]],
  hungry: [[3, 4], [9, 4], [3, 5], [9, 5], [5, 7], [6, 6], [7, 7], [6, 7]],
  asleep: [[2, 5], [3, 5], [4, 5], [8, 5], [9, 5], [10, 5], [6, 7]],
};
const FEET = [['..XX.....X...'], ['...X.....XX..']];

const MOODS = {
  egg: { head: ['STILL', 'AN EGG'], say: 'One contribution hatches it.' },
  fed: { head: ['WELL FED'], say: 'Give it another commit anyway.' },
  peckish: { head: ['COULD', 'EAT'], say: 'It has been looking at the door.' },
  hungry: { head: ['FEED ME', 'A COMMIT'], say: 'A typo fix would do.' },
  asleep: { head: ['FAST', 'ASLEEP'], say: 'One commit wakes it.' },
};

/** Rows of `X` as one path of LCD pixels. */
function pixels(rows, x, y, dot = DOT) {
  return rows.flatMap((row, r) => [...row.matchAll(/X+/g)].map((run) => `M${px(x + run.index * dot)} ${px(y + r * dot)}h${px(run[0].length * dot)}v${px(dot)}h-${px(run[0].length * dot)}z`)).join('');
}

/** A pocket pet that eats contributions. How long since the last one decides its mood. */
export function renderPet(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const at = (s) => (s / LOOP) * 100;
  const active = facts.days.filter((d) => d.count > 0);
  const lastMeal = active[active.length - 1];
  const gap = lastMeal ? facts.days.length - 1 - lastMeal.index : Infinity;
  const mood = !lastMeal ? 'egg' : gap <= 1 ? 'fed' : gap < 7 ? 'peckish' : gap < 30 ? 'hungry' : 'asleep';
  const week = facts.days.slice(-7).map((d) => d.count > 0);
  while (week.length < 7) week.unshift(false);

  const spriteX = SCREEN.x + (SCREEN.w - 13 * DOT) / 2;
  const floor = SCREEN.y + SCREEN.h - 34;
  const shade = `fill="${PIXEL}"`;
  let css = `.pt-hop{animation:pt-hop 1s steps(1) infinite}@keyframes pt-hop{0%{transform:none}50%{transform:translateY(-${mood === 'asleep' ? 0 : DOT}px)}}
.pt-f0,.pt-f1{animation:pt-f 1s steps(1) infinite}.pt-f1{opacity:0;animation-delay:-.5s}@keyframes pt-f{0%{opacity:1}50%,100%{opacity:0}}
.pt-sway{transform-origin:234px 62px;animation:pt-sway 3.4s ease-in-out infinite alternate}@keyframes pt-sway{from{transform:rotate(-1.6deg)}to{transform:rotate(1.6deg)}}
.pt-key{animation:pt-key ${LOOP}s linear infinite}${keyframes('pt-key', [[0, 'transform:none'], [at(1), 'transform:none'], [at(1.12), 'transform:translateY(5px)'], [at(1.3), 'transform:none'], [100, 'transform:none']])}
.pt-heart{transform-box:fill-box;transform-origin:center;animation:pt-heart 1s steps(2) infinite}@keyframes pt-heart{50%{transform:scale(.8)}}`;

  // What happens on the screen: supper, a hint, or a nap.
  const heart = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  let scene;
  if (mood === 'egg') {
    scene = `<g class="pt-hop"><path d="${pixels(EGG, spriteX, floor - 12 * DOT)}" ${shade}/></g>`;
  } else {
    const holes = new Set(FACES[mood].map(([x, y]) => `${x},${y}`));
    const body = BODY.map((row, y) => [...row].map((p, x) => (holes.has(`${x},${y}`) ? '.' : p)).join(''));
    const y = floor - 11 * DOT;
    scene = `<g class="pt-hop"><path d="${pixels(body, spriteX, y)}" ${shade}/></g>${FEET.map((feet, f) => `<path class="pt-f${f}" d="${pixels(feet, spriteX, floor - DOT)}" ${shade}/>`).join('')}`;
    if (mood === 'fed' || mood === 'peckish') {
      const mouth = `translate(0,${px(y + 6.4 * DOT - SCREEN.y - 40)}px)`;
      css += `.pt-food{opacity:0;animation:pt-food ${LOOP}s steps(1) infinite}${keyframes('pt-food', [[0, 'opacity:0;transform:none'], ...Array.from({ length: 6 }, (_, i) => [at(1.3 + i * 0.2), `opacity:1;transform:translateY(${px(((y + 6 * DOT - SCREEN.y - 40) * i) / 6)}px)`]), [at(2.6), `opacity:1;transform:${mouth}`], [at(2.9), `opacity:0;transform:${mouth}`]])}
.pt-love{opacity:0;animation:pt-love ${LOOP}s steps(1) infinite}${keyframes('pt-love', [[0, 'opacity:0'], ...Array.from({ length: 5 }, (_, i) => [at(3.1 + i * 0.35), `opacity:1;transform:translateY(-${i * 5}px)`]), [at(5), 'opacity:0']])}`;
      scene += `<path class="pt-food" d="${pixels(['XXX', 'X.X', 'XXX'], SCREEN.x + SCREEN.w / 2 - 13, SCREEN.y + 36)}" ${shade}/><path class="pt-love" d="${pixels(heart, SCREEN.x + SCREEN.w - 50, y + 24, 4.5)}" ${shade}/>`;
    } else {
      const sign = mood === 'asleep' ? ['XXXX', '..X.', '.X..', 'XXXX'] : ['X', 'X', 'X', '.', 'X'];
      css += '.pt-say{animation:pt-say 2s steps(1) infinite}@keyframes pt-say{0%{opacity:1}60%{opacity:0}}.pt-say2{animation-delay:-1s}';
      scene += `<path class="pt-say" d="${pixels(sign, SCREEN.x + SCREEN.w - 42, y - 4, 7)}" ${shade}/>${mood === 'asleep' ? `<path class="pt-say pt-say2" d="${pixels(sign, SCREEN.x + SCREEN.w - 64, y + 32, 5)}" ${shade}/>` : ''}`;
    }
  }
  const hearts = week.map((full, i) => {
    const x = SCREEN.x + 15 + i * 29.6;
    const d = pixels(full ? heart : ['.XX.XX.', 'X..X..X', 'X.....X', '.X...X.', '..X.X..', '...X...'], x, SCREEN.y + 12, 3.3);
    return `<path d="${d}" ${shade}${full ? '' : ' fill-opacity=".55"'}${full && i === 6 ? ' class="pt-heart"' : ''}/>`;
  }).join('');

  const shell = `M234 82C346 82 424 214 424 326C424 446 342 524 234 524C126 524 44 446 44 326C44 214 122 82 234 82z`;
  const button = (x, i) => `<circle cx="${x}" cy="${i === 1 ? 470 : 456}" r="21" fill="${INK}"/><g${i === 1 ? ' class="pt-key"' : ''}><circle cx="${x}" cy="${i === 1 ? 465 : 451}" r="19" fill="#FFD23F" stroke="${INK}" stroke-width="4.5"/><path d="M${x - 9} ${i === 1 ? 460 : 446}q3 -7 10 -8" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/></g>`;
  const chain = Array.from({ length: 5 }, (_, i) => `<ellipse cx="${234 + (i % 2 ? 3 : -3)}" cy="${-4 + i * 17}" rx="${i % 2 ? 5 : 10}" ry="12" stroke="${INK}" stroke-width="10"/><ellipse cx="${234 + (i % 2 ? 3 : -3)}" cy="${-4 + i * 17}" rx="${i % 2 ? 5 : 10}" ry="12" stroke="#C9D3DF" stroke-width="4"/>`).join('');
  const device = `<ellipse cx="234" cy="536" rx="150" ry="10" fill="${INK}" fill-opacity=".22"/><g class="pt-sway">${chain}
    <path d="${shell}" fill="${SHELL}" stroke="${INK}" stroke-width="7"/><path d="M92 250Q124 146 190 114" stroke="#FFFFFF" stroke-opacity=".75" stroke-width="14" stroke-linecap="round"/>
    <path d="M234 150C326 146 384 214 384 296C384 382 326 420 234 420C142 420 84 382 84 296C84 214 142 146 234 150z" fill="#FFD23F" stroke="${INK}" stroke-width="6"/>
    <rect x="${SCREEN.x - 9}" y="${SCREEN.y - 9}" width="${SCREEN.w + 18}" height="${SCREEN.h + 18}" rx="16" fill="${INK}"/><rect x="${SCREEN.x}" y="${SCREEN.y}" width="${SCREEN.w}" height="${SCREEN.h}" rx="9" fill="${LCD}"/>
    <path d="M${SCREEN.x + 10} ${floor + 5}h${SCREEN.w - 20}" stroke="${PIXEL}" stroke-width="4" stroke-dasharray="9 5"/>${hearts}${scene}${plateText(SCREEN.x + SCREEN.w / 2, SCREEN.y + SCREEN.h - 9, `${count(facts.total)} EATEN`, 'm', `font-size="15" ${shade} text-anchor="middle"`)}
    ${[176, 234, 292].map(button).join('')}</g>`;

  const { head, say } = MOODS[mood];
  const x = 462;
  const room = W - 28 - x;
  let y = 58;
  const lines = head.map((line, i) => {
    const size = displaySize(line, room, head.length > 1 ? 118 : 132);
    y += size * 0.8 - (i ? 0 : 20);
    const out = plateText(x, px(y), line, `d ${i ? 'hot' : 'ink'}`, `font-size="${size}"`);
    y += 14;
    return out;
  }).join('');
  y += 22;
  const who = `${firstName(facts.fullName)}'s pet eats commits.`;
  const whoSize = px(Math.max(12, Math.min(17, room / monoTextWidth(who, 1))));
  const rows = facts.total ? [
    [count(facts.total), 'meals in 12 months'],
    [`${week.filter(Boolean).length} of 7`, 'days fed in the past week'],
    [count(facts.maxStreak), `day${facts.maxStreak === 1 ? '' : 's'} without a missed meal`],
  ] : [['0', 'meals in 12 months']];
  const table = rows.map(([value, label], i) => {
    const rowY = px(H - 48 - (rows.length - 1 - i) * 80);
    const size = displaySize(value, room, 54);
    return `<path d="M${x} ${rowY - 52}h${room}" stroke="${mixColor(c.bg, c.text, 0.35)}" stroke-width="3"/>${plateText(x, rowY, fitDisplay(value, size, room), 'd ink', `font-size="${size}"`)}${plateText(x, rowY + 19, label, 'm mut', 'font-size="15"')}`;
  }).join('');
  const body = `<circle cx="234" cy="310" r="262" fill="${mixColor(c.bg, '#FFFFFF', 0.4)}"/>${device}${lines}
    ${plateText(x + 1, px(y), fitMonoText(who, whoSize, room), 'm ink', `font-size="${whoSize}"`)}${plateText(x + 1, px(y + 24), say, 'm ink', 'font-size="17"')}${lastMeal ? plateText(x + 1, px(y + 48), `Last fed ${shortDate(lastMeal.date)}.`, 'm mut', 'font-size="17"') : ''}${table}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${facts.fullName}'s pocket pet: ${head.join(' ').toLowerCase()}, after ${count(facts.total)} contributions in the last year` });
}
