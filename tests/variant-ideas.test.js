import test from 'node:test';
import assert from 'node:assert/strict';
import * as cards from '../src/cards/index.js';
import { themes } from '../src/svg/theme.js';
import { calculateRank } from '../src/core/stats/rank.js';

/** Each variant turns real numbers into a scene. These tests check that the scene tells the truth. */
const NOW = '2026-12-19T00:00:00Z';
const render = (card, layout, data, options = {}) => cards[`${card}Card`].renderSvg(data, themes.dark, { username: 'octo', now: NOW, layout, ...options });
const words = (svg) => [...svg.matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1]);

/** 53 weeks ending 19 Dec 2026; `count(week, weekday)` gives each day. */
const weeks = (count) => Array.from({ length: 53 }, (_, w) => ({
  contributionDays: Array.from({ length: 7 }, (__, d) => ({ date: new Date(Date.UTC(2025, 11, 14) + (w * 7 + d) * 86400000).toISOString().slice(0, 10), weekday: d, contributionCount: count(w, d) })),
}));
const year = (count, extra = {}) => {
  const grid = weeks(count);
  return { login: 'octo', name: 'Octo Cat', weeks: grid, totalContributions: grid.flatMap((w) => w.contributionDays).reduce((s, d) => s + d.contributionCount, 0), totalCommits: 900, pullRequests: 40, issues: 12, maxStreak: 21, ...extra };
};
const busy = year((w, d) => (w === 30 && d === 3 ? 50 : d < 5 ? 2 : 0));

test('vinyl presses one notch per active day and flags the real peak', () => {
  const svg = render('activity', 'vinyl', busy);
  const notches = (svg.match(/A\d+(\.\d+)? \d+(\.\d+)? 0 0 1 /g) || []).length;
  assert.ok(notches >= 53 * 5, `${notches} notches for ${53 * 5} active days`);
  assert.ok(words(svg).includes('PEAK: 50 ON 15 JUL'));
});

test('hanabi fires one rocket per month with commits and saves the biggest for last', () => {
  const svg = render('activity', 'hanabi', busy);
  const bursts = [...svg.matchAll(/@keyframes hb-b(\d+)\{[^}]*\}([\d.]+)%/g)].map((m) => [Number(m[1]), Number(m[2])]);
  assert.equal(bursts.length, 12);
  const finale = bursts.sort((a, b) => b[1] - a[1])[0][0];
  assert.match(words(svg).join('|'), /JUL: \d+/);
  assert.equal(finale, 6, 'July is the seventh of the twelve months shown');
});

test('windows lights only the hours with commits and seats the cat at the busiest', () => {
  const commitDates = ['2026-12-01T15:10:00Z', '2026-12-08T15:40:00Z', '2026-12-02T09:00:00Z'];
  const svg = render('clock', 'windows', { login: 'octo', commitDates }, { tz: 'UTC' });
  assert.equal((svg.match(/<g class="ws-h\d+">/g) || []).length, 2, 'two hours have commits');
  assert.ok(words(svg).includes('Busiest window: 2 commits, TUE 3 PM'));
  assert.ok(words(render('clock', 'windows', { login: 'octo', commitDates }, { tz: '+13' })).includes('Busiest window: 2 commits, WED 4 AM'), 'follows tz');
});

const languages = [['JavaScript', 50], ['Swift', 30], ['Go', 12], ['CSS', 4], ['HTML', 2], ['Shell', 1], ['C', 1]].map(([name, percentage]) => ({ name, percentage, size: percentage * 1000, color: '#336699', repos: [] }));

test('pour fills the glass in proportion and folds the rest into one layer', () => {
  const svg = render('languages', 'pour', { languages });
  const depth = [...svg.matchAll(/<g class="pr-l\d"><rect x="\d+" y="[\d.]+" width="\d+" height="([\d.]+)"/g)].map((m) => Number(m[1]));
  assert.equal(depth.length, 6);
  assert.ok(Math.abs(depth[0] / depth[1] - 50 / 30) < 0.05, `JavaScript to Swift is ${depth[0] / depth[1]}`);
  assert.ok(words(svg).includes('2 MORE'));
  assert.ok(!words(render('languages', 'pour', { languages }, { hide: 'swift' })).includes('SWIFT'), 'hide works');
});

