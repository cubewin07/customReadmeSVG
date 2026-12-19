import { displayWidth, fitDisplay, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { signatureFacts } from '../plates/signature/facts.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#0F5C55', text: '#FFF4D9', secondaryText: '#A8D3C2', accent: '#F2542D', cardBg: '#0F5C55', barBg: '#15756C' };
const W = 840;
const H = 470;
const SPIN = 4;
const ROW = 150;
const GOLD = '#F5B82E';

/** The numbers worth pulling the lever for, biggest last so the jackpot is the finale. */
function prizes(facts, data) {
  const all = [
    ['pull requests', facts.pullRequests], ['day best streak', facts.maxStreak], ['active days', facts.activeDays],
    ['issues', data?.issues ?? 0], ['commits', facts.commits],
  ].filter(([, value]) => value > 0).slice(0, 5);
  const picked = all.sort((a, b) => a[1] - b[1]).slice(-2);
  return [...picked, ['contributions', facts.total]];
}

/** A one-armed bandit that always pays: the reels can only stop on real numbers. */
export function renderSlots(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const rounds = prizes(facts, data);
  const loop = rounds.length * SPIN;
  const at = (s) => (s / loop) * 100;
  const reels = Math.min(8, Math.max(4, ...rounds.map(([, v]) => String(Math.round(v)).length)));
  const reelW = Math.min(112, 520 / reels);
  const x0 = 60 + (556 - reels * reelW) / 2;
  const size = Math.round(Math.min(142, reelW * 1.62));

  // Every reel is one strip: a blank star, then the digits twice so a spin has somewhere to travel.
  const symbols = ['*', ...'0123456789', '*', ...'0123456789'];
  const star = (y) => `<path transform="translate(${px(reelW / 2)} ${y}) scale(${px(reelW / 10) / 10})" d="M0 -42L12 -14L42 -12L19 8L27 38L0 21L-27 38L-19 8L-42 -12L-12 -14z" fill="${GOLD}" stroke="#7A4A00" stroke-width="5"/>`;
  const strip = symbols.map((s, i) => (s === '*' ? star(i * ROW + ROW / 2) : plateText(px(reelW / 2), px(i * ROW + ROW / 2 + size * 0.355), s, 'd', `font-size="${size}" text-anchor="middle" fill="#1C1A17"`))).join('');
  const rowOf = (value, reel, late) => {
    const text = String(Math.round(value)).slice(0, reels).padStart(reels, '*');
    const base = text[reel] === '*' ? 0 : Number(text[reel]) + 1;
    return base + (late ? 11 : 0);
  };
  const y = (row) => `transform:translateY(${px(-row * ROW)}px)`;

  let css = '';
  const windows = Array.from({ length: reels }, (_, r) => {
    const stops = [];
    rounds.forEach(([, value], k) => {
      const t = k * SPIN;
      const prev = rounds[(k + rounds.length - 1) % rounds.length][1];
      const land = t + 1.05 + r * 0.17;
      const target = rowOf(value, r, false);
      stops.push([at(t), y(rowOf(prev, r, false))], [at(t + 0.2), y(rowOf(prev, r, false))], [at(t + 0.36), y(rowOf(prev, r, false) + 0.25)]);
      // Three fast turns upward, then an overshoot and a settle on the real digit.
      for (let turn = 0; turn < 3; turn++) {
        const from = t + 0.4 + ((land - t - 0.4) * turn) / 3;
        const to = t + 0.4 + ((land - t - 0.4) * (turn + 1)) / 3;
        stops.push([at(from + 0.004), y(turn ? 21 : rowOf(prev, r, true))], [at(to), y(turn === 2 ? target - 0.16 < 0 ? 0 : target - 0.16 : 10)]);
      }
      stops.push([at(land + 0.12), y(target + 0.07)], [at(land + 0.22), y(target)]);
    });
    stops.push([100, y(rowOf(rounds[rounds.length - 1][1], r, false))]);
    css += `.sl-r${r}{${y(rowOf(facts.total, r, false))};animation:sl-r${r} ${loop}s linear infinite}${keyframes(`sl-r${r}`, stops)}`;
    const x = px(x0 + r * reelW);
    return `<g transform="translate(${x} 166)"><rect x="3" width="${px(reelW - 6)}" height="${ROW}" fill="#FFF8E7"/><svg x="3" width="${px(reelW - 6)}" height="${ROW}" viewBox="3 0 ${px(reelW - 6)} ${ROW}" overflow="hidden"><g class="sl-r${r}">${strip}</g></svg><path d="M3 0h${px(reelW - 6)}v12h${px(6 - reelW)}zM3 ${ROW - 12}h${px(reelW - 6)}v12h${px(6 - reelW)}z" fill="#1C1A17" fill-opacity=".16"/></g>`;
  }).join('');

  const labels = rounds.map(([label], k) => {
    const on = k * SPIN + 1.1 + reels * 0.17;
    const off = k === rounds.length - 1 ? loop - 0.05 : (k + 1) * SPIN + 0.3;
    css += `.sl-n${k}{opacity:${k === rounds.length - 1 ? 1 : 0};transform-box:fill-box;transform-origin:center;animation:sl-n${k} ${loop}s linear infinite}${keyframes(`sl-n${k}`, [[0, 'opacity:0;transform:scale(.6)'], [at(on), 'opacity:0;transform:scale(.6)'], [at(on + 0.12), 'opacity:1;transform:scale(1.12)'], [at(on + 0.24), 'opacity:1;transform:scale(1)'], [at(off - 0.1), 'opacity:1;transform:scale(1)'], [at(off), 'opacity:0;transform:scale(1)'], [100, 'opacity:0;transform:scale(.6)']])}`;
    return `<g class="sl-n${k}">${plateText(338, 388, fitDisplay(label.toUpperCase(), 52, 500), 'd', 'font-size="52" text-anchor="middle" fill="#1C1A17"')}</g>`;
  }).join('');

  const lever = [];
  for (let k = 0; k < rounds.length; k++) { const t = k * SPIN; lever.push([at(t), 'transform:scaleY(1)'], [at(t + 0.24), 'transform:scaleY(-.62)'], [at(t + 0.36), 'transform:scaleY(-.62)'], [at(t + 0.66), 'transform:scaleY(1.06)'], [at(t + 0.8), 'transform:scaleY(1)']); }
  lever.push([100, 'transform:scaleY(1)']);
  const knob = [];
  for (let k = 0; k < rounds.length; k++) { const t = k * SPIN; knob.push([at(t), 'transform:translateY(0)'], [at(t + 0.24), 'transform:translateY(219px)'], [at(t + 0.36), 'transform:translateY(219px)'], [at(t + 0.66), 'transform:translateY(-8px)'], [at(t + 0.8), 'transform:translateY(0)']); }
  knob.push([100, 'transform:translateY(0)']);

  // Tokens only pour on the last pull.
  const win = (rounds.length - 1) * SPIN + 1.15 + reels * 0.17;
  const tokens = facts.total > 0 ? Array.from({ length: 16 }, (_, i) => {
    const x = 654 + ((i * 53) % 150);
    const pile = 440 - Math.floor(i / 5) * 15;
    const t = win + 0.05 + i * 0.07;
    css += `.sl-c${i}{animation:sl-c${i} ${loop}s linear infinite}${keyframes(`sl-c${i}`, [[0, 'transform:translate(-70px,-60px);opacity:0'], [at(t), 'transform:translate(-70px,-60px);opacity:0'], [at(t + 0.01), 'transform:translate(-70px,-60px);opacity:1'], [at(t + 0.16), 'transform:translate(-34px,-92px);opacity:1'], [at(t + 0.4), 'transform:translate(0,0);opacity:1'], [at(t + 0.5), 'transform:translate(0,-12px);opacity:1'], [at(t + 0.6), 'transform:translate(0,0);opacity:1'], [at(loop - 0.35), 'transform:translate(0,0);opacity:1'], [at(loop - 0.12), 'transform:translate(0,46px);opacity:0'], [100, 'transform:translate(-70px,-60px);opacity:0']])}`;
    return `<g class="sl-c${i}"><ellipse cx="${x}" cy="${pile}" rx="25" ry="10" fill="#8A5A00"/><ellipse cx="${x}" cy="${pile - 6}" rx="25" ry="10" fill="${GOLD}" stroke="#8A5A00" stroke-width="2.5"/></g>`;
  }).join('') : '';

  const bulbs = Array.from({ length: 19 }, (_, i) => `<circle class="sl-b" style="animation-delay:${i % 2 ? -0.4 : 0}s" cx="${56 + i * 31.3}" cy="122" r="8"/>`).join('');
  css += `
.sl-arm{transform-origin:0 296px;animation:sl-arm ${loop}s ease-in-out infinite}${keyframes('sl-arm', lever)}
.sl-knob{animation:sl-knob ${loop}s ease-in-out infinite}${keyframes('sl-knob', knob)}
.sl-b{fill:#FFF3C4;animation:sl-b .8s step-end infinite}@keyframes sl-b{0%{fill:#FFF3C4}50%{fill:#B5651D}}
.sl-jp{animation:sl-jp ${loop}s linear infinite;transform-box:fill-box;transform-origin:center}${keyframes('sl-jp', [[0, 'opacity:0;transform:scale(.4) rotate(-9deg)'], [at(win), 'opacity:0;transform:scale(.4) rotate(-9deg)'], [at(win + 0.16), 'opacity:1;transform:scale(1.15) rotate(7deg)'], [at(win + 0.3), 'opacity:1;transform:scale(1) rotate(4deg)'], [at(loop - 0.35), 'opacity:1;transform:scale(1) rotate(4deg)'], [at(loop - 0.15), 'opacity:0;transform:scale(.8) rotate(4deg)'], [100, 'opacity:0;transform:scale(.4) rotate(-9deg)']])}.sl-jp{transform:rotate(4deg)}`;
  css += keyframes('sl-shake', [[0, 'transform:none'], [at(win), 'transform:none'], [at(win + 0.06), 'transform:translate(-4px,2px)'], [at(win + 0.12), 'transform:translate(4px,-2px)'], [at(win + 0.18), 'transform:translate(-3px,1px)'], [at(win + 0.26), 'transform:none'], [100, 'transform:none']]) + `.sl-all{animation:sl-shake ${loop}s linear infinite}`;

  const body = `
    <rect y="446" width="${W}" height="24" fill="${mixColor(c.bg, '#000000', 0.3)}"/>
    <g class="sl-all">
      <path d="M100 98Q338 -44 576 98z" fill="${GOLD}"/>${plateText(338, 86, fitDisplay(facts.name, 52, 300), 'd', 'font-size="52" text-anchor="middle" fill="#1C1A17"')}
      <rect x="30" y="98" width="616" height="352" rx="30" fill="${c.hot}"/><rect x="30" y="98" width="616" height="48" rx="24" fill="${mixColor(c.hot, '#000000', 0.28)}"/>${bulbs}
      <rect x="${px(x0 - 14)}" y="152" width="${px(reels * reelW + 28)}" height="${ROW + 28}" rx="12" fill="#1C1A17"/>${windows}
      <path d="M${px(x0 - 12)} ${166 + ROW / 2 - 12}l20 12l-20 12zM${px(x0 + reels * reelW + 12)} ${166 + ROW / 2 - 12}l-20 12l20 12z" fill="${GOLD}"/>
      <rect x="76" y="340" width="524" height="64" rx="8" fill="#FFF8E7"/>${labels}
      ${plateText(338, 434, fitMonoText(facts.range ? `paid out ${facts.range.toLowerCase()}` : 'insert a commit to play', 17, 520), 'm', `font-size="17" text-anchor="middle" fill="#FFF8E7"`)}
      <rect x="646" y="262" width="34" height="68" rx="8" fill="#1C1A17"/>
      <g class="sl-arm"><path d="M674 296L712 168" stroke="#D9D2C0" stroke-width="15" stroke-linecap="round"/></g><g class="sl-knob"><circle cx="713" cy="160" r="28" fill="${GOLD}" stroke="#1C1A17" stroke-width="5"/></g>
    </g>
    ${tokens}
    ${facts.total > 0 ? `<g transform="translate(738 62)"><g class="sl-jp"><rect x="-84" y="-34" width="168" height="62" fill="${c.hot}" stroke="${c.text}" stroke-width="5"/>${plateText(0, 14, 'JACKPOT', 'd', `font-size="${Math.round(Math.min(44, (140 / displayWidth('JACKPOT', 100)) * 100))}" text-anchor="middle" fill="${'#FFF8E7'}"`)}</g></g>` : ''}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${facts.fullName}'s slot machine: ${rounds.map(([label, value]) => `${count(value)} ${label}`).join(', ')}` });
}
