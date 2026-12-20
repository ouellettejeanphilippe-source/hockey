/*
 * L'ESSAI DE STYLE, DESSINÉ EN PIXELS (docs/cahier-sprites-glace.md ; JP, 20 déc. 2026 : *C'est des pixels, t'as besoin de
 * générer comme image?*). Pas de générateur, pas de rendu 3D : une grille de 128 × 192 lettres, une lettre par couleur.
 *
 *   1. LA POSE : un squelette en mètres (x devant, y à sa gauche, z en haut) par temps de la foulée, aux proportions d'un
 *      adulte ; les genoux et les coudes par cinématique inverse. Projeté en trois quarts du dessus (la caméra à `ELEV` de
 *      la glace) : la même pose sert à toutes les directions (`DIRECTIONS`, une rotation du squelette).
 *   2. L'HABILLAGE, par couches du fond vers l'avant : chaque pièce (une cuisse, un bas, un patin, le chandail, un gant, le
 *      casque, le bâton) est une capsule à l'écran, ombrée en quatre tons par matière, la lumière en haut à gauche ; ses
 *      détails (la rayure du bas, l'empiècement, l'ourlet, le revers du gant, le visage) sont des fonctions de la pièce.
 *   3. LA FINITION : les tons isolés rangés, un trait sombre là où un membre passe devant un autre, le contour posé
 *      dehors, teinté de la matière qu'il borde, l'ombre au sol.
 *
 * Les lettres du club (chandail j J d c i, bande T a y, casque h H A Y Z, culotte p P R Q r) se teignent au jeu ; les
 * autres sont fixes. Rien n'y est repris d'un jeu : le squelette, les pièces et la palette sont écrits ici.
 *
 *   node prototypes/glace-sprites/pixel.mjs [dossier]   → glisse-E.png, foulee-E-1..4.png, les lettres (.json), les planches
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

export const LARGEUR = 128, HAUTEUR = 192;
const S = 92;                                  // pixels par mètre
const ELEV = 40 * Math.PI / 180;               // la caméra regarde la glace de 40° au-dessus de l'horizon (la triche des 16 bits)
const COSE = Math.cos(ELEV), SINE = Math.sin(ELEV);
const LUMIERE = norm3([-0.55, -0.7, 0.5]);     // à l'écran : x à droite, y en bas, z vers nous ; d'en haut à gauche
const SEUILS = [0.66, 0.34, 0.06];             // au-dessus : le ton clair, puis le moyen, l'ombre, le sombre

/* ---------- les vecteurs ---------- */
function norm3(v) { const n = Math.hypot(...v) || 1; return v.map(x => x / n); }
const add = (a, b) => a.map((x, i) => x + b[i]), sub = (a, b) => a.map((x, i) => x - b[i]), mul = (a, k) => a.map(x => x * k);
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), len = a => Math.hypot(...a), lerp = (a, b, t) => add(a, mul(sub(b, a), t));
/* Deux os (la cuisse et le tibia, le bras et l'avant-bras) : le joint du milieu, plié vers `pole`. */
function ik(a, t, l1, l2, pole) {
  const d = sub(t, a); let n = len(d); const u = mul(d, 1 / (n || 1));
  if (n >= (l1 + l2) * 0.999) return lerp(a, t, l1 / (l1 + l2));
  n = Math.max(n, Math.abs(l1 - l2) + 1e-3);
  const x = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const v = norm3(sub(pole, mul(u, dot(pole, u))));
  return add(add(a, mul(u, x)), mul(v, h));
}

