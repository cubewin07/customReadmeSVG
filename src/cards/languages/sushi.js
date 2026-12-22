import { displaySize, fitDisplay, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { keyframes } from '../plates/signature/motion.js';
import { hexOr, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#14284B', text: '#FFF4E0', secondaryText: '#9DB4DC', accent: '#FF5A4D', cardBg: '#14284B', barBg: '#1F3A69' };
const W = 840;
const H = 540;
const PLATES = 20;
const GAP = 112;
const LOOP = 24; // one full turn of the belt
const BELT = 392;
const CAT = 620;
const PAW = 84; // how far right of its face the cat reaches
const INK = '#14182B';
const percent = (n) => (n < 1 ? '<1%' : `${Math.round(n)}%`);

const RICE = `<path d="M-30 -4Q-34 -24 -18 -25H18Q34 -24 30 -4Q28 2 18 2H-18Q-28 2 -30 -4z" fill="#FFFFFF" stroke="${INK}" stroke-width="3.5"/>`;
/** Six kinds of sushi, sitting on 0,0. */
const PIECES = [
  `${RICE}<path d="M-37 -18Q-30 -40 0 -39Q32 -38 38 -17Q20 -25 0 -24Q-22 -24 -37 -18z" fill="#FF8552" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M-19 -35l7 11M-2 -38l7 13M15 -36l7 13" stroke="#FFD3B8" stroke-width="4" stroke-linecap="round"/>`,
  `<path d="M-32 -28v22q0 9 32 9t32 -9v-22" fill="#1E3B2C" stroke="${INK}" stroke-width="3.5"/><ellipse cy="-28" rx="32" ry="12" fill="#FFFFFF" stroke="${INK}" stroke-width="3.5"/><ellipse cx="-6" cy="-29" rx="9" ry="5" fill="#FF6B57"/><ellipse cx="9" cy="-27" rx="8" ry="4" fill="#7CC35A"/>`,
  `${RICE}<rect x="-36" y="-38" width="72" height="19" rx="6" fill="#FFD34D" stroke="${INK}" stroke-width="3.5"/><path d="M-7 -39h14v41h-14z" fill="#1E3B2C"/>`,
  `<path d="M-33 -22Q-33 3 0 3T33 -22z" fill="#1E3B2C" stroke="${INK}" stroke-width="3.5"/>${[-23, -11, 1, 13, 24].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? -29 : -25}" r="8" fill="#FF7A1A" stroke="${INK}" stroke-width="2.5"/>`).join('')}`,
  `${RICE}<path d="M-38 -16Q-32 -38 4 -36Q26 -36 34 -26L48 -36L45 -14L34 -20Q12 -26 -38 -16z" fill="#FFB3A1" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M-17 -32l4 11M1 -35l3 12M18 -33l2 11" stroke="#F0573D" stroke-width="4" stroke-linecap="round"/>`,
  `<path d="M0 -46L36 1Q0 8 -36 1z" fill="#FFFFFF" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M-13 -18h26v22q-13 2 -26 0z" fill="#1E3B2C"/>`,
];

/** Shares out the plates by percentage. Each language on the belt gets one, then the largest remainders. */
function lay(languages) {
  const whole = languages.reduce((s, l) => s + l.share, 0) || 1;
  const rows = languages.map((l) => { const exact = (l.share / whole) * PLATES; return { ...l, exact, n: Math.max(1, Math.floor(exact)) }; });
  let left = PLATES - rows.reduce((s, l) => s + l.n, 0);
  const order = [...rows].sort((a, b) => (b.exact - b.n) - (a.exact - a.n));
  for (let i = 0; left > 0; i = (i + 1) % order.length, left--) order[i].n++;
  for (; left < 0; left++) rows.reduce((a, b) => (b.n > a.n ? b : a)).n--;
  return rows;
}

