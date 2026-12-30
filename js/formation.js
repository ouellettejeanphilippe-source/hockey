/**
 * LA FORMATION (16 déc. 2026). JP : *faire en sorte que le positionnement des joueurs soit lié à leur position et leurs
 * zones d'influence* ; *c'est des maths que tu fais des « lignes » entre les joueurs et le but est qu'ils se remplacent
 * constamment selon leur position relative et celle de la rondelle, dans leur « triangle » ou rectangle* ; *c'est ok que
 * les joueurs permutent de position, tant que c'est logique et qu'ils jouent leur « nouvelle » position, comme dans la
 * vraie vie*. Mesuré avant : un ailier de Sur glace était de son côté 48 à 55 % du temps (pile ou face), les postes
 * étant des listes écrites à la main par zone et données au plus près, quel que soit le poste du joueur.
 *
 * Rien d'inventé ici, trois morceaux connus des équipes simulées :
 *
 *   la formation par Delaunay   (Akiyama et Noda, RoboCup 2007) : des rondelles de référence, chacune avec les cinq
 *                               postes (AG, C, AD, DG, DD) ; on les triangule, et la vraie rondelle interpole les postes
 *                               des trois sommets du triangle où elle est. Le placement glisse d'une zone à l'autre, sans
 *                               saut à la bleue.
 *   l'échange de rôles          (MacAlpine, Price et Stone, SCRAM, 2015) : les joueurs se partagent les postes pour que
 *                               le plus long trajet soit le plus court ; celui qui tient un poste y colle (`COLLE`), et
 *                               celui qui a changé joue son nouveau poste jusqu'au prochain échange.
 *   la zone d'influence         (Voronoï) : chaque point de la glace est à celui qui en est le plus près ; `cellules`
 *                               les dessine, `proprietaire` dit à qui est un point.
 *
 * Pur, sans glace ni grille : les positions sont en UNITÉS DE ZONE, face au filet attaqué — `u` la profondeur (0 le
 * centre, ±0,5 les bleues, ±1,5 les lignes de but ; négatif chez nous), `c` le côté (−1 la bande de gauche, +1 celle
 * de droite). Chaque mode a sa géométrie et la traduit (js/glace-ia.js).
 */

/* ---------- la triangulation de Delaunay (Bowyer-Watson) ---------- */
/* Le cercle circonscrit de (a, b, c) contient-il p ? */
function dansLeCercle(a, b, c, p) {
  const ax = a.x - p.x, ay = a.y - p.y, bx = b.x - p.x, by = b.y - p.y, cx = c.x - p.x, cy = c.y - p.y;
  const det = (ax * ax + ay * ay) * (bx * cy - cx * by) - (bx * bx + by * by) * (ax * cy - cx * ay) + (cx * cx + cy * cy) * (ax * by - bx * ay);
  const sens = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  return sens > 0 ? det > 0 : det < 0;
}
/** Les triangles de Delaunay de `points` ({ x, y }) : des triplets d'indices. */
function trianguler(points) {
  // Des points alignés ou sur un même cercle (une table en miroir en est pleine) : un grain fixe les départage.
  const P = points.map((p, i) => ({ x: p.x + Math.sin(i * 12.9898) * 1e-5, y: p.y + Math.cos(i * 78.233) * 1e-5 }));
  const n = P.length;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of P) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  const d = Math.max(x1 - x0, y1 - y0, 1) * 20, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  P.push({ x: mx - d, y: my - d }, { x: mx + d, y: my - d }, { x: mx, y: my + d });
  let T = [[n, n + 1, n + 2]];
  for (let i = 0; i < n; i++) {
    const mauvais = [], bons = [];
    for (const t of T) (dansLeCercle(P[t[0]], P[t[1]], P[t[2]], P[i]) ? mauvais : bons).push(t);
    // Le bord du trou : les arêtes qu'un seul mauvais triangle porte.
    const bord = new Map();
    for (const t of mauvais) for (const [p, q] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) {
      const k = p < q ? `${p}-${q}` : `${q}-${p}`;
      if (bord.has(k)) bord.set(k, null); else bord.set(k, [p, q]);
    }
    T = bons;
    for (const e of bord.values()) if (e) T.push([e[0], e[1], i]);
  }
  return T.filter(t => t[0] < n && t[1] < n && t[2] < n);
}
/** Les lignes entre les joueurs : les arêtes de Delaunay de `points`, des paires d'indices (deux points : une ligne). */
export function lignes(points) {
  if (points.length === 2) return [[0, 1]];
  const vues = new Set(), L = [];
  for (const t of trianguler(points)) for (const [p, q] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) {
    const k = p < q ? `${p}-${q}` : `${q}-${p}`;
    if (!vues.has(k)) { vues.add(k); L.push(p < q ? [p, q] : [q, p]); }
  }
  return L;
}

