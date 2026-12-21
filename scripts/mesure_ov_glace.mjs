/*
 * SUR GLACE — CE QUE L'OV D'UN CLUB DOIT PESER (20 déc. 2026 ; JP, sur carte : un grand gardien vole les matchs, *Oui,
 * comme NHL 94* — le moteur ne change pas, c'est l'OV qui doit le dire). L'agent de la physique avait mesuré, sur 33
 * paires, que Sur glace donne au gardien la moitié du poids d'un match, quand l'OV lui en donnait le quart : Patrick Roy
 * seul fait tomber Detroit 1993-94 de 77 % à 51 % contre Montréal. Refait ici, sur nos propres paires :
 *
 *   les paires   Detroit et Montréal 1993-94, puis une paire de clubs jouables tirée dans 32 saisons réparties sur les
 *                55 (`generateur`, la même à chaque fois) ; chaque club bâti comme l'écran le bâtit (scripts/lib/clubs_glace.mjs)
 *   les matchs   MATCHS par paire (8), chacun des deux côtés à tour de rôle, l'IA contre l'IA, 3 × 2 min
 *   la régression  la part des victoires du premier club, centrée (2p − 1), sur ses écarts types d'ATT, de DEF et de
 *                GAR moins ceux de l'autre (js/cotes-sur-100.js `ecartsDuClub`), sans constante : les poids, normés à 1
 *   le juge      la corrélation de l'écart d'OV sur 100 avec la part des victoires, l'OV d'avant et celle de `POIDS_OV`
 *
 *   node scripts/mesure_ov_glace.mjs                 (MATCHS 8 : 264 matchs, une demi-heure ; SORTIE=fichier.json garde
 *                                                    les résultats, RELIRE=a.json,b.json refait les calculs sans rejouer ;
 *                                                    PARTIE=0/2 ne joue qu'une paire sur deux, pour deux processus)
 */
import fs from 'node:fs';
import { informer, exiger, verdict } from './verdict.mjs';
import { shard, SAISONS, generateur } from './lib/shards.mjs';
import { clubDeGlace, habilleUnMatch } from './lib/clubs_glace.mjs';
import { nouveauMatch, avancer } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { copieDeJoueur } from '../js/sim.js';
import { alignementDeGlace, lireLAlignement, brutesDuClub, ecartsDuClub, clubSur100, POIDS_OV } from '../js/cotes-sur-100.js';

const DT = 1 / 60, MATCHS = +(process.env.MATCHS || 8);
const lu = (e, t) => lireLAlignement(alignementDeGlace(e.byTeam[t].map(copieDeJoueur)), e.players);
const fiche = (s, t) => { const e = shard(s), l = lu(e, t); return { s, t, z: ecartsDuClub(brutesDuClub(l, e.players, t, e.an || null)), ov: clubSur100(l, e.players, t, e.an || null).ov }; };

let paires;
const [ici, parts] = (process.env.PARTIE || '0/1').split('/').map(Number);
if (process.env.RELIRE) paires = process.env.RELIRE.split(',').flatMap(x => JSON.parse(fs.readFileSync(x, 'utf8'))).sort((x, y) => x.i - y.i);
else {
  const choix = [['1993-94', 'DET', 'MTL']];
  const de = generateur('ov-glace');
  const pas = (SAISONS.length - 1) / 31;
  for (let i = 0; i < 32; i++) {
    const s = SAISONS[Math.round(i * pas)], e = shard(s);
    const clubs = Object.keys(e.byTeam).filter(t => habilleUnMatch(e.byTeam[t])).sort();
    const a = clubs[Math.floor(de() * clubs.length)];
    let b = a; while (b === a) b = clubs[Math.floor(de() * clubs.length)];
    choix.push([s, a, b]);
  }
  paires = choix.map((c, i) => [...c, i]).filter(c => c[3] % parts === ici).map(([s, a, b, i]) => {
    const e = shard(s), A = clubDeGlace(a, e.byTeam[a], e.players), B = clubDeGlace(b, e.byTeam[b], e.players);
    let gagne = 0;
    for (let m = 0; m < MATCHS; m++) {
      const inverse = m % 2 === 1;
      const x = nouveauMatch({ graine: `ov-${i}-${m}`, A: inverse ? B : A, B: inverse ? A : B, periode: 120, humain: null, ia: decisionIA });
      let k = 0;
      while (!x.match.fini && k++ < 120 * 60 * 20) avancer(x, {}, DT);
      if (x.match.vainqueur === (inverse ? 'B' : 'A')) gagne++;
    }
    return { i, s, a, b, p: gagne / MATCHS };
  });
  if (process.env.SORTIE) fs.writeFileSync(process.env.SORTIE, JSON.stringify(paires));
}

