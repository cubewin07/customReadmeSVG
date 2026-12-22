import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeStats } from '../src/core/github/normalize.js';
import { statsCard } from '../src/cards/stats/index.js';
import { themes } from '../src/svg/theme.js';

test('normalizeStats returns real 0 streak without fabricating 3 and 14 days', () => {
  const rawData = {
    user: {
      login: 'zerouser',
      name: 'Zero Streak User',
      followers: { totalCount: 5 },
      repositories: {
        totalCount: 2,
        nodes: [{ stargazerCount: 1, forkCount: 0 }],
      },
      contributionsCollection: {
        totalCommitContributions: 0,
        totalPullRequestContributions: 0,
        totalIssueContributions: 0,
        totalPullRequestReviewContributions: 0,
        restrictedContributionsCount: 0,
        contributionCalendar: {
          totalContributions: 0,
          weeks: [
            {
              contributionDays: [
                { contributionCount: 0, date: '2026-09-20' },
                { contributionCount: 0, date: '2026-09-21' },
              ],
            },
          ],
        },
      },
      createdAt: '2026-01-01T00:00:00Z',
    },
  };

  const normalized = normalizeStats(rawData);
  assert.equal(normalized.currentStreak, 0, 'currentStreak must be 0, not fabricated 3');
  assert.equal(normalized.maxStreak, 0, 'maxStreak must be 0, not fabricated 14');

  // Test SVG rendering with 0 streak
  const svg = statsCard.renderSvg(normalized, themes.dark, { layout: 'hero', username: 'zerouser' });
  assert.ok(!svg.includes('3 Days'), 'Must not render fabricated 3 Days');
  assert.ok(!svg.includes('14 Days'), 'Must not render fabricated 14 Days');
});

test('normalizeStats keeps all-time and yearly pull requests apart, and trusts a calendar of zero', () => {
  const user = (calendarTotal) => ({
    login: 'octo', name: 'Octo',
    followers: { totalCount: 0 },
    pullRequests: { totalCount: 90 },
    issues: { totalCount: 40 },
    repositories: { totalCount: 0, nodes: [] },
    contributionsCollection: {
      totalCommitContributions: 0, restrictedContributionsCount: 0, totalPullRequestContributions: 7, totalIssueContributions: 0, totalPullRequestReviewContributions: 0,
      contributionCalendar: { totalContributions: calendarTotal, weeks: [] },
    },
  });
  const stats = normalizeStats({ user: user(0) });
  assert.equal(stats.pullRequests, 90);
  assert.equal(stats.yearPullRequests, 7);
  assert.equal(stats.yearIssues, 0);
  assert.equal(stats.totalContributions, 0);
});
