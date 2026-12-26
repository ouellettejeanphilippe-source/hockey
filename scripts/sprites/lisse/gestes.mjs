/*
 * LES GESTES DU PATINEUR LISSE, un par nom ; chaque geste est une fonction de la vue. Tout est dessiné DROITIER : le gaucher
 * est le miroir de la vue d'en face (js/glace-lisse.js). `libre` : le bâton n'est pas cuit, le jeu le trace du gant à la lame
 * du moteur. Seuls l'élan, le suivi d'un tir, l'épaule, la chute et la fête, où la lame est en l'air, gardent un bâton dessiné.
 */
import { foulee, tir } from './poses.mjs';
import { alertes } from './modele.mjs'; import { humain } from './humain.mjs';
export const CAPS = { E: 0, SE: -0.98, S: -Math.PI / 2, SO: -Math.PI + 0.98, O: -Math.PI, NO: -Math.PI * 5 / 4, N: -Math.PI * 3 / 2, NE: -Math.PI * 7 / 4 };
const HUIT = Object.keys(CAPS), ANGLES = Object.fromEntries(HUIT.map((v, i) => [v, -45 * i]));
HUIT.forEach((a, i) => { const b = HUIT[(i + 1) % 8], v = a.length < b.length ? a + b : b + a; CAPS[v] = (CAPS[a] + (i === 7 ? -2 * Math.PI : CAPS[b])) / 2; ANGLES[v] = -45 * i - 22.5; });   // les seize : `ESE`, `SSE`…
const sud = v => (/^S/.test(v) ? 1 : /S/.test(v) ? 0.5 : 0);   // 1 : on le voit de face, penché vers la caméra
/* Où la lame du moteur (`av` devant, `lat` à droite, en m) tombe à l'écran, ramené au sol du modèle, dont la plongée diffère. */
const COUCHE = 0.9, GRAND = 1.06, SOL = Math.sin(0.72);
function lameDuJeu(v, av, lat) {
  const a = ANGLES[v] * Math.PI / 180, w = Math.atan2(Math.sin(a) / COUCHE, Math.cos(a)), c = CAPS[v];
  const X = (av * Math.cos(w) + lat * Math.sin(w)) / GRAND, Y = COUCHE * (av * Math.sin(w) - lat * Math.cos(w)) / GRAND / SOL;
  return [X * Math.sin(c) - Y * Math.cos(c), X * Math.cos(c) + Y * Math.sin(c)];
}
function baton(v, pom, { av = 1, lat = 0.25, bas = 0.33, ferme = 0.5 } = {}) {
  pom = [pom[0] - 0.06, pom[1] - 0.02, pom[2] + 0.07];   // les mains à la hauteur d'un vrai corps, la gauche à la hanche
  const [x, y] = lameDuJeu(v, av, lat), a = Math.atan2(y - pom[1], x - pom[0]) + ferme;
  return { pom, talon: [x - 0.135 * Math.cos(a), y - 0.135 * Math.sin(a), 0.03], bas, ferme };
}
/* Le bâton va où il doit ; ce sont les mains qui s'ajustent : trop loin, celle du bas remonte le manche, celle du haut revient vers lui. */
function tenir(P, pom, bas, faire) {
  let m = pom, b = bas, Q;
  for (let i = 0; i < 16; i++) {
    Q = { ...P, ...faire(m, b) };
    const n = alertes.length; humain(Q); const dit = alertes.splice(n).join();
    if (!dit.includes('bras')) break;
    if (dit.includes('bras D') && b > 0.16) b -= 0.03;
    else m = [m[0] * 0.92 + (P.bassin[0] + 0.02) * 0.08, m[1] * 0.92 + 0.3 * 0.08, m[2] * 0.92 + (P.bassin[2] + 0.12) * 0.08];
  }
  return Q;
}
const libre = (P, v, pom, o = {}) => tenir(P, pom, o.bas ?? 0.33, (m, bas) => ({ libre: true, baton: baton(v, m, { ...o, bas }) }));
const gant = (P, pom, talon, bas, lame) => tenir(P, pom, bas, (m, b) => ({ baton: { pom: m, talon, bas: b, lame } }));
const pied = (x, y, z = 0, ext = 0.1, pique = 0, carre = 0) => ({ p: [x, y, z], ext, pique, carre });
/* Entre deux poses : chaque nombre à mi-chemin (`t`) ; ce que l'une seule porte (la lame, la fermeture) vient de la plus proche. */
const entre = (a, b, t) => (typeof a === 'number' && typeof b === 'number' ? a + (b - a) * t : Array.isArray(a) && Array.isArray(b) ? a.map((x, i) => entre(x, b[i], t)) : a && b && typeof a === 'object' && typeof b === 'object' ? Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => k in (t < 0.5 ? a : b)).map(k => [k, k in a && k in b ? entre(a[k], b[k], t) : (t < 0.5 ? a : b)[k]])) : t < 0.5 ? a : b);
/* Une suite de poses clés, lue à l'instant `x` (0 : la première). */
const suite = (x, ...P) => { const i = Math.min(P.length - 2, Math.floor(x)); return entre(P[i], P[i + 1], x - i); };
const NEUTRE = [0, 0.4, 0.84], REVERS = { lat: -0.5, ferme: 0.9 }, POM_REVERS = [0.2, 0.42, 0.86];
const pose = (z, penche, pieds, o = {}) => ({ bassin: [0, -0.02, z], penche, lacet: 0.1, lacetBassin: 0, roulis: 0.05, tete: [0, 0], pieds, ...o });

