import { displayWidth, fitDisplay, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#1B1030', text: '#FFF3DC', secondaryText: '#BBA7DA', accent: '#FF4B3E', cardBg: '#1B1030', barBg: '#2D1C4D' };
const W = 840;
const H = 470;
const SIGN = { x: 60, y: 96, w: 720, h: 210 };
const GOLD = '#FFC53D';

/** Bulbs around the sign, dealt into three sets that light in turn so the border seems to run. */
function bulbs() {
  const step = 24;
  const spots = [];
  for (let x = SIGN.x; x <= SIGN.x + SIGN.w; x += step) spots.push([x, SIGN.y]);
  for (let y = SIGN.y + step; y < SIGN.y + SIGN.h; y += step) spots.push([SIGN.x + SIGN.w, y]);
  for (let x = SIGN.x + SIGN.w; x >= SIGN.x; x -= step) spots.push([x, SIGN.y + SIGN.h]);
  for (let y = SIGN.y + SIGN.h - step; y > SIGN.y; y -= step) spots.push([SIGN.x, y]);
  return [0, 1, 2].map((set) => `<path class="mq-b" style="animation-delay:${px(-set * 0.2 * 10) / 10}s" d="${spots.filter((_, i) => i % 3 === set).map(([x, y]) => `M${x} ${y}h.1`).join('')}"/>`).join('');
}

/** A cinema where the public repositories are the programme. */
export function renderMarquee(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const repos = (Array.isArray(data?.repos) ? data.repos : []).filter((r) => r && !r.isPrivate).slice(0, 5);
  const each = 2.5;
  const loop = Math.max(1, repos.length) * each;
  const at = (s) => (s / loop) * 100;
  const letter = '#1B1030';

  let css = '';
  const films = repos.map((repo, i) => {
    const raw = String(repo.name || 'untitled').toUpperCase();
    const size = Math.floor(Math.min(104, Math.max(42, (656 / displayWidth(raw, 100)) * 100)));
    const title = fitDisplay(raw, size, 660);
    const facts = [repo.primaryLanguage?.name, `${count(repo.stargazerCount)} ${repo.stargazerCount === 1 ? 'star' : 'stars'}`, repo.forkCount ? `${count(repo.forkCount)} ${repo.forkCount === 1 ? 'fork' : 'forks'}` : ''].filter(Boolean).join('  /  ');
    const t = i * each;
    // Rows of letters flip over like a split board, one programme after the other.
    css += `.mq-f${i}{opacity:${i ? 0 : 1};transform-box:fill-box;transform-origin:50% 50%;animation:mq-f${i} ${loop}s linear infinite}${repos.length === 1 ? `@keyframes mq-f${i}{0%,100%{opacity:1}50%{opacity:.82}}` : keyframes(`mq-f${i}`, [
      [0, i ? 'opacity:0;transform:scaleY(0)' : 'opacity:1;transform:scaleY(1)'], ...(i ? [[at(t), 'opacity:0;transform:scaleY(0)'], [at(t + 0.02), 'opacity:1;transform:scaleY(0)'], [at(t + 0.16), 'opacity:1;transform:scaleY(1.1)'], [at(t + 0.24), 'opacity:1;transform:scaleY(1)']] : []),
      [at(t + each - 0.14), 'opacity:1;transform:scaleY(1)'], [at(t + each - 0.02), 'opacity:1;transform:scaleY(0)'], ...(i ? [[100, 'opacity:0;transform:scaleY(0)']] : [[at(each), 'opacity:0;transform:scaleY(0)'], [at(loop - 0.2), 'opacity:0;transform:scaleY(0)'], [at(loop - 0.18), 'opacity:1;transform:scaleY(0)'], [at(loop - 0.04), 'opacity:1;transform:scaleY(1.1)'], [100, 'opacity:1;transform:scaleY(1)']]),
    ])}`;
    return `<g class="mq-f${i}">${plateText(W / 2, px(204 + size * 0.2), title, 'd', `font-size="${px(size)}" text-anchor="middle" fill="${letter}"`)}${plateText(W / 2, 278, fitMonoText(facts, 21, 640), 'm', `font-size="21" text-anchor="middle" fill="${c.bg === OWN.bg ? '#B3261B' : '#8A2A20'}"`)}</g>`;
  }).join('');
  css += `
.mq-b{stroke:${mixColor(GOLD, '#3A2300', 0.55)};animation:mq-b .6s step-end infinite}@keyframes mq-b{0%{stroke:#FFF6D8}34%{stroke:${mixColor(GOLD, '#3A2300', 0.55)}}}
.mq-beam{transform-origin:0 0;animation:mq-beam 5s ease-in-out infinite alternate}@keyframes mq-beam{from{transform:rotate(-20deg)}to{transform:rotate(14deg)}}
.mq-beam2{animation-delay:-2.6s;animation-duration:6s}
.mq-q{animation:mq-q .5s ease-in-out infinite alternate}@keyframes mq-q{from{transform:translateY(0)}to{transform:translateY(-5px)}}
.mq-sign{animation:mq-sign 3.2s step-end infinite}@keyframes mq-sign{0%{opacity:1}88%{opacity:.35}90%{opacity:1}93%{opacity:.35}95%{opacity:1}}`;

  // The queue outside: one person per repository, as far as the pavement allows.
  const total = Array.isArray(data?.repos) ? data.repos.filter((r) => r && !r.isPrivate).length : 0;
  const queue = Array.from({ length: Math.min(14, total) }, (_, i) => {
    const x = 92 + i * 27;
    const h = 34 + ((i * 7) % 4) * 6;
    const tone = [c.step(0.42), c.hot, GOLD, c.step(0.62)][(i * 5) % 4];
    return `<g class="mq-q" style="animation-delay:${px(-(i * 37) % 10) / 10}s"><circle cx="${x}" cy="${438 - h}" r="9" fill="${tone}"/><path d="M${x - 11} 452v${-(h - 14)}q0 -13 11 -13t11 13v${h - 14}z" fill="${tone}"/></g>`;
  }).join('');

  const name = String(options.name || data?.name || (options.username ? `@${options.username}` : 'The repositories'));
  const beam = (x, cls) => `<g transform="translate(${x} ${H})"><path class="mq-beam ${cls}" d="M0 0L-64 -520H64z" fill="${GOLD}" fill-opacity=".1"/></g>`;
  const body = `
    ${beam(150, '')}${beam(690, 'mq-beam2')}
    ${plateText(W / 2, 66, fitDisplay(`${name.toUpperCase()} PRESENTS`, 46, 700), 'd mq-sign', `font-size="46" text-anchor="middle" fill="${c.hot}"`)}
    <path d="M${SIGN.x - 22} ${SIGN.y - 18}H${SIGN.x + SIGN.w + 22}V${SIGN.y + SIGN.h + 18}H${SIGN.x - 22}z" fill="${c.hot}"/>
    <rect x="${SIGN.x + 16}" y="${SIGN.y + 16}" width="${SIGN.w - 32}" height="${SIGN.h - 32}" fill="#FFF3DC"/>
    <path d="M${SIGN.x + 16} 236.5H${SIGN.x + SIGN.w - 16}M${SIGN.x + 16} 250H${SIGN.x + SIGN.w - 16}" stroke="#E2CFA8" stroke-width="3"/>
    <g stroke-width="13" stroke-linecap="round">${bulbs()}</g>
    ${films || plateText(W / 2, 214, 'OPENING SOON', 'd', `font-size="88" text-anchor="middle" fill="${letter}"`)}
    <path d="M${SIGN.x + 20} ${SIGN.y + SIGN.h + 18}h${SIGN.w - 40}l-34 26H${SIGN.x + 54}z" fill="${mixColor(c.hot, '#000000', 0.42)}"/>
    <rect y="450" width="${W}" height="20" fill="${c.step(0.2)}"/>
    ${queue}
    <rect x="520" y="356" width="260" height="94" fill="${c.step(0.16)}"/><rect x="520" y="356" width="260" height="8" fill="${GOLD}"/>
    ${plateText(650, 398, repos.length ? `${repos.length} FEATURE${repos.length === 1 ? '' : 'S'}` : 'NO SHOWS YET', 'd ink', 'font-size="34" text-anchor="middle"')}
    ${plateText(650, 430, 'admission free', 'm mut', 'font-size="18" text-anchor="middle"')}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `At the cinema, public repositories: ${repos.map((r) => r.name).join(', ') || 'none yet'}` });
}
