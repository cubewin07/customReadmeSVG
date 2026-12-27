import { escapeXml } from '../svg/escape.js';
import { FONT_UI, uiWidth } from '../svg/kit.js';
import { displaySize, monoTextWidth, plate, plateText } from '../svg/plate.js';
import { SCENES } from './scenes.js';

/**
 * Repo cards: one still drawing per repository in a shared set of blues with a single orange.
 * They sit side by side on a profile, so each has the same layout and at most one small, slow movement.
 */
export const CARD_WIDTH = 520;
export const CARD_HEIGHT = 240;
const PAD = 26;
const COLUMN = 244;
const ART_X = 280;
const ABOUT_PX = 16;
const ABOUT_LEADING = 22;
const STACK_PX = 13;

const HOT = { hot: '#FF7A2F', ember: '#C9501A', sun: '#FFC24B' };
const DARK = { ...HOT, text: '#F6F2E7', sheet: '#F6F2E7', on: '#0A2A8C' };

/** `lo`, `mid` and `hi` step away from the ground; `sheet` is the main object and `on` is drawn on it. */
export const PALETTES = {
  apps: { ...DARK, bg: '#0A2A8C', lo: '#061C62', mid: '#2A4BB0', hi: '#8EA6EE', muted: '#B4C5F0' },
  native: { ...DARK, bg: '#0D1538', lo: '#060A1F', mid: '#26336F', hi: '#8092D8', muted: '#A9B6E6', on: '#0D1538' },
  tools: { ...DARK, bg: '#2C437E', lo: '#1B2C5A', mid: '#4A64A6', hi: '#AEBEEC', muted: '#C6D2F4', on: '#1B2C5A' },
  learning: { ...HOT, bg: '#E3E8F7', lo: '#C5CFEC', mid: '#9FB0E0', hi: '#5570C4', text: '#0A2A8C', muted: '#465A9C', sheet: '#0A2A8C', on: '#E3E8F7' },
};

export function wrapAbout(about, room = COLUMN) {
  const lines = [''];
  for (const word of about.split(' ')) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (uiWidth(longer, ABOUT_PX) <= room) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

export const stackWidth = (stack) => monoTextWidth(stack, STACK_PX);

export function renderRepoCard(entry) {
  const p = PALETTES[entry.shelf];
  const scene = SCENES[entry.repo](p);
  const px = Math.min(...entry.name.map((line) => displaySize(line, COLUMN, 42)));
  const leading = Math.round(px * 0.98);
  const nameTop = PAD + Math.round(px * 0.8);
  const aboutTop = nameTop + (entry.name.length - 1) * leading + 32;

  const body = `<g transform="translate(${ART_X} 0)">${scene.art}</g>
${entry.name.map((line, i) => plateText(PAD, nameTop + i * leading, line, 'd ink', `font-size="${px}"`)).join('')}
${wrapAbout(entry.about).map((line, i) => `<text x="${PAD}" y="${aboutTop + i * ABOUT_LEADING}" class="about">${escapeXml(line)}</text>`).join('')}
${plateText(PAD, CARD_HEIGHT - PAD, entry.stack, 'm mut', `font-size="${STACK_PX}"`)}`;

  return plate({
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    title: `${entry.name.join(' ')}: ${entry.about}`,
    theme: { bg: p.bg, text: p.text, secondaryText: p.muted, accent: p.hot },
    css: `.about{font:${ABOUT_PX}px ${FONT_UI};fill:${p.text};}.a{transform-box:fill-box;transform-origin:center;}${scene.css || ''}`,
    defs: scene.defs || '',
    body,
  });
}
