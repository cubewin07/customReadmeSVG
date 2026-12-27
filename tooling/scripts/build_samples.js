import path from 'node:path';
import { SAMPLE_USER } from '../../src/runtime/sample.js';
import { buildLiveCards } from './build_live_cards.js';

const sample = (file, card, query = {}) => ({ file: `${file}.svg`, path: `/${SAMPLE_USER}/${card}`, query });

/** The pictures in the README. They show a made-up account, so nobody mistakes them for their own. */
const SAMPLES = [
  sample('signature-neon', 'signature', { layout: 'neon' }),
  sample('signature-surf', 'signature', { layout: 'surf' }),
  sample('signature-cutout', 'signature', { layout: 'cutout' }),
  sample('stats-pet', 'stats', { layout: 'pet' }),
  sample('stats-trading', 'stats', { layout: 'trading' }),
  sample('languages-pizza', 'languages', { layout: 'pizza' }),
  sample('languages-festival', 'languages', { layout: 'festival' }),
  sample('repos-stickers', 'repos', { layout: 'stickers' }),
  sample('activity-laundry', 'activity', { layout: 'laundry' }),
  sample('activity-kaiju', 'activity', { layout: 'kaiju' }),
  sample('terminal-crash', 'terminal', { layout: 'crash' }),
  sample('clock-windows', 'clock', { layout: 'windows' }),
  sample('tag-ticket', 'tag', { label: 'Email', value: 'you@example.com', icon: 'mail' }),
  sample('tag-stamp', 'tag', { layout: 'stamp', label: 'Based in', value: 'Your city', icon: 'pin', bg: '0B5D44', accent: 'FFC94D' }),
  sample('tag-neon', 'tag', { layout: 'neon', label: 'Status', value: 'Open to work', icon: 'open', accent: '3DF5A6' }),
  sample('plate-signature', 'signature'),
  sample('plate-stack', 'stack'),
  sample('plate-trace', 'trace'),
  sample('developer-showcase', 'developer', { theme: 'dark' }),
  sample('stats-ring', 'stats', { theme: 'dark', layout: 'ring' }),
  sample('languages-polyglot', 'languages', { theme: 'dark', layout: 'polyglot' }),
  sample('repos-grid', 'repos', { theme: 'dark', layout: 'grid' }),
  sample('profile-overview', 'profile', { theme: 'dark', layout: 'hero' }),
];

const built = await buildLiveCards({ cards: SAMPLES, outDir: path.resolve(process.cwd(), 'assets/cards') });
for (const { file, bytes } of built) console.log(`${file} ${Math.round(bytes / 1024)} KB`);
