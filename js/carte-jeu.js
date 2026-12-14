/*
 * LA FACE D'UNE CARTE DU MATCH À CARTES, la même partout (V35, tranche 2d, docs/refonte-v35-paquet.md ; JP, 12 déc. 2026 :
 * la direction A — *le carton de hockey, l'usage au coin* ; 13 déc. : *uniformiser le fonctionnement et l'UI*). Une carte de
 * jeu, une charge d'adjoint et une carte de base sont le carton de `carteHtml` (js/cartes.js : la glace, la plaque à la
 * couleur de son genre, son niveau en losanges) ; le coin où une carte de joueur dit sa position dit ici combien de fois
 * elle sert : la planchette (toujours là, de ton club), la carte (pigée), la rondelle (une fois), les rondelles du seau (les
 * charges), la croix (maudite). L'arrêt, « Mon paquet » et la collection la dessinent d'ici : jamais une autre face.
 */
import { carteHtml } from './cartes.js';
import { CARTES, ADJOINTS, FAMILLE, usageDe } from './combat.js';
import { esc } from './util.js';

export const GENRE_DE_FAMILLE = { att: 'attaque', def: 'defense', rob: 'tactique', jeu: 'synergie' };
/* L'usage d'une carte, en mots (js/combat.js `usageDe`, plus l'adjoint et la carte de base). */
export const USAGES = { toujours: 'de ton club', paquet: 'pigée', unefois: 'une fois par match', maudite: 'maudite', adjoint: 'adjoint · une charge', base: 'toujours là' };
const coin = (usage, charges) => (usage === 'adjoint' ? `<i class="cj-r"></i>`.repeat(Math.max(1, Math.min(3, charges || 1)))
  : usage === 'unefois' ? '<i class="cj-r"></i>' : usage === 'paquet' ? '<i class="cj-p"></i>' : usage === 'maudite' ? '<i class="cj-x">×</i>' : '<i class="cj-b"></i>');

/*
 * `c` : { cle (une carte de `CARTES`, ou un adjoint d'`ADJOINTS` avec `sorte: 'adjoint'`), sorte ('carte', 'adjoint', sinon une
 * carte de base : `nom`, `ico`), forte, charges (un adjoint), fois (×n au paquet), sous (la ligne sous son nom) }.
 */
export function usageDeLaFace(c) { return c.sorte === 'adjoint' ? 'adjoint' : c.sorte === 'carte' && CARTES[c.cle] ? usageDe(c.cle) : 'base'; }
export function faceDeJeu(c) {
  const usage = usageDeLaFace(c), C = usage === 'adjoint' ? ADJOINTS[c.cle] : usage === 'base' ? null : CARTES[c.cle];
  const nom = (C ? C.nom : c.nom) + (c.forte ? ' ★' : ''), sous = c.sous || USAGES[usage];
  const genre = usage === 'maudite' ? 'malediction' : usage === 'adjoint' ? 'synergie' : usage === 'base' ? 'tactique' : GENRE_DE_FAMILLE[FAMILLE[c.cle]] || 'tactique';
  return `<span class="cj cj-${usage}"><span class="cj-us" title="${esc(USAGES[usage])}">${coin(usage, c.charges)}</span>${c.fois > 1 ? `<span class="cj-fois">×${c.fois}</span>` : ''}${carteHtml({ cle: c.cle, niveau: usage === 'adjoint' || usage === 'base' ? 0 : (C.niveau || 1) - 1, genreCarte: genre, ico: (C ? C.ico : c.ico) || '', nomHtml: esc(nom), typeHtml: esc(sous), lecture: true, statique: true })}</span>`;
}
