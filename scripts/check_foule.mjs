/*
 * LA FOULE DE SUR GLACE (JP, 22 déc. 2026 : « foule principalement couleur domicile » ; docs/decisions.md) — js/glace-foule.js,
 * les fonctions mêmes que l'écran appelle, sans navigateur : qui est assis où, ce qu'elle fait à chaque moment, ce que chaque
 * pose change aux pixels, et le rythme des flashs. Les clubs sont les vrais, tous contre tous.
 *
 *   node scripts/check_foule.mjs      (quelques secondes ; dans tout.mjs)
 */
import { readFileSync } from 'node:fs';
import { POSES, POSES_SERIES, ECART, FLASHS, VITRE, TOUR, horsGlace, ouSurLeTour, placesDeFoule, habitDeFoule, chandailsDesVisiteurs, ecartDeCouleur, etatDeFoule, autreTemps, agite, finSerree, flashDePhoto } from '../js/glace-foule.js';
import { PIXEL, auSol, enLong, geometrie, travers } from '../js/glace-camera.js';
import { PARTISAN } from '../js/glace-partisans.js';
import { L, W } from '../js/physique.js';
import { getTeamBand } from '../js/logos.js';
import { exiger, informer, verdict } from './verdict.mjs';

const n = 2 / PIXEL;   // le grain de l'aréna, comme à l'écran (js/sur-glace.js, `FIN`)
const CLUBS = ['MTL', 'DET', 'SJS', 'TOR', 'BOS', 'NYR', 'EDM', 'CGY', 'CHI', 'COL', 'VAN', 'PHI', 'PIT', 'LAK', 'STL', 'BUF', 'WSH', 'NJD', 'DAL', 'TBL'];
const tribune = c => { const b = getTeamBand(c); return [b.bg, b.stripe || b.ink]; };

/* ---------- qui est là, dans les deux axes et les deux sens ---------- */
for (const axe of ['debout', 'couchee']) for (const sens of [1, -1]) {
  const P = placesDeFoule(geometrie(axe, sens)), part = c => P.filter(q => q.camp === c).length / P.length, ou = `${axe} ${sens}`;
  exiger(`${ou} : environ 80 % de la foule est aux locaux`, part('locaux') >= 0.76 && part('locaux') <= 0.85, part('locaux').toFixed(3));
  exiger(`${ou} : leur seconde couleur s'y voit, moins que la première`, (s => s > 0.2 && s < 0.45)(P.filter(q => q.camp === 'locaux' && q.seconde).length / P.filter(q => q.camp === 'locaux').length));
  exiger(`${ou} : quelques neutres`, part('neutres') > 0.03 && part('neutres') < 0.13, part('neutres').toFixed(3));
  // UNE poche : tous les visiteurs du même coin, et presque personne d'autre au milieu d'eux
  const V = P.filter(q => q.camp === 'visiteurs'), x = V.map(q => q.x), y = V.map(q => q.y);
  const dedans = P.filter(q => q.x >= Math.min(...x) && q.x <= Math.max(...x) && q.y >= Math.min(...y) && q.y <= Math.max(...y));
  exiger(`${ou} : les visiteurs tiennent une seule poche`, part('visiteurs') > 0.06 && part('visiteurs') < 0.17 && Math.max(...x) - Math.min(...x) < L / 3 && Math.max(...y) - Math.min(...y) < W / 2 && V.length / dedans.length > 0.7,
    `${V.length} places, ${(100 * V.length / dedans.length).toFixed(0)} % de leur coin`);
}

{ // le tour de l'aréna : continu, une seule fois autour, et les annonces de la bande le suivent
  const pas = 0.05; let saut = 0, s0 = ouSurLeTour(L / 2, 0.001);
  for (let a = pas; a < 2 * Math.PI; a += pas / 20) { const k = Math.min(L / 2 / Math.abs(Math.cos(a) || 1e-9), W / 2 / Math.abs(Math.sin(a) || 1e-9)), s = ouSurLeTour(Math.cos(a) * k, Math.sin(a) * k), e = Math.abs(s - s0); saut = Math.max(saut, Math.min(e, TOUR - e)); s0 = s; }
  exiger('le tour de l\'aréna se suit sans saut', saut < 4.5, saut.toFixed(2));
}

