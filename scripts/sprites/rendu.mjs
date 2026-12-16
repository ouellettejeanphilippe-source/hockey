/*
 * LE RENDU DES SPRITES DE SUR GLACE (1er nov. 2026 ; JP : *ya moyen d'avoir un vrai pixel art de qualité, pas cette
 * merde ?* ; *ça, c'est des sprites*, en montrant une planche des NHL classiques). Les planches dessinées lettre par
 * lettre donnaient des chibis en boîte. Ici, comme les sprites précalculés des années 90 : un joueur en volumes (un
 * squelette, des membres, un casque, un bâton), posé image par image, vu de trois quarts du dessus et rastérisé en
 * pixels, les mêmes proportions dans chaque direction et chaque pose. Rien n'est repris d'un jeu : le modèle, les
 * poses et la palette sont écrits ici.
 *
 *   node scripts/sprites/rendu.mjs                    réécrit js/sprites.js (une minute et demie)
 *   node scripts/sprites/rendu.mjs --apercu x.png      la planche en image, pour la regarder (DIRS=S,E POSES=repos,tir GARDIEN=1)
 *
 * La projection est celle de la glace du jeu : le sol vu de haut, à plat (un mètre = quatorze pixels, la lame du bâton
 * quatorze pixels devant les patins), la hauteur qui monte droit vers le haut de l'image, raccourcie de HAUTEUR_VUE.
 * Chaque pixel est échantillonné 4 × 4 fois : la matière la plus présente le prend (le bâton, mince, compte triple), et
 * sa lumière (une seule, d'en haut à gauche) choisit son ton parmi trois. Le contour sombre se pose au bord bas et
 * droit de la silhouette, l'ombre portée se trame sur la glace. Les lettres sont celles de l'atelier (apercu.mjs).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LARGEUR, HAUTEUR, ANCRE, verifier, apercu } from './apercu.mjs';
import { BATON, PROTEGE } from '../../js/physique.js';

const PX = 14;               // pixels par mètre (PIXEL de js/sur-glace.js)
const COS_JEU = Math.cos(0.45);   // la glace du jeu se tasse en long de ça (PLONGEE de js/sur-glace.js) : la lame y tombe où la rondelle est dessinée
const GROS = 1.3;            // le joueur grossi, comme dans les jeux de 16 bits (la glace reste à l'échelle) : la lame, à quatorze pixels, est à 14 / (PX · GROS) m du modèle
const EPAIS = 1.2;           // et trapu : les volumes épaissis
/* LES ESSAIS (16 déc. 2026 ; JP : *plus beau aussi*, « Les joueurs ») : `STYLE=A|B|C` rend une direction d'essai, pour
   l'aperçu seulement ; sans lui, le rendu est celui de js/sprites.js. A : le même rendu en volumes, trapu, en aplats, le
   contour posé dehors et teinté, l'ombre en ellipse ; B : le même squelette dessiné au pixel, en traits d'épaisseur fixe ;
   C : A sous la plongée de la glace du jeu (26°). */
