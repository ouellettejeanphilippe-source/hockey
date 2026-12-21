// L'enquête OV : node enquete.mjs <racine> <debut> <fin> <N glace> <sortie.jsonl>
// Les paires (déterministes) : DET-MTL 1993-94, puis des paires de toutes les époques, écarts d'OV de 0 à 20.
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
const [racine, d0, f0, N0, sortie] = process.argv.slice(2);
const imp = f => import(pathToFileURL(path.join(racine, f)).href);
const { shard, SAISONS, generateur } = await imp('scripts/lib/shards.mjs');
const { copieDeJoueur, autoRoster, jouerExhibition } = await imp('js/sim.js');
const { estD } = await imp('js/util.js');
const { alignementDeGlace, lireLAlignement, lireLeJoueur, clubSur100 } = await imp('js/cotes-sur-100.js');
const { nouveauMatch, avancer, parametresDuPatineur, parametresDuGardien } = await imp('js/physique.js');
const { decisionIA, styleDuClub } = await imp('js/glace-ia.js');

const jouable = pool => pool.filter(p => p.p === 'F').length >= 12 && pool.filter(estD).length >= 6 && pool.filter(p => p.p === 'G').length >= 2;
const tous = [];
for (const s of SAISONS) {
  const e = shard(s), J = e.players;
  for (const [t, pool] of Object.entries(e.byTeam)) {
    if (!jouable(pool)) continue;
    const base = alignementDeGlace(pool.map(copieDeJoueur));
    const c = clubSur100(lireLAlignement(base, J), J, t, e.an || null);
    tous.push({ s, t, ov: c.ov, c });
  }
}
// les paires
const de = generateur('enquete-ov');
const paires = [];
const trouve = (s, t) => tous.find(x => x.s === s && x.t === t);
paires.push([trouve('1993-94', 'DET'), trouve('1993-94', 'MTL')]);
const ecarts = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20];
for (let k = 0; paires.length < 33 && k < 5000; k++) {
  const g = ecarts[paires.length % ecarts.length];
  const a = tous[Math.floor(de() * tous.length)];
  const cand = tous.filter(x => x !== a && Math.abs(a.ov - x.ov - g) <= 0 && Math.abs(parseInt(x.s) - parseInt(a.s)) >= 5);
  if (!cand.length) continue;
  paires.push([a, cand[Math.floor(de() * cand.length)]]);
}
const N = Number(N0);
const clubGlace = (x, k0) => {
  const e = shard(x.s), J = e.players, al = alignementDeGlace(e.byTeam[x.t].map(copieDeJoueur));
  const patineurs = [];
  const aligner = (p, poste, ligne) => { if (p) patineurs.push({ id: `${k0}${p.id}`, poste, ligne, p: parametresDuPatineur(lireLeJoueur(p, J)) }); };
  al.trios.forEach((t, l) => t.forEach((p, i) => aligner(p, ['AG', 'C', 'AD'][i], l)));
  al.paires.forEach((t, l) => t.forEach(p => aligner(p, 'D', l)));
  const g = al.gardien;
  return { nom: x.t, tag: x.t, annee: parseInt(x.s, 10), patineurs, style: styleDuClub(x.t, J), gardien: { p: parametresDuGardien({ arrets: g ? lireLeJoueur(g, J).arrets : 10 }) }, arrets: g ? lireLeJoueur(g, J).arrets : null };
};
for (let i = Number(d0); i < Math.min(Number(f0), paires.length); i++) {
  const [a, b] = paires[i];
  // le moteur de saison : 400 matchs, 200 à chaque domicile
  const ra = jouerExhibition([{ nom: a.t, tag: a.t, saison: a.s, roster: autoRoster(shard(a.s).byTeam[a.t].map(copieDeJoueur)) }, { nom: b.t, tag: b.t, saison: b.s, roster: autoRoster(shard(b.s).byTeam[b.t].map(copieDeJoueur)) }], `enq-${i}-1`, 'fois', 200);
  const rb = jouerExhibition([{ nom: b.t, tag: b.t, saison: b.s, roster: autoRoster(shard(b.s).byTeam[b.t].map(copieDeJoueur)) }, { nom: a.t, tag: a.t, saison: a.s, roster: autoRoster(shard(a.s).byTeam[a.t].map(copieDeJoueur)) }], `enq-${i}-2`, 'fois', 200);
  const sim = (ra.wA + rb.wB) / 400, simButs = [(ra.gfA + rb.gfB) / 400, (ra.gfB + rb.gfA) / 400];
  // Sur glace
  const CA = clubGlace(a, 'a'), CB = clubGlace(b, 'b');
  let v = 0, bp = 0, bc = 0, ot = 0;
  for (let k = 0; k < N; k++) {
    const aEnA = k % 2 === 0;
    const m = nouveauMatch({ graine: `enq-${i}-${k}`, A: aEnA ? CA : CB, B: aEnA ? CB : CA, periode: 120, humain: null, humains: [], ia: decisionIA });
    m.equipes.A.strategie = (aEnA ? CA : CB).style.strategie; m.equipes.B.strategie = (aEnA ? CB : CA).style.strategie;
    m.equipes.A.style = (aEnA ? CA : CB).style; m.equipes.B.style = (aEnA ? CB : CA).style;
    let n = 0; while (!m.match.fini && n++ < 60 * 60 * 30) avancer(m, {}, 1 / 60);
    const pa = aEnA ? m.match.pointage.A : m.match.pointage.B, pb = aEnA ? m.match.pointage.B : m.match.pointage.A;
    bp += pa; bc += pb; if (pa > pb) v++; if (m.match.prolongation || m.match.fusillade) ot++;
  }
  const ligne = { i, a: `${a.t} ${a.s}`, b: `${b.t} ${b.s}`, ovA: a.ov, ovB: b.ov, ecart: a.ov - b.ov, cotesA: a.c, cotesB: b.c, arretsA: CA.arrets, arretsB: CB.arrets, sim, simButs, glace: v / N, glaceButs: [bp / N, bc / N], ot: ot / N, N };
  fs.appendFileSync(sortie, JSON.stringify(ligne) + '\n');
  console.log(`${i} ${ligne.a} (${a.ov}) – ${ligne.b} (${b.ov}) : saison ${(sim * 100).toFixed(0)} %, glace ${(ligne.glace * 100).toFixed(0)} %`);
}
