/*
 * LA CHANCE DITE (la revue jouée, 21 déc. 2026 : « 91 % · très dangereuse » ne disait pas combien une carte de chance marque).
 * Au plan de match (js/plan.js), une carte de chance dit « 1 sur 6 » : le chiffre vient du moteur (`part`, et le
 * lancer lu par `lireChance`, js/sim.js, sous un hasard à part). Ce juge le prouve, sur des soirs de runs à la bêta :
 *   1. lire la chance ne bouge aucun dé : les mêmes matchs, lus ou non, finissent pareil (pointage, lancers, dés, arrêts) ;
 *   2. dite, elle est vraie : les chances jouées marquent autant que la somme de ce qu'elles disaient (le rapport entre
 *      0,75 et 1,25, et dans ± 3 écarts-types).
 *
 *   node scripts/check_chance_dite.mjs          # GRAINES (6), vingt soirs chacune
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { soirsDuMalin, rouvrir } from './lib/run_robot.mjs';
import { matchACartes, preparerAuxCartes } from '../js/run.js';
import { jouerLeMatchACartes } from '../js/combat.js';
import { COMBAT_MOTEUR } from '../js/sim.js';

const GRAINES = Number(process.env.GRAINES || 6), G0 = Number(process.env.GRAINE0 || 900), gardes = [];
for (let g = 0; g < GRAINES; g++) gardes.push(...await soirsDuMalin(G0 + g, 20, S => S.R.matchs.length % 4 === 2));
const empreinte = M => `${M.pointage.A}-${M.pointage.B}|${M.journal.lancers.length}|${M.des.length}|${M.arrets.length}`;

let pareils = 0, dit = 0, varia = 0, marques = 0, chances = 0;
const lire = COMBAT_MOTEUR.lireChance, sans = new Set();
for (const R0 of gardes) {
  // Le même plan des deux côtés (il se bâtit sur ces chances) : seul le match se joue sans les lire.
  const M = matchACartes(rouvrir(R0)), h = M.humain, P = preparerAuxCartes(rouvrir(R0));
  COMBAT_MOTEUR.lireChance = undefined;
  const N = jouerLeMatchACartes(P);
  COMBAT_MOTEUR.lireChance = lire;
  if (empreinte(M) === empreinte(N)) pareils++;
  const jouees = new Set();
  for (const x of M[h].planJoue) {
    if (x.raison || x.option.but === null) { if (!x.raison && x.option.part) sans.add(x.cle); continue; }
    chances++; dit += x.option.but; varia += x.option.but * (1 - x.option.but); jouees.add(x.cle);
  }
  marques += M.journal.buts.filter(b => b.cote === h && jouees.has(b.carte)).length;
}
const ecart = Math.sqrt(varia), rapport = dit ? marques / dit : 0;
exiger('lire la chance ne bouge aucun dé du match : les mêmes soirs, lus ou non, finissent pareil', pareils === gardes.length, `${pareils} sur ${gardes.length} matchs`);
exiger('chaque chance de carte jouée dit sa chance de but', chances > 100 && !sans.size, `${chances} chances dites ; sans chiffre : ${[...sans].join(', ') || 'aucune'}`);
exiger('dite, elle est vraie : les chances jouées marquent ce qu\'elles disaient', rapport >= 0.75 && rapport <= 1.25 && Math.abs(marques - dit) <= 3 * ecart,
  `${marques} buts pour ${dit.toFixed(1)} dits (rapport ${rapport.toFixed(2)}, écart-type ${ecart.toFixed(1)})`);
informer('soirs rejoués', `${gardes.length}, de ${GRAINES} runs`);
verdict();
