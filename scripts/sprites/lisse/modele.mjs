/* LE PATINEUR EN VOLUMES. Le corps regarde +y, x à sa droite, z en haut ; en mètres. Tout est écrit ici. */
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1)), lerp = (a, b, t) => add(a, mul(sub(b, a), t));
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const rotX = t => [[1, 0, 0], [0, Math.cos(t), -Math.sin(t)], [0, Math.sin(t), Math.cos(t)]];   // + : le haut penche vers l'avant
const rotZ = t => [[Math.cos(t), Math.sin(t), 0], [-Math.sin(t), Math.cos(t), 0], [0, 0, 1]];    // + : tourne vers sa gauche
const rotY = t => [[Math.cos(t), 0, -Math.sin(t)], [0, 1, 0], [Math.sin(t), 0, Math.cos(t)]];    // + : penche vers sa droite
const app = (R, v) => [R[0][0] * v[0] + R[1][0] * v[1] + R[2][0] * v[2], R[0][1] * v[0] + R[1][1] * v[1] + R[2][1] * v[2], R[0][2] * v[0] + R[1][2] * v[1] + R[2][2] * v[2]];
const comp = (A, B) => B.map(c => app(A, c));
export const ECU = { z: 0.235, l: 0.135, h: 0.09 };   // l'écusson sur le torse : sa hauteur, sa demi-largeur, sa demi-hauteur (m)
export const OS = { cuisse: 0.42, tibia: 0.4, bras: 0.31, avant: 0.31, baton: 1.16 };
function ik(a, t, l1, l2, pole) {
  const d = sub(t, a), n0 = len(d), u = mul(d, 1 / n0), n = clamp(n0, Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.999);
  const x = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return [add(add(a, mul(u, x)), mul(norm(sub(pole, mul(u, dot(pole, u)))), h)), n0 / (l1 + l2)];
}
/* ---- volumes : { c, R (sphère englobante), d(p) } ---- */
const cone = (a, b, r1, r2) => {
  const ba = sub(b, a), bb = dot(ba, ba);
  return { c: lerp(a, b, 0.5), R: Math.sqrt(bb) / 2 + Math.max(r1, r2), t: p => clamp(dot(sub(p, a), ba) / bb, 0, 1),
    d(p) { const x = p[0] - a[0], y = p[1] - a[1], z = p[2] - a[2], h = clamp((x * ba[0] + y * ba[1] + z * ba[2]) / bb, 0, 1); return Math.hypot(x - ba[0] * h, y - ba[1] * h, z - ba[2] * h) - r1 - (r2 - r1) * h; } };
};
const local = (c, M) => p => { const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2]; return [x * M[0][0] + y * M[0][1] + z * M[0][2], x * M[1][0] + y * M[1][1] + z * M[1][2], x * M[2][0] + y * M[2][1] + z * M[2][2]]; };
const ell = (c, M, r) => { const L = local(c, M); return { c, R: Math.max(...r), L, d(p) { const l = L(p), k0 = Math.hypot(l[0] / r[0], l[1] / r[1], l[2] / r[2]), k1 = Math.hypot(l[0] / r[0] ** 2, l[1] / r[1] ** 2, l[2] / r[2] ** 2); return k1 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1; } }; };
const boite = (c, M, b, r) => { const L = local(c, M); return { c, R: len(b) + r, L, d(p) { const l = L(p), x = Math.abs(l[0]) - b[0], y = Math.abs(l[1]) - b[1], z = Math.abs(l[2]) - b[2]; return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - r; } }; };
/* le chandail : un tronc de cône ovale, de la taille aux aisselles */
const tronc = (c, M, z0, z1, r0, r1, ap, rond) => { const L = local(c, M); return { c: add(c, mul(M[2], (z0 + z1) / 2)), R: (z1 - z0) / 2 + Math.max(r0, r1), L, d(p) { const l = L(p), h = clamp((l[2] - z0) / (z1 - z0), 0, 1), q = Math.hypot(l[0], l[1] / ap) - (r0 + (r1 - r0) * h) + rond, z = Math.max(z0 + rond - l[2], l[2] - z1 + rond); return (Math.hypot(Math.max(q, 0), Math.max(z, 0)) + Math.min(Math.max(q, z), 0) - rond) * 0.8; } }; };

