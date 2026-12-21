// L'analyse des paires : node analyse.mjs <a.jsonl> <b.jsonl>
import fs from 'node:fs';
const L = process.argv.slice(2).flatMap(f => fs.readFileSync(f, 'utf8').trim().split('\n').map(x => JSON.parse(x))).sort((a, b) => a.i - b.i);
const logit = p => Math.log(Math.min(0.99, Math.max(0.01, p)) / (1 - Math.min(0.99, Math.max(0.01, p))));
// moindres carrés sans constante (une paire à écart nul vaut 50 %) : logit(p) = k · x
const pente = (xs, ys) => xs.reduce((t, x, i) => t + x * ys[i], 0) / xs.reduce((t, x) => t + x * x, 0);
const corr = (a, b) => { const ma = a.reduce((t, x) => t + x, 0) / a.length, mb = b.reduce((t, x) => t + x, 0) / b.length; let s = 0, sa = 0, sb = 0; a.forEach((x, i) => { s += (x - ma) * (b[i] - mb); sa += (x - ma) ** 2; sb += (b[i] - mb) ** 2; }); return s / Math.sqrt(sa * sb); };
const x = L.map(l => l.ecart), G = L.map(l => logit(l.glace)), S = L.map(l => logit(l.sim));
const kG = pente(x, G), kS = pente(x, S);
const p = (k, d) => 1 / (1 + Math.exp(-k * d));
console.log(`${L.length} paires, ${L[0].N} matchs de glace chacune (±${(100 * Math.sqrt(0.25 / L[0].N)).toFixed(1)} points), 400 de saison (±2,5)`);
console.log(`la glace : un écart d'OV de 5 → ${(100 * p(kG, 5)).toFixed(0)} %, de 10 → ${(100 * p(kG, 10)).toFixed(0)} %, de 20 → ${(100 * p(kG, 20)).toFixed(0)} %`);
console.log(`la saison : 5 → ${(100 * p(kS, 5)).toFixed(0)} %, 10 → ${(100 * p(kS, 10)).toFixed(0)} %, 20 → ${(100 * p(kS, 20)).toFixed(0)} %`);
console.log(`corrélation des logits : glace–OV ${corr(x, G).toFixed(2)}, saison–OV ${corr(x, S).toFixed(2)}, glace–saison ${corr(G, S).toFixed(2)}`);
// les résidus de la glace, contre l'OV, puis contre les écarts de sous-cotes
const res = L.map((l, i) => G[i] - kG * x[i]);
for (const c of ['att', 'def', 'gar', 'pp', 'pk', 'vit', 'rob']) {
  const d = L.map(l => l.cotesA[c] - l.cotesB[c]);
  console.log(`  résidu de la glace contre l'écart de ${c.toUpperCase()} : r = ${corr(d, res).toFixed(2)}`);
}
const resS = L.map((l, i) => S[i] - kS * x[i]);
for (const c of ['att', 'def', 'gar']) console.log(`  résidu de la saison contre l'écart de ${c.toUpperCase()} : r = ${corr(L.map(l => l.cotesA[c] - l.cotesB[c]), resS).toFixed(2)}`);
// une régression glace ~ att + def + gar (sans constante) : le poids réel de chacune
const cols = ['att', 'def', 'gar'], X = L.map(l => cols.map(c => l.cotesA[c] - l.cotesB[c]));
const reg = Y => { const n = cols.length, A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => X.reduce((t, r) => t + r[i] * r[j], 0))), b = cols.map((_, i) => X.reduce((t, r, k) => t + r[i] * Y[k], 0));
  for (let i = 0; i < n; i++) { for (let j = i + 1; j < n; j++) { const f = A[j][i] / A[i][i]; for (let k = i; k < n; k++) A[j][k] -= f * A[i][k]; b[j] -= f * b[i]; } }
  const w = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { w[i] = (b[i] - A[i].slice(i + 1).reduce((t, a, k) => t + a * w[i + 1 + k], 0)) / A[i][i]; } return w; };
const wG = reg(G), wS = reg(S), som = w => w.reduce((t, v) => t + Math.abs(v), 0);
console.log(`le poids de ATT, DEF, GAR — l'OV : 40 %, 35 %, 25 % (en écarts types) ; la glace : ${wG.map(v => (100 * v / som(wG)).toFixed(0) + ' %').join(', ')} ; la saison : ${wS.map(v => (100 * v / som(wS)).toFixed(0) + ' %').join(', ')}`);
console.log('\nles plus grands désaccords (glace − attendu de l\'OV) :');
L.map((l, i) => ({ l, d: l.glace - p(kG, l.ecart), ds: l.sim - p(kS, l.ecart) })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 8).forEach(({ l, d, ds }) =>
  console.log(`  ${l.a} (${l.ovA} : ATT ${l.cotesA.att} DEF ${l.cotesA.def} GAR ${l.cotesA.gar}, Arrêts ${l.arretsA}) – ${l.b} (${l.ovB} : ATT ${l.cotesB.att} DEF ${l.cotesB.def} GAR ${l.cotesB.gar}, Arrêts ${l.arretsB}) : glace ${(100 * l.glace).toFixed(0)} % (${d > 0 ? '+' : ''}${(100 * d).toFixed(0)}), saison ${(100 * l.sim).toFixed(0)} % (${ds > 0 ? '+' : ''}${(100 * ds).toFixed(0)}), buts glace ${l.glaceButs.map(v => v.toFixed(2)).join('–')}`));
