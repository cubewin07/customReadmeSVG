import { displaySize, displayWidth, fitDisplay, fitMonoText, plate, plateText } from '../../svg/plate.js';
import { count, inks, ownTheme, px } from '../variants.js';
import { signatureFacts } from './signature/facts.js';
import { keyframes } from './signature/motion.js';

const OWN = { bg: '#D9A066', text: '#2A1A10', secondaryText: '#6B4423', accent: '#C8202F', cardBg: '#D9A066', barBg: '#C48B52' };
const W = 840;
const H = 600;
const INK = '#2A1A10';
const LOOP = 13;
const MONTHS = { JAN: 'January', FEB: 'February', MAR: 'March', APR: 'April', MAY: 'May', JUN: 'June', JUL: 'July', AUG: 'August', SEP: 'September', OCT: 'October', NOV: 'November', DEC: 'December' };
const CENTRE = [420, 340];
/** Where each clue hangs: x, y, tilt, paper. */
const SPOTS = [[36, 164, -4, '#FFF7E3'], [588, 158, 3.5, '#FFE98A'], [52, 318, 3, '#CFE8FF'], [580, 312, -3, '#FFF7E3'], [40, 462, -2.5, '#FFD0D8'], [592, 462, 2.5, '#D5F2CF']];
const PAPER = 212;

