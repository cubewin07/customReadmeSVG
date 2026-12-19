import { displayWidth, fitDisplay, fitMonoText, inkOn, mixColor, plate, plateText } from '../../svg/plate.js';
import { keyframes } from '../plates/signature/motion.js';
import { count, hexOr, inks, ownTheme, px } from '../variants.js';

const OWN = { bg: '#BFE3DD', text: '#14252B', secondaryText: '#3F6068', accent: '#E8382B', cardBg: '#BFE3DD', barBg: '#A5D2CB' };
const W = 840;
const H = 500;
const M = { x: 44, y: 28, w: 424, h: 452 };
const SLOTS = 8;
const PICK = 1.1; // seconds the selector rests on each can
const CAN = { w: 66, h: 108 };

function can(repo) {
  const color = hexOr(repo.primaryLanguage?.color, '#7C8A90');
  const ink = inkOn(color);
  // The can carries the first word; the panel spells the name out.
  const word = String(repo.name || 'repo').toUpperCase().split(/[-_.\s]+/).find(Boolean) || 'REPO';
  const size = Math.floor(Math.max(18, Math.min(34, (86 / displayWidth(word, 100)) * 100)));
  const label = fitDisplay(word, size, 88);
  return `<rect x="5" width="${CAN.w - 10}" height="8" rx="3" fill="#E9EEF0"/><rect y="6" width="${CAN.w}" height="${CAN.h - 12}" rx="7" fill="${color}"/><rect x="5" y="${CAN.h - 8}" width="${CAN.w - 10}" height="8" rx="3" fill="#AEBBC0"/><rect x="6" y="12" width="7" height="${CAN.h - 26}" rx="3.5" fill="#FFFFFF" fill-opacity=".45"/><g transform="translate(${px(CAN.w / 2 + 3 + size * 0.36)} ${CAN.h - 13}) rotate(-90)">${plateText(0, 0, label, 'd', `font-size="${size}" fill="${ink}"`)}</g>`;
}

/** Breaks text into at most `max` lines of `chars` characters. */
function lines(text, chars, max) {
  const out = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = out.length - 1;
    if (last >= 0 && out[last].length + word.length < chars) out[last] += ` ${word}`;
    else if (out.length === max) { out[last] = `${out[last].slice(0, chars - 3)}...`; break; } else out.push(word.slice(0, chars));
  }
  return out;
}

