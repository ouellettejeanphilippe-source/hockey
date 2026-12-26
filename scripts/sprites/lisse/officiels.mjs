/*
 * LE GARDIEN ET L'ARBITRE (JP, 23 déc. 2026 : « Lisse d'office, tout au complet » ; 25 déc. : de vraies personnes), dans le même repère et
 * avec le même corps que le patineur (humain.mjs) : la tête, le cou, les tissus. L'arbitre est `humain` lui-même ; ici, l'équipement du gardien,
 * son masque d'époque et leurs poses. js/glace-lisse.js les teint avec leur palette : `cuir` les jambières, les gants et le masque,
 * `blanc` leurs bordures aux couleurs du club ; l'arbitre : `blanc` les rayures, `lisere` le brassard.
 */
import { add, sub, mul, dot, len, norm, lerp, cross, rotX, rotZ, app, comp, cone, ell, boite, coupe, alertes } from './modele.mjs'; import { teteHumaine, manche, colonne, fuseau, dessin, placeDuNo, plisDuTronc, pendant, tomber } from './humain.mjs';

const range = V => (v, mat, gr, k = 0, fam = gr) => V.push({ ...v, mat, k, fam });
/* Un repère : `n` devant, `al` le long ; la largeur en travers. */
const repere = (n, al) => { const a = norm(al), l = norm(cross(a, n)), m = norm(cross(l, a)); return [mul(l, -1), m, a]; };

/*
 * Une pose du gardien : bassin, penche, lacet, roulis, tete ; jambes [gauche, droite] : { g: le genou, c: la cheville, n: où regarde
 * la jambière, ext: la pointe du patin } ; mitaine, bouclier : les mains, dans le monde ; talon, lame : le bâton, où pointe sa lame.
 */
