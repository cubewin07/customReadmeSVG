import { fetchAuthorId } from '../../core/github/author.js';
import { graphql } from '../../core/github/client.js';
import { TRACE_QUERY } from '../../core/github/queries.js';
import { renderCardHeader } from '../../svg/header.js';
import { resolveTheme } from '../../svg/theme.js';
import { resolveCardWidth } from '../../svg/layout.js';
import { card, fitUi, formatCount, hairline, padX, text } from '../../svg/kit.js';
import { renderCuckoo } from './cuckoo.js';
import { renderWindows } from './windows.js';
import { renderVariant } from '../variants.js';
import { displayCss, displaySize, displayWidth } from '../../svg/plate.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ROW_ORDER = [1, 2, 3, 4, 5, 6, 0];

/**
 * GitHub returns commit times in UTC, so the hour of day depends on the `tz` option:
 * an offset in hours (`7`, `-5`, `5.5`, `UTC+7`) or an IANA zone (`Asia/Ho_Chi_Minh`).
 */
export function resolveZone(tz) {
  const raw = String(tz ?? '').trim();
  if (!raw) return { label: 'UTC', offset: 0 };
  const m = /^(?:UTC|GMT)?\s*([+-]?\d{1,2}(?:[.:]\d{1,2})?)$/i.exec(raw);
  if (m) {
    const [h, frac = '0'] = m[1].split(/[.:]/);
    const sign = m[1].startsWith('-') ? -1 : 1;
    const minutes = m[1].includes(':') ? Number(frac) : Number(`0.${frac}`) * 60;
    const offset = sign * (Math.abs(Number(h)) + minutes / 60);
    if (Number.isFinite(offset) && Math.abs(offset) <= 14) {
      const label = offset === 0 ? 'UTC' : `UTC${offset > 0 ? '+' : '-'}${String(Math.abs(offset)).replace(/\.5$/, ':30').replace(/\.75$/, ':45')}`;
      return { label, offset };
    }
  }
  try {
    const fmt = new Intl.DateTimeFormat('en-US', { timeZone: raw, hour: 'numeric', hourCycle: 'h23', weekday: 'short' });
    return { label: raw.split('/').pop().replace(/_/g, ' '), fmt };
  } catch {
    return { label: 'UTC', offset: 0 };
  }
}

/** Hour (0-23) and weekday (0 = Sunday) of a timestamp in the chosen zone. */
export function localSlot(iso, zone) {
  const time = new Date(iso).getTime();
  if (!Number.isFinite(time)) return null;
  if (zone.fmt) {
    const parts = zone.fmt.formatToParts(new Date(time));
    const hour = Number(parts.find((p) => p.type === 'hour')?.value) % 24;
    const day = WEEKDAYS.indexOf(parts.find((p) => p.type === 'weekday')?.value);
    return Number.isFinite(hour) && day >= 0 ? { hour, day } : null;
  }
  const shifted = new Date(time + zone.offset * 3600000);
  return { hour: shifted.getUTCHours(), day: shifted.getUTCDay() };
}

export function persona(peakHour) {
  if (peakHour === null) return { name: 'Off the clock', blurb: 'No commits in the last year.' };
  if (peakHour >= 5 && peakHour < 9) return { name: 'Early bird', blurb: 'Ships before the standup.' };
  if (peakHour >= 9 && peakHour < 17) return { name: 'Daylight shipper', blurb: 'Commits land in working hours.' };
  if (peakHour >= 17 && peakHour < 22) return { name: 'Evening coder', blurb: 'Picks it back up after dinner.' };
  return { name: 'Night owl', blurb: 'Most commits land after dark.' };
}

