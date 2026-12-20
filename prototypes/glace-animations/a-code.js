/*
 * VOIE A, LE PROTOTYPE (docs/etude-animations-glace.md) : les planches du jeu telles quelles, rien de dessiné de plus,
 * et ce que du code peut leur ajouter. Ce fichier ne touche pas au jeu : il recopie juste assez de js/sur-glace.js
 * (`imageDeFoulee`, `dessinerFoulee`, `gesteSurGlace`, `REPERES`, `VUES`, `CYCLE`, `GESTES`) pour dessiner « aujourd'hui »
 * pareil, à côté de « voie A ».
 *
 * Ce que la voie A ajoute, chaque chose en une fonction :
 *   prescaler   la planche de 96 px réduite UNE fois à sa taille en pixels de l'appareil, lissée (le jeu la réduit au plus
 *               proche à chaque image : 96 → 147 px au téléphone, des pixels d'une ou deux largeurs, des traits qui sautent)
 *   penche      le corps couché dans le virage (une rotation autour des patins), la foulée qui continue (les croisés)
 *   rebond      l'écrasement au coup de patin, la détente entre deux (un triangle, pas une sinusoïde)
 *   freinage    le corps qui se retient en arrière, la neige, les deux traces de lames en travers
 *   tir         l'anticipation tassée, l'arc du bâton (smear) sur deux images, la fente en avant, la rondelle et sa traînée
 *   traces      les lames qui rayent la glace et s'effacent en 2,5 s
 *   fantômes    deux échos du joueur lancé, au-dessus de 6 m/s
 *   ombre       étirée par la vitesse, décalée à l'opposé de la lumière
 */
import { FOULEES_GLACE } from '../../js/foulees.js';
import { GESTES_GLACE } from '../../js/gestes-glace.js';

