import { displaySize, displayWidth, fitDisplay, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { signatureFacts, MONTHS } from '../plates/signature/facts.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#7A1F2B', text: '#F8EFD9', secondaryText: '#E0B9A0', accent: '#F2B33D', cardBg: '#7A1F2B', barBg: '#912A38' };
const W = 840;
const H = 500;
const LOOP = 13;
const PAPER = '#F4EAD2';
const INK = '#22303C';
const INKS = ['#C4312B', '#1F5FA8', '#1E7B55', '#7A3E9D', '#C2571A', '#22303C'];

export const isPicture = (uri) => /^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=]+$/i.test(String(uri || ''));

/** No picture, so the last weeks of the calendar become a face-shaped pattern. */
export function likeness(facts) {
  const cell = 17;
  const days = facts.weeks.slice(-5).reverse().flatMap((week, i) => week.days.filter((d) => d.count).map((d) => [i, d.weekday]));
  const spots = days.length ? days : [[0, 2], [0, 3], [1, 1], [1, 4], [2, 2]];
  return spots.flatMap(([i, row]) => [1, -1].map((side) => `M${side > 0 ? 80 + i * cell * 0.94 : 80 - (i + 1) * cell * 0.94} ${40 + row * cell}h${cell * 0.94}v${cell}h${-cell * 0.94}z`)).map((d) => d.replace(/\d+\.\d+/g, (n) => px(Number(n)))).join('');
}

/** Stamp shapes drawn around 0,0; text sits inside. */
const STAMPS = {
  round: (w, ink) => `<circle r="${w / 2}" stroke="${ink}" stroke-width="6"/><circle r="${w / 2 - 10}" stroke="${ink}" stroke-width="2.5"/>`,
  box: (w, ink) => `<rect x="${-w / 2}" y="${-w * 0.3}" width="${w}" height="${w * 0.6}" rx="8" stroke="${ink}" stroke-width="6"/><rect x="${-w / 2 + 8}" y="${-w * 0.3 + 8}" width="${w - 16}" height="${w * 0.6 - 16}" rx="3" stroke="${ink}" stroke-width="2.5"/>`,
  hex: (w, ink) => `<path d="M${-w * 0.5} 0L${-w * 0.27} ${-w * 0.36}H${w * 0.27}L${w * 0.5} 0L${w * 0.27} ${w * 0.36}H${-w * 0.27}z" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/>`,
};

