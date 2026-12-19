import { DISPLAY_CAP, PLATE_PAD, PLATE_WIDTH, displayWidth, fitDisplay } from '../../../svg/plate.js';

export const HEIGHT = 590;
export const WIDTH = PLATE_WIDTH;
export const PAD = PLATE_PAD;
export const INNER = WIDTH - PAD * 2;
export const COURT_LEFT = PAD;
export const COURT_RIGHT = WIDTH - PAD;
export const COURT_TOP = 90;
export const PADDLE_Y = 514;
export const PADDLE_W = 152;
export const PADDLE_H = 17;
export const PADDLE_HALF_W = PADDLE_W / 2;
export const BALL_R = 10.2;
export const MIN_X = COURT_LEFT + BALL_R;
export const MAX_X = COURT_RIGHT - BALL_R;
export const MIN_Y = COURT_TOP + BALL_R;
export const CATCH_Y = PADDLE_Y - BALL_R;
export const LOOP_S = 20;
export const PLAY_END = 13.4;
export const BALLS_END = 11.4;
export const LASER_REACH = 60;
export const BOSS_HITS = 3;
export const BREAK_DUR = 0.34;
export const MAX_SIM_ATTEMPTS = 60;

const DT = 0.006;
const PADDLE_MAX_SPEED = 1810;
const MAX_BOUNCE_ANGLE = Math.PI * 0.30;
const SPEEDS = [585, 555, 615, 570, 600, 580];
const SPLIT_ANGLES = [-0.56, -0.34, -0.14, 0.14, 0.34, 0.56];

const r1 = (n) => Math.round(n * 10) / 10;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const distSq = (x, y, b) => (x - clamp(x, b.x0, b.x1)) ** 2 + (y - clamp(y, b.y0, b.y1)) ** 2;

function hashSeed(facts) {
  const key = `${facts.name}|${facts.login}|${facts.total}|${facts.activeDays}|${facts.days.length}`;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  return h || 1;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Computes display-name sizing and the brick-wall grid over the name's cap height. */
export function breakoutLayout(facts) {
  const displayName = facts.name || 'DEVELOPER';
  const nameSize = clamp((INNER / Math.max(1, displayWidth(displayName, 100))) * 100, 96, 314);
  const capHeight = nameSize * DISPLAY_CAP;
  const wallTop = Math.round(126 + Math.max(0, (240 - capHeight) * 0.42));
  const wallBottom = r1(wallTop + capHeight);
  const cols = Math.max(53, facts.weeks.length);
  const rows = 7;
  const cellW = INNER / cols;
  const cellH = capHeight / rows;
  const gapX = 2.6;
  const gapY = clamp(cellH * 0.12, 1.6, 3.2);
  return {
    nameSize, nameShown: fitDisplay(displayName, nameSize, INNER), capHeight, wallTop, wallBottom,
    nameBaseline: Math.round(wallBottom), cols, rows, cellW, cellH, gapX, gapY,
    brickW: r1(cellW - gapX), brickH: r1(cellH - gapY),
  };
}

function buildBricksAndGrid(facts, layout) {
  const bricks = [];
  const peakIndex = facts.peak ? facts.peak.index : -1;
  const w = layout.cellW - layout.gapX;
  const h = layout.cellH - layout.gapY;
  for (const day of facts.days) {
    const count = Math.max(0, Number(day.count) || 0);
    if (count <= 0) continue;
    const col = clamp(day.week ?? 0, 0, layout.cols - 1);
    const row = clamp(day.weekday ?? 0, 0, layout.rows - 1);
    const x0 = COURT_LEFT + col * layout.cellW + layout.gapX / 2;
    const y0 = layout.wallTop + row * layout.cellH + layout.gapY / 2;
    bricks.push({
      id: bricks.length, col, row, count, isPeak: day.index === peakIndex,
      x0, y0, x1: x0 + w, y1: y0 + h, cx: x0 + w / 2, cy: y0 + h / 2, w, h,
      weight: 1 + Math.min(8, count / 12), alive: true, breakTime: null, hitByBall: false,
    });
  }
  const cellHead = new Int16Array(layout.cols * layout.rows).fill(-1);
  const brickNext = new Int16Array(bricks.length).fill(-1);
  for (let i = 0; i < bricks.length; i++) {
    const cell = bricks[i].row * layout.cols + bricks[i].col;
    brickNext[i] = cellHead[cell];
    cellHead[cell] = i;
  }
  return { bricks, grid: { cellHead, brickNext } };
}

/** Exact analytical swept circle-vs-AABB contact fraction in `[0, maxF]`, or `-1`. */
function sweptCircleBrick(x0, y0, dx, dy, maxF, b) {
  let tEnter = -Infinity; let tExit = Infinity;
  for (let axis = 0; axis < 2; axis++) {
    const p = axis ? y0 : x0; const d = axis ? dy : dx;
    const lo = (axis ? b.y0 : b.x0) - BALL_R; const hi = (axis ? b.y1 : b.x1) + BALL_R;
    if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return -1; continue; }
    const a = (lo - p) / d; const c = (hi - p) / d;
    tEnter = Math.max(tEnter, a < c ? a : c);
    tExit = Math.min(tExit, a < c ? c : a);
  }
  if (tEnter > tExit || tExit < 0 || tEnter > maxF) return -1;
  const f0 = tEnter > 0 ? tEnter : 0;
  const px = x0 + f0 * dx; const py = y0 + f0 * dy;
  if ((px >= b.x0 && px <= b.x1) || (py >= b.y0 && py <= b.y1)) return f0;
  const ox = x0 - (px < b.x0 ? b.x0 : b.x1); const oy = y0 - (py < b.y0 ? b.y0 : b.y1);
  const C = ox * ox + oy * oy - BALL_R * BALL_R;
  if (C <= 0) return 0;
  const A = dx * dx + dy * dy; const B = ox * dx + oy * dy;
  const disc = A >= 1e-12 ? B * B - A * C : -1;
  if (disc < 0) return -1;
  const fHit = (-B - Math.sqrt(disc)) / A;
  return fHit >= 0 && fHit <= maxF ? fHit : -1;
}

