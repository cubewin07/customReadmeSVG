import { displaySize, fitDisplay, mixColor, plate, plateText } from '../../svg/plate.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, hexOr, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#120C24', text: '#F6EEDC', secondaryText: '#8F83B8', accent: '#FFC53D', cardBg: '#120C24', barBg: '#231A40' };
const W = 840;
const H = 560;
const COLS = [156, 420, 684];
const ROWS = [208, 392];
// Along the top, down, and back: neighbours always share a straight corridor.
const SLOTS = [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [0, 1]];
const STEP = 12;

/** A dungeon crawl: rooms are languages, as big as their share, each guarded by its own letter. */
export function renderRogue(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const languages = (Array.isArray(data?.topLanguages) ? data.topLanguages : []).filter((l) => l && l.percentage > 0).slice(0, SLOTS.length);
  const most = Math.max(1, ...languages.map((l) => Number(l.percentage)));
  // A language colour too close to the background would vanish, so it is pulled towards the text.
  const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return 0.3 * r + 0.6 * g + 0.1 * b; };
  const glow = (hex) => (Math.abs(light(hex) - light(c.bg)) < 105 ? mixColor(hex, c.text, 0.45) : hex);
  const rooms = languages.map((l, i) => {
    const f = Math.sqrt(Number(l.percentage) / most);
    return { name: String(l.name || 'Code'), share: Number(l.percentage), color: glow(hexOr(l.color, '#9AA0B4')), x: COLS[SLOTS[i][0]], y: ROWS[SLOTS[i][1]], w: Math.round(98 + f * 112), h: Math.round(58 + f * 62) };
  });
  const login = String(data?.login || options.username || 'wanderer');
  const total = data?.calendar?.totalContributions ?? data?.totalContributions ?? 0;
  const streak = data?.calendar?.longestStreak || 0;
  const pct = (n) => (n < 1 ? '<1%' : `${Math.round(n)}%`);

  // Each room is a walk in, two swings at the guard, then on through where it stood.
  const PER = 2.5;
  const LOOP = px(Math.max(6, 1.4 + rooms.length * PER + 2.4));
  const at = (s) => (s / LOOP) * 100;
  const pos = (x, y) => `transform:translate(${px(x)}px,${px(y)}px)`;
  const paces = (d) => `animation-timing-function:steps(${Math.max(1, Math.round(Math.abs(d) / STEP))},end)`;
  const messages = [{ t: 0, text: rooms.length ? 'You enter the codebase. It is dark.' : 'You enter the codebase. It is empty.' }];
  const path = [];
  let css = '@keyframes rg-cur{0%{opacity:1}50%{opacity:0}}.rg-cur{animation:rg-cur 1s step-end infinite}.rg-torch{transform-box:fill-box;transform-origin:50% 100%;animation:rg-torch .4s ease-in-out infinite alternate}@keyframes rg-torch{from{transform:scale(1,.85)}to{transform:scale(.88,1.12)}}';
  const step = (cls, t, before = 0, rest = 1) => `.${cls}{opacity:${rest};animation:${cls} ${LOOP}s step-end infinite}${keyframes(cls, [[0, `opacity:${before}`], [at(t), `opacity:${before ? 0 : 1}`], [at(LOOP - 0.25), `opacity:${before}`], [100, `opacity:${before}`]])}`;
  let here = rooms.length ? [28, rooms[0].y] : [W / 2, 300];
  const stage = rooms.map((r, i) => {
    const t = 1 + i * PER;
    const next = rooms[i + 1];
    // Stop one pace short of the guard, on the side the corridor comes in.
    const heading = i === 0 ? [1, 0] : [Math.sign(r.x - rooms[i - 1].x), Math.sign(r.y - rooms[i - 1].y)];
    const reach = heading[0] ? 44 : 42;
    const stand = [r.x - heading[0] * reach, r.y - heading[1] * reach];
    const dist = Math.hypot(stand[0] - here[0], stand[1] - here[1]);
    path.push([at(t - 0.6), `${pos(...here)};${paces(dist)}`], [at(t + 0.5), pos(...stand)]);
    for (const hit of [0.75, 1.15]) path.push([at(t + hit), pos(...stand)], [at(t + hit + 0.08), pos(stand[0] + heading[0] * 14, stand[1] + heading[1] * 14)], [at(t + hit + 0.2), pos(...stand)]);
    path.push([at(t + 1.45), `${pos(...stand)};${paces(reach)}`], [at(t + 1.8), pos(r.x, r.y)]);
    here = [r.x, r.y];
    messages.push({ t: t + 0.1, text: `A wild ${r.name} appears! It guards ${pct(r.share)} of the code.` }, { t: t + 1.22, text: `You defeat the ${r.name}.` });

    const [hw, hh] = [r.w / 2, r.h / 2];
    css += `${step(`rg-r${i}`, i ? t : 0.05)}
.rg-g${i}{opacity:.35;animation:rg-g${i} ${LOOP}s linear infinite}${keyframes(`rg-g${i}`, [[0, 'opacity:1;transform:none'], [at(t + 0.8), 'opacity:1;transform:none'], [at(t + 0.86), `opacity:1;transform:translate(${heading[0] * 7}px,${heading[1] * 7}px)`], [at(t + 0.98), 'opacity:1;transform:none'], [at(t + 1.21), 'opacity:1;transform:none'], [at(t + 1.5), 'opacity:0;transform:scale(1.7) rotate(24deg)'], [at(t + 2.4), 'opacity:0;transform:none'], [at(t + 2.6), 'opacity:.3;transform:none'], [at(LOOP - 0.25), 'opacity:.3;transform:none'], [at(LOOP - 0.2), 'opacity:1;transform:none'], [100, 'opacity:1;transform:none']])}`;
    let hall = '';
    if (next) {
      css += step(`rg-h${i}`, t + 1.8);
      const across = next.y === r.y;
      const s = across ? Math.sign(next.x - r.x) : 1;
      const [a, b] = across ? [r.x + s * hw, next.x - s * (next.w / 2)] : [r.y + hh, next.y - next.h / 2];
      hall = `<path class="rg-h${i}" d="${across ? `M${a} ${r.y}H${b}` : `M${r.x} ${a}V${b}`}" stroke="${c.mut}" stroke-width="13" stroke-dasharray="7 5"/>`;
    }
    const floor = [];
    for (let y = r.y - hh + 16; y < r.y + hh - 6; y += 18) for (let x = r.x - hw + 16; x < r.x + hw - 6; x += 18) floor.push(`M${px(x)} ${px(y)}h3`);
    const size = Math.round(34 + (r.h - 58) * 0.42);
    return `${hall}<g class="rg-r${i}"><rect x="${r.x - hw}" y="${r.y - hh}" width="${r.w}" height="${r.h}" fill="${mixColor(c.bg, r.color, 0.2)}" stroke="${r.color}" stroke-width="6"/><path d="${floor.join('')}" stroke="${r.color}" stroke-opacity=".45" stroke-width="3"/>
      ${plateText(r.x - hw - 3, r.y - hh - 10, fitDisplay(r.name.toUpperCase(), 21, 170), 'd', `font-size="21" fill="${r.color}"`)}${plateText(r.x + hw + 3, r.y + hh + 24, pct(r.share), 'd ink', 'font-size="21" text-anchor="end"')}
      <g transform="translate(${r.x} ${r.y})"><g class="rg-g${i}">${plateText(0, px(size * 0.36), ([...r.name][0] || '?').toUpperCase(), 'd', `font-size="${size}" text-anchor="middle" fill="${r.color}"`)}</g></g></g>`;
  });
  const end = rooms.length ? 1 + (rooms.length - 1) * PER + 2.1 : 1.6;
  messages.push(rooms.length
    ? { t: end, text: `You escape with ${count(total)} contributions.` }
    : { t: end, text: 'Nothing here to fight. Push some code.' });
  css += `.rg-me{${pos(...here)};animation:rg-me ${LOOP}s linear infinite}${keyframes('rg-me', [[0, rooms.length ? pos(28, rooms[0].y) : pos(...here)], ...path, [100, pos(...here)]])}`;
  const log = messages.map((m, i) => {
    const last = i === messages.length - 1;
    const until = last ? LOOP - 0.05 : messages[i + 1].t;
    css += `.rg-t${i}{opacity:${last ? 1 : 0};animation:rg-t${i} ${LOOP}s step-end infinite}${keyframes(`rg-t${i}`, [[0, `opacity:${i ? 0 : 1}`], ...(i ? [[at(m.t), 'opacity:1']] : []), [at(until), 'opacity:0'], [100, 'opacity:0']])}`;
    const size = displaySize(m.text, W - 90, 38);
    return `<g class="rg-t${i}">${plateText(28, 62, fitDisplay(m.text, Math.max(26, size), W - 56), 'd ink', `font-size="${Math.max(26, size)}"`)}</g>`;
  }).join('');

  // The bag fills as each guard falls; the last amount is the real total.
  const status = [['HERO', login], ['ROOMS', count(rooms.length)], ['GOLD', count(total)], ['BEST STREAK', `${count(streak)} day${streak === 1 ? '' : 's'}`]];
  const spots = [28, 340, 474, 632];
  const bar = status.map(([k, v], i) => `${plateText(spots[i], 508, k, 'd mut', 'font-size="17"')}${plateText(spots[i], 538, fitDisplay(v, 30, [290, 110, 140, 180][i]), `d ${i === 2 ? 'hot' : 'ink'}`, 'font-size="30"')}`).join('');
  const torch = (x) => `<g transform="translate(${x} 150)"><path d="M0 0v16" stroke="#8A5327" stroke-width="6"/><path class="rg-torch" d="M-8 0Q-12 -11 0 -24Q12 -11 8 0z" fill="#FF7A1A"/></g>`;
  const bricks = Array.from({ length: 4 }, (_, r) => Array.from({ length: 15 }, (__, i) => `M${i * 60 + (r % 2 ? 30 : 0)} ${128 + r * 86}h34`).join('')).join('');
  const body = `
    <path d="${bricks}" stroke="${c.step(0.07)}" stroke-width="5"/>
    <rect width="${W}" height="88" fill="${c.step(0.09)}"/><path d="M0 88H${W}" stroke="${c.hot}" stroke-width="5"/>${log}
    ${rooms.length ? '' : [120, 720].map(torch).join('')}
    ${stage.reverse().join('')}
    <g class="rg-me"><circle r="17" fill="${c.bg}" stroke="${c.hot}" stroke-width="4"/>${plateText(0, 8, '@', 'm', `font-size="24" text-anchor="middle" fill="${c.hot}" font-weight="700"`)}</g>
    <rect y="482" width="${W}" height="${H - 482}" fill="${c.step(0.09)}"/>${bar}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${login}'s dungeon: ${rooms.map((r) => `${r.name} ${pct(r.share)}`).join(', ') || 'no rooms yet'}. ${count(total)} contributions collected.` });
}
