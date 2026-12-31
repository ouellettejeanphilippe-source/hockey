/*
 * SUR GLACE, LE PLAN D'ENSEMBLE DE L'ARÉNA (JP, 25 déc. 2026 : *wide shot de l'aréna in game* ; *comme les vieux jeux de hockey, ou les
 * broadcast télé*). La vraie patinoire du match, son écusson, ses bandes et ses joueurs, filmée du haut des gradins : la caméra est assise
 * dans la dernière rangée, derrière un but quand l'écran est debout, au centre quand il est couché.
 *
 * L'aréna est un relief, `hauteur(d)`, `d` : la distance à la bande (`aLaBande`). Chaque pixel lance un rayon qui avance jusqu'à toucher
 * la glace, la bande, un balcon ou le plafond. Peinte une fois par match et par taille d'écran ; aucun dé (`hache`).
 */
import { TOUR, mele, ouSurLeTour, rvb } from './glace-foule.js';
import { CHEVEUX, PARTISAN, PEAUX, TETES, partisan, teintes } from './glace-partisans.js';
import { L, W, COIN } from './physique.js';
import { esc, hache } from './util.js';

export const NOIR = [7, 9, 15], NEUTRES = ['#3a3f4c', '#6b6f7b', '#7a5a42', '#c9ccd2'], RANG = { large: 0.62, creux: 0.85 };
/* Les marches, en mètres : { de, a : la distance à la bande, z0, z1 : la hauteur au début et à la fin }. */
export const BAS = { de: 2.2, a: 15, z0: 1.2, z1: 8.2 }, HAUT = { de: 17, a: 31, z0: 12, z1: 22 };
const PLAFOND = 27;
const enBalcon = (B, d) => B.z0 + (Math.floor((d - B.de) / RANG.creux) * RANG.creux) / (B.a - B.de) * (B.z1 - B.z0);
const hauteur = d => (d < 0 ? 0 : d < 0.25 ? 1.1 : d < BAS.de ? 0 : d < BAS.a ? enBalcon(BAS, d) : d < HAUT.de ? BAS.z1 + 0.3 : d < HAUT.a ? enBalcon(HAUT, d) : 99);
/* `horsGlace` (js/glace-foule.js), pour un point, sans `Math.hypot` : elle se demande des millions de fois. */
function aLaBande(x, y) {
  const qx = Math.abs(x) - (L / 2 - COIN), qy = Math.abs(y) - (W / 2 - COIN);
  return (qx > 0 && qy > 0 ? Math.sqrt(qx * qx + qy * qy) : Math.max(qx, qy)) - COIN;
}
/* Une caméra en `o` qui regarde `vise`, l'horizon droit. */
export function viser(o, vise, k, w, h) {
  const n = v => { const m = Math.hypot(...v); return v.map(x => x / m); }, f = n(vise.map((x, i) => x - o[i])), u = n([f[1], -f[0], 0]);
  return { o, u, v: [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]], f, k, w, h };
}
/* La caméra : { o : où elle est, u, v, f : la droite, le haut et l'avant de l'image, k : la focale en largeurs d'image }. `auSol(t, l)` : le
   point de la glace à `t` m de travers et `l` m de long dans la vue du match, pour filmer du même bord ; `debout` : cette vue court d'un filet à l'autre ;
   `enHaut` : dix degrés plus haut, pour voir les bannières. */