function reflectX(x, vx, dt) {
  const span = MAX_X - MIN_X;
  const raw = (((x - MIN_X) + vx * dt) % (span * 2) + span * 2) % (span * 2);
  return raw <= span ? MIN_X + raw : MAX_X - (raw - span);
}

function predictLanding(ball) {
  if (ball.vy <= 0) return null;
  const dtLand = (CATCH_Y - ball.y) / ball.vy;
  return dtLand < 0 ? null : { dtLand, xLand: reflectX(ball.x, ball.vx, dtLand) };
}

function estimateReturn(ball, wallMidY) {
  if (ball.vy > 0) return predictLanding(ball);
  const bounceY = Math.min(ball.y - 20, wallMidY);
  const invVy = 1 / Math.max(80, -ball.vy);
  const dtLand = Math.max(0.04, (ball.y - bounceY) * invVy) + (CATCH_Y - bounceY) * invVy;
  return { dtLand, xLand: reflectX(ball.x, ball.vx, dtLand) };
}

/** Optimal 1D backward-interval propagation for catching all descending balls with one paddle. */
function feasibleCatchInterval(landings, paddleMinX, paddleMaxX) {
  const margin = PADDLE_HALF_W - 8;
  let lo = clamp(landings[landings.length - 1].xLand - margin, paddleMinX, paddleMaxX);
  let hi = clamp(landings[landings.length - 1].xLand + margin, paddleMinX, paddleMaxX);
  for (let i = landings.length - 2; i >= 0; i--) {
    const reach = PADDLE_MAX_SPEED * Math.max(0.004, landings[i + 1].dtLand - landings[i].dtLand) * 0.94;
    const ownLo = clamp(landings[i].xLand - margin, paddleMinX, paddleMaxX);
    const ownHi = clamp(landings[i].xLand + margin, paddleMinX, paddleMaxX);
    const iLo = Math.max(ownLo, lo - reach); const iHi = Math.min(ownHi, hi + reach);
    if (iLo <= iHi) { lo = iLo; hi = iHi; } else { lo = ownHi < lo - reach ? ownHi : ownLo; hi = lo; }
  }
  return { lo, hi };
}

function findBreakthroughColumn(bricks, layout) {
  const counts = new Uint8Array(layout.cols);
  const weights = new Float32Array(layout.cols);
  for (let i = 0; i < bricks.length; i++) { counts[bricks[i].col]++; weights[bricks[i].col] += bricks[i].count; }
  const midCol = (layout.cols - 1) / 2;
  let col = Math.round(midCol); let best = -Infinity; let dir = 1;
  for (let c = 8; c < layout.cols - 8; c++) {
    let left = 0; let right = 0;
    for (let k = 1; k <= 10; k++) {
      if (c - k >= 0) left += counts[c - k] * 10 + Math.min(50, weights[c - k]);
      if (c + k < layout.cols) right += counts[c + k] * 10 + Math.min(50, weights[c + k]);
    }
    const side = left > right ? left : right;
    const score = side ? side - counts[c] * 110 - Math.abs(c - midCol) * 6 : -Infinity;
    if (score > best) { best = score; col = c; dir = right >= left ? 1 : -1; }
  }
  return { tunnelX: COURT_LEFT + (col + 0.5) * layout.cellW, tunnelDir: dir };
}

function createInitialBalls(bricks, layout, tunnel, startBalls, rand) {
  const { tunnelX, tunnelDir } = tunnel;
  const nonPeak = bricks.filter((b) => !b.isPeak);
  const pool = nonPeak.length ? nonPeak : bricks;
  const near = pool.filter((b) => b.row >= 3 && (tunnelDir > 0 ? b.cx >= tunnelX - 70 && b.cx <= WIDTH * 0.84 : b.cx <= tunnelX + 70 && b.cx >= WIDTH * 0.16));
  const targets = near.length ? near : pool;
  const arenaH = CATCH_Y - layout.wallBottom;
  const leads = [0.16, 0.52, 0.86];
  const balls = [];
  for (let i = 0; i < startBalls; i++) {
    const speed = SPEEDS[i % SPEEDS.length] + (rand() - 0.5) * 24;
    const lead = clamp(arenaH * (leads[i] ?? 0.5), 14, Math.max(20, arenaH - 10));
    const y = clamp(layout.wallBottom + BALL_R + lead, layout.wallBottom + BALL_R + 10, CATCH_Y - 10);
    let x; let tx; let ty;
    if (bricks.length > 0 && i === 1) {
      x = clamp(tunnelX - tunnelDir * (70 + rand() * 45), MIN_X + 120, MAX_X - 120);
      tx = tunnelX + tunnelDir * 110; ty = MIN_Y;
    } else if (bricks.length > 0) {
      const tgt = targets[Math.floor(rand() * targets.length)];
      tx = clamp(tgt.cx, tunnelX - 200, tunnelX + 200); ty = tgt.cy;
      x = clamp(tx - Math.sin((i % 2 === 0 ? 1 : -1) * (0.14 + rand() * 0.24)) * lead * 0.8, MIN_X + 140, MAX_X - 140);
    } else {
      x = clamp(COURT_LEFT + INNER * ([0.35, 0.64, 0.48][i] ?? 0.5), MIN_X + 80, MAX_X - 80);
      const a = (i % 2 === 0 ? 1 : -1) * (0.28 + rand() * 0.3);
      tx = x + Math.sin(a) * 200; ty = y - Math.cos(a) * 200;
    }
    const len = Math.hypot(tx - x, ty - y) || 1;
    balls.push({ id: i, spawnTime: 0, x, y, vx: ((tx - x) / len) * speed, vy: ((ty - y) / len) * speed, speed, lockedAim: false, aimPx: null, points: [{ t: 0, x, y }] });
  }
  return balls;
}

