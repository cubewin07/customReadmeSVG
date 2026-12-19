import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { signatureCard } from '../src/cards/plates/signature.js';
import { signatureFacts } from '../src/cards/plates/signature/facts.js';
import { buildSwarmLayout, renderSwarm } from '../src/cards/plates/signature/swarm.js';
import { inkOn } from '../src/svg/plate.js';
import { themes } from '../src/svg/theme.js';

function assertValidXml(svg) {
  execFileSync('xmllint', ['--noout', '-'], { input: svg, stdio: ['pipe', 'pipe', 'pipe'] });
}

function makeCalendar(countsByDate = {}, totalDays = 371) {
  const start = Date.UTC(2025, 11, 14);
  const days = Array.from({ length: totalDays }, (_, i) => {
    const date = new Date(start + i * 86400000).toISOString().slice(0, 10);
    return { date, contributionCount: countsByDate[date] ?? 0, weekday: i % 7 };
  });
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push({ contributionDays: days.slice(i, i + 7) });
  }
  return weeks;
}

// Multi-month activity mirroring a quiet spring, busy June/Nov, and loud December climax.
const sampleCounts = {
  '2025-12-15': 17, '2025-12-16': 27, '2025-12-17': 37, '2025-12-18': 24,
  '2026-01-12': 16, '2026-01-24': 6,
  '2026-02-04': 14,
  '2026-06-16': 17, '2026-06-17': 17, '2026-06-22': 14, '2026-06-23': 20,
  '2026-06-26': 68, '2026-06-27': 31, '2026-06-28': 24, '2026-06-29': 10, '2026-06-30': 22,
  '2026-10-21': 21, '2026-10-23': 50, '2026-10-28': 17,
  '2026-11-04': 26, '2026-11-07': 75, '2026-11-15': 22, '2026-11-26': 41, '2026-11-27': 18,
  '2026-12-02': 91, '2026-12-03': 78, '2026-12-04': 73, '2026-12-05': 163,
  '2026-12-08': 31, '2026-12-12': 123, '2026-12-13': 37, '2026-12-15': 31,
};

const sampleData = {
  login: 'cubewin07',
  name: 'Tan Thang Le',
  totalContributions: 2398,
  totalCommits: 1876,
  pullRequests: 131,
  maxStreak: 25,
  totalStars: 7,
  followers: 42,
  weeks: makeCalendar(sampleCounts),
};

test('every scene places exactly one position per day, with no duplicate spots in the name scene', () => {
  const cases = [
    { label: 'BRIAN LE (371 days)', data: sampleData, options: { username: 'cubewin07', name: 'Brian Le' } },
    { label: 'single-letter name (371 days)', data: sampleData, options: { username: 'x', name: 'I' } },
    { label: '43-char name (371 days)', data: sampleData, options: { username: 'long', name: 'Alexander Bartholomew Montgomery-Fitzgerald' } },
    { label: 'all-zero calendar (371 days)', data: { ...sampleData, totalContributions: 0, weeks: makeCalendar({}) }, options: { username: 'quiet', name: 'Brian Le' } },
    { label: 'small 7-day calendar', data: { ...sampleData, weeks: makeCalendar({ '2025-12-15': 5 }, 7) }, options: { username: 'mini', name: "O'CONNOR-7." } },
  ];

  for (const { label, data, options } of cases) {
    const facts = signatureFacts(data, options);
    const layout = buildSwarmLayout(facts);
    const n = facts.days.length;

    for (const scene of ['name', 'calendar', 'months', 'peak']) {
      assert.equal(layout[scene].length, n, `${label}: ${scene} scene must have one position per day`);
      for (const pt of layout[scene]) {
        assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y), `${label}: ${scene} coordinates must be finite`);
        assert.ok(Number.isFinite(pt.scale) && pt.scale > 0, `${label}: ${scene} scale must be positive`);
      }
    }

    const nameSpots = new Set(layout.name.map((p) => `${p.x},${p.y}`));
    assert.equal(nameSpots.size, n, `${label}: no two dots may share the same spot in the name scene`);

    const svg = renderSwarm(facts, themes.cobalt, options);
    const dots = [...svg.matchAll(/<circle class="swarm-d swarm-w\d+" r="10" style="([^"]+)"\/>/g)];
    assert.equal(dots.length, n, `${label}: rendered SVG must contain one dot per day`);

    const svgNameSpots = new Set();
    for (const [, style] of dots) {
      for (const prop of ['--a', '--b', '--c', '--d']) {
        const match = new RegExp(`${prop}:(-?\\d+(?:\\.\\d+)?)px,(-?\\d+(?:\\.\\d+)?)px`).exec(style);
        assert.ok(match, `${label}: dot missing valid ${prop} coordinate pair`);
        assert.ok(Number.isFinite(Number(match[1])) && Number.isFinite(Number(match[2])));
      }
      svgNameSpots.add(/--a:([^;]+)/.exec(style)[1]);
    }
    assert.equal(svgNameSpots.size, n, `${label}: rendered SVG must have unique --a coordinates for every dot`);
  }
});