export function plan(w, h, debout, auSol, enHaut = false) {
  const de = (t, l, z) => { const p = auSol(t, l); return [p.x, p.y, z]; }, o = debout ? de(0, -(L / 2 + 25), 25) : de(0, -(W / 2 + 27), 21), vise = debout ? de(0, enHaut ? -12 : -23, 0) : enHaut ? de(0, 24, 0) : de(0, 1, 1);   // debout, la glace dans le haut : la stat prend le milieu
  return viser(o, vise, debout ? Math.min(1.75, 0.81 * h / w) : Math.min(0.78, 1.7 * h / w), w, h);
}
/* Un point de la glace dans l'image : { x, y, k : les pixels par mètre à cet endroit }. */
export function surLePlan(C, x, y, z = 0) {
  const p = [x - C.o[0], y - C.o[1], z - C.o[2]], sur = a => p[0] * a[0] + p[1] * a[1] + p[2] * a[2], t = sur(C.f), k = C.k * C.w / t;
  return { x: C.w / 2 + sur(C.u) * k, y: C.h / 2 - sur(C.v) * k, k };
}
/*
 * Un partisan des plans filmés de loin : le même dessin que dans la vue du match, assis, sans les marges de sa case. `habits` : les
 * [couleur, seconde] qui se voient ici ; `couleurDe(k, sorte, geste, vue, u, v)` : son pixel, (u, v) de 0 à 1 depuis le haut à gauche, ou null.
 */
export function partisansDeLoin(habits, siege) {
  const garde = new Map(), l = PARTISAN.l - 4, h = PARTISAN.h - 9;
  return (k, sorte, geste, vue, u, v) => {
    const tete = Math.floor(sorte * TETES), peau = Math.floor(sorte * 97 % 1 * PEAUX.length), cheveux = Math.floor(sorte * 31 % 1 * CHEVEUX.length), cle = k * 20 + peau * 5 + cheveux;
    if (!garde.has(cle)) garde.set(cle, teintes({ chandail: rvb(habits[k][0]), seconde: rvb(habits[k][1]), siege, peau, cheveux }));
    return garde.get(cle)[partisan(vue, geste, tete)[(9 + Math.floor(v * h)) * PARTISAN.l + 2 + Math.floor(u * l)]];
  };
}
/* Qui porte quoi : la couleur des locaux, leur seconde, les deux des visiteurs, puis les neutres. */
export const habitsDe = (locaux, eux) => [locaux, [...locaux].reverse(), eux, [...eux].reverse(), ...NEUTRES.map((c, i) => [c, NEUTRES[(i + 2) % 4]])];
/* Les couleurs des annonces de la bande, tour à tour. */
export const annonces = locaux => [rvb(locaux[0]), [20, 48, 107], rvb(locaux[1]), [168, 28, 43], [240, 196, 25]].map(c => mele(c, NOIR, 0.08));
/*
 * `glace` : { data, nx, ny, n : pixels par mètre }, la glace du match vue de haut ; `locaux`, `eux` : [couleur, seconde]. Rend
 * ses pixels (RVBA) ; `affiches` : [{ data, w, h }], les annonces de la bande, celles du match ; js/glace-arene-fil.js l'appelle dans un fil à part.
 */