/* ---------- les matières : quatre tons et le contour (des lettres) ---------- */
export const MATIERES = {
  chandail: { lettres: ['j', 'J', 'd', 'c'], contour: 'i', club: 'chandail' },
  bande: { lettres: ['T', 'T', 'a', 'a'], contour: 'y', club: 'bande' },
  casque: { lettres: ['h', 'H', 'A', 'Y'], contour: 'Z', club: 'casque' },
  culotte: { lettres: ['p', 'P', 'R', 'Q'], contour: 'r', club: 'culotte' },
  peau: { lettres: ['S', 'S', 's', 's'], contour: 'x', couleur: '#d8a47c', vive: true },
  gant: { lettres: ['G', 'g', 'e', 'f'], contour: 'n', couleur: '#7a5634' },
  revers: { lettres: ['G', 'G', 'g', 'e'], contour: 'n', couleur: '#7a5634' },
  patin: { lettres: ['K', 'L', 'M', 'N'], contour: 'k', couleur: '#33333b' },
  lame: { lettres: ['V', 'V', 'v', 'v'], contour: 'k', couleur: '#c9ced6' },
  baton: { lettres: ['W', 'W', 'w', 'w'], contour: 'E', couleur: '#c79a5c' },
  ruban: { lettres: ['X', 'X', 'X', 'X'], contour: 'k', couleur: '#1d1d22' },
  grille: { lettres: ['m', 'm', 'm', 'm'], contour: 'k', couleur: '#8b9098' },
  oreillette: { lettres: ['A', 'A', 'Y', 'Y'], contour: 'Z', club: 'casque' },
  rebord: { lettres: ['Y', 'Y', 'Y', 'Y'], contour: 'Z', club: 'casque' },
  ombre: { lettres: ['s', 's', 's', 's'], contour: 'x', couleur: '#d8a47c', vive: true },
  oeil: { lettres: ['l', 'l', 'l', 'l'], contour: 'x', couleur: '#2a2420', vive: true },
  sangle: { lettres: ['z', 'z', 'z', 'z'], contour: 'k', couleur: '#2c2c30', vive: true },
  lacet: { lettres: ['C', 'C', 'C', 'C'], contour: 'k', couleur: '#d9d2c0', vive: true },
  support: { lettres: ['D', 'D', 'F', 'F'], contour: 'k', couleur: '#d7d9dc', vive: true },
};

/* ---------- la pose : un squelette en mètres ---------- */
const OS = { cuisse: 0.46, tibia: 0.45, bras: 0.31, avantBras: 0.29 };
/* La glisse : les genoux pliés, le tronc penché de 45°, les deux lames sur la glace, la gauche un peu devant. */
const GLISSE = {
  bassin: [0, 0, 0.8], penche: 0.72, torsion: 0, cheville: { D: [-0.02, -0.15, 0.1], G: [0.14, 0.14, 0.1] }, pied: { D: -0.15, G: 0.1 },
  lame: [0.78, -0.27], pommeau: [0.46, 0.04, 0.92], basDeLaMain: 0.36,
};
/* La foulée en quatre temps : la droite pousse (dehors et derrière, tendue), revient ; la gauche pousse, revient. */
const FOULEE = [
  { bassin: [0.02, 0.05, 0.76], penche: 0.78, torsion: 0.1, cheville: { D: [-0.3, -0.3, 0.1], G: [0.14, 0.1, 0.1] }, pied: { D: -0.6, G: 0.05 }, lame: [0.78, -0.22], pommeau: [0.46, 0.06, 0.9], basDeLaMain: 0.36 },
  { bassin: [0, 0.01, 0.83], penche: 0.7, torsion: 0.03, cheville: { D: [0.06, -0.16, 0.24], G: [0.06, 0.12, 0.1] }, pied: { D: -0.2, G: 0.1 }, lame: [0.78, -0.27], pommeau: [0.46, 0.04, 0.93], basDeLaMain: 0.36 },
  { bassin: [0.02, -0.05, 0.76], penche: 0.78, torsion: -0.1, cheville: { D: [0.14, -0.1, 0.1], G: [-0.3, 0.3, 0.1] }, pied: { D: -0.05, G: 0.6 }, lame: [0.78, -0.32], pommeau: [0.46, 0.02, 0.9], basDeLaMain: 0.36 },
  { bassin: [0, -0.01, 0.83], penche: 0.7, torsion: -0.03, cheville: { D: [0.06, -0.12, 0.1], G: [0.06, 0.16, 0.24] }, pied: { D: -0.1, G: 0.2 }, lame: [0.78, -0.28], pommeau: [0.46, 0.04, 0.93], basDeLaMain: 0.36 },
];
/* Le squelette d'une pose : chaque articulation en mètres. Le joueur est droitier : la lame à sa droite (vers nous). */
function squelette(P) {
  const b = P.bassin, dir = [Math.sin(P.penche), 0, Math.cos(P.penche)];
  const cou = add(b, mul(dir, 0.56));
  const cote = (k, t) => [-Math.sin(t) * k * 0, k * Math.cos(t), 0];   // la torsion des épaules : y à gauche
  const epD = add(add(cou, [-0.02 + 0.06 * P.torsion, -0.21, -0.04]), cote(0, P.torsion)), epG = add(cou, [-0.02 - 0.06 * P.torsion, 0.21, -0.02]);
  const tete = add(cou, [0.1, -0.02, 0.15]);   // la tête relevée : il regarde devant, pas la glace
  const hanche = { D: add(b, [0, -0.11, -0.02]), G: add(b, [0, 0.11, -0.02]) };
  const genou = {}, cheville = P.cheville;
  for (const c of ['D', 'G']) genou[c] = ik(hanche[c], cheville[c], OS.cuisse, OS.tibia, [1, c === 'D' ? -0.25 : 0.25, 0.3]);
  const talon = [P.lame[0], P.lame[1], 0.03], bout = [P.lame[0] + 0.2, P.lame[1] + 0.03, 0.03];
  const pommeau = P.pommeau, mainHaut = lerp(pommeau, talon, 0.04), mainBas = lerp(pommeau, talon, P.basDeLaMain);
  const coude = { G: ik(epG, mainHaut, OS.bras, OS.avantBras, [-0.2, 0.6, -0.6]), D: ik(epD, mainBas, OS.bras, OS.avantBras, [-0.3, -0.7, -0.4]) };
  return { bassin: b, cou, tete, epD, epG, hanche, genou, cheville, pied: P.pied, pommeau, talon, bout, main: { G: mainHaut, D: mainBas }, coude, penche: P.penche, torsion: P.torsion };
}

