import axios from 'axios';
import { graphql } from '../../core/github/client.js';
import { PROFILE_QUERY, PROFILE_QUERY_WITHOUT_ORGS } from '../../core/github/queries.js';
import { normalizeProfile } from '../../core/github/normalize.js';
import { escapeXml } from '../../svg/escape.js';
import { resolveTheme } from '../../svg/theme.js';
import { resolveCardWidth } from '../../svg/layout.js';
import { wrapText } from '../../svg/text.js';
import {
  card,
  contributionGrid,
  fitMono,
  fitUi,
  formatCount,
  formatPercent,
  hairline,
  heatLegend,
  metaRow,
  metricRow,
  padX,
  poster,
  shareStrip,
  text,
} from '../../svg/kit.js';
import { renderPassport } from './passport.js';
import { renderWanted } from './wanted.js';
import { renderVariant } from '../variants.js';

async function fetchAvatarBase64(url) {
  if (!url) return null;
  try {
    const res = await axios.get(url, {
      responseType: 'arraybuffer',
      timeout: 4000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      },
    });
    const contentType = res.headers['content-type'] || 'image/jpeg';
    const bytes = new Uint8Array(res.data);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    const base64 =
      typeof btoa === 'function'
        ? btoa(binary)
        : typeof globalThis.Buffer !== 'undefined'
        ? globalThis.Buffer.from(res.data).toString('base64')
        : '';
    return base64 ? `data:${contentType};base64,${base64}` : null;
  } catch {
    return null;
  }
}

const VARIANTS = { passport: renderPassport, wanted: renderWanted };

export const profileCard = {
  id: 'profile',
  title: 'Profile Overview',
  aliases: ['overview', 'default'],
  cacheTtlMs: 3600000,

  async fetchData(username, options = {}) {
    const data = await graphql(
      PROFILE_QUERY,
      { login: username },
      {
        ...options,
        fallbackQuery: PROFILE_QUERY_WITHOUT_ORGS,
        cacheKey: options.cacheKey || `gh:profile:${username}`,
        ttlMs: options.ttlMs || this.cacheTtlMs,
      }
    );

    const normalized = normalizeProfile(data);
    if (!normalized) {
      throw new Error(`User "${username}" not found.`);
    }

    if (normalized.avatarUrl) {
      const avatarBase64 = await fetchAvatarBase64(normalized.avatarUrl);
      if (avatarBase64) {
        normalized.avatarBase64 = avatarBase64;
      }
    }

    return normalized;
  },

  renderSvg(data, theme, options = {}) {
    const variant = renderVariant(VARIANTS, data, resolveTheme(theme, options), options);
    if (variant) return variant;
    return renderV1Svg(data, theme, options);
  },
};

function deriveBusiestWeekday(days) {
  const totals = new Array(7).fill(0);
  days.forEach((day, idx) => {
    totals[day.weekday ?? idx % 7] += day.contributionCount || 0;
  });
  const peak = Math.max(...totals);
  if (peak <= 0) return '–';
  return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][totals.indexOf(peak)];
}

