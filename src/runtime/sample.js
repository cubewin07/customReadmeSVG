/**
 * A made-up account, served at /_sample/:card, for showing the cards to someone who has not typed
 * their username yet. GitHub usernames cannot contain an underscore, so the path is never a real person.
 * It is shaped like GitHub's own response, so the cards draw it with the same code as anyone else.
 */
export const SAMPLE_USER = '_sample';
const LOGIN = 'yourname';

const DAY_MS = 86400000;
const LANGS = {
  TypeScript: '#3178c6', Python: '#3572A5', Rust: '#dea584', Go: '#00ADD8', CSS: '#663399', Shell: '#89e051', HTML: '#e34c26', Ruby: '#701516',
};

/** Repeatable noise in 0..1, so the sample looks the same on every request. */
const noise = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// name, about, stars, forks, commits in the year, days since the last push, age in days, bytes by language, last commit
const REPOS = [
  ['paper-lanterns', 'Tiny festival lights for your terminal', 412, 38, 268, 1, 900, { TypeScript: 310000, CSS: 42000 }, 'Let lanterns drift on resize'],
  ['tide-table', 'Tide times for any beach, offline', 187, 21, 174, 3, 620, { Python: 224000, HTML: 18000 }, 'Handle beaches with two high tides'],
  ['tinyqueue', 'A job queue in 200 lines', 96, 9, 121, 6, 410, { Rust: 138000, Shell: 9000 }, 'Retry with jitter'],
  ['night-bus', 'Which bus still runs at this hour', 54, 4, 88, 19, 300, { TypeScript: 96000, HTML: 12000 }, 'Show the last stop served'],
  ['breadlog', 'Sourdough notes that remind you to feed it', 23, 2, 57, 41, 780, { Go: 74000, CSS: 11000 }, 'Remind twice before giving up'],
  ['dotfiles', 'My setup, one script', 11, 1, 34, 12, 1500, { Shell: 31000 }, 'Trim the prompt'],
  ['pixel-garden', 'Plants that grow when you commit', 8, 0, 29, 96, 520, { Ruby: 47000, HTML: 9000 }, 'Water on weekends too'],
  ['hello-maps', 'Learning to draw coastlines', 2, 0, 12, 210, 240, { Python: 22000 }, 'First coastline'],
];

function repoNodes(now) {
  const ago = (days) => new Date(now - days * DAY_MS).toISOString();
  return REPOS.map(([name, description, stars, forks, commits, pushed, age, bytes, message], r) => {
    const edges = Object.entries(bytes).map(([lang, size]) => ({ size, node: { name: lang, color: LANGS[lang] } }));
    const span = Math.min(330, age) - pushed;
    const nodes = Array.from({ length: Math.min(100, commits) }, (_, i) => {
      // Mostly evenings, with some mornings, and later work bunched towards the last push.
      const day = new Date(now - (pushed + span * (i / Math.min(100, commits)) ** 1.35) * DAY_MS);
      const hour = noise(r * 97 + i) < 0.3 ? 9 + Math.floor(noise(i + r) * 4) : 18 + Math.floor(noise(i * 3 + r) * 5);
      day.setUTCHours(hour, Math.floor(noise(i * 7 + r) * 60), 0, 0);
      return { committedDate: new Date(Math.min(day.getTime(), now)).toISOString(), message, abbreviatedOid: Math.floor(noise(r + i * 13) * 0xfffffff).toString(16).padStart(7, '0') };
    });
    return {
      name, description, url: 'https://github.com', isPrivate: false, isFork: false,
      stargazerCount: stars, forkCount: forks, createdAt: ago(age), pushedAt: ago(pushed), updatedAt: ago(pushed),
      primaryLanguage: edges[0].node, languages: { edges }, repositoryTopics: { nodes: [] }, latestRelease: null, licenseInfo: null,
      watchers: { totalCount: Math.round(stars / 20) }, pullRequests: { totalCount: r % 3 === 1 ? 2 : 0 },
      defaultBranchRef: { target: { history: { totalCount: commits, pageInfo: { hasNextPage: false, endCursor: null }, nodes } } },
    };
  });
}

/** 53 weeks up to `now`: busier midweek, two busy stretches, and a few holidays. */
function calendarWeeks(now) {
  const end = Math.floor(now / DAY_MS);
  const today = new Date(now).getUTCDay();
  const start = end - today - 52 * 7;
  const byWeekday = [0.45, 1, 1.25, 1.2, 1.1, 0.8, 0.5];
  return Array.from({ length: 53 }, (_, w) => ({
    contributionDays: Array.from({ length: w === 52 ? today + 1 : 7 }, (__, d) => {
      const swell = 1 + 1.1 * Math.exp(-(((w - 17) / 5) ** 2)) + 1.7 * Math.exp(-(((w - 41) / 4) ** 2));
      const holiday = w === 9 || w === 28 || w === 29;
      const rest = holiday || noise(w * 7 + d) < (d % 6 === 0 ? 0.42 : 0.12);
      const inStreak = w >= 38 && w <= 43;
      const count = rest && !inStreak ? 0 : Math.max(1, Math.round(byWeekday[d] * swell * (1.5 + noise(w * 13 + d * 5) * 5)));
      return { contributionCount: count, weekday: d, date: new Date((start + w * 7 + d) * DAY_MS).toISOString().slice(0, 10) };
    }),
  }));
}

export function sampleAccount(now = Date.now()) {
  const nodes = repoNodes(now);
  const repositories = { totalCount: nodes.length, pageInfo: { hasNextPage: false, endCursor: null }, nodes };
  const weeks = calendarWeeks(now);
  const total = weeks.flatMap((w) => w.contributionDays).reduce((sum, d) => sum + d.contributionCount, 0);
  const pulls = Math.round(total * 0.09);
  const reviews = Math.round(total * 0.05);
  const issues = Math.round(total * 0.03);
  return {
    user: {
      login: LOGIN, name: 'Yourname', bio: 'Your bio goes here.', avatarUrl: '', url: 'https://github.com',
      createdAt: new Date(now - 1500 * DAY_MS).toISOString(), location: 'Your city', websiteUrl: null, company: null, isHireable: false, status: null,
      followers: { totalCount: 128 }, following: { totalCount: 64 },
      pullRequests: { totalCount: pulls }, issues: { totalCount: issues },
      organizations: { nodes: [] }, pinnedItems: { nodes: [] },
      repositories, topRepos: repositories, topRepo: { nodes: nodes.slice(0, 1) }, topLanguages: { nodes },
      contributionsCollection: {
        totalCommitContributions: total - pulls - reviews - issues, totalPullRequestContributions: pulls,
        totalPullRequestReviewContributions: reviews, totalIssueContributions: issues, restrictedContributionsCount: 0,
        contributionCalendar: { totalContributions: total, weeks },
      },
    },
  };
}

/** Every card asks its cache before it asks GitHub. This one always has an answer: the sample. */
export function sampleCache() {
  const account = sampleAccount();
  return { has: () => true, get: () => account, set() {}, getStale: () => account };
}

export const sampleLogin = LOGIN;
