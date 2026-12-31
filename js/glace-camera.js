/*
 * LES CAMÉRAS DE SUR GLACE (V39, tranche 1 ; docs/refonte-v39-sur-glace-complet.md). JP, 19 déc. 2026 : *Caméras
 * différentes* ; le 20, sur carte : La 94 un cran plus loin par défaut au téléphone debout, sur son ressort ; La large (celle
 * d'avant) en option ; La télé en option, à l'ordinateur et au téléphone couché ; « vers le haut » un réglage éteint.
 *
 * Pur, sans DOM : l'écran (js/sur-glace.js) cadre avec, et `check_camera` mesure les mêmes fonctions en Node.
 *
 * LA GÉOMÉTRIE D'UNE VUE (`geometrie`) : la glace debout (sa longueur dans la hauteur de l'écran) ou couchée (la télé),
 * et son sens (1, ou −1 : tournée d'un demi-tour, ton club attaque vers le haut, ou vers la droite). Un point (x, y, z) de
 * la glace a un « travers » `a` (vers la droite de l'écran) et un « long » `l` (vers le haut) ; la plongée le projette en
 * long à `l cos + z sin`. Rien que de l'image : le moteur joue toujours sur le plan de la glace.
 *
 * UNE CAMÉRA : { k (px CSS par m), x (le centre en long, m projetés), y (le centre en travers, m), vx, vy (une vitesse
 * lissée, en long et en travers), vp, vq (la vitesse du ressort) }. Une vue d'écran : { w, h, dpr, tactile } en px CSS.
 */
import { L, W, POINT, BLEUE, LIGNE_BUT, FILET } from './physique.js';
import { viser } from './glace-arene.js';

export const GRADINS = 3.2;     // les gradins autour de la glace, m : la caméra ne montre jamais au-delà
export const PIXEL = 1 / 14;    // un pixel de sprite, en mètres : quatorze par mètre
export const HAUT = { bande: 1.07, vitre: 2.3, gradins: 1.3, pente: 0.5, max: 2.7 };   // les hauteurs : la bande, le haut des baies vitrées, le premier rang, la pente des gradins (m par m), le plus haut
/* LA PLONGÉE, depuis la verticale (JP, 2 nov. : *à angle léger, pas direct au-dessus*) : 26° debout ; la télé, vue de la
   bande d'en face, 49°, pour qu'on lise la profondeur de la glace couchée. */
const PLONGEE = { debout: 0.45, couchee: 0.85 };

/* Les trois caméras au choix (JP, 20 déc. 2026). `axe` : la glace debout ou couchée ; `couche` : seulement sur un écran
   plus large que haut (l'ordinateur, le téléphone couché). */
export const CAMERAS = {
  94: { nom: 'La 94', axe: 'debout' },
  large: { nom: 'La large', axe: 'debout' },
  tele: { nom: 'La télé', axe: 'couchee', couche: true },
  derriere: { nom: 'Derrière ton joueur', axe: 'debout', relief: true, plan: '94' },
  cote: { nom: 'De côté, comme à la télé', axe: 'couchee', relief: true, plan: 'tele' },
};
export const CAMERA_DEFAUT = '94';

export function geometrie(axe, sens) {
  const pl = PLONGEE[axe], cos = Math.cos(pl), sin = Math.sin(pl);
  const demiGlace = (axe === 'debout' ? L : W) / 2, demiLong = demiGlace + GRADINS;
  return { axe, sens, cos, sin, demiGlace, demiLong, demiTravers: (axe === 'debout' ? W : L) / 2 + GRADINS,
    pMax: demiLong * cos + HAUT.max * sin, pMin: -demiLong * cos, cle: `${axe}${sens}` };
}
/* Un point de la glace : son travers (vers la droite de l'écran), son long (vers le haut, sur la glace). */
export const travers = (G, x, y) => G.sens * (G.axe === 'debout' ? y : x);
export const enLong = (G, x, y) => G.sens * (G.axe === 'debout' ? x : y);
/* Le point de la glace d'un travers et d'un long. */
export const auSol = (G, a, l) => (G.axe === 'debout' ? { x: G.sens * l, y: G.sens * a } : { x: G.sens * a, y: G.sens * l });
/* Un vecteur de l'écran (x à droite, y vers le bas) vers la glace : le bâton pousse là où on le voit. */
export const versGlace = (G, sx, sy) => auSol(G, sx, -sy);
/* L'angle d'un cap sur l'écran (y vers le bas). */
export const angleEcran = (G, cap) => Math.atan2(-enLong(G, Math.cos(cap), Math.sin(cap)), travers(G, Math.cos(cap), Math.sin(cap)));
/* Au bout de près, tout ce qui est debout s'aplatit (comme dans les jeux de hockey : rien ne cache la glace) : 0 au bout de
   près, 1 dès 5 m plus loin. */
