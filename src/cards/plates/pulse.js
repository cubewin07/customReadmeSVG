import { graphql } from '../../core/github/client.js';
import { STATS_QUERY } from '../../core/github/queries.js';
import { normalizeStats } from '../../core/github/normalize.js';
import {
  PLATE_PAD,
  PLATE_WIDTH,
  displayWidth,
  fitMonoText,
  monoTextWidth,
  plate,
  plateMetric,
  plateText,
  plateTheme,
} from '../../svg/plate.js';
import { renderVariant } from '../variants.js';
import { shortDate } from './signature/facts.js';
import { renderScarf } from './scarf.js';
import { renderDash } from './dash.js';

const VARIANTS = { scarf: renderScarf, dash: renderDash };

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** Week-to-week spread of the weekly totals, named the way a monitor would. */
export function rhythmLabel(weeklyTotals) {
  const total = weeklyTotals.reduce((a, b) => a + b, 0);
  if (!weeklyTotals.length || total === 0) return 'FLATLINE';
  const mean = total / weeklyTotals.length;
  const variance = weeklyTotals.reduce((acc, v) => acc + (v - mean) ** 2, 0) / weeklyTotals.length;
  const cv = Math.sqrt(variance) / mean;
  if (cv < 0.5) return 'STEADY';
  if (cv < 1) return 'VARIABLE';
  return 'BURSTY';
}

/** One beat per active day: a small Q dip, an R spike sized by the count, an S dip and back. */
export function ecgPath(days, { x, width, baseline, amplitude }) {
  const n = Math.max(1, days.length);
  const step = width / n;
  const max = Math.max(1, ...days.map((d) => d?.contributionCount || 0));
  let d = `M${x.toFixed(1)} ${baseline}`;
  days.forEach((day, i) => {
    const x0 = x + i * step;
    const count = day?.contributionCount || 0;
    if (count <= 0) {
      d += ` L${(x0 + step).toFixed(1)} ${baseline}`;
      return;
    }
    const a = Math.max(6, Math.sqrt(count / max) * amplitude);
    const p = (f) => (x0 + step * f).toFixed(1);
    d += ` L${p(0.18)} ${baseline} L${p(0.32)} ${(baseline + a * 0.1).toFixed(1)} L${p(0.5)} ${(baseline - a).toFixed(1)} L${p(0.68)} ${(baseline + a * 0.22).toFixed(1)} L${p(0.84)} ${baseline} L${p(1)} ${baseline}`;
  });
  return d;
}