/* ---------- la zone d'influence (Voronoï) ---------- */
/** À qui est le point `q` : l'indice du plus près de `points` (−1 s'il n'y en a pas). */
export function proprietaire(points, q) {
  let i0 = -1, d0 = Infinity;
  points.forEach((p, i) => { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < d0) { d0 = d; i0 = i; } });
  return i0;
}
/** La cellule de chacun dans le cadre { x0, y0, x1, y1 } : un polygone par point (le cadre rogné par chaque médiatrice). */
export function cellules(points, cadre) {
  return points.map((p, i) => {
    let poly = [{ x: cadre.x0, y: cadre.y0 }, { x: cadre.x1, y: cadre.y0 }, { x: cadre.x1, y: cadre.y1 }, { x: cadre.x0, y: cadre.y1 }];
    points.forEach((q, j) => {
      if (j === i || !poly.length) return;
      // du côté de p : (z − m) · (q − p) ≤ 0, m le milieu de p à q
      const nx = q.x - p.x, ny = q.y - p.y, mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
      const cote = z => (z.x - mx) * nx + (z.y - my) * ny;
      const suite = [];
      poly.forEach((z, k) => {
        const w = poly[(k + 1) % poly.length], a = cote(z), b = cote(w);
        if (a <= 0) suite.push(z);
        if ((a < 0 && b > 0) || (a > 0 && b < 0)) { const t = a / (a - b); suite.push({ x: z.x + (w.x - z.x) * t, y: z.y + (w.y - z.y) * t }); }
      });
      poly = suite;
    });
    return poly;
  });
}

/* ---------- la formation : des rondelles de référence, triangulées ---------- */
export const ROLES = ['AG', 'C', 'AD', 'DG', 'DD'];
const MIROIR = { AG: 'AD', AD: 'AG', C: 'C', DG: 'DD', DD: 'DG' };
/*
 * Une table : des lignes [u, c de la rondelle, puis u, c de AG, C, AD, DG, DD], écrites la rondelle à gauche ou dans
 * l'axe (c ≤ 0) ; le miroir fait la droite (l'ailier gauche y devient le droit). Dans l'axe, une ligne est son propre
 * miroir : ses postes sont symétriques.
 */