function extractProfileFields(data = {}, options = {}) {
  const login = data.login || 'developer';
  const name = options.name || data.name || login;
  const handle = `@${login}`;
  const rawBio = (data.bio || '').trim();
  const hideBio = options.hide_bio === 'true' || options.hide_bio === true || !rawBio;
  const hideMeta = options.hide_meta === 'true' || options.hide_meta === true;
  const bio = hideBio ? '' : rawBio;
  const avatarDataUri = data.avatarBase64 || data.avatarUrl || null;

  const followers = data.followers || 0;
  const following = data.following || 0;
  const repos = data.repositories || 0;
  const stars = data.totalStars || 0;

  const company = hideMeta ? '' : (data.company || '').trim();
  const location = hideMeta ? '' : (data.location || '').trim();
  const website = hideMeta ? '' : (data.websiteUrl || '').trim();

  let createdAtYear = null;
  let accountAgeYears = null;
  if (data.createdAt) {
    const createdDate = new Date(data.createdAt);
    if (!Number.isNaN(createdDate.getTime())) {
      createdAtYear = createdDate.getFullYear();
      const now = new Date();
      accountAgeYears = Math.max(1, now.getFullYear() - createdAtYear);
    }
  }
  const tenureText = createdAtYear
    ? `Joined ${createdAtYear} · ${accountAgeYears}y active`
    : null;

  const isHireable = Boolean(data.isHireable);
  const status = data.status || null;
  const organizations = Array.isArray(data.organizations) ? data.organizations : [];
  const topRepo = data.topRepo || null;
  const topLanguages = Array.isArray(data.topLanguages) ? data.topLanguages : [];
  const rawWeeks = Array.isArray(data.calendar?.weeks)
    ? data.calendar.weeks
    : Array.isArray(data.weeks)
    ? data.weeks
    : [];
  const derivedDays = rawWeeks.flatMap((w) => w.contributionDays || []);
  const derivedLast30 = derivedDays.slice(-30).reduce((s, d) => s + (d.contributionCount || 0), 0);
  const calendar = {
    totalContributions: data.calendar?.totalContributions ?? data.totalContributions ?? 0,
    currentStreak: data.calendar?.currentStreak ?? data.currentStreak ?? 0,
    longestStreak: data.calendar?.longestStreak ?? data.maxStreak ?? data.longestStreak ?? 0,
    busiestWeekday: data.calendar?.busiestWeekday || data.busiestWeekday || deriveBusiestWeekday(derivedDays),
    last30DaysCount: data.calendar?.last30DaysCount ?? data.last30DaysCount ?? derivedLast30,
    weeks: rawWeeks,
  };
  const monthlyContributions = Array.isArray(data.monthlyContributions)
    ? data.monthlyContributions
    : rawWeeks.length >= 8
    ? Array.from({ length: 8 }, (_, idx) => {
        const slice = rawWeeks.slice(Math.max(0, rawWeeks.length - (8 - idx) * 4), rawWeeks.length - (7 - idx) * 4);
        return slice.reduce((acc, w) => acc + (w.contributionDays || []).reduce((s, d) => s + (d.contributionCount || 0), 0), 0);
      })
    : [];

  return {
    name,
    login,
    handle,
    bio,
    rawBio,
    hideBio,
    hideMeta,
    avatarDataUri,
    followers,
    following,
    repos,
    stars,
    company,
    location,
    website,
    createdAtYear,
    accountAgeYears,
    tenureText,
    isHireable,
    status,
    organizations,
    topRepo,
    topLanguages,
    monthlyContributions,
    calendar,
  };
}

/** Counts to show, in order: a zero only appears when nothing better can take its place. */
function leadingCounts(facts, n) {
  return [...facts.filter((f) => f.count > 0), ...facts.filter((f) => !(f.count > 0))]
    .slice(0, n)
    .map(({ count, unit = '', ...fact }) => ({ ...fact, value: `${formatCount(count)}${unit}` }));
}

function renderAvatar({ cx, cy, r, clipId, uri, name, theme, ring = false }) {
  const initial = escapeXml(String(name || '?').charAt(0).toUpperCase());
  const halo = ring && theme.bg !== 'transparent'
    ? `<circle cx="${cx}" cy="${cy}" r="${r + 3}" fill="${theme.bg}" />`
    : '';
  const face = uri
    ? `<clipPath id="${clipId}"><circle cx="${cx}" cy="${cy}" r="${r}" /></clipPath>
       <image href="${uri}" x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" clip-path="url(#${clipId})" />`
    : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${theme.barBg}" />
       <text x="${cx}" y="${cy + r * 0.36}" text-anchor="middle" class="ink" font-weight="600" font-size="${Math.round(r)}">${initial}</text>`;
  return `${halo}${face}<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${theme.border}" />`;
}

function renderBioLines({ x, y, lines, theme, lineHeight = 17, size = 12.5 }) {
  if (!lines.length) return '';
  const spans = lines
    .map((line, i) => `<tspan x="${x}" y="${y + i * lineHeight}">${escapeXml(line)}</tspan>`)
    .join('');
  return `<text class="bio-text" fill="${theme.text}" font-size="${size}">${spans}</text>`;
}

function languageLegend({ x, y, width, languages }) {
  return metaRow({
    x,
    y,
    maxWidth: width,
    items: languages.map((l) => ({ text: `${l.name} ${formatPercent(l.percentage)}`, swatch: l.color })),
  });
}

function renderV1Svg(data, rawTheme, options = {}) {
  const theme = resolveTheme(rawTheme, options);
  const layout = (options.layout || 'classic').toLowerCase();

  if (layout === 'hero' || layout === 'banner') {
    return renderV1HeroSvg(data, theme, options);
  }
  if (layout === 'compact' || layout === 'mini') {
    return renderV1CompactSvg(data, theme, options);
  }
  if (layout === 'activity' || layout === 'dashboard' || layout === 'grid') {
    return renderV1ActivitySvg(data, theme, options);
  }
  if (layout === 'bento' || layout === 'tiles' || layout === 'split' || layout === 'sidebar') {
    return renderV1BentoSvg(data, theme, options);
  }
  return renderV1ClassicSvg(data, theme, options);
}

