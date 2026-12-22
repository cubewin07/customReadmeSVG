import { displaySize, displayWidth, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { shortDate, signatureFacts } from '../plates/signature/facts.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, firstName, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#C2185B', text: '#FFF3DC', secondaryText: '#FFC2D6', accent: '#FFD23F', cardBg: '#C2185B', barBg: '#A0124A' };
const W = 840;
const H = 570;
const INK = '#2B0B33';
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = { JAN: 'January', FEB: 'February', MAR: 'March', APR: 'April', MAY: 'May', JUN: 'June', JUL: 'July', AUG: 'August', SEP: 'September', OCT: 'October', NOV: 'November', DEC: 'December' };
const TURN = 3.6;

/** What the octopus has to say. Each fortune is a silly line with the real number behind it. */
function fortunes(facts) {
  if (!facts.total) return [['A great first commit lies ahead', 'Nothing to read so far']];
  const byDay = DAYS.map((_, i) => facts.days.filter((d) => d.weekday === i).reduce((s, d) => s + d.count, 0));
  const best = byDay.indexOf(Math.max(...byDay));
  const month = facts.months.reduce((a, b) => (b.total > a.total ? b : a));
  let rest = 0;
  let longest = 0;
  facts.days.forEach((d) => { rest = d.count ? 0 : rest + 1; longest = Math.max(longest, rest); });
  return [
    [`${DAYS[best]}s will never be free`, `${count(byDay[best])} contributions fell on one`],
    [`${MONTHS[month.label] || 'One month'} brings great labour`, `${count(month.total)} contributions that month`],
    longest > 1 && [`You will rest for ${count(longest)} days`, 'It happened once. It may again'],
    facts.maxStreak > 1 && [`Beware the ${count(facts.maxStreak)} day itch`, 'That was the longest streak'],
    facts.peak && [`Your lucky number is ${count(facts.peak.count)}`, `Contributions on ${shortDate(facts.peak.date)}`],
  ].filter(Boolean);
}

/** Breaks a fortune into at most three lines of display type. */
function lines(text, size, room) {
  const out = [''];
  for (const word of text.split(' ')) {
    const next = out[out.length - 1] ? `${out[out.length - 1]} ${word}` : word;
    if (displayWidth(next, size) <= room) out[out.length - 1] = next;
    else out.push(word);
  }
  return out;
}

