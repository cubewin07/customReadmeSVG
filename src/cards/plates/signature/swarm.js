import {
  DISPLAY_CAP, PLATE_PAD, PLATE_WIDTH, displayWidth, fitDisplay,
  fitMonoText, inkOn, mixColor, plate, plateMetric, plateText,
} from '../../../svg/plate.js';
import { keyframes } from './motion.js';

const WIDTH = PLATE_WIDTH;
const HEIGHT = 620;
const PAD = PLATE_PAD;
const INNER = WIDTH - PAD * 2;
const STAGE_X0 = PAD;
const STAGE_X1 = WIDTH - PAD;
const STAGE_Y0 = 58;
const STAGE_Y1 = 428;
const STAGE_W = STAGE_X1 - STAGE_X0;
const STAGE_H = STAGE_Y1 - STAGE_Y0;
const STAGE_CX = WIDTH / 2;
const STAGE_CY = (STAGE_Y0 + STAGE_Y1) / 2;
const DURATION = 19.2;
const WAVE_BUCKETS = 16;
const BASE_R = 10;
const PEAK_DISC_R = 114;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

const FULL_MONTHS = {
  JAN: 'JANUARY', FEB: 'FEBRUARY', MAR: 'MARCH', APR: 'APRIL', MAY: 'MAY', JUN: 'JUNE',
  JUL: 'JULY', AUG: 'AUGUST', SEP: 'SEPTEMBER', OCT: 'OCTOBER', NOV: 'NOVEMBER', DEC: 'DECEMBER',
};

// Strict 2-dot-thick (9-row base) and 1-dot-thick (7-row base) bitmap alphabets ('/' splits rows).
const RAW_GLYPHS_2 = {
  A: '.#####./#######/##...##/##...##/#######/#######/##...##/##...##/##...##',
  B: '######./#######/##...##/######./######./##...##/##...##/#######/######.',
  C: '.#####./#######/##...../##...../##...../##...../##...../#######/.#####.',
  D: '#####../######./##...##/##...##/##...##/##...##/##...##/######./#####..',
  E: '######/######/##..../#####./#####./##..../##..../######/######',
  F: '######/######/##..../#####./#####./##..../##..../##..../##....',
  G: '.#####./#######/##...../##...../##..###/##..###/##...##/#######/.#####.',
  H: '##...##/##...##/##...##/#######/#######/##...##/##...##/##...##/##...##',
  I: '##/##/##/##/##/##/##/##/##',
  J: '....##/....##/....##/....##/....##/##..##/##..##/######/.####.',
  K: '##...##/##..##./##.##../####.../####.../##.##../##..##./##...##/##...##',
  L: '##..../##..../##..../##..../##..../##..../##..../######/######',
  M: '##....##/###..###/########/##.##.##/##.##.##/##....##/##....##/##....##/##....##',
  N: '##...##/###..##/####.##/#######/#######/##.####/##..###/##...##/##...##',
  O: '.#####./#######/##...##/##...##/##...##/##...##/##...##/#######/.#####.',
  P: '######./#######/##...##/#######/######./##...../##...../##...../##.....',
  Q: '.#####./#######/##...##/##...##/##...##/##.#.##/##..###/#######/.####.#',
  R: '######./#######/##...##/#######/######./##..##./##...##/##...##/##...##',
  S: '.#####./#######/##...../.#####./..#####/.....##/.....##/#######/.#####.',
  T: '######/######/..##../..##../..##../..##../..##../..##../..##..',
  U: '##...##/##...##/##...##/##...##/##...##/##...##/##...##/#######/.#####.',
  V: '##...##/##...##/##...##/##...##/##...##/.##.##./.#####./..###../..###..',
  W: '##....##/##....##/##....##/##....##/##.##.##/##.##.##/########/###..###/##....##',
  X: '##...##/##...##/.##.##./..###../..###../.##.##./##...##/##...##/##...##',
  Y: '##..##/##..##/.####./..##../..##../..##../..##../..##../..##..',
  Z: '#######/#######/....##./...##../..##.../.##..../##...../#######/#######',
  '0': '.#####./#######/##...##/##..###/#######/###..##/##...##/#######/.#####.',
  '1': '..###./.####./##.##./...##./...##./...##./...##./######/######',
  '2': '.#####./#######/##...##/....##./..###../.##..../##...../#######/#######',
  '3': '.#####./#######/##...##/..####./..####./.....##/##...##/#######/.#####.',
  '4': '...###./..####./.##.##./##..##./#######/#######/....##./....##./....##.',
  '5': '#######/#######/##...../######./#######/.....##/##...##/#######/.#####.',
  '6': '.#####./#######/##...../######./#######/##...##/##...##/#######/.#####.',
  '7': '#######/#######/....##./...##../..##.../.##..../.##..../.##..../.##....',
  '8': '.#####./#######/##...##/.#####./.#####./##...##/##...##/#######/.#####.',
  '9': '.#####./#######/##...##/#######/.######/.....##/##...##/#######/.#####.',
  '-': '..../..../..../####/####/..../..../..../....',
  '.': '../../../../../../../##/##',
  "'": '##/##/##/../../../../../..',
};

