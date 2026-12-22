import { escapeXml } from '../../../svg/escape.js';
import {
  DISPLAY_CAP,
  PLATE_PAD,
  PLATE_WIDTH,
  displayWidth,
  fitMonoText,
  inkOn,
  mixColor,
  plate,
  plateText,
} from '../../../svg/plate.js';
import { shortDate } from './facts.js';
import { keyframes } from './motion.js';

const DURATION = 18;
const MAX_CELLS = 18;
const MIN_CELLS = 8;
const TABLE_SLOTS = 5;
const DRUM = 'ABCDEFGHIJKLNOPQRSTUVXYZ0123456789';

const r1 = (n) => Math.round(n * 10) / 10;
const isHex = (c) => /^#[0-9a-f]{6}$/i.test(String(c || ''));

function safeMix(a, b, amount, fallback) {
  return isHex(a) && isHex(b) ? mixColor(a, b, amount) : fallback;
}

function isLightHex(hex) {
  if (!isHex(hex)) return false;
  const v = hex.slice(1);
  const r = parseInt(v.slice(0, 2), 16);
  const g = parseInt(v.slice(2, 4), 16);
  const b = parseInt(v.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 140;
}

function makeRng(seedStr) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let s = (h >>> 0) || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function fitToCells(text, maxCells) {
  const clean = String(text || '').toUpperCase().replace(/\s+/g, ' ').trim();
  if (clean.length <= maxCells) return clean;
  return `${clean.slice(0, Math.max(1, maxCells - 3)).trimEnd()}...`;
}

function centerPad(text, cellCount) {
  const fitted = fitToCells(text, cellCount);
  const padTotal = Math.max(0, cellCount - fitted.length);
  const left = Math.floor(padTotal / 2);
  return ' '.repeat(left) + fitted + ' '.repeat(padTotal - left);
}

function initialsOf(fullName, login) {
  const raw = String(fullName || login || 'GH').toUpperCase();
  const words = raw.split(/[\s-]+/).map((w) => w.replace(/[^A-Z0-9]/g, '')).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[words.length - 1][0]}`;
  if (words.length === 1 && words[0].length >= 2) return words[0].slice(0, 2);
  if (words.length === 1) return `${words[0][0]}X`;
  return 'GH';
}

export function boardMessages(facts) {
  const rawName = String(facts.name || facts.login || 'DEVELOPER').toUpperCase().replace(/\s+/g, ' ').trim() || 'DEVELOPER';
  const cellCount = Math.max(MIN_CELLS, Math.min(MAX_CELLS, rawName.length));
  const totalNum = Number(facts.total || 0).toLocaleString('en-US');
  const totalText = cellCount >= 13 && `${totalNum} TOTAL`.length <= cellCount ? `${totalNum} TOTAL` : totalNum;
  const peakText = facts.peak
    ? (cellCount >= 11 && `${facts.peak.count}  ${facts.peak.label}`.length <= cellCount
      ? `${facts.peak.count}  ${facts.peak.label}`
      : String(facts.peak.count))
    : '--';
  const streakNum = `${Number(facts.maxStreak || 0)} DAYS`;
  const streakText = cellCount >= 14 && `${streakNum} STREAK`.length <= cellCount ? `${streakNum} STREAK` : streakNum;

  return {
    cellCount,
    messages: [
      {
        text: centerPad(rawName, cellCount),
        caption: 'GITHUB DEPARTURES',
        accent: false,
      },
      {
        text: centerPad(totalText, cellCount),
        caption: `CONTRIBUTIONS, ${Number(facts.commits || 0).toLocaleString('en-US')} COMMITS, ${Number(facts.pullRequests || 0).toLocaleString('en-US')} PRS`,
        accent: false,
      },
      {
        text: centerPad(peakText, cellCount),
        caption: facts.peak ? `BUSIEST DAY, ${facts.peak.label}` : 'BUSIEST DAY, NO RECORDED ACTIVITY',
        accent: Boolean(facts.peak),
      },
      {
        text: centerPad(streakText, cellCount),
        caption: `LONGEST STREAK, ${Number(facts.activeDays || 0)} ACTIVE DAYS`,
        accent: false,
      },
    ],
  };
}

export function buildDepartures(facts) {
  const months = Array.isArray(facts.months) ? facts.months : [];
  const carrier = initialsOf(facts.fullName, facts.login);
  if (months.length === 0) {
    return [{
      time: '---- ---',
      flight: `${carrier} 000`,
      destination: 'NO SCHEDULED FLIGHTS',
      activeDays: 0,
      contributions: 0,
      status: 'CANCELLED',
      isPeak: false,
    }];
  }

  let peakMonth = null;
  for (const m of months) {
    if (m.total > (peakMonth?.total || 0)) peakMonth = m;
  }
  const peakKey = peakMonth && peakMonth.total > 0 ? peakMonth.key : null;
  const currentKey = months[months.length - 1]?.key || null;
  const avg = months.reduce((acc, m) => acc + m.total, 0) / months.length;

  return months.slice(-TABLE_SLOTS).reverse().map((m) => {
    const monthNum = String(m.key || '').slice(5, 7).padStart(2, '0');
    const isPeak = Boolean(peakKey && m.key === peakKey);
    const isCurrent = Boolean(currentKey && m.key === currentKey);
    const totalDays = Array.isArray(m.days) ? m.days.length : 0;

    let status;
    if (isPeak) status = 'FULL FLIGHT';
    else if (m.total === 0) status = 'CANCELLED';
    else if (isCurrent) status = 'BOARDING';
    else if (m.total >= avg) status = 'ON TIME';
    else status = 'DELAYED';

    let destination;
    if (m.total === 0) {
      destination = 'NO ACTIVITY';
    } else if (isPeak && m.busiest) {
      destination = `PEAK ${m.busiest.count} ON ${shortDate(m.busiest.date)}`;
    } else if (m.busiest && m.busiest.count >= 50) {
      destination = `SPIKE ${m.busiest.count} ON ${shortDate(m.busiest.date)}`;
    } else if (m.activeDays >= 20 && totalDays > 0) {
      destination = `STEADY, ${m.activeDays} OF ${totalDays} DAYS`;
    } else if (m.total >= avg && m.busiest) {
      destination = `HIGH ${m.busiest.count} ON ${shortDate(m.busiest.date)}`;
    } else if (m.activeDays >= 10 && totalDays > 0) {
      destination = `${m.activeDays} OF ${totalDays} DAYS ACTIVE`;
    } else if (totalDays > 0) {
      destination = `QUIET, ${m.activeDays} OF ${totalDays} DAYS`;
    } else {
      destination = `${m.activeDays} ACTIVE DAYS`;
    }

    return {
      time: `${m.year} ${m.label}`.trim(),
      flight: `${carrier} 0${monthNum}`,
      destination,
      activeDays: m.activeDays,
      contributions: m.total,
      status,
      isPeak,
    };
  });
}

function buildPalette(theme) {
  const solid = theme.bg !== 'transparent' && isHex(theme.bg);
  const light = solid && isLightHex(theme.bg);

  if (!solid) {
    return {
      frameBg: '#061136',
      frameBorder: '#2747A6',
      cellTop: '#102158',
      cellBot: '#0A1742',
      flapTop: '#172E75',
      flapBot: '#0E1F57',
      cellBorder: '#2747A6',
      cellInk: '#F6F2E7',
      hinge: '#03081C',
      hingeShadow: '#060E2E',
      pin: '#5573C8',
      captionBg: '#08143B',
      captionInk: '#F6F2E7',
      captionMut: '#9EB3E6',
      rowBg: '#0C1B4A',
      rowAlt: '#09153D',
      rowEmpty: '#081336',
      rowHinge: '#050C26',
      rowBorder: '#2747A6',
      accentInk: isHex(theme.accent) ? inkOn(theme.accent) : '#1A0D05',
      cancelledInk: '#7E95CC',
      boardingInk: '#FFB547',
    };
  }

  if (light) {
    const housing = safeMix(theme.text, '#000000', 0.15, '#1D1915');
    return {
      frameBg: safeMix(housing, '#000000', 0.35, '#12100E'),
      frameBorder: safeMix(housing, '#ffffff', 0.18, '#3D362F'),
      cellTop: safeMix(housing, '#ffffff', 0.1, '#2D2722'),
      cellBot: safeMix(housing, '#000000', 0.14, '#171411'),
      flapTop: safeMix(housing, '#ffffff', 0.16, '#38312B'),
      flapBot: safeMix(housing, '#000000', 0.05, '#211C17'),
      cellBorder: safeMix(housing, '#ffffff', 0.22, '#433B33'),
      cellInk: safeMix(theme.bg, '#ffffff', 0.35, '#FAF7F0'),
      hinge: '#080706',
      hingeShadow: '#110E0C',
      pin: '#8A8073',
      captionBg: housing,
      captionInk: safeMix(theme.bg, '#ffffff', 0.35, '#FAF7F0'),
      captionMut: safeMix(theme.bg, housing, 0.38, '#AEA69A'),
      rowBg: safeMix(theme.bg, theme.text, 0.055, theme.cardBg),
      rowAlt: safeMix(theme.bg, theme.text, 0.09, theme.barBg),
      rowEmpty: safeMix(theme.bg, theme.text, 0.03, theme.cardBg),
      rowHinge: safeMix(theme.bg, theme.text, 0.14, theme.border),
      rowBorder: theme.border,
      accentInk: isHex(theme.accent) ? inkOn(theme.accent) : '#FFF8EE',
      cancelledInk: theme.secondaryText,
      boardingInk: theme.positive || theme.accent,
    };
  }

  return {
    frameBg: safeMix(theme.bg, '#000000', 0.54, '#040F38'),
    frameBorder: safeMix(theme.bg, theme.text, 0.2, theme.subtleBorder),
    cellTop: safeMix(theme.bg, '#000000', 0.32, '#061C63'),
    cellBot: safeMix(theme.bg, '#000000', 0.48, '#041242'),
    flapTop: safeMix(theme.bg, '#000000', 0.2, '#0A257A'),
    flapBot: safeMix(theme.bg, '#000000', 0.38, '#051754'),
    cellBorder: safeMix(theme.bg, theme.text, 0.16, theme.subtleBorder),
    cellInk: theme.text,
    hinge: safeMix(theme.bg, '#000000', 0.82, '#02071A'),
    hingeShadow: safeMix(theme.bg, '#000000', 0.62, '#030C2E'),
    pin: safeMix(theme.bg, theme.text, 0.38, theme.secondaryText),
    captionBg: safeMix(theme.bg, '#000000', 0.44, theme.cardBg),
    captionInk: theme.text,
    captionMut: theme.secondaryText,
    rowBg: safeMix(theme.bg, '#000000', 0.22, theme.cardBg),
    rowAlt: safeMix(theme.bg, '#000000', 0.32, theme.cardBg),
    rowEmpty: safeMix(theme.bg, '#000000', 0.14, theme.cardBg),
    rowHinge: safeMix(theme.bg, '#000000', 0.56, theme.bg),
    rowBorder: theme.subtleBorder,
    accentInk: isHex(theme.accent) ? inkOn(theme.accent) : '#1A0D05',
    cancelledInk: theme.secondaryText,
    boardingInk: theme.positive || theme.title || theme.accent,
  };
}

/**
 * Picks 2 or 3 non-space cell indices of the name that do a quick early clatter (~0.4s)
 * landing back on the same letter so the name moves early while staying readable at 0.2s.
 */
function pickEarlySettleCells(nameText) {
  const nonSpace = [];
  for (let i = 0; i < nameText.length; i++) {
    if (nameText[i] !== ' ') nonSpace.push(i);
  }
  if (nonSpace.length <= 2) return new Set(nonSpace);
  const picks = new Set([
    nonSpace[0],
    nonSpace[Math.floor(nonSpace.length / 2)],
    nonSpace[nonSpace.length - 1],
  ]);
  return picks;
}

/**
 * Builds the 4-layer split-flap cell keyframes for a single column.
 * Index 0 of the character strip is always the resting name character.
 */
function buildCellAnimation({ index, cellCount, messages, rng, rowHeight, earlySettleRank }) {
  // Transitions across the 18s loop:
  // 0->1 at 2.5s, 1->2 at 6.3s, 2->3 at 10.3s, 3->0 at 13.7s
  const transitions = [
    { from: 0, to: 1, baseTime: 2.5 },
    { from: 1, to: 2, baseTime: 6.3 },
    { from: 2, to: 3, baseTime: 10.3 },
    { from: 3, to: 0, baseTime: 13.7 },
  ];

  const slots = [];
  const slotMap = new Map();
  const slotOf = (ch, accent) => {
    const key = `${ch}|${accent ? 1 : 0}`;
    if (!slotMap.has(key)) {
      slotMap.set(key, slots.length);
      slots.push({ ch, accent });
    }
    return slotMap.get(key);
  };

  const nameCh = messages[0].text[index];
  const nameSlot = slotOf(nameCh, messages[0].accent);
  const staggerStep = Math.min(0.085, 0.72 / Math.max(1, cellCount));
  const stepDur = 0.16;

  const stStops = [[0, 'transform:translateY(0)']];
  const sbStops = [[0, 'transform:translateY(0)']];
  const ftStops = [[0, 'opacity:0;transform:scaleY(1)']];
  const fbStops = [[0, 'opacity:0;transform:scaleY(0)']];

  const toPct = (t) => (t / DURATION) * 100;
  const maxWrong = cellCount > 12 ? 2 : 3;

  const emitFlipSeq = (seq, startTime, dur) => {
    for (let s = 0; s < seq.length - 1; s++) {
      const t0 = startTime + s * dur;
      const tMid = t0 + dur * 0.5;
      const tEnd = t0 + dur;
      const nextSlot = slotOf(seq[s + 1].ch, seq[s + 1].accent);
      const yDecl = nextSlot === 0 ? 'transform:translateY(0)' : `transform:translateY(${-nextSlot * rowHeight}px)`;

      // Static top reveals next char immediately; static bottom updates when bottom flap lands.
      stStops.push([toPct(t0), yDecl]);
      sbStops.push([toPct(tEnd), yDecl]);

      // Top flap folds down from scaleY(1) to scaleY(0) over [t0, tMid].
      ftStops.push([toPct(t0 - 0.004), 'opacity:0;transform:scaleY(1)']);
      ftStops.push([toPct(t0), 'opacity:1;transform:scaleY(1)']);
      ftStops.push([toPct(tMid), 'opacity:1;transform:scaleY(0)']);
      ftStops.push([toPct(tMid + 0.004), 'opacity:0']);

      // Bottom flap unfolds down from scaleY(0) to scaleY(1) over [tMid, tEnd].
      fbStops.push([toPct(tMid - 0.004), 'opacity:0;transform:scaleY(0)']);
      fbStops.push([toPct(tMid), 'opacity:1;transform:scaleY(0)']);
      fbStops.push([toPct(tEnd), 'opacity:1;transform:scaleY(1)']);
      fbStops.push([toPct(tEnd + 0.004), 'opacity:0']);
    }
  };

  // Early settle clatter at ~0.38s on 2-3 name cells, landing back on the same letter by ~0.85s.
  if (earlySettleRank >= 0 && nameCh !== ' ') {
    let pick = DRUM[Math.floor(rng() * DRUM.length)];
    if (pick === nameCh) pick = DRUM[(DRUM.indexOf(pick) + 5) % DRUM.length];
    emitFlipSeq(
      [{ ch: nameCh, accent: false }, { ch: pick, accent: false }, { ch: nameCh, accent: false }],
      0.38 + earlySettleRank * 0.1,
      0.14,
    );
  }

  for (const tr of transitions) {
    const fromCh = messages[tr.from].text[index];
    const fromAcc = messages[tr.from].accent;
    const toCh = messages[tr.to].text[index];
    const toAcc = messages[tr.to].accent;

    // Cells that do not change stay still (spaces are identical regardless of accent).
    if (fromCh === toCh && (fromCh === ' ' || fromAcc === toAcc)) continue;

    // 2 to 3 wrong characters before landing on target.
    const wrongCount = 2 + Math.floor(rng() * (maxWrong - 1));
    const seq = [{ ch: fromCh, accent: fromAcc }];
    let prev = fromCh;
    for (let k = 0; k < wrongCount; k++) {
      let pick = DRUM[Math.floor(rng() * DRUM.length)];
      if (pick === prev || pick === toCh) {
        pick = DRUM[(DRUM.indexOf(pick) + 7) % DRUM.length];
      }
      seq.push({ ch: pick, accent: false });
      prev = pick;
    }
    seq.push({ ch: toCh, accent: toAcc });

    emitFlipSeq(seq, tr.baseTime + index * staggerStep, stepDur);
  }

  const restDecl = nameSlot === 0 ? 'transform:translateY(0)' : `transform:translateY(${-nameSlot * rowHeight}px)`;
  stStops.push([100, restDecl]);
  sbStops.push([100, restDecl]);
  ftStops.push([100, 'opacity:0;transform:scaleY(1)']);
  fbStops.push([100, 'opacity:0;transform:scaleY(0)']);

  return { slots, stStops, sbStops, ftStops, fbStops };
}

export function renderBoard(facts, theme) {
  const width = PLATE_WIDTH;
  const pad = PLATE_PAD;
  const inner = width - pad * 2;
  const pal = buildPalette(theme);

  const { cellCount, messages } = boardMessages(facts);
  const departures = buildDepartures(facts);
  const rng = makeRng(`${facts.name}|${facts.total}|${facts.maxStreak}`);
  const earlyCells = [...pickEarlySettleCells(messages[0].text)];

  // Poster-scale cells for short names (~200px tall, cap height ~75% of cell); compact for long names.
  const framePadX = 8;
  const framePadY = 8;
  const frameTop = 62;
  const cellsInnerW = inner - framePadX * 2;
  const gap = cellCount <= 10 ? 10 : cellCount <= 14 ? 8 : 6;
  const cellW = r1((cellsInnerW - gap * (cellCount - 1)) / cellCount);
  const cellH = cellCount <= 10 ? 200 : cellCount <= 14 ? 168 : 124;
  const halfH = r1(cellH / 2);
  const frameH = cellH + framePadY * 2;
  const boardTop = frameTop + framePadY;

  // Size display letters to ~75% of cell height while filling most of cell width without clipping.
  let maxAdvance = 0.5;
  for (const msg of messages) {
    for (const ch of msg.text) {
      const adv = displayWidth(ch, 1);
      if (adv > maxAdvance) maxAdvance = adv;
    }
  }
  const targetByCap = (cellH * 0.75) / DISPLAY_CAP;
  const maxByWidth = (cellW * 0.88) / Math.max(0.48, maxAdvance);
  const fontSize = r1(Math.min(targetByCap, maxByWidth));
  const capH = fontSize * DISPLAY_CAP;
  const glyphY = r1(halfH + capH / 2);
  const rowHeight = Math.ceil(cellH + 18);

  const captionY = frameTop + frameH + 12;
  const captionH = 44;
  const tableHeaderY = captionY + captionH + 18;
  const rowsTop = tableHeaderY + 30;
  const rowH = 44;
  const rowStride = 50;
  // Long names get shorter cells, and so a shorter plate, instead of a gap above the table.
  const height = rowsTop + TABLE_SLOTS * rowStride + 44;

  // CSS rules & keyframes
  const cssParts = [
    `.board-ft,.board-fb{opacity:0;transform-origin:0 ${halfH}px;}`,
    `.board-row{transform-origin:0 ${r1(rowH / 2)}px;}`,
    `.board-lamp{animation:board-blink 1.2s ease-in-out infinite;}`,
    keyframes('board-blink', [
      [0, 'opacity:1'],
      [42, 'opacity:1'],
      [50, 'opacity:.28'],
      [92, 'opacity:.28'],
      [100, 'opacity:1'],
    ]),
    keyframes('board-row-flip', [
      [0, 'transform:scaleY(1)'],
      [0.45, 'transform:scaleY(0.08)'],
      [1.0, 'transform:scaleY(1)'],
      [100, 'transform:scaleY(1)'],
    ]),
  ];

  const rangeText = fitMonoText(facts.range || 'ANNUAL LOG', 15, 290);
  const captionClipW = inner - 310;

  // Shared clipPaths and per-cell character strip symbols in <defs>.
  const defs = [
    `<clipPath id="board-top-clip"><rect x="0" y="0" width="${cellW}" height="${r1(halfH - 1)}" rx="5"/></clipPath>`,
    `<clipPath id="board-bot-clip"><rect x="0" y="${r1(halfH + 1)}" width="${cellW}" height="${r1(halfH - 1)}" rx="5"/></clipPath>`,
    `<clipPath id="board-cap-clip"><rect x="${pad}" y="${captionY}" width="${captionClipW}" height="${captionH}"/></clipPath>`,
  ];

  const cellsSvg = [];
  for (let i = 0; i < cellCount; i++) {
    const cx = r1(pad + framePadX + i * (cellW + gap));
    const earlySettleRank = earlyCells.indexOf(i);
    const anim = buildCellAnimation({ index: i, cellCount, messages, rng, rowHeight, earlySettleRank });
    const hasFlip = anim.ftStops.length > 2;

    if (hasFlip) {
      cssParts.push(
        `.board-st-${i}{animation:board-st-${i} ${DURATION}s step-end infinite;}`,
        `.board-sb-${i}{animation:board-sb-${i} ${DURATION}s step-end infinite;}`,
        `.board-ft-${i}{animation:board-ft-${i} ${DURATION}s linear infinite;}`,
        `.board-fb-${i}{animation:board-fb-${i} ${DURATION}s linear infinite;}`,
        keyframes(`board-st-${i}`, anim.stStops),
        keyframes(`board-sb-${i}`, anim.sbStops),
        keyframes(`board-ft-${i}`, anim.ftStops),
        keyframes(`board-fb-${i}`, anim.fbStops),
      );
    }

    const halfW = r1(cellW / 2);
    const stripTexts = anim.slots
      .map((slot, sIdx) => {
        const y = r1(glyphY + sIdx * rowHeight);
        const fillAttr = slot.accent ? ` fill="${theme.accent}"` : '';
        return `<text x="${halfW}" y="${y}"${fillAttr}>${escapeXml(slot.ch)}</text>`;
      })
      .join('');

    defs.push(`<g id="board-s-${i}" class="d" font-size="${fontSize}" text-anchor="middle" fill="${pal.cellInk}">${stripTexts}</g>`);

    const pinW = cellCount > 12 ? 2 : 3;
    const pinH = cellCount > 12 ? 8 : 10;
    const pinInset = cellCount > 12 ? 1 : 2;
    cellsSvg.push(`<g transform="translate(${cx},${boardTop})">
      <rect x="0" y="0" width="${cellW}" height="${cellH}" rx="6" fill="${pal.hinge}" stroke="${pal.cellBorder}" stroke-width="1"/>
      <g clip-path="url(#board-top-clip)">
        <rect x="0" y="0" width="${cellW}" height="${halfH}" fill="${pal.cellTop}"/>
        <line x1="2" y1="0.8" x2="${r1(cellW - 2)}" y2="0.8" stroke="${pal.cellBorder}" stroke-width="0.8" opacity="0.55"/>
        <g class="${hasFlip ? `board-st-${i}` : ''}"><use href="#board-s-${i}"/></g>
      </g>
      <g clip-path="url(#board-bot-clip)">
        <rect x="0" y="${halfH}" width="${cellW}" height="${halfH}" fill="${pal.cellBot}"/>
        <rect x="0" y="${r1(halfH + 1)}" width="${cellW}" height="2.5" fill="${pal.hingeShadow}"/>
        <g class="${hasFlip ? `board-sb-${i}` : ''}"><use href="#board-s-${i}"/></g>
      </g>
      ${hasFlip ? `<g class="board-ft board-ft-${i}"><g clip-path="url(#board-top-clip)"><rect x="0" y="0" width="${cellW}" height="${halfH}" fill="${pal.flapTop}"/><g class="board-sb-${i}"><use href="#board-s-${i}"/></g></g></g>` : ''}
      ${hasFlip ? `<g class="board-fb board-fb-${i}"><g clip-path="url(#board-bot-clip)"><rect x="0" y="${halfH}" width="${cellW}" height="${halfH}" fill="${pal.flapBot}"/><g class="board-st-${i}"><use href="#board-s-${i}"/></g></g></g>` : ''}
      <rect x="0" y="${r1(halfH - 1.2)}" width="${cellW}" height="2.4" fill="${pal.hinge}"/>
      <rect x="${pinInset}" y="${r1(halfH - pinH / 2)}" width="${pinW}" height="${pinH}" rx="1" fill="${pal.pin}"/>
      <rect x="${r1(cellW - pinInset - pinW)}" y="${r1(halfH - pinH / 2)}" width="${pinW}" height="${pinH}" rx="1" fill="${pal.pin}"/>
    </g>`);
  }

  // Caption bar synced with the 4 big-row messages.
  const capStops = [
    [0, 'transform:translateY(0)'],
    [(2.8 / DURATION) * 100, `transform:translateY(${-captionH}px)`],
    [(6.6 / DURATION) * 100, `transform:translateY(${-captionH * 2}px)`],
    [(10.6 / DURATION) * 100, `transform:translateY(${-captionH * 3}px)`],
    [(14.0 / DURATION) * 100, 'transform:translateY(0)'],
    [100, 'transform:translateY(0)'],
  ];
  cssParts.push(
    `.board-cap{animation:board-cap ${DURATION}s step-end infinite;}`,
    keyframes('board-cap', capStops),
  );

  const captionStrip = messages
    .map((m, idx) => {
      const y = r1(captionY + 29 + idx * captionH);
      const fill = m.accent ? theme.accent : pal.captionInk;
      const text = fitMonoText(m.caption, 18, captionClipW - 22);
      return `<text x="${pad + 16}" y="${y}" class="m" font-size="18" fill="${fill}">${escapeXml(text)}</text>`;
    })
    .join('');

  // Departures table columns (18px mono row text, 14px column headers).
  const colTime = pad + 14;
  const colFlight = pad + 134;
  const colDest = pad + 232;
  const colDays = pad + 724;
  const colContribs = pad + 880;
  const colStatus = pad + 908;

  const tableRowsSvg = [];
  for (let rIdx = 0; rIdx < TABLE_SLOTS; rIdx++) {
    const y = rowsTop + rIdx * rowStride;
    const row = departures[rIdx];
    const delay = r1(0.12 + rIdx * 0.14);

    if (!row) {
      tableRowsSvg.push(`<g transform="translate(${pad},${y})">
        <rect x="0" y="0" width="${inner}" height="${rowH}" rx="4" fill="${pal.rowEmpty}" stroke="${pal.rowBorder}" stroke-width="0.6" opacity="0.55"/>
        <line x1="0" y1="${r1(rowH / 2)}" x2="${inner}" y2="${r1(rowH / 2)}" stroke="${pal.rowHinge}" stroke-width="0.8" opacity="0.55"/>
        ${plateText(colTime - pad, 29, '---- ---', 'm mut', 'font-size="18" opacity="0.32"')}
        ${plateText(colFlight - pad, 29, '-- ---', 'm mut', 'font-size="18" opacity="0.32"')}
        ${plateText(colDest - pad, 29, '---', 'm mut', 'font-size="18" opacity="0.32"')}
      </g>`);
      continue;
    }

    cssParts.push(`.board-r-${rIdx}{animation:board-row-flip ${DURATION}s linear ${delay}s infinite;}`);
    const bg = rIdx % 2 === 0 ? pal.rowBg : pal.rowAlt;

    let statusFill = theme.text;
    let lampFill = theme.secondaryText;
    if (row.status === 'FULL FLIGHT') {
      statusFill = theme.accent;
      lampFill = theme.accent;
    } else if (row.status === 'BOARDING') {
      statusFill = pal.boardingInk;
      lampFill = pal.boardingInk;
    } else if (row.status === 'ON TIME') {
      statusFill = theme.text;
      lampFill = theme.positive || theme.text;
    } else if (row.status === 'DELAYED') {
      statusFill = theme.secondaryText;
      lampFill = theme.secondaryText;
    } else if (row.status === 'CANCELLED') {
      statusFill = pal.cancelledInk;
      lampFill = pal.cancelledInk;
    }

    const destFit = fitMonoText(row.destination, 18, colDays - colDest - 108);

    tableRowsSvg.push(`<g transform="translate(${pad},${y})">
      <g class="board-row board-r-${rIdx}">
        <rect x="0" y="0" width="${inner}" height="${rowH}" rx="4" fill="${bg}" stroke="${row.isPeak ? theme.accent : pal.rowBorder}" stroke-width="${row.isPeak ? '1.2' : '0.8'}"/>
        <line x1="0" y1="${r1(rowH / 2)}" x2="${inner}" y2="${r1(rowH / 2)}" stroke="${pal.rowHinge}" stroke-width="1"/>
        ${plateText(colTime - pad, 29, row.time, 'm mut', 'font-size="18"')}
        ${plateText(colFlight - pad, 29, row.flight, 'm ink', 'font-size="18" font-weight="700"')}
        ${plateText(colDest - pad, 29, destFit, 'm ink', 'font-size="18"')}
        ${plateText(colDays - pad, 29, `${row.activeDays}D`, 'm mut', 'font-size="18" text-anchor="end"')}
        ${plateText(colContribs - pad, 29, row.contributions.toLocaleString('en-US'), row.isPeak ? 'm hot' : 'm ink', 'font-size="18" text-anchor="end"')}
        <circle cx="${colStatus - pad + 6}" cy="${r1(rowH / 2)}" r="5" fill="${lampFill}"${row.isPeak ? ' class="board-lamp"' : ''}/>
        <text x="${colStatus - pad + 19}" y="29" class="m" font-size="18" font-weight="${row.isPeak ? '700' : '400'}" fill="${statusFill}">${escapeXml(row.status)}</text>
      </g>
    </g>`);
  }

  const headerLeft = fitMonoText(facts.role || 'LAST 12 MONTHS ON GITHUB', 15, inner * 0.58);
  const headerRight = fitMonoText(facts.login ? `@${facts.login}` : '', 16, inner * 0.34);
  const footerSummary = fitMonoText(
    `${Number(facts.total || 0).toLocaleString('en-US')} CONTRIBUTIONS,  ${Number(facts.commits || 0).toLocaleString('en-US')} COMMITS,  ${Number(facts.activeDays || 0)} ACTIVE DAYS,  ${Number(facts.maxStreak || 0)} DAY STREAK,  ${Number(facts.pullRequests || 0).toLocaleString('en-US')} PRS`,
    14,
    inner,
  );

  const body = `
    <rect x="${pad}" y="29" width="11" height="11" rx="2" fill="${theme.accent}"/>
    ${plateText(pad + 19, 40, 'DEPARTURES', 'm hot', 'font-size="16"')}
    ${plateText(pad + 150, 40, headerLeft, 'm mut', 'font-size="15"')}
    ${plateText(width - pad, 40, headerRight, 'm ink', 'font-size="16" text-anchor="end"')}
    <line x1="${pad}" y1="53" x2="${width - pad}" y2="53" stroke="${pal.rowBorder}" stroke-width="1"/>
    <rect x="${pad}" y="${frameTop}" width="${inner}" height="${frameH}" rx="10" fill="${pal.frameBg}" stroke="${pal.frameBorder}" stroke-width="1"/>
    ${cellsSvg.join('')}
    <rect x="${pad}" y="${captionY}" width="${inner}" height="${captionH}" rx="4" fill="${pal.captionBg}" stroke="${pal.cellBorder}" stroke-width="0.8"/>
    <rect x="${pad}" y="${captionY}" width="4" height="${captionH}" rx="2" fill="${theme.accent}"/>
    <g clip-path="url(#board-cap-clip)"><g class="board-cap">${captionStrip}</g></g>
    <text x="${width - pad - 16}" y="${captionY + 28}" class="m" font-size="15" text-anchor="end" fill="${pal.captionMut}">${escapeXml(rangeText)}</text>
    ${plateText(colTime, tableHeaderY + 15, 'TIME', 'm mut', 'font-size="14"')}
    ${plateText(colFlight, tableHeaderY + 15, 'FLIGHT', 'm mut', 'font-size="14"')}
    ${plateText(colDest, tableHeaderY + 15, 'DESTINATION', 'm mut', 'font-size="14"')}
    ${plateText(colDays, tableHeaderY + 15, 'ACTIVE DAYS', 'm mut', 'font-size="14" text-anchor="end"')}
    ${plateText(colContribs, tableHeaderY + 15, 'CONTRIBUTIONS', 'm mut', 'font-size="14" text-anchor="end"')}
    ${plateText(colStatus, tableHeaderY + 15, 'STATUS', 'm mut', 'font-size="14"')}
    <line x1="${pad}" y1="${tableHeaderY + 23}" x2="${width - pad}" y2="${tableHeaderY + 23}" stroke="${pal.rowBorder}" stroke-width="1"/>
    ${tableRowsSvg.join('')}
    ${plateText(pad, height - 18, footerSummary, 'm mut', 'font-size="14"')}
  `;

  return plate({
    height,
    title: facts.title,
    theme,
    defs: defs.join(''),
    css: cssParts.join('\n'),
    body,
  });
}