export function peindreLePlan(C, glace, { locaux, eux, lieu = {} }, affiches) {
  const { w, h, o } = C, d = new Uint8ClampedArray(4 * w * h), loc = lieu.siege ? mele(rvb(locaux[0]), ...lieu.siege) : rvb(locaux[0]), manteaux = lieu.foule?.neutres || 0, dessin = partisansDeLoin(habitsDe(locaux, eux), mele(loc, NOIR, 0.7));
  /* L'annonce sous un point de la bande, celle du match au même endroit ; `m` : ce que le pixel couvre, en mètres. Elle se lit à l'endroit d'où qu'on la voie. */
  const annonce = (x, y, z, m) => {
    const s = ouSurLeTour(x, y) * 32 / TOUR + 0.5, plusLoin = ouSurLeTour(x + 0.1 * C.u[0], y + 0.1 * C.u[1]) * 32 / TOUR + 0.5 - s, envers = (Math.abs(plusLoin) > 16 ? -plusLoin : plusLoin) < 0, c = [0, 0, 0];
    for (let q = 0; q < 12; q++) {   // la moyenne : au loin, une lettre est plus mince qu'un pixel
      const S = s + ((q % 4) - 1.5) * m / 4 * 32 / TOUR, k = Math.floor(S), a = affiches[(k + 32) % 32 % affiches.length], u = envers ? 1 - S + k : S - k, v = 1 - (z + (Math.floor(q / 4) - 1) * m / 3 - 0.18) / 0.82;
      const e = (Math.min(a.h - 1, Math.max(0, Math.floor(v * a.h))) * a.w + Math.min(a.w - 1, Math.floor(u * a.w))) * 4;
      for (let n = 0; n < 3; n++) c[n] += a.data[e + n] / 12;
    }
    return c;
  };
  /* Un partisan : la rangée `r`, sa place `q` le long du balcon ; `haut` : la part de son dessin, de bas en haut. */
  const assisLa = (r, long, haut, ombre, vue) => {
    const place = long / RANG.large, i = Math.floor(place), g = hache(i, r);
    if ((i + 400) % 22 === 0) return haut % 0.5 < 0.09 ? mele([233, 187, 28], NOIR, 0.55 + 0.4 * ombre) : mele(loc, NOIR, haut % 0.5 < 0.3 ? 0.68 : 0.76);   // l'allée et ses marches
    if (g < 0.05) return mele(loc, NOIR, 0.8);
    const P = hache(i, r, 'manteau') < manteaux ? 4 + ((i + r) & 3) : g < 0.5 ? 0 : g < 0.8 ? 1 : g < 0.88 ? 2 + (i & 1) : 4 + ((i + r) & 3);
    const c = dessin(P, hache(r, i), (i + r) & 1 ? 'mains' : 'assis', vue, Math.min(0.999, place - i), Math.min(0.999, Math.max(0, 1 - haut)));
    return c ? mele(c, NOIR, ombre) : NOIR;
  };
  /* Le point de la glace sous le pixel (i, j) de l'écran. */
  const auPied = (i, j) => {
    const a = (i - w / 2) / (C.k * w), b = -(j - h / 2) / (C.k * w), q = -o[2] / (C.f[2] + b * C.v[2]);
    return [o[0] + q * (C.f[0] + a * C.u[0] + b * C.v[0]), o[1] + q * (C.f[1] + a * C.u[1] + b * C.v[1])];
  };
  const [ox, oy, oz] = o, sous = HAUT.z1 + 0.6;
  const pixel = (i, j) => {
    const a = (i + 0.5 - w / 2) / (C.k * w), b = -(j + 0.5 - h / 2) / (C.k * w);
    let rx = C.f[0] + a * C.u[0] + b * C.v[0], ry = C.f[1] + a * C.u[1] + b * C.v[1], rz = C.f[2] + b * C.v[2];
    const m = Math.hypot(rx, ry, rz); rx /= m; ry /= m; rz /= m;
    let c = NOIR, t = 0, avant = 0, dist = 0, x = 0, y = 0, z = 0;
    const la = q => { x = ox + rx * q; y = oy + ry * q; z = oz + rz * q; dist = aLaBande(x, y); return z > PLAFOND || z <= hauteur(dist); };
    for (let p = 0; p < 220 && !la(t); p++) { avant = t; t += dist < 0 ? Math.max(0.2, -dist) : z > sous && rz < 0 ? Math.max(0.2, (z - sous) / -rz) : z < 2 ? 0.1 : 0.35; }
    for (let p = 0, bas = avant, haut = t; p < 9; p++) { const q = (bas + haut) / 2; if (la(q)) haut = q; else bas = q; t = haut; }   // le point exact, entre deux pas
    la(t);
    if (z > PLAFOND && lieu.neige) c = mele([22, 34, 74], NOIR, Math.min(1, dist / 60));   // dehors : le ciel de nuit
    else if (z > PLAFOND) {   // le plafond : les passerelles et leurs projecteurs
      const lx = ((x % 9) + 9) % 9, ly = ((y % 7) + 7) % 7, feu = Math.hypot(lx - 4.5, ly - 3.5);
      c = feu < 0.7 && dist < 14 ? [255, 250, 236] : mele([70, 74, 88], NOIR, Math.min(1, 0.55 + feu / 7) - (lx < 0.25 || ly < 0.25 ? 0.1 : 0));
    } else if (dist < 0) {   // LA GLACE du match, au point exact où le rayon la touche
      // la moyenne de ce que le pixel couvre : au loin, une ligne bleue est plus mince que lui et sauterait
      c = [0, 0, 0];
      const pres = C.k * w / t > glace.n;   // d'en bas, tout près : la glace est plus grosse que ses pixels, on la lisse
      for (let v = 0; v < (pres ? 1 : 6); v++) for (let q = 0; q < (pres ? 4 : 2); q++) {
        const [px, py] = pres ? [x + ((q & 1) - 0.5) / glace.n, y + ((q >> 1) - 0.5) / glace.n] : auPied(i + 0.25 + q / 2, j + (v + 0.5) / 6), fx = px * glace.n + glace.nx / 2, fy = py * glace.n + glace.ny / 2;
        const k = (Math.min(glace.ny - 1, Math.max(0, Math.floor(fy))) * glace.nx + Math.min(glace.nx - 1, Math.max(0, Math.floor(fx)))) * 4;
        const part = pres ? ((q & 1) ? fx % 1 : 1 - fx % 1) * ((q >> 1) ? fy % 1 : 1 - fy % 1) : 1 / 12;
        for (let e = 0; e < 3; e++) c[e] += glace.data[k + e] * part;
      }
    } else {
      const long = Math.abs(y) > W / 2 - 4 && Math.abs(x) < L / 2 - 6 ? x : Math.abs(x) > L / 2 - 4 && Math.abs(y) < W / 2 - 6 ? y : Math.atan2(y, x) * 28;
      if (dist < 0.45) c = z > 1 || z < 0.18 ? [226, 177, 60] : annonce(x, y, z, t / (C.k * w));
      else if (dist < BAS.de) c = lieu.neige ? [168, 186, 214] : mele(loc, NOIR, 0.7);
      else if (dist < HAUT.de && dist >= BAS.a - 0.2) c = ((long + 200) % 3) < 1.9 && z > BAS.z1 && z < HAUT.z0 ? mele(rvb(locaux[1]), [255, 255, 255], 0.25) : mele(loc, NOIR, 0.3);
      else if (dist < HAUT.a) {
        const B = dist < BAS.a ? BAS : HAUT, rang = Math.floor((dist - B.de) / RANG.creux), pas = RANG.creux / (B.a - B.de) * (B.z1 - B.z0);
        // de notre bord, on voit leur dos et la marche fuit vers la glace ; en face, le devant de la marche puis son dessus
        const pied = enBalcon(B, dist) - pas, part = (dist - B.de) / RANG.creux % 1, pres = aLaBande(x + rx, y + ry) < dist;
        c = z < pied || z > pied + 2 ? mele(loc, NOIR, 0.8) : assisLa(rang + (B === HAUT ? 40 : 0), long, pres ? 1 - part : 0.45 * Math.min(1, (z - pied) / pas) + 0.549 * part, 0.18 + 0.5 * dist / HAUT.a, pres ? 'dos' : 'face');
      }
    }
    const k = (j * w + i) * 4;
    d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
  };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) pixel(i, j);
  return d;
}
/*
 * LES VISAGES posés sur leur bande : `l` : [{ src, cadre, bg }], un, deux ou trois, tirés de img/mugs, leur fond de studio retiré par
 * scripts/faces.py (img/faces). `cadre` : un portrait dont le fond n'a pas pu partir (data/faces.json), ou un écusson : il garde son cadre.
 */
export const visages = l => l.map(v => `<span class="${v.cadre ? 'sg-cadre' : ''}" style="--eq:${v.bg}"><img src="${esc(v.src)}" alt=""></span>`).join('');
