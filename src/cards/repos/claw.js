import { displaySize, fitDisplay, fitMonoText, inkOn, mixColor, plate, plateText } from '../../svg/plate.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, firstName, hexOr, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#FF8FB8', text: '#2B0F2E', secondaryText: '#7A2B57', accent: '#5B2BD9', cardBg: '#FF8FB8', barBg: '#F277A6' };
const W = 840;
const H = 500;
const LOOP = 11;
const INK = '#2B0F2E';
const HOME = 104; // the claw waits over the chute
const HIGH = 148;
const PRIZE = [272, 262];
const PILE = [[204, 268], [340, 268], [170, 322], [238, 324], [306, 322], [374, 324]];
const BIN = [112, 424];

/** A stuffed toy in the language's colour. Ears and mouths take turns, so a pile looks like a pile. */
function toy(repo, i, r = 36) {
  const color = hexOr(repo.primaryLanguage?.color, '#9AA0B4');
  const shade = mixColor(color, '#000000', 0.25);
  const ink = inkOn(color);
  const ears = [
    `<path d="M${-r * 0.86} ${-r * 0.4}L${-r * 0.74} ${-r * 1.24}L${-r * 0.16} ${-r * 0.9}zM${r * 0.86} ${-r * 0.4}L${r * 0.74} ${-r * 1.24}L${r * 0.16} ${-r * 0.9}z" fill="${color}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`,
    `<circle cx="${-r * 0.68}" cy="${-r * 0.74}" r="${r * 0.36}" fill="${shade}" stroke="${INK}" stroke-width="3.5"/><circle cx="${r * 0.68}" cy="${-r * 0.74}" r="${r * 0.36}" fill="${shade}" stroke="${INK}" stroke-width="3.5"/>`,
    `<ellipse cx="${-r * 0.4}" cy="${-r * 1.12}" rx="${r * 0.21}" ry="${r * 0.52}" fill="${color}" stroke="${INK}" stroke-width="3.5"/><ellipse cx="${r * 0.4}" cy="${-r * 1.12}" rx="${r * 0.21}" ry="${r * 0.52}" fill="${color}" stroke="${INK}" stroke-width="3.5"/>`,
  ][i % 3].replace(/-?\d+\.\d+/g, (v) => px(Number(v)));
  const mouth = i % 2 ? 'M-6 8q6 8 12 0' : 'M-8 7q4 6 8 0q4 6 8 0';
  return `${ears}<circle r="${r}" fill="${color}" stroke="${INK}" stroke-width="3.5"/><ellipse cy="${px(r * 0.52)}" rx="${px(r * 0.5)}" ry="${px(r * 0.32)}" fill="#FFFFFF" fill-opacity=".3"/><circle cx="-12" cy="-4" r="4.5" fill="${ink}"/><circle cx="12" cy="-4" r="4.5" fill="${ink}"/><path d="${mouth}" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`;
}

