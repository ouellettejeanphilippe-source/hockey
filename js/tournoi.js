/**
 * LE TOURNOI SUR TABLE — la mini-saison et les séries du mode bonus.
 *
 * JP : *viser un modèle à la blood bowl, mais plus rapide, surtout pour genre
 * les séries, ou faire mini saisons et séries qqchose de même là*.
 *
 * Six clubs, cinq matchs de saison (tout le monde une fois), les quatre
 * premiers en séries, demi-finale et finale à match unique. Sept matchs sur
 * table, et c'est fini. C'est l'échelle d'une ligue de Blood Bowl, pas d'une
 * saison de 82 : un tournoi se joue dans une soirée, et c'est le but.
 *
 * UN SEUL JEU DE RÈGLES POUR TOUT LE MONDE. Les matchs que tu ne joues pas —
 * les deux autres qui se disputent la même journée — passent par le MÊME
 * moteur de plateau (`jouerMatchAuto`), joués à vide sous la même graine.
 * Personne n'est résolu par une formule à part, donc le classement veut dire
 * quelque chose : les six clubs jouent au même jeu que toi.
 *
 * L'écran réutilise la coquille `#hubModal` de `js/saison.js` (en-tête, carte,
 * actions, onglets, volet) : c'est le même poste de directeur général, et un
 * joueur qui a déjà vu l'écran de saison n'a rien à réapprendre.
 */

import { equipeDeTable, jouerMatchAuto, gagnantDuMatch, PERIODES, PERIODES_ECLAIR, TOURS_PAR_PERIODE, toursDuFormat, FIL_ABSENCE, HABILETES, alignementSans, habileteGagnee, habileteDe, statsDeTable } from './table.js';
import { getPlayerKey, SLOTS } from './sim.js';
import { avecArticle, deNom, cap, esc, hommeEclaireur, nomCourt, pct3, phraseDeClubs } from './util.js';
import { ouvrirTable } from './plateau.js';
import { inscrireHub, retirerHub, signalerVue } from './coquille.js';

export const CLUBS = 6;              // toi et cinq vrais clubs
const EN_SERIES = 4;

/**
 * Le calendrier d'un tournoi à six : le cercle de Berger, cinq journées, trois
 * matchs par journée, chacun contre chacun une fois. Ta formation est
 * toujours l'indice 0, donc elle joue chaque journée.
 */
function calendrierRondRobin(n) {
  const idx = [...Array(n).keys()];
  const journees = [];
  for (let j = 0; j < n - 1; j++) {
    const matchs = [];
    for (let k = 0; k < n / 2; k++) matchs.push([idx[k], idx[n - 1 - k]]);
    journees.push(matchs);
    // On fixe le premier et on fait tourner les autres : le cercle de Berger.
    idx.splice(1, 0, idx.pop());
  }
  return journees;
}

/** La fiche vierge d'un club au classement. */
const ficheVierge = () => ({ V: 0, D: 0, BP: 0, BC: 0, PTS: 0, PJ: 0 });

/**
 * Joue tout le tournoi SAUF tes matchs, qui restent à jouer sur table. Rend
 * la structure ; l'écran la révèle journée par journée.
 */
export function nouveauTournoi(clubs, graine, periodes = PERIODES, tours = null, { avecFil = true, passifs = 'relais' } = {}) {
  const journees = calendrierRondRobin(clubs.length).map((matchs, j) =>
    matchs.map(([a, b], k) => ({ a, b, j, k, graine: `${graine}-j${j}-${k}`, r: null })));
  return {
    clubs, graine, journees,
    // Complet ou Éclair, fixé au tirage : les six clubs jouent tous au même format.
    periodes: periodes === PERIODES_ECLAIR ? PERIODES_ECLAIR : PERIODES,
    // La longueur d'une période, fixée au tirage comme le format (JP, 22 déc. 2026 : *24 tours* en Éclair) : un tournoi
    // commencé à quatorze finit à quatorze, et ses matchs passés se rejouent pareil.
    tours: tours || toursDuFormat(periodes === PERIODES_ECLAIR ? PERIODES_ECLAIR : PERIODES),
    fiches: clubs.map(ficheVierge),
    jour: 0,
    series: null,
    champion: null,
    /*
     * LE FIL (V38 ; JP, 19 déc. 2026 : *Habileté, blessure, etc*). Ce qui survit d'un match à l'autre, par CLÉ de
     * joueur (la sauvegarde ne porte pas d'objets) : les matchs qu'il reste à un blessé, les morts, et l'habileté
     * gagnée par le joueur du match. Il avance après chaque match, dans l'ordre du calendrier (`appliquerFil`).
     */
    fil: { blesses: new Map(), morts: new Set(), gagnees: new Map(), pris: [], choix: new Map() },
    /*
     * UN TOURNOI COMMENCÉ AVANT LE FIL SE FINIT SANS LUI (22 déc. 2026, comme les 14 tours d'avant les 24). Ses matchs
     * joués à vide se rejouent pareil (une blessure du fil changerait un alignement, donc un pointage : 0-1 devenait
     * 1-1) ; et jusqu'à la fin, ni dé du fil, ni absents, ni choix entre deux matchs. `check_longueur`.
     */
    avecFil: !!avecFil,
    // Les passifs des joueurs (js/passifs.js ; 1er janv. 2027) : de même, un tournoi commencé avant eux se finit sans eux.
    passifs,
  };
}

/* ======================================================================
   UNE RÉCOMPENSE PARMI TROIS (JP, 21 déc. 2026, sur carte : *Une récompense parmi trois*)
   ======================================================================
   Après chaque match du tournoi, un club prend UNE chose : la 2e habileté de son meilleur du match (gagné ou perdu :
   JP, *Oui, ton meilleur du match*), guérir un blessé (jamais un mort), ou le meilleur réserviste du club qu'il vient
   d'affronter, que ce club perd (JP, *du club que tu viens d'affronter*). Ça remplace la 2e habileté d'office du fil.

   Rien ne se mute : le fil garde les récompenses prises (`F.pris`, dans l'ordre), et l'alignement d'un club se
   reconstruit à partir d'elles (`rosterDe`). La reprise rejoue donc tout à l'identique : les clubs de l'ordinateur
   choisissent par une règle fixe (`regleDeLOrdinateur`), sans dé, et ton choix se garde en une lettre (`F.choix`).
   ====================================================================== */

/** La valeur d'un patineur au plateau : la somme de ses cinq nombres (ce qui sert à dire « le meilleur »). */
const valeurDe = p => { const s = statsDeTable(p); return s.PA + s.MA + s.TI + s.DE + s.FO; };
const groupeDe = p => (p.p === 'D' ? 'D' : 'F');
const RESERVES = SLOTS.map((s, i) => (s.scratch ? i : -1)).filter(i => i >= 0);
const placesPour = p => RESERVES.filter(i => SLOTS[i].group === groupeDe(p) || SLOTS[i].group === 'ANY');
const titulaire = i => !SLOTS[i].scratch && SLOTS[i].group !== 'G' && SLOTS[i].unit <= 1;

/** L'alignement d'un club tel que le tournoi l'a fait : ses réservistes partis, ceux venus d'ailleurs. */
export function rosterDe(T, i) {
  const r = { ...T.clubs[i].roster };
  for (const x of T.fil.pris) {
    if (x.quoi !== 'reserviste') continue;
    if (x.de === i) for (const [s, p] of Object.entries(r)) if (p && getPlayerKey(p) === x.k) delete r[s];
    if (x.club === i) r[x.place] = x.p;
  }
  return r;
}

const estMort = (T, p) => T.fil.morts.has(getPlayerKey(p));
const estBlesse = (T, p) => (T.fil.blesses.get(getPlayerKey(p)) || 0) > 0;

/** Le meilleur d'un club dans ce match (deux par but, un par passe ; à défaut, le plus de mises en échec), parmi ceux que `ok` garde. */
function meilleurDuMatch(r, cote, ok) {
  const f = r[cote];
  const pts = (f.marqueurs || []).filter(x => x.p && x.p.p !== 'G' && ok(x.p)).map(x => ({ p: x.p, v: 2 * x.buts + x.passes }));
  if (pts.length) return pts.sort((a, b) => b.v - a.v || valeurDe(b.p) - valeurDe(a.p))[0].p;
  const ph = (f.physique || []).filter(x => x.p && x.p.p !== 'G' && ok(x.p)).sort((a, b) => b.echecs - a.echecs || valeurDe(b.p) - valeurDe(a.p))[0];
  return ph ? ph.p : null;
}

/**
 * Les trois cartes d'un club après ce match. Chacune est une offre précise (qui, quoi) ou `null` avec sa raison :
 * une carte sans objet s'éteint et dit pourquoi.
 */
