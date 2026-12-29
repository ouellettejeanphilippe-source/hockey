/*
 * SUR GLACE, OÙ L'ON JOUE (JP, 29 déc. 2026 : *je veux ce niveau de polish, de personnalité, de fun, de variation*). Pur, sans DOM.
 * Tous les matchs se jouaient dans la même aréna, qu'on reçoive en 1976 ou en 2026 : seules les couleurs changeaient. Le lieu suit
 * maintenant la saison du club qui reçoit ; la glace dehors se choisit. Rien n'en entre dans le moteur : la glace est la même partout.
 *
 *   glace      ses quatre tons, du plus clair au plus sombre        bord, lampe, reflet   l'éclairage (js/glace-lumiere.js)
 *   bande      les annonces : 'nue', 'peinte', 'ecran'             plinthe               le bas de la bande
 *   siege      le ton vers lequel tirent les gradins, et combien   foule                 { neutres, tons, clarte }
 *   lueur      les écrans de la bande se reflètent jusqu'à tant de mètres
 *   air        ce qui flotte : 'fumee', 'neige'
 */
export const LIEUX = {
  forum: {
    glace: ['#f7f4ea', '#eeebe0', '#e2e0d6', '#c9c8bf'], bord: 'rgba(92,70,38,0.34)', lampe: 'rgba(255,244,214,0.62)', reflet: 'rgba(255,240,205,0.26)',
    bande: 'nue', plinthe: [214, 178, 62], siege: [[92, 52, 30], 0.55], foule: { neutres: 0.62, tons: [[58, 52, 50], [92, 78, 62], [120, 104, 82], [70, 74, 84]], clarte: 0.84 }, air: 'fumee',
  },
  colisee: { bande: 'peinte' },   // de 1980 à 2004 : l'aréna d'avant ce fichier, au pixel près
  centre: {
    glace: ['#fbfdff', '#eef5fb', '#dde9f4', '#b4cbe0'], bord: 'rgba(10,26,62,0.42)', lampe: 'rgba(255,255,255,0.8)', reflet: 'rgba(255,255,255,0.3)',
    bande: 'ecran', lueur: 3.2, plinthe: [233, 187, 28], siege: [[14, 16, 26], 0.6], foule: { clarte: 0.58 },
  },
  dehors: {
    glace: ['#cddff0', '#b9d0e6', '#a3bedb', '#7d9cc2'], bord: 'rgba(10,22,66,0.62)', lampe: 'rgba(255,236,190,0.55)', reflet: 'rgba(255,240,206,0.2)',
    bande: 'nue', plinthe: [233, 187, 28], siege: [[52, 66, 96], 0.6], neige: true, foule: { neutres: 0.3, tons: [[62, 74, 104], [104, 58, 52], [84, 92, 78], [126, 118, 108]], clarte: 0.72, tuques: true }, air: 'neige',
  },
};
/* Le lieu d'un match : celui qu'on a choisi, sinon celui de la saison du club qui reçoit ('1976-77'). */
export function lieuDuMatch(saison, choisi) {
  if (choisi === 'dehors') return 'dehors';
  const an = parseInt(saison, 10) || 1990;
  return an < 1980 ? 'forum' : an < 2005 ? 'colisee' : 'centre';
}
/*
 * CE QUI FLOTTE dans l'air, à l'heure `t` (ms), sur un écran `w` × `h` (px) : [{ x, y, c : le côté, a : la force }]. La neige a trois
 * profondeurs ; `ox`, `oy` : de combien la caméra a bougé, pour que les flocons restent dans le monde au lieu de coller à l'écran.
 */
const tour = (v, n) => ((v % n) + n) % n;
export function flocons(t, w, h, ox, oy, combien = 130) {
  const l = [];
  for (let i = 0; i < combien; i++) {
    const p = i % 3, u = (i * 0.6180339887) % 1, v = (i * 0.7548776662) % 1, vit = 26 + 22 * p, s = t / 1000;
    l.push({ x: tour(u * w + ox * (0.7 + 0.2 * p) + s * (9 + 7 * p) + 9 * Math.sin(s * 0.9 + i), w), y: tour(v * h + oy * (0.7 + 0.2 * p) + s * vit, h), c: 2 + p, a: 0.62 + 0.18 * p });
  }
  return l;
}
