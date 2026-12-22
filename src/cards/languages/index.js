import { graphql } from '../../core/github/client.js';
import { LANGUAGES_QUERY } from '../../core/github/queries.js';
import { normalizeLanguages } from '../../core/github/normalize.js';
import { renderCardHeader } from '../../svg/header.js';
import { resolveTheme } from '../../svg/theme.js';
import { inkOn } from '../../svg/plate.js';
import { resolveCardWidth } from '../../svg/layout.js';
import {
  card,
  cellMeter,
  cellsThatFit,
  fitUi,
  formatPercent,
  hairline,
  monoWidth,
  padX,
  shareStrip,
  text,
  waffle,
} from '../../svg/kit.js';
import { renderAquarium } from './aquarium.js';
import { renderElements } from './elements.js';
import { renderPour } from './pour.js';
import { renderShelf } from './shelf.js';
import { renderSushi } from './sushi.js';
import { renderVariant } from '../variants.js';
import { displayCss, displaySize } from '../../svg/plate.js';

/** Variants get the same languages as the built-in layouts, so `hide` works on them too. */
const visible = (render) => (data, theme, options) => render({ ...data, languages: filterLanguages(data?.languages, options) }, theme, options);
const VARIANTS = { pour: visible(renderPour), shelf: visible(renderShelf), elements: visible(renderElements), aquarium: visible(renderAquarium), sushi: visible(renderSushi) };

export const languagesCard = {
  id: 'languages',
  title: 'Top Languages',
  aliases: ['lang', 'top-languages'],
  cacheTtlMs: 21600000, // 6 hours

  async fetchData(username, options = {}) {
    const data = await graphql(LANGUAGES_QUERY, { login: username }, {
      ...options,
      cacheKey: options.cacheKey || `gh:languages:${username}`,
      ttlMs: options.ttlMs || this.cacheTtlMs,
    });

    const normalized = normalizeLanguages(data);
    if (!normalized || (!normalized.languages.length && !data?.user)) {
      throw new Error(`User "${username}" not found or has no repositories.`);
    }
    return normalized;
  },

  renderSvg(data, rawTheme, options = {}) {
    const theme = resolveTheme(rawTheme, options);
    const variant = renderVariant(VARIANTS, data, theme, options);
    if (variant) return variant;
    const layout = (options.layout || 'donut').toLowerCase();

    if (layout === 'treemap' || layout === 'blocks') {
      return renderTreemapLayout(data, theme, options);
    }
    if (layout === 'polyglot' || layout === 'mosaic') {
      return renderPolyglotLayout(data, theme, options);
    }
    if (layout === 'compact' || layout === 'mini') {
      return renderCompactLayout(data, theme, options);
    }
    if (layout === 'list' || layout === 'rank') {
      return renderListLayout(data, theme, options);
    }
    if (layout === 'evolution' || layout === 'shift' || layout === 'timeline') {
      return renderEvolutionLayout(data, theme, options);
    }
    if (layout === 'bars' || layout === 'horizontal' || layout === 'progress') {
      return renderBarsLayout(data, theme, options);
    }
    return renderDonutLayout(data, theme, options);
  },
};

function filterLanguages(languages = [], options = {}) {
  let list = [...languages];
  if (options.hide) {
    const hiddenSet = new Set(
      options.hide
        .split(',')
        .map((h) => h.trim().toLowerCase())
        .filter(Boolean)
    );
    list = list.filter((lang) => !hiddenSet.has(lang.name.toLowerCase()));

    // Renormalize percentages among remaining languages when filtered
    const filteredTotalSize = list.reduce((acc, l) => acc + (l.size || 0), 0);
    if (filteredTotalSize > 0) {
      list = list.map((lang) => ({
        ...lang,
        percentage: parseFloat(((lang.size / filteredTotalSize) * 100).toFixed(1)),
      }));
    }
  }
  return list;
}

function languageTitle(options, theme, width, badgeText, title = 'languages') {
  return renderCardHeader({ title, owner: options.username || '', badgeText, width, theme });
}

/** Folds everything past the shown languages into one neutral Other entry. */
function withOther(languages, shown, theme) {
  const head = languages.slice(0, shown);
  const rest = languages.slice(shown).reduce((acc, l) => acc + (l.percentage || 0), 0);
  return rest >= 0.5
    ? [...head, { name: 'Other', color: theme.secondaryText, percentage: Math.round(rest * 10) / 10 }]
    : head;
}

