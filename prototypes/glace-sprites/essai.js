/*
 * L'ESSAI DE STYLE, POSÉ DANS LE JEU (docs/cahier-sprites-glace.md § 9) : sur une capture du jeu avec La 94, le joueur
 * d'aujourd'hui puis l'essai dessiné en pixels, à la même taille (la hauteur de la glisse), réduits une fois et lissés
 * comme le jeu le fait depuis la PR #593. Les deux portent les mêmes couleurs de club : seul le dessin change.
 */
import { FOULEES_GLACE } from '../../js/foulees.js';

const q = new URLSearchParams(location.search), ORDI = q.has('ordi');
const canvas = document.getElementById('c'), cx = canvas.getContext('2d');
const DPR = devicePixelRatio || 1, W = innerWidth, H = innerHeight;
canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR); cx.setTransform(DPR, 0, 0, DPR, 0, 0);

/* La 94 (js/glace-camera.js `c94`) : k = la hauteur / (0,45 de la longueur × la plongée × le cran plus loin du téléphone). */
const L = 52, COS = Math.cos(0.45), K = H / (0.45 * L * COS * (ORDI ? 1 : 1.35));
const CASE = Math.round(K * 2.45);   // la case de 96 px du joueur qui patine (`dessinerFoulee`)

const rvb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const clarte = h => { const [r, v, b] = rvb(h); return (0.3 * r + 0.59 * v + 0.11 * b) / 255; };
const hexa = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
function ton(h, k) {   // `ton` de js/sur-glace.js
  const c = rvb(h), l = clarte(h);
  if (k > 0) { const plus = 255 * k * 0.5 * (1 - l); return hexa([c[0] * (1 + k) + plus * 1.15, c[1] * (1 + k) + plus, c[2] * (1 + k) + plus * 0.8]); }
  const f = 1 + k * (1 - 0.4 * l);
  return hexa([c[0] * f * 0.96, c[1] * f, c[2] * f * 1.06 - 10 * k]);
}
/* Aujourd'hui : les lettres des planches de 96 px, teintes comme `teintesDe` le ferait pour un club rouge brique. */
function paletteDuJeu(bg, bande, culotte) {
  return { k: '#101014', J: bg, j: ton(bg, 0.3), d: ton(bg, -0.3), c: ton(bg, -0.6), i: ton(bg, -0.45), T: bande, S: '#e8c39e', s: '#c49672', H: bg, h: ton(bg, 0.35),
    P: culotte, p: ton(culotte, 0.45), G: bande, K: '#15161c', B: '#9a6a34', E: '#5f3f1a', b: '#1c1c22', Q: '#f2f4f7', q: '#c4c9d2', W: '#fff3d8', o: 'rgba(8,20,48,0.26)',
    A: ton(bg, -0.4), U: ton(bg, 0.85), u: ton(bg, 0.65), a: ton(bande, -0.35), r: '#9faaca', v: '#374063' };
}
function grille(lignes, pal, w, h) {   // des lignes de lettres → un canvas, et la boîte du joueur (sans l'ombre)
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); let y0 = h, y1 = 0;
  lignes.forEach((l, y) => [...l].forEach((ch, x) => {
    const col = pal[ch]; if (!col || ch === '.') return;
    g.fillStyle = col; g.fillRect(x, y, 1, 1); if (ch !== 'o') { y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  }));
  return { c, y0, y1 };
}
function reduite(src, w, h) {   // `reduite` de js/sur-glace.js : au plus proche jusqu'au multiple entier, puis lissée
  const m = Math.max(1, Math.ceil(w / src.width)), net = document.createElement('canvas'); net.width = src.width * m; net.height = src.height * m;
  const gn = net.getContext('2d'); gn.imageSmoothingEnabled = false; gn.drawImage(src, 0, 0, net.width, net.height);
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(net, 0, 0, c.width, c.height); return c;
}
/* Un joueur posé : ses patins (son ancre) en (x, y), son image à l'échelle `k` (px CSS par pixel dessiné). */
function poser(im, ancre, x, y, k) {
  const w = im.c.width * k, h = im.c.height * k;
  cx.imageSmoothingEnabled = false;
  cx.drawImage(reduite(im.c, w * DPR, h * DPR), Math.round(x - ancre[0] * k), Math.round(y - ancre[1] * k), w, h);
}
const texte = (t, x, y, taille = 12, encre = '#e8eaf0') => { cx.font = `600 ${taille}px system-ui, sans-serif`; cx.fillStyle = encre; cx.textBaseline = 'top'; cx.fillText(t, x, y); };

