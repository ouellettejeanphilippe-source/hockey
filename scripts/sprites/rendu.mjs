/*
 * LE RENDU DES SPRITES DE SUR GLACE (1er nov. 2026 ; JP : *ya moyen d'avoir un vrai pixel art de qualité, pas cette
 * merde ?* ; *ça, c'est des sprites*, en montrant une planche des NHL classiques). Les planches dessinées lettre par
 * lettre donnaient des chibis en boîte. Ici, comme les sprites précalculés des années 90 : un joueur en volumes (un
 * squelette, des membres, un casque, un bâton), posé image par image, vu de trois quarts du dessus et rastérisé en
 * pixels, les mêmes proportions dans chaque direction et chaque pose. Rien n'est repris d'un jeu : le modèle, les
 * poses et la palette sont écrits ici.
 *
 *   node scripts/sprites/rendu.mjs                    réécrit js/sprites.js
 *   node scripts/sprites/rendu.mjs --apercu x.png      la planche en image, pour la regarder (DIRS=S,E POSES=repos,tir GARDIEN=1)
 *
 * La projection est celle de la glace du jeu : le sol vu de haut, à plat (un mètre = quatorze pixels, la lame du bâton
 * quatorze pixels devant les patins), la hauteur qui monte droit vers le haut de l'image, raccourcie de HAUTEUR_VUE.
 * Chaque pixel est échantillonné 4 × 4 fois : la matière la plus présente le prend (le bâton, mince, compte triple), et
 * sa lumière (une seule, d'en haut à gauche) choisit son ton parmi trois, en aplats. Le contour se pose DEHORS, autour
 * de la silhouette (noir en bas et à droite, teinté de la matière du côté de la lumière), l'ombre est une ellipse sous
 * les patins. Les lettres sont celles de l'atelier (apercu.mjs).
 *
 * PLANCHE A : jambes dépliées, manches et bas rayés, casque dessiné au pixel sur le volume de la tête.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LARGEUR, HAUTEUR, ANCRE, verifier, apercu } from './apercu.mjs';
import { BATON, PROTEGE } from '../../js/physique.js';

const PX = 14;               // pixels par mètre (PIXEL de js/sur-glace.js)
const COS_JEU = Math.cos(0.45);   // la glace du jeu se tasse en long de ça (PLONGEE de js/sur-glace.js) : la lame y tombe où la rondelle est dessinée
const GROS = 1.3;            // le joueur grossi, comme dans les jeux de 16 bits (la glace reste à l'échelle) : la lame, à quatorze pixels, est à 14 / (PX · GROS) m du modèle
const EPAIS = 1.12;          // séparer les bras du tronc, garder le manche lisible
const TETE = 1.04;
const VERS_NOUS = { tangage: 0.21, mains: 0.09 };   // de face (vers le bas de l'écran), le torse se redresse d'autant (rad) et les mains descendent d'autant (m) : sinon la tête, les bras et le manche cachent le chandail
const HAUTEUR_VUE = 0.88;     // la hauteur, raccourcie par la vue de trois quarts
const PROFONDEUR = 0.72;     // et la profondeur du sol dans le sprite : sans elle, un joueur penché vers nous s'allonge comme un poteau
const SS = 4;                // échantillons par côté de pixel
const LUMIERE = norm([-0.7, -0.25, 0.65]);   // vers la lumière : en haut, à gauche, un peu vers nous

/* ---------- vecteurs ---------- */
function norm(v) { const n = Math.hypot(...v) || 1; return v.map(x => x / n); }
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const lerp = (a, b, t) => add(a, mul(sub(b, a), t));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/* Une rotation : trois axes (colonnes). */
const rotX = t => [[1, 0, 0], [0, Math.cos(t), -Math.sin(t)], [0, Math.sin(t), Math.cos(t)]];   // tangage : le haut penche vers l'avant (+y)
const rotZ = t => [[Math.cos(t), Math.sin(t), 0], [-Math.sin(t), Math.cos(t), 0], [0, 0, 1]];   // lacet : +x tourne vers +y
const rotY = t => [[Math.cos(t), 0, -Math.sin(t)], [0, 1, 0], [Math.sin(t), 0, Math.cos(t)]];   // roulis
const app = (R, v) => add(add(mul(R[0], v[0]), mul(R[1], v[1])), mul(R[2], v[2]));
const comp = (A, B) => B.map(c => app(A, c));   // A ∘ B
const ID = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

/* Deux os (la cuisse et le tibia, le bras et l'avant-bras) : le joint du milieu, plié vers `pole`. */
function ik(a, t, l1, l2, pole) {
  let d = sub(t, a); let n = len(d);
  const u = mul(d, 1 / (n || 1));
  if (n >= (l1 + l2) * 0.995) return lerp(a, t, l1 / (l1 + l2));
  n = Math.max(n, Math.abs(l1 - l2) + 1e-3);
  const x = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const v = norm(sub(pole, mul(u, dot(pole, u))));
  return add(add(a, mul(u, x)), mul(v, h));
}

