/*
 * SUR GLACE, LE SQUELETTE DES GESTES (JP, 1er janv. 2027 : *ça bouge aucunement naturellement, ça a des limites des membres, tout peut pas
 * 360*). Un geste dit où va le bassin, comment le dos plie, où sont les mains et les pieds ; `articuler` en fait un corps possible : des os de
 * longueur fixe, et chaque jointure arrêtée où la vraie s'arrête (`LIMITES`). Les deux mains sont sur le manche, ou la main du bas l'a lâché.
 * `peindreLeCorps` peint n'importe quelle pose au grain de la planche, le proche devant le loin, avec la tête de la planche.
 * Le repère : `a` devant lui, `l` du côté de sa palette, `z` en haut ; les patins à zéro, en pixels de planche.
 */
import { motif } from './glace-chandails.js';
const COTE = 240, OX = 120, OY = 164, SOLEIL = [-0.42, -0.72, 0.55];
export const OS = { dos: 34, epaule: 16.5, bras: 19, avantBras: 20, hanche: 7, cuisse: 24, tibia: 23, cheville: 9, manche: 66, palette: 15 };
/*
 * Ce qu'un corps permet, en équipement (radians) : le dos plie vers l'avant, peu vers l'arrière et de côté ; les épaules tournent sur le bassin ;
 * un coude et un genou ne s'ouvrent pas passé droit ni ne se ferment au complet ; le bras ne va presque pas derrière l'épaule, encore moins levé,
 * ni à travers le buste ; la cuisse monte devant, recule peu, s'écarte à moitié.
 */
export const LIMITES = { dos: [-0.3, 1.15], cote: 0.42, vrille: 0.7, coude: [0.7, 2.96], genou: [0.75, 3.02], arriere: [0.72, 0.15], dedans: 0.62, ecarte: 0.8, recule: 0.75, prise: [15, 40], buste: 12 };
let T = null;
const ouvrirLaToile = () => {
  const faire = () => {
    const c = document.createElement('canvas');
    c.width = c.height = COTE;
    const g = c.getContext('2d', { willReadFrequently: true }), image = g.createImageData(COTE, COTE);
    return { c, g, image, p: new Uint32Array(image.data.buffer) };
  };
  return { ...faire(), z: new Float32Array(COTE * COTE).fill(-1e9), n: new Uint8Array(COTE * COTE), vu: null };
};
export const plus = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k], moins = (p, q) => plus(p, q, -1), long = v => Math.hypot(...v), melange = (p, q, t) => plus(p, moins(q, p), t), borne = (x, a, b) => Math.max(a, Math.min(b, x)), scal = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
/* Deux os de `m` et `n` de long entre deux points : où plie la jointure, du côté de `vers`. Trop loin, la main ou le pied s'arrête au bout de l'os. */
function plier(de, a, m, n, vers) {
  let v = moins(a, de); const d = long(v) || 1, k = Math.min(d, (m + n) * 0.995); v = v.map(x => x / d);
  const q = (m * m - n * n + k * k) / (2 * k), h = Math.sqrt(Math.max(0, m * m - q * q)), e = vers[0] * v[0] + vers[1] * v[1] + vers[2] * v[2];
  const c = plus(vers, v, -e), l = long(c) || 1;
  return { jointure: plus(plus(de, v, q), c, h / l), bout: plus(de, v, k) };
}