const STYLE = process.env.STYLE || '';
const NEUF = !!STYLE;
const HAUTEUR_VUE = STYLE === 'C' ? 0.52 : 0.8;     // la hauteur, raccourcie par la vue de trois quarts
const PROFONDEUR = STYLE === 'C' ? 0.9 : 0.72;     // et la profondeur du sol dans le sprite : sans elle, un joueur penché vers nous s'allonge comme un poteau
const SS = 4;                // échantillons par côté de pixel
const LUMIERE = norm([-0.7, -0.25, 0.65]);   // vers la lumière : en haut, à gauche, un peu vers nous
const SOLEIL = norm([-0.55, 0.45, 1]);        // l'ombre portée tombe vers la droite et vers le bas de l'écran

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
  return { d(p) { const pa = sub(p, a); const h = clamp(dot(pa, ba) / bb, 0, 1); return [len(sub(pa, mul(ba, h))) - (r1 + (r2 - r1) * h), h]; }, mat };
}
// ellipsoïde de centre c, d'axes R (colonnes), de rayons r ; la matière lit le point local
function ellipsoide(c, R, r, mat) {
  r = r.map(x => x * EPAIS);
  const m = Math.min(...r);
  return { d(p) { const q = sub(p, c); const l = [dot(q, R[0]) / r[0], dot(q, R[1]) / r[1], dot(q, R[2]) / r[2]]; return [(Math.hypot(...l) - 1) * m, l]; }, mat };
}
/* Les matières : le ton clair, moyen, sombre (les lettres de l'atelier) et si elles sont minces (le bâton, la lame du patin). */
const MAT = {
  chandail: ['j', 'J', 'd'], bande: ['T', 'T', 'd'], casque: ['h', 'H', 'H'],
  peau: ['S', 'S', 's'], pantalon: ['p', 'P', 'P'], bas: ['j', 'J', 'd'], gant: ['p', 'G', 'G'], patin: ['K', 'K', 'K'],
  lame: NEUF ? ['K', 'K', 'K'] : ['L', 'L', 'L'], baton: ['B', 'B', 'B'], ruban: ['b', 'b', 'b'], jambiere: ['Q', 'Q', 'q'], masque: ['W', 'W', 'q'],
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
  const N = NEUF && !P.gardien, g = 1, court = N ? 0.9 : 1;   // l'essai : les membres épaissis, les jambes raccourcies, la tête grossie
  if (N) P.hanche = [P.hanche[0], P.hanche[1], P.hanche[2] * court];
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
  parts.push(ellipsoide(add(hanche, [0, 0, -0.03]), Rb, [0.23, 0.17, 0.18], () => 'pantalon'));
  groupe = 'torse';
  // le torse : le chandail, la bande des épaules, l'ourlet, le numéro au dos
  const centre = haut([0, 0, 0.28]);
  const plastron = P.gardien ? 1.15 : 1;
  parts.push(ellipsoide(centre, Rt, [0.22 * plastron, 0.15 * plastron, 0.27], l => {
    const z = l[2] * 0.27;
    if (z < -0.19 && z > -0.24) return 'bande';
    if (z > 0.17) return 'bande';   // l'empiècement des épaules
    return 'chandail';
  }));
  // les épaulettes
  const le = N ? 0.235 : 0.2, epG = haut([-le, 0, 0.47]), epD = haut([le, 0, 0.47]);
  for (const e of [epG, epD]) parts.push(ellipsoide(e, Rt, [0.1 * g, 0.11 * g, 0.09], l => (l[2] > -0.2 ? 'bande' : 'chandail')));
  groupe = 'tete';
  // la tête : le casque, la visière, le visage
  const cou = haut([0, 0.04, 0.58]);
  const Rh = comp(rotZ(P.lacet * 0.7 + P.tete), rotX(P.tangage * 0.25));
  const tete = add(cou, app(Rh, [0, 0.03, N ? 0.14 : 0.11]));
  const gt = N ? 1.32 : 1;
  parts.push(ellipsoide(tete, Rh, [0.105 * gt, 0.12 * gt, 0.12 * gt], l => {
    if (N ? l[1] > 0.3 && l[2] < 0.3 : l[1] > 0.35 && l[2] < 0.1) return P.gardien ? 'masque' : 'peau';
    return 'casque';
  }));
  // les jambes
  const J = { hanche, epG, epD, tete, Rh, Rt, hips: [], genoux: [], chevilles: [], avants: [], coudes: [], mains: [] };
  const pieds = P.pieds.map(([x, y, z, lacet], i) => {
    groupe = `jambe${i}`;
    const hip = add(hanche, app(Rb, [i ? 0.1 : -0.1, 0, -0.06]));
    const cheville = [x, y, z];
    const avant = [Math.sin(lacet) * (i ? -1 : 1), Math.cos(lacet), 0];
    const pole = P.poleGenou ? [P.poleGenou[0] * (i ? 1 : -1), P.poleGenou[1], P.poleGenou[2]] : add(mul(avant, 1), [i ? 0.25 : -0.25, 0, 0.2]);
    const genou = ik(hip, cheville, 0.43 * court, 0.42 * court, pole);
    J.hips.push(hip); J.genoux.push(genou); J.chevilles.push(cheville); J.avants.push(null);
    parts.push(cone(hip, genou, 0.12 * g, 0.085 * g * g, (_, t) => (t < 0.68 ? 'pantalon' : 'bas')));
    if (P.gardien) {   // la jambière : du dessus du genou à la bottine, large et plate devant
      const haut = lerp(genou, hip, 0.3), bas = add(cheville, [0, 0, -0.04]);
      parts.push(cone(add(haut, mul(avant, 0.04)), add(bas, mul(avant, 0.06)), 0.13, 0.11, (_, t) => (t > 0.45 && t < 0.55 ? 'bande' : 'jambiere')));
    } else parts.push(cone(genou, cheville, 0.08 * g * g, 0.06 * g * g, (_, t) => (N ? t > 0.2 && t < 0.5 : t > 0.25 && t < 0.4) ? 'bande' : 'bas'));
    // le patin : la bottine et sa lame
    const Rp = rotZ(-lacet * (i ? -1 : 1));
    const fx = app(Rp, [0, 1, 0]);
    J.avants[i] = fx;
    parts.push(ellipsoide(add(cheville, add(mul(fx, 0.03), [0, 0, -0.05])), comp(Rp, ID), [0.055 * g * g, 0.14 * g, 0.07 * g], () => 'patin'));
    parts.push(cone(add(cheville, add(mul(fx, -0.13), [0, 0, -0.11])), add(cheville, add(mul(fx, 0.15), [0, 0, -0.11])), 0.014, 0.014, () => 'lame'));
    return cheville;
  });
  // le bâton : le manche, la lame au ruban
  groupe = 'baton';
  const { pommeau, talon, bout } = P;
  if (P.gardien) {   // la palette large du bâton de gardien
    parts.push(cone(pommeau, talon, 0.024, 0.03, () => 'baton'));
    parts.push(cone(talon, bout, 0.032, 0.03, () => 'ruban'));
  } else {
    parts.push(cone(pommeau, talon, 0.024 * g, 0.022 * g, () => 'baton'));
    parts.push(cone(talon, bout, 0.03 * g, 0.03 * g, () => 'ruban'));
  }
  // les bras : la main du haut au pommeau, celle du bas plus bas sur le manche
  const mainHaut = add(pommeau, mul(norm(sub(talon, pommeau)), 0.06)), mainBas = lerp(pommeau, talon, P.basDeLaMain);
  const mainG = P.libre || (P.gaucher ? mainBas : mainHaut);   // le gaucher tient le pommeau de la droite
  const mainD = P.libreD || (P.gaucher ? mainHaut : mainBas);
  for (const [ep, main, cote] of [[epG, mainG, -1], [epD, mainD, 1]]) {
    groupe = `bras${cote}`;
    const coude = ik(ep, main, 0.29, 0.27, add(app(Rt, [cote * 0.8, -0.3, -0.4]), [0, 0, -0.2]));
    J.coudes.push(coude); J.mains.push(main);
    parts.push(cone(ep, coude, 0.07 * g, 0.062 * g, () => 'chandail'));
    parts.push(cone(coude, main, 0.062 * g, 0.055 * g, () => 'chandail'));
    if (!P.gardien) parts.push(ellipsoide(main, Rt, [0.07 * g, 0.07 * g, 0.07 * g], () => 'gant'));
    else if (cote < 0) parts.push(ellipsoide(main, Rt, [0.14, 0.08, 0.14], () => 'gant'));        // la mitaine
    else parts.push(ellipsoide(add(main, app(Rt, [0.05, 0, 0])), Rt, [0.06, 0.15, 0.17], () => 'jambiere'));   // le bloqueur
  }
  return { parts, pieds, J: { ...J, pommeau, talon, bout } };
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
  const dessous = [cote * 0.11, 0.1, 0.12], tendue = [cote * 0.5, -0.38, 0.13];
  if (p < 0.5) {
    const r = doux(p / 0.5), q = lerp(tendue, dessous, r);
    return [q[0], q[1], 0.12 + 0.15 * Math.sin(Math.PI * p / 0.5), entre(-0.85, -0.15, r)];
  }
  const e = (p - 0.5) / 0.5, q = lerp(dessous, tendue, e * (0.6 + 0.4 * e));
  return [q[0], q[1], 0.12, entre(-0.15, -0.85, e)];
}
const IMAGES_DE_FOULEE = 8;
function foulee(theta) {
  if (NEUF) theta -= 0.55 * Math.sin(4 * Math.PI * theta) / (4 * Math.PI);   // l'essai : la courbe s'attarde au coup de patin (les extrêmes tenus), elle file entre deux
  const c = Math.cos(2 * Math.PI * theta), c2 = Math.cos(4 * Math.PI * theta);
  return {
    hanche: [-0.08 * c, 0.04, 0.76 - 0.04 * c2], tangage: 0.62, lacet: 0.12 * c, roulis: -0.07 * c,
    pieds: [jambeDeFoulee(-1, (theta + 0.5) % 1), jambeDeFoulee(1, theta)],
    pommeau: [-0.12 + 0.04 * c, 0.42, 0.88], talon: [0.06 + 0.1 * c, 0.95, 0.04], bout: [-0.12 + 0.1 * c, 1.0, 0.04],
  };
}
const FOULEES = Object.fromEntries(Array.from({ length: IMAGES_DE_FOULEE }, (_, k) => [`patin${k + 1}`, foulee(k / IMAGES_DE_FOULEE)]));
// couché à plat : les bras ouverts, les jambes écartées ; le bâton lâché sur la glace à côté (ses points sont déjà ceux de la glace)
const CHUTE = { hanche: [0, 0, 0.82], tangage: 0.05, pieds: [[-0.3, 0.05, 0.12, 0.3], [0.25, 0.1, 0.16, -0.3]], libre: [-0.5, 0.2, 1.3], libreD: [0.5, 0.2, 1.3], pommeau: [0.42, -0.35, 0.03], talon: [0.62, 0.62, 0.03], bout: [0.5, 0.72, 0.03] };
const POSES = {
  repos: {},
  ...FOULEES,
  // la glisse : les deux lames sur la glace, l'une devant l'autre, les genoux pliés, le bâton qui traîne
  glisse: { hanche: [0, 0.02, 0.74], tangage: 0.55, pieds: [[-0.13, 0.2, 0.12, -0.1], [0.14, -0.16, 0.12, -0.2]], pommeau: [-0.1, 0.42, 0.86], talon: [0.08, 0.95, 0.04], bout: [-0.1, 1.0, 0.04] },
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
const GARDE = { gardien: true, hanche: [0, 0, 0.62], tangage: 0.3, pieds: [[-0.34, 0.02, 0.12, 0.35], [0.34, 0.02, 0.12, -0.35]], poleGenou: [-0.5, 1, 0], libre: [-0.42, 0.42, 0.78], pommeau: [0.3, 0.32, 0.6], talon: [0.08, 0.62, 0.03], bout: [-0.18, 0.64, 0.03], basDeLaMain: 0.05 };
const POSES_GARDIEN = {
  garde: GARDE,
  // le papillon : les genoux sur la glace, les jambières à plat de chaque côté
  papillon: { ...GARDE, hanche: [0, 0.05, 0.42], tangage: 0.15, pieds: [[-0.62, -0.18, 0.09, 1.2], [0.62, -0.18, 0.09, -1.2]], poleGenou: [-0.2, 1, -0.8], libre: [-0.5, 0.35, 0.72], pommeau: [0.32, 0.36, 0.5], talon: [0.1, 0.62, 0.03], bout: [-0.18, 0.64, 0.03] },
  // la mitaine levée, haute à gauche
  mitaine: { ...GARDE, roulis: -0.15, libre: [-0.55, 0.3, 1.35] },
  // le bloqueur sorti à droite, le bâton qui suit
  bloqueur: { ...GARDE, roulis: 0.15, pommeau: [0.62, 0.25, 0.85], talon: [0.48, 0.62, 0.03], bout: [0.22, 0.66, 0.03] },
};

/* ---------- le rendu ---------- */
const SEUILS = [0.84, 0.5];   // la lumière qui fait le ton clair, et sous laquelle on passe au sombre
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
 * LA FIN D'UNE IMAGE D'ESSAI : les tons isolés rangés, le trait qui sépare deux membres, le contour posé DEHORS (il ne
 * mange plus un membre de deux pixels) — noir au bord bas et droit, teinté de la matière au bord éclairé —, le manche
 * souligné, l'ombre en ellipse pleine sous les patins.
 */
const CONTOUR = { chandail: 'c', bande: 'c', bas: 'c' };
const FINS = new Set(['baton', 'ruban']);
function finirNeuf(lettres, prof, sol) {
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
      const loin = V4.some(([dx, dy]) => { const v = at(x + dx, y + dy); return corps(v) && v.groupe !== c.groupe && prof[(y + dy) * LARGEUR + x + dx] < prof[i] - (STYLE === 'B' ? 0.5 : 0.04); });
      if (loin) sortie[i] = c.mat === 'chandail' || c.mat === 'bas' || c.mat === 'bande' ? 'c' : 'k';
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
  const lignes = [];
  for (let y = 0; y < HAUTEUR; y++) lignes.push(sortie.slice(y * LARGEUR, (y + 1) * LARGEUR).join(''));
  return lignes;
}
/* Où tombe l'ombre : sous les patins et le bassin, sur la glace. */
function solDe(sc) {
  const { J } = sc, ps = [...J.chevilles, J.hanche].map(p => aLImage(sc.versMonde([p[0], p[1], 0])));
  return [(ps[0][0] + ps[1][0] + ps[2][0]) / 3 + 0.8, (ps[0][1] + ps[1][1] + ps[2][1]) / 3 + 0.8];
}
/*
 * L'ESSAI B : le même squelette (les mêmes poses, la même foulée), dessiné au pixel au lieu d'être échantillonné — chaque
 * membre est un trait d'épaisseur fixe en pixels (la cuisse 3, le tibia et le bras 2, le manche 1), le torse et la tête
 * des masses pleines, le ton choisi par le côté du trait qui regarde la lumière : des aplats nets, aucun pixel perdu.
 */
function imageB(pose, face, main) {
  const sc = scene(pose, face, false, main), { J } = sc;
  const pr = p => aLImage(sc.versMonde(p));
  const lettres = Array(LARGEUR * HAUTEUR).fill(null), prof = Array(LARGEUR * HAUTEUR).fill(Infinity);
  const LX = -0.75, LY = -0.66, traits = [];
  // un trait : de a à b (le corps, en mètres), son rayon en pixels, sa matière (ou ce qu'elle est le long du trait), son membre
  const trait = (a, b, r, mat, groupe, tons = true, biais = 0) => { const A = pr(a), B = pr(b); traits.push({ A, B, r, mat, groupe, tons, z: (A[2] + B[2]) / 2 + biais }); };
  const bas = (p, dz) => [p[0], p[1], p[2] + dz];
  J.hips.forEach((hip, i) => {
    const ch = J.chevilles[i], fx = J.avants[i];
    trait(hip, J.genoux[i], 1.7, 'pantalon', `jambe${i}`);
    trait(J.genoux[i], ch, 1.2, t => (t > 0.3 && t < 0.62 ? 'bande' : 'bas'), `jambe${i}`);
    trait(add(bas(ch, -0.07), mul(fx, -0.06)), add(bas(ch, -0.07), mul(fx, 0.17)), 1.15, 'patin', `jambe${i}`, false, -0.02);
  });
  trait(J.hanche, J.hanche, 2.5, 'pantalon', 'bassin');
  const cou = lerp(J.epG, J.epD, 0.5);
  trait(bas(J.hanche, 0.16), cou, 3.0, 'chandail', 'torse', true, -0.03);
  trait(J.epG, J.epD, 1.9, 'bande', 'torse', false, -0.05);
  const zTorse = traits[traits.length - 2].z;
  [[J.epG, -1, 0], [J.epD, 1, 1]].forEach(([ep, cote, k]) => {
    trait(ep, J.coudes[k], 1.3, 'chandail', `bras${cote}`);
    trait(J.coudes[k], J.mains[k], 1.2, 'chandail', `bras${cote}`);
    trait(J.mains[k], J.mains[k], 1.35, 'gant', `bras${cote}`, false, -0.04);
  });
  trait(J.pommeau, J.talon, 0.62, 'baton', 'baton', false, -0.02);
  trait(J.talon, J.bout, 0.95, 'ruban', 'baton', false, -0.02);
  // du plus loin au plus près ; un bras ou une jambe derrière le torse prend le ton sombre, d'un bloc
  traits.sort((a, b) => b.z - a.z);
  let rang = 0;
  for (const { A, B, r, mat, groupe, tons, z } of traits) {
    rang++;
    const dx = B[0] - A[0], dy = B[1] - A[1], l2 = dx * dx + dy * dy || 1e-9, derriere = /bras|jambe/.test(groupe) && z > zTorse + 0.05;
    for (let y = Math.max(0, Math.floor(Math.min(A[1], B[1]) - r - 1)); y <= Math.min(HAUTEUR - 1, Math.ceil(Math.max(A[1], B[1]) + r + 1)); y++)
      for (let x = Math.max(0, Math.floor(Math.min(A[0], B[0]) - r - 1)); x <= Math.min(LARGEUR - 1, Math.ceil(Math.max(A[0], B[0]) + r + 1)); x++) {
        const cx = x + 0.5, cy = y + 0.5, t = clamp(((cx - A[0]) * dx + (cy - A[1]) * dy) / l2, 0, 1);
        const ex = cx - (A[0] + dx * t), ey = cy - (A[1] + dy * t);
        if (Math.hypot(ex, ey) > r) continue;
        const m = typeof mat === 'function' ? mat(t) : mat, cote = (ex * LX + ey * LY) / r;
        const ton = derriere && m !== 'bande' ? 2 : !tons || r < 1.25 ? 1 : cote > 0.25 ? 0 : cote < -0.45 ? 2 : 1;
        prof[y * LARGEUR + x] = -rang; lettres[y * LARGEUR + x] = { mat: m, ton, l: MAT[m][ton], groupe };
      }
  }
  // la tête, devant tout : le casque plein, son reflet, le visage du côté où il regarde s'il nous fait face
  const T = pr(J.tete), fw = sc.versMonde(app(J.Rh, [0, 1, 0])), fs = norm([fw[0], -(PROFONDEUR * fw[1] + HAUTEUR_VUE * fw[2]), 0]), dos = dot(fw, RAYON), R = 2.75;
  for (let y = Math.floor(T[1] - R - 1); y <= T[1] + R + 1; y++) for (let x = Math.floor(T[0] - R - 1); x <= T[0] + R + 1; x++) {
    if (x < 0 || y < 0 || x >= LARGEUR || y >= HAUTEUR) continue;
    const ex = x + 0.5 - T[0], ey = y + 0.5 - T[1], i = y * LARGEUR + x;
    if (Math.hypot(ex, ey) > R) continue;
    const visage = dos < 0.6 && ex * fs[0] + ey * fs[1] > (dos > 0.2 ? 1.5 : 0.6) && ey > -1.2;
    const cote = (ex * LX + ey * LY) / R, ton = visage ? (cote < -0.2 ? 2 : 1) : cote > 0.35 ? 0 : 1, m = visage ? 'peau' : 'casque';
    prof[i] = -99; lettres[i] = { mat: m, ton, l: MAT[m][ton], groupe: 'tete' };
  }
  return finirNeuf(lettres, prof, solDe(sc));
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
  if (STYLE === 'B' && !pose.gardien && !couche) return imageB(pose, face, main);
  const parts = scene(pose, face, couche, main);
  const seuils = NEUF ? [0.78, 0.4] : SEUILS;
  const cases = [];
  for (let py = 0; py < HAUTEUR; py++) for (let px = 0; px < LARGEUR; px++) {
    const echant = [];
    let ombre = 0;
    for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
      const X = (px + (sx + 0.5) / SS - (ANCRE[0] + 0.5)) / (PX * GROS);
      const Q = ((ANCRE[1] + 0.5) - (py + (sy + 0.5) / SS)) / (PX * GROS);   // PROFONDEUR · y + HAUTEUR_VUE · z
      const z0 = 2.3;
      const o = [X, (Q - HAUTEUR_VUE * z0) / PROFONDEUR, z0];
      const tGlace = z0 / -RAYON[2];
      const h = lancer(parts, o, RAYON, tGlace);
      if (h) {
        const mat = h.p.mat(h.info, h.info);
        const n = normale(parts, h.q);
        const lum = 0.2 + 0.8 * Math.max(0, dot(n, LUMIERE));
        echant.push({ mat, lum, t: h.t, groupe: h.p.groupe });
      } else if (!NEUF) {
        // la glace : à l'ombre du joueur ?
        const g = [X, Q / PROFONDEUR, 0];
        if (lancer(parts, add(g, mul(SOLEIL, 0.01)), SOLEIL, 2.5)) ombre++;
      }
    }
    cases.push({ echant, ombre });
  }
  // la matière de chaque pixel
  const lettres = [], prof = [];
  for (let i = 0; i < cases.length; i++) {
    const { echant, ombre } = cases[i];
    const compte = {};
    for (const e of echant) compte[e.mat] = (compte[e.mat] || 0) + (MINCES.has(e.mat) ? 3 : 1);
    let mat = null, max = 0;
    for (const [m, c] of Object.entries(compte)) if (c > max) { max = c; mat = m; }
    const plein = echant.length >= SS * SS * 0.45 || (mat && MINCES.has(mat) && echant.filter(e => e.mat === mat).length >= 3);
    if (plein) {
      const es = echant.filter(e => e.mat === mat);
      const lum = es.reduce((s, e) => s + e.lum, 0) / es.length;
      const ton = lum > seuils[0] ? 0 : lum > seuils[1] ? 1 : 2;
      const gc = {}; for (const e of es) gc[e.groupe] = (gc[e.groupe] || 0) + 1;
      lettres.push({ mat, ton, l: MAT[mat][ton], groupe: Object.entries(gc).sort((a, b) => b[1] - a[1])[0][0] });
      prof.push(es.reduce((s, e) => s + e.t, 0) / es.length);
    } else {
      const x = i % LARGEUR, y = Math.floor(i / LARGEUR);
      lettres.push(ombre >= SS * SS * 0.5 && (x + y) % 2 === 0 ? { l: 'o' } : null);
      prof.push(Infinity);
    }
  }
  if (NEUF) return finirNeuf(lettres.map(c => (c && c.mat ? c : null)), prof, solDe(parts));
  // le contour : au bord bas et droit de la silhouette, et entre deux plans éloignés ; jamais sur le bâton
  const corps = i => lettres[i] && lettres[i].mat && !MINCES.has(lettres[i].mat);
  const vide = i => !lettres[i] || !lettres[i].mat;
  const sortie = lettres.map(c => (c ? c.l : '.'));
  for (let y = 0; y < HAUTEUR; y++) for (let x = 0; x < LARGEUR; x++) {
    const i = y * LARGEUR + x;
    if (!corps(i)) continue;
    const v = (dx, dy) => { const xx = x + dx, yy = y + dy; return xx < 0 || yy < 0 || xx >= LARGEUR || yy >= HAUTEUR ? true : vide(yy * LARGEUR + xx); };
    // un voisin d'une autre partie du corps, plus près de nous : ce pixel, derrière, se fonce (le trait qui sépare la tête du torse, le bras du chandail)
    const loin = (dx, dy) => { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= LARGEUR || yy >= HAUTEUR) return false; const j = yy * LARGEUR + xx; return corps(j) && lettres[j].groupe !== lettres[i].groupe && prof[j] < prof[i] - 0.04; };
    if (v(1, 0) || v(0, 1) || v(-1, 0) || v(0, -1)) sortie[i] = 'k';
    else if (loin(0, -1) || loin(-1, 0) || loin(1, 0) || loin(0, 1)) sortie[i] = lettres[i].groupe === 'tete' || [0, -1, 1].some(d => { const j = (y - 1) * LARGEUR + x + d; return y > 0 && lettres[j] && lettres[j].groupe === 'tete'; }) ? 'k' : MAT[lettres[i].mat][2];
  }
  const lignes = [];
  for (let y = 0; y < HAUTEUR; y++) lignes.push(sortie.slice(y * LARGEUR, (y + 1) * LARGEUR).join(''));
  return lignes;
}