function offresApres(T, i, mt) {
  const F = T.fil, cote = mt.a === i ? 'A' : 'B', adv = mt.a === i ? mt.b : mt.a;
  const roster = rosterDe(T, i);
  const miens = Object.values(roster).filter(Boolean);
  // ★ La 2e habileté : ton meilleur du match qui peut encore en gagner une.
  const peut = p => !estMort(T, p) && !F.gagnees.has(getPlayerKey(p)) && !!habileteGagnee(p) && miens.includes(p);
  const star = meilleurDuMatch(mt.r, cote, peut);
  const habilete = star ? { quoi: 'habilete', p: star, h: habileteGagnee(star) } : null;
  // ✚ Guérir : le meilleur de tes blessés. Un mort ne se guérit pas (JP, Q3).
  const blesses = miens.filter(p => estBlesse(T, p) && !estMort(T, p)).sort((a, b) => valeurDe(b) - valeurDe(a));
  const guerir = blesses.length ? { quoi: 'guerir', p: blesses[0] } : null;
  // ⇄ Le réserviste : le meilleur réserviste en santé du club d'en face, s'il a une place chez toi (libre, ou celle
  // d'un réserviste plus faible, qui s'en va).
  const rAdv = rosterDe(T, adv);
  // Un joueur passé d'un club à l'autre dans CE match ne repart pas aussitôt.
  const cle = cleDe(T, mt), venus = new Set(F.pris.filter(x => x.cle === cle && x.quoi === 'reserviste').map(x => x.k));
  const sien = RESERVES.map(s => rAdv[s]).filter(p => p && !estMort(T, p) && !estBlesse(T, p) && !venus.has(getPlayerKey(p))).sort((a, b) => valeurDe(b) - valeurDe(a));
  let reserviste = null, raisonR = sien.length ? 'Ton banc est plein de joueurs meilleurs.' : `${T.clubs[adv].nom} n'a personne en santé au banc.`;
  for (const p of sien) {
    const libre = placesPour(p).find(s => !roster[s]);
    if (libre != null) { reserviste = { quoi: 'reserviste', p, de: adv, place: libre, remplace: null }; break; }
    const faible = placesPour(p).filter(s => roster[s]).sort((a, b) => valeurDe(roster[a]) - valeurDe(roster[b]))[0];
    if (faible != null && valeurDe(p) > valeurDe(roster[faible])) { reserviste = { quoi: 'reserviste', p, de: adv, place: faible, remplace: roster[faible] }; break; }
  }
  return {
    habilete, raisonH: habilete ? '' : 'Personne de ton match ne peut gagner une 2e habileté.',
    guerir, raisonG: guerir ? '' : 'Personne à guérir.',
    reserviste, raisonR: reserviste ? '' : raisonR,
    nombre: [habilete, guerir, reserviste].filter(Boolean).length,
  };
}

/** Prend une offre : le fil la garde, et l'alignement suit. */
function prendre(T, i, offre, cle) {
  if (!offre) return;
  const F = T.fil, k = getPlayerKey(offre.p);
  if (offre.quoi === 'habilete') F.gagnees.set(k, offre.h);
  if (offre.quoi === 'guerir') F.blesses.delete(k);
  F.pris.push({ club: i, cle, quoi: offre.quoi, k, p: offre.p, h: offre.h || null, de: offre.de ?? null, place: offre.place ?? null, remplace: offre.remplace ? getPlayerKey(offre.remplace) : null });
}

/*
 * LA RÈGLE DE L'ORDINATEUR, FIXE ET SANS DÉ (la maquette V38, acceptée par JP le 21 déc.) : guérir un titulaire blessé
 * (un des deux premiers trios, une des deux premières paires) ; sinon la 2e habileté ; sinon le réserviste, s'il est
 * meilleur ; sinon rien. Une règle qu'on peut lire est une règle qu'on peut battre.
 */
export function regleDeLOrdinateur(T, i, o) {
  const roster = rosterDe(T, i);
  if (o.guerir) {
    const s = Object.keys(roster).find(x => roster[x] === o.guerir.p);
    if (s != null && titulaire(+s)) return o.guerir;
  }
  return o.habilete || o.reserviste || null;
}

/** La clé d'un match (le suffixe de sa graine) : la sauvegarde et le fil la partagent. */
const cleDe = (T, mt) => String(mt.graine).slice(String(T.graine).length + 1);

/** Ton choix en attente : ton dernier match joué, sans choix, quand il te reste un match à jouer. */
export function choixEnAttente(T, moi = 0) {
  if (T.champion != null || !T.avecFil) return null;
  const miens = tousLesMatchs(T).filter(mt => mt.a === moi || mt.b === moi);
  const prochain = miens.find(mt => !mt.r && mt.a != null);
  if (!prochain) return null;
  const dernier = miens.filter(mt => mt.r).pop();
  if (!dernier || T.fil.choix.has(cleDe(T, dernier))) return null;
  const o = offresApres(T, moi, dernier);
  if (!o.nombre) { T.fil.choix.set(cleDe(T, dernier), '0'); return null; }
  return { mt: dernier, cle: cleDe(T, dernier), offres: o };
}

/** Tu prends une carte ('habilete', 'guerir', 'reserviste'). */
export function choisir(T, quoi, moi = 0) {
  const a = choixEnAttente(T, moi);
  if (!a || !a.offres[quoi]) return false;
  prendre(T, moi, a.offres[quoi], a.cle);
  T.fil.choix.set(a.cle, quoi);
  return true;
}

/**
 * Une équipe de plateau à partir d'un club du tournoi, avec son fil : ses absents (blessés et morts) remplacés par
 * le joueur suivant du banc (`alignementSans`), ses habiletés gagnées, et la liste des absents que l'écran nomme.
 */
export function surTable(T, i, cote) {
  const club = T.clubs[i], F = T.fil, roster = rosterDe(T, i);
  const absent = p => F.morts.has(getPlayerKey(p)) || (F.blesses.get(getPlayerKey(p)) || 0) > 0;
  const joueurs = Object.values(roster).filter(Boolean);
  const gagnees = new Map(joueurs.filter(p => F.gagnees.has(getPlayerKey(p))).map(p => [p, F.gagnees.get(getPlayerKey(p))]));
  const absents = joueurs.filter(absent).map(p => ({ p, mort: F.morts.has(getPlayerKey(p)), revient: F.blesses.get(getPlayerKey(p)) || 0 }));
  return equipeDeTable(club.nom, club.tag, alignementSans(roster, absent), cote, { gagnees, absents });
}

/*
 * LE FIL AVANCE APRÈS CHAQUE MATCH (V38). Les deux clubs qui viennent de jouer purgent une absence ; puis ce que le
 * match a cassé (un blessé rate le match suivant, un mort quitte le tournoi) ; puis chaque club de l'ordinateur prend
 * sa récompense (la 2e habileté ne vient plus d'office : JP, 21 déc. 2026). Toi, tu choisis entre deux matchs
 * (`choisir`). Les six clubs vivent les mêmes règles (JP : *Oui, mêmes règles*).
 */
function appliquerFil(T, mt, moi = 0) {
  if (!T.avecFil) return;
  const F = T.fil;
  for (const i of [mt.a, mt.b]) for (const p of Object.values(rosterDe(T, i))) {
    if (!p) continue;
    const k = getPlayerKey(p), n = F.blesses.get(k) || 0;
    if (n > 0) F.blesses.set(k, n - 1);
  }
  for (const x of mt.r.casse || []) {
    if (!x.p) continue;
    const k = getPlayerKey(x.p);
    if (x.mort) { F.morts.add(k); F.blesses.delete(k); } else if (!F.morts.has(k)) F.blesses.set(k, FIL_ABSENCE);
  }
  for (const i of [mt.a, mt.b]) if (i !== moi) prendre(T, i, regleDeLOrdinateur(T, i, offresApres(T, i, mt)), cleDe(T, mt));
}

/**
 * Joue un match à vide. `compte` dit s'il entre au classement : un match de
 * séries n'y entre PAS, sinon le premier de la saison finissait 7-0 dans un
 * calendrier de cinq matchs et le classement ne voulait plus rien dire.
 */
function jouerAuto(T, match, compte = true) {
  const A = surTable(T, match.a, 'A');
  const B = surTable(T, match.b, 'B');
  match.r = jouerMatchAuto(A, B, match.graine, { periodes: T.periodes, tours: T.tours, fil: T.avecFil, passifs: T.passifs });
  appliquerFil(T, match);
  // CE MATCH SE REJOUE : même graine, mêmes clubs, même résultat. C'est ce
  // qui permet à la sauvegarde de ne porter QUE tes matchs (voir la reprise
  // en bas de fichier). Le marquer ici plutôt que de le deviner à la case :
  // « Le laisser se jouer » joue TON match à vide, et rien dans sa position
  // ne le dirait.
  match.auto = true;
  if (compte) inscrire(T, match);
  return match.r;
}

