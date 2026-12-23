import { escapeXml } from '../../../svg/escape.js';
import { measureText, fitText, wrapText } from '../../../svg/text.js';
import { formatCount, shareStrip } from '../../../svg/kit.js';
import { DISPLAY_CAP, displaySize, displayWidth, fitDisplay } from '../../../svg/plate.js';
import { rollCounter, anim, rotate, sla, ACT, T } from '../utils/timeline.js';
import { rankMessages, statusMessages, fmtInt } from '../utils/insights.js';
import { BRAND_COLORS } from './sharedDefs.js';

/** The three numbers worth leading with: what was shipped this year, then the account totals. */
function headlineStats(data, annualCommits) {
  const totals = Array.isArray(data.stats) && data.stats.length === 3
    ? data.stats
    : [
        { label: 'REPOSITORIES', value: data.stats?.repos ?? 0 },
        { label: 'TOTAL STARS', value: data.stats?.stars ?? 0 },
        { label: 'FOLLOWERS', value: data.stats?.followers ?? 0 },
      ];
  const earned = [
    { label: 'COMMITS THIS YEAR', value: annualCommits },
    { label: 'ACTIVE DAYS', value: data.activeDays },
    { label: 'DAY BEST STREAK', value: data.longestStreak },
    ...totals,
  ].filter((stat) => Number(stat.value) > 0);
  return earned.length >= 3 ? earned.slice(0, 3) : totals;
}

/**
 * Renders the left-hand identity and information panel (0 <= x <= 562), set like a poster:
 *  - The name is as large as the panel allows, and "types" in with a block cursor every loop.
 *  - One line rotates through REAL facts (tenure, latest ship, peak day, weekday rhythm...).
 *  - Language shares are a strip of cells, keyed with each language's real byte-share.
 *  - Stats count up in stepped frames (final value is the static resting state).
 *  - Telemetry line tracks all six segments of the loop (boot, ship, run, build, orbit, continue).
 */
