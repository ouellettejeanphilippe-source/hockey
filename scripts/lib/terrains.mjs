/*
 * CE QU'UN CHANGEMENT TOUCHE, ET CE QUI LE JUGE (JP, 24 déc. 2026 : *les tests sont trop longs et complexes* ; sur carte :
 * « Par mode, et tout la nuit »). Une PR attendait 30 à 40 minutes, et plus de la moitié ne touchaient que Sur glace ou les
 * docs. Une PR ne passe plus que les juges de ce qu'elle touche ; la nuit, main les passe tous.
 *
 * Le mode d'un module se lit dans le graphe des `import`, jamais dans une liste à tenir : un module de `js/` est à Sur glace
 * quand tous les chemins qui y mènent passent par js/sur-glace.js. Un module partagé, un fichier inconnu ou effacé : tout.
 * `scripts/check_terrains.mjs` le prouve.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GROUPES } from './groupes.mjs';

export const RACINE = fileURLToPath(new URL('../../', import.meta.url));

/* Les buts du Rogue en reprise (js/reprises.js) sont une porte de Sur glace : c'est sa physique qui les joue. */
/* La page (index.html) : ce qu'on n'atteint que par elle est partagé. Puis par où l'on entre dans chaque mode. */
const PAGE = 'js/game.js';
const PORTES = { 'js/sur-glace.js': 'glace', 'js/reprises.js': 'glace', 'js/charge-table.js': 'table', 'js/run-jeu.js': 'rogue' };

/* « N=20:check_x » : { nom, env }. */
export function lireJuge(mot) {
  const morceaux = mot.split(':'), nom = morceaux.pop();
  return { nom, env: Object.fromEntries(morceaux.map(m => m.split('='))) };
}
const mots = s => s.trim().split(/\s+/);
/* Les juges d'un groupe, ou d'une seule de ses parts (à partir de 1). */
export function jugesDe(groupe, part = 0) {
  const G = GROUPES[groupe], P = G.parts || [G.juges];
  return (part ? [P[part - 1]] : P).flatMap(mots).map(lireJuge);
}

/* ---------- le graphe ---------- */
/* `new URL('./x.js', import.meta.url)` : un fil à part (`Worker`) est un module qu'on atteint, comme un `import`. */
const IMPORT = /(?:\bfrom\s*|\bimport\s*\(?\s*|\bnew URL\(\s*)['"](\.[^'"]+\.m?js)['"]/g;
const STATIQUE = /(?:\bfrom\s*|\bimport\s*)['"](\.[^'"]+\.m?js)['"]/g;   // sans les `import()` au clic
export function importsDe(fichier, statiques = false) {
  const s = fs.readFileSync(path.join(RACINE, fichier), 'utf8');
  return [...s.matchAll(statiques ? STATIQUE : IMPORT)].map(m => path.posix.normalize(path.posix.join(path.posix.dirname(fichier), m[1])));
}
function lister(dossier, garder) {
  return fs.readdirSync(path.join(RACINE, dossier)).filter(f => garder.test(f)).map(f => `${dossier}/${f}`);
}
export const MODULES = lister('js', /\.js$/);
function importeurs(fichiers) {
  const I = new Map(fichiers.map(f => [f, new Set()]));
  for (const f of fichiers) for (const d of importsDe(f)) I.get(d)?.add(f);
  return I;
}
const PAR_QUI = importeurs(MODULES);

/* Les terrains d'un module de js/ : les portes par où on y arrive, ou `tout` s'il y a un autre chemin. */
export function terrainsDuModule(f) {
  const T = new Set(), vus = new Set(), aVoir = [f];
  while (aVoir.length) {
    const x = aVoir.pop();
    if (vus.has(x)) continue;
    vus.add(x);
    if (PORTES[x]) { T.add(PORTES[x]); continue; }
    const par = PAR_QUI.get(x);
    if (x === PAGE || !par || !par.size) return new Set(['tout']);
    aVoir.push(...par);
  }
  return T;
}

/* Un script : le groupe qui le lance, et ceux des juges qui l'importent. Un outil que rien ne lance au CI : aucun. */
const SCRIPTS = [...lister('scripts', /\.mjs$/), ...lister('scripts/lib', /\.mjs$/)];
const SCRIPTS_PAR_QUI = importeurs(SCRIPTS);
function terrainsDuScript(f) {
  const T = new Set(), vus = new Set(), aVoir = [f];
  while (aVoir.length) {
    const x = aVoir.pop();
    if (vus.has(x)) continue;
    vus.add(x);
    const nom = path.basename(x, '.mjs');
    for (const [g, G] of Object.entries(GROUPES)) {
      if (!jugesDe(g).some(j => j.nom === nom)) continue;
      // un juge change : son groupe seul le rejoue, donc le plus étroit de ses terrains (`ecran` ouvre tous les écrans)
      const q = G.quand[0]; T.add(q === 'toujours' ? 'rien' : q || 'tout');
    }
    aVoir.push(...(SCRIPTS_PAR_QUI.get(x) || []));
  }
  return T;
}

/* La liste des juges : un ajout ne relance que son groupe (`groupesChanges`), pas tout. */
export const LES_GROUPES = 'scripts/lib/groupes.mjs';
const DU_TRI = new Set(['scripts/tout.mjs', 'scripts/terrains.mjs', 'scripts/lib/terrains.mjs', 'scripts/verdict.mjs', LES_GROUPES]);
/*
 * Les terrains d'un fichier changé. `memeCode(f)` : pour sw.js et js/version.js, que chaque PR touche, vrai quand seuls le
 * numéro et la liste des fichiers ont bougé (`check_coquille` et `check_maj` les jugent toujours).
 */
export function terrainsDuFichier(f, memeCode = () => false) {
  if (/^(docs|\.claude|prototypes|design|production)\//.test(f) || /^[^/]+\.(md|cmd|yaml)$/.test(f)) return new Set(['rien']);
  if (f === 'sw.js' || f === 'js/version.js') return new Set([memeCode(f) ? 'rien' : 'tout']);
  if (DU_TRI.has(f) || !fs.existsSync(path.join(RACINE, f))) return new Set(['tout']);
  if (/^data\/glace-/.test(f)) return new Set(['glace']);
  if (/^sons\//.test(f)) return terrainsDuModule('js/sons-banque.js');
  if (/^(style\.css|index\.html|site\.webmanifest|favicon\.svg|icon-\d+\.png|(fonts|img)\/.*)$/.test(f)) return new Set(['ecran']);
  if (MODULES.includes(f)) return terrainsDuModule(f);
  if (/^scripts\/(lib\/)?[^/]+\.mjs$/.test(f)) { const T = terrainsDuScript(f); return T.size ? T : new Set(['rien']); }
  if (/^scripts\/(sprites\/|[^/]+\.py$)/.test(f)) return new Set(['rien']);
  return new Set(['tout']);
}
/* Les groupes à lancer pour des terrains touchés. */
export function groupesPour(terrains) {
  return Object.keys(GROUPES).filter(g => GROUPES[g].quand.includes('toujours') || terrains.has('tout') || GROUPES[g].quand.some(q => terrains.has(q)));
}
/* D'une liste des juges à l'autre, les groupes qui ont bougé. */
export function groupesChanges(avant, apres = GROUPES) {
  return Object.keys(apres).filter(g => JSON.stringify(avant[g]) !== JSON.stringify(apres[g]));
}
