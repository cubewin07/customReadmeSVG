import { graphql } from '../../core/github/client.js';
import { STATS_QUERY } from '../../core/github/queries.js';
import { normalizeStats } from '../../core/github/normalize.js';
import { displayWidth, fitDisplay, fitMonoText, monoTextWidth, plate, plateText } from '../../svg/plate.js';
import { resolveTheme } from '../../svg/theme.js';
import { renderVariant } from '../variants.js';
import { renderCereal } from './cereal.js';
import { renderOracle } from './oracle.js';

const VARIANTS = { cereal: renderCereal, oracle: renderOracle };

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** Thermal paper: the receipt's own look unless a theme was asked for. */
const THERMAL = {
  bg: '#FBF9F4',
  border: '#E4DFD3',
  subtleBorder: '#E4DFD3',
  text: '#1B1A18',
  secondaryText: '#6E6A63',
  accent: '#D9541E',
  title: '#1B1A18',
  barBg: '#ECE7DC',
};

const WIDTH = 440;
const PAPER_X = 22;
const PAPER_W = WIDTH - PAPER_X * 2;
const INNER_X = PAPER_X + 26;
const INNER_W = PAPER_W - 52;

function num(n) {
  return (Number(n) || 0).toLocaleString('en-US');
}

/** Zig-zag tear along the top and bottom edges of the paper. */
function paperPath(top, bottom) {
  const tooth = 8;
  const depth = 5;
  const teeth = Math.floor(PAPER_W / tooth);
  const step = PAPER_W / teeth;
  let d = `M${PAPER_X} ${top + depth}`;
  for (let i = 0; i < teeth; i++) {
    d += ` L${(PAPER_X + step * (i + 0.5)).toFixed(1)} ${top} L${(PAPER_X + step * (i + 1)).toFixed(1)} ${top + depth}`;
  }
  d += ` L${PAPER_X + PAPER_W} ${bottom - depth}`;
  for (let i = teeth - 1; i >= 0; i--) {
    d += ` L${(PAPER_X + step * (i + 0.5)).toFixed(1)} ${bottom} L${(PAPER_X + step * i).toFixed(1)} ${bottom - depth}`;
  }
  return `${d} Z`;
}

/** `LABEL ........ VALUE` with dot leaders sized to the column. */
function leaderLine(y, label, value, size = 13, cls = 'ink') {
  const valueText = String(value);
  const labelText = fitMonoText(label, size, INNER_W - monoTextWidth(valueText, size) - 24);
  const used = monoTextWidth(labelText, size) + monoTextWidth(valueText, size) + 16;
  const dotW = monoTextWidth('.', size);
  const dots = '.'.repeat(Math.max(2, Math.floor((INNER_W - used) / dotW)));
  return `${plateText(INNER_X, y, labelText, `m ${cls}`, `font-size="${size}"`)}
    ${plateText(INNER_X + monoTextWidth(labelText, size) + 8, y, dots, 'm mut', `font-size="${size}" opacity="0.55"`)}
    ${plateText(INNER_X + INNER_W, y, valueText, `m ${cls}`, `font-size="${size}" text-anchor="end"`)}`;
}

function rule(y, theme, dashed = true) {
  return `<line x1="${INNER_X}" y1="${y}" x2="${INNER_X + INNER_W}" y2="${y}" stroke="${theme.text}" stroke-opacity="0.55"${dashed ? ' stroke-dasharray="4 3"' : ' stroke-width="1.5"'} />`;
}

/** Barcode whose bars are the last 52 weeks of contributions, thin for quiet weeks. */
function barcode(cx, y, height, weeklyTotals, theme) {
  const weeks = weeklyTotals.slice(-52);
  const max = Math.max(1, ...weeks);
  const widths = weeks.map((v) => (v <= 0 ? 1 : 1 + Math.ceil((v / max) * 3.999)));
  const gap = 1.6;
  const total = widths.reduce((acc, w) => acc + w + gap, 0) - gap;
  let x = cx - total / 2;
  const bars = widths.map((w) => {
    const out = `<rect x="${x.toFixed(1)}" y="${y}" width="${w}" height="${height}" fill="${theme.text}" />`;
    x += w + gap;
    return out;
  }).join('');
  return { svg: bars, width: total };
}