// les écarts de chaque paire, la régression sans constante (les équations normales, 3 × 3)
const L = paires.map(q => { const A = fiche(q.s, q.a), B = fiche(q.s, q.b); return { ...q, d: ['att', 'def', 'gar'].map(k => A.z[k] - B.z[k]), dOV: A.ov - B.ov, A, B }; });
const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [0, 0, 0];
for (const q of L) for (let i = 0; i < 3; i++) { v[i] += q.d[i] * (2 * q.p - 1); for (let j = 0; j < 3; j++) M[i][j] += q.d[i] * q.d[j]; }
const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
const D = det(M), b = [0, 1, 2].map(c => det(M.map((r, i) => r.map((x, j) => (j === c ? v[i] : x)))) / D);
const somme = b.reduce((t, x) => t + x, 0), w = b.map(x => x / somme);
const correl = (x, y) => { const n = x.length, mx = x.reduce((t, a) => t + a, 0) / n, my = y.reduce((t, a) => t + a, 0) / n; let sxy = 0, sx = 0, sy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sx += (x[i] - mx) ** 2; sy += (y[i] - my) ** 2; } return sxy / Math.sqrt(sx * sy); };
const p = L.map(q => q.p);
const avant = L.map(q => 0.4 * q.d[0] + 0.35 * q.d[1] + 0.25 * q.d[2]);
const regression = L.map(q => w[0] * q.d[0] + w[1] * q.d[1] + w[2] * q.d[2]);
const glace = L.map(q => POIDS_OV.att * q.d[0] + POIDS_OV.def * q.d[1] + POIDS_OV.gar * q.d[2]);
const pct = x => `${Math.round(100 * x)} %`;
informer(`${L.length} paires, ${MATCHS} matchs chacune`, `${L.length * MATCHS} matchs ; la part des victoires du premier club de ${pct(Math.min(...p))} à ${pct(Math.max(...p))}`);
informer('la régression : les poids de l\'ATT, de la DEF et du GAR', `${w.map(pct).join(' · ')} (bruts ${b.map(x => x.toFixed(3)).join(', ')})`);
informer('les poids de l\'OV de glace (POIDS_OV)', `${pct(POIDS_OV.att)} · ${pct(POIDS_OV.def)} · ${pct(POIDS_OV.gar)}`);
informer('la corrélation avec la victoire', `l'OV d'avant (0,40 · 0,35 · 0,25) ${correl(avant, p).toFixed(3)} ; la régression ${correl(regression, p).toFixed(3)} ; POIDS_OV ${correl(glace, p).toFixed(3)} ; l'écart d'OV sur 100 affiché ${correl(L.map(q => q.dOV), p).toFixed(3)}`);
const t = L[0];
informer(`${t.s}, ${t.a} contre ${t.b}`, `${t.a} gagne ${pct(t.p)} ; OV ${t.A.ov} contre ${t.B.ov}`);
exiger('chaque paire a joué ses matchs', L.every(q => q.p >= 0 && q.p <= 1) && L.length === Math.ceil((33 - ici) / parts), `${L.length} paires`);
verdict('Sur glace — ce que l\'OV d\'un club doit peser');
