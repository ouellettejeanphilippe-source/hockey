/*
 * SUR GLACE - CE QUE CHAQUE COTE RAPPORTE DANS UN MATCH (JP, 23 déc. 2026 : *des joueurs différents, et l'OV qui le dit* ; l'OV
 * par poste, ses poids tirés d'une mesure). Deux clubs pareils, toutes les cotes à 10, sauf UNE, à UN poste : 20 chez l'un, 4
 * chez l'autre (les avants : les douze ; les défenseurs : les six). L'IA contre l'IA, `MATCHS` matchs par cote et par poste,
 * chacun des deux clubs à domicile à tour de rôle, les mêmes graines pour toutes les cotes (les écarts se comparent).
 *
 * Par cote et par poste : les buts du club à 20 et du club à 4, l'écart par match (± son erreur type), la part de ses victoires.
 * `POIDS` : l'écart rapporté à la somme, par poste — ce que js/cotes-sur-100.js `POIDS_OV` reprend.
 *
 *   node scripts/mesure_cotes_glace.mjs [racine]   (MATCHS 24 ; COTES=tir,finition… ; POSTES=F,D ; SORTIE=f.json ; GRAINE ;
 *                                                  environ 7 s par match : 16 cases × 24, trois quarts d'heure)
 */
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
const racine = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = f => import(pathToFileURL(path.join(racine, f)).href);
const { nouveauMatch, avancer, parametresDuPatineur, parametresDuGardien } = await imp('js/physique.js');
const { decisionIA } = await imp('js/glace-ia.js');

const MATCHS = +(process.env.MATCHS || 24), DT = 1 / 60;
const GRAINE = process.env.GRAINE || 'cotes';   // GRAINE=neuves : d'autres matchs (sur les mêmes graines, un décalage du dé se répète : 23 déc. 2026)
// `cote` : la cote générale (le patin). Chaque cote nommée au moteur ; les autres à 10, `fo` à 3 (la moitié, comme un Jeu de 10).
const COTES = (process.env.COTES || 'cote,tir,finition,creation,jeu,defense,coups,robustesse').split(',');
const POSTES = (process.env.POSTES || 'F,D').split(',');
const BASE = { cote: 10, tir: 10, jeu: 10, defense: 10, robustesse: 10, finition: 10, creation: 10, coups: 10, fo: 3 };

function club(tag, k0, cle, poste, n) {
  const p = groupe => parametresDuPatineur({ ...BASE, ...(groupe === poste ? { [cle]: n } : {}) });
  return { nom: tag, tag, patineurs: [
    ...[0, 1, 2, 3].flatMap(l => ['AG', 'C', 'AD'].map((ps, i) => ({ id: k0 + l * 3 + i, nom: `${tag}${ps}${l}`, poste: ps, ligne: l, p: p('F') }))),
    ...[0, 1, 2].flatMap(l => [0, 1].map(i => ({ id: k0 + 40 + l * 2 + i, nom: `${tag}D${l}${i}`, poste: 'D', ligne: l, p: p('D') }))),
  ], gardien: { nom: `${tag}G`, p: parametresDuGardien({ arrets: 10 }) } };
}
function jouer(A, B, graine) {
  const x = nouveauMatch({ graine, A, B, periode: 120, humain: null, ia: decisionIA });
  let k = 0;
  while (!x.match.fini && k++ < 120 * 60 * 20) avancer(x, {}, DT);
  return { a: x.match.pointage.A, b: x.match.pointage.B, v: x.match.vainqueur };
}

const lignes = [];
for (const poste of POSTES) for (const cle of COTES) {
  const fort = club('FOR', 100, cle, poste, 20), faible = club('FAI', 300, cle, poste, 4);
  let bf = 0, bb = 0, v = 0; const d = [];
  for (let m = 0; m < MATCHS; m++) {
    const inv = m % 2 === 1, r = jouer(inv ? faible : fort, inv ? fort : faible, `${GRAINE}-${m}`);
    const f = inv ? r.b : r.a, b = inv ? r.a : r.b;
    bf += f; bb += b; d.push(f - b); if (r.v === (inv ? 'B' : 'A')) v++;
  }
  const moy = d.reduce((t, x) => t + x, 0) / MATCHS, et = Math.sqrt(d.reduce((t, x) => t + (x - moy) ** 2, 0) / (MATCHS - 1) / MATCHS);
  lignes.push({ poste, cle, fort: bf / MATCHS, faible: bb / MATCHS, ecart: moy, et, victoires: v / MATCHS });
  console.log(`| ${poste} | ${cle} | ${(bf / MATCHS).toFixed(2)} | ${(bb / MATCHS).toFixed(2)} | ${moy >= 0 ? '+' : ''}${moy.toFixed(2)} ± ${et.toFixed(2)} | ${Math.round(100 * v / MATCHS)} % |`);
}
for (const poste of POSTES) {
  const L = lignes.filter(l => l.poste === poste), s = L.reduce((t, l) => t + Math.max(0, l.ecart), 0) || 1;
  console.log(`POIDS ${poste} ${L.map(l => `${l.cle} ${(Math.max(0, l.ecart) / s).toFixed(2)}`).join(', ')}`);
}
if (process.env.SORTIE) fs.writeFileSync(process.env.SORTIE, JSON.stringify(lignes));