const RAW_GLYPHS_1 = {
  A: '.###./#...#/#...#/#####/#...#/#...#/#...#',
  B: '####./#...#/#...#/####./#...#/#...#/####.',
  C: '.####/#..../#..../#..../#..../#..../.####',
  D: '####./#...#/#...#/#...#/#...#/#...#/####.',
  E: '#####/#..../#..../####./#..../#..../#####',
  F: '#####/#..../#..../####./#..../#..../#....',
  G: '.####/#..../#..../#..##/#...#/#...#/.####',
  H: '#...#/#...#/#...#/#####/#...#/#...#/#...#',
  I: '#/#/#/#/#/#/#',
  J: '....#/....#/....#/....#/#...#/#...#/.###.',
  K: '#...#/#..#./#.#../##.../#.#../#..#./#...#',
  L: '#..../#..../#..../#..../#..../#..../#####',
  M: '#...#/##.##/#.#.#/#...#/#...#/#...#/#...#',
  N: '#...#/##..#/#.#.#/#..##/#...#/#...#/#...#',
  O: '.###./#...#/#...#/#...#/#...#/#...#/.###.',
  P: '####./#...#/#...#/####./#..../#..../#....',
  Q: '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#',
  R: '####./#...#/#...#/####./#..#./#...#/#...#',
  S: '.####/#..../#..../.###./....#/....#/####.',
  T: '#####/..#../..#../..#../..#../..#../..#..',
  U: '#...#/#...#/#...#/#...#/#...#/#...#/.###.',
  V: '#...#/#...#/#...#/#...#/#...#/.#.#./..#..',
  W: '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#',
  X: '#...#/#...#/.#.#./..#../.#.#./#...#/#...#',
  Y: '#...#/#...#/.#.#./..#../..#../..#../..#..',
  Z: '#####/...#./..#../..#../.#.../#..../#####',
  '0': '.###./#...#/#..##/#.#.#/##..#/#...#/.###.',
  '1': '..#../.##../..#../..#../..#../..#../#####',
  '2': '.###./#...#/....#/..##./.#.../#..../#####',
  '3': '.###./#...#/....#/..##./....#/#...#/.###.',
  '4': '...#./..##./.#.#./#..#./#####/...#./...#.',
  '5': '#####/#..../####./....#/....#/#...#/.###.',
  '6': '.###./#..../####./#...#/#...#/#...#/.###.',
  '7': '#####/...#./..#../.#.../.#.../.#.../.#...',
  '8': '.###./#...#/#...#/.###./#...#/#...#/.###.',
  '9': '.###./#...#/#...#/.####/....#/#...#/.###.',
  '-': '.../.../.../###/.../.../...',
  '.': '...../#'.replace('.....', './././././.'),
  "'": '#/#/././././.',
};

const parseTable = (raw) => Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v.split('/')]));
const GLYPHS_2 = parseTable(RAW_GLYPHS_2);
const GLYPHS_1 = parseTable(RAW_GLYPHS_1);

// Repeatable stem-row indices per glyph (never repeat horizontal bars or punctuation marks).
const STEMS_2 = {
  K: [0, 8], M: [6, 7], N: [1, 6, 2, 5], Q: [2, 3], V: [1, 2], W: [1, 2],
  X: [0, 8], Y: [0, 6], '-': [0, 8], '.': [0, 1], "'": [7, 8],
};
const STEMS_1 = {
  K: [0, 6], M: [4, 5], N: [0, 5], Q: [1, 2], V: [1, 2], W: [1, 2],
  X: [0, 6], Y: [0, 5], '-': [0, 6], '.': [0, 1], "'": [5, 6],
};

const round1 = (n) => Math.round(n * 10) / 10;
const round3 = (n) => Math.round(n * 1000) / 1000;
const fmt = (n) => String(round1(n));
const pct = (sec) => (sec / DURATION) * 100;
const isHex = (c) => /^#[0-9a-f]{6}$/i.test(String(c || ''));
const safeMix = (a, b, amount) => (isHex(a) && isHex(b) ? mixColor(a, b, amount) : a);

