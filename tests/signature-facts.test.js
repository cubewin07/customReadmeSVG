import test from 'node:test';
import assert from 'node:assert/strict';
import { signatureFacts } from '../src/cards/plates/signature/facts.js';
import { counter, keyframes } from '../src/cards/plates/signature/motion.js';

const day = (date, contributionCount, weekday) => ({ date, contributionCount, weekday });

test('facts derive totals, months and the peak from the calendar', () => {
  const facts = signatureFacts({
    login: 'cubewin07',
    totalContributions: 12,
    weeks: [
      { contributionDays: [day('2026-11-29', 2, 0), day('2026-11-30', 0, 1), day('2026-12-01', 9, 2)] },
      { contributionDays: [day('2026-12-06', 1, 0)] },
    ],
  }, { name: 'Brian Le' });
  assert.equal(facts.name, 'BRIAN LE');
  assert.equal(facts.activeDays, 3);
  assert.deepEqual(facts.weeks.map((week) => week.total), [11, 1]);
  assert.deepEqual(facts.months.map((month) => [month.label, month.total, month.activeDays]), [['NOV', 2, 1], ['DEC', 10, 2]]);
  assert.equal(facts.peak.label, '1 DEC');
  assert.equal(facts.peak.week, 0);
  assert.deepEqual(facts.days.map((d) => d.index), [0, 1, 2, 3]);
  assert.equal(facts.range, 'NOV 2026 TO DEC 2026');
});

test('facts invent nothing for an empty account', () => {
  const facts = signatureFacts({ login: 'ghost', weeks: [] });
  assert.equal(facts.name, 'GHOST');
  assert.equal(facts.peak, null);
  assert.equal(facts.maxCount, 1);
  assert.equal(facts.range, '');
  assert.equal(facts.total, 0);
});

test('keyframes come out sorted, clamped and without duplicate stops', () => {
  assert.equal(keyframes('k', [[120, 'opacity:1'], [0, 'opacity:0'], [50.001, 'opacity:.4'], [50, 'opacity:.5']]),
    '@keyframes k{0%{opacity:0}50%{opacity:.5}100%{opacity:1}}');
});

test('a counter rests on its last value when animation is off', () => {
  const { css, body } = counter({ id: 'score', x: 0, y: 100, size: 10, stops: [[0, 0], [50, 1200], [90, 2398]], duration: 10 });
  assert.ok(css.startsWith('.score{transform:translateY(-26px)'), css.slice(0, 60));
  assert.ok(body.includes('>1,200<') && body.includes('>2,398<'));
});
