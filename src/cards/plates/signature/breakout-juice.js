import { displayWidth, plateText } from '../../../svg/plate.js';
import { keyframes } from './motion.js';
import { BOSS_HITS, COURT_TOP, LASER_REACH, LOOP_S, PADDLE_Y, PLAY_END, WIDTH } from './breakout-sim.js';

/** Everything that reacts to the game: shards, trails, squash, shake, the boss, the capsule, the laser, the letters. */

const r1 = (n) => Math.round(n * 10) / 10;
const pct = (t) => (t / LOOP_S) * 100;
/** The wall is rebuilt here, so anything the game changed has to be back by then. */
const REBUILD = 17.2;

/** One burst per broken brick, biggest days first, all on one shared keyframe shifted by a negative delay. */
export function shards(bricks, budget, { colorOf, timeOf }) {
  const bursts = [...bricks].sort((a, b) => b.count - a.count || a.id - b.id).slice(0, Math.max(0, budget));
  const css = `.bk-s{transform-box:fill-box;transform-origin:center;opacity:0;animation:bk-s ${LOOP_S}s linear infinite}${keyframes('bk-s', [
    [0, 'opacity:1;transform:scale(.35)'], [0.9, 'opacity:1;transform:translateY(-4px) scale(1.5) rotate(20deg)'],
    [2.6, 'opacity:0;transform:translateY(46px) scale(2.1) rotate(64deg)'], [100, 'opacity:0;transform:translateY(46px) scale(2.1)'],
  ])}`;
  const body = bursts.map((b) => `<path class="bk-s" style="animation-delay:${r1(timeOf(b) - LOOP_S)}s" fill="${colorOf(b)}" d="M${r1(b.cx - 13)} ${r1(b.cy - 8)}l7 2-5 5zM${r1(b.cx + 12)} ${r1(b.cy - 11)}l3 7-7-2zM${r1(b.cx - 9)} ${r1(b.cy + 9)}l6-4 1 7zM${r1(b.cx + 8)} ${r1(b.cy + 7)}l7 3-6 4z"/>`).join('');
  return { css, body };
}

/** Squashes the paddle at each catch; catches closer than a tenth of a second share one squash. */
export function squash(catches) {
  const stops = [[0, 'transform:scale(1,1)']];
  let last = -1;
  for (const { t } of [...catches].sort((a, b) => a.t - b.t)) {
    if (t - last < 0.24 || t < 0.06) continue;
    stops.push([pct(t - 0.05), 'transform:scale(1,1)'], [pct(t + 0.02), 'transform:scale(1.1,.62)'], [pct(t + 0.15), 'transform:scale(1,1)']);
    last = t;
  }
  return `.bk-sq{transform-box:fill-box;transform-origin:50% 100%;animation:bk-sq ${LOOP_S}s linear infinite}${keyframes('bk-sq', stops)}`;
}

/** One short shake of the court when the boss falls. */
export function shake(t) {
  const still = 'transform:translate(0,0)';
  return `.bk-court{animation:bk-court ${LOOP_S}s linear infinite}${keyframes('bk-court', [
    [0, still], [pct(t), still], [pct(t + 0.05), 'transform:translate(-9px,6px)'], [pct(t + 0.11), 'transform:translate(8px,-5px)'],
    [pct(t + 0.17), 'transform:translate(-5px,3px)'], [pct(t + 0.24), 'transform:translate(3px,-2px)'], [pct(t + 0.32), still], [100, still],
  ])}`;
}

/** Cracks that appear on the boss at each hit before the last. */
export function cracks(boss, hits, ink) {
  const { x0, y0, w, h } = boss;
  const at = (fx, fy) => `${r1(x0 + w * fx)} ${r1(y0 + h * fy)}`;
  const paths = [`M${at(0.1, 0)}L${at(0.4, 0.35)}L${at(0.22, 0.62)}L${at(0.5, 1)}`, `M${at(1, 0.2)}L${at(0.62, 0.42)}L${at(0.8, 0.7)}L${at(0.6, 1)}M${at(0.4, 0.35)}L${at(0.62, 0.42)}`];
  return hits.slice(0, BOSS_HITS - 1).reduce((out, t, i) => ({
    css: `${out.css}.bk-cr${i}{animation:bk-cr${i} ${LOOP_S}s step-end infinite}${keyframes(`bk-cr${i}`, [[0, 'opacity:0'], [pct(t), 'opacity:1'], [pct(REBUILD - 0.3), 'opacity:0'], [100, 'opacity:0']])}`,
    body: `${out.body}<path class="bk-cr${i}" d="${paths[i]}" fill="none" stroke="${ink}" stroke-width="2.4"/>`,
  }), { css: '', body: '' });
}