/** Zero-allocation coarse grid raycast through 1 ceiling bounce to evaluate a return shot. */
function traceShot(startX, outVx, outVy, bricks, grid, layout) {
  const { cellHead, brickNext } = grid;
  const { cols, rows, cellW, cellH, wallTop, wallBottom } = layout;
  const r2 = BALL_R * BALL_R;
  let rx = startX; let ry = CATCH_Y; let rvx = outVx; let rvy = outVy;
  let elapsed = 0; let ceilingHit = false;
  for (let s = 0; s < 110; s++) {
    rx += rvx * 0.014; ry += rvy * 0.014; elapsed += 0.014;
    if (rx <= MIN_X) { rx = MIN_X + (MIN_X - rx); rvx = -rvx; }
    else if (rx >= MAX_X) { rx = MAX_X - (rx - MAX_X); rvx = -rvx; }
    if (ry <= MIN_Y && rvy < 0) { ry = MIN_Y + (MIN_Y - ry); rvy = -rvy; ceilingHit = true; }
    if (ceilingHit && ry >= CATCH_Y) return { hit: null, ceilingHit: false, hitX: rx, hitY: CATCH_Y, tHit: elapsed, outVx: rvx, empty: true };
    if (ry <= wallBottom + BALL_R && ry >= wallTop - BALL_R) {
      const c0 = clamp(Math.floor((rx - BALL_R - COURT_LEFT) / cellW), 0, cols - 1);
      const c1 = clamp(Math.floor((rx + BALL_R - COURT_LEFT) / cellW), 0, cols - 1);
      const r0 = clamp(Math.floor((ry - BALL_R - wallTop) / cellH), 0, rows - 1);
      const r1 = clamp(Math.floor((ry + BALL_R - wallTop) / cellH), 0, rows - 1);
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          for (let id = cellHead[r * cols + c]; id !== -1; id = brickNext[id]) {
            if (bricks[id].alive && distSq(rx, ry, bricks[id]) <= r2) return { hit: bricks[id], ceilingHit, hitX: rx, hitY: ry, tHit: elapsed, outVx: rvx, empty: false };
          }
        }
      }
    }
  }
  return { hit: null, ceilingHit: false, hitX: rx, hitY: MIN_Y, tHit: elapsed, outVx: rvx, empty: true };
}

function conflictPenalty(nextDt, nextX, others) {
  let pen = 0;
  for (let i = 0; i < others.length; i++) {
    const slack = PADDLE_MAX_SPEED * Math.max(0.015, Math.abs(nextDt - others[i].dtLand)) * 0.84
      - Math.max(0, Math.abs(nextX - others[i].xLand) - (PADDLE_HALF_W - 12));
    if (slack < 0) pen += 1800 + (-slack) * 6;
    else if (slack < 90) pen += (90 - slack) * 1.1;
  }
  return pen;
}

function choosePaddleX(state, ball, xLand, dtLand, lo, hi, nowT) {
  const { bricks, grid, layout, balls, peakBrick, paddleX, tunnel, branchBias, rand } = state;
  const wallMidY = (layout.wallTop + layout.wallBottom) * 0.5;
  const others = balls.filter((b) => b.id !== ball.id).map((b) => estimateReturn(b, wallMidY)).filter(Boolean);
  const liveCentroidX = state.liveWeight > 0 ? state.liveSumX / state.liveWeight : WIDTH / 2;
  const huntPeak = Boolean(peakBrick && peakBrick.alive && nowT >= 3.4);
  const prepPeak = Boolean(peakBrick && peakBrick.alive && nowT >= 2.6);
  const holdPeak = Boolean(peakBrick && peakBrick.alive && nowT < 3.2);
  const peakSetupX = peakBrick ? clamp(peakBrick.cx, MIN_X + 70, MAX_X - 70) : WIDTH / 2;
  const zoneCenterX = nowT < 1.8 ? clamp(tunnel.tunnelX, 300, 900) : clamp(prepPeak ? peakBrick.cx : liveCentroidX, 240, 1000);
  const focusX = prepPeak ? peakBrick.cx : liveCentroidX;

  const candidates = [];
  for (let k = 0; k < 13; k++) candidates.push(lo + ((hi - lo) * k) / 12);
  if (huntPeak) {
    const dDy = Math.max(40, CATCH_Y - peakBrick.cy);
    const cDy = (CATCH_Y - MIN_Y) + Math.max(20, peakBrick.cy - MIN_Y);
    for (const [tx, dy] of [[peakBrick.cx, dDy], [2 * MAX_X - peakBrick.cx, dDy], [2 * MIN_X - peakBrick.cx, dDy], [peakBrick.cx, cDy], [2 * MAX_X - peakBrick.cx, cDy], [2 * MIN_X - peakBrick.cx, cDy]]) {
      const u = Math.atan2(tx - xLand, dy) / MAX_BOUNCE_ANGLE;
      if (Math.abs(u) <= 0.84) { const px = xLand - u * PADDLE_HALF_W; if (px >= lo && px <= hi) candidates.push(px); }
    }
  }

  let bestPx = clamp(xLand, lo, hi); let bestScore = -Infinity;
  const travelBudget = PADDLE_MAX_SPEED * Math.max(0.008, dtLand - 0.01);
  for (let k = 0; k < candidates.length; k++) {
    const px = candidates[k];
    const travel = Math.abs(px - paddleX);
    let score = travel > travelBudget ? -4500 - (travel - travelBudget) * 15 : 0;
    const theta = clamp((xLand - px) / PADDLE_HALF_W, -0.84, 0.84) * MAX_BOUNCE_ANGLE;
    const outVx = Math.sin(theta) * ball.speed; const outVy = -Math.cos(theta) * ball.speed;
    const shot = traceShot(xLand, outVx, outVy, bricks, grid, layout);

    if (shot.empty) score -= 320 - Math.max(0, 1 - Math.abs(shot.hitX - focusX) / INNER) * 190;
    else if (shot.hit) {
      const b = shot.hit;
      if (b.isPeak) score += huntPeak ? 1500 : (holdPeak ? -700 : 80);
      else if (shot.ceilingHit) score += 290 + (7 - b.row) * 28 + Math.min(60, b.count);
      else score += 75 + (7 - b.row) * 18 + Math.min(55, b.count * 1.1);
      if (prepPeak && !b.isPeak) { const d = Math.hypot(b.cx - peakBrick.cx, b.cy - peakBrick.cy); if (d < 200) score += 420 * (1 - d / 200); }
    }

    const nextDt = shot.ceilingHit ? dtLand + shot.tHit + 1.4 : (shot.empty ? dtLand + shot.tHit : dtLand + shot.tHit + (CATCH_Y - shot.hitY) / Math.max(80, -outVy));
    const nextX = shot.empty ? shot.hitX : reflectX(shot.hitX, shot.outVx, Math.max(0.1, nextDt - dtLand - shot.tHit));
    score -= conflictPenalty(nextDt, nextX, others) + Math.max(0, Math.abs(nextX - zoneCenterX) - 240) * 1.6 + Math.abs(nextX - zoneCenterX) * 0.05;
    if (prepPeak && shot.hit !== peakBrick) score += Math.max(0, 1 - Math.abs(nextX - peakSetupX) / 500) * 460;
    if (branchBias > 0) score += Math.cos((k + 1) * (branchBias * 2.31 + ball.id * 1.7 + 0.5)) * 560 - Math.abs(nextX - WIDTH / 2) * 0.4;
    score += (rand() - 0.5) * 0.5;
    if (score > bestScore) { bestScore = score; bestPx = px; }
  }
  return bestPx;
}

