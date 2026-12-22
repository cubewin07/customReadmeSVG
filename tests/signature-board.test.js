import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { signatureCard } from '../src/cards/plates/signature.js';
import { signatureFacts } from '../src/cards/plates/signature/facts.js';
import { boardMessages, buildDepartures, renderBoard } from '../src/cards/plates/signature/board.js';
import { themes, resolveTheme } from '../src/svg/theme.js';

function assertValidXml(svg) {
  execFileSync('xmllint', ['--noout', '-'], { input: svg, stdio: ['pipe', 'pipe', 'pipe'] });
}

function makeWeeks(monthCounts) {
  const days = [];
  for (const [year, month, counts] of monthCounts) {
    counts.forEach((count, idx) => {
      const dd = String(idx + 1).padStart(2, '0');
      const mm = String(month).padStart(2, '0');
      days.push({ date: `${year}-${mm}-${dd}`, contributionCount: count, weekday: idx % 7 });
    });
  }
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push({ contributionDays: days.slice(i, i + 7) });
  }
  return weeks;
}

const sampleData = {
  login: 'cubewin07',
  name: 'Brian Le',
  totalContributions: 2398,
  totalCommits: 1876,
  pullRequests: 131,
  maxStreak: 25,
  currentStreak: 25,
  weeks: makeWeeks([
    [2026, 7, [10, 20, 0, 15, 0, 0, 5]], // older than last 5
    [2026, 8, [0, 0, 0, 0, 0, 0, 0]], // total 0 (CANCELLED)
    [2026, 9, [40, 40, 40, 40, 40, 40, 40]], // total 280 (above avg -> ON TIME)
    [2026, 10, [100, 163, 80, 90, 70, 60, 50]], // total 613 (peak -> FULL FLIGHT)
    [2026, 11, [20, 30, 10, 0, 5, 0, 0]], // total 65 (below avg -> DELAYED)
    [2026, 12, [30, 25, 20, 15, 10, 0, 0]], // total 100 (current -> BOARDING)
  ]),
};

test('board renders valid XML, stays under 160KB, is deterministic, and avoids forbidden words and filler', () => {
  const svg1 = signatureCard.renderSvg(sampleData, themes.cobalt, { username: 'cubewin07', layout: 'board' });
  const svg2 = signatureCard.renderSvg(sampleData, themes.cobalt, { username: 'cubewin07', layout: 'board' });
  assertValidXml(svg1);
  assert.equal(svg1, svg2, 'output must be deterministic');
  assert.ok(svg1.length <= 160 * 1024, `SVG size ${svg1.length} must be <= 160KB`);

  const withoutFonts = svg1.replace(/base64,[^)]+/g, '');
  assert.ok(!/NaN|undefined|Infinity/.test(withoutFonts), 'no invalid numeric values');
  assert.ok(!/<script|animateTransform|<animate\b|offset-path|filter=/i.test(withoutFonts), 'CSS transform/opacity only, no scripts/SMIL/filters');

  const visibleText = [...withoutFonts.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).join(' ');
  assert.ok(!/\b(live|today|now)\b/i.test(visibleText), `must not print live/today/now: ${visibleText}`);
  assert.ok(!/GATE 01|WEEKLY SCHEDULE|\/\//.test(visibleText), `must not include filler or // separators: ${visibleText}`);
});

test('board uses poster-scale name cells (~200px tall) and legible GitHub-scale typography', () => {
  const svg = signatureCard.renderSvg(sampleData, themes.cobalt, { username: 'cubewin07', layout: 'board' });
  const cellHeightMatch = /id="board-top-clip"><rect[^>]*height="([0-9.]+)"/.exec(svg);
  assert.ok(cellHeightMatch, 'must define board-top-clip');
  const fullCellH = (Number(cellHeightMatch[1]) + 1) * 2;
  assert.ok(fullCellH >= 190 && fullCellH <= 210, `short-name cell height (${fullCellH}) must be ~200px`);

  const stripFontMatch = /id="board-s-0"[^>]*font-size="([0-9.]+)"/.exec(svg);
  assert.ok(stripFontMatch, 'must define display strip font size');
  const capRatio = (Number(stripFontMatch[1]) * 0.8) / fullCellH;
  assert.ok(capRatio >= 0.7 && capRatio <= 0.82, `cap height ratio (${capRatio.toFixed(2)}) must be ~0.75`);

  const withoutFonts = svg.replace(/base64,[^)]+/g, '');
  const monoSizes = [...withoutFonts.matchAll(/class="m[^"]*"[^>]*font-size="([0-9.]+)"/g)].map((m) => Number(m[1]));
  assert.ok(monoSizes.length > 0 && Math.min(...monoSizes) >= 14, `smallest mono font (${Math.min(...monoSizes)}) must be >= 14`);
});

