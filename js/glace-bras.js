/*
 * SUR GLACE, LES BRAS DE NOUVEAU PENDANT UN GESTE DU BÂTON. La planche peint les bras au repos ; quand le bâton part (tir, frappé, passe,
 * réception), les siens ne peuvent plus suivre. Ceux-ci sont peints au grain de la planche, avec ses tons : l'épaule, le coude qui plie, la
 * manche et ses bandes, le gant refermé sur le manche. Tout est dans le repère de la planche, avant le miroir : les patins à (0, 0), un
 * droitier, la main gauche au pommeau, la droite plus bas.
 */
const COTE = 176, OX = 88, OY = 124;   // la toile et où tombent les patins dedans
const EPAULE = { avant: 3, cote: 19, haut: 69, plongee: 0.45 };
const LONG = 37, SOLEIL = [-0.42, -0.72, 0.55];
let toile = null;
function ouvrirLaToile() {
  const c = document.createElement('canvas');
  c.width = c.height = COTE;
  const g = c.getContext('2d', { willReadFrequently: true }), image = g.createImageData(COTE, COTE);
  return { c, g, image, p: new Uint32Array(image.data.buffer) };
}
/* L'épaule d'un côté (-1 : la gauche, 1 : la droite), le joueur tourné vers `cap` sur la planche. */
function epauleDe(cap, cote, baisse = 0) {
  const { avant, cote: large, haut, plongee } = EPAULE, c = Math.cos(cap), s = Math.sin(cap);
  return { x: avant * c - cote * large * s, y: baisse - haut + plongee * (avant * s + cote * large * c) };
}
/* Le coude : le bras plie quand la main est près, vers le bas et vers l'extérieur. */
function coudeDe(e, m, cote, cap) {
  const dx = m.x - e.x, dy = m.y - e.y, d = Math.hypot(dx, dy) || 1, creux = Math.sqrt(Math.max(0, LONG * LONG - d * d)) / 2 * 0.72;
  const versX = -cote * Math.sin(cap) - 0.35 * Math.cos(cap), versY = 0.75;
  let nx = -dy / d, ny = dx / d;
  if (nx * versX + ny * versY < 0) { nx = -nx; ny = -ny; }
  return { x: e.x + dx * 0.5 + nx * creux, y: e.y + dy * 0.5 + ny * creux };
}
/* Des bouts de membre bout à bout : [x0, y0, r0, x1, y1, r1]. `couleur(k, t, n, x, y)` : le bout, où l'on est le long, la clarté (0 à 1). */
function peindre(p, bouts, encre, couleur) {
  const xs = bouts.flatMap(b => [b[0] - b[2], b[0] + b[2], b[3] - b[5], b[3] + b[5]]), ys = bouts.flatMap(b => [b[1] - b[2], b[1] + b[2], b[4] - b[5], b[4] + b[5]]);
  const x0 = Math.max(0, Math.floor(Math.min(...xs) + OX) - 2), x1 = Math.min(COTE - 1, Math.ceil(Math.max(...xs) + OX) + 2);
  const y0 = Math.max(0, Math.floor(Math.min(...ys) + OY) - 2), y1 = Math.min(COTE - 1, Math.ceil(Math.max(...ys) + OY) + 2);
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    const x = i + 0.5 - OX, y = j + 0.5 - OY;
    let mieux = 9, k = 0, t = 0, ux = 0, uy = 0;
    bouts.forEach((b, n) => {
      const ax = b[3] - b[0], ay = b[4] - b[1], q = Math.max(0, Math.min(1, ((x - b[0]) * ax + (y - b[1]) * ay) / (ax * ax + ay * ay || 1))), r = b[2] + (b[5] - b[2]) * q;
      const vx = x - b[0] - ax * q, vy = y - b[1] - ay * q, e = Math.hypot(vx, vy) - r;
      if (e < mieux) { mieux = e; k = n; t = q; ux = vx / r; uy = vy / r; }
    });
    if (mieux > 1.35) continue;
    if (mieux > -0.1) { p[j * COTE + i] = encre; continue; }
    const uz = Math.sqrt(Math.max(0, 1 - ux * ux - uy * uy));
    p[j * COTE + i] = couleur(k, t, 0.5 + 0.5 * (ux * SOLEIL[0] + uy * SOLEIL[1] + uz * SOLEIL[2]), x, y);
  }
}
/* Les cinq tons d'un tissu, du creux au reflet. */
const ton = n => (n < 0.27 ? 0 : n < 0.46 ? 1 : n < 0.8 ? 2 : n < 0.92 ? 3 : 4);
/*
 * `mains` : { h: la main gauche, b: la droite } ; `ux`, `uy` : le manche, du pommeau vers la lame ; `etage` : 'manches' (sous le bâton)
 * ou 'gants' (par-dessus). Rend le canevas, à poser à (-OX, -OY).
 */
