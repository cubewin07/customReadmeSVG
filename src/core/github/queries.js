/**
 * GitHub GraphQL API Queries
 * Production queries for profile, languages, repos, and stats card plugins.
 */

/**
 * PROFILE_QUERY
 * Fetches user profile metadata, follower/following counts, repository total count, location, bio, website, company, and status.
 */
export const PROFILE_QUERY = `
  query GetUserProfile($login: String!) {
    user(login: $login) {
      login
      name
      bio
      avatarUrl
      url
      followers {
        totalCount
      }
      following {
        totalCount
      }
      repositories(ownerAffiliations: [OWNER], privacy: PUBLIC, first: 100) {
        totalCount
        nodes {
          stargazerCount
        }
      }
      createdAt
      location
      websiteUrl
      company
      isHireable
      status {
        emoji
        message
      }
      organizations(first: 4) {
        nodes {
          name
          avatarUrl
          login
        }
      }
      topRepo: repositories(
        ownerAffiliations: [OWNER]
        privacy: PUBLIC
        isFork: false
        orderBy: { field: STARGAZERS, direction: DESC }
        first: 1
      ) {
        nodes {
          name
          stargazerCount
          primaryLanguage {
            name
            color
          }
        }
      }
      topLanguages: repositories(
        ownerAffiliations: [OWNER]
        privacy: PUBLIC
        isFork: false
        orderBy: { field: PUSHED_AT, direction: DESC }
        first: 100
      ) {
        nodes {
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              contributionCount
              date
              weekday
            }
          }
        }
      }
    }
    rateLimit {
      limit
      cost
      remaining
      resetAt
    }
  }
`;

/**
 * PROFILE_QUERY without organizations. Reading organizations needs the read:org scope, and GitHub
 * rejects the whole query (no data at all) when the token lacks it, so the client retries with this.
 */
export const PROFILE_QUERY_WITHOUT_ORGS = PROFILE_QUERY.replace(`
      organizations(first: 4) {
        nodes {
          name
          avatarUrl
          login
        }
      }
`, '\n');

/**
 * LANGUAGES_QUERY
 * Fetches owned non-fork repositories (first 100) and top 10 language byte sizes per repository.
 * Includes pageInfo for future pagination support.
 */
export const LANGUAGES_QUERY = `
  query GetUserLanguages($login: String!, $firstRepos: Int = 100, $after: String) {
    user(login: $login) {
      repositories(
        ownerAffiliations: [OWNER]
        isFork: false
        orderBy: { field: PUSHED_AT, direction: DESC }
        first: $firstRepos
        after: $after
      ) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          name
          isPrivate
          pushedAt
          languages(first: 20, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
    }
    rateLimit {
      limit
      cost
      remaining
      resetAt
    }
  }
`;

/**
 * REPOS_QUERY
 * Fetches top public, non-fork repositories owned by the user with topics, releases,
 * watchers, languages, and commit history for rich variant displays.
 */
export const REPOS_QUERY = `
  query GetUserTopRepos($login: String!, $first: Int = 10) {
    user(login: $login) {
      repositories(
        ownerAffiliations: [OWNER]
        privacy: PUBLIC
        isFork: false
        orderBy: { field: STARGAZERS, direction: DESC }
        first: $first
      ) {
        nodes {
          name
          description
          url
          stargazerCount
          forkCount
          pushedAt
          updatedAt
          primaryLanguage {
            name
            color
          }
          repositoryTopics(first: 3) {
            nodes {
              topic {
                name
              }
            }
          }
          licenseInfo {
            spdxId
          }
          latestRelease {
            tagName
          }
          watchers {
            totalCount
          }
          languages(first: 5, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
          defaultBranchRef {
            target {
              ... on Commit {
                history(first: 8) {
                  nodes {
                    message
                    committedDate
                    abbreviatedOid
                  }
                }
              }
            }
          }
        }
      }
    }
    rateLimit {
      limit
      cost
      remaining
      resetAt
    }
  }
`;

/**
 * STATS_QUERY
 * Fetches followers count, public repository count + stargazer/fork counts (first 100 nodes),
 * and contribution breakdown via contributionsCollection.
 */
export const STATS_QUERY = `
  query GetUserStats($login: String!, $from: DateTime, $to: DateTime) {
    user(login: $login) {
      name
      login
      followers {
        totalCount
      }
      pullRequests(states: [OPEN, CLOSED, MERGED]) {
        totalCount
      }
      issues(states: [OPEN, CLOSED]) {
        totalCount
      }
      repositories(ownerAffiliations: [OWNER], privacy: PUBLIC, first: 100) {
        totalCount
        nodes {
          stargazerCount
          forkCount
        }
      }
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalIssueContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              contributionCount
              date
              weekday
            }
          }
        }
      }
    }
    rateLimit {
      limit
      cost
      remaining
      resetAt
    }
  }
`;

