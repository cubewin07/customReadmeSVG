import { displaySize, displayWidth, fitDisplay, inkOn, mixColor, monoTextWidth, plate, plateText } from '../../svg/plate.js';
import { keyframes } from '../plates/signature/motion.js';
import { formatCount } from '../../svg/kit.js';
import { firstName, hexOr, ownTheme, px } from '../variants.js';

const OWN = { bg: '#FF7A59', text: '#2A0F18', secondaryText: '#7A2B2B', accent: '#FFF1D6', cardBg: '#FF7A59', barBg: '#E5603F' };
const W = 840;
const H = 580;
const LOOP = 12;
const INK = '#22101A';
const LID = { x: 40, y: 118, w: 760, h: 424 };
// Where a sticker goes, biggest first: centre, room for its name, tilt and shape.
const SLOTS = [
  { x: 208, y: 226, w: 250, h: 128, tilt: -7, shape: 'banner' },
  { x: 634, y: 412, w: 232, h: 134, tilt: 6, shape: 'burst' },
  { x: 618, y: 214, w: 208, h: 108, tilt: 4, shape: 'pill' },
  { x: 190, y: 440, w: 176, h: 150, tilt: 5, shape: 'round' },
  { x: 418, y: 470, w: 178, h: 92, tilt: -5, shape: 'tag' },
  { x: 412, y: 186, w: 142, h: 88, tilt: 8, shape: 'tag' },
  { x: 105, y: 338, w: 100, h: 74, tilt: -12, shape: 'pill' },
  { x: 737, y: 310, w: 96, h: 74, tilt: 11, shape: 'tag' },
];

/** The outline of a sticker around 0,0. */
function outline(shape, w, h) {
  const [a, b] = [w / 2, h / 2];
  if (shape === 'round') return `M-${a} 0a${a} ${b} 0 1 1 ${w} 0a${a} ${b} 0 1 1 -${w} 0z`;
  if (shape === 'pill') return `M-${a - b} -${b}H${a - b}a${b} ${b} 0 0 1 0 ${h}H-${a - b}a${b} ${b} 0 0 1 0 -${h}z`;
  if (shape === 'banner') return `M-${a} -${b * 0.72}Q0 -${b * 1.25} ${a} -${b * 0.72}V${b * 0.95}Q0 ${b * 0.5} -${a} ${b * 0.95}z`;
  if (shape === 'burst') {
    const points = Array.from({ length: 36 }, (_, i) => { const r = i % 2 ? 0.9 : 1.06; const t = (i / 36) * Math.PI * 2; return `${px(Math.cos(t) * a * r)} ${px(Math.sin(t) * b * r)}`; });
    return `M${points.join('L')}z`;
  }
  return `M-${a - 12} -${b}H${a - 12}q12 0 12 12V${b - 12}q0 12 -12 12H-${a - 12}q-12 0 -12 -12V-${b - 12}q0 -12 12 -12z`;
}

/** The name on one line or two, whichever prints bigger. */
function wrapName(name, w, h) {
  const parts = name.split(/(?<=[-_.])|(?<=[a-z])(?=[A-Z])/);
  let best = { lines: [name], size: displaySize(name, w, h * 0.62) };
  for (let i = 1; i < parts.length; i++) {
    const lines = [parts.slice(0, i).join(''), parts.slice(i).join('')];
    const size = Math.min(...lines.map((line) => displaySize(line, w, h * 0.42)));
    if (size > best.size) best = { lines, size };
  }
  return best;
}

