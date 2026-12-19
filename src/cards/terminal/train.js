import { displayWidth, fitDisplay, fitMonoText, inkOn, mixColor, monoTextWidth, plate, plateText } from '../../svg/plate.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, hexOr, inks, px } from '../variants.js';

const W = 840;
const H = 430;
const RAIL = 336;
const LOOP = 13;
const PASS = 8.6; // seconds until the last carriage has left
const LOCO_W = 236;
const GAP = 12;

const wheel = (cx, r, ink, hub) => `<g class="tr-wheel"><circle cx="${px(cx)}" cy="${RAIL - r}" r="${r}" fill="${ink}" stroke="${hub}" stroke-width="4"/><path d="M${px(cx - r + 4)} ${RAIL - r}h${r * 2 - 8}M${px(cx)} ${RAIL - r * 2 + 4}v${r * 2 - 8}" stroke="${hub}" stroke-width="3"/></g>`;

function locomotive(c) {
  const dark = c.step(0.14);
  const puffs = [0, 1, 2, 3].map((i) => `<circle class="tr-puff" cx="62" cy="162" r="17" fill="${c.step(0.72)}" style="animation-delay:${-i * 0.45}s"/>`).join('');
  // The resting puffs make a plume, so the still poster has steam too.
  return `${puffs}
    <g class="tr-bob">
      <path d="M44 214l6-38h24l6 38z" fill="${c.hot}"/><rect x="40" y="166" width="44" height="13" rx="3" fill="${c.text}"/>
      <rect x="26" y="210" width="140" height="74" rx="12" fill="${c.hot}"/><rect x="74" y="210" width="9" height="74" fill="${c.text}"/><rect x="126" y="210" width="9" height="74" fill="${c.text}"/>
      <path d="M96 210v-16a14 14 0 0 1 28 0v16z" fill="${c.text}"/>
      <rect x="150" y="168" width="80" height="116" rx="5" fill="${c.hot}"/><rect x="142" y="158" width="96" height="15" rx="4" fill="${c.text}"/><rect x="168" y="188" width="44" height="36" rx="4" fill="${dark}"/>
      <circle cx="190" cy="205" r="10" fill="${c.text}"/><path d="M178 224q12-16 24 0z" fill="${c.text}"/>
      <rect x="18" y="226" width="12" height="30" rx="3" fill="${c.text}"/><path d="M22 284h212v14H22l-18 30h-4z" fill="${c.text}"/>
    </g>
    ${wheel(62, 19, dark, c.text)}${wheel(112, 27, dark, c.text)}${wheel(176, 27, dark, c.text)}
    <rect class="tr-rod" x="108" y="${RAIL - 31}" width="72" height="7" rx="3.5" fill="${c.hot}"/>`;
}

function carriage(x, car, c, index) {
  const ink = inkOn(car.color);
  const size = 40;
  const name = fitDisplay(car.name, size, car.width - 36);
  return `<g transform="translate(${px(x)} 0)"><path d="M${-GAP - 4} 292h${GAP + 10}" stroke="${c.text}" stroke-width="7"/>
    <g class="tr-bob" style="animation-delay:${-0.11 * (index + 1)}s"><rect y="196" width="${car.width}" height="98" rx="8" fill="${car.color}"/><rect y="196" width="${car.width}" height="10" rx="5" fill="${mixColor(car.color, '#000000', 0.28)}"/><rect y="278" width="${car.width}" height="16" rx="4" fill="${mixColor(car.color, '#000000', 0.28)}"/>
    ${plateText(18, 246, name, 'd', `font-size="${size}" fill="${ink}"`)}${plateText(18, 269, fitMonoText(car.note, 18, car.width - 30), 'm', `font-size="18" fill="${ink}"`)}</g>
    ${wheel(36, 17, c.step(0.14), c.text)}${wheel(car.width - 36, 17, c.step(0.14), c.text)}</g>`;
}

/** Hills along the horizon are the weekly totals, oldest on the left. */
function hills(weeks, c) {
  const totals = weeks.map((w) => (w?.contributionDays || []).reduce((s, d) => s + (d?.contributionCount || 0), 0));
  const max = Math.max(1, ...totals);
  if (!totals.length) return '';
  const step = W / totals.length;
  const bars = totals.map((t, i) => `M${px(i * step)} ${RAIL}v${-px(8 + Math.sqrt(t / max) * 150)}h${px(step)}V${RAIL}z`).join('');
  return `<path d="${bars}" fill="${c.step(0.07)}"/>`;
}

