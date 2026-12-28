import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleRequest } from '../../src/runtime/handleRequest.js';

const WEEK_MS = 604800000;
const RETRY_DELAY_MS = 2000;

// Leave a single entry here (e.g. ['surf']) to pin hero.svg to one layout.
export const HERO_ROTATION = ['ridges', 'surf', 'breakout', 'swarm', 'board', 'neon', 'cutout'];

export const LIVE_CARDS = [
  { file: 'signature-ridges.svg', path: '/cubewin07/signature', query: { name: 'Brian Le', layout: 'ridges' } },
  { file: 'signature-surf.svg', path: '/cubewin07/signature', query: { name: 'Brian Le', layout: 'surf' } },
  { file: 'signature-breakout.svg', path: '/cubewin07/signature', query: { name: 'Brian Le', layout: 'breakout' } },
  { file: 'signature-swarm.svg', path: '/cubewin07/signature', query: { name: 'Brian Le', layout: 'swarm' } },
  { file: 'signature-board.svg', path: '/cubewin07/signature', query: { name: 'Brian Le', layout: 'board' } },
  { file: 'signature-neon.svg', path: '/cubewin07/signature', query: { name: 'Brian Le', layout: 'neon' } },
  { file: 'signature-cutout.svg', path: '/cubewin07/signature', query: { name: 'Brian Le', layout: 'cutout' } },
  { file: 'hero.svg', path: '/cubewin07/signature', query: { name: 'Brian Le' } },
  { file: 'tag-email.svg', path: '/cubewin07/tag', query: { label: 'Email', value: 'tanthang071208@gmail.com', icon: 'mail' } },
  { file: 'tag-place.svg', path: '/cubewin07/tag', query: { label: 'Based in', value: 'Hamilton, NZ', icon: 'pin' } },
  { file: 'tag-role.svg', path: '/cubewin07/tag', query: { label: 'Research Fellow', value: 'Ahuora Smart Energy', icon: 'flask' } },
  { file: 'trace.svg', path: '/cubewin07/trace', query: {} },
  { file: 'stats-dark.svg', path: '/cubewin07/stats', query: { name: 'Brian Le', theme: 'dark', layout: 'hud' } },
  { file: 'stats-light.svg', path: '/cubewin07/stats', query: { name: 'Brian Le', theme: 'light', layout: 'hud' } },
  { file: 'languages-dark.svg', path: '/cubewin07/languages', query: { theme: 'dark', layout: 'treemap' } },
  { file: 'languages-light.svg', path: '/cubewin07/languages', query: { theme: 'light', layout: 'treemap' } },
  { file: 'clock-dark.svg', path: '/cubewin07/clock', query: { theme: 'dark', tz: 'Pacific/Auckland' } },
  { file: 'clock-light.svg', path: '/cubewin07/clock', query: { theme: 'light', tz: 'Pacific/Auckland' } },
  { file: 'activity-dark.svg', path: '/cubewin07/activity', query: { theme: 'dark', layout: 'radial' } },
  { file: 'activity-light.svg', path: '/cubewin07/activity', query: { theme: 'light', layout: 'radial' } },
  { file: 'city.svg', path: '/cubewin07/city', query: {} },
  // The profile shows these two side by side, so they wear its palette.
  { file: 'city-cobalt.svg', path: '/cubewin07/city', query: { theme: 'cobalt' } },
  { file: 'clock-cobalt.svg', path: '/cubewin07/clock', query: { name: 'Brian Le', theme: 'cobalt', layout: 'windows', tz: 'Pacific/Auckland' } },
  { file: 'activity-vinyl.svg', path: '/cubewin07/activity', query: { name: 'Brian Le', layout: 'vinyl' } },
  { file: 'activity-hanabi.svg', path: '/cubewin07/activity', query: { name: 'Brian Le', layout: 'hanabi' } },
  { file: 'clock-windows.svg', path: '/cubewin07/clock', query: { name: 'Brian Le', layout: 'windows', tz: 'Pacific/Auckland' } },
  { file: 'repos-marquee.svg', path: '/cubewin07/repos', query: { name: 'Brian Le', layout: 'marquee' } },
  { file: 'stats-trading.svg', path: '/cubewin07/stats', query: { name: 'Brian Le', layout: 'trading' } },
  { file: 'stats-fightbill.svg', path: '/cubewin07/stats', query: { name: 'Brian Le', layout: 'fightbill' } },
  { file: 'profile-passport.svg', path: '/cubewin07/profile', query: { name: 'Brian Le', layout: 'passport' } },
  { file: 'terminal-train.svg', path: '/cubewin07/terminal', query: { theme: 'dark', layout: 'train' } },
  { file: 'trace-metro.svg', path: '/cubewin07/trace', query: { name: 'Brian Le', layout: 'metro' } },
  { file: 'stats-gazette.svg', path: '/cubewin07/stats', query: { name: 'Brian Le', layout: 'gazette' } },
  { file: 'languages-elements.svg', path: '/cubewin07/languages', query: { name: 'Brian Le', layout: 'elements' } },
  { file: 'activity-garden.svg', path: '/cubewin07/activity', query: { name: 'Brian Le', layout: 'garden' } },
  { file: 'languages-aquarium.svg', path: '/cubewin07/languages', query: { layout: 'aquarium' } },
  { file: 'city-planets.svg', path: '/cubewin07/city', query: { name: 'Brian Le', layout: 'planets' } },
  { file: 'trace-ducks.svg', path: '/cubewin07/trace', query: { layout: 'ducks' } },
  { file: 'activity-coaster.svg', path: '/cubewin07/activity', query: { name: 'Brian Le', layout: 'coaster' } },
  { file: 'profile-wanted.svg', path: '/cubewin07/profile', query: { name: 'Brian Le', layout: 'wanted' } },
  { file: 'stack-burger.svg', path: '/cubewin07/stack', query: { layout: 'burger' } },
  { file: 'rhythm-xylophone.svg', path: '/cubewin07/rhythm', query: { name: 'Brian Le', layout: 'xylophone' } },
  { file: 'pulse-scarf.svg', path: '/cubewin07/pulse', query: { name: 'Brian Le', layout: 'scarf' } },
  { file: 'repos-claw.svg', path: '/cubewin07/repos', query: { name: 'Brian Le', layout: 'claw' } },
  { file: 'terminal-invaders.svg', path: '/cubewin07/terminal', query: { layout: 'invaders' } },
  { file: 'dossier-figure.svg', path: '/cubewin07/dossier', query: { name: 'Brian Le', layout: 'figure' } },
  { file: 'receipt-cereal.svg', path: '/cubewin07/receipt', query: { name: 'Brian Le', layout: 'cereal' } },
  { file: 'clock-cuckoo.svg', path: '/cubewin07/clock', query: { name: 'Brian Le', tz: 'Pacific/Auckland', layout: 'cuckoo' } },
  { file: 'trace-pianola.svg', path: '/cubewin07/trace', query: { layout: 'pianola' } },
  { file: 'city-islands.svg', path: '/cubewin07/city', query: { name: 'Brian Le', layout: 'islands' } },
  { file: 'activity-kaiju.svg', path: '/cubewin07/activity', query: { name: 'Brian Le', layout: 'kaiju' } },
  { file: 'stats-pinball.svg', path: '/cubewin07/stats', query: { name: 'Brian Le', layout: 'pinball' } },
  { file: 'languages-sushi.svg', path: '/cubewin07/languages', query: { name: 'Brian Le', layout: 'sushi' } },
  { file: 'repos-moles.svg', path: '/cubewin07/repos', query: { layout: 'moles' } },
  { file: 'stats-waiter.svg', path: '/cubewin07/stats', query: { name: 'Brian Le', layout: 'waiter' } },
  { file: 'pulse-dash.svg', path: '/cubewin07/pulse', query: { name: 'Brian Le', layout: 'dash' } },
  { file: 'stack-rocket.svg', path: '/cubewin07/stack', query: { name: 'Brian Le', layout: 'rocket' } },
  { file: 'dossier-casefile.svg', path: '/cubewin07/dossier', query: { name: 'Brian Le', layout: 'casefile' } },
  { file: 'rhythm-striker.svg', path: '/cubewin07/rhythm', query: { name: 'Brian Le', layout: 'striker' } },
  { file: 'receipt-oracle.svg', path: '/cubewin07/receipt', query: { name: 'Brian Le', layout: 'oracle' } },
  { file: 'activity-dominoes.svg', path: '/cubewin07/activity', query: { name: 'Brian Le', layout: 'dominoes' } },
  { file: 'repos-radar.svg', path: '/cubewin07/repos', query: { name: 'Brian Le', layout: 'radar' } },
  { file: 'languages-gumball.svg', path: '/cubewin07/languages', query: { name: 'Brian Le', layout: 'gumball' } },
  { file: 'languages-festival.svg', path: '/cubewin07/languages', query: { name: 'Brian Le', layout: 'festival' } },
  { file: 'dossier-manual.svg', path: '/cubewin07/dossier', query: { name: 'Brian Le', layout: 'manual' } },
  { file: 'rhythm-beatbox.svg', path: '/cubewin07/rhythm', query: { name: 'Brian Le', layout: 'beatbox' } },
  { file: 'stats-pet.svg', path: '/cubewin07/stats', query: { name: 'Brian Le', layout: 'pet' } },
  { file: 'languages-pizza.svg', path: '/cubewin07/languages', query: { name: 'Brian Le', layout: 'pizza' } },
  { file: 'repos-stickers.svg', path: '/cubewin07/repos', query: { name: 'Brian Le', layout: 'stickers' } },
  { file: 'activity-laundry.svg', path: '/cubewin07/activity', query: { name: 'Brian Le', layout: 'laundry' } },
  { file: 'terminal-crash.svg', path: '/cubewin07/terminal', query: { name: 'Brian Le', layout: 'crash' } },
];

