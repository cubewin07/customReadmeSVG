import { displaySize, displayWidth, fitDisplay, fitMonoText, monoTextWidth, plate, plateText } from '../../svg/plate.js';
import { signatureFacts } from '../plates/signature/facts.js';
import { counter, keyframes } from '../plates/signature/motion.js';
import { firstName, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#0A5FE0', text: '#FFFFFF', secondaryText: '#BFD8FF', accent: '#FFE14D', cardBg: '#0A5FE0', barBg: '#0A4DB5' };
const W = 840;
const H = 520;
const LOOP = 10;
const N = 21; // modules along one side, as on a small QR code

const code = (value) => String(value).toUpperCase().replace(/\+\+/g, 'PP').replace(/#/g, '_SHARP').replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');

/** A square that looks like a QR code. Outside the corners, each module is a day, filled if it had a contribution. */
function dayCode(days, x, y, size) {
  const cell = size / N;
  const corner = (r, k) => (r < 8 && k < 8) || (r < 8 && k > N - 9) || (r > N - 9 && k < 8);
  const spots = [];
  for (let k = 0; k < N; k++) for (let r = 0; r < N; r++) if (!corner(r, k)) spots.push([r, k]);
  const recent = days.slice(-spots.length);
  const at = (r, k, w = 1, h = 1) => `M${px(x + k * cell)} ${px(y + r * cell)}h${px(w * cell)}v${px(h * cell)}h-${px(w * cell)}z`;
  const eye = (r, k) => `${at(r, k, 7, 7)}M${px(x + (k + 1) * cell)} ${px(y + (r + 1) * cell)}v${px(5 * cell)}h${px(5 * cell)}v-${px(5 * cell)}z${at(r + 2, k + 2, 3, 3)}`;
  return `${recent.map((d, i) => (d.count ? at(spots[i][0], spots[i][1]) : '')).join('')}${eye(0, 0)}${eye(0, N - 7)}${eye(N - 7, 0)}`;
}

/** A blue screen for a year that ran into a few weekends. */
export function renderCrash(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const facts = signatureFacts({ ...data, weeks: data?.calendar?.weeks || data?.weeks, totalContributions: data?.calendar?.totalContributions ?? data?.totalContributions }, options);
  const days = facts.days.length;
  const percent = days ? Math.round((facts.activeDays / days) * 100) : 0;
  const off = days - facts.activeDays;
  const weekend = facts.days.filter((d) => !d.count && (d.weekday === 0 || d.weekday === 6)).length;
  const language = (data?.topLanguages || []).map((l) => (typeof l === 'string' ? l : l?.name)).filter(Boolean)[0];
  const repo = data?.topRepo?.name;
  const who = firstName(facts.fullName);

  const stop = !facts.total ? 'NO_COMMITS_FOUND' : off === 0 ? 'NO_DAYS_OFF_FOUND' : weekend > off / 2 ? 'WEEKEND_NOT_HANDLED' : language ? `TOO_MUCH_${code(language) || 'CODE'}` : 'UNEXPECTED_DAY_OFF';
  const lines = !facts.total ? ['THIS YEAR DID NOT', 'START CORRECTLY'] : off === 0 ? ['THIS YEAR FORGOT', 'TO TAKE A BREAK'] : ['THIS YEAR RAN', 'INTO A DAY OFF'];
  const steps = [0, 0.12, 0.31, 0.44, 0.58, 0.77, 0.9, 1];
  const values = [...new Set(steps.map((s) => Math.round(percent * s)))];
  const tally = counter({ id: 'cr-n', x: 44, y: 348, size: 64, duration: LOOP, cls: 'hot', stops: values.map((v, i) => [(i / Math.max(1, values.length)) * 46, v]), format: (v) => `${v}%` });
  const shown = `${percent}%`;

  const at = (s) => (s / LOOP) * 100;
  const css = `${tally.css}
.cr-bar{transform-origin:44px 0;animation:cr-bar ${LOOP}s linear infinite}${keyframes('cr-bar', [[0, 'transform:scaleX(0)'], [at(4.6), 'transform:none'], [100, 'transform:none']])}
.cr-face{transform-box:fill-box;transform-origin:center;animation:cr-face ${LOOP}s steps(1) infinite}${keyframes('cr-face', [[0, 'transform:none'], [at(6), 'transform:translate(7px,0) skewX(-14deg)'], [at(6.08), 'transform:translate(-9px,2px)'], [at(6.16), 'transform:none'], [at(8.4), 'transform:translate(-6px,0) skewX(10deg)'], [at(8.48), 'transform:none']])}
.cr-tear{opacity:0;animation:cr-tear ${LOOP}s steps(1) infinite}${keyframes('cr-tear', [[0, 'opacity:0'], [at(6), 'opacity:.5;transform:translateY(80px)'], [at(6.08), 'opacity:.4;transform:translateY(210px)'], [at(6.16), 'opacity:0'], [at(8.4), 'opacity:.5;transform:translateY(330px)'], [at(8.48), 'opacity:0']])}
.cr-scan{animation:cr-scan 6s linear infinite}@keyframes cr-scan{from{transform:translateY(-120px)}to{transform:translateY(${H}px)}}
.cr-caret{animation:cr-caret 1s steps(1) infinite}@keyframes cr-caret{50%{opacity:0}}`;

  const size = Math.min(...lines.map((line) => displaySize(line, 560, 92)));
  const box = { x: 634, y: 292, s: 162 };
  const bits = dayCode(facts.days, box.x + 12, box.y + 12, box.s - 24);
  const room = box.x - 44 - 30;
  const calm = facts.total && off === 0 ? `Save your work, ${who}, and go outside.` : `Not your fault, ${who}. Restart with a commit.`;
  const calmSize = px(Math.max(12, Math.min(16, (W - 246 - 28) / monoTextWidth(calm, 1))));
  const lead = facts.total ? `${facts.activeDays} of ${days} days had a contribution.` : 'One contribution fixes this.';
  const cause = [`Stop code: ${stop}`, repo && `What failed: ${repo}.sys`].filter(Boolean);
  const scan = `<g class="cr-scan"><rect width="${W}" height="120" fill="url(#cr-scan)"/></g><g class="cr-tear"><rect width="${W}" height="16" fill="${c.text}" fill-opacity=".45"/></g>`;
  const defs = `${tally.defs}<linearGradient id="cr-scan" x2="0" y2="1"><stop stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#FFFFFF" stop-opacity=".09"/></linearGradient>`;
  const track = 560;
  const body = `${scan}
    <g class="cr-face">${plateText(40, 196, ':(', 'd ink', 'font-size="204"')}</g>
    ${lines.map((line, i) => plateText(244, px(56 + size * 0.8 + i * size * 0.92), line, `d ${i ? 'hot' : 'ink'}`, `font-size="${size}"`)).join('')}
    ${plateText(246, px(56 + size * 1.72 + 34), fitMonoText(calm, calmSize, W - 246 - 28), 'm ink', `font-size="${calmSize}"`)}
    ${tally.body}${plateText(px(44 + displayWidth(shown, 64) + 14), 348, 'COMPLETE', 'd ink', 'font-size="40"')}
    <rect x="44" y="366" width="${track}" height="12" rx="6" fill="${c.text}" fill-opacity=".25"/>${percent ? `<g class="cr-bar"><rect x="44" y="366" width="${px((track * percent) / 100)}" height="12" rx="6" fill="${c.hot}"/></g>` : ''}
    ${plateText(44, 408, fitMonoText(lead, 17, room), 'm ink', 'font-size="17"')}
    ${cause.map((line, i) => plateText(44, 446 + i * 28, fitMonoText(line, 17, room), 'm mut', 'font-size="17"')).join('')}
    <rect class="cr-caret" x="44" y="${446 + cause.length * 28 - 15}" width="11" height="19" fill="${c.text}"/>
    <rect x="${box.x}" y="${box.y}" width="${box.s}" height="${box.s}" rx="6" fill="#FFFFFF"/><path d="${bits}" fill="#0B1B3A" fill-rule="evenodd"/>
    ${plateText(box.x, box.y + box.s + 24, 'Not a QR code.', 'm ink', 'font-size="14"')}${plateText(box.x, box.y + box.s + 44, 'A dot is a day on.', 'm ink', 'font-size="14"')}`;
  return plate({ width: W, height: H, theme: own, css, defs, body, title: `${facts.fullName}: a blue screen. ${percent}% of days had a contribution. Stop code ${fitDisplay(stop, 1, 99)}` });
}