export const leve = (G, l) => Math.max(0, Math.min(1, (l + G.demiGlace - 1) / 5));

/* Les pouces : au téléphone debout, le losange et le bâton cachent les 150 px du bas ; couché, ils tiennent les côtés. */
const SOUS_LE_POUCE = 150;
export const pouces = v => (v.tactile && v.h > v.w ? SOUS_LE_POUCE : 0);
/* LE TABLEAU NE CACHE PLUS LE FILET (JP, 24 déc. 2026 : *pas cacher le haut*) : debout, `v.haut` px sont pris en haut de l'écran par le
   pointage ; au bout de la patinoire, la bande du fond s'arrête dessous. Les gradins, eux, passent derrière. */
const hautDe = (G, v, k) => (G.axe === 'debout' && v.h > v.w ? (v.haut || 0) / k : 0);
const plusHaut = (G, v, k) => Math.max(G.pMax, G.demiGlace * G.cos + HAUT.bande * G.sin + hautDe(G, v, k));

/* La caméra que l'écran montre : La télé seulement sur un écran couché, une caméra en relief seulement où elle se peint (`v.relief`), sinon La 94. */
export const cameraPour = (nom, v) => (CAMERAS[nom] && (!CAMERAS[nom].couche || v.w > v.h) && (!CAMERAS[nom].relief || v.relief) ? nom : CAMERA_DEFAUT);

/* ---------- ce qui vaut pour les trois ---------- */
// LA MISE EN JEU, cadrée sur le cercle : le point, son cercle et tous les patineurs dedans, plus `MEJ_MARGE` m de glace autour
// (et la hauteur d'un joueur au fond de l'écran), tant que la rondelle n'est pas tombée.
const MEJ_MARGE = 1.2;
// LA FENÊTRE : la rondelle ne sort jamais de l'écran ; à `BORD` m du bord, elle pousse la caméra devant elle.
const BORD = 3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* Ce qu'elle suit : la bagarre (les deux qui se battent), sinon la rondelle ; et `toi`, pour La large. */
function cibles(G, etat, toi, deux) {
  const P = etat.rondelle;
  const pt = (x, y, vx, vy) => ({ l: enLong(G, x, y), a: travers(G, x, y), vl: enLong(G, vx, vy), va: travers(G, vx, vy) });
  return {
    P: pt(P.x, P.y, P.vx, P.vy),
    deux: deux && pt((deux[0].x + deux[1].x) / 2, (deux[0].y + deux[1].y) / 2, 0, 0),
    toi: toi && pt(toi.x, toi.y, toi.vx, toi.vy),
  };
}
/* La mise en jeu : garder [bas, haut] (en long projeté) à l'écran, au plus près de `c` ; trop court pour les deux, le milieu. */
function mej(G, etat, c, voit, pris = 0) {
  if (!etat.mej) return c;
  const Q = etat.mej.point, ls = [enLong(G, Q.x, Q.y), ...etat.patineurs.filter(s => s.surGlace).map(s => enLong(G, s.x, s.y))];
  const r = POINT.r * (G.axe === 'debout' ? 1 : 0);
  const bas = (Math.min(...ls) - r) * G.cos - MEJ_MARGE, haut = (Math.max(...ls) + r) * G.cos + MEJ_MARGE + HAUT.vitre * G.sin + pris;
  const b = haut - voit / 2, h = bas + voit / 2;
  return b <= h ? clamp(c, b, h) : (bas + haut) / 2;
}
/* Les bornes : en long, jamais au-delà du bout des gradins (au doigt debout, le bout de près monte au-dessus des pouces) ;
   en travers, jusqu'à `bout` m de l'axe. */
