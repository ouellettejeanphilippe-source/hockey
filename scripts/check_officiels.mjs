/*
 * LES OFFICIELS ET L'ARRÊT DE JEU DE SUR GLACE (JP, 25 déc. 2026 ; docs/decisions.md) — js/glace-officiels.js et `seReplacer` (js/physique.js), les
 * fonctions mêmes que l'écran appelle : ils patinent dans la glace, sans saut ; le juge de lignes porte la rondelle au point ; entre le sifflet et la
 * mise en jeu, les joueurs vont à leur place au lieu de patiner sur place ; rien ne touche au moteur.
 *
 *   node scripts/check_officiels.mjs      (instantané ; dans tout.mjs)
 */
import { lesOfficiels, menerLesOfficiels, rendreLesOfficiels } from '../js/glace-officiels.js';
import { nouveauMatch, avancer, seReplacer, parametresDuPatineur, parametresDuGardien, L, W, COIN, BLEUE } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { exiger, verdict } from './verdict.mjs';

const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 10, tir: 10, jeu: 10 }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9 }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });
const match = graine => nouveauMatch({ graine, A: club('AAA', 100), B: club('BBB', 200), periode: 300, humain: null, ia: decisionIA });
const DT = 1 / 60, corps = e => [...e.patineurs.filter(s => s.surGlace), ...e.gardiens.filter(g => !g.retire)];
exiger('un arbitre et deux juges de lignes ; deux arbitres depuis 1999-2000', ['1984-85', '1999-00', '2024-25'].map(a => lesOfficiels(a).map(o => o.role[0]).join('')).join() === 'ajj,aajj,aajj');

/* Un vrai match, IA contre IA, ses officiels à côté : trois minutes, plus s'il n'a pas encore eu quatre arrêts. */
const e = match('officiels'), l = lesOfficiels('2024-25');
let dedans = true, intacts = true, vite = 0, saut = 0, arrets = 0, portees = 0, rendus = 0, loin = 0, images = 0, surPlace = 0, mesures = 0, attente = null;
for (let i = 0; (i < 60 * 180 || arrets < 4) && i < 60 * 900 && !e.match.fini; i++) {
  avancer(e, {}, DT);
  const avant = l.map(o => [o.x, o.y]), cliche = i % 600 ? null : JSON.stringify(corps(e).map(s => [s.x, s.y, s.vx, s.vy]));
  const main = menerLesOfficiels(l, e, corps(e), DT);
  if (cliche) intacts &&= cliche === JSON.stringify(corps(e).map(s => [s.x, s.y, s.vx, s.vy]));
  l.forEach((o, k) => { const u = Math.abs(o.x) - (L / 2 - COIN), v = Math.abs(o.y) - (W / 2 - COIN); dedans &&= Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - COIN < -1; const d = Math.hypot(o.x - avant[k][0], o.y - avant[k][1]); saut = Math.max(saut, d); vite = Math.max(vite, d / DT); });
  if (!e.arret && !e.mej) { images++; for (const o of l) if (o.role === 'juge') loin += Math.abs(o.x - o.ligne * BLEUE) < 6; }
  if (e.arret && e.arret.point && e.arret.genre !== 'but' && e.arret.genre !== 'periode') {
    if (attente !== e.arret) { attente = e.arret; arrets++; }
    // celui qui a la foulée avance, celui qui n'avance pas n'a pas la foulée
    for (const s of e.patineurs) if (s.surGlace && e.arret.depuis > 0.5) { mesures++; surPlace += s.pousse > 0.1 && Math.hypot(s.vx, s.vy) < 0.3; }
  }
  if (main) portees++;
}
exiger('ils ne touchent ni aux joueurs ni à la rondelle', intacts);
exiger('ils patinent dans la glace arrondie, à 1 m de la bande au moins, sans saut', dedans && saut < 0.13 && vite <= 7.2, `${vite.toFixed(1)} m/s au plus`);
exiger('le jeu en marche, les juges de lignes gardent leur ligne bleue', loin / (2 * images) > 0.85, `${Math.round(100 * loin / (2 * images))} % du temps`);
exiger('à l\'arrêt, personne ne patine sur place', arrets >= 3 && mesures > 100 && surPlace / mesures < 0.05, `${arrets} arrêts, ${Math.round(100 * surPlace / mesures)} %`);

/* Un arrêt qui dure (une carte, une reprise) : de partout sur la glace. */
for (const point of [{ x: 16.55, y: 6.7 }, { x: -BLEUE + 1.5, y: -6.7 }, { x: 0, y: 0 }]) {
  const m = match('arret');
  avancer(m, {}, DT); m.mej = null; m.arret = { genre: 'gel', reste: 60, point };
  m.patineurs.filter(s => s.surGlace).forEach((s, i) => { s.x = 20 * Math.cos(i * 2.4); s.y = 9 * Math.sin(i * 2.4); s.vx = 4 * Math.sin(i); s.vy = 4 * Math.cos(i); });
  m.rondelle.x = -14; m.rondelle.y = 5;
  const O = lesOfficiels('1984-85'); let bond = 0, t = 0, prise = null, serre = Infinity;
  for (; t < 12; t += 1 / 120) {
    const av = m.patineurs.filter(s => s.surGlace).map(s => [s, s.x, s.y]), fini = seReplacer(m), main = menerLesOfficiels(O, m, corps(m), 1 / 120);
    if (main) prise ??= t;
    for (const [s, x, y] of av) bond = Math.max(bond, Math.hypot(s.x - x, s.y - y) * 120);
    if (fini && rendus !== point) { rendus = point; serre = t; }
  }
  const juge = O.find(o => o.va), places = m.patineurs.filter(s => s.surGlace).map(s => [s.x, s.y]);
  m.arret.reste = 0; avancer(m, {}, 1 / 120);
  const ecart = Math.max(...m.patineurs.filter(s => s.surGlace).map((s, i) => (places[i] ? Math.hypot(s.x - places[i][0], s.y - places[i][1]) : 0)));
  const ou = `au point (${point.x.toFixed(0)}, ${point.y.toFixed(0)})`;
  exiger(`${ou} : tous à leur place en moins de huit secondes, sans dépasser un patin tranquille`, serre < 8 && bond < 9, `${serre.toFixed(1)} s, ${bond.toFixed(1)} m/s`);
  exiger(`${ou} : la mise en jeu ne déplace plus personne`, ecart < 0.5, `${ecart.toFixed(2)} m`);
  exiger(`${ou} : le juge de lignes prend la rondelle, puis se tient au point`, prise != null && prise < 6 && Math.hypot(juge.x - point.x, juge.y - point.y) < 1.7, `${prise?.toFixed(1)} s`);
}
const R = lesOfficiels('1984-85'), m = { rondelle: { x: 18, y: 8 }, arret: { point: { x: -16.55, y: -6.7 } } };
rendreLesOfficiels(R, m, []);
exiger('une carte passée : le juge de lignes est rendu d\'un coup', R.some(o => o.role === 'juge' && Math.hypot(o.x + 16.55, o.y + 6.7) < 1.7));
verdict('Sur glace : les officiels et l\'arrêt de jeu');
