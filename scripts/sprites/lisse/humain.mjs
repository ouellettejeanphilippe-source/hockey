/*
 * LE CORPS (JP, 25 déc. 2026 : *je veux que les sprites aient plus l'air de vraies personnes*) : le patineur et l'arbitre au complet, la
 * tête et les tissus du gardien. Les poses viennent de gestes.mjs. Un homme de six pieds : la tête à 1/7,5 de la hauteur, le cou, un visage,
 * des cheveux, un chandail qui tombe et qui plisse. Un seul corps pour tous : js/glace-lisse.js teint la peau, les cheveux, la barbe et la
 * visière de chacun ; sans casque (`nu`), sa tignasse se dessine à part (rendu.mjs).
 */
import { add, sub, mul, dot, len, norm, lerp, cross, rotX, rotY, rotZ, app, comp, ik, cone, ell, boite, chandail, OS, alertes } from './modele.mjs';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), lisse = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/*
 * LES MESURES d'un homme de 6 pi 1 po (la moyenne de la LNH), en m : les longueurs de segments de Drillis et Contini, en parts de la taille
 * (cuisse 0,245, jambe 0,246, bras 0,186, avant-bras 0,146 et la demi-main qui serre, hanche à épaule 0,288, demi-largeur 0,102 à l'articulation).
 */
const TAILLE = 1.86, L = { cuisse: 0.245 * TAILLE, tibia: 0.246 * TAILLE, bras: 0.186 * TAILLE, avant: (0.146 + 0.04) * TAILLE, dos: 0.288 * TAILLE, epaule: 0.102 * TAILLE, hanche: 0.047 * TAILLE };
const HAUT = 1.1;   // le bassin des poses, écrites pour des jambes plus courtes

/* Les plis : une vague au front raide (le tissu casse, il n'ondule pas), qui se tord un peu. `a` : le long du tissu, `b` : autour. */
const pli = (a, b) => { const s = Math.sin(a + 0.9 * Math.sin(b * 1.7 + a * 0.23) + b); return s > 0 ? s ** 0.7 : -((-s) ** 1.6) * 0.8; };

