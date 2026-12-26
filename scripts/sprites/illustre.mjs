// Les scripts classiques du comparateur restent ouvrables depuis le disque.
// Ce module ES embarque les mêmes dessins, patrons et appuis pour le match hors ligne.
import { readFileSync, writeFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const lire = nom => readFileSync(new URL(`../../prototypes/glace-illustree/${nom}.js`, import.meta.url), 'utf8');
const appuis = lire('apercu').match(/const decalages = \{[^}]+\};/)[0];
// Mesurer le tissu avant les bandes et les numéros. Les 75 premières lignes
// couvrent les épaules et les manches sans les bas de la jambe libre.
const {pas, solo, filet} = runInNewContext(`${lire('dessins')}\n${lire('suite')}\n${lire('solo')}\nDESSINS`);
for (const [i,[,y,dessin]] of filet.entries()) {
  const hauteur = dessin.trim().split('\n').length;
  if (hauteur < [120,114,104,116,116,104,88,118][i] || y+hauteur !== [130,126,122,128,128,124,116,128][i])
    throw Error(`Gardien ${i} : vérifier la hauteur du masque et les appuis`);
}
function largeur([, haut, dessin], limite = 75) {
  return Math.max(...dessin.trim().split('\n').slice(0,limite-haut).map(l => l.match(/[e-j].*[e-j]/)?.[0].length || 0));
}
for (const [debut, cible] of [[0,38],[4,45],[8,49]]) {
  const mesures = pas.slice(debut,debut+4).map(p => largeur(p));
  if (mesures.some(v => Math.abs(v-cible)>2)) throw Error(`Chandail en foulée ${debut} : ${mesures}`);
}
// Dans la pose individuelle, le bas rouge de la jambe levée entre dès la ligne 68.
if (Math.abs(largeur(solo[1],68)-largeur(pas[8]))>3) throw Error('Vérifier les épaules de trois quarts dans Sources HD');
const module = `// Généré par node scripts/sprites/illustre.mjs. Sources : prototypes/glace-illustree/.\n${lire('dessins')}\n${lire('suite')}\n${lire('chandails')}\n${appuis}\nexport { teindre, decalages };\n`;
writeFileSync(new URL('../../js/glace-planches.js', import.meta.url), module);
