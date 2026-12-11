import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cityCard, spiralSlots, pickRepos, floorsFor, clampRepos, repoState } from '../src/cards/city/index.js';
import { resolveCard } from '../src/core/cards/registry.js';
import { CITY_QUERY } from '../src/core/github/queries.js';
import '../src/cards/index.js';
import { themes } from '../src/svg/theme.js';

const NOW = Date.parse('2026-12-03T00:00:00Z');
const ago = (days) => new Date(NOW - days * 86400000).toISOString();
const repo = (name, created, pushed, extra = {}) => ({ name, createdAt: ago(created), pushedAt: ago(pushed), commits: 10, stars: 0, openPrs: 0, language: { name: 'Go', color: '#00ADD8' }, ...extra });

test('city resolves by id and aliases', () => {
  assert.equal(resolveCard('city').id, 'city');
  assert.equal(resolveCard('skyline').id, 'city');
});

test('query only asks for public repositories', () => {
  assert.match(CITY_QUERY, /privacy: PUBLIC/);
});

test('spiral starts at the centre and never repeats a plot', () => {
  const slots = spiralSlots(36);
  assert.deepEqual(slots[0], [0, 0]);
  assert.equal(new Set(slots.map((s) => s.join(','))).size, 36);
  // Growing the city keeps earlier plots where they were.
  assert.deepEqual(spiralSlots(10), slots.slice(0, 10));
});

test('existing repos keep their plot when a new repo is created', () => {
  const before = [repo('a', 300, 5), repo('b', 200, 5), repo('c', 100, 5)];
  const after = [...before, repo('d', 1, 1)];
  assert.deepEqual(pickRepos(after).slice(0, 3).map((r) => r.name), pickRepos(before).map((r) => r.name));
  assert.equal(pickRepos(after)[3].name, 'd');
});

test('repos limit keeps the repos with the most commits', () => {
  const many = Array.from({ length: 20 }, (_, i) => repo(`r${i}`, 400 - i, 3, { commits: i }));
  const kept = pickRepos(many, clampRepos('5'));
  assert.deepEqual(kept.map((r) => r.name), ['r15', 'r16', 'r17', 'r18', 'r19']);
  assert.equal(clampRepos('abc'), 16);
  assert.equal(clampRepos('999'), 36);
});

test('height grows with commits and is capped', () => {
  assert.ok(floorsFor(0) >= 1);
  assert.ok(floorsFor(100) > floorsFor(10));
  assert.equal(floorsFor(10_000_000), floorsFor(20_000_000));
});

test('state maps pushes, PRs, stars and quiet months', () => {
  const s = repoState(repo('x', 50, 2, { openPrs: 1, stars: 120 }), NOW);
  assert.deepEqual(s, { lit: true, quiet: false, building: true, beacons: 3 });
  const q = repoState(repo('y', 500, 200), NOW);
  assert.equal(q.quiet, true);
  assert.equal(q.lit, false);
});

test('renders valid XML with motion guarded by prefers-reduced-motion', () => {
  const data = { login: 'dev', repos: [repo('api', 300, 1, { openPrs: 2, stars: 3 }), repo('old', 400, 300), repo('web', 30, 20, { language: null })] };
  for (const width of ['830', '495', '405']) {
    const svg = cityCard.renderSvg(data, themes.paper, { theme: 'paper', width, now: NOW });
    execFileSync('xmllint', ['--noout', '-'], { input: svg });
    assert.ok(svg.includes('3 buildings'));
    assert.ok(svg.includes('prefers-reduced-motion'));
    assert.ok(!svg.includes('<script'));
    assert.ok(!svg.includes('NaN'));
  }
  const empty = cityCard.renderSvg({ login: 'ghost', repos: [] }, themes.light, { width: '405' });
  execFileSync('xmllint', ['--noout', '-'], { input: empty });
  assert.ok(empty.includes('Empty lot'));
});
