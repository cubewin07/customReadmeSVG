import { useState } from 'react';
import Hero from './site/Hero.jsx';
import Gallery from './site/Gallery.jsx';
import Studio from './site/Studio.jsx';
import { cleanUsername, getBaseUrl, useDebounced } from './site/hooks.js';
import './App.css';

const DEFAULT_USER = 'cubewin07';

export default function App() {
  const [username, setUsername] = useState(DEFAULT_USER);
  const [selection, setSelection] = useState({ id: 'pulse', variant: undefined });
  const user = useDebounced(cleanUsername(username) || DEFAULT_USER, 550);
  const baseUrl = getBaseUrl();

  const select = (id, variant) => setSelection({ id, variant });
  const pickFromGallery = (id, variant) => {
    select(id, variant);
    document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <a className="skip" href="#studio">Skip to the studio</a>
      <Hero username={username} onUsername={setUsername} user={user} baseUrl={baseUrl} />
      <main>
        <Gallery user={user} baseUrl={baseUrl} onPick={pickFromGallery} />
        <Studio user={user} baseUrl={baseUrl} selection={selection} onSelect={select} />
      </main>
      <footer className="footer">
        <p className="footer-mark" aria-hidden="true">readme.svg</p>
        <p>Cards read public GitHub data and refresh about once an hour.</p>
      </footer>
    </>
  );
}
