/* LES POSES DE LA FOULÉE ET DU FRAPPÉ (l'essai B2 ; gestes.mjs les adapte au jeu et ajoute les autres). Droitier : la main gauche au pommeau, la droite plus bas, la lame à sa droite. */
const TAU = Math.PI * 2;
/* Une courbe fermée par des clés [u, ...valeurs] : Hermite, pentes centrées. */
function boucle(cles) {
  const n = cles.length;
  return u => {
    u = ((u % 1) + 1) % 1; let i = n - 1; while (i > 0 && cles[i][0] > u) i--;
    const K = j => { const q = Math.floor(j / n), c = cles[((j % n) + n) % n]; return [c[0] + q, ...c.slice(1)]; };
    const [a, b, c, d] = [K(i - 1), K(i), K(i + 1), K(i + 2)];
    const h = c[0] - b[0], t = (u - b[0]) / h, t2 = t * t, t3 = t2 * t;
    return b.slice(1).map((v, k) => { k++; const m0 = (c[k] - a[k]) / (c[0] - a[0]) * h, m1 = (d[k] - b[k]) / (d[0] - b[0]) * h; return (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[k] + (t3 - t2) * m1; });
  };
}
/*
 * LA FOULÉE d'une jambe, à temps inégaux : elle GLISSE genou plié (0 à .34, presque immobile), POUSSE d'un coup (.34 à .53),
 * TIENT l'extension (.53 à .66, la pose qu'on lit), puis REVIENT vite et bas sous le bassin (.66 à .97).
 *        u     écart  avant  haut  ouvert  pique carre */
const JAMBE = boucle([
  [0.00, 0.05, 0.24, 0.00, 0.05, 0.0, 0.0],
  [0.18, 0.05, 0.19, 0.00, 0.10, 0.0, 0.0],
  [0.34, 0.10, 0.02, 0.00, 0.35, 0.0, -0.08],
  [0.44, 0.29, -0.26, 0.00, 0.70, 0.0, -0.28],
  [0.53, 0.42, -0.54, 0.00, 0.80, 0.1, -0.35],
  [0.65, 0.44, -0.62, 0.02, 0.78, 0.25, -0.3],
  [0.75, 0.32, -0.54, 0.09, 0.55, 0.5, -0.2],
  [0.86, 0.13, -0.18, 0.10, 0.25, 0.3, 0.0],
  [0.95, 0.05, 0.14, 0.03, 0.08, 0.05, 0.0],
]);
/* Ce que chaque vue triche, comme un dessinateur. `ar`, `la` : combien la poussée part derrière et de côté, [gauche, droite] ;
   `lev` : la hauteur du retour ; `pom`, `talon` : le bâton au neutre. */
export const VUE = {
  E: { penche: 0.7, ar: [0.98, 1.1], la: [0.12, 0.72], lev: 1, talon: [0.32, 0.94], pom: [-0.08, 0.4, 0.84], ferme: 0.5 },
  SE: { penche: 0.6, ar: [-0.35, 0.8], la: [1.7, 1.1], lev: 0.5, talon: [0.62, 0.62], pom: [0.02, 0.4, 0.8], ferme: 0.6 },
  S: { penche: 0.5, ar: [0.3, 0.3], la: [1.35, 1.35], lev: 0.6, talon: [0.5, 0.66], pom: [-0.04, 0.38, 0.8], ferme: 0.8 },
  N: { penche: 0.7, ar: [0.72, 0.72], la: [1.15, 1.15], lev: 1, talon: [0.8, 0.36], pom: [0.02, 0.4, 0.82], ferme: 0.3 },
  NE: { penche: 0.7, ar: [1, 0.4], la: [0.9, 1.6], lev: 1, talon: [0.5, 0.86], pom: [-0.02, 0.42, 0.8], ferme: 0.4 },
};
VUE.O = { ...VUE.E, ar: [1, 0.92], la: [0.6, 0.12], talon: [0.5, 0.92], pom: [-0.06, 0.42, 0.8] }; VUE.SO = { ...VUE.SE, ar: [0.8, -0.35], la: [1.1, 1.7] }; VUE.NO = { ...VUE.NE, ar: [0.4, 1], la: [1.6, 0.9] };
export function foulee(u, vue) {
  const V = VUE[vue], onde = q => { const c = Math.cos(TAU * (u - 0.585 - q)); return c * (1.35 - 0.35 * c * c); };
  const c = onde(0), r = onde(0.05), c2 = Math.cos(2 * TAU * (u - 0.585));   // c = 1 : la droite tendue, le poids à gauche ; r : les bras, en retard
  const pied = (v, i) => { const [e, a, z, ext, pique, carre] = JAMBE(v), s = i ? 1 : -1; return { p: [s * (0.05 + (e - 0.05) * V.la[i]) - 0.07 * c, a < 0 ? a * V.ar[i] : a, Math.max(0, z * V.lev)], ext, pique, carre }; };
  return {
    bassin: [-0.085 * c, 0.02, 0.775 - 0.04 * c2], penche: V.penche + 0.05 * c2, lacet: 0.1 + 0.27 * r, lacetBassin: -0.14 * c, roulis: 0.05 - 0.09 * r, tete: [0, -0.04], calme: 0.35,
    pieds: [pied(u + 0.5, 0), pied(u, 1)],
    baton: { talon: [V.talon[0] - 0.12 * r, V.talon[1] + 0.07 * r, 0.03], pom: [V.pom[0] - 0.07 * r, V.pom[1] + 0.02 * r, V.pom[2] - 0.02 * c2], bas: 0.33, ferme: V.ferme + 0.2 * r },
  };
}
/* Les huit vues d'entre deux (`ESE`, `SSE`…) : la moyenne de leurs voisines. */
const TOUR = ['E', 'SE', 'S', 'SO', 'O', 'NO', 'N', 'NE'];
/* LE FRAPPÉ, en sept poses clés. L'épaule gauche vers le but, la poitrine vers la rondelle (à sa droite). `mur` : où pointe le bout de la lame. */
const L = 1.16, C = (bassin, penche, lacet, lacetBassin, tete, g, d, talon, haut, bas, lame, coudes, plie = [0, 0, 0]) => {
  const v = haut.map((x, i) => x - talon[i]), n = Math.hypot(...v), vers = v.map(x => x / n);
  return { bassin, penche, lacet, lacetBassin, tete, coudes, pieds: [g, d].map(([x, y, z, ext, pique]) => ({ p: [x, y, z], ext, pique })), g0: talon.map((x, i) => x + vers[i] * L), vers, bas, lame, plie };
};
const BAS = [[-0.7, -0.1, -1], [1, -0.4, -0.7]], ELAN = [[-0.5, 0.3, -1], [0.9, -0.9, 0.1]], SUIVI = [[-0.3, -0.2, -1], [1, -0.1, -0.6]];
const CLES = [
  /* 0 prêt      */ C([0, 0.04, 0.8], 0.5, -0.3, -0.2, [0, 0.1], [-0.12, 0.3, 0, -0.1, 0], [0.12, -0.2, 0, 0.5, 0], [0.62, 0.42, 0.03], [0, 0.42, 0.9], 0.42, [1, 0.3, 0.5], BAS),
  /* 1 élan bas  */ C([0, -0.08, 0.83], 0.45, -0.75, -0.5, [0.1, 0.05], [-0.12, 0.36, 0, -0.2, 0], [0.12, -0.26, 0, 0.5, 0], [0.55, -0.7, 0.5], [0.26, 0.34, 0.96], 0.42, [0.2, -0.3, 1], BAS),
  /* 2 sommet    */ C([0, -0.17, 0.86], 0.24, -1.0, -0.7, [0.15, 0], [-0.12, 0.46, 0, -0.2, 0], [0.12, -0.27, 0, 0.5, 0], [0.16, -0.72, 1.95], [0.4, 0.22, 1.12], 0.42, [0, 0.6, 1], ELAN),
  /* 3 descente  */ C([-0.02, 0.08, 0.8], 0.55, -0.7, -0.3, [0, 0.15], [-0.12, 0.48, 0, -0.1, 0], [0.12, -0.36, 0, 0.5, 0.1], [0.62, -0.55, 0.95], [0.2, 0.44, 1.02], 0.44, [0.4, -0.5, 1], ELAN),
  /* 4 contact   */ C([-0.03, 0.2, 0.73], 0.72, -0.35, 0, [0, 0.2], [-0.14, 0.52, 0, 0.1, 0], [0.1, -0.5, 0.0, 0.55, 0.25], [0.6, 0.46, 0.03], [0.02, 0.66, 0.92], 0.44, [1, 0.1, 0.6], BAS, [0, 0.09, 0]),
  /* 5 suivi bas */ C([-0.05, 0.22, 0.74], 0.6, 0.15, 0.25, [0, 0], [-0.12, 0.48, 0, 0.15, 0], [0.16, -0.5, 0.03, 0.6, 0.45], [0.34, 0.9, 0.42], [-0.08, 0.5, 0.94], 0.38, [0.2, 0, 1], SUIVI),
  /* 6 suivi haut*/ C([-0.06, 0.2, 0.79], 0.34, 0.55, 0.45, [-0.1, 0], [-0.12, 0.44, 0, 0.2, 0], [0.16, -0.5, 0.08, 0.55, 0.65], [0.02, 1.0, 1.7], [-0.16, 0.42, 1.06], 0.38, [-0.4, -0.3, 1], SUIVI),
];
const mel = (f, ...o) => Array.isArray(o[0]) ? o[0].map((_, i) => mel(f, ...o.map(x => x[i]))) : typeof o[0] === 'object' ? Object.fromEntries(Object.keys(o[0]).map(k => [k, mel(f, ...o.map(x => x[k]))])) : f(...o);
TOUR.forEach((a, i) => { const b = TOUR[(i + 1) % 8]; VUE[a.length < b.length ? a + b : b + a] = mel((x, y) => (x + y) / 2, VUE[a], VUE[b]); });
export function tir(s) {
  const i = Math.min(5, Math.floor(s)), t = s - i, k = j => CLES[Math.max(0, Math.min(6, j))];
  const P = mel((a, b, c, d) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3), k(i - 1), k(i), k(i + 1), k(i + 2));
  const n = Math.hypot(...P.vers), vers = P.vers.map(x => x / n);
  P.baton = { vers, talon: P.g0.map((x, j) => x - vers[j] * L), bas: P.bas, lame: P.lame, plie: Math.abs(s - 4) < 0.05 ? P.plie : null };
  return P;
}
