/*
 * LES PLANCHES DU DESSIN LISSE (JP, 22 déc. 2026 : « Essaie b » ; 25 déc. : *que les sprites aient plus l'air de vraies personnes*). Chaque
 * pixel lance un rayon (vue parallèle) dans les volumes de humain.mjs et d'officiels.mjs : la lumière de l'aréna, son ombre douce, le
 * creux des plis, un fin contour de la couleur qu'il cerne. Aucun modèle téléchargé, aucun générateur d'images. On n'écrit que des
 * NUMÉROS, une matière et un ton (`MATIERES`, js/glace-lisse.js) : le jeu les teint aux couleurs du club, et du joueur.
 *   node scripts/sprites/lisse/rendu.mjs                  écrit data/glace-lisse.bin (un quart d'heure à deux cœurs)
 *   node scripts/sprites/lisse/rendu.mjs foulee voir.png  dessine une planche de contrôle, une rangée par vue
 *     NUMERO=82 : ce numéro au dos (MIROIR=1 : l'image d'un gaucher, retournée) ; ALLURE='{"peau":4,"barbe":1}' : ce joueur-là
 *     VUES=E,S,N : ces vues seulement ; BATON=1 : le bâton cuit partout, même celui que le jeu trace ; FILS=2 : deux cœurs au plus
 *     ESSAI=1 : sans planche de contrôle, dit le poids de ces images et n'écrit rien
 */
import fs from 'node:fs'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url'; import os from 'node:os'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { alertes, dot, norm } from './modele.mjs'; import { humain } from './humain.mjs'; import { gardien, OFFICIELS } from './officiels.mjs'; import { GESTES, CAPS, SEIZE } from './gestes.mjs'; import { png } from './images.mjs';
import { MATIERES, DE_LA_TETE, INDICES, VUES, VUES16, paletteLisse, paletteDuGardien, PALETTE_ARBITRE, encreDuNumero } from '../../../js/glace-lisse.js';
const BORD = 40, N = 320 + 2 * BORD, ECH = 87, ANCRE = [160 + BORD, 200 + BORD], PLONGEE = 0.72;   // px par m ; les patins ; l'élévation de la caméra (rad)
const SE = Math.sin(PLONGEE), CE = Math.cos(PLONGEE), D = [0, CE, -SE], U = [0, SE, CE], LUM = norm([-0.62, -0.5, 0.78]);
const IM = new Map(MATIERES.map((m, i) => [m, i])), tete = v => v >= 8 && v < DE_LA_TETE * 8;
/* Ce qui se teint comme une autre matière, à un ton près. */
const ALIAS = { acier: 'porte', colC: 'epaule', filetC: 'pantalon', lacet: 'botte', couture: 'gant', pli: 'cuir' }, BIAIS = { acier: 0.1, lacet: 0.22, couture: -0.3, pli: -0.3, filetC: 0.12 };
const TISSU = /chandail|epaule|blanc$|lisere|dos|bas|pantalon|ecusson/, TU = 32, FLOU = 1, NT = Math.ceil(N / TU);

