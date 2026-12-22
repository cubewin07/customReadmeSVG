import { graphql } from '../../core/github/client.js';
import { PROFILE_QUERY, PROFILE_QUERY_WITHOUT_ORGS } from '../../core/github/queries.js';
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
import { renderInvaders } from './invaders.js';
import { renderTrain } from './train.js';
import { renderRogue } from './rogue.js';
import { renderVariant } from '../variants.js';

const VARIANTS = { train: renderTrain, invaders: renderInvaders, rogue: renderRogue };

export const terminalCard = {
  id: 'terminal',
  title: 'Developer Terminal',
  aliases: ['neofetch', 'cli', 'shell'],
  cacheTtlMs: 3600000,

  async fetchData(username, options = {}) {
    const data = await graphql(PROFILE_QUERY, { login: username }, {
      ...options,
      fallbackQuery: PROFILE_QUERY_WITHOUT_ORGS,
      cacheKey: options.cacheKey || `gh:terminal:${username}`,
      ttlMs: options.ttlMs || this.cacheTtlMs,
    });
    const normalized = normalizeProfile(data);
    if (!normalized) throw new Error(`User "${username}" not found.`);
    return normalized;
  },

  renderSvg(data, rawTheme, options = {}) {
    const theme = resolveTheme(rawTheme, options);
    const variant = renderVariant(VARIANTS, data, theme, options);
    if (variant) return variant;
    const layout = (options.layout || 'neofetch').toLowerCase();

    if (layout === 'gitlog' || layout === 'log' || layout === 'status') {
      return renderGitLogLayout(data, theme, options);
    }
    if (layout === 'htop' || layout === 'top' || layout === 'monitor') {
      return renderHtopLayout(data, theme, options);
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

const RUNTIMES = {
  javascript: 'node', typescript: 'tsc --watch', python: 'python3', swift: 'swift run', go: 'go run .',
  rust: 'cargo run', java: 'java -jar', kotlin: 'gradle run', 'c++': 'g++ -O2', c: 'cc -O2', 'c#': 'dotnet run',
  ruby: 'ruby', php: 'php-fpm', shell: 'bash', html: 'nginx', css: 'sass --watch', dart: 'flutter run',
  'jupyter notebook': 'jupyter lab', scala: 'sbt run', elixir: 'mix run', haskell: 'cabal run', lua: 'lua',
  vue: 'vite', svelte: 'vite', r: 'Rscript', sql: 'psql', zig: 'zig build', dockerfile: 'docker build .',
};

function runtimeFor(name) {
  const key = String(name || '').toLowerCase();
  return RUNTIMES[key] || key.replace(/\s+/g, '-') || 'code';
}

/** Average contributions per day over the last `n` days, read like a load average. */
function loadAverage(weeks, n) {
  const days = weeks.flatMap((w) => w?.contributionDays || []).slice(-n);
  if (!days.length) return '0.0';
  return (days.reduce((acc, d) => acc + (d?.contributionCount || 0), 0) / days.length).toFixed(1);
}

/**
 * 3. HTOP: languages as CPU meters and processes, contribution rate as the load average.
 */
export function renderHtopLayout(data, theme, options = {}) {
  const t = extractTerminalFields(data, options);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const inner = width - pad * 2;
  const compact = width <= 440;
  const fs = compact ? 10 : 11;
  const charW = fs * 0.61;

  const langs = t.topLangs.slice(0, 3);
  const leftW = Math.round(inner * (compact ? 0.56 : 0.54));
  const rightX = pad + leftW + 18;
  const rightW = width - pad - rightX;

  // CPU-style meters: one per top language
  const meterChars = Math.max(8, Math.floor(leftW / charW) - 3);
  const meters = (langs.length ? langs : [{ name: 'idle', percentage: 0, color: theme.secondaryText }]).map((lang, i) => {
    const y = 56 + i * 17;
    const pct = Math.max(0, Math.min(100, Number(lang.percentage) || 0));
    const pctLabel = `${pct.toFixed(1)}%`;
    const slots = meterChars - 2 - pctLabel.length - 1;
    const filled = pct > 0 ? Math.max(1, Math.round((pct / 100) * slots)) : 0;
    const bar = '|'.repeat(filled);
    const gap = ' '.repeat(Math.max(1, slots - filled + 1));
    const idx = `${i + 1}`;
    return `
      ${text(pad, y, idx, 'mono', `font-size="${fs}" font-weight="700" fill="${theme.title}"`)}
      ${text(pad + charW * 1.6, y, '[', 'mono ink', `font-size="${fs}" font-weight="700"`)}
      <text x="${(pad + charW * 2.6).toFixed(1)}" y="${y}" class="mono ci" style="animation-delay:${i * 120}ms" font-size="${fs}" font-weight="700" fill="${lang.color || theme.accent}">${bar}</text>
      ${text((pad + charW * (2.6 + filled + gap.length)).toFixed(1), y, `${pctLabel}]`, 'mono mut', `font-size="${fs}"`)}`;
  }).join('');

  const meterRows = Math.max(1, langs.length);
  const stats = [
    ['Tasks', `${formatCount(t.repos)} repos, ${formatCount(t.stars)} stars`],
    ['Load avg', `${loadAverage(t.weeks, 7)} ${loadAverage(t.weeks, 30)} ${loadAverage(t.weeks, 90)}`],
    ['Uptime', t.uptime],
  ];
  const statSvg = stats.map(([k, v], i) => {
    const y = 56 + i * 17;
    const keyText = `${k}: `;
    const keyW = monoWidth(keyText, fs);
    return `
      ${text(rightX, y, keyText, 'mono', `font-size="${fs}" fill="${theme.title}"`)}
      ${text((rightX + keyW).toFixed(1), y, fitMono(v, fs, rightW - keyW), 'mono ink', `font-size="${fs}" font-weight="600"`)}`;
  }).join('');

  // Process table
  const tableY = 56 + Math.max(meterRows, stats.length) * 17 + 6;
  const user = fitMono(t.login, fs, charW * 9).padEnd(9, ' ');
  const cols = `${'REPOS'.padStart(5)}  ${'USER'.padEnd(9)} S  ${'SHARE'.padStart(6)}  COMMAND`;
  const processRows = langs.map((lang, i) => {
    const y = tableY + 30 + i * 18;
    const line = `${String(lang.count ?? '-').padStart(5)}  ${user} ${i === 0 ? 'R' : 'S'}  ${`${(Number(lang.percentage) || 0).toFixed(1)}`.padStart(6)}  `;
    const cmdX = pad + 6 + monoWidth(line, fs);
    return `
      ${i === 0 ? `<rect x="${pad}" y="${y - fs - 2}" width="${inner}" height="${fs + 6}" fill="${theme.title}" fill-opacity="0.14" />` : ''}
      ${text(pad + 6, y, line, 'mono ink', `font-size="${fs}" xml:space="preserve"`)}
      ${text(cmdX.toFixed(1), y, fitMono(runtimeFor(lang.name), fs, width - pad - cmdX - 6), 'mono', `font-size="${fs}" fill="${lang.color || theme.accent}"`)}`;
  }).join('');
  const flagshipY = tableY + 30 + langs.length * 18;
  const flagshipLine = `${'1'.padStart(5)}  ${user} S  ${'-'.padStart(6)}  `;
  const flagship = t.topRepo && t.topRepo !== '–'
    ? `${text(pad + 6, flagshipY, flagshipLine, 'mono mut', `font-size="${fs}" xml:space="preserve"`)}
       ${text((pad + 6 + monoWidth(flagshipLine, fs)).toFixed(1), flagshipY, fitMono(`git push origin ${t.topRepo}`, fs, width - pad - (pad + 6 + monoWidth(flagshipLine, fs)) - 6), 'mono mut', `font-size="${fs}"`)}`
    : '';
  const rowsShown = langs.length + (flagship ? 1 : 0);
  const keysY = flagshipY + (flagship ? 18 : 0) + 10;
  const height = Math.round(keysY + 30);

  // Function-key bar
  const keys = [['F1', 'Help'], ['F2', 'Setup'], ['F3', 'Search'], ['F4', 'Filter'], ['F5', 'Tree'], ['F6', 'Sort'], ['F9', 'Kill'], ['F10', 'Quit']];
  let kx = pad;
  const keySvg = keys.map(([k, label]) => {
    const kw = monoWidth(k, fs - 0.5) + 4;
    const lw = monoWidth(label, fs - 0.5) + 8;
    if (kx + kw + lw > width - pad) return '';
    const out = `${text(kx, keysY + 13, k, 'mono ink', `font-size="${fs - 0.5}" font-weight="700"`)}
      <rect x="${(kx + kw - 1).toFixed(1)}" y="${keysY + 1}" width="${(lw - 2).toFixed(1)}" height="${fs + 5}" fill="${theme.title}" fill-opacity="0.85" />
      ${text((kx + kw + 2).toFixed(1), keysY + 13, label, 'mono', `font-size="${fs - 0.5}" font-weight="600" fill="${theme.bg === 'transparent' ? '#000000' : theme.bg}"`)}`;
    kx += kw + lw;
    return out;
  }).join('');

  return card({
    width,
    height,
    title: `${t.login} — htop`,
    theme,
    body: `
      ${terminalChrome({ width, title: `htop — ${t.login}@github`, theme })}
      ${meters}
      ${statSvg}
      <rect x="${pad}" y="${tableY}" width="${inner}" height="${fs + 7}" fill="${theme.accent}" />
      ${text(pad + 6, tableY + fs + 2, cols, 'mono', `font-size="${fs}" font-weight="700" xml:space="preserve" fill="${theme.bg === 'transparent' ? '#000000' : theme.bg}"`)}
      ${rowsShown ? '' : text(pad + 6, tableY + 30, '(no processes: no language data yet)', 'mono mut', `font-size="${fs}"`)}
      ${processRows}
      ${flagship}
      ${keySvg}
    `,
  });
}

export default terminalCard;
