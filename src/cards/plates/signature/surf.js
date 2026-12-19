import {
  DISPLAY_CAP,
  PLATE_PAD,
  PLATE_WIDTH,
  displayWidth,
  fitDisplay,
  fitMonoText,
  inkOn,
  mixColor,
  monoTextWidth,
  plate,
  plateMetric,
  plateText,
} from '../../../svg/plate.js';
import { counter, keyframes } from './motion.js';
import { letters, longestGap, poseDefs, poses, shark, sun, tailSpray } from './surf-life.js';

const WIDTH = PLATE_WIDTH;
const HEIGHT = 704;
const PAD = PLATE_PAD;
const INNER = WIDTH - PAD * 2;
const SEA_BOTTOM = 586;
const METRICS_Y = 648;
const LOOP = 14;
const RIDE_DURATION = 12.7;
const FLIP_DURATION = 1.9;
const SURFER_SCALE = 1.35;
const SURFER_R = Math.round(25 * SURFER_SCALE);

const r1 = (n) => Math.round(n * 10) / 10;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const isHex = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);

function safeMix(a, b, amount) {
  if (isHex(a) && isHex(b)) return mixColor(a, b, amount);
  return isHex(a) ? a : (isHex(b) ? b : '#1E3D9E');
}

function isLightHex(hex) {
  if (!isHex(hex)) return false;
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 140;
}

function seededPrng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Evaluates a cubic Bezier segment and its derivative at parameter t in [0, 1]. */
function evalCubic(p0, c1, c2, p3, t) {
  const u = 1 - t;
  const u2 = u * u;
  const t2 = t * t;
  return {
    x: u2 * u * p0.x + 3 * u2 * t * c1.x + 3 * u * t2 * c2.x + t2 * t * p3.x,
    y: u2 * u * p0.y + 3 * u2 * t * c1.y + 3 * u * t2 * c2.y + t2 * t * p3.y,
    dx: 3 * u2 * (c1.x - p0.x) + 6 * u * t * (c2.x - c1.x) + 3 * t2 * (p3.x - c2.x),
    dy: 3 * u2 * (c1.y - p0.y) + 6 * u * t * (c2.y - c1.y) + 3 * t2 * (p3.y - c2.y),
  };
}

/** Smooth Catmull-Rom spline evaluator returning curve points, exact SVG path, and lookup. */
function buildWaveSpline(knots) {
  const n = knots.length;
  const segs = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = knots[Math.max(0, i - 1)];
    const p1 = knots[i];
    const p2 = knots[i + 1];
    const p3 = knots[Math.min(n - 1, i + 2)];
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    segs.push({ p1, c1, c2, p2 });
  }

  const samples = [];
  let totalLen = 0;
  const subSteps = 10;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    for (let k = 0; k < subSteps; k++) {
      const pt = evalCubic(s.p1, s.c1, s.c2, s.p2, k / subSteps);
      if (samples.length) {
        const prev = samples[samples.length - 1];
        totalLen += Math.hypot(pt.x - prev.x, pt.y - prev.y);
      }
      samples.push({ ...pt, s: totalLen });
    }
  }
  const lastSeg = segs[segs.length - 1];
  const last = evalCubic(lastSeg.p1, lastSeg.c1, lastSeg.c2, lastSeg.p2, 1);
  if (samples.length) {
    const prev = samples[samples.length - 1];
    totalLen += Math.hypot(last.x - prev.x, last.y - prev.y);
  }
  samples.push({ ...last, s: totalLen });

  function atX(x) {
    if (x <= samples[0].x) return { y: samples[0].y, angle: Math.atan2(samples[0].dy, samples[0].dx), dx: samples[0].dx, dy: samples[0].dy, frac: 0 };
    const end = samples[samples.length - 1];
    if (x >= end.x) return { y: end.y, angle: Math.atan2(end.dy, end.dx), dx: end.dx, dy: end.dy, frac: 1 };
    let lo = 0;
    let hi = samples.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (samples[mid].x <= x) lo = mid;
      else hi = mid;
    }
    const a = samples[lo];
    const b = samples[hi];
    const f = b.x === a.x ? 0 : (x - a.x) / (b.x - a.x);
    const y = a.y + (b.y - a.y) * f;
    const dx = a.dx + (b.dx - a.dx) * f;
    const dy = a.dy + (b.dy - a.dy) * f;
    const s = a.s + (b.s - a.s) * f;
    return { y, angle: Math.atan2(dy, dx), dx, dy, frac: totalLen > 0 ? s / totalLen : 0 };
  }

  const crestPath = `M${r1(segs[0].p1.x)} ${r1(segs[0].p1.y)}${segs
    .map((s) => `C${r1(s.c1.x)} ${r1(s.c1.y)} ${r1(s.c2.x)} ${r1(s.c2.y)} ${r1(s.p2.x)} ${r1(s.p2.y)}`)
    .join('')}`;

  return { crestPath, atX, samples, segs };
}

/** Builds a periodic rolling swell path from -period to WIDTH + period for seamless CSS drifting. */
function swellPath({ meanY, amp1, amp2, phase, period, bottom }) {
  const step = 24;
  const start = -period;
  const end = WIDTH + period;
  const pts = [];
  for (let x = start; x <= end; x += step) {
    const a = (x / period) * Math.PI * 2;
    const y = meanY - amp1 * Math.sin(a + phase) - amp2 * Math.sin(a * 2 + phase * 1.7);
    pts.push([r1(x), r1(y)]);
  }
  const line = `M${pts.map(([x, y]) => `${x} ${y}`).join('L')}`;
  return {
    line,
    area: `${line}L${r1(end)} ${bottom}L${r1(start)} ${bottom}Z`,
  };
}

/** Finds up to `count` prominent secondary wave crests well separated from the breaking peak curl. */
function findSecondaryCrests(spline, peakX, peakScale, count = 2) {
  const candidates = [];
  const step = 10;
  const leftClear = peakX - 150 * peakScale - 36;
  const rightClear = peakX + 120 * peakScale + 44;
  for (let x = PAD - 10; x <= WIDTH - 140; x += step) {
    if (x > leftClear && x < rightClear) continue;
    const yl = spline.atX(x - step).y;
    const yc = spline.atX(x).y;
    const yr = spline.atX(x + step).y;
    if (yc <= yl && yc <= yr) {
      candidates.push({ x, y: yc });
    }
  }
  candidates.sort((a, b) => a.y - b.y);
  const picked = [];
  for (const c of candidates) {
    if (picked.every((p) => Math.abs(p.x - c.x) > 150)) {
      picked.push(c);
      if (picked.length === count) break;
    }
  }
  return picked;
}

/**
 * Integrates the continuous curling woodblock peak directly into the front wave silhouette,
 * with exact G1 tangent continuity at both joins, an open barrel under the lip (letters & back
 * swells show right through), and separate silhouette vs crest-to-tip wake paths so the wake
 * runs cleanly over the crest to the tip without slicing across the hanging foam claws.
 */