function maybeSpawnSplitBall(state, hx, theta, tHit, pendingSpawns) {
  const { bricks, grid, layout, balls, maxBalls, rand, branchBias } = state;
  let descending = 0;
  for (let i = 0; i < balls.length; i++) if (balls[i].vy > 0) descending++;
  if (!bricks.length || balls.length + pendingSpawns.length >= maxBalls || tHit < state.nextSpawnTime || descending > 2 || tHit >= 6.8) return;

  state.nextSpawnTime = tHit + (balls.length >= 4 ? 1.15 : 0.85);
  const newId = balls.length + pendingSpawns.length;
  const sp = SPEEDS[newId % SPEEDS.length] + (rand() - 0.5) * 20;
  const existing = balls.map((b) => estimateReturn(b, (layout.wallTop + layout.wallBottom) * 0.5)).filter(Boolean);
  let bestAngle = clamp(-theta * 0.8, -0.56, 0.56); let bestScore = -Infinity;
  for (let j = 0; j < SPLIT_ANGLES.length; j++) {
    const cand = SPLIT_ANGLES[j];
    if (Math.abs(cand - theta) < 0.14) continue;
    const shot = traceShot(hx, Math.sin(cand) * sp, -Math.cos(cand) * sp, bricks, grid, layout);
    const nextDt = shot.ceilingHit ? shot.tHit + 1.4 : shot.tHit * 2;
    const nextX = shot.empty ? shot.hitX : reflectX(shot.hitX, shot.outVx, Math.max(0.1, nextDt - shot.tHit));
    const bias = branchBias > 0 ? Math.cos((j + 1) * (branchBias * 1.9 + newId)) * 320 : 0;
    const score = (shot.empty ? -250 : shot.ceilingHit ? 260 : 90) - (shot.hit?.isPeak ? 400 : 0) - conflictPenalty(nextDt, nextX, existing) + bias + (rand() - 0.5) * 10;
    if (score > bestScore) { bestScore = score; bestAngle = cand; }
  }
  pendingSpawns.push({ id: newId, spawnTime: tHit, x: hx, y: CATCH_Y, vx: Math.sin(bestAngle) * sp, vy: -Math.cos(bestAngle) * sp, speed: sp, lockedAim: false, aimPx: null, points: [{ t: tHit, x: hx, y: CATCH_Y }] });
}

/** The boss only cracks until its last hit; the cooldown keeps one touch from counting twice. */
function hitBrick(state, b, tHit) {
  if (b.isPeak) {
    const last = state.bossHits[state.bossHits.length - 1];
    if (last !== undefined && tHit - last < 0.12) return;
    state.bossHits = [...state.bossHits, tHit];
    if (state.bossHits.length < BOSS_HITS) return;
  }
  breakBrick(state, b, tHit, true);
}

function breakBrick(state, b, tHit, fromBall) {
  b.alive = false; b.breakTime = tHit; b.hitByBall = fromBall;
  if (fromBall) state.brokenByBalls++;
  if (!b.isPeak) { state.liveWeight -= b.weight; state.liveSumX -= b.cx * b.weight; }
}

function visitGridRegion(state, minX, minY, maxX, maxY, visitor) {
  const { bricks, grid: { cellHead, brickNext }, layout: { cols, rows, cellW, cellH, wallTop } } = state;
  const c0 = clamp(Math.floor((minX - COURT_LEFT) / cellW), 0, cols - 1);
  const c1 = clamp(Math.floor((maxX - COURT_LEFT) / cellW), 0, cols - 1);
  const r0 = clamp(Math.floor((minY - wallTop) / cellH), 0, rows - 1);
  const r1 = clamp(Math.floor((maxY - wallTop) / cellH), 0, rows - 1);
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      for (let id = cellHead[r * cols + c]; id !== -1; id = brickNext[id]) if (bricks[id].alive) visitor(bricks[id]);
    }
  }
}

