import { graphql } from '../../core/github/client.js';
import { CITY_QUERY } from '../../core/github/queries.js';
import { renderCardHeader } from '../../svg/header.js';
import { resolveTheme, themes } from '../../svg/theme.js';
import { resolveCardWidth } from '../../svg/layout.js';
import { card, formatCount, hairline, metaRow, padX, poster, text } from '../../svg/kit.js';
import { renderVariant } from '../variants.js';
import { renderIslands } from './islands.js';
import { renderPlanets } from './planets.js';
import { displayCss, displaySize, displayWidth, fitDisplay, inkOn } from '../../svg/plate.js';

/**
 * Repo city: every public repository is a building on a square spiral, placed in creation order
 * with the oldest in the middle, so new repos are built on the edge and the city never reshuffles.
 * Height follows commits, colour the primary language. Lit windows mean a push this week, a crane
 * means open pull requests, beacons mean stars, and vines mean the repo has been quiet for months.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const DX = 30;
const DY = 15;
const FOOT = 0.32;
const HX = 2 * FOOT * DX;
const HY = 2 * FOOT * DY;
const FLOOR = 6;
const MAX_FLOORS = 18;
const LIT_DAYS = 7;
const QUIET_DAYS = 90;
const DEFAULT_REPOS = 16;
const MAX_REPOS = 36;
const WINDOW_LIT = '#ffd76a';
const CRANE = '#f0b429';
const BEACON = '#ff5f56';
const LEAF = '#4c9a5f';

/** Square spiral of plot coordinates from the centre outward: slot 0 is (0, 0). */
export function spiralSlots(count) {
  const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const slots = [[0, 0]];
  let [u, v, d] = [0, 0, 0];
  for (let leg = 1; slots.length < count; leg++) {
    for (let rep = 0; rep < 2; rep++, d = (d + 1) % 4) {
      for (let s = 0; s < leg; s++) {
        u += dirs[d][0];
        v += dirs[d][1];
        slots.push([u, v]);
      }
    }
  }
  return slots.slice(0, count);
}

export function floorsFor(commits) {
  const n = Math.max(0, Number(commits) || 0);
  return Math.min(MAX_FLOORS, 1 + Math.round(Math.log2(1 + n) * 1.35));
}

export function clampRepos(value) {
  const n = parseInt(value, 10);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_REPOS;
  return Math.min(MAX_REPOS, n);
}

/**
 * Keeps the `limit` repos with the most commits, then orders them by creation date so each repo
 * keeps its plot as the city grows.
 */
export function pickRepos(repos = [], limit = DEFAULT_REPOS) {
  const list = repos.filter((r) => r && r.name);
  const chosen = list.length > limit
    ? [...list].sort((a, b) => (b.commits || 0) - (a.commits || 0) || String(b.pushedAt).localeCompare(String(a.pushedAt))).slice(0, limit)
    : list;
  return [...chosen].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)) || a.name.localeCompare(b.name));
}

export function repoState(repo, now = Date.now()) {
  const pushed = new Date(repo.pushedAt).getTime();
  const age = Number.isFinite(pushed) ? (now - pushed) / DAY_MS : Infinity;
  return {
    lit: age <= LIT_DAYS,
    quiet: age > QUIET_DAYS,
    building: (repo.openPrs || 0) > 0,
    beacons: repo.stars > 0 ? Math.min(3, 1 + Math.floor(Math.log10(repo.stars))) : 0,
  };
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function parseHex(color) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(color || '').trim());
  if (!m) return null;
  const hex = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

/** Mixes `color` toward `target` by `t`; returns `color` untouched when either is not hex. */
function mix(color, target, t) {
  const a = parseHex(color);
  const b = parseHex(target);
  if (!a || !b) return color;
  return `#${a.map((c, i) => Math.round(c + (b[i] - c) * t).toString(16).padStart(2, '0')).join('')}`;
}

const f1 = (n) => Number(n.toFixed(1));

function iso(u, v) {
  return [(u - v) * DX, (u + v) * DY];
}

function pts(list) {
  return list.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' ');
}

