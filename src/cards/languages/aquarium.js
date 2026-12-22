import { displaySize, displayWidth, fitDisplay, fitMonoText, inkOn, mixColor, monoTextWidth, plate, plateText } from '../../svg/plate.js';
import { hexOr, ownTheme, px } from '../variants.js';

const OWN = { bg: '#0B6E7F', text: '#F3FFF9', secondaryText: '#A5DDDD', accent: '#FFC247', cardBg: '#0B6E7F', barBg: '#13879A' };
const W = 840;
const H = 520;
const TOP = 126;
const SAND = 462;
const FLOOR = SAND - 14; // fish and their labels stay above the dunes
const MAX_FISH = 10;
const GAP = 22;

const percent = (n) => (n < 0.1 ? '<0.1%' : `${n >= 10 ? Math.round(n) : Math.round(n * 10) / 10}%`);

/** Breaks the shoal into rows that fit the tank, biggest fish first. */
function shoal(fish, room) {
  const rows = [];
  for (const f of fish) {
    const row = rows.find((r) => r.width + GAP + f.slot <= room);
    if (row) { row.fish.push(f); row.width += GAP + f.slot; } else rows.push({ fish: [f], width: f.slot });
  }
  return rows.map((row) => ({ ...row, height: Math.max(...row.fish.map((f) => f.h + (f.inside ? 0 : 20))) }));
}