/* ---------- la projection : trois quarts du dessus, la direction `face` (0 : vers la droite de l'écran) ---------- */
function projeter(p, face, ancre) {
  const x = p[0] * Math.cos(face) - p[1] * Math.sin(face), y = p[0] * Math.sin(face) + p[1] * Math.cos(face);
  // y > 0 : vers le haut de l'écran (loin de la caméra)
  return { x: ancre[0] + x * S, y: ancre[1] - (p[2] * COSE + y * SINE) * S, prof: y * COSE - p[2] * SINE };
}

/* ---------- l'habillage : les pièces ---------- */
/*
 * Une capsule entre deux points de l'écran, rayons r1 → r2 en mètres ; `matiere(t, u)` : t de 0 (a) à 1 (b), u en travers.
 * `detail(p)` (la passe de détail, 20 déc. 2026 ; JP : *plus de détail d'abord*) : ce qu'un pixel artiste repasse sur la
 * charpente ; il reçoit { t, u, nx, ny, ton, m } (nx, ny : la normale à l'écran, de -1 à 1) et rend { m, ton } à changer.
 */
const capsule = (a, b, r1, r2, matiere, groupe, detail) => ({ a, b, r1: r1 * S, r2: r2 * S, matiere, groupe, detail, prof: (a.prof + b.prof) / 2 });
const plus = (ton, k = 1) => Math.max(0, Math.min(3, ton + k));
const frac = x => x - Math.floor(x);
function pieces(sq, face, ancre) {
  const p = q => projeter(q, face, ancre), L = [];
  const bas = (t) => (t > 0.24 && t < 0.34) || (t > 0.4 && t < 0.46) ? 'bande' : 'chandail';
  for (const c of ['G', 'D']) {
    const h = p(sq.hanche[c]), g = p(sq.genou[c]), ch = p(sq.cheville[c]);
    const yaw = sq.pied[c], av = [Math.cos(yaw), Math.sin(yaw), 0], sol = [sq.cheville[c][0], sq.cheville[c][1], 0];
    // la culotte : la couture sur le côté, l'ourlet au genou, un pli à l'aine
    L.push(capsule(h, g, 0.105, 0.088, () => 'culotte', 'jambe' + c, ({ t, u, ton }) => (Math.abs(u + 0.15) < 0.09 ? { ton: plus(ton) } : t > 0.88 ? { ton: plus(ton) } : t < 0.12 && u > 0.3 ? { ton: plus(ton) } : null)));
    // le bas, et la jambière dessous : la rotule, le tibia bombé devant
    L.push(capsule(g, ch, 0.07, 0.055, t => bas(t), 'jambe' + c, ({ u, ton }) => (u < -0.55 ? { ton: plus(ton) } : null)));
    const devant = q => add(q, mul(av, 0.03));
    L.push(capsule(p(devant(lerp(sq.genou[c], sq.cheville[c], 0.15))), p(devant(lerp(sq.genou[c], sq.cheville[c], 0.7))), 0.058, 0.05, t => bas(0.15 + t * 0.55), 'jambe' + c));
    L.push(capsule(g, g, 0.082, 0.082, () => 'chandail', 'jambe' + c, ({ nx, ny, ton }) => (nx * 0.6 - ny * 0.8 > 0.55 ? { ton: Math.max(0, ton - 1) } : null)));
    // le patin : la botte et son lacet, le support clair, la lame d'acier
    const talon = p(add(sol, add(mul(av, -0.08), [0, 0, 0.09]))), orteil = p(add(sol, add(mul(av, 0.19), [0, 0, 0.07])));
    L.push(capsule(talon, orteil, 0.058, 0.046, () => 'patin', 'jambe' + c, ({ t, ny, ton }) => (ny < -0.35 && t > 0.3 && t < 0.85 ? { m: frac(t * 7) < 0.55 ? 'lacet' : 'patin', ton: 1 } : t < 0.15 && ny < 0 ? { ton: plus(ton) } : null)));
    const s1 = p(add(sol, add(mul(av, -0.08), [0, 0, 0.03]))), s2 = p(add(sol, add(mul(av, 0.16), [0, 0, 0.03])));
    L.push(capsule(s1, s2, 0.02, 0.02, () => 'support', 'jambe' + c));
    const l1 = p(add(sol, add(mul(av, -0.13), [0, 0, 0.0]))), l2 = p(add(sol, add(mul(av, 0.23), [0, 0, 0.005])));
    L.push(capsule(l1, l2, 0.011, 0.011, () => 'lame', 'jambe' + c));
  }
  // le bassin et la culotte (la ceinture), le tronc et son chandail : des plis qui suivent la torsion, l'ombre sous l'empiècement
  const hG = p(sq.hanche.G), hD = p(sq.hanche.D);
  L.push(capsule(hG, hD, 0.145, 0.145, () => 'culotte', 'tronc', ({ ny, ton }) => (ny < -0.7 ? { ton: plus(ton) } : null)));
  const bas0 = p(add(sq.bassin, [0.03, 0, 0.12])), cou = p(sq.cou), phase = 0.35 + (sq.torsion || 0) * 2;
  L.push(capsule(bas0, cou, 0.175, 0.19, t => (t > 0.1 && t < 0.15 ? 'bande' : 'chandail'), 'tronc', ({ t, u, m, ton }) => {
    if (m !== 'chandail') return null;
    if (t > 0.76 && t < 0.84) return { ton: plus(ton) };                                    // l'ombre sous l'empiècement
    if (t > 0.22 && t < 0.7 && Math.abs(u) < 0.55) {                                       // deux plis courbes, en biais, qui s'effacent vers les côtés
      const f = frac(t * 2.2 + u * u * 1.2 + u * 0.5 + phase);
      if (f < 0.07) return { ton: plus(ton) };
      if (f < 0.12 && ton > 0) return { ton: ton - 1 };
    }
    if (t < 0.1) return { ton: plus(ton) };                                                  // le bas du chandail, rentré
    return null;
  }));
  L.push(capsule(p(sq.epG), p(sq.epD), 0.095, 0.095, (t, u) => (Math.abs(u) < 0.22 ? 'bande' : 'chandail'), 'epaules'));
  // les bras (le pli du coude, la rayure de la manche), la manchette côtelée, le gant de cuir et ses doigts
  for (const c of ['G', 'D']) {
    const e = p(c === 'G' ? sq.epG : sq.epD), co = p(sq.coude[c]), m = p(sq.main[c]), poignet = p(lerp(sq.coude[c], sq.main[c], 0.78));
    L.push(capsule(e, co, 0.068, 0.06, () => 'chandail', 'bras' + c, ({ t, ton }) => (t > 0.82 ? { ton: plus(ton) } : null)));
    L.push(capsule(co, m, 0.06, 0.062, t => (t > 0.4 && t < 0.56 ? 'bande' : 'chandail'), 'bras' + c));
    L.push({ ...capsule(poignet, m, 0.074, 0.07, () => 'gant', 'bras' + c, ({ t, ton }) => (frac(t * 3.2) < 0.35 ? { ton: plus(ton) } : null)), prof: Math.min(m.prof, co.prof, e.prof) - 0.02 });
    L.push({ ...capsule(m, m, 0.074, 0.074, () => 'gant', 'bras' + c, ({ nx, ny, ton }) => (nx > -0.1 && Math.abs(ny) < 0.75 && frac((ny + 1) * 1.6) < 0.22 ? { ton: 3 } : nx < -0.55 ? { ton: plus(ton) } : null)), prof: Math.min(m.prof, co.prof, e.prof) - 0.03 });
  }
  // le bâton : le pommeau au ruban, le manche et son arête claire, la lame en angle au ruban noir
  L.push(capsule(p(sq.pommeau), p(sq.talon), 0.02, 0.018, t => (t < 0.06 ? 'ruban' : 'baton'), 'baton', ({ u, ton }) => (u < -0.3 ? { ton: 0 } : u > 0.4 ? { ton: plus(ton) } : null)));
  const coude = add(sq.talon, [0.03, 0, 0.0]), bout = [sq.bout[0], sq.bout[1], 0.05];
  L.push(capsule(p(sq.talon), p(coude), 0.03, 0.03, () => 'ruban', 'baton'));
  L.push(capsule(p(coude), p(bout), 0.03, 0.026, () => 'ruban', 'baton', ({ ny }) => (ny < -0.5 ? { m: 'baton', ton: 2 } : null)));
  // le casque : la coque, son rebord, l'oreillette, la mentonnière ; le visage de profil, son nez, l'ombre des yeux
  const t = p(sq.tete);
  L.push({ ...capsule(t, t, 0.122, 0.122, null, 'tete'), tete: true, prof: t.prof - 0.05 });
  const nez = p(add(sq.tete, [0.12, -0.01, -0.025]));
  L.push({ ...capsule(nez, nez, 0.02, 0.02, () => 'peau', 'tete'), prof: t.prof - 0.06 });
  return L;
}
/* La matière d'un pixel du casque : la coque, son rebord, l'oreillette, la mentonnière ; le visage de profil vers la droite. */
function matiereDeTete(dx, dy, r) {
  const u = dx / r, v = dy / r;
  if (u > 0.22 && v > -0.04 && v < 0.74) {
    if (v > 0.56 && u < 0.7) return 'sangle';                             // la mentonnière
    if (u > 0.5 && u < 0.78 && v > 0.04 && v < 0.2) return u > 0.62 && u < 0.74 && v > 0.08 ? 'oeil' : 'ombre';   // l'œil, dans l'ombre du rebord
    if (u > 0.6 && v > 0.44 && v < 0.52) return 'ombre';                  // la bouche
    if (v < 0.06) return 'ombre';                                          // l'ombre du rebord sur le front
    return 'peau';
  }
  if (u > 0.0 && u < 0.22 && v > 0.05 && v < 0.45) return 'oreillette';
  if (u > 0.0 && u < 0.3 && v > 0.02 && v < 0.5) return 'oreillette';
  if (v > -0.16 && v < -0.02 && u > 0.05) return 'rebord';                // le rebord du casque, qui avance au-dessus des yeux
  if (v < -0.35 && Math.abs(frac((u + 1) * 2.5) - 0.5) < 0.1) return 'rebord';   // les aérations sur le dessus
  return 'casque';
}/* ---------- le dessin ---------- */
export function dessiner(pose, face = 0, ancre = [36, 152]) {
  const sq = squelette(pose), L = pieces(sq, face, ancre).sort((a, b) => b.prof - a.prof);
  const N = LARGEUR * HAUTEUR, mat = new Array(N).fill(null), tonDe = new Int8Array(N), partie = new Int16Array(N).fill(-1);
  L.forEach((q, k) => {
    const x0 = Math.floor(Math.min(q.a.x, q.b.x) - Math.max(q.r1, q.r2) - 1), x1 = Math.ceil(Math.max(q.a.x, q.b.x) + Math.max(q.r1, q.r2) + 1);
    const y0 = Math.floor(Math.min(q.a.y, q.b.y) - Math.max(q.r1, q.r2) - 1), y1 = Math.ceil(Math.max(q.a.y, q.b.y) + Math.max(q.r1, q.r2) + 1);
    const ab = [q.b.x - q.a.x, q.b.y - q.a.y], ab2 = ab[0] ** 2 + ab[1] ** 2 || 1e-9;
    for (let y = Math.max(0, y0); y <= Math.min(HAUTEUR - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(LARGEUR - 1, x1); x++) {
      const px = x + 0.5, py = y + 0.5;
      const t = Math.max(0, Math.min(1, ((px - q.a.x) * ab[0] + (py - q.a.y) * ab[1]) / ab2));
      const cx = q.a.x + ab[0] * t, cy = q.a.y + ab[1] * t, r = q.r1 + (q.r2 - q.r1) * t;
      const dx = px - cx, dy = py - cy, d2 = dx * dx + dy * dy;
      if (d2 > r * r) continue;
      const nz = Math.sqrt(Math.max(0, 1 - d2 / (r * r))), n = [dx / r, dy / r, nz];
      const lum = 0.15 + 0.85 * Math.max(0, dot(n, LUMIERE));
      const u = ab2 > 1e-6 ? (dx * -ab[1] + dy * ab[0]) / Math.sqrt(ab2) / r : 0;
      let m = q.tete ? matiereDeTete(dx, dy, r) : q.matiere(t, u), ton = lum > SEUILS[0] ? 0 : lum > SEUILS[1] ? 1 : lum > SEUILS[2] ? 2 : 3;
      const d = q.detail && q.detail({ t, u, nx: dx / r, ny: dy / r, ton, m });
      if (d) { if (d.m) m = d.m; if (d.ton !== undefined) ton = d.ton; }
      const i = y * LARGEUR + x;
      mat[i] = m; partie[i] = k; tonDe[i] = ton;
    }
  });
  return finir(mat, tonDe, partie, L, sq, face, ancre);
}
function finir(mat, tonDe, partie, L, sq, face, ancre) {
  const W = LARGEUR, H = HAUTEUR, at = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? y * W + x : -1);
  const V4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  // les tons isolés : un pixel dont le ton n'est celui d'aucun voisin de sa matière prend celui de la majorité
  for (let pass = 0; pass < 2; pass++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = at(x, y); if (!mat[i]) continue;
    const vs = V4.map(([a, b]) => at(x + a, y + b)).filter(j => j >= 0 && mat[j] === mat[i]);
    if (vs.length >= 2 && !vs.some(j => tonDe[j] === tonDe[i])) { const n = [0, 0, 0, 0]; vs.forEach(j => n[tonDe[j]]++); tonDe[i] = n.indexOf(Math.max(...n)); }
  }
  // l'ombre portée (la lumière d'en haut à gauche) : sous un bras, sous l'empiècement, sous le menton, un ton plus sombre
  const porte = new Int8Array(mat.length);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = at(x, y); if (!mat[i] || ['patin', 'lame', 'support', 'lacet', 'baton', 'ruban'].includes(mat[i])) continue;
    const g = L[partie[i]].groupe;
    if ([[-1, -1], [0, -1], [-1, -2], [0, -2]].some(([a, b]) => { const j = at(x + a, y + b); return j >= 0 && mat[j] && partie[j] > partie[i] && L[partie[j]].groupe !== g && L[partie[j]].groupe !== 'baton'; })) porte[i] = 1;
  }
  for (let i = 0; i < mat.length; i++) if (porte[i]) tonDe[i] = Math.min(3, tonDe[i] + 1);
  const sortie = mat.map((m, i) => (m ? MATIERES[m].lettres[tonDe[i]] : '.'));
  // le trait entre deux membres : le pixel de derrière, au bord d'une pièce d'un autre groupe posée devant, prend son contour
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = at(x, y); if (!mat[i]) continue;
    const devant = V4.some(([a, b]) => { const j = at(x + a, y + b); return j >= 0 && mat[j] && partie[j] > partie[i] && L[partie[j]].groupe !== L[partie[i]].groupe; });
    if (devant) sortie[i] = MATIERES[mat[i]].contour;
  }
  // le contour dehors, teinté de la matière qu'il borde ; plus sombre en bas et à droite (l'ombre propre)
  const contour = sortie.slice();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = at(x, y); if (mat[i]) continue;
    const vs = V4.map(([a, b]) => at(x + a, y + b)).filter(j => j >= 0 && mat[j]);
    if (!vs.length) continue;
    const j = vs.sort((p, q) => L[partie[q]].prof - L[partie[p]].prof)[vs.length - 1];
    contour[i] = MATIERES[mat[j]].contour;
  }
  // l'ombre au sol : une ellipse pâle sous les patins
  const sol = projeter([(sq.cheville.D[0] + sq.cheville.G[0]) / 2 + 0.05, (sq.cheville.D[1] + sq.cheville.G[1]) / 2, 0], face, ancre);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = at(x, y);
    if (contour[i] === '.' && ((x + 0.5 - sol.x) / 30) ** 2 + ((y + 0.5 - sol.y - 1) / 6) ** 2 <= 1) contour[i] = 'o';
  }
  const lignes = [];
  for (let y = 0; y < H; y++) lignes.push(contour.slice(y * W, (y + 1) * W).join(''));
  return { lignes, ancre, largeur: W, hauteur: H };
}