function bucket(commitDates, zone) {
  const grid = Array.from({ length: 7 }, () => new Array(24).fill(0));
  const hours = new Array(24).fill(0);
  const days = new Array(7).fill(0);
  let total = 0;
  for (const iso of commitDates) {
    const slot = localSlot(iso, zone);
    if (!slot) continue;
    grid[slot.day][slot.hour] += 1;
    hours[slot.hour] += 1;
    days[slot.day] += 1;
    total += 1;
  }
  // Peak of a three-hour window, so one busy minute does not name the whole persona.
  let peakHour = null;
  let peakVal = 0;
  for (let h = 0; h < 24; h++) {
    const v = hours[(h + 23) % 24] + hours[h] * 2 + hours[(h + 1) % 24];
    if (v > peakVal) {
      peakVal = v;
      peakHour = h;
    }
  }
  const weekend = days[0] + days[6];
  const busiestDay = total ? days.indexOf(Math.max(...days)) : -1;
  const night = hours.slice(0, 6).reduce((a, b) => a + b, 0) + hours.slice(22).reduce((a, b) => a + b, 0);
  return { grid, hours, days, total, peakHour, busiestDay, weekendShare: total ? weekend / total : 0, nightShare: total ? night / total : 0 };
}

function pct(v) {
  return `${Math.round(v * 100)}%`;
}

function hourLabel(h) {
  return `${String(h).padStart(2, '0')}:00`;
}

/** Ring sector between two radii, angles in degrees clockwise from twelve o'clock. */
function sector(cx, cy, r0, r1, a0, a1) {
  const rad = (a) => ((a - 90) * Math.PI) / 180;
  const pt = (r, a) => `${(cx + Math.cos(rad(a)) * r).toFixed(2)} ${(cy + Math.sin(rad(a)) * r).toFixed(2)}`;
  return `M${pt(r0, a0)} L${pt(r1, a0)} A${r1} ${r1} 0 0 1 ${pt(r1, a1)} L${pt(r0, a1)} A${r0} ${r0} 0 0 0 ${pt(r0, a0)} Z`;
}

const VARIANTS = {
  windows: (data, theme, options) => renderWindows({ ...summary(data, options), name: options.name || data?.name || data?.login || options.username || 'Developer' }, theme, options),
  cuckoo: (data, theme, options) => renderCuckoo({ ...summary(data, options), partial: data?.partial, name: options.name || data?.name || data?.login || options.username || 'Developer' }, theme, options),
};

export const clockCard = {
  id: 'clock',
  title: 'Commit Clock',
  aliases: ['hours', 'punchcard', 'when'],
  cacheTtlMs: 7200000,

  async fetchData(username, options = {}) {
    const since = new Date(Date.now() - 365 * DAY_MS).toISOString();
    const author = await fetchAuthorId(username, options);
    const data = await graphql(TRACE_QUERY, { login: username, author, since }, {
      ...options,
      cacheKey: options.cacheKey || `gh:clock:${username}`,
      ttlMs: options.ttlMs || this.cacheTtlMs,
    });
    if (!data?.user) throw new Error(`User "${username}" not found.`);
    const histories = (data.user.repositories?.nodes || []).map((repo) => repo.defaultBranchRef?.target?.history).filter(Boolean);
    const commitDates = histories.flatMap((history) => (history.nodes || []).map((n) => n.committedDate).filter(Boolean));
    // The query reads the latest 100 commits of each repository, so a busy account's total is only its latest ones.
    const partial = histories.some((history) => history.pageInfo?.hasNextPage);
    return { login: data.user.login, name: data.user.name || data.user.login, commitDates, partial };
  },

  renderSvg(data, rawTheme, options = {}) {
    const theme = resolveTheme(rawTheme, options);
    const variant = renderVariant(VARIANTS, data, theme, options);
    if (variant) return variant;
    const layout = String(options.layout || 'clock').toLowerCase();
    if (layout === 'punchcard' || layout === 'grid' || layout === 'week') {
      return renderPunchcard(data, theme, options);
    }
    return renderClock(data, theme, options);
  },
};

function summary(data, options) {
  const zone = resolveZone(options.tz);
  const stats = bucket(Array.isArray(data?.commitDates) ? data.commitDates : [], zone);
  return { zone, stats, who: persona(stats.total ? stats.peakHour : null), login: data?.login || options.username || '' };
}

/**
 * 1. CLOCK: twenty-four wedges, one per hour, radius by commits in that hour.
 */