test('name scene enforces uniform 2-dot stems for BRIAN LE, >=2.5x word gap, and uniform 1-dot fallback for long names', () => {
  const facts = signatureFacts(sampleData, { username: 'cubewin07', name: 'Brian Le' });
  const layout = buildSwarmLayout(facts);
  const { step, stemWidth, letterGap, wordGap } = layout.nameMeta;

  assert.equal(stemWidth, 2, 'BRIAN LE must use 2-dot stems');
  assert.ok(wordGap >= 2.5 * letterGap, `word gap (${wordGap}) must be >= 2.5x letter gap (${letterGap})`);

  const letterPts = layout.name.filter((p) => !p.underline);
  const underPts = layout.name.filter((p) => p.underline);
  assert.ok(letterPts.length > 350, `expected most days in letters (got ${letterPts.length})`);

  // Leftover dots sit on one neat underline row beneath the letters with smaller radius.
  const maxLetterY = Math.max(...letterPts.map((p) => p.y));
  const underYs = new Set(underPts.map((p) => p.y));
  assert.ok(underYs.size <= 1, 'leftover dots must lie on one underline row');
  for (const pt of underPts) {
    assert.ok(pt.y > maxLetterY + step, 'underline row must sit beneath the name');
    assert.ok(pt.scale < layout.nameScale, 'underline dots must be smaller than letter dots');
  }

  // Segment letter dots into glyphs by horizontal gaps > 1.5 * step.
  const byX = [...letterPts].sort((a, b) => a.x - b.x);
  const glyphs = [];
  for (const pt of byX) {
    const cur = glyphs[glyphs.length - 1];
    if (!cur || pt.x - cur.maxX > step * 1.5) {
      glyphs.push({ pts: [pt], minX: pt.x, maxX: pt.x });
    } else {
      cur.pts.push(pt);
      if (pt.x > cur.maxX) cur.maxX = pt.x;
    }
  }
  assert.equal(glyphs.length, 7, 'BRIAN LE must segment into 7 distinct letters');

  // Verify word gap (between N and L) vs inter-letter gaps.
  const interLetterGaps = [0, 1, 2, 3, 5].map((i) => glyphs[i + 1].minX - glyphs[i].maxX);
  const maxLetterGapPx = Math.max(...interLetterGaps);
  const wordGapPx = glyphs[5].minX - glyphs[4].maxX;
  assert.ok(wordGapPx >= 2.5 * (maxLetterGapPx - step) + step, `pixel word gap (${wordGapPx}) too narrow vs letter gap (${maxLetterGapPx})`);

  // Verify every vertical stem in every letter of BRIAN LE is exactly 2 dots wide.
  const colRuns = (pts) => {
    const xs = [...new Set(pts.map((p) => Math.round((p.x - pts[0].x) / step)))].sort((a, b) => a - b);
    const runs = [];
    for (const x of xs) {
      if (!runs.length || x > runs[runs.length - 1].end + 1) runs.push({ start: x, end: x, len: 1 });
      else { runs[runs.length - 1].end = x; runs[runs.length - 1].len++; }
    }
    return runs.map((r) => r.len);
  };

  // Check pure-stem rows on each glyph (B, R, I, A, N, L, E): every stem run must be width 2.
  glyphs.forEach((glyph, gi) => {
    const rows = new Map();
    for (const pt of glyph.pts) {
      const r = Math.round((pt.y - Math.min(...glyph.pts.map((p) => p.y))) / step);
      if (!rows.has(r)) rows.set(r, []);
      rows.get(r).push(pt);
    }
    const rowIndices = [...rows.keys()].sort((a, b) => a - b);
    // For B(0), R(1), I(2), A(3), L(5), E(6), row 2 is always a pure upper-stem row;
    // for N(4), row 0 and the bottom row are pure vertical-stem rows.
    const stemRow = gi === 4 ? rowIndices[0] : rowIndices[2];
    const runs = colRuns(rows.get(stemRow));
    assert.ok(runs.every((len) => len === 2), `letter #${gi} stem runs on row ${stemRow} must all be 2 dots wide (got ${runs})`);
  });

  // Long name must fall back uniformly to 1-dot stems across all letters, never a mix.
  const longFacts = signatureFacts(sampleData, { username: 'long', name: 'Alexander Bartholomew Montgomery-Fitzgerald' });
  const longLayout = buildSwarmLayout(longFacts);
  assert.equal(longLayout.nameMeta.stemWidth, 1, 'long name must fall back uniformly to 1-dot stems');
  assert.ok(longLayout.nameMeta.wordGap >= 2.5 * longLayout.nameMeta.letterGap);
});

