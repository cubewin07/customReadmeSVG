import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as cards from '../src/cards/index.js';
import { themes } from '../src/svg/theme.js';
import { MOCK_DATA } from '../tooling/scripts/snapshot_cards.js';

/** The rules every illustrated variant shares; each variant's own file tests its own idea. */
const VARIANTS = [
  ['activity', 'vinyl'], ['activity', 'hanabi'], ['clock', 'windows'],
  ['repos', 'marquee'], ['stats', 'trading'], ['stats', 'fightbill'], ['profile', 'passport'], ['terminal', 'train'], ['trace', 'metro'],
  ['stats', 'gazette'], ['languages', 'elements'], ['activity', 'garden'],
  ['languages', 'aquarium'], ['city', 'planets'], ['trace', 'ducks'], ['activity', 'coaster'], ['profile', 'wanted'],
  ['stack', 'burger'], ['rhythm', 'xylophone'], ['pulse', 'scarf'], ['repos', 'claw'], ['terminal', 'invaders'],
  ['dossier', 'figure'], ['receipt', 'cereal'], ['clock', 'cuckoo'], ['trace', 'pianola'], ['city', 'islands'],
  ['activity', 'kaiju'], ['stats', 'pinball'], ['languages', 'sushi'], ['repos', 'moles'], ['stats', 'waiter'],
  ['pulse', 'dash'], ['stack', 'rocket'], ['dossier', 'casefile'], ['rhythm', 'striker'], ['receipt', 'oracle'],
  ['activity', 'dominoes'], ['repos', 'radar'], ['languages', 'gumball'], ['languages', 'festival'], ['dossier', 'manual'], ['rhythm', 'beatbox'],
  ['stats', 'pet'], ['languages', 'pizza'], ['repos', 'stickers'], ['activity', 'laundry'], ['terminal', 'crash'],
];

const NOW = '2026-12-19T00:00:00Z';
const render = (card, layout, data, options = {}) =>
  cards[`${card}Card`].renderSvg(data, themes[options.theme] || themes.dark, { username: 'cubewin07', now: NOW, layout, ...options });
const withoutFonts = (svg) => svg.replace(/base64,[^)]+/g, '');
const hostile = (data) => JSON.parse(JSON.stringify(data), (key, value) => (key === 'name' && typeof value === 'string' ? '<script>&"\'</script>' : value));

function assertSound(svg, label) {
  execFileSync('xmllint', ['--noout', '-'], { input: svg, stdio: ['pipe', 'pipe', 'pipe'] });
  const plain = withoutFonts(svg);
  assert.ok(!/NaN|undefined|Infinity|\[object/.test(plain), `${label}: broken value near ${/.{30}(?:NaN|undefined|Infinity|\[object).{30}/s.exec(plain)?.[0]}`);
}

for (const [card, layout] of VARIANTS) {
  const standard = MOCK_DATA.standard[card];

  test(`${card} ${layout}: sound for every account, theme and background`, () => {
    for (const set of ['standard', 'long', 'empty']) assertSound(render(card, layout, MOCK_DATA[set][card]), `${layout}, ${set}`);
    assertSound(render(card, layout, hostile(standard)), `${layout}, hostile names`);
    for (const theme of Object.keys(themes)) assertSound(render(card, layout, standard, { theme }), `${layout}, ${theme}`);
    assertSound(render(card, layout, standard, { bg: 'transparent' }), `${layout}, transparent`);
  });

  test(`${card} ${layout}: loops with CSS alone, so it plays inside an <img>`, () => {
    const svg = withoutFonts(render(card, layout, standard));
    assert.ok(/@keyframes/.test(svg) && /infinite/.test(svg), 'has a looping animation');
    assert.ok(!/<script|<animate|<set\b|offset-path|<foreignObject/i.test(svg));
    assert.ok(!/(?:href|src|url\()\s*=?\s*["']?(?:https?:|\/\/)/i.test(svg), 'no external requests');
    assert.match(svg, /prefers-reduced-motion:\s*reduce/);
  });

  test(`${card} ${layout}: deterministic, within 200 KB, scaled by width`, () => {
    const svg = render(card, layout, standard);
    assert.equal(render(card, layout, standard), svg);
    assert.ok(svg.length < 200 * 1024, `${(svg.length / 1024).toFixed(0)} KB`);
    const half = render(card, layout, standard, { width: '405' });
    assert.match(half, /<svg[^>]* width="405"/);
    assert.equal(/viewBox="[^"]+"/.exec(half)[0], /viewBox="[^"]+"/.exec(svg)[0]);
  });

  test(`${card} ${layout}: never claims to be live`, () => {
    const words = [...withoutFonts(render(card, layout, standard)).matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1]).join(' | ');
    assert.ok(!/\b(live|today|now|currently)\b/i.test(words), words.slice(0, 200));
  });
}

test('private repositories are never named', () => {
  const data = structuredClone(MOCK_DATA.standard.stack);
  for (const lang of data.languages) for (const repo of lang.repos || []) Object.assign(repo, { name: 'top-secret-repo', isPrivate: true });
  for (const layout of ['elements', 'aquarium', 'sushi', 'gumball', 'festival', 'pizza']) assert.ok(!render('languages', layout, data).includes('top-secret-repo'), layout);
});
