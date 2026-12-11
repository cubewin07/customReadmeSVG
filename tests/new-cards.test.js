import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { rhythmCard } from '../src/cards/plates/rhythm.js';
import { dossierCard } from '../src/cards/plates/dossier.js';
import { activityCard } from '../src/cards/activity/index.js';
import { terminalCard } from '../src/cards/terminal/index.js';
import { profileCard } from '../src/cards/profile/index.js';
import { statsCard } from '../src/cards/stats/index.js';
import { languagesCard } from '../src/cards/languages/index.js';
import { reposCard } from '../src/cards/repos/index.js';
import { resolveCard } from '../src/core/cards/registry.js';
import '../src/cards/index.js';
import { themes } from '../src/svg/theme.js';

function assertValidXml(svg) {
  execFileSync('xmllint', ['--noout', '-'], { input: svg, stdio: ['pipe', 'pipe', 'pipe'] });
}

const sampleWeeks = Array.from({ length: 52 }, (_, w) => ({
  contributionDays: Array.from({ length: 7 }, (_, d) => ({
    weekday: d,
    contributionCount: d === 2 ? 12 : (w + d) % 4 === 0 ? 3 : 0,
    date: new Date(Date.UTC(2025, 10, 2) + (w * 7 + d) * 86400000).toISOString().slice(0, 10),
  })),
}));

test('rhythm plate resolves through registry and aliases', () => {
  assert.equal(resolveCard('rhythm').id, 'rhythm');
  assert.equal(resolveCard('cadence').id, 'rhythm');
  assert.equal(resolveCard('tempo').id, 'rhythm');
});

test('rhythm plate renders valid XML with weekday peak and handles empty state', () => {
  const svg = rhythmCard.renderSvg(
    { login: 'cubewin07', totalContributions: 1200, currentStreak: 8, maxStreak: 24, weeks: sampleWeeks },
    themes.dark,
    { username: 'cubewin07' }
  );
  assertValidXml(svg);
  assert.ok(svg.includes('RHYTHM'));
  assert.ok(svg.includes('TUE'), 'Tuesday is the peak weekday in sampleWeeks');
  assert.ok(svg.includes('52/52'), 'all 52 weeks are active');

  const empty = rhythmCard.renderSvg({ login: 'ghost', weeks: [] }, themes.light, { username: 'ghost' });
  assertValidXml(empty);
  assert.ok(empty.includes('NO CONTRIBUTIONS IN THE LAST 52 WEEKS'));
});

test('dossier plate resolves through registry and renders spec grid + empty state', () => {
  assert.equal(resolveCard('dossier').id, 'dossier');
  assert.equal(resolveCard('passport').id, 'dossier');
  const svg = dossierCard.renderSvg(
    {
      login: 'cubewin07',
      name: 'Tan Thang Le',
      bio: 'Building interactive SVG cards',
      location: 'Auckland, NZ',
      company: 'Studio',
      repositories: 38,
      totalStars: 420,
      followers: 142,
      createdAt: '2020-03-15T08:00:00Z',
      topLanguages: [{ name: 'TypeScript', color: '#3178c6' }],
      topRepo: { name: 'customReadmeSVG' },
      weeks: sampleWeeks,
    },
    themes.dark,
    { username: 'cubewin07' }
  );
  assertValidXml(svg);
  assert.ok(svg.includes('TAN THANG LE'));
  assert.ok(svg.includes('CUSTOMREADMESVG'));
  assert.ok(svg.includes('SINCE 2020'));

  const empty = dossierCard.renderSvg({ login: 'ghost' }, themes.light, { username: 'ghost' });
  assertValidXml(empty);
  assert.ok(empty.includes('GHOST'));
});

test('activity card resolves and renders heatmap, sparkline, and isometric layouts', () => {
  assert.equal(resolveCard('activity').id, 'activity');
  assert.equal(resolveCard('heatmap').id, 'activity');
  assert.equal(resolveCard('calendar').id, 'activity');

  const data = { login: 'cubewin07', name: 'Tan Thang Le', totalContributions: 1200, currentStreak: 8, maxStreak: 24, weeks: sampleWeeks };
  for (const layout of ['heatmap', 'sparkline', 'isometric']) {
    const svg = activityCard.renderSvg(data, themes.dark, { username: 'cubewin07', layout });
    assertValidXml(svg);
    assert.ok(!svg.includes('NaN'), `${layout} must not contain NaN`);
  }

  const iso = activityCard.renderSvg(data, themes.dark, { username: 'cubewin07', layout: 'isometric' });
  assert.ok(iso.includes('class="iso-bar"'), 'isometric layout must render 3D prisms');

  const emptySpark = activityCard.renderSvg({ login: 'ghost', weeks: [] }, themes.light, { username: 'ghost', layout: 'sparkline' });
  assertValidXml(emptySpark);
  assert.ok(emptySpark.includes('No contribution activity recorded yet.'));
});

