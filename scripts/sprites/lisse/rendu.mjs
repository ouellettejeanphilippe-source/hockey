/*
 * LES PLANCHES DU PATINEUR LISSE (l'essai B ; JP, 22 déc. 2026 : « Essaie b »). Chaque pixel lance un rayon (vue parallèle)
 * dans les volumes de modele.mjs : aplats de deux ou trois tons, ombre franche, contour d'encre. Aucun modèle téléchargé,
 * aucun générateur d'images. On n'écrit que des NUMÉROS de matière : js/glace-lisse.js les teint aux couleurs du club.
 *   node scripts/sprites/lisse/rendu.mjs                  écrit data/glace-lisse.bin (quelques minutes)
 *   node scripts/sprites/lisse/rendu.mjs foulee voir.png  dessine une planche de contrôle, une rangée par vue
 */
import fs from 'node:fs'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url'; import os from 'node:os'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { modele, alertes, dot, norm } from './modele.mjs'; import { gardien, arbitre, OFFICIELS } from './officiels.mjs'; import { GESTES, CAPS, SEIZE } from './gestes.mjs'; import { png } from './images.mjs';
import { MATIERES, INDICES, VUES, VUES16, paletteLisse, paletteDuGardien, PALETTE_ARBITRE } from '../../../js/glace-lisse.js';
/* `tele` : LES JOUEURS DES ÉCRANS DE LA TÉLÉ (js/glace-heros.js) : les mêmes volumes, trois fois plus fins, la caméra à la hauteur des yeux. */
const TELE = isMainThread ? process.argv[2] === 'tele' : !!workerData?.tele, FOIS = TELE ? 3 : 1;
const BORD = TELE ? 0 : 40, T = 320 * FOIS + 2 * BORD, SS = 1, ECH = 87 * FOIS, ANCRE = [T / 2, TELE ? 720 : 200 + BORD], PLONGEE = TELE ? 0.2 : 0.72;   // px par m ; les patins ; l'élévation de la caméra (rad)
const N = T * SS, SE = Math.sin(PLONGEE), CE = Math.cos(PLONGEE), D = [0, CE, -SE], U = [0, SE, CE], LUM = norm([-0.55, -0.42, 0.8]);
const DEHORS = 3.6 * SS * (TELE ? 2 : 1) / 2, DEDANS = 2.2 * SS * (TELE ? 2 : 1) / 2;   // demi-largeurs
const IM = new Map([...MATIERES, ...MATIERES.map(n => n + ':loin')].map((n, i) => [n, i]));
const { encre: I_ENCRE, fonce: I_FONCE, traine: TR } = INDICES;
const ROUGE = new Set(['chandail', 'epaule', 'ecusson', 'bas', 'blanc', 'lisere', 'bas:loin', 'blanc:loin', 'lisere:loin'].map(n => IM.get(n)));
/* Rend le corps (indices de matière), ce qui passe devant le bâton quand il est libre, et les deux gants, en px de la case. */
function rendre(P, cap, nom) {
  const cf = Math.cos(cap), sf = Math.sin(cap), M = (P.gardien ? gardien : P.arbitre ? arbitre : modele)(P, nom, cf > 0.3 ? 0 : cf < -0.3 ? 1 : -1);   // cap : 0 = E, π/2 = N
  const rx = [sf, -cf, 0], fw = [cf, sf, 0];   // la droite et l'avant du corps, dans le monde
  const loc = v => [v[0] * rx[0] + v[1] * rx[1], v[0] * fw[0] + v[1] * fw[1], v[2]];
  const d = loc(D), u = loc(U), r = loc([1, 0, 0]), lum = loc(LUM), PAS = 1 / (ECH * SS);
  const ecran = c => [dot(c, r) * ECH * SS + ANCRE[0] * SS, -dot(c, u) * ECH * SS + ANCRE[1] * SS];
  let pris = null;
  const champ = (p, L) => {   // L est rangée par famille : les mêmes se fondent, les autres restent franches
    let m = 9, fe = 9, fn = 9, fv = null, f = null; pris = null;
    for (let i = 0; i < L.length; i++) {
      const v = L[i]; if (v.fam !== f) { if (fe < m) { m = fe; pris = fv; } fe = fn = 9; f = v.fam; }
      const c = v.c, x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], s = v.R + 0.12, q = x * x + y * y + z * z;
      if (q > s * s) { const e = Math.sqrt(q) - v.R; if (e < fe) { fe = e; if (e < fn) { fn = e; fv = v; } } continue; }
      const e = v.d(p), k = v.k, h = k ? Math.max(k - Math.abs(fe - e), 0) : 0; fe = Math.min(fe, e) - (h ? h * h / (4 * k) : 0); if (e < fn) { fn = e; fv = v; }
    }
    if (fe < m) { m = fe; pris = fv; }
    return m;
  };
  const hv = norm([lum[0] - d[0], lum[1] - d[1], lum[2] - d[2]]);
  const couche = V => {
    V.sort((a, b) => (a.fam < b.fam ? -1 : a.fam > b.fam ? 1 : 0));
    const TU = 32, nt = Math.ceil(N / TU), tuiles = Array.from({ length: nt * nt }, () => []);
    for (const v of V) { const [x, y] = ecran(v.c), q = (v.R + 0.05) * ECH * SS; for (let j = Math.max(0, (y - q) / TU | 0); j <= Math.min(nt - 1, (y + q) / TU | 0); j++) for (let i = Math.max(0, (x - q) / TU | 0); i <= Math.min(nt - 1, (x + q) / TU | 0); i++) tuiles[j * nt + i].push(v); }
    const Z = new Float32Array(N * N).fill(99), G = new Int16Array(N * N).fill(-1), F = new Int16Array(N * N), A = new Int16Array(N * N), S = new Uint8Array(N * N), grs = [], fams = [];
    const num = (l, x) => { let i = l.indexOf(x); if (i < 0) i = l.push(x) - 1; return i; };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const L = tuiles[(j / TU | 0) * nt + (i / TU | 0)]; if (!L.length) continue;
      const X = (i + 0.5 - ANCRE[0] * SS) * PAS, Y = -(j + 0.5 - ANCRE[1] * SS) * PAS;
      const o = [0, 1, 2].map(a => r[a] * X + u[a] * Y - d[a] * 3); let t = 0.6, p, ok = false;
      for (let s = 0; s < 90 && t < 6; s++) { p = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t]; const e = champ(p, L); if (e < 0.0009) { ok = !!pris; break; } t += e * 0.92; }
      if (!ok) continue;
      const v = pris, k = j * N + i, e = 0.0025, n = norm([0, 1, 2].map(a => { const q = [...p], w = [...p]; q[a] += e; w[a] -= e; return champ(q, L) - champ(w, L); }));
      const mat = typeof v.mat === 'function' ? v.mat(p) : v.mat;
      let l = dot(n, lum);
      if (l > 0.12) { let s = 0.03; for (let q = 0; q < 26 && s < 0.9; q++) { const w = champ([p[0] + n[0] * 0.012 + lum[0] * s, p[1] + n[1] * 0.012 + lum[1] * s, p[2] + n[2] * 0.012 + lum[2] * s], V); if (w < 0.002) { l = 0; break; } s += Math.max(0.012, w); } }
      const sp = dot(n, hv), brille = mat === 'casque' || mat.startsWith('botte') ? sp > 0.965 : mat === 'visiere' ? sp > 0.93 : l > 0.86;
      Z[k] = t; G[k] = num(grs, v.gr); F[k] = num(fams, v.fam); A[k] = IM.get(mat); S[k] = 1 + A[k] * 3 + (l < 0.3 ? 0 : brille ? 2 : 1);
    }
    /* l'encre ; elle garde la profondeur de la pièce qu'elle cerne */
    const ZS = Float32Array.from(Z), rond = (i, j, R, c, z, garde) => { const q = Math.ceil(R); for (let y = -q; y <= q; y++) for (let x = -q; x <= q; x++) { if (x * x + y * y > R * R) continue; const a = i + x, b = j + y; if (a < 0 || b < 0 || a >= N || b >= N) continue; const k = b * N + a; if (!garde(k)) continue; S[k] = c; ZS[k] = Math.min(ZS[k], z); } };
    const mince = new Set(['baton', 'lameB', 'lame0', 'lame1'].map(x => grs.indexOf(x))), traits = [];
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const k = j * N + i; if (G[k] < 0) continue;
      for (const [q, x, y] of [[k + 1, 1, 0], [k - 1, -1, 0], [k + N, 0, 1], [k - N, 0, -1]]) {
        if (G[q] < 0) { traits.push([0, i, j, k]); break; }
        const saut = Z[q] - Z[k];
        if (saut > 0.035 || (F[q] !== F[k] && saut >= 0)) { traits.push([1, i + x, j + y, k, saut]); break; }
      }
    }
    for (const [g, i, j, k, saut] of traits) if (g) { const z = Z[k]; rond(i, j, saut > 0.035 ? DEDANS : DEDANS * 0.75, ROUGE.has(A[k]) && ROUGE.has(A[j * N + i]) && saut < 0.12 ? I_FONCE : I_ENCRE, z, q => G[q] >= 0 && Z[q] > z + 0.004); }
    for (const [g, i, j, k] of traits) if (!g) rond(i, j, mince.has(G[k]) ? DEHORS * 0.8 : DEHORS, I_ENCRE, Z[k], q => G[q] < 0);
    return { S, ZS };
  };
  const c0 = couche(M.V), corps = c0.S, baton = couche(M.VB).S, devant = new Uint8Array(N * N);
  /* ce qui passe DEVANT le bâton : les pixels du corps plus proches de la caméra que l'axe du manche, dans une bande large, pour
     que la couche serve encore quand le jeu tourne un peu le bâton */
  const prof = p => dot(p, d) + 3, seg = (M.pom ? [[M.pom, M.plie || M.talon], ...(M.plie ? [[M.plie, M.talon]] : []), [M.talon, M.fin]] : []).map(([a, b]) => [ecran(a), ecran(b), prof(a), prof(b)]), BANDE = 34 * SS;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i; if (!corps[k]) continue; let m = BANDE, z = 0;
    for (const [a, b, za, zb] of seg) { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((i - a[0]) * x + (j - a[1]) * y) / (x * x + y * y || 1))), e = Math.hypot(i - a[0] - x * t, j - a[1] - y * t); if (e < m) { m = e; z = za + (zb - za) * t; } }
    if (m < BANDE && c0.ZS[k] < z - 0.005) devant[k] = corps[k];
  }
  /* la traînée de la lame (les images rapides) : derrière tout, sur le vrai chemin du bout */
  if (P.trace) {
    const Q = P.trace.map(ecran);
    TR.forEach((c, w) => { for (let s = 0; s <= 600; s++) {
      const f = s / 600 * (Q.length - 1), a = Math.min(Q.length - 2, f | 0), t = f - a, R = [15, 7][w] * SS / 2 * (s / 600) ** 0.8 + 0.5, x = Q[a][0] + (Q[a + 1][0] - Q[a][0]) * t, y = Q[a][1] + (Q[a + 1][1] - Q[a][1]) * t;
      for (let j = Math.ceil(y - R); j <= y + R; j++) for (let i = Math.ceil(x - R); i <= x + R; i++) { if (i < 0 || j < 0 || i >= N || j >= N || (i - x) ** 2 + (j - y) ** 2 > R * R) continue; const k = j * N + i; if (!corps[k] || corps[k] === TR[0]) corps[k] = c; }
    } });
  }
  let bord = false; for (let i = 0; i < N; i++) for (const k of [i, (N - 1) * N + i, i * N, i * N + N - 1]) if (corps[k] || (!P.libre && baton[k])) bord = true;
  if (bord) alertes.push(`${nom} touche le bord`);
  const px = p => ecran(p).map(v => Math.round(v / SS * 10) / 10);
  if (!P.libre) for (let k = 0; k < N * N; k++) if (baton[k] && !devant[k]) corps[k] = baton[k];   // le bâton cuit dans le dessin ; libre, le jeu le trace jusqu'à la lame du moteur
  return { corps, devant: P.libre ? devant : null, haut: M.g0 && px(M.g0), bas: M.g1 && px(M.g1) };
}