function reflectOffBrick(ball, hx, hy, b) {
  const ox = hx - clamp(hx, b.x0, b.x1); const oy = hy - clamp(hy, b.y0, b.y1);
  if (Math.abs(ox) > Math.abs(oy)) {
    if ((ox < 0 && ball.vx > 0) || (ox > 0 && ball.vx < 0)) ball.vx = -ball.vx; else ball.vy = -ball.vy;
  } else if ((oy < 0 && ball.vy > 0) || (oy > 0 && ball.vy < 0)) ball.vy = -ball.vy;
  else ball.vx = -ball.vx;
  const minVy = ball.speed * 0.28;
  if (Math.abs(ball.vy) < minVy) {
    ball.vy = (ball.vy >= 0 ? 1 : -1) * minVy;
    ball.vx = (ball.vx >= 0 ? 1 : -1) * Math.sqrt(Math.max(1, ball.speed * ball.speed - ball.vy * ball.vy));
  }
}

/** Advances one ball across `DT` with exact swept brick and boundary reflections. */
function stepBall(state, ball, t, prevPaddleX, pendingSpawns) {
  const seamR2 = (BALL_R + 0.45) * (BALL_R + 0.45);
  let rem = DT; let curT = t; let guard = 0;
  while (rem > 1e-6 && guard++ < 8) {
    const x0 = ball.x; const y0 = ball.y; const dx = ball.vx * rem; const dy = ball.vy * rem;
    const x1 = x0 + dx; const y1 = y0 + dy;
    let kind = null; let maxF = 1;
    if (x1 <= MIN_X && ball.vx < 0) { const f = clamp((MIN_X - x0) / dx, 0, 1); if (f <= maxF) { maxF = f; kind = 'left'; } }
    if (x1 >= MAX_X && ball.vx > 0) { const f = clamp((MAX_X - x0) / dx, 0, 1); if (f < maxF) { maxF = f; kind = 'right'; } }
    if (y1 <= MIN_Y && ball.vy < 0) { const f = clamp((MIN_Y - y0) / dy, 0, 1); if (f < maxF) { maxF = f; kind = 'top'; } }
    if (y1 >= CATCH_Y && ball.vy > 0) { const f = clamp((CATCH_Y - y0) / dy, 0, 1); if (f < maxF) { maxF = f; kind = 'paddle'; } }

    const segX1 = x0 + dx * maxF; const segY1 = y0 + dy * maxF;
    const minY = (y0 < segY1 ? y0 : segY1) - BALL_R - 0.5; const maxY = (y0 > segY1 ? y0 : segY1) + BALL_R + 0.5;
    let struck = null; let hitF = maxF;
    if (maxY >= state.layout.wallTop && minY <= state.layout.wallBottom) {
      visitGridRegion(state, Math.min(x0, segX1) - BALL_R - 0.5, minY, Math.max(x0, segX1) + BALL_R + 0.5, maxY, (b) => {
        const f = sweptCircleBrick(x0, y0, dx, dy, hitF, b);
        if (f >= 0 && f <= hitF) { hitF = f; struck = b; }
      });
    }
    if (struck) {
      const hx = x0 + dx * hitF; const hy = y0 + dy * hitF; const tHit = curT + rem * hitF;
      visitGridRegion(state, hx - BALL_R - 1, hy - BALL_R - 1, hx + BALL_R + 1, hy + BALL_R + 1, (b) => {
        if (distSq(hx, hy, b) <= seamR2) hitBrick(state, b, tHit);
      });
      reflectOffBrick(ball, hx, hy, struck);
      ball.x = clamp(hx, MIN_X, MAX_X); ball.y = clamp(hy, MIN_Y, CATCH_Y); ball.lockedAim = false;
      ball.points.push({ t: tHit, x: ball.x, y: ball.y });
      curT = tHit; rem *= 1 - hitF;
      continue;
    }
    if (kind) {
      const hx = clamp(x0 + dx * maxF, MIN_X, MAX_X); const hy = clamp(y0 + dy * maxF, MIN_Y, CATCH_Y); const tHit = curT + rem * maxF;
      if (kind === 'left' || kind === 'right') { ball.vx = -ball.vx; ball.x = kind === 'left' ? MIN_X : MAX_X; ball.y = hy; }
      else if (kind === 'top') { ball.vy = Math.abs(ball.vy); ball.x = hx; ball.y = MIN_Y; }
      else {
        const pxAtHit = prevPaddleX + (state.paddleX - prevPaddleX) * clamp((tHit - t) / DT, 0, 1);
        const offset = hx - pxAtHit;
        if (Math.abs(offset) > PADDLE_HALF_W - 2) return false;
        state.catches.push({ t: tHit, ballId: ball.id, ballX: hx, paddleX: pxAtHit, offset });
        state.paddleSamples.push({ t: tHit, x: pxAtHit, mustKeep: true });
        const theta = clamp(offset / PADDLE_HALF_W, -0.84, 0.84) * MAX_BOUNCE_ANGLE;
        ball.vx = Math.sin(theta) * ball.speed; ball.vy = -Math.cos(theta) * ball.speed; ball.x = hx; ball.y = CATCH_Y;
        maybeSpawnSplitBall(state, hx, theta, tHit, pendingSpawns);
      }
      ball.lockedAim = false; ball.points.push({ t: tHit, x: ball.x, y: ball.y });
      curT = tHit; rem *= 1 - maxF;
      continue;
    }
    ball.x = x1; ball.y = y1; rem = 0;
  }
  return true;
}