function buildBreakingWaveGeometry(spline, peakX, peakY, troughY, hasActivity) {
  if (!hasActivity) {
    const waveLine = spline.crestPath;
    return {
      waveLine,
      wakeOuterPath: waveLine,
      wakePostPath: '',
      waveArea: `${waveLine}L${WIDTH} ${SEA_BOTTOM}L0 ${SEA_BOTTOM}Z`,
      peakScale: 0,
      peak: null,
      rideSampleAtX: (x) => spline.atX(x),
      lipWakeFrac: 0.5,
      landWakeFrac: 0.6,
    };
  }

  // Scale the Hokusai peak template (crest at 0,0; left entry (-150,190); right exit (120,186))
  // cleanly to the actual surrounding wave height so there is never a V-canyon on uniform calendars.
  const leftProbe = spline.atX(clamp(peakX - 135, 0, WIDTH)).y;
  const rightProbe = spline.atX(clamp(peakX + 115, 0, WIDTH)).y;
  const localBase = clamp(Math.max(leftProbe, rightProbe), peakY + 108, troughY - 8);
  const rawScale = (localBase - peakY) / 188;
  const maxRightScale = peakX > WIDTH - 170 ? Math.max(0.68, (WIDTH - peakX - 14) / 120) : 1.06;
  const s = clamp(Math.min(rawScale, maxRightScale), 0.54, 1.02);

  const pt = (lx, ly) => ({ x: peakX + lx * s, y: peakY + ly * s });

  // Exact template points and control handles (crest top at origin, y down):
  // Left back: (-150,190) -> C(-95,150 -70,40 -8,0)
  // Over top to lip tip: C(30,-14 78,2 92,52)
  // Back under lip: C(74,30 44,28 30,62)
  // Concave face: C(14,104 52,150 120,186)
  const P0 = pt(-150, 190);
  const L1 = pt(-95, 150);
  const L2 = pt(-70, 40);
  const P1 = pt(-8, 0);
  const T1 = pt(30, -14);
  const T2 = pt(78, 2);
  const P2 = pt(92, 52);
  const U1 = pt(74, 30);
  const U2 = pt(44, 28);
  const P3 = pt(30, 62);
  const F1 = pt(14, 104);
  const F2 = pt(52, 150);
  const P4 = pt(120, 186);

  const preParts = [];
  const barrelParts = [];
  const postParts = [];
  const tracePoints = [];
  let traceLen = 0;

  const pushTrace = (x, y, dx, dy) => {
    if (tracePoints.length) {
      const prev = tracePoints[tracePoints.length - 1];
      traceLen += Math.hypot(x - prev.x, y - prev.y);
    }
    tracePoints.push({ x, y, dx, dy, s: traceLen });
  };

  const sampleCubicIntoTrace = (a, c1, c2, b, steps = 16) => {
    for (let i = 1; i <= steps; i++) {
      const p = evalCubic(a, c1, c2, b, i / steps);
      pushTrace(p.x, p.y, p.dx, p.dy);
    }
  };

  const fmtC = (c1, c2, b) => `C${r1(c1.x)} ${r1(c1.y)} ${r1(c2.x)} ${r1(c2.y)} ${r1(b.x)} ${r1(b.y)}`;

  // 1. Left approach up to P0 with tangential Hermite blend (or direct entry if peak is at week 0).
  const leftSlope = -40 / 55;
  if (P0.x > 26) {
    const xBlendL = Math.max(0, P0.x - 48);
    const startPt = spline.samples[0];
    preParts.push(`M${r1(startPt.x)} ${r1(startPt.y)}`);
    pushTrace(startPt.x, startPt.y, startPt.dx, startPt.dy);

    for (const sp of spline.samples) {
      if (sp.x > startPt.x && sp.x < xBlendL) {
        preParts.push(`L${r1(sp.x)} ${r1(sp.y)}`);
        pushTrace(sp.x, sp.y, sp.dx, sp.dy);
      }
    }
    const bl = spline.atX(xBlendL);
    const BL = { x: xBlendL, y: bl.y };
    if (xBlendL > startPt.x) {
      preParts.push(`L${r1(BL.x)} ${r1(BL.y)}`);
      pushTrace(BL.x, BL.y, bl.dx, bl.dy);
    }
    const dxL = P0.x - BL.x;
    const slopeBL = clamp(bl.dy / Math.max(1e-3, bl.dx), -1.1, 1.1);
    const c1L = { x: BL.x + dxL * 0.36, y: BL.y + slopeBL * dxL * 0.36 };
    const c2L = { x: P0.x - dxL * 0.36, y: P0.y - leftSlope * dxL * 0.36 };
    preParts.push(fmtC(c1L, c2L, P0));
    sampleCubicIntoTrace(BL, c1L, c2L, P0, 14);
  } else {
    preParts.push(`M${r1(P0.x)} ${r1(P0.y)}`);
    pushTrace(P0.x, P0.y, L1.x - P0.x, L1.y - P0.y);
  }

  // 2. Peak breaking wave body: P0 -> P1 -> P2 (lip tip) -> P3 (open barrel) -> P4 (concave face exit).
  preParts.push(fmtC(L1, L2, P1));
  sampleCubicIntoTrace(P0, L1, L2, P1, 20);
  const crestEndIdx = tracePoints.length - 1;

  preParts.push(fmtC(T1, T2, P2));
  sampleCubicIntoTrace(P1, T1, T2, P2, 16);
  const lipTipIdx = tracePoints.length - 1;

  barrelParts.push(fmtC(U1, U2, P3));
  sampleCubicIntoTrace(P2, U1, U2, P3, 14);

  barrelParts.push(fmtC(F1, F2, P4));
  sampleCubicIntoTrace(P3, F1, F2, P4, 18);
  const faceEndIdx = tracePoints.length - 1;

  // 3. Right slope meeting P4 tangentially with ZERO kink (exact slope +36/68 = +0.5294).
  const rightSlope = 36 / 68;
  const xEdgeEnd = Math.max(WIDTH, P4.x + 24);
  if (P4.x >= WIDTH - 140) {
    const dxR = xEdgeEnd - P4.x;
    const endY = clamp(P4.y + rightSlope * dxR * 0.72, P4.y + 8, SEA_BOTTOM - 28);
    const c1R = { x: P4.x + dxR * 0.42, y: P4.y + rightSlope * dxR * 0.42 };
    const c2R = { x: xEdgeEnd - dxR * 0.30, y: endY - rightSlope * dxR * 0.14 };
    const End = { x: xEdgeEnd, y: endY };
    postParts.push(fmtC(c1R, c2R, End));
    sampleCubicIntoTrace(P4, c1R, c2R, End, 14);
  } else {
    const xRejoin = Math.min(WIDTH - 12, P4.x + 68);
    const rj = spline.atX(xRejoin);
    const RJ = { x: xRejoin, y: rj.y };
    const dxR = RJ.x - P4.x;
    const slopeRJ = clamp(rj.dy / Math.max(1e-3, rj.dx), -1.1, 1.1);
    const c1R = { x: P4.x + dxR * 0.36, y: P4.y + rightSlope * dxR * 0.36 };
    const c2R = { x: RJ.x - dxR * 0.36, y: RJ.y - slopeRJ * dxR * 0.36 };
    postParts.push(fmtC(c1R, c2R, RJ));
    sampleCubicIntoTrace(P4, c1R, c2R, RJ, 14);

    for (const sp of spline.samples) {
      if (sp.x > xRejoin) {
        postParts.push(`L${r1(sp.x)} ${r1(sp.y)}`);
        pushTrace(sp.x, sp.y, sp.dx, sp.dy);
      }
    }
  }

  const waveLine = `${preParts.join('')}${barrelParts.join('')}${postParts.join('')}`;
  // Outer crest-to-tip path stops right at lip tip P2 so the top wake frames the foam cleanly without cutting the claws!
  const wakeOuterPath = preParts.join('');
  const lastTrace = tracePoints[tracePoints.length - 1];
  const waveArea = `${waveLine}L${r1(Math.max(WIDTH, lastTrace.x))} ${SEA_BOTTOM}L${r1(Math.min(0, P0.x))} ${SEA_BOTTOM}Z`;

  const approachPts = tracePoints.slice(0, crestEndIdx + 7);
  const landingPts = tracePoints.slice(faceEndIdx);
  const totalLenFrac = (sVal) => (traceLen > 0 ? clamp(sVal / traceLen, 0, 1) : 0);

  const lookupMonotonic = (arr, x) => {
    if (!arr.length) return { y: troughY - 40, angle: 0, frac: 0 };
    if (x <= arr[0].x) return { y: arr[0].y, angle: Math.atan2(arr[0].dy, arr[0].dx), frac: totalLenFrac(arr[0].s) };
    const end = arr[arr.length - 1];
    if (x >= end.x) return { y: end.y, angle: Math.atan2(end.dy, end.dx), frac: totalLenFrac(end.s) };
    let lo = 0;
    let hi = arr.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (arr[mid].x <= x) lo = mid;
      else hi = mid;
    }
    const a = arr[lo];
    const b = arr[hi];
    const f = b.x === a.x ? 0 : (x - a.x) / (b.x - a.x);
    const y = a.y + (b.y - a.y) * f;
    const dx = a.dx + (b.dx - a.dx) * f;
    const dy = a.dy + (b.dy - a.dy) * f;
    const sPos = a.s + (b.s - a.s) * f;
    return { y, angle: Math.atan2(dy, dx), frac: totalLenFrac(sPos) };
  };

  const launchEdge = approachPts[approachPts.length - 1];
  const lipWakeFrac = totalLenFrac(tracePoints[lipTipIdx].s);

  return {
    waveLine,
    wakeOuterPath,
    waveArea,
    peakScale: s,
    peak: {
      P0, L1, L2, P1, T1, T2, P2, U1, U2, P3, F1, F2, P4,
      launchPt: launchEdge,
      landPt: landingPts[0] || P4,
    },
    rideApproachAtX: (x) => lookupMonotonic(approachPts, x),
    rideLandingAtX: (x) => lookupMonotonic(landingPts, x),
    lipWakeFrac,
    landWakeFrac: totalLenFrac(tracePoints[faceEndIdx].s),
  };
}

