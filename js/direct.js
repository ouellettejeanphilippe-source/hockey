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
import { jouerSon } from './sons.js';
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

const VITESSES = [0.5, 1, 2, 4, 8];  // minutes de jeu par seconde réelle
const ETIQ_VITESSE = { 0.5: '×½', 1: '×1', 2: '×2', 4: '×4', 8: '×8' };
const CLE_VITESSE = 'cap82_direct_vitesse';
/* Une commande du direct : son mot, et l'icône qui le remplace où la rangée est serrée (style.css, `.live-sheet.debout`). */
const COMMANDE = (icone, mot) => `<svg class="ico" aria-hidden="true"><use href="#${icone}"/></svg><span class="lbl">${mot}</span>`;
const CLE_TOUS_TIRS = 'cap82_tous_tirs';   // le fil : les jeux marquants (défaut) ou tous les tirs (S70)
const PAUSE_BUT = 1400;              // ms : l'horloge s'arrête sur un but
const PAUSE_PERIODE = 1100;          // ms : entre deux périodes

/* « ta formation » en tête de phrase devient « Ta formation ». */
/* Le nom d'un joueur, en texte brut : le fil est du texte, pas des cartes. */
const famille = p => nomCourt(nom(p));
/* « Les Oilers l'emportent », « L'Avalanche l'emporte ». */
const emporte = club => cap(phraseDeClubs("{le V} l'{V:emporte|emportent}", { V: club }));
/* « 1er », « 12e » : le rang d'un but ou d'une passe dans les séries ou la saison. */

/*
 * LES ONGLETS DU MATCH. Au match à cartes (`fixes`), ils sont là tout le match : Glace (la patinoire et les joueurs dessous),
 * Sommaire (le fil), Stats (JP, 16 déc. 2026 : *faudrait onglets genre glace, sommaire, stats*). Ailleurs le direct n'a qu'un
 * fil, et la barre ne s'ouvre qu'en pause, pour lire les statistiques du match à cet instant. `rendre` fabrique les stats.
 */
