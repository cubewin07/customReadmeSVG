import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { signatureCard } from '../src/cards/plates/signature.js';
import { CARDS } from '../src/site/catalog.js';
import { themes } from '../src/svg/theme.js';

/** The rules every animated signature layout shares; each layout's own file tests its own idea. */
const LAYOUTS = CARDS.find((card) => card.id === 'signature').variants.map((v) => v.id).filter((id) => id !== 'ridges');

function calendar(countFor, length = 371) {
  const start = Date.UTC(2025, 11, 14);
  const days = Array.from({ length }, (_, i) => ({
    date: new Date(start + i * 86400000).toISOString().slice(0, 10),
    contributionCount: countFor(i),
    weekday: i % 7,
  }));
  return Array.from({ length: Math.ceil(length / 7) }, (_, w) => ({ contributionDays: days.slice(w * 7, w * 7 + 7) }));
}

const account = (weeks, extra = {}) => ({
  login: 'cubewin07', name: 'Brian Le', totalCommits: 1876, pullRequests: 131, maxStreak: 25, currentStreak: 25, weeks,
  totalContributions: weeks.flatMap((w) => w.contributionDays).reduce((sum, d) => sum + d.contributionCount, 0), ...extra,
});

const busy = account(calendar((i) => (i === 356 ? 163 : i % 3 ? (i * 7) % 11 : 0)));
const CASES = {
  busy,
  'no weeks': { login: 'ghost', name: '', weeks: [] },
  'all zero': account(calendar(() => 0)),
  'one busy day, the first': account(calendar((i) => (i === 0 ? 5 : 0))),
  'one busy day, the last': account(calendar((i) => (i === 370 ? 5 : 0))),
  'every day the same': account(calendar(() => 1)),
  'partial last week': account(calendar((i) => i % 4, 366)),
  'hostile name': { ...busy, name: '<script>&"\'</script>' },
  'long name': { ...busy, name: 'Alexander Bartholomew Montgomery-Fitzgerald' },
  'other alphabets': { ...busy, name: 'Lê Tấn Thắng 黎' },
};

const render = (layout, data, options = {}) => signatureCard.renderSvg(data, themes[options.theme] || themes.light, { username: 'x', layout, ...options });
const withoutFonts = (svg) => svg.replace(/base64,[^)]+/g, '');

function assertSound(svg, label) {
  execFileSync('xmllint', ['--noout', '-'], { input: svg, stdio: ['pipe', 'pipe', 'pipe'] });
  const plain = withoutFonts(svg);
  assert.ok(!/NaN|undefined|Infinity|\[object/.test(plain), `${label}: broken value near ${/.{30}(?:NaN|undefined|Infinity|\[object).{30}/s.exec(plain)?.[0]}`);
}

for (const layout of LAYOUTS) {
  test(`${layout}: sound output for every kind of account`, () => {
    for (const [label, data] of Object.entries(CASES)) assertSound(render(layout, data), `${layout}, ${label}`);
  });

  test(`${layout}: sound output in every theme, and on a transparent background`, () => {
    for (const theme of Object.keys(themes)) assertSound(render(layout, busy, { theme }), `${layout}, ${theme}`);
    assertSound(render(layout, busy, { theme: 'dark', bg: 'transparent' }), `${layout}, transparent`);
  });

  test(`${layout}: plays inside an <img>, where only CSS animation works`, () => {
    const svg = withoutFonts(render(layout, busy));
    assert.ok(/@keyframes/.test(svg) && /infinite/.test(svg));
    assert.ok(!/<script|<animate|<set\b|offset-path|<foreignObject/i.test(svg));
    assert.ok(!/(?:href|src|url\()\s*=?\s*["']?(?:https?:|\/\/)/i.test(svg), 'no external requests');
  });

  test(`${layout}: the same data gives the same bytes, within the size budget`, () => {
    const svg = render(layout, busy);
    assert.equal(render(layout, busy), svg);
    assert.ok(svg.length < 200 * 1024, `${(svg.length / 1024).toFixed(0)} KB`);
  });

  test(`${layout}: a weekly file never claims to be live`, () => {
    const text = [...withoutFonts(render(layout, busy)).matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1]).join(' | ');
    assert.ok(!/\b(live|today|now|right now|currently)\b/i.test(text), text.slice(0, 200));
    assert.ok(!/stars|followers/i.test(text), 'vanity metrics stay off the card');
  });
}

test('an unknown layout falls back to the ridgelines', () => {
  assert.equal(render('nope', busy), render('ridges', busy));
  assert.equal(render('constructor', busy), render('ridges', busy));
});
