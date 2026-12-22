/*
 * LES GESTES DU PATINEUR LISSE, un par nom ; chaque geste est une fonction de la vue. Tout est dessiné DROITIER : le gaucher
 * est le miroir de la vue d'en face (js/glace-lisse.js). `libre` : le bâton n'est pas cuit, le jeu le trace du gant à la lame
 * du moteur. Seuls l'élan, le suivi d'un tir, l'épaule, la chute et la fête, où la lame est en l'air, gardent un bâton dessiné.
 */
import { foulee, tir } from './poses.mjs';
import { modele, alertes } from './modele.mjs';
export const CAPS = { E: 0, SE: -0.98, S: -Math.PI / 2, SO: -Math.PI + 0.98, O: Math.PI, NO: Math.PI * 3 / 4, N: Math.PI / 2, NE: Math.PI / 4 };
/* Où la lame du moteur (`av` devant, `lat` à droite, en m) tombe à l'écran, ramené au sol du modèle, dont la plongée diffère. */
const COUCHE = 0.9, GRAND = 1.06, SOL = Math.sin(0.72), ANGLES = { E: 0, SE: -45, S: -90, SO: -135, O: 180, NO: 135, N: 90, NE: 45 };
function lameDuJeu(v, av, lat) {
  const a = ANGLES[v] * Math.PI / 180, w = Math.atan2(Math.sin(a) / COUCHE, Math.cos(a)), c = CAPS[v];
  const X = (av * Math.cos(w) + lat * Math.sin(w)) / GRAND, Y = COUCHE * (av * Math.sin(w) - lat * Math.cos(w)) / GRAND / SOL;
  return [X * Math.sin(c) - Y * Math.cos(c), X * Math.cos(c) + Y * Math.sin(c)];
}
function baton(v, pom, { av = 1, lat = 0.25, bas = 0.33, ferme = 0.5 } = {}) {
  const [x, y] = lameDuJeu(v, av, lat), a = Math.atan2(y - pom[1], x - pom[0]) + ferme;
  return { pom, talon: [x - 0.135 * Math.cos(a), y - 0.135 * Math.sin(a), 0.03], bas, ferme };
}
/* Le bâton va où il doit ; ce sont les mains qui s'ajustent : trop loin, celle du bas remonte le manche, celle du haut revient vers lui. */
function tenir(P, pom, bas, faire) {
  let m = pom, b = bas, Q;
  for (let i = 0; i < 16; i++) {
    Q = { ...P, ...faire(m, b) };
    const n = alertes.length; modele(Q); const dit = alertes.splice(n).join();
    if (!dit.includes('bras')) break;
    if (dit.includes('bras D') && b > 0.16) b -= 0.03;
    else m = [m[0] * 0.92 + (P.bassin[0] + 0.02) * 0.08, m[1] * 0.92 + 0.3 * 0.08, m[2] * 0.92 + (P.bassin[2] + 0.12) * 0.08];
  }
  return Q;
}
const libre = (P, v, pom, o = {}) => tenir(P, pom, o.bas ?? 0.33, (m, bas) => ({ libre: true, baton: baton(v, m, { ...o, bas }) }));
const gant = (P, pom, talon, bas, lame) => tenir(P, pom, bas, (m, b) => ({ baton: { pom: m, talon, bas: b, lame } }));
const pied = (x, y, z = 0, ext = 0.1, pique = 0, carre = 0) => ({ p: [x, y, z], ext, pique, carre });
const NEUTRE = [0, 0.4, 0.84], REVERS = { lat: -0.5, ferme: 0.9 }, POM_REVERS = [0.2, 0.42, 0.86];
const pose = (z, penche, pieds, o = {}) => ({ bassin: [0, -0.02, z], penche, lacet: 0.1, lacetBassin: 0, roulis: 0.05, tete: [0, 0], calme: 0.6, pieds, ...o });

