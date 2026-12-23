import { graphql } from '../../core/github/client.js';
import { STATS_QUERY } from '../../core/github/queries.js';
import { normalizeStats } from '../../core/github/normalize.js';
import { renderCardHeader } from '../../svg/header.js';
import { resolveTheme } from '../../svg/theme.js';
import { resolveCardWidth } from '../../svg/layout.js';
import {
  card,
  contributionGrid,
  formatCount,
  hairline,
  heatLegend,
  metricRow,
  padX,
  poster,
  text,
} from '../../svg/kit.js';
import { renderCoaster } from './coaster.js';
import { renderGarden } from './garden.js';
import { renderVinyl } from './vinyl.js';
import { renderHanabi } from './hanabi.js';
import { renderKaiju } from './kaiju.js';
import { renderDominoes } from './dominoes.js';
import { renderLaundry } from './laundry.js';
import { renderVariant } from '../variants.js';
import { displayCss, displaySize } from '../../svg/plate.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const VARIANTS = { vinyl: renderVinyl, hanabi: renderHanabi, garden: renderGarden, coaster: renderCoaster, kaiju: renderKaiju, dominoes: renderDominoes, laundry: renderLaundry };

export const activityCard = {
  id: 'activity',
  title: 'Contribution Activity',
  aliases: ['heatmap', 'calendar'],
  cacheTtlMs: 3600000,

  async fetchData(username, options = {}) {
    const data = await graphql(STATS_QUERY, { login: username }, {
      ...options,
      cacheKey: options.cacheKey || `gh:activity:${username}`,
      ttlMs: options.ttlMs || this.cacheTtlMs,
    });
    const normalized = normalizeStats(data);
    if (!normalized) throw new Error(`User "${username}" not found.`);
    return normalized;
  },

  renderSvg(data, rawTheme, options = {}) {
    const theme = resolveTheme(rawTheme, options);
    const variant = renderVariant(VARIANTS, data, theme, options);
    if (variant) return variant;
    const layout = (options.layout || 'heatmap').toLowerCase();

    if (layout === 'sparkline' || layout === 'curve' || layout === 'wave') {
      return renderSparklineLayout(data, theme, options);
    }
    if (layout === 'isometric' || layout === 'iso' || layout === '3d') {
      return renderIsometricLayout(data, theme, options);
    }
    if (layout === 'radial' || layout === 'ring' || layout === 'year') {
      return renderRadialLayout(data, theme, options);
    }
    return renderHeatmapLayout(data, theme, options);
  },
};

function extractActivity(data = {}, options = {}) {
  const weeks = Array.isArray(data?.weeks) ? data.weeks : [];
  const days = weeks.flatMap((w) => w?.contributionDays || []);
  const totalFromDays = days.reduce((s, d) => s + (d?.contributionCount || 0), 0);
  const total = data?.totalContributions ?? totalFromDays;
  const activeDays = days.filter((d) => (d?.contributionCount || 0) > 0).length;
  const weekdayTotals = new Array(7).fill(0);
  days.forEach((d, idx) => {
    weekdayTotals[d?.weekday ?? (idx % 7)] += d?.contributionCount || 0;
  });
  const peakIdx = totalFromDays > 0 ? weekdayTotals.indexOf(Math.max(...weekdayTotals)) : -1;
  const weeklyTotals = weeks.map((w) =>
    (w?.contributionDays || []).reduce((s, d) => s + (d?.contributionCount || 0), 0)
  );
  return {
    login: data?.login || options.username || '',
    name: data?.name || data?.login || options.username || 'Developer',
    weeks,
    days,
    total,
    activeDays,
    busiestDay: peakIdx >= 0 ? WEEKDAYS[peakIdx] : '–',
    currentStreak: data?.currentStreak ?? 0,
    maxStreak: data?.maxStreak ?? 0,
    weeklyTotals,
  };
}

/**
 * 1. HEATMAP: Full-year contribution matrix with month markers and key consistency metrics.
 */
