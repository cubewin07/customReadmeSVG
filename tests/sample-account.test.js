import test from 'node:test';
import assert from 'node:assert/strict';
import { handleRequest } from '../src/runtime/handleRequest.js';
import { SAMPLE_USER } from '../src/runtime/sample.js';
import { DESIGNS } from '../src/site/catalog.js';
import { cleanUsername } from '../src/site/hooks.js';

/** The gallery and the README show this account to people who have not typed their username yet. */
test('the sample account draws every design, and never as the owner of this project', async () => {
  for (const { card, layout } of DESIGNS) {
    const res = await handleRequest(`/${SAMPLE_USER}/${card}`, { query: layout ? { layout } : {} });
    assert.equal(res.status, 200, `${card}:${layout}`);
    assert.ok(res.body.startsWith('<svg'), `${card}:${layout}`);
    assert.doesNotMatch(res.body.replace(/base64,[A-Za-z0-9+/=]+/g, ''), /cubewin|Brian Le/i, `${card}:${layout}`);
  }
});

test('any site may read a card, so the gallery works from GitHub Pages too', async () => {
  const found = await handleRequest(`/${SAMPLE_USER}/stats`);
  const missing = await handleRequest(`/${SAMPLE_USER}/no_such_card`);
  for (const res of [found, missing]) assert.equal(res.headers['Access-Control-Allow-Origin'], '*');
});

test('the username box takes a name, a handle or a pasted profile address', () => {
  for (const typed of ['octocat', ' @octocat ', 'https://github.com/octocat', 'github.com/octocat/hello-world?tab=readme', 'HTTPS://www.GitHub.com/octocat/']) {
    assert.equal(cleanUsername(typed), 'octocat', typed);
  }
  assert.equal(cleanUsername('"><script>'), 'script');
  assert.equal(cleanUsername('a'.repeat(60)).length, 39);
  assert.equal(cleanUsername(null), '');
});