function languageCount(n) {
  return `${n} ${n === 1 ? 'language' : 'languages'}`;
}

function emptyMessage(x, y) {
  return text(x, y, 'No language data for public repositories yet.', 'mut', 'font-size="12"');
}

/**
 * 1. COMPACT: one strip and an inline legend.
 */
export function renderCompactLayout(data, theme, options = {}) {
  const count = parseInt(options.langs_count || options.count || '8', 10);
  const filtered = filterLanguages(data.languages || [], options);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const inner = width - pad * 2;
  const height = 115;

  const items = withOther(filtered, Math.min(count, 5), theme);
  const cols = width >= 700 ? 6 : 3;
  const colW = inner / cols;
  const legend = items.slice(0, cols * 2 - (items.length > cols * 2 ? 1 : 0)).map((lang, i) => {
    const x = Math.round(pad + (i % cols) * colW);
    const y = 76 + Math.floor(i / cols) * 19;
    const pct = formatPercent(lang.percentage);
    const nameRoom = colW - 13 - monoWidth(pct, 10.5) - 12;
    return `
      <rect x="${x}" y="${y - 8.5}" width="9" height="9" rx="2" fill="${lang.color}" />
      ${text(x + 13, y, fitUi(lang.name, 11, nameRoom), 'ink', 'font-size="11"')}
      ${text(Math.round(x + colW - 10), y, pct, 'mono mut', 'font-size="10.5" text-anchor="end"')}`;
  }).join('');

  return card({
    width,
    height,
    title: `Top languages${options.username ? ` for ${options.username}` : ''}`,
    theme,
    body: `
      ${languageTitle(options, theme, width, filtered.length ? languageCount(filtered.length) : null)}
      ${filtered.length
        ? shareStrip({ x: pad, y: 44, width: inner, items, size: 8, height: 12, theme, className: 'stacked-bar' }) + legend
        : emptyMessage(pad, 72)}
    `,
  });
}

/**
 * 2. DONUT: share at a glance, with ranked rows beside it.
 */
export function renderDonutLayout(data, theme, options = {}) {
  const count = parseInt(options.langs_count || options.count || '5', 10);
  const filtered = filterLanguages(data.languages || [], options);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const height = 216;

  const items = withOther(filtered, count, theme);
  const top = items[0];
  const cx = pad + 62;
  const cy = 118;
  const r = 54;
  const C = 2 * Math.PI * r;
  const total = items.reduce((acc, l) => acc + l.percentage, 0) || 100;
  const gap = items.length > 1 ? 2 : 0;

  let offset = 0;
  const arcs = items.map((lang) => {
    const length = (lang.percentage / total) * C;
    const visible = Math.max(1, length - gap);
    const arc = `<circle cx="${cx}" cy="${cy}" r="${r}" stroke="${lang.color}" stroke-width="11" stroke-dasharray="${visible.toFixed(2)} ${(C - visible).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" />`;
    offset += length;
    return arc;
  }).join('');

  const rowsX = cx + r + (width <= 440 ? 22 : 34);
  const rowsW = width - pad - rowsX;
  const rowH = Math.min(26, 156 / Math.max(1, items.length));
  const meterTotal = cellsThatFit(rowsW - 44, 6, 2);
  const rows = items.map((lang, i) => {
    const y = 58 + i * rowH;
    const pct = formatPercent(lang.percentage);
    return `
      ${text(rowsX, y, fitUi(lang.name, 11.5, rowsW - monoWidth(pct, 11) - 10), 'ink', 'font-size="11.5"')}
      ${text(width - pad, y, pct, 'mono mut', 'font-size="11" text-anchor="end"')}
      ${rowH >= 26 ? cellMeter({ x: rowsX, y: y + 5, total: meterTotal, ratio: lang.percentage / 100, size: 6, gap: 2, color: lang.color, theme, delay: i * 50 }) : ''}`;
  }).join('');

  return card({
    width,
    height,
    title: `Top languages${options.username ? ` for ${options.username}` : ''}`,
    theme,
    body: `
      ${languageTitle(options, theme, width, filtered.length ? `${languageCount(filtered.length)}${data.totalRepos ? ` across ${data.totalRepos} repos` : ''}` : null)}
      <circle cx="${cx}" cy="${cy}" r="${r}" stroke="${theme.barBg}" stroke-width="11" />
      ${arcs}
      ${top
        ? `${text(cx, cy + 1, formatPercent(top.percentage), 'num', 'font-size="19" text-anchor="middle"')}
           ${text(cx, cy + 17, fitUi(top.name, 11, r * 1.5), 'lbl', 'text-anchor="middle"')}`
        : text(cx, cy + 4, 'No data', 'lbl', 'text-anchor="middle"')}
      ${filtered.length ? rows : ''}
    `,
  });
}