/* LA TÊTE, dans son repère : x à sa droite, y devant, z en haut ; 24 cm du menton au crâne, 26 avec le casque. */
export function teteHumaine(S, h, [tl, tt], { gardien = false, nu = false, avance = 0.05, roule = 0 } = {}) {
  const Rh = comp(rotZ(tl), comp(rotY(roule), rotX(tt))), nq = h([0, avance, 0.47]), th = add(nq, app(Rh, [0, 0.05, 0.155])), H = v => add(th, app(Rh, v));
  const E = (c, r) => ell(H(c), Rh, r), loc = ell(th, Rh, [0.1, 0.1, 0.1]).L;
  // le cou, et ses deux muscles jusqu'aux clavicules
  const peauCou = p => { const l = loc(p); return l[1] < 0.012 && l[2] > -0.17 ? 'nuque' : 'peau'; };
  S(cone(h([0, 0.0, 0.405]), H([0, -0.022, -0.05]), 0.068, 0.058), peauCou, 'tete', 0.02);
  const visage = p => {
    const l = loc(p), x = Math.abs(l[0]), y = l[1], z = l[2];
    if (y < -0.028 - z * 0.15 || (y < 0.012 && z > 0.02)) return z < -0.085 ? 'nuque' : 'cheveux';   // les tempes et l'arrière du crâne
    if (y > 0.03 && x > 0.013 && x < 0.05) {
      if (Math.hypot((x - 0.031) / 0.0155, (z - 0.004) / 0.0075) < 1) return Math.abs(x - 0.031) < 0.0075 ? 'oeil' : 'blancOeil';
      if (Math.abs(z - 0.023 + (x - 0.03) ** 2 * 9) < 0.0048 && x > 0.012) return 'sourcil';
    }
    if (y > 0.05 && x < 0.024 && Math.abs(z + 0.066) < 0.0075) return Math.abs(z + 0.066) < 0.0022 ? 'bouche' : 'levre';
    // la barbe : la moustache, le menton, la mâchoire, les favoris
    if (z < -0.045 && y > 0.045 && x < 0.034 && z > -0.062) return 'barbe';
    if (z < -0.052 - 0.1 * Math.max(0, y - 0.05) + lisse(0.03, 0.07, x) * 0.034 && z > -0.14) return y > -0.02 ? 'barbe' : 'nuque';
    return x > 0.052 && y < 0.022 && z < 0 && z > -0.06 ? 'barbe' : z < 0.045 ? 'peauV' : 'peau';
  };
  const V = (v, k = 0.018, m = visage) => S(v, m, 'tete', k);
  V(E([0, -0.012, 0.03], [0.074, 0.094, 0.086]));
  V(E([0, 0.024, -0.03], [0.063, 0.066, 0.086]));                        // la face, plus étroite que le crâne
  V(E([0, 0.04, -0.089], [0.044, 0.044, 0.03]), 0.03);                   // la mâchoire et le menton
  V(E([0, 0.078, -0.103], [0.02, 0.014, 0.014]), 0.02);
  [-1, 1].forEach(c => {
    V(E([c * 0.054, -0.005, -0.066], [0.014, 0.034, 0.024]), 0.03);      // l'angle de la mâchoire
    V(E([c * 0.045, 0.06, -0.025], [0.02, 0.018, 0.014]), 0.022);        // la pommette
    V(E([c * 0.031, 0.083, 0.021], [0.026, 0.013, 0.008]), 0.012);       // l'arcade
    S(E([c * 0.077, -0.012, -0.018], [0.012, 0.021, 0.032]), 'oreille', 'tete', 0.006);
  });
  V(cone(H([0, 0.088, 0.012]), H([0, 0.108, -0.026]), 0.009, 0.0125), 0.012); // le nez
  V(E([0, 0.09, -0.066], [0.026, 0.011, 0.012]), 0.012);
  // les cheveux dans le cou : collés à la nuque ; puis la mèche qui tombe sur le col (courts : ceux-là se teignent comme la peau et le chandail)
  const cheveu = p => { const l = loc(p); return l[2] < -0.118 + 0.012 * Math.sin(l[0] * 130) ? 'meche' : l[2] < -0.075 ? 'nuque' : 'cheveux'; };
  S(E([0, -0.066, -0.06], [0.068, 0.036, 0.07]), cheveu, 'tete', 0.03);
  S(E([0, -0.088, -0.13], [0.074, 0.03, 0.062]), cheveu, 'tete', 0.03);
  if (nu) {   // sans casque : une tignasse des années 70, sa raie de côté, les oreilles à demi couvertes
    const tig = E([0, -0.022, 0.04], [0.088, 0.105, 0.095]), mch = l => 0.0035 * Math.sin(l[0] * 95 + 2.2 * Math.sin(l[1] * 38 + l[2] * 30)) + 0.004 * Math.sin((l[0] - 0.03) * 60 + l[2] * 40);
    S({ ...tig, d(p) { const l = loc(p), x = Math.abs(l[0]), front = l[1] > 0.0 ? 0.052 - (l[0] - 0.025) * 0.28 * (l[1] > 0.04 ? 1 : 0) - lisse(0.05, 0.078, x) * 0.05 : 0.052 - lisse(0.0, -0.045, l[1]) * 0.14 - lisse(0.05, 0.078, x) * 0.05; return Math.max(tig.d(p) + mch(l), front - l[2]) * 0.8; } }, 'cheveux', 'tignasse', 0);
    [-1, 1].forEach(c => S(E([c * 0.079, -0.022, -0.012], [0.014, 0.034, 0.045]), 'cheveux', 'tignasse', 0.02));
    return { H, Rh, loc };
  }
  if (gardien) return { H, Rh, loc };
  /* le casque : une coque de cinq pouces, plus longue que large, plate dessus, l'arête du front, la nuque plus basse, l'oreille dégagée */
  const cal = boite(H([0, -0.012, 0.043]), Rh, [0.013, 0.036, 0.008], 0.094);
  const bord = l => { const x = Math.abs(l[0]); return l[1] > 0.035 ? 0.0 - (l[1] - 0.035) * 0.02 : l[1] > -0.045 ? -0.0 - lisse(0.035, 0.0, l[1]) * 0.012 + 0 * x : -0.012 - lisse(-0.045, -0.075, l[1]) * 0.05; };
  S({ ...cal, d(p) { const l = cal.L(p); return Math.max(cal.d(p) - 0.0035 * lisse(0.012, 0.018, Math.abs(l[0])) * lisse(0.03, 0.05, l[2]) * (1 - lisse(0.042, 0.048, Math.abs(l[0]))), bord(l) - l[2]); } }, p => {
    const l = cal.L(p), x = Math.abs(l[0]);
    if (l[2] > 0.035 && Math.abs(x - 0.047) < 0.0075 && Math.min(Math.abs(l[1] - 0.045), Math.abs(l[1] + 0.005), Math.abs(l[1] + 0.055)) < 0.017) return 'event';
    if (Math.abs(l[1] + 0.022 + (l[2] < 0.04 ? (0.04 - l[2]) * 0.5 : 0)) < 0.0035 && x > 0.05) return 'event';   // la jointure des deux coques
    return l[2] < bord(l) + 0.007 ? 'event' : 'casque';
  }, 'casque');
  /* la mentonnière */
  const sang = E([0, 0.002, -0.03], [0.079, 0.082, 0.1]);
  [-1, 1].forEach(c => { S(cone(H([c * 0.076, 0.018, 0.035]), H([c * 0.062, 0.03, -0.075]), 0.0042, 0.0042), 'sangle', 'tete'); });
  /* la visière ne cache rien : le rendu regarde à travers (`vitre`), et ne garde que son bord et son reflet */
  const vis = E([0, -0.002, 0.0], [0.092, 0.117, 0.15]);
  const vitre = { ...vis, d(p) { const l = vis.L(p); return Math.max(vis.d(p), 0.012 - l[1], l[2] - 0.05, -0.04 - l[2] - Math.abs(l[0]) * 0.12); }, mat: p => { const l = vis.L(p); return l[2] < -0.033 - Math.abs(l[0]) * 0.12 || (l[1] < 0.018) ? 'bord' : Math.abs(l[0] + 0.05 - l[2] * 0.7) < 0.005 && l[1] > 0.095 ? 'reflet' : 'verre'; } };
  return { H, Rh, loc, vitre, sang };
}