function ongletsDuMatch(modal, onglets, rendre, fixes) {
  const barre = modal.querySelector('.live-onglets'), stats = modal.querySelector('.live-stats'), feed = modal.querySelector('.live-feed'), etat = modal.querySelector('.live-etat'), glace = modal.querySelector('.live-glace');
  if (!barre || !stats) return { ouvrir() {}, fermer() {}, rafraichir() {}, voir() {} };
  let courant = onglets[0].cle;
  const montrer = cle => {
    courant = cle;
    barre.querySelectorAll('button').forEach(b => { const on = b.dataset.onglet === cle; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    feed.hidden = cle !== 'fil';
    stats.hidden = cle !== 'stats';
    if (etat) etat.hidden = cle !== (fixes ? 'glace' : 'fil');
    if (fixes && glace) glace.hidden = cle !== 'glace';
    if (cle === 'stats') stats.innerHTML = rendre();
    else if (cle === 'fil') feed.scrollTop = 0;
  };
  const poser = () => {
    barre.innerHTML = onglets.map(o => `<button type="button" role="tab" data-onglet="${o.cle}">${o.titre}</button>`).join('');
    barre.querySelectorAll('button').forEach(b => { b.onclick = () => montrer(b.dataset.onglet); });
    barre.hidden = false;
    montrer(courant);
  };
  if (fixes) poser();
  return {
    ouvrir() { if (!fixes) poser(); else if (!stats.hidden) stats.innerHTML = rendre(); },
    /* `tout` : le direct se ferme, la barre part avec lui ; sinon les onglets fixes restent où ils sont. */
    fermer(tout) {
      if (fixes && !tout) return;
      barre.hidden = true;
      feed.hidden = false;
      stats.hidden = true;
      if (etat) etat.hidden = false;
      stats.innerHTML = '';
      courant = onglets[0].cle;
    },
    rafraichir() { if (!stats.hidden) stats.innerHTML = rendre(); },
    voir(cle) { if (fixes && courant !== cle) montrer(cle); },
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
 *   moteur     le match à cartes (js/match-cartes.js) : la feuille n'est pas finie d'avance. `borne()` dit jusqu'où elle est
 *              jouée, `fini()` si le match l'est, `lignes()` les entrées de cartes à mêler au fil, `onArret(reprendre)` reçoit
 *              la main à chaque arrêt, `surTemps(t)` suit l'horloge, `auBout()` joue le reste (« Passer à la fin »). Les
 *              événements se rechargent à chaque reprise ; ceux déjà montrés ne repassent pas. Sans lui, rien ne change.
 *              Sans `auBout` (un gros match de la run), pas de « Passer à la fin » : il se joue au bout.
 *   depuis     un match à cartes repris : l'instant où il en était, posé d'un coup (le fil, le tableau, la glace)
 */
/*
 * LES ENTRACTES D'UN GROS MATCH (V25) : `pauses`, les fins de période où le direct marque une pause — le pointage, une
 * touche. Rien ne s'y décide : la feuille est jouée. Le Rogue s'en sert pour ses gros matchs (le rival, une affiche, une
 * élite avec son enjeu, les séries) depuis le 25 nov. 2026, où son match est revenu au direct (js/run-jeu.js).
 */
export function diffuserMatch({ feuille: f, A, B, titre = '', sousTitre = '', etat: etatTexte = '', tally = null, graine = 1, avant = new Map(), apres = '', ctx, onTermine, pauses = null, sansSortie = false, passeFerme = false, moteur = null, depuis = 0, tireurs = false, aSurveiller = '' }) {
  const modal = document.getElementById('liveModal');
  if (!modal || !f) { onTermine(); return; }
  const $ = id => modal.querySelector(id);
  const head = $('.live-head'), board = $('.live-board'), feed = $('.live-feed'),
    controls = $('.live-controls'), etat = $('.live-etat');

  // LES JEUX MARQUANTS OU TOUS LES TIRS (S70) : le choix tient d'un match à l'autre.
  let tous = false;
  try { tous = localStorage.getItem(CLE_TOUS_TIRS) === '1'; } catch { /* stockage fermé : les jeux marquants */ }
  feed.classList.toggle('tous', tous);
  let filtre = modal.querySelector('.live-filtre');
  if (!filtre) { filtre = document.createElement('div'); filtre.className = 'live-filtre'; feed.parentNode.insertBefore(filtre, feed); }
  const dessinerFiltre = () => {
    filtre.innerHTML = `<span class="live-filtre-mot">${tous ? 'Tous les tirs' : 'Les jeux marquants : buts, arrêts, défense'}</span>
      <button type="button" class="btn live-tous" aria-pressed="${tous}">${tous ? 'Seulement les jeux marquants' : 'Voir tous les tirs'}</button>`;
    filtre.querySelector('.live-tous').onclick = () => {
      tous = !tous;
      try { localStorage.setItem(CLE_TOUS_TIRS, tous ? '1' : '0'); } catch { /* rien à retenir */ }
      feed.classList.toggle('tous', tous);
      dessinerFiltre();
    };
  };
  dessinerFiltre();

  let vitesse = Number(localStorage.getItem(CLE_VITESSE)) || 2;
  if (!VITESSES.includes(vitesse)) vitesse = 2;

  let timer = null, termine = false, enPause = false, fini = false, enArret = false, rapide = false, pauseDePeriode = false, arret = null;
  const stop = () => { if (timer) { cancelAnimationFrame(timer); timer = null; } };
  const cartes = !!(moteur && moteur.jeu);
  const onglets = ongletsDuMatch(modal, cartes ? [{ cle: 'glace', titre: 'Glace' }, { cle: 'fil', titre: 'Sommaire' }, { cle: 'stats', titre: 'Stats' }] : [{ cle: 'fil', titre: 'Fil' }, { cle: 'stats', titre: 'Statistiques du match' }], () => statsDuMatch(), cartes);
  const fermer = () => {
    if (termine) return;
    termine = true;
    stop();
    onglets.fermer(true);
    window.removeEventListener('keydown', clavier);
    modal.style.display = 'none';
    modal.classList.remove('en-pause');
    document.body.style.overflow = '';
    onTermine();
  };
  // UN GROS MATCH SE VIT JUSQU'AU BOUT (oct., JP : *une fois un match important commencé, pas de retour en dehors du match*) :
  // pas de ✕ ; « Passer à la fin » mène à l'entracte ou au sifflet final, jamais hors du match.
  $('.live-close').hidden = sansSortie;
  $('.live-close').onclick = fermer;
  // La barre d'espace met en pause et repart, comme un lecteur vidéo.
  const clavier = ev => {
    if (ev.key !== ' ' || ev.target.closest('input, textarea, select')) return;
    if (!controls.querySelector('.live-pause')) return;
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

  /*
   * Le tableau indicateur : deux équipes, le pointage, l'horloge. Depuis S77
   * c'est un BANDEAU DE DIFFUSION (le « score bug » d'une télé) : une seule
   * barre, l'aplat du club, son nom, son pointage dans une case sombre,
   * l'horloge au centre. Le pointage vit dans un `<b>` à l'intérieur de sa
   * case : au but, la CASE s'allume aux couleurs du club pendant que le
   * CHIFFRE roule de bas en haut (style.css, `.live-eq-buts.flash`) — deux
   * gestes qui ne peuvent pas partager la même boîte.
   */
  function dessinerBoard(gA, gB, h) {
    const cote = (t, buts, pos) => {
      const b = ctx.band(t.tag, t);
      return `<div class="live-eq ${pos}" style="--eq-ink:${b.duelInk}">
        <div class="live-eq-band">${ctx.logo(t.tag, 22, t)}<span>${ctx.esc(ctx.tagCourt(t))}</span></div>
        <div class="live-eq-nom"><span class="rang-long">${ctx.esc(ctx.teamLabel(t))}</span><span class="rang-court">${ctx.esc(ctx.teamShort(t))}</span></div>
        <div class="live-eq-buts" data-cote="${pos === 'a' ? 'A' : 'B'}"><b>${buts}</b></div>
      </div>`;
    };
    board.style.cssText = `--a-duel:${ctx.band(A.tag, A).duel};--b-duel:${ctx.band(B.tag, B).duel}`;
    board.innerHTML = `${cote(A, gA, 'a')}
      <div class="live-horloge"><span class="live-per">${h.per}</span><span class="live-temps">${h.temps}</span><span class="live-tirs">${h.tirs}</span><span class="live-situation">${h.situation || ''}</span></div>
      ${cote(B, gB, 'b')}`;
  }

  let ev = evenementsDuMatch(f, graine);
  // LE MATCH À CARTES (`moteur`) : ce qui est déjà montré (`vus`, une clé par événement : deux lancers au même instant restent
  // deux lancers) et les buts comptés (`butsVus` : un but refusé après coup, à la reprise vidéo d'un arrêt, sort du pointage).
  const vus = new Set(), butsVus = new Set(), cleDeBase = e => `${e.type === 'but' ? 'arret' : e.type}|${e.instant}|${e.cote || ''}|${e.per || ''}|${e.cle || ''}`;
  let rangs = new Map();
  const cleEv = e => rangs.get(e) || cleDeBase(e);
  const borne = () => (moteur ? moteur.borne() : Infinity);
  /*
   * LA GLACE (js/glace.js ; JP : *j'aime bien de voir les tirs sur la glace apparaître*) : un point par tir, posé à son
   * moment ; sa position est illustrative (le danger du lancer, les icônes du tireur, l'accord de son trio, le texte du
   * sommaire). Sans conteneur (un autre écran), rien.
   */
  const zoneGlace = modal.querySelector('.live-glace');
  const glace = zoneGlace ? (zoneGlace.hidden = false, creerGlace(zoneGlace, { couleurs: { A: ctx.band(A.tag, A).duel, B: ctx.band(B.tag, B).duel }, nomDe: p => (p && p.n ? nomCourt(p.n) : ''), visage: (moteur || tireurs) && ctx.mug ? ctx.mug : null, tireurs, tags: { A: ctx.esc(ctx.tagCourt(A)), B: ctx.esc(ctx.tagCourt(B)) }, debout: cartes && !matchMedia('(max-height: 700px) and (max-width: 999px), (orientation: landscape) and (min-width: 1000px) and (max-height: 820px)').matches ? moteur.humain : null })) : null;
  // Le match à cartes se joue sur une glace debout, le banc à côté (JP, 15 déc. 2026) ; les autres directs gardent la glace couchée. Sur un écran court (sous 700 px
  // de haut, moins de 1000 de large ; V36, tranche 5), elle se couche aussi : debout, elle n'y gardait que 96 px à l'arrêt ; couchée, toute sa largeur.
  // Pareil sur la tablette couchée et le portable court (26 déc. 2026) : 66 px de large à l'arrêt, debout. Décidé à l'ouverture.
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
  const lesFenetres = () => (f.punitions || []).map(x => {
    const profite = x.cote === 'A' ? 'B' : 'A';
    if (x.fin != null) return [x.instant, x.fin, profite];
    const but = f.buts.find(b => b.an && b.cote === profite && b.instant >= x.instant && b.instant <= x.instant + x.minutes);
    return [x.instant, but ? but.instant : x.instant + x.minutes, profite];
  });
  let fenetres = lesFenetres();
  /* Le match à cartes : la feuille a avancé jusqu'au prochain arrêt ; on recharge ce qui n'a pas encore été montré. */
  const charger = () => {
    const b = borne(), fin = moteur.fini();
    for (const x of [...butsVus]) if (!f.buts.includes(x)) { butsVus.delete(x); if (x.cote === 'A') gA--; else gB--; if (x.an) st.anButs[x.cote]--; st.arrets[x.cote === 'A' ? 'B' : 'A']++; st.buts = st.buts.filter(y => y.instant !== x.instant); }
    const tous = evenementsDuMatch(f, graine).concat(moteur.lignes()), compte = {};
    rangs = new Map(); for (const e of tous) { const k = cleDeBase(e); compte[k] = (compte[k] || 0) + 1; rangs.set(e, `${k}#${compte[k]}`); }
    ev = tous.filter(e => !vus.has(cleEv(e)) && (fin || (e.instant <= b && e.type !== 'fin' && e.type !== 'tb'))).sort((x, y) => x.instant - y.instant);
    iEv = 0; fenetres = lesFenetres();
  };
  if (moteur) charger();

  head.innerHTML = `<span class="live-ronde">${ctx.esc(titre)}</span>
    <span class="live-match">${ctx.esc(sousTitre)}</span>
    <span class="live-serie">${ctx.esc(cap(etatTexte))}</span>
    ${tally ? `<span class="live-tally">${pastilles(tally.wA)} <span class="live-tally-sep">${ctx.esc(ctx.tagCourt(A))} · ${ctx.esc(ctx.tagCourt(B))}</span> ${pastilles(tally.wB)}</span>` : ''}`;
  feed.innerHTML = aSurveiller;   // le fil se pose par-dessus : au coup d'envoi il remplit l'écran, puis il descend
  etat.innerHTML = '';
  ligne('debut', `${ctx.esc(com.debut())} <b>${ctx.esc(cap(ctx.teamShort(A)))}</b> contre <b>${ctx.esc(ctx.teamShort(B))}</b>${titre ? `, ${ctx.esc(titre.toLowerCase())}` : ''}${sousTitre ? `, ${ctx.esc(sousTitre.toLowerCase())}` : ''}.`);

  const statsDuMatch = () => {
    const per = [1, 2, 3, 4].filter(k => k < 4 || st.tirs.A[4] + st.tirs.B[4] > 0);
    const rangee = (lib, fa, fb) => `<tr><th>${lib}</th><td>${fa}</td><td>${fb}</td></tr>`;
    const gA_ = f.gardienA, gB_ = f.gardienB;
    return `<div class="live-tableau"><div class="live-tableau-titre">Statistiques du match · ${ctx.esc(tempsDeJeu(otLongue ? t : Math.min(t, 64.999)))}</div>
      <table class="live-face"><thead><tr><th></th><th>${ctx.esc(ctx.tagCourt(A))}</th><th>${ctx.esc(ctx.tagCourt(B))}</th></tr></thead><tbody>
        ${rangee('Buts', gA, gB)}
        ${rangee('Tirs', tA, tB)}
        ${per.map(k => rangee(`Tirs, ${NOM_PERIODE[k]}`, st.tirs.A[k], st.tirs.B[k])).join('')}
        ${rangee('Punitions', st.pun.A, st.pun.B)}
        ${f.coups ? rangee('Mises en échec', Math.round(f.coups.A * Math.min(1, t / 60)), Math.round(f.coups.B * Math.min(1, t / 60))) : ''}
        ${rangee('Avantage numérique', `${st.anButs.A} / ${st.anOcc.A}`, `${st.anButs.B} / ${st.anOcc.B}`)}
        ${rangee('Arrêts', gA_ ? `${ctx.esc(famille(gA_))} ${st.arrets.A} / ${st.arrets.A + gB}` : '—', gB_ ? `${ctx.esc(famille(gB_))} ${st.arrets.B} / ${st.arrets.B + gA}` : '—')}
      </tbody></table></div>
      ${st.buts.length ? `<div class="live-tableau"><div class="live-tableau-titre">Les buts</div>${st.buts.map((x, i) => `${i && periodeDe(st.buts[i - 1].instant) === periodeDe(x.instant) ? '' : `<div class="live-but-per">${NOM_PERIODE[periodeDe(x.instant)]}</div>`}<div class="live-but-ligne but-eq" style="${couleurs(x.cote)}"><span class="live-tps">${tempsDeJeu(x.instant)}</span>${ctx.logo(equipe(x.cote).tag, 13, equipe(x.cote))}<span><b>${nomLie(x.marqueur, x.cote)}</b> (${ord(x.nG)} but)${x.aides.length ? `, ${x.aides.map(a => `${nomLie(a.p, x.cote)} (${ordF(a.n)} passe)`).join(', ')}` : ''}${x.an ? ' · AN' : x.dn ? ' · DN' : ''} <span class="live-score">${x.score}</span></span></div>`).join('')}</div>` : ''}`;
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
    return { per: per === 4 ? 'PROL.' : `${per}${per === 1 ? 're' : 'e'} PÉR.`, temps, tirs: `${tA} – ${tB} tirs`,
      situation: an ? `AN ${ctx.tagCourt(equipe(an[2]))} · ${Math.max(0, Math.ceil((an[1] - t) * 60 / 5) * 5)}\u00a0s` : '' };
  };
  dessinerBoard(gA, gB, horloge());

  const majBoard = () => {
    const h = horloge();
    // À chaque image, mais écrit seulement ce qui a changé (`poser`) : six nœuds refaits 60 fois par seconde sinon.
    poser(board.querySelector('.live-per'), h.per);
    poser(board.querySelector('.live-temps'), h.temps);
    poser(board.querySelector('.live-tirs'), h.tirs);
    const sit = board.querySelector('.live-situation');
    poser(sit, h.situation || '');
    sit.classList.toggle('on', !!h.situation);
    // Le chiffre, pas la case : la case garde son `<b>` pour le roulement du but.
    poser(board.querySelector('[data-cote="A"] > b'), gA);
    poser(board.querySelector('[data-cote="B"] > b'), gB);
    if (moteur && moteur.surTemps) moteur.surTemps(t);
    if (glace && moteur && moteur.jeu) glace.jouer(moteur.jeu(t), t, vitesse);
  };

  const appliquer = e => {
    if (moteur) {
      vus.add(cleEv(e));
      // Une entrée de carte (un arrêt et ses deux cartes, une tentative, une carte rendue) entre dans le même fil.
      if (e.type === 'carte') {
        ligne(`jeu-carte ${e.cote === 'A' ? 'a' : e.cote === 'B' ? 'b' : 'deux'}${e.fort ? ' fort' : ''}`, `<span class="live-tps">${tempsDeJeu(Math.min(e.instant, 64.999))}</span>${e.cote ? ctx.logo(equipe(e.cote).tag, 13, equipe(e.cote)) : ''}<span>${e.html}</span>`, e.cote ? couleurs(e.cote) : '');
        // Le verdict de ta carte se dit sous la glace (jamais sur elle : JP, 18 déc. 2026), le temps de le lire.
        if (e.verdict && glace && !muet && vitesse < 4) {
          const v = e.verdict, tenu = Math.max(e.pause || 0, 1100);
          glace.dire(`<span class="${v.ton}">${ctx.esc(v.mot)}</span> · ${ctx.esc(v.nom)}`, ctx.esc(v.texte), tenu);
          return tenu;
        }
        return e.pause || 0;
      }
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
      if (moteur) butsVus.add(b);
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
        <span><b class="live-but-mot">BUT${b.an ? ' · AN' : b.dn ? ' · DN' : ''}</b> <b>${nomLie(b.marqueur, e.cote)}</b> <span class="live-xe">(${ord(nG)} but)</span>${aides} <span class="live-score">${gA}-${gB}</span> <span class="live-micro">${micro}</span>${(c => (c ? ` <span class="live-cause">Décisif : ${ctx.esc(c)}.</span>` : ''))(causeDuBut(b))}</span>`, couleurs(e.cote));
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
    t = Math.min(t + dt * vitesse, Math.max(t, borne()));
    while (iEv < ev.length && ev[iEv].instant <= t && !fini && !enArret) {
      const e = ev[iEv++];
      let p = appliquer(e);
      // Au match à cartes, la glace joue et nomme le moment : l'horloge l'attend (JP, 16 déc. 2026 : chaque geste nommé, tenu plus longtemps).
      if (cartes && p && glace && vitesse < 4 && !muet && !fini) p = Math.max(p, glace.tenue(e));
      if (cartes) onglets.rafraichir();
      if (p) { pause = p; t = Math.max(t, ev[iEv - 1].instant); break; }
    }
    if (enArret) { t = arret; majBoard(); return; }
    // Le match à cartes : tout est joué jusqu'à cette seconde ; le moteur attend un choix, l'horloge s'arrête, la feuille d'arrêt monte.
    if (moteur && !fini && pause <= 0 && iEv >= ev.length && t >= borne() - 1e-9 && !moteur.fini()) {
      enArret = true; arret = borne(); t = arret; stop(); majBoard();
      onglets.voir('glace');   // l'arrêt se lit sur la glace : il y ramène
      moteur.onArret(reprendre, glace);
      return;
    }
    if (!fini) { majBoard(); timer = requestAnimationFrame(tick); }
    else if (moteur) board.querySelector('.live-tirs').textContent = `${tA} – ${tB} tirs`;   // le dernier lancer avant le sifflet compte au tableau
  };
  /* Le match à cartes : le choix est fait, le moteur a joué jusqu'au prochain arrêt ; le fil reprend avec ce qui vient d'être tiré. */
  function reprendre() {
    if (termine) return;
    enArret = false; arret = null; charger();
    dernier = performance.now();
    if (!enPause && !fini) timer = requestAnimationFrame(tick);
  }

  const jusquAuBout = () => {
    stop();
    if (moteur) { moteur.auBout(); if (!pauseDePeriode) { enArret = false; arret = null; } charger(); }
    // « Passer à la fin » va au bout : les pauses de période (V25) ne retiennent que l'horloge qui tourne.
    rapide = true;
    if (pauseDePeriode) reprendreLaPeriode();
    enPause = false;
    modal.classList.remove('en-pause');
    onglets.fermer();
    muet = true;
    while (iEv < ev.length && !fini && !enArret) appliquer(ev[iEv++]);
    muet = false;
    t = enArret ? arret : f.ot ? Math.max(65, ...f.buts.filter(b => b.instant >= 60).map(b => b.instant)) : 60;
    majBoard();
  };
  /*
   * LES PÉRIODES VUES (V25 ; JP : *comme au devis, périodes vues sans choix*). Un gros match s'arrête à la fin de la 1re et de
   * la 2e période (`pauses`) : le pointage et les onglets, puis une touche, et la période suivante part.
   */
  function entrePeriodes(per) {
    pauseDePeriode = true; enArret = true; arret = per * 20;
    stop();
    onglets.ouvrir();
    ligne('periode ent2-marque', `<b>🎬 Fin de la ${per === 1 ? '1re' : '2e'} période.</b> ${gA}-${gB} · tirs ${tA} – ${tB}.`);
    // « Passer à la fin » reste là : il va au bout sans autre pause.
    boutons(`<button class="btn gold live-periode">${per === 1 ? '2e' : '3e'} période ›</button><button class="btn live-fin">Passer à la fin</button>`);
    controls.querySelector('.live-periode').onclick = () => {
      if (termine) return;
      reprendreLaPeriode();
      controlesDuDirect();
      dernier = performance.now();
      timer = requestAnimationFrame(tick);
    };
    controls.querySelector('.live-fin').onclick = jusquAuBout;
  }
  /* La pause de période se lève : l'horloge repart où elle était. */
  function reprendreLaPeriode() {
    pauseDePeriode = false; enArret = false; arret = null;
    onglets.fermer();
  }
  /* LA PAUSE DANS LE MATCH. L'horloge s'arrête où elle est ; les onglets
     s'ouvrent au-dessus du fil, avec les statistiques du match à cet
     instant. Reprendre referme les onglets et repart l'horloge. */
  const pauser = oui => {
    if (termine || fini) return;
    enPause = oui;
    modal.classList.toggle('en-pause', oui);
    const b = controls.querySelector('.live-pause');
    if (b) { b.innerHTML = oui ? COMMANDE('i-reprendre', 'Reprendre') : COMMANDE('i-pause', 'Pause'); b.setAttribute('aria-pressed', oui ? 'true' : 'false'); }
    if (oui) { stop(); onglets.ouvrir(); }
    else { onglets.fermer(); dernier = performance.now(); timer = requestAnimationFrame(tick); }
  };

  function finDeMatch() {
    stop();
    onglets.ouvrir();
    // Le match à cartes (`moteur.carton`) pose son carton de fin sur le bas de la glace, le match fini : le pointage, le gain, ses cartes
    // qui ont marqué. Sur la glace, il ne pousse pas « Continuer » sous le bas d'un téléphone.
    const carton = moteur && moteur.carton ? moteur.carton() : '', zone = modal.querySelector('.live-glace');
    if (carton && zone) { zone.querySelectorAll('.live-carton').forEach(x => x.remove()); zone.insertAdjacentHTML('beforeend', carton); }
    boutons(`<button class="btn gold live-suite">Continuer</button>`);
    controls.querySelector('.live-suite').onclick = fermer;
  }

  /* Les commandes du direct : la vitesse, la pause, « Passer à la fin ». Posées au départ, et après une pause de période. */
  function controlesDuDirect() {
    boutons(`<div class="seg live-vitesse" title="Minutes de jeu par seconde">${VITESSES.map(v => `<button data-v="${v}" class="${v === vitesse ? 'on' : ''}" aria-pressed="${v === vitesse}" aria-label="Vitesse ${ETIQ_VITESSE[v]}">${ETIQ_VITESSE[v]}</button>`).join('')}</div>
      <button class="btn live-pause" aria-pressed="false" title="Arrêter l'horloge et lire les statistiques du match (barre d'espace)">${COMMANDE('i-pause', 'Pause')}</button>
      ${moteur && !moteur.auBout ? '' : `<button class="btn live-fin">${COMMANDE('i-skip', 'Passer à la fin')}</button>`}`);
    controls.querySelector('.live-pause').onclick = () => pauser(!enPause);
    controls.querySelectorAll('.live-vitesse button').forEach(b => {
      b.onclick = () => {
        vitesse = Number(b.dataset.v);
        localStorage.setItem(CLE_VITESSE, String(vitesse));
        controls.querySelectorAll('.live-vitesse button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      };
    });
    const fin = controls.querySelector('.live-fin');
    // Au match à cartes, « Passer à la fin » laisse d'abord le coach jouer ce qui reste (`auBout`), puis ferme s'il le faut.
    if (fin) fin.onclick = passeFerme ? () => { if (moteur) moteur.auBout(); fermer(); } : jusquAuBout;
  }
  controlesDuDirect();
  // LA REPRISE D'UN MATCH À CARTES (`depuis`, V35) : ce qui est joué jusqu'à cet instant se pose d'un coup, sans son ni bannière.
  if (depuis > 0) { muet = true; while (iEv < ev.length && ev[iEv].instant <= depuis && !fini) appliquer(ev[iEv++]); muet = false; t = Math.max(t, depuis); majBoard(); }

  dernier = performance.now();
  timer = requestAnimationFrame(tick);
}
