/*
 * LE GARDIEN ET L'ARBITRE EN VOLUMES (JP, 23 déc. 2026 : « Lisse d'office, tout au complet »), dans le même repère et avec les
 * mêmes outils que le patineur (modele.mjs). Aucune matière de plus : js/glace-lisse.js les teint avec leur palette à eux.
 *   le gardien : `bas` les jambières, `casque` le masque, `visiere` sa grille, `event` ses filets, `gant` la mitaine et le bouclier ;
 *   l'arbitre  : `chandail` le blanc, `blanc` les rayures, `lisere` le brassard orange, `gant` ses mains.
 */
import { add, sub, mul, dot, len, norm, lerp, cross, rotX, rotY, rotZ, app, comp, ik, cone, ell, boite, tronc, alertes, OS } from './modele.mjs';

const range = (V, S0 = {}) => (v, mat, gr, k = 0, fam = gr) => V.push({ ...v, mat, gr, k, fam, ...S0 });
/* Un repère : `n` devant, `al` le long ; la largeur en travers. */
const repere = (n, al) => { const a = norm(al), l = norm(cross(a, n)), m = norm(cross(l, a)); return [mul(l, -1), m, a]; };

/*
 * Une pose du gardien : bassin, penche, lacet, roulis, tete ; jambes [gauche, droite] : { g: le genou, c: la cheville, n: où regarde
 * la jambière, ext: la pointe du patin } ; mitaine, bouclier : les mains, dans le monde ; talon, lame : le bâton, où pointe sa lame.
 */
