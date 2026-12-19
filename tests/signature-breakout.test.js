import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { signatureCard } from '../src/cards/plates/signature.js';
import { signatureFacts } from '../src/cards/plates/signature/facts.js';
import { breakoutLayout, renderBreakout, simulateBreakout } from '../src/cards/plates/signature/breakout.js';
import { BOSS_HITS, LASER_REACH, MAX_SIM_ATTEMPTS } from '../src/cards/plates/signature/breakout-sim.js';
import { resolveTheme, themes } from '../src/svg/theme.js';

const BALL_R = 10.2;
const PADDLE_Y = 514;
const PADDLE_HALF_W = 76;
const CATCH_Y = PADDLE_Y - BALL_R;
const PLAY_END = 13.4;

function assertValidXml(svg) {
  execFileSync('xmllint', ['--noout', '-'], { input: svg, stdio: ['pipe', 'pipe', 'pipe'] });
}

function makeWeeks(countFn, weekCount = 53) {
  const start = Date.UTC(2025, 11, 14);
  return Array.from({ length: weekCount }, (_, w) => ({
    contributionDays: Array.from({ length: 7 }, (_, d) => {
      const idx = w * 7 + d;
      const date = new Date(start + idx * 86400000).toISOString().slice(0, 10);
      return { date, weekday: d, contributionCount: countFn(w, d, idx) };
    }),
  }));
}

function sampleTrack(points, t) {
  if (t <= points[0].t) return points[0].x;
  for (let i = 1; i < points.length; i++) {
    if (t <= points[i].t) {
      const a = points[i - 1];
      const b = points[i];
      const span = b.t - a.t;
      const f = span > 1e-9 ? (t - a.t) / span : 0;
      return a.x + (b.x - a.x) * f;
    }
  }
  return points[points.length - 1].x;
}

function distToBrick(x, y, brick) {
  const qx = Math.max(brick.x0, Math.min(brick.x1, x));
  const qy = Math.max(brick.y0, Math.min(brick.y1, y));
  return Math.hypot(x - qx, y - qy);
}

