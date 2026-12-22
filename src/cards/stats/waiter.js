import { displaySize, displayWidth, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { signatureFacts } from '../plates/signature/facts.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#C22F22', text: '#FFF4DC', secondaryText: '#FFD9B8', accent: '#FFD23F', cardBg: '#C22F22', barBg: '#9E2118' };
const W = 840;
const H = 560;
const LOOP = 7;
const INK = '#2B0F12';
const CREAM = '#FFF4DC';
const TRAY = { x: 652, y: 304 };
const TALL = 236; // the most room a stack gets
const MOST = 48; // more plates than this and one plate stands for several days
const RIMS = ['#3D7BFF', '#FFD23F', '#21B8A6', '#FF8FB8'];
const UP = 1; // the top plate leaves
const DOWN = 2.7; // and comes back

/** A waiter carrying one plate for every day of the current streak. */
export function renderWaiter(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const streak = Math.max(0, Number(facts.currentStreak) || 0);
  const best = Math.max(streak, Number(facts.maxStreak) || 0);
  const each = Math.max(1, Math.ceil(streak / MOST));
  const plates = Math.ceil(streak / each);
  const thick = plates ? Math.min(16, TALL / plates) : 16;
  const at = (s) => (s / LOOP) * 100;

  // The landing sets everything rocking, and the rocking dies away before the loop starts over.
  const rock = (name, size) => keyframes(name, [
    [0, 'transform:none'], [at(UP - 0.3), `transform:rotate(${px(size * 0.2)}deg)`], [at(UP), 'transform:none'], [at(DOWN), 'transform:none'],
    ...[1, -0.92, 0.74, -0.56, 0.36, -0.2, 0.08].map((k, i) => [at(DOWN + 0.28 + i * 0.5), `transform:rotate(${px(size * k)}deg)`]),
    [100, 'transform:none'],
  ]);
  const topY = TRAY.y - plates * thick;
  const away = -(topY + 70);
  let css = `.wt-b{transform-origin:544px 506px;animation:wt-b ${LOOP}s ease-in-out infinite}${rock('wt-b', -2.4)}
.wt-s{animation:wt-s ${LOOP}s ease-in-out infinite}${rock('wt-s', 3)}
.wt-arm{transform-origin:516px 366px;animation:wt-arm ${LOOP}s ease-in-out infinite}${rock('wt-arm', 26)}
.wt-leg{transform-origin:532px 446px;animation:wt-leg ${LOOP}s ease-in-out infinite}${rock('wt-leg', -13)}
.wt-drop{opacity:0;animation:wt-drop ${LOOP}s linear infinite}${keyframes('wt-drop', [[0, 'opacity:0;transform:none'], [at(DOWN), 'opacity:0;transform:none'], [at(DOWN + 0.1), 'opacity:1;transform:none'], [at(DOWN + 0.8), 'opacity:0;transform:translate(-16px,14px)'], [100, 'opacity:0;transform:none']])}
.wt-tail{transform-origin:786px 512px;animation:wt-tail 1.1s ease-in-out infinite alternate}@keyframes wt-tail{from{transform:rotate(-7deg)}to{transform:rotate(11deg)}}`;
  if (plates) {
    css += `
.wt-top{transform-box:fill-box;transform-origin:center;animation:wt-top ${LOOP}s linear infinite}${keyframes('wt-top', [[0, 'transform:none'], [at(UP), 'transform:none;animation-timing-function:cubic-bezier(.2,.6,.5,1)'], [at((UP + DOWN) / 2), `transform:translateY(${px(away)}px) rotate(360deg);animation-timing-function:cubic-bezier(.5,0,.8,.4)`], [at(DOWN), 'transform:rotate(720deg)'], [at(DOWN) + 0.02, 'transform:none'], [100, 'transform:none']])}
.wt-eye{animation:wt-eye ${LOOP}s ease-in-out infinite}${keyframes('wt-eye', [[0, 'transform:none'], [at(UP), 'transform:none'], [at(UP + 0.4), 'transform:translateY(-3px)'], [at(DOWN - 0.3), 'transform:translateY(-3px)'], [at(DOWN), 'transform:none'], [100, 'transform:none']])}`;
  }

  // Side on, a plate is a wide rim over a narrow foot.
  const dish = (i) => {
    const y = TRAY.y - i * thick;
    const half = 55 - (i % 3) * 2;
    const line = thick >= 9 ? 2.5 : 1.4;
    return `<path${i === plates - 1 ? ' class="wt-top"' : ''} d="M${TRAY.x - half} ${px(y - thick + line / 2)}h${half * 2}q-4 ${px(thick * 0.75)} -24 ${px(thick - line)}h-${half * 2 - 48}q-20 -${px(thick * 0.25)} -24 -${px(thick - line)}z" fill="${i % 4 === 3 ? RIMS[Math.floor(i / 4) % RIMS.length] : CREAM}" stroke="${INK}" stroke-width="${line}" stroke-linejoin="round"/>`;
  };
  // Each fifth of the stack leans on the one below it, so the lean adds up towards the top.
  const fifth = Math.max(1, Math.ceil(plates / 5));
  const lean = (from) => {
    if (from >= plates) return '';
    const own5 = Array.from({ length: Math.min(fifth, plates - from) }, (_, i) => dish(from + i)).join('');
    return `<g class="wt-s" style="transform-origin:${TRAY.x}px ${px(TRAY.y - from * thick)}px">${own5}${lean(from + fifth)}</g>`;
  };

  const waiter = `<ellipse cx="548" cy="512" rx="62" ry="8" fill="${INK}" fill-opacity=".3"/><g class="wt-b">
    <g class="wt-leg"><path d="M532 446L496 478L462 462" stroke="${INK}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><path d="M466 446q-20 -2 -22 20l18 14z" fill="${INK}"/></g>
    <path d="M548 440V498" stroke="${INK}" stroke-width="25"/><path d="M534 494h34q18 2 20 16h-54z" fill="${INK}"/>
    <g class="wt-arm"><path d="M516 366L470 350L440 312" stroke="${INK}" stroke-width="29" stroke-linecap="round" stroke-linejoin="round"/><path d="M516 366L470 350L440 312" stroke="${CREAM}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><circle cx="436" cy="306" r="13" fill="#F2B48C" stroke="${INK}" stroke-width="4.5"/></g>
    <path d="M506 350q36 -18 74 0l-4 98h-66z" fill="${CREAM}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M506 350l22 -8l15 48l17 -48l20 8l-4 62h-66z" fill="${INK}"/><path d="M508 412h70l6 66q-40 14 -82 0z" fill="${CREAM}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="543" cy="402" r="3" fill="${CREAM}"/>
    <path d="M572 364L618 364L${TRAY.x} 326" stroke="${INK}" stroke-width="29" stroke-linecap="round" stroke-linejoin="round"/><path d="M572 364L618 364L${TRAY.x} 326" stroke="${CREAM}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><path d="M${TRAY.x - 20} 314h40q0 18 -20 18t-20 -18z" fill="#F2B48C" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <circle cx="540" cy="304" r="36" fill="#F2B48C" stroke="${INK}" stroke-width="5"/><path d="M503 306q-6 -44 36 -44q34 0 38 28q-30 -10 -52 -4q-14 4 -22 20z" fill="${INK}"/><circle cx="554" cy="300" r="7.5" fill="#FFFFFF" stroke="${INK}" stroke-width="2.5"/><circle cx="572" cy="299" r="6" fill="#FFFFFF" stroke="${INK}" stroke-width="2.5"/><g class="wt-eye"><circle cx="556" cy="299" r="3.4" fill="${INK}"/><circle cx="573" cy="298" r="3" fill="${INK}"/></g><path d="M546 319q9 -10 18 -3q9 -6 17 2q-8 7 -17 2q-9 6 -18 -1z" fill="${INK}"/>
    <path d="M528 340l14 7l14 -7v16l-14 -7l-14 7z" fill="${c.hot}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <g class="wt-drop" fill="#8FDBFF" stroke="${INK}" stroke-width="2.5"><path d="M496 282q-12 8 -6 15q9 3 6 -15zM506 258q-13 4 -9 13q9 5 9 -13z"/></g>
    <path d="M${TRAY.x - 72} ${TRAY.y}h144q-4 11 -16 11h-112q-12 0 -16 -11z" fill="#C9D3DF" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>${lean(0)}</g>`;

  // The cat has seen how this ends.
  const cat = `<g transform="translate(-22 0)"><path class="wt-tail" d="M786 512q34 0 30 -34" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M734 516q-6 -54 28 -58q34 4 30 58z" fill="${INK}"/><path d="M738 446l-2 -30l17 12h16l17 -12l-2 30q-2 20 -23 20t-23 -20z" fill="${INK}"/><circle cx="752" cy="440" r="6" fill="#FFD23F"/><circle cx="771" cy="440" r="6" fill="#FFD23F"/><g class="wt-eye"><path d="M752 435v7M771 435v7" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g><path d="M757 452l4 4l4 -4" stroke="${CREAM}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const shards = !streak && best ? `<g fill="${CREAM}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M626 514l10 -22l24 12l-6 10zM668 514l4 -15l20 6l2 9zM640 488l16 -6l6 14zM696 498l12 -4l3 12z"/></g>` : '';

  // The best streak is a mark on the wall. When it is out of reach of the picture, it says so.
  const markY = TRAY.y - (best / each) * thick;
  const reach = markY >= 44;
  const lineY = reach ? markY : 58;
  const label = best === streak ? 'BEST YET' : `BEST ${count(best)}`;
  const mark = !streak || !best ? '' : `<path d="M${TRAY.x - 78} ${px(lineY)}H${W - 22}" stroke="${c.hot}" stroke-width="4" stroke-dasharray="9 8"/>${plateText(W - 22, px(lineY - 9), label, 'd hot', `font-size="${displaySize(label, 104, 28)}" text-anchor="end"`)}${reach ? '' : `<path d="M${TRAY.x - 58} 40v-20m-9 9l9 -10l9 10" stroke="${c.hot}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`}`;

  const lines = streak ? ["DON'T", 'DROP IT'] : best ? ['THE TRAY', 'IS EMPTY'] : ['NO PLATES', 'YET'];
  const size = Math.min(...lines.map((l) => displaySize(l, 384, 124)));
  const cap = size * 0.75;
  const days = streak ? count(streak) : count(best);
  const daySize = displaySize(days, 190, 122);
  const unit = streak ? [streak === 1 ? 'DAY' : 'DAYS', 'IN A ROW'] : ['DAYS WAS', 'THE BEST'];
  const unitX = px(26 + displayWidth(days, daySize) + 16);
  const note = !streak ? 'One contribution adds a plate.' : each > 1 ? `One plate for every ${each} days.` : 'One plate for every day.';
  const y1 = 30 + cap;
  const y2 = y1 + 14 + cap;
  const y3 = y2 + 34 + daySize * 0.75;
  const tiles = Array.from({ length: 15 }, (_, i) => `<path d="M${px(420 + (i - 7.5) * 62)} 494h62l${px((i - 7) * 14)} 66h-${px(62 + 14)}z" fill="${i % 2 ? INK : CREAM}"/>`).join('');
  const body = `
    <path d="M0 396H${W}" stroke="${mixColor(c.bg, '#000000', 0.28)}" stroke-width="10"/><path d="M0 401H${W}V494H0z" fill="${mixColor(c.bg, '#000000', 0.16)}"/><path d="${Array.from({ length: 12 }, (_, i) => `M${35 + i * 70} 401V494`).join('')}" stroke="${mixColor(c.bg, '#000000', 0.28)}" stroke-width="4"/>
    <rect y="494" width="${W}" height="66" fill="${CREAM}"/>${tiles}<path d="M0 494H${W}" stroke="${INK}" stroke-width="5"/>
    ${mark}${shards}${cat}${waiter}
    ${lines.map((l, i) => plateText(26, px(i ? y2 : y1), l, 'd ink', `font-size="${size}"`)).join('')}
    ${best ? `${plateText(26, px(y3), days, 'd hot', `font-size="${daySize}"`)}${unit.map((l, i) => plateText(unitX, px(y3 - (i ? 0 : 44)), l, 'd ink', 'font-size="42"')).join('')}` : ''}
    ${plateText(28, px((best ? y3 : y2) + 32), fitMonoText(note, 17, 390), 'm ink', 'font-size="17"')}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${facts.fullName}: ${streak ? `a waiter balances ${count(streak)} days in a row` : 'a waiter with an empty tray'}, best streak ${count(best)}` });
}
