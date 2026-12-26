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
 * LE DOS LISIBLE, la face d'une carte dans la main de l'arrêt (V36, docs/refonte-v36-main-lisible.md ; JP, 18 déc. 2026, sur maquettes :
 * *la rangée de A, le verso de C*). Le dos d'une carte de hockey : le carton brut, le cadre imprimé à la couleur de son genre ; en tête,
 * le prix dans le rond du numéro et le nom, qui va à la ligne sans jamais rétrécir ; la ligne d'effet ; le tableau (vise, coûte, durée) ;
 * la boîte (la condition remplie ou non, sa phase, ou pourquoi elle ne se joue pas ici) ; l'usage et le niveau au pied. On lit tout
 * sans toucher ; l'illustration, elle, est au recto (`faceDeJeu`), en grand et quand la carte est jouée. Partout ailleurs, `faceDeJeu`.
 * `d` : { fam (att, def, rob, jeu, base, adj, maudite), prix, nom, fx, vise, coute, duree, boite: { ton (oui, non ou rien), texte, court }, usage, niveau, morte, jouer (choisie : son pied devient « Touche : jouer », ou le geste qu'on lui donne, « Touche : tourner la page ») }.
 */
export function dosLisible(d) {
  const rang = (mot, v, cls = '') => (v ? `<span class="cjd-r${cls}"><i>${mot}</i><b>${esc(v)}</b></span>` : '');
  const rend = !!d.coute && d.coute[0] === '+';   // une carte qui redonne des jambes ne « coûte » pas « +24 de jambes »
  const tab = rang('Vise', d.vise) + rang(rend ? 'Rend' : 'Coûte', rend ? d.coute.slice(1) : d.coute, ' cout') + rang('Durée', d.duree);
  return `<span class="cj-dos fam-${d.fam}${d.morte ? ' morte' : ''}"><span class="cjd-tete"><span class="cjd-no" aria-hidden="true">${d.prix}</span><span class="cjd-nom">${esc(d.nom)}</span></span>`
    + `${d.fx ? `<span class="cjd-fx">${esc(d.fx)}</span>` : ''}${tab ? `<span class="cjd-tab">${tab}</span>` : ''}${d.boite ? `<span class="cjd-boite${d.boite.ton ? ` ${d.boite.ton}` : ''}"><span class="cjd-long">${esc(d.boite.texte)}</span>${d.boite.court ? `<span class="cjd-court">${esc(d.boite.court)}</span>` : ''}</span>` : ''}`
    + `${d.jouer ? `<span class="cjd-pied cjd-jouer">${esc(typeof d.jouer === 'string' ? d.jouer : 'Touche : jouer')}</span>` : `<span class="cjd-pied"><span>${esc(d.usage)}</span><span aria-hidden="true">${'◆'.repeat(d.niveau || 0)}</span></span>`}</span>`;
}
/*
 * LE DOS TIENT DANS SON CARTON, QUEL QUE SOIT SON TEXTE (V36) : posé, il se mesure et cède dans l'ordre — son pied (l'usage et le niveau, qui restent sur la carte
 * en grand), puis la forme courte de sa boîte (« ✓ Condition remplie » ; la phrase entière est en grand), puis sa rangée « Coûte » — jusqu'à ce que rien ne
 * déborde. Mesuré, jamais deviné : un texte réécrit, une police qui casse ailleurs ne le font plus déborder (le 18 déc. 2026, une condition sur quatre lignes au
 * CI, sur trois ici, sortait du carton : le pied se décidait au compte des lettres).
 */
const CEDE = ['sans-pied', 'boite-courte', 'sans-cout'];
export function ajusterLesDos(racine) {
  // Toute la main d'un coup : on lit les hauteurs, puis on écrit ; carte par carte, l'écran se remesurait à chacune.
  let trop = [...racine.querySelectorAll('.cj-dos')];
  for (const d of trop) d.classList.remove(...CEDE);
  for (const c of CEDE) {
    trop = trop.filter(d => d.scrollHeight > d.clientHeight + 1);
    for (const d of trop) d.classList.add(c);
  }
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