/* L'écart entre deux tons d'une matière : les sombres n'en montrent que trois ou quatre, les autres ne se voient pas à la taille du jeu et pèsent. */
const PAS_DE_TON = MATIERES.map(n => (/^(pantalon|gant|botte|ruban)$/.test(n) ? 2 : 1));
/* Un modèle rendu : `m` la matière, `t` le ton (0 à 7), `Z` la profondeur, `no` où l'on est dans le numéro ; `cadre` : ces pixels seulement. */
function couche(M, V, loc, cadre = [0, 0, N - 1, N - 1]) {
  const d = loc(D), u = loc(U), r = loc([1, 0, 0]), lum = loc(LUM), PAS = 1 / ECH, L = [...V].sort((a, b) => (a.fam < b.fam ? -1 : a.fam > b.fam ? 1 : 0)), tuiles = Array.from({ length: NT * NT }, () => []);
  for (const v of L) { const x = dot(v.c, r) * ECH + ANCRE[0], y = -dot(v.c, u) * ECH + ANCRE[1], q = (v.R + 0.05) * ECH; for (let j = Math.max(0, (y - q) / TU | 0); j <= Math.min(NT - 1, (y + q) / TU | 0); j++) for (let i = Math.max(0, (x - q) / TU | 0); i <= Math.min(NT - 1, (x + q) / TU | 0); i++) tuiles[j * NT + i].push(v); }
  let pris;
  const champ = (p, L) => {   // L est rangée par famille : les mêmes se fondent, les autres restent franches
    let m = 9, fe = 9, fn = 9, fv = null, f = null; pris = null;
    for (let i = 0; i < L.length; i++) {
      const v = L[i]; if (v.fam !== f) { if (fe < m) { m = fe; pris = fv; } fe = fn = 9; f = v.fam; }
      const c = v.c, x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], s = v.R + 0.1, q = x * x + y * y + z * z;
      if (q > s * s) { const e = Math.sqrt(q) - v.R; if (e < fe) { fe = e; if (e < fn) { fn = e; fv = v; } } continue; }
      const e = v.d(p), k = v.k, h = k ? Math.max(k - Math.abs(fe - e), 0) : 0; fe = Math.min(fe, e) - (h ? h * h / (4 * k) : 0); if (e < fn) { fn = e; fv = v; }
    }
    if (fe < m) { m = fe; pris = fv; }
    return m;
  };
  const hv = norm([lum[0] - d[0], lum[1] - d[1], lum[2] - d[2]]), m = new Uint8Array(N * N), t = new Uint8Array(N * N), lu = new Float32Array(N * N), Z = new Float32Array(N * N).fill(99), no = new Map();
  for (let j = cadre[1]; j <= cadre[3]; j++) for (let i = cadre[0]; i <= cadre[2]; i++) {
    const T = tuiles[(j / TU | 0) * NT + (i / TU | 0)]; if (!T.length) continue;
    const X = (i + 0.5 - ANCRE[0]) * PAS, Y = -(j + 0.5 - ANCRE[1]) * PAS, o = [0, 1, 2].map(a => r[a] * X + u[a] * Y - d[a] * 3); let s = 0.6, p, ok = false;
    for (let q = 0; q < 110 && s < 6; q++) { p = [o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s]; const e = champ(p, T); if (e < 0.0008) { ok = !!pris; break; } s += e * 0.8; }
    if (!ok) continue;
    const v = pris, k = j * N + i, e = 0.002, n = norm([0, 1, 2].map(a => { const q = [...p], w = [...p]; q[a] += e; w[a] -= e; return champ(q, T) - champ(w, T); }));
    let mat = typeof v.mat === 'function' ? v.mat(p) : v.mat, fond = 0; if (mat.endsWith(':loin')) { mat = mat.slice(0, -5); fond = 1; }
    // la lumière : les lampes de l'aréna (ombre douce), la glace qui renvoie d'en bas, les creux plus sombres
    const l = dot(n, lum), sp = dot(n, hv); let om = 1, ao = 1;
    if (l > 0) { let a = 0.03; for (let q = 0; q < 22 && a < 0.8; q++) { const w = champ([p[0] + n[0] * 0.01 + lum[0] * a, p[1] + n[1] * 0.01 + lum[1] * a, p[2] + n[2] * 0.01 + lum[2] * a], L); om = Math.min(om, 4 * w / a); if (om < 0.02) { om = 0; break; } a += Math.max(0.015, w * 0.9); } }
    for (const [a, g] of [[0.03, 5], [0.08, 2.6]]) ao -= g * Math.max(0, a - champ([p[0] + n[0] * a, p[1] + n[1] * a, p[2] + n[2] * a], L));
    let x = (0.2 + 0.24 * (0.5 + 0.5 * n[2]) + 0.05 * Math.max(0, -n[2])) * Math.max(0.25, ao) + 0.46 * Math.max(0, 0.12 + 0.88 * l) * (0.3 + 0.7 * om); if (TISSU.test(mat)) x = Math.min(x, 0.72 + (x - 0.72) * 0.35);
    x -= 0.16 * (1 + dot(n, d)) ** 3;
    if (mat === 'casque') x += om * (sp > 0.985 ? 0.35 : sp > 0.94 ? 0.14 : 0); else if (/botte|porte|acier/.test(mat)) x += om * (sp > 0.95 ? 0.22 : 0); else if (/peau|gant/.test(mat)) x += om * 0.1 * Math.max(0, sp) ** 18;
    if (/oeil|blancOeil/.test(mat)) x = 0.5;
    x += (BIAIS[mat] || 0) - 0.13 * fond;
    if (M.vitre && (v.fam === 'tete' || v.fam === 'casque')) {   // à travers la visière : seulement son bord et son reflet
      let q = 0.6; for (let a = 0; a < 80 && q < s; a++) { const w = [o[0] + d[0] * q, o[1] + d[1] * q, o[2] + d[2] * q], e = M.vitre.d(w); if (e < 0.0012) { const g = M.vitre.mat(w); if (g !== 'verre' && v.fam === 'tete') mat = g; break; } q += Math.max(0.002, e * 0.8); }
    }
    mat = ALIAS[mat] || mat; if (!IM.has(mat)) throw new Error('matière inconnue : ' + mat);
    if (mat === 'dos') no.set(k, M.dos(p));
    Z[k] = s; m[k] = IM.get(mat); lu[k] = x;
  }
  /* la lumière s'étale un peu dans une même pièce : les bords des tons sont nets et lisses, l'image pèse moins et se peint plus vite ; jamais le visage */
  const doux = Float32Array.from(lu); for (let k = 2 * N; k < N * N - 2 * N; k++) if (m[k] >= DE_LA_TETE) { let a = 0, b = 0; for (let y = -FLOU; y <= FLOU; y++) for (let x = -FLOU; x <= FLOU; x++) { const q = k + y * N + x; if (m[q] === m[k] && Math.abs(Z[q] - Z[k]) < 0.05) { a += lu[q]; b++; } } doux[k] = a / b; }
  lu.set(doux);
  /* un ton d'ombre où une pièce passe devant une autre ; dehors, un fin contour de la couleur qu'il cerne */
  for (let k = N; k < N * N - N; k++) if (m[k]) {
    let x = lu[k]; for (const q of [k + 1, k - 1, k + N, k - N]) if (m[q] && Z[k] - Z[q] > 0.04) x -= 0.09;
    x = 6 * Math.max(0, x - 0.08) / 0.86; const pas = PAS_DE_TON[m[k]]; t[k] = Math.max(1, Math.min(7, 1 + pas * Math.round(x / pas)));
  }
  const bords = [];
  for (let k = N; k < N * N - N; k++) if (!m[k]) { let z = 99, a = 0; for (const q of [k + 1, k - 1, k + N, k - N]) if (m[q] && Z[q] < z) { z = Z[q]; a = m[q]; } if (a) bords.push([k, a, z]); }
  for (const [k, a, z] of bords) { m[k] = a; Z[k] = z; }
  return { px: m.map((a, k) => (a ? a * 8 + t[k] : 0)), Z, no };
}
const cadreDe = (px, bon) => { let a = N, b = N, c = -1, d = -1; for (let k = 0; k < N * N; k++) if (bon(px[k])) { const x = k % N, y = k / N | 0; if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return [a, b, c, d]; };
/* Où est l'axe du bâton derrière un pixel (0 : loin de lui), en m de la caméra. */
const profondeurDuBaton = (M, prof, ecran) => {
  const BANDE = 34, seg = [[M.pom, M.talon], [M.talon, M.fin]].map(([a, b]) => [ecran(a), ecran(b), prof(a), prof(b)]);
  return k => { const i = k % N, j = k / N | 0; let m = BANDE, z = 0; for (const [a, b, za, zb] of seg) { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((i - a[0]) * x + (j - a[1]) * y) / (x * x + y * y || 1))), e = Math.hypot(i - a[0] - x * t, j - a[1] - y * t); if (e < m) { m = e; z = za + (zb - za) * t; } } return z; };
};
const duSien = v => tete(v) || v >> 3 === IM.get('dos');   // la tête et le dos : ce que le jeu pose par joueur
/* Le corps, ce qui passe devant le bâton quand il est libre, les deux gants, la place du numéro, et la tête sans casque. */
function rendre(P, cap, nom) {
  /* la caméra regarde d'en haut : penché vers le fond il s'étirait, penché vers nous il s'écrasait ; il se redresse un peu dans ces deux sens, sa carrure se tient d'un angle à l'autre */
  if (!P.gardien && P.penche > 0 && P.penche < 1) P = { ...P, penche: P.penche * (1 - 0.3 * Math.min(1, 5 - 5 * P.penche) * Math.abs(Math.sin(cap))) };
  const cf = Math.cos(cap), sf = Math.sin(cap), loin = cf > 0.3 ? 0 : cf < -0.3 ? 1 : -1, M = (P.gardien ? gardien : humain)(P, nom, loin);   // cap : 0 = E, π/2 = N
  const rx = [sf, -cf, 0], fw = [cf, sf, 0], loc = v => [v[0] * rx[0] + v[1] * rx[1], v[0] * fw[0] + v[1] * fw[1], v[2]];   // la droite et l'avant du corps, dans le monde
  const d = loc(D), u = loc(U), r = loc([1, 0, 0]), ecran = c => [dot(c, r) * ECH + ANCRE[0], -dot(c, u) * ECH + ANCRE[1]];
  const c0 = couche(M, P.libre ? M.V : [...M.V, ...M.VB], loc), corps = c0.px; let devant = null, nu = null, derriere = 0;
  if (P.libre) {
    /* ce qui passe DEVANT le bâton : les pixels plus proches de la caméra que l'axe du manche, dans une bande large, pour que ça serve encore
       quand le jeu tourne un peu le bâton */
    const z = profondeurDuBaton(M, p => dot(p, d) + 3, ecran); devant = new Uint8Array(N * N);
    for (let k = 0; k < N * N; k++) if (corps[k]) { const b = z(k); if (c0.Z[k] < b - 0.005) devant[k] = 1; else if (b && duSien(corps[k])) derriere = 1; }
  }
  if (!P.gardien && !P.arbitre) {   // tête nue : seulement les pixels de la tête qui changent, `EFFACE` où le casque dépassait
    const [a, b, c, e] = cadreDe(corps, tete), Q = humain({ ...P, nu: true }, nom, loin);
    if (c >= 0) {
      const q = couche(Q, P.libre ? Q.V : [...Q.V, ...Q.VB], loc, [Math.max(0, a - 6), Math.max(0, b - 6), Math.min(N - 1, c + 6), Math.min(N - 1, e + 6)]).px;
      nu = q.map((v, k) => (v !== corps[k] && (tete(v) || tete(corps[k])) ? v || INDICES.efface : 0));
    }
  }
  /* la traînée de la lame (les images rapides) : derrière tout, sur le vrai chemin du bout */
  if (P.trace) {
    const Q = P.trace.map(ecran);
    INDICES.traine.forEach((c, w) => { for (let s = 0; s <= 600; s++) {
      const f = s / 600 * (Q.length - 1), a = Math.min(Q.length - 2, f | 0), t = f - a, R = [15, 7][w] / 2 * (s / 600) ** 0.8 + 0.5, x = Q[a][0] + (Q[a + 1][0] - Q[a][0]) * t, y = Q[a][1] + (Q[a + 1][1] - Q[a][1]) * t;
      for (let j = Math.ceil(y - R); j <= y + R; j++) for (let i = Math.ceil(x - R); i <= x + R; i++) { if (i < 0 || j < 0 || i >= N || j >= N || (i - x) ** 2 + (j - y) ** 2 > R * R) continue; const k = j * N + i; if (corps[k] < 8) corps[k] = c; }
    } });
  }
  const [a, b, c, e] = cadreDe(corps, v => v); if (!a || !b || c === N - 1 || e === N - 1) alertes.push(`${nom} touche le bord`);
  const px = p => ecran(p).map(v => Math.round((v - BORD) * 10) / 10);   // la case du jeu fait 320 : le bord n'est là que pour ce qui en dépasse
  return { corps, devant, nu, derriere, dos: placeDuNumero(corps, c0.no), gants: P.libre ? [px(M.g0), px(M.g1)] : null };
}

