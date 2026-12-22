import { displaySize, displayWidth, fitDisplay, fitMonoText, inkOn, mixColor, monoTextWidth, plate, plateText } from '../../svg/plate.js';
import { count, hexOr, inks, ownTheme, px } from '../variants.js';
import { keyframes } from './signature/motion.js';

const OWN = { bg: '#A4DE2C', text: '#1E1440', secondaryText: '#3D4A12', accent: '#6A2BE8', cardBg: '#A4DE2C', barBg: '#8CC71C' };
const W = 840;
const H = 580;
const LOOP = 8;
const INK = '#1E1440';
const SKIN = '#F2B88A';

/** The accessories in the smaller bubbles, drawn around 0,0 in a language's colour. */
const GEAR = [
  (color) => `<rect x="-40" y="-26" width="80" height="50" rx="5" fill="#2B2B3A" stroke="${INK}" stroke-width="4"/><rect x="-32" y="-18" width="64" height="34" fill="${color}"/><path d="M-52 24H52L46 34H-46z" fill="#C9CEDA" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
  (color) => `<path d="M26 -10h12q12 0 12 13t-12 13H26" stroke="${INK}" stroke-width="7"/><rect x="-28" y="-22" width="56" height="54" rx="8" fill="${color}" stroke="${INK}" stroke-width="4"/><path class="fg-steam" d="M-12 -30q-7 -8 0 -15M4 -30q-7 -8 0 -15M18 -30q-7 -8 0 -15" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  (color) => `<rect x="-48" y="-18" width="96" height="42" rx="8" fill="${color}" stroke="${INK}" stroke-width="4"/><path d="M-36 -7h72M-36 3h72" stroke="${INK}" stroke-width="7" stroke-dasharray="8 5"/><path d="M-20 14h40" stroke="${INK}" stroke-width="7"/>`,
];

