import CardImage from './CardImage.jsx';
import { CARD_COUNT, VARIANT_COUNT, THEMES, cardPath } from './catalog.js';

const MARQUEE = ['signature', 'pulse', 'stack', 'trace', 'rhythm', 'dossier'];
const HEADLINE = 'CARDS FOR';

export default function Hero({ username, onUsername, user, baseUrl }) {
  const plates = MARQUEE.map((id) => ({ id, src: `${baseUrl}${cardPath(user, id)}` }));
  return (
    <header className="hero">
      <nav className="nav" aria-label="Primary">
        <a className="brand" href="#top">readme<span>.svg</span></a>
        <div className="nav-links">
          <a href="#gallery">Cards</a>
          <a href="#studio">Studio</a>
        </div>
      </nav>

      <div className="hero-body" id="top">
        <p className="eyebrow">
          {CARD_COUNT} cards / {VARIANT_COUNT} designs / {THEMES.length - 1} themes
        </p>
        <h1 className="hero-title">
          <span className="sr-only">Cards for your GitHub profile</span>
          <span className="hero-line" aria-hidden="true">
            {HEADLINE.split('').map((ch, i) => (
              <span key={i} className="hero-char" style={{ '--i': i }}>{ch === ' ' ? ' ' : ch}</span>
            ))}
          </span>
        </h1>
        <label className="hero-handle" data-value={username || 'username'}>
          <span className="hero-at" aria-hidden="true">@</span>
          <input
            value={username}
            onChange={(e) => onUsername(e.target.value)}
            aria-label="GitHub username"
            placeholder="username"
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            maxLength={39}
            size={1}
          />
        </label>
        <div className="hero-foot">
          <p className="hero-sub">
            Live SVG cards for your GitHub README, drawn on request from your real commits,
            languages, repos and the hours you code in. Type a username above to see theirs.
          </p>
          <div className="hero-cta">
            <a className="btn btn-signal" href="#studio">Build a card</a>
            <a className="btn btn-ghost" href="#gallery">Browse all {CARD_COUNT}</a>
          </div>
        </div>
      </div>

      <div className="marquee" aria-label={`Plate cards for @${user}`}>
        <div className="marquee-track">
          {[...plates, ...plates].map((p, i) => (
            <div className="marquee-item" key={`${p.id}-${i}`} aria-hidden={i >= plates.length}>
              <CardImage src={p.src} alt={i < plates.length ? `${p.id} plate for @${user}` : ''} eager={i < 3} />
            </div>
          ))}
        </div>
      </div>
    </header>
  );
}