function sanitizeForBitmap(raw) {
  const ascii = String(raw || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  let out = '';
  for (const ch of ascii) out += (ch === ' ' || Object.hasOwn(GLYPHS_2, ch)) ? ch : ' ';
  return out.replace(/\s+/g, ' ').trim();
}

/** Formats the name into 1 or 2 lines sized so every glyph reads cleanly. */
function bitmapLines(facts) {
  const clean = sanitizeForBitmap(facts.name) || sanitizeForBitmap(facts.login) || 'DEV';
  if (clean.length <= 13) return [clean];

  const words = clean.split(' ').filter(Boolean);
  const maxLine = 11;
  let line1 = '';
  let idx = 0;
  while (idx < words.length) {
    const next = line1 ? `${line1} ${words[idx]}` : words[idx];
    if (next.length <= maxLine) {
      line1 = next;
      idx++;
    } else break;
  }
  const rest = line1 ? words.slice(idx).join(' ') : clean.slice(maxLine).trim();
  if (!line1) line1 = clean.slice(0, maxLine);
  if (!rest) return [line1];
  return [line1, rest.length <= maxLine ? rest : `${rest.slice(0, maxLine - 3).trimEnd()}...`];
}

function expandGlyph(rows, targetH, cycle) {
  const extra = targetH - rows.length;
  if (extra <= 0) return rows;
  const counts = new Array(rows.length).fill(1);
  for (let i = 0; i < extra; i++) counts[cycle[i % cycle.length]]++;
  const out = [];
  rows.forEach((row, r) => {
    for (let k = 0; k < counts[r]; k++) out.push(row);
  });
  return out;
}

function buildDotGrid(lines, mode, targetH) {
  const { glyphs, stems, defaultStems, letterGap, wordGap, lineGap } = mode;
  const measureLine = (line) => {
    let cols = 0;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === ' ') {
        cols += wordGap;
      } else {
        cols += glyphs[ch][0].length;
        if (i + 1 < line.length && line[i + 1] !== ' ') cols += letterGap;
      }
    }
    return cols;
  };

  const widths = lines.map(measureLine);
  const gridW = Math.max(1, ...widths);
  const gridH = lines.length * targetH + (lines.length - 1) * lineGap;
  const cells = [];

  lines.forEach((line, li) => {
    const rowOff = li * (targetH + lineGap);
    let colOff = Math.floor((gridW - widths[li]) / 2);
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === ' ') {
        colOff += wordGap;
        continue;
      }
      const rows = expandGlyph(glyphs[ch], targetH, stems[ch] || defaultStems);
      for (let r = 0; r < rows.length; r++) {
        for (let c = 0; c < rows[r].length; c++) {
          if (rows[r][c] === '#') cells.push({ col: colOff + c, row: rowOff + r });
        }
      }
      colOff += rows[0].length + (i + 1 < line.length && line[i + 1] !== ' ' ? letterGap : 0);
    }
  });

  return { cells, gridW, gridH };
}

/**
 * Scene 1: Strict square dot grid where every vertical stem is 2 dots wide and every horizontal
 * bar is 2 dots tall (falling back uniformly to 1-dot stems if a long name needs fewer dots).
 * Repeats stem rows to use as many days as possible; leftover days form one neat underline row.
 */
function layoutNamePositions(facts) {
  const days = facts.days;
  const count = days.length;
  if (count <= 0) return { points: [], nameScale: 0.72, step: 18, stemWidth: 2, letterGap: 2, wordGap: 6 };

  const lines = bitmapLines(facts);
  const mode2 = { stemWidth: 2, glyphs: GLYPHS_2, stems: STEMS_2, defaultStems: [2, 6], minH: 9, maxH: 15, letterGap: 2, wordGap: 6, lineGap: 3 };
  const mode1 = { stemWidth: 1, glyphs: GLYPHS_1, stems: STEMS_1, defaultStems: [1, 5], minH: 7, maxH: 13, letterGap: 1, wordGap: 3, lineGap: 2 };

  let mode = mode2;
  let chosenGrid = buildDotGrid(lines, mode2, mode2.minH);
  if (chosenGrid.cells.length > count) {
    mode = mode1;
    chosenGrid = buildDotGrid(lines, mode1, mode1.minH);
  }
  if (chosenGrid.cells.length <= count) {
    for (let h = mode.minH + 1; h <= mode.maxH; h++) {
      const next = buildDotGrid(lines, mode, h);
      if (next.cells.length <= count) chosenGrid = next;
      else break;
    }
  } else {
    chosenGrid = { ...chosenGrid, cells: chosenGrid.cells.slice(0, count) };
  }

  const { cells, gridW, gridH } = chosenGrid;
  const leftover = count - cells.length;
  const underRows = leftover > 0 ? 2.1 : 0;

  // Strict square pitch so vertical stems and horizontal bars have identical visual weight.
  const step = Math.min((STAGE_W - 14) / Math.max(1, gridW), (STAGE_H - 18) / (gridH + underRows), 26);
  const nameScale = round3(Math.min(0.92, (step * 0.415) / BASE_R));
  const underScale = round3(nameScale * 0.62);

  const totalW = (gridW - 1) * step;
  const totalH = (gridH - 1 + underRows) * step;
  const ox = STAGE_CX - totalW / 2;
  const oy = STAGE_CY - totalH / 2;

  const letterPts = cells
    .map(({ col, row }) => ({ x: round1(ox + col * step), y: round1(oy + row * step), scale: nameScale, underline: false }))
    .sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));

  const underPts = [];
  if (leftover > 0) {
    const uy = round1(oy + (gridH - 1 + 1.85) * step);
    const maxSpan = Math.min(STAGE_W - 40, Math.max(totalW, step * 8));
    const uStep = leftover > 1 ? Math.min(step * 1.15, maxSpan / (leftover - 1)) : 0;
    const ux0 = STAGE_CX - ((leftover - 1) * uStep) / 2;
    for (let i = 0; i < leftover; i++) {
      underPts.push({ x: round1(ux0 + i * uStep), y: uy, scale: underScale, underline: true });
    }
  }

  // Assign quietest days to the underline row and remaining days chronologically across the letters.
  const quietOrder = [...days].sort((a, b) => (a.count !== b.count ? a.count - b.count : a.index - b.index));
  const underSet = new Set(quietOrder.slice(0, leftover).map((d) => d.index));
  const points = new Array(count);
  let li = 0;
  let ui = 0;
  for (const day of days) {
    points[day.index] = underSet.has(day.index) ? underPts[ui++] : letterPts[li++];
  }

  return {
    points,
    nameScale,
    underScale,
    step: round1(step),
    stemWidth: mode.stemWidth,
    letterGap: mode.letterGap,
    wordGap: mode.wordGap,
  };
}

