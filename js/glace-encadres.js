/*
 * SUR GLACE, LES ENCADRÉS DE LA TÉLÉ (JP, 22 déc. 2026 : « avoir plus de package style télé, genre pop up des trios ou de stats
 * sur la gameclock ou en bas » ; « choisis à ma place » ; docs/decisions.md, la planche docs/captures/glace-tele/encadres.png).
 *
 *   La LIGNE, en jeu : une phrase courte collée au tableau. Le GROS, à l'arrêt : un trio et ses visages, ou deux clubs comparés,
 *   parti avant que la rondelle tombe.
 *
 * Un seul à la fois, et seulement si sa place est libre : ni joueur, ni rondelle, ni bouton, ni pouce. Il n'allonge aucun
 * arrêt et ne reçoit aucun toucher. Tout ce qu'il dit, le moteur le compte déjà ; ici, aucun dé. Les fonctions pures (le
 * rythme, ce qui se dit, la place) se rejouent en Node (`check_encadres`) ; js/sur-glace.js donne les faits et les places prises.
 */
import { MEJ } from './physique.js';
import { esc } from './util.js';

/* Le rythme, en secondes. `ecart` : de jeu entre deux ; `max` de chaque forme par `tranche` de jeu ; `gros` : le moins et le
   plus qu'il dure ; `avant` : il part au moins ça avant la chute ; `feu`, `rappel` : le jeu écoulé depuis le but. */
export const RYTHME = { ecart: 15, tranche: 120, max: 2, ligne: 3, gros: [1.6, 3], avant: 0.2, feu: [20, 60], rappel: 40, frais: 5 };
/* À partir de combien une statistique se dit. */
const ASSEZ = { gardiens: 8, tirs: 4, echecs: 3, arrets: 10 };
const CLUBS = ['A', 'B'];
const rang = n => `${n}${n === 1 ? 're' : 'e'}`;

export const nouvelleFile = () => ({ jeu: 0, fin: -RYTHME.ecart, tranche: '', vus: { ligne: 0, gros: 0 }, genre: '', dits: new Set(), actif: null, trios: null });

/* ---------- ce qui peut se dire ---------- */
/*
 * Les faits, `f` : { etat, suivi, nom(id), quand(but), trio(eq) : le trio de la prochaine mise en jeu, ou null }. Rend les
 * candidats du plus pressé au moins pressé : { cle, genre, eq, … }.
 */
export function lignesADire(F, f) {
  const M = f.etat.match, l = [], depuis = j => (j.periode === M.periode ? j.reste - M.reste : Infinity);
  for (const eq of CLUBS) {
    const T = F.trios && F.trios[eq], E = f.etat.equipes[eq], ids = T && E.lignes.F[T.k];
    if (T && T.t > 0 && F.jeu - T.t < RYTHME.frais && !E.special && ids.length === 3 && ids.every(id => patineur(f, id).surGlace)) l.push({ genre: 'trio', cle: `trio:${eq}:${T.k}`, eq, mot: `Trio de <b>${esc(f.nom(centreDe(f, ids)))}</b>` });
  }
  const buts = M.journal.filter(j => j.qui && !j.fusillade), dernier = buts[buts.length - 1];
  if (dernier) {
    const s = patineur(f, dernier.qui), d = depuis(dernier), n = buts.filter(j => j.qui === dernier.qui).length;
    if (n >= 2 && d >= RYTHME.feu[0] && d < RYTHME.feu[1] && s.stats.tirs >= n) l.push({ genre: 'feu', cle: `feu:${s.id}:${n}`, eq: s.equipe, mot: `<b>${esc(f.nom(s.id))}</b> : ${n} buts sur ${s.stats.tirs} tirs` });
  }
  for (const s of f.etat.patineurs) if (s.surGlace && s.stats.echecs >= ASSEZ.echecs && s.stats.echecs % ASSEZ.echecs === 0) l.push({ genre: 'echecs', cle: `echecs:${s.id}:${s.stats.echecs}`, eq: s.equipe, mot: `<b>${esc(f.nom(s.id))}</b> : ${s.stats.echecs} mises en échec` });
  for (const g of f.etat.gardiens) if (!g.retire && !g.contre && g.arrets >= ASSEZ.arrets) l.push({ genre: 'arrets', cle: `arrets:${g.equipe}:${g.nom}:${Math.floor(g.arrets / ASSEZ.arrets)}`, eq: g.equipe, mot: `<b>${esc(f.nom(`G:${g.equipe}`))}</b> : ${g.arrets} arrêts, aucun but` });
  if (dernier && depuis(dernier) >= RYTHME.rappel && F.jeu - F.fin >= RYTHME.rappel) l.push({ genre: 'rappel', cle: `rappel:${dernier.t}`, eq: dernier.equipe, mot: `Dernier but : <b>${esc(f.nom(dernier.qui))}</b>, ${esc(f.quand(dernier))}` });
  return l;
}
export function grosADire(F, f) {
  const M = f.etat.match, S = f.suivi, l = [], deux = (genre, cle, titre, rangs) => { if (rangs.some(([, a, b]) => a || b)) l.push({ genre, cle: `${genre}:${cle}`, titre, rangs }); };   // tout à zéro ne dit rien
  const genre = f.etat.arret ? f.etat.arret.genre : '', punis = eq => M.penalites.filter(p => p.equipe === eq && p.avantage !== 0).length;
  if (genre === 'punition' && S && punis('A') !== punis('B')) deux('an', `${S.an.A.occ}-${S.an.B.occ}`, 'Avantage numérique', [['Buts', S.an.A.buts, S.an.B.buts], ['Occasions', S.an.A.occ, S.an.B.occ]]);
  if (genre === 'periode' && S && S.tirs.length) {
    const n = S.tirs.length, T = S.tirs[n - 1], av = S.tirs[n - 2] || (n === 1 ? { A: 0, B: 0 } : null);
    if (T && av) deux('periode', n, n > 3 ? 'Prolongation' : `${rang(n)} période`, [['Tirs', T.A - av.A, T.B - av.B], ...(n > 1 ? [['Tirs, le match', T.A, T.B]] : [])]);
  }
  for (const eq of CLUBS) {
    const k = f.trio(eq), E = f.etat.equipes[eq], ids = k != null && k !== E.enPoste.F ? E.lignes.F[k] : [];
    if (ids.length === 3) l.push({ genre: 'trio', cle: `trio:${eq}:${k}`, eq, k, ids, titre: `Trio de ${f.nom(centreDe(f, ids))}` });
  }
  const G = eq => f.etat.gardiens.find(g => g.equipe === eq);
  if (M.tirs.A + M.tirs.B >= ASSEZ.gardiens) deux('gardiens', M.tirs.A + M.tirs.B, 'Les gardiens', [['Arrêts', G('A').arrets, G('B').arrets], ['Buts accordés', G('A').contre || 0, G('B').contre || 0]]);
  if (M.tirs.A + M.tirs.B >= ASSEZ.tirs) deux('tirs', M.tirs.A + M.tirs.B, 'Ce match', [['Tirs', M.tirs.A, M.tirs.B], ['Mises en jeu', M.mej.A, M.mej.B]]);
  return l;
}
const patineur = (f, id) => f.etat.patineurs.find(s => s.id === id);
const centreDe = (f, ids) => ids.find(id => patineur(f, id).poste === 'C') || ids[0];

