/*
 * LA FOULE DE SUR GLACE (JP, 22 déc. 2026 : « foule principalement couleur domicile » ; docs/decisions.md). Pur, sans DOM :
 * l'écran (js/sur-glace.js) la peint une fois par match avec, et `check_foule` rejoue les mêmes fonctions en Node.
 *
 * Qui est là (`PARTS`) : l'aréna est aux locaux, leur couleur et leur seconde ; les visiteurs tiennent UNE poche, dans un coin ;
 * quelques neutres. Ce qu'elle fait (`etatDeFoule`) ne lit que ce que le match sait déjà : rien n'entre dans le moteur, et le
 * hasard d'ici est `hache`, jamais un dé du match. Chaque pose est une image rendue d'avance ; l'écran en choisit une.
 */
import { ATLAS_FOULE, paletteDeFoule } from './arena-art.js';
import { L, W, COIN } from './physique.js';
import { HAUT, auSol, enLong, leve, travers } from './glace-camera.js';
import { hache } from './util.js';

export const VITRE = { plinthe: 0.14, bande: 0.43, lisse: 0.57, vitre: 0.85 };   // de la glace vers les gradins, m
const CASE = { large: 10, profond: 13 };   // un partisan, en pixels de sprite
const RANGS = 0.62 * 6.6;                  // jusqu'où vont les rangs, m derrière la vitre
/* Hors de la poche : les neutres, le reste est aux locaux (`seconde` : la part d'entre eux dans la seconde couleur). La poche :
   un arc autour d'un coin (`centre`, `demi` : en tours du pourtour), où presque tout le monde est aux visiteurs. */
const PARTS = { vide: 0.05, neutres: 0.09, seconde: 0.32, poche: { centre: -0.125, demi: 0.03, visiteurs: 0.92 } };
/* Jamais plus voyante que les joueurs : tout ce qui est assis dans l'ombre de l'aréna perd cette part de sa clarté. */
const OMBRE = 0.8;
const NEUTRES = [[44, 49, 64], [74, 79, 92], [122, 116, 102], [150, 143, 130]];
const BLANC = [232, 228, 216];   // le chandail blanc des visiteurs, quand leurs couleurs sont celles des locaux
export const ECART = 0.13;       // deux chandails de foule se distinguent à partir de cet écart (OKLab)

export const rvb = c => (Array.isArray(c) ? c : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
export const mele = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
/* La distance signée au bord de la glace (le rectangle aux coins arrondis) : négative dedans. */
export function horsGlace(x, y) {
  const qx = Math.abs(x) - (L / 2 - COIN), qy = Math.abs(y) - (W / 2 - COIN);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - COIN;
}
/* L'écart entre deux couleurs comme l'œil le voit (OKLab). */
export function ecartDeCouleur(a, b) {
  const lab = c => {
    const [r, g, bl] = rvb(c).map(v => { const u = v / 255; return u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4; });
    const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * bl), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * bl), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.6300 * bl);
    return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.9780 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
  };
  const p = lab(a), q = lab(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}
/* Les deux chandails des visiteurs : leur couleur, sinon leur seconde, sinon leur blanc, sinon le plus loin de la couleur des
   locaux — la poche se voit toujours, même Détroit chez Montréal. */
export function chandailsDesVisiteurs([loc], [principale, seconde]) {
  const choix = [principale, seconde, BLANC, mele(rvb(principale), [0, 0, 0], 0.6)].map(rvb), loin = c => ecartDeCouleur(c, loc);
  const bons = choix.slice(0, 3).filter(c => loin(c) >= ECART);
  if (!bons.length) bons.push([...choix].sort((a, b) => loin(b) - loin(a))[0]);
  return [bons[0], bons[1] || bons[0]];
}
/* La palette d'un partisan : son chandail en quatre tons, la peau et les cheveux du dessin, et le siège — bleu marine sur les
   planches — à la couleur de l'aréna. */
