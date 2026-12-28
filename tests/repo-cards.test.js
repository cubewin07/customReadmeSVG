import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { REPO_CARDS, SHELVES } from '../src/repoCards/catalog.js';
import { CARD_WIDTH, renderRepoCard, stackWidth, wrapAbout } from '../src/repoCards/card.js';
import { SCENES } from '../src/repoCards/scenes.js';
import { LINE_ROOM, renderToolbox, widestLine } from '../src/repoCards/toolbox.js';
import { galleryMarkdown } from '../tooling/scripts/build_repo_cards.js';

test('every repository has one scene and a known shelf', () => {
  const repos = REPO_CARDS.map((entry) => entry.repo);
  assert.equal(new Set(repos).size, repos.length);
  assert.deepEqual([...repos].sort(), Object.keys(SCENES).sort());
  for (const entry of REPO_CARDS) assert.ok(SHELVES.some((shelf) => shelf.id === entry.shelf), entry.repo);
});

test('the words fit beside the drawing', () => {
  for (const entry of REPO_CARDS) {
    assert.ok(entry.name.length <= 2, `${entry.repo}: name is over two lines`);
    assert.ok(wrapAbout(entry.about).length <= 3, `${entry.repo}: about is over three lines`);
    assert.ok(stackWidth(entry.stack) <= 250, `${entry.repo}: stack runs into the drawing`);
  }
});

test('cards render without broken values and rest when motion is reduced', () => {
  for (const entry of REPO_CARDS) {
    const svg = renderRepoCard(entry);
    assert.ok(svg.startsWith('<svg') && svg.includes(`width="${CARD_WIDTH}"`), entry.repo);
    assert.doesNotMatch(svg.replace(/base64,[A-Za-z0-9+/=]+/g, ''), /NaN|undefined|Infinity/, entry.repo);
    assert.match(svg, /prefers-reduced-motion:reduce/, entry.repo);
  }
});

test('committed cards match the source', () => {
  for (const entry of REPO_CARDS) {
    assert.equal(fs.readFileSync(`assets/repos/${entry.repo}.svg`, 'utf8'), renderRepoCard(entry), `${entry.repo}: run npm run repos:build`);
  }
  assert.equal(fs.readFileSync('assets/repos/README.md', 'utf8'), galleryMarkdown());
});

test('the toolbox fits its tags and matches the committed files', () => {
  assert.ok(widestLine() <= LINE_ROOM, 'a tool runs off its tag');
  assert.equal(fs.readFileSync('assets/repos/toolbox.svg', 'utf8'), renderToolbox());
  assert.equal(fs.readFileSync('assets/repos/toolbox-phone.svg', 'utf8'), renderToolbox({ columns: 2 }));
});
