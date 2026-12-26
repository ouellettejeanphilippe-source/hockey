/*
 * LES ANGLES DES REPRISES (JP, 25 déc. 2026 : *plusieurs angles de caméra replay et gameplay* ; docs/decisions.md). La même action revient sous un
 * autre angle, comme à la télé : un but de derrière le filet puis du plafond ; un arrêt, un poteau, une mise en échec d'en bas, sur la glace.
 * Une caméra ne bouge pas : son décor se peint une fois (js/glace-arene.js), les joueurs se dessinent dessus. Pur, sans dé — `check_tele`.
 */
import { L, W, COIN, LIGNE_BUT, FILET } from './physique.js';
import { viser } from './glace-arene.js';

/* Les `avant` dernières secondes de l'action, à `vitesse`, l'image qui se rapproche jusqu'à `fois`. */
const PASSES = { filet: { avant: 1.1, vitesse: 0.45, fois: 1.25 }, plafond: { avant: 0.9, vitesse: 0.45, fois: 1.3 }, glace: { avant: 1.1, vitesse: 0.4, fois: 1.2 } };
const COUCHE = { filet: 0.5, plafond: 0.6, glace: 0.6 };   // un écran couché voit moins haut : l'objectif s'ouvre d'autant
const RECUL = 7.5, MARGE = 0.9;   // d'en bas : à `RECUL` m de l'action, `MARGE` m en dedans de la bande
const angle = (genre, cle, o, vise, k, { w, h }) => ({ genre, cle: `${cle}|${w}x${h}`, C: viser(o, vise, h > w ? k : COUCHE[genre] * k, w, h), ...PASSES[genre] });

/* Le but au filet du bout `s` (1 ou -1). */
export const anglesDuBut = (s, ecran, couche = ecran.w > ecran.h) => [
  angle('filet', `filet${s}`, [s * (LIGNE_BUT + 3), 0.4 * s, 4], [s * (LIGNE_BUT - (couche ? 1.8 : 5)), 0, 0], 1.05, ecran),
  angle('plafond', `plafond${s}`, [s * (LIGNE_BUT - 3), 0, 17], [s * (LIGNE_BUT - (couche ? 3.01 : 5)), 0, 0], 1.1, ecran),
];
/* D'en bas, à hauteur d'homme : au filet du bout `s` (0 : ailleurs sur la glace, vu du centre), l'action étant en (x, y). */
export function angleDEnBas(s, { x, y }, ecran) {
  if (s) { const c = y > 0 ? -1 : 1; return angle('glace', `coin${s * c}${s}`, [s * (LIGNE_BUT - 3.5), c * 9.5, 2.2], [s * (LIGNE_BUT - 1.2), 0, 0.4], 1.6, ecran); }
  const a = Math.atan2(-y, -x || 0.01) + 0.6, borne = (v, m) => Math.max(-m, Math.min(m, v)), coin = COIN * 0.3;
  const o = [borne(x + RECUL * Math.cos(a), L / 2 - MARGE - coin), borne(y + RECUL * Math.sin(a), W / 2 - MARGE - coin), 1.9];
  return angle('glace', `glace${o.map(v => v.toFixed(1))}`, o, [x, y, 0.5], 1.3, ecran);
}

/*
 * Au sifflet, la mise en jeu qui se prépare au point `p` : d'en bas, derrière un des centres, le filet au fond ; et de côté, des gradins. Le point
 * est au tiers de l'image, au-dessus de la stat qui en prend le milieu ; couché, au quart de la largeur, la stat à sa droite.
 */
const TIERS = 0.35;
export function anglesDeLArret(p, { w, h }) {
  const s = Math.sign(p.x) || 1, haut = h > w;
  const vue = (genre, o, [x, y], k) => {
    k *= haut ? 1 : COUCHE.glace;
    const d = Math.hypot(x - o[0], y - o[1]), a = Math.atan2(o[2], d) + (haut ? Math.atan((0.5 - TIERS) * h / (k * w)) : -0.05), b = Math.atan2(y - o[1], x - o[0]) - (haut ? 0 : Math.atan(0.24 / k));   // plongée d'un peu plus que le point ; couché, tournée vers sa droite
    return { genre, cle: `${genre}${x.toFixed(1)}|${y.toFixed(1)}|${w}x${h}`, C: viser(o, [o[0] + Math.cos(b), o[1] + Math.sin(b), o[2] - Math.tan(a)], k, w, h) };
  };
  return [vue('point', [p.x - s * 13, p.y * 0.7, 4.5], [p.x, p.y], 1.35), vue('cote', [p.x * 0.95, Math.max(-23, p.y - 22), 12], [p.x, p.y], p.y < 0 ? 1.4 : 1.75)];
}

/* LE FILET EN PERSPECTIVE, de quelque bord qu'on le regarde : `lieu(x, y, z)` : un point de l'aréna à l'image. */
export function dessinerLeFilet(g, lieu, s, { rouge, sombre, maille }) {
  const l = FILET.large / 2, pt = (d, y, z) => lieu(s * (LIGNE_BUT + d), y, z), fond = FILET.profond, haut = 0.45 * fond;   // le dessus, moins profond que la base
  const trait = (e, c, ...p) => { g.lineWidth = Math.max(0.6, e * p[0].k); g.strokeStyle = c; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.stroke(); };
  g.lineCap = g.lineJoin = 'round';
  g.globalAlpha = 0.3; g.fillStyle = '#fff';
  for (const F of [[[haut, -l, FILET.haut], [haut, l, FILET.haut], [fond, l, 0], [fond, -l, 0]], [[0, -l, FILET.haut], [0, l, FILET.haut], [haut, l, FILET.haut], [haut, -l, FILET.haut]], ...[-l, l].map(y => [[0, y, FILET.haut], [haut, y, FILET.haut], [fond, y, 0], [0, y, 0]])]) {
    g.beginPath(); F.forEach((q, i) => { const p = pt(...q); if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }); g.fill();
  }
  g.globalAlpha = 0.85;
  for (let i = 1; i < 18; i++) { const y = -l + 2 * l * i / 18; trait(0.018, maille, pt(0, y, FILET.haut), pt(haut, y, FILET.haut), pt(fond, y, 0)); }
  for (let i = 0; i <= 12; i++) { const u = i / 12, d = haut + (fond - haut) * u, z = FILET.haut * (1 - u); trait(0.018, maille, pt(0, -l, z), pt(d, -l, z), pt(d, l, z), pt(0, l, z)); }
  g.globalAlpha = 1;
  trait(0.1, sombre, pt(0, -l, 0), pt(fond, -l, 0), pt(fond, l, 0), pt(0, l, 0));
  trait(0.09, rouge, pt(0, -l, 0), pt(0, -l, FILET.haut), pt(0, l, FILET.haut), pt(0, l, 0));
}
