/**
 * L'EXHIBITION (S78). JP : *ajouter mode exhibition pour simulation, que tu
 * peux choisir n'importe quelles équipes de toutes ères et les faire jouer
 * contre pour le fun*.
 *
 * Deux vrais clubs-saisons, n'importe lesquels des 55 saisons, alignés comme
 * le moteur aligne les adversaires de la ligue (`autoRoster`), et joués par
 * le VRAI moteur (`jouerExhibition`, js/sim.js) : un match, une série 4 de 7,
 * ou cent matchs pour lire les chances. Un match se regarde aussi en direct
 * (`diffuserMatch`, js/direct.js), comme ceux de la saison.
 *
 * TROIS ÉCRANS (JP, 30 déc. 2026, sur maquette : « Oui, l'hybride » ; docs/refonte-v46-un-match.md), sur le cadre des menus
 * (js/cadre.js) : les deux clubs et ce qu'on joue ; tous les clubs d'une année ; le résultat. ‹ revient d'un écran.
 *
 * RIEN NE TOUCHE À LA PARTIE. Les joueurs sont des copies (`copieDeJoueur`),
 * le hasard a sa propre graine et le moteur rend intact le fil de la saison
 * en cours. Seule l'affiche se retient (localStorage), pour la rejouer.
 *
 * Le module ne sait rien du jeu : `ctx` (js/game.js) lui passe les saisons,
 * le chargeur de shards et les fonctions d'affichage.
 */
import { autoRoster, jouerExhibition, copieDeJoueur, nouvelleGraine, periodeDe, tirsTotal } from './sim.js';
import { diffuserMatch } from './direct.js';
import { actionsDisponibles } from './actions.js';
import { cadre, eq, imageDesClubs, page, peindre } from './cadre.js';
import { clubsGarnis, lireLeClub, motDesCotes } from './cotes-sur-100.js';
import { codeDuClub } from './franchises.js';
import { couleurVive } from './logos.js';
import { coupDEnvoi } from './mouvement.js';
import { NOM_PERIODE } from './recit.js';
import { pct3 as pct, varsEquipe, auHasard, points as pts, pluriel, nomCourt, cap, phraseDeClubs } from './util.js';

const CLE = 'cap82_exhibition';
const C = cadre('exh');
/* Toi d'abord, comme partout : tu reçois (A, au moteur). Eux visitent. */
const QUI = { loc: 'Toi', vis: 'Eux' }, enFace = k => (k === 'loc' ? 'vis' : 'loc');
/* Ce qu'on joue : son mot au choix, et ce que le bouton du résultat dit pour le refaire. */
const JEUX = { match: ['Un match', 'Rejouer le match'], serie: ['Série 4 de 7', 'Rejouer la série'], fois: ['100 fois', 'Encore 100 fois'] };
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE) || 'null'); } catch { return null; } };
const ecrire = v => { try { localStorage.setItem(CLE, JSON.stringify(v)); } catch { /* stockage fermé : rien à retenir */ } };

let ctx = null, el = null;
let choix = { vis: null, loc: null };   // { saison, club }
let pas = 'clubs';                        // l'écran : 'clubs', 'choix', 'resultat'
let coteVu = 'loc';                       // au choix d'un club, lequel des deux
let quoi = 'match';                       // ce que « Au jeu » joue
let resultat = null;
let occupe = false;
const CLUBS = new Map(), LUS = new Map();   // saison -> [codes] assez garnis pour s'aligner ; « saison|code » -> ses cotes sur 100

/* Un club s'aligne s'il a de quoi remplir l'alignement : douze avants, six défenseurs, deux gardiens (comme la ligue). */
async function clubsDe(saison) {
  if (!CLUBS.has(saison)) CLUBS.set(saison, clubsGarnis(await ctx.shard(saison), ctx.nom, [12, 6, 2]));
  return CLUBS.get(saison);
}
async function cotesDe({ saison, club }) {
  const cle = `${saison}|${club}`;
  if (!LUS.has(cle)) LUS.set(cle, lireLeClub(await ctx.shard(saison), club).cotes);
  return LUS.get(cle);
}
const pareil = (a, b) => !!(a && b && a.saison === b.saison && a.club === b.club);