const foulees = (u, v) => { const P = foulee(u, v), p = P.baton.pom; return libre(P, v, p, { ferme: P.baton.ferme }); };
const revers = (u, v) => { const P = foulee(u, v); return libre({ ...P, lacet: P.lacet + 0.45, roulis: P.roulis - 0.08 }, v, POM_REVERS, REVERS); };
/*
 * LE MANIEMENT (JP, 23 déc. 2026 : « des animations de maniement de rondelles ») : la rondelle va du coup droit au revers, les
 * épaules et les deux mains la suivent. `porte` : elle passe devant lui pendant qu'il patine ; `manie` : cinq appuis sur l'erre, du revers au coup droit.
 */
const porte = (u, v) => { const P = foulee(u, v); return libre({ ...P, lacet: P.lacet + 0.22 }, v, [0.1, P.baton.pom[1] + 0.02, P.baton.pom[2]], { lat: -0.1, ferme: 0.65 }); };
const manie = (k, v) => { const t = k / 4; return libre(pose(0.74 - 0.02 * Math.abs(t - 0.5), 0.66, [pied(-0.16, 0.16 - 0.06 * t), pied(0.18, -0.1 + 0.06 * t, 0, 0.25)], { bassin: [0.06 * (t - 0.5), -0.02, 0.73], lacet: 0.5 - 0.5 * t, roulis: 0.1 * (t - 0.5), tete: [0.12 - 0.2 * t, 0] }), v, [0.2 - 0.2 * t, 0.42, 0.85], { lat: -0.5 + t, ferme: 0.9 - 0.4 * t }); };
/* LE VIRAGE : couché vers l'intérieur (`s` : +1 à sa droite), les deux jambes poussent vers l'extérieur ; celle de dehors passe par-dessus. */
function virage(u, v, s) {
  const P = foulee(u, v), dehors = s > 0 ? 0 : 1, face = Math.min(1, Math.max(0, s * Math.cos(CAPS[v])) * (1 + 0.8 * sud(v))), bas = 0.38 + 0.22 * sud(v);   // `face` : il se couche vers la caméra ; couché autant qu'ailleurs, il n'était plus qu'une boule
  const pieds = P.pieds.map((f, i) => {
    const c = i ? 1 : -1, ecart = Math.abs(f.p[0]), [, y, z] = f.p;
    return { ...f, p: i === dehors ? [c * ecart + s * (0.06 + 0.9 * z), y, z * 1.5] : [s * (0.1 - 0.75 * Math.max(0, ecart - 0.08)), y, z], carre: c * s * 0.3 };
  });
  return libre({ ...P, penche: P.penche * (1 - bas * face), bassin: [s * 0.2 * (1 - 0.4 * face), 0, P.bassin[2] - 0.05 + (0.03 + 0.07 * sud(v)) * face], roulis: s * 0.42 * (1 - 0.7 * face), lacet: P.lacet - s * 0.25, tete: [-s * 0.25, 0], pieds }, v, [P.baton.pom[0] + s * 0.17, 0.42, 0.78], { ferme: 0.5 });
}
/* LE DÉPART : sur les carres, les pointes ouvertes en V, des pas courts et hauts, le corps jeté devant. */
function depart(u, v) {
  const P = foulee(u, v), pieds = P.pieds.map(f => ({ ...f, p: [f.p[0] * 0.85, f.p[1] < 0 ? f.p[1] * 0.72 : f.p[1] * 0.8, f.p[2] * 1.9], ext: f.ext + 0.28, pique: f.pique * 1.2 }));
  return libre({ ...P, penche: P.penche + 0.14 * (1 - 0.6 * sud(v)), bassin: [P.bassin[0] * 0.7, 0.1, P.bassin[2] - 0.01], lacet: 0.1 + (P.lacet - 0.1) * 1.4, pieds }, v, [P.baton.pom[0], P.baton.pom[1] + 0.06, P.baton.pom[2]], { ferme: P.baton.ferme });
}
/* À RECULONS : assis, le torse droit ; une lame à la fois dessine son C, de devant vers le côté. */
function recule(u, v) {
  const p = (q, c) => { const t = ((q % 1) + 1) % 1, k = t < 0.5 ? Math.sin(t * 2 * Math.PI) : 0; return pied(c * (0.15 + 0.27 * k), 0.12 + (t < 0.5 ? 0.24 * Math.cos(t * 2 * Math.PI) : -0.24 * Math.cos((t - 0.5) * 2 * Math.PI)), 0, 0.15 + 0.6 * k, 0, -0.3 * k); };
  const c = Math.sin(2 * Math.PI * u);
  return libre(pose(0.68 + 0.02 * Math.cos(4 * Math.PI * u), 0.42, [p(u, -1), p(u + 0.5, 1)], { bassin: [0.09 * c, -0.14, 0.68], lacetBassin: -0.12 * c, ouvre: 0.4 }), v, [-0.02, 0.32, 0.86]);
}
/* L'ARRÊT HOCKEY : les hanches tournent, les deux lames se mettent en travers, le corps se retient en arrière. */
const FREIN = { t: [0.45, 0.95, 1.3, 1.36, 0.95, 0.5], z: [0.77, 0.69, 0.63, 0.66, 0.71, 0.76], penche: [0.52, 0.42, 0.34, 0.42, 0.5, 0.56] };
const freine = (k, v, s = 1) => {   // `s` : les hanches vers sa gauche (1) ou vers sa droite (-1)
  const t = FREIN.t[k], z = FREIN.z[k], A = pied(-0.12, -0.06, 0, s * t, 0, -0.25 * t), B = pied(0.08, 0.2 + 0.2 * t, 0, -s * t, 0, 0.25 * t);
  const pieds = s > 0 ? [A, B] : [pied(-0.08, 0.2 + 0.2 * t, 0, -t, 0, 0.25 * t), pied(0.12, -0.06, 0, t, 0, -0.25 * t)];
  return libre(pose(z, FREIN.penche[k], pieds, { bassin: [0, -0.1 * t, z], lacetBassin: s * 0.75 * t, lacet: s * 0.3 * t + (s < 0 ? 0.12 : 0) }), v, [-0.02, 0.32, 0.86]);
};

