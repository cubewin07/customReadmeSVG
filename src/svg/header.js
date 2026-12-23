import { escapeXml } from './escape.js';
import { displaySize, displayWidth, fitDisplay } from './plate.js';

const MONO = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace";

/**
 * Standardized SVG header component for cards: the title set in the poster face, then the account.
 * @param {object} params
 * @param {string} params.title - Card title text
 * @param {string} [params.owner] - Optional account name shown after the title
 * @param {string} [params.badgeText] - Optional short fact aligned to the right
 * @param {number} [params.width=495] - Total width of the card
 * @param {object} params.theme - Card theme palette
 * @returns {string} SVG <g> element containing the header
 */
export function renderCardHeader({ title, owner, badgeText, width = 495, theme = {} }) {
  const pad = width <= 440 ? 16 : 24;
  const innerWidth = width - pad * 2;
  const rawBadge = badgeText ? String(badgeText) : null;
  const badgeW = rawBadge ? Math.ceil(rawBadge.length * 11 * 0.61) : 0;
  const accent = theme.accent || theme.title || '#3fb950';

  const available = innerWidth - (rawBadge ? badgeW + 16 : 0);
  const rawTitle = String(title || '');
  const upper = rawTitle.toUpperCase();
  const size = Math.max(17, displaySize(upper, available - 18, 27));
  const fittedTitle = displayWidth(upper, size) <= available - 18 ? rawTitle : fitDisplay(upper, size, available - 18);
  const titleW = displayWidth(fittedTitle.toUpperCase(), size);
  const handle = owner ? `@${owner}` : '';
  const showOwner = handle && 18 + titleW + 12 + handle.length * 11 * 0.61 <= available;

  return `
    <g class="card-header-title" transform="translate(${pad}, 34)">
      <rect x="0" y="-19" width="8" height="19" rx="2" fill="${accent}" />
      <text x="18" y="0" class="d" style="text-transform:uppercase" font-size="${size}" fill="${theme.text}">${escapeXml(fittedTitle)}</text>
      ${showOwner ? `<text x="${Math.round(18 + titleW + 12)}" y="0" font-family="${MONO}" font-size="11" fill="${theme.secondaryText}">${escapeXml(handle)}</text>` : ''}
      ${rawBadge ? `<text x="${innerWidth}" y="0" text-anchor="end" font-family="${MONO}" font-size="11" fill="${theme.secondaryText}">${escapeXml(rawBadge)}</text>` : ''}
    </g>`;
}
