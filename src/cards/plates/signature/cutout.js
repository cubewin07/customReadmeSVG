import { DISPLAY_CAP, displayWidth, fitDisplay, fitMonoText, mixColor, monoTextWidth, plate, plateText } from '../../../svg/plate.js';
import { count, inks, ownTheme, px } from '../../variants.js';
import { keyframes } from './motion.js';

const OWN = { bg: '#E4FF3C', text: '#14110F', secondaryText: '#4B4A2E', accent: '#FF2E88', cardBg: '#E4FF3C', barBg: '#C9E22A' };
const W = 1200;
const H = 640;
const LOOP = 14;
const PAD = 40;
const INK = '#14110F';
const CUT = 486; // the dashed line the scissors follow
const TAB = 104; // the longest tab under it
const AREA = { top: 74, bottom: 396 };
const SCRAPS = [['#14110F', '#FFFFFF'], ['#FF2E88', '#14110F'], ['#FFFFFF', '#2B35FF'], ['#2B35FF', '#FFFFFF'], ['#FF6A1F', '#14110F'], ['#FFF3D6', '#14110F'], ['#00C2A0', '#14110F']];

/** Repeatable noise in -1..1, so the same name is always cut the same way. */
const noise = (n) => { const x = Math.sin(n * 91.7 + 17.3) * 9301.77; return (x - Math.floor(x)) * 2 - 1; };
const PAPER = 0.15; // spare paper around a letter, as a share of its size

/** One row of letters if that stays big, else the best split into two. */
function arrange(name) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const sizeOf = (rows, max) => Math.min(max, ...rows.map((row) => (W - PAD * 2) / (displayWidth(row, 1) + [...row].length * PAPER)));
  let rows = [words.join(' ') || 'DEVELOPER'];
  let size = sizeOf(rows, 330);
  for (let i = 1; i < words.length && size < 190; i++) {
    const split = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    if (sizeOf(split, 172) > size) { rows = split; size = sizeOf(split, 172); }
  }
  size = Math.max(54, size);
  return { size, rows: rows.map((row) => fitDisplay(row, size * (1 + PAPER * 1.6), W - PAD * 2)) };
}

