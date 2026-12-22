import { displayWidth, fitDisplay, inkOn, mixColor, plate, plateText } from '../../../svg/plate.js';
import { count, hexOr, inks, ownTheme, px } from '../../variants.js';
import { MONTHS } from '../signature/facts.js';
import { keyframes } from '../signature/motion.js';

const OWN = { bg: '#F5EFE0', text: '#14120F', secondaryText: '#6B6355', accent: '#EE352E', cardBg: '#F5EFE0', barBg: '#E6DDC6' };
const W = 1200;
const LOOP = 12;
const X0 = 404;
const X1 = 1062;
const TOP = 214;
const WIDE = 62; // between lines out in the suburbs
const TIGHT = 27; // between lines where they share the hub
const MAX_LINES = 6;
// Line colours are the map's own, because two repositories often share a language colour.
const LINES = ['#EE352E', '#0062CF', '#00933C', '#FF8A00', '#B933AD', '#8A5A2B'];

/** The last twelve calendar months, ending with the month of `now`. */
function yearOf(now) {
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1));
    return { key: d.toISOString().slice(0, 7), label: MONTHS[d.getUTCMonth()] };
  });
}

/** A transit map: each repository is a line, each month with commits a station, and the busiest month the hub. */
export function renderMetro(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const parsed = options.now ? new Date(options.now) : new Date();
  const months = yearOf(Number.isNaN(parsed.getTime()) ? new Date() : parsed);
  const at = (s) => (s / LOOP) * 100;
  const all = (Array.isArray(data?.repos) ? data.repos : []).filter((r) => r && !r.isPrivate);
  const lines = all.map((repo) => {
    const bins = months.map((m) => (repo.commitDates || []).filter((d) => String(d).startsWith(m.key)).length);
    return { name: String(repo.name || 'untitled'), bins, commits: repo.commitCount || bins.reduce((a, b) => a + b, 0), language: hexOr(repo.language?.color, c.mut), from: bins.findIndex((v) => v > 0), to: bins.findLastIndex((v) => v > 0) };
  }).filter((l) => l.from >= 0).slice(0, MAX_LINES).map((l, i) => ({ ...l, color: LINES[i] }));
  const n = lines.length;

  const step = (X1 - X0) / 11;
  const xOf = (m) => X0 + m * step;
  const mid = (n - 1) / 2;
  const centre = TOP + 24 + mid * WIDE;
  // The hub is where most lines meet; ties go to the month with more commits.
  const meeting = months.map((_, m) => lines.filter((l) => l.bins[m]).length * 10000 + lines.reduce((s, l) => s + l.bins[m], 0));
  const hub = n ? meeting.indexOf(Math.max(...meeting)) : 0;
  const hx = xOf(hub);
  const flat = 26;

  /** Every line's route: level, a 45 degree bend into the hub, level through it, and back out. */
  const route = (i) => {
    const far = centre + (i - mid) * WIDE;
    const near = centre + (i - mid) * TIGHT;
    const run = Math.abs(far - near);
    return [[X0 - 60, far], [hx - flat - run, far], [hx - flat, near], [hx + flat, near], [hx + flat + run, far], [X1 + 60, far]];
  };
  const yAt = (pts, x) => {
    for (let k = 1; k < pts.length; k++) if (x <= pts[k][0]) { const [a, b] = [pts[k - 1], pts[k]]; return b[0] === a[0] ? b[1] : a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); }
    return pts[pts.length - 1][1];
  };
  const between = (pts, xa, xb) => [[xa, yAt(pts, xa)], ...pts.filter(([x]) => x > xa && x < xb), [xb, yAt(pts, xb)]];
  const draw = (pts) => `M${pts.map(([x, y]) => `${px(x)} ${px(y)}`).join('L')}`;

  let css = '';
  const maxBin = Math.max(1, ...lines.flatMap((l) => l.bins));
  const tracks = lines.map((line, i) => {
    const pts = route(i);
    const xa = xOf(line.from);
    const xb = xOf(line.to);
    const active = between(pts, xa, xb);
    const y = pts[0][1];
    // Where there were no commits the line is only planned: thin and dashed.
    const planned = `<path d="${draw(between(pts, X0 - 60, Math.max(X0 - 59, xa)))}${draw(between(pts, xb, X1 + 34))}" stroke="${mixColor(c.bg, line.color, 0.45)}" stroke-width="5" stroke-dasharray="3 9" stroke-linecap="round" fill="none"/>`;
    css += `.mt-l${i}{stroke-dasharray:1;animation:mt-l${i} ${LOOP}s linear infinite}${keyframes(`mt-l${i}`, [[0, 'stroke-dashoffset:1'], [at(0.1 + i * 0.16), 'stroke-dashoffset:1'], [at(1.5 + i * 0.16), 'stroke-dashoffset:0'], [at(LOOP - 0.5), 'stroke-dashoffset:0'], [at(LOOP - 0.1), 'stroke-dashoffset:-1'], [100, 'stroke-dashoffset:-1']])}`;
    const rail = active.length > 1 && xb > xa ? `<path class="mt-l${i}" pathLength="1" d="${draw(active)}" stroke="${line.color}" stroke-width="15" stroke-linejoin="round" stroke-linecap="round" fill="none"/>` : '';

    // Trains run end to end and back, turning on the bends.
    let train = '';
    if (xb > xa) {
      const dist = active.slice(1).map(([x, yy], k) => Math.hypot(x - active[k][0], yy - active[k][1]));
      const total = dist.reduce((a, b) => a + b, 0);
      const start = 1.7 + i * 0.22;
      const half = (LOOP - 1 - start) / 2;
      const stops = [];
      const leg = (points, lengths, t0, t1) => {
        let gone = 0;
        points.slice(1).forEach(([x, yy], k) => {
          const [ax, ay] = points[k];
          const turn = px((Math.atan2(yy - ay, x - ax) * 180) / Math.PI);
          const tilt = turn > 90 ? turn - 180 : turn < -90 ? turn + 180 : turn;
          const ta = t0 + ((t1 - t0) * gone) / total;
          gone += lengths[k];
          const tb = t0 + ((t1 - t0) * gone) / total;
          stops.push([at(Math.min(tb - 0.01, ta + 0.07)), `transform:translate(${px(ax + (x - ax) * Math.min(0.5, (0.07 * total) / Math.max(1, lengths[k] * (t1 - t0))))}px,${px(ay + (yy - ay) * Math.min(0.5, (0.07 * total) / Math.max(1, lengths[k] * (t1 - t0))))}px) rotate(${tilt}deg);opacity:1`], [at(tb), `transform:translate(${px(x)}px,${px(yy)}px) rotate(${tilt}deg);opacity:1`]);
        });
      };
      const [sx, sy] = active[0];
      stops.push([0, `transform:translate(${px(sx)}px,${px(sy)}px);opacity:0`], [at(start - 0.15), `transform:translate(${px(sx)}px,${px(sy)}px);opacity:0`], [at(start), `transform:translate(${px(sx)}px,${px(sy)}px);opacity:1`]);
      leg(active, dist, start, start + half);
      leg([...active].reverse(), [...dist].reverse(), start + half + 0.12, start + half * 2);
      stops.push([at(LOOP - 0.5), `transform:translate(${px(sx)}px,${px(sy)}px);opacity:0`], [100, `transform:translate(${px(sx)}px,${px(sy)}px);opacity:0`]);
      const restX = (xa + xb) / 2;
      css += `.mt-t${i}{transform:translate(${px(restX)}px,${px(yAt(pts, restX))}px);animation:mt-t${i} ${LOOP}s linear infinite}${keyframes(`mt-t${i}`, stops)}`;
      train = `<g class="mt-t${i}"><rect x="-25" y="-11" width="50" height="22" rx="7" fill="${c.text}"/><path d="M-17 -4h8v8h-8zM-4 -4h8v8h-8zM9 -4h8v8h-8z" fill="${c.bg}"/></g>`;
    }
    const stations = line.bins.map((v, m) => {
      if (!v || m === hub) return '';
      const x = xOf(m);
      const r = px(6 + Math.sqrt(v / maxBin) * 8);
      return `<circle cx="${px(x)}" cy="${px(yAt(pts, x))}" r="${r}" fill="${c.bg}" stroke="${c.text}" stroke-width="4"/>`;
    }).join('');
    const nameSize = Math.floor(Math.min(29, Math.max(21, (246 / displayWidth(line.name, 100)) * 100)));
    const badge = `<circle cx="62" cy="${px(y)}" r="19" fill="${line.color}"/>${plateText(62, px(y + 9), String(i + 1), 'd', `font-size="26" text-anchor="middle" fill="${inkOn(line.color)}"`)}${plateText(92, px(y + 10), fitDisplay(line.name, nameSize, 250), 'd ink', `font-size="${nameSize}"`)}${plateText(W - 44, px(y + 9), line.commits < 100000 ? count(line.commits) : `${Math.round(line.commits / 1000)}K`, 'd ink', 'font-size="27" text-anchor="end"')}`;
    return { planned, rail, stations, train, badge };
  });

  const calling = lines.map((l, i) => (l.bins[hub] ? route(i)[2][1] : null)).filter((y) => y !== null);
  const hubTop = Math.min(...calling);
  const hubBottom = Math.max(...calling);
  const hubLabel = n ? `${months[hub].label} CENTRAL` : '';
  const hubW = n ? displayWidth(hubLabel, 30) + 26 : 0;
  const hubLabelX = Math.max(X0 - 40 + hubW / 2, Math.min(W - 120 - hubW / 2, hx));
  const height = n ? centre + mid * WIDE + 104 : 420;
  const gridTop = 176;
  const grid = months.map((m, i) => `<path d="M${px(xOf(i))} ${gridTop}V${px(height - 62)}" stroke="${mixColor(c.bg, c.text, 0.12)}" stroke-width="2"/>${plateText(px(xOf(i)), gridTop - 12, m.label, i === hub && n ? 'm hot' : 'm mut', 'font-size="17" text-anchor="middle"')}`).join('');
  const interchange = n ? `<g class="mt-hub"><rect x="${px(hx - 15)}" y="${px(hubTop - 15)}" width="30" height="${px(hubBottom - hubTop + 30)}" rx="15" fill="${c.bg}" stroke="${c.text}" stroke-width="6"/>${lines.map((l, i) => (l.bins[hub] ? `<circle cx="${px(hx)}" cy="${px(route(i)[2][1])}" r="7" fill="${l.color}"/>` : '')).join('')}</g>` : '';
  css += `
.mt-hub{transform-box:fill-box;transform-origin:center;animation:mt-hub 1.5s ease-in-out infinite}@keyframes mt-hub{0%,100%{transform:scale(1)}50%{transform:scale(1.16,1.05)}}
.mt-ring{transform-box:fill-box;transform-origin:center;opacity:0;animation:mt-ring 3s ease-out infinite}@keyframes mt-ring{0%{transform:scale(1);opacity:.8}100%{transform:scale(2.5,1.7);opacity:0}}`;

  const name = String(options.name || data?.name || data?.login || options.username || 'Developer');
  const total = all.reduce((s, r) => s + (r.commitCount || 0), 0);
  const title = fitDisplay(`${name.toUpperCase()} TRANSIT`, 84, 800);
  const body = `
    <rect width="${W}" height="14" fill="${c.text}"/>
    ${plateText(43, 108, title, 'd ink', 'font-size="84"')}
    ${plateText(W - 44, 72, count(total), 'd hot', 'font-size="50" text-anchor="end"')}${plateText(W - 44, 100, `commits on ${all.length} ${all.length === 1 ? 'line' : 'lines'}`, 'm mut', 'font-size="17" text-anchor="end"')}
    ${n ? grid : plateText(W / 2, 270, 'No lines in service yet.', 'm mut', 'font-size="22" text-anchor="middle"')}
    ${tracks.map((t) => t.planned).join('')}${tracks.map((t) => t.rail).join('')}
    ${n ? `<rect class="mt-ring" x="${px(hx - 15)}" y="${px(hubTop - 15)}" width="30" height="${px(hubBottom - hubTop + 30)}" rx="15" stroke="${c.hot}" stroke-width="5" fill="none"/>` : ''}
    ${tracks.map((t) => t.stations).join('')}${interchange}${tracks.map((t) => t.train).join('')}${tracks.map((t) => t.badge).join('')}
    ${n ? `<rect x="${px(hubLabelX - hubW / 2)}" y="${px(height - 56)}" width="${px(hubW)}" height="40" fill="${c.text}"/>${plateText(px(hubLabelX), px(height - 25), hubLabel, 'd', `font-size="30" text-anchor="middle" fill="${c.bg}"`)}${plateText(44, px(height - 29), hubLabelX - hubW / 2 > 740 ? 'A stop is a month with commits. Bigger stop, more commits.' : 'Bigger stop, more commits.', 'm mut', 'font-size="17"')}` : `<rect class="mt-hub" x="${W / 2 - 60}" y="310" width="120" height="30" rx="15" stroke="${c.text}" stroke-width="6"/>`}`;
  return plate({ width: W, height: Math.round(height), theme: own, css, body, title: `${name}'s repositories as a transit map: ${lines.map((l) => l.name).join(', ') || 'no lines yet'}` });
}
