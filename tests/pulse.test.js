import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { pulseCard, rhythmLabel, ecgPath } from '../src/cards/plates/pulse.js';
import { resolveCard } from '../src/core/cards/registry.js';
import '../src/cards/index.js';
import { themes } from '../src/svg/theme.js';

test('pulse resolves by id and aliases', () => {
  assert.equal(resolveCard('pulse').id, 'pulse');
  assert.equal(resolveCard('ecg').id, 'pulse');
});

test('rhythm label reads the spread of weekly totals', () => {
  assert.equal(rhythmLabel([]), 'FLATLINE');
  assert.equal(rhythmLabel([0, 0, 0]), 'FLATLINE');
  assert.equal(rhythmLabel([10, 11, 9, 10]), 'STEADY');
  assert.equal(rhythmLabel([0, 0, 0, 40]), 'BURSTY');
});

test('ecg path stays on the baseline for quiet days and spikes for active ones', () => {
  const quiet = ecgPath([{ contributionCount: 0 }, { contributionCount: 0 }], { x: 0, width: 100, baseline: 50, amplitude: 40 });
  assert.equal(quiet, 'M0.0 50 L50.0 50 L100.0 50');
  const busy = ecgPath([{ contributionCount: 4 }], { x: 0, width: 100, baseline: 50, amplitude: 40 });
  assert.ok(busy.includes(' 10.0'), 'R peak reaches baseline minus amplitude');
});

test('pulse plate renders valid XML with a peak marker and a flatline empty state', () => {
  const weeks = Array.from({ length: 52 }, (_, w) => ({
    contributionDays: Array.from({ length: 7 }, (_, d) => ({ contributionCount: w === 20 && d === 3 ? 30 : (w + d) % 4, date: `2026-03-${String((d % 28) + 1).padStart(2, '0')}` })),
  }));
  const svg = pulseCard.renderSvg({ login: 'dev', weeks, totalContributions: 900 }, themes.dark, { username: 'dev' });
  execFileSync('xmllint', ['--noout', '-'], { input: svg });
  assert.ok(svg.includes('PEAK 30'));
  assert.ok(svg.includes('class="trace"'));
  const empty = pulseCard.renderSvg({ login: 'ghost', weeks: [] }, themes.dark, {});
  execFileSync('xmllint', ['--noout', '-'], { input: empty });
  assert.ok(empty.includes('FLATLINE') && empty.includes('NO SIGNAL'));
});
