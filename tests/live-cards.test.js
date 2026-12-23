import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import '../src/cards/index.js';
import { resolveCard } from '../src/core/cards/registry.js';
import { HERO_ROTATION, LIVE_CARDS, buildLiveCards } from '../tooling/scripts/build_live_cards.js';

const WEEK_MS = 604800000;
const okSvg = (label) => ({
  status: 200,
  body: `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><text>${label}</text></svg>`,
});

function withTempDir(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'live-cards-'));
  return Promise.resolve(fn(dir)).finally(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });
}

test('writes every configured card file', () => withTempDir(async (outDir) => {
  const results = await buildLiveCards({
    outDir,
    now: 0,
    retryDelayMs: 0,
    render: async (cardPath, { query }) => okSvg(`${cardPath}:${query.layout || ''}:${query.theme || ''}`),
  });

  assert.equal(results.length, LIVE_CARDS.length);
  const files = fs.readdirSync(outDir).sort();
  assert.deepEqual(files, LIVE_CARDS.map((c) => c.file).sort());
  for (const card of LIVE_CARDS) {
    const content = fs.readFileSync(path.join(outDir, card.file), 'utf-8');
    assert.ok(content.startsWith('<svg'));
    assert.ok(content.includes(card.path));
  }
}));

test('writes nothing and names the failing file on invalid output', async () => {
  const cases = [
    ['non-200 status', async () => ({ status: 500, body: '<svg/>' })],
    ['non-svg body', async () => ({ status: 200, body: 'not an svg' })],
    ['NaN value', async () => ({ status: 200, body: '<svg width="NaN"></svg>' })],
    ['NaN in a keyframe', async () => ({ status: 200, body: '<svg><style>@keyframes a{0%{transform:translate(NaNpx,0)}}</style></svg>' })],
    ['undefined attribute', async () => ({ status: 200, body: '<svg fill="undefined"></svg>' })],
    ['thrown error', async () => { throw new Error('GitHub API down'); }],
  ];

  for (const [label, bad] of cases) {
    await withTempDir(async (outDir) => {
      const last = LIVE_CARDS[LIVE_CARDS.length - 1];
      const target = last.file;
      await assert.rejects(
        buildLiveCards({
          outDir,
          now: 0,
          retryDelayMs: 0,
          render: async (cardPath, { query }) => (
            cardPath === last.path && query.layout === last.query.layout ? bad() : okSvg(query.layout || cardPath)
          ),
        }),
        (err) => err.message.includes(target),
        `expected ${label} error to name ${target}`
      );
      assert.deepEqual(fs.readdirSync(outDir), [], `expected no files written for ${label}`);
    });
  }
});

test('words that only look like broken maths are allowed in text and fonts', () => withTempDir(async (outDir) => {
  const body = '<svg><style>@font-face{src:url(data:font/woff2;base64,AANaNundefined+/=)}</style><text>undefined NaN </text></svg>';
  await buildLiveCards({ outDir, now: 0, retryDelayMs: 0, render: async () => ({ status: 200, body }) });
  assert.equal(fs.readdirSync(outDir).length, LIVE_CARDS.length);
}));

test('retries a failing card once and succeeds on the second attempt', () => withTempDir(async (outDir) => {
  const attempts = new Map();
  await buildLiveCards({
    outDir,
    now: 0,
    retryDelayMs: 0,
    render: async (cardPath, { query }) => {
      const key = `${cardPath}:${query.layout || ''}:${query.theme || ''}`;
      const n = (attempts.get(key) || 0) + 1;
      attempts.set(key, n);
      if (cardPath === '/cubewin07/trace' && n === 1) {
        return { status: 502, body: '<svg/>' };
      }
      return okSvg(key);
    },
  });

  assert.equal(attempts.get('/cubewin07/trace::'), 2);
  assert.ok(fs.existsSync(path.join(outDir, 'trace.svg')));
}));

test('hero rotates weekly and stays stable within a week', () => withTempDir(async (outDir) => {
  const captureHeroLayout = async (now) => {
    let layout;
    await buildLiveCards({
      outDir,
      now,
      retryDelayMs: 0,
      render: async (cardPath, { query }) => {
        if (cardPath === '/cubewin07/signature') layout = query.layout;
        return okSvg(query.layout || '');
      },
    });
    return layout;
  };

  const base = WEEK_MS * HERO_ROTATION.length * 2;
  const startOfWeek = await captureHeroLayout(base);
  const laterSameWeek = await captureHeroLayout(base + WEEK_MS - 1);
  assert.equal(laterSameWeek, startOfWeek);

  const seen = [];
  for (let i = 0; i < HERO_ROTATION.length; i++) {
    seen.push(await captureHeroLayout(base + i * WEEK_MS));
  }
  assert.deepEqual(seen, HERO_ROTATION);
  assert.equal(await captureHeroLayout(base + HERO_ROTATION.length * WEEK_MS), HERO_ROTATION[0]);
}));

test('every LIVE_CARDS file is unique and every path resolves to a registered card', () => {
  const files = LIVE_CARDS.map((c) => c.file);
  assert.equal(new Set(files).size, files.length);

  for (const card of LIVE_CARDS) {
    const parts = card.path.split('/').filter(Boolean);
    assert.ok(parts.length >= 1 && parts.length <= 2, `unexpected path ${card.path}`);
    const cardId = parts.length === 2 ? parts[1] : 'profile';
    assert.ok(resolveCard(cardId), `unregistered card "${cardId}" for ${card.file}`);
  }
});
