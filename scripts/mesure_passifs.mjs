/*
 * CE QUE VALENT LES PASSIFS (js/passifs.js), au match à cartes de la run, en paires : la même run, le même soir, les mêmes dés. Rend, par match : combien de
 * passifs partent par club et combien de fois chaque moment vient (`MOMENTS[…].fois` s'en sert), puis ce que chaque effet ajoute en buts quand ton club
 * est seul à l'avoir. `SOIRS` par graine, `FOIS` reprises de chaque soir, `GRAINES=101,102`, `EFFET=tir` : un seul ; `EFFET=aucun` : avec et sans, rien d'autre.
 */
import { soirsDuMalin, rouvrir } from './lib/run_robot.mjs';
import { preparerAuxCartes } from '../js/run.js';
import { jouerLeMatchACartes } from '../js/combat.js';
import { EFFETS, MOMENTS } from '../js/passifs.js';
import { informer, verdict } from './verdict.mjs';
import fs from 'node:fs';
import { chargerOrigines } from '../js/origines.js';
await chargerOrigines(JSON.parse(fs.readFileSync(new URL('../data/origines.json', import.meta.url), 'utf8')));

const GRAINES = (process.env.GRAINES || '101').split(','), SOIRS = Number(process.env.SOIRS || 12), FOIS = Number(process.env.FOIS || 6), SEUL = process.env.EFFET;
const soirs = []; for (const g of GRAINES) soirs.push(...await soirsDuMalin(Number(g), SOIRS));
const jouer = passifs => soirs.flatMap(R => Array.from({ length: FOIS }, (_, n) => {
  const P = preparerAuxCartes(rouvrir(R)); P.graine += `:p${n}`; const h = P.humain; if (passifs) P.passifs = (c, x) => passifs(c === h, x);
  const M = jouerLeMatchACartes(P), o = h === 'A' ? 'B' : 'A';
  return { diff: M.pointage[h] - M.pointage[o], buts: [M.pointage[h], M.pointage[o]], v: M.vainqueur === h, n: M[h].passifsDuSoir.length,
    partis: [h, o].map(y => M[y].passifsDuSoir.map(z => ({ quand: z.quand, fait: z.fait, but: !!z.but }))) };
}));
const moyenne = l => l.reduce((a, b) => a + b, 0) / l.length, f = x => (x >= 0 ? '+' : '') + x.toFixed(3);
const dit = (nom, L) => informer(nom, `${(100 * moyenne(L.map(x => x.v))).toFixed(1)} % de victoires, ${moyenne(L.map(x => x.buts[0])).toFixed(2)} à ${moyenne(L.map(x => x.buts[1])).toFixed(2)}`);
const sans = jouer(() => 0), avec = jouer(null);
dit('sans aucun passif', sans); dit('avec, les deux clubs', avec);
informer('partis par match', `toi ${moyenne(avec.map(x => x.partis[0].length)).toFixed(2)}, eux ${moyenne(avec.map(x => x.partis[1].length)).toFixed(2)}`);
const compte = {}; for (const x of avec) for (const z of x.partis.flat()) compte[z.quand] = (compte[z.quand] || 0) + 1;
informer('par moment', Object.keys(MOMENTS).map(k => `${k} ${((compte[k] || 0) / avec.length / 2).toFixed(2)}`).join(' · '));
informer('les tirs des passifs', ['tir', 'passe', 'echappee'].map(k => { const l = avec.flatMap(x => x.partis.flat().filter(z => z.fait === k)); return `${k} ${l.filter(z => z.but).length} buts sur ${l.length}`; }).join(' · '));
for (const e of SEUL === 'aucun' ? [] : SEUL ? [SEUL] : Object.keys(EFFETS)) {
  const L = jouer((mien, x) => (mien && x.fait === e ? 99 : 0)), n = L.reduce((a, x) => a + x.n, 0), d = L.map((x, i) => x.diff - sans[i].diff), et = Math.sqrt(moyenne(d.map(x => x * x)) - moyenne(d) ** 2) / Math.sqrt(d.length);
  informer(e, n ? `${f(moyenne(d) * L.length / n)} but par passif parti (± ${(et * L.length / n).toFixed(3)}), ${(n / L.length).toFixed(2)} par match` : 'jamais parti');
}
verdict('La mesure des passifs');
