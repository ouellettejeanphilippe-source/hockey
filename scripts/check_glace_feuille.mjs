/*
 * LA FEUILLE DE MATCH DE SUR GLACE DIT VRAI (la revue du 21 déc. 2026, cinq matchs au doigt). Des matchs de l'IA contre l'IA,
 * comme check_camera, des clubs et des gardiens de forces diverses :
 *
 *   le marqueur      chaque but (hors tirs de barrage) a un marqueur du club qui marque ; un but dans son propre filet va au
 *                    dernier attaquant qui a touché la rondelle, comme au hockey (avant : 4 buts sur 9 sans nom) ;
 *   les étoiles      la première étoile ne va à un gardien que s'il a volé le match : vainqueur, et un jeu blanc, ou au moins
 *                    `VOL.taux` d'arrêts sur `VOL.tirs` tirs au moins (avant : un gardien la prenait dans 4 matchs sur 5,
 *                    même le perdant qui en accordait trois).
 *
 *   node scripts/check_glace_feuille.mjs        (FEUILLE_MATCHS, 12 par défaut ; une minute)
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { nouveauMatch, avancer, parametresDuPatineur, parametresDuGardien } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';

const DT = 1 / 60, N = +(process.env.FEUILLE_MATCHS || 12);
const VOL = { taux: 0.93, tirs: 20 };   // le gardien qui vole le match (la revue : « un jeu blanc, un haut taux d'arrêts dans la victoire »)
const club = (tag, k0, force, gardien) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: force + ((l * 3 + i) % 5), tir: force + (i * 3) % 6, jeu: force + (l * 5) % 7 }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: force, robustesse: 14, poidsLb: 210 }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: gardien }) } });

let buts = 0, sansMarqueur = 0, mauvaisClub = 0, matchs = 0;
const premieres = [];
for (let g = 0; g < N; g++) {
  const e = nouveauMatch({ graine: `feuille-${g}`, A: club('AAA', 100, 7 + (g % 4), 8 + (g * 5) % 9), B: club('BBB', 200, 9 - (g % 3), 8 + (g * 3) % 9), periode: 120, humain: null, ia: decisionIA });
  let pas = 0;
  while (!e.match.fini && pas < 120 * 60 * 16) { pas++; avancer(e, {}, DT); }
  if (!e.match.fini) continue;
  matchs++;
  const M = e.match;
  for (const j of M.journal) {
    if (j.fusillade) continue;
    buts++;
    if (!j.qui) sansMarqueur++;
    else if (e.patineurs.find(s => s.id === j.qui)?.equipe !== j.equipe) mauvaisClub++;
  }
  const p = M.etoiles[0];
  if (p) {
    const gd = p.gardien && e.gardiens.find(x => `G:${x.equipe}` === p.id);
    const accordes = gd ? M.pointage[gd.equipe === 'A' ? 'B' : 'A'] : 0, tirs = gd ? gd.arrets + accordes : 0;
    const vole = !!gd && M.vainqueur === gd.equipe && gd.arrets > 0 && (accordes === 0 || (tirs >= VOL.tirs && gd.arrets / tirs >= VOL.taux));
    premieres.push({ gardien: !!gd, vole, mot: gd ? `${gd.nom} ${M.vainqueur === gd.equipe ? 'vainqueur' : 'perdant'}, ${gd.arrets} arrêts, ${accordes} contre` : `${p.nom}` });
  }
}
const gardiens = premieres.filter(x => x.gardien), sansVol = gardiens.filter(x => !x.vole);
informer('les matchs', `${matchs} finis sur ${N} ; ${buts} buts`);
informer('la première étoile à un gardien', `${gardiens.length} matchs sur ${premieres.length} : ${gardiens.map(x => x.mot).join(' · ') || 'aucun'}`);
exiger('chaque but a son marqueur', buts > 0 && !sansMarqueur, `${sansMarqueur} buts sans marqueur sur ${buts}`);
exiger('le marqueur est du club qui marque', !mauvaisClub, `${mauvaisClub} buts`);
exiger('la première étoile ne va à un gardien que s\'il a volé le match', premieres.length === matchs && !sansVol.length, sansVol.map(x => x.mot).join(' · '));
verdict('La feuille de match dit vrai (Sur glace)');
