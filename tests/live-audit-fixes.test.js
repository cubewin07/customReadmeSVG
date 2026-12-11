import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeProfile } from '../src/core/github/normalize.js';
import { pulseCard } from '../src/cards/plates/pulse.js';
import { rhythmCard } from '../src/cards/plates/rhythm.js';
import { receiptCard } from '../src/cards/receipt/index.js';
import { dossierCard } from '../src/cards/plates/dossier.js';
import { renderInfoPanel } from '../src/cards/developer/components/infoPanel.js';
import { themes } from '../src/svg/theme.js';

/**
 * Regressions found by rendering every card against a live account. Each test pins one of them.
 */

/** A GitHub-shaped calendar: 53 weeks, where only the oldest (partial) week is outside the last 52. */
function calendar() {
  const start = Date.UTC(2025, 11, 7);
  const weeks = Array.from({ length: 53 }, (_, w) => ({
    contributionDays: Array.from({ length: 7 }, (_, d) => {
      const date = new Date(start + (w * 7 + d) * 86400000).toISOString().slice(0, 10);
      // The oldest week is busy, so a card that drops it shows fewer active days than the total implies.
      return { date, weekday: d, contributionCount: w === 0 ? 5 : (w + d) % 3 === 0 ? 2 : 0 };
    }),
  }));
  const days = weeks.flatMap((w) => w.contributionDays);
  return {
    weeks,
    totalContributions: days.reduce((acc, d) => acc + d.contributionCount, 0),
    activeDays: days.filter((d) => d.contributionCount > 0).length,
  };
}

test('profile languages are shares of all bytes, not the top three primary languages rescaled to 100%', () => {
  const repo = (langs) => ({ languages: { edges: langs.map(([name, size]) => ({ size, node: { name, color: '#000000' } })) } });
  const profile = normalizeProfile({
    user: {
      login: 'dev',
      topLanguages: {
        nodes: [
          repo([['JavaScript', 500], ['CSS', 100]]),
          repo([['TypeScript', 300]]),
          repo([['Swift', 100]]),
        ],
      },
    },
  });
  assert.deepEqual(profile.topLanguages.map((l) => [l.name, l.percentage, l.count]), [
    ['JavaScript', 50, 1],
    ['TypeScript', 30, 1],
    ['CSS', 10, 1],
    ['Swift', 10, 1],
  ]);
});

test('pulse counts active days over the same 12 months as its contribution total', () => {
  const cal = calendar();
  const svg = pulseCard.renderSvg({ login: 'dev', weeks: cal.weeks, totalContributions: cal.totalContributions }, themes.dark, {});
  assert.match(svg, new RegExp(`>${cal.activeDays}</text>[^]*?active days`));
});

test('rhythm weekday totals add up to the contribution total it prints', () => {
  const cal = calendar();
  const svg = rhythmCard.renderSvg({ login: 'dev', weeks: cal.weeks, totalContributions: cal.totalContributions }, themes.dark, {});
  assert.match(svg, new RegExp(`>${cal.activeDays}</text>[^]*?active days`));
  const weekdayCounts = [...svg.matchAll(/text-anchor="end"[^>]*>([\d,]+)<\/text>/g)].slice(0, 7).map((m) => Number(m[1].replace(/,/g, '')));
  assert.equal(weekdayCounts.reduce((a, b) => a + b, 0), cal.totalContributions);
});

test('rhythm month labels sit above the metrics strip instead of on top of it', () => {
  const cal = calendar();
  const svg = rhythmCard.renderSvg({ login: 'dev', weeks: cal.weeks, totalContributions: cal.totalContributions }, themes.dark, {});
  const monthYs = [...svg.matchAll(/y="([\d.]+)"[^>]*font-size="12"[^>]*>(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)</g)].map((m) => Number(m[1]));
  const metricY = Number(/y="([\d.]+)"[^>]*font-size="42"/.exec(svg)[1]);
  assert.ok(monthYs.length > 0);
  // The metric values are 42px tall; their tops must clear the lowest month label.
  assert.ok(Math.max(...monthYs) + 8 < metricY - 42 * 0.75, `labels at ${Math.max(...monthYs)}, metrics at ${metricY}`);
});

test('receipt reports active days out of the whole calendar it totals', () => {
  const cal = calendar();
  const svg = receiptCard.renderSvg({ login: 'dev', weeks: cal.weeks, totalContributions: cal.totalContributions }, themes.dark, {});
  assert.ok(svg.includes(`${cal.activeDays} / 371`), 'active days over 371 calendar days');
  assert.ok(svg.includes('LAST 12 MONTHS'));
});

test('dossier names the first organization when the company field is empty', () => {
  const base = { login: 'dev', name: 'Dev', createdAt: '2024-01-01T00:00:00Z', topLanguages: [] };
  const withOrg = dossierCard.renderSvg({ ...base, organizations: [{ name: 'Smart Energy Lab', login: 'sel' }] }, themes.dark, {});
  assert.ok(withOrg.includes('SMART ENERGY LAB'));
  assert.ok(!withOrg.includes('INDEPENDENT'));
  const solo = dossierCard.renderSvg({ ...base, organizations: [] }, themes.dark, {});
  assert.ok(solo.includes('INDEPENDENT'));
  const company = dossierCard.renderSvg({ ...base, company: 'Acme', organizations: [{ name: 'Smart Energy Lab' }] }, themes.dark, {});
  assert.ok(company.includes('ACME') && !company.includes('SMART ENERGY LAB'));
});

test('developer language key follows the order of the cells, then lists other tech', () => {
  const svg = renderInfoPanel({
    username: 'dev',
    tech: ['JavaScript', 'Swift', 'TypeScript', 'HTML'],
    langShares: [
      { name: 'TypeScript', color: '#3178c6', pct: 40 },
      { name: 'JavaScript', color: '#f1e05a', pct: 35 },
      { name: 'Swift', color: '#F05138', pct: 25 },
    ],
    stats: { repos: 1, stars: 0, followers: 0 },
  }, themes.light);
  const order = ['TypeScript', 'JavaScript', 'Swift', 'HTML'].map((name) => svg.indexOf(`>${name}<tspan`) >= 0 ? svg.indexOf(`>${name}<tspan`) : svg.indexOf(`>${name}</text>`));
  assert.ok(order.every((i) => i >= 0), `all four keyed: ${order}`);
  assert.deepEqual([...order].sort((a, b) => a - b), order);
});
