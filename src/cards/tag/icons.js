import { displayWidth, plateText } from '../../svg/plate.js';
import { px } from '../variants.js';

/**
 * Small animated pictures for tags, drawn around 0,0 inside a 92-unit square.
 * `k` is the ink, `a` the highlight and `s` the surface behind the picture. Every one rests in a finished pose.
 */
const ICONS = {
  mail: ({ k, a, s }) => ({
    css: `.tg-letter{animation:tg-letter 5s ease-in-out infinite}@keyframes tg-letter{0%,18%,78%,100%{transform:translateY(20px)}34%,62%{transform:translateY(-6px)}}
.tg-flap{transform:scaleY(-1);transform-origin:0 -14px;animation:tg-flap 5s ease-in-out infinite}@keyframes tg-flap{0%,8%,88%,100%{transform:scaleY(1)}18%,78%{transform:scaleY(-1)}}`,
    body: `<path class="tg-flap" d="M-42 -14L0 16L42 -14z" fill="${k}" stroke="${s}" stroke-width="4" stroke-linejoin="round"/><g class="tg-letter"><rect x="-31" y="-32" width="62" height="50" rx="3" fill="${a}"/><path d="M-20 -19H20M-20 -7H6" stroke="${s}" stroke-width="6" stroke-linecap="round"/></g><path d="M-42 -14L0 14L42 -14V34a5 5 0 0 1 -5 5H-37a5 5 0 0 1 -5 -5z" fill="${k}" stroke="${s}" stroke-width="4" stroke-linejoin="round"/>`,
  }),
  pin: ({ k, a, s }) => ({
    css: `.tg-pin{animation:tg-pin 3.4s cubic-bezier(.5,0,.5,1) infinite}@keyframes tg-pin{0%,52%,100%{transform:none}64%{transform:translateY(-15px)}76%{transform:none}84%{transform:translateY(-5px)}92%{transform:none}}
.tg-ring{transform-origin:0 34px;animation:tg-ring 3.4s ease-out infinite}@keyframes tg-ring{0%,74%{transform:scale(.3);opacity:0}76%{transform:scale(.4);opacity:1}100%{transform:scale(1.25);opacity:0}}`,
    body: `<ellipse cy="34" rx="25" ry="8" fill="${k}" fill-opacity=".3"/><ellipse class="tg-ring" cy="34" rx="36" ry="11" stroke="${k}" stroke-width="4"/><g class="tg-pin"><path d="M0 35C-9 17 -29 6 -29 -14a29 29 0 0 1 58 0C29 6 9 17 0 35z" fill="${k}"/><circle cy="-14" r="13" fill="${a}"/><circle cx="-4" cy="-18" r="4" fill="${s}"/></g>`,
  }),
  flask: ({ k, a, s }) => ({
    css: `${[0, 1, 2].map((i) => `.tg-b${i}{animation:tg-bub 2.4s ease-in ${-i * 0.8}s infinite}`).join('')}@keyframes tg-bub{0%{transform:translateY(8px);opacity:0}20%{opacity:1}80%{opacity:1}100%{transform:translateY(-34px);opacity:0}}
.tg-slosh{animation:tg-slosh 2.4s ease-in-out infinite alternate}@keyframes tg-slosh{from{transform:translateX(-9px)}to{transform:translateX(9px)}}`,
    defs: '<clipPath id="tg-glass"><path d="M-10 -34V-10L-33 28a6 6 0 0 0 5 9H28a6 6 0 0 0 5 -9L10 -10V-34z"/></clipPath>',
    body: `<g clip-path="url(#tg-glass)"><rect x="-40" y="-42" width="80" height="84" fill="${s}"/><path class="tg-slosh" d="M-60 9q15 -9 30 0t30 0t30 0t30 0V44H-60z" fill="${a}"/>${[[-9, 24, 5], [8, 26, 4], [0, 20, 6]].map(([x, y, r], i) => `<circle class="tg-b${i}" cx="${x}" cy="${y}" r="${r}" fill="${k}"/>`).join('')}</g><path d="M-10 -34V-10L-33 28a6 6 0 0 0 5 9H28a6 6 0 0 0 5 -9L10 -10V-34M-17 -36H17" stroke="${k}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
  }),
  bolt: ({ k, a }) => ({
    css: '.tg-bolt{animation:tg-bolt 3s linear infinite}@keyframes tg-bolt{0%,58%,64%,72%,100%{opacity:1}61%,68%{opacity:.25}}.tg-rays{transform-origin:0 0;animation:tg-rays 3s ease-out infinite}@keyframes tg-rays{0%,64%{transform:scale(1)}72%{transform:scale(1.16)}100%{transform:scale(1)}}',
    body: `<path class="tg-rays" d="${Array.from({ length: 8 }, (_, i) => { const t = (i / 8) * Math.PI * 2 + 0.39; return `M${px(33 * Math.cos(t))} ${px(33 * Math.sin(t))}L${px(41 * Math.cos(t))} ${px(41 * Math.sin(t))}`; }).join('')}" stroke="${a}" stroke-width="7" stroke-linecap="round"/><path class="tg-bolt" d="M7 -40L-22 7H-3L-8 40L22 -9H3z" fill="${k}" stroke="${k}" stroke-width="4" stroke-linejoin="round"/>`,
  }),
  work: ({ k, a, s }) => ({
    css: '.tg-case{transform-origin:0 34px;animation:tg-case 3.6s ease-in-out infinite}@keyframes tg-case{0%,60%,100%{transform:none}68%{transform:rotate(-7deg)}76%{transform:rotate(6deg)}84%{transform:rotate(-3deg)}92%{transform:none}}',
    body: `<g class="tg-case"><path d="M-14 -20V-29a6 6 0 0 1 6 -6H8a6 6 0 0 1 6 6V-20" stroke="${k}" stroke-width="7"/><rect x="-41" y="-21" width="82" height="56" rx="8" fill="${k}"/><path d="M-41 3Q0 20 41 3" stroke="${s}" stroke-width="5"/><rect x="-8" y="3" width="16" height="17" rx="3" fill="${a}" stroke="${s}" stroke-width="4"/></g>`,
  }),
  school: ({ k, a, s }) => ({
    css: '.tg-tassel{transform-origin:31px -9px;animation:tg-tassel 1.9s ease-in-out infinite alternate}@keyframes tg-tassel{from{transform:rotate(-15deg)}to{transform:rotate(15deg)}}',
    body: `<path d="M-23 -4V20Q0 36 23 20V-4z" fill="${k}"/><path d="M0 -33L45 -11L0 11L-45 -11z" fill="${k}" stroke="${s}" stroke-width="4" stroke-linejoin="round"/><g class="tg-tassel"><path d="M31 -9V17" stroke="${a}" stroke-width="5"/><path d="M25 16H37L40 34H22z" fill="${a}"/></g>`,
  }),
  globe: ({ k, a }) => ({
    defs: '<clipPath id="tg-orb"><circle r="35"/></clipPath>',
    css: '.tg-turn{animation:tg-turn 4s linear infinite}@keyframes tg-turn{from{transform:translateX(0)}to{transform:translateX(35px)}}',
    body: `<circle r="37" fill="${a}"/><g clip-path="url(#tg-orb)"><path class="tg-turn" d="${[-3, -2, -1, 0, 1, 2].map((i) => `M${i * 35} -38Q${i * 35 + 17} 0 ${i * 35} 38`).join('')}" stroke="${k}" stroke-width="5"/></g><path d="M-33 -14H33M-33 14H33" stroke="${k}" stroke-width="5"/><circle r="37" stroke="${k}" stroke-width="7"/>`,
  }),
  chat: ({ k, a }) => ({
    css: `${[0, 1, 2].map((i) => `.tg-d${i}{animation:tg-dot 1.5s ease-in-out ${i * 0.18}s infinite}`).join('')}@keyframes tg-dot{0%,60%,100%{transform:none}30%{transform:translateY(-10px)}}`,
    body: `<path d="M-33 -33H33a9 9 0 0 1 9 9V13a9 9 0 0 1 -9 9H-6L-23 39V22H-33a9 9 0 0 1 -9 -9V-24a9 9 0 0 1 9 -9z" fill="${k}"/>${[-20, 0, 20].map((x, i) => `<circle class="tg-d${i}" cx="${x}" cy="-4" r="7" fill="${a}"/>`).join('')}`,
  }),
  code: ({ k, a, s }) => ({
    css: '.tg-caret{animation:tg-caret 1.1s step-end infinite}@keyframes tg-caret{0%{opacity:1}50%{opacity:0}}',
    body: `<rect x="-42" y="-34" width="84" height="68" rx="9" fill="${k}"/><path d="M-27 -13L-11 2L-27 17" stroke="${s}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><rect class="tg-caret" x="0" y="11" width="27" height="8" rx="2" fill="${a}"/>`,
  }),
  star: ({ k, a }) => ({
    css: '.tg-star{animation:tg-star 4.5s ease-in-out infinite}@keyframes tg-star{0%,55%{transform:none}80%,100%{transform:rotate(72deg)}}.tg-glint{transform-origin:31px -29px;animation:tg-glint 4.5s ease-in-out infinite}@keyframes tg-glint{0%,60%,100%{transform:none}76%{transform:scale(1.7)}}',
    body: `<path class="tg-star" d="${Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 17 : 38; const t = (i / 10) * Math.PI * 2 - Math.PI / 2; return `${i ? 'L' : 'M'}${px(r * Math.cos(t))} ${px(r * Math.sin(t))}`; }).join('')}z" fill="${k}" stroke="${k}" stroke-width="5" stroke-linejoin="round"/><path class="tg-glint" d="M31 -41L34 -32L43 -29L34 -26L31 -17L28 -26L19 -29L28 -32z" fill="${a}"/>`,
  }),
  heart: ({ k, a }) => ({
    css: '.tg-heart{animation:tg-heart 1.6s ease-in-out infinite}@keyframes tg-heart{0%,40%,100%{transform:none}12%{transform:scale(1.13)}22%{transform:scale(.98)}30%{transform:scale(1.07)}}',
    body: `<g class="tg-heart"><path d="M0 36C-60 -2 -38 -36 -18 -34C-8 -33 -2 -27 0 -20C2 -27 8 -33 18 -34C38 -36 60 -2 0 36z" fill="${k}"/><path d="M-27 -10Q-26 -20 -17 -22" stroke="${a}" stroke-width="7" stroke-linecap="round"/></g>`,
  }),
  cup: ({ k, a }) => ({
    css: `${[0, 1].map((i) => `.tg-st${i}{animation:tg-steam 2.6s ease-in-out ${-i * 1.3}s infinite}`).join('')}@keyframes tg-steam{0%{transform:translateY(7px);opacity:0}45%{opacity:1}100%{transform:translateY(-7px);opacity:0}}`,
    body: `<path d="M-33 -8H23V15a21 21 0 0 1 -21 21H-12a21 21 0 0 1 -21 -21z" fill="${k}"/><path d="M23 -2h6a11 11 0 0 1 0 22h-7" stroke="${k}" stroke-width="7"/>${[-16, 5].map((x, i) => `<path class="tg-st${i}" d="M${x} -16q-7 -6 0 -12t0 -12" stroke="${a}" stroke-width="6" stroke-linecap="round"/>`).join('')}`,
  }),
  open: ({ k, a }) => ({
    css: `${[0, 1].map((i) => `.tg-p${i}{animation:tg-ping 2.8s ease-out ${-i * 1.4}s infinite}`).join('')}@keyframes tg-ping{0%{transform:scale(.5);opacity:1}100%{transform:scale(1.7);opacity:0}}`,
    body: `${[0, 1].map((i) => `<circle class="tg-p${i}" r="25" stroke="${k}" stroke-width="4"/>`).join('')}<circle r="19" fill="${a}" stroke="${k}" stroke-width="7"/>`,
  }),
};

export const ICON_NAMES = Object.keys(ICONS);

/** A named picture, or else the first few characters of `icon` themselves: an emoji, or initials such as "in". */
export function drawIcon(icon, colors) {
  if (Object.hasOwn(ICONS, icon)) return { css: '', defs: '', ...ICONS[icon](colors) };
  const css = '.tg-mark{animation:tg-mark 3.6s ease-in-out infinite}@keyframes tg-mark{0%,60%,100%{transform:none}68%{transform:rotate(-9deg)}77%{transform:rotate(8deg)}86%{transform:rotate(-3deg)}}';
  const letters = [...new Intl.Segmenter().segment(icon)].slice(0, 3).map((part) => part.segment);
  const plain = letters.every((l) => /^[!-~]$/.test(l));
  const mark = plain ? letters.join('') : letters[0];
  const size = plain ? Math.min(74, Math.floor(80 / displayWidth(mark, 1))) : 62;
  return { css, defs: '', body: `<g class="tg-mark">${plateText(0, px(size * (plain ? 0.4 : 0.35)), mark, 'd', `font-size="${size}" text-anchor="middle" fill="${colors.k}"`)}</g>` };
}
