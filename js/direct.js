/**
 * UN MATCH EN DIRECT.
 *
 * Le moteur a déjà joué chaque match lancer par lancer et gardé sa feuille
 * (`playGame`, js/sim.js). Ce module ne décide de rien : il REJOUE la
 * feuille dans le temps, un événement à la fois, pour que le résultat se
 * découvre comme à la télé plutôt que d'un coup dans un tableau. Le mystère
 * tient à une seule chose : on ne montre rien avant que l'horloge y arrive.
 *
 * On n'y entre plus d'office. L'écran de saison et l'écran des séries
 * (js/saison.js) proposent « Regarder le match » pour le prochain match de
 * ta formation ; le reste de la journée ou de la ronde se lit en tableau.
 * Un seul match à la fois, saison ou séries, c'est la même diffusion.
 *
 * Ce que la feuille porte : les buts avec leur instant, leur marqueur, leurs
 * passeurs et le gardien battu ; chaque lancer, daté, avec son tireur et le
 * gardien ; les punitions. Une feuille plus ancienne (partie sauvegardée)
 * n'a que les comptes de tirs par période, et on date les arrêts nous-mêmes,
 * au hasard dans leur période et de façon DÉTERMINISTE (graine sur le
 * match) : rejouer un match redonne la même diffusion.
 *
 * Le module est aveugle aux données du jeu : il reçoit dans `ctx` les
 * fonctions d'affichage de js/game.js (noms, écussons, échappement).
 */

import { periodeDe, BAGARRE_JAMBES, ELAN_DUREE } from './sim.js';
import { tempsRestant, NOM_PERIODE, profil, motDeBlessure } from './recit.js';
import { commentateur, nomDeMicro } from './commentaire.js';
import { causeDuBut } from './causes.js';
import { passifsDesButs, motDuPassif } from './passifs.js';
import { jouerSon } from './sons.js';
import { troisEtoiles } from './entracte.js';
import { poserLePointage, motDePeriode, onglets as barreDOnglets, comparer, parPeriode, etoiles, titreDeFin, bascule } from './pointage.js';
import { allumerLeBut } from './mouvement.js';
import { ord, ordF, cap, nom, varsEquipe, generateur, poser, adverse as autre, nomCourt, phraseDeClubs } from './util.js';
import { creerGlace } from './glace.js';

/*
 * L'HORLOGE DESCEND. Un tableau indicateur de hockey compte à rebours,
 * 20:00 vers 0:00, et le fil du direct dit le temps qu'il restait quand le
 * but est entré — c'est ce qu'on voit à la télé. La feuille officielle du
 * sommaire, elle, garde le temps écoulé (js/bilan.js) : les deux conventions
 * existent dans la vraie ligue, chacune à sa place.
 */
/* Un seul direct à la fois : la prolongation des séries, de périodes de vingt minutes, change le tableau (`otLongue`, V19). */
let otLongue = false;
const tempsDeJeu = instant => tempsRestant(instant, otLongue);

/* Une graine, un générateur (celui de js/util.js, V25 A2), assez pour des instants de tirs. */
const rng = generateur;

const AVANT_REPRISE = 1200;   // ms : la bannière du but, avant sa reprise
const VITESSES = [0.5, 1, 2, 4, 8];  // minutes de jeu par seconde réelle
const ETIQ_VITESSE = { 0.5: '×½', 1: '×1', 2: '×2', 4: '×4', 8: '×8' };
const CLE_VITESSE = 'cap82_direct_vitesse';
const CLE_TOUS_TIRS = 'cap82_tous_tirs';   // le fil : les jeux marquants (défaut) ou tous les tirs (S70)
const PAUSE_BUT = 1400;              // ms : l'horloge s'arrête sur un but
const PAUSE_PERIODE = 1100;          // ms : entre deux périodes

/* « ta formation » en tête de phrase devient « Ta formation ». */
/* « Les Oilers l'emportent », « L'Avalanche l'emporte ». */
const emporte = club => cap(phraseDeClubs("{le V} l'{V:emporte|emportent}", { V: club }));
/* « 1er », « 12e » : le rang d'un but ou d'une passe dans les séries ou la saison. */

/*
 * LES ONGLETS DU MATCH. Au match à cartes, ils sont là tout le match : Glace (la patinoire et les joueurs dessous), Sommaire (le fil),
 * Stats (JP, 16 déc. 2026 : *faudrait onglets genre glace, sommaire, stats*). Ailleurs, le direct n'a que son fil. La pause, l'entracte et
 * la fin posent les leurs (js/pointage.js), les mêmes dans tous les modes. `rendre` : { clé : ce qu'elle montre } ; « glace », « fil » et
 * « plan » (tes cartes, js/deck.js) sont déjà à l'écran.
 */
function ongletsDuMatch(modal, rendre) {
  const [barre, stats, feed, etat, glace] = ['.live-onglets', '.live-stats', '.live-feed', '.live-etat', '.live-glace'].map(s => modal.querySelector(s));
  let courant = null, ici = [];
  const montrer = cle => {
    courant = cle;
    barre.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.onglet === cle)));
    feed.hidden = !!cle && cle !== 'fil';
    stats.hidden = !cle || !rendre[cle];
    const a = k => ici.some(o => o[0] === k);
    // Au match à cartes, une classe : le téléphone couché garde la glace à côté du sommaire (style.css).
    const ranger = a('glace') && cle !== 'glace', cartes = !!glace.closest('.debout');
    glace.hidden = ranger && !cartes;
    glace.classList.toggle('live-rangee', ranger && cartes);
    etat.hidden = a('plan') ? cle !== 'plan' : ici.length > 0 && cle !== 'glace';
    stats.innerHTML = rendre[cle] ? rendre[cle]() : '';
    if (cle === 'fil') feed.scrollTop = 0; else stats.scrollTop = 0;
  };
  barre.onclick = ev => { const b = ev.target.closest('[data-onglet]'); if (b) montrer(b.dataset.onglet); };
  return {
    /* `L` : [[clé, mot]] ; sans elle, la barre part et le fil revient. */
    poser(L = []) {
      ici = L;
      barre.innerHTML = barreDOnglets(L, L[0]?.[0]);
      barre.hidden = !L.length;
      montrer(L[0]?.[0] || null);
    },
    rafraichir() { if (rendre[courant]) stats.innerHTML = rendre[courant](); },
  };
}

/**
 * Les événements d'un match, dans l'ordre du temps : les buts de la feuille,
 * les arrêts qu'on date, les fins de période. Le dernier événement est la
 * fin du match, à 60:00 ou sur le but de prolongation.
 */
