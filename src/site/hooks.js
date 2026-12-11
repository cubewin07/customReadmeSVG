import { useEffect, useState } from 'react';

/** Value that only settles after `delay` ms without changes, so previews don't refetch per keystroke. */
export function useDebounced(value, delay) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return settled;
}

/** Ref callback: adds `is-in` once the element scrolls into view. */
export function reveal(node) {
  if (!node) return undefined;
  if (typeof IntersectionObserver === 'undefined') {
    node.classList.add('is-in');
    return undefined;
  }
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    }
  }, { rootMargin: '0px 0px -6% 0px' });
  io.observe(node);
  return () => io.disconnect();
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