/**
 * 3. LIST: a ranked table with a cell meter per language.
 */
export function renderListLayout(data, theme, options = {}) {
  const count = parseInt(options.langs_count || options.count || '5', 10);
  const filtered = filterLanguages(data.languages || [], options);
  const list = filtered.slice(0, count);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const inner = width - pad * 2;
  const rowH = 32;
  const height = list.length ? 54 + list.length * rowH : 104;

  const rankW = 24;
  const pctW = 42;
  const showMeta = width > 440;
  const metaW = showMeta ? (width >= 700 ? 150 : 104) : 0;
  const nameW = (inner - rankW - pctW - metaW) * (width >= 700 ? 0.42 : 0.5);
  const meterX = pad + rankW + nameW + 8;
  const meterW = inner - rankW - nameW - 8 - pctW - metaW - 10;
  const meterTotal = cellsThatFit(meterW, 6, 2);

  const rows = list.map((lang, i) => {
    const y = 58 + i * rowH;
    const repos = lang.repoCount ? `${lang.repoCount} ${lang.repoCount === 1 ? 'repo' : 'repos'}` : '';
    const months = lang.lastUsedMonthsAgo;
    const recency = months === undefined || months === null ? '' : months <= 1 ? 'active now' : `${months}mo ago`;
    const meta = [repos, recency].filter(Boolean).join(' · ');
    return `
      ${i > 0 ? hairline(pad, y - 20, width - pad, y - 20, theme) : ''}
      ${text(pad, y, `#${i + 1}`, 'mono mut', 'font-size="11"')}
      <rect x="${pad + rankW}" y="${y - 8.5}" width="9" height="9" rx="2" fill="${lang.color}" />
      ${text(pad + rankW + 13, y, fitUi(lang.name, 12, nameW - 13, 600), 'ink', 'font-size="12" font-weight="600"')}
      ${cellMeter({ x: meterX, y: y - 7.5, total: meterTotal, ratio: lang.percentage / 100, size: 6, gap: 2, color: lang.color, theme, delay: i * 50 })}
      ${showMeta && meta ? text(width - pad - pctW, y, fitUi(meta, 10.5, metaW - 8), 'mut', 'font-size="10.5" text-anchor="end"') : ''}
      ${text(width - pad, y, formatPercent(lang.percentage), 'num', 'font-size="12" text-anchor="end"')}`;
  }).join('');

  return card({
    width,
    height,
    title: `Language ranking${options.username ? ` for ${options.username}` : ''}`,
    theme,
    body: `
      ${languageTitle(options, theme, width, filtered.length ? languageCount(filtered.length) : null, 'language ranking')}
      ${list.length ? rows : emptyMessage(pad, 72)}
    `,
  });
}

/**
 * 4. POLYGLOT: a hundred-cell waffle, one cell per percent, keyed beside it.
 */
export function renderPolyglotLayout(data, theme, options = {}) {
  const count = parseInt(options.langs_count || options.count || '5', 10);
  const filtered = filterLanguages(data.languages || [], options);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);

  const items = withOther(filtered, count, theme);
  const size = width >= 700 ? 15 : 12;
  const gap = 2;
  const cols = width >= 700 ? 20 : 10;
  const rows = width >= 700 ? 5 : 10;
  const gridW = cols * (size + gap) - gap;
  const gridH = rows * (size + gap) - gap;
  const keyX = pad + gridW + (width <= 440 ? 18 : 26);
  const keyW = width - pad - keyX;
  const top = items[0];

  const headY = 50;
  const keyStart = top ? headY + 58 : headY;
  const rowH = 19;
  const keyRows = items.map((lang, i) => {
    const y = keyStart + i * rowH;
    const pct = formatPercent(lang.percentage);
    return `
      <rect x="${keyX}" y="${y - 8.5}" width="9" height="9" rx="2" fill="${lang.color}" />
      ${text(keyX + 13, y, fitUi(lang.name, 11.5, keyW - 13 - monoWidth(pct, 11) - 8), 'ink', 'font-size="11.5"')}
      ${text(width - pad, y, pct, 'mono mut', 'font-size="11" text-anchor="end"')}`;
  }).join('');
  const keyEnd = keyStart + items.length * rowH;
  const height = Math.max(50 + gridH + 20, keyEnd + 10);

  return card({
    width,
    height,
    title: `Polyglot footprint${options.username ? ` for ${options.username}` : ''}`,
    theme,
    body: `
      ${languageTitle(options, theme, width, filtered.length ? languageCount(filtered.length) : null, 'polyglot')}
      ${waffle({ x: pad, y: 50, items, cols, rows, size, gap, theme })}
      ${top ? `
        ${text(keyX, headY + 11, fitUi(top.name, 11, keyW), 'lbl')}
        ${text(keyX, headY + 34, formatPercent(top.percentage), 'num', 'font-size="24"')}` : ''}
      ${filtered.length ? keyRows : text(keyX, 72, 'No language data', 'mut', 'font-size="12"')}
    `,
  });
}

/**
 * 5. EVOLUTION: all-time share against the last twelve months, one dumbbell per language.
 * Without recent data it says so instead of implying a shift.
 */
export function renderEvolutionLayout(data, theme, options = {}) {
  const filtered = filterLanguages(data.languages || [], options);
  const list = filtered.slice(0, 5);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const inner = width - pad * 2;
  const rowH = 28;
  const hasRecent = list.some((l) => typeof l.recentShare === 'number');
  const height = list.length ? 102 + list.length * rowH : 104;

  const nameW = width <= 440 ? 84 : 112;
  const deltaW = 62;
  const trackX = pad + nameW + 6;
  const trackW = inner - nameW - deltaW - 12;
  const maxShare = Math.max(1, ...list.flatMap((l) => [l.percentage, l.recentShare ?? l.percentage]));
  const px = (share) => trackX + (share / maxShare) * trackW;

  const rows = list.map((lang, i) => {
    const y = 76 + i * rowH;
    const allTime = lang.percentage;
    const recent = lang.recentShare ?? allTime;
    const delta = Math.round((recent - allTime) * 10) / 10;
    const a = px(allTime);
    const b = px(recent);
    const deltaLabel = !hasRecent ? formatPercent(allTime) : delta === 0 ? 'no change' : `${delta > 0 ? '▲' : '▼'} ${Math.abs(delta).toFixed(1)}`;
    return `
      ${text(pad, y, fitUi(lang.name, 11.5, nameW - 8), 'ink', 'font-size="11.5"')}
      <line x1="${trackX}" y1="${y - 4}" x2="${trackX + trackW}" y2="${y - 4}" stroke="${theme.barBg}" stroke-width="2" stroke-linecap="round" />
      ${hasRecent ? `<line x1="${a.toFixed(1)}" y1="${y - 4}" x2="${b.toFixed(1)}" y2="${y - 4}" stroke="${lang.color}" stroke-width="3" stroke-linecap="round" />` : ''}
      <rect x="${(a - 4.5).toFixed(1)}" y="${y - 8.5}" width="9" height="9" rx="2" fill="${theme.bg === 'transparent' ? theme.barBg : theme.bg}" stroke="${lang.color}" stroke-width="1.5" />
      ${hasRecent ? `<rect class="ci" x="${(b - 4.5).toFixed(1)}" y="${y - 8.5}" width="9" height="9" rx="2" fill="${lang.color}" />` : ''}
      ${text(width - pad, y, deltaLabel, 'mono ink', 'font-size="10.5" text-anchor="end"')}`;
  }).join('');

  const legendY = 52;
  const legendItems = hasRecent
    ? `<rect x="${pad + 0.75}" y="${legendY - 8}" width="8" height="8" rx="2" stroke="${theme.secondaryText}" stroke-width="1.5" />
       ${text(pad + 14, legendY, 'All time', 'lbl')}
       <rect x="${pad + 70}" y="${legendY - 8.5}" width="9" height="9" rx="2" fill="${theme.secondaryText}" />
       ${text(pad + 84, legendY, 'Last 12 months', 'lbl')}
       ${text(width - pad, legendY, 'pts', 'lbl', 'text-anchor="end"')}`
    : text(pad, legendY, 'All-time share', 'lbl');

  let caption = '';
  if (list.length) {
    if (!hasRecent) {
      caption = 'Recent activity is not available, so no shift is shown.';
    } else {
      const biggest = list.reduce((best, l) => {
        const shift = (l.recentShare ?? l.percentage) - l.percentage;
        return shift > best.shift ? { name: l.name, shift } : best;
      }, { name: null, shift: 0.5 });
      caption = biggest.name
        ? `${biggest.name} is gaining the most ground, up ${Math.round(biggest.shift * 10) / 10} points.`
        : 'The language mix has held steady over the last 12 months.';
    }
  }

  return card({
    width,
    height,
    title: `Language evolution${options.username ? ` for ${options.username}` : ''}`,
    theme,
    body: `
      ${languageTitle(options, theme, width, null, 'language shift')}
      ${list.length ? `${legendItems}${rows}${text(pad, height - 16, fitUi(caption, 11, inner), 'lbl')}` : emptyMessage(pad, 72)}
    `,
  });
}

/**
 * 6. BARS: Smooth horizontal proportional bars with inline repo counts and percentages.
 */
export function renderBarsLayout(data, theme, options = {}) {
  const count = parseInt(options.langs_count || options.count || '6', 10);
  const filtered = filterLanguages(data.languages || [], options);
  const list = filtered.slice(0, Math.min(count, 8));
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const inner = width - pad * 2;
  const rowH = 34;
  const height = list.length ? 54 + list.length * rowH : 104;
  const maxPct = Math.max(1, ...list.map((l) => l.percentage || 0));

  const rows = list.map((lang, i) => {
    const y = 58 + i * rowH;
    const pct = formatPercent(lang.percentage);
    const barW = Math.max(4, ((lang.percentage || 0) / maxPct) * inner);
    const reposText = lang.repoCount ? `${lang.repoCount} ${lang.repoCount === 1 ? 'repo' : 'repos'}` : '';
    const rightMeta = reposText ? `${reposText} · ${pct}` : pct;
    return `
      <rect x="${pad}" y="${y - 8.5}" width="8" height="8" rx="2" fill="${lang.color}" />
      ${text(pad + 13, y, fitUi(lang.name, 11.5, inner - monoWidth(rightMeta, 11) - 24, 600), 'ink', 'font-size="11.5" font-weight="600"')}
      ${text(width - pad, y, rightMeta, 'mono mut', 'font-size="11" text-anchor="end"')}
      <rect x="${pad}" y="${y + 6}" width="${inner}" height="7" rx="3.5" fill="${theme.barBg}" />
      <rect class="ci" x="${pad}" y="${y + 6}" width="${barW.toFixed(1)}" height="7" rx="3.5" fill="${lang.color}" style="animation-delay:${i * 55}ms" />`;
  }).join('');

  return card({
    width,
    height,
    title: `Top languages${options.username ? ` for ${options.username}` : ''}`,
    theme,
    body: `
      ${languageTitle(options, theme, width, filtered.length ? languageCount(filtered.length) : null, 'language bars')}
      ${list.length ? rows : emptyMessage(pad, 72)}
    `,
  });
}

export default languagesCard;

/** Squarified treemap: lays out weights in rows that keep cells close to square. */
export function squarify(items, x, y, w, h) {
  const total = items.reduce((acc, it) => acc + it.weight, 0);
  if (!items.length || total <= 0 || w <= 0 || h <= 0) return [];
  const scale = (w * h) / total;
  const queue = items.map((it) => ({ ...it, area: it.weight * scale }));
  const out = [];
  let rx = x;
  let ry = y;
  let rw = w;
  let rh = h;

  const worst = (row, side) => {
    const sum = row.reduce((acc, r) => acc + r.area, 0);
    const max = Math.max(...row.map((r) => r.area));
    const min = Math.min(...row.map((r) => r.area));
    return Math.max((side * side * max) / (sum * sum), (sum * sum) / (side * side * min));
  };

  while (queue.length) {
    const side = Math.min(rw, rh);
    const row = [queue.shift()];
    while (queue.length && worst([...row, queue[0]], side) <= worst(row, side)) row.push(queue.shift());
    const sum = row.reduce((acc, r) => acc + r.area, 0);
    if (rw >= rh) {
      const colW = sum / rh;
      let cy = ry;
      for (const r of row) {
        const ch = r.area / colW;
        out.push({ ...r, x: rx, y: cy, w: colW, h: ch });
        cy += ch;
      }
      rx += colW;
      rw -= colW;
    } else {
      const rowH = sum / rw;
      let cx = rx;
      for (const r of row) {
        const cw = r.area / rowH;
        out.push({ ...r, x: cx, y: ry, w: cw, h: rowH });
        cx += cw;
      }
      ry += rowH;
      rh -= rowH;
    }
  }
  return out;
}

/**
 * 7. TREEMAP: area is share of code, largest language in the top-left corner.
 */
export function renderTreemapLayout(data, theme, options = {}) {
  const count = parseInt(options.langs_count || options.count || '8', 10);
  const filtered = filterLanguages(data.languages || [], options);
  const width = resolveCardWidth(options.width, 495);
  const pad = padX(width);
  const inner = width - pad * 2;
  const mapY = 46;
  const mapH = width >= 700 ? 240 : 204;
  const shown = withOther(filtered, Math.max(3, Math.min(count, 12)), theme).filter((l) => l.percentage > 0);
  const height = shown.length ? mapY + mapH + 22 : 100;
  const gap = 3;

  const cells = squarify(
    shown.map((l) => ({ ...l, weight: l.percentage })),
    pad, mapY, inner + gap, mapH + gap,
  ).map((c, i) => {
    const w = Math.max(0, c.w - gap);
    const h = Math.max(0, c.h - gap);
    const fill = /^#[0-9a-f]{6}$/i.test(c.color || '') ? c.color : theme.secondaryText;
    const ink = /^#[0-9a-f]{6}$/i.test(fill) ? inkOn(fill) : theme.text;
    const share = formatPercent(c.percentage);
    // Names run sideways in tall, narrow cells, so more of them can be labelled.
    const sideways = w < 60 && h > w * 1.3;
    const [along, across] = sideways ? [h, w] : [w, h];
    const nameSize = displaySize(c.name, along - 16, Math.min(38, across * (sideways ? 0.62 : 0.4)));
    const shareSize = displaySize(share, w - 16, Math.min(i === 0 ? 54 : 34, h * 0.36));
    const inkText = (x, y, value, size, extra = '') => text(x.toFixed(1), y.toFixed(1), value, 'd', `font-size="${size}" fill="${ink}"${extra}`);
    let label = '';
    if (nameSize >= 10 && sideways) {
      const [tx, ty] = [c.x + w / 2 + nameSize * 0.36, c.y + h - 8];
      label = inkText(tx, ty, c.name, nameSize, ` transform="rotate(-90 ${tx.toFixed(1)} ${ty.toFixed(1)})"`);
    } else if (nameSize >= 10) {
      label = inkText(c.x + 8, c.y + 7 + nameSize * 0.76, c.name, nameSize);
      if (shareSize >= 10 && h >= (nameSize + shareSize) * 0.8 + 18) label += inkText(c.x + 8, c.y + h - 9, share, shareSize);
    }
    return `<g class="ci treemap-cell" style="animation-delay:${i * 70}ms">
      <rect x="${c.x.toFixed(1)}" y="${c.y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${fill}" />
      <rect class="tm-glow" style="animation-delay:${(1.5 + i * 0.35).toFixed(2)}s" x="${c.x.toFixed(1)}" y="${c.y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="#ffffff" opacity="0" />
      ${label}
    </g>`;
  }).join('');

  return card({
    width,
    height,
    title: 'Top languages as a treemap',
    theme,
    css: `${displayCss()}
    .tm-glow { animation: tmGlow 7s ease-out infinite; }
    @keyframes tmGlow { 0%, 14%, 100% { opacity: 0; } 5% { opacity: .32; } }
    @media (prefers-reduced-motion: reduce) { .tm-glow { animation: none; } }`,
    body: `
      ${languageTitle(options, theme, width, languageCount(filtered.length), 'treemap')}
      ${shown.length ? cells : emptyMessage(pad, 76)}
    `,
  });
}