function snapshotSim(state, stepIdx) {
  const { bricks, balls, paddleSamples, catches } = state;
  const flags = new Uint8Array(bricks.length); const times = new Float64Array(bricks.length);
  for (let i = 0; i < bricks.length; i++) {
    flags[i] = (bricks[i].alive ? 1 : 0) | (bricks[i].hitByBall ? 2 : 0);
    times[i] = bricks[i].breakTime === null ? -1 : bricks[i].breakTime;
  }
  return {
    stepIdx, paddleX: state.paddleX, bossHits: state.bossHits,
    brokenByBalls: state.brokenByBalls, liveWeight: state.liveWeight, liveSumX: state.liveSumX,
    nextSpawnTime: state.nextSpawnTime, paddleLen: paddleSamples.length, catchLen: catches.length,
    flags, times, balls: balls.map((b) => [b.x, b.y, b.vx, b.vy, b.points.length]),
  };
}

function restoreSim(state, snap) {
  const { bricks, balls, paddleSamples, catches } = state;
  Object.assign(state, { paddleX: snap.paddleX, bossHits: snap.bossHits, brokenByBalls: snap.brokenByBalls, liveWeight: snap.liveWeight, liveSumX: snap.liveSumX, nextSpawnTime: snap.nextSpawnTime });
  paddleSamples.length = snap.paddleLen; catches.length = snap.catchLen;
  for (let i = 0; i < bricks.length; i++) {
    bricks[i].alive = (snap.flags[i] & 1) !== 0; bricks[i].hitByBall = (snap.flags[i] & 2) !== 0;
    bricks[i].breakTime = snap.times[i] < 0 ? null : snap.times[i];
  }
  balls.length = snap.balls.length;
  for (let i = 0; i < snap.balls.length; i++) {
    const [x, y, vx, vy, len] = snap.balls[i];
    Object.assign(balls[i], { x, y, vx, vy, lockedAim: false, aimPx: null });
    balls[i].points.length = len;
  }
}

function updatePaddle(state, t, tNext, paddleMinX, paddleMaxX, wallMidY) {
  const landings = [];
  for (let i = 0; i < state.balls.length; i++) {
    const pred = predictLanding(state.balls[i]);
    if (pred) landings.push({ ball: state.balls[i], dtLand: pred.dtLand, xLand: pred.xLand });
  }
  landings.sort((a, b) => a.dtLand - b.dtLand);

  let targetX; let moveSpeed = 1120;
  if (landings.length > 0) {
    const first = landings[0];
    const { lo, hi } = feasibleCatchInterval(landings, paddleMinX, paddleMaxX);
    if (!first.ball.lockedAim || first.ball.aimPx < lo - 1 || first.ball.aimPx > hi + 1) {
      first.ball.aimPx = choosePaddleX(state, first.ball, first.xLand, first.dtLand, lo, hi, t);
      first.ball.lockedAim = true;
    }
    targetX = clamp(first.ball.aimPx, lo, hi);
    moveSpeed = clamp(Math.abs(targetX - state.paddleX) / Math.max(DT, first.dtLand * 0.68), 540, PADDLE_MAX_SPEED);
  } else {
    let soonest = null;
    for (let i = 0; i < state.balls.length; i++) {
      const est = estimateReturn(state.balls[i], wallMidY);
      if (est && (!soonest || est.dtLand < soonest.dtLand)) soonest = est;
    }
    targetX = soonest ? clamp(soonest.xLand * 0.78 + (WIDTH / 2) * 0.22, paddleMinX, paddleMaxX) : WIDTH / 2;
  }
  const maxStep = moveSpeed * DT; const deltaP = targetX - state.paddleX;
  state.paddleX = clamp(Math.abs(deltaP) <= maxStep ? targetX : state.paddleX + Math.sign(deltaP) * maxStep, paddleMinX, paddleMaxX);
  if (tNext - state.lastPaddleSampleT >= 0.04) { state.paddleSamples.push({ t: tNext, x: state.paddleX, mustKeep: false }); state.lastPaddleSampleT = tNext; }
}

function finalizeTrack(samples) {
  samples.sort((a, b) => a.t - b.t || (b.mustKeep ? 1 : 0) - (a.mustKeep ? 1 : 0));
  const merged = [];
  for (const s of samples) {
    const prev = merged[merged.length - 1];
    if (prev && Math.abs(s.t - prev.t) < 1e-4) { if (s.mustKeep) { prev.x = s.x; prev.mustKeep = true; } } else merged.push({ ...s });
  }
  if (merged.length <= 2) return merged;
  const out = [merged[0]]; let anchor = merged[0];
  for (let i = 1; i < merged.length - 1; i++) {
    const cur = merged[i]; const span = merged[i + 1].t - anchor.t;
    const expected = span > 1e-6 ? anchor.x + ((cur.t - anchor.t) / span) * (merged[i + 1].x - anchor.x) : anchor.x;
    if (cur.mustKeep || Math.abs(cur.x - expected) > 1.2) { out.push(cur); anchor = cur; }
  }
  out.push(merged[merged.length - 1]);
  return out;
}

function sampleLinearTrack(points, t) {
  if (!points.length) return { x: WIDTH / 2, y: CATCH_Y };
  if (t <= points[0].t) return points[0];
  for (let i = 1; i < points.length; i++) {
    if (t <= points[i].t) {
      const a = points[i - 1]; const b = points[i]; const f = b.t - a.t > 1e-9 ? (t - a.t) / (b.t - a.t) : 0;
      return { x: a.x + (b.x - a.x) * f, y: a.y !== undefined ? a.y + (b.y - a.y) * f : undefined };
    }
  }
  return points[points.length - 1];
}

function buildScoreStops(bricks, peakBrick) {
  const buckets = new Map();
  for (let i = 0; i < bricks.length; i++) {
    const bt = clamp(Math.round(bricks[i].breakTime * 10) / 10, 0.1, PLAY_END);
    buckets.set(bt, (buckets.get(bt) || 0) + bricks[i].count);
  }
  const raw = [[0, 0]]; let running = 0;
  for (const [bt, delta] of [...buckets].sort((a, b) => a[0] - b[0])) { running += delta; raw.push([bt, running]); }
  if (raw.length <= 72) return raw;
  const peakT = peakBrick ? clamp(Math.round(peakBrick.breakTime * 10) / 10, 0.1, PLAY_END) : -1;
  const stride = Math.ceil((raw.length - 2) / 68);
  return raw.filter(([bt], idx) => idx <= 3 || idx === raw.length - 1 || idx % stride === 0 || Math.abs(bt - peakT) < 0.01);
}