/* ---------- les couleurs : un club teint ses lettres ---------- */
const rvb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hexa = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const clarte = h => { const [r, v, b] = rvb(h); return (0.3 * r + 0.59 * v + 0.11 * b) / 255; };
/* Une rampe à teinte décalée : plus clair vers le jaune chaud, plus sombre vers le bleu. */
function ton(h, k) {
  const c = rvb(h), l = clarte(h);
  if (k > 0) { const plus = 255 * k * 0.5 * (1 - l); return hexa([c[0] * (1 + k) + plus * 1.12, c[1] * (1 + k) + plus, c[2] * (1 + k) + plus * 0.82]); }
  const f = 1 + k * (1 - 0.35 * l);
  return hexa([c[0] * f * 0.95, c[1] * f, c[2] * f * 1.05 - 12 * k]);
}
const terne = (h, part) => { const c = rvb(h), g = (c[0] + c[1] + c[2]) / 3; return hexa(c.map(v => v + (g - v) * part)); };
export const CLUBS = {
  brique: { chandail: '#9e2a2b', bande: '#e9dfc4', casque: '#9e2a2b', culotte: '#2b2427' },
  marine: { chandail: '#22325a', bande: '#e9dfc4', casque: '#22325a', culotte: '#22325a' },
  blanc: { chandail: '#e8e3d6', bande: '#9e2a2b', casque: '#e8e3d6', culotte: '#9e2a2b' },
};
export function palette(club) {
  const P = { '.': null, o: 'rgba(30,40,64,0.20)', k: '#1c1c22' };
  for (const [nom, M] of Object.entries(MATIERES)) {
    const base = M.vive ? M.couleur : terne(M.club ? club[M.club] : M.couleur, 0.16), sombre = clarte(base) < 0.2;
    const tons = [ton(base, sombre ? 0.42 : 0.26), base, ton(base, -0.24), ton(base, -0.44)];
    M.lettres.forEach((l, i) => { if (!(l in P)) P[l] = tons[i]; });
    if (!(M.contour in P)) P[M.contour] = sombre ? ton(base, -0.25) : ton(base, -0.62);
  }
  return P;
}