export function gardien(P, nom = '', loin = -1) {
  const corpsV = [], VB = [], S = range(corpsV), B = range(VB), b = P.bassin;
  const Rb = comp(rotZ((P.lacet || 0) * 0.4), rotY((P.roulis || 0) * 0.5)), Rt = comp(rotZ(P.lacet || 0), comp(rotY(P.roulis || 0), rotX(P.penche))), h = v => add(b, app(Rt, v));
  S(ell(add(b, [0, 0, -0.02]), Rb, [0.26, 0.21, 0.19]), 'pantalon', 'bassin', 0.05, 'pantalon');
  P.jambes.forEach((j, i) => {
    const c = i ? 1 : -1, han = add(b, app(Rb, [c * 0.13, 0, -0.05])), f0 = x => (i === loin ? x + ':loin' : x), al = norm(sub(j.g, j.c)), M = repere(j.n, al), g = 'jambe' + i;
    S(cone(han, lerp(han, j.g, 0.9), 0.165, 0.13), f0('pantalon'), g + 'h', 0.05, i === loin ? 'pantalonL' : 'pantalon');
    S(cone(j.g, j.c, 0.1, 0.07), f0('botte'), g + 'm', 0.02, 'mollet' + i);
    // la jambière : du dessus du patin à la cuisse, un rouleau au genou, deux bandes du club
    const long = len(sub(j.g, j.c)) + 0.24, mil = add(lerp(j.c, j.g, 0.5), add(mul(al, 0.07), mul(M[1], 0.085)));
    const jamb = boite(mil, M, [0.115, 0.03, long / 2 - 0.05], 0.05);
    S(jamb, p => { const l = jamb.L(p), t = l[2] / (long / 2); return f0(Math.abs(l[0]) > 0.13 ? 'blanc' : (t > 0.72 && t < 0.86) || (t < -0.52 && t > -0.68) ? 'blanc' : Math.abs(t - 0.42) < 0.03 || Math.abs(t - 0.26) < 0.03 ? 'pli' : 'bas'); }, g, 0.02, 'jambiere' + i);
    // le patin, au bas de la jambière
    const Rp = comp(rotZ(-c * j.ext), rotX(j.pique || 0)), q = v => add(j.c, app(Rp, v));
    S(cone(q([0, -0.07, -0.03]), q([0, 0.1, -0.05]), 0.062, 0.054), f0('botte'), 'pied' + i, 0.03, 'botte' + i);
    S(boite(q([0, 0.01, -0.108]), Rp, [0.006, 0.15, 0.012], 0.008), 'acier', 'lame' + i);
  });
  const T = tronc(b, Rt, -0.08, 0.42, 0.29, 0.28, 0.82, 0.08);
  const corps = p => {
    const l = T.L(p); if (l[2] < 0.05) return l[2] > -0.04 ? 'blanc' : 'chandail'; if (l[2] < 0.08) return 'lisere';
    const r = Math.hypot(l[0], l[2] - 0.235); if (l[1] > 0 && r < 0.11) return r < 0.083 ? 'ecusson' : 'lisere';
    return l[2] > 0.39 ? 'epaule' : 'chandail';
  };
  S(T, corps, 'torse', 0.06, 'chandail'); S(ell(h([0, 0.02, 0.35]), Rt, [0.31, 0.22, 0.17]), corps, 'torse', 0.06, 'chandail');
  const eps = [-1, 1].map(c => h([c * 0.27, 0.01, 0.4])); eps.forEach(e => S(ell(e, Rt, [0.135, 0.14, 0.12]), 'epaule', 'torse', 0.06, 'chandail'));
  // le masque : une coque pleine jusqu'au menton, la grille devant les yeux
  const [tl, tt] = P.tete || [0, 0], Rh = comp(rotZ(tl), rotX(tt)), th = add(h([0, 0.06, 0.52]), app(Rh, [0, 0.05, 0.12])), H = v => add(th, app(Rh, v));
  S(cone(h([0, 0.02, 0.44]), H([0, -0.02, -0.05]), 0.1, 0.09), 'event', 'cou', 0.02, 'cou');
  const cal = ell(H([0, 0, 0.01]), Rh, [0.152, 0.182, 0.178]);
  S(cal, p => { const l = cal.L(p); if (l[1] > 0.06 && Math.abs(l[0]) < 0.1 && l[2] < 0.05 && l[2] > -0.1) return Math.abs(Math.abs(l[0]) - 0.035) < 0.011 || Math.abs(l[2] + 0.03) < 0.011 ? 'acier' : 'visiere'; return l[2] > 0.06 && Math.abs(Math.abs(l[0]) - 0.07) < 0.022 ? 'event' : 'casque'; }, 'casque');
  // les bras : la mitaine à gauche, le bouclier et le bâton à droite
  const bras = (e, m, c, i) => {
    const [co, ext] = ik(e, m, 0.33, 0.33, add(app(Rt, [c, -0.4, -0.3]), [0, 0, -0.3])); if (ext > 1.03) alertes.push(`${nom} bras ${i ? 'D' : 'G'} trop court ${ext.toFixed(2)}`);
    const haut = cone(e, co, 0.118, 0.105), av = cone(co, lerp(co, m, 0.75), 0.105, 0.085);
    S(haut, p => { const t = haut.t(p); return t < 0.3 ? 'epaule' : t > 0.55 ? 'blanc' : t > 0.48 ? 'lisere' : 'chandail'; }, 'bras' + i, 0.05, 'chandail');
    S(av, p => { const t = av.t(p); return t < 0.25 ? 'chandail' : t < 0.7 ? 'blanc' : 'lisere'; }, 'bras' + i, 0.05, 'chandail');
    return norm(sub(m, co));
  };
  const m = P.mitaine, am = bras(eps[0], m, -1, 0), Mm = repere(P.paume || [0, 1, 0.15], add(am, [0, 0, 0.5]));
  S(cone(add(m, mul(am, -0.13)), add(m, mul(am, -0.02)), 0.105, 0.09), 'blanc', 'mit', 0.02, 'mit');
  const poche = ell(add(m, mul(am, 0.06)), Mm, [0.165, 0.085, 0.175]); S(poche, p => { const l = poche.L(p), r = Math.hypot(l[0], l[2]); return l[1] > 0.02 && r < 0.085 ? 'pli' : r > 0.13 ? 'blanc' : 'gant'; }, 'mit', 0.03, 'mit');
  const g = P.bouclier, ab = bras(eps[1], g, 1, 1), Mg = repere(P.plaque || [0.15, 1, 0.1], [0, 0.25, 1]);
  S(boite(g, Mg, [0.05, 0.05, 0.05], 0.03), 'gant', 'poing', 0.02, 'poing');
  const pl = boite(add(g, add(mul(Mg[1], 0.075), mul(Mg[2], 0.05))), Mg, [0.105, 0.018, 0.165], 0.03); S(pl, p => { const l = pl.L(p); return Math.abs(l[2] - 0.02) < 0.035 ? 'blanc' : Math.abs(l[0]) > 0.115 ? 'blanc' : 'gant'; }, 'plaque');
  // le bâton : le manche court au-dessus de la main, la palette large en dessous, la lame
  const d = norm(sub(P.talon, g)), pom = add(g, mul(d, -0.42)), haut = add(g, mul(d, 0.09)), lat = P.lame || [-1, 0.25, 0], bout = norm(sub(lat, mul(d, dot(lat, d) * 0.6))), Mb = [norm(cross(d, norm(cross(lat, d)))), norm(cross(lat, d)), d];
  B(cone(pom, haut, 0.02, 0.02), 'bas', 'baton'); B(cone(pom, add(pom, mul(d, 0.06)), 0.028, 0.028), 'ruban', 'baton');
  const L = len(sub(P.talon, haut)); B(boite(lerp(haut, P.talon, 0.5), Mb, [0.035, 0.005, L / 2 - 0.02], 0.012), 'bas', 'baton');
  const fin = add(P.talon, mul(bout, 0.34)); B(boite(lerp(P.talon, fin, 0.5), repere(cross(bout, [0, 0, 1]), bout), [0.035, 0.006, 0.16], 0.012), 'ruban', 'lameB');
  return { V: corpsV, VB, pom, talon: P.talon, fin, plie: null };
}