const unit = v => { const l = long(v) || 1; return v.map(x => x / l); };
/* Un bras : la main où on la veut, sauf ce que l'épaule, le coude et le buste refusent. `cote` : -1 la main du haut du manche, 1 l'autre. */
function bras(T, cote, cible) {
  const { bras: m, avantBras: n } = OS, E = cote < 0 ? T.G : T.R, dehors = T.r.map(x => x * cote);
  let v = moins(cible, E), f = scal(v, T.f), o = scal(v, dehors), h = scal(v, T.n);
  const d = borne(Math.hypot(f, o, h), Math.sqrt(m * m + n * n - 2 * m * n * Math.cos(LIMITES.coude[0])), Math.sqrt(m * m + n * n - 2 * m * n * Math.cos(LIMITES.coude[1]))), k = d / (Math.hypot(f, o, h) || 1);
  f *= k; o *= k; h *= k;
  const leve = borne(0.5 + h / d, 0, 1), derriere = -d * Math.sin(LIMITES.arriere[0] + (LIMITES.arriere[1] - LIMITES.arriere[0]) * leve);
  if (f < derriere) f = derriere;
  // La main ne traverse pas le buste : plus elle rentre vers l'autre épaule, plus elle passe devant.
  const dedans = borne((-OS.epaule + LIMITES.buste + 6 - o) / 10, 0, 1) * borne((10 - h) / 10, 0, 1);
  f = Math.max(f, derriere + (LIMITES.buste + 3 - derriere) * dedans);
  o = Math.max(o, -d * 0.9);
  const reste = d / (Math.hypot(f, o, h) || 1); f *= reste; o *= reste; h *= reste;
  const main = plus(plus(plus(E, T.f, f), dehors, o), T.n, h);
  // Le coude tombe et s'ouvre ; s'il entrait dans le buste ou passait derrière l'épaule, il tourne autour du bras jusqu'à sa place.
  const haut = borne(h / 14, 0, 1) * borne(1.4 - 1.6 * Math.abs(o) / d, 0, 1);   // levé, le coude regarde devant
  // Toutes ses places pèsent, la moins coûteuse plus que les autres : il y glisse, il n'y saute pas.
  const axe = unit(moins(main, E)), vers = plus(plus([0, 0, -0.5], dehors, 0.6 + 0.9 * haut), T.f, 1.2 * haut - 0.9), p = unit(plus(vers, axe, -scal(vers, axe)));
  const q3 = [axe[1] * p[2] - axe[2] * p[1], axe[2] * p[0] - axe[0] * p[2], axe[0] * p[1] - axe[1] * p[0]];
  const coude = a => plier(E, main, m, n, plus(p.map(x => x * Math.cos(a)), q3, Math.sin(a))).jointure;
  let somme = 0, poids = 0;
  for (let a = -1.2; a <= 1.25; a += 0.3) {
    const J = coude(a), u = moins(J, E), q = moins(J, T.cou), creux = Math.max(0, LIMITES.buste - 3 - Math.hypot(scal(q, T.f), Math.max(0, Math.abs(scal(q, T.r)) - 6)));
    const c = Math.abs(a) * 0.3 + 4 * Math.max(0, -scal(u, T.f) / m - Math.sin(LIMITES.arriere[0])) + 4 * Math.max(0, -scal(u, dehors) / m - Math.sin(LIMITES.dedans)) + creux * 0.5 * borne((8 - scal(u, T.n)) / 4, 0, 1) + 2 * Math.max(0, u[2] / m - 0.2) * (1 - haut);
    const w = Math.exp(-c * 6); somme += a * w; poids += w;
  }
  return { jointure: coude(somme / poids), bout: main };
}
/* Une jambe : le pied où on le veut, sauf ce que la hanche et le genou refusent ; un genou à terre se pose sur la glace. */
function jambe(H, pied, cote, ouvre) {
  const { cuisse: m, tibia: n } = OS, v = moins(pied, H), l = long(v) || 1;
  const d = borne(l, Math.sqrt(m * m + n * n - 2 * m * n * Math.cos(LIMITES.genou[0])), Math.sqrt(m * m + n * n - 2 * m * n * Math.cos(LIMITES.genou[1])));
  let [a, o, z] = v.map(x => x * d / l); o *= cote;
  a = Math.max(a, -d * Math.sin(LIMITES.recule)); o = borne(o, -d * 0.25, d * Math.sin(LIMITES.ecarte)); z = Math.min(z, -2);
  const C = plus(H, [a, o * cote, -Math.sqrt(Math.max(4, d * d - a * a - o * o))]);
  C[2] = Math.max(C[2], OS.cheville);
  const J = plier(H, C, m, n, [Math.cos(ouvre), cote * 0.12 + Math.sin(ouvre), 0.25]);
  if (J.jointure[2] < 6) J.jointure[2] = 6;
  return J;
}