/** Builds smoothed, ocean-sculpted weekly knots and integrates the curling peak wave silhouette. */
function buildFrontWave(facts, { peakY, troughY }) {
  const weeks = facts.weeks;
  const maxWeekTotal = Math.max(0, ...weeks.map((w) => w.total));
  const hasActivity = weeks.length > 0 && maxWeekTotal > 0;

  if (!hasActivity) {
    const knots = [];
    const count = 26;
    for (let i = 0; i <= count; i++) {
      const u = i / count;
      const x = u * WIDTH;
      const y = troughY - 26 - 15 * Math.sin(u * Math.PI * 4.5 + 0.4) - 6 * Math.sin(u * Math.PI * 9 + 1.2);
      knots.push({ x, y });
    }
    const spline = buildWaveSpline(knots);
    const geom = buildBreakingWaveGeometry(spline, WIDTH * 0.62, troughY - 40, troughY, false);
    return {
      hasActivity: false,
      spline,
      ...geom,
      peakX: WIDTH * 0.62,
      peakY: troughY - 40,
      secondaryCrests: [],
      weekXs: [],
    };
  }

  const raw = weeks.map((w) => Math.sqrt(Math.max(0, w.total) / maxWeekTotal));
  const smoothOcean = (arr) =>
    arr.map((v, i) => {
      const m2 = arr[Math.max(0, i - 2)];
      const m1 = arr[Math.max(0, i - 1)];
      const p1 = arr[Math.min(arr.length - 1, i + 1)];
      const p2 = arr[Math.min(arr.length - 1, i + 2)];
      return m2 * 0.08 + m1 * 0.20 + v * 0.36 + p1 * 0.24 + p2 * 0.12;
    });
  const smoothed = smoothOcean(smoothOcean(raw));

  let peakWeekIdx = 0;
  for (let i = 1; i < weeks.length; i++) {
    if (weeks[i].total > weeks[peakWeekIdx].total) peakWeekIdx = i;
  }

  const minSmooth = Math.min(...smoothed);
  const maxSmooth = Math.max(0.001, ...smoothed);
  const baselineLift = minSmooth * 0.68;
  const spanSmooth = Math.max(0.08, maxSmooth - baselineLift);

  const x0 = PAD;
  const x1 = WIDTH - 156;
  const span = Math.max(1, weeks.length - 1);
  const weekX = (i) => x0 + (i / span) * (x1 - x0);
  const heightSpan = troughY - peakY;

  const evalHeight = (norm, u) => {
    const quietSwell = 0.07 + 0.036 * Math.sin(u * Math.PI * 6.5 + 0.5) + 0.016 * Math.cos(u * Math.PI * 12);
    const shaped = clamp(Math.max(norm, quietSwell), 0, 1);
    return troughY - shaped * heightSpan;
  };

  const weekNorm = smoothed.map((v, i) => {
    const base = clamp((v - baselineLift) / spanSmooth, 0, 1);
    const distPeak = Math.abs(i - peakWeekIdx);
    if (distPeak === 0) return 1;
    if (distPeak === 1) return Math.max(base, 0.72);
    return base * 0.85;
  });

  const weekXs = weeks.map((_, i) => weekX(i));

  const knotIndices = new Set([0, weeks.length - 1]);
  for (let i = 0; i < weeks.length; i += 2) knotIndices.add(i);
  knotIndices.add(Math.max(0, peakWeekIdx - 1));
  knotIndices.add(peakWeekIdx);
  knotIndices.add(Math.min(weeks.length - 1, peakWeekIdx + 1));
  const sortedIdx = [...knotIndices].sort((a, b) => a - b);

  const knots = [{ x: 0, y: evalHeight(weekNorm[0] * 0.84, 0) }];
  for (const idx of sortedIdx) {
    const x = weekXs[idx];
    knots.push({ x, y: evalHeight(weekNorm[idx], x / WIDTH) });
  }
  const lastNorm = weekNorm[weeks.length - 1];
  knots.push({ x: x1 + 78, y: evalHeight(lastNorm * 0.48, (x1 + 78) / WIDTH) });
  knots.push({ x: WIDTH, y: evalHeight(Math.max(0.12, lastNorm * 0.24), 1) });

  const spline = buildWaveSpline(knots);
  const peakX = weekXs[peakWeekIdx];
  const actualPeakY = spline.atX(peakX).y;
  const geom = buildBreakingWaveGeometry(spline, peakX, actualPeakY, troughY, true);
  const secondaryCrests = findSecondaryCrests(spline, peakX, geom.peakScale, 2);

  return {
    hasActivity: true,
    spline,
    ...geom,
    peakX,
    peakY: actualPeakY,
    peakWeekIdx,
    secondaryCrests,
    weekXs,
  };
}

/**
 * Builds 3 clearly visible lighter woodblock contour lines inside the front wave that slide along it,
 * smoothly skipping the peak curl interior so the 2 dedicated inner curl lines sweep up into the lip
 * with zero criss-crossing.
 */
function buildWaterContours(wave) {
  const maxY = SEA_BOTTOM - 36;
  const peakStart = wave.peak ? wave.peak.P0.x + 8 : Infinity;
  const peakEnd = wave.peak ? wave.peak.P4.x - 8 : -Infinity;

  const mkSegments = (yOffset, scaleX, amp, skipPeak) => {
    const ranges = skipPeak && wave.peak
      ? [[Math.min(-40, peakStart), peakStart], [peakEnd, WIDTH + 40]]
      : [[-40, WIDTH + 40]];
    const paths = [];
    for (const [xA, xB] of ranges) {
      if (xB - xA < 48) continue;
      const steps = Math.max(3, Math.round((xB - xA) / 48));
      const knots = [];
      for (let i = 0; i <= steps; i++) {
        const x = xA + ((xB - xA) * i) / steps;
        const wy = wave.spline.atX(clamp(x, 0, WIDTH)).y;
        const y = clamp(wy + yOffset + amp * Math.sin(x * scaleX), wy + 18, maxY);
        knots.push({ x, y });
      }
      paths.push(buildWaveSpline(knots).crestPath);
    }
    return paths;
  };

  const baseContours = [
    { paths: mkSegments(28, 0.012, 4, true), dash: '104 32 56 26', period: LOOP / 3, id: 'surf-ct1', w: 3.4, op: 0.84 },
    { paths: mkSegments(56, 0.009, 5, true), dash: '128 38 64 32', period: LOOP / 2, id: 'surf-ct2', w: 3.0, op: 0.70 },
    { paths: mkSegments(86, 0.007, 4, false), dash: '92 36 52 28', period: LOOP / 2, id: 'surf-ct3', w: 2.6, op: 0.56 },
  ];

  // Two inner contour lines that curve directly up the breaking peak back and sweep into the curling lip.
  const curlContours = [];
  if (wave.hasActivity && wave.peakScale > 0) {
    const s = wave.peakScale;
    const tx = r1(wave.peakX);
    const ty = r1(wave.peakY);
    curlContours.push(
      `<g transform="translate(${tx},${ty}) scale(${s.toFixed(3)})">
        <path class="surf-ct1" d="M-128 192 C-76 150 -52 48 -4 14 C26 2 62 12 78 44" stroke-width="${(3.4 / s).toFixed(2)}" stroke-opacity="0.88" stroke-linecap="round"/>
        <path class="surf-ct2" d="M-96 198 C-56 158 -34 68 8 34 C26 22 48 24 62 39" stroke-width="${(3.0 / s).toFixed(2)}" stroke-opacity="0.74" stroke-linecap="round"/>
      </g>`,
    );
  }
  return { baseContours, curlContours };
}