/* L'image rognée : [x, y, largeur, hauteur, gant du haut, gant du bas] ; le bit 7 d'un pixel dit « devant le bâton ». */
function rogner(o) {
  let a = N, b = N, c = -1, d = -1;
  for (let k = 0; k < N * N; k++) if (o.corps[k]) { const x = k % N, y = k / N | 0; a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); }
  if (o.haut) for (const p of [o.haut, o.bas]) { p[0] = Math.round((p[0] - BORD) * 10) / 10; p[1] = Math.round((p[1] - BORD) * 10) / 10; }   // la case du jeu fait 320 : le bord n'est là que pour ce qui en dépasse
  const w = c - a + 1, h = d - b + 1, px = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (y + b) * N + x + a; px[y * w + x] = o.corps[k] | (o.devant && o.devant[k] ? 128 : 0); }
  return { t: [a - BORD, b - BORD, w, h, ...(o.devant ? [...o.haut, ...o.bas] : [])], px };
}
/* Les octets d'une image, par plages : ce qui se répète, puis combien de fois (une image pèse un cinquième de moins, et reste petite en mémoire). */
function plages(px) {
  const v = [], n = [];
  for (let k = 0; k < px.length;) { let q = 1; while (k + q < px.length && q < 255 && px[k + q] === px[k]) q++; v.push(px[k]); n.push(q); k += q; }
  return [Buffer.from(v), Buffer.from(n)];
}
const dessin = (P, v, nom) => rogner(rendre(P, CAPS[v] + (P.tourne || 0), nom + '-' + v));   // `tourne` : par terre, il est couché de travers
/* Partagé entre les cœurs, un de moins que la machine n'en a : une image sur `n` à chacun. */
/* La télé : chaque geste dans la vue où on le montre, le bâton toujours dessiné (aucune rondelle du moteur à suivre). */
const DE_TELE = [[/^foulee\d*[02468]$/, 'SSE'], [/^repos/, 'SSE'], [/^(fete\d|decu)/, 'S'], [/^g(Garde|Papillon|Mitaine)/, 'S']];
const pour = nom => (TELE ? DE_TELE.filter(([g]) => g.test(nom)).map(([, v]) => v) : SEIZE.test(nom) ? VUES16 : VUES);
const A_FAIRE = Object.entries({ ...GESTES, ...OFFICIELS }).flatMap(([nom, pose]) => pour(nom).map(v => [nom, v, TELE ? w => ({ ...pose(w), libre: false }) : pose]));
if (!isMainThread && workerData?.lisse) {
  const { k, n, motif } = workerData, re = new RegExp(motif);
  A_FAIRE.filter(([nom]) => re.test(nom)).forEach(([nom, v, pose], i) => { if (i % n === k) parentPort.postMessage([i, dessin(pose(v), v, nom)]); });
  parentPort.postMessage([-1, [...new Set(alertes)]]);
}
if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const [motif, voir] = process.argv.slice(TELE ? 3 : 2), re = new RegExp(motif || '.'), images = {}, valeurs = [], longueurs = [], rangs = VUES16.map(() => []);
  const n = Math.max(1, os.cpus().length - 1), faites = [];
  await Promise.all(Array.from({ length: n }, (_, k) => new Promise((ok, non) => {
    new Worker(new URL(import.meta.url), { workerData: { lisse: true, tele: TELE, k, n, motif: motif || '.' } }).on('message', ([i, r]) => { if (i < 0) alertes.push(...r); else faites[i] = r; }).on('error', non).on('exit', ok);
  })));
  for (const [q, [nom, v]] of A_FAIRE.filter(([nom]) => re.test(nom)).entries()) {
    const i = { ...faites[q], px: Buffer.from(faites[q].px) }, [a, n] = plages(i.px); images[nom + '-' + v] = [a.length, ...i.t]; valeurs.push(a); longueurs.push(n); rangs[VUES16.indexOf(v)].push(i);
  }
  console.log([...new Set(alertes)].join(' | ') || 'aucune alerte');
  if (voir) {
    const L = TELE ? 380 : 190, H = TELE ? 440 : 190, [gx, gy] = TELE ? [290, 150] : [65, 56], P1 = TELE ? 2 : 1, w = Math.max(...rangs.map(l => l.length)) * L, h = rangs.filter(l => l.length).length * H, out = Buffer.alloc(w * h * 4, 255), club = { bg: '#c8102e', epaule: '#ffffff', casque: '#c8102e', pantalon: '#1a2c66', seconde: '#192168' }, P = /^\^?g\W?[A-Z]/.test(motif) ? paletteDuGardien(club) : /^\^?a\W?[A-Z]/.test(motif) ? PALETTE_ARBITRE : paletteLisse(club);
    for (let k = 0; k < w * h; k++) out.set([230, 238, 246, 255], k * 4);
    rangs.filter(l => l.length).forEach((l, r) => l.forEach((im, c) => { const [x0, y0, W, HH, ...g] = im.t; for (let y = 0; y < HH; y += P1) for (let x = 0; x < W; x += P1) { const v = im.px[y * W + x] & 127, X = c * L + ((x + x0 - gx) / P1 | 0), Y = r * H + ((y + y0 - gy) / P1 | 0); if (!v || X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = (Y * w + X) * 4, A = P[v * 4 + 3] / 255; for (let a = 0; a < 3; a++) out[q + a] = P[v * 4 + a] * A + out[q + a] * (1 - A); } }));
    fs.writeFileSync(voir, png(w, h, out));
  } else {
    const t = Buffer.from(JSON.stringify(images)), n = Buffer.alloc(4); n.writeUInt32LE(t.length);
    const brut = Buffer.concat([n, t, ...valeurs, ...longueurs]), gz = zlib.gzipSync(brut, { level: 9 });
    fs.writeFileSync(new URL(`../../../data/glace-${TELE ? 'heros' : 'lisse'}.bin`, import.meta.url), gz);
    console.log(Object.keys(images).length, 'images', Math.round(brut.length / 1024), 'Ko dépliées', Math.round(gz.length / 1024), 'Ko');
  }
}