/** A passport: the account on the left page, its milestones stamped on the right. */
export function renderPassport(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const calendar = data?.calendar || {};
  const facts = signatureFacts({ ...data, weeks: calendar.weeks || data?.weeks, totalContributions: calendar.totalContributions ?? data?.totalContributions ?? 0 }, options);
  const at = (s) => (s / LOOP) * 100;
  const joined = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(data?.createdAt || ''));
  const language = data?.topLanguages?.[0]?.name || data?.topRepo?.language || '';
  const best = facts.months.filter((m) => m.days.length > 3).reduce((b, m) => (m.total > (b?.total ?? 0) ? m : b), null);

  // Only milestones that happened get a stamp.
  const earned = [
    facts.total > 0 && ['hex', 190, count(facts.total), 'contributions', 536, 128, -8],
    calendar.longestStreak > 0 && ['round', 142, count(calendar.longestStreak), 'day streak', 722, 136, 11],
    data?.repositories > 0 && ['box', 150, count(data.repositories), 'repos', 520, 256, 6],
    language && ['box', 190, String(language).toUpperCase(), 'fluent in', 706, 276, -8],
    best && ['round', 128, best.label, `${count(best.total)} made`, 524, 382, -13],
    data?.totalStars > 0 ? ['hex', 156, count(data.totalStars), data.totalStars === 1 ? 'star' : 'stars', 690, 386, 6] : data?.followers > 0 && ['hex', 156, count(data.followers), data.followers === 1 ? 'follower' : 'followers', 690, 386, 6],
  ].filter(Boolean);

  let css = '';
  const gap = 1.45;
  const hitAt = (i) => 0.5 + i * gap;
  const stamps = earned.map(([shape, w, big, small, x, y, turn], i) => {
    const ink = INKS[i % INKS.length];
    const t = hitAt(i);
    const size = Math.floor(Math.min(shape === 'round' ? 54 : 58, ((w - (shape === 'box' ? 36 : 44)) / displayWidth(big, 100)) * 100));
    const shown = fitDisplay(big, Math.max(22, size), w - 26);
    css += `.pp-s${i}{animation:pp-s${i} ${LOOP}s step-end infinite}${keyframes(`pp-s${i}`, [[0, 'opacity:0'], [at(t), 'opacity:.92'], [at(LOOP - 0.5), 'opacity:0'], [100, 'opacity:0']])}`;
    return `<g transform="translate(${x} ${y}) rotate(${turn})"><g class="pp-s${i}" opacity=".92">${STAMPS[shape](w, ink)}${plateText(0, px(Math.max(22, size) * 0.36 - 9), shown, 'd', `font-size="${Math.max(22, size)}" text-anchor="middle" fill="${ink}"`)}${plateText(0, px(Math.max(22, size) * 0.36 + 10), small, 'm', `font-size="15" text-anchor="middle" fill="${ink}"`)}</g></g>`;
  }).join('');

  // One rubber stamp does all the work, and the page jumps when it lands.
  const path = [[0, `transform:translate(${W + 90}px,60px)`]];
  const thump = [[0, 'transform:none']];
  earned.forEach(([, , , , x, y], i) => {
    const t = hitAt(i);
    path.push([at(t - 0.26), `transform:translate(${x}px,${y - 92}px)`], [at(t - 0.02), `transform:translate(${x}px,${y}px)`], [at(t + 0.09), `transform:translate(${x}px,${y}px)`], [at(t + 0.36), `transform:translate(${x + 30}px,${y - 120}px)`]);
    thump.push([at(t - 0.02), 'transform:none'], [at(t + 0.04), 'transform:translateY(5px)'], [at(t + 0.12), 'transform:translateY(-2px)'], [at(t + 0.2), 'transform:none']);
  });
  const away = hitAt(earned.length - 1) + 0.9;
  path.push([at(Math.max(0.4, away)), `transform:translate(${W + 90}px,60px)`], [100, `transform:translate(${W + 90}px,60px)`]);
  thump.push([100, 'transform:none']);
  css += `
.pp-tool{transform:translate(${W + 90}px,60px);animation:pp-tool ${LOOP}s ease-in-out infinite}${keyframes('pp-tool', path)}
.pp-page{animation:pp-page ${LOOP}s linear infinite}${keyframes('pp-page', thump)}
.pp-scan{animation:pp-scan ${LOOP / 2}s linear infinite}${keyframes('pp-scan', [[0, 'transform:translateY(0);opacity:0'], [4, 'transform:translateY(0);opacity:1'], [34, 'transform:translateY(184px);opacity:1'], [38, 'transform:translateY(184px);opacity:0'], [100, 'transform:translateY(0);opacity:0']])}.pp-scan{opacity:0}`;

  const line = (text) => text.toUpperCase().replace(/[^A-Z0-9]+/g, '<').padEnd(28, '<').slice(0, 28);
  const fields = [
    ['Name of bearer', facts.fullName, 'd', Math.max(20, displaySize(facts.fullName.toUpperCase(), 176, 34))],
    ['Passport no.', facts.login ? `@${facts.login}` : 'unissued', 'm', 19],
    ['Place of issue', data?.location || 'The internet', 'm', 19],
    ['Date of issue', joined ? `${Number(joined[3])} ${MONTHS[Number(joined[2]) - 1]} ${joined[1]}` : 'Unknown', 'm', 19],
  ];
  const id = fields.map(([label, value, face, size], i) => {
    const y = 108 + i * 52 + (i ? 4 : 0);
    const shown = face === 'd' ? fitDisplay(String(value).toUpperCase(), size, 176) : fitMonoText(value, size, 180);
    return `${plateText(222, y, label, 'm', `font-size="12.5" fill="#7B6F5C"`)}${plateText(222, y + (face === 'd' ? 31 : 22), shown, face, `font-size="${size}" fill="${INK}"`)}`;
  }).join('');
  const waves = Array.from({ length: 9 }, (_, i) => `M436 ${70 + i * 42}q24 -22 48 0t48 0t48 0t48 0t48 0t48 0t48 0t48 0`).join('');
  const photo = isPicture(data?.avatarBase64 || data?.avatarUrl)
    ? `<clipPath id="pp-photo"><rect width="160" height="190"/></clipPath><image href="${data.avatarBase64 || data.avatarUrl}" width="190" height="190" x="-15" preserveAspectRatio="xMidYMid slice" clip-path="url(#pp-photo)"/>`
    : `<path d="${likeness(facts)}" fill="${INKS[0]}"/>`;
  const defs = `<clipPath id="pp-right"><rect x="421" y="34" width="389" height="432"/></clipPath>`;
  const body = `
    <g class="pp-page">
      <rect x="22" y="26" width="796" height="448" rx="16" fill="${mixColor(c.bg, '#000000', 0.35)}"/>
      <path d="M34 34H416V466H34a8 8 0 0 1-8-8V42a8 8 0 0 1 8-8z" fill="${PAPER}"/><path d="M424 34H806a8 8 0 0 1 8 8V458a8 8 0 0 1-8 8H424z" fill="${PAPER}"/><path d="M400 34h40v432h-40z" fill="#000000" fill-opacity=".07"/>
      <g clip-path="url(#pp-right)"><path d="${waves}" stroke="#DCCBA4" stroke-width="3"/></g>
      ${plateText(46, 78, 'PASSPORT', 'd', `font-size="36" fill="${INKS[0]}"`)}${plateText(388, 74, 'Type P', 'm', `font-size="15" text-anchor="end" fill="${INK}"`)}
      <g transform="translate(46 98)"><rect width="160" height="190" fill="#E3D4AE"/>${photo}<rect class="pp-scan" y="0" width="160" height="6" fill="${INKS[2]}"/><rect width="160" height="190" stroke="${INK}" stroke-width="4"/></g>
      ${id}
      ${plateText(46, 334, fitMonoText(data?.status?.message || data?.bio || 'Bearer may push to any branch.', 16, 352), 'm', `font-size="16" fill="${INK}"`)}
      <path d="M46 352H396" stroke="${INK}" stroke-width="2"/>
      ${plateText(46, 404, `P<${line(facts.fullName)}`.slice(0, 28), 'm', `font-size="17.2" fill="${INK}"`)}${plateText(46, 434, `${line(facts.login)}`.slice(0, 20) + String(facts.total).padStart(8, '0').slice(-8), 'm', `font-size="17.2" fill="${INK}"`)}
      ${earned.length ? stamps : plateText(619, 256, 'No stamps yet.', 'm', `font-size="18" text-anchor="middle" fill="${INK}"`)}
    </g>
    ${earned.length ? `<g class="pp-tool"><rect x="-74" y="-18" width="148" height="30" rx="6" fill="#2B2B2B"/><rect x="-60" y="-44" width="120" height="28" rx="6" fill="${c.hot}"/><path d="M-20 -44l8 -44h24l8 44z" fill="${c.hot}"/><circle cy="-106" r="30" fill="${c.hot}"/><circle cx="-9" cy="-115" r="8" fill="#FFFFFF" fill-opacity=".5"/></g>` : ''}`;
  return plate({ width: W, height: H, theme: own, css, defs, body, title: `${facts.fullName}'s passport, stamped: ${earned.map(([, , big, small]) => `${big} ${small}`).join(', ') || 'no stamps yet'}` });
}