/**
 * Woodblock claw foam band on the curling peak lip (hugging the exact outer silhouette from ~30%
 * before the crest to the lip tip, thick at the tip, with 6 varied claw-like fingers pointing down
 * into the open barrel + round foam drops), plus smaller matching leaning claws on the two secondary
 * crests. Drawn cleanly OVER the underside curl line so no wake line ever slices across the claws.
 */
function buildWoodblockFoam(wave, { frontFill, foamFill, darkOutline, lightSurface }) {
  if (!wave.hasActivity || !wave.peakScale) return { secondaryBodies: '', foamOverlay: '' };
  const s = wave.peakScale;
  const edgeStroke = lightSurface ? darkOutline : safeMix(darkOutline, '#000000', 0.2);

  // Outer edge from t=0.70 on P0->P1 (-55.6, 51.1 -> -8, 0) over top C(30,-14 78,2 92,52) to lip tip (92,52),
  // with 6 distinct varied Hokusai claws pointing down into the open barrel + 5 crisp round drops.
  const peakFoam = `
    <g transform="translate(${r1(wave.peakX)},${r1(wave.peakY)}) scale(${s.toFixed(3)})">
      <path d="M-55.6 51.1 C-41.9 30.3 -26.6 12 -8 0 C30 -14 78 2 92 52 C94 59 92 71 86 74 C83 63 81 54 77 52 C73 60 70 68 65 66 C64 56 63 46 57 43 C52 50 50 57 45 54 C45 44 45 35 38 32 C31 39 27 47 21 45 C22 36 21 28 14 26 C7 32 3 38 -3 35 C-2 28 -4 22 -11 22 C-19 28 -25 36 -31 35 C-32 29 -37 32 -42 39 C-47 45 -51 48 -55.6 51.1 Z" fill="${foamFill}" stroke="${edgeStroke}" stroke-width="${(1.8 / s).toFixed(2)}" stroke-linejoin="round"/>
      <circle class="surf-drip" cx="99" cy="66" r="5.2" fill="${foamFill}" stroke="${edgeStroke}" stroke-width="${(1.5 / s).toFixed(2)}"/>
      <circle class="surf-drip" cx="80" cy="83" r="3.8" fill="${foamFill}" stroke="${edgeStroke}" stroke-width="${(1.4 / s).toFixed(2)}"/>
      <circle class="surf-drip" cx="60" cy="77" r="2.9" fill="${foamFill}" stroke="${edgeStroke}" stroke-width="${(1.3 / s).toFixed(2)}"/>
      <circle class="surf-drip" cx="105" cy="49" r="3.2" fill="${foamFill}" stroke="${edgeStroke}" stroke-width="${(1.3 / s).toFixed(2)}"/>
      <circle class="surf-drip" cx="42" cy="65" r="2.5" fill="${foamFill}" stroke="${edgeStroke}" stroke-width="${(1.2 / s).toFixed(2)}"/>
    </g>
  `;

  // Two smaller crests in the same leaning-wave + foam-claw language (not dome caps).
  const secondaryBodies = wave.secondaryCrests.map(({ x, y }) => `
    <g transform="translate(${r1(x)},${r1(y)})">
      <path d="M-24 22 C-12 6 -2 -2 12 -2 C24 -2 34 6 38 20 C30 14 20 15 15 24 C10 32 18 42 32 46 L14 54 L-24 44 Z" fill="${frontFill}"/>
    </g>
  `).join('');

  const secondaryFoam = wave.secondaryCrests.map(({ x, y }) => `
    <g transform="translate(${r1(x)},${r1(y)})">
      <path d="M-18 14 C-10 3 -2 -3 11 -3 C23 -3 33 4 38 19 C38 23 35 28 32 27 C31 21 29 17 26 17 C23 22 21 25 18 24 C18 18 17 14 13 13 C9 17 6 21 3 19 C3 14 1 11 -4 11 C-9 14 -13 17 -18 14 Z" fill="${foamFill}" stroke="${edgeStroke}" stroke-width="1.6" stroke-linejoin="round"/>
      <circle class="surf-drip" cx="43" cy="24" r="2.7" fill="${foamFill}" stroke="${edgeStroke}" stroke-width="1.2"/>
      <circle class="surf-drip" cx="34" cy="33" r="2.1" fill="${foamFill}" stroke="${edgeStroke}" stroke-width="1.1"/>
    </g>
  `).join('');

  return {
    secondaryBodies,
    foamOverlay: `${peakFoam}${secondaryFoam}`,
  };
}