export function renderHeatmapLayout(data, theme, options = {}) {
  const a = extractActivity(data, options);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const inner = width - pad * 2;
  const weeksShown = width <= 440 ? 36 : 53;

  const gridY = 60;
  const grid = contributionGrid({ x: pad, y: gridY, weeks: a.weeks, weeksShown, width: inner, gap: 2, theme, rx: 1.5 });

  // Month labels above grid
  const recent = a.weeks.slice(-weeksShown);
  const pitch = (inner + 2) / weeksShown;
  let lastMonth = '';
  const placed = [];
  recent.forEach((w, idx) => {
    const iso = w?.contributionDays?.[0]?.date || '';
    const match = /^\d{4}-(\d{2})/.exec(iso);
    const label = match ? MONTHS[Number(match[1]) - 1] : '';
    if (!label || label === lastMonth) return;
    lastMonth = label;
    const x = pad + (weeksShown - recent.length + idx) * pitch;
    if (x > width - pad - 22) return;
    // A partial leading month gives way to the full month right after it.
    if (placed.length && x - placed[placed.length - 1].x < 26) placed.pop();
    placed.push({ x, label });
  });
  const monthMarkers = placed.map(({ x, label }) => text(x.toFixed(1), 54, label, 'lbl')).join('');

  const legendY = gridY + grid.height + 16;
  const ruleY = legendY + 10;
  const height = Math.round(ruleY + 56);

  return card({
    width,
    height,
    title: `${a.name}, contribution heatmap`,
    theme,
    body: `
      ${renderCardHeader({ title: 'activity', owner: a.login, badgeText: `${formatCount(a.total)} / yr`, width, theme })}
      ${monthMarkers}
      ${grid.svg}
      ${text(pad, legendY, `${a.activeDays} active days`, 'lbl')}
      ${heatLegend({ right: width - pad, y: legendY, theme })}
      ${hairline(pad, ruleY, width - pad, ruleY, theme)}
      ${metricRow({ x: pad, y: ruleY + 8, width: inner, size: 14, items: [
        { label: 'Total', value: formatCount(a.total) },
        { label: 'Current streak', value: `${a.currentStreak}d` },
        { label: 'Best streak', value: `${a.maxStreak}d` },
        { label: 'Peak day', value: a.busiestDay },
      ] })}
    `,
  });
}

/**
 * 2. SPARKLINE: Smooth 52-week contribution curve with area fill and peak callout.
 */
