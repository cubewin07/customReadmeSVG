import { displaySize, displayWidth, fitDisplay, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { count, hexOr, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#0C4A38', text: '#EAFFF1', secondaryText: '#8FD9B6', accent: '#FFC53D', cardBg: '#0C4A38', barBg: '#13604A' };
const W = 840;
const H = 560;
const TURN = 6; // seconds for one sweep
const SCOPE = { x: 562, y: 280, r: 236 };
const MOST = 9;
const DAY = 86400000;
const GLOW = '#6BFFB8';
const GLASS = '#04231A';
const INK = '#06140F';
const RINGS = [[7, 'WEEK'], [30, 'MONTH'], [365, 'YEAR']];

const plural = (n, unit) => `${count(n)} ${unit}${n === 1 ? '' : 's'}`;
const quiet = (days) => (days >= 730 ? plural(Math.floor(days / 365), 'year') : days >= 60 ? plural(Math.floor(days / 30), 'month') : plural(days, 'day'));

/** Repositories on a radar scope: the longer since the last push, the further out they are. */
export function renderRadar(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const parsed = options.now ? new Date(options.now) : new Date();
  const now = Number.isNaN(parsed.getTime()) ? Date.now() : parsed.getTime();
  const all = (Array.isArray(data?.repos) ? data.repos : []).filter((r) => r && !r.isPrivate).map((r) => {
    const pushed = Date.parse(r.pushedAt || r.updatedAt || '');
    return { name: String(r.name || 'untitled'), color: hexOr(r.primaryLanguage?.color, '#9AA0B4'), age: Number.isNaN(pushed) ? 0 : Math.max(0, (now - pushed) / DAY) };
  }).map((r) => ({ ...r, days: Math.floor(r.age) })).sort((a, b) => a.age - b.age);
  // Too many for the scope: keep the closest ones and the one that is furthest out.
  const shown = all.length > MOST ? [...all.slice(0, MOST - 1), all[all.length - 1]] : all;
  const lost = shown.length && shown[shown.length - 1].days >= 60 ? shown[shown.length - 1] : null;
  const edge = Math.max(365, ...shown.map((r) => r.days));
  const reach = (days) => 40 + (Math.log(1 + days) / Math.log(1 + edge)) * (SCOPE.r - 62);

  // Each blip takes the bearing where its name has the most room.
  const taken = [];
  const clash = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const blips = shown.map((repo, i) => {
    const r = reach(repo.age);
    const label = fitDisplay(repo.name, 19, 190);
    const w = displayWidth(label, 19);
    let pick = null;
    for (let k = 0; k < 90; k++) {
      const deg = (i * 137 + k * 4) % 360;
      const x = SCOPE.x + r * Math.cos((deg * Math.PI) / 180);
      const y = SCOPE.y + r * Math.sin((deg * Math.PI) / 180);
      for (const side of [1, -1]) {
        const area = { x: side > 0 ? x - 13 : x - 17 - w, y: y - 14, w: w + 30, h: 28 };
        const over = taken.reduce((s, t) => s + clash(t, area), 0) * 4;
        // The far corner of the name should stay on the glass.
        const corner = Math.hypot((side > 0 ? area.x + area.w : area.x) - SCOPE.x, y - SCOPE.y + (y > SCOPE.y ? 12 : -12));
        const cost = over + Math.max(0, corner - (SCOPE.r - 8)) * 6 + k * 0.1;
        if (!pick || cost < pick.cost) pick = { cost, area, deg, x, y, side };
      }
    }
    taken.push(pick.area);
    return { ...repo, ...pick, label };
  });

  const css = `
.ra-beam{transform-origin:${SCOPE.x}px ${SCOPE.y}px;animation:ra-beam ${TURN}s linear infinite}@keyframes ra-beam{from{transform:none}to{transform:rotate(360deg)}}
.ra-b{animation:ra-b ${TURN}s linear infinite}@keyframes ra-b{0%{opacity:1}30%{opacity:1}94%,99.9%{opacity:.38}100%{opacity:1}}
.ra-p{transform-box:fill-box;transform-origin:center;opacity:0;animation:ra-p ${TURN}s ease-out infinite}@keyframes ra-p{0%{opacity:1;transform:scale(.5)}22%,100%{opacity:0;transform:scale(3.4)}}
.ra-u{animation:ra-u 2.6s ease-in-out infinite alternate}@keyframes ra-u{from{transform:translateY(-3px) rotate(-7deg)}to{transform:translateY(3px) rotate(7deg)}}
.ra-lamp{animation:ra-lamp 1s step-end infinite}@keyframes ra-lamp{0%,100%{opacity:1}50%{opacity:.25}}`;
  const on = (deg, r = SCOPE.r) => `${px(SCOPE.x + r * Math.cos((deg * Math.PI) / 180))} ${px(SCOPE.y + r * Math.sin((deg * Math.PI) / 180))}`;
  const beam = Array.from({ length: 14 }, (_, i) => `<path d="M${SCOPE.x} ${SCOPE.y}L${on(-i * 5 - 5.4)}A${SCOPE.r} ${SCOPE.r} 0 0 1 ${on(-i * 5)}z" fill="${GLOW}" fill-opacity="${px((1 - i / 14) ** 1.6 * 5) / 10}"/>`).join('');
  const rings = RINGS.map(([days, label]) => {
    const r = px(reach(days));
    return `<circle cx="${SCOPE.x}" cy="${SCOPE.y}" r="${r}" stroke="${GLOW}" stroke-opacity=".5" stroke-width="2"${days === 30 ? '' : ' stroke-dasharray="3 7"'}/><rect x="${SCOPE.x - 27}" y="${px(SCOPE.y + r - 8)}" width="54" height="16" fill="${GLASS}"/>${plateText(SCOPE.x, px(SCOPE.y + r + 5), label, 'm', `font-size="13" fill="${GLOW}" text-anchor="middle"`)}`;
  }).join('');
  const ticks = Array.from({ length: 72 }, (_, i) => `M${on(i * 5, SCOPE.r - 2)}L${on(i * 5, SCOPE.r - (i % 6 ? 9 : 17))}`).join('');

  const marks = blips.map((b) => {
    const delay = px((b.deg / 360) * TURN - TURN);
    const icon = b === blips[blips.length - 1] && lost
      ? `<g class="ra-u" style="transform-origin:${px(b.x)}px ${px(b.y)}px"><g transform="translate(${px(b.x)} ${px(b.y)})"><path d="M-9 -4a9 10 0 0 1 18 0z" fill="#BFF4FF" stroke="${INK}" stroke-width="2.5"/><ellipse rx="18" ry="7" fill="${c.hot}" stroke="${INK}" stroke-width="2.5"/><path d="M-9 1h.1M0 3h.1M9 1h.1" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g></g>`
      : `<circle cx="${px(b.x)}" cy="${px(b.y)}" r="7.5" fill="${b.color}" stroke="#FFFFFF" stroke-width="2.6"/>`;
    return `<circle class="ra-p" style="animation-delay:${delay}s" cx="${px(b.x)}" cy="${px(b.y)}" r="9" stroke="${GLOW}" stroke-width="2.5"/><g class="ra-b" style="animation-delay:${delay}s">${icon}${plateText(px(b.x + b.side * (b === blips[blips.length - 1] && lost ? 24 : 14)), px(b.y + 7), b.label, 'd', `font-size="19" fill="#FFFFFF" stroke="${GLASS}" stroke-width="5" paint-order="stroke" stroke-linejoin="round"${b.side < 0 ? ' text-anchor="end"' : ''}`)}</g>`;
  }).join('');

  const near = shown.filter((r) => r.days < 7).length;
  const lines = shown.length ? ['ON THE', 'RADAR'] : ['NOTHING', 'ON RADAR'];
  const size = Math.min(...lines.map((l) => displaySize(l, 250, 124)));
  const cap = size * 0.8;
  const y1 = 32 + cap;
  const y2 = y1 + 14 + cap;
  const fact = (y, value, label, cls) => `${plateText(30, y, value, `d ${cls}`, `font-size="${displaySize(value, 230, 62)}"`)}${plateText(31, y + 24, fitMonoText(label, 15, 250), 'm ink', 'font-size="15"')}`;
  const facts = !shown.length ? plateText(30, px(y2 + 38), 'No public repos to track.', 'm ink', 'font-size="15"')
    : `${fact(px(y2 + 84), `${near} OF ${shown.length}`, 'pushed to in a week', 'hot')}${lost ? `${plateText(31, px(y2 + 168), 'LOST CONTACT', 'd hot', 'font-size="24"')}<circle class="ra-lamp" cx="${px(44 + displayWidth('LOST CONTACT', 24))}" cy="${px(y2 + 159)}" r="6.5" fill="#FF5A4D"/>${plateText(31, px(y2 + 194), fitDisplay(lost.name, 24, 236), 'd ink', 'font-size="24"')}${plateText(31, px(y2 + 218), `quiet for ${quiet(lost.days)}`, 'm ink', 'font-size="15"')}` : ''}`;
  const screws = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => `<g transform="translate(${SCOPE.x + sx * 212} ${SCOPE.y + sy * 212}) rotate(${20 + i * 40})"><circle r="11" fill="#B9C7C0" stroke="${INK}" stroke-width="3.5"/><path d="M-6 0H6" stroke="${INK}" stroke-width="3.5"/></g>`).join('');
  const body = `
    <rect x="${SCOPE.x - 256}" y="${SCOPE.y - 256}" width="512" height="512" rx="42" fill="${mixColor(c.bg, '#000000', 0.32)}" stroke="${INK}" stroke-width="6"/>${screws}
    <circle cx="${SCOPE.x}" cy="${SCOPE.y}" r="${SCOPE.r + 9}" fill="#C9D6CF" stroke="${INK}" stroke-width="6"/><circle cx="${SCOPE.x}" cy="${SCOPE.y}" r="${SCOPE.r}" fill="${GLASS}" stroke="${INK}" stroke-width="5"/>
    <path d="${ticks}" stroke="${GLOW}" stroke-opacity=".75" stroke-width="2"/><path d="M${SCOPE.x - SCOPE.r} ${SCOPE.y}h${SCOPE.r * 2}M${SCOPE.x} ${SCOPE.y - SCOPE.r}v${SCOPE.r * 2}" stroke="${GLOW}" stroke-opacity=".28" stroke-width="2"/>${rings}
    <g class="ra-beam">${beam}<path d="M${SCOPE.x} ${SCOPE.y}H${SCOPE.x + SCOPE.r - 2}" stroke="${GLOW}" stroke-width="4"/></g><circle cx="${SCOPE.x}" cy="${SCOPE.y}" r="6" fill="${GLOW}"/>
    ${marks}
    ${lines.map((l, i) => plateText(28, px(i ? y2 : y1), l, 'd ink', `font-size="${size}"`)).join('')}${facts}
    ${plateText(30, H - 44, 'The further out,', 'm ink', 'font-size="14"')}${plateText(30, H - 24, 'the longer since a push.', 'm ink', 'font-size="14"')}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${options.name || options.username || 'Developer'}: ${plural(shown.length, 'repositor').replace(/repositors?$/, shown.length === 1 ? 'repository' : 'repositories')} on a radar scope, by time since the last push` });
}