/** Tous les matchs du tournoi, saison et séries : une seule définition. */
const tousLesMatchs = T => [...T.journees.flat(), ...(T.series ? T.series.rondes.flat() : [])];

function inscrire(T, match) {
  const fa = T.fiches[match.a], fb = T.fiches[match.b];
  const { gfA, gfB } = match.r;
  fa.PJ++; fb.PJ++;
  fa.BP += gfA; fa.BC += gfB; fb.BP += gfB; fb.BC += gfA;
  // `gagnantDuMatch` et non `gfA > gfB` : un match que douze prolongations
  // n'ont pas départagé se réglait en donnant la victoire à B par accident.
  if (gagnantDuMatch(match.r) === 'A') { fa.V++; fb.D++; } else { fb.V++; fa.D++; }
  fa.PTS = fa.V * 2; fb.PTS = fb.V * 2;
}

/** Le classement : points, puis victoires, puis différentiel. */
export const classement = T => T.clubs.map((c, i) => ({ i, c, f: T.fiches[i] }))
  .sort((x, y) => y.f.PTS - x.f.PTS || y.f.V - x.f.V || (y.f.BP - y.f.BC) - (x.f.BP - x.f.BC) || y.f.BP - x.f.BP);

/**
 * LES MENEURS DU TOURNOI. Le plateau compte marqueurs, passeurs, mises en
 * échec, vols et arrêts à chaque match, et le tournoi ne gardait que six
 * nombres par club : rien ne s'accumulait d'un match à l'autre, donc aucune
 * histoire ne se construisait sur cinq soirées.
 *
 * Le cumul se fait À L'AFFICHAGE, en parcourant les matchs joués, plutôt que
 * dans un compteur tenu à jour : il n'y a alors rien à remettre à zéro, rien
 * à compter deux fois si un match est rejoué, et les séries y entrent
 * naturellement — ce sont les meneurs DU TOURNOI, pas ceux du classement (qui,
 * lui, ignore les séries exprès).
 */
/** Ce que chaque joueur a fait au tournoi : les siens (`club`), ou tous. Le club est le dernier où il a joué. */
export function statsDuTournoi(T, club = null) {
  const par = new Map();
  const de = (p, c) => {
    if (!par.has(p)) par.set(p, { p, B: 0, A: 0, 'MÉ': 0, vols: 0, arrets: 0, alloues: 0 });
    return Object.assign(par.get(p), { club: c });
  };
  const aUnNom = x => x.p;   // une case vide joue en « Rappel », sans joueur : ni meneur, ni visage
  for (const mt of tousLesMatchs(T)) {
    if (!mt.r || mt.a == null) continue;
    for (const [f, c] of [[mt.r.A, mt.a], [mt.r.B, mt.b]]) {
      if (club != null && c !== club) continue;
      for (const x of (f.marqueurs || []).filter(aUnNom)) { const e = de(x.p, c); e.B += x.buts; e.A += x.passes; }
      for (const x of (f.physique || []).filter(aUnNom)) { const e = de(x.p, c); e['MÉ'] += x.echecs; e.vols += x.vols; }
      const g = f.gardien;
      if (g && g.p) { const e = de(g.p, c); e.arrets += g.arrets; e.alloues += g.alloues; }
    }
  }
  return par;
}
const pctArrets = x => x.arrets / (x.arrets + x.alloues || 1);
function meneursDuTournoi(T) {
  const tous = [...statsDuTournoi(T).values()], patineurs = tous.filter(x => x.p.p !== 'G');
  return {
    pointeurs: patineurs.filter(x => x.B + x.A > 0).sort((x, y) => (y.B + y.A) - (x.B + x.A) || y.B - x.B).slice(0, 10),
    physiques: patineurs.filter(x => x['MÉ'] + x.vols > 0).sort((x, y) => (y['MÉ'] + y.vols) - (x['MÉ'] + x.vols)).slice(0, 10),
    gardiens: tous.filter(x => x.arrets + x.alloues > 0).sort((x, y) => pctArrets(y) - pctArrets(x) || y.arrets - x.arrets).slice(0, 10),
    matchs: tousLesMatchs(T).filter(mt => mt.r).length,
  };
}

/** L'état d'un joueur pour le prochain match : 'mort', 'blesse', ou rien. */
export const etatAuTournoi = (T, p) => (estMort(T, p) ? 'mort' : estBlesse(T, p) ? 'blesse' : '');
/** Ses habiletés en icônes : la sienne, et celle gagnée au tournoi après une étoile. */
export const habiletesAuTournoi = (T, p) => [[habileteDe(p), ''], [T.fil.gagnees.get(getPlayerKey(p)), '★']].filter(([h]) => h)
  .map(([h, e]) => `${e ? `<b class="tr-etoile">${e}</b>` : ''}<span title="${esc(`${HABILETES[h].nom}${e ? ', gagnée au tournoi' : ''} : ${HABILETES[h].desc}`)}">${HABILETES[h].icon}</span>`).join('');

/*
 * TES LIGNES PENDANT LE TOURNOI (JP, 31 déc. 2026, sur maquette : *Oui, comme sur les images*). L'onglet Lignes disait
 * « figé » et rien d'autre. Il montre l'alignement qui saute au prochain match, celui du plateau (`surTable`) : un absent
 * est remplacé, et son remplaçant cerclé d'or. À lire seulement ; une tuile ouvre la fiche (`data-k`, js/game.js).
 */
export function lignesDuTournoi(T, mug) {
  const eq = surTable(T, 0, 'A'), r = eq.roster, avant = rosterDe(T, 0), stats = statsDuTournoi(T, 0);
  const tuile = (p, i) => {
    if (!p) return '<div class="slot lt-case empty"><span class="slot-sub">libre</span></div>';
    const s = statsDeTable(p), x = stats.get(p), etat = etatAuTournoi(T, p), venu = i != null && !SLOTS[i].scratch && avant[i] !== p;
    const deux = p.p === 'G' ? `AR ${s.AR}` : p.p === 'D' ? `FO ${s.FO} · MA ${s.MA}` : `TI ${s.TI} · MA ${s.MA}`;
    const fait = !x ? '' : p.p === 'G' ? `${x.arrets} arr.` : [x.B && `${x.B} B`, x.A && `${x.A} A`].filter(Boolean).join(' ');
    return `<button type="button" class="slot lt-case${venu ? ' venu' : ''}${etat ? ' absent' : ''}" data-k="${esc(getPlayerKey(p))}"><span class="slot-mug" aria-hidden="true">${mug(p)}</span>
      <span class="lt-qui"><b class="lt-nom">${esc(nomCourt(p.n || 'Rappel'))}</b><small>${deux}</small></span>
      <span class="lt-bas">${etat ? `<span class="lt-zone">${etat === 'mort' ? '† mort' : '✚ blessé'}</span>` : habiletesAuTournoi(T, p)}<i>${fait}</i></span></button>`;
  };
  const unite = (titre, rang, cote, tuiles) => `<div class="lt-unite ${cote}" style="--rang:${rang}"><div class="lt-titre"><span>${titre}</span></div><div class="lt-rang">${tuiles.join('')}</div></div>`;
  const cases = ok => SLOTS.flatMap((s, i) => (ok(s) ? [tuile(r[i], i)] : []));
  const reserve = [...eq.absents.map(a => tuile(a.p)), ...SLOTS.flatMap((s, i) => (s.scratch && r[i] ? [tuile(r[i], i)] : []))];
  return `<div class="tr-lignes">
    ${['1er trio', '2e trio', '3e trio', '4e trio'].map((t, n) => unite(t, n + 1, 'trio', cases(s => s.group === 'F' && !s.scratch && s.unit === n))).join('')}
    ${['1re paire', '2e paire', '3e paire'].map((t, n) => unite(t, n + 1, 'paire', cases(s => s.group === 'D' && !s.scratch && s.unit === n))).join('')}
    ${unite('Le filet', 4, 'paire', cases(s => s.group === 'G'))}
    ${reserve.length ? unite(eq.absents.length ? 'Absents et réserve' : 'La réserve', 5, 'paire', reserve) : ''}
    <p class="tr-note">Tes lignes du prochain match, figées pour le tournoi.${eq.absents.length ? ' Cerclé d\'or : il remplace un absent.' : ''}</p>
  </div>`;
}

/** Où ton tournoi s'arrête, et comment : la tuile du bilan, et la phrase du parcours. `mot` est vide hors des séries. */
export function sortieDuTournoi(T) {
  const fin = T.series && T.series.rondes.flat().filter(mt => mt.r && (mt.a === 0 || mt.b === 0)).pop();
  if (!fin) return { ou: 'Hors des séries', mot: '' };
  const score = fin.a === 0 ? `${fin.r.gfA}-${fin.r.gfB}` : `${fin.r.gfB}-${fin.r.gfA}`, adv = T.clubs[fin.a === 0 ? fin.b : fin.a].nom;
  return T.champion === 0 ? { ou: 'Champion', mot: `${score} en finale contre ${adv}` }
    : { ou: T.series.rondes[0].includes(fin) ? 'Demi-finale' : 'Finale', mot: `battu ${score} par ${adv}` };
}