/* La feinte vers sa droite (`s` 1) ou sa gauche : l'épaule et la tête y tombent, le poids sur l'autre jambe. */
const feinte = (k, v, s) => { const t = [0.6, 1, 0.45][k]; return libre(pose(0.72 - 0.05 * t, 0.66, [pied(-0.17 - 0.12 * t * (s > 0), 0.14, 0, 0.15 + 0.3 * t * (s > 0)), pied(0.17 + 0.12 * t * (s < 0), -0.06, 0, 0.2 + 0.3 * t * (s < 0))], { bassin: [-s * 0.07 * t, 0.02, 0.72 - 0.05 * t], roulis: s * 0.34 * t, lacet: 0.15 - s * 0.35 * t, tete: [-s * 0.35 * t, 0] }), v, [0.05 + s * 0.12 * t, 0.42, 0.8], { lat: 0.25 + s * 0.45 * t, ferme: s > 0 ? 0.4 : 0.8 }); };
/* Sans bâton : le poing gauche dans le monde, le droit dans le repère du torse. */
const poings = (P, g, d) => ({ ...P, baton: { absent: true, pom: g, talon: [g[0] + 0.1, g[1] + 0.8, g[2] - 0.8], bas: 0.3, lame: [1, 0, 0], seule: d } });

const L = 1.16;
/* LE FRAPPÉ : l'élan suit la charge ; au contact, la lame est là où le moteur tient la rondelle ; puis le suivi. */
const ELAN = [0.3, 0.7, 1.1, 1.45, 1.72, 1.92, 2.05];
const contact = v => {
  const P = tir(4), b = P.baton, C = libre(P, v, b.talon.map((x, i) => x + b.vers[i] * L), { bas: 0.44, ferme: 0.35 }), fin = humain(C).fin;
  C.trace = Array.from({ length: 13 }, (_, i) => { const f = humain(tir(2.7 + 1.3 * i / 12)).fin, k = i / 12; return f.map((x, a) => x + (fin[a] - x) * k * k); });   // la traînée : le vrai chemin du bout, jusqu'à la lame du moteur
  return C;
};
const SUIVI = [4.5, 5, 5.5, 6];
const elanDe = pieds => ({ pieds, lacetBassin: 0.1 });
const POUSSE = [pied(-0.13, 0.42), pied(0.16, -0.42, 0, 0.5, 0.2)];