/* ---------- lisible quand les deux clubs se ressemblent : tous contre tous ---------- */
const flous = [];
for (const a of CLUBS) for (const b of CLUBS) {
  if (a === b) continue;
  const e = Math.min(...chandailsDesVisiteurs(tribune(a), tribune(b)).map(c => ecartDeCouleur(c, tribune(a)[0])));
  if (e < ECART) flous.push(`${b} chez ${a} : ${e.toFixed(3)}`);
}
exiger(`la poche se distingue de la couleur des locaux, ${CLUBS.length} clubs tous contre tous`, !flous.length, flous.slice(0, 4).join(' ; '));

/* ---------- ce qu'elle fait : la pose, moment par moment ---------- */
const match = (o = {}) => ({ periode: 1, duree: 180, reste: 120, pointage: { A: 1, B: 1 }, series: false, prolongation: false, fusillade: null, fini: false, vainqueur: null, ...o });
const pose = o => etatDeFoule({ locaux: 'A', t: 0, ...o });
exiger('le jeu ordinaire : assise', pose({ match: match() }) === 'assise');
{ // chacun à son heure : quelques-uns à la fois, jamais tous, et plus à l'arrêt
  const vifs = placesDeFoule(geometrie('debout', 1)).filter(q => q.vif), part = (t, arret) => vifs.filter(q => agite(q, t, arret)).length / vifs.length;
  const jeu = [0, 1000, 5000, 9000].map(t => part(t)), arret = [0, 1000, 5000, 9000].map(t => part(t, true));
  exiger('en jeu, de 20 à 40 % de ceux qui ne tiennent pas en place bougent ; plus à l\'arrêt', jeu.every(v => v > 0.2 && v < 0.4) && arret.every((v, i) => v > jeu[i]), `${jeu.map(v => v.toFixed(2)).join(' ')} ; ${arret.map(v => v.toFixed(2)).join(' ')}`);
  const debuts = new Set(); for (let t = 0; t < 640; t += 20) vifs.forEach((q, i) => { if (agite(q, t) !== agite(q, t + 20)) debuts.add(t); });
  exiger('ils ne changent pas tous en même temps', debuts.size > 20, `${debuts.size} instants sur 32`);
  exiger('figée ou tendue, personne ne bouge', autreTemps('figee') === null && autreTemps('tendue') === null && POSES.includes(autreTemps('assise')));
}
exiger('un but des locaux : la fête, en deux temps', pose({ match: match(), but: 'A' }) === 'fete0' && pose({ match: match(), but: 'A', t: 400 }) === 'fete1');
exiger('un but des visiteurs : figée, sans un second temps', [0, 400, 800].every(t => pose({ match: match(), but: 'B', t }) === 'figee'));
exiger('la fin d\'un match serré : tendue', pose({ match: match({ periode: 3, reste: 30 }) }) === 'tendue' && pose({ match: match({ periode: 4, prolongation: true }) }) === 'tendue');
exiger('deux buts d\'écart, ou la 1re période : pas tendue', !finSerree(match({ periode: 3, reste: 30, pointage: { A: 3, B: 1 } })) && !finSerree(match({ reste: 10 })));
exiger('les serviettes : aux arrêts, en séries seulement', pose({ match: match({ series: true }), arret: true }).startsWith('serviettes') && pose({ match: match({ series: true }) }) === 'assise' && pose({ match: match(), arret: true }) === 'assise');
exiger('la victoire des locaux se fête, celle des visiteurs non', pose({ match: match({ fini: true, vainqueur: 'A' }) }).startsWith('fete') && pose({ match: match({ fini: true, vainqueur: 'B' }) }) === 'figee');
exiger('moins de mouvement demandé : un seul temps', new Set([0, 400, 800, 1200].map(t => pose({ match: match({ series: true }), but: 'A', t, reduit: true }))).size === 1);
const toutes = [false, true].map(series => { const vues = new Set(); for (const but of [null, 'A', 'B']) for (const arret of [false, true]) for (const periode of [1, 3]) for (const reste of [10, 120]) for (const t of [0, 400]) vues.add(pose({ match: match({ series, periode, reste }), but, arret, t })); return vues; });
exiger('chaque pose demandée est peinte d\'avance', [...toutes[0]].every(p => POSES.includes(p)) && [...toutes[1]].every(p => POSES_SERIES.includes(p)));

