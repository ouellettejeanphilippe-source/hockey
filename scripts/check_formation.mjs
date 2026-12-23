/**
 * LA FORMATION, vérifiée (16 déc. 2026 ; js/formation.js, js/glace-ia.js). JP : *le positionnement des joueurs lié à leur
 * position et leurs zones d'influence* ; *ils se remplacent constamment* ; *ils jouent leur « nouvelle » position*.
 *
 *   le module     la table rend ses postes à chaque rondelle de référence, la droite est le miroir de la gauche, rien
 *                 ne saute à la bleue, les défenseurs sont derrière les avants ; le partage laisse chacun à son poste,
 *                 échange deux ailiers qui se sont croisés pour de bon et pas pour un mètre ; les zones couvrent la glace ;
 *   sur la glace  des matchs de l'IA contre l'IA (FORMATION_MATCHS, 96 par défaut (JP, 23 déc. 2026 : 24 matchs donnaient 0,507 où 96 donnent 0,517 ; les bornes n'ont pas bougé), 3 × 2 min) : l'ailier de son côté,
 *                 au rôle qu'il tient, les trois couloirs tenus en zone neutre, pas d'amas à la rondelle chez soi.
 *                 Avant la formation (main ba0fb86, 8 matchs) : de son côté 48 à 55 %, trois couloirs 48 %, l'amas 37 %.
 *
 *   node scripts/check_formation.mjs
 */
import { exiger, borne, verdict } from './verdict.mjs';
import { FORMATIONS, ROLES, postesDe, partager, cellules, lignes, proprietaire } from '../js/formation.js';
import { nouveauMatch, avancer, surGlace, parametresDuPatineur, parametresDuGardien, BLEUE, W } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';

const t0 = Date.now();
const MIROIR = { AG: 'AD', AD: 'AG', C: 'C', DG: 'DD', DD: 'DG' };
const ecart = (p, q) => Math.hypot(p.u - q.u, p.c - q.c);

