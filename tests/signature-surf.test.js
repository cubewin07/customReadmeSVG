import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { signatureCard } from '../src/cards/plates/signature.js';
import { themes } from '../src/svg/theme.js';

function assertValidXml(svg) {
  execFileSync('xmllint', ['--noout', '-'], { input: svg, stdio: ['pipe', 'pipe', 'pipe'] });
}

function stripFonts(svg) {
  return svg.replace(/base64,[^)]+/g, 'base64,FONT');
}

function makeCalendar(busy = {}) {
  const start = Date.UTC(2025, 11, 14);
  const days = Array.from({ length: 371 }, (_, i) => {
    const date = new Date(start + i * 86400000).toISOString().slice(0, 10);
    return { date, contributionCount: busy[date] ?? 0, weekday: i % 7 };
  });
  return Array.from({ length: 53 }, (_, w) => ({
    contributionDays: days.slice(w * 7, w * 7 + 7),
  }));
}

const sampleData = {
  login: 'cubewin07',
  name: 'Tan Thang Le',
  totalContributions: 2398,
  totalCommits: 1876,
  pullRequests: 131,
  maxStreak: 25,
  totalStars: 7,
  followers: 0,
  weeks: makeCalendar({
    '2025-12-17': 37,
    '2026-06-26': 68,
    '2026-12-02': 91,
    '2026-12-05': 163,
    '2026-12-12': 123,
  }),
};

/** The name is set letter by letter so each one can jump. */
const nameLetters = (svg) => [...svg.matchAll(/class="d ink surf-l"[^>]*>([^<]*)</g)].map((m) => m[1]).join('');

test('surf layout renders valid XML, stays under size limit, and uses CSS animation only', () => {
  const svg = signatureCard.renderSvg(sampleData, themes.cobalt, {
    username: 'cubewin07',
    name: 'Brian Le',
    layout: 'surf',
  });
  assertValidXml(svg);
  assert.ok(svg.length <= 160 * 1024, `SVG size ${svg.length} exceeds 160 KB`);

  const clean = stripFonts(svg);
  assert.ok(!/<script\b/i.test(clean), 'no scripts');
  assert.ok(!/<animate/i.test(clean), 'no SMIL animations');
  assert.ok(!/offset-path/i.test(clean), 'no offset-path');
  assert.ok(!/\bfilter\s*[:=]/i.test(clean), 'no SVG/CSS filters');
  assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(clean), 'no external requests');
  assert.ok(!/\b(NaN|Infinity|undefined)\b/.test(clean), 'no invalid numbers');
});

test('surf layout is deterministic and namespaces all custom keyframes', () => {
  const opts = { username: 'cubewin07', name: 'Brian Le', layout: 'surf' };
  const a = signatureCard.renderSvg(sampleData, themes.cobalt, opts);
  const b = signatureCard.renderSvg(sampleData, themes.cobalt, opts);
  assert.equal(a, b, 'identical input must produce identical bytes');

  const kfNames = [...a.matchAll(/@keyframes\s+([a-zA-Z0-9_-]+)/g)].map((m) => m[1]);
  assert.ok(kfNames.length >= 10, 'must define surf motion keyframes');
  for (const name of kfNames) {
    assert.ok(
      name.startsWith('surf-') || name.startsWith('plate'),
      `keyframe "${name}" must use surf- namespace`,
    );
  }
});