function assertSimulationInvariants(label, data, options = {}) {
  const facts = signatureFacts(data, options);
  const layout = breakoutLayout(facts);
  const sim = simulateBreakout(facts, layout);
  const expectedSum = facts.days.reduce((sum, day) => sum + Math.max(0, day.count), 0);

  // 1. Exact final score = sum of all days, monotonically non-decreasing, all bricks broken within ~13s.
  assert.equal(sim.totalDaySum, expectedSum, `${label}: totalDaySum must equal sum of all days`);
  assert.equal(sim.finalScore, expectedSum, `${label}: finalScore must end on exact sum of all days`);
  assert.equal(sim.scoreStops[0][1], 0, `${label}: score must start at 0`);
  assert.equal(sim.scoreStops[sim.scoreStops.length - 1][1], expectedSum, `${label}: last score stop must equal sum of all days`);
  for (let i = 1; i < sim.scoreStops.length; i++) {
    assert.ok(sim.scoreStops[i][1] >= sim.scoreStops[i - 1][1], `${label}: score must never decrease`);
  }
  for (const brick of sim.bricks) {
    assert.ok(brick.breakTime !== null && Number.isFinite(brick.breakTime), `${label}: brick ${brick.id} must break`);
    assert.ok(brick.breakTime <= PLAY_END + 0.01, `${label}: brick ${brick.id} breaks after play window (${brick.breakTime})`);
  }

  // Opening hook: first brick breaks within 0.6s when bricks exist.
  if (sim.bricks.length > 0) {
    assert.ok(
      sim.firstBreakTime !== null && sim.firstBreakTime <= 0.6,
      `${label}: first brick must break within 0.6s, got ${sim.firstBreakTime}`,
    );
  }

  // 2. Paddle visibly meets every landing ball at believable speed.
  assert.equal(sim.missed, false, `${label}: paddle must never miss a landing ball`);
  for (const ball of sim.balls) {
    for (const pt of ball.points) {
      if (pt.y >= CATCH_Y - 0.5 && pt.t > ball.spawnTime + 0.001) {
        const px = sampleTrack(sim.paddleTrack, pt.t);
        const offset = Math.abs(pt.x - px);
        assert.ok(
          offset <= PADDLE_HALF_W,
          `${label}: ball ${ball.id} landed at x=${pt.x.toFixed(1)} t=${pt.t.toFixed(3)} while paddle was at x=${px.toFixed(1)} (offset ${offset.toFixed(1)} > ${PADDLE_HALF_W})`,
        );
      }
    }
  }
  for (let i = 1; i < sim.paddleTrack.length; i++) {
    const a = sim.paddleTrack[i - 1];
    const b = sim.paddleTrack[i];
    const dt = b.t - a.t;
    if (dt > 0.015) {
      const speed = Math.abs(b.x - a.x) / dt;
      assert.ok(speed <= 1860, `${label}: paddle speed ${speed.toFixed(1)} px/s exceeded believable limit`);
    }
  }

  // 3. Balls must NEVER tunnel through a live brick along any keyframe segment.
  for (const ball of sim.balls) {
    for (let i = 1; i < ball.points.length; i++) {
      const a = ball.points[i - 1];
      const b = ball.points[i];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const samples = Math.max(4, Math.ceil(dist / 2.5));
      for (let s = 1; s < samples; s++) {
        const f = s / samples;
        const x = a.x + (b.x - a.x) * f;
        const y = a.y + (b.y - a.y) * f;
        const t = a.t + (b.t - a.t) * f;
        for (const brick of sim.bricks) {
          if (brick.breakTime > t + 0.015) {
            const d = distToBrick(x, y, brick);
            assert.ok(
              d >= BALL_R - 0.9,
              `${label}: ball ${ball.id} tunneled into live brick ${brick.id} (col=${brick.col},row=${brick.row}) at t=${t.toFixed(3)} (breaks at ${brick.breakTime.toFixed(3)}, dist=${d.toFixed(2)})`,
            );
          }
        }
      }
    }
  }

  // 4. The boss takes three hits before it falls, and the last one breaks it.
  if (sim.peakBrick) {
    assert.equal(sim.bossHits.length, BOSS_HITS, `${label}: the boss takes ${BOSS_HITS} hits`);
    assert.ok(Math.abs(sim.bossHits[BOSS_HITS - 1] - sim.peakBrick.breakTime) < 0.001, `${label}: the last hit breaks the boss`);
    for (let i = 1; i < BOSS_HITS; i++) assert.ok(sim.bossHits[i] > sim.bossHits[i - 1], `${label}: boss hits are in order`);
  }

  // 5. The capsule falls from a broken brick and lands on the paddle before the laser fires.
  if (sim.capsule) {
    const { t0, t1, x1 } = sim.capsule;
    assert.ok(sim.bricks.some((b) => b.breakTime === t0 && b.hitByBall), `${label}: the capsule comes out of a brick`);
    assert.ok(Math.abs(x1 - sampleTrack(sim.paddleTrack, t1)) <= PADDLE_HALF_W, `${label}: the paddle catches the capsule`);
    if (sim.laser) assert.ok(t1 < sim.laser.start, `${label}: the laser waits for its capsule`);
  }
  // 6. The laser only breaks a brick when a beam is on it.
  for (const brick of sim.laser ? sim.bricks.filter((b) => !b.hitByBall) : []) {
    const climb = (sim.layout.wallBottom - brick.cy) / 2600;
    const paddle = sampleTrack(sim.paddleTrack, brick.breakTime - climb);
    const gap = Math.min(Math.abs(paddle - LASER_REACH - brick.cx), Math.abs(paddle + LASER_REACH - brick.cx));
    assert.ok(gap < 30 || brick.breakTime >= PLAY_END - 0.02 || brick.isPeak, `${label}: brick ${brick.id} broke ${gap.toFixed(0)}px from a beam`);
  }
  return sim;
}