export const cityCard = {
  id: 'city',
  title: 'Repo City',
  aliases: ['town', 'skyline'],
  cacheTtlMs: 7200000,

  async fetchData(username, options = {}) {
    const data = await graphql(CITY_QUERY, { login: username }, {
      ...options,
      cacheKey: options.cacheKey || `gh:city:${username}`,
      ttlMs: options.ttlMs || this.cacheTtlMs,
    });
    if (!data?.user) throw new Error(`User "${username}" not found.`);
    const repos = (data.user.repositories?.nodes || []).map((node) => ({
      name: node.name,
      createdAt: node.createdAt,
      pushedAt: node.pushedAt,
      stars: node.stargazerCount || 0,
      openPrs: node.pullRequests?.totalCount || 0,
      commits: node.defaultBranchRef?.target?.history?.totalCount || 0,
      language: node.primaryLanguage ? { name: node.primaryLanguage.name, color: node.primaryLanguage.color } : null,
    }));
    return { login: data.user.login, name: data.user.name || data.user.login, totalRepos: data.user.repositories?.totalCount || repos.length, repos };
  },

  renderSvg(data, rawTheme, options = {}) {
    // A city reads best at night, so the card defaults to dark unless a theme was asked for.
    const theme = resolveTheme(options.theme ? rawTheme : themes.dark, options);
    const variant = renderVariant(VARIANTS, data, resolveTheme(rawTheme, options), options);
    if (variant) return variant;
    return renderCity(data, theme, options);
  },
};

/** Picked repositories with the floors and state the illustrated layouts draw from. */
const scene = (render) => (data, theme, options) => {
  const now = options.now ? new Date(options.now).getTime() : Date.now();
  const repos = pickRepos(data?.repos || [], clampRepos(options.repos))
    .map((repo) => ({ ...repo, floors: floorsFor(repo.commits), state: repoState(repo, now) }));
  const login = data?.login || options.username || '';
  return render({ login, name: options.name || data?.name || login || 'Developer', repos }, theme, options);
};

const VARIANTS = { planets: scene(renderPlanets), islands: scene(renderIslands) };

function windowPath(segments) {
  return segments.map(([x, y, dx, dy]) => `M${f1(x)} ${f1(y)}l${f1(dx)} ${f1(dy)}`).join('');
}

