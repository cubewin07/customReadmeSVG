import { useState } from 'react';
import { SAMPLE_USER } from '../runtime/sample.js';
import { themes } from '../svg/theme.js';
import { CARDS, CATEGORIES, LOCAL_TZ, THEMES, WIDTHS, cardPath, embedCode, getCardMeta, isScene } from './catalog.js';
import { useCopy } from './hooks.js';

const SNIPPETS = [
  { id: 'markdown', name: 'Markdown' },
  { id: 'html', name: 'HTML' },
  { id: 'url', name: 'URL' },
];

const LANG_COUNTS = ['4', '6', '8', '10', '12'];
const REPO_COUNTS = ['8', '16', '24', '36'];

export default function Studio({ account, baseUrl, selection, onSelect, onAsk }) {
  const user = account?.login || 'your-username';
  const [theme, setTheme] = useState('');
  const [accent, setAccent] = useState('');
  const [transparent, setTransparent] = useState(false);
  const [width, setWidth] = useState('');
  const [tz, setTz] = useState(LOCAL_TZ);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [langs, setLangs] = useState('8');
  const [repos, setRepos] = useState('16');
  const [frame, setFrame] = useState('light');
  const [snippet, setSnippet] = useState('markdown');
  const [copied, copy] = useCopy();
  const [shown, setShown] = useState(null);
  const [failed, setFailed] = useState(null);

  const meta = getCardMeta(selection.id);
  const variant = meta.variants ? (selection.variant || meta.variants[0].id) : '';
  const opts = new Set(meta.options || []);

  const params = {
    layout: variant,
    theme,
    accent: accent.replace('#', ''),
    bg: transparent ? 'transparent' : '',
    width: opts.has('width') ? width : '',
    tz: opts.has('tz') ? tz.trim() : '',
    name: opts.has('name') ? name.trim() : '',
    role: opts.has('role') ? role.trim() : '',
    status: opts.has('status') ? status.trim() : '',
    langs_count: opts.has('langs') && langs !== '8' ? langs : '',
    repos: opts.has('repos') && repos !== '16' ? repos : '',
  };
  const url = `${baseUrl}${cardPath(account?.login || SAMPLE_USER, meta.id, params)}`;
  const alt = `${user}'s ${meta.name} card`;
  const code = embedCode(`${baseUrl}${cardPath(user, meta.id, params)}`, alt)[snippet];

  const loading = shown !== url && failed !== url;

  const pickCard = (id) => {
    const next = getCardMeta(id);
    onSelect(id, next.variants?.[0]?.id);
  };

  const download = async () => {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = href;
      a.download = `${user}-${meta.id}${variant ? `-${variant}` : ''}.svg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(href);
    } catch (e) {
      console.error('Failed to download SVG:', e);
    }
  };

  return (
    <section className="studio" id="studio" aria-labelledby="studio-title">
      <div className="studio-head">
        <h2 id="studio-title">Make it yours</h2>
        <p>{account ? 'Pick a card, change how it looks, then copy the code into your README.' : 'Pick a card and change how it looks. Add your username to get the code for it.'}</p>
      </div>

      <div className="studio-grid">
        <div className="controls">
          <fieldset className="field">
            <legend>Card</legend>
            {CATEGORIES.map((cat) => (
              <div className="card-group" key={cat.id}>
                <span className="card-group-name">{cat.name}</span>
                <div className="chips">
                  {CARDS.filter((c) => c.category === cat.id).map((c) => (
                    <button key={c.id} type="button" className="chip" aria-pressed={c.id === meta.id} onClick={() => pickCard(c.id)}>
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </fieldset>

          {meta.variants && (
            <fieldset className="field">
              <legend>Design</legend>
              {[['Illustrated', true], ['Everyday', false]].map(([label, scene]) => {
                const list = meta.variants.filter((v) => isScene(meta.id, v.id) === scene);
                return list.length > 0 && (
                  <div className="card-group" key={label}>
                    <span className="card-group-name">{label}</span>
                    <div className="chips">
                      {list.map((v) => (
                        <button key={v.id} type="button" className="chip" aria-pressed={v.id === variant} onClick={() => onSelect(meta.id, v.id)}>{v.name}</button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </fieldset>
          )}

          <fieldset className="field">
            <legend>Theme</legend>
            <div className="swatches">
              {THEMES.map((t) => {
                const pal = themes[t.id];
                return (
                  <button
                    key={t.id || 'default'}
                    type="button"
                    className="swatch"
                    aria-pressed={theme === t.id}
                    title={t.name}
                    onClick={() => setTheme(t.id)}
                    style={pal ? { '--sw-bg': pal.bg, '--sw-fg': pal.accent, '--sw-tx': pal.text } : undefined}
                  >
                    <span className={`swatch-chip ${pal ? '' : 'swatch-auto'}`} aria-hidden="true" />
                    <span className="swatch-name">{t.name}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="field field-row">
            <legend>Color</legend>
            <label className="color">
              <input type="color" value={accent || '#ff7a2f'} onChange={(e) => setAccent(e.target.value)} aria-label="Accent color" />
              <span>{accent ? accent.toUpperCase() : 'Theme accent'}</span>
            </label>
            {accent && <button type="button" className="link" onClick={() => setAccent('')}>Reset</button>}
            <label className="toggle">
              <input type="checkbox" checked={transparent} onChange={(e) => setTransparent(e.target.checked)} />
              <span>Transparent background</span>
            </label>
          </fieldset>

          {opts.has('width') && (
            <fieldset className="field">
              <legend>Width</legend>
              <div className="segmented">
                {WIDTHS.map((w) => (
                  <button key={w.id || 'std'} type="button" aria-pressed={width === w.id} onClick={() => setWidth(w.id)}>
                    {w.name}{w.id && <small>{w.id}px</small>}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {opts.has('langs') && (
            <fieldset className="field">
              <legend>Languages shown</legend>
              <div className="segmented">
                {LANG_COUNTS.map((n) => (
                  <button key={n} type="button" aria-pressed={langs === n} onClick={() => setLangs(n)}>{n}</button>
                ))}
              </div>
            </fieldset>
          )}

          {opts.has('repos') && (
            <fieldset className="field">
              <legend>Buildings</legend>
              <div className="segmented">
                {REPO_COUNTS.map((n) => (
                  <button key={n} type="button" aria-pressed={repos === n} onClick={() => setRepos(n)}>{n}</button>
                ))}
              </div>
            </fieldset>
          )}

          {(opts.has('tz') || opts.has('name') || opts.has('role') || opts.has('status')) && (
            <fieldset className="field">
              <legend>Details</legend>
              {opts.has('tz') && (
                <label className="text-field">
                  <span>Time zone</span>
                  <input value={tz} onChange={(e) => setTz(e.target.value)} placeholder="UTC, +7 or Asia/Ho_Chi_Minh" />
                </label>
              )}
              {opts.has('name') && (
                <label className="text-field">
                  <span>Display name</span>
                  <input value={name} onChange={(e) => setName(e.target.value)} placeholder="From your GitHub profile" maxLength={40} />
                </label>
              )}
              {opts.has('role') && (
                <label className="text-field">
                  <span>Role</span>
                  <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Backend engineer" maxLength={60} />
                </label>
              )}
              {opts.has('status') && (
                <label className="text-field">
                  <span>Status</span>
                  <input value={status} onChange={(e) => setStatus(e.target.value)} placeholder="Shipping a new API" maxLength={60} />
                </label>
              )}
            </fieldset>
          )}
        </div>

        <div className="preview">
          <div className={`readme readme-${frame}`}>
            <div className="readme-bar">
              <span className="readme-file">README.md</span>
              <div className="segmented segmented-sm" role="group" aria-label="README background">
                <button type="button" aria-pressed={frame === 'light'} onClick={() => setFrame('light')}>Light</button>
                <button type="button" aria-pressed={frame === 'dark'} onClick={() => setFrame('dark')}>Dark</button>
              </div>
            </div>
            <div className={`readme-stage ${loading ? 'is-loading' : ''}`} aria-busy={loading}>
              <span className="loadbar" aria-hidden="true" />
              {shown && <img key={shown} className="print" src={shown} alt={alt} />}
              {!shown && failed !== url && <span className="stage-wait">Drawing your card</span>}
              {failed === url && <span className="stage-wait">This card could not load. Try another design, or wait a minute.</span>}
              <img className="preload" src={url} alt="" aria-hidden="true" onLoad={() => setShown(url)} onError={() => setFailed(url)} />
            </div>
          </div>

          <div className="snippet">
            <div className="snippet-bar">
              <div className="tabs" role="tablist" aria-label="Embed format">
                {SNIPPETS.map((s) => (
                  <button key={s.id} type="button" role="tab" aria-selected={snippet === s.id} onClick={() => setSnippet(s.id)}>{s.name}</button>
                ))}
              </div>
              <div className="snippet-actions">
                {account ? (
                  <>
                    <button type="button" className="btn btn-signal btn-sm" onClick={() => copy(code)}>{copied ? 'Copied' : 'Copy'}</button>
                    <button type="button" className="btn btn-quiet btn-sm" onClick={download}>Download SVG</button>
                    <a className="btn btn-quiet btn-sm" href={url} target="_blank" rel="noreferrer">Open</a>
                  </>
                ) : <button type="button" className="btn btn-signal btn-sm" onClick={onAsk}>Enter your username</button>}
              </div>
            </div>
            <pre className="snippet-code"><code>{code}</code></pre>
          </div>
          <p className="snippet-help">For your profile page, paste it into <code>README.md</code> in the repository named <code>{user}/{user}</code>.</p>
        </div>
      </div>
    </section>
  );
}
