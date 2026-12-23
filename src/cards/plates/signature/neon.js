import { DISPLAY_CAP, displaySize, displayWidth, fitDisplay, fitMonoText, inkOn, mixColor, monoTextWidth, plate, plateText } from '../../../svg/plate.js';
import { count, inks, px } from '../../variants.js';
import { keyframes } from './motion.js';

const W = 1200;
const H = 640;
const PAD = 44;
const KERB = 436; // where the wall meets the street
const LOOP = 14;
const LONG = 150; // the longest streak on the wet road

/** One line of letters if that stays big, else two. Returns `[{ char, x, y }]` and the size. */
function letter(name) {
  const words = name.trim().split(/\s+/);
  let rows = [words.join(' ')];
  let size = displaySize(rows[0], W - PAD * 2 - 20, 280);
  if (size < 150 && words.length > 1) {
    const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
    const fits = splits.map((s) => Math.min(...s.map((row) => displaySize(row, W - PAD * 2 - 20, 128))));
    const best = Math.max(...fits);
    if (best > size) { rows = splits[fits.indexOf(best)]; size = best; }
  }
  size = Math.max(52, size);
  const cap = size * DISPLAY_CAP;
  const gap = 22;
  const top = 76 + (250 - (cap * rows.length + gap * (rows.length - 1))) / 2;
  const glyphs = rows.flatMap((row, r) => {
    const shown = fitDisplay(row, size, W - PAD * 2 - 10);
    let x = (W - displayWidth(shown, size)) / 2;
    return [...shown].map((char) => {
      const g = { char, x: px(x), y: px(top + cap * (r + 1) + gap * r) };
      x += displayWidth(char, size);
      return g;
    }).filter((g) => g.char.trim());
  });
  return { size, glyphs };
}