/* PAR TERRE : les jambes allongées ; vu de dos ou de face, il est couché de travers. De dos, dans l'axe, les jambes repliées sous lui, on lisait un joueur assis. */
const PLAT = [pied(-0.17, -0.78, 0.09, 0.3, 1.35), pied(0.27, -0.72, 0.09, 0.5, 1.35)];
const TRAVERS = { E: 0.12, SE: 0.3, S: 0.6, SO: -0.3, O: -0.12, NO: 0.4, N: 0.8, NE: -0.4 };
const GESTES_DE = {
  foulee: [24, (k, v) => foulees(k / 24, v)],
  depart: [8, (k, v) => depart(k / 8, v)],
  revers: [12, (k, v) => revers(k / 12, v)],
  porte: [12, (k, v) => porte(k / 12, v)],
  manie: [5, manie],
  virageD: [12, (k, v) => virage(k / 12, v, 1)],
  virageG: [12, (k, v) => virage(k / 12, v, -1)],
  /* À demi couché : l'image entre la foulée et la courbe, à l'entrée et à la sortie. */
  miD: [8, (k, v) => entre(foulees(k / 8, v), virage(k / 8, v, 1), 0.5)],
  miG: [8, (k, v) => entre(foulees(k / 8, v), virage(k / 8, v, -1), 0.5)],
  recule: [16, (k, v) => recule(k / 16, v)],
  /* Au repos et sur l'erre, il respire et change d'appui : quatre temps lents. */
  repos: [4, (k, v) => { const c = [0, 1, 0, -1][k], d = [0, 0.5, 1, 0.5][k]; return libre(pose(0.84 - 0.018 * d, 0.34 + 0.04 * d, [pied(-0.15, 0.1), pied(0.18, -0.12, 0, 0.3)], { bassin: [0.035 * c, -0.02, 0.84 - 0.018 * d], lacet: 0.1 + 0.07 * c, tete: [0.12 * c, 0] }), v, [-0.1 + 0.02 * c, 0.34, 0.95 - 0.02 * d], { bas: 0.42 }); }],
  glisse: [4, (k, v) => { const c = [0, 1, 0, -1][k], d = [0, 0.5, 1, 0.5][k]; return libre(pose(0.74 - 0.02 * d, 0.62 + 0.04 * d, [pied(-0.13, 0.2 - 0.05 * c), pied(0.16, -0.14 + 0.05 * c, 0, 0.2)], { bassin: [0.04 * c, -0.02, 0.74 - 0.02 * d], lacet: 0.1 + 0.08 * c }), v, NEUTRE); }],
  glisseR: [1, (k, v) => libre(pose(0.74, 0.62, [pied(-0.13, 0.14), pied(0.16, -0.08, 0, 0.2)], { lacet: 0.5 }), v, POM_REVERS, REVERS)],
  freine: [6, (k, v) => freine(k, v)],
  freinG: [6, (k, v) => freine(k, v, -1)],
  charge: [7, k => tir(ELAN[k])],
  frappe: [7, (k, v) => {
    const fin = () => libre(pose(0.76, 0.6, POUSSE, elanDe(POUSSE)), v, NEUTRE);
    if (k === 5) return libre(pose(0.77, 0.45, POUSSE, { ...elanDe(POUSSE), lacet: 0.35 }), v, [-0.1, 0.44, 0.94]);   // la lame redescend
    return k === 0 ? contact(v) : k === 6 ? fin() : tir(SUIVI[k - 1]);
  }],
  poignet: [6, (k, v) => {
    if (k === 0) return libre(pose(0.72, 0.68, POUSSE, { bassin: [0, 0.12, 0.72], lacet: -0.25 }), v, [-0.02, 0.56, 0.84], { bas: 0.42 });
    if (k > 3) return libre(pose(k === 4 ? 0.75 : 0.76, k === 4 ? 0.56 : 0.6, POUSSE, { lacet: k === 4 ? 0.25 : 0.1 }), v, k === 4 ? [-0.05, 0.5, 0.88] : NEUTRE);
    const t = k / 2, P = pose(0.74 + 0.01 * t, 0.6 - 0.05 * t, [POUSSE[0], pied(0.18, -0.46, 0.05 * t, 0.5, 0.4)], { bassin: [0, 0.16, 0.74 + 0.01 * t], lacet: 0.15 * k });
    return gant(P, [[-0.03, 0.6, 0.9], [-0.05, 0.62, 0.96], [-0.09, 0.6, 1.0]][k - 1], [[0.2, 1.6, 0.26], [0.06, 1.56, 0.7], [-0.12, 1.42, 1.12]][k - 1], 0.4, [[0.95, 0, 0.35], [0.3, 0, 0.9], [-0.65, 0, 1]][k - 1]);
  }],
  passe: [5, (k, v) => {
    if (k === 0 || k > 2) return libre(pose([0.73, 0, 0, 0.75, 0.76][k], 0.62, POUSSE, { lacet: [-0.15, 0, 0, 0.2, 0.1][k] }), v, [-0.02, k === 4 ? 0.42 : 0.48, 0.84], { bas: 0.4 });
    return gant(pose(0.74, 0.62, POUSSE, { bassin: [0, 0.12, 0.74], lacet: k === 1 ? 0.12 : 0.36 }), k === 1 ? [-0.03, 0.6, 0.86] : [-0.06, 0.63, 0.9], k === 1 ? [0.2, 1.6, 0.08] : [-0.04, 1.6, 0.3], 0.4, [1, 0, k === 1 ? 0.2 : 0.5]);
  }],
  /* LA RÉCEPTION : la lame tendue vers la passe, plus bas quand elle arrive ; la prise la fait reculer, puis il se redresse. */
  recoit: [5, (k, v) => { const z = [0.74, 0.71, 0.7, 0.67, 0.71][k], y = [0.42, 0.47, 0.44, 0.33, 0.37][k]; return libre(pose(z, [0.62, 0.7, 0.68, 0.58, 0.6][k], [pied(-0.22, 0.2, 0, 0.2), pied(0.24, -0.1, 0, 0.35)], { bassin: [0, [-0.02, 0.04, 0.02, -0.08, -0.04][k], z], lacet: [-0.05, -0.15, -0.1, 0.02, 0.05][k] }), v, [-0.04, y, 0.8], { bas: 0.42, ferme: 0.2 }); }],
  /* LA MISE EN ÉCHEC : ramassé, l'épaule rentrée ; le contact, tout le corps allongé derrière l'épaule ; il se redresse au travers. */
  epaule: [5, (k, v) => suite([0, 0.45, 1, 1.45, 2][k], ...[0, 1, 2].map(j => gant(pose([0.56, 0.62, 0.8][j], [0.75, /S/.test(v) ? 0.68 : 0.92, 0.35][j], [[pied(-0.2, 0.26), pied(0.24, -0.22, 0, 0.5)], [pied(-0.14, 0.42), pied(0.22, -0.56, 0.02, 0.5, 0.35)], [pied(-0.16, 0.34), pied(0.22, -0.4, 0.1, 0.5, 0.5)]][j], { bassin: [0, [-0.12, 0.16, 0.16][j], [0.56, 0.62, 0.8][j]], lacet: [-0.6, 1.0, 0.75][j], roulis: [0.2, -0.1, -0.15][j], tete: [[0.3, 0.1], [-0.35, 0.1], [-0.3, 0]][j] }),
    [[-0.2, 0.34, 0.74], [-0.34, 0.5, 0.82], [-0.38, 0.52, 1.08]][j], [[0.7, 0.6, 0.6], [0.66, 0.9, 0.72], [0.66, 0.78, 1.14]][j], 0.42, [0.3, 0.2, 1])))],
  /* CELUI QUI L'ENCAISSE debout : le torse part en arrière, un patin lève, le bâton vole ; il se rattrape. */
  encaisse: [3, k => suite(k / 2, ...[0, 1].map(j => gant(pose(j ? 0.74 : 0.8, j ? 0.1 : -0.5, [pied(-0.2, j ? 0.1 : 0.34, j ? 0 : 0.2, 0.2, j ? 0 : -0.5), pied(0.22, -0.24, 0, 0.5)], { bassin: [0, -0.06, j ? 0.74 : 0.8], roulis: 0.25, lacet: -0.3, tete: [0.2, 0.3] }), [-0.4, 0.24, j ? 1.05 : 1.2], [0.66, 0.4, j ? 1.1 : 1.5], 0.42, [0, 0.3, 1])))],
  /* LA CHUTE : frappé, il part la tête la première ; couché ; un genou, puis debout. */
  tombe: [5, (k, v) => ({ ...suite(k / 2, ...[0, 1, 2].map(j => gant(pose([0.74, 0.5, 0.17][j], [/S/.test(v) ? 0.3 : 0.7, 1.3, 1.5][j], [[pied(-0.3, -0.45, 0.5, 0.2, 0.9), pied(0.26, -0.3, 0.16, 0.4, 0.5)], [pied(-0.26, -0.66, 0.66, 0.2, 1.3), pied(0.3, -0.7, 0.42, 0.4, 1.2)], PLAT][j], { bassin: [0, 0.05, [0.74, 0.5, 0.17][j]], roulis: [0.45, 0.25, 0][j], tete: [0.15, [0.1, 0.1, -0.25][j]], ouvre: 0.12 }),
    [[-0.5, 0.55, 1.25], [-0.5, 0.82, 0.75], [-0.44, 0.92, 0.09]][j], [[0.62, 0.75, 1.55], [0.62, 1.05, 0.7], [0.62, 1.08, 0.05]][j], 0.5, [0, 1, 0.4]))), tourne: TRAVERS[v] })],
  couche: [2, (k, v) => ({ ...gant(pose(0.16, k ? 1.44 : 1.52, PLAT, { bassin: [0, 0.02, 0.16], roulis: k ? 0.05 : 0, tete: [k ? 0.05 : 0.25, k ? -0.5 : -0.3], ouvre: 0.12 }), [-0.46, 0.9, 0.08], [0.62, 1.02, 0.04], 0.48, [0, 1, 0.3]), tourne: TRAVERS[v] })],
  /* LE RELEVÉ : à quatre pattes, un genou, puis debout. */
  releve: [5, (k, v) => { const cle = j => (j === 0
    ? { ...gant(pose(0.47, 1.12, [pied(-0.16, -0.42, 0.07, 0.1, 1.3), pied(0.16, -0.46, 0.07, 0.1, 1.3)], { tete: [0, -0.2], ouvre: 0 }), [-0.32, 0.66, 0.08], [0.72, 0.86, 0.04], 0.5, [0, 1, 0.3]), tourne: TRAVERS[v] * 0.7 }
    : j === 1 ? { ...libre(pose(0.5, 0.62, [pied(-0.16, 0.3), pied(0.16, -0.46, 0.07, 0.1, 1.3)], { ouvre: 0.05 }), v, [-0.02, 0.4, 0.74], { bas: 0.36 }), tourne: 0 }
    : { ...libre(pose(0.68, 0.65, [pied(-0.16, 0.2), pied(0.2, -0.2, 0, 0.3)]), v, [0, 0.42, 0.78], { bas: 0.36 }), tourne: 0 });
    return k % 2 ? entre(cle((k - 1) / 2), cle((k + 1) / 2), 0.5) : cle(k / 2); }],
  harpon: [4, (k, v) => suite([0.35, 0, 0.6, 1][k], ...[0, 1].map(j => gant(pose(j ? 0.72 : 0.64, j ? 0.7 : 0.9, [pied(-0.14, 0.4), pied(0.2, j ? -0.35 : -0.6, 0, 0.5, 0.25)], { bassin: [0, 0.12, j ? 0.72 : 0.64], lacet: j ? 0 : -0.3 }), j ? [0, 0.62, 0.78] : [0.08, 0.95, 0.68], j ? [0.2, 1.5, 0.03] : [0.15, 1.78, 0.03], 0.16)))],
  /* LE HARPON À UNE MAIN : la main du haut seule au pommeau, le bras tendu devant, l'autre bras derrière pour l'équilibre. */
  pique: [4, k => { const t = [0.35, 0.8, 1, 0.45][k], [bx, by] = [0.1 - 0.06 * t, 0.3 + 0.36 * t], P = pose(0.76 - 0.1 * t, 0.62 + 0.26 * t, [pied(-0.13, 0.16 + 0.26 * t), pied(0.18, -0.2 - 0.36 * t, 0, 0.5, 0.25 * t)], { bassin: [0, 0.1 * t, 0.76 - 0.1 * t], lacet: 0.1 - 0.75 * t, roulis: 0.05 });
    return tenir(P, [bx - 0.05, by + 0.24, 0.84 - 0.1 * t], 0.3, m => ({ baton: { pom: m, talon: [bx + 0.12, Math.min(1.82, m[1] + 0.86), 0.03], bas: 0.3, ferme: 0.3, seule: [0.44 + 0.04 * t, 0.02 - 0.1 * t, -0.12] } })); }],
  protege: [4, (n, v) => { const k = n >> 1, d = n % 2; return libre(pose(0.68 - 0.03 * d, 0.75 + 0.05 * d, [pied(-0.24, 0.15, 0, 0.3), pied(0.26, -0.08, 0, 0.4)], { bassin: [0.05 * (d ? 1 : -1), -0.02, 0.68 - 0.03 * d], lacet: (k ? 0.6 : -0.5) + 0.1 * d, roulis: k ? -0.12 : 0.18 }), v, k ? [0.1, 0.42, 0.82] : [-0.02, 0.34, 0.84], { av: 0.55, lat: k ? -0.75 : 0.75, ferme: k ? 0.9 : 0.3 }); }],
  /* LA FÊTE, trois façons : les bras au ciel ; le poing qui pompe, un genou levé ; à genoux sur l'erre, le bâton brandi. */
  fete: [4, k => { const t = k / 3; return gant(pose(0.8 + 0.05 * t, 0.05, [pied(-0.13, 0.05), pied(0.165, -0.1 + 0.28 * t, 0.3 * t, 0.4 - 0.2 * t, 0.4 * t)], { bassin: [0, 0, 0.8 + 0.05 * t], tete: [0.1, -0.15] }), [-0.38, 0.12, 1.58 + 0.08 * t], [0.72, 0.16, 1.66 + 0.18 * t], 0.6, [0, 0, 1]); }],
  fetePoing: [4, k => { const t = k / 3; return { ...pose(0.78 + 0.03 * t, 0.3 - 0.25 * t, [pied(-0.14, 0.08), pied(0.17, 0.05 + 0.2 * t, 0.34 * t, 0.2, 0.3 * t)], { bassin: [0, 0, 0.78 + 0.03 * t], lacet: -0.2 + 0.35 * t, tete: [-0.1, -0.1] }), baton: { pom: [-0.42, 0.3, 0.86], talon: [-0.2, 1.36, 0.42], bas: 0.3, lame: [0, 0.2, 1], seule: [0.34 - 0.06 * t, 0.34, 0.3 + 0.5 * t] } }; }],
  feteGenou: [4, k => { const t = k / 3; return { ...pose(0.5, 0.1 - 0.15 * t, [pied(-0.17, 0.3), pied(0.17, -0.44, 0.07, 0.1, 1.3)], { bassin: [0, 0, 0.5], lacet: 0.15, tete: [0.05, -0.2], ouvre: 0.1 }), baton: { pom: [-0.36, 0.3, 1.16 + 0.12 * t], talon: [-0.62, 0.62, 2.1 + 0.16 * t], bas: 0.3, lame: [1, 0, 0.3], seule: [0.42, 0.24, 0.24 + 0.3 * t] } }; }],
  /*
   * PLUS DE GESTES (JP, 24 déc. 2026 : *ajouter un max d'animations pour joueurs et gardiens*) : ce que le moteur faisait déjà sans qu'on le
   * voie. LA FEINTE : l'épaule tombe d'un côté, les hanches partent de l'autre.
   */
  feinteD: [3, (k, v) => feinte(k, v, 1)],
  feinteG: [3, (k, v) => feinte(k, v, -1)],
  /* IL A MORDU : planté sur ses talons, les jambes emmêlées, le bâton qui traîne. */
  fige: [3, (k, v) => { const t = [0.5, 1, 0.7][k]; return libre(pose(0.78 - 0.05 * t, 0.5 - 0.45 * t, [pied(0.02 * t - 0.14 * (1 - t), 0.26, 0.05 * t, -0.35 * t, -0.4 * t), pied(0.16 - 0.05 * t, -0.16, 0, 0.6 * t)], { bassin: [-0.07 * t, -0.12 * t, 0.78 - 0.05 * t], roulis: -0.22 * t, lacet: 0.5 * t, tete: [-0.3 * t, 0.05] }), v, [-0.1, 0.24, 0.94]); }],
  /* LA MISE EN JEU : accroupi, les patins larges, le bâton bas ; puis le coup de poignets. */
  mej: [2, (k, v) => libre(pose(0.62 - 0.02 * k, 0.98, [pied(-0.3, 0.02, 0, 0.35), pied(0.3, 0.02, 0, 0.35)], { bassin: [0, -0.14, 0.62 - 0.02 * k], lacet: -0.05, tete: [0, -0.35] }), v, [-0.06, 0.44, 0.7], { bas: 0.5, ferme: 0.3 })],
  mejTape: [3, (k, v) => { const t = [0.6, 1, 0.5][k]; return libre(pose(0.62 + 0.03 * k, 0.95 - 0.1 * k, [pied(-0.3, 0.1 * t, 0, 0.35), pied(0.3, -0.12 * t, 0, 0.45)], { bassin: [0.05 * t, -0.08, 0.62 + 0.03 * k], lacet: 0.6 * t, roulis: 0.12 * t, tete: [-0.3 * t, -0.3] }), v, [0.04, 0.42, 0.72], { bas: 0.5, ferme: 0.3 }); }],
  /* DU REVERS : le tir soulevé et la passe balayée, l'épaule droite qui passe devant. */
  tirRevers: [5, (k, v) => {
    if (k === 0) return libre(pose(0.71, 0.66, POUSSE, { bassin: [0, 0.1, 0.71], lacet: 0.6 }), v, [0.16, 0.5, 0.84], { ...REVERS, bas: 0.4 });
    if (k === 4) return libre(pose(0.75, 0.6, POUSSE, { lacet: 0.35 }), v, POM_REVERS, REVERS);
    const t = k / 3; return gant(pose(0.73 + 0.03 * t, 0.58 - 0.12 * t, [POUSSE[0], pied(0.18, -0.46, 0.06 * t, 0.5, 0.5)], { bassin: [0, 0.14, 0.73 + 0.03 * t], lacet: 0.4 - 0.6 * k, roulis: -0.08 }), [[0.12, 0.56, 0.9], [0.02, 0.56, 0.98], [-0.06, 0.52, 1.04]][k - 1], [[0.0, 1.52, 0.3], [0.42, 1.42, 0.78], [0.62, 1.2, 1.16]][k - 1], 0.4, [[-0.6, 0, 0.6], [0.2, 0, 1], [0.6, 0, 0.9]][k - 1]);
  }],
  passeRevers: [4, (k, v) => {
    if (k === 0 || k === 3) return libre(pose(k ? 0.75 : 0.72, 0.62, POUSSE, { lacet: k ? 0.35 : 0.6 }), v, POM_REVERS, { ...REVERS, bas: 0.38 });
    return gant(pose(0.73, 0.6, POUSSE, { bassin: [0, 0.12, 0.73], lacet: k === 1 ? 0.1 : -0.25 }), k === 1 ? [0.08, 0.58, 0.86] : [0, 0.6, 0.9], k === 1 ? [0.05, 1.54, 0.08] : [0.36, 1.5, 0.3], 0.4, [k === 1 ? -1 : -0.7, 0, k === 1 ? 0.3 : 0.7]);
  }],
  /* IL DEMANDE LA RONDELLE : la lame levée, puis tapée deux fois sur la glace, le menton haut. */
  appel: [4, k => { const z = [0.2, 0.46, 0.2, 0.03][k]; return gant(pose(0.78, 0.5, [pied(-0.2, 0.12, 0, 0.2), pied(0.22, -0.12, 0, 0.35)], { lacet: -0.12, tete: [-0.2, -0.25] }), [-0.04, 0.36, 0.92 - z * 0.12], [0.44, 1.2, z], 0.36, [0.3, 1, 0.1]); }],
  /* À BOUT DE SOUFFLE : le bâton en travers des genoux, le dos qui monte et descend. */
  souffle: [4, k => { const d = [0, 0.5, 1, 0.5][k]; return gant(pose(0.72 - 0.02 * d, 0.98 - 0.1 * d, [pied(-0.2, 0.06, 0, 0.2), pied(0.2, -0.02, 0, 0.2)], { bassin: [0, -0.16, 0.72 - 0.02 * d], lacet: 0, tete: [0, 0.2 - 0.3 * d] }), [-0.34, 0.3, 0.55], [0.8, 0.34, 0.5], 0.56, [0, 1, 0.2]); }],
  /* À L'ARRÊT : il replace son casque ; il s'étire, le bâton derrière la nuque. */
  ajuste: [4, k => { const d = [0, 1, 0, -1][k]; return { ...pose(0.84, 0.16, [pied(-0.15, 0.08), pied(0.17, -0.08, 0, 0.3)], { bassin: [0.02 * d, 0, 0.84], lacet: 0.15, tete: [0.1 + 0.16 * d, 0.15] }), baton: { pom: [-0.3, 0.3, 0.98], talon: [-0.2, 1.28, 0.4], bas: 0.3, lame: [0, 0.2, 1], seule: [0.14 + 0.02 * d, 0.26, 0.66] } }; }],
  etire: [4, k => { const d = [0, 0.7, 1, 0.7][k] * 1, s = k === 0 ? 0 : 1; return gant(pose(0.84, 0.05, [pied(-0.2, 0.02, 0, 0.2), pied(0.2, -0.02, 0, 0.2)], { bassin: [-0.03 * d, 0, 0.84], roulis: 0.3 * d * s, lacet: 0, tete: [0, -0.1] }), [-0.46 + 0.14 * d, 0.02, 1.5 + 0.12 * d], [0.76, 0.02, 1.5 - 0.22 * d], 0.72, [0, 1, 0]); }],
  /* LE BUT CONTRE : la tête basse, les épaules rondes, le bâton qui pend. */
  decu: [4, k => { const d = [0, 0.5, 1, 0.5][k]; return gant(pose(0.82 - 0.01 * d, 0.36 + 0.05 * d, [pied(-0.14, 0.06), pied(0.16, -0.08, 0, 0.25)], { bassin: [0, -0.02, 0.82 - 0.01 * d], lacet: 0.05, tete: [0.18 * (d - 0.5), 0.55 + 0.08 * d] }), [-0.16, 0.3, 0.8 - 0.02 * d], [0.4, 1.12, 0.03], 0.32, [1, 0.3, 0.3]); }],
  /* BOUSCULÉ DE DOS : projeté devant, les bras ouverts, sur les pointes. */
  bouscule: [3, k => suite(k / 2, ...[0, 1].map(j => gant(pose(j ? 0.74 : 0.8, j ? 0.9 : 0.62, [pied(-0.17, j ? 0.34 : -0.1, 0, 0.1, j ? 0 : 0.4), pied(0.2, j ? -0.34 : -0.34, j ? 0.1 : 0.05, 0.4, 0.5)], { bassin: [0, j ? 0.1 : 0.16, j ? 0.74 : 0.8], lacet: 0.2, roulis: 0.1, tete: [0, -0.45] }), [-0.44, 0.52, j ? 0.98 : 1.2], [0.6, 0.86, j ? 0.9 : 1.3], 0.42, [0.2, 0.4, 1])))],
  /* LA BAGARRE, les gants à terre : la garde, un crochet de chaque main. */
  boxe: [4, k => { const c = [0, 1, 0, -1][k]; return poings(pose(0.8, 0.26, [pied(-0.18, 0.18, 0, 0.1), pied(0.2, -0.16, 0, 0.4)], { bassin: [0.03 * c, 0, 0.8], lacet: -0.25, roulis: 0.05 * c, tete: [0.2, 0.15] }), [-0.16, 0.42 + 0.03 * c, 1.36], [0.18, 0.3 - 0.03 * c, 0.42]); }],
  coupG: [3, k => { const t = [-0.4, 1, 0.4][k]; return poings(pose(0.8, 0.3 + 0.1 * t, [pied(-0.18, 0.24, 0, 0.1), pied(0.2, -0.2, 0, 0.4)], { bassin: [0, 0.06 * t, 0.8], lacet: -0.25 - 0.55 * t, tete: [0.3, 0.1] }), [-0.22 + 0.2 * t, 0.34 + 0.34 * t, 1.38], [0.16, 0.28, 0.4]); }],
  coupD: [3, k => { const t = [-0.4, 1, 0.4][k]; return poings(pose(0.8, 0.3 + 0.12 * t, [pied(-0.18, 0.24, 0, 0.1), pied(0.2, -0.24, 0.02, 0.5, 0.2)], { bassin: [0, 0.06 * t, 0.8], lacet: 0.1 + 0.65 * t, tete: [-0.2, 0.1] }), [-0.2, 0.36, 1.32], [0.2 - 0.06 * t, 0.26 + 0.3 * t, 0.46]); }],
  /* TROIS FÊTES DE PLUS : le saut, la glissade sur les deux genoux, les bras en croix ; les bras au ciel sur l'erre, pour qui rejoint le buteur. */
  feteSaut: [4, k => { const t = [0, 0.7, 1, 0.5][k]; return gant(pose(0.76 + 0.24 * t, 0.2 - 0.25 * t, [pied(-0.14, 0.04 - 0.2 * t, 0.2 * t, 0.2, 0.7 * t), pied(0.16, -0.02 - 0.24 * t, 0.26 * t, 0.2, 0.9 * t)], { bassin: [0, 0, 0.76 + 0.24 * t], tete: [0, -0.2 * t] }), [-0.36, 0.16, 1.4 + 0.42 * t], [0.7, 0.2, 1.42 + 0.56 * t], 0.6, [0, 0, 1]); }],
  feteGlissade: [4, k => { const t = k / 3; return { ...pose(0.46, 0.05 - 0.3 * t, [pied(-0.2, -0.44, 0.07, 0.1, 1.3), pied(0.2, -0.44, 0.07, 0.1, 1.3)], { bassin: [0, 0, 0.46], lacet: 0.1, tete: [0, -0.3 * t], ouvre: 0.1 }), baton: { pom: [-0.52 - 0.04 * t, 0.1, 0.98 + 0.1 * t], talon: [-1.34, 0.5, 1.5 + 0.1 * t], bas: 0.3, lame: [0, 0, 1], seule: [0.56, 0.08, 0.36 + 0.12 * t] } }; }],
  feteCourse: [4, (k, v) => { const c = [0, 1, 0, -1][k]; return gant(pose(0.78, 0.4 - 0.1 * sud(v), [pied(-0.14, 0.18 - 0.08 * c), pied(0.16, -0.14 + 0.08 * c, 0, 0.25)], { bassin: [0.03 * c, 0, 0.78], lacet: 0.1 * c, tete: [0, -0.2] }), [-0.38, 0.34, 1.6 + 0.04 * c], [0.72, 0.38, 1.68 - 0.04 * c], 0.6, [0, 0, 1]); }],
};
/* Ce qui patine se dessine en seize vues : un virage saute de 22°, plus de 45. Le reste, trop bref, garde ses huit. */
export const SEIZE = /^(foulee|depart|virage|mi[DG]|frein|revers|porte|manie|repos|glisse\d)/;
export const GESTES = Object.fromEntries(Object.entries(GESTES_DE).flatMap(([g, [n, f]]) => Array.from({ length: n }, (_, k) => [g + k, v => f(k, v)])));
