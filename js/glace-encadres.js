/*
 * SUR GLACE, LES STATS DE LA TÉLÉ (JP, 22 déc. 2026 : « avoir plus de package style télé, genre pop up des trios ou de stats
 * sur la gameclock » ; le 24 : *plus visible les stats in gameplay et tous les arrêts de jeu*, puis *ça remplace le jeu, comme à la
 * télé, avec animation* ; docs/decisions.md).
 *
 *   La LIGNE, en jeu : un nom, un gros chiffre, au tableau, à la place des tirs. Elle ne reçoit aucun toucher et ne prend pas de glace.
 *   LE PLATEAU, à un arrêt : tout l'écran. La vedette du match, les deux clubs, un trio, les gardiens ; le match attend dessous.
 *
 * Tout ce qui se dit, le moteur le compte déjà ; ici, aucun dé. Les fonctions pures (le rythme, ce qui se dit, la place) se
 * rejouent en Node (`check_encadres`) ; js/sur-glace.js donne les faits et tient l'horloge du plateau.
 */
import { BLEUE } from './physique.js';
import { esc } from './util.js';

/* Le rythme, en secondes de jeu : `ecart` entre deux lignes, `max` par `tranche`, `ligne` ce qu'elle dure ; `feu`, `rappel` : le jeu écoulé depuis le but. */
export const RYTHME = { ecart: 10, tranche: 120, max: 4, ligne: 3, feu: [20, 60], rappel: 40, frais: 5 };
/* Ce que dure un écran, balayages compris, en secondes : un plateau (3,9 jusqu'au 24 déc. 2026 ; JP : *un peu plus longtemps*) ; à l'entracte, le bilan puis l'analyse. */
export const DUREES = { plateau: 6, bilan: 5.5, analyse: 9.5 };
/* À partir de combien une statistique se dit. */
const ASSEZ = { zone: 15, gardiens: 8, echecs: 3, lances: 3, arrets: 5 };
const CLUBS = ['A', 'B'];

export const nouvelleFile = () => ({ jeu: 0, fin: -RYTHME.ecart, tranche: '', vus: 0, genre: '', dits: new Set(), plateaux: {}, scene: '', actif: null, trios: null });

/* Le temps que chaque club passe avec la rondelle chez l'autre, compté par l'écran en jeu : la seule statistique que le moteur ne tient pas. */
export function compterLaZone(suivi, etat, dt) {
  const Z = suivi.zone ||= { A: 0, B: 0 };
  for (const eq of CLUBS) if (etat.rondelle.x * etat.equipes[eq].attaque > BLEUE) Z[eq] += dt;
}

/* ---------- ce qui peut se dire ---------- */
/*
 * Les faits, `f` : { etat, suivi, nom(id), quand(but), trio(eq) : le trio de la prochaine mise en jeu, ou null }. Rend les
 * candidats du plus pressé au moins pressé : { cle, genre, eq, … }.
 */
