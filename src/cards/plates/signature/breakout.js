import { escapeXml } from '../../../svg/escape.js';
import {
  fitMonoText,
  inkOn,
  mixColor,
  monoTextWidth,
  plate,
  plateText,
} from '../../../svg/plate.js';
import { counter, keyframes } from './motion.js';
import {
  BALL_R,
  BREAK_DUR,
  CATCH_Y,
  COURT_LEFT,
  COURT_RIGHT,
  COURT_TOP,
  HEIGHT,
  INNER,
  LOOP_S,
  MAX_SIM_ATTEMPTS,
  MAX_X,
  MIN_X,
  MIN_Y,
  PAD,
  PADDLE_H,
  PADDLE_HALF_W,
  PADDLE_W,
  PADDLE_Y,
  PLAY_END,
  WIDTH,
  breakoutLayout,
  simulateBreakout,
} from './breakout-sim.js';
import { cracks, letters, power, shake, shards, squash } from './breakout-juice.js';

export { MAX_SIM_ATTEMPTS, breakoutLayout, simulateBreakout };

const r1 = (n) => Math.round(n * 10) / 10;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const pct = (t) => (t / LOOP_S) * 100;
const isHex = (c) => /^#[0-9a-f]{6}$/i.test(String(c || ''));

function safeMix(a, b, amount, fallback) {
  if (isHex(a) && isHex(b)) return mixColor(a, b, amount);
  return isHex(fallback) ? fallback : (isHex(a) ? a : '#FF7A2F');
}

function safeInkOn(fill, fallback = '#FFF8EE') {
  return isHex(fill) ? inkOn(fill) : fallback;
}

