/*
 * LE DERNIER CHANGEMENT (V35, docs/refonte-v35-maths-a.md, la règle 3 ; Stackelberg, 1934 : celui qui choisit en second voit
 * le coup de l'autre). Au match à cartes, le visiteur choisit d'abord. Chez toi, l'arrêt te montre ce qu'ils jouent avant
 * ton choix ; sur la route, leur robot lit la classe de ta carte (attaque, fermé, dur), jamais la carte. Sans navigateur :
 * des matchs à cartes pris dans huit runs en bêta (deux avant le 19 déc.), ton côté joué par le robot qui lit, un paquet de vingt tiré à la graine.
 *
 *   1. chez toi, ce que l'arrêt annonce d'eux est ce qu'ils jouent, à chaque arrêt ;
 *   2. sur la route, l'arrêt n'annonce rien d'eux ;
 *   3. sur la route, quand tu attaques, ils y répondent plus souvent que chez toi, où ils ont choisi avant toi ;
 *   4. le même match rejoué donne le même pointage (leur second choix ne tire pas sur les dés du match).
 *
 *   node scripts/check_dernier.mjs          # GRAINES (huit), SOIRS (quarante par run)
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun, DONNEES } from './lib/run_robot.mjs';
import { ouvrirSeance, figer, entamerLeMatch, matchACartes, noterLeGeste } from '../js/run.js';
import { avancer, CARTES, choixDuRobot } from '../js/combat.js';

// LE HASARD D'UNE RUN NE DÉCIDE PAS (19 déc. 2026) : cent matchs pris dans deux runs (7 et 11) faisaient de « 10 points au moins » une
// loterie : 17 points sur main, 8 sur une branche qui ne touchait qu'aux histoires de la run. Les matchs pris dans huit runs, la
// même borne, jugée sur toutes leurs attaques. `GRAINES`, `SOIRS` (par run).
const GRAINES = (process.env.GRAINES || '7,11,13,21,3,5,17,29').split(',').map(Number), SOIRS = Number(process.env.SOIRS || 40), ASSEZ = new Error('assez'), REPONSES = ['ombre', 'bloc', 'ferme', 'unite'];
const cles = Object.keys(CARTES).filter(k => CARTES[k].famille !== 'maudite');
const vu = { dom: { arrets: 0, annonces: 0, faux: 0, att: 0, rep: 0, matchs: 0, pour: 0, contre: 0 }, route: { arrets: 0, annonces: 0, att: 0, rep: 0, matchs: 0, pour: 0, contre: 0 }, pareil: true, matchs: 0 };
function jouer(R0, graine) {
  const S = ouvrirSeance(DONNEES, JSON.parse(JSON.stringify(R0)));
  const de = (() => { let s = graine; return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296; })();
  entamerLeMatch(S, Array.from({ length: 20 }, () => ({ cle: cles[Math.floor(de() * cles.length)] })));
  const M = matchACartes(S), h = M.humain, o = h === 'A' ? 'B' : 'A', w = h === M.local ? vu.dom : vu.route;
  for (let k = 0; !M.fini && k < 400; k++) {
    const m = M.attente.m[h], v = choixDuRobot(M, de), annonce = m.eux.joue, intention = !!m.eux.intention, offertes = M.attente.m[o].options;
    const miennes = [].concat(v).map(cle => (m.options.find(y => y.cle === cle) || {}).classe);
    noterLeGeste(S, M, { carte: v }); avancer(M, v);
    const A = M.arrets[M.arrets.length - 1], eux = A.cartes[o], joues = [eux, ...eux.plus].filter(y => y.sorte !== 'coach' && y.sorte !== 'intention');
    w.arrets++;
    if (annonce) { w.annonces++; if (h === M.local && (annonce.length !== joues.length || annonce.some((y, i) => y.nom !== joues[i].nom))) w.faux++; }
    else if (h === M.local && !intention && joues.length) w.faux++;
    if (miennes.includes('att') && !intention) { w.att++; if ([eux, ...eux.plus].some(y => { const op = offertes.find(z => z.cle === y.cle); return op && REPONSES.includes(op.classe); })) w.rep++; }
  }
  const pour = M.journal.buts.filter(b => b.cote === h).length, contre = M.journal.buts.filter(b => b.cote === o).length;
  w.matchs++; w.pour += pour; w.contre += contre;
  return `${pour}-${contre}`;
}
for (const GR of GRAINES) {
  const gardes = [];
  try { await jouerLaRun('malin', GR, { beta: true, espion: (m, S) => { if (m !== 'soir') return; gardes.push(JSON.parse(JSON.stringify(figer(S)))); if (gardes.length >= SOIRS) throw ASSEZ; } }); } catch (e) { if (e !== ASSEZ) throw e; }
  gardes.forEach((R0, n) => {
    const a = jouer(R0, GR * 1000 + n); vu.matchs++;
    if (n < 3) { const garde = JSON.parse(JSON.stringify(vu)); const b = jouer(R0, GR * 1000 + n); Object.assign(vu, garde); if (a !== b) vu.pareil = false; }
  });
}
informer('le pointage par match, pour et contre', `chez toi ${(vu.dom.pour / vu.dom.matchs).toFixed(2)}-${(vu.dom.contre / vu.dom.matchs).toFixed(2)} (${vu.dom.matchs} matchs) · sur la route ${(vu.route.pour / vu.route.matchs).toFixed(2)}-${(vu.route.contre / vu.route.matchs).toFixed(2)} (${vu.route.matchs} matchs)`);
const pc = (a, b) => (b ? `${Math.round(100 * a / b)} %` : '—');
informer('les matchs', `${vu.matchs} matchs · ${vu.dom.arrets} arrêts chez toi, ${vu.route.arrets} sur la route`);
exiger('chez toi, ce que l\'arrêt annonce d\'eux est ce qu\'ils jouent', vu.dom.arrets > 50 && vu.dom.annonces > 50 && vu.dom.faux === 0, `${vu.dom.annonces} annonces sur ${vu.dom.arrets} arrêts, ${vu.dom.faux} fausses`);
exiger('sur la route, l\'arrêt n\'annonce rien d\'eux', vu.route.arrets > 50 && vu.route.annonces === 0, `${vu.route.annonces} annonces sur ${vu.route.arrets} arrêts`);
// 10 points depuis le 19 déc. 2026 (V36, tranche 3) : le robot garde maintenant son option d'office avec ses cartes, comme toi ; chez lui, elle
// envoie souvent son unité, ce qui compte pour une réponse jouée à l'aveugle (15 points sur l'ancien robot, qui la perdait en jouant une carte).
exiger('sur la route, ils répondent nettement plus souvent à ton attaque que chez toi (10 points au moins)', vu.route.att >= 30 && vu.dom.att >= 30 && vu.route.rep / vu.route.att >= vu.dom.rep / vu.dom.att + 0.10, `sur la route ${pc(vu.route.rep, vu.route.att)} de ${vu.route.att} attaques · chez toi ${pc(vu.dom.rep, vu.dom.att)} de ${vu.dom.att}`);
exiger('le même match rejoué donne le même pointage', vu.pareil);
verdict('Le dernier changement : chez toi tu vois leurs cartes, sur la route ils lisent ta classe');
