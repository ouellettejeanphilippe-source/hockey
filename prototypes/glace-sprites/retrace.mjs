/*
 * L'ÉTAPE 1 DE CODIXEL (docs/cahier-sprites-glace.md § 10 ; JP, 20 déc. 2026 : *Partir de tes dessins actuels*) : la glisse
 * vers la droite refaite à partir de la planche de 96 px d'aujourd'hui (js/foulees.js, la vue E, le temps 0), montée à la
 * case du cahier (128 × 192, le joueur ≈ 108 px) sans flou :
 *
 *   1. Scale2x (EPX) sur les LETTRES : chaque pixel devient quatre, les diagonales s'affinent au lieu de faire des marches,
 *      aucune couleur n'est inventée ; les lettres restent des lettres, donc le masque du club tient.
 *   2. La passe à la main, à la nouvelle résolution : le contour noir, doublé par Scale2x, revient à 1 px dehors (le pixel
 *      de contour qui ne touche pas le vide prend le ton sombre de la matière voisine) et se teinte de la matière qu'il
 *      borde ; un liseré de lumière en haut à gauche (le bord éclairé un ton plus clair) ; les tons isolés rangés.
 *   3. La palette sobre d'époque (les couleurs du club ternies, la rampe à teinte décalée).
 *
 *   node prototypes/glace-sprites/retrace.mjs [dossier]      CODIXEL=<…/skills/codixel/core/pixel.js> pour la planche
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { FOULEES_GLACE } from '../../js/foulees.js';

const ici = path.dirname(fileURLToPath(import.meta.url)), sortie = process.argv[2] || path.join(ici, 'etape1');
const P = createRequire(import.meta.url)(process.env.CODIXEL || path.join(os.homedir(), '.claude/skills/codixel/core/pixel.js'));
fs.mkdirSync(sortie, { recursive: true });

/* ---------- la planche d'aujourd'hui, en lettres ---------- */
const deplier = l => l.replace(/\d+/g, n => '.'.repeat(+n));
const source = FOULEES_GLACE[2][0].split('|').map(deplier).map(l => l.padEnd(96, '.').slice(0, 96));
while (source.length < 96) source.push('.'.repeat(96));
const ANCRE_96 = [39, 76];   // les patins de la vue E (`REPERES`, js/sur-glace.js)

/* ---------- 1. Scale2x sur les lettres ---------- */
function scale2x(L) {
  const h = L.length, w = L[0].length, at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '.' : L[y][x]);
  const O = Array.from({ length: h * 2 }, () => new Array(w * 2));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = at(x, y), a = at(x, y - 1), b = at(x + 1, y), c = at(x - 1, y), d = at(x, y + 1);
    let e1 = p, e2 = p, e3 = p, e4 = p;
    if (c === a && c !== d && a !== b) e1 = a;
    if (a === b && a !== c && b !== d) e2 = b;
    if (d === c && d !== b && c !== a) e3 = c;
    if (b === d && b !== a && d !== c) e4 = d;
    O[2 * y][2 * x] = e1; O[2 * y][2 * x + 1] = e2; O[2 * y + 1][2 * x] = e3; O[2 * y + 1][2 * x + 1] = e4;
  }
  return O;
}