/** A detective's cork board: the facts about an account pinned up and tied together with red string. */
export function renderCasefile(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const at = (s) => (s / LOOP) * 100;
  const login = String(data?.login || options.username || 'developer');
  const name = String(options.name || data?.name || login);
  const total = data?.calendar?.totalContributions ?? data?.totalContributions ?? 0;
  const month = signatureFacts({ weeks: data?.calendar?.weeks || data?.weeks }, options).months.reduce((a, b) => (b.total > (a?.total || 0) ? b : a), null);
  const year = /^(\d{4})/.exec(String(data?.createdAt || ''))?.[1];
  const languages = (Array.isArray(data?.topLanguages) ? data.topLanguages : []).map((l) => String(l?.name || '')).filter(Boolean);
  const stars = data?.totalStars || 0;
  const repos = data?.repositories || 0;

  const clues = [
    languages[0] && ['Weapon of choice', languages[0], languages[1] ? `or ${languages[1]}` : 'works alone'],
    data?.topRepo?.name && ['Known hideout', data.topRepo.name, 'most starred'],
    year && ['At large since', year, 'joined GitHub'],
    month && ['Struck most in', MONTHS[month.label] || month.label, `${count(month.total)} contributions`],
    repos > 0 && ['Left behind', `${count(repos)} repos`, 'prints on them all'],
    stars > 0 && ['Witnesses', `${count(stars)} star${stars === 1 ? '' : 's'}`, stars === 1 ? 'it saw everything' : 'they saw everything'],
  ].filter(Boolean);

  let css = '';
  const papers = [];
  const strings = [];
  clues.forEach(([label, value, detail], i) => {
    const [x, y, tilt, paper] = SPOTS[i];
    const t = 0.7 + i * 0.95;
    const pin = [i % 2 ? x + 14 : x + PAPER - 14, y + 13];
    const size = displaySize(value, PAPER - 30, 38);
    const fit = Math.max(17, size);
    css += `.cf-c${i}{transform-box:fill-box;transform-origin:50% 0;animation:cf-c${i} ${LOOP}s linear infinite}${keyframes(`cf-c${i}`, [[0, 'opacity:0;transform:scale(1.5) rotate(9deg)'], [at(t), 'opacity:0;transform:scale(1.5) rotate(9deg)'], [at(t + 0.16), 'opacity:1;transform:none'], [at(t + 0.3), 'opacity:1;transform:rotate(-3deg)'], [at(t + 0.48), 'opacity:1;transform:rotate(1.5deg)'], [at(t + 0.64), 'opacity:1;transform:none'], [at(LOOP - 0.5), 'opacity:1;transform:none'], [100, 'opacity:0;transform:none']])}
.cf-s${i}{stroke-dasharray:1;animation:cf-s${i} ${LOOP}s linear infinite}${keyframes(`cf-s${i}`, [[0, 'stroke-dashoffset:1;opacity:0'], [at(t + 0.35), 'stroke-dashoffset:1;opacity:0'], [at(t + 0.36), 'stroke-dashoffset:1;opacity:1'], [at(t + 0.8), 'stroke-dashoffset:0;opacity:1'], [at(LOOP - 0.5), 'stroke-dashoffset:0;opacity:1'], [100, 'stroke-dashoffset:0;opacity:0']])}`;
    papers.push(`<g class="cf-c${i}"><g transform="rotate(${tilt} ${pin[0]} ${pin[1]})"><rect x="${x + 5}" y="${y + 6}" width="${PAPER}" height="118" fill="#000000" fill-opacity=".22"/><rect x="${x}" y="${y}" width="${PAPER}" height="118" fill="${paper}" stroke="${INK}" stroke-width="3.5"/>${plateText(x + (i % 2 ? 29 : 15), y + 35, label, 'm', `font-size="15" fill="#6B4423"`)}${plateText(x + 14, y + 79, fitDisplay(value, fit, PAPER - 26), 'd', `font-size="${fit}" fill="${INK}"`)}${plateText(x + 15, y + 104, fitMonoText(detail, 13.5, PAPER - 28), 'm', `font-size="13.5" fill="${INK}"`)}</g></g>`);
    strings.push(`<path class="cf-s${i}" pathLength="1" d="M${CENTRE[0]} ${CENTRE[1]}Q${px((CENTRE[0] + pin[0]) / 2)} ${px((CENTRE[1] + pin[1]) / 2 + 22)} ${pin[0]} ${pin[1]}" stroke="#C8202F" stroke-width="4" stroke-linecap="round"/><g class="cf-c${i}"><circle cx="${pin[0]}" cy="${pin[1]}" r="8" fill="#2F6BDE" stroke="${INK}" stroke-width="3"/><circle cx="${pin[0] - 2.5}" cy="${pin[1] - 2.5}" r="2.4" fill="#FFFFFF"/></g>`);
  });

  const done = 0.7 + clues.length * 0.95 + 0.8;
  css += `
.cf-q{opacity:${clues.length ? 0 : 1};animation:${clues.length ? `cf-q ${LOOP}s step-end infinite` : 'none'}}${keyframes('cf-q', [[0, 'opacity:1'], [at(done), 'opacity:0'], [100, 'opacity:0']])}
.cf-face{animation:cf-face ${LOOP}s step-end infinite}${keyframes('cf-face', [[0, 'opacity:0'], [at(done), 'opacity:1'], [100, 'opacity:1']])}
.cf-stamp{transform-box:fill-box;transform-origin:center;animation:cf-stamp ${LOOP}s linear infinite}${keyframes('cf-stamp', [[0, 'opacity:0;transform:scale(3)'], [at(done + 0.6), 'opacity:0;transform:scale(3)'], [at(done + 0.76), 'opacity:1;transform:scale(.94)'], [at(done + 0.9), 'opacity:1;transform:none'], [at(LOOP - 0.5), 'opacity:1;transform:none'], [100, 'opacity:0;transform:none']])}`;

  const suspect = `<g transform="rotate(-1.5 420 340)"><rect x="315" y="240" width="222" height="262" fill="#000000" fill-opacity=".25"/><rect x="309" y="233" width="222" height="262" fill="#FFFDF5" stroke="${INK}" stroke-width="4"/><rect x="325" y="250" width="190" height="180" fill="#8FA3B5"/><path d="M325 280h190M325 310h190M325 340h190M325 370h190M325 400h190" stroke="#7A8EA0" stroke-width="4"/>
      <path d="M350 430q4 -52 70 -52t70 52z" fill="#3A4A63" stroke="${INK}" stroke-width="4.5"/><path d="M400 384l20 20l20 -20l-6 26h-28z" fill="#C8202F" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><rect x="382" y="298" width="76" height="86" rx="30" fill="#F2B88A" stroke="${INK}" stroke-width="4.5"/>
      <path d="M352 306q68 -20 136 0q-6 12 -68 12t-68 -12z" fill="#5A4632" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><path d="M380 300q-4 -42 24 -40q16 8 32 0q28 -2 24 40q-40 -10 -80 0z" fill="#5A4632" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><path d="M380 294q40 -10 80 0" stroke="#C8202F" stroke-width="8"/>
      <g class="cf-face"><path d="M390 330h26v12q-13 10 -26 0zM424 330h26v12q-13 10 -26 0zM416 333h8" fill="${INK}" stroke="${INK}" stroke-width="3"/><path d="M406 364q16 11 30 -3" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/></g>
      <g class="cf-q"><rect x="378" y="318" width="84" height="66" fill="#2B2F3A"/>${plateText(420, 372, '?', 'd', 'font-size="64" text-anchor="middle" fill="#FFFFFF"')}</g>
      ${plateText(420, 476, fitDisplay(`@${login}`, Math.max(18, displaySize(`@${login}`, 196, 36)), 200), 'd', `font-size="${Math.max(18, displaySize(`@${login}`, 196, 36))}" text-anchor="middle" fill="${INK}"`)}</g>`;
  const stamp = clues.length ? `<g class="cf-stamp"><g transform="rotate(-9 420 540)"><rect x="312" y="508" width="216" height="62" rx="8" fill="#FFF7E3" stroke="#C8202F" stroke-width="6"/>${plateText(420, 554, 'CASE CLOSED', 'd', 'font-size="42" text-anchor="middle" fill="#C8202F"')}</g></g>` : '';

  const size = Math.max(40, displaySize(`WHO IS ${name.toUpperCase()}?`, 560, 88));
  const shown = `WHO IS ${fitDisplay(name.toUpperCase(), size, 590 - displayWidth('WHO IS ?', size))}?`;
  const sheet = Math.ceil(displayWidth(shown, size)) + 44;
  const note = !clues.length ? 'No clues yet. The trail is cold.' : total ? `${count(total)} contributions in 12 months. Somebody did it.` : 'No contributions in 12 months. Lying low.';
  const cork = Array.from({ length: 150 }, (_, i) => `M${(i * 211) % W} ${(i * 137) % H}h${3 + (i % 4) * 2}`).join('');
  const body = `
    <path d="${cork}" stroke="${c.step(0.24)}" stroke-width="5" stroke-linecap="round"/>
    <g transform="rotate(-1 300 70)"><path d="M26 24h${sheet}v${px(size * 0.75 + 34)}h-${sheet}z" fill="#000000" fill-opacity=".22"/><path d="M20 18h${sheet}v${px(size * 0.75 + 34)}h-${sheet}z" fill="#FFFDF5" stroke="${INK}" stroke-width="4"/>${plateText(42, px(36 + size * 0.75), shown, 'd', `font-size="${size}" fill="${INK}"`)}</g>
    ${plateText(30, px(80 + size * 0.75), fitMonoText(note, 16.5, 780), 'm ink', 'font-size="16.5"')}
    ${papers.join('')}${strings.join('')}${suspect}<circle cx="420" cy="242" r="10" fill="#C8202F" stroke="${INK}" stroke-width="3.5"/><circle cx="417" cy="239" r="3" fill="#FFFFFF"/>${stamp}
    <rect x="6" y="6" width="${W - 12}" height="${H - 12}" rx="10" stroke="#6B4423" stroke-width="12"/>`;
  return plate({ width: W, height: H, theme: own, css, body, title: `A detective's board on ${name}: ${clues.map(([a, b]) => `${a.toLowerCase()} ${b}`).join(', ') || 'no clues yet'}` });
}