/* L'arbitre : le corps du patineur sans son bâton ; `mains` : où vont ses poings, dans le repère du tronc. */
export function arbitre(P, nom = '', loin = -1) {
  const V = [], S = range(V), b = P.bassin, Rb = comp(rotZ(P.lacetBassin ?? (P.lacet || 0) * 0.4), rotY((P.roulis || 0) * 0.5)), Rt = comp(rotZ(P.lacet || 0), comp(rotY(P.roulis || 0), rotX(P.penche))), h = v => add(b, app(Rt, v));
  S(ell(add(b, [0, 0, -0.02]), Rb, [0.19, 0.16, 0.16]), 'pantalon', 'bassin', 0.05, 'pantalon');
  P.pieds.forEach((f, i) => {
    const c = i ? 1 : -1, Rp = comp(rotZ(-c * f.ext), comp(rotY(c * (f.carre || 0)), rotX(f.pique || 0))), q = v => add(f.p, app(Rp, v)), chev = q([0, -0.05, 0.19]), han = add(b, app(Rb, [c * 0.1, 0, -0.05]));
    const [gen, ext] = ik(han, chev, OS.cuisse, OS.tibia, add(app(rotZ(-c * f.ext * 0.8), [0, 1, 0]), [c * 0.15, 0, 0.15])), f0 = x => (i === loin ? x + ':loin' : x), g = 'jambe' + i;
    if (ext > 1.02) alertes.push(`${nom} jambe ${i ? 'D' : 'G'} trop loin ${ext.toFixed(2)}`);
    S(cone(han, gen, 0.118, 0.09), f0('pantalon'), g, 0.04, 'pantalon' + i); S(cone(gen, q([0, -0.055, 0.13]), 0.09, 0.078), f0('pantalon'), g, 0.04, 'pantalon' + i);
    S(cone(q([0, -0.07, 0.115]), q([0, 0.105, 0.1]), 0.06, 0.052), f0('botte'), 'pied' + i, 0.03, 'botte' + i);
    S(boite(q([0, 0, 0.05]), Rp, [0.012, 0.125, 0.016], 0.012), 'porte', 'lame' + i); S(boite(q([0, 0.005, 0.018]), Rp, [0.004, 0.15, 0.012], 0.007), 'acier', 'lame' + i);
  });
  const T = tronc(b, Rt, -0.06, 0.42, 0.205, 0.215, 0.8, 0.07), raies = l => (Math.abs(((l[0] / 0.078) % 1 + 1.25) % 1 - 0.5) < 0.24 ? 'blanc' : 'chandail');
  const corps = p => { const l = T.L(p); return raies(l); };
  S(T, corps, 'torse', 0.05, 'chandail'); S(ell(h([0, 0.01, 0.36]), Rt, [0.235, 0.17, 0.14]), corps, 'torse', 0.05, 'chandail');
  const eps = [-1, 1].map(c => h([c * 0.21, 0.01, 0.41])); eps.forEach(e => S(ell(e, Rt, [0.1, 0.105, 0.09]), 'blanc', 'torse', 0.05, 'chandail'));
  const [tl, tt] = P.tete || [0, 0], Rh = comp(rotZ(tl), rotX(tt)), th = add(h([0, 0.05, 0.52]), app(Rh, [0, 0.05, 0.13])), H = v => add(th, app(Rh, v));
  S(cone(h([0, 0.02, 0.46]), H([0, -0.02, -0.06]), 0.075, 0.07), 'peau', 'tete', 0.02, 'peau'); S(ell(H([0, 0.045, -0.045]), Rh, [0.112, 0.118, 0.13]), 'peau', 'tete', 0.02, 'peau');
  const cal = ell(H([0, 0, 0.025]), Rh, [0.142, 0.17, 0.146]); S({ ...cal, d(p) { const l = cal.L(p); return Math.max(cal.d(p), Math.min(l[1] - 0.04, 0.052 - l[2]) * 0.9, -0.1 - l[2]); } }, 'casque', 'casque');
  const vis = ell(H([0, 0.03, -0.01]), Rh, [0.134, 0.155, 0.157]); S({ ...vis, d(p) { const l = vis.L(p); return Math.max(vis.d(p), 0.03 - l[1], l[2] - 0.075, -0.02 - l[2]); } }, 'visiere', 'casque');
  P.mains.forEach((v, i) => {
    const m = h(v), e = eps[i], c = i ? 1 : -1, [co, ext] = ik(e, m, OS.bras, OS.avant, add(app(Rt, [c, -0.6, -0.4]), [0, 0, -0.3])); if (ext > 1.03) alertes.push(`${nom} bras ${i ? 'D' : 'G'} trop court ${ext.toFixed(2)}`);
    const haut = cone(e, co, 0.085, 0.074), av = cone(co, lerp(co, m, 0.86), 0.074, 0.058);
    S(haut, p => { const t = haut.t(p); return t > 0.42 && t < 0.78 ? 'lisere' : t < 0.2 || t > 0.9 ? 'blanc' : 'chandail'; }, 'bras' + i, 0.04, 'chandail');
    S(av, p => { const t = av.t(p); return (t > 0.25 && t < 0.45) || t > 0.75 ? 'blanc' : 'chandail'; }, 'bras' + i, 0.04, 'chandail');
    S(ell(m, comp(rotZ(0), rotX(0)), [0.062, 0.066, 0.066]), 'gant', 'main' + i, 0.02, 'main' + i);
  });
  return { V, VB: [], plie: null };
}

