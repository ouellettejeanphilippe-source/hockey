/*
 * LA FOULE DE SUR GLACE (JP, 22 déc. 2026 : « foule principalement couleur domicile » ; docs/decisions.md). Pur, sans DOM :
 * l'écran (js/sur-glace.js) la peint une fois par match avec, et `check_foule` rejoue les mêmes fonctions en Node.
 *
 * Qui est là (`PARTS`) : l'aréna est aux locaux, leur couleur et leur seconde ; les visiteurs tiennent UNE poche, dans un coin ;
 * quelques neutres. Ce qu'elle fait (`etatDeFoule`) ne lit que ce que le match sait déjà : rien n'entre dans le moteur, et le
 * hasard d'ici est `hache`, jamais un dé du match. Chaque pose est une image rendue d'avance ; l'écran en choisit une.
 */
import { L, W, COIN } from './physique.js';
import { HAUT, enLong, leve, travers } from './glace-camera.js';
import { PARTISAN, TETES, PEAUX, CHEVEUX, partisan, teintes } from './glace-partisans.js';
import { hache } from './util.js';

export const VITRE = { plinthe: 0.14, bande: 0.43, lisse: 0.57, vitre: 0.85 };   // de la glace vers les gradins, m
/* Les rangs, m derrière la vitre (le premier, d'un rang à l'autre ; un siège ; `pres` : de combien ils reculent au bout de près) ; une allée tous les `ecart` m du tour, au plus près. */
export const RANGS = { premier: 0.55, creux: 0.8, nombre: 5, siege: 0.6, pres: 1.1 }, ALLEES = { ecart: 9, large: 1 };
/* Hors de la poche : les neutres, le reste est aux locaux (`seconde` : la part d'entre eux dans la seconde couleur). La poche :
   un arc autour d'un coin (`centre`, `demi` : en tours du pourtour), où presque tout le monde est aux visiteurs. */
const PARTS = { vide: 0.05, neutres: 0.09, seconde: 0.32, poche: { centre: -0.125, demi: 0.034, visiteurs: 0.92 } };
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
/*
 * LE TOUR DE L'ARÉNA, en mètres le long de la bande : du milieu du bout droit (x > 0), par les coins, jusqu'au même point. `ouSurLeTour` :
 * où l'on est sur le tour ; `auTour` : le point à `h` m de la bande à cet endroit.
 */
const DX = L / 2 - COIN, DY = W / 2 - COIN, ARC = COIN * Math.PI / 2;
export const TOUR = 4 * (DX + DY + ARC);
export function ouSurLeTour(x, y) {
  const coin = (cx, cy, de) => COIN * ((Math.atan2(y - cy, x - cx) - de + 4 * Math.PI) % (2 * Math.PI));
  if (Math.abs(y) <= DY && x > 0) return (y + TOUR) % TOUR;
  if (Math.abs(x) <= DX && y > 0) return DY + ARC + DX - x;
  if (Math.abs(y) <= DY) return 2 * DX + 2 * DY + 2 * ARC - y;
  if (Math.abs(x) <= DX) return 3 * DY + 3 * ARC + 3 * DX + x;
  if (x > 0 && y > 0) return DY + coin(DX, DY, 0);
  if (y > 0) return DY + ARC + 2 * DX + coin(-DX, DY, Math.PI / 2);
  if (x < 0) return 3 * DY + 2 * ARC + 2 * DX + coin(-DX, -DY, Math.PI);
  return 3 * DY + 3 * ARC + 4 * DX + coin(DX, -DY, 1.5 * Math.PI);
}
function auTour(s, h) {
  const bouts = [[2 * DY, DX, 0, 1], [2 * DX, DY, 1, 1], [2 * DY, DX, 0, -1], [2 * DX, DY, 1, -1]];
  let q = (s + DY) % TOUR;
  for (let k = 0; k < 4; k++) {
    const [droit, , axe, sg] = bouts[k];
    if (q < droit) return axe ? { x: sg * (DX - q), y: sg * (W / 2 + h), nx: 0, ny: sg, coin: false } : { x: sg * (L / 2 + h), y: sg * (q - DY), nx: sg, ny: 0, coin: false };
    q -= droit;
    if (q < ARC) { const a = k * Math.PI / 2 + q / COIN, nx = Math.cos(a), ny = Math.sin(a); return { x: DX * (k === 0 || k === 3 ? 1 : -1) + nx * (COIN + h), y: DY * (k < 2 ? 1 : -1) + ny * (COIN + h), nx, ny, coin: true }; }
    q -= ARC;
  }
  return auTour(0, h);
}
/* Dans une allée ? Les gradins y montent en escalier, personne n'y est assis. */
export function dansLAllee(s) {
  const pas = TOUR / Math.round(TOUR / ALLEES.ecart), q = (s + pas / 2) % pas;
  return q < ALLEES.large / 2 || q > pas - ALLEES.large / 2;
}
/* Le banc et le cachot, devant les gradins d'un côté : personne n'y est assis. */
export const auBanc = (x, y, h) => h < VITRE.vitre + 2.1 && ((y > W / 2 && Math.abs(x) < 14.5) || (y < -W / 2 && Math.abs(x) < 5.5));
/* Où l'on est autour de l'aréna, en tours : 0 au bout droit, ±0,25 au milieu d'un côté. */
const pourtour = (x, y) => Math.atan2(y / W, x / L) / (2 * Math.PI);

