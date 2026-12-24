/*
 * SUR GLACE · CHACUN SON HOMME, JUGÉ (JP, 23 déc. 2026 : *la défensive, tout le monde chase la puck au lieu de spread entre les
 * joueurs*). Quelques matchs de l'IA contre l'IA, lus par scripts/mesure_couverture.mjs. Les bornes sont à mi-chemin entre
 * l'avant et l'après de la livraison du 24 déc. 2026 (40 matchs) : trois à la rondelle 11,6 → 5,1 %, l'homme seul 59 → 44 % ;
 * et l'attaque doit garder des joueurs ouverts (20 %), sinon tes passes en zone offensive s'étouffent.
 *
 *   node scripts/check_couverture.mjs      (une minute ; MATCHS 10 ; GRAINE ; dans tout.mjs)
 */
import { mesurer } from './mesure_couverture.mjs';
import { exiger, informer, verdict } from './verdict.mjs';

const n = +(process.env.MATCHS || 10), S = mesurer({ n, graine: process.env.GRAINE || 'couverture-juge' });
const t = f => f(S.A) + f(S.B), pc = x => `${(100 * x).toFixed(1).replace('.', ',')} %`;
const trois = t(c => c.zones.chez.trois) / t(c => c.zones.chez.n), seul = t(c => c.dangerSeul) / t(c => c.danger), ouverts = t(c => c.demarques) / t(c => c.off);
exiger('chez eux, trois défenseurs ou plus sur la rondelle : rare (sous 8,5 %)', trois < 0.085, pc(trois));
exiger('l\'homme à 12 m de leur filet, laissé seul : moins d\'une fois sur deux', seul < 0.515, pc(seul));
exiger('l\'attaque garde des joueurs ouverts (plus de 13 %)', ouverts > 0.13, pc(ouverts));
informer('mesuré', `${n} matchs, ${(t(c => c.buts) / n / 2).toFixed(2).replace('.', ',')} buts par club`);
verdict('Sur glace — la couverture');