function renderClock(data, theme, options) {
  const { zone, stats, who, login } = summary(data, options);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const compact = width <= 440;
  const outerR = compact ? 84 : 104;
  const innerR = 24;
  const cx = pad + outerR + 14;
  const cy = 54 + outerR + 12;
  const height = Math.round(cy + outerR + 30);
  const max = Math.max(1, ...stats.hours);

  const track = Array.from({ length: 24 }, (_, h) => {
    const isNight = h < 6 || h >= 18;
    return `<path d="${sector(cx, cy, outerR + 4, outerR + 7, h * 15 + 0.6, (h + 1) * 15 - 0.6)}" fill="${isNight ? theme.secondaryText : theme.accent}" fill-opacity="${isNight ? 0.35 : 0.6}" />`;
  }).join('');

  const wedges = stats.hours.map((count, h) => {
    const r = count > 0 ? innerR + 6 + Math.sqrt(count / max) * (outerR - innerR - 6) : innerR + 2;
    const isPeak = h === stats.peakHour && stats.total > 0;
    const opacity = count > 0 ? (isPeak ? 1 : 0.35 + (count / max) * 0.5) : 1;
    return `<path class="ci" style="animation-delay:${h * 35}ms" d="${sector(cx, cy, innerR, r, h * 15 + 1, (h + 1) * 15 - 1)}" fill="${count > 0 ? theme.accent : theme.barBg}" fill-opacity="${opacity.toFixed(2)}" />`;
  }).join('');

  const labels = [0, 6, 12, 18].map((h) => {
    const a = ((h * 15 - 90) * Math.PI) / 180;
    const r = outerR + 18;
    return text((cx + Math.cos(a) * r).toFixed(1), (cy + Math.sin(a) * r + 4).toFixed(1), String(h).padStart(2, '0'), 'mono mut', 'font-size="10" text-anchor="middle"');
  }).join('');

  const sideX = cx + outerR + (compact ? 32 : 44);
  const sideW = width - pad - sideX;
  const facts = [
    ['Peak hour', stats.total ? hourLabel(stats.peakHour) : '-'],
    ['Busiest day', stats.busiestDay >= 0 ? WEEKDAYS[stats.busiestDay] : '-'],
    ['After dark', pct(stats.nightShare)],
    ['Weekends', pct(stats.weekendShare)],
  ];
  const colW = sideW / 2;
  const factSvg = facts.map(([label, value], i) => {
    const x = sideX + (i % 2) * colW;
    const y = 152 + Math.floor(i / 2) * 58;
    return `${text(x, y, label, 'lbl')}${text(x, y + 28, value, 'd ink', 'font-size="28"')}`;
  }).join('');

  // The hand runs one full day, then settles on the peak hour.
  const headline = who.name.toUpperCase();
  const headSize = displaySize(headline, sideW, 46);
  const rest = stats.total ? (stats.peakHour + 0.5) * 15 : 0;
  const css = `${displayCss()}
    .ck-hand { transform-origin: ${cx}px ${cy}px; transform: rotate(${rest}deg); animation: ckHand 12s cubic-bezier(.45,0,.2,1) infinite; }
    @keyframes ckHand { 0% { transform: rotate(0deg); } 45%, 92% { transform: rotate(${360 + rest}deg); } 100% { transform: rotate(720deg); } }
    .ck-peak { animation: ckPeak 2.4s ease-in-out infinite; }
    @keyframes ckPeak { 0%, 100% { stroke-opacity: 1; } 50% { stroke-opacity: .15; } }
    @media (prefers-reduced-motion: reduce) { .ck-hand, .ck-peak { animation: none; } }`;
  const peakR = innerR + 6 + Math.sqrt((stats.hours[stats.peakHour] || 0) / max) * (outerR - innerR - 6);
  const peakRing = stats.total
    ? `<path class="ck-peak" d="${sector(cx, cy, innerR, peakR, stats.peakHour * 15 + 1, (stats.peakHour + 1) * 15 - 1)}" stroke="${theme.text}" stroke-width="2" stroke-linejoin="round" />`
    : '';

  return card({
    width,
    height,
    title: `${login || 'Developer'} commit clock: ${who.name}`,
    theme,
    css,
    body: `
      ${renderCardHeader({ title: 'commit clock', owner: login, badgeText: `${data?.partial ? 'latest ' : ''}${formatCount(stats.total)} commits · ${zone.label}`, width, theme })}
      <circle cx="${cx}" cy="${cy}" r="${outerR}" stroke="${theme.subtleBorder || theme.border}" stroke-dasharray="2 4" />
      ${track}
      ${wedges}
      ${peakRing}
      <circle cx="${cx}" cy="${cy}" r="${innerR - 3}" fill="${theme.bg === 'transparent' ? 'none' : theme.bg}" stroke="${theme.subtleBorder || theme.border}" />
      <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - innerR + 8}" class="ck-hand" stroke="${theme.text}" stroke-width="3" stroke-linecap="round" />
      <circle cx="${cx}" cy="${cy}" r="2.5" fill="${theme.text}" />
      ${labels}
      ${text(sideX, 92, headline, 'd ink', `font-size="${headSize}"`)}
      ${text(sideX, 114, fitUi(who.blurb, 11.5, sideW), 'mut', 'font-size="11.5"')}
      ${hairline(sideX, 128, width - pad, 128, theme)}
      ${factSvg}
    `,
  });
}