/* LE HASARD D'UN CÔTÉ : une saison, puis un de ses clubs — jamais la même affiche des deux côtés. */
async function tirer(cote) {
  for (let k = 0; k < 8; k++) {
    const saison = auHasard(ctx.saisons), club = auHasard(await clubsDe(saison)), c = { saison, club };
    if (club && !pareil(c, choix[enFace(cote)])) { choix[cote] = c; return; }
  }
}
/* Le club voisin, dans la même année ; il saute celui d'en face. */
async function voisin(cote, sens) {
  const { saison, club } = choix[cote], codes = await clubsDe(saison);
  let j = codes.indexOf(club);
  do j = (j + sens + codes.length) % codes.length; while (codes.length > 1 && pareil({ saison, club: codes[j] }, choix[enFace(cote)]));
  choix[cote] = { saison, club: codes[j] };
}
/* Une autre année : la même franchise, sous le nom qu'elle portait ; sinon le premier club de l'année. */
async function allerA(cote, saison) {
  const codes = await clubsDe(saison), sien = codeDuClub(choix[cote].club, saison);
  choix[cote] = { saison, club: codes.includes(sien) ? sien : codes[0] };
  if (pareil(choix.vis, choix.loc)) await voisin(cote, 1);
}

/*
 * LE FACE-À-FACE (JP, 30 déc. 2026, sur maquette) : ce que les deux clubs ont vraiment fait cette saison-là, et qui surveiller.
 * Un échangé compte pour sa part de matchs avec CE club (`gc`). Pas de fiche du club : un gardien de moins de dix matchs
 * n'est pas aux données, et ses victoires manqueraient.
 */
function saisonDuClub(pool) {
  const part = p => (p.gc ?? p.gp) / p.gp;
  const patineurs = pool.filter(p => p.p !== 'G').sort((a, b) => pts(b) - pts(a));
  const gardiens = pool.filter(p => p.p === 'G' && p.sv).sort((a, b) => (b.gc ?? b.gp) - (a.gc ?? a.gp));
  const matchs = Math.max(...patineurs.map(p => p.gc ?? p.gp));
  const parMatch = cle => patineurs.reduce((n, p) => n + (p[cle] || 0) * part(p), 0) / matchs;
  const tirs = gardiens.reduce((n, p) => n + p.sa * part(p), 0);
  return {
    vedettes: [...patineurs.slice(0, 3), gardiens[0]].filter(Boolean),
    chiffres: [parMatch('g'), patineurs.filter(p => p.g >= 30).length, tirs ? gardiens.reduce((n, p) => n + p.sv * p.sa * part(p), 0) / tirs : 0, parMatch('pim')],
  };
}
const undecimal = x => x.toFixed(1).replace('.', ',');
/* Une ligne : son nom, sa façon de s'écrire, et le plancher de sa barre (de ,850 à ,950, un pourcentage d'arrêts se compare). */
const LIGNES = [['Buts par match', undecimal, 0], ['Buteurs de 30 et plus', String, 0], ["% d'arrêts", x => (x ? pct(x) : '–'), 0.85], ['Min. de punition', undecimal, 0]];
function faceAFace(camps) {
  const esc = ctx.esc;
  const [v, l] = camps.map(c => saisonDuClub(c.joueurs));
  const barre = (x, y, bas) => { const max = bas ? 0.95 : Math.max(x, y); return `<i class="${x > y ? 'mene' : ''}" style="--part:${max > bas ? Math.round(100 * Math.min(1, Math.max(0, x - bas) / (max - bas))) : 0}%"></i>`; };
  const joueur = (p, c) => (p ? `<div class="exh-vedette" style="--ton:${c.vif}"><span class="exh-visage">${ctx.mug(p)}</span><span><b>${esc(nomCourt(p.n))}</b><small>${p.p === 'G' ? `${pct(p.sv)} en ${pluriel(p.gp, 'match')}` : `${p.g} B, ${p.a} A, ${pts(p)} pts`}</small></span></div>` : '<div></div>');
  return `<section class="exh-duel" aria-label="Le face-à-face">
    <h3>Leur vraie saison</h3>
    <ul>${LIGNES.map(([mot, dire, bas], k) => { const x = v.chiffres[k], y = l.chiffres[k]; return `<li><b>${dire(x)}</b>${barre(x, y, bas)}<span>${mot}</span>${barre(y, x, bas)}<b>${dire(y)}</b></li>`; }).join('')}</ul>
    <h3>À surveiller</h3>
    <div class="exh-vedettes">${[0, 1, 2, 3].map(k => joueur(v.vedettes[k], camps[0]) + joueur(l.vedettes[k], camps[1])).join('')}</div>
  </section>`;
}

