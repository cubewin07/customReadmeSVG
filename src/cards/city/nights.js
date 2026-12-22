import { displayWidth, fitDisplay, fitMonoText, inkOn, mixColor, plate, plateText } from '../../svg/plate.js';
import { count, hexOr, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#1B1033', text: '#FFF1E0', secondaryText: '#B9A7D9', accent: '#FF5C8A', cardBg: '#1B1033', barBg: '#33235C' };
const W = 840;
const H = 540;
const STREET = 436;
const TALLEST = 262;

/**
 * The repo city seen from across the water at night, oldest repository on the left.
 * `repos` are already picked and ordered, and each carries its `floors` and `state`.
 */
export function renderNights({ login, name, repos }, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const gap = 5;
  const span = W - 48;
  const width = Math.min(92, (span - gap * Math.max(0, repos.length - 1)) / Math.max(1, repos.length));
  const left = (W - (width * repos.length + gap * Math.max(0, repos.length - 1))) / 2;

  const topFloors = Math.max(1, ...repos.map((r) => r.floors));
  const towers = repos.map((repo, i) => {
    const x = left + i * (width + gap);
    const h = 60 + (repo.floors / topFloors) ** 2 * (TALLEST - 60);
    const y = STREET - h;
    const base = hexOr(repo.language?.color, c.hot);
    const body = repo.state.quiet ? mixColor(base, c.bg, 0.55) : base;
    const ink = inkOn(body);

    // Windows in the right-hand columns; the name runs up the left of the tower.
    const cols = width > 40 ? 2 : 1;
    const dark = [];
    const lit = [[], [], []];
    for (let row = 0; y + 14 + row * 13 < STREET - 12; row++) {
      for (let col = 0; col < cols; col++) {
        const cell = `M${px(x + width - 10 - col * 10)} ${px(y + 12 + row * 13)}h5v7h-5z`;
        const roll = (row * 7 + col * 5 + i * 3 + repo.name.length) % 9;
        if (repo.state.lit && roll < 6) lit[roll % 3].push(cell);
        else dark.push(cell);
      }
    }
    const windows = `<path d="${dark.join('')}" fill="#000000" fill-opacity=".35"/>${lit.map((d, k) => (d.length ? `<path ${k ? `class="nt-w" style="animation-delay:${-(k * 1.7 + i * 0.6).toFixed(1)}s" ` : ''}d="${d.join('')}" fill="#FFE58A"/>` : '')).join('')}`;

    const room = width - (cols * 10 + 8);
    const nameSize = px(Math.max(9, Math.min(19, room * 0.8)));
    const label = room >= 8 ? `<text transform="translate(${px(x + 4 + room / 2 + nameSize * 0.34)} ${STREET - 8}) rotate(-90)" class="d" font-size="${nameSize}" fill="${ink}">${plateText(0, 0, fitDisplay(repo.name, nameSize, h - 18), 'd').replace(/^<text[^>]*>|<\/text>$/g, '')}</text>` : '';

    const mid = x + width / 2;
    const crane = repo.state.building
      ? `<g stroke="#FFC53D" stroke-width="3"><path d="M${px(mid)} ${px(y)}v-30"/><g transform="translate(${px(mid)} ${px(y - 30)})"><g class="nt-crane"><path d="M-10 0H24M20 0v12"/><rect x="16" y="12" width="8" height="6" fill="#FFC53D"/></g></g></g>`
      : '';
    const beacons = Array.from({ length: repo.state.beacons }, (_, k) => `<circle class="nt-b" cx="${px(x + 7 + k * 9)}" cy="${px(y - 6)}" r="3.5" fill="#FF4D4D"/>`).join('');

    return `<g class="nt-t" style="animation-delay:${i * 90}ms">
      <rect x="${px(x)}" y="${px(y)}" width="${px(width)}" height="${px(h)}" fill="${body}"/>
      <rect x="${px(x)}" y="${px(y)}" width="${px(width)}" height="5" fill="#FFFFFF" fill-opacity=".35"/>
      ${windows}${label}${crane}${beacons}</g>`;
  }).join('');

  const commits = repos.reduce((s, r) => s + (r.commits || 0), 0);
  const tallest = repos.reduce((best, r) => ((r.commits || 0) > (best?.commits || -1) ? r : best), null);
  const open = repos.filter((r) => r.state.building).length;
  const lit = repos.filter((r) => r.state.lit).length;
  const title = `${String(name).split(/\s+/)[0].toUpperCase()} CITY`;
  const size = px(Math.min(92, (460 / displayWidth(title, 100)) * 100));
  const key = [`${lit} lit: pushed this week`, `${open} with a crane: open PRs`, 'faded: quiet 90+ days'].join('   ');

  const spots = Array.from({ length: 70 }, (_, i) => [(i * 211) % W, (i * 73) % 230]).filter(([sx, sy]) => sx > 520 || sy > 145);
  const stars = spots.map(([sx, sy], i) => `<circle class="nt-w" cx="${sx}" cy="${sy}" r="${1 + (i % 3) * 0.5}" fill="${c.text}" style="animation-delay:${-(i % 11) * 0.5}s"/>`).join('');
  const cars = [[0, 9, c.hot], [-3.5, 11, '#4DD6FF'], [-7, 13, '#FFE58A']].map(([delay, took, color], i) => `<g class="nt-car" style="animation-duration:${took}s;animation-delay:${delay}s"><rect x="-40" y="${STREET + 8 + i * 6}" width="30" height="5" rx="2.5" fill="${color}"/></g>`).join('');
  const water = Array.from({ length: 22 }, (_, i) => `<rect class="nt-wave" x="${(i * 131) % (W - 60)}" y="${STREET + 28 + (i % 4) * 6}" width="${24 + (i % 5) * 9}" height="2" rx="1" fill="${mixColor(c.bg, c.text, 0.3)}" style="animation-delay:${-(i % 7) * 0.6}s"/>`).join('');

  const css = `
.nt-t{transform-origin:0 ${STREET}px;animation:nt-rise 1s cubic-bezier(.2,1.4,.4,1) backwards}@keyframes nt-rise{from{transform:scaleY(0)}}
.nt-w{animation:nt-w 4.5s steps(1) infinite}@keyframes nt-w{0%,100%{opacity:1}62%{opacity:.2}}
.nt-b{animation:nt-b 1.6s ease-in-out infinite}@keyframes nt-b{0%,100%{opacity:1}50%{opacity:.15}}
.nt-crane{animation:nt-crane 3.4s ease-in-out infinite alternate}@keyframes nt-crane{from{transform:scaleX(1)}to{transform:scaleX(-1)}}
.nt-car{animation:nt-car 10s linear infinite}@keyframes nt-car{to{transform:translateX(${W + 80}px)}}
.nt-wave{animation:nt-wave 4s ease-in-out infinite alternate}@keyframes nt-wave{from{transform:translateX(0)}to{transform:translateX(34px)}}`;

  const body = `
    ${stars}
    <circle cx="668" cy="150" r="104" fill="${c.hot}"/>
    ${[0, 1, 2, 3].map((k) => `<rect x="560" y="${178 + k * 19}" width="216" height="${3 + k * 2}" fill="${c.bg}"/>`).join('')}
    ${plateText(28, px(22 + size * 0.76), fitDisplay(title, size, 470), 'd ink', `font-size="${size}"`)}
    ${plateText(28, px(46 + size * 0.76), `${count(commits)} commits across ${repos.length} building${repos.length === 1 ? '' : 's'}`, 'm ink', 'font-size="16"')}
    ${plateText(28, px(68 + size * 0.76), fitMonoText(tallest ? `Tallest: ${tallest.name}` : `No public repositories for ${login || 'this account'} yet`, 13, 500), 'm mut', 'font-size="13"')}
    <g id="nt-towers">${towers}</g>
    <rect y="${STREET}" width="${W}" height="${H - STREET}" fill="${mixColor(c.bg, '#000000', 0.35)}"/>
    <path d="M0 ${STREET + 1}H${W}" stroke="${c.hot}" stroke-width="2"/>
    <g transform="translate(0 ${px(STREET * 1.32 + 24)}) scale(1 -.32)" opacity=".3" clip-path="url(#nt-water)"><use href="#nt-towers"/></g>
    ${water}${cars}
    <rect y="${H - 28}" width="${W}" height="28" fill="${mixColor(c.bg, '#000000', 0.35)}"/>
    ${plateText(W / 2, H - 9, key, 'm mut', 'font-size="13" text-anchor="middle" xml:space="preserve"')}`;
  return plate({ width: W, height: H, theme: own, css, defs: `<clipPath id="nt-water"><rect y="0" width="${W}" height="${STREET}"/></clipPath>`, body, title: `${name} repo city: ${repos.length} repositories as a night skyline` });
}