function palette(chandail, siege) {
  const c = rvb(chandail), p = paletteDeFoule([mele(c, [0, 0, 0], 0.62), mele(c, [0, 0, 0], 0.32), c, mele(c, [255, 255, 255], 0.2)]);
  for (const k in p) {
    const [r, , b] = p[k];
    if (!'0123'.includes(k) && b > r + 14) p[k] = mele(siege, [0, 0, 0], 1 - Math.min(1, b / 90));   // un bleu du siège : la même clarté, sa teinte
    p[k] = p[k].map(v => v * OMBRE);
  }
  return p;
}
/* Le banc et le cachot, devant les gradins d'un côté : personne n'y est assis. */
const auBanc = (x, y, h) => h < VITRE.vitre + 2.1 && ((y > W / 2 && Math.abs(x) < 14.5) || (y < -W / 2 && Math.abs(x) < 5.5));
/* Où l'on est autour de l'aréna, en tours : 0 au bout droit, ±0,25 au milieu d'un côté. */
const pourtour = (x, y) => Math.atan2(y / W, x / L) / (2 * Math.PI);

const VIF = 0.25;   // la part des partisans qui ne tiennent pas en place

/*
 * LES PLACES : une case par partisan, du fond de l'écran vers l'avant (celui de devant passe par-dessus). `G` : la vue de la
 * caméra ; `n` : les pixels par mètre ; (nx, ny) : l'image de la glace vue de haut.
 */
export function placesDeFoule({ G, n, nx, ny }) {
  const debout = G.axe === 'debout', { large, profond } = CASE, di = debout ? profond : large, dj = debout ? large : profond, places = [];
  for (let j = 0; j + dj <= ny; j += dj) for (let i = 0; i + di <= nx; i += di) {
    const x = (i + di / 2 - nx / 2) / n, y = (j + dj / 2 - ny / 2) / n, h = horsGlace(x, y);
    // la demi-diagonale garde le dessin entier derrière la vitre
    if (h < VITRE.vitre + Math.hypot(large, profond) / (2 * n) || h > VITRE.vitre + RANGS || auBanc(x, y, h)) continue;
    const r = hache(i, j);
    if (r < PARTS.vide) continue;
    const u = (r - PARTS.vide) / (1 - PARTS.vide), t = hache(j, i), P = PARTS.poche;
    const camp = Math.abs(pourtour(x, y) - P.centre) < P.demi && u < P.visiteurs ? 'visiteurs' : u > 1 - PARTS.neutres ? 'neutres' : 'locaux';
    // aux bouts de l'écran, on les voit de face (au fond) ou de dos (de près) ; sur les côtés, de profil, tournés vers la glace
    const bout = (Math.abs(x) - (L / 2 - COIN) > Math.abs(y) - (W / 2 - COIN)) === debout;
    places.push({ i, j, x, y, h, z: (HAUT.gradins + (h - VITRE.vitre) * HAUT.pente) * leve(G, enLong(G, x, y)), camp, ton: t, seconde: t < PARTS.seconde,
      vue: bout ? (enLong(G, x, y) > 0 ? 'face' : 'dos') : 'profil', miroir: !bout && travers(G, x, y) > 0, geste: hache(j + 11, i) < 0.35 ? 1 : 0, sorte: hache(i + 7, j), pair: hache(i, j, 'pas') < 0.5 ? 0 : 1, vif: hache(i, j, 'vif') < VIF });
  }
  return places.sort((a, b) => enLong(G, b.x, b.y) - enLong(G, a.x, a.y));
}

/*
 * LES POSES, une image chacune. `assise` ; `fete` (deux temps) : but des locaux, eux et les neutres debout, les bras en l'air ;
 * `figee` : but des visiteurs, leur poche debout, tout le reste assis et sans un geste (JP, 21 déc. 2026 : *la foule de l'équipe
 * qui reçoit ne se lève pas*) ; `tendue` : la fin d'un match serré, les locaux se lèvent un à un et ne bougent plus ;
 * `vive` : l'assise, ceux qui ne tiennent pas en place soulevés d'un pixel et tournés de l'autre côté, la même personne (`agite`) ;
 * `serviettes` (deux temps), en séries seulement. En séries, la fête a aussi ses serviettes.
 */