function borner(c, G, v, voit, bout) {
  const pouce = pouces(v) / c.k, haut = plusHaut(G, v, c.k);
  c.x = voit >= haut - G.pMin + pouce ? (haut + G.pMin) / 2 : clamp(c.x, G.pMin - pouce + voit / 2, haut - voit / 2);
  const demi = v.w / (2 * c.k);
  c.y = demi >= bout ? 0 : clamp(c.y, -bout + demi, bout - demi);
}
function fenetre(c, G, v, P) {
  const voit = v.h / c.k, dx = Math.max(0, voit / 2 - BORD), dy = Math.max(0, v.w / (2 * c.k) - BORD);
  c.x = clamp(c.x, P.l * G.cos - dx + Math.min(dx, hautDe(G, v, c.k)), P.l * G.cos + dx); c.y = clamp(c.y, P.a - dy, P.a + dy);
}

/* ---------- La large : la caméra d'avant le 20 déc. 2026, telle quelle ---------- */
/*
 * L'ÉQUIVALENT D'UNE ZONE (JP, 1er et 2 nov.) : l'échelle où la largeur de la glace, plus `MARGE_VUE`, tient en travers, et
 * une zone, de sa bleue aux gradins derrière le but, en long, reculée de `RECUL` (JP, 16 déc. : *un peu plus loin*) ; sauf
 * si un joueur y ferait moins de `LISIBLE` px de haut (JP, 17 déc.) ; en pixels de l'appareil, sous 2,5 un nombre entier.
 * Elle suit un point entre la rondelle et TON joueur (`toi`, JP, 16 déc. : *elle bouge trop, trop brusque*) à `SUIVI` par
 * seconde, et devance de `DEVANCE` m au plus sur une vitesse lissée sur `DEVANCE_T` s.
 */
const LARGE = { toi: 0.6, vMax: 10, suivi: 3, devance: 2.5, devanceV: 0.3, devanceT: 0.8, marge: 1.4, recul: 1.2, lisible: 36, joueur: 1.8, monte: 4 };   // `monte` : les m passé leur bleue où la caméra finit de monter à leur filet
function large(c, G, etat, v, dt, { toi, deux, entiere }) {
  const { cos, sin } = G, bleue = 7.5;
  const zoneLoin = [bleue * cos - 0.4, (L / 2) * cos + HAUT.vitre * sin + 0.8], zonePres = [-(L / 2) * cos - 1.2, -bleue * cos + 0.4];
  const besoin = Math.max(zoneLoin[1] - zoneLoin[0], zonePres[1] - zonePres[0]);
  const kEntier = Math.min((v.h - (v.haut || 0)) / (G.pMax - G.pMin), v.w / (W + 2 * GRADINS));
  const kZone = Math.max(LARGE.lisible / LARGE.joueur, Math.min(v.w / (W + LARGE.marge), v.h / (besoin * LARGE.recul)));
  const sd = kZone * v.dpr * PIXEL;
  c.k = entiere ? kEntier : sd >= 2.5 ? kZone : Math.max(1, Math.floor(sd)) / (PIXEL * v.dpr);
  const T = cibles(G, etat, toi, deux), f = 1 - Math.exp(-LARGE.suivi * dt), voit = v.h / c.k;
  const lent = x => clamp(x, -LARGE.vMax, LARGE.vMax), vers = (p, q) => p + (q - p) * LARGE.toi;
  const R = T.deux ? T.deux : T.toi ? { l: vers(T.P.l, T.toi.l), a: vers(T.P.a, T.toi.a), vl: T.toi.vl, va: T.toi.va } : { ...T.P, vl: lent(T.P.vl), va: lent(T.P.va) };
  const fv = 1 - Math.exp(-dt / LARGE.devanceT);
  c.vx += (R.vl - c.vx) * fv; c.vy += (R.va - c.vy) * fv;
  const d = w => clamp(w * LARGE.devanceV, -LARGE.devance, LARGE.devance);
  // LEUR FILET SOUS LE TABLEAU (JP, 25 déc. 2026, sur sa capture : le gardien du haut caché) : la rondelle chez eux, la caméra monte jusqu'à lui
  let vise = (R.l + d(c.vx)) * cos;
  const chez = clamp((T.P.l - BLEUE) / LARGE.monte, 0, 1), filet = (LIGNE_BUT + FILET.profond) * cos + FILET.haut * sin + hautDe(G, v, c.k) - voit / 2;
  if (chez && filet > vise) vise += (filet - vise) * chez;
  c.x += (mej(G, etat, vise, voit, hautDe(G, v, c.k)) - c.x) * f;
  c.y += ((v.w / c.k >= W + 0.6 ? 0 : R.a + d(c.vy)) - c.y) * f;
  if (!T.deux) fenetre(c, G, v, T.P);
  borner(c, G, v, voit, W / 2 + LARGE.marge / 2);
}

