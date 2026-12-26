/* LES OUTILS DU MODÈLE : les vecteurs, les volumes, le dessin du chandail. Le corps (humain.mjs) regarde +y, x à sa droite, z en haut ; en mètres. */
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1)), lerp = (a, b, t) => add(a, mul(sub(b, a), t));
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const rotX = t => [[1, 0, 0], [0, Math.cos(t), -Math.sin(t)], [0, Math.sin(t), Math.cos(t)]];   // + : le haut penche vers l'avant
export const rotZ = t => [[Math.cos(t), Math.sin(t), 0], [-Math.sin(t), Math.cos(t), 0], [0, 0, 1]];    // + : tourne vers sa gauche
export const rotY = t => [[Math.cos(t), 0, -Math.sin(t)], [0, 1, 0], [Math.sin(t), 0, Math.cos(t)]];    // + : penche vers sa droite
export const app = (R, v) => [R[0][0] * v[0] + R[1][0] * v[1] + R[2][0] * v[2], R[0][1] * v[0] + R[1][1] * v[1] + R[2][1] * v[2], R[0][2] * v[0] + R[1][2] * v[1] + R[2][2] * v[2]];
export const comp = (A, B) => B.map(c => app(A, c));
export const OS = { baton: 1.16 };
export function ik(a, t, l1, l2, pole) {
  const d = sub(t, a), n0 = len(d), u = mul(d, 1 / n0), n = clamp(n0, Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.999);
  const x = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return [add(add(a, mul(u, x)), mul(norm(sub(pole, mul(u, dot(pole, u)))), h)), n0 / (l1 + l2)];
}
/* ---- volumes : { c, R (sphère englobante), d(p) } ---- */
export const cone = (a, b, r1, r2) => {
  const ba = sub(b, a), bb = dot(ba, ba);
  return { c: lerp(a, b, 0.5), R: Math.sqrt(bb) / 2 + Math.max(r1, r2), t: p => clamp(dot(sub(p, a), ba) / bb, 0, 1),
    d(p) { const x = p[0] - a[0], y = p[1] - a[1], z = p[2] - a[2], h = clamp((x * ba[0] + y * ba[1] + z * ba[2]) / bb, 0, 1); return Math.hypot(x - ba[0] * h, y - ba[1] * h, z - ba[2] * h) - r1 - (r2 - r1) * h; } };
};
const local = (c, M) => p => { const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2]; return [x * M[0][0] + y * M[0][1] + z * M[0][2], x * M[1][0] + y * M[1][1] + z * M[1][2], x * M[2][0] + y * M[2][1] + z * M[2][2]]; };
export const ell = (c, M, r) => { const L = local(c, M); return { c, R: Math.max(...r), L, d(p) { const l = L(p), k0 = Math.hypot(l[0] / r[0], l[1] / r[1], l[2] / r[2]), k1 = Math.hypot(l[0] / r[0] ** 2, l[1] / r[1] ** 2, l[2] / r[2] ** 2); return k1 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1; } }; };
export const boite = (c, M, b, r) => { const L = local(c, M); return { c, R: len(b) + r, L, d(p) { const l = L(p), x = Math.abs(l[0]) - b[0], y = Math.abs(l[1]) - b[1], z = Math.abs(l[2]) - b[2]; return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - r; } }; };

/* coupé net par un plan : garde ce qui est du côté de `-n` (le bas rigide de la culotte, une manche) */
export const coupe = (v, o, n) => ({ ...v, d: p => Math.max(v.d(p), (p[0] - o[0]) * n[0] + (p[1] - o[1]) * n[1] + (p[2] - o[2]) * n[2]) });
/*
 * LE DESSIN DU CHANDAIL, dans le repère du tronc `T` : la bande du bas entre ses filets, l'écusson, les épaules, et dans le dos la
 * place du numéro (`dos`, teintée comme le chandail) ; `dos(p)` : où l'on est dans le chiffre, en cases de `CASE_NO`, le centre à
 * zéro. Le vrai numéro, js/glace-lisse.js l'écrit au moment du jeu.
 */
const CASE_NO = [0.034, 0.041], DEMI_NO = [5.6, 3.7], HAUT_NO = 0.21;   // m par case ; la demi-place, une case de marge comprise (deux chiffres : neuf cases sur six) ; son milieu au-dessus du bassin
export function chandail(T, g = 1) {
  const no = l => [l[0] / (CASE_NO[0] * g), (HAUT_NO - l[2]) / (CASE_NO[1] * g)];
  return { dos: p => no(T.L(p)), corps: p => {
    const l = T.L(p);
    if (l[2] < -0.02) return l[2] < -0.145 ? 'chandail' : l[2] < -0.122 || l[2] > -0.043 ? 'lisere' : 'blanc';   // la bande du bas entre ses deux filets
    if (l[1] < -0.03) { const [u, v] = no(l); if (Math.abs(u) < DEMI_NO[0] && Math.abs(v) < DEMI_NO[1]) return 'dos'; }
    const e = Math.hypot(l[0], (l[2] - 0.23) * 1.1) / g;
    if (l[1] > 0 && e < 0.125) return e > 0.105 ? 'lisere' : Math.abs(l[0]) < 0.062 && Math.abs(l[2] - 0.23 + Math.abs(l[0]) * 0.7 - 0.022) < 0.019 ? 'lisere' : 'ecusson';   // l'écusson : une pastille et son chevron
    return l[2] > 0.375 ? 'epaule' : 'chandail';
  } };
}
export const alertes = [];
/*
 * Une pose : bassin [x,y,z], penche (avant), lacet (+ : épaules vers sa gauche), roulis (+ : vers sa droite), tete [lacet, tangage],
 * pieds [gauche, droit] : { p: le milieu de la lame [x,y,z], ext: pointe vers l'extérieur (rad), pique: pointe vers le bas, carre: roulis },
 * baton : { talon, vers (direction du talon vers le pommeau) | haut (le gant du haut), bas (part du manche où tient la main du bas), lame?,
 * seule? : la main du bas lâche le manche ; où elle va, dans le repère du torse ; absent? : le bâton est par terre, les poings restent }
 */
