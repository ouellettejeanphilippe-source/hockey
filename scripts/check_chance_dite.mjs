/*
 * LA CHANCE DITE (la revue jouée, 21 déc. 2026 : « 91 % · très dangereuse » ne disait pas combien une carte de chance marque).
 * Le dos d'une carte de chance dit « part 91 % · but 1 sur 6 » : les deux chiffres viennent du moteur (`part`, et le
 * lancer lu par `lireChance`, js/sim.js, sous un hasard à part). Ce juge le prouve, sur des soirs de runs à la bêta :
 *   1. lire la chance ne bouge aucun dé : les mêmes matchs, lus ou non, finissent pareil (pointage, lancers, dés, arrêts) ;
 *   2. dite, elle est vraie : les chances jouées marquent autant que la somme de ce qu'elles disaient (le rapport entre
 *      0,75 et 1,25, et dans ± 3 écarts-types) ;
 *   3. elle tient au dos : « part 91 % · but 1 sur 6 », 32 signes au plus.
 *
 *   node scripts/check_chance_dite.mjs          # GRAINES (6), vingt soirs chacune
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun, DONNEES } from './lib/run_robot.mjs';
import { ouvrirSeance, figer, entamerLeMatch, matchACartes, paquetDuMatch } from '../js/run.js';
import { avancer } from '../js/combat.js';
import { COMBAT_MOTEUR } from '../js/sim.js';
import { surN } from '../js/arret.js';

const GRAINES = Number(process.env.GRAINES || 6), ASSEZ = new Error('assez'), gardes = [];
for (let g = 0; g < GRAINES; g++) {
  let k = 0;
  try { await jouerLaRun('malin', 900 + g, { beta: true, espion: (m, S) => { if (m !== 'soir') return; if (S.R.matchs.length % 4 === 2) gardes.push(JSON.parse(JSON.stringify(figer(S)))); if (++k >= 80) throw ASSEZ; } }); } catch (e) { if (e !== ASSEZ) throw e; }
}
const ouvrir = R0 => { const S = ouvrirSeance(DONNEES, JSON.parse(JSON.stringify(R0))); entamerLeMatch(S, paquetDuMatch(S.R), S.R.charges || {}); return matchACartes(S); };
const empreinte = M => `${M.pointage.A}-${M.pointage.B}|${M.journal.lancers.length}|${M.des.length}|${M.arrets.length}`;

/* Le robot joue sa chance de carte la plus haute quand il en a une, sinon la première option : la même règle, lu ou non. */
function jouer(R0) {
  const M = ouvrir(R0), h = M.humain, dites = [];
  for (let n = 0; !M.fini && n < 400; n++) {
    const os = M.attente.m[h].options, ch = os.filter(o => o.sorte === 'carte' && o.part).sort((a, b) => b.part - a.part || (a.cle < b.cle ? -1 : 1));
    const o = ch[0] || os[0];
    if (ch[0]) dites.push({ but: o.but, cle: o.carte.cle, n: M.journal.buts.filter(b => b.cote === h && b.carte === o.carte.cle).length });
    avancer(M, o.cle);
  }
  // Le but de chaque chance : un but de son côté, de sa carte, compté après coup.
  const parCarte = {};
  for (const b of M.journal.buts) if (b.cote === h && b.carte) parCarte[b.carte] = (parCarte[b.carte] || 0) + 1;
  return { M, dites, parCarte };
}

let pareils = 0, dit = 0, varia = 0, marques = 0, chances = 0, sans = 0, longue = '';
const lire = COMBAT_MOTEUR.lireChance;
for (const R0 of gardes) {
  const a = jouer(R0);
  COMBAT_MOTEUR.lireChance = undefined;
  const b = jouer(R0);
  COMBAT_MOTEUR.lireChance = lire;
  if (empreinte(a.M) === empreinte(b.M)) pareils++;
  for (const d of a.dites) { if (d.but == null) { sans++; (globalThis.SANS ||= new Set()).add(d.cle); continue; } chances++; dit += d.but; varia += d.but * (1 - d.but); const t = `part 91 % · but ${surN(d.but)}`; if (t.length > longue.length) longue = t; }
  marques += Object.values(a.parCarte).reduce((x, y) => x + y, 0);
}
const ecart = Math.sqrt(varia), rapport = dit ? marques / dit : 0;
exiger('lire la chance ne bouge aucun dé du match : les mêmes soirs, lus ou non, finissent pareil', pareils === gardes.length, `${pareils} sur ${gardes.length} matchs`);
exiger('chaque chance de carte jouée dit sa chance de but', chances > 100 && sans === 0, `${chances} chances dites, ${sans} sans chiffre`);
exiger('dite, elle est vraie : les chances jouées marquent ce qu\'elles disaient', rapport >= 0.75 && rapport <= 1.25 && Math.abs(marques - dit) <= 3 * ecart,
  `${marques} buts pour ${dit.toFixed(1)} dits (rapport ${rapport.toFixed(2)}, écart-type ${ecart.toFixed(1)})`);
exiger('elle tient au dos d\'une carte : 32 signes au plus', longue.length <= 32, `« ${longue} », ${longue.length} signes`);
if (globalThis.SANS) informer('les cartes sans chiffre', [...globalThis.SANS].join(', ')); informer('soirs rejoués', `${gardes.length}, de ${GRAINES} runs`);
verdict();
