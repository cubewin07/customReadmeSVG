import { displaySize, fitDisplay, mixColor, plate, plateText } from '../../svg/plate.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, hexOr, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#8ED7F7', text: '#17304A', secondaryText: '#3E6786', accent: '#F03A47', cardBg: '#8ED7F7', barBg: '#74C6EB' };
const W = 840;
const H = 580;
const LOOP = 12.5;
const DAY = 86400000;
const QUIET = 30; // days without a push before the hammer comes out
const INK = '#17304A';
// The middle row is offset, so no mole stands in front of another one's name.
const HOLES = [[140, 268, 0.8], [420, 268, 0.8], [700, 268, 0.8], [280, 392, 0.95], [560, 392, 0.95], [140, 524, 1.1], [420, 524, 1.1], [700, 524, 1.1]];
const ago = (days) => (days < 1 ? 'pushed today' : `${count(days)} day${days === 1 ? '' : 's'} quiet`);

/** Whack-a-mole with repositories: the hammer goes for the ones left alone the longest. */
export function renderMoles(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const parsed = options.now ? new Date(options.now) : new Date();
  const now = Number.isNaN(parsed.getTime()) ? Date.now() : parsed.getTime();
  const all = (Array.isArray(data?.repos) ? data.repos : []).filter((r) => r && !r.isPrivate).map((r) => {
    const pushed = Date.parse(r.pushedAt || r.updatedAt || '');
    return { name: String(r.name || 'untitled'), color: hexOr(r.primaryLanguage?.color, '#9AA0B4'), days: Number.isNaN(pushed) ? 0 : Math.max(0, Math.floor((now - pushed) / DAY)) };
  }).sort((a, b) => a.days - b.days);
  // Too many for the lawn: keep the freshest four and the quietest four.
  const moles = all.length > HOLES.length ? [...all.slice(0, 4), ...all.slice(-4)] : all;
  // Scatter them, so the quiet ones are not all in the back row.
  const spots = [3, 0, 7, 2, 5, 1, 4, 6];
  const seats = moles.map((m, i) => ({ ...m, hole: spots[i] })).sort((a, b) => a.hole - b.hole);
  const targets = [...seats].filter((m) => m.days >= QUIET).sort((a, b) => a.days - b.days).slice(-4);
  const at = (s) => (s / LOOP) * 100;
  const beat = (k) => 1.6 + k * 2.6;
  const LOW = 'transform:translateY(96px)';

  let css = `
.mo-cloud{animation:mo-cloud 14s ease-in-out infinite alternate}@keyframes mo-cloud{from{transform:translateX(-24px)}to{transform:translateX(30px)}}
.mo-eye{transform-box:fill-box;transform-origin:center;animation:mo-eye 3.9s linear infinite}@keyframes mo-eye{0%,93%,100%{transform:none}96%{transform:scaleY(.1)}}`;

  const lawn = HOLES.map(([x, y, s], h) => {
    const mole = seats.find((m) => m.hole === h);
    const back = `<ellipse rx="66" ry="17" fill="#4A2A14" stroke="${INK}" stroke-width="4"/>`;
    const lip = '<path d="M-68 2Q-62 27 0 27T68 2Q56 18 0 18T-68 2z" fill="#8A5327"/>';
    if (!mole) return `<g transform="translate(${x} ${y}) scale(${s})">${back}${lip}</g>`;
    const k = targets.indexOf(mole);
    if (k >= 0) {
      const t = beat(k);
      css += `.mo-m${h}{transform:translateY(44px) scale(1.12,.72);animation:mo-m${h} ${LOOP}s linear infinite}${keyframes(`mo-m${h}`, [[0, LOW], [at(t - 1.2), LOW], [at(t - 0.95), 'transform:translateY(-8px)'], [at(t - 0.8), 'transform:none'], [at(t), 'transform:none'], [at(t + 0.07), 'transform:translateY(44px) scale(1.25,.5)'], [at(t + 0.9), 'transform:translateY(40px) scale(1.12,.66)'], [at(t + 1.2), LOW], [100, LOW]])}
.mo-o${h}{opacity:0;animation:mo-o${h} ${LOOP}s step-end infinite}${keyframes(`mo-o${h}`, [[0, 'opacity:1'], [at(t), 'opacity:0'], [100, 'opacity:0']])}.mo-d${h}{animation:mo-d${h} ${LOOP}s step-end infinite}${keyframes(`mo-d${h}`, [[0, 'opacity:0'], [at(t), 'opacity:1'], [100, 'opacity:1']])}`;
    } else {
      // The fresh ones pop up and duck as they please, and nobody bothers them.
      const d = px(2.6 + (h % 4) * 0.7);
      css += `.mo-m${h}{animation:mo-pop ${d}s ease-in-out ${px(-h * 0.83)}s infinite}`;
    }
    const face = k >= 0
      ? `<g class="mo-o${h}"><circle cx="-15" cy="-58" r="5" fill="${INK}"/><circle cx="15" cy="-58" r="5" fill="${INK}"/></g><path class="mo-d${h}" d="M-21 -64l12 12M-9 -64l-12 12M9 -64l12 12M21 -64l-12 12" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`
      : `<g class="mo-eye"><circle cx="-15" cy="-58" r="5" fill="${INK}"/><circle cx="15" cy="-58" r="5" fill="${INK}"/></g>`;
    const hat = `<path d="M-37 -72Q-34 -106 0 -106T37 -72z" fill="${mole.color}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M-45 -71H45" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M-7 -105v30h14v-30" fill="${mixColor(mole.color, '#FFFFFF', 0.4)}"/>`;
    const body = `<path d="M-42 40V-50Q-42 -92 0 -92T42 -50V40z" fill="#8C6A5A" stroke="${INK}" stroke-width="4.5"/><ellipse cy="-36" rx="24" ry="17" fill="#E8CDB8"/><ellipse cy="-46" rx="10" ry="7" fill="#F27D8C" stroke="${INK}" stroke-width="3"/><path d="M-6 -30h12v9h-12z" fill="#FFFFFF" stroke="${INK}" stroke-width="2.5"/>${face}${hat}`;
    const label = mole.name;
    const w = 172;
    const size = Math.max(16, displaySize(label, w - 16, 23));
    return `<g transform="translate(${x} ${y})"><g transform="scale(${s})">${back}<g clip-path="url(#mo-hole)"><g class="mo-m${h}">${body}</g></g>${lip}</g><g transform="translate(0 ${px(22 * s)})"><rect x="${-w / 2}" width="${w}" height="28" rx="5" fill="#FFF6DC" stroke="${INK}" stroke-width="3.5"/>${plateText(0, 21, fitDisplay(label, size, w - 12), 'd', `font-size="${size}" text-anchor="middle" fill="${INK}"`)}</g></g>`;
  }).join('');
  css += '@keyframes mo-pop{0%,100%{transform:translateY(8px)}45%,55%{transform:translateY(-3px)}72%{transform:translateY(52px)}}';
  const clips = '<clipPath id="mo-hole"><path d="M-80 -130H80V4Q60 19 0 19T-80 4z"/></clipPath>';

  let hammer = '';
  if (targets.length) {
    const REST = [770, 96];
    const place = ([x, y]) => `transform:translate(${px(x)}px,${px(y)}px)`;
    const move = [[0, place(REST)]];
    const swing = [[0, 'transform:rotate(24deg)']];
    const scale = (m) => HOLES[m.hole][2];
    const head = (m) => [HOLES[m.hole][0], HOLES[m.hole][1] - 62 * scale(m)];
    const bonks = targets.map((m, k) => {
      const t = beat(k);
      const spot = place(head(m));
      move.push([at(t - 0.6), spot], [at(t + 0.6), spot]);
      swing.push([at(t - 0.55), 'transform:rotate(24deg)'], [at(t - 0.2), 'transform:rotate(66deg)'], [at(t), 'transform:rotate(0deg)'], [at(t + 0.12), 'transform:rotate(9deg)'], [at(t + 0.5), 'transform:rotate(24deg)']);
      const last = k === targets.length - 1;
      css += `.mo-b${k}{opacity:${last ? 1 : 0};animation:mo-b${k} ${LOOP}s linear infinite}${keyframes(`mo-b${k}`, [[0, 'opacity:0;transform:scale(.3)'], [at(t), 'opacity:0;transform:scale(.3)'], [at(t + 0.1), 'opacity:1;transform:scale(1.12)'], [at(t + 0.22), 'opacity:1;transform:none'], [at(t + 1.4), 'opacity:1;transform:none'], [at(t + 1.55), 'opacity:0;transform:scale(.8)'], [100, 'opacity:0;transform:scale(.3)']])}`;
      const [hx, hy] = head(m);
      // Clear of every name: beside the hammer in the back row, above it in the others.
      const back = HOLES[m.hole][1] < 300;
      const spotOf = back ? `translate(${px(hx + (hx > 600 ? -118 : 118))} ${px(Math.max(182, hy - 14))})` : `translate(${px(hx)} ${px(hy - 97)}) scale(.8)`;
      const burst = Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2; const r = i % 2 ? 0.78 : 1; return `${i ? 'L' : 'M'}${px(Math.cos(a) * 88 * r)} ${px(Math.sin(a) * 56 * r)}`; }).join('');
      return `<g transform="${spotOf}"><g class="mo-b${k}"><path d="${burst}z" fill="#FFE14D" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>${plateText(0, 4, 'BONK!', 'd', `font-size="34" text-anchor="middle" fill="${INK}"`)}${plateText(0, 25, ago(m.days), 'd', 'font-size="19" text-anchor="middle" fill="#C21F2E"')}</g></g>`;
    }).join('');
    move.push([at(LOOP - 0.5), place(REST)], [100, place(REST)]);
    swing.push([100, 'transform:rotate(24deg)']);
    css += `.mo-h{${place(head(targets[targets.length - 1]))};animation:mo-h ${LOOP}s ease-in-out infinite}${keyframes('mo-h', move)}.mo-s{transform-origin:120px 40px;animation:mo-s ${LOOP}s linear infinite}${keyframes('mo-s', swing)}`;
    // The striking face is at 0,0. On the right-hand holes the handle would leave the card, but the head never does.
    hammer = `<g class="mo-h"><g class="mo-s"><path d="M10 -26L128 44" stroke="${INK}" stroke-width="19" stroke-linecap="round"/><path d="M10 -26L128 44" stroke="#D98A4A" stroke-width="10" stroke-linecap="round"/><rect x="-34" y="-60" width="68" height="60" rx="8" fill="${c.hot}" stroke="${INK}" stroke-width="5"/><path d="M-34 -46h68M-34 -14h68" stroke="${mixColor(c.hot, '#FFFFFF', 0.55)}" stroke-width="7"/></g></g>${bonks}`;
  }

  const worst = targets[targets.length - 1];
  const title = moles.length ? 'WHACK-A-REPO' : 'NO MOLES YET';
  const size = displaySize(title, 560, 104);
  const line = !moles.length ? 'Create a public repository and one will move in.'
    : worst ? `The hammer is for repos with no push in ${QUIET} days.` : 'Everything here was pushed lately. The hammer gets a day off.';
  const cloud = (x, y) => `<path class="mo-cloud" d="M${x} ${y}q4 -24 28 -20q14 -22 38 -8q26 -4 26 28z" fill="#FFFFFF" fill-opacity=".7"/>`;
  const grass = Array.from({ length: 44 }, (_, i) => `M${(i * 151) % W} ${224 + ((i * 89) % 340)}l5 -11l5 11l5 -8l4 8`).join('');
  const body = `
    ${cloud(680, 104)}${cloud(380, 172)}
    <path d="M0 214Q210 180 430 206T${W} 190V${H}H0z" fill="#58B947"/><path d="M0 324Q240 300 ${W} 322V${H}H0z" fill="#4AA83B"/><path d="M0 456Q400 430 ${W} 452V${H}H0z" fill="#3E9632"/>
    <path d="${grass}" stroke="#2F7D27" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    ${plateText(26, px(18 + size * 0.75), title, 'd ink', `font-size="${size}"`)}${plateText(28, px(44 + size * 0.75), line, 'm ink', 'font-size="17"')}
    ${lawn}${hammer}`;
  return plate({ width: W, height: H, theme: own, css, defs: clips, body, title: `Whack-a-mole with repositories: ${targets.map((m) => `${m.name}, ${ago(m.days)}`).reverse().join('; ') || 'nothing to whack'}` });
}
