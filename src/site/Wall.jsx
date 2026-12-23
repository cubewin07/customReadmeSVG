import { useState } from 'react';
import CardImage from './CardImage.jsx';
import { SAMPLE_USER } from '../runtime/sample.js';
import { CATEGORIES, DESIGNS, SCENES, cardPath, defaultsFor, isScene } from './catalog.js';
import { useMedia } from './hooks.js';

const FILTERS = [
  { id: 'scenes', name: 'Illustrated', list: SCENES.map((s) => DESIGNS.find((d) => d.card === s.card && d.layout === s.layout)) },
  { id: 'everyday', name: 'Everyday', list: DESIGNS.filter((d) => !isScene(d.card, d.layout)) },
  ...CATEGORIES.map((c) => ({ id: c.id, name: c.name, list: DESIGNS.filter((d) => d.category === c.id) })),
];

/** Every design, hung edge to edge. Cards are dealt into columns so none of them moves as others load. */
export default function Wall({ account, baseUrl, onPick, onAsk }) {
  const user = account?.login || SAMPLE_USER;
  const [filter, setFilter] = useState('scenes');
  const wide = useMedia('(min-width: 1100px)');
  const medium = useMedia('(min-width: 680px)');
  const columns = wide ? 3 : medium ? 2 : 1;
  const { list } = FILTERS.find((f) => f.id === filter);
  const dealt = Array.from({ length: columns }, (_, c) => list.filter((__, i) => i % columns === c));

  return (
    <section className="wall" id="wall" aria-labelledby="wall-title">
      <div className="wall-head">
        <h2 id="wall-title">{DESIGNS.length} ways to show {account?.total ? `${account.total.toLocaleString('en-US')} contributions` : 'your year'}</h2>
        {!account && <p className="wall-note">These use a made-up account. <button type="button" onClick={onAsk}>Enter your username</button> and every card redraws with your numbers.</p>}
        <div className="filters" role="group" aria-label="Filter designs">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.name} <span>{f.list.length}</span></button>
          ))}
        </div>
      </div>
      <div className="wall-columns" key={`${filter}-${columns}`}>
        {dealt.map((column, c) => (
          <ul key={c}>
            {column.map((d) => (
              <li key={`${d.card}-${d.layout}`}>
                <button type="button" onClick={() => onPick(d.card, d.layout || undefined)}>
                  <CardImage src={`${baseUrl}${cardPath(user, d.card, { layout: d.layout, ...defaultsFor(d.card) })}`} alt="" />
                  <span className="wall-label"><b>{d.name}</b>{d.name !== d.cardName && <span>{d.cardName}</span>}<span className="wall-go">Customize</span></span>
                </button>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}
