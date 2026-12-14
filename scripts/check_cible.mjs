/*
 * CE QU'UNE CARTE VISE (V35, tranche 2b, docs/refonte-v35-paquet.md § 3.8 ; JP, 13 déc. 2026 : *les trios et paires sont pas
 * toujours comptabilisés comme il faut, peut-être viser unité, trios ou whole squad*). Sans navigateur : le robot bâtisseur
 * joue une run bêta (scripts/lib/run_robot.mjs) ; ses premiers soirs se rejouent au match à cartes, au hasard de leur graine.
 *
 *   chaque carte offerte dit sa cible : un joueur, une unité (« ton 2e trio ») ou
 *   tout ton club ;
 *   un effet d'unité ne se dépense que quand son trio ou sa paire est sur la glace à forces égales : ce qu'il a dépensé
 *   est, à la seconde, la glace de cette unité depuis qu'il est posé, jamais plus que ses minutes ;
 *   les trois cibles se voient dans les soirs joués.
 *
 *   node scripts/check_cible.mjs          # SOIRS=14, GRAINE=7
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun, auHasard, DONNEES } from './lib/run_robot.mjs';
import { ouvrirSeance, figer, entamerLeMatch, matchACartes, noterLeGeste, paquetDuMatch } from '../js/run.js';
import { avancer, REGLE } from '../js/combat.js';

const SOIRS = Number(process.env.SOIRS || 14), GRAINE = Number(process.env.GRAINE || 7), ASSEZ = new Error('assez de soirs');
const gardes = [];
try { await jouerLaRun('malin', GRAINE, { beta: true, espion: (m, S) => { if (m !== 'soir') return; gardes.push(JSON.parse(JSON.stringify(figer(S)))); if (gardes.length >= SOIRS) throw ASSEZ; } }); } catch (e) { if (e !== ASSEZ) throw e; }

const vues = { joueur: 0, unite: 0, club: 0 }, muettes = [], comptes = [], horsMain = [], perdues = [];
let gardees = 0, arrets = 0;
let effets = 0, depenses = 0;
gardes.forEach((R0, n) => {
  const S = ouvrirSeance(DONNEES, JSON.parse(JSON.stringify(R0))), choisir = auHasard(`cible:${GRAINE}:${n}`);
  entamerLeMatch(S, paquetDuMatch(S.R, null));
  const M = matchACartes(S);
  let avant = null;
  for (let k = 0; !M.fini && k < 300; k++) {
    // TOUT SE PIGE, ET LA MAIN SE GARDE (JP, 14 déc. 2026) : une carte offerte est dans ta main ; ce que tu n'as pas joué y est encore à l'arrêt suivant.
    const main = M[M.humain].main; arrets++;
    if (main.length > REGLE.MAIN_MAX) perdues.push(`${main.length} cartes en main`);
    if (avant) for (const c of avant) { if (main.includes(c)) gardees++; else perdues.push(`${c.cle} a quitté la main sans être jouée`); }
    for (const o of M.attente.m[M.humain].options) {
      if (o.sorte !== 'carte') continue;
      if (!main.includes(o.carte)) horsMain.push(o.nom);
      if (o.vise) { vues[o.vise.sorte]++; if (!['joueur', 'unite', 'club'].includes(o.vise.sorte) || !o.vise.nom) muettes.push(`${o.nom} : ${JSON.stringify(o.vise)}`); }
      else muettes.push(`${o.nom} : aucune cible`);
    }
    const v = choisir(M, k), jouee = M.attente.m[M.humain].options.find(o => o.cle === v);
    avant = main.filter(c => !jouee || c !== jouee.carte);
    noterLeGeste(S, M, { carte: v }); avancer(M, v);
  }
  // La glace d'un trio depuis l'instant où l'effet est posé, à forces égales.
  for (const e of M.effets.filter(x => x.unite)) {
    effets++;
    const glace = M.presences.filter(P => P.t1 != null && P.t0 >= e.de - 1e-6 && P[e.unite.cote].sit === 'FE' && (e.unite.g === 'D' ? P[e.unite.cote].pd : P[e.unite.cote].u) === e.unite.u).reduce((a, P) => a + P.t1 - P.t0, 0);
    const depense = e.minutes - e.glace;
    if (depense > 0) depenses++;
    // L'effet s'arrête dans la présence où il s'épuise : il a dépensé toute sa glace, ou toute celle que le trio a jouée.
    if (depense < -1e-6 || depense > e.minutes + 1e-6 || (e.glace > 1e-6 && Math.abs(depense - glace) > 1e-3) || (e.glace <= 1e-6 && glace < e.minutes - 1e-3)) comptes.push(`${e.nom} : ${depense.toFixed(2)} dépensées pour ${glace.toFixed(2)} min de glace (${e.minutes} permises)`);
  }
});
exiger('chaque carte offerte dit sa cible', muettes.length === 0, muettes.slice(0, 4).join(' ; ') || `${vues.joueur + vues.unite + vues.club} options lues`);
exiger('les trois cibles se voient : un joueur, une unité, tout le club', vues.joueur > 0 && vues.unite > 0 && vues.club > 0, `joueur ${vues.joueur} · unité ${vues.unite} · club ${vues.club}`);
exiger('un effet d\'unité ne se dépense que sur la glace de son unité, jamais plus que ses minutes', comptes.length === 0 && depenses > 0, comptes.slice(0, 4).join(' ; ') || `${effets} effets d'unité posés, ${depenses} dépensés`);
exiger('tout se pige : aucune carte du paquet ne s\'offre sans être dans ta main', horsMain.length === 0, horsMain.slice(0, 4).join(' ; ') || `${arrets} arrêts lus`);
exiger(`la main se garde d'un arrêt à l'autre, ${REGLE.MAIN_MAX} cartes au plus`, perdues.length === 0 && gardees > 0, perdues.slice(0, 4).join(' ; ') || `${gardees} cartes gardées d'un arrêt au suivant`);
informer('la mesure', `${gardes.length} soirs de la graine ${GRAINE}`);
verdict();
