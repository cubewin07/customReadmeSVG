import { graphql } from '../../core/github/client.js';
import { REPOS_QUERY } from '../../core/github/queries.js';
import { normalizeRepos } from '../../core/github/normalize.js';
import { icons } from '../../svg/icons.js';
import { renderCardHeader } from '../../svg/header.js';
import { wrapText } from '../../svg/text.js';
import { resolveTheme } from '../../svg/theme.js';
import { resolveCardWidth } from '../../svg/layout.js';
import {
  card,
  fitUi,
  hairline,
  metaRow,
  monoWidth,
  padX,
  poster,
  shareStrip,
  text,
  uiWidth,
} from '../../svg/kit.js';
import { renderClaw } from './claw.js';
import { renderMarquee } from './marquee.js';
import { renderMoles } from './moles.js';
import { renderRadar } from './radar.js';
import { renderStickers } from './stickers.js';
import { renderVariant } from '../variants.js';
import { displayWidth } from '../../svg/plate.js';

const VARIANTS = { marquee: renderMarquee, claw: renderClaw, moles: renderMoles, radar: renderRadar, stickers: renderStickers };

export const reposCard = {
  id: 'repos',
  title: 'Top Repositories',
  aliases: ['top-repos'],
  cacheTtlMs: 7200000, // 2 hours

  async fetchData(username, options = {}) {
    const data = await graphql(REPOS_QUERY, { login: username }, {
      ...options,
      cacheKey: options.cacheKey || `gh:repos:${username}`,
      ttlMs: options.ttlMs || this.cacheTtlMs,
    });

    const normalized = normalizeRepos(data, options);
    if (!normalized || (!normalized.repos.length && !data?.user)) {
      throw new Error(`User "${username}" not found or has no public repositories.`);
    }
    return normalized;
  },

  renderSvg(data, theme, options = {}) {
    const variant = renderVariant(VARIANTS, data, resolveTheme(theme, options), options);
    if (variant) return variant;
    return renderV1Svg(data, theme, options);
  },
};

export function formatRelativeTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return 'today';
  if (diffDays === 1) return 'yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`;
  return `${Math.floor(diffDays / 365)}y ago`;
}

function formatCount(num) {
  if (num === null || num === undefined) return '0';
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
  }
  return num.toString();
}

function repoFacts(repo, theme, { language = true, watchers = false, time = true } = {}) {
  const lang = repo.primaryLanguage;
  const watching = repo.watchers ?? repo.watchersCount;
  return [
    language && lang ? { col: 'language', text: fitUi(lang.name, 11, 88), swatch: lang.color || theme.secondaryText } : null,
    { col: 'stars', text: formatCount(repo.stargazerCount), icon: icons.star(theme.secondaryText), mono: true },
    { col: 'forks', text: formatCount(repo.forkCount), icon: icons.fork(theme.secondaryText), mono: true },
    watchers && watching ? { text: formatCount(watching), icon: icons.eye(theme.secondaryText), mono: true } : null,
    time && (repo.pushedAt || repo.updatedAt) ? { col: 'time', text: formatRelativeTime(repo.pushedAt || repo.updatedAt) } : null,
  ].filter(Boolean);
}

function repoName(x, y, name, maxWidth, size = 13) {
  return poster(x, y, name, Math.round(size * 1.45), maxWidth, { cls: 'lnk', min: 15 });
}

function descriptionLines(x, y, description, maxWidth, maxLines, size = 11.5, lineHeight = 15.5) {
  if (!description) return '';
  return wrapText(description, size, maxWidth - 6, maxLines)
    .map((line, i) => text(x, y + i * lineHeight, line, 'mut', `font-size="${size}"`))
    .join('');
}

/** Description, or the latest commit subject when the repo has no description. */
function repoBlurb(x, y, repo, maxWidth, maxLines, size = 11.5, lineHeight = 15.5) {
  if (repo.description) return descriptionLines(x, y, repo.description, maxWidth, maxLines, size, lineHeight);
  const commit = repo.lastCommit;
  if (!commit?.message) return '';
  const sha = commit.sha ? String(commit.sha).slice(0, 7) : '';
  const shaW = sha ? monoWidth(sha, size - 1) + 7 : 0;
  return `${sha ? text(x, y, sha, 'mono ink', `font-size="${size - 1}" fill-opacity="0.75"`) : ''}${text(x + shaW, y, fitUi(commit.message, size, maxWidth - shaW - 6), 'mut', `font-size="${size}"`)}`;
}