function lignesADire(F, f) {
  const M = f.etat.match, l = [], depuis = j => (j.periode === M.periode ? j.reste - M.reste : Infinity);
  for (const eq of CLUBS) {
    const T = F.trios && F.trios[eq], E = f.etat.equipes[eq], ids = T && E.lignes.F[T.k];
    if (T && T.t > 0 && F.jeu - T.t < RYTHME.frais && !E.special && ids.length === 3 && ids.every(id => patineur(f, id).surGlace)) l.push({ genre: 'trio', cle: `trio:${eq}:${T.k}`, eq, titre: `Trio de ${f.nom(centreDe(f, ids))}`, dit: 'saute sur la glace' });
  }
  const buts = M.journal.filter(j => j.qui && !j.fusillade), dernier = buts[buts.length - 1];
  if (dernier) {
    const s = patineur(f, dernier.qui), d = depuis(dernier), n = buts.filter(j => j.qui === dernier.qui).length;
    if (n >= 2 && d >= RYTHME.feu[0] && d < RYTHME.feu[1] && s.stats.tirs >= n) l.push({ genre: 'feu', cle: `feu:${s.id}:${n}`, eq: s.equipe, titre: f.nom(s.id), n, dit: `buts sur ${s.stats.tirs} tirs` });
  }
  for (const s of f.etat.patineurs) if (s.surGlace && s.stats.echecs >= ASSEZ.echecs && s.stats.echecs % ASSEZ.echecs === 0) l.push({ genre: 'echecs', cle: `echecs:${s.id}:${s.stats.echecs}`, eq: s.equipe, titre: f.nom(s.id), n: s.stats.echecs, dit: 'mises en échec' });
  for (const s of f.etat.patineurs) if (s.surGlace && s.stats.tirs >= ASSEZ.lances && s.stats.tirs % ASSEZ.lances === 0) l.push({ genre: 'lances', cle: `lances:${s.id}:${s.stats.tirs}`, eq: s.equipe, titre: f.nom(s.id), n: s.stats.tirs, dit: 'tirs ce match' });
  for (const g of f.etat.gardiens) if (!g.retire && g.arrets >= ASSEZ.arrets) l.push({ genre: 'arrets', cle: `arrets:${g.equipe}:${g.nom}:${Math.floor(g.arrets / ASSEZ.arrets)}`, eq: g.equipe, titre: f.nom(`G:${g.equipe}`), n: g.arrets, dit: g.contre ? `arrêts sur ${g.arrets + g.contre} tirs` : 'arrêts, aucun but' });
  if (dernier && depuis(dernier) >= RYTHME.rappel && F.jeu - F.fin >= RYTHME.rappel) l.push({ genre: 'rappel', cle: `rappel:${dernier.t}`, eq: dernier.equipe, titre: f.nom(dernier.qui), dit: `Dernier but, ${f.quand(dernier)}` });
  return l;
}
/* Le meilleur patineur du match jusqu'ici, un point ou trois tirs au moins ; d'un club, `eq` : son meilleur, digne ou pas. */
const vaut = p => 5 * p.stats.buts + 3 * p.stats.aides + p.stats.tirs + 0.7 * p.stats.echecs;
const meilleur = l => l.reduce((m, p) => (!m || vaut(p) > vaut(m) ? p : m), null);
export const vedetteDe = (f, eq = null) => meilleur(f.etat.patineurs.filter(p => (eq ? p.equipe === eq : p.stats.buts + p.stats.aides >= 1 || p.stats.tirs >= ASSEZ.lances)));
function plateauxPossibles(f) {
  const M = f.etat.match, S = f.suivi, l = [], face = CLUBS.map(eq => vedetteDe(f, eq).id);
  const deux = (genre, cle, titre, rangs, ids = face) => { if (rangs.some(([, a, b]) => a || b)) l.push({ genre, cle: `${genre}:${cle}`, titre, rangs, ids }); };   // tout à zéro ne dit rien
  if (f.etat.arret && f.etat.arret.genre === 'punition' && S && M.penalites.filter(p => p.avantage !== 0).length % 2) deux('an', `${S.an.A.occ}-${S.an.B.occ}`, 'Avantage numérique', [['Buts', S.an.A.buts, S.an.B.buts], ['Occasions', S.an.A.occ, S.an.B.occ]]);
  // LA VEDETTE : le meilleur patineur du match jusqu'ici, un point ou trois tirs au moins
  const v = vedetteDe(f);
  if (v) l.push({ genre: 'vedette', cle: `vedette:${v.id}:${v.stats.buts}-${v.stats.aides}`, eq: v.equipe, ids: [v.id], titre: f.nom(v.id), chiffres: [['But', v.stats.buts], ['Passe', v.stats.aides], ['Tir', v.stats.tirs], ['Mise en échec', v.stats.echecs]] });
  // LES DEUX CLUBS : ce qui se dit à défaut du reste, donc à chaque arrêt
  const echecs = eq => f.etat.patineurs.reduce((n, p) => n + (p.equipe === eq ? p.stats.echecs : 0), 0), Z = (S && S.zone) || { A: 0, B: 0 }, part = Math.round(100 * Z.A / (Z.A + Z.B || 1));
  const rangs = [['Tirs', M.tirs.A, M.tirs.B], ['Mises en échec', echecs('A'), echecs('B')], ...(Z.A + Z.B >= ASSEZ.zone ? [['Temps en zone', part, 100 - part, '%']] : []), ['Mises en jeu', M.mej.A, M.mej.B]];
  deux('clubs', rangs.map(q => q.slice(1, 3)).join(';'), 'Ce match', rangs);
  for (const eq of CLUBS) {
    const k = f.trio(eq), E = f.etat.equipes[eq], ids = k != null && k !== E.enPoste.F ? E.lignes.F[k] : [];
    if (ids.length === 3) l.push({ genre: 'trio', cle: `trio:${eq}:${k}`, eq, k, ids, titre: `Trio de ${f.nom(centreDe(f, ids))}` });
  }
  const G = eq => f.etat.gardiens.find(g => g.equipe === eq), sur = eq => { const n = G(eq).arrets + (G(eq).contre || 0); return n ? Math.round(100 * G(eq).arrets / n) : 0; };
  if (M.tirs.A + M.tirs.B >= ASSEZ.gardiens) deux('gardiens', M.tirs.A + M.tirs.B, 'Les gardiens', [['Arrêts', G('A').arrets, G('B').arrets], ['Tirs arrêtés', sur('A'), sur('B'), '%'], ['Buts accordés', G('A').contre || 0, G('B').contre || 0]], ['G:A', 'G:B']);
  return l;
}
/* L'ENTRACTE (JP, 24 déc. 2026) : le bilan de la période `n`, les deux clubs face à face, puis l'analyse (`lignes`, js/glace-analyse.js) avec la vedette. */
export function ecransDeLEntracte(f, { titre, periode, tirs, lignes }) {
  const M = f.etat.match, d = M.pointage.A - M.pointage.B, v = vedetteDe(f) || vedetteDe(f, d < 0 ? 'B' : 'A');
  return [{ genre: 'bilan', cle: `bilan:${titre}`, titre, ids: CLUBS.map(eq => vedetteDe(f, eq).id), gestes: d ? CLUBS.map(eq => ((eq === 'A') === d > 0 ? 'fete' : 'decu')) : null, rangs: [...(periode > 1 ? [['Tirs, cette période', tirs('A'), tirs('B')], ['Tirs, ce match', M.tirs.A, M.tirs.B]] : [['Tirs', M.tirs.A, M.tirs.B], ['Mises en jeu', M.mej.A, M.mej.B]]), ['Mises en échec', M.echecs.A, M.echecs.B]] },
    { genre: 'analyse', cle: `analyse:${titre}`, titre: 'L\'analyse', eq: v.equipe, ids: [v.id], lignes }];
}
/* Le plateau de cet arrêt, ou null : jamais redit, jamais le même genre deux fois de suite s'il y a autre chose ; le genre le moins vu d'abord. */
export function plateauDeLArret(F, f) {
  const l = plateauxPossibles(f).filter(c => !F.dits.has(c.cle)), n = c => (F.plateaux[c.genre] || 0) + (c.genre === F.scene ? 100 : 0);
  const q = l.reduce((m, c) => (!m || n(c) < n(m) ? c : m), null);
  if (q) { F.dits.add(q.cle); F.scene = q.genre; F.plateaux[q.genre] = (F.plateaux[q.genre] || 0) + 1; }
  return q;
}
const patineur = (f, id) => f.etat.patineurs.find(s => s.id === id);
const centreDe = (f, ids) => ids.find(id => patineur(f, id).poste === 'C') || ids[0];

