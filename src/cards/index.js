import { registerCard } from '../core/cards/registry.js';
import profileCard from './profile/index.js';
import languagesCard from './languages/index.js';
import reposCard from './repos/index.js';
import statsCard from './stats/index.js';
import developerCard from './developer/index.js';
import signatureCard from './plates/signature.js';
import stackCard from './plates/stack.js';
import traceCard from './plates/trace.js';
import rhythmCard from './plates/rhythm.js';
import dossierCard from './plates/dossier.js';
import pulseCard from './plates/pulse.js';
import activityCard from './activity/index.js';
import terminalCard from './terminal/index.js';
import receiptCard from './receipt/index.js';
import clockCard from './clock/index.js';
import cityCard from './city/index.js';
import tagCard from './tag/index.js';

// Register all core SVG card plugins
registerCard(profileCard);
registerCard(languagesCard);
registerCard(reposCard);
registerCard(statsCard);
registerCard(developerCard);
registerCard(signatureCard);
registerCard(stackCard);
registerCard(traceCard);
registerCard(rhythmCard);
registerCard(dossierCard);
registerCard(pulseCard);
registerCard(activityCard);
registerCard(terminalCard);
registerCard(receiptCard);
registerCard(clockCard);
registerCard(cityCard);
registerCard(tagCard);

export {
  profileCard,
  languagesCard,
  reposCard,
  statsCard,
  developerCard,
  signatureCard,
  stackCard,
  traceCard,
  rhythmCard,
  dossierCard,
  pulseCard,
  activityCard,
  terminalCard,
  receiptCard,
  clockCard,
  cityCard,
  tagCard,
};