/* ---------- les volumes ---------- */
// cône arrondi d'un segment (rayons r1 → r2) ; la matière peut dépendre de t (0 en a, 1 en b)
function cone(a, b, r1, r2, mat) {
  const ba = sub(b, a), bb = dot(ba, ba) || 1e-9;
  r1 *= EPAIS; r2 *= EPAIS;
  return { axe: [a, b], rayon: Math.max(r1, r2), d(p) { const pa = sub(p, a); const h = clamp(dot(pa, ba) / bb, 0, 1); return [len(sub(pa, mul(ba, h))) - (r1 + (r2 - r1) * h), h]; }, mat };
}
// ellipsoïde de centre c, d'axes R (colonnes), de rayons r ; la matière lit le point local
function ellipsoide(c, R, r, mat) {
  r = r.map(x => x * EPAIS);
  const m = Math.min(...r);
  return { axe: [c], rayon: Math.max(...r), d(p) { const q = sub(p, c); const l = [dot(q, R[0]) / r[0], dot(q, R[1]) / r[1], dot(q, R[2]) / r[2]]; return [(Math.hypot(...l) - 1) * m, l]; }, mat };
}
/* Les matières : le ton clair, moyen, sombre (les lettres de l'atelier) et si elles sont minces (le bâton, la lame du patin). */
const MAT = {
  chandail: ['j', 'J', 'd'], bande: ['T', 'T', 'T'], passepoil: ['W', 'W', 'q'], casque: ['h', 'H', 'H'],
  peau: ['S', 'S', 's'], pantalon: ['p', 'P', 'P'], bas: ['W', 'W', 'q'], gant: ['p', 'P', 'K'], patin: ['p', 'K', 'K'],
  lame: ['W', 'q', 'K'], baton: ['B', 'B', 'B'], ruban: ['b', 'b', 'b'], jambiere: ['Q', 'Q', 'q'], masque: ['W', 'W', 'q'],
};
const MINCES = new Set(['baton', 'ruban', 'lame']);

/* ---------- le patineur, posé ---------- */
const DEFAUT = {
  hanche: [0, 0, 0.8], tangage: 0.45, lacet: 0, roulis: 0, tete: 0,   // le bassin, l'inclinaison du torse, sa torsion
  pieds: [[-0.17, 0.02, 0.12, -0.25], [0.17, -0.02, 0.12, -0.25]],    // gauche, droit : x, y, z (la cheville), le lacet du pied (négatif : la pointe vers l'extérieur)
  pommeau: [-0.1, 0.32, 0.92], talon: [0.1, 0.92, 0.04], bout: [-0.08, 1.0, 0.04],   // le bâton : le pommeau, le talon de la lame, son bout
  basDeLaMain: 0.42,   // où la main du bas tient le manche, de 0 (pommeau) à 1 (talon)
  libre: null, libreD: null,   // une main qui lâche le bâton : où elle va
  gardien: false, poleGenou: null,   // le gardien : ses jambières, sa mitaine, son bloqueur, son masque ; où plient ses genoux (le papillon)
};
/*
 * LA MAIN (le lot 5 ; le moteur la tient depuis le lot 3 : `BATON.cote`, `s.lat`). Les poses sont écrites pour un
 * droitier : la main gauche au pommeau, la droite plus bas, la lame posée à `BATON.cote` m à sa droite. Le gaucher est
 * le même corps en miroir (`miroir`) — rendu, pas retourné à l'écran : la lumière reste en haut à gauche.
 */
const mx = p => p && [-p[0], p[1], p[2]];
function miroir(P) {
  return {
    ...P, gaucher: true, hanche: mx(P.hanche), lacet: -P.lacet, roulis: -P.roulis, tete: -P.tete,
    pieds: [P.pieds[1], P.pieds[0]].map(([x, y, z, l]) => [-x, y, z, l]),
    pommeau: mx(P.pommeau), talon: mx(P.talon), bout: mx(P.bout), libre: mx(P.libreD), libreD: mx(P.libre),
  };
}
/* Un point de la glace écrit en mètres du jeu (x à sa droite, y devant) : où le modèle doit le poser pour que l'écran le
   montre où le jeu dessine la glace (quatorze pixels par mètre, tassés en long de COS_JEU), dans la direction `face`. */
