/*
 * LA FORCE REPART À ZÉRO (V36, tranche 2, docs/refonte-v36-banque-de-cartes.md § 3.7 ; JP, 18 déc. 2026, sur carte : *la force
 * ne passe pas d'une run à l'autre : tout repart à zéro*). Sans navigateur : le robot bâtisseur joue deux runs · bêta de suite,
 * par les fonctions de l'écran (scripts/lib/run_robot.mjs), sa collection passée de l'une à l'autre comme le cartable la garde.
 *
 *   une run neuve part sans force à elle : ni charge d'adjoint, ni maudite, ni compte, ni bonus, et le lot de départ au paquet ;
 *   la première run en gagne (ses pochettes, ses gros matchs) et la garde à elle (`R.charges`, `R.maudites`, `R.comptes`,
 *   `R.bonus`) ; sa collection, gardée puis relue, n'est que l'album et les jetons ;
 *   la seconde run se joue coup pour coup pareil derrière la première et derrière une collection neuve : la même force, le
 *   même paquet, les mêmes résultats.
 *
 *   node scripts/check_repart.mjs          # SOIRS=21 (le premier quart), GRAINE=7
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun, DONNEES } from './lib/run_robot.mjs';
import { creerLaRun, figer } from '../js/run.js';
import { collectionNeuve, relireLaCollection, paquetDeDepart } from '../js/collection.js';

const SOIRS = Number(process.env.SOIRS || 21), GRAINE = Number(process.env.GRAINE || 7), ASSEZ = new Error('assez de soirs');
const FORCE = ['charges', 'maudites', 'comptes', 'bonus'];
const vide = R => Object.keys(R.charges || {}).length === 0 && Object.keys(R.maudites || {}).length === 0 && Object.keys(R.comptes || {}).length === 0 && !(R.bonus || {}).plus && !(R.bonus || {}).garantie;
const forceDe = R => Object.fromEntries(FORCE.map(k => [k, R[k] || null]));
const dit = R => `charges ${JSON.stringify(R.charges || {})} · maudites ${JSON.stringify(R.maudites || {})} · comptes ${JSON.stringify(R.comptes || {})} · bonus ${JSON.stringify(R.bonus || {})}`;

/* Le premier quart d'une run · bêta du bâtisseur, sa collection `J` passée à ses pochettes ; rend la séance au dernier soir. */
async function premierQuart(graine, J) {
  let fin = null;
  try { await jouerLaRun('malin', graine, { beta: true, collection: J, espion: (m, S) => { if (m === 'match' && S.R.matchs.length >= SOIRS) { fin = S; throw ASSEZ; } } }); } catch (e) { if (e !== ASSEZ) throw e; }
  return fin;
}
// Le cartable garde la collection en texte, et la relit (js/cartable.js `garderLeJeu`, `jeuDuCartable`).
const parLeCartable = J => relireLaCollection(JSON.parse(JSON.stringify(J)));

/* ---------- une run neuve ---------- */
const neuve = creerLaRun(DONNEES, { graine: 'force:neuve', coach: { cle: 'tortue' }, cartes: true }).R;
exiger('une run neuve part sans force : ni charge, ni maudite, ni compte, ni bonus, le lot de départ au paquet',
  FORCE.every(k => k in neuve) && vide(neuve) && JSON.stringify(neuve.paquet) === JSON.stringify(paquetDeDepart()), dit(neuve));

/* ---------- deux runs de suite ---------- */
// Un quart sans gros match gagné ni carte à charges ne donne pas de force (la graine 7, moteur S150) : trois graines au plus, la première qui en donne.
const enCartes = J => Object.values(J.cartes).reduce((a, x) => a + x.n, 0);
let J, S1, album0;
for (let g = GRAINE; g < GRAINE + 3 && (!S1 || vide(S1.R)); g++) { J = collectionNeuve(); album0 = enCartes(J); S1 = await premierQuart(g, J); }
const R1 = figer(S1), J1 = parLeCartable(J), album1 = enCartes(J1);
exiger('la première run gagne de la force, et la garde à elle', !vide(R1), `${R1.matchs.length} matchs, ${R1.achats} pochettes : ${dit(R1)}`);
exiger('sa collection, gardée puis relue, n\'est que l\'album et les jetons (l\'album a grandi de ses pochettes)',
  Object.keys(J1).sort().join() === 'cartes,jetons' && Object.values(J1.cartes).every(x => Object.keys(x).sort().join() === 'n,niv') && album1 > album0, `${album0} → ${album1} exemplaires`);
const Sa = await premierQuart(GRAINE + 3, J1), Sb = await premierQuart(GRAINE + 3, collectionNeuve());
const projection = R => JSON.stringify({ force: forceDe(R), paquet: R.paquet, achetees: R.achetees, jetons: R.jetons, matchs: R.matchs });
const Ra = figer(Sa), Rb = figer(Sb);
exiger('la seconde run se joue pareil derrière la première et derrière une collection neuve : la même force, le même paquet, les mêmes résultats',
  projection(Ra) === projection(Rb), `${Ra.matchs.length} matchs ; ${dit(Ra)}`);
informer('la mesure', `${SOIRS} soirs par run, graines ${GRAINE} et ${GRAINE + 3}`);
verdict('La force repart à zéro');