/* LE BRAS, de l'épaule `e` à la main `m` : la manche ample qui plisse au coude ; `r` : sa grosseur. Rend l'axe de l'avant-bras. */
export function manche(S, e, m, pole, R, i, { mat, r = 1, bout = 0.74 }) {
  const [co, ext] = ik(e, m, L.bras * R, L.avant * R, pole), haut = cone(e, co, 0.08 * r, 0.069 * r), av = cone(co, lerp(co, m, bout), 0.069 * r, 0.06 * r), fm = 'bras' + i, ax = norm(sub(m, co)), a0 = norm(sub(co, e)), creux = norm(sub(ax, a0));   // le creux du coude, où le tissu s'écrase
  const plisse = (v, b) => ({ ...v, R: v.R + 0.01, d(p) { const u = sub(p, co), n = len(u) || 1, pres = lisse(0.24, 0.02, n), dd = dot(u, creux) / n; return v.d(p) + 0.008 * (0.4 + 0.65 * pres) * pli(v.t(p) * 21 + b, 2.2 * dd); } });
  S(plisse(haut, i * 2), p => mat(haut.t(p), 0, p), 'chandail', 0.05);
  S(plisse(av, 1 + i), p => mat(av.t(p), 1, p), fm, 0.05);
  return [ax, ext];
}

/* LE PATIN : une bottine moulée, le tendon haut, la languette, le porte-lame, la lame. */
export function patin(S, q, Rp, i, l, jambe = Rp[2]) {
  const m = p => 'botte' + l, f = 'botte' + i, tige = norm(lerp(Rp[2], jambe, 0.75)), t = (y, z) => add(q([0, y, 0.13]), mul(tige, z));   // la tige suit la jambe : la cheville plie
  S(cone(t(-0.055, 0.105), q([0, -0.055, 0.13]), 0.055, 0.05), m, f, 0.03);
  S(cone(t(-0.085, 0.125), q([0, -0.092, 0.12]), 0.024, 0.03), m, f, 0.03);
  S(cone(t(-0.01, 0.115), q([0, 0.02, 0.14]), 0.03, 0.035), p => 'lacet' + l, f, 0.025);
  S(cone(q([0, -0.07, 0.1]), q([0, 0.118, 0.088]), 0.043, 0.035), m, f, 0.04);
  S(boite(q([0, 0.0, 0.045]), Rp, [0.007, 0.115, 0.014], 0.007), p => 'porte', 'lame' + i);
  S(boite(q([0, 0.01, 0.016]), Rp, [0.002, 0.15, 0.012], 0.004), p => 'acier', 'lame' + i);
}

/* Le chandail de l'arbitre : rayé de haut en bas. */
/*
 * UN VOLUME LE LONG D'UN OS : des coupes ovales, chacune son centre, son repère et ses rayons (de côté, devant, derrière), lissées de l'une à
 * l'autre. C'est ce qui donne une cuisse, un mollet, une cage, au lieu d'un tuyau. `L(p)` : [vers sa droite, devant, le long (`z` des coupes)].
 */