function table(lignesDeTable) {
  const E = [];
  for (const l of lignesDeTable) {
    const postes = {};
    ROLES.forEach((r, i) => { postes[r] = { u: l[2 + 2 * i], c: l[3 + 2 * i] }; });
    E.push({ x: l[0], y: l[1], postes });
    if (l[1] !== 0) {
      const m = {};
      for (const r of ROLES) m[MIROIR[r]] = { u: postes[r].u, c: -postes[r].c };
      E.push({ x: l[0], y: -l[1], postes: m });
    }
  }
  return { E, T: trianguler(E) };
}
/** Les cinq postes de `tab` pour la rondelle en (u, c) : { AG: { u, c }, … }, interpolés dans son triangle. */
export function postesDe(tab, u, c) {
  // Le triangle qui la contient ; hors de l'enveloppe, celui qui la contient le mieux, ses poids ramenés à zéro ou plus.
  let mieux = null;
  for (const t of tab.T) {
    const A = tab.E[t[0]], B = tab.E[t[1]], C = tab.E[t[2]];
    const det = (B.y - C.y) * (A.x - C.x) + (C.x - B.x) * (A.y - C.y);
    if (Math.abs(det) < 1e-12) continue;
    const wa = ((B.y - C.y) * (u - C.x) + (C.x - B.x) * (c - C.y)) / det, wb = ((C.y - A.y) * (u - C.x) + (A.x - C.x) * (c - C.y)) / det, wc = 1 - wa - wb;
    const pire = Math.min(wa, wb, wc);
    if (!mieux || pire > mieux.pire) mieux = { pire, t, w: [wa, wb, wc] };
    if (pire >= 0) break;
  }
  const w = mieux.w.map(x => Math.max(0, x)), s = w[0] + w[1] + w[2] || 1;
  const P = {};
  for (const r of ROLES) {
    let pu = 0, pc = 0;
    mieux.t.forEach((i, k) => { pu += tab.E[i].postes[r].u * w[k] / s; pc += tab.E[i].postes[r].c * w[k] / s; });
    P[r] = { u: pu, c: pc };
  }
  return P;
}

/*
 * ON A LA RONDELLE. Le porteur tient le poste le plus près de lui ; les autres se partagent le reste. Chez nous, la
 * sortie : les ailiers sur la bande à la hauteur des cercles, le centre bas au milieu, un défenseur devant le filet. En
 * zone neutre, trois couloirs, les défenseurs derrière. Chez eux, le triangle : un à la rondelle, un au filet, un dans
 * l'enclave haute, les défenseurs aux pointes (0,69 : à 2,2 m en dedans de la bleue, une passe d'une pointe à l'autre
 * reste dans la zone).
 */
const ATTAQUE = [
  //  rondelle      AG            C             AD            DG            DD
  [-1.62, 0,     -0.75, -0.8,  -1.0, 0,      -0.75, 0.8,   -1.5, -0.3,   -1.5, 0.3],
  [-1.62, -0.3,  -0.8, -0.82,  -1.05, -0.1,  -0.7, 0.75,   -1.6, -0.3,   -1.3, 0.15],
  [-1.45, -0.8,  -0.9, -0.85,  -1.15, -0.3,  -0.65, 0.45,  -1.45, -0.7,  -1.4, 0.1],
  [-0.8, -0.8,   -0.8, -0.8,   -0.6, -0.2,   -0.4, 0.7,    -1.1, -0.5,   -1.1, 0.3],
  [-0.8, 0,      -0.5, -0.75,  -0.8, 0,      -0.5, 0.75,   -1.15, -0.4,  -1.15, 0.4],
  [0, -0.7,      0, -0.7,      0.05, -0.05,  0.1, 0.65,    -0.5, -0.4,   -0.55, 0.3],
  [0, 0,         0.1, -0.65,   0, 0,         0.1, 0.65,    -0.52, -0.4,  -0.52, 0.4],
  [0.45, -0.7,   0.45, -0.7,   0.42, 0,      0.42, 0.62,   0, -0.4,      -0.05, 0.3],
  [0.45, 0,      0.42, -0.65,  0.45, 0,      0.42, 0.65,   0, -0.4,      0, 0.4],
  [0.7, -0.75,   0.7, -0.75,   1.3, -0.05,   1.05, 0.35,   0.69, -0.45,  0.69, 0.25],
  [0.7, 0,       1.32, -0.15,  1.0, 0,       1.32, 0.15,   0.69, -0.4,   0.69, 0.4],
  [1.05, -0.75,  1.05, -0.75,  1.35, -0.1,   1.1, 0.32,    0.69, -0.55,  0.69, 0.15],
  [1.3, 0,       1.38, -0.16,  1.05, 0,      1.38, 0.16,   0.69, -0.45,  0.69, 0.45],
  [1.45, -0.8,   1.45, -0.8,   1.35, -0.08,  1.1, 0.32,    0.8, -0.72,   0.69, 0.15],
  [1.65, -0.2,   1.65, -0.2,   1.32, -0.05,  1.1, 0.3,     0.69, -0.45,  0.69, 0.4],
  [1.65, 0,      1.3, -0.2,    1.65, 0,      1.3, 0.2,     0.69, -0.45,  0.69, 0.45],
];
/*
 * ILS L'ONT (ou personne). Celui qui chasse tient le poste le plus près de la rondelle ; les autres se partagent le
 * reste. Chez nous, l'essaim : le défenseur du côté fort au coin, l'autre devant le filet, le centre bas en soutien,
 * l'ailier fort entre la rondelle et sa pointe, le faible dans l'enclave haute. En zone neutre, un presse, deux
 * derrière lui, les défenseurs à notre bleue. Chez eux, le 2-1-2 : deux pressent, un dans leur enclave haute, les
 * défenseurs tiennent la bleue en dedans (0,57 : à 0,8 m).
 */