/* ---------- les gestes ---------- */
const entre = (a, b, t) => (typeof a === 'number' ? a + (b - a) * t : Array.isArray(a) ? a.map((x, i) => entre(x, b[i], t)) : typeof a === 'object' && a ? Object.fromEntries(Object.keys(a).map(k => [k, k in b ? entre(a[k], b[k], t) : a[k]])) : a);
const jambe = (g, c, n, ext = 0.4, pique = 0) => ({ g, c, n, ext, pique });
/* La garde : assis sur ses jambes, larges, la lame devant les patins, la mitaine ouverte. */
const GARDE = { gardien: true, bassin: [0, -0.1, 0.64], penche: 0.62, lacet: 0, roulis: 0, tete: [0, -0.1],
  jambes: [jambe([-0.23, 0.16, 0.5], [-0.4, 0.02, 0.13], [-0.1, 1, 0.1]), jambe([0.23, 0.16, 0.5], [0.4, 0.02, 0.13], [0.1, 1, 0.1])],
  mitaine: [-0.52, 0.3, 0.72], bouclier: [0.5, 0.36, 0.66], talon: [0.2, 0.52, 0.04], lame: [-1, 0.1, 0] };
/* Le papillon : les genoux sur la glace, les jambières à plat de chaque côté, le tronc droit. */
const PAPILLON = { ...GARDE, bassin: [0, -0.12, 0.4], penche: 0.4,
  jambes: [jambe([-0.17, 0.12, 0.13], [-0.68, -0.1, 0.13], [0.12, 1, 0.12], 1.5), jambe([0.17, 0.12, 0.13], [0.68, -0.1, 0.13], [-0.12, 1, 0.12], 1.5)],
  mitaine: [-0.52, 0.28, 0.56], bouclier: [0.48, 0.34, 0.52], talon: [0.16, 0.5, 0.04] };