export function fuseau(coupes, { plis, fin = 0.03 } = {}) {
  const n = coupes.length, C = coupes.map(q => ({ ...q, r: [q.rx, q.rf, q.rb, q.z] })), pente = C.map((q, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(n - 1, i + 1)]; return q.r.map((_, k) => (b.r[k] - a.r[k]) / (Math.min(n - 1, i + 1) - Math.max(0, i - 1))); });
  const cote = (p, q) => { const M = q.M[2]; return (p[0] - q.c[0]) * M[0] + (p[1] - q.c[1]) * M[1] + (p[2] - q.c[2]) * M[2]; };
  const lire = p => {
    let i = 0, a = cote(p, C[0]), b = a, bout = 0, t = 0;
    if (a < 0) bout = -a;
    else { for (i = 0; i < n - 1; i++) { b = cote(p, C[i + 1]); if (b <= 0) break; a = b; } if (i === n - 1) { i = n - 2; t = 1; bout = b; } else t = a / (a - b || 1); }
    const A = C[i], B = C[i + 1], t2 = t * t, t3 = t2 * t, h = k => (2 * t3 - 3 * t2 + 1) * A.r[k] + (t3 - 2 * t2 + t) * pente[i][k] + (3 * t2 - 2 * t3) * B.r[k] + (t3 - t2) * pente[i + 1][k];
    const e = k => p[k] - A.c[k] - (B.c[k] - A.c[k]) * t, x0 = e(0), x1 = e(1), x2 = e(2), m = (r, k) => A.M[r][k] + (B.M[r][k] - A.M[r][k]) * t;
    return { x: x0 * m(0, 0) + x1 * m(0, 1) + x2 * m(0, 2), y: x0 * m(1, 0) + x1 * m(1, 1) + x2 * m(1, 2), rx: h(0), rf: h(1), rb: h(2), z: h(3), bout, bas: a < 0 };
  };
  const c = mul(C.reduce((s, q) => add(s, q.c), [0, 0, 0]), 1 / n), R = Math.max(...C.map(q => len(sub(q.c, c)) + Math.max(q.rx, q.rf, q.rb))) + (plis ? 0.02 : 0);
  return { c, R, L: p => { const l = lire(p); return [l.x, l.y, l.z + (l.bas ? -l.bout : l.bout)]; }, d(p) {
    const l = lire(p), ry = l.y > 0 ? l.rf : l.rb, k0 = Math.hypot(l.x / l.rx, l.y / ry), k1 = Math.hypot(l.x / l.rx ** 2, l.y / ry ** 2);
    let q = k1 < 1e-6 ? -Math.min(l.rx, ry) : k0 * (k0 - 1) / k1; if (plis) q += plis(l);
    return (l.bout > 0 ? Math.hypot(Math.max(q + fin, 0), l.bout) - fin : q) * 0.85;
  } };
}
/* Le repère d'un os : `z` le long, `y` vers `devant`. */
const repereDe = (a, b, devant) => { const z = norm(sub(b, a)), y = norm(sub(devant, mul(z, dot(devant, z)))); return [cross(y, z), y, z]; };
/* Des coupes le long d'un os droit : [part de l'os, de côté, devant, derrière]. */
const lelong = (a, b, M, coupes) => coupes.map(([t, rx, rf, rb = rf]) => ({ c: lerp(a, b, t), M, rx, rf, rb, z: t }));

/* LE DOS : du bassin aux épaules, il se courbe et se tord ; `en(z)` : le centre et le repère à `z` mètres du bassin le long de la colonne. */
export function colonne(P, b) {
  const pl = P.penche, courbe = Math.min(0.3, 0.45 * Math.max(0, pl)) * (1 - lisse(1.05, 1.4, pl)), lb = P.lacetBassin ?? (P.lacet || 0) * 0.4, ro = P.roulis || 0;
  /* UN SEUL AXE : le corps penche dans une direction, et les épaules se tordent autour de la colonne, jamais autour de la verticale (le buste penché partait de côté, la tête restait derrière) */
  const torsion = 0.6 * Math.tanh(((P.lacet || 0) - lb) * 0.8 / 0.6), cap = lb + 0.4 * torsion;
  const tour = f => { const s = lisse(0, 1, f); return comp(rotZ(cap), comp(rotY(ro * (0.6 + 0.4 * s)), comp(rotX(pl + courbe * (2 * s - 1)), rotZ(torsion * (s - 0.4))))); };
  const N = 16, pts = [b], pas = L.dos / N; for (let i = 0; i < N; i++) pts.push(add(pts[i], mul(tour((i + 0.5) / N)[2], pas)));
  return z => { const f = z / L.dos, M = tour(f); if (f <= 0) return { c: add(b, mul(M[2], z)), M }; if (f >= 1) return { c: add(pts[N], mul(M[2], z - L.dos)), M }; const i = Math.min(N - 1, f * N | 0); return { c: lerp(pts[i], pts[i + 1], f * N - i), M }; };
}
/* LE DESSIN DU CHANDAIL, `l` lu sur le fuseau du tronc : la bande du bas, l'écusson à la poitrine, l'empiècement des épaules, et dans le dos la place du numéro. */
const CASE = [0.032, 0.041], MILIEU_NO = 0.3;
export const dessin = l => {
  if (l[2] < 0.04) return l[2] < -0.085 ? 'chandail' : l[2] < -0.063 || l[2] > 0.018 ? 'lisere' : 'blanc';
  if (l[1] < -0.03 && Math.abs(l[0] / CASE[0]) < 5.6 && Math.abs((MILIEU_NO - l[2]) / CASE[1]) < 3.7) return 'dos';
  const e = Math.hypot(l[0], (l[2] - 0.34) * 1.1);
  if (l[1] > 0 && e < 0.108) return e > 0.09 ? 'lisere' : Math.abs(l[0]) < 0.054 && Math.abs(l[2] - 0.34 + Math.abs(l[0]) * 0.7 - 0.02) < 0.017 ? 'lisere' : 'ecusson';
  return l[2] > 0.478 ? 'epaule' : 'chandail';
};