/** Computes the ~92-point surfer trajectory (launch off the curling lip, parabolic -360 deg backflip) and synced wake draining in 1.4s. */
function buildRideAnimation(wave, hasPeak) {
  const xStart = -54;
  const xDrop = 20;
  const tDrop = 0.24;
  const xEnd = WIDTH + 68;
  const posStops = [];
  const rotStops = [];
  const wakeStops = [];
  const outerWakeStops = [];

  const toPct = (t) => (t / LOOP) * 100;
  const timeline = [];
  // He pops a small air off each lesser crest.
  const hopAt = (x) => wave.secondaryCrests.reduce((lift, crest) => {
    const u = (x - crest.x + 6) / 128;
    return u > 0 && u < 1 ? Math.max(lift, 4 * 44 * u * (1 - u)) : lift;
  }, 0);
  const strike = (t, x, deg) => {
    const hop = hopAt(x);
    const pumping = Math.floor(t / 0.42) % 2 === 0;
    timeline.push([toPct(t), hop > 10 ? 'grab' : deg > 16 ? 'crouch' : deg < -20 ? 'carve' : pumping ? 'stand' : 'crouch', hop > 10]);
    return hop;
  };
  const poseFromSample = (x, sample) => {
    const deg = clamp((sample.angle * 180) / Math.PI, -52, 46);
    const rad = (deg * Math.PI) / 180;
    return {
      cx: x + SURFER_R * Math.sin(rad),
      cy: sample.y - SURFER_R * Math.cos(rad),
      deg,
      frac: sample.frac,
    };
  };

  if (!hasPeak) {
    const pushCalm = (t, x) => {
      const p = poseFromSample(x, wave.rideSampleAtX(x));
      const pct = toPct(t);
      p.cy -= strike(t, x, p.deg);
      posStops.push([pct, `transform:translate(${r1(p.cx)}px,${r1(p.cy)}px);opacity:1`]);
      rotStops.push([pct, `transform:rotate(${r1(p.deg)}deg)`]);
      wakeStops.push([pct, `stroke-dashoffset:${r1((1 - p.frac) * 1000)};opacity:1`]);
    };
    pushCalm(0, xStart);
    pushCalm(tDrop * 0.5, (xStart + xDrop) / 2);
    const steps = 62;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      pushCalm(tDrop + u * (RIDE_DURATION - tDrop), xDrop + (xEnd - xDrop) * u);
    }
    const stillPose = poseFromSample(WIDTH * 0.58, wave.rideSampleAtX(WIDTH * 0.58));
    finishLoop(
      posStops,
      rotStops,
      wakeStops,
      null,
      poseFromSample(xEnd, wave.rideSampleAtX(xEnd)),
      poseFromSample(xStart, wave.rideSampleAtX(xStart)),
    );
    return { posStops, rotStops, wakeStops, outerWakeStops: null, stillPose, timeline, flipInfo: null };
  }

  const launchPt = wave.peak.launchPt;
  const landPt = wave.peak.landPt;
  const xLaunch = launchPt.x;
  const xLand = clamp(landPt.x, xLaunch + 78, WIDTH - 20);
  const dPre = Math.max(40, xLaunch - xDrop);
  const dPost = Math.max(40, xEnd - xLand);
  const preFraction = clamp(dPre / (dPre + dPost), 0.12, 0.88);
  const groundDuration = RIDE_DURATION - tDrop - FLIP_DURATION;
  const tLaunch = tDrop + groundDuration * preFraction;
  const tLand = tLaunch + FLIP_DURATION;
  const lipFrac = Math.max(0.05, wave.lipWakeFrac);

  const pushApproach = (t, x) => {
    const p = poseFromSample(x, wave.rideApproachAtX(x));
    const pct = toPct(t);
    p.cy -= strike(t, x, p.deg);
    posStops.push([pct, `transform:translate(${r1(p.cx)}px,${r1(p.cy)}px);opacity:1`]);
    rotStops.push([pct, `transform:rotate(${r1(p.deg)}deg)`]);
    wakeStops.push([pct, `stroke-dashoffset:${r1((1 - p.frac) * 1000)};opacity:1`]);
    outerWakeStops.push([pct, `stroke-dashoffset:${r1((1 - clamp(p.frac / lipFrac, 0, 1)) * 1000)};opacity:1`]);
  };

  pushApproach(0, xStart);
  pushApproach(tDrop * 0.5, (xStart + xDrop) / 2);

  // 1. Approach ride (54 samples right up the curving peak back onto the curling lip).
  const preSteps = 54;
  for (let i = 0; i <= preSteps; i++) {
    const u = i / preSteps;
    pushApproach(tDrop + u * (tLaunch - tDrop), xDrop + dPre * u);
  }

  timeline.push([toPct(tLaunch), 'grab', true]);

  // 2. Backflip arc (24 samples — parabolic flight directly off the curling lip + full -360 deg backflip).
  const pLaunch = poseFromSample(xLaunch, wave.rideApproachAtX(xLaunch));
  const pLand = poseFromSample(xLand, wave.rideLandingAtX(xLand));
  const midBaseY = (pLaunch.cy + pLand.cy) / 2;
  const targetApexY = Math.max(98, Math.min(wave.peakY - 96, midBaseY - 92));
  const arcHeight = Math.max(64, midBaseY - targetApexY);
  const startDeg = Math.min(pLaunch.deg, -28);
  const endDeg = pLand.deg - 360;

  const flipSteps = 24;
  let apexPose = null;
  for (let i = 1; i <= flipSteps; i++) {
    const u = i / flipSteps;
    const t = tLaunch + u * FLIP_DURATION;
    const cx = pLaunch.cx + (pLand.cx - pLaunch.cx) * u;
    const cy = pLaunch.cy + (pLand.cy - pLaunch.cy) * u - 4 * arcHeight * u * (1 - u);
    const spinU = u < 0.5 ? 2 * u * u : 1 - ((-2 * u + 2) ** 2) / 2;
    const deg = startDeg + (endDeg - startDeg) * (0.3 * u + 0.7 * spinU);
    const frac = u < 0.4
      ? pLaunch.frac + (wave.lipWakeFrac - pLaunch.frac) * (u / 0.4)
      : wave.lipWakeFrac + (wave.landWakeFrac - wave.lipWakeFrac) * ((u - 0.4) / 0.6);
    const outerFrac = clamp(frac / lipFrac, 0, 1);
    const pct = toPct(t);
    posStops.push([pct, `transform:translate(${r1(cx)}px,${r1(cy)}px);opacity:1`]);
    rotStops.push([pct, `transform:rotate(${r1(deg)}deg)`]);
    wakeStops.push([pct, `stroke-dashoffset:${r1((1 - frac) * 1000)};opacity:1`]);
    outerWakeStops.push([pct, `stroke-dashoffset:${r1((1 - outerFrac) * 1000)};opacity:1`]);
    if (i === flipSteps / 2) {
      apexPose = { cx, cy, deg: -176 };
    }
  }

  // 3. Landing carve out to right edge (14 samples).
  const postSteps = 14;
  const postDuration = RIDE_DURATION - tLand;
  for (let i = 1; i <= postSteps; i++) {
    const u = i / postSteps;
    const t = tLand + u * postDuration;
    const x = xLand + dPost * u;
    const p = poseFromSample(x, wave.rideLandingAtX(x));
    const pct = toPct(t);
    timeline.push([pct, i < 6 ? 'crouch' : 'carve', false]);
    posStops.push([pct, `transform:translate(${r1(p.cx)}px,${r1(p.cy)}px);opacity:1`]);
    rotStops.push([pct, `transform:rotate(${r1(p.deg - 360)}deg)`]);
    wakeStops.push([pct, `stroke-dashoffset:${r1((1 - p.frac) * 1000)};opacity:1`]);
    outerWakeStops.push([pct, 'stroke-dashoffset:0;opacity:1']);
  }

  finishLoop(
    posStops,
    rotStops,
    wakeStops,
    outerWakeStops,
    poseFromSample(xEnd, wave.rideLandingAtX(xEnd)),
    poseFromSample(xStart, wave.rideApproachAtX(xStart)),
    -360,
  );

  return {
    posStops,
    rotStops,
    wakeStops,
    outerWakeStops,
    timeline,
    stillPose: apexPose || { cx: wave.peakX + 38, cy: Math.max(98, wave.peakY - 96), deg: -176 },
    flipInfo: {
      tDrop,
      xDrop,
      tLaunch,
      tLand,
      pLaunchPct: toPct(tLaunch),
      pLandPct: toPct(tLand),
      xLaunch,
      xLand,
      yLaunch: launchPt.y,
      yLand: landPt.y,
    },
  };
}

function finishLoop(posStops, rotStops, wakeStops, outerWakeStops, endPose, startPose, endOffsetDeg = 0) {
  const rideEndPct = (RIDE_DURATION / LOOP) * 100; // 90.67% -> 1.4s until return at 100%

  posStops.push([rideEndPct + 0.8, `transform:translate(${r1(endPose.cx)}px,${r1(endPose.cy)}px);opacity:0`]);
  posStops.push([98.8, `transform:translate(${r1(startPose.cx)}px,${r1(startPose.cy)}px);opacity:0`]);
  posStops.push([100, `transform:translate(${r1(startPose.cx)}px,${r1(startPose.cy)}px);opacity:1`]);

  rotStops.push([rideEndPct + 0.8, `transform:rotate(${r1(endPose.deg + endOffsetDeg)}deg)`]);
  rotStops.push([98.8, `transform:rotate(${r1(startPose.deg)}deg)`]);
  rotStops.push([100, `transform:rotate(${r1(startPose.deg)}deg)`]);

  // Wake drains smoothly off the right edge during the 1.4s exit-to-return gap.
  const pushDrain = (stops) => {
    stops.push([rideEndPct + 0.4, 'stroke-dashoffset:0;opacity:1']);
    stops.push([98.4, 'stroke-dashoffset:-1000;opacity:0.15']);
    stops.push([98.8, 'stroke-dashoffset:-1000;opacity:0']);
    stops.push([99.2, 'stroke-dashoffset:1000;opacity:0']);
    stops.push([100, 'stroke-dashoffset:1000;opacity:1']);
  };
  pushDrain(wakeStops);
  if (outerWakeStops) pushDrain(outerWakeStops);
}

/** Builds synced counter stops that climb as the surfer crosses each week, ending on facts.total. */
function buildCounterStops(facts, wave, flipInfo) {
  if (!facts.total || !wave.hasActivity) {
    return [[0, facts.total], [100, facts.total]];
  }
  const xDrop = flipInfo ? flipInfo.xDrop : 20;
  const tDrop = flipInfo ? flipInfo.tDrop : 0.24;
  const xEnd = WIDTH + 68;
  const sumWeeks = facts.weeks.reduce((acc, w) => acc + w.total, 0);
  const scale = sumWeeks > 0 ? facts.total / sumWeeks : 1;

  const timeAtX = (x) => {
    if (!flipInfo) {
      return tDrop + ((x - xDrop) / (xEnd - xDrop)) * (RIDE_DURATION - tDrop);
    }
    if (x <= flipInfo.xLaunch) {
      return tDrop + ((x - xDrop) / Math.max(1, flipInfo.xLaunch - xDrop)) * (flipInfo.tLaunch - tDrop);
    }
    if (x <= flipInfo.xLand) {
      return flipInfo.tLaunch + ((x - flipInfo.xLaunch) / Math.max(1, flipInfo.xLand - flipInfo.xLaunch)) * FLIP_DURATION;
    }
    return flipInfo.tLand + ((x - flipInfo.xLand) / Math.max(1, xEnd - flipInfo.xLand)) * (RIDE_DURATION - flipInfo.tLand);
  };

  const stops = [[0, 0]];
  let running = 0;
  let lastShown = 0;
  for (let i = 0; i < facts.weeks.length; i++) {
    running += facts.weeks[i].total;
    const val = i === facts.weeks.length - 1 ? facts.total : Math.round(running * scale);
    if (val > lastShown) {
      const pct = clamp((timeAtX(wave.weekXs[i]) / LOOP) * 100, 1, 90);
      stops.push([pct, val]);
      lastShown = val;
    }
  }
  if (lastShown !== facts.total) {
    stops.push([90, facts.total]);
  }
  stops.push([99.2, facts.total]);
  return stops;
}