/*
 * OÙ VA LE NUMÉRO : [a, b, c, d, e, f], du pixel (x, y) de la case aux cases du chiffre, u = a·x + b·y + c vers sa droite et
 * v = d·x + e·y + f vers le bas, le centre du dos à zéro ; la meilleure surface plane sous les pixels du dos qu'on voit. Null quand il
 * ne se lirait pas : vu de trop de côté, trop caché, ou la tête en bas.
 */
const LISIBLE = { large: 0.36, vu: 0.72, droit: 0.3, serre: 0.3, presque: 0.5 };   // la largeur qui reste d'un chiffre, la part qu'on voit de chacun des deux (un 31 dont le 3 passe derrière l'épaule se lisait 1), combien le bas du chiffre va vers le bas ; resserré, ce qu'il lui reste de large ; la part vue sous laquelle on ne le devine plus
function placeDuNumero(corps, no) {
  const vus = [...no].filter(([k]) => MATIERES[corps[k] >> 3] === 'dos').map(([k, [u, v]]) => [k % N + 0.5, (k / N | 0) + 0.5, u, v]);
  if (vus.length < 40) return null;
  const n = vus.length, m = [0, 1, 2, 3].map(i => vus.reduce((a, q) => a + q[i], 0) / n), som = (i, j) => vus.reduce((a, q) => a + (q[i] - m[i]) * (q[j] - m[j]), 0);
  const xx = som(0, 0), xy = som(0, 1), yy = som(1, 1), det = xx * yy - xy * xy; if (det < 1e-6) return null;
  const [A, B] = [2, 3].map(i => { const p = som(0, i), q = som(1, i), a = (p * yy - q * xy) / det, b = (q * xx - p * xy) / det; return [a, b, m[i] - a * m[0] - b * m[1]]; });
  const D = A[0] * B[1] - A[1] * B[0]; if (D <= 0) return null;   // vu du dedans : jamais en miroir
  const u = [B[1] / D, -B[0] / D], v = [-A[1] / D, A[0] / D], lu = Math.hypot(...u), lv = Math.hypot(...v), sin = (u[0] * v[1] - u[1] * v[0]) / (lu * lv);   // une case du chiffre, à l'écran
  if (lu * sin < LISIBLE.large * 0.034 * ECH || lv * sin < LISIBLE.large * 0.041 * ECH || v[1] / lv < LISIBLE.droit || u[0] / lu < LISIBLE.droit) return null;
  /* il se tasse et se resserre dans ce qu'on voit du dos : le bord en mangeait une colonne (un 82 se lisait 92, un 27 perdait sa barre) */
  const larges = vus.filter(([x, y]) => Math.abs(B[0] * x + B[1] * y + B[2]) < 3).map(([x, y]) => A[0] * x + A[1] * y + A[2]).sort((a, b) => a - b), bord = q => Math.max(-4.8, Math.min(4.8, larges[larges.length * q | 0]));
  const g = bord(0.05), dr = bord(0.95), serre = Math.min(1, (dr - g) / 9); if (!(serre * lu * sin > LISIBLE.serre * 0.034 * ECH)) return null;
  A[2] -= (g + dr) / 2; for (let i = 0; i < 3; i++) A[i] /= serre;
  const cote = [0, 0]; for (const [x, y] of vus) { const u = A[0] * x + A[1] * y + A[2], v = B[0] * x + B[1] * y + B[2]; if (Math.abs(v) < 3 && Math.abs(u) > 0.5 && Math.abs(u) < 4.5) cote[u > 0 ? 1 : 0] += D / serre / 24; }   // un chiffre : quatre cases sur six
  const vu = Math.min(...cote); return vu < LISIBLE.presque ? null : { place: [A, B], net: vu >= LISIBLE.vu };
}
/*
 * Le numéro ne clignote pas : dans un geste qui se répète, une vue le porte à toutes ses images s'il se devine dans chacune et se lit dans plus
 * de la moitié, et à aucune sinon. Ailleurs, seulement où il se lit.
 */