/*
 * TON PARCOURS EN UNE PHRASE (la revue du 21 déc. 2026) : le bilan donnait le
 * champion et deux tableaux, et le joueur devait y chercher sa propre
 * histoire. Une phrase la dit au lecteur d'écran (à l'œil, les tuiles du bilan) — ta place et ta fiche, où les séries t'ont
 * arrêté et par qui, ton meilleur pointeur. Ta formation est l'indice 0.
 * Rend du texte brut : l'écran l'échappe.
 */
export function parcoursDuTournoi(T) {
  const rang = classement(T).findIndex(x => x.i === 0) + 1, f = T.fiches[0], { ou, mot } = sortieDuTournoi(T);
  const sortie = !mot ? 'hors des séries' : ou === 'Champion' ? `champion, ${mot}` : mot.replace(' par ', ` en ${ou.toLowerCase()} par `);
  const par = new Map();
  for (const mt of tousLesMatchs(T)) {
    if (!mt.r || (mt.a !== 0 && mt.b !== 0)) continue;
    for (const x of mt.r[mt.a === 0 ? 'A' : 'B'].marqueurs || []) {
      const n = (x.p && x.p.n) || 'Rappel', e = par.get(n) || { n, b: 0, a: 0 };
      e.b += x.buts; e.a += x.passes; par.set(n, e);
    }
  }
  const top = [...par.values()].sort((x, y) => (y.b + y.a) - (x.b + x.a) || y.b - x.b)[0];
  const pl = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  return `Tu finis ${rang}${rang === 1 ? 'er' : 'e'} de la saison (${f.V}-${f.D}), ${sortie}${top ? ` ; ton meilleur, ${top.n}, ${pl(top.b, 'but')} et ${pl(top.a, 'passe')}` : ''}.`;
}

/**
 * Les séries : 1 contre 4, 2 contre 3, puis la finale. Match unique — c'est
 * ce qui rend les séries rapides, et c'est ce qui rend la première place
 * précieuse sans la rendre décisive.
 */
function ouvrirLesSeries(T) {
  const cl = classement(T).slice(0, EN_SERIES);
  T.series = {
    ronde: 0,
    rondes: [
      [{ a: cl[0].i, b: cl[3].i, graine: `${T.graine}-d0`, r: null },
       { a: cl[1].i, b: cl[2].i, graine: `${T.graine}-d1`, r: null }],
      [{ a: null, b: null, graine: `${T.graine}-f`, r: null }],
    ],
  };
  return T.series;
}

/** Le gagnant d'un match des séries, par indice de club. */
const gagnantDe = mt => (!mt.r ? null : gagnantDuMatch(mt.r) === 'A' ? mt.a : mt.b);

/** Une fois la demi-finale jouée, la finale connaît ses deux clubs. */
function composerFinale(T) {
  const demi = T.series.rondes[0];
  if (demi.some(x => !x.r)) return false;
  T.series.rondes[1][0].a = gagnantDe(demi[0]);
  T.series.rondes[1][0].b = gagnantDe(demi[1]);
  return true;
}

/**
 * TON MATCH EST FINI (sur table, ou quitté) : la feuille, écrite du point de vue du plateau (A = toi), se range dans
 * l'ordre du calendrier ; le fil avance ; le classement compte, sauf en séries. L'écran et `check_fil` passent par ici.
 */
export function finirMonMatch(T, mt, r, moi = 0) {
  mt.r = mt.a === moi ? r : { ...r, A: r.B, B: r.A, gfA: r.gfB, gfB: r.gfA };
  appliquerFil(T, mt);
  if (!T.series) inscrire(T, mt);
}

/**
 * La journée finit : ses matchs qui ne sont pas joués se jouent à vide, et on passe à la suivante ; après la
 * dernière, les séries s'ouvrent. Hors de l'écran, pour que `check_fil` joue un tournoi entier comme l'écran le joue.
 */
export function avancerJournee(T) {
  for (const mt of T.journees[T.jour]) if (!mt.r) jouerAuto(T, mt);
  T.jour++;
  if (T.jour >= T.journees.length) ouvrirLesSeries(T);
}

/** La ronde des séries finit : la demi-finale compose la finale, la finale couronne. */
export function avancerRonde(T) {
  const r = T.series.rondes[T.series.ronde];
  for (const mt of r) if (!mt.r) jouerAuto(T, mt, false);
  if (T.series.ronde === 0) { composerFinale(T); T.series.ronde = 1; }
  else T.champion = gagnantDe(r[0]);
}

/* ======================================================================
   LA REPRISE — ce qui se rejoue, et ce qui ne se rejoue pas
   ======================================================================
   Sept matchs sur table, c'est une soirée : la perdre au premier
   rafraîchissement n'est pas tenable, et c'était le cas.

   La règle du dépôt est « on rejoue plutôt qu'on relit », et elle ne vaut ici
   QU'À MOITIÉ, pour une raison de fond. Les matchs joués À VIDE se rejouent
   exactement — même graine, mêmes clubs, `jouerMatchAuto` est déterministe —
   donc la sauvegarde n'en garde qu'un drapeau. TES matchs, eux, ne se
   rejouent pas : c'est toi qui as pris les décisions, et aucune graine ne les
   redonne. Leur feuille est donc la seule chose que la sauvegarde porte
   vraiment, en forme compacte — les joueurs par CLÉ, puisqu'un objet joueur
   ne traverse pas un JSON, et sans le fil des événements ni les
   modificateurs de tir, que plus rien ne lit une fois le match fini.

   Le BARÈME des séries ne se sauve pas non plus : `ouvrirLesSeries` le
   dérive du classement, et le classement est reconstruit à l'identique.
   Recopier le tableau dans la sauvegarde serait une deuxième définition de la
   même règle, donc une qui dérive.

   ET SI UNE SEULE CLÉ NE SE RETROUVE PAS, la reprise est refusée en entier :
   un tournoi dont les meneurs ont des trous ment plus qu'il ne sauve. On
   retombe alors sur l'ancien comportement — l'alignement complet, prêt à
   repartir — qui est honnête.
   ====================================================================== */

/** La clé d'un match dans la sauvegarde : le suffixe de sa graine, déjà unique et stable. */
const cleDeMatch = (T, mt) => String(mt.graine).slice(String(T.graine).length + 1);

const compacterCote = f => ({
  nom: f.nom, tag: f.tag, buts: f.buts, tirs: f.tirs,
  revirements: f.revirements, echecs: f.echecs, punitions: f.punitions,
  marqueurs: (f.marqueurs || []).map(x => ({ k: getPlayerKey(x.p), b: x.buts, a: x.passes })),
  physique: (f.physique || []).map(x => ({ k: getPlayerKey(x.p), e: x.echecs, v: x.vols, p: x.punitions })),
  gardien: f.gardien && f.gardien.p
    ? { k: getPlayerKey(f.gardien.p), arrets: f.gardien.arrets, alloues: f.gardien.alloues }
    : null,
});

/** Ce que la sauvegarde emporte d'un tournoi en cours. */
export function etatDuTournoi(T) {
  if (!T) return null;
  const matchs = {};
  for (const mt of tousLesMatchs(T)) {
    if (!mt.r || mt.a == null) continue;
    matchs[cleDeMatch(T, mt)] = mt.auto ? 1 : {
      gfA: mt.r.gfA, gfB: mt.r.gfB,
      prolongation: !!mt.r.prolongation,
      // La fusillade se garde en deux nombres (S75b) : ses tours portent des joueurs entiers, et le tournoi n'en lit que le compte.
      vainqueur: mt.r.vainqueur || null, fusillade: mt.r.fusillade ? { A: mt.r.fusillade.A, B: mt.r.fusillade.B } : null,
      A: compacterCote(mt.r.A), B: compacterCote(mt.r.B),
      // Le fil de TON match (V38) : il ne se rejoue pas, il se garde. Les blessés et les morts, par clé.
      casse: (mt.r.casse || []).filter(x => x.p).map(x => ({ k: getPlayerKey(x.p), mort: !!x.mort })),
    };
  }
  return {
    graine: T.graine,
    periodes: T.periodes,
    tours: T.tours,
    jour: T.jour,
    champion: T.champion,
    ronde: T.series ? T.series.ronde : 0,
    matchs,
    // Tes récompenses (V38, le choix) : une lettre par match ; celles de l'ordinateur se rejouent par sa règle.
    choix: Object.fromEntries(T.fil.choix),
    // Un tournoi d'avant le fil le reste d'une reprise à l'autre.
    ...(T.avecFil ? {} : { sansFil: true }),
    ...(T.passifs ? { passifs: T.passifs } : {}),
  };
}

