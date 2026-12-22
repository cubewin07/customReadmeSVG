import { useEffect, useState, useSyncExternalStore } from 'react';

/** Value that only settles after `delay` ms without changes, so previews don't refetch per keystroke. */
export function useDebounced(value, delay) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return settled;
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

export function cleanUsername(raw) {
  return String(raw || '').trim().replace(/^@/, '').replace(/[^A-Za-z0-9-]/g, '');
}
