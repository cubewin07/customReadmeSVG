import { useState } from 'react';
import Hero from './site/Hero.jsx';
import Wall from './site/Wall.jsx';
import Studio from './site/Studio.jsx';
import { SCENES } from './site/catalog.js';
import { cleanUsername, getBaseUrl, useDebounced } from './site/hooks.js';
import './App.css';

const DEFAULT_USER = 'cubewin07';

export default function App() {
  const [username, setUsername] = useState(DEFAULT_USER);
  const [selection, setSelection] = useState({ id: SCENES[0].card, variant: SCENES[0].layout });
  const user = useDebounced(cleanUsername(username) || DEFAULT_USER, 550);
  const baseUrl = getBaseUrl();

  const select = (id, variant) => setSelection({ id, variant });
  const customize = (id, variant) => {
    select(id, variant);
    document.getElementById('studio')?.scrollIntoView({ block: 'start' });
  };

  return (
    <>
      <a className="skip" href="#studio">Skip to the studio</a>
      <Hero username={username} onUsername={setUsername} user={user} baseUrl={baseUrl} onCustomize={customize} />
      <main>
        <Wall user={user} baseUrl={baseUrl} onPick={customize} />
        <Studio user={user} baseUrl={baseUrl} selection={selection} onSelect={select} />
      </main>
      <footer className="footer">
        <p>Cards are drawn from public GitHub data and refresh about once an hour.</p>
        <a href="https://github.com/cubewin07/customReadmeSVG">Source on GitHub</a>
      </footer>
    </>
  );
}