function auSol(p, face) {
  const f = [Math.cos(face), -Math.sin(face)], r = [f[1], -f[0]];
  const wx = (p[0] * r[0] + p[1] * f[0]) * 14 / (PX * GROS), wy = (p[0] * r[1] + p[1] * f[1]) * 14 * COS_JEU / (PX * GROS * PROFONDEUR);
  return [wx * r[0] + wy * r[1], wx * f[0] + wy * f[1], p[2]];
}
function modele(pose, face = 0, main = 1) {
  let P = { ...DEFAUT, ...pose };
  const N = !P.gardien;
  if (N) {
    const vers = Math.max(0, Math.sin(face)), bas = p => (p[2] > 0.5 && p[2] < 1.1 ? [p[0], p[1], p[2] - VERS_NOUS.mains * vers] : p);
    P.tangage = Math.max(Math.min(P.tangage, 0.15), P.tangage - VERS_NOUS.tangage * vers);
    P.pommeau = bas(P.pommeau);
  }
  // la lame posée sur la glace est écrite à un mètre devant, au milieu : la main la met de son côté (la protection, elle,
  // écrit déjà le sien), puis elle est ramenée où le jeu dessine la rondelle
  if (!P.gardien && P.talon[2] < 0.1) {
    if (!P.protege) { P.talon = [P.talon[0] + BATON.cote, P.talon[1], P.talon[2]]; P.bout = [P.bout[0] + BATON.cote, P.bout[1], P.bout[2]]; }
    if (main < 0) P = miroir(P);
    P.talon = auSol(P.talon, face); P.bout = auSol(P.bout, face);
  } else if (!P.gardien && main < 0) P = miroir(P);
  const parts = [];
  let groupe = '';
  const pousser = parts.push.bind(parts);
  parts.push = p => pousser({ ...p, groupe });
  const hanche = P.hanche;
  const Rb = rotZ(P.lacet * 0.4);                      // le bassin suit un peu la torsion
  const Rt = comp(rotZ(P.lacet), comp(rotX(P.tangage), rotY(P.roulis)));
  const haut = v => add(hanche, app(Rt, v));
  // le bassin et le pantalon
  groupe = 'bassin';
  parts.push(ellipsoide(add(hanche, [0, 0, -0.03]), Rb, [0.195, 0.145, 0.135], () => 'pantalon'));
  groupe = 'torse';
  // le torse : le chevron et le passepoil
  const centre = haut([0, 0, 0.28]);
  const plastron = P.gardien ? 1.15 : 1;
  parts.push(ellipsoide(centre, Rt, [0.215 * plastron, 0.145 * plastron, 0.30], l => {
    const z = l[2] * 0.27;
    // Le chevron descend au centre de la poitrine.
    const rang = z - 0.015 - Math.abs(l[0]) * 0.09;
    if (rang > 0 && rang < 0.1) return 'bande';
    if (rang > -0.055 && rang <= 0) return 'passepoil';
    return 'chandail';
  }));
  // Taille ajustée et épaulières en pente, en continuité avec la cage thoracique.
  parts.push(cone(haut([0, 0, 0.06]), haut([0, 0, 0.19]), 0.155, 0.15,
    (_, t) => t < 0.35 ? 'bande' : 'chandail'));
  const le = N ? 0.253 : 0.295, epG = haut([-le, 0, 0.47]), epD = haut([le, 0, 0.47]);
  for (const e of [epG, epD]) {
    parts.push(cone(haut([0, 0, 0.425]), e, 0.139, 0.095, () => 'chandail'));
  }
  groupe = 'tete';
  // la tête : le casque, la visière, le visage
  const cou = haut([0, 0.065, 0.59]);
  const Rh = comp(rotZ(P.lacet * 0.7 + P.tete), rotX(P.tangage * 0.25));
  const tete = add(cou, app(Rh, [0, 0.06, N ? 0.115 : 0.12]));
  parts.push(cone(haut([0, 0, 0.49]), tete, 0.085, 0.068, () => 'pantalon'));
  const gt = N ? TETE : 1.3;
  parts.push(ellipsoide(tete, Rh, [0.105 * gt, 0.12 * gt, 0.12 * gt], l => {
    if (l[1] > 0.32 && l[2] < 0.44) {
      if (N) return l[2] > 0.17 ? 'patin' : 'peau';
      return l[2] > -0.12 && Math.abs(l[0]) < 0.68 ? 'patin' : 'masque';
    }
    if (l[2] > 0.64 && l[0] < -0.22 && l[1] > 0) return 'passepoil';
    return 'casque';
  }));
  // les jambes
  const pieds = P.pieds.map(([x, y, z, lacet], i) => {
    groupe = `jambe${i}`;
    const hip = add(hanche, app(Rb, [i ? 0.114 : -0.114, 0, -0.06]));
    const cheville = [x, y, z];
    const avant = [Math.sin(lacet) * (i ? -1 : 1), Math.cos(lacet), 0];
    const pole = P.poleGenou ? [P.poleGenou[0] * (i ? 1 : -1), P.poleGenou[1], P.poleGenou[2]] : add(mul(avant, 1), [i ? 0.25 : -0.25, 0, 0.2]);
    const genou = ik(hip, cheville, 0.439, 0.434, pole);
    parts.push(cone(hip, genou, 0.105, 0.082, (_, t) => (t < 0.72 ? 'pantalon' : 'chandail')));
    if (P.gardien) {   // la jambière : du dessus du genou à la bottine, large et plate devant
      const haut = lerp(genou, hip, 0.3), bas = add(cheville, [0, 0, -0.04]);
      parts.push(cone(add(haut, mul(avant, 0.04)), add(bas, mul(avant, 0.06)), 0.155, 0.145, (_, t) => (t > 0.58 && t < 0.73 ? 'bande' : 'jambiere')));
    } else parts.push(cone(genou, cheville, 0.087, 0.052, (_, t) => t > 0.28 && t < 0.49 ? 'bande' : 'bas'));
    // le patin : la bottine et sa lame
    const Rp = rotZ(-lacet * (i ? -1 : 1));
    const fx = app(Rp, [0, 1, 0]);
    parts.push(ellipsoide(add(cheville, add(mul(fx, 0.03), [0, 0, -0.05])), comp(Rp, ID), [0.061, 0.165, 0.063], () => 'patin'));
    parts.push(cone(add(cheville, add(mul(fx, -0.13), [0, 0, -0.11])), add(cheville, add(mul(fx, 0.185), [0, 0, -0.11])), 0.019, 0.019, () => 'lame'));
    return cheville;
  });
  // le bâton : le manche, la lame au ruban
  groupe = 'baton';
  const { pommeau, talon, bout } = P;
  if (P.gardien) {   // la palette large du bâton de gardien
    parts.push(cone(pommeau, talon, 0.034, 0.048, () => 'baton'));
    parts.push(cone(talon, bout, 0.032, 0.03, () => 'ruban'));
  } else {
    parts.push(cone(pommeau, talon, 0.028, 0.026, () => 'baton'));
    parts.push(cone(talon, bout, 0.03, 0.03, () => 'ruban'));
  }
  // les bras : la main du haut au pommeau, celle du bas plus bas sur le manche
  const mainHaut = add(pommeau, mul(norm(sub(talon, pommeau)), 0.06)), mainBas = lerp(pommeau, talon, P.basDeLaMain);
  const mainG = P.libre || (P.gaucher ? mainBas : mainHaut);   // le gaucher tient le pommeau de la droite
  const mainD = P.libreD || (P.gaucher ? mainHaut : mainBas);
  for (const [ep, main, cote] of [[epG, mainG, -1], [epD, mainD, 1]]) {
    groupe = `bras${cote}`;
    const coude = ik(ep, main, 0.312, 0.281, add(app(Rt, [cote * 1.1, -0.44, -0.18]), [0, 0, -0.2]));
    parts.push(cone(ep, coude, 0.085, 0.068, () => 'chandail'));
    parts.push(cone(coude, main, 0.076, 0.065, (_, t) => t < 0.22 ? 'bande' : t < 0.44 ? 'passepoil' : 'chandail'));
    if (!P.gardien) parts.push(ellipsoide(main, Rt, [0.087, 0.1, 0.096], () => 'gant'));
    else if (cote < 0) parts.push(ellipsoide(main, Rt, [0.17, 0.105, 0.16], l => l[1] > 0.65 ? 'pantalon' : 'jambiere'));        // la mitaine
    else parts.push(ellipsoide(add(main, app(Rt, [0.05, 0, 0])), Rt, [0.095, 0.15, 0.18], () => 'jambiere'));   // le bloqueur
  }
  return { parts, J: { hanche, chevilles: pieds } };
}