export function lesBras(etage, { cap, mains, ux, uy, baisse, tons, modele, M }) {
  toile ||= ouvrirLaToile();
  const { c, g, image, p } = toile, encre = tons[1];
  p.fill(0);
  const loinX = M ? Math.round(M[4] - 69 * M[2] + 12 * Math.cos(cap)) : 0, loinY = M ? Math.round(M[5] + 69 - 69 * M[3]) : 0;   // fendu (`M`, js/glace-nouveau.js), le haut du corps est ailleurs : la toile le suit
  const la = m => ({ x: m.x - loinX, y: m.y - loinY }), deux = [[la(mains.h), -1], [la(mains.b), 1]];
  if (Math.cos(cap) < 0) deux.reverse();   // le plus loin d'abord
  for (const [m, cote] of deux) {
    let e = epauleDe(cap, cote, baisse);
    if (M) e = la({ x: M[0] * e.x + M[2] * e.y + M[4], y: M[1] * e.x + M[3] * e.y + M[5] });
    const k = coudeDe(e, m, cote, cap), l1 = Math.hypot(k.x - e.x, k.y - e.y), l2 = Math.hypot(m.x - k.x, m.y - k.y), l = l1 + l2 || 1;
    const vx = (m.x - k.x) / (l2 || 1), vy = (m.y - k.y) / (l2 || 1);
    if (etage === 'manches') {
      peindre(p, [[e.x, e.y, 7.4, k.x, k.y, 6.4], [k.x, k.y, 6.4, m.x - vx * 4, m.y - vy * 4, 5.2]], encre, (n, t, clair, x, y) => {
        const u = n ? (l1 + t * l2) / l : t * l1 / l, pli = Math.hypot(x - k.x, y - k.y) < 6.5 && Math.abs((x * vy - y * vx + 40) % 4) < 1 ? 1 : 0;
        const bande = modele.manche ? modele.manche[Math.floor((u - 0.55) * l / 1.7 + modele.manche.length / 2)] : u > 0.72 && u < 0.8 ? 42 : u > 0.56 && u < 0.72 ? 37 : 0;
        return tons[(bande || (u < 0.2 && modele.epaule !== modele.fond ? 47 : 32)) + Math.max(0, ton(clair) - pli)];
      });
      continue;
    }
    // LE GANT : la manchette dans l'axe de l'avant-bras, le poing en travers du manche, ses rouleaux
    const px = -uy, py = ux, dos = px * -vx + py * -vy > 0 ? 1 : -1;
    peindre(p, [[m.x - vx * 8, m.y - vy * 8, 6.6, m.x - vx * 3, m.y - vy * 3, 5.4], [m.x - ux * 3 + px * dos, m.y - uy * 3 + py * dos, 5.3, m.x + ux * 3 + px * dos, m.y + uy * 3 + py * dos, 5.1]], encre, (n, t, clair, x, y) => {
      const s = (x - m.x) * ux + (y - m.y) * uy, v = Math.max(0, Math.min(3, ton(clair) - 1));
      if (!n && t < 0.12) return tons[52];
      return tons[52 + (n && Math.abs(((s + 20) % 3.4) - 1.7) < 0.5 ? Math.max(0, v - 1) : v)];
    });
  }
  g.putImageData(image, 0, 0);
  return { c, x: loinX - OX, y: loinY - OY };
}

