import { signatureFacts } from './facts.js';
import { renderSurf } from './surf.js';
import { renderSwarm } from './swarm.js';

/** Animated takes on the signature plate, by `layout`. The ridgelines in ../signature.js stay the default. */
const LAYOUTS = {
  surf: renderSurf,
  swarm: renderSwarm,
};

export function renderSignatureLayout(layout, data, theme, options) {
  const render = Object.hasOwn(LAYOUTS, layout) ? LAYOUTS[layout] : null;
  return render ? render(signatureFacts(data, options), theme, options) : null;
}
