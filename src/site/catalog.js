/**
 * Everything the site knows about the cards: grouping, variants and the extra options
 * each card reads. Card ids and layout ids match the renderers in src/cards.
 */

export const CATEGORIES = [
  { id: 'plates', name: 'Plates', blurb: 'Wide flagship posters set in display type.' },
  { id: 'profile', name: 'Profile & stats', blurb: 'Who you are and what you have shipped.' },
  { id: 'code', name: 'Languages & repos', blurb: 'What you write and where it lives.' },
  { id: 'activity', name: 'Activity', blurb: 'When you code, day by day and hour by hour.' },
  { id: 'fun', name: 'Just for fun', blurb: 'Terminals, receipts and other in-jokes.' },
];

export const CARDS = [
  {
    id: 'signature', name: 'Signature', category: 'plates', blurb: 'Your name set huge over your year, as ridgelines, a surf ride, a game and more.', options: ['name', 'role'], wide: true,
    variants: [
      { id: 'ridges', name: 'Ridgelines' }, { id: 'surf', name: 'Surf', isNew: true }, { id: 'breakout', name: 'Breakout', isNew: true },
      { id: 'swarm', name: 'Swarm', isNew: true }, { id: 'board', name: 'Departures', isNew: true },
    ],
  },
  { id: 'pulse', name: 'Pulse', category: 'plates', blurb: 'Daily contributions drawn as an ECG, with a rhythm reading.', wide: true, isNew: true },
  { id: 'stack', name: 'Stack', category: 'plates', blurb: 'A flame graph of your code by family, language and repo.', wide: true },
  { id: 'trace', name: 'Trace', category: 'plates', blurb: 'A shipping waterfall: one lane per repo, weekly commits as bars.', wide: true,
    variants: [{ id: 'lanes', name: 'Lanes' }, { id: 'metro', name: 'Metro map', isNew: true }] },
  { id: 'rhythm', name: 'Rhythm', category: 'plates', blurb: 'Weekday distribution beside a 52-week volume equaliser.', wide: true },
  { id: 'dossier', name: 'Dossier', category: 'plates', blurb: 'A spec sheet: stack, flagship repo, tenure and activity.', options: ['name', 'role'], wide: true },

  {
    id: 'profile', name: 'Profile', category: 'profile', route: '', blurb: 'Identity, languages and the numbers that matter.', options: ['width'],
    variants: [
      { id: 'classic', name: 'Classic' }, { id: 'hero', name: 'Hero banner' }, { id: 'compact', name: 'Compact' },
      { id: 'split', name: 'Split' }, { id: 'dashboard', name: 'Dashboard' }, { id: 'bento', name: 'Bento' },
      { id: 'passport', name: 'Passport', isNew: true },
    ],
  },
  {
    id: 'stats', name: 'Stats', category: 'profile', blurb: 'Commits, PRs, reviews and a rank, eight ways.', options: ['width'],
    variants: [
      { id: 'ring', name: 'Ring' }, { id: 'bars', name: 'Contribution mix' }, { id: 'hero', name: 'Rank hero' },
      { id: 'dashboard', name: 'This year' }, { id: 'compact', name: 'Compact' }, { id: 'streak', name: 'Streak' },
      { id: 'hud', name: 'Telemetry HUD' }, { id: 'impact', name: 'Impact' },
      { id: 'trading', name: 'Trading card', isNew: true }, { id: 'slots', name: 'Slot machine', isNew: true }, { id: 'fightbill', name: 'Fight bill', isNew: true }, { id: 'gazette', name: 'Gazette', isNew: true },
    ],
  },
  { id: 'developer', name: 'Developer showcase', category: 'profile', blurb: 'A 36-second animated scene with your real stats.', options: ['role', 'status'], wide: true },

  {
    id: 'languages', name: 'Languages', category: 'code', blurb: 'Share of code by language, from waffle to treemap.', options: ['langs', 'width'],
    variants: [
      { id: 'polyglot', name: 'Waffle' }, { id: 'treemap', name: 'Treemap', isNew: true }, { id: 'donut', name: 'Donut' },
      { id: 'list', name: 'Ranking' }, { id: 'compact', name: 'Compact' }, { id: 'evolution', name: 'Shift' }, { id: 'bars', name: 'Bars' },
      { id: 'pour', name: 'Aperitivo', isNew: true }, { id: 'shelf', name: 'Bookshelf', isNew: true }, { id: 'elements', name: 'Periodic table', isNew: true },
    ],
  },
  {
    id: 'repos', name: 'Repositories', category: 'code', blurb: 'Your repos as a table, a feature, or a git log.', options: ['width'],
    variants: [
      { id: 'grid', name: 'Grid' }, { id: 'featured', name: 'Featured' }, { id: 'spotlight', name: 'Spotlight' },
      { id: 'timeline', name: 'Recently pushed' }, { id: 'leaderboard', name: 'Top by stars' }, { id: 'compact', name: 'Ledger' },
      { id: 'marquee', name: 'Cinema marquee', isNew: true }, { id: 'vending', name: 'Vending machine', isNew: true },
    ],
  },

  {
    id: 'activity', name: 'Activity', category: 'activity', blurb: 'A year of contributions as a grid, a curve, a city or a ring.', options: ['width'],
    variants: [
      { id: 'heatmap', name: 'Heatmap' }, { id: 'radial', name: 'Year ring', isNew: true },
      { id: 'sparkline', name: 'Pulse curve' }, { id: 'isometric', name: 'Isometric' },
      { id: 'vinyl', name: 'Vinyl', isNew: true }, { id: 'hanabi', name: 'Hanabi', isNew: true }, { id: 'garden', name: 'Garden', isNew: true },
    ],
  },
  {
    id: 'clock', name: 'Commit clock', category: 'activity', isNew: true, blurb: 'Which hours you commit in, and what that makes you.', options: ['tz', 'width'],
    variants: [{ id: 'clock', name: '24-hour clock' }, { id: 'punchcard', name: 'Punchcard' }, { id: 'windows', name: 'City windows', isNew: true }, { id: 'sundial', name: 'Sundial', isNew: true }],
  },
  { id: 'city', name: 'Repo city', category: 'activity', isNew: true, blurb: 'Your repos as an isometric city that grows as you push.', options: ['repos', 'width'], wide: true,
    variants: [{ id: 'isometric', name: 'Isometric' }, { id: 'nights', name: 'Night skyline', isNew: true }] },

  {
    id: 'terminal', name: 'Terminal', category: 'fun', blurb: 'Your profile as neofetch, git log or htop.', options: ['width'],
    variants: [{ id: 'neofetch', name: 'neofetch' }, { id: 'gitlog', name: 'git log' }, { id: 'htop', name: 'htop', isNew: true }, { id: 'train', name: 'sl train', isNew: true }],
  },
  { id: 'receipt', name: 'Receipt', category: 'fun', isNew: true, blurb: 'A thermal receipt for your year, with a barcode of your weeks.', options: ['name'] },
];