/**
 * 2. PUNCHCARD: weekday rows by hour columns, dot area by commits.
 */
function renderPunchcard(data, theme, options) {
  const { zone, stats, who, login } = summary(data, options);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const labelW = 32;
  const gridX = pad + labelW;
  const gridW = width - pad - gridX;
  const pitch = gridW / 24;
  const rowH = Math.min(22, pitch + 4);
  const gridY = 52;
  const maxR = Math.min(pitch, rowH) / 2 - 1;
  const max = Math.max(1, ...stats.grid.flat());

  const rows = ROW_ORDER.map((day, row) => {
    const y = gridY + row * rowH + rowH / 2;
    const dots = stats.grid[day].map((count, h) => {
      const x = gridX + h * pitch + pitch / 2;
      if (!count) return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.2" fill="${theme.secondaryText}" fill-opacity="0.35" />`;
      const r = Math.max(1.8, Math.sqrt(count / max) * maxR);
      return `<circle class="ci" style="animation-delay:${(row * 24 + h) * 4}ms" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="${theme.accent}" fill-opacity="${(0.45 + (count / max) * 0.55).toFixed(2)}" />`;
    }).join('');
    return `${text(pad, y + 4, WEEKDAYS[day], 'lbl')}${dots}`;
  }).join('');

  const axisY = gridY + 7 * rowH + 14;
  const axis = [0, 3, 6, 9, 12, 15, 18, 21].map((h) =>
    text((gridX + h * pitch + pitch / 2).toFixed(1), axisY, String(h).padStart(2, '0'), 'mono mut', 'font-size="9.5" text-anchor="middle"')).join('');
  const ruleY = axisY + 12;
  const height = Math.round(ruleY + 44);
  const line = stats.total
    ? `Peak ${hourLabel(stats.peakHour)} · ${WEEKDAYS[stats.busiestDay]} busiest${width > 440 ? ` · ${pct(stats.weekendShare)} on weekends` : ''}`
    : who.blurb;
  const nameW = displayWidth(who.name, 24);

  return card({
    width,
    height,
    title: `${login || 'Developer'} commit punchcard`,
    theme,
    body: `
      ${renderCardHeader({ title: 'punchcard', owner: login, badgeText: `${data?.partial ? 'latest ' : ''}${formatCount(stats.total)} commits · ${zone.label}`, width, theme })}
      ${rows}
      ${axis}
      ${hairline(pad, ruleY, width - pad, ruleY, theme)}
      ${text(pad, ruleY + 29, who.name, 'd ink', 'font-size="24"')}
      ${text(width - pad, ruleY + 28, fitUi(line, 11.5, width - pad * 2 - nameW - 16), 'mut', 'font-size="11.5" text-anchor="end"')}
    `,
  });
}

export default clockCard;