const MITAINE = { ...PAPILLON, bassin: [-0.08, -0.1, 0.44], penche: 0.25, roulis: -0.22, lacet: 0.12, tete: [0.35, 0], mitaine: [-0.72, 0.24, 1.12], bouclier: [0.42, 0.36, 0.56],
  jambes: [jambe([-0.24, 0.14, 0.2], [-0.8, 0.0, 0.13], [0.1, 1, 0.12], 1.5), jambe([0.13, 0.12, 0.13], [0.62, -0.14, 0.13], [-0.12, 1, 0.12], 1.5)] };
const BOUCLIER = { ...PAPILLON, bassin: [0.08, -0.1, 0.44], penche: 0.28, roulis: 0.22, lacet: -0.12, tete: [-0.35, 0], mitaine: [-0.46, 0.3, 0.58], bouclier: [0.74, 0.3, 0.84], talon: [0.86, 0.5, 0.16], lame: [1, 0.2, 0],
  jambes: [jambe([-0.13, 0.12, 0.13], [-0.62, -0.14, 0.13], [0.12, 1, 0.12], 1.5), jambe([0.24, 0.14, 0.2], [0.8, 0.0, 0.13], [-0.1, 1, 0.12], 1.5)] };
const respire = (P, k) => { const d = [0, 0.5, 1, 0.5][k], c = [0, 1, 0, -1][k]; return { ...P, bassin: add(P.bassin, [0.02 * c, 0, -0.025 * d]), penche: P.penche + 0.04 * d, mitaine: add(P.mitaine, [0, 0, -0.02 * d]), bouclier: add(P.bouclier, [0, 0, -0.018 * d]) }; };
/* Le petit pas de côté, vers sa droite (`s` 1) ou sa gauche : une jambière ouvre, l'autre la rejoint. */
const pas = (k, s) => { const o = [0, 0.14, 0.05, -0.12][k], P = entre(GARDE, GARDE, 0), av = s > 0 ? 1 : 0, dec = (j, x, z) => ({ ...j, c: add(j.c, [x, 0, z]), g: add(j.g, [x * 0.6, 0, z]) });
  P.gardien = true; P.jambes = P.jambes.map((j, i) => (i === av ? dec(j, s * Math.max(0, o), o > 0.1 ? 0.03 : 0) : dec(j, s * -Math.min(0, o), o < 0 ? 0.02 : 0))); P.bassin = add(P.bassin, [s * 0.04, 0, -0.02]); P.roulis = s * 0.08; return P; };