const foulees = (u, v) => { const P = foulee(u, v), p = P.baton.pom; return libre(P, v, p, { ferme: P.baton.ferme }); };
const revers = (u, v) => { const P = foulee(u, v); return libre({ ...P, lacet: P.lacet + 0.45, roulis: P.roulis - 0.08, calme: 0.7 }, v, POM_REVERS, REVERS); };
/* LE VIRAGE : couché vers l'intérieur (`s` : +1 à sa droite), les deux jambes poussent vers l'extérieur ; celle de dehors passe par-dessus. */
function virage(u, v, s) {
  const P = foulee(u, v), dehors = s > 0 ? 0 : 1;
  const pieds = P.pieds.map((f, i) => {
    const c = i ? 1 : -1, ecart = Math.abs(f.p[0]), [, y, z] = f.p;
    return { ...f, p: i === dehors ? [c * ecart + s * (0.06 + 0.9 * z), y, z * 1.5] : [s * (0.1 - 0.75 * Math.max(0, ecart - 0.08)), y, z], carre: c * s * 0.3 };
  });
  return libre({ ...P, bassin: [s * 0.2, 0, P.bassin[2] - 0.05], roulis: s * 0.42, lacet: P.lacet - s * 0.25, tete: [-s * 0.25, 0], calme: 1, pieds }, v, [P.baton.pom[0] + s * 0.17, 0.42, 0.78], { ferme: 0.5 });
}
/* À RECULONS : assis, le torse droit ; une lame à la fois dessine son C, de devant vers le côté. */
function recule(u, v) {
  const p = (q, c) => { const t = ((q % 1) + 1) % 1, k = t < 0.5 ? Math.sin(t * 2 * Math.PI) : 0; return pied(c * (0.15 + 0.27 * k), 0.12 + (t < 0.5 ? 0.24 * Math.cos(t * 2 * Math.PI) : -0.24 * Math.cos((t - 0.5) * 2 * Math.PI)), 0, 0.15 + 0.6 * k, 0, -0.3 * k); };
  const c = Math.sin(2 * Math.PI * u);
  return libre(pose(0.68 + 0.02 * Math.cos(4 * Math.PI * u), 0.42, [p(u, -1), p(u + 0.5, 1)], { bassin: [0.09 * c, -0.14, 0.68], lacetBassin: -0.12 * c, ouvre: 0.4 }), v, [-0.02, 0.32, 0.86]);
}
/* L'ARRÊT HOCKEY : les hanches tournent, les deux lames se mettent en travers, le corps se retient en arrière. */
const freine = (k, v) => { const t = [0.6, 1.3, 0.8][k], z = [0.74, 0.64, 0.74][k]; return libre(pose(z, [0.45, 0.4, 0.5][k], [pied(-0.12, -0.06, 0, t, 0, -0.25 * t), pied(0.08, 0.2 + 0.2 * t, 0, -t, 0, 0.25 * t)], { bassin: [0, -0.1 * t, z], lacetBassin: 0.75 * t, lacet: 0.3 * t }), v, [-0.02, 0.32, 0.86]); };

const L = 1.16;
/* LE FRAPPÉ : l'élan suit la charge ; au contact, la lame est là où le moteur tient la rondelle ; puis le suivi. */
const ELAN = [0.45, 1.0, 1.5, 1.82, 2.05];
const contact = v => {
  const P = tir(4), b = P.baton, C = libre(P, v, b.talon.map((x, i) => x + b.vers[i] * L), { bas: 0.44, ferme: 0.35 }), fin = modele(C).fin;
  C.trace = Array.from({ length: 13 }, (_, i) => { const f = modele(tir(2.7 + 1.3 * i / 12)).fin, k = i / 12; return f.map((x, a) => x + (fin[a] - x) * k * k); });   // la traînée : le vrai chemin du bout, jusqu'à la lame du moteur
  return C;
};
const SUIVI = [4.75, 5.5, 6];
const elanDe = pieds => ({ pieds, lacetBassin: 0.1 });
const POUSSE = [pied(-0.13, 0.42), pied(0.16, -0.42, 0, 0.5, 0.2)];