/* L'alignement du club, bâti comme la ligue bâtit ses adversaires, sur des COPIES de ses joueurs. */
async function club(cote) {
  const { saison, club: code } = choix[cote];
  const e = await ctx.shard(saison);
  return { nom: `${code} ${saison}`, tag: code, saison, roster: autoRoster((e.byTeam[code] || []).map(copieDeJoueur)) };
}

function fermerExhibition() {
  if (el) el.remove();
  el = null;
  document.body.classList.remove('exh-ouverte');
}

export async function ouvrirExhibition(c) {
  ctx = c;
  const memo = lire();
  const valide = x => x && ctx.saisons.includes(x.saison) && typeof x.club === 'string';
  choix = { vis: valide(memo && memo.vis) ? memo.vis : null, loc: valide(memo && memo.loc) ? memo.loc : null };
  resultat = null; pas = 'clubs'; quoi = 'match';
  if (!el) {
    el = document.createElement('div');
    el.id = 'exhibitionModal';
    el.className = 'exh cd';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Un match simulé');
    document.body.appendChild(el);
  }
  document.body.classList.add('exh-ouverte');
  // Une première visite part d'une affiche tirée au hasard : on joue tout de suite.
  if (!choix.vis) await tirer('vis');
  if (!choix.loc) await tirer('loc');
  await dessiner();
}

function fermer() {
  fermerExhibition();
  if (ctx && ctx.onFerme) ctx.onFerme();
}