/** A brick broken late in the game, the boss if possible, drops a capsule where the paddle is about to be. */
function dropCapsule(bricks, paddleSamples) {
  const track = finalizeTrack(paddleSamples);
  let best = null;
  for (const b of bricks) {
    if (!b.hitByBall || b.breakTime < BALLS_END - 3 || b.breakTime > BALLS_END - 0.95) continue;
    for (let t = b.breakTime + 0.85; t <= Math.min(b.breakTime + 1.9, BALLS_END - 0.05); t += 0.05) {
      const paddleX = sampleLinearTrack(track, t).x;
      const x = clamp(b.cx, paddleX - PADDLE_HALF_W + 20, paddleX + PADDLE_HALF_W - 20);
      const cost = Math.abs(x - b.cx) - (b.isPeak ? 160 : 0) + (BALLS_END - t) * 6;
      if (!best || cost < best.cost) best = { cost, t0: b.breakTime, x0: b.cx, y0: b.cy, t1: t, x1: x };
    }
  }
  return best;
}

/** With the balls gone, the paddle runs to the nearer end of what is left and sweeps it with two beams. */
function sweepLaser(state, paddleMinX, paddleMaxX) {
  const left = state.bricks.filter((b) => b.alive);
  if (!left.length) return null;
  const lo = clamp(Math.min(...left.map((b) => b.cx)) + LASER_REACH - 8, paddleMinX, paddleMaxX);
  const hi = clamp(Math.max(...left.map((b) => b.cx)) - LASER_REACH + 8, paddleMinX, paddleMaxX);
  const rightward = Math.abs(state.paddleX - lo) <= Math.abs(state.paddleX - hi);
  const [from, to] = rightward ? [Math.min(lo, hi), Math.max(lo, hi)] : [Math.max(lo, hi), Math.min(lo, hi)];
  const start = BALLS_END + Math.max(0.12, Math.abs(from - state.paddleX) / 1650);
  const end = PLAY_END - 0.1;
  const speed = (to - from) / (end - start);
  for (const b of left) {
    const climb = (state.layout.wallBottom - b.cy) / 2600;
    const passes = [-LASER_REACH, LASER_REACH]
      .map((beam) => (Math.abs(speed) < 1 ? start : start + (b.cx - beam - from) / speed))
      .filter((at) => at >= start - 0.02 && at <= end + 0.02).sort((p, q) => p - q);
    const first = Math.max(start, passes[0] ?? end) + climb;
    let t = first;
    if (b.isPeak) {
      // The first beam cracks the boss, the second brings it down.
      t = Math.max(first + 0.14, (passes[1] ?? first) + climb);
      while (state.bossHits.length < BOSS_HITS - 1) state.bossHits = [...state.bossHits, first + state.bossHits.length * 0.06];
      state.bossHits = [...state.bossHits, Math.min(PLAY_END, t)];
    }
    breakBrick(state, b, Math.min(PLAY_END, t), false);
  }
  state.paddleSamples.push({ t: start, x: from, mustKeep: true }, { t: end, x: to, mustKeep: true }, { t: PLAY_END, x: to, mustKeep: true });
  return { start, end: PLAY_END, from, to };
}