const REPETE = /^(foulee|depart|virage|mi[DG]|recule|revers|porte|manie|repos|glisse\d|souffle|boxe|feteCourse|couche|decu|protege|gGarde|gPas|gPapillon|gAttend|gRegarde)/;
function tenirLeNumero(liste, faites) {
  const suites = new Map(); liste.forEach(([nom, v], i) => { const g = REPETE.test(nom) ? nom.replace(/\d+$/, '') + v : nom + v; suites.set(g, [...(suites.get(g) || []), faites[i]]); });
  for (const L of suites.values()) { const nets = L.filter(q => q.net).length, trou = L.some(q => !q.t[6]); for (const q of L) if (L.length > 1 ? nets * 2 <= L.length || trou : !q.net) q.t[6] = 0; }
}

/* Le grain : un pixel dont trois voisins sur quatre, de la même matière, ont un même ton voisin du sien, prend le leur ; ça ne se voit pas, ça pèse et ça se peint. */
function sansGrain(px, w) {
  const o = px.slice();
  for (let k = w; k < px.length - w; k++) if (px[k] >= DE_LA_TETE * 8 && px[k] & 7) for (const u of [px[k] - 1, px[k] + 1]) if (u >> 3 === px[k] >> 3 && u & 7 && (px[k - 1] === u) + (px[k + 1] === u) + (px[k - w] === u) + (px[k + w] === u) > 2) o[k] = u;
  return o;
}
/* Les octets d'une image, par plages : ce qui se répète, puis combien de fois ; `avant` : ce qui passe devant le bâton coupe une plage, un bit par plage. */
function plages(px, avant) {
  const v = [], n = [], bits = [];
  for (let k = 0; k < px.length;) { let q = 1; while (k + q < px.length && q < 255 && px[k + q] === px[k] && (!avant || avant[k + q] === avant[k])) q++; if (avant?.[k]) bits[v.length >> 3] |= 1 << (v.length & 7); v.push(px[k]); n.push(q); k += q; }
  return { v: Uint8Array.from(v), n: Uint8Array.from(n), a: avant ? Uint8Array.from({ length: Math.ceil(v.length / 8) }, (_, i) => bits[i] || 0) : new Uint8Array(0) };
}
/* L'image rognée : ce que js/glace-lisse.js `lirePlanches` relit. */
function rogner(o) {
  const coupe = (px, [a, b, c, d]) => { const w = c - a + 1, r = new Uint8Array(w * (d - b + 1)); for (let k = 0; k < r.length; k++) r[k] = px[(b + (k / w | 0)) * N + a + k % w]; return r; };
  const C = cadreDe(o.corps, v => v), [a, b, c, d] = C, ici = plages(sansGrain(coupe(o.corps, C), c - a + 1), o.devant && coupe(o.devant, C)), r = { ...ici, t: [ici.v.length, a - BORD, b - BORD, c - a + 1, d - b + 1, o.gants ? o.gants.flat() : 0, 0, 0, o.derriere] };
  if (o.dos) r.net = o.dos.net, r.t[6] = o.dos.place.flatMap(([x, y, c]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4, Math.round((c + x * a + y * b) * 100) / 100]);   // depuis le coin de l'image rognée
  const T = o.nu && cadreDe(o.nu, v => v);
  if (T && T[2] >= 0) { const q = plages(coupe(o.nu, T)); r.nv = q.v; r.nn = q.n; r.t[7] = [q.v.length, T[0] - BORD, T[1] - BORD, T[2] - T[0] + 1, T[3] - T[1] + 1]; }
  return r;
}
const dessin = (P, v, nom) => rogner(rendre(process.env.BATON ? { ...P, libre: false } : P, CAPS[v] + (P.tourne || 0), nom + '-' + v));   // `tourne` : par terre, il est couché de travers
/* Partagé entre les cœurs, un de moins que la machine n'en a : une image sur `n` à chacun. */
const A_FAIRE = Object.entries({ ...GESTES, ...OFFICIELS }).flatMap(([nom, pose]) => (SEIZE.test(nom) ? VUES16 : VUES).filter(v => !process.env.VUES || process.env.VUES.split(',').includes(v)).map(v => [nom, v, pose]));
if (!isMainThread && workerData?.lisse) {
  const { k, n, motif } = workerData, re = new RegExp(motif);
  A_FAIRE.filter(([nom]) => re.test(nom)).forEach(([nom, v, pose], i) => { if (i % n === k) parentPort.postMessage([i, dessin(pose(v), v, nom)]); });
  parentPort.postMessage([-1, [...new Set(alertes)]]);
}
/* Le fichier : l'entête en JSON, puis bout à bout les valeurs, les longueurs, les bits du devant ; la même chose pour les têtes nues. */
function fichier(images) {
  images = [...images].sort(([a], [b]) => { const [x, y] = [a, b].map(n => /^(.*?)(\d+)-(\w+)$/.exec(n)); return x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : x[3] < y[3] ? -1 : x[3] > y[3] ? 1 : x[2] - y[2]; });   // les temps d'un geste vus du même côté se suivent : ils se ressemblent, le fichier pèse un dixième de moins
  const t = Buffer.from(JSON.stringify(Object.fromEntries(images.map(([cle, i]) => [cle, i.t])))), n = Buffer.alloc(4), tas = k => images.map(([, i]) => i[k]).filter(Boolean).map(x => Buffer.from(x)); n.writeUInt32LE(t.length);
  return Buffer.concat([n, t, ...['v', 'n', 'a', 'nv', 'nn'].flatMap(tas)]);
}
if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const [motif, voir] = process.argv.slice(2), re = new RegExp(motif || '.'), liste = A_FAIRE.filter(([nom]) => re.test(nom)), rangs = VUES16.map(() => []), n = Number(process.env.FILS) || Math.max(1, os.cpus().length - 1), faites = [], debut = Date.now();
  await Promise.all(Array.from({ length: n }, (_, k) => new Promise((ok, non) => {
    new Worker(new URL(import.meta.url), { workerData: { lisse: true, k, n, motif: motif || '.' } }).on('message', ([i, r]) => { if (i < 0) alertes.push(...r); else faites[i] = r; }).on('error', non).on('exit', ok);
  })));
  tenirLeNumero(liste, faites);
  console.log([...new Set(alertes)].join(' | ') || 'aucune alerte');
  if (voir) {
    const L = 190, H = 200, allure = JSON.parse(process.env.ALLURE || '{}'), club = { bg: '#c8102e', epaule: '#ffffff', casque: '#c8102e', pantalon: '#1a2c66', seconde: '#192168' }, P = /^\^?\(?g\W?[A-Z]/.test(motif) ? paletteDuGardien(club, allure) : /^\^?\(?a\W?[A-Z]/.test(motif) ? PALETTE_ARBITRE : paletteLisse(club, allure);
    liste.forEach(([, v], i) => rangs[VUES16.indexOf(v)].push(faites[i]));
    const R = rangs.filter(l => l.length), w = Math.max(...R.map(l => l.length)) * L, h = R.length * H, out = Buffer.alloc(w * h * 4, 255);
    for (let k = 0; k < w * h; k++) out.set([230, 238, 246, 255], k * 4);
    const met = (X, Y, v) => { if (X < 0 || Y < 0 || X >= w || Y >= h) return; const q = (Y * w + X) * 4; if (v === INDICES.efface) { out.set([230, 238, 246], q); return; } const A = P[v * 4 + 3] / 255; for (let a = 0; a < 3; a++) out[q + a] = P[v * 4 + a] * A + out[q + a] * (1 - A); };
    R.forEach((l, r) => l.forEach((im, c) => {
      const etale = (v, n, [, x0, y0, W]) => { let k = 0; v.forEach((q, i) => { for (let e = k + n[i]; k < e; k++) if (q) met(c * L + k % W + x0 - 65, r * H + (k / W | 0) + y0 - 60, q); }); };
      etale(im.v, im.n, im.t); if (allure.casque === false && im.t[7]) etale(im.nv, im.nn, im.t[7]);
      if (process.env.NUMERO) encreDuNumero({ v: im.v, n: im.n, w: im.t[3], h: im.t[4], dos: im.t[6] }, process.env.NUMERO, !!process.env.MIROIR, (x, y, part, ton) => { const q = ((r * H + y + im.t[2] - 60) * w + c * L + x + im.t[1] - 65) * 4; for (let a = 0; a < 3; a++) out[q + a] = P[(INDICES.numero + ton) * 4 + a] * part + out[q + a] * (1 - part); });
    }));
    if (process.env.MIROIR) for (let y = 0; y < h; y++) for (let x = 0; x < w >> 1; x++) for (let a = 0; a < 3; a++) { const i = (y * w + x) * 4 + a, j = (y * w + w - 1 - x) * 4 + a, t = out[i]; out[i] = out[j]; out[j] = t; }
    fs.writeFileSync(voir, png(w, h, out));
  } else {
    const brut = fichier(liste.map(([nom, v], i) => [nom + '-' + v, faites[i]])), gz = zlib.gzipSync(brut, { level: 9 });
    if (!process.env.ESSAI) fs.writeFileSync(new URL('../../../data/glace-lisse.bin', import.meta.url), gz);
    console.log(liste.length, 'images', Math.round(brut.length / 1024), 'Ko dépliées', Math.round(gz.length / 1024), 'Ko', Math.round((Date.now() - debut) / 1000), 's');
  }
}