/* ---------- La 94 et La télé : la rondelle, sur un ressort, et où le porteur attaque ---------- */
/*
 * CE QU'ELLES REGARDENT (`REGARD`) : la rondelle, plus une avance du côté où le porteur attaque — pas d'où la rondelle
 * vient : 4 m, plus `parVitesse` s de sa vitesse lissée, 7 m au plus ; en travers, un peu de sa vitesse. Sans porteur, sa
 * vitesse seule. UN RESSORT AMORTI AU CRITIQUE (`ressort`, rad/s) : il rattrape vite sans dépasser ; le premier ordre de La
 * large traîne puis rattrape d'un coup. Mesuré (prototypes/glace-cameras/mesures.md) : au téléphone debout, La 94 un cran plus
 * loin a 40 % d'à-coups de moins que La large (6,3 écrans/s² contre 10,5) ; au téléphone couché, 16 m devant le porteur au lieu de 7.
 */
const REGARD = { avance: 4, parVitesse: 0.35, max: 7, travers: 0.3, lisse: 0.5, vMax: 12 };
// La 94 : `part` de la longueur de la glace à l'écran (NHL 94 : 37 %, sur un écran presque carré) ; au téléphone debout, un
// cran plus loin (`loin`) : 1,35 le 20 déc. 2026 (des joueurs de 53 px au lieu de 36) ; JP, le même jour, après avoir joué au
// téléphone : *caméra moins proche NHL 94* — 1,6 ; le 29 déc., sur trois images : « 2 : plus de glace » — 1,84 : les quatre
// coéquipiers du porteur à l'écran 51 % du temps au lieu de 31 %, des joueurs de 48 px au lieu de 55.
const C94 = { part: 0.45, loin: 1.84, ressort: 7, travers: 0.8 };
/* La part de La 94 multipliée : au téléphone debout (un écran plus haut que large), un cran plus loin. */
export const zoomPour = v => (v.h > v.w ? C94.loin : 1);
// La télé : `part` de la longueur de la glace dans la largeur de l'écran, toute sa largeur et ses gradins dans la hauteur.
const TELE = { part: 0.33, ressort: 4.5 };
const pas = (x, vx, cible, w, dt) => { const a = w * w * (cible - x) - 2 * w * vx; vx += a * dt; return [x + vx * dt, vx]; };
function regard(c, G, etat, dt, T) {
  const fv = 1 - Math.exp(-dt / REGARD.lisse);
  c.vx += (clamp(T.P.vl, -REGARD.vMax, REGARD.vMax) - c.vx) * fv; c.vy += (clamp(T.P.va, -REGARD.vMax, REGARD.vMax) - c.vy) * fv;
  // la longueur de la glace est en long à l'écran (debout) ou en travers (la télé) : l'attaque se lit sur cet axe-là
  const R = etat.rondelle, porteur = R.porteur && etat.patineurs.find(s => s.id === R.porteur);
  const att = porteur && etat.equipes[porteur.equipe] ? etat.equipes[porteur.equipe].attaque : 0;
  const debout = G.axe === 'debout', dir = debout ? enLong(G, att, 0) : travers(G, att, 0);
  const avance = clamp(dir * REGARD.avance + (debout ? c.vx : c.vy) * REGARD.parVitesse, -REGARD.max, REGARD.max);
  return { l: T.P.l, a: T.P.a, avance, travers: clamp((debout ? c.vy : c.vx) * REGARD.travers, -2, 2) };
}
// TON JOUEUR RESTE À L'ÉCRAN (24 déc. 2026) : sans la rondelle, il passait sous le tableau ou sortait par le haut. La cible se
// décale pour le garder sous le tableau (`v.haut` px, `TABLEAU` au moins) et à `PIED` m du bas ; la rondelle, elle, passe toujours devant (`fenetre`).
const TABLEAU = 96, PIED = 2.5;
function c94(c, G, etat, v, dt, { toi, deux, zoom = 1 }) {
  c.k = v.h / (C94.part * L * G.cos * zoom);
  const T = cibles(G, etat, null, deux), R = regard(c, G, etat, dt, T), voit = v.h / c.k, demi = v.w / (2 * c.k);
  const bout = W / 2 + LARGE.marge / 2;
  let cl = T.deux ? T.deux.l * G.cos : (R.l + R.avance) * G.cos; const ca = T.deux ? T.deux.a : R.a + R.travers;
  if (toi && !T.deux) { const l = enLong(G, toi.x, toi.y) * G.cos; cl = clamp(cl, l + 1.9 * G.sin - voit / 2 + Math.max(TABLEAU, v.haut || 0) / c.k, l + voit / 2 - PIED - pouces(v) / (2 * c.k)); }
  [c.x, c.vp] = pas(c.x, c.vp, mej(G, etat, cl, voit, hautDe(G, v, c.k)), C94.ressort, dt);
  [c.y, c.vq] = pas(c.y, c.vq, demi >= bout ? 0 : ca, C94.ressort * C94.travers, dt);
  if (!T.deux) fenetre(c, G, v, T.P);
  borner(c, G, v, voit, bout);
}
function tele(c, G, etat, v, dt, { deux, zoom = 1 }) {
  c.k = Math.min(v.w / (TELE.part * L * zoom), (v.h - pouces(v)) / (G.pMax - G.pMin));
  const T = cibles(G, etat, null, deux), R = regard(c, G, etat, dt, T);
  // en travers de l'écran, c'est la longueur de la glace : la rondelle et où le porteur attaque ; en long, elle tient
  [c.y, c.vq] = pas(c.y, c.vq, T.deux ? T.deux.a : R.a + R.avance, TELE.ressort, dt);
  c.x = (G.pMax + G.pMin) / 2 - pouces(v) / (2 * c.k); c.vp = 0;
  if (!T.deux) { const dy = Math.max(0, v.w / (2 * c.k) - 2); c.y = clamp(c.y, T.P.a - dy, T.P.a + dy); }
  const demi = v.w / (2 * c.k);
  c.y = demi >= G.demiTravers ? 0 : clamp(c.y, -G.demiTravers + demi, G.demiTravers - demi);
}