/** Scene 2: 53 x 7 calendar grid with month labels above each month's first week. */
function layoutCalendar(facts) {
  const days = facts.days;
  const weekCount = Math.max(1, facts.weeks.length);
  const gridLeft = STAGE_X0 + 36;
  const gridRight = STAGE_X1 - 8;
  const dx = weekCount > 1 ? (gridRight - gridLeft) / (weekCount - 1) : 0;
  const dy = 36;
  const gridTop = STAGE_CY - 3 * dy + 16;

  const points = days.map((day) => {
    const x = weekCount > 1 ? gridLeft + day.week * dx : STAGE_CX;
    const y = gridTop + Math.min(6, Math.max(0, day.weekday)) * dy;
    const ratio = Math.sqrt(day.count / facts.maxCount);
    let scale = 0.27;
    if (day.count > 0) {
      scale = 0.39 + ratio * 0.55;
      if (facts.peak && day.index === facts.peak.index) scale = 1.08;
    }
    return { x: round1(x), y: round1(y), scale: round3(scale) };
  });

  const monthLabels = [];
  let lastKey = '';
  let lastX = -999;
  facts.weeks.forEach((week, w) => {
    const firstDay = week.days[0];
    const key = firstDay?.date?.slice(0, 7) || '';
    if (!key || key === lastKey) return;
    lastKey = key;
    const month = facts.months.find((m) => m.key === key);
    if (!month || !month.label) return;
    const x = round1(weekCount > 1 ? gridLeft + w * dx : STAGE_CX);
    if (x - lastX < 52) return;
    lastX = x;
    monthLabels.push({ x, y: round1(gridTop - 32), label: month.label });
  });

  const weekdayTicks = [
    { label: 'M', y: round1(gridTop + 1 * dy + 5) },
    { label: 'W', y: round1(gridTop + 3 * dy + 5) },
    { label: 'F', y: round1(gridTop + 5 * dy + 5) },
  ];

  return { points, monthLabels, weekdayTicks };
}

/**
 * First-fit decreasing shelf pack: biggest beads sit at the bottom, smaller beads tuck into
 * leftover width on lower shelves with strict `gap` clearance between all bead edges.
 */
function shelfPack(activeDesc, k, colW, gap) {
  const shelves = [];
  for (const day of activeDesc) {
    const d = k * Math.sqrt(day.count);
    let placed = false;
    for (const shelf of shelves) {
      const nextW = shelf.width + gap + d;
      if (nextW <= colW + 1e-6) {
        shelf.items.push({ day, d });
        shelf.width = nextW;
        placed = true;
        break;
      }
    }
    if (!placed) {
      shelves.push({ items: [{ day, d }], width: d, height: d });
    }
  }
  let totalHeight = 0;
  shelves.forEach((shelf, i) => {
    totalHeight += shelf.height + (i > 0 ? gap : 0);
  });
  return { shelves, totalHeight };
}

/**
 * Scene 3: Area-proportional beads (diameter = k * sqrt(count)) shelf-packed into ~64px columns,
 * biggest at the bottom, with inactive days along a thin floor line.
 */
function layoutMonths(facts) {
  const days = facts.days;
  const months = facts.months;
  const points = new Array(days.length);
  const floorY = 368;
  const barBottom = 352;
  const barTop = 66;
  const barMaxH = barBottom - barTop;

  const left = STAGE_X0 + 14;
  const right = STAGE_X1 - 14;
  const span = right - left;
  const mCount = Math.max(1, months.length);
  const slotW = span / mCount;
  const colW = Math.min(64, Math.max(24, slotW - 14));
  const gap = 2.4;

  const inactive = [];
  const prepared = months.map((month, mi) => {
    const active = month.days.filter((d) => d.count > 0).sort((a, b) => b.count - a.count);
    month.days.forEach((d) => {
      if (d.count <= 0) inactive.push(d);
    });
    return {
      key: month.key,
      label: month.label,
      total: month.total,
      cx: round1(left + (mi + 0.5) * slotW),
      active,
    };
  });

  // Choose the largest k such that every bead fits inside colW and the tallest column fits barMaxH.
  const kMax = (colW - 0.6) / Math.sqrt(facts.maxCount);
  let lo = 0.2;
  let hi = kMax;
  for (let iter = 0; iter < 28; iter++) {
    const mid = (lo + hi) / 2;
    let tallest = 0;
    for (const m of prepared) {
      const h = shelfPack(m.active, mid, colW, gap).totalHeight;
      if (h > tallest) tallest = h;
    }
    if (tallest <= barMaxH) lo = mid;
    else hi = mid;
  }
  const k = lo;

  const monthMeta = prepared.map((m) => {
    const packed = shelfPack(m.active, k, colW, gap);
    let yCursor = barBottom;
    for (const shelf of packed.shelves) {
      const cy = yCursor - shelf.height / 2;
      let xCursor = m.cx - shelf.width / 2;
      for (const { day, d } of shelf.items) {
        const r = d / 2;
        points[day.index] = { x: round1(xCursor + r), y: round1(cy), scale: round3(r / BASE_R) };
        xCursor += d + gap;
      }
      yCursor -= shelf.height + gap;
    }
    return { key: m.key, label: m.label, total: m.total, cx: m.cx, height: round1(packed.totalHeight), isLoudest: false };
  });

  days.forEach((day) => { if (!points[day.index] && !inactive.includes(day)) inactive.push(day); });
  inactive.forEach((day, i) => {
    const t = inactive.length > 1 ? i / (inactive.length - 1) : 0.5;
    points[day.index] = { x: round1(left + t * span), y: floorY, scale: 0.24 };
  });

  const loudest = monthMeta.reduce((best, m) => (m.total > (best?.total || 0) ? m : best), null);
  if (loudest) loudest.isLoudest = true;
  return { points, monthMeta, loudest, floorY, left: round1(left), right: round1(right) };
}