/**
 * 1. CLASSIC: identity block over a four-fact ledger.
 */
export function renderV1ClassicSvg(data, theme, options = {}) {
  const p = extractProfileFields(data, options);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const inner = width - pad * 2;
  const textX = pad + 66;

  const hire = p.isHireable
    ? metaRow({ x: width - pad, y: 38, end: true, maxWidth: 130, items: [{ text: 'Available for hire', swatch: theme.accent, cls: 'ink' }] })
    : '';
  const nameRoom = inner - 66 - (p.isHireable ? 138 : 0);
  const bioLines = p.bio ? wrapText(p.bio, 12.5, inner - 72, 2) : [];
  const bioY = 82;
  const metaY = Math.max(92, bioY + bioLines.length * 17 + 6);
  const ruleY = metaY + 14;

  const topLang = p.topLanguages[0];
  const facts = [
    { label: 'Top language', value: topLang?.name || '–', swatch: topLang?.color, flex: 1.15 },
    { label: 'Top repo', value: p.topRepo?.name || '–', flex: 1.8 },
    ...leadingCounts([
      { label: 'Followers', count: p.followers, flex: 0.7 },
      { label: 'Stars', count: p.stars, flex: 0.7 },
      { label: 'This year', count: p.calendar.totalContributions, flex: 0.8 },
    ], 2),
  ];
  const height = ruleY + 58;

  return card({
    width,
    height,
    title: `${p.name}, GitHub profile`,
    theme,
    body: `
      ${renderAvatar({ cx: pad + 26, cy: 48, r: 26, clipId: 'prof-classic-av', uri: p.avatarDataUri, name: p.name, theme })}
      ${poster(textX, 45, p.name, 32, nameRoom)}
      ${text(textX, 62, fitMono(p.handle, 12, inner - 66), 'mono mut', 'font-size="12"')}
      ${hire}
      ${renderBioLines({ x: textX, y: bioY, lines: bioLines, theme })}
      ${metaRow({ x: pad, y: metaY, maxWidth: inner, items: [
        { text: p.company },
        { text: p.location },
        { text: p.website.replace(/^https?:\/\//, '') },
        { text: p.createdAtYear ? `Joined ${p.createdAtYear}` : '' },
      ] })}
      ${hairline(pad, ruleY, width - pad, ruleY, theme)}
      ${metricRow({ x: pad, y: ruleY + 10, width: inner, items: facts, size: 14 })}
    `,
  });
}

/**
 * 2. HERO: the banner is the account's own contribution calendar.
 */
export function renderV1HeroSvg(data, theme, options = {}) {
  const p = extractProfileFields(data, options);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const inner = width - pad * 2;

  const grid = contributionGrid({ x: 1, y: 1, weeks: p.calendar.weeks, weeksShown: 53, width: width - 2, gap: 2, theme });
  const bannerH = Math.round(grid.height);
  const faded = theme.bg !== 'transparent';

  const avatarR = 30;
  const avatarCy = bannerH + 8;
  const textX = pad + avatarR * 2 + 16;
  const bioLines = p.bio ? wrapText(p.bio, 12.5, inner - 6, 2) : [];
  const bioY = avatarCy + avatarR + 28;
  const metaY = bioLines.length ? bioY + bioLines.length * 17 + 2 : bioY;
  const orgs = p.organizations.map((o) => o.name || o.login).filter(Boolean).slice(0, 2);
  const stripY = metaY + 14;
  const langs = p.topLanguages.slice(0, 5);
  const legendY = stripY + 24;
  const ruleY = (langs.length ? legendY : stripY) + 12;
  const height = ruleY + 62;

  return card({
    width,
    height,
    title: `${p.name}, GitHub profile`,
    theme,
    defs: `
      <clipPath id="hero-banner-clip"><rect x="1" y="1" width="${width - 2}" height="${bannerH + 6}" rx="9" /></clipPath>
      ${faded ? `<linearGradient id="hero-banner-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.35" stop-color="${theme.bg}" stop-opacity="0" />
        <stop offset="1" stop-color="${theme.bg}" stop-opacity="0.92" />
      </linearGradient>` : ''}`,
    body: `
      <g clip-path="url(#hero-banner-clip)">
        ${grid.svg}
        ${faded ? `<rect x="1" y="1" width="${width - 2}" height="${bannerH + 2}" fill="url(#hero-banner-grad)" />` : ''}
      </g>
      ${renderAvatar({ cx: pad + avatarR, cy: avatarCy, r: avatarR, clipId: 'prof-hero-av', uri: p.avatarDataUri, name: p.name, theme, ring: true })}
      ${poster(textX, avatarCy + 25, p.name, 34, width - pad - textX)}
      ${text(textX, avatarCy + 41, fitMono(p.handle, 12, width - pad - textX), 'mono mut', 'font-size="12"')}
      ${renderBioLines({ x: pad, y: bioY, lines: bioLines, theme })}
      ${metaRow({ x: pad, y: metaY, maxWidth: inner, items: [
        { text: p.company },
        ...orgs.map((o) => ({ text: o })),
        { text: p.location },
      ] })}
      ${langs.length ? shareStrip({ x: pad, y: stripY, width: inner, items: langs, theme, className: 'language-strip' }) : ''}
      ${langs.length ? languageLegend({ x: pad, y: legendY, width: inner, languages: langs }) : ''}
      ${hairline(pad, ruleY, width - pad, ruleY, theme)}
      ${metricRow({ x: pad, y: ruleY + 10, width: inner, size: 17, items: leadingCounts([
        { label: 'Repositories', count: p.repos },
        { label: 'Stars', count: p.stars },
        { label: 'Followers', count: p.followers },
        { label: 'Following', count: p.following },
        { label: 'This year', count: p.calendar.totalContributions },
        { label: 'Best streak', count: p.calendar.longestStreak, unit: 'd' },
      ], 4) })}
    `,
  });
}