/* ---------- les couleurs (un club en rouge ; `ton` et `clarte` recopiés de js/sur-glace.js) ---------- */
const rvb = hex => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const clarte = hex => { const [r, v, b] = rvb(hex); return (0.3 * r + 0.59 * v + 0.11 * b) / 255; };
const enHex = c => `#${c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
function ton(hex, k) {
  const c = rvb(hex), l = clarte(hex);
  if (k > 0) { const plus = 255 * k * 0.5 * (1 - l); return enHex([c[0] * (1 + k) + plus * 1.15, c[1] * (1 + k) + plus, c[2] * (1 + k) + plus * 0.8]); }
  const f = 1 + k * (1 - 0.4 * l);
  return enHex([c[0] * f * 0.96, c[1] * f, c[2] * f * 1.06 - 10 * k]);
}
const CLUB = { bg: '#c8102e', epaule: '#f4f4f4', casque: '#c8102e' };
CLUB.pantalon = ton(CLUB.bg, -0.5);
const PALETTE = {
  k: '#101014', J: CLUB.bg, j: ton(CLUB.bg, 0.3), d: ton(CLUB.bg, -0.3), c: ton(CLUB.bg, -0.6), i: ton(CLUB.bg, -0.45),
  T: CLUB.epaule, S: '#e8c39e', s: '#c49672', H: CLUB.casque, h: ton(CLUB.casque, 0.35), P: CLUB.pantalon, p: ton(CLUB.pantalon, 0.45),
  G: CLUB.epaule, K: '#15161c', B: '#9a6a34', E: '#5f3f1a', b: '#1c1c22', Q: '#f2f4f7', q: '#c4c9d2', o: 'rgba(8,20,48,0.26)',
  A: ton(CLUB.casque, -0.4), U: ton(CLUB.casque, 0.85), u: ton(CLUB.bg, 0.65), a: ton(CLUB.epaule, -0.35), W: '#fff3d8', r: '#9faaca', v: '#374063',
};
const GLACE = '#eef3f7', LIGNE = '#1f4fbf', TRAIT = '#101014', OMBRE = 'rgba(8,20,48,0.26)';

/* ---------- les planches, comme le jeu les déplie ---------- */
const deplier = l => l.replace(/\d+/g, n => '.'.repeat(+n));
const brutes = new Map();
function planche(vue, cle, dessin) {   // l'image de 96 × 96, un pixel par lettre
  const id = vue + '/' + cle;
  if (brutes.has(id)) return brutes.get(id);
  const im = document.createElement('canvas'); im.width = im.height = 96;
  const g = im.getContext('2d');
  dessin.split('|').forEach((ligne, y) => [...deplier(ligne)].forEach((ch, x) => { if (PALETTE[ch]) { g.fillStyle = PALETTE[ch]; g.fillRect(x, y, 1, 1); } }));
  brutes.set(id, im);
  return im;
}
const REPERES = [[48, 76, 42, 48], [51, 76, 34, 44], [39, 76, 54, 51], [39, 76, 51, 56], [44, 73, 61, 44]];
const VUES = [2, 3, 0, 3, 2, 4, 1, 4];
const CYCLE = [0, 1, 2, 1, 3, 4, 5, 4];
const GESTES = { charge: 6, tir: 7, freinage: 8, virageG: 1, virageD: 4 };
const COTE = -1;   // un gaucher, comme le repli du jeu
const dirDe = a => ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;   // l'angle à l'écran (0 = droite, sens horaire) en huitièmes

/* Ce qu'il faut pour dessiner une pose : l'image, son ancre (les patins), le gant (le haut du manche), le miroir, la taille. */
function poseAuJeu(pose, dir, phase) {
  const vue = VUES[dir];
  if (GESTES_GLACE[pose]?.[vue]) {
    const [ax, ay, dessin] = GESTES_GLACE[pose][vue];
    const miroir = dir > 2 && dir < 6;
    return { im: planche(vue, pose, dessin), ax, ay, miroir, case: 2.25, baton: false };
  }
  const p = pose.startsWith('patin') ? CYCLE[phase] : GESTES[pose] ?? 0;
  const miroir = dir === 2 ? COTE < 0 : dir === 6 ? COTE > 0 : dir > 2 && dir < 6;
  const [ax, ay, gx, gy] = REPERES[vue];
  return { im: planche(vue, 'f' + p, FOULEES_GLACE[vue][p]), ax, ay, gx, gy, miroir, case: 2.45, baton: p < 6, derriere: vue === 1 || vue === 4 };
}

/* ---------- le scénario : patiner vers le haut, virer à droite, freiner, charger, tirer ---------- */
const BOUCLE = 6, PAS = 1 / 120;
const TEMPS = { vire: 1.5, freine: 2.4, charge: 3.1, tir: 3.5, suivi: 3.62, repos: 4.1 };
function scenario() {
  const etats = [], evts = [];
  let x = 6, y = 18.5, a = -Math.PI / 2, v = 0, phase = 0, dernierPied = 0, rnd = 7;
  const hasard = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  for (let t = 0; t < BOUCLE; t += PAS) {
    let w = 0, pose = 'repos', freine = false, pousse = false;
    if (t < TEMPS.vire) { v = Math.min(7.5, v + 6 * PAS); pousse = true; }
    else if (t < TEMPS.freine) { w = (Math.PI / 2) / (TEMPS.freine - TEMPS.vire); pousse = true; }
    else if (t < TEMPS.charge) { v = Math.max(0, v - 11 * PAS); freine = true; }
    else v = Math.max(0, v - 4 * PAS);
    a += w * PAS; x += Math.cos(a) * v * PAS; y += Math.sin(a) * v * PAS;
    if (pousse) phase = (phase + PAS * (1.5 + v * 0.12)) % 1;
    if (t >= TEMPS.charge && t < TEMPS.tir) pose = 'charge';
    else if (t >= TEMPS.tir && t < TEMPS.repos) pose = 'tir';
    else if (freine && v > 1.5) pose = 'freinage';
    else if (pousse && v > 0.3) pose = 'patin';
    const pied = Math.floor(phase * 2);   // un coup de patin à chaque demi-cycle : une trace
    if (pousse && v > 1 && pied !== dernierPied) {
      const c = pied ? 1 : -1, px = -Math.sin(a), py = Math.cos(a);
      evts.push({ type: 'trace', t, x1: x + px * c * 0.15, y1: y + py * c * 0.15, x2: x + px * c * 0.45 - Math.cos(a) * 0.6, y2: y + py * c * 0.45 - Math.sin(a) * 0.6 });
    }
    dernierPied = pied;
    if (freine && v > 1.5) {
      evts.push({ type: 'trace', t, x1: x - 0.25, y1: y + 0.3, x2: x - 0.25 - Math.cos(a) * v * PAS, y2: y + 0.3 - Math.sin(a) * v * PAS, large: true });
      for (let k = 0; k < 2; k++) { const an = a + (hasard() - 0.5) * 1.4, s = v * (0.4 + 0.6 * hasard()); evts.push({ type: 'neige', t, x: x + Math.cos(a) * 0.4, y: y + 0.35, vx: Math.cos(an) * s, vy: Math.sin(an) * s - 1.5, vie: 0.25 + 0.25 * hasard() }); }
    }
    etats.push({ t, x, y, a, v, w, phase, pose, freine });
  }
  const tireur = etats[Math.round(TEMPS.tir / PAS)];
  evts.push({ type: 'rondelle', t: TEMPS.tir, x: tireur.x + 1.0, y: tireur.y + 0.15, vx: 32, vy: -3 });
  return { etats, evts };
}
const { etats, evts } = scenario();
const etatA = t => etats[Math.min(etats.length - 1, Math.floor(((t % BOUCLE) + BOUCLE) % BOUCLE / PAS))];

/* ---------- AUJOURD'HUI : ce que js/sur-glace.js fait ---------- */
function poseDuJeu(s) {   // `poseDe` : dans un virage marqué, le jeu fige une image de la foulée (`virageD` → 4)
  if (s.pose === 'patin' && Math.abs(s.w) > 1 && s.v > 4) return s.w > 0 ? 'virageD' : 'virageG';
  return s.pose;
}
function aujourdhui(g, s, k, ecran) {
  const pose = poseDuJeu(s), dir = dirDe(s.a), P = poseAuJeu(pose, dir, Math.floor(s.phase * 8) % 8);
  const p = ecran(s.x, s.y), taille = Math.round(k * P.case), f = taille / 96;
  const x = Math.round(p.x - (P.miroir ? 96 - P.ax : P.ax) * f), y = Math.round(p.y - P.ay * f);
  g.imageSmoothingEnabled = false;
  g.fillStyle = OMBRE; g.beginPath(); g.ellipse(p.x, p.y, 20 * f, 5 * f, 0, 0, 2 * Math.PI); g.fill();
  const baton = () => {
    const l = ecran(s.x + Math.cos(s.a) * 1.0 - Math.sin(s.a) * COTE * 0.25, s.y + Math.sin(s.a) * 1.0 + Math.cos(s.a) * COTE * 0.25);
    g.strokeStyle = TRAIT; g.lineWidth = Math.max(1, f * 2.6); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x + (P.miroir ? 96 - P.gx : P.gx) * f, y + P.gy * f);
    g.lineTo(l.x + Math.cos(s.a) * COTE * 6 * f, l.y + Math.sin(s.a) * COTE * 6 * f); g.lineTo(l.x, l.y); g.stroke();
  };
  if (P.baton && P.derriere) baton();
  if (P.miroir) { g.save(); g.translate(x + taille, y); g.scale(-1, 1); g.drawImage(P.im, 0, 0, taille, taille); g.restore(); }
  else g.drawImage(P.im, x, y, taille, taille);
  if (P.baton && !P.derriere) baton();
}

/* ---------- VOIE A ---------- */
const reduites = new Map();
/* `prescaler` : la planche réduite une fois à sa taille en pixels de l'appareil, lissée et miroitée. */
function prescaler(P, cle, tailleAppareil) {
  const id = cle + '/' + tailleAppareil + '/' + P.miroir;
  if (reduites.has(id)) return reduites.get(id);
  const c = document.createElement('canvas'); c.width = c.height = tailleAppareil;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  if (P.miroir) { g.translate(tailleAppareil, 0); g.scale(-1, 1); }
  g.drawImage(P.im, 0, 0, tailleAppareil, tailleAppareil);
  reduites.set(id, c);
  return c;
}
const tri = u => (u < 0.35 ? u / 0.35 : (1 - u) / 0.65);   // le rebond : descend vite au coup de patin, remonte lentement
function voieA(g, s, k, ecran, dpr, t) {
  const p = ecran(s.x, s.y);
  // la foulée continue dans le virage (les croisés), couchée dedans
  const pose = s.pose, dir = dirDe(s.a), P = poseAuJeu(pose, dir, Math.floor(s.phase * 8) % 8);
  const taille = Math.round(k * P.case), f = taille / 96;
  // LA PENCHE : vers le centre du virage, autant que la vitesse et le virage le demandent ; au freinage, en arrière
  const perp = Math.sign(s.w) * -Math.sin(s.a);
  let rot = Math.min(0.22, Math.abs(s.w) * s.v * 0.03) * perp;
  if (pose === 'freinage') rot = -0.12 * Math.sign(Math.cos(s.a) || 1);
  // LE REBOND : écrasé au coup de patin ; tassé à la charge ; la fente au tir
  let sx = 1, sy = 1, avance = 0;
  if (pose === 'patin') { const b = tri((s.phase * 2) % 1); sy = 1 - 0.05 * b; sx = 1 + 0.03 * b; }
  if (pose === 'charge') { const u = Math.min(1, (s.t - TEMPS.charge) / 0.3); sy = 1 - 0.07 * u; sx = 1 + 0.04 * u; avance = -2 * u; }
  if (pose === 'tir') { const u = (s.t - TEMPS.tir); avance = u < 0.12 ? 3 : 3 * Math.max(0, 1 - (u - 0.12) / 0.4); sy = u < 0.12 ? 1.04 : 1; }
  // L'OMBRE : étirée par la vitesse, décalée à l'opposé de la lumière (en haut à gauche)
  g.fillStyle = OMBRE;
  g.beginPath(); g.ellipse(p.x + 1.5, p.y + 1, (20 + s.v * 1.4) * f, (5 + s.v * 0.15) * f, s.v > 0.5 ? s.a : 0, 0, 2 * Math.PI); g.fill();
  const corps = (alpha) => {
    const im = prescaler(P, VUES[dir] + pose + (P.baton ? Math.floor(s.phase * 8) % 8 : ''), Math.round(taille * dpr));
    g.save(); g.globalAlpha = alpha;
    g.translate(p.x + Math.cos(s.a) * avance, p.y + Math.sin(s.a) * avance); g.rotate(rot); g.scale(sx, sy);
    g.imageSmoothingEnabled = false;
    g.drawImage(im, -(P.miroir ? 96 - P.ax : P.ax) * f, -P.ay * f, taille, taille);
    g.restore();
  };
  // LES FANTÔMES : deux échos derrière le joueur lancé
  if (s.v > 6) for (const [retard, alpha] of [[0.10, 0.10], [0.05, 0.2]]) {
    const e = etatA(t - retard), q = ecran(e.x, e.y), ip = prescaler(P, VUES[dir] + pose + Math.floor(s.phase * 8) % 8, Math.round(taille * dpr));
    g.save(); g.globalAlpha = alpha; g.imageSmoothingEnabled = false;
    g.drawImage(ip, q.x - (P.miroir ? 96 - P.ax : P.ax) * f, q.y - P.ay * f, taille, taille); g.restore();
  }
  const baton = () => {
    const x = p.x - (P.miroir ? 96 - P.ax : P.ax) * f, y = p.y - P.ay * f;
    const l = ecran(s.x + Math.cos(s.a) * 1.0 - Math.sin(s.a) * COTE * 0.25, s.y + Math.sin(s.a) * 1.0 + Math.cos(s.a) * COTE * 0.25);
    g.save(); g.translate(p.x, p.y); g.rotate(rot); g.translate(-p.x, -p.y);
    g.strokeStyle = TRAIT; g.lineWidth = 2 / dpr * Math.max(1, Math.round(f * 2.6 * dpr / 2)); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x + (P.miroir ? 96 - P.gx : P.gx) * f, y + P.gy * f);
    g.lineTo(l.x + Math.cos(s.a) * COTE * 6 * f, l.y + Math.sin(s.a) * COTE * 6 * f); g.stroke();
    g.strokeStyle = '#2a2a33'; g.lineWidth *= 1.6; g.beginPath(); g.moveTo(l.x + Math.cos(s.a) * COTE * 6 * f, l.y + Math.sin(s.a) * COTE * 6 * f); g.lineTo(l.x, l.y); g.stroke();
    g.restore();
  };
  if (P.baton && P.derriere) baton();
  corps(1);
  if (P.baton && !P.derriere) baton();
  // LE TIR : l'arc du bâton sur deux images (≈ 33 ms), puis l'éclat à la lame
  const u = s.t - TEMPS.tir;
  if (pose === 'tir' && u < 0.05) {
    // un croissant mince au ras de la glace, de derrière le patineur jusqu'à la lame : le chemin du bâton, pas un objet
    const r = 0.95 * k;
    g.save(); g.translate(p.x, p.y - 0.15 * k); g.scale(1, COS);
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.strokeStyle = 'rgba(16,16,20,0.35)'; g.lineWidth = 1;
    g.beginPath(); g.arc(0, 0, r, s.a - 1.9, s.a + 0.15); g.arc(0, 0, r * 0.84, s.a + 0.15, s.a - 1.3, true); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }
  if (pose === 'tir' && u >= 0.03 && u < 0.11) {
    const e = ecran(s.x + Math.cos(s.a) * 1.0, s.y + Math.sin(s.a) * 1.0), r = (3 + u * 90);
    g.strokeStyle = '#ffffff'; g.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2 + 0.4; g.beginPath(); g.moveTo(e.x + Math.cos(an) * r * 0.4, e.y + Math.sin(an) * r * 0.4); g.lineTo(e.x + Math.cos(an) * r, e.y + Math.sin(an) * r); g.stroke(); }
  }
}
/* Sous les joueurs de la voie A : les traces de lames (2,5 s), la neige du freinage, la rondelle et sa traînée. */
function effetsSol(g, t, k, ecran) {
  for (const e of evts) {
    const age = t - e.t;
    if (age < 0) continue;
    if (e.type === 'trace' && age < 2.5) {
      const a = e.large ? 0.45 : 0.35;
      g.strokeStyle = `rgba(120,140,165,${a * (1 - age / 2.5)})`; g.lineWidth = 1;
      const p1 = ecran(e.x1, e.y1), p2 = ecran(e.x2, e.y2);
      g.beginPath(); g.moveTo(p1.x, p1.y); g.lineTo(p2.x, p2.y);
      if (e.large) { g.moveTo(p1.x, p1.y - 3); g.lineTo(p2.x, p2.y - 3); }   // l'arrêt : les deux lames en travers
      g.stroke();
    }
  }
}
function effetsAir(g, t, k, ecran) {
  for (const e of evts) {
    const age = t - e.t;
    if (age < 0) continue;
    if (e.type === 'neige' && age < e.vie) {
      const q = ecran(e.x + e.vx * age, e.y + e.vy * age + 4 * age * age);
      g.fillStyle = `rgba(255,255,255,${1 - age / e.vie})`; g.fillRect(Math.round(q.x), Math.round(q.y), 2, 2);
      g.fillStyle = `rgba(150,170,195,${0.6 * (1 - age / e.vie)})`; g.fillRect(Math.round(q.x) + 2, Math.round(q.y) + 1, 1, 1);
    }
    if (e.type === 'rondelle' && age < 1.2) {
      const x = e.x + e.vx * age, y = e.y + e.vy * age, q = ecran(x, y);
      const lg = Math.min(age, 0.06), q0 = ecran(x - e.vx * lg, y - e.vy * lg);
      const grad = g.createLinearGradient(q0.x, q0.y, q.x, q.y); grad.addColorStop(0, 'rgba(16,16,20,0)'); grad.addColorStop(1, 'rgba(16,16,20,0.55)');
      g.strokeStyle = grad; g.lineWidth = 3; g.beginPath(); g.moveTo(q0.x, q0.y); g.lineTo(q.x, q.y); g.stroke();
      g.fillStyle = '#111'; g.beginPath(); g.ellipse(q.x, q.y, 0.13 * k, 0.09 * k, 0, 0, 2 * Math.PI); g.fill();
    }
  }
}
/* La rondelle d'aujourd'hui : un disque, sans traînée. */
function rondelleAujourdhui(g, t, k, ecran) {
  const e = evts.find(v => v.type === 'rondelle'), age = t - e.t;
  if (age < 0 || age > 1.2) return;
  const q = ecran(e.x + e.vx * age, e.y + e.vy * age);
  g.fillStyle = '#111'; g.beginPath(); g.ellipse(q.x, q.y, 0.13 * k, 0.09 * k, 0, 0, 2 * Math.PI); g.fill();
}

/* ---------- la page ---------- */
const canvas = document.getElementById('c'), cx = canvas.getContext('2d');
const COS = Math.cos(0.45);   // la plongée du jeu tasse la glace en long
let W = 390, H = 844, DPR = 1;
function taille() {
  DPR = window.devicePixelRatio || 1; W = innerWidth; H = innerHeight;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
}
addEventListener('resize', taille); taille();
const K = 20;   // px CSS par mètre : l'échelle du jeu au téléphone de 390 px (`LISIBLE` / `TAILLE_JOUEUR`)
function glace(g, x0, y0, w, h) {
  g.fillStyle = GLACE; g.fillRect(x0, y0, w, h);
  g.fillStyle = LIGNE; g.fillRect(x0, y0 + Math.round(h * 0.22), w, 4);
}
function etiquette(g, x, y, texte, taille = 13, encre = '#e8eaf0') {
  g.font = `600 ${taille}px system-ui, sans-serif`; g.fillStyle = encre; g.textBaseline = 'top'; g.fillText(texte, x, y);
}
function panneau(g, x0, y0, w, h, t, ox, oy, avec) {
  g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  glace(g, x0, y0, w, h);
  const ecran = (x, y) => ({ x: x0 + (x - ox) * K, y: y0 + (y - oy) * K * COS });
  const s = etatA(t);
  if (avec) { effetsSol(g, t, K, ecran); voieA(g, s, K, ecran, DPR, t); effetsAir(g, t, K, ecran); }
  else { aujourdhui(g, s, K, ecran); rondelleAujourdhui(g, t, K, ecran); }
  g.restore();
}
const mode = new URLSearchParams(location.search);
function animer(now) {
  const t = (now / 1000) % BOUCLE, g = cx, demi = Math.floor((H - 60) / 2);
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  g.fillStyle = '#0a0b0e'; g.fillRect(0, 0, W, H);
  etiquette(g, 10, 8, 'Aujourd’hui (les planches du jeu, telles que dessinées)');
  panneau(g, 0, 28, W, demi, t, 1, 0, false);
  etiquette(g, 10, 36 + demi, 'Voie A : les mêmes planches, animées en code');
  panneau(g, 0, 56 + demi, W, demi, t, 1, 0, true);
  requestAnimationFrame(animer);
}
/* ?planche : les moments clés figés, deux colonnes (aujourd'hui | voie A), à l'échelle du jeu puis grossis × 3. */
const MOMENTS = [['patine', 1.0], ['vire', 2.0], ['freine', 2.7], ['charge', 3.38], ['tir', 3.52], ['suivi', 3.75]];
function figer() {
  const g = cx; g.setTransform(DPR, 0, 0, DPR, 0, 0);
  g.fillStyle = '#0a0b0e'; g.fillRect(0, 0, W, H);
  const col = Math.floor(W / 2), ligne = Math.floor((H - 34) / MOMENTS.length);
  etiquette(g, 8, 8, 'Aujourd’hui'); etiquette(g, col + 8, 8, 'Voie A (code seul)');
  MOMENTS.forEach(([nom, t], i) => {
    const y0 = 30 + i * ligne, s = etatA(t);
    for (const [j, avec] of [[0, false], [1, true]]) {
      const x0 = j * col;
      // la vignette à l'échelle du jeu, à gauche ; à droite, la même grossie × 3 au plus proche (les pixels de l'appareil)
      const v = document.createElement('canvas'), vw = 70, vh = ligne - 6;
      v.width = vw * DPR; v.height = vh * DPR;
      const gv = v.getContext('2d'); gv.setTransform(DPR, 0, 0, DPR, 0, 0);
      const ox = s.x - (vw / 2) / K, oy = s.y - (vh * 0.72) / (K * COS);
      gv.fillStyle = GLACE; gv.fillRect(0, 0, vw, vh);
      const ecran = (x, y) => ({ x: (x - ox) * K, y: (y - oy) * K * COS });
      if (avec) { effetsSol(gv, t, K, ecran); voieA(gv, s, K, ecran, DPR, t); effetsAir(gv, t, K, ecran); }
      else { aujourdhui(gv, s, K, ecran); rondelleAujourdhui(gv, t, K, ecran); }
      g.imageSmoothingEnabled = false;
      g.drawImage(v, x0 + 4, y0, vw, vh);
      // le zoom : un carré autour du joueur (les patins aux trois quarts), grossi trois fois
      const z = Math.min(vh, col - vw - 14) / 3, zx = vw / 2 - z / 2, zy = Math.max(0, vh * 0.72 - z * 0.8);
      g.drawImage(v, zx * DPR, zy * DPR, z * DPR, z * DPR, x0 + vw + 8, y0, z * 3, z * 3);
      etiquette(g, x0 + 8, y0 + 4, nom, 11, '#3a4050');
    }
  });
}
/* ?banc : 12 joueurs (10 patineurs, 2 gardiens comptés comme patineurs) dessinés 600 fois chacun, aujourd'hui puis voie A. */
function banc() {
  const v = document.createElement('canvas'); v.width = Math.round(390 * DPR); v.height = Math.round(844 * DPR);
  const g = v.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0);
  const mesurer = avec => {
    const t0 = performance.now();
    for (let n = 0; n < 600; n++) {
      const t = n / 60;
      glace(g, 0, 0, 390, 844);
      for (let j = 0; j < 12; j++) {
        const ecran = (x, y) => ({ x: 20 + (j % 4) * 90 + (x - etatA(t + j).x) * K, y: 100 + Math.floor(j / 4) * 220 + (y - etatA(t + j).y) * K * COS });
        if (avec) { effetsSol(g, t + j, K, ecran); voieA(g, etatA(t + j), K, ecran, DPR, t + j); effetsAir(g, t + j, K, ecran); }
        else aujourdhui(g, etatA(t + j), K, ecran);
      }
    }
    g.getImageData(0, 0, 1, 1);   // attendre que le dessin soit vraiment fait
    return (performance.now() - t0) / 600;
  };
  mesurer(false); mesurer(true);   // la chauffe, les caches
  const r = { aujourdhui: mesurer(false), voieA: mesurer(true) };
  window.__resultat = r;
  const g2 = cx; g2.setTransform(DPR, 0, 0, DPR, 0, 0); g2.fillStyle = '#0a0b0e'; g2.fillRect(0, 0, W, H);
  etiquette(g2, 12, 20, `12 joueurs, ms par image (CPU, ${DPR}×)`);
  etiquette(g2, 12, 44, `aujourd’hui : ${r.aujourdhui.toFixed(2)} ms`);
  etiquette(g2, 12, 64, `voie A : ${r.voieA.toFixed(2)} ms`);
}
if (mode.has('planche')) { const encore = () => { figer(); requestAnimationFrame(encore); }; requestAnimationFrame(encore); }
else if (mode.has('banc')) requestAnimationFrame(() => { banc(); const garder = () => requestAnimationFrame(garder); garder(); });
else requestAnimationFrame(animer);