/* ---------- 2. la passe à la main ---------- */
// Les lettres des planches d'aujourd'hui, par matière, du ton clair au sombre ; le contour de chaque matière.
const RAMPES = { chandail: ['u', 'j', 'J', 'd', 'c', 'i'], casque: ['U', 'h', 'H', 'A'], culotte: ['p', 'P'], peau: ['S', 's'], bande: ['T', 'a'], gant: ['G'], patin: ['K'], jambiere: ['W', 'Q', 'q'], acier: ['r', 'v'], baton: ['B', 'E', 'b'] };
const MATIERE = {}; for (const [m, l] of Object.entries(RAMPES)) l.forEach(x => (MATIERE[x] = m));
const plusSombre = l => { const r = RAMPES[MATIERE[l]]; return r ? r[Math.min(r.length - 1, r.indexOf(l) + 1)] : l; };
const plusClair = l => { const r = RAMPES[MATIERE[l]]; return r ? r[Math.max(0, r.indexOf(l) - 1)] : l; };
const CONTOUR = { chandail: 'Y', casque: 'Z', bande: 'Y' };   // le contour teinté du chandail et du casque ; ailleurs, un brun très foncé (k)
function passe(G) {
  const h = G.length, w = G[0].length, at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '.' : G[y][x]);
  const V4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], vide = l => l === '.' || l === 'o';
  const corps = l => !vide(l) && l !== 'k';
  // a. le contour ramené à 1 px : un « k » qui ne touche pas le vide prend le ton sombre de la matière voisine la plus présente
  let A = G.map(r => r.slice());
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (G[y][x] !== 'k' || V4.some(([a, b]) => vide(at(x + a, y + b)))) continue;
    const n = {}; V4.forEach(([a, b]) => { const l = at(x + a, y + b); if (corps(l)) n[l] = (n[l] || 0) + 1; });
    const best = Object.entries(n).sort((p, q) => q[1] - p[1])[0];
    if (best) A[y][x] = plusSombre(best[0]);
  }
  // b. le contour dehors teinté de la matière qu'il borde (pas de noir partout) ; noir gardé sous les patins
  const B = A.map(r => r.slice()), atA = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '.' : A[y][x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (A[y][x] !== 'k') continue;
    const n = {}; [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].forEach(([a, b]) => { const l = atA(x + a, y + b); if (corps(l)) n[MATIERE[l] || l] = (n[MATIERE[l] || l] || 0) + 1; });
    const m = Object.entries(n).sort((p, q) => q[1] - p[1])[0];
    if (m && CONTOUR[m[0]]) B[y][x] = CONTOUR[m[0]];
  }
  // c. le liseré de lumière : le pixel du corps dont le voisin en haut ou à gauche est le contour ou le vide, un ton plus clair
  const C = B.map(r => r.slice()), atB = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '.' : B[y][x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const l = B[y][x]; if (!corps(l) || !['chandail', 'casque', 'bande'].includes(MATIERE[l])) continue;
    const haut = atB(x, y - 1), gauche = atB(x - 1, y);
    const bord = v => vide(v) || v === 'k' || v === 'Y' || v === 'Z';
    if (bord(haut) && (bord(gauche) || MATIERE[gauche] === MATIERE[l])) C[y][x] = plusClair(l);
  }
  // d. les tons isolés : un pixel seul de son ton au milieu d'une autre lettre de sa matière prend celle de ses voisins
  const D = C.map(r => r.slice()), atC = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '.' : C[y][x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const l = C[y][x]; if (!corps(l)) continue;
    const vs = V4.map(([a, b]) => atC(x + a, y + b));
    if (vs.every(v => v === vs[0]) && vs[0] !== l && MATIERE[vs[0]] === MATIERE[l]) D[y][x] = vs[0];
  }
  return D;
}