function runSingleSimulation(facts, layout, seed, startBalls, maxBalls, abortOnMiss = false) {
  const rand = mulberry32(seed);
  const { bricks, grid } = buildBricksAndGrid(facts, layout);
  const totalDaySum = facts.days.reduce((s, d) => s + Math.max(0, Number(d.count) || 0), 0);
  const peakBrick = bricks.find((b) => b.isPeak) || null;
  const tunnel = findBreakthroughColumn(bricks, layout);
  const balls = createInitialBalls(bricks, layout, tunnel, startBalls, rand);
  const paddleMinX = COURT_LEFT + PADDLE_HALF_W; const paddleMaxX = COURT_RIGHT - PADDLE_HALF_W;
  const startX = clamp(balls.reduce((s, b) => s + b.x, 0) / Math.max(1, balls.length), paddleMinX, paddleMaxX);

  let liveWeight = 0; let liveSumX = 0;
  for (let i = 0; i < bricks.length; i++) if (!bricks[i].isPeak) { liveWeight += bricks[i].weight; liveSumX += bricks[i].cx * bricks[i].weight; }
  const state = {
    bricks, grid, layout, balls, peakBrick, tunnel, maxBalls, rand, paddleX: startX,
    paddleSamples: [{ t: 0, x: startX, mustKeep: true }], catches: [], bossHits: [],
    brokenByBalls: 0, liveWeight, liveSumX, nextSpawnTime: 0.55, branchBias: 0, lastPaddleSampleT: 0,
  };

  const wallMidY = (layout.wallTop + layout.wallBottom) * 0.5;
  const ballsEnd = bricks.length ? BALLS_END : PLAY_END;
  const steps = Math.round(ballsEnd / DT);
  const snapshots = [];
  let rewinds = 0; let clearBiasStep = -1; let justRestoredStep = -1; let missed = false;

  for (let step = 0; step < steps; step++) {
    if (clearBiasStep >= 0 && step > clearBiasStep) { state.branchBias = 0; clearBiasStep = -1; }
    if (step % 32 === 0 && step !== justRestoredStep) { snapshots.push(snapshotSim(state, step)); if (snapshots.length > 14) snapshots.shift(); }
    justRestoredStep = -1;
    const t = step * DT;
    const prevPaddleX = state.paddleX;
    updatePaddle(state, t, (step + 1) * DT, paddleMinX, paddleMaxX, wallMidY);
    const pendingSpawns = []; let stepMissed = false;
    for (let i = 0; i < balls.length; i++) if (!stepBall(state, balls[i], t, prevPaddleX, pendingSpawns)) { stepMissed = true; break; }

    if (stepMissed) {
      if (rewinds < 36 && snapshots.length >= 1) {
        rewinds++; state.branchBias = rewinds;
        const backIdx = Math.max(0, snapshots.length - (2 + (rewinds % 5)));
        const snap = snapshots[backIdx]; snapshots.length = backIdx + 1;
        clearBiasStep = snap.stepIdx + 80;
        restoreSim(state, snap); state.lastPaddleSampleT = snap.stepIdx * DT; justRestoredStep = snap.stepIdx; step = snap.stepIdx - 1;
        continue;
      }
      missed = true;
      if (abortOnMiss) return { missed: true, brokenByBalls: 0, bricks };
    }
    for (let i = 0; i < pendingSpawns.length; i++) balls.push(pendingSpawns[i]);
  }

  for (let i = 0; i < balls.length; i++) balls[i].points.push({ t: ballsEnd, x: balls[i].x, y: balls[i].y });
  state.paddleSamples.push({ t: ballsEnd, x: state.paddleX, mustKeep: true });
  const capsule = dropCapsule(bricks, state.paddleSamples);
  const laser = sweepLaser(state, paddleMinX, paddleMaxX);

  const paddleTrack = finalizeTrack(state.paddleSamples);
  const scoreStops = buildScoreStops(bricks, peakBrick);
  const byBreak = [...bricks].sort((a, b) => a.breakTime - b.breakTime);
  const cutCount = Math.round(byBreak.length * 0.6);
  const posterTime = byBreak.length > 0 ? clamp(byBreak[Math.min(byBreak.length - 1, Math.max(0, cutCount - 1))].breakTime, 1.5, PLAY_END - 0.5) : 3.5;

  return {
    layout, bricks, balls, paddleTrack, catches: state.catches, bossHits: state.bossHits, capsule, laser, missed, seed, totalDaySum, peakBrick,
    firstBreakTime: bricks.length ? Math.min(...bricks.map((b) => b.breakTime)) : null,
    brokenIn2s: bricks.filter((b) => b.hitByBall && b.breakTime <= 2.0).length,
    brokenByBalls: state.brokenByBalls, ballBreakRatio: bricks.length ? state.brokenByBalls / bricks.length : 1,
    finalScore: scoreStops[scoreStops.length - 1][1], scoreStops, posterTime,
    posterBricksHidden: new Set(byBreak.slice(0, cutCount).map((b) => b.id)),
    posterPaddleX: sampleLinearTrack(paddleTrack, posterTime).x,
    posterBalls: balls.map((ball) => sampleLinearTrack(ball.points, Math.max(posterTime, ball.spawnTime))),
  };
}

/** Deterministic Breakout simulation strictly capped at `MAX_SIM_ATTEMPTS` total attempts. */
export function simulateBreakout(facts, layout = breakoutLayout(facts)) {
  const baseSeed = hashSeed(facts);
  const plan = facts.activeDays === 0 ? [[3, 3, 2], [2, 2, 1]] : [[3, 5, 8], [3, 6, 6], [3, 4, 6], [3, 5, 12], [3, 6, 14], [3, 4, 10], [2, 3, 1]];
  const peakLo = 5; const peakHi = BALLS_END - 1;
  let best = null; let bestQuality = -Infinity; let attempts = 0;

  for (let p = 0; p < plan.length && attempts < MAX_SIM_ATTEMPTS - 3; p++) {
    const [startBalls, maxBalls, count] = plan[p];
    for (let i = 0; i < count && attempts < MAX_SIM_ATTEMPTS - 3; i++) {
      attempts++;
      const sim = runSingleSimulation(facts, layout, (baseSeed + attempts * 7919 + maxBalls * 131) >>> 0, startBalls, maxBalls, true);
      if (sim.missed || (sim.bricks.length > 0 && (sim.firstBreakTime === null || sim.firstBreakTime > 0.58))) continue;
      const peakHit = Boolean(sim.peakBrick && sim.peakBrick.hitByBall);
      const peakInWindow = peakHit && sim.peakBrick.breakTime >= peakLo && sim.peakBrick.breakTime <= peakHi;
      const hitTwoSec = sim.bricks.length < 15 || sim.brokenIn2s >= 12;
      const hitRatio = sim.bricks.length < 10 || sim.ballBreakRatio >= 0.50;
      const quality = (hitTwoSec ? 140 : sim.brokenIn2s * 9) + (hitRatio ? 240 : sim.ballBreakRatio * 320)
        + sim.ballBreakRatio * 140 + sim.brokenIn2s * 2 + (peakHit ? (peakInWindow ? 240 : 160) : 0) + (sim.balls.length >= 4 ? 25 : 0);
      if (quality > bestQuality) { best = sim; bestQuality = quality; }
      if (hitTwoSec && hitRatio && (!sim.peakBrick || sim.bricks.length < 20 || peakInWindow) && (sim.bricks.length < 10 || sim.ballBreakRatio >= 0.55)) {
        return { ...best, attempts };
      }
    }
  }
  if (best) return { ...best, attempts };

  // Reserve the last 3 slots (still strictly within MAX_SIM_ATTEMPTS) for safe 2-ball and guaranteed 1-ball fallbacks.
  for (const [sb, mb] of [[2, 2], [2, 2], [1, 1]]) {
    if (attempts >= MAX_SIM_ATTEMPTS) break;
    attempts++;
    const sim = runSingleSimulation(facts, layout, (baseSeed + attempts * 7919 + mb * 131) >>> 0, sb, mb, sb > 1);
    if (!sim.missed) return { ...sim, attempts };
    best = sim;
  }
  return { ...best, attempts };
}
