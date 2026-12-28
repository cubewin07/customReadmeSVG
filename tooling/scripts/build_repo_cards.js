/**
 * Draws one card per public repository into assets/repos, plus the profile's toolbox and the README that shows the cards by shelf.
 *
 *   npm run repos:build
 *
 * The cards hold no live numbers, so they only change when src/repoCards does.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REPO_CARDS, SHELVES } from '../../src/repoCards/catalog.js';
import { renderRepoCard } from '../../src/repoCards/card.js';
import { renderToolbox } from '../../src/repoCards/toolbox.js';

const OWNER = 'cubewin07';

export function galleryMarkdown() {
  const shelves = SHELVES.map((shelf) => {
    const cards = REPO_CARDS.filter((entry) => entry.shelf === shelf.id).map((entry) =>
      `  <a href="https://github.com/${OWNER}/${entry.repo}"><img src="${entry.repo}.svg" alt="${entry.name.join(' ')}: ${entry.about}" width="410" /></a>`);
    return `## ${shelf.title}\n\n${shelf.note}\n\n<p>\n${cards.join('\n')}\n</p>`;
  });
  return `# Every repository, one card each

To use a card somewhere else, point an image at its file here:

\`\`\`markdown
[![iStats](https://raw.githubusercontent.com/${OWNER}/customReadmeSVG/main/assets/repos/iStats.svg)](https://github.com/${OWNER}/iStats)
\`\`\`

${shelves.join('\n\n')}

<sub>Built by \`npm run repos:build\` from \`src/repoCards\`. Edit those files, not this one.</sub>
`;
}

export function buildRepoCards(outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  for (const entry of REPO_CARDS) fs.writeFileSync(path.join(outDir, `${entry.repo}.svg`), renderRepoCard(entry));
  fs.writeFileSync(path.join(outDir, 'toolbox.svg'), renderToolbox());
  fs.writeFileSync(path.join(outDir, 'toolbox-phone.svg'), renderToolbox({ columns: 2 }));
  fs.writeFileSync(path.join(outDir, 'README.md'), galleryMarkdown());
  return REPO_CARDS.length;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  console.log(`${buildRepoCards(path.resolve('assets/repos'))} cards written to assets/repos`);
}
