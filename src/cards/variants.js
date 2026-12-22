import { resolveCardWidth } from '../svg/layout.js';
import { mixColor } from '../svg/plate.js';
import { resolveTheme } from '../svg/theme.js';

/**
 * Renders `layout` when it is one of a card's illustrated variants, else returns null so the card can
 * carry on with its built-in layouts. Variants draw on a fixed canvas and `width` only scales it.
 */
export function renderVariant(variants, data, theme, options = {}) {
  const layout = String(options.layout || '').toLowerCase();
  if (!Object.hasOwn(variants, layout)) return null;
  const svg = variants[layout](data, theme, options);
  if (!options.width) return svg;
  return svg.replace(/ width="(\d+)" height="(\d+)"/, (_, w, h) => {
    const width = resolveCardWidth(options.width, Number(w));
    return ` width="${width}" height="${Math.round((Number(h) * width) / Number(w))}"`;
  });
}

const isHex = (value) => /^#[0-9a-f]{6}$/i.test(String(value || ''));
export const hexOr = (value, fallback) => (isHex(value) ? value : fallback);

/** A variant's own print colours, unless a theme was asked for. */
export const ownTheme = (own, theme, options = {}) => resolveTheme(options.theme ? theme : own, options);

/** Theme tokens as plain hex, so they can be mixed even on a transparent background. */
export function inks(theme) {
  const text = hexOr(theme.text, '#c9d1d9');
  const lightText = parseInt(text.slice(1, 3), 16) + parseInt(text.slice(3, 5), 16) > 256;
  const bg = hexOr(theme.bg, lightText ? '#0d1117' : '#ffffff');
  const hot = hexOr(theme.accent, '#ff7a2f');
  return { bg, text, hot, mut: hexOr(theme.secondaryText, mixColor(text, bg, 0.4)), step: (amount) => mixColor(bg, text, amount) };
}

/** What to call someone in a headline: the first word, unless that is only an article or a title. */
export function firstName(name) {
  const parts = String(name).trim().split(/\s+/);
  return parts[1] && /^(?:the|a|an|mr|mrs|ms|dr|prof)\.?$/i.test(parts[0]) ? parts.join(' ') : parts[0];
}

/** Rounds a coordinate to 0.1 to keep files small. */
export const px = (n) => Math.round(n * 10) / 10;
export const count = (n) => (Number(n) || 0).toLocaleString('en-US');