/* ---------- le module ---------- */
for (const [nom, tab] of Object.entries(FORMATIONS)) {
  let pire = 0;
  for (const e of tab.E) { const P = postesDe(tab, e.x, e.y); for (const r of ROLES) pire = Math.max(pire, ecart(P[r], e.postes[r])); }
  exiger(`${nom} : à une rondelle de référence, les postes sont ceux de la table`, pire < 1e-3, `écart ${pire.toFixed(4)}`);
  let miroir = 0, saut = 0, devant = 0, n = 0;
  for (let u = -1.7; u <= 1.7; u += 0.1) for (let c = -0.9; c <= 0.9; c += 0.15) {
    const P = postesDe(tab, u, c), Q = postesDe(tab, u, -c);
    for (const r of ROLES) miroir = Math.max(miroir, ecart(P[r], { u: Q[MIROIR[r]].u, c: -Q[MIROIR[r]].c }));
    n++; if ((P.DG.u + P.DD.u) / 2 < (P.AG.u + P.C.u + P.AD.u) / 3) devant++;
  }
  for (const b of [-0.5, 0.5]) for (let c = -0.9; c <= 0.9; c += 0.1) {
    const P = postesDe(tab, b - 0.002, c), Q = postesDe(tab, b + 0.002, c);
    for (const r of ROLES) saut = Math.max(saut, ecart(P[r], Q[r]));
  }
  exiger(`… la droite est le miroir de la gauche (l'ailier gauche y devient le droit)`, miroir < 0.02, `écart ${miroir.toFixed(4)}`);
  exiger(`… rien ne saute à la bleue : la rondelle la passe de 5 cm, aucun poste ne bouge de plus de 25 cm (avant : une liste de postes pour une autre)`, saut < 0.02, `le plus grand saut : ${saut.toFixed(4)} unité`);
  exiger(`… les défenseurs sont derrière les avants, où que soit la rondelle`, devant === n, `${devant} rondelles sur ${n}`);
}
{
  // LES TROIS ÉTATS (JP, 17 déc. 2026 : *selon possession ou non […] et même chose si personne a la puck*) : on l'a, ils
  // l'ont, personne ne l'a. La rondelle libre a sa table ; ses avants se tiennent entre les deux autres, ses défenseurs
  // ne montent pas plus que ceux de la défense hors de chez eux.
  exiger('trois états de possession : on l\'a, ils l\'ont, personne ne l\'a', ['attaque', 'defense', 'libre'].every(g => FORMATIONS[g]), Object.keys(FORMATIONS).join(', '));
  const avants = P => (P.AG.u + P.C.u + P.AD.u) / 3, arrieres = P => (P.DG.u + P.DD.u) / 2;
  let entre = 0, haut = 0, n = 0, pareil = 0;
  for (let u = -1.6; u <= 1.6; u += 0.1) for (let c = -0.9; c <= 0.9; c += 0.15) {
    const A = postesDe(FORMATIONS.attaque, u, c), D = postesDe(FORMATIONS.defense, u, c), L = postesDe(FORMATIONS.libre, u, c);
    n++;
    if (avants(L) <= Math.max(avants(A), avants(D)) + 0.12 && avants(L) >= Math.min(avants(A), avants(D)) - 0.12) entre++;
    if (u > -0.4 && arrieres(L) > arrieres(D) + 0.05) haut++;
    if (ROLES.every(r => ecart(L[r], D[r]) < 0.03)) pareil++;
  }
  borne('… rondelle libre, les avants se tiennent entre leur poste d\'attaque et leur poste de défense', entre / n, 0.9, 1);
  exiger('… hors de chez eux, les défenseurs ne montent pas pour une rondelle libre (les échappées : 7,7 par match quand ils montaient)', haut === 0, `${haut} rondelles sur ${n}`);
  borne('… et ce n\'est pas la table de défense recopiée : la part des rondelles où les cinq postes sont les mêmes', pareil / n, 0, 0.2);
}
{
  const postes = [{ role: 'AG', x: 0, y: -8 }, { role: 'C', x: 0, y: 0 }, { role: 'AD', x: 0, y: 8 }, { role: 'DG', x: -7, y: -4 }, { role: 'DD', x: -7, y: 4 }];
  const J = (id, naturel, x, y, role) => ({ id, naturel, x, y, role });
  const roles = P => Object.fromEntries(Object.entries(P).map(([id, p]) => [id, p.role]));
  const chezSoi = roles(partager([J('ag', 'AG', 1, -7), J('c', 'C', -1, 1), J('ad', 'AD', 1, 7), J('d1', 'D', -6, -3), J('d2', 'D', -6, 5)], postes));
  exiger('le partage : chacun près de son poste, chacun le garde', chezSoi.ag === 'AG' && chezSoi.c === 'C' && chezSoi.ad === 'AD' && chezSoi.d1 === 'DG' && chezSoi.d2 === 'DD', JSON.stringify(chezSoi));
  const croises = roles(partager([J('ag', 'AG', 0, 8, 'AG'), J('c', 'C', 0, 0, 'C'), J('ad', 'AD', 0, -8, 'AD'), J('d1', 'D', -7, -4, 'DG'), J('d2', 'D', -7, 4, 'DD')], postes));
  exiger('… deux ailiers qui se sont croisés pour de bon échangent leurs postes (chacun joue son nouveau)', croises.ag === 'AD' && croises.ad === 'AG', JSON.stringify(croises));
  const aPeine = roles(partager([J('ag', 'AG', 0, -0.5, 'AG'), J('c', 'C', 0, 0.5, 'C'), J('ad', 'AD', 0, 8, 'AD'), J('d1', 'D', -7, -4, 'DG'), J('d2', 'D', -7, 4, 'DD')], postes));
  exiger('… mais pas pour un mètre : celui qui tient un poste y colle', aPeine.ag === 'AG' && aPeine.c === 'C', JSON.stringify(aPeine));
  const pince = roles(partager([J('ag', 'AG', -6, -5, 'AG'), J('c', 'C', 0, 0, 'C'), J('ad', 'AD', 0, 8, 'AD'), J('d2', 'D', -7, 4, 'DD')], postes.filter(p => p.role !== 'AG')));
  exiger('… le défenseur parti à la rondelle, l\'avant le plus près couvre sa pointe', pince.ag === 'DG', JSON.stringify(pince));
  const pts = [{ x: -10, y: -5 }, { x: 10, y: -5 }, { x: 0, y: 8 }, { x: 0, y: 0 }];
  const cadre = { x0: -20, y0: -12, x1: 20, y1: 12 };
  const aire = poly => Math.abs(poly.reduce((t, p, i) => { const q = poly[(i + 1) % poly.length]; return t + p.x * q.y - q.x * p.y; }, 0)) / 2;
  const somme = cellules(pts, cadre).reduce((t, p) => t + aire(p), 0);
  exiger('les zones d\'influence couvrent toute la glace, sans se chevaucher', Math.abs(somme - 40 * 24) < 1e-6, `${somme.toFixed(2)} m² sur ${40 * 24}`);
  exiger('… un point est à celui qui en est le plus près', proprietaire(pts, { x: 9, y: -6 }) === 1 && proprietaire(pts, { x: 1, y: 1 }) === 3, 'le coin à son voisin, le centre au joueur du centre');
  exiger('… et les lignes relient les voisins (un joueur au milieu de trois : six lignes)', lignes(pts).length === 6, `${lignes(pts).length} lignes`);
}