/* ---------- les poses ---------- */
/*
 * LA FOULÉE, en continu (1er nov. 2026 ; JP : *boucle d'animation laide as fuck*). Une seule fonction de la phase
 * (0 à 1, la même que `s.foulee` du moteur) donne chaque image : une jambe pousse en s'ouvrant loin de côté et vers
 * l'arrière pendant que l'autre glisse sous le corps, puis elle se lève et revient sous lui, et c'est l'autre qui pousse.
 * Le bassin passe au-dessus de la jambe qui glisse, descend au coup de patin, les épaules tournent un peu contre les
 * hanches, la lame du bâton balance. Huit images tirées de la même courbe : la boucle se referme sans saut.
 */
const doux = t => t * t * (3 - 2 * t);
const entre = (a, b, t) => a + (b - a) * t;
function jambeDeFoulee(cote, p) {   // p = 0 : la jambe au bout de sa poussée ; de 0 à ½ elle revient en l'air, de ½ à 1 elle pousse
  const dessous = [cote * 0.125, 0.141, 0.12], tendue = [cote * 0.656, -0.335, 0.12];
  if (p < 0.5) {
    const r = doux(p / 0.5), q = lerp(tendue, dessous, r);
    return [q[0] - cote * 0.084 * Math.sin(2 * Math.PI * p), q[1], 0.12 + 0.132 * Math.sin(Math.PI * p / 0.5), entre(-0.85, -0.15, r)];
  }
  const e = (p - 0.5) / 0.5, q = lerp(dessous, tendue, e * (0.6 + 0.4 * e));
  return [q[0], q[1], 0.12, entre(-0.15, -0.85, e)];
}
const IMAGES_DE_FOULEE = 8;
function foulee(theta) {
  theta -= 0.55 * Math.sin(4 * Math.PI * theta) / (4 * Math.PI);   // la courbe s'attarde au coup de patin (les extrêmes tenus) et file entre deux
  const c = Math.cos(2 * Math.PI * theta), c2 = Math.cos(4 * Math.PI * theta);
  return {
    hanche: [-0.078 * c, -0.035, 0.727 - 0.047 * c2], tangage: 0.69, lacet: 0.22 * c, roulis: -0.095 * c,
    pieds: [jambeDeFoulee(-1, (theta + 0.5) % 1), jambeDeFoulee(1, theta)],
    pommeau: [-0.235 + 0.085 * c, 0.46, 0.91 + 0.035 * c], talon: [0.06 + 0.1 * c, 0.95, 0.04], bout: [-0.12 + 0.1 * c, 1.0, 0.04],
  };
}
const FOULEES = Object.fromEntries(Array.from({ length: IMAGES_DE_FOULEE }, (_, k) => [`patin${k + 1}`, foulee(k / IMAGES_DE_FOULEE)]));
// couché à plat : les bras ouverts, les jambes écartées ; le bâton lâché sur la glace à côté (ses points sont déjà ceux de la glace)
const CHUTE = { hanche: [0, 0, 0.82], tangage: 0.05, pieds: [[-0.3, 0.05, 0.12, 0.3], [0.25, 0.1, 0.16, -0.3]], libre: [-0.5, 0.2, 1.3], libreD: [0.5, 0.2, 1.3], pommeau: [0.42, -0.35, 0.03], talon: [0.62, 0.62, 0.03], bout: [0.5, 0.72, 0.03] };
const POSES = {
  repos: {},
  ...FOULEES,
  // la glisse : les deux lames sur la glace, l'une devant l'autre, les genoux pliés, le bâton qui traîne
  glisse: { hanche: [0, -0.035, 0.72], tangage: 0.66, pieds: [[-0.2, 0.185, 0.12, -0.06], [0.24, -0.155, 0.12, -0.25]], pommeau: [-0.23, 0.45, 0.9], talon: [0.08, 0.95, 0.04], bout: [-0.1, 1.0, 0.04] },
  // l'arrêt hockey : les hanches tournées, les deux lames en travers, le corps qui se retient en arrière
  freinage: { hanche: [0.04, 0, 0.64], tangage: 0.05, lacet: 0.55, roulis: -0.2, pieds: [[-0.12, 0.22, 0.11, Math.PI / 2], [0.16, -0.18, 0.11, -Math.PI / 2]], pommeau: [-0.15, 0.35, 0.8], talon: [0.0, 0.92, 0.04], bout: [-0.18, 0.98, 0.04] },
  // le virage à vitesse : le corps couché dans la courbe, les lames dehors sur leurs carres
  virageG: { hanche: [-0.08, 0.04, 0.72], tangage: 0.55, lacet: -0.15, roulis: -0.42, pieds: [[0.0, 0.18, 0.12, 0.2], [0.34, -0.14, 0.12, 0.05]], pommeau: [-0.18, 0.42, 0.84], talon: [-0.1, 0.94, 0.04], bout: [-0.28, 0.98, 0.04] },
  virageD: { hanche: [0.08, 0.04, 0.72], tangage: 0.55, lacet: 0.15, roulis: 0.42, pieds: [[-0.34, -0.14, 0.12, 0.05], [0.0, 0.18, 0.12, 0.2]], pommeau: [-0.05, 0.42, 0.84], talon: [0.16, 0.94, 0.04], bout: [-0.02, 1.0, 0.04] },
  // le lancer frappé qui se charge : le bâton haut derrière l'épaule droite, les genoux pliés, le regard devant
  charge: { hanche: [0, -0.02, 0.72], tangage: 0.35, lacet: -0.55, tete: 0.5, pieds: [[-0.3, 0.12, 0.12, 0.5], [0.3, -0.1, 0.12, -0.3]], pommeau: [0.0, 0.25, 0.98], talon: [0.5, -0.35, 1.55], bout: [0.62, -0.28, 1.66], basDeLaMain: 0.3 },
  // le fouetté : le bâton loin devant, en l'air, la jambe droite tendue derrière
  tir: { hanche: [-0.05, 0.08, 0.72], tangage: 0.65, lacet: 0.45, tete: -0.3, pieds: [[-0.15, 0.25, 0.12, 0.2], [0.32, -0.42, 0.18, -0.6]], pommeau: [-0.32, 0.28, 0.95], talon: [-0.02, 1.12, 0.55], bout: [-0.16, 1.2, 0.6], basDeLaMain: 0.38 },
  // la passe : le balayage court, le bâton sur la glace devant, les bras tendus
  passe: { hanche: [0, 0.03, 0.76], tangage: 0.55, lacet: 0.3, tete: -0.2, pieds: [[-0.22, 0.08, 0.12, 0.3], [0.22, -0.06, 0.12, -0.3]], pommeau: [-0.2, 0.42, 0.82], talon: [-0.12, 1.02, 0.04], bout: [-0.3, 0.98, 0.04], basDeLaMain: 0.45 },
  // protéger la rondelle (le lot 3, `PROTEGE` de js/physique.js) : bas sur ses patins, le dos rond, la lame loin de
  // côté, là où le moteur tient la rondelle (`PROTEGE.cote` m de côté, `PROTEGE.avant` m devant)
  protege: { protege: true, hanche: [0.06, 0, 0.68], tangage: 0.75, lacet: 0.45, roulis: 0.15, tete: -0.2, pieds: [[-0.28, 0.06, 0.12, -0.35], [0.26, -0.1, 0.12, -0.45]], pommeau: [0.1, 0.32, 0.8], talon: [PROTEGE.cote - 0.12, PROTEGE.avant - 0.06, 0.04], bout: [PROTEGE.cote + 0.1, PROTEGE.avant + 0.06, 0.04], basDeLaMain: 0.4 },
  // la mise en échec : l'épaule gauche devant, le tronc couché, les bras repliés, le bâton bas
  echec: { hanche: [0, 0.05, 0.7], tangage: 0.95, lacet: 0.6, roulis: 0.1, tete: -0.5, pieds: [[-0.2, 0.25, 0.12, 0.4], [0.32, -0.35, 0.12, -0.5]], pommeau: [0.12, 0.45, 0.62], talon: [0.32, 0.95, 0.04], bout: [0.18, 1.02, 0.04], basDeLaMain: 0.3 },
};

