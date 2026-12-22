import { displaySize, fitDisplay, fitMonoText, mixColor, plate, plateText } from '../../svg/plate.js';
import { count, hexOr, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#120C2E', text: '#FFF3DE', secondaryText: '#A79CD8', accent: '#FFB02E', cardBg: '#120C2E', barBg: '#241A52' };
const W = 840;
const H = 520;
const SUN = { x: 566, y: 262, r: 40 };
const MAX_PLANETS = 8;
const RX = [96, 238];
const RY = [88, 222];

/**
 * Repositories as planets. The oldest circles closest to the sun; size is commits, colour is language.
 * Each `repo` carries its `state`, as on the city card.
 */
export function renderPlanets({ name, repos }, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const most = Math.max(1, ...repos.map((r) => r.commits || 0));
  const chosen = [...repos].sort((a, b) => (b.commits || 0) - (a.commits || 0)).slice(0, MAX_PLANETS);
  const planets = repos.filter((r) => chosen.includes(r)).map((repo, i, list) => {
    const t = list.length > 1 ? i / (list.length - 1) : 0.4;
    return { ...repo, color: hexOr(repo.language?.color, '#C9C3E6'), r: Math.round(7 + Math.sqrt((repo.commits || 0) / most) * 15), rx: Math.round(RX[0] + t * (RX[1] - RX[0])), ry: Math.round(RY[0] + t * (RY[1] - RY[0])), year: px(9 + i * 3.4) };
  });

  // Two sine-like swings a quarter turn apart add up to an ellipse, which needs no motion path.
  const swing = 'cubic-bezier(.36,0,.64,1)';
  let css = `
@keyframes pl-spin{to{transform:rotate(360deg)}}
.pl-rays{animation:pl-spin 60s linear infinite}
.pl-tw{animation:pl-tw 3.6s ease-in-out infinite}@keyframes pl-tw{0%,100%{opacity:1}50%{opacity:.15}}
.pl-air{transform-box:fill-box;transform-origin:center;animation:pl-air 2.6s ease-out infinite}@keyframes pl-air{from{transform:scale(1);opacity:.8}to{transform:scale(1.7);opacity:0}}
.pl-moon{animation:pl-spin 3.2s linear infinite}
.pl-comet{animation:pl-comet 11s linear infinite}@keyframes pl-comet{0%,70%{transform:translate(980px,-60px)}100%{transform:translate(-160px,420px)}}.pl-comet{transform:translate(980px,-60px)}`;
  const orbits = planets.map((p) => `<ellipse rx="${p.rx}" ry="${p.ry}" stroke="${c.step(0.22)}" stroke-width="1.5"/>`).join('');
  const bodies = planets.map((p, i) => {
    const phase = (i * 0.618) % 1;
    const angle = phase * Math.PI * 2;
    css += `
.pl-x${i}{transform:translateX(${px(-Math.cos(angle) * p.rx)}px);animation:pl-x${i} ${p.year / 2}s ${swing} ${px(-phase * p.year)}s infinite alternate}@keyframes pl-x${i}{from{transform:translateX(${-p.rx}px)}to{transform:translateX(${p.rx}px)}}
.pl-y${i}{transform:translateY(${px(-Math.sin(angle) * p.ry)}px);animation:pl-y${i} ${p.year / 2}s ${swing} ${px(-(phase + 0.25) * p.year)}s infinite alternate}@keyframes pl-y${i}{from{transform:translateY(${p.ry}px)}to{transform:translateY(${-p.ry}px)}}`;
    const skin = p.state.quiet ? mixColor(p.color, c.bg, 0.45) : p.color;
    const ring = p.stars > 0 ? `<ellipse rx="${px(p.r * 1.75)}" ry="${px(p.r * 0.5)}" transform="rotate(-18)" stroke="${c.text}" stroke-width="3"/><path d="M${px(-p.r)} 0A${p.r} ${p.r} 0 0 1 ${p.r} 0z" transform="rotate(-18)" fill="${skin}"/>` : '';
    const air = p.state.lit ? `<circle class="pl-air" style="animation-delay:${px(-i * 0.5)}s" r="${p.r}" stroke="${c.hot}" stroke-width="3"/>` : '';
    const moon = p.state.building ? `<g class="pl-moon"><circle cx="${p.r + 9}" r="3.5" fill="${c.text}"/></g>` : '';
    return `<g class="pl-x${i}"><g class="pl-y${i}">${air}<circle r="${p.r}" fill="${skin}"/><path d="M${px(-p.r * 0.9)} ${px(p.r * 0.42)}A${p.r} ${p.r} 0 0 0 ${px(p.r * 0.9)} ${px(p.r * 0.42)}Q0 ${px(p.r * 0.75)} ${px(-p.r * 0.9)} ${px(p.r * 0.42)}z" fill="#000000" fill-opacity=".28"/>${ring}${moon}</g></g>`;
  }).join('');

  const stars = Array.from({ length: 80 }, (_, i) => [Math.round(((i * 0.7549) % 1) * W), Math.round(((i * 0.5698) % 1) * (H - 40))]).filter(([x]) => x > 310)
    .map(([x, y], i) => `<circle class="pl-tw" cx="${x}" cy="${y}" r="${1 + (i % 3) * 0.5}" fill="${c.text}" style="animation-delay:${px(-(i % 13) * 0.4)}s"/>`).join('');
  const rays = Array.from({ length: 16 }, (_, i) => `<path d="M-5 ${-SUN.r - 6}L0 ${-SUN.r - (i % 2 ? 14 : 22)}L5 ${-SUN.r - 6}z" transform="rotate(${i * 22.5})"/>`).join('');

  const who = String(name).split(/\s+/)[0].toUpperCase();
  const size = Math.min(displaySize(who, 250, 84), displaySize('SYSTEM', 250, 84));
  const rowY = 40 + size * 1.72 + 42;
  const step = Math.min(36, (H - 44 - rowY) / Math.max(1, planets.length));
  const list = planets.map((p, i) => {
    const y = px(rowY + i * step);
    const commits = count(p.commits);
    return `<circle cx="37" cy="${px(y - 6)}" r="7" fill="${p.state.quiet ? mixColor(p.color, c.bg, 0.45) : p.color}"/>${plateText(54, y, fitDisplay(p.name, 19, 178), 'd ink', 'font-size="19"')}${plateText(292, px(y + 2), commits, 'd hot', 'font-size="21" text-anchor="end"')}`;
  }).join('');
  const rings = [planets.some((p) => p.stars > 0) && 'ring: starred', planets.some((p) => p.state.building) && 'moon: open PR', planets.some((p) => p.state.lit) && 'pulse: pushed this week'].filter(Boolean).join('   ');
  const body = `
    ${stars}
    <g class="pl-comet"><path d="M0 0L90 -42L6 8z" fill="${c.text}" fill-opacity=".5"/><circle r="5" fill="${c.text}"/></g>
    <g transform="translate(${SUN.x} ${SUN.y})">${orbits}<g class="pl-rays" fill="${c.hot}">${rays}</g><circle r="${SUN.r}" fill="${c.hot}"/><circle r="${SUN.r - 9}" fill="${mixColor(c.hot, '#FFFFFF', 0.35)}"/>${bodies}</g>
    ${plateText(28, px(24 + size * 0.76), who, 'd ink', `font-size="${size}"`)}
    ${plateText(28, px(24 + size * 1.62), 'SYSTEM', 'd hot', `font-size="${size}"`)}
    ${list || plateText(30, px(rowY), 'No planets here yet.', 'm mut', 'font-size="15"')}
    ${plateText(28, H - 18, fitMonoText(rings, 13, 780), 'm mut', 'font-size="13" xml:space="preserve"')}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `${name}'s repositories as planets: ${planets.map((p) => p.name).join(', ') || 'none yet'}` });
}
