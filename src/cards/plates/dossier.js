import { graphql } from '../../core/github/client.js';
import { PROFILE_QUERY, PROFILE_QUERY_WITHOUT_ORGS } from '../../core/github/queries.js';
import { normalizeProfile } from '../../core/github/normalize.js';
import {
  DISPLAY_CAP,
  PLATE_PAD,
  PLATE_WIDTH,
  displayWidth,
  fitDisplay,
  fitMonoText,
  plate,
  plateText,
  plateTheme,
} from '../../svg/plate.js';
import { renderVariant } from '../variants.js';
import { renderFigure } from './figure.js';
import { renderCasefile } from './casefile.js';
import { renderManual } from './manual.js';

const VARIANTS = { figure: renderFigure, casefile: renderCasefile, manual: renderManual };

function formatCompact(n) {
  const num = Number(n) || 0;
  if (num >= 1e6) return `${(num / 1e6).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1e3) return `${(num / 1e3).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export const dossierCard = {
  id: 'dossier',
  title: 'Developer Dossier Plate',
  aliases: ['passport', 'spec'],
  cacheTtlMs: 3600000,

  async fetchData(username, options = {}) {
    const data = await graphql(PROFILE_QUERY, { login: username }, {
      ...options,
      fallbackQuery: PROFILE_QUERY_WITHOUT_ORGS,
      cacheKey: options.cacheKey || `gh:dossier:${username}`,
      ttlMs: options.ttlMs || this.cacheTtlMs,
    });
    const normalized = normalizeProfile(data);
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
    const height = 470;

    const login = data?.login || options.username || 'developer';
    const rawName = String(options.name || data?.name || login).toUpperCase();
    const bio = String(options.role || data?.bio || '').trim();
    const createdYear = data?.createdAt && !Number.isNaN(new Date(data.createdAt).getTime())
      ? new Date(data.createdAt).getFullYear()
      : null;

    const naturalSize = Math.min(136, (inner / Math.max(1, displayWidth(rawName, 100))) * 100);
    const nameSize = Math.max(64, naturalSize);
    const nameShown = fitDisplay(rawName, nameSize, inner);
    const nameBaseline = Math.round(74 + nameSize * DISPLAY_CAP);

    const topLangs = Array.isArray(data?.topLanguages) ? data.topLanguages.slice(0, 3) : [];
    // As many of the top languages as the column can show whole.
    const stackRoom = inner / 3 - 14;
    const stacks = topLangs.map((_, i) => topLangs.slice(0, topLangs.length - i).map((l) => l.name).join(' / '));
    const stackLabel = stacks.find((s) => displayWidth(s.toUpperCase(), 30) <= stackRoom) || topLangs[0]?.name || 'NONE';
    const topRepoName = data?.topRepo?.name || 'NONE';
    const location = (data?.location || '').trim();
    const createdLabel = createdYear ? `SINCE ${createdYear}` : 'ON GITHUB';
    // An empty company field does not make someone independent: fall back to their first org.
    const firstOrg = Array.isArray(data?.organizations) ? data.organizations.find((o) => o?.name || o?.login) : null;
    const company = (data?.company || '').trim() || (firstOrg?.name || firstOrg?.login || '').trim() || 'INDEPENDENT';
    const reposCount = formatCompact(data?.repositories || 0);
    const starsCount = formatCompact(data?.totalStars || 0);
    const followersCount = formatCompact(data?.followers || 0);
    const totalContribs = formatCompact(data?.calendar?.totalContributions ?? data?.totalContributions ?? 0);

    // 2x3 architectural spec grid
    const gridTop = bio ? nameBaseline + 56 : nameBaseline + 32;
    const rowH = 74;
    const cols = 3;
    const colW = inner / cols;
    const specs = [
      { label: 'PRIMARY STACK', value: stackLabel.toUpperCase(), accent: true },
      { label: 'FLAGSHIP REPOSITORY', value: topRepoName.toUpperCase() },
      { label: 'REPOS / STARS', value: `${reposCount} / ${starsCount}` },
      { label: 'ORGANIZATION', value: company.toUpperCase() },
      location
        ? { label: 'LOCATION', value: location.toUpperCase() }
        : { label: 'MEMBER', value: createdLabel },
      { label: 'FOLLOWERS / 12M ACTIVITY', value: `${followersCount} / ${totalContribs}` },
    ];

    const specCells = specs.map((spec, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = Math.round(pad + col * colW);
      const y = gridTop + row * rowH;
      const cellPad = col > 0 ? 18 : 0;
      const room = colW - cellPad - 14;
      return `<g class="fade" style="animation-delay:${120 + idx * 55}ms">
        ${col > 0 ? `<line x1="${x}" y1="${y + 4}" x2="${x}" y2="${y + rowH - 10}" stroke="${theme.subtleBorder || theme.border}"/>` : ''}
        ${row > 0 && col === 0 ? `<line x1="${pad}" y1="${y - 4}" x2="${width - pad}" y2="${y - 4}" stroke="${theme.subtleBorder || theme.border}"/>` : ''}
        ${plateText(x + cellPad, y + 20, spec.label, 'm mut', 'font-size="13"')}
        ${plateText(x + cellPad, y + 54, fitDisplay(spec.value, 30, room), `d ${spec.accent ? 'hot' : 'ink'}`, 'font-size="30"')}
      </g>`;
    }).join('');

    // Bottom 52-week contribution barcode
    const weeks = Array.isArray(data?.calendar?.weeks)
      ? data.calendar.weeks
      : Array.isArray(data?.weeks)
      ? data.weeks
      : [];
    const recentWeeks = weeks.slice(-52);
    const weeklyTotals = recentWeeks.map((w) =>
      (w?.contributionDays || []).reduce((acc, d) => acc + (d?.contributionCount || 0), 0)
    );
    const maxWeek = Math.max(1, ...weeklyTotals);
    // The bars take whatever height the rows above leave them.
    const barcodeH = Math.max(26, Math.min(48, height - 40 - (gridTop + rowH * 2 + 30)));
    const barcodeY = height - 40 - barcodeH;
    const barsCount = 52;
    const gap = 3;
    const barW = (inner - gap * (barsCount - 1)) / barsCount;
    const barcode = Array.from({ length: barsCount }, (_, i) => {
      const offset = barsCount - weeklyTotals.length;
      const val = i >= offset ? weeklyTotals[i - offset] : 0;
      const x = pad + i * (barW + gap);
      const ratio = val > 0 ? val / maxWeek : 0;
      const h = val > 0 ? Math.max(6, Math.round(Math.sqrt(ratio) * barcodeH)) : 4;
      const fill = val === 0 ? theme.barBg : ratio > 0.7 ? theme.accent : theme.text;
      const opacity = val === 0 ? '1' : ratio > 0.7 ? '1' : (0.3 + ratio * 0.55).toFixed(2);
      return `<rect x="${x.toFixed(1)}" y="${barcodeY + barcodeH - h}" width="${barW.toFixed(1)}" height="${h}" rx="1.5" fill="${fill}" fill-opacity="${opacity}"/>`;
    }).join('');

    // Corner registration marks
    const m = 16;
    const c = 14;
    const corners = [
      [m, m, 1, 1],
      [width - m, m, -1, 1],
      [m, height - m, 1, -1],
      [width - m, height - m, -1, -1],
    ].map(([x, y, dx, dy]) =>
      `<path d="M${x + dx * c} ${y}H${x}V${y + dy * c}" stroke="${theme.accent}" stroke-width="2"/>`
    ).join('');

    const rightHeader = [createdYear ? `SINCE ${createdYear}` : '', `@${login.toUpperCase()}`].filter(Boolean).join('  //  ');

    return plate({
      height,
      title: `${data?.name || login} — GitHub Dossier`,
      theme,
      body: `
        ${corners}
        ${plateText(pad, 46, 'SPEC // GITHUB DEVELOPER DOSSIER', 'm hot', 'font-size="15"')}
        ${plateText(width - pad, 46, fitMonoText(rightHeader, 15, inner * 0.5), 'm mut', 'font-size="15" text-anchor="end"')}
        <line x1="${pad}" y1="58" x2="${width - pad}" y2="58" stroke="${theme.subtleBorder || theme.border}"/>
        ${plateText(pad - 2, nameBaseline, nameShown, 'd ink', `font-size="${nameSize.toFixed(1)}"`)}
        ${bio ? plateText(pad, nameBaseline + 30, fitMonoText(bio, 16, inner), 'm mut', 'font-size="16"') : ''}
        <line x1="${pad}" y1="${gridTop - 10}" x2="${width - pad}" y2="${gridTop - 10}" stroke="${theme.subtleBorder || theme.border}"/>
        ${specCells}
        ${plateText(pad, barcodeY - 10, '52-WEEK ACTIVITY SIGNATURE', 'm mut', 'font-size="12"')}
        ${plateText(width - pad, barcodeY - 10, data?.isHireable ? 'STATUS: AVAILABLE FOR HIRE' : 'STATUS: ACTIVE', 'm hot', 'font-size="12" text-anchor="end"')}
        <g class="fade" style="animation-delay:420ms">${barcode}</g>
      `,
    });
  },
};

export default dossierCard;