/* ---------- le rythme ---------- */
/*
 * Un pas de `dt` s : ferme l'encadré fini, rend celui qui peut sortir ({ forme, duree, … }) ou null. `m` : { enJeu : la
 * rondelle vit ; permis : rien d'autre à l'écran ne l'interdit }. Le choisi ne compte qu'une fois montré (`montrer`).
 */
export function choisir(F, f, dt, { enJeu, permis }) {
  const { etat } = f, M = etat.match, A = F.actif;
  if (enJeu) F.jeu += dt;
  // les trios en poste : quand chacun a sauté sur la glace, en secondes de jeu (ceux du départ ne s'annoncent pas)
  F.trios ||= Object.fromEntries(CLUBS.map(eq => [eq, { k: etat.equipes[eq].enPoste.F, t: 0 }]));
  for (const eq of CLUBS) { const k = etat.equipes[eq].enPoste.F, T = F.trios[eq]; if (T.k !== k) { T.k = k; T.t = F.jeu; } }
  if (A) {
    A.reste -= dt;
    // le trio annoncé n'est plus celui qui vient (tu en as choisi un autre) : il se ferme plutôt que de mentir
    const menti = A.forme === 'gros' && A.genre === 'trio' && (etat.arret ? f.trio(A.eq) : etat.equipes[A.eq].enPoste.F) !== A.k;
    if (A.reste <= 0 || !permis || menti || (A.forme === 'ligne') !== enJeu) fermer(F);
    return null;
  }
  const tranche = `${M.periode}:${Math.floor(M.reste / RYTHME.tranche - 1e-9)}`;
  if (tranche !== F.tranche) { F.tranche = tranche; F.vus = { ligne: 0, gros: 0 }; }
  const forme = enJeu ? 'ligne' : etat.arret && etat.arret.genre !== 'but' ? 'gros' : null;
  if (!forme || !permis || F.vus[forme] >= RYTHME.max || F.jeu - F.fin < RYTHME.ecart) return null;
  const duree = forme === 'ligne' ? RYTHME.ligne : Math.min(RYTHME.gros[1], etat.arret.reste + MEJ.chute - RYTHME.avant);
  if (forme === 'gros' && duree < RYTHME.gros[0]) return null;
  const q = (forme === 'ligne' ? lignesADire : grosADire)(F, f).find(c => c.genre !== F.genre && !F.dits.has(c.cle));
  return q ? { ...q, forme, duree } : null;
}
export function montrer(F, q) { F.actif = { ...q, reste: q.duree }; F.vus[q.forme]++; F.genre = q.genre; F.dits.add(q.cle); }
export function fermer(F) { if (F.actif) { F.actif = null; F.fin = F.jeu; } }