/** `sl`, the classic punishment for mistyping `ls`: a steam train made of real languages. */
export function renderTrain(data, theme) {
  const c = inks(theme);
  const login = data?.login || 'developer';
  const calendar = data?.calendar || {};
  const langs = (Array.isArray(data?.topLanguages) ? data.topLanguages : []).slice(0, 5);
  const cars = langs.map((lang) => {
    const note = `${Number(lang.percentage || 0)}%`;
    const color = hexOr(lang.color, c.step(0.5));
    return { name: String(lang.name || 'Code').toUpperCase(), note, color, width: Math.round(Math.min(230, Math.max(128, displayWidth(String(lang.name || 'Code').toUpperCase(), 40) + 44))) };
  });
  cars.push({ name: `${count(data?.repositories)} REPOS`, note: 'end of train', color: c.step(0.82), width: Math.round(Math.min(230, displayWidth(`${count(data?.repositories)} REPOS`, 40) + 40)) });

  let x = LOCO_W + GAP;
  const train = cars.map((car, i) => { const svg = carriage(x, car, c, i); x += car.width + GAP; return svg; }).join('');
  const length = x;

  const prompt = fitMonoText(`${login}@github ~ $`, 19, 420);
  const typed = 44 + monoTextWidth(`${prompt} `, 19);
  const listing = [
    [count(calendar.totalContributions), 'contributions'], [count(data?.repositories), 'repositories'],
    [count(calendar.longestStreak), 'day best streak'], [langs[0]?.name ? String(langs[0].name).toUpperCase() : 'NONE YET', 'first language'],
  ].map(([value, label], i) => `<g class="tr-row" style="animation-delay:${px(i * 0.12)}s">${plateText(44 + (i % 2) * 390, 184 + Math.floor(i / 2) * 102, fitDisplay(value, 74, 350), `d ${i === 3 ? 'hot' : 'ink'}`, 'font-size="74"')}${plateText(46 + (i % 2) * 390, 208 + Math.floor(i / 2) * 102, label, 'm mut', 'font-size="18"')}</g>`).join('');

  const at = (s) => (s / LOOP) * 100;
  const css = `
.tr-train{transform:translateX(40px);animation:tr-run ${LOOP}s linear infinite}
${keyframes('tr-run', [[0, `transform:translateX(${W - 150}px)`], [at(PASS), `transform:translateX(${-length - 130}px)`], [100, `transform:translateX(${-length - 130}px)`]])}
.tr-wheel{transform-box:fill-box;transform-origin:center;animation:tr-spin .9s linear infinite}
@keyframes tr-spin{to{transform:rotate(-360deg)}}
.tr-rod{animation:tr-rod .9s linear infinite}
${keyframes('tr-rod', Array.from({ length: 9 }, (_, i) => [i * 12.5, `transform:translate(${px(-12 * Math.sin((i * Math.PI) / 4))}px,${px(12 * Math.cos((i * Math.PI) / 4) - 12)}px)`]))}
.tr-bob{animation:tr-bob .45s ease-in-out infinite alternate}@keyframes tr-bob{from{transform:translateY(0)}to{transform:translateY(-2.5px)}}
.tr-puff{transform-box:fill-box;transform-origin:center;animation:tr-puff 1.8s ease-out infinite}
.tr-puff:nth-of-type(1){transform:translate(14px,-18px)}.tr-puff:nth-of-type(2){transform:translate(48px,-34px) scale(1.3)}.tr-puff:nth-of-type(3){transform:translate(92px,-46px) scale(1.6);opacity:.6}.tr-puff:nth-of-type(4){transform:translate(144px,-52px) scale(1.9);opacity:.3}
@keyframes tr-puff{0%{transform:translate(0,0) scale(.45);opacity:1}70%{opacity:.75}100%{transform:translate(160px,-34px) scale(2);opacity:0}}
.tr-sl{animation:tr-sl ${LOOP}s step-end infinite}${keyframes('tr-sl', [[0, 'opacity:1'], [at(PASS), 'opacity:0'], [100, 'opacity:0']])}
.tr-ls{opacity:0;animation:tr-ls ${LOOP}s step-end infinite}${keyframes('tr-ls', [[0, 'opacity:0'], [at(PASS + 0.35), 'opacity:1'], [at(LOOP - 0.25), 'opacity:0']])}
.tr-row{opacity:0;animation:tr-row ${LOOP}s cubic-bezier(.2,.9,.3,1) infinite}${keyframes('tr-row', [[0, 'opacity:0;transform:translateY(26px)'], [at(PASS + 0.6), 'opacity:0;transform:translateY(26px)'], [at(PASS + 0.95), 'opacity:1;transform:none'], [at(LOOP - 0.85), 'opacity:1;transform:none'], [at(LOOP - 0.6), 'opacity:0;transform:none'], [100, 'opacity:0;transform:none']])}
.tr-caret{animation:tr-caret 1s step-end infinite}@keyframes tr-caret{50%{opacity:0}}`;

  const sleepers = Array.from({ length: 29 }, (_, i) => `M${6 + i * 29} ${RAIL + 9}h17`).join('');
  const body = `
    <rect width="${W}" height="46" fill="${c.step(0.09)}"/><circle cx="28" cy="23" r="7" fill="#ff5f56"/><circle cx="52" cy="23" r="7" fill="#ffbd2e"/><circle cx="76" cy="23" r="7" fill="#27c93f"/>
    ${plateText(W / 2, 29, fitMonoText(`${login}: ~`, 16, 400), 'm mut', 'font-size="16" text-anchor="middle"')}
    ${hills(Array.isArray(calendar.weeks) ? calendar.weeks : [], c)}
    <path d="M0 ${RAIL + 2}H${W}" stroke="${c.mut}" stroke-width="4"/><path d="${sleepers}" stroke="${c.step(0.28)}" stroke-width="8"/>
    ${listing}
    <g class="tr-train">${locomotive(c)}${train}</g>
    ${plateText(44, 88, prompt, 'm mut', 'font-size="19"')}
    ${plateText(typed, 88, 'sl', 'm hot tr-sl', 'font-size="19"')}${plateText(typed, 88, 'ls', 'm hot tr-ls', 'font-size="19"')}
    <rect class="tr-caret" x="${px(typed + 28)}" y="72" width="11" height="20" fill="${c.text}"/>
    ${plateText(44, 396, 'sl: you meant ls. Please wait for the train.', 'm mut tr-sl', 'font-size="17"')}${plateText(44, 396, 'total, last 12 months', 'm mut tr-ls', 'font-size="17"')}`;

  return plate({ width: W, height: H, theme, css, body, title: `${data?.name || login}: a steam train of ${langs.map((l) => l.name).join(', ') || 'no languages yet'}` });
}