export function gardien(P, nom = '', loin = -1) {
  const corpsV = [], VB = [], S = range(corpsV), B = range(VB), b = P.bassin;
  const colon = colonne(P, b), Rb = colon(0).M, E = colon(0.536), Rt = E.M, h = v => add(E.c, app(Rt, [v[0], v[1], v[2] - 0.385])), sous = [];   // le même dos que le patineur, les mêmes longueurs
  const fesses = ell(add(b, [0, 0, -0.02]), Rb, [0.23, 0.185, 0.17]); sous.push(fesses);
  S(fesses, 'pantalon', 'bassin', 0.05, 'pantalon');
  P.jambes.forEach((j, i) => {
    const c = i ? 1 : -1, han = add(b, app(Rb, [c * 0.13, 0, -0.05])), f0 = x => (i === loin ? x + ':loin' : x), al = norm(sub(j.g, j.c)), M = repere(j.n, al), g = 'jambe' + i;
    /* la culotte, bouffante et rigide, coupée net au-dessus du genou */
    const cul = coupe(cone(han, lerp(han, j.g, 0.96), 0.142, 0.135), lerp(han, j.g, 0.84), norm(sub(j.g, han))); sous.push(coupe(cul, lerp(han, j.g, 0.45), norm(sub(j.g, han))));
    S(cul, f0('pantalon'), g + 'h', 0.04, i === loin ? 'pantalonL' : 'pantalon');
    S(cone(j.g, j.c, 0.088, 0.066), f0('botte'), g + 'm', 0.02, 'mollet' + i);
    /* la jambière : une planche carrée du dessus du patin à la cuisse, son rouleau du dehors, les plis du genou, un chevron en haut et la botte aux couleurs du club */
    const long = len(sub(j.g, j.c)) + 0.27, mil = add(lerp(j.c, j.g, 0.5), add(mul(al, 0.08), mul(M[1], 0.08)));
    const jamb = boite(mil, M, [0.128, 0.034, long / 2 - 0.034], 0.034), dehors = i ? 1 : -1;
    S(jamb, p => {
      const l = jamb.L(p), t = l[2] / (long / 2), v = t - Math.abs(l[0]) * 1.1;
      if (l[1] < -0.045) return f0('blanc');   // l'envers, les courroies
      if (Math.abs(l[0]) > 0.15) return f0('blanc');   // la tranche
      if (Math.abs(l[0] - dehors * 0.098) < 0.0065 || (Math.abs(t - 0.36) < 0.02 && l[0] * dehors < 0.098) || (Math.abs(t - 0.2) < 0.02 && l[0] * dehors < 0.098)) return f0('pli');
      return f0((v > 0.62 && v < 0.82) || (t < -0.5 && t > -0.74) ? 'blanc' : t < -0.42 && t > -0.5 ? 'lisere' : 'cuir');
    }, g, 0.02, 'jambiere' + i);
    // le patin, au bas de la jambière
    const Rp = comp(rotZ(-c * j.ext), rotX(j.pique || 0)), q = v => add(j.c, app(Rp, v));
    S(cone(q([0, -0.08, -0.03]), q([0, 0.1, -0.045]), 0.054, 0.046), f0('botte'), 'pied' + i, 0.03, 'botte' + i);
    S(boite(q([0, 0.0, -0.085]), Rp, [0.012, 0.13, 0.012], 0.01), 'porte', 'lame' + i); S(boite(q([0, 0.01, -0.112]), Rp, [0.004, 0.155, 0.01], 0.006), 'acier', 'lame' + i);
  });
  /* le chandail, ample sur le plastron : il tombe, il plisse ; les épaules rondes, larges de leur rembourrage */
  const C = 'chandail', chute = Math.sin(Math.max(0, Math.min(1.5, P.penche))), bas = pendant(colon, 0.5 * chute);
  const T = fuseau([[-0.13, 0.25, 0.19 + 0.03 * chute, 0.165], [-0.04, 0.246, 0.185 + 0.03 * chute, 0.165], [0.1, 0.24, 0.18, 0.158], [0.24, 0.243, 0.178, 0.158], [0.36, 0.25, 0.176, 0.16], [0.45, 0.235, 0.155, 0.152], [0.52, 0.18, 0.115, 0.122], [0.575, 0.105, 0.08, 0.09], [0.61, 0.072, 0.066, 0.07]].map(([z, rx, rf, rb]) => ({ ...(z < 0 ? bas(z) : colon(z)), rx, rf, rb, z })), { fin: 0.02, plis: plisDuTronc });
  const corps = p => dessin(T.L(p)), dos = placeDuNo(T), eps = [-1, 1].map(c => h([c * 0.215, 0, 0.385]));
  S(T, corps, C, 0.05); tomber((v, mat, fam, k) => S(v, mat, fam, k, fam), sous, bas(-0.13), corps);
  [-1, 1].forEach((c, i) => S(cone(h([c * 0.055, -0.012, 0.43]), lerp(h([0, 0, 0.385]), eps[i], 0.96), 0.055, 0.098), corps, C, 0.08));
  masque(S, teteHumaine((v, mat, fam, k) => S(v, mat, fam, k, fam), h, P.tete || [0, 0], { gardien: true, roule: 0.6 * (P.roulis || 0) }));
  // les bras : la mitaine à gauche, le bouclier et le bâton à droite
  const bras = (e, m, c, i) => {
    const [ax, ext] = manche((v, mat, fam, k) => S(v, mat, fam, k, fam), e, m, add(app(Rt, [c, -0.4, -0.3]), [0, 0, -0.75]), 1.04, i, { r: 1.24, mat: (t, bas, p) => (bas ? (t < 0.14 || t > 0.66 ? 'chandail' : t < 0.24 || t > 0.56 ? 'lisere' : 'blanc') : t < 0.24 ? 'epaule' : 'chandail') });
    if (ext > 1.03) alertes.push(`${nom} bras ${i ? 'D' : 'G'} trop court ${ext.toFixed(2)}`);
    return ax;
  };
  /* la mitaine : la manchette, la coquille creusée, son panier lacé au fond, la bordure du club */
  const m = P.mitaine, am = bras(eps[0], m, -1, 0), Mm = repere(P.paume || [0, 1, 0.15], add(am, [0, 0, 0.5])), pm = add(m, mul(am, 0.06));
  S(cone(add(m, mul(am, -0.15)), add(m, mul(am, -0.03)), 0.105, 0.088), 'cuir', 'mit', 0.02, 'mit');
  const poche = ell(pm, Mm, [0.158, 0.09, 0.178]), creux = ell(add(pm, add(mul(Mm[1], 0.085), mul(Mm[2], 0.02))), Mm, [0.115, 0.095, 0.13]);
  S({ ...poche, d: p => Math.max(poche.d(p), -creux.d(p)) }, p => { const l = poche.L(p), r = Math.hypot(l[0] / 0.158, l[2] / 0.178); return creux.d(p) < 0.004 ? (l[2] > 0.045 && (Math.abs(((l[0] + 1) / 0.04) % 1 - 0.5) < 0.17 || Math.abs((l[2] / 0.04) % 1 - 0.5) < 0.17) ? 'cuir' : 'pli') : r > 0.86 ? 'blanc' : 'cuir'; }, 'mit', 0.02, 'mit');
  /* le bouclier : une planche droite devant le poing, sa bordure et sa barre */
  const g = P.bouclier, ab = bras(eps[1], g, 1, 1), Mg = repere(P.plaque || [0.15, 1, 0.1], [0, 0.25, 1]);
  S(cone(add(g, mul(ab, -0.14)), add(g, mul(ab, -0.02)), 0.095, 0.07), 'cuir', 'poing', 0.02, 'poing'); S(boite(g, Mg, [0.05, 0.05, 0.05], 0.03), 'cuir', 'poing', 0.02, 'poing');
  const pl = boite(add(g, add(mul(Mg[1], 0.075), mul(Mg[2], 0.05))), Mg, [0.115, 0.016, 0.178], 0.02);
  S(pl, p => { const l = pl.L(p); return Math.abs(l[0]) > 0.112 || Math.abs(l[2]) > 0.175 || Math.abs(l[2] - 0.05 + l[0] * 0.5) < 0.026 ? 'blanc' : 'cuir'; }, 'plaque');
  // le bâton : le manche court au-dessus de la main, la palette large en dessous, la lame
  const d = norm(sub(P.talon, g)), pom = add(g, mul(d, -0.42)), haut = add(g, mul(d, 0.09)), lat = P.lame || [-1, 0.25, 0], bout = norm(sub(lat, mul(d, dot(lat, d) * 0.6))), Mb = [norm(cross(d, norm(cross(lat, d)))), norm(cross(lat, d)), d];
  B(cone(pom, haut, 0.017, 0.017), 'manche', 'baton'); B(cone(pom, add(pom, mul(d, 0.06)), 0.026, 0.026), 'ruban', 'baton');
  const L = len(sub(P.talon, haut)); B(boite(lerp(haut, P.talon, 0.5), Mb, [0.036, 0.005, L / 2 - 0.02], 0.01), 'manche', 'baton');
  const fin = add(P.talon, mul(bout, 0.34)); B(boite(lerp(P.talon, fin, 0.5), repere(cross(bout, [0, 0, 1]), bout), [0.036, 0.006, 0.16], 0.01), 'ruban', 'lameB');
  return { V: corpsV, VB, dos };
}