/* ---------- les images : PNG et GIF, sans dépendance ---------- */
const TABLE = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = b => { let c = -1; for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const morceau = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const couleur = (s, fond) => {
  if (!s) return fond;
  if (s.startsWith('rgba')) { const [r, g, b, a] = s.slice(5, -1).split(',').map(Number); return fond.map((f, i) => f + ([r, g, b][i] - f) * a); }
  return rvb(s);
};
/* Une image RGB : des calques { lignes, x, y, pal, e } posés sur un fond. */
export function image(w, h, fond, calques) {
  const px = new Float32Array(w * h * 3); for (let i = 0; i < w * h; i++) px.set(fond, i * 3);
  for (const { lignes, x, y, pal, e = 1 } of calques) lignes.forEach((l, r) => [...l].forEach((ch, c) => {
    if (ch === '.') return;
    for (let dy = 0; dy < e; dy++) for (let dx = 0; dx < e; dx++) {
      const X = x + c * e + dx, Y = y + r * e + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const i = (Y * w + X) * 3, f = [px[i], px[i + 1], px[i + 2]], v = couleur(pal[ch], f); px[i] = v[0]; px[i + 1] = v[1]; px[i + 2] = v[2];
    }
  }));
  return { w, h, px };
}
export function png({ w, h, px }) {
  const brut = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w * 3; x++) brut[y * (w * 3 + 1) + 1 + x] = Math.round(px[y * w * 3 + x]);
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), morceau('IHDR', ihdr), morceau('IDAT', zlib.deflateSync(brut)), morceau('IEND', Buffer.alloc(0))]);
}
/* Un GIF animé (une palette commune de 256 couleurs au plus ; le LZW sans compression : un code d'effacement souvent). */
export function gif(images, delaiCs) {
  const { w, h } = images[0], index = new Map(), pal = [];
  const idx = images.map(im => { const o = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { const k = (Math.round(im.px[i * 3]) << 16) | (Math.round(im.px[i * 3 + 1]) << 8) | Math.round(im.px[i * 3 + 2]); if (!index.has(k)) { if (pal.length >= 256) throw new Error('trop de couleurs'); index.set(k, pal.length); pal.push(k); } o[i] = index.get(k); } return o; });
  const parts = [Buffer.from('GIF89a'), Buffer.from([w & 255, w >> 8, h & 255, h >> 8, 0xf7, 0, 0])];
  const table = Buffer.alloc(256 * 3); pal.forEach((k, i) => { table[i * 3] = k >> 16; table[i * 3 + 1] = (k >> 8) & 255; table[i * 3 + 2] = k & 255; }); parts.push(table);
  parts.push(Buffer.from([0x21, 0xff, 11, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0]));
  for (const o of idx) {
    parts.push(Buffer.from([0x21, 0xf9, 4, 0, delaiCs & 255, delaiCs >> 8, 0, 0, 0x2c, 0, 0, 0, 0, w & 255, w >> 8, h & 255, h >> 8, 0, 8]));
    // des codes de 9 bits : 256 = effacer, 257 = fin ; un effacement tous les 254 pixels, la table ne grandit jamais
    const bits = []; let acc = 0, n = 0; const emettre = c => { acc |= c << n; n += 9; while (n >= 8) { bits.push(acc & 255); acc >>= 8; n -= 8; } };
    for (let i = 0; i < o.length; i++) { if (i % 254 === 0) emettre(256); emettre(o[i]); }
    emettre(257); if (n > 0) bits.push(acc & 255);
    for (let i = 0; i < bits.length; i += 255) { const b = bits.slice(i, i + 255); parts.push(Buffer.from([b.length, ...b])); }
    parts.push(Buffer.from([0]));
  }
  parts.push(Buffer.from([0x3b]));
  return Buffer.concat(parts);
}

