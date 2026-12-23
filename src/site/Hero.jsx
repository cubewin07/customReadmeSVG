import { useEffect, useState } from 'react';
import { displayWidth } from '../svg/plate.js';
import { SCENES, cardPath, defaultsFor, embedCode } from './catalog.js';
import { useCopy, useMedia } from './hooks.js';
import Nav from './Nav.jsx';

const DWELL_MS = 11000;
const step = (i, by) => (i + by + SCENES.length) % SCENES.length;

/** Whichever of the two text colours has more contrast on `hex`, by the WCAG formula. */
function textOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? '#1D1030' : '#FFFFFF';
}

/** The visitor's own year, one scene at a time. The page takes each scene's colour, and only turns once the next card has loaded. */
export default function Hero({ account, baseUrl, onChangeUser, onCustomize }) {
  const user = account.login;
  const [wanted, setWanted] = useState(0);
  const [shown, setShown] = useState({ index: 0, src: null });
  const [failed, setFailed] = useState(null);
  const [playing, setPlaying] = useState(true);
  const [copied, copy] = useCopy();
  const [pasting, setPasting] = useState(false);
  const still = useMedia('(prefers-reduced-motion: reduce)');

  const srcOf = (i) => `${baseUrl}${cardPath(user, SCENES[i].card, { layout: SCENES[i].layout, ...defaultsFor(SCENES[i].card) })}`;
  const next = srcOf(wanted);
  const settled = shown.src === next;
  const running = playing && !still;
  const scene = SCENES[shown.index];
  const alt = `${user}'s GitHub as ${scene.as}`;

  useEffect(() => {
    if (!running || (!settled && failed !== next)) return undefined;
    const t = setTimeout(() => { if (!document.hidden) setWanted((i) => step(i, 1)); }, DWELL_MS);
    return () => clearTimeout(t);
  }, [running, settled, failed, next]);

  const go = (i) => { setPlaying(false); setWanted(i); };
  const widest = Math.max(3.4, ...[`@${user}`, ...`as ${scene.as}`.split(' ')].map((word) => displayWidth(word.toUpperCase(), 1)));

  return (
    <header className="hero" id="top" style={{ '--flood': scene.bg, '--on': textOn(scene.bg) }}>
      <Nav />

      <div className="hero-stage">
        <div className="hero-text">
          <h1 style={{ '--em': widest }}>
            <span className="handle">@{user}</span>
            <span className="hero-as">as {scene.as}</span>
          </h1>
          <p className="hero-line">{scene.line}</p>
          <div className="hero-cta">
            <button type="button" className="btn btn-fill" onClick={() => { copy(embedCode(shown.src || next, alt).markdown); setPasting(true); }}>{copied ? 'Copied' : 'Copy Markdown'}</button>
            <button type="button" className="btn btn-line" onClick={() => onCustomize(scene.card, scene.layout)}>Customize</button>
          </div>
          <p className="hero-hint">
            {pasting
              ? <>Now paste it into <code>README.md</code> in <a href={`https://github.com/${user}/${user}`} target="_blank" rel="noreferrer">{user}/{user}</a>, the repository GitHub shows on your profile.</>
              : <>Not you? <button type="button" onClick={onChangeUser}>Change username</button></>}
          </p>
        </div>

        <div className="hero-card" aria-busy={!settled && failed !== next}>
          {shown.src && <img key={shown.src} src={shown.src} alt={alt} />}
          {failed === next && <p className="hero-error">This card did not load. Pick another scene below, or try again in a minute.</p>}
          {!settled && <img className="preload" key={next} src={next} alt="" onLoad={() => setShown({ index: wanted, src: next })} onError={() => setFailed(next)} />}
        </div>
      </div>

      <div className="reel">
        <div className="reel-keys">
          <button type="button" onClick={() => go(step(wanted, -1))}>Previous</button>
          {!still && <button type="button" onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>}
          <button type="button" onClick={() => go(step(wanted, 1))}>Next</button>
        </div>
        <div className="reel-strip" role="group" aria-label="Choose a scene">
          {SCENES.map((s, i) => (
            <button key={`${s.card}-${s.layout}`} type="button" aria-label={s.as} aria-pressed={i === wanted} title={s.as} style={{ background: s.bg }} onClick={() => go(i)} />
          ))}
        </div>
      </div>
    </header>
  );
}
