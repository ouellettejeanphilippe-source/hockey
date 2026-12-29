/*
 * SUR GLACE, L'ARÉNA AUTOUR DE LA GLACE (28 déc. 2026 ; JP : *améliorer […] environnements, tout le visuel*). Pur, sans DOM. La bande, les
 * baies vitrées, les gradins et les bancs se peignaient à la moitié du grain de la glace et des joueurs : des marches et des aplats. Les
 * voici au même grain (`n` : 28 pixels par mètre), une seule fois par match.
 *
 * Chaque pixel suit son rayon, du plus haut vers la glace, jusqu'à ce qu'il touche quelque chose : la face ou le dessus de la bande et ses
 * annonces, la lisse, une marche, un banc. Une baie traversée laisse un voile, un reflet, un montant. La distance à la bande
 * (`horsGlace`) dit de combien le rayon avance sans rien manquer.
 */
import { L, W, COIN } from './physique.js';
import { GRADINS, HAUT, auSol, enLong, leve } from './glace-camera.js';
import { VITRE, RANGS, TOUR, auBanc, dansLAllee, mele, ouSurLeTour, rvb } from './glace-foule.js';
import { hache } from './util.js';

const MUR = 0.6, TRANCHE = 0.12, MONTANT = 1.8;   // la baie : à combien de la bande, son épaisseur vue de haut, un montant tous les…, m
const NOMBRE = 32, NUIT = [9, 9, 16], CLAIR = [226, 240, 250], ACIER = [78, 98, 116], OR = [233, 187, 28], BLANC = [243, 242, 236];
export const PANNEAU = TOUR / NOMBRE;   // une annonce, m

/* Dehors, la neige poussée le long de la bande : sa largeur à `s` m du tour. */
const congere = s => 0.3 + 0.16 * Math.sin(s * 0.9) + 0.11 * Math.sin(s * 2.3 + 1) + 0.06 * Math.sin(s * 5.1);
/* La direction qui sort de la glace, au point (x, y) de la bande. */
function normale(x, y) {
  const a = Math.max(0, Math.abs(x) - L / 2 + COIN) * Math.sign(x), b = Math.max(0, Math.abs(y) - W / 2 + COIN) * Math.sign(y), m = Math.hypot(a, b) || 1;
  return [a / m, b / m];
}
/*
 * `surface(x, y, j, r, dehors)` : le ton de la glace ; `affiche(k, haut)` : la k-ième annonce, { data, w, h } à `haut` pixels de haut. Rend
 * { data, w, h, nue } : les pixels RVBA, et où la glace n'est ni peinte ni derrière la baie (les lames y marquent).
 */