/* Où pointe le manche : son tour (0 devant, + vers sa palette) et sa hauteur, en radians. Par les angles, il balaie ; il ne traverse pas sa propre main. */
const versLa = ([tour, leve]) => [Math.cos(tour) * Math.cos(leve), Math.sin(tour) * Math.cos(leve), Math.sin(leve)];
const sensDe = v => [Math.atan2(v[1], v[0]), Math.asin(borne(v[2] / (long(v) || 1), -1, 1))];
/* Le tronc d'une pose : la colonne, les épaules et ses trois axes (`n` vers la tête, `r` sa droite, `f` devant lui). */
function tronc(q) {
  const L = LIMITES, dos = borne(q.dos, ...L.dos), cote = borne(q.cote, -L.cote, L.cote), vrille = borne(q.vrille, -L.vrille, L.vrille);
  const c = Math.cos(q.roulis), s = Math.sin(q.roulis), rouler = ([a, l, z]) => [a, l * c + z * s, z * c - l * s];   // couché sur ses carres, autour des patins
  const bassin = rouler(q.bassin), n = rouler(unit([Math.sin(dos) * Math.cos(cote), Math.sin(cote), Math.cos(dos) * Math.cos(cote)]));
  const r0 = rouler([-Math.sin(vrille), Math.cos(vrille), 0]), r = unit(plus(r0, n, -scal(r0, n))), f = [r[1] * n[2] - r[2] * n[1], r[2] * n[0] - r[0] * n[2], r[0] * n[1] - r[1] * n[0]];
  const cou = plus(bassin, n, OS.dos);
  return { bassin, n, r, f, cou, G: plus(plus(cou, r, -OS.epaule), n, -3), R: plus(plus(cou, r, OS.epaule), n, -3) };
}

/*
 * Une pose voulue devient un corps. `q` : `bassin` [a, l, z] ; `dos`, `cote`, `vrille` en radians (+ : vers sa palette, l'épaule du haut du
 * manche en avant) ; `main` la main du haut, `lame` le talon de la palette, `manche` sa longueur ; `seule` (0 à 1) : la main du bas lâche et va à
 * `libre`, [devant, dehors, haut] depuis son épaule ; `piedG`, `piedD` [a, l, haut] et `ouvreG`, `ouvreD` ; `nuque` : la tête qui baisse (+) ou se lève ;
 * `roulis` : tout le corps couché sur ses carres.
 */
