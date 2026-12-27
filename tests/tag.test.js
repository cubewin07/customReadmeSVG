import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { tagCard } from '../src/cards/index.js';
import { contrast } from '../src/cards/tag/index.js';
import { ICON_NAMES } from '../src/cards/tag/icons.js';
import { handleRequest } from '../src/runtime/handleRequest.js';
import { getTheme, themes } from '../src/svg/theme.js';

const LAYOUTS = ['ticket', 'stamp', 'neon'];
const render = (options = {}) => tagCard.renderSvg({ login: 'octo' }, getTheme(options.theme), options);
const words = (svg) => [...svg.matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1]);
const widthOf = (svg) => Number(/<svg[^>]* width="(\d+)"/.exec(svg)[1]);
function assertSound(svg, label) {
  execFileSync('xmllint', ['--noout', '-'], { input: svg, stdio: ['pipe', 'pipe', 'pipe'] });
  const plain = svg.replace(/base64,[^)]+/g, '');
  assert.ok(!/NaN|undefined|Infinity|\[object/.test(plain), `${label}: broken value`);
  assert.ok(!/<script|<animate|<foreignObject|(?:href|src)="?https?:/i.test(plain), `${label}: must play inside an <img>`);
  assert.match(plain, /prefers-reduced-motion:\s*reduce/);
}

test('every icon draws in every layout, and so do emoji, initials and no icon', () => {
  for (const layout of LAYOUTS) {
    for (const icon of [...ICON_NAMES, '🥝', '👩‍💻', 'in', '<', 'constructor', undefined]) assertSound(render({ layout, icon, label: 'Label', value: 'Value' }), `${layout} ${icon}`);
  }
});

test('any words are drawn as given and escaped', () => {
  for (const layout of LAYOUTS) {
    const svg = render({ layout, label: '<i>&', value: `<script>"'` });
    assertSound(svg, layout);
    assert.ok(words(svg).includes('&lt;script&gt;&quot;&apos;') && words(svg).includes('&lt;i&gt;&amp;'));
  }
  assert.ok(words(render({ value: 'Alone' })).includes('Alone'));
  assert.equal(words(render({ value: 'Alone' })).length, 1, 'no label unless given');
  assert.ok(words(render()).includes('@octo'), 'falls back to the username');
});

test('the tag grows with its words up to a limit, at one height', () => {
  for (const layout of LAYOUTS) {
    const [short, long, huge] = ['Hi', 'A fairly long value', 'W'.repeat(500)].map((value) => render({ layout, value, label: 'L', icon: 'pin' }));
    assert.ok(widthOf(short) < widthOf(long) && widthOf(long) < widthOf(huge), layout);
    assert.ok(widthOf(huge) < 960, `${layout}: ${widthOf(huge)}`);
    for (const svg of [short, long, huge]) assert.match(svg, /height="132"/);
  }
});

test('letters outside the embedded fonts are held to the measured width', () => {
  assert.match(render({ value: 'Đà Nẵng' }), /textLength="[\d.]+"[^>]*>Đà Nẵng</);
  assert.doesNotMatch(render({ value: 'Hamilton' }), /textLength/);
});

test('the value stays readable on any background and theme', () => {
  const looks = [...['FFFFFF', '000000', 'FFD400', '808080', 'FF7A2F'].map((bg) => ({ bg, accent: bg })), ...Object.keys(themes).map((theme) => ({ theme }))];
  for (const look of looks) {
    const svg = render({ ...look, icon: 'mail', label: 'L', value: 'Readable' });
    const fill = /<rect width="\d+" height="132" fill="(#[0-9a-f]{6})"/i.exec(svg)[1];
    const ink = /fill="(#[0-9a-f]{6})"[^>]*>Readable</i.exec(svg)[1];
    assert.ok(contrast(fill, ink) >= 4.5, `${JSON.stringify(look)}: ${ink} on ${fill}`);
    assertSound(svg, JSON.stringify(look));
  }
  assertSound(render({ value: 'x', bg: 'transparent', accent: 'nonsense"' }), 'bad colours');
});

test('a tag is served without asking GitHub', async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = () => assert.fail('no request expected');
  try {
    const res = await handleRequest('/octo/tag', { query: { label: 'Based in', value: 'Hamilton, NZ', icon: 'pin' } });
    assert.equal(res.status, 200);
    assert.ok(res.body.includes('aria-label="Based in: Hamilton, NZ"'));
  } finally {
    globalThis.fetch = realFetch;
  }
});