/* Le gardien : accroupi en garde, la mitaine ouverte à gauche, le bâton à plat devant les jambières, tenu au bloqueur. */
const GARDE = { gardien: true, hanche: [0, -0.07, 0.59], tangage: 0.36, pieds: [[-0.45, 0.06, 0.12, 0.35], [0.45, 0.06, 0.12, -0.35]], poleGenou: [-0.5, 1, 0], libre: [-0.54, 0.41, 0.83], pommeau: [0.455, 0.34, 0.68], talon: [0.08, 0.62, 0.03], bout: [-0.18, 0.64, 0.03], basDeLaMain: 0.05 };
const POSES_GARDIEN = {
  garde: GARDE,
  // le papillon : les genoux sur la glace, les jambières à plat de chaque côté
  papillon: { ...GARDE, hanche: [0, 0.05, 0.42], tangage: 0.15, pieds: [[-0.725, -0.14, 0.09, 1.2], [0.725, -0.14, 0.09, -1.2]], poleGenou: [-0.2, 1, -0.8], libre: [-0.5, 0.35, 0.72], pommeau: [0.32, 0.36, 0.5], talon: [0.1, 0.62, 0.03], bout: [-0.18, 0.64, 0.03] },
  // la mitaine levée, haute à gauche
  mitaine: { ...GARDE, roulis: -0.15, libre: [-0.55, 0.3, 1.35] },
  // le bloqueur sorti à droite, le bâton qui suit
  bloqueur: { ...GARDE, roulis: 0.15, pommeau: [0.62, 0.25, 0.85], talon: [0.48, 0.62, 0.03], bout: [0.22, 0.66, 0.03] },
};

/* ---------- le rendu ---------- */
const SEUILS = [0.78, 0.4];   // la lumière qui fait le ton clair, et sous laquelle on passe au sombre
const transposee = M => [[M[0][0], M[1][0], M[2][0]], [M[0][1], M[1][1], M[2][1]], [M[0][2], M[1][2], M[2][2]]];
function scene(pose, face, couche, main) {
  const { parts, J } = modele(pose, face, main);
  // le corps vers le monde : `face` est l'angle à l'écran (0 = droite, sens horaire), le monde a y vers le HAUT de l'écran
  const f = [Math.cos(face), -Math.sin(face), 0], r = [f[1], -f[0], 0];
  const versCorps = transposee([r, f, [0, 0, 1]]);
  // couché : le corps basculé vers l'avant, à plat, reculé pour que l'ancre tombe au milieu ; le bâton, lui, est déjà posé sur la glace
  const bascule = transposee(rotX(Math.PI / 2 - 0.1)), recul = [0, -0.72, 0.15];
  const sc = parts.map(p => ({
    ...p,
    d(q) {
      let loc = app(versCorps, q);
      if (couche && p.groupe !== 'baton') loc = app(bascule, sub(loc, recul));
      return p.d(loc);
    },
  }));
  sc.J = J; sc.versMonde = l => add(add(mul(r, l[0]), mul(f, l[1])), [0, 0, l[2]]);
  return sc;
}
/* Un point du monde à l'image : la colonne, la ligne, et sa profondeur le long du regard. */
const aLImage = q => [ANCRE[0] + 0.5 + q[0] * PX * GROS, ANCRE[1] + 0.5 - (PROFONDEUR * q[1] + HAUTEUR_VUE * q[2]) * PX * GROS, dot(q, RAYON)];
/*
 * LA FIN D'UNE IMAGE : les tons isolés rangés, le trait qui sépare deux membres, le contour posé DEHORS (il ne
 * mange pas un membre de deux pixels) — noir au bord bas et droit, teinté de la matière au bord éclairé (`c`) —, le manche
 * souligné (`E`), l'ombre en ellipse pleine sous les patins. Le trait entre deux membres du chandail est une lettre à part
 * (`i`) : le jeu le fonce sur un chandail clair et l'éclaircit sur un chandail foncé, où un trait sombre se perdrait.
 */