/**
 * Scene 4: The peak day's own bead travels to centre and swells into a ~230px accent disc,
 * while every other day orbits around it in a golden-angle annular halo.
 */
function layoutPeak(facts) {
  const days = facts.days;
  const points = new Array(days.length);
  const cx = STAGE_CX;
  const cy = STAGE_CY;
  const rInner = PEAK_DISC_R + 16;
  const rOuter = 175;

  const orbiters = days
    .filter((d) => !(facts.peak && d.index === facts.peak.index))
    .sort((a, b) => b.count - a.count);

  if (facts.peak) {
    points[facts.peak.index] = { x: round1(cx), y: round1(cy), scale: round3(PEAK_DISC_R / BASE_R) };
  }
  const n = orbiters.length;
  orbiters.forEach((day, i) => {
    const t = n > 1 ? i / (n - 1) : 0;
    const r = Math.sqrt(rInner * rInner + t * (rOuter * rOuter - rInner * rInner));
    const angle = -Math.PI / 2 + i * GOLDEN_ANGLE;
    const scale = day.count > 0 ? 0.34 + Math.sqrt(day.count / facts.maxCount) * 0.38 : 0.25;
    points[day.index] = { x: round1(cx + Math.cos(angle) * r), y: round1(cy + Math.sin(angle) * r), scale: round3(scale) };
  });
  return { points, cx, cy };
}

/** Pure geometry builder for all four scenes. Exported for verification in tests. */
export function buildSwarmLayout(facts) {
  const nameMeta = layoutNamePositions(facts);
  const calendar = layoutCalendar(facts);
  const months = layoutMonths(facts);
  const peak = layoutPeak(facts);
  return {
    name: nameMeta.points, nameScale: nameMeta.nameScale, nameMeta,
    calendar: calendar.points, calendarMeta: calendar,
    months: months.points, monthsMeta: months, peak: peak.points, peakMeta: peak,
  };
}

function colorTier(day, facts) {
  if (day.count <= 0) return 0;
  if (facts.peak && day.index === facts.peak.index) return 5;
  const ratio = Math.sqrt(day.count / facts.maxCount);
  if (ratio > 0.78) return 5;
  if (ratio > 0.56) return 4;
  if (ratio > 0.36) return 3;
  if (ratio > 0.18) return 2;
  return 1;
}

function buildWaveKeyframes() {
  const spring = 'cubic-bezier(.34,1.22,.64,1)';
  const smooth = 'cubic-bezier(.45,0,.55,1)';
  const rules = [];

  for (let k = 0; k < WAVE_BUCKETS; k++) {
    const u = WAVE_BUCKETS > 1 ? k / (WAVE_BUCKETS - 1) : 0;
    const rippleStart = 0.02 + u * 1.55;
    const ripplePeak = rippleStart + 0.36;
    const rippleEnd = rippleStart + 0.88;

    const t12a = 3.3 + u * 0.55;
    const t12b = t12a + 0.95;
    const t23a = 8.1 + u * 0.55;
    const t23b = t23a + 0.95;
    const t34a = 12.9 + u * 0.55;
    const t34b = t34a + 0.95;
    const t41a = 17.65 + u * 0.55;
    const t41b = t41a + 0.95;

    const kf = keyframes(`swarm-w${k}`, [
      [0, 'transform:translate(var(--a)) scale(var(--sa))'],
      [pct(rippleStart), `transform:translate(var(--a)) scale(var(--sa));animation-timing-function:${smooth}`],
      [pct(ripplePeak), `transform:translate(var(--a)) translateY(-10px) scale(calc(var(--sa) * 1.18));animation-timing-function:${smooth}`],
      [pct(rippleEnd), 'transform:translate(var(--a)) scale(var(--sa))'],
      [pct(t12a), `transform:translate(var(--a)) scale(var(--sa));animation-timing-function:${spring}`],
      [pct(t12b), 'transform:translate(var(--b)) scale(var(--sb))'],
      [pct(t23a), `transform:translate(var(--b)) scale(var(--sb));animation-timing-function:${spring}`],
      [pct(t23b), 'transform:translate(var(--c)) scale(var(--sc))'],
      [pct(t34a), `transform:translate(var(--c)) scale(var(--sc));animation-timing-function:${spring}`],
      [pct(t34b), 'transform:translate(var(--d)) scale(var(--sd))'],
      [pct(t41a), `transform:translate(var(--d)) scale(var(--sd));animation-timing-function:${spring}`],
      [pct(t41b), 'transform:translate(var(--a)) scale(var(--sa))'],
      [100, 'transform:translate(var(--a)) scale(var(--sa))'],
    ]);
    rules.push(`.swarm-w${k}{animation:swarm-w${k} ${DURATION}s linear infinite;}${kf}`);
  }

  return rules.join('\n');
}