test('board flap mechanics: two half-cells with hinge, top half folding down, staggered left to right, always returns to name', () => {
  const svg = signatureCard.renderSvg(sampleData, themes.cobalt, { username: 'cubewin07', layout: 'board' });
  assert.ok(svg.includes('id="board-top-clip"'), 'must define top half clip');
  assert.ok(svg.includes('id="board-bot-clip"'), 'must define bottom half clip');
  assert.ok(svg.includes('transform:scaleY(0)'), 'top flap must fold down with scaleY(0)');
  assert.ok(svg.includes('transform:scaleY(1)'), 'flaps must fold from/to scaleY(1)');

  const { cellCount } = boardMessages(signatureFacts(sampleData, { username: 'cubewin07' }));
  const mainTransitionStarts = [];
  let earlyFlips = 0;

  for (let i = 0; i < cellCount; i++) {
    const stMatch = new RegExp(`@keyframes board-st-${i}\\{([^@]+)`).exec(svg);
    const sbMatch = new RegExp(`@keyframes board-sb-${i}\\{([^@]+)`).exec(svg);
    if (stMatch && sbMatch) {
      assert.ok(stMatch[1].startsWith('0%{transform:translateY(0)}'), `cell ${i} static top must start on name`);
      assert.ok(stMatch[1].includes('100%{transform:translateY(0)}'), `cell ${i} static top must return to name`);
      assert.ok(sbMatch[1].startsWith('0%{transform:translateY(0)}'), `cell ${i} static bottom must start on name`);
      assert.ok(sbMatch[1].includes('100%{transform:translateY(0)}'), `cell ${i} static bottom must return to name`);
    }

    const ftMatch = new RegExp(`@keyframes board-ft-${i}\\{([^@]+)`).exec(svg);
    if (ftMatch) {
      const activePcts = [...ftMatch[1].matchAll(/([0-9.]+)%\{opacity:1;transform:scaleY\(1\)\}/g)].map((m) => Number(m[1]));
      if (activePcts.some((p) => p >= 1.5 && p <= 5.5)) earlyFlips++;
      const mainStart = activePcts.find((p) => p >= 13 && p <= 22);
      if (mainStart !== undefined) mainTransitionStarts.push({ index: i, pct: mainStart });
    }
  }

  assert.ok(earlyFlips >= 2 && earlyFlips <= 3, `expected 2-3 early-clatter cells (~0.4s), got ${earlyFlips}`);
  assert.ok(mainTransitionStarts.length >= 4, 'multiple cells must animate main transitions');
  for (let k = 1; k < mainTransitionStarts.length; k++) {
    assert.ok(
      mainTransitionStarts[k].pct > mainTransitionStarts[k - 1].pct,
      `cell ${mainTransitionStarts[k].index} (${mainTransitionStarts[k].pct}%) must start after cell ${mainTransitionStarts[k - 1].index} (${mainTransitionStarts[k - 1].pct}%)`,
    );
  }
});

test('departures table enforces all status rules from the data (5 newest months, peak wins over boarding)', () => {
  const facts = signatureFacts(sampleData, { username: 'cubewin07' });
  const rows = buildDepartures(facts);

  assert.equal(rows.length, 5);
  assert.deepEqual(
    rows.map((r) => [r.time, r.flight, r.status]),
    [
      ['2026 DEC', 'BL 012', 'BOARDING'],
      ['2026 NOV', 'BL 011', 'DELAYED'],
      ['2026 OCT', 'BL 010', 'FULL FLIGHT'],
      ['2026 SEP', 'BL 009', 'ON TIME'],
      ['2026 AUG', 'BL 008', 'CANCELLED'],
    ],
  );

  // Peak wins when the current (newest) month is also the peak month.
  const peakIsCurrent = {
    ...sampleData,
    weeks: makeWeeks([
      [2026, 11, [10, 10, 10, 0, 0, 0, 0]],
      [2026, 12, [90, 163, 70, 50, 40, 20, 10]],
    ]),
  };
  const rows2 = buildDepartures(signatureFacts(peakIsCurrent, { username: 'cubewin07' }));
  assert.equal(rows2[0].time, '2026 DEC');
  assert.equal(rows2[0].status, 'FULL FLIGHT');
  assert.equal(rows2[0].isPeak, true);
});