/* ---------- sur la glace : des matchs de l'IA contre l'IA ---------- */
{
  const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
    ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }) }))),
    ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 14, poidsLb: 210 }) }))),
  ], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });
  // 24 matchs depuis le 21 déc. 2026 (JP, sur carte : « 24 matchs, même borne ») : à 6, les couloirs tenus valaient 0,521 sur main
// et 0,508 avec l'IA qui lit les cotes, du bruit autour de la borne de 0,51 ; à 24, 0,516 et 0,513.
const N = Number(process.env.FORMATION_MATCHS) || 96, DT = 1 / 60;
  const S = { ail: 0, ailN: 0, role: 0, roleN: 0, neutre: 0, couloirs: 0, chezSoi: 0, amas: 0, dDerriere: 0, dN: 0 };
  for (let g = 0; g < N; g++) {
    const e = nouveauMatch({ graine: 'formation' + g, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
    for (let pas = 0; !e.match.fini && pas < 60 * 60 * 15; pas++) {
      avancer(e, {}, DT);
      if (pas % 15 || e.arret || e.mej || !e.enJeu) continue;
      const R = e.rondelle;
      for (const eq of ['A', 'B']) {
        const a = e.equipes[eq].attaque, sur = surGlace(e, eq);
        if (sur.length !== 5) continue;
        const ur = R.x * a;
        for (const p of sur) {
          const c = p.y * a, r = p.memo && p.memo.role;
          if (p.poste === 'AG' || p.poste === 'AD') { S.ailN++; if ((p.poste === 'AG') === (c < 0)) S.ail++; }
          if (Math.abs(ur) <= BLEUE && (r === 'AG' || r === 'AD')) { S.roleN++; if ((r === 'AG') === (c < 0)) S.role++; }
        }
        const F = sur.filter(p => p.poste !== 'D'), D = sur.filter(p => p.poste === 'D');
        if (F.length === 3 && D.length === 2) { S.dN++; if (D.reduce((t, p) => t + p.x * a, 0) / 2 < F.reduce((t, p) => t + p.x * a, 0) / 3) S.dDerriere++; }
        if (Math.abs(ur) <= BLEUE) { S.neutre++; const t = [0, 0, 0]; for (const p of sur) t[p.y * a < -W / 6 ? 0 : p.y * a > W / 6 ? 2 : 1]++; if (t[0] && t[1] && t[2]) S.couloirs++; }
        if (ur < -BLEUE) { S.chezSoi++; if (sur.filter(p => Math.hypot(p.x - R.x, p.y - R.y) < 5).length >= 3) S.amas++; }
      }
    }
  }
  borne(`${N} matchs de l'IA : l'ailier est de son côté de la glace (48 à 55 % avant : pile ou face)`, S.ail / Math.max(1, S.ailN), 0.57, 1);
  borne('… en zone neutre, celui qui tient une aile est sur cette aile', S.role / Math.max(1, S.roleN), 0.72, 1);
// 0,55 avant le 18 déc. 2026 (JP : *adapter physique style nhl 94*) : le virage large de NHL 94 (un quart de la largeur à
// pleine vitesse) coûte des couloirs, 0,596 → 0,55 sur 24 matchs (0,58 à l'ancienne adhérence) ; l'IA qui freine pour
// tourner, qui freine plus tôt ou qui amortit à l'arrivée n'en rendait rien (0,552 à 0,559).
// 0,52 avant le 20 déc. 2026 (JP : *4 trios, 3 paires*) : les lignes tournent selon leur part du temps de glace
// (`ROTATION`, js/physique.js), plus égales (38, 34, 29 % au lieu de 52, 32, 17) ; 23 % de changements à la volée de
// plus, chacun entrant par la porte du banc : 0,530 → 0,519 sur 24 matchs (l'ailier de son côté 0,606 → 0,588).
  borne('… en zone neutre, les trois couloirs sont tenus (48 % avant)', S.couloirs / Math.max(1, S.neutre), 0.51, 1);
  borne('… chez soi, pas d\'amas : trois coéquipiers ou plus à 5 m de la rondelle (37 % avant)', S.amas / Math.max(1, S.chezSoi), 0, 0.36);
  borne('… les défenseurs jouent derrière les avants', S.dDerriere / Math.max(1, S.dN), 0.85, 1);
}

verdict(`La formation · ${((Date.now() - t0) / 1000).toFixed(1)} s`);