export const POSES = ['assise', 'vive', 'fete0', 'fete1', 'figee', 'tendue'];
export const POSES_SERIES = [...POSES, 'serviettes0', 'serviettes1'];
const DEBOUT = 3;   // px : ce qu'une personne debout gagne sur une assise
function gesteDe(q, pose, series) {
  const temps = pose.endsWith('1') ? 1 : 0, chez = q.camp === 'locaux', serviette = series && chez && q.ton > 0.5;
  if (pose === 'assise') return { haut: 0, geste: q.geste };
  if (pose === 'vive') return q.vif ? { haut: 1, geste: q.geste, tourne: true } : { haut: 0, geste: q.geste };
  if (pose === 'figee') return q.camp === 'visiteurs' ? { haut: DEBOUT, geste: 1 } : { haut: 0, geste: 0 };
  if (pose === 'tendue') return chez && q.sorte < 0.6 ? { haut: DEBOUT, geste: 0 } : { haut: 0, geste: 0 };
  if (pose.startsWith('serviettes')) return { haut: serviette ? 1 : 0, geste: q.geste, serviette: serviette && (q.pair ^ temps ? 1 : -1) };
  return q.camp === 'visiteurs' ? { haut: 0, geste: 0 } : { haut: DEBOUT - (q.pair ^ temps), geste: 1, serviette: serviette && (q.pair ^ temps ? 1 : -1) };
}

/*
 * PEINDRE UNE POSE dans `data` (les pixels RVBA de la glace vue de haut). `locaux`, `visiteurs` : [couleur, seconde] des clubs.
 */
export function peindreFoule(data, places, pose, { G, nx, ny, n, locaux, visiteurs, series = false }) {
  const { large, profond } = CASE, debout = G.axe === 'debout', di = debout ? profond : large, dj = debout ? large : profond;
  const siege = mele(rvb(locaux[0]), [30, 32, 40], 0.45), pal = new Map();
  const de = c => { const k = String(c); if (!pal.has(k)) pal.set(k, palette(c, siege)); return pal.get(k); };
  const eux = chandailsDesVisiteurs(locaux, visiteurs);
  // la serviette : la plus claire des deux couleurs du club ; un club tout en foncé la prend crème, ourlée de sa couleur
  const clair = c => { const [r, g, b] = rvb(c); return 0.3 * r + 0.59 * g + 0.11 * b; };
  const [pale, fonce] = [...locaux].sort((a, b) => clair(b) - clair(a)).map(rvb), creme = clair(pale) < 120;
  const tissu = (creme ? BLANC : pale).map(v => v * 0.85), ourlet = (creme ? pale : fonce).map(v => v * 0.85);
  // un pixel de la case (a : vers le bas de l'écran, b : vers la droite) ; ce qui dépasse en haut reste dans les gradins
  const point = (q, a, b, c) => {
    const p = auSol(G, b - (large - 1) / 2, (profond - 1) / 2 - a), i = Math.round(q.i + (di - 1) / 2 + p.x), j = Math.round(q.j + (dj - 1) / 2 + p.y);
    if (i < 0 || j < 0 || i >= nx || j >= ny) return;
    if (a < 0) { const x = (i + 0.5 - nx / 2) / n, y = (j + 0.5 - ny / 2) / n, h = horsGlace(x, y); if (h < VITRE.vitre + 1 / n || auBanc(x, y, h)) return; }
    const o = (j * nx + i) * 4;
    data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2];
  };
  const serviettes = [];
  for (const q of places) {
    const { haut, geste, serviette, tourne = false } = gesteDe(q, pose, series), groupe = ATLAS_FOULE[q.vue][geste], sprite = groupe[Math.floor(q.sorte * groupe.length)];
    const p = de(q.camp === 'locaux' ? locaux[q.seconde ? 1 : 0] : q.camp === 'visiteurs' ? eux[q.seconde ? 1 : 0] : NEUTRES[Math.floor(q.ton * NEUTRES.length)]);
    for (let a = 0; a < profond + haut; a++) for (let b = 0; b < large; b++) {
      const jambes = a >= profond, c = p[sprite[Math.min(a, profond - 1)][q.miroir !== tourne ? large - 1 - b : b]];
      point(q, a - haut, b, jambes ? c.map(v => v * 0.5) : c);
    }
    if (serviette) serviettes.push([q, haut, serviette]);
  }
  // les serviettes par-dessus tout le monde : au bout du bras, d'un côté puis de l'autre
  for (const [q, haut, sens] of serviettes) {
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
      if ((a === 0 && b === 0) || (a === 3 && b === 3)) continue;
      point(q, a - haut - 2, (sens > 0 ? 6 : 0) + b, a === 3 || b === (sens > 0 ? 3 : 0) ? ourlet : tissu);
    }
  }
}