/** Deterministic burst of 13 sculpted spray drops off the curling lip (9) and landing splash (4). */
function buildSprayDrops(wave, flipInfo, { accent, foamFill, darkOutline }, seed) {
  if (!flipInfo) return { css: '', body: '' };
  const rand = seededPrng(seed);
  const drops = [];
  let css = '';
  const lipX = flipInfo.xLaunch + 8;
  const lipY = flipInfo.yLaunch;

  for (let i = 0; i < 9; i++) {
    const id = `surf-sp${i}`;
    const angleDeg = -148 + i * 18 + (rand() - 0.5) * 7;
    const angle = (angleDeg * Math.PI) / 180;
    const dist = 54 + rand() * 64;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist;
    const endX = dx * 1.42;
    const endY = dy * 1.1 + 38;
    const rx = r1(4.8 + rand() * 2.8);
    const ry = r1(2.4 + rand() * 1.4);
    const fill = i % 2 === 0 ? accent : foamFill;
    const strokeAttr = ` stroke="${darkOutline}" stroke-width="1.6"`;
    const startP = flipInfo.pLaunchPct + i * 0.16;
    const midP = startP + 3.2;
    const endP = Math.min(97, startP + 8.0);

    css += `.${id}{transform:translate(${r1(dx * 0.72)}px,${r1(dy * 0.72)}px) scale(0.98);opacity:0.96;animation:${id} ${LOOP}s linear infinite;}`;
    css += keyframes(id, [
      [0, 'transform:translate(0px,0px) scale(0.2);opacity:0'],
      [Math.max(0.1, startP - 0.1), 'transform:translate(0px,0px) scale(0.2);opacity:0'],
      [startP + 0.6, `transform:translate(${r1(dx * 0.32)}px,${r1(dy * 0.32)}px) scale(1.18);opacity:1`],
      [midP, `transform:translate(${r1(dx)}px,${r1(dy)}px) scale(0.96);opacity:0.96`],
      [endP, `transform:translate(${r1(endX)}px,${r1(endY)}px) scale(0.15);opacity:0`],
      [100, 'transform:translate(0px,0px) scale(0.2);opacity:0'],
    ]);
    drops.push(
      `<g transform="translate(${r1(lipX)},${r1(lipY)})"><g class="${id}"><ellipse rx="${rx}" ry="${ry}" transform="rotate(${r1(angleDeg)})" fill="${fill}"${strokeAttr}/></g></g>`,
    );
  }

  for (let i = 0; i < 4; i++) {
    const id = `surf-spl${i}`;
    const angleDeg = -136 + i * 30 + (rand() - 0.5) * 10;
    const angle = (angleDeg * Math.PI) / 180;
    const dist = 36 + rand() * 38;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist;
    const rx = r1(4.0 + rand() * 2.2);
    const ry = r1(2.2 + rand() * 1.2);
    const fill = i % 2 === 1 ? accent : foamFill;
    const strokeAttr = ` stroke="${darkOutline}" stroke-width="1.5"`;
    const startP = flipInfo.pLandPct + i * 0.16;
    const midP = startP + 2.6;
    const endP = Math.min(97, startP + 6.0);

    css += `.${id}{opacity:0;animation:${id} ${LOOP}s linear infinite;}`;
    css += keyframes(id, [
      [0, 'transform:translate(0px,0px) scale(0.2);opacity:0'],
      [Math.max(0.1, startP - 0.1), 'transform:translate(0px,0px) scale(0.2);opacity:0'],
      [startP + 0.6, `transform:translate(${r1(dx * 0.35)}px,${r1(dy * 0.35)}px) scale(1.15);opacity:1`],
      [midP, `transform:translate(${r1(dx)}px,${r1(dy)}px) scale(0.92);opacity:0.94`],
      [endP, `transform:translate(${r1(dx * 1.35)}px,${r1(dy * 0.8 + 26)}px) scale(0.15);opacity:0`],
      [100, 'transform:translate(0px,0px) scale(0.2);opacity:0'],
    ]);
    drops.push(
      `<g transform="translate(${r1(flipInfo.xLand)},${r1(flipInfo.yLand)})"><g class="${id}"><ellipse rx="${rx}" ry="${ry}" transform="rotate(${r1(angleDeg)})" fill="${fill}"${strokeAttr}/></g></g>`,
    );
  }

  return { css, body: `<g>${drops.join('')}</g>` };
}

/** Month ticks (>= 15px for GitHub 70% scale legibility) placed cleanly along the base of the front wave. */
function buildMonthLabels(facts, wave, labelColor) {
  if (!wave.hasActivity || !facts.weeks.length) return '';
  const labels = [];
  let prevKey = '';
  let lastX = -100;
  for (let i = 0; i < facts.weeks.length; i++) {
    const firstDay = facts.weeks[i].days.find((d) => d.date);
    if (!firstDay) continue;
    const key = firstDay.date.slice(0, 7);
    if (key === prevKey) continue;
    prevKey = key;
    const x = wave.weekXs[i];
    if (x < PAD || x > WIDTH - PAD - 34) continue;
    if (x - lastX < 46) continue;
    const monthObj = facts.months.find((m) => m.key === key);
    if (!monthObj || !monthObj.label) continue;
    labels.push(plateText(r1(x), SEA_BOTTOM - 12, monthObj.label, 'm', `font-size="15" fill="${labelColor}" opacity="0.92"`));
    lastX = x;
  }
  return labels.join('');
}