export function renderSparklineLayout(data, theme, options = {}) {
  const a = extractActivity(data, options);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const inner = width - pad * 2;
  const height = 230;

  const series = a.weeklyTotals.slice(-52);
  const hasData = series.some((v) => v > 0);
  const maxVal = Math.max(1, ...series);
  const avgVal = series.length ? Math.round(series.reduce((s, v) => s + v, 0) / series.length) : 0;
  const peakIdx = hasData ? series.indexOf(Math.max(...series)) : -1;

  const chartTop = 70;
  const chartBottom = 154;
  const chartH = chartBottom - chartTop;

  let curveSvg = text(pad, 102, 'No contribution activity recorded yet.', 'mut', 'font-size="12"');
  if (hasData && series.length > 1) {
    const pts = series.map((v, i) => [
      pad + (i / (series.length - 1)) * inner,
      chartBottom - (v / maxVal) * chartH,
    ]);
    const lineD = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
    const areaD = `${lineD} L${(pad + inner).toFixed(1)} ${chartBottom} L${pad} ${chartBottom} Z`;
    const [px, py] = pts[peakIdx];
    const peakAnchor = px > width - pad - 60 ? 'end' : px < pad + 60 ? 'start' : 'middle';

    curveSvg = `
      <line x1="${pad}" y1="${chartTop}" x2="${width - pad}" y2="${chartTop}" stroke="${theme.subtleBorder || theme.border}" stroke-dasharray="2 3" />
      <line x1="${pad}" y1="${(chartTop + chartH / 2).toFixed(1)}" x2="${width - pad}" y2="${(chartTop + chartH / 2).toFixed(1)}" stroke="${theme.subtleBorder || theme.border}" stroke-dasharray="2 3" />
      <path d="${areaD}" fill="url(#act-spark-grad)" />
      <path class="ci" d="${lineD}" stroke="${theme.accent}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" />
      <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5" fill="${theme.accent}" />
      ${text((px + (peakAnchor === 'end' ? -12 : peakAnchor === 'start' ? 12 : 0)).toFixed(1), (peakAnchor === 'middle' ? py - 11 : py + 6).toFixed(1), `Peak ${formatCount(series[peakIdx])} a week`, 'num', `font-size="17" text-anchor="${peakAnchor}"`)}
    `;
  }

  return card({
    width,
    height,
    title: `${a.name}, weekly contribution curve`,
    theme,
    defs: `<linearGradient id="act-spark-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${theme.accent}" stop-opacity="0.28" />
      <stop offset="100%" stop-color="${theme.accent}" stop-opacity="0.01" />
    </linearGradient>`,
    body: `
      ${renderCardHeader({ title: 'activity pulse', owner: a.login, badgeText: `${series.length || 0} weeks`, width, theme })}
      ${curveSvg}
      ${hairline(pad, chartBottom + 1, width - pad, chartBottom + 1, theme)}
      ${metricRow({ x: pad, y: chartBottom + 12, width: inner, size: 15, items: [
        { label: 'Total (12m)', value: formatCount(a.total) },
        { label: 'Weekly avg', value: `${avgVal}/wk` },
        { label: 'Active days', value: formatCount(a.activeDays) },
        { label: 'Best streak', value: `${a.maxStreak}d` },
      ] })}
    `,
  });
}

function isoShade(level, theme) {
  const levels = theme.heatmapLevels || [theme.barBg, theme.accent, theme.accent, theme.accent, theme.accent];
  const base = level === 0 ? theme.barBg : levels[level] || theme.accent;
  return {
    top: base,
    left: base,
    right: base,
    leftOpacity: level === 0 ? 0.85 : 0.72,
    rightOpacity: level === 0 ? 0.7 : 0.5,
  };
}

/**
 * 3. ISOMETRIC: 3D-projected contribution pillars for the most recent weeks.
 */
export function renderIsometricLayout(data, theme, options = {}) {
  const a = extractActivity(data, options);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const height = 326;

  const weeksShown = width <= 440 ? 14 : width >= 700 ? 26 : 18;
  const recent = a.weeks.slice(-weeksShown);
  const padded = [...Array(Math.max(0, weeksShown - recent.length)).fill(null), ...recent];
  const maxDay = Math.max(1, ...recent.flatMap((w) => (w?.contributionDays || []).map((d) => d?.contributionCount || 0)));

  const dx = width <= 440 ? 13.5 : width >= 700 ? 12.6 : 14.4;
  const dy = dx * 0.52;
  const maxPillarH = 66;
  const totalSpanX = (weeksShown + 7) * dx;
  const originX = (width - totalSpanX) / 2 + 7 * dx;
  const originY = 96;

  let prisms = '';
  for (let w = 0; w < weeksShown; w++) {
    const days = padded[w]?.contributionDays || [];
    for (let d = 0; d < 7; d++) {
      const day = days.find((item, idx) => (item.weekday ?? idx) === d);
      const count = day?.contributionCount || 0;
      const ratio = count / maxDay;
      const level = !count ? 0 : ratio <= 0.25 ? 1 : ratio <= 0.5 ? 2 : ratio <= 0.75 ? 3 : 4;
      const h = count > 0 ? Math.max(5, Math.round((ratio ** 0.7) * maxPillarH)) : 2.5;

      const cx = originX + (w - d) * dx;
      const cy = originY + (w + d) * dy;
      const s = isoShade(level, theme);

      const topPts = `${cx.toFixed(1)},${(cy - h - dy).toFixed(1)} ${(cx + dx).toFixed(1)},${(cy - h).toFixed(1)} ${cx.toFixed(1)},${(cy - h + dy).toFixed(1)} ${(cx - dx).toFixed(1)},${(cy - h).toFixed(1)}`;
      const leftPts = `${(cx - dx).toFixed(1)},${(cy - h).toFixed(1)} ${cx.toFixed(1)},${(cy - h + dy).toFixed(1)} ${cx.toFixed(1)},${(cy + dy).toFixed(1)} ${(cx - dx).toFixed(1)},${cy.toFixed(1)}`;
      const rightPts = `${cx.toFixed(1)},${(cy - h + dy).toFixed(1)} ${(cx + dx).toFixed(1)},${(cy - h).toFixed(1)} ${(cx + dx).toFixed(1)},${cy.toFixed(1)} ${cx.toFixed(1)},${(cy + dy).toFixed(1)}`;

      prisms += `<g class="iso-bar">
        <polygon points="${leftPts}" fill="${s.left}" fill-opacity="${s.leftOpacity}" />
        <polygon points="${rightPts}" fill="${s.right}" fill-opacity="${s.rightOpacity}" />
        <polygon points="${topPts}" fill="${s.top}" />
      </g>`;
    }
  }

  return card({
    width,
    height,
    title: `${a.name}, isometric contribution landscape`,
    theme,
    body: `
      ${renderCardHeader({ title: 'isometric activity', owner: a.login, badgeText: `Last ${weeksShown} wks`, width, theme })}
      <g class="ci">${prisms}</g>
      ${poster(pad - 2, height - 38, formatCount(a.total), 58, 150)}
      ${text(pad, height - 18, `contributions, ${a.maxStreak}d best streak`, 'lbl')}
      ${heatLegend({ right: width - pad, y: 58, theme })}
    `,
  });
}

