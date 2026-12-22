export const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** '2026-12-05' -> '5 DEC'. Reads the string, so the server's time zone cannot shift the day. */
export function shortDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return match ? `${Number(match[3])} ${MONTHS[Number(match[2]) - 1]}` : '';
}

const busiest = (days) => days.reduce((best, day) => (day.count > (best?.count || 0) ? day : best), null);
const sum = (days) => days.reduce((total, day) => total + day.count, 0);

/**
 * Everything the animated signature layouts read from the stats payload, worked out once so that
 * every layout states the same numbers. `peak` is null when there are no contributions at all.
 */
export function signatureFacts(data, options = {}) {
  const login = String(data?.login || options.username || '');
  const fullName = String(options.name || data?.name || login || 'Developer');

  const weeks = (Array.isArray(data?.weeks) ? data.weeks : []).map((week, w) => {
    const days = (week?.contributionDays || []).map((day, d) => ({
      date: day?.date || '',
      count: day?.contributionCount || 0,
      week: w,
      weekday: day?.weekday ?? d,
    }));
    return { index: w, days, total: sum(days) };
  });
  const days = weeks.flatMap((week) => week.days);
  days.forEach((day, i) => { day.index = i; });

  const byMonth = new Map();
  for (const day of days) {
    const key = day.date.slice(0, 7);
    if (!byMonth.has(key)) byMonth.set(key, []);
    byMonth.get(key).push(day);
  }
  const months = [...byMonth].map(([key, monthDays]) => ({
    key,
    label: MONTHS[Number(key.slice(5, 7)) - 1] || '',
    year: key.slice(0, 4),
    days: monthDays,
    total: sum(monthDays),
    activeDays: monthDays.filter((day) => day.count > 0).length,
    busiest: busiest(monthDays),
  }));

  const peak = busiest(days);
  const total = data?.totalContributions ?? sum(days);
  const first = months[0];
  const last = months[months.length - 1];

  return {
    login,
    fullName,
    name: fullName.toUpperCase(),
    role: String(options.role || 'Last 12 months on GitHub').toUpperCase(),
    title: `${fullName}, ${total} contributions in the last year`,
    weeks,
    days,
    months,
    total,
    commits: data?.totalCommits ?? 0,
    pullRequests: data?.yearPullRequests ?? data?.pullRequests ?? 0,
    issues: data?.yearIssues ?? data?.issues ?? 0,
    maxStreak: data?.maxStreak ?? 0,
    currentStreak: data?.currentStreak ?? 0,
    activeDays: days.filter((day) => day.count > 0).length,
    maxCount: Math.max(1, peak?.count || 0),
    peak: peak ? { ...peak, label: shortDate(peak.date) } : null,
    range: first && last ? `${first.label} ${first.year} TO ${last.label} ${last.year}` : '',
  };
}