/** A street vending machine stocked with repositories. The best seller drops every lap. */
export function renderVending(data, theme, options = {}) {
  const own = ownTheme(OWN, theme, options);
  const c = inks(own);
  const repos = (Array.isArray(data?.repos) ? data.repos : []).filter((r) => r && !r.isPrivate).slice(0, SLOTS);
  const n = repos.length;
  const browse = Math.max(1, n) * PICK;
  const loop = px(browse + 4.4);
  const at = (s) => (s / loop) * 100;
  // Most starred; ties keep the order the card was given.
  const best = repos.reduce((b, r, i) => ((r.stargazerCount || 0) > (repos[b]?.stargazerCount || 0) ? i : b), 0);
  const slotX = (i) => M.x + 34 + (i % 4) * 92;
  const slotY = (i) => M.y + 66 + Math.floor(i / 4) * 142;

  let css = '';
  const cans = repos.map((repo, i) => {
    const t = i * PICK;
    css += `.vm-k${i}{animation:vm-k${i} ${loop}s step-end infinite}${keyframes(`vm-k${i}`, [[0, `opacity:${i ? 0 : 1}`], [at(t), 'opacity:1'], [at(t + PICK), 'opacity:0'], ...(i === best ? [[at(browse), 'opacity:1'], [at(browse + 0.15), 'opacity:0'], [at(browse + 0.3), 'opacity:1'], [at(browse + 0.45), 'opacity:0'], [at(browse + 0.6), 'opacity:1'], [at(loop - 0.1), 'opacity:0']] : [])])}`;
    const drop = i === best ? ' class="vm-drop"' : '';
    return `<g transform="translate(${slotX(i)} ${slotY(i)})"><g${drop}>${can(repo)}</g></g>`;
  }).join('');
  const lights = repos.map((_, i) => `<g class="vm-k${i}"${i === best ? '' : ' opacity="0"'}><rect x="${slotX(i) - 8}" y="${slotY(i) - 8}" width="${CAN.w + 16}" height="${CAN.h + 14}" rx="10" stroke="#FFE45C" stroke-width="6" fill="none"/><rect x="${slotX(i) + 8}" y="${slotY(i) + CAN.h + 9}" width="${CAN.w - 16}" height="13" rx="4" fill="${c.hot}"/></g>`).join('');
  const buttons = Array.from({ length: SLOTS }, (_, i) => `<rect x="${slotX(i) + 8}" y="${slotY(i) + CAN.h + 9}" width="${CAN.w - 16}" height="13" rx="4" fill="#F4F7F7" stroke="#14252B" stroke-width="2.5"/>${i >= n ? `<g transform="translate(${slotX(i)} ${slotY(i)})"><rect y="6" width="${CAN.w}" height="${CAN.h - 12}" rx="7" stroke="#2F4E57" stroke-width="3" stroke-dasharray="7 7" fill="none"/></g>` : ''}`).join('');

  // The panel beside the machine shows whichever can the selector is on.
  const x0 = 500;
  const panel = repos.map((repo, i) => {
    const name = String(repo.name || 'repo').toUpperCase();
    const size = Math.round(Math.min(64, Math.max(30, (300 / displayWidth(name, 100)) * 100)));
    const stars = Number(repo.stargazerCount) || 0;
    const words = String(repo.description || '').trim();
    const note = [repo.primaryLanguage?.name || 'No language', `${count(stars)} ${stars === 1 ? 'star' : 'stars'}`];
    return `<g class="vm-k${i}"${i === best ? '' : ' opacity="0"'}>${plateText(x0, 176, `NO. ${i + 1}`, 'd hot', 'font-size="30"')}${plateText(x0 - 1, 176 + size * 0.92, fitDisplay(name, size, 304), 'd ink', `font-size="${size}"`)}${note.map((line, k) => plateText(x0, px(206 + size * 0.92 + k * 26), fitMonoText(line, 19, 304), 'm ink', 'font-size="19"')).join('')}${lines(words, 27, 4).map((line, k) => plateText(x0, px(206 + size * 0.92 + 58 + k * 22), line, 'm mut', 'font-size="16"')).join('')}</g>`;
  }).join('');

  const fall = M.y + 384 - slotY(best);
  css += `
.vm-drop{animation:vm-drop ${loop}s linear infinite}${keyframes('vm-drop', [[0, 'transform:none;opacity:1'], [at(browse + 0.75), 'transform:none;opacity:1'], [at(browse + 0.95), 'transform:translateY(-9px);opacity:1'], [at(browse + 1.35), `transform:translateY(${fall}px);opacity:1`], [at(browse + 1.36), `transform:translateY(${fall}px);opacity:0`], [at(loop - 0.6), 'transform:translateY(-40px);opacity:0'], [at(loop - 0.3), 'transform:translateY(0);opacity:1'], [100, 'transform:none;opacity:1']])}
.vm-out{animation:vm-out ${loop}s linear infinite}${keyframes('vm-out', [[0, 'transform:translate(-40px,-70px);opacity:0'], [at(browse + 1.35), 'transform:translate(-40px,-70px);opacity:0'], [at(browse + 1.36), 'transform:translate(-40px,-70px);opacity:1'], [at(browse + 1.55), 'transform:translate(0,0);opacity:1'], [at(browse + 1.68), 'transform:translate(8px,-9px);opacity:1'], [at(browse + 1.82), 'transform:translate(12px,0);opacity:1'], [at(loop - 0.5), 'transform:translate(12px,0);opacity:1'], [at(loop - 0.3), 'transform:translate(12px,0);opacity:0'], [100, 'transform:translate(-40px,-70px);opacity:0']])}
.vm-all{animation:vm-all ${loop}s linear infinite}${keyframes('vm-all', [[0, 'transform:none'], [at(browse + 1.34), 'transform:none'], [at(browse + 1.4), 'transform:translate(6px,3px)'], [at(browse + 1.47), 'transform:translate(-5px,-2px)'], [at(browse + 1.54), 'transform:translate(3px,1px)'], [at(browse + 1.62), 'transform:none'], [100, 'transform:none']])}
.vm-thx{animation:vm-thx ${loop}s linear infinite}${keyframes('vm-thx', [[0, 'opacity:0;transform:scale(.6)'], [at(browse + 1.4), 'opacity:0;transform:scale(.6)'], [at(browse + 1.58), 'opacity:1;transform:scale(1.1)'], [at(browse + 1.72), 'opacity:1;transform:scale(1)'], [at(loop - 0.4), 'opacity:1;transform:scale(1)'], [at(loop - 0.2), 'opacity:0;transform:scale(.9)'], [100, 'opacity:0;transform:scale(.6)']])}
.vm-thx{transform-box:fill-box;transform-origin:0 50%}
.vm-tube{animation:vm-tube 4.1s step-end infinite}@keyframes vm-tube{0%{opacity:1}61%{opacity:.8}63%{opacity:1}66%{opacity:.74}67%{opacity:1}}`;

  const owner = options.name || data?.name || options.username || 'Developer';
  const body = `
    <rect y="466" width="${W}" height="34" fill="${mixColor(c.bg, c.text, 0.22)}"/>
    <g class="vm-all">
      <rect x="${M.x + 14}" y="${M.y + M.h - 10}" width="40" height="16" fill="#14252B"/><rect x="${M.x + M.w - 54}" y="${M.y + M.h - 10}" width="40" height="16" fill="#14252B"/>
      <rect x="${M.x}" y="${M.y}" width="${M.w}" height="${M.h}" rx="16" fill="${c.hot}" stroke="#14252B" stroke-width="6"/>
      <rect x="${M.x + 18}" y="${M.y + 50}" width="${M.w - 36}" height="300" rx="8" fill="#14252B"/><rect class="vm-tube" x="${M.x + 24}" y="${M.y + 56}" width="${M.w - 48}" height="288" rx="5" fill="#F3FBF4"/>
      ${plateText(M.x + 24, M.y + 39, fitDisplay(String(owner).toUpperCase(), 32, 210), 'd', `font-size="32" fill="${inkOn(c.hot)}"`)}${plateText(M.x + M.w - 24, M.y + 36, 'COLD REPOS', 'm', `font-size="17" text-anchor="end" fill="${inkOn(c.hot)}"`)}
      ${[0, 1].map((r) => `<rect x="${M.x + 24}" y="${M.y + 66 + CAN.h + r * 142}" width="${M.w - 48}" height="6" fill="#B9CFCF"/>`).join('')}
      ${buttons}${cans}${lights}
      <rect x="${M.x + 84}" y="${M.y + 366}" width="256" height="66" rx="8" fill="#14252B"/>
      ${n ? `<clipPath id="vm-chute"><rect x="${M.x + 90}" y="${M.y + 368}" width="244" height="62"/></clipPath><g clip-path="url(#vm-chute)"><g class="vm-out"><g transform="translate(${M.x + 264} ${M.y + 366}) rotate(90)">${can(repos[best])}</g></g></g>` : ''}
      <path d="M${M.x + 84} ${M.y + 374}H${M.x + 340}" stroke="#5E757C" stroke-width="5"/>
      <rect x="${M.x + 364}" y="${M.y + 372}" width="34" height="50" rx="5" fill="#F4F7F7" stroke="#14252B" stroke-width="4"/><path d="M${M.x + 381} ${M.y + 382}v20" stroke="#14252B" stroke-width="5"/>
    </g>
    ${n ? `${plateText(x0, 84, 'In the machine', 'm mut', 'font-size="18"')}${plateText(x0, 120, `${n} FLAVOUR${n === 1 ? '' : 'S'}`, 'd ink', 'font-size="40"')}${panel}
    <g class="vm-thx"><rect x="${x0}" y="404" width="${px(displayWidth('TOP PICK', 44) + 32)}" height="60" fill="${c.hot}"/>${plateText(x0 + 16, 449, 'TOP PICK', 'd', `font-size="44" fill="${inkOn(c.hot)}"`)}</g>` : `${plateText(x0, 120, 'SOLD OUT', 'd ink', 'font-size="72"')}${plateText(x0, 156, 'Restock with a public repo.', 'm mut', 'font-size="16"')}`}`;
  return plate({ width: W, height: H, theme: own, css, body, title: `A vending machine of repositories: ${repos.map((r) => r.name).join(', ') || 'sold out'}` });
}
