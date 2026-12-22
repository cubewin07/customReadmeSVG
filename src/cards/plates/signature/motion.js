import { monoTextWidth, displayWidth } from '../../../svg/plate.js';

const trim = (n) => String(Math.round(n * 100) / 100);

/**
 * CSS keyframes from `[percent, declarations]` pairs. Percentages are sorted and clamped, and a
 * repeated percentage keeps the last declaration, because duplicate stops are easy to produce
 * when they come from simulated times.
 */
export function keyframes(name, stops) {
  const byPercent = new Map();
  for (const [percent, declarations] of stops) {
    byPercent.set(trim(Math.min(100, Math.max(0, percent))), declarations);
  }
  const body = [...byPercent]
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([percent, declarations]) => `${percent}%{${declarations}}`)
    .join('');
  return `@keyframes ${name}{${body}}`;
}

/**
 * A number that counts through `stops` (`[percent of the loop, value]`) by stepping a strip of
 * text behind a window. With animation off it rests on the last value.
 * Returns `{ css, defs, body }` for `plate()`.
 */
export function counter({ id, x, y, size, stops, duration, anchor = 'start', display = true, cls = 'ink', format = (v) => v.toLocaleString('en-US') }) {
  const rowHeight = Math.ceil(size * 1.3);
  const labels = stops.map(([, value]) => format(value));
  const measure = display ? displayWidth : monoTextWidth;
  const width = Math.ceil(Math.max(0, ...labels.map((label) => measure(label, size)))) + 8;
  const left = anchor === 'end' ? x - width + 4 : anchor === 'middle' ? x - width / 2 : x - 4;
  const rest = -(stops.length - 1) * rowHeight;
  return {
    css: `.${id}{transform:translateY(${rest}px);animation:${id} ${duration}s step-end infinite;}${keyframes(id, stops.map(([percent], i) => [percent, `transform:translateY(${-i * rowHeight}px)`]))}`,
    defs: `<clipPath id="${id}-window"><rect x="${trim(left)}" y="${trim(y - size)}" width="${width}" height="${rowHeight}"/></clipPath>`,
    body: `<g clip-path="url(#${id}-window)"><g class="${id}">${labels.map((label, i) => `<text x="${x}" y="${trim(y + i * rowHeight)}" class="${display ? 'd' : 'm'} ${cls}" font-size="${size}" text-anchor="${anchor}">${label}</text>`).join('')}</g></g>`,
  };
}
