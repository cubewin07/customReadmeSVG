import { graphql } from '../../core/github/client.js';
import { PROFILE_QUERY } from '../../core/github/queries.js';
import { normalizeProfile } from '../../core/github/normalize.js';
import { resolveTheme } from '../../svg/theme.js';
import { resolveCardWidth } from '../../svg/layout.js';
import {
  card,
  fitMono,
  formatCount,
  hairline,
  monoWidth,
  padX,
  text,
} from '../../svg/kit.js';

export const terminalCard = {
  id: 'terminal',
  title: 'Developer Terminal',
  aliases: ['neofetch', 'cli', 'shell'],
  cacheTtlMs: 3600000,

  async fetchData(username, options = {}) {
    const data = await graphql(PROFILE_QUERY, { login: username }, {
      ...options,
      cacheKey: options.cacheKey || `gh:terminal:${username}`,
      ttlMs: options.ttlMs || this.cacheTtlMs,
    });
    const normalized = normalizeProfile(data);
    if (!normalized) throw new Error(`User "${username}" not found.`);
    return normalized;
  },

  renderSvg(data, rawTheme, options = {}) {
    const theme = resolveTheme(rawTheme, options);
    const layout = (options.layout || 'neofetch').toLowerCase();

    if (layout === 'gitlog' || layout === 'log' || layout === 'status') {
      return renderGitLogLayout(data, theme, options);
    }
    return renderNeofetchLayout(data, theme, options);
  },
};

function terminalChrome({ width, title, theme }) {
  return `
    <circle cx="18" cy="17" r="4.5" fill="#ff5f56" />
    <circle cx="33" cy="17" r="4.5" fill="#ffbd2e" />
    <circle cx="48" cy="17" r="4.5" fill="#27c93f" />
    ${text(width / 2, 21, fitMono(title, 11, width - 130), 'mono mut', 'font-size="11" text-anchor="middle"')}
    ${hairline(0, 32, width, 32, theme)}
  `;
}

function extractTerminalFields(data = {}, options = {}) {
  const login = data?.login || options.username || 'developer';
  const name = data?.name || login;
  const createdYear = data?.createdAt && !Number.isNaN(new Date(data.createdAt).getTime())
    ? new Date(data.createdAt).getFullYear()
    : null;
  const years = createdYear ? Math.max(1, new Date().getFullYear() - createdYear) : null;
  const topLangs = Array.isArray(data?.topLanguages) ? data.topLanguages : [];
  const weeks = Array.isArray(data?.calendar?.weeks)
    ? data.calendar.weeks
    : Array.isArray(data?.weeks)
    ? data.weeks
    : [];
  const totalContribs = data?.calendar?.totalContributions ?? data?.totalContributions ?? 0;
  const currentStreak = data?.calendar?.currentStreak ?? data?.currentStreak ?? 0;
  const maxStreak = data?.calendar?.longestStreak ?? data?.maxStreak ?? 0;

  return {
    login,
    name,
    uptime: createdYear ? `${years}y (since ${createdYear})` : 'active',
    location: (data?.location || '').trim(),
    company: (data?.company || '').trim(),
    repos: data?.repositories || 0,
    stars: data?.totalStars || 0,
    followers: data?.followers || 0,
    topRepo: data?.topRepo?.name || '–',
    topLangs,
    weeks,
    totalContribs,
    currentStreak,
    maxStreak,
  };
}

/**
 * 1. NEOFETCH: Terminal window with a 7x7 data-driven contribution emblem + key-value system readout.
 */
