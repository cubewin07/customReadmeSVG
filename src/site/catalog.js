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
      { id: 'ridges', name: 'Ridgelines' }, { id: 'surf', name: 'Surf' }, { id: 'breakout', name: 'Breakout' },
      { id: 'swarm', name: 'Swarm' }, { id: 'board', name: 'Departures' }, { id: 'neon', name: 'Neon sign' }, { id: 'cutout', name: 'Cut and paste' },
    ],
  },
  { id: 'pulse', name: 'Pulse', category: 'plates', blurb: 'Daily contributions drawn as an ECG, with a rhythm reading.', wide: true,
    variants: [{ id: 'ecg', name: 'ECG' }, { id: 'scarf', name: 'Knitted scarf' }, { id: 'dash', name: 'Dog run' }] },
  { id: 'stack', name: 'Stack', category: 'plates', blurb: 'A flame graph of your code by family, language and repo.', wide: true,
    variants: [{ id: 'flame', name: 'Flame graph' }, { id: 'burger', name: 'Burger' }, { id: 'rocket', name: 'Rocket' }] },
  { id: 'trace', name: 'Trace', category: 'plates', blurb: 'A shipping waterfall: one lane per repo, weekly commits as bars.', wide: true,
    variants: [{ id: 'lanes', name: 'Lanes' }, { id: 'metro', name: 'Metro map' }, { id: 'ducks', name: 'Duck race' }, { id: 'pianola', name: 'Player piano' }] },
  { id: 'rhythm', name: 'Rhythm', category: 'plates', blurb: 'Weekday distribution beside a 52-week volume equaliser.', wide: true,
    variants: [{ id: 'equaliser', name: 'Equaliser' }, { id: 'xylophone', name: 'Xylophone' }, { id: 'striker', name: 'High striker' }, { id: 'beatbox', name: 'Drum machine' }] },
  { id: 'dossier', name: 'Dossier', category: 'plates', blurb: 'A spec sheet: stack, flagship repo, tenure and activity.', options: ['name', 'role'], wide: true,
    variants: [{ id: 'sheet', name: 'Spec sheet' }, { id: 'figure', name: 'Action figure' }, { id: 'casefile', name: 'Detective board' }, { id: 'manual', name: 'Flat-pack manual' }] },

  {
    id: 'profile', name: 'Profile', category: 'profile', route: '', blurb: 'Identity, languages and the numbers that matter.', options: ['width'],
    variants: [
      { id: 'classic', name: 'Classic' }, { id: 'hero', name: 'Hero banner' }, { id: 'compact', name: 'Compact' },
      { id: 'dashboard', name: 'Dashboard' }, { id: 'bento', name: 'Bento' },
      { id: 'passport', name: 'Passport' }, { id: 'wanted', name: 'Wanted poster' },
    ],
  },
  {
    id: 'stats', name: 'Stats', category: 'profile', blurb: 'Commits, PRs, reviews and a rank, from a dashboard to a pinball table.', options: ['width'],
    variants: [
      { id: 'ring', name: 'Ring' }, { id: 'bars', name: 'Contribution mix' }, { id: 'hero', name: 'Rank hero' },
      { id: 'dashboard', name: 'This year' }, { id: 'compact', name: 'Compact' }, { id: 'streak', name: 'Streak' },
      { id: 'hud', name: 'Telemetry HUD' },
      { id: 'trading', name: 'Trading card' }, { id: 'fightbill', name: 'Fight bill' }, { id: 'gazette', name: 'Gazette' }, { id: 'pinball', name: 'Pinball' }, { id: 'waiter', name: 'Waiter' }, { id: 'pet', name: 'Pocket pet' },
    ],
  },
  { id: 'developer', name: 'Developer showcase', category: 'profile', blurb: 'A 36-second animated scene with your real stats.', options: ['role', 'status'], wide: true },

  {
    id: 'languages', name: 'Languages', category: 'code', blurb: 'Share of code by language, from waffle to treemap.', options: ['langs', 'width'],
    variants: [
      { id: 'polyglot', name: 'Waffle' }, { id: 'treemap', name: 'Treemap' }, { id: 'donut', name: 'Donut' },
      { id: 'compact', name: 'Compact' }, { id: 'evolution', name: 'Shift' }, { id: 'bars', name: 'Bars' },
      { id: 'elements', name: 'Periodic table' }, { id: 'aquarium', name: 'Aquarium' }, { id: 'sushi', name: 'Sushi bar' }, { id: 'gumball', name: 'Gumballs' }, { id: 'festival', name: 'Festival poster' }, { id: 'pizza', name: 'Pizza' },
    ],
  },
  {
    id: 'repos', name: 'Repositories', category: 'code', blurb: 'Your repos as a table, a feature, or a git log.', options: ['width'],
    variants: [
      { id: 'grid', name: 'Grid' }, { id: 'featured', name: 'Featured' },
      { id: 'timeline', name: 'Recently pushed' }, { id: 'compact', name: 'Ledger' },
      { id: 'marquee', name: 'Cinema marquee' }, { id: 'claw', name: 'Claw machine' }, { id: 'moles', name: 'Whack-a-mole' }, { id: 'radar', name: 'Radar' }, { id: 'stickers', name: 'Laptop stickers' },
    ],
  },

  {
    id: 'activity', name: 'Activity', category: 'activity', blurb: 'A year of contributions, from a plain heatmap to a roller coaster.', options: ['width'],
    variants: [
      { id: 'heatmap', name: 'Heatmap' }, { id: 'radial', name: 'Year ring' },
      { id: 'sparkline', name: 'Pulse curve' }, { id: 'isometric', name: 'Isometric' },
      { id: 'vinyl', name: 'Vinyl' }, { id: 'hanabi', name: 'Hanabi' }, { id: 'garden', name: 'Garden' }, { id: 'coaster', name: 'Roller coaster' }, { id: 'kaiju', name: 'Monster attack' }, { id: 'dominoes', name: 'Dominoes' }, { id: 'laundry', name: 'Washing line' },
    ],
  },
  {
    id: 'clock', name: 'Commit clock', category: 'activity', blurb: 'Which hours you commit in, and what that makes you.', options: ['tz', 'width'],
    variants: [{ id: 'clock', name: '24-hour clock' }, { id: 'punchcard', name: 'Punchcard' }, { id: 'windows', name: 'City windows' }, { id: 'cuckoo', name: 'Cuckoo clock' }],
  },
  { id: 'city', name: 'Repo city', category: 'activity', blurb: 'Your repos as an isometric city that grows as you push.', options: ['repos', 'width'], wide: true,
    variants: [{ id: 'isometric', name: 'Isometric' }, { id: 'planets', name: 'Solar system' }, { id: 'islands', name: 'Treasure map' }] },

  {
    id: 'terminal', name: 'Terminal', category: 'fun', blurb: 'Your profile as neofetch or htop.', options: ['width'],
    variants: [{ id: 'neofetch', name: 'neofetch' }, { id: 'htop', name: 'htop' }, { id: 'train', name: 'sl train' }, { id: 'invaders', name: 'Space invaders' }, { id: 'crash', name: 'Blue screen' }],
  },
  { id: 'receipt', name: 'Receipt', category: 'fun', blurb: 'A thermal receipt for your year, with a barcode of your weeks.', options: ['name'],
    variants: [{ id: 'thermal', name: 'Thermal receipt' }, { id: 'cereal', name: 'Cereal box' }, { id: 'oracle', name: 'Fortune teller' }] },
];