export function articuler(q) {
  const L = LIMITES, T = tronc(q), { bassin, n, r, f, cou } = T;
  // La palette posée sur la glace y reste : c'est la main qui recule d'un manche. Puis les deux bras tirent le bâton jusqu'où ils se rendent.
  const posee = borne(q.posee, 0, 1) ** 3, seule = borne(q.seule, 0, 1), libre = plus(plus(plus(T.R, f, q.libre[0] + 18 * Math.max(0, 1 - long(q.libre) / 28)), r, q.libre[1]), n, q.libre[2]);
  const vise = versLa(q.sens), tete = plus(plus(cou, n, 12), [3 + 4 * q.nuque, 0, 4 - 2 * Math.abs(q.nuque)]), corps = [tete, cou, melange(cou, bassin, 0.5)];
  let H = [...q.main], A, B, u, g = 26, long1;   // `long1` : de la main du haut au talon ; penché sur la rondelle, il tient son bâton plus bas
  for (let k = 0; k < 5; k++) {
    long1 = q.manche - posee * (q.manche - borne(long(moins(H, q.lame)), 0.62 * q.manche, q.manche));
    if (k < 3) H = melange(H, plus(q.lame, unit(moins(H, q.lame)), long1), posee);
    A = bras(T, -1, H); H = A.bout;
    u = unit(melange(vise, unit(moins(q.lame, H)), posee));
    if (H[2] + u[2] * long1 < 0) { const z = -H[2] / long1, c = Math.sqrt(1 - z * z) / (Math.hypot(u[0], u[1]) || 1); u = [u[0] * c, u[1] * c, z]; }
    if (seule === 1 || k === 4) break;
    // Le manche passe devant la tête et le buste, jamais au travers.
    let manque = 0;
    for (const C of corps) { const v = moins(C, H), x = borne(scal(v, u), long1 - q.manche, long1); manque = Math.max(manque, 15 - long(moins(plus(H, u, x), C))); }
    H = plus(H, [manque * (1 - seule), 0, 0]);   // d'une main, le bâton est déjà loin du corps
    // La main du bas glisse sur le manche jusqu'où son épaule la laisse aller.
    let somme = 0, poids = 0;
    for (let x = L.prise[0]; x <= L.prise[1]; x += 5) { const cible = plus(H, u, x), w = Math.exp(-1.5 * (long(moins(bras(T, 1, cible).bout, cible)) + Math.abs(x - 26) * 0.06)); somme += x * w; poids += w; }
    g = poids > 1e-9 ? somme / poids : 26;
    H = plus(H, moins(bras(T, 1, plus(H, u, g)).bout, plus(H, u, g)), 0.8 * (1 - borne(seule * 2, 0, 1)));
  }
  B = bras(T, 1, melange(plus(H, u, g), libre, seule));
  const talon = plus(H, u, long1), w = unit(plus([0, 0, 1], u, -u[2])), lie = 0.75 + (Math.asin(borne(-u[2], 0, 1)) - 0.75) * Math.max(posee, borne((16 - talon[2]) / 8, 0, 1));
  const bout = plus(talon, plus(u.map(x => x * Math.cos(lie)), w, Math.sin(lie)), OS.palette);
  const P = { bassin, cou, G: T.G, R: T.R, n, r, f, tete,
    hG: plus(bassin, [0, -OS.hanche, -1]), hR: plus(bassin, [0, OS.hanche, -1]), brasG: A, brasR: B, ouvreG: q.ouvreG, ouvreD: q.ouvreD, baton: { haut: plus(H, u, long1 - q.manche - 6), talon, bout } };
  P.jambeG = jambe(P.hG, plus(q.piedG, [0, 0, OS.cheville]), -1, q.ouvreG); P.jambeR = jambe(P.hR, plus(q.piedD, [0, 0, OS.cheville]), 1, q.ouvreD);
  return P;
}

const BOIS = 0xff72bbff, RUBAN = 0xff5c3a40;
const TISSU = n => (n < 0.44 ? 0 : n < 0.68 ? 1 : n < 0.92 ? 2 : n < 0.98 ? 3 : 4), CUIR = n => (n < 0.5 ? 0 : n < 0.88 ? 1 : n < 0.97 ? 2 : 3);
/*
 * Peint la pose. `cap` : où il se fend, `plongee` : de combien la caméra écrase la profondeur, `tete` : ce qu'on prend de la planche.
 * Le bâton est dedans : il passe devant ou derrière le corps selon où il est pour vrai.
 */