const lire = n => fetch(`./essai/${n}.json`).then(r => r.json());
const [pals, glisse, ...temps] = await Promise.all([lire('palettes'), lire('glisse-E'), ...[1, 2, 3, 4].map(k => lire(`foulee-E-${k}`))]);
const brique = { bg: '#9e2a2b', bande: '#e9dfc4', culotte: '#2b2427' };
const auj = grille(FOULEES_GLACE[2][0].split('|').map(l => l.replace(/\d+/g, n => '.'.repeat(+n))), paletteDuJeu(brique.bg, brique.bande, brique.culotte), 96, 96);
const kAuj = CASE / 96, haut = (auj.y1 - auj.y0) * kAuj;              // la hauteur du joueur d'aujourd'hui qui glisse, en px CSS
const nos = [glisse, ...temps].map(c => ({ im: grille(c.lignes, pals.brique, c.largeur, c.hauteur), ancre: c.ancre }));
const kNos = haut / (nos[0].im.y1 - nos[0].im.y0);                    // l'essai à la même hauteur

const fond = new Image(); fond.src = `../../docs/cahier-sprites-glace/essai/fond-${ORDI ? 'ordi' : 'telephone'}.png`; await fond.decode();
function dessiner(t) {
  cx.imageSmoothingEnabled = true; cx.drawImage(fond, 0, 0, W, H);
  const sol = ORDI ? 226 : 222, xs = ORDI ? [330, 470, 610, 730, 850, 970] : [62, 152, 242, 332];
  poser(auj, [39, 76], xs[0], sol, kAuj);
  if (q.has('anime')) poser(nos[1 + Math.floor(t / 125) % 4].im, nos[1].ancre, xs[1], sol, kNos);
  else if (ORDI) nos.forEach((n, i) => poser(n.im, n.ancre, xs[i + 1], sol, kNos));
  else [0, 1, 3].forEach((j, i) => poser(nos[j].im, nos[j].ancre, xs[i + 1], sol, kNos));
  const y = ORDI ? 858 : 716, x0 = ORDI ? 470 : 10;
  if (ORDI) { cx.fillStyle = 'rgba(10,11,14,0.85)'; cx.fillRect(x0 - 10, y - 8, 520, 44); }
  texte(ORDI ? 'En haut, de gauche à droite : le joueur d’aujourd’hui, puis l’essai :' : 'En haut, de gauche à droite : le joueur', x0, y);
  texte(ORDI ? 'la glisse et les quatre temps de la foulée. Même taille, mêmes couleurs.' : 'd’aujourd’hui, puis l’essai : la glisse, et deux', x0, y + 16);
  if (!ORDI) { texte('temps de la foulée. Même taille, mêmes couleurs.', x0, y + 32); texte(`Le joueur fait ${Math.round(haut)} px de haut (La 94).`, x0, y + 52, 12, '#9aa3b5'); }
}
/* ?compare : l'essai d'avant (essai-v1), le nouveau (la passe de détail), le dessin actuel du générateur ; grossis × 3,
   puis à la taille du jeu (46 px au téléphone, La 94). */
