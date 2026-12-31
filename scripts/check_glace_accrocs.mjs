/*
 * SUR GLACE, LES ACCROCS (JP, 31 déc. 2026, sur carte : « La chasse aux défauts ») : ce qu'une saison rejouée en simulation a montré figé.
 *   le filet      le porteur s'arrête derrière son but : un adversaire en fait le tour et vient le presser ;
 *   la rondelle   une passe coupée à son départ, sans élan : quelqu'un la ramasse, même celui qui avait perdu son duel.
 *
 *   node scripts/check_glace_accrocs.mjs      (dix secondes ; RACINE, un autre dossier du jeu à comparer)
 */
import { borne, verdict } from './verdict.mjs';
import { shard } from './lib/shards.mjs';
import { clubDeGlace } from './lib/clubs_glace.mjs';
const J = process.env.RACINE ? `${process.env.RACINE}/js` : '../js';
const { nouveauMatch, avancer, surGlace, LIGNE_BUT } = await import(`${J}/physique.js`), { decisionIA } = await import(`${J}/glace-ia.js`);
const DT = 1 / 60, S = shard('1995-96'), club = tag => clubDeGlace(tag, S.byTeam[tag], S.players), hyp = Math.hypot;
/* Un match lancé depuis `s` secondes, le jeu en marche. */
function enJeu(graine, s) {
  const e = nouveauMatch({ graine, A: club('WIN'), B: club('LAK'), periode: 120, humain: 'A', ia: decisionIA });
  for (let k = 0; k < s * 60 || (k < 9000 && (e.arret || e.mej || !e.enJeu)); k++) avancer(e, {}, DT);
  return e;
}
const poser = (s, x, y, cap) => Object.assign(s, { x, y, cap, vx: 0, vy: 0, auSol: 0, memo: null });

console.log('\nLe porteur arrêté derrière son but');
const attentes = [];
for (let g = 0; g < 12; g++) {
  const e = enJeu(`accroc-${g}`, 5 + g), a = e.equipes.A.attaque, R = e.rondelle, c = e.patineurs.find(p => p.id === e.controles.A), y = (g % 3 - 1) * 0.8;
  poser(c, -a * (LIGNE_BUT + 2.2), y, a > 0 ? 0 : Math.PI);
  Object.assign(R, { porteur: c.id, x: -a * (LIGNE_BUT + 1.2), y, vx: 0, vy: 0, passeDe: null, passeVers: null });
  surGlace(e, 'B').forEach((q, i) => poser(q, -a * [LIGNE_BUT - 4, 16, 16, 6, 6][i], [0, -6, 6, -3, 3][i], a > 0 ? Math.PI : 0));
  let t = 0;
  for (; t < 15 && R.porteur === c.id && !e.arret; t += DT) {
    avancer(e, { [c.id]: { x: 0, y: 0 } }, DT);
    if (surGlace(e, 'B').some(q => -q.x * a > LIGNE_BUT + 0.5 && hyp(q.x - c.x, q.y - c.y) < 1.6)) break;
  }
  attentes.push(t);
}
borne('le plus long avant qu\'un adversaire soit sur lui, derrière le but', Math.max(...attentes), 0, 4, ' s');

console.log('\nLa passe coupée à son départ');
const seules = [];
for (let g = 0; g < 12; g++) {
  const e = enJeu(`accroc-passe-${g}`, 5 + g), R = e.rondelle, [de, vers] = surGlace(e, 'A'), B = surGlace(e, 'B');
  surGlace(e, 'A').forEach((s, i) => poser(s, -20 + i, i % 2 ? 9 : -9, 0));
  B.forEach((q, i) => poser(q, i < 2 ? 0.8 : 12, i < 2 ? i - 0.5 : i * 3 - 9, Math.PI));
  // la rondelle presque morte aux pieds de deux adversaires qui ont tous les deux perdu leur duel, la passe encore « partie »
  Object.assign(R, { porteur: null, x: 0, y: 0, z: 0, vx: 0.4, vy: 0, vz: 0, passeDe: de.id, passeVers: vers.id, passeVive: false, duels: Object.fromEntries(B.map(q => [q.id, false])) });
  let t = 0;
  for (; t < 6 && R.porteur == null && !e.arret; t += DT) avancer(e, {}, DT);
  seules.push(t);
}
borne('le plus long avant que quelqu\'un la ramasse', Math.max(...seules), 0, 1.4, ' s');
console.log(`  ${attentes.map(t => t.toFixed(1)).join(' ')} | ${seules.map(t => t.toFixed(1)).join(' ')}`);
verdict();