/* ---------- l'essai ---------- */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const ici = path.dirname(fileURLToPath(import.meta.url)), sortie = process.argv[2] || path.join(ici, 'essai');
  fs.mkdirSync(sortie, { recursive: true });
  const GLACE = [236, 241, 245];
  const cases = { 'glisse-E': dessiner(GLISSE), ...Object.fromEntries(FOULEE.map((P, k) => [`foulee-E-${k + 1}`, dessiner(P)])) };
  for (const [nom, c] of Object.entries(cases)) {
    fs.writeFileSync(path.join(sortie, nom + '.json'), JSON.stringify(c));
    fs.writeFileSync(path.join(sortie, nom + '.png'), png(image(LARGEUR, HAUTEUR, GLACE, [{ ...c, x: 0, y: 0, pal: palette(CLUBS.brique) }])));
  }
  // la planche × 4 : la glisse et les quatre temps, en brique, puis la glisse en marine et en blanc (le teint par club)
  const noms = Object.keys(cases), E = 4, bord = 8;
  const calques = noms.map((n, i) => ({ ...cases[n], x: bord + i * (LARGEUR * E + bord), y: bord, pal: palette(CLUBS.brique), e: E }));
  fs.writeFileSync(path.join(sortie, 'planche-x4.png'), png(image(bord + noms.length * (LARGEUR * E + bord), HAUTEUR * E + 2 * bord, GLACE, calques)));
  fs.writeFileSync(path.join(sortie, 'clubs-x4.png'), png(image(bord + 3 * (LARGEUR * E + bord), HAUTEUR * E + 2 * bord, GLACE,
    ['brique', 'marine', 'blanc'].map((k, i) => ({ ...cases['glisse-E'], x: bord + i * (LARGEUR * E + bord), y: bord, pal: palette(CLUBS[k]), e: E })))));
  // les palettes des trois clubs, pour la page de l'essai (le navigateur ne fait que poser les couleurs des lettres)
  fs.writeFileSync(path.join(sortie, 'palettes.json'), JSON.stringify(Object.fromEntries(Object.keys(CLUBS).map(k => [k, palette(CLUBS[k])]))));
  // la foulée en GIF, × 3, 8 images par seconde (chaque temps tenu 125 ms)
  const imgs = FOULEE.map((_, k) => image(LARGEUR * 3, HAUTEUR * 3, GLACE, [{ ...cases[`foulee-E-${k + 1}`], x: 0, y: 0, pal: palette(CLUBS.brique), e: 3 }]));
  fs.writeFileSync(path.join(sortie, 'foulee-E.gif'), gif(imgs, 12));
  console.log(sortie, Object.keys(cases).join(', '));
}
