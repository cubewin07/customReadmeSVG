import { useState } from 'react';
import { displayWidth } from '../svg/plate.js';
import Nav from './Nav.jsx';
import { cleanUsername } from './hooks.js';

const UNLIT = 'yourname';

/** The first screen: an unlit neon sign that is also the username field. */
export default function Gate({ name, status, onSubmit }) {
  const [typed, setTyped] = useState(name);
  const [blank, setBlank] = useState(false);
  const checking = status === 'checking';
  const shown = typed || UNLIT;

  const says = blank ? 'Type your username first.'
    : checking ? 'Reading your last 12 months on GitHub.'
      : status === 'missing' && typed === name ? `GitHub has no account called ${name}. Check the spelling.`
        : status === 'down' ? 'GitHub did not answer. Wait a minute, then try again.'
          : 'Public data only. No sign-in.';

  const submit = (e) => {
    e.preventDefault();
    const user = cleanUsername(typed);
    setBlank(!user);
    if (!user) return document.getElementById('who').focus();
    setTyped(user);
    return onSubmit(user);
  };

  return (
    <header className="gate" id="top">
      <Nav />
      <form className={`gate-form ${checking ? 'is-checking' : ''}`} onSubmit={submit} noValidate>
        <div className="gate-wall">
          <h1><label htmlFor="who">What’s your GitHub username?</label></h1>
          <div className={`sign ${typed ? 'is-lit' : ''}`} style={{ '--em': displayWidth(shown.toUpperCase(), 1) + 0.12 }}>
            <input
              id="who"
              value={typed}
              onChange={(e) => { setTyped(e.target.value.replace(/\s/g, '')); setBlank(false); }}
              placeholder={UNLIT}
              aria-describedby="who-says"
              aria-invalid={blank || status === 'missing'}
              readOnly={checking}
              autoFocus={!window.location.hash}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
            />
            <span className="sign-wet" key={shown.length} aria-hidden="true">{shown}</span>
          </div>
        </div>
        <div className="gate-go">
          <button type="submit" className="btn btn-signal" disabled={checking}>{checking ? 'Drawing your cards' : 'Show my cards'}</button>
          <p id="who-says" role="status">{says}</p>
        </div>
      </form>
    </header>
  );
}
