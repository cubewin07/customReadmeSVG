import { useState } from 'react';

/** A live card image with a shimmer placeholder until it has loaded. */
export default function CardImage({ src, alt, eager = false, className = '' }) {
  const [loaded, setLoaded] = useState(null);
  const [failed, setFailed] = useState(null);
  const state = failed === src ? 'is-failed' : loaded === src ? 'is-ready' : 'is-loading';
  return (
    <div className={`card-img ${state} ${className}`}>
      <img
        key={src}
        src={src}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(src)}
        onError={() => setFailed(src)}
      />
      {state === 'is-failed' && <span className="card-img-error">Card could not load. Check the username.</span>}
    </div>
  );
}