/** A fortune-telling octopus in a slot machine. It prints one ticket at a time, all of them about the past year. */
export function renderOracle(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const told = fortunes(facts);
  const loop = px(told.length * TURN);
  const at = (s) => (s / loop) * 100;

  let css = `
.oc-ball{animation:oc-ball ${TURN / 2}s ease-in-out infinite alternate}@keyframes oc-ball{from{opacity:.25}to{opacity:.95}}
.oc-mist{transform-origin:206px 372px;animation:oc-mist 7s linear infinite}@keyframes oc-mist{to{transform:rotate(360deg)}}
.oc-body{animation:oc-body 1.8s ease-in-out infinite alternate}@keyframes oc-body{to{transform:translateY(-7px)}}
.oc-eye{transform-box:fill-box;transform-origin:center;animation:oc-eye ${TURN}s linear infinite}@keyframes oc-eye{0%,7%{transform:scaleY(.08)}12%,100%{transform:none}}
.oc-b{animation:oc-b 1s step-end infinite}@keyframes oc-b{50%{opacity:.3}}`;
  const arms = [
    ['M150 292Q88 300 92 356Q96 392 126 376', '150px 292px', 7, 1.7], ['M262 292Q324 300 320 356Q316 392 286 376', '262px 292px', -7, 1.5],
    ['M164 312Q118 346 138 398Q152 420 170 402', '164px 312px', -5, 1.3], ['M248 312Q294 346 274 398Q260 420 242 402', '248px 312px', 5, 1.9],
  ].map(([d, origin, turn, t], i) => {
    css += `.oc-a${i}{transform-origin:${origin};animation:oc-a${i} ${t}s ease-in-out infinite alternate}@keyframes oc-a${i}{from{transform:rotate(${-turn}deg)}to{transform:rotate(${turn}deg)}}`;
    return `<g class="oc-a${i}"><path d="${d}" stroke="${INK}" stroke-width="31" stroke-linecap="round"/><path d="${d}" stroke="#FF8A5C" stroke-width="21" stroke-linecap="round"/><path d="${d}" stroke="#FFC4A3" stroke-width="5" stroke-linecap="round" stroke-dasharray=".1 13"/></g>`;
  });

  const octopus = `<g class="oc-body">${arms[0]}${arms[1]}
      <path d="M130 316q-16 -132 76 -134q92 2 76 134q-6 18 -22 6q-14 16 -28 0q-12 16 -26 0q-14 16 -26 0q-14 16 -28 0q-16 12 -22 -6z" fill="#FF8A5C" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="178" cy="268" r="17" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5"/><circle cx="234" cy="268" r="17" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5"/><g class="oc-eye"><circle cx="181" cy="274" r="8" fill="${INK}"/></g><g class="oc-eye"><circle cx="231" cy="274" r="8" fill="${INK}"/></g>
      <path d="M196 298q10 9 20 0" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/><circle cx="152" cy="292" r="8" fill="#F2557A"/><circle cx="260" cy="292" r="8" fill="#F2557A"/>
      <path d="M142 214q64 -34 128 0q10 -22 -10 -40q-54 -34 -108 0q-20 18 -10 40z" fill="#6A2BE8" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M160 172q18 -46 74 -54q-12 20 14 50q-44 -14 -88 4z" fill="#6A2BE8" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M206 180l5 11 12 1 -9 8 3 12 -11 -6 -11 6 3 -12 -9 -8 12 -1z" fill="#FFD23F" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g>`;
  const ball = `<path d="M160 426h92l12 24H148z" fill="#FFD23F" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="206" cy="372" r="59" fill="#4AD6E0" stroke="${INK}" stroke-width="5"/><circle class="oc-ball" cx="206" cy="372" r="54" fill="#F4FDFF"/><g class="oc-mist"><path d="M176 352q22 -24 46 -4t26 28M168 388q26 26 58 8" stroke="#8A5CF0" stroke-width="7" stroke-linecap="round"/></g><path d="M170 356q8 -20 26 -26" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round"/>`;

  const gold = '#FFB72B';
  const bulbs = Array.from({ length: 13 }, (_, i) => `<circle${i % 2 ? ' class="oc-b"' : ''} cx="${50 + i * 26}" cy="112" r="6" fill="#FFF3B8" stroke="${INK}" stroke-width="2.5"/>`).join('');
  const cabinet = `<path d="M36 124H376V548H36z" fill="#5B1A8C" stroke="${INK}" stroke-width="6"/><path d="M24 100q0 -70 182 -70t182 70v26H24z" fill="${gold}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>${plateText(206, 90, 'ASK THE OCTOPUS', 'd', `font-size="40" text-anchor="middle" fill="${INK}"`)}${bulbs}
    <rect x="58" y="142" width="296" height="314" rx="12" fill="#1A1446" stroke="${gold}" stroke-width="9"/><path d="M66 150h64q-6 120 -64 196zM346 150h-64q6 120 64 196z" fill="${mixColor('#C2185B', '#000000', 0.12)}"/><path d="M90 150q0 100 -24 160M112 150q-2 90 -30 170M322 150q0 100 24 160M300 150q2 90 30 170" stroke="#000000" stroke-opacity=".25" stroke-width="5"/>
    <g clip-path="url(#oc-glass)"><g transform="translate(206 456) scale(.87) translate(-206 -456)">${octopus}${ball}${arms[2]}${arms[3]}</g></g><path d="M82 176L62 226M112 166L62 292" stroke="#FFFFFF" stroke-opacity=".3" stroke-width="10" stroke-linecap="round"/>
    <rect x="58" y="474" width="130" height="50" rx="8" fill="${gold}" stroke="${INK}" stroke-width="5"/>${plateText(123, 509, '1 COMMIT', 'd', `font-size="28" text-anchor="middle" fill="${INK}"`)}<circle cx="224" cy="499" r="21" fill="#E8ECF7" stroke="${INK}" stroke-width="5"/><path d="M224 489v20" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M272 488h78M272 499h78M272 510h78" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><rect x="366" y="240" width="18" height="280" rx="6" fill="${INK}"/>`;

  // The slot is on the machine's right side, and each ticket slides out of it.
  const TX = 384;
  const TW = 428;
  const tickets = told.map(([text, proof], i) => {
    const t = i * TURN;
    const last = i === told.length - 1;
    css += `.oc-t${i}{${last ? '' : 'transform:translateX(-460px);'}animation:oc-t${i} ${loop}s linear infinite}${keyframes(`oc-t${i}`, [[0, 'transform:translateX(-460px)'], [at(t + 0.35), 'transform:translateX(-460px)'], [at(t + 0.6), 'transform:translateX(-300px)'], [at(t + 0.7), 'transform:translateX(-300px)'], [at(t + 0.95), 'transform:translateX(-120px)'], [at(t + 1.05), 'transform:translateX(-120px)'], [at(t + 1.3), 'transform:none'], [at(t + TURN - 0.3), 'transform:none'], [at(t + TURN - 0.02), 'transform:translateY(420px) rotate(9deg)'], [100, 'transform:translateY(420px) rotate(9deg)']])}`;
    const words = text.toUpperCase();
    const set3 = lines(words, 50, TW - 74).length > 2;
    let size = set3 ? 50 : 60;
    while (size > 30 && (lines(words, size, TW - 74).length > 3 || lines(words, size, TW - 74).some((l) => displayWidth(l, size) > TW - 74))) size -= 2;
    const set = lines(words, size, TW - 74);
    const y0 = 378 - ((set.length - 1) * size * 0.94) / 2 + size * 0.36;
    return `<g class="oc-t${i}"><path d="M${TX - 4} 252H${TX + TW - 14}q0 14 14 14V494q-14 0 -14 14H${TX - 4}z" fill="#FFF3DC" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M${TX + 22} 254V506" stroke="${INK}" stroke-width="3" stroke-dasharray="3 9"/>
      ${plateText(TX + 40, 288, `FORTUNE ${i + 1} OF ${told.length}`, 'm', `font-size="15" fill="#8A5A70"`)}${set.map((l, k) => plateText(TX + 40, px(y0 + k * size * 0.94), l, 'd', `font-size="${size}" fill="${k % 2 ? '#C2185B' : INK}"`)).join('')}
      ${plateText(TX + 40, 486, fitMonoText(proof, 17, TW - 70), 'm', `font-size="17" fill="${INK}"`)}</g>`;
  }).join('');

  const who = firstName(facts.fullName).toUpperCase();
  const head = facts.total ? 'IT SEES ALL' : 'IT SEES NOTHING';
  const s1 = displaySize(head, 400, 104);
  const sub = facts.total ? `IT SAW ${who} PUSH ${count(facts.total)}` : 'YET';
  const s2 = displaySize(sub, 400, 46);
  const body = `
    <path d="M0 520H${W}V${H}H0z" fill="${c.step(0.16)}"/>
    ${plateText(410, px(40 + s1 * 0.75), head, 'd ink', `font-size="${s1}"`)}${plateText(412, px(58 + s1 * 0.75 + s2 * 0.75), sub, 'd hot', `font-size="${s2}"`)}
    ${plateText(413, px(90 + s1 * 0.75 + s2 * 0.75), fitMonoText(facts.total ? 'All of it already happened.' : 'Ask again after a commit.', 16, 400), 'm ink', 'font-size="16"')}
    <g clip-path="url(#oc-out)">${tickets}</g>${cabinet}`;
  const defs = '<clipPath id="oc-glass"><rect x="63" y="147" width="286" height="304" rx="8"/></clipPath><clipPath id="oc-out"><path d="M380 236H840V570H380z"/></clipPath>';
  return plate({ width: W, height: H, theme: own, css, defs, body, title: `An octopus tells ${facts.fullName}'s fortune: ${told.map(([a, b]) => `${a} (${b})`).join('; ')}` });
}