/** A sushi bar where the belt serves the languages by share, and a cat steals the favourite. */
export function renderSushi(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const languages = (Array.isArray(data?.languages) ? data.languages : []).filter((l) => l && l.percentage > 0).slice(0, PIECES.length)
    .map((l, kind) => ({ name: String(l.name || 'Code'), share: Number(l.percentage), color: hexOr(l.color, '#9AA0B4'), kind }));
  const menu = languages.length ? lay(languages) : [];
  // Spread each language evenly round the belt, so no two neighbours match if it can be helped.
  const belt = menu.flatMap((l) => Array.from({ length: l.n }, (_, j) => ({ l, key: (j + 0.5) / l.n + l.kind * 1e-4 }))).sort((a, b) => a.key - b.key).map((p) => p.l);
  const speed = (PLATES * GAP) / LOOP;
  const at = (s) => (s / LOOP) * 100;

  // The cat picks the plate of the top language that comes past about six seconds in.
  const wish = (CAT + PAW + 6 * speed - 44) / GAP + 1;
  const loot = belt.reduce((bestI, l, i) => (l.kind === 0 && (bestI < 0 || Math.abs(i - wish) < Math.abs(bestI - wish)) ? i : bestI), -1);
  const T = loot < 0 ? 0 : ((loot - 1) * GAP + 44 - CAT - PAW) / speed;
  const gone = T + (CAT + PAW + 160) / speed;

  let css = `
.su-belt{animation:su-belt ${LOOP}s linear infinite}@keyframes su-belt{to{transform:translateX(${-PLATES * GAP}px)}}
.su-tread{animation:su-tread ${px((56 / speed) * 100) / 100}s linear infinite}@keyframes su-tread{to{transform:translateX(-56px)}}
.su-chop{transform-origin:334px 336px;animation:su-chop .9s ease-in infinite}@keyframes su-chop{0%,40%,100%{transform:rotate(-26deg)}55%,62%{transform:rotate(0deg)}}
.su-blink{transform-box:fill-box;transform-origin:center;animation:su-blink 4.3s linear infinite}@keyframes su-blink{0%,94%,100%{transform:none}97%{transform:scaleY(.1)}}
.su-lamp{transform-box:fill-box;transform-origin:50% 0;animation:su-lamp 3.4s ease-in-out infinite alternate}@keyframes su-lamp{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}`;
  if (loot >= 0) {
    const y = (n) => `transform:translateY(${n}px)`;
    css += `
.su-cat{${y(0)};animation:su-cat ${LOOP}s ease-in-out infinite}${keyframes('su-cat', [[0, y(150)], [at(T - 3.2), y(150)], [at(T - 2.8), y(52)], [at(T - 1), y(52)], [at(T - 0.6), y(0)], [at(T + 4.6), y(0)], [at(T + 5), y(150)], [100, y(150)]])}
.su-eyes{animation:su-eyes ${LOOP}s ease-in-out infinite}${keyframes('su-eyes', [[0, 'transform:translateX(7px)'], [at(T - 2), 'transform:translateX(7px)'], [at(T), 'transform:none'], [100, 'transform:none']])}
.su-paw{${y(0)};animation:su-paw ${LOOP}s ease-in-out infinite}${keyframes('su-paw', [[0, y(150)], [at(T - 0.5), y(150)], [at(T), y(-34)], [at(T + 0.1), y(-34)], [at(T + 0.7), y(0)], [at(T + 4.4), y(0)], [at(T + 5), y(150)], [100, y(150)]])}
.su-loot{animation:su-loot ${LOOP}s step-end infinite}${keyframes('su-loot', [[0, 'opacity:0'], [at(T + 0.02), 'opacity:1'], [at(T + 3.6), 'opacity:0'], [100, 'opacity:0']])}
.su-gone{animation:su-gone ${LOOP}s step-end infinite}${keyframes('su-gone', [[0, 'opacity:1'], [at(T + 0.02), 'opacity:0'], [at(gone), 'opacity:1'], [100, 'opacity:1']])}
.su-awake{opacity:0;animation:su-awake ${LOOP}s step-end infinite}${keyframes('su-awake', [[0, 'opacity:1'], [at(T + 0.7), 'opacity:0'], [at(T + 5), 'opacity:1'], [100, 'opacity:1']])}
.su-glad{animation:su-glad ${LOOP}s step-end infinite}${keyframes('su-glad', [[0, 'opacity:0'], [at(T + 0.7), 'opacity:1'], [at(T + 5), 'opacity:0'], [100, 'opacity:0']])}`;
  }

  const dish = (l, i) => `<g transform="translate(${px((i - 1) * GAP + 44)} ${BELT})"><path d="M-46 0H46L30 13H-30z" fill="${l.color}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><ellipse rx="46" ry="7" fill="${mixColor(l.color, '#FFFFFF', 0.35)}" stroke="${INK}" stroke-width="3.5"/><g${i === loot ? ' class="su-gone"' : ''}>${PIECES[l.kind]}</g>${plateText(0, 34, fitDisplay(l.name, 17, GAP - 8), 'd', 'font-size="17" text-anchor="middle" fill="#FFFFFF"')}</g>`;
  // The belt repeats after one turn, plus enough plates to fill the window while it wraps.
  const plates = belt.length ? Array.from({ length: PLATES + 10 }, (_, i) => dish(belt[i % PLATES], i)).join('') : '';
  const tagW = 88;
  const tags = menu.map((l, i) => {
    const x = W - 28 - (menu.length - i) * (tagW + 6) + 6;
    const size = Math.min(23, displaySize(l.name.toUpperCase(), tagW - 12, 23));
    return `<g transform="translate(${x} 132)"><path d="M${tagW / 2} -14V4" stroke="${c.mut}" stroke-width="3"/><rect width="${tagW}" height="100" rx="4" fill="#F2D29B" stroke="${INK}" stroke-width="3.5"/><g transform="translate(${tagW / 2} 39) scale(.66)">${PIECES[l.kind]}</g>${plateText(tagW / 2, 68, fitDisplay(l.name.toUpperCase(), Math.max(13, size), tagW - 8), 'd', `font-size="${Math.max(13, size)}" text-anchor="middle" fill="${INK}"`)}${plateText(tagW / 2, 91, percent(l.share), 'd', `font-size="22" text-anchor="middle" fill="#C2331F"`)}</g>`;
  }).join('');
  const chef = `
    <path d="M160 352Q158 268 212 262H276Q330 268 328 352z" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5"/><path d="M214 262L244 300L274 262" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <rect x="202" y="178" width="84" height="88" rx="34" fill="#F2B88A" stroke="${INK}" stroke-width="4.5"/><path d="M196 204V176Q244 150 292 176V204Q244 190 196 204z" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><path d="M197 192Q244 178 291 192" stroke="${c.hot}" stroke-width="8"/><circle cx="244" cy="184" r="8" fill="${c.hot}"/>
    <g class="su-blink"><circle cx="226" cy="220" r="5" fill="${INK}"/><circle cx="262" cy="220" r="5" fill="${INK}"/></g><path d="M228 242q16 -11 32 0" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
    <path d="M178 300Q150 326 178 340" stroke="${INK}" stroke-width="28" stroke-linecap="round"/><path d="M178 300Q150 326 178 340" stroke="#FFFFFF" stroke-width="19" stroke-linecap="round"/>
    <g class="su-chop"><path d="M310 300L340 332" stroke="${INK}" stroke-width="28" stroke-linecap="round"/><path d="M310 300L340 332" stroke="#FFFFFF" stroke-width="19" stroke-linecap="round"/><path d="M344 322h18v12h-18z" fill="#6B3A1A" stroke="${INK}" stroke-width="3"/><path d="M362 318h70q-4 24 -30 24h-40z" fill="#DDE4EE" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/></g>`;
  const FUR = '#F59A3C';
  const cat = loot < 0 ? '' : `<g transform="translate(${CAT} 0)"><g class="su-cat"><path d="M-58 548V486Q-62 436 -50 430L-26 446Q0 438 26 446L50 430Q62 436 58 486V548z" fill="${FUR}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-12 444l3 15M0 442v17M12 444l-3 15" stroke="#C96A15" stroke-width="5" stroke-linecap="round"/>
      <g class="su-awake"><circle cx="-24" cy="476" r="12" fill="#FFFFFF" stroke="${INK}" stroke-width="3.5"/><circle cx="24" cy="476" r="12" fill="#FFFFFF" stroke="${INK}" stroke-width="3.5"/><g class="su-eyes"><circle cx="-24" cy="474" r="6" fill="${INK}"/><circle cx="24" cy="474" r="6" fill="${INK}"/></g></g>
      <path class="su-glad" d="M-35 479q11 -13 22 0M13 479q11 -13 22 0" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
      <path d="M-5 490h10l-5 6z" fill="${INK}"/><path d="M-10 503q5 5 10 -3q5 8 10 3M-46 492l-26 -5M-46 500l-26 4M46 492l26 -5M46 500l26 4" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/></g>
      <g transform="translate(${PAW} 0)"><g class="su-paw"><g class="su-loot" transform="translate(0 432)">${PIECES[0]}</g><path d="M-14 560V440Q-14 424 0 424T14 440V560z" fill="${FUR}" stroke="${INK}" stroke-width="4.5"/><path d="M-5 428v9M5 428v9" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g></g></g>`;

  const who = String(options.name || data?.name || data?.login || options.username || 'the chef').split(/\s+/)[0].toUpperCase();
  const title = belt.length ? `${who}'S SUSHI BAR` : 'KITCHEN CLOSED';
  const size = displaySize(title, 640, 86);
  const line = belt.length ? `Twenty plates, shared out by language. The cat only wants ${menu[0].name}.` : 'Push some code and the belt starts moving.';
  const lamp = (x) => `<g transform="translate(${x} 0)"><g class="su-lamp"><path d="M0 0V16" stroke="${INK}" stroke-width="4"/><path d="M-22 16h44q14 22 0 52h-44q-14 -30 0 -52z" fill="${c.hot}" stroke="${INK}" stroke-width="4"/><path d="M-28 34h56M-28 50h56" stroke="${mixColor(c.hot, '#000000', 0.25)}" stroke-width="3"/></g></g>`;
  const tread = Array.from({ length: 18 }, (_, i) => `M${i * 56} 380v66`).join('');
  const body = `
    <path d="M0 116H${W}" stroke="${c.step(0.16)}" stroke-width="6"/>${lamp(W - 46)}${lamp(W - 118)}
    ${plateText(26, px(14 + size * 0.75), title, 'd ink', `font-size="${size}"`)}${plateText(28, px(38 + size * 0.75), fitMonoText(line, 16, W - 56), 'm ink', 'font-size="16"')}
    ${tags}<g transform="translate(-104 0)">${chef}</g>
    <rect y="348" width="${W}" height="${H - 348}" fill="#A8602F"/><rect y="348" width="${W}" height="12" fill="#D98A4A"/><rect x="226" y="336" width="116" height="13" rx="4" fill="#F2D29B" stroke="${INK}" stroke-width="3.5"/>
    <rect y="372" width="${W}" height="78" fill="#2A2E45"/><g class="su-tread"><path d="${tread}" stroke="#3B4160" stroke-width="4"/></g><path d="M0 372H${W}M0 450H${W}" stroke="#C9D0E0" stroke-width="7"/>
    <g class="su-belt">${plates}</g>
    ${Array.from({ length: 8 }, (_, i) => `<path d="M${i * 120 + 14} 470v70" stroke="#8C4C22" stroke-width="5"/>`).join('')}${cat}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${who}'s sushi bar: ${menu.map((l) => `${l.name} ${percent(l.share)}, ${l.n} plate${l.n === 1 ? '' : 's'}`).join('; ') || 'closed'}` });
}