function isDarkHex(hex) {
  if (!isHex(hex)) return true;
  const v = hex.slice(1);
  const r = parseInt(v.slice(0, 2), 16);
  const g = parseInt(v.slice(2, 4), 16);
  const b = parseInt(v.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 140;
}

function brickPalette(theme) {
  const bg = isHex(theme.bg) ? theme.bg : '#0A2A8C';
  const dark = isDarkHex(bg);
  const bar = isHex(theme.barBg) ? theme.barBg : (dark ? '#1E3D9E' : '#E6DFCF');
  const accent = isHex(theme.accent) ? theme.accent : '#FF7A2F';
  const text = isHex(theme.text) ? theme.text : (dark ? '#F6F2E7' : '#1F1B16');
  const sec = isHex(theme.secondaryText) ? theme.secondaryText : (dark ? '#B4C5F0' : '#665D52');

  const tiers = dark
    ? [
      safeMix(bar, sec, 0.42, bar),
      safeMix(bar, sec, 0.72, bar),
      safeMix(bar, accent, 0.56, accent),
      safeMix(bar, accent, 0.76, accent),
      safeMix(accent, bg, 0.12, accent),
    ]
    : [
      safeMix(bar, sec, 0.18, bar),
      safeMix(bar, accent, 0.30, bar),
      safeMix(bar, accent, 0.52, accent),
      safeMix(bar, accent, 0.74, accent),
      safeMix(accent, text, 0.12, accent),
    ];

  return {
    bg,
    dark,
    bar,
    accent,
    text,
    sec,
    tiers,
    peakFill: accent,
    peakPip: dark ? safeMix(bg, '#000000', 0.35, '#071B5E') : text,
    peakOutline: dark ? text : bg,
    flash: dark ? text : '#FFFFFF',
  };
}

function tierOf(brick, maxCount) {
  if (brick.isPeak) return 'p';
  const norm = Math.pow(brick.count / Math.max(1, maxCount), 0.55);
  if (norm < 0.20) return '1';
  if (norm < 0.36) return '2';
  if (norm < 0.54) return '3';
  if (norm < 0.76) return '4';
  return '5';
}

function buildBrickKeyframes(buckets, flashColor) {
  const css = [];
  for (const bt of buckets) {
    const pre = Math.max(0, bt - 0.02);
    const hold = Math.min(PLAY_END + 0.1, bt + 0.08);
    const gone = Math.min(PLAY_END + 0.4, bt + BREAK_DUR);
    const cls = `bk-b${Math.round(bt * 10)}`;
    const kf = keyframes(cls, [
      [0, 'opacity:1;transform:none;fill:var(--bk-c)'],
      [pct(pre), 'opacity:1;transform:none;fill:var(--bk-c)'],
      [pct(bt), `opacity:1;transform:translateY(-2px) scale(1.18);fill:${flashColor}`],
      [pct(hold), `opacity:1;transform:translateY(1px) scale(1.08);fill:${flashColor}`],
      [pct(gone), 'opacity:0;transform:translateY(28px) scale(0.12);fill:var(--bk-c)'],
      [pct(16.85), 'opacity:0;transform:none'],
      [pct(16.90), 'opacity:1;transform:none'],
      [100, 'opacity:1;transform:none;fill:var(--bk-c)'],
    ]);
    css.push(`.${cls}{animation:${cls} ${LOOP_S}s linear infinite,bk-drop ${LOOP_S}s linear var(--bk-d,0s) infinite;}${kf}`);
  }
  return css.join('');
}

function buildBallKeyframes(ball, hasBricks) {
  const first = ball.points[0];
  const second = ball.points[1] || first;
  const spawned = ball.spawnTime > 0.001;

  const stops = [];
  if (spawned) {
    stops.push([0, `opacity:0;transform:translate(${r1(first.x)}px,${r1(first.y)}px)`]);
    stops.push([pct(Math.max(0, ball.spawnTime - 0.01)), `opacity:0;transform:translate(${r1(first.x)}px,${r1(first.y)}px)`]);
  }
  for (let i = 0; i < ball.points.length; i++) {
    const p = ball.points[i];
    stops.push([pct(p.t), `${i === 0 ? 'opacity:1;' : ''}transform:translate(${r1(p.x)}px,${r1(p.y)}px)`]);
  }

  const last = ball.points[ball.points.length - 1];
  const prev = ball.points[ball.points.length - 2] || last;
  const endDt = Math.max(1e-4, last.t - prev.t);
  const coastX = clamp(last.x + ((last.x - prev.x) / endDt) * 0.28, MIN_X, MAX_X);
  const coastY = clamp(last.y + ((last.y - prev.y) / endDt) * 0.28, MIN_Y, CATCH_Y);

  if (hasBricks) {
    stops.push([pct(last.t + 0.1), `opacity:1;transform:translate(${r1((last.x + coastX) / 2)}px,${r1((last.y + coastY) / 2)}px)`]);
    stops.push([pct(last.t + 0.38), `opacity:0;transform:translate(${r1(coastX)}px,${r1(coastY)}px)`]);
  } else {
    stops.push([pct(last.t + 0.05), `opacity:1;transform:translate(${r1(last.x)}px,${r1(last.y)}px)`]);
    stops.push([pct(last.t + 0.35), `opacity:0;transform:translate(${r1(coastX)}px,${r1(coastY)}px)`]);
  }

  if (spawned) {
    stops.push([100, `opacity:0;transform:translate(${r1(first.x)}px,${r1(first.y)}px)`]);
  } else {
    const segDt = Math.max(1e-4, second.t - first.t);
    const vx0 = (second.x - first.x) / segDt;
    const vy0 = (second.y - first.y) / segDt;
    const lead = clamp(vy0 < -10 ? (CATCH_Y - first.y) / (-vy0) : 0.28, 0.14, 0.45);
    const preX = clamp(first.x - vx0 * lead, MIN_X, MAX_X);
    const preY = clamp(first.y - vy0 * lead, MIN_Y, CATCH_Y);
    const launchStart = LOOP_S - lead;
    const appearT = Math.min(launchStart - 0.06, 19.32);

    stops.push([pct(appearT - 0.05), `opacity:0;transform:translate(${r1(preX)}px,${r1(CATCH_Y)}px)`]);
    stops.push([pct(appearT + 0.12), `opacity:1;transform:translate(${r1(preX)}px,${r1(preY)}px)`]);
    stops.push([pct(launchStart), `opacity:1;transform:translate(${r1(preX)}px,${r1(preY)}px)`]);
    stops.push([100, `opacity:1;transform:translate(${r1(first.x)}px,${r1(first.y)}px)`]);
  }
  return keyframes(`bk-ball-${ball.id}`, stops);
}

function buildPaddleKeyframes(paddleTrack) {
  const stops = paddleTrack.map((p) => [pct(p.t), `transform:translateX(${r1(p.x)}px)`]);
  const startX = paddleTrack[0]?.x ?? WIDTH / 2;
  stops.push([pct(13.8), `transform:translateX(${WIDTH / 2}px)`]);
  stops.push([pct(18.8), `transform:translateX(${WIDTH / 2}px)`]);
  stops.push([pct(19.65), `transform:translateX(${r1(startX)}px)`]);
  stops.push([100, `transform:translateX(${r1(startX)}px)`]);
  return keyframes('bk-paddle', stops);
}

function renderMonthLabels(facts, layout, hasBricks) {
  if (!hasBricks || !facts.months.length || layout.wallTop < COURT_TOP + 26) return '';
  let lastLabelX = -100;
  const items = [];
  for (const m of facts.months) {
    if (!m.label || !m.days.length) continue;
    const col = clamp(m.days[0].week ?? 0, 0, layout.cols - 1);
    const lx = r1(COURT_LEFT + col * layout.cellW + 2);
    if (lx - lastLabelX < 38 || lx > COURT_RIGHT - 42) continue;
    lastLabelX = lx;
    items.push(plateText(lx, layout.wallTop - 10, m.label, 'm mut', 'font-size="15" opacity="0.82"'));
  }
  return items.join('');
}

function renderPeakPopup(sim, facts, pal) {
  if (!sim.peakBrick || !facts.peak) return { css: '', body: '' };
  const label = `+${facts.peak.count.toLocaleString('en-US')}`;
  const popW = Math.ceil(monoTextWidth(label, 22)) + 26;
  const popH = 38;
  const popX = clamp(sim.peakBrick.cx, COURT_LEFT + popW / 2 + 10, COURT_RIGHT - popW / 2 - 10);
  const popY = clamp(sim.peakBrick.cy - 8, COURT_TOP + popH + 14, PADDLE_Y - 36);
  const pt = clamp(Math.round(sim.peakBrick.breakTime * 10) / 10, 0.1, PLAY_END - 0.2);
  const popEnd = Math.min(13.75, pt + 1.9);
  const popHold = Math.min(popEnd - 0.25, pt + 1.35);
  const popInk = safeInkOn(pal.accent);

  return {
    css: `.bk-peak{opacity:0;animation:bk-peak ${LOOP_S}s ease-out infinite;}${keyframes('bk-peak', [
      [0, `opacity:0;transform:translate(${r1(popX)}px,${r1(popY + 8)}px) scale(0.72)`],
      [pct(Math.max(0, pt - 0.04)), `opacity:0;transform:translate(${r1(popX)}px,${r1(popY + 8)}px) scale(0.72)`],
      [pct(pt + 0.08), `opacity:1;transform:translate(${r1(popX)}px,${r1(popY - 12)}px) scale(1.14)`],
      [pct(Math.min(popHold, pt + 0.24)), `opacity:1;transform:translate(${r1(popX)}px,${r1(popY - 24)}px) scale(1)`],
      [pct(popHold), `opacity:1;transform:translate(${r1(popX)}px,${r1(popY - 36)}px) scale(1)`],
      [pct(popEnd), `opacity:0;transform:translate(${r1(popX)}px,${r1(popY - 48)}px) scale(0.95)`],
      [100, `opacity:0;transform:translate(${r1(popX)}px,${r1(popY + 8)}px) scale(0.72)`],
    ])}`,
    body: `<g class="bk-peak"><rect x="${r1(-popW / 2)}" y="${r1(-popH / 2)}" width="${popW}" height="${popH}" rx="6" fill="${pal.accent}" stroke="${pal.bg}" stroke-width="2.5"/><text x="0" y="8" class="m" font-size="22" font-weight="700" text-anchor="middle" fill="${popInk}">${escapeXml(label)}</text></g>`,
  };
}

export function renderBreakout(facts, theme) {
  const layout = breakoutLayout(facts);
  const sim = simulateBreakout(facts, layout);
  const pal = brickPalette(theme);
  const hasBricks = sim.bricks.length > 0;
  const railColor = safeMix(pal.bg, pal.text, 0.22, theme.subtleBorder || pal.bar);
  const courtTint = theme.bg === 'transparent' ? 'none' : safeMix(pal.bg, pal.dark ? '#000000' : pal.text, pal.dark ? 0.16 : 0.035, pal.bg);

  const scoreCounter = counter({
    id: 'bk-score',
    x: WIDTH / 2,
    y: 74,
    size: 44,
    anchor: 'middle',
    display: true,
    cls: 'ink',
    duration: LOOP_S,
    stops: sim.scoreStops.map(([bt, value]) => [pct(bt), value]),
  });

  const usedBuckets = new Set();
  const breakAt = (b) => clamp(Math.round(b.breakTime * 10) / 10, 0.1, PLAY_END);
  const boss = sim.peakBrick;
  const cracked = boss ? cracks(boss, sim.bossHits, pal.peakPip) : { css: '', body: '' };
  const brickEls = [...sim.bricks].sort((a, b) => a.isPeak - b.isPeak).map((b) => {
    const bt = breakAt(b);
    usedBuckets.add(bt);
    const bCls = `bk-b${Math.round(bt * 10)}`;
    const tCls = `bk-t${tierOf(b, facts.maxCount)}`;
    const hCls = sim.posterBricksHidden.has(b.id) ? ' bk-h' : '';
    const cCls = `bk-c${b.col}`;
    const rx = r1(Math.min(2.4, b.h * 0.22));
    if (b.isPeak) {
      const inset = 0.8;
      return `<g class="bk-k ${tCls} ${bCls} ${cCls}${hCls}"><rect x="${r1(b.x0)}" y="${r1(b.y0)}" width="${r1(b.w)}" height="${r1(b.h)}" rx="${rx}"/><rect class="bk-peak-ring" x="${r1(b.x0 + inset)}" y="${r1(b.y0 + inset)}" width="${r1(Math.max(2, b.w - inset * 2))}" height="${r1(Math.max(2, b.h - inset * 2))}" rx="${rx}" fill="none" stroke="${pal.peakOutline}" stroke-width="2.2"/>${cracked.body}</g>`;
    }
    return `<rect class="bk-k ${tCls} ${bCls} ${cCls}${hCls}" x="${r1(b.x0)}" y="${r1(b.y0)}" width="${r1(b.w)}" height="${r1(b.h)}" rx="${rx}"/>`;
  }).join('');

  const colStep = 1.8 / Math.max(1, layout.cols - 1);
  const colCss = Array.from({ length: layout.cols }, (_, c) => `.bk-c${c}{--bk-d:${(c * colStep).toFixed(3)}s;}`).join('');
  const dropKf = keyframes('bk-drop', [
    [0, 'translate:0px 0px'],
    [pct(14.0), 'translate:0px 0px'],
    [pct(14.06), 'translate:0px -430px'],
    [pct(17.12), 'translate:0px -430px'],
    [pct(17.28), 'translate:0px -120px'],
    [pct(17.44), 'translate:0px -12px'],
    [pct(17.52), 'translate:0px 0px'],
    [100, 'translate:0px 0px'],
  ]);

  const peakBlinkKf = keyframes('bk-blink', [[0, 'opacity:1'], [50, 'opacity:0.18'], [100, 'opacity:1']]);
  const clearCenterY = Math.round(layout.wallBottom + (PADDLE_Y - layout.wallBottom) * 0.44);
  const clearStats = fitMonoText(`${facts.activeDays.toLocaleString('en-US')} ACTIVE DAYS  /  ${facts.maxStreak} DAY BEST STREAK`, 18, INNER - 60);
  const clearKf = hasBricks ? keyframes('bk-clear', [[0, 'opacity:0;transform:translateY(10px)'], [pct(13.7), 'opacity:0;transform:translateY(10px)'], [pct(13.95), 'opacity:1;transform:translateY(0px)'], [pct(17.05), 'opacity:1;transform:translateY(0px)'], [pct(17.3), 'opacity:0;transform:translateY(-6px)'], [100, 'opacity:0;transform:translateY(10px)']]) : '';
  const word = letters(layout, sim.bricks, { dim: safeMix(pal.bg, pal.text, 0.2, pal.bar), lit: pal.text, pop: pal.accent });
  const burst = shards(sim.bricks, 350 - sim.bricks.length, { timeOf: breakAt, colorOf: (b) => (b.isPeak ? pal.accent : pal.tiers[Number(tierOf(b, facts.maxCount)) - 1]) });
  const gear = power(sim, { accent: pal.accent, ink: safeInkOn(pal.accent), beam: pal.dark ? pal.text : '#FFFFFF', text: pal.text });
  const peakPop = renderPeakPopup(sim, facts, pal);

  const ballEls = sim.balls.map((ball, idx) => {
    const pos = sim.posterBalls[idx] || ball.points[0];
    const isHot = idx % 2 === 0;
    const ghosts = [[0.085, 0.5, 0.28], [0.045, 0.74, 0.5]].map(([lag, size, alpha]) =>
      `<g class="bk-ball-${idx} bk-ghost" style="animation-delay:${r1((lag - LOOP_S) * 100) / 100}s"><circle r="${r1(BALL_R * size)}" fill="${isHot ? pal.accent : pal.text}" fill-opacity="${alpha}"/></g>`).join('');
    return `${ghosts}<g class="bk-ball bk-ball-${idx}" style="transform:translate(${r1(pos.x)}px,${r1(pos.y)}px)"><circle r="${r1(BALL_R + 2.6)}" fill="${pal.bg}"/><circle r="${BALL_R}" fill="${isHot ? pal.accent : pal.text}"/><circle r="3.4" fill="${isHot ? pal.flash : pal.accent}"/></g>`;
  }).join('');

  const hudName = fitMonoText(facts.name, 22, 365);
  const hiValue = facts.peak ? fitMonoText(`${facts.peak.count.toLocaleString('en-US')} ON ${facts.peak.label}`, 22, 365) : 'NO ACTIVITY';
  const footLeft = fitMonoText(facts.range || facts.role, 15, 360);
  const footLogin = facts.login ? `${fitMonoText(`@${facts.login}`, 15, 220)}  ·  ` : '';
  const footRight = fitMonoText(`${footLogin}${facts.activeDays.toLocaleString('en-US')} ACTIVE DAYS  ·  ${facts.maxStreak}D STREAK`, 15, 720);

  const badgeW = 320;
  const badgeH = 44;
  const badgeInk = safeInkOn(pal.accent);
  const courtH = PADDLE_Y - COURT_TOP + PADDLE_H + 10;

  const css = `
    .bk-k{transform-box:fill-box;transform-origin:center;fill:var(--bk-c);}
    .bk-h{opacity:0;}
    .bk-t1{--bk-c:${pal.tiers[0]};}.bk-t2{--bk-c:${pal.tiers[1]};}.bk-t3{--bk-c:${pal.tiers[2]};}.bk-t4{--bk-c:${pal.tiers[3]};}.bk-t5{--bk-c:${pal.tiers[4]};}.bk-tp{--bk-c:${pal.peakFill};}
    .bk-peak-ring{animation:bk-blink 1.2s ease-in-out infinite;}${peakBlinkKf}
    ${colCss}${dropKf}${buildBrickKeyframes([...usedBuckets].sort((a, b) => a - b), pal.flash)}
    ${sim.balls.map((_, idx) => `.bk-ball-${idx}{animation:bk-ball-${idx} ${LOOP_S}s linear infinite;}`).join('')}
    ${sim.balls.map((ball) => buildBallKeyframes(ball, hasBricks)).join('')}
    .bk-paddle{transform:translateX(${r1(sim.posterPaddleX)}px);animation:bk-paddle ${LOOP_S}s linear infinite;}${buildPaddleKeyframes(sim.paddleTrack)}
    .bk-ghost{opacity:0;}
    ${word.css}${burst.css}${cracked.css}${gear.css}${squash(sim.catches)}${boss ? shake(boss.breakTime) : ''}
    .bk-clear{opacity:0;${hasBricks ? `animation:bk-clear ${LOOP_S}s ease-out infinite;` : ''}}${clearKf}
    ${peakPop.css}${scoreCounter.css}
  `;

  const defs = `<clipPath id="bk-court-clip"><rect x="${COURT_LEFT}" y="${COURT_TOP}" width="${INNER}" height="${courtH}"/></clipPath>${scoreCounter.defs}`;

  const body = `
    ${plateText(PAD, 26, '1UP', 'm hot', 'font-size="15"')}
    ${plateText(PAD, 66, hudName, 'm ink', 'font-size="22"')}
    ${plateText(WIDTH / 2, 26, 'SCORE', 'm mut', 'font-size="15" text-anchor="middle"')}
    ${scoreCounter.body}
    ${plateText(WIDTH - PAD, 26, 'HI-SCORE', 'm hot', 'font-size="15" text-anchor="end"')}
    ${plateText(WIDTH - PAD, 66, hiValue, 'm ink', 'font-size="22" text-anchor="end"')}
    ${courtTint !== 'none' ? `<rect x="${COURT_LEFT}" y="${COURT_TOP}" width="${INNER}" height="${courtH}" fill="${courtTint}"/>` : ''}
    <path d="M${COURT_LEFT - 1} ${COURT_TOP + courtH}V${COURT_TOP - 1}H${COURT_RIGHT + 1}V${COURT_TOP + courtH}" stroke="${railColor}" stroke-width="2" fill="none"/>
    <path d="M${COURT_LEFT - 1} ${COURT_TOP + 14}V${COURT_TOP - 1}H${COURT_LEFT + 14}M${COURT_RIGHT - 14} ${COURT_TOP - 1}H${COURT_RIGHT + 1}V${COURT_TOP + 14}" stroke="${pal.accent}" stroke-width="2.5" fill="none"/>
    <line x1="${COURT_LEFT}" y1="${COURT_TOP + courtH}" x2="${COURT_RIGHT}" y2="${COURT_TOP + courtH}" stroke="${railColor}" stroke-width="1" stroke-dasharray="6 6"/>
    <g clip-path="url(#bk-court-clip)">
      ${renderMonthLabels(facts, layout, hasBricks)}
      <g class="bk-court">${word.body}
      <g>${brickEls}</g><g>${burst.body}</g></g>
      ${gear.capsule}
      ${peakPop.body}
      ${hasBricks ? `<g class="bk-clear"><rect x="${WIDTH / 2 - badgeW / 2}" y="${clearCenterY - 28}" width="${badgeW}" height="${badgeH}" rx="6" fill="${pal.accent}"/><text x="${WIDTH / 2}" y="${clearCenterY + 7}" class="d" font-size="36" text-anchor="middle" fill="${badgeInk}" letter-spacing="2.5">YEAR CLEARED</text>${plateText(WIDTH / 2, clearCenterY + 42, clearStats, 'm ink', 'font-size="18" text-anchor="middle"')}</g>` : `<g><text x="${WIDTH / 2}" y="${clearCenterY}" class="m mut" font-size="16" text-anchor="middle">${escapeXml('0 ACTIVE DAYS  ·  NO BRICKS ON THE WALL')}</text></g>`}
      ${ballEls}
      <g class="bk-paddle">${gear.beams}<g class="bk-sq">${gear.cannons}<rect x="${r1(-PADDLE_HALF_W)}" y="${PADDLE_Y}" width="${PADDLE_W}" height="${PADDLE_H}" rx="8.5" fill="${pal.text}"/><rect x="${r1(-PADDLE_HALF_W * 0.44)}" y="${PADDLE_Y + 4}" width="${r1(PADDLE_W * 0.44)}" height="${PADDLE_H - 8}" rx="4.5" fill="${pal.accent}"/></g></g>
    </g>
    ${plateText(PAD, 570, footLeft, 'm mut', 'font-size="15"')}
    ${plateText(WIDTH - PAD, 570, footRight, 'm mut', 'font-size="15" text-anchor="end"')}
  `;

  return plate({ height: HEIGHT, title: facts.title, theme, css, defs, body });
}