async function comparer() {
  const v1 = await fetch('./essai-v1/glisse-E.json').then(r => r.json()), avant = { im: grille(v1.lignes, pals.brique, v1.largeur, v1.hauteur), ancre: v1.ancre };
  cx.fillStyle = '#0a0b0e'; cx.fillRect(0, 0, W, H);
  const col = W / 3, titres = ['l’essai d’avant', 'la passe de détail', 'aujourd’hui (générateur)'];
  const trois = [[avant.im, avant.ancre, kNos], [nos[0].im, nos[0].ancre, kNos], [auj, [39, 76], kAuj]];
  // grossis : la boîte du joueur à 3 px CSS par pixel dessiné pour les essais ; le dessin d'aujourd'hui à la même hauteur
  const hGros = (nos[0].im.y1 - nos[0].im.y0) * 1.0;
  cx.fillStyle = '#eef3f7'; cx.fillRect(0, 26, W, hGros + 40);
  trois.forEach(([im, ancre, k], i) => { const kk = hGros / (im.y1 - im.y0); poser(im, ancre, i * col + col * 0.3, 26 + 20 + hGros, kk); texte(titres[i], i * col + 6, 8, 11); });
  // à la taille du jeu, sur la glace
  const y0 = 26 + hGros + 60; cx.fillStyle = '#eef3f7'; cx.fillRect(0, y0, W, haut + 40);
  texte('À la taille du jeu (La 94, téléphone) :', 6, y0 - 18, 11);
  trois.forEach(([im, ancre, k], i) => poser(im, ancre, i * col + col * 0.3, y0 + 20 + haut, k));
  texte('Même hauteur de joueur, mêmes couleurs de club.', 6, y0 + haut + 50, 11, '#9aa3b5');
}
/* ?etape1 : Codixel, l'étape 1 (la glisse refaite à partir de la planche d'aujourd'hui, retrace.mjs) : dans le jeu, le
   dessin d'aujourd'hui puis le nouveau, à la même hauteur ; le nouveau en brique, puis en marine (le masque tient). */
async function etape1() {
  const [c1, p1] = await Promise.all([fetch('./etape1/glisse-E.json').then(r => r.json()), fetch('./etape1/palette-brique.json').then(r => r.json())]);
  const neuf = { im: grille(c1.lignes, p1, c1.largeur, c1.hauteur), ancre: c1.ancre }, kNeuf = haut / (neuf.im.y1 - neuf.im.y0);
  // aujourd'hui avec la palette sobre aussi : seule la montée en taille change entre les deux
  const ajSobre = grille(FOULEES_GLACE[2][0].split('|').map(l => l.replace(/\d+/g, n => '.'.repeat(+n))), p1, 96, 96);
  cx.imageSmoothingEnabled = true; cx.drawImage(fond, 0, 0, W, H);
  const sol = ORDI ? 226 : 222, xs = ORDI ? [420, 560, 700] : [80, 190, 300];
  poser(auj, [39, 76], xs[0], sol, kAuj);
  poser(neuf.im, neuf.ancre, xs[1], sol, kNeuf);
  poser(ajSobre, [39, 76], xs[2], sol, kAuj);
  const y = ORDI ? 858 : 716, x0 = ORDI ? 400 : 10;
  if (ORDI) { cx.fillStyle = 'rgba(10,11,14,0.85)'; cx.fillRect(x0 - 10, y - 8, 600, 44); }
  texte(ORDI ? 'En haut : aujourd’hui (96 px, couleurs du jeu), la glisse refaite (128 × 192),' : 'En haut : aujourd’hui (96 px), la glisse', x0, y);
  texte(ORDI ? 'puis aujourd’hui aux couleurs sobres. Même hauteur de joueur.' : 'refaite (128 × 192), puis aujourd’hui aux', x0, y + 16);
  if (!ORDI) { texte('couleurs sobres. Même hauteur de joueur.', x0, y + 32); texte(`Le joueur fait ${Math.round(haut)} px de haut (La 94).`, x0, y + 52, 12, '#9aa3b5'); }
}
if (q.has('compare')) comparer();
else if (q.has('etape1')) etape1();
else { const tour = t => { dessiner(t); requestAnimationFrame(tour); }; requestAnimationFrame(tour); }
