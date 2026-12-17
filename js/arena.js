// Sur glace. Le décor est composé une fois dans le repère de la caméra.
// Unités en mètres, abscisse dans la largeur, ordonnée vers le bas.
import { W, L, COIN, POINT, BLEUE, LIGNE_BUT, FILET, GARDIEN, BANC, porteDuBanc } from './physique.js';
import { hache } from './util.js';
import { TRIBUNES, TONS, GIVRE } from './textures-arena.js';

const N = 24, X = W / 2, Y = L / 2;
const ENCRE = '#0c1a35', ROUGE = '#d43b52', BLEU = '#2766bb';
const canevas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
};
function barre(g, x, y, w, h, ton) {
  g.fillStyle = ton;
  g.fillRect(x, y, w, h);
}
function trait(g, teinte, ep, ...points) {
  g.strokeStyle = teinte; g.lineWidth = ep;
  g.beginPath();
  points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.stroke();
}
function rond(g, x, y, r, ton, ep = 0) {
  g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI);
  if (ep) { g.strokeStyle = ton; g.lineWidth = ep; g.stroke(); }
  else { g.fillStyle = ton; g.fill(); }
}
function bord(g, marge) {
  g.beginPath();
  g.roundRect(-X - marge, -Y - marge, W + 2 * marge, L + 2 * marge, COIN + marge);
}
function texture(w, h, pixels, tons) {
  const c = canevas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h);
  for (let i = 0; i < pixels.length; i++) {
    img.data.set(tons[pixels[i]], 4 * i);
    img.data[4 * i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}
function partisans(locaux, visiteurs) {
  const tons = Object.fromEntries(TONS.map((c, i) => [String.fromCharCode(65 + i), c]));
  for (const [i, facteur] of [0.56, 0.9, 1.1, 1.4].entries()) {
    tons['abcd'[i]] = locaux.map(v => v * facteur + i * 12);
  }
  tons.e = visiteurs.map(v => v * 0.9 + 25);
  return texture(320, 208, TRIBUNES, tons).getContext('2d').getImageData(0, 0, 320, 208).data;
}
function salle(g, publicLocal, cos, max, fete) {
  const dx = 20, dy = 24, w = g.canvas.width, h = g.canvas.height;
  const img = g.createImageData(w, h), dst = img.data;
  const intensite = fete ? 0.98 : 0.78;
  for (let j = -1; j * dy < h; j++) {
    for (let i = -1; i * dx < w; i++) {
      const x = i * dx + (j & 1) * 10, y = j * dy;
      const u = (x + dx / 2 - w / 2) / N, v = ((y + dy / 2) / N - max) / cos;
      const a = Math.abs(u) - X, b = Math.abs(v) - Y;
      if (Math.hypot(Math.max(a + COIN, 0), Math.max(b + COIN, 0)) < COIN - 1.4) continue;
      const cote = a > b, inverse = cote && u > 0;
      const rang = cote ? 4 + (i & 1) : v > 0 ? 6 + (j & 1) : j & 3;
      const siege = Math.floor(hache(i, j) * 16);
      const saut = fete ? Math.round(hache(j, i, 7) * 5) : 0;
      for (let l = 0; l < dy; l++) {
        if (y + l < 0 || y + l >= h) continue;
        const ligne = (rang * 26 + Math.min(l + saut, 25)) * 320 + siege * dx;
        for (let p = 0; p < dx; p++) {
          if (x + p < 0 || x + p >= w) continue;
          const src = 4 * (ligne + (inverse ? dx - p - 1 : p)), o = 4 * ((y + l) * w + x + p);
          dst[o] = publicLocal[src] * intensite;
          dst[o + 1] = publicLocal[src + 1] * intensite;
          dst[o + 2] = publicLocal[src + 2] * intensite + 11;
          dst[o + 3] = 255;
        }
      }
    }
  }
  g.putImageData(img, 0, 0);
}
function bancs(g, clubs, joueur) {
  for (const eq of ['A', 'B']) {
    const y = -porteDuBanc(eq).x, equipe = clubs[eq];
    barre(g, X + 0.25, y - 4.65, 2.28, 9.3, ENCRE);
    barre(g, X + 0.43, y - 4.46, 1.87, 8.92, '#335171');
    barre(g, X + 1.43, y - 4.42, 0.55, 8.84, '#b87e52');
    for (let i = -3; i <= 3; i++) {
      const p = y + i * 1.19;
      g.drawImage(joueur(eq), 24, 4, 54, 56, X + 0.62, p - 0.68, 1.29, 1.34);
      trait(g, ENCRE, 0.08, [X + 0.75, p + 0.2], [X + 0.6, p - 0.77]);
    }
    barre(g, X + 2.12, y - 4.43, 0.13, 8.86, equipe.casque);
    const centre = Math.sign(y) * 2;
    barre(g, -X - 2.14, centre - 1.94, 1.86, 3.88, ENCRE);
    barre(g, -X - 2, centre - 1.8, 1.45, 3.6, '#496683');
    barre(g, -X - 1.86, centre - 1.65, 0.46, 3.3, '#ce9163');
    for (const t of [-1, 1]) barre(g, -X - 1.9, centre + t * 1.7, 1.65, 0.09, '#9bddf3');
  }
}
function enceinte(g, clubs) {
  // Les contours concentriques suivent aussi les quatre coins arrondis.
  for (const [m, ton] of [[1.02, '#122e54'], [0.94, '#a6e4f889'], [0.84, '#5585ae92'],
    [0.65, ENCRE], [0.57, '#da3549'], [0.48, '#9bafcd'], [0.39, '#f6f8ff'],
    [0.15, '#eda434'], [0.09, '#ffdf62'], [0.03, '#aa641a']]) {
    bord(g, m); g.strokeStyle = ton; g.lineWidth = 0.16; g.stroke();
  }
  bord(g, 0.84); g.setLineDash([0.08, 1.65]); g.strokeStyle = '#253a5e'; g.lineWidth = 0.4; g.stroke();
  bord(g, 0.84); g.setLineDash([0.35, 1.38]); g.strokeStyle = '#f1ffffb0'; g.lineWidth = 0.08; g.stroke(); g.setLineDash([]);
  // La publicité et les joints sont sur la face intérieure, sous la vitre.
  for (const sg of [-1, 1]) {
    g.save(); g.scale(1, sg);
    barre(g, -4.2, -Y - 1.42, 8.4, 0.74, '#a6e5ff61');
    for (let i = -3; i <= 3; i++) {
      const x = i * 1.2;
      barre(g, x - 0.6, -Y - 0.59, 1.2, 0.44, '#f8fcff');
      barre(g, x - 0.6, -Y - 0.59, 0.05, 0.44, '#91a8c6');
      barre(g, x - 0.6, -Y - 1.42, 0.07, 0.76, '#8da9c6');
      trait(g, '#d0f7ff99', 0.08, [x, -Y - 1.36], [x - 0.4, -Y - 0.78]);
      const c = i % 2 ? clubs.B.casque : clubs.A.casque;
      for (const a of [-0.22, 0, 0.22]) trait(g, c, 0.13, [x + a - 0.07, -Y - 0.25], [x + a + 0.07, -Y - 0.49]);
    }
    barre(g, -4.2, -Y - 1.45, 8.4, 0.08, '#c2eaff');
    barre(g, -4.2, -Y - 0.69, 8.4, 0.12, '#c02442');
    g.restore();
    for (let i = -8; i <= 8; i++) {
      const x = sg * (X + 0.28);
      barre(g, x - 0.14, 2 * i, 0.28, 0.04, '#768faf');
      for (let j = 0; j < 3; j++) barre(g, x - 0.07, 2 * i + 0.62 + 0.27 * j, 0.14, 0.17, i % 2 ? clubs.B.casque : clubs.A.casque);
    }
    const eq = sg > 0 ? 'A' : 'B', y = -porteDuBanc(eq).x;
    barre(g, X + 0.18, y - BANC.porte, 0.32, BANC.porte * 2, clubs[eq].casque);
    for (const t of [-1, 1]) barre(g, X + 0.1, y + t * BANC.porte, 0.54, 0.1, ENCRE);
  }
}
function surface(g, logo) {
  g.save(); bord(g, 0); g.clip();
  const tons = Array.from({ length: 10 }, (_, i) => [213 + i * 4, 234 + i * 2, 249 + i]);
  const tuile = texture(160, 160, GIVRE, tons);
  barre(g, -X, -Y, W, L, '#e4f3fe');
  for (let i = -2; i < 2; i++) for (let j = -4; j < 4; j++) {
    g.save(); g.translate(i * 7, j * 7);
    if (i % 2) { g.translate(7, 0); g.scale(-1, 1); }
    if (j % 2) { g.translate(0, 7); g.scale(1, -1); }
    g.drawImage(tuile, 0, 0, 7.09, 7.09); g.restore();
  }
  for (const [ep, ton] of [[2.3, '#4a84bc14'], [1.2, '#4179b31f'], [0.42, '#16457435']]) {
    bord(g, 0); g.strokeStyle = ton; g.lineWidth = ep; g.stroke();
  }
  barre(g, -X, -0.15, W, 0.3, ROUGE);
  for (let j = -32; j < 32; j++) barre(g, j * 0.41, -0.055, 0.22, 0.11, '#ffcdc9');
  for (const s of [-1, 1]) {
    g.save(); g.scale(1, s);
    barre(g, -X, BLEUE - 0.15, W, 0.3, '#18498f');
    barre(g, -X, BLEUE - 0.11, W, 0.21, '#347cd5');
    g.beginPath(); g.arc(0, LIGNE_BUT, FILET.enclave, Math.PI, 2 * Math.PI);
    g.fillStyle = '#89d3f2'; g.fill();
    g.strokeStyle = ROUGE; g.lineWidth = 0.09; g.stroke();
    barre(g, -X, LIGNE_BUT - 0.045, W, 0.09, ROUGE);
    const [a, b] = GARDIEN.jouer.trapeze;
    for (const t of [-1, 1]) {
      trait(g, ROUGE, 0.085, [t * a, LIGNE_BUT], [t * b, Y]);
      rond(g, t * POINT.y, POINT.neutre, 0.29, ROUGE);
      g.save(); g.translate(t * POINT.y, POINT.x);
      rond(g, 0, 0, POINT.r, ROUGE, 0.095);
      rond(g, 0, 0, 0.31, ROUGE);
      barre(g, -0.19, -0.055, 0.38, 0.11, '#fff0df');
      for (const h of [-1, 1]) for (const v of [-1, 1]) {
        trait(g, ROUGE, 0.09, [h * 0.52, v * 1.26], [h * 0.52, v * 0.3], [h * 1.26, v * 0.3]);
        trait(g, ROUGE, 0.09, [h * POINT.r, v * 0.34], [h * (POINT.r + 0.56), v * 0.34]);
      }
      g.restore();
    }
    g.restore();
  }
  rond(g, 0, 0, POINT.r, BLEU, 0.1);
  rond(g, 0, 0, POINT.r - 0.23, '#5084b56e', 0.045);
  if (logo) {
    g.globalAlpha = 0.72;
    g.imageSmoothingEnabled = true; g.drawImage(logo, -3.38, -3.38, 6.76, 6.76);
    g.globalAlpha = 1;
  }
  rond(g, 0, 0, 0.32, BLEU);
  g.restore();
}
// La barre et les poteaux sont projetés à partir des dimensions du moteur.
function cage(g, s, pente) {
  const w = FILET.large / 2, d = FILET.profond, h = FILET.haut * pente;
  const bas = x => [x, 0], haut = x => [x, -h];
  g.save(); g.translate(0, s * LIGNE_BUT);
  g.beginPath(); g.ellipse(0, s * d / 2 + 0.09, w + 0.2, d * 0.76, 0, 0, 2 * Math.PI);
  g.fillStyle = '#24457345'; g.fill();
  const cadre = [bas(-w), haut(-w), haut(w), bas(w)];
  const rouge = () => {
    g.lineJoin = 'round';
    trait(g, '#701734', 0.2, ...cadre);
    trait(g, '#ff3243', 0.13, ...cadre);
    trait(g, '#ffb991', 0.04, [-w, -h - 0.04], [w, -h - 0.04]);
  };
  if (s > 0) rouge();
  const fond = x => [x * (w - 0.14), s * d * (1 - 0.22 * x * x)];
  const toit = x => [x * (w - 0.08), s * 0.48 * d - 0.91 * h];
  const filet = [haut(-w), toit(-1), fond(-1), fond(0), fond(1), toit(1), haut(w)];
  g.beginPath(); filet.forEach(([x, y]) => g.lineTo(x, y)); g.closePath();
  g.fillStyle = '#5c80a8bb'; g.fill();
  for (let i = -6; i <= 6; i++) {
    const a = i / 6, b = (i + 6) / 12;
    trait(g, '#f2ffff', 0.04, haut(a * w), toit(a), fond(a));
    const ligne = [-1, 0, 1].map(x => fond(x).map((v, j) => v * b + toit(x)[j] * (1 - b)));
    trait(g, '#dbfaff', 0.035, ...ligne);
  }
  for (const ligne of [[bas(-w), fond(-1), fond(0), fond(1), bas(w)], [haut(-w), toit(-1), toit(1), haut(w)]]) {
    trait(g, '#577498', 0.15, ...ligne); trait(g, '#ffffff', 0.085, ...ligne);
  }
  if (s < 0) rouge();
  barre(g, 0.34, toit(0)[1] - 0.1, 0.28, 0.12, '#14765e');
  barre(g, 0.56, toit(0)[1] - 0.1, 0.08, 0.12, '#ff902d');
  g.restore();
}
export function composerArena({ cos, sin, max, min, marge, clubs, logo, joueur, match, rvb }) {
  const publicLocal = partisans(rvb(clubs.B.casque), rvb(clubs.A.casque));
  const w = Math.ceil((W + 2 * marge) * N), h = Math.ceil((max - min) * N);
  const decor = canevas(w, h), g = decor.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.translate(w / 2, max * N); g.scale(N, N * cos);
  if (match) bancs(g, clubs, joueur);
  enceinte(g, clubs); surface(g, logo);
  for (const sens of [-1, 1]) cage(g, sens, sin / cos);
  return [false, true].map(fete => {
    const c = canevas(w, h), q = c.getContext('2d');
    q.imageSmoothingEnabled = false;
    salle(q, publicLocal, cos, max, fete);
    q.drawImage(decor, 0, 0);
    return c;
  });
}