test('shelf makes thicker books for bigger languages', () => {
  const svg = render('languages', 'shelf', { languages });
  const widths = [...svg.matchAll(/<rect y="-\d+" width="(\d+)" height="\d+" rx="3" fill="#336699"/g)].map((m) => Number(m[1]));
  assert.equal(widths.length, 7);
  assert.deepEqual(widths, [...widths].sort((a, b) => b - a));
  assert.ok(words(svg).includes('50%'));
});

const repo = (name, stars, extra = {}) => ({ name, stargazerCount: stars, forkCount: 0, primaryLanguage: { name: 'Go', color: '#00ADD8' }, ...extra });

test('marquee and vending never show a private repository', () => {
  const data = { repos: [repo('open-one', 1), repo('hush-hush', 9, { isPrivate: true }), repo('open-two', 3)] };
  for (const layout of ['marquee', 'vending']) assert.doesNotMatch(render('repos', layout, data), /hush/i, layout);
  assert.match(words(render('repos', 'marquee', data)).join('|'), /Go {2}\/ {2}1 star\|/);
});

test('vending drops the most starred repository', () => {
  const svg = render('repos', 'vending', { repos: [repo('alpha', 1), repo('bravo', 8), repo('charlie', 3)] });
  const dropped = /<g class="vm-drop">([\s\S]*?)<\/text>/.exec(svg)[1];
  assert.match(dropped, /BRAVO/);
});

test('trading prints the same rank as the stats card, as a rarity', () => {
  const svg = render('stats', 'trading', busy);
  const shown = words(svg);
  assert.ok(['LEGENDARY', 'ULTRA RARE', 'RARE', 'UNCOMMON', 'COMMON'].some((r) => shown.includes(r)));
  assert.ok(shown.includes(calculateRank(busy).level), 'prints the computed rank');
  assert.ok(shown.includes('900') && shown.includes('21'));
  const bars = [...svg.matchAll(/class="tc-m\d" y="\d+" width="([\d.]+)"/g)].map((m) => Number(m[1]));
  assert.ok(bars.every((w) => w > 0 && w <= 400));
});

