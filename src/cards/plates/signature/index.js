import { signatureFacts } from './facts.js';
import { renderSurf } from './surf.js';
import { renderBreakout } from './breakout.js';
import { renderSwarm } from './swarm.js';
import { renderBoard } from './board.js';

/** Animated takes on the signature plate, by `layout`. The ridgelines in ../signature.js stay the default. */
const LAYOUTS = {
  surf: renderSurf,
  breakout: renderBreakout,
  swarm: renderSwarm,
  board: renderBoard,
};

export function renderSignatureLayout(layout, data, theme, options) {
  const render = Object.hasOwn(LAYOUTS, layout) ? LAYOUTS[layout] : null;
  return render ? render(signatureFacts(data, options), theme, options) : null;
}
