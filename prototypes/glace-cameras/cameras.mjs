/*
 * LES CAMÉRAS DE SUR GLACE, EN PROTOTYPE (V39, le devis : docs/refonte-v39-sur-glace-complet.md). JP, 19 déc. 2026 :
 * *Caméras différentes, etc, fully featured le jeu sur glace*. Des fonctions pures, sans DOM : le même code cadre le
 * prototype qu'on regarde (index.html) et les matchs qu'on mesure (mesure.mjs).
 *
 *   actuelle   la caméra du jeu aujourd'hui (`camera`, js/sur-glace.js, 4.150.0), recopiée ligne pour ligne : la glace
 *              debout, l'échelle qui montre la largeur tant qu'un joueur fait 36 px, un point entre la rondelle et ton
 *              joueur, un premier ordre à 3 par seconde, 2,5 m d'avance au plus.
 *   94         la verticale de la console, rapprochée : 45 % de la longueur à l'écran, comme les 37 % de NHL 94 sur son
 *              écran presque carré ; elle suit la RONDELLE sur un ressort vif et regarde où le porteur attaque.
 *   tele       la glace couchée, vue du côté, plus penchée : la télé. La rondelle va de gauche à droite.
 *
 * Une caméra : { nom, axe ('debout' | 'couchee'), k (px par m), p (le centre en long, m projetés), q (le centre en travers),
 * vp, vq (sa vitesse, pour le ressort), ax, ay (la vitesse lissée de ce qu'elle suit), sens (1, ou −1 : la glace tournée) }.
 * Une vue : { w, h, dpr, tactile } en pixels CSS.
 */
import { L, W, POINT, LIGNE_BUT } from '../../js/physique.js';

export const GRADINS = 3.2;
const PIXEL = 1 / 14;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- l'actuelle, recopiée de js/sur-glace.js ---------- */
const PLONGEE = 0.45, COS = Math.cos(PLONGEE), SIN = Math.sin(PLONGEE);
const HAUT = { vitre: 2.3, max: 2.7 };
const BLEUE = 7.5;
const P_MAX = (L / 2 + GRADINS) * COS + HAUT.max * SIN, P_MIN = -(L / 2 + GRADINS) * COS;
const MARGE_VUE = 1.4, RECUL = 1.2, LISIBLE = 36, TAILLE_JOUEUR = 1.8, SOUS_LE_POUCE = 150;
const ZONE_LOIN = [BLEUE * COS - 0.4, (L / 2) * COS + HAUT.vitre * SIN + 0.8];
const ZONE_PRES = [-(L / 2) * COS - 1.2, -BLEUE * COS + 0.4];
const DEVANCE = 2.5, DEVANCE_V = 0.3, DEVANCE_T = 0.8, SUIVI = 3, CADRE = { toi: 0.6, bord: 3, vMax: 10 }, MEJ_MARGE = 1.2;

function kActuelle(v) {
  const besoin = Math.max(ZONE_LOIN[1] - ZONE_LOIN[0], ZONE_PRES[1] - ZONE_PRES[0]);
  const kZone = Math.max(LISIBLE / TAILLE_JOUEUR, Math.min(v.w / (W + MARGE_VUE), v.h / (besoin * RECUL)));
  const sd = kZone * v.dpr * PIXEL;
  return sd >= 2.5 ? kZone : Math.max(1, Math.floor(sd)) / (PIXEL * v.dpr);
}

