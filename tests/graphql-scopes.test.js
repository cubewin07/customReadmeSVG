import test from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';
import { graphql } from '../src/core/github/client.js';
import { normalizeProfile } from '../src/core/github/normalize.js';
import { PROFILE_QUERY, PROFILE_QUERY_WITHOUT_ORGS } from '../src/core/github/queries.js';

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

test('graphql retries with the fallback query when GitHub rejects the whole query for scopes', async () => {
  const original = axios.post;
  const queries = [];
  axios.post = async (_url, body) => {
    queries.push(body.query);
    if (queries.length === 1) {
      return { data: { data: null, errors: [{ type: 'INSUFFICIENT_SCOPES', message: "The 'name' field requires one of the following scopes: ['read:org']" }] } };
    }
    return { data: { data: { user: { login: 'dev' } } } };
  };
  try {
    const data = await graphql('query full', { login: 'dev' }, { token: 't', fallbackQuery: 'query lean' });
    assert.equal(data.user.login, 'dev');
    assert.deepEqual(queries, ['query full', 'query lean']);
  } finally {
    axios.post = original;
  }
});

test('graphql does not loop when the fallback query is also rejected for scopes', async () => {
  const original = axios.post;
  let calls = 0;
  axios.post = async () => {
    calls += 1;
    return { data: { data: null, errors: [{ type: 'INSUFFICIENT_SCOPES', message: 'needs read:org' }] } };
  };
  try {
    await assert.rejects(graphql('query full', {}, { token: 't', fallbackQuery: 'query lean' }), /needs read:org/);
    assert.equal(calls, 2);
  } finally {
    axios.post = original;
  }
});

test('PROFILE_QUERY_WITHOUT_ORGS is PROFILE_QUERY minus organizations', () => {
  assert.match(PROFILE_QUERY, /organizations\(first: 4\)/);
  assert.doesNotMatch(PROFILE_QUERY_WITHOUT_ORGS, /organizations/);
  assert.match(PROFILE_QUERY_WITHOUT_ORGS, /topLanguages: repositories/);
});
