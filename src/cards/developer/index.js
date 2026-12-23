import { graphql } from '../../core/github/client.js';
import { DEVELOPER_QUERY } from '../../core/github/queries.js';
import { normalizeDeveloperData } from '../../core/github/normalize.js';
import { escapeXml } from '../../svg/escape.js';
import { themes } from '../../svg/theme.js';
import { firstName } from '../variants.js';
import { DEFAULT_DEVELOPER_PROFILE } from './data/defaultProfile.js';
import { W, H, SX, SY, ACT, withShift } from './utils/timeline.js';
import { renderSharedDefs } from './components/sharedDefs.js';
import { renderInfoPanel } from './components/infoPanel.js';
import { renderSkyAtmosphere } from './components/skyAtmosphere.js';
import { renderActDesk } from './components/actDesk.js';
import { renderActRunner } from './components/actRunner.js';
import { renderActCity } from './components/actCity.js';
import { renderActOrbit } from './components/actOrbit.js';
import { renderActIntro, renderActOutro } from './components/actOutro.js';
import { renderChapterTracker } from './components/chapterTracker.js';

import { BRAND_COLORS } from './components/sharedDefs.js';

export function getPrimaryLanguageColor(profile, theme) {
  if (Array.isArray(profile.repos) && profile.repos.length > 0) {
    for (const r of profile.repos) {
      if (r?.primaryLanguage?.color) return r.primaryLanguage.color;
      if (r?.color) return r.color;
    }
  }
  if (Array.isArray(profile.topLanguages) && profile.topLanguages.length > 0) {
    if (profile.topLanguages[0]?.color) return profile.topLanguages[0].color;
  }
  if (Array.isArray(profile.tech) && profile.tech.length > 0) {
    for (const t of profile.tech) {
      const lower = String(t).toLowerCase();
      if (BRAND_COLORS[lower]) return BRAND_COLORS[lower];
    }
  }
  return theme?.accent || '#58a6ff';
}

/** Words for an account that has not written its own. The defaults were written by the owner about the owner. */
function voiceFor(profile) {
  if (profile.login === DEFAULT_DEVELOPER_PROFILE.login) return { role: DEFAULT_DEVELOPER_PROFILE.role, focus: DEFAULT_DEVELOPER_PROFILE.focus };
  const [first, second] = (profile.langShares || []).map((l) => l.name);
  return {
    role: first ? `${first} developer` : 'On GitHub',
    focus: [
      first ? `Writes mostly ${first}${second ? `, with some ${second}` : ''}.` : 'No public code to read yet.',
      `On GitHub since ${profile.joinedYear}.`,
    ],
    callName: firstName(profile.name),
    tagline: first ? `I write mostly ${first}.` : 'Thanks for stopping by.',
  };
}