test('surf layout prints honest metrics, peak flag, and still poster state without forbidden words', () => {
  const svg = signatureCard.renderSvg(sampleData, themes.cobalt, {
    username: 'cubewin07',
    name: 'Brian Le',
    layout: 'surf',
  });
  const textContent = [...svg.matchAll(/<text[^>]*>([^<]+)<\/text>/g)].map((m) => m[1]).join(' ');

  assert.equal(nameLetters(svg), 'BRIANLE');
  assert.ok(textContent.includes('@cubewin07'));
  assert.ok(textContent.includes('2,398'));
  assert.ok(textContent.includes('1,876'));
  assert.ok(textContent.includes('25'));
  assert.ok(textContent.includes('131'));
  assert.ok(textContent.includes('163 ON 5 DEC'), 'must pop real peak flag');
  assert.ok(!/\b(stars|followers|live|today|now)\b/i.test(textContent), 'must omit vanity stats and freshness claims');

  // Un-animated still-poster CSS defaults: wake drawn, flag visible, surfer inverted in flip.
  assert.ok(/\.surf-wake\{[^}]*stroke-dashoffset:0/.test(svg), 'still poster draws full wake');
  assert.ok(/\.surf-flag\{[^}]*opacity:1/.test(svg), 'still poster shows peak flag');
  assert.ok(/\.surf-rot\{[^}]*rotate\(-1\d\d/.test(svg), 'still poster freezes surfer inverted at backflip apex');

  // Visual hierarchy requirements: >=15px month labels, >=18px flag text, accent body + cream board + 1.35x scale,
  // sliding contours, and short exit-to-return gap (<= 1.5s on a 15s loop).
  const flagFontSize = Number(/font-size="(\d+)"[^>]*>163 ON 5 DEC/.exec(svg)?.[1]);
  assert.ok(flagFontSize >= 18, `flag text size (${flagFontSize}) must be at least 18`);
  const monthSizes = [...svg.matchAll(/font-size="(\d+)"[^>]*>(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)</g)].map((m) => Number(m[1]));
  assert.ok(monthSizes.length >= 6 && monthSizes.every((sz) => sz >= 15), 'month labels must be at least 15px');
  assert.ok(svg.includes(`href="#surf-rider-body" fill="${themes.cobalt.accent}"`), 'surfer body must use accent color');
  assert.ok(svg.includes(`href="#surf-rider-board" fill="${themes.cobalt.text}"`), 'surfboard must use cream color');
  assert.ok(svg.includes('scale(1.35)'), 'surfer must be scaled up ~35%');
  assert.ok(svg.includes('@keyframes surf-ct1') && svg.includes('@keyframes surf-ct2'), 'sliding water contours must animate');
  assert.ok(svg.includes('animation:surf-pos 14s'), 'shortened 14s loop keeps exit-to-return gap <= 1.5s');
  assert.ok(/stroke-dashoffset:-1000/.test(svg), 'wake must drain away during exit-to-return window');
});

test('surf layout renders cleanly across cobalt, paper, dark, light, and transparent bg', () => {
  for (const name of ['cobalt', 'paper', 'dark', 'light']) {
    const svg = signatureCard.renderSvg(sampleData, themes[name], {
      username: 'cubewin07',
      name: 'Brian Le',
      layout: 'surf',
      theme: name,
    });
    assertValidXml(svg);
    assert.ok(svg.includes(themes[name].bg), `must apply ${name} theme background`);
    assert.ok(!/\b(NaN|Infinity|undefined)\b/.test(stripFonts(svg)));
  }

  const transparent = signatureCard.renderSvg(sampleData, themes.cobalt, {
    username: 'cubewin07',
    name: 'Brian Le',
    layout: 'surf',
    bg: 'transparent',
  });
  assertValidXml(transparent);
  assert.ok(!/\b(NaN|Infinity|undefined)\b/.test(stripFonts(transparent)));
});

test('surf layout handles hostile input: empty weeks, all-zero days, long names, XML characters, and edge peaks', () => {
  // Empty weeks
  const empty = signatureCard.renderSvg(
    { login: 'ghost', name: '', weeks: [], totalContributions: 0 },
    themes.cobalt,
    { username: 'ghost', layout: 'surf' },
  );
  assertValidXml(empty);
  assert.equal(nameLetters(empty), 'GHOST');
  assert.ok(!/\d+ ON \d+/.test(empty), 'no peak flag when calendar is empty');
  assert.ok(!/\b(NaN|Infinity|undefined)\b/.test(stripFonts(empty)));

  // All-zero days
  const zeros = signatureCard.renderSvg(
    { login: 'quiet', name: 'Quiet Dev', weeks: makeCalendar({}), totalContributions: 0 },
    themes.cobalt,
    { username: 'quiet', layout: 'surf' },
  );
  assertValidXml(zeros);
  assert.ok(!/\d+ ON \d+/.test(zeros), 'no peak flag when all days are zero');

  // Very long name + hostile XML characters
  const hostile = signatureCard.renderSvg(
    {
      ...sampleData,
      login: 'user<&">long-login-name-that-keeps-going-and-going',
      name: 'Alexander <Bartholomew> & "Montgomery"-Fitzgerald III',
    },
    themes.paper,
    {
      username: 'user<&">long',
      role: 'Staff & Principal <Systems> "Engineer"',
      layout: 'surf',
      theme: 'paper',
    },
  );
  assertValidXml(hostile);
  assert.ok(hostile.includes('&lt;') || hostile.includes('&amp;'));
  assert.ok(!/\b(NaN|Infinity|undefined)\b/.test(stripFonts(hostile)));

  // Peak at very first week and very last week
  const earlyPeak = signatureCard.renderSvg(
    { ...sampleData, weeks: makeCalendar({ '2025-12-15': 200 }) },
    themes.cobalt,
    { username: 'cubewin07', layout: 'surf' },
  );
  const latePeak = signatureCard.renderSvg(
    { ...sampleData, weeks: makeCalendar({ '2026-12-19': 250 }) },
    themes.cobalt,
    { username: 'cubewin07', layout: 'surf' },
  );
  assertValidXml(earlyPeak);
  assertValidXml(latePeak);
  assert.ok(earlyPeak.includes('200 ON 15 DEC'));
  assert.ok(latePeak.includes('250 ON 19 DEC'));
});

test('the shark follows the longest real gap, and stays away when there is none', () => {
  const day = (count) => (week, d) => ({ date: new Date(Date.UTC(2025, 11, 14) + (week * 7 + d) * 86400000).toISOString().slice(0, 10), weekday: d, contributionCount: count(week, d) });
  const year = (count) => ({ login: 'x', name: 'Shark', weeks: Array.from({ length: 53 }, (_, w) => ({ contributionDays: Array.from({ length: 7 }, (_, d) => day(count)(w, d)) })) });
  const render = (count) => signatureCard.renderSvg(year(count), themes.cobalt, { layout: 'surf' });
  assert.match(render((w, d) => (w === 48 && d === 2 ? 40 : w >= 10 && w < 12 ? 0 : 3)), />14 QUIET DAYS</);
  assert.doesNotMatch(render((w, d) => (w === 48 && d === 2 ? 40 : 3)), /QUIET DAYS/);
});
