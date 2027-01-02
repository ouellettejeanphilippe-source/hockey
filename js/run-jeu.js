/*
 * LE ROGUE, À L'ÉCRAN (V30, docs/refonte-v30-2.md § 3.8 ; JP, 16 nov. 2026 : *un EHM, mais avec un côté rogue*). La coquille
 * de la run : une scène plein écran (`#runModal`), en fluide du téléphone à l'ordinateur (V31), sans en-tête de site. Ce
 * module charge les saisons, ouvre ou reprend la séance (js/run.js), garde la run à chaque geste (`cap82_beta`), et joue les
 * gestes des scènes (js/run-scenes.js : chaque bouton porte `data-a`).
 *
 * EN SAISON, L'ACCUEIL EST LE MATCH (V34, docs/refonte-v34.md ; JP, 7 déc. 2026) : la run arrive au bureau, le soir y est né,
 * et la coquille compte ta chance une fois, puis l'écrit dans le soir. « Au match » lance le match — le ballottage d'abord,
 * s'il reste un trou sans réponse.
 *
 * Un match lancé est joué : il se compte tout de suite (`conclure`), puis il se suit au direct du jeu (js/direct.js). Quitter
 * pendant qu'on le regarde reprend à son résultat, qui est son sommaire.
 */
import { state } from './data.js';
import { applyTeamColors, headshotHtml, poserLeClub } from './game.js';
import { getShard } from './repechage.js';
import { actionsDisponibles } from './actions.js';
import { avecHasardIsole, getPersonKey, getPlayerKey, joueursDeLaSaison, nouvelleGraine } from './sim.js';
import { axes20, groupeDuJoueur, niveauDe } from './niveaux.js';
import { leurJeuEnStats, poserClubLu } from './impact.js';
import { chargerCoachs, carteDuCoach, lotoDesCoachs } from './coachs-reels.js';
import { ecrireMeta, lireMeta, payerEcussons, rangDePrestige, voiesOuvertes, cranOuvert, projeterVoie, ouvrirUneVoie, solderLesDeblocages, acheterUneAmelioration, activerUneAmelioration, verrouillerUneCarte, controleDuMeta, prochaineMarche } from './rogue.js';
import { VOIES } from './coachs.js';
import { prendreAuClub, nomDuClub } from './club.js';
import { ajouterAuCartable, albumDuCartable, coachAuCartable, coachsDuCartable, graverAuCartable, joueursDuCartable } from './cartable.js';
import { tirerJoueursDuPack } from './packs.js';
import { sceneDe, nomDOption } from './histoires.js';
import { motsDe } from './effets.js';
import { carteHtml } from './cartes.js';
import { jouerSon } from './sons.js';
import { notable, pic, entrerEnScene, coupDEnvoi } from './mouvement.js';
import { esc, mouvementReduit, nomCourt } from './util.js';
import { garderOuDire } from './stockage.js';
import { ouvertureNeuve, gesteDOuverture, jusDeLOuverture } from './ouverture.js';
import { diffuserMatch } from './direct.js';
import { teamLabel, teamShort, tagCourt } from './bilan.js';
import { brancherEntractes } from './entracte.js';
import { getTeamBand, getTeamLogoHtml, couleurVive, ecussonDe, dessinDuClub } from './logos.js';
import { showPlayerModal } from './fiche.js';
import { VERSION } from './version.js';
import { RATINGS_VERSION } from './ratings.js';
import {
  VERSION_DE_LA_RUN, creerLaRun, ouvrirSeance, figer, medaillesDe, forcesDUneSaison, reglesDe, prendreLaPiece, pieceReglee, vestiaireDuRepechage, repecher, relancerLaRoulette, lireLeQuart,
  ouvrirLeBallottage, ouvrirLeRenfort, retourAuTableau, poserLAffiche, encercler, mettreLEnjeu, ecrireLaChance, choisirLeFilet, chanceCeSoir, intentionCeSoir, jouerLeMatch, conclure, continuer, signer, passerLesPortes,
  relancerLesPortes, apresLesPortes, faireLEchangeDuSiecle, dechirer, SEQUENCES, sequencesPour, poserLaSequence, apresLeBilan, acheterLaPiece, monterAuMarche, quitterLeMarche, acheterLaPochette, ouvrirSansJetons, donnables, prendSaPlace, RUN, echangerDeuxCases, rangerAuMieux, offresVues, reclamer, histoireDuJour,
  repondre, allerAuMatchDeSerie, finir, effectifDe, dernierMatch, piecesDuDepart, peutRetirer, siTenu, estUnDuel as enDuel,
  preparerAuxCartes, matchACartes, resDuMatchACartes, garderLaCarte, heriterDeLaCollection, convertirLaRun,
  seriesPerdues, pasDuSaut, CHANCE_DU_SOIR,
} from './run.js';
import { lectureDuJeu } from './combat.js';
import { cartonDeFin, gestesDuDeck, suivreLeDeck } from './deck.js';
import { chargerOrigines } from './origines.js';
import { chargerExploits } from './passifs.js';
import { collectionNeuve, relireLaCollection } from './collection.js';
import { jeuDuCartable, garderLeJeu } from './cartable.js';
import {
  sceneAttente, sceneHorsReseau, sceneDepart, sceneRepechage, sceneBureau, sceneDuSoir, sceneResultat, choixDeSignature, sceneSignature,
  scenePieceGagnee, sceneBilan, sceneMarche, sceneEtal, sceneDon, sceneBallottage, sceneHistoire, sceneFin, scenePause, afficheDuDirect, duelsDuSoirHtml, ficheDuJoueur, nomQuiOuvre, sceneClubVu, sceneMatchVu, sceneClub, sceneSolde, tuilesDe, listeDeLAlbum,
  voisinsDe, scenePlan, sceneOuverture, ceQuiSort, sceneFinir, leClub,
} from './run-scenes.js';

/*
 * UN SEUL ROGUE, À CARTES (JP, 31 déc. 2026 : *garder juste le bêta*). Sa run garde la clé que la bêta avait : celle qu'on jouait
 * continue. `CLE_ANCIENNE` : une run commencée sans cartes, qui se finit avec ses règles ; aucune run neuve ne s'y écrit.
 */
const CLE = 'cap82_beta', CLE_ANCIENNE = 'cap82_run';
let cle = CLE;
/*
 * Ta chance de ce soir se compte en tranches de `TRANCHE` matchs, pour ne pas figer l'écran. `PLANCHER` (ms) : « Au match »
 * ne s'allume jamais plus tôt après l'arrivée sur Ce soir — il est à la place du « Continuer » du résultat, et un double
 * toucher lancerait un match qui se compte tout de suite.
 */
const { TRANCHES, TRANCHE } = CHANCE_DU_SOIR, PLANCHER = 400;

let racine = null, plan = null, S = null, V = {}, ctx = null, minuterie = null, pageVue = null;
/* Le soir dont la chance se compte ; un doigt posé sur l'écran, et la scène à refaire quand il se lève. */
let enCompte = null, doigtPose = false, aRefaire = false;
/* Une pochette qu'on glisse pour la déchirer (`data-glisse`) : où le doigt s'est posé, et quand le glisser a déchiré (son clic ne compte pas). */
let glisse = null, dechireeAu = 0;
const GLISSE_PX = 36;
/* Le monde d'une run : toutes les saisons (JP : *toutes les années ensemble*). La même fonction `shard` d'une run à l'autre : js/run.js ne classe les clubs qu'une fois par visite. */
const SHARDS = new Map(), LOT = 6, SOUFFLE = 16;   // SOUFFLE : une image rendue à l'écran entre deux saisons, ms
const shardCharge = s => SHARDS.get(s) || null;
const donnees = () => ({ saisons: state.index.seasons, shard: shardCharge, forces, club: leClub });
/*
 * LES FORCES DU MONDE, gardées d'une visite à l'autre (`cap82_run_monde`, un cache, pas une sauvegarde) : classer 1 400 clubs
 * coûte quatre secondes à un téléphone. Elles valent pour une version du jeu, des cotes et un nombre de saisons ; sinon, on
 * reclasse. Une run EN COURS garde celles d'avant une mise à jour tant que les cotes et les saisons n'ont pas bougé (24 déc.
 * 2026) : son monde reste le sien, et elle rouvre sans attendre.
 */
const CLE_MONDE = 'cap82_run_monde';
const cotesDuMonde = () => `${RATINGS_VERSION}:${state.index.seasons.length}${state.index.enCours ? `:${state.index.enCours.du}` : ''}`;
const signature = () => `${VERSION}:${cotesDuMonde()}`;
let forces = null, comptees = new Set();   // les forces déjà comptées, et de quelles saisons
function lireLesForces(enCours) {
  if (comptees.size) return;
  try {
    const m = JSON.parse(localStorage.getItem(CLE_MONDE) || 'null');
    if (m && (m.v === signature() || (enCours && String(m.v).endsWith(`:${cotesDuMonde()}`)))) { forces = m.forces; comptees = new Set(state.index.seasons); }
  } catch { /* un cache illisible : on reclasse */ }
}
/* Une saison chargée se classe ; la dernière garde le tout. */
function compter(s) {
  if (comptees.has(s)) return;
  forces = { ...forces, ...forcesDUneSaison({ shard: shardCharge }, s) };
  comptees.add(s);
  if (comptees.size === state.index.seasons.length) try { localStorage.setItem(CLE_MONDE, JSON.stringify({ v: signature(), forces })); } catch { /* le stockage plein : on reclassera */ }
}
const pause = ms => new Promise(ok => setTimeout(ok, ms));

/* ---------- la sauvegarde ---------- */
const lire = () => { try { return JSON.parse(localStorage.getItem(cle) || 'null'); } catch { return null; } };
function garder() { if (S) { figer(S); garderOuDire(cle, JSON.stringify(S.R)); } }   // le stockage plein : la run continue en mémoire, et c'est dit
const oublier = () => { try { localStorage.removeItem(cle); } catch { /* rien à oublier */ } };

/* ---------- la coquille ---------- */
/*
 * LA PLACE DONT UNE SCÈNE DISPOSE, en un mot (V31, docs/refonte-v31.md § 3.3) : étroit, moyen (deux colonnes de panneaux
 * tiennent), large (trois). La scène rend le contenu qui va avec ; quand le mot change (une fenêtre qu'on élargit, un
 * téléphone qu'on tourne), elle se redessine. Aucune coordonnée n'est calculée : la feuille range les blocs.
 */