function actuelle(c, e, v, dt, toi) {
  const long = v.h, court = v.w, k = kActuelle(v);
  c.k = k;
  const f = 1 - Math.exp(-SUIVI * dt), voit = long / k, P = e.rondelle;
  const vers = (a, b) => a + (b - a) * CADRE.toi, lent = x => clamp(x, -CADRE.vMax, CADRE.vMax);
  const R = toi ? { x: vers(P.x, toi.x), y: vers(P.y, toi.y), vx: toi.vx, vy: toi.vy } : { x: P.x, y: P.y, vx: lent(P.vx), vy: lent(P.vy) };
  const garder = (a, b, cc) => { const bas = b - voit / 2, haut = a + voit / 2; return bas <= haut ? Math.max(bas, Math.min(haut, cc)) : (a + b) / 2; };
  const fv = 1 - Math.exp(-dt / DEVANCE_T);
  c.ax += (R.vx - c.ax) * fv; c.ay += (R.vy - c.ay) * fv;
  let cible = (R.x + clamp(c.ax * DEVANCE_V, -DEVANCE, DEVANCE)) * COS;
  if (e.mej) {
    const Q = e.mej.point, xs = e.patineurs.filter(s => s.surGlace).map(s => s.x);
    const bas = Math.min(Q.x - POINT.r, ...xs) * COS - MEJ_MARGE, haut = Math.max(Q.x + POINT.r, ...xs) * COS + MEJ_MARGE + HAUT.vitre * SIN;
    cible = garder(bas, haut, cible);
  }
  c.p += (cible - c.p) * f;
  const ty = court / k >= W + 0.6 ? 0 : R.y + clamp(c.ay * DEVANCE_V, -DEVANCE, DEVANCE);
  c.q += (ty - c.q) * f;
  const dx = Math.max(0, voit / 2 - CADRE.bord), dy = Math.max(0, court / (2 * k) - CADRE.bord);
  c.p = clamp(c.p, P.x * COS - dx, P.x * COS + dx); c.q = clamp(c.q, P.y - dy, P.y + dy);
  const pouce = v.tactile ? SOUS_LE_POUCE / k : 0;
  c.p = voit >= P_MAX - P_MIN + pouce ? (P_MAX + P_MIN) / 2 : Math.max(P_MIN - pouce + voit / 2, Math.min(P_MAX - voit / 2, c.p));
  const demi = court / (2 * k), bout = W / 2 + MARGE_VUE / 2;
  c.q = demi >= bout ? 0 : clamp(c.q, -bout + demi, bout - demi);
}

/* ---------- les deux neuves ---------- */
// Ce que la caméra regarde : la rondelle, plus une avance du côté où le porteur attaque (pas d'où la rondelle vient).
export const REGARD = { avance: 4, parVitesse: 0.35, max: 7, travers: 0.3 };
// Un ressort amorti au critique : il rattrape vite sans dépasser (le premier ordre d'aujourd'hui traîne puis rattrape d'un coup).
const ressort = (x, vx, cible, w, dt) => { const a = w * w * (cible - x) - 2 * w * vx; vx += a * dt; return [x + vx * dt, vx]; };

function regard(e, c, dt) {
  const P = e.rondelle;
  const fv = 1 - Math.exp(-dt / 0.5);
  c.ax += (clamp(P.vx, -12, 12) - c.ax) * fv; c.ay += (clamp(P.vy, -12, 12) - c.ay) * fv;
  const porteur = P.porteur && e.patineurs.find(s => s.id === P.porteur);
  const dir = porteur ? e.equipes[porteur.equipe].attaque : 0;
  const avance = clamp(dir * REGARD.avance + c.ax * REGARD.parVitesse, -REGARD.max, REGARD.max);
  return { x: P.x + avance, y: P.y + clamp(c.ay * REGARD.travers, -2, 2) };
}

