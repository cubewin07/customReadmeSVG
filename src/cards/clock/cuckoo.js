import { displaySize, fitMonoText, mixColor, monoTextWidth, plate, plateText } from '../../svg/plate.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#2F8F83', text: '#FFF3D9', secondaryText: '#BDE3D6', accent: '#FFC23C', cardBg: '#2F8F83', barBg: '#267A70' };
const W = 840;
const H = 540;
const LOOP = 10;
const WOOD = '#8A4B22';
const DARK = '#4A2410';
const FACE = { x: 214, y: 296, r: 74 };
const label = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;

/** A cuckoo clock that winds round to the busiest hour, when the bird comes out to say so. */
export function renderCuckoo({ zone, stats, who, name, partial }, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const at = (s) => (s / LOOP) * 100;
  const peak = stats.total ? stats.peakHour : null;
  const hour = peak ?? 12;
  const most = Math.max(1, ...stats.hours);
  const OPEN = 3.2;
  const calls = [3.6, 4.7, 5.8];

  const hand = (cls, end, turns) => `.${cls}{transform:rotate(${end}deg);animation:${cls} ${LOOP}s ease-in-out infinite}${keyframes(cls, [[0, `transform:rotate(${end - turns * 360}deg)`], [at(OPEN - 0.3), `transform:rotate(${end}deg)`], [100, `transform:rotate(${end}deg)`]])}`;
  let css = `${hand('ck-h', (hour % 12) * 30, 1)}${hand('ck-m', 0, 12)}
.ck-p{transform-origin:${FACE.x}px 370px;animation:ck-p 1s ease-in-out infinite alternate}@keyframes ck-p{from{transform:rotate(13deg)}to{transform:rotate(-13deg)}}
.ck-w1{animation:ck-w 5s ease-in-out infinite alternate}.ck-w2{animation:ck-w 5s ease-in-out infinite alternate-reverse}@keyframes ck-w{from{transform:translateY(-14px)}to{transform:translateY(12px)}}`;
  if (peak !== null) {
    const out = 'transform:none';
    const back = 'transform:translateY(8px) scale(.3)';
    css += `
.ck-bird{transform-box:fill-box;transform-origin:50% 80%;animation:ck-bird ${LOOP}s linear infinite}${keyframes('ck-bird', [[0, `${back};opacity:0`], [at(OPEN + 0.1), `${back};opacity:0`], [at(OPEN + 0.12), `${back};opacity:1`], [at(OPEN + 0.35), `${out};opacity:1`], ...calls.flatMap((t) => [[at(t), `${out};opacity:1`], [at(t + 0.15), 'transform:translateY(-7px) rotate(-7deg);opacity:1'], [at(t + 0.45), `${out};opacity:1`]]), [at(LOOP - 0.6), `${out};opacity:1`], [at(LOOP - 0.3), `${back};opacity:1`], [at(LOOP - 0.28), `${back};opacity:0`], [100, `${back};opacity:0`]])}
.ck-d1,.ck-d2{transform-box:fill-box}.ck-d1{transform-origin:0 50%}.ck-d2{transform-origin:100% 50%}
.ck-d1,.ck-d2{transform:scaleX(.22);animation:ck-door ${LOOP}s linear infinite}${keyframes('ck-door', [[0, 'transform:none'], [at(OPEN), 'transform:none'], [at(OPEN + 0.2), 'transform:scaleX(.22)'], [at(LOOP - 0.3), 'transform:scaleX(.22)'], [at(LOOP - 0.1), 'transform:none'], [100, 'transform:none']])}
.ck-say{transform-box:fill-box;transform-origin:0 100%;animation:ck-say ${LOOP}s linear infinite}${keyframes('ck-say', [[0, 'opacity:0;transform:scale(.5)'], [at(calls[0]), 'opacity:0;transform:scale(.5)'], ...calls.flatMap((t) => [[at(t + 0.12), 'opacity:1;transform:scale(1.1)'], [at(t + 0.3), 'opacity:1;transform:none']]), [at(LOOP - 0.6), 'opacity:1;transform:none'], [at(LOOP - 0.4), 'opacity:0;transform:scale(.5)'], [100, 'opacity:0;transform:scale(.5)']])}
.ck-hit{animation:ck-hit 2s ease-in-out infinite}@keyframes ck-hit{0%{opacity:1}50%{opacity:.75}}`;
  }

  const paper = Array.from({ length: 60 }, (_, i) => { const x = (i % 10) * 88 + (Math.floor(i / 10) % 2 ? 44 : 0) + 20; const y = Math.floor(i / 10) * 96 + 30; return `M${x} ${y}q10 -12 0 -24q-10 12 0 24q12 -2 16 -14M${x} ${y}q-12 -2 -16 -14`; }).join('');
  const shingles = [0, 1, 2].map((r) => Array.from({ length: 5 + r * 2 }, (_, i) => { const n = 5 + r * 2; const x = FACE.x + (i - n / 2) * 30; const y = 96 + r * 30; return `<path d="M${px(x)} ${y}h30v20q-15 16 -30 0z" fill="${mixColor('#C7472F', '#000000', ((i + r) % 3) * 0.1)}" stroke="${DARK}" stroke-width="3"/>`; }).join('')).join('');
  const cone = (x, cls) => `<g class="${cls}"><path d="M${x} 396V452" stroke="${DARK}" stroke-width="3" stroke-dasharray="6 3"/><path d="M${x - 11} 452h22l5 26l-16 26l-16 -26z" fill="#6B3A1A" stroke="${DARK}" stroke-width="4" stroke-linejoin="round"/><path d="M${x - 13} 466h26M${x - 14} 480h28" stroke="${DARK}" stroke-width="3"/></g>`;
  const ticks = Array.from({ length: 12 }, (_, i) => `<path d="M0 -${FACE.r - 9}V-${FACE.r - (i % 3 ? 17 : 23)}" transform="rotate(${i * 30})" stroke="${DARK}" stroke-width="${i % 3 ? 3.5 : 6}" stroke-linecap="round"/>`).join('');
  const bird = `<g transform="translate(${FACE.x} 202)"><g class="ck-bird"><path d="M-30 12Q-34 -22 0 -24Q14 -40 30 -26Q40 -14 26 0Q24 22 -4 22Q-24 22 -30 12z" fill="${c.hot}" stroke="${DARK}" stroke-width="4" stroke-linejoin="round"/><path d="M33 -20l22 5l-21 8z" fill="#F0532D" stroke="${DARK}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="21" cy="-20" r="4" fill="${DARK}"/><path d="M-22 -2q18 -10 26 6q-14 12 -26 -6z" fill="${mixColor(c.hot, '#C7472F', 0.5)}"/></g></g>`;
  const clock = `
    <g class="ck-p"><path d="M${FACE.x} 370V480" stroke="${DARK}" stroke-width="7"/><circle cx="${FACE.x}" cy="488" r="23" fill="${c.hot}" stroke="${DARK}" stroke-width="5"/></g>${cone(130, 'ck-w1')}${cone(298, 'ck-w2')}
    <path d="M102 176L${FACE.x} 84L326 176V390H102z" fill="${WOOD}" stroke="${DARK}" stroke-width="6" stroke-linejoin="round"/>
    <g clip-path="url(#ck-roof)">${shingles}</g><path d="M66 206L${FACE.x} 70L362 206" stroke="${DARK}" stroke-width="22" stroke-linejoin="round" stroke-linecap="round"/><path d="M66 206L${FACE.x} 70L362 206" stroke="#B4652F" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M176 222v-34q38 -34 76 0v34z" fill="${DARK}"/>${peak !== null ? `<path class="ck-d1" d="M176 222v-34q19 -17 38 -17v51z" fill="#D98A4A" stroke="${DARK}" stroke-width="3"/><path class="ck-d2" d="M252 222v-34q-19 -17 -38 -17v51z" fill="#D98A4A" stroke="${DARK}" stroke-width="3"/>${bird}` : `<path d="M176 222v-34q38 -34 76 0v34z" fill="#D98A4A" stroke="${DARK}" stroke-width="3"/><path d="M214 172v50" stroke="${DARK}" stroke-width="3"/>`}
    <circle cx="${FACE.x}" cy="${FACE.y + 6}" r="${FACE.r + 6}" fill="${DARK}"/><circle cx="${FACE.x}" cy="${FACE.y + 6}" r="${FACE.r - 2}" fill="#FFF3D9"/>
    <g transform="translate(${FACE.x} ${FACE.y + 6})">${ticks}<g class="ck-h"><path d="M0 10V-36" stroke="${DARK}" stroke-width="10" stroke-linecap="round"/></g><g class="ck-m"><path d="M0 12V-52" stroke="#C7472F" stroke-width="6" stroke-linecap="round"/></g><circle r="7" fill="${DARK}"/></g>
    <path d="M90 392H338" stroke="${DARK}" stroke-width="16" stroke-linecap="round"/><path d="M90 392H338" stroke="#B4652F" stroke-width="7" stroke-linecap="round"/>`;

  const x = 420;
  const room = W - 30 - x;
  const big = peak === null ? 'SILENCE' : label(peak);
  const size = displaySize(big, room, 142);
  const tally = `${partial ? 'latest ' : ''}${count(stats.total)} commits, ${zone.label} time`;
  const caption = monoTextWidth(`${name}: ${tally}`, 15) <= room ? `${name}: ${tally}` : tally;
  const bars = stats.hours.map((n, h) => { const bh = n ? Math.max(5, (n / most) * 104) : 3; return `<rect${h === peak ? ' class="ck-hit"' : ''} x="${px(x + h * (room / 24))}" y="${px(470 - bh)}" width="${px(room / 24 - 4)}" height="${px(bh)}" rx="2" fill="${h === peak ? c.hot : c.text}"${n ? '' : ' fill-opacity=".45"'}/>`; }).join('');
  const body = `
    <path d="${paper}" stroke="${mixColor(c.bg, '#000000', 0.13)}" stroke-width="4" stroke-linecap="round"/>
    ${clock}
    ${peak !== null ? `<g class="ck-say">${plateText(x, 74, 'CUCKOO!', 'd hot', 'font-size="52"')}</g>` : plateText(x, 74, 'The bird is asleep.', 'm ink', 'font-size="20"')}
    ${plateText(x - 3, px(100 + size * 0.75), big, 'd ink', `font-size="${size}"`)}
    ${plateText(x, px(136 + size * 0.75), who.name.toUpperCase(), 'd ink', `font-size="${displaySize(who.name.toUpperCase(), room, 38)}"`)}
    ${plateText(x, px(164 + size * 0.75), fitMonoText(who.blurb, 17, room), 'm ink', 'font-size="17"')}
    ${bars}${[0, 6, 12, 18].map((h) => plateText(px(x + h * (room / 24)), 494, label(h), 'm mut', 'font-size="15"')).join('')}
    ${plateText(x, 520, fitMonoText(caption, 15, room), 'm mut', 'font-size="15"')}`;
  return plate({ width: W, height: H, theme: own, css, defs: `<clipPath id="ck-roof"><path d="M96 182L${FACE.x} 76L332 182z"/></clipPath>`, body, title: `${name}'s cuckoo clock: ${peak === null ? 'no commits yet' : `busiest at ${label(peak)}`}` });
}