export function renderNeofetchLayout(data, theme, options = {}) {
  const t = extractTerminalFields(data, options);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const height = 240;

  // Left 7x7 emblem built from the user's real last 7 weeks of contributions
  const recent7 = t.weeks.slice(-7);
  const padded7 = [...Array(Math.max(0, 7 - recent7.length)).fill(null), ...recent7];
  const maxDay = Math.max(1, ...recent7.flatMap((w) => (w?.contributionDays || []).map((d) => d?.contributionCount || 0)));
  const levels = theme.heatmapLevels || [theme.barBg, theme.accent, theme.accent, theme.accent, theme.accent];

  const cellSize = width <= 440 ? 11 : 13;
  const cellGap = 3;
  const gridSpan = 7 * cellSize + 6 * cellGap;
  const gridX = pad;
  const gridY = 76;

  let emblem = '';
  for (let col = 0; col < 7; col++) {
    const days = padded7[col]?.contributionDays || [];
    for (let row = 0; row < 7; row++) {
      const day = days.find((item, idx) => (item.weekday ?? idx) === row);
      const count = day?.contributionCount || 0;
      const ratio = count / maxDay;
      const lvl = !count ? 0 : ratio <= 0.25 ? 1 : ratio <= 0.5 ? 2 : ratio <= 0.75 ? 3 : 4;
      emblem += `<rect class="${lvl ? 'ci' : ''}" x="${gridX + col * (cellSize + cellGap)}" y="${gridY + row * (cellSize + cellGap)}" width="${cellSize}" height="${cellSize}" rx="2.5" fill="${lvl ? levels[lvl] : theme.barBg}" />`;
    }
  }

  // Right neofetch info lines
  const infoX = gridX + gridSpan + (width <= 440 ? 16 : 24);
  const infoW = width - pad - infoX;
  const promptHeader = `${t.login}@github`;
  const stack = t.topLangs.slice(0, 3).map((l) => l.name).join(', ') || 'None';
  const rows = [
    ['Name', t.name],
    ['Uptime', t.uptime],
    ['Stack', stack],
    ['Repos', `${formatCount(t.repos)} public · ${formatCount(t.stars)} stars`],
    ['Flagship', t.topRepo],
    ['Activity', `${formatCount(t.totalContribs)} / yr · ${t.maxStreak}d best`],
  ];

  const infoSvg = rows.map(([key, val], idx) => {
    const y = 104 + idx * 18;
    const keyText = `${key}:`;
    const keyW = monoWidth(keyText, 11) + 6;
    return `
      ${text(infoX, y, keyText, 'mono', `font-size="11" font-weight="600" fill="${theme.accent}"`)}
      ${text(Math.round(infoX + keyW), y, fitMono(val, 11, infoW - keyW), 'mono ink', 'font-size="11"')}`;
  }).join('');

  // Bottom terminal 8-color swatch bar
  const palette = [theme.accent, theme.title, ...levels.slice(1, 5), theme.secondaryText, theme.text].slice(0, 8);
  const swatchY = 212;
  const swatches = palette.map((c, i) =>
    `<rect x="${infoX + i * 16}" y="${swatchY}" width="12" height="10" rx="2" fill="${c}" />`
  ).join('');

  return card({
    width,
    height,
    title: `${t.login}@github — neofetch`,
    theme,
    body: `
      ${terminalChrome({ width, title: `${t.login}@github — neofetch`, theme })}
      ${text(pad, 52, `$ neofetch --user ${fitMono(t.login, 11, width - pad * 2 - 130)}`, 'mono mut', 'font-size="11"')}
      ${emblem}
      ${text(gridX, gridY + gridSpan + 16, 'last 7w matrix', 'mono mut', 'font-size="9.5"')}
      ${text(infoX, 80, fitMono(promptHeader, 12, infoW), 'mono', `font-size="12" font-weight="700" fill="${theme.accent}"`)}
      ${hairline(infoX, 87, Math.min(width - pad, infoX + monoWidth(promptHeader, 12) + 8), 87, theme)}
      ${infoSvg}
      ${swatches}
    `,
  });
}

/**
 * 2. GITLOG: Monospace `$ git status && git shortlog` readout with language diff bars.
 */
export function renderGitLogLayout(data, theme, options = {}) {
  const t = extractTerminalFields(data, options);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const inner = width - pad * 2;
  const height = 216;

  const langs = t.topLangs.slice(0, 4);
  const maxBarChars = width <= 440 ? 12 : 18;
  const langLines = langs.length
    ? langs.map((lang, i) => {
        const y = 122 + i * 18;
        const pct = Math.round(lang.percentage || 0);
        const plusCount = Math.max(1, Math.round((pct / 100) * maxBarChars));
        const pluses = '+'.repeat(plusCount);
        const label = fitMono(lang.name, 11, 96).padEnd(14, ' ');
        return `
          ${text(pad, y, ` ${label} | ${String(pct).padStart(3, ' ')}% `, 'mono ink', 'font-size="11"')}
          ${text(pad + monoWidth(` ${label} | 100% `, 11), y, pluses, 'mono', `font-size="11" font-weight="700" fill="${lang.color || theme.accent}"`)}`;
      }).join('')
    : text(pad, 132, ' (no language stats recorded yet)', 'mono mut', 'font-size="11"');

  const metaLine = [t.location, t.company, t.uptime].filter(Boolean).join(' · ');

  return card({
    width,
    height,
    title: `${t.login} — git status`,
    theme,
    body: `
      ${terminalChrome({ width, title: `${t.login} — zsh`, theme })}
      ${text(pad, 52, `$ git profile --stat ${fitMono(t.login, 11, inner - 140)}`, 'mono', `font-size="11" fill="${theme.accent}"`)}
      ${text(pad, 72, fitMono(`Author: ${t.name} <@${t.login}>`, 11.5, inner), 'mono ink', 'font-size="11.5" font-weight="600"')}
      ${text(pad, 90, fitMono(`Info:   ${metaLine}`, 11, inner), 'mono mut', 'font-size="11"')}
      ${hairline(pad, 102, width - pad, 102, theme)}
      ${langLines}
      ${hairline(pad, 190, width - pad, 190, theme)}
      ${text(pad, 206, fitMono(`${formatCount(t.repos)} repos, ${formatCount(t.stars)} stars(+), ${formatCount(t.totalContribs)} contribs/yr, ${t.currentStreak}d streak`, 10.5, inner), 'mono mut', 'font-size="10.5"')}
    `,
  });
}

export default terminalCard;
