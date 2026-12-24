/*
 * LA RONDELLE DE SUR GLACE (24 déc. 2026 ; JP : *puck aussi, améliorer et ajouter animation*). Avant : quatre pixels sur trois,
 * toujours les mêmes, et un trait gris derrière. Ici, un vrai disque vu dans la plongée des sprites, en 14 × 14 pixels fins (ceux des
 * joueurs) : sa face,
 * son écusson pâle qui tourne avec elle, sa tranche, son reflet. Ce module est pur (rien du DOM) : les images, et ce que la
 * rondelle est en train de faire, lu de sa seule position (la reprise d'un but s'anime donc comme le match).
 *
 * SUR LA GLACE, PRESQUE RIEN ; DANS LES AIRS, TOUT (JP, 24 déc. 2026 : *puck animée plus subtilement au sol, moins subtilement
 * lorsque dans les airs*) :
 *   au sol       son écusson tourne lentement (`SOL.tour` m par quart de demi-tour) ; après un choc sec (la bande, un poteau, une
 *                jambière), elle se balance d'un cran, `SOL.balance` ms ; au-delà de `FILE.vite` m/s, une ou deux copies pâles ;
 *   en l'air     (`AIR.haut` m et plus) elle culbute bord sur bord, plus vite quand elle file, son écusson vrille, jusqu'à
 *                six copies la suivent dans leur propre culbute, et elle grossit (js/sur-glace.js) ; en retombant, elle rebondit
 *                de la tranche à plat, `AIR.pose` ms.
 */
export const COTE = 14, TOURS = 4, PENTES = 8, A_PLAT = 2;   // px ; les poses de l'écusson ; les inclinaisons, de la face à la tranche et retour ; celle à plat sur la glace
const RAYON = 7, EPAISSEUR = 4;
/* Une image, un rang de lettres par ligne de pixels : `r` le reflet, `m` l'écusson, `c` la face, `n` la tranche, `.` rien. */
export function imageDeRondelle(pente, tour) {
  // la part de la face qu'on voit : toute (debout vers nous), 60 % à plat dans la plongée, un trait sur la tranche
  const a = Math.PI / 2 - pente * Math.PI / PENTES * 0.99, face = Math.max(0.14, Math.abs(Math.sin(a))), epais = Math.round(EPAISSEUR * Math.sqrt(1 - face * face));
  const ry = RAYON * face, haut = Math.max(0, Math.round((COTE - 2 * ry - epais) / 2)), cy = haut + ry, phi = tour * Math.PI / TOURS;
  const dans = (x, y) => (x / RAYON) ** 2 + (y / Math.max(0.5, ry)) ** 2 <= 1;
  return Array.from({ length: COTE }, (_, j) => Array.from({ length: COTE }, (_, i) => {
    const x = i + 0.5 - COTE / 2, y = j + 0.5 - cy;
    if (dans(x, y)) {
      const u = x / RAYON, v = y / Math.max(0.5, ry), le = u * Math.cos(phi) + v * Math.sin(phi), tr = -u * Math.sin(phi) + v * Math.cos(phi);
      if (face > 0.3 && Math.abs(tr) < 0.2 && Math.abs(le) < 0.6) return 'm';
      return u < 0 && v < -0.35 && !dans(x - 2, y - 2) ? 'r' : 'c';
    }
    for (let e = 1; e <= epais; e++) if (dans(x, y - e)) return 'n';
    return '.';
  }).join('')).map(r => (r.replace(/\./g, '').length < 4 ? '.'.repeat(COTE) : r));   // un rang de trois pixels ou moins : une verrue, pas un bord
}
const SOL = { tour: 2.4, balance: 260, copies: 2, alpha: 0.22 };
const AIR = { haut: 0.12, tour: 0.7, crans: [9, 26], copies: 6, alpha: 0.6, pose: 240 };   // m ; m ; crans d'inclinaison par seconde, lente puis au plus vite ; ms
const CHOC = 6;                    // m/s d'un coup perdus ou retournés : un choc sec
const REPLACEE = 3;                // m en une image : on l'a replacée (une mise en jeu), elle n'a pas filé
const FILE = { vite: 11, air: 5, plein: 26, pas: 0.45 };   // m/s : la traînée commence (au sol, en l'air), puis est entière ; m entre deux copies
export const suiviDeRondelle = () => ({ x: null, y: null, vx: 0, vy: 0, v: 0, chemin: 0, crans: 0, choc: -1e9, pose: -1e9, enAir: false, t: 0 });
/*
 * L'image d'après : `R` la rondelle dessinée ({ x, y, z, porteur }), `now` en ms, `calme` pour qui veut moins de mouvement.
 * Rend { pente, tour, neige, copies } : l'image à prendre, si elle vient de cogner (un nuage de neige), et la traînée.
 */
export function animerLaRondelle(S, R, now, calme = false) {
  const dt = Math.min(0.1, (now - S.t) / 1000), enAir = !R.porteur && (R.z || 0) > AIR.haut;
  let neige = false;
  if (S.x === null || Math.hypot(R.x - S.x, R.y - S.y) > REPLACEE) Object.assign(S, { vx: 0, vy: 0, v: 0 });
  else if (dt > 0) {
    const vx = (R.x - S.x) / dt, vy = (R.y - S.y) / dt;
    // le choc se lit quand elle est libre des deux côtés de l'image : une passe qui part ou qu'on reçoit n'en est pas un
    if (!R.porteur && !S.porteur && Math.hypot(vx - S.vx, vy - S.vy) > CHOC && S.v > CHOC && vx * S.vx + vy * S.vy < 0.5 * S.v * Math.hypot(vx, vy)) { S.choc = now; neige = true; }
    S.vx = vx; S.vy = vy; S.v = Math.hypot(vx, vy);
    S.chemin += S.v * dt / (enAir ? AIR.tour : SOL.tour);
    if (enAir) S.crans += dt * (AIR.crans[0] + (AIR.crans[1] - AIR.crans[0]) * Math.min(1, S.v / FILE.plein));
  }
  if (dt > 0 || S.x === null) Object.assign(S, { x: R.x, y: R.y, t: now, porteur: !!R.porteur });
  if (enAir !== S.enAir) { if (enAir) S.crans = 0; else S.pose = now; S.enAir = enAir; }
  const tour = Math.floor(S.chemin) % TOURS, u = (now - S.choc) / SOL.balance, w = (now - S.pose) / AIR.pose, cran = k => (A_PLAT + Math.floor(Math.max(0, S.crans - k)) + PENTES) % PENTES;
  let pente = A_PLAT;
  if (!calme) {
    if (enAir) pente = cran(0);
    else if (w >= 0 && w < 1 && !R.porteur) pente = A_PLAT + (w < 0.35 ? 2 : w < 0.7 ? -1 : 1);
    else if (u >= 0 && u < 1 && !R.porteur) pente = A_PLAT + (u < 0.5 ? 1 : -1);
  }
  const G = enAir ? AIR : SOL, des = enAir ? FILE.air : FILE.vite, part = calme || R.porteur ? 0 : Math.min(1, Math.max(0, (S.v - des) / (FILE.plein - des)));
  const copies = part ? Array.from({ length: Math.ceil(part * G.copies) }, (_, i) => ({ x: R.x - S.vx / S.v * FILE.pas * (i + 1), y: R.y - S.vy / S.v * FILE.pas * (i + 1), alpha: G.alpha * (1 - i / G.copies), px: COTE - 3 - (enAir ? 1.2 : 3) * i, pente: enAir ? cran(i + 1) : pente })) : [];
  return { pente, tour, neige, copies };
}