/* ---------- le rythme ---------- */
/*
 * Un pas de `dt` s : ferme la ligne finie, rend celle qui peut sortir ({ duree, … }) ou null. `m` : { enJeu : la rondelle
 * vit ; permis : rien d'autre à l'écran ne l'interdit }. La choisie ne compte qu'une fois montrée (`montrer`).
 */
export function choisir(F, f, dt, { enJeu, permis }) {
  const { etat } = f, M = etat.match, A = F.actif;
  if (enJeu) F.jeu += dt;
  // les trios en poste : quand chacun a sauté sur la glace, en secondes de jeu (ceux du départ ne s'annoncent pas)
  F.trios ||= Object.fromEntries(CLUBS.map(eq => [eq, { k: etat.equipes[eq].enPoste.F, t: 0 }]));
  for (const eq of CLUBS) { const k = etat.equipes[eq].enPoste.F, T = F.trios[eq]; if (T.k !== k) { T.k = k; T.t = F.jeu; } }
  if (A) {
    A.reste -= dt;
    if (A.reste <= 0 || !permis || !enJeu) { F.actif = null; F.fin = F.jeu; }
    return null;
  }
  const tranche = `${M.periode}:${Math.floor(M.reste / RYTHME.tranche - 1e-9)}`;
  if (tranche !== F.tranche) { F.tranche = tranche; F.vus = 0; }
  if (!enJeu || !permis || F.vus >= RYTHME.max || F.jeu - F.fin < RYTHME.ecart) return null;
  const q = lignesADire(F, f).find(c => !F.dits.has(c.cle) && c.genre !== F.genre);
  return q ? { ...q, duree: RYTHME.ligne } : null;
}
export function montrer(F, q) { F.actif = { ...q, reste: q.duree }; F.vus++; F.genre = q.genre; F.dits.add(q.cle); }