const DEFENSE = [
  //  rondelle      AG            C             AD            DG            DD
  [-1.65, 0,     -0.95, -0.35, -1.2, 0,      -0.95, 0.35,  -1.45, -0.2,  -1.45, 0.2],
  [-1.62, -0.2,  -0.95, -0.38, -1.2, -0.03,  -0.95, 0.3,   -1.55, -0.22, -1.38, 0.1],
  [-1.45, -0.8,  -0.85, -0.6,  -1.2, -0.3,   -0.95, 0.15,  -1.42, -0.62, -1.35, -0.03],
  [-1.2, 0,      -1.0, -0.3,   -1.2, 0,      -1.0, 0.3,    -1.37, -0.15, -1.37, 0.15],
  [-1.0, -0.8,   -0.95, -0.7,  -1.15, -0.3,  -0.95, 0.2,   -1.3, -0.3,   -1.35, 0.05],
  [-0.65, -0.5,  -0.72, -0.5,  -1.05, -0.05, -0.85, 0.25,  -1.3, -0.2,   -1.3, 0.15],
  [-0.65, 0,     -0.85, -0.4,  -0.75, 0,     -0.85, 0.4,   -1.3, -0.17,  -1.3, 0.17],
  [-0.4, -0.7,   -0.45, -0.65, -0.6, -0.1,   -0.6, 0.45,   -0.9, -0.4,   -0.95, 0.12],
  [-0.4, 0,      -0.6, -0.5,   -0.45, 0,     -0.6, 0.5,    -0.95, -0.22, -0.95, 0.22],
  [0, -0.7,      0, -0.6,      -0.25, -0.1,  -0.25, 0.5,   -0.7, -0.38,  -0.75, 0.12],
  [0, 0,         -0.25, -0.5,  0.05, 0,      -0.25, 0.5,   -0.75, -0.22, -0.75, 0.22],
  [0.6, -0.7,    0.62, -0.65,  0.5, -0.1,    0.4, 0.45,    -0.1, -0.38,  -0.2, 0.1],
  [0.7, 0,       0.6, -0.5,    0.75, 0,      0.6, 0.5,     -0.1, -0.22,  -0.1, 0.22],
  [1.0, -0.8,    1.0, -0.7,    1.2, -0.3,    0.85, 0.15,   0.57, -0.6,   0.3, 0.1],
  [1.45, -0.8,   1.4, -0.7,    1.3, -0.2,    0.9, 0.1,     0.57, -0.6,   0.3, 0.1],
  [1.65, 0,      1.2, -0.45,   1.5, 0,       1.2, 0.45,    0.44, -0.3,   0.44, 0.3],
];
/*
 * PERSONNE NE L'A (JP, 17 déc. 2026 : *des positionnements standards pour chaque zone, selon possession ou non […] et
 * même chose si personne a la puck*). Avant, la rondelle libre se jouait sur la table de défense : toute l'équipe se
 * repliait pour une rondelle qu'elle allait peut-être reprendre. La rondelle libre a son placement à elle, entre les
 * deux : le plus près y va (le poste de la rondelle), et les autres se tiennent là d'où ils servent dans les deux cas.
 *   Chez nous      la récupération : le défenseur du côté fort à la rondelle, l'autre devant le filet, le centre bas en
 *                  soutien, l'ailier fort à sa bande (la sortie est prête), le faible dans l'enclave haute.
 *   En zone neutre les trois couloirs à la hauteur de la rondelle (ni devant : le hors-jeu ; ni repliés).
 *   Chez eux       la reprise : un à la rondelle, un en soutien bas, le troisième avant haut dans l'enclave (il coupe la
 *                  relance et prend le retour).
 * De notre bleue à leur fond, les défenseurs sont ceux de la table de défense, ligne pour ligne : ils ne montent pas pour
 * une rondelle libre. Mesuré sur 30 matchs de 6 min, IA contre IA (5,6 échappées par match avant) : les défenseurs plus
 * haut et les ailiers déjà partis chez soi, 7,7 (elles naissaient du tir adverse repris : l'ailier attendait la relance
 * trop haut) ; les ailiers gardés bas et les défenseurs de la table de défense, 4,9.
 */
