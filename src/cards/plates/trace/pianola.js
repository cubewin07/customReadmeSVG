import { displaySize, fitDisplay, inkOn, mixColor, plate, plateText } from '../../../svg/plate.js';
import { count, inks, ownTheme, px } from '../../variants.js';
import { MONTHS } from '../signature/facts.js';
import { keyframes } from '../signature/motion.js';

const OWN = { bg: '#B3164F', text: '#FFF2DF', secondaryText: '#FFB9CC', accent: '#FFC93C', cardBg: '#B3164F', barBg: '#94103F' };
const W = 1200;
const H = 640;
const LOOP = 18;
const PLAY = 16;
const WEEKS = 52;
const STEP = 30; // pixels of paper per week
const ROLL = { top: 134, bottom: 440 };
const X0 = 116;
const X1 = 1156;
const MAX_KEYS = 8;
const INKS = ['#E5264B', '#F07C1E', '#D9A400', '#1F9E55', '#1287C4', '#5B45D6', '#B13CC2', '#8A5A2B'];
const DAY = 86400000;

/** A player piano: each key is a repository, and each note a week in which it got commits. */
export function renderPianola(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const parsed = options.now ? new Date(options.now) : new Date();
  const now = Number.isNaN(parsed.getTime()) ? Date.now() : parsed.getTime();
  const start = now - WEEKS * 7 * DAY;
  const keys = (Array.isArray(data?.repos) ? data.repos : []).filter((r) => r && !r.isPrivate).map((repo) => {
    const weeks = new Array(WEEKS).fill(0);
    for (const date of repo.commitDates || []) {
      const w = Math.floor((Date.parse(date) - start) / (7 * DAY));
      if (w >= 0 && w < WEEKS) weeks[w]++;
    }
    return { name: String(repo.name || 'untitled'), weeks, commits: repo.commitCount || weeks.reduce((a, b) => a + b, 0) };
  }).filter((k) => k.weeks.some(Boolean)).slice(0, MAX_KEYS);
  const most = Math.max(1, ...keys.flatMap((k) => k.weeks));
  const slots = Math.max(5, keys.length);
  const keyW = (X1 - X0) / slots;
  const at = (s) => (s / LOOP) * 100;

  // The paper starts just above the keys and runs down through them, one week after another.
  const lead = 60;
  const travel = WEEKS * STEP + lead + 20;
  const hitAt = (w) => ((lead + w * STEP) / travel) * PLAY;
  const rest = travel - 20 - 9.6 * STEP;
  let css = `.pn-roll{transform:translateY(${px(rest)}px);animation:pn-roll ${LOOP}s linear infinite}${keyframes('pn-roll', [[0, 'transform:none'], [at(PLAY), `transform:translateY(${travel}px)`], [100, `transform:translateY(${travel}px)`]])}`;

  const notes = keys.map((key, k) => key.weeks.map((n, w) => {
    if (!n) return '';
    const width = Math.max(16, Math.sqrt(n / most) * (keyW - 26));
    return `<rect x="${px(X0 + keyW * (k + 0.5) - width / 2)}" y="${ROLL.bottom - lead - w * STEP - 22}" width="${px(width)}" height="22" rx="7" fill="${INKS[k]}"/>`;
  }).join('')).join('');
  const months = Array.from({ length: WEEKS }, (_, w) => {
    const day = new Date(start + w * 7 * DAY);
    const before = new Date(start + (w - 1) * 7 * DAY);
    if (w && day.getUTCMonth() === before.getUTCMonth()) return '';
    const y = ROLL.bottom - lead - w * STEP;
    return `${w ? `<path d="M${X0 - 8} ${y + 4}H${X1}" stroke="#CDB98C" stroke-width="2" stroke-dasharray="3 9"/>` : ''}${plateText(X0 - 18, y - 4, MONTHS[day.getUTCMonth()], 'd', 'font-size="25" text-anchor="end" fill="#7A6236"')}`;
  }).join('');

  const label = (text) => Math.max(15, displaySize(text, keyW - 12, 21));
  const board = Array.from({ length: slots }, (_, k) => {
    const x = px(X0 + k * keyW);
    const key = keys[k];
    if (key) {
      const frames = key.weeks.flatMap((n, w) => (n ? [[at(hitAt(w) - 0.02), 'transform:none'], [at(hitAt(w) + 0.05), 'transform:translateY(10px)'], [at(hitAt(w) + 0.2), 'transform:none']] : []));
      const glow = key.weeks.flatMap((n, w) => (n ? [[at(hitAt(w) - 0.01), 'opacity:0'], [at(hitAt(w)), 'opacity:1'], [at(hitAt(w) + 0.2), 'opacity:0']] : []));
      css += `.pn-k${k}{animation:pn-k${k} ${LOOP}s linear infinite}${keyframes(`pn-k${k}`, [[0, 'transform:none'], ...frames, [100, 'transform:none']])}.pn-g${k}{opacity:0;animation:pn-g${k} ${LOOP}s step-end infinite}${keyframes(`pn-g${k}`, [[0, 'opacity:0'], ...glow, [100, 'opacity:0']])}`;
    }
    const mid = px(X0 + (k + 0.5) * keyW);
    return `<g${key ? ` class="pn-k${k}"` : ''}><path d="M${px(x + 2)} 462h${px(keyW - 4)}v142q0 10 -10 10h${px(-keyW + 24)}q-10 0 -10 -10z" fill="#FFFDF6"/>${key ? `<path class="pn-g${k}" d="M${px(x + 2)} 462h${px(keyW - 4)}v142q0 10 -10 10h${px(-keyW + 24)}q-10 0 -10 -10z" fill="${mixColor(INKS[k], '#FFFFFF', 0.45)}"/><circle cx="${mid}" cy="544" r="9" fill="${INKS[k]}"/>${plateText(mid, 574, fitDisplay(key.name, label(key.name), keyW - 12), 'd', `font-size="${label(key.name)}" text-anchor="middle" fill="#2A1020"`)}${plateText(mid, 600, count(key.commits), 'd', `font-size="24" text-anchor="middle" fill="#2A1020"`)}` : ''}</g>`;
  }).join('');
  const blacks = Array.from({ length: slots - 1 }, (_, k) => (k % 7 === 2 || k % 7 === 6 ? '' : `<path d="M${px(X0 + (k + 1) * keyW - 22)} 456h44v64q0 7 -7 7h-30q-7 0 -7 -7z" fill="#22101A"/>`)).join('');

  const title = keys.length ? 'THE REPO RAG' : 'NOTHING TO PLAY YET';
  const holes = [X0 - 96, X1 + 14].map((x) => Array.from({ length: 14 }, (_, i) => `<circle cx="${x + 5}" cy="${ROLL.top + 14 + i * 24}" r="5" fill="${mixColor(c.bg, '#000000', 0.45)}"/>`).join('')).join('');
  const size = displaySize(title, 560, 100);
  const tag = keys.length ? 'Each key is a repository.' : 'Push a commit to punch the first note.';
  const tag2 = keys.length ? 'Each note is a week it got commits, wider for more.' : '';
  const body = `
    ${plateText(28, px(22 + size * 0.75), title, 'd ink', `font-size="${size}"`)}
    ${plateText(W - 44, 58, tag, 'm ink', 'font-size="19" text-anchor="end"')}${plateText(W - 44, 86, tag2, 'm mut', 'font-size="17" text-anchor="end"')}
    <rect x="14" y="${ROLL.top}" width="${W - 28}" height="${ROLL.bottom - ROLL.top}" fill="#F7E8C3"/>
    <g clip-path="url(#pn-paper)"><g class="pn-roll">${months}${notes}</g></g>${holes}
    <rect x="0" y="${ROLL.top - 14}" width="${W}" height="24" rx="12" fill="#5A2A14"/><rect x="0" y="${ROLL.top - 9}" width="${W}" height="6" rx="3" fill="#A65C2E"/>
    <rect x="0" y="${ROLL.bottom - 4}" width="${W}" height="${H - ROLL.bottom + 4}" fill="#5A2A14"/><rect x="0" y="${ROLL.bottom - 4}" width="${W}" height="14" fill="${c.hot}"/>
    <rect x="${X0 - 8}" y="454" width="${X1 - X0 + 16}" height="170" fill="#22101A"/>
    ${board}${blacks}
    ${plateText(56, 552, 'LAST', 'd', `font-size="27" text-anchor="middle" fill="${inkOn('#5A2A14')}"`)}${plateText(56, 582, '52', 'd', `font-size="33" text-anchor="middle" fill="${c.hot}"`)}${plateText(56, 608, 'WEEKS', 'd', `font-size="24" text-anchor="middle" fill="${inkOn('#5A2A14')}"`)}`;
  return plate({ width: W, height: H, theme: own, css, defs: `<clipPath id="pn-paper"><rect x="14" y="${ROLL.top}" width="${W - 28}" height="${ROLL.bottom - ROLL.top}"/></clipPath>`, body, title: `A player piano of repositories: ${keys.map((k) => `${k.name} ${count(k.commits)}`).join(', ') || 'no notes yet'}` });
}
