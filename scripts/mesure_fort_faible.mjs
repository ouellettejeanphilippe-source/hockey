/*
 * SUR GLACE - LE CLUB FORT CONTRE LE FAIBLE (JP, 23 déc. 2026 : *des joueurs différents*, la preuve courte). Dans chaque saison
 * nommée, le club jouable au plus haut OV de glace contre celui au plus bas, bâtis comme l'écran les bâtit
 * (scripts/lib/clubs_glace.mjs), l'IA contre l'IA, `MATCHS` matchs, chacun à domicile à tour de rôle. Mesure seulement.
 *
 *   node scripts/mesure_fort_faible.mjs [saison…]     (MATCHS 24 ; environ 4,5 s par match)
 */
import { shard } from './lib/shards.mjs';
import { clubDeGlace, habilleUnMatch } from './lib/clubs_glace.mjs';
import { nouveauMatch, avancer } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { copieDeJoueur } from '../js/sim.js';
import { alignementDeGlace, lireLAlignement, clubSur100 } from '../js/cotes-sur-100.js';

const MATCHS = +(process.env.MATCHS || 24), DT = 1 / 60;
const saisons = process.argv.slice(2).length ? process.argv.slice(2) : ['1984-85', '2023-24'];
for (const s of saisons) {
  const e = shard(s);
  const ov = t => clubSur100(lireLAlignement(alignementDeGlace(e.byTeam[t].map(copieDeJoueur)), e.players), e.players, t, e.an || null).ov;
  const L = Object.keys(e.byTeam).filter(t => habilleUnMatch(e.byTeam[t])).map(t => ({ t, ov: ov(t) })).sort((a, b) => b.ov - a.ov);
  const F = L[0], f = L[L.length - 1], A = clubDeGlace(F.t, e.byTeam[F.t], e.players), B = clubDeGlace(f.t, e.byTeam[f.t], e.players);
  let bf = 0, bb = 0, v = 0;
  for (let m = 0; m < MATCHS; m++) {
    const inv = m % 2 === 1, x = nouveauMatch({ graine: `ff-${s}-${m}`, A: inv ? B : A, B: inv ? A : B, periode: 120, humain: null, ia: decisionIA });
    let k = 0; while (!x.match.fini && k++ < 120 * 60 * 20) avancer(x, {}, DT);
    const a = x.match.pointage[inv ? 'B' : 'A'], b = x.match.pointage[inv ? 'A' : 'B'];
    bf += a; bb += b; if (x.match.vainqueur === (inv ? 'B' : 'A')) v++;
  }
  console.log(`${s} : ${F.t} (OV ${F.ov}) contre ${f.t} (OV ${f.ov}) — ${(bf / MATCHS).toFixed(2)} à ${(bb / MATCHS).toFixed(2)} par match, ${F.t} gagne ${Math.round(100 * v / MATCHS)} %`);
}
