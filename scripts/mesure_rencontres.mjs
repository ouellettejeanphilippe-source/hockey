/*
 * LES RENCONTRES EN MATRICE DE GAINS (V35, docs/refonte-v35-maths-a.md, la règle 3 ; von Neumann, 1928 : un jeu à somme nulle
 * a un mélange d'équilibre). Ce que chaque famille de cartes rapporte contre chaque famille d'en face, MESURÉ et non posé :
 * des matchs à cartes pris dans trois runs en bêta, joués chez toi (leur choix y est tiré avant le tien, donc on peut le
 * remplacer), où les deux bancs jouent à chaque arrêt une option tirée au hasard parmi les familles qu'ils ont. Le tirage
 * au hasard retire le biais du robot qui ferme quand il mène. Le gain d'une case : tes buts moins les leurs dans les
 * `FENETRE` minutes qui suivent l'arrêt. Puis le mélange d'équilibre du jeu à somme nulle (jeu fictif de Brown, 1951).
 *
 * Une mesure, pas un juge du CI : le bruit d'une case est dit à côté d'elle (erreur type).
 *
 *   node scripts/mesure_rencontres.mjs            # cinq minutes
 *   PAQUETS=2 node scripts/mesure_rencontres.mjs  # plus court, plus bruité
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun, DONNEES } from './lib/run_robot.mjs';
import { ouvrirSeance, figer, entamerLeMatch, matchACartes, noterLeGeste } from '../js/run.js';
import { avancer, CARTES } from '../js/combat.js';

const PAQUETS = Number(process.env.PAQUETS || 5), FENETRE = 5, ASSEZ = new Error('assez');
const FAMILLES = { att: 'attaque', ferme: 'fermé', ombre: 'fermé', bloc: 'fermé', unite: 'unité', dur: 'dur', coin: 'dur', policier: 'dur', coach: 'passer' }, NOMS = ['attaque', 'fermé', 'unité', 'dur', 'autre', 'passer'];
const famille = o => FAMILLES[o.classe] || 'autre';
const cles = Object.keys(CARTES).filter(k => CARTES[k].famille !== 'maudite');
const cases = {}, arrets = [];
const gardes = [];
for (const GR of [7, 11, 13]) {
  const l = [];
  try { await jouerLaRun('malin', GR, { beta: true, espion: (m, S) => { if (m !== 'soir') return; if (!S.R.soir.visiteur) l.push([GR, JSON.parse(JSON.stringify(figer(S)))]); if (S.R.matchs.length >= 81) throw ASSEZ; } }); } catch (e) { if (e !== ASSEZ) throw e; }
  gardes.push(...l);
}
let matchs = 0;
for (let q = 0; q < PAQUETS; q++) gardes.forEach(([GR, R0], n) => {
  const S = ouvrirSeance(DONNEES, JSON.parse(JSON.stringify(R0)));
  const de = (() => { let s = GR * 100000 + q * 1000 + n; return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296; })();
  entamerLeMatch(S, Array.from({ length: 20 }, () => ({ cle: cles[Math.floor(de() * cles.length)] })));
  const M = matchACartes(S), h = M.humain, o = h === 'A' ? 'B' : 'A', vus = [];
  if (h !== M.local) return;
  // Une option au hasard : d'abord une famille parmi celles qu'il a, puis une option de cette famille qu'il peut payer.
  const tirer = m => { const l = m.options.filter(y => y.sorte !== 'carte' || y.prix <= m.budget), f = [...new Set(l.map(famille))], k = f[Math.floor(de() * f.length)], ops = l.filter(y => famille(y) === k); return ops[Math.floor(de() * ops.length)]; };
  for (let k = 0; !M.fini && k < 400; k++) {
    const x = M.attente, libre = x.m[h].options[0].sorte !== 'intention' && x.m[o].options[0].sorte !== 'intention' && !x.m[h].eux.intention;
    const a = tirer(x.m[h]), b = tirer(x.m[o]);
    if (libre) { x.robot[o] = b.cle; vus.push({ t: M.horloge, a: famille(a), b: famille(b) }); }
    const v = libre ? a.cle : x.m[h].options[0].cle;
    noterLeGeste(S, M, { carte: v }); avancer(M, v);
  }
  matchs++;
  for (const y of vus) {
    const dans = c => M.journal.buts.filter(z => z.cote === c && !z.fusillade && z.instant > y.t && z.instant <= y.t + FENETRE).length;
    const c = (cases[`${y.a}|${y.b}`] = cases[`${y.a}|${y.b}`] || { n: 0, s: 0, s2: 0 }), g = dans(h) - dans(o);
    c.n++; c.s += g; c.s2 += g * g; arrets.push(g);
  }
});
const moy = c => c.s / c.n, et = c => Math.sqrt(Math.max(0, c.s2 / c.n - moy(c) ** 2) / c.n), base = arrets.reduce((a, x) => a + x, 0) / arrets.length;
const f = x => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(2).replace('.', ',')}`;
informer('la mesure', `${matchs} matchs chez toi · ${arrets.length} arrêts · gain moyen d'un arrêt ${f(base)} but sur ${FENETRE} minutes`);
// La matrice, centrée sur le gain moyen d'un arrêt (chez toi, avec ton club, tu gagnes déjà un peu) : ce que la PAIRE ajoute.
const G = NOMS.map(a => NOMS.map(b => (cases[`${a}|${b}`] ? moy(cases[`${a}|${b}`]) - base : 0)));
for (const [i, a] of NOMS.entries()) informer(`toi « ${a} » contre…`, NOMS.map((b, j) => { const c = cases[`${a}|${b}`]; return c ? `${b} ${f(G[i][j])} (±${et(c).toFixed(2).replace('.', ',')}, ${c.n})` : `${b} —`; }).join(' · '));
// Une case de moins de `MINCE` arrêts ne dit rien : on retire du jeu la famille qui en a le plus, jusqu'à ce qu'il n'en reste pas.
const MINCE = 30, nDe = (a, b) => (cases[`${a}|${b}`] ? cases[`${a}|${b}`].n : 0), sorties = [];
for (;;) {
  const trous = NOMS.map(a => NOMS.filter(b => nDe(a, b) < MINCE || nDe(b, a) < MINCE).length), pire = Math.max(...trous);
  if (!pire) break;
  const i = trous.indexOf(pire); sorties.push(NOMS[i]); NOMS.splice(i, 1); G.splice(i, 1); for (const l of G) l.splice(i, 1);
}
informer('les familles trop rares pour entrer au calcul', sorties.length ? sorties.join(', ') : 'aucune');
// Le jeu fictif : chacun répond au mélange joué jusque-là par l'autre ; les fréquences tendent vers le mélange d'équilibre.
const nA = NOMS.map(() => 0), nB = NOMS.map(() => 0); nA[0] = nB[0] = 1;
for (let k = 0; k < 20000; k++) {
  const ga = NOMS.map((_, i) => NOMS.reduce((s, _b, j) => s + G[i][j] * nB[j], 0)), gb = NOMS.map((_, j) => NOMS.reduce((s, _a, i) => s + G[i][j] * nA[i], 0));
  nA[ga.indexOf(Math.max(...ga))]++; nB[gb.indexOf(Math.min(...gb))]++;
}
const part = v => { const t = v.reduce((a, x) => a + x, 0); return NOMS.map((a, i) => `${a} ${Math.round(100 * v[i] / t)} %`).join(' · '); };
informer('le mélange d\'équilibre, toi', part(nA));
informer('le mélange d\'équilibre, eux', part(nB));
const tA = nA.reduce((a, x) => a + x, 0), tB = nB.reduce((a, x) => a + x, 0), valeur = NOMS.reduce((s, _a, i) => s + NOMS.reduce((u, _b, j) => u + G[i][j] * nA[i] * nB[j], 0), 0) / tA / tB;
informer('la valeur du jeu', `${f(valeur)} but par arrêt pour toi, une fois le gain moyen retiré`);
// Une famille dominée : une autre fait au moins aussi bien contre tout, et nettement mieux (deux erreurs types) contre quelque chose.
const etDe = (a, b) => (cases[`${a}|${b}`] ? et(cases[`${a}|${b}`]) : 1);
const dominees = NOMS.filter((a, i) => NOMS.some((a2, i2) => i2 !== i && NOMS.every((b, j) => G[i2][j] >= G[i][j]) && NOMS.some((b, j) => G[i2][j] - G[i][j] > 2 * Math.hypot(etDe(a, b), etDe(a2, b)))));
informer('les familles dominées (une autre fait mieux contre tout)', dominees.length ? dominees.join(', ') : 'aucune');
exiger('au moins trois familles ont assez d\'arrêts pour un calcul', NOMS.length >= 3, `${NOMS.length} familles gardées`);
verdict('Les rencontres en matrice de gains');
