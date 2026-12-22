import { displaySize, fitDisplay, fitMonoText, inkOn, mixColor, plate, plateText } from '../../svg/plate.js';
import { count, hexOr, inks, ownTheme, px } from '../variants.js';
import { keyframes } from './signature/motion.js';

const OWN = { bg: '#2F7DF6', text: '#FFF8E7', secondaryText: '#D3E5FF', accent: '#FFD23F', cardBg: '#2F7DF6', barBg: '#1F62CE' };
const W = 840;
const H = 580;
const INK = '#131A3A';
const MAX_STAGES = 6;
const X = 432; // the rocket's centre line
const R = 48;
const NOSE = 26;
const TOP = 142; // where the capsule ends and the stages begin
const FUEL = 318;
const THIN = 27;
const BURN = 1.3;
const LAUNCH = 1.1;

const percent = (n) => (n < 0.1 ? '<0.1%' : `${n >= 10 ? Math.round(n) : Math.round(n * 10) / 10}%`);

/** A rocket with a stage per language, as long as its share. The biggest burns first and falls away first. */
export function renderRocket(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const name = String(options.name || data?.name || data?.login || options.username || 'Developer');
  const hidden = new Set(String(options.hide || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean));
  const all = (Array.isArray(data?.languages) ? data.languages : []).filter((l) => l && l.size > 0 && !hidden.has(String(l.name).toLowerCase())).sort((a, b) => b.size - a.size);
  const bytes = all.reduce((s, l) => s + l.size, 0);
  const shown = all.length > MAX_STAGES ? all.slice(0, MAX_STAGES - 1) : all;
  const rest = all.slice(shown.length);
  const stages = shown.map((l) => ({ name: String(l.name || 'Code'), color: hexOr(l.color, '#9AA0B4'), size: l.size }));
  if (rest.length) stages.push({ name: `${rest.length} more`, color: '#E8ECF7', size: rest.reduce((s, l) => s + l.size, 0) });
  const spare = FUEL - THIN * stages.length;
  let y = TOP + (stages.length ? FUEL : 0);
  stages.forEach((s) => { s.share = (s.size / bytes) * 100; s.h = Math.round(THIN + (s.size / bytes) * spare); y -= s.h; s.y = y; });

  const loop = px(LAUNCH + Math.max(1, stages.length) * BURN + 2.4);
  const at = (s) => (s / loop) * 100;
  const cut = (i) => LAUNCH + (i + 1) * BURN; // when stage i runs dry
  const end = loop - 0.35;

  let css = `
.rk-sky{opacity:0;animation:rk-sky ${loop}s linear infinite}${keyframes('rk-sky', [[0, 'opacity:0'], [at(LAUNCH), 'opacity:0'], [at(LAUNCH + stages.length * BURN * 0.8 + 0.5), 'opacity:1'], [at(end), 'opacity:1'], [100, 'opacity:0']])}
.rk-pad{animation:rk-pad ${loop}s ease-in infinite}${keyframes('rk-pad', [[0, 'transform:none'], [at(LAUNCH), 'transform:none'], [at(LAUNCH + 1.5), 'transform:translateY(420px)'], [at(end), 'transform:translateY(420px)'], [at(end + 0.02), 'transform:none'], [100, 'transform:none']])}
.rk-cl{transform:translateY(-700px);animation:rk-cl ${loop}s linear infinite}${keyframes('rk-cl', [[0, 'transform:translateY(-300px)'], [at(LAUNCH), 'transform:translateY(-300px)'], [at(LAUNCH + 3), 'transform:translateY(760px)'], [100, 'transform:translateY(760px)']])}
.rk-body{animation:rk-shake .16s linear infinite}@keyframes rk-shake{0%,100%{transform:translateX(-1.2px)}50%{transform:translateX(1.2px)}}
.rk-fl{transform-box:fill-box;transform-origin:50% 0;animation:rk-fl .17s linear infinite alternate}@keyframes rk-fl{from{transform:scale(1,.82)}to{transform:scale(.9,1.12)}}
.rk-st{animation:rk-st 2.4s linear infinite}@keyframes rk-st{from{transform:translateY(-580px)}to{transform:none}}
.rk-cap{animation:rk-cap ${loop}s ease-in-out infinite}${keyframes('rk-cap', [[0, 'transform:none'], [at(cut(stages.length - 1)), 'transform:none'], [at(cut(stages.length - 1) + 1.2), `transform:translateY(${stages.length ? 96 : 0}px)`], [at(end), `transform:translateY(${stages.length ? 112 : 0}px)`], [100, 'transform:none']])}`;

  const flame = (top) => `<g class="rk-fl"><path d="M${X - 27} ${top}q-9 46 27 92q36 -46 27 -92z" fill="#FF7A1A"/><path d="M${X - 15} ${top}q-6 28 15 58q21 -30 15 -58z" fill="#FFE27A"/></g>`;
  // Names are nudged apart, so that a row of thin stages stays readable.
  const rows = [];
  [...stages].reverse().forEach((s, i) => { rows.push(Math.max(s.y + s.h / 2 + 10, i ? rows[i - 1] + 44 : 0)); });
  for (let i = rows.length - 1, floor = 490; i >= 0; i--, floor -= 44) rows[i] = Math.min(rows[i], floor);

  const stack = [];
  const list = [];
  stages.forEach((s, i) => {
    const t = cut(i);
    const lit = i ? cut(i - 1) + 0.18 : 0.35;
    const bottom = s.y + s.h;
    const dark = mixColor(s.color, '#000000', 0.28);
    css += `
.rk-s${i}{transform-box:fill-box;transform-origin:center;animation:rk-s${i} ${loop}s linear infinite}${keyframes(`rk-s${i}`, [[0, 'transform:none'], [at(t), 'transform:none'], [at(t + 0.35), `transform:translate(${i % 2 ? 14 : -14}px,46px) rotate(${i % 2 ? 9 : -9}deg)`], [at(t + 1.25), `transform:translate(${i % 2 ? 150 : -150}px,680px) rotate(${i % 2 ? 105 : -105}deg)`], [at(end), `transform:translate(${i % 2 ? 150 : -150}px,680px) rotate(${i % 2 ? 105 : -105}deg)`], [at(end + 0.02), 'transform:none'], [100, 'transform:none']])}
.rk-f${i}{opacity:${i ? 0 : 1};animation:rk-f${i} ${loop}s step-end infinite}${keyframes(`rk-f${i}`, [[0, 'opacity:0'], [at(lit), 'opacity:1'], [at(t - 0.04), 'opacity:0'], [100, 'opacity:0']])}
.rk-n${i}{animation:rk-n${i} ${loop}s linear infinite}${keyframes(`rk-n${i}`, [[0, 'opacity:1'], [at(t), 'opacity:1'], [at(t + 0.3), 'opacity:.42'], [at(end), 'opacity:.42'], [100, 'opacity:1']])}`;
    const fins = i ? '' : `<path d="M${X - R} ${bottom - 62}L${X - R - 34} ${bottom + 6}V${bottom + 18}L${X - R} ${bottom - 4}zM${X + R} ${bottom - 62}L${X + R + 34} ${bottom + 6}V${bottom + 18}L${X + R} ${bottom - 4}z" fill="${c.hot}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
    stack.unshift(`<g class="rk-f${i}">${flame(bottom + 11)}</g><g class="rk-s${i}">${fins}<path d="M${X - 23} ${bottom}h46l7 13h-60z" fill="#5B6382" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><rect x="${X - R}" y="${s.y}" width="${R * 2}" height="${s.h}" fill="${s.color}" stroke="${INK}" stroke-width="5"/><path d="M${X + R - 19} ${s.y + 3}h16v${s.h - 6}h-16z" fill="${dark}"/><path d="M${X - R + 13} ${s.y + 7}v${s.h - 14}" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="6"/>${s.h > 58 ? plateText(X - 3, px(s.y + s.h / 2 + 13), String(i + 1), 'd', `font-size="38" text-anchor="middle" fill="${inkOn(s.color)}"`) : ''}</g>`);
    const rowY = rows[stages.length - 1 - i];
    list.push(`<g class="rk-n${i}"><path d="M${X + R + 9} ${px(s.y + s.h / 2)}H524L546 ${px(rowY - 9)}H560" stroke="${c.mut}" stroke-width="3" stroke-linejoin="round"/><rect x="568" y="${px(rowY - 21)}" width="13" height="22" rx="3" fill="${s.color}" stroke="${INK}" stroke-width="3"/>${plateText(592, px(rowY), fitDisplay(s.name, 30, 148), 'd ink', 'font-size="30"')}${plateText(W - 26, px(rowY), percent(s.share), 'd hot', 'font-size="30" text-anchor="end"')}</g>`);
  });

  // With no stages the capsule waits on the pad.
  const capsule = `<g${stages.length ? '' : ' transform="translate(0 386)"'}><g class="rk-cap"><path d="M${X} ${NOSE}q-49 42 -49 ${TOP - NOSE}h98q0 -74 -49 -${TOP - NOSE}z" fill="#FFF8E7" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M${X} ${NOSE}q-20 17 -32 42h64q-12 -25 -32 -42z" fill="${c.hot}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="${X}" cy="102" r="25" fill="#7FD4F5" stroke="${INK}" stroke-width="6"/><circle cx="${X}" cy="106" r="14" fill="#F2B88A"/><path d="M${X - 15} 104q0 -17 15 -17t15 17q-14 -7 -30 0z" fill="${INK}"/><path d="M${X - 5} 107v3M${X + 5} 107v3" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><path d="M${X - 5} 114q5 4 10 0" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/></g></g>`;
  const stars = Array.from({ length: 46 }, (_, i) => `M${(i * 179) % W} ${(i * 263) % H}h.1M${(i * 179) % W} ${((i * 263) % H) + H}h.1`).join('');
  const cloud = (x, cy, k) => `<path transform="translate(${x} ${cy}) scale(${k})" d="M0 0q4 -34 40 -28q20 -32 56 -12q40 -8 40 40z" fill="#FFFFFF" fill-opacity=".3"/>`;
  const puffs = [330, 372, 412, 456, 500, 540].map((x, i) => `<circle cx="${x}" cy="${536 - (i % 2) * 9}" r="${24 + (i % 3) * 5}" fill="#FFFFFF" fill-opacity=".9"/>`).join('');
  const pad = `<g class="rk-pad"><path d="M0 540H${W}V${H + 6}H0z" fill="#3FA35B"/><path d="M322 528h220v26H322z" fill="#5B6382" stroke="${INK}" stroke-width="5"/><path d="M340 528V236M364 528V236M340 250l24 34l-24 34l24 34l-24 34l24 34l-24 34l24 34M364 262h18M364 402h18" stroke="${INK}" stroke-width="5"/>${puffs}</g>`;

  const title = stages.length ? 'LIFTOFF' : 'ON THE PAD';
  const size = displaySize(title, 290, 104);
  const lines = stages.length ? [`${count(all.length)} language${all.length === 1 ? '' : 's'} carry`.replace(/^1 (.*) carry$/, '1 $1 carries'), `${fitMonoText(name, 17, 280)}.`, 'Biggest burns first.'] : ['No code to burn yet.', 'Push some to a public', 'repository to launch.'];
  const body = `
    <rect class="rk-sky" width="${W}" height="${H}" fill="#0B1030"/><g class="rk-sky"><path class="rk-st" d="${stars}" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/></g>
    <g class="rk-cl">${cloud(60, 380, 1)}${cloud(620, 220, 1.2)}${cloud(250, 90, 0.8)}</g>
    ${pad}<g class="rk-body">${stack.join('')}${capsule}</g>${list.join('')}
    ${plateText(28, px(30 + size * 0.75), title, 'd ink', `font-size="${size}"`)}${lines.map((l, i) => plateText(30, px(62 + size * 0.75 + i * 24), fitMonoText(l, 17, 300), 'm ink', 'font-size="17"')).join('')}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${name}'s languages as the stages of a rocket: ${stages.map((s) => `${s.name} ${percent(s.share)}`).join(', ') || 'none yet'}` });
}