test('simulation invariants hold on standard, dense, sparse, long, and empty datasets', () => {
  const datasets = [
    ['standard', {
      login: 'cubewin07',
      name: 'Le Tan Thang',
      totalContributions: 9999, // intentionally differs from sum(days) to test day-sum invariant
      maxStreak: 25,
      weeks: makeWeeks((w, d) => ((w * 3 + d * 5) % 9 === 0 ? 0 : ((w + d) % 5) * 3 + 1)),
    }],
    ['dense-371', {
      login: 'every-day',
      name: 'Brian Le',
      maxStreak: 371,
      weeks: makeWeeks((w, d) => (w === 50 && d === 6 ? 163 : ((w + d) % 7) + 1)),
    }],
    ['sparse-single-brick', {
      login: 'one-day',
      name: 'Solo',
      maxStreak: 1,
      weeks: makeWeeks((w, d) => (w === 26 && d === 3 ? 42 : 0)),
    }],
    ['long-name', {
      login: 'hyper-productive-polyglot-architect-specialist',
      name: 'Alexander Bartholomew Montgomery-Fitzgerald III',
      maxStreak: 19,
      weeks: makeWeeks((w, d) => ((w * 7 + d) % 4 === 0 ? 0 : (w % 6) + 2)),
    }],
    ['all-zero', {
      login: 'quiet',
      name: 'Quiet Dev',
      maxStreak: 0,
      weeks: makeWeeks(() => 0),
    }],
    ['empty-weeks', {
      login: 'ghost',
      name: '',
      maxStreak: 0,
      weeks: [],
    }],
  ];


  for (const [label, data, opts] of datasets) {
    assertSimulationInvariants(label, data, opts);
  }
});

/** A year with a quiet spring, about 55% active days and one clear peak in December. */
function realisticYear(seed) {
  let state = seed;
  const rand = () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
  return {
    login: 'cubewin07',
    name: 'Brian Le',
    maxStreak: 25,
    weeks: makeWeeks((w, d) => {
      if (w === 50 && d === 6) return 163;
      const quiet = w >= 8 && w <= 24;
      return rand() < (quiet ? 0.3 : 0.68) ? 1 + Math.floor(rand() * (quiet ? 6 : 24)) : 0;
    }),
  };
}

test('realistic years open fast, keep the balls busy, and stay under the attempt cap', () => {
  const sims = Array.from({ length: 10 }, (_, i) => simulateBreakout(signatureFacts(realisticYear(i + 1), { name: 'Brian Le' })));
  for (const [i, sim] of sims.entries()) {
    assert.equal(sim.missed, false, `year ${i}: the paddle must never miss`);
    assert.ok(sim.attempts <= MAX_SIM_ATTEMPTS, `year ${i}: ${sim.attempts} attempts`);
    assert.ok(sim.brokenIn2s >= 8, `year ${i}: only ${sim.brokenIn2s} bricks broken in the first 2s`);
  }
  // The balls break what they can reach and a closing laser sweep clears the rest, so this is a typical value.
  const median = sims.map((sim) => sim.ballBreakRatio).sort((a, b) => a - b)[5];
  assert.ok(median >= 0.4, `balls should break at least 40% of a typical year, got ${Math.round(median * 100)}%`);
});