// Les pouces : debout, ils cachent les 150 px du bas ; couché, ils tiennent les côtés, sur les gradins.
const pouces = v => (v.tactile && v.h > v.w ? SOUS_LE_POUCE : 0);
export const C94 = { part: 0.45, ressort: 7, bord: 2.5 };
function c94(c, e, v, dt) {
  const k = v.h / (C94.part * L * COS * c.zoom);
  c.k = k;
  const R = regard(e, c, dt), s = c.sens;
  const voit = v.h / k, demi = v.w / (2 * k);
  [c.p, c.vp] = ressort(c.p, c.vp, s * R.x * COS, C94.ressort, dt);
  const bout = W / 2 + MARGE_VUE / 2;
  [c.q, c.vq] = ressort(c.q, c.vq, demi >= bout ? 0 : s * R.y, C94.ressort * 0.8, dt);
  // la rondelle jamais à moins de `bord` m du bord
  const P = e.rondelle, dx = Math.max(0, voit / 2 - C94.bord), dy = Math.max(0, demi - C94.bord);
  c.p = clamp(c.p, s * P.x * COS - dx, s * P.x * COS + dx); c.q = clamp(c.q, s * P.y - dy, s * P.y + dy);
  const pouce = pouces(v) / k;
  c.p = Math.max(P_MIN - pouce + voit / 2, Math.min(P_MAX - voit / 2, c.p));
  c.q = demi >= bout ? 0 : clamp(c.q, -bout + demi, bout - demi);
}

// LA TÉLÉ : la glace couchée, la caméra au-dessus de la bande d'en face, penchée de `plongee` depuis la verticale.
export const TELE = { plongee: 0.85, part: 0.33, ressort: 4.5, haut: 3.5 };
export const TCOS = Math.cos(TELE.plongee), TSIN = Math.sin(TELE.plongee);
const BANDE_TELE = (W + 2 * GRADINS) * TCOS + TELE.haut * TSIN;   // la hauteur de la glace et de ses gradins à l'écran, m
function tele(c, e, v, dt) {
  const k = Math.min(v.w / (TELE.part * L * c.zoom), (v.h - pouces(v)) / BANDE_TELE);
  c.k = k;
  const R = regard(e, c, dt), s = c.sens;
  [c.p, c.vp] = ressort(c.p, c.vp, s * R.x, TELE.ressort, dt);
  const voit = v.w / k, P = e.rondelle, dx = Math.max(0, voit / 2 - 2);
  c.p = clamp(c.p, s * P.x - dx, s * P.x + dx);
  c.p = voit >= L + 2 * GRADINS ? 0 : clamp(c.p, -(L / 2 + GRADINS) + voit / 2, L / 2 + GRADINS - voit / 2);
  // en travers, la glace entière tient : elle reste en place, au-dessus des pouces
  c.q = 0; c.vq = 0;
}

export const CAMERAS = {
  actuelle: { nom: "L'actuelle", axe: 'debout', cadrer: actuelle },
  94: { nom: 'La 94', axe: 'debout', cadrer: c94 },
  tele: { nom: 'La télé', axe: 'couchee', cadrer: tele },
};

export function nouvelleCamera(nom, e, { sens = 1, zoom = 1 } = {}) {
  const c = { nom, axe: CAMERAS[nom].axe, k: 20, p: 0, q: 0, vp: 0, vq: 0, ax: 0, ay: 0, sens, zoom };
  c.p = c.axe === 'debout' ? sens * e.rondelle.x * COS : sens * e.rondelle.x;
  return c;
}
export const cadrer = (c, e, v, dt, toi) => CAMERAS[c.nom].cadrer(c, e, v, dt, toi);

/* Un point de la glace (x en long, y en travers, z en hauteur) à l'écran, en pixels CSS. */
export function versEcran(c, v, x, y, z = 0) {
  const s = c.sens;
  if (c.axe === 'debout') {
    return { x: v.w / 2 + (s * y - c.q) * c.k, y: v.h / 2 - ((s * x * COS + z * SIN) - c.p) * c.k };
  }
  const haut = -pouces(v) / 2;   // la bande de glace au-dessus des pouces
  return { x: v.w / 2 + (s * x - c.p) * c.k, y: v.h / 2 + haut + (s * y * TCOS - z * TSIN) * c.k };
}

/* Ce que la vue montre de la glace, en mètres : la longueur et la largeur. */
export function champ(c, v) {
  if (c.axe === 'debout') return { long: v.h / c.k / COS, large: v.w / c.k };
  return { long: v.w / c.k, large: Math.min(W, (v.h - pouces(v)) / c.k / TCOS) };
}
export { L, W, LIGNE_BUT, COS, pouces };