test('every destination phrase is strictly honest against the month data (never claims a streak/run for active days)', () => {
  // 31 days in Aug with 21 non-consecutive active days (no 21-day streak!), 30 days in Sep with 12 active days,
  // 31 days in Oct with a 75-contrib spike day, 30 days in Nov with 0 contribs, 31 days in Dec as peak.
  const augCounts = Array.from({ length: 31 }, (_, i) => (i % 3 === 0 ? 0 : 2)); // 20 active days out of 31
  const sepCounts = Array.from({ length: 30 }, (_, i) => (i < 12 ? 3 : 0)); // 12 active days out of 30
  const octCounts = Array.from({ length: 31 }, (_, i) => (i === 6 ? 75 : 1)); // spike 75 on 7 Oct
  const novCounts = Array.from({ length: 30 }, () => 0); // zero
  const decCounts = Array.from({ length: 31 }, (_, i) => (i === 4 ? 163 : 5)); // peak 163 on 5 Dec

  const honestData = {
    login: 'cubewin07',
    name: 'Brian Le',
    weeks: makeWeeks([
      [2026, 8, augCounts],
      [2026, 9, sepCounts],
      [2026, 10, octCounts],
      [2026, 11, novCounts],
      [2026, 12, decCounts],
    ]),
  };
  const rows = buildDepartures(signatureFacts(honestData, { username: 'cubewin07' }));
  const byTime = Object.fromEntries(rows.map((r) => [r.time, r.destination]));

  assert.equal(byTime['2026 DEC'], 'PEAK 163 ON 5 DEC');
  assert.equal(byTime['2026 NOV'], 'NO ACTIVITY');
  assert.equal(byTime['2026 OCT'], 'SPIKE 75 ON 7 OCT');
  assert.equal(byTime['2026 SEP'], '12 OF 30 DAYS ACTIVE');
  assert.equal(byTime['2026 AUG'], 'STEADY, 20 OF 31 DAYS');
  for (const row of rows) {
    assert.ok(!/\bRUN\b|\bSTREAK\b/i.test(row.destination), `destination must not claim a streak/run: ${row.destination}`);
  }
});

test('board handles hostile inputs (empty, all zeros, 43-char name, XML special chars) and all themes including transparent', () => {
  const hostile = [
    { login: 'ghost', name: '', totalContributions: 0, maxStreak: 0, weeks: [] },
    {
      login: 'zero',
      name: 'Zero Hero',
      totalContributions: 0,
      maxStreak: 0,
      weeks: makeWeeks([[2026, 12, [0, 0, 0, 0, 0, 0, 0]]]),
    },
    {
      login: 'long',
      name: 'Alexander Bartholomew Montgomery-Fitzgerald',
      totalContributions: 9999,
      maxStreak: 100,
      weeks: sampleData.weeks,
    },
    {
      login: 'x&<y>',
      name: 'Ada <O&"Lovelace">',
      totalContributions: 42,
      maxStreak: 3,
      weeks: sampleData.weeks,
    },
  ];

  for (const data of hostile) {
    const svg = signatureCard.renderSvg(data, themes.cobalt, { username: data.login, layout: 'board' });
    assertValidXml(svg);
    assert.ok(svg.length <= 160 * 1024, `hostile SVG (${data.login}) size ${svg.length} must be <= 160KB`);
    const clean = svg.replace(/base64,[^)]+/g, '');
    assert.ok(!/NaN|undefined|Infinity/.test(clean));
  }

  // Cells that never change across all 4 messages (e.g. blank outer cells) must stay still.
  const shortNameData = {
    ...sampleData,
    name: 'A A',
    totalContributions: 1,
    maxStreak: 1,
    weeks: makeWeeks([[2026, 12, [1]]]),
  };
  const shortNameSvg = signatureCard.renderSvg(shortNameData, themes.cobalt, { username: 'a', layout: 'board' });
  assertValidXml(shortNameSvg);
  assert.ok(!shortNameSvg.includes('@keyframes board-ft-0'), 'unchanged leading cell must stay still');

  for (const themeName of ['cobalt', 'paper', 'dark', 'light']) {
    const svg = signatureCard.renderSvg(sampleData, themes[themeName], { username: 'cubewin07', layout: 'board', theme: themeName });
    assertValidXml(svg);
  }

  const transparentTheme = resolveTheme('cobalt', { bg: 'transparent' });
  const transparentSvg = renderBoard(signatureFacts(sampleData, { username: 'cubewin07' }), transparentTheme);
  assertValidXml(transparentSvg);
});