const LIBRE = [
  //  rondelle      AG            C             AD            DG            DD
  [-1.65, 0,     -0.95, -0.5,  -1.25, 0,     -0.95, 0.5,   -1.47, -0.2,  -1.47, 0.2],
  [-1.45, -0.8,  -1.0, -0.8,   -1.25, -0.35, -0.95, 0.2,   -1.45, -0.7,  -1.4, 0.03],
  [-1.2, 0,      -0.95, -0.45, -1.2, 0,      -0.95, 0.45,  -1.4, -0.18,  -1.4, 0.18],
  [-1.0, -0.8,   -0.95, -0.8,  -1.1, -0.3,   -0.9, 0.25,   -1.15, -0.6,  -1.3, 0.08],
  [-0.8, 0,      -0.8, -0.55,  -0.8, 0,      -0.8, 0.55,   -1.2, -0.25,  -1.2, 0.25],
  // De notre bleue à leur fond : les rondelles de référence et les défenseurs de la table de défense, ligne pour ligne.
  [-0.4, -0.7,   -0.4, -0.7,   -0.5, -0.15,  -0.45, 0.55,  -0.9, -0.4,   -0.95, 0.12],
  [-0.4, 0,      -0.45, -0.6,  -0.4, 0,      -0.45, 0.6,   -0.95, -0.22, -0.95, 0.22],
  [0, -0.7,      0, -0.7,      -0.1, -0.1,   -0.1, 0.55,   -0.7, -0.38,  -0.75, 0.12],
  [0, 0,         -0.1, -0.6,   0, 0,         -0.1, 0.6,    -0.75, -0.22, -0.75, 0.22],
  [0.6, -0.7,    0.6, -0.7,    0.55, -0.1,   0.45, 0.5,    -0.1, -0.38,  -0.2, 0.1],
  [0.7, 0,       0.75, -0.5,   0.7, 0,       0.75, 0.5,    -0.1, -0.22,  -0.1, 0.22],
  [1.0, -0.8,    1.0, -0.8,    1.2, -0.3,    0.9, 0.12,    0.57, -0.6,   0.3, 0.1],
  [1.45, -0.8,   1.45, -0.8,   1.3, -0.2,    0.95, 0.12,   0.57, -0.6,   0.3, 0.1],
  [1.65, 0,      1.3, -0.4,    1.6, 0,       1.3, 0.4,     0.44, -0.3,   0.44, 0.3],
];
/*
 * SUR GLACE, LES DÉFENSEURS TIENNENT LEUR BLEUE (JP, 27 déc. 2026 : *les défenseurs adverses sont devant le but avant même que le jeu
 * passe la rouge*) : la rondelle à eux en zone neutre, la même table, DG et DD plus haut. Sur table garde la sienne.
 */