/** One building drawn around its ground centre (0, 0). */
function building(repo, state, theme, groundTone) {
  const floors = floorsFor(repo.commits);
  const H = floors * FLOOR;
  const base = repo.language?.color || theme.accent;
  const tint = state.quiet ? mix(base, groundTone, 0.45) : base;
  const top = mix(tint, '#ffffff', 0.18);
  const left = mix(tint, '#000000', 0.12);
  const right = mix(tint, '#000000', 0.34);
  const dark = mix(tint, '#000000', 0.5);

  let out = `<polygon points="${pts([[-HX, 0], [0, HY], [0, HY - H], [-HX, -H]])}" fill="${left}" />`;
  out += `<polygon points="${pts([[0, HY], [HX, 0], [HX, -H], [0, HY - H]])}" fill="${right}" />`;
  out += `<polygon points="${pts([[0, -HY - H], [HX, -H], [0, HY - H], [-HX, -H]])}" fill="${top}" />`;

  const lit = [];
  const flick = [];
  const unlit = [];
  const spans = [[0.16, 0.42], [0.58, 0.84]];
  for (let f = 0; f < floors; f++) {
    const y = -(f + 0.5) * FLOOR;
    spans.forEach(([t0, t1], k) => {
      const len = t1 - t0;
      const faces = [
        [-HX + t0 * HX, t0 * HY + y, len * HX, len * HY],
        [t0 * HX, HY - t0 * HY + y, len * HX, -len * HY],
      ];
      faces.forEach((seg, side) => {
        const h = hash(`${repo.name}:${f}:${k}:${side}`);
        if (state.lit && h % 10 < 6) (h % 7 === 0 ? flick : lit).push(seg);
        else unlit.push(seg);
      });
    });
  }
  const w = 'stroke-width="2.2" fill="none"';
  if (unlit.length) out += `<path d="${windowPath(unlit)}" stroke="${dark}" ${w} />`;
  if (lit.length) out += `<path d="${windowPath(lit)}" stroke="${WINDOW_LIT}" ${w} />`;
  if (flick.length) out += `<path class="flick" style="animation-delay:${hash(repo.name) % 4000}ms" d="${windowPath(flick)}" stroke="${WINDOW_LIT}" ${w} />`;

  if (state.building) {
    // Scaffolding over the top floors of the right face, and a tower crane on the roof.
    const scaffFloors = Math.min(floors, 3);
    let d = '';
    for (let f = 0; f <= scaffFloors; f++) {
      const y = -H + f * FLOOR;
      d += `M${f1(0)} ${f1(HY + y)}L${f1(HX)} ${f1(y)}`;
    }
    for (const t of [0, 0.5, 1]) {
      d += `M${f1(t * HX)} ${f1(HY - t * HY - H)}l0 ${scaffFloors * FLOOR}`;
    }
    out += `<path d="${d}" stroke="${CRANE}" stroke-opacity="0.8" stroke-width="0.8" fill="none" />`;
    const mx = -HX * 0.35;
    const my = -H - HY * 0.1;
    const topY = my - 30;
    const tipX = mx + 30;
    const tipY = topY + 15;
    out += `<g stroke="${CRANE}" stroke-width="1.2" fill="none" stroke-linecap="round">
      <path d="M${f1(mx - 1.5)} ${f1(my)}L${f1(mx - 1.5)} ${f1(topY)}M${f1(mx + 1.5)} ${f1(my)}L${f1(mx + 1.5)} ${f1(topY)}M${f1(mx - 1.5)} ${f1(my - 8)}L${f1(mx + 1.5)} ${f1(my - 16)}M${f1(mx - 1.5)} ${f1(my - 18)}L${f1(mx + 1.5)} ${f1(my - 26)}" />
      <path d="M${f1(mx - 12)} ${f1(topY - 6)}L${f1(tipX)} ${f1(tipY)}M${f1(mx)} ${f1(topY - 5)}L${f1(tipX)} ${f1(tipY)}" />
    </g>
    <rect x="${f1(mx - 14)}" y="${f1(topY - 8)}" width="5" height="5" fill="${CRANE}" />
    <g transform="translate(${f1(tipX)} ${f1(tipY)})"><g class="swing"><line y2="13" stroke="${theme.secondaryText}" stroke-width="0.8" /><rect x="-2" y="13" width="4" height="3" fill="${CRANE}" /></g></g>`;
  }

  if (state.beacons) {
    const spots = [[0, -H], [-HX * 0.55, -H - HY * 0.1], [HX * 0.55, -H - HY * 0.1]].slice(0, state.beacons);
    out += spots.map(([x, y], i) => {
      const mast = i === 0 ? 10 : 6;
      return `<line x1="${f1(x)}" y1="${f1(y)}" x2="${f1(x)}" y2="${f1(y - mast)}" stroke="${theme.secondaryText}" stroke-width="0.9" /><circle class="blink" style="animation-delay:${i * 400}ms" cx="${f1(x)}" cy="${f1(y - mast)}" r="2" fill="${BEACON}" />`;
    }).join('');
  }

  if (state.quiet) {
    // Calm, not sad: ivy at the corners and a little roof garden.
    const leaves = [[-HX, 0, 4], [-HX + 3, -5, 3], [0, HY, 4.2], [3.5, HY - 3, 3], [HX, 0, 3.6], [HX - 2, -6, 2.6], [-HX * 0.3, -H + HY * 0.15, 2.8], [HX * 0.25, -H - HY * 0.2, 2.4]];
    out += `<g fill="${LEAF}" fill-opacity="0.9">${leaves.map(([x, y, r]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" />`).join('')}</g>`;
    out += `<path d="M${f1(-HX + 1)} ${f1(-2)}q4 ${f1(-H * 0.4)} 1 ${f1(-H * 0.7)}" stroke="${LEAF}" stroke-width="1.4" fill="none" stroke-linecap="round" />`;
  }

  return { svg: out, height: H + (state.building ? 46 : state.beacons ? 14 : 4) };
}

function tree(seed) {
  const r = 3.2 + (seed % 3) * 0.8;
  const h = 5 + (seed % 4);
  return `<line y2="${-h}" stroke="${mix(LEAF, '#000000', 0.45)}" stroke-width="1.2" /><circle cy="${f1(-h - r + 1)}" r="${f1(r)}" fill="${LEAF}" fill-opacity="0.85" />`;
}

/** Seconds a car takes to drive round the block. */
const LAP = 26;

/**
 * One car on the ring road for every repository pushed this week, in that repository's colour.
 * Each is drawn twice, behind and in front of the buildings, and shown on its own half of the lap.
 */
function traffic(repos, now, ring) {
  const [n, e, s, w] = ring;
  const stops = [[n, 1, 1], [e, -1, 1], [s, -1, -1], [w, 1, -1], [n, 1, 1]];
  const legs = stops.slice(0, 4).map(([at, sx, sy], i) => {
    const to = stops[i + 1][0];
    const move = ([x, y]) => `transform:translate(${f1(x)}px,${f1(y)}px) scale(${sx},${sy})`;
    return `${i * 25 + (i ? 0.01 : 0)}%{${move(at)}}${i * 25 + 25}%{${move(to)}}`;
  }).join('');
  const css = `
    .car { animation: drive ${LAP}s linear infinite; }
    @keyframes drive { ${legs} }
    .near, .far { animation: near ${LAP}s step-end infinite; }
    .far { animation-name: far; }
    @keyframes near { 0% { opacity: 0; } 25% { opacity: 1; } 75% { opacity: 0; } }
    @keyframes far { 0% { opacity: 1; } 25% { opacity: 0; } 75% { opacity: 1; } }`;
  const lit = repos.filter((repo) => repoState(repo, now).lit).slice(0, 10);
  const half = (name) => lit.map((repo, i) => {
    const delay = ` style="animation-delay:-${f1(((i + 0.37 * (i % 3)) / lit.length) * LAP)}s"`;
    return `<g class="${name}"${delay}><g class="car"${delay}><path d="M-5 -2.5L5 2.5" stroke="${repo.language?.color || BEACON}" stroke-width="4.4" stroke-linecap="round" /><path d="M-2.4 -1.2L1.6 0.8" stroke="#0d1117" stroke-opacity="0.55" stroke-width="2.6" /><circle cx="6.4" cy="3.2" r="1.5" fill="${WINDOW_LIT}" /><circle cx="-6.2" cy="-3.1" r="1.1" fill="${BEACON}" /></g></g>`;
  }).join('');
  return lit.length ? { css, far: half('far'), near: half('near') } : { css: '', far: '', near: '' };
}

/** Builds the whole city in base units and returns its markup and bounding box. */
function buildCity(repos, theme, now) {
  const slots = spiralSlots(Math.max(1, repos.length));
  const us = slots.map((s) => s[0]);
  const vs = slots.map((s) => s[1]);
  const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
  const ground = theme.barBg;
  const lot = theme.cardBg;

  const square = (m) => [iso(u0 - m, v0 - m), iso(u1 + m, v0 - m), iso(u1 + m, v1 + m), iso(u0 - m, v1 + m)];
  const corners = square(0.86);
  const [N, E, S, W] = corners;
  const slab = 12;
  let base = `<polygon points="${pts([W, S, [S[0], S[1] + slab], [W[0], W[1] + slab]])}" fill="${mix(ground, '#000000', 0.25)}" />`;
  base += `<polygon points="${pts([S, E, [E[0], E[1] + slab], [S[0], S[1] + slab]])}" fill="${mix(ground, '#000000', 0.45)}" />`;
  base += `<polygon points="${pts(corners)}" fill="${ground}" stroke="${theme.subtleBorder || theme.border}" />`;
  // The ring road runs round the plots, and the cars keep to its centre line.
  base += `<polygon points="${pts(square(0.68))}" stroke="${theme.secondaryText}" stroke-opacity="0.45" stroke-width="0.8" stroke-dasharray="4 4" />`;
  const cars = traffic(repos, now, square(0.68));

  let lanes = '';
  for (let u = u0; u < u1; u++) {
    const [a, b] = [iso(u + 0.5, v0 - 0.45), iso(u + 0.5, v1 + 0.45)];
    lanes += `M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}`;
  }
  for (let v = v0; v < v1; v++) {
    const [a, b] = [iso(u0 - 0.45, v + 0.5), iso(u1 + 0.45, v + 0.5)];
    lanes += `M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}`;
  }
  if (lanes) base += `<path d="${lanes}" stroke="${theme.secondaryText}" stroke-opacity="0.35" stroke-width="0.7" stroke-dasharray="3 3" />`;

  const occupied = new Map(slots.slice(0, repos.length).map((s, i) => [`${s[0]},${s[1]}`, i]));
  const plots = [];
  for (let u = u0; u <= u1; u++) {
    for (let v = v0; v <= v1; v++) plots.push([u, v]);
  }
  plots.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]) || (a[0] - a[1]) - (b[0] - b[1]));

  let minY = N[1];
  let tallest = null;
  let items = '';
  for (const [u, v] of plots) {
    const [cx, cy] = iso(u, v);
    const pad = 0.42;
    items += `<polygon points="${pts([iso(u - pad, v - pad), iso(u + pad, v - pad), iso(u + pad, v + pad), iso(u - pad, v + pad)])}" fill="${lot}" stroke="${theme.subtleBorder || theme.border}" stroke-width="0.6" />`;
    const index = occupied.get(`${u},${v}`);
    if (index === undefined) {
      const seed = hash(`lot:${u},${v}`);
      if (seed % 3 !== 0) {
        const off = ((seed >>> 4) % 3) - 1;
        items += `<g transform="translate(${f1(cx + off * 6)} ${f1(cy + 2)})">${tree(seed)}</g>`;
      }
      continue;
    }
    const repo = repos[index];
    const b = building(repo, repoState(repo, now), theme, ground);
    minY = Math.min(minY, cy - HY - b.height);
    if (!tallest || (repo.commits || 0) > (tallest.repo.commits || 0)) tallest = { repo, x: cx, y: cy - floorsFor(repo.commits) * FLOOR - 13 };
    items += `<g transform="translate(${f1(cx)} ${f1(cy)})"><g class="rise" style="animation-delay:${index * 90}ms">${b.svg}</g></g>`;
  }

  return {
    svg: `${base}${cars.far}${items}${cars.near}`,
    css: cars.css,
    tallest,
    box: { x0: W[0], x1: E[0], y0: minY, y1: S[1] + slab },
  };
}

function cityStats(repos, now) {
  const states = repos.map((r) => repoState(r, now));
  const tally = (key) => states.filter((s) => s[key]).length;
  return {
    commits: repos.reduce((acc, r) => acc + (r.commits || 0), 0),
    lit: tally('lit'),
    building: tally('building'),
    quiet: tally('quiet'),
    starred: states.filter((s) => s.beacons).length,
    stars: repos.reduce((acc, r) => acc + (r.stars || 0), 0),
  };
}

function legendIcon(kind, x, y) {
  if (kind === 'lit') return `<path d="M${x} ${y - 2}l9 -4.5" stroke="${WINDOW_LIT}" stroke-width="2.4" />`;
  if (kind === 'building') return `<path d="M${x + 2} ${y}l0 -9M${x} ${y - 8}l9 3M${x + 8} ${y - 5}l0 4" stroke="${CRANE}" stroke-width="1.3" fill="none" />`;
  if (kind === 'starred') return `<circle cx="${x + 4.5}" cy="${y - 4}" r="3" fill="${BEACON}" />`;
  return `<circle cx="${x + 3}" cy="${y - 3}" r="3" fill="${LEAF}" /><circle cx="${x + 7}" cy="${y - 5.5}" r="2.4" fill="${LEAF}" />`;
}

function renderCity(data, theme, options) {
  const now = Number(options.now) || Date.now();
  const limit = clampRepos(options.repos);
  const all = Array.isArray(data?.repos) ? data.repos : [];
  const repos = pickRepos(all, limit);
  const login = data?.login || options.username || '';
  const width = resolveCardWidth(options.width, 830);
  const pad = padX(width);
  const wide = width >= 640;
  const stats = cityStats(repos, now);
  const height = wide ? 482 : 350;

  const panelW = wide ? Math.min(240, Math.round(width * 0.29)) : 0;
  const area = wide
    ? { x: pad, y: 78, w: width - pad * 2 - panelW - 24, h: height - 78 - 18 }
    : { x: pad, y: 48, w: width - pad * 2, h: 210 };

  let scene;
  let cityCss = '';
  if (repos.length) {
    const city = buildCity(repos, theme, now);
    const bw = city.box.x1 - city.box.x0;
    const bh = city.box.y1 - city.box.y0;
    const s = Math.min(area.w / bw, area.h / bh, 2.1);
    const tx = area.x + (area.w - bw * s) / 2 - city.box.x0 * s;
    const ty = area.y + area.h - bh * s - city.box.y0 * s;
    scene = `<g transform="translate(${f1(tx)} ${f1(ty)}) scale(${s.toFixed(3)})">${city.svg}</g>`;
    cityCss = city.css;
    if (wide && city.tallest.repo.commits) {
      // A sign over the tallest tower, so the biggest thing in the picture has a name.
      const label = fitDisplay(city.tallest.repo.name, 19, 190);
      const w = displayWidth(label, 19) + 20;
      const x = tx + city.tallest.x * s;
      const y = Math.max(88, ty + city.tallest.y * s);
      const left = Math.max(area.x, Math.min(x - w / 2, area.x + area.w - w));
      scene += `<g class="sign"><path d="M${f1(x)} ${f1(y - 1)}l-6 -7h12z" fill="${WINDOW_LIT}" /><rect x="${f1(left)}" y="${f1(y - 35)}" width="${f1(w)}" height="28" rx="4" fill="${WINDOW_LIT}" />${text(f1(left + 10), f1(y - 14), label, 'd', 'font-size="19" fill="#0d1117"')}</g>`;
    }
  } else {
    const cx = area.x + area.w / 2;
    const cy = area.y + area.h / 2;
    scene = `<polygon points="${pts([[cx, cy - 34], [cx + 68, cy], [cx, cy + 34], [cx - 68, cy]])}" fill="${theme.barBg}" stroke="${theme.subtleBorder || theme.border}" stroke-dasharray="4 4" />
      ${text(cx, cy + 4, 'Empty lot: no public repos yet', 'mut', 'font-size="12" text-anchor="middle"')}`;
  }

  const sky = [];
  const night = theme.bg === 'transparent' || inkOn(theme.bg) !== inkOn('#ffffff');
  for (let i = 0; night && i < 18; i++) {
    const h = hash(`star:${i}`);
    const x = area.x + (h % 1000) / 1000 * area.w;
    const y = area.y + ((h >>> 10) % 1000) / 1000 * area.h * 0.45;
    sky.push(`<circle${i % 3 === 0 ? ` class="tw" style="animation-delay:${(h >>> 20) % 3000}ms"` : ''} cx="${f1(x)}" cy="${f1(y)}" r="${i % 4 === 0 ? 1.3 : 0.8}" fill="${theme.secondaryText}" fill-opacity="0.5" />`);
  }
  const moonR = wide ? 40 : 26;
  const moonX = f1(wide ? area.x + moonR + 8 : area.x + area.w - moonR - 4);
  const moonY = f1(area.y + moonR + (wide ? 18 : 4));
  const moon = `<circle cx="${moonX}" cy="${moonY}" r="${moonR}" fill="${WINDOW_LIT}" fill-opacity="0.14" /><circle cx="${moonX}" cy="${moonY}" r="${moonR - 9}" fill="${WINDOW_LIT}" />`;
  // A plane crosses behind the towers, blinking.
  const plane = wide
    ? `<g transform="translate(0 ${area.y + 26})"><g class="plane"><path d="M0 0l-15 -2l-5 -7h-3l2 8l-9 1v2l9 1h21z" fill="${theme.secondaryText}" /><circle class="blink" cx="-22" cy="-8" r="1.8" fill="${BEACON}" /></g></g>`
    : '';

  const legend = [
    ['lit', 'pushed this week', stats.lit],
    ['building', 'open PRs', stats.building],
    ['starred', 'starred', stats.starred],
    ['quiet', `quiet ${QUIET_DAYS}+ days`, stats.quiet],
  ];
  const skyline = [...repos].sort((a, b) => (b.commits || 0) - (a.commits || 0)).slice(0, 3);
  const since = repos.length ? String(repos[0].createdAt || '').slice(0, 4) : '';
  const badge = repos.length ? `${repos.length} buildings${since ? ` · est. ${since}` : ''}` : '0 buildings';

  let info;
  if (wide) {
    const px = width - pad - panelW;
    const right = width - pad;
    let y = 146;
    let panel = `${text(px - 2, y, formatCount(stats.commits), 'd ink', `font-size="${displaySize(formatCount(stats.commits), panelW, 104)}"`)}`;
    panel += text(px, y + 34, `commits across ${repos.length} building${repos.length === 1 ? '' : 's'}`, 'mut', 'font-size="14"');
    y += 52;
    panel += hairline(px, y, right, y, theme);
    y += 2;
    skyline.forEach((repo, i) => {
      const ry = y + 28 + i * 31;
      const count = `${formatCount(repo.commits)}`;
      panel += `<rect x="${px}" y="${ry - 14}" width="12" height="12" rx="2" fill="${repo.language?.color || theme.accent}" />`;
      panel += poster(px + 20, ry, repo.name, 21, panelW - 32 - displayWidth(count, 21), { cls: 'lnk', min: 15 });
      panel += text(right, ry, count, 'd mut', 'font-size="21" text-anchor="end"');
    });
    y += 28 + Math.max(1, skyline.length) * 31;
    panel += hairline(px, y - 6, right, y - 6, theme);
    y += 24;
    legend.forEach(([kind, label, count], i) => {
      const ly = y + i * 30;
      panel += legendIcon(kind, px, ly);
      panel += text(px + 20, ly, label, 'mut', 'font-size="14"');
      panel += text(right, ly + 1, String(count), 'd ink', 'font-size="25" text-anchor="end"');
    });
    info = panel;
  } else {
    const ry = area.y + area.h + 22;
    info = hairline(pad, ry - 14, width - pad, ry - 14, theme);
    info += metaRow({
      x: pad,
      y: ry + 6,
      maxWidth: width - pad * 2,
      items: [
        { text: `${formatCount(stats.commits)} commits`, mono: true, cls: 'ink' },
        ...skyline.map((r) => ({ text: r.name, swatch: r.language?.color || theme.accent })),
      ],
    });
    legend.forEach(([kind, label, count], i) => {
      const col = (width - pad * 2) / 2;
      const lx = pad + (i % 2) * col;
      const ly = ry + 32 + Math.floor(i / 2) * 20;
      info += legendIcon(kind, lx, ly);
      info += text(lx + 18, ly, `${count} ${label}`, 'mut', 'font-size="11.5"');
    });
  }

  const css = `${displayCss()}
    .rise { animation: rise .9s cubic-bezier(.2,.9,.25,1) both; }
    @keyframes rise { from { transform: scaleY(0.02); opacity: 0; } 25% { opacity: 1; } to { transform: scaleY(1); opacity: 1; } }
    .blink { animation: blink 1.8s ease-in-out infinite; }
    @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: .2; } }
    .flick { animation: flick 6s steps(1) infinite; }
    @keyframes flick { 0%, 100% { opacity: 1; } 35% { opacity: .15; } 50% { opacity: 1; } 72% { opacity: .3; } }
    .swing { animation: swing 3.4s ease-in-out infinite alternate; }
    @keyframes swing { from { transform: rotate(-8deg); } to { transform: rotate(8deg); } }
    .tw { animation: tw 3.2s ease-in-out infinite; }
    @keyframes tw { 0%, 100% { opacity: 1; } 50% { opacity: .2; } }
    .sign { animation: sign 2.6s ease-in-out infinite alternate; }
    @keyframes sign { to { transform: translateY(-5px); } }
    .plane { transform: translateX(${Math.round(area.w * 0.62)}px); animation: plane 24s linear infinite; }
    @keyframes plane { from { transform: translateX(-40px); } to { transform: translateX(${width + 60}px); } }${cityCss}
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } .near { opacity: 0; } .far .car { opacity: 0; } }
  `;

  return card({
    width,
    height,
    title: `${login || 'Developer'} repo city: ${repos.length} repositories as buildings`,
    theme,
    css,
    body: `
      ${renderCardHeader({ title: 'repo city', owner: login, badgeText: badge, width, theme })}
      ${sky.join('')}
      ${moon}
      ${plane}
      ${scene}
      ${info}
    `,
  });
}

export default cityCard;