function evenementsDuMatch(f, graine) {
  const alea = rng(graine);
  const ev = [];
  const finOT = f.ot ? (f.fusillade ? 65 : Math.max(...f.buts.filter(b => b.instant >= 60).map(b => b.instant), 60.5)) : 0;
  // Le journal moderne date chaque lancer et nomme le tireur : on le prend.
  // Une feuille plus ancienne (partie sauvegardée) n'a que les comptes par
  // période, et on date les arrêts nous-mêmes.
  if (f.lancers && f.lancers.length) {
    // LE SEUIL DE DANGER EST CELUI DE LA PÉRIODE (S71, S73) : les 15 % de
    // tirs les plus dangereux de CETTE période, quelle que soit l'époque ou
    // le gardien. Pas du match entier : un choix à l'entracte rejoue la
    // troisième, et un seuil de match aurait changé ce que le fil montrait
    // des deux premières — déjà vues (le smoke l'a attrapé).
    const seuils = new Map();
    for (let per = 1; per <= 4; per++) {
      const ps = f.lancers.filter(l => !l.but && l.p != null && periodeDe(l.instant) === per).map(l => l.p).sort((x, y) => x - y);
      if (ps.length) seuils.set(per, ps[Math.floor(ps.length * (1 - PART_DANGER))]);
    }
    for (const l of f.lancers) if (!l.but) {
      const seuil = seuils.get(periodeDe(l.instant));
      ev.push({ type: 'arret', cote: l.cote, instant: l.instant, tireur: l.tireur, gardien: l.gardien, p: l.p, special: l.special, mode: l.mode, acc: l.acc, pose: l.pose,
        danger: seuil != null && l.p != null ? l.p >= seuil : null });
    }
  } else for (const cote of ['A', 'B']) {
    for (let per = 1; per <= 4; per++) {
      const buts = f.buts.filter(b => b.cote === cote && periodeDe(b.instant) === per).length;
      const arrets = Math.max(0, (f.tirs[cote][per] || 0) - buts);
      const debut = (per - 1) * 20;
      const duree = per === 4 ? Math.max(0.2, finOT - 60 - 0.05) : 20;
      for (let i = 0; i < arrets; i++) {
        ev.push({ type: 'arret', cote, instant: debut + alea() * duree });
      }
    }
  }
  for (const b of f.buts) ev.push({ type: 'but', cote: b.cote, instant: b.instant, but: b });
  for (const x of (f.punitions || [])) {
    ev.push({ type: 'punition', cote: x.cote, instant: x.instant, joueur: x.joueur, tiree: x.tiree, minutes: x.minutes });
    // La fin de la mineure, quand elle est allée au bout : le puni revient.
    // Fermée par un but, c'est le but qui le dit. Une feuille d'avant
    // (sans `fin`) se contente des deux minutes.
    const fin = x.fin ?? (x.instant + x.minutes);
    if (!x.butAN && fin < 60) ev.push({ type: 'finPunition', cote: x.cote, instant: fin + 1e-4, joueur: x.joueur });
  }
  // LES BLESSURES (S80) : datées sur la feuille, après la dernière action du blessé ce soir-là.
  for (const x of (f.blessures || [])) ev.push({ type: 'blessure', cote: x.cote, instant: x.instant, joueur: x.joueur, matchs: x.matchs, genre: x.genre });
  // LE JEU PHYSIQUE (1.0) : les coups marquants, les bagarres, les mêlées, datés sur la feuille.
  // Les blocs (oct. 2026) ne se racontent pas un à un au direct : quinze par match, c'est du bruit ; ils sont dans la feuille complète du sommaire.
  for (const x of (f.physique || []).filter(x => x.type !== 'bloc')) ev.push({ type: x.type, cote: x.cote, instant: x.instant, joueur: x.joueur, cible: x.cible, gagnant: x.gagnant, minutes: x.minutes });
  for (let per = 1; per <= 3; per++) ev.push({ type: 'periode', per, instant: per * 20 - 1e-6 });
  // Les tirs de barrage (V19) : après cinq minutes sans but, avant la fin.
  if (f.fusillade) ev.push({ type: 'tb', instant: 65 + 1e-6 });
  ev.push({ type: 'fin', instant: f.ot ? finOT + (f.fusillade ? 2e-6 : 1e-6) : 60 });
  ev.sort((x, y) => x.instant - y.instant);
  return ev;
}

/*
 * LE FIL RACONTE LES JEUX, PAS LES LANCERS (S70). JP : *pas mettre tous les
 * tirs par défaut, juste les jeux dangereux ou beaux jeux défensifs, les
 * arrêts, décrits. Possibilité de voir tous les tirs aussi. Aussi, les buts
 * plus faciles à voir versus les tirs.*
 *
 * Le moteur note sur chaque lancer sa chance d'entrer (`p`) et l'action
 * spéciale qu'il porte. Mesuré sur une saison : une cinquantaine d'arrêts par
 * match, le médian à 9 %. Dans les PART_DANGER tirs les plus dangereux DE LA
 * PÉRIODE (un seuil absolu vidait le fil des époques à faible pointage), ou au
 * bout d'une action spéciale, l'arrêt est un JEU DANGEREUX, raconté ; une
 * action étouffée ou un tir de loin en avantage numérique est un BEAU JEU
 * DÉFENSIF ; le reste est un tir, caché tant qu'on ne demande pas tous les
 * tirs. Une feuille d'avant (sans `p`) garde un arrêt sur quatre.
 */
/* Le style d'un tireur, dans les mots des banques du commentateur. */
const STYLE_MICRO = { canonnier: 'canon', fabricant: 'fab', rapide: 'rapide', tireur: 'tireur' };
const PART_DANGER = 0.15;
const SEUIL_DANGER = 0.16;   // le repli, pour une feuille qui n'a pas de seuil
const SEUIL_BLOQUE = 0.07;
function genreDuTir(e) {
  if (e.special === 'etouffee') return 'defense';
  if (e.mode === 'AN' && e.p != null && e.p < SEUIL_BLOQUE) return 'defense';
  if (e.special === 'reussie') return 'danger';
  if (e.danger != null) return e.danger ? 'danger' : 'tir';
  if (e.p != null) return e.p >= SEUIL_DANGER ? 'danger' : 'tir';
  return Math.floor(e.instant * 1000) % 4 === 0 ? 'danger' : 'tir';
}
/* Les phrases elles-mêmes vivent dans js/commentaire.js : des banques de fragments, montés sans remise. */


/** Les victoires d'une série, en pastilles : ●●○○ contre ●○○○. */
export const pastilles = w => `<span class="live-pastilles">${'●'.repeat(w)}${'○'.repeat(Math.max(0, 4 - w))}</span>`;

/**
 * Diffuse UN match, puis appelle `onTermine` quand on continue (ou qu'on
 * ferme le direct : ce qui n'a pas été regardé est joué d'un coup, rien
 * n'est perdu).
 *
 *   feuille    la feuille du match (buts, lancers, punitions, gardiens)
 *   A, B       les deux équipes, dans l'ordre de la feuille
 *   titre      « Premier tour », « Saison régulière »
 *   sousTitre  « Match 3 », « Journée 12 »
 *   etat       la ligne d'état : « NHL Stars mène 2-1 », « 3-3-0 · 16e »
 *   tally      { wA, wB } pour les pastilles d'une série, sinon rien
 *   graine     un entier : les arrêts d'une feuille sans lancers se datent dessus
 *   avant      le compte des feuilles d'avant (compterFeuilles), pour « (12e but) »
 *   apres      un mot sur ce qui vient après (« La série se poursuit. »), facultatif
 *   ctx        { esc, teamLabel, teamShort, tagCourt, logo, band, mug }
 *   sansSortie un gros match : pas de ✕
 *   passeFerme « Passer à la fin » ferme le direct (le Rogue, un soir ordinaire : son résultat est son sommaire, V34) ;
 *              sans elle, il mène au sifflet final et à « Continuer »
 *   moteur     le match à cartes (js/deck.js `suivreLeDeck`) : `lignes()` les entrées de cartes à mêler au fil, `surTemps(t)`
 *              suit l'horloge, `jeu(t)` ce que la glace montre, `carton()` le carton de fin, `humain` le côté joué. Sans lui, rien ne change.
 */
