import { displayWidth, fitDisplay, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { signatureFacts } from '../plates/signature/facts.js';
import { keyframes } from '../plates/signature/motion.js';
import { longestGap } from '../plates/signature/surf-life.js';
import { count, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#F3E3C0', text: '#1E1612', secondaryText: '#6B5643', accent: '#D02B1F', cardBg: '#F3E3C0', barBg: '#E4CF9F' };
const W = 840;
const H = 596;
const LOOP = 11;
const BLUE = '#1D4E9E';
const MID = W / 2;

/** A woodblock boxing bill. Each row of the tale of the tape is won by whoever has the bigger number. */
export function renderFightbill(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts(data, options);
  const away = c.bg === OWN.bg ? BLUE : mixColor(BLUE, c.text, 0.35);
  const at = (s) => (s / LOOP) * 100;
  const full = facts.months.filter((m) => m.days.length > 3);
  const best = full.reduce((b, m) => (m.total > (b?.total ?? -1) ? m : b), null);
  const worst = full.reduce((b, m) => (m.total < (b?.total ?? Infinity) ? m : b), null);
  const off = Math.max(0, facts.days.length - facts.activeDays);
  const gap = longestGap(facts.days).days || 0;
  const tape = [
    [facts.activeDays, 'DAYS ON / DAYS OFF', off],
    [facts.maxStreak, 'STREAK / SILENCE', gap],
    [best?.total ?? 0, best && worst && best !== worst ? `${best.label} / ${worst.label}` : 'BEST / WORST MONTH', best === worst ? 0 : worst?.total ?? 0],
  ];
  const rounds = tape.filter(([a, , b]) => a > b).length;
  const verdict = !facts.total ? 'FIGHT POSTPONED' : rounds === 3 ? 'WINS EVERY ROUND' : rounds === 2 ? 'WINS ON POINTS' : rounds === 1 ? 'WINS A ROUND' : 'GOES THE DISTANCE';

  const HIT = 1.1;
  let css = '';
  const rows = tape.map(([a, label, b], i) => {
    const y = 356 + i * 56;
    const t = HIT + 0.75 + i * 0.85;
    const won = a > b;
    css += `.fb-w${i}{animation:fb-w${i} ${LOOP}s linear infinite}${keyframes(`fb-w${i}`, [[0, 'opacity:0;transform:scale(.3)'], [at(t + 0.3), 'opacity:0;transform:scale(.3)'], [at(t + 0.44), 'opacity:1;transform:scale(1.3)'], [at(t + 0.56), 'opacity:1;transform:scale(1)'], [at(LOOP - 0.4), 'opacity:1;transform:scale(1)'], [at(LOOP - 0.15), 'opacity:0;transform:scale(1)'], [100, 'opacity:0;transform:scale(.3)']])}
.fb-a${i}{animation:fb-a${i} ${LOOP}s linear infinite}${keyframes(`fb-a${i}`, [[0, 'transform:translateX(-380px)'], [at(t), 'transform:translateX(-380px)'], [at(t + 0.2), 'transform:translateX(12px)'], [at(t + 0.32), 'transform:none'], [at(LOOP - 0.4), 'transform:none'], [at(LOOP - 0.1), 'transform:translateX(-380px)'], [100, 'transform:translateX(-380px)']])}
.fb-c${i}{animation:fb-c${i} ${LOOP}s linear infinite}${keyframes(`fb-c${i}`, [[0, 'transform:translateX(380px)'], [at(t), 'transform:translateX(380px)'], [at(t + 0.2), 'transform:translateX(-12px)'], [at(t + 0.32), 'transform:none'], [at(LOOP - 0.4), 'transform:none'], [at(LOOP - 0.1), 'transform:translateX(380px)'], [100, 'transform:translateX(380px)']])}`;
    const aw = displayWidth(count(a), 52);
    const bw = displayWidth(count(b), 52);
    const mark = won ? 250 - aw - 24 : W - 250 + bw + 24;
    return `<path d="M44 ${y + 12}H${W - 44}" stroke="${c.text}" stroke-width="2" stroke-opacity=".35"/>${plateText(MID, y - 10, label, 'd ink', 'font-size="25" text-anchor="middle"')}
      <g class="fb-a${i}">${plateText(250, y, count(a), 'd hot', 'font-size="52" text-anchor="end"')}</g><g class="fb-c${i}">${plateText(W - 250, y, count(b), 'd', `font-size="52" fill="${away}"`)}</g>
      ${a === b ? '' : `<g transform="translate(${px(mark)} ${y - 18})"><g class="fb-w${i}"><circle r="15" fill="${won ? c.hot : away}"/><path d="M-7 0l5 6l9 -11" stroke="${c.bg}" stroke-width="4"/></g></g>`}`;
  }).join('');

  const name = facts.name;
  const nameSize = Math.round(Math.min(92, Math.max(40, (330 / displayWidth(name, 100)) * 100)));
  const yearSize = Math.round(Math.min(92, (330 / displayWidth('THE YEAR', 100)) * 100));

  // Two gloves, drawn once facing right and mirrored for the other corner.
  const glove = (fill) => `<rect x="-520" y="-19" width="482" height="38" fill="${fill}"/><path d="M-60 -27h16v54h-16z" fill="${c.bg}" stroke="${c.text}" stroke-width="5"/><path d="M-44 -38Q4 -62 40 -42Q62 -28 60 4Q58 40 16 42H-44z" fill="${fill}" stroke="${c.text}" stroke-width="5" stroke-linejoin="round"/><path d="M-34 -32Q-16 -64 10 -56Q22 -50 12 -36L-6 -12" fill="${fill}" stroke="${c.text}" stroke-width="5" stroke-linejoin="round"/><path d="M28 -18v34M42 -14v26" stroke="${c.text}" stroke-width="4" stroke-linecap="round"/>`;
  const burst = `M${Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; const r = i % 2 ? 44 : 84 + (i % 4) * 7; return `${px(Math.cos(a) * r)} ${px(Math.sin(a) * r * 0.82)}`; }).join('L')}z`;
  const jab = [[0, `transform:translateX(${-330}px)`], [at(0.35), `transform:translateX(${-130}px)`], [at(0.8), `transform:translateX(${-190}px)`], [at(HIT), 'transform:translateX(0)'], [at(HIT + 0.14), `transform:translateX(${-34}px)`], [at(HIT + 0.4), `transform:translateX(${-6}px)`], [at(6.2), `transform:translateX(${-6}px)`], [at(6.5), `transform:translateX(${-120}px)`], [at(6.75), 'transform:translateX(0)'], [at(6.95), `transform:translateX(${-6}px)`], [at(LOOP - 0.6), `transform:translateX(${-6}px)`], [100, `transform:translateX(${-330}px)`]];
  const verdictAt = 6.75;
  css += `
.fb-l{animation:fb-l ${LOOP}s linear infinite}${keyframes('fb-l', jab)}
.fb-pow{animation:fb-pow ${LOOP}s linear infinite}${keyframes('fb-pow', [[0, 'transform:scale(0)'], [at(HIT), 'transform:scale(0)'], [at(HIT + 0.1), 'transform:scale(1.35) rotate(-8deg)'], [at(HIT + 0.3), 'transform:scale(1) rotate(0)'], [at(verdictAt), 'transform:scale(1)'], [at(verdictAt + 0.1), 'transform:scale(1.4) rotate(9deg)'], [at(verdictAt + 0.3), 'transform:scale(1)'], [at(LOOP - 0.6), 'transform:scale(1)'], [at(LOOP - 0.3), 'transform:scale(0)'], [100, 'transform:scale(0)']])}
.fb-all{animation:fb-all ${LOOP}s linear infinite}${keyframes('fb-all', [[0, 'transform:none'], ...[HIT, verdictAt].flatMap((t) => [[at(t), 'transform:none'], [at(t + 0.06), 'transform:translate(-7px,4px)'], [at(t + 0.13), 'transform:translate(6px,-4px)'], [at(t + 0.2), 'transform:translate(-3px,2px)'], [at(t + 0.3), 'transform:none']]), [100, 'transform:none']])}
.fb-v{transform-box:fill-box;transform-origin:center;transform:rotate(-4deg);animation:fb-v ${LOOP}s linear infinite}${keyframes('fb-v', [[0, 'opacity:0;transform:scale(2.8) rotate(-12deg)'], [at(verdictAt), 'opacity:0;transform:scale(2.8) rotate(-12deg)'], [at(verdictAt + 0.16), 'opacity:1;transform:scale(.94) rotate(-3deg)'], [at(verdictAt + 0.28), 'opacity:1;transform:scale(1) rotate(-4deg)'], [at(LOOP - 0.4), 'opacity:1;transform:scale(1) rotate(-4deg)'], [at(LOOP - 0.15), 'opacity:0;transform:scale(1) rotate(-4deg)'], [100, 'opacity:0;transform:scale(2.8) rotate(-12deg)']])}`;

  const shown = fitDisplay(verdict, 58, 560);
  const vw = displayWidth(shown, 58) + 44;
  const body = `
    <g class="fb-all">
      <rect x="14" y="14" width="${W - 28}" height="${H - 28}" stroke="${c.text}" stroke-width="6"/>
      <rect x="26" y="26" width="${W - 52}" height="42" fill="${c.text}"/>${plateText(MID, 57, fitDisplay(`${count(facts.days.length)} ROUNDS, ONE CORNER EACH`, 30, 720), 'd', `font-size="30" text-anchor="middle" fill="${c.bg}"`)}
      ${plateText(44, px(146), fitDisplay(name, nameSize, 330), 'd hot', `font-size="${nameSize}"`)}${plateText(W - 44, px(146), 'THE YEAR', 'd', `font-size="${yearSize}" text-anchor="end" fill="${away}"`)}
      ${plateText(46, 172, fitMonoText(`${count(facts.total)} contributions thrown`, 17, 330), 'm ink', 'font-size="17"')}${plateText(W - 46, 172, fitMonoText(facts.range ? facts.range.toLowerCase() : 'undefeated so far', 17, 330), 'm ink', 'font-size="17" text-anchor="end"')}
      <g transform="translate(${MID} 238)"><path class="fb-pow" d="${burst}" fill="#F5B82E" stroke="${c.text}" stroke-width="5" stroke-linejoin="round"/></g>
      <g transform="translate(${MID - 62} 238)"><g class="fb-l">${glove(c.hot)}</g></g><g transform="translate(${MID + 62} 238) scale(-1 1)"><g class="fb-l">${glove(away)}</g></g>
      ${rows}
      <g transform="translate(${MID} 528)"><g class="fb-v"><rect x="${px(-vw / 2)}" y="-30" width="${px(vw)}" height="62" fill="${c.hot}" stroke="${c.text}" stroke-width="4"/>${plateText(0, 21, shown, 'd', 'font-size="58" text-anchor="middle" fill="#FFF6E2"')}</g></g>
    </g>`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${facts.fullName} versus the year: ${facts.activeDays} days on, ${off} days off. ${verdict.toLowerCase()}.` });
}