const CADRER = { 94: c94, large, tele };
/*
 * Cadre la caméra `c` pour un pas de `dt` s. `nom` : '94', 'large' ou 'tele' (`cameraPour` d'abord) ; `toi` : ton joueur
 * (La large seulement) ; `deux` : les deux qui se battent ; `zoom` : la part de La 94 multipliée (le cran plus loin) ;
 * `entiere` : toute la glace (la touche de la vue entière, La large).
 */
export function cadrer(c, G, etat, v, dt, nom, opts = {}) {
  const plan = CADRER[CAMERAS[nom].plan || nom], a = etat.arret;
  if (a?.genre !== 'degagement' || !a.point || opts.deux) return plan(c, G, etat, v, dt, opts);
  // Traverser la patinoire pendant le sifflet. La vraie rondelle reste
  // derrière la ligne. On donne au ressort le temps de finir sa course.
  const t = Math.min(1, (a.depuis || 0) / ((a.depuis || 0) + a.reste) * 1.25);
  const f = t * t * (3 - 2 * t), r = etat.rondelle;
  const cible = { x: r.x + (a.point.x - r.x) * f, y: r.y + (a.point.y - r.y) * f, vx: 0, vy: 0 };
  plan(c, G, { ...etat, rondelle: cible }, v, dt, { ...opts, toi: null });
}
/* La caméra posée sur la rondelle, sans élan : au début d'un match, quand la vue change. */
export function poser(c, G, etat) {
  const P = etat.rondelle;
  Object.assign(c, { x: enLong(G, P.x, P.y) * G.cos, y: travers(G, P.x, P.y), vx: 0, vy: 0, vp: 0, vq: 0 });
}
/* Ce que la vue montre de la glace, en m : sa longueur et sa largeur (les pouces retirés). */
export function champ(c, G, v) {
  const h = v.h - pouces(v);
  return G.axe === 'debout' ? { long: Math.min(L, h / c.k / G.cos), large: Math.min(W, v.w / c.k) } : { long: Math.min(L, v.w / c.k), large: Math.min(W, h / c.k / G.cos) };
}