/**
 * Rebâtit un tournoi depuis sa sauvegarde et ses clubs (l'ordre compte : le
 * tien est l'indice 0). Rend `null` si quoi que ce soit ne se recolle pas.
 */
export function relireTournoi(etat, clubs) {
  if (!etat || !etat.graine || !Array.isArray(clubs) || clubs.length !== CLUBS) return null;
  // Une sauvegarde d'avant le format Éclair n'a pas de `periodes` : c'était un tournoi complet.
  // Ni de `tours` d'avant les 24 tours de l'Éclair (22 déc. 2026) : ses périodes avaient quatorze tours, et elles les gardent.
  /*
   * Ni de fil d'avant le fil (V38) : une sauvegarde sans `choix`, ou sans `tours` (les 24 tours sont venus avant le
   * fil), ou marquée `sansFil`, est un tournoi qui se finit avec ses anciennes règles.
   */
  const avecFil = !etat.sansFil && !!etat.tours && !!etat.choix;
  const T = nouveauTournoi(clubs, etat.graine, etat.periodes, etat.tours || TOURS_PAR_PERIODE, { avecFil, passifs: etat.passifs || false });
  // La table clé -> joueur de chaque club : c'est elle qui rend leurs objets
  // aux feuilles, et son échec qui refuse la reprise.
  const parCle = clubs.map(c => {
    const m = new Map();
    for (const p of Object.values((c && c.roster) || {})) if (p) m.set(getPlayerKey(p), p);
    return m;
  });
  let brise = false;
  // Un réserviste passé chez un autre club (V38, le choix) joue sous ses nouvelles couleurs : sa clé se cherche partout.
  const partout = new Map(parCle.flatMap(m => [...m]));
  const joueur = (club, k) => {
    const p = (parCle[club] && parCle[club].get(k)) || partout.get(k);
    if (!p) brise = true;
    return p || null;
  };
  const relireCote = (f, club) => ({
    nom: f.nom, tag: f.tag, buts: f.buts, tirs: f.tirs,
    revirements: f.revirements, echecs: f.echecs, punitions: f.punitions,
    modsTir: [],
    marqueurs: (f.marqueurs || []).map(x => ({ p: joueur(club, x.k), buts: x.b, passes: x.a })),
    physique: (f.physique || []).map(x => ({ p: joueur(club, x.k), echecs: x.e, vols: x.v, punitions: x.p })),
    gardien: f.gardien
      ? { p: joueur(club, f.gardien.k), arrets: f.gardien.arrets, alloues: f.gardien.alloues }
      : { p: null, arrets: 0, alloues: 0 },
  });
  /* Remet un match en place : rejoué s'il l'a été à vide, relu s'il est de toi. */
  const poser = (mt, compte) => {
    const v = etat.matchs && etat.matchs[cleDeMatch(T, mt)];
    if (!v) return;
    if (v === 1) { jouerAuto(T, mt, compte); return; }
    mt.r = {
      A: relireCote(v.A, mt.a), B: relireCote(v.B, mt.b),
      gfA: v.gfA, gfB: v.gfB,
      prolongation: !!v.prolongation,
      vainqueur: v.vainqueur || null, fusillade: v.fusillade || null,
      fil: [], graine: mt.graine,
      casse: (v.casse || []).map(x => ({ p: (parCle[mt.a] && parCle[mt.a].get(x.k)) || (parCle[mt.b] && parCle[mt.b].get(x.k)) || partout.get(x.k) || null, mort: !!x.mort })),
    };
    if (mt.r.casse.some(x => !x.p)) brise = true;
    mt.auto = false;
    // LE FIL SE REJOUE DANS L'ORDRE DU CALENDRIER (V38) : tes matchs relus, les autres rejoués, chacun le fait avancer.
    appliquerFil(T, mt);
    if (compte) inscrire(T, mt);
  };

  /* Ton choix se reprend là où tu l'as fait : la journée (ou la ronde) finie, avant la suivante. */
  const choixSauves = etat.choix || {};
  const reprendre = () => {
    const a = choixEnAttente(T);
    if (!a || !choixSauves[a.cle]) return;
    if (choixSauves[a.cle] === '0') T.fil.choix.set(a.cle, '0');
    else if (!choisir(T, choixSauves[a.cle])) brise = true;
  };
  // Le choix d'après la dernière journée se reprend une fois les séries ouvertes (ton prochain match est une demi-finale).
  T.journees.forEach((journee, j) => {
    for (const mt of journee) poser(mt, true);
    if (j < T.journees.length - 1 && journee.every(mt => mt.r)) reprendre();
  });
  T.jour = Math.max(0, Math.min(etat.jour || 0, T.journees.length));
  // LE BARÈME SE DÉRIVE DU CLASSEMENT, il ne se relit pas : même condition
  // que `finirJournee`, donc la même façon d'ouvrir les séries.
  if (T.jour >= T.journees.length) {
    ouvrirLesSeries(T);
    reprendre();
    for (const mt of T.series.rondes[0]) poser(mt, false);
    if (T.series.rondes[0].every(x => x.r)) {
      composerFinale(T);
      reprendre();
      poser(T.series.rondes[1][0], false);
    }
    T.series.ronde = Math.max(0, Math.min(etat.ronde || 0, T.series.rondes.length - 1));
  }
  T.champion = Number.isInteger(etat.champion) ? etat.champion : null;
  return brise ? null : T;
}

/* ======================================================================
   L'ÉCRAN
   ====================================================================== */

function coquille(label) {
  const modal = document.getElementById('hubModal');
  if (!modal) return null;
  const $ = s => modal.querySelector(s);
  const sheet = $('.hub-sheet');
  if (sheet) sheet.setAttribute('aria-label', label);
  return { modal, head: $('.hub-head'), carte: $('.hub-carte'), actions: $('.hub-actions'), barre: $('.hub-onglets'), volet: $('.hub-volet'), close: $('.hub-close') };
}

/**
 * L'écran du tournoi. `toi` est l'indice de ta formation (toujours 0) ;
 * `onTermine(T)` reçoit le tournoi fini, pour le bilan ; `onAvance(T)` est
 * appelé chaque fois que le tournoi bouge, pour la sauvegarde.
 */