export function renderInfoPanel(data, theme) {
  const accent = theme.accent || '#58a6ff';
  const subtext = theme.secondaryText || '#8b949e';
  const rule = theme.subtleBorder || theme.border || '#232a35';
  const text = theme.text || '#c9d1d9';
  const left = 32;
  const right = 540;

  const rawName = String(data.name || 'Le Tan Thang').toUpperCase();
  const nameSize = Math.max(44, displaySize(rawName, 470, 134));
  const nameFit = fitDisplay(rawName, nameSize, 470);
  const name = escapeXml(nameFit);
  const nameW = Math.ceil(displayWidth(nameFit, nameSize)) + 6;
  const nameY = 168;
  const cap = nameSize * DISPLAY_CAP;
  const caretX = left + nameW + 6;

  const handle = escapeXml(fitText(data.handle || '@cubewin07', 15, 220));
  const handleW = Math.round(measureText(data.handle || '@cubewin07', 15) * 1.08);
  const role = escapeXml(fitText(data.role || 'Full-Stack Engineer & Creative Coder', 15, Math.max(120, right - left - handleW - 24)));

  const joinedYear = data.joinedYear || (data.createdAt ? new Date(data.createdAt).getFullYear() : 2024);
  const customStatus = data.customStatus
    ? data.customStatus.replace(/^:[a-z0-9_+-]+:\s*/, '')
    : null;

  // Focus lines (split or fallback, safely fitted to avoid scene overlap)
  let focus1 = 'Crafting interactive web apps & reactive UI systems';
  let focus2 = 'with dynamic, game-inspired SVG animation engines.';
  if (Array.isArray(data.focus) && data.focus.length > 0) {
    if (data.focus.length === 1 || !data.focus[1]) {
      const wrapped = wrapText(data.focus[0], 15, 490, 2);
      focus1 = wrapped[0] || focus1;
      focus2 = wrapped[1] || '';
    } else {
      focus1 = data.focus[0] || focus1;
      focus2 = data.focus[1] || '';
    }
  } else if (typeof data.focus === 'string') {
    const wrapped = wrapText(data.focus, 15, 490, 2);
    focus1 = wrapped[0] || focus1;
    focus2 = wrapped[1] || '';
  }
  focus1 = fitText(focus1, 15, 490);
  if (focus2) focus2 = fitText(focus2, 15, 490);

  // Developer activity (honest metrics only)
  const isFallback = data.source === 'fallback';
  const annualCommitsVal = data.annualCommits || (data.counts ? data.counts.reduce((a, b) => a + (b || 0), 0) : 0);
  const commitSha = data.commitSha || '–';
  const langCount = Array.isArray(data.langShares) && data.langShares.length > 0
    ? data.langShares.length
    : (Array.isArray(data.tech) ? data.tech.length : 0);

  // ---------- Rotating fact line ----------
  const dotColor = isFallback ? (theme.negative || '#f85149') : accent;
  const facts = [
    ...statusMessages({ ...data, source: data.source }, customStatus, joinedYear),
    ...rankMessages({ ...data, annualCommits: annualCommitsVal }).map((plain) => ({ plain })),
  ];
  const factsSvg = facts.map((m, i) => {
    const labelSpan = `<tspan fill="${subtext}">${escapeXml(m.label || '')}</tspan>`;
    const valueSpan = `<tspan fill="${text}" font-weight="700">${escapeXml(m.value || '')}</tspan>`;
    // value-first messages (label starts with a space, e.g. "702 DAYS ON GITHUB") put the value before the label
    const inner = m.plain !== undefined
      ? escapeXml(fitText(m.plain, 12, 230))
      : (m.label && m.label.startsWith(' ') ? valueSpan + labelSpan : labelSpan + valueSpan);
    return `<text class="m" x="${left + 17}" y="196" font-size="12" letter-spacing="0.5" fill="${text}" opacity="${i === 0 ? 1 : 0}">${facts.length > 1 ? anim('opacity', rotate(facts.length, i)) : ''}${inner}</text>`;
  }).join('');

  // ---------- Languages: real byte-shares as cells, other tech keyed beside them ----------
  const techList = Array.isArray(data.tech) && (data.tech.length > 0 || !isFallback)
    ? data.tech
    : (isFallback ? ['Offline'] : ['React', 'JavaScript', 'TypeScript', 'Node.js', 'Python', 'Next.js']);
  const shares = Array.isArray(data.langShares) ? data.langShares : [];
  const shareByName = new Map(shares.map((s) => [s.name, s]));

  const strip = shares.length
    ? shareStrip({
        x: left,
        y: 264,
        width: right - left,
        size: 8,
        height: 14,
        items: shares.map((s) => ({ color: s.color, percentage: s.pct })),
        theme,
        className: 'language-strip',
      })
    : '';

  const keyY = shares.length ? 296 : 282;
  let techKey = '';
  let cx = left;
  // The key names what the strip shows, in the same order. Without a strip it lists the tech instead.
  const keyList = shares.length ? shares.map((s) => s.name) : techList;
  for (const tname of keyList) {
    const share = shareByName.get(tname);
    const label = share ? `${tname} ${share.pct}%` : tname;
    const w = Math.round(measureText(label, 12.5) * 1.08) + 13;
    if (cx + w > right) break;
    const color = share?.color || BRAND_COLORS[tname.toLowerCase()] || accent;
    techKey += `
      <rect x="${cx}" y="${keyY - 9}" width="9" height="9" rx="2" fill="${color}"/>
      <text class="t" x="${cx + 13}" y="${keyY}" font-size="12.5" fill="${text}">${escapeXml(tname)}${share ? `<tspan fill="${subtext}"> ${share.pct}%</tspan>` : ''}</text>`;
    cx += w + 12;
  }

  // ---------- Stats ----------
  const statsMarkup = headlineStats(data, annualCommitsVal).map(({ label, value }, k) => {
    const x = left + k * 172;
    return `
      <g transform="translate(${x},309) scale(1.9)">${rollCounter(-2, 0, value >= 100000 ? formatCount(value) : fmtInt(value), k ? text : accent, { cls: 'd', pitch: 10.2, id: `stat${k}` })}</g>
      <text class="m" x="${x}" y="360" font-size="11.5" fill="${subtext}">${escapeXml(String(label).toLowerCase())}</text>`;
  }).join('');

  // ---------- Six-segment telemetry line ----------
  const seg = (a, b, first = false, last = false) => {
    const pairs = [[0, first ? 1 : 0]];
    if (!first) pairs.push([a - 0.01, 0], [a + 0.15, 1]);
    pairs.push([b - 0.2, 1], [b, last ? 1 : 0]);
    return anim('opacity', pairs);
  };
  const telemetry = [
    { a: 0, b: ACT.ship, col: '#f59e0b', first: true, body: `<tspan fill="#f59e0b" font-weight="700">STATUS // BOOTING</tspan> • PLAYER 1` },
    { a: ACT.ship, b: ACT.run, col: accent, body: `<tspan fill="${accent}" font-weight="700">STATUS // SHIPPING</tspan> • main@${escapeXml(commitSha)}` },
    { a: ACT.run, b: ACT.build, col: '#3fb950', body: `<tspan fill="#3fb950" font-weight="700">STATUS // RUNNING</tspan> • ${fmtInt(data.streak || 0)}D STREAK` },
    { a: ACT.build, b: ACT.orbit, col: '#a78bfa', body: `<tspan fill="#a78bfa" font-weight="700">STATUS // BUILDING</tspan> • ${annualCommitsVal} COMMITS` },
    { a: ACT.orbit, b: ACT.outro, col: '#38bdf8', body: `<tspan fill="#38bdf8" font-weight="700">STATUS // ORBITING</tspan> • ${langCount} LANGUAGES` },
    { a: ACT.outro, b: T, col: '#ff7b72', last: true, body: `<tspan fill="#ff7b72" font-weight="700">STATUS // CONTINUE?</tspan> • PRESS START` },
  ].map((s) => `
      <g opacity="${s.first ? 1 : 0}">
        ${seg(s.a, s.b, s.first, s.last)}
        <text class="m" x="${right - left}" y="0" text-anchor="end" font-size="11" fill="${subtext}">${s.body}</text>
      </g>`).join('');

  return `<!-- ============================= LEFT PANEL ============================= -->
  <clipPath id="nameClip"><rect x="${left - 4}" y="${(nameY - cap - 6).toFixed(1)}" width="0" height="${(cap + 30).toFixed(1)}">${anim('width', [[0, 0], [0.35, 0], [1.55, nameW + 4], [T, nameW + 4]])}</rect></clipPath>

  <!-- Handle & Role -->
  <text class="t" x="${left}" y="44" font-size="15" fill="${subtext}">
    <tspan fill="${text}" font-weight="600">${handle}</tspan>
    <tspan fill="${subtext}"> · ${role}</tspan>
  </text>

  <!-- Name types in with a block cursor -->
  <text class="d" x="${left - 2}" y="${nameY}" font-size="${nameSize}" fill="${text}" clip-path="url(#nameClip)">${name}</text>
  <rect x="${caretX}" y="${(nameY - cap).toFixed(1)}" width="12" height="${cap.toFixed(1)}" fill="${accent}">
    ${anim('x', [[0, left], [0.35, left], [1.55, caretX], [T, caretX]])}
    ${sla('opacity', ['1', '1', '0', '0'], 1.0)}
  </rect>

  <!-- Rotating real facts, beside the segment now playing -->
  <rect x="${left}" y="187" width="9" height="9" rx="2" fill="${dotColor}">${sla('opacity', ['1', '0.45', '1'], 2)}</rect>
  ${factsSvg}
  <g class="left-act-telemetry" transform="translate(${left}, 196)">${telemetry}</g>
  <line x1="${left}" y1="208.5" x2="${right}" y2="208.5" stroke="${rule}"/>

  <!-- Focus -->
  <text class="t" x="${left}" y="${focus2 ? 230 : 240}" font-size="15" fill="${text}">${escapeXml(focus1)}</text>
  ${focus2 ? `<text class="t" x="${left}" y="250" font-size="15" fill="${text}">${escapeXml(focus2)}</text>` : ''}

  <!-- Languages -->
  ${strip}
  ${techKey}

  <!-- Stats -->
  ${statsMarkup}`;
}