export const THEMES = [
  { id: '', name: 'Card default' },
  { id: 'dark', name: 'Dark' },
  { id: 'light', name: 'Light' },
  { id: 'cobalt', name: 'Cobalt' },
  { id: 'obsidian', name: 'Obsidian' },
  { id: 'paper', name: 'Paper' },
  { id: 'mono', name: 'Mono' },
  { id: 'aurora', name: 'Aurora' },
  { id: 'sunset', name: 'Sunset' },
  { id: 'forest', name: 'Forest' },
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

/** The visitor's own time zone. Without one the clock card counts hours in UTC. */
export const LOCAL_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || '';

/** What a card needs beyond its layout to be right on the first look. */
export const defaultsFor = (cardId) => (getCardMeta(cardId).options?.includes('tz') ? { tz: LOCAL_TZ } : {});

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

/** Every design on the site, one entry per card and layout. */
export const DESIGNS = CARDS.flatMap((card) => (card.variants || [{ id: '', name: card.name }]).map((v) => ({
  card: card.id, layout: v.id, category: card.category, title: card.variants ? `${card.name}: ${v.name}` : card.name, name: v.name, cardName: card.name,
})));

/**
 * The illustrated layouts, in the order the front page shows them. `as` finishes the sentence
 * "your GitHub, as ...", and `bg` is the colour the scene itself is painted on, which the page takes on.
 */
export const SCENES = [
  { card: 'signature', layout: 'neon', as: 'a neon sign', bg: '#030E30', line: 'Your name in lights. Every reflection on the road is a week.' },
  { card: 'stats', layout: 'pet', as: 'a pocket pet', bg: '#FFC2E2', line: 'It eats contributions. How long since the last one decides its mood.' },
  { card: 'languages', layout: 'pizza', as: 'a pizza', bg: '#1E8A5A', line: 'A pie chart you can eat. Each slice is a language, cut to its share.' },
  { card: 'signature', layout: 'cutout', as: 'a cut-and-paste zine', bg: '#E4FF3C', line: 'Your name in cut-out letters, over a tear-off tab for every week.' },
  { card: 'terminal', layout: 'crash', as: 'a blue screen', bg: '#0A5FE0', line: 'The progress bar stops at the share of days you contributed.' },
  { card: 'repos', layout: 'stickers', as: 'a laptop lid', bg: '#FF7A59', line: 'A sticker for each repository. More stars get the bigger stickers.' },
  { card: 'activity', layout: 'laundry', as: 'a washing line', bg: '#62C4FF', line: 'Twelve months out to dry. The busiest one needs the big sheet.' },
  { card: 'activity', layout: 'dominoes', as: 'a line of dominoes', bg: '#6B3FE8', line: 'One domino per week. One push takes the whole year down.' },
  { card: 'languages', layout: 'festival', as: 'a festival', bg: '#2C0E66', line: 'Your languages are the line-up, billed by share.' },
  { card: 'dossier', layout: 'manual', as: 'flat-pack furniture', bg: '#F7F6F1', line: 'Your counts are the parts. Some assembly required.' },
  { card: 'rhythm', layout: 'beatbox', as: 'a drum machine', bg: '#FF3F6C', line: 'Weekdays are the tracks and weeks are the steps.' },
  { card: 'repos', layout: 'radar', as: 'a radar scope', bg: '#0C4A38', line: 'The longer since your last push, the further out a repository drifts.' },
  { card: 'languages', layout: 'gumball', as: 'a gumball machine', bg: '#D9C2FF', line: 'A hundred gumballs, one for each percent of your code.' },
  { card: 'pulse', layout: 'dash', as: 'a dog on the run', bg: '#FFC94D', line: 'Every sofa is a rest, exactly as long as the rest was.' },
  { card: 'stack', layout: 'rocket', as: 'a rocket launch', bg: '#2F7DF6', line: 'Each stage is a language. The biggest burns first.' },
  { card: 'dossier', layout: 'casefile', as: 'an open case', bg: '#D9A066', line: 'The facts about your account, pinned up and tied with red string.' },
  { card: 'rhythm', layout: 'striker', as: 'a high striker', bg: '#BFEBD3', line: 'Each weekday gets one swing. Your busiest rings the bell.' },
  { card: 'receipt', layout: 'oracle', as: 'a fortune teller', bg: '#C2185B', line: 'An octopus tells your fortune, based entirely on the past.' },
  { card: 'activity', layout: 'kaiju', as: 'a monster movie', bg: '#F2542D', line: 'Every building is a week. Only your busiest one can stop the monster.' },
  { card: 'languages', layout: 'sushi', as: 'a sushi bar', bg: '#14284B', line: 'Twenty plates, shared out by language. The cat steals your favourite.' },
  { card: 'stats', layout: 'pinball', as: 'a pinball machine', bg: '#FFB400', line: 'Each bumper pays what you really did, and the score adds it up.' },
  { card: 'stats', layout: 'waiter', as: 'a balancing act', bg: '#C22F22', line: 'One plate for every day of your streak. The mark on the wall is your best.' },
  { card: 'repos', layout: 'moles', as: 'whack-a-mole', bg: '#8ED7F7', line: 'The hammer goes for the repositories you have not pushed to in a month.' },
  { card: 'dossier', layout: 'figure', as: 'an action figure', bg: '#A4DE2C', line: 'Still in the packet. Your top languages are the accessories.' },
  { card: 'trace', layout: 'pianola', as: 'a player piano', bg: '#B3164F', line: 'Each key is a repository, and each note is a week it got commits.' },
  { card: 'stack', layout: 'burger', as: 'a burger', bg: '#D9362B', line: 'One filling per language, as thick as its share of your code.' },
  { card: 'repos', layout: 'claw', as: 'a claw machine', bg: '#FF8FB8', line: 'Your repositories are the toys. The claw goes for the one you pushed to last.' },
  { card: 'trace', layout: 'ducks', as: 'a duck race', bg: '#1FA3D8', line: 'Each repository paddles as far as its commits took it, month by month.' },
  { card: 'activity', layout: 'coaster', as: 'a roller coaster', bg: '#FF8A5B', line: 'The track is your year. Busy weeks are the climbs.' },
  { card: 'receipt', layout: 'cereal', as: 'a box of cereal', bg: '#FFE7A0', line: 'Commits, pull requests, reviews and issues, listed as nutrition.' },
  { card: 'city', layout: 'islands', as: 'a treasure map', bg: '#18A7A0', line: 'Your repositories are islands. X marks the one with the most commits.' },
  { card: 'clock', layout: 'cuckoo', as: 'a cuckoo clock', bg: '#2F8F83', line: 'The bird comes out at the hour you commit most.' },
  { card: 'languages', layout: 'aquarium', as: 'an aquarium', bg: '#0B6E7F', line: 'Every language is a fish, as big as its share of your code.' },
  { card: 'pulse', layout: 'scarf', as: 'a knitted scarf', bg: '#BCD7EE', line: 'One stitch for every day, in deeper red the busier it was.' },
  { card: 'terminal', layout: 'invaders', as: 'an alien invasion', bg: '#04140B', line: 'Forty ships, shared out between your languages. Your contributions are the score.' },
  { card: 'rhythm', layout: 'xylophone', as: 'a xylophone', bg: '#4A1E8C', line: 'A bar for each weekday. The longest one is the day you do the most.' },
  { card: 'profile', layout: 'wanted', as: 'a wanted poster', bg: '#6B3F22', line: 'Your contributions are the charge and your stars are the reward.' },
  { card: 'city', layout: 'planets', as: 'a solar system', bg: '#120C2E', line: 'Your oldest repository orbits closest to the sun. Bigger means more commits.' },
  { card: 'stats', layout: 'gazette', as: 'front page news', bg: '#EFE8D8', line: 'Your total is the headline and your months are the photograph.' },
  { card: 'signature', layout: 'surf', as: 'a surf break', bg: '#0A2A8C', line: 'Your year is the wave, and somebody is riding it.' },
  { card: 'activity', layout: 'garden', as: 'a garden', bg: '#BFE3E0', line: 'One plant for each week, and a sunflower for your best one.' },
  { card: 'profile', layout: 'passport', as: 'a passport', bg: '#7A1F2B', line: 'Each milestone earns a stamp.' },
  { card: 'trace', layout: 'metro', as: 'a metro map', bg: '#F5EFE0', line: 'Repositories are lines and the months you worked on them are stations.' },
  { card: 'activity', layout: 'hanabi', as: 'fireworks', bg: '#10143A', line: 'One rocket per month, with the biggest saved for last.' },
  { card: 'stats', layout: 'trading', as: 'a trading card', bg: '#2B2350', line: 'Your rank sets how rare you are.' },
  { card: 'clock', layout: 'windows', as: 'city windows', bg: '#16203F', line: 'A window for every hour of the week, lit when you commit.' },
  { card: 'stats', layout: 'fightbill', as: 'a title fight', bg: '#F3E3C0', line: 'You against the days you took off.' },
  { card: 'signature', layout: 'breakout', as: 'an arcade game', bg: '#0A2A8C', line: 'Your contribution calendar is the wall of bricks.' },
  { card: 'repos', layout: 'marquee', as: 'a movie premiere', bg: '#1B1030', line: 'Your repositories in lights.' },
  { card: 'activity', layout: 'vinyl', as: 'a record', bg: '#E9E1D0', line: 'A year of days pressed into the groove.' },
  { card: 'languages', layout: 'elements', as: 'a periodic table', bg: '#141414', line: 'Languages as elements, numbered by share.' },
  { card: 'terminal', layout: 'train', as: 'a steam train', bg: '#FFFFFF', line: 'Type sl, and your languages leave the station.' },
  { card: 'signature', layout: 'swarm', as: 'a swarm', bg: '#0A2A8C', line: 'Every contribution is a dot that flies in to spell your name.' },
  { card: 'signature', layout: 'board', as: 'a departure board', bg: '#0A2A8C', line: 'Your year, one flap at a time.' },
];

export const isScene = (card, layout) => SCENES.some((s) => s.card === card && s.layout === layout);

/** The three ways to put a card in a README. */
export function embedCode(url, alt) {
  return { markdown: `![${alt}](${url})`, html: `<img src="${url}" alt="${alt}" />`, url };
}