export function heroLayout(now = Date.now()) {
  return HERO_ROTATION[Math.floor(now / WEEK_MS) % HERO_ROTATION.length];
}

// Bad maths shows up inside attributes and styles. Text nodes are left alone, because a repository
// may really be called "undefined", and the base64 fonts are skipped, because they can spell anything.
const BROKEN_VALUE_RE = /="[^"]*(?:NaN|undefined|Infinity)[^"]*"|[(:,\s](?:NaN|undefined|Infinity)(?:px|%|s|deg)?[),;}\s]/;
const FONT_RE = /base64,[A-Za-z0-9+/=]+/g;
const TEXT_RE = />[^<]*</g;

function assertValidCard(file, res) {
  if (!res || res.status !== 200) {
    throw new Error(`${file}: expected status 200, got ${res?.status ?? 'none'}`);
  }
  const body = res.body;
  if (typeof body !== 'string' || !body.trimStart().startsWith('<svg')) {
    throw new Error(`${file}: response body does not start with <svg`);
  }
  const styles = (body.match(/<style>[\s\S]*?<\/style>/g) || []).join('').replace(FONT_RE, '');
  const broken = BROKEN_VALUE_RE.exec(styles) || BROKEN_VALUE_RE.exec(body.replace(/<style>[\s\S]*?<\/style>/g, '').replace(TEXT_RE, '><'));
  if (broken) {
    throw new Error(`${file}: broken value in the SVG near ${broken[0].slice(0, 80)}`);
  }
  return body;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function renderWithRetry(card, query, render, retryDelayMs) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await render(card.path, { query });
      return assertValidCard(card.file, res);
    } catch (err) {
      if (attempt === 1) {
        const msg = err?.message || String(err);
        throw new Error(msg.includes(card.file) ? msg : `${card.file}: ${msg}`);
      }
      if (retryDelayMs > 0) await sleep(retryDelayMs);
    }
  }
}

export async function buildLiveCards({
  cards = LIVE_CARDS,
  outDir,
  now = Date.now(),
  render = handleRequest,
  retryDelayMs = RETRY_DELAY_MS,
}) {
  const layout = heroLayout(now);
  const rendered = [];

  for (const card of cards) {
    const query = card.file === 'hero.svg'
      ? { ...card.query, layout }
      : { ...card.query };
    const body = await renderWithRetry(card, query, render, retryDelayMs);
    rendered.push({ file: card.file, body });
  }

  fs.mkdirSync(outDir, { recursive: true });
  for (const { file, body } of rendered) {
    fs.writeFileSync(path.join(outDir, file), body, 'utf-8');
  }

  return rendered.map(({ file, body }) => ({ file, bytes: Buffer.byteLength(body, 'utf-8') }));
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  const outDir = path.resolve(process.cwd(), 'assets/live');
  const results = await buildLiveCards({ outDir });
  for (const { file, bytes } of results) {
    console.log(`${file} (${bytes} B)`);
  }
}