/** The falling capsule, the cannons it mounts and the two beams that sweep the wall. */
export function power({ capsule, laser }, { accent, ink, beam, text }) {
  if (!laser) return { css: '', capsule: '', cannons: '', beams: '' };
  const armed = capsule ? capsule.t1 : laser.start - 0.2;
  let css = `.bk-arm{opacity:0;animation:bk-arm ${LOOP_S}s step-end infinite}${keyframes('bk-arm', [[0, 'opacity:0'], [pct(armed), 'opacity:1'], [pct(14.2), 'opacity:0'], [100, 'opacity:0']])}
.bk-beam{opacity:0;animation:bk-beam ${LOOP_S}s step-end infinite}${keyframes('bk-beam', [[0, 'opacity:0'], [pct(laser.start), 'opacity:1'], [pct(laser.end), 'opacity:0'], [100, 'opacity:0']])}
.bk-flick{animation:bk-flick .16s linear infinite}${keyframes('bk-flick', [[0, 'opacity:1'], [50, 'opacity:.55'], [100, 'opacity:1']])}`;
  let pill = '';
  if (capsule) {
    const { t0, x0, y0, t1, x1 } = capsule;
    const start = `transform:translate(${r1(x0)}px,${r1(y0)}px)`;
    css += `.bk-cap{opacity:0;animation:bk-cap ${LOOP_S}s linear infinite}${keyframes('bk-cap', [
      [0, `opacity:0;${start}`], [pct(t0), `opacity:0;${start}`], [pct(t0 + 0.02), `opacity:1;${start}`],
      [pct(t0 + 0.2), `opacity:1;transform:translate(${r1(x0 + (x1 - x0) * 0.16)}px,${r1(y0 - 14)}px)`],
      [pct(t1), `opacity:1;transform:translate(${r1(x1)}px,${PADDLE_Y - 6}px)`], [pct(t1 + 0.02), `opacity:0;transform:translate(${r1(x1)}px,${PADDLE_Y - 6}px)`], [100, `opacity:0;${start}`],
    ])}`;
    pill = `<g class="bk-cap"><rect x="-35" y="-13" width="70" height="26" rx="13" fill="${accent}" stroke="${text}" stroke-width="3"/><text y="5.5" class="m" font-size="15" text-anchor="middle" fill="${ink}">LASER</text></g>`;
  }
  const cannon = (x) => `<path d="M${x - 8} ${PADDLE_Y + 3}v-9h4v-8h8v8h4v9z" fill="${accent}"/>`;
  const ray = (x) => `<path d="M${x} ${PADDLE_Y - 14}V${COURT_TOP}" stroke="${accent}" stroke-width="9"/><path d="M${x} ${PADDLE_Y - 14}V${COURT_TOP}" stroke="${beam}" stroke-width="3.4"/>`;
  return {
    css,
    capsule: pill,
    cannons: `<g class="bk-arm">${cannon(-LASER_REACH)}${cannon(LASER_REACH)}</g>`,
    beams: `<g class="bk-beam"><g class="bk-flick">${ray(-LASER_REACH)}${ray(LASER_REACH)}</g></g>`,
  };
}

/** Each letter waits dim behind its bricks and lights up when the last of them is gone. */
export function letters(layout, bricks, { dim, lit, pop }) {
  const size = layout.nameSize;
  let cursor = WIDTH / 2 - displayWidth(layout.nameShown, size) / 2;
  let css = '.bk-l{transform-box:fill-box;transform-origin:50% 60%}';
  const body = [...layout.nameShown].map((char, i) => {
    const width = displayWidth(char, size);
    const x = cursor;
    cursor += width;
    if (char === ' ') return '';
    const own = bricks.filter((b) => b.x1 > x + width * 0.06 && b.x0 < x + width * 0.94);
    const text = plateText(r1(x), layout.nameBaseline, char, `d ink bk-l bk-l${i}`, `font-size="${r1(size)}"`);
    if (!own.length) return text;
    const t = Math.min(PLAY_END, Math.max(...own.map((b) => b.breakTime)));
    css += `.bk-l${i}{animation:bk-l${i} ${LOOP_S}s linear infinite}${keyframes(`bk-l${i}`, [
      [0, `fill:${dim};transform:scale(1)`], [pct(t), `fill:${dim};transform:scale(1)`], [pct(t + 0.04), `fill:${pop};transform:scale(1.09)`],
      [pct(t + 0.22), `fill:${lit};transform:scale(.985)`], [pct(t + 0.34), `fill:${lit};transform:scale(1)`],
      [pct(REBUILD), `fill:${lit};transform:scale(1)`], [pct(REBUILD + 0.35), `fill:${dim};transform:scale(1)`], [100, `fill:${dim};transform:scale(1)`],
    ])}`;
    return text;
  }).join('');
  return { css, body };
}