/**
 * 3. COMPACT: one line of identity, three numbers.
 */
export function renderV1CompactSvg(data, theme, options = {}) {
  const p = extractProfileFields(data, options);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width) - 2;
  const height = 72;

  const metricsW = width <= 440 ? 172 : 186;
  const metricsX = width - pad - metricsW;
  const textX = pad + 52;
  const room = metricsX - textX - 14;

  return card({
    width,
    height,
    title: `${p.name}, GitHub profile`,
    theme,
    body: `
      ${renderAvatar({ cx: pad + 20, cy: 36, r: 20, clipId: 'prof-compact-av', uri: p.avatarDataUri, name: p.name, theme })}
      ${poster(textX, 37, p.name, 25, room)}
      ${text(textX, 53, fitMono(p.handle, 11.5, room), 'mono mut', 'font-size="11.5"')}
      ${metricRow({ x: metricsX, y: 17, width: metricsW, gap: 8, size: 15, items: [
        ...leadingCounts([
          { label: 'Repos', count: p.repos, flex: 0.8 },
          { label: 'Followers', count: p.followers, flex: 1.2 },
          { label: 'This year', count: p.calendar.totalContributions, flex: 1.2 },
        ], 2),
        { label: 'Active', value: p.accountAgeYears ? `${p.accountAgeYears}y` : '–', flex: 0.8 },
      ] })}
    `,
  });
}

/**
 * 5. ACTIVITY: a full year of contributions under a small identity line.
 */
export function renderV1ActivitySvg(data, theme, options = {}) {
  const p = extractProfileFields(data, options);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const inner = width - pad * 2;
  const textX = pad + 50;

  const bioLine = p.bio ? fitUi(p.bio, 12.5, inner) : '';
  const gridY = bioLine ? 92 : 70;
  const grid = contributionGrid({ x: pad, y: gridY, weeks: p.calendar.weeks, weeksShown: 53, width: inner, gap: width <= 440 ? 1.5 : 2, theme, rx: 1.5 });
  const legendY = gridY + grid.height + 18;
  const ruleY = legendY + 10;
  const total = p.calendar.totalContributions;
  const subline = [p.handle, p.createdAtYear ? `joined ${p.createdAtYear}` : ''].filter(Boolean).join(' · ');

  return card({
    width,
    height: Math.round(ruleY + 58),
    title: `${p.name}, contribution activity`,
    theme,
    body: `
      ${renderAvatar({ cx: pad + 19, cy: 38, r: 19, clipId: 'prof-activity-av', uri: p.avatarDataUri, name: p.name, theme })}
      ${poster(textX, 38, p.name, 26, inner - 50)}
      ${text(textX, 54, fitMono(subline, 11.5, inner - 50), 'mono mut', 'font-size="11.5"')}
      ${renderBioLines({ x: pad, y: 76, lines: bioLine ? [bioLine] : [], theme })}
      ${grid.svg}
      ${text(pad, legendY, `${formatCount(total)} contributions this year`, 'lbl')}
      ${heatLegend({ right: width - pad, y: legendY, theme })}
      ${hairline(pad, ruleY, width - pad, ruleY, theme)}
      ${metricRow({ x: pad, y: ruleY + 10, width: inner, size: 14, items: [
        { label: 'Current streak', value: `${p.calendar.currentStreak}d` },
        { label: 'Longest streak', value: `${p.calendar.longestStreak}d` },
        { label: 'Busiest day', value: p.calendar.busiestWeekday },
        { label: 'Last 30 days', value: formatCount(p.calendar.last30DaysCount) },
      ] })}
    `,
  });
}