const MOTS_DE_LARGEUR = [['large', '(min-width: 1200px)'], ['moyen', '(min-width: 700px)']];
const largeurDe = () => (MOTS_DE_LARGEUR.find(([, q]) => window.matchMedia(q).matches) || ['etroit'])[0];
/* Et sa hauteur, pour ce qui se compte en rangées (les joueurs d'une porte, l'avant-match de Ce soir) : court, petit, moyen, haut. */
const MOTS_DE_HAUTEUR = [['haut', '(min-height: 860px)'], ['moyen', '(min-height: 751px)'], ['petit', '(min-height: 620px)']];
const hauteurDe = () => (MOTS_DE_HAUTEUR.find(([, q]) => window.matchMedia(q).matches) || ['court'])[0];
// De 320 × 568 à 568 × 320, la scène reste « étroite et courte », mais les montées changent de colonne.
const suivreLeChoix = () => {
  if (pageVue === 'marche' && V.montee) plan.querySelector('.mq-liste [aria-pressed=true]')?.scrollIntoView({ block: 'center' });
  if (S?.R.series) plan.querySelector('.rn-duo[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
  if (S?.R.phase === 'portes') plan.querySelector('.pt-portes [data-a=sortant][aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
};
/* L'écran change de mot (une fenêtre élargie, un téléphone tourné) : la scène se redessine, avec ou sans run ; une grille qui se feuillette revient à sa première page. */
const surLaLargeur = () => {
  if (!plan || V.ecran === 'chargement' || reessai || (largeurDe() === V.largeur && hauteurDe() === V.hauteur)) return;
  V.page = 0;
  if (V.club) V.club.debutCouleurs = null;
  const A = V.club?.album;
  if (A && V.club.page === 'album') {
    const i = A.vue ? listeDeLAlbum(A).findIndex(x => (x.k || x.id) === A.vue) : A.page * tuilesDe(V);
    A.page = Math.floor(Math.max(0, i) / tuilesDe({ largeur: largeurDe(), hauteur: hauteurDe() }));
  }
  rendre();
  if (V.ecran === 'club' && V.club && V.club.page === 'album') chargerLaPageDeLAlbum();
};
/*
 * MONTRER une scène : elle prend l'écran en grille. Chaque boîte qui défile porte un nom (`data-defile`) : quand la même page se redessine (un joueur tenu, un tri, une
 * fenêtre élargie), chacune garde sa place, de haut en bas et de côté ; une page neuve repart du haut — sauf le
 * classement, qui s'ouvre sur ton club. Au clavier ou à la manette, le focus revient au bouton qu'on tenait (le même
 * geste, la même valeur), sinon à celui qui avance : le rendu ne le laisse pas tomber. Sous la pause, la scène ne se touche pas.
 */
const comparaison = page => /^(masse:|ligue:|alignement::(lignes)?:|club::)/.test(page) || (S?.R.series && /^bureau:/.test(page));
const caseChoisie = () => {
  const i = V.vise ?? V.tenu ?? V.bouge?.[1];
  return i == null ? '.al-observe [data-a=case], .al-observe[data-a=case], .al-observe .rn-vers-fiche, .al-observe + .rn-vers-fiche' : `[data-a=case][data-v="${i}"]`;
};
function montrer(html, { page = null } = {}) {
  const meme = !!page && page === pageVue, bureau = comparaison(page), avant = comparaison(pageVue);
  // Le détail remplace la liste au téléphone. Une feuille ou les joueurs du club peuvent ensuite remplacer le détail.
  const match = /^(resultat|match-vu):/.test(page);
  const memoire = avant || bureau ? (V.placesBureau ??= new Map()) : new Map();
  // Les colonnes du même match gardent chacune leurs deux défilements. Sa liste d'origine a sa propre mémoire.
  const marche = page === 'marche', duBanc = marche && plan.querySelector('[data-a=fermer-banc-marche]');
  const signature = /^(portes:|echange$)/.test(page), change = signature && !meme && [pageVue, page].includes('echange');
  const places = signature ? (V.placesOffres ??= new Map()) : match ? (V.placesMatch ??= new Map()) : marche ? (V.placesMarche ??= new Map()) : memoire;
  if (avant || meme || change) for (const b of plan.querySelectorAll('[data-defile]')) {
    // En tournant l'écran dans Détail, la liste de la tablette peut être plus courte : garder la place du téléphone.
    if (avant && V.detailBureau && b.closest('.rn-cote') && ['masse', 'classement', 'lignes', 'chiffres', 'arbre'].includes(b.dataset.defile)) continue;
    if (!avant || b.dataset.defile !== 'milieu') (avant ? memoire : places).set(b.dataset.defile, [b.scrollTop, b.scrollLeft]);
  }
  const { recaler, retourBureau, retourOffres } = V;
  V.recaler = V.retourBureau = V.retourOffres = null;
  if (signature && recaler) places.delete('effets');
  if (change) places.delete('confirmer');
  const aligne = bureau && V.onglet === 'alignement';
  if (recaler && bureau) places.delete(aligne ? 'joueurs-alignement' : V.onglet === 'masse' ? 'comptes' : page.startsWith('bureau:') ? 'serie' : 'adversaire');
  if (marche && !!duBanc !== !!(V.bancMarche && V.largeur === 'etroit')) places.delete('offres');
  const tenu = document.activeElement && plan.contains(document.activeElement) ? document.activeElement : null, geste = tenu && tenu.dataset.a ? [tenu.dataset.a, tenu.dataset.v] : null;
  plan.innerHTML = html;
  for (const b of plan.querySelectorAll('[data-defile]')) {
    const nom = b.dataset.defile;
    const p = (bureau || meme || change) && places.get(nom);
    const moi = !p && b.querySelector('.rn-coupe') ? b.querySelector('.rn-moi') : null;
    if (p) {
      b.scrollTop = p[0]; b.scrollLeft = p[1];
      // Un téléphone tourné peut perdre huit lignes de hauteur. Suivre la dernière carte consultée jusqu'au prochain défilement.
      if (match && nom === 'feuille' && V.joueurFeuille) {
        if (V.joueurFeuille.haut !== p[0]) V.joueurFeuille = null;
        else {
          b.querySelector(`[data-v="${CSS.escape(V.joueurFeuille.cle)}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          V.joueurFeuille.haut = b.scrollTop;
        }
      }
    } else if (moi) b.scrollTop = Math.max(0, moi.offsetTop - b.clientHeight / 2);
    else if (b.dataset.defile === 'philosophies') b.querySelector('[data-ici]')?.scrollIntoView({ block: 'nearest' });
    else if (b.matches('.tc-tenue .rn-boite')) b.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
    if (nom === 'arbre' || nom === 'album' && V.club?.album.vue || signature && nom === 'departs' || marche && nom === 'montees' && (V.montee || recaler)) {
      b.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
    } else if (aligne && (recaler || !meme || retourBureau === 'liste' || V.detailBureau) && ['lignes', 'chiffres', 'avants', 'arriere'].includes(nom)) {
      b.querySelector(caseChoisie())?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } else if (bureau && (recaler || retourBureau === 'liste' || (p && (!meme || V.detailBureau))) && ['masse', 'classement'].includes(nom)) {
      b.querySelector('.rn-l[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    // Les cartons du sommaire (les trois étoiles, les chiffres du match) se feuillettent : js/entracte.js les branche.
    if (b.querySelector('.som-racine')) brancherEntractes(b);
  }
  if (bureau && retourBureau?.startsWith('[data-a="match-vu"]')) plan.querySelector(retourBureau)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const pause = plan.querySelector('.rn-pauseur'), feuille = plan.querySelector('.pm-feuille');
  if (pause || feuille) {
    for (const el of plan.children) el.inert = pause ? el !== pause : el !== feuille && !el.matches('.pm-voile');
    const joueurs = feuille?.querySelector('.pm-qui');
    if (joueurs && !places.has(joueurs.dataset.defile)) {
      const joueur = joueurs.querySelector('[aria-pressed="true"]');
      if (joueur) joueurs.scrollLeft = joueur.getBoundingClientRect().left - joueurs.getBoundingClientRect().left - (joueurs.clientWidth - joueur.clientWidth) / 2;
    }
  }
  const champ = tenu?.dataset.filtre && plan.querySelector(`[data-filtre="${tenu.dataset.filtre}"]`);
  if (champ && !pause) {
    champ.focus({ preventScroll: true });
    if (champ.type === 'search') champ.setSelectionRange(tenu.selectionStart, tenu.selectionEnd);
  } else if (feuille || document.body.classList.contains('nav-clavier')) {
    const ou = pause || feuille || plan, memeBouton = geste && [...ou.querySelectorAll(`button[data-a="${geste[0]}"]`)].find(b => !b.disabled && (b.dataset.v || '') === (geste[1] || ''));
    // La feuille fermée, sa place du deck reprend le focus : une deuxième pression sur Entrée ne joue pas le match.
    const retourPlan = geste && ['sequence-lancer', 'deck-fermer'].includes(geste[0]);
    const moment = (V.place != null && ou.querySelector(`[data-a="deck-place"][data-v="${V.place}"]`)) || (retourPlan && ou.querySelector('[data-a="deck-place"], [data-a="quitter-plan"]'));
    const selection = aligne ? caseChoisie() : '[aria-pressed=true]:is([data-a=contrat],[data-a=comparer-club],.rn-duo)';
    const retour = signature && !pause ? ou.querySelector(`[data-a="${retourOffres}"]`) || (!meme && (ou.querySelector('[data-a=fermer-echange], [data-ici]') || ou.querySelector('[data-a=garder-carte][aria-pressed=false], [data-a=relancer]:enabled') || ou.querySelector('[data-a=garder-carte], [data-a=pause]')))
      : geste?.[0] === 'fermer-album' ? ou.querySelector('.rn-album [aria-pressed=true]')
      : geste?.[0] === 'voir-carte' ? ou.querySelector('[data-a=fermer-album]')
      : marche && geste && ['acheter-piece', 'monter-au-marche'].includes(geste[0]) ? ou.querySelector('.mq-ligne[role=status]')
      : duBanc && !V.bancMarche ? ou.querySelector('[data-a=banc-marche]')
      : bureau && retourBureau && ou.querySelector(retourBureau === 'liste' ? selection : retourBureau);
    const cible = retour || memeBouton || ou.querySelector('.rn-pauseur .go') || ou.querySelector('[data-ici], .pm-x') || moment || ou.querySelector('.rn-bas .go:enabled') || ou.querySelector('.pm-choix .pm-ici') || ou.querySelector('.rn-bas .rn-bt:enabled');
    if (cible) cible.focus({ preventScroll: cible !== moment && !cible.closest('.ct-controle .rn-boite') });
  }
  // Une page neuve entre du côté de son onglet ; une scène refaite ne rejoue rien.
  if (!meme && page && !pause) entrerEnScene(plan, sensDe(pageVue, page));
  pageVue = page;
}
/* D'un onglet du bureau à l'autre, le côté d'où la page arrive ; ailleurs, sur place. */
const ORDRE_DES_ONGLETS = ['bureau', 'alignement', 'masse', 'ligue', 'club'];
const sensDe = (avant, apres) => { const [a, b] = [avant, apres].map(p => ORDRE_DES_ONGLETS.indexOf(String(p).split(':')[0])); return a < 0 || b < 0 ? 0 : Math.sign(b - a); };
/* Charger chaque saison, `LOT` à la fois (IndexedDB les garde après la première visite) ; l'attente dit où on en est. */
/*
 * SANS RÉSEAU (la revue du 21 déc. 2026 : un visiteur neuf qui perd le réseau restait sur « 6 saisons sur 55… », sans bouton,
 * le retour sans effet, et rien ne repartait au retour du réseau). Une saison qui ne vient pas : un mot court, « Réessayer »
 * et « Menu » ; le réseau revenu, le chargement repart seul. Rend faux si le Rogue s'est fermé entre-temps.
 */
let reessai = null;
const charger = mot => avecReseau(async () => { await chargerUneFois(mot); return true; });
async function avecReseau(chargerDonnees) {
  for (;;) {
    try { return await chargerDonnees(); } catch { /* les entraîneurs ou une saison ne sont pas venus */ }
    if (!racine) return false;
    montrer(sceneHorsReseau());
    await new Promise(r => { reessai = r; window.addEventListener('online', r, { once: true }); });
    window.removeEventListener('online', reessai);
    reessai = null;
    if (!racine) return false;
  }
}
async function chargerUneFois(mot) {
  enFond = false;
  const saisons = state.index.seasons.filter(s => !SHARDS.has(s));
  // Les photos d'action des cartes (js/actions.js) : sans leur liste, chaque carton sort sans photo.
  await Promise.resolve(actionsDisponibles()).catch(() => null);
  await chargerExploits();
  for (let k = 0; k < saisons.length; k += LOT) {
    montrer(sceneAttente(mot, Math.min(1, (k + LOT) / saisons.length)));
    await Promise.all(saisons.slice(k, k + LOT).map(async s => { SHARDS.set(s, await getShard(s)); }));
  }
  const aCompter = state.index.seasons.filter(s => !comptees.has(s));
  for (const [k, s] of aCompter.entries()) {
    if (k % LOT === 0) { montrer(sceneAttente('On classe les clubs de toutes les époques…', Math.min(1, (k + LOT) / aCompter.length))); await pause(0); }
    compter(s);
  }
}
/*
 * PENDANT QUE TU CHOISIS TON ENTRAÎNEUR (24 déc. 2026) : les saisons se chargent et les clubs se classent derrière « Le départ »,
 * une saison à la fois, l'écran libre entre deux ; « Commencer » n'attend que ce qui reste. Sans réseau, on arrête sans rien
 * dire : `charger` le dira. S'arrête aussi quand la run part ou que le Rogue se ferme.
 */
let enFond = false;
async function preparerLeMonde() {
  if (enFond) return;
  enFond = true;
  try {
    for (const s of state.index.seasons) {
      if (!enFond || !racine) break;
      if (!SHARDS.has(s)) { SHARDS.set(s, await getShard(s)); await pause(SOUFFLE); }
      if (!enFond || !racine) break;
      if (!comptees.has(s)) { compter(s); await pause(SOUFFLE); }
    }
  } catch { /* une saison n'est pas venue */ }
  enFond = false;
}
let teinteDAvant = null;
function fermer() {
  clearTimeout(minuterie);
  if (reessai) setTimeout(reessai);   // le chargement qui attendait le réseau se libère, et voit le Rogue fermé
  for (const [, q] of [...MOTS_DE_LARGEUR, ...MOTS_DE_HAUTEUR]) window.matchMedia(q).removeEventListener('change', surLaLargeur);
  window.removeEventListener('resize', suivreLeChoix);
  document.removeEventListener('click', nomDuDirect);
  for (const fin of ['pointerup', 'pointercancel']) window.removeEventListener(fin, doigtLeve, true);
  if (racine) racine.remove();
  document.body.classList.remove('run-ouverte');
  racine = plan = S = null; V = {};
  enCompte = null; doigtPose = aRefaire = false;
  applyTeamColors(teinteDAvant);
  if (ctx && ctx.onFerme) ctx.onFerme();
}
/* Ouvrir le Rogue : la run gardée reprend où elle en était ; sinon, le départ. */
export async function ouvrirRun(c = {}) {
  ctx = c; V = {};
  cle = c.ancienne ? CLE_ANCIENNE : CLE;
  // Le Rogue se teinte de ton club, comme le 82-0 (le noir, les filets, l'onglet choisi) ; l'interface retrouve sa teinte à la fermeture.
  teinteDAvant = applyTeamColors('YOU');
  racine = document.createElement('div');
  racine.id = 'runModal'; racine.className = 'rn-racine';
  racine.setAttribute('role', 'dialog'); racine.setAttribute('aria-modal', 'true'); racine.setAttribute('aria-label', 'Le Rogue');
  racine.innerHTML = '<div class="rn-plan"></div>';
  plan = racine.firstElementChild;
  document.body.append(racine);
  document.body.classList.add('run-ouverte');
  for (const [, q] of [...MOTS_DE_LARGEUR, ...MOTS_DE_HAUTEUR]) window.matchMedia(q).addEventListener('change', surLaLargeur);
  window.addEventListener('resize', suivreLeChoix);
  document.addEventListener('click', nomDuDirect);
  const filtrer = e => {
    const cle = e.target.dataset.filtre, A = V.club?.album;
    if (!cle || !A || A.filtres[cle] === e.target.value) return;
    A.filtres[cle] = e.target.value;
    A.page = 0; A.vue = null; A.detail = false;
    chargerLaPageDeLAlbum(); actualiserAlbum();
  };
  racine.addEventListener('input', filtrer);
  racine.addEventListener('compositionend', filtrer);
  let feuilleFermee = null, decision = null;
  racine.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'), t = performance.now();
    if (!b || b.disabled || !racine.contains(b) || t - dechireeAu <= 600) return;
    // Sur un téléphone lent, le dessin des cartes peut prendre plus de 400 ms entre deux touchers espacés
    // de 130 ms. Protéger le geste au moment du toucher et au moment où l'écran le reçoit.
    const rapproche = d => d && (e.timeStamp - d.doigt < PLANCHER || t - d.t < PLANCHER);
    // Au téléphone, le bouton de la feuille recouvre celui du match. Un double toucher ne doit pas faire les deux.
    if (b.dataset.a === 'jouer-plan' && rapproche(feuilleFermee)) return;
    if (b.closest('.pm-feuille') && ['deck-fermer', 'sequence-lancer'].includes(b.dataset.a)) feuilleFermee = { t, doigt: e.timeStamp };
    // Une marche, un échange ou la sortie du résultat peut placer une autre commande sous le même doigt.
    if (e.detail && rapproche(decision) && Math.hypot(e.clientX - decision.x, e.clientY - decision.y) < GLISSE_PX) return;
    if (e.detail && ['prendre-atout', 'activer-atout', 'remplacer-atout', 'ouvrir-voie', 'prendre-objet', 'fermer-club', 'prendre-coach', 'echanger', 'continuer', 'quitter-marche', 'acheter-piece', 'monter-au-marche',
      'ouvrir-tout', 'ouvrir-suite', 'fermer-depart', 'vers-echange', 'fermer-echange', 'signer', 'relancer', 'passer', 'siecle', 'rien-signer', 'deck-fermer', 'sequence-lancer'].includes(b.dataset.a)) decision = { t, doigt: e.timeStamp, x: e.clientX, y: e.clientY };
    const feuille = b.closest('.rn-resultat [data-defile=feuille]');
    if (feuille && b.dataset.a === 'fiche') V.joueurFeuille = { cle: b.dataset.v, haut: feuille.scrollTop };
    geste(b.dataset.a, b.dataset.v);
  });
  // Un doigt posé : la scène ne se refait pas sous lui (`refaireQuandLibre`) ; levé, son toucher d'abord, puis la scène.
  // Posé sur une pochette scellée, il la déchire en glissant.
  racine.addEventListener('pointerdown', e => { doigtPose = true; const g = e.target.closest('[data-glisse]'); glisse = g ? { x: e.clientX, y: e.clientY, a: g.dataset.a } : null; });
  racine.addEventListener('pointermove', e => { if (glisse && Math.hypot(e.clientX - glisse.x, e.clientY - glisse.y) > GLISSE_PX) { const { a } = glisse; glisse = null; dechireeAu = performance.now(); geste(a); } });
  for (const fin of ['pointerup', 'pointercancel']) window.addEventListener(fin, doigtLeve, true);
  const R = lire();
  if (R && R.v === VERSION_DE_LA_RUN) {
    montrer(sceneAttente('On rouvre ta saison…'));
    lireLesForces(true);
    if (!(await charger('On rouvre ta saison…'))) return;
    // L'ÉPURATION (V36, § 3.8) : une run qui nomme des cartes parties les voit devenir celles qui les absorbent ; sans
    // la table (une coquille d'avant, hors ligne), une carte partie quitte la run, comme celle qu'aucune n'absorbe.
    if (R.cartes && convertirLaRun(R, await fetch('data/cartes-absorbees.json').then(r => (r.ok ? r.json() : {})).catch(() => ({})))) { try { localStorage.setItem(cle, JSON.stringify(R)); } catch { /* le stockage plein : la run continue en mémoire */ } }
    S = ouvrirSeance(donnees(), R);
    // LA MIGRATION (V36, tranche 2) : une run d'avant reçoit, une fois, la force que la collection lui gardait (ses
    // charges, ses maudites, ses comptes, ses bonus) ; puis la collection l'oublie, et n'est plus que l'album.
    if (S.R.cartes) {
      const x = jeuDuCartable(), J = relireLaCollection(x);
      if (heriterDeLaCollection(S.R, x)) garder();
      if (J && JSON.stringify(J) !== JSON.stringify(x)) garderLeJeu(J);
    }
    // Rouverte en plein rituel, la run montre ce qui est sorti : on ne rouvre pas la pochette.
    revele = aReveler(S);
    poserClubLu(() => (S ? { team: S.toi } : null));
    return entrer();
  }
  // UNE RUN D'AVANT (la run en carte) ne se relit pas : le Rogue est devenu une saison. Elle s'arrête ici, ses médailles
  // gagnées jusque-là versées une fois (la même clé que la fin d'une run), et le départ le dit.
  let arret = null;
  if (R) {
    const faits = R.quarts || R.actes;
    if (!R.fin && Array.isArray(faits)) arret = payerEcussons(R.graine, 'run', medaillesDe(R), { bilan: { ronde: R.series && R.series.faites ? R.series.faites.length : 0, coupe: false, series: !!R.series, exigence: reglesDe(R).exigence, pts: faits.reduce((a, x) => a + (x.pts || 0), 0) } });
    oublier();
  }
  return versLeDepart(arret);
}
async function versLeDepart(arret = null) {
  cle = CLE;   // après une run d'avant, la suivante est à cartes
  S = null; V = {};
  lireLesForces(false);
  montrer(sceneAttente('On sort les dossiers des coachs…'));
  // Chaque mode garde sa graine jusqu’à « Commencer », même en repassant par le menu.
  const solde = soldeAMontrer(), coachs = await avecReseau(chargerCoachs);
  if (!coachs || !racine) return;
  const tires = { ...(lireMeta().tirageDuDepart || {}) };
  if (!tires[cle]) { tires[cle] = nouvelleGraine(); ecrireMeta({ ...lireMeta(), tirageDuDepart: tires }); }
  const meta = lireMeta();
  V = { ecran: solde ? 'solde' : 'depart', solde, arret, graine: tires[cle], coachs, numero: (meta.runs || 0) + 1,
    saison: null, posee: null, cran: meta.cran || 0, fourni: !joueursDuCartable().length };
  relireLeDepart(meta);
  rendre();
  preparerLeMonde();
}
/* L’ordre peut changer au Club : retrouver la même carte par son club et sa saison. */
const tirageDuDepart = (m, cartable) => lotoDesCoachs(V.coachs, voiesOuvertes(m), `${V.graine}:chef`, controleDuMeta(m).coachs, cartable, m.nouvelle);
function retenirEntraineur(i, piece) {
  V.coach = i;
  V.offertes = V.controle.piece ? piecesDuDepart(V.loto[i].cle, V.graine) : [];
  V.piece = V.offertes.includes(piece) ? piece : V.offertes[0] || null;
}
function relireLeDepart(m) {
  const id = V.loto?.[V.coach]?.id;
  V.cranMax = cranOuvert(m);
  V.cranGagne = m.exigence || 0;
  V.cran = Number.isInteger(V.cran) ? Math.max(0, Math.min(V.cran, V.cranMax)) : 0;
  V.controle = controleDuMeta(m);
  V.medailles = m.ecussons || 0;
  V.loto = tirageDuDepart(m, coachsDuCartable());
  retenirEntraineur(Math.max(0, V.loto.findIndex(c => c.id === id)), V.piece);
}
/*
 * LE SOLDE DE L'ANCIEN ROGUE (js/rogue.js `solderLesDeblocages`), une fois : fait au premier départ ou à la première visite
 * du Club ; son écran seulement s'il a quelque chose à dire (un remboursement, des philosophies gardées, une run arrêtée).
 */
function soldeAMontrer() {
  solderLesDeblocages();
  const m = lireMeta(), s = m.solde;
  if (!s || s.vu) return null;
  if (!s.rendu && !s.voies.length && !m.arret) { ecrireMeta({ ...m, solde: { ...s, vu: true } }); return null; }
  return { ...s, arret: m.arret || null, apres: m.ecussons || 0 };
}
const soldeVu = () => { const m = lireMeta(); if (m.solde) ecrireMeta({ ...m, solde: { ...m.solde, vu: true } }); V.solde = null; };
/* Le Club se rappelle d'où on vient. Seul le départ a déjà sa graine. */
function versLeClub(retour) {
  const solde = soldeAMontrer();
  if (solde) { V.solde = solde; V.apresLeSolde = retour; V.ecran = 'solde'; return; }
  V.ecran = 'club';
  V.club = { retour, page: 'controle', atout: 'budget', rayon: 'club', tenue: {} };
  relireLeClub();
  const ouvertes = voiesOuvertes(V.club.meta);
  V.club.voie = VOIES.find(v => !ouvertes.includes(v)) || VOIES[0];
}
/* En fin de run, seule la fiche d'exemple a besoin des données. Ne jamais créer de tirage pour la remplir. */
async function chargerLesExemples(C) {
  C.exemples = null;
  const d = await chargerCoachs().catch(() => null);
  if (V.club !== C) return;
  C.exemples = d ? exemplesDuClub(d) : false;
  if (C.page === 'variete') rendre();
}
function exemplesDuClub(d) {
  const par = {};
  for (const [saison, clubs] of Object.entries(d)) for (const [tag, [, cle, rang]] of Object.entries(clubs)) {
    const x = par[cle] ??= { n: 0 };
    x.n++;
    if (!x.exemple || rang < x.exemple.rang) x.exemple = carteDuCoach(d, saison, tag);
  }
  return par;
}
function relireLaVariete(C) {
  C.achat = projeterVoie(C.meta, C.voie);
  if (C.retour === 'fin') {
    if (C.exemples === undefined) chargerLesExemples(C);
    return;
  }
  C.exemples ??= exemplesDuClub(V.coachs);
  const cartable = coachsDuCartable();
  C.actuel = tirageDuDepart(C.meta, cartable);
  C.apres = C.achat.apres ? tirageDuDepart(C.achat.apres, cartable) : C.actuel;
}
/* Le nom et la position vivent dans la saison. Seule une recherche sur ces champs dépasse la page visible. */
function ouvrirLAlbum() {
  V.club.album = { ...albumDuCartable(), seg: 'joueurs', page: 0, vue: null, joueurs: new Map(), filtres: {} };
  chargerLaPageDeLAlbum();
}
// Garder le champ et le clavier en place pendant la saisie, même si une saison arrive en plein mot.
function actualiserAlbum() {
  const filtre = plan.querySelector('.ab-filtres');
  if (!filtre || V.club.album.detail) return rendre();
  const suite = document.createElement('template');
  suite.innerHTML = sceneClub(V.club, V);
  const neuf = suite.content;
  filtre.nextElementSibling.replaceWith(neuf.querySelector('.ab-filtres').nextElementSibling);
  const colonnes = plan.querySelector('.ab-album .rn-cote');
  if (colonnes) {
    colonnes.querySelector('.ab-fiche')?.parentElement.remove();
    const fiche = neuf.querySelector('.ab-fiche');
    if (fiche) colonnes.append(fiche.parentElement);
  }
  plan.querySelector('.rn-bas').replaceWith(neuf.querySelector('.rn-bas'));
}
async function chargerLaPageDeLAlbum() {
  const A = V.club && V.club.album;
  if (!A || A.seg === 'coachs') return;
  const recherche = A.filtres.nom || A.filtres.position;
  const liste = recherche ? listeDeLAlbum(A, true) : listeDeLAlbum(A).slice(A.page * tuilesDe(V), (A.page + 1) * tuilesDe(V));
  const ici = liste.filter(x => !A.joueurs.has(x.k));
  if (!ici.length) return;
  const saisons = [...new Set(ici.map(x => x.saison))], requete = {};
  A.requete = requete;
  for (let i = 0; i < saisons.length && V.club?.album === A && A.requete === requete; i += LOT) {
    await Promise.allSettled(saisons.slice(i, i + LOT).map(async s => {
      if (!SHARDS.has(s) && state.index.seasons.includes(s)) SHARDS.set(s, await getShard(s));
      const index = new Map((shardCharge(s)?.players || []).map(p => [getPlayerKey(p), p]));
      for (const x of ici) if (x.saison === s) A.joueurs.set(x.k, index.get(x.k) || null);
    }));
  }
  if (A.requete !== requete) return;
  A.requete = null;
  if (V.club?.album === A && V.ecran === 'club' && V.club.page === 'album') actualiserAlbum();
}
function relireLeClub() {
  const meta = lireMeta();
  Object.assign(V.club, { meta, rang: rangDePrestige(meta), nom: nomDuClub(), remplace: null });
  if (V.club.page === 'variete') relireLaVariete(V.club);
}
function fermerLeClub() {
  const m = lireMeta(), depart = V.club.retour === 'depart';
  V.club = null;
  V.ecran = depart ? 'depart' : null;
  if (depart) relireLeDepart(m);
  else relireLaFin(m);
}
function relireLaFin(m) { V.medailles = m.ecussons || 0; V.approche = prochaineMarche(m); }
async function commencer() {
  if (V.ecran !== 'depart') return;
  // Une rotation pendant le chargement ne doit pas rouvrir les choix ni permettre un deuxième départ.
  const depart = V, { graine, numero, cran, controle, piece, saison, posee } = V, c = V.loto[V.coach];
  const coach = { id: c.id, n: c.n, saison: c.saison, tag: c.tag, cle: c.cle, rang: c.rang, maitrise: c.maitrise };
  V.ecran = 'chargement';
  montrer(sceneAttente('On ouvre les vestiaires…'));
  if (!(await charger('On ouvre les vestiaires…')) || V !== depart) return;
  S = creerLaRun(donnees(), { graine, numero, exigence: cran, cartable: joueursDuCartable(), depart: true, controle, piece, coach, cartes: true, saison, posee });
  poserClubLu(() => (S ? { team: S.toi } : null));
  coachAuCartable(c, numero);
  const m = lireMeta();
  delete m.tirageDuDepart?.[cle];
  ecrireMeta({ ...m, runs: numero, cran, nouvelle: null });
  V = {};
  garder();
  rendre();
}

/* ---------- la scène du moment ---------- */
let originesDemandees = false, originesLues = false;
function rendre() {
  // QUI LA PORTE (V36, tranche 4) : les cartes du bureau comptent tes Européens et tes vétérans ; leurs origines se chargent une fois, puis la scène se redessine.
  if (S && S.R.cartes && !originesDemandees) { originesDemandees = true; chargerOrigines().then(() => { originesLues = true; if (S) rendre(); }); }
  V.largeur = largeurDe();
  V.hauteur = hauteurDe();
  if (V.ecran === 'solde' && V.solde) return montrer(sceneSolde(V.solde));
  if (V.ecran === 'club' && V.club) return montrer(sceneClub(V.club, V), { page: `club:${V.club.page}:${V.club.album ? `${V.club.album.seg}:${V.club.album.page}` : ''}` });
  if (!S) return V.ecran === 'depart' ? montrer(sceneDepart(V), { page: 'depart' }) : montrer(sceneAttente('Un instant…'));
  const R = S.R;
  if (R.cartes) V.J = relireLaCollection(jeuDuCartable()) || collectionNeuve();
  // Alignement › Cartes montre le deck de ce soir, dès que les origines (lues par des cartes) sont là.
  V.plan = R.cartes && V.onglet === 'alignement' && V.segA === 'paquet' && R.soir && R.phase === 'bureau' && originesLues ? matchDuSoir() : null;
  // Le carnet (V34, tranche 4) : les invites vues, au méta du Rogue, d'une run à l'autre.
  V.carnet = lireMeta().carnet || [];
  ouvrirCeQuiSort();
  const dessous = () => {
    if (V.ouverture) return [sceneOuverture(S, V), 'ouverture'];
    if (V.ecran === 'direct') return [sceneAttente('Le match se joue…')];
    if (V.ecran === 'etal') return [sceneEtal(S), 'etal'];
    if (V.ecran === 'don') return [sceneDon(S, V), 'don'];
    if (V.ecran === 'histoire') return [sceneHistoire(S, V), 'histoire'];
    if (V.ecran === 'plan') return [scenePlan(S, V, matchDuSoir()), 'plan'];
    if (V.ecran === 'finir') return [sceneFinir(S), 'finir'];
    if (V.ecran === 'club-vu') return [sceneClubVu(S, V), `club-vu:${V.clubVu}`];
    if (V.ecran === 'match-vu') return [sceneMatchVu(S, V), `match-vu:${V.matchVu}`];
    switch (R.phase) {
      case 'repechage': return [sceneRepechage(S, V), `repechage:${R.rep.tour}:${R.rep.k}:${V.duo ? 'duo' : V.effectif ? 'effectif' : V.page || 0}`];
      // Le bureau : son onglet, et à « Ce soir » sa vue (le quart tant qu'il n'est pas lu). Un soir neuf repart du haut.
      case 'bureau': case 'series': { const quart = !R.series && (!R.quart.lu || V.vue === 'quart'), ceSoir = !V.onglet || V.onglet === 'bureau';
        return [sceneBureau(S, V), `${V.onglet || 'bureau'}:${ceSoir ? `${R.matchs.length}:${quart ? 'quart' : V.vue || ''}` : ''}:${V.segA || ''}:${V.chiffres ? 'chiffres' : ''}:${V.segL || ''}:${V.segC || ''}:${V.part || ''}`]; }
      case 'ballottage': return [sceneBallottage(S, V), 'ballottage'];
      case 'feuille': return [sceneDuSoir(S, V), `serie:${V.vue || ''}`];
      case 'resultat': return [sceneResultat(S, V), `resultat:${R.matchs.length}`];
      case 'piece': return [scenePieceGagnee(S, V), 'piece'];
      case 'portes': {
        const choix = choixDeSignature(S, V);
        V.arrivant = choix.choisi?.p;
        if (V.arrivant) {
          V.joueur = getPlayerKey(V.arrivant);
          V.groupe = choix.groupe;
          V.departs ??= {};
          // Un départ proposé dépend de l'offre. On le retient quand le gérant le touche ou passe à la confirmation.
          if (V.ecran === 'echange') V.departs[V.groupe] = choix.depart.cle;
        }
        return [sceneSignature(S, V, choix), V.ecran === 'echange' ? 'echange' : `portes:${R.portes.tour}`];
      }
      case 'bilan': return [sceneBilan(S)];
      case 'marche': return [sceneMarche(S, V), 'marche'];
      default: return [sceneFin(S, V)];
    }
  };
  const [html, page] = dessous();
  montrer(V.pause ? html + scenePause(S, V) : html, { page });
  // Ce que le dernier geste du rituel fait bouger ne bouge qu'une fois : une scène refaite ne le rejoue pas.
  if (V.ouverture) V.ouverture.anime = null;
}
/*
 * CE QUI SORT SE RÉVÈLE (js/ouverture.js ; JP, 12 déc. 2026) : quand la run tend du neuf — une pochette de joueurs, trois
 * portes (ou leur relance), la pièce d'un rival ou d'une élite, le marché du quart —, la scène s'ouvre d'abord sur le rituel.
 * `revele` : la clé de ce qui a déjà été révélé ; une run rouverte la prend telle quelle, et montre ce qui est sorti. Sous
 * `prefers-reduced-motion`, pas de rituel : les cartes sont là, dans la scène qui les tend.
 */
let revele = null;
const aReveler = S => { const R = S.R; return R.phase === 'portes' && R.portes ? `portes:${R.portes.cle}:${R.portes.tour}` : R.phase === 'piece' && R.apres ? `piece:${R.matchs.length}` : R.phase === 'marche' && R.marche ? `marche:${R.marche.ronde != null ? `r${R.marche.ronde}` : R.quart.n}` : null; };
function ouvrirCeQuiSort() {
  const k = aReveler(S);
  if (k === revele) return;
  revele = k;
  const n = k ? ceQuiSort(S, { ouverture: {} }).cartes.length : 0;
  if (n && !mouvementReduit()) V.ouverture = ouvertureNeuve(n, false);
}
/* Un geste du rituel : l'état change dans la vue, la scène se refait, puis le jus se pose sur elle. */
function ouvrirUnPeu(a, v) {
  if (!V.ouverture) return;
  const r = gesteDOuverture(V.ouverture, a, v, ceQuiSort(S, V).cartes.length);
  rendre();
  jusDeLOuverture(r, plan);
  return false;
}
/* Entrer dans la phase où la run en est : ce que sa scène demande (le soir à préparer, la fin). */
function entrer(vue = {}) {
  const R = S.R;
  clearTimeout(minuterie);
  V = vue;
  if (R.soir && (R.phase === 'bureau' || R.phase === 'feuille')) preparerLeSoir();
  if (R.phase === 'fin') finDeLaRun();
  rendre();
}
/*
 * CE QUE « CE SOIR » DEMANDE À L'ÉCRAN : un soir de duel, leur intention et ce qu'elle te coûte ; et ta chance, tant qu'elle
 * n'est pas écrite dans le soir. Refait quand la sorte du soir change (une affiche posée, l'enjeu mis) : ta chance, elle, ne
 * se recompte pas.
 */
function preparerLeSoir() {
  const c = S.R.soir;
  lireLeurJeu();
  if (!c.chance) compterLaChance();
  if (S.R.cartes) preparerLesNiveaux(c);
}
function lireLeurJeu() {
  const c = S.R.soir;
  V.intention = V.leurJeu = null;
  if (c && enDuel(c)) {
    const adv = S.clubs.find(x => x.s === c.s && x.t === c.t).team;
    V.intention = intentionCeSoir(S);
    V.leurJeu = avecHasardIsole('run-leur-jeu', () => leurJeuEnStats(S.toi, adv, V.intention));
  }
}
/*
 * L'ÉCHELLE DE CHAQUE SAISON DES DEUX CLUBS (js/niveaux.js), poste par poste, bâtie pendant qu'on lit Ce soir, une à la fois : le match à cartes la lit
 * au premier sifflet, et celle de l'adversaire est neuve chaque soir ; la bâtir sous le toucher figeait « Au match » (25 déc. 2026).
 */
async function preparerLesNiveaux(c) {
  const seance = S, clubs = [S.toi, S.clubs.find(x => x.s === c.s && x.t === c.t).team], parSaison = new Map();
  for (const p of clubs.flatMap(T => Object.values(T.roster))) if (p) parSaison.set(`${p.s}:${groupeDuJoueur(p)}`, p);
  for (const p of parSaison.values()) {
    await pause(20);
    if (S !== seance || S.R.soir !== c) return;
    axes20(p, joueursDeLaSaison(p.s));
  }
}
/* Refaire la scène sans la changer sous un doigt posé : un bouton remplacé entre l'appui et le lever perd son toucher. */
const refaireQuandLibre = () => { if (doigtPose) aRefaire = true; else rendre(); };
/* Le doigt levé, où qu'il se lève (une souris relâchée hors de la scène compte aussi). */
const doigtLeve = () => { doigtPose = false; glisse = null; if (aRefaire) { aRefaire = false; setTimeout(() => { if (plan && S) rendre(); }, 0); } };
/*
 * TA CHANCE CE SOIR, comptée une fois (JP, 7 déc. 2026 : *elle reste fixe*) : par tranches, sans figer l'écran, puis écrite
 * dans le soir (`ecrireLaChance`), donc dans la sauvegarde ; « Au match » s'allume à ce moment-là. Le compte attend pendant
 * qu'autre chose que le soir est en jeu (une pochette ouverte, le ballottage), et s'arrête si le soir n'est plus le même ou si la run est finie.
 */
async function compterLaChance() {
  const seance = S, c = S.R.soir, debut = performance.now(), ici = () => S === seance && S.R.soir === c && S.R.phase !== 'fin';
  if (enCompte === c) return;
  enCompte = c;
  let v = 0, n = 0;
  for (let k = 0; k < TRANCHES;) {
    await pause(20);
    if (!ici()) { if (enCompte === c) enCompte = null; return; }
    if (S.R.phase !== 'bureau' && S.R.phase !== 'feuille') continue;
    const r = chanceCeSoir(S, { n: TRANCHE, tranche: k++ });
    v += r.v; n += r.n;
  }
  await pause(Math.max(0, PLANCHER - (performance.now() - debut)));
  if (enCompte === c) enCompte = null;
  if (!ici()) return;
  ecrireLaChance(S, { v, n });
  garder();
  if (V.ecran !== 'direct') refaireQuandLibre();
}

/* ---------- le match, au direct ---------- */
/*
 * LE MATCH SE SUIT AU DIRECT DU JEU (JP, 25 nov. 2026 : *je m'ennuie de l'ancien moteur de match, avec stats super
 * détaillées* ; js/direct.js, le même qu'aux séries du 82-0) : l'horloge, le fil du commentateur, chaque tir sur la glace,
 * les statistiques du match à la pause, « Passer à la fin ». Il est joué et compté AVANT d'être regardé (un match lancé est
 * joué) : le direct rejoue sa feuille, et quitter pendant qu'on le regarde reprend à son résultat, qui est son sommaire. Un
 * soir ordinaire, « Passer à la fin » ferme le direct sur ce résultat (V34 : trois touchers) ; un gros match marque ses deux
 * entractes et ne se quitte pas en route. Sous `prefers-reduced-motion`, on va droit au sommaire.
 */
/* Au bandeau du direct, à 390 px : le sigle du club (« ANA »), et sous lui son nom court avec sa saison (« Ducks 2001-02 »). */
const CTX_DU_DIRECT = { esc, teamLabel: t => (t.isPlayer ? teamLabel(t) : teamShort(t)), teamShort, tagCourt: t => (t.isPlayer ? tagCourt(t) : t.tag), logo: getTeamLogoHtml, band: getTeamBand, mug: headshotHtml,
  fiche: (p, t, html) => nomQuiOuvre(p, html) };
/* Les buts du match en reprise (js/reprises.js), tournés à part pendant qu'il se regarde. Sans le module (hors ligne), le direct s'en passe. */
const lesReprises = (feuille, A, B) => {
  const module = import('./reprises.js').then(m => m.preparerLesReprises({ feuille, A, B, shard: getShard, tagCourt: CTX_DU_DIRECT.tagCourt,
    ctx: { ...CTX_DU_DIRECT, saisons: state.index.seasons, ecusson: ecussonDe, dessinDuClub } })).catch(() => null);
  return { montrer: async b => (await module)?.montrer(b), fermer: () => module.then(m => m?.fermer()) };
};
function lancerLeMatch() {
  const R = S.R, seance = S;
  // Ce que le bandeau du direct dit de ce soir se lit avant que le match compte : le rang et la série d'avant.
  const affiche = afficheDuDirect(S), res = jouerLeMatch(S);
  conclure(S, res);
  // Les galons du soir se gravent tout de suite : une run quittée ne les perd pas.
  graverAuCartable(S.R.galons, S.R.graine);
  garder();
  const M = dernierMatch(S), calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calme) return apresLeMatch(res);
  V = { ecran: 'direct', intention: V.intention };
  rendre();
  diffuserMatch({ feuille: M.f, A: M.A, B: M.B, ...affiche, graine: `direct:${R.graine}:${R.matchs.length}`, avant: M.avant, ctx: CTX_DU_DIRECT, reprises: lesReprises(M.f, M.A, M.B), tireurs: true, aSurveiller: duelsDuSoirHtml(M),
    pauses: res.duel ? [20, 40] : null, sansSortie: res.duel, passeFerme: !res.duel, onTermine: () => { if (S === seance) apresLeMatch(res); } });
  envoi(M.A, M.B);
}
/* Le coup d'envoi du soir : les deux clubs dans l'ordre du bandeau du direct. */
const envoi = (...clubs) => coupDEnvoi(clubs.map(T => ({ vif: T.isPlayer ? couleurVive(T.tag, T) : getTeamBand(T.tag, T).bg, ecusson: getTeamLogoHtml(T.tag, 120, T) })));
function apresLeMatch(res) {
  clearTimeout(minuterie);
  jouerSon(res.gagne ? 'recompense' : 'arriere');
  entrer({ cibleDuSoir: V.intention?.cible });
  if (res.gagne && res.duel) pic(plan);
}

/* ---------- le match à cartes ---------- */
/*
 * « AU MATCH » AUX CARTES (docs/refonte-v49-petit-deck.md ; JP, 30 déc. 2026) : ton deck d'abord (`V.ecran` « plan »), une idée et six cartes, que tu
 * gardes ou que tu changes ; puis « Jouer le match ». Comme au match ordinaire, il est joué et compté AVANT d'être regardé :
 * le direct montre tes cartes partir à leur seconde, et le quitter reprend à son résultat. Le deck reste d'un match à l'autre.
 * `prets` : le match de ce soir, préparé pour lire le deck sans rien jouer ; il se refait quand l'alignement ou le deck bouge.
 */
let modeDuMatch = 'jouer', prets = null;
function matchDuSoir() {
  const cle = JSON.stringify(figer(S));
  if (!prets || prets.cle !== cle) prets = { cle, M: preparerAuxCartes(S) };
  return prets.M;
}
const gestesDeck = gestesDuDeck(() => V, matchDuSoir, () => S.R, () => { jouerSon('valide'); garder(); });
/* Le pays et la carrière des joueurs (V35) sont lus par des cartes : chargés avant de montrer le deck. */
function ouvrirLePlan() {
  const seance = S;
  chargerOrigines().then(() => { if (S !== seance || V.ecran === 'direct') return; V = { ecran: 'plan', intention: V.intention }; rendre(); });
}
function lancerAuxCartes() {
  const R = S.R, seance = S, affiche = afficheDuDirect(S), M = matchACartes(S), res = resDuMatchACartes(S, M), graine = `direct:${R.graine}:cartes:${R.matchs.length}`;
  prets = null;
  conclure(S, res);
  graverAuCartable(S.R.galons, S.R.graine);
  garder();
  V = { ecran: 'direct', intention: V.intention };
  rendre();
  const deck = suivreLeDeck(M, { mug: headshotHtml, vif: c => couleurVive(M[c].T.tag, M[c].T) });
  diffuserMatch({ feuille: M.journal, A: M.A.T, B: M.B.T, ...affiche, graine, ctx: CTX_DU_DIRECT, reprises: lesReprises(M.journal, M.A.T, M.B.T), sansSortie: res.duel, passeFerme: !res.duel,
    onTermine: () => { if (S === seance) apresLeMatch(res); },
    moteur: { carton: () => cartonDeFin(S.R.apres, M, S.R.apres && S.R.apres.sorte === 'serie' && S.R.series ? S.R.series.moi : null), lignes: deck.lignes, surTemps: deck.surTemps, jeu: t => lectureDuJeu(M, t), humain: M.humain } });
  envoi(M.A.T, M.B.T);
}

/* ---------- finir la saison ---------- */
/*
 * FINIR LA SAISON (JP, 22 déc. 2026, sur carte : *comme « Simuler » chaque soir*) : les séries hors d'atteinte, chaque soir
 * qui reste se joue comme si on touchait le bouton qui ne prend rien (js/run.js `pasDuSaut`), un pas à la fois pour que
 * l'écran respire ; la run est gardée après chaque match, ses galons gravés, et la fin se montre. Quitter en route reprend
 * au soir où le saut en était.
 */
async function finirEnSautant() {
  const seance = S, n0 = S.R.matchs.length;
  if (S.R.phase !== 'bureau' || !seriesPerdues(S)) return;
  V = { ecran: 'saut' };
  montrer(sceneAttente('On finit la saison…'));
  if (S.R.cartes) await chargerOrigines();
  for (let garde = 0; garde < 4000 && S === seance; garde++) {
    const avant = S.R.matchs.length;
    if (!pasDuSaut(S)) break;
    if (S.R.matchs.length !== avant) { graverAuCartable(S.R.galons, S.R.graine); garder(); montrer(sceneAttente(`On finit la saison… ${S.R.matchs.length - n0} match${S.R.matchs.length - n0 > 1 ? 's' : ''} joué${S.R.matchs.length - n0 > 1 ? 's' : ''}`)); await pause(0); }
  }
  if (S !== seance) return;
  garder();
  jouerSon('arriere');
  entrer();
}

/* ---------- la fiche d'un joueur ---------- */
/*
 * UN NOM OUVRE SA FICHE (JP, 25 nov. 2026) : celle du jeu, par-dessus la scène — et par-dessus le direct, dont les noms
 * vivent hors de la scène (un écouteur sur la page les entend, le temps que le Rogue est ouvert).
 */
function ouvrirLaFiche(cle) {
  const f = S && ficheDuJoueur(S, cle);
  if (!f) return;
  const lignes = V.onglet === 'alignement' && (V.segA || 'lignes') === 'lignes';
  if (lignes) lireLOrdre();
  const v = lignes && V.vise == null && voisinsDe(S, V, cle), vers = x => ({ nom: x.nom, ouvrir: () => { ouvrirLaFiche(x.cle); suivreLaFiche(x.cle); } });
  showPlayerModal(f.p, { passif: '', ...f.opts, voisins: v ? { ...v, avant: vers(v.avant), apres: vers(v.apres) } : null });
}
/* L'ordre des joueurs à l'écran, l'Effectif trié compris ; le détail du téléphone, qui cache la liste, garde le dernier lu. */
function lireLOrdre() {
  const vus = [...plan.querySelectorAll('.rn-vers-fiche')].map(b => b.dataset.v);
  if (vus.length) V.ordre = vus;
}
/* Sous la fiche, l'Alignement suit : la fermer ramène au joueur qu'on vient de lire. Un joueur tenu reste tenu. */
function suivreLaFiche(cle) {
  if (V.tenu != null) return;
  Object.assign(V, { observe: cle, bouge: null, recaler: true });
  rendre();
}
const nomDuDirect = e => { const b = e.target.closest('#liveModal [data-a="fiche"]'); if (b) geste('fiche', b.dataset.v); };

/* ---------- les histoires, la fin ---------- */
/* Ce que la scène d'une histoire montre : sa voix, sa réplique qui nomme, le fait sous elle, ses deux réponses en cartes de jeu. */
function histoireVue(h) {
  if (!h) return null;
  const sc = sceneDe(h.cle, h.f), qui = nomCourt(h.joueur.n);
  const lignes = o => motsDe(o, { qui }).slice(0, 3).map(m => `<span class="${m.bon ? 'rn-vert' : m.bon === false ? 'rn-rg' : 'rn-gris'}">${esc(m.txt)}</span>`).join('<br>') || '<span class="rn-gris">Rien ne change</span>';
  return { h, voix: sc.de.nom, dit: `« ${esc(sc.mot)} »`, joueur: h.joueur, fait: esc(sc.fait),
    options: h.H.options.map(o => ({ cle: o.cle, lignes: lignes(o), nom: esc(nomDOption(o, h.joueur)),
      carte: carteHtml({ cle: o.cle, illustration: o.pari ? 'pari' : 'strategie', niveau: o.niveau || 0, genreCarte: o.pari ? 'synergie' : 'defense', ico: o.pari ? '🎲' : h.H.ico, nomHtml: esc(nomDOption(o, h.joueur)), typeHtml: o.pari ? 'Pari' : 'Réponse', lecture: true, statique: true }) })) };
}
/* La run finie : ses médailles versées une fois (js/rogue.js `payerEcussons`), son joueur de la saison, ses cartes au cartable. */
function finDeLaRun() {
  const R = S.R, F = R.fin;
  payerEcussons(R.graine, 'run', F.medailles, { bilan: { ronde: F.rondes, coupe: F.coupe, series: !!R.series, finale: F.rondes >= 3, exigence: reglesDe(R).exigence, pts: F.pts } });
  relireLaFin(lireMeta());
  const meneur = effectifDe(S).filter(p => p.p !== 'G').map(p => [p, R.stats[getPlayerKey(p)] || [0, 0, 0]]).sort((a, b) => (b[1][1] + b[1][2]) - (a[1][1] + a[1][2]))[0];
  V.etoile = meneur && meneur[1][0] ? { p: meneur[0], mot: `${meneur[1][1]} but${meneur[1][1] > 1 ? 's' : ''}, ${meneur[1][1] + meneur[1][2]} point${(meneur[1][1] + meneur[1][2]) > 1 ? 's' : ''} en ${meneur[1][0]} match${meneur[1][0] > 1 ? 's' : ''}` } : null;
  // Ce que la run vient d'acheter (l'audit des modes, 19 déc. 2026) : les joueurs neufs au cartable, la marche du Contrôle que tes médailles approchent.
  const avant = joueursDuCartable().length;
  ajouterAuCartable(effectifDe(S).map(x => ({ cle: getPlayerKey(x), rar: 'commune' })), { doublons: false });
  V.neufs = joueursDuCartable().length - avant;
  graverAuCartable(R.galons, R.graine);
  garder();
}

/* ---------- les gestes ---------- */
const joueurDe = cle => effectifDe(S).find(p => getPlayerKey(p) === cle) || null;
const suivre = () => { garder(); entrer(); return false; };
/* Une seule table pour les gestes accessibles avant la run et à son retour. */
function changerLeClub(resultat, achat = false) {
  if (!resultat.ok) { jouerSon('refus'); return; }
  jouerSon('valide');
  if (achat) notable();
  relireLeClub();
  // Le prix change sous le bouton : Entrée doit revenir à la ligne, sans acheter la marche suivante.
  if (['controle', 'variete', 'club'].includes(V.club.page)) document.activeElement?.blur();
}
function essayerAuClub(rayon, cle) {
  const C = V.club;
  C.rayon = rayon;
  C.stockage = false;
  if (cle) C.tenue[rayon] = cle;
}
function porterAuClub(v) {
  const [club, palette] = v.split(':');
  const r = prendreAuClub({ ...(club ? { club } : {}), ...(palette ? { palette } : {}) });
  V.club.stockage = r.stockage;
  if (r.ok) { poserLeClub(); applyTeamColors('YOU'); }
  changerLeClub(r, r.prix > 0);
}
const ENTRE_LES_RUNS = {
  'prendre-coach': () => { commencer(); return false; },
  'choisir-coach': v => { if (V.loto[v] && +v !== V.coach) retenirEntraineur(+v); },
  'piece-depart': v => { if (V.offertes.includes(v)) V.piece = v; },
  saison: v => { V.saison = v === 'aucune' ? null : v; },
  posee: v => { V.posee = v === 'aucune' ? null : v; },
  quitter: () => { fermer(); return false; },
  reessayer: () => { if (reessai) { montrer(sceneAttente('On réessaie…')); reessai(); } return false; },
  cran: v => { if (+v >= 0 && +v <= V.cranMax) V.cran = +v; },
  club: () => { versLeClub(S ? 'fin' : 'depart'); },
  'fermer-club': fermerLeClub,
  page: v => {
    Object.assign(V.club, { page: v, remplace: null });
    if (v === 'album') ouvrirLAlbum();
    if (v === 'variete') relireLaVariete(V.club);
  },
  'voir-atout': v => { Object.assign(V.club, { atout: v, remplace: null }); },
  'voir-palmares': v => { V.club.palmares = v; },
  'choisir-sortie': v => { V.club.remplace = v || ''; },
  'choisir-entree': v => { V.club.atout = v; },
  'fermer-remplacement': () => { V.club.remplace = null; },
  'remplacer-atout': () => { if (V.club.remplace) changerLeClub(activerUneAmelioration(V.club.atout, V.club.remplace)); },
  'activer-atout': v => changerLeClub(activerUneAmelioration(v)),
  'prendre-atout': v => changerLeClub(acheterUneAmelioration(v), true),
  verrou: v => changerLeClub(verrouillerUneCarte(v)),
  'album-seg': v => { Object.assign(V.club.album, { seg: v, page: 0, vue: null, detail: false, filtres: {} }); chargerLaPageDeLAlbum(); },
  'album-page': v => { const A = V.club.album; A.page = Math.max(0, Math.min(Math.ceil(listeDeLAlbum(A).length / tuilesDe(V)) - 1, A.page + Number(v))); A.vue = null; A.detail = false; chargerLaPageDeLAlbum(); },
  'voir-carte': v => { Object.assign(V.club.album, { vue: v, detail: true }); },
  'fermer-album': () => { V.club.album.detail = false; },
  'voir-voie': v => { V.club.voie = v; relireLaVariete(V.club); },
  'revoir-coachs': () => { chargerLesExemples(V.club); },
  'ouvrir-voie': v => changerLeClub(ouvrirUneVoie(v), true),
  rayon: v => essayerAuClub(v),
  'voir-objet': v => essayerAuClub('club', v),
  'essayer-couleurs': v => essayerAuClub('palette', v),
  'page-couleurs': v => { V.club.debutCouleurs = Number(v); V.club.rayon = 'palette'; },
  'prendre-objet': porterAuClub,
  'solde-depart': () => { const retour = V.apresLeSolde; soldeVu(); V.ecran = retour === 'fin' ? null : 'depart'; },
  'solde-club': () => { const retour = V.apresLeSolde || 'depart'; soldeVu(); versLeClub(retour); },
  'run-neuve': () => { oublier(); versLeDepart(); return false; },
};
const GESTES = {
  // Refaire le tirage : garder la règle de saison et la carte de la run, retirer seulement le club imposé.
  retirer: () => {
    if (!peutRetirer(S)) return;
    const R = S.R;
    S = creerLaRun(donnees(), { graine: R.graine, numero: R.numero, exigence: R.regles.exigence, cartable: joueursDuCartable(), depart: true, controle: { ...R.regles.controle, retire: true }, piece: R.banc[1], coach: R.coach, cartes: !!R.cartes, saison: R.regles.saison || null, posee: R.regles.posee || null });
    V = {}; garder(); jouerSon('valide');
  },
  // la pause
  pause: () => { V.pause = true; },
  reprendre: () => { V.pause = false; },
  // Le carnet, à la pause ; « Compris » range une invite au carnet, et ce soir n'en montre pas d'autre.
  carnet: v => { V.pause = v ? 'carnet' : true; },
  compris: v => { const m = lireMeta(); ecrireMeta({ ...m, carnet: [...new Set([...(m.carnet || []), v])] }); if (S.R.phase === 'bureau') V.compris = S.R.matchs.length; jouerSon('tap'); },
  menu: () => { garder(); fermer(); return false; },
  abandonner: () => {
    if (!V.sur) { V.sur = true; return; }
    clearTimeout(minuterie);
    if (S.R.phase !== 'fin') finir(S, 'quitte');
    return suivre();
  },
  // Une pièce offerte : au départ, d'un rival, d'une élite ou au marché, où on peut la lâcher.
  'voir-piece': v => {
    const marche = S.R.phase === 'marche';
    V.piece = marche && V.piece === v ? null : v;
    if (marche) { V.recaler = true; V.bancMarche = false; }
  },
  'piece-sort': v => {
    V.sort = V.sort === v ? null : v;
    if (S.R.phase === 'marche') { V.recaler = true; V.bancMarche = false; }
  },
  'prendre-piece': () => {
    const o = S.R.apres.offertes, cle = o.includes(V.piece) ? V.piece : o[0];
    if (!prendreLaPiece(S, cle, V.sort || null)) { jouerSon('refus'); return; }
    jouerSon('recompense');
    pieceReglee(S);
    return suivre();
  },
  'piece-passee': () => { pieceReglee(S); return suivre(); },
  // le repêchage
  'voir-joueur': v => { if (V.joueur !== v) { V.geste = false; V.recaler = true; } V.joueur = v; },
  comparer: v => {
    const autre = vestiaireDuRepechage(S).find(x => x.tient && getPlayerKey(x.p) !== v);
    if (autre) Object.assign(V, { joueur: v, duo: [v, getPlayerKey(autre.p)], pageDuo: 0 });
  },
  'face-au-choix': v => { V.duo = V.duo.map(k => k === V.joueur ? k : v); },
  'autres-noms': v => { V.pageDuo = Number(v); },
  'mon-effectif': v => { V.effectif = true; V.joueur = v; },
  'fermer-tour': () => { V.duo = null; V.effectif = false; },
  'page-porte': v => { Object.assign(V, { page: Number(v), joueur: null, geste: false, recaler: true }); },
  'relancer-roulette': () => { if (relancerLaRoulette(S)) { jouerSon('donne'); Object.assign(V, { page: 0, joueur: null }); garder(); } else jouerSon('refus'); },
  repecher: v => {
    const x = vestiaireDuRepechage(S).find(y => getPlayerKey(y.p) === v);
    if (!x || !repecher(S, x.p)) { jouerSon('refus'); return; }
    jouerSon('valide'); notable();
    return suivre();
  },
  // le bureau : ses onglets, et à Ce soir ses vues (le quart, « Les deux clubs ») ; quitter la vue du quart, c'est l'avoir lu
  onglet: v => { Object.assign(V, { onglet: v, vue: null, carte: null, ficheBanc: false, detailBureau: false, tenu: null, vise: null, refus: null, bouge: null, ecran: null, histoire: null, ranger: false }); },
  vue: v => { if (S.R.quart && !S.R.quart.lu) { lireLeQuart(S); garder(); } V.vue = v || null; },
  'seg-a': v => { Object.assign(V, { segA: v, carte: null, ficheBanc: false, detailBureau: false, ranger: false }); },
  'piece-du-plan': v => { V.piecePlan = v; V.ficheBanc = V.largeur === 'etroit'; },
  'fermer-plan': () => {
    V.ficheBanc = false;
    if (V.detailBureau) { V.segA = 'lignes'; V.retourBureau = `[data-a=apport][data-v="${V.piecePlan}"]`; }
  },
  chiffres: v => { V.chiffres = v === 'tout'; V.ranger = V.detailBureau = false; },
  'sequence-ouvrir': () => { const cle = Object.keys(SEQUENCES).find(k => sequencesPour(S, k).length); V.vu = cle ? { k: 'sequence', cle } : null; },
  'tri-effectif': v => {
    const i = Number(v);
    V.sensEffectif = V.triEffectif === i ? -V.sensEffectif : i < 2 ? 1 : -1;
    V.triEffectif = i;
    V.recaler = V.tenu != null;
    V.ranger = false;
  },
  examiner: v => {
    const p = S.roster[v];
    if (!p) return;
    if (V.detailBureau) V.retourBureau = 'liste';
    Object.assign(V, { observe: getPlayerKey(p), tenu: effectifDe(S).includes(p) ? Number(v) : null, vise: null, refus: null, bouge: null, ranger: false, detailBureau: false, recaler: true });
  },
  apport: v => { Object.assign(V, { segA: 'banc', piecePlan: v, ficheBanc: V.largeur === 'etroit', detailBureau: V.largeur === 'etroit' }); },
  'vers-paquet': () => { Object.assign(V, { onglet: 'alignement', segA: 'paquet', vue: null, carte: null }); },
  'detail-bureau': () => { lireLOrdre(); V.detailBureau = true; V.recaler = true; },
  // Le détail passe au joueur d'à côté ; si on en tenait un, c'est lui qu'on tient.
  voisin: v => {
    const [sens, ...k] = v.split(' '), cle = k.join(' '), i = Object.keys(S.roster).find(n => S.roster[n] && getPlayerKey(S.roster[n]) === cle);
    if (i == null) return;
    Object.assign(V, { observe: cle, tenu: V.tenu != null && effectifDe(S).includes(S.roster[i]) ? Number(i) : null, refus: null, bouge: null, ranger: false, recaler: true });
    rendre();
    entrerEnScene(plan, Number(sens));
    return false;
  },
  'fermer-detail': () => { V.detailBureau = false; V.retourBureau = 'liste'; },
  'seg-l': v => { V.segL = v; V.detailBureau = false; },
  'comparer-club': v => { V.adversaire = Number(v); V.detailBureau = false; V.recaler = true; },
  'tri-clubs': v => { V.inverseClubs = v !== 'pts' && V.triClubs === v && !V.inverseClubs; V.triClubs = v; },
  'seg-c': v => { V.segC = v; },
  'seg-p': v => { V.part = v; },
  'seg-r': v => { V.segR = v; },
  tri: v => { V.tri = v; },
  'tri-l': v => { V.triL = v; },
  'tri-g': v => { V.triG = v; },
  // La page d'un club de la ligue ; le tien, c'est l'onglet Mon club.
  'club-vu': v => { if (Number(v) > 0) { V.ecran = 'club-vu'; V.clubVu = Number(v); } else GESTES.onglet('club'); },
  'fermer-club-vu': () => { V.ecran = null; V.retourBureau = `[data-a="club-vu"][data-v="${V.clubVu}"]`; },
  // Un match passé rouvert (JP, 25 nov. 2026 : la feuille de match, partout) : de Mon club et de la cédule ; sa vue ; « Retour ».
  'match-vu': v => { Object.assign(V, { ecran: 'match-vu', matchVu: Number(v), segM: 'sommaire', placesMatch: null, joueurFeuille: null }); },
  'seg-m': v => { V.segM = v; },
  'fermer-match-vu': () => {
    V.ecran = null;
    if (V.onglet === 'club' && largeurDe() !== 'large') V.segC = 'matchs';
    V.retourBureau = `[data-a="match-vu"][data-v="${V.matchVu}"]`;
  },
  fiche: v => { ouvrirLaFiche(v); return false; },
  'vers-banc': () => { Object.assign(V, { onglet: 'alignement', segA: 'banc', vue: null }); },
  'viser-lignes': v => {
    if (!S.roster[v] || S.roster[v] !== V.intention?.cible) return;
    GESTES['contrat-lignes'](v);
  },
  contrat: v => { V.contrat = v; V.detailBureau = false; V.recaler = true; },
  contrats: v => { V.contrats = v; V.detailBureau = false; V.recaler = true; },
  'contrat-lignes': v => {
    if (!S.roster[v]) return;
    GESTES.onglet('alignement'); GESTES['seg-a']('lignes'); GESTES.chiffres(''); GESTES.examiner(v);
  },
  // Tenir un joueur, puis en essayer d’autres sans quitter les lignes. Seul « Échanger » confirme.
  case: v => {
    const i = Number(v);
    if (V.tenu == null) return GESTES.examiner(v);
    Object.assign(V, { refus: null, bouge: null, carte: null, ranger: false, recaler: true, detailBureau: false });
    if (V.tenu === i) GESTES.lacher();
    else if (V.vise === i) V.vise = null;
    else if (siTenu(S, V.tenu, i)) V.vise = i;
    else { V.vise = null; V.refus = i; jouerSon('refus'); }
  },
  lacher: () => {
    if (V.detailBureau || V.tenu != null) V.retourBureau = 'liste';
    Object.assign(V, { tenu: null, vise: null, refus: null, detailBureau: false, recaler: true });
  },
  // « Ranger au mieux » refait toutes tes lignes : le premier toucher l'arme, le second le fait.
  ranger: () => {
    if (V.ranger) { jouerSon(rangerAuMieux(S) ? 'valide' : 'refus'); garder(); lireLeurJeu(); }
    V.ranger = !V.ranger; V.bouge = null; GESTES.lacher();
    V.retourBureau = null; V.recaler = !V.ranger;
  },
  echanger: () => {
    // L'échange bouge ces deux cases et rien d'autre : elles restent allumées, et « Défaire » les remet.
    if (V.tenu != null && V.vise != null && echangerDeuxCases(S, V.tenu, V.vise)) {
      jouerSon('valide'); garder(); lireLeurJeu(); V.bouge = [V.tenu, V.vise];
    } else jouerSon('refus');
    GESTES.lacher();
  },
  defaire: () => {
    if (V.bouge && echangerDeuxCases(S, ...V.bouge)) { jouerSon('tap'); garder(); lireLeurJeu(); }
    V.bouge = null; V.retourBureau = 'liste'; V.recaler = true;
  },
  etal: () => { V.ecran = 'etal'; },
  'fermer-etal': () => { V.ecran = null; },
  pochette: v => { ouvrirLaPochette(v); return false; },
  // Le pack gratuit, et un de tes joueurs contre un pack (JP, 1er janv. 2027).
  'pack-gratuit': () => { ouvrirLaPochette('j:gratuit'); return false; },
  'vers-don': () => { V.ecran = 'don'; V.don = null; },
  'fermer-don': () => { V.ecran = 'etal'; V.don = null; },
  'choisir-don': v => { V.don = V.don === v ? null : v; },
  donner: v => { const p = joueurDe(v); if (!p || !donnables(S).includes(p)) { jouerSon('refus'); return; } ouvrirLaPochette('j:echange', p); return false; },
  'ouvrir-histoire': () => { const h = histoireDuJour(S); if (h) { V.ecran = 'histoire'; V.histoire = histoireVue(h); } },
  'fermer-histoire': () => { V.ecran = null; V.histoire = null; },
  // Finir la saison (JP, 22 déc. 2026) : offert une fois les séries hors d'atteinte ; d'abord ce que le saut fera, puis le saut.
  'voir-finir': () => { if (S.R.phase === 'bureau' && seriesPerdues(S)) V.ecran = 'finir'; },
  'fermer-finir': () => { V.ecran = null; },
  'finir-saison': () => { finirEnSautant(); return false; },
  reponse: v => {
    const h = V.histoire.h, o = h.H.options[Number(v)], de = repondre(S, h, o.cle);
    garder();
    // La scène reste et dit ce que la réponse a changé, le dé s'il y en a un ; « Ce soir » repart (JP, 5 déc. 2026 : plus de minuterie).
    V.histoire = { ...V.histoire, prise: Number(v), de: de || null };
    jouerSon(de ? (de.gagne ? 'recompense' : 'arriere') : 'valide');
  },
  // le ballottage : de sa ligne rouge, ou de « Au match » — alors sa réponse lance le match
  ballottage: () => { if (ouvrirLeBallottage(S)) return suivre(); },
  reclamer: v => {
    const p = offresVues(S).find(x => getPlayerKey(x) === v) || null, suite = reclamer(S, p);
    jouerSon(p ? 'valide' : 'tap');
    if (suite !== 'match') return suivre();
    garder();
    if (modeDuMatch === 'jouer-cartes') ouvrirLePlan(); else lancerLeMatch();
    return false;
  },
  // Ce soir : tes deux gestes (ta chance ne se recompte pas), le match, le résultat
  filet: v => { choisirLeFilet(S, v); garder(); },
  affiche: v => { if (poserLAffiche(S, !!v)) { jouerSon(v ? 'valide' : 'tap'); garder(); preparerLeSoir(); } else jouerSon('refus'); },
  // La cédule (V34, tranche 2 bis) : un soir du quart posé d'avance, ou retiré ; ce soir-là, comme à l'accueil.
  'poser-soir': v => { const [k, oui] = String(v).split(':'); if (encercler(S, Number(k), !!oui)) { jouerSon(oui ? 'valide' : 'tap'); garder(); if (Number(k) === S.R.soir.k) preparerLeSoir(); } else jouerSon('refus'); },
  enjeu: v => { mettreLEnjeu(S, !!v); jouerSon(v ? 'valide' : 'tap'); garder(); preparerLeSoir(); },
  'retour-tableau': () => { retourAuTableau(S); return suivre(); },
  // « Au match » : éteint tant que ta chance n'est pas écrite ; un trou sans réponse, le ballottage d'abord.
  jouer: () => {
    const R = S.R;
    if (!R.soir || !R.soir.chance || V.ecran === 'direct' || (R.phase !== 'bureau' && R.phase !== 'feuille') || (R.cartes && enDuel(R.soir))) return false;
    modeDuMatch = 'jouer';
    if (R.phase === 'bureau' && ouvrirLeBallottage(S, { match: true })) return suivre();
    // Le renfort entre les rondes : au premier match d'une ronde, « Au combat » l'ouvre d'abord.
    if (ouvrirLeRenfort(S)) return suivre();
    lancerLeMatch();
    return false;
  },
  // La bêta : « Au match » (un soir ordinaire) et « Au combat » (un gros match) ouvrent ton deck, puis « Jouer le match ».
  'jouer-cartes': () => {
    const R = S.R;
    if (!R.cartes || !R.soir || !R.soir.chance || V.ecran === 'direct' || (R.phase !== 'bureau' && R.phase !== 'feuille')) return false;
    modeDuMatch = 'jouer-cartes';
    if (R.phase === 'bureau' && ouvrirLeBallottage(S, { match: true })) return suivre();
    if (ouvrirLeRenfort(S)) return suivre();
    ouvrirLePlan();
    return false;
  },
  'jouer-plan': () => { if (V.ecran === 'plan') lancerAuxCartes(); return false; },
  'quitter-plan': () => { entrer(); return false; },
  ...gestesDeck,
  'sequence-choisir': cle => { if (cle !== V.vu.cle) V.vu = { k: 'sequence', cle }; },
  'sequence-qui': qui => { V.vu.qui = qui; },
  'sequence-lancer': () => {
    const { cle, qui } = V.vu; V.vu = null;
    jouerSon(poserLaSequence(S, cle, qui) ? 'valide' : 'refus'); garder();
  },
  // l'ouverture d'une pochette ou d'une récompense : déchirer, retourner, tout retourner, puis la suite
  'ouvrir-dechirer': v => ouvrirUnPeu('ouvrir-dechirer', v),
  'ouvrir-retourner': v => ouvrirUnPeu('ouvrir-retourner', v),
  'ouvrir-tout': v => ouvrirUnPeu('ouvrir-tout', v),
  'ouvrir-suite': () => { V.ouverture = null; },
  continuer: () => { continuer(S); return suivre(); },
  'match-de-serie': () => { allerAuMatchDeSerie(S); return suivre(); },
  'duel-serie': v => { V.duelSerie = v; V.recaler = true; if (v) V.detailBureau = false; },
  // les portes, l'échange
  'rien-signer': () => { apresLesPortes(S); return suivre(); },
  // Une carte de la pochette mixte (V35) : la garder ou la laisser.
  'garder-carte': v => { if (garderLaCarte(S, Number(v))) { jouerSon('valide'); garder(); } else jouerSon('refus'); },
  'comparer-depart': () => { V.detailDepart = true; V.retourOffres = 'fermer-depart'; },
  'fermer-depart': () => { V.detailDepart = false; V.retourOffres = 'comparer-depart'; },
  'vers-echange': v => { if (v === V.joueur) V.ecran = 'echange'; },
  sortant: v => { V.departs[V.groupe] = v; V.recaler = true; },
  // Le geste de ta carte de run à la signature (V35) : le prendre ou le laisser.
  geste: () => { V.geste = !V.geste; V.recaler = true; },
  'fermer-echange': () => { V.ecran = null; V.retourOffres = 'vers-echange'; },
  signer: v => {
    const sortant = joueurDe(v);
    // L'arrivant prend la case de celui qui sort, rien d'autre ne bouge (JP, 3 déc. 2026) : l'échange a dit où il jouera.
    if (!sortant || !signer(S, V.arrivant, sortant, { geste: !!V.geste })) { jouerSon('refus'); return; }
    V.geste = false;
    jouerSon('valide'); notable();
    ajouterAuCartable([V.arrivant, sortant].map(p => ({ cle: getPlayerKey(p), rar: 'commune' })), { doublons: false });
    // Une pochette mixte reste ouverte après la signature : ses cartes se gardent encore (un joueur par pochette).
    if (S.R.portes && S.R.portes.cartes) { S.R.portes.signe = getPlayerKey(V.arrivant); V.ecran = null; V.joueur = null; garder(); return; }
    apresLesPortes(S);
    return suivre();
  },
  passer: () => { passerLesPortes(S); apresLesPortes(S); return suivre(); },
  // L'échange du siècle (V35) : les trois tendus d'un coup, puis la suite.
  siecle: () => { if (!faireLEchangeDuSiecle(S)) { jouerSon('refus'); return; } jouerSon('valide'); notable(); apresLesPortes(S); return suivre(); },
  // Le contrat déchiré (V35), à la Masse.
  dechirer: () => { if (dechirer(S)) { jouerSon('valide'); garder(); } else jouerSon('refus'); },
  relancer: () => { if (relancerLesPortes(S)) { jouerSon('donne'); garder(); entrer(); return false; } },
  // le bilan, le marché du quart
  'apres-bilan': () => {
    apresLeBilan(S); return suivre();
  },
  'banc-marche': () => { V.bancMarche = true; },
  'fermer-banc-marche': () => { V.bancMarche = false; },
  'choix-montee': v => { V.montee = v; },
  'monter-au-marche': v => {
    const p = joueurDe(v);
    if (!p || !monterAuMarche(S, p)) return jouerSon('refus');
    V.montee = null; jouerSon('recompense'); garder();
  },
  'acheter-piece': v => {
    if (!acheterLaPiece(S, v, V.sort || null)) return jouerSon('refus');
    V.piece = V.sort = null; V.bancMarche = false; jouerSon('recompense'); garder();
  },
  'quitter-marche': () => { quitterLeMarche(S); return suivre(); },
};
async function ouvrirLaPochette(cle, donne = null) {
  const R = S.R, vus = new Set(R.vus), libre = p => !vus.has(getPersonKey(p)) && (!donne || prendSaPlace(S, donne, p));
  const params = donne ? { poste: groupeDuJoueur(donne), niveau: Math.max(0, niveauDe(donne, SHARDS.get(donne.s)?.players)) } : cle === 'j:gratuit' ? {} : { poste: 'F' };
  montrer(sceneAttente('On ouvre la pochette…'));
  const r = await tirerJoueursDuPack(cle, { graine: `${R.graine}:pochette`, n: R.achats, params, saisons: [...SHARDS.keys()], shard: shardCharge, libre }).catch(() => null);
  // La pochette est mixte : ses cartes vont à ta collection (l'album), qui se garde tout de suite.
  const J = R.cartes ? V.J || collectionNeuve() : null;
  const joueurs = r ? r.cartes.map(x => x.p) : [], mixte = !!RUN.POCHETTES[cle];
  if (!joueurs.length || !(mixte ? acheterLaPochette(S, cle, joueurs, J) : ouvrirSansJetons(S, joueurs, donne))) { jouerSon('refus'); return rendre(); }
  V.don = null;
  if (J && mixte) garderLeJeu(J);
  jouerSon('donne');
  garder();
  entrer();
}
function geste(a, v) {
  const action = ENTRE_LES_RUNS[a] || (S && GESTES[a]);
  if (!action) return;
  jouerSon('tap');
  if (a !== 'abandonner') V.sur = false;
  if (action(v) !== false) rendre();
}
