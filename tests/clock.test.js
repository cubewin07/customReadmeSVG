import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { clockCard, resolveZone, localSlot, persona } from '../src/cards/clock/index.js';
import { resolveCard } from '../src/core/cards/registry.js';
import { TRACE_HISTORY_QUERY, TRACE_QUERY } from '../src/core/github/queries.js';
import '../src/cards/index.js';
import { themes } from '../src/svg/theme.js';

test('clock resolves by id and aliases', () => {
  assert.equal(resolveCard('clock').id, 'clock');
  assert.equal(resolveCard('punchcard').id, 'clock');
});

test('tz accepts offsets and IANA zones and falls back to UTC', () => {
  assert.equal(resolveZone('').label, 'UTC');
  assert.equal(resolveZone('7').label, 'UTC+7');
  assert.equal(resolveZone('-5').label, 'UTC-5');
  assert.equal(resolveZone('5.5').label, 'UTC+5:30');
  assert.equal(resolveZone('Not/AZone').label, 'UTC');
  assert.deepEqual(localSlot('2026-11-26T22:30:00Z', resolveZone('7')), { hour: 5, day: 5 });
  assert.deepEqual(localSlot('2026-11-26T22:30:00Z', resolveZone('Asia/Ho_Chi_Minh')), { hour: 5, day: 5 });
});

test('persona follows the peak hour', () => {
  assert.equal(persona(6).name, 'Early bird');
  assert.equal(persona(13).name, 'Daylight shipper');
  assert.equal(persona(20).name, 'Evening coder');
  assert.equal(persona(2).name, 'Night owl');
  assert.equal(persona(null).name, 'Off the clock');
});

test('clock and punchcard render valid XML for data and for no commits', () => {
  const commitDates = Array.from({ length: 40 }, (_, i) => `2026-10-${String((i % 28) + 1).padStart(2, '0')}T${String(14 + (i % 3)).padStart(2, '0')}:10:00Z`);
  const clock = clockCard.renderSvg({ login: 'dev', commitDates }, themes.dark, { tz: '-5' });
  execFileSync('xmllint', ['--noout', '-'], { input: clock });
  assert.ok(clock.includes('40 commits · UTC-5'));
  assert.ok(clock.includes('Daylight shipper') || clock.includes('Early bird'));
  const punch = clockCard.renderSvg({ login: 'dev', commitDates }, themes.paper, { layout: 'punchcard' });
  execFileSync('xmllint', ['--noout', '-'], { input: punch });
  assert.match(punch, /peak 15:00/i);
  for (const layout of ['clock', 'punchcard']) {
    const empty = clockCard.renderSvg({ login: 'ghost', commitDates: [] }, themes.light, { layout, width: '405' });
    execFileSync('xmllint', ['--noout', '-'], { input: empty });
    assert.ok(!empty.includes('NaN'));
  }
});

test('trace and clock ask only for commits the account wrote', () => {
  for (const query of [TRACE_QUERY, TRACE_HISTORY_QUERY]) assert.match(query, /history\([^)]*author: \{ id: \$author \}/);
});
