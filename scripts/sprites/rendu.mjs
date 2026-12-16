/* Sur glace · planches en pixels. Le point (0, 0) est sous les patins.
 * Une lettre est une matière, la couleur du club vient au moment du match. */
import fs from 'node:fs';
import { LARGEUR, HAUTEUR, ANCRE, verifier, apercu } from './apercu.mjs';
import { BATON, PROTEGE } from '../../js/physique.js';

const HUIT = ['E', 'SE', 'S', 'SO', 'O', 'NO', 'N', 'NE'];
const POSES = ['repos', ...Array.from({ length: 8 }, (_, i) => 'patin' + (i + 1)),
  'glisse', 'freinage', 'virageG', 'virageD', 'charge', 'tir', 'passe', 'protege', 'echec', 'chute'];
const ARRETS = ['garde', 'papillon', 'mitaine', 'bloqueur'];

// Face, trois quarts, profil, trois quarts de dos, dos. Le côté opposé reprend
// le dessin du chandail, mais les mains et la lame changent indépendamment.
const CASQUES = [
  [
    '..kkkkk..',
    '.khhhHHk.',
    'khWWHHHHk',
    'kHHHHHHHk',
    'kHkkkkkHk',
    'kHSkSkSHk',
    '.ksSSSsk.',
    '..kkkkk..',
  ], [
    '..kkkkk..',
    '.khhhHHk.',
    'khWWHHHHk',
    'kHHHHHHHk',
    'kHPhkkkkk',
    'kHHkSSkSk',
    '.kPksSSSk',
    '...kkkkk.',
  ], [
    '..kkkkk..',
    '.khhhHHk.',
    'khWWHHHHk',
    'kHHHHHHHk',
    'kHPPHkkkk',
    'kHhHkSSkk',
    '.kPPksSSk',
    '....kkkk.',
  ], [
    '..kkkkk..',
    '.khhhHHk.',
    'khWWHHHHk',
    'kHHHHHHHk',
    'kHHHHHPHk',
    'kPPPPPHkk',
    '.kHhhHkSk',
    '..kkkkkk.',
  ], [
    '..kkkkk..',
    '.khhhHHk.',
    'khWWHHHHk',
    'kHHHHHHHk',
    'kHHHHHHHk',
    'kPPPPPPPk',
    '.kHHWWHk.',
    '..kkkkk..',
  ],
];
const CHANDAILS = [
  [
    '..jjjjJJJJJJJdd..',
    '.jjjJJJJJJJJJJdd.',
    'jjJJJJJJJJJJJJJdd',
    'jJJWWJJJJJJJWWJJd',
    'JJJTTWWWWWWWTTJJd',
    'ddJddTTTTTTTddJdd',
    '..dJJJJJJJJJJdd..',
    '...ddJJJJJJddd...',
    '...PPPPPPPPPPP...',
  ], [
    '..jjjjJJJJJd....',
    '.jjjJJJJJJJJdd..',
    'jjJJJJJJJJJJJdd.',
    'jJJJWWJJJJJJJJdd',
    'JJJdTTWWWJJJJWWd',
    'dddJddTTTWWWWTTd',
    '.dJJJJJJdTTTTdd.',
    '..ddJJJJJJddd...',
    '..PPPPPPPPPP....',
  ], [
    '..jjjjJJJJd..',
    '.jjJJJJJJJJd.',
    'jjJJJJJJJJJJd',
    'jJJWWJJJJJJJd',
    'JddTTWWJJJJWd',
    'dJJddTTWWWWTd',
    'dJJJJJdTTTTd.',
    'ddJJJJJJJdd..',
    'PPPPPPPPPP...',
  ], [
    '....jjjJJJJJJdd.',
    '..jjjJJJJJJJJJdd',
    '.jjJJJJJJJJJJJJd',
    'jjJJJJJJJJJJJJdd',
    'jJJJJJJJJJJJddd.',
    'JJJJJJJJJJWWdd..',
    'dWWWWWWWWWTTd...',
    'dTTTTTTTTTdd....',
    '.PPPPPPPPPP.....',
  ], [
    '..jjjJJJJJJJJdd..',
    '.jjjJJJJJJJJJJdd.',
    'jjJJJJJJJJJJJJJdd',
    'jJJJJJJJJJJJJJJJd',
    'JJJJJJJJJJJJJJJdd',
    'ddJJJJJJJJJJJJddd',
    '..dWWWWWWWWWWWd..',
    '...TTTTTTTTTTT...',
    '...PPPPPPPPPPP...',
  ],
];
const GANT = ['.kkk.', 'kpppk', 'kPKPk', 'kKKKk', '.kkk.'];
const MITAINE = ['..kkk..', '.kWWWk.', 'kWpppWk', 'kWpPPWk', 'kWPPqWk', '.kqqqk.', '..kkk..'];
const BOUCLIER = ['.kkkk.', 'kWWWWk', 'kWQQqk', 'kWQQqk', 'kWTTqk', 'kWQQqk', '.kkkk.'];
const MASQUES = [
  ['..kkkkk..','.kWWHWWk.','kWWHHHWWk','kWWWWWWWk','kWkkWkkWk','kWkkWkkWk','.kWqWqWk.','..kWWWk..','...kkk...'],
  ['..kkkkk..','.khHHWWk.','khHHHWWQk','kHHWWWWWk','kHPWkkWkk','kHPWkkWkk','.kPWqWqWk','...kWWWk.','....kkk..'],
  ['..kkkkk..','.khHHWWk.','khHHHHWWk','kHHHWWWWk','kHPHWkkkk','kHPHWkkWk','.kPPWWqWk','....kWWk.','.....kk..'],
  CASQUES[3], CASQUES[4],
];