function sceneOpacityKeyframes() {
  return [
    keyframes('swarm-s1', [[0, 'opacity:1'], [17.2, 'opacity:1'], [20.2, 'opacity:0'], [96.6, 'opacity:0'], [99.6, 'opacity:1'], [100, 'opacity:1']]),
    keyframes('swarm-s2', [[0, 'opacity:0'], [22.4, 'opacity:0'], [25.2, 'opacity:1'], [42.2, 'opacity:1'], [45.0, 'opacity:0'], [100, 'opacity:0']]),
    keyframes('swarm-s3', [[0, 'opacity:0'], [47.4, 'opacity:0'], [50.2, 'opacity:1'], [67.2, 'opacity:1'], [70.0, 'opacity:0'], [100, 'opacity:0']]),
    keyframes('swarm-s4', [[0, 'opacity:0'], [72.6, 'opacity:0'], [75.4, 'opacity:1'], [91.4, 'opacity:1'], [94.2, 'opacity:0'], [100, 'opacity:0']]),
    keyframes('swarm-s4-pop', [
      [0, 'opacity:0;transform:scale(.9)'], [73.2, 'opacity:0;transform:scale(.9)'],
      [76.0, 'opacity:1;transform:scale(1)'], [91.2, 'opacity:1;transform:scale(1)'],
      [93.6, 'opacity:0;transform:scale(.94)'], [100, 'opacity:0;transform:scale(.9)'],
    ]),
    keyframes('swarm-orbit', [
      [0, 'transform:rotate(0deg)'],
      [72.5, 'transform:rotate(0deg);animation-timing-function:linear'],
      [91.9, 'transform:rotate(42deg);animation-timing-function:cubic-bezier(.4,0,.2,1)'],
      [96.7, 'transform:rotate(0deg)'],
      [100, 'transform:rotate(0deg)'],
    ]),
  ].join('\n');
}

function sceneCaptions(facts, loudest) {
  const dayCount = facts.days.length;
  const activePct = dayCount > 0 ? Math.round((facts.activeDays / dayCount) * 100) : 0;
  const firstMonth = facts.months[0];
  const lastMonth = facts.months[facts.months.length - 1];
  const rangeText = firstMonth && lastMonth
    ? (firstMonth.key === lastMonth.key
      ? `${firstMonth.label} ${firstMonth.year}`
      : `${firstMonth.label} ${firstMonth.year} TO ${lastMonth.label} ${lastMonth.year}`)
    : 'NO CALENDAR DATA';

  const loudestFull = loudest ? (FULL_MONTHS[loudest.label] || loudest.label) : '';

  return {
    s1Left: dayCount > 0 ? `${dayCount.toLocaleString('en-US')} DAYS` : '0 DAYS RECORDED',
    s1Right: rangeText,
    s2Left: facts.activeDays > 0
      ? `${facts.activeDays.toLocaleString('en-US')} OF THEM SPENT CODING`
      : '0 ACTIVE DAYS IN THE YEAR',
    s2Right: `${facts.weeks.length} WEEKS · ${activePct}% ACTIVE`,
    s3Left: loudest ? `${loudestFull} GOT LOUD` : 'QUIET ACROSS EVERY MONTH',
    s3Right: loudest ? `${loudest.total.toLocaleString('en-US')} IN ${loudest.label}` : '0 CONTRIBUTIONS',
    s4Left: facts.peak
      ? `${facts.peak.count.toLocaleString('en-US')} IN ONE DAY`
      : 'NO PEAK DAY RECORDED',
    s4Right: facts.peak ? `PEAK · ${facts.peak.label}` : 'QUIET ARCHIVE',
  };
}

