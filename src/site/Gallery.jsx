import { useState } from 'react';
import CardImage from './CardImage.jsx';
import { CARDS, CATEGORIES, cardPath } from './catalog.js';
import { reveal } from './hooks.js';

export default function Gallery({ user, baseUrl, onPick }) {
  const [filter, setFilter] = useState('all');
  const tabs = [{ id: 'all', name: 'All', count: CARDS.length }, ...CATEGORIES.map((c) => ({
    ...c, count: CARDS.filter((card) => card.category === c.id).length,
  }))];
  const visible = filter === 'all' ? CARDS : CARDS.filter((c) => c.category === filter);
  const active = CATEGORIES.find((c) => c.id === filter);

  return (
    <section className="gallery" id="gallery" aria-labelledby="gallery-title">
      <div className="section-head" ref={reveal}>
        <h2 id="gallery-title" className="section-title">Every card,<br />live for @{user}</h2>
        <p className="section-note">
          {active ? active.blurb : 'Pick one to open it in the studio, where you choose its design, theme and colors.'}
        </p>
      </div>

      <div className="filters" role="group" aria-label="Filter cards by category">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className="filter"
            aria-pressed={filter === t.id}
            onClick={() => setFilter(t.id)}
          >
            {t.name}<span className="filter-count">{t.count}</span>
          </button>
        ))}
      </div>

      <ul className="tiles" key={filter}>
        {visible.map((card, i) => {
          const first = card.variants?.[0]?.id;
          const src = `${baseUrl}${cardPath(user, card.id, first ? { layout: first } : {})}`;
          const designs = card.variants?.length || 1;
          return (
            <li key={card.id} className={`tile ${card.wide ? 'tile-wide' : ''}`} style={{ '--i': i }} ref={reveal}>
              <button type="button" className="tile-btn" onClick={() => onPick(card.id, first)}>
                <span className="tile-stage">
                  <CardImage src={src} alt={`${card.name} card for @${user}`} />
                </span>
                <span className="tile-meta">
                  <span className="tile-name">
                    {card.name}
                    {card.isNew && <span className="badge">New</span>}
                  </span>
                  <span className="tile-blurb">{card.blurb}</span>
                  <span className="tile-foot">
                    <code>/{user}{card.route === '' ? '' : `/${card.id}`}</code>
                    <span>{designs} {designs === 1 ? 'design' : 'designs'}</span>
                    <span className="tile-go" aria-hidden="true">Customize</span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