export function renderSurf(facts, theme) {
  const baseBg = isHex(theme.bg) ? theme.bg : (isHex(theme.cardBg) ? theme.cardBg : '#0A2A8C');
  const barBg = isHex(theme.barBg) ? theme.barBg : '#1E3D9E';
  const lightSurface = isLightHex(baseBg);

  // Header row: role left, @login right at baseline y=44 (fit both so hostile long inputs never collide).
  const loginStr = facts.login ? `@${facts.login}` : '';
  const loginShown = fitMonoText(loginStr, 16, INNER * 0.34);
  const loginW = loginShown ? monoTextWidth(loginShown, 16) + 24 : 0;
  const roleShown = fitMonoText(facts.role, 16, Math.max(120, INNER - loginW));

  // Monumental display name: fills plate width, feet standing in water.
  const nameRaw = facts.name || 'DEVELOPER';
  const naturalSize = Math.min(350, (INNER / Math.max(1, displayWidth(nameRaw, 100))) * 100);
  const nameSize = Math.max(96, naturalSize);
  const nameShown = fitDisplay(nameRaw, nameSize, INNER);
  const capHeight = nameSize * DISPLAY_CAP;
  const nameBaseline = Math.max(Math.round(66 + capHeight), 205);

  // Front wave heights: quiet months stay substantial. The crest only bites the feet of the letters:
  // any higher and its back slope hides a whole stroke, which turned BRIAN LE into BRIAN IE.
  const troughY = 516;
  const desiredPeakY = capHeight >= 150
    ? Math.round(nameBaseline - capHeight * 0.17)
    : Math.round(nameBaseline - capHeight * 0.22);
  const peakY = clamp(desiredPeakY, 194, 310);
  const wave = buildFrontWave(facts, { peakY, troughY });
  const hasPeak = Boolean(facts.peak && wave.hasActivity);
  const ride = buildRideAnimation(wave, hasPeak);

  // Three seamless drifting swell layers in steps between bg and barBg, in front of the name's feet.
  const feetDip = capHeight >= 150 ? Math.min(20, capHeight * 0.11) : 5;
  const sw1Y = Math.round(nameBaseline - feetDip * 0.4);
  const sw2Y = Math.round(Math.max(sw1Y + 54, 396));
  const sw3Y = Math.round(Math.max(sw2Y + 54, 450));

  const swell1 = swellPath({ meanY: sw1Y, amp1: 7, amp2: 3, phase: 0.4, period: 400, bottom: SEA_BOTTOM });
  const swell2 = swellPath({ meanY: sw2Y, amp1: 11, amp2: 4, phase: 2.1, period: 480, bottom: SEA_BOTTOM });
  const swell3 = swellPath({ meanY: sw3Y, amp1: 13, amp2: 5, phase: 4.0, period: 600, bottom: SEA_BOTTOM });

  const sw1Fill = safeMix(baseBg, barBg, 0.42);
  const sw2Fill = safeMix(baseBg, barBg, 0.78);
  const sw3Fill = lightSurface ? safeMix(barBg, theme.text, 0.08) : barBg;
  const frontFill = lightSurface
    ? safeMix(barBg, theme.text, 0.18)
    : safeMix(baseBg, '#000000', 0.26);
  const contourStroke = lightSurface
    ? safeMix(baseBg, '#FFFFFF', 0.35)
    : safeMix(barBg, theme.text, 0.34);
  const foamFill = lightSurface ? baseBg : theme.text;
  const darkOutline = lightSurface
    ? (isHex(theme.text) ? theme.text : '#1F1B16')
    : safeMix(baseBg, '#000000', 0.62);

  const { baseContours, curlContours } = buildWaterContours(wave);
  const { secondaryBodies, foamOverlay } = buildWoodblockFoam(wave, {
    frontFill,
    foamFill,
    darkOutline,
    lightSurface,
  });

  const seed = ((facts.total || 17) * 2654435761 + nameRaw.length * 97) >>> 0;
  const spray = buildSprayDrops(wave, ride.flipInfo, { accent: theme.accent, foamFill, darkOutline }, seed);

  // Peak flag: >= 18px mono text, popped cleanly to the left of the curling peak lip.
  let flagBody = '';
  let flagCss = '';
  if (hasPeak && ride.flipInfo) {
    const flagText = `${facts.peak.count} ON ${facts.peak.label}`;
    const flagW = r1(monoTextWidth(flagText, 18) + 22);
    const flagH = 34;
    const anchorX = wave.peak.P1.x;
    const anchorY = wave.peak.P1.y - 2;
    const preferLeft = anchorX - flagW - 30 >= PAD;
    const flagX = r1(clamp(preferLeft ? anchorX - flagW - 28 : wave.peak.P2.x + 24, PAD, WIDTH - PAD - flagW));
    const flagY = r1(clamp(anchorY - 46, 58, SEA_BOTTOM - 72));
    const flagTextFill = isHex(theme.accent) ? inkOn(theme.accent) : '#FFF8EE';
    const mastX = preferLeft ? flagX + flagW : flagX;

    const pPop = ride.flipInfo.pLaunchPct + 1.2;
    flagCss = `.surf-flag{transform-box:fill-box;transform-origin:center bottom;opacity:1;animation:surf-flag ${LOOP}s ease-out infinite;}` +
      keyframes('surf-flag', [
        [0, 'opacity:0;transform:translateY(10px) scale(0.86)'],
        [Math.max(0.1, pPop - 0.2), 'opacity:0;transform:translateY(10px) scale(0.86)'],
        [pPop + 1.8, 'opacity:1;transform:translateY(-2px) scale(1.04)'],
        [pPop + 3.6, 'opacity:1;transform:translateY(0px) scale(1)'],
        [91.5, 'opacity:1;transform:translateY(0px) scale(1)'],
        [98.2, 'opacity:0;transform:translateY(4px) scale(0.96)'],
        [100, 'opacity:0;transform:translateY(10px) scale(0.86)'],
      ]);

    flagBody = `<g class="surf-flag">
      <line x1="${r1(mastX)}" y1="${r1(flagY + flagH / 2)}" x2="${r1(anchorX)}" y2="${r1(anchorY)}" stroke="${theme.accent}" stroke-width="2.6"/>
      <circle cx="${r1(anchorX)}" cy="${r1(anchorY)}" r="4.2" fill="${theme.accent}"/>
      <rect x="${flagX}" y="${flagY}" width="${flagW}" height="${flagH}" rx="3" fill="${theme.accent}" stroke="${darkOutline}" stroke-width="2"/>
      ${plateText(r1(flagX + 11), r1(flagY + 23), flagText, 'm', `font-size="18" fill="${flagTextFill}"`)}
    </g>`;
  }

  const accent = isHex(theme.accent) ? theme.accent : '#FF7A2F';
  const launchPct = ride.flipInfo ? ride.flipInfo.pLaunchPct : 70;
  const ridePct = (RIDE_DURATION / LOOP) * 100;
  const sky = sun({
    cx: WIDTH * 0.5, cy: Math.max(196, nameBaseline - 148), r: 158, launch: launchPct, out: ridePct - 1, loop: LOOP,
    fill: lightSurface ? safeMix(accent, baseBg, 0.45) : safeMix(accent, baseBg, 0.14), ray: safeMix(baseBg, lightSurface ? accent : barBg, lightSurface ? 0.2 : 0.8),
  });
  const word = letters({ name: nameShown, x: PAD - 3, y: nameBaseline, size: nameSize, peakX: wave.peakX, launch: launchPct, loop: LOOP });
  const riding = poses(ride.timeline, LOOP, {
    accent: theme.accent, edge: darkOutline, still: ride.flipInfo ? 'grab' : 'stand',
    standing: `<use href="#surf-rider-body" fill="${darkOutline}" stroke="${darkOutline}" stroke-width="6.2" stroke-linejoin="round" stroke-linecap="round"/><use href="#surf-rider-body" fill="${theme.accent}"/>`,
  });
  const tail = tailSpray(ride.timeline.map(([pct, , air]) => [pct, `opacity:${air ? 0 : 1}`]).concat([[ridePct, 'opacity:0']]), LOOP, { foam: foamFill, edge: darkOutline });

  // The shark shows up for a real gap of a week or more that he reaches before the launch.
  const gap = longestGap(facts.days);
  let fin = null;
  if (ride.flipInfo && gap.days >= 7 && wave.weekXs[gap.toWeek] + 150 < ride.flipInfo.xLaunch) {
    const { xDrop, tDrop, xLaunch, tLaunch } = ride.flipInfo;
    const gapText = `${gap.days} QUIET DAYS`;
    const gapW = monoTextWidth(gapText, 17) + 22;
    fin = shark({
      gap, xs: wave.weekXs, loop: LOOP, fill: safeMix(baseBg, '#000000', lightSurface ? 0.55 : 0.5), edge: lightSurface ? darkOutline : foamFill,
      yAt: (x) => wave.spline.atX(clamp(x, 0, WIDTH)).y,
      timeAt: (x) => tDrop + ((x - xDrop) / Math.max(1, xLaunch - xDrop)) * (tLaunch - tDrop),
      label: (x, y) => `<rect x="${r1(x - gapW / 2)}" y="${r1(y + 20)}" width="${r1(gapW)}" height="28" rx="3" fill="${foamFill}"/>${plateText(r1(x), r1(y + 40), gapText, 'm', `font-size="17" text-anchor="middle" fill="${lightSurface ? darkOutline : frontFill}"`)}`,
    });
  }

  // Metrics row (original 5 columns; first column uses live synced counter()).
  const staticMetrics = [
    { value: facts.commits.toLocaleString('en-US'), label: 'commits' },
    { value: facts.activeDays.toLocaleString('en-US'), label: 'active days' },
    { value: String(facts.maxStreak), label: 'day best streak' },
    { value: facts.pullRequests.toLocaleString('en-US'), label: 'pull requests' },
  ];
  const columnW = INNER / 5;
  const maxValW = Math.max(
    displayWidth(facts.total.toLocaleString('en-US'), 48),
    ...staticMetrics.map((m) => displayWidth(m.value, 48)),
  );
  const metricSize = maxValW > columnW - 14 ? Math.max(28, Math.floor((48 * (columnW - 14)) / maxValW)) : 48;

  const countStops = buildCounterStops(facts, wave, ride.flipInfo);
  const contribCounter = counter({
    id: 'surf-count',
    x: PAD,
    y: METRICS_Y,
    size: metricSize,
    stops: countStops,
    duration: LOOP,
    anchor: 'start',
    display: true,
    cls: 'ink',
  });

  const monthLabelColor = lightSurface ? theme.text : theme.secondaryText;
  const ruleColor = isHex(theme.subtleBorder) ? theme.subtleBorder : barBg;

  const contourCss = baseContours
    .map((c, idx) => {
      const dashLen = c.dash.split(' ').reduce((sum, v) => sum + Number(v), 0);
      return `.${c.id}{stroke-dasharray:${c.dash};animation:${c.id} ${c.period.toFixed(2)}s linear infinite;}` +
        keyframes(c.id, [
          [0, 'stroke-dashoffset:0'],
          [100, `stroke-dashoffset:${idx % 2 === 0 ? -dashLen : dashLen}`],
        ]);
    })
    .join('');

  const outerWakeCss = ride.outerWakeStops
    ? `.surf-wake-lip{stroke-dasharray:1000;stroke-dashoffset:0;opacity:1;animation:surf-wake-lip ${LOOP}s linear infinite;}${keyframes('surf-wake-lip', ride.outerWakeStops)}`
    : '';

  const css = `
    .surf-sw1{animation:surf-sw1 ${LOOP}s linear infinite;}
    .surf-sw2{animation:surf-sw2 ${(LOOP / 2).toFixed(2)}s linear infinite;}
    .surf-sw3{animation:surf-sw3 ${(LOOP / 3).toFixed(2)}s linear infinite;}
    ${keyframes('surf-sw1', [[0, 'transform:translateX(0px)'], [100, 'transform:translateX(-400px)']])}
    ${keyframes('surf-sw2', [[0, 'transform:translateX(0px)'], [100, 'transform:translateX(-480px)']])}
    ${keyframes('surf-sw3', [[0, 'transform:translateX(0px)'], [100, 'transform:translateX(-600px)']])}
    ${contourCss}
    .surf-wake{stroke-dasharray:1000;stroke-dashoffset:0;opacity:1;animation:surf-wake ${LOOP}s linear infinite;}
    ${keyframes('surf-wake', ride.wakeStops)}
    ${outerWakeCss}
    .surf-pos{transform:translate(${r1(ride.stillPose.cx)}px,${r1(ride.stillPose.cy)}px);opacity:1;animation:surf-pos ${LOOP}s linear infinite;}
    .surf-rot{transform:rotate(${r1(ride.stillPose.deg)}deg);animation:surf-rot ${LOOP}s linear infinite;}
    ${keyframes('surf-pos', ride.posStops)}
    ${keyframes('surf-rot', ride.rotStops)}
    ${spray.css}
    ${flagCss}
    ${contribCounter.css}
    ${sky.css}${word.css}${riding.css}${tail.css}${fin ? fin.css : ''}
    .surf-drip{transform-box:fill-box;animation:surf-drip 1.5s ease-in infinite}.surf-drip:nth-of-type(2n){animation-delay:-.5s}.surf-drip:nth-of-type(3n){animation-delay:-1s}
    @keyframes surf-drip{0%{transform:translate(-3px,-10px);opacity:0}25%{opacity:1}100%{transform:translate(5px,34px);opacity:0}}
  `;

  // Sculpted poster-grade surfer silhouette scaled 1.35x (~88px tall, center-of-mass at 0,0):
  // accent body + cream board, both wrapped in a ~4px dark outline that holds over cream letters and water.
  const defs = `
    <clipPath id="surf-sea-clip"><rect x="0" y="0" width="${WIDTH}" height="${SEA_BOTTOM}"/></clipPath>
    <clipPath id="surf-front-clip"><path d="${wave.waveArea}"/></clipPath>
    <g id="surf-rider-body">
      <path d="M9.5 -33.5 C15 -33.5 18.2 -29.8 17.6 -25.4 C17 -22 14.4 -19.8 12.2 -19.2 L13.4 -16.8 C19.5 -17.4 26.5 -19.6 36.2 -24.2 C38.5 -25.1 40.2 -22.5 38.2 -20.8 C28.2 -14.2 19.4 -11.8 11.4 -10.8 L9.2 -2.2 C14.6 0.8 20 4.6 20.4 9.2 C20.8 12.6 17.6 17.2 15.6 22 L8.4 22 C9.8 16.8 12 12.6 11.4 10 C10.8 7.8 5.8 5.2 1.2 3.8 C-3.4 6 -8.8 9.2 -11.6 12.5 C-13.8 15 -15 18.5 -16 22 L-23.2 22 C-22.4 16.4 -20.4 10.8 -17.2 6.6 C-14 2.4 -9.8 -0.6 -7.4 -2.6 L-7.2 -12.6 C-15.2 -13.2 -25.4 -13.4 -35.6 -11.8 C-38.2 -11.4 -38.6 -14.8 -36.2 -15.8 C-25.4 -19.8 -14.8 -20.2 -5.2 -19 C-1.8 -18.6 2.4 -18.8 5.2 -19.8 C3.6 -22 3 -25.4 4.2 -28.6 C5.2 -31.8 7.2 -33.5 9.5 -33.5 Z"/>
    </g>
    <g id="surf-rider-board">
      <path d="M-41.5 22 Q-14 29.6 18.5 27.2 Q36 25.4 46 15.6 Q34 17.8 14.5 20.6 Q-13.5 21.8 -40 19.4 Z"/>
      <path d="M-25 26.2 Q-29.5 34.2 -38 34.6 Q-31.5 29.2 -33 24.8 Z"/>
    </g>
    ${contribCounter.defs}${poseDefs()}
  `;

  const body = `
    <g clip-path="url(#surf-sea-clip)">${sky.body}</g>
    ${plateText(PAD, 44, roleShown, 'm ink', 'font-size="16"')}
    ${loginShown ? plateText(WIDTH - PAD, 44, loginShown, 'm mut', 'font-size="16" text-anchor="end"') : ''}
    ${word.body}
    <g clip-path="url(#surf-sea-clip)">
      <g class="surf-sw1">
        <path d="${swell1.area}" fill="${sw1Fill}"/>
        <path d="${swell1.line}" stroke="${theme.text}" stroke-opacity="0.22" stroke-width="1.5"/>
      </g>
      <g class="surf-sw2">
        <path d="${swell2.area}" fill="${sw2Fill}"/>
        <path d="${swell2.line}" stroke="${theme.text}" stroke-opacity="0.26" stroke-width="1.6"/>
      </g>
      <g class="surf-sw3">
        <path d="${swell3.area}" fill="${sw3Fill}"/>
        <path d="${swell3.line}" stroke="${theme.text}" stroke-opacity="0.30" stroke-width="1.8"/>
      </g>
      ${fin ? fin.fin : ''}
      ${secondaryBodies}
      <path d="${wave.waveArea}" fill="${frontFill}"/>
      <g clip-path="url(#surf-front-clip)" stroke="${contourStroke}">
        ${baseContours.map((c) => c.paths.map((d) => `<path class="${c.id}" d="${d}" stroke-width="${c.w}" stroke-opacity="${c.op}" stroke-linecap="round"/>`).join('')).join('')}
        ${curlContours.join('')}
      </g>
      <path d="${wave.waveLine}" stroke="${lightSurface ? darkOutline : foamFill}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="surf-wake" pathLength="1000" d="${wave.waveLine}" stroke="${theme.accent}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      ${foamOverlay}
      ${ride.outerWakeStops ? `<path class="surf-wake-lip" pathLength="1000" d="${wave.wakeOuterPath}" stroke="${theme.accent}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
      ${fin ? fin.label : ''}
      ${buildMonthLabels(facts, wave, monthLabelColor)}
    </g>
    ${spray.body}
    <g class="surf-pos">
      <g class="surf-rot">
        <g transform="scale(${SURFER_SCALE})">
          ${tail.body}
          <use href="#surf-rider-board" fill="${darkOutline}" stroke="${darkOutline}" stroke-width="6.2" stroke-linejoin="round" stroke-linecap="round"/>
          ${riding.body}
          <use href="#surf-rider-board" fill="${foamFill}"/>
          <path d="M-34 21.8 Q-8 24.8 18 23.2 Q32 21.8 40 17.8" stroke="${theme.accent}" stroke-width="1.8" stroke-linecap="round"/>
        </g>
      </g>
    </g>
    ${flagBody}
    <line x1="0" y1="${SEA_BOTTOM}" x2="${WIDTH}" y2="${SEA_BOTTOM}" stroke="${ruleColor}" stroke-width="1.5" stroke-opacity="0.65"/>
    ${contribCounter.body}
    ${plateText(PAD, METRICS_Y + 23, 'contributions', 'm mut', 'font-size="15"')}
    ${staticMetrics.map((m, i) => plateMetric({ x: Math.round(PAD + (i + 1) * columnW), y: METRICS_Y, value: m.value, label: m.label, size: metricSize })).join('')}
  `;

  return plate({ height: HEIGHT, title: facts.title, theme, css, defs, body });
}