export const placeDuNo = T => p => { const l = T.L(p); return [l[0] / CASE[0], (MILIEU_NO - l[2]) / CASE[1]]; };
/* Les plis du tronc : en bas et sur les flancs, presque rien sous le numéro ni aux épaules. */
export const plisDuTronc = l => {
  const flanc = lisse(0.07, 0.16, Math.abs(l.x)), enBas = lisse(0.25, 0.0, l.z), haut = lisse(0.44, 0.5, l.z), plat = l.y < 0 ? 1 - lisse(0.1, 0.16, Math.abs(l.x)) : 0;
  return 0.018 * (0.25 + 0.75 * enBas + 0.6 * flanc) * (1 - haut) * (1 - 0.7 * lisse(-0.05, -0.12, l.z)) * (1 - 0.75 * plat * lisse(0.05, 0.14, l.z)) * pli(l.z * 34 + Math.abs(l.x) * 26, 1.5 * Math.sin(l.x * 11 + (l.y > 0 ? 1.4 : -0.7)));
};
/* Le bas du chandail : `k` dit combien la gravité le tire vers la glace ; et il se pose sur la culotte, il ne passe pas au travers. */
export const pendant = (dos, k) => z => { const q = dos(z), v = norm(lerp(q.M[2], [0, 0, 1], k)); return { c: add(dos(0).c, mul(v, z)), M: repereDe([0, 0, 0], v, q.M[1]) }; };
export const tomber = (S, sous, o, corps) => { for (const q of sous) S({ ...q, R: q.R + 0.02, d(p) { const w = sub(p, o.c); return Math.max(q.d(p) - 0.01, -dot(w, o.M[2]), dot(w, o.M[2]) - 0.3) * 0.9; } }, corps, 'chandail', 0.07); };

/*
 * LA CARRURE (JP, 25 déc. 2026 : *Joueurs moins sur le long*, « 2 : plus trapu », puis *selon l'angle, sont pas le même trapu*) : ce que chaque
 * pièce prend d'épaisseur, en m, tout autour d'elle. Dans le corps et non dans l'image : pareille sous tous les angles, penché ou couché.
 */
const CARRURE = [[/^chandail/, 0.032], [/^bras/, 0.017], [/^pantalon/, 0.021], [/^bas/, 0.015], [/^(gant|main)/, 0.008], [/^botte/, 0.006]], epais = fam => CARRURE.find(([re]) => re.test(fam))?.[1] || 0;
const engraisser = (v, e) => (e ? { ...v, R: v.R + e, d: p => v.d(p) - e } : v);

