import { graphql } from '../../core/github/client.js';
import { STATS_QUERY } from '../../core/github/queries.js';
import { normalizeStats } from '../../core/github/normalize.js';
import {
  PLATE_PAD,
  PLATE_WIDTH,
  displayWidth,
  fitMonoText,
  plate,
  plateMetric,
  plateText,
  plateTheme,
} from '../../svg/plate.js';
import { renderVariant } from '../variants.js';
import { renderXylophone } from './xylophone.js';
import { renderStriker } from './striker.js';
import { renderBeatbox } from './beatbox.js';

const VARIANTS = { xylophone: renderXylophone, striker: renderStriker, beatbox: renderBeatbox };

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function monthLabel(iso) {
  const match = /^\d{4}-(\d{2})/.exec(iso || '');
  return match ? MONTHS[Number(match[1]) - 1] : '';
}

export const rhythmCard = {
  id: 'rhythm',
  title: 'Coding Rhythm Plate',
  aliases: ['cadence', 'tempo'],
  cacheTtlMs: 3600000,

  async fetchData(username, options = {}) {
    const data = await graphql(STATS_QUERY, { login: username }, {
      ...options,
      cacheKey: options.cacheKey || `gh:rhythm:${username}`,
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
    const height = 520;

    const login = data?.login || options.username || '';
    // The equaliser draws the last 52 weeks; the weekday split and day counts use the whole
    // calendar, the same 12 months that totalContributions covers.
    const weeks = Array.isArray(data?.weeks) ? data.weeks.slice(-52) : [];
    const days = (Array.isArray(data?.weeks) ? data.weeks : []).flatMap((w) => w?.contributionDays || []);

    const weekdayTotals = new Array(7).fill(0);
    let activeDays = 0;
    let weekendTotal = 0;
    let weekdayTotal = 0;

    days.forEach((day, idx) => {
      const count = day?.contributionCount || 0;
      const wd = day?.weekday ?? (idx % 7);
      weekdayTotals[wd] += count;
      if (count > 0) activeDays += 1;
      if (wd === 0 || wd === 6) weekendTotal += count;
      else weekdayTotal += count;
    });

    const totalFromDays = weekdayTotal + weekendTotal;
    const totalContributions = data?.totalContributions ?? totalFromDays;
    const maxWeekday = Math.max(1, ...weekdayTotals);
    const peakWeekdayIdx = totalFromDays > 0 ? weekdayTotals.indexOf(Math.max(...weekdayTotals)) : -1;
    const weekdayShare = totalFromDays > 0 ? Math.round((weekdayTotal / totalFromDays) * 100) : 0;

    const weeklyTotals = weeks.map((w) =>
      (w?.contributionDays || []).reduce((acc, d) => acc + (d?.contributionCount || 0), 0)
    );
    const activeWeeks = weeklyTotals.filter((v) => v > 0).length;
    const maxWeek = Math.max(1, ...weeklyTotals);

    // Header
    const headline = 'RHYTHM';
    const headlineSize = 112;
    const headlineW = displayWidth(headline, headlineSize);
    const subline = login ? `@${login.toUpperCase()} // WEEKLY CADENCE` : 'WEEKLY CADENCE';

    // Left section: Weekday bar chart
    const leftX = pad;
    const leftW = 430;
    const chartTop = 186;
    const barMaxW = 285;
    const barRowH = 29;
    const weekdayBars = WEEKDAYS.map((label, i) => {
      const y = chartTop + i * barRowH;
      const count = weekdayTotals[i];
      const w = totalFromDays > 0 ? Math.max(count > 0 ? 6 : 0, (count / maxWeekday) * barMaxW) : 0;
      const isPeak = i === peakWeekdayIdx;
      const fill = isPeak ? theme.accent : theme.text;
      const opacity = isPeak ? '1' : '0.45';
      return `<g class="fade" style="animation-delay:${120 + i * 50}ms">
        ${plateText(leftX, y + 14, label, `m ${isPeak ? 'hot' : 'mut'}`, 'font-size="14"')}
        <rect x="${leftX + 54}" y="${y + 2}" width="${barMaxW}" height="15" rx="2" fill="${theme.barBg}"/>
        ${w > 0 ? `<rect x="${leftX + 54}" y="${y + 2}" width="${w.toFixed(1)}" height="15" rx="2" fill="${fill}" fill-opacity="${opacity}"/>` : ''}
        ${plateText(leftX + leftW, y + 14, count.toLocaleString('en-US'), `m ${isPeak ? 'ink' : 'mut'}`, 'font-size="13" text-anchor="end"')}
      </g>`;
    }).join('');

    // Right section: 52-week equalizer pulse
    const rightX = pad + leftW + 44;
    const rightW = width - pad - rightX;
    const eqBottom = chartTop + 6 * barRowH + 17;
    const eqMaxH = 166;
    const barCount = Math.max(1, weeklyTotals.length);
    const gap = 3;
    const barW = Math.max(3, (rightW - gap * (barCount - 1)) / barCount);

    let eqBars = '';
    let eqLabels = '';
    if (weeklyTotals.length > 0 && totalFromDays > 0) {
      let lastMonth = '';
      weeklyTotals.forEach((val, i) => {
        const x = rightX + i * (barW + gap);
        const h = val > 0 ? Math.max(5, ((val / maxWeek) ** 0.72) * eqMaxH) : 3;
        const isPeak = val === maxWeek && val > 0;
        const fill = val === 0 ? theme.barBg : isPeak ? theme.accent : theme.text;
        const opacity = val === 0 ? '1' : isPeak ? '1' : (0.28 + (val / maxWeek) * 0.55).toFixed(2);
        eqBars += `<rect class="fade" style="animation-delay:${160 + i * 14}ms" x="${x.toFixed(1)}" y="${(eqBottom - h).toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${fill}" fill-opacity="${opacity}"/>`;

        const m = monthLabel(weeks[i]?.contributionDays?.[0]?.date);
        if (m && m !== lastMonth && i % 4 === 0) {
          eqLabels += plateText(x.toFixed(1), eqBottom + 20, m, 'm mut', 'font-size="12"');
          lastMonth = m;
        }
      });
    } else {
      eqBars = plateText(rightX, chartTop + 88, 'NO CONTRIBUTIONS IN THE LAST 52 WEEKS', 'd mut', 'font-size="24"');
    }

    // Bottom metrics strip
    const metricsY = height - 46;
    const metrics = [
      { value: totalContributions.toLocaleString('en-US'), label: 'contributions' },
      { value: `${activeWeeks}/52`, label: 'active weeks' },
      { value: `${activeDays}`, label: 'active days' },
      { value: peakWeekdayIdx >= 0 ? WEEKDAYS[peakWeekdayIdx] : 'NONE', label: 'peak weekday', valueCls: 'hot' },
      { value: totalFromDays > 0 ? `${weekdayShare}%` : '0%', label: 'weekday share' },
    ];
    const colW = inner / metrics.length;

    return plate({
      height,
      title: `${login || 'Developer'} coding rhythm: ${totalContributions} contributions across ${activeWeeks} active weeks`,
      theme,
      body: `
        ${plateText(pad - 2, 132, headline, 'd ink', `font-size="${headlineSize}"`)}
        ${plateText(pad + headlineW + 18, 102, fitMonoText(subline, 16, width - pad - (pad + headlineW + 18) - 320), 'm hot', 'font-size="16"')}
        ${plateText(pad + headlineW + 18, 128, 'DAY-OF-WEEK DISTRIBUTION & 52-WEEK PULSE', 'm mut', 'font-size="14"')}
        ${plateMetric({ x: width - pad - 310, y: 106, value: `${data?.currentStreak ?? 0}D`, label: 'current streak' })}
        ${plateMetric({ x: width - pad - 140, y: 106, value: `${data?.maxStreak ?? 0}D`, label: 'best streak' })}
        ${plateText(leftX, chartTop - 14, 'BY WEEKDAY', 'm mut', 'font-size="13"')}
        ${weekdayBars}
        <line x1="${leftX + leftW + 22}" y1="${chartTop - 16}" x2="${leftX + leftW + 22}" y2="${eqBottom + 4}" stroke="${theme.subtleBorder || theme.border}"/>
        ${plateText(rightX, chartTop - 14, '52-WEEK VOLUME', 'm mut', 'font-size="13"')}
        <line x1="${rightX}" y1="${eqBottom + 1}" x2="${width - pad}" y2="${eqBottom + 1}" stroke="${theme.subtleBorder || theme.border}"/>
        ${eqBars}
        ${eqLabels}
        <line x1="${pad}" y1="${metricsY - 56}" x2="${width - pad}" y2="${metricsY - 56}" stroke="${theme.subtleBorder || theme.border}"/>
        ${metrics.map((m, i) => plateMetric({ x: Math.round(pad + i * colW), y: metricsY, value: m.value, label: m.label, size: 42, valueCls: m.valueCls || 'ink' })).join('')}
      `,
    });
  },
};

export default rhythmCard;