export const alertes = [];
/*
 * Une pose : bassin [x,y,z], penche (avant), lacet (+ : épaules vers sa gauche), roulis (+ : vers sa droite), tete [lacet, tangage],
 * pieds [gauche, droit] : { p: le milieu de la lame [x,y,z], ext: pointe vers l'extérieur (rad), pique: pointe vers le bas, carre: roulis },
 * baton : { talon, vers (direction du talon vers le pommeau) | haut (le gant du haut), bas (part du manche où tient la main du bas), lame?,
 * seule? : la main du bas lâche le manche ; où elle va, dans le repère du torse }
 */
export function modele(P, nom = '', loin = -1) {   // loin : la jambe du fond (0 gauche, 1 droite), peinte plus foncée
  const corpsV = [], VB = []; let V = corpsV; const S = (v, mat, gr, k = 0, fam = gr) => V.push({ ...v, mat, gr, k, fam });
  const b = P.bassin, Rb = comp(rotZ((P.lacetBassin ?? P.lacet * 0.4)), rotY((P.roulis || 0) * 0.5));
  const Rt = comp(rotZ(P.lacet || 0), comp(rotY(P.roulis || 0), rotX(P.penche)));
  const h = v => add(b, app(Rt, v));
  /* le bassin, les cuisses bouffantes du pantalon */
  S(ell(add(b, [0, 0, -0.02]), Rb, [0.2, 0.17, 0.17]), 'pantalon', 'bassin', 0.05, 'pantalon');
  P.pieds.forEach((f, i) => {
    const c = i ? 1 : -1, Rp = comp(rotZ(-c * f.ext), comp(rotY(c * (f.carre || 0)), rotX(f.pique || 0)));
    const chev = add(f.p, app(Rp, [0, -0.05, 0.19])), han = add(b, app(Rb, [c * 0.105, 0, -0.05]));
    const av = app(rotZ(-c * f.ext * 0.8), [0, 1, 0]);
    const [gen, ext] = ik(han, chev, OS.cuisse, OS.tibia, add(av, [c * (P.ouvre ?? 0.22), 0, 0.15]));
    if (ext > 1.02) alertes.push(`${nom} jambe ${i ? 'D' : 'G'} trop loin ${ext.toFixed(2)}`);
    const g = 'jambe' + i, f0 = x => (i === loin ? x + ':loin' : x);
    S(cone(han, lerp(han, gen, 0.8), 0.132, 0.11), f0('pantalon'), g + 'h', 0.04, i === loin ? 'pantalonL' : 'pantalon');
    const mol = cone(gen, chev, 0.092, 0.064), raye = p => { const t = mol.t(p); return f0(t < 0.2 || t > 0.68 ? 'bas' : t < 0.3 || t > 0.58 ? 'bas1' : 'bas2'); };
    S(cone(gen, lerp(gen, chev, 0.45), 0.096, 0.092), raye, g, 0.03, 'bas' + i);
    S(mol, raye, g, 0.03, 'bas' + i);
    /* le patin : la tige, le pied, la coque, le porte-lame, la lame */
    const q = v => add(f.p, app(Rp, v));
    S(cone(q([0, -0.055, 0.21]), q([0, -0.06, 0.13]), 0.074, 0.07), f0('botte'), 'pied' + i, 0.03, 'botte' + i);
    S(cone(q([0, -0.07, 0.115]), q([0, 0.105, 0.1]), 0.06, 0.052), f0('botte'), 'pied' + i, 0.03, 'botte' + i);
    S(boite(q([0, 0.0, 0.05]), Rp, [0.012, 0.125, 0.016], 0.012), 'porte', 'lame' + i);
    S(boite(q([0, 0.005, 0.018]), Rp, [0.004, 0.15, 0.012], 0.007), 'acier', 'lame' + i);
  });
  /* le chandail : tronc, poitrine, épaules */
  const T = tronc(b, Rt, -0.1, 0.42, 0.235, 0.225, 0.8, 0.07);
  const corps = p => {
    const l = T.L(p);
    if (l[2] < 0.06) return l[2] < -0.055 ? 'ourlet' : l[2] < -0.025 ? 'raie3' : l[2] < 0.03 ? 'raie2' : 'raie1';   // les rayures du bas, de l'ourlet vers la poitrine
    const z = l[2] - ECU.z, diag = l[1] > 0 && Math.abs(z - l[0] * 0.55) < 0.042 && Math.abs(l[0]) < 0.19;
    if (l[1] > 0 && Math.abs(l[0]) < ECU.l && Math.abs(z) < ECU.h) return diag ? 'ecuD' : 'ecu';   // la place de l'écusson : trois de large, deux de haut
    if (diag) return 'diag';
    if (Math.abs(z) < 0.125) return Math.abs(z) < 0.095 ? 'poitrine' : 'poitrineL';
    return l[2] > 0.385 ? 'epaule' : 'chandail';
  };
  const ecu = [[0, 0], [ECU.l, 0], [0, ECU.h]].map(([x, z]) => h([x, 0.185, ECU.z + z]));   // son centre, sa droite, son haut
  S(T, corps, 'torse', 0.06, 'chandail');
  S(ell(h([0, 0.01, 0.36]), Rt, [0.25, 0.18, 0.15]), corps, 'torse', 0.06, 'chandail');
  const eps = [-1, 1].map(c => h([c * 0.225, 0.01, 0.41]));
  eps.forEach(e => S(ell(e, Rt, [0.115, 0.12, 0.1]), p => (Math.abs(T.L(p)[0]) < 0.235 ? 'epaule' : 'bras'), 'torse', 0.06, 'chandail'));   // l'empiècement s'arrête au haut du bras : vu de haut, plus large, il cachait la couleur du chandail
  /* la tête */
  const [tl, tt] = P.tete || [0, 0], Rh = comp(rotZ(tl), rotX(tt)), nq = h([0, 0.05, 0.52]), cou = [nq[0] * (P.calme ?? 1), nq[1], nq[2]], th = add(cou, app(Rh, [0, 0.05, 0.13]));
  const H = v => add(th, app(Rh, v));
  S(cone(h([0, 0.02, 0.46]), H([0, -0.02, -0.06]), 0.085, 0.08), 'peau', 'tete', 0.02, 'peau');
  S(ell(H([0, 0.045, -0.045]), Rh, [0.112, 0.118, 0.13]), 'peau', 'tete', 0.02, 'peau');
  const cal = ell(H([0, 0, 0.025]), Rh, [0.146, 0.174, 0.15]);
  S({ ...cal, d(p) { const l = cal.L(p); return Math.max(cal.d(p), Math.min(l[1] - 0.04, 0.052 - l[2]) * 0.9, -0.125 - l[2]); } }, p => { const l = cal.L(p); return l[2] > 0.03 && Math.abs(Math.abs(l[0]) - 0.05) < 0.013 && ((l[1] > -0.02 && l[1] < 0.09) || (l[1] < -0.06 && l[1] > -0.15)) ? 'event' : 'casque'; }, 'casque');
  const vis = ell(H([0, 0.03, -0.01]), Rh, [0.137, 0.158, 0.16]);
  S({ ...vis, d(p) { const l = vis.L(p); return Math.max(vis.d(p), 0.03 - l[1], l[2] - 0.075, -0.02 - l[2]); } }, 'visiere', 'casque');
  /* le bâton : le talon posé fait foi, le manche garde sa longueur */
  V = VB;
  const B = P.baton, L = B.pom ? len(sub(B.pom, B.talon)) : OS.baton, vers = norm(B.pom ? sub(B.pom, B.talon) : B.vers), pom = add(B.talon, mul(vers, L)), d = mul(vers, -1);
  const mur = B.lame ? norm(sub(B.lame, mul(d, dot(B.lame, d)))) : norm(sub([0, 0, 1], mul(d, d[2])));
  const sol = norm([d[0], d[1], 0]), fi = B.ferme || 0;   // posée : à plat sur la glace, la pointe fermée de `ferme` rad vers sa gauche
  const bout = B.lame ? norm(add(mul(d, 0.68), mul(mur, 0.73))) : [sol[0] * Math.cos(fi) - sol[1] * Math.sin(fi), sol[0] * Math.sin(fi) + sol[1] * Math.cos(fi), 0];
  if (B.lame) { const z = (0.02 - B.talon[2]) / 0.27; if (bout[2] < z) { const k = Math.sqrt((1 - z * z) / (1 - bout[2] ** 2)); bout[0] *= k; bout[1] *= k; bout[2] = z; } }   // la lame ne traverse pas la glace
  const plie = B.plie ? add(lerp(pom, B.talon, 0.62), B.plie) : null;   // le manche qui fléchit au contact
  if (plie) { S(cone(pom, plie, 0.021, 0.021), 'manche', 'baton'); S(cone(plie, B.talon, 0.021, 0.021), 'manche', 'baton'); } else S(cone(pom, B.talon, 0.021, 0.021), 'manche', 'baton');
  S(cone(pom, add(pom, mul(d, 0.07)), 0.027, 0.027), 'ruban', 'baton');
  const fin = add(B.talon, mul(bout, 0.27)), nn = norm(cross(d, bout)), up = norm(cross(nn, bout)), mm = [bout, nn, up];
  S(boite(lerp(B.talon, fin, 0.5), mm, [0.135, 0.004, 0.03], 0.012), 'ruban', 'lameB');
  /* les bras et les gants */
  V = corpsV;
  const g0 = add(pom, mul(d, 0.06)), g1 = B.seule ? add(b, app(Rt, B.seule)) : plie ? lerp(pom, plie, Math.min(1, B.bas / 0.62)) : lerp(pom, B.talon, B.bas);
  [[eps[0], g0, -1], [eps[1], g1, 1]].forEach(([e, m, c], i) => {
    const [co, ext] = ik(e, m, OS.bras, OS.avant, P.coudes?.[i] ? app(Rt, P.coudes[i]) : add(app(Rt, [c * 1, -0.45, -0.3]), [0, 0, -0.35]));
    if (ext > 1.03) alertes.push(`${nom} bras ${i ? 'D' : 'G'} trop court ${ext.toFixed(2)}`);
    const haut = cone(e, co, 0.094, 0.082);
    S(haut, p => { const t = haut.t(p); return t < 0.52 ? 'bras' : t < 0.64 ? 'manche1' : t < 0.94 ? 'manche2' : 'manche3'; }, 'bras' + i, 0.05, 'chandail');
    const av = cone(co, lerp(co, m, 0.62), 0.082, 0.072);
    S(av, p => { const t = av.t(p); return t < 0.2 ? 'manche3' : 'poignet'; }, 'bras' + i, 0.05, 'chandail');
    gant(S, m, norm(sub(m, co)), d, i);
  });
  return { V: corpsV, VB, ecu, pom, fin, talon: B.talon, g0, g1, pieds: P.pieds.map(f => f.p), plie };
}
/* Le gant : la manchette évasée à liséré, le poing carré à boudins refermé sur le manche, le pouce qui descend le long. */
function gant(S, m, ax, d, i) {
  const lat = norm(cross(d, ax)), a2 = norm(cross(lat, d)), g = 'gant' + i;
  const man = cone(add(m, mul(ax, -0.165)), add(m, mul(ax, -0.05)), 0.094, 0.062);
  S(man, p => (man.t(p) < 0.3 ? 'filet' : 'gant'), g, 0.012, g);
  const po = boite(add(m, mul(a2, -0.004)), [lat, d, a2], [0.042, 0.052, 0.044], 0.026);
  S(po, p => { const l = po.L(p); return l[1] > -0.07 && Math.min(Math.abs(l[1] + 0.028), Math.abs(l[1]), Math.abs(l[1] - 0.028)) < 0.0055 && l[2] > -0.045 ? 'pli' : 'gant'; }, g, 0.012, g);
  S(cone(add(m, mul(lat, 0.055)), add(add(m, mul(lat, 0.035)), mul(d, 0.105)), 0.03, 0.026), 'gant', g, 0.01, g);
}