/* Les directions de l'écran, dans l'ordre de js/sur-glace.js (0 = vers la droite, puis dans le sens horaire) : huit pour
   le patineur, toutes rendues, pour le gaucher et pour le droitier (pas de miroir à l'écran), quatre pour le gardien. */
const HUIT = ['E', 'SE', 'S', 'SO', 'O', 'NO', 'N', 'NE'];
const QUATRE = ['E', 'S', 'O', 'N'];
const angleDe = dir => HUIT.indexOf(dir) * Math.PI / 4;
function planche({ directions = HUIT, poses = [...Object.keys(POSES), 'chute'], main = -1 } = {}) {
  return Object.fromEntries(directions.map(dir => [dir, Object.fromEntries(poses.map(p => [p, p === 'chute' ? image(CHUTE, angleDe(dir), true, main) : image(POSES[p], angleDe(dir), false, main)]))]));
}
function plancheGardien({ directions = QUATRE, poses = Object.keys(POSES_GARDIEN) } = {}) {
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
 * chandail · T bande · W masque · S s peau · H h casque · P p pantalon · G gants · K patin · L lame · B manche · b ruban
 * · Q q jambières · o l'ombre portée, tramée ; « . » vide. Le patineur en huit directions (${HUIT.join(', ')}), la lame du
 * côté de sa main : PATINEURS tient le gaucher (la lame à sa gauche), DROITIERS le droitier (sans
 * la chute ni l'épaule : celles du gaucher servent) ; le gardien en quatre
 * (${QUATRE.join(', ')}), toutes rendues.
 */
export const LARGEUR = ${LARGEUR}, HAUTEUR = ${HAUTEUR}, ANCRE = [${ANCRE[0]}, ${ANCRE[1]}];
export const PATINEURS = ${bloc(patineurs)};
export const DROITIERS = ${bloc(droitiers)};
export const GARDIENS = ${bloc(gardiens)};
`);
    console.log(`${cible} : patineur ${Object.keys(patineurs).length} × ${Object.keys(patineurs.E).length}, gardien ${Object.keys(gardiens).length} × ${Object.keys(gardiens.E).length}`);
  }
}