/* ---------- la place ---------- */
export const seTouchent = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const BORD = 8, HAUT = { ligne: 26, plat: 44, gros: 104 }, LARGE = { une: 240, deux: 182, mots: 180 };
/*
 * Où il se pose, en px : { x, y, h, max, plat, auManche }, ou null s'il n'y a pas de place. `e` : { w, h, tableau, manche :
 * le centre de l'anneau du pouce, uneMain, ronds : les boutons, leur vraie position }. Couché, à droite du tableau ;
 * debout, la ligne dessous, le gros en bas : à droite du manche, ou à sa place quand les ronds sont là.
 */
export function placeDe(forme, e) {
  const T = e.tableau;
  if (e.w > e.h) return { x: T.x1 + 4, y: T.y0, h: HAUT.plat, max: e.w - T.x1 - 4 - BORD, plat: true };
  if (forme === 'ligne') return { x: T.x0, y: T.y1 + 2, h: HAUT.ligne, max: e.w - T.x0 - BORD };
  const y = Math.min(e.manche.y - 48, e.h - HAUT.gros - BORD);
  if (e.uneMain) { const x = e.manche.x + 58, max = Math.min(LARGE.une, e.w - BORD - x); return max < 140 ? null : { x, y, h: HAUT.gros, max }; }
  const aDroite = e.ronds.filter(r => r.y0 < y + HAUT.gros + BORD && r.y1 > y - BORD).map(r => r.x0);
  const max = Math.min(LARGE.deux, Math.min(e.w, ...aDroite) - 2 * BORD);
  return max < 140 ? null : { x: BORD, y, h: HAUT.gros, max, auManche: true };
}

/*
 * Le poser : bâti, mesuré, puis montré s'il tient et ne touche rien ; sinon la version sans visages, sinon rien. `fixes` : les
 * rectangles qui ne bougent pas (boutons, tableau, barre du nom, radar), `mobiles` : joueurs, gardiens, rondelle. Rend son
 * rectangle, ou null.
 */
export function poserLEncadre(n, q, d, P, fixes, mobiles) {
  const ici = () => { const r = n.getBoundingClientRect(); return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }; };
  const deborde = () => n.scrollWidth > n.clientWidth + 1 || [...n.querySelectorAll('b, p, h4 > span')].some(x => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline');
  n.className = `sg-encadre ${q.forme}${P.plat ? ' plat' : ''}`;
  n.style.cssText = `--eq:${d.bg(q.eq)};--eq-ink:${d.ink(q.eq)};left:${P.x}px;top:${P.y}px;height:${P.h}px;max-width:${P.max}px;${q.forme === 'ligne' || P.plat ? '' : `width:${P.max}px`}`;
  n.hidden = false;
  for (const mots of q.ids ? [false, true] : [false]) {
    n.innerHTML = encadre(q, d, { plat: P.plat, mots });
    const r = ici();
    if (!deborde() && ![...fixes, ...mobiles].some(o => seTouchent(r, o))) return r;
  }
  n.hidden = true;
  return null;
}

/* ---------- le dessin ---------- */
/* `d` : { bg(eq), ink(eq), ecusson(eq), visage(id), cote(id) : la cote Jeu, nom(id) }. `mots` : sans visages, deux lignes de noms. */
export function encadre(q, d, { plat = false, mots = false } = {}) {
  const ec = eq => `<span class="sg-enc-ecu">${d.ecusson(eq) ? `<img src="${esc(d.ecusson(eq))}" alt="">` : ''}</span>`;
  if (q.forme === 'ligne') return `${ec(q.eq)}<span>${q.mot}</span>`;
  if (q.ids) {
    const un = id => `<span class="sg-enc-j">${d.visage(id)}<span><b>${esc(d.nom(id))}</b><i>Jeu ${d.cote(id)}</i></span></span>`;
    const corps = mots ? `<p>${q.ids.map(id => esc(d.nom(id))).join(', ')}</p>` : `<div class="sg-enc-trio">${q.ids.map(un).join('')}</div>`;
    return plat ? `${ec(q.eq)}${mots ? `<span>${esc(q.titre)}</span>` : corps}` : `<h4>${ec(q.eq)}<span>${esc(q.titre)}</span></h4>${corps}`;
  }
  const rangs = `<div class="sg-enc-rangs">${q.rangs.map(([m, a, b]) => `<span><b${a > b ? ' class="mieux"' : ''}>${a}</b><span>${esc(m)}</span><b${b > a ? ' class="mieux"' : ''}>${b}</b></span>`).join('')}</div>`;
  return plat ? `${ec('A')}${rangs}${ec('B')}` : `<h4 class="deux">${ec('A')}<span>${esc(q.titre)}</span>${ec('B')}</h4>${rangs}`;
}
