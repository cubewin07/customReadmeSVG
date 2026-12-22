import { displayWidth, plateText } from '../../../svg/plate.js';
import { keyframes } from './motion.js';

/** What moves around the surfer: his poses, the sun, the shark, and the letters that feel the wave. */

const r1 = (n) => Math.round(n * 10) / 10;

/** Head, limbs and torso per pose, feet on the board at y=20. `stand` is the sculpted path in surf.js. */
const POSES = {
  crouch: { head: [17, -11], torso: 'M-5 9 Q0 0 8 -4', limbs: 'M8 -4L26 -3L37 -10M7 -4L-12 -12L-27 -7M-5 9L15 5L13 20M-5 9L-19 5L-20 20' },
  carve: { head: [-13, -27], torso: 'M1 6 Q-4 -5 -9 -14', limbs: 'M-9 -14L11 -20L28 -30M-9 -14L-25 -5L-37 8M1 6L14 8L14 20M1 6L-13 9L-20 20' },
  grab: { head: [14, -21], torso: 'M-1 5 Q1 -4 7 -11', limbs: 'M7 -11L22 -27L27 -43M6 -10L-5 4L-7 21M-1 5L17 0L14 20M-1 5L-18 -1L-20 20' },
};

export function poseDefs() {
  return Object.entries(POSES).map(([name, { head, torso, limbs }]) =>
    `<g id="surf-pose-${name}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${limbs}" stroke-width="8"/><path d="${torso}" stroke-width="13"/><path d="M${head[0]} ${head[1]}h.1" stroke-width="16.5"/></g>`).join('')
    + Object.entries(POSES).map(([name, { head, torso, limbs }]) =>
      `<g id="surf-edge-${name}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${limbs}" stroke-width="14.2"/><path d="${torso}" stroke-width="19.2"/><path d="M${head[0]} ${head[1]}h.1" stroke-width="22.7"/></g>`).join('');
}

/** `timeline` is `[[percent, pose], ...]`; each pose is shown by stepping its opacity. */
export function poses(timeline, loop, { accent, edge, standing, still }) {
  const names = ['stand', ...Object.keys(POSES)];
  const css = names.map((name) => {
    const stops = timeline.map(([p, pose]) => [p, `opacity:${pose === name ? 1 : 0}`]);
    return `.surf-p-${name}{opacity:${name === still ? 1 : 0};animation:surf-p-${name} ${loop}s step-end infinite}${keyframes(`surf-p-${name}`, stops)}`;
  }).join('');
  const body = `<g class="surf-p-stand">${standing}</g>` + Object.keys(POSES).map((name) =>
    `<g class="surf-p-${name}"><use href="#surf-edge-${name}" stroke="${edge}"/><use href="#surf-pose-${name}" stroke="${accent}"/></g>`).join('');
  return { css, body };
}

/** Water thrown off the tail while the board is in the water. */
export function tailSpray(airborne, loop, { foam, edge }) {
  const drops = [[-30, -16, 4.6], [-44, -8, 3.6], [-24, -30, 3.2], [-54, -22, 2.8], [-40, -2, 3]];
  const css = `.surf-tail{opacity:0;animation:surf-tail ${loop}s step-end infinite}${keyframes('surf-tail', airborne)}` + drops.map(([dx, dy], i) =>
    `.surf-t${i}{animation:surf-t${i} .62s ease-out ${r1(-i * 0.13)}s infinite}${keyframes(`surf-t${i}`, [[0, 'transform:translate(0,0) scale(1);opacity:1'], [100, `transform:translate(${dx}px,${dy}px) scale(.3);opacity:0`]])}`).join('');
  const body = `<g class="surf-tail" transform="translate(-38 20)">${drops.map(([, , r], i) => `<circle class="surf-t${i}" r="${r}" fill="${foam}" stroke="${edge}" stroke-width="1.3"/>`).join('')}</g>`;
  return { css, body };
}

/**
 * A print-style sun that rises as the year builds and throws turning rays when the surfer flies.
 * `launch` and `out` are percentages of the loop.
 */
export function sun({ cx, cy, r, launch, out, loop, fill, ray }) {
  const count = 14;
  const reach = 1150;
  const half = Math.PI / count / 2;
  const wedges = Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    return `M0 0L${r1(Math.cos(a - half) * reach)} ${r1(Math.sin(a - half) * reach)}L${r1(Math.cos(a + half) * reach)} ${r1(Math.sin(a + half) * reach)}z`;
  }).join('');
  const css = `
.surf-sun{animation:surf-sun ${loop}s linear infinite}${keyframes('surf-sun', [[0, 'transform:translateY(150px)'], [launch, 'transform:translateY(10px)'], [launch + 1.4, 'transform:translateY(-8px)'], [launch + 3, 'transform:translateY(0)'], [out, 'transform:translateY(0)'], [98.6, 'transform:translateY(230px)'], [98.7, 'transform:translateY(250px)'], [100, 'transform:translateY(150px)']])}
.surf-rays{animation:surf-rays ${loop}s cubic-bezier(.2,1.3,.4,1) infinite}${keyframes('surf-rays', [[0, 'transform:scale(.1);opacity:0'], [launch, 'transform:scale(.1);opacity:0'], [launch + 2.6, 'transform:scale(1);opacity:1'], [out, 'transform:scale(1);opacity:1'], [97, 'transform:scale(1);opacity:0'], [100, 'transform:scale(.1);opacity:0']])}
.surf-turn{animation:surf-turn ${r1(loop / 4)}s linear infinite}@keyframes surf-turn{to{transform:rotate(${r1(360 / count)}deg)}}`;
  const body = `<g transform="translate(${r1(cx)} ${r1(cy)})"><g class="surf-rays"><path class="surf-turn" d="${wedges}" fill="${ray}"/></g><circle class="surf-sun" r="${r}" fill="${fill}"/></g>`;
  return { css, body };
}