export default activityCard;

/**
 * 4. RADIAL: the year as a clock face, one radial tick per day, starting at twelve o'clock.
 */
export function renderRadialLayout(data, theme, options = {}) {
  const a = extractActivity(data, options);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const compact = width <= 440;
  const outerR = compact ? 92 : 104;
  const innerR = compact ? 50 : 58;
  const cx = pad + outerR + 8;
  const cy = 52 + outerR + 10;
  const height = Math.round(cy + outerR + 26);

  const days = a.days.slice(-364);
  const max = Math.max(1, ...days.map((d) => d?.contributionCount || 0));
  const levels = theme.heatmapLevels || [theme.barBg, theme.accent, theme.accent, theme.accent, theme.accent];
  const span = outerR - innerR - 6;
  const n = Math.max(1, days.length);

  const ticks = days.map((day, i) => {
    const count = day?.contributionCount || 0;
    const angle = (-90 + (i / n) * 360) * (Math.PI / 180);
    const ratio = count / max;
    const len = count > 0 ? 6 + Math.sqrt(ratio) * (span - 6) : 3;
    const lvl = !count ? 0 : ratio <= 0.25 ? 1 : ratio <= 0.5 ? 2 : ratio <= 0.75 ? 3 : 4;
    const r1 = innerR + 3;
    const r2 = r1 + len;
    const x1 = cx + Math.cos(angle) * r1;
    const y1 = cy + Math.sin(angle) * r1;
    const x2 = cx + Math.cos(angle) * r2;
    const y2 = cy + Math.sin(angle) * r2;
    const color = lvl ? levels[lvl] : theme.barBg;
    return `<line class="ci" style="animation-delay:${Math.round(i * 3.2)}ms" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${color}" stroke-width="${compact ? 1.4 : 1.6}" stroke-linecap="round" />`;
  }).join('');

  let lastMonth = '';
  const monthTicks = days.map((day, i) => {
    const match = /^\d{4}-(\d{2})-(\d{2})/.exec(day?.date || '');
    if (!match) return '';
    const label = MONTHS[Number(match[1]) - 1];
    if (label === lastMonth) return '';
    const first = lastMonth === '';
    lastMonth = label;
    if ((first && Number(match[2]) > 7) || i > n - 12) return '';
    const angle = (-90 + (i / n) * 360) * (Math.PI / 180);
    const lx = cx + Math.cos(angle) * (outerR + 2);
    const ly = cy + Math.sin(angle) * (outerR + 2) + 3.5;
    const anchor = Math.abs(Math.cos(angle)) < 0.2 ? 'middle' : Math.cos(angle) > 0 ? 'start' : 'end';
    return text(lx.toFixed(1), ly.toFixed(1), label.charAt(0), 'mono mut', `font-size="9.5" text-anchor="${anchor}"`);
  }).join('');

  // The busiest day gets a beacon at the tip of its tick.
  const peakIndex = days.reduce((top, d, k) => ((d?.contributionCount || 0) > (days[top]?.contributionCount || 0) ? k : top), 0);
  const peakAngle = (-90 + (peakIndex / n) * 360) * (Math.PI / 180);
  const peakX = (cx + Math.cos(peakAngle) * (innerR + 3 + span)).toFixed(1);
  const peakY = (cy + Math.sin(peakAngle) * (innerR + 3 + span)).toFixed(1);
  const css = `${displayCss()}
    .yr-ping { transform-box: fill-box; transform-origin: center; animation: yrPing 2.2s ease-out infinite; }
    @keyframes yrPing { from { transform: scale(1); opacity: .8; } to { transform: scale(4); opacity: 0; } }
    .yr-scan { transform-origin: ${cx}px ${cy}px; animation: yrScan 16s linear infinite; }
    @keyframes yrScan { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .yr-ping, .yr-scan { animation: none; } .yr-ping { opacity: 0; } }`;

  const hasData = days.some((d) => (d?.contributionCount || 0) > 0);
  const totalText = hasData ? formatCount(a.total) : '0';
  const sideX = cx + outerR + (compact ? 26 : 40);
  const sideW = width - pad - sideX;
  const facts = [
    { label: 'Active days', value: `${a.activeDays}` },
    { label: 'Current streak', value: `${a.currentStreak}d` },
    { label: 'Best streak', value: `${a.maxStreak}d` },
    { label: 'Busiest day', value: hasData ? formatCount(max) : '-' },
  ];
  const factH = (height - 64 - 16) / facts.length;
  const sideSvg = facts.map((f, i) => {
    const y = 64 + i * factH;
    return `
      ${i > 0 ? hairline(sideX, y - 12, width - pad, y - 12, theme) : ''}
      ${text(sideX, y + 4, f.label, 'lbl')}
      ${text(sideX, y + 30, f.value, 'd ink', `font-size="${displaySize(f.value, sideW, 26)}"`)}`;
  }).join('');

  return card({
    width,
    height,
    title: `${a.name}, a year of contributions as a ring`,
    theme,
    css,
    body: `
      ${renderCardHeader({ title: 'year ring', owner: a.login, badgeText: 'last 52 weeks', width, theme })}
      <circle cx="${cx}" cy="${cy}" r="${innerR}" stroke="${theme.subtleBorder || theme.border}" />
      <circle cx="${cx}" cy="${cy}" r="${outerR - 2}" stroke="${theme.subtleBorder || theme.border}" stroke-dasharray="1 4" />
      <g class="year-ring">${ticks}</g>
      ${monthTicks}
      <path class="yr-scan" d="M${cx} ${cy - innerR}V${cy - outerR + 2}" stroke="${theme.text}" stroke-opacity=".55" stroke-width="1.5" />
      ${hasData ? `<circle class="yr-ping" cx="${peakX}" cy="${peakY}" r="4" fill="${theme.accent}" /><circle cx="${peakX}" cy="${peakY}" r="4" fill="${theme.text}" />` : ''}
      ${text(cx, cy + 8, totalText, 'd ink', `font-size="${displaySize(totalText, innerR * 1.6, 44)}" text-anchor="middle"`)}
      ${text(cx, cy + 25, 'contributions', 'lbl', 'text-anchor="middle" font-size="10"')}
      ${sideSvg}
    `,
  });
}