export const receiptCard = {
  id: 'receipt',
  title: 'Year in Code Receipt',
  aliases: ['bill', 'wrapped'],
  cacheTtlMs: 3600000,

  async fetchData(username, options = {}) {
    const data = await graphql(STATS_QUERY, { login: username }, {
      ...options,
      cacheKey: options.cacheKey || `gh:receipt:${username}`,
      ttlMs: options.ttlMs || this.cacheTtlMs,
    });
    const normalized = normalizeStats(data);
    if (!normalized) throw new Error(`User "${username}" not found.`);
    return normalized;
  },

  renderSvg(data, rawTheme, options = {}) {
    const variant = renderVariant(VARIANTS, data, rawTheme, options);
    if (variant) return variant;
    const palette = resolveTheme(options.theme ? rawTheme : THERMAL, options);
    const paperFill = palette.bg === 'transparent' ? THERMAL.bg : palette.bg;
    const theme = { ...palette, bg: 'transparent' };

    const login = data?.login || options.username || 'developer';
    const name = String(options.name || data?.name || login).toUpperCase();
    // The barcode prints the last 52 weeks; the totals use the whole calendar, the same 12 months
    // that totalContributions covers.
    const weeks = Array.isArray(data?.weeks) ? data.weeks.slice(-52) : [];
    const days = (Array.isArray(data?.weeks) ? data.weeks : []).flatMap((w) => w?.contributionDays || []);
    const weeklyTotals = weeks.map((w) => (w?.contributionDays || []).reduce((acc, d) => acc + (d?.contributionCount || 0), 0));
    const activeDays = days.filter((d) => (d?.contributionCount || 0) > 0).length;
    const total = data?.totalContributions ?? days.reduce((acc, d) => acc + (d?.contributionCount || 0), 0);
    const now = new Date();
    const dateLabel = `${String(now.getUTCDate()).padStart(2, '0')} ${MONTHS[now.getUTCMonth()]} ${now.getUTCFullYear()}`;
    const receiptNo = `#${now.getUTCFullYear()}-${String(total).padStart(5, '0')}`;
    const best = data?.bestMonth?.count ? `${String(data.bestMonth.name).toUpperCase()} / ${num(data.bestMonth.count)}` : '-';

    const items = [
      ['COMMITS', num(data?.totalCommits)],
      ['PULL REQUESTS', num(data?.yearPullRequests ?? data?.pullRequests)],
      ['ISSUES', num(data?.yearIssues ?? data?.issues)],
      ['CODE REVIEWS', num(data?.reviews)],
      ['STARS EARNED', num(data?.totalStars)],
    ];
    const extras = [
      ['ACTIVE DAYS', `${activeDays} / ${days.length || 365}`],
      ['CURRENT STREAK', `${data?.currentStreak ?? 0} D`],
      ['LONGEST STREAK', `${data?.maxStreak ?? 0} D`],
      ['BEST MONTH', best],
    ];

    const top = 14;
    let y = top + 44;
    const parts = [];
    const nameSize = Math.min(40, Math.max(22, INNER_W / Math.max(0.01, displayWidth(name, 1))));
    parts.push(plateText(WIDTH / 2, y, fitDisplay(name, nameSize, INNER_W), 'd ink', `font-size="${nameSize.toFixed(1)}" text-anchor="middle"`));
    y += 22;
    parts.push(plateText(WIDTH / 2, y, `@${login} // YEAR IN CODE`.toUpperCase(), 'm mut', 'font-size="11.5" text-anchor="middle"'));
    y += 20;
    parts.push(rule(y, theme));
    y += 22;
    parts.push(plateText(INNER_X, y, `RECEIPT ${receiptNo}`, 'm ink', 'font-size="12"'));
    parts.push(plateText(INNER_X + INNER_W, y, dateLabel, 'm ink', 'font-size="12" text-anchor="end"'));
    y += 18;
    parts.push(plateText(INNER_X, y, 'PERIOD: LAST 12 MONTHS', 'm mut', 'font-size="11"'));
    y += 14;
    parts.push(rule(y, theme));
    y += 26;
    items.forEach(([label, value]) => {
      parts.push(leaderLine(y, label, value));
      y += 22;
    });
    y -= 6;
    parts.push(rule(y, theme));
    y += 24;
    extras.forEach(([label, value]) => {
      parts.push(leaderLine(y, label, value, 12, 'mut'));
      y += 20;
    });
    y += 2;
    parts.push(rule(y, theme, false));
    y += 34;
    parts.push(plateText(INNER_X, y, 'TOTAL', 'd ink', 'font-size="26"'));
    parts.push(plateText(INNER_X + INNER_W, y, num(total), 'd hot', 'font-size="30" text-anchor="end"'));
    y += 16;
    parts.push(plateText(INNER_X, y, 'CONTRIBUTIONS', 'm mut', 'font-size="10.5"'));
    y += 14;
    parts.push(rule(y, theme, false));
    y += 28;
    parts.push(plateText(WIDTH / 2, y, total > 0 ? 'THANK YOU FOR SHIPPING' : 'NOTHING SHIPPED YET', 'm ink', 'font-size="12.5" text-anchor="middle"'));
    y += 18;
    parts.push(plateText(WIDTH / 2, y, 'PAID IN FULL WITH CAFFEINE', 'm mut', 'font-size="10.5" text-anchor="middle"'));
    y += 18;
    const code = barcode(WIDTH / 2, y, 44, weeklyTotals.length ? weeklyTotals : new Array(52).fill(0), theme);
    parts.push(`<g class="barcode">${code.svg}</g>`);
    y += 60;
    parts.push(plateText(WIDTH / 2, y, `${now.getUTCFullYear()}  ${String(total).padStart(6, '0')}  ${String(activeDays).padStart(3, '0')}`, 'm ink', 'font-size="11" text-anchor="middle" letter-spacing="2"'));
    y += 18;
    parts.push(plateText(WIDTH / 2, y, '*** CUSTOMER COPY ***', 'm mut', 'font-size="10" text-anchor="middle"'));
    const bottom = y + 26;
    const height = bottom + 14;

    return plate({
      width: WIDTH,
      height,
      title: `${login} year in code receipt: ${total} contributions`,
      theme,
      css: `
        .print{animation:receiptPrint 1.6s steps(24,end) both;}
        @keyframes receiptPrint{from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0 0 0 0)}}
      `,
      defs: `<filter id="receipt-shadow" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#000000" flood-opacity="0.22"/></filter>`,
      body: `
        <g class="print">
          <path d="${paperPath(top, bottom)}" fill="${paperFill}" filter="url(#receipt-shadow)" />
          ${parts.join('\n')}
        </g>
      `,
    });
  },
};

export default receiptCard;
