import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { receiptCard } from '../src/cards/receipt/index.js';
import { resolveCard } from '../src/core/cards/registry.js';
import '../src/cards/index.js';
import { themes } from '../src/svg/theme.js';

const weeks = Array.from({ length: 52 }, (_, w) => ({
  contributionDays: Array.from({ length: 7 }, (_, d) => ({ weekday: d, contributionCount: (w + d) % 3, date: '2026-01-01' })),
}));

test('receipt resolves by id and aliases', () => {
  assert.equal(resolveCard('receipt').id, 'receipt');
  assert.equal(resolveCard('wrapped').id, 'receipt');
});

test('receipt itemises activity, totals it and prints a 52-bar barcode', () => {
  const svg = receiptCard.renderSvg({
    login: 'dev', name: 'Ada & Co', totalCommits: 1255, pullRequests: 81, issues: 11, reviews: 3, totalStars: 6,
    totalContributions: 1698, currentStreak: 9, maxStreak: 18, bestMonth: { name: 'Jun', count: 296 }, weeks,
  }, themes.dark, { username: 'dev' });
  execFileSync('xmllint', ['--noout', '-'], { input: svg });
  assert.ok(svg.includes('ADA &amp; CO'));
  assert.ok(svg.includes('1,255') && svg.includes('1,698') && svg.includes('JUN / 296'));
  const barcode = svg.slice(svg.indexOf('class="barcode"'), svg.indexOf('</g>', svg.indexOf('class="barcode"')));
  assert.equal((barcode.match(/<rect /g) || []).length, 52);
});

test('receipt uses thermal paper by default and says when nothing shipped', () => {
  const svg = receiptCard.renderSvg({ login: 'ghost', weeks: [] }, themes.light, {});
  execFileSync('xmllint', ['--noout', '-'], { input: svg });
  assert.ok(svg.includes('#FBF9F4'));
  assert.ok(svg.includes('NOTHING SHIPPED YET'));
  assert.ok(!svg.includes('NaN') && !svg.includes('undefined'));
});