/** The longest run of days without a contribution, as `{ days, fromWeek, toWeek }`. */
export function longestGap(days) {
  let best = { days: 0 };
  let start = 0;
  days.forEach((day, i) => {
    if (day.count > 0) start = i + 1;
    else if (i - start + 1 > best.days) best = { days: i - start + 1, fromWeek: days[start].week, toWeek: day.week };
  });
  return best;
}

/** A fin that tails the surfer across the longest quiet stretch. `yAt` is the water line, `timeAt` his clock. */
export function shark({ gap, xs, yAt, timeAt, loop, fill, edge, label }) {
  const mid = (xs[gap.fromWeek] + xs[gap.toWeek]) / 2;
  const from = Math.max(70, Math.min(xs[gap.fromWeek], mid - 130));
  const to = Math.max(xs[gap.toWeek], mid + 130);
  const behind = 118;
  const at = (x) => (timeAt(x + behind) / loop) * 100;
  const steps = 12;
  const stops = [[0, `transform:translate(${r1(from)}px,${r1(yAt(from) + 60)}px)`], [Math.max(0.2, at(from) - 4), `transform:translate(${r1(from)}px,${r1(yAt(from) + 60)}px)`]];
  for (let i = 0; i <= steps; i++) {
    const x = from + ((to - from) * i) / steps;
    stops.push([at(x), `transform:translate(${r1(x)}px,${r1(yAt(x) + (i % 2 ? -3 : 3))}px)`]);
  }
  stops.push([at(to) + 4, `transform:translate(${r1(to + 16)}px,${r1(yAt(to) + 90)}px)`], [98, `transform:translate(${r1(to + 16)}px,${r1(yAt(to) + 90)}px)`], [98.1, `transform:translate(${r1(from)}px,${r1(yAt(from) + 60)}px)`], [100, `transform:translate(${r1(from)}px,${r1(yAt(from) + 60)}px)`]);
  const show = [[0, 'opacity:0'], [Math.max(0.2, at(from) - 2), 'opacity:0'], [at(from), 'opacity:1'], [at(to) + 4, 'opacity:1'], [at(to) + 7, 'opacity:0'], [100, 'opacity:0']];
  return {
    css: `.surf-fin{transform:translate(${r1(mid)}px,${r1(yAt(mid))}px);animation:surf-fin ${loop}s linear infinite}${keyframes('surf-fin', stops)}.surf-gap{animation:surf-gap ${loop}s linear infinite}${keyframes('surf-gap', show)}`,
    fin: `<g class="surf-fin"><g transform="scale(1.45)"><path d="M-30 14C-16 8 -8 -14 22 -40C17 -20 19 -2 30 14L34 44H-34z" fill="${fill}" stroke="${edge}" stroke-width="3" stroke-linejoin="round"/><path d="M6 -12q4 10 3 20M14 -14q2 10 2 20" stroke="${edge}" stroke-width="2" fill="none"/></g></g>`,
    label: `<g class="surf-gap">${label(mid, yAt(mid))}</g>`,
  };
}

/** The name as single letters, so each can jump when the wave lands near it. */
export function letters({ name, x, y, size, peakX, launch, loop }) {
  let cursor = x;
  const body = [...name].map((char) => {
    const width = displayWidth(char, size);
    const distance = Math.abs(cursor + width / 2 - peakX);
    const svg = char === ' ' ? '' : plateText(r1(cursor), y, char, 'd ink surf-l', `font-size="${r1(size)}" style="--k:${r1(Math.max(0.12, 1 - distance / 900))};animation-delay:${r1(distance / 1400)}s"`);
    cursor += width;
    return svg;
  }).join('');
  const jump = (dy, turn) => `transform:translateY(calc(${dy}px * var(--k))) rotate(calc(${turn}deg * var(--k)))`;
  const css = `.surf-l{transform-box:fill-box;transform-origin:50% 100%;animation:surf-l ${loop}s ease-out infinite}${keyframes('surf-l', [[0, jump(0, 0)], [launch - 0.4, jump(0, 0)], [launch + 1, jump(-34, -5)], [launch + 2.6, jump(9, 3)], [launch + 4, jump(-9, -1.4)], [launch + 5.4, jump(0, 0)], [100, jump(0, 0)]])}`;
  return { css, body };
}