/* ------------------------------------------------------------------ */
/* L'écran                                                              */
/* ------------------------------------------------------------------ */
const court = t => ctx.nom(t).split(/ (?:de |des |du |d')/)[0];

/* Les deux clubs, ce qu'on joue, et dessous leur vraie saison. */
async function ecranDesClubs() {
  await actionsDisponibles();
  const camp = async k => ({ joueurs: (await ctx.shard(choix[k].saison)).byTeam[choix[k].club] || [], vif: couleurVive(choix[k].club, choix[k].saison) });
  const camps = [await camp('loc'), await camp('vis')];
  const cotes = await Promise.all(['loc', 'vis'].map(async k => {
    const { club, saison } = choix[k], c = await cotesDe(choix[k]);
    return { k, qui: QUI[k], nom: court(club), ecu: ctx.logo(club, 38, saison), ov: c.ov, dit: `${QUI[k]}, ${motDesCotes(c)}`, band: ctx.band(club, saison), saison };
  }));
  return C.tete({ retour: 'fermer', dit: 'Retour au menu', titre: 'Un match', sous: 'Simulé', aide: { geste: 'regles', dit: 'Les règles' } })
    + `<div class="cd-corps">${page(imageDesClubs(camps), C.clubs(cotes, ctx.saisons) + C.rangee(Object.entries(JEUX).map(([v, [mot]]) => ['quoi', v, mot, v === quoi]), 'Ce qu\'on joue'), faceAFace(camps))}</div>`
    + C.pied(C.bouton('hasard', 'Au hasard'), C.bouton('jouer', 'Au jeu', { plein: true }));
}

/* Tous les clubs d'une année, chacun sa cote ; un toucher prend et revient. */
async function ecranDuChoix() {
  const { club, saison } = choix[coteVu];
  const L = await Promise.all((await clubsDe(saison)).map(async t => ({ v: t, nom: court(t), ov: (await cotesDe({ saison, club: t })).ov, ecu: ctx.logo(t, 40, saison), ici: t === club, pris: pareil({ saison, club: t }, choix[enFace(coteVu)]) })));
  return C.tete({ retour: 'recule', dit: 'Revenir', titre: QUI[coteVu] === 'Toi' ? 'Ton club' : 'Leur club', sous: 'Simulé' })
    + `<div class="cd-corps" style="${eq(ctx.band(club, saison))}"><div class="cd-lecture">${C.epoque(coteVu, QUI[coteVu], saison, ctx.saisons)}${C.grille(coteVu, L, `Les clubs de ${saison}`)}</div></div>`
    + C.pied(C.bouton('de', 'Un club au hasard'));
}

function ecranDuResultat() {
  const encore = C.bouton('jouer', JEUX[quoi][1], { plein: quoi !== 'match' || !resultat.feuille });
  return C.tete({ retour: 'recule', dit: 'Changer de clubs', titre: JEUX[quoi][0], sous: 'Simulé' })
    + `<div class="cd-corps"><div class="cd-lecture exh-resultat" aria-live="polite">${rendreResultat()}</div></div>`
    + C.pied(encore, quoi === 'match' && resultat.feuille ? C.bouton('regarder', 'Regarder le match', { plein: true }) : '');
}

async function dessiner() {
  if (!el) return;
  const html = await ({ clubs: ecranDesClubs, choix: ecranDuChoix, resultat: ecranDuResultat })[pas]();
  if (!el) return;
  peindre(el, pas, html);
  el.querySelectorAll('[data-exh]').forEach(b => { b.onclick = () => toucher(b.dataset); });
  el.querySelectorAll('[data-saison]').forEach(s => { s.onchange = () => toucher({ exh: 'saut', cote: s.dataset.saison, v: s.value }); });
}

/* Un geste à la fois : une saison peut se charger entre deux touchers. */
async function toucher({ exh: g, cote: k, v, n }) {
  if (occupe) return;
  if (g === 'fermer') { fermer(); return; }
  if (g === 'regles') { ctx.regles(); return; }
  if (g === 'regarder') { regarder(); return; }
  occupe = true;
  el.classList.add('occupe');
  try {
    if (g === 'recule') pas = 'clubs';
    else if (g === 'choisir') { coteVu = k; pas = 'choix'; }
    else if (g === 'prendre') { choix[k] = { saison: choix[k].saison, club: v }; pas = 'clubs'; }
    else if (g === 'voisin') await voisin(k, Number(v));
    else if (g === 'annee') { const S = ctx.saisons, i = S.indexOf(choix[k].saison) + Number(v); if (S[i]) await allerA(k, S[i]); }
    else if (g === 'saut') await allerA(k, v);
    else if (g === 'hasard') { await tirer('loc'); await tirer('vis'); }
    else if (g === 'de') { await tirer(coteVu); pas = 'clubs'; }
    else if (g === 'quoi') quoi = v;
    else if (g === 'boite') resultat.ouverte = resultat.ouverte === Number(n) ? null : Number(n);
    else if (g === 'jouer') await jouer();
    ecrire({ vis: choix.vis, loc: choix.loc });
    await dessiner();
  } finally {
    occupe = false;
    if (el) el.classList.remove('occupe');
  }
}

async function jouer() {
  try {
    const [loc, vis] = await Promise.all([club('loc'), club('vis')]);
    await new Promise(r => setTimeout(r, 30));   // un souffle : la page montre qu'elle travaille
    const graine = nouvelleGraine();
    resultat = { quoi, graine, ...jouerExhibition([loc, vis], graine, quoi, 100), ouverte: null };
  } catch {
    resultat = { quoi: 'erreur', mot: 'Impossible de charger une de ces saisons. Réessaie.' };
  }
  pas = 'resultat';
}

/* ------------------------------------------------------------------ */
/* Le résultat                                                          */
/* ------------------------------------------------------------------ */
const nomEq = t => `${court(t.tag)} ${t.season.slice(2, 4)}-${t.season.slice(5, 7)}`;
const temps = instant => {
  const per = periodeDe(instant);
  const t = instant - (per - 1) * 20;
  const mm = Math.floor(t), ss = Math.floor((t - mm) * 60);
  return `${mm}:${String(ss).padStart(2, '0')}`;
};

/*
 * AUX TIRS DE BARRAGE (24 déc. 2026) : le moteur ajoute au gagnant un but sans marqueur, comme à la LNH. L'écran disait « en
 * prolongation », et le but manquait à la liste. Il se dit : une colonne, une ligne, et il ne compte pas contre le gardien.
 */
const commentFini = f => (f.fusillade ? ' aux tirs de barrage' : f.prolongation ? ' en prolongation' : '');
const butsContre = (f, cote) => { const autre = cote === 'A' ? 'B' : 'A'; return (autre === 'A' ? f.gfA : f.gfB) - (f.fusillade && f.fusillade.gagnant === autre ? 1 : 0); };

/* Le tableau du pointage : les visiteurs (B) en haut, les locaux (A) en bas, par période. */
function tableau(f, A, B) {
  const esc = ctx.esc;
  const pers = f.prolongation ? [1, 2, 3, 4] : [1, 2, 3];
  const buts = cote => pers.map(p => f.buts.filter(b => b.cote === cote && periodeDe(b.instant) === p).length);
  const rang = (cote, t) => {
    const bb = buts(cote);
    return `<tr><th scope="row">${ctx.logo(t.tag, 20, t)} ${esc(nomEq(t))}</th>${bb.map(x => `<td>${x}</td>`).join('')}${f.fusillade ? `<td>${f.fusillade.gagnant === cote ? 1 : 0}</td>` : ''}<td class="exh-tot">${cote === 'A' ? f.gfA : f.gfB}</td><td class="exh-tirs">${tirsTotal(f, cote)}</td></tr>`;
  };
  return `<table class="exh-tableau">
    <thead><tr><th></th>${pers.map(p => `<th>${p === 4 ? 'P' : p}</th>`).join('')}${f.fusillade ? '<th>TB</th>' : ''}<th>T</th><th class="exh-tirs">Tirs</th></tr></thead>
    <tbody>${rang('B', B)}${rang('A', A)}</tbody>
  </table>`;
}

/* Les buts, période par période, avec le pointage qui monte. */
function buts(f, A, B) {
  const esc = ctx.esc;
  const tb = f.fusillade, barrage = !tb ? '' : `<div class="exh-per">Tirs de barrage</div><p class="exh-aide">${esc(cap(phraseDeClubs("{le V} l'{V:emporte|emportent}", { V: court((tb.gagnant === 'A' ? A : B).tag) })))} ${tb[tb.gagnant]} à ${tb[tb.gagnant === 'A' ? 'B' : 'A']}.</p>`;
  if (!f.buts.length) return '<p class="exh-vide">Aucun but. Les deux gardiens ont tout arrêté.</p>' + barrage;
  let a = 0, b = 0;
  const lignes = f.buts.slice().sort((x, y) => x.instant - y.instant).map(g => {
    if (g.cote === 'A') a++; else b++;
    const t = g.cote === 'A' ? A : B;
    const passes = (g.passeurs || []).map(p => esc(nomCourt(p.n))).join(', ');
    const genre = g.an ? ' <span class="exh-an">AN</span>' : g.dn ? ' <span class="exh-an">DN</span>' : '';
    return { per: periodeDe(g.instant), html: `<li class="but-eq" style="${varsEquipe(ctx.band(t.tag, t))}"><span class="exh-t">${temps(g.instant)}</span>${ctx.logo(t.tag, 18, t)}
      <span class="exh-but"><b>${esc(nomCourt(g.marqueur.n))}</b>${passes ? ` <small>(${passes})</small>` : ' <small>(sans aide)</small>'}${genre}</span>
      <span class="exh-pt">${b}-${a}</span></li>` };
  });
  return [1, 2, 3, 4].map(p => {
    const l = lignes.filter(x => x.per === p);
    return l.length ? `<div class="exh-per">${NOM_PERIODE[p]}</div><ul class="exh-buts">${l.map(x => x.html).join('')}</ul>` : '';
  }).join('') + barrage;
}

/* Les deux gardiens : arrêts sur tirs, et le pourcentage du soir. */
function gardiens(f, A, B) {
  const esc = ctx.esc;
  const un = (g, cote, t) => {
    if (!g) return '';
    const contre = tirsTotal(f, cote === 'A' ? 'B' : 'A');
    const accordes = butsContre(f, cote);
    const arrets = Math.max(0, contre - accordes);
    return `<li>${ctx.logo(t.tag, 18, t)} <b>${esc(g.n)}</b> <span>${pluriel(arrets, 'arrêt')} sur ${contre}${contre ? ` · ${pct(arrets / contre)}` : ''}</span></li>`;
  };
  return `<ul class="exh-gardiens">${un(f.gardienB, 'B', B)}${un(f.gardienA, 'A', A)}</ul>`;
}

/* Les trois étoiles : les points d'abord, un gardien qui a volé le match passe devant. */
function etoiles(f, A, B) {
  const esc = ctx.esc;
  const score = new Map();
  const ajoute = (p, x, t) => { if (!p) return; const c = score.get(p) || { p, x: 0, t, g: 0, a: 0 }; c.x += x; score.set(p, c); return c; };
  for (const g of f.buts) {
    const t = g.cote === 'A' ? A : B;
    const c = ajoute(g.marqueur, 3 + (g.gagnant ? 1 : 0), t); if (c) c.g++;
    for (const p of g.passeurs || []) { const d = ajoute(p, 2, t); if (d) d.a++; }
  }
  for (const [g, cote, t] of [[f.gardienA, 'A', A], [f.gardienB, 'B', B]]) {
    if (!g) continue;
    const contre = tirsTotal(f, cote === 'A' ? 'B' : 'A');
    const acc = butsContre(f, cote);
    const gagne = cote === 'A' ? f.gfA > f.gfB : f.gfB > f.gfA;
    const sv = contre ? (contre - acc) / contre : 0;
    const c = ajoute(g, Math.max(0, (sv - 0.9) * 60) + (gagne ? 2 : 0) + (acc === 0 ? 3 : 0), t);
    if (c) c.sv = { sv, contre, acc };
  }
  const top = [...score.values()].sort((x, y) => y.x - x.x).slice(0, 3);
  if (!top.length) return '';
  return `<ol class="exh-etoiles">${top.map((c, i) => `<li><span class="exh-etoile">${'★'.repeat(i + 1)}</span>
    <span class="exh-mug">${ctx.mug ? ctx.mug(c.p) : ''}</span>
    <span class="exh-qui"><b>${esc(c.p.n)}</b><small>${ctx.logo(c.t.tag, 14, c.t)} ${esc(nomEq(c.t))} · ${c.sv ? `${pluriel(c.sv.contre - c.sv.acc, 'arrêt')}${c.sv.acc === 0 ? ', blanchissage' : ''}` : `${c.g} B, ${c.a} A`}</small></span></li>`).join('')}</ol>`;
}

function boite(f, A, B) {
  const gagnant = f.gfA > f.gfB ? A : B;
  const esc = ctx.esc;
  return `<div class="exh-boite">
    <div class="exh-final"><span>${esc(nomEq(B))} <b>${f.gfB}</b></span><span class="exh-tiret">–</span><span><b>${f.gfA}</b> ${esc(nomEq(A))}</span></div>
    <div class="exh-mot">Final${commentFini(f)} · ${esc(phraseDeClubs('{le V} {V:gagne|gagnent}', { V: court(gagnant.tag) }))}</div>
    ${tableau(f, A, B)}
    <h4 class="exh-h">Les trois étoiles</h4>${etoiles(f, A, B)}
    <h4 class="exh-h">Les buts</h4>${buts(f, A, B)}
    <h4 class="exh-h">Les gardiens</h4>${gardiens(f, A, B)}
  </div>`;
}

function rendreResultat() {
  const r = resultat;
  const esc = ctx.esc;
  if (r.quoi === 'erreur') return `<p class="exh-vide">${esc(r.mot)}</p>`;
  const { A, B } = r;
  if (r.quoi === 'match') return boite(r.feuille, A, B);
  if (r.quoi === 'serie') {
    const gagnant = r.winner;
    const wG = gagnant === A ? r.wA : r.wB, wP = gagnant === A ? r.wB : r.wA;
    const b = ctx.band(gagnant.tag, gagnant);
    // L'état de la série après chaque match, dit par celui qui mène : « Oilers 2-1 », « Égalité 2-2 ».
    let wA = 0, wB = 0;
    const matchs = r.feuilles.map((f, i) => {
      const gA = f.gfA > f.gfB;
      if (gA) wA++; else wB++;
      const etat = wA === wB ? `Égalité ${wA}-${wB}` : wA > wB ? `${court(A.tag)} ${wA}-${wB}` : `${court(B.tag)} ${wB}-${wA}`;
      return `<li class="${r.ouverte === i ? 'ouverte' : ''}">
        <button type="button" class="exh-match" data-exh="boite" data-n="${i}" aria-expanded="${r.ouverte === i}">
          <span class="exh-no">Match ${i + 1}</span>
          <span class="exh-sc"><span class="${gA ? '' : 'gagne'}">${ctx.logo(B.tag, 16, B)} ${f.gfB}</span> – <span class="${gA ? 'gagne' : ''}">${f.gfA} ${ctx.logo(A.tag, 16, A)}</span>${f.fusillade ? ' <small>(TB)</small>' : f.prolongation ? ' <small>(P)</small>' : ''}</span>
          <span class="exh-etat">${esc(etat)}</span>
        </button>
        ${r.ouverte === i ? boite(f, A, B) : ''}
      </li>`;
    }).join('');
    return `<div class="exh-serie" style="--eq-bg:${b.bg};--eq-ink:${b.ink};--eq-stripe:${b.stripe}">
        <div class="exh-serie-tete">${ctx.logo(gagnant.tag, 40, gagnant)}<div><b>${esc(nomEq(gagnant))}</b><span>${phraseDeClubs('{V:gagne|gagnent}', { V: court(gagnant.tag) })} la série ${wG}-${wP}</span></div></div>
      </div>
      <p class="exh-aide">Touche un match pour sa feuille.</p>
      <ol class="exh-matchs">${matchs}</ol>`;
  }
  if (r.quoi === 'fois') {
    const pA = Math.round(100 * r.wA / r.n), pB = 100 - pA;
    const bA = ctx.band(A.tag, A), bB = ctx.band(B.tag, B);
    const moy = x => (x / r.n).toFixed(1).replace('.', ',');
    return `<div class="exh-fois">
      <div class="exh-fois-t">Sur ${r.n} matchs · à domicile : ${esc(court(A.tag))}</div>
      <div class="exh-barre" role="img" aria-label="${esc(nomEq(B))} ${pB} %, ${esc(nomEq(A))} ${pA} %">
        <span style="flex:${Math.max(pB, 1)};background:${bB.bg};color:${bB.ink}">${pB} %</span>
        <span style="flex:${Math.max(pA, 1)};background:${bA.bg};color:${bA.ink}">${pA} %</span>
      </div>
      <div class="exh-fois-noms">
        <span><b>${ctx.logo(B.tag, 18, B)} ${esc(nomEq(B))}</b><small>${pluriel(r.wB, 'victoire')}</small></span>
        <span><b>${esc(nomEq(A))} ${ctx.logo(A.tag, 18, A)}</b><small>${pluriel(r.wA, 'victoire')}</small></span>
      </div>
      <p class="exh-aide">Pointage moyen ${moy(r.gfB)} – ${moy(r.gfA)} · ${r.prolongations} en prolongation. Chaque match repart d'équipes reposées : c'est le moteur de la saison, sans la fatigue ni les blessures d'un calendrier.</p>
    </div>`;
  }
  return '';
}

/* REGARDER : le direct de la saison rejoue la feuille, puis on revient ici. */
function regarder() {
  const r = resultat;
  if (!r || r.quoi !== 'match' || !ctx.direct) return;
  el.style.display = 'none';
  diffuserMatch({
    feuille: r.feuille, A: r.A, B: r.B,
    titre: 'Un match, simulé',
    etat: 'Pour le fun : rien ne compte', graine: Number.parseInt(String(r.graine), 36) || 1,
    ctx: ctx.direct,
    onTermine: () => { if (el) el.style.display = ''; },
  });
  coupDEnvoi([r.A, r.B].map(T => ({ vif: ctx.band(T.tag, T).bg, ecusson: ctx.logo(T.tag, 120, T) })));
}