test('slots stop on the real total, digit by digit', () => {
  const svg = render('stats', 'slots', busy);
  const total = String(busy.totalContributions).padStart(4, '*');
  const rows = [...svg.matchAll(/\.sl-r\d+\{transform:translateY\((-?[\d.]+)px\)/g)].map((m) => Math.round(-Number(m[1]) / 150));
  assert.equal(rows.map((row) => (row === 0 ? '*' : String(row - 1))).join(''), total);
});

test('fight bill scores each row by the bigger number', () => {
  assert.ok(words(render('stats', 'fightbill', busy)).some((w) => w.startsWith('WINS')));
  const quiet = year((w, d) => (w === 5 && d === 1 ? 1 : 0), { maxStreak: 1 });
  const shown = words(render('stats', 'fightbill', quiet));
  assert.ok(shown.includes('1') && shown.includes('370') && shown.includes('WINS A ROUND'), shown.join('|'));
  assert.ok(words(render('stats', 'fightbill', year(() => 0, { maxStreak: 0 }))).includes('FIGHT POSTPONED'));
});

test('passport stamps only what was earned', () => {
  const stamps = (data) => (render('profile', 'passport', data).match(/<g class="pp-s\d+"/g) || []).length;
  assert.equal(stamps({ login: 'octo', name: 'Octo', repositories: 0, totalStars: 0, followers: 0 }), 0);
  assert.equal(stamps({ login: 'octo', name: 'Octo', repositories: 4, totalStars: 2, followers: 0, topLanguages: [{ name: 'Go' }] }), 3);
});

test('passport only embeds inline pictures', () => {
  assert.doesNotMatch(render('profile', 'passport', { login: 'octo', avatarUrl: 'https://example.com/a.png' }), /<image/);
  assert.match(render('profile', 'passport', { login: 'octo', avatarBase64: 'data:image/png;base64,iVBORw0KGgo=' }), /<image href="data:image\/png/);
});

test('train pulls one carriage per language plus the repositories', () => {
  const svg = render('terminal', 'train', { login: 'octo', repositories: 7, topLanguages: [{ name: 'Go', percentage: 60, color: '#00ADD8' }, { name: 'C', percentage: 40, color: '#555555' }], calendar: { totalContributions: 10, weeks: [] } });
  const shown = words(svg);
  assert.ok(shown.includes('GO') && shown.includes('60%') && shown.includes('7 REPOS'));
});

test('metro stops once per month with commits and meets at the busiest month', () => {
  const line = (name, dates) => ({ name, commitCount: dates.length, commitDates: dates.map((d) => `${d}T08:00:00Z`), language: { color: '#336699' } });
  const data = { login: 'octo', repos: [line('north', ['2026-02-03', '2026-02-04', '2026-06-01', '2026-09-09']), line('south', ['2026-06-11', '2026-10-01']), { ...line('secret', ['2026-06-02']), isPrivate: true }] };
  const svg = render('trace', 'metro', data);
  assert.ok(words(svg).includes('JUN CENTRAL'));
  assert.equal((svg.match(/<circle [^>]*stroke-width="4"\/>/g) || []).length, 3, 'Feb and Sep on one line, Oct on the other');
  assert.doesNotMatch(svg, /secret/);
});

test('gazette puts the real total in the headline and prints one column per month', () => {
  const svg = render('stats', 'gazette', busy);
  const said = words(svg);
  assert.ok(said.includes(`OCTO SHIPS ${busy.totalContributions.toLocaleString('en-US')}`));
  assert.ok(said.some((w) => w.includes('Busiest day: 50 on 15 JUL')));
  assert.equal((svg.match(/<g class="gz-c\d+"/g) || []).length, 12);
  assert.ok(said.includes(calculateRank(busy).level), 'the grade is the rank');
});

test('elements numbers languages by share and never rounds one down to nothing', () => {
  const languages = [{ name: 'TypeScript', percentage: 70, color: '#3178c6' }, { name: 'C#', percentage: 29.96, color: '#178600' }, { name: 'Dockerfile', percentage: 0.04, color: '#384d54' }];
  const said = words(render('languages', 'elements', { languages }));
  for (const w of ['Ts', 'C#', 'Dk', '70%', '30%']) assert.ok(said.includes(w), w);
  assert.ok(!said.includes('0%'));
  assert.ok(said.some((w) => /^(<|&lt;)0\.1%$/.test(w)));
});

test('sundial parks on the peak hour, as the sun by day and the moon by night', () => {
  const at = (hour) => render('clock', 'sundial', { login: 'octo', commitDates: Array(4).fill(`2026-12-01T${hour}:10:00Z`) }, { tz: 'UTC' });
  const [noon, night] = [at('12'), at('22')];
  assert.ok(noon.includes('.sd-orb{transform:rotate(187.5deg)') && words(noon).includes('12:00'));
  assert.ok(noon.includes('.sd-sun{opacity:1') && noon.includes('.sd-moon{opacity:0'));
  assert.ok(night.includes('.sd-sun{opacity:0') && night.includes('.sd-moon{opacity:1'));
});

test('garden grows one plant per active week and one sunflower', () => {
  const data = year((w) => (w === 30 ? 9 : w % 4 ? 2 : 0));
  const svg = render('activity', 'garden', data);
  const active = data.weeks.filter((w) => w.contributionDays.some((d) => d.contributionCount)).length;
  assert.equal((svg.match(/<g class="gd-p\d+"/g) || []).length, active);
  assert.equal((svg.match(/fill="#FFC400"><ellipse/g) || []).length, 1);
  assert.ok(words(svg).includes('Best week, the sunflower: 63'));
});

test('nights lights, cranes and commits come from the repositories', () => {
  const repo = (name, extra) => ({ name, createdAt: '2025-01-01T00:00:00Z', pushedAt: '2025-02-01T00:00:00Z', commits: 100, stars: 0, openPrs: 0, language: null, ...extra });
  const svg = render('city', 'nights', { login: 'octo', name: 'Octo Cat', repos: [repo('a', { pushedAt: '2026-12-18T00:00:00Z', openPrs: 2 }), repo('b', { commits: 5 }), repo('c')] });
  const said = words(svg).join('|');
  assert.match(said, /205 commits across 3 buildings/);
  assert.match(said, /1 lit: pushed this week {3}1 with a crane/);
  assert.equal((svg.match(/class="nt-crane"/g) || []).length, 1);
});

test('the profile cards keep their numbers in the poster face', () => {
  const hud = render('stats', 'hud', busy);
  assert.ok(hud.includes('BEST WEEK 58'));
  const ring = render('activity', 'radial', busy);
  assert.equal((ring.match(/class="yr-ping"/g) || []).length, 1, 'one beacon, on the busiest day');
  const quiet = render('activity', 'radial', year(() => 0));
  assert.ok(!quiet.includes('class="yr-ping"'));
  for (const svg of [hud, ring]) assert.ok(svg.includes('@font-face') && /prefers-reduced-motion/.test(svg));
});