/** A laptop lid with a sticker for each repository. More stars get the bigger stickers. */
export function renderStickers(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const pushed = (r) => Date.parse(r.pushedAt || r.updatedAt || '') || 0;
  const all = (Array.isArray(data?.repos) ? data.repos : []).filter((r) => r && !r.isPrivate)
    .map((r) => ({ name: String(r.name || 'untitled'), stars: Number(r.stargazerCount) || 0, color: hexOr(r.primaryLanguage?.color, '#9AA0B4'), pushed: pushed(r) }));
  const starred = all.some((r) => r.stars > 0);
  const repos = all.sort((a, b) => (starred && b.stars - a.stars) || b.pushed - a.pushed).slice(0, SLOTS.length);
  const newest = repos.length ? repos.reduce((best, r, i) => (r.pushed > repos[best].pushed ? i : best), 0) : -1;
  const at = (s) => (s / LOOP) * 100;

  let css = `.st-s{transform-box:fill-box;transform-origin:center;animation:0s linear infinite;animation-duration:${LOOP}s}
.st-glow{animation:st-glow 3s ease-in-out infinite alternate}@keyframes st-glow{from{opacity:.55}to{opacity:1}}
.st-shine{animation:st-shine ${LOOP}s linear infinite}${keyframes('st-shine', [[0, 'transform:translateX(-300px)'], [at(5), 'transform:translateX(-300px)'], [at(7), `transform:translateX(${LID.w + 300}px)`], [100, `transform:translateX(${LID.w + 300}px)`]])}`;
  const stickers = repos.map((repo, i) => {
    const slot = SLOTS[i];
    const print = inkOn(repo.color);
    const label = starred ? `${formatCount(repo.stars)} star${repo.stars === 1 ? '' : 's'}` : '';
    const room = slot.w * (slot.shape === 'round' || slot.shape === 'burst' ? 0.74 : 0.84);
    const textH = slot.h * (slot.shape === 'banner' ? 0.84 : 0.86);
    const { lines, size: natural } = wrapName(repo.name, room, textH);
    const size = Math.max(17, natural);
    const small = Math.max(13, Math.min(19, slot.h * 0.15));
    const block = lines.length * size * 0.86 + (label ? small + 5 : 0);
    let y = -block / 2 + size * 0.76 - (slot.shape === 'banner' ? slot.h * 0.09 : 0);
    const words = lines.map((line) => { const out = plateText(0, px(y), fitDisplay(line, size, room + 6), 'd', `font-size="${size}" fill="${print}" text-anchor="middle"`); y += size * 0.86; return out; }).join('');
    const d = outline(slot.shape, slot.w, slot.h);
    const t = 0.4 + i * 0.34;
    const from = `opacity:0;transform:translate(${i % 2 ? 60 : -60}px,-70px) rotate(${i % 2 ? 24 : -24}deg) scale(1.5)`;
    const slap = [[0, from], [at(t), from], [at(t + 0.16), 'opacity:1;transform:scale(.94)'], [at(t + 0.3), 'opacity:1;transform:none']];
    // The last one pushed never sits quite flat, so it gets pressed down again.
    if (i === newest) for (const s of [6.2, 9]) slap.push([at(s), 'opacity:1;transform:none'], [at(s + 0.35), 'opacity:1;transform:rotate(-5deg) scale(1.09)'], [at(s + 0.8), 'opacity:1;transform:rotate(-4deg) scale(1.07)'], [at(s + 0.95), 'opacity:1;transform:scale(.96)'], [at(s + 1.1), 'opacity:1;transform:none']);
    slap.push([at(LOOP - 0.5), 'opacity:1;transform:none'], [at(LOOP - 0.2), 'opacity:0;transform:none'], [100, 'opacity:0;transform:none']);
    css += `.st-${i}{animation-name:st-${i}}${keyframes(`st-${i}`, slap)}`;
    return `<g transform="translate(${slot.x} ${slot.y}) rotate(${slot.tilt})"><g class="st-s st-${i}"><path d="${d}" transform="translate(3 6)" fill="${INK}" fill-opacity=".3" stroke="${INK}" stroke-opacity=".3" stroke-width="12" stroke-linejoin="round"/><path d="${d}" fill="${repo.color}" stroke="#FFFFFF" stroke-width="12" stroke-linejoin="round"/><path d="${d}" fill="${repo.color}" stroke="${mixColor(repo.color, INK, 0.35)}" stroke-width="2.5" stroke-linejoin="round"/>${words}${label ? plateText(0, px(y - size * 0.76 + small * 0.95 + 2), label, 'm', `font-size="${px(small)}" fill="${print}" text-anchor="middle"`) : ''}</g></g>`;
  }).join('');

  const lid = `M${LID.x + 34} ${LID.y}H${LID.x + LID.w - 34}q34 0 34 34V${LID.y + LID.h}H${LID.x}V${LID.y + 34}q0 -34 34 -34z`;
  const logo = `<g class="st-glow"><circle cx="420" cy="328" r="52" fill="#FFFFFF" fill-opacity=".55"/></g><path d="M402 304L380 328L402 352M438 304L460 328L438 352M428 296L412 360" stroke="#7C8794" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
  const laptop = `<ellipse cx="420" cy="${H - 18}" rx="400" ry="13" fill="${INK}" fill-opacity=".28"/><path d="${lid}" fill="url(#st-metal)" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M${LID.x + 20} ${LID.y + 60}V${LID.y + 38}q0 -20 20 -20H${LID.x + 190}" stroke="#FFFFFF" stroke-opacity=".85" stroke-width="6" stroke-linecap="round"/>
    <g clip-path="url(#st-lid)"><g class="st-shine"><path d="M${LID.x} ${LID.y + LID.h}L${LID.x + 150} ${LID.y}h70L${LID.x + 70} ${LID.y + LID.h}z" fill="#FFFFFF" fill-opacity=".3"/></g></g>${logo}
    <path d="M18 ${LID.y + LID.h}H${W - 18}v10q0 14 -22 14H40q-22 0 -22 -14z" fill="#8D98A6" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M350 ${LID.y + LID.h + 2}h140q-4 10 -16 10H366q-12 0 -16 -10z" fill="${INK}"/>`;

  const who = firstName(options.name || data?.name || options.username || '').toUpperCase();
  const mine = who ? `${who}'S LAPTOP` : 'THE LAPTOP';
  const head = repos.length ? mine : 'BRAND NEW LAPTOP';
  const say = !repos.length ? ['The first public repository', 'gets the first sticker.'] : [starred ? 'More stars, bigger sticker.' : 'The newest push gets the biggest sticker.', all.length > 1 ? `${all.length} repositories, one lid.` : 'One repository, one sticker.'];
  const size = displaySize(head, 470, 92);
  const headW = displayWidth(head, size);
  const defs = `<linearGradient id="st-metal" x2="1" y2="1"><stop stop-color="#E4E9EF"/><stop offset=".5" stop-color="#C3CCD6"/><stop offset="1" stop-color="#A9B4C1"/></linearGradient><clipPath id="st-lid"><path d="${lid}"/></clipPath>`;
  const saySize = Math.min(17, ...say.map((line) => (W - 28 - (28 + headW + 26)) / monoTextWidth(line, 1)));
  const body = `${plateText(28, px(24 + size * 0.8), head, 'd ink', `font-size="${size}"`)}${say.map((line, i) => plateText(W - 28, 52 + i * 26, line, 'm ink', `font-size="${px(saySize)}" text-anchor="end"`)).join('')}${laptop}${stickers}`;
  return plate({ width: W, height: H, theme: own, css, defs, body, title: repos.length ? `A laptop with a sticker for each repository: ${repos.map((r) => r.name).join(', ')}` : 'A laptop with no stickers yet' });
}