test('terminal card resolves and renders neofetch and gitlog layouts', () => {
  assert.equal(resolveCard('terminal').id, 'terminal');
  assert.equal(resolveCard('neofetch').id, 'terminal');
  assert.equal(resolveCard('cli').id, 'terminal');

  const data = {
    login: 'cubewin07',
    name: 'Tan Thang Le',
    location: 'Auckland, NZ',
    company: 'Studio',
    repositories: 38,
    totalStars: 420,
    createdAt: '2020-03-15T08:00:00Z',
    topRepo: { name: 'customReadmeSVG' },
    topLanguages: [
      { name: 'TypeScript', color: '#3178c6', percentage: 55 },
      { name: 'JavaScript', color: '#f1e05a', percentage: 45 },
    ],
    weeks: sampleWeeks,
    totalContributions: 1200,
    currentStreak: 8,
    maxStreak: 24,
  };

  const neo = terminalCard.renderSvg(data, themes.dark, { username: 'cubewin07', layout: 'neofetch' });
  assertValidXml(neo);
  assert.ok(neo.includes('cubewin07@github'));
  assert.ok(neo.includes('customReadmeSVG'));

  const log = terminalCard.renderSvg(data, themes.light, { username: 'cubewin07', layout: 'gitlog' });
  assertValidXml(log);
  assert.ok(log.includes('git profile --stat'));
  assert.ok(log.includes('TypeScript'));
});

test('profile bento layout renders valid 2x2 grid XML', () => {
  const svg = profileCard.renderSvg(
    {
      login: 'cubewin07',
      name: 'Tan Thang Le',
      bio: 'Building SVG cards',
      repositories: 38,
      totalStars: 420,
      followers: 142,
      topLanguages: [{ name: 'TypeScript', color: '#3178c6', percentage: 60 }],
      weeks: sampleWeeks,
      totalContributions: 1200,
    },
    themes.dark,
    { username: 'cubewin07', layout: 'bento' }
  );
  assertValidXml(svg);
  assert.ok(svg.includes('TOP LANGUAGES'));
  assert.ok(svg.includes('OVERVIEW'));
});

test('stats impact layout renders valid scoreboard XML', () => {
  const svg = statsCard.renderSvg(
    { login: 'cubewin07', name: 'Tan Thang Le', totalCommits: 1840, pullRequests: 86, reviews: 42, issues: 28, totalStars: 420, followers: 142, totalContributions: 2150, maxStreak: 42 },
    themes.dark,
    { username: 'cubewin07', layout: 'impact' }
  );
  assertValidXml(svg);
  assert.ok(svg.includes('CONTRIBUTION MIX'));
  assert.ok(svg.includes('1,840'));
});

test('languages bars layout renders valid horizontal progress bars XML', () => {
  const svg = languagesCard.renderSvg(
    {
      languages: [
        { name: 'TypeScript', color: '#3178c6', percentage: 62.5, repoCount: 12 },
        { name: 'Rust', color: '#dea584', percentage: 37.5, repoCount: 4 },
      ],
    },
    themes.dark,
    { username: 'cubewin07', layout: 'bars' }
  );
  assertValidXml(svg);
  assert.ok(svg.includes('TypeScript'));
  assert.ok(svg.includes('12 repos'));
});

test('repos compact layout renders dense single-line ledger XML', () => {
  const svg = reposCard.renderSvg(
    {
      repos: [
        { name: 'customReadmeSVG', stargazerCount: 128, forkCount: 24, primaryLanguage: { name: 'JavaScript', color: '#f1e05a' }, pushedAt: new Date().toISOString() },
        { name: 'neural-canvas', stargazerCount: 65, forkCount: 8, primaryLanguage: { name: 'Rust', color: '#dea584' }, pushedAt: new Date().toISOString() },
      ],
    },
    themes.dark,
    { username: 'cubewin07', layout: 'compact' }
  );
  assertValidXml(svg);
  assert.ok(svg.includes('customReadmeSVG'));
  assert.ok(svg.includes('2 compact'));
});