/** Eight weeks of commits as thin bars, so the shape reads without a chart frame. */
function weeklyBars({ x, y, width, height, bins = [], theme }) {
  const values = bins.length ? bins.slice(-8) : new Array(8).fill(0);
  const max = Math.max(1, ...values);
  const gap = 2;
  const barW = (width - gap * (values.length - 1)) / values.length;
  const bars = values.map((v, i) => {
    const h = v > 0 ? Math.max(2, (v / max) * height) : 1.5;
    return `<rect x="${(x + i * (barW + gap)).toFixed(1)}" y="${(y + height - h).toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="1" fill="${v > 0 ? theme.accent : theme.barBg}" fill-opacity="${i === values.length - 1 && v > 0 ? 1 : v > 0 ? 0.55 : 1}" />`;
  }).join('');
  return `<g class="sparkline">${bars}</g>`;
}

function repoLanguageShares(repo) {
  if (Array.isArray(repo.languages) && repo.languages.length) return repo.languages;
  return repo.primaryLanguage ? [{ ...repo.primaryLanguage, percentage: 100 }] : [];
}

function reposCardShell({ width, height, options, theme, title, badgeText, body }) {
  const owner = options.username || '';
  return card({
    width,
    height,
    title: `Repositories${owner ? ` by ${owner}` : ''}`,
    theme,
    body: `${renderCardHeader({ title, owner, badgeText, width, theme })}${body}`,
  });
}

const NO_REPOS = 'No public repositories to show yet.';

function renderV1Svg(data, rawTheme, options = {}) {
  const theme = resolveTheme(rawTheme, options);
  const layout = (options.layout || 'grid').toLowerCase();

  if (layout === 'featured' || layout === 'hero' || layout === 'spotlight' || layout === 'showcase') {
    return renderV1FeaturedSvg(data, theme, options);
  }
  if (layout === 'timeline' || layout === 'activity' || layout === 'tree') {
    return renderV1TimelineSvg(data, theme, options);
  }
  if (layout === 'compact' || layout === 'ledger' || layout === 'table' || layout === 'leaderboard' || layout === 'ranked' || layout === 'rank') {
    return renderV1CompactSvg(data, theme, options);
  }
  return renderV1GridSvg(data, theme, options);
}

/**
 * 1. GRID: an unboxed table of repositories, ruled between rows and columns.
 */
function renderV1GridSvg(data, theme, options = {}) {
  const width = resolveCardWidth(options.width);
  const pad = padX(width);
  const inner = width - pad * 2;
  const repos = (data.repos || []).slice(0, 6);
  const cols = width < 450 ? 1 : width >= 800 ? 3 : 2;
  const gutter = 28;
  const colW = (inner - gutter * (cols - 1)) / cols;
  const hasDescriptions = repos.some((r) => r.description);
  const hasBlurbs = hasDescriptions || repos.some((r) => r.lastCommit?.message);
  const rowH = hasDescriptions ? 88 : hasBlurbs ? 70 : 56;
  const metaOffset = rowH - 12;
  const rows = Math.max(1, Math.ceil(repos.length / cols));
  const startY = 44;
  const height = repos.length ? startY + rows * rowH + 4 : 96;

  const items = repos.map((repo, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = Math.round(pad + col * (colW + gutter));
    const y = startY + row * rowH;
    const divider = col > 0
      ? hairline(x - gutter / 2, y + 8, x - gutter / 2, y + rowH - 8, theme)
      : '';
    return `
      ${row > 0 && col === 0 ? hairline(pad, y, width - pad, y, theme) : ''}
      ${divider}
      ${repoName(x, y + 22, repo.name, colW)}
      ${repoBlurb(x, y + 40, repo, colW, 2)}
      ${metaRow({ x, y: y + metaOffset, maxWidth: colW, gap: 10, items: repoFacts(repo, theme) })}`;
  }).join('');

  return reposCardShell({
    width,
    height,
    options,
    theme,
    title: 'repositories',
    badgeText: repos.length ? `${repos.length} shown` : null,
    body: repos.length ? items : text(pad, 70, NO_REPOS, 'mut', 'font-size="12"'),
  });
}

