/*
 * LA PREUVE DU CAHIER (docs/cahier-sprites-glace.md) : des poses rendues 4 × plus grandes par notre modèle en volumes,
 * teintes à la manière du jeu (une lettre par matière, la couleur du club posée après), dans trois directions de style,
 * à côté de la même pose dessinée aujourd'hui. Ne touche pas au jeu.
 */
import { FOULEES_GLACE } from '../../js/foulees.js';

/* ---------- les couleurs (`ton` et `clarte` recopiés de js/sur-glace.js) ---------- */
const rvb = hex => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const clarte = hex => { const [r, v, b] = rvb(hex); return (0.3 * r + 0.59 * v + 0.11 * b) / 255; };
const enHex = c => `#${c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
function ton(hex, k) {
  const c = rvb(hex), l = clarte(hex);
  if (k > 0) { const plus = 255 * k * 0.5 * (1 - l); return enHex([c[0] * (1 + k) + plus * 1.15, c[1] * (1 + k) + plus, c[2] * (1 + k) + plus * 0.8]); }
  const f = 1 + k * (1 - 0.4 * l);
  return enHex([c[0] * f * 0.96, c[1] * f, c[2] * f * 1.06 - 10 * k]);
}
const terne = (hex, part) => { const c = rvb(hex), g = (c[0] + c[1] + c[2]) / 3; return enHex(c.map(v => v + (g - v) * part)); };

/* Deux clubs : d'époque (rouge brique, crème, marine) et vif (le rouge du jeu aujourd'hui). */
const EPOQUE = { bg: '#9e2a2b', bande: '#ece2c6', casque: '#9e2a2b', pantalon: '#2a2326' };
const VIF = { bg: '#c8103e', bande: '#f4f4f4', casque: '#c8103e', pantalon: ton('#c8103e', -0.5) };
/* Une palette par style : la lettre → la couleur (null : transparent). `contour` décide de la lettre k selon ses voisins. */
function palette(club, { teinte = 0, encre = '#101014', sans = false, doux = false } = {}) {
  const t = h => (teinte ? terne(h, teinte) : h);
  const bg = t(club.bg), cr = t(club.bande), pa = t(club.pantalon), ca = t(club.casque);
  return {
    J: bg, j: ton(bg, doux ? 0.18 : 0.3), d: ton(bg, doux ? -0.18 : -0.3), c: sans ? null : ton(bg, -0.55), i: ton(bg, doux ? -0.12 : -0.4),
    T: cr, W: '#f2efe6', S: t('#e2bd98'), s: t('#bd916c'), H: ca, h: ton(ca, 0.3), P: pa, p: ton(pa, 0.4), G: t('#3a3530'),
    K: '#1c1c22', B: t('#b98a4c'), E: t('#6f5025'), b: '#18181c', Q: '#f2f2ec', q: '#c9cbcf', o: 'rgba(20,30,55,0.22)',
    k: sans ? null : encre, A: ton(ca, -0.4), U: ton(ca, 0.8), u: ton(bg, 0.6), a: ton(cr, -0.3), r: '#9faaca', v: '#374063',
  };
}
const STYLES = [
  { nom: '1 · Sobre d’époque', note: 'recommandé', club: EPOQUE, opts: { teinte: 0.18, encre: null, doux: true }, fichier: 'sobre' },
  { nom: '2 · 16 bits net', note: 'proche d’aujourd’hui', club: VIF, opts: {}, fichier: 'trapu' },
  { nom: '3 · Peint, sans contour', note: '', club: EPOQUE, opts: { teinte: 0.25, sans: true, doux: true }, fichier: 'sobre' },
];
/* Le contour sobre : la lettre k prend l'ombre de la matière qu'elle borde (le chandail foncé, le pantalon foncé…). */
const BORDE = { J: 'c', j: 'c', d: 'c', c: 'c', i: 'c', T: 'a', P: 'P', p: 'P', H: 'A', h: 'A', S: 's', s: 's', Q: 'q', q: 'q', G: 'G', B: 'E' };

const cache = new Map();
async function pose(nom) {
  if (!cache.has(nom)) cache.set(nom, fetch(`./poses/${nom}.json`).then(r => r.json()));
  return cache.get(nom);
}
/* La pose dessinée dans un canvas à sa taille (un pixel par lettre), et sa boîte (sans l'ombre). */
function dessin(P, pal) {
  const { largeur: w, hauteur: h, lignes } = P, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); let x0 = w, y0 = h, x1 = 0, y1 = 0;
  const at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? lignes[y][x] : '.');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = lignes[y][x]; if (ch === '.') continue;
    let coul = pal[ch];
    if (ch === 'k' && pal.k === null && !pal.__sans) {   // le contour sobre
      const v = [at(x + 1, y), at(x - 1, y), at(x, y + 1), at(x, y - 1)].find(l => BORDE[l]);
      coul = v ? ton(pal[BORDE[v]] || pal[v], -0.35) : '#2b2d33';
    }
    if (!coul) continue;
    g.fillStyle = coul; g.fillRect(x, y, 1, 1);
    if (ch !== 'o') { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  }
  return { c, boite: [x0, y0, x1 + 1, y1 + 1], ancre: P.ancre };
}
/* Aujourd'hui : la planche de 96 px du jeu (la vue E, le temps 0 de la foulée, ce que le jeu montre quand il glisse). */
function aujourdhui(club) {
  const pal = palette(club), c = document.createElement('canvas'); c.width = c.height = 96;
  const g = c.getContext('2d'); let y0 = 96, y1 = 0;
  FOULEES_GLACE[2][0].split('|').forEach((l, y) => [...l.replace(/\d+/g, n => '.'.repeat(+n))].forEach((ch, x) => {
    if (!pal[ch]) return;
    g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1);
    if (ch !== 'o') { y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  }));
  return { c, boite: [0, y0, 96, y1], ancre: [39, 76] };   // l'ancre de la vue E (`REPERES`, js/sur-glace.js)
}
/* Mise à la taille de l'appareil une fois, lissée (la méthode de la PR « netteté »), puis copiée un pour un. */
function aLaTaille(src, w, h) {
  const m = Math.max(1, Math.ceil(w / src.width)), net = document.createElement('canvas'); net.width = src.width * m; net.height = src.height * m;
  const gn = net.getContext('2d'); gn.imageSmoothingEnabled = false; gn.drawImage(src, 0, 0, net.width, net.height);
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(net, 0, 0, c.width, c.height);
  return c;
}
/* Un joueur posé à l'écran : ses patins en (x, y), `haut` px CSS de haut (sa boîte, sans l'ombre). */
function poser(g, D, x, y, haut, dpr) {
  const [bx0, by0, , by1] = D.boite, k = haut / (by1 - by0);
  const w = D.c.width * k, h = D.c.height * k, im = aLaTaille(D.c, w * dpr, h * dpr);
  g.imageSmoothingEnabled = false;
  g.drawImage(im, Math.round(x - D.ancre[0] * k), Math.round(y - D.ancre[1] * k), w, h);
  return bx0;
}

/* ---------- la page ---------- */
const canvas = document.getElementById('c'), cx = canvas.getContext('2d');
const DPR = devicePixelRatio || 1, W = innerWidth, H = innerHeight;
canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
cx.setTransform(DPR, 0, 0, DPR, 0, 0);
const texte = (t, x, y, taille = 12, encre = '#e8eaf0', gras = 600) => { cx.font = `${gras} ${taille}px system-ui, sans-serif`; cx.fillStyle = encre; cx.textBaseline = 'top'; cx.fillText(t, x, y); };
const glace = (x, y, w, h) => { cx.fillStyle = '#eef3f7'; cx.fillRect(x, y, w, h); };
const q = new URLSearchParams(location.search);

async function styles() {
  cx.fillStyle = '#0a0b0e'; cx.fillRect(0, 0, W, H);
  texte('La même pose (il glisse vers la droite), dessinée 4 × plus grande', 10, 8, 13);
  texte('par notre modèle en volumes, en trois styles', 10, 25, 13);
  const col = W / 3;
  const D = [];
  for (const [i, S] of STYLES.entries()) {
    const P = await pose(`${S.fichier}-glisse-E`), pal = palette(S.club, S.opts); pal.__sans = !!S.opts.sans;
    const d = dessin(P, pal); D.push(d);
    // grand : un pixel CSS par pixel dessiné (le joueur ≈ 3 × sa taille dans le jeu)
    const [x0, y0, x1, y1] = d.boite, x = i * col + (col - (x1 - x0)) / 2;
    glace(i * col + 3, 50, col - 6, 210);
    cx.imageSmoothingEnabled = false;
    cx.drawImage(d.c, x0, y0 - 4, x1 - x0, y1 - y0 + 8, Math.round(x), 70, x1 - x0, y1 - y0 + 8);
    texte(S.nom, i * col + 8, 268, 12); if (S.note) texte(S.note, i * col + 8, 284, 11, '#9aa3b5', 500);
  }
  // à l'échelle du jeu : aujourd'hui, puis les trois, à 36 px (la caméra actuelle) et à 72 px (« la 94 » du devis V39)
  for (const [r, haut, nom] of [[0, 36, 'Dans le jeu, caméra actuelle : un joueur fait 36 px'], [1, 72, 'Caméra « la 94 » du devis V39 : 72 px']]) {
    const y0 = 312 + r * 150;
    texte(nom, 10, y0, 12);
    glace(0, y0 + 18, W, haut + 46);
    cx.fillStyle = '#1f4fbf'; cx.fillRect(0, y0 + 18 + haut + 30, W, 3);
    const aj = aujourdhui(VIF), pas = W / 4;
    poser(cx, aj, pas * 0.5 - 4, y0 + 28 + haut, haut, DPR);
    D.forEach((d, i) => poser(cx, d, pas * (i + 1.5) - 4, y0 + 28 + haut, haut, DPR));
    ['aujourd’hui', '1', '2', '3'].forEach((t, i) => texte(t, pas * (i + 0.5) - 10, y0 + 18 + haut + 34, 11, '#3a4050'));
  }
  const P = await pose('sobre-glisse-E'), [, by0, , by1] = D[0].boite;
  texte(`Dessiné : ${P.largeur} × ${P.hauteur} px, le joueur ${by1 - by0} px de haut.`, 10, 618, 12, '#c9ced8', 500);
  texte(`Affiché à 390 px : 36 px CSS = ${Math.round(36 * DPR)} px d’appareil (×${(36 * DPR / (by1 - by0)).toFixed(2)}),`, 10, 636, 12, '#c9ced8', 500);
  texte(`ou 72 px CSS = ${Math.round(72 * DPR)} px d’appareil avec « la 94 ».`, 10, 654, 12, '#c9ced8', 500);
  texte('Aucune image de NHL 94 : le modèle, les poses et les couleurs', 10, 684, 12, '#9aa3b5', 500);
  texte('sont écrits ici (rendu-x4.mjs, copie de scripts/sprites/rendu.mjs).', 10, 700, 12, '#9aa3b5', 500);
}
async function poses() {
  cx.fillStyle = '#0a0b0e'; cx.fillRect(0, 0, W, H);
  texte('Style 1, sobre d’époque : la planche rendue par le modèle', 10, 8, 13);
  const pal = palette(EPOQUE, STYLES[0].opts), palG = palette({ bg: '#20304f', bande: '#e9e2cc', casque: '#20304f', pantalon: '#1d1f26' }, STYLES[0].opts);
  const rangs = [
    ['Glisser, 8 directions', ['E', 'SE', 'S', 'SO', 'O', 'NO', 'N', 'NE'].map(d => `sobre-glisse-${d}`)],
    ['Patiner vers la droite, la foulée en 8 temps', [1, 2, 3, 4, 5, 6, 7, 8].map(k => `sobre-patin${k}-E`)],
    ['Virer, freiner, charger, tirer', ['virageD', 'freinage', 'charge', 'tir'].map(p => `sobre-${p}-E`)],
    ['Le gardien : la garde, le papillon, la mitaine', ['garde', 'papillon', 'mitaine'].map(p => `sobre-${p}-S`)],
  ];
  let y = 34;
  for (const [titre, noms] of rangs) {
    texte(titre, 10, y, 12); y += 18;
    const par = Math.min(4, noms.length), cw = W / par, haut = 72;
    for (const [i, n] of noms.entries()) {
      const r = Math.floor(i / par), c = i % par, P = await pose(n), gard = n.endsWith('-S') && !n.includes('glisse');
      const d = dessin(P, gard ? palG : pal);
      glace(c * cw + 2, y + r * (haut + 26), cw - 4, haut + 22);
      poser(cx, d, c * cw + cw / 2, y + r * (haut + 26) + haut + 10, gard ? haut * 0.82 : haut, DPR);
    }
    y += Math.ceil(noms.length / par) * (haut + 26) + 8;
  }
  texte('Rendu ici à 72 px de haut (la taille de « la 94 ») ; 5 s par pose.', 10, y + 2, 11, '#9aa3b5', 500);
}
async function jeu() {
  const fond = new Image(); fond.src = '../../docs/etude-animations-glace/jeu-aujourdhui-2.png'; await fond.decode();
  cx.imageSmoothingEnabled = true; cx.drawImage(fond, 0, 0, W, H);
  const pal = palette(EPOQUE, STYLES[0].opts);
  // trois patineurs dessinés × 4, à l'échelle du jeu (36 px), sur la glace libre en bas à droite et au centre
  for (const [n, x, y] of [['sobre-glisse-E', 250, 520], ['sobre-patin3-E', 300, 470], ['sobre-glisse-SO', 120, 300]]) poser(cx, dessin(await pose(n), pal), x, y, 36, DPR);
  cx.fillStyle = '#0a0b0e'; cx.fillRect(0, 760, W, 84);
  texte('Les trois joueurs rouge brique sont dessinés 4 × plus grand', 10, 770, 12);
  texte('(style sobre), posés à l’échelle du jeu : 36 px. Les autres', 10, 787, 12);
  texte('sont ceux d’aujourd’hui. Une maquette sur une capture.', 10, 804, 12);
}
const encore = f => { const tour = () => { requestAnimationFrame(tour); }; f().then(() => { window.__pret = true; requestAnimationFrame(tour); }); };
encore(q.has('poses') ? poses : q.has('jeu') ? jeu : styles);