/*
 * LES ENTRACTES D'UN GROS MATCH (V25) : `pauses`, les fins de période où le direct marque une pause — le pointage, une
 * touche. Rien ne s'y décide : la feuille est jouée. Le Rogue s'en sert pour ses gros matchs (le rival, une affiche, une
 * élite avec son enjeu, les séries) depuis le 25 nov. 2026, où son match est revenu au direct (js/run-jeu.js).
 */
export function diffuserMatch({ feuille: f, A, B, titre = '', sousTitre = '', etat: etatTexte = '', tally = null, graine = 1, avant = new Map(), apres = '', ctx, onTermine, pauses = null, sansSortie = false, passeFerme = false, moteur = null, reprises = null, tireurs = false, aSurveiller = '', passifs = false }) {
  const modal = document.getElementById('liveModal');
  if (!modal || !f) { onTermine(); return; }
  const $ = id => modal.querySelector(id);
  const sesPassifs = passifs ? passifsDesButs(f) : new Map();   // le 82-0 : le nom du passif sous le but (js/passifs.js)
  const board = $('.live-board'), feed = $('.live-feed'),
    controls = $('.live-controls'), etat = $('.live-etat'), sous = $('.live-sous'), titreFin = $('.live-titre'), rond = $('.live-pause');

  // LES JEUX MARQUANTS OU TOUS LES TIRS (S70) : le choix tient d'un match à l'autre ; il se fait à la pause, onglet Réglages.
  let tous = false;
  try { tous = localStorage.getItem(CLE_TOUS_TIRS) === '1'; } catch { /* stockage fermé : les jeux marquants */ }
  feed.classList.toggle('tous', tous);

  let vitesse = Number(localStorage.getItem(CLE_VITESSE)) || 2;
  if (!VITESSES.includes(vitesse)) vitesse = 2;

  let timer = null, termine = false, enPause = false, fini = false, enArret = false, rapide = false, pauseDePeriode = false, arret = null, aRevoir = null, enReprise = false;
  const stop = () => { if (timer) { cancelAnimationFrame(timer); timer = null; } };
  const cartes = !!(moteur && moteur.jeu);
  const onglets = ongletsDuMatch(modal, { match: () => statsDuMatch(), stats: () => statsDuMatch(), etoiles: () => etoilesDuSoir(), buts: () => butsDuSoir(), reglages: () => bascule('tous', 'Tous les tirs', 'sinon, le fil garde les buts, les gros arrêts et la défense', tous) });
  /* Où en est le direct : « jeu », « pause », « entracte » ou « fin ». La feuille s'habille là-dessus (style.css, `[data-etat]`). */
  const passerA = quoi => {
    modal.dataset.etat = quoi;
    rond.textContent = quoi === 'jeu' ? '॥' : '‹';
    rond.setAttribute('aria-label', { jeu: 'Pause', pause: 'Reprendre', entracte: 'Période suivante', fin: 'Continuer' }[quoi]);
    titreFin.hidden = quoi !== 'fin';
    onglets.poser(quoi === 'fin' ? [['etoiles', 'Étoiles'], ['buts', 'Buts'], ['match', 'Chiffres'], ['fil', 'Le fil']]
      : quoi !== 'jeu' ? [['match', 'Match'], ['buts', 'Buts'], cartes ? ['plan', 'Ton plan'] : ['fil', 'Le fil'], ['reglages', 'Réglages']]
        : cartes ? [['glace', 'Glace'], ['fil', 'Sommaire'], ['stats', 'Stats']] : []);
  };
  const fermer = () => {
    if (termine) return;
    termine = true;
    stop();
    reprises?.fermer();
    window.removeEventListener('keydown', clavier);
    modal.style.display = 'none';
    document.body.style.overflow = '';
    onTermine();
  };
  // ॥ met en pause ; ‹ ramène d'où on vient : au jeu, à la période suivante, à la suite du match. ? arrête l'horloge, et le jeu ouvre ses règles.
  rond.onclick = () => ({ jeu: () => pauser(true), pause: () => pauser(false), entracte: periodeSuivante, fin: fermer }[modal.dataset.etat]());
  $('.mt-regles').onclick = () => { if (modal.dataset.etat === 'jeu') pauser(true); };
  $('.live-stats').onclick = ev => {
    if (!ev.target.closest('[data-mt="tous"]')) return;
    tous = !tous;
    try { localStorage.setItem(CLE_TOUS_TIRS, tous ? '1' : '0'); } catch { /* rien à retenir */ }
    feed.classList.toggle('tous', tous);
    onglets.rafraichir();
    $('[data-mt="tous"]').focus({ preventScroll: true });
  };
  // La barre d'espace met en pause et repart, comme un lecteur vidéo ; Échap passe par le retour (js/game.js).
  const clavier = ev => {
    if (ev.key !== ' ' || ev.target.closest('input, textarea, select') || document.body.classList.contains('regles-ouvertes')) return;
    if (!['jeu', 'pause'].includes(modal.dataset.etat) || ev.target.closest('.live-onglets, .live-stats')) return;
    ev.preventDefault();
    pauser(!enPause);
  };
  window.addEventListener('keydown', clavier);

  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';

  const boutons = html => { controls.innerHTML = html; };
  const ligne = (cls, html, style = '') => {
    const el = document.createElement('div');
    el.className = `live-ligne ${cls}`;
    if (style) el.setAttribute('style', style);
    // Une ligne sans horodatage (le début, une période, les cartes) est UN texte :
    // en flex, ses nœuds nus devenaient cinq colonnes (S74, l'agent de test).
    el.innerHTML = /^\s*<span class="live-tps">/.test(html) ? html : `<span class="live-txt">${html}</span>`;
    feed.prepend(el);
  };

  const equipe = cote => (cote === 'A' ? A : B);
  const gardien = cote => (cote === 'A' ? f.gardienB : f.gardienA);   // le gardien qui FAIT face au tir
  /*
   * UN NOM DU FIL SE CLIQUE. `ctx.fiche` vient de js/game.js et ouvre la
   * fiche du joueur avec ce qu'il a fait JUSQU'ICI — l'écran qui a ouvert le
   * direct décide de la portée (la saison révélée, les séries révélées, ou
   * tout, au bilan). Sans elle, le nom reste du texte : le fil ne casse pas.
   * Le gardien porte le chandail de l'AUTRE camp que le tireur, d'où `cote`.
   */
  const nomLie = (p, cote) => (ctx.fiche && p ? ctx.fiche(p, equipe(cote), ctx.esc(nom(p))) : ctx.esc(nom(p)));
  /* Les couleurs de l'équipe qui tire, posées sur la ligne du fil. */
  const couleurs = cote => varsEquipe(ctx.band(equipe(cote).tag, equipe(cote)));

  /* Le pointage est celui de tous les modes (js/pointage.js). Au but, la case du chiffre s'allume pendant que le chiffre roule (style.css,
     `.pt-buts.flash`). L'année d'un club (« '76 »), quand son sigle la dit, se lit dessous. */
  const auPointage = t => { const b = ctx.band(t.tag, t), [tag, an] = ctx.tagCourt(t).split(' '); return { tag, an, nom: ctx.teamLabel(t), bg: b.duel, ink: b.duelInk, ecu: ctx.logo(t.tag, 26, t) }; };
  const majPointage = poserLePointage(board, auPointage(A), auPointage(B));

  const ev = evenementsDuMatch(f, graine).concat(moteur ? moteur.lignes() : []).sort((x, y) => x.instant - y.instant);
  /*
   * LA GLACE (js/glace.js ; JP : *j'aime bien de voir les tirs sur la glace apparaître*) : un point par tir, posé à son
   * moment ; sa position est illustrative (le danger du lancer, les icônes du tireur, l'accord de son trio, le texte du
   * sommaire). Sans conteneur (un autre écran), rien.
   */
  const zoneGlace = modal.querySelector('.live-glace');
  const glace = zoneGlace ? (zoneGlace.hidden = false, creerGlace(zoneGlace, { couleurs: { A: ctx.band(A.tag, A).duel, B: ctx.band(B.tag, B).duel }, nomDe: p => (p && p.n ? nomCourt(p.n) : ''), visage: (moteur || tireurs) && ctx.mug ? ctx.mug : null, tireurs, tags: { A: ctx.esc(ctx.tagCourt(A)), B: ctx.esc(ctx.tagCourt(B)) }, debout: cartes && !matchMedia('(max-height: 700px) and (max-width: 999px), (orientation: landscape) and (min-width: 1000px) and (max-height: 820px)').matches ? moteur.humain : null })) : null;
  // Le match à cartes se joue sur une glace debout, le banc à côté (JP, 15 déc. 2026) ; les autres directs gardent la glace couchée. Sur un écran court (sous 700 px
  // de haut, moins de 1000 de large ; V36, tranche 5), elle se couche aussi, et garde toute sa largeur.
  // Pareil sur la tablette couchée et le portable court (26 déc. 2026). Décidé à l'ouverture.
  modal.querySelector('.live-sheet').classList.toggle('debout', cartes);
  modal.querySelector('.live-sheet').classList.toggle('tireurs', tireurs);
  /*
   * LES SONS DU DIRECT (S74b) : la sirène d'un but, le sifflet d'une punition
   * et d'une fin de période, un coup mat sur un arrêt dangereux — ceux du
   * plateau (js/sons.js), coupés par l'option « Sons ». Pas pendant l'avance
   * rapide (« Fin du match », la reprise à 40:00) : la sirène douze fois de
   * suite n'annonce rien.
   */
  let muet = false;
  const son = n => { if (!muet) jouerSon(n); };
  // LE COMMENTATEUR (S70) : des banques de fragments montés au hasard de la
  // graine, sans remise — le même match se redit pareil, deux matchs jamais.
  const com = commentateur(graine);
  const butsCeSoir = new Map();
  const serre = t => t >= 55 && Math.abs(gA - gB) <= 1;
  otLongue = !!f.otLongue;
  let iEv = 0, t = 0, gA = 0, gB = 0, tA = 0, tB = 0, pause = 0, dernier = performance.now();
  // LE XIÈME BUT. Le compte d'avant ce match, cloné : chaque but l'avance,
  // et le fil dit « (12e but) », « (8e passe) ». L'écran qui nous a appelés
  // garde le sien intact et cumule la feuille lui-même après.
  const compte = new Map([...avant].map(([p, c]) => [p, { ...c }]));
  const avancer = (p, cle) => { let c = compte.get(p); if (!c) { c = { g: 0, a: 0, pts: 0 }; compte.set(p, c); } c[cle]++; return c[cle]; };
  /* Les statistiques du match, tenues au fil des événements. */
  const st = { tirs: { A: [0, 0, 0, 0, 0], B: [0, 0, 0, 0, 0] }, buts: [], arrets: { A: 0, B: 0 }, pun: { A: 0, B: 0 }, anOcc: { A: 0, B: 0 }, anButs: { A: 0, B: 0 }, coups: { A: 0, B: 0 } };
  /* Les fenêtres d'avantage : [début, fin, côté qui en profite]. La fin est
     celle que le moteur a jouée (la mineure entière, ou le but en avantage
     qui l'a fermée) ; une feuille d'avant la retrouve par le but. */
  const fenetres = (f.punitions || []).map(x => {
    const profite = x.cote === 'A' ? 'B' : 'A';
    if (x.fin != null) return [x.instant, x.fin, profite];
    const but = f.buts.find(b => b.an && b.cote === profite && b.instant >= x.instant && b.instant <= x.instant + x.minutes);
    return [x.instant, but ? but.instant : x.instant + x.minutes, profite];
  });

  /* La ligne sous le pointage : les tirs, l'avantage en cours, et à droite ce que ce match est. */
  sous.innerHTML = `<b class="live-situation" hidden></b><span class="live-tirs"></span><span class="live-contexte"><span class="live-ronde">${ctx.esc(titre)}</span>${sousTitre ? `<span>${ctx.esc(sousTitre)}</span>` : ''}${tally ? `<span class="live-tally" aria-label="${ctx.esc(cap(etatTexte))}">${pastilles(tally.wA)} ${pastilles(tally.wB)}</span>` : etatTexte ? `<span class="live-serie">${ctx.esc(cap(etatTexte))}</span>` : ''}</span>`;
  const [situation, tirsVus] = ['.live-situation', '.live-tirs'].map(x => sous.querySelector(x));
  feed.innerHTML = aSurveiller;   // le fil se pose par-dessus : au coup d'envoi il remplit l'écran, puis il descend
  etat.innerHTML = '';
  ligne('debut', `${ctx.esc(com.debut())} <b>${ctx.esc(cap(ctx.teamShort(A)))}</b> contre <b>${ctx.esc(ctx.teamShort(B))}</b>${titre ? `, ${ctx.esc(titre.toLowerCase())}` : ''}${sousTitre ? `, ${ctx.esc(sousTitre.toLowerCase())}` : ''}.`);

  const lesPeriodes = () => [1, 2, 3, 4].filter(k => k < 4 || st.tirs.A[4] + st.tirs.B[4] > 0);
  const motsDesPeriodes = () => lesPeriodes().map(k => (k === 4 ? 'Prol.' : k));
  const statsDuMatch = () => {
    const per = lesPeriodes(), arrets = (g, n, contre) => (g ? `${n} sur ${n + contre}` : '—'), coups = c => Math.round(f.coups[c] * Math.min(1, t / 60));
    return `${comparer([[gA, 'Buts', gB], [tA, 'Tirs', tB], [`${st.anButs.A} en ${st.anOcc.A}`, 'Avantage numérique', `${st.anButs.B} en ${st.anOcc.B}`],
      ...(f.coups ? [[coups('A'), 'Mises en échec', coups('B')]] : []), [st.pun.A, 'Punitions', st.pun.B],
      [arrets(f.gardienA, st.arrets.A, gB), 'Arrêts', arrets(f.gardienB, st.arrets.B, gA)], ...(f.gardienA && f.gardienB ? [[nomLie(f.gardienA, 'A'), 'Devant le filet', nomLie(f.gardienB, 'B')]] : [])])}
      ${parPeriode(motsDesPeriodes(), [['A', A, tA], ['B', B, tB]].map(([c, T, n]) => ({ mot: `Tirs, ${ctx.esc(ctx.tagCourt(T))}`, n: per.map(k => st.tirs[c][k]), total: n })))}`;
  };
  const butsDuSoir = () => (st.buts.length ? st.buts.map((x, i) => `${i && periodeDe(st.buts[i - 1].instant) === periodeDe(x.instant) ? '' : `<div class="live-but-per">${NOM_PERIODE[periodeDe(x.instant)]}</div>`}<div class="live-but-ligne but-eq" style="${couleurs(x.cote)}"><span class="live-tps">${tempsDeJeu(x.instant)}</span>${ctx.logo(equipe(x.cote).tag, 13, equipe(x.cote))}<span><b>${nomLie(x.marqueur, x.cote)}</b> (${ord(x.nG)} but)${x.aides.length ? `, ${x.aides.map(a => `${nomLie(a.p, x.cote)} (${ordF(a.n)} passe)`).join(', ')}` : ''}${x.an ? ' · AN' : x.dn ? ' · DN' : ''} <span class="live-score">${x.score}</span></span></div>`).join('') : '<p class="live-vide">Aucun but pour l\'instant.</p>');
  /* À la fin : les trois étoiles, puis les buts par période. */
  const etoilesDuSoir = () => {
    const per = lesPeriodes(), n = c => per.map(k => st.buts.filter(x => x.cote === c && periodeDe(x.instant) === k).length);
    return `${etoiles(troisEtoiles(f, A, B).map(x => ({ visage: ctx.mug ? ctx.mug(x.p) : '', nom: nomLie(x.p, x.t === A ? 'A' : 'B'), dit: `${ctx.esc(ctx.teamShort(x.t))} · ${ctx.esc(x.ligne)}` })))}
      ${parPeriode(motsDesPeriodes(), [['A', A, gA], ['B', B, gB]].map(([c, T, g]) => ({ mot: ctx.esc(ctx.teamShort(T)), n: n(c), total: g })))}`;
  };

  const horloge = () => {
    // Sans prolongation, 60:00 est la fin de la 3e période (0:00 au
    // tableau), pas le début de la 4e.
    const enOT = f.ot && t >= 60;
    // Arrêté au deuxième entracte (t = 40), c'est la FIN de la 2e — pas la
    // 3e à 20:00, qui annonçait une période pas encore jouée (QA S74b).
    // Le duel (V9) s'arrête aussi au premier entracte (t = 20) : c'est la fin de la 1re.
    const entracte = pauseDePeriode && enArret && t >= arret && t < 60;
    const per = enOT ? 4 : t >= 60 ? 3 : entracte ? arret / 20 : periodeDe(t);
    const temps = (!enOT && t >= 60) || entracte ? '00:00' : tempsDeJeu(otLongue ? t : Math.min(t, 64.999));
    // L'avantage en cours : la fenêtre de deux minutes d'une punition, ou
    // moins si un but l'a fermée — c'est le tableau indicateur qui le dit.
    const an = fenetres.find(([a, b]) => t >= a && t < b);
    const reste = an ? Math.max(0, Math.ceil((an[1] - t) * 60 / 5) * 5) : 0;
    return { per: fini ? (f.fusillade ? 'barrage' : f.ot ? 'prol.' : '3 pér.') : per === 4 ? 'prol.' : motDePeriode(per), temps: fini ? 'Final' : temps,
      situation: an && !fini ? `Avantage ${ctx.tagCourt(equipe(an[2]))}, ${Math.floor(reste / 60)}:${String(reste % 60).padStart(2, '0')}` : '' };
  };
  const majBoard = () => {
    const h = horloge();
    // À chaque image, mais écrit seulement ce qui a changé (`poser`) : sept nœuds refaits 60 fois par seconde sinon.
    majPointage({ A: gA, B: gB, temps: h.temps, per: h.per });
    poser(tirsVus, `Tirs ${tA} à ${tB}`);
    poser(situation, h.situation);
    if (situation.hidden === !!h.situation) situation.hidden = !h.situation;
    if (moteur) {
      const court = moteur.surTemps(t);
      if (glace) { glace.jouer(moteur.jeu(t), t, vitesse); glace.boost(court); }
    }
  };

  const appliquer = e => {
    // Au match à cartes, une entrée de carte (deux cartes jouées, une tentative) entre dans le même fil ; ta carte se lit sous la glace (js/deck.js).
    if (e.type === 'carte') {
      ligne(`${e.passif ? 'jeu-passif' : 'jeu-carte'} ${e.cote === 'A' ? 'a' : e.cote === 'B' ? 'b' : 'deux'}${e.fort ? ' fort' : ''}`, `<span class="live-tps">${tempsDeJeu(Math.min(e.instant, 64.999))}</span>${e.cote ? ctx.logo(equipe(e.cote).tag, 13, equipe(e.cote)) : ''}<span>${e.html}</span>`, e.cote ? couleurs(e.cote) : '');
      return muet ? 0 : e.pause || 0;
    }
    // Un moment que la glace joue en entier (un but, un arrêt dangereux, une mise en échec, une punition) : elle se pose d'abord sur la seconde d'avant, pour que ses acteurs y soient.
    const moment = e.type === 'but' || (e.type === 'arret' && e.danger) || e.type === 'coup' || e.type === 'bagarre' || e.type === 'melee' || e.type === 'punition';
    if (glace && !muet && (moment || e.type === 'arret') && moteur && moteur.jeu && vitesse < 4) {
      // Un tir se prend dans la zone adverse : la glace y pose le club qui tire, son tireur la rondelle au bâton, même si la lecture d'une seconde avant le voyait ailleurs.
      const L = moteur.jeu(Math.max(0, e.instant - 1 / 60)), tir = e.type === 'arret' || e.type === 'but', qui = e.type === 'but' ? e.but && e.but.marqueur : e.tireur;
      glace.jouer(L && tir ? { ...L, cote: e.cote, phase: 'tir', porteur: qui || L.porteur } : L, e.instant, vitesse, true);
    }
    if (glace && (e.type === 'arret' || e.type === 'but')) glace.ajouter(e, { muet });
    if (glace && !muet && moment && e.type !== 'arret' && e.type !== 'but') glace.signaler(e);
    if (e.type === 'arret') {
      if (e.cote === 'A') tA++; else tB++;
      st.tirs[e.cote][periodeDe(Math.min(e.instant, 64.999))]++;
      st.arrets[e.cote === 'A' ? 'B' : 'A']++;
      if (e.pose && moteur) return 0;   // le tir né d'une carte est raconté par l'entrée de sa carte, une seule ligne
      const g = e.gardien || gardien(e.cote);
      const genre = genreDuTir(e);
      const t = e.tireur ? `<b>${nomLie(e.tireur, e.cote)}</b>` : ctx.esc(ctx.teamShort(equipe(e.cote)));
      const gg = g ? `<b>${nomLie(g, autre(e.cote))}</b>` : 'le gardien';
      const att = ctx.esc(ctx.teamShort(equipe(e.cote))), def = ctx.esc(ctx.teamShort(equipe(autre(e.cote))));
      const cGard = autre(e.cote);
      // CE QUE LE COMMENTATEUR SAIT DU JEU (S71) : le poste et le style du tireur,
      // l'accord de sa ligne, la situation, ses buts de la saison.
      const style = e.tireur ? STYLE_MICRO[profil(e.tireur)] || null : null;
      const contexte = { t, g: gg, att, def, nArrets: st.arrets[cGard], r: tempsDeJeu(e.instant), serre: serre(e.instant),
        poste: e.tireur && /^(D|LD|RD)$/.test(e.tireur.p) ? 'D' : 'F', style, acc: e.acc || null, mode: e.mode === 'AN' || e.mode === 'DN' ? e.mode : null,
        butsSaison: e.tireur ? ((compte.get(e.tireur) || {}).g || 0) : 0,
        pousse: (e.cote === 'A' ? gA < gB : gB < gA) && e.instant >= 40,
        blanchissage: e.instant >= 40 && (cGard === 'A' ? gB : gA) === 0 };
      if (genre === 'danger') son('arret');
      if (genre === 'defense') {
        const mots = e.special === 'etouffee' ? com.defense(contexte) : com.bloque(contexte);
        ligne(`arret defense ${autre(e.cote) === 'A' ? 'a' : 'b'}`, `<span class="live-tps">${tempsDeJeu(e.instant)}</span>${ctx.logo(equipe(autre(e.cote)).tag, 13, equipe(autre(e.cote)))}
          <span><b class="live-jeu-mot">❄ DÉFENSE</b> ${mots}</span>`, couleurs(autre(e.cote)));
      } else if (genre === 'danger') {
        const mots = e.special === 'reussie' ? com.sequence(contexte) : com.arret(contexte);
        ligne(`arret danger ${e.cote === 'A' ? 'a' : 'b'}`, `<span class="live-tps">${tempsDeJeu(e.instant)}</span>${ctx.logo(equipe(autre(e.cote)).tag, 13, equipe(autre(e.cote)))}
          <span><b class="live-jeu-mot">🧤 ARRÊT</b> ${mots}</span>`, couleurs(autre(e.cote)));
      } else {
        ligne(`arret mineur ${e.cote === 'A' ? 'a' : 'b'}`, `<span class="live-tps">${tempsDeJeu(e.instant)}</span>${ctx.logo(equipe(e.cote).tag, 13, equipe(e.cote))}
          <span>${com.tir(contexte)}</span>`, couleurs(e.cote));
      }
      return genre === 'tir' ? 0 : glace && moteur && moteur.jeu ? 450 : 250;   // au match à cartes, la glace joue l'arrêt dangereux : le temps de le lire
    }
    if (e.type === 'but') {
      if (e.cote === 'A') { tA++; gA++; } else { tB++; gB++; }
      const b = e.but;
      st.tirs[e.cote][periodeDe(Math.min(b.instant, 64.999))]++;
      if (b.an) st.anButs[e.cote]++;
      const nG = avancer(b.marqueur, 'g');
      const aidesN = b.passeurs.map(p => ({ p, n: avancer(p, 'a') }));
      const aides = aidesN.length ? ` ${aidesN.map((a, i) => `<span class="d-un-bloc">${i ? '' : '('}${nomLie(a.p, e.cote)},</span> ${ordF(a.n)} passe`).join(' ; ')})` : ' (sans aide)';
      st.buts.push({ cote: e.cote, instant: b.instant, marqueur: b.marqueur, nG, aides: aidesN, an: b.an, dn: b.dn, score: `${gA}-${gB}` });
      butsCeSoir.set(b.marqueur, (butsCeSoir.get(b.marqueur) || 0) + 1);
      const micro = com.but({
        but: b, m: nomDeMicro(b.marqueur, ctx.esc), g: b.gardien ? ctx.esc(nomCourt(b.gardien.n)) : 'le gardien',
        eq: ctx.esc(ctx.teamShort(equipe(e.cote))), autre: ctx.esc(ctx.teamShort(equipe(autre(e.cote)))),
        pour: e.cote === 'A' ? gA : gB, contre: e.cote === 'A' ? gB : gA, nMatch: butsCeSoir.get(b.marqueur),
        r: tempsDeJeu(b.instant), tard: b.instant >= 56 && b.instant < 60, ot: b.instant >= 60,
      });
      ligne(`but but-eq ${e.cote === 'A' ? 'a' : 'b'}${b.gagnant ? ' gagnant' : ''}`, `<span class="live-tps">${tempsDeJeu(b.instant)}</span>${ctx.logo(equipe(e.cote).tag, 15, equipe(e.cote))}
        <span><b class="live-but-mot">BUT${b.an ? ' · AN' : b.dn ? ' · DN' : ''}</b> <b>${nomLie(b.marqueur, e.cote)}</b> <span class="live-xe">(${ord(nG)} but)</span>${aides} <span class="live-score">${gA}-${gB}</span> <span class="live-micro">${micro}</span>${(c => (c ? ` <span class="live-cause">Décisif : ${ctx.esc(c)}.</span>` : ''))(causeDuBut(b))}${sesPassifs.has(b) ? ` <span class="live-cause">${ctx.esc(motDuPassif(sesPassifs.get(b)))}.</span>` : ''}</span>`, couleurs(e.cote));
      majBoard();
      // La sirène pour ton but (ou pour tous, entre deux clubs qui ne sont pas le tien) ; leur but tombe à plat.
      son(equipe(e.cote).isPlayer || !(A.isPlayer || B.isPlayer) ? 'but' : 'rate');
      // La reprise après l'entracte rejoue les buts d'avant en muet : ni éclair ni bannière, ils sont déjà vécus.
      if (muet) return 0;
      const cell = board.querySelector(`[data-cote="${e.cote}"]`);
      cell.classList.remove('flash'); void cell.offsetWidth; cell.classList.add('flash');
      // La bannière de but, aux couleurs du marqueur, le temps de la pause : sous le tableau, ou sous la glace quand elle est là (jamais par-dessus le jeu : JP, 18 déc. 2026).
      const ban = document.createElement('div');
      ban.className = 'live-banniere';
      ban.setAttribute('style', couleurs(e.cote));
      // Le visage du marqueur dans la bannière : c'est lui qu'on célèbre.
      ban.innerHTML = `${ctx.mug ? `<span class="live-visage">${ctx.mug(b.marqueur)}</span>` : ''}<span class="live-ban-txt"><span>${b.gagnant ? 'BUT GAGNANT' : 'BUT'}${b.an ? ' · AN' : b.dn ? ' · DN' : ''}</span><b>${ctx.esc(nom(b.marqueur))}</b></span>`;
      (zoneGlace && zoneGlace.offsetParent ? zoneGlace : board).appendChild(ban);
      if (zoneGlace) allumerLeBut(zoneGlace, e.cote);
      // Ton but, ou un but en fin de match, se savoure plus longtemps.
      const p = equipe(e.cote).isPlayer || b.instant >= 56 ? 2200 : PAUSE_BUT;
      ban.style.animationDuration = `${p / 1000 + 0.2}s`;
      setTimeout(() => ban.remove(), p + 200);
      return p;
    }
    if (e.type === 'punition') {
      son('sifflet');
      const puni = equipe(e.cote), profite = equipe(e.cote === 'A' ? 'B' : 'A');
      st.pun[e.cote]++;
      st.anOcc[e.cote === 'A' ? 'B' : 'A']++;
      ligne(`punition ${e.cote === 'A' ? 'a' : 'b'}`, `<span class="live-tps">${tempsDeJeu(e.instant)}</span>${ctx.logo(puni.tag, 13, puni)}
        <span><b class="live-pun-mot">PUNITION · ${e.minutes} MIN</b> ${com.punition({ j: e.joueur ? `<b>${nomLie(e.joueur, e.cote)}</b>` : '', eq: ctx.esc(ctx.teamShort(profite)), autre: ctx.esc(ctx.teamShort(puni)), tard: serre(e.instant) })}${e.tiree ? ` <small class="live-tiree">Tirée par ${nomLie(e.tiree, e.cote === 'A' ? 'B' : 'A')}${/\.$/.test(nom(e.tiree)) ? '' : '.'}</small>` : ''}</span>`, couleurs(e.cote));
      return 500;
    }
    /*
     * UNE BLESSURE (S80). JP : *blessures aux joueurs adverses et de l'équipe
     * dans les matchs, incluant « oh non » notre équipe*. Chez toi, le fil s'arrête
     * une seconde de plus : c'est une mauvaise nouvelle, elle se lit.
     */
    if (e.type === 'blessure') {
      const eq = equipe(e.cote), nous = !!eq.isPlayer;
      const qui = e.joueur ? `<b>${nomLie(e.joueur, e.cote)}</b>` : 'Un joueur';
      ligne(`blessure ${e.cote === 'A' ? 'a' : 'b'}${nous ? ' nous' : ''}`, `<span class="live-tps">${tempsDeJeu(e.instant)}</span>${ctx.logo(eq.tag, 13, eq)}
        <span>${nous ? `<b class="live-bless-mot">😱 OH NON !</b> ${qui} se blesse et rentre au vestiaire : ${ctx.esc(motDeBlessure(e.genre))}.` : `<b class="live-bless-mot">🚑 BLESSURE</b> ${qui} (${ctx.esc(ctx.teamShort(eq))}) quitte le match : ${ctx.esc(motDeBlessure(e.genre))}.`}</span>`);
      return nous ? 1200 : 500;
    }
    /*
     * LE JEU PHYSIQUE (1.0). JP : *tu devrais pouvoir pilonner ou être pilonné ;
     * je veux des batailles et du chamaillage aussi, tout ce qui arrive dans un
     * vrai match et ajoute du drama*. Le coup marquant est raconté ; la bagarre
     * s'arrête une seconde : c'est le moment du match.
     */
    if (e.type === 'coup') {
      const eq = equipe(e.cote), autre_ = equipe(autre(e.cote));
      st.coups[e.cote]++;
      ligne(`coup ${e.cote === 'A' ? 'a' : 'b'}`, `<span class="live-tps">${tempsDeJeu(e.instant)}</span>${ctx.logo(eq.tag, 13, eq)}
        <span><b class="live-coup-mot">MISE EN ÉCHEC</b> ${com.coup({ j: `<b>${nomLie(e.joueur, e.cote)}</b>`, c: `<b>${nomLie(e.cible, autre(e.cote))}</b>`, eq: ctx.esc(ctx.teamShort(eq)), autre: ctx.esc(ctx.teamShort(autre_)) })}</span>`, couleurs(e.cote));
      son('echec');
      return 400;
    }
    if (e.type === 'bagarre') {
      const a = e.joueur, b = e.cible, g = e.gagnant;
      st.pun.A++; st.pun.B++;
      const gagnant = g ? (g === 'A' ? a : b) : null, perdant = g ? (g === 'A' ? b : a) : null;
      ligne(`bagarre${g ? ` ${g === 'A' ? 'a' : 'b'}` : ''}${g && equipe(g).isPlayer ? ' nous' : ''}`, `<span class="live-tps">${tempsDeJeu(e.instant)}</span>${ctx.logo(A.tag, 13, A)}${ctx.logo(B.tag, 13, B)}
        <span><b class="live-bag-mot">BAGARRE</b> ${com.bagarre({ j: `<b>${nomLie(a, 'A')}</b>`, c: `<b>${nomLie(b, 'B')}</b>`, g: gagnant ? `<b>${nomLie(gagnant, g)}</b>` : null, p: perdant ? nomLie(perdant, autre(g)) : null,
          eq: g ? ctx.esc(ctx.teamShort(equipe(g))) : null, autre: g ? ctx.esc(ctx.teamShort(equipe(autre(g)))) : null })} <span class="live-micro">${e.minutes} min et ${BAGARRE_JAMBES} jambes chacun${g ? ` ; ${ctx.esc(ctx.teamShort(equipe(g)))} finit mieux pendant ${ELAN_DUREE} min` : ''}.</span></span>`, g ? couleurs(g) : undefined);
      son('echec');
      return 1200;
    }
    if (e.type === 'melee') {
      st.pun.A++; st.pun.B++;
      ligne('melee', `<span class="live-tps">${tempsDeJeu(e.instant)}</span>${ctx.logo(A.tag, 13, A)}${ctx.logo(B.tag, 13, B)}
        <span><b class="live-mel-mot">MÊLÉE</b> ${com.melee({ j: `<b>${nomLie(e.joueur, 'A')}</b>`, c: `<b>${nomLie(e.cible, 'B')}</b>` })}</span>`);
      return 400;
    }
    if (e.type === 'finPunition') {
      const puni = equipe(e.cote);
      ligne('periode', `<span class="live-tps">${tempsDeJeu(e.instant)}</span>${ctx.logo(puni.tag, 13, puni)}
        <span>${com.retour({ j: e.joueur ? `<b>${nomLie(e.joueur, e.cote)}</b>` : '', eq: ctx.esc(ctx.teamShort(puni)), autre: ctx.esc(ctx.teamShort(equipe(autre(e.cote)))) })}</span>`);
      return 0;
    }
    if (e.type === 'periode') {
      // La fin de la 3e sans prolongation : la sirène de « Fin du match » la dit déjà.
      if (e.per === 3 && !f.ot) return 0;
      const tA_ = f.tirs.A[e.per] || 0, tB_ = f.tirs.B[e.per] || 0;
      const P = com.periode({
        per: NOM_PERIODE[e.per], ot: e.per === 3 && f.ot, s: `${Math.max(gA, gB)}-${Math.min(gA, gB)}`,
        eq: gA === gB ? null : ctx.esc(ctx.teamShort(gA > gB ? A : B)),
        eqTirs: Math.abs(tA_ - tB_) >= 5 ? ctx.esc(ctx.teamShort(tA_ > tB_ ? A : B)) : null,
        autreTirs: ctx.esc(ctx.teamShort(tA_ > tB_ ? B : A)),
      });
      ligne('periode', `${P.tete} <b>${gA}-${gB}</b> · tirs ${tA_} – ${tB_}. ${P.couleur}`);
      son('periode');
      // V25 : les périodes vues du gros match du 82-0 — une pause à la fin de la 1re et de la 2e, sans rien demander.
      if (pauses && !rapide && pauses.includes(e.per * 20)) { entrePeriodes(e.per); return 0; }
      return PAUSE_PERIODE;
    }
    if (e.type === 'tb') {
      // Aucun joueur n'est crédité du but des tirs de barrage : il ne fait que le pointage.
      if (f.fusillade.gagnant === 'A') gA++; else gB++;
      const vTB = f.fusillade.gagnant === 'A' ? A : B;
      const mq = f.fusillade.marqueurs, noms = (l, c) => (l || []).map(p => nomLie(p, c)).join(', ');
      const dejoue = mq && (mq.A?.length || mq.B?.length) ? ` Déjoué par ${[mq.A?.length ? noms(mq.A, 'A') : '', mq.B?.length ? noms(mq.B, 'B') : ''].filter(Boolean).join(' et ')}.` : '';
      ligne('periode', `<b>Tirs de barrage</b> · ${ctx.esc(ctx.teamShort(A))} ${f.fusillade.A} – ${f.fusillade.B} ${ctx.esc(ctx.teamShort(B))} · ${ctx.esc(emporte(ctx.teamShort(vTB)))}.${dejoue}`);
      majBoard();
      return PAUSE_PERIODE;
    }
    if (e.type === 'fin') {
      fini = true;
      const vainqueur = f.vainqueur === 'A' ? A : B;
      const perdant = vainqueur === A ? B : A;
      son(perdant.isPlayer ? 'periode' : 'fin');
      const gVainqueur = f.vainqueur === 'A' ? f.gardienA : f.gardienB;
      const F = com.fin({ eq: ctx.esc(ctx.teamShort(vainqueur)), autre: ctx.esc(ctx.teamShort(perdant)),
        g: gVainqueur ? ctx.esc(nomCourt(gVainqueur.n)) : 'le gardien', blanchissage: Math.min(gA, gB) === 0,
        ecart: Math.abs(gA - gB), ot: !!f.ot });
      ligne('fin', `<b>${ctx.esc(F.tete)}</b> ${ctx.esc(emporte(ctx.teamShort(vainqueur)))} ${Math.max(gA, gB)}-${Math.min(gA, gB)}${f.fusillade ? ' aux tirs de barrage' : f.periodesOT > 1 ? ` en ${f.periodesOT}e prolongation` : f.ot ? ' en prolongation' : ''}. ${F.couleur}${apres ? ` ${ctx.esc(apres)}` : ''}`);
      finDeMatch();
      return 0;
    }
    return 0;
  };

  const tick = now => {
    if (fini || termine || enPause || enArret) return;
    const dt = Math.min(0.1, (now - dernier) / 1000);
    dernier = now;
    if (pause > 0) { pause -= dt * 1000; timer = requestAnimationFrame(tick); return; }
    // LA REPRISE DU BUT (js/reprises.js), toute seule : la bannière d'abord, puis l'horloge attend qu'elle finisse ou qu'on la passe.
    if (aRevoir) {
      const b = aRevoir;
      aRevoir = null; enReprise = true;
      reprises.montrer(b).catch(() => { /* sans reprise, le match continue */ }).then(() => { enReprise = false; if (!termine && !fini && !enPause) { dernier = performance.now(); timer = requestAnimationFrame(tick); } });
      return;
    }
    t += dt * vitesse;
    while (iEv < ev.length && ev[iEv].instant <= t && !fini && !enArret) {
      const e = ev[iEv++];
      let p = appliquer(e);
      // Au match à cartes, la glace joue et nomme le moment : l'horloge l'attend (JP, 16 déc. 2026 : chaque geste nommé, tenu plus longtemps).
      if (cartes && p && glace && vitesse < 4 && !muet && !fini) p = Math.max(p, glace.tenue(e));
      if (cartes) onglets.rafraichir();
      if (p && e.type === 'but' && reprises) { aRevoir = e.but; p = Math.min(p, AVANT_REPRISE); }
      if (p) { pause = p; t = Math.max(t, ev[iEv - 1].instant); break; }
    }
    if (enArret) { t = arret; majBoard(); return; }
    if (!fini) { majBoard(); timer = requestAnimationFrame(tick); }
  };

  const jusquAuBout = () => {
    stop();
    aRevoir = null; reprises?.fermer();
    // « Passer à la fin » va au bout : les pauses de période (V25) ne retiennent que l'horloge qui tourne.
    rapide = true;
    pauseDePeriode = enArret = enPause = false; arret = null;
    muet = true;
    while (iEv < ev.length && !fini && !enArret) appliquer(ev[iEv++]);
    muet = false;
    t = f.ot ? Math.max(65, ...f.buts.filter(b => b.instant >= 60).map(b => b.instant)) : 60;
    majBoard();
  };
  /*
   * LES PÉRIODES VUES (V25 ; JP : *comme au devis, périodes vues sans choix*). Un gros match s'arrête à la fin de la 1re et de
   * la 2e période (`pauses`) : le pointage et les onglets, puis une touche, et la période suivante part.
   */
  function entrePeriodes(per) {
    pauseDePeriode = true; enArret = true; arret = per * 20;
    stop();
    ligne('periode ent2-marque', `<b>🎬 Fin de la ${motDePeriode(per)} période.</b> ${gA}-${gB} · tirs ${tA} – ${tB}.`);
    passerA('entracte');
    // « Passer à la fin » reste là : il va au bout sans autre pause.
    boutons(`<button class="btn live-fin" aria-label="Passer à la fin">La fin</button><button class="btn go live-periode">${motDePeriode(per + 1)} période</button>`);
    controls.querySelector('.live-periode').onclick = periodeSuivante;
    controls.querySelector('.live-fin').onclick = jusquAuBout;
  }
  const repartir = () => { passerA('jeu'); controlesDuDirect(); dernier = performance.now(); timer = requestAnimationFrame(tick); };
  function periodeSuivante() {
    if (termine) return;
    pauseDePeriode = false; enArret = false; arret = null;
    repartir();
  }
  /*
   * LA PAUSE DANS LE MATCH, la même dans tous les modes (js/pointage.js) : l'horloge s'arrête où elle est, la glace laisse la place aux
   * statistiques, aux buts, au fil et aux réglages. UN GROS MATCH SE VIT JUSQU'AU BOUT (oct., JP : *une fois un match important commencé,
   * pas de retour en dehors du match*) : pas de « Quitter ».
   */
  const pauser = oui => {
    if (termine || fini || enReprise || enPause === oui) return;
    enPause = oui;
    if (!oui) { repartir(); return; }
    stop();
    passerA('pause');
    boutons(`${sansSortie ? '' : '<button class="btn live-quitter" title="Quitter le direct et voir le tableau">Quitter</button>'}<button class="btn go live-reprendre">Reprendre</button>`);
    controls.querySelector('.live-reprendre').onclick = () => pauser(false);
    if (!sansSortie) controls.querySelector('.live-quitter').onclick = fermer;
  };

  /* LA FIN : qui gagne, les tirs, les trois étoiles ; puis « Continuer ». Le match à cartes y ajoute son gain (`moteur.carton`). */
  function finDeMatch() {
    stop();
    majBoard();
    titreFin.innerHTML = titreDeFin(cap(phraseDeClubs('{le V} {V:gagne|gagnent}', { V: ctx.teamShort(f.vainqueur === 'A' ? A : B) })), `Tirs ${tA} à ${tB}`) + (moteur && moteur.carton ? moteur.carton() : '');
    passerA('fin');
    boutons('<button class="btn go live-suite">Continuer</button>');
    controls.querySelector('.live-suite').onclick = fermer;
  }

  /* Les commandes du direct : la vitesse, « Passer à la fin ». La pause est en haut, à gauche du pointage, comme partout. */
  function controlesDuDirect() {
    boutons(`<div class="live-vitesse" role="group" aria-label="Minutes de jeu par seconde">${VITESSES.map(v => `<button data-v="${v}" aria-pressed="${v === vitesse}" aria-label="Vitesse ${ETIQ_VITESSE[v]}">${ETIQ_VITESSE[v]}</button>`).join('')}</div>
      <button class="btn live-fin" aria-label="Passer à la fin">La fin</button>`);
    controls.querySelectorAll('.live-vitesse button').forEach(b => {
      b.onclick = () => {
        vitesse = Number(b.dataset.v);
        localStorage.setItem(CLE_VITESSE, String(vitesse));
        controls.querySelectorAll('.live-vitesse button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      };
    });
    controls.querySelector('.live-fin').onclick = passeFerme ? fermer : jusquAuBout;
  }
  passerA('jeu');
  controlesDuDirect();
  majBoard();

  dernier = performance.now();
  timer = requestAnimationFrame(tick);
}