/* ---------- 3. la palette sobre ---------- */
const rvb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const clarte = c => (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255;
const ton = (h, k) => {
  const c = rvb(h), l = clarte(c);
  if (k > 0) { const plus = 255 * k * 0.5 * (1 - l); return [c[0] * (1 + k) + plus * 1.12, c[1] * (1 + k) + plus, c[2] * (1 + k) + plus * 0.82].map(v => Math.min(255, v)); }
  const f = 1 + k * (1 - 0.35 * l); return [c[0] * f * 0.95, c[1] * f, Math.max(0, c[2] * f * 1.05 - 12 * k)].map(v => Math.max(0, Math.min(255, v)));
};
const terne = (h, part) => { const c = rvb(h), g = (c[0] + c[1] + c[2]) / 3; return '#' + c.map(v => Math.round(v + (g - v) * part).toString(16).padStart(2, '0')).join(''); };
export function palette(club) {
  const bg = terne(club.chandail, 0.16), cr = terne(club.bande, 0.1), pa = terne(club.culotte, 0.1), ca = terne(club.casque, 0.16);
  return { u: ton(bg, 0.55), j: ton(bg, 0.28), J: rvb(bg), d: ton(bg, -0.25), c: ton(bg, -0.48), i: ton(bg, -0.38), T: rvb(cr), a: ton(cr, -0.3),
    U: ton(ca, 0.7), h: ton(ca, 0.3), H: rvb(ca), A: ton(ca, -0.42), p: ton(pa, 0.4), P: rvb(pa), S: rvb('#e0b48e'), s: rvb('#b98a66'),
    G: rvb('#6e4b2c'), K: rvb('#24242a'), W: rvb('#f3ecdc'), Q: rvb('#dedad0'), q: rvb('#a9a69e'), r: rvb('#aab3c4'), v: rvb('#4d5468'),
    B: rvb('#b98a4c'), E: rvb('#6f5025'), b: rvb('#1d1d22'), k: rvb('#221a1e'), Y: ton(bg, -0.66), Z: ton(ca, -0.66), o: null };
}
export const BRIQUE = { chandail: '#9e2a2b', bande: '#e9dfc4', casque: '#9e2a2b', culotte: '#2b2427' };

/* ---------- la case du cahier : 128 × 192, les patins à (52, 152) ---------- */
const double = scale2x(source), fini = passe(double);
const ANCRE = [52, 152], dx = ANCRE_96[0] * 2 - ANCRE[0], dy = ANCRE_96[1] * 2 - ANCRE[1];
const lignes = Array.from({ length: 192 }, (_, y) => Array.from({ length: 128 }, (_, x) => { const r = fini[y + dy]; return (r && r[x + dx]) || '.'; }).join(''));
fs.writeFileSync(path.join(sortie, 'glisse-E.json'), JSON.stringify({ largeur: 128, hauteur: 192, ancre: ANCRE, lignes }));

/* ---------- montrer : la planche d'aujourd'hui × 4, la nouvelle × 2 (la même taille à l'écran), puis à 1 : 1 ---------- */
const GLACE = [236, 241, 245];
function tampon(L, pal, e = 1) {
  const h = L.length, w = L[0].length, b = new P.Buf(w * e, h * e); b.clear(GLACE);
  L.forEach((r, y) => [...r].forEach((l, x) => { const c = pal[l]; if (c && l !== '.') b.rect(x * e, y * e, x * e + e, y * e + e, c.map(Math.round)); }));
  return b;
}
const pal = palette(BRIQUE);
// la palette pour la page de l'essai (le navigateur ne fait que poser les couleurs des lettres)
fs.writeFileSync(path.join(sortie, 'palette-brique.json'), JSON.stringify(Object.fromEntries(Object.entries(pal).map(([l, c]) => [l, c && '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')]))));
const avant = tampon(source, pal), apres = tampon(lignes, pal), brut = tampon(double, pal);
P.save(P.sheet([{ buf: avant, label: 'AUJOURD HUI 96 X4', scale: 4 }, { buf: brut, label: 'SCALE2X SEUL X2', scale: 2 }, { buf: apres, label: 'RETRACE X2', scale: 2 }, { buf: avant, label: '1:1', scale: 1 }, { buf: apres, label: '1:1', scale: 1 }], { gap: 8 }), path.join(sortie, 'etape1.png'));
P.save(apres, path.join(sortie, 'glisse-E.png'));
// les mesures de Codixel : le contour (les bosses, les bandes d'un pixel, les trous), les couleurs
const masque = tampon(lignes.map(r => r.replace(/o/g, '.')), pal);
const bords = P.edgeCheck(masque), comptes = P.colorCount(masque);
const haut = (() => { let a = 192, z = 0; lignes.forEach((r, y) => { if (/[^.o]/.test(r)) { a = Math.min(a, y); z = Math.max(z, y + 1); } }); return z - a; })();
console.log(JSON.stringify({ haut, bosses: bords.nubs.length, bandes: bords.strips.length, trous: bords.holes.length, couleurs: comptes.length - 1 }));
