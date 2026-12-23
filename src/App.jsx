import { useMemo, useState } from 'react';
import Gate from './site/Gate.jsx';
import Hero from './site/Hero.jsx';
import Wall from './site/Wall.jsx';
import Studio from './site/Studio.jsx';
import { SCENES } from './site/catalog.js';
import { getBaseUrl, useAccount } from './site/hooks.js';
import './App.css';

/** Nobody's cards are shown until a visitor says whose to draw: first the question, then their own year. */
export default function App() {
  const baseUrl = useMemo(() => getBaseUrl(), []);
  const { name, status, account, lookUp, leave } = useAccount(baseUrl);
  const [selection, setSelection] = useState({ id: SCENES[0].card, variant: SCENES[0].layout });

  const select = (id, variant) => setSelection({ id, variant });
  const customize = (id, variant) => {
    select(id, variant);
    document.getElementById('studio').scrollIntoView();
  };
  const ask = () => {
    window.scrollTo({ top: 0 });
    document.getElementById('who')?.focus({ preventScroll: true });
  };

  return (
    <>
      <a className="skip" href="#wall">Skip to the designs</a>
      {account
        ? <Hero key={account.login} account={account} baseUrl={baseUrl} onChangeUser={leave} onCustomize={customize} />
        : <Gate name={name} status={status} onSubmit={lookUp} />}
      <main>
        <Wall account={account} baseUrl={baseUrl} onPick={customize} onAsk={ask} />
        <Studio account={account} baseUrl={baseUrl} selection={selection} onSelect={select} onAsk={ask} />
      </main>
      <footer className="footer">
        <p>Cards are drawn from public GitHub data and refresh about once an hour.</p>
        <a href="https://github.com/cubewin07/customReadmeSVG">Source on GitHub</a>
      </footer>
    </>
  );
}
