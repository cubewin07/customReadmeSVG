import { displaySize, displayWidth, fitDisplay, inkOn, mixColor, plate, plateText } from '../../svg/plate.js';
import { count, firstName, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#2C0E66', text: '#FFF1D6', secondaryText: '#D8B8F2', accent: '#FF4F4F', cardBg: '#2C0E66', barBg: '#451A8F' };
const W = 840;
const H = 640;
const MID = W / 2;
const NIGHT = '#12052B';
const SUN = '#FFD23F';
const STAGE = 566;
const ROOM = 772; // the widest a line of the bill gets
const LOOP = 8;

/** The bill, biggest act first: type shrinks with an act's share, and small acts share a line. */
export function bill(languages) {
  const top = languages[0]?.percentage || 1;
  const cap = (share) => Math.max(22, 80 * Math.sqrt(share / top));
  const rows = [];
  let i = 0;
  for (const most of [1, 2, 3, 5, 6]) {
    const acts = languages.slice(i, i + most);
    if (!acts.length) break;
    const names = acts.map((l) => l.name.toUpperCase());
    const share = acts.reduce((s, l) => s + l.percentage, 0) / acts.length;
    // A line never prints bigger than the one above it.
    let size = Math.min(cap(share), rows.length ? rows[rows.length - 1].size : 80);
    const width = (px1) => names.reduce((s, n) => s + displayWidth(n, px1), 0) + (names.length - 1) * px1 * 0.9;
    size = Math.max(20, Math.floor(Math.min(size, (size * ROOM) / width(size))));
    while (names.length > 1 && width(size) > ROOM) names.pop();
    rows.push({ names, size, width: width(size) });
    i += names.length;
  }
  return { rows, left: languages.length - i };
}

/** A festival poster: the languages are the line-up, billed by share. */
export function renderFestival(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const languages = (Array.isArray(data?.languages) ? data.languages : []).filter((l) => l && l.percentage > 0)
    .map((l) => ({ name: String(l.name || 'Code'), percentage: Number(l.percentage) || 0 })).sort((a, b) => b.percentage - a.percentage);
  const { rows, left } = bill(languages);
  // Yellow type disappears on a pale sky.
  const lit = inkOn(c.bg) === inkOn('#ffffff') ? c.hot : SUN;
  const owner = firstName(options.name || options.username || data?.login || 'Code');

  const css = `
.fe-b1,.fe-b2,.fe-b3,.fe-b4{animation:fe-b 4s ease-in-out infinite alternate}@keyframes fe-b{from{transform:rotate(-15deg)}to{transform:rotate(17deg)}}
.fe-b1{transform-origin:92px ${STAGE}px}.fe-b2{transform-origin:250px ${STAGE}px;animation-delay:-2.7s;animation-duration:3.1s}.fe-b3{transform-origin:590px ${STAGE}px;animation-delay:-1.2s;animation-duration:3.6s}.fe-b4{transform-origin:748px ${STAGE}px;animation-delay:-3.4s}
.fe-sun{transform-origin:${MID}px ${STAGE}px;animation:fe-sun 60s linear infinite}@keyframes fe-sun{to{transform:rotate(360deg)}}
.fe-r{fill:${c.text};animation:fe-r ${LOOP}s linear infinite}@keyframes fe-r{0%,16%,100%{fill:${c.text}}3%,11%{fill:${lit}}}
.fe-c0,.fe-c1,.fe-c2{animation:fe-c .5s ease-in-out infinite alternate}.fe-c1{animation-delay:-.33s}.fe-c2{animation-delay:-.7s}@keyframes fe-c{from{transform:translateY(4px)}to{transform:translateY(-9px)}}
.fe-dj{animation:fe-dj .5s ease-in-out infinite alternate}@keyframes fe-dj{from{transform:none}to{transform:translateY(5px) rotate(2deg)}}.fe-dj{transform-origin:${MID}px 540px}
.fe-cone{transform-box:fill-box;transform-origin:center;animation:fe-cone .5s ease-out infinite}@keyframes fe-cone{0%{transform:scale(1.14)}70%,100%{transform:none}}`;

  // Title, then the bill, then whatever is left goes to the stage.
  const title = `${owner.toUpperCase()}FEST`;
  const titleSize = Math.max(56, displaySize(title, ROOM, 114));
  let y = 22 + titleSize * 0.8;
  let text = plateText(MID, px(y), fitDisplay(title, titleSize, ROOM), 'd', `font-size="${titleSize}" fill="${lit}" text-anchor="middle"`);
  const facts = [languages.length && `${languages.length} ${languages.length === 1 ? 'ACT' : 'ACTS'}`, Number(data?.totalRepos) > 0 && `${count(data.totalRepos)} REPOS`, 'ONE STAGE'].filter(Boolean).join('  /  ');
  y += 28;
  text += plateText(MID, px(y), facts, 'm', `font-size="17" fill="${c.text}" text-anchor="middle"`);
  y += 18;
  rows.forEach((row, i) => {
    y += row.size * 0.8;
    let x = MID - row.width / 2;
    const parts = row.names.map((name, k) => {
      const shown = plateText(px(x), px(y), fitDisplay(name, row.size, ROOM), 'd fe-r', `style="animation-delay:${px((i * LOOP) / Math.max(1, rows.length) - LOOP)}s" font-size="${row.size}"`);
      x += displayWidth(name, row.size);
      const star = k < row.names.length - 1 ? `<path transform="translate(${px(x + row.size * 0.45)} ${px(y - row.size * 0.39)}) scale(${px(row.size / 5.2) / 10})" d="M0 -10L3 -3L10 0L3 3L0 10L-3 3L-10 0L-3 -3z" fill="${lit}"/>` : '';
      x += row.size * 0.9;
      return shown + star;
    });
    text += parts.join('');
    y += 8 + row.size * 0.1;
  });
  if (left > 0) text += plateText(MID, px(y + 14), `AND ${left} MORE`, 'm', `font-size="15" fill="${c.text}" text-anchor="middle"`);
  if (!rows.length) text += plateText(MID, px(y + 70), 'LINE-UP TO BE ANNOUNCED', 'd', `font-size="${displaySize('LINE-UP TO BE ANNOUNCED', ROOM, 72)}" fill="${c.text}" text-anchor="middle"`);

  const beam = (n, x, color) => `<path class="fe-b${n}" d="M${x} ${STAGE}L${x - 78} -120H${x + 78}z" fill="${color}" fill-opacity=".17"/>`;
  const rays = Array.from({ length: 18 }, (_, i) => { const a = (i * 20 * Math.PI) / 180; const b = ((i * 20 + 9) * Math.PI) / 180; return `M${MID} ${STAGE}L${px(MID + 700 * Math.cos(a))} ${px(STAGE + 700 * Math.sin(a))}L${px(MID + 700 * Math.cos(b))} ${px(STAGE + 700 * Math.sin(b))}z`; }).join('');
  const stack = (x) => `<g transform="translate(${x} 0)"><rect x="-37" y="448" width="74" height="${STAGE - 448}" rx="5" fill="${NIGHT}" stroke="${SUN}" stroke-width="3"/>${[478, 532].map((cy) => `<g class="fe-cone"><circle cy="${cy}" r="22" fill="${mixColor(NIGHT, '#FFFFFF', 0.18)}" stroke="${SUN}" stroke-width="3"/><circle cy="${cy}" r="8" fill="${SUN}"/></g>`).join('')}</g>`;
  const dj = `<g class="fe-dj"><path d="M${MID - 34} 556q-4 -44 20 -50h28q24 6 20 50z" fill="${c.hot}" stroke="${NIGHT}" stroke-width="4"/><path d="M${MID + 30} 520l26 -22l4 -34" stroke="${NIGHT}" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/><path d="M${MID + 30} 520l26 -22l4 -34" stroke="#F2B48C" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${MID}" cy="482" r="25" fill="#F2B48C" stroke="${NIGHT}" stroke-width="4"/><path d="M${MID - 26} 478q2 -28 26 -28t26 28q-26 -12 -52 0z" fill="${NIGHT}"/><path d="M${MID - 17} 480h13v6h-13zM${MID + 4} 480h13v6h-13zM${MID - 6} 482h12" fill="${NIGHT}" stroke="${NIGHT}" stroke-width="3" stroke-linejoin="round"/><path d="M${MID - 7} 495q7 6 14 0" stroke="${NIGHT}" stroke-width="3" stroke-linecap="round"/><path d="M${MID - 28} 484q-2 -38 28 -38t28 38" stroke="${SUN}" stroke-width="6"/><rect x="${MID - 35}" y="474" width="13" height="22" rx="6" fill="${SUN}" stroke="${NIGHT}" stroke-width="3"/><rect x="${MID + 22}" y="474" width="13" height="22" rx="6" fill="${SUN}" stroke="${NIGHT}" stroke-width="3"/></g>
    <path d="M${MID - 104} 536h208l-10 ${STAGE - 536}h-188z" fill="${NIGHT}" stroke="${SUN}" stroke-width="3" stroke-linejoin="round"/><ellipse cx="${MID - 58}" cy="537" rx="30" ry="6" fill="${c.hot}" stroke="${SUN}" stroke-width="2.5"/><ellipse cx="${MID + 58}" cy="537" rx="30" ry="6" fill="${c.hot}" stroke="${SUN}" stroke-width="2.5"/>`;
  const person = (i) => {
    const x = -8 + i * 31 + ((i * 17) % 11);
    const top = 596 + ((i * 29) % 21);
    const arms = i % 3 === 0 ? `M${x - 9} ${top + 20}L${x - 17} ${top - 24}M${x + 9} ${top + 20}L${x + 17} ${top - 28}` : i % 3 === 1 ? `M${x + 9} ${top + 20}L${x + 14} ${top - 32}` : '';
    return `<circle cx="${x}" cy="${top}" r="12.5"/><path d="M${x - 17} ${H + 20}V${top + 28}q0 -13 17 -13t17 13V${H + 20}z"/>${arms ? `<path d="${arms}" stroke="${NIGHT}" stroke-width="8" stroke-linecap="round"/>` : ''}`;
  };
  const crowd = [0, 1, 2].map((g) => `<g class="fe-c${g}" fill="${NIGHT}">${Array.from({ length: 28 }, (_, i) => i).filter((i) => (i * 7) % 3 === g).map(person).join('')}</g>`).join('');
  const low = mixColor(c.bg, c.hot, 0.92);
  const defs = `<linearGradient id="fe-sky" x2="0" y2="1"><stop offset=".12" stop-color="${c.bg}"/><stop offset=".62" stop-color="${mixColor(c.bg, c.hot, 0.45)}"/><stop offset="1" stop-color="${low}"/></linearGradient>`;
  const body = `
    <rect width="${W}" height="${H}" fill="url(#fe-sky)"/><g class="fe-sun"><path d="${rays}" fill="${low}" fill-opacity=".28"/></g><circle cx="${MID}" cy="${STAGE}" r="150" fill="${mixColor(c.hot, SUN, 0.45)}"/>
    ${beam(1, 92, SUN)}${beam(2, 250, '#FF8FE0')}${beam(3, 590, '#7FE7FF')}${beam(4, 748, SUN)}
    ${stack(182)}${stack(264)}${stack(576)}${stack(658)}${dj}<rect y="${STAGE}" width="${W}" height="${H - STAGE}" fill="${mixColor(NIGHT, c.bg, 0.4)}"/><path d="M0 ${STAGE}H${W}" stroke="${SUN}" stroke-width="5"/>
    ${crowd}${text}`;
  return plate({ width: W, height: H, theme: own, css, defs, body, title: `${title}, a festival poster. The line-up by share of code: ${languages.slice(0, 8).map((l) => l.name).join(', ') || 'to be announced'}` });
}
