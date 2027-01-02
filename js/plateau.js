/**
 * LE PLATEAU — l'écran d'un match sur table.
 *
 * `js/table.js` est le moteur : il connaît les règles, les dés et l'IA. Ce
 * module-ci ne connaît que l'écran. Il dessine la glace, laisse choisir un
 * geste, montre le dé rouler, offre la relance d'équipe quand un jet échoue,
 * puis laisse l'adversaire jouer sa présence geste par geste.
 *
 * L'ÉCRAN DU TOUR, LA PORTE DU BANC (V37, tranche 2 ; JP, 19 déc. 2026, sur
 * carte : *A*, telle quelle). Tes cinq sont en tuiles sous la glace, comme à
 * la porte du banc : chacune dit à jouer, en cours, a joué, perdu, et « en
 * jeu » quand un dé raté la ferait perdre. La tuile choisit la pièce ; la
 * glace devient alors une loupe de sept colonnes sur sa portée (au
 * téléphone), et ses gestes s'alignent sous la tuile, le sûr d'abord, les
 * paris avec leur chance. RIEN N'EST ÉCRIT SUR LA GLACE (JP, 18 déc. : *pas
 * de texte par dessus le jeu*) : des visages, la rondelle, des anneaux, des
 * cases teintées, le dé. Les mots — la chance, le dé, le verdict, le sifflet
 * — se lisent dans la ligne sous la glace. La maquette :
 * docs/maquettes/v37-tour-a.html.
 *
 * LE DÉ EST VISIBLE, TOUJOURS : on sait ce qu'on risque avant de le risquer,
 * et on voit pourquoi ça a passé ou non.
 *
 * Le module est aveugle aux données du jeu, comme `js/saison.js` : `ctx`
 * porte les fonctions d'affichage de js/game.js (échappement, écussons,
 * bandeaux, portraits).
 */

import {
  COLS, RANGS, BUT_COL, MI_GLACE, FILET_HAUT, FILET_BAS, estFilet, TOURS_PROLONGATION, chancesDe,
  HABILETES, GABARITS, TIRS, nouveauMatch, surLaGlace, eqDe, porteur, libre, peutJouer,
  deplacementsDe, cheminVers, receveursDe, ciblesEchecDe, ciblesVolDe, ciblesFondDe, natureCase, dist, 
  duelTir, duelPasse, duelEchec, duelEsquive, duelVol, esquiveRequise, peutTirer, distanceAuFilet, PORTEE_TIR, ZONE,
  deplacer, appliquerEsquive, passer, appliquerPasse, tirer, appliquerTir,
  mettreEnEchec, appliquerEchec, voler, appliquerVol,
  souffleDe, uniteDe, statsDeTable, AXE_MOT,
  ciblesDejouerDe, duelFeinte, dejouer, appliquerDejouer,
  receptionPossible, tirerSurReception,
  repreneursDe, reprendreRetour, duelReprise, devieursDe, duelDevie, devier, appliquerDevie,
  relancer, activer, finirTour, iaTour, iaGeste, passifDeLaPiece, resultatDe, gagnantDuMatch, changerUnite, reglesDuPlateau, chanceQuiCoupe, soutiensDe, issuesDe, fragiliteDe,
  patinLibre, actionLibre, souffleMax, etatSouffle, couvreurs, pressionDe, porteeDe,
  enPositionHorsJeu, POINTS_MJ, MJ_CENTRE, MJ_FOND,
  bataillePossible, modBataille, appliquerBataille, enJeu,
  peutRetirerGardien, retirerGardien, gardienGene, PERIODES, PERIODES_ECLAIR, patineursEnJeu, gagneAuxTotaux, nomJoueur,
  TYPES_TABLE,
} from './table.js';
import { archetypeKey, ARCHETYPES } from './ratings.js';
import { TRAITS } from './traits.js';
import { momentDit, texteDuMode, typeDeTrio, TYPES } from './passifs.js';
import { jouerSon, sonsActifs } from './sons.js';
import { ouvrirChoix } from './gerant.js';
import { pointage, motDePeriode, onglets, comparer, etoiles, titreDeFin, bascule, porte } from './pointage.js';
import { avecArticle, cap, deNom, nomCourt as nomDeFamille, ord, ordF as ordP, phraseDeClubs } from './util.js';

const nomCourt = p => nomDeFamille(nomJoueur(p));

