/*
 * SUR GLACE, LES STATS DE LA TÉLÉ (JP, 22 déc. 2026 : « avoir plus de package style télé, genre pop up des trios ou de stats
 * sur la gameclock » ; le 24 : *plus visible les stats in gameplay et tous les arrêts de jeu*, puis *ça remplace le jeu, comme à la
 * télé, avec animation* ; docs/decisions.md).
 *
 *   La LIGNE, en jeu : un nom, un gros chiffre, au tableau, à la place des tirs. Elle ne reçoit aucun toucher et ne prend pas de glace.
 *   LE PLATEAU, à un arrêt : une bande au bas, par-dessus la glace (JP, 25 déc. 2026 : *des visuels plus simples, qu'on voit la glace en
 *   dessous*). Une seule chose à la fois : la vedette, une stat des deux clubs, un trio, un gardien ; le match attend.
 *
 * Tout ce qui se dit, le moteur le compte déjà ; ici, aucun dé. Les fonctions pures (le rythme, ce qui se dit, la place) se
 * rejouent en Node (`check_encadres`) ; js/sur-glace.js donne les faits et tient l'horloge du plateau.
 */
import { BLEUE } from './physique.js';
import { esc, deNom } from './util.js';

/* Le rythme, en secondes de jeu : `ecart` entre deux lignes, `max` par `tranche`, `ligne` ce qu'elle dure ; `feu`, `rappel` : le jeu écoulé depuis le but. */
export const RYTHME = { ecart: 10, tranche: 120, max: 4, ligne: 3, feu: [20, 60], rappel: 40, frais: 5 };
/* Ce que dure un plateau, en secondes (3,9 jusqu'au 24 déc. 2026 ; JP : *un peu plus longtemps*). */
export const DUREE_PLATEAU = 6;
/* À partir de combien une statistique se dit. */
const ASSEZ = { zone: 15, echecs: 3, lances: 3, arrets: 5, gardien: 3 };
const CLUBS = ['A', 'B'];

export const nouvelleFile = () => ({ jeu: 0, fin: -RYTHME.ecart, tranche: '', vus: 0, genre: '', dits: new Set(), presentes: false, plateaux: {}, scene: '', actif: null, trios: null });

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
    if (T && T.t > 0 && F.jeu - T.t < RYTHME.frais && !E.special && ids.length === 3 && ids.every(id => patineur(f, id).surGlace)) l.push({ genre: 'trio', cle: `trio:${eq}:${T.k}`, eq, titre: `Trio ${deNom(f.nom(centreDe(f, ids)))}`, dit: 'saute sur la glace' });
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
const ecart = ([, a, b]) => Math.abs(a - b) / (a + b);
/*
 * CETTE ANNÉE-LÀ (JP, 25 déc. 2026 : *comparer fiches des équipes cette année là, stats des joueurs*) : la vraie fiche des deux clubs
 * (data/fiches.json), leurs deux meneurs, leurs deux gardiens. `f.annee` : { fiche(eq), saison(id) : le joueur de sa saison }, ou absent.
 */
