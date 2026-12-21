// DET-MTL 1993-94, les gardiens changés seulement : node gardiens.mjs <racine> <N> <arretsDET> <arretsMTL>
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const [racine, N0, gd, gm] = process.argv.slice(2);
const imp = f => import(pathToFileURL(path.join(racine, f)).href);
const { shard } = await imp('scripts/lib/shards.mjs');
const { copieDeJoueur } = await imp('js/sim.js');
const { alignementDeGlace, lireLeJoueur } = await imp('js/cotes-sur-100.js');
const { nouveauMatch, avancer, parametresDuPatineur, parametresDuGardien } = await imp('js/physique.js');
const { decisionIA, styleDuClub } = await imp('js/glace-ia.js');
const e = shard('1993-94'), J = e.players;
const club = (t, k0, arrets) => {
  const al = alignementDeGlace(e.byTeam[t].map(copieDeJoueur)), patineurs = [];
  const aligner = (p, poste, ligne) => { if (p) patineurs.push({ id: `${k0}${p.id}`, poste, ligne, p: parametresDuPatineur(lireLeJoueur(p, J)) }); };
  al.trios.forEach((tr, l) => tr.forEach((p, i) => aligner(p, ['AG', 'C', 'AD'][i], l)));
  al.paires.forEach((tr, l) => tr.forEach(p => aligner(p, 'D', l)));
  return { nom: t, tag: t, annee: 1993, patineurs, style: styleDuClub(t, J), gardien: { p: parametresDuGardien({ arrets: Number(arrets) }) } };
};
const N = Number(N0), D = club('DET', 'a', gd), M = club('MTL', 'b', gm);
let v = 0, bp = 0, bc = 0, tirsP = 0, tirsC = 0;
for (let k = 0; k < N; k++) {
  const dEnA = k % 2 === 0, A = dEnA ? D : M, B = dEnA ? M : D;
  const m = nouveauMatch({ graine: `gard-${k}`, A, B, periode: 120, humain: null, humains: [], ia: decisionIA });
  m.equipes.A.strategie = A.style.strategie; m.equipes.B.strategie = B.style.strategie; m.equipes.A.style = A.style; m.equipes.B.style = B.style;
  let n = 0; while (!m.match.fini && n++ < 60 * 60 * 30) avancer(m, {}, 1 / 60);
  const [eqD, eqM] = dEnA ? ['A', 'B'] : ['B', 'A'];
  const pd = m.match.pointage[eqD], pm = m.match.pointage[eqM];
  bp += pd; bc += pm; if (pd > pm) v++;
  tirsP += m.patineurs.filter(s => s.equipe === eqD).reduce((t, s) => t + s.stats.tirs, 0); tirsC += m.patineurs.filter(s => s.equipe === eqM).reduce((t, s) => t + s.stats.tirs, 0);
}
console.log(`DET Arrêts ${gd}, MTL ${gm} : DET gagne ${(100 * v / N).toFixed(0)} %, ${(bp / N).toFixed(2)}–${(bc / N).toFixed(2)}, tirs ${(tirsP / N).toFixed(1)}–${(tirsC / N).toFixed(1)}, ${N} matchs`);