export const THEMES = [
  { id: '', name: 'Card default' },
  { id: 'dark', name: 'Dark' },
  { id: 'light', name: 'Light' },
  { id: 'cobalt', name: 'Cobalt' },
  { id: 'obsidian', name: 'Obsidian' },
  { id: 'paper', name: 'Paper', isNew: true },
  { id: 'mono', name: 'Mono', isNew: true },
  { id: 'aurora', name: 'Aurora', isNew: true },
  { id: 'sunset', name: 'Sunset', isNew: true },
  { id: 'forest', name: 'Forest', isNew: true },
  { id: 'tokyonight', name: 'Tokyo Night' },
  { id: 'catppuccin', name: 'Catppuccin' },
  { id: 'dracula', name: 'Dracula' },
  { id: 'nord', name: 'Nord' },
  { id: 'gruvbox', name: 'Gruvbox' },
  { id: 'radical', name: 'Radical' },
  { id: 'synthwave', name: 'Synthwave' },
];

export const WIDTHS = [
  { id: '405', name: 'Half' },
  { id: '', name: 'Standard' },
  { id: '830', name: 'Full' },
];

export function getCardMeta(id) {
  return CARDS.find((c) => c.id === id) || CARDS[0];
}

/** Path and query for a card, relative to the site root. */
export function cardPath(user, cardId, params = {}) {
  const meta = getCardMeta(cardId);
  const path = meta.route === '' ? `/${user}` : `/${user}/${meta.id}`;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, value);
  }
  const qs = query.toString();
  return qs ? `${path}?${qs}` : path;
}

export const CARD_COUNT = CARDS.length;
export const VARIANT_COUNT = CARDS.reduce((acc, c) => acc + (c.variants ? c.variants.length : 1), 0);