const GESTES_DE = {
  foulee: [16, (k, v) => foulees(k / 16, v)],
  revers: [8, (k, v) => revers(k / 8, v)],
  virageD: [8, (k, v) => virage(k / 8, v, 1)],
  virageG: [8, (k, v) => virage(k / 8, v, -1)],
  recule: [8, (k, v) => recule(k / 8, v)],
  repos: [1, (k, v) => libre(pose(0.82, 0.45, [pied(-0.15, 0.1), pied(0.18, -0.12, 0, 0.3)]), v, [-0.02, 0.36, 0.92])],
  glisse: [1, (k, v) => libre(pose(0.74, 0.62, [pied(-0.13, 0.2), pied(0.16, -0.14, 0, 0.2)]), v, NEUTRE)],
  glisseR: [1, (k, v) => libre(pose(0.74, 0.62, [pied(-0.13, 0.14), pied(0.16, -0.08, 0, 0.2)], { lacet: 0.5 }), v, POM_REVERS, REVERS)],
  freine: [3, freine],
  charge: [5, k => tir(ELAN[k])],
  frappe: [5, (k, v) => (k === 0 ? contact(v) : k === 4 ? libre(pose(0.76, 0.6, POUSSE, elanDe(POUSSE)), v, NEUTRE) : tir(SUIVI[k - 1]))],
  poignet: [4, (k, v) => {
    if (k === 0) return libre(pose(0.72, 0.68, POUSSE, { bassin: [0, 0.12, 0.72], lacet: -0.25 }), v, [-0.02, 0.56, 0.84], { bas: 0.42 });
    if (k === 3) return libre(pose(0.76, 0.6, POUSSE), v, NEUTRE);
    const P = pose(0.75, 0.55, [POUSSE[0], pied(0.18, -0.46, 0.05 * k, 0.5, 0.4)], { bassin: [0, 0.16, 0.75], lacet: 0.15 + 0.15 * k });
    return gant(P, [-0.05, 0.62, 0.95], k === 1 ? [0.12, 1.6, 0.5] : [-0.08, 1.45, 1.05], 0.4, k === 1 ? [0.9, 0, 0.5] : [-0.6, 0, 1]);
  }],
  passe: [3, (k, v) => {
    if (k !== 1) return libre(pose(k ? 0.76 : 0.73, 0.62, POUSSE, { lacet: k ? 0.1 : -0.15 }), v, [-0.02, 0.48, 0.84], { bas: 0.4 });
    return gant(pose(0.74, 0.62, POUSSE, { bassin: [0, 0.12, 0.74], lacet: 0.3 }), [-0.04, 0.62, 0.88], [0.06, 1.62, 0.2], 0.4, [1, 0, 0.4]);
  }],
  recoit: [2, (k, v) => libre(pose(k ? 0.68 : 0.72, k ? 0.6 : 0.68, [pied(-0.22, 0.2, 0, 0.2), pied(0.24, -0.1, 0, 0.35)], { lacet: -0.1 }), v, [-0.04, 0.42 - 0.06 * k, 0.8], { bas: 0.42, ferme: 0.2 })],
  epaule: [3, k => gant(pose([0.66, 0.7, 0.76][k], [0.5, 0.8, 0.6][k], [pied(-0.16, 0.3), pied(0.2, [-0.2, -0.42, -0.4][k], [0, 0, 0.08][k], 0.5, [0, 0.2, 0.4][k])], { bassin: [0, [-0.1, 0.22, 0.2][k], [0.66, 0.7, 0.76][k]], lacet: [-0.35, 0.95, 0.6][k], roulis: [0.1, -0.1, 0][k], tete: [0.1, 0] }),
    [[-0.12, 0.3, 0.92], [-0.12, 0.52, 0.98], [-0.14, 0.5, 1.05]][k], [[0.75, 0.55, 0.35], [0.72, 0.95, 0.5], [0.72, 0.9, 0.62]][k], 0.42, [0.3, 0.2, 1])],
  /* LA CHUTE : frappé, il part la tête la première ; couché ; un genou, puis debout. */
  tombe: [3, k => gant(pose([0.68, 0.45, 0.28][k], [0.95, 1.25, 1.42][k], [pied(-0.16, [-0.42, -0.6, -0.72][k], [0.3, 0.42, 0.3][k], 0.2, 0.9), pied(0.2, [-0.1, -0.42, -0.66][k], [0, 0.16, 0.16][k], 0.4, 0.6)], { bassin: [0, 0.1, [0.68, 0.45, 0.28][k]], roulis: [0.35, 0.25, 0.1][k], tete: [0.15, 0.1] }),
    [[-0.42, 0.72, 0.85], [-0.42, 0.9, 0.48], [-0.42, 0.95, 0.16]][k], [[0.6, 1.0, 0.62], [0.62, 1.05, 0.3], [0.62, 1.1, 0.06]][k], 0.45, [0, 1, 0.4])],
  couche: [1, () => gant(pose(0.2, 1.5, [pied(-0.2, -0.74, 0.07, 0.5, 1.2), pied(0.24, -0.66, 0.07, 0.6, 1.2)], { bassin: [0, 0.02, 0.2], roulis: 0, tete: [0.15, -0.1] }), [-0.44, 0.88, 0.1], [0.6, 1.0, 0.04], 0.45, [0, 1, 0.3])],
  releve: [3, (k, v) => (k === 0
    ? gant(pose(0.42, 1.05, [pied(-0.16, -0.42, 0.07, 0.2, 1), pied(0.18, -0.42, 0.07, 0.3, 1)], { tete: [0, 0] }), [-0.36, 0.78, 0.2], [0.68, 0.95, 0.04], 0.45, [0, 1, 0.3])
    : libre(k === 1 ? pose(0.54, 0.8, [pied(-0.14, 0.26), pied(0.18, -0.42, 0.06, 0.3, 0.9)]) : pose(0.68, 0.65, [pied(-0.16, 0.2), pied(0.2, -0.2, 0, 0.3)]), v, k === 1 ? [-0.02, 0.44, 0.68] : [0, 0.42, 0.78], { bas: 0.36 }))],
  harpon: [2, (k, v) => gant(pose(k ? 0.72 : 0.64, k ? 0.7 : 0.9, [pied(-0.14, 0.4), pied(0.2, k ? -0.35 : -0.6, 0, 0.5, 0.25)], { bassin: [0, 0.12, k ? 0.72 : 0.64], lacet: k ? 0 : -0.3 }), k ? [0, 0.62, 0.78] : [0.08, 0.95, 0.68], k ? [0.2, 1.5, 0.03] : [0.15, 1.78, 0.03], 0.16)],
  protege: [2, (k, v) => libre(pose(0.68, 0.75, [pied(-0.24, 0.15, 0, 0.3), pied(0.26, -0.08, 0, 0.4)], { lacet: k ? 0.6 : -0.5, roulis: k ? -0.12 : 0.18 }), v, k ? [0.1, 0.42, 0.82] : [-0.02, 0.34, 0.84], { av: 0.55, lat: k ? -0.75 : 0.75, ferme: k ? 0.9 : 0.3 })],
  fete: [2, k => gant(pose(k ? 0.84 : 0.8, 0.05, [pied(-0.13, 0.05), k ? pied(0.16, 0.18, 0.3, 0.2, 0.4) : pied(0.17, -0.1, 0, 0.4)], { bassin: [0, 0, k ? 0.84 : 0.8], tete: [0.1, -0.15] }), [-0.38, 0.12, k ? 1.66 : 1.6], [0.72, 0.16, k ? 1.84 : 1.7], 0.6, [0, 0, 1])],
};
export const GESTES = Object.fromEntries(Object.entries(GESTES_DE).flatMap(([g, [n, f]]) => Array.from({ length: n }, (_, k) => [g + k, v => f(k, v)])));