/* Deux couleurs « #rrggbb » : leur écart perçu (CIE76, dans Lab), et leur mélange. */
const rvb = h => { const x = String(h).replace('#', ''); const y = x.length === 3 ? x.split('').map(c => c + c).join('') : x; return [0, 2, 4].map(i => parseInt(y.slice(i, i + 2), 16) || 0); };
function lab(h) {
  const [r, g, b] = rvb(h).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const X = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), Y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), Z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
}
const ecartCouleur = (a, b) => { const [x, y] = [lab(a), lab(b)]; return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
const melange = (a, b, t) => `#${rvb(a).map((v, i) => Math.round(v * (1 - t) + rvb(b)[i] * t).toString(16).padStart(2, '0')).join('')}`;

/* La chance d'un geste, en pour cent : elle se lit sous la glace, jamais dessus. */
const pour = x => Math.round(x * 100);
const cote = d => `${pour(chancesDe(d))} %`;
/*
 * UNE SEULE RONDELLE À L'ÉCRAN, PAR CONSTRUCTION (déc. 2026). La rondelle dessinée (le jeton) et le point d'or sur son
 * porteur se lisaient à deux sources : le jeton où le trajet l'a laissée (`m.ici`), le point sur le porteur du moteur.
 * Un but qui finit le match ne passe par aucune mise au jeu : le tireur reste porteur pendant que la rondelle est au fond
 * du filet, et l'écran montrait deux rondelles jusqu'à la feuille du match — à la fin d'un match sur cinq (200 matchs,
 * main compris), jusqu'à 5,4 cases l'une de l'autre au smoke de Sur table.
 *
 * La règle : le point ne se pose QUE sur la case où la rondelle est dessinée. `tenue` vaut `pos` ou rien, jamais une
 * autre case. Pendant une lecture, la rondelle montrée (`pilote`) dit si quelqu'un la tient ; hors lecture, le porteur du
 * moteur ne la tient à l'écran que s'il est sur sa case. Ce qui reste — une glissade en cours, entre deux images — c'est
 * `pointRetenu` qui l'attend. `check_rondelle_vue` juge la règle sur le moteur, sans navigateur.
 */
export function rondelleVue(m, pilote = null) {
  const p = porteur(m), l = libre(m);
  const pos = pilote || m.ici || l || (p ? { r: p.r, c: p.c } : null);
  if (!pos) return { pos: null, tenue: null };
  const tient = pilote ? !!pilote.tenue : !!p && p.r === pos.r && p.c === pos.c;
  return { pos, tenue: tient ? { r: pos.r, c: pos.c } : null };
}
/**
 * Ouvre un match sur table. `A` est TON équipe (elle attaque toujours vers le
 * haut) et `B` l'adversaire ; `onTermine(resultat)` reçoit la feuille à la
 * fin. Le tournoi s'en sert pour chacun de tes matchs.
 */
export function ouvrirTable({ A, B, graine, titre = '', sousTitre = '', ctx, onTermine, periodes = PERIODES, tours, avecFil = false, passifs = 'relais' }) {
  const modal = document.getElementById('tableModal');
  if (!modal) { onTermine(null); return; }
  const $ = s => modal.querySelector(s);
  const { esc, band, logo, vive } = ctx;
  /*
   * LE VISAGE D'UNE PIÈCE (V37, tranche 2) : sa photo, cerclée de la couleur de
   * son club ; jamais un nom ni trois lettres sur la glace. Sans photo, le
   * cercle seul (le repli « ?? » de `mug` est caché par la feuille de style).
   */
  const visage = p => `<span class="t-visage">${ctx.mug ? ctx.mug(p) : ''}</span>`;

  /*
   * RECRUE OU PRO (S75) : la tête de l'IA d'en face, choisie aux options ou à
   * l'écran du tournoi. Recrue par défaut — voir `NIVEAU_RECRUE_MOTS` (js/table.js)
   * pour ce qui change, et ce qui ne change pas : les règles et les dés.
   */
  const niveau = ctx.niveau ? ctx.niveau() : 'PRO';
  // `avecFil` (V38) : un match du tournoi jette le dé du fil (la blessure, la mort) ; une exhibition, jamais.
  const m = nouveauMatch(A, B, graine, { recrue: niveau === 'RECRUE' ? 'B' : null, periodes, ...(tours ? { tours } : {}), fil: avecFil, passifs });
  // LA COUTURE DES ESSAIS (S75b) : `smoke_table` amène un match jusqu'aux tirs de barrage avant
  // de l'ouvrir, pour vérifier qu'ils se VOIENT. Le jeu ne la passe jamais.
  if (typeof ctx.preparer === 'function') ctx.preparer(m);
  let regles = false;      // le volet des règles, par-dessus tout
  let feuille = false;     // la feuille du match, une fois le match fini
  let pause = false, onglet = null;   // la pause, et l'onglet ouvert à la pause ou à la feuille (js/pointage.js)
  let sel = null;          // la pièce choisie
  let cible = null;        // l'adversaire visé, quand deux gestes sont possibles
  let attente = null;      // un jet en attente : { jet, appliquer }
  let iaEnCours = false;
  /*
   * LE PATIN SEUL (V37, tranche 2). Quand une pièce est choisie, la glace
   * teinte ses cases de patin et cercle les adversaires qu'elle peut viser ;
   * « Patiner » ne garde que les cases (`mode` = 'deplacer'). Les passes, le
   * tir, les feintes et les contacts se jouent par leur bouton, sous les
   * tuiles : un bouton de 44 px plutôt qu'une case de 26.
   *
   * UNE CASE À DÉ S'ARME AVANT DE SE JOUER (`arme`). Une esquive ou une
   * bataille a sa chance, et la chance ne s'écrit plus sur la case : le
   * premier toucher l'arme (l'anneau d'or, la chance et ce qu'un raté coûte
   * dans la ligne, un bouton « Patiner là »), le second la joue. Une case sans
   * dé se joue au premier toucher, comme avant.
   */
  let mode = null;         // null | 'deplacer'
  let arme = null;         // l'offre d'une case à dé, touchée une fois
  let avancerIA = null;    // pendant la présence adverse : un clic saute l'attente
  let minuteurIA = 0;
  /*
   * CE QUE L'ADVERSAIRE EST EN TRAIN DE FAIRE. `dernier` est le geste qu'on
   * REGARDE — sa pièce se cercle, sa cible clignote — et `deIA` le dé de ce
   * geste-là, montré en lecture seule. Les deux valent null dès que la main
   * revient. Sans eux, le plateau montrait l'état FINAL de la présence
   * adverse pendant que le fil racontait encore le premier geste : on lisait
   * l'histoire après en avoir vu la fin.
   */
  let dernier = null;      // { piece, cible } — le geste qu'on regarde
  let deGlace = null;      // { jet, cote, r, c } — le dé, POSÉ SUR LA CASE du geste
  let volet = false;       // le volet de la pièce (fiche, trios, fil) est ouvert
  let gestesVus = [];      // les gestes de la pièce choisie, calculés une fois par rendu (`gestesDe`) : la glace, la ligne et les boutons les lisent
  let perdusTexte = '';    // après un tour coupé : qui n'a pas joué, lu pendant le tour d'en face
  let flash = null;        // { r, c, texte, ton } — le verdict, là où il tombe
  let momentVu = null;     // ce qu'on regarde : un but { piece, passeur, jet, A, B, r, c, n } (`butHtml`) une punition { cote, pen } (`punitionHtml`) ou la fin d'une période { mot, tirs, echecs, meilleur } (`periodeHtml`)
  let punitionLue = m.dernierePunition;
  let periodeLue = m.periode;
  let minuteurFlash = 0;
  /*
   * LA LIGNE DU DÉPLACEMENT (S44). JP : *ajouter « ligne » qui montre
   * déplacement*. Deux moments, un seul trait. `survol` est l'APERÇU : la
   * route vers la case qu'on pointe, avant de s'engager — elle n'existe que
   * sur un écran qui a un curseur, puisqu'un doigt ne survole rien. `trace`
   * est la route qu'on VIENT de patiner, qui reste une seconde : c'est ce
   * qui la donne au téléphone, où toucher une case la joue sur-le-champ.
   * Les deux comptent, parce que 40 % des routes font un coude (mesuré sur
   * 181 179) : le jeton glisse en ligne droite, la route, non.
   */
  /*
   * LA RONDELLE VOYAGE ÉTAPE PAR ÉTAPE (S74). JP : *la puck se teleporte*.
   * L'écran posait le jeton sur la case FINALE d'un geste et laissait la
   * transition le faire glisser en ligne droite : un arrêt suivi de la
   * relance du gardien devenait un seul glissement du tireur jusqu'à un
   * ailier, sans passer par le filet ; un but glissait du tireur au point de
   * mise au jeu. Le moteur tient maintenant le trajet (`m.trajet`, une étape
   * par règle) et l'écran le JOUE : la passe traverse, le tir va au filet,
   * le retour sort du gardien, le patin suit sa route, et le sifflet fige la
   * glace le temps de dire pourquoi avant que tout le monde se replace.
   *
   * `pilotes` est ce que la lecture impose en ce moment (clé de jeton ou
   * « rondelle » → case, durée du pas) ; `photo` est la glace au sifflet,
   * que les pièces gardent jusqu'à la remise en place. Tout le reste suit le
   * moteur, comme avant.
   */
  let trajetLu = m.trajet.length;   // les étapes que l'écran a déjà jouées (la mise au jeu d'ouverture est déjà là)
  let patinVu = m.patin || null;     // le dernier patin déjà joué à l'écran
  const pilotes = new Map();
  let photo = null;
  let coupDeSifflet = null;          // { r, c, mot, ou, n } — le sifflet, posé sur le point de mise au jeu
  let fileLecture = [];              // les pas qui restent à jouer : { duree, faire }
  let minuteurLecture = 0;
  let minuteurSifflet = 0;
  let finLecture = 0;                // l'heure où la lecture en cours sera jouée
  let flashAuBut = null;             // le verdict, retenu jusqu'à ce que la rondelle arrive
  /*
   * TOUCHER POUR ACCÉLÉRER JOUE LA SUITE PLUS VITE, IL NE LA SAUTE PAS (S75).
   * Le toucher vidait la lecture d'un coup (`vider`) : la rondelle et les dix
   * pièces glissaient en ligne droite de neuf à seize cases, et la
   * téléportation revenait par la porte d'en arrière — le passage du testeur
   * l'a vu à chaque match. Le premier toucher joue les pas qui restent QUATRE
   * fois plus vite, dans le même ordre et par les mêmes cases ; le second les
   * pose sans glisser (`sansTransition`) : un saut franc se lit comme un saut,
   * un glissement en travers de la glace se lit comme un geste qui n'a pas
   * eu lieu. Pendant la main adverse, l'accéléré tient jusqu'à ce que la
   * main revienne (`presse`) : on a demandé d'aller plus vite, pas d'aller
   * plus vite une fois.
   */
  const VITE = 4;
  let vitesse = 1;
  let presse = false;
  let sansTransition = false;
  let pointEnAttente = null;         // le point du porteur attend la rondelle dessinée : la promesse de sa glissade (majGlace)
  let pasCourant = null;             // { duree, depart, attend } — le pas qui se joue en ce moment
  let enPause = false;               // S75b : la question du ✕ est ouverte, rien n'avance
  const reprise = { lecture: false, ia: null };   // ce qui attend la fin de la pause
  /*
   * CE QUE L'ÉCRAN A MONTRÉ, PAS CE QUE LE MOTEUR SAIT DÉJÀ (S75). Le moteur
   * joue un geste d'un coup ; l'écran le raconte ensuite, le dé puis la
   * rondelle. Le pointage, le but et le fil lisaient le MOTEUR :
   * le but était au tableau pendant que le dé roulait encore et que la
   * rondelle n'avait pas quitté la palette. `vu` est ce qui a été montré :
   * le pointage monte quand la rondelle ARRIVE (là où éclate le verdict), le
   * reste — le fil, la période, la fin du match — quand la lecture finit.
   */
  const vu = { A: A.buts, B: B.buts, fil: m.fil.length, fini: m.fini, periode: m.periode, prolongation: m.prolongation, tours: { ...m.toursJoues } };
  let survol = null;       // { chemin, demis } — l'aperçu sous le curseur
  let trace = null;        // { chemin } — le patin qui vient d'être joué
  let minuteurTrace = 0;
  const auCurseur = typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;
  /*
   * POURQUOI TA MAIN VIENT DE FINIR. JP : *je comprends définitivement pas
   * comment se jouent les mains*. La main finit de trois façons — tu la
   * passes, il ne reste rien à dépenser, un jet raté avec la rondelle te la
   * coûte — et l'écran n'en disait aucune : la glace passait à l'adversaire
   * sans un mot, et on ne savait pas si on avait fini ou été puni. Le mot se
   * lit dans la barre d'ancrage pendant SA main, là où on regarde à ce
   * moment-là, et il s'efface quand la main revient.
   */
  let finDeTour = null;
  let noJet = 0;          // un dé neuf est un ÉLÉMENT neuf : sinon l'animation ne repart pas

  /*
   * LA COULEUR VIVE CERNE LA PIÈCE. Le bandeau d'un club dont la primaire est
   * le noir RESTE noir (le blanc s'y lit à 21:1, `getTeamBand` n'a rien à
   * corriger) — mais sur une glace au charbon, une pièce noire disparaît, et
   * les NHL Stars sont noir, blanc, orange. `couleurVive` donne la première
   * couleur brute du club qui se détache du fond : c'est déjà ce qui cerne
   * une carte du bassin et une case de l'alignement, et c'est ce qui cerne
   * une pièce ici. On ne délave jamais une couleur d'équipe : on la cerne.
   */
  const bA = band(A.tag, A), bB = band(B.tag, B);
  const vA = vive(A.tag, A), vB = vive(B.tag, B);
  /*
   * DEUX MARINES, ET L'ADVERSAIRE PASSE EN BLANC (S75). Le passage du testeur
   * a joué Tampa contre Québec et la Floride contre Toronto : dix jetons
   * marine sur la même glace, et on ne savait plus qui était qui. Quand les
   * deux aplats sont trop proches (écart ΔE76 sous `PROCHES` ; mesuré sur les
   * 47 clubs : Floride-Toronto 16, Tampa-Québec 19, Toronto-Québec 23, les
   * Kings noirs contre un marine 27), l'adversaire porte ses couleurs comme
   * on les porte à l'étranger : un jeton clair, la couleur du club en encre
   * et en contour. On ne change pas la couleur du club, on change de chandail.
   */
  const PROCHES = 30;
  const chandailClair = ecartCouleur(bA.bg, bB.bg) < PROCHES;
  const pB = chandailClair ? { bg: melange(bB.bg, '#ffffff', 0.86), ink: bB.bg } : bB;
  const lB = chandailClair ? bB.bg : vB;
  /*
   * ET UN CONTOUR FORCÉ QUAND ÇA NE SUFFIT PAS (la revue du 21 déc. 2026) :
   * Tampa contre Los Angeles 1997-98, deux anneaux gris autour de visages
   * gris. Le chandail clair change l'aplat, mais sur la glace on ne voit que
   * l'anneau. Quand les aplats OU les anneaux sont proches, les pièces du
   * visiteur portent un contour en tirets : une forme, pas une couleur.
   */
  // L'anneau a son seuil à lui : sur une glace blanche, Tampa (blanc) et Los Angeles 1997-98 (#a2aaad) sont à ΔE76 31,
  // juste au-dessus des 30 des aplats, et l'œil ne les sépare pas (m2-01 de la revue).
  const ANNEAUX_PROCHES = 45;
  const campsProches = chandailClair || ecartCouleur(vA, lB) < ANNEAUX_PROCHES;
  modal.classList.toggle('t-camps-proches', campsProches);
  modal.style.setProperty('--t-a', bA.bg);
  modal.style.setProperty('--t-a-ink', bA.ink);
  modal.style.setProperty('--t-b', bB.bg);
  modal.style.setProperty('--t-b-ink', bB.ink);

  /*
   * TANT QUE LA PRÉSENCE ADVERSE SE DÉROULE À L'ÉCRAN, LA MAIN N'EST PAS À
   * TOI. Le moteur a déjà tout joué quand l'animation commence — `m.tour`
   * dit donc « A » alors que le fil est encore en train de raconter ce que
   * l'autre vient de faire. Sans ce garde, on pouvait toucher une pièce au
   * milieu du récit et jouer par-dessus.
   */
  const aMoi = () => m.tour === 'A' && !m.fini && !iaEnCours;

  /* Le cachot (S38) : qui est puni, pour combien de tours — l'avantage numérique se lit ici. */
  function cachot() {
    const out = [];
    for (const eq of [A, B]) {
      // DEUX PUNIS TIENNENT AU TABLEAU (S46) : le cinq contre trois se lit.
      for (const pen of eq.penalites) {
        const qui = pen.p ? nomCourt(pen.p) : pen.role;
        // Le compte vient du moteur : en prolongation la punie reste à trois, c'est l'autre qui ajoute un patineur (S75b).
        const n = patineursEnJeu(m, eq);
        out.push(`<span class="tb-cachot" title="${esc(eq.nom)} joue à ${n} : ${esc(qui)} est au cachot pour ${pen.tours} tour${pen.tours > 1 ? 's' : ''}. Un but marqué contre l'équipe punie libère le premier.">⚠ ${esc(qui)} · ${pen.tours}</span>`);
      }
    }
    return out.join('');
  }

  /* ---------- le tableau indicateur ---------- */
  function tete() {
    // LE COMPTE DES TOURS (V37) : la période finit quand les deux camps ont joué leurs tours (14 en Complet, 24 en Éclair).
    // Le tableau dit ce que l'écran a MONTRÉ (`vu`, S75), jamais ce que le moteur sait déjà.
    const total = vu.prolongation ? TOURS_PROLONGATION : m.toursParPeriode;
    const ici = Math.min(total, Math.min(vu.tours.A, vu.tours.B) + 1);
    const periode = vu.fini && m.fusillade ? 'barrage' : vu.prolongation ? `prol.${vu.prolongation > 1 ? ` ${vu.prolongation}` : ''}` : vu.fini ? '3 pér.' : motDePeriode(vu.periode);
    const cote = (eq, k) => ({ tag: eq.tag, nom: eq.nom, bg: `var(--t-${k})`, ink: `var(--t-${k}-ink)`, ecu: logo(eq.tag, 26, eq), buts: vu[eq === A ? 'A' : 'B'] });
    return pointage(cote(A, 'a'), cote(B, 'b'), { temps: vu.fini ? 'Final' : `${ici} / ${total}`, per: periode });
  }
  /* La ligne sous le pointage : à qui de jouer, le cachot, la relance ; à la pause et à la feuille, le nom du match. */
  function sous() {
    if (pause || feuille) return `<span class="t-titre">${esc(titre)} · ${niveau === 'RECRUE' ? 'Recrue' : 'Pro'}${m.periodes === PERIODES_ECLAIR ? ' · Éclair' : ''} · ${esc(sousTitre)}</span>`;
    // Avec une pastille de punition, la ligne se dit court (S75b).
    const puni = A.penalites.length || B.penalites.length;
    const mot = vu.fini ? 'Match terminé' : aMoi() ? (puni ? 'À toi' : 'À toi, chacun joue une fois') : puni ? `${esc(B.tag)} joue` : `${esc(B.nom)} joue son tour`;
    return `<b class="tb-tour ${aMoi() ? 'mien' : ''}">${mot}</b>${cachot()}<span class="tb-relance ${A.relance ? 'on' : ''}" title="Une relance d'équipe par période : on la dépense après avoir vu le dé.">Relance ${A.relance ? 'prête' : 'dépensée'}</span>`;
  }

  /* ---------- la glace ---------- */

  /*
   * CE QU'UNE CASE PROPOSE À LA PIÈCE CHOISIE : patiner (avec ou sans dé), ou
   * viser l'adversaire qui s'y tient — ses gestes passent alors sous les
   * tuiles. Rien ne s'offre pendant la lecture (S74) : la glace qu'on voit
   * n'est pas encore celle du moteur.
   */
  function offre(r, c) {
    if (!sel || !enJeu(m, sel) || !aMoi() || attente || enLecture()) return null;
    const piece = surLaGlace(m).find(x => x.r === r && x.c === c);
    if (piece) {
      if (piece.eq !== 'B' || mode) return null;
      return gestesDe(sel).some(g => g.cible === piece) ? { type: 'cible', cible: piece } : null;
    }
    if (!patinLibre(m, sel)) return null;
    const v = deplacementsDe(m, sel).find(x => x.r === r && x.c === c);
    if (!v) return null;
    // La bataille pour la rondelle libre (S37), l'esquive sous pression (S41) : les deux ont un dé.
    if (porteur(m) !== sel && bataillePossible(m, sel, v)) return { type: 'deplacer', vers: v, duel: modBataille(m, sel, v), bataille: true };
    return { type: 'deplacer', vers: v, duel: esquiveRequise(m, sel, v) ? duelEsquive(m, sel, v) : null };
  }

  /*
   * « JOUABLE » VEUT DIRE « A ENCORE QUELQUE CHOSE À FAIRE ».
   *
   * Le moteur dit qu'une pièce peut jouer tant qu'il lui reste un déplacement
   * OU un geste. L'écran, lui, doit dire autre chose : une pièce qui a patiné
   * et qui ne porte pas la rondelle n'a plus AUCUNE option, et elle restait
   * pourtant choisie, cerclée d'or, devant une glace éteinte. On ne savait
   * plus quoi toucher, et le match ne bougeait plus. Une pièce sans option
   * n'est donc plus jouable : elle se désélectionne, et son cerclage s'éteint.
   */
  function aDesOptions(piece) {
    // LE UNE-DEUX (S35) : le receveur d'une passe qui vient de réussir peut
    // tirer sur-le-champ, même s'il a déjà joué ce tour-ci — c'est la seule
    // pièce qui a une option sans être activée ni « jouable ».
    if (receptionPossible(m) === piece) return true;
    // LA REPRISE DU RETOUR (1.0, oct.) : comme le une-deux, une option en plus de la main.
    if (repreneursDe(m).includes(piece)) return true;
    if (!peutJouer(piece) || m.tour !== piece.eq) return false;
    // UN DÉPLACEMENT ET UNE ACTION PAR MAIN (S36) : ce que le budget du tour
    // a déjà dépensé n'est plus une option pour personne.
    const p = porteur(m), l = libre(m);
    if (actionLibre(m, piece)) {
      if (p === piece) return true;                                     // tirer, passer
      if (ciblesEchecDe(m, piece).length || ciblesVolDe(m, piece).length) return true;   // frapper, harponner
    }
    if (patinLibre(m, piece) && deplacementsDe(m, piece).length) return true;
    return false;
  }

  /* ======================================================================
     LA GLACE : bâtie une fois, mise à jour ensuite
     ======================================================================
     JP : *meilleure animation et clarté de ce qui arrive, autant tour CPU
     que user*.

     Le plateau se réécrivait en entier (`innerHTML`) à chaque rendu, donc
     chaque pièce était un élément NEUF : impossible de l'animer, et tout se
     téléportait. La grille est maintenant construite une seule fois, et les
     pièces vivent dans une couche par-dessus, une par case du plateau,
     repérées par leur équipe et leur rôle. Bouger une pièce, c'est changer
     deux variables CSS — le navigateur fait glisser le reste.

     La clé est l'équipe et le RÔLE, pas l'objet : `changerUnite` remplace les
     cinq objets d'un coup, et on veut voir le nouvel ailier entrer en
     glissant depuis le banc, pas apparaître d'un claquement de doigts.
     ====================================================================== */

  let grilleFaite = false;

  /*
   * UNE VRAIE PATINOIRE SOUS LA GRILLE. JP : *je veux que la glace ressemble
   * à une vraie glace de hockey*. Les cases restent la grille du jeu — c'est
   * elles qu'on touche — mais elles sont transparentes, posées sur un SVG
   * qui dessine la patinoire en UNITÉS DE CASE (`viewBox` = COLS × RANGS) :
   * la bande et ses coins arrondis, la glace blanche, les lignes des buts
   * SOUS chaque filet, les bleues au bord de chaque zone offensive, la rouge
   * au centre, les cercles de mise au jeu, les demi-lunes des gardiens, les
   * filets avec leur maille, et le trapèze derrière chaque but. Rien n'est
   * écrit en dur : tout se déduit de `COLS`, `RANGS`, `FILET_HAUT`,
   * `FILET_BAS`, `BUT_COL` et `ZONE`, comme les classes des cases —
   * changer la géométrie du moteur redessine la patinoire. Les couleurs sont
   * des jetons de la feuille de style (`--glace-*`), et la glace est blanche
   * dans les trois palettes : une patinoire n'est pas un décor, c'est une
   * patinoire.
   */
  function patinoireSvg() {
    const W = COLS, H = RANGS, cx = BUT_COL + 0.5;
    const yHaut = FILET_HAUT + 0.5, yBas = FILET_BAS + 0.5;      // les lignes des buts
    const bleueHaut = FILET_HAUT + ZONE + 1, bleueBas = FILET_BAS - ZONE;
    const centre = MI_GLACE + 0.5;
    const rond = Math.min(1.35, W / 4);                          // le rayon des coins
    const f = n => (Math.round(n * 1000) / 1000).toString();
    /* Un filet et sa demi-lune : `sens` vaut 1 quand la glace est SOUS la ligne des buts. */
    const bout = (y, sens) => {
      const rc = 0.95, prof = 0.42;
      const yFond = y - sens * prof, yPointe = sens > 0 ? 0.09 : H - 0.09;   // le trapèze finit à la bande
      return `
      <path class="t-rk-lune" d="M${f(cx - rc)} ${f(y)} A${rc} ${rc} 0 0 ${sens > 0 ? 0 : 1} ${f(cx + rc)} ${f(y)} Z"/>
      <path class="t-rk-trapeze" d="M${f(cx - 0.9)} ${f(y)} L${f(cx - 1.55)} ${f(yPointe)} M${f(cx + 0.9)} ${f(y)} L${f(cx + 1.55)} ${f(yPointe)}"/>
      <rect class="t-rk-maille" x="${f(cx - 0.34)}" y="${f(Math.min(y, yFond))}" width="0.68" height="${f(prof)}"/>
      <rect class="t-rk-filet" x="${f(cx - 0.34)}" y="${f(Math.min(y, yFond))}" width="0.68" height="${f(prof)}"/>`;
    };
    /*
     * LES POINTS VIENNENT DU MOTEUR (S45). Ils étaient dessinés ici, à leurs
     * propres coordonnées, et le moteur les ignorait : de la décoration. Il
     * les porte maintenant (`POINTS_MJ`), parce qu'une mise au jeu se joue
     * SUR une case — et la patinoire les lit, au centre de leur case. Deux
     * définitions d'un même point auraient divergé à la première retouche
     * de géométrie.
     */
    const marque = (pt, cercle) => `
      ${cercle ? `<circle class="t-rk-cercle" cx="${f(pt.c + 0.5)}" cy="${f(pt.r + 0.5)}" r="1.05"/>` : ''}
      <circle class="t-rk-point" cx="${f(pt.c + 0.5)}" cy="${f(pt.r + 0.5)}" r="${cercle ? 0.11 : 0.1}"/>`;
    const points = POINTS_MJ.filter(pt => pt !== MJ_CENTRE)
      .map(pt => marque(pt, MJ_FOND.includes(pt.r))).join('');
    return `<svg class="t-rink" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">
      <defs><pattern id="t-rk-mailles" width="0.12" height="0.12" patternUnits="userSpaceOnUse">
        <path d="M0 0.06H0.12M0.06 0V0.12" class="t-rk-fil"/></pattern>
        <radialGradient id="t-rk-lumiere" cx="50%" cy="50%" r="62%"><stop offset="0.3" class="t-rk-clair"/><stop offset="1" class="t-rk-ombre"/></radialGradient></defs>
      <rect class="t-rk-bande" x="0" y="0" width="${W}" height="${H}" rx="${f(rond + 0.1)}"/>
      <rect class="t-rk-glace" x="0.09" y="0.09" width="${f(W - 0.18)}" height="${f(H - 0.18)}" rx="${f(rond)}"/>
      <path class="t-rk-lames" d="M${f(W * 0.12)} ${f(H * 0.2)}q${f(W * 0.3)} -1.6 ${f(W * 0.6)} 0.5M${f(W * 0.3)} ${f(H * 0.34)}q${f(W * 0.36)} 1.5 ${f(W * 0.52)} -0.6M${f(W * 0.1)} ${f(H * 0.58)}q${f(W * 0.3)} 1.9 ${f(W * 0.46)} 0.2M${f(W * 0.4)} ${f(H * 0.76)}q${f(W * 0.18)} -1.7 ${f(W * 0.5)} -0.3M${f(W * 0.2)} ${f(H * 0.88)}q${f(W * 0.2)} 0.9 ${f(W * 0.44)} -0.7"/>
      <line class="t-rk-but-ligne" x1="0.12" x2="${f(W - 0.12)}" y1="${f(yHaut)}" y2="${f(yHaut)}"/>
      <line class="t-rk-but-ligne" x1="0.12" x2="${f(W - 0.12)}" y1="${f(yBas)}" y2="${f(yBas)}"/>
      <rect class="t-rk-bleue" x="0.09" y="${f(bleueHaut - 0.09)}" width="${f(W - 0.18)}" height="0.18"/>
      <rect class="t-rk-bleue" x="0.09" y="${f(bleueBas - 0.09)}" width="${f(W - 0.18)}" height="0.18"/>
      <rect class="t-rk-rouge" x="0.09" y="${f(centre - 0.09)}" width="${f(W - 0.18)}" height="0.18"/>
      <line class="t-rk-rouge-tiret" x1="0.09" x2="${f(W - 0.09)}" y1="${f(centre)}" y2="${f(centre)}"/>
      <circle class="t-rk-cercle t-rk-cercle-centre" cx="${f(MJ_CENTRE.c + 0.5)}" cy="${f(MJ_CENTRE.r + 0.5)}" r="1.3"/>
      <circle class="t-rk-point t-rk-point-centre" cx="${f(MJ_CENTRE.c + 0.5)}" cy="${f(MJ_CENTRE.r + 0.5)}" r="0.12"/>
      ${points}
      ${bout(yHaut, 1)}
      ${bout(yBas, -1)}
    </svg>`;
  }

  function batirGlace() {
    // La feuille de style ne devine JAMAIS la géométrie : le nombre de colonnes
    // lui est donné par le moteur, donc changer COLS suffit.
    let html = `<div class="t-glace" role="group" aria-label="La patinoire" style="--tcols:${COLS};--trangs:${RANGS}">`;
    html += patinoireSvg();
    for (let r = 0; r < RANGS; r++) {
      for (let c = 0; c < COLS; c++) {
        // Chaque moitié se peint du point de vue de qui l'attaque : les zones
        // sont symétriques, et c'est ce qu'on veut lire.
        const nature = natureCase(r, c, r <= MI_GLACE ? FILET_HAUT : FILET_BAS);
        const cls = ['t-case', `t-${nature}`];
        if (estFilet(r, c)) cls.push('t-but');
        // Les lignes se DÉDUISENT de la glace : la rouge au centre, les bleues
        // au bord de chaque zone offensive, et la ligne des buts sous chaque
        // filet — la rangée derrière est de l'autre côté. Elles étaient
        // écrites en dur pour neuf rangées et auraient menti à la première
        // rangée ajoutée.
        if (r === FILET_HAUT || r === FILET_BAS) cls.push('t-ligne-but');
        if (r === MI_GLACE) cls.push('t-centre');
        if (r === FILET_HAUT + ZONE + 1) cls.push('t-bleue');
        if (r === FILET_BAS - ZONE - 1) cls.push('t-bleue-bas');
        html += `<button type="button" class="${cls.join(' ')}" data-r="${r}" data-c="${c}"></button>`;
      }
    }
    // LA LIGNE se dessine dans les mêmes unités que la patinoire (une case
    // vaut 1), donc elle suit la géométrie du moteur sans rien coder en dur.
    html += `<svg class="t-trace" viewBox="0 0 ${COLS} ${RANGS}" preserveAspectRatio="none" aria-hidden="true"></svg>`;
    html += '<div class="t-pieces" aria-hidden="true"></div>';
    html += '<div class="t-rondelle-libre-jeton" hidden></div>';
    // Le dé et l'éclat du verdict vivent SUR la glace, posés sur la case du geste ; leurs mots, sous elle.
    html += '<div class="t-de-glace t-de-lance" aria-hidden="true" hidden></div><div class="t-de-glace t-de-en-face" aria-hidden="true" hidden></div>';
    html += '<div class="t-lumiere" aria-hidden="true" hidden></div>';   // la lumière rouge derrière le filet
    html += '<div class="t-flash" role="status" aria-live="polite" hidden></div>';
    // Le sifflet : sur le point de mise au jeu, le mot de l'arbitre (S74).
    html += '<div class="t-sifflet" role="status" aria-live="polite" hidden></div>';
    html += '</div>';
    $('.t-plateau').innerHTML = html;
    grilleFaite = true;
    // La loupe suit la taille de l'écran : elle se recadre quand le panneau ou la fenêtre change.
    if (typeof ResizeObserver === 'function') new ResizeObserver(() => cadrer()).observe($('.t-plateau'));
  }

  /* Toutes les pièces à dessiner, gardiens compris, avec leur clé stable. */
  /* UN GARDIEN RETIRÉ N'EST PLUS SUR LA GLACE (S46) : le filet est vide, et
     ça doit se VOIR — c'est toute l'information du moment. */
  const jetons = () => [
    ...surLaGlace(m).map(x => [`${x.eq}-${x.role}`, x]),
    ...(A.piece_g.sorti ? [] : [['A-G', A.piece_g]]),
    ...(B.piece_g.sorti ? [] : [['B-G', B.piece_g]]),
  ];

  /*
   * LE TRAIT : une polyligne qui passe par le CENTRE de chaque case de la
   * route, plus un point de départ et une pointe à l'arrivée. L'aperçu est
   * pointillé (rien n'est joué), la trace du patin joué est pleine et
   * s'efface. On ne dessine jamais une route d'une seule case : d'un voisin
   * à l'autre, la ligne droite ne dit rien que la case n'a pas déjà dit.
   */
  function majTrace() {
    const svg = $('.t-trace');
    if (!svg) return;
    const quoi = trace ? { chemin: trace.chemin, cls: 'jouee' } : survol ? { chemin: survol.chemin, cls: 'apercu' } : null;
    const dedans = !quoi || quoi.chemin.length < 3 ? '' : (() => {
      const pts = quoi.chemin.map(x => `${x.c + 0.5},${x.r + 0.5}`).join(' ');
      const d = quoi.chemin[0], f = quoi.chemin[quoi.chemin.length - 1];
      // UN LISERÉ SOUS LE TRAIT : la route croise la glace BLANCHE et les
      // pastilles SOMBRES des prix, et un seul trait se perd sur l'une ou
      // sur l'autre. Le liseré est de la couleur de la glace, donc il ne
      // dit rien — il fait seulement que le trait existe partout.
      return `<polyline class="t-trace-liseré ${quoi.cls}" points="${pts}"/>`
        + `<polyline class="t-trace-ligne ${quoi.cls}" points="${pts}"/>`
        + `<circle class="t-trace-bout ${quoi.cls}" cx="${d.c + 0.5}" cy="${d.r + 0.5}" r="0.13"/>`
        + `<circle class="t-trace-fin ${quoi.cls}" cx="${f.c + 0.5}" cy="${f.r + 0.5}" r="0.2"/>`;
    })();
    if (svg.dataset.contenu !== dedans) { svg.innerHTML = dedans; svg.dataset.contenu = dedans; }
  }

  /* La route qu'on vient de patiner reste le temps de la suivre des yeux. */
  function montrerTrace(chemin) {
    survol = null;
    trace = chemin && chemin.length > 2 ? { chemin } : null;
    clearTimeout(minuteurTrace);
    if (trace) minuteurTrace = setTimeout(() => { trace = null; if (!regles) majTrace(); }, 1100);
  }

  /* Où est une case, dit à qui ne voit pas la glace : tu attaques vers le haut, la rangée 1 est derrière leur filet. */
  const lieuDit = (r, c) => `${r <= FILET_HAUT + ZONE ? 'leur zone' : r >= FILET_BAS - ZONE ? 'ta zone' : 'zone neutre'}, rangée ${r + 1}, colonne ${c + 1}`;

  function majGlace() {
    if (!grilleFaite) batirGlace();
    const l = libre(m), p = porteur(m);
    const grille = $('.t-glace');
    const surLaCase = new Map(jetons().map(([, x]) => [`${x.r}-${x.c}`, x]));

    // 1. Les cases : ce qu'elles PROPOSENT à la pièce choisie, en teintes et en anneaux, jamais en mots.
    for (const cel of grille.querySelectorAll('.t-case')) {
      const r = +cel.dataset.r, c = +cel.dataset.c;
      const o = estFilet(r, c) ? null : offre(r, c);
      const piece = surLaGlace(m).find(x => x.r === r && x.c === c);
      const jouable = piece && piece.eq === 'A' && aMoi() && !attente && !enLecture() && aDesOptions(piece);
      const patin = !!o && o.type === 'deplacer';
      cel.classList.toggle('t-offre', !!o);
      cel.classList.toggle('t-offre-deplacer', patin && !o.duel);
      // Une case à dé est hachurée : l'esquive ou la bataille. Sa chance se lit sous la glace, une fois armée.
      cel.classList.toggle('t-offre-pari', patin && !!o.duel);
      cel.classList.toggle('t-offre-echec', !!o && o.type === 'cible');
      cel.classList.toggle('t-arme', !!arme && arme.vers.r === r && arme.vers.c === c);
      cel.classList.toggle('t-jouable', !!jouable);
      cel.classList.toggle('t-sel', !!piece && piece === sel && !enLecture());
      // LE RAYON ADVERSE (S38), tant que rien n'est choisi : une pièce choisie, ce sont ses cases qui parlent.
      const couv = piece || sel ? 0 : couvreurs(m, 'A', r, c).length;
      cel.classList.toggle('t-rayon', couv === 1);
      cel.classList.toggle('t-rayon-2', couv >= 2);
      cel.tabIndex = (o || jouable) ? 0 : -1;
      // Le nom d'une case se dit au lecteur d'écran, pas sur la glace : le geste, qui y est, et où (26 déc. 2026 : vingt « Patiner ici » pareils,
      // et 286 boutons sans nom). Une case vide où rien ne se joue ne se lit pas.
      const la = surLaCase.get(`${r}-${c}`), nom = !o ? (jouable ? `${piece === sel ? 'Reposer' : 'Choisir'} ${nomCourt(la.p)}` : la ? `${nomCourt(la.p)}, ${la.eq === 'A' ? 'à toi' : 'à eux'}` : '')
        : o.type === 'cible' ? `Viser ${nomCourt(o.cible.p)}`
        : o.duel ? `Patiner, ${o.bataille ? 'bataille' : 'esquive'} ${cote(o.duel)}` : 'Patiner';
      if (nom) cel.setAttribute('aria-label', `${nom}${la && la === p ? ', a la rondelle' : ''}, ${lieuDit(r, c)}`); else cel.removeAttribute('aria-label');
      if (nom) cel.removeAttribute('aria-hidden'); else cel.setAttribute('aria-hidden', 'true');
    }

    majTrace();

    /*
     * 2. LA RONDELLE NE SE TÉLÉPORTE PAS (S45). JP : *genre pas de puck qui
     * se téléporte lol*. Le jeton n'existait QUE libre : une passe, un tir,
     * un dégagement la faisaient disparaître d'une case et reparaître à
     * l'autre bout, sans rien traverser. Il est maintenant TOUJOURS là, posé
     * sur la case de la rondelle — portée ou libre — donc la transition CSS
     * la fait voyager d'elle-même, comme elle fait glisser les pièces. Le
     * point d'or ne s'allume que quand elle est libre : c'est l'état qui
     * change, pas l'objet. Seul un SIFFLET a le droit de la reposer ailleurs
     * d'un coup (`.saute`), parce que là c'est l'arbitre qui la pose.
     */
    /*
     * ET LE SIFFLET N'EST PLUS UN SAUT MUET (S74). `.saute` reposait la
     * rondelle d'un coup à chaque arrêt de jeu, mais le compteur qu'il lisait
     * (`m.arrets`) ignorait le but et la fin de période — la rondelle y
     * GLISSAIT du tireur jusqu'au point du centre. C'est la lecture du
     * trajet qui décide maintenant où est le jeton, à chaque instant ; hors
     * lecture, il est là où le trajet l'a laissé (`m.ici` : au fond du filet
     * après le but qui finit le match).
     */
    const jeton = grille.querySelector('.t-rondelle-libre-jeton');
    const pilote = pilotes.get('rondelle');
    // La rondelle dessinée et la case du point : UNE source, `rondelleVue` (plus bas, hors de l'écran, pour le juge).
    const { pos, tenue: tenueVue } = rondelleVue(m, pilote);
    // Le second toucher pose tout sans glisser (S75) : la position est prise, pas animée.
    const coupe = sansTransition;
    sansTransition = false;
    const glisse = ms => (coupe ? 'none' : ms ? `transform ${Math.round(ms / vitesse)}ms linear` : '');
    jeton.hidden = !pos;
    jeton.classList.toggle('libre', pilote ? !!pilote.libre : !!l);
    rondelleLibreVue = jeton.classList.contains('libre');
    jeton.classList.toggle('saute', !!(pilote && pilote.saute));
    jeton.style.transition = glisse(pilote && pilote.ms);
    /*
     * LE POINT DU PORTEUR SUIT LA RONDELLE QU'ON VOIT (S75). Il lisait le
     * porteur du MOTEUR : pendant que la glace restait figée au sifflet, il
     * sautait déjà sur le centre qui allait gagner la mise au jeu. Pendant
     * une lecture, il va à la pièce MONTRÉE sur la case de la rondelle
     * montrée, si quelqu'un la tient (`tenue`) — le gardien qui l'a gelée,
     * le porteur pris hors-jeu —, et à personne pendant qu'elle voyage.
     * Hors lecture aussi, il ne se pose que LÀ où la rondelle est dessinée (`rondelleVue`, déc. 2026).
     */
    if (pos) {
      jeton.style.setProperty('--tr', pos.r);
      jeton.style.setProperty('--tc', pos.c);
    }
    /*
     * ET IL L'ATTEND LÀ OÙ ELLE EST DESSINÉE (nov. 2026). Le pas qui donne la rondelle au receveur tombe à l'heure du
     * minuteur ; sa glissade, elle, part au calcul de style qui suit le pas d'avant. Une machine chargée (une image de
     * 200 ms) la faisait partir en retard : le receveur portait son point pendant qu'elle volait encore, jusqu'à huit
     * cases plus loin (le smoke de Sur table, une fois en CI). Le point attend donc que la rondelle DESSINÉE soit à moins
     * d'une case du jeton qui la tient ; sinon, la glace se redessine quand sa glissade finit.
     */
    /*
     * ET LA PIÈCE AUSSI (déc. 2026). Une pièce qui patine vers une rondelle LIBRE la reçoit au pas qui l'y pose, pendant que
     * sa glissade court encore : la rondelle, elle, ne bouge pas, et rien ne retenait le point — il voyageait sur la pièce,
     * jusqu'à deux cases de la rondelle sur une machine chargée (le smoke de Sur table, une fois en cinq, main compris ;
     * six cases, à chaque match, les pièces ralenties : `LENT=4`). On attend donc aussi la glissade de la pièce (ses
     * transitions seulement : une animation sans fin, l'anneau de la pièce visée, ne finirait jamais).
     */
    const pointRetenu = el => {
      const quiGlisse = x => (x.getAnimations ? x.getAnimations() : []).filter(a => a.playState === 'running');
      const vol = coupe ? [] : [...quiGlisse(jeton), ...quiGlisse(el).filter(a => typeof CSSTransition !== 'undefined' && a instanceof CSSTransition)];
      if (!vol.length) return false;
      const a = jeton.getBoundingClientRect(), b = el.getBoundingClientRect(), cote = a.width || 1;
      if (Math.hypot(a.left + a.width / 2 - b.left - b.width / 2, a.top + a.height / 2 - b.top - b.height / 2) / cote <= 1) return false;
      if (!pointEnAttente) {
        pointEnAttente = Promise.all(vol.map(x => x.finished)).catch(() => {}).then(() => {
          pointEnAttente = null;
          if (!regles && grilleFaite) majGlace();
        });
      }
      return true;
    };

    // 3. Les pièces : on DÉPLACE les éléments, on ne les recrée pas.
    const couche = grille.querySelector('.t-pieces');
    const vues = new Set();
    for (const [cle, x] of jetons()) {
      vues.add(cle);
      let el = couche.querySelector(`[data-jeton="${cle}"]`);
      if (!el) {
        el = document.createElement('div');
        el.dataset.jeton = cle;
        // UNE PIÈCE QUI ENTRE, ENTRE (S74) : le puni qui sort du cachot, le
        // sixième patineur, le trio de la prolongation. Elle apparaissait
        // d'un coup au centre de la glace ; elle s'y pose maintenant, et
        // l'attribut survit aux classes que chaque rendu réécrit.
        el.dataset.neuf = '1';
        // Retiré après, sinon l'entrée rejouerait chaque fois qu'une autre animation (`.visee`) la quitte.
        setTimeout(() => { delete el.dataset.neuf; }, 450);
        el.className = 't-jeton';
        couche.appendChild(el);
      }
      const b = x.eq === 'A' ? bA : pB;
      // La lecture d'abord (le patin le long de sa route), puis la photo du
      // sifflet, puis le moteur : la pièce n'est jamais montrée là où elle
      // n'est pas encore arrivée.
      const ici = pilotes.get(cle) || (photo && photo[cle]) || x;
      el.style.transition = glisse(pilotes.get(cle) && pilotes.get(cle).ms);
      el.style.setProperty('--tr', ici.r);
      el.style.setProperty('--tc', ici.c);
      el.style.setProperty('--pf', b.bg);
      el.style.setProperty('--pi', b.ink);
      el.style.setProperty('--pl', x.eq === 'A' ? vA : lB);
      /*
       * LE HORS-JEU SE VOIT AVANT DE SE SIFFLER (S45). Une pièce qui devance
       * la rondelle est en position de hors-jeu : elle porte sa marque, et
       * la rondelle qui entre derrière elle est un sifflet. Sans ça, la
       * règle ne se lit qu'au moment où elle coûte quelque chose.
       */
      const horsJeuIci = !x.gardien && enPositionHorsJeu(m, x);
      const jouableIci = x.eq === 'A' && !x.gardien && aMoi() && !attente && !enLecture() && aDesOptions(x);
      el.className = `t-jeton t-piece ${x.eq === 'A' ? 'mienne' : 'sienne'}`
        + (x.gardien ? ' gardien' : '') + (x.etourdi ? ' etourdi' : '')
        + (!x.gardien && x.eq === m.tour && (x.fait || (x.agi && x.deplace)) && !enLecture() ? ' jouee' : '')
        + (jouableIci ? ' jouable' : '')
        + (x === sel && !enLecture() ? ' choisie' : '')
        + (dernier && dernier.piece === x ? ' agit' : '')
        + (dernier && dernier.cible === x ? ' visee' : '')
        + (horsJeuIci ? ' horsjeu' : '');
      const rond = tenueVue && ici.r === tenueVue.r && ici.c === tenueVue.c && !pointRetenu(el) ? '<span class="t-rondelle"></span>' : '';
      // Le souffle et le hors-jeu sont des anneaux (la feuille de style), plus des signes posés sur le jeton.
      const etat = x.gardien ? 'frais' : etatSouffle(m, x);
      el.classList.toggle('t-essouffle', etat === 'fatigue');
      el.classList.toggle('t-sans-souffle', etat === 'vide');
      const dedans = `${visage(x.p)}${rond}`;
      if (el.dataset.contenu !== dedans) { el.innerHTML = dedans; el.dataset.contenu = dedans; }
    }
    for (const el of couche.querySelectorAll('[data-jeton]')) {
      if (!vues.has(el.dataset.jeton)) el.remove();
    }
    // Sans transition, la nouvelle case doit être PRISE avant que le rendu suivant rende la transition : on force le calcul.
    if (coupe) void grille.offsetWidth;

    // 4. Les deux dés, chacun à côté de celui qui le jette, et le verdict qui suit.
    /*
     * LES GESTES NE SONT PLUS SUR LA GLACE (1.0, oct.). JP : *popup le menu
     * sous le jeu en boutons emoji, pour pas être par-dessus le jeu*. La carte
     * de commandes de S45 se posait à côté de la pièce : elle couvrait des
     * pièces, et en haut de la glace son ✕ passait sous l'en-tête et ne se
     * touchait plus. Les gestes vivent maintenant dans la barre sous la glace
     * (`dock`), en boutons emoji, tous dans le même ordre, chacun avec sa cote
     * ou sa raison.
     */
    const des = momentVu ? null : deGlace;
    poserSurGlace(grille.querySelector('.t-de-lance'), des && { ...deGlace, ...deGlace.lance }, deGlaceHtml);
    poserSurGlace(grille.querySelector('.t-de-en-face'), des && deGlace.enFace && { ...deGlace, ...deGlace.enFace, sien: true }, deGlaceHtml);
    poserSurGlace(grille.querySelector('.t-lumiere'), momentVu && momentVu.jet ? momentVu : null, siffletHtml);
    poserSurGlace(grille.querySelector('.t-flash'), flash, flashHtml);
    poserSurGlace(grille.querySelector('.t-sifflet'), coupDeSifflet, siffletHtml);
  }

  /*
   * LES DEUX DÉS NE COUVRENT PERSONNE (JP, 1er janv. 2027, sur maquette). Le dé se posait au-dessus de la case du geste, donc sur le
   * gardien qu'on visait, et celui d'en face ne se voyait pas. Chacun pose le sien sur une case libre à côté de lui : vers le centre
   * de la glace d'abord, jamais sur une pièce ni sur l'autre dé. `places` : où les pièces sont à l'écran quand le dé tombe.
   */
  const AUTOUR = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]];
  function placeDuDe(ici, prises) {
    const sens = ici.c < COLS / 2 ? 1 : -1;
    const voisines = AUTOUR.map(([r, c]) => ({ r: ici.r + r, c: ici.c + c * sens })).filter(v => v.r >= 0 && v.r < RANGS && v.c >= 0 && v.c < COLS);
    return voisines.find(v => !estFilet(v.r, v.c) && !prises.some(x => x.r === v.r && x.c === v.c)) || voisines[0];
  }
  const placesDesPieces = () => new Map(surLaGlace(m).map(x => [x, { r: x.r, c: x.c }]));
  function poserLesDes(jet, cote, piece, ici, places) {
    const prises = [...places.values(), ici], la = jet.contre && (places.get(jet.contre) || { r: jet.contre.r, c: jet.contre.c });   // le gardien n'est pas des cinq
    const lance = placeDuDe(ici, prises);
    deGlace = { jet, cote, piece, n: ++noJet, lance, enFace: la ? placeDuDe(la, [...prises, lance]) : null };
  }

  /* ======================================================================
     LE DÉ SE JETTE SUR LA GLACE, LÀ OÙ LE GESTE SE JOUE.

     JP : *je veux voir les dés et résultats sur la glace genre, animation*.
     Le dé vivait sous le plateau, dans une boîte de texte : on tirait au
     filet et on baissait les yeux pour savoir si ça rentrait. Il est
     maintenant POSÉ SUR LA CASE de la pièce qui agit — il tombe, il roule
     (six faces qui défilent), il s'arrête sur son chiffre — et le verdict
     du moteur (BUT !, ARRÊT, REVIREMENT, VOLÉE !) éclate sur la case où la
     chose est arrivée : le filet pour un tir, la victime pour un contact.

     Deux précautions. Il n'intercepte aucun clic (`pointer-events: none`) — la case dessous
     reste jouable. Et il porte une clé (`data-cle`) : sans elle, deux jets
     de suite réutilisaient le même élément et l'animation ne repartait pas,
     donc le deuxième dé apparaissait déjà arrêté.
     ====================================================================== */

  /* Poser une chose sur une case, ou la cacher. `html(x)` en fait le contenu. */
  function poserSurGlace(el, x, html) {
    if (!el) return;
    el.hidden = !x;
    if (!x) { el.dataset.cle = ''; el.innerHTML = ''; return; }
    el.style.setProperty('--tr', x.r);
    el.style.setProperty('--tc', x.c);
    const cle = html(x, true);
    const neuf = el.dataset.cle !== cle;
    if (neuf) { el.dataset.cle = cle; el.innerHTML = html(x); }
  }

  /*
   * LES SIX FACES DÉFILENT, PUIS LE DÉ S'ARRÊTE. Le tambour est un ruban de
   * six chiffres qu'une animation CSS fait passer derrière une fenêtre de la
   * taille d'un chiffre ; il se fige sur la face tirée. Aucune minuterie en
   * JavaScript : l'animation part toute seule quand l'élément est écrit, et
   * `prefers-reduced-motion` la coupe sans rien casser — le bon chiffre est
   * déjà à la bonne place.
   */
  /*
   * LE DÉ SE LIT COMME UN MATCH, PAS COMME UNE ÉQUATION (S75). Il disait
   * « +8 = 10 c. 1 +8 = 9 · son 1 » : le passage du testeur l'a appelé du
   * jargon, et un enfant n'y lit rien. Il dit maintenant qui contre qui —
   * « Toi 10 contre 9 », « MTL 8 contre toi 11 », « Toi 7 · il faut 4 » —
   * puis le geste et son verdict. Le détail des modificateurs reste sur la
   * cote du geste, AVANT de s'engager, là où il sert à décider.
   *
   * ET QUAND LE DÉ CONTREDIT LES TOTAUX, IL DIT POURQUOI. Une passe à 9
   * contre 3 qui rate sur un 1 lisait « RATÉ » sans un mot : c'est la règle
   * (un 1 naturel perd, un 6 naturel gagne, des deux côtés), mais une règle
   * qui ne se dit pas au moment où elle frappe ressemble à un bogue. La
   * ligne dit donc « 1 naturel : raté » exactement quand le naturel a
   * renversé les totaux, et « égalité » quand les totaux étaient égaux.
   */
  const parLesTotaux = j => gagneAuxTotaux(j.total, j.total2, j.rondelle);
  /*
   * LE DÉ SE DÉCOMPOSE, DES DEUX CÔTÉS (la revue du 21 déc. 2026). « Toi 7
   * contre 11 » ne montrait qu'un total, jamais le dé d'en face : on ne
   * savait pas si l'on avait perdu au dé ou à la fiche. La ligne dit
   * maintenant « dé 4 + TI 5 = 9 contre dé 3 + AR 6 = 9 » : le dé, le nombre
   * de la fiche (`brut`), ce qui s'y ajoute (soutiens, habileté, souffle, la
   * place du gardien) en un seul « + 1 », et le total — après une relance
   * aussi, puisque le jet relancé garde le reste.
   */
  const partDuDe = (de, mod, mot, base) => {
    const b = Number.isFinite(base) ? base : mod, plus = mod - b;
    return `dé ${de} + ${mot ? `${mot} ` : ''}${b}${plus ? ` ${plus > 0 ? '+' : '−'} ${Math.abs(plus)}` : ''} = ${de + mod}`;
  };
  /*
   * UNE FACE DE DÉ, EN POINTS (V37, tranche 2) : le dé reste sur la glace, mais
   * ses faces sont des points comme sur une table, pas des chiffres.
   */
  const POINTS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [0, 2], [2, 0], [2, 2]], 5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]], 6: [[0, 0], [1, 0], [2, 0], [0, 2], [1, 2], [2, 2]] };
  const face = n => `<svg class="t-face" viewBox="0 0 3 3" aria-hidden="true">${POINTS[n].map(([x, y]) => `<circle cx="${x + 0.5}" cy="${y + 0.5}" r="0.32"/>`).join('')}</svg>`;
  const FACES = [0, 1, 2].map(() => [1, 2, 3, 4, 5, 6].map(face).join('')).join('');
  // Le tambour porte TROIS fois les six faces : l'animation le fait défiler jusqu'à la bonne face du troisième bloc. Après une relance, le dé d'en face ne roule plus.
  const tambour = (n, pose) => `<span class="t-dg-fenetre${pose ? ' pose' : ''}"><span class="t-dg-tambour" style="--face:${n - 1}">${FACES}</span></span>`;
  const couleurDe = cote => (cote === 'A' ? vA : lB);
  const autreCamp = cote => (cote === 'A' ? 'B' : 'A');
  function deGlaceHtml(d, cleSeule) {
    if (cleSeule) return `${d.n}`;
    const j = d.jet, cote = d.sien ? autreCamp(d.cote) : d.cote;
    return `<span class="t-dg" style="--pl:${couleurDe(cote)}">${tambour(d.sien ? j.de2 : j.de, d.sien && j.relance)}</span>`;
  }

  /*
   * LE DUEL SE MONTRE (JP, 1er janv. 2027, sur maquette : *Oui, comme sur l'image*) : les deux visages, les deux dés, ce que la fiche
   * ajoute, les deux totaux ; puis ce qui arrive, en mots. La ligne disait « Toi : dé 3 + TI 4 + 2 = 9 contre dé 6 + AR 2 = 8 », et les
   * tuiles « perdu » pendant que le dé roulait encore. Le duel prend leur place le temps du jet, et tait le résultat jusqu'à l'arrêt.
   */
  const AVANT_LE_DE = { tir: (n, c, j) => (j.devie ? `${n} tire, ${nomCourt(j.devie.p)} dévie` : `${n} tire`), passe: n => `${n} passe`, fond: n => `${n} l'envoie au fond`, esquive: n => `${n} esquive`,
    echec: (n, c) => `${n} frappe ${c}`, vol: (n, c) => `${n} harponne ${c}`, dejouer: (n, c) => `${n} feinte ${c}`, bataille: n => `${n} se bat pour la rondelle` };
  const APRES_LE_DE = {
    tir: (n, c, j) => (!j.reussi ? (c ? `Arrêté par ${c}` : `${n} rate le filet désert`) : j.refuse ? 'But refusé' : `But ${deNom(j.devie ? nomCourt(j.devie.p) : n)} !`),
    passe: (n, c, j) => (j.reussi ? 'Passe réussie' : 'Passe ratée'),
    fond: (n, c, j) => (j.reussi ? 'Au fond' : 'Dégagement raté'),
    esquive: (n, c, j) => (j.reussi ? `${n} passe` : 'Esquive ratée'),
    echec: (n, c, j) => (j.issue === 'sol' ? `${c} est au sol` : j.issue === 'pousse' ? `${c} est poussé` : `${n} manque ${c}`),
    vol: (n, c, j) => (j.reussi ? `${n} prend la rondelle` : `${n} manque ${c}`),
    dejouer: (n, c, j) => (j.reussi ? `${n} déjoue ${c}` : 'Feinte ratée'),
    bataille: (n, c, j) => `${n} ${j.reussi ? 'gagne' : 'perd'} la bataille`,
  };
  /* Pourquoi, quand les totaux ne le disent pas : un naturel les renverse, ou ils sont égaux. */
  function pourquoi(j) {
    if (parLesTotaux(j) !== j.reussi) {
      if (j.de === 6 && j.reussi) return 'Un 6 gagne toujours.';
      if (j.de === 1 && !j.reussi) return 'Un 1 perd toujours.';
      if (j.opp && j.de2 === 6 && !j.reussi) return j.quoi === 'tir' ? 'Un 6 du gardien bloque toujours.' : 'Un 6 d\'en face gagne toujours.';
      if (j.opp && j.de2 === 1 && j.reussi) return 'Un 1 d\'en face perd toujours.';
    }
    if (j.issue === 'pousse') return `${j.total === j.total2 ? 'Égalité : il' : 'Il'} recule d'une case.`;
    if (j.opp && j.total === j.total2) return `Égalité : elle va à qui ${j.rondelle ? 'joue la rondelle' : 'défend'}.`;
    return '';
  }
  function duelHtml(d) {
    const j = d.jet, moi = d.cote === 'A', n = nomCourt(d.piece.p), c = j.contre ? nomCourt(j.contre.p) : '';
    const mots = j.mots || [], brut = j.brut || [], bon = (j.reussi && !j.refuse) === moi, seuil = j.rondelle ? j.total2 : j.total2 + 1;
    const plus = (mod, base, mot) => { const b = Number.isFinite(base) ? base : mod, x = mod - b; return `+${b} ${mot || ''}${x ? ` ${x > 0 ? '+' : '−'}${Math.abs(x)}` : ''}`; };
    const camp = (x, cote, de, pose, ajout) => `<div class="t-duel-camp" style="--pl:${couleurDe(cote)}">${visage(x.p)}<b>${esc(nomCourt(x.p))}</b><small>${tambour(de, pose)}${esc(ajout)}</small></div>`;
    const enFace = j.contre ? camp(j.contre, autreCamp(d.cote), j.de2, j.relance, plus(j.mod2, brut[1], mots[1]))
      : `<div class="t-duel-camp seul"><b>${j.quoi === 'tir' ? 'Filet désert' : 'Personne'}</b><small>un seul dé</small></div>`;
    const finit = attente && attente.coupe && !j.reussi, retour = j.quoi === 'tir' && c ? ', sauf s\'il laisse un retour' : '';
    const cout = finit ? (!j.relance && A.relance ? `Sans ta relance, ton tour finit${retour}.` : `Ton tour finit${retour}.`) : attente ? '' : perdusTexte;
    const passifs = [j.passif, j.passifFace].filter(Boolean).map(y => `${nomCourt(y.piece.p)}, «\u00a0${y.x.nom}\u00a0»\u00a0: +2${y.par ? `, servi par ${nomCourt(y.par)}` : ''}.`).join(' ');   // un passif a joué (js/table.js)
    const total = x => `<b class="roule"><span>?</span><span>${x}</span></b>`;
    const dit = `${n} : ${partDuDe(j.de, j.mod, mots[0], brut[0])} ${j.opp ? `contre ${c} : ${partDuDe(j.de2, j.mod2, mots[1], brut[1])}` : `· il faut ${seuil}`}`;
    return `<div class="t-duel" data-jet="${d.n}">
        ${camp(d.piece, d.cote, j.de, false, plus(j.mod, brut[0], mots[0]))}
        <div class="t-duel-totaux" role="img" aria-label="${esc(dit)}">${total(j.total)}<i>${j.opp ? 'contre' : 'il faut'}</i>${j.opp ? total(j.total2) : `<b>${seuil}</b>`}</div>
        ${enFace}
        <div class="t-duel-mot avant" aria-hidden="true"><b>${esc(AVANT_LE_DE[j.quoi](n, c, j))}</b><span>${cote({ a: j.mod, b: j.mod2, opp: j.opp, rondelle: j.rondelle, loin: j.loin, refuse: j.refuse, contact: j.quoi === 'echec' })} de chances. ${esc(passifs)}</span></div>
        <div class="t-duel-mot apres ton-${bon ? 'chaud' : 'rouge'}" role="status" aria-live="polite"><b>${esc(APRES_LE_DE[j.quoi](n, c, j))}</b><span>${esc([pourquoi(j), passifs, cout].filter(Boolean).join(' '))}</span></div>
      </div>`;
  }

  // L'éclat du verdict : un anneau à la couleur de ce qu'il vaut pour toi ; le mot est dans la ligne.
  const flashHtml = (f, cleSeule) => (cleSeule ? `${f.n}` : `<span class="t-eclair t-flash-${f.ton}"></span>`);

  /*
   * LE VERDICT VIENT DU MOTEUR, JAMAIS D'UNE SUPPOSITION. Après un geste, on
   * relit ce que le moteur vient d'écrire au fil et on garde le premier genre
   * qui a un mot — du plus ancien au plus neuf, sinon un but suivi de sa mise
   * au jeu s'annoncerait « mise au jeu ». Si le moteur n'a rien dit de
   * notable, il n'y a pas de verdict : on n'invente pas d'événement.
   */
  /*
   * LE MOT, CE QU'IL VAUT POUR CELUI QUI A JOUÉ, ET OÙ IL TOMBE. La couleur
   * se déduit du camp (S75b) : un « GAGNÉE ! » vert quand l'adversaire gagne
   * la bataille, c'est une mauvaise nouvelle déguisée en bonne. +1 : bon
   * pour qui a joué — vert si c'est toi, rouge si c'est lui ; −1 : l'inverse ;
   * 0 : neutre, en bleu. Ton but est en or, le sien en rouge. Quelques mots
   * se disent autrement quand c'est lui (`motSien`).
   */
  const VERDICTS = {
    but:        ['BUT !', 1, 'filet'],
    retour:     ['RETOUR !', 1, 'filet'],
    arret:      ['ARRÊT', -1, 'filet'],
    vol:        ['VOLÉE !', 1, 'cible'],
    // « FRAPPÉ ! », le verbe du geste (« Frapper », reglesDuPlateau) : « ÉCHEC ! » en vert se lisait « raté » (la revue du 21 déc.).
    echec:      ['FRAPPÉ !', 1, 'cible'],
    rate:       ['MANQUÉ', -1, 'cible'],
    revirement: ['REVIREMENT', -1, 'defaut'],
    degage:     ['AU FOND', 0, 'cible'],
    dejoue:     ['FEINTÉ !', 1, 'cible'],
    bataille:   ['GAGNÉE !', 1, 'cible', 'PERDUE'],
    punition:   ['PUNITION', -1, 'defaut'],
    horsjeu:    ['HORS-JEU', -1, 'defaut'],
    desert:     ['FILET DÉSERT', 0, 'defaut'],
    icing:      ['DÉGAGEMENT REFUSÉ', -1, 'defaut'],
    refuse:     ['BUT REFUSÉ', -1, 'filet'],
  };
  const tonDe = (genre, sens, camp) => {
    const pourToi = camp === 'A' ? sens : -sens;
    if (genre === 'but') return camp === 'A' ? 'or' : 'rouge';
    return pourToi > 0 ? 'chaud' : pourToi < 0 ? 'rouge' : 'froid';
  };

  function verdict(avant, ou, quoi = null, delai = 0, camp = 'A') {
    // La lecture d'abord (S74) : elle dit QUAND la rondelle arrive, et le mot
    // attend ce moment-là — un ARRÊT qui éclate pendant que la rondelle vole
    // encore vers le filet, c'est lire la fin avant l'histoire.
    const impact = preparerLecture(delai ? ROULE : 0);
    const neufs = m.fil.slice(0, Math.max(0, m.fil.length - avant)).reverse();
    // Le geste s'entend quand le dé s'arrête, ce que le moteur en a dit quand la rondelle arrive (S75).
    sonner(neufs.map(e => e.genre), quoi, delai ? ROULE / 1000 / vitesse : 0, impact / 1000);
    flash = null;
    flashAuBut = null;
    let f = null;
    for (const e of neufs) {
      const v = VERDICTS[e.genre];
      if (!v) continue;
      const place = ou[v[2]] || ou.defaut;
      if (!place) break;
      f = { r: place.r, c: place.c, texte: camp !== 'A' && v[3] ? v[3] : v[0], ton: tonDe(e.genre, v[1], camp), n: ++noJet };
      break;
    }
    clearTimeout(minuteurFlash);
    if (f && impact > 0 && enLecture()) flashAuBut = f;
    else if (f) montrerFlash(f);
  }

  /** Le verdict éclate, et s'efface tout seul. */
  function montrerFlash(f) {
    flash = f;
    flashAuBut = null;
    clearTimeout(minuteurFlash);
    minuteurFlash = setTimeout(() => { flash = null; if (!regles) majGlace(); }, 1200);
    if (!regles && grilleFaite) majGlace();
  }

  /* ======================================================================
     LA LECTURE DU TRAJET (S74)
     ======================================================================
     Après chaque geste — le tien ou le sien — on lit ce que le moteur a
     ajouté au trajet de la rondelle (`m.trajet`) et au dernier patin
     (`m.patin`), et on le JOUE, une étape après l'autre :

       le patin       la pièce suit sa route case par case (elle contourne
                      qui elle a contourné, jamais à travers le filet), et
                      la rondelle avec elle si c'est le porteur
       la passe, le tir, la relance, l'interception
                      la rondelle traverse, à une vitesse qui suit la distance
       le rebond      elle va d'abord là où elle a été perdue (le gardien,
                      le receveur manqué), puis roule à côté
       le sifflet     la glace reste figée comme l'arbitre l'a vue, le
                      sifflet se pose sur le point avec son mot ; puis tout
                      le monde se replace et la rondelle est posée au point

     Toucher la glace pendant la lecture la finit d'un coup : le mot du
     sifflet reste le temps d'être lu. Et rien ne se joue pendant qu'elle
     roule — la glace qu'on voit n'est pas encore celle du moteur.
     ====================================================================== */
  const PAS_PATIN = 85;          // une case de patin
  const PAS_RONDELLE = 45;       // une case de rondelle qui voyage
  const ROULE = 540;             // le dé de l'adversaire roule avant que la rondelle parte
  const SIFFLET_TIENT = 900;     // la glace figée, le mot de l'arbitre posé
  const SIFFLET_RESTE = 1200;    // le mot reste encore, le temps que tout le monde se replace
  const MOMENT_TIENT = 2000;      // un but et une punition se regardent : leur carte prend le panneau ; toucher la glace passe à la suite
  const MOMENT_MINIMUM = 1000;   // même quand on accélère, on voit qui
  const APRES_MOMENT = 300;      // la glace a déjà tenu le temps de la carte : l'arbitre ne la fige pas une deuxième fois
  const REBOND = 150;
  const REMISE = 260;            // l'arbitre pose la rondelle au point, tout le monde se replace
  const voyage = n => Math.min(560, Math.max(170, n * PAS_RONDELLE));
  const cleDe = x => (x.gardien ? `${x.eq}-G` : `${x.eq}-${x.role}`);
  // Après ces étapes-là, la rondelle est LIBRE : le point d'or s'allume.
  const LIBRE_APRES = new Set(['fond', 'retour', 'ricochet', 'echappe', 'large', 'banc']);
  let rondelleLibreVue = false;

  const enLecture = () => fileLecture.length > 0 || !!minuteurLecture;
  const resteLecture = () => (enLecture() ? Math.max(0, finLecture - Date.now()) : 0);

  /** Le sifflet sur la glace : le point de mise au jeu bat (la feuille de style) ; le mot de l'arbitre est dans la ligne. */
  const siffletHtml = (s, cleSeule) => (cleSeule ? `${s.n}` : '');

  /*
   * Prépare et lance la lecture de ce que le moteur vient de jouer. Rend le
   * temps (ms) qu'il faudra à la rondelle pour ARRIVER — c'est là que le
   * verdict éclate. `attente` : le dé de l'adversaire roule d'abord.
   */
  function preparerLecture(attente = 0) {
    const etapes = m.trajet.slice(trajetLu);
    // Un patin n'est lu qu'une fois la pièce ARRIVÉE : pendant qu'un dé
    // d'esquive attend ta décision, elle n'a pas encore bougé.
    const arrive = m.patin && m.patin !== patinVu && m.patin.piece.r === m.patin.vers.r && m.patin.piece.c === m.patin.vers.c;
    const patin = arrive ? m.patin : null;
    // LE DÉ ADVERSE ROULE MÊME QUAND LA RONDELLE NE BOUGE PAS (S75) : une mise
    // en échec ratée n'a pas de trajet, et son MANQUÉ, son fil et son son
    // tombaient pendant que le dé tournait encore. L'attente est une lecture
    // à elle seule, et ce que le moteur en dit attend qu'elle finisse.
    if (!etapes.length && !patin && !attente) return 0;
    trajetLu = m.trajet.length;
    if (patin) patinVu = patin;
    // Jamais deux lectures l'une sur l'autre : la précédente se POSE, elle ne glisse pas en travers (S75).
    if (enLecture()) { vider(); sansTransition = true; }
    vitesse = presse ? VITE : 1;
    const pas = [];
    // `attend` : un pas où rien ne glisse (le dé qui roule, la glace figée au sifflet) — l'accéléré peut le raccourcir.
    const pousser = (duree, faire, attend = false) => pas.push({ duree, faire, attend });
    const but = (A.buts > vu.A || B.buts > vu.B) && m.dernierBut;
    const punition = m.dernierePunition !== punitionLue && m.dernierePunition;
    punitionLue = m.dernierePunition;
    const periode = m.periode !== periodeLue && finDePeriode(periodeLue);
    periodeLue = m.periode;
    // Le point de départ est ce que l'écran montre DÉJÀ : sans ça, le premier
    // rendu poserait tout à l'arrivée, et la lecture repartirait de là.
    if (etapes.length) pilotes.set('rondelle', { r: etapes[0].de.r, c: etapes[0].de.c, libre: rondelleLibreVue, tenue: !rondelleLibreVue });
    if (attente) pousser(attente, () => {}, true);
    /*
     * LE POINT DU PORTEUR ARRIVE AVEC LA RONDELLE, PAS AVANT (S75b). Le pas
     * d'une passe posait la rondelle à l'arrivée ET la disait tenue : le
     * receveur portait son point dès le départ de la passe, pendant que la
     * rondelle volait encore — deux rondelles à l'écran, jusqu'à onze cases
     * l'une de l'autre (44 fois en cinq matchs, mesuré par le passage de
     * vérification). Le voyage la montre libre de mains ; un pas de durée
     * nulle, quand elle arrive, la donne au receveur.
     */
    const arrivee = () => pousser(0, () => { const x = pilotes.get('rondelle'); if (x) pilotes.set('rondelle', { ...x, tenue: true }); });
    const surRoute = (cle, route, avecRondelle) => {
      if (cle) pilotes.set(cle, { r: route[0].r, c: route[0].c });
      for (const x of route.slice(1)) pousser(PAS_PATIN, () => {
        if (cle) pilotes.set(cle, { r: x.r, c: x.c, ms: PAS_PATIN });
        if (avecRondelle) pilotes.set('rondelle', { r: x.r, c: x.c, ms: PAS_PATIN, libre: false, tenue: true });
      });
    };
    // Le patin d'une pièce SANS la rondelle, avant tout le reste : c'est lui
    // qui arrive sur une rondelle libre, ou qui se place.
    const duPorteur = patin && etapes.some(e => e.genre === 'patin' && e.a.r === patin.vers.r && e.a.c === patin.vers.c);
    if (patin && !duPorteur) surRoute(cleDe(patin.piece), patin.chemin.length ? patin.chemin : [patin.de, patin.vers], false);
    // La glace QUAND l'arbitre a sifflé : les pièces y restent jusqu'à la remise en place.
    const mj = etapes.find(e => e.genre === 'mj');
    if (mj && mj.photo) photo = mj.photo;
    let impact = -1;
    for (const e of etapes) {
      if (e.genre === 'mj') {
        if (impact < 0) impact = pas.length;
        pousser(but || punition || periode ? APRES_MOMENT : SIFFLET_TIENT, () => {
          clearTimeout(minuteurSifflet);
          // LE MOT NE COUVRE PAS LES DEUX CENTRES (S75) : ils se font face sur les rangées collées au point ;
          // il se pose deux rangées plus loin, du côté qui s'éloigne du filet le plus proche.
          coupDeSifflet = { r: e.point.r, c: e.point.c, mot: e.mot, ou: e.point.nom, n: ++noJet };
        }, true);
        // L'arbitre pose la rondelle au point, tout le monde se replace, le centre la gagne.
        pousser(REMISE, () => {
          photo = null;
          // Le jeu est arrêté : le dé du geste qui l'a arrêté n'a plus rien à dire sur la glace.
          deGlace = null;
          /*
           * LE REPLACEMENT EST UN PAS DE LA LECTURE (7 nov. 2026). Les pièces
           * glissaient à leur place de mise au jeu au rythme de la feuille de
           * style (240 ms), jamais accéléré, pendant que la lecture, elle,
           * l'était : au toucher (VITE), la rondelle arrivait au centre qui la
           * gagne en 100 ms, et son point voyageait sur lui, encore en route,
           * jusqu'à 5,7 cases d'elle (smoke_table, le CI de la PR #365 : quatre
           * images, selon le moment du toucher). Le replacement dure REMISE,
           * divisé par la vitesse comme le reste : il finit avant que la
           * rondelle arrive, à toute vitesse.
           */
          for (const k of [...pilotes.keys()]) if (k !== 'rondelle') pilotes.delete(k);
          for (const [cle, x] of jetons()) pilotes.set(cle, { r: x.r, c: x.c, ms: REMISE });
          pilotes.set('rondelle', { r: e.point.r, c: e.point.c, saute: true, libre: true, tenue: false });
          // En accéléré, le mot reste moins longtemps : la suite arrive plus vite, il ne doit pas la couvrir.
          minuteurSifflet = setTimeout(() => { coupDeSifflet = null; if (!regles && grilleFaite) majGlace(); }, SIFFLET_RESTE / (vitesse > 1 ? 2 : 1));
        });
        pousser(REBOND, () => pilotes.set('rondelle', { r: e.a.r, c: e.a.c, ms: REBOND, libre: false, tenue: false }));
        arrivee();
        continue;
      }
      if (e.genre === 'patin') {
        surRoute(duPorteur ? cleDe(patin.piece) : null, e.chemin || [e.de, e.a], true);
        continue;
      }
      const libreApres = LIBRE_APRES.has(e.genre);
      // Quelqu'un la tient à l'arrivée — sauf libre, ou en vol vers le filet (le but la laisse au fond).
      const tenue = !libreApres && e.genre !== 'tir';
      const via = e.pivot && dist(e.pivot, e.de) > 0 ? e.pivot : null;
      if (via) { const d = voyage(dist(e.de, via)); pousser(d, () => pilotes.set('rondelle', { r: via.r, c: via.c, ms: d, libre: false, tenue: false })); }
      const n = dist(via || e.de, e.a);
      /*
       * AU FOND, LA RONDELLE TRAVERSE LA GLACE (S75). Elle était rangée avec les
       * rebonds (`REBOND`, 150 ms) parce qu'elle finit libre : un dégagement de
       * quinze cases durait autant qu'un ricochet d'une case. Elle voyage à la
       * vitesse d'une passe, case par case ; seul un vrai rebond — collé à ce
       * qui l'a fait — claque en 150 ms.
       */
      const d = !n ? 0 : via || (libreApres && e.genre !== 'fond') ? REBOND : voyage(n);
      // Personne ne la tient PENDANT qu'elle voyage : le receveur la reçoit à l'arrivée (S75b).
      pousser(d, () => pilotes.set('rondelle', { r: e.a.r, c: e.a.c, ms: d, libre: libreApres, tenue: tenue && !d }));
      if (tenue && d) arrivee();
    }
    // Le verdict éclate quand la rondelle ARRIVE — avant le sifflet, s'il y en a un —
    // et le pointage monte à ce moment-là, pas quand le moteur l'a décidé (S75).
    if (impact < 0) impact = pas.length;
    pas.splice(impact, 0, { duree: 0, faire: () => {
      rattraper('but');
      if (flashAuBut) montrerFlash(flashAuBut);
    } });
    // UN BUT SE REGARDE (JP, 1er janv. 2027, sur maquette) : la glace tient, la vue va au filet, la carte prend le panneau ; puis la suite.
    // Une punition aussi (même jour), et la fin d'une période (2 janv.) : après le but ou la punition du dernier jeu, s'il y en a un.
    const moments = [but ? { ...but, A: A.buts, B: B.buts, r: eqDe(m, but.piece.eq).but, c: BUT_COL, n: ++noJet } : punition, periode].filter(Boolean);
    if (moments.length) {
      const montrer = x => () => { momentVu = x; if (!x) deGlace = null; if (!regles) rendre(); };   // le duel est lu : il ne revient pas après
      pas.splice(impact + 1, 0, ...moments.map(x => ({ duree: MOMENT_TIENT, minimum: MOMENT_MINIMUM, attend: true, faire: montrer(x) })), { duree: 0, faire: montrer(null) });
    }
    const tImpact = pas.slice(0, impact).reduce((s, x) => s + dureeDe(x), 0);
    fileLecture = pas;
    finLecture = Date.now() + dureeQuiReste();
    enchainer();
    return tImpact;
  }

  const dureeDe = x => Math.max(x.duree / vitesse, x.minimum || 0);
  const dureeQuiReste = () => fileLecture.reduce((s, x) => s + dureeDe(x), 0);

  function enchainer() {
    minuteurLecture = 0;
    // La question du ✕ est ouverte : la lecture attend la réponse (S75b).
    if (enPause) { reprise.lecture = true; return; }
    const pas = fileLecture.shift();
    if (!pas) { pasCourant = null; lectureFinie(); return; }
    pas.faire();
    if (!regles && grilleFaite) majGlace();
    pasCourant = { duree: dureeDe(pas), depart: Date.now(), attend: pas.attend };
    minuteurLecture = setTimeout(enchainer, dureeDe(pas));
  }

  /*
   * LE PREMIER TOUCHER ACCÉLÈRE (S75). Les pas qui restent se jouent à VITE ;
   * celui qui glisse en ce moment finit sa course — relancé tout de suite,
   * il repartirait en travers vers la case d'après — mais une ATTENTE (le dé,
   * la glace figée au sifflet) se raccourcit. Rend faux si c'était déjà fait.
   */
  function accelerer() {
    if (!enLecture() || vitesse >= VITE) return false;
    vitesse = VITE;
    const reste = pasCourant ? Math.max(0, pasCourant.duree - (Date.now() - pasCourant.depart)) : 0;
    const ceLuiCi = pasCourant && pasCourant.attend ? reste / VITE : reste;
    clearTimeout(minuteurLecture);
    minuteurLecture = setTimeout(enchainer, ceLuiCi);
    finLecture = Date.now() + ceLuiCi + dureeQuiReste();
    return true;
  }

  /** Joue d'un coup ce qui reste de la lecture, sans redessiner : une autre la suit. */
  function vider() {
    clearTimeout(minuteurLecture);
    minuteurLecture = 0;
    while (fileLecture.length) fileLecture.shift().faire();
    pilotes.clear();
    photo = null;
  }

  /** Finir la lecture maintenant, SANS GLISSER (S75) : le second toucher, ou le geste adverse qui suit. */
  function sauterLecture() {
    if (!enLecture()) return;
    vider();
    sansTransition = true;
    lectureFinie();
  }

  /** Un toucher pendant la lecture : accélérer d'abord, poser ensuite. Devant un but, une punition ou une fin de période, il passe à la suite, au même rythme. */
  function toucherLecture() {
    if (momentVu) { clearTimeout(minuteurLecture); finLecture = Date.now() + dureeQuiReste(); enchainer(); return; }
    if (!accelerer()) sauterLecture();
  }

  function lectureFinie() {
    minuteurLecture = 0;
    pasCourant = null;
    fileLecture = [];
    pilotes.clear();
    photo = null;
    if (flashAuBut) montrerFlash(flashAuBut);
    if (regles) return;
    // La glace est de nouveau celle du moteur : ce qui s'allume, qui peut jouer.
    if (!iaEnCours) choisirSeul();
    rendre();
  }

  /*
   * LE SON SUIT LE VERDICT, IL NE LE DEVINE PAS. Même lecture du fil que le
   * verdict — du plus ancien au plus neuf — et un son par genre qui en a un
   * (`SON_DU_GENRE`). Le GESTE joue d'abord (la lame d'un tir, le patin,
   * le bâton qui se pose), puis ce que le moteur en a dit, dans l'ordre :
   * un tir suivi d'un arrêt, c'est le claquement puis le coup mat dans la
   * jambière ; suivi d'un but, c'est le claquement puis la sirène. La mise
   * au jeu qui suit un but se tait : la sirène couvre tout. Les deux camps
   * passent par ici, comme pour le verdict — un but adverse sonne pareil.
   */
  const SON_DU_GENRE = {
    but: 'but', retour: 'retour', arret: 'arret', echec: 'echec', vol: 'vol', rate: 'rate',
    revirement: 'revirement', degage: 'degage', mj: 'mj', fin: 'fin', periode: 'periode',
    dejoue: 'patin', changement: 'tap', bataille: 'vol', punition: 'periode', horsjeu: 'periode', icing: 'periode', refuse: 'periode', desert: 'periode',
    relance: 'passe',   // S74 : la sortie de zone du gardien est une passe, elle s'entend comme une passe
  };
  const PAS_SON = { tir: 0.22, patin: 0.12, passe: 0.1, echec: 0.28, arret: 0.2, retour: 0.25, vol: 0.15, rate: 0.15, degage: 0.45, mj: 0.1, periode: 0.5, fin: 2, but: 1.6, revirement: 0.2, tap: 0.08 };
  // `arrivee` (S75) : ce que le moteur en a dit sonne quand la rondelle arrive, pas avant.
  function sonner(genres, quoi, delai = 0, arrivee = 0) {
    let d = delai;
    if (quoi === 'tir') { jouerSon('tir', d); d += PAS_SON.tir; }
    else if (quoi === 'patin' || quoi === 'esquive' || quoi === 'dejouer' || quoi === 'bataille') { jouerSon('patin', d); d += PAS_SON.patin; }
    d = Math.max(d, arrivee);
    const but = genres.includes('but');
    for (const g of genres) {
      // « ok » est le genre des réussites ordinaires : seule la passe reçue a un son à elle.
      const nom = g === 'ok' ? (quoi === 'passe' ? 'passe' : null) : SON_DU_GENRE[g];
      if (!nom || (g === 'mj' && but)) continue;
      jouerSon(nom, d);
      d += PAS_SON[nom] || 0.2;
    }
  }

  /* Les trois endroits où un verdict peut tomber, pour un geste donné. */
  const placesDe = (piece, cible) => ({
    defaut: piece ? { r: piece.r, c: piece.c } : null,
    cible: cible ? { r: cible.r, c: cible.c } : (piece ? { r: piece.r, c: piece.c } : null),
    // DERRIÈRE le filet (S75) : posé SUR le filet, « BUT ! » cachait le gardien qu'il venait de battre.
    filet: piece ? { r: eqDe(m, piece.eq).but === FILET_HAUT ? FILET_HAUT - 1 : FILET_BAS + 1, c: BUT_COL } : null,
  });

  /*
   * LA FICHE DE LA PIÈCE CHOISIE, dans le volet. JP : *archétype clair dans la
   * carte de sélection*. Quatre choses la nomment, chacune sur sa ligne, et
   * chacune change la façon de la jouer :
   *
   *   l'ARCHÉTYPE  ce qu'il a fait cette saison-là (ratings.js le mesure)
   *   le GABARIT   petit et rapide, moyen, ou matador — ses bonus
   *   le TIR       sa signature, et le contexte où elle vaut mieux
   *   le SOUFFLE   combien de présences il tient encore
   *
   * Ses gestes, eux, sont sous les tuiles (`gestesDe`, `panneau`).
   */
  function fiche() {
    if (m.fini) return '';
    const tete = `<div class="t-volet-tete"><span>La pièce</span><button type="button" class="t-volet-fermer" aria-label="Fermer le volet">✕</button></div>`;
    if (!aMoi()) return `<div class="t-carte t-attente">${tete}L'adversaire joue son tour…</div>`;
    if (!sel) return `<div class="t-carte t-vide">${tete}Touche une tuile : la fiche de la pièce s'ouvre ici.</div>`;
    const st = sel.st, h = sel.hab ? HABILETES[sel.hab] : null, pa = passifDeLaPiece(m, sel);
    const arc = ARCHETYPES[archetypeKey(sel.p)] || ARCHETYPES.UNKNOWN;
    const gab = GABARITS[st.gb], tir = TIRS[st.ts] || TIRS.P;
    const pres = porteur(m) === sel ? pressionDe(m, sel) : null;
    const so = souffleDe(m, sel), soMax = souffleMax(st), etat = etatSouffle(m, sel);
    return `
      <div class="t-carte">
        ${tete}
        <div class="t-fiche">
          <span class="t-fiche-role">${esc(sel.role)}</span>
          <span class="t-fiche-nom">${esc(nomJoueur(sel.p))}</span>
          ${pres ? `<span class="t-pression ${pres.n ? 'on' : ''}" title="La pression sur la rondelle : combien de rayons adverses couvrent sa case, et le meilleur DE d'entre eux. Elle entre dans tous ses duels : un bâton, une chance ; chaque bâton de plus, −1.">Pression <b>${pres.n}</b>${pres.n ? ` <i>DE ${pres.fort}</i>` : ' <i>libre</i>'}</span>` : ''}
          <span class="t-axes">
            ${['PA', 'MA', 'TI', 'FO', 'DE'].map(k => {
              // LE TRAIT EST LE NOMBRE : le nombre qu'il majore porte sa marque, l'infobulle le nomme.
              const tr = (st.traits || {})[k];
              const T = tr && TRAITS[tr];
              return `<span class="t-axe${T ? ' majore' : ''}" title="${esc(AXE_MOT[k])}${T ? ` — ${T.icon} ${T.label} : +1` : ''}"><i>${k}</i><b>${st[k]}</b></span>`;
            }).join('')}
            <span class="t-axe t-axe-so ${etat === 'vide' ? 'vide' : etat === 'fatigue' ? 'fatigue' : ''}" title="Souffle : ${so} sur ${soMax}. Chaque activation en coûte un. Sous la moitié, une case de patin en moins ; à zéro, deux, un de moins à tous ses jets et plus d'épaule — il faut changer de trio."><i>SO</i><b>${so}<small>/${soMax}</small></b></span>
          </span>
        </div>
        <div class="t-tags">
          <span class="t-tag" title="${esc(arc.desc)} — ce qu'il a fait cette saison-là, mesuré dans ses colonnes.">${arc.icon} ${esc(arc.short)}</span>
          <span class="t-tag" title="${esc(gab.desc)}">${gab.icon} ${esc(gab.nom)}</span>
          <span class="t-tag" title="${esc(tir.desc)}">${tir.icon} ${esc(tir.nom)}</span>
          ${h ? `<span class="t-tag ${sel.habDispo ? 'on' : 'usee'}" title="${esc(h.desc)}">${h.icon} ${esc(h.nom)}${sel.habDispo ? ' +2' : ' · utilisée'}</span>` : ''}
          ${sel.hab2 ? `<span class="t-tag t-tag-gagnee ${sel.habDispo ? 'on' : 'usee'}" title="${esc(HABILETES[sel.hab2].desc)} Gagnée au tournoi : il était le joueur d'un match. Une seule utilisation par période, pour ses deux habiletés.">★ ${HABILETES[sel.hab2].icon} ${esc(HABILETES[sel.hab2].nom)} · gagnée</span>` : ''}
          ${pa ? `<span class="t-tag ${pa.parti ? 'usee' : 'on'}" title="${esc(texteDuMode(pa.x, sel.p))}">${esc(pa.x.nom)} · ${pa.parti ? 'déjà parti' : pa.par ? `servi par ${esc(nomCourt(pa.par))}, +2 à son prochain dé` : esc(momentDit(pa.x))}</span>` : ''}
          ${avecFil && fragiliteDe(sel.p) ? `<span class="t-tag t-tag-${fragiliteDe(sel.p)}" title="${fragiliteDe(sel.p) === 'solide' ? 'Il a joué presque toute sa saison : mis au sol, il se blesse une fois sur 16.' : 'Il a manqué beaucoup de matchs cette saison-là : mis au sol, il se blesse une fois sur 6.'}">${fragiliteDe(sel.p) === 'solide' ? 'Solide' : 'Fragile'}</span>` : ''}
          ${etat === 'vide' ? '<span class="t-tag alerte" title="Il n\'a plus de souffle : change de trio au début de ton tour, c\'est gratuit.">😮‍💨 Vidé</span>' : etat === 'fatigue' ? '<span class="t-tag" title="Sous la moitié de son souffle : une case de patin en moins.">💨 Fatigué</span>' : ''}
        </div>
      </div>`;
  }

  /*
   * LES GESTES DE LA PIÈCE CHOISIE (V37, tranche 2 : la maquette A). Un bouton
   * par geste ET par cible — « Passer à Lafleur », « Frapper Ratelle » — pour
   * que rien ne se vise dans une case de 26 px. Le sûr d'abord, avec le mot
   * « sûr » ; puis les paris, de la meilleure chance à la pire. Chacun sait
   * s'il peut finir le tour en ratant : le moteur le dit (`chanceQuiCoupe`,
   * la même règle que l'IA), et c'est ce qui met les autres tuiles « en jeu ».
   * Seuls les gestes jouables sont là : la maquette ne montre pas de geste
   * éteint.
   */
  function gestesDe(piece) {
    const out = [];
    if (!piece || !aMoi() || !enJeu(m, piece)) return out;
    const porte = porteur(m) === piece, action = actionLibre(m, piece);
    const coupe = o => chanceQuiCoupe(m, piece, o) !== null;
    const pari = (geste, nom, d, plus = {}) => out.push({
      geste, nom, qui: plus.cible && plus.cible.p ? nomCourt(plus.cible.p) : '', duel: d, chance: chancesDe(d), sur: false,
      coupe: coupe({ type: plus.type || geste, cible: plus.cible, vers: plus.vers }), ...plus,
    });
    // LA REPRISE ET LE TIR SUR RÉCEPTION (1.0, S35) : en plus de l'activation, et ils se perdent au geste suivant.
    if (repreneursDe(m).includes(piece)) pari('reprise', 'Reprendre le retour', duelReprise(m, piece), { type: 'tir' });
    if (receptionPossible(m) === piece) pari('reception', 'Tirer sur réception', duelTir(m, piece), { type: 'tir' });
    else if (porte && action && peutTirer(m, piece)) {
      // L'INTERFÉRENCE SE DIT AVANT LE DÉ : le tir affiche 0 %, la note dit pourquoi.
      const gene = gardienGene(m, piece);
      pari('tir', 'Tirer', duelTir(m, piece), gene ? { note: `${nomCourt(gene.p)} gêne le gardien : but refusé` } : {});
    }
    if (porte && action) {
      for (const x of devieursDe(m, piece)) pari('devie', `Dévier par ${nomCourt(x.p)}`, duelDevie(m, piece, x), { cible: x });
      for (const x of receveursDe(m, piece)) pari('passe', `Passer à ${nomCourt(x.p)}`, duelPasse(m, piece, x), { cible: x });
      // LE FOND (S41) : une zone, pas vingt cibles. Le bouton vise la meilleure case, à égalité la plus proche du centre.
      const but = eqDe(m, piece.eq).but;
      const fond = ciblesFondDe(m, piece).map(v => ({ v, ch: chancesDe(duelPasse(m, piece, v)) }))
        .sort((x, y) => y.ch - x.ch || Math.abs(x.v.c - BUT_COL) - Math.abs(y.v.c - BUT_COL) || Math.abs(x.v.r - but) - Math.abs(y.v.r - but))[0];
      if (fond) pari('fond', 'Dégager au fond', duelPasse(m, piece, fond.v), { cible: fond.v, type: 'passe', note: 'la rondelle libre, sans revirement' });
      for (const x of ciblesDejouerDe(m, piece)) pari('dejouer', `Feinter ${nomCourt(x.p)}`, duelFeinte(m, piece, x), { cible: x, note: 'un contre un' });
    }
    if (!porte && action) {
      for (const x of ciblesEchecDe(m, piece)) {
        const d = duelEchec(m, piece, x), issues = issuesDe(d);
        out.push({ geste: 'echec', nom: `Frapper ${nomCourt(x.p)}`, qui: nomCourt(x.p), cible: x, duel: d, chance: 1 - issues[2], issues, soutiens: soutiensDe(m, piece, x), sur: false, coupe: true });
      }
      for (const x of ciblesVolDe(m, piece)) pari('vol', `Harponner ${nomCourt(x.p)}`, duelVol(m, piece, x), { cible: x, note: 'la rondelle' });
    }
    if (patinLibre(m, piece)) {
      const pas = deplacementsDe(m, piece);
      const dur = pas.filter(v => esquiveRequise(m, piece, v) || (!porte && bataillePossible(m, piece, v)));
      const loin = Math.floor(porteeDe(m, piece) / 2);
      if (pas.length > dur.length) out.push({ geste: 'patin', nom: 'Patiner', note: `jusqu'à ${loin} pas, sans dé`, sur: true, chance: null, coupe: false });
      if (dur.length) {
        const d = dur.map(v => (!porte && bataillePossible(m, piece, v) ? modBataille(m, piece, v) : duelEsquive(m, piece, v))).sort((x, y) => chancesDe(y) - chancesDe(x))[0];
        out.push({ geste: 'patin', nom: porte ? 'Esquiver' : 'Patiner au contact', note: 'les cases hachurées', duel: d, chance: chancesDe(d), sur: false, coupe: porte, auMieux: true });
      }
    }
    // Le sûr d'abord, puis les paris de la meilleure chance à la pire (l'ordre qu'on joue).
    return out.sort((x, y) => (y.sur - x.sur) || ((y.chance ?? 1) - (x.chance ?? 1)));
  }

  /* Les pièces qu'un raté ferait perdre : celles de ton tour qui n'ont pas encore joué, sauf la choisie. */
  const enJeuSiRate = (piece, rate = false) => eqDe(m, 'A').pieces.filter(x => x !== piece && (rate || !m.encours.ouvertes.includes(x)) && !x.fait && !x.gardien && peutJouer(x));
  const noms = xs => {
    const n = xs.map(x => nomCourt(x.p));
    return n.length <= 1 ? n.join('') : `${n.slice(0, -1).join(', ')} et ${n[n.length - 1]}`;
  };
  // Deux noms au plus dans la ligne : au-delà, elle compte, et les tuiles rouges disent qui (la ligne tient sur deux lignes).
  // Avant le dé, une pièce ouverte ne compte pas (un geste la ferme de toute façon) ; après un raté, elle est perdue aussi.
  const coutDuRate = piece => {
    const restent = enJeuSiRate(piece);
    if (!restent.length) return 'Raté : ton tour finit (les autres ont joué).';
    return restent.length > 2 ? `Raté : ton tour finit, les ${restent.length} en rouge ne joueront pas.`
      : `Raté : ton tour finit, ${noms(restent)} ne ${restent.length > 1 ? 'joueront' : 'jouera'} pas.`;
  };
  /* Les soutiens d'un contact, comptés comme le moteur les compte : deux au plus de chaque bord. */
  const motSoutiens = s => {
    const pour = s.pour.slice(0, 2), contre = s.contre.slice(0, 2);
    return [pour.length ? `+${pour.length} : ${noms(pour)}` : 'sans soutien', contre.length ? `−${contre.length} : ${noms(contre)}` : ''].filter(Boolean).join(' · ');
  };

  /* ---------- le dé ---------- */


  /*
   * LES ABSENTS DU TOURNOI (V38), au banc : qui est blessé (il rate ce match) et qui est mort (il a quitté le
   * tournoi), et le joueur suivant du banc qui a pris sa place. Rien sur la glace : ils n'y sont pas.
   */
  function absents() {
    const xs = (A.absents || []);
    if (!xs.length || m.fini) return '';
    return `<div class="t-absents"><span class="t-unites-t">Absents</span>${xs.map(x => `<span class="t-absent ${x.mort ? 'mort' : 'blesse'}">${x.mort ? '†' : '✚'} ${esc(nomCourt(x.p))} <i>${x.mort ? 'mort, il a quitté le tournoi' : 'blessé, il rate ce match'}</i></span>`).join('')}</div>`;
  }

  /* ---------- le changement de trio ---------- */

  /*
   * LE CHANGEMENT DE TRIO SE FAIT AU BANC, avant que la présence commence.
   * C'était réservé aux mises au jeu — donc on ne changeait qu'après un but,
   * et le souffle devenait un impôt qu'on ne pouvait pas payer. Maintenant :
   * tant qu'aucune de tes pièces n'a bougé ce tour-ci, tu peux changer. Le
   * prix est le même que dans la vraie vie — tes cinq rentrent de TON bout de
   * glace, donc tu donnes ta position pour des jambes fraîches.
   */
  /*
   * LE CHANGEMENT EST INSTANTANÉ (S38). JP : *changement instantané de ligne
   * sur le board*. À n'importe quel moment de ta main, une fois par main,
   * gratuit ; chaque entrant prend la case du sortant. Seule l'unité qui
   * porte la rondelle ne change pas — son bouton le dit.
   */
  const peutChanger = () => aMoi() && !attente && !enLecture() && !m.encours.change && !m.encours.activees;

  function unites() {
    if (!peutChanger()) return '';
    const eq = eqDe(m, 'A');
    /*
     * CHAQUE UNITÉ MONTRE SON SOUFFLE, sinon le changement est un choix
     * aveugle : on ne saurait pas laquelle est reposée, et la fatigue ne
     * serait qu'une punition. Le nombre est la moyenne de l'unité.
     */
    const souffleUnite = joueurs => {
      // En part du réservoir, ramenée sur quatre points : deux gestes par SO.
      const vals = joueurs.filter(Boolean).map(p => (eq.souffle.get(p) ?? souffleMax(statsDeTable(p))) / souffleMax(statsDeTable(p)));
      return vals.length ? Math.round(4 * vals.reduce((a, b) => a + b, 0) / vals.length) : 4;
    };
    const p = porteur(m);
    const porteRole = p && p.eq === 'A' ? p.role : null;
    // Le type de chaque trio (js/passifs.js `TYPES`) : son nom, son plus et son moins ici.
    const motDesTrios = de => {
      const l = m.relais ? [0, 1, 2, 3].map(i => [i, typeDeTrio(de(i))]).filter(([, t]) => t) : [];
      return l.length ? `<ul class="t-types">${l.map(([i, t]) => { const [plus, moins] = TYPES_TABLE[t].dit; return `<li${i === A.tri ? ' class="ici"' : ''}><b>${i + 1}<sup>${i ? 'e' : 'er'}</sup> ${esc(TYPES[t].nom)}</b> <span class="bien">${esc(plus)}</span>${moins ? `, <span class="mal">${esc(moins)}</span>` : ''}</li>`; }).join('')}</ul>` : '';
    };
    const trio = i => uniteDe(eq.roster, i, 0).slice(0, 3).map(x => x.p);
    const paire = i => uniteDe(eq.roster, 0, i).slice(3).map(x => x.p);
    const seg = (quoi, n, mot, courant, joueursDe) => `<span class="t-seg" data-u="${quoi}">${
      [...Array(n).keys()].map(i => {
        const so = souffleUnite(joueursDe(i));
        const tient = porteRole && (quoi === 'tri' ? ['AG', 'C', 'AD'] : ['DG', 'DD']).includes(porteRole) && courant !== i;
        return `<button type="button" data-v="${i}" class="${courant === i ? 'on' : ''} ${so <= 0 ? 'vide' : ''}" ${tient ? 'disabled' : ''}
          title="${tient ? 'On ne change pas l\'unité qui porte la rondelle' : `Souffle de l'unité : ${so} sur 4`}">${i + 1}<sup>${i ? 'e' : mot === 'trio' ? 'er' : 're'}</sup> ${mot}<em>${'●'.repeat(Math.min(4, Math.max(0, so)))}${'○'.repeat(Math.max(0, 4 - so))}</em></button>`;
      }).join('')}</span>`;
    return `
      <div class="t-unites">
        <span class="t-unites-t">Qui saute ?</span>
        ${seg('tri', 4, 'trio', A.tri, trio)}
        ${seg('pai', 3, 'paire', A.pai, paire)}
        ${motDesTrios(trio)}
        ${peutRetirerGardien(m, 'A') && aMoi() ? '<button type="button" class="t-desert" title="Mené d\'un ou deux buts à la fin de la troisième : un sixième patineur, et ton filet reste ouvert.">🥅 Sortir le gardien</button>' : ''}
      </div>`;
  }

  /*
   * LES RÈGLES, LISIBLES PENDANT QU'ON JOUE. Un jeu de table dont il faut
   * sortir pour lire les règles n'est pas un jeu de table. Le volet se pose
   * par-dessus le plateau, et son contenu vient de `reglesDuPlateau()` —
   * la même source que la page des règles du jeu, avec les constantes lues
   * en direct, donc jamais en retard sur le code.
   */
  const reglesHtml = () => `
    <div class="t-regles">
      <div class="t-regles-tete">
        <h3>Les règles du plateau</h3>
        <button type="button" class="t-regles-fermer">Retour au match</button>
      </div>
      ${reglesDuPlateau().map(sec => `
        <section>
          <h4>${esc(sec.titre)}</h4>
          ${sec.points ? `<ul>${sec.points.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
          ${sec.rangees ? `<div class="tbl-wrap"><table class="tbl">
            <thead><tr>${sec.colonnes.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
            <tbody>${sec.rangees.map(r => `<tr>${r.map((v, i) => `<td${i === 0 ? ' class="t-regle-nom"' : ''}>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody>
          </table></div>` : ''}
        </section>`).join('')}
    </div>`;

  /* ---------- la feuille du match ----------
   *
   * LE MOTEUR COMPTAIT TOUT, ET L'ÉCRAN JETAIT TOUT. À la fin d'un match, le
   * seul bouton allait droit à `fermer()` : jamais de marqueurs, de passeurs,
   * d'arrêts, de mises en échec. `resultatDe` expose pourtant trois blocs par
   * équipe — `marqueurs`, `physique` et `gardien` — et DEUX d'entre eux
   * n'étaient lus par aucune ligne de l'interface, seulement par
   * `check_table.mjs`.
   *
   * Les trois étoiles pèsent comme celles de l'entracte (3 par but, 2 par
   * passe) pour que le jeu parle une seule langue.
   *
   * LE GARDIEN AUSSI, DEPUIS S75. Il comptait ses arrêts MOINS ses buts
   * alloués : 23 arrêts et 8 buts donnaient 15, plus qu'un tour du chapeau,
   * et le passage du testeur a vu le gardien d'une défaite à 8 buts nommé
   * première étoile. Il vaut maintenant ce qu'il a VOLÉ, comme à l'entracte :
   * ses arrêts au-dessus d'un gardien ordinaire, une prime s'il gagne, une
   * autre s'il blanchit. L'ordinaire n'est pas le 90 % de la ligue : sur la
   * table on arrête deux lancers sur trois (2,81 buts pour 8,45 lancers,
   * `check_table`), et `ARRETS_ORDINAIRES` arrondit vers le haut pour qu'un
   * soir moyen ne fasse pas une étoile.
   */
  const ARRETS_ORDINAIRES = 0.7;
  // Les blocs de `resultatDe` portent le JOUEUR, pas son nom : `nomDe` attend
  // une pièce et non un joueur ; un joueur se nomme par `nomJoueur`.

  const miseEnEchec = n => `${n} mise${n > 1 ? 's' : ''} en échec`;
  function meilleursDuMatch(r) {
    const gens = [];
    for (const [f, eq] of [[r.A, A], [r.B, B]]) {
      const phys = new Map((f.physique || []).map(x => [x.p, x]));
      for (const x of f.marqueurs) {
        const e = phys.get(x.p) || { echecs: 0, vols: 0 };
        gens.push({ p: x.p, nom: nomJoueur(x.p), eq, note: x.buts * 3 + x.passes * 2,
          quoi: [x.buts ? `${x.buts} but${x.buts > 1 ? 's' : ''}` : '', x.passes ? `${x.passes} passe${x.passes > 1 ? 's' : ''}` : '',
            e.echecs ? miseEnEchec(e.echecs) : ''].filter(Boolean).join(', ') });
      }
      const g = f.gardien;
      const vus = g ? g.arrets + g.alloues : 0;
      if (vus) {
        const gagne = gagnantDuMatch(r) === (eq === A ? 'A' : 'B');
        const note = (g.arrets - ARRETS_ORDINAIRES * vus) * 1.5 + (gagne ? 1.5 : 0) + (g.alloues ? 0 : 2);
        gens.push({ p: g.p, nom: nomJoueur(g.p), eq, note,
          quoi: `${g.arrets} arrêt${g.arrets > 1 ? 's' : ''} sur ${vus}` });
      }
    }
    return gens.filter(x => x.note > 0).sort((x, y) => y.note - x.note);
  }

  /* ---------- les tirs de barrage ----------
   *
   * LA FUSILLADE ÉTAIT INVISIBLE (S75b). Un 0-0 finissait « Prolongation ·
   * Terminé », la feuille disait 0-0, et le tournoi inscrivait une DÉFAITE :
   * le moteur avait joué la fusillade (`m.fusillade`) et l'écran ne l'avait
   * jamais montrée. Elle se rejoue maintenant sur la glace, tireur par
   * tireur, avec le dé de chaque tir tel que le moteur l'a jeté (il le garde,
   * `ja`/`jb`) : rien n'est tiré à l'écran, tout est déjà joué. Chaque tir
   * paraît `BARRAGE_PAS` secondes après le précédent (feuille de style, pas
   * de minuterie), le vainqueur en dernier ; toucher montre tout. Couleurs
   * de TON point de vue : ton but et l'arrêt de ton gardien en vert.
   */
  const BARRAGE_PAS = 0.8;
  const barrageFin = () => (m.fusillade.tours.length * 2 * BARRAGE_PAS).toFixed(1);
  const vainqueurBarrage = () => (m.fusillade.A > m.fusillade.B ? A : B);
  function barrageHtml() {
    const fs = m.fusillade;
    const tir = (p, j, ok, k, pourToi) => `<span class="tbg-tir ${pourToi ? 'bon' : 'mauvais'}" style="--k:${k}">
        <b>${esc(nomCourt(p))}</b>${j ? `<i>${j.total} contre ${j.total2}</i>` : ''}<em>${ok ? 'BUT' : 'ARRÊT'}</em></span>`;
    const rangs = fs.tours.map((t, i) => `<li><span class="tbg-num">${i + 1}</span>
        ${tir(t.a, t.ja, t.ra, 2 * i, t.ra)}${tir(t.b, t.jb, t.rb, 2 * i + 1, !t.rb)}</li>`).join('');
    const g = vainqueurBarrage();
    return `<div class="t-barrage-boite">
      <div class="t-barrage-titre">Tirs de barrage</div>
      <div class="t-barrage-camps"><span></span><span>${logo(A.tag, 16, A)} ${esc(A.tag)}</span><span>${logo(B.tag, 16, B)} ${esc(B.tag)}</span></div>
      <ol class="t-barrage-tours">${rangs}</ol>
      <div class="t-barrage-fin ${g === A ? 'bon' : 'mauvais'}" style="--k:${2 * fs.tours.length}">${esc(cap(phraseDeClubs('{le V} {V:gagne|gagnent}', { V: g.nom })))} ${Math.max(fs.A, fs.B)}-${Math.min(fs.A, fs.B)}</div>
    </div>`;
  }
  const barrageFeuille = () => `<section class="tf-barrage"><h4>Tirs de barrage <b>${m.fusillade.A} – ${m.fusillade.B}</b></h4>
      <table class="tf-table"><tbody>${m.fusillade.tours.map((t, i) => `<tr><td class="tf-rond">${i + 1}</td>
        <td class="tf-nom">${esc(nomJoueur(t.a))} <span class="${t.ra ? 'tf-oui' : 'tf-non'}">${t.ra ? 'but' : 'arrêté'}</span></td>
        <td class="tf-nom">${esc(nomJoueur(t.b))} <span class="${t.rb ? 'tf-oui' : 'tf-non'}">${t.rb ? 'but' : 'arrêté'}</span></td></tr>`).join('')}</tbody></table></section>`;

  /* Les buts, période par période : le club à sa couleur, le buteur et son compte, qui l'a servi, le pointage. */
  function butsDuMatch() {
    const comptes = new Map(), periodes = Array.from({ length: m.periodes + (m.prolongation || 0) }, (_, i) => i + 1);
    const ligne = b => {
      const n = (comptes.get(b.p) || 0) + 1;
      comptes.set(b.p, n);
      return `<li style="--pl:${couleurDe(b.cote)}">${visage(b.p)}<span><b>${esc(nomCourt(b.p))}${n > 1 ? ` (${n})` : ''}</b><small>${b.passeur ? `Passe ${esc(deNom(nomCourt(b.passeur)))}` : 'Sans aide'}</small></span><em>${b.A} – ${b.B}</em></li>`;
    };
    return `<section class="tf-buts"><h4>Les buts</h4>${periodes.map(n => {
      const l = m.lesButs.filter(b => b.periode === n);
      return `<h5>${n > m.periodes ? 'Prolongation' : `${motDePeriode(n)} période`}</h5>${l.length ? `<ol>${l.map(ligne).join('')}</ol>` : '<p class="tf-rien">Aucun but.</p>'}`;
    }).join('')}</section>`;
  }

  /*
   * LA PAUSE ET LA FEUILLE, comme dans tous les modes (js/pointage.js) : les mêmes onglets, « Quitter » et « Reprendre », ou « Continuer ».
   * Tous les onglets sont dans la page, un seul se voit.
   */
  function pageDuMatch() {
    const r = resultatDe(m), deux = f => [f(r.A, A), f(r.B, B)];
    const stat = (cle, mot) => [r.A[cle] || 0, mot, r.B[cle] || 0];
    const chiffres = comparer([[vu.A, 'Buts', vu.B], stat('tirs', 'Lancers'), stat('echecs', 'Mises en échec'), stat('revirements', 'Revirements'), stat('punitions', 'Punitions'),
      [...deux(f => `${f.gardien.arrets} sur ${f.gardien.arrets + f.gardien.alloues}`)].toSpliced(1, 0, 'Arrêts'), [...deux(f => esc(nomJoueur(f.gardien.p)))].toSpliced(1, 0, 'Devant le filet')]);
    // Un seul tableau par club : chacun une fois, ses quatre comptes sous leur titre ; les pointeurs d'abord, puis qui a le plus frappé et volé.
    const joueurs = `<div class="tf-cotes">${[A, B].map(eq => {
      const gens = [...eq.fiches.values()].filter(f => f.buts || f.passes || f.echecs || f.vols)
        .sort((x, y) => y.buts - x.buts || y.passes - x.passes || (y.echecs + y.vols) - (x.echecs + x.vols));
      const cellule = n => `<td${n ? '' : ' class="tf-zero"'}>${n}</td>`;
      return `<section class="tf-cote"><h4>${logo(eq.tag, 18, eq)} ${esc(eq.nom)}</h4>${gens.length ? `<table class="tf-table"><thead><tr><th scope="col">Joueur</th><th scope="col">Buts</th><th scope="col">Passes</th><th scope="col">Échecs</th><th scope="col">Vols</th></tr></thead>
        <tbody>${gens.map(f => `<tr><th scope="row">${esc(nomCourt(f.p))}</th>${[f.buts, f.passes, f.echecs, f.vols].map(cellule).join('')}</tr>`).join('')}</tbody></table>` : '<p class="tf-rien">Personne encore.</p>'}</section>`;
    }).join('')}</div>`;
    const L = feuille ? [['etoiles', 'Résumé'], ['match', 'Chiffres'], ['joueurs', 'Joueurs'], ['fil', 'Le fil']] : [['match', 'Match'], ['joueurs', 'Joueurs'], ['fil', 'Le fil'], ['reglages', 'Réglages']];
    const quoi = {
      etoiles: () => `<div class="tf-resume"><section><h4>Les étoiles</h4>${etoiles(meilleursDuMatch(r).slice(0, 3).map(x => ({ visage: visage(x.p), nom: esc(x.nom), dit: `${esc(x.eq.tag)} · ${esc(x.quoi)}` })))}</section>
        <div>${butsDuMatch()}${m.fusillade ? barrageFeuille() : ''}</div></div>`,
      match: () => chiffres, joueurs: () => joueurs, fil: () => fil(40),
      reglages: () => (ctx.basculerSons ? bascule('sons', 'Sons', 'le dé, la sirène, le sifflet', sonsActifs()) : '') + porte('regles', 'Règles du plateau', 'les gestes, le dé, la loupe'),
    };
    if (!L.some(([k]) => k === onglet)) onglet = L[0][0];
    const gagne = gagnantDuMatch(r) === 'A' ? A : B;
    return `${feuille ? `<div class="mt-titre">${titreDeFin(cap(phraseDeClubs('{le V} {V:gagne|gagnent}', { V: gagne.tag === 'YOU' ? gagne.nom : gagne.nom.replace(gagne.tag, ctx.court({ tag: gagne.tag })) })), `Lancers ${r.A.tirs} à ${r.B.tirs}`)}</div>` : ''}
      <div class="mt-onglets" role="tablist">${onglets(L, onglet)}</div>
      <div class="mt-corps${feuille ? ' t-feuille' : ''}">${L.map(([k]) => `<div role="tabpanel" id="mt-p-${k}" aria-labelledby="mt-o-${k}"${k === onglet ? '' : ' hidden'}>${quoi[k]()}</div>`).join('')}</div>
      <div class="mt-pied">${feuille ? '<button type="button" class="btn go t-feuille-suite">Continuer</button>' : '<button type="button" class="btn table-quitter">Quitter</button><button type="button" class="btn go table-reprendre">Reprendre</button>'}</div>`;
  }

  /* ---------- le fil ---------- */
  /*
   * LE TOUR QUI FINIT SE DIT DU BON CAMP (la revue du 21 déc.). Le moteur
   * écrivait « Ton tour finit » aussi quand c'était l'adversaire qui ratait :
   * il ne sait pas qui joue au doigt. Il dit maintenant le camp (`finTour`),
   * et l'écran, qui le sait (A, c'est toi), écrit la fin du bon côté.
   */
  const texteDuFil = e => (!e.finTour ? e.texte
    : `${e.texte} ${e.finTour === 'A' ? 'Ton tour finit.' : `Le tour ${deNom(B.tag)} finit.`}`);
  // Le fil dit ce que l'écran a montré (S75) : les lignes du geste en cours attendent la fin de sa lecture.
  const fil = (n = 7) => `<div class="t-fil">${m.fil.slice(m.fil.length - vu.fil).slice(0, n).map(e =>
    `<div class="t-evt t-evt-${e.genre}">${esc(texteDuFil(e))}</div>`).join('')}</div>`;

  /* ---------- le rendu ---------- */
  /*
   * ON NE RÉÉCRIT QUE CE QUI A CHANGÉ (S74). La lecture du trajet finit sur
   * une minuterie, donc un rendu peut maintenant tomber pendant TA main, entre
   * le moment où le doigt vise un bouton et celui où il le touche : réécrire
   * la barre pour rien remplaçait le bouton sous le doigt. Le test de fumée
   * l'a attrapé du premier coup (« element is not attached to the DOM »).
   */
  const ecrire = (el, html) => { if (el._html !== html) { el.innerHTML = html; el._html = html; } };

  function rendre() {
    // Les règles, la pause et la feuille couvrent le match ; le plateau se CACHE, il ne se vide pas — la grille est bâtie une fois et les
    // pièces glissent dessus. Le pointage reste en haut ; ॥ devient ‹.
    const plein = regles || feuille || pause, rond = $('.table-pause');
    rond.textContent = plein ? '‹' : '॥';
    rond.setAttribute('aria-label', regles ? 'Fermer les règles' : pause ? 'Reprendre' : feuille ? 'Continuer' : 'Pause');
    $('.t-sous').hidden = regles || feuille;
    $('.t-plateau').hidden = $('.t-panneau').hidden = plein;
    $('.t-bas').classList.toggle('plein', plein);
    $('.t-bas').classList.toggle('t-page', !regles && plein);
    if (regles) { ecrire($('.t-bas'), reglesHtml()); return; }
    // Ce que le moteur vient de jouer se lit avant de se dessiner (S74) ; sans
    // rien de neuf au trajet, c'est sans effet.
    preparerLecture();
    // Hors lecture, l'écran rattrape le moteur (S75) ; pendant, il attend que la rondelle arrive.
    if (!enLecture()) rattraper();
    ecrire($('.t-tete'), tete());
    ecrire($('.t-sous'), sous());
    if (feuille || pause) { ecrire($('.t-bas'), pageDuMatch()); return; }
    if (!grilleFaite) batirGlace();
    /*
     * LES GESTES D'ABORD, LA GLACE ENSUITE — ET C'EST UN ORDRE, PAS UN GOÛT
     * (S45). La glace (ses cibles), la ligne (le coût d'un raté), les tuiles
     * (« en jeu ») et les boutons lisent les gestes de la pièce choisie : ils
     * se calculent une fois, avant tout ce qui les dessine. L'ordre inverse
     * dessinait les gestes de la pièce d'AVANT (JP : *les menus sont fucked*).
     */
    gestesVus = sel && aMoi() && !attente ? gestesDe(sel) : [];
    majGlace();
    // LE PANNEAU de la maquette A sous la glace ; le VOLET (la fiche, le banc des trios, le fil) au deuxième toucher.
    /*
     * LA LIGNE NE REMPLACE PLUS LES BOUTONS (déc. 2026). Le panneau s'écrivait d'un bloc : quand le tour adverse finissait
     * le match, la lecture finie montrait « Voir le résultat » sous la phrase de l'adversaire, puis la fin du tour
     * remettait la ligne à « Match terminé » — et réécrivait le bouton avec elle, un instant après qu'il était apparu
     * (le smoke au CI : « Element is not attached to the DOM »). Un doigt qui le touchait à ce moment perdait son toucher.
     * Deux zones maintenant, chacune réécrite seulement quand SON contenu change : la ligne n'y touche plus.
     */
    const pan = $('.t-panneau');
    if (!pan.querySelector(':scope > .t-pan-jeu')) pan.innerHTML = '<div class="t-pan-ligne"></div><div class="t-pan-jeu"></div>';
    const [laLigne, leJeu] = panneau();
    ecrire(pan.querySelector(':scope > .t-pan-ligne'), laLigne);
    ecrire(pan.querySelector(':scope > .t-pan-jeu'), leJeu);
    $('.t-bas').classList.toggle('ouvert', volet);
    ecrire($('.t-bas'), unites() + absents() + fiche() + fil());
    cadrer();
  }

  /* ======================================================================
     LE PANNEAU SOUS LA GLACE : LA PORTE DU BANC (V37, tranche 2)
     ======================================================================
     JP, 19 déc. 2026, sur carte : *A*, la maquette telle quelle
     (docs/maquettes/v37-tour-a.html). De haut en bas :

       la LIGNE     deux lignes réservées : ce qui se passe (le dé, le verdict,
                    le sifflet, la pièce choisie), puis ce qu'un raté coûterait
       les TUILES   tes cinq, comme à la porte du banc ; pendant leur tour,
                    les leurs. La tuile choisit la pièce.
       les GESTES   ceux de la pièce choisie, le sûr d'abord ; ou la décision
                    d'un dé (la relance, laisser faire) ; ou la fin du match
       le PIED      Trios (au début du tour), la fiche, Finir mon tour
     ====================================================================== */
  const ETAT_MOT = { ajouer: 'à jouer', encours: 'en cours', joue: 'a joué', enjeu: 'en jeu', sol: 'au sol', rien: 'rien à jouer' };

  /* L'état d'une tuile : ce que la pièce peut encore faire ce tour-ci. */
  function etatTuile(x, mien, enJeuIci) {
    if (!mien) return x.fait ? 'joue' : (x === m.encours.actif || (dernier && dernier.piece === x)) ? 'encours' : 'ajouer';
    if (x.etourdi) return 'sol';
    if (x.fait) return 'joue';
    // Ouverte (JP, 21 déc. : *Elle reste ouverte*) : « en cours » tant qu'elle a un geste ; sans rien à jouer, elle a joué.
    if (m.encours.ouvertes.includes(x) && x !== sel) return aDesOptions(x) ? 'encours' : 'joue';
    if (x === sel) return 'encours';
    if (enJeuIci.includes(x)) return 'enjeu';
    return aDesOptions(x) ? 'ajouer' : 'rien';
  }

  function tuiles() {
    if (m.fini) return '';
    const mien = !iaEnCours;
    const eq = eqDe(m, mien ? 'A' : 'B');
    // « En jeu » : la pièce choisie a un pari qui finirait le tour en ratant. Une case armée (la bataille, l'esquive)
    // ne lit que SON pari : une bataille perdue laisse la rondelle libre et le tour continue (la revue du 21 déc. :
    // « ton tour continue » sous quatre tuiles rouges).
    const parie = arme ? porteur(m) === sel && !arme.bataille : gestesVus.some(g => g.coupe);
    const enJeuIci = mien && sel && parie ? enJeuSiRate(sel) : [];
    const b = mien ? bA : pB, l = mien ? vA : lB;
    return `<div class="t-tuiles ${mien ? 'miennes' : 'siennes'}" role="group" aria-label="${mien ? 'Tes patineurs' : `Les patineurs ${esc(avecArticle('de', B.nom))}`}" style="--pf:${b.bg};--pi:${b.ink};--pl:${l}">${eq.pieces.map(x => {
      const etat = etatTuile(x, mien, enJeuIci);
      const touche = mien && aMoi() && !enLecture() && aDesOptions(x);
      const quoi = `${nomCourt(x.p)}, ${ETAT_MOT[etat]}${x.hab2 ? `, ${HABILETES[x.hab2].nom} gagnée au tournoi` : ''}`;
      // V38 : l'habileté gagnée au tournoi se voit sur la tuile, une étoile d'or ; son nom est dans la fiche.
      const gagnee = x.hab2 ? `<em class="t-gagnee" aria-hidden="true">★</em>` : '';
      const dedans = `${visage(x.p)}${gagnee}<b>${esc(nomCourt(x.p))}</b><i>${ETAT_MOT[etat]}</i>`;
      return touche
        ? `<button type="button" class="t-tuile etat-${etat}${x === sel ? ' choisie' : ''}" data-tuile="${esc(x.role)}" aria-pressed="${x === sel}" aria-label="${esc(quoi)}">${dedans}</button>`
        : `<span class="t-tuile etat-${etat}" aria-label="${esc(quoi)}">${dedans}</span>`;
    }).join('')}</div>`;
  }

  /* La ligne : [ce qui se passe, ce que ça coûte, le ton]. Le dé, le verdict et le sifflet d'abord : c'est ce qui vient d'arriver. */
  function ligne() {
    const total = vu.prolongation ? TOURS_PROLONGATION : m.toursParPeriode;
    const ici = Math.min(total, Math.min(vu.tours.A, vu.tours.B) + 1);
    if (coupDeSifflet) return [`🔔 ${coupDeSifflet.mot}`, `Mise au jeu ${coupDeSifflet.ou}`, 'or'];
    // Un geste de l'adversaire sans dé : la ligne dit qui fait quoi (la revue du 21 déc. 2026) ; avec un dé, c'est le duel (`duelHtml`).
    if (iaEnCours && dernier && dernier.lignes && dernier.lignes.length) {
      // Les noms au court, comme sur les tuiles : « Stumpel », pas « Jozef Stumpel » (la ligne tient au téléphone).
      const parle = dernier.lignes.find(l => l.genre !== 'passif') || dernier.lignes[0];
      const phrase = surLaGlace(m).reduce((t, x) => (x.p && x.p.n ? t.replaceAll(` ${deNom(x.p.n)}`, ` ${deNom(nomCourt(x.p))}`).replaceAll(x.p.n, nomCourt(x.p)) : t), parle.texte);
      const suite = dernier.lignes.length > 1 ? texteDuFil(dernier.lignes[dernier.lignes.length - 1]) : '';
      return [phrase, perdusTexte || suite, flash ? flash.ton : ''];
    }
    if (flash) return [flash.texte, flash.ton === 'rouge' && perdusTexte ? perdusTexte : '', flash.ton];
    if (m.fini) return vu.fini ? ['Match terminé', m.fusillade ? 'Aux tirs de barrage' : '', 'or'] : ['Le dernier jeu se joue…', 'Touche la glace pour accélérer', ''];
    if (!aMoi()) return [finDeTour ? `${finDeTour}.` : `${B.nom} joue son tour`, perdusTexte || 'Touche la glace pour accélérer', finDeTour && /Revirement/.test(finDeTour) ? 'rouge' : ''];
    if (!sel) {
      const dispo = eqDe(m, 'A').pieces.filter(aDesOptions).length;
      const premier = !(m.tours || 0) && !m.toursJoues.A && !m.encours.activees;
      return [`Ton tour · ${ici} sur ${total}`, !dispo ? 'Plus rien à jouer : finis ton tour.'
        : premier ? 'Chacun de tes patineurs patine et agit, une fois. Un pari raté finit ton tour.'
        : `${dispo} à jouer. Le sûr d'abord, le pari ensuite.`, ''];
    }
    const qui = `${nomCourt(sel.p)}${porteur(m) === sel ? ' · porteur' : ''} · ${porteur(m) === sel ? `PA ${sel.st.PA} · MA ${sel.st.MA}` : `FO ${sel.st.FO} · DE ${sel.st.DE}`}`;
    if (arme) return [`${arme.bataille ? 'Bataille' : 'Esquive'} · ${cote(arme.duel)}`, porteur(m) === sel && !arme.bataille ? coutDuRate(sel) : 'Raté : il reste en place, ton tour continue.', 'or'];
    if (cible) {
      const g = gestesVus.find(x => x.cible === cible && x.soutiens);
      return [`${qui} → ${nomCourt(cible.p)}`, g ? motSoutiens(g.soutiens) : 'Choisis le geste.', ''];
    }
    if (mode === 'deplacer') return [qui, 'Touche une case teintée ; hachurée, elle a un dé.', ''];
    const paris = gestesVus.filter(g => g.coupe);
    const horsPortee = porteur(m) === sel && actionLibre(m, sel) && !peutTirer(m, sel);
    const prof = distanceAuFilet(m, sel);
    /*
     * LA PIÈCE OUVERTE SE DIT (JP, 21 déc. : *Elle reste ouverte*). Une autre pièce entamée qui a encore son geste reste
     * jouable pendant que tu patines celle-ci ; un geste d'action de celle-ci la fermera : la ligne le dit avant.
     */
    const ouvertes = m.encours.ouvertes.filter(x => x !== sel && !x.fait && actionLibre(m, x) && aDesOptions(x));
    if (ouvertes.length && actionLibre(m, sel) && gestesVus.some(g => !g.sur)) {
      return [qui, `${noms(ouvertes)} ${ouvertes.length > 1 ? 'restent ouverts' : 'reste ouvert'} si tu patines ; un geste ${ouvertes.length > 1 ? 'les' : 'le'} ferme.`, ''];
    }
    return [qui, paris.length ? coutDuRate(sel)
      : horsPortee ? (prof <= 0 ? 'Derrière le filet on ne tire pas.' : `Trop loin pour tirer : à ${prof} du filet, il en faut ${PORTEE_TIR}.`)
      : gestesVus.length ? 'Sûr : rien ici ne peut finir ton tour.' : 'Plus rien à jouer pour lui.', ''];
  }

  /* Sur un écran court, trois gestes de front : le verbe se dit court, la cible en entier. */
  const VERBE_COURT = { passe: '↗', devie: '↪', dejouer: 'Feinte', vol: 'Harpon' };
  /* Un bouton de geste : son nom, sa note, « sûr » ou sa chance ; le contact, ses trois issues. */
  function boutonGeste(g, i) {
    const issues = g.issues ? (() => {
      const [a, b, c] = g.issues.map(pour);
      return `<span class="t-issues" aria-hidden="true"><i class="sol" style="flex-grow:${a}"></i><i class="pousse" style="flex-grow:${b}"></i><i class="rate" style="flex-grow:${c}"></i></span><span class="t-geste-note">au sol ${a} · poussé ${b} · raté ${c} %</span><span class="t-geste-note">${esc(motSoutiens(g.soutiens))}</span>`;
    })() : '';
    const prix = g.sur ? '<em class="t-sur">sûr</em>' : `<b>${pour(g.chance)} %</b>`;
    return `<button type="button" class="t-geste ${g.sur ? 'sur' : 'pari'}${g.issues ? ' contact' : ''}${g.geste === 'patin' && mode === 'deplacer' ? ' on' : ''}" data-geste="${g.geste}" data-i="${i}">`
      + `<span class="t-geste-nom">${g.qui && VERBE_COURT[g.geste] ? `<span class="t-verbe">${esc(g.nom.slice(0, -g.qui.length))}</span><span class="t-verbe-court">${VERBE_COURT[g.geste]} </span>${esc(g.qui)}` : esc(g.nom)}</span>${prix}${g.note ? `<span class="t-geste-note">${esc(g.note)}</span>` : ''}${issues}</button>`;
  }

  /* La décision d'un jet : la relance d'équipe, ou laisser faire. Elle se révèle quand le dé s'arrête (feuille de style). */
  function de() {
    const j = attente.jet;
    const peutRelancer = !j.reussi && !j.relance && A.relance && attente.cote === 'A';
    return `<div class="t-de" data-jet="${deGlace ? deGlace.n : 0}">
        ${peutRelancer ? '<button type="button" class="t-relancer">🎲 Relance d\'équipe</button>' : ''}
        <button type="button" class="t-suite t-evident">${peutRelancer ? 'Laisser faire' : 'Continuer'}</button>
      </div>`;
  }

  function panneau() {
    if (momentVu) return [momentVu.jet ? butHtml(momentVu) : momentVu.pen ? punitionHtml(momentVu) : periodeHtml(momentVu), ''];
    if (deGlace && !coupDeSifflet && !vu.fini) return [duelHtml(deGlace), attente ? de() : ''];
    const [haut, bas, ton] = ligne();
    const la = `<div class="t-ligne${ton ? ` ton-${ton}` : ''}" role="status" aria-live="polite"><b>${esc(haut)}</b><span>${esc(bas)}</span></div>`;
    let milieu = '';
    if (m.fini) {
      if (!vu.fini) return [la, tuiles()];
      return [finHtml(), `${m.fusillade ? `<div class="t-barrage">${barrageHtml()}</div>` : ''}<div class="t-gestes"><button type="button" class="t-resultat t-evident">Voir le résultat</button></div>`];
    }
    if (aMoi() && sel) {
      const annuler = '<button type="button" class="t-annuler">Annuler</button>';
      if (arme) milieu = `<div class="t-gestes"><button type="button" class="t-geste pari" data-geste="arme"><span class="t-geste-nom">Patiner là</span><b>${cote(arme.duel)}</b></button>${annuler}</div>`;
      else if (cible) milieu = `<div class="t-gestes">${gestesVus.map((g, i) => (g.cible === cible ? boutonGeste(g, i) : '')).join('')}${annuler}</div>`;
      else if (mode) milieu = `<div class="t-gestes">${gestesVus.map((g, i) => (g.geste === 'patin' ? boutonGeste(g, i) : '')).join('')}${annuler}</div>`;
      else milieu = `<div class="t-gestes">${gestesVus.map(boutonGeste).join('')}</div>`;
    }
    const mienEntame = aMoi() && (m.encours.activees > 0 || m.encours.mobiles.length > 0);
    const pied = !aMoi() ? '' : `<div class="t-pied">
        ${sel ? '<button type="button" class="t-reposer" aria-label="Reposer la pièce">✕</button>' : ''}
        ${peutChanger() ? '<button type="button" class="t-trios" title="Changer de trio : gratuit, une fois, au début de ton tour, pas l\'unité qui porte la rondelle">Trios</button>' : ''}
        <button type="button" class="t-volet-btn" aria-expanded="${volet ? 'true' : 'false'}">${sel ? 'Fiche' : 'Banc'}</button>
        <button type="button" class="t-finir${mienEntame ? ' t-evident' : ''}" title="Finir ton tour : ce que tu n'as pas joué est perdu, l'adversaire joue le sien.">Finir mon tour</button>
      </div>`;
    return [la, `${tuiles()}${milieu}${pied}`];
  }

  /*
   * LA LOUPE (V37, tranche 2 ; l'audit du 19 déc. : une case de 26 à 29 px au
   * téléphone, sous les 44 pt d'Apple et les 48 dp de Google). Une pièce
   * choisie, la glace se recadre sur SEPT COLONNES autour de sa portée : ses
   * cases de patin et les adversaires qu'elle vise. Sous 1000 px de large
   * seulement ; à l'ordinateur, la patinoire entière, à la souris. Un
   * `transform` seulement : les cases, les pièces, la route et le dé grossissent
   * ensemble, et ce qu'on touche est ce qu'on voit.
   */
  const LOUPE_COLS = 7;
  function cadrer() {
    const plat = $('.t-plateau'), g = $('.t-glace');
    if (!g || plat.hidden) return;
    const loupe = window.innerWidth < 1000 && (momentVu ? momentVu.jet : (sel && aMoi() && !m.fini && enJeu(m, sel)));
    if (!loupe) { g.style.transform = ''; g.classList.remove('t-loupe'); return; }
    const vise = momentVu ? [momentVu] : [sel, ...(patinLibre(m, sel) ? deplacementsDe(m, sel) : []), ...gestesVus.filter(x => x.cible && dist(sel, x.cible) <= 1).map(x => x.cible)];
    const cMin = Math.min(...vise.map(x => x.c)), cMax = Math.max(...vise.map(x => x.c));
    const rMin = Math.min(...vise.map(x => x.r)), rMax = Math.max(...vise.map(x => x.r));
    const cell = g.offsetWidth / COLS, Wp = plat.clientWidth, Hp = plat.clientHeight;
    if (!cell || !Wp || !Hp) return;
    const z = Math.max(1, Wp / LOUPE_COLS / cell);
    const Wg = g.offsetWidth * z, Hg = g.offsetHeight * z;
    // Le centre du cadre, en pixels de la glace agrandie ; puis on ne laisse jamais voir le vide autour de la patinoire.
    const fx = (cMin + cMax + 1) / 2 * cell * z, fy = (rMin + rMax + 1) / 2 * cell * z;
    const borne = (x, a, b) => Math.max(a, Math.min(b, x));
    const gauche = Wg <= Wp ? (Wp - Wg) / 2 : borne(Wp / 2 - fx, Wp - Wg, 0);
    const haut = Hg <= Hp ? (Hp - Hg) / 2 : borne(Hp / 2 - fy, Hp - Hg, 0);
    g.style.transform = `translate(${Math.round(gauche - g.offsetLeft)}px, ${Math.round(haut - g.offsetTop)}px) scale(${z.toFixed(4)})`;
    g.classList.add('t-loupe');
  }

  /* La carte d'une punition : le puni, ses tours (le même compte que la pastille du haut), à combien on joue, ce qui le libère. */
  function punitionHtml({ cote, pen }) {
    const moi = cote === 'A', n = pen.tours, deux = eqDe(m, cote).penalites.length > 1;
    return `<div class="t-puni-carte" role="status" aria-live="polite" style="--pl:${couleurDe(cote)}">${visage(pen.p)}<strong>Punition</strong><em>${n}<i>tour${n > 1 ? 's' : ''}</i></em>
        <b>${esc(nomCourt(pen.p))} au cachot</b><small>Tu joues à ${patineursEnJeu(m, A)} contre ${patineursEnJeu(m, B)}. Un but ${moi ? 'contre toi' : 'de ton club'} ${deux ? 'libère le premier puni' : 'le libère'}.</small></div>`;
  }

  /* La fin de la période `n`, photographiée avant que la suivante commence : les lancers et les mises en échec depuis le début, ton meilleur. */
  function finDePeriode(n) {
    // Ni but, ni passe, ni gros gardien : c'est celui qui frappe le plus.
    const dur = [...A.fiches.values()].filter(f => f.echecs).sort((x, y) => y.echecs - x.echecs).map(f => ({ p: f.p, quoi: miseEnEchec(f.echecs) }))[0];
    return { mot: `Fin de la ${motDePeriode(n)} période`, tirs: [A.tirs, B.tirs], echecs: [A.echecs, B.echecs], meilleur: meilleursDuMatch(resultatDe(m)).find(x => x.eq === A) || dur };
  }

  function periodeHtml({ mot, tirs, echecs, meilleur: x }) {
    const rang = ([a, b], quoi) => `<b>${a}</b><i>${quoi}</i><b>${b}</b>`;
    return `<div class="t-periode-carte" role="status" aria-live="polite"><strong>${mot}</strong>${rang(tirs, 'lancers')}${rang(echecs, 'mises en échec')}${x ? `<small>Ton meilleur : ${esc(nomCourt(x.p))}, ${x.quoi}</small>` : ''}${m.prolongation ? '<small>Égalité : en prolongation, le premier but gagne.</small>' : ''}</div>`;
  }

  /* La fin du match, à la couleur du club qui gagne : gagné ou perdu, le pointage, son meilleur (le même calcul que les étoiles de la feuille). */
  function finHtml() {
    const r = resultatDe(m), cote = gagnantDuMatch(r), x = meilleursDuMatch(r).find(y => y.eq === eqDe(m, cote)), fs = m.fusillade;
    const comment = fs ? `${fs.A} à ${fs.B} aux tirs` : m.prolongation ? 'en prolongation' : '';
    return `<div class="t-but-carte t-fin-carte de-${cote}" role="status" aria-live="polite"${fs ? ` style="--fin:${barrageFin()}s"` : ''}>${x ? visage(x.p) : ''}<strong>${cote === 'A' ? 'Victoire' : 'Défaite'}</strong><em>${A.buts} – ${B.buts}${comment ? `<i>${comment}</i>` : ''}</em>
        ${x ? `<b>${esc(nomCourt(x.p))}</b>` : ''}<small>${x ? `${x.quoi}<br>` : ''}Lancers ${A.tirs} à ${B.tirs}</small></div>`;
  }

  /* La carte d'un but, à la couleur du club qui marque : le buteur, son compte, qui l'a servi, les deux totaux, le pointage. */
  function butHtml(b) {
    const eq = eqDe(m, b.piece.eq), n = eq.fiches.get(b.piece.p).buts, j = b.jet;
    const aide = b.passeur ? `sur une passe ${esc(deNom(nomCourt(b.passeur.p)))}` : 'sans aide';
    const tir = !j.contre ? 'Dans un filet désert' : `${j.total} contre ${j.total2} devant ${esc(nomCourt(j.contre.p))}`;
    const mene = b.A === b.B ? 'Égalité' : `${esc((b.A > b.B ? A : B).tag)} mène`;
    return `<div class="t-but-carte de-${b.piece.eq}" role="status" aria-live="polite">${visage(b.piece.p)}<strong>BUT !</strong><em>${b.A} – ${b.B}<i>${mene}</i></em>
        <b>${esc(nomCourt(b.piece.p))}</b><small>Son ${ord(n)} du match, ${aide}<br>${tir}</small></div>`;
  }

  /* ---------- jouer un geste ---------- */

  /*
   * Un jet part : le dé tombe SUR LA CASE du geste, et la suite attend que le
   * joueur confirme. `ou` est l'endroit du geste, capturé MAINTENANT — après
   * l'application, la pièce a bougé, la rondelle a changé de camp, et on ne
   * saurait plus où poser le verdict.
   */
  function lancer(jet, cote, appliquer, ou, piece = null, coupe = false) {
    // Le moteur a refusé le geste (S75 : une pièce qui n'est plus en jeu) : rien ne roule, on repose la pièce.
    if (!jet) { sel = null; cible = null; mode = null; arme = null; choisirSeul(); rendre(); return; }
    // `coupe` : un raté peut finir le tour (`chanceQuiCoupe`) — la ligne nomme alors qui ne jouera pas.
    attente = { jet, cote, appliquer, ou, piece, coupe };
    arme = null;
    poserLesDes(jet, cote, piece, ou.defaut, placesDesPieces());
    flash = null;
    jouerSon('de');
    rendre();
  }

  /*
   * POURQUOI MA MAIN A FINI, lu dans ce que le moteur vient d'écrire. Le but
   * et le revirement se disaient ; le SIFFLET non (S74) : un hors-jeu, un
   * dégagement refusé ou une punition finissaient ta main et la barre disait
   * « Ta main est jouée », comme si tu l'avais passée.
   */
  const SIFFLETS_DU_TOUR = { horsjeu: 'Hors-jeu : coup de sifflet', icing: 'Dégagement refusé : coup de sifflet', refuse: 'But refusé : coup de sifflet', punition: 'Punition : coup de sifflet', periode: 'Fin de la période' };
  function noterFinDeTour(avant) {
    const genres = m.fil.slice(0, Math.max(0, m.fil.length - avant)).map(e => e.genre);
    const sifflet = genres.find(g => SIFFLETS_DU_TOUR[g]);
    if (genres.includes('but')) finDeTour = 'But';
    else if (sifflet) finDeTour = SIFFLETS_DU_TOUR[sifflet];
    else if (genres.includes('mj')) finDeTour = 'Le gardien la gèle : coup de sifflet';
    else if (genres.includes('revirement')) finDeTour = 'Revirement : ton tour finit';
  }

  function resoudre() {
    if (!attente) return;
    const { jet, appliquer, ou, piece, coupe } = attente;
    // Qui ne jouera pas si ce raté finit le tour : compté AVANT que le moteur l'applique.
    const restent = coupe && !jet.reussi ? enJeuSiRate(piece, true) : [];
    attente = null;
    cible = null;
    mode = null;
    deGlace = null;
    const avant = m.fil.length;
    appliquer(jet);
    // Si ce jet vient de finir mon tour, la ligne le dira pendant le sien, avec qui n'a pas joué.
    noterFinDeTour(avant);
    if (restent.length && m.tour !== 'A') perdusTexte = `${noms(restent)} n'${restent.length > 1 ? 'ont' : 'a'} pas joué.`;
    verdict(avant, ou, jet.quoi);
    apres();
  }

  /*
   * LA PIÈCE CHOISIE SE GÈRE TOUTE SEULE. Deux gestes d'interface qui
   * valaient dix clics : une pièce qui n'a plus ni déplacement ni geste se
   * DÉSÉLECTIONNE (sinon on reste devant une carte sans options, à chercher
   * le bouton « choisir une autre pièce »), et au début de ta présence c'est
   * le PORTEUR qui s'offre en premier — c'est lui qui a la décision, et
   * c'est ce qu'on venait faire.
   */
  function choisirSeul() {
    /*
     * LA PIÈCE CHOISIE AVANT LE SIFFLET N'EXISTE PLUS (S75). `poser()` refait
     * les pièces à chaque mise au jeu ; quand la main restait à toi après ton
     * but, un hors-jeu ou le début d'une période, `sel` pointait encore
     * l'objet d'avant : le menu s'ouvrait sur une case vide, et un toucher
     * dépensait le patin sans que rien ne bouge. Même chose pour la cible.
     */
    if (sel && !enJeu(m, sel)) { sel = null; cible = null; mode = null; }
    if (cible && !enJeu(m, cible)) cible = null;
    if (!aMoi()) { sel = null; mode = null; arme = null; return; }
    finDeTour = null;
    perdusTexte = '';
    // La pièce activée reste choisie tant qu'elle joue.
    const rec = receptionPossible(m);
    if (rec && rec.eq === 'A') { sel = rec; return; }
    if (sel && !aDesOptions(sel)) { sel = null; mode = null; }
    // Une cible qui n'est plus à portée (elle a bougé, on a patiné) se lâche ; une case armée aussi.
    if (cible && (!sel || !gestesDe(sel).some(g => g.cible === cible))) cible = null;
    if (arme && (!sel || !offre(arme.vers.r, arme.vers.c))) arme = null;
  }

  /* Après chaque geste : si la présence a changé de camp, l'adversaire joue. */
  function apres() {
    // Le budget de la main vide — ou plus rien à en faire — la main passe…
    // sauf si une passe vient d'ouvrir le une-deux : le receveur décide.
    if (!m.fini && m.tour === 'A' && !receptionPossible(m) && !eqDe(m, 'A').pieces.some(aDesOptions)) {
      deGlace = null;
      finDeTour = finDeTour || 'Ton tour est joué';
      finirTour(m);
    }
    choisirSeul();
    rendre();
    if (!m.fini && m.tour === 'B' && !iaEnCours) tourAdverse();
  }

  function agir(o) {
    if (o.type === 'cible') { cible = o.cible; mode = null; arme = null; rendre(); return; }
    // Le pas choisi, « Patiner » se relâche : arrivée, la pièce offre ce qui lui reste (tirer, passer), plus un « Annuler » tout seul.
    mode = null; arme = null;
    activer(m, sel);   // patiner ouvre la pièce sans fermer les autres (JP, 21 déc. : *Elle reste ouverte*)
    const piece = sel, vers = o.vers, ou = placesDe(piece, null), avant = m.fil.length;
    const coupe = chanceQuiCoupe(m, piece, o) !== null;
    // LA ROUTE SE LIT AVANT DE PARTIR : après `deplacer`, la pièce est arrivée et le moteur ne saurait plus par où.
    montrerTrace(cheminVers(m, piece, vers));
    const d = deplacer(m, piece, vers);
    if (!d.ok) { trace = null; sel = null; mode = null; choisirSeul(); rendre(); return; }
    // Patiner d'une case libre ne demande pas de dé : il ne reste qu'à dire ce que le moteur en a fait.
    if (!d.jet) { noterFinDeTour(avant); verdict(avant, ou, 'patin'); apres(); return; }
    if (d.bataille) { lancer(d.jet, 'A', j => appliquerBataille(m, piece, vers, j), placesDe(piece, vers), piece, false); return; }
    lancer(d.jet, 'A', j => appliquerEsquive(m, piece, vers, j), ou, piece, coupe);
  }

  /* Un geste choisi sous les tuiles : sa cible est déjà dans le bouton. */
  function jouerGeste(g) {
    const piece = sel, x = g.cible;
    mode = null; arme = null; cible = null; volet = false;
    activer(m, piece, true);   // un geste d'action ferme les autres pièces ouvertes
    const go = (jet, appliquer, ou) => lancer(jet, 'A', appliquer, ou, piece, g.coupe);
    const tir = j => appliquerTir(m, piece, j);
    if (g.geste === 'tir') go(tirer(m, piece), tir, placesDe(piece, null));
    else if (g.geste === 'reception') { const j = tirerSurReception(m); if (j) go(j, tir, placesDe(piece, null)); else rendre(); }
    else if (g.geste === 'reprise') { const j = reprendreRetour(m, piece); if (j) go(j, tir, placesDe(piece, null)); else rendre(); }
    else if (g.geste === 'devie') { const j = devier(m, piece, x); if (j) go(j, jj => appliquerDevie(m, piece, x, jj), placesDe(piece, x)); else rendre(); }
    else if (g.geste === 'passe' || g.geste === 'fond') go(passer(m, piece, x), j => appliquerPasse(m, piece, x, j), placesDe(piece, x));
    else if (g.geste === 'dejouer') go(dejouer(m, piece, x), j => appliquerDejouer(m, piece, x, j), placesDe(piece, x));
    else if (g.geste === 'echec') go(mettreEnEchec(m, piece, x), j => appliquerEchec(m, piece, x, j), placesDe(piece, x));
    else if (g.geste === 'vol') go(voler(m, piece, x), j => appliquerVol(m, piece, x, j), placesDe(piece, x));
  }

  /* Choisir une pièce (sa tuile, ou son jeton sur la glace) ; la retoucher la repose. */
  function choisir(piece) {
    sel = piece === sel ? null : piece;
    cible = null; mode = null; arme = null; volet = false;
    rendre();
  }

  /* ---------- la présence de l'adversaire, geste par geste ---------- */

  /*
   * L'ADVERSAIRE JOUE DEVANT TOI, PAS AVANT TOI. La première version
   * demandait au moteur la présence ENTIÈRE (`iaPresence`), puis rejouait le
   * fil au rythme de la lecture — donc le plateau montrait déjà l'état final
   * pendant qu'on lisait le premier geste. Maintenant `iaGeste` ne joue QU'UN
   * geste : on le montre (la pièce se cercle, sa cible clignote, son dé
   * s'affiche), on attend, puis on demande le suivant. Ce qui est joué ne
   * change pas d'un iota — c'est le même moteur, la même graine, le même
   * ordre. Seul le moment où on le regarde change.
   */
  const PAUSE_DE = 1300;    // un geste avec un dé : les dés roulent 540 ms, puis on lit le duel
  const PAUSE_SEC = 520;    // un geste sans dé : écran, bâton tendu
  const GARDE_IA = 80;      // le garde-fou d'un tour adverse : cinq activations de quelques gestes, les une-deux, les reprises

  function tourAdverse() {
    iaEnCours = true;
    sel = null; cible = null; arme = null; volet = false;
    const cote = m.tour;
    let garde = 0;

    const fin = () => {
      // Le garde-fou doit quand même rendre la main : sans ça, une activation
      // qui tourne en rond gèlerait le match sur le tour de l'adversaire.
      if (!m.fini && m.tour === cote) finirTour(m);
      dernier = null; deGlace = null;
      avancerIA = null;
      iaEnCours = false;
      presse = false;                         // la main revient : on regarde de nouveau à la vitesse du jeu
      choisirSeul();
      rendre();
      if (!m.fini && m.tour === 'B') tourAdverse();
    };

    const pas = () => {
      clearTimeout(minuteurIA);
      // La question du ✕ est ouverte : l'adversaire attend la réponse (S75b).
      if (enPause) { reprise.ia = pas; return; }
      // La minuterie est tombée avant la fin du trajet : on l'attend, on ne le saute pas (S75).
      if (enLecture()) { minuteurIA = setTimeout(pas, resteLecture() + 60); return; }
      // En alternance, l'adversaire enchaîne plusieurs activations quand il
      // ne me reste plus de pièce : la boucle continue tant que la main est
      // à lui, avec un garde-fou sur le tour entier (cinq pièces).
      if (m.fini || m.tour !== cote || garde++ >= GARDE_IA) { fin(); return; }
      const avant = m.fil.length;
      const places = placesDesPieces();   // où ils sont à l'écran : le moteur va les déplacer
      const joue = iaGeste(m);
      if (!joue) {                          // l'activation a fini d'elle-même
        if (!m.fini && m.tour === cote) { minuteurIA = setTimeout(pas, 200); return; }
        fin(); return;
      }
      // Ce que le moteur vient d'écrire pour CE geste (le plus ancien d'abord) : la ligne le dit (la revue du 21 déc.).
      dernier = { piece: joue.piece, cible: joue.cible || null, jet: joue.jet || null, lignes: m.fil.slice(0, Math.max(0, m.fil.length - avant)).reverse().filter(e => !['mj', 'fin', 'periode'].includes(e.genre)) };
      // Le dé de l'adversaire tombe sur SA case, comme le tien sur la tienne,
      // et son verdict éclate au même endroit que le tien l'aurait fait.
      // Un patin avec esquive : le dé tombe là d'où il PART (S74) — la pièce y
      // est encore à l'écran, la lecture la fera patiner après le jet.
      const depart = joue.type === 'deplacer' && m.patin && m.patin.piece === joue.piece ? m.patin.de : joue.piece;
      if (joue.jet) poserLesDes(joue.jet, cote, joue.piece, places.get(joue.piece) || depart, places);
      else deGlace = null;
      // Son dé roule aussi, et ses sons suivent le jet — le geste est déjà
      // joué, on le fait seulement entendre au rythme où on le lit.
      if (joue.jet) jouerSon('de');
      verdict(avant, placesDe(joue.piece, joue.cible || null), joue.jet ? joue.jet.quoi : (joue.type === 'deplacer' ? 'patin' : joue.type), joue.jet ? 0.3 : 0, cote);
      rendre();
      // Le geste suivant attend que la rondelle ait fini son trajet (S74) ; en accéléré, la pause aussi raccourcit.
      const pause = (joue.jet ? PAUSE_DE : PAUSE_SEC) / (presse ? 2 : 1);
      minuteurIA = setTimeout(pas, Math.max(pause, resteLecture() + (presse ? 80 : 220)));
    };
    /*
     * ON PEUT ACCÉLÉRER. JP : *skip automatique de message quand on clique*.
     * Un clic pendant qu'un trajet se lit l'accélère (S75) — il ne le vide
     * plus d'un coup, ce qui faisait glisser la rondelle et les dix pièces en
     * ligne droite — et la suite de sa main se joue en accéléré ; un second
     * clic la pose. Entre deux gestes, le clic joue le suivant tout de suite.
     * Rien n'est joué autrement : on regarde juste plus vite.
     */
    avancerIA = () => {
      if (enLecture()) {
        if (!momentVu) presse = true;
        toucherLecture();
        clearTimeout(minuteurIA);
        minuteurIA = setTimeout(pas, resteLecture() + 80);
        return;
      }
      presse = true;
      pas();
    };
    minuteurIA = setTimeout(pas, Math.max(320, resteLecture() + 180));
  }

  /*
   * UN BUT SE VOIT AVANT DE SE LIRE — ET PAS AVANT QU'IL ARRIVE (S75). Le
   * pointage montait d'un cran et c'était tout ; puis la bannière est venue,
   * mais elle et le pointage lisaient le MOTEUR : le but était au tableau
   * pendant que le dé de l'adversaire roulait encore. Un seul rattrapage sert
   * les deux camps, appelé quand la rondelle arrive (le pointage, la
   * carte du but) et quand la lecture finit (tout le reste : le fil, la période,
   * la fin du match).
   */
  function rattraper(quoi = 'tout') {
    Object.assign(vu, { A: A.buts, B: B.buts });
    if (quoi === 'tout') Object.assign(vu, { fil: m.fil.length, fini: m.fini, periode: m.periode, prolongation: m.prolongation, tours: { ...m.toursJoues } });
  }

  /* ---------- les clics ---------- */
  /*
   * L'APERÇU SOUS LE CURSEUR, sur un écran qui en a un. Un doigt ne survole
   * rien et toucher une case la JOUE, donc sur téléphone c'est la trace du
   * patin joué qui rend la route — d'où les deux. On ne redessine que la
   * couche du trait : un `rendre()` complet à chaque pixel de souris
   * repeindrait la glace entière.
   */
  const survolBouge = ev => {
    if (regles || attente || !sel || !aMoi() || trace) return;
    const cel = ev.target.closest && ev.target.closest('.t-case');
    const r = cel ? +cel.dataset.r : -1, c = cel ? +cel.dataset.c : -1;
    if (survol && survol.r === r && survol.c === c) return;
    const o = cel ? offre(r, c) : null;
    survol = o && o.type === 'deplacer' && o.vers ? { r, c, chemin: cheminVers(m, sel, o.vers) } : null;
    majTrace();
  };
  const survolSorti = () => { if (survol) { survol = null; majTrace(); } };
  if (auCurseur) {
    modal.addEventListener('pointermove', survolBouge);
    modal.addEventListener('pointerleave', survolSorti);
  }

  modal.onclick = ev => {
    const t = ev.target;
    const mt = t.closest('[data-mt]'), o = t.closest('.t-bas [data-onglet]');
    if (o) { onglet = o.dataset.onglet; rendre(); $('.mt-corps').scrollTop = 0; return; }
    if (mt && mt.dataset.mt === 'sons') { ctx.basculerSons(); if (sonsActifs()) jouerSon('tap'); rendre(); return; }
    if (t.closest('.table-regles') || mt) { regles = !regles; rendre(); return; }
    // ॥ arrête le match ; ‹ ramène d'où on vient : les règles se ferment, la pause se lève, la feuille mène à la suite.
    if (t.closest('.table-pause')) { if (regles) { regles = false; rendre(); } else if (feuille) fermer(); else if (pause) reprendre(); else { enPause = pause = true; onglet = null; rendre(); } return; }
    if (t.closest('.table-reprendre')) { reprendre(); return; }
    if (t.closest('.t-regles-fermer')) { regles = false; rendre(); return; }
    if (regles) return;                       // le volet des règles couvre tout
    /*
     * « Voir le résultat » ouvre la feuille ; c'est « Continuer » qui ferme.
     * Le bouton de la feuille porte sa PROPRE classe : `.t-suite` est déjà
     * celui qui accepte un jet de dé, et le lui emprunter faisait fermer le
     * match à chaque confirmation — le test de fumée l'a attrapé en une
     * exécution.
     */
    if (t.closest('.t-resultat')) { feuille = true; onglet = null; rendre(); return; }
    // Toucher la fusillade la montre d'un coup : on a le droit d'être pressé.
    if (t.closest('.t-barrage')) { t.closest('.t-barrage').classList.add('tout'); $('.t-fin-carte').classList.add('tout'); return; }
    if (t.closest('.t-volet-btn')) { volet = !volet; rendre(); return; }
    if (t.closest('.t-volet-fermer')) { volet = false; rendre(); return; }
    if (t.closest('.t-feuille-suite')) { fermer(); return; }
    if (t.closest('.table-quitter')) { demanderFermer(); return; }
    // Pendant la présence adverse, un clic saute l'attente du geste suivant.
    if (iaEnCours) { if (avancerIA) avancerIA(); return; }
    // Pendant qu'un trajet se lit (S74), toucher la glace ou la barre l'accélère,
    // puis le pose (S75) — la main n'est pas jouable tant qu'on regarde l'ancienne glace.
    if (enLecture() && (t.closest('.t-plateau') || t.closest('.t-panneau'))) { toucherLecture(); return; }
    if (t.closest('.t-relancer')) { attente.jet = relancer(m, attente.jet, 'A'); deGlace = { ...deGlace, jet: attente.jet, n: ++noJet }; rendre(); return; }
    if (t.closest('.t-suite')) { resoudre(); return; }
    /*
     * LE VERDICT SE SAUTE EN CLIQUANT AILLEURS. JP : *skip automatique de
     * message quand on clique après action réussie ou non*. Un jet en attente
     * bloquait tout jusqu'à « Continuer » ; maintenant, toucher la glace ou
     * un geste ACCEPTE le jet (sans relance) et continue avec ce qu'on a
     * touché — si la main est encore à nous. Seule la glace poursuit le clic :
     * ses cases sont stables, alors qu'un bouton de geste appartenait à la
     * pièce d'AVANT le verdict.
     */
    const poursuit = t.closest('.t-case') || t.closest('.t-tuile[data-tuile]');
    if (attente && (poursuit || t.closest('.t-finir'))) {
      resoudre();
      if (!poursuit || !aMoi() || attente) return;
    }
    const caseGlace = t.closest('.t-case');
    if (caseGlace && aMoi() && !attente) {
      volet = false;                          // toucher la glace referme le volet
      const r = +caseGlace.dataset.r, c = +caseGlace.dataset.c;
      const o = offre(r, c);
      // Une case à dé s'arme au premier toucher et se joue au second (sa chance se lit dans la ligne).
      if (o && o.type === 'deplacer' && o.duel && !(arme && arme.vers.r === r && arme.vers.c === c)) { arme = o; rendre(); return; }
      if (o) { agir(o); return; }
      const piece = surLaGlace(m).find(x => x.r === r && x.c === c);
      if (piece && piece.eq === 'A' && !piece.gardien && aDesOptions(piece)) { choisir(piece); return; }
      if (arme) { arme = null; rendre(); }
      return;
    }
    const tuile = t.closest('.t-tuile[data-tuile]');
    if (tuile && aMoi() && !attente) {
      const piece = eqDe(m, 'A').pieces.find(x => x.role === tuile.dataset.tuile);
      if (piece && aDesOptions(piece)) choisir(piece);
      return;
    }
    const geste = t.closest('[data-geste]');
    if (geste && sel && aMoi() && !attente) {
      if (geste.dataset.geste === 'arme') { const o = arme; arme = null; if (o) agir(o); else rendre(); return; }
      const g = gestesVus[+geste.dataset.i];
      if (!g) return;
      // « Patiner » ne garde que les cases de patin ; le retoucher les rend toutes.
      if (g.geste === 'patin') { mode = mode ? null : 'deplacer'; cible = null; arme = null; rendre(); return; }
      jouerGeste(g);
      return;
    }
    // « 🔄 Trios » : le banc s'ouvre sur les unités, on y choisit qui saute.
    if (t.closest('.t-trios')) { sel = null; cible = null; mode = null; volet = true; rendre(); return; }
    // Le ✕ : on repose la pièce, la glace se dézoome.
    if (t.closest('.t-reposer')) { sel = null; cible = null; mode = null; arme = null; rendre(); return; }
    if (t.closest('.t-annuler')) { cible = null; mode = null; arme = null; rendre(); return; }
    // « Finir mon tour » ne finit que TON tour : sans `aMoi()`, un toucher tombé entre deux rendus finissait celui d'en face.
    if (t.closest('.t-finir')) { if (!aMoi()) return; sel = null; cible = null; mode = null; arme = null; deGlace = null; flash = null; finDeTour = 'Tour fini'; finirTour(m); apres(); return; }
    // LE FILET DÉSERT SE DÉCIDE ICI (1.0 · J4-P2) : le moteur le permettait à
    // l'IA seule ; le joueur a maintenant le même bouton, aux mêmes conditions.
    if (t.closest('.t-desert')) {
      if (aMoi() && retirerGardien(m, 'A')) { jouerSon('tap'); volet = false; sel = null; cible = null; choisirSeul(); }
      rendre();
      return;
    }
    const uni = t.closest('.t-seg button');
    if (uni) {
      // LE BANC N'EST OUVERT QUE PENDANT TA MAIN (1.0 · J4-P3) : le moteur le
      // refuse aussi, l'écran ne fait pas semblant.
      if (!aMoi()) return;
      const quoi = uni.parentElement.dataset.u, v = +uni.dataset.v;
      if (changerUnite(m, 'A', quoi === 'tri' ? v : A.tri, quoi === 'pai' ? v : A.pai)) jouerSon('tap');
      volet = false;
      sel = null; cible = null; choisirSeul(); rendre();
      return;
    }
  };

  /*
   * « QUITTER » DEMANDE AVANT DE LAISSER FILER LE MATCH (S75). Le ✕ d'avant le jouait jusqu'au
   * bout sans un mot : un enfant qui touche ✕ pour « fermer » voyait son match
   * fini, perdu, et compté au classement — le passage du testeur l'a fait par
   * accident. Même question que le ✕ de l'écran de saison (S74b). Un match
   * fini se ferme sans question : il n'y a plus rien à perdre.
   */
  /*
   * ET LE MATCH S'ARRÊTE À LA PAUSE ET PENDANT QU'ON RÉFLÉCHIT (S75b). L'adversaire
   * continuait sa main derrière la question, et « Non, je reste » ramenait
   * sur une glace qui avait bougé sans toi. La lecture et la main adverse
   * se suspendent au pas suivant (`enPause`) et reprennent là où elles
   * étaient ; seul le mouvement déjà lancé finit sa course.
   */
  function reprendre() {
    if (!enPause) return;
    enPause = pause = false;
    rendre();
    const r = { ...reprise };
    reprise.lecture = false; reprise.ia = null;
    if (r.lecture) enchainer();
    if (r.ia) r.ia();
  }

  function demanderFermer() {
    if (m.fini) { fermer(); return; }
    ouvrirChoix({
      ico: '🏒', titre: 'Quitter le match ?', genre: 'confirmer', fermable: true, motFermer: 'Rester',
      recit: `Le reste du match se joue sans toi, d'un coup, et le résultat compte. C'est ${vu.A} – ${vu.B}, ${vu.prolongation ? 'en prolongation' : `en ${ordP(vu.periode)} période`}.`,
      options: [
        { cle: 'quitter', ico: '⏩', nom: 'Oui, qu\'il se joue sans moi', bon: 'Le résultat tout de suite', prix: 'Tu ne joues plus ce match' },
        { cle: 'rester', ico: '🏒', nom: 'Non, je reste', bon: 'On continue à jouer' },
      ],
      onChoix: k => { if (k === 'quitter') { enPause = false; fermer(); } else reprendre(); },
      onFerme: reprendre,
    });
  }

  function fermer() {
    // Fermer avant la fin, c'est laisser jouer le reste : le match compte au
    // classement, on ne peut pas s'en sauver.
    let garde = 0;
    while (!m.fini && garde++ < 4000) iaTour(m);
    /*
     * LES MINUTERIES MEURENT AVEC LE MATCH. La présence adverse, le verdict et
     * un but se lisent sur des minuteries, et fermer ne les
     * coupait pas : un match rouvert dans la foulée (« Un autre match » en
     * exhibition, ou le tournoi qui enchaîne) héritait d'un `rendre()` du
     * match d'AVANT, qui repeignait la glace neuve avec un match fini. Le
     * modale est partagé, donc les fermetures de l'un sont le décor de
     * l'autre.
     */
    clearTimeout(minuteurIA); clearTimeout(minuteurFlash); clearTimeout(minuteurTrace);
    clearTimeout(minuteurLecture); clearTimeout(minuteurSifflet); fileLecture = []; minuteurLecture = 0;
    iaEnCours = false; avancerIA = null;
    modal.style.display = 'none';
    document.body.style.overflow = '';
    modal.onclick = null;
    modal.removeEventListener('pointermove', survolBouge);
    modal.removeEventListener('pointerleave', survolSorti);
    onTermine(resultatDe(m));
  }

  // Pas d'écouteur direct sur le bouton « ? » : `modal.onclick` le sert déjà
  // par délégation, et les deux ensemble basculaient le volet deux fois — il
  // s'ouvrait et se refermait dans le même clic.
  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';
  choisirSeul();
  rendre();
  if (m.tour === 'B') tourAdverse();
}