/**
 * 2. FEATURED: the headline project at full width, runners-up beneath it.
 */
function renderV1FeaturedSvg(data, theme, options = {}) {
  const width = resolveCardWidth(options.width);
  const pad = padX(width);
  const inner = width - pad * 2;
  const repos = (data.repos || []).slice(0, 3);
  const lead = repos[0];
  const others = repos.slice(1);

  if (!lead) {
    return reposCardShell({ width, height: 96, options, theme, title: 'repositories', body: text(pad, 70, NO_REPOS, 'mut', 'font-size="12"') });
  }

  const tag = lead.latestRelease ? String(lead.latestRelease) : '';
  const tagW = tag ? monoWidth(tag, 11) + 10 : 0;
  const barsW = 60;
  const leadH = 122;
  const topicsY = 118;
  const shares = repoLanguageShares(lead);
  const secondaryY = 44 + leadH;
  const colW = others.length > 1 ? (inner - 28) / 2 : inner;
  const height = others.length ? secondaryY + 74 : secondaryY + 2;

  const secondary = others.map((repo, i) => {
    const x = Math.round(pad + i * (colW + 28));
    return `
      ${i > 0 ? hairline(x - 14, secondaryY + 10, x - 14, secondaryY + 64, theme) : ''}
      ${repoName(x, secondaryY + 22, repo.name, colW, 12.5)}
      ${repoBlurb(x, secondaryY + 39, repo, colW, 1, 11)}
      ${metaRow({ x, y: secondaryY + 58, maxWidth: colW, gap: 10, items: repoFacts(repo, theme) })}`;
  }).join('');

  return reposCardShell({
    width,
    height,
    options,
    theme,
    title: 'repositories',
    badgeText: 'Featured',
    body: `
      ${repoName(pad, 72, lead.name, inner - barsW - tagW - 16, 20)}
      ${tag ? text(Math.round(pad + Math.min(displayWidth(lead.name, 29), inner - barsW - tagW - 16) + 10), 70, tag, 'mono mut', 'font-size="11"') : ''}
      ${(lead.sparkline || []).some((v) => v > 0) ? weeklyBars({ x: width - pad - barsW, y: 54, width: barsW, height: 18, bins: lead.sparkline, theme }) : ''}
      ${repoBlurb(pad, 90, lead, inner, 1, 12)}
      ${metaRow({ x: pad, y: 108, maxWidth: inner, gap: 12, items: (lead.topics || []).slice(0, 5).map((t) => ({ text: `#${t}`, mono: true })) })}
      ${shares.length ? shareStrip({ x: pad, y: topicsY, width: inner, items: shares, size: 6, height: 6, theme, className: 'language-bar' }) : ''}
      ${metaRow({ x: pad, y: 150, maxWidth: inner, items: repoFacts(lead, theme, { watchers: true }) })}
      ${others.length ? hairline(pad, secondaryY, width - pad, secondaryY, theme) : ''}
      ${secondary}
    `,
  });
}

/**
 * 4. TIMELINE: repositories as a git log, newest first, on one commit rail.
 */
function renderV1TimelineSvg(data, theme, options = {}) {
  const width = resolveCardWidth(options.width);
  const pad = padX(width);
  const repos = [...(data.repos || [])]
    .sort((a, b) => new Date(b.pushedAt || b.updatedAt || 0) - new Date(a.pushedAt || a.updatedAt || 0))
    .slice(0, 5);
  const rowH = 62;
  const startY = 50;
  const height = repos.length ? startY + repos.length * rowH : 96;

  const railX = pad + 4.5;
  const textX = pad + 22;
  const textW = width - pad - textX;
  const rail = repos.length > 1
    ? `<line x1="${railX}" y1="${startY + 10}" x2="${railX}" y2="${startY + (repos.length - 1) * rowH + 10}" stroke="${theme.border}" stroke-width="1.5" />`
    : '';

  const rows = repos.map((repo, i) => {
    const y = startY + i * rowH;
    const when = repo.pushedAt || repo.updatedAt;
    const pushed = when ? `pushed ${formatRelativeTime(when)}` : '';
    const pushedW = uiWidth(pushed, 11) + 6;
    const facts = repoFacts(repo, theme, { time: false, language: width > 440 });
    const factsW = Math.min(textW * 0.5, 210);
    const sha = repo.lastCommit?.sha;
    const message = sha ? repo.lastCommit.message || '' : repo.description || '';
    const shaW = sha ? monoWidth(sha, 11) + 8 : 0;
    return `
      <rect x="${pad}" y="${y + 5}" width="9" height="9" rx="2" fill="${repo.primaryLanguage?.color || theme.accent}" />
      ${repoName(textX, y + 14, repo.name, textW - pushedW - 8, 13)}
      ${pushed ? text(width - pad, y + 14, pushed, 'mut', 'font-size="11" text-anchor="end"') : ''}
      ${sha ? text(textX, y + 32, sha, 'mono ink', 'font-size="11"') : ''}
      ${text(textX + shaW, y + 32, fitUi(message, 11, textW - shaW - 2), 'mut', 'font-size="11"')}
      ${metaRow({ x: textX, y: y + 47, maxWidth: factsW + textW * 0.3, gap: 10, items: facts })}`;
  }).join('');

  return reposCardShell({
    width,
    height,
    options,
    theme,
    title: 'recently pushed',
    body: repos.length ? `${rail}${rows}` : text(pad, 70, NO_REPOS, 'mut', 'font-size="12"'),
  });
}

/**
 * 6. COMPACT: dense single-line-per-repo ledger for tight READMEs.
 */
function renderV1CompactSvg(data, theme, options = {}) {
  const width = resolveCardWidth(options.width);
  const pad = padX(width);
  const inner = width - pad * 2;
  const repos = (data.repos || []).slice(0, 6);
  const rowH = 28;
  const startY = 48;
  const height = repos.length ? startY + repos.length * rowH + 6 : 96;
  const metaW = width <= 440 ? 150 : Math.min(inner * 0.52, 240);

  // One column per fact, as wide as its widest value, laid out from the right edge until the room runs out.
  const facts = repos.map((repo) => repoFacts(repo, theme, { language: width >= 540, time: true }));
  const columns = [];
  let used = 0;
  for (const col of ['time', 'forks', 'stars', 'language']) {
    const cells = facts.map((row) => row.find((f) => f.col === col)).filter(Boolean);
    if (!cells.length) continue;
    const w = Math.ceil(Math.max(...cells.map((f) => (f.swatch || f.icon ? 14 : 0) + (f.mono ? monoWidth(f.text, 11) : uiWidth(f.text, 11))))) + 1;
    const next = used + (used ? 10 : 0) + w;
    if (next > metaW) break;
    used = next;
    columns.push({ col, w, x: width - pad - used });
  }

  const rows = repos.map((repo, i) => {
    const y = startY + i * rowH;
    const swatch = repo.primaryLanguage?.color || theme.secondaryText;
    return `
      ${i > 0 ? hairline(pad, y - 6, width - pad, y - 6, theme) : ''}
      <rect x="${pad}" y="${y + 4}" width="8" height="8" rx="2" fill="${swatch}" />
      ${repoName(pad + 14, y + 12, repo.name, inner - metaW - 22, 12)}
      ${columns.map(({ col, x, w }) => metaRow({ x, y: y + 12, maxWidth: w, items: facts[i].filter((f) => f.col === col) })).join('')}`;
  }).join('');

  return reposCardShell({
    width,
    height,
    options,
    theme,
    title: 'repositories',
    badgeText: repos.length ? `${repos.length} shown` : null,
    body: repos.length ? rows : text(pad, 70, NO_REPOS, 'mut', 'font-size="12"'),
  });
}

export default reposCard;