function renderMetricsRow(facts) {
  const metrics = [
    { value: facts.total.toLocaleString('en-US'), label: 'contributions', cls: 'ink' },
    { value: facts.commits.toLocaleString('en-US'), label: 'commits', cls: 'ink' },
    { value: facts.activeDays.toLocaleString('en-US'), label: 'active days', cls: 'ink' },
    { value: String(facts.maxStreak), label: 'day best streak', cls: facts.maxStreak > 0 ? 'hot' : 'ink' },
    { value: facts.pullRequests.toLocaleString('en-US'), label: 'pull requests', cls: 'ink' },
  ];
  const colW = INNER / metrics.length;
  const maxValW = colW - 28;

  return metrics.map((m, i) => {
    const x = Math.round(PAD + i * colW);
    const natural = displayWidth(m.value, 44);
    const size = natural > maxValW ? Math.max(24, Math.floor((44 * maxValW) / natural)) : 44;
    const shown = fitDisplay(m.value, size, maxValW);
    return plateMetric({ x, y: 562, value: shown, label: m.label, size, labelSize: 15, valueCls: m.cls });
  }).join('');
}

function renderEmptyStage(facts, theme) {
  const displayName = facts.name || 'DEVELOPER';
  const natural = (INNER / Math.max(1, displayWidth(displayName, 100))) * 100;
  const size = Math.max(64, Math.min(220, natural));
  const shown = fitDisplay(displayName, size, INNER);
  const capH = size * DISPLAY_CAP;
  const baseline = round1(STAGE_CY + capH * 0.38);
  return `
    ${plateText(STAGE_CX, baseline, shown, 'd ink', `font-size="${fmt(size)}" text-anchor="middle"`)}
    ${plateText(STAGE_CX, round1(baseline + 42), 'NO CONTRIBUTION DAYS IN THIS RANGE', 'm mut', 'font-size="16" text-anchor="middle"')}
    <line x1="${PAD}" y1="506" x2="${WIDTH - PAD}" y2="506" stroke="${theme.subtleBorder}" stroke-width="1"/>
  `;
}