/** A claw machine full of repositories. It always goes for the one pushed to last. */
export function renderClaw(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const stock = (Array.isArray(data?.repos) ? data.repos : []).filter((r) => r && !r.isPrivate);
  const pushed = (r) => Date.parse(r.pushedAt || r.updatedAt || '') || 0;
  const ranked = [...stock].sort((a, b) => pushed(b) - pushed(a)).slice(0, PILE.length + 1);
  const [prize, ...others] = ranked;
  const at = (s) => (s / LOOP) * 100;
  const move = (x, y) => `transform:translate(${x}px,${y}px)`;
  const [tx, ty] = PRIZE;
  const grab = ty - 50;
  const low = 352; // out of sight behind the front of the chute

  const css = `
.cw-claw{${move(HOME, HIGH)};animation:cw-claw ${LOOP}s ease-in-out infinite}${keyframes('cw-claw', [[0, move(HOME, HIGH)], [at(0.5), move(HOME, HIGH)], [at(1.9), move(tx + 10, HIGH)], [at(2.2), move(tx, HIGH)], [at(3.2), move(tx, grab)], [at(3.7), move(tx, grab)], [at(4.7), move(tx, HIGH)], [at(5), move(tx, HIGH)], [at(6.4), move(HOME, HIGH)], [100, move(HOME, HIGH)]])}
.cw-toy{${move(HOME, low)};opacity:0;animation:cw-toy ${LOOP}s ease-in-out infinite}${keyframes('cw-toy', [[0, `${move(tx, ty)};opacity:1`], [at(3.7), `${move(tx, ty)};opacity:1`], [at(4.7), `${move(tx, HIGH + 50)};opacity:1`], [at(5), `${move(tx, HIGH + 50)};opacity:1`], [at(6.4), `${move(HOME, HIGH + 50)};opacity:1`], [at(6.7), `${move(HOME, HIGH + 50)};opacity:1;animation-timing-function:ease-in`], [at(7.1), `${move(HOME, low)};opacity:1`], [at(7.12), `${move(HOME, low)};opacity:0`], [at(LOOP - 0.4), `${move(tx, ty)};opacity:0`], [100, `${move(tx, ty)};opacity:1`]])}
.cw-l{animation:cw-l ${LOOP}s linear infinite}.cw-r{animation:cw-r ${LOOP}s linear infinite}${['l', 'r'].map((side) => { const open = `transform:rotate(${side === 'l' ? 20 : -20}deg)`; return keyframes(`cw-${side}`, [[0, open], [at(3.3), open], [at(3.6), 'transform:none'], [at(6.5), 'transform:none'], [at(6.7), open], [100, open]]); }).join('')}
.cw-won{animation:cw-won ${LOOP}s linear infinite}${keyframes('cw-won', [[0, 'opacity:0;transform:translateY(-50px)'], [at(7.2), 'opacity:0;transform:translateY(-50px)'], [at(7.25), 'opacity:1;transform:translateY(-50px)'], [at(7.45), 'opacity:1;transform:none'], [at(7.58), 'opacity:1;transform:translateY(-9px)'], [at(7.7), 'opacity:1;transform:none'], [at(LOOP - 0.4), 'opacity:1;transform:none'], [at(LOOP - 0.2), 'opacity:0;transform:none'], [100, 'opacity:0;transform:translateY(-50px)']])}
.cw-name{transform-box:fill-box;transform-origin:0 50%;animation:cw-name ${LOOP}s linear infinite}${keyframes('cw-name', [[0, 'opacity:0;transform:scale(.7)'], [at(7.4), 'opacity:0;transform:scale(.7)'], [at(7.6), 'opacity:1;transform:scale(1.06)'], [at(7.75), 'opacity:1;transform:none'], [at(LOOP - 0.4), 'opacity:1;transform:none'], [at(LOOP - 0.15), 'opacity:0;transform:none'], [100, 'opacity:0;transform:scale(.7)']])}
.cw-try{opacity:0;animation:cw-try ${LOOP}s step-end infinite}${keyframes('cw-try', [[0, 'opacity:1'], [at(7.4), 'opacity:0'], [at(LOOP - 0.1), 'opacity:1'], [100, 'opacity:1']])}
.cw-bulb{animation:cw-bulb 1s step-end infinite}@keyframes cw-bulb{0%{opacity:1}50%{opacity:.3}}`;

  const pile = others.map((repo, i) => `<g transform="translate(${PILE[i][0]} ${PILE[i][1]}) rotate(${[-9, 8, 6, -5, 10, -8][i]})">${toy(repo, i + 1)}</g>`).join('');
  const bulbs = Array.from({ length: 13 }, (_, i) => `<circle class="cw-bulb" cx="${64 + i * 29.3}" cy="88" r="5" fill="#FFE45C" style="animation-delay:${i % 2 ? -0.5 : 0}s"/>`).join('');
  const finger = (side) => `<g transform="translate(${side * 13} 14)"><g class="cw-${side < 0 ? 'l' : 'r'}"><path d="M0 0L${side * 27} 22L${side * 21} 52L${side * 9} 58" stroke="${INK}" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/><path d="M0 0L${side * 27} 22L${side * 21} 52L${side * 9} 58" stroke="#DDE3EA" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/></g></g>`;

  const x0 = 484;
  let panel;
  if (prize) {
    const name = String(prize.name || 'repo').toUpperCase();
    const size = Math.max(30, displaySize(name, 326, 74));
    const stars = Number(prize.stargazerCount) || 0;
    const facts = `${prize.primaryLanguage?.name || 'No language'}, ${count(stars)} ${stars === 1 ? 'star' : 'stars'}`;
    const rows = others.slice(0, 6).map((r, i) => `<circle cx="${x0 + 8}" cy="${288 + i * 31}" r="8" fill="${hexOr(r.primaryLanguage?.color, '#9AA0B4')}" stroke="${INK}" stroke-width="2.5"/>${plateText(x0 + 28, 296 + i * 31, fitDisplay(String(r.name || 'repo'), 23, 296), 'd ink', 'font-size="23"')}`).join('');
    panel = `<g class="cw-name">${plateText(x0, 62, 'GOTCHA!', 'd hot', 'font-size="50"')}${plateText(x0 - 1, px(76 + size * 0.8), fitDisplay(name, size, 326), 'd ink', `font-size="${size}"`)}${plateText(x0, px(104 + size * 0.8), fitMonoText(facts, 18, 326), 'm ink', 'font-size="18"')}${plateText(x0, px(130 + size * 0.8), 'Freshest push in the machine.', 'm mut', 'font-size="16"')}</g>
      <g class="cw-try">${plateText(x0, 104, 'WAIT FOR IT', 'd ink', `font-size="${displaySize('WAIT FOR IT', 326, 82)}"`)}${plateText(x0, 136, 'It goes for the newest push.', 'm mut', 'font-size="17"')}</g>
      ${others.length ? `${plateText(x0, 258, 'Still in the machine', 'm mut', 'font-size="17"')}${rows}` : ''}`;
  } else {
    panel = `${plateText(x0, 110, 'EMPTY PIT', 'd ink', 'font-size="80"')}${plateText(x0, 144, 'Add a public repo to play.', 'm mut', 'font-size="17"')}`;
  }
  const owner = firstName(options.name || data?.name || options.username || 'Developer').toUpperCase();
  const sign = `${owner}'S REPO CLAW`;
  const body = `
    <rect y="470" width="${W}" height="30" fill="${mixColor(c.bg, c.text, 0.2)}"/>
    <rect x="58" y="462" width="44" height="16" fill="${INK}"/><rect x="378" y="462" width="44" height="16" fill="${INK}"/>
    <rect x="36" y="22" width="408" height="446" rx="18" fill="${c.hot}" stroke="${INK}" stroke-width="6"/>
    ${plateText(240, 68, fitDisplay(sign, displaySize(sign, 360, 42), 372), 'd', `font-size="${displaySize(sign, 360, 42)}" text-anchor="middle" fill="${inkOn(c.hot)}"`)}${bulbs}
    <rect x="58" y="102" width="364" height="260" rx="6" fill="#D9F3FF" stroke="${INK}" stroke-width="5"/>
    <path d="M61 116H419" stroke="${INK}" stroke-width="9"/>
    <g clip-path="url(#cw-glass)">
      ${pile}
      ${prize ? `<g class="cw-toy">${toy(prize, 0)}</g>` : ''}
      <g class="cw-claw"><path d="M0 -140V0" stroke="${INK}" stroke-width="6"/>${finger(-1)}${finger(1)}<rect x="-21" y="-10" width="42" height="28" rx="7" fill="#F2F5F8" stroke="${INK}" stroke-width="4.5"/></g>
      <path d="M148 262V362" stroke="${INK}" stroke-width="5"/><rect x="58" y="312" width="90" height="52" fill="${mixColor(c.hot, '#FFFFFF', 0.25)}" stroke="${INK}" stroke-width="5"/><path d="M103 324v20m-9 -9l9 10l9 -10" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
      <path d="M176 102L116 362M206 102L150 340" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="9"/>
    </g>
    <rect x="58" y="376" width="108" height="80" rx="8" fill="${INK}"/>
    ${prize ? `<g transform="translate(${BIN[0]} ${BIN[1]})"><g class="cw-won">${toy(prize, 0, 30)}</g></g>` : ''}
    <rect x="190" y="378" width="232" height="26" rx="6" fill="${mixColor(c.hot, '#000000', 0.35)}"/><path d="M250 390V432" stroke="${INK}" stroke-width="9"/><circle cx="250" cy="384" r="15" fill="#FF4242" stroke="${INK}" stroke-width="4.5"/><rect x="218" y="428" width="64" height="16" rx="6" fill="${INK}"/>
    <circle cx="336" cy="424" r="20" fill="#FFE45C" stroke="${INK}" stroke-width="4.5"/><circle cx="388" cy="424" r="13" fill="#4BE08A" stroke="${INK}" stroke-width="4.5"/>
    ${panel}`;
  return plate({ width: W, height: H, theme: own, css, defs: '<clipPath id="cw-glass"><rect x="61" y="105" width="358" height="254"/></clipPath>', body, title: prize ? `A claw machine of repositories that picks ${prize.name}, the one pushed to last` : 'An empty claw machine' });
}
