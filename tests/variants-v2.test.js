import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { activityCard } from '../src/cards/activity/index.js';
import { terminalCard } from '../src/cards/terminal/index.js';
import { languagesCard, squarify } from '../src/cards/languages/index.js';
import { themes } from '../src/svg/theme.js';

function assertValidXml(svg) {
  execFileSync('xmllint', ['--noout', '-'], { input: svg, stdio: ['pipe', 'pipe', 'pipe'] });
}

const weeks = Array.from({ length: 52 }, (_, w) => ({
  contributionDays: Array.from({ length: 7 }, (_, d) => ({
    weekday: d,
    contributionCount: (w * 3 + d) % 5,
    date: new Date(Date.UTC(2025, 11, 7) + (w * 7 + d) * 86400000).toISOString().slice(0, 10),
  })),
}));

const NEW_THEMES = ['paper', 'mono', 'aurora', 'sunset', 'forest'];

test('new themes define every palette key', () => {
  const keys = Object.keys(themes.dark);
  for (const name of NEW_THEMES) {
    for (const key of keys) assert.ok(themes[name][key] !== undefined, `${name}.${key}`);
    assert.equal(themes[name].heatmapLevels.length, 5);
  }
});

test('activity radial draws one tick per day and survives empty data', () => {
  const svg = activityCard.renderSvg({ login: 'dev', weeks, totalContributions: 700 }, themes.paper, { layout: 'radial' });
  assertValidXml(svg);
  assert.equal((svg.match(/<line class="ci"/g) || []).length, 364);
  assert.ok(svg.includes('year ring'));
  const empty = activityCard.renderSvg({ login: 'dev', weeks: [] }, themes.dark, { layout: 'ring', width: '405' });
  assertValidXml(empty);
  assert.ok(!empty.includes('NaN'));
});

test('terminal htop maps languages to processes and reads a load average', () => {
  const data = {
    login: 'dev',
    calendar: { weeks, totalContributions: 700 },
    topLanguages: [
      { name: 'Go', color: '#00ADD8', count: 6, percentage: 60 },
      { name: 'Rust', color: '#dea584', count: 4, percentage: 40 },
    ],
    topRepo: { name: 'kv-store' },
    repositories: 10,
  };
  const svg = terminalCard.renderSvg(data, themes.dark, { layout: 'htop' });
  assertValidXml(svg);
  assert.ok(svg.includes('go run .') && svg.includes('cargo run'));
  assert.ok(svg.includes('Load avg'));
  assert.ok(svg.includes('git push origin kv-store'));
  const empty = terminalCard.renderSvg({ login: 'ghost' }, themes.mono, { layout: 'top' });
  assertValidXml(empty);
  assert.ok(empty.includes('no processes'));
});

test('squarify tiles the full area', () => {
  const cells = squarify([{ weight: 6 }, { weight: 3 }, { weight: 1 }], 0, 0, 100, 50);
  const area = cells.reduce((acc, c) => acc + c.w * c.h, 0);
  assert.ok(Math.abs(area - 5000) < 0.01);
  for (const c of cells) assert.ok(c.x >= 0 && c.y >= 0 && c.x + c.w <= 100.0001 && c.y + c.h <= 50.0001);
});

test('languages treemap renders labelled cells and an empty state', () => {
  const languages = [
    { name: 'TypeScript', color: '#3178c6', percentage: 55, size: 550 },
    { name: 'Go', color: '#00ADD8', percentage: 30, size: 300 },
    { name: 'Shell', color: '#89e051', percentage: 15, size: 150 },
  ];
  const svg = languagesCard.renderSvg({ languages }, themes.aurora, { layout: 'treemap', username: 'dev' });
  assertValidXml(svg);
  assert.equal((svg.match(/treemap-cell/g) || []).length, 3);
  assert.ok(svg.includes('55.0%'));
  const empty = languagesCard.renderSvg({ languages: [] }, themes.dark, { layout: 'treemap' });
  assertValidXml(empty);
  assert.ok(empty.includes('height="100"'));
});
