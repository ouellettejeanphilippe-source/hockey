/*
 * CE QU'UNE CARTE VISE (V35, tranche 2b, docs/refonte-v35-paquet.md § 3.8 ; JP, 13 déc. 2026 : *les trios et paires sont pas
 * toujours comptabilisés comme il faut, peut-être viser unité, trios ou whole squad*). Sans navigateur : des soirs du malin à la
 * bêta (scripts/lib/run_robot.mjs), un plan au hasard à chacun.
 *
 *   chaque carte que ton club peut porter dit sa cible : un joueur, une unité (« ton 2e trio ») ou tout ton club ;
 *   un effet d'unité ne se dépense que quand son trio ou sa paire est sur la glace à forces égales : ce qu'il a dépensé
 *   est, à la seconde, la glace de cette unité depuis qu'il est posé, jamais plus que ses minutes ;
 *   les trois cibles se voient dans les soirs joués.
 *
 *   node scripts/check_cible.mjs          # SOIRS=14, GRAINE=7
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { soirsDuMalin, rouvrir, planAuHasard } from './lib/run_robot.mjs';
import { preparerAuxCartes } from '../js/run.js';
import { CARTES, apercuDeCarte, jouerLeMatchACartes } from '../js/combat.js';

const SOIRS = Number(process.env.SOIRS || 14), GRAINE = Number(process.env.GRAINE || 7);
const gardes = await soirsDuMalin(GRAINE, SOIRS);
const vues = { joueur: 0, unite: 0, club: 0 }, muettes = [], comptes = [];
let effets = 0, depenses = 0;
gardes.forEach((R0, n) => {
  const S = rouvrir(R0);
  planAuHasard(S, `cible:${GRAINE}:${n}`);
  const P = preparerAuxCartes(S);
  for (const cle of Object.keys(CARTES)) {
    const o = apercuDeCarte(P, P[P.humain], { id: 'essai', cle });
    if (!o) continue;
    if (!o.vise || !(o.vise.sorte in vues) || !o.vise.nom) muettes.push(`${CARTES[cle].nom} : ${JSON.stringify(o.vise)}`); else vues[o.vise.sorte]++;
  }
  const M = jouerLeMatchACartes(P);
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
exiger('chaque carte que ton club peut jouer dit sa cible', muettes.length === 0, muettes.slice(0, 4).join(' ; ') || `${vues.joueur + vues.unite + vues.club} aperçus lus`);
exiger('les trois cibles se voient : un joueur, une unité, tout le club', vues.joueur > 0 && vues.unite > 0 && vues.club > 0, `joueur ${vues.joueur} · unité ${vues.unite} · club ${vues.club}`);
exiger('un effet d\'unité ne se dépense que sur la glace de son unité, jamais plus que ses minutes', comptes.length === 0 && depenses > 0, comptes.slice(0, 4).join(' ; ') || `${effets} effets d'unité posés, ${depenses} dépensés`);
informer('la mesure', `${gardes.length} soirs de la graine ${GRAINE}`);
verdict();