test('months scene ranks busiest three columns like monthly totals and packs beads with no overlaps', () => {
  const facts = signatureFacts(sampleData, { username: 'cubewin07', name: 'Brian Le' });
  const layout = buildSwarmLayout(facts);

  // Top 3 months by total contributions: Dec 2026 (627) > Jun 2026 (223) > Nov 2026 (182).
  const byTotal = [...layout.monthsMeta.monthMeta].sort((a, b) => b.total - a.total);
  const top3 = byTotal.slice(0, 3);
  assert.ok(top3[0].total > top3[1].total && top3[1].total > top3[2].total);
  assert.ok(
    top3[0].height > top3[1].height && top3[1].height > top3[2].height,
    `expected column heights to rank like totals: ${top3.map((m) => `${m.key}(t=${m.total},h=${m.height})`).join(' > ')}`,
  );

  // Every pair of active beads in the months scene must not overlap.
  const activeBeads = facts.days
    .filter((d) => d.count > 0)
    .map((d) => ({ day: d, ...layout.months[d.index] }));
  for (let i = 0; i < activeBeads.length; i++) {
    for (let j = i + 1; j < activeBeads.length; j++) {
      const a = activeBeads[i];
      const b = activeBeads[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const minDist = (a.scale + b.scale) * 10;
      assert.ok(
        dist >= minDist - 0.05,
        `beads ${a.day.date} and ${b.day.date} overlap: dist=${dist.toFixed(2)} < ${minDist.toFixed(2)}`,
      );
    }
  }

  // Bead area is proportional to contribution count (scale^2 / count is constant).
  const ratios = activeBeads.map((b) => (b.scale * b.scale) / b.day.count);
  const mean = ratios.reduce((s, v) => s + v, 0) / ratios.length;
  for (const r of ratios) {
    assert.ok(Math.abs(r - mean) / mean < 0.03, `bead area ratio ${r} drifted from ${mean}`);
  }
});

test('peak scene swells the peak day bead into a ~230px centre disc with contrasting ink and orbiting days', () => {
  const facts = signatureFacts(sampleData, { username: 'cubewin07', name: 'Brian Le' });
  const layout = buildSwarmLayout(facts);
  const peakPt = layout.peak[facts.peak.index];
  const diameter = peakPt.scale * 20;

  assert.equal(peakPt.x, layout.peakMeta.cx);
  assert.equal(peakPt.y, layout.peakMeta.cy);
  assert.ok(diameter >= 220 && diameter <= 240, `peak disc diameter (${diameter}) should be about 230`);

  for (const day of facts.days) {
    if (day.index === facts.peak.index) continue;
    const pt = layout.peak[day.index];
    const dist = Math.hypot(pt.x - peakPt.x, pt.y - peakPt.y);
    assert.ok(dist > diameter / 2 + 8, `orbiting day ${day.date} sits too close to centre disc (${dist})`);
  }

  for (const themeKey of ['cobalt', 'paper']) {
    const svg = renderSwarm(facts, themes[themeKey]);
    assert.ok(
      svg.includes(`fill="${inkOn(themes[themeKey].accent)}"`),
      `${themeKey} peak label must use contrasting inkOn(accent)`,
    );
  }
});

test('swarm renders valid XML, stays within size/element budgets, and is deterministic', () => {
  const opts = { username: 'cubewin07', name: 'Brian Le', layout: 'swarm' };
  const svgA = signatureCard.renderSvg(sampleData, themes.light, opts);
  const svgB = signatureCard.renderSvg(sampleData, themes.light, opts);

  assert.equal(svgA, svgB, 'output must be deterministic');
  assertValidXml(svgA);
  assert.ok(!/NaN|undefined|Infinity/.test(svgA), 'must not contain NaN, undefined, or Infinity');
  assert.ok(new TextEncoder().encode(svgA).length <= 200 * 1024, 'output must stay under 200 KB');

  const dotMatches = [...svgA.matchAll(/<circle class="swarm-d[^"]*"[^>]*\/>/g)];
  assert.equal(dotMatches.length, 371);
  const avgDotBytes = dotMatches.reduce((sum, m) => sum + m[0].length, 0) / dotMatches.length;
  assert.ok(avgDotBytes < 200, `each dot should cost under 200 bytes (got ${avgDotBytes.toFixed(1)})`);

  // Captions are 40px display and no text anywhere is smaller than 15px.
  assert.ok(svgA.includes('class="d ink" font-size="40">371 DAYS</text>'));
  const sizes = [...svgA.matchAll(/font-size="([\d.]+)"/g)].map((m) => Number(m[1]));
  assert.ok(sizes.length > 0 && Math.min(...sizes) >= 15, `smallest font size was ${Math.min(...sizes)}`);

  // No scripts, SMIL, offset-path, external requests, or filters on moving elements.
  const stripped = svgA.replace(/base64,[^)]+/g, '');
  assert.ok(!/<script/i.test(stripped), 'no scripts');
  assert.ok(!/<animate/i.test(stripped), 'no SMIL animations');
  assert.ok(!/offset-path/i.test(stripped), 'no offset-path');
  assert.ok(!/filter=/i.test(stripped), 'no filters');
  assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(stripped), 'no external requests');
});

