/*
 * L'ÉCRAN « NOUVELLE PARTIE » (docs/refonte-v48-nouvelle-partie.md ; JP, 30 déc. 2026, sur maquette : « Oui, comme sur l'image ») : les
 * menus du 82-0 et de Sur table, sur le cadre des autres modes (js/cadre.js). On compose un brouillon, puis le bouton du pied lance.
 *
 * DEUX INVARIANTS. (1) Un réglage de PARTIE ne touche jamais `G` avant le bouton du pied, et UN SEUL `demarrerPartie()` part par clic :
 * `occupe` tient la porte pendant que les shards chargent, l'écran reste ouvert. (2) Un réglage qui, changé, oblige à jeter l'alignement
 * est un réglage de PARTIE ; ceux des options peuvent changer au milieu d'un tour sans rien perdre.
 */

import { state } from './data.js';
import { cadre, eq, imageDuMode, page, peindre } from './cadre.js';
import { chargerTable } from './charge-table.js';
import { FRANCHISES, saisonsDeFranchise } from './franchises.js';
import { getTeamBand, getTeamLogoHtml } from './logos.js';
import { MODES, modeDe, casesDuMode, REROLLS } from './sim.js';
import { ouvrirChoix } from './gerant.js';
import { identitesOffertes, IDENTITES } from './identites.js';
import { auHasard as rnd, money, pluriel } from './util.js';
import { rangeeInstaller, installer, surInvite } from './garde.js';
import { pleinEcranPossible, installeEnPleinEcran } from './plein-ecran.js';
import { $, G, closeModal, demarrerPartie, normRepechage, openModal, render, saveGame, saveOpts, setOption, signes, toast } from './game.js';

const C = cadre('np');
let el = null, auTitre = null;            // l'écran ; ce que ‹ rouvre quand on vient du menu
let pas = 'menu';                          // 'menu', ou 'clubs' : toutes les franchises
let facon = 'rapide';                      // Sur table : 'rapide' ou 'tournoi'
let venuDuMenu = false, occupe = '';       // `occupe` : ce que le bouton dit pendant que ça charge

/*
 * « AU HASARD » (S78). JP : *ajouter random au mode saison années ou au mode
 * piger dans une équipe seulement*. La saison de la ligue et la franchise du
 * repêchage peuvent se laisser au dé : le tirage se fait AU DÉPART, une fois,
 * et le toast le dit. La partie porte ensuite la vraie saison, la vraie
 * franchise — la sauvegarde ne connaît jamais « au hasard ».
 */
const HASARD = 'HASARD';
function resoudreHasard(b) {
  const mots = [];
  if (b.epoque === HASARD) { b.epoque = rnd(state.index.seasons); mots.push(`la saison ${b.epoque}`); }
  if (b.repechage === 'FRANCHISE' && b.franchise === HASARD) {
    b.franchise = rnd(Object.keys(FRANCHISES).filter(k => saisonsDeFranchise(k, state.index.seasons).length));
    mots.push(FRANCHISES[b.franchise].nom);
  }
  return mots;
}

/* La saison du match rapide : celle que l'écran montre, le dé jeté. */
export function epoqueDuBrouillon() { const b = { ...G.brouillon }; resoudreHasard(b); return b.epoque; }

/** Les valeurs de départ viennent de l'état VIVANT, jamais des préférences. */
const semer = () => ({ mode: G.mode, epoque: G.epoque, repechage: G.repechage, franchise: FRANCHISES[G.franchise] ? G.franchise : 'MTL', bonus: G.bonus });
const enPartie = () => !G.done && G.tirage.length > 0;

/**
 * Ce que le bouton du pied va faire : RIEN (rien n'est signé et rien n'a
 * changé — on referme), BONUS (le seul réglage qui ne touche pas au
 * repêchage : on garde l'alignement) ou DEMARRER.
 */
function actionDuBouton(b) {
  const memeRepechage = b.mode === G.mode && b.epoque === G.epoque && b.repechage === G.repechage
    && (b.repechage !== 'FRANCHISE' || b.franchise === G.franchise);
  if (!enPartie() || !memeRepechage) return 'DEMARRER';
  // Une partie encore vide qui n'a pas choisi son identité (S73) repart avec le
  // choix — même quand on ne bascule que le mode bonus : rien n'est perdu.
  if (!signes().length && G.identite === undefined) return 'DEMARRER';
  if (b.bonus !== G.bonus) return 'BONUS';
  return signes().length ? 'DEMARRER' : 'RIEN';
}

