import { displaySize, fitDisplay, plate, plateText } from '../../svg/plate.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, firstName, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#FFE7A0', text: '#1B1B3A', secondaryText: '#6B5A2A', accent: '#2456E6', cardBg: '#FFE7A0', barBg: '#F3D57C' };
const W = 840;
const H = 600;
const INK = '#1B1B3A';
const LOOPS = ['#FF4D4D', '#FFC22E', '#38C172', '#A05CF0', '#FF7AC0', '#FF8A2A'];

/** The year as a box of cereal, with everything shipped listed as nutrition. */
export function renderCereal(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const name = String(options.name || data?.name || data?.login || options.username || 'Developer');
  const first = firstName(name).toUpperCase();
  const parts = [['Commits', data?.totalCommits], ['Pull requests', data?.yearPullRequests ?? data?.pullRequests], ['Reviews', data?.reviews], ['Issues', data?.yearIssues ?? data?.issues]].map(([label, n]) => [label, Number(n) || 0]);
  const sum = parts.reduce((s, [, n]) => s + n, 0);
  const share = (n) => (!sum || !n ? '0%' : n / sum < 0.01 ? '<1%' : `${Math.round((n / sum) * 100)}%`);
  const total = Number(data?.totalContributions) || 0;
  const streak = Number(data?.maxStreak) || 0;

  const css = `
.cr-box{transform-origin:210px 560px;animation:cr-box 3.2s ease-in-out infinite}${keyframes('cr-box', [[0, 'transform:none'], [70, 'transform:none'], [75, 'transform:rotate(-1.6deg)'], [80, 'transform:rotate(1.4deg)'], [85, 'transform:rotate(-1deg)'], [90, 'transform:none'], [100, 'transform:none']])}
.cr-o{animation:cr-o 3.2s linear infinite}${keyframes('cr-o', [[0, 'transform:translateY(-150px) rotate(0deg);opacity:0'], [6, 'transform:translateY(-138px) rotate(30deg);opacity:1;animation-timing-function:ease-in'], [46, 'transform:translateY(0) rotate(260deg);opacity:1'], [54, 'transform:translateY(-16px) rotate(300deg);opacity:1'], [62, 'transform:translateY(0) rotate(330deg);opacity:1'], [92, 'transform:translateY(5px) rotate(340deg);opacity:1'], [100, 'transform:translateY(12px) rotate(350deg);opacity:0']])}
.cr-milk{animation:cr-milk 1.6s ease-in-out infinite alternate}@keyframes cr-milk{from{transform:translateX(-5px)}to{transform:translateX(5px)}}
.cr-sun{transform-origin:210px 330px;animation:cr-sun 40s linear infinite}@keyframes cr-sun{to{transform:rotate(360deg)}}
.cr-drop{opacity:0;animation:cr-drop 1.6s ease-out infinite}@keyframes cr-drop{0%{transform:none;opacity:0}20%{opacity:1}70%{transform:translateY(-34px);opacity:1}100%{transform:translateY(0);opacity:0}}`;

  const hoop = (color) => `<circle r="15" stroke="${INK}" stroke-width="17"/><circle r="15" stroke="${color}" stroke-width="11"/><path d="M-13 -9a16 16 0 0 1 9 -7" stroke="#FFFFFF" stroke-opacity=".7" stroke-width="3.5" stroke-linecap="round"/>`;
  const falling = !total && !sum ? '' : Array.from({ length: 11 }, (_, i) => `<g transform="translate(${108 + ((i * 67) % 206)} ${424 - (i % 3) * 8})"><g class="cr-o" style="animation-delay:${px(-i * 0.291)}s">${hoop(LOOPS[i % LOOPS.length])}</g></g>`).join('');
  const rays = Array.from({ length: 18 }, (_, i) => `<path d="M210 330L186 -40H234z" transform="rotate(${i * 20} 210 330)"/>`).join('');
  const brand = `${first}'S`;

  const x = 440;
  const right = 804;
  const row = (y, label, value, pct, bold) => `${plateText(x + 16, y, label, bold ? 'd' : 'm', `font-size="${bold ? 24 : 18}" fill="${INK}"`)}${plateText(right - 88, y, value, 'd', `font-size="24" text-anchor="end" fill="${INK}"`)}${pct ? plateText(right - 16, y, pct, 'd', `font-size="24" text-anchor="end" fill="${INK}"`) : ''}<path d="M${x + 16} ${y + 11}H${right - 16}" stroke="${INK}" stroke-width="2"/>`;
  const amount = count(total);
  const amountSize = displaySize(amount, 170, 64);
  const body = `
    <path d="M0 540H${W}V${H}H0z" fill="${c.step(0.16)}"/><path d="M0 540H${W}" stroke="${c.step(0.3)}" stroke-width="4"/>
    <g class="cr-box"><path d="M384 40L408 62V540L384 560z" fill="#16389C"/><rect x="36" y="40" width="348" height="520" fill="${c.hot}"/><path d="M36 40L56 18H404L384 40z" fill="#EFE3C2"/><path d="M384 40L404 18L408 62z" fill="#CDBB8C"/>
      <g clip-path="url(#cr-front)"><g class="cr-sun" fill="#FFFFFF" fill-opacity=".13">${rays}</g>
        ${plateText(210, 88, fitDisplay(brand, displaySize(brand, 300, 40), 310), 'd', `font-size="${displaySize(brand, 300, 40)}" text-anchor="middle" fill="#FFE14D"`)}
        <g transform="rotate(-4 210 180)">${plateText(214, 186, 'COMMIT', 'd', `font-size="96" text-anchor="middle" fill="${INK}"`)}${plateText(210, 181, 'COMMIT', 'd', 'font-size="96" text-anchor="middle" fill="#FFFFFF"')}${plateText(214, 262, 'CRUNCH', 'd', `font-size="96" text-anchor="middle" fill="${INK}"`)}${plateText(210, 257, 'CRUNCH', 'd', 'font-size="96" text-anchor="middle" fill="#FFE14D"')}</g>
        <ellipse cx="210" cy="430" rx="136" ry="27" fill="#C9D6F5" stroke="${INK}" stroke-width="5"/><g class="cr-milk"><ellipse cx="210" cy="434" rx="118" ry="19" fill="#FFFFFF"/></g>
        ${falling}
        <circle class="cr-drop" cx="124" cy="416" r="6" fill="#FFFFFF"/><circle class="cr-drop" style="animation-delay:-.7s" cx="292" cy="414" r="7" fill="#FFFFFF"/>
        <path d="M74 432Q82 526 160 530H260Q338 526 346 432Q330 458 210 458T74 432z" fill="#FF5A4D" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M96 474Q110 512 160 516" stroke="#FFFFFF" stroke-opacity=".6" stroke-width="7" stroke-linecap="round"/>
      </g></g>
    <rect x="${x + 7}" y="31" width="${right - x}" height="529" fill="#000000" fill-opacity=".18"/><rect x="${x}" y="24" width="${right - x}" height="529" fill="#FFFFFF" stroke="${INK}" stroke-width="5"/>
    ${plateText(x + 14, 78, 'NUTRITION FACTS', 'd', `font-size="${displaySize('NUTRITION FACTS', right - x - 30, 60)}" fill="${INK}"`)}
    <path d="M${x + 16} 92H${right - 16}" stroke="${INK}" stroke-width="2"/>
    ${plateText(x + 16, 116, '1 serving per box', 'm', `font-size="17" fill="${INK}"`)}${plateText(x + 16, 142, 'Serving size', 'd', `font-size="23" fill="${INK}"`)}${plateText(right - 16, 142, '1 year', 'd', `font-size="23" text-anchor="end" fill="${INK}"`)}
    <path d="M${x + 16} 160H${right - 16}" stroke="${INK}" stroke-width="13"/>
    ${plateText(x + 16, 220, 'Contributions', 'd', `font-size="29" fill="${INK}"`)}${plateText(right - 16, 220, amount, 'd', `font-size="${amountSize}" text-anchor="end" fill="${INK}"`)}
    <path d="M${x + 16} 238H${right - 16}" stroke="${INK}" stroke-width="8"/>
    ${plateText(right - 16, 262, '% of the mix', 'd', `font-size="18" text-anchor="end" fill="${INK}"`)}<path d="M${x + 16} 271H${right - 16}" stroke="${INK}" stroke-width="2"/>
    ${parts.map(([label, n], i) => row(299 + i * 38, label, count(n), share(n), !i)).join('')}
    <path d="M${x + 16} 430H${right - 16}" stroke="${INK}" stroke-width="13"/>
    ${plateText(x + 16, 464, 'Longest streak', 'm', `font-size="18" fill="${INK}"`)}${plateText(right - 16, 464, `${count(streak)} day${streak === 1 ? '' : 's'}`, 'd', `font-size="24" text-anchor="end" fill="${INK}"`)}<path d="M${x + 16} 475H${right - 16}" stroke="${INK}" stroke-width="2"/>
    ${plateText(x + 16, 504, sum ? 'Ingredients: mostly coffee.' : 'Empty box. Add some commits.', 'm', `font-size="15" fill="${INK}"`)}${plateText(x + 16, 530, 'May contain merge conflicts.', 'm', `font-size="15" fill="${INK}"`)}`;
  return plate({ width: W, height: H, theme: own, css, defs: '<clipPath id="cr-front"><rect x="36" y="40" width="348" height="520"/></clipPath>', body, title: `${name}'s year as a box of cereal: ${parts.map(([label, n]) => `${count(n)} ${label.toLowerCase()}`).join(', ')}` });
}
