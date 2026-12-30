/*
 * CE QUE VAUT UNE CARTE À SON MOMENT DU PLAN (30 déc. 2026, l'audit des cartes ; JP : *continuer d'auditer, améliorer, autant les cartes*).
 * Sans navigateur : des soirs du malin à la bêta ; pour chaque moment qui vient et chaque carte qui s'y pose, le même match, sur la même graine,
 * avec elle et avec ce moment vide. La différence se compte en BUTS ATTENDUS (la somme des chances des lancers, `p`) : dix fois moins de
 * bruit que les buts ; un but dans un filet désert compte pour un. À côté, ce que le jeu en dit (`valeurDe` : l'ordre des cartes à l'écran et le plan d'office).
 * Limites : un but volé (Le vol, La muraille) compte encore comme un lancer dangereux, donc ces deux cartes se lisent trop bas ; les cartes qui
 * attendent un soir (le rival, la barbe, la bataille) ne sortent presque jamais.
 * Six patineurs se juge en matchs rattrapés, pas en buts : à un but de retard, le but de plus contre soi ne coûte presque rien.
 *
 *   CARTES=ombre,couvrir node scripts/mesure_plan.mjs     # GRAINES=101,102 ; SOIRS=20 par graine ; FOIS=3 matchs par soir (une minute)
 *   node scripts/mesure_plan.mjs                          # toutes les cartes : une demi-heure
 */
import fs from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';
import { soirsDuMalin, rouvrir } from './lib/run_robot.mjs';
import { preparerAuxCartes } from '../js/run.js';
import { CARTES, MOMENTS_DU_PLAN, vaAuMoment, porteursAuPlan, valeurDe, apercuDeCarte, jouerLeMatchACartes } from '../js/combat.js';
import { getPlayerKey } from '../js/sim.js';
import { chargerOrigines } from '../js/origines.js';

const lire = (cle, d) => (process.env[cle] || d).split(',').filter(Boolean), GRAINES = lire('GRAINES', '101,102').map(Number), SOIRS = Number(process.env.SOIRS || 20), FOIS = Number(process.env.FOIS || 3);
const voulues = lire('CARTES', ''), CLES = Object.keys(CARTES).filter(c => !voulues.length || voulues.includes(c)), comptes = {};
await chargerOrigines(JSON.parse(fs.readFileSync(new URL('../data/origines.json', import.meta.url), 'utf8')));
const attendus = (M, h) => M.journal.lancers.reduce((s, l) => s + (l.p ?? (l.but ? 1 : 0)) * (l.cote === h ? 1 : -1), 0);
let matchs = 0;
for (const g of GRAINES) for (const R0 of await soirsDuMalin(g, SOIRS)) {
  const S = rouvrir(R0);
  for (let n = 0; n < FOIS; n++) {
    const neuf = () => { const P = preparerAuxCartes(S); P.graine += `:plan${n}`; return P; };
    const poser = (k, cle) => { const P = neuf(), h = P.humain, p = cle && porteursAuPlan(P, h, cle)[0]; P[h].plan[k] = cle ? { id: `${h}:${k}`, cle, compte: 3, ...(p ? { qui: getPlayerKey(p.p) } : {}) } : null; return P; };
    const T = jouerLeMatchACartes(neuf()), h = T.humain; matchs++;
    for (const k of Object.keys(MOMENTS_DU_PLAN)) {
      const cles = CLES.filter(c => vaAuMoment(c, k));
      if (!cles.length || !T[h].planJoue.some(x => x.moment === k)) continue;
      const vide = attendus(jouerLeMatchACartes(poser(k, null)), h);
      for (const cle of cles) {
        const P = poser(k, cle), a = apercuDeCarte(P, P[h], P[h].plan[k]), M = jouerLeMatchACartes(P), parties = M[h].planJoue.filter(x => x.moment === k && !x.raison).length;
        if (!parties) continue;
        const o = comptes[`${k}|${cle}`] ||= { n: 0, d: 0, d2: 0, dit: 0 }, d = attendus(M, h) - vide;
        o.n += parties; o.d += d; o.d2 += d * d; o.dit += (a ? valeurDe(a) : 0) * parties;
      }
    }
  }
}
const lignes = Object.entries(comptes).map(([cle, o]) => ({ cle, n: o.n, vaut: o.d / o.n, erreur: Math.sqrt(o.d2) / o.n, dit: o.dit / o.n }));
for (const l of lignes) informer(l.cle, `${l.vaut.toFixed(3)} ± ${l.erreur.toFixed(3)} but par carte jouée · le jeu en dit ${l.dit.toFixed(3)} · ${l.n} jouées`);
const pieges = lignes.filter(l => !['vol', 'muraille', 'gardiensorti'].includes(l.cle.split('|')[1]) && l.vaut < -3 * l.erreur);
exiger('aucun piège : pas une carte sous zéro à trois erreurs types', lignes.length > 0 && !pieges.length, pieges.map(l => l.cle).join(', ') || `${lignes.length} paires, ${matchs} matchs`);
verdict();
