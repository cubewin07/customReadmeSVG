import { graphql } from './client.js';
import { USER_ID_QUERY } from './queries.js';

const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

/** GitHub filters commit history by node id, not by login. Ids never change, so this is kept for a month. */
export async function fetchAuthorId(username, options = {}) {
  const data = await graphql(USER_ID_QUERY, { login: username }, { ...options, cacheKey: `gh:id:${username}`, ttlMs: MONTH_MS });
  if (!data?.user) throw new Error(`User "${username}" not found.`);
  return data.user.id;
}
