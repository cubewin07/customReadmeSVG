import test from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';
import { graphql } from '../src/core/github/client.js';
import { normalizeProfile } from '../src/core/github/normalize.js';

/**
 * A token without read:org cannot read a user's organizations. GitHub still answers with the rest
 * of the data, nulls the organization nodes and lists INSUFFICIENT_SCOPES errors. Cards must render
 * from that partial answer instead of failing with a 500.
 */

function stubPost(body) {
  const original = axios.post;
  axios.post = async () => ({ data: body });
  return () => { axios.post = original; };
}

const scopeError = (field) => ({
  type: 'INSUFFICIENT_SCOPES',
  path: ['user', 'organizations', 'nodes', 0, field],
  message: `The '${field}' field requires one of the following scopes: ['read:org'], but your token has only been granted the: [''] scopes.`,
});

test('graphql returns partial data when the only errors are missing scopes', async () => {
  const restore = stubPost({
    data: { user: { login: 'dev', organizations: { nodes: [null] } } },
    errors: [scopeError('name'), scopeError('login')],
  });
  try {
    const data = await graphql('query { x }', {}, { token: 't' });
    assert.equal(data.user.login, 'dev');
  } finally {
    restore();
  }
});

test('graphql still throws when any error is not about scopes', async () => {
  const restore = stubPost({
    data: { user: null },
    errors: [scopeError('name'), { type: 'NOT_FOUND', message: 'Could not resolve to a User with the login of ghost.' }],
  });
  try {
    await assert.rejects(graphql('query { x }', {}, { token: 't' }), /Could not resolve to a User/);
  } finally {
    restore();
  }
});

test('normalizeProfile skips organizations the token could not read', () => {
  const profile = normalizeProfile({ user: { login: 'dev', organizations: { nodes: [null, { login: 'acme', name: null }] } } });
  assert.deepEqual(profile.organizations.map((o) => o.name), ['acme']);
});
