/*
 * SUR GLACE, UN PARTISAN (28 déc. 2026 ; JP : *améliorer […] environnements, tout le visuel*). Pur, sans DOM. La foule était un atlas de
 * 10 × 13 pixels, deux fois plus gros que ceux de la glace et des joueurs : des visages en trois taches. Chacun se dessine ici au grain de la
 * glace (28 pixels par mètre) : la tête et sa coiffure, le chandail rayé de la seconde couleur du club, les bras, les genoux, le siège.
 *
 * `partisan(vue, geste, tete)` rend un dessin de `LARGE` × `HAUTEUR` codes (0 : rien), gardé une fois fait ; `teintes` donne la couleur
 * de chaque code. Les fesses sur le siège tombent au milieu du bas du dessin.
 */
export const PARTISAN = { l: 20, h: 34 };
const { l: LARGE, h: HAUTEUR } = PARTISAN;
const COU = 19;   // la rangée du haut des épaules, assis
export const TETES = 7;   // cheveux courts, longs, tuque à pompon, casquette, crâne nu, chignon, barbe
export const GESTES = ['assis', 'mains', 'debout', 'bras'];   // 'mains' : elles applaudissent ; 'bras' : debout, les bras en l'air
/* Les codes : 1 le contour ; 2 à 5 le chandail, du creux au clair ; 6, 7 sa bande ; 8, 9 la peau ; 10, 11 les cheveux ; 12, 13 la tuque ;
   14 le pantalon ; 15, 16 le siège. */
const faits = new Map();

export function partisan(vue, geste, tete) {
  const cle = `${vue}${geste}${tete}`;
  if (!faits.has(cle)) faits.set(cle, dessiner(vue, geste, tete));
  return faits.get(cle);
}