export function peindreLeCorps({ cap, plongee, pose: P, tons, modele, tete, numero, chiffres, miroir, blason }) {
  T ||= ouvrirLaToile();
  const { p, z: Z, n: N } = T, c = Math.cos(cap), s = Math.sin(cap), recul = Math.sqrt(1 - plongee * plongee * 0.9), encre = tons[1];
  if (T.vu) for (let y = T.vu[2] - 1; y <= T.vu[3] + 1; y++) { const a = y * COTE + T.vu[0] - 1, b = y * COTE + T.vu[1] + 2; p.fill(0, a, b); Z.fill(-1e9, a, b); N.fill(0, a, b); }   // seulement ce que l'autre dessin a sali
  const X0 = Math.round(P.bassin[0] * c), Y0 = Math.round(P.bassin[0] * plongee * s);
  const voir = q => { const g = q[0] * s + q[1] * c; return [q[0] * c - q[1] * s - X0 + OX, plongee * g - q[2] - Y0 + OY, recul * g + plongee * q[2]]; };
  const axe = moins(P.cou, P.bassin), la = long(axe), droite = P.r || [-P.tourne[0], P.tourne[1], 0], devantLui = P.f || [axe[2] / la, 0, -axe[0] / la];
  let x0 = COTE, x1 = 0, y0 = COTE, y1 = 0, rang = 0;
  /* Un os habillé : deux bouts, deux rayons, et sa couleur selon où l'on est le long (`t`), la clarté et le point touché. */
  function os(A, ra, B, rb, couleur, devant = 0) {
    const a = voir(A), b = voir(B), ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], n2 = ax * ax + ay * ay || 1e-6, r = Math.max(ra, rb); rang++;
    const i0 = Math.max(1, Math.floor(Math.min(a[0], b[0]) - r)), i1 = Math.min(COTE - 2, Math.ceil(Math.max(a[0], b[0]) + r)), j0 = Math.max(1, Math.floor(Math.min(a[1], b[1]) - r)), j1 = Math.min(COTE - 2, Math.ceil(Math.max(a[1], b[1]) + r));
    x0 = Math.min(x0, i0); x1 = Math.max(x1, i1); y0 = Math.min(y0, j0); y1 = Math.max(y1, j1);
    // Un os pointé vers nous est un rond à l'écran : le bout le plus près l'emporte.
    const debout = n2 < 30, essais = debout ? 5 : 2, biais = Math.sign(az) * 0.15, rr = (r + 0.5) * (r + 0.5);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i + 0.5, y = j + 0.5, t = ((x - a[0]) * ax + (y - a[1]) * ay) / n2, t0 = t < 0 ? 0 : t > 1 ? 1 : t, ex = x - a[0] - ax * t0, ey = y - a[1] - ay * t0;
      if (ex * ex + ey * ey > rr) continue;
      let mieux = -1e9, mt = 0, mx = 0, my = 0, mz = 0;
      for (let s = 0; s < essais; s++) {
        const q = debout ? s / 4 : s ? Math.max(0, Math.min(1, t + biais)) : t0, rq = ra + (rb - ra) * q, vx = x - a[0] - ax * q, vy = y - a[1] - ay * q, e = rq * rq - vx * vx - vy * vy;
        if (e <= 0) continue;
        const h = Math.sqrt(e), d = a[2] + az * q + h;
        if (d > mieux) { mieux = d; mt = q; mx = vx / rq; my = vy / rq; mz = h / rq; }
      }
      const k = j * COTE + i;
      if (mieux < -1e8 || mieux + devant <= Z[k]) continue;
      Z[k] = mieux + devant; N[k] = rang; p[k] = couleur(mt, 0.5 + 0.5 * (mx * SOLEIL[0] + my * SOLEIL[1] + mz * SOLEIL[2]), x, y, mieux);
    }
  }
  /* Du pixel touché à l'endroit du chandail : `u` à sa droite, `v` de l'épaule à l'ourlet, `face` devant ou derrière. */
  const chandail = (x, y, d) => {
    const yy = y - OY + Y0, xx = x - OX + X0, g = (d + plongee * yy) / (recul + plongee * plongee), h = plongee * g - yy, q0 = xx * c + g * s - P.bassin[0], q1 = g * c - xx * s - P.bassin[1], q2 = h - P.bassin[2], k = (q0 * axe[0] + q1 * axe[1] + q2 * axe[2]) / la;
    return { u: q0 * droite[0] + q1 * droite[1] + q2 * droite[2], v: 23 - k / la * 38, face: q0 * devantLui[0] + q1 * devantLui[1] + q2 * devantLui[2] > 0 };
  };
  const culotte = (t, n) => tons[n > 0.93 ? 6 : n > 0.62 ? 5 : 2], patin = (t, n) => tons[n > 0.84 ? 4 : n > 0.6 ? 3 : 2];
  const bas = (t, n) => tons[(t > 0.3 && t < 0.4 || t > 0.62 && t < 0.72 ? 42 : t >= 0.4 && t <= 0.62 ? 37 : 32) + TISSU(n)];
  const rangs = Number.isInteger(numero) && numero >= 0 && numero <= 99 ? [...String(numero)].map(n => chiffres[n]) : [], L = rangs.length * 5 - 1;
  const chiffre = (i, j) => i >= 0 && i < L && i % 5 < 4 && j >= 0 && j < 6 && rangs[Math.floor(i / 5)][j] & (8 >> i % 5);
  const buste = (t, n, x, y, d) => {
    const { u, v, face } = chandail(x, y, d);
    if (!face && L > 0) {
      const i = Math.floor(((miroir ? -u : u) + L) / 2), j = Math.floor((v + 11) / 2);
      if (chiffre(i, j)) return numero_;
      if (chiffre(i - 1, j) || chiffre(i + 1, j) || chiffre(i, j - 1) || chiffre(i, j + 1)) return bord_;
    } else if (face && blason) {
      const i = Math.round((miroir ? -u : u) * -1 + 24), j = Math.round(v + 14), k = (j * 48 + i) * 4;
      if (i >= 0 && i < 48 && j >= 0 && j < 28 && blason[k + 3] > 140) return (255 << 24 | blason[k + 2] << 16 | blason[k + 1] << 8 | blason[k]) >>> 0;
    }
    return tons[(v > 14.5 ? 32 : motif(modele, u, Math.max(-17, v), false)) + TISSU(n)];
  };
  const ton = hex => { const [r, v, b] = hex.slice(1).match(/../g).map(q => parseInt(q, 16)); return (255 << 24 | b << 16 | v << 8 | r) >>> 0; };
  const numero_ = ton(modele.numero), bord_ = ton(modele.clair && modele.coupe !== 'ceinture' ? '#ffffff' : '#101227');
  const manche = (t0, t1) => (t, n) => {
    const q = t0 + (t1 - t0) * t, bande = modele.manche ? modele.manche[Math.floor((q - 0.44) * 22 + modele.manche.length / 2)] : q > 0.7 && q < 0.79 || q > 0.46 && q < 0.52 ? 42 : q >= 0.52 && q <= 0.7 ? 37 : 0;
    return tons[(bande || (q < 0.18 && modele.epaule !== modele.fond ? 47 : 32)) + TISSU(n)];
  };
  const main = (t, n) => tons[52 + (t > 0.3 && t < 0.42 ? 0 : CUIR(n))];
  const jambe = (H, { jointure: K, bout: C }, ouvre, leve) => {
    const d = [Math.cos(ouvre), Math.sin(ouvre), 0], sol = [C[0], C[1], C[2] - OS.cheville], talon = plus(plus(sol, d, -6), [0, 0, 5 + leve]), pointe = plus(plus(sol, d, 8), [0, 0, 4.5]);
    os(H, 9.8, melange(H, K, 0.56), 9.2, culotte);
    os(melange(H, K, 0.5), 8.4, K, 8.2, (t, n) => bas(0, n), -0.6);
    os(K, 7.8, C, 5.6, bas, -0.4);
    os(C, 5.2, talon, 5, patin, 0.5); os(talon, 5, pointe, 4, patin, 0.5);
    os(plus(talon, [0, 0, -6]), 1.4, plus(pointe, plus([0, 0, -5.5], d, 3)), 1.4, () => tons[10], 1);
  };
  jambe(P.hG, P.jambeG, P.ouvreG, 0); jambe(P.hR, P.jambeR, P.ouvreD, P.baton ? 0 : 2);
  os(plus(P.bassin, [0, -4, 1]), 11.5, plus(P.bassin, [0, 4, 1]), 11.5, culotte);
  // Le chandail tombe des épaules jusque sur la culotte.
  os(plus(P.cou, axe, -0.12), 13, plus(P.bassin, axe, 0.17), 13.3, buste, 3);
  rang--; os(melange(P.cou, P.G, 0.55), 11, melange(P.cou, P.R, 0.55), 11, buste, 0.6);   // les épaules et le buste : une seule pièce, sans trait entre les deux
  for (const [E, B] of [[P.R, P.brasR], [P.G, P.brasG]]) {
    const v = moins(B.bout, B.jointure), l = long(v) || 1;
    os(E, 9.8, B.jointure, 7.8, manche(0, 0.5)); os(B.jointure, 7.8, plus(B.jointure, v, 0.78), 6.6, manche(0.5, 1));
    os(plus(B.bout, v, -7 / l), 6.8, plus(B.bout, v, 2.5 / l), 6, main, 0.6);
  }
  const { haut, talon, bout } = P.baton;
  os(haut, 1.5, talon, 1.5, () => BOIS, 0.5); os(talon, 2.6, bout, 2.6, () => RUBAN, 0.8);
  /* La tête de la planche, à sa place sur le cou, devant ou derrière selon où elle est pour vrai. */
  if (tete) {
    const q = voir(P.tete), dx = Math.round(q[0] - tete.x), dy = Math.round(q[1] - tete.y), d = q[2] + 9; rang++;
    for (const i of tete.pixels) {
      const x = i % tete.w + dx, y = Math.floor(i / tete.w) + dy, k = y * COTE + x;
      if (x < 1 || y < 1 || x > COTE - 2 || y > COTE - 2 || d <= Z[k]) continue;
      Z[k] = d; N[k] = rang; p[k] = tete.image[i]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
  }
  /* L'encre : le contour, et là où un membre passe devant un autre. */
  const nu = [];
  for (let y = Math.max(1, y0 - 1); y <= Math.min(COTE - 2, y1 + 1); y++) for (let x = Math.max(1, x0 - 1); x <= Math.min(COTE - 2, x1 + 1); x++) {
    const k = y * COTE + x, n = N[k];
    for (let c = 0; c < 4; c++) { const v = c === 0 ? k - 1 : c === 1 ? k + 1 : c === 2 ? k - COTE : k + COTE, m = N[v]; if (m && m !== n && (!n || n !== rang && Z[v] - Z[k] > 4.2)) { nu.push(k); break; } }
  }
  // Le tour du corps a deux pixels, comme sur les planches ; entre deux membres, un seul.
  for (const k of nu) { p[k] = encre; if (!N[k]) for (const v of [k - 1, k + 1, k - COTE, k + COTE]) if (!N[v]) p[v] = encre; }
  const avant = T.vu || [COTE, 0, COTE, 0];
  T.vu = [Math.max(1, x0 - 2), Math.min(COTE - 2, x1 + 2), Math.max(1, y0 - 2), Math.min(COTE - 2, y1 + 2)];
  const gx = Math.min(avant[0], T.vu[0]) - 1, gy = Math.min(avant[2], T.vu[2]) - 1;
  T.g.putImageData(T.image, 0, 0, gx, gy, Math.max(avant[1], T.vu[1]) - gx + 2, Math.max(avant[3], T.vu[3]) - gy + 2);
  const [x, X, y, Y] = T.vu, w = X - x + 1, h = Y - y + 1;
  return { c: T.c, sx: x, sy: y, w, h, x: x + X0 - OX, y: y + Y0 - OY };
}