/**
 * DEVELOPER_QUERY
 * Comprehensive query for the animated Developer Showcase card.
 * Fetches user profile, pinned items, top repositories with sparklines,
 * latest commit message, and full contribution calendar for runner and voxel city acts.
 */
export const DEVELOPER_QUERY = `
  query GetDeveloperData($login: String!) {
    user(login: $login) {
      name
      login
      createdAt
      bio
      location
      company
      status {
        emoji
        message
      }
      followers {
        totalCount
      }
      repositories(ownerAffiliations: [OWNER], privacy: PUBLIC, first: 100) {
        totalCount
        nodes {
          stargazerCount
          forkCount
          isFork
          primaryLanguage {
            name
            color
          }
          languages(first: 4, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
      pinnedItems(first: 6, types: [REPOSITORY]) {
        nodes {
          ... on Repository {
            name
            description
            stargazerCount
            primaryLanguage {
              name
              color
            }
            languages(first: 5, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node {
                  name
                  color
                }
              }
            }
            defaultBranchRef {
              target {
                ... on Commit {
                  history(first: 8) {
                    nodes {
                      message
                      committedDate
                      abbreviatedOid
                    }
                  }
                }
              }
            }
          }
        }
      }
      topRepos: repositories(
        ownerAffiliations: [OWNER]
        privacy: PUBLIC
        isFork: false
        orderBy: { field: STARGAZERS, direction: DESC }
        first: 6
      ) {
        nodes {
          name
          description
          stargazerCount
          primaryLanguage {
            name
            color
          }
          languages(first: 5, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
          defaultBranchRef {
            target {
              ... on Commit {
                history(first: 8) {
                  nodes {
                    message
                    committedDate
                    abbreviatedOid
                  }
                }
              }
            }
          }
        }
      }
      contributionsCollection {
        totalCommitContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              contributionCount
              date
              weekday
            }
          }
        }
      }
    }
    rateLimit {
      limit
      cost
      remaining
      resetAt
    }
  }
`;

/** The node id that TRACE_QUERY and TRACE_HISTORY_QUERY filter commits by. */
export const USER_ID_QUERY = `
  query GetUserId($login: String!) {
    user(login: $login) {
      id
    }
  }
`;

/**
 * TRACE_QUERY
 * Fetches recently pushed public, non-fork repositories with the timestamps of the owner's own
 * commits for the last year. Other people's commits are left out: on a popular repository they
 * would say more about its contributors than about whose card this is. Private repositories are excluded because their names appear on the card.
 */
export const TRACE_QUERY = `
  query GetUserTrace($login: String!, $author: ID!, $since: GitTimestamp!, $first: Int = 20) {
    user(login: $login) {
      login
      name
      repositories(
        ownerAffiliations: [OWNER]
        privacy: PUBLIC
        isFork: false
        orderBy: { field: PUSHED_AT, direction: DESC }
        first: $first
      ) {
        nodes {
          name
          pushedAt
          primaryLanguage {
            name
            color
          }
          defaultBranchRef {
            target {
              ... on Commit {
                history(first: 100, since: $since, author: { id: $author }) {
                  totalCount
                  pageInfo {
                    hasNextPage
                    endCursor
                  }
                  nodes {
                    committedDate
                  }
                }
              }
            }
          }
        }
      }
    }
    rateLimit {
      limit
      cost
      remaining
      resetAt
    }
  }
`;

/**
 * TRACE_HISTORY_QUERY
 * Pages through one repository's commit timestamps for repositories with over 100 commits.
 */
export const TRACE_HISTORY_QUERY = `
  query GetRepoCommitDates($owner: String!, $name: String!, $author: ID!, $since: GitTimestamp!, $after: String) {
    repository(owner: $owner, name: $name) {
      defaultBranchRef {
        target {
          ... on Commit {
            history(first: 100, since: $since, after: $after, author: { id: $author }) {
              pageInfo {
                hasNextPage
                endCursor
              }
              nodes {
                committedDate
              }
            }
          }
        }
      }
    }
  }
`;

/**
 * CITY_QUERY
 * Fetches the owner's public, non-fork repositories with the facts the repo city draws:
 * all-time commits on the default branch, open pull requests, stars, language and dates.
 * Private repositories are excluded because their names appear on the card.
 */
export const CITY_QUERY = `
  query GetUserCity($login: String!, $first: Int = 60) {
    user(login: $login) {
      login
      name
      repositories(
        ownerAffiliations: [OWNER]
        privacy: PUBLIC
        isFork: false
        orderBy: { field: PUSHED_AT, direction: DESC }
        first: $first
      ) {
        totalCount
        nodes {
          name
          createdAt
          pushedAt
          stargazerCount
          primaryLanguage {
            name
            color
          }
          pullRequests(states: OPEN) {
            totalCount
          }
          defaultBranchRef {
            target {
              ... on Commit {
                history {
                  totalCount
                }
              }
            }
          }
        }
      }
    }
    rateLimit {
      limit
      cost
      remaining
      resetAt
    }
  }
`;