const CONTOUR = { chandail: 'c', bande: 'c', bas: 'c' };
const FINS = new Set(['baton', 'ruban']);
// À cette échelle, un reflet ou la grille disparaîtrait en tournant. Les placer à la main
// sur le casque projeté. Un seul profil par paire de vues, sans inverser le bâton.
// De profil, la visière dépasse. De trois quarts arrière, une seule joue
// reste visible. De dos, la bande centrale suit l'axe du chandail.
const CASQUES = [
  ['..kkkkk.', '.kHhhHHk', '.kHHHHHk', '.kHPPkkk', '.kHPsSSk', '..kksSk.', '....kk..'],
  ['..kkkk..', '.khhHHk.', '.kHHHHk.', '.kHHkkkk', '.kHksSSk', '..kssSk.', '...kkk..'],
  ['..kkkk..', '.khhHHk.', '.kHHHHk.', '.kkkkkk.', '.ksSSSk.', '..kssk..', '...kk...'],
  ['..kkkk..', '.khhHHk.', '.kHHHHk.', '.kHHHPkk', '.kPPPkSk', '..kkksk.', '....kk..'],
  ['..kkkk..', '.kHhhHk.', '.kHHHHk.', '.kHHHHk.', '.kPWWPk.', '..kkkk..'],
];
const MASQUES = [
  ['..kkkkk.', '.khhHHHk', '.kHHHWWk', '.kHHWkkk', '.kHHWkWk', '..kWqWWk', '...kkkk.'],
  ['..kkkk..', '.khhHHk.', '.kHHWWk.', '.kHWkkk.', '.kHWkWk.', '..kWqWk.', '...kkk..'],
  ['..kkkk..', '.khhHHk.', '.kHWWHk.', '.kWkkWk.', '.kWkkWk.', '..kWWk..', '...kk...'],
  ['..kkkk..', '.khhHHk.', '.kHHHHk.', '.kHHHWkk', '.kPPPkWk', '..kkkWk.', '....kk..'],
  CASQUES[4],
];
function poserCasque(sortie, x0, y0, face, gardien) {
  const vue = Math.sin(face);
  const profil = vue < -0.9 ? 4 : vue < -0.5 ? 3 : vue > 0.9 ? 2 : vue > 0.5 ? 1 : 0;
  const motif = (gardien ? MASQUES : CASQUES)[profil];
  const gauche = Math.cos(face) < -0.1;
  motif.forEach((ligne, y) => [...ligne].forEach((ch, x) => {
    const u = x0 - 1 + (gauche ? ligne.length - 1 - x : x), v = y0 + y;
    if (ch !== '.' && u >= 0 && u < LARGEUR && v >= 0 && v < HAUTEUR) sortie[v * LARGEUR + u] = ch;
  }));
}
function casque(sortie, lettres, face, gardien) {
  const tete = [];
  lettres.forEach((c, i) => { if (c?.groupe === 'tete') tete.push(i); });
  if (!tete.length) return;
  const centre = f => Math.round(tete.reduce((s, i) => s + f(i), 0) / tete.length);
  const x0 = centre(i => i % LARGEUR) - 3, y0 = centre(i => Math.floor(i / LARGEUR)) - 3;
  poserCasque(sortie, x0, y0, face, gardien);
}
function finir(lettres, prof, sol, face, gardien, couche) {
  const dans = (x, y) => x >= 0 && y >= 0 && x < LARGEUR && y < HAUTEUR;
  const at = (x, y) => (dans(x, y) ? lettres[y * LARGEUR + x] : null);
  const corps = c => c && c.mat && !FINS.has(c.mat);
  const V4 = [[0, -1], [-1, 0], [1, 0], [0, 1]];
  for (let y = 0; y < HAUTEUR; y++) for (let x = 0; x < LARGEUR; x++) {
    const c = at(x, y); if (!corps(c)) continue;
    const vs = V4.map(([dx, dy]) => at(x + dx, y + dy)).filter(v => v && v.mat === c.mat);
    if (vs.length >= 2 && !vs.some(v => v.ton === c.ton)) { const n = [0, 0, 0]; vs.forEach(v => n[v.ton]++); c.ton = n.indexOf(Math.max(...n)); c.l = MAT[c.mat][c.ton]; }
  }
  const sortie = lettres.map(c => (c && c.mat ? c.l : '.'));
  for (let y = 0; y < HAUTEUR; y++) for (let x = 0; x < LARGEUR; x++) {
    const i = y * LARGEUR + x, c = lettres[i];
    if (corps(c)) {
      const loin = V4.some(([dx, dy]) => { const v = at(x + dx, y + dy); return corps(v) && v.groupe !== c.groupe && prof[(y + dy) * LARGEUR + x + dx] < prof[i] - 0.04; });
      if (loin) sortie[i] = CONTOUR[c.mat] ? 'i' : 'k';
    } else if (!c || !c.mat) {
      const h = at(x, y - 1), g = at(x - 1, y), b = at(x, y + 1), d = at(x + 1, y);
      if (corps(h) || corps(g)) sortie[i] = 'k';
      else if (corps(b) || corps(d)) sortie[i] = CONTOUR[(corps(b) ? b : d).mat] || 'k';
    }
  }
  for (let y = 0; y < HAUTEUR - 1; y++) for (let x = 0; x < LARGEUR; x++) {   // le manche : son trait sombre dessous
    const c = at(x, y);
    if (c && c.mat === 'baton' && sortie[(y + 1) * LARGEUR + x] === '.') sortie[(y + 1) * LARGEUR + x] = 'E';
  }
  const [ox, oy] = sol, rx = 6.6, ry = Math.max(2.6, 6.6 * PROFONDEUR * 0.62);
  for (let y = 0; y < HAUTEUR; y++) for (let x = 0; x < LARGEUR; x++) {
    if (sortie[y * LARGEUR + x] === '.' && ((x + 0.5 - ox) / rx) ** 2 + ((y + 0.5 - oy) / ry) ** 2 <= 1) sortie[y * LARGEUR + x] = 'o';
  }
  if (!couche) casque(sortie, lettres, face, gardien);
  const lignes = [];
  for (let y = 0; y < HAUTEUR; y++) lignes.push(sortie.slice(y * LARGEUR, (y + 1) * LARGEUR).join(''));
  return lignes;
}
/* Où tombe l'ombre : sous les patins et le bassin, sur la glace. */
function solDe(sc) {
  const { J } = sc, ps = [...J.chevilles, J.hanche].map(p => aLImage(sc.versMonde([p[0], p[1], 0])));
  return [(ps[0][0] + ps[1][0] + ps[2][0]) / 3 + 0.8, (ps[0][1] + ps[1][1] + ps[2][1]) / 3 + 0.8];
}
function sdf(parts, q) {
  let best = 1e9, bp = null, info = null;
  for (const p of parts) { const [d, i] = p.d(q); if (d < best) { best = d; bp = p; info = i; } }
  return [best, bp, info];
}
function normale(parts, q) {
  const e = 0.004;
  const f = v => sdf(parts, v)[0];
  return norm([f(add(q, [e, 0, 0])) - f(sub(q, [e, 0, 0])), f(add(q, [0, e, 0])) - f(sub(q, [0, e, 0])), f(add(q, [0, 0, e])) - f(sub(q, [0, 0, e]))]);
}
const RAYON = norm([0, HAUTEUR_VUE, -PROFONDEUR]);
function lancer(parts, o, dir, maxT) {
  let t = 0;
  for (let i = 0; i < 120 && t < maxT; i++) {
    const q = add(o, mul(dir, t));
    const [d, p, info] = sdf(parts, q);
    if (d < 0.002) return { q, p, info, t };
    t += Math.max(d * 0.8, 0.003);
  }
  return null;
}
function image(pose, face, couche = false, main = 1) {
  const parts = scene(pose, face, couche, main);
  // Un cadre conservateur autour de chaque segment projeté élimine le vide.
  // Pour la chute, les membres basculent dans un repère différent.
  const cadres = parts.map(p => {
    const points = p.axe.map(v => aLImage(parts.versMonde(v)));
    const marge = p.rayon * PX * GROS * Math.max(1, Math.hypot(PROFONDEUR, HAUTEUR_VUE)) + 1;
    const xs = points.map(v => v[0]), ys = points.map(v => v[1]);
    return [Math.min(...xs) - marge, Math.max(...xs) + marge, Math.min(...ys) - marge, Math.max(...ys) + marge];
  });
  const cases = [];
  for (let py = 0; py < HAUTEUR; py++) for (let px = 0; px < LARGEUR; px++) {
    const visibles = couche ? parts : parts.filter((_, i) => {
      const [g, d, h, b] = cadres[i];
      return px >= g && px <= d && py >= h && py <= b;
    });
    const echant = [];
    if (!visibles.length) { cases.push(echant); continue; }
    for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
      const X = (px + (sx + 0.5) / SS - (ANCRE[0] + 0.5)) / (PX * GROS);
      const Q = ((ANCRE[1] + 0.5) - (py + (sy + 0.5) / SS)) / (PX * GROS);   // PROFONDEUR · y + HAUTEUR_VUE · z
      const z0 = 2.3;
      const o = [X, (Q - HAUTEUR_VUE * z0) / PROFONDEUR, z0];
      const tGlace = z0 / -RAYON[2];
      const h = lancer(visibles, o, RAYON, tGlace);
      if (h) {
        const mat = h.p.mat(h.info, h.info);
        const n = normale(visibles, h.q);
        const lum = 0.2 + 0.8 * Math.max(0, dot(n, LUMIERE));
        echant.push({ mat, lum, t: h.t, groupe: h.p.groupe });
      }
    }
    cases.push(echant);
  }
  // la matière de chaque pixel
  const lettres = [], prof = [];
  for (let i = 0; i < cases.length; i++) {
    const echant = cases[i];
    const compte = {};
    for (const e of echant) compte[e.mat] = (compte[e.mat] || 0) + (MINCES.has(e.mat) ? 3 : 1);
    let mat = null, max = 0;
    for (const [m, c] of Object.entries(compte)) if (c > max) { max = c; mat = m; }
    const plein = echant.length >= SS * SS * 0.45 || (mat && MINCES.has(mat) && echant.filter(e => e.mat === mat).length >= 3);
    if (plein) {
      const es = echant.filter(e => e.mat === mat);
      const lum = es.reduce((s, e) => s + e.lum, 0) / es.length;
      const ton = lum > SEUILS[0] ? 0 : lum > SEUILS[1] ? 1 : 2;
      const gc = {}; for (const e of es) gc[e.groupe] = (gc[e.groupe] || 0) + 1;
      lettres.push({ mat, ton, l: MAT[mat][ton], groupe: Object.entries(gc).sort((a, b) => b[1] - a[1])[0][0] });
      prof.push(es.reduce((s, e) => s + e.t, 0) / es.length);
    } else { lettres.push(null); prof.push(Infinity); }
  }
  return finir(lettres, prof, solDe(parts), face, pose.gardien, couche);
}