/* ---------- les deux caméras en relief (JP, 25 déc. 2026, sur carte : « Les deux ») ---------- */
/*
 * « DERRIÈRE TON JOUEUR » vole dans son dos, vers le but qu'il attaque ; la rondelle passée derrière lui, elle recule avec elle, de
 * `recul` m au plus : on voit toujours les deux. « DE CÔTÉ » reste au même gradin et glisse avec la rondelle. Le même ressort que La 94.
 * En mètres de la vue (`l` en long, `a` en travers, `z` la hauteur) : où elle est, ce qu'elle vise ; `k`, la focale, debout et couché.
 */
const RELIEF = {
  derriere: { ressort: 5, recul: 16, part: 0.5, large: 0.42, loin: 20, vite: 13, monte: 0.55, debout: { o: [-8.5, 0.93, 6], vise: [9, 0.93, -0.6], k: 1.3 }, couche: { o: [-10.5, 0.93, 7], vise: [9, 0.93, -1.9], k: 0.8 } },
  cote: { ressort: 4.5, part: 0.35, debout: { o: [-23, 0.95, 15], vise: [1, 0.95, -5.5], k: 1.3 }, couche: { o: [-23, 0.95, 15], vise: [1, 0.95, -4.8], k: 0.62 } },
};
/* Un pas de `dt` s ; `c.r` : ses ressorts { l, a, e (le recul), vl, va, ve }. Rend la caméra de js/glace-arene.js. */
export function enRelief(c, G, etat, v, dt, nom, toi) {
  const M = RELIEF[nom], R = etat.rondelle, rl = enLong(G, R.x, R.y), ra = travers(G, R.x, R.y);
  const E = v.h > v.w ? M.debout : M.couche, tl = toi ? enLong(G, toi.x, toi.y) : rl, ta = toi ? travers(G, toi.x, toi.y) : ra;
  let l = 0, a = ta * M.part + ra * (1 - M.part), e = 0;
  if (nom === 'cote') a = clamp(a, -L / 2 + 5, L / 2 - 5);
  else {
    l = clamp(rl, tl - M.recul, tl);
    // écartés l'un de l'autre, elle recule et monte jusqu'à les voir tous les deux (`large`, la part de l'image qu'ils prennent)
    e = clamp(Math.abs(ta - ra) * E.k / M.large + E.o[0], 0, M.loin);
  }
  if (!c.r || Math.hypot(c.r.l - l, c.r.a - a) > 25) c.r = { l, a, e, vl: 0, va: 0, ve: 0 };
  [c.r.l, c.r.vl] = pas(c.r.l, c.r.vl, l, l < c.r.l ? M.vite || M.ressort : M.ressort, dt); [c.r.a, c.r.va] = pas(c.r.a, c.r.va, a, M.ressort, dt); [c.r.e, c.r.ve] = pas(c.r.e, c.r.ve, e, M.ressort, dt);
  const ou = ([dl, da, z]) => { const p = auSol(G, c.r.a * da, c.r.l + dl); return [p.x, p.y, z]; };
  const C = viser(ou([E.o[0] - c.r.e, E.o[1], E.o[2] + c.r.e * (M.monte || 0)]), ou(E.vise), E.k, v.w, v.h);
  if (G.axe === 'debout') C.u = C.u.map(x => -x);   // la glace debout met les y à droite (`travers`), à l'envers du relief : le bâton pousse où l'on voit
  return C;
}