test('renderBreakout is deterministic and follows card rules, sizing, budget, and XML validity', () => {
  const data = {
    login: 'cubewin07',
    name: 'Brian Le',
    maxStreak: 25,
    weeks: makeWeeks((w, d) => (w === 50 && d === 6 ? 163 : ((w * 3 + d) % 5 === 0 ? 0 : ((w + d) % 8) + 2))),
  };
  const opts = { username: 'cubewin07', name: 'Brian Le', layout: 'breakout' };
  const svg1 = signatureCard.renderSvg(data, themes.cobalt, opts);
  const svg2 = signatureCard.renderSvg(data, themes.cobalt, opts);

  assert.equal(svg1, svg2, 'same input must produce byte-identical SVG');
  assertValidXml(svg1);
  assert.ok(svg1.includes('viewBox="0 0 1200 590"'), 'tighter 1200x590 plate height');
  assert.ok(svg1.length <= 180 * 1024, `SVG size ${(svg1.length / 1024).toFixed(1)} KB exceeded 180 KB cap`);

  // Strip embedded woff2 fonts before content assertions.
  const stripped = svg1.replace(/base64,[^)]+/g, '');
  assert.ok(!/NaN|undefined|Infinity|\[object Object\]/.test(stripped), 'no invalid numeric/string tokens');
  assert.ok(!/<script|<animate|offset-path|filter=/i.test(stripped), 'CSS transform/opacity only, no SMIL/scripts/filters');
  assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(stripped), 'no external requests');
  assert.ok(!/\b(live|today|now)\b/i.test(stripped.replace(/<style>[\s\S]*?<\/style>/g, '')), 'never print live/today/now');

  // Verify HUD typography scale, blinking peak ring, peak popup, payoff, and exact day sum score.
  const facts = signatureFacts(data, opts);
  const expectedSum = facts.days.reduce((s, d) => s + d.count, 0).toLocaleString('en-US');
  assert.ok(svg1.includes('1UP'));
  assert.ok(svg1.includes('SCORE'));
  assert.ok(svg1.includes('HI-SCORE'));
  assert.ok(svg1.includes('class="d ink" font-size="44"'), 'score must render in display face at 44px');
  assert.ok(svg1.includes('class="bk-peak-ring"'), 'peak brick must include blinking cream outline');
  assert.ok(svg1.includes('YEAR CLEARED'));
  assert.ok(svg1.includes(expectedSum), `score counter must include exact day sum ${expectedSum}`);
  if (facts.peak) {
    assert.ok(svg1.includes(`+${facts.peak.count.toLocaleString('en-US')}`), 'must pop peak day count');
    assert.ok(svg1.includes(`${facts.peak.count.toLocaleString('en-US')} ON ${facts.peak.label}`), 'HI-SCORE must show peak day');
  }

  // Still poster has roughly 60% of bricks hidden (.bk-h) and ~40% standing.
  const totalBricks = (svg1.match(/class="bk-k /g) || []).length;
  const hiddenBricks = (svg1.match(/class="bk-k [^"]*bk-h"/g) || []).length;
  assert.equal(totalBricks, facts.activeDays);
  assert.ok(
    hiddenBricks >= Math.floor(totalBricks * 0.55) && hiddenBricks <= Math.ceil(totalBricks * 0.65),
    `expected ~60% hidden bricks in still poster, got ${hiddenBricks}/${totalBricks}`,
  );
});

test('animated element count and SVG size stay within caps even when all 371 days are active', () => {
  const dense = {
    login: 'full-year',
    name: 'Full Year Builder',
    maxStreak: 371,
    weeks: makeWeeks((w, d) => ((w + d) % 12) + 1),
  };
  const svg = signatureCard.renderSvg(dense, themes.cobalt, { username: 'full-year', layout: 'breakout' });
  assertValidXml(svg);
  assert.ok(svg.length <= 180 * 1024, `dense SVG size ${(svg.length / 1024).toFixed(1)} KB exceeded 180 KB cap`);

  // Count animated elements: bricks + peak ring + balls + paddle + score strip + name + clear banner + peak popup.
  const bricks = (svg.match(/class="bk-k /g) || []).length;
  const balls = (svg.match(/class="bk-ball /g) || []).length;
  const effects = (svg.match(/class="(bk-s|bk-ball-\d+ bk-ghost|d ink bk-l [^"]*)"/g) || []).length;
  const others = ['bk-paddle', 'bk-score', 'bk-court', 'bk-sq', 'bk-cap', 'bk-arm', 'bk-beam', 'bk-flick', 'bk-clear', 'bk-peak', 'bk-peak-ring']
    .filter((cls) => svg.includes(`class="${cls}"`)).length;
  assert.ok(bricks + balls + effects + others <= 420, `animated elements (${bricks + balls + effects + others}) exceeded 420`);
});

test('hostile names, themes (paper, dark, light, transparent), and empty data render valid XML', () => {
  const hostile = {
    login: 'a&b<c>"d',
    name: 'O\'Brien & <Script>"Long Name That Keeps Going Past Forty Three Chars"',
    maxStreak: 5,
    weeks: makeWeeks((w, d) => (w % 10 === 0 && d === 2 ? 7 : 0)),
  };

  for (const [name, theme] of [
    ['cobalt', themes.cobalt],
    ['paper', themes.paper],
    ['dark', themes.dark],
    ['light', themes.light],
    ['transparent', resolveTheme(themes.cobalt, { bg: 'transparent' })],
  ]) {
    const svg = renderBreakout(signatureFacts(hostile, { username: hostile.login }), theme);
    assertValidXml(svg);
    const stripped = svg.replace(/base64,[^)]+/g, '');
    assert.ok(!/NaN|undefined|Infinity/.test(stripped), `${name} theme produced invalid token`);
    assert.ok(!stripped.includes('<Script>'), `${name} theme must XML-escape hostile name`);
  }

  const emptySvg = signatureCard.renderSvg({ login: 'ghost', name: '', weeks: [] }, themes.paper, {
    username: 'ghost',
    layout: 'breakout',
    theme: 'paper',
  });
  assertValidXml(emptySvg);
  assert.ok(emptySvg.includes('GHOST'));
  assert.ok(!/NaN|undefined|Infinity/.test(emptySvg.replace(/base64,[^)]+/g, '')));
});