/* ---------- la ligne ---------- */
export const seTouchent = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const BORD = 8, HAUT = { tirs: 35, plat: 44 };
/*
 * Où elle se pose, en px : { x, y, h, max, dedans }. Debout, DANS le tableau, à la place des tirs : elle ne prend pas de glace de
 * plus, un joueur qui passe ne la chasse pas. Couché, à droite du tableau, si la place est libre.
 */
export function placeDe({ w, h, tableau: T }) {
  if (w > h) return { x: T.x1 + 4, y: T.y0, h: HAUT.plat, max: w - T.x1 - 4 - BORD, dedans: false };
  return { x: T.x0, y: T.y1 - HAUT.tirs, h: HAUT.tirs, max: T.x1 - T.x0, dedans: true };
}
/* La poser : bâtie, mesurée, puis montrée si elle tient et ne touche rien de `obstacles`. Rend son rectangle, ou null. `d` : { bg(eq), ink(eq), ecusson(eq) }. */
export function poserLaLigne(n, q, d, P, obstacles) {
  n.style.cssText = `--eq:${d.bg(q.eq)};--eq-ink:${d.ink(q.eq)};left:${P.x}px;top:${P.y}px;height:${P.h}px;max-width:${P.max}px;${P.dedans ? `width:${P.max}px` : ''}`;
  n.innerHTML = ligne(q, d);
  n.hidden = false;
  const b = n.getBoundingClientRect(), r = { x0: b.left, y0: b.top, x1: b.right, y1: b.bottom };
  const deborde = n.scrollWidth > n.clientWidth + 1 || [...n.querySelectorAll('b')].some(x => x.scrollWidth > x.clientWidth + 1);
  if (!deborde && (P.dedans || !obstacles.some(o => seTouchent(r, o)))) return r;
  n.hidden = true;
  return null;
}
const ecu = (d, eq) => `<span class="sg-enc-ecu">${d.ecusson(eq) ? `<img src="${esc(d.ecusson(eq))}" alt="">` : ''}</span>`;
export const ligne = (q, d) => `${ecu(d, q.eq)}<span class="sg-enc-dit"><b>${esc(q.titre)}</b><i>${esc(q.dit)}</i></span>${q.n ? `<strong>${q.n}</strong>` : ''}`;

/* ---------- le plateau ---------- */
/*
 * TOUT L'ÉCRAN, comme quand la télé quitte la glace (JP, 24 déc. 2026 : *mettre les joueurs dans les animations* ; *plus belles, modernes,
 * très comme à la télé*) : le fond aux couleurs du club, des lames de lumière qui glissent, l'écusson géant ; les joueurs du match qui
 * arrivent en patinant (`data-heros`, js/glace-heros.js) ; puis ce qui se dit, un morceau après l'autre (`--i`, le rang d'entrée ; les
 * mouvements sont dans style.css) et ses chiffres qui montent (`data-n`). `d` : { bg, ink, ecusson, points(eq), quand, visage(id), cote(id),
 * nom(id), stats(id), gaucher(id) }. `[data-photo]` : où js/glace-tele.js pose la photo d'action.
 */