/** The account as an action figure, still in its packet. The languages are the accessories. */
export function renderFigure(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const at = (s) => (s / LOOP) * 100;
  const login = data?.login || options.username || 'developer';
  const name = String(options.name || data?.name || login).toUpperCase();
  const languages = (Array.isArray(data?.topLanguages) ? data.topLanguages : []).slice(0, 3).map((l) => ({ name: String(l?.name || 'Code'), color: hexOr(l?.color, '#9AA0B4') }));
  const total = data?.calendar?.totalContributions ?? data?.totalContributions ?? 0;
  const year = /^(\d{4})/.exec(String(data?.createdAt || ''))?.[1];
  const hoodie = languages[0]?.color || c.hot;
  const shade = mixColor(hoodie, '#000000', 0.28);

  const css = `
.fg-l{transform:rotate(0deg);transform-origin:158px 338px;animation:fg-l ${LOOP}s ease-in-out infinite}${keyframes('fg-l', [[0, 'transform:none'], [at(1), 'transform:none'], [at(1.25), 'transform:rotate(112deg)'], [at(1.45), 'transform:rotate(70deg)'], [at(1.65), 'transform:rotate(112deg)'], [at(1.85), 'transform:rotate(70deg)'], [at(2.05), 'transform:rotate(112deg)'], [at(2.5), 'transform:none'], [100, 'transform:none']])}
.fg-r{transform-origin:262px 338px;animation:fg-r ${LOOP}s ease-in-out infinite}${keyframes('fg-r', [[0, 'transform:none'], [at(4), 'transform:none'], [at(4.4), 'transform:rotate(-150deg)'], [at(4.55), 'transform:rotate(-60deg)'], [at(4.9), 'transform:rotate(-150deg)'], [at(5.05), 'transform:rotate(-60deg)'], [at(5.6), 'transform:none'], [100, 'transform:none']])}
.fg-head{transform-origin:210px 296px;animation:fg-head ${LOOP}s ease-in-out infinite}${keyframes('fg-head', [[0, 'transform:none'], [at(1), 'transform:none'], [at(1.3), 'transform:rotate(-9deg)'], [at(2.2), 'transform:rotate(-9deg)'], [at(2.6), 'transform:none'], [at(4), 'transform:none'], [at(4.4), 'transform:rotate(9deg)'], [at(5.2), 'transform:rotate(9deg)'], [at(5.6), 'transform:none'], [100, 'transform:none']])}
.fg-eye{transform-box:fill-box;transform-origin:center;animation:fg-eye 3.7s linear infinite}@keyframes fg-eye{0%,94%,100%{transform:none}97%{transform:scaleY(.1)}}
.fg-shine{transform:translateX(-420px);animation:fg-shine ${LOOP}s ease-in-out infinite}${keyframes('fg-shine', [[0, 'transform:translateX(-420px)'], [at(5.8), 'transform:translateX(-420px)'], [at(7.4), 'transform:translateX(420px)'], [100, 'transform:translateX(420px)']])}
.fg-star{animation:fg-star 24s linear infinite}@keyframes fg-star{to{transform:rotate(360deg)}}
.fg-pop{animation:fg-pop 1.1s ease-in-out infinite alternate}@keyframes fg-pop{from{transform:rotate(-9deg) scale(.97)}to{transform:rotate(-5deg) scale(1.05)}}
.fg-steam{animation:fg-steam 1.6s ease-in-out infinite alternate}@keyframes fg-steam{from{transform:none;opacity:1}to{transform:translateY(-4px);opacity:.35}}`;

  const tag = Math.max(13, displaySize(login, 94, 24));
  const leg = (x) => `<rect x="${x}" y="426" width="40" height="66" rx="6" fill="#2E3A78" stroke="${INK}" stroke-width="4.5"/><path d="M${x - 5} 490h50v20h-50z" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`;
  const arm = (side) => { const x = side < 0 ? 158 : 262; const out = x + side * 34; return `<g class="fg-${side < 0 ? 'l' : 'r'}"><path d="M${x} 338L${out} 404" stroke="${INK}" stroke-width="39" stroke-linecap="round"/><path d="M${x} 338L${out} 404" stroke="${hoodie}" stroke-width="30" stroke-linecap="round"/><circle cx="${out + side * 6}" cy="420" r="15" fill="${SKIN}" stroke="${INK}" stroke-width="4.5"/></g>`; };
  const figure = `${leg(166)}${leg(214)}${arm(-1)}${arm(1)}
    <path d="M150 326q0 -22 24 -22h72q24 0 24 22l-6 108H156z" fill="${hoodie}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><path d="M178 396h64l8 30h-80z" fill="${shade}"/><path d="M196 306v34M224 306v28" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
    ${plateText(210, 382, fitDisplay(login, tag, 94), 'd', `font-size="${tag}" text-anchor="middle" fill="${inkOn(hoodie)}"`)}
    <g class="fg-head"><rect x="164" y="204" width="92" height="98" rx="34" fill="${SKIN}" stroke="${INK}" stroke-width="4.5"/><path d="M160 246q-6 -56 50 -56t50 56q-16 -4 -24 -20q-26 16 -52 6q-8 14 -24 14z" fill="${INK}"/>
      <g class="fg-eye"><circle cx="192" cy="256" r="5.5" fill="${INK}"/><circle cx="228" cy="256" r="5.5" fill="${INK}"/></g><path d="M196 276q14 12 28 0" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M160 250q-8 -72 50 -72t50 72" stroke="${c.hot}" stroke-width="10"/><rect x="147" y="238" width="23" height="38" rx="9" fill="${c.hot}" stroke="${INK}" stroke-width="4.5"/><rect x="250" y="238" width="23" height="38" rx="9" fill="${c.hot}" stroke="${INK}" stroke-width="4.5"/></g>`;

  const gear = languages.map((l, i) => { const x = 452 + i * 133; return `<g transform="translate(${x} 286)"><rect x="-61" y="-66" width="122" height="142" rx="18" fill="#FFFFFF" fill-opacity=".5" stroke="#FFFFFF" stroke-width="5"/><g transform="translate(0 -6)">${GEAR[i](l.color)}</g>${plateText(0, 64, fitDisplay(l.name.toUpperCase(), 22, 108), 'd', `font-size="22" text-anchor="middle" fill="${INK}"`)}</g>`; }).join('');
  // With no languages the bubbles are still there, just empty.
  const vacant = languages.length ? '' : [0, 1, 2].map((i) => `<rect x="${391 + i * 133}" y="220" width="122" height="142" rx="18" fill="#FFFFFF" fill-opacity=".18" stroke="#FFFFFF" stroke-width="5" stroke-dasharray="10 9"/>`).join('');
  const burst = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; const r = i % 2 ? 60 : 74; return `${i ? 'L' : 'M'}${px(Math.cos(a) * r)} ${px(Math.sin(a) * r)}`; }).join('');
  const size = displaySize(name, 590, 112);
  const shown = fitDisplay(name, Math.max(44, size), 590);
  const sidekick = data?.topRepo?.name;
  const facts = [`${count(data?.repositories || 0)} repos`, `${count(data?.totalStars || 0)} star${data?.totalStars === 1 ? '' : 's'}`, year ? `made in ${year}` : 'mint condition'].join(', ');
  const factSize = Math.max(13, Math.min(17, Math.floor(420 / monoTextWidth(facts, 1))));
  const line = total ? `${count(total)} PUSHES OF THE BUTTON` : 'BATTERIES NOT INCLUDED';
  const body = `
    <g transform="translate(420 24)"><path d="M-46 0a10 10 0 0 1 10 -10h72a10 10 0 0 1 0 20h-72a10 10 0 0 1 -10 -10z" fill="${mixColor(c.bg, '#000000', 0.55)}"/></g>
    <path d="M0 176L${W} 112V${H}H0z" fill="${c.hot}"/><path d="M0 176L${W} 112V126L0 190z" fill="#FFFFFF"/>
    ${plateText(28, px(58 + Math.max(44, size) * 0.72), shown, 'd', `font-size="${Math.max(44, size)}" fill="${c.text}"`)}
    <g transform="translate(748 100)"><g class="fg-star"><path d="${burst}z" fill="#FF3B30" stroke="#FFFFFF" stroke-width="5" stroke-linejoin="round"/></g><g class="fg-pop">${plateText(0, -4, 'REAL PUSH', 'd', 'font-size="25" text-anchor="middle" fill="#FFFFFF"')}${plateText(0, 23, 'ACTION!', 'd', 'font-size="29" text-anchor="middle" fill="#FFE14D"')}</g></g>
    <rect x="42" y="168" width="336" height="366" rx="44" fill="#FFFFFF" fill-opacity=".42" stroke="#FFFFFF" stroke-width="7"/>
    <ellipse cx="210" cy="512" rx="118" ry="12" fill="#000000" fill-opacity=".22"/>${figure}
    <g clip-path="url(#fg-bubble)"><g class="fg-shine"><path d="M190 160h70L150 540H80z" fill="#FFFFFF" fill-opacity=".5"/></g></g>
    <path d="M72 230Q70 196 104 194" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round"/>
    ${plateText(392, 206, languages.length ? 'Comes with' : 'Accessories sold separately', 'm', `font-size="18" fill="${inkOn(c.hot)}"`)}
    ${gear}${vacant}
    ${plateText(392, 422, fitDisplay(line, displaySize(line, 420, 46), 420), 'd', `font-size="${displaySize(line, 420, 46)}" fill="#FFE14D"`)}
    ${sidekick ? `${plateText(392, 456, 'Sidekick', 'm', `font-size="16" fill="${inkOn(c.hot)}"`)}${plateText(488, 457, fitDisplay(sidekick, 26, 324), 'd', `font-size="26" fill="${inkOn(c.hot)}"`)}` : ''}
    ${plateText(392, 488, fitMonoText(facts, factSize, 420), 'm', `font-size="${factSize}" fill="${inkOn(c.hot)}"`)}
    <g transform="translate(392 506)"><rect width="${px(displayWidth('AGES 0.1.0 AND UP', 22) + 24)}" height="32" fill="#FFFFFF"/>${plateText(12, 24, 'AGES 0.1.0 AND UP', 'd', `font-size="22" fill="${INK}"`)}</g>`;
  return plate({ width: W, height: H, theme: own, css, defs: '<clipPath id="fg-bubble"><rect x="46" y="172" width="328" height="358" rx="40"/></clipPath>', body, title: `${name} as an action figure${languages.length ? `, with ${languages.map((l) => l.name).join(', ')}` : ''}` });
}