export function ouvrirTournoi({ T, ctx, onTermine, onAvance = null }) {
  const ui = coquille('Le tournoi sur table');
  if (!ui) { onTermine(T); return; }
  const { modal, head, carte, actions, barre, volet, close } = ui;
  const { logo } = ctx;
  const MOI = 0;
  let onglet = 'journee';

  const nomDe = i => T.clubs[i].nom;
  const monMatch = () => (T.series ? matchSerieMien() : (T.journees[T.jour] || []).find(x => x.a === MOI || x.b === MOI));
  const matchSerieMien = () => {
    const r = T.series.rondes[T.series.ronde];
    return r ? r.find(x => (x.a === MOI || x.b === MOI) && !x.r) : null;
  };

  /* ---------- la tête ---------- */
  function dessinerTete() {
    const cl = classement(T);
    const rang = cl.findIndex(x => x.i === MOI) + 1;
    const f = T.fiches[MOI];
    head.innerHTML = `
      <div class="hub-titre">Tournoi sur table</div>
      <div class="hub-sous">${T.series
        ? (T.champion != null ? `Champion : ${esc(nomDe(T.champion))}` : `Séries — ${T.series.ronde === 0 ? 'demi-finales' : 'finale'}`)
        : `Journée ${Math.min(T.jour + 1, T.journees.length)} sur ${T.journees.length} · ${f.V}-${f.D} · ${rang}<sup>${rang === 1 ? 're' : 'e'}</sup> place`}</div>`;
  }

  /* ---------- le choix entre deux matchs (V38 ; JP, 21 déc. 2026 : *Une récompense parmi trois*) ---------- */
  let choisie = null;   // la carte touchée, avant « Prendre »
  const habTxt = h => (h && HABILETES[h] ? `${HABILETES[h].icon} ${esc(HABILETES[h].nom)}` : '');
  const ligneDuMatch = (r, cote, p) => {
    const m = (r[cote].marqueurs || []).find(x => x.p === p), ph = (r[cote].physique || []).find(x => x.p === p);
    const bits = [];
    if (m && m.buts) bits.push(`${m.buts} but${m.buts > 1 ? 's' : ''}`);
    if (m && m.passes) bits.push(`${m.passes} passe${m.passes > 1 ? 's' : ''}`);
    if (!bits.length && ph && ph.echecs) bits.push(`${ph.echecs} mise${ph.echecs > 1 ? 's' : ''} en échec`);
    return bits.length ? `${bits.join(', ')}. ` : '';
  };
  const ceQuilAPris = (x, adv) => {
    if (!x) return `${esc(nomDe(adv))} n'a rien pris.`;
    const n = esc(x.p.n || 'Rappel');
    if (x.quoi === 'habilete') return `${esc(nomDe(adv))} a pris : <b>la 2e habileté ${deNom(n)}</b> (${habTxt(x.h)}).`;
    if (x.quoi === 'guerir') return `${esc(nomDe(adv))} a pris : <b>guérir ${n}</b>.`;
    return `${esc(nomDe(adv))} a pris : <b>${n}</b>, ${x.de === MOI ? 'un de tes réservistes' : `un réserviste ${esc(avecArticle('de', nomDe(x.de)))}`}.`;
  };
  function fermerChoix() {
    const el = document.getElementById('trChoix');
    if (el) el.remove();
    document.body.classList.remove('choix-ouvert');
  }
  function ouvrirChoix() {
    const a = choixEnAttente(T, MOI);
    if (!a) { fermerChoix(); return; }
    const { mt, offres: o } = a;
    const cote = mt.a === MOI ? 'A' : 'B', adv = mt.a === MOI ? mt.b : mt.a;
    const ordre = ['habilete', 'guerir', 'reserviste'];
    if (!choisie || !o[choisie]) choisie = ordre.find(q => o[q]);
    const gagne = gagnantDuMatch(mt.r) === cote;
    const gf = cote === 'A' ? mt.r.gfA : mt.r.gfB, ga = cote === 'A' ? mt.r.gfB : mt.r.gfA;
    const quand = mt.j != null ? `Journée ${mt.j + 1} sur ${T.journees.length}` : 'Séries';
    const carte = (q, ico, quoi, qui, dit, raison, p) => {
      const off = !o[q];
      return `<button type="button" class="tr-carte" data-choix="${q}" aria-pressed="${choisie === q}" ${off ? 'disabled' : ''}>
        <span class="tr-visage" aria-hidden="true">${off ? '' : `<span class="rond-visage">${ctx.mug(p)}</span>`}<i>${ico}</i></span>
        <span class="tr-quoi">${quoi}</span>
        <span class="tr-qui">${off ? '—' : esc(qui)}</span>
        <span class="tr-dit">${off ? esc(raison) : dit}</span>
      </button>`;
    };
    const h = o.habilete, g = o.guerir, rv = o.reserviste;
    const cartes = [
      carte('habilete', '★', 'Une 2e habileté · ton meilleur du match', h && h.p.n,
        h ? `${ligneDuMatch(mt.r, cote, h.p)}Il garde <b>${habTxt(habileteDe(h.p))}</b> et gagne <b>${habTxt(h.h)}</b> : ${esc(HABILETES[h.h].desc)}` : '', o.raisonH, h && h.p),
      carte('guerir', '✚', 'Guérir un blessé', g && g.p.n,
        g ? 'Blessé, il raterait ton prochain match. Guéri, il le joue.' : '', o.raisonG, g && g.p),
      carte('reserviste', '⇄', `Un réserviste · ${deNom(esc(T.clubs[adv].tag))}`, rv && rv.p.n,
        rv ? (() => { const s = statsDeTable(rv.p); return `Le meilleur de leur réserve rejoint ton banc${rv.remplace ? `, à la place de <b>${esc(rv.remplace.n || 'Rappel')}</b>, qui s'en va` : ', sur une place libre'} ; ${esc(nomDe(adv))} le perd. PA ${s.PA} · MA ${s.MA} · TI ${s.TI} · DE ${s.DE} · FO ${s.FO} · <b>${habTxt(habileteDe(rv.p))}</b>.`; })() : '', o.raisonR, rv && rv.p),
    ].join('');
    const pris = T.fil.pris.filter(x => x.cle === a.cle && x.club === adv).pop();
    const bouton = choisie === 'habilete' ? ['Prendre la 2e habileté', `${esc(h.p.n)} · ${habTxt(h.h)}`]
      : choisie === 'guerir' ? ['Guérir', esc(g.p.n)] : ['Prendre le réserviste', esc(rv.p.n)];
    let el = document.getElementById('trChoix');
    if (!el) {
      el = document.createElement('div');
      el.id = 'trChoix'; el.className = 'tr-choix';
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'trChoixTitre');
      el.addEventListener('click', clicChoix);
      document.body.appendChild(el);
      document.body.classList.add('choix-ouvert');
    }
    el.innerHTML = `
      <div class="tr-choix-tete"><div><div class="tr-choix-t1">Tournoi sur table · ${quand}</div><div class="tr-choix-t2" id="trChoixTitre">Entre deux matchs</div></div>
        <button type="button" class="tr-choix-plustard" aria-label="Plus tard">✕</button></div>
      <div class="tr-choix-score">${logo(T.clubs[MOI].tag, 22, T.clubs[MOI])} Toi ${gf} – ${ga} ${logo(T.clubs[adv].tag, 22, T.clubs[adv])} ${esc(T.clubs[adv].tag)}
        <span class="v ${gagne ? '' : 'perdu'}">${gagne ? 'Victoire' : 'Défaite'}${mt.r.fusillade || mt.r.vainqueur ? ' en tirs de barrage' : mt.r.prolongation ? ' en prolongation' : ''}</span></div>
      <div class="tr-choix-consigne">Choisis une chose<small>Une seule, pour le reste du tournoi. ${esc(nomDe(adv))} a choisi aussi.</small></div>
      <div class="tr-choix-cartes">${cartes}</div>
      <div class="tr-choix-pied">
        <div class="tr-choix-eux">${ceQuilAPris(pris, adv)}</div>
        <button type="button" class="tr-choix-prendre">${bouton[0]}<small>${bouton[1]}</small></button>
      </div>`;
    const cible = el.querySelector('.tr-carte[aria-pressed="true"]') || el.querySelector('.tr-choix-prendre');
    if (cible) cible.focus({ preventScroll: true });
  }
  function clicChoix(ev) {
    const t = ev.target;
    const c = t.closest('[data-choix]');
    if (c && !c.disabled) { choisie = c.dataset.choix; ouvrirChoix(); return; }
    if (t.closest('.tr-choix-plustard')) { fermerChoix(); rendre(false); return; }
    if (t.closest('.tr-choix-prendre') && choisie) {
      if (choisir(T, choisie, MOI)) { choisie = null; fermerChoix(); rendre(false); }
    }
  }

  /* ---------- la carte du prochain match ---------- */
  function dessinerCarte() {
    const mt = monMatch();
    if (T.champion != null) {
      const gagne = T.champion === MOI;
      carte.innerHTML = `<div class="hub-carte-fin ${gagne ? 'gagne' : ''}">
        <div class="hub-gros">${gagne ? 'Le tournoi est à toi.' : esc(cap(phraseDeClubs('{le V} {V:remporte|remportent} le tournoi.', { V: nomDe(T.champion) })))}</div>
      </div>`;
      return;
    }
    if (!mt) { carte.innerHTML = `<div class="hub-carte-fin"><div class="hub-gros">Ton tournoi est fini.</div></div>`; return; }
    const adv = mt.a === MOI ? mt.b : mt.a;
    const quoi = T.series ? (T.series.ronde === 0 ? 'Demi-finale' : 'Finale') : `Journée ${mt.j + 1}`;
    /*
     * L'ENJEU ET L'ADVERSAIRE DU JOUR (la revue du 21 déc. 2026) : le hub ne
     * disait que « Journée 2 · Toi contre Ottawa ». Il dit maintenant ce qui se
     * joue — combien de clubs vont en séries, où tu es — et un rapport
     * d'éclaireur, le même que celui des séries du 82-0 (js/saison.js,
     * `bossHtml`) : sa fiche au tournoi, son meilleur pointeur, son gardien.
     */
    const cl = classement(T);
    const rangDe = i => cl.findIndex(x => x.i === i) + 1;
    const e = n => `${n}<sup>${n === 1 ? 'er' : 'e'}</sup>`;
    const enjeu = T.series
      ? (T.series.ronde === 0 ? 'Match unique : le gagnant va en finale, le perdant rentre.' : 'Match unique : le gagnant remporte le tournoi.')
      : `Les ${EN_SERIES} premiers sur ${CLUBS} vont en séries${T.fiches[MOI].PJ ? ` · tu es ${e(rangDe(MOI))}` : ''}`;
    const fa = T.fiches[adv];
    const meneur = meneursDuTournoi(T).pointeurs.find(x => x.club === adv);
    const ros = Object.values(T.clubs[adv].roster || {}).filter(p => p && p.p !== 'G');
    const vedette = (meneur && ros.find(p => p === meneur.p)) || ros.sort((x, y) => (y.pt || 0) - (x.pt || 0))[0];
    const gar = equipeDeTable(T.clubs[adv].nom, T.clubs[adv].tag, T.clubs[adv].roster, 'B').gardien;
    const eclaireur = `<div class="boss-eclaireur hub-eclaireur">
        <div class="gl-k">Rapport d'éclaireur</div>
        <div>📋 Au tournoi : ${fa.PJ ? `<b>${fa.V}-${fa.D}</b>, ${e(rangDe(adv))} · ${fa.BP} buts pour, ${fa.BC} contre` : 'pas encore joué'}</div>
        <div class="eclaireur-hommes">${hommeEclaireur(ctx.mug, 'À surveiller', vedette, meneur && vedette === meneur.p ? `${meneur.B} B, ${meneur.A} A au tournoi` : `${(vedette && vedette.pt) || 0} pts en saison`)}${hommeEclaireur(ctx.mug, 'Son gardien', gar, gar && gar.sv ? `${pct3(gar.sv)} en saison` : '')}</div>
      </div>`;
    carte.innerHTML = `
      <div class="hub-prochain">
        <div class="hub-quoi">${esc(quoi)}</div>
        <div class="hub-duel">
          <span class="hub-club">${logo(T.clubs[MOI].tag, 26, T.clubs[MOI])} ${esc(nomDe(MOI))}</span>
          <span class="hub-vs">contre</span>
          <span class="hub-club">${logo(T.clubs[adv].tag, 26, T.clubs[adv])} ${esc(nomDe(adv))}</span>
        </div>
        <div class="hub-enjeu">${enjeu}</div>
        ${eclaireur}
      </div>`;
  }

  /* ---------- les actions ---------- */
  function dessinerActions() {
    if (T.champion != null) {
      actions.innerHTML = '<button type="button" class="btn go hub-suite">Voir le bilan du tournoi</button>';
      return;
    }
    const mt = monMatch();
    /*
     * UNE SEULE COMMANDE PRINCIPALE (S75). Les deux boutons se ressemblaient
     * trait pour trait, et « Le laisser se jouer » a la même taille que « Jouer
     * le match » : le testeur a hésité devant les deux. Jouer est plein (`go`,
     * comme « Journée suivante » à l'écran de saison), laisser jouer est cerclé.
     */
    /*
     * LE NIVEAU SE CHOISIT LÀ OÙ ON LANCE LE MATCH (S75). C'est aussi une
     * option du jeu, mais un enfant qui vient de perdre 0-16 ne va pas la
     * chercher dans les options : elle est ici, sous le bouton qui lance le
     * match. Les matchs que tu ne joues pas restent Pro.
     */
    const niveau = ctx.niveau ? ctx.niveau() : null;
    const choixNiveau = niveau ? `<div class="hub-niveau" role="group" aria-label="Le niveau de l'adversaire">
         <span class="hub-niveau-t">Adversaire</span>
         <span class="seg"><button type="button" data-niveau="RECRUE" class="${niveau === 'RECRUE' ? 'on' : ''}" aria-pressed="${niveau === 'RECRUE'}">Recrue</button><button type="button" data-niveau="PRO" class="${niveau === 'PRO' ? 'on' : ''}" aria-pressed="${niveau === 'PRO'}">Pro</button></span>
       </div>` : '';
    // Une récompense t'attend : on ne joue pas le match suivant sans avoir choisi (JP, Q4 : jamais au hasard).
    if (mt && choixEnAttente(T, MOI)) {
      actions.innerHTML = '<button type="button" class="btn go hub-choisir">Choisir ta récompense</button>';
      return;
    }
    actions.innerHTML = mt
      ? `<button type="button" class="btn go hub-jouer">Jouer le match sur table</button>
         <button type="button" class="btn hub-sauter">Le laisser se jouer</button>${choixNiveau}
         <div class="tr-cote"><h3 class="tr-jour">Classement</h3>${classementHtml()}</div>`
      : '<button type="button" class="btn go hub-suite">Voir le bilan du tournoi</button>';
  }

  /* ---------- les volets ---------- */
  const ONGLETS = () => (T.series
    ? [{ cle: 'series', ico: 'i-cup', titre: 'Séries', page: 'match' }, { cle: 'classement', ico: 'i-chart', titre: 'Saison', page: 'classement' }, { cle: 'meneurs', ico: 'i-star', titre: 'Meneurs', page: 'meneurs' }, { cle: 'clubs', ico: 'i-jersey', titre: 'Les clubs', page: 'equipes' }]
    : [{ cle: 'journee', ico: 'i-cal', titre: 'La journée', page: 'match' }, { cle: 'classement', ico: 'i-chart', titre: 'Classement', page: 'classement' }, { cle: 'meneurs', ico: 'i-star', titre: 'Meneurs', page: 'meneurs' }, { cle: 'clubs', ico: 'i-jersey', titre: 'Les clubs', page: 'equipes' }]);

  // La même barre que partout ailleurs : en bas, une icône, un mot.
  function dessinerBarre() {
    const liste = ONGLETS();
    if (!liste.some(o => o.cle === onglet)) onglet = liste[0].cle;
    barre.innerHTML = liste.map(o => `<button type="button" role="tab" data-onglet="${o.cle}" class="navtab${o.cle === onglet ? ' on' : ''}" aria-selected="${o.cle === onglet}">
      <svg class="ico" aria-hidden="true"><use href="#${o.ico}"/></svg>
      <span class="navtab-lbl">${o.titre}</span>
    </button>`).join('');
  }

  const ligneMatch = mt => {
    const fini = !!mt.r;
    /*
     * LES TIRS DE BARRAGE SE LISENT AU TABLEAU (S75b). Un 0-0 réglé en
     * fusillade s'écrivait « 0 – 0 PROL. » avec le club d'en face en gras,
     * même quand tu l'avais gagnée : le gagnant se lisait aux buts (`gfA >
     * gfB`), que la fusillade ne touche jamais. C'est `gagnantDuMatch` qui
     * tranche, et la rangée dit « TB » et le compte de la fusillade.
     */
    const gagnantA = fini && gagnantDuMatch(mt.r) === 'A';
    const fs = fini && (mt.r.fusillade || mt.r.vainqueur) ? mt.r.fusillade : null;
    const marque = !fini ? '' : fs ? `<i>TB${fs && Number.isInteger(fs.A) ? ` ${fs.A}-${fs.B}` : ''}</i>` : mt.r.vainqueur ? '<i>TB</i>' : mt.r.prolongation ? '<i>PROL.</i>' : '';
    return `<div class="tr-match ${mt.a === MOI || mt.b === MOI ? 'mien' : ''}">
      <span class="tr-c ${fini && gagnantA ? 'gagne' : ''}">${logo(T.clubs[mt.a].tag, 18, T.clubs[mt.a])} ${esc(nomDe(mt.a))}</span>
      <span class="tr-p">${fini ? `${mt.r.gfA} – ${mt.r.gfB}` : '—'}${marque}</span>
      <span class="tr-c ${fini && !gagnantA ? 'gagne' : ''}">${esc(nomDe(mt.b))} ${logo(T.clubs[mt.b].tag, 18, T.clubs[mt.b])}</span>
    </div>`;
  };

  const classementHtml = () => `<div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>#</th><th>Club</th><th>PJ</th><th>V</th><th>D</th><th>BP</th><th>BC</th><th>PTS</th></tr></thead>
        <tbody>${classement(T).map((x, n) => `<tr class="${x.i === MOI ? 'mien' : ''} ${n === EN_SERIES - 1 ? 'coupure' : ''}">
          <td>${n + 1}</td><td>${logo(x.c.tag, 18, x.c)} ${esc(x.c.nom)}</td>
          <td>${x.f.PJ}</td><td>${x.f.V}</td><td>${x.f.D}</td><td>${x.f.BP}</td><td>${x.f.BC}</td><td><b>${x.f.PTS}</b></td>
        </tr>`).join('')}</tbody></table></div>
        <p class="tr-note">Les quatre premiers passent en séries.</p>`;

  function dessinerVolet() {
    if (onglet === 'journee') {
      const j = Math.min(T.jour, T.journees.length - 1);
      volet.innerHTML = T.journees.slice(0, T.jour + 1).reverse().map((matchs, n) => `
        <h3 class="tr-jour">Journée ${T.journees.length - (T.journees.length - 1 - (T.jour - n))}</h3>
        ${matchs.map(ligneMatch).join('')}`).join('');
      if (!T.jour && !T.journees[0][0].r) volet.innerHTML = `<h3 class="tr-jour">Journée 1</h3>${T.journees[0].map(ligneMatch).join('')}`;
      return;
    }
    if (onglet === 'classement') {
      volet.innerHTML = classementHtml();
      return;
    }
    if (onglet === 'series') {
      volet.innerHTML = T.series.rondes.map((r, n) => `
        <h3 class="tr-jour">${n === 0 ? 'Demi-finales' : 'Finale'}</h3>
        ${r.map(mt => (mt.a == null ? '<div class="tr-match tr-attente">À venir</div>' : ligneMatch(mt))).join('')}`).join('');
      return;
    }
    if (onglet === 'meneurs') {
      const M = meneursDuTournoi(T);
      const table = (titre, liste, cols, vals) => (liste.length ? `<section>
        <h3 class="tr-jour">${titre}</h3>
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th>#</th><th>Joueur</th>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead>
          <tbody>${liste.map((x, n) => `<tr class="${x.club === MOI ? 'mien' : ''}">
            <td>${n + 1}</td><td><span class="tr-meneur"><i class="rond-visage" aria-hidden="true">${ctx.mug(x.p)}</i><span><b>${esc(x.p.n || 'Rappel')}</b><small>${logo(T.clubs[x.club].tag, 14, T.clubs[x.club])} ${x.club === MOI ? 'Toi' : esc(T.clubs[x.club].tag)}</small></span></span></td>
            ${vals(x).map(v => `<td>${v}</td>`).join('')}
          </tr>`).join('')}</tbody></table></div></section>` : '');
      volet.innerHTML = M.matchs
        ? `<div class="tr-meneurs">${table('Pointeurs', M.pointeurs, ['B', 'A', 'PTS'], x => [x.B, x.A, `<b>${x.B + x.A}</b>`])
          + table('Sans la rondelle', M.physiques, ['MÉ', 'Vols'], x => [x['MÉ'], x.vols])
          + table('Gardiens', M.gardiens, ['ARR', 'BA', '%'], x => [x.arrets, x.alloues, `<b>${pct3(pctArrets(x))}</b>`])}</div>
          <p class="tr-note">Cumulé sur ${M.matchs > 1 ? `les ${M.matchs} matchs joués` : 'le match joué'}, séries comprises.</p>`
        : '<p class="tr-note">Aucun match joué pour l\'instant.</p>';
      return;
    }
    /*
     * LES ÉQUIPES (31 déc. 2026) : une carte par club, dans l'ordre du classement — sa fiche, et le visage de chacun à qui
     * le tournoi a fait quelque chose (V38) : mort, blessé, une habileté gagnée, guéri, venu ou parti.
     */
    const F = T.fil, k = getPlayerKey;
    const filDe = i => {
      const js = Object.values(rosterDe(T, i)).filter(Boolean), pris = ok => F.pris.filter(ok);
      return [
        ...js.filter(p => estMort(T, p)).map(p => [p, 'mal', '†', 'mort, parti du tournoi']),
        ...js.filter(p => !estMort(T, p) && estBlesse(T, p)).map(p => [p, 'mal', '✚', 'rate le prochain match']),
        ...js.filter(p => F.gagnees.has(k(p))).map(p => [p, '', '★', habTxt(F.gagnees.get(k(p)))]),
        ...pris(x => x.club === i && x.quoi === 'guerir').map(x => [x.p, 'bien', '✚', 'guéri']),
        ...pris(x => x.club === i && x.quoi === 'reserviste').map(x => [x.p, 'venu', '⇄', `venu ${deNom(esc(T.clubs[x.de].tag))}`]),
        ...pris(x => x.de === i).map(x => [x.p, 'venu', '⇄', `parti chez ${esc(T.clubs[x.club].tag)}`]),
      ].map(([p, genre, ico, dit]) => `<li><span class="tr-pastille ${genre}" aria-hidden="true"><i class="rond-visage">${ctx.mug(p)}</i><i>${ico}</i></span><span><b>${esc(nomCourt(p.n || 'Rappel'))}</b><small>${dit}</small></span></li>`).join('');
    };
    volet.innerHTML = `<div class="tr-clubs">${classement(T).map(({ i, c, f }, n) => {
      const fil = filDe(i);
      return `<section class="tr-club${i === MOI ? ' mien' : ''}"><div class="tr-club-tete">${logo(c.tag, 34, c)}<div><h3>${esc(i === MOI || !ctx.long ? c.nom : ctx.long(c.tag))}</h3><small>${i === MOI ? 'Ton club' : esc(c.season || '')} · ${n + 1}<sup>${n ? 'e' : 'er'}</sup></small></div>
        <div class="tr-club-fiche"><b>${f.V}-${f.D}</b><small>${f.BP} BP · ${f.BC} BC</small></div></div>
        ${fil ? `<ul>${fil}</ul>` : '<p class="tr-note">Aucun blessé, aucune récompense.</p>'}</section>`;
    }).join('')}</div>`;
  }

  let enFermeture = false;
  function rendre(ouvrir = true) {
    // LA SAUVEGARDE SUIT LE RENDU, et c'est le seul endroit qui l'appelle :
    // rien ne bouge dans un tournoi sans redessiner, alors que semer l'appel
    // dans `finirJournee`, `finirRonde` et la fin d'un match sur table ferait
    // trois endroits à ne pas oublier au prochain bouton.
    if (onAvance) onAvance(T);
    dessinerTete(); dessinerCarte(); dessinerActions(); dessinerBarre(); dessinerVolet();
    const vue = (ONGLETS().find(o => o.cle === onglet) || {}).page || '';
    const sheet = modal.querySelector('.hub-sheet');
    if (sheet) sheet.dataset.vue = vue;
    signalerVue();
    // Une récompense t'attend après ton match : l'écran du choix s'ouvre de lui-même (le ✕ le remet à plus tard).
    if (ouvrir && !enFermeture && choixEnAttente(T, MOI)) ouvrirChoix();
  }

  // LA COQUILLE (S67) : la barre du jeu ouvre les volets du tournoi.
  const hub = { onglets: () => ONGLETS(), montrer: cle => { onglet = cle; rendre(); }, courant: () => onglet };
  inscrireHub(hub);

  /* ---------- avancer ---------- */

  /** Joue les matchs de la journée que tu ne joues pas, puis passe à la suite. */
  function finirJournee() { avancerJournee(T); rendre(); }

  function finirRonde() { avancerRonde(T); rendre(); }

  /** Le match joué sur table, puis la suite de la journée ou de la ronde. */
  function jouerLeMien(mt) {
    // Tu joues TOUJOURS du côté A : tu attaques vers le haut, à toutes les
    // périodes. Un plateau qui se retourne, c'est un joueur qui se trompe de
    // filet à la deuxième.
    const advI = mt.a === MOI ? mt.b : mt.a;
    const A = surTable(T, MOI, 'A');
    const B = surTable(T, advI, 'B');
    const serie = !!T.series;
    ouvrirTable({
      A, B, graine: mt.graine, ctx, periodes: T.periodes, tours: T.tours, avecFil: T.avecFil, passifs: T.passifs,
      titre: serie ? (T.series.ronde === 0 ? 'Demi-finale' : 'Finale') : `Journée ${mt.j + 1}`,
      sousTitre: `${T.clubs[MOI].nom} contre ${T.clubs[advI].nom}`,
      onTermine: r => {
        finirMonMatch(T, mt, r, MOI);
        if (serie) finirRonde(); else finirJournee();
      },
    });
  }

  /* ---------- les clics ---------- */
  const clic = ev => {
    const t = ev.target;
    const o = t.closest('[data-onglet]');
    if (o) { onglet = o.dataset.onglet; rendre(); return; }
    const nv = t.closest('[data-niveau]');
    if (nv && ctx.choisirNiveau) { ctx.choisirNiveau(nv.dataset.niveau); dessinerActions(); return; }
    if (t.closest('.hub-choisir')) { ouvrirChoix(); return; }
    if (t.closest('.hub-jouer')) { const mt = monMatch(); if (mt) jouerLeMien(mt); return; }
    if (t.closest('.hub-sauter')) {
      const mt = monMatch();
      if (mt) { jouerAuto(T, mt, !T.series); if (T.series) finirRonde(); else finirJournee(); }
      return;
    }
    if (t.closest('.hub-suite') || t.closest('.hub-close')) { fermer(); }
  };
  modal.addEventListener('click', clic);

  function fermer() {
    // Fermer, c'est jouer le reste : le tournoi va au bout, comme une saison. Tes récompenses restantes ne se prennent
    // pas pour toi (jamais au hasard, JP, Q4) : qui laisse jouer le reste laisse aussi les choix.
    enFermeture = true;
    fermerChoix();
    let garde = 0;
    while (T.champion == null && garde++ < 40) {
      if (!T.series) finirJournee(); else finirRonde();
    }
    // Fermer ne redessine pas : c'est le seul chemin que `rendre` ne couvre pas.
    if (onAvance) onAvance(T);
    modal.removeEventListener('click', clic);
    retirerHub(hub);
    modal.style.display = 'none';
    document.body.style.overflow = '';
    onTermine(T);
  }

  if (close) close.setAttribute('aria-label', 'Laisser jouer le reste du tournoi');
  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';
  rendre();
}