/**
 * 6. BENTO: 2x2 hairline grid combining identity, key metrics, languages, and recent activity.
 */
export function renderV1BentoSvg(data, theme, options = {}) {
  const p = extractProfileFields(data, options);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const inner = width - pad * 2;
  const midX = Math.round(width / 2);
  const leftW = midX - pad - 12;
  const rightX = midX + 14;
  const rightW = width - pad - rightX;
  const splitY = 112;

  const langs = p.topLanguages.slice(0, 3);
  const miniWeeks = width <= 440 ? 14 : 18;
  const grid = contributionGrid({
    x: rightX,
    y: splitY + 30,
    weeks: p.calendar.weeks,
    weeksShown: miniWeeks,
    width: rightW,
    gap: 2,
    theme,
    rx: 1.5,
  });
  const height = Math.max(220, Math.round(splitY + 30 + grid.height + 30));
  const aboutLine = p.bio || p.company || p.location || '';
  const tenureLine = p.tenureText || '';

  return card({
    width,
    height,
    title: `${p.name}, GitHub bento`,
    theme,
    body: `
      ${renderAvatar({ cx: pad + 20, cy: 40, r: 20, clipId: 'prof-bento-av', uri: p.avatarDataUri, name: p.name, theme })}
      ${poster(pad + 50, 40, p.name, 25, leftW - 50)}
      ${text(pad + 50, 56, fitMono(p.handle, 11, leftW - 50), 'mono mut', 'font-size="11"')}
      ${aboutLine ? text(pad, 78, fitUi(aboutLine, 11, leftW), 'mut', 'font-size="11"') : ''}
      ${tenureLine ? text(pad, aboutLine ? 96 : 80, fitMono(tenureLine, 10.5, leftW), 'mono mut', 'font-size="10.5"') : ''}
      ${hairline(midX, 16, midX, height - 16, theme)}
      ${hairline(pad, splitY, width - pad, splitY, theme)}
      ${text(rightX, 30, 'OVERVIEW', 'mono mut', 'font-size="10" letter-spacing="0.6"')}
      ${metricRow({ x: rightX, y: 42, width: rightW, size: 15, gap: 10, items: leadingCounts([
        { label: 'Repos', count: p.repos },
        { label: 'Stars', count: p.stars },
        { label: 'Followers', count: p.followers },
        { label: 'This year', count: p.calendar.totalContributions },
      ], 3) })}
      ${text(pad, splitY + 22, 'TOP LANGUAGES', 'mono mut', 'font-size="10" letter-spacing="0.6"')}
      ${langs.length
        ? `${shareStrip({ x: pad, y: splitY + 34, width: leftW, items: langs, size: 7, height: 10, theme, className: 'language-strip' })}
           ${langs.map((l, i) => `
             <rect x="${pad}" y="${splitY + 54 + i * 16}" width="8" height="8" rx="2" fill="${l.color}" />
             ${text(pad + 13, splitY + 62 + i * 16, fitUi(l.name, 11, leftW - 52), 'ink', 'font-size="11"')}
             ${text(pad + leftW, splitY + 62 + i * 16, formatPercent(l.percentage), 'mono mut', 'font-size="10.5" text-anchor="end"')}`).join('')}`
        : text(pad, splitY + 52, 'No language data yet', 'mut', 'font-size="11"')}
      ${text(rightX, splitY + 22, `RECENT ${miniWeeks}W · ${formatCount(p.calendar.totalContributions)}/YR`, 'mono mut', 'font-size="10" letter-spacing="0.4"')}
      ${grid.svg}
      ${text(rightX, height - 14, fitMono(`${p.calendar.currentStreak}d streak · ${p.calendar.longestStreak}d best`, 10.5, inner / 2), 'mono mut', 'font-size="10.5"')}
    `,
  });
}

export default profileCard;
