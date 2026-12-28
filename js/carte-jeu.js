/*
 * LA FACE D'UNE CARTE DU MATCH À CARTES, la même partout (V35, tranche 2d, docs/refonte-v35-paquet.md ; JP, 12 déc. 2026 :
 * la direction A — *le carton de hockey, l'usage au coin* ; 13 déc. : *uniformiser le fonctionnement et l'UI*). Une carte de
 * jeu, une charge d'adjoint et une carte de base sont le carton de `carteHtml` (js/cartes.js : la glace, la plaque à la
 * couleur de son genre, son niveau en losanges) ; le coin où une carte de joueur dit sa position dit ici combien de fois
 * elle sert : la planchette (toujours là : une carte de base), la carte (pigée), la rondelle (une fois), les rondelles du seau (les
 * charges), la croix (maudite). L'arrêt, « Mon paquet » et la collection la dessinent d'ici : jamais une autre face.
 */
import { carteHtml } from './cartes.js';
import { CARTES, ADJOINTS, FAMILLE, usageDe } from './combat.js';
import { esc, pluriel } from './util.js';

export const GENRE_DE_FAMILLE = { att: 'attaque', def: 'defense', rob: 'tactique', jeu: 'synergie' };
/* L'usage d'une carte, en mots (js/combat.js `usageDe`, plus l'adjoint et la carte de base). */
export const USAGES = { paquet: 'pigée', unefois: 'une fois par match', maudite: 'maudite', adjoint: 'adjoint · une charge', base: 'toujours là' };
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
  return `<span class="cj cj-${usage}"><span class="cj-us" title="${esc(USAGES[usage])}">${coin(usage, c.charges)}</span>${c.fois > 1 ? `<span class="cj-fois">×${c.fois}</span>` : ''}${carteHtml({ cle: c.cle, niveau: usage === 'adjoint' || usage === 'base' ? 0 : (C.niveau || 1) - 1, genreCarte: genre, ico: (C ? C.ico : c.ico) || '', nomHtml: esc(nom), typeHtml: esc(sous), texteHtml: c.texteHtml || '', lecture: true, statique: true })}</span>`;
}

/*
 * LE DOS LISIBLE, la face d'une carte dans la main de l'arrêt (V36 ; JP, 18 déc. 2026 : *la rangée de A, le verso de C* ; puis 28 déc., sur images : une phrase
 * par carte, le reste au toucher). Le dos d'une carte de hockey : le carton brut, le cadre à la couleur de son genre ; en tête, le prix dans le rond du numéro et
 * le nom, qui va à la ligne sans jamais rétrécir ; puis sa phrase, qui ou combien de temps, et un seul chiffre en gros. L'illustration est au recto (`faceDeJeu`).
 * `d` : { fam (att, def, rob, jeu, base, adj, maudite), prix, nom, qui, fx, morte, jouer (choisie : « Touche : jouer » au pied, ou le geste qu'on lui donne) }.
 */
export function dosLisible(d) {
  return `<span class="cj-dos fam-${d.fam}${d.morte ? ' morte' : ''}"><span class="cjd-tete"><span class="cjd-no" aria-hidden="true">${d.prix}</span><span class="cjd-nom">${esc(d.nom)}</span></span>`
    + `${d.qui ? `<span class="cjd-qui">${esc(d.qui)}</span>` : ''}${d.fx ? `<span class="cjd-fx">${esc(d.fx).replace(/ %/g, '\u00a0%')}</span>` : ''}${d.jouer ? `<span class="cjd-jouer">${esc(typeof d.jouer === 'string' ? d.jouer : 'Touche : jouer')}</span>` : ''}</span>`;
}
/* Un chiffre trop long pour deux lignes en gros se dit plus petit : mesuré, jamais deviné au compte des lettres (une police casse ailleurs au CI). */
export function ajusterLesDos(racine) {
  const L = [...racine.querySelectorAll('.cj-dos')];
  for (const d of L) d.classList.remove('serre');
  const trop = L.filter(d => { const f = d.querySelector('.cjd-fx'); return d.scrollHeight > d.clientHeight + 1 || (f && (f.scrollWidth > f.clientWidth + 1 || f.getBoundingClientRect().height > 2.5 * parseFloat(getComputedStyle(f).lineHeight))); });
  for (const d of trop) d.classList.add('serre');
}

/*
 * CE QU'UNE CARTE A DONNÉ CE SOIR, en une ligne (JP, 14 déc. 2026 : *clairement identifier si carte effet, et si oui, impact, dans le
 * sommaire*) : ses buts, ses chances arrêtées, ce qu'elle a provoqué, les minutes où elle a changé les tirs. `d` est le compte du
 * moteur (`S.donne`, js/combat.js). `marque` : elle a fait un but ; `rien` : rien de tout cela ne s'est compté.
 */
const UTILE = { ombre: ['chance étouffée', 'chances étouffées'], bloc: ['tir bloqué', 'tirs bloqués'], coin: ['mineure provoquée', 'mineures provoquées'], policier: ['bagarre gagnée', 'bagarres gagnées'], vol: ['but volé', 'buts volés'], ecran: ['chance rendue plus dangereuse', 'chances rendues plus dangereuses'] };
export function bilanDeLaCarte(d) {
  const min = x => `${String(Math.round(x * 10) / 10).replace('.', ',')} min`, arretees = Math.max(0, (d.chances || 0) - d.buts), u = UTILE[d.cle];
  const faits = [d.buts ? pluriel(d.buts, 'but') : '', arretees ? `${arretees} chance${arretees > 1 ? 's arrêtées' : ' arrêtée'}` : '', d.utile && u ? `${d.utile} ${u[d.utile > 1 ? 1 : 0]}` : '',
    d.coups ? `leur trio y laisse ${d.coups} de jambes` : '', d.plus ? `tu lances plus pendant ${min(d.plus)}` : '', d.moins ? `ils lancent moins pendant ${min(d.moins)}` : ''].filter(Boolean);
  return { marque: d.buts > 0, rien: !faits.length, texte: faits.join(' · ') || 'ni but, ni chance, ni tir de plus' };
}