/*
 * D'UN GESTE À L'AUTRE, LE CORPS BOUGE, IL NE SAUTE PAS. Une pose est une file de nombres ; chacun suit sa cible comme un membre au bout d'un
 * muscle : les mains d'abord, puis les épaules, puis le bassin, avec un peu d'erre. Le départ et l'arrivée sont la posture de la planche.
 */
const CHAMPS = [['bassin', 3, 0.85], ['dos', 1, 0.95], ['cote', 1, 0.95], ['vrille', 1, 1], ['nuque', 1, 0.8], ['roulis', 1, 0.8], ['main', 3, 1.25], ['lame', 3, 1.25], ['sens', 2, 1.25], ['manche', 1, 1], ['posee', 1, 1.25], ['seule', 1, 1.2], ['libre', 3, 1], ['piedG', 3, 1], ['piedD', 3, 1], ['ouvreG', 1, 1], ['ouvreD', 1, 1]];
const ELAN = CHAMPS.flatMap(([, n, k]) => Array(n).fill(k)), RADIANS = /^(sens|dos|cote|vrille|nuque|roulis|seule|posee|ouvre)/;
const POIDS = CHAMPS.flatMap(([nom, n]) => Array(n).fill(RADIANS.test(nom) ? 20 : 1));
export const enFile = q => CHAMPS.flatMap(([nom]) => (nom === 'sens' && !q.sens ? sensDe(moins(q.lame, q.main)) : q[nom]));
export function enPose(v) {
  const q = {}; let i = 0;
  for (const [nom, n] of CHAMPS) { q[nom] = n > 1 ? v.slice(i, i + n) : v[i]; i += n; }
  return q;
}
/* Le geste voulu (js/glace-corps.js), depuis la posture d'où il part : ce qu'il ne dit pas reste à sa place. */
export function viser(geste, base) {
  if (geste.entre) { const [a, b] = geste.entre.map(g => viser(g, base)); return a.map((x, i) => x + (b[i] - x) * geste.part); }
  const q = { ...base, ...geste, bassin: plus(base.bassin, geste.bassin || [0, 0, 0]) };
  if ('ouvre' in geste) q.ouvreG = q.ouvreD = geste.ouvre;
  const avant = tronc(base), T = tronc(q);
  q.main = geste.tient ? plus(T.cou, geste.tient) : plus(plus(base.main, moins(T.G, avant.G)), geste.main || [0, 0, 0]);
  q.manche = geste.pointe || geste.glace ? OS.manche : base.manche;
  q.posee = geste.pointe || geste.lame?.[2] > 2 ? 0 : 1;
  q.lame = geste.glace ? [...geste.glace, 0] : geste.lame ? plus([base.lame[0], base.lame[1], base.lame[2] * 0.3], geste.lame) : base.lame;
  q.sens = sensDe(geste.pointe || moins(q.lame, q.main));
  return enFile(q);
}
/* La vigueur d'un geste, par seconde : un tir part d'un coup, un étirement prend son temps. */
export const vigueur = geste => (geste ? geste.raide || (geste.vif ? 40 : 13) : 14);
/* De combien deux poses diffèrent, au pire de leurs membres, en pixels. */
export const ecartDePose = (a, b) => { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i]) * POIDS[i]); return m; };
/* Un pas de temps vers la cible ; rend ce qui reste à faire, en pixels. `porte` : la palette tient la rondelle, elle la suit de près, à ses `PORTE` par seconde au moins. */
const PORTE = 45, TIENT = CHAMPS.flatMap(([nom, n]) => Array(n).fill(/^(lame|sens|manche)$/.test(nom)));
export function suivreLaPose(etat, cible, dt, raide, porte = false) {
  for (let t = Math.min(dt, 0.1); t > 1e-6; t -= 1 / 120) {
    const h = Math.min(t, 1 / 120);
    for (let i = 0; i < cible.length; i++) {
      const w = porte && TIENT[i] ? Math.max(raide, PORTE) : raide * ELAN[i];
      etat.elan[i] += (w * w * (cible[i] - etat.pose[i]) - 1.7 * w * etat.elan[i]) * h;
      etat.pose[i] += etat.elan[i] * h;
    }
  }
  return ecartDePose(cible, etat.pose);
}
/* Les pieds du patineur : en glisse, ou à `u` (0 à 1) de sa foulée, une jambe qui pousse de côté pendant que l'autre revient dessous. */
export function pieds(u, force) {
  const pied = (cote, x) => {
    const glisse = cote < 0 ? [7, -11, 0] : [-7, 12, 0], t = x < 0.5 ? x * 2 : (x - 0.5) * 2, e = t * t * (3 - 2 * t);
    const pas = x < 0.5 ? [9 - 31 * e, cote * (8 + 19 * e), 0] : [-22 + 31 * e, cote * (27 - 19 * e), 7 * Math.sin(Math.PI * t)];
    return glisse.map((v, i) => v + (pas[i] - v) * force);
  };
  return { piedG: pied(-1, u), piedD: pied(1, (u + 0.5) % 1) };
}