export const fondDeClub = (bg, ecusson, c = '') => `<i class="sg-pl-fond ${c}" style="--eq:${bg}">${ecusson ? `<img src="${esc(ecusson)}" alt="">` : ''}<u></u><u></u><u></u></i>`;
const heros = (id, eq, geste, rang, miroir) => `<canvas class="sg-pl-heros" data-heros data-eq="${eq}" data-geste="${geste}" data-rang="${rang}"${miroir ? ' data-miroir' : ''}${id.startsWith('G:') ? ' data-gardien' : ''}></canvas>`;
const chiffre = (n, u = '') => (typeof n === 'number' ? `<span data-n="${n}">${n}</span>${u}` : `${esc(n)}${u}`);
const pluriel = (m, n) => (n > 1 ? m.replace(/^(\S+)/, '$1s') : m);
export function plateau(q, d) {
  const fond = (eq, c) => fondDeClub(d.bg(eq), d.ecusson(eq), c), tete = `<h3><span>${esc(d.quand)}</span><b><i>${esc(q.titre)}</i></b></h3>`, une = c => `<div class="sg-pl ${c}" style="--eq:${d.bg(q.eq)};--eq-ink:${d.ink(q.eq)}">${fond(q.eq)}`;
  const photo = id => `<span class="sg-pl-photo" data-photo="${esc(id)}">${d.visage(id)}</span>`, but = id => (d.buts(id) ? 'fete' : 'repos');
  if (q.genre === 'vedette') return `${une('vedette')}${photo(q.ids[0])}<div class="sg-pl-scene">${heros(q.ids[0], q.eq, but(q.ids[0]), 0, d.gaucher(q.ids[0]))}</div>${tete}
    <div class="sg-pl-tuiles">${q.chiffres.map(([m, n], i) => `<span style="--i:${i}"><b>${chiffre(n)}</b><i>${esc(pluriel(m, n))}</i></span>`).join('')}</div></div>`;
  if (q.genre === 'trio') return `${une('trio')}${tete}<div class="sg-pl-scene">${[1, 0, 2].map((i, k) => heros(q.ids[i], q.eq, 'repos', k, d.gaucher(q.ids[i]))).join('')}</div>
    <div class="sg-pl-trio">${q.ids.map((id, i) => `<span style="--i:${i}">${photo(id)}<span><b>${esc(d.nom(id))}</b><i>${esc(d.stats(id))}</i></span><em>${chiffre(d.cote(id))}<i>Jeu</i></em></span>`).join('')}</div></div>`;
  if (q.genre === 'analyse') return `${une('analyse')}${tete}<div class="sg-pl-scene">${heros(q.ids[0], q.eq, but(q.ids[0]), 0, d.gaucher(q.ids[0]))}<span class="sg-pl-nom">${esc(d.nom(q.ids[0]))}</span></div>
    <div class="sg-pl-lignes">${q.lignes.map((l, i) => `<p style="--i:${i};--eq:${l.eq ? d.bg(l.eq) : 'var(--fond-3)'};--eq-ink:${l.eq ? d.ink(l.eq) : 'var(--blanc)'}"><b>${esc(l.gros)}</b><span>${esc(l.dit).replace(/ ([:;!?])/g, '\u00a0$1')}</span></p>`).join('')}</div></div>`;
  return `<div class="sg-pl deux${q.ids ? '' : ' seul'}" style="--eq:var(--noir);--a:${d.bg('A')};--b:${d.bg('B')}">${fond('A', 'a')}${fond('B', 'b')}
    ${q.ids ? `<div class="sg-pl-scene">${q.ids.map((id, k) => `<span>${heros(id, CLUBS[k], q.gestes ? q.gestes[k] : q.genre === 'gardiens' ? 'arret' : 'repos', k * (q.genre === 'gardiens' ? 5 : 1), k === 1)}<em class="sg-pl-nom">${esc(d.nom(id))}</em></span>`).join('')}</div>` : ''}
    <p class="sg-pl-score">${CLUBS.map(eq => `<span style="--eq-ink:${d.ink(eq)}">${ecu(d, eq)}<b${d.points(eq) > 9 ? ' class="dix"' : ''}>${d.points(eq)}</b></span>`).join('')}</p>${tete}${rangees(q.rangs)}${q.apres || ''}</div>`;
}
const nombre = v => (typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.')) || 0);   // « 100,0 % » bat « 57,1 % »
const rangees = l => `<div class="sg-pl-rangs">${l.map(([m, a, b, u = ''], i) => `<div${typeof a === 'number' ? '' : ' class="mots"'} style="--i:${i}"><b${nombre(a) > nombre(b) ? ' class="mieux"' : ''}>${chiffre(a, u)}</b><span>${esc(m)}</span><b${nombre(b) > nombre(a) ? ' class="mieux"' : ''}>${chiffre(b, u)}</b>${typeof a === 'number' && typeof b === 'number' ? `<i class="sg-pl-barre">${[a, b].map((n, k) => `<i style="--eq:var(--${k ? 'b' : 'a'});--part:${a + b ? n / (a + b) : 0}"></i>`).join('')}</i>` : ''}</div>`).join('')}</div>`;