/** The name as a neon sign over a wet street, where every reflection is a week. */
export function renderNeon(facts, theme) {
  const c = inks(theme);
  const dark = inkOn(c.bg) !== inkOn('#ffffff');
  const wall = dark ? mixColor(c.bg, '#000000', 0.66) : mixColor(c.text, '#000000', 0.3);
  const hot = c.hot;
  const cool = dark ? mixColor(c.mut, '#5C8DFF', 0.35) : mixColor(c.bg, '#5C8DFF', 0.5);
  const cream = dark ? c.text : c.bg;
  const at = (s) => (s / LOOP) * 100;
  const { size, glyphs } = letter(facts.name);
  const tube = px(Math.max(2.6, size * 0.021));

  // The letters strike in turn, then one of them keeps buzzing.
  const lit = 'opacity:1';
  const out = 'opacity:.06';
  const bad = glyphs.length > 2 ? Math.floor(glyphs.length * 0.62) : -1;
  let css = `.ne-l{animation:0s step-end infinite;animation-duration:${LOOP}s}`;
  css += glyphs.map((_, i) => {
    const t = 0.35 + (i / glyphs.length) * 1.1;
    const stops = [[0, out], [at(t), 'opacity:.8'], [at(t + 0.07), out], [at(t + 0.18), lit], [at(LOOP - 0.5), lit], [at(LOOP - 0.42), out], [100, out]];
    if (i === bad) for (const s of [3.4, 3.62, 5.9, 6.05, 6.2, 9.7, 9.9]) stops.push([at(s), 'opacity:.12'], [at(s + 0.09), lit]);
    return `.ne-${i}{animation-name:ne-${i}}${keyframes(`ne-${i}`, stops)}`;
  }).join('');
  css += `
.ne-on{animation:ne-on ${LOOP}s linear infinite}${keyframes('ne-on', [[0, 'opacity:.1'], [at(0.4), 'opacity:.12'], [at(1.6), 'opacity:1'], [at(3.4), 'opacity:1'], [at(3.45), 'opacity:.86'], [at(3.7), 'opacity:1'], [at(5.9), 'opacity:1'], [at(5.95), 'opacity:.86'], [at(6.3), 'opacity:1'], [at(LOOP - 0.5), 'opacity:1'], [at(LOOP - 0.4), 'opacity:.1'], [100, 'opacity:.1']])}
.ne-s{transform-box:fill-box;transform-origin:50% 0;animation:ne-s 2.8s ease-in-out infinite alternate}@keyframes ne-s{from{transform:scaleY(1);opacity:.95}to{transform:scaleY(.9);opacity:.62}}
.ne-rain{animation:ne-rain .7s linear infinite}@keyframes ne-rain{from{transform:translate(0,-${H}px)}to{transform:none}}
.ne-walk{transform:translateX(${W - 330}px);animation:ne-walk ${LOOP}s linear infinite}@keyframes ne-walk{from{transform:translateX(-90px)}to{transform:translateX(${W + 90}px)}}
.ne-a,.ne-b{transform-origin:0 -44px;animation:ne-leg .5s ease-in-out infinite alternate}.ne-b{animation-delay:-.5s}@keyframes ne-leg{from{transform:rotate(-24deg)}to{transform:rotate(24deg)}}
.ne-bob{animation:ne-bob .25s ease-in-out infinite alternate}@keyframes ne-bob{to{transform:translateY(-3px)}}`;

  const glyph = (g, extra) => `<text x="${g.x}" y="${g.y}" class="d" font-size="${size}"${extra}>${g.char.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</text>`;
  const sign = `<g stroke-linejoin="round">
    <g stroke="${mixColor(wall, cream, 0.2)}" stroke-width="${tube}">${glyphs.map((g) => glyph(g, '')).join('')}</g>
    <g class="ne-on"><g filter="url(#ne-far)" stroke="${hot}" stroke-width="${px(tube * 4)}" stroke-opacity=".85">${glyphs.map((g) => glyph(g, '')).join('')}</g></g>
    ${glyphs.map((g, i) => `<g class="ne-l ne-${i}">${glyph(g, ` fill="${hot}" fill-opacity=".16" stroke="${hot}" stroke-width="${px(tube * 2.3)}"`)}${glyph(g, ` stroke="${mixColor(hot, '#FFFFFF', 0.82)}" stroke-width="${tube}"`)}</g>`).join('')}</g>`;

  // Small signs along the shopfront, spread evenly.
  const small = !facts.total ? [['OPENING SOON', hot]] : [
    [`OPEN ${count(facts.activeDays)} DAYS`, hot],
    [`${count(facts.total)} SERVED`, cool],
    facts.maxStreak > 1 && [`${count(facts.maxStreak)} NIGHTS IN A ROW`, hot],
    facts.peak && [`FULL HOUSE ${facts.peak.label}`, cool],
  ].filter(Boolean);
  const widths = small.map(([label]) => displayWidth(label, 29) + 34);
  const gap = (W - PAD * 2 - widths.reduce((s, w) => s + w, 0)) / Math.max(1, small.length - 1);
  let sx = PAD;
  const shop = small.map(([label, color], i) => {
    const x = px(small.length === 1 ? (W - widths[0]) / 2 : sx);
    sx += widths[i] + gap;
    const pale = mixColor(color, '#FFFFFF', 0.78);
    const art = (stroke, width, extra = '') => `<rect x="${x}" y="358" width="${px(widths[i])}" height="46" rx="${i % 2 ? 23 : 7}" stroke="${stroke}" stroke-width="${width}"${extra}/>`;
    return `${art(color, 11, ' filter="url(#ne-near)" stroke-opacity=".9"')}${art(color, 5)}${art(pale, 2.2)}${plateText(px(x + widths[i] / 2), 392, label, 'd', `font-size="29" text-anchor="middle" fill="${pale}" stroke="${color}" stroke-width="6" stroke-opacity=".4" paint-order="stroke" stroke-linejoin="round"`)}`;
  }).join('');

  // The street: one wet streak of light per week.
  const n = facts.weeks.length;
  const most = Math.max(0, ...facts.weeks.map((w) => w.total));
  const step = (W - PAD * 2) / Math.max(1, n);
  const best = most ? facts.weeks.findIndex((w) => w.total === most) : -1;
  const streaks = facts.weeks.map((w, i) => {
    if (!w.total) return '';
    const len = px(10 + (w.total / most) * (LONG - 10));
    return `<rect class="ne-s" style="animation-delay:-${px((i * 1.7) % 5.6)}s" x="${px(PAD + i * step + step * 0.2)}" y="${KERB + 16}" width="${px(step * 0.6)}" height="${len}" rx="${px(step * 0.3)}" fill="url(#ne-${i === best ? 'best' : i % 3 ? 'warm' : 'cold'})"/>`;
  }).join('');
  const bestX = PAD + (best + 0.5) * step;
  const tag = `${count(most)} IN ONE WEEK`;
  const right = bestX + 16 + monoTextWidth(tag, 15) < W - PAD;
  const callout = best < 0 ? '' : plateText(px(bestX + (right ? 14 : -14)), KERB + LONG + 12, tag, 'm', `font-size="15" fill="${cream}"${right ? '' : ' text-anchor="end"'}`);

  // Someone on their way home.
  const coat = mixColor(wall, '#000000', 0.55);
  const walker = `<g transform="translate(0 ${KERB + 10})"><g class="ne-walk"><g class="ne-a"><path d="M0 -44V-4h9" stroke="${coat}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g><g class="ne-b"><path d="M0 -44V-4h9" stroke="${coat}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g><g class="ne-bob"><path d="M-14 -36L-9 -88Q0 -98 10 -88L15 -36z" fill="${coat}" stroke="${hot}" stroke-opacity=".7" stroke-width="1.6"/><circle cx="2" cy="-104" r="12" fill="${coat}" stroke="${hot}" stroke-opacity=".7" stroke-width="1.6"/><path d="M4 -76L20 -84V-128" stroke="${coat}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M-36 -122Q-30 -160 14 -164Q58 -160 66 -122Q52 -130 40 -122Q28 -131 14 -122Q0 -131 -10 -122Q-24 -130 -36 -122z" fill="${coat}" stroke="${hot}" stroke-width="2.6" stroke-linejoin="round"/></g></g></g>`;

  const defs = `<filter id="ne-far" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="17"/></filter><filter id="ne-near" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="7"/></filter><filter id="ne-wet" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="3 11"/></filter>
<linearGradient id="ne-warm" x2="0" y2="1"><stop stop-color="${mixColor(hot, '#FFFFFF', 0.45)}"/><stop offset="1" stop-color="${hot}" stop-opacity=".25"/></linearGradient><linearGradient id="ne-cold" x2="0" y2="1"><stop stop-color="${mixColor(cool, '#FFFFFF', 0.45)}"/><stop offset="1" stop-color="${cool}" stop-opacity=".25"/></linearGradient><linearGradient id="ne-best" x2="0" y2="1"><stop stop-color="#FFFFFF"/><stop offset="1" stop-color="${cream}" stop-opacity=".75"/></linearGradient>
<pattern id="ne-brick" width="64" height="32" patternUnits="userSpaceOnUse"><path d="M0 0H64M0 16H64M16 0V16M48 16V32" stroke="${mixColor(wall, '#000000', 0.42)}" stroke-width="2.4"/></pattern>
<radialGradient id="ne-wash" cx=".5" cy=".42" r=".62"><stop stop-color="${hot}" stop-opacity=".34"/><stop offset="1" stop-color="${hot}" stop-opacity="0"/></radialGradient>
<clipPath id="ne-road"><rect y="${KERB + 14}" width="${W}" height="${H - KERB - 14}"/></clipPath>`;
  const road = mixColor(wall, '#000000', 0.5);
  const mirror = `<g clip-path="url(#ne-road)"><g class="ne-on"><g opacity=".5" filter="url(#ne-wet)" transform="translate(0 ${px(KERB + 14 + KERB * 0.62)}) scale(1 -.62)" stroke="${hot}" stroke-width="${px(tube * 2.6)}">${glyphs.map((g) => glyph(g, ` fill="${hot}" fill-opacity=".3"`)).join('')}</g></g></g>`;
  const rain = `<g class="ne-rain"><path d="${Array.from({ length: 64 }, (_, i) => `M${(i * 191) % W} ${(i * 83) % H}l-3 26M${(i * 191) % W} ${((i * 83) % H) + H}l-3 26`).join('')}" stroke="${cream}" stroke-opacity=".2" stroke-width="2" stroke-linecap="round"/></g>`;
  const line = facts.total ? 'EVERY LIGHT ON THE ROAD IS A WEEK' : 'THE FIRST CONTRIBUTION TURNS THE LIGHTS ON';
  const body = `
    <rect width="${W}" height="${KERB}" fill="url(#ne-brick)"/><g class="ne-on"><rect width="${W}" height="${KERB}" fill="url(#ne-wash)"/></g>
    <rect y="${KERB}" width="${W}" height="${H - KERB}" fill="${road}"/><rect y="${KERB}" width="${W}" height="14" fill="${mixColor(wall, cream, 0.24)}"/><path d="M0 ${KERB}H${W}" stroke="${mixColor(wall, cream, 0.45)}" stroke-width="2.5"/>
    ${mirror}${streaks}${callout}
    ${plateText(PAD, 48, fitMonoText(facts.role, 17, W - PAD * 2 - 260), 'm', `font-size="17" fill="${cream}"`)}${plateText(W - PAD, 48, fitMonoText(facts.login ? `@${facts.login}` : '', 17, 240), 'm', `font-size="17" fill="${cream}" text-anchor="end"`)}
    ${sign}${shop}${walker}${rain}
    ${plateText(best >= 0 && bestX < W / 2 ? W - PAD : PAD, H - 22, line, 'm', `font-size="15" fill="${cream}"${best >= 0 && bestX < W / 2 ? ' text-anchor="end"' : ''}`)}`;
  // The wall is part of the sign, so it stays even on a transparent background.
  return plate({ width: W, height: H, theme: { ...theme, bg: wall }, css, defs, body, title: facts.title });
}