export const developerCard = {
  id: 'developer',
  title: 'Developer Showcase',
  aliases: ['about', 'me', 'character'],
  cacheTtlMs: 3600000, // 1 hour

  async fetchData(username, options = {}) {
    try {
      const data = await graphql(DEVELOPER_QUERY, { login: username }, {
        ...options,
        cacheKey: options.cacheKey || `gh:developer:${username}`,
        ttlMs: options.ttlMs || this.cacheTtlMs,
      });

      const normalized = normalizeDeveloperData(data);
      if (normalized) {
        const voice = voiceFor({ ...normalized, name: options.name || normalized.name });
        return {
          source: 'live',
          ...voice,
          ...normalized,
          name: options.name || normalized.name,
          role: options.role || normalized.role || voice.role,
          status: options.status || normalized.status,
          focus: options.bio ? [options.bio] : normalized.focus || voice.focus,
          streak: normalized.streak,
          counts: normalized.counts,
        };
      }
    } catch {
      // Graceful fallback to explicit data unavailable state on unauthenticated/offline environments
    }

    return {
      source: 'fallback',
      name: options.name || username || 'Developer',
      login: username || 'developer',
      handle: username ? `@${username}` : '@developer',
      role: options.role || 'Software Engineer',
      status: options.status || 'DATA UNAVAILABLE',
      focus: options.bio ? [options.bio] : ['GitHub live data currently unavailable', 'Check network or token configuration.'],
      tech: [],
      stats: [
        { label: 'REPOSITORIES', value: 0 },
        { label: 'TOTAL STARS', value: 0 },
        { label: 'FOLLOWERS', value: 0 },
      ],
      commit: 'No commit telemetry',
      commitSha: '',
      annualCommits: 0,
      streak: 0,
      repos: [],
      counts: new Array(60).fill(0),
    };
  },

  renderSvg(data, rawTheme, options = {}) {
    // The scene is always night, so the panel beside it is dark too unless a theme was asked for.
    const theme = options.theme ? rawTheme : themes.dark;
    const isFallback = data?.source === 'fallback';
    const profile = {
      ...(isFallback ? {} : DEFAULT_DEVELOPER_PROFILE),
      ...data,
      name: options.name || data?.name || (options.username && options.username !== DEFAULT_DEVELOPER_PROFILE.login ? options.username : DEFAULT_DEVELOPER_PROFILE.name),
      handle: data?.handle || (options.username ? `@${options.username}` : DEFAULT_DEVELOPER_PROFILE.handle),
      role: options.role || data?.role || DEFAULT_DEVELOPER_PROFILE.role,
      joinedYear: data?.joinedYear || (data?.createdAt ? new Date(data.createdAt).getFullYear() : (isFallback ? '–' : DEFAULT_DEVELOPER_PROFILE.joinedYear)),
      customStatus: options.status || (isFallback ? 'DATA UNAVAILABLE' : null),
      focus: options.bio ? [options.bio] : (data?.focus || (isFallback ? ['GitHub live data currently unavailable', 'Check network or token configuration.'] : DEFAULT_DEVELOPER_PROFILE.focus)),
      stats: data?.stats || (isFallback ? [
        { label: 'REPOSITORIES', value: 0 },
        { label: 'TOTAL STARS', value: 0 },
        { label: 'FOLLOWERS', value: 0 },
      ] : DEFAULT_DEVELOPER_PROFILE.stats),
      repos: data?.repos !== undefined ? data.repos : (isFallback ? [] : DEFAULT_DEVELOPER_PROFILE.repos),
      counts: data?.counts || (isFallback ? new Array(60).fill(0) : DEFAULT_DEVELOPER_PROFILE.counts),
      streak: data?.streak ?? (isFallback ? 0 : DEFAULT_DEVELOPER_PROFILE.streak),
    };

    const sceneAccent = getPrimaryLanguageColor(profile, theme);
    const isStack = (options.layout || '').toLowerCase() === 'stack';
    const cardW = isStack ? 584 : W;
    const cardH = isStack ? 740 : H;
    const sceneX = isStack ? 0 : SX;
    const sceneY = isStack ? 370 : SY;

    const cardBg = theme.bg || '#12161d';
    const borderColor = theme.border || '#2a313c';
    const name = escapeXml(profile.name || 'Le Tan Thang');
    const role = escapeXml(profile.role || 'Full-Stack Engineer & Creative Coder');

    const rawSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cardW}" height="${cardH}" viewBox="0 0 ${cardW} ${cardH}" role="img" aria-labelledby="ttl dsc">
  <title id="ttl">${name} - developer card</title>
  <desc id="dsc">${name}, ${role}. Animated scene: shipping code, pinned repos, a runner on the contribution graph and a voxel city built from commits.</desc>

  ${renderSharedDefs(theme, sceneAccent)}

  <g clip-path="url(#card)">
    <!-- Main Card Body Background -->
    <rect width="${cardW}" height="${cardH}" fill="${cardBg}"/>

    <!-- Left Column: Identity, Status, Focus, Arsenal, and Mechanical Rolling Stats -->
    <g class="dev-panel" transform="translate(0,0)">
      ${renderInfoPanel(profile, theme)}
    </g>

    <!-- Right/Bottom Column: 36s Master Timeline Cyber World -->
    <g class="dev-scene" transform="translate(${sceneX},${sceneY})">
      <g clip-path="url(#scene)">
        <!-- Always-on Day/Night Sky & Celestial Paths -->
        ${withShift(ACT.ship, () => renderSkyAtmosphere(profile.streak))}

        <!-- Act 1 (3.4s - 15.4s): Workstation Desk, Ship-it Story & Hologram Pinned Repos -->
        ${withShift(ACT.ship, () => renderActDesk(profile, theme))}

        <!-- Intro (0.0s - 3.4s): Arcade Boot & Player 1 Scoreboard -->
        ${withShift(ACT.intro, () => renderActIntro(profile, theme))}

        <!-- Act 2 (15.4s - 21.4s): Platformer Runner on Real Contribution Terrain -->
        ${withShift(ACT.ship, () => renderActRunner(profile.counts))}

        <!-- Act 3 (21.4s - 27.4s): 3D Isometric Voxel City Built from Commits -->
        ${withShift(ACT.ship, () => renderActCity(profile.counts))}

        <!-- Act 4 (27.4s - 32.8s): Polyglot Language Universe -->
        ${withShift(ACT.orbit, () => renderActOrbit(profile, theme))}

        <!-- Outro (32.8s - 36.0s): Player Card Sign-Off & Continue Countdown -->
        ${withShift(ACT.outro, () => renderActOutro(profile, theme, options))}

        <!-- Unified Chapter Tracker HUD -->
        ${withShift(ACT.ship, () => renderChapterTracker(profile, theme))}
      </g>
    </g>
  </g>

  <!-- Outer Card Bezel Stroke -->
  <rect x="0.5" y="0.5" width="${cardW - 1}" height="${cardH - 1}" rx="17.5" fill="none" stroke="${borderColor}"/>
</svg>`;

    // Strip HTML comments and condense runs of empty whitespace for clean sub-128KB footprint
    return rawSvg
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/>\s+</g, '><')
      .replace(/\s{2,}/g, ' ')
      .trim();
  },
};

export default developerCard;