const pied = (x, y, z = 0, ext = 0.15, pique = 0, carre = 0) => ({ p: [x, y, z], ext, pique, carre });
const DEBOUT = { arbitre: true, bassin: [0, -0.02, 0.8], penche: 0.42, lacet: 0, roulis: 0, tete: [0, -0.05], pieds: [pied(-0.2, 0.06), pied(0.2, -0.04)], mains: [[-0.24, 0.3, 0.02], [0.24, 0.3, 0.02]] };
/* Il patine : la même poussée qu'un joueur, plus droite, les bras qui balancent. */
const file = u => {
  const j = (q, s) => { const t = ((q % 1) + 1) % 1, p = t < 0.4 ? 0 : t < 0.62 ? (t - 0.4) / 0.22 : t < 0.72 ? 1 : 1 - (t - 0.72) / 0.28, r = t >= 0.72 ? Math.sin((t - 0.72) / 0.28 * Math.PI) : 0;
    return pied(s * (0.07 + 0.26 * p), 0.2 - 0.32 * Math.min(1, t / 0.4) * (t < 0.72 ? 1 : 1 - (t - 0.72) / 0.28) - 0.42 * p, 0.1 * r + 0.02 * p, 0.1 + 0.6 * p, 0.35 * r + 0.2 * p, -0.25 * p); };
  const c = Math.cos(2 * Math.PI * (u - 0.66));
  return { ...DEBOUT, bassin: [-0.05 * c, 0, 0.79], penche: 0.55, lacet: 0.18 * c, roulis: -0.05 * c, pieds: [j(u + 0.5, -1), j(u, 1)], mains: [[-0.28, 0.12 - 0.26 * c, 0.1], [0.28, 0.12 + 0.26 * c, 0.1]] };
};
const LEVE = { ...DEBOUT, penche: 0.06, bassin: [0, 0, 0.83], tete: [0, 0], pieds: [pied(-0.17, 0.02), pied(0.17, -0.02)], mains: [[-0.27, 0.1, -0.08], [0.24, 0.05, 1.0]] };
const POINTE = { ...LEVE, lacet: -0.15, tete: [-0.5, 0], mains: [[-0.27, 0.1, -0.08], [0.8, 0.12, 0.44]] };
const DROIT = { ...GARDE, bassin: [0, -0.02, 0.8], penche: 0.3,
  jambes: [jambe([-0.17, 0.1, 0.5], [-0.22, 0.02, 0.13], [-0.08, 1, 0.06], 0.25), jambe([0.17, 0.1, 0.5], [0.22, 0.02, 0.13], [0.08, 1, 0.06], 0.25)], mitaine: [-0.44, 0.24, 0.74], bouclier: [0.44, 0.28, 0.72], talon: [0.3, 0.6, 0.04] };
const GENOU = { ...GARDE, bassin: [0, -0.1, 0.52], penche: 0.5, jambes: [PAPILLON.jambes[0], jambe([0.22, 0.24, 0.48], [0.34, 0.06, 0.13], [0.1, 1, 0.1])], mitaine: [-0.52, 0.3, 0.66], bouclier: [0.5, 0.36, 0.66] };
const COUVRE = { ...PAPILLON, bassin: [0, -0.02, 0.32], penche: 1.15, tete: [0, -0.35], mitaine: [-0.12, 0.62, 0.14], paume: [0, 0.2, -1], bouclier: [0.32, 0.56, 0.24], talon: [-0.12, 0.9, 0.04], lame: [-1, 0, 0] };
/* Au papillon, il glisse vers sa droite (`s` 1) ou sa gauche : la jambière d'en avant à plat, l'autre pousse, le genou levé. */
const glissade = (k, s) => { const j = [...PAPILLON.jambes], i = s > 0 ? 0 : 1; j[i] = jambe([-s * 0.22, 0.16, 0.34 - 0.08 * k], [-s * 0.52, -0.12, 0.13], [s * 0.1, 1, 0.12], 0.9); return { ...PAPILLON, jambes: j, bassin: [s * 0.04, -0.1, 0.44 - 0.02 * k], roulis: s * 0.14, tete: [-s * 0.25, 0] }; };
/* LE PLONGEON : la jambière du bon côté lancée de tout son long, le gant de ce côté au-dessus ; couché ; puis il se ramasse. */
const plonge = (k, s) => {
  const t = [0.55, 1, 0.94, 0.5][k], i = s > 0 ? 1 : 0, j = [...PAPILLON.jambes];
  j[i] = jambe([s * (0.17 + 0.24 * t), 0.14, 0.13 + 0.05 * t], [s * (0.68 + 0.24 * t), 0.02, 0.13], [-s * 0.1, 1, 0.12], 1.5);
  j[1 - i] = jambe([-s * 0.1, 0.2, 0.13], [-s * 0.46, -0.24, 0.13], [s * 0.12, 1, 0.12], 1.5);
  const P = { ...PAPILLON, jambes: j, bassin: [s * 0.08 * t, -0.08, 0.4 - 0.12 * t], penche: 0.42, roulis: s * 0.62 * t, tete: [-s * 0.4 * t, 0] };
  return s > 0 ? { ...P, bouclier: [0.74 + 0.1 * t, 0.36, 0.52 - 0.04 * t], talon: [1.1 + 0.1 * t, 0.62, 0.08], lame: [1, 0.2, 0], mitaine: [-0.26, 0.4, 0.74] } : { ...P, mitaine: [-0.76 - 0.12 * t, 0.36, 0.54], bouclier: [0.3, 0.42, 0.66], talon: [0.1, 0.72, 0.04] };
};
/* COLLÉ AU POTEAU : debout de ce côté, l'autre genou au sol, l'épaule fermée contre lui. */
const poteau = (k, s) => { const j = [jambe([-0.2, 0.16, 0.5], [-0.26, 0.02, 0.13], [-0.1, 1, 0.1], 0.3), jambe([0.2, 0.16, 0.5], [0.26, 0.02, 0.13], [0.1, 1, 0.1], 0.3)], i = s > 0 ? 0 : 1; j[i] = PAPILLON.jambes[i];
  return { ...GARDE, jambes: j, bassin: [s * 0.08, -0.08, 0.52 - 0.02 * k], penche: 0.42, roulis: s * 0.16, tete: [-s * 0.45, 0], ...(s > 0 ? { bouclier: [0.42, 0.34, 0.6], talon: [0.3, 0.6, 0.04] } : { mitaine: [-0.44, 0.32, 0.62] }) }; };