/*
 * LE FORMAT D'UN MODE NE DÉTEINT PAS SUR L'AUTRE (la revue du 82-0, 21 déc. 2026 : la Nouvelle partie du 82-0 s'ouvrait en Express, hérité
 * d'un tournoi de Sur table). Le 82-0 et Sur table partagent `G.mode` ; chacun garde ici le sien (format et tirage), lu de la partie vivante
 * à chaque ouverture, et l'autre mode part du sien, ou de Complet · Vestiaire s'il n'a jamais été joué.
 */
const CLE_MODES = 'cap82_mode_par_bonus';
const lireModes = () => { try { return JSON.parse(localStorage.getItem(CLE_MODES)) || {}; } catch { return {}; } };
function modePour(bonus) {
  const m = lireModes(), vivant = G.bonus === 'TABLE' ? 'TABLE' : 'SAISON';
  if (G.tirage.length || G.done) { m[vivant] = G.mode; try { localStorage.setItem(CLE_MODES, JSON.stringify(m)); } catch { /* le stockage est plein */ } }
  return bonus === vivant ? G.mode : (MODES[m[bonus]] ? m[bonus] : 'CLASSIQUE');
}

/* ---------- l'écran ---------- */

/* Les choix d'une ligne, dans l'ordre des flèches : [valeur, son mot, ce que ça fait]. */
const taille = (mode, mot) => `${casesDuMode(mode).length} ${mot}, ${money(MODES[mode].cap)}`;
const FORMATS = [['COMPLET', 'Complet', taille('CLASSIQUE', 'joueurs')], ['EXPRESS', 'Express', taille('EXPRESS', 'cases')]];
const TIRAGES = [['VESTIAIRE', 'Vestiaire', `Une équipe, ${REROLLS.season + REROLLS.team + REROLLS.pass} relances`], ['LOTO', 'Loto', `Trois équipes, ${MODES.LOTO.relances} relances`]];
const TAILLES = [['ECLAIR', 'Éclair', 'Une période de 24 tours'], ['COMPLET', 'Complet', 'Trois périodes de 14 tours']];
const REPECHAGES = [['TOUTES', 'Toutes', 'L\'équipe de rêve'], ['SAISON', 'La saison', 'Les clubs de l\'année'], ['FRANCHISE', 'Une franchise', 'Toute son histoire']];
const ligues = () => [['', 'Toutes'], ...state.index.seasons.slice().reverse().map(x => [x, x]), [HASARD, 'Au hasard']];
/* Sans ligue fixée, « la saison » ne veut rien dire : ce choix n'existe pas. */
const repechages = b => REPECHAGES.filter(([v]) => v !== 'SAISON' || b.epoque);
const repechageDe = b => (b.repechage === 'SAISON' && !b.epoque ? 'TOUTES' : b.repechage);
const LES_FRANCHISES = Object.entries(FRANCHISES).sort((a, b) => a[1].nom.localeCompare(b[1].nom, 'fr')).map(([k]) => k);
/* L'écusson et les couleurs d'une franchise : ceux de son dernier club (les Golden Seals n'ont pas de code à eux). */
const dernier = k => FRANCHISES[k].codes.at(-1)[0];
const court = k => FRANCHISES[k].nom.split(/ (?:de |des |du |d')/)[0];
const suivant = (L, ici, sens) => L[(L.findIndex(x => x[0] === ici) + sens + L.length) % L.length][0];
const ligneDe = (mot, L, ici, g) => { const x = L.find(c => c[0] === ici); return C.ligne(mot, x[2], x[1], g); };

const ligneLigue = b => C.ligne('Ligue', b.epoque === HASARD ? 'Le dé la choisit au départ' : b.epoque ? 'La Coupe cette année-là' : `${state.index.seasons.length} saisons mêlées`, b.epoque || '', 'ligue', ligues());
function lignesDuRepechage(b) {
  const M = MODES[b.mode], F = FRANCHISES[b.franchise], parFranchise = repechageDe(b) === 'FRANCHISE';
  return ligneDe('Alignement', FORMATS, M.format, 'format') + ligneDe('Tirage', TIRAGES, M.tirage, 'tirage') + ligneLigue(b) + ligneDe('Repêchage', repechages(b), repechageDe(b), 'repechage')
    + (parFranchise ? C.clubs([F ? { k: 'f', qui: 'La franchise', nom: court(b.franchise), ecu: getTeamLogoHtml(dernier(b.franchise), 38), dit: F.lignee || F.nom, band: getTeamBand(dernier(b.franchise)), saison: '' }
      : { k: 'f', qui: 'La franchise', nom: 'Au hasard', ecu: '🎲', dit: 'Le dé la choisit au départ', band: { bg: 'var(--ardoise-case)', ink: 'var(--encre)' }, saison: '' }]) : '');
}

/* Le pied d'un repêchage. Une partie entamée se reprend ; ce que le bouton plein efface est écrit dessus. */
function piedDuRepechage(b) {
  const n = signes().length, act = actionDuBouton(b), efface = act === 'DEMARRER' && enPartie() && n > 0;
  const mot = occupe || (efface ? 'Recommencer' : act === 'BONUS' ? 'Garder mon équipe' : b.bonus === 'TABLE' ? 'Repêcher ton équipe' : 'Commencer');
  return C.pied(efface ? C.bouton('reprendre', 'Reprendre', { eteint: !!occupe }) : '', C.bouton('lancer', mot, { plein: true, eteint: !!occupe, note: occupe ? '' : efface ? `efface ${pluriel(n, 'joueur')}` : act === 'BONUS' ? 'rien n\'est effacé' : '' }));
}

function dessiner() {
  const b = G.brouillon, table = b.bonus === 'TABLE', titre = table ? 'Sur table' : 'Le 82-0';
  if (pas === 'clubs') {
    peindre(el, pas, C.tete({ retour: 'recule', dit: 'Revenir', titre: 'La franchise', sous: titre })
      + `<div class="cd-corps"><div class="cd-lecture">${C.grille('f', LES_FRANCHISES.map(k => ({ v: k, nom: court(k), ecu: getTeamLogoHtml(dernier(k), 38), ici: k === b.franchise })), 'Les franchises')}</div></div>`
      + C.pied(C.bouton('de', 'Une franchise au hasard')));
    const ici = el.querySelector('.cd-grille [aria-pressed="true"]');
    if (ici) { ici.style.cssText = eq(getTeamBand(dernier(b.franchise))); ici.focus(); }
    return;
  }
  const rapide = table && facon === 'rapide', duree = ligneDe('Format', TAILLES, G.formatTable, 'taille');
  const menu = table ? C.rangee([['facon', 'rapide', 'Match rapide', rapide], ['facon', 'tournoi', 'Tournoi', !rapide]], 'Ce qu\'on joue') + duree
    + (rapide ? ligneLigue(b) + C.ligne('Les clubs', 'Au hasard, ou ton équipe si elle est complète') : lignesDuRepechage(b)) : lignesDuRepechage(b);
  peindre(el, pas, C.tete({ retour: 'fermer', dit: 'Retour', titre, sous: rapide ? 'Match rapide' : table ? 'Tournoi' : 'Nouvelle partie', aide: { geste: 'aide', dit: 'Comment on joue' } })
    + `<div class="cd-corps">${page(table ? imageDuMode('img/affiches/table.webp', '60% 50%') : imageDuMode('img/actions/8475167.webp', '50% 20%'), menu)}</div>`
    + (rapide ? C.pied(C.bouton('rapide', occupe || 'Au jeu', { plein: true, eteint: !!occupe })) : piedDuRepechage(b)));
}

/* ---------- les gestes ---------- */

function toucher({ np: g, v }) {
  const b = G.brouillon, sens = Number(v);
  if (!b || occupe) return undefined;
  if (g === 'fermer') return closeModal('partieModal');
  if (g === 'aide') return commentOnJoue();
  if (g === 'reprendre') return sortir();
  if (g === 'rapide') return jouerRapide();
  if (g === 'lancer') return lancer();
  const M = MODES[b.mode];
  // Le mode est le PRODUIT des deux : la clé se compose une seule fois, ici.
  if (g === 'format') b.mode = modeDe(suivant(FORMATS, M.format, sens), M.tirage);
  else if (g === 'tirage') b.mode = modeDe(M.format, suivant(TIRAGES, M.tirage, sens));
  else if (g === 'taille') setOption('formatTable', suivant(TAILLES, G.formatTable, sens));
  else if (g === 'ligue') b.epoque = suivant(ligues(), b.epoque || '', sens) || null;
  else if (g === 'repechage') { b.repechage = normRepechage(suivant(repechages(b), repechageDe(b), sens)); }
  else if (g === 'voisin') b.franchise = suivant(LES_FRANCHISES.map(k => [k]), b.franchise, FRANCHISES[b.franchise] || sens > 0 ? sens : 0);
  else if (g === 'choisir') pas = 'clubs';
  else if (g === 'recule') pas = 'menu';
  else if (g === 'prendre' || g === 'de') { b.franchise = g === 'de' ? HASARD : v; pas = 'menu'; }
  else if (g === 'facon') facon = v;
  return dessiner();
}

/* On entre dans la partie : ‹ ne rouvre plus le menu. */
function sortir() { venuDuMenu = false; closeModal('partieModal'); }

async function pendant(mot, faire) {
  occupe = mot;
  dessiner();
  try { await faire(); } finally { occupe = ''; if (G.brouillon) dessiner(); }
}

/* LE MATCH RAPIDE : il n'applique rien à la partie, il ouvre un match (js/modes-table.js). */
export const jouerRapide = () => pendant('Tirage des clubs…', async () => { const m = await chargerTable('rapide-table'); venuDuMenu = false; await m.jouerExhibition(); });

/* LE SEUL endroit d'où part une partie neuve. */
async function lancer() {
  const b = { ...G.brouillon };
  // Le dé se jette ici, une fois : une partie « au hasard » repart toujours.
  const auHasard = resoudreHasard(b), act = auHasard.length ? 'DEMARRER' : actionDuBouton(b);
  if (act === 'RIEN') { sortir(); return; }
  if (act === 'BONUS') {
    // Le mode ne touche pas au repêchage : l'alignement à moitié bâti le reste. Tout se redessine : la carte, le tri et les tuiles en dépendent.
    G.bonus = b.bonus;
    sortir();
    saveOpts(); saveGame(); syncOptionsUI(); render();
    toast(b.bonus === 'TABLE'
      ? 'Sur table : ton alignement ira jouer un tournoi de six clubs sur un plateau.'
      : 'Le 82-0 : 82 matchs d\'un coup, puis les séries.');
    return;
  }
  await pendant('La roulette part…', async () => {
    try {
      // Le mot ne dit que ce qu'on ne voit pas (1.0, J2-6g) : le hasard qui a choisi, ou une partie en cours qu'on vient d'effacer.
      const effacee = !G.done && signes().length > 0;
      // L'identité se choisit AVANT la roulette, par-dessus cet écran ; le 82-0, c'est juste les joueurs, il n'en a pas.
      const choix = b.bonus === 'TABLE' ? await choisirIdentite() : null;
      await demarrerPartie({ ...b, identite: choix });
      sortir();
      if (auHasard.length || effacee) toast(`${auHasard.length ? `🎲 Le hasard a choisi ${auHasard.join(' et ')}. ` : ''}${MODES[b.mode].nom}${b.epoque ? ` · ${b.epoque}` : ''}${b.repechage === 'FRANCHISE' && FRANCHISES[b.franchise] ? ` · ${FRANCHISES[b.franchise].nom}` : ''} : la roulette repart à zéro.`);
    } catch {
      toast('Impossible de charger cette saison. Réessaie ou change de ligue.');
    }
  });
}

/* ---------- ouvrir, fermer ---------- */

/* `titre` rouvre le menu : ‹, Échap et le retour d'Android y ramènent quand on en vient. */
export function brancherNouvellePartie(titre) {
  const modal = $('partieModal');
  el = modal.firstElementChild;
  auTitre = titre;
  modal._auFermer = () => { G.brouillon = null; if (venuDuMenu) { venuDuMenu = false; auTitre(); } };
  el.addEventListener('click', ev => { const x = ev.target.closest('[data-np]'); if (x) toucher(x.dataset); });
  el.addEventListener('change', ev => { if (ev.target.dataset.liste === 'ligue' && !occupe) { G.brouillon.epoque = ev.target.value || null; dessiner(); } });
}

/* `bonus` : le mode choisi au menu. Sans lui (la fin d'une partie), celui qu'on vient de jouer. */
export function ouvrirNouvellePartie(bonus = null) {
  G.brouillon = semer();
  venuDuMenu = !!bonus;
  if (bonus) { G.brouillon.bonus = bonus; G.brouillon.mode = modePour(bonus); }
  pas = 'menu'; occupe = '';
  facon = bonus && !(enPartie() && signes().length) ? 'rapide' : 'tournoi';
  dessiner();
  openModal('partieModal');
}

/* COMMENT ON JOUE, EN CINQ CARTES (S74) : la boucle entière, à lire, par-dessus « Nouvelle partie » qui reste là dessous. */
const commentOnJoue = () => ouvrirChoix({
  ico: '❓', titre: 'Comment on joue', cartes: true, lecture: true, genre: 'aide', fermable: true, motFermer: 'Compris !',
  recit: 'Cap 82-0, c\'est bâtir une équipe de vrais joueurs et aller chercher la Coupe. Balaie les cartes.',
  options: [
    { cle: 'a1', niveau: 1, ico: '🎰', nom: '1. Repêche', type: 'La roulette', texte: 'Elle sort une saison et un vrai club de la LNH. Dans son vestiaire, tu piges un joueur.' },
    { cle: 'a2', niveau: 2, ico: '💰', nom: '2. Le plafond', type: '23 joueurs', texte: 'Signe-les tous sous le plafond salarial : trouver les aubaines, c\'est le métier.' },
    { cle: 'a3', niveau: 2, ico: '🏒', nom: '3. Tes lignes', type: 'L\'alignement', texte: 'Chaque joueur à sa case. Les badges qui s\'accordent font une ligne qui joue ensemble ; un joueur mal placé rend moins.' },
    { cle: 'a4', niveau: 3, ico: '⏩', nom: '4. La saison', type: '82 matchs', texte: 'Elle se joue d\'un coup. Ton classement dit si ton équipe tient.' },
    { cle: 'a5', niveau: 4, ico: '🏆', nom: '5. La Coupe', type: 'Le but', texte: 'Les séries se regardent match par match. La Coupe est le vrai but ; le 82-0, le Graal.' },
  ],
  onChoix: () => {},
});

/*
 * LE CHOIX DE L'IDENTITÉ (S73), en plein écran et en cartes : trois
 * identités tirées au hasard, ou « Pas de préférence ». Il se prend AVANT la
 * première roulette, pour que le tout premier tour la porte déjà.
 */
export function choisirIdentite() {
  return new Promise(resolve => {
    ouvrirChoix({
      ico: '🧬', titre: 'Ton identité', cartes: true, genre: 'identite', fermable: true, motFermer: 'Pas de préférence',
      recit: 'Avant le premier tour, une carte qui colore tout ton repêchage : la roulette sortira plus souvent ce genre de joueurs — plus souvent, pas toujours. Touche celle que tu veux.',
      options: identitesOffertes().map(k => ({ cle: k, niveau: IDENTITES[k].niveau, ico: IDENTITES[k].ico, nom: IDENTITES[k].nom,
        type: 'Identité · tout le repêchage', texte: IDENTITES[k].texte })),
      onChoix: k => resolve(k),
      onFerme: () => resolve(null),
    });
  });
}

/* « Installer le jeu » (js/garde.js) : le bouton, ou le geste à faire ; cachée dans le jeu installé. */
function majInstaller() {
  const r = rangeeInstaller(), rangee = $('installerRow'), b = $('installerBtn');
  rangee.hidden = !r;
  if (!r) return;
  rangee.querySelector('span').textContent = r.texte;
  b.hidden = !r.bouton;
  b.onclick = installer;
}
surInvite(majInstaller);


/* Les segments des options et de l'alignement montrent la valeur en cours. */
export function syncOptionsUI() {
  majInstaller();
  const cur = {
    stats: G.statsProrata ? 'prorata' : 'real',
    salary: G.salaryMode,
    onlyFit: G.onlyFit ? 'on' : 'off',
    poolView: G.poolView,
    palette: G.palette,
    sons: G.sons ? 'on' : 'off',
    pleinEcran: G.pleinEcran ? 'on' : 'off',
    niveauTable: G.niveauTable,
    // L'onglet de l'Effectif (un état d'écran, pas un réglage) : sans lui, chaque toucher éteignait les quatre boutons.
    effectif: document.body.dataset.effectif || 'F',
  };
  // Le plein écran ne se montre que là où le navigateur le sait faire, et pas dans le jeu installé qui s'y ouvre déjà (js/plein-ecran.js).
  const pe = document.querySelector('#optionsModal [data-opt="pleinEcran"]');
  if (pe) pe.closest('.opt-row').hidden = !pleinEcranPossible() || installeEnPleinEcran();
  document.querySelectorAll('.seg').forEach(seg => {
    seg.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.val === cur[seg.dataset.opt]); });
  });
}