/** The name as letters cut out of magazines, over a flyer's fringe of tear-off tabs: one for each week. */
export function renderCutout(facts, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const at = (s) => (s / LOOP) * 100;
  const { size, rows } = arrange(facts.name);
  const cap = size * DISPLAY_CAP;
  const rowH = cap + size * 0.24;
  const top = AREA.top + (AREA.bottom - AREA.top - rowH * rows.length) / 2;

  let css = `.cu-l,.cu-w{transform-box:fill-box;transform-origin:center}.cu-l{animation:0s linear infinite;animation-duration:${LOOP}s}.cu-w{animation:cu-w 2.6s ease-in-out infinite alternate}@keyframes cu-w{from{transform:rotate(-1.4deg)}to{transform:rotate(1.6deg)}}`;
  let last = -1;
  let n = 0;
  const total = rows.reduce((s, row) => s + [...row].filter((ch) => ch.trim()).length, 0);
  const letters = rows.map((row, r) => {
    const chars = [...row];
    const widths = chars.map((ch) => displayWidth(ch, size) + size * PAPER);
    let x = (W - widths.reduce((s, w) => s + w, 0)) / 2;
    return chars.map((char, k) => {
      const left = x;
      x += widths[k];
      if (!char.trim()) return '';
      const i = n++;
      const seed = i * 7 + char.charCodeAt(0);
      last = (last + 1 + Math.floor(((noise(seed) + 1) / 2) * (SCRAPS.length - 1.01))) % SCRAPS.length;
      const [paper, print] = SCRAPS[last];
      const base = top + rowH * r + size * 0.12 + cap + noise(seed + 1) * size * 0.035;
      const j = (k2) => noise(seed + k2) * size * 0.035;
      const edge = size * 0.085;
      const box = [[left + j(2), base - cap - edge + j(3)], [left + widths[k] + j(4), base - cap - edge + j(5)], [left + widths[k] + j(6), base + edge + j(7)], [left + j(8), base + edge + j(9)]];
      const d = `M${box.map(([bx, by]) => `${px(bx)} ${px(by)}`).join('L')}z`;
      const texture = i % 4 === 1 ? 'cu-dots' : i % 5 === 3 ? 'cu-lines' : '';
      const tilt = px(noise(seed + 10) * 6);
      const t = 0.3 + (i / Math.max(1, total)) * 2.2;
      const off = `opacity:0;transform:translateY(${px(-size * 0.5)}px) rotate(${px(noise(seed + 11) * 40)}deg) scale(1.5)`;
      const lift = LOOP - 0.9 + (i / Math.max(1, total)) * 0.4;
      css += `.cu-${i}{animation-name:cu-${i}}${keyframes(`cu-${i}`, [[0, off], [at(t), off], [at(t + 0.14), 'opacity:1;transform:scale(.93)'], [at(t + 0.26), 'opacity:1;transform:none'], [at(lift), 'opacity:1;transform:none'], [at(lift + 0.3), off], [100, off]])}`;
      return `<g class="cu-l cu-${i}"><g transform="rotate(${tilt} ${px(left + widths[k] / 2)} ${px(base - cap / 2)})"><g class="cu-w" style="animation-delay:-${px((i * 1.3) % 5.2)}s"><path d="${d}" transform="translate(5 8)" fill="${INK}" fill-opacity=".28"/><path d="${d}" fill="${paper}"/>${texture ? `<path d="${d}" fill="url(#${texture})"/>` : ''}${plateText(px(left + size * PAPER * 0.5), px(base), char, 'd', `font-size="${px(size)}" fill="${print}"`)}</g></g></g>`;
    }).join('');
  }).join('');

  // Label-maker tape, spread along one line.
  const tapes = [
    'CUT AND PASTED BY HAND',
    facts.total ? `${count(facts.total)} CONTRIBUTIONS` : 'WAITING FOR THE FIRST COMMIT',
    facts.total && `${count(facts.activeDays)} ACTIVE DAYS`,
    facts.maxStreak > 1 && `${count(facts.maxStreak)} IN A ROW`,
  ].filter(Boolean);
  const widths = tapes.map((t) => monoTextWidth(t, 18) + 30);
  const gap = (W - PAD * 2 - widths.reduce((s, w) => s + w, 0)) / Math.max(1, tapes.length - 1);
  let tx = PAD;
  const tape = tapes.map((t, i) => {
    const x = px(tx);
    tx += widths[i] + gap;
    return `<g transform="rotate(${[-1.2, 0.9, -0.7, 1.3][i]} ${px(x + widths[i] / 2)} 436)"><rect x="${x}" y="419" width="${px(widths[i])}" height="34" rx="4" fill="${i % 2 ? '#D3126A' : INK}"/>${plateText(px(x + 15), 442, t, 'm', 'font-size="18" fill="#FFFFFF"')}</g>`;
  }).join('');

  // The fringe: a tab per week, as long as the week was busy. A week off leaves only a torn stub.
  const weeks = facts.weeks.length ? facts.weeks.map((w) => w.total) : new Array(52).fill(0);
  const most = Math.max(0, ...weeks);
  const best = most ? weeks.indexOf(most) : -1;
  const step = (W - PAD * 2) / weeks.length;
  css += `.cu-t{transform-box:fill-box;transform-origin:50% 0;animation:cu-t 1.9s ease-in-out infinite alternate}@keyframes cu-t{from{transform:rotate(-3deg)}to{transform:rotate(3.5deg)}}`;
  const tabs = weeks.map((v, i) => {
    const x = px(PAD + i * step + 1);
    const w = px(step - 3);
    if (!v) return `<path d="M${x} ${CUT}h${w}v7l-${px(w / 3)} 5l-${px(w / 3)} -4l-${px(w / 3)} 5z" fill="#FFFFFF" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
    const len = px(20 + Math.sqrt(v / most) * (TAB - 20));
    return `<g class="cu-t" style="animation-delay:-${px((i * 0.37) % 3.8)}s"><rect x="${x}" y="${CUT}" width="${w}" height="${len}" fill="${i === best ? c.hot : '#FFFFFF'}" stroke="${INK}" stroke-width="2"/>${len > 34 ? `<path d="M${px(PAD + (i + 0.5) * step - 0.5)} ${CUT + 9}v${px(len - 18)}" stroke="${INK}" stroke-width="3" stroke-dasharray="7 4 3 4"/>` : ''}</g>`;
  }).join('');
  const tagX = PAD + (best + 0.5) * step;
  const note = `${count(most)} IN ONE WEEK`;
  const right = tagX + 24 + monoTextWidth(note, 16) < W - PAD;
  const tag = best < 0 ? '' : `${plateText(px(right ? tagX + 14 : tagX - 14), H - 22, note, 'm', `font-size="16" fill="${c.text}"${right ? '' : ' text-anchor="end"'}`)}<path d="M${px(tagX)} ${CUT + TAB + 4}v16h${right ? 9 : -9}" stroke="${c.text}" stroke-width="2.5"/>`;

  // The scissors work their way along the line and start over.
  css += `.cu-s{transform:translateX(${W * 0.72}px);animation:cu-s ${LOOP}s linear infinite}${keyframes('cu-s', [[0, 'transform:translateX(-120px)'], [at(2.4), 'transform:translateX(-120px)'], [at(LOOP - 0.8), `transform:translateX(${W + 60}px)`], [100, `transform:translateX(${W + 60}px)`]])}
.cu-a,.cu-b{animation:cu-a .42s ease-in-out infinite alternate}.cu-b{animation-name:cu-b}@keyframes cu-a{from{transform:rotate(-17deg)}to{transform:rotate(-3deg)}}@keyframes cu-b{from{transform:rotate(17deg)}to{transform:rotate(3deg)}}`;
  const blade = (cls, flip, color) => `<g class="${cls}"><g transform="scale(1 ${flip})"><path d="M-6 -5L62 -3Q70 0 62 3L-6 6z" fill="#DCE3EA" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M-4 0L-30 13" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M-4 0L-30 13" stroke="${color}" stroke-width="7" stroke-linecap="round"/><ellipse cx="-46" cy="20" rx="20" ry="14" transform="rotate(-24 -46 20)" stroke="${INK}" stroke-width="14"/><ellipse cx="-46" cy="20" rx="20" ry="14" transform="rotate(-24 -46 20)" stroke="${color}" stroke-width="8"/></g></g>`;
  const scissors = `<g transform="translate(0 ${CUT})"><g class="cu-s">${blade('cu-a', 1, c.hot)}${blade('cu-b', -1, c.hot)}<circle r="5" fill="${INK}"/></g></g>`;

  const defs = `<pattern id="cu-dots" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="5" cy="5" r="2.1" fill="${INK}" fill-opacity=".2"/></pattern><pattern id="cu-lines" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><path d="M0 4H9" stroke="${INK}" stroke-opacity=".16" stroke-width="2.6"/></pattern><pattern id="cu-copy" width="15" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><circle cx="7" cy="7" r="2.6" fill="${mixColor(c.bg, c.text, 0.13)}"/></pattern>`;
  const body = `
    <path d="M0 0H${W}V210Q${W * 0.55} 60 0 330z" fill="url(#cu-copy)"/>
    ${plateText(PAD, 46, fitMonoText(facts.role, 17, W - PAD * 2 - 260), 'm ink', 'font-size="17"')}${plateText(W - PAD, 46, fitMonoText(facts.login ? `@${facts.login}` : '', 17, 240), 'm ink', 'font-size="17" text-anchor="end"')}
    ${letters}${tape}${tabs}<path d="M0 ${CUT}H${W}" stroke="${INK}" stroke-width="3" stroke-dasharray="14 9"/>${scissors}${tag}
    ${plateText(right && tagX < W * 0.5 ? W - PAD : PAD, H - 22, 'A TAB FOR EACH WEEK. THE QUIET ONES ARE TORN OFF.', 'm ink', `font-size="16"${right && tagX < W * 0.5 ? ' text-anchor="end"' : ''}`)}`;
  return plate({ width: W, height: H, theme: own, css, defs, body, title: facts.title });
}
