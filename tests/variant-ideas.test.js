import test from 'node:test';
import assert from 'node:assert/strict';
import * as cards from '../src/cards/index.js';
import { themes } from '../src/svg/theme.js';
import { MOCK_DATA } from '../tooling/scripts/snapshot_cards.js';
import { DESIGNS, SCENES } from '../src/site/catalog.js';
import { settle } from '../src/cards/activity/dominoes.js';
import { bill } from '../src/cards/languages/festival.js';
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

const repo = (name, stars, extra = {}) => ({ name, stargazerCount: stars, forkCount: 0, primaryLanguage: { name: 'Go', color: '#00ADD8' }, ...extra });

test('marquee and claw never show a private repository', () => {
  const data = { repos: [repo('open-one', 1), repo('hush-hush', 9, { isPrivate: true }), repo('open-two', 3)] };
  for (const layout of ['marquee', 'claw']) assert.doesNotMatch(render('repos', layout, data), /hush/i, layout);
  assert.match(words(render('repos', 'marquee', data)).join('|'), /Go {2}\/ {2}1 star\|/);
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

test('garden grows one plant per active week and one sunflower', () => {
  const data = year((w) => (w === 30 ? 9 : w % 4 ? 2 : 0));
  const svg = render('activity', 'garden', data);
  const active = data.weeks.filter((w) => w.contributionDays.some((d) => d.contributionCount)).length;
  assert.equal((svg.match(/<g class="gd-p\d+"/g) || []).length, active);
  assert.equal((svg.match(/fill="#FFC400"><ellipse/g) || []).length, 1);
  assert.ok(words(svg).includes('Best week, the sunflower: 63'));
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

test('aquarium sizes each fish by its share and counts the ones it leaves out', () => {
  const many = Array.from({ length: 12 }, (_, i) => ({ name: `Lang${i}`, percentage: 40 / (i + 1), color: '#336699' }));
  const svg = render('languages', 'aquarium', { languages: many });
  assert.equal((svg.match(/<g class="aq-x\d+"/g) || []).length, 10);
  const said = words(svg);
  assert.ok(said.includes('12 SPECIES OF CODE') && said.some((w) => w.endsWith('2 too small to see')), said.join('|'));
  assert.ok(said.includes('40%'));
});

test('planets put the oldest repository closest and mark only what is true of it', () => {
  const planet = (name, createdAt, extra) => ({ name, createdAt, pushedAt: '2025-02-01T00:00:00Z', commits: 100, stars: 0, openPrs: 0, language: null, ...extra });
  const svg = render('city', 'planets', { login: 'octo', name: 'Octo Cat', repos: [planet('young', '2026-01-01T00:00:00Z'), planet('elder', '2020-01-01T00:00:00Z', { stars: 3 }), planet('middle', '2023-01-01T00:00:00Z', { openPrs: 1 })] });
  const said = words(svg);
  assert.deepEqual(said.filter((w) => ['elder', 'middle', 'young'].includes(w)), ['elder', 'middle', 'young']);
  assert.ok(said.some((w) => w.includes('ring: starred') && w.includes('moon: open PR') && !w.includes('pulse')), said.join('|'));
  assert.equal((svg.match(/class="pl-moon"/g) || []).length, 1);
});

test('ducks finish in order of commits, name the margin and skip private repositories', () => {
  const duck = (name, n, extra) => ({ name, commitCount: n, commitDates: Array.from({ length: n }, (_, i) => `2026-${String(2 + (i % 9)).padStart(2, '0')}-03T08:00:00Z`), ...extra });
  const svg = render('trace', 'ducks', { login: 'octo', repos: [duck('slow', 4), duck('fast', 10), duck('secret', 90, { isPrivate: true })] });
  const said = words(svg);
  assert.ok(said.includes('fast wins by 6'), said.join('|'));
  const rest = [...svg.matchAll(/\.dk-r\d\{transform:translateX\(([\d.]+)px\)/g)].map((m) => Number(m[1]));
  assert.equal(rest.length, 2);
  assert.ok(Math.abs((rest[1] - 392) / (rest[0] - 392) - 0.4) < 0.01, 'distance follows commits');
  assert.doesNotMatch(svg, /secret/);
});

test('coaster flags the real peak and keeps the headline out of its way', () => {
  const late = render('activity', 'coaster', busy);
  assert.ok(words(late).includes('50 ON 15 JUL'));
  assert.doesNotMatch(late, /<text x="812"/);
  const early = render('activity', 'coaster', year((w, d) => (w === 4 && d === 3 ? 50 : 1)));
  assert.match(early, /<text x="812"[^>]*text-anchor="end"/);
});

test('wanted charges the real total and rewards the real stars', () => {
  const data = { login: 'octo', name: 'Octo Cat', totalStars: 7, topLanguages: [{ name: 'Go' }], calendar: { weeks: busy.weeks, totalContributions: busy.totalContributions, longestStreak: 5 } };
  const said = words(render('profile', 'wanted', data));
  assert.ok(said.includes(`${busy.totalContributions} CONTRIBUTIONS`), said.join('|'));
  assert.ok(said.includes('REWARD: 7 STARS') && said.includes('Go') && said.includes('5 days without rest'));
  assert.doesNotMatch(render('profile', 'wanted', { ...data, avatarUrl: 'https://example.com/a.png' }), /<image/);
});

test('the front page lists real layouts and takes the colour each one is painted on', () => {
  for (const { card, layout, bg } of SCENES) {
    assert.ok(DESIGNS.some((d) => d.card === card && d.layout === layout), `${card}:${layout} is in the catalog`);
    const svg = cards[`${card}Card`].renderSvg({ ...busy, repos: [], languages, commitDates: [], topLanguages: [] }, card === 'signature' ? themes.cobalt : undefined, { username: 'octo', now: NOW, layout });
    const first = /<rect[^>]*fill="(#[0-9a-f]{6})"/i.exec(svg)[1];
    assert.equal(first.toUpperCase(), bg, `${card}:${layout}`);
  }
});

test('burger stacks fillings by size and honours hide', () => {
  const svg = render('stack', 'burger', { login: 'octo', languages });
  const said = words(svg);
  assert.ok(said.includes('JavaScript') && said.includes('50%') && said.some((w) => w.includes('7 languages')), said.join('|'));
  const tops = [...svg.matchAll(/<g transform="translate\(0 ([\d.]+)\)"><g class="bg-l\d">/g)].map((m) => Number(m[1]));
  const thick = tops.map((y, i) => (i ? tops[i - 1] : 520) - y);
  assert.equal(thick.length, 7);
  assert.deepEqual(thick, [...thick].sort((a, b) => b - a), 'the biggest is at the bottom');
  assert.ok(!words(render('stack', 'burger', { login: 'octo', languages }, { hide: 'swift' })).includes('Swift'));
});

test('xylophone names the real peak weekday and gives it the longest bar', () => {
  const svg = render('rhythm', 'xylophone', year((w, d) => (d === 2 ? 6 : d === 0 ? 0 : 1)));
  assert.ok(words(svg).includes('TUESDAY HITS HARDEST') && words(svg).includes(String(6 * 53)));
  const bars = [...svg.matchAll(/width="90" height="(\d+)" rx="14" fill="#[0-9A-F]{6}"\/>/g)].map((m) => Number(m[1]));
  assert.equal(bars.length, 7);
  assert.equal(bars.indexOf(Math.max(...bars)), 2);
});

test('scarf knits one stitch per day and tags the peak', () => {
  const svg = render('pulse', 'scarf', busy);
  const stitches = [...svg.matchAll(/<g class="sf-c"[\s\S]*?<\/g>/g)].flatMap((m) => [...m[0].matchAll(/M[\d.]+ [\d.]+l/g)]).length;
  assert.equal(stitches, 53 * 7);
  assert.ok(words(svg).includes('371 STITCHES') && words(svg).includes('50 ON 15 JUL'));
});

test('claw picks the last repository pushed to and never a private one', () => {
  const data = { repos: [repo('older', 9, { pushedAt: '2026-01-01T00:00:00Z' }), repo('newest', 0, { pushedAt: '2026-12-01T00:00:00Z' }), repo('secret', 0, { pushedAt: '2026-12-10T00:00:00Z', isPrivate: true })] };
  const svg = render('repos', 'claw', data);
  assert.ok(words(svg).includes('NEWEST') && words(svg).includes('older'));
  assert.doesNotMatch(svg, /secret/i);
});

test('invaders shares forty ships by language and scores the real total', () => {
  const topLanguages = [{ name: 'Go', percentage: 70, color: '#00ADD8' }, { name: 'C', percentage: 29.8, color: '#DDDDDD' }, { name: 'Awk', percentage: 0.2, color: '#c30e9b' }];
  const svg = render('terminal', 'invaders', { login: 'octo', topLanguages, calendar: { totalContributions: 1234, longestStreak: 9 } });
  const ships = [/#00ADD8/g, /#DDDDDD/g].map((re) => ((/<g class="iv-f">([\s\S]*?)<g transform="translate\(580/.exec(svg)[1]).match(re) || []).length);
  assert.deepEqual(ships, [28, 11]);
  for (const w of ['1,234', '9 DAYS', '&lt;1%']) assert.ok(words(svg).includes(w), w);
});

test('figure packs the real top languages and flagship repository', () => {
  const said = words(render('dossier', 'figure', { login: 'octo', name: 'Octo Cat', createdAt: '2019-05-01T00:00:00Z', repositories: 7, totalStars: 1, topRepo: { name: 'hello' }, topLanguages: [{ name: 'Go' }, { name: 'C' }], calendar: { totalContributions: 1234, weeks: [] } }));
  for (const w of ['OCTO CAT', 'GO', 'C', 'hello', '1,234 PUSHES OF THE BUTTON', '7 repos, 1 star, made in 2019']) assert.ok(said.includes(w), `${w} in ${said.join('|')}`);
});

test('cereal lists the real counts and their share of the mix', () => {
  const said = words(render('receipt', 'cereal', { login: 'octo', name: 'Octo Cat', totalContributions: 1100, totalCommits: 900, pullRequests: 60, reviews: 37, issues: 3, maxStreak: 21 }));
  for (const w of ['1,100', '900', '90%', '6%', '4%', '&lt;1%', '21 days']) assert.ok(said.includes(w), `${w} in ${said.join('|')}`);
});

test('cuckoo sets the hands to the peak hour and stays in when there is none', () => {
  const at = (dates) => render('clock', 'cuckoo', { login: 'octo', commitDates: dates }, { tz: 'UTC' });
  const night = at(Array(4).fill('2026-12-01T22:10:00Z'));
  assert.ok(words(night).includes('10 PM') && words(night).includes('CUCKOO!'));
  assert.ok(night.includes('.ck-h{transform:rotate(300deg)'));
  assert.doesNotMatch(at([]), /class="ck-bird"/);
});

test('pianola plays one note per repository and active week, and no private ones', () => {
  const line = (name, dates, extra) => ({ name, commitCount: dates.length, commitDates: dates.map((d) => `${d}T08:00:00Z`), ...extra });
  const svg = render('trace', 'pianola', { login: 'octo', repos: [line('north', ['2026-02-03', '2026-02-04', '2026-06-01']), line('south', ['2026-10-01']), line('secret', ['2026-06-02'], { isPrivate: true })] });
  assert.equal((svg.match(/height="22" rx="7"/g) || []).length, 3, 'two weeks in the north, one in the south');
  assert.doesNotMatch(svg, /secret/);
});

test('islands run from oldest to newest, with one X on the most commits', () => {
  const isle = (name, createdAt, commits) => ({ name, createdAt, pushedAt: '2025-02-01T00:00:00Z', commits, stars: 0, openPrs: 0, language: null });
  const svg = render('city', 'islands', { login: 'octo', name: 'Octo Cat', repos: [isle('young', '2026-01-01T00:00:00Z', 5), isle('elder', '2020-01-01T00:00:00Z', 10), isle('middle', '2023-01-01T00:00:00Z', 90)] });
  const said = words(svg);
  assert.deepEqual(said.filter((w) => ['elder', 'middle', 'young'].includes(w)), ['elder', 'middle', 'young']);
  assert.equal((svg.match(/class="is-x"/g) || []).length, 1);
  assert.ok(svg.indexOf('class="is-x"') > svg.indexOf('>elder<') && svg.indexOf('class="is-x"') < svg.indexOf('>middle<'));
});

test('kaiju spares only the busiest week on its way there, and comes from the longer side', () => {
  const svg = render('activity', 'kaiju', busy);
  assert.ok(words(svg).includes('BEST WEEK: 58'), words(svg).join('|'));
  assert.doesNotMatch(svg, /class="kj-b30"/);
  assert.match(svg, /class="kj-b3"/);
  assert.doesNotMatch(svg, /class="kj-b50"/, 'weeks beyond the tower are never reached');
  assert.match(render('activity', 'kaiju', year((w, d) => (w === 4 && d === 3 ? 50 : 1))), /scale\(-1 1\)/);
});

test('pinball adds the four real counts up, one bumper at a time', () => {
  const said = words(render('stats', 'pinball', { ...busy, totalCommits: 900, pullRequests: 40, issues: 12, reviews: 5 }));
  const running = said.filter((w) => ['0', '900', '940', '952', '957'].includes(w));
  assert.deepEqual([...new Set(running)].sort((a, b) => a - b), ['0', '900', '940', '952', '957']);
  assert.ok(said.includes('+900') && said.includes('+5'));
});

test('sushi serves twenty plates by share, and the cat takes the top language', () => {
  const languages = [{ name: 'Go', percentage: 70, color: '#00ADD8' }, { name: 'C', percentage: 25, color: '#555555' }, { name: 'Zig', percentage: 5, color: '#EC915C' }];
  const svg = render('languages', 'sushi', { languages });
  assert.match(svg, /Go 70%, 14 plates; C 25%, 5 plates; Zig 5%, 1 plate</);
  assert.match(svg, /<g class="su-gone">.*?<text[^>]*>Go</s);
  assert.ok(words(svg).some((w) => w.includes('The cat only wants Go.')));
});

test('moles hit only repositories quiet for 30 days, and never show a private one', () => {
  const repo = (name, pushedAt, extra) => ({ name, pushedAt, ...extra });
  const said = words(render('repos', 'moles', { repos: [repo('fresh', '2026-12-18T00:00:00Z'), repo('dusty', '2026-09-10T00:00:00Z'), repo('fossil', '2025-12-19T00:00:00Z'), repo('secret', '2020-01-01T00:00:00Z', { isPrivate: true })] }));
  assert.deepEqual(said.filter((w) => w.endsWith('quiet')), ['100 days quiet', '365 days quiet']);
  assert.ok(said.includes('fresh') && !said.includes('secret'));
});

test('waiter carries one plate per day of the current streak and marks the best', () => {
  const plates = (svg) => (svg.match(/stroke-linejoin="round"\/>/g) || []).length;
  const at = (currentStreak, maxStreak) => render('stats', 'waiter', { ...busy, currentStreak, maxStreak });
  assert.equal(plates(at(9, 21)) - plates(at(4, 21)), 5);
  assert.ok(words(at(9, 21)).includes('BEST 21') && words(at(9, 21)).includes('9'));
  assert.ok(words(at(21, 21)).includes('BEST YET'));
  assert.ok(words(at(300, 400)).includes('One plate for every 7 days.'));
  assert.ok(words(at(0, 21)).includes('IS EMPTY') && words(at(0, 21)).includes('21'));
  assert.ok(words(at(0, 0)).includes('NO PLATES'));
});

test('a headline never calls anyone The', () => {
  const said = (card, layout, state) => words(render(card, layout, { ...MOCK_DATA.standard[state], login: 'octocat', name: 'The Octocat' }, { username: 'octocat' })).join('|');
  assert.match(said('stats', 'gazette', 'stats'), /THE OCTOCAT SHIPS/);
  assert.match(said('activity', 'kaiju', 'activity'), /THE OCTOCAT&apos;S YEAR/);
});

test('retired layouts still draw their closest relative, so old links keep working', () => {
  for (const [card, old, kept, state] of [['stats', 'impact', 'bars', 'stats'], ['languages', 'list', 'bars', 'languages'], ['repos', 'spotlight', 'featured', 'repos'], ['repos', 'leaderboard', 'compact', 'repos'], ['profile', 'split', 'bento', 'profile']]) {
    const data = MOCK_DATA.standard[state];
    assert.equal(render(card, old, data), render(card, kept, data), `${card} ${old}`);
  }
});

test('dash lays one sofa per rest, as long as the rest, and clears it', () => {
  const svg = render('pulse', 'dash', year((w, d) => ((w === 10) || (w === 20 && d < 4) ? 0 : 1)));
  const sofas = [...svg.matchAll(/<rect y="-54" width="(\d+)"/g)].map((m) => Number(m[1]));
  assert.deepEqual(sofas, [7 * 8, 4 * 8]);
  assert.ok(words(svg).includes('The longest rest: 7 days, from 22 FEB'));
  assert.ok(words(render('pulse', 'dash', year(() => 1))).includes('NEVER SAT DOWN'));
});

test('rocket stages follow the share of code and drop biggest first', () => {
  const svg = render('stack', 'rocket', { login: 'octo', languages });
  const tall = [...svg.matchAll(/<rect x="384" y="[\d.]+" width="96" height="(\d+)"/g)].map((m) => Number(m[1])).reverse();
  assert.equal(tall.length, 6, 'five languages and the rest');
  assert.deepEqual(tall.slice(0, 5), [...tall.slice(0, 5)].sort((a, b) => b - a));
  assert.ok(words(svg).includes('50%') && words(svg).includes('2 more'));
});

test('casefile pins only the clues it has', () => {
  const grid = weeks((w) => (w === 30 ? 3 : 0));
  const svg = render('dossier', 'casefile', { login: 'octo', name: 'Octo Cat', repositories: 9, totalStars: 1, createdAt: '2019-04-01T00:00:00Z', topLanguages: [{ name: 'Go' }], topRepo: null, calendar: { weeks: grid, totalContributions: 21 } });
  const said = words(svg);
  for (const w of ['WHO IS OCTO CAT?', 'Go', 'works alone', '2019', 'July', '21 contributions', '9 repos', '1 star']) assert.ok(said.includes(w), w);
  assert.ok(!said.includes('Known hideout'));
});

test('striker sends the busiest weekday to the bell and the rest to their share of it', () => {
  const svg = render('rhythm', 'striker', year((w, d) => (d === 3 ? 4 : d === 1 ? 2 : 0)));
  assert.ok(words(svg).includes('WEDNESDAY') && words(svg).includes('212 of 318 contributions'));
  assert.match(svg, /\.sk-p\{transform:translateY\(-330px\)/);
  assert.match(svg, /translateY\(-165px\)/, 'Monday has half as many, so it gets half way');
});

test('oracle only tells fortunes that already came true', () => {
  const said = words(render('receipt', 'oracle', busy)).join('|');
  assert.match(said, /Contributions on 15 JUL/);
  assert.match(said, /That was the longest streak/);
  assert.match(words(render('receipt', 'oracle', year(() => 0))).join('|'), /FORTUNE 1 OF 1/);
});

test('dominoes stand as tall as their weeks, and every one of them comes to rest on something', () => {
  const svg = render('activity', 'dominoes', busy);
  const tall = [...svg.matchAll(/<g class="dm-d dm-\d+"[^>]*><rect [^>]*height="([\d.]+)"/g)].map((m) => Number(m[1]));
  assert.equal(tall.length, 53);
  assert.equal(tall.indexOf(Math.max(...tall)), 30, 'the busiest week is the tallest');
  assert.ok(words(svg).includes('58 IN A WEEK'));
  const angles = settle(tall, 11.6, 6.5);
  assert.ok(angles.every((deg) => deg > 5 && deg <= 90), angles.join(' '));
  assert.ok(words(render('activity', 'dominoes', year(() => 0))).includes('ALL IT TAKES'));
});

test('radar puts older pushes further out, names the lost one and never a private one', () => {
  const svg = render('repos', 'radar', { repos: [repo('near', 0, { pushedAt: '2026-12-18T00:00:00Z' }), repo('far', 0, { pushedAt: '2026-06-01T00:00:00Z' }), repo('hidden', 0, { pushedAt: '2020-01-01T00:00:00Z', isPrivate: true })] });
  const said = words(svg);
  assert.ok(said.includes('1 OF 2') && said.includes('LOST CONTACT') && said.includes('quiet for 6 months'), said.join('|'));
  assert.ok(!said.includes('hidden'));
  const out = [...svg.matchAll(/class="ra-p"[^>]* cx="([\d.]+)" cy="([\d.]+)"/g)].map((m) => Math.hypot(m[1] - 562, m[2] - 280));
  assert.ok(out[0] < out[1], out.join(' '));
});

test('gumball fills the globe with exactly a hundred, shared by percent', () => {
  const svg = render('languages', 'gumball', { languages });
  const said = words(svg);
  assert.ok(said.includes('50 OF 100') && said.includes('JAVASCRIPT'));
  assert.equal((svg.match(/r="13" fill/g) || []).length, 100);
  const menu = said.filter((w) => /^\d+$/.test(w)).map(Number);
  assert.equal(menu.reduce((a, b) => a + b, 0), 100);
});

test('festival bills the languages in order of share, never bigger than the line above', () => {
  const { rows, left } = bill(languages);
  assert.deepEqual(rows.flatMap((r) => r.names), ['JAVASCRIPT', 'SWIFT', 'GO', 'CSS', 'HTML', 'SHELL', 'C']);
  assert.equal(left, 0);
  assert.ok(rows.every((r, i) => i === 0 || r.size <= rows[i - 1].size) && rows.every((r) => r.width <= 772));
  assert.equal(bill(Array.from({ length: 30 }, (_, i) => ({ name: `Lang${i}`, percentage: 3 }))).left, 13);
});

test('manual lists only the parts there are, in the real numbers', () => {
  const said = words(render('dossier', 'manual', { login: 'octo', name: 'Octo Cat', repositories: 1, totalStars: 0, accountAgeYears: 7, topLanguages: [{ name: 'Go', color: '#00ADD8', percentage: 100 }], calendar: { totalContributions: 1234 } }));
  for (const w of ['OCTO', '1,234x', 'contributions', '1x', 'repo', 'language', '7x', 'years']) assert.ok(said.includes(w), w);
  assert.ok(!said.includes('0x') && !said.includes('stars'));
});

test('beatbox lights one pad per active day of the last sixteen weeks and names the busiest weekday', () => {
  const svg = render('rhythm', 'beatbox', year((w, d) => (d === 3 ? 4 : d === 1 ? 2 : 0)));
  const said = words(svg);
  assert.ok(said.includes('WEDNESDAY HITS HARDEST') && said.includes(`${16 * 6} HITS`), said.join('|'));
  assert.equal((svg.match(/<rect[^>]*width="31" height="33"[^>]*fill="#3A3048"/g) || []).length, 16 * 5, 'five silent tracks');
});

test('neon hangs one light per active week and keeps its signs to the facts', () => {
  const svg = cards.signatureCard.renderSvg(busy, themes.cobalt, { username: 'octo', layout: 'neon' });
  assert.equal((svg.match(/class="ne-s"/g) || []).length, 53);
  const said = words(svg);
  for (const w of ['OPEN 265 DAYS', '21 NIGHTS IN A ROW', 'FULL HOUSE 15 JUL', '58 IN ONE WEEK']) assert.ok(said.includes(w), `${w} in ${said.join('|')}`);
  assert.ok(words(cards.signatureCard.renderSvg(year(() => 0), themes.cobalt, { username: 'octo', layout: 'neon' })).includes('OPENING SOON'));
});

test('cutout cuts one letter per character and leaves a tab for every busy week', () => {
  const draw = (data) => cards.signatureCard.renderSvg(data, themes.cobalt, { username: 'octo', layout: 'cutout' });
  const svg = draw(year((w, d) => (w % 2 ? 0 : d === 3 && w === 30 ? 9 : 1)));
  assert.equal((svg.match(/class="cu-l /g) || []).length, 'OCTOCAT'.length);
  assert.equal((svg.match(/class="cu-t"/g) || []).length, 27, 'every other week');
  assert.ok(words(svg).includes('15 IN ONE WEEK'));
  assert.ok(words(draw(year(() => 0))).includes('WAITING FOR THE FIRST COMMIT'));
});

test('pet gets hungrier the longer since the last contribution', () => {
  const quietFor = (days) => words(render('stats', 'pet', year((w, d) => (w * 7 + d < 371 - days ? 1 : 0)))).join('|');
  assert.match(quietFor(0), /WELL FED/);
  assert.match(quietFor(4), /COULD\|EAT.*3 of 7/);
  assert.match(quietFor(12), /FEED ME.*0 of 7/);
  assert.match(quietFor(90), /FAST\|ASLEEP/);
  assert.match(quietFor(371), /STILL\|AN EGG/);
});

test('pizza cuts slices that add up and puts the small languages on one', () => {
  const languages = [40, 25, 12, 9, 6, 5, 3].map((percentage, i) => ({ name: `Lang${i}`, color: '#3178C6', percentage }));
  const said = words(render('languages', 'pizza', { login: 'octo', languages }));
  for (const w of ['40% OF', 'LANG0', '2 others', '8%', 'The 2 others are the pineapple.']) assert.ok(said.includes(w), `${w} in ${said.join('|')}`);
  const whole = render('languages', 'pizza', { login: 'octo', languages: [{ name: 'C', color: '#555555', percentage: 100 }] });
  assert.ok(words(whole).includes('PLAIN') && !whole.includes('class="pz-go"'), 'a whole pizza has no slice to pull');
});

test('stickers sizes by stars, never names a private repository and presses down the newest', () => {
  const repo = (name, stargazerCount, pushedAt, isPrivate = false) => ({ name, stargazerCount, pushedAt, isPrivate, primaryLanguage: { color: '#3178C6' } });
  const svg = render('repos', 'stickers', { login: 'octo', repos: [repo('small', 1, '2026-12-18T00:00:00Z'), repo('big', 520000, '2026-01-01T00:00:00Z'), repo('secret-plan', 9, '2026-12-19T00:00:00Z', true)] });
  assert.match(svg, /repository: big, small</);
  assert.ok(words(svg).includes('520k stars') && !svg.includes('secret-plan'));
  const moves = (i) => new RegExp(`@keyframes st-${i}\\{(?:[^{}]*\\{[^{}]*\\})*\\}`).exec(svg)[0].match(/scale\(1\.09\)/g)?.length || 0;
  assert.deepEqual([moves(0), moves(1)], [0, 2]);
});

test('laundry gives the busiest month the sheet and leaves quiet months bare', () => {
  const svg = render('activity', 'laundry', busy);
  const sheet = /class="ld-g ld-sheet".*?<text[^>]*>([^<]*)</s.exec(svg)[1];
  const numbers = words(svg).map((w) => Number(w.replace(',', ''))).filter((n) => n > 0 && n < busy.totalContributions);
  assert.equal(Number(sheet), Math.max(...numbers));
  assert.ok(words(svg).some((w) => w.includes('Jul needed the big sheet')));
  assert.ok(!render('activity', 'laundry', year(() => 0)).includes('class="ld-g'));
});

test('crash stops at the share of active days and blames what the data says', () => {
  const crash = (data) => words(render('terminal', 'crash', { login: 'octo', name: 'Octo Cat', calendar: { weeks: data.weeks, totalContributions: data.totalContributions }, topLanguages: [{ name: 'C#' }], topRepo: { name: 'engine' } }));
  const said = crash(busy);
  for (const w of ['71%', '265 of 371 days had a contribution.', 'Stop code: TOO_MUCH_C_SHARP', 'What failed: engine.sys']) assert.ok(said.includes(w), `${w} in ${said.join('|')}`);
  assert.ok(crash(year((w, d) => (d % 6 ? 1 : 0))).includes('Stop code: WEEKEND_NOT_HANDLED'));
  assert.ok(crash(year(() => 1)).includes('Stop code: NO_DAYS_OFF_FOUND'));
  assert.ok(crash(year(() => 0)).includes('Stop code: NO_COMMITS_FOUND'));
});