/*
 * LES JAMBES D'UN JOUEUR QUI SE FEND (`seFendre`, js/glace-nouveau.js ; JP, 1er janv. 2027 : *le principe de l'étirement est bien, mais
 * l'animation est laide*). Tordre celles de la planche les écrasait. Celles-ci plient pour vrai : la hanche, le genou et la cheville sur la
 * glace, puis à l'écran. La jambe arrière pousse et s'allonge ; l'autre fait un grand pas et son genou encaisse.
 */
const JAMBE = { cuisse: 25, tibia: 24, cheville: 10, large: 7, ecart: 13, ouvre: 9, pas: 25, tendue: 0.97 };
export function lesJambes({ part, cap, bassin, plongee, hanche, tons }) {
  toile ||= ouvrirLaToile();
  const { c, g, image, p } = toile, J = JAMBE, cos = Math.cos(cap), sin = Math.sin(cap), av = bassin * part, encre = tons[1];
  const X0 = Math.round(av * cos), Y0 = Math.round(av * plongee * sin), ecran = (a, l, z) => [a * cos - l * sin - X0, plongee * (a * sin + l * cos) - z - Y0];
  p.fill(0);
  const derriere = J.tendue * Math.sqrt((J.cuisse + J.tibia) ** 2 - (hanche - J.cheville) ** 2);
  const jambes = [[-1, av + 9 + (J.pas - 9) * part], [1, (av - derriere) * part - 12 * (1 - part)]];   // le côté, puis où se pose la cheville
  if (sin < 0) jambes.reverse();   // la plus loin d'abord
  else if (sin < 0.3 && cos < 0) jambes.reverse();
  for (const [cote, pose] of jambes) {
    const large = cote * J.large, devant = cote < 0, pied = cote * (J.ecart + (devant ? 0 : J.ouvre * part * sin * sin));
    let da = pose - av, dz = J.cheville - hanche;
    const l = Math.hypot(da, dz), max = J.cuisse + J.tibia, k = Math.min(l, max), q = (J.cuisse ** 2 - J.tibia ** 2 + k * k) / (2 * k), h = Math.sqrt(Math.max(0, J.cuisse ** 2 - q * q));
    const ga = av + da / l * q - dz / l * h, gz = hanche + dz / l * q + da / l * h;   // le genou, toujours vers l'avant
    const H = ecran(av, large, hanche), G = ecran(ga, (large + pied) / 2 + cote * 2, gz), leve = devant ? 0 : 3 * part;
    const C = ecran(pose, pied, J.cheville + leve), T = ecran(pose - 5, pied, 6 + leve * 1.6), B = ecran(pose + 8, pied, 5.5);
    const t0 = ecran(pose - 9, pied, leve * 1.6 - 1.5), b0 = ecran(pose + 12, pied, -1.5);
    peindre(p, [[...t0, 1.5, ...b0, 1.5]], encre, (n, t) => tons[t > 0.15 && t < 0.9 ? 10 : 9]);
    peindre(p, [[...C, 5, ...T, 5], [...T, 4.8, ...B, 4]], encre, (n, t, clair) => tons[clair > 0.86 ? 4 : clair > 0.6 ? 3 : 2]);
    peindre(p, [[...G, 7.6, ...C, 5.2]], encre, (n, t, clair) => tons[(t > 0.3 && t < 0.4 || t > 0.62 && t < 0.72 ? 42 : t >= 0.4 && t <= 0.62 ? 37 : 32) + ton(clair)]);
    peindre(p, [[...H, 9, H[0] + (G[0] - H[0]) * 0.8, H[1] + (G[1] - H[1]) * 0.8, 7.9]], encre, (n, t, clair) => tons[clair > 0.9 ? 7 : clair > 0.72 ? 6 : clair > 0.35 ? 5 : 2]);
  }
  const D = ecran(av, -J.large + 2, hanche + 3), E = ecran(av, J.large - 2, hanche + 3);
  peindre(p, [[...D, 12, ...E, 12]], encre, (n, t, clair) => tons[clair > 0.9 ? 7 : clair > 0.72 ? 6 : clair > 0.35 ? 5 : 2]);   // le bassin, d'une seule pièce
  g.putImageData(image, 0, 0);
  return { c, x: X0 - OX, y: Y0 - OY };
}