/* Les directions de l'écran, dans l'ordre de js/sur-glace.js (0 = vers la droite, puis dans le sens horaire) : huit pour
   le patineur, toutes rendues, pour le gaucher et pour le droitier (pas de miroir à l'écran), huit pour le gardien. */
const HUIT = ['E', 'SE', 'S', 'SO', 'O', 'NO', 'N', 'NE'];
const angleDe = dir => HUIT.indexOf(dir) * Math.PI / 4;
function planche({ directions = HUIT, poses = [...Object.keys(POSES), 'chute'], main = -1 } = {}) {
  return Object.fromEntries(directions.map(dir => [dir, Object.fromEntries(poses.map(p => [p, p === 'chute' ? image(CHUTE, angleDe(dir), true, main) : image(POSES[p], angleDe(dir), false, main)]))]));
}
function plancheGardien({ directions = HUIT, poses = Object.keys(POSES_GARDIEN) } = {}) {
  return Object.fromEntries(directions.map(dir => [dir, Object.fromEntries(poses.map(p => [p, image(POSES_GARDIEN[p], angleDe(dir))]))]));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const ici = path.dirname(fileURLToPath(import.meta.url));
  const [, , mode, sortieApercu] = process.argv;
  const liste = v => (process.env[v] ? process.env[v].split(',') : undefined);
  if (mode === '--apercu') {   // node scripts/sprites/rendu.mjs --apercu <png> ; DIRS=S,E POSES=repos,tir GARDIEN=1 pour en voir moins
    const P = process.env.GARDIEN ? plancheGardien({ directions: liste('DIRS'), poses: liste('POSES') }) : planche({ directions: liste('DIRS'), poses: liste('POSES'), main: process.env.MAIN === 'D' ? 1 : -1 });
    if (process.env.LETTRES) fs.writeFileSync(process.env.LETTRES, JSON.stringify(P));   // la planche en lettres, pour une planche comparée
    apercu(P, sortieApercu, Number(process.env.ECHELLE || 5));
    console.log(sortieApercu);
  } else {
    // le droitier sans la chute ni l'épaule (sans la rondelle, la main ne s'y lit pas) : le jeu prend alors celles du gaucher
    const patineurs = planche(), droitiers = planche({ main: 1, poses: Object.keys(POSES).filter(p => p !== 'echec') }), gardiens = plancheGardien();
    const erreurs = [...verifier(patineurs), ...verifier(droitiers), ...verifier(gardiens)];
    if (erreurs.length) { console.error(erreurs.join('\n')); process.exit(1); }
    // chaque ligne perd ses points de fin (le vide), et une suite de points au milieu s'écrit par son nombre (« 12 » pour
    // douze) : le fichier fond des deux tiers, le jeu les déplie (`deplier`, js/sur-glace.js)
    const court = P => Object.fromEntries(Object.entries(P).map(([d, poses]) => [d, Object.fromEntries(Object.entries(poses).map(([p, l]) => [p, l.map(x => x.replace(/\.+$/, '').replace(/\.{2,}/g, m => m.length))]))]));
    const bloc = obj => JSON.stringify(court(obj), null, 0).replace(/\],"/g, '],\n  "').replace(/^\{/, '{\n  ').replace(/\}$/, '\n}');
    const cible = mode || path.join(ici, '..', '..', 'js', 'sprites.js');
    fs.writeFileSync(cible, `/**
 * LES SPRITES DE SUR GLACE (1er nov. 2026 ; JP : *ya moyen d'avoir un vrai pixel art de qualité ?* ; *ça, c'est des
 * sprites*). Écrit par scripts/sprites/rendu.mjs, qui rastérise un joueur en volumes posé image par image : ne pas
 * éditer à la main. Chaque image fait ${LARGEUR} colonnes sur ${HAUTEUR} lignes (le vide de fin de ligne retiré, une suite de vides écrite par son nombre), les patins à l'ancre (${ANCRE[0]}, ${ANCRE[1]}), la lame du bâton
 * quatorze pixels devant ; une lettre par matière, teinte aux couleurs du club par js/sur-glace.js : k contour · J j d
 * chandail · c son contour éclairé · i le trait entre deux de ses membres · T bande · W masque · S s peau · H h casque ·
 * P p pantalon et gants · K patin · B manche · E son trait · b ruban · Q q jambières · o l'ombre, en ellipse ; « . » vide. Le patineur en huit directions (${HUIT.join(', ')}), la lame du
 * côté de sa main : PATINEURS tient le gaucher (la lame à sa gauche), DROITIERS le droitier (sans
 * la chute ni l'épaule : celles du gaucher servent) ; le gardien en huit
 * (${HUIT.join(', ')}), toutes rendues.
 */
export const LARGEUR = ${LARGEUR}, HAUTEUR = ${HAUTEUR}, ANCRE = [${ANCRE[0]}, ${ANCRE[1]}];
export const PATINEURS = ${bloc(patineurs)};
export const DROITIERS = ${bloc(droitiers)};
export const GARDIENS = ${bloc(gardiens)};
`);
    console.log(`${cible} : patineur ${Object.keys(patineurs).length} × ${Object.keys(patineurs.E).length}, gardien ${Object.keys(gardiens).length} × ${Object.keys(gardiens.E).length}`);
  }
}
