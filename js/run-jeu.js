/*
 * LE ROGUE, À L'ÉCRAN (V30, docs/refonte-v30-2.md § 3.8 ; JP, 16 nov. 2026 : *un EHM, mais avec un côté rogue*). La coquille
 * de la run : une scène plein écran (`#runModal`), en fluide du téléphone à l'ordinateur (V31), sans en-tête de site. Ce
 * module charge les saisons, ouvre ou reprend la séance (js/run.js), garde la run à chaque geste (`cap82_run`), et joue les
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
import { applyTeamColors, headshotHtml } from './game.js';
import { getShard } from './repechage.js';
import { actionsDisponibles } from './actions.js';
import { avecHasardIsole, getPersonKey, getPlayerKey, joueursDeLaSaison, nouvelleGraine } from './sim.js';
import { axes20, groupeDuJoueur } from './niveaux.js';
import { leurJeuEnStats, poserClubLu } from './impact.js';
import { chargerCoachs, lotoDesCoachs } from './coachs-reels.js';
import { ecrireMeta, lireMeta, payerEcussons, rangDePrestige, voiesOuvertes, cranOuvert, ouvrirUneVoie, solderLesDeblocages, acheterUneAmelioration, activerUneAmelioration, verrouillerUneCarte, controleDuMeta, prochaineMarche } from './rogue.js';
import { VOIES } from './coachs.js';
import { rayonsDuClub, prendreAuClub, nomDuClub } from './club.js';
import { ajouterAuCartable, albumDuCartable, coachAuCartable, coachsDuCartable, graverAuCartable, joueursDuCartable } from './cartable.js';
import { tirerJoueursDuPack } from './packs.js';
import { sceneDe, nomDOption } from './histoires.js';
import { motsDe } from './effets.js';
import { carteHtml } from './cartes.js';
import { jouerSon } from './sons.js';
import { notable, pic, entrerEnScene, coupDEnvoi, distribuer } from './mouvement.js';
import { esc, mouvementReduit, nomCourt } from './util.js';
import { garderOuDire } from './stockage.js';
import { ouvertureNeuve, gesteDOuverture, jusDeLOuverture } from './ouverture.js';
import { diffuserMatch } from './direct.js';
import { teamLabel, teamShort, tagCourt } from './bilan.js';
import { brancherEntractes } from './entracte.js';
import { getTeamBand, getTeamLogoHtml, couleurVive } from './logos.js';
import { showPlayerModal } from './fiche.js';
import { VERSION } from './version.js';
import { RATINGS_VERSION } from './ratings.js';
import {
  VERSION_DE_LA_RUN, creerLaRun, ouvrirSeance, figer, medaillesDe, forcesDUneSaison, reglesDe, prendreLaPiece, pieceReglee, vestiaireDuRepechage, repecher, relancerLaRoulette, lireLeQuart,
  ouvrirLeBallottage, ouvrirLeRenfort, retourAuTableau, poserLAffiche, encercler, mettreLEnjeu, ecrireLaChance, choisirLeFilet, chanceCeSoir, intentionCeSoir, jouerLeMatch, conclure, continuer, signer, passerLesPortes,
  relancerLesPortes, apresLesPortes, faireLEchangeDuSiecle, dechirer, poserLaSequence, apresLeBilan, acheterLaPiece, aMonter, monterAuMarche, quitterLeMarche, acheterLaPochette, echangerDeuxCases, rangerAuMieux, offresVues, reclamer, histoireDuJour,
  repondre, allerAuMatchDeSerie, finir, effectifDe, dernierMatch, piecesDuDepart, peutRetirer, siTenu, estUnDuel as enDuel,
  entamerLeMatch, matchACartes, noterLeGeste, resDuMatchACartes,
  garderLaCarte, paquetDuMatch, mettreAuPaquet, sortirDuPaquet, heriterDeLaCollection, convertirLaRun,
  seriesPerdues, pasDuSaut, CHANCE_DU_SOIR,
} from './run.js';
import { avancer, lectureDuJeu } from './combat.js';
import { brancherLArret, brancherLaMain, brancherLeBanc, lacherLeBanc, majBanc, lignesDeCartes, feuilleHtml, GESTES_DE_L_ARRET, cartonDeFin } from './arret.js';
import { chargerOrigines } from './origines.js';
import { collectionNeuve, relireLaCollection } from './collection.js';
import { jeuDuCartable, garderLeJeu } from './cartable.js';
import {
  sceneAttente, sceneHorsReseau, sceneDepart, sceneRepechage, sceneBureau, sceneDuSoir, sceneResultat, scenePortes, scenePorte, sceneEchange,
  scenePieceGagnee, sceneBilan, sceneMarche, sceneEtal, sceneBallottage, sceneHistoire, sceneFin, scenePause, afficheDuDirect, duelsDuSoirHtml, ficheDuJoueur, nomQuiOuvre, sceneClubVu, sceneMatchVu, sceneClub, sceneSolde, tuilesDe, listeDeLAlbum,
  sceneOuverture, ceQuiSort, sceneFinir, leClub,
} from './run-scenes.js';

const CLE = 'cap82_run';
/* La run bêta (V35, docs/refonte-v35-beta.md § 3.2) : la même coquille, sa propre clé ; `cle` est celle de la séance, choisie à l'ouverture. */
const CLE_BETA = 'cap82_beta';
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
const cotesDuMonde = () => `${RATINGS_VERSION}:${state.index.seasons.length}`;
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
/* Et sa hauteur, pour ce qui se compte en rangées (les joueurs d'une porte) : court, moyen, haut. */
const MOTS_DE_HAUTEUR = [['haut', '(min-height: 860px)'], ['moyen', '(min-height: 620px)']];
const hauteurDe = () => (MOTS_DE_HAUTEUR.find(([, q]) => window.matchMedia(q).matches) || ['court'])[0];
/* L'écran change de mot (une fenêtre élargie, un téléphone tourné) : la scène se redessine, avec ou sans run ; une grille qui se feuillette revient à sa première page. */
const surLaLargeur = () => {
  if (!plan || (largeurDe() === V.largeur && hauteurDe() === V.hauteur)) return;
  V.page = 0;
  if (V.club && V.club.album) Object.assign(V.club.album, { page: 0, vue: null, filtres: {} });
  rendre();
  if (V.ecran === 'club' && V.club && V.club.page === 'album') chargerLaPageDeLAlbum();
};
/*
 * MONTRER une scène : elle prend l'écran en grille. Chaque boîte qui défile porte un nom (`data-defile`) : quand la même page se redessine (un joueur tenu, un tri, une
 * fenêtre élargie), chacune garde sa place, de haut en bas et de côté ; une page neuve repart du haut — sauf le
 * classement, qui s'ouvre sur ton club. Au clavier ou à la manette, le focus revient au bouton qu'on tenait (le même
 * geste, la même valeur), sinon à celui qui avance : le rendu ne le laisse pas tomber. Sous la pause, la scène ne se touche pas.
 */