// Les huit images racontent le transfert d'appui. Pour chaque patin,
// distance latérale, avance et hauteur. Les deux moitiés échangent les rôles.
const PAS = [
  [10, -4, 0], [9, -4, 1], [6, -3, 2], [3, -1, 1],
  [2, 2, 0], [3, 2, 0], [5, 1, 0], [8, -2, 0],
];
const arr = Math.round;
const entre = (a, b, t) => a.map((x, i) => arr(x + (b[i] - x) * t));

function dessin(direction, pose, main) {
  const i = HUIT.indexOf(direction), angle = i * Math.PI / 4;
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const signe = dx < -0.1 ? -1 : 1, vue = [2, 1, 0, 1, 2, 3, 4, 3][i];
  const gardien = ARRETS.includes(pose), dos = vue >= 3;
  const grille = Array.from({ length: HAUTEUR }, () => Array(LARGEUR).fill('.'));
  const point = (x, y, c) => {
    const u = arr(x) + ANCRE[0], v = arr(y) + ANCRE[1];
    if (!grille[v]?.[u]) throw Error([direction, pose, x, y].join(' '));
    grille[v][u] = c;
  };
  const proj = (l, a, h = 0) => [arr(dx * a - dy * l), arr((dy * a + dx * l) * 0.9) - h];
  function motif([x, y], lignes, sens = 1) {
    lignes.forEach((ligne, v) => [...ligne].forEach((c, u) => {
      if (c !== '.') point(x + sens * (u - Math.floor(ligne.length / 2)), y + v, c);
    }));
  }
  function trait(a, b, c, largeur = 1) {
    const n = Math.max(1, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
    for (let j = 0; j <= n; j++) {
      const [x, y] = entre(a, b, j / n);
      const r = Math.floor(largeur / 2);
      for (let v = 0; v < largeur; v++) for (let u = 0; u < largeur; u++) {
        if (largeur > 3 && (u === 0 || u === largeur - 1) && (v === 0 || v === largeur - 1)) continue;
        point(x + u - r, y + v - r, c);
      }
    }
  }
  function terminer() {
    // Un seul contour extérieur. Deux couches de même ton se rejoignent sans joint noir.
    return grille.map((ligne, y) => ligne.map((c, x) => {
      if (c !== '.' && c !== 'o') return c;
      const voisin = [ligne[x - 1], ligne[x + 1], grille[y - 1]?.[x], grille[y + 1]?.[x]];
      return voisin.some(v => v && !'.okEBb'.includes(v)) ? 'k' : c;
    }).join(''));
  }
  for (let y = -3; y <= 3; y++) for (let x = -10; x <= 10; x++) {
    if (x * x + 8 * y * y < 95) point(x, y + 1, 'o');
  }
  const phase = pose.startsWith('patin') ? Number(pose.slice(5)) - 1 : -1;
  const poussee = phase >= 0;
  const virage = pose === 'virageG' ? -1 : pose === 'virageD' ? 1 : 0;
  const papillon = pose === 'papillon', tir = pose === 'tir', leve = pose === 'charge';
  const plonge = pose === 'mitaine' ? -1 : pose === 'bloqueur' ? 1 : 0;
  const transfert = poussee ? [-2,-2,-1,1,2,2,1,-1][phase] : 0;
  const penche = virage * 4 + transfert + plonge * 4 + (pose === 'echec' ? 3 : 0);
  const bas = papillon ? 3 : plonge ? 3 : ['freinage', 'protege', 'echec'].includes(pose) ? 2 : 0;
  const haut = leve || pose === 'repos' ? 1 : poussee && phase % 4 === 2 ? 1 : 0;
  const [x, y] = proj(penche, pose === 'repos' ? 0 : 2, 16 + haut - bas + Math.max(0, arr(2 * dy)));
  const [tx, ty] = proj(penche, pose === 'repos' ? 1 : 5, 22 + haut - bas + Math.max(0, arr(4 * dy)));
  const tete = [tx, ty + (dos ? 2 : 0)];
  const casque = (gardien ? MASQUES : CASQUES)[vue];
  const pieds = [-1, 1].map(cote => {
    let pas = [5, 0, 0];
    if (poussee) pas = PAS[(phase + (cote < 0 ? 4 : 0)) % 8];
    if (pose === 'glisse') pas = [4, (vue === 2 ? 0 : 1) * cote, 0];
    if (tir || pose === 'passe') pas = cote === main ? [4, 3, 0] : [tir ? 9 : 7, -5, tir ? 2 : 0];
    if (pose === 'freinage') pas = [6, cote * 2, 0];
    if (virage) pas = [cote === virage ? 3 : 7, cote * virage * 3, 0];
    if (gardien) pas = [papillon ? 10 : 7, papillon ? -2 : 1, 0];
    const [l, a, h] = pas;
    // Décaler les deux lames de profil et dégager le pied arrière en diagonale.
    const decalage = vue === 2 ? cote * 3 : 0;
    return { cote, pied: proj(cote * l, a + decalage, h - 1) };
  }).sort((a, b) => a.pied[1] - b.pied[1]);

  if (pose === 'chute') {
    // Joueur étendu, bâton échappé à côté du gant.
    for (const cote of [-1, 1]) {
      trait(proj(2 * cote, -2), proj(4 * cote, -9), 'q', 4);
      trait(proj(4 * cote, -9), proj(4 * cote, -11), 'K', 3);
      trait(proj(0, 0), proj(3 * cote, -5), 'P', 5);
      trait(proj(0, 2), proj(8 * cote, 4), 'J', 4);
      motif(proj(9 * cote, 3), GANT);
    }
    trait(proj(0, -2), proj(0, 4), 'J', 8);
    trait(proj(-4, 1), proj(4, 1), 'T', 2);
    trait(proj(10, -6), proj(10, 9), 'B', 2);
    trait(proj(10, 9), proj(6, 9), 'b', 2);
    motif(proj(0, 8, 4), CASQUES[4]);
    return terminer();
  }

  for (const { cote, pied } of pieds) {
    const hanche = proj(cote * 3 + transfert, 0, 8 - bas);
    const genou = gardien ? proj(cote * (papillon ? 2 : 5), 3, papillon ? 1 : 5)
      : entre(hanche, pied, 0.31);
    const [u, v] = pied;
    if (gardien) {
      trait(hanche, genou, 'P', 6);
      trait(genou, pied, 'q', 6);
      trait(genou, entre(genou, pied, 0.85), 'Q', 5);
      trait(entre(genou, pied, 0.54), entre(genou, pied, 0.67), 'T', 3);
    } else {
      const cheville = [u, v - 2];
      trait(hanche, genou, 'P', 5);
      trait(genou, cheville, 'q', 4);
      trait(genou, [u - 1, v - 2], 'W', 3);
      const bande = entre(genou, cheville, 0.52);
      for (let j = -2; j <= 1; j++) point(bande[0] + j, bande[1], 'J');
      trait(hanche, [genou[0], genou[1] - 2], 'P', 5);
    }
    if (!papillon) {
      const profil = vue === 2 || pose === 'freinage';
      motif([u, v - 2], profil ? ['KpPKK..','KKKKKKK','kqWWWqk'] : ['KpPKK','KKKKK','kqqqk'], signe);
    }
  }
  // Le pli à la taille distingue les deux cuisses, même sur un uniforme foncé.
  trait(proj(-3 + transfert, 0, 8 - bas), proj(3 + transfert, 0, 8 - bas), 'P', 5);
  if (!gardien && vue !== 2) {
    const [cx, cy] = proj(transfert, 0, 7 - bas);
    trait([cx, cy], [cx, cy + 1], 'k');
  }
  function chandail() {
    motif([x, y], CHANDAILS[vue], signe);
    // Deux coutures verticales sur le panneau dorsal.
    if (dos) motif([x - (vue === 3 ? signe : 0), y + 2],
      ['.jJJJd.', '.jJJJd.', '.jJJJd.', '.jJJJd.'], signe);
  }

  // Axe du bâton. La lame sur la glace est projetée comme dans le moteur.
  const protege = pose === 'protege';
  const lame = gardien ? proj(0, 9) : proj(main * 14 * (protege ? PROTEGE.cote : BATON.cote),
    14 * (protege ? PROTEGE.avant : BATON.lame[0]));
  if (leve) lame.splice(0, 2, ...proj(main * 11, -5, 21));
  if (tir) lame[1] -= 6;
  const pommeau = gardien ? proj(8, 2, 9 - bas - (plonge > 0 ? 7 : 0))
    : proj(-main * 5 + penche, pose === 'passe' ? 7 : 4, 12 + haut - bas);
  const talon = [lame[0] + arr(-dy * main * 2 - dx), lame[1] + arr(dx * main * 2 - dy)];
  const bout = [2 * lame[0] - talon[0], 2 * lame[1] - talon[1]];
  const basManche = entre(pommeau, talon, leve ? 0.4 : 0.34);
  function baton() {
    trait(pommeau, talon, 'E', 2);
    trait(pommeau, talon, 'B');
    trait(talon, bout, 'b', 2);
  }
  function bras(cote, gant) {
    const epaule = [x + arr(cote * (vue === 2 ? 2 : 6) * -dy), y + 2 + arr(cote * dx * 2)];
    const coude = [epaule[0] + arr(-dy * cote * 2 - dx * 2), epaule[1] + 3];
    trait(epaule, coude, 'J', 5);
    trait(coude, gant, 'd', 4);
    trait(coude, entre(coude, gant, 0.2), 'T', 3);
    const revers = entre(coude, gant, 0.42);
    trait([revers[0] - 1, revers[1]], [revers[0] + 1, revers[1]], 'W');
  }
  const prises = gardien
    ? [[-1, proj(-10, 4, 10 - bas - (plonge < 0 ? 8 : 0)), MITAINE], [1, pommeau, BOUCLIER]]
    : [[-main, pommeau, GANT], [main, basManche, GANT]];
  function mains() {
    baton();
    for (const [cote, pos, m] of prises) {
      bras(cote, pos);
      motif([pos[0], pos[1] - Math.floor(m.length / 2)], m, signe);
    }
  }
  if (dos) mains();
  chandail();
  if (!dos) mains();
  if (vue === 3) {
    const u = x - 5 * signe;
    motif([u, y + 2], ['.jjJd','jjJJd','JJJdd','WWWqd','TTTTd','dJJdk','.ddk.'], signe);
  }
  motif(tete, casque, signe);
  return terminer();
}

function planche(poses, main, directions = HUIT) {
  return Object.fromEntries(directions.map(d => [d, Object.fromEntries(poses.map(p => [p, dessin(d, p, main)]))]));
}
const cible = process.argv[2];
if (cible === '--apercu') {
  const liste = cle => process.env[cle]?.split(',');
  const p = planche(liste('POSES') || (process.env.GARDIEN ? ARRETS : POSES), process.env.MAIN === 'D' ? 1 : -1, liste('DIRS'));
  if (process.env.LETTRES) fs.writeFileSync(process.env.LETTRES, JSON.stringify(p));
  apercu(p, process.argv[3], Number(process.env.ECHELLE || 5));
} else {
  const jeux = {
    PATINEURS: planche(POSES, -1),
    DROITIERS: planche(POSES.filter(p => p !== 'chute' && p !== 'echec'), 1),
    GARDIENS: planche(ARRETS, 1),
  };
  const erreurs = Object.values(jeux).flatMap(verifier);
  if (erreurs.length) throw Error(erreurs.join('\n'));
  const lignes = [
    '// Sur glace · pixel art. Régénérer avec node scripts/sprites/rendu.mjs.',
    'export const LARGEUR = ' + LARGEUR + ', HAUTEUR = ' + HAUTEUR + ', ANCRE = ' + JSON.stringify(ANCRE) + ';',
  ];
  for (const [nom, jeu] of Object.entries(jeux)) {
    const bloc = JSON.stringify(jeu, (_, v) => typeof v === 'string' ? v.replace(/\.+$/, '').replace(/\.{2,}/g, s => s.length) : v);
    lignes.push('export const ' + nom + ' = ' + bloc.replace(/\],"/g, '],\n  "') + ';');
  }
  fs.writeFileSync(cible || new URL('../../js/sprites.js', import.meta.url), lignes.join('\n') + '\n');
}
