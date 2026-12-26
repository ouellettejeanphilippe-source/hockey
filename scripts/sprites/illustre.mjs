// Les scripts classiques du comparateur restent ouvrables depuis le disque.
// Ce module ES embarque les mêmes dessins, patrons et appuis pour le match hors ligne.
import { readFileSync, writeFileSync } from 'node:fs';
const lire = nom => readFileSync(new URL(`../../prototypes/glace-illustree/${nom}.js`, import.meta.url), 'utf8');
const appuis = lire('apercu').match(/const decalages = \{[^}]+\};/)[0];
const module = `// Généré par node scripts/sprites/illustre.mjs. Sources : prototypes/glace-illustree/.\n${lire('dessins')}\n${lire('suite')}\n${lire('chandails')}\n${appuis}\nexport { teindre, decalages };\n`;
writeFileSync(new URL('../../js/glace-planches.js', import.meta.url), module);