/* La fin d'un match serré : un but d'écart au plus, au bout de la 3e (son dernier quart, de 30 à 60 s), en prolongation ou aux
   tirs de barrage. */
export function finSerree(M) {
  if (!M || M.fini || Math.abs(M.pointage.A - M.pointage.B) > 1) return false;
  return !!(M.prolongation || M.fusillade) || (M.periode >= 3 && M.reste <= Math.min(60, Math.max(30, M.duree / 4)));
}
const PAS = 345;   // ms : le balancement de la fête et des serviettes
/*
 * CE QUE LA FOULE FAIT : une pose. `but` : le club qui vient de compter, tant qu'on le fête (null sinon) ; `arret` : le jeu est
 * arrêté ou la rondelle va tomber ; `reduit` : le téléphone demande moins de mouvement, un seul temps.
 */
export function etatDeFoule({ match: M = null, locaux, but = null, arret = false, t = 0, reduit = false }) {
  const temps = reduit ? 0 : Math.floor(t / PAS) % 2;
  const marqueur = but || (M && M.fini ? M.vainqueur : null);
  if (marqueur) return !M || marqueur === locaux ? `fete${temps}` : 'figee';
  if (finSerree(M)) return 'tendue';
  return M && M.series && arret ? `serviettes${temps}` : 'assise';
}

/*
 * CHACUN À SON HEURE (JP, 23 déc. 2026 : *ajouter frames à la foule*). `autreTemps` : l'image où prendre ceux qui bougent, par-dessus
 * la pose du moment ; null, personne ne bouge (figée, tendue). `agite` : cette personne-là, maintenant ? Chacune change toutes les
 * `CHACUN.pas` ms, décalée des autres ; plus de monde bouge quand le jeu est arrêté.
 */
const CHACUN = { pas: 640, jeu: 0.3, arret: 0.55 };
export const autreTemps = pose => ({ assise: 'vive', fete0: 'fete1', fete1: 'fete0' })[pose] || null;
export const agite = (q, t, arret = false) => q.vif && hache(q.i, q.j, Math.floor(t / CHACUN.pas + q.sorte)) < (arret ? CHACUN.arret : CHACUN.jeu);

/*
 * LES FLASHS DES PHOTOS, à la mise en jeu et aux tirs de barrage : au plus un par créneau de `ecart` ms dans TOUT l'écran —
 * trois au plus dans une seconde, jamais deux à la fois —, un sur quatre sauté pour que ça ne batte pas la mesure. Rien quand
 * le téléphone demande moins de mouvement. Rend son numéro (`k`), son tirage (`lequel`, 0 à 1 : l'écran y prend une place
 * qu'on voit) et sa force, ou null.
 */
export const FLASHS = { ecart: 420, duree: 90, manque: 0.25 };
export function flashDePhoto(t, reduit = false) {
  const k = Math.floor(t / FLASHS.ecart), reste = t - k * FLASHS.ecart;
  if (reduit || reste >= FLASHS.duree || hache(k, 'flash') < FLASHS.manque) return null;
  return { k, lequel: hache(k, 'place'), force: 1 - 0.5 * reste / FLASHS.duree };
}