/* LE MASQUE D'ÉPOQUE : une coque blanche, la grille du front au menton, son visage derrière ; peint aux couleurs du club derrière, sur les joues et au front. */
function masque(S, { H, Rh }) {
  const c = H([0, 0.012, 0.012]), base = ell(c, Rh, [0.104, 0.132, 0.137]), v0 = { ...base, R: 0.15 };
  const coque = p => { const l = base.L(p), q = [l[0] / 0.104, (l[1] + 0.002) / 0.132, (l[2] + 0.004 - (l[1] > 0 ? 0 : 0.01)) / 0.137], k0 = Math.hypot(...q), k1 = Math.hypot(q[0] / 0.104, q[1] / 0.132, q[2] / 0.137); return k1 < 1e-6 ? -0.1 : k0 * (k0 - 1) / k1; };
  S({ ...v0, d(p) { const l = base.L(p), x = Math.abs(l[0]), trou = Math.max(0.03 - l[1], x - 0.066, l[2] - 0.044 + x * 0.3, -0.1 + x * 0.3 - l[2]); return Math.max(coque(p), -trou, Math.abs(coque(p) + 0.004) - 0.006); } }, p => { const l = base.L(p), x = Math.abs(l[0]); return l[1] < -0.075 || (x > 0.07 && l[2] < l[1] * 0.4) || (l[2] > 0.07 && x < 0.022) ? 'blanc' : 'cuir'; }, 'masque');
  S({ ...v0, d(p) { const l = base.L(p), x = Math.abs(l[0]), dans = Math.max(0.03 - l[1], x - 0.07, l[2] - 0.05 + x * 0.3, -0.104 + x * 0.3 - l[2]), barre = Math.min(x, Math.abs(x - 0.04), Math.abs(l[2] - 0.022), Math.abs(l[2] + 0.022), Math.abs(l[2] + 0.062)); return Math.max(dans, Math.hypot(barre, coque(p)) - 0.0036); } }, 'acier', 'grille');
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
  return { ...DEBOUT, bassin: [-0.05 * c, 0, 0.79], penche: 0.55, lacet: 0.18 * c, roulis: -0.05 * c, pieds: [j(u + 0.5, -1), j(u, 1)], mains: [[-0.27, 0.16 - 0.17 * c, 0.04], [0.27, 0.16 + 0.17 * c, 0.04]] };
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