export function renderSwarm(facts, theme) {
  const inactiveFill = safeMix(theme.subtleBorder, theme.secondaryText, 0.24);
  const dividerStroke = safeMix(theme.subtleBorder, theme.secondaryText, 0.35);

  const header = `
    ${plateText(PAD, 40, fitMonoText(facts.role, 15, INNER * 0.62), 'm ink', 'font-size="15"')}
    ${plateText(WIDTH - PAD, 40, facts.login ? fitMonoText(`@${facts.login}`, 15, INNER * 0.34) : '', 'm mut', 'font-size="15" text-anchor="end"')}
  `;

  if (facts.days.length === 0) {
    return plate({
      height: HEIGHT,
      title: facts.title,
      theme,
      body: `
        ${header}
        ${renderEmptyStage(facts, theme)}
        ${plateText(PAD, 486, '0 DAYS RECORDED', 'd ink', 'font-size="40"')}
        ${plateText(WIDTH - PAD, 482, 'NO CALENDAR DATA', 'm mut', 'font-size="15" text-anchor="end"')}
        ${renderMetricsRow(facts)}
      `,
    });
  }

  const layout = buildSwarmLayout(facts);
  const { name, nameScale, calendar, calendarMeta, months, monthsMeta, peak, peakMeta } = layout;

  const minX = Math.min(...name.map((p) => p.x));
  const maxX = Math.max(...name.map((p) => p.x));
  const minY = Math.min(...name.map((p) => p.y));
  const maxY = Math.max(...name.map((p) => p.y));
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;

  // Group circles by color tier; push the peak day last so it paints above other dots in flight.
  const groups = [[], [], [], [], [], []];
  let peakCircle = '';
  facts.days.forEach((day, i) => {
    const [p1, p2, p3, p4] = [name[i], calendar[i], months[i], peak[i]];
    const waveNorm = Math.min(1, Math.max(0, ((p1.x - minX) / spanX) * 0.88 + ((p1.y - minY) / spanY) * 0.12));
    const bucket = Math.min(WAVE_BUCKETS - 1, Math.floor(waveNorm * WAVE_BUCKETS));
    const saAttr = p1.scale !== nameScale ? `--sa:${p1.scale};` : '';
    const style = `${saAttr}--a:${fmt(p1.x)}px,${fmt(p1.y)}px;--b:${fmt(p2.x)}px,${fmt(p2.y)}px;--c:${fmt(p3.x)}px,${fmt(p3.y)}px;--d:${fmt(p4.x)}px,${fmt(p4.y)}px;--sb:${p2.scale};--sc:${p3.scale};--sd:${p4.scale}`;
    const circle = `<circle class="swarm-d swarm-w${bucket}" r="${BASE_R}" style="${style}"/>`;
    if (facts.peak && day.index === facts.peak.index) peakCircle = circle;
    else groups[colorTier(day, facts)].push(circle);
  });
  if (peakCircle) groups[5].push(peakCircle);

  const ramp = [theme.text, safeMix(theme.text, theme.accent, 0.28), safeMix(theme.text, theme.accent, 0.56), safeMix(theme.text, theme.accent, 0.82), theme.accent];
  const fill0Keyframes = keyframes('swarm-fill0', [
    [0, `fill:${theme.text}`], [17.5, `fill:${theme.text}`], [23.5, `fill:${inactiveFill}`],
    [92.5, `fill:${inactiveFill}`], [98.5, `fill:${theme.text}`], [100, `fill:${theme.text}`],
  ]);

  const css = [
    `.swarm-d{--sa:${nameScale};transform:translate(var(--a)) scale(var(--sa));}`,
    `.swarm-g0{fill:${theme.text};animation:swarm-fill0 ${DURATION}s linear infinite;}`,
    ...ramp.map((c, idx) => `.swarm-g${idx + 1}{fill:${c};}`),
    `.swarm-orbit{transform-origin:${STAGE_CX}px ${STAGE_CY}px;animation:swarm-orbit ${DURATION}s linear infinite;}`,
    `.swarm-s1{opacity:1;animation:swarm-s1 ${DURATION}s linear infinite;}`,
    `.swarm-s2{opacity:0;animation:swarm-s2 ${DURATION}s linear infinite;}`,
    `.swarm-s3{opacity:0;animation:swarm-s3 ${DURATION}s linear infinite;}`,
    `.swarm-s4{opacity:0;animation:swarm-s4 ${DURATION}s linear infinite;}`,
    `.swarm-s4-pop{opacity:0;transform-origin:${STAGE_CX}px ${STAGE_CY}px;animation:swarm-s4-pop ${DURATION}s linear infinite;}`,
    fill0Keyframes, sceneOpacityKeyframes(), buildWaveKeyframes(),
  ].join('\n');

  const caps = sceneCaptions(facts, monthsMeta.loudest);

  const scene2Chrome = `
    ${calendarMeta.monthLabels.map((m) => plateText(m.x, m.y, m.label, 'm mut', 'font-size="15"')).join('')}
    ${calendarMeta.weekdayTicks.map((t) => plateText(PAD, t.y, t.label, 'm mut', 'font-size="15"')).join('')}
  `;

  const scene3Chrome = `
    <line x1="${monthsMeta.left}" y1="${monthsMeta.floorY}" x2="${monthsMeta.right}" y2="${monthsMeta.floorY}" stroke="${dividerStroke}" stroke-width="1" opacity="0.45"/>
    ${monthsMeta.monthMeta.map((m) => {
      const cls = m.isLoudest ? 'm hot' : 'm mut';
      const valCls = m.isLoudest ? 'm hot' : 'm ink';
      return `${plateText(m.cx, 396, m.label, cls, 'font-size="15" text-anchor="middle"')}${plateText(m.cx, 417, m.total.toLocaleString('en-US'), valCls, 'font-size="15" text-anchor="middle"')}`;
    }).join('')}
  `;

  const peakValue = facts.peak ? facts.peak.count.toLocaleString('en-US') : '0';
  const peakNatural = displayWidth(peakValue, 118);
  const peakSize = peakNatural > 184 ? Math.max(52, Math.floor((118 * 184) / peakNatural)) : 118;
  const peakCap = peakSize * DISPLAY_CAP;
  const peakBaseline = round1(peakMeta.cy + peakCap * 0.22);
  const peakSub = facts.peak ? `ON ${facts.peak.label}` : 'NO ACTIVE DAYS';
  const peakInk = facts.peak ? (isHex(theme.accent) ? inkOn(theme.accent) : '#1A0D05') : theme.text;

  const scene4Chrome = `
    ${plateText(peakMeta.cx, peakBaseline, peakValue, 'd', `font-size="${peakSize}" text-anchor="middle" fill="${peakInk}"`)}
    ${plateText(peakMeta.cx, round1(peakBaseline + 34), peakSub, 'm', `font-size="18" text-anchor="middle" fill="${peakInk}"`)}
  `;

  const captionRow = (cls, leftText, rightText, step) => {
    const pips = [1, 2, 3, 4].map((n) => {
      const px = WIDTH - PAD - (4 - n) * 14 - 4;
      const fill = n === step ? theme.accent : dividerStroke;
      return `<circle cx="${px}" cy="476" r="${n === step ? 4.2 : 3}" fill="${fill}"/>`;
    }).join('');
    return `<g class="${cls}">
      ${plateText(PAD, 488, fitDisplay(leftText, 40, INNER * 0.64), 'd ink', 'font-size="40"')}
      ${plateText(WIDTH - PAD - 66, 482, fitMonoText(rightText, 15, INNER * 0.3), 'm mut', 'font-size="15" text-anchor="end"')}
      ${pips}
    </g>`;
  };

  return plate({
    height: HEIGHT,
    title: facts.title,
    theme,
    css,
    body: `
      ${header}
      <g class="swarm-s2">${scene2Chrome}</g>
      <g class="swarm-s3">${scene3Chrome}</g>
      <g class="swarm-orbit">${groups.map((g, idx) => `<g class="swarm-g${idx}">${g.join('')}</g>`).join('')}</g>
      <g class="swarm-s4-pop">${scene4Chrome}</g>
      ${captionRow('swarm-s1', caps.s1Left, caps.s1Right, 1)}
      ${captionRow('swarm-s2', caps.s2Left, caps.s2Right, 2)}
      ${captionRow('swarm-s3', caps.s3Left, caps.s3Right, 3)}
      ${captionRow('swarm-s4', caps.s4Left, caps.s4Right, 4)}
      <line x1="${PAD}" y1="506" x2="${WIDTH - PAD}" y2="506" stroke="${dividerStroke}" stroke-width="1" opacity="0.7"/>
      ${renderMetricsRow(facts)}
    `,
  });
}