export const pulseCard = {
  id: 'pulse',
  title: 'Pulse Monitor Plate',
  aliases: ['ecg', 'vitals', 'heartbeat'],
  cacheTtlMs: 3600000,

  async fetchData(username, options = {}) {
    const data = await graphql(STATS_QUERY, { login: username }, {
      ...options,
      cacheKey: options.cacheKey || `gh:pulse:${username}`,
      ttlMs: options.ttlMs || this.cacheTtlMs,
    });
    const normalized = normalizeStats(data);
    if (!normalized) throw new Error(`User "${username}" not found.`);
    return normalized;
  },

  renderSvg(data, rawTheme, options = {}) {
    const theme = plateTheme(rawTheme, options);
    const variant = renderVariant(VARIANTS, data, theme, options);
    if (variant) return variant;
    const width = PLATE_WIDTH;
    const pad = PLATE_PAD;
    const inner = width - pad * 2;
    const height = 480;

    const login = data?.login || options.username || '';
    // The trace draws the last 52 weeks; totals and day counts use the whole calendar, the same
    // 12 months that totalContributions covers.
    const allDays = (Array.isArray(data?.weeks) ? data.weeks : []).flatMap((w) => w?.contributionDays || []);
    const weeks = Array.isArray(data?.weeks) ? data.weeks.slice(-52) : [];
    const days = weeks.flatMap((w) => w?.contributionDays || []);
    const weeklyTotals = weeks.map((w) => (w?.contributionDays || []).reduce((acc, d) => acc + (d?.contributionCount || 0), 0));
    const sum = weeklyTotals.reduce((a, b) => a + b, 0);
    const total = data?.totalContributions ?? allDays.reduce((acc, d) => acc + (d?.contributionCount || 0), 0);
    const perWeek = weeklyTotals.length ? Math.round(sum / weeklyTotals.length) : 0;
    const activeDays = allDays.filter((d) => (d?.contributionCount || 0) > 0).length;
    const rhythm = rhythmLabel(weeklyTotals);
    const peak = allDays.reduce((best, d) => ((d?.contributionCount || 0) > (best?.contributionCount || 0) ? d : best), null);

    // Monitor geometry
    const monX = pad;
    const monY = 168;
    const monW = inner;
    const monH = 188;
    const baseline = monY + monH - 34;
    const amplitude = monH - 52;
    const minor = 8;
    const major = 40;

    let grid = '';
    for (let gx = 0; gx <= monW; gx += minor) {
      const isMajor = gx % major === 0;
      grid += `<line x1="${monX + gx}" y1="${monY}" x2="${monX + gx}" y2="${monY + monH}" stroke="${theme.text}" stroke-opacity="${isMajor ? 0.14 : 0.05}" />`;
    }
    for (let gy = 0; gy <= monH; gy += minor) {
      const isMajor = gy % major === 0;
      grid += `<line x1="${monX}" y1="${monY + gy}" x2="${monX + monW}" y2="${monY + gy}" stroke="${theme.text}" stroke-opacity="${isMajor ? 0.14 : 0.05}" />`;
    }

    const hasData = days.length > 0 && sum > 0;
    const path = hasData
      ? ecgPath(days, { x: monX, width: monW, baseline, amplitude })
      : `M${monX} ${baseline} L${monX + monW} ${baseline}`;

    let peakMark = '';
    if (hasData && peak) {
      const idx = days.indexOf(peak);
      const step = monW / days.length;
      const px = monX + step * (idx + 0.5);
      const py = baseline - Math.max(6, amplitude);
      const label = `PEAK ${peak.contributionCount} ON ${shortDate(peak.date)}`;
      const labelW = monoTextWidth(label, 14);
      const lx = Math.min(Math.max(px - labelW / 2, monX + 6), monX + monW - labelW - 6);
      peakMark = `<g class="fade" style="animation-delay:2.6s">
        <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5" fill="${theme.accent}" />
        <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5" fill="${theme.accent}" class="ping" style="transform-origin:${px.toFixed(1)}px ${py.toFixed(1)}px" />
        ${plateText(lx.toFixed(1), (py - 12).toFixed(1), label, 'm hot', 'font-size="14"')}
      </g>`;
    }

    let lastMonth = '';
    const monthLabels = weeks.map((w, i) => {
      const m = /^\d{4}-(\d{2})/.exec(w?.contributionDays?.[0]?.date || '');
      const label = m ? MONTHS[Number(m[1]) - 1] : '';
      if (!label || label === lastMonth) return '';
      const first = lastMonth === '';
      lastMonth = label;
      if (first || i > weeks.length - 2) return '';
      const x = monX + (i / Math.max(1, weeks.length)) * monW;
      return plateText(x.toFixed(1), monY + monH + 22, label, 'm mut', 'font-size="12"');
    }).join('');

    const headline = 'PULSE';
    const headlineSize = 112;
    const headlineW = displayWidth(headline, headlineSize);
    const subX = pad + headlineW + 20;
    const subW = width - pad - subX - 360;

    const metricsY = height - 42;
    const metrics = [
      { value: total.toLocaleString('en-US'), label: 'contributions, 12 months' },
      { value: `${activeDays}`, label: 'active days' },
      { value: `${data?.currentStreak ?? 0}D`, label: 'current streak' },
      { value: `${data?.maxStreak ?? 0}D`, label: 'longest streak' },
    ];
    const colW = inner / metrics.length;

    return plate({
      height,
      title: `${login || 'Developer'} contribution pulse: ${perWeek} per week, ${rhythm.toLowerCase()} rhythm`,
      theme,
      css: `
        .trace{stroke-dasharray:1;animation:plateDraw 2.6s cubic-bezier(.45,.05,.35,1) both;}
        .sweep{animation:pulseSweep 5.5s linear 2.6s infinite;opacity:0;}
        @keyframes pulseSweep{0%{transform:translateX(0);opacity:0}6%{opacity:1}94%{opacity:1}100%{transform:translateX(${monW}px);opacity:0}}
        .ping{animation:platePulse 1.8s ease-out 2.8s infinite;}
        .live{animation:liveBlink 1.2s steps(2,start) infinite;}
        @keyframes liveBlink{to{visibility:hidden}}
      `,
      defs: `
        <linearGradient id="pulse-sweep" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="${theme.bg === 'transparent' ? '#000000' : theme.bg}" stop-opacity="0"/>
          <stop offset="1" stop-color="${theme.accent}" stop-opacity="0.22"/>
        </linearGradient>
        <filter id="pulse-glow" x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation="3.5"/></filter>
        <clipPath id="pulse-mon"><rect x="${monX}" y="${monY}" width="${monW}" height="${monH}" rx="6"/></clipPath>
      `,
      body: `
        ${plateText(pad - 2, 132, headline, 'd ink', `font-size="${headlineSize}"`)}
        ${plateText(subX, 100, fitMonoText(login ? `@${login.toUpperCase()} // VITALS` : 'VITALS', 16, subW), 'm hot', 'font-size="16"')}
        ${plateText(subX, 126, fitMonoText('CONTRIBUTIONS AS AN ECG, LAST 52 WEEKS', 14, subW), 'm mut', 'font-size="14"')}
        ${plateMetric({ x: width - pad - 340, y: 106, value: `${perWeek}`, label: 'per week, avg', size: 56, valueCls: 'hot' })}
        ${plateMetric({ x: width - pad - 170, y: 106, value: rhythm, label: 'rhythm', size: 40 })}
        <g clip-path="url(#pulse-mon)">
          <rect x="${monX}" y="${monY}" width="${monW}" height="${monH}" fill="${theme.text}" fill-opacity="0.03"/>
          ${grid}
          <path d="${path}" stroke="${theme.accent}" stroke-width="5" stroke-opacity="0.35" filter="url(#pulse-glow)" class="trace" pathLength="1" stroke-linejoin="round"/>
          <path d="${path}" stroke="${theme.accent}" stroke-width="2" class="trace" pathLength="1" stroke-linejoin="round" stroke-linecap="round"/>
          <rect class="sweep" x="${monX - 120}" y="${monY}" width="120" height="${monH}" fill="url(#pulse-sweep)"/>
        </g>
        <rect x="${monX + 0.5}" y="${monY + 0.5}" width="${monW - 1}" height="${monH - 1}" rx="6" stroke="${theme.subtleBorder || theme.border}"/>
        <circle cx="${monX + 18}" cy="${monY + 18}" r="5" fill="${theme.accent}" class="live"/>
        ${plateText(monX + 30, monY + 23, hasData ? '52 WEEKS' : 'NO SIGNAL', 'm hot', 'font-size="13"')}
        ${peakMark}
        ${monthLabels}
        <line x1="${pad}" y1="${metricsY - 52}" x2="${width - pad}" y2="${metricsY - 52}" stroke="${theme.subtleBorder || theme.border}"/>
        ${metrics.map((m, i) => plateMetric({ x: Math.round(pad + i * colW), y: metricsY, value: m.value, label: m.label, size: 40 })).join('')}
      `,
    });
  },
};

export default pulseCard;