/* L'ÉCRAN DEVANT LUI : ramassé, il se penche d'un côté pour voir la rondelle. */
const regarde = (k, s) => ({ ...GARDE, bassin: [s * (0.07 + 0.03 * k), -0.08, 0.58], penche: 0.72, roulis: s * (0.24 + 0.06 * k), tete: [-s * 0.2, -0.2], mitaine: [-0.5 + s * 0.06, 0.34, 0.62], bouclier: [0.5 + s * 0.06, 0.38, 0.58] });
const GESTES_DE = {
  gGarde: [4, k => respire(GARDE, k)], gPasD: [4, k => pas(k, 1)], gPasG: [4, k => pas(k, -1)],
  gPapillon: [6, k => (k < 2 ? entre(GARDE, PAPILLON, [0.4, 0.8][k]) : respire(PAPILLON, k - 2))],
  gMitaine: [4, k => (k < 3 ? entre(k ? PAPILLON : GARDE, MITAINE, [0.35, 0.65, 1][k]) : entre(MITAINE, { ...MITAINE, mitaine: [-0.6, 0.3, 0.92], roulis: -0.12 }, 1))],
  gBouclier: [4, k => (k < 3 ? entre(k ? PAPILLON : GARDE, BOUCLIER, [0.35, 0.65, 1][k]) : entre(BOUCLIER, { ...BOUCLIER, bouclier: [0.6, 0.34, 0.7], talon: [0.6, 0.54, 0.06], roulis: 0.12 }, 1))],
  /*
   * PLUS DE GESTES (JP, 24 déc. 2026 : *un max d'animations pour joueurs et gardiens*). Au sol : la glissade d'un poteau à l'autre, le plongeon
   * jambière tendue, le relevé un genou à la fois, la rondelle couverte.
   */
  gGlisseD: [2, k => glissade(k, 1)], gGlisseG: [2, k => glissade(k, -1)],
  gPlongeD: [4, k => plonge(k, 1)], gPlongeG: [4, k => plonge(k, -1)],
  gReleve: [3, k => [entre(PAPILLON, GENOU, 0.6), GENOU, entre(GENOU, GARDE, 0.6)][k]],
  gCouvre: [4, k => (k < 2 ? entre(PAPILLON, COUVRE, [0.5, 0.9][k]) : { ...COUVRE, penche: COUVRE.penche - 0.05 * (k - 2) })],
  /* Debout : il pousse la rondelle à un des siens, il pique le bâton devant lui, il colle au poteau, il cherche la rondelle par-dessus l'écran. */
  gJoue: [3, k => { const t = [-0.5, 0.5, 1][k]; return { ...GARDE, bassin: [0, -0.04, 0.7], penche: 0.6, lacet: 0.45 * t, tete: [-0.3 * t, 0], mitaine: [0.02 - 0.06 * t, 0.56, 0.86], bouclier: [0.36, 0.44, 0.62], talon: [0.5 - 0.5 * t, 0.86 + 0.14 * t, 0.04 + 0.05 * (t > 0.9)], lame: [-0.3, 1, 0] }; }],
  gHarpon: [3, k => { const t = [0.5, 1, 0.4][k]; return { ...GARDE, bassin: [0.02, -0.1 + 0.16 * t, 0.64 - 0.1 * t], penche: 0.62 + 0.4 * t, lacet: 0.45 * t, tete: [-0.3 * t, -0.3 * t], bouclier: [0.42 - 0.1 * t, 0.36 + 0.36 * t, 0.66 - 0.18 * t], talon: [0.2, 0.52 + 0.78 * t, 0.04], lame: [-0.6, 0.8, 0] }; }],
  gPoteauD: [2, k => poteau(k, 1)], gPoteauG: [2, k => poteau(k, -1)],
  gRegardeD: [2, k => regarde(k, 1)], gRegardeG: [2, k => regarde(k, -1)],
  /* Entre les jeux : il se redresse et souffle, il tape ses jambières ; le but contre, la tête basse ; le but des siens, les bras au ciel. */
  gAttend: [4, k => { const c = [0, 1, 0, -1][k]; return { ...DROIT, bassin: [0.02 * c, -0.02, 0.8], tete: [0.12 * c, 0], mitaine: [-0.44, 0.24, 0.74 + 0.02 * c] }; }],
  gTape: [4, k => { const d = k % 2, g = k < 2; return { ...GARDE, bassin: [0, -0.1, 0.68], tete: [g ? 0.3 : -0.3, 0], mitaine: g && d ? [-0.36, 0.34, 0.5] : GARDE.mitaine, bouclier: !g && d ? [0.42, 0.4, 0.54] : GARDE.bouclier }; }],
  gDecu: [4, k => { const d = [0, 0.5, 1, 0.5][k]; return { ...DROIT, bassin: [0, -0.06, 0.76], penche: 0.5 + 0.05 * d, tete: [0.1 * (d - 0.5), 0.5], mitaine: [-0.34, 0.3, 0.6 - 0.02 * d], bouclier: [0.36, 0.32, 0.58 - 0.02 * d], talon: [0.24, 0.62, 0.04] }; }],
  gFete: [4, k => { const t = k / 3; return { ...DROIT, bassin: [0, 0, 0.8 + 0.03 * t], penche: 0.02, tete: [0, -0.15], mitaine: [-0.5, 0.14, 1.36 + 0.3 * t], bouclier: [0.5, 0.14, 1.36 + 0.3 * t], talon: [0.5, 0.36, 2.1 + 0.2 * t], lame: [-1, 0, 0.2] }; }],
  aFile: [12, k => file(k / 12)],
  aDebout: [4, k => { const d = [0, 0.5, 1, 0.5][k]; return { ...DEBOUT, bassin: [[0, 0.02, 0, -0.02][k], -0.02, 0.8 - 0.015 * d], penche: 0.42 + 0.03 * d }; }],
  aLeve: [3, k => entre(DEBOUT, LEVE, [0.5, 1, 0.96][k])], aPointe: [3, k => entre(DEBOUT, POINTE, [0.5, 1, 0.96][k])],
};
export const OFFICIELS = Object.fromEntries(Object.entries(GESTES_DE).flatMap(([g, [n, f]]) => Array.from({ length: n }, (_, k) => [g + k, () => f(k)])));