test('swarm tells the honest data story, uses own namespace, and preserves a still poster state', () => {
  const svg = signatureCard.renderSvg(sampleData, themes.light, {
    username: 'cubewin07',
    name: 'Brian Le',
    layout: 'swarm',
  });

  assert.ok(svg.includes('371 DAYS'));
  assert.ok(svg.includes('32 OF THEM SPENT CODING'));
  assert.ok(svg.includes('DECEMBER GOT LOUD'));
  assert.ok(svg.includes('163 IN ONE DAY'));
  assert.ok(svg.includes('ON 5 DEC'));
  assert.ok(svg.includes('2,398'));
  assert.ok(svg.includes('1,876'));
  assert.ok(svg.includes('25'));
  assert.ok(svg.includes('131'));

  const visibleText = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).join(' ');
  assert.ok(!/\b(live|today|now|stars|followers)\b/i.test(visibleText), `forbidden text found: ${visibleText}`);

  assert.ok(/\.swarm-d\{[^}]*transform:translate\(var\(--a\)\)/.test(svg));
  assert.ok(svg.includes('.swarm-s1{opacity:1;'));
  assert.ok(svg.includes('.swarm-s2{opacity:0;'));
  assert.ok(svg.includes('.swarm-s3{opacity:0;'));
  assert.ok(svg.includes('.swarm-s4{opacity:0;'));
  assert.ok(svg.includes('@media (prefers-reduced-motion:reduce){*{animation:none!important}}'));

  const kfNames = [...svg.matchAll(/@keyframes\s+([a-zA-Z0-9_-]+)/g)].map((m) => m[1]);
  const ownKfs = kfNames.filter((n) => !['plateFade', 'plateDraw', 'platePulse'].includes(n));
  assert.ok(ownKfs.length > 0);
  assert.ok(ownKfs.every((n) => n.startsWith('swarm-')), `unprefixed keyframes: ${ownKfs.join(', ')}`);
});

test('swarm handles themes, transparent background, and hostile inputs cleanly', () => {
  for (const name of ['cobalt', 'paper', 'dark', 'light']) {
    const svg = signatureCard.renderSvg(sampleData, themes[name], {
      username: 'cubewin07',
      name: 'Brian Le',
      layout: 'swarm',
      theme: name,
    });
    assertValidXml(svg);
    assert.ok(svg.includes(themes[name].bg), `theme ${name} background must be used`);
  }

  const transparent = signatureCard.renderSvg(sampleData, themes.cobalt, {
    username: 'cubewin07',
    name: 'Brian Le',
    layout: 'swarm',
    bg: 'transparent',
  });
  assertValidXml(transparent);
  assert.ok(!/NaN|undefined|Infinity/.test(transparent));

  const emptySvg = signatureCard.renderSvg(
    { login: 'ghost', name: '', totalContributions: 0, weeks: [] },
    themes.cobalt,
    { username: 'ghost', layout: 'swarm' },
  );
  assertValidXml(emptySvg);
  assert.ok(emptySvg.includes('GHOST'));
  assert.ok(!/NaN|undefined|Infinity/.test(emptySvg));

  const hostileSvg = signatureCard.renderSvg(
    { ...sampleData, login: 'a<b&c"d', name: '<<<&&&>>>' },
    themes.paper,
    { username: 'a<b&c"d', name: '<<<&&&>>>', role: 'Dev <1> & "2"', layout: 'swarm', theme: 'paper' },
  );
  assertValidXml(hostileSvg);
  assert.ok(hostileSvg.includes('&lt;') && hostileSvg.includes('&amp;') && hostileSvg.includes('&quot;'));
  assert.ok(!/NaN|undefined|Infinity/.test(hostileSvg));
});