/* 49-20-11 ; la quatrième colonne, les défaites en prolongation, depuis 1999 ; plus de nulles depuis 2005. */
export const enFiche = ([v, d, n, p], saison) => [v, d, ...(n || saison < '2005' ? [n] : []), ...(saison >= '1999' ? [p] : [])].join('-');
const rangDe = n => (n === 1 ? '1er' : `${n}e`), virgule = (x, k) => Number(x).toFixed(k).replace('.', ',');
const SAISON = { F: [['Matchs', p => p.gp], ['Buts', p => p.g], ['Passes', p => p.a], ['Points', p => p.pt]], G: [['Victoires', p => p.w], ['Moyenne', p => p.ga != null && virgule(p.ga, 2)], ['% d\'arrêts', p => p.sv && virgule(100 * p.sv, 1)], ['Blanchissages', p => p.so]] };
const rangsDe = (l, a, b) => l.map(([mot, de]) => [de(a), mot, de(b)]).filter(([x, , y]) => x != null && x !== false && y != null && y !== false);
/* La saison d'un joueur en une ligne, ou rien. */
export const enSaison = p => (!p ? '' : p.pt != null ? `${mots('But', p.g)} · ${mots('Passe', p.a)} · ${mots('Point', p.pt)}` : p.w != null ? [mots('Victoire', p.w), p.ga != null && `moyenne ${virgule(p.ga, 2)}`].filter(Boolean).join(' · ') : '');
function deCetteAnnee(f) {
  const Y = f.annee, l = [], [a, b] = CLUBS.map(eq => Y.fiche(eq));
  if (a && b) l.push({ genre: 'fiche', cle: 'fiche', rangs: [[enFiche(a.l, a.saison), 'Fiche', enFiche(b.l, b.saison)], [a.l[4], 'Points', b.l[4]], [a.l[5], 'Buts pour', b.l[5]], [a.l[6], 'Buts contre', b.l[6]], [rangDe(a.l[7]), 'Rang', rangDe(b.l[7])]] });
  const m = CLUBS.map(eq => f.etat.patineurs.filter(s => s.equipe === eq && Y.saison(s.id)?.pt != null).reduce((x, s) => (!x || Y.saison(s.id).pt > Y.saison(x.id).pt ? s : x), null)), g = CLUBS.map(eq => Y.saison(`G:${eq}`));
  if (m[0] && m[1]) l.push({ genre: 'meneurs', cle: 'meneurs', ids: m.map(s => s.id), rangs: rangsDe(SAISON.F, ...m.map(s => Y.saison(s.id))) });
  if (g[0] && g[1] && rangsDe(SAISON.G, ...g).length > 1) l.push({ genre: 'masques', cle: `masques:${g[0].id}:${g[1].id}`, ids: CLUBS.map(eq => `G:${eq}`), rangs: rangsDe(SAISON.G, ...g) });
  return l;
}
function plateauxPossibles(f) {
  const M = f.etat.match, S = f.suivi, l = f.annee ? deCetteAnnee(f) : [];
  /* Une bande par stat, la plus parlante d'abord : l'écart entre les deux clubs, sur leur total ; tout à zéro ne dit rien. */
  const deux = (genre, rangs) => { for (const [mot, a, b, u] of rangs.filter(([, a, b]) => a || b).sort((x, y) => ecart(y) - ecart(x))) l.push({ genre, cle: `${genre}:${mot}:${a}-${b}`, mot, a, b, u }); };
  if (f.etat.arret && f.etat.arret.genre === 'punition' && S && M.penalites.filter(p => p.avantage !== 0).length % 2) deux('an', [['Avantages numériques', S.an.A.occ, S.an.B.occ]]);
  // LA VEDETTE : le meilleur patineur du match jusqu'ici, un point ou trois tirs au moins
  const v = vedetteDe(f);
  if (v) l.push({ genre: 'vedette', cle: `vedette:${v.id}:${v.stats.buts}-${v.stats.aides}`, eq: v.equipe, ids: [v.id], chiffres: [['But', v.stats.buts], ['Passe', v.stats.aides], ['Tir', v.stats.tirs], ['Mise en échec', v.stats.echecs]] });
  // LES DEUX CLUBS : ce qui se dit à défaut du reste, donc à chaque arrêt
  const echecs = eq => f.etat.patineurs.reduce((n, p) => n + (p.equipe === eq ? p.stats.echecs : 0), 0), Z = (S && S.zone) || { A: 0, B: 0 }, part = Math.round(100 * Z.A / (Z.A + Z.B || 1));
  deux('clubs', [['Tirs', M.tirs.A, M.tirs.B], ['Mises en échec', echecs('A'), echecs('B')], ...(Z.A + Z.B >= ASSEZ.zone ? [['Temps en zone', part, 100 - part, '\u00a0%']] : []), ['Mises en jeu', M.mej.A, M.mej.B]]);
  for (const eq of CLUBS) {
    const k = f.trio(eq), E = f.etat.equipes[eq], ids = k != null && k !== E.enPoste.F ? E.lignes.F[k] : [];
    if (ids.length === 3) l.push({ genre: 'trio', cle: `trio:${eq}:${k}`, eq, k, ids });
  }
  // LE GARDIEN qui en arrête la plus grande part, dès `ASSEZ.gardien` arrêts : la mitaine siffle plus d'arrêts de jeu (26 déc. 2026), les clubs revenaient deux fois de suite
  const garde = g => g.arrets / (g.arrets + (g.contre || 0) || 1), g = f.etat.gardiens.reduce((m, x) => (garde(x) > garde(m) ? x : m));
  if (g.arrets >= ASSEZ.gardien) l.push({ genre: 'gardiens', cle: `gardiens:${g.equipe}:${g.arrets}`, eq: g.equipe, ids: [`G:${g.equipe}`], chiffres: [['Arrêt', g.arrets], ['But contre', g.contre || 0]] });
  return l;
}
/*
 * LE PREMIER ARRÊT DE JEU (JP, 25 déc. 2026 : *alignement des deux équipes et joueurs à surveiller au premier arrêt de jeu* ; puis
 * *alignement de toute l'équipe*) : un club à la fois, ses trios, ses duos de défense et son gardien ; puis le meneur de chaque club, sa
 * vraie saison. Une fois par match ; null ensuite.
 */
