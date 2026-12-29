/*
 * SUR GLACE · CHACUN SON HOMME, JUGÉ (JP, 23 déc. 2026 : *la défensive, tout le monde chase la puck au lieu de spread entre les
 * joueurs*). Quelques matchs de l'IA contre l'IA, lus par scripts/mesure_couverture.mjs. Les bornes sont à mi-chemin entre
 * l'avant et l'après de la livraison du 24 déc. 2026 (40 matchs) : trois à la rondelle 11,6 → 5,1 %, l'homme seul 59 → 44 % ;
 * et l'attaque doit garder des joueurs ouverts (20 %), sinon tes passes en zone offensive s'étouffent.
 * LE PINCEMENT (JP, 29 déc. 2026 : *plus de pinch des défenseurs et attaquants qui les couvrent*) : une scène, la rondelle libre sur leur bande.
 *
 *   node scripts/check_couverture.mjs      (une minute ; MATCHS 10 ; GRAINE ; dans tout.mjs)
 */
import { mesurer } from './mesure_couverture.mjs';
import { exiger, informer, verdict } from './verdict.mjs';
import { nouveauMatch, avancer, parametresDuPatineur, parametresDuGardien, BLEUE, LIGNE_BUT, W } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';

const n = +(process.env.MATCHS || 10), S = mesurer({ n, graine: process.env.GRAINE || 'couverture-juge' });
const t = f => f(S.A) + f(S.B), pc = x => `${(100 * x).toFixed(1).replace('.', ',')} %`;
const trois = t(c => c.zones.chez.trois) / t(c => c.zones.chez.n), seul = t(c => c.dangerSeul) / t(c => c.danger), ouverts = t(c => c.demarques) / t(c => c.off);
exiger('chez eux, trois défenseurs ou plus sur la rondelle : rare (sous 8,5 %)', trois < 0.085, pc(trois));
exiger('l\'homme à 12 m de leur filet, laissé seul : moins d\'une fois sur deux', seul < 0.515, pc(seul));
exiger('l\'attaque garde des joueurs ouverts (plus de 13 %)', ouverts > 0.13, pc(ouverts));
informer('mesuré', `${n} matchs, ${(t(c => c.buts) / n / 2).toFixed(2).replace('.', ',')} buts par club`);

/* Notre pointe à `pres` m de la rondelle libre sur leur bande, le premier des leurs à `loin` m : descend-elle, et un avant tient-il sa place ? */
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [...['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + i, nom: `${tag}${poste}`, poste, ligne: 0, p: parametresDuPatineur({ cote: 11 }) })),
  ...[0, 1].map(i => ({ id: k0 + 20 + i, nom: `${tag}D${i}`, poste: 'D', ligne: 0, p: parametresDuPatineur({ cote: 11 }) }))], gardien: { nom: `${tag}G`, p: parametresDuGardien({ arrets: 12 }) } });
const scene = (graine, loin) => {
  const e = nouveauMatch({ graine, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  while (e.mej || e.arret || !e.enJeu) avancer(e, {}, 1 / 60);
  const a = e.equipes.A.attaque, sur = eq => e.patineurs.filter(s => s.surGlace && s.equipe === eq), A = sur('A'), B = sur('B'), D = A.filter(s => s.poste === 'D'), F = A.filter(s => s.poste !== 'D');
  const pose = (s, u, y) => Object.assign(s, { x: a * u, y, vx: 0, vy: 0, cap: a > 0 ? 0 : Math.PI });
  const u0 = BLEUE + 7, y0 = W / 2 - 1.5;
  pose(D[0], BLEUE + 1.8, 7); pose(D[1], BLEUE + 1.8, -5.5); pose(F[0], LIGNE_BUT + 1, 6); pose(F[1], LIGNE_BUT - 3, 0); pose(F[2], LIGNE_BUT - 9, 0);
  B.forEach((s, i) => pose(s, i ? LIGNE_BUT - 3 : u0 + loin * 0.8, i ? -7 + 3 * i : y0 - loin * 0.6));
  Object.assign(e.rondelle, { x: a * u0, y: y0, z: 0, vx: 0, vy: 0, vz: 0, porteur: null, passeDe: null, passeVers: null, dernier: { equipe: 'A', id: F[0].id, t: e.t } });
  let descend = false, couvert = false;
  for (let k = 0; k < 90; k++) {
    avancer(e, {}, 1 / 60);
    if (D[0].x * a > BLEUE + 4.5) descend = true;
    if (descend && F.some(s => s.x * a < BLEUE + 5.5)) couvert = true;
  }
  return { descend, couvert };
};
const seul40 = Array.from({ length: 40 }, (_, i) => scene(`pince-${i}`, 9)), presse40 = Array.from({ length: 40 }, (_, i) => scene(`pince-${i}`, 1.5));
const combien = (l, k) => l.filter(r => r[k]).length;
exiger('la rondelle libre sur leur bande, il y sera le premier : le défenseur pince (`PINCE`)', combien(seul40, 'descend') >= 36, `${combien(seul40, 'descend')} fois sur 40`);
exiger('… un attaquant remonte tenir sa place', combien(seul40, 'couvert') >= 36, `${combien(seul40, 'couvert')} fois sur 40`);
exiger('… un des leurs déjà dessus, il garde sa bleue', combien(presse40, 'descend') <= 10, `${combien(presse40, 'descend')} fois sur 40`);
verdict('Sur glace — la couverture');