const TENUE = {
  '-0.65,-0.5': [-1.05, -0.3, -1.15, 0.12], '-0.65,0': [-1.05, -0.2, -1.05, 0.2],
  '-0.4,-0.7': [-0.72, -0.4, -0.8, 0.12], '-0.4,0': [-0.75, -0.22, -0.75, 0.22],
  '0,-0.7': [-0.45, -0.38, -0.52, 0.12], '0,0': [-0.5, -0.22, -0.5, 0.22],
};
/*
 * … ET LEURS AILIERS, CHACUN SON COULOIR (30 déc. 2026) : la rondelle à eux au centre de la zone neutre, un couloir de côté était vide 65 %
 * du temps ; un ailier posté à 0,5 de la demi-largeur en sort au moindre écart. Les trois couloirs tenus : 0,508 → 0,520 (96 matchs).
 */
const COULOIR = { '-0.65,0': 0.6, '-0.4,0': 0.6, '0,0': 0.62, '0.7,0': 0.62 };
const tenirLeCouloir = l => { const y = COULOIR[`${l[0]},${l[1]}`]; return y ? [l[0], l[1], l[2], -y, l[4], l[5], l[6], y] : l.slice(0, 8); };
export const FORMATIONS = { attaque: table(ATTAQUE), defense: table(DEFENSE), tenue: table(DEFENSE.map(l => [...tenirLeCouloir(l), ...(TENUE[`${l[0]},${l[1]}`] || l.slice(8))])), libre: table(LIBRE) };

/* ---------- l'échange de rôles ---------- */
/*
 * Qui prend quel poste. `joueurs` : [{ id, x, y, role, naturel }] — `role`, le poste qu'il tient en ce moment (ou rien),
 * `naturel`, celui de sa fiche ('AG', 'C', 'AD', 'DG' ou 'DD', ou 'D' pour un défenseur des deux côtés). `postes` : [{ role, x, y }],
 * au moins autant que de joueurs. Le coût d'un poste pour un joueur est son trajet, plus `COLLE.change` s'il lâche le
 * poste qu'il tient (il ne change que si c'est nettement plus court : pas de va-et-vient), plus `COLLE.autre` si ce
 * n'est pas son poste naturel (il y revient quand ça ne coûte rien), plus `COLLE.ligne` si un avant recule à la
 * défense ou qu'un défenseur monte (ça arrive : l'avant couvre la pointe du défenseur parti, mais pas pour un mètre).
 * On prend le partage dont le pire coût est le plus petit, puis la plus petite somme (SCRAM). Rend { id: poste }.
 */
const COLLE = { change: 2.5, autre: 2, ligne: 4 };
const arriere = r => r === 'DG' || r === 'DD';
const estNaturel = (j, r) => j.naturel === 'D' ? arriere(r) : j.naturel === r;
const estArriere = j => j.naturel === 'D' || arriere(j.naturel);
export function partager(joueurs, postes) {
  const n = joueurs.length, m = postes.length;
  const cout = joueurs.map(j => postes.map(p => Math.hypot(j.x - p.x, j.y - p.y)
    + (j.role && j.role !== p.role ? COLLE.change : 0) + (estNaturel(j, p.role) ? 0 : COLLE.autre) + (estArriere(j) !== arriere(p.role) ? COLLE.ligne : 0)));
  let mieux = null;
  const pris = new Array(m).fill(false), choix = new Array(n);
  const essayer = (i, pire, somme) => {
    if (mieux && (pire > mieux.pire + 1e-9 || (Math.abs(pire - mieux.pire) <= 1e-9 && somme >= mieux.somme - 1e-9))) return;
    if (i === n) { mieux = { pire, somme, choix: choix.slice() }; return; }
    for (let k = 0; k < m; k++) {
      if (pris[k]) continue;
      pris[k] = true; choix[i] = k;
      essayer(i + 1, Math.max(pire, cout[i][k]), somme + cout[i][k]);
      pris[k] = false;
    }
  };
  essayer(0, 0, 0);
  const R = {};
  joueurs.forEach((j, i) => { R[j.id] = postes[mieux.choix[i]]; });
  return R;
}