export function peindreLeDecor({ G, n, surface, affiche, locaux, clubs, estNue, lieu = {} }) {
  const w = 2 * Math.ceil(G.demiTravers * n), h = 2 * Math.ceil((G.pMax - G.pMin) * n / 2), data = new Uint8ClampedArray(w * h * 4), nue = new Uint8Array(w * h);
  const loc = lieu.siege ? mele(rvb(locaux[0]), ...lieu.siege) : rvb(locaux[0]), plinthe = lieu.plinthe || OR, lisse = mele(loc, NUIT, 0.62), lisseClaire = mele(loc, CLAIR, 0.28), marche = mele(loc, NUIT, 0.84), nez = mele(loc, NUIT, 0.66), siege = mele(loc, NUIT, 0.6), siegeClair = mele(loc, NUIT, 0.36);
  const { cos, sin } = G, face = Math.max(6, Math.round((HAUT.bande - 0.36) * sin * n)), dessus = Math.round((VITRE.bande - VITRE.plinthe) * n) - 1;
  /* L'annonce sous un point de la bande ; `v` : 0 en haut, 1 en bas. Au bout de près, elle se lit d'en haut, tête en bas : retournée. */
  const annonce = (x, y, v, haut) => {
    const s = ouSurLeTour(x, y) / PANNEAU + 0.5, k = Math.floor(s), c = affiche(k % NOMBRE, haut), envers = G.axe === 'couchee';
    let u = s - k; if (envers) u = 1 - u;
    if (enLong(G, x, y) < 4 - G.demiGlace) { u = 1 - u; v = 1 - v; }
    const o = (Math.min(c.h - 1, Math.floor(v * c.h)) * c.w + Math.min(c.w - 1, Math.floor(u * c.w))) * 4;
    return [c.data[o], c.data[o + 1], c.data[o + 2]];
  };
  /* Ce qui est au sol derrière la baie : le banc, le cachot, la table du marqueur, ou les marches. */
  const derriere = (x, y, d) => {
    const e = d - VITRE.vitre;
    if (auBanc(x, y, d) && d < VITRE.vitre + 1.75) {
      const banc = y > 0, ax = Math.abs(x), dans = banc ? ax > 2 && ax < 14 : ax > 1 && ax < 5, club = rvb(clubs[x < 0 ? 0 : 1]);
      if (!banc && ax <= 0.9) return e > 0.35 && e < 1 ? (e < 0.42 ? BLANC : mele([196, 160, 112], NUIT, (ax * 9 % 1) * 0.12)) : [30, 33, 44];   // la table
      if (!dans) return e > 1.62 ? nez : [24, 26, 36];
      const bout = Math.min(...(banc ? [ax - 2, 14 - ax] : [ax - 1, 5 - ax]));
      if (bout < 0.09 || e > 1.6) return mele(club, CLAIR, 0.3);
      if (e > 1.42) return mele(club, NUIT, 0.12);                                                          // le mur du fond, aux couleurs du club
      if (e > 0.82 && e < 1.28) return (e - 0.82) % 0.16 < 0.035 ? [112, 76, 44] : mele([198, 152, 96], NUIT, ((ax * 1.7 + e * 5) % 1) * 0.14);   // les planches
      if (e > 0.06 && e < 0.2 && ax * 0.6 % 1 < 0.5) { const g = (ax + 0.2) % 0.2; return g < 0.13 ? (e < 0.1 ? [236, 122, 40] : [214, 232, 220]) : [58, 62, 74]; }   // les bouteilles d'eau
      return (Math.floor(ax * 7) + Math.floor(e * 7)) % 2 ? [44, 48, 62] : [39, 43, 56];                    // le tapis de caoutchouc
    }
    const p = e - RANGS.premier + 0.45 - RANGS.pres * Math.max(0, -enLong(G, ...normale(x, y))), rang = Math.floor(p / RANGS.creux), q = p - rang * RANGS.creux, ombre = Math.max(0.2, 1 - 0.17 * Math.max(0, rang)), s = ouSurLeTour(x, y);
    let c = q < 0.07 ? nez : marche;
    if (dansLAllee(s)) c = q % 0.4 < 0.06 ? mele(OR, NUIT, 0.45) : mele(marche, CLAIR, q % 0.4 < 0.22 ? 0.16 : 0.1);
    else if (rang >= 0 && q > 0.3 && q < 0.68) { const g = s / RANGS.siege % 1; if (g > 0.14 && g < 0.86) c = q < 0.38 ? siegeClair : siege; }
    // DEHORS : la neige tombée sur les marches, plus épaisse contre la contremarche, jamais dans les allées qu'on a pelletées
    if (lieu.neige && !(dansLAllee(s) && rang >= 0) && hache(Math.floor(s * 5), Math.floor(d * 9)) < (rang < 0 ? 0.92 : q < 0.22 ? 0.78 : 0.24)) c = mele([214, 226, 242], NUIT, 0.12 + 0.2 * hache(Math.floor(s * 11), Math.floor(d * 13)));
    return c.map(v => v * ombre);
  };
  // la distance à la bande dans le repère de l'écran (`horsGlace`), et de combien le rayon avance : jusqu'à la bande sur la glace, au plus
  // près d'une marche dans les gradins, un demi-pixel entre les deux
  const HA = G.demiTravers - GRADINS - COIN, HL = G.demiGlace - COIN, FINESSE = 0.5 / n, chute = cos / sin;
  const loin = (a, l) => { const u = Math.abs(a) - HA, v = Math.abs(l) - HL; return (u > 0 && v > 0 ? Math.sqrt(u * u + v * v) : u > v ? u : v) - COIN; };
  const leves = Float64Array.from({ length: 4096 }, (_, i) => leve(G, (i / 4095 - 0.5) * 2 * (G.demiLong + 4))), pasDuLeve = 4095 / (2 * (G.demiLong + 4)), levee = l => leves[Math.max(0, Math.min(4095, (l * pasDuLeve + 2048) | 0))];
  for (let j = 0; j < w; j++) {
    const a = (j + 0.5 - w / 2) / n;
    for (let r = 0; r < h; r++) {
      const p = G.pMax - (r + 0.5) / n, bas = p / cos, haute = (p - HAUT.max * sin) / cos, o = (r * w + j) * 4;
      let l = haute, vitre = null, tranche = false, z = 0, d = loin(a, l), avant = d;
      if (d < 0 && loin(a, bas) < 0) l = bas;
      else for (;;) {
        z = Math.max(0, (p - l * cos) / sin); const lv = levee(l), haut = HAUT.bande + (HAUT.vitre - HAUT.bande) * lv;
        if (!vitre && !tranche && z <= (lv > 0 ? haut : 0) + 1e-9 && z >= HAUT.bande * lv) {
          const dans = d >= MUR && d < MUR + TRANCHE;
          if (dans && (avant >= MUR || l === haute)) tranche = true;
          else if ((avant - MUR) * (d - MUR) < 0) vitre = { z, haut, l };
        }
        const sol = d < 0 ? 0 : d < VITRE.vitre ? HAUT.bande * lv : (HAUT.gradins + (d - VITRE.vitre) * HAUT.pente) * lv;
        if (l >= bas || z <= sol) break;
        avant = d;
        l = Math.min(bas, l + (d < 0 ? Math.max(FINESSE, -d) : d > VITRE.vitre ? Math.max(FINESSE, Math.min(d - VITRE.vitre, (z - sol) / (chute + 0.8))) : FINESSE)); d = loin(a, l);
      }
      const q = auSol(G, a, l), { x, y } = q; d = loin(a, l);
      const devant = d >= 0 && d < VITRE.bande ? enLong(G, ...normale(x, y)) * leve(G, l) : 0;   // la bande montre sa face quand elle regarde vers nous
      const deFace = devant > 0.3 && d >= 0 && d < 0.06 && z < HAUT.bande * leve(G, l) - 0.03;
      let c;
      if (d < 0) { c = surface(x, y, j, r, d); if (lieu.neige && d > -congere(ouSurLeTour(x, y))) c = d > -0.5 * congere(ouSurLeTour(x, y)) ? [244, 249, 255] : [222, 234, 248]; if (!vitre && !tranche && estNue(c)) nue[r * w + j] = 1;
        if (lieu.lueur && d > -lieu.lueur) c = mele(c, rvb(locaux[0]), 0.3 * (1 + d / lieu.lueur) ** 2); }   // les écrans de la bande, reflétés dans la glace
      else if (deFace) {   // LA FACE DE LA BANDE : la plinthe, l'annonce, l'ombre de la lisse
        c = z < 0.05 ? mele(plinthe, NUIT, 0.4) : z < 0.18 ? plinthe : z < 0.24 ? mele(BLANC, NUIT, 0.16) : z > HAUT.bande - 0.12 ? mele(BLANC, NUIT, 0.24) : annonce(x, y, (HAUT.bande - 0.12 - z) / (HAUT.bande - 0.36), face);
      } else if (d < VITRE.plinthe) c = d < 0.04 ? mele(plinthe, NUIT, 0.42) : plinthe;
      else if (d < VITRE.bande) { const v = (d - VITRE.plinthe) / (VITRE.bande - VITRE.plinthe); c = v < 0.1 ? mele(BLANC, NUIT, 0.18) : devant > 0.3 ? mele(BLANC, NUIT, v * 0.1) : annonce(x, y, 1 - (v - 0.1) / 0.9, dessus); }
      else if (d < VITRE.lisse) c = d < VITRE.bande + 0.045 ? lisseClaire : lisse;
      else if (d < VITRE.vitre) c = mele(lisse, NUIT, 0.5);
      else c = derriere(x, y, d);
      if (vitre || tranche) {
        const ici = vitre ? auSol(G, a, vitre.l) : q, s = ouSurLeTour(ici.x, ici.y), montant = s % MONTANT < 1.6 / n;
        let k = 0.1;
        if (tranche) k = montant ? 0.35 : 0.66;
        else if (vitre.haut - vitre.z < 0.07) k = 0.75;
        else { const f = ((s + vitre.z * 0.7) % 3.4 + 3.4) % 3.4; k = f < 0.34 ? 0.3 : f > 0.46 && f < 0.56 ? 0.24 : 0.1; }
        c = mele(c, montant && !tranche ? ACIER : tranche && montant ? ACIER : CLAIR, montant ? 0.85 : k);
      }
      data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255;
    }
  }
  return { data, w, h, nue };
}