/** A tank of languages: each fish is as big as its share, and keeps to its own stretch of water. */
export function renderAquarium(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const all = (Array.isArray(data?.languages) ? data.languages : []).filter((l) => l && l.percentage > 0);
  const most = Math.max(1, ...all.map((l) => Number(l.percentage) || 0));
  const swimmers = all.slice(0, MAX_FISH).map((l) => {
    const share = Number(l.percentage) || 0;
    const w = Math.round(64 + Math.sqrt(share / most) * 196);
    const inside = w >= 150;
    const name = String(l.name || 'Code');
    const tag = `${fitMonoText(name, 13, 130)} ${percent(share)}`;
    // Small fish carry their label underneath, and it needs its own room.
    return { name, tag, share, color: hexOr(l.color, '#8A8A8A'), w, h: Math.round(w * 0.5), inside, slot: inside ? w : Math.max(w, Math.ceil(monoTextWidth(tag, 13))) };
  });

  const rows = shoal(swimmers, W - 56);
  const tall = rows.reduce((s, r) => s + r.height, 0) + 14 * Math.max(0, rows.length - 1);
  const scale = Math.min(1, (FLOOR - TOP) / Math.max(1, tall));
  const slack = Math.max(0, (FLOOR - TOP - tall * scale) / (rows.length + 1));
  let y = TOP + slack;
  let css = '';
  let n = 0;
  const fish = rows.map((row, r) => {
    const line = r % 2 ? [...row.fish].reverse() : row.fish;
    const spare = (W - 56 - row.width * scale) / line.length;
    const cy = y + (row.height * scale) / 2;
    y += row.height * scale + 14 * scale + slack;
    let x = 28;
    return line.map((f) => {
      const id = n++;
      const w = f.w * scale;
      const slot = f.slot * scale;
      const h = f.h * scale;
      const from = x + slot / 2;
      const to = from + spare;
      x += slot + spare + (GAP * scale * (line.length - 1)) / line.length;
      const took = px(9 + (id % 5) * 1.7);
      css += `.aq-x${id}{transform:translate(${px((from + to) / 2)}px,${px(cy)}px);animation:aq-x${id} ${took * 2}s ease-in-out ${px(-id * 1.9)}s infinite}@keyframes aq-x${id}{0%,100%{transform:translate(${px(from)}px,${px(cy + 5)}px)}25%{transform:translate(${px((from + to) / 2)}px,${px(cy - 5)}px)}50%{transform:translate(${px(to)}px,${px(cy + 4)}px)}75%{transform:translate(${px((from + to) / 2)}px,${px(cy - 3)}px)}}
.aq-f${id}{animation:aq-turn ${took * 2}s linear ${px(-id * 1.9)}s infinite}`;
      const ink = inkOn(f.color);
      const dark = mixColor(f.color, '#000000', 0.25);
      const pale = mixColor(f.color, '#FFFFFF', 0.3);
      const body = `<g class="aq-f${id}"><g class="aq-tail"><path d="M${px(-w * 0.3)} 0L${px(-w * 0.5)} ${px(-h * 0.42)}Q${px(-w * 0.42)} 0 ${px(-w * 0.5)} ${px(h * 0.42)}z" fill="${dark}"/></g><path d="M${px(-w * 0.1)} ${px(-h * 0.36)}Q${px(w * 0.02)} ${px(-h * 0.66)} ${px(w * 0.2)} ${px(-h * 0.36)}z" fill="${dark}"/><path d="M${px(-w * 0.36)} 0Q${px(-w * 0.08)} ${px(-h * 0.6)} ${px(w * 0.26)} ${px(-h * 0.38)}Q${px(w * 0.5)} ${px(-h * 0.2)} ${px(w * 0.5)} 0Q${px(w * 0.5)} ${px(h * 0.2)} ${px(w * 0.26)} ${px(h * 0.38)}Q${px(-w * 0.08)} ${px(h * 0.6)} ${px(-w * 0.36)} 0z" fill="${f.color}"/><path d="M${px(-w * 0.16)} ${px(h * 0.27)}Q${px(w * 0.1)} ${px(h * 0.44)} ${px(w * 0.34)} ${px(h * 0.25)}Q${px(w * 0.1)} ${px(h * 0.34)} ${px(-w * 0.16)} ${px(h * 0.27)}z" fill="${pale}"/><circle cx="${px(w * 0.37)}" cy="${px(-h * 0.1)}" r="${px(h * 0.095)}" fill="#FFFFFF"/><circle cx="${px(w * 0.385)}" cy="${px(-h * 0.1)}" r="${px(h * 0.05)}" fill="#0B1A22"/></g>`;
      const size = f.inside ? Math.max(16, displaySize(f.name, w * 0.48, h * 0.3)) : 0;
      const label = f.inside
        ? `${plateText(0, px(h * 0.06), fitDisplay(f.name, size, w * 0.5), 'd', `font-size="${size}" text-anchor="middle" fill="${ink}"`)}${plateText(0, px(h * 0.06 + Math.max(16, h * 0.19)), percent(f.share), 'd', `font-size="${Math.max(15, Math.round(h * 0.18))}" text-anchor="middle" fill="${ink}"`)}`
        : plateText(0, px(h * 0.5 + 13), f.tag, 'm ink', 'font-size="13" text-anchor="middle"');
      return `<g class="aq-x${id}">${body}${label}</g>`;
    }).join('');
  }).join('');

  css += `
@keyframes aq-turn{0%,48%{transform:scaleX(1)}50%,98%{transform:scaleX(-1)}100%{transform:scaleX(1)}}
.aq-tail{animation:aq-tail .5s ease-in-out infinite alternate}@keyframes aq-tail{from{transform:scaleX(1)}to{transform:scaleX(.86)}}
.aq-weed{transform-box:fill-box;transform-origin:50% 100%;animation:aq-weed 3.4s ease-in-out infinite alternate}@keyframes aq-weed{from{transform:rotate(-6deg)}to{transform:rotate(7deg)}}
.aq-b{opacity:0;animation:aq-b 7s linear infinite}@keyframes aq-b{0%{transform:translateY(0);opacity:0}8%{opacity:.7}90%{opacity:.7}100%{transform:translateY(-440px);opacity:0}}
.aq-ray{animation:aq-ray 9s ease-in-out infinite alternate}@keyframes aq-ray{from{transform:translateX(-30px)}to{transform:translateX(40px)}}`;

  const weed = (x, h, color, i) => `<path class="aq-weed" style="animation-delay:${-i * 0.7}s" d="M${x} ${H}q-14 ${-h * 0.25} 0 ${-h * 0.5}t0 ${-h * 0.5}q16 ${h * 0.25} 6 ${h * 0.5}t8 ${h * 0.5}z" fill="${color}"/>`;
  const weeds = [[26, 150], [58, 100], [92, 126], [742, 120], [782, 168], [816, 108]].map(([x, h], i) => weed(x, h, i % 2 ? '#1E9B6B' : '#14704F', i)).join('');
  const bubbles = Array.from({ length: 16 }, (_, i) => `<circle class="aq-b" cx="${40 + ((i * 173) % 770)}" cy="470" r="${3 + (i % 4) * 2}" stroke="#FFFFFF" stroke-opacity=".7" stroke-width="2" style="animation-delay:${px(-i * 0.83)}s"/>`).join('');
  const title = all.length ? `${all.length} SPECIES OF CODE` : 'AN EMPTY TANK';
  const more = all.length > MAX_FISH ? `, ${all.length - MAX_FISH} too small to see` : '';
  const note = all.length ? `${options.username ? `@${options.username}'s tank. ` : ''}Bigger fish, more code${more}` : 'No languages to stock it with yet.';
  const size = displaySize(title, 560, 66);
  const body = `
    <g class="aq-ray" fill="#FFFFFF" fill-opacity=".06"><path d="M120 0h90L60 ${H}h-160z"/><path d="M400 0h60L390 ${H}H250z"/><path d="M660 0h110L700 ${H}H520z"/></g>
    ${bubbles}${weeds}
    <path d="M0 ${SAND + 14}Q160 ${SAND - 8} 330 ${SAND + 12}T640 ${SAND + 8}T${W} ${SAND + 4}V${H}H0z" fill="#E9C983"/><path d="M0 ${SAND + 34}Q210 ${SAND + 18} 420 ${SAND + 34}T${W} ${SAND + 26}V${H}H0z" fill="#D9B269"/>
    ${plateText(28, px(20 + size * 0.76), fitDisplay(title, size, 760), 'd ink', `font-size="${size}"`)}
    ${plateText(30, px(46 + size * 0.76), fitMonoText(note, 16, 770), 'm mut', 'font-size="16"')}
    ${fish}
    <path d="M0 3H${W}" stroke="#FFFFFF" stroke-opacity=".5" stroke-width="6" stroke-dasharray="${px(displayWidth('OOO', 40))} 14"/>`;
  return plate({ width: W, height: H, theme: own, css, body, title: `Languages as fish in a tank: ${swimmers.map((f) => `${f.name} ${percent(f.share)}`).join(', ') || 'none yet'}` });
}