/* ---------- ce que chaque pose change aux pixels ---------- */
const G = geometrie('debout', 1), places = placesDeFoule(G), FOND = 26, w = 2 * Math.ceil(G.demiTravers * n), h = 2 * Math.ceil((G.pMax - G.pMin) * n / 2);
const peint = (p, a = 'MTL', b = 'SJS', series = true) => {
  const d = new Uint8ClampedArray(w * h * 4).fill(FOND), habit = habitDeFoule({ series, locaux: tribune(a), visiteurs: tribune(b) });
  for (const q of places) { const f = habit(q, p); f.peindre(d, w, h, Math.round(travers(G, q.x, q.y) * n + w / 2) - PARTISAN.l / 2, Math.round((G.pMax - enLong(G, q.x, q.y) * G.cos - q.z * G.sin) * n) - PARTISAN.h - f.haut); }
  return d;
};
const difference = (d, e) => { let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] !== e[i] || d[i + 1] !== e[i + 1] || d[i + 2] !== e[i + 2]) k++; return k; };
const images = Object.fromEntries(POSES_SERIES.map(p => [p, peint(p)]));
for (const p of POSES_SERIES) if (p !== 'assise') exiger(`${p} : ça se voit`, difference(images.assise, images[p]) > 800, `${difference(images.assise, images[p])} pixels`);
exiger('les serviettes ne se peignent pas hors des séries', difference(peint('fete0', 'MTL', 'SJS', false), images.fete0) > 100);
// jamais sur la glace ni sur la bande : la peinture reste derrière la vitre
let dehors = 0;
for (const d of Object.values(images)) for (let r = 0; r < h; r++) for (let j = 0; j < w; j++) { if (d[(r * w + j) * 4] === FOND) continue; const q = auSol(G, (j + 0.5 - w / 2) / n, (G.pMax - (r + 0.5) / n) / G.cos); if (horsGlace(q.x, q.y) < VITRE.vitre) dehors++; }
exiger('la foule ne déborde jamais sur la glace, la bande ni la vitre', !dehors, `${dehors} pixels`);
// jamais plus voyante que les joueurs : la clarté moyenne reste loin sous celle de la glace (≈ 240) où ils se découpent
const clartes = CLUBS.map(c => { const d = peint('fete0', c, c === 'MTL' ? 'SJS' : 'MTL'); let s = 0, k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] !== FOND || d[i + 1] !== FOND) { s += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; k++; } return [c, s / k]; }).sort((a, b) => b[1] - a[1]);
exiger('elle reste dans l\'ombre de l\'aréna, même debout (clarté moyenne sous 120 sur 255)', clartes[0][1] < 120, `${clartes[0][0]} ${clartes[0][1].toFixed(0)}`);

/* ---------- les flashs, dix minutes à une image par 8 ms ---------- */
const debuts = []; let avant = null, longs = 0;
for (let t = 0; t < 600000; t += 8) { const f = flashDePhoto(t); if (f && !avant) debuts.push(t); if (f && avant && f.k !== avant.k) longs++; avant = f; }
let pire = 0; for (let i = 0; i < debuts.length; i++) { let k = i; while (k < debuts.length && debuts[k] - debuts[i] < 1000) k++; pire = Math.max(pire, k - i); }
exiger('au plus trois flashs par seconde, dans tout l\'écran', pire <= 3 && debuts.length > 100, `${pire} au pire, ${debuts.length} en dix minutes`);
exiger('jamais deux flashs collés', !longs && FLASHS.duree < FLASHS.ecart);
exiger('moins de mouvement demandé : aucun flash', !Array.from({ length: 5000 }, (_, i) => flashDePhoto(i * 20, true)).some(Boolean));

/* ---------- l'affichage seulement ---------- */
const code = readFileSync(new URL('../js/glace-foule.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
exiger('aucun dé : ni Math.random, ni le générateur du match', !/Math\.random|generateur|\bde\(\)|\.rng/.test(code));
exiger('le moteur ne connaît pas la foule', !/glace-foule/.test(readFileSync(new URL('../js/physique.js', import.meta.url), 'utf8')));
informer('la foule', `${places.length} partisans ; ${POSES.length} poses, ${POSES_SERIES.length} en séries`);
verdict('Sur glace — la foule');