const GENS = 28;     // des visages différents : assez pour qu'on n'en voie pas deux pareils côte à côte
const VIF = 0.25;   // la part des partisans qui ne tiennent pas en place

/* LES PLACES : une par siège, rang par rang, du fond de l'écran vers l'avant (celui de devant passe par-dessus). `G` : la vue de la caméra. */
export function placesDeFoule(G) {
  const places = [], P = PARTS.poche;
  for (let j = 0; j < RANGS.nombre; j++) for (let s = 0, i = 0; s < TOUR - RANGS.siege / 2; i++) {
    const h0 = VITRE.vitre + RANGS.premier + j * RANGS.creux, { nx, ny, coin } = auTour(s, h0), ici = s;
    s += RANGS.siege * (coin ? COIN / (COIN + h0) : 1);
    // au bout de près, tout est aplati : son dessin monte vers la vitre, il s'assoit d'autant plus loin
    const pres = Math.max(0, -enLong(G, nx, ny)), h = h0 + RANGS.pres * pres, { x, y } = auTour(ici, h), long = enLong(G, x, y);
    if (dansLAllee(ici) || auBanc(x, y, h)) continue;
    const r = hache(i, j);
    if (r < PARTS.vide) continue;
    const u = (r - PARTS.vide) / (1 - PARTS.vide), t = hache(j, i), bout = enLong(G, nx, ny);
    const camp = Math.abs(pourtour(x, y) - P.centre) < P.demi && u < P.visiteurs ? 'visiteurs' : u > 1 - PARTS.neutres ? 'neutres' : 'locaux';
    // aux bouts de l'écran, on les voit de face (au fond) ou de dos (de près) ; sur les côtés, de profil, tournés vers la glace
    places.push({ i, j, x, y, h, z: (HAUT.gradins + (h - VITRE.vitre) * HAUT.pente) * leve(G, long), camp, ton: t, seconde: t < PARTS.seconde,
      vue: bout > 0.75 ? 'face' : bout < -0.75 ? 'dos' : 'profil', miroir: Math.abs(bout) <= 0.75 && travers(G, x, y) > 0, geste: hache(j + 11, i) < 0.35 ? 1 : 0,
      sorte: hache(i + 7, j), pair: hache(i, j, 'pas') < 0.5 ? 0 : 1, vif: hache(i, j, 'vif') < VIF });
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
function gesteDe(q, pose, series) {
  const temps = pose.endsWith('1') ? 1 : 0, chez = q.camp === 'locaux', serviette = series && chez && q.ton > 0.5, assis = q.geste ? 'mains' : 'assis';
  if (pose === 'assise') return { haut: 0, geste: assis };
  if (pose === 'vive') return q.vif ? { haut: 1, geste: q.geste ? 'assis' : 'mains', tourne: q.vue !== 'profil' } : { haut: 0, geste: assis };
  if (pose === 'figee') return q.camp === 'visiteurs' ? { haut: 0, geste: 'bras' } : { haut: 0, geste: 'assis' };
  if (pose === 'tendue') return chez && q.sorte < 0.6 ? { haut: 0, geste: 'debout' } : { haut: 0, geste: 'assis' };
  if (pose.startsWith('serviettes')) return serviette ? { haut: 0, geste: 'bras', serviette: q.pair ^ temps ? 1 : -1 } : { haut: 0, geste: assis };
  if (q.camp === 'visiteurs') return { haut: 0, geste: 'assis' };
  return { haut: q.pair ^ temps ? 2 : 0, geste: q.pair ^ temps || q.sorte < 0.6 ? 'bras' : 'debout', serviette: serviette && (q.pair ^ temps ? 1 : -1) };
}

/*
 * CE QU'IL FAUT PEINDRE d'un partisan, dans la pose du moment : { cle : ce dessin-là, déjà fait ou non ; haut : px au-dessus de son siège ;
 * peindre(data, w, h, x0, y0) : ses pixels, au grain de la glace, le coin du dessin à (x0, y0) }. `locaux`, `visiteurs` : [couleur, seconde].
 */
export function habitDeFoule({ locaux, visiteurs, series = false, lieu = {} }) {
  const F = lieu.foule || {}, tons = F.tons || NEUTRES, sombre = F.clarte || OMBRE;
  const siege = mele(rvb(locaux[0]), [30, 32, 40], 0.45), eux = chandailsDesVisiteurs(locaux, visiteurs), nous = locaux.map(rvb);
  // la serviette : la plus claire des deux couleurs du club ; un club tout en foncé la prend crème, ourlée de sa couleur
  const clair = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b, [pale, fonce] = [...nous].sort((a, b) => clair(b) - clair(a)), creme = clair(pale) < 120;
  const tissu = (creme ? BLANC : pale).map(v => v * 0.85), ourlet = (creme ? pale : fonce).map(v => v * 0.85);
  return (q, pose) => {
    const { haut, geste, serviette = 0, tourne = false } = gesteDe(q, pose, series), k = q.seconde ? 1 : 0, neutre = Math.floor(q.ton * NEUTRES.length), camp = q.camp === 'locaux' && hache(q.i, q.j, 'manteau') < (F.neutres || 0) ? 'neutres' : q.camp;
    const qui = Math.floor(q.sorte * GENS), tete = F.tuques && qui % 5 < 3 ? 2 : qui % TETES, peau = qui * 3 % PEAUX.length, cheveux = qui * 2 % CHEVEUX.length, miroir = q.miroir !== tourne;
    const habit = camp === 'neutres' ? `n${neutre}` : camp[0] + k, rang = Math.min(q.j, 2);
    return { haut, cle: `${q.vue}${geste}${tete}${peau}${cheveux}${habit}${rang}${miroir ? 'm' : ''}${serviette}`, peindre(data, w, h, x0, y0) {
      const club = q.camp === 'visiteurs' ? eux : nous, d = partisan(q.vue, geste, tete);
      const T = teintes({ chandail: camp === 'neutres' ? tons[neutre] : club[k], seconde: camp === 'neutres' ? tons[(neutre + 2) % 4] : club[1 - k], siege, peau, cheveux }, sombre * (1.06 - 0.14 * rang));
      const pixel = (x, y, c) => {
        const i = x0 + (miroir ? PARTISAN.l - 1 - x : x), j = y0 + y;
        if (i < 0 || j < 0 || i >= w || j >= h) return;
        const o = (j * w + i) * 4; data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255;
      };
      for (let y = 0; y < PARTISAN.h; y++) for (let x = 0; x < PARTISAN.l; x++) { const c = T[d[y * PARTISAN.l + x]]; if (c) pixel(x, y, c); }
      if (serviette) for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) if ((x || y) && (x < 5 || y < 5)) pixel((serviette > 0 ? 14 : 0) + x, y + (x + 1 >> 2), y > 4 || x === (serviette > 0 ? 5 : 0) ? ourlet : tissu);
    } };
  };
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