const RANG = { AG: 0, C: 1, AD: 2 };
export function premierArret(F, f) {
  if (F.presentes) return null;
  F.presentes = true;
  const nom = f.nom, unites = l => [...new Set(l.map(s => s.ligne))].sort((x, y) => x - y).map(k => l.filter(s => s.ligne === k).sort((x, y) => (RANG[x.poste] ?? 0) - (RANG[y.poste] ?? 0)).map(s => nom(s.id)));
  const l = CLUBS.map(eq => { const siens = f.etat.patineurs.filter(s => s.equipe === eq); return { genre: 'equipe', cle: `equipe:${eq}`, eq, trios: unites(siens.filter(s => s.poste !== 'D')), duos: unites(siens.filter(s => s.poste === 'D')), gardien: nom(`G:${eq}`) }; });
  const m = f.annee ? deCetteAnnee(f).find(q => q.genre === 'meneurs') : null;
  if (m) { l.push({ ...m, titre: 'À surveiller' }); F.dits.add(m.cle); F.plateaux.meneurs = 1; F.scene = 'meneurs'; }
  return l;
}
/* Le plateau de cet arrêt, ou null : jamais redit, jamais le même genre deux fois de suite s'il y a autre chose ; le genre le moins vu d'abord, puis la stat la moins vue. */
export function plateauDeLArret(F, f) {
  const l = plateauxPossibles(f).filter(c => !F.dits.has(c.cle)), n = c => (F.plateaux[c.genre] || 0) + (c.genre === F.scene ? 100 : 0) + 0.01 * (F.plateaux[c.mot] || 0);
  const q = l.reduce((m, c) => (!m || n(c) < n(m) ? c : m), null);
  if (q) { F.dits.add(q.cle); F.scene = q.genre; for (const k of [q.genre, q.mot]) F.plateaux[k] = (F.plateaux[k] || 0) + 1; }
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
 * LA BANDE DE LA TÉLÉ, la même au but, à la reprise et à un arrêt (JP, 25 déc. 2026 : *face du joueur, nom, plus clean* ; docs/decisions.md) :
 * la photo, un mot en petit, le nom en gros sur la couleur du club, une ligne dessous, sa saison. `visage` et `dit` sont déjà en HTML. Rien
 * d'autre. Devant l'aréna (js/glace-arene.js), le visage est en grand au-dessus : la bande n'en a pas.
 */
const face = html => (html ? `<span class="sg-photo">${html}</span>` : '');
export const bande = ({ bg, ink, visage = '', petit = '', gros, dit, saison = null }) => `<div class="sg-bande" style="--eq:${bg};--eq-ink:${ink}">${face(visage)}<div><h3>${petit ? `<small>${esc(petit)}</small>` : ''}${esc(gros)}</h3>${dit ? `<p>${dit}</p>` : ''}${saison && saison.dit ? `<p class="sg-son-an"><i>${esc(saison.an)}</i> ${esc(saison.dit)}</p>` : ''}</div></div>`;
/* « Wayne Gretzky » : le prénom en petit, le reste en gros. */
export const parNom = nom => { const [petit, ...gros] = nom.split(' '); return gros.length ? { petit, gros: gros.join(' ') } : { gros: petit }; };
const mots = (m, n) => `${n} ${n > 1 ? m.replace(/^(\S+)/, '$1s') : m}`.toLowerCase();
/* `d` : { bg(eq), ink(eq), ecusson(eq), nom(id) : au complet, an(eq) : « 1984-85 », saison(id) : { an, dit } }. */
export function plateau(q, d) {
  if (q.mot) { const n = eq => `<b style="--eq:${d.bg(eq)};--eq-ink:${d.ink(eq)}">${q[eq.toLowerCase()]}${q.u || ''}</b>`; return `<div class="sg-stat-tele">${ecu(d, 'A')}${n('A')}<span>${esc(q.mot)}</span>${n('B')}${ecu(d, 'B')}</div>`; }
  if (q.rangs) return `<div class="sg-annee">${q.titre ? `<p>${esc(q.titre)}</p>` : ''}<header>${CLUBS.map((eq, i) => `<h3 style="--eq:${d.bg(eq)};--eq-ink:${d.ink(eq)}">${ecu(d, eq)}<span>${q.ids ? esc(parNom(d.nom(q.ids[i])).gros) : ''}<small>${esc(d.an(eq))}</small></span></h3>`).join('')}</header>
    <table>${q.rangs.map(([a, mot, b]) => `<tr><td>${esc(String(a))}</td><th>${esc(mot)}</th><td>${esc(String(b))}</td></tr>`).join('')}</table></div>`;
  const club = { bg: d.bg(q.eq), ink: d.ink(q.eq) };
  if (q.genre === 'equipe') {
    const rang = (l, i) => `<p${i ? '' : ' class="sg-tete"'}>${l.map(n => `<span>${esc(n)}</span>`).join('')}</p>`;
    return `<div class="sg-annee sg-equipe"><h3 style="--eq:${club.bg};--eq-ink:${club.ink}">${ecu(d, q.eq)}<span>Alignement<small>${esc(d.an(q.eq))}</small></span></h3>${q.trios.map(rang).join('')}${q.duos.map(rang).join('')}<p class="sg-tete"><small>Gardien</small> <span>${esc(q.gardien)}</span></p></div>`;
  }
  if (q.genre === 'trio') return `<div class="sg-trio-tele" style="--eq:${club.bg};--eq-ink:${club.ink}">${q.ids.map(id => `<span><b>${esc(parNom(d.nom(id)).gros)}</b></span>`).join('')}</div>`;
  return bande({ ...club, saison: d.saison(q.ids[0]), ...parNom(d.nom(q.ids[0])), dit: q.chiffres.filter(([, n]) => n).slice(0, 3).map(([m, n]) => mots(m, n)).join(' · ') });
}
/* L'ENTRACTE (JP, 24 déc. 2026 : *animation entre les périodes avec courte analyse du match*) : ses phrases (js/glace-analyse.js), toutes les
   stats si on les demande, le bouton de la suite. */
export const entracte = ({ titre, lignes, stats, suite }) => `<div class="sg-mitemps"><h3>${esc(titre)}</h3>
  ${lignes.map((l, i) => `<p style="--i:${i}"><b>${esc(l.gros)}</b><span>${esc(l.dit).replace(/ ([:;!?])/g, '\u00a0$1')}</span></p>`).join('')}
  <table>${stats}</table><button type="button" class="sg-vers-stats" aria-pressed="false">Toutes les stats</button>
  <button type="button" class="btn go" data-rideau>▶ ${esc(suite)}</button></div>`;