/* Une pose (gestes.mjs, officiels.mjs) en volumes. `loin` : la jambe du fond (0 gauche, 1 droite), un ton plus sombre. `P.arbitre` : le pantalon noir, les rayures, les mains nues, pas de bâton. */
export function humain(P, nom = '', loin = -1) {
  const V = [], VB = [], S0 = l => (v, mat, fam, k = 0) => l.push({ ...engraisser(v, epais(fam)), mat, fam, k, gr: fam }), S = S0(V), SB = S0(VB), A = !!P.arbitre;
  const b = [P.bassin[0], P.bassin[1], P.bassin[2] * HAUT + 0.06 * lisse(0.74, 0.84, P.bassin[2])], b0 = [P.bassin[0], P.bassin[1], P.bassin[2] * 1.13], dos = colonne(P, b), Rb = dos(0).M, E = dos(L.dos), Rt = E.M;
  const culottes = [], h = v => add(E.c, app(Rt, [v[0], v[1], v[2] - 0.385]));   // le repère du torse des poses : les épaules à 0,385
  const terre = lisse(1.05, 1.4, P.penche), chute = Math.sin(clamp(P.penche, 0, 1.5)) * (1 - terre);   // couché, le tissu suit le corps
  const fesses = ell(add(b, app(Rb, [0, -0.012, 0.0])), Rb, A ? [0.165, 0.125, 0.13] : [0.172, 0.14, 0.14]);
  S(fesses, 'pantalon', 'pantalon', 0.05);
  P.pieds.forEach((f, i) => {
    const c = i ? 1 : -1, Rp = comp(rotZ(-c * f.ext), comp(rotY(c * (f.carre || 0)), rotX(f.pique || 0))), ou = add([P.bassin[0] + (f.p[0] - P.bassin[0]) * 1.06, P.bassin[1] + (f.p[1] - P.bassin[1]) * 1.12, f.p[2]], [0, -0.16 * terre * lisse(0.6, 1.2, f.pique || 0), 0]), q = v => add(ou, app(Rp, v)), han = add(b, app(Rb, [c * L.hanche, 0, -0.03])), l = i === loin ? ':loin' : '';
    for (let n = 0; n < 20 && len(sub(q([0, -0.05, 0.165]), han)) > (L.cuisse + L.tibia) * 0.985; n++) for (const a of [0, 1]) ou[a] += (han[a] - ou[a]) * 0.02;   // la jambe tendue ne s'étire pas : le patin revient
    const chev = q([0, -0.05, 0.165]), av = app(rotZ(-c * f.ext * 0.85), [0, 1, 0]);
    const [gen, ext] = ik(han, chev, L.cuisse, L.tibia, add(av, [c * (P.ouvre ?? 0.2) * 0.4, 0, 0.1]));   // le genou va au-dessus du patin
    if (ext > 1.02) alertes.push(`${nom} jambe ${i ? 'D' : 'G'} trop loin ${ext.toFixed(2)}`);
    const Mc = repereDe(han, gen, av), Mj = repereDe(gen, chev, av), jeu = add(han, app(Rb, [c * 0.02, 0, 0.0]));
    if (A) {   // le pantalon noir, droit, coupé net sur la bottine
      S(fuseau(lelong(jeu, gen, Mc, [[0, 0.098, 0.1], [0.4, 0.09, 0.098, 0.092], [0.8, 0.076, 0.08], [1.05, 0.072, 0.078, 0.07]]), { plis: l => 0.005 * pli(l.z * 13 + i, l.y * 14) }), 'pantalon' + l, 'pantalon' + i, 0.04);
      S(fuseau(lelong(gen, chev, Mj, [[-0.04, 0.07, 0.076, 0.07], [0.3, 0.07, 0.062, 0.078], [0.7, 0.064, 0.06, 0.066], [0.98, 0.066, 0.07, 0.07]]), { fin: 0.008, plis: l => 0.006 * pli(l.z * 15 + i, l.x * 16) }), 'pantalon' + l, 'pantalon' + i, 0.05);
      return patin(S, q, Rp, i, l, norm(sub(gen, chev)));
    }
    /* la culotte : la cuisse et ses protecteurs, la jambe droite qui s'arrête au-dessus du genou, son filet du côté */
    const cul = fuseau(lelong(jeu, gen, Mc, [[-0.08, 0.1, 0.11], [0.2, 0.108, 0.117, 0.118], [0.5, 0.104, 0.111, 0.109], [0.84, 0.095, 0.1, 0.093]]), { fin: 0.012, plis: q => 0.007 * pli(q.z * 13 + 1.5 * i, q.y * 12 + q.x * 5) * (1 - 0.6 * lisse(0.4, 0.8, q.z)) });
    S(cul, p => { const q = cul.L(p); return (q[0] * c > 0 && Math.abs(q[1]) < 0.019 ? 'filetC' : 'pantalon') + l; }, 'pantalon' + (l ? 'L' : ''), 0.035);
    culottes.push({ ...cul, d: p => Math.max(cul.d(p), (cul.L(p)[2] - 0.5) * L.cuisse) });
    /* le bas sur la jambière : le genou, le tibia plat devant, le mollet haut derrière, la cheville mince */
    const jam = fuseau(lelong(gen, chev, Mj, [[-0.17, 0.056, 0.05], [-0.04, 0.064, 0.069, 0.058], [0.1, 0.065, 0.067, 0.066], [0.3, 0.066, 0.062, 0.08], [0.5, 0.059, 0.057, 0.068], [0.75, 0.048, 0.05, 0.049], [0.9, 0.041, 0.04, 0.042]]), { plis: q => 0.003 * pli(q.z * 32, q.x * 30) * (lisse(0.7, 0.95, q.z) + 0.5 * lisse(0.25, 0.05, q.z)) });
    S(jam, p => { const t = jam.L(p)[2]; return (t < 0.34 || t > 0.72 ? 'bas' : t < 0.39 || t > 0.67 ? 'lisere' : 'blanc') + l; }, 'bas' + i, 0.02);
    patin(S, q, Rp, i, l, norm(sub(gen, chev)));
  });
  /* LE TRONC sous le tissu : le bassin, la taille plus mince, la cage, puis les trapèzes qui montent au cou ; en bas, la gravité tire le tissu vers la glace. */
  const g = A ? 0.93 : 1, F = 'chandail', bas = pendant(dos, 0.55 * chute * (A ? 0 : 1));
  const T = fuseau([
    ...(A ? [[-0.06, 0.165, 0.128, 0.13], [0.06, 0.165, 0.128, 0.125]] : [[-0.125, 0.212, 0.158 + 0.035 * chute, 0.146], [-0.04, 0.209, 0.148 + 0.035 * chute, 0.146]]),
    [0.1, 0.204 * g, 0.141 + 0.02 * chute, 0.137], [0.24, 0.206 * g, 0.138, 0.136], [0.36, 0.21 * g, 0.142 * g, 0.138], [0.45, 0.2 * g, 0.128 * g, 0.136 * g], [0.52, 0.155 * g, 0.1 * g, 0.115 * g], [0.575, 0.096, 0.076, 0.088], [0.61, 0.07, 0.066, 0.07],
  ].map(([z, rx, rf, rb]) => ({ ...(z < 0 ? bas(z) : dos(z)), rx, rf, rb, z })), { fin: 0.015, plis: plisDuTronc });
  const raies = p => { const x = Math.abs(T.L(p)[0]); return x < 0.022 || Math.abs((x - 0.022) % 0.076 - 0.054) < 0.022 ? 'blanc' : 'chandail'; }, corps = A ? raies : p => dessin(T.L(p));
  S(T, corps, F, 0.05);
  if (!A) tomber(S, [...culottes, fesses], bas(-0.125), corps);
  /* L'ÉPAULE : l'omoplate suit la main, la clavicule descend du cou ; l'épaulière ajoute deux centimètres. */
  const epaule = (c, main) => { const o = h([c * L.epaule * (A ? 0.97 : 1), -0.005, 0.385]), v = norm(sub(main, o)), up = Math.max(0, dot(v, Rt[2])); return add(o, add(mul(v, 0.03), mul(Rt[2], 0.045 * up))); };
  const poser = (c, e) => {
    const r = A ? 0.064 : 0.076, C = h([0, -0.004, 0.385]);
    S(cone(h([c * 0.05, -0.012, 0.428]), lerp(C, add(e, mul(Rt[2], -0.008)), 0.96), 0.052, r), corps, F, 0.07);
  };
  /* le col : un anneau autour du cou */
  const col = h([0, 0.006, 0.458]), Mc = comp(Rt, rotX(0.25)), Lc = ell(col, Mc, [0.1, 0.1, 0.1]).L;
  S({ c: col, R: 0.12, d(p) { const l = Lc(p); return Math.hypot(Math.hypot(l[0], l[1]) - 0.072, l[2]) - 0.011; } }, 'colC', F, 0.02);
  const [hl, ht] = P.tete || [0, 0], tet = teteHumaine(S, h, [hl + 0.35 * Math.atan2(Rt[0][1], Rt[0][0]), ht - 0.24], { nu: P.nu, roule: 0.4 * (P.roulis || 0) }), no = placeDuNo(T);
  const bras = (e, m, c, i, o) => { const [ax, ext] = manche(S, e, m, P.coudes?.[i] ? app(Rt, P.coudes[i]) : add(app(Rt, [c * 0.8, -0.5, -0.3]), [0, 0, -0.45]), 1, i, o); if (ext > 1.03) alertes.push(`${nom} bras ${i ? 'D' : 'G'} trop court ${ext.toFixed(2)}`); return ax; };
  if (A) {   // le brassard orange, les poignets nus, les poings
    P.mains.forEach((v, i) => {
      const m = h(v), c = i ? 1 : -1, e = epaule(c, m); poser(c, e);
      poing(S, m, bras(e, m, c, i, { r: 0.88, bout: 0.86, mat: (t, bas) => (bas ? ((t > 0.22 && t < 0.46) || t > 0.8 ? 'blanc' : 'chandail') : t > 0.46 && t < 0.82 ? 'lisere' : t < 0.24 || t > 0.9 ? 'blanc' : 'chandail') }), i);
    });
    return { V, VB, dos: no, vitre: tet.vitre };
  }
  /* LE BÂTON */
  const B0 = P.baton, ciel = B0.pom && !B0.seule && B0.pom[1] < 0.2 && B0.pom[1] > 0 ? 0.2 * lisse(1.35, 1.5, B0.pom[2]) : 0, haut = v => (P.libre ? v : add([v[0], v[1], v[2] + ciel], mul(sub(E.c, add(b0, app(comp(rotZ(P.lacet || 0), rotX(P.penche)), [0, 0, 0.385]))), lisse(0.95, 1.35, v[2])))), B = { ...B0, talon: haut(B0.talon), pom: B0.pom && haut(B0.pom) };   // les mains levées montent avec les épaules
  const LB = B.pom ? len(sub(B.pom, B.talon)) : OS.baton, vers = norm(B.pom ? sub(B.pom, B.talon) : B.vers), pom = add(B.talon, mul(vers, LB)), d = mul(vers, -1);
  const mur = B.lame ? norm(sub(B.lame, mul(d, dot(B.lame, d)))) : null, sol = norm([d[0], d[1], 0]), fi = B.ferme || 0;
  const bout = B.lame ? norm(add(mul(d, 0.68), mul(mur, 0.73))) : [sol[0] * Math.cos(fi) - sol[1] * Math.sin(fi), sol[0] * Math.sin(fi) + sol[1] * Math.cos(fi), 0];
  if (B.lame) { const z = (0.02 - B.talon[2]) / 0.27; if (bout[2] < z) { const k = Math.sqrt((1 - z * z) / (1 - bout[2] ** 2)); bout[0] *= k; bout[1] *= k; bout[2] = z; } }
  const bois = p => (len(sub(p, pom)) < 0.13 ? 'ruban' : 'manche');
  SB(cone(pom, B.talon, 0.0155, 0.0155), bois, 'baton');
  const fin = add(B.talon, mul(bout, 0.28)), nn = norm(cross(d, bout)), up = norm(cross(nn, bout));
  SB(boite(lerp(B.talon, fin, 0.5), [bout, nn, up], [0.136, 0.003, 0.03], 0.007), 'ruban', 'baton', 0.01);
  /* LES BRAS : la manche ample qui plisse au coude, la bande, le poignet ; le gant */
  const g0 = add(pom, mul(d, 0.06)); let prise = B.bas; const loinDe = () => len(sub(lerp(pom, B.talon, prise), epaule(1, lerp(pom, B.talon, prise))));
  if (!B.seule && !P.libre) while (prise > 0.2 && loinDe() > (L.bras + L.avant) * 0.99) prise -= 0.01;   // trop loin, la main du bas remonte le manche
  const g1 = B.seule ? h(B.seule) : lerp(pom, B.talon, prise);
  [[g0, -1], [g1, 1]].forEach(([m, c], i) => {
    const e = epaule(c, m); poser(c, e);
    const ax = bras(e, m, c, i, { r: 1, mat: (t, bas) => (bas ? (t < 0.2 || t > 0.72 ? 'chandail' : t < 0.28 || t > 0.64 ? 'lisere' : 'blanc') : t > 0.62 && t < 0.86 ? 'blanc' : t < 0.26 ? 'epaule' : 'chandail') });
    if (B.absent) poing(S, m, ax, i); else gant(S, m, ax, d, i);   // la bagarre : les gants sont par terre
  });
  return { V, VB: B.absent ? [] : VB, dos: no, vitre: tet.vitre, pom, fin, talon: B.talon, g0, g1 };
}
/* La main nue : le poignet, le poing. */
function poing(S, m, ax, i) {
  S(cone(add(m, mul(ax, -0.08)), m, 0.03, 0.034), 'peau', 'main' + i, 0.015); S(ell(add(m, mul(ax, 0.025)), [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [0.045, 0.045, 0.043]), 'peau', 'main' + i, 0.02);
}
/* LE GANT : la manchette évasée, le dos de la main en rouleaux, les quatre doigts refermés sur le manche, le pouce le long. */
function gant(S, m, ax, d, i) {
  const lat = norm(cross(d, ax)), a2 = norm(cross(lat, d)), g = 'gant' + i, man = cone(add(m, mul(ax, -0.15)), add(m, mul(ax, -0.045)), 0.076, 0.052);
  S(man, p => { const t = man.t(p); return t < 0.16 ? 'lisere' : 'gant'; }, g, 0.015);
  const dosM = boite(add(m, mul(a2, -0.03)), [lat, d, a2], [0.028, 0.032, 0.018], 0.028);
  S(dosM, p => (Math.abs(((dosM.L(p)[1] / 0.024) % 1 + 1) % 1 - 0.5) < 0.12 ? 'couture' : 'gant'), g, 0.02);
  for (let k = 0; k < 4; k++) { const o = mul(d, (k - 1.5) * 0.024); S(cone(add(add(m, o), add(mul(a2, 0.012), mul(lat, -0.03))), add(add(m, o), add(mul(a2, 0.016), mul(lat, 0.03))), 0.0145, 0.0145), 'gant', g, 0.006); }
  S(cone(add(m, add(mul(lat, 0.035), mul(a2, -0.02))), add(add(m, mul(lat, 0.026)), mul(d, 0.075)), 0.02, 0.0165), 'gant', g, 0.012);
}