function dessiner(vue, geste, tete) {
  const d = new Uint8Array(LARGE * HAUTEUR), debout = geste === 'debout' || geste === 'bras', leve = debout ? 6 : 0, cou = COU - leve, cx = LARGE / 2;
  const profil = vue === 'profil', dos = vue === 'dos', avance = profil ? 1.5 : 0;   // de profil, il regarde à droite, penché vers la glace
  const poser = (x, y, c) => { if (x >= 0 && y >= 0 && x < LARGE && y < HAUTEUR) d[y * LARGE + x] = c; };
  const ovale = (x0, y0, rx, ry, c) => { for (let y = Math.floor(y0 - ry); y <= y0 + ry; y++) for (let x = Math.floor(x0 - rx); x <= x0 + rx; x++) { const u = (x + 0.5 - x0) / rx, v = (y + 0.5 - y0) / ry; if (u * u + v * v <= 1) poser(x, y, typeof c === 'function' ? c(u, v, x, y) : c); } };
  const membre = (x0, y0, x1, y1, r, c) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) || 1; for (let i = 0; i <= n; i++) ovale(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r, r, c); };
  const entourer = () => { const avant = d.slice(); for (let y = 0; y < HAUTEUR; y++) for (let x = 0; x < LARGE; x++) { const o = y * LARGE + x; if (!avant[o] && ((x && avant[o - 1] > 1 && avant[o - 1] < 15) || (x < LARGE - 1 && avant[o + 1] > 1 && avant[o + 1] < 15) || (y && avant[o - LARGE] > 1 && avant[o - LARGE] < 15) || (y < HAUTEUR - 1 && avant[o + LARGE] > 1 && avant[o + LARGE] < 15))) d[o] = 1; } };
  const chandail = (u, v) => (u + v * 0.5 < -0.55 ? 5 : u + v * 0.35 < 0.25 ? 4 : u < 0.7 ? 3 : 2);
  const manche = (u, v) => (u + v < -0.5 ? 5 : u + v < 0.5 ? 4 : 2);

  // les jambes, puis le buste
  if (debout) for (let y = cou + 11; y < HAUTEUR; y++) for (let x = Math.round(cx - 4.5); x < cx + 4.5; x++) poser(x, y, Math.abs(x + 0.5 - cx) < 0.6 ? 1 : 14);
  else if (profil) membre(cx, HAUTEUR - 4, cx + 6, HAUTEUR - 5, 2.6, 14);
  else if (!dos) for (const s of [-1, 1]) ovale(cx + s * 3.2, HAUTEUR - 3, 3, 3.2, 14);
  const large = profil ? 4.6 : 6.6;
  for (let y = cou; y < cou + 12 && y < HAUTEUR; y++) {
    const v = (y - cou) / 11, l = large * Math.min(1, 0.62 + (y - cou) * 0.16), glisse = profil ? avance * (1 - v) : 0;
    for (let x = Math.floor(cx - l + glisse); x < cx + l + glisse; x++) { const u = (x + 0.5 - cx - glisse) / l; poser(x, y, y - cou === 8 || y - cou === 9 ? (u > 0.45 ? 7 : 6) : chandail(u, v)); }
  }
  // le numéro dans le dos, ou l'écusson devant : une tache de la seconde couleur
  if (dos) for (const x of [-3, -2, 1, 2]) for (let y = 3; y < 7; y++) poser(cx + x, cou + y, y === 4 && (x === -2 || x === 1) ? 4 : 6);
  else if (!profil) ovale(cx, cou + 5, 2, 1.7, 6);
  // les bras
  for (const s of profil ? [1] : [-1, 1]) {
    const e = [cx + (profil ? avance : s * 5.6), cou + 2.4];
    const [k, m] = geste === 'bras' ? (profil ? [[e[0] + 3.4, e[1] - 1.5], [e[0] + 5.5, e[1] - 9]] : [[e[0] + s * 2.2, e[1] - 4], [e[0] + s * 1.6, e[1] - 10]])
      : geste === 'mains' ? [[e[0] + (profil ? 1 : s * 0.6), e[1] + 5], [profil ? e[0] + 5 : cx + s * 1.3, e[1] + 2.4]]
      : [[e[0] + (profil ? 0 : s * 0.9), e[1] + 5], [profil ? e[0] + 5 : e[0] - s * (dos ? 0.4 : 1.6), e[1] + (dos ? 7 : 8.4)]];
    if (dos && geste === 'mains') { k[1] = e[1] + 4; m[0] = e[0] - s * 0.5; m[1] = e[1] + 5; }
    membre(...e, ...k, 1.9, manche); membre(...k, k[0] + (m[0] - k[0]) * 0.75, k[1] + (m[1] - k[1]) * 0.75, 1.7, manche);
    const b = [k[0] + (m[0] - k[0]) * 0.55, k[1] + (m[1] - k[1]) * 0.55]; ovale(...b, 1.6, 1, 6);
    if (!dos || geste !== 'mains') ovale(...m, 1.5, 1.5, u => (u > 0.2 ? 9 : 8));
    if (!profil && geste !== 'bras') for (let y = 4; y < 9; y++) if (d[(cou + y) * LARGE + Math.round(cx + s * 4 - 0.5)] < 6) poser(Math.round(cx + s * 4 - 0.5), cou + y, 2);   // le pli entre la manche et le buste
  }
  // la tête
  const tx = cx + avance * 1.6, ty = cou - 4.4;
  const crane = (u, v) => {
    if (dos) return tete === 4 ? (u > 0.35 ? 9 : 8) : v > (tete === 6 ? 0.2 : 0.72) ? 9 : u + v < -0.6 ? 11 : 10;
    const devant = profil ? u : 0.2 - Math.abs(u) * 0.35;
    const cheveux = tete === 4 ? false : v < -0.42 || (profil ? u < -0.12 && v < 0.45 : Math.abs(u) > 0.72 && v < 0.15);
    if (cheveux) return u + v < -0.75 ? 11 : 10;
    if (tete === 6 && v > 0.42 && devant > -0.3) return 10;   // la barbe
    return u > 0.5 || v > 0.7 ? 9 : 8;
  };
  if (tete === 1) ovale(tx - (profil ? 1.4 : 0), ty + 2.2, profil ? 3.4 : 4.6, 5.2, (u, v) => (dos || Math.abs(u) > 0.5 || v < 0 || profil ? 10 : 0) || 8);   // les cheveux longs, derrière
  ovale(tx, cou - 0.4, 1.8, 1.6, 9);
  ovale(tx, ty, 3.9, 4.5, crane);
  if (dos && tete === 1) ovale(tx, ty + 3, 4.2, 5.4, (u, v) => (u + v < -0.6 ? 11 : 10));
  if (profil) poser(Math.round(tx + 3.6), Math.round(ty + 0.3), 8);
  if (!dos) { const y = Math.round(ty - 0.2); for (const x of profil ? [tx + 1.4] : [tx - 2, tx + 1]) poser(Math.round(x), y, 1); if (geste === 'bras' || geste === 'mains') for (const x of profil ? [2] : [-1, 0]) poser(Math.round(tx + x), Math.round(ty + 2), 1); }
  if (tete === 5) ovale(tx - (profil ? 2.5 : 0), ty - 4.8, 1.8, 1.6, 10);
  if (tete === 2) { ovale(tx, ty - 2.2, 4.1, 3, (u, v) => (v > 0.45 ? 6 : u + v < -0.5 ? 13 : 12)); ovale(tx, ty - 5.6, 1.4, 1.3, 6); }
  if (tete === 3) { ovale(tx, ty - 2.4, 4, 2.5, (u, v) => (u + v < -0.5 ? 13 : 12)); if (!dos) for (let x = profil ? 1 : -3; x < (profil ? 6 : 3); x++) poser(Math.round(tx + x), Math.round(ty - 1), 12); }
  entourer();
  // le siège derrière lui (devant, vu de dos)
  if (!debout) for (let y = dos ? HAUTEUR - 7 : cou + 5; y < HAUTEUR; y++) for (let x = dos ? 2 : profil ? 1 : 2; x < (profil ? 5 : LARGE - 2); x++) {
    const o = y * LARGE + x, bord = y === (dos ? HAUTEUR - 7 : cou + 5);
    if (dos || !d[o]) d[o] = bord ? 16 : 15;
  }
  return d;
}

export const PEAUX = [[236, 196, 164], [214, 164, 128], [168, 116, 82], [112, 74, 54]];
export const CHEVEUX = [[46, 34, 32], [92, 60, 38], [160, 110, 58], [206, 176, 116], [142, 142, 146]];
const vers = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), NUIT = [10, 10, 20], JOUR = [255, 255, 255];
/* Les couleurs des seize codes. `clarte` : ce qui reste de lumière là où il est assis. */
export function teintes({ chandail, seconde, siege, peau, cheveux }, clarte = 1) {
  const p = PEAUX[peau], h = CHEVEUX[cheveux];
  return [null, vers(chandail, NUIT, 0.86), vers(chandail, NUIT, 0.55), vers(chandail, NUIT, 0.28), chandail, vers(chandail, JOUR, 0.16), seconde, vers(seconde, NUIT, 0.4), p, vers(p, NUIT, 0.32), h, vers(h, JOUR, 0.18),
    vers(chandail, NUIT, 0.2), vers(chandail, JOUR, 0.1), [38, 42, 58], vers(siege, NUIT, 0.45), vers(siege, NUIT, 0.1)].map(c => c && c.map(v => Math.round(v * clarte)));
}