function montrer(html, { rouge = false, page = null } = {}) {
  const meme = !!page && page === pageVue, places = new Map(meme ? [...plan.querySelectorAll('[data-defile]')].map(b => [b.dataset.defile, [b.scrollTop, b.scrollLeft]]) : []);
  const tenu = document.activeElement && plan.contains(document.activeElement) ? document.activeElement : null, geste = tenu && tenu.dataset.a ? [tenu.dataset.a, tenu.dataset.v] : null;
  plan.className = `rn-plan${rouge ? ' rn-rouge' : ''}`;
  plan.innerHTML = html;
  for (const b of plan.querySelectorAll('[data-defile]')) {
    const p = places.get(b.dataset.defile), moi = !p && b.querySelector('.rn-coupe') ? b.querySelector('.rn-moi') : null;
    if (p) { b.scrollTop = p[0]; b.scrollLeft = p[1]; }
    else if (moi) b.scrollTop = Math.max(0, moi.offsetTop - b.clientHeight / 2);
    // Les cartons du sommaire (les trois étoiles, les chiffres du match) se feuillettent : js/entracte.js les branche.
    if (b.querySelector('.som-racine')) brancherEntractes(b);
  }
  const pause = plan.querySelector('.rn-pauseur');
  for (const el of plan.children) el.inert = !!pause && el !== pause;
  const champ = tenu?.dataset.filtre && plan.querySelector(`[data-filtre="${tenu.dataset.filtre}"]`);
  if (champ && !pause) {
    champ.focus({ preventScroll: true });
    if (champ.type === 'search') champ.setSelectionRange(tenu.selectionStart, tenu.selectionEnd);
  } else if (document.body.classList.contains('nav-clavier')) {
    const ou = pause || plan, memeBouton = geste && [...ou.querySelectorAll(`[data-a="${geste[0]}"]`)].find(b => !b.disabled && (b.dataset.v || '') === (geste[1] || ''));
    // Dans cet ordre : « Reprendre » sous la pause ; là où la scène pose le focus (une porte, une pièce : jamais « Passer ») ; le bouton qui avance ; sinon le premier du bas.
    const cible = memeBouton || ou.querySelector('.rn-menu .rn-on') || ou.querySelector('[data-ici]') || ou.querySelector('.rn-bas :is(.go, .rn-combat):not(:disabled)') || ou.querySelector('.rn-bas .rn-bt:not(:disabled)');
    if (cible) cible.focus({ preventScroll: true });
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
async function charger(mot) {
  for (;;) {
    try { await chargerUneFois(mot); return true; } catch { /* une saison n'est pas venue */ }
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
  document.removeEventListener('click', nomDuDirect);
  for (const fin of ['pointerup', 'pointercancel']) window.removeEventListener(fin, doigtLeve, true);
  if (racine) racine.remove();
  document.body.classList.remove('run-ouverte');
  fermerLaCouche();
  racine = plan = S = null; V = {};
  enCompte = null; doigtPose = aRefaire = false;
  applyTeamColors(teinteDAvant);
  if (ctx && ctx.onFerme) ctx.onFerme();
}
/* Ouvrir le Rogue : la run gardée reprend où elle en était ; sinon, le départ. */
export async function ouvrirRun(c = {}) {
  ctx = c; V = {};
  cle = c.beta ? CLE_BETA : CLE;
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
  document.addEventListener('click', nomDuDirect);
  racine.addEventListener('input', e => {
    const cle = e.target.dataset.filtre, A = V.club?.album;
    if (!cle || !A || e.isComposing) return;
    A.filtres[cle] = e.target.value;
    A.page = 0; A.vue = null;
    chargerLaPageDeLAlbum(); rendre();
  });
  racine.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && racine.contains(b) && performance.now() - dechireeAu > 600) geste(b.dataset.a, b.dataset.v); });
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
    // L'ÉPURATION (V36, § 3.8) : une run · bêta qui nomme des cartes parties les voit devenir celles qui les absorbent ; sans
    // la table (une coquille d'avant, hors ligne), une carte partie quitte la run, comme celle qu'aucune n'absorbe.
    if (R.cartes && convertirLaRun(R, await fetch('data/cartes-absorbees.json').then(r => (r.ok ? r.json() : {})).catch(() => ({})))) { try { localStorage.setItem(cle, JSON.stringify(R)); } catch { /* le stockage plein : la run continue en mémoire */ } }
    S = ouvrirSeance(donnees(), R);
    // LA MIGRATION (V36, tranche 2) : une run · bêta d'avant reçoit, une fois, la force que la collection lui gardait (ses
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
  S = null; V = {};
  lireLesForces(false);
  montrer(sceneAttente('On sort les dossiers des coachs…'));
  // LE TIRAGE DU DÉPART SE GARDE (la revue du 21 déc. 2026 : quitter « Le départ » et revenir retirait l'entraîneur « tiré pour
  // toi », gratis, quand « Refaire le tirage » s'achète au Club) : la graine du départ attend dans le méta jusqu'à `commencer`.
  const solde = soldeAMontrer(), coachs = await chargerCoachs().catch(() => null), tires = { ...(lireMeta().tirageDuDepart || {}) };
  if (!tires[cle]) { tires[cle] = nouvelleGraine(); ecrireMeta({ ...lireMeta(), tirageDuDepart: tires }); }
  const meta = lireMeta(), graine = tires[cle], cranMax = cranOuvert(meta);
  V = { ecran: solde ? 'solde' : 'depart', solde, arret, graine, numero: (meta.runs || 0) + 1, medailles: meta.ecussons || 0, cranMax, cran: Math.min(meta.cran || 0, cranMax),
    controle: controleDuMeta(meta), coach: 0, piece: null, beta: cle === CLE_BETA, saison: null, posee: null, fourni: !joueursDuCartable().length,
    loto: lotoDesCoachs(coachs, voiesOuvertes(meta), `${graine}:chef`, controleDuMeta(meta).coachs, coachsDuCartable(), meta.nouvelle || null) };
  rendre();
  preparerLeMonde();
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
/*
 * LE CLUB, entre deux runs (docs/refonte-v28-5.md § 3.1) : ce que ses scènes lisent (`V.club`), relu du méta après chaque
 * achat. `retour` : d'où on vient (le départ, ou l'écran de fin).
 */
function versLeClub(retour) {
  const solde = soldeAMontrer(), meta = lireMeta();
  if (solde) { V.solde = solde; V.apresLeSolde = retour; V.ecran = 'solde'; return; }
  V.ecran = 'club';
  V.club = { retour, page: 'controle', atout: 'budget', voie: VOIES.find(v => !voiesOuvertes(meta).includes(v)) || VOIES[0], rayon: 'club', objet: null, coachs: null };
  relireLeClub();
  // Les entraîneurs de chaque philosophie : combien au loto, et le mieux classé (son nom, sa saison).
  chargerCoachs().then(d => {
    if (!V.club) return;
    const par = {};
    for (const [saison, clubs] of Object.entries(d || {})) for (const [n, cle, rang] of Object.values(clubs)) {
      const x = par[cle] = par[cle] || { n: 0, rang: Infinity, exemple: '' };
      x.n++;
      if (rang < x.rang) { x.rang = rang; x.exemple = `${n} ${saison}`; }
    }
    V.club.coachs = par;
    if (V.ecran === 'club') rendre();
  }).catch(() => {});
}
/* Le nom et la position vivent dans la saison. Seule une recherche sur ces champs dépasse la page visible. */
function ouvrirLAlbum() {
  V.club.album = { ...albumDuCartable(), seg: 'joueurs', page: 0, vue: null, joueurs: new Map(), filtres: {} };
  chargerLaPageDeLAlbum();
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
  if (V.club?.album === A && V.ecran === 'club' && V.club.page === 'album') rendre();
}
function relireLeClub() { const meta = lireMeta(); Object.assign(V.club, { meta, rang: rangDePrestige(meta), nom: nomDuClub(), rayons: rayonsDuClub(meta) }); }
function fermerLeClub() {
  const retour = V.club ? V.club.retour : V.apresLeSolde;
  V.club = null;
  V.medailles = lireMeta().ecussons || 0;
  V.ecran = retour === 'depart' ? 'depart' : null;
}
async function commencer() {
  const c = V.loto[V.coach] || V.loto[0], { graine, numero, cran } = V, piece = V.controle && V.controle.piece ? V.piece || piecesDuDepart(c.cle, graine)[0] : null;
  montrer(sceneAttente('On ouvre les vestiaires…'));
  if (!(await charger('On ouvre les vestiaires…'))) return;
  S = creerLaRun(donnees(), { graine, numero, exigence: V.cran || 0, cartable: joueursDuCartable(), depart: true, controle: controleDuMeta(lireMeta()), piece, coach: { id: c.id, n: c.n, saison: c.saison, tag: c.tag, cle: c.cle, rang: c.rang, maitrise: c.maitrise }, cartes: cle === CLE_BETA, saison: cle === CLE_BETA ? V.saison : null, posee: cle === CLE_BETA ? V.posee : null });
  poserClubLu(() => (S ? { team: S.toi } : null));
  coachAuCartable(c, numero);
  // La run compte ; son cran est celui qu'on proposera la prochaine fois ; la philosophie neuve a eu sa case au loto.
  const tires = { ...(lireMeta().tirageDuDepart || {}) };
  delete tires[cle];   // la run part : le prochain départ tirera neuf
  ecrireMeta({ ...lireMeta(), runs: numero, cran: cran || 0, nouvelle: null, tirageDuDepart: tires });
  V = {};
  garder();
  rendre();
}

/* ---------- la scène du moment ---------- */
let originesDemandees = false;
function rendre() {
  // QUI LA PORTE (V36, tranche 4) : les cartes du bureau comptent tes Européens et tes vétérans ; leurs origines se chargent une fois, puis la scène se redessine.
  if (S && S.R.cartes && !originesDemandees) { originesDemandees = true; chargerOrigines().then(() => { if (S) rendre(); }); }
  V.largeur = largeurDe();
  V.hauteur = hauteurDe();
  if (V.ecran === 'solde' && V.solde) return montrer(sceneSolde(V.solde));
  if (V.ecran === 'club' && V.club) return montrer(sceneClub(V.club, V), { page: `club:${V.club.page}:${V.club.rayon || ''}:${V.club.album ? `${V.club.album.seg}:${V.club.album.page}` : ''}` });
  if (!S) return montrer(V.ecran === 'depart' ? sceneDepart(V) : sceneAttente('Un instant…'));
  const R = S.R;
  if (R.cartes) V.J = relireLaCollection(jeuDuCartable()) || collectionNeuve();
  // Le carnet (V34, tranche 4) : les invites vues, au méta du Rogue, d'une run à l'autre.
  V.carnet = lireMeta().carnet || [];
  ouvrirCeQuiSort();
  const dessous = () => {
    if (V.ouverture) return [sceneOuverture(S, V), false, 'ouverture'];
    if (V.ecran === 'direct') return [sceneAttente('Le match se joue…')];
    if (V.ecran === 'echange') return [sceneEchange(S, V), false, 'echange'];
    if (V.ecran === 'etal') return [sceneEtal(S), false, 'etal'];
    if (V.ecran === 'histoire') return [sceneHistoire(S, V), false, 'histoire'];
    if (V.ecran === 'finir') return [sceneFinir(S), false, 'finir'];
    if (V.ecran === 'club-vu') return [sceneClubVu(S, V), false, `club-vu:${V.clubVu}`];
    if (V.ecran === 'match-vu') return [sceneMatchVu(S, V), false, `match-vu:${V.matchVu}:${V.segM || ''}`];
    switch (R.phase) {
      case 'repechage': return [sceneRepechage(S, V), false, `repechage:${R.rep.tour}:${R.rep.k}:${V.duo ? 'duo' : V.effectif ? 'effectif' : V.page || 0}`];
      // Le bureau : son onglet, et à « Ce soir » sa vue (le quart tant qu'il n'est pas lu) ; un soir de duel, Ce soir est en rouge. Un soir neuf repart du haut.
      case 'bureau': case 'series': { const quart = !R.series && (!R.quart.lu || V.vue === 'quart'), ceSoir = !V.onglet || V.onglet === 'bureau';
        return [sceneBureau(S, V), ceSoir && !quart && !!R.soir && enDuel(R.soir), `${V.onglet || 'bureau'}:${ceSoir ? `${R.matchs.length}:${quart ? 'quart' : V.vue || ''}` : ''}:${V.segA || ''}:${V.chiffres ? 'chiffres' : ''}:${V.segL || ''}:${V.segC || ''}:${V.part || ''}:${V.ranger ? 1 : 0}`]; }
      case 'ballottage': return [sceneBallottage(S, V), false, 'ballottage'];
      case 'feuille': return [sceneDuSoir(S, V), true, `serie:${V.vue || ''}`];
      case 'resultat': return [sceneResultat(S, V), false, `resultat:${V.segR || ''}`];
      case 'piece': return [scenePieceGagnee(S, V), false, 'piece'];
      case 'portes': return R.portes.pochette ? [scenePorte(S, V), false, `pochette:${V.page || 0}`] : [scenePortes(S, V), false, `portes:${R.portes.tour}`];
      case 'bilan': return [sceneBilan(S)];
      case 'marche': return [sceneMarche(S, V), false, 'marche'];
      default: return [sceneFin(S, V)];
    }
  };
  const [html, rouge, page] = dessous();
  montrer(V.pause ? html + scenePause(S, V) : html, { rouge, page });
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
  // Un match à cartes entamé ne se quitte que par son sifflet : on y retourne, au même arrêt (§ 3.6).
  if (R.enCours) { montrer(sceneAttente('On reprend ton match…')); chargerOrigines().then(() => { if (S && S.R.enCours && !C) ouvrirLeMatchACartes(); }); return; }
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
  diffuserMatch({ feuille: M.f, A: M.A, B: M.B, ...affiche, graine: `direct:${R.graine}:${R.matchs.length}`, avant: M.avant, ctx: CTX_DU_DIRECT, tireurs: true, aSurveiller: duelsDuSoirHtml(M),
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

/* ---------- le match à cartes de la bêta ---------- */
/*
 * « AU MATCH » AUX CARTES (V35, docs/refonte-v35-beta.md § 3.3 à 3.6) : le match se joue en le regardant, sur la page du direct
 * (son option `moteur`), et la feuille d'arrêt monte par-dessus (`#cartesModal`, les gabarits de js/arret.js). Il ne compte
 * qu'à son coup de sifflet : `R.enCours` est gardé avant la première présence, chaque geste est gardé AVANT d'être joué, et
 * le sifflet le conclut dans la même écriture que le résultat. Fermer puis rouvrir ramène au même arrêt (`entrer`). Un soir
 * ordinaire, « Passer à la fin » laisse le coach faire jusqu'au bout ; un gros match se joue au bout, sans sortie.
 */
let couche = null, C = null, modeDuMatch = 'jouer';
const surLaCouche = e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled || !C) return; const g = GESTES_DE_L_ARRET[b.dataset.a]; if (g && g(b.dataset.v) !== true) rendreLaCouche(); };
const rendreLaCouche = () => { if (couche && C) couche.innerHTML = feuilleHtml(C.M); };
function fermerLaCouche() {
  lacherLeBanc();
  if (couche) couche.remove();
  couche = null; C = null;
  document.body.classList.remove('cartes-ouvert');
}
function lancerAuxCartes() {
  // Le paquet de la run et ses charges d'adjoint (ses pochettes) : elles s'ajoutent à celles du club, chaque match.
  if (!entamerLeMatch(S, paquetDuMatch(S.R), S.R.charges || {})) return;
  garder();
  // Le pays et la carrière des joueurs (V35) : lus par des cartes, chargés avant le premier arrêt, pour que la reprise rejoue le même match.
  chargerOrigines().then(() => { if (S && S.R.enCours && !C) ouvrirLeMatchACartes(); });
}
/* Le sifflet : le match compte (une seule fois, et il nourrit la run : `nourrirLaRun`), ses galons se gravent, et la run est gardée sans `R.enCours`. */
function siffler() {
  if (!C || !C.M.fini || C.res) return;
  C.res = resDuMatchACartes(S, C.M);
  conclure(S, C.res);
  graverAuCartable(S.R.galons, S.R.graine);
  garder();
}
function ouvrirLeMatchACartes() {
  const R = S.R, seance = S, affiche = afficheDuDirect(S), M = matchACartes(S), ordinaire = !enDuel(R.soir);
  // La reprise ne retombe pas sur ses pas (le jeu a changé de version) : elle garde ce qui concorde, et le dit.
  if (M.ecart) { R.enCours.gestes.length = R.enCours.verif.length = M.ecart.geste; garder(); }
  couche = document.createElement('div');
  couche.id = 'cartesModal'; couche.className = 'surdirect';
  couche.setAttribute('aria-label', 'Le match à cartes');
  document.body.append(couche);
  document.body.classList.add('cartes-ouvert');
  couche.addEventListener('click', surLaCouche);
  brancherLaMain(couche, rendreLaCouche);
  C = { M, feuille: null, bulle: '', pres: null, tVu: 0, retour: null, reprendre: null, res: null };
  brancherLArret({ esc, mug: headshotHtml, court: c => teamShort(M[c].T), vif: c => couleurVive(M[c].T.tag, M[c].T), E: C, rendre: rendreLaCouche,
    noter: g => { noterLeGeste(S, M, g); garder(); }, apres: siffler, premiers: R.matchs.length < 3 });
  if (M.fini) { siffler(); const res = C.res; fermerLaCouche(); return apresLeMatch(res); }
  V = { ecran: 'direct', intention: V.intention };
  rendre();
  diffuserMatch({ feuille: M.journal, A: M.A.T, B: M.B.T, ...affiche, etat: M.ecart ? 'Le jeu a changé pendant ton match : il reprend ici' : 'Le match roule ; aux arrêts, chaque club joue ses cartes',
    graine: `direct:${R.graine}:${R.enCours.cle}`, ctx: CTX_DU_DIRECT, sansSortie: true, passeFerme: ordinaire, depuis: M.horloge,
    onTermine: () => { if (S !== seance || !C) return; siffler(); const res = C.res; fermerLaCouche(); apresLeMatch(res); },
    moteur: {
      carton: () => { siffler(); return C ? cartonDeFin(S.R.apres, C.M, S.R.apres && S.R.apres.sorte === 'serie' && S.R.series ? S.R.series.moi : null) : ''; },
      borne: () => (M.fini ? Infinity : M.horloge), fini: () => !!M.fini, lignes: () => lignesDeCartes(M), surTemps: t => majBanc(t), jeu: t => lectureDuJeu(M, t), humain: M.humain || 'A',
      onArret: (reprendre, glace) => { C.reprendre = reprendre; C.glace = glace; C.feuille = { sorte: 'moment' }; rendreLaCouche(); distribuer(couche); },
      // Un soir ordinaire, le coach joue chaque arrêt qui reste (gardés comme les tiens) ; un gros match n'a pas de « Passer à la fin ».
      auBout: ordinaire ? () => { let garde = 0; while (!M.fini && garde++ < 80) { noterLeGeste(S, M, { carte: 'coach' }); avancer(M, 'coach'); } garder(); C.feuille = null; C.reprendre = null; rendreLaCouche(); siffler(); } : null,
    } });
  brancherLeBanc(surLaCouche);
  if (!M.horloge) envoi(M.A.T, M.B.T);   // une reprise retombe droit au match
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
  if (S.R.phase !== 'bureau' || S.R.enCours || !seriesPerdues(S)) return;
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
function ouvrirLaFiche(cle) { const f = S && ficheDuJoueur(S, cle); if (f) showPlayerModal(f.p, f.opts); }
const nomDuDirect = e => { const b = e.target.closest('#liveModal [data-a="fiche"]'); if (b) geste('fiche', b.dataset.v); };

/* ---------- les histoires, la fin ---------- */
/* Ce que la scène d'une histoire montre : sa voix, sa réplique qui nomme, le fait sous elle, ses deux réponses en cartes de jeu. */
function histoireVue(h) {
  if (!h) return null;
  const sc = sceneDe(h.cle, h.f), qui = nomCourt(h.joueur.n);
  const lignes = o => motsDe(o, { qui }).slice(0, 3).map(m => `<span class="${m.bon ? 'rn-vert' : m.bon === false ? 'rn-rg' : 'rn-gris'}">${esc(m.txt)}</span>`).join('<br>') || '<span class="rn-gris">Rien ne change</span>';
  return { h, voix: sc.de.nom, dit: `« ${esc(sc.mot)} »`, joueur: h.joueur, fait: esc(sc.fait),
    options: h.H.options.map(o => ({ cle: o.cle, lignes: lignes(o), nom: esc(nomDOption(o, h.joueur)),
      carte: carteHtml({ cle: o.cle, niveau: o.niveau || 0, genreCarte: o.pari ? 'synergie' : 'defense', ico: o.pari ? '🎲' : h.H.ico, nomHtml: esc(nomDOption(o, h.joueur)), typeHtml: o.pari ? 'Pari' : 'Réponse', lecture: true, statique: true }) })) };
}
/* La run finie : ses médailles versées une fois (js/rogue.js `payerEcussons`), son joueur de la saison, ses cartes au cartable. */
function finDeLaRun() {
  const R = S.R, F = R.fin;
  payerEcussons(R.graine, 'run', F.medailles, { bilan: { ronde: F.rondes, coupe: F.coupe, series: !!R.series, finale: F.rondes >= 3, exigence: reglesDe(R).exigence, pts: F.pts } });
  V.medailles = lireMeta().ecussons || 0;
  const meneur = effectifDe(S).filter(p => p.p !== 'G').map(p => [p, R.stats[getPlayerKey(p)] || [0, 0, 0]]).sort((a, b) => (b[1][1] + b[1][2]) - (a[1][1] + a[1][2]))[0];
  V.etoile = meneur && meneur[1][0] ? { p: meneur[0], mot: `${meneur[1][1]} but${meneur[1][1] > 1 ? 's' : ''}, ${meneur[1][1] + meneur[1][2]} point${(meneur[1][1] + meneur[1][2]) > 1 ? 's' : ''} en ${meneur[1][0]} match${meneur[1][0] > 1 ? 's' : ''}` } : null;
  // Ce que la run vient d'acheter (l'audit des modes, 19 déc. 2026) : les joueurs neufs au cartable, la marche du Contrôle que tes médailles approchent.
  const avant = joueursDuCartable().length;
  ajouterAuCartable(effectifDe(S).map(x => ({ cle: getPlayerKey(x), rar: 'commune' })), { doublons: false });
  V.neufs = joueursDuCartable().length - avant;
  V.approche = prochaineMarche(lireMeta());
  graverAuCartable(R.galons, R.graine);
  garder();
}

/* ---------- les gestes ---------- */
const joueurDe = cle => effectifDe(S).find(p => getPlayerKey(p) === cle) || null;
const suivre = () => { garder(); entrer(); return false; };
const GESTES = {
  // le départ
  'prendre-coach': () => { commencer(); return false; },
  'choisir-coach': v => { V.coach = Number(v) || 0; V.piece = null; },
  'piece-depart': v => { V.piece = v; },
  saison: v => { V.saison = v === 'aucune' ? null : v; },
  posee: v => { V.posee = v === 'aucune' ? null : v; },
  // Refaire le tirage (V33) : la même run, recréée avant le premier tour, son club imposé tiré de nouveau.
  retirer: () => {
    if (!peutRetirer(S)) return;
    const R = S.R;
    // La règle de saison et la carte de la run restent : refaire le tirage ne retire que ton club imposé.
    S = creerLaRun(donnees(), { graine: R.graine, numero: R.numero, exigence: R.regles.exigence, cartable: joueursDuCartable(), depart: true, controle: { ...R.regles.controle, retire: true }, piece: R.banc[1], coach: R.coach, cartes: !!R.cartes, saison: R.regles.saison || null, posee: R.regles.posee || null });
    V = {}; garder(); jouerSon('valide');
  },
  verrou: v => { if (verrouillerUneCarte(v).ok) { jouerSon('valide'); relireLeClub(); } else jouerSon('refus'); },
  quitter: () => { fermer(); return false; },
  reessayer: () => { if (reessai) { montrer(sceneAttente('On réessaie…')); reessai(); } return false; },
  cran: v => { V.cran = Math.min(Number(v) || 0, V.cranMax || 0); },
  // le Club, entre deux runs
  club: () => { versLeClub(S ? 'fin' : 'depart'); },
  'fermer-club': () => { fermerLeClub(); },
  page: v => { V.club.page = v; if (v === 'album') ouvrirLAlbum(); },
  'album-seg': v => { Object.assign(V.club.album, { seg: v, page: 0, vue: null, filtres: {} }); chargerLaPageDeLAlbum(); },
  'album-page': v => { const A = V.club.album; A.page = Math.max(0, Math.min(Math.ceil(listeDeLAlbum(A).length / tuilesDe(V)) - 1, A.page + Number(v))); A.vue = null; chargerLaPageDeLAlbum(); },
  'voir-carte': v => { V.club.album.vue = v; },
  'voir-voie': v => { V.club.voie = v; },
  'voir-atout': v => { V.club.atout = v; },
  'activer-atout': v => { if (activerUneAmelioration(v).ok) { jouerSon('valide'); relireLeClub(); } else jouerSon('refus'); },
  'prendre-atout': v => { if (acheterUneAmelioration(v).ok) { jouerSon('valide'); notable(); relireLeClub(); } else jouerSon('refus'); },
  'ouvrir-voie': v => { if (ouvrirUneVoie(v).ok) { jouerSon('valide'); notable(); relireLeClub(); } else jouerSon('refus'); },
  rayon: v => { V.club.rayon = v; V.club.objet = null; },
  'voir-objet': v => { V.club.objet = v; },
  'prendre-objet': v => { if (prendreAuClub(V.club.rayon, v).ok) { jouerSon('valide'); notable(); applyTeamColors('YOU'); relireLeClub(); } else jouerSon('refus'); },
  'solde-depart': () => { const retour = V.apresLeSolde; soldeVu(); V.ecran = retour === 'fin' ? null : 'depart'; },
  'solde-club': () => { const retour = V.apresLeSolde || 'depart'; soldeVu(); versLeClub(retour); },
  'run-neuve': () => { oublier(); versLeDepart(); return false; },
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
    // Un match à cartes entamé se conclut d'abord : le coach joue chaque arrêt qui reste, et il compte.
    if (S.R.enCours) {
      const M = C ? C.M : matchACartes(S);
      for (let garde = 0; !M.fini && garde < 200; garde++) { noterLeGeste(S, M, { carte: 'coach' }); avancer(M, 'coach'); }
      const res = C && C.res ? null : resDuMatchACartes(S, M);
      fermerLaCouche();
      if (res) conclure(S, res);
    }
    if (S.R.phase !== 'fin') finir(S, 'quitte');
    return suivre();
  },
  // une pièce offerte : au départ, d'un rival, d'une élite
  // Retoucher la pièce choisie la lâche (au marché, on peut repartir sans rien prendre).
  'voir-piece': v => { V.piece = V.piece === v && S && S.R.phase === 'marche' ? null : v; },
  'piece-sort': v => { V.sort = V.sort === v ? null : v; },
  'prendre-piece': () => {
    const o = S.R.apres.offertes, cle = o.includes(V.piece) ? V.piece : o[0];
    if (!prendreLaPiece(S, cle, V.sort || null)) { jouerSon('refus'); return; }
    jouerSon('recompense');
    pieceReglee(S);
    return suivre();
  },
  'piece-passee': () => { pieceReglee(S); return suivre(); },
  // le repêchage
  'voir-joueur': v => { if (V.joueur !== v) V.geste = false; V.joueur = v; },
  comparer: v => {
    const autre = vestiaireDuRepechage(S).find(x => x.tient && getPlayerKey(x.p) !== v);
    if (autre) Object.assign(V, { joueur: v, duo: [v, getPlayerKey(autre.p)], pageDuo: 0 });
  },
  'face-au-choix': v => { V.duo = V.duo.map(k => k === V.joueur ? k : v); },
  'autres-noms': v => { V.pageDuo = Number(v); },
  'mon-effectif': v => { V.effectif = true; V.joueur = v; },
  'fermer-tour': () => { V.duo = null; V.effectif = false; },
  'page-porte': v => { V.page = Number(v); V.joueur = null; },
  'relancer-roulette': () => { if (relancerLaRoulette(S)) { jouerSon('donne'); Object.assign(V, { page: 0, joueur: null }); garder(); } else jouerSon('refus'); },
  repecher: v => {
    const x = vestiaireDuRepechage(S).find(y => getPlayerKey(y.p) === v);
    if (!x || !repecher(S, x.p)) { jouerSon('refus'); return; }
    jouerSon('valide'); notable();
    return suivre();
  },
  // le bureau : ses onglets, et à Ce soir ses vues (le quart, « Les deux clubs ») ; quitter la vue du quart, c'est l'avoir lu
  onglet: v => { Object.assign(V, { onglet: v, vue: null, carte: null, ficheBanc: false, tenu: null, vise: null, refus: null, bouge: null, ecran: null, histoire: null, ranger: false }); },
  vue: v => { if (S.R.quart && !S.R.quart.lu) { lireLeQuart(S); garder(); } V.vue = v || null; },
  'seg-a': v => { Object.assign(V, { segA: v, carte: null, ficheBanc: false, ranger: false, sequence: false }); },
  'piece-du-plan': v => { V.piecePlan = v; V.ficheBanc = V.largeur === 'etroit'; },
  'fermer-plan': () => { V.ficheBanc = false; },
  // Alignement › Cartes : une famille se plie et se déplie ; une carte touchée ouvre sa fiche (touchée encore, elle la ferme) ; « + » en met une au paquet, « − » en sort une.
  famille: v => { V.famille = V.famille === v ? null : v; V.carte = null; },
  chiffres: v => { V.chiffres = v === 'tout'; },
  'tri-effectif': v => {
    const i = Number(v);
    V.sensEffectif = V.triEffectif === i ? -V.sensEffectif : i < 2 ? 1 : -1;
    V.triEffectif = i;
  },
  examiner: v => { Object.assign(V, { observe: getPlayerKey(S.roster[v]), tenu: Number(v), vise: null, refus: null, bouge: null, sequence: false, ranger: false }); },
  apport: v => { Object.assign(V, { segA: 'banc', piecePlan: v, ficheBanc: false }); },
  'voir-jeu': v => { V.carte = V.carte === v && !(V.largeur === 'large' && V.segA === 'paquet') ? null : v; V.tenu = null; V.vise = null; },
  'paquet-plus': v => { if (mettreAuPaquet(S, v)) { if (V.largeur === 'large') V.carte = `c:${v}`; jouerSon('valide'); garder(); } else jouerSon('refus'); },
  'paquet-moins': v => { if (sortirDuPaquet(S, v)) { if (V.largeur === 'large') V.carte = `c:${v}`; jouerSon('valide'); garder(); } else jouerSon('refus'); },
  'vers-paquet': () => { Object.assign(V, { onglet: 'alignement', segA: 'paquet', vue: null, carte: null }); },
  'seg-l': v => { V.segL = v; },
  'comparer-club': v => { V.adversaire = Number(v); },
  'tri-clubs': v => { V.inverseClubs = v !== 'pts' && V.triClubs === v && !V.inverseClubs; V.triClubs = v; },
  'seg-c': v => { V.segC = v; },
  'seg-p': v => { V.part = v; },
  'seg-r': v => { V.segR = v; },
  tri: v => { V.tri = v; },
  'tri-l': v => { V.triL = v; },
  'tri-g': v => { V.triG = v; },
  // La page d'un club de la ligue ; le tien, c'est l'onglet Mon club.
  'club-vu': v => { if (Number(v) > 0) { V.ecran = 'club-vu'; V.clubVu = Number(v); } else V.onglet = 'club'; },
  'fermer-club-vu': () => { V.ecran = null; },
  // Un match passé rouvert (JP, 25 nov. 2026 : la feuille de match, partout) : de Mon club et de la cédule ; sa vue ; « Retour ».
  'match-vu': v => { V.ecran = 'match-vu'; V.matchVu = Number(v); V.segM = 'sommaire'; },
  'seg-m': v => { V.segM = v; },
  'fermer-match-vu': () => { V.ecran = null; },
  fiche: v => { ouvrirLaFiche(v); return false; },
  'vers-banc': () => { Object.assign(V, { onglet: 'alignement', segA: 'banc', vue: null }); },
  'viser-lignes': v => {
    if (!S.roster[v] || S.roster[v] !== V.intention?.cible) return;
    GESTES['contrat-lignes'](v);
  },
  contrat: v => { V.contrat = v; },
  contrats: v => { V.contrats = v; },
  'contrat-lignes': v => {
    if (!S.roster[v]) return;
    GESTES.onglet('alignement'); GESTES['seg-a']('lignes'); GESTES.chiffres(''); GESTES.examiner(v);
  },
  // Tenir un joueur, puis en viser un autre (son bandeau les compare) ; « Échanger » confirme (JP, 30 nov. 2026).
  case: v => {
    const i = Number(v);
    if (V.tenu == null) return GESTES.examiner(v);
    Object.assign(V, { refus: null, bouge: null, carte: null, sequence: false, ranger: false });
    if (V.tenu === i) GESTES.lacher();
    else if (V.vise === i) V.vise = null;
    else if (siTenu(S, V.tenu, i)) V.vise = i;
    else { V.vise = null; V.refus = i; jouerSon('refus'); }
  },
  lacher: () => { V.tenu = null; V.vise = null; V.refus = null; V.sequence = false; },
  // La séquence de sa vie : le premier toucher l'arme, le second la pose sur celui que tu tiens (une fois dans la run).
  sequence: () => { if (!V.sequence) { V.sequence = true; return; } V.sequence = false; if (V.tenu != null && poserLaSequence(S, V.tenu)) { jouerSon('valide'); garder(); V.tenu = null; } else jouerSon('refus'); },
  // « Ranger au mieux » refait toutes tes lignes : le premier toucher l'arme, le second le fait.
  ranger: () => {
    if (V.ranger) { jouerSon(rangerAuMieux(S) ? 'valide' : 'refus'); garder(); lireLeurJeu(); }
    V.ranger = !V.ranger; V.bouge = null; GESTES.lacher();
  },
  echanger: () => {
    // L'échange bouge ces deux cases et rien d'autre : elles restent allumées, et « Défaire » les remet.
    if (V.tenu != null && V.vise != null && echangerDeuxCases(S, V.tenu, V.vise)) {
      jouerSon('valide'); garder(); lireLeurJeu(); V.bouge = [V.tenu, V.vise];
    } else jouerSon('refus');
    GESTES.lacher();
  },
  defaire: () => { if (V.bouge && echangerDeuxCases(S, ...V.bouge)) { jouerSon('tap'); garder(); lireLeurJeu(); } V.bouge = null; },
  etal: () => { V.ecran = 'etal'; },
  'fermer-etal': () => { V.ecran = null; },
  pochette: v => { ouvrirLaPochette(v); return false; },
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
    if (modeDuMatch === 'jouer-cartes') lancerAuxCartes(); else lancerLeMatch();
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
    if (!R.soir || !R.soir.chance || R.enCours || V.ecran === 'direct' || (R.phase !== 'bureau' && R.phase !== 'feuille') || (R.cartes && enDuel(R.soir))) return false;
    modeDuMatch = 'jouer';
    if (R.phase === 'bureau' && ouvrirLeBallottage(S, { match: true })) return suivre();
    // Le renfort entre les rondes : au premier match d'une ronde, « Au combat » l'ouvre d'abord.
    if (ouvrirLeRenfort(S)) return suivre();
    lancerLeMatch();
    return false;
  },
  // La bêta : « Au match » (un soir ordinaire) et « Au combat » (un gros match) se jouent aux cartes.
  'jouer-cartes': () => {
    const R = S.R;
    if (!R.cartes || !R.soir || !R.soir.chance || R.enCours || V.ecran === 'direct' || (R.phase !== 'bureau' && R.phase !== 'feuille')) return false;
    modeDuMatch = 'jouer-cartes';
    if (R.phase === 'bureau' && ouvrirLeBallottage(S, { match: true })) return suivre();
    if (ouvrirLeRenfort(S)) return suivre();
    lancerAuxCartes();
    return false;
  },
  // l'ouverture d'une pochette ou d'une récompense : déchirer, retourner, tout retourner, puis la suite
  'ouvrir-dechirer': v => ouvrirUnPeu('ouvrir-dechirer', v),
  'ouvrir-retourner': v => ouvrirUnPeu('ouvrir-retourner', v),
  'ouvrir-tout': v => ouvrirUnPeu('ouvrir-tout', v),
  'ouvrir-suite': () => { V.ouverture = null; },
  continuer: () => { continuer(S); return suivre(); },
  'match-de-serie': () => { allerAuMatchDeSerie(S); return suivre(); },
  'duel-serie': v => { V.duelSerie = v; },
  // les portes, l'échange
  'rien-signer': () => { apresLesPortes(S); return suivre(); },
  // Une carte de la pochette mixte (V35) : la garder ou la laisser.
  'garder-carte': v => { if (garderLaCarte(S, Number(v))) { jouerSon('valide'); garder(); } else jouerSon('refus'); },
  'vers-echange': v => {
    const x = [...(S.R.portes.pochette ? [null] : S.R.portes.clubs)].flatMap(c => (c ? S.clubs.find(k => k.s === c.s && k.t === c.t).pool : S.pochette || [])).find(p => getPlayerKey(p) === v);
    if (x) Object.assign(V, { ecran: 'echange', arrivant: x, ...(S.R.portes.pochette && V.largeur !== 'large' ? { sortant: null, geste: false } : {}) });
  },
  sortant: v => { V.sortant = v; },
  // Le geste de ta carte de run à la signature (V35) : le prendre ou le laisser.
  geste: () => { V.geste = !V.geste; },
  'fermer-echange': () => { V.ecran = null; },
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
  relancer: () => { if (relancerLesPortes(S)) { jouerSon('donne'); garder(); Object.assign(V, { joueur: null, sortant: null, geste: false }); if (document.activeElement) document.activeElement.blur(); } },
  // le bilan, le marché du quart
  'apres-bilan': () => {
    apresLeBilan(S); return suivre();
  },
  // La carte à monter : la première touche prend celui qui avance le plus ton banc, les suivantes passent au suivant.
  'choix-montee': v => { V.montee = v; },
  'voir-montee': () => { const c = aMonter(S); if (!c.length) return; V.montee = getPlayerKey(c[(Math.max(0, c.findIndex(x => getPlayerKey(x.p) === V.montee)) + 1) % c.length].p); },
  'monter-au-marche': v => { const p = joueurDe(v); if (p && monterAuMarche(S, p)) { jouerSon('recompense'); V.montee = null; garder(); } else jouerSon('refus'); },
  'acheter-piece': v => { if (acheterLaPiece(S, v, V.sort || null)) { jouerSon('recompense'); V.piece = null; V.sort = null; garder(); } else jouerSon('refus'); },
  'quitter-marche': () => { quitterLeMarche(S); return suivre(); },
};
async function ouvrirLaPochette(cle) {
  const R = S.R, vus = new Set(R.vus);
  montrer(sceneAttente('On ouvre la pochette…'));
  const r = await tirerJoueursDuPack(cle, { graine: `${R.graine}:pochette`, n: R.achats, params: { poste: 'F' }, saisons: [...SHARDS.keys()], shard: shardCharge, libre: p => !vus.has(getPersonKey(p)) }).catch(() => null);
  // Dans la bêta, la pochette est mixte : ses cartes vont à ta collection (l'album), qui se garde tout de suite.
  const J = R.cartes ? V.J || collectionNeuve() : null;
  if (!r || !r.cartes.length || !acheterLaPochette(S, cle, r.cartes.map(x => x.p), J)) { jouerSon('refus'); return rendre(); }
  if (J) garderLeJeu(J);
  jouerSon('donne');
  garder();
  entrer();
}
/* Les gestes qui se jouent sans run : le départ, le Club, le solde. */
const SANS_RUN = new Set(['coach', 'prendre-coach', 'quitter', 'reessayer', 'cran', 'club', 'fermer-club', 'page', 'album-seg', 'album-page', 'voir-carte', 'voir-voie', 'ouvrir-voie', 'voir-atout', 'prendre-atout', 'activer-atout', 'choisir-coach', 'piece-depart', 'saison', 'posee', 'verrou', 'rayon', 'voir-objet', 'prendre-objet', 'solde-depart', 'solde-club', 'run-neuve']);
function geste(a, v) {
  if (!GESTES[a] || (!S && !SANS_RUN.has(a))) return;
  jouerSon('tap');
  if (a !== 'abandonner') V.sur = false;
  if (GESTES[a](v) !== false) rendre();
}
