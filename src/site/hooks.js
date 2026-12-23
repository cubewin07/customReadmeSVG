import { useEffect, useState, useSyncExternalStore } from 'react';

const userInUrl = () => cleanUsername(new URLSearchParams(window.location.search).get('user'));

function putUserInUrl(user) {
  if (user === userInUrl()) return;
  window.history.pushState(null, '', `${window.location.pathname}${user ? `?user=${user}` : ''}`);
}

/** Asks for one real card, which says whether the account exists, what it is called and how big its year was. */
async function fetchAccount(baseUrl, login, signal) {
  const res = await fetch(`${baseUrl}/${login}/signature?layout=neon`, { signal });
  if (res.status === 404) return { status: 'missing', account: null };
  if (!res.ok) return { status: 'down', account: null };
  const title = new DOMParser().parseFromString(await res.text(), 'image/svg+xml').querySelector('title')?.textContent || '';
  return { status: 'found', account: { login, total: Number(/, (\d+) contributions/.exec(title)?.[1]) || 0 } };
}

/** Whose cards the site is showing. The username lives in the address, so a page can be shared or reopened. */
export function useAccount(baseUrl) {
  const asking = (name) => ({ name, status: name ? 'checking' : 'idle', account: null });
  const [state, setState] = useState(() => asking(userInUrl()));
  const { name, status } = state;

  useEffect(() => {
    if (status !== 'checking') return undefined;
    const stop = new AbortController();
    fetchAccount(baseUrl, name, stop.signal).then((found) => {
      if (stop.signal.aborted) return;
      if (found.account) putUserInUrl(name);
      setState({ name, ...found });
    }, () => { if (!stop.signal.aborted) setState({ name, status: 'down', account: null }); });
    return () => stop.abort();
  }, [baseUrl, name, status]);

  useEffect(() => {
    const onPop = () => setState(asking(userInUrl()));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  return {
    ...state,
    lookUp: (user) => setState(asking(user)),
    leave: () => { putUserInUrl(''); setState({ name, status: 'idle', account: null }); },
  };
}

/** `copy(text)` puts text on the clipboard; `copied` stays true just long enough to say so. */
export function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };
  return [copied, copy];
}

/** Live result of a media query. */
export function useMedia(query) {
  return useSyncExternalStore((notify) => {
    const list = window.matchMedia(query);
    list.addEventListener('change', notify);
    return () => list.removeEventListener('change', notify);
  }, () => window.matchMedia(query).matches);
}

/**
 * Absolute origin the cards are served from. Static hosts such as GitHub Pages cannot run the card
 * function, so their build sets VITE_CARD_ORIGIN to the Netlify deployment; otherwise the cards
 * come from this site, honouring Vite's base path.
 */
export function getBaseUrl() {
  const cardOrigin = import.meta.env.VITE_CARD_ORIGIN;
  if (cardOrigin) return String(cardOrigin).replace(/\/$/, '');
  if (typeof window === 'undefined') return '';
  const base = import.meta.env.BASE_URL || '/';
  if (base === '/' || base === './') return window.location.origin;
  return `${window.location.origin}${base.replace(/\/$/, '')}`;
}

/** Takes `name`, `@name` or a pasted profile address. */
export function cleanUsername(raw) {
  const text = String(raw || '').trim().replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, '').replace(/^@/, '');
  return text.split(/[/?#]/)[0].replace(/[^A-Za-z0-9-]/g, '').slice(0, 39);
}
