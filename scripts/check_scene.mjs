/*
 * LES SCÈNES DU ROGUE, DU TÉLÉPHONE À L'ORDINATEUR (V30, docs/refonte-v30-2.md § 3.8, § 9 ; JP, 16 nov. 2026 : *bureau EHM,
 * match illustré* ; V31, docs/refonte-v31.md § 9 ; JP, 25 nov. 2026 : *tout le Rogue en fluide*). Un robot
 * (scripts/lib/run_robot.mjs) joue des saisons par les fonctions du jeu et garde une sauvegarde à chaque sorte de scène ;
 * Chromium ouvre chacune par le menu (« Le Rogue ») comme une partie reprise, et on mesure.
 *
 * À 390 × 844, TOUTES LES SCÈNES :
 *   1. les scènes du devis sont toutes là : le départ, les pièces, le repêchage, la vue du quart, Ce soir (l'accueil : le
 *      match), ses vues (les clubs, à surveiller, le duel) et les onglets du bureau (l'alignement, un joueur tenu, le banc,
 *      la masse, le classement, les meneurs, les gardiens de la ligue, la cédule, la page d'un club, mon club, ses gardiens,
 *      ses matchs, un match passé), les pochettes, la pause, l'affiche posée (le duel), le résultat et ses trois vues, la
 *      pièce d'un rival battu, les trois portes, la porte ouverte, l'échange, le bilan, le marché du quart, les séries et
 *      leur match, la fin ; et celles d'entre deux runs, ouvertes d'un méta semé (le départ et ses crans, le Club et ses
 *      pages, l'Album d'un cartable semé, le solde, une run d'avant qui s'arrête) ;
 *   2. aucune scène ne fait défiler la page, et rien du site ne dépasse ; une boîte nommée (`data-defile`) défile à sa
 *      place, jamais dans une autre, et de côté seulement si c'est un tableau de stats (son nom figé à gauche, sa tête en
 *      haut) ; un milieu qui ne défile pas ne coupe rien de ce qu'il porte ;
 *   3. l'en-tête est toujours au même endroit (son écusson et ses cœurs au même pixel) ;
 *   4. chaque cible fait 44 × 44 (scripts/lib/cibles.mjs), et tient dans l'écran ;
 *   5. aucun panneau ne passe sous les boutons du bas ni sous les onglets ;
 *   6. le classement montre les trente-deux clubs, la ligne des séries, et s'ouvre sur ton club ;
 *   7. une scène neuve ne pose rien au pixel, et son bouton qui avance est dans le bas, à l'écran ;
 *   8. aucune erreur de page.
 * À CINQ AUTRES ÉCRANS (360 × 640, 820 × 1180, 844 × 390, 1366 × 650, 1440 × 900), LE SOIR — du résultat d'hier à celui de
 * ce soir par Ce soir, ses vues et les onglets : les mêmes mesures, puis ce que chaque écran promet (à 360 × 640 rien ne
 * rapetisse et un tableau garde sa place ; à la tablette deux colonnes ; à l'ordinateur trois colonnes, tes vingt-trois
 * sans défiler, quatorze colonnes sans glisser, une ligne qui répond au survol). À 390 × 844, 820 × 1180 et 1440 × 900,
 * aucun milieu ne défile hors d'un tableau — sauf Ce soir un matin de deux nouvelles ou plus, où ce qui se décide reste
 * au-dessus du pli. À DEUX ÉCRANS DE PLUS (1280 × 720, 1920 × 1080), Ce soir et ses vues.
 * CE SOIR (V34, docs/refonte-v34.md § 9), de sauvegardes FABRIQUÉES d'un soir ordinaire (un, deux, cinq blessés de la
 * veille ; les pochettes du quart ouvertes) : à 390 × 844 il tient sans défiler un soir ordinaire, un soir de duel et un
 * matin d'une nouvelle ; un matin de deux nouvelles, le filet et le geste du match restent au-dessus du pli ; à 360 × 640,
 * ta chance, le filet et le geste aussi ; ta chance n'est dans aucune autre scène ; la ligne des pochettes est là tant
 * qu'il en reste une ce quart, et l'étal s'ouvre de là, de tes jetons et de la Masse ; aucune liste coupée en silence
 * (leurs quatre trios, leurs trois paires, leur gardien ; une ligne de nouvelles nomme chacun ou dit combien il en reste).
 * ET CE QUI S'OUVRE DU SOIR (V31, tranche 2, docs/refonte-v31-2.md) — les pochettes, les trois portes, la porte ouverte,
 * l'échange, la pièce gagnée, une histoire, le ballottage — aux mêmes écrans : ce qu'on te tend et ton côté côte à côte
 * quand l'écran est large ou couché, d'un trait sinon ; les portes en rangée large ; une porte montre plus de joueurs quand
 * il y a la place (de front par la largeur, en rangées par la hauteur), sa tuile revient à la première page ; aucune carte
 * ne passe 190 px ; aucun texte d'étal n'est coupé ; ce qui décide est à l'écran sans défiler (la tuile des autres, les
 * « Prendre » d'une histoire dans le bas, le plafond d'après sur « Signer ») ; Échap à une pochette payée ouvre la pause ; au
 * clavier, on arrive aux portes sur une porte.
 * Le ballottage et une histoire s'ouvrent si une des saisons jouées en garde une sauvegarde ; sinon ils s'impriment absents.
 * LA BÊTA À CARTES (V36, tranche 4, docs/refonte-v36-banque-de-cartes.md § 3.5 et § 9) : une run · bêta du robot, ouverte par
 * le menu ; la pochette ouverte dit sous chaque carte qui la porte chez toi (« Chez toi : … »), rien n'en dépasse ; la fiche
 * du plan dans Alignement › Cartes et avant de jouer : aperçu, confirmation, retour et séquence.
 *
 *   node scripts/check_scene.mjs http://localhost:8000 [dossier]     (neuf minutes ; une capture par scène dans le dossier,
 *                                                                     et une par scène et par écran ; `NETTETE=2` : nettes)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';
import { ciblesTropPetites } from './lib/cibles.mjs';
import { jouerLaRun, DONNEES, rouvrir } from './lib/run_robot.mjs';
import { creerLaRun, figer, medaillesDe, histoireDuJour, trouDuSoir, retoursDuJour, intentionCeSoir, RUN,
  continuer, masseDe, prixDe, espaceDe, resteDe, matchNo, soirsAPoser, siTenu, refusDe, accordsDe, offresVues, reclamer, dernierMatch, matchPasse, joueurDeLaRun,
  apresLeBilan, aMonter, editionDe, signesDe, allerAuMatchDeSerie, ouvrirLeRenfort, renfortDu,
  acheterLaPochette, masseApres, sortantsPour, gesteDeSignature, prixDeLaRelance } from '../js/run.js';
import { CASES_DU_BANC, PIECES, poserLaPiece, compteDe, marcheDe, forceDeLaPiece } from '../js/pieces.js';
import { lignesDeLaPiece, poserClubLu } from '../js/impact.js';
import { EDITIONS, NOM_VARIANTE } from '../js/rarete.js';
import { SLOTS, getPlayerKey, getPersonKey } from '../js/sim.js';
import { estD } from '../js/util.js';
import { PRIX_PIECE } from '../js/actes.js';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;

const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
const LARGEUR = 390, HAUTEUR = 844;
/*
 * Les sauvegardes voulues, et les gestes qui mènent de chacune à d'autres scènes : [la scène, ses gestes]. Un geste est
 * [a] ou [a, v]. En mouvement réduit, « Au match » va droit au résultat : le direct (js/direct.js) s'éprouve dans `essai_run`.
 */
const ONGLETS = [['l\'alignement', [['onglet', 'alignement']]], ['l\'alignement, un joueur tenu', [['case']]], ['l\'alignement, deux joueurs face à face', [['case', '3']]], ['l\'alignement, tous les chiffres', [['lacher'], ['chiffres', 'tout']]], ['le banc', [['seg-a', 'banc']]], ['la masse', [['onglet', 'masse']]],
  ['le classement', [['onglet', 'ligue']]], ['les meneurs', [['seg-l', 'meneurs']]], ['les meneurs, triés par le +/−', [['tri-l', 'pm']]], ['les gardiens de la ligue', [['seg-l', 'gardiens']]], ['la cédule', [['seg-l', 'cedule']]],
  ['la page d\'un club', [['seg-l', 'classement'], ['comparer-club', '3'], ['detail-bureau'], ['club-vu', '3']]], ['mon club', [['fermer-club-vu'], ['onglet', 'club']]], ['mon club, trié par les buts', [['tri', 'b']]],
  ['mes gardiens', [['seg-c', 'gardiens']]], ['mes matchs', [['seg-c', 'matchs']]], ['un match passé', [['match-vu', '0']]], ['un match passé, sa feuille', [['seg-m', 'feuille']]],
  ['les pochettes', [['fermer-match-vu'], ['onglet', 'bureau'], ['etal']]], ['qui tu donnes', [['vers-don']]], ['la pause', [['fermer-don'], ['fermer-etal'], ['pause']]]];
const SUITES = {
  pieces: [],
  repechage: [],
  quart: [['Ce soir, le premier soir du quart', [['vue']]]],
  resultat: [['le résultat, les chiffres', [['seg-r', 'chiffres']]], ['le résultat, la feuille', [['seg-r', 'feuille']]], ['Ce soir', [['continuer']]], ...ONGLETS,
    ['Ce soir, les clubs', [['reprendre'], ['vue', 'clubs']]], ['Ce soir, à surveiller', [['vue', 'surveiller']]], ['la vue du quart, rouverte', [['vue', ''], ['vue', 'quart']]],
    ['Ce soir, l\'affiche posée', [['vue', ''], ['affiche', '1']]], ['Ce soir, le duel', [['vue', 'duel']]], ['le résultat d\'une affiche', [['vue', ''], ['jouer']]]],
  piece: [['la pièce d\'un rival battu', [['continuer']]]],
  portes: [['l\'échange', [['vers-echange']]]],
  bilan: [['le marché du quart', [['apres-bilan']]], ['le marché, une pièce et sa montée', [['voir-piece'], ['choix-montee']]]],
  elite: [['Ce soir, l\'élite, l\'enjeu mis', [['enjeu', '1']]]],
  histoire: [['une histoire', [['ouvrir-histoire']]]],
  ballottage: [],
  trou: [['le ballottage, de sa ligne rouge', [['ballottage']]]],
  serie: [['les séries', [['continuer']]], ['mon club, en séries', [['onglet', 'club']]], ['mon club, en séries, la saison', [['seg-p', 'saison']]], ['Ce soir, en séries', [['onglet', 'bureau'], ['match-de-serie']]], ['Ce soir, en séries, les clubs', [['vue', 'clubs']]], ['les séries, de retour', [['vue', ''], ['retour-tableau']]]],
  fin: [['le Club, après une run', [['club']]]],
};
const NOMS = { pieces: 'le repêchage d\'un club imposé', repechage: 'le repêchage', quart: 'la vue du quart', resultat: 'le résultat', piece: 'le résultat, un rival battu', portes: 'les trois portes', bilan: 'le bilan du quart',
  elite: 'Ce soir, l\'élite', histoire: 'Ce soir, une histoire', ballottage: 'le ballottage', trou: 'Ce soir, un trou', serie: 'le résultat, en séries', fin: 'la fin de run' };
const FACULTATIVES = ['histoire', 'ballottage', 'elite', 'trou'];

/* ---------- les sauvegardes : une par sorte de scène, tirées de vraies saisons ---------- */
const saves = {}, soirs = {}, copie = x => JSON.parse(JSON.stringify(x));
const garde = (nom, S) => { if (nom in SUITES && !saves[nom]) saves[nom] = copie(figer(S)); };
// Une équipe éliminée en première ronde suffit pour les scènes, mais ne fournit ni ronde gagnée ni renfort.
const SOIRS_TEMOINS = ['ronde', 'finale', 'gagne', 'perdu', 'bilan'];
const aTrouver = () => Object.keys(SUITES).some(k => k !== 'pieces' && !saves[k]) || SOIRS_TEMOINS.some(k => !soirs[k]) || !pretCible;
// Le résultat d'un soir ordinaire attend le lendemain matin : il se garde si ce matin-là n'a aucune nouvelle (Ce soir se mesure d'abord sans elles).
let candidat = null, duelCible = null, pretCible = null;
// Du ballottage, le premier des joueurs offerts qui s'accorde avec quelqu'un.
function pretAccorde(source) {
  for (let k = 0; ; k++) {
    const S = rouvrir(source), o = offresVues(S)[k]; if (!o) return null;
    reclamer(S, o);
    const pret = SLOTS.find(s => s.extra && S.roster[s.i]), joueur = pret && S.roster[pret.i], accord = accordsDe(S).flat().find(x => x.a === joueur || x.b === joueur);
    if (accord) return { S, accord, joueur, pret };
  }
}
// Les graines 1 et 2 donnent les scènes du bureau ; la 5 va jusqu'à la Coupe. Garder 3 et 4 en réserve.
for (const g of [1, 2, 5, 3, 4]) {
  if (!aTrouver()) break;
  candidat = null;
  await jouerLaRun('malin', g, { beta: true, espion: (m, S) => {
    const R = S.R;
    if (m === 'repeche' && R.rep && R.rep.tour === 6) garde('repechage', S);
    else if (m === 'quart' && R.quart.n === 1) garde('quart', S);
    else if (m === 'bureau' && !R.series && R.soir) {
      if (!duelCible && R.soir.sorte === 'rival' && R.quart.lu) {
        const cible = intentionCeSoir(S)?.cible;
        const cas = cible && SLOTS.find(s => !s.extra && S.roster[s.i] === cible);
        if (cas) duelCible = { run: copie(figer(S)), i: cas.i, nom: cible.n };
      }
      if (candidat) { if (!saves.resultat && !histoireDuJour(S) && !retoursDuJour(S).length && !trouDuSoir(S)) saves.resultat = candidat; candidat = null; }
      // Le soir est né : un trou (sa ligne rouge), l'élite, une histoire au fil des nouvelles.
      // Le trou, passé les invites des premiers matchs.
      if (trouDuSoir(S)) { if (R.matchs.length > 8) garde('trou', S); }
      else if (R.matchs.length > 30) { if (R.soir.sorte === 'elite') garde('elite', S); if (histoireDuJour(S)) garde('histoire', S); }
    }
    else if (m === 'ballottage') { garde('ballottage', S); const R1 = pretCible ? null : copie(figer(S)); if (R1 && pretAccorde(R1)) pretCible = R1; }
    else if (m === 'portes' && !R.portes.pochette) garde('portes', S);
    else if (m === 'bilan' && R.coeurs > 0 && R.quart.n < 3) garde('bilan', S);
    else if (m === 'match' && R.phase === 'resultat') {
      const cas = R.series ? R.fin ? 'finale' : R.series.moi.w + R.series.moi.l === 0 ? 'ronde' : null
        : S.journal.at(-1).feuille.fusillade ? R.apres.gagne ? 'gagne' : 'perdu' : null;
      if (cas && !soirs[cas]) soirs[cas] = copie(figer(S));
      if (!soirs.bilan && R.suite[0] === 'bilan') soirs.bilan = copie(figer(S));
      if (R.series) { if (!R.fin && R.series.moi.w + R.series.moi.l > 0) garde('serie', S); }
      else if (R.suite[0] === 'piece' && R.apres.sorte === 'rival') garde('piece', S);
      // Un soir ordinaire du milieu de la saison, une affiche encore à poser, rien à l'infirmerie qui bloque le prochain match.
      else if (!saves.resultat && !R.suite.length && R.matchs.length > 24 && R.quart.affiches > 0 && R.matchs.length < R.quart.fin - 6 && !R.quart.gros[R.matchs.length] && S.toi.injured.size === 0) candidat = copie(figer(S));
    } else if (m === 'fin') garde('fin', S);
  } });
}
// Un club imposé : le cartable est l'effectif d'une saison jouée ; dix-sept en sortent, il reste six tours.
if (saves.portes) saves.pieces = copie(figer(creerLaRun(DONNEES, { graine: 'scene', cartes: true, coach: { cle: 'essaim' }, cartable: saves.portes.joueurs.map(j => j.k) })));
const manquent = Object.keys(SUITES).filter(k => !saves[k] && !FACULTATIVES.includes(k));
exiger('une sauvegarde par sorte de scène, tirée de vraies saisons', !manquent.length, manquent.join(', ') || `${Object.keys(saves).length} sauvegardes`);
informer('les scènes facultatives', FACULTATIVES.map(k => `${k} : ${saves[k] ? 'gardée' : 'absente de ces saisons'}`).join(' · '));

/* ---------- le navigateur ---------- */
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const erreurs = [], fautes = { muets: [], defile: [], dehors: [], hud: [], acte: [], cibles: [], bord: [], couvert: [], cadre: [], neuf: [], ecrans: [] }, vues = [];
// L'en-tête de chaque écran (son écusson, ses cœurs), et les écrans où un milieu doit tenir sans défiler.
const huds = new Map(), ecussons = new Map(), HAUTS = ['390 × 844', '820 × 1180', '1440 × 900'];
// Ce soir (V34) : ce que l'accueil porte à chaque écran (« la scène à l'écran » → ses nouvelles, ce qui est au-dessus du pli), et les scènes où ta chance se montre.
const accueils = {}, chances = new Set();
if (DOSSIER) fs.mkdirSync(DOSSIER, { recursive: true });

async function mesurer(page, nom, { garde = true } = {}) {
  // Ta chance se compte par tranches, puis s'écrit dans la run gardée et redessine la scène (« Au match » s'allume) : toute
  // scène du bureau se juge une fois ce soir-là prêt — la vue du quart et les onglets aussi, qui n'ont pas de « Au match ».
  await page.waitForFunction(() => { const R = JSON.parse(localStorage.getItem('cap82_beta') || 'null'); return !R || !R.soir || !!R.soir.chance || (R.phase !== 'bureau' && R.phase !== 'feuille'); }, null, { timeout: 30000 })
    .catch(() => fautes.neuf.push(`${nom} à ${page.viewportSize().width} × ${page.viewportSize().height} : ta chance pas encore écrite après trente secondes`));
  await page.waitForTimeout(350);
  const { width: L, height: H } = page.viewportSize();
  const m = await page.evaluate(({ L, H }) => {
    const racine = document.getElementById('runModal'), plan = racine && racine.querySelector('.rn-plan');
    if (!plan) return null;
    const de = document.scrollingElement, r = plan.getBoundingClientRect(), fluide = true, boite = el => el.getBoundingClientRect();
    // Chaque point d'une grille de l'écran est dans la scène : rien du site ne dépasse.
    let dehors = 0;
    for (let x = 6; x < L; x += 54) for (let y = 6; y < H; y += 52) { const el = document.elementFromPoint(x, y); if (!el || !racine.contains(el)) dehors++; }
    const coeurs = plan.querySelector('.rn-hud .rn-coeurs'), rc = coeurs && boite(coeurs), ecusson = plan.querySelector('.rn-hud > :first-child'), re = ecusson && boite(ecusson);
    // Ce qu'on touche tient dans l'écran ; ce qui est dans une boîte qui défile se juge par sa boîte.
    const bords = [...plan.querySelectorAll('[data-a]')].filter(el => !el.disabled && !el.closest('[data-defile]')).map(el => ({ el, b: boite(el) })).filter(({ b }) => b.width > 0 && (b.left < -0.5 || b.top < -0.5 || b.right > L + 0.5 || b.bottom > H + 0.5)).map(({ el }) => el.dataset.a);
    // Un panneau, une boîte ou une rangée de boutons ne passe jamais sous les boutons du bas ni sous les onglets : ce qui déborde se lit à moitié.
    const sol = plan.querySelector('.rn-pauseur') || plan, dessous = [...sol.querySelectorAll('.rn-bas, .rn-onglets')].filter(el => !el.closest('[data-defile]')).map(boite);
    const sous = p => p.height > 0 && dessous.some(d => d.top > p.top && p.bottom > d.top + 1 && p.left < d.right && p.right > d.left);
    // Ni une cible qu'on touche, où qu'elle soit (une réponse d'histoire dont le texte s'allonge poussait son « Prendre » sous « Plus tard »).
    // (La pause couvre toute la scène et porte son propre bas : elle se juge à elle seule, ses boutons compris.)
    const cibles = [...sol.querySelectorAll('[data-a]')].filter(el => !el.disabled && !el.closest('[data-defile], .rn-bas, .rn-onglets'));
    // Ni un texte coupé par son bloc : ce qu'un étal dit sous chaque carte (la réponse d'une histoire, une pièce, une pochette), la réplique, le fait.
    const coupes = [...plan.querySelectorAll('.rn-etal p, .rn-bulle, .rn-fait .rn-t')].filter(p => p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1).length;
    // Les boîtes qui défilent : chacune dans l'écran, sous l'en-tête ; de côté, seulement celle d'un tableau de stats. Sur un écran
    // très court, ce qui coiffe un tableau défile avec lui : sa boîte se juge alors par le milieu qui la porte.
    const boites = [...plan.querySelectorAll('[data-defile]')], haut = el => el.scrollHeight > el.clientHeight + 1, cote = el => el.scrollWidth > el.clientWidth + 1;
    const portee = b => boites.some(a => a !== b && a.contains(b) && haut(a) && /auto|scroll/.test(getComputedStyle(a).overflowY));
    const couverts = [...[...sol.querySelectorAll('.rn-panneau, .rn-bas')].filter(el => !el.closest('[data-defile]')), ...[...sol.querySelectorAll('.rn-boite')].filter(b => !portee(b)), ...cibles].map(boite).filter(sous).length + coupes;
    const horsPlace = boites.filter(b => { const x = boite(b); return x.height > 0 && ((!portee(b) && (x.top < 53 || x.bottom > H + 0.5 || x.left < -0.5 || x.right > L + 0.5)) || (cote(b) && !b.querySelector('.rn-large'))); }).map(b => b.dataset.defile);
    // Jamais une boîte qui défile de haut en bas dans une autre ; et un milieu qui ne défile pas ne coupe rien de ce qu'il porte.
    const defile = el => /auto|scroll/.test(getComputedStyle(el).overflowY);
    const imbriquees = boites.filter(b => haut(b) && defile(b) && boites.some(a => a !== b && a.contains(b) && haut(a) && defile(a))).map(b => b.dataset.defile);
    const coupe = [...plan.querySelectorAll('.rn-milieu')].filter(el => !defile(el) && (haut(el) || cote(el))).length;
    // Ce soir : ses nouvelles du matin, et ce qui se décide au-dessus du pli, sans défiler — ta chance, le filet, le geste du match.
    const hote = plan.querySelector('.rn-accueil') || plan.querySelector('.rn-c-soir [data-defile="toi"]'), bh = hote && boite(hote);
    const auDessus = sel => { const el = hote.querySelector(sel), x = el && boite(el); return x ? x.top >= bh.top - 1 && x.bottom <= Math.min(bh.bottom, H) + 1 : null; };
    const accueil = hote ? { nouv: hote.querySelectorAll('.rn-nouv').length, chance: auDessus('.rn-chance'), filet: auDessus('.rn-filet'), geste: auDessus('.rn-geste'), defile: haut(hote) } : null;
    // Un matin de deux nouvelles ou plus, l'accueil peut défiler (docs/refonte-v34.md § 9) ; rien d'autre.
    const lecture = [...plan.querySelectorAll('.rn-lecture, .rn-col, .rn-comptoir, .pt-portes, .rn-c-series, .ab-album')].filter(haut).some(el => el !== hote || accueil.nouv < 2);
    const tab = plan.querySelector('.rn-boite'), bc = tab && boite(tab), moi = tab && tab.querySelector('.rn-moi'), bm = moi && boite(moi);
    // Une scène neuve ne pose rien au pixel (la jauge du plafond exceptée : sa place vient des données), et son bouton qui avance est dans le bas, à l'écran.
    const coords = fluide ? [...plan.querySelectorAll('[style]')].filter(el => !el.closest('.rn-plaf') && /(^|;)\s*(left|right|top|bottom|inset)\s*:/.test(el.getAttribute('style'))).length : 0;
    const avance = fluide ? [...plan.querySelectorAll('.rn-bt.go')].filter(b => { const x = boite(b); return !b.closest('.rn-bas') || x.bottom > H + 0.5 || x.top < 0 || x.right > L + 0.5; }).length : 0;
    // L'en-tête dit où tu en es en entier : « Quart I », « Match 2 de 82 » (la revue du 21 déc. 2026 : « QUA… MATCH … » à 320 px).
    const acte = [...plan.querySelectorAll('.rn-hud .rn-acte, .rn-hud .rn-acte small')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent.trim().slice(0, 30));
    // Un bouton se dit au lecteur d'écran en un mot au moins, ou un chiffre (26 déc. 2026 : les têtes à trier disaient « B », « A », « +/− »).
    const muets = [...plan.querySelectorAll('button')].filter(b => { if (!b.checkVisibility()) return false; const c = b.cloneNode(true); c.querySelectorAll('[aria-hidden="true"]').forEach(x => x.remove()); return !/\p{L}{2}|\d/u.test(b.getAttribute('aria-label') || c.textContent); }).map(b => `${b.dataset.a} « ${b.textContent.trim()} »`);
    return { muets, acte, fluide, couverts, horsPlace, imbriquees, coupe, coords, avance, lecture, accueil, chance: !!plan.querySelector('.rn-chance'),
      defile: de.scrollHeight > H + 1 || de.scrollWidth > L + 1 || racine.scrollHeight > racine.clientHeight + 1 || plan.scrollHeight > plan.clientHeight + 1,
      plan: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], dehors, bords,
      ecusson: (() => { const e = plan.querySelector('.rn-hud > :first-child'); return e ? [Math.round(boite(e).left), Math.round(boite(e).top)] : null; })(),
      hud: rc ? [Math.round(rc.left), Math.round(rc.top), re ? Math.round(re.left) : 0, re ? Math.round(re.top) : 0] : null,
      cadre: bc ? { glisse: !!tab.querySelector('.rn-large'), lignes: tab.querySelectorAll('.rn-l:not(.rn-tete):not(.rn-unite):not(.al-groupe):not(.rn-coupe), .al-joueur').length, coupe: !!tab.querySelector('.rn-coupe'), moiVu: bm ? bm.top >= bc.top && bm.bottom <= bc.bottom : null } : null };
  }, { L, H });
  if (!m) { fautes.defile.push(`${nom} : aucune scène`); return null; }
  const ecran = `${L} × ${H}`, ici = garde ? nom : `${nom} à ${ecran}`;
  if (garde) vues.push(nom);
  // Une scène en plan fixe est au centre, à sa taille ; une scène neuve prend l'écran. Ni l'une ni l'autre ne fait défiler la page.
  if (m.defile || (garde && m.plan.join() !== `0,0,${L},${H}`) || (m.fluide && m.plan.join() !== `0,0,${L},${H}`)) fautes.defile.push(`${ici} (${m.plan.join(' ')})`);
  // Aux écrans de référence, aucun milieu ne défile hors d'un tableau.
  if (m.lecture && HAUTS.includes(ecran)) fautes.defile.push(`${ici} : son milieu défile`);
  if (m.accueil) accueils[`${nom} à ${ecran}`] = m.accueil;
  if (m.chance) chances.add(nom);
  if (m.muets.length) fautes.muets.push(`${ici} : ${m.muets.slice(0, 3).join(', ')}`);
  if (m.dehors) fautes.dehors.push(`${ici} : ${m.dehors} points hors de la scène`);
  if (m.couverts) fautes.couvert.push(`${ici} : ${m.couverts} bloc${m.couverts > 1 ? 's' : ''}`);
  if (m.horsPlace.length) fautes.cadre.push(`${ici} : ${m.horsPlace.join(', ')} sort de sa place ou défile de côté`);
  if (m.imbriquees.length) fautes.cadre.push(`${ici} : ${m.imbriquees.join(', ')} défile dans une boîte qui défile`);
  if (m.coupe) fautes.cadre.push(`${ici} : son milieu coupe ce qu'il porte`);
  if (m.coords) fautes.neuf.push(`${ici} : ${m.coords} position${m.coords > 1 ? 's' : ''} au pixel`);
  if (m.avance) fautes.neuf.push(`${ici} : le bouton qui avance hors du bas ou de l'écran`);
  // L'en-tête au même endroit : l'écusson et les cœurs, dans toutes les scènes d'un même écran (les scènes en plan fixe, à 390 × 844 seulement).
  // … et l'écusson, avec ou sans run (le départ, le repêchage, la fin, le Club, le solde).
  if (m.ecusson) { const e0 = ecussons.get(ecran); if (!e0) ecussons.set(ecran, m.ecusson); else if (m.ecusson.join() !== e0.join()) fautes.hud.push(`${ici} : l'écusson à ${m.ecusson.join(',')} au lieu de ${e0.join(',')}`); }
  if (m.hud && (m.fluide || garde)) { const h0 = huds.get(ecran); if (!h0) huds.set(ecran, m.hud); else if (m.hud.join() !== h0.join()) fautes.hud.push(`${ici} : ${m.hud.join(',')} au lieu de ${h0.join(',')}`); }
  if (m.acte.length) fautes.acte.push(`${ici} : l'en-tête coupe « ${m.acte[0]} »`);
  if (m.bords.length) fautes.bord.push(`${ici} : ${m.bords.slice(0, 3).join(', ')}`);
  const petites = await ciblesTropPetites(page);
  if (petites.length) fautes.cibles.push(`${ici} : ${petites.slice(0, 3).join(' | ')}`);
  if (DOSSIER) await page.screenshot({ path: garde ? `${DOSSIER}/scene-${String(vues.length).padStart(2, '0')}-${nom.replace(/[^a-zà-ü]+/gi, '-')}.png` : `${DOSSIER}/ecran-${L}x${H}-${nom.replace(/[^a-zà-ü]+/gi, '-')}.png` });
  return m;
}
async function ouvrir(R, meta = null, cartable = null, [largeur, hauteur] = [LARGEUR, HAUTEUR], attente = null) {
  // Une run sans cartes est d'avant : elle se finit par son bouton à elle, sous sa clé.
  const [cle, menu] = R && !R.cartes ? ['cap82_run', 'ancienne'] : ['cap82_beta', 'rogue'];
  const page = await browser.newPage({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: Number(process.env.NETTETE) || 1, hasTouch: largeur < 1000, reducedMotion: 'reduce' });
  page.on('pageerror', e => erreurs.push(e.message));
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(([r, m, c, jeu]) => { localStorage.clear(); if (r) localStorage.setItem(jeu, JSON.stringify(r)); if (m) localStorage.setItem('cap82_rogue', JSON.stringify(m)); if (c) localStorage.setItem('cap82_cartable', JSON.stringify(c)); }, [R, meta, cartable, cle]);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('#menuDepart', { state: 'visible', timeout: 30000 });
  if (attente) await page.route('**/data/seasons/*.json', async route => { await attente; await route.continue(); }, { times: 1 });
  await page.click(`#menuDepart [data-menu="${menu}"]`);
  await page.waitForSelector('#runModal .rn-plan [data-a]', { timeout: 90000 });
  return page;
}
const geste = async (page, a, v = null) => {
  // Un gros match se joue aux cartes : le deck, « Jouer le match », puis le direct passé à la fin.
  if (a === 'jouer' && !await page.locator('#runModal [data-a="jouer"]').count()) {
    if (!await geste(page, 'jouer-cartes') || !await geste(page, 'jouer-plan')) return false;
    await page.waitForSelector('#liveModal', { state: 'visible', timeout: 20000 });
    const direct = page.locator('#liveModal .live-fin, #liveModal .live-suite');
    for (let i = 0; i < 30 && await page.locator('#liveModal').isVisible(); i++) { if (await direct.count()) await direct.first().click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(300); }
    await page.waitForTimeout(450);
    return true;
  }
  const cible = page.locator(v == null ? `#runModal [data-a="${a}"]:not([disabled])` : `#runModal [data-a="${a}"][data-v="${v}"]:not([disabled])`).first();
  if (!await cible.count()) return false;
  // Une cible couverte (sous le bas, sous un voisin) ne se touche pas : c'est une faute nommée, pas un juge qui plante. La
  // cible se cherche au moment du toucher, comme un doigt : une scène redessinée entre-temps ne fait pas tomber le geste.
  const touche = await cible.click({ timeout: 6000 }).then(() => true, () => false);
  if (!touche) { const { width, height } = page.viewportSize(); fautes.couvert.push(`${a}${v == null ? '' : ` ${v}`} à ${width} × ${height} : la cible ne se touche pas`); return false; }
  await page.waitForTimeout(450);
  return true;
};

/* Le comparatif du Club : mêmes médailles tant qu'on regarde, une seule décision au double toucher. */
async function verifierControle(riche) {
  const club = { ...riche, ecussons: 147, runs: 5, actives: ['budget', 'relances', 'affiche', 'coach'],
    ameliorations: { budget: 4, relances: 2, affiche: 1, offert: 1, coach: 1 }, tirageDuDepart: { cap82_beta: 'controle-pc' } };
  const p = await ouvrir(null, club, null, [1440, 900]), bouton = (a, v) => p.locator(`#runModal [data-a="${a}"]${v ? `[data-v="${v}"]` : ''}`);
  const lire = () => p.evaluate(() => localStorage.getItem('cap82_rogue')), depart = await lire();
  await bouton('club').click();
  const texte = el => el.evaluate(x => x.innerText.replace(/\s+/g, ' '));
  const avant = await texte(p.locator('.ct-controle table'));
  exiger('Contrôle : le budget, les cœurs, les objectifs et le solde de chaque geste', await bouton('voir-atout').count() === 9 &&
    avant.includes('81,5 M$ 91,5 M$ 41,5 M$') && avant.includes('Cœurs 3 2 3') && avant.includes('1 sur 3 2 sur 3 1 sur 3') && avant.includes('147 37 147'), avant);
  const tailles = [[1440, 900], [1366, 650], [820, 1180], [700, 390], [390, 844], [360, 640], [320, 568]], ecarts = [];
  for (const [width, height] of tailles) {
    await p.setViewportSize({ width, height });
    await bouton('voir-atout', 'budget').click();
    const verifier = async echange => {
      await mesurer(p, echange ? 'Remplacer au Club' : 'Contrôle du Club', { garde: false });
      const ok = await p.locator('.ct-controle').evaluate((el, echange) => {
        const b = x => x.getBoundingClientRect(), boites = [...el.querySelectorAll('.rn-boite')].map(b);
        const effet = el.querySelector(echange ? '.ct-ecarts' : 'table'), fiche = b(effet.closest('.rn-boite'));
        return boites.length === (echange && innerWidth >= 1200 ? 3 : 2)
          && boites.slice(1).every((x, i) => innerWidth < 700 ? x.top >= boites[i].bottom : x.left >= boites[i].right)
          && b(effet).bottom <= fiche.bottom + 1 && b(effet).top >= fiche.top - 1
          && [...document.querySelectorAll('#runModal .rn-bas button')].every(x => x.scrollWidth <= x.clientWidth + 1 && x.scrollHeight <= x.clientHeight + 1);
      }, echange);
      if (!ok) ecarts.push(`${echange ? 'échange' : 'tableau'} à ${width} × ${height}`);
    };
    await verifier(false);
    await bouton('voir-atout', 'offert').click();
    await bouton('choisir-sortie').click();
    if (!await bouton('remplacer-atout').isDisabled()) ecarts.push('échange permis sans sortie');
    await bouton('choisir-sortie', 'affiche').click();
    await verifier(true);
    const effet = await texte(p.locator('.ct-ecarts'));
    if (!effet.includes('3 → 2') || !effet.includes('3 → 4')) ecarts.push(effet);
    if (width === 390) await bouton('fermer-remplacement').click();
    else await p.keyboard.press('Escape');
    if (!await p.locator('[data-a=voir-atout][data-v=offert][aria-pressed=true]').count() || await lire() !== depart) ecarts.push(`annulation à ${width}`);
  }
  exiger('Contrôle : achat et échange visibles, Annuler et Échap gardent le choix sans écrire', !ecarts.length, ecarts.join(' · ') || `${tailles.length} tailles`);
  await bouton('choisir-sortie').click();
  await bouton('choisir-sortie', 'affiche').click();
  await bouton('remplacer-atout').dblclick();
  const apres = JSON.parse(await lire());
  exiger('le double toucher échange une fois sans dépense', apres.actives.join() === 'budget,relances,offert,coach' && apres.ecussons === 147);
  await bouton('voir-atout', 'budget').click();
  await bouton('prendre-atout').focus(); await p.keyboard.press('Enter');
  await p.keyboard.press('Escape');
  const retour = await texte(p.locator('.rn-depart')), paye = JSON.parse(await lire());
  exiger('la cinquième marche se voit dès le retour au départ', paye.ecussons === 37 && paye.tirageDuDepart.cap82_beta === 'controle-pc' && retour.includes('Budget 91,5 M$') && retour.includes('Cœurs au départ 2') && retour.includes('Objectifs à tenir 2 sur 3'), retour);
  await bouton('club').click();
  await bouton('voir-atout', 'piece').click();
  exiger('un achat trop cher dit le manque et reste bloqué', await bouton('prendre-atout').isDisabled() && (await texte(bouton('prendre-atout'))).includes('13'));
  await bouton('voir-atout', 'verrou').click();
  const annonce = await texte(p.locator('[aria-live=polite] p').first());
  await bouton('prendre-atout').focus(); await p.keyboard.press('Enter');
  const repos = JSON.parse(await lire());
  exiger('cases pleines : achat annoncé au repos, proposé en remplacement', annonce.includes('restera au repos') && repos.ecussons === 7 && repos.ameliorations.verrou === 1 && !repos.actives.includes('verrou') && await bouton('choisir-sortie').isVisible());
  await p.close();
  const q = await ouvrir(null, { ...riche, tirageDuDepart: { cap82_beta: 'controle-1' } }, null, [1440, 900]);
  const choix = a => q.locator(`#runModal [data-a="${a}"]`), prendre = async k => {
    await geste(q, 'voir-atout', k); await geste(q, 'prendre-atout', k);
  };
  await geste(q, 'cran', '2'); await choix('saison').nth(1).click(); await geste(q, 'posee', 'avance');
  const saison = await q.locator('[data-a=saison][aria-pressed=true]').getAttribute('data-v');
  await geste(q, 'club');
  const avance = await texte(q.locator('.ct-controle table'));
  await prendre('coach'); await prendre('piece');
  await geste(q, 'voir-atout', 'relances');
  await choix('prendre-atout').focus(); await q.keyboard.press('Enter'); await q.keyboard.press('Enter');
  const tenu = await q.evaluate(() => [document.activeElement.dataset.a, document.activeElement.dataset.v].join());
  const solde = await q.evaluate(() => JSON.parse(localStorage.cap82_rogue));
  exiger('deux Entrée achètent une seule marche puis reviennent à sa ligne', solde.ecussons === 195 && solde.ameliorations.relances === 1 && tenu === 'voir-atout,relances', `${solde.ecussons} · ${tenu}`);
  await geste(q, 'fermer-club');
  exiger('le départ retrouve la même saison, le cran et l’avance, avec les entraîneurs et pièces achetés',
    avance.includes('38,5 M$ 48,5 M$') && await choix('choisir-coach').count() === 2 && await choix('piece-depart').count() === 3 &&
    await q.locator(`[data-a=saison][data-v="${saison}"][aria-pressed=true], [data-a=posee][data-v=avance][aria-pressed=true], [data-a=cran][data-v="2"][aria-pressed=true]`).count() === 3, avance);
  await geste(q, 'choisir-coach', '1'); await choix('piece-depart').last().click();
  const retenus = () => q.locator('#runModal :is([data-a=choisir-coach],[data-a=piece-depart])[aria-pressed=true]').evaluateAll(l => l.map(x => x.textContent).join());
  const choixFaits = await retenus();
  await geste(q, 'club'); await geste(q, 'fermer-club');
  exiger('les choix encore permis restent au retour du Club', choixFaits && await retenus() === choixFaits);
  await geste(q, 'club');
  for (const k of ['coach', 'piece']) { await geste(q, 'voir-atout', k); await geste(q, 'activer-atout', k); }
  await geste(q, 'page', 'variete'); await geste(q, 'ouvrir-voie', 'souffle'); await geste(q, 'fermer-club');
  const sortie = await q.evaluate(async () => { const { COACHS } = await import('./js/coachs.js'); return document.querySelector('.rn-depart').innerText.includes(COACHS.souffle.nom); });
  exiger('retrait : une seule carte d’entraîneur, celle de la nouvelle philosophie, aucune pièce au choix', sortie && !await choix('choisir-coach').count() && !await choix('piece-depart').count());
  await q.close();
  if (saves.fin) {
    const fin = await ouvrir(saves.fin, club, null, [390, 844]), carriere = () => fin.evaluate(() => localStorage.cap82_rogue);
    const avant = await carriere();
    await geste(fin, 'club'); await geste(fin, 'voir-atout', 'offert');
    await geste(fin, 'choisir-sortie'); await geste(fin, 'choisir-sortie', 'budget');
    await fin.keyboard.press('Escape');
    const annule = avant === await carriere() && await fin.locator('[data-a=voir-atout][data-v=offert][aria-pressed=true]').count() === 1;
    await geste(fin, 'voir-atout', 'relances');
    await fin.locator('[data-a=prendre-atout]').dblclick();
    await fin.keyboard.press('Escape');
    const m = JSON.parse(await carriere());
    exiger('retour à la fin : Échap annule, deux touchers achètent une seule marche et la bande affiche la suivante',
      annule && m.ecussons === JSON.parse(avant).ecussons - 25 && m.ameliorations.relances === 3 && (await texte(fin.locator('[data-a=club] small'))).includes('Les relances 4'));
    await fin.close();
  }
}

/* Les cartes qu'annonce Variété sont celles du départ, jusque dans la saison et le club de l'entraîneur. */
async function verifierVariete(riche) {
  const lire = p => p.evaluate(() => localStorage.cap82_rogue);
  const bouton = (p, a, v) => p.locator(`#runModal [data-a="${a}"]${v ? `[data-v="${v}"]` : ''}`);
  const cartes = (p, sel) => p.locator(sel).evaluateAll(l => l.map(x => x.dataset.coach));
  const vue = async p => { await bouton(p, 'club').click(); await bouton(p, 'page', 'variete').click(); };
  const club = { ...riche, ecussons: 147, actives: ['coach'], ameliorations: { coach: 1 }, tirageDuDepart: { cap82_run: 'controle-pc', cap82_beta: 'controle-pc' } };
  const cartable = { migre: true, joueurs: {}, coachs: { '1976-77_MTL': { r: 1 }, '2015-16_ANA': { r: 2 } } };
  for (const n of [2, 1, 3]) {
    const p = await ouvrir(null, { ...club, ameliorations: { coach: n - 1 }, actives: n === 1 ? [] : ['coach'] }, n === 3 ? cartable : null, [1440, 900]);
    const offres = () => cartes(p, n === 1 ? '.rn-vignette[data-coach]' : '[data-a=choisir-coach]');
    const depart = await offres(), avant = await lire(p);
    await vue(p);
    if (n === 2) {
      const ecarts = [];
      for (const [width, height] of [[1440, 900], [1366, 650], [820, 1180], [700, 390], [390, 844], [360, 640], [320, 568]]) {
        await p.setViewportSize({ width, height });
        await bouton(p, 'voir-voie', 'profondeur').click();
        await mesurer(p, 'Variété du Club', { garde: false });
        const ok = await p.locator('.ct-variete').evaluate(el => {
          const [a, b] = [...el.querySelectorAll('.rn-boite')].map(x => x.getBoundingClientRect());
          const solde = el.querySelector('.ct-ecarts'), bas = solde.closest('.rn-boite').getBoundingClientRect().bottom;
          return (innerWidth < 700 ? b.top >= a.bottom : b.left >= a.right) && solde.getBoundingClientRect().bottom <= bas + 1
            && [...document.querySelectorAll('#runModal :is(.rn-boite, .rn-bas button, [data-a=voir-voie])')].every(x => x.scrollWidth <= x.clientWidth + 1);
        });
        if (!ok) ecarts.push(`${width} × ${height}`);
      }
      await bouton(p, 'voir-voie', 'souffle').click();
      exiger('Variété : huit règles, cinq familles et solde visible, de 320 px au PC', !ecarts.length && await bouton(p, 'voir-voie').count() === 8
        && await p.locator('.ct-familles small').count() === 5 && (await p.locator('.ct-ecarts dd').textContent()).includes('147 → 87'), ecarts.join(' · '));
    }
    const sorties = await cartes(p, '.ct-duo section:first-child [data-coach]'), entrees = await cartes(p, '.ct-duo section:last-child [data-coach]');
    const restent = await cartes(p, '.ct-duo + p [data-coach]'), memes = (a, b) => a.slice().sort().join() === b.slice().sort().join();
    exiger(`Variété : ${n} au départ, les cartes avant l’achat sont les bonnes et la consultation n’écrit rien`,
      await lire(p) === avant && depart.length === n && memes(depart, [...sorties, ...restent]) && entrees[0] === '1992-93_DET'
      && (n !== 2 || (sorties.join() === '2015-16_ANA' && restent.join() === '1999-00_TOR')) && (n !== 3 || entrees.length > 1), depart.join());
    const achat = bouton(p, 'ouvrir-voie', 'souffle');
    if (n === 2) { await achat.focus(); await p.keyboard.press('Enter'); await p.keyboard.press('Enter'); }
    else await achat.dblclick();
    const paye = JSON.parse(await lire(p)), actuel = await cartes(p, '.ct-duo [data-coach]');
    const ici = await p.evaluate(() => document.activeElement.matches('[data-a=voir-voie][data-v=souffle]'));
    exiger(`Variété : ${n} au choix, un paiement, toutes les cartes prévues et le prochain prix`,
      paye.ecussons === 87 && paye.nouvelle === 'souffle' && memes(actuel, [...entrees, ...restent]) && (n !== 2 || ici)
      && !await bouton(p, 'run-neuve').count() && (await bouton(p, 'voir-voie', 'choeur').textContent()).endsWith('80'), actuel.join());
    await p.keyboard.press('Escape');
    const retenu = await cartes(p, '.rn-depart [data-coach][data-ici]');
    exiger(`Variété : ${n} au choix, même ordre au départ et même sélection si possible`,
      (await offres()).join() === actuel.join() && retenu[0] === (actuel.includes(depart[0]) ? depart[0] : actuel[0]), retenu.join());
    if (n === 2) {
      await vue(p);
      await bouton(p, 'ouvrir-voie', 'choeur').click();
      await bouton(p, 'voir-voie', 'etoiles').click();
      const suite = JSON.parse(await lire(p));
      exiger('Variété : une deuxième ouverture déplace la priorité, une troisième trop chère affiche le manque',
        suite.ecussons === 7 && suite.nouvelle === 'choeur' && suite.voies.join() === 'rapaces,souffle,choeur' &&
        await bouton(p, 'ouvrir-voie').isDisabled() && (await bouton(p, 'ouvrir-voie').textContent()).includes('93') && await p.locator('.ct-duo .ct-carte').count() >= 2);
    }
    await p.close();
  }
  const tout = await ouvrir(null, { ...club, voies: ['rapaces', 'souffle', 'choeur', 'etoiles', 'profondeur'] }, null, [820, 1180]);
  await vue(tout);
  await bouton(tout, 'voir-voie', 'etoiles').click();
  exiger('Variété : tout ouvert, les huit fiches restent offertes sans achat', await tout.locator('[data-a=voir-voie]:enabled .rn-vert').count() === 8
    && !await bouton(tout, 'ouvrir-voie').count() && (await tout.locator('.ct-piece').innerText()).includes('Le Showman'));
  await tout.close();
  if (saves.fin) {
    const p = await ouvrir(saves.fin, { ...club, tirageDuDepart: {} }, null, [390, 844]);
    const solde = club.ecussons + saves.fin.fin.medailles - 60;
    await p.evaluate(() => {
      const f = window.fetch;
      window.fetch = (...args) => {
        if (!String(args[0]).includes('data/coachs.json')) return f(...args);
        window.fetch = f;
        return Promise.reject(new Error('Hors réseau'));
      };
    });
    await vue(p);
    await bouton(p, 'revoir-coachs').click({ timeout: 6000 });
    await p.waitForSelector('.ct-variete .ct-carte[data-coach]');
    const exemple = await p.locator('.ct-variete [aria-live] h2').innerText();
    await bouton(p, 'ouvrir-voie').dblclick();
    const m = JSON.parse(await lire(p));
    exiger('Variété en fin de run : après une panne, un exemple, aucun tirage ni départ au double toucher',
      exemple.includes('Exemple') && m.ecussons === solde && !Object.keys(m.tirageDuDepart).length && await bouton(p, 'run-neuve').isVisible() && await bouton(p, 'fermer-club').isVisible(), `${m.ecussons} sur ${solde} attendues`);
    await p.keyboard.press('Escape');
    exiger('Variété : le solde se retrouve à la fin', (await bouton(p, 'club').locator('.rn-md').textContent()) === String(solde));
    await p.close();
  }
}

/* Ton club : l'écusson et les couleurs se portent ensemble ou séparément. */
async function verifierTenue(riche) {
  const ouvrirClub = async (ecussons, taille) => {
    const p = await ouvrir(null, { ...riche, ecussons, tirageDuDepart: { cap82_beta: 'controle-pc' } }, null, taille);
    const b = (a, v) => p.locator(`#runModal [data-a="${a}"]${v == null ? '' : `[data-v="${v}"]`}`);
    const lire = () => p.evaluate(() => localStorage.cap82_rogue);
    const avant = await lire();
    await b('club').click(); await b('page', 'club').click();
    return { p, b, lire, avant };
  };
  {
    const { p, b, lire, avant } = await ouvrirClub(147, [1440, 900]);
    const visages = () => p.locator('.tc-faces svg').evaluateAll(l => l.map(x => x.outerHTML));
    const [temoin] = await visages();
    const grille = () => b('voir-objet').evaluateAll(l => l.map(x => x.querySelector('svg').outerHTML));
    const orange = await grille();
    await b('voir-objet', 'bucherons').click(); await b('essayer-couleurs', 'foret').click();
    const vert = await grille(), duo = await visages();
    exiger('Ton club : la palette teinte les vingt écussons, sauf le témoin, et le solde baisse de 50 à l’essai seulement',
      orange.length === 20 && vert.every((x, i) => x !== orange[i]) && duo[0] === temoin && vert.includes(duo[1]) &&
      (await p.locator('.tc-tenue .ct-ecarts').innerText()).includes('147 → 97') && avant === await lire());
    const ecarts = [];
    for (const [width, height] of [[1366, 650], [1200, 800], [1024, 768], [820, 1180], [700, 390], [390, 844], [360, 640], [320, 568], [1440, 900]]) {
      await p.setViewportSize({ width, height });
      await p.waitForFunction(() => document.querySelectorAll('.tc-tenue .rn-boite').length === (innerWidth >= 1200 ? 3 : 2));
      await mesurer(p, 'Ton club à l’essai', { garde: false });
      const ok = await p.locator('.tc-tenue').evaluate(el => {
        const solde = el.querySelector('dl'), rect = x => x.getBoundingClientRect(), boite = rect(solde.closest('.rn-boite'));
        return rect(solde).bottom <= boite.bottom + 1 && [...document.querySelectorAll('#runModal :is(.rn-boite,.rn-bas button,.tc-nuances button,.tc-grille button)')]
          .every(x => x.scrollWidth <= x.clientWidth + 1 && (!x.matches('button') || x.scrollHeight <= x.clientHeight + 1));
      });
      if (!ok || (await visages()).join() !== duo.join()) ecarts.push(`${width} × ${height}`);
    }
    exiger('Ton club : solde et choix restent visibles en changeant de format', !ecarts.length, ecarts.join(' · '));
    const vus = new Set();
    for (const debut of [0, 13, 26, 39]) {
      if (debut) { await b('page-couleurs', debut).focus(); await p.keyboard.press('Enter'); }
      for (const k of await b('essayer-couleurs').evaluateAll(l => l.map(x => x.dataset.v))) vus.add(k);
    }
    const focus = await p.evaluate(() => document.activeElement.dataset.v);
    exiger('les 51 couleurs se feuillettent au clavier, la dernière page revient aux précédentes, l’essai reste', vus.size === 51 && focus === '26' && (await visages()).join() === duo.join());
    await b('essayer-couleurs', 'dynastie').click();
    exiger('Noir et or attend Dynastie ; l’écusson seul est accessible', await b('prendre-objet', 'bucherons:dynastie').isDisabled()
      && await b('prendre-objet', 'bucherons:').isEnabled() && (await b('prendre-objet', ':dynastie').innerText()).includes('Dynastie'));
    await p.keyboard.press('Escape');
    exiger('Échap abandonne les deux essais, sans écriture', avant === await lire() && await b('prendre-coach').isVisible());
    await b('club').click(); await b('page', 'club').click();
    await b('voir-objet', 'bucherons').click(); await b('essayer-couleurs', 'foret').click();
    await b('prendre-objet', 'bucherons:foret').dblclick();
    const m = JSON.parse(await lire());
    exiger('un seul débit au double clic, le nouveau club remplace le témoin et le nom suit dans le jeu',
      m.ecussons === 97 && m.club.pris.length === 3 && (await visages()).join() === duo[1] &&
      await p.evaluate(async () => (await import('./js/game.js')).TEAMFULL.YOU === 'Bûcherons') && !await b('prendre-objet').count());
    await p.close();
  }
  for (const [souris, solde] of [[true, 49], [false, 49], [true, 147], [false, 147]]) {
    const { p, b, lire } = await ouvrirClub(solde, souris ? [390, 844] : [820, 1180]);
    await b('voir-objet', 'bucherons').click(); await b('rayon', 'palette').click(); await b('essayer-couleurs', 'foret').click();
    const achat = b('prendre-objet', souris ? 'bucherons:' : ':foret');
    const duo = b('prendre-objet', 'bucherons:foret'), permis = solde >= 50;
    const juste = permis ? await duo.isEnabled() : await duo.isDisabled() && (await duo.innerText()).includes('Manque 1');
    if (souris) await achat.dblclick();
    else { await achat.focus(); await p.keyboard.press('Enter'); await p.keyboard.press('Enter'); }
    const m = JSON.parse(await lire());
    exiger(`Ton club : à ${solde}, ${souris ? 'double clic sur l’écusson' : 'double Entrée sur les couleurs'} garde l’autre essai`,
      juste && m.ecussons === solde - 25 && m.club.club === (souris ? 'bucherons' : 'harfangs') && m.club.palette === (souris ? 'etoiles' : 'foret')
      && await b('prendre-objet', souris ? ':foret' : 'bucherons:').isEnabled() === permis && await p.locator('.tc-faces svg').count() === 2);
    await p.close();
  }
}

/* Le Palmarès se consulte : rien n'y dépense de médailles ni ne modifie le cran du départ. */
async function verifierPalmares(riche) {
  const club = { ...riche, ecussons: 122, ecussonsAVie: 1127, jalons: { series: true, ronde: true, finale: true },
    meilleur: { pts: 106, ronde: 4, coupe: true }, tirageDuDepart: { cap82_beta: 'controle-pc' } };
  const ouvrirPage = async m => {
    const p = await ouvrir(null, m, null, [1440, 900]);
    const b = (a, v) => p.locator(`#runModal [data-a="${a}"]${v == null ? '' : `[data-v="${v}"]`}`);
    const lire = () => p.evaluate(() => localStorage.cap82_rogue), avant = await lire();
    const tirage = () => p.locator('#runModal .rn-vignette[data-coach]').getAttribute('data-coach'), coach = await tirage();
    await b('club').click(); await b('page', 'palmares').click();
    const fiche = () => p.locator('.ct-palmares [aria-live]').innerText().then(t => t.replace(/\s+/g, ' '));
    return { p, b, lire, avant, tirage, coach, fiche, voir: v => b('voir-palmares', v) };
  };
  const { p, b, lire, avant, coach, tirage, fiche, voir } = await ouvrirPage(club);
  const dynastie = await fiche();
  exiger('Palmarès : après 12 runs, le record, les médailles à vie et les deux achats du prochain rang',
    (await p.locator('.pa-record').innerText()).includes('La Coupe · 106 pts') && await voir().count() === 9 &&
    /Dynastie.*Jouer la finale Fait.*1 127 sur 1 200.*73 médailles.*Royaux.*55 médailles.*Noir et or.*60 médailles/.test(dynastie), dynastie);
  const noms = [];
  for (const v of ['rang:0', 'rang:1', 'rang:2', 'rang:3', 'rang:4', 'cran:0', 'cran:1', 'cran:2', 'cran:3']) {
    await voir(v).focus(); await p.keyboard.press('Enter');
    if (await p.locator('.ct-palmares [data-ici][aria-pressed=true]:focus').count() === 1 && await voir(v).getAttribute('aria-pressed') === 'true')
      noms.push(await p.locator('.ct-palmares [aria-live] h2').evaluate(h => h.firstChild.textContent));
  }
  exiger('les cinq rangs et les quatre crans s’ouvrent au clavier, une seule sélection à la fois',
    noms.join() === 'Club de garage,Club de quartier,Club respecté,Puissance de la ligue,Dynastie,Cran 0,Cran 1,Cran 2,Cran 3' && (await fiche()).includes('10'), noms.join(' · '));
  await voir('cran:2').click();
  const cran = await fiche(), ecarts = [];
  exiger('cran 2 : +5 points, une étape, 20 deviennent 26 avant la caisse', /par quart 5.*adversaires \+1 étape.*×1,30.*20.*Au cran 2 26.*caisse/.test(cran), cran);
  for (const [width, height] of [[1366, 650], [1024, 768], [820, 1180], [700, 390], [390, 844], [360, 640], [320, 568], [1440, 900]]) {
    await p.setViewportSize({ width, height });
    await mesurer(p, 'Palmarès du Club', { garde: false });
    const ok = await p.locator('.ct-palmares').evaluate(el => {
      const [a, b] = [...el.querySelectorAll('.rn-boite')].map(x => x.getBoundingClientRect());
      return (innerWidth < 700 ? b.top >= a.bottom : b.left >= a.right)
        && [...el.querySelectorAll('.rn-boite, .ct-ligne, .ct-ligne > span')].every(x => x.scrollWidth <= x.clientWidth + 1);
    });
    if (!ok || (await fiche()) !== cran) ecarts.push(`${width} × ${height}`);
  }
  exiger('Palmarès : la sélection reste et les deux tableaux tiennent en largeur', !ecarts.length, ecarts.join(' · '));
  await p.keyboard.press('Escape');
  exiger('consulter les crans garde les médailles, le tirage et le cran choisi', avant === await lire() && coach === await tirage() && await b('cran', 1).getAttribute('aria-pressed') === 'true');
  await p.close();
  for (const [nom, options, attendu, exigence] of [
    ['première run', { runs: 0, coupes: 0, meilleur: null, exigence: 0, ecussons: 0, ecussonsAVie: 0, jalons: {} }, /Aucune run finie.*Club de quartier.*120 médailles/, /première Coupe/],
    ['ancien solde', { meilleur: null, exigence: 0, solde: { ...club.solde, rendu: 42 }, arret: { verse: 19 } }, /La Coupe.*42 médailles remboursées.*19 médailles à l’arrêt/, /Ouvert/],
    ['dernier rang', { ecussonsAVie: 1300, exigence: 3, club: { pris: ['ecusson:couronne'] } }, /Dynastie.*Ton rang.*Royaux.*À toi/, /gagné la Coupe au dernier cran/],
    ['exploit à faire', { coupes: 0, exigence: 0, ecussonsAVie: 1250, jalons: { series: true, ronde: true }, meilleur: { ronde: 2, pts: 91 } }, /2 rondes gagnées.*Dynastie.*Jouer la finale À faire/, /première Coupe/],
  ]) {
    const q = await ouvrirPage({ ...club, ...options });
    const texte = `${await q.p.locator('[data-defile=palmares]').innerText()} ${await q.fiche()}`.replace(/\s+/g, ' ');
    await q.voir(nom === 'dernier rang' ? 'cran:3' : 'cran:1').click();
    exiger(`Palmarès : ${nom}`, attendu.test(texte) && exigence.test(await q.fiche()) && q.avant === await q.lire());
    await q.p.close();
  }
}

/* Le départ de la bêta, puis le repêchage qui en sort. Une saison bloquée garde le chargement ouvert le temps de tourner l'écran. */
async function verifierDepart(riche) {
  let liberer;
  const attente = new Promise(r => { liberer = r; });
  const ameliorations = { budget: 4, relances: 2, coach: 2, piece: 1, retirage: 1 };
  const club = { ...riche, ameliorations, actives: Object.keys(ameliorations), tirageDuDepart: { cap82_beta: 'controle-1', cap82_run: 'autre' } };
  const p = await ouvrir(null, club, null, [390, 844], attente);
  const bouton = (a, v) => p.locator(`#runModal [data-a="${a}"]${v == null ? '' : `[data-v="${v}"]`}`);
  const lu = () => p.evaluate(() => JSON.parse(localStorage.getItem('cap82_beta')));
  const choisi = a => p.locator(`.rn-depart [data-a="${a}"][aria-pressed=true]`);
  const chiffres = () => p.locator('.rn-depart').innerText().then(t => t.replace(/\s+/g, ' '));
  await bouton('cran', 2).tap();
  await bouton('saison', 'troisPoints').tap();
  await bouton('posee', 'avance').tap();
  const texte = await chiffres(), ecarts = [];
  exiger('départ : l’avance retire 3 M$ et ajoute 40 jetons, les deux exigences du cran 2 se cumulent',
    texte.includes('Budget 81,5 M$ → 78,5 M$ Jetons 40 → 80 Relances 2') && texte.includes('2 +5 +1 ×1,30 Ouvert 3 +10 +1 ×1,45 Fermé') && await bouton('cran', 3).isDisabled(), texte.slice(texte.indexOf('Au repêchage')));
  for (const [width, height] of [[320, 568], [390, 844], [844, 390], [700, 720], [820, 1180], [1200, 800], [1366, 768], [1440, 900]]) {
    await p.setViewportSize({ width, height });
    await mesurer(p, 'Départ de la bêta', { garde: false });
    const ok = await p.locator('.rn-depart').evaluate(el => {
      const cols = [...el.querySelectorAll('.rn-boite')], n = innerWidth >= 1200 ? 3 : innerWidth >= 700 ? 2 : 1;
      return cols.length === n && cols.every((x, i) => x.scrollWidth <= x.clientWidth + 1 && (!i || x.getBoundingClientRect().left >= cols[i - 1].getBoundingClientRect().right) &&
        (n !== 3 || x.scrollHeight <= x.clientHeight + 1)) && el.querySelectorAll('[data-coach]').length === 3 &&
        el.querySelectorAll('[aria-pressed=true]').length === 5 && el.querySelector('[data-a=posee][aria-pressed=true]').dataset.v === 'avance';
    });
    if (!ok) ecarts.push(width);
  }
  exiger('départ : les cinq choix survivent à la rotation, les trois colonnes du PC tiennent en hauteur', !ecarts.length, ecarts.join());
  await bouton('posee', 'aucune').click();
  exiger('sans avance, budget et caisse reviennent au départ', (await chiffres()).includes('Budget 81,5 M$ Jetons 40 Relances 2'));
  await bouton('posee', 'avance').click();
  await bouton('choisir-coach', 1).click();
  const derniere = bouton('piece-depart').last(), piece = await derniere.getAttribute('data-v');
  await derniere.focus(); await p.keyboard.press('Enter'); await p.keyboard.press('Enter');
  const coach = await choisi('choisir-coach').getAttribute('data-coach');
  exiger('deux Entrée choisissent la pièce, gardent le focus et ne lancent rien', await choisi('piece-depart').evaluate(b => b === document.activeElement) &&
    await choisi('piece-depart').getAttribute('data-v') === piece && !await lu());
  await bouton('prendre-coach').dblclick();
  await p.setViewportSize({ width: 820, height: 1180 });
  await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  exiger('un double toucher puis une rotation en plein chargement ne rouvrent pas les choix', await p.locator('#runModal .rn-attente').isVisible() &&
    !await bouton('prendre-coach').count() && !await lu());
  liberer();
  await bouton('retirer').waitFor({ timeout: 90000 });
  const conforme = r => r.phase === 'repechage' && r.rep.tour === r.rep.debut && r.cartes && r.numero === 13 && r.coach.id === coach && r.banc[1] === piece &&
    r.regles.saison === 'troisPoints' && r.regles.posee === 'avance' && r.regles.exigence === 2 && r.regles.cible === 5 && r.regles.prime === 1.3 &&
    r.jetons === 80 && r.avance === 3000000 && r.coeurs === 3 && r.regles.controle.tenir === 1 && r.rep.relances === 2 &&
    Math.round(r.plafond - RUN.ESPACE - r.regles.controle.retenue - r.avance) === 78500000;
  const m = await p.evaluate(() => JSON.parse(localStorage.cap82_rogue));
  exiger('au repêchage, les chiffres et les cinq choix annoncés, seule la graine de la bêta est consommée', conforme(await lu()) && m.runs === 13 &&
    !m.tirageDuDepart.cap82_beta && m.tirageDuDepart.cap82_run === 'autre');
  await bouton('retirer').click();
  const retire = await lu();
  exiger('refaire le tirage conserve le banc et compte l’avance une seule fois', conforme(retire) && retire.regles.controle.retire && !await bouton('retirer').count());
  await p.reload(); await p.locator('[data-menu=rogue]').click(); await bouton('repecher').waitFor({ timeout: 90000 });
  exiger('reprendre la bêta garde les mêmes choix et le deuxième tirage', conforme(await lu()) && !await bouton('retirer').count() &&
    (await lu()).imposes.join() === retire.imposes.join());
  await p.close();
}
// Le départ : aucune run gardée.
{
  const page = await ouvrir(null);
  await mesurer(page, 'le départ');
  exiger('première run du Rogue : les joueurs fournis, une carte d’entraîneur, la règle de la saison et la carte de run au choix, aucun cran', await page.locator('.rn-depart [data-coach]').count() === 1 &&
    await page.locator('.rn-depart [data-a=saison]').count() > 1 && await page.locator('.rn-depart [data-a=posee]').count() > 1 && !await page.locator('.rn-depart [data-a=cran]').count() && (await page.locator('.rn-depart').innerText()).includes('au plus bas salaire'));
  await page.close();
}
/*
 * ENTRE DEUX RUNS (V28, tranche 5). Un club qui a gagné : deux Coupes (ses crans), une philosophie tout juste ouverte (sa
 * case au loto), des médailles à dépenser. Puis un méta d'avant la V28, qui ouvre sur son solde.
 */
const meta = { present: [] };
{
  const RICHE = { ecussons: 300, ecussonsAVie: 900, voies: ['rapaces'], nouvelle: 'rapaces', coupes: 2, exigence: 1, cran: 1, runs: 12, jalons: { series: true, ronde: true },
    meilleur: { pts: 27, ronde: 3, coupe: true }, club: { club: 'harfangs', palette: 'etoiles', pris: ['club:harfangs'] }, recompenses: {}, solde: { avant: 0, rendu: 0, familles: [], voies: [], vu: true } };
  await verifierControle(RICHE);
  await verifierVariete(RICHE);
  await verifierTenue(RICHE);
  await verifierPalmares(RICHE);
  await verifierDepart(RICHE);
  // Son cartable : l'effectif d'une vraie saison (des éditions, des copies, des gravures), deux entraîneurs.
  const source = saves.portes || saves.resultat, eds = ['legendaire', 'rare', 'hors', 'peu'];
  const CARTABLE = { v: 1, migre: true, joueurs: Object.fromEntries(source.joueurs.map((j, i) => [j.k, { v: { [eds[i] || 'commune']: 1 }, n: 1 + (i % 5 === 0 ? 2 : 0),
    ...(i < 2 ? { legendes: [{ type: 'chapeau', run: 'a', extra: 3 }, { type: 'quaranteButs', run: 'a' }, { type: 'coupe', run: 'a' }, { type: 'bourreau', run: 'b', extra: 'MTL' }, { type: 'dixButs', run: 'c' }] } : {}) }])),
    coachs: { '1976-77_MTL': { n: 'Scotty Bowman', cle: 'etoiles', rang: 1, fiche: '60-8-12', r: 4 }, '1998-99_STL': { n: 'Joel Quenneville', cle: 'tortue', rang: 6, fiche: '37-32-13', r: 1 } } };
  const page = await ouvrir(null, RICHE, CARTABLE);
  await mesurer(page, 'le départ, ses crans');
  meta.present.push(['les crans du départ', await page.$$eval('.rn-depart .pa-cran [data-a="cran"]', l => l.length) === 4 && await page.$$eval('.rn-depart .pa-cran [data-a="cran"]:not([disabled])', l => l.length) === 3]);
  meta.present.push(['ton entraîneur tiré pour toi, et « Commencer »', !!await page.$('#runModal .rn-vignette .rn-c') && !!await page.$('#runModal [data-a="prendre-coach"]')]);
  for (const [nom, a, v] of [['le Club : le contrôle', 'club'], ['le Club : la variété', 'page', 'variete'],['ton club', 'page', 'club'], ['ton club : les couleurs', 'rayon', 'palette'], ['l\'Album', 'page', 'album'], ['l\'Album, la page suivante', 'album-page', '1'], ['l\'Album : les gravées', 'album-seg', 'gravees'], ['l\'Album : les entraîneurs', 'album-seg', 'coachs'], ['le palmarès', 'page', 'palmares']]) {
    if (!await geste(page, a, v)) { fautes.defile.push(`${nom} : un geste manque (${a})`); continue; }
    // L'Album charge les saisons de sa page : ses six cartes arrivent, aucune tuile ne reste vide.
    if (nom.startsWith('l\'Album') && a !== 'album-seg') await page.waitForFunction(() => !document.querySelector('#runModal .rn-album .rn-vide'), null, { timeout: 20000 }).catch(() => {});
    await mesurer(page, nom);
    if (nom === 'l\'Album') {
      const cartes = page.locator('.rn-album button'), premiere = await cartes.first().getAttribute('data-v');
      const six = await cartes.locator('.carton').count() === 6 && premiere === source.joueurs[0].k;
      await cartes.first().tap();
      await mesurer(page, 'Album : carte agrandie', { garde: false });
      meta.present.push(['l’Album montre six vraies cartes, la plus belle d’abord, et ses cinq gravures', six && await page.locator('.ab-fiche .carton').count() === 1 && await page.locator('.ab-fiche .rn-pied b').count() === 5]);
      await page.keyboard.press('Escape');
      await geste(page, 'album-page', '1');
      await page.waitForSelector('.rn-album .carton');
      const nom = await cartes.first().getAttribute('aria-label');
      await geste(page, 'album-page', '-1');
      const saisie = await page.locator('[data-filtre=nom]').evaluate((b, n) => {
        b.focus();
        b.value = n;
        b.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
        const suivi = document.querySelector('.rn-album button')?.getAttribute('aria-label') === n;
        b.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
        return suivi && document.activeElement === b;
      }, nom);
      await page.waitForSelector('.rn-album .carton');
      const retrouve = await cartes.first().getAttribute('aria-label') === nom;
      await page.locator('[data-filtre=nom]').fill('');
      await page.locator('[data-filtre=ed]').selectOption('legendaire');
      await cartes.first().tap();
      await page.setViewportSize({ width: 820, height: 1180 });
      await page.waitForSelector('.ab-album .rn-cote');
      const filtre = await page.locator('[data-filtre=ed]').inputValue() === 'legendaire' && await cartes.count() === 1;
      await page.setViewportSize({ width: 390, height: 844 });
      await geste(page, 'fermer-album');
      exiger('Album tactile : saisie sans perdre le clavier, nom hors page et même carte filtrée après rotation', saisie && retrouve && filtre && await cartes.count() === 1 && await cartes.first().getAttribute('data-v') === premiere);
      await page.locator('[data-filtre=ed]').selectOption('');
    }
  }
  const pc = await ouvrir(null, RICHE, CARTABLE, [1440, 900]);
  await geste(pc, 'club'); await geste(pc, 'page', 'album');
  await pc.waitForSelector('.ab-fiche .carton');
  const gravures = await pc.locator('.ab-fiche .rn-pied b').count();
  await geste(pc, 'album-page', '1');
  await pc.waitForSelector('.ab-fiche .carton');
  const nom = await pc.locator('.ab-fiche .rn-h').textContent();
  await geste(pc, 'album-page', '-1');
  await pc.locator('[data-filtre=nom]').fill(nom.toLowerCase());
  const retrouve = await pc.locator('.ab-fiche .rn-h').textContent() === nom;
  await pc.locator('[data-filtre=nom]').fill('');
  await pc.locator('[data-filtre=ed]').selectOption('legendaire');
  exiger('Album PC : cinq gravures, recherche hors page puis filtre par édition', gravures === 5 && retrouve && await pc.locator('.rn-album button').count() === 1);
  await mesurer(pc, 'Album filtré sur PC', { garde: false });
  await pc.close();
  // Le Club se ferme sur le départ, là d'où on venait.
  await geste(page, 'fermer-club');
  meta.present.push(['le Club se ferme sur le départ', !!await page.$('#runModal [data-a="prendre-coach"]')]);
  await page.close();
}
{
  // Le solde le plus chargé : les neuf familles de déblocages, une run arrêtée, les cinq philosophies d'une Dynastie.
  const AVANT = { jeu: 'v27', ecussons: 232, ecussonsAVie: 1700, deblocages: ['caisse1', 'garder1', 'plafond1', 'classeur1', 'monte_bronze_1', 'banc1', 'commanditaire1', 'packGardiens', 'plombiersPlus'], coupes: 1, runs: 20,
    jalons: { series: true, ronde: true, finale: true }, arret: { runs: 2, verse: 172 }, recompenses: {} };
  const page = await ouvrir(null, AVANT);
  await mesurer(page, 'le solde');
  await geste(page, 'solde-depart');
  meta.present.push(['le solde vu, le départ suit', !!await page.$('#runModal [data-a="prendre-coach"]')]);
  await page.close();
}
{
  // UNE RUN D'AVANT LA V30 (la run en carte) : le Rogue est devenu une saison, elle s'arrête à l'ouverture — ses médailles
  // gagnées versées une fois, le départ le dit, et la run gardée s'efface. Rouvrir ne verse rien de plus.
  const vieille = { v: 3, graine: 'vieille', numero: 2, regles: { exigence: 0, prime: 1 }, jetons: 34, actes: [{ pts: 9, tenu: true, medailles: 25 }, { pts: 6, tenu: false, medailles: 5 }], series: null, fin: null }, du = medaillesDe(vieille);
  const page = await ouvrir(vieille, { jeu: 'v28', ecussons: 10, ecussonsAVie: 10, runs: 3, recompenses: {}, solde: { avant: 0, rendu: 0, familles: [], voies: [], vu: true } });
  await mesurer(page, 'le départ, une run d\'avant arrêtée');
  const lu = () => page.evaluate(() => ({ run: localStorage.getItem('cap82_run'), m: JSON.parse(localStorage.getItem('cap82_rogue') || '{}').ecussons, mot: (document.querySelector('#runModal .rn-plan') || {}).textContent || '' }));
  const un = await lu();
  await geste(page, 'quitter');
  await page.click('#menuDepart [data-menu="rogue"]');
  await page.waitForSelector('#runModal .rn-plan [data-a="prendre-coach"]', { timeout: 60000 });
  const deux = await lu();
  meta.present.push([`une run d'avant s'arrête : ${du} médailles versées une fois, dites au départ, la run effacée`, du > 0 && un.run === null && un.m === 10 + du && un.mot.includes(`+${du} médailles`) && deux.m === un.m && !deux.mot.includes('médailles</span>')]);
  await page.close();
}
/* Le même soir des deux côtés de 700 px : le calcul avant l'arrivée du remplaçant, la sélection, la place et les retours. */
async function verifierComparaisons(source) {
  const S = rouvrir(source);
  continuer(S);
  const R = S.R, montant = n => `${n.toLocaleString('fr-CA', { maximumFractionDigits: 2 })} $`;
  const doigt = (p, a, v) => p.locator(`#runModal [data-a="${a}"]${v == null ? '' : `[data-v="${v}"]`}`).first().click({ timeout: 5000 });
  const tourner = async (p, width, height, sel) => {
    await p.setViewportSize({ width, height });
    await p.waitForSelector(sel, { timeout: 5000 });
  };
  const place = (p, nom) => p.locator(`[data-defile="${nom}"]`).evaluate(b => [b.scrollTop, b.scrollLeft].join());
  const p = await ouvrir(R, null, null, [390, 844]);
  await doigt(p, 'onglet', 'masse');
  const ligne = p.locator('[data-a=contrat]').nth(18), cle = await ligne.getAttribute('data-v');
  const j = R.joueurs.find(x => x.k === cle), salaire = prixDe(S, S.roster[j.i]), reste = resteDe(S, S.roster[j.i]);
  await ligne.tap();
  const apercu = p.locator('.rn-apercu-bas');
  const libre = (await apercu.textContent()).includes(montant(espaceDe(S) + salaire - reste));
  await doigt(p, 'contrats', 'sorties');
  const avant = await place(p, 'masse'), retenue = (await apercu.textContent()).includes(montant(reste));
  await apercu.tap();
  const fiche = p.locator('.mc-fiche [data-a=fiche]');
  await mesurer(p, 'Masse, le détail', { garde: false });
  const ouvert = await fiche.getAttribute('data-v') === cle;
  await tourner(p, 700, 390, '.mc-bureau .rn-cote');
  const couche = await fiche.getAttribute('data-v') === cle && await p.locator('[data-a=contrat][aria-pressed=true]').getAttribute('data-v') === cle;
  await tourner(p, 390, 844, '.mc-bureau [data-a=fermer-detail]');
  await p.keyboard.press('Tab');
  await p.keyboard.press('Escape');
  const retour = await place(p, 'masse') === avant && await p.evaluate(k => document.activeElement.dataset.v === k, cle);
  await apercu.tap();
  await doigt(p, 'contrat-lignes');
  const tenu = await p.locator('.al-joueur[aria-pressed=true] + .rn-vers-fiche').getAttribute('data-v');
  exiger('Masse : montant des deux aperçus, rotation, Échap à la même ligne et joueur tenu à l’Alignement',
    libre && retenue && ouvert && couche && retour && tenu === cle, `${cle} · ${[libre, retenue, ouvert, couche, retour, tenu === cle].join(' / ')}`);

  await doigt(p, 'onglet', 'ligue');
  const i = R.matchs[0].i, rencontres = R.matchs.flatMap((m, k) => m.i === i ? [k] : []);
  for (let k = R.matchs.length; k < RUN.LIGUE.MATCHS; k++) if (matchNo(S, k).i === i) rencontres.push(k);
  await doigt(p, 'comparer-club', i);
  const rang = await place(p, 'classement');
  await apercu.tap();
  const contre = p.locator('[data-defile=adversaire]');
  const numeros = await contre.locator('.rn-l:not(.rn-tete,.rn-unite)').evaluateAll(l => l.map(x => Number(x.firstChild.textContent) - 1).sort((a, b) => a - b));
  await doigt(p, 'club-vu', i);
  await p.keyboard.press('Escape');
  const club = await contre.locator(`[data-a=club-vu][data-v="${i}"]`).count() === 1;
  const ancien = contre.locator('[data-a=match-vu][data-v="0"]');
  await ancien.scrollIntoViewIfNeeded();
  const position = await place(p, 'adversaire');
  await ancien.tap();
  await p.keyboard.press('Escape');
  const feuille = await place(p, 'adversaire') === position && await ancien.count() === 1;
  await p.keyboard.press('Escape');
  const liste = await place(p, 'classement') === rang && await p.locator('[data-a=comparer-club][aria-pressed=true]').getAttribute('data-v') === String(i);
  exiger('Ligue : toutes les rencontres du premier adversaire, retour des joueurs et de la première archive au classement',
    numeros.join() === rencontres.join() && club && feuille && liste, `${numeros} sur ${rencontres} · ${[club, feuille, liste].join(' / ')}`);
  await tourner(p, 700, 390, '.lg-ligue .rn-cote');
  const marge = await p.locator('[data-a=tri-clubs][data-v=pts]').evaluate(x => x.closest('.rn-boite').getBoundingClientRect().right - x.getBoundingClientRect().right);
  await contre.evaluate(b => { b.scrollTop = b.scrollHeight; });
  await p.locator('[data-a=comparer-club]').last().tap();
  const visible = await contre.evaluate(b => b.scrollTop === 0 && b.getBoundingClientRect().bottom <= innerHeight);
  exiger('Ligue à 700 × 390 : les points se lisent et le dernier club ramène la fiche en haut', marge >= 12 && visible, `${marge} px`);
  await doigt(p, 'seg-l', 'cedule');
  const choix = soirsAPoser(S), aPoser = choix.find(x => x.k > R.matchs.length && !x.pose);
  const gestes = await p.locator('[data-a=poser-soir]').evaluateAll(l => l.map(x => Number(x.dataset.v.split(':')[0])));
  const poser = aPoser && await geste(p, 'poser-soir', `${aPoser.k}:1`) && await geste(p, 'poser-soir', `${aPoser.k}:`);
  exiger('Cédule : seuls les soirs du quart permis, poser puis retirer une affiche d’avance', poser && gestes.join() === choix.map(x => x.k).join());
  await p.close();

  for (const [posee, part] of [['navette', RUN.ECOLE], ['deuxvolets', 0], ['bonis', RUN.BONIS.PART]]) {
    const jeu = rouvrir(R);
    jeu.R.regles.posee = posee;
    jeu.R.avance = 250000;
    const cases = SLOTS.filter(s => !s.extra && (posee === 'bonis' || s.scratch));
    const prix = s => prixDe(jeu, jeu.roster[s.i]), s = cases.sort((a, b) => prix(b) - prix(a))[0];
    const k = jeu.R.joueurs.find(x => x.i === s.i).k, sans = { ...jeu, roster: { ...jeu.roster, [s.i]: null } };
    const disponible = espaceDe(sans) - resteDe(jeu, jeu.roster[s.i]);
    const page = await ouvrir(jeu.R, null, null, [320, 568]);
    await doigt(page, 'onglet', 'masse');
    await doigt(page, 'contrat', k);
    await page.locator('.rn-apercu-bas').tap();
    const comptes = () => page.locator('.mc-bureau .rn-entete').evaluateAll(l => Object.fromEntries(l.map(x => [x.firstChild.textContent, x.lastChild.textContent])));
    const lu = await comptes();
    await tourner(page, 820, 1180, '.mc-bureau .rn-cote');
    await doigt(page, 'contrats', 'sorties');
    const valeurs = { Salaire: prix(s), 'Au plafond': prix(s) * part, 'Après son départ': disponible, Masse: masseDe(jeu), Avance: jeu.R.avance };
    exiger(`Masse : ${posee}, l’avance à part et les mêmes montants à 320 et 820 px`,
      Object.entries(valeurs).every(([nom, n]) => lu[nom] === montant(n)) && JSON.stringify(lu) === JSON.stringify(await comptes()), `${lu['Au plafond']} · ${lu['Après son départ']}`);
    await page.close();
  }
}
/* Un même échange, au doigt ou à la souris. Avant la confirmation, seules les deux cases choisies s’allument. */
async function verifierEchange(page) {
  const { width, height } = page.viewportSize(), tel = width < 700;
  const cible = (a, v) => page.locator(`#runModal [data-a="${a}"]${v == null ? '' : `[data-v="${v}"]`}`).first();
  const toucher = (a, v) => cible(a, v)[width < 1000 ? 'tap' : 'click']({ timeout: 5000 });
  const cles = sel => page.locator(sel).evaluateAll(l => l.map(b => b.dataset.v));
  const ordre = () => cles('.al-case .rn-vers-fiche'), avant = await ordre(), attendu = avant.slice();
  [attendu[0], attendu[3]] = [avant[3], avant[0]];
  const duo = async () => (await cles('.rn-tenu .rn-face button')).join() === [avant[0], avant[3]].join();
  const ouverture = async () => { if (tel) await toucher('detail-bureau'); };
  const fermer = async () => { if (tel) await toucher('fermer-detail'); };
  await toucher('case', 0);
  await toucher('case', 3);
  const visibles = await page.locator('.al-case .al-joueur').evaluateAll(l => l.filter(x => {
    const b = x.closest('.rn-boite').getBoundingClientRect(), r = x.getBoundingClientRect();
    const fiche = x.nextElementSibling.getBoundingClientRect();
    return r.top >= b.top - 1 && r.bottom <= b.bottom + 1 && Math.min(fiche.width, fiche.height, r.right - fiche.right, r.height) >= 44;
  }).length);
  const pret = visibles >= 3 && (!tel || (await cible('detail-bureau').innerText()).includes('Comparer')) && await cible('echanger').isEnabled();
  await mesurer(page, 'Alignement, proposition', { garde: false });
  await toucher('chiffres', 'tout');
  await toucher('tri-effectif', 6);
  const tri = await page.locator('.al-effectif .al-rang').count() === avant.length &&
    (await cles('.al-effectif [data-a=case][aria-pressed=true]')).sort().join() === '0,3';
  await ouverture();
  const memes = await duo();
  await fermer();
  await toucher('chiffres', '');
  await ouverture();
  await toucher('apport');
  if (tel) await toucher('fermer-plan');
  else await toucher('seg-a', 'lignes');
  const garde = await duo() && await page.locator('.rn-tenu .rn-cmp').evaluate(el => [...el.children].every(c => c.scrollWidth <= c.clientWidth + 1));
  await fermer();
  await toucher('case', 18);
  const refus = await cible('echanger').isDisabled() && (await cles('[data-a=case][aria-pressed=true]')).join() === '0' &&
    (await page.locator(tel ? '.rn-apercu-bas' : '.al-portrait').textContent()).includes('ne joue pas');
  await toucher('case', 3);
  const intact = (await ordre()).join() === avant.join();
  if (width === 390) await ouverture();
  await toucher('echanger');
  const bouge = (await ordre()).join() === attendu.join() && await page.locator('.rn-bouge b').count() === 2;
  await mesurer(page, 'Alignement, les deux destinations', { garde: false });
  await toucher('defaire');
  const retour = (await ordre()).join() === avant.join();
  exiger(`Plan et Effectif à ${width} × ${height} : tri, banc, refus, deux cases échangées et retour`,
    avant.length >= 23 && pret && tri && memes && garde && refus && intact && bouge && retour,
    JSON.stringify({ visibles, pret, tri, memes, garde, refus, intact, bouge, retour }));
}
const ECRANS_DES_LIGNES = [[390, 844], [320, 568], [568, 320], [690, 320], [700, 390]];
async function verifierLignes(source) {
  const S = rouvrir(source);
  continuer(S);
  const p = await ouvrir(S.R, null, null, [390, 844]);
  const toucher = (a, v) => p.locator(`#runModal [data-a="${a}"]${v == null ? '' : `[data-v="${v}"]`}`).first().tap({ timeout: 5000 });
  await toucher('onglet', 'alignement');
  for (const [width, height] of ECRANS_DES_LIGNES) {
    await p.setViewportSize({ width, height });
    await p.waitForSelector(width < 700 ? '.al-bas' : '.al-bureau .rn-cote');
    if (width === 320) {
      const lignes = p.locator('[data-defile=lignes]'), ordre = () => lignes.locator('.rn-vers-fiche').evaluateAll(l => l.map(x => x.dataset.v).join());
      const avant = await ordre(), bas = await lignes.evaluate(x => { x.scrollTop = x.scrollHeight; return x.scrollTop; });
      await toucher('ranger');
      await mesurer(p, 'Ranger, la confirmation', { garde: false });
      exiger('À 320 px, le premier toucher sur Ranger attend sans remonter la liste', await ordre() === avant &&
        await lignes.evaluate(x => x.scrollTop) === bas && await p.locator('.al-ranger.rn-arme').count() === 1);
    }
    await verifierEchange(p);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForSelector('.al-bas');
  const place = () => p.locator('.al-bureau .rn-boite').evaluate(el => [el.scrollTop, el.scrollLeft].join());
  await toucher('case', 18);
  await toucher('case', 19);
  const avant = await place();
  await toucher('detail-bureau');
  const gardiens = (await p.locator('.rn-cmp').textContent()).includes('% arr.');
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForSelector('.rn-cote .rn-tenu');
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForSelector('[data-a=fermer-detail]');
  await p.keyboard.press('Tab');
  await p.keyboard.press('Escape');
  const retour = await place() === avant && await p.evaluate(() => document.activeElement.dataset.v === '19');
  await toucher('chiffres', 'tout');
  await p.locator('[data-defile=chiffres]').evaluate(el => { el.scrollLeft = el.scrollWidth; });
  const glisse = await place();
  await toucher('detail-bureau');
  await toucher('fermer-detail');
  exiger('Alignement : les deux gardiens, rotation, Échap et défilement de l’effectif', gardiens && retour && await place() === glisse,
    `${avant} · ${glisse} puis ${await place()}`);
  await toucher('chiffres', '');
  await toucher('lacher');
  const rappels = SLOTS.filter(s => s.scratch && !s.extra).flatMap(b => SLOTS.filter(s => !s.scratch).map(a => [a.i, b.i]));
  const [i, j] = rappels.find(([a, b]) => siTenu(S, a, b)?.moins.length) || [], si = siTenu(S, i, j);
  if (si) {
    await toucher('case', i);
    await toucher('case', j);
    const dit = await p.locator('.rn-apercu-bas').textContent();
    await toucher('detail-bureau');
    const detail = await p.locator('.rn-tenu').textContent();
    exiger('En civil : les pertes comptées au bas sont nommées dans le détail', dit.includes(`−${si.moins.length} accord`) &&
      Object.values(si).flat().every(x => detail.includes(x.nom)), dit);
    await toucher('lacher');
    exiger('Lâcher depuis le détail ramène aux trios sans sélection', await p.locator('.al-unite').count() === 9 && !await p.locator('[data-a=case][aria-pressed=true]').count());
  } else exiger('Un réserviste dont l’entrée retire un accord', false);
  await p.close();
  S.R.regles.posee = 'navette';
  S.R.plafond = masseDe(S);
  const cas = rappels.find(([a, b]) => refusDe(S, a, b)?.plafond);
  if (!cas) return exiger('Un rappel que le plafond empêche', false);
  const q = await ouvrir(S.R, null, null, [320, 568]);
  await geste(q, 'onglet', 'alignement');
  await geste(q, 'case', cas[1]);
  await geste(q, 'case', cas[0]);
  const raison = await q.locator('.rn-apercu-bas .rn-rg').textContent();
  await geste(q, 'detail-bureau');
  exiger('La navette : le même refus au bas et dans la fiche, rappel impossible', raison.includes('plafond') &&
    (await q.locator('.al-portrait').textContent()).includes(raison) && await q.locator('[data-a=echanger]').isDisabled(), raison);
  await q.close();
}
async function verifierPret(source) {
  const { S, accord, joueur, pret } = source ? pretAccorde(source) || {} : {};
  if (!accord) return exiger('Un prêt qui joue avec un partenaire', false);
  const i = SLOTS.find(s => S.roster[s.i] === (accord.a === joueur ? accord.b : accord.a)).i;
  const page = await ouvrir(S.R, null, null, [390, 844]);
  await geste(page, 'onglet', 'alignement');
  await geste(page, 'case', i);
  await geste(page, 'detail-bureau');
  await geste(page, 'examiner', pret.i);
  const observe = (await page.locator('.rn-apercu-bas').textContent()).includes('Prêt') && !await page.locator('[data-a=case][aria-pressed=true]').count();
  await page.locator('.al-observe .rn-vers-fiche').tap();
  await page.waitForSelector('#hockeyCardModal .fiche-carte', { timeout: 5000 });
  await page.keyboard.press('Escape');
  exiger('Le partenaire en prêt ouvre sa carte sans bloquer les échanges', observe && await geste(page, 'case', 0) &&
    await geste(page, 'case', 3) && await page.locator('[data-a=echanger]').isEnabled(), joueur.n);
  await page.close();
}
/* D'un joueur à l'autre du doigt (JP, 2 janv. 2027), dans la fiche et dans le détail, et la couleur de son club sous son visage. */
async function verifierVoisins(source) {
  const S = rouvrir(source), page = await ouvrir(S.R, null, null, [390, 844]), doigt = await page.context().newCDPSession(page);
  const balayer = async (de, a, pendant) => {
    const touche = (type, x) => doigt.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y: 430 }] });
    await touche('touchStart', de);
    for (let i = 1; i <= 5; i++) await touche('touchMove', de + (a - de) * i / 5);
    const vu = pendant && await pendant();
    await touche('touchEnd');
    await page.waitForTimeout(80);
    return vu;
  };
  await geste(page, 'continuer');
  await geste(page, 'onglet', 'alignement');
  const ordre = () => page.locator('.rn-vers-fiche').evaluateAll(l => l.map(b => b.dataset.v));
  const nom = k => Object.values(S.roster).find(p => p && getPlayerKey(p) === k).n, titre = () => page.locator('#ficheTitre').textContent();
  const ouvrirLa = async i => { await page.locator('.rn-vers-fiche').nth(i).tap(); await page.waitForSelector('#hockeyCardModal .fiche-carte', { timeout: 5000 }); };
  const teintes = await page.locator('.al-case[style*="--eq"]').count(), L = await ordre();
  exiger('Alignement : presque chaque tuile porte la couleur du club de sa carte', teintes >= L.length - 3, `${teintes} sur ${L.length}`);
  await ouvrirLa(0);
  await page.locator('#hockeyCardModal .fc-tourner').tap();
  const indice = await balayer(300, 80, () => page.locator('.glisse-indice').evaluate(x => { const r = x.getBoundingClientRect(); x.style.pointerEvents = 'auto'; return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === x && x.textContent; }));
  const suivant = await titre() === nom(L[1]) && await page.locator('#hockeyCardModal .au-verso').count() === 1;
  await balayer(80, 300);
  const retour = await titre() === nom(L[0]);
  await balayer(80, 300);
  const tour = await titre() === nom(L.at(-1));
  await page.keyboard.press('Escape');
  const suivi = await page.locator('.al-observe .rn-vers-fiche').getAttribute('data-v') === L.at(-1);
  exiger('La fiche : le doigt passe au voisin, le nom sort du bord, le verso reste, la liste fait le tour et suit', !!indice && suivant && retour && tour && suivi, `${indice} · ${[suivant, retour, tour, suivi]}`);
  await geste(page, 'chiffres', 'tout');
  await geste(page, 'tri-effectif', 2);
  const T = await ordre();
  await ouvrirLa(0);
  await balayer(300, 80);
  const trie = await titre() === nom(T[1]);
  await page.keyboard.press('Escape');
  await geste(page, 'detail-bureau');
  await balayer(300, 80);
  const detail = (await page.locator('.al-identite b').textContent()).startsWith(nom(T[2]));
  exiger('L’Effectif trié : la fiche et le détail suivent son ordre', T.join() !== L.join() && trie && detail, `${[trie, detail]}`);
  await geste(page, 'fermer-detail');
  await geste(page, 'chiffres', '');
  await geste(page, 'case', 0);
  await ouvrirLa(1);
  await balayer(300, 80);
  await page.keyboard.press('Escape');
  exiger('Un joueur tenu le reste pendant qu’on lit les autres', await page.locator('[data-a=case][aria-pressed=true]').getAttribute('data-v') === '0');
  await page.close();
}
/* Le pointage est celui de la glace ; les patineurs du gérant passent devant sur la feuille seulement. */
async function verifierResultat(source) {
  const S = rouvrir(source), R = S.R, M = dernierMatch(S), p = await ouvrir(source);
  const lire = () => p.evaluate(() => localStorage.cap82_beta), avant = await lire();
  const toucher = (a, v) => p.locator(`#runModal [data-a="${a}"]${v == null ? '' : `[data-v="${v}"]`}`).first().tap({ timeout: 5000 });
  const boite = nom => p.locator(`.rn-boite[data-defile="${nom}"]`);
  const place = b => b.evaluate(x => [x.scrollTop, x.scrollLeft]);
  const tourner = async (width, height) => {
    await p.setViewportSize({ width, height });
    await p.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))));
  };
  const accord = async m => {
    const score = await p.locator('.rn-pointage .som-ligne > span:nth-child(2)').allTextContents();
    return score.join() === (m.visiteur ? [m.ga, m.gf] : [m.gf, m.ga]).join();
  };
  const vus = sel => p.locator(sel).evaluateAll(l => l.filter(x => {
    const b = x.closest('.rn-boite').getBoundingClientRect(), r = x.getBoundingClientRect();
    return r.top >= b.top - 1 && r.bottom <= b.bottom + 1;
  }).length);
  const noms = async ({ f, A }) => {
    const cles = c => f.alignes[c].slice().sort((a, b) => estD(a) - estD(b) || (f.minutes[c][getPlayerKey(b)] || 0) - (f.minutes[c][getPlayerKey(a)] || 0)).map(getPlayerKey);
    const attendus = (A === S.toi ? ['A', 'B'] : ['B', 'A']).map(cles);
    const lus = await p.locator('.som-feuille-table').evaluateAll(l => l.map(t => [...t.querySelectorAll('tbody [data-a=fiche]')].map(x => x.dataset.v)));
    return lus.length === 2 && lus.every((l, i) => l.length === 18 && l.join() === attendus[i].join());
  };
  const f = boite('feuille'), match = R.matchs.at(-1);
  exiger('Match : les trois étoiles et le premier but entiers avant de défiler', await accord(match) && await vus('.ent-etoile') === 3 && await vus('.som-but.but-eq') >= 1 &&
    (await p.locator('.rn-enjeu').innerText()).includes(R.ligue.fiches[0].slice(0, 3).join('-')) && !await p.locator('.rn-cible-match').count(), `${R.matchs.length} · ${match.t}`);
  // Même point au bord droit de Feuille avant et après le premier toucher, tout près de Continuer.
  const cible = await p.locator('[data-a=seg-r][data-v=feuille]').boundingBox();
  for (let i = 0; i < 2; i++) await p.touchscreen.tap(cible.x + cible.width - 4, cible.y + cible.height / 2);
  exiger('Deux touchers au bord de Feuille laissent le résultat ouvert', await f.count() === 1 && avant === await lire());
  for (const [w, h] of [...ECRANS_DES_LIGNES, [820, 1180]]) {
    await tourner(w, h);
    await toucher('seg-r', 'sommaire');
    const hauteur = await boite('buts').evaluate(b => b.clientHeight);
    const debout = await accord(match) && (w !== 568 || hauteur >= 150) && (w >= 700 || await commandesDuMatch(p));
    await mesurer(p, 'Match', { garde: false });
    await toucher('seg-r', 'chiffres');
    const chiffres = await accord(match) && await p.locator('.som-gard').count() === 2 && !await p.locator('.som-but.but-eq').count() &&
      await p.locator('.som-glace').count() === 1 && await p.locator('.som-pun:not(.som-coup,.som-melee,.som-bagarre,.som-bless)').count() === M.f.punitions.length;
    await mesurer(p, 'Résultat, les chiffres', { garde: false });
    await toucher('seg-r', 'feuille');
    await mesurer(p, 'Résultat, les deux clubs', { garde: false });
    const lignes = await vus('.som-feuille-table tbody tr');
    const fige = await f.evaluate(b => {
      const cadre = b.getBoundingClientRect(), rect = x => x.getBoundingClientRect();
      b.scrollLeft = b.scrollWidth;
      return [...b.querySelectorAll('table')].every(t => {
        const dernier = t.tBodies[0].rows[17];
        if (!dernier) return false;
        b.scrollTop += rect(dernier).bottom - cadre.bottom;
        const tete = rect(t.querySelector('th')), nom = rect(dernier.cells[0]), fin = rect(dernier.lastElementChild);
        return tete.top >= cadre.top - 1 && tete.bottom <= nom.top + 1 && nom.bottom <= cadre.bottom + 1 &&
          nom.left >= cadre.left - 1 && nom.right < fin.left && fin.right <= cadre.right + 1 && dernier.lastElementChild.textContent.length;
      });
    });
    exiger(`Résultat à ${w} × ${h} : même pointage, 36 noms dans l’ordre, titres et PUN au dernier joueur`, debout && chiffres &&
      await accord(match) && await noms(M) && fige && (w !== 568 || lignes >= 3), `${hauteur} px de lecture · ${lignes} lignes`);
    await f.evaluate(b => b.scrollTo(0, 0));
  }
  await tourner(390, 844);
  await f.evaluate(b => b.scrollTo(b.scrollWidth, 480));
  const glisse = await place(f), joueur = f.locator('tbody tr').nth(13).locator('button');
  await toucher('seg-r', 'chiffres');
  await toucher('seg-r', 'feuille');
  const conserve = (await place(f)).every((x, i) => Math.abs(x - glisse[i]) <= 1);
  await joueur.tap();
  await p.waitForSelector('#hockeyCardModal .fiche-carte', { timeout: 5000 });
  await p.keyboard.press('Escape');
  const retour = (await place(f)).join() === glisse.join();
  await tourner(700, 390);
  const visible = () => joueur.evaluate(x => { const c = x.closest('.rn-boite').getBoundingClientRect(), r = x.getBoundingClientRect(); return r.top >= c.top && r.bottom <= c.bottom; });
  const couche = await visible();
  await tourner(390, 844);
  exiger('Feuille : Chiffres, la carte et une rotation ramènent au joueur sans modifier la run', glisse.every(x => x > 0) && conserve && retour && couche && await visible() && avant === await lire(), `${glisse} · ${[conserve, retour, couche]}`);
  await geste(p, 'continuer');
  await toucher('onglet', 'club');
  await toucher('seg-c', 'matchs');
  const premiere = p.locator('[data-a=match-vu][data-v="0"]');
  await premiere.scrollIntoViewIfNeeded();
  const liste = await place(boite('matchs')), archive = matchPasse(S, 0), intact = await lire();
  await premiere.tap();
  const premier = await commandesDuMatch(p) && await accord(R.matchs[0]) && !(await place(boite('buts')))[0] && !await p.locator('.rn-enjeu,.rn-soir,.som-saillants,.rn-cible-match').count();
  await toucher('seg-m', 'feuille');
  const parti = [...archive.f.alignes.A, ...archive.f.alignes.B].find(x => !joueurDeLaRun(S, getPlayerKey(x)));
  const ordre = await noms(archive) && (await place(f)).join() === '0,0';
  if (parti) {
    await toucher('fiche', getPlayerKey(parti));
    await p.waitForSelector('#hockeyCardModal .fiche-carte', { timeout: 5000 });
    await p.keyboard.press('Escape');
  }
  await tourner(700, 390);
  const gauche = boite('bilan');
  await gauche.evaluate(b => { b.scrollTop = b.scrollHeight; });
  const bas = await place(gauche);
  await toucher('seg-m', 'chiffres');
  const cote = await gauche.locator('.ent-etoile').count() === 3 && await gauche.locator('.som-gard').count() === 2 &&
    await p.locator('.som-gard').count() === 2 && (await place(gauche)).join() === bas.join() && bas[0] > 0 && !await boite('chiffres').locator('.som-glace').count();
  await tourner(390, 844);
  await p.keyboard.press('Escape');
  exiger('Mon club : la première feuille, un joueur parti, les étoiles et les gardiens à gauche, retour à la ligne', premier && ordre && !!parti && cote &&
    (await place(boite('matchs'))).join() === liste.join() && intact === await lire(), `${parti?.n} · ${[premier, ordre, cote]}`);
  await p.close();
}
const commandesDuMatch = page => page.locator('.rn-resultat + .rn-bas button').evaluateAll(l => {
  if (l.length !== 4 || l.slice(0, 3).map(b => b.textContent).join() !== 'Match,Chiffres,Feuille') return false;
  const rect = b => b.getBoundingClientRect(), suite = rect(l[3]);
  return suite.width <= 116 && suite.left >= rect(l[2]).right + 8 && l.every(b =>
    Math.abs(rect(b).top - suite.top) < 1 && rect(b).height === 44 && rect(b).width >= 44 &&
    b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1);
});
async function verifierSoirs() {
  for (const nom of SOIRS_TEMOINS) {
    const R = soirs[nom];
    if (!R) { exiger(`un résultat témoin : ${nom}`, false); continue; }
    const page = await ouvrir(R, null, null, [320, 568]), m = R.matchs.at(-1);
    await mesurer(page, `Après le match · ${nom}`, { garde: false });
    const suite = await page.locator('[data-a=continuer]').innerText();
    exiger(`Les trois vues et « ${suite} » sur une rangée à 320 px`, await commandesDuMatch(page) && (nom !== 'bilan' || suite === 'Le bilan du proprio'));
    // Un tir de barrage gagné et un perdu, relus à Mon club : chacun de son soir témoin, pas du hasard d'une seule saison.
    if (nom === 'gagne' || nom === 'perdu') {
      const lue = await ouvrir({ ...R, suite: [] });
      await geste(lue, 'continuer'); await geste(lue, 'onglet', 'club'); await geste(lue, 'seg-c', 'matchs');
      const ouverte = await geste(lue, 'match-vu', R.matchs.length - 1), score = ouverte && (await lue.locator('.rn-pointage .som-ligne > span:nth-child(2)').allTextContents()).join();
      exiger(`Tirs de barrage : ${nom === 'gagne' ? 'gagné' : 'perdu'}, le but de plus sans faux marqueur`, ouverte && score === (m.visiteur ? [m.ga, m.gf] : [m.gf, m.ga]).join() &&
        (await lue.locator('.rn-issue').innerText()).includes(`${nom === 'gagne' ? 'Gagné' : 'Perdu'} en tirs de barrage`) && await lue.locator('.som-but.but-eq').count() === m.gf + m.ga - 1, ouverte ? score : 'la feuille ne s\'ouvre pas');
      await lue.close();
    }
    if (R.series) {
      const X = R.series, gagne = nom === 'ronde', x = gagne ? X.faites.at(-1) : X.moi;
      const ronde = ['Première ronde', 'Deuxième ronde', 'Demi-finale', 'La finale'][X.ronde - Number(gagne)];
      const haut = await page.locator('.rn-acte').textContent(), bilan = await page.locator('.rn-enjeu').textContent();
      const mot = gagne ? 'Série gagnée' : R.fin.coupe ? 'Coupe gagnée' : 'Série perdue';
      exiger(`Séries : ${mot}, la ronde et le compte du match joué`, haut.includes(ronde) && haut.includes(`Match ${x.w + x.l}`) &&
        bilan.includes(`${mot} 4-${Math.min(x.w, x.l)}`) && !await page.locator('.rn-cible').count(), `${haut} · ${bilan}`);
      if (gagne) {
        await geste(page, 'continuer');
        await verifierRondePassee(page, R);
        await geste(page, 'onglet', 'ligue');
        await geste(page, 'seg-l', 'cedule');
        const index = R.matchs.length - 1, avant = await page.evaluate(() => localStorage.cap82_beta);
        const fin = await geste(page, 'match-vu', index) && (await page.locator('.rn-enjeu').textContent()).includes(`${mot} 4-${x.l}`);
        await geste(page, 'fermer-match-vu');
        const debut = await geste(page, 'match-vu', index - x.w - x.l + 1) && (await page.locator('.rn-enjeu').textContent()).includes('1-0');
        exiger('Cédule : le dernier et le premier match gardent chacun le compte de leur série', fin && debut && avant === await page.evaluate(() => localStorage.cap82_beta));
      }
    } else if (nom !== 'bilan') {
      const verdict = await page.locator('.rn-issue').innerText();
      exiger(`Match ${m.gagne ? 'gagné' : 'perdu'} aux tirs de barrage : le but de plus est expliqué`, verdict.includes(`${m.gagne ? 'Gagné' : 'Perdu'} en tirs de barrage`) &&
        await page.locator('.som-but.but-eq').count() === m.gf + m.ga - 1 && (await page.locator('[data-defile=buts]').textContent()).includes('seulement au pointage'), verdict);
    }
    await page.close();
  }
  const ancien = copie(saves.resultat);
  ancien.archives[0] = null;
  ancien.archives[1].b.vieux = true;
  ancien.journal = [];
  const p = await ouvrir(ancien, null, null, [320, 568]);
  const resume = await p.locator('[data-defile=resume]').count() === 1 && !await p.locator('[data-a=seg-r]').count();
  await geste(p, 'continuer');
  await geste(p, 'onglet', 'club');
  await geste(p, 'seg-c', 'matchs');
  const indices = await p.locator('[data-a=match-vu]').evaluateAll(l => l.map(x => Number(x.dataset.v)));
  exiger('Ancienne sauvegarde : sans feuille complète, le résumé suffit et seuls les matchs conservés s’ouvrent', resume &&
    indices.length === ancien.matchs.length - 2 && indices.every(k => k >= 2));
  await p.close();
}
if (saves.resultat) {
  await verifierResultat(saves.resultat);
  await verifierSoirs();
  await verifierComparaisons(saves.resultat);
  await verifierLignes(saves.resultat);
  await verifierVoisins(saves.resultat);
}
await verifierPret(pretCible);
async function verifierMarche(source) {
  const total = PRIX_PIECE + RUN.MONTER;
  const ouvrirMarche = (jetons, plein = false) => {
    const R = copie(source);
    R.jetons = jetons;
    R.banc = [...new Set([...R.banc, ...Object.keys(PIECES)])].slice(0, CASES_DU_BANC - Number(!plein));
    const S = rouvrir(R);
    apresLeBilan(S);
    return S;
  };
  const S = ouvrirMarche(total + 12), [piece, autre] = S.R.marche.pieces;
  const p = await ouvrir(S.R), lire = () => p.evaluate(() => localStorage.cap82_beta), avant = await lire();
  const cible = (a, v) => p.locator(`#runModal [data-a="${a}"]${v == null ? '' : `[data-v="${v}"]`}`);
  const toucher = (a, v) => cible(a, v).first().tap({ timeout: 5000 });
  const taille = async (width, height) => {
    await p.setViewportSize({ width, height });
    await p.locator('[data-a=banc-marche]').waitFor({ state: width < 700 ? 'visible' : 'hidden', timeout: 5000 });
  };
  const lignes = cible('choix-montee'), solde = p.locator('.rn-bas [role=status]');
  const ordre = async (cle, sort, page = p, run = S) => {
    const banc = poserLaPiece(run.R.banc, cle, sort), candidats = aMonter({ ...run, R: { ...run.R, banc } });
    const vues = await page.locator('.mq-liste button').evaluateAll(l => l.map(b => [b.dataset.v, b.innerText]));
    const n = x => String(x).replace('.', ',');
    poserClubLu(() => ({ team: run.toi }));   // la page lit les gains sur ton club (« +1,3 pt d'arrêts par match ») : le juge aussi
    return vues.length === candidats.length && candidats.every(({ p, gains }, i) => {
      const [k, texte] = vues[i], ed = editionDe(p);
      return k === getPlayerKey(p) && texte.includes(p.n) && texte.includes(`${NOM_VARIANTE[ed]} → ${NOM_VARIANTE[EDITIONS[EDITIONS.indexOf(ed) + 1]]}`)
        && (gains.length ? gains.every(({ cle, d }) => {
          const x = compteDe(cle, signesDe(run)), marche = marcheDe(cle, x + d);
          const gain = marche > marcheDe(cle, x) ? lignesDeLaPiece(cle, marche, forceDeLaPiece(run.toi.perso, cle))[0].txt : '';
          return texte.includes(`${PIECES[cle].nom} : ${n(x)} → ${n(x + d)}`) && texte.includes(gain);
        }) : texte.includes('Aucun gain au banc'));
    });
  };
  const choix = async () => cible('monter-au-marche').getAttribute('data-v');
  const visible = () => p.locator('.mq-liste [aria-pressed=true]').evaluate(b => {
    const r = b.getBoundingClientRect(), t = b.closest('.rn-boite').getBoundingClientRect();
    return r.top >= t.top - 1 && r.bottom <= t.bottom + 1;
  });
  const sixieme = await lignes.nth(5).evaluate(b => b.getBoundingClientRect().bottom <= b.closest('.rn-boite').getBoundingClientRect().bottom + 1);
  exiger('Marché : avant de choisir, le tutoriel et six joueurs du banc actuel à 390 px', sixieme && await cible('compris').count() === 1 && await ordre());
  await toucher('compris');
  exiger('Après « Compris », la mission du premier marché reste visible', await p.locator('.mq-marche .rn-mission').isVisible());
  await toucher('voir-piece', piece);
  const premier = await lignes.first().getAttribute('data-v');
  for (const [w, h] of [[390, 844], [320, 568], [568, 320], [700, 390], [820, 1180], [1440, 900]]) {
    await taille(w, h);
    await mesurer(p, 'le marché, les montées', { garde: false });
    const vue = await p.evaluate(() => {
      const entier = b => {
        const r = b.getBoundingClientRect(), t = b.closest('.rn-boite').getBoundingClientRect();
        return r.top >= t.top - 1 && r.bottom <= t.bottom + 1;
      };
      const boutons = [...document.querySelectorAll('.rn-bas button')];
      return { joueurs: [...document.querySelectorAll('.mq-liste button')].filter(entier).length,
        offres: [...document.querySelectorAll('.mq-marche .rn-etal button')].filter(entier).length,
        bas: boutons.length === 3 && boutons.every(b => b.offsetHeight >= 44 && b.getBoundingClientRect().bottom <= innerHeight &&
          b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1) };
    });
    exiger(`Marché à ${w} × ${h} : les trois pièces, les éditions, le banc projeté et les deux prix`,
      vue.offres === 3 && vue.bas && vue.joueurs >= (w === 390 ? 6 : 1) && await ordre(piece) && await choix() === premier
        && (await p.locator('.mq-marche > .rn-pilier > .mq-ligne').innerText()).includes(`Avec ${PIECES[piece].nom}`)
        && (await solde.innerText()).includes(`${total} jetons`) && (await solde.innerText()).includes('Il reste 12'), `${vue.offres} pièces · ${vue.joueurs} joueurs visibles`);
  }
  await taille(390, 844);
  const joueur = await lignes.nth(17).getAttribute('data-v');
  await toucher('choix-montee', joueur);
  await toucher('voir-piece', autre);
  const reclasse = await ordre(autre) && await visible();
  await p.keyboard.press('Tab');
  await cible('banc-marche').focus();
  await p.keyboard.press('Enter');
  const banc = await p.evaluate(() => document.activeElement.dataset.a === 'fermer-banc-marche');
  await p.keyboard.press('Escape');
  const retour = banc && await p.evaluate(() => document.activeElement.dataset.a === 'banc-marche') && await visible() && await choix() === joueur;
  for (const [w, h] of [[844, 390], [390, 844], [699, 640], [320, 568], [568, 320], [320, 568], [390, 844]]) {
    await taille(w, h);
    await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    exiger(`Marché : la montée choisie reste en vue à ${w} × ${h}`, await visible() && await choix() === joueur);
  }
  await toucher('voir-piece', autre);
  exiger('Marché : le joueur reste au retour du banc et quand on lâche la pièce, sans payer',
    reclasse && retour && await ordre() && await visible() && await choix() === joueur && await lire() === avant && await cible('acheter-piece').isDisabled());
  await toucher('voir-piece', piece);
  const achat = async a => {
    await p.keyboard.press('Tab');
    await cible(a).focus();
    await p.keyboard.press('Enter');
    await p.keyboard.press('Enter');
    return JSON.parse(await lire());
  };
  const monte = await achat('monter-au-marche');
  exiger('Monter en premier : deux Entrée, une montée, le prix et le solde de la pièce encore visible', monte.phase === 'marche'
    && monte.marche.montee && !monte.marche.piece && monte.jetons === S.R.jetons - RUN.MONTER && (await solde.innerText()).includes(`${PRIX_PIECE} jetons`)
    && (await solde.innerText()).includes('Il reste 12') && await cible('monter-au-marche').isDisabled());
  const fin = await achat('acheter-piece');
  exiger('Prendre la pièce : double Entrée sans sortie du marché', fin.phase === 'marche' && fin.jetons === 12 && fin.banc.includes(piece) && await cible('acheter-piece').isDisabled());
  await p.close();
  const q = await ouvrir(S.R);
  await geste(q, 'voir-piece', piece);
  await geste(q, 'choix-montee', joueur);
  await geste(q, 'acheter-piece');
  const paye = await q.evaluate(() => JSON.parse(localStorage.cap82_beta));
  const garde = await q.locator('[data-a=monter-au-marche]').getAttribute('data-v');
  await q.close();
  const reprise = await ouvrir(paye);
  const repriseIntacte = await reprise.locator('[data-a=acheter-piece]').isDisabled() && await reprise.locator('[data-a=monter-au-marche]').isEnabled();
  await geste(reprise, 'choix-montee', joueur);
  await geste(reprise, 'monter-au-marche', joueur);
  const bis = await reprise.evaluate(() => JSON.parse(localStorage.cap82_beta));
  exiger('Pièce en premier : la montée choisie reste, la reprise conserve le débit et les deux ordres donnent le même club',
    repriseIntacte && garde === joueur && paye.jetons === S.R.jetons - PRIX_PIECE && !paye.marche.montee && bis.jetons === fin.jetons
    && bis.banc.join() === fin.banc.join() && JSON.stringify(bis.joueurs) === JSON.stringify(fin.joueurs));
  await reprise.close();
  for (const jetons of [RUN.MONTER - 1, RUN.MONTER, PRIX_PIECE - 1, PRIX_PIECE, total - 1, total]) {
    const R = ouvrirMarche(jetons).R, page = await ouvrir(R, null, null, [320, 568]);
    await geste(page, 'voir-piece', piece);
    const texte = await page.locator('.rn-bas [role=status]').innerText();
    exiger(`À ${jetons} jetons, la pièce se consulte et chaque achat suit son prix`,
      await page.locator('[data-a=monter-au-marche]').isEnabled() === (jetons >= RUN.MONTER)
      && await page.locator('[data-a=acheter-piece]').isEnabled() === (jetons >= PRIX_PIECE)
      && texte.includes(jetons < total ? `Il manque ${total - jetons}` : 'Il reste 0'), texte.replace(/\n/g, ' '));
    await page.close();
  }
  const plein = ouvrirMarche(total, true).R, [a, b] = plein.marche.pieces;
  for (const j of plein.joueurs) j.ed = EDITIONS.at(-2);
  plein.joueurs[0].ed = EDITIONS.at(-1);
  const club = rouvrir(plein);
  const r = await ouvrir(plein, null, null, [320, 568]), lireR = () => r.evaluate(() => localStorage.cap82_beta), initial = await lireR();
  await geste(r, 'voir-piece', a);
  const attend = await r.locator('[data-a=acheter-piece]').isDisabled() && await r.locator('[data-a=choix-montee]').count() === plein.joueurs.length - 1;
  await geste(r, 'banc-marche');
  await mesurer(r, 'les cinq sorties du marché', { garde: false });
  const cinq = await r.locator('[data-a=piece-sort]').count() === CASES_DU_BANC;
  const sort = plein.banc.at(-1);
  await geste(r, 'piece-sort', sort);
  await geste(r, 'voir-piece', b);
  const pret = (await r.locator('[data-a=banc-marche]').innerText()).includes(PIECES[sort].nom) && await ordre(b, sort, r, club) && await lireR() === initial;
  exiger('Les montées Or → Holo donnent tous les gains du banc essayé', await r.locator('.mq-liste button:has(br)').count() > 0 && pret);
  await geste(r, 'acheter-piece');
  const apres = JSON.parse(await lireR());
  exiger('Banc plein : une Holo de moins, cinq sorties, aucun débit avant le remplacement dans la bonne case', attend && cinq && pret
    && apres.banc.join() === poserLaPiece(plein.banc, b, sort).join() && apres.jetons === RUN.MONTER);
  await r.close();
  for (const j of plein.joueurs) j.ed = EDITIONS.at(-1);
  const sommet = await ouvrir(plein, null, null, [320, 568]);
  await geste(sommet, 'voir-piece', a);
  await geste(sommet, 'banc-marche');
  await geste(sommet, 'piece-sort', sort);
  exiger('Club tout Holo : seule la pièce se paie encore', !await sommet.locator('.mq-liste button').count() &&
    await sommet.locator('[data-a=monter-au-marche]').isDisabled() && await sommet.locator('[data-a=acheter-piece]').isEnabled()
    && (await sommet.locator('.rn-bas [role=status]').innerText()).includes(`Il reste ${RUN.MONTER}`));
  await sommet.close();
  if (soirs.ronde) {
    const serie = rouvrir(soirs.ronde);
    continuer(serie); allerAuMatchDeSerie(serie); ouvrirLeRenfort(serie);
    const v = await ouvrir(serie.R, null, null, [320, 568]);
    await geste(v, 'voir-piece');
    await mesurer(v, 'le renfort', { garde: false });
    const renfort = (await v.locator('.rn-acte').innerText()).toLowerCase().includes('renfort') && await v.locator('[data-a=choix-montee]').count() === aMonter(serie).length;
    await geste(v, 'quitter-marche');
    const suite = await v.evaluate(() => JSON.parse(localStorage.cap82_beta));
    exiger('Le renfort des séries : même liste, puis retour au match sans frais', renfort && suite.phase === 'feuille' && !renfortDu(rouvrir(suite))
      && suite.series.renfort === serie.R.series.ronde && suite.jetons === serie.R.jetons);
    await v.close();
  }
}
if (saves.bilan) await verifierMarche(saves.bilan);
/* Signatures tactiles : calculer les montants avec la run, indépendamment du choix proposé par l'écran. */
async function verifierSignatures(source, portes) {
  const montant = n => `${n.toLocaleString('fr-CA', { maximumFractionDigits: 2 })} $`;
  const double = async (page, a, part = .5) => {
    const b = await page.locator(`[data-a="${a}"]`).boundingBox();
    for (let i = 0; i < 2; i++) await page.touchscreen.tap(b.x + b.width * part, b.y + b.height / 2);
    await page.waitForTimeout(450);
  };
  const touche = (page, a, v) => page.locator(`[data-a="${a}"]${v ? `[data-v="${v}"]` : ''}`).first().tap({ timeout: 5000 });
  const lu = page => page.evaluate(() => JSON.parse(localStorage.cap82_beta));
  const selection = page => page.locator('[data-a=sortant][aria-pressed=true]').getAttribute('data-v');
  const verifier = async (page, S, p, geste = false) => {
    const lignes = await page.locator('[data-a=sortant]').evaluateAll(l => l.map(b => [b.dataset.v, b.lastElementChild.textContent]));
    const vus = new Map(lignes), joueurs = sortantsPour(S, p);
    return joueurs.length === lignes.length && joueurs.every(x => vus.get(getPlayerKey(x)) === montant(S.R.plafond - masseApres(S, p, x, { geste })));
  };
  // Le même tirage à 0 $ puis à 1 $ de trop, en gardant un départ précis entre les groupes.
  const S = rouvrir(source), R = S.R;
  R.jetons = 150; R.quart.pochettes = []; R.quart.lu = true;
  const libres = S.ligue.flatMap(c => c.pool).filter(p => !R.vus.includes(getPersonKey(p)));
  const avants = libres.filter(p => p.p === 'F').sort((a, b) => prixDe(S, a) - prixDe(S, b));
  const p = avants.find(x => prixDe(S, x) > 3e6), cher = avants.at(-1), def = libres.find(x => x.p === 'D');
  const sortie = sortantsPour(S, p).sort((a, b) => prixDe(S, b) - prixDe(S, a))[0];
  const cle = getPlayerKey(p), k = getPlayerKey(sortie), kd = getPlayerKey(def);
  // Trois joueurs à l'étal, un de plus que la pochette d'aujourd'hui : il faut deux groupes pour changer de groupe.
  const B0 = RUN.MIXTE['j:bronze'], n0 = B0.joueurs; B0.joueurs = 3;
  acheterLaPochette(S, 'j:bronze', [cher, p, def]);
  B0.joueurs = n0;
  R.plafond = masseApres(S, p, sortie);
  const page = await ouvrir(R), avant = await lu(page);
  await touche(page, 'voir-joueur', cle);
  const autreAvant = await page.locator('[data-a=sortant][aria-pressed=false]').first().getAttribute('data-v');
  await touche(page, 'sortant', autreAvant);
  await touche(page, 'voir-joueur', getPlayerKey(cher));
  const explicite = await selection(page) === autreAvant && await page.locator('[data-a=vers-echange]').isDisabled();
  await touche(page, 'comparer-depart');
  await double(page, 'fermer-depart');
  exiger('Hors plafond : Retour aux départs garde le joueur touché, même au deuxième toucher', explicite
    && await selection(page) === autreAvant && await page.locator('[data-a=comparer-depart]').isVisible() && JSON.stringify(avant) === JSON.stringify(await lu(page)));
  await touche(page, 'voir-joueur', cle);
  await touche(page, 'sortant', k);
  const exact = await verifier(page, S, p);
  await touche(page, 'voir-joueur', kd);
  const autre = await selection(page), arriere = await verifier(page, S, def);
  await touche(page, 'voir-joueur', getPlayerKey(cher));
  const manque = Math.min(...sortantsPour(S, cher).map(x => masseApres(S, cher, x))) - R.plafond;
  const hors = await selection(page) === k && await page.locator('[data-a=vers-echange]').isDisabled()
    && (await page.locator('.rn-grille .rn-on .rn-rg').textContent()).includes(`au moins ${montant(manque)}`);
  await touche(page, 'voir-joueur', kd);
  const retrouve = await selection(page) === autre;
  await touche(page, 'voir-joueur', cle);
  exiger('Pochette : chaque montant, le minimum hors plafond et le départ retenu par groupe', exact && arriere && hors && retrouve && await selection(page) === k);
  await touche(page, 'comparer-depart');
  await double(page, 'vers-echange');
  exiger('0 $ d’espace : on peut signer ; le deuxième toucher n’a rien signé', await page.locator('[data-a=signer]').isEnabled()
    && (await page.locator('[data-defile=confirmer]').textContent()).includes(`Retenue : ${montant(resteDe(S, sortie))}`) && await selection(page) === k);
  await double(page, 'fermer-echange');
  const retour = await page.locator('[data-a=fermer-depart]').count();
  await page.keyboard.press('Escape');
  for (const [width, height] of [[320, 568], [568, 320], [700, 390], [820, 1180], [1440, 900], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.waitForSelector(width < 700 ? '.pt-apercu' : '[data-defile=effets]');
    await mesurer(page, 'Pochette après rotation', { garde: false });
  }
  exiger('Retour, Échap et rotation gardent la pochette et le duo sans rien écrire', retour === 1 && await selection(page) === k && JSON.stringify(avant) === JSON.stringify(await lu(page)));
  await geste(page, 'vers-echange');
  await geste(page, 'signer'); await geste(page, 'rien-signer');   // signé, la pochette reste ouverte pour ses cartes : on la ferme
  const apres = await lu(page);
  exiger('Signature au plafond : même case, retenue exacte et retour au bureau', apres.phase === 'bureau' && apres.joueurs.find(x => x.k === cle)?.i === R.joueurs.find(x => x.k === k).i
    && apres.mort === R.mort + resteDe(S, sortie) && masseDe(rouvrir(apres)) === R.plafond);
  await page.close();
  // Sans choix explicite, le départ le plus coûteux sert seulement à établir le dépassement minimum.
  const essai = copie(R), abordable = avants[0], nom = getPlayerKey(abordable);
  essai.portes.joueurs = [nom, getPlayerKey(cher)];
  essai.plafond = masseDe(S) + prixDe(S, abordable);
  const essais = await ouvrir(essai);
  const propose = await selection(essais);
  await touche(essais, 'voir-joueur', getPlayerKey(cher));
  const minimum = await selection(essais);
  await touche(essais, 'voir-joueur', nom);
  exiger('Le départ automatique hors plafond reste propre à cette offre', minimum === k && propose !== k && await selection(essais) === propose, `${propose} · ${minimum} · ${await selection(essais)}`);
  await essais.close();
  // Avec le mouvement, « Voir la pochette » prend la place des commandes qui engagent la run.
  for (const part of [.15, .5, .85]) {
    const r = copie(source);
    r.jetons = 100; r.quart.lu = true; r.quart.pochettes = [];
    const ouverture = await ouvrir(r);
    await ouverture.emulateMedia({ reducedMotion: 'no-preference' });
    await geste(ouverture, 'etal'); await geste(ouverture, 'pochette', 'j:bronze');
    await ouverture.waitForSelector('[data-a=ouvrir-tout]');
    const payee = await lu(ouverture);
    await double(ouverture, 'ouvrir-tout', part);
    const retournee = await ouverture.locator('[data-a=ouvrir-suite]').count() === 1;
    if (retournee) await double(ouverture, 'ouvrir-suite', part);
    exiger(`Pochette avec animation : deux touchers à ${part * 100} % du bouton la laissent ouverte`, retournee && payee.portes?.pochette === 'j:bronze'
      && await ouverture.locator('.pt-portes:not(.pt-confirmer)').count() === 1 && JSON.stringify(await lu(ouverture)) === JSON.stringify(payee));
    await ouverture.close();
  }
  for (const posee of ['boni', 'adoucissant']) {
    const T = rouvrir(R);
    T.R.regles.posee = posee; T.R.plafond--;
    const v = await ouvrir(T.R, null, null, [700, 390]), G = gesteDeSignature(T);
    await geste(v, 'voir-joueur', cle); await geste(v, 'sortant', k);
    const possible = await geste(v, 'vers-echange') && await v.locator('[data-a=signer]').isDisabled() && (await v.locator('[data-a=signer]').textContent()).includes('1 $');
    await geste(v, 'geste');
    const actif = await verifier(v, T, p, true) && await v.locator('[data-a=signer]').isEnabled();
    await geste(v, 'signer');
    const signe = await lu(v);
    exiger(`${posee} : 1 $ de trop, geste facultatif puis débit et masse exacts`, possible && actif && signe.jetons === T.R.jetons - G.jetons &&
      signe.mort === T.R.mort + resteDe(T, sortie, { geste: true }) && masseDe(rouvrir(signe)) === masseApres(T, p, sortie, { geste: true }));
    await v.close();
  }
  const P = rouvrir(portes);
  P.R.regles.controle = { ...P.R.regles.controle, offerts: 4 }; P.R.relances = 0; P.R.jetons = 100;
  const v = await ouvrir(P.R, { carnet: ['portes'] });
  // Envoyer le deuxième toucher sans attendre que le téléphone ait fini de dessiner les quatre nouvelles cartes.
  const cdp = await v.context().newCDPSession(v), b = await v.locator('[data-a=relancer]').boundingBox();
  const tap = () => Promise.all([
    cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }] }),
    cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }),
  ]);
  await v.evaluate(() => {
    window.relances = [];
    document.addEventListener('click', e => { if (e.target.closest('[data-a=relancer]')) window.relances.push(e.timeStamp); }, true);
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  try { await Promise.all([tap(), v.waitForTimeout(130).then(tap)]); }
  finally { await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await cdp.detach(); }
  await v.waitForTimeout(450);
  const touches = await v.evaluate(() => window.relances);
  exiger('Téléphone ralenti : les deux touchers atteignent Relancer en moins de 400 ms', touches.length === 2 && touches[1] - touches[0] < 400, `${touches.length} touchers · ${Math.round(touches[1] - touches[0])} ms`);
  const neuf = await lu(v), offres = v.locator('.rn-etal > *');
  const hauts = await offres.evaluateAll(l => l.map(x => x.getBoundingClientRect().top));
  exiger('Quatrième joueur : quatre offres de front et une seule relance payée', neuf.jetons === 100 - prixDeLaRelance(P)
    && neuf.portes.tour === P.R.portes.tour + 1 && hauts.length === 4 && new Set(hauts).size === 1, `tour ${neuf.portes.tour} · ${neuf.jetons} jetons · hauteurs ${hauts.join(', ')}`);
  await mesurer(v, 'Quatre joueurs', { garde: false });
  let solde = neuf.jetons, prixJustes = true;
  for (let n = 1; n < RUN.RELANCES_PAYEES; n++) {
    const prix = RUN.RELANCE * 2 ** n;
    const dit = (await v.locator('[data-a=relancer]').textContent()).includes(`${prix} jetons`);
    solde -= prix;
    await double(v, 'relancer');
    prixJustes &&= dit && (await lu(v)).jetons === solde;
  }
  exiger('Chaque relance annonce son prix, le prélève une fois et la dernière ferme les relances', prixJustes && await v.locator('[data-a=relancer]').isDisabled());
  await geste(v, 'passer');
  exiger('Passer verse ses jetons une seule fois', (await lu(v)).jetons === solde + RUN.PASSER);
  await v.close();
  // Reprendre le tirage à quatre avec la carte de run et assez d'espace pour signer les quatre ensemble.
  const quatre = copie(neuf);
  quatre.cartes = true; quatre.regles.posee = 'siecle'; quatre.plafond += 40e6;
  const echange = await ouvrir(quatre, { carnet: ['portes'] }, null, [320, 568]);
  await mesurer(echange, 'Les quatre en bêta', { garde: false });
  const bouton = echange.locator('[data-a=siecle]');
  const annonce = await bouton.count() === 1 && (await bouton.innerText()).toLowerCase().includes('quatre');
  if (annonce) await geste(echange, 'siecle');
  const club = await lu(echange);
  exiger('L’échange du siècle annonce les quatre arrivées, garde 23 joueurs et verse la caisse une fois', annonce
    && club.siecle && club.jetons === quatre.jetons + RUN.SIECLE && club.joueurs.length === 23
    && quatre.portes.offerts.length === 4 && quatre.portes.offerts.every(k => club.joueurs.some(j => j.k === k))
    && club.anciens.length === quatre.anciens.length + 4 && masseDe(rouvrir(club)) <= club.plafond);
  await echange.close();
  P.R.portes.offerts = P.R.portes.clubs.map(() => null);
  P.R.relances = 1; P.R.jetons = 0;
  const vide = await ouvrir(P.R);
  const gratuit = await vide.locator('[data-a=vers-echange]').isDisabled() && !await vide.locator('[data-a=sortant]').count()
    && (await vide.locator('[data-a=relancer]').textContent()).includes('Gratuite');
  await geste(vide, 'relancer');
  exiger('Vestiaires vides : relance gratuite, puis prix trop élevé expliqué', gratuit && await vide.locator('[data-a=relancer]').isDisabled()
    && (await vide.locator('[data-a=relancer]').textContent()).includes(`manque ${RUN.RELANCE}`));
  await vide.close();
  // Une vraie pochette mixte, deux cartes à toucher et une signature ; garder et laisser restent possibles après.
  const B = rouvrir(source);
  Object.assign(B.R, { cartes: true, jetons: 200, plafond: R.plafond }); B.R.quart.pochettes = [];
  acheterLaPochette(B, 'j:bronze', [p, cher]);
  const mixte = await ouvrir(B.R, null, null, [390, 844]);
  const cartes = mixte.locator('[data-a=garder-carte]'), i = await cartes.first().getAttribute('data-v');
  await cartes.first().tap();
  await geste(mixte, 'voir-joueur', cle); await geste(mixte, 'sortant', k);
  await geste(mixte, 'vers-echange'); await double(mixte, 'signer');
  const ouvert = await lu(mixte), une = !await mixte.locator('[data-a=vers-echange]').count() && ouvert.portes?.signe === cle;
  await cartes.last().tap();
  const deux = (await lu(mixte)).portes.gardees.length;
  await cartes.last().tap();
  const garde = await lu(mixte);
  await mixte.close();
  const reprise = await ouvrir(garde, null, null, [820, 1180]);
  const intact = await reprise.locator('[data-a=garder-carte][aria-pressed=true]').count() === 1 && !await reprise.locator('[data-a=vers-echange]').count();
  await geste(reprise, 'rien-signer');
  exiger('Mixte : une signature, cartes gardées ou laissées avant et après, reprise puis retour au bureau', une && deux === 2 && intact
    && garde.portes.gardees.join() === i && garde.achetees[garde.portes.cartes[i].cle] > 0 && (await lu(reprise)).phase === 'bureau');
  await reprise.close();
}
if (saves.quart && saves.portes) await verifierSignatures(saves.quart, saves.portes);
/* Depuis la deuxième ronde, ouvrir une série déjà finie puis la feuille du dernier match gagné. */
async function verifierRondePassee(page, R) {
  const r = R.series.ronde - 1, ronde = R.series.rondes[r], moi = ronde.findIndex(x => !x.a || !x.b), autre = moi === 0 ? 1 : 0;
  const suite = () => page.locator('[data-a=match-de-serie]').innerText(), avant = await suite();
  const lireRun = () => page.evaluate(() => localStorage.cap82_beta), original = await lireRun();
  const duel = `${r}:${autre}`;
  await geste(page, 'duel-serie', duel);
  await geste(page, 'detail-bureau');
  const score = await page.locator('.lg-face strong').allTextContents();
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.waitForSelector('.rn-c-series .rn-cote');
  const stable = await page.locator('.rn-duo[aria-pressed=true]').getAttribute('data-v') === duel && avant === await suite();
  await page.setViewportSize({ width: 320, height: 568 });
  await page.waitForSelector('.rn-c-series .rn-retour-liste');
  const retour = await geste(page, 'duel-serie') && await page.locator('.rn-c-series [data-defile=serie]').count() === 1
    && !await page.locator('[data-defile=serie] [data-a=duel-serie]').count();
  exiger('« Ta série » revient directement au détail du prochain duel', retour && avant === await suite());
  await geste(page, 'fermer-detail');
  await geste(page, 'duel-serie', `${r}:${moi}`);
  await geste(page, 'detail-bureau');
  await mesurer(page, 'Ta série gagnée', { garde: false });
  const dernier = String(R.matchs.length - 1);
  const fiche = await geste(page, 'match-vu', dernier) && await geste(page, 'fermer-match-vu');
  await page.keyboard.press('Escape');
  exiger('Séries : autre duel de la ronde passée, rotation, feuille de la victoire et même prochain match',
    stable && score.join('-') === `${ronde[autre].w}-${ronde[autre].l}` && fiche && avant === await suite()
    && await page.locator('.rn-duo[aria-pressed=true]').getAttribute('data-v') === `${r}:${moi}` && original === await lireRun());
}
const tableaux = {}, soir = {};
for (const [cle, suites] of Object.entries(SUITES)) {
  if (!saves[cle]) continue;
  // Le marché et les pochettes s'ouvrent la caisse garnie : la pièce, la carte à monter et une pochette s'y paient ; les deux pochettes du quart sont encore à l'étal.
  if (cle === 'bilan' || cle === 'resultat') saves[cle].jetons = Math.max(saves[cle].jetons, 80);
  if (cle === 'resultat') saves[cle].quart.pochettes = [];
  const page = await ouvrir(saves[cle]);
  await mesurer(page, NOMS[cle]);
  for (const [nom, gestes] of suites) {
    let ok = true;
    for (const [a, v] of gestes) ok = await geste(page, a, v) && ok;
    if (!ok) { fautes.defile.push(`${nom} : un geste manque (${gestes.map(x => x[0]).join(', ')})`); continue; }
    const m = await mesurer(page, nom);
    // « Les deux clubs » : leur alignement au complet, ligne par ligne (son rang, ses noms, rien de coupé).
    if (nom === 'Ce soir, les clubs') soir.leurs = await page.$$eval('#runModal .rn-leurs .rn-lignes > div', l => l.map(d => { const s = d.querySelector('span'), r = d.getBoundingClientRect(), c = d.closest('[data-defile]').getBoundingClientRect(); return { rang: d.querySelector('b').textContent, noms: s.textContent.split(' · ').length, coupe: s.scrollWidth > s.clientWidth + 1 || r.right > c.right + 1 }; }));
    if (m && m.cadre) tableaux[nom] = m.cadre;
    // Un tableau de stats glisse de côté dans sa boîte : glissé au bout, sa dernière colonne se lit, le nom n'a pas bougé, la tête non plus.
    if (m && m.cadre && m.cadre.glisse) tableaux[nom].fige = await page.$eval('#runModal .rn-boite', el => {
      const b = el.getBoundingClientRect(), l = el.querySelector('.rn-l:not(.rn-tete):not(.al-groupe)'), t = el.querySelector('.rn-tete');
      if (!l || !t || el.scrollWidth <= el.clientWidth + 1) return false;
      // À la page d'un club, son bilan précède le tableau dans la même boîte. Dépasser la tête du tableau de 40 px.
      el.scrollLeft = el.scrollWidth; el.scrollTop += t.getBoundingClientRect().top - b.top + 40;
      const nomB = l.firstElementChild.getBoundingClientRect(), fin = l.lastElementChild.getBoundingClientRect(), tete = t.getBoundingClientRect();
      const ok = Math.abs(nomB.left - b.left) <= 2 && fin.right <= b.right + 1 && fin.left >= nomB.right - 1 && Math.abs(tete.top - b.top) <= 2;
      el.scrollLeft = 0; el.scrollTop = 0;
      return ok;
    });
    if (nom === 'le résultat, la feuille' || nom === 'un match passé, sa feuille') tableaux[nom].patineurs = await page.$$eval('#runModal .som-feuille-table', l => l.map(t => t.querySelectorAll('tbody tr').length));
  }
  await page.close();
}
/*
 * CE SOIR, DE SAUVEGARDES FABRIQUÉES (V34, docs/refonte-v34.md § 9). Du résultat d'un soir ordinaire sans nouvelle, des
 * blessés de la veille posés à la main — ce que `figer` garde d'une vraie blessure : les matchs à faire sur le joueur, et sa
 * ligne au registre, datée du dernier match — pour un matin d'une nouvelle, de deux, de cinq ; puis les pochettes du quart,
 * une ouverte, les deux ouvertes. Un soir sans nouvelle et un soir de duel se mesurent plus haut, de la vraie sauvegarde.
 */
const AILIERS = SLOTS.filter(c => c.group === 'F' && !c.scratch && c.role !== 'C').map(c => c.i).reverse();
const avecBlesses = (R0, n) => {
  const R = copie(R0);
  for (const i of AILIERS.slice(0, n)) { const j = R.joueurs.find(x => x.i === i); j.bl = 3; R.blessures.push({ k: j.k, games: 3, genre: null, at: R.matchs.length, jour: R.matchs.length - 1 }); }
  return R;
};
async function verifierBlesse(page, source) {
  const S = rouvrir(source);
  continuer(S);
  const duos = AILIERS.slice(0, 5).flatMap(j => SLOTS.filter(s => S.roster[s.i] && !S.toi.injured.has(S.roster[s.i])).map(s => [s.i, j]));
  const cas = duos.find(([i, j]) => siTenu(S, i, j)?.plus.length);
  if (!cas) return exiger('Un blessé dont le déplacement donne un accord', false);
  const [i, j] = cas, caseDe = k => page.locator(`.al-joueur[data-v="${k}"]`);
  await geste(page, 'onglet', 'alignement');
  await caseDe(i).tap();
  const avant = (await caseDe(j).innerText()).includes('blessé');
  await caseDe(j).tap();
  const resume = await page.locator('.rn-apercu-bas').innerText();
  await geste(page, 'detail-bureau');
  exiger('Un gain d’accord ne cache pas le blessé dans les lignes, l’aperçu et le comparatif', avant &&
    /blessé.*\+\d+ accord/s.test(resume) && (await page.locator('.rn-tenu .rn-face').innerText()).includes('blessé'), resume);
  await geste(page, 'fermer-detail');
  await caseDe(j).tap();
  const tenu = page.locator('.al-joueur[aria-pressed=true]'), seul = await tenu.count() === 1 && await tenu.getAttribute('data-v') === String(i);
  await caseDe(i).tap();
  exiger('Retoucher le deuxième garde le premier, retoucher le premier le lâche', seul && !await tenu.count());
}
const MATINS = [['un matin d\'une nouvelle', 1], ['un matin de deux nouvelles', 2], ['un matin de cinq blessés', 5]];
if (saves.resultat) {
  for (const ecran of [[LARGEUR, HAUTEUR], [360, 640]]) for (const [nom, n] of MATINS) {
    const source = avecBlesses(saves.resultat, n), page = await ouvrir(source, null, null, ecran);
    if (!await geste(page, 'continuer')) fautes.defile.push(`Ce soir, ${nom} : « Continuer » manque`);
    await mesurer(page, `Ce soir, ${nom}`, { garde: false });
    // Une ligne de nouvelles nomme chacun, ou dit combien il en reste : les blessés nommés et « et N autres » font le compte.
    if (n === 5 && ecran[0] === LARGEUR) {
      soir.blesses = await page.$$eval('#runModal .rn-accueil .rn-nouv', l => l.map(x => [x.querySelector('small').textContent, x.querySelector('span').textContent]));
      await verifierBlesse(page, source);
    }
    await page.close();
  }
  // L'avant-match au téléphone (JP, 30 déc. 2026) : ton dernier match, cinq résultats et quatre mesures des deux clubs ; chacun s'ouvre d'un toucher.
  soir.avant = [];
  for (const ecran of [[LARGEUR, HAUTEUR], [360, 640]]) {
    const page = await ouvrir(saves.resultat, null, null, ecran);
    await geste(page, 'continuer');
    for (let i = 0; i < 6 && await page.$('#runModal .rn-invite'); i++) await geste(page, 'compris');
    const lu = await page.evaluate(() => {
      const vus = q => [...document.querySelectorAll(`#runModal .rn-avant ${q}`)].filter(x => x.offsetHeight > 0), hote = document.querySelector('#runModal .rn-accueil');
      return { dernier: (vus('.rn-dernier b')[0] || {}).textContent || '', lettres: vus('.rn-mesure:first-child b').map(b => b.querySelectorAll('.rn-vert, .rn-rg, .rn-gris').length), mesures: vus('.rn-mesure:not(:first-child)').filter(x => { const r = x.getBoundingClientRect(), c = x.parentElement.getBoundingClientRect(); return r.left < c.right - 2 && r.bottom <= c.bottom + 1; }).length, // une rangée repliée hors du cadre ne compte pas
       
        sous: vus('')[0]?.offsetTop > hote.querySelector('.rn-geste')?.offsetTop, invite: !!hote.querySelector('.rn-invite'), defile: hote.scrollHeight > hote.clientHeight + 1 };
    });
    await page.locator('#runModal .rn-dernier').click({ timeout: 6000 }).catch(() => {});
    lu.feuille = await page.locator('#runModal [data-a="fermer-match-vu"]').first().isVisible();
    await geste(page, 'fermer-match-vu');
    await page.locator('#runModal .rn-comparer').click({ timeout: 6000 }).catch(() => {});
    lu.clubs = await page.locator('#runModal .rn-panneau .rn-mesure').count();
    soir.avant.push([ecran.join(' × '), lu]);
    await page.close();
  }
  // Les pochettes : à la Masse (JP, 28 déc. 2026 : plus à Ce soir), la ligne tant qu'il en reste une ce quart, chacune avec son prix ; plus aucune, plus de ligne.
  soir.pochettes = [];
  for (const ouvertes of [[], ['j:bronze'], Object.keys(RUN.POCHETTES)]) {
    const R = copie(saves.resultat);
    R.quart.pochettes = ouvertes;
    const page = await ouvrir(R);
    await geste(page, 'continuer');
    await mesurer(page, `Ce soir, ${['les deux pochettes à l\'étal', 'une pochette à l\'étal', 'plus de pochette'][ouvertes.length]}`, { garde: false });
    const lire = () => page.$$eval('#runModal .rn-milieu .rn-poch > span > span', l => l.length), aCeSoir = await lire();
    await geste(page, 'onglet', 'masse');
    soir.pochettes.push([Object.keys(RUN.POCHETTES).length - ouvertes.length, await lire(), aCeSoir]);
    // … et l'étal s'ouvre de deux portes : tes jetons dans l'en-tête, la ligne de la Masse.
    if (!ouvertes.length) {
      soir.portes = [];
      const etal = async () => { await page.waitForTimeout(450); const ok = !!await page.$('#runModal [data-a="pochette"]'); await geste(page, 'fermer-etal'); return ok; };
      for (const [mot, ou, avant] of [['tes jetons', '.rn-hud [data-a="etal"]', ['onglet', 'bureau']], ['la Masse', '.rn-milieu [data-a="etal"]', ['onglet', 'masse']]]) {
        if (avant) await geste(page, ...avant);
        const el = await page.$(`#runModal ${ou}`);
        soir.portes.push([mot, !!el && await el.click({ timeout: 6000 }).then(etal, () => false)]);
      }
    }
    await page.close();
  }
}
/*
 * LES AUTRES ÉCRANS (V31, docs/refonte-v31.md § 9 ; JP, 25 nov. 2026 : *tout le Rogue en fluide*). Le soir, du résultat
 * d'hier au résultat de ce soir, par Ce soir, ses vues et les onglets, rouvert de la même sauvegarde à cinq autres écrans :
 * un petit téléphone, une tablette debout, un téléphone couché, un portable court, un ordinateur. À chacun, les mesures de
 * toutes les scènes (rien ne déborde, aucune boîte qui défile dans une autre, l'en-tête au même pixel, le bouton qui avance
 * dans le bas, aucune position au pixel, chaque cible de 44), puis ce que cet écran-là promet. À DEUX DE PLUS (V34 : un
 * portable et un grand écran), Ce soir et ses vues seulement.
 */
const ECRANS = [[360, 640], [820, 1180], [844, 390], [1366, 650], [1440, 900]], ECRANS_DU_SOIR = [[1280, 720], [1920, 1080]];
const ECRANS_DU_PLAN = [[700, 390], [820, 1180], [1366, 650], [1440, 900]];
/* [la scène, ses gestes] ; un geste est [a, v, facultatif] : en large, un segment déplié n'a plus le bouton de sa seconde vue. */
/* Ce soir et ses vues : au téléphone, « Les deux clubs » est à un toucher ; dès deux colonnes, il est déjà ouvert à côté. */
const DU_SOIR = [['Ce soir, les clubs', [['vue', 'clubs', true]]], ['Ce soir, à surveiller', [['vue', 'surveiller', true]]], ['la vue du quart', [['vue', '', true], ['vue', 'quart']]],
  ['Ce soir, l\'affiche posée', [['vue', ''], ['affiche', '1']]], ['Ce soir, le duel', [['vue', 'duel', true]]], ['le résultat du soir', [['vue', '', true], ['jouer']]]];
const PARCOURS_COURT = [['Ce soir', [['continuer']]], ...DU_SOIR];
const PARCOURS = [['le résultat, la feuille', [['seg-r', 'feuille']]], ['Ce soir', [['continuer']]], ['l\'alignement', [['onglet', 'alignement']]], ['le banc', [['seg-a', 'banc']]],
  ['la masse', [['onglet', 'masse']]], ['le classement', [['onglet', 'ligue']]], ['les meneurs', [['seg-l', 'meneurs']]], ['la cédule', [['seg-l', 'cedule', true]]],
  ['la page d\'un club', [['seg-l', 'classement'], ['comparer-club', '3'], ['detail-bureau', null, true], ['club-vu', '3']]], ['mon club', [['fermer-club-vu'], ['onglet', 'club']]], ['mes matchs', [['seg-c', 'matchs', true]]], ['un match passé', [['match-vu', '0']]],
  ['la pause', [['fermer-match-vu'], ['onglet', 'bureau'], ['pause']]], ['les pochettes', [['reprendre'], ['etal']]], ['la pochette ouverte', [['pochette']]], ['Ce soir, la pochette réglée', [['rien-signer']]], ...DU_SOIR];
/* Ce qui s'ouvre du soir (V31, tranche 2) : [la sauvegarde, [la scène, ses gestes]…] ; une histoire et le ballottage, si une saison en garde une. */
const OUVERTS = [['serie', [['le tableau des séries', [['continuer']]]]], ['portes', [['les trois portes', []], ['l\'échange', [['vers-echange']]]]], ['piece', [['la pièce gagnée', [['continuer']]]]],
  ['histoire', [['une histoire', [['ouvrir-histoire']]]]], ['ballottage', [['le ballottage', []]]], ['trou', [['Ce soir, un trou', []], ['le ballottage, de sa ligne rouge', [['ballottage']]]]],
  // La saison (tranche 3) : le repêchage d'un club imposé, la vue du quart qui s'ouvre d'elle-même, le bilan et son marché, la fin et le Club.
  ['pieces', [['le repêchage', []]]], ['quart', [['la vue du quart, d\'elle-même', []]]], ['bilan', [['le bilan', []], ['le marché', [['apres-bilan']]]]], ['fin', [['la fin', []], ['le Club', [['club']]]]]];
const E = {};
/* Ce qu'un écran promet d'une scène : ses panneaux, ses colonnes, ses boîtes, ce qui se coupe. */
const lire = page => page.evaluate(() => {
  const plan = document.querySelector('#runModal .rn-plan'), m = plan.querySelector('.rn-milieu'), b = el => { const r = el.getBoundingClientRect(); return { g: r.left, h: r.top, d: r.right, b: r.bottom }; };
  const coupe = el => el.scrollWidth > el.clientWidth + 1;
  return { milieu: m ? b(m) : null, panneaux: [...plan.querySelectorAll('.rn-milieu .rn-panneau')].map(b), colonnes: plan.querySelectorAll('.rn-milieu > .rn-col').length,
    // Un comptoir : ses deux blocs (ce qu'on te tend, ton côté) ; les portes ; les joueurs d'une porte et sa tuile ; la plus large des cartes.
    blocs: [...plan.querySelectorAll('.rn-comptoir > .rn-col, .mq-marche > *, .pt-portes > :is(.rn-boite,.rn-pilier)')].filter(x => x.offsetHeight > 0).map(b), offres: plan.querySelectorAll('.rn-etal > *').length,
    joueurs: [...plan.querySelectorAll('.rn-grille [data-a="voir-joueur"]')].map(x => x.dataset.v), tuile: (plan.querySelector('.rn-plie') || {}).textContent || '',
    carte: Math.max(0, ...[...plan.querySelectorAll('.rn-milieu .rn-c')].map(x => x.getBoundingClientRect().width)), onglets: !!plan.querySelector('.rn-onglets') && plan.querySelector('.rn-onglets').offsetHeight > 0,
    // Ce qui décide est à l'écran : la tuile qui mène aux autres joueurs, les réponses d'une histoire dans le bas, ce que « Signer » dit.
    tuileVue: (() => { const t = plan.querySelector('.rn-plie'); if (!t) return null; const r = t.getBoundingClientRect(), c = t.closest('[data-defile]').getBoundingClientRect(); return r.top >= c.top - 1 && r.bottom <= Math.min(c.bottom, innerHeight) + 1; })(),
    reponses: [plan.querySelectorAll('.rn-bas [data-a="reponse"]').length, plan.querySelectorAll('.rn-milieu .rn-deux > div').length], signer: ((plan.querySelector('.rn-bas [data-a="signer"] small') || {}).textContent || ''),
    boites: Object.fromEntries([...plan.querySelectorAll('[data-defile]')].map(x => [x.dataset.defile, { haut: x.scrollHeight > x.clientHeight + 1, cote: x.scrollWidth > x.clientWidth + 1, lignes: x.querySelectorAll('.rn-l:not(.rn-tete):not(.rn-unite):not(.al-groupe):not(.rn-coupe), .al-joueur').length, colonnes: x.querySelector('.rn-tete') ? x.querySelector('.rn-tete').children.length : 0 }])),
    coupes: [...plan.querySelectorAll('.rn-large .rn-l:not(.rn-tete) > :first-child, .al-nom, .al-pts')].filter(coupe).length };
});
if (duelCible) {
  const page = await ouvrir(duelCible.run, null, null, [1440, 900]);
  const lire = () => page.evaluate(() => localStorage.getItem('cap82_beta'));
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('cap82_beta')).soir.chance);
  const avant = await lire(), cible = page.locator('.rn-vise');
  const vu = await cible.count() === 1 && (await cible.innerText()).includes(duelCible.nom);
  const ouvert = await geste(page, 'viser-lignes', String(duelCible.i));
  exiger('le joueur visé ouvre sa case sans modifier la run', vu && ouvert && await page.locator('.al-case.rn-on .al-joueur').getAttribute('data-v') === String(duelCible.i) && avant === await lire(), duelCible.nom);
  const cle = duelCible.run.joueurs.find(j => j.i === duelCible.i).k;
  await geste(page, 'onglet', 'bureau');
  const joue = await geste(page, 'jouer') && await geste(page, 'seg-r', 'feuille');
  for (const [width, height] of [[1440, 900], [700, 390], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.waitForSelector(`.rn-resultat > ${width >= 700 ? '.rn-cote' : '.rn-boite'} .som-feuille-table`, { timeout: 5000 });
    const marques = await page.locator('.som-feuille-table .rn-cible-match').evaluateAll(l => l.filter(b => b.offsetHeight).map(b => b.closest('button').dataset.v));
    exiger(`Le résultat du duel à ${width} px : seul le joueur annoncé est visé`, joue && marques.length === 1 && marques[0] === cle, duelCible.nom);
  }
  await page.close();
} else exiger('un rival a visé un joueur dans les saisons de l’essai', false);
async function jugerLEcran(ecran) {
  const cle = `${ecran[0]} × ${ecran[1]}`, page = await ouvrir(saves.resultat, null, null, ecran), complet = ECRANS.includes(ecran);
  E[cle] = {};
  await mesurer(page, 'le résultat', { garde: false });
  for (const [nom, gestes] of complet ? PARCOURS : PARCOURS_COURT) {
    let ok = true;
    for (const [a, v, facultatif] of gestes) ok = (await geste(page, a, v) || !!facultatif) && ok;
    if (!ok) { fautes.ecrans.push(`${nom} à ${cle} : un geste manque (${gestes.map(x => x[0]).join(', ')})`); continue; }
    await mesurer(page, nom, { garde: false });
    E[cle][nom] = await lire(page);
    if (nom === 'le classement') {
      const choix = () => page.locator('[data-defile="adversaire"] [data-a="club-vu"]').getAttribute('data-v');
      const points = await page.locator('[data-a=tri-clubs][data-v=pts]').evaluate(x => x.closest('.rn-boite').getBoundingClientRect().right - x.getBoundingClientRect().right);
      const soir = await page.evaluate(() => String(JSON.parse(localStorage.cap82_beta).soir.i));
      const depart = await page.locator('[data-a=comparer-club][aria-pressed=true]').getAttribute('data-v');
      await geste(page, 'comparer-club', '3');
      await geste(page, 'tri-clubs', 'bc');
      const buts = await page.locator('[data-defile="classement"] button.rn-l').evaluateAll(l => l.map(x => Number(x.children[6].textContent)));
      const ordre = buts.length === 32 && buts.every((b, i) => !i || b >= buts[i - 1]) && !await page.locator('.rn-coupe').count();
      await geste(page, 'tri-clubs', 'pts');
      const ligne = await page.locator('.rn-coupe').count() === 1;
      if (ecran[0] < 700) { await geste(page, 'detail-bureau'); await mesurer(page, 'Ligue, le détail', { garde: false }); }
      const stable = await choix() === '3';
      if (ecran[0] < 700) await geste(page, 'fermer-detail');
      exiger(`Ligue à ${cle} : l’adversaire du soir, tri par buts contre puis rang officiel, même club choisi`, points >= 12 && depart === soir && ordre && stable && ligne, `Pts à ${points} px du bord · club ${depart} sur ${soir}`);
    }
    if (nom === 'la cédule') {
      const numeros = await page.locator('[data-defile="cedule"] .rn-l:not(.rn-tete,.rn-unite)').evaluateAll(l => l.map(x => Number(x.firstChild.textContent)));
      exiger(`Ligue à ${cle} : chaque match de la saison apparaît une fois`, numeros.length === RUN.LIGUE.MATCHS && new Set(numeros).size === numeros.length && numeros.every(n => n >= 1 && n <= RUN.LIGUE.MATCHS));
    }
    if (nom === 'la masse') {
      const contrats = page.locator('[data-a="contrat"]'), k = await contrats.nth(3).getAttribute('data-v');
      const choisi = () => page.locator(ecran[0] < 700 ? '[data-a=contrat][aria-pressed=true]' : '.mc-fiche [data-a="fiche"]').getAttribute('data-v');
      const visibles = await contrats.evaluateAll(l => {
        const b = l[0].closest('.rn-boite'), haut = b.querySelector('.rn-tete').getBoundingClientRect().bottom, bas = b.getBoundingClientRect().bottom;
        return l.filter(x => x.getBoundingClientRect().top >= haut - 1 && x.getBoundingClientRect().bottom <= bas + 1).length;
      });
      const aller = await geste(page, 'contrat', k) && await geste(page, 'contrats', 'sorties') && await choisi() === k;
      await mesurer(page, 'Masse, remplacements', { garde: false });
      const retour = await geste(page, 'contrats', 'salaires') && await choisi() === k;
      exiger(`Masse à ${cle} : les 23 contrats, le même joueur après un aller-retour`, aller && retour && visibles >= 4 && await contrats.count() === 23, `${visibles} lignes entières`);
    }
    if (ecran[0] >= 1200 && ['un match passé', 'le résultat du soir'].includes(nom)) {
      const gesteVue = nom === 'un match passé' ? 'seg-m' : 'seg-r';
      const score = () => page.locator('.rn-resultat .som-lignes').allTextContents();
      const avant = await score(), buts = page.locator('.rn-resultat [data-defile="buts"]');
      const resume = avant.length === 1 && await buts.count() === 1;
      const feuille = await geste(page, gesteVue, 'feuille') && await page.locator('.som-feuille-table').count() === 2 && !(await buts.count());
      const stable = (await score())[0] === avant[0];
      exiger(`${nom} à ${cle} : les buts puis la feuille des deux clubs, même pointage au retour`, resume && feuille && stable && await geste(page, gesteVue, 'chiffres') && await buts.count() === 1 && (await score())[0] === avant[0]);
    }
    if (nom === "l'alignement") await verifierEchange(page);
    if (nom === 'le banc') {
      const pieces = page.locator('#runModal .rn-plan-piece');
      const n = await pieces.count();
      let ok = n === saves.resultat.banc.length && n > 0;
      for (let i = 0; i < n; i++) {
        const piece = pieces.nth(i);
        const total = await piece.locator('.rn-gris').first().textContent();
        const nomPiece = await piece.locator('span:last-child > span:first-child > b').last().textContent();
        await piece.click();
        const exact = await page.locator('#runModal .rn-detail-plan').evaluate((el, [total, nomPiece]) => {
          const nombre = t => Number(t.replace(',', '.'));
          const compte = nombre(total.split(' ')[0]);
          const apports = [...el.querySelectorAll(':scope > span > b')].reduce((s, b) => s + nombre(b.textContent), 0);
          return el.querySelector('h2').textContent === nomPiece && el.scrollWidth <= el.clientWidth + 1 && apports === compte;
        }, [total, nomPiece]);
        if (ecran[0] < 700) await geste(page, 'fermer-plan');
        ok = ok && exact;
      }
      exiger(`le plan de match à ${cle} : chaque pièce s’ouvre et les apports donnent son compte exact`, ok, `${n} pièces`);
    }
    // Une pochette payée, ouverte : Échap ouvre la pause, il n'y renonce pas ; Échap encore, et la pochette est toujours là.
    if (nom === 'la pochette ouverte') {
      {
        const lire = () => page.evaluate(() => localStorage.cap82_beta), avant = await lire();
        const joueurs = page.locator('.pt-portes .rn-grille [data-a="voir-joueur"]');
        const cles = await joueurs.evaluateAll(l => l.map(b => b.dataset.v));
        let ok = cles.length > 0;
        for (const k of cles) {
          await geste(page, 'voir-joueur', k);
          const bouton = page.locator('[data-a="vers-echange"]');
          const bloque = await bouton.isDisabled();
          ok &&= await bouton.getAttribute('data-v') === k && bloque === !!await page.locator('.pt-portes .rn-grille .rn-on > .rn-rg').count();
          if (bloque) ok &&= (await page.locator('[data-defile="effets"], .pt-apercu').innerText()).includes('Dépassement');
        }
        exiger(`pochette à ${cle} : tous les joueurs consultables, seules les offres possibles passent`, ok && JSON.parse(avant).portes.joueurs.every(k => cles.includes(k)) && avant === await lire());
      }
      await page.keyboard.press('Escape'); await page.waitForTimeout(300);
      const pause = !!await page.$('#runModal .rn-pauseur');
      await page.keyboard.press('Escape'); await page.waitForTimeout(300);
      E[cle].echap = pause && !await page.$('#runModal .rn-pauseur') && !!await page.$('#runModal [data-a="rien-signer"]');
    }
    // Un tableau garde sa place : défilé au bas des lignes, le dernier joueur tenu, la boîte n'a pas bougé.
    if (nom === 'l\'alignement' && E[cle][nom].boites.lignes && E[cle][nom].boites.lignes.haut) {
      const y0 = await page.$eval('#runModal [data-defile="lignes"]', el => { el.scrollTop = el.scrollHeight; return el.scrollTop; });
      await (await page.$$('#runModal [data-defile="lignes"] [data-a="case"]')).at(-1).click();
      await page.waitForTimeout(350);
      E[cle].place = [y0, await page.$eval('#runModal [data-defile="lignes"]', el => el.scrollTop)];
      await (await page.$$('#runModal [data-defile="lignes"] [data-a="case"]')).at(-1).click();
      await page.waitForTimeout(250);
    }
    // À la souris, une ligne qu'on survole répond.
    if (nom === 'le classement' && ecran[0] >= 1000) {
      const fond = () => page.$eval('#runModal [data-defile="classement"] button.rn-l:not(.rn-moi)', el => getComputedStyle(el).backgroundColor);
      const avant = await fond();
      await page.hover('#runModal [data-defile="classement"] button.rn-l:not(.rn-moi)');
      await page.waitForTimeout(150);
      E[cle].survol = [avant, await fond()];
      await page.mouse.move(2, 2);
    }
  }
  await page.close();
  // Ce qui s'ouvre du soir, chacun de sa sauvegarde.
  for (const [save, scenes] of complet ? OUVERTS : []) {
    if (!saves[save]) continue;
    const p2 = await ouvrir(saves[save], null, null, ecran);
    for (const [nom, gestes] of scenes) {
      let ok = true;
      for (const [a, v] of gestes) ok = await geste(p2, a, v) && ok;
      if (!ok) { fautes.ecrans.push(`${nom} à ${cle} : un geste manque (${gestes.map(x => x[0]).join(', ')})`); continue; }
      // Aux portes, au clavier : « Entrée » sans rien de tenu pose le focus, et il arrive sur une porte, jamais sur « Passer ».
      if (nom === 'les trois portes' && ecran[0] >= 1000) { await p2.keyboard.press('Enter'); await p2.waitForTimeout(200); E[cle].focus = await p2.evaluate(() => (document.activeElement && document.activeElement.dataset.a) || ''); }
      await mesurer(p2, nom, { garde: false });
      E[cle][nom] = await lire(p2);
      if (nom === 'le tableau des séries') {
        const selection = p2.locator('.rn-duo[aria-pressed=true]'), moi = await selection.getAttribute('data-v');
        const autre = await p2.locator('.rn-duo[aria-pressed=false]').first().getAttribute('data-v');
        const bas = () => p2.locator('[data-a="match-de-serie"]').innerText(), avant = await bas();
        await geste(p2, 'duel-serie', autre);
        const stable = await selection.getAttribute('data-v') === autre && avant === await bas();
        await geste(p2, 'duel-serie', moi);
        if (ecran[0] < 700) await geste(p2, 'detail-bureau');
        const fiche = await geste(p2, 'match-vu') && await geste(p2, 'fermer-match-vu');
        if (ecran[0] < 700) await geste(p2, 'fermer-detail');
        exiger(`Séries à ${cle} : consulter un autre duel, retrouver sa série et rouvrir un match`, stable && fiche && await selection.getAttribute('data-v') === moi);
      }
      if (nom === 'le tableau des séries' && ecran[0] === 360) {
        await geste(p2, 'onglet', 'ligue');
        await geste(p2, 'seg-l', 'cedule');
        const matchs = p2.locator('[data-defile=cedule] .rn-l:not(.rn-tete,.rn-unite)');
        const numeros = await matchs.evaluateAll(l => l.map(x => Number(x.firstChild.textContent)));
        const numero = await matchs.first().getAttribute('data-v');
        exiger('Ligue : séries à part, les 82 soirs et leur vraie archive', numeros.length === saves.serie.matchs.length && numeros[0] === 1 && numeros.slice(-82).every((n, i) => n === 82 - i)
          && Number(numero) === saves.serie.matchs.length - 1 && !await p2.locator('[data-a=poser-soir]').count() && await geste(p2, 'match-vu', numero) && await geste(p2, 'fermer-match-vu'));
      }
      if (nom === 'les trois portes') {
        const sauvegarde = () => p2.evaluate(() => localStorage.cap82_beta);
        const avant = await sauvegarde(), offres = p2.locator('.pt-portes [data-a="voir-joueur"]');
        const offre = await offres.last().getAttribute('data-v');
        await geste(p2, 'voir-joueur', offre);
        const depart = await p2.locator('.pt-portes [data-a="sortant"][aria-pressed=false]').first().getAttribute('data-v');
        await geste(p2, 'sortant', depart);
        if (ecran[0] < 700) await geste(p2, 'comparer-depart');
        const effets = await p2.locator('[data-defile="effets"]').innerText();
        await geste(p2, 'vers-echange', offre);
        const confirme = await p2.locator('[data-a="signer"]').getAttribute('data-v') === depart;
        await geste(p2, 'fermer-echange');
        const retrouve = await p2.locator('[data-defile="effets"]').innerText() === effets;
        if (ecran[0] < 700) await geste(p2, 'fermer-depart');
        const retenu = await p2.locator('.pt-portes [data-a="sortant"][aria-pressed=true]').getAttribute('data-v');
        exiger(`portes à ${cle} : le duo et les effets restent au retour, sans signature`, confirme && retenu === depart && retrouve && await sauvegarde() === avant);
      }
      if (nom === 'le marché') {
        const lireRun = () => p2.evaluate(() => JSON.parse(localStorage.getItem('cap82_beta')));
        const avant = await lireRun(), piece = avant.marche.pieces[0];
        await geste(p2, 'voir-piece', piece);
        const liste = p2.locator('[data-a="choix-montee"]'), joueur = await liste.nth(1).getAttribute('data-v');
        await geste(p2, 'choix-montee', joueur);
        const intact = JSON.stringify(avant) === JSON.stringify(await lireRun());
        await geste(p2, 'acheter-piece');
        const achat = await lireRun();
        const meme = await p2.locator('[data-a="monter-au-marche"]').getAttribute('data-v') === joueur;
        await geste(p2, 'monter-au-marche', joueur);
        const fin = await lireRun();
        exiger(`marché à ${cle} : aperçu gratuit, pièce et montée débitées séparément`, intact && meme && achat.banc.includes(piece) && !achat.marche.montee && achat.jetons === avant.jetons - PRIX_PIECE && fin.marche.montee && fin.jetons === achat.jetons - RUN.MONTER);
      }
      // La tuile qui mène aux autres : de page en page, elle revient aux premiers joueurs.
      if (nom === 'le repêchage' && / de (\d+)/.test(E[cle][nom].tuile)) {
        const pages = Number(E[cle][nom].tuile.match(/ de (\d+)/)[1]), vus = [E[cle][nom].joueurs.join()];
        for (let k = 0; k < pages; k++) { await geste(p2, 'page-porte'); vus.push((await lire(p2)).joueurs.join()); }
        E[cle].tour = { pages, autres: new Set(vus.slice(0, pages)).size, retour: vus[pages] === vus[0] };
      }
    }
    await p2.close();
  }
}
// Deux tailles à la fois, chacune dans sa page : une à la fois, ce juge frôlait les 25 minutes que le CI lui donne.
if (saves.resultat) {
  const reste = [...ECRANS, ...ECRANS_DU_SOIR];
  const file = async () => { while (reste.length) await jugerLEcran(reste.shift()); };
  await Promise.all([file(), file()]);
}
/* LE PLUS ÉTROIT DES TÉLÉPHONES (320 × 568) : l'en-tête seul, au résultat et à Ce soir — il dit où tu en es sans le couper. */
const etroit = { vu: 0, coupe: [] };
if (saves.resultat) {
  const page = await ouvrir(saves.resultat, null, null, [320, 568]);
  for (const [nom, gestes] of [['le résultat', []], ['Ce soir', [['continuer']]]]) {
    for (const [a, v] of gestes) await geste(page, a, v);
    await page.waitForTimeout(350);
    const c = await page.evaluate(() => { const h = document.querySelector('#runModal .rn-plan .rn-hud'); return h ? [...h.querySelectorAll('.rn-acte, .rn-acte small')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent.trim().slice(0, 30)) : null; });
    if (c) { etroit.vu++; if (c.length) etroit.coupe.push(`${nom} : « ${c[0]} »`); }
  }
  if (DOSSIER) await page.screenshot({ path: `${DOSSIER}/ecran-320x568-en-tete.png` });
  await page.close();
}
/* Le même soir par les deux entrées du deck. Une consultation n'écrit rien ; un choix se prend tout de suite. */
async function verifierPlanDuSoir(page) {
  const racine = page.locator('#runModal'), lire = () => page.evaluate(() => localStorage.getItem('cap82_beta'));
  const colonne = racine.locator('.rn-plan-cartes'), carte = colonne.locator('.pm-choix .pm-ici'), joueurs = colonne.locator('.pm-qui button');
  const places = racine.locator('.dk-carte'), jouer = racine.locator('[data-a="jouer-plan"]'), deck = async () => JSON.parse(await lire()).deck, taille = async (width, height) => {
    await page.setViewportSize({ width, height });
    await page.waitForSelector(width < 700 ? '.pm-milieu' : '.rn-plan-cartes');
  };
  await page.waitForSelector('#runModal [data-a="jouer-cartes"]:enabled');
  await geste(page, 'onglet', 'alignement'); await geste(page, 'seg-a', 'paquet');
  await page.waitForSelector('.dk-grille');
  const tailles = ECRANS_DU_PLAN, fautes = [];
  for (const [L, H] of tailles) {
    await taille(L, H);
    await mesurer(page, 'Les cartes du deck', { garde: false });
    const bon = await colonne.evaluate(el => {
      const [g, d] = el.querySelectorAll('.rn-col');
      return g && d && g.getBoundingClientRect().right < d.getBoundingClientRect().left
        && !document.querySelector('.pm-feuille, .pm-voile') && g.querySelector('.dk-reste') && d.querySelector('.pm-detail')
        && [...el.querySelectorAll('.rn-col, .pm-qui, .dk-carte, .pm-carte, button')].every(x => x.scrollWidth <= x.clientWidth + 1);
    });
    if (!bon || await places.count() !== 6 || await racine.locator('[data-a="deck-idee"]').count() !== 4) fautes.push(L);
  }
  exiger('Alignement › Cartes : l’idée et les six cartes à gauche, ce qui peut les remplacer à droite, sans débordement', !fautes.length, fautes.length ? `à revoir à ${fautes.join(', ')} px` : tailles.map(t => t.join(' × ')).join(', '));
  const avant = await lire(), ouvrables = await places.count(); let i = 0;
  for (; i < ouvrables; i++) { await geste(page, 'deck-place', String(i)); if (await joueurs.count() > 1) break; }
  const cle = await carte.getAttribute('data-v'), qui = await colonne.locator('.pm-qui button[aria-pressed="false"]').last().getAttribute('data-v');
  await taille(390, 844);
  const feuille = await racine.evaluate(el => !!el.querySelector('.pm-milieu[inert]') && !!document.activeElement.closest('.pm-feuille') && el.querySelector('.pm-feuille .pm-ici')?.dataset.v);
  await page.keyboard.press('Escape');
  const fermee = !await racine.locator('.pm-feuille, .rn-pauseur').count();
  await taille(820, 1180);
  exiger('la place ouverte passe du PC au téléphone ; Échap la ferme sans quitter ni enregistrer', feuille === cle && fermee && avant === await lire(), `${cle} → ${feuille}`);
  await geste(page, 'deck-place', String(i)); await geste(page, 'deck-qui', qui);
  const nomme = (await deck()).cartes[i], annonce = await places.allTextContents();
  await geste(page, 'onglet', 'bureau'); await geste(page, 'jouer-cartes');
  await taille(1440, 900);
  await mesurer(page, 'Le deck avant de jouer', { garde: false });
  exiger('le joueur nommé dans Alignement reste dans le deck de Ce soir, avec les six cartes annoncées', nomme.cle === cle && nomme.qui === qui && annonce.join() === (await places.allTextContents()).join(), `${cle} · ${qui}`);
  await geste(page, 'deck-place', '0');
  const autre = await colonne.locator('.pm-choix .pm-carte:not(.pm-ici)').first().getAttribute('data-v');
  await geste(page, 'deck-carte', autre);
  const prise = (await deck()).cartes[0].cle === autre && await jouer.isEnabled(), idee = (await deck()).idee, une = await racine.locator('[data-a="deck-idee"][aria-pressed="false"]').first().getAttribute('data-v');
  await geste(page, 'deck-idee', une); const neuve = (await deck()).idee;
  await geste(page, 'deck-idee', idee);
  exiger('une carte touchée entre tout de suite ; une autre idée refait le deck, et la première retrouve le sien', prise && neuve === une && (await deck()).cartes[0].cle === autre, `${autre} ; ${idee} → ${neuve} → ${idee}`);
  const garde = await lire();
  await geste(page, 'sequence-ouvrir');
  const n = await joueurs.count(), dernier = await joueurs.last().getAttribute('data-v');
  await geste(page, 'sequence-qui', dernier);
  const choisi = await colonne.locator('.pm-qui [aria-pressed="true"]').getAttribute('data-v');
  const sequence = await colonne.locator('[data-a="sequence-choisir"]').count() === 3;
  await taille(390, 844);
  await page.keyboard.press('ArrowDown');
  const visible = await racine.locator('.pm-feuille .pm-qui [aria-pressed="true"]').evaluate(b => {
    const r = b.getBoundingClientRect(), l = b.parentElement.getBoundingClientRect();
    return document.activeElement.closest('.pm-feuille') && r.left >= l.left && r.right <= l.right && b.dataset.v;
  });
  await racine.locator('.pm-x').click(); await page.waitForTimeout(450);
  exiger('la séquence montre le dernier joueur choisi même au téléphone ; fermer garde la place libre', sequence && n > 12 && choisi === dernier && visible === dernier && await lire() === garde, `${n} joueurs, ${choisi}`);
  await geste(page, 'deck-place', '1');
  const bouton = await racine.locator('.pm-x').boundingBox();
  await page.mouse.dblclick(bouton.x + bouton.width / 2, bouton.y + bouton.height / 2);
  exiger('au téléphone, deux pressions sur Fermer ne touchent rien derrière la feuille', !await racine.locator('.pm-feuille').count() && await jouer.count() === 1 && await lire() === garde);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#runModal [data-a="jouer-cartes"]:enabled');
  await page.setViewportSize({ width: LARGEUR, height: HAUTEUR });
}

/* LA BÊTA À CARTES : la pochette ouverte et le deck disent qui porte une carte chez toi. */
const beta = { pochette: null, plan: null, sequence: null };
{
  let R0 = null; const ASSEZ = new Error('assez');
  try { await jouerLaRun('malin', 7, { beta: true, espion: (m, S) => { if (m === 'soir' && S.R.matchs.length >= 3) { R0 = copie(figer(S)); throw ASSEZ; } } }); } catch (e) { if (e !== ASSEZ) throw e; }
  if (R0) {
    R0.jetons = Math.max(R0.jetons || 0, 150);
    // Le robot lance ses séquences : la place se juge libre.
    for (const j of R0.joueurs) delete j.dt;
    delete R0.sequence;
    const page = await browser.newPage({ viewport: { width: LARGEUR, height: HAUTEUR }, deviceScaleFactor: Number(process.env.NETTETE) || 1, hasTouch: true, reducedMotion: 'reduce' });
    page.on('pageerror', e => erreurs.push(e.message));
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.evaluate(r => { localStorage.clear(); localStorage.setItem('cap82_beta', JSON.stringify(r)); }, R0);
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('#menuDepart', { state: 'visible', timeout: 30000 });
    await page.click('#menuDepart [data-menu="rogue"]');
    await page.waitForSelector('#runModal .rn-plan [data-a]', { timeout: 90000 });
    await verifierPlanDuSoir(page);
    if (await geste(page, 'etal') && await geste(page, 'pochette')) {
      await page.waitForTimeout(600);
      beta.pochette = await page.evaluate(() => { const c = [...document.querySelectorAll('#runModal .rn-carte-p[data-a="garder-carte"]')];
        const r = x => x.getBoundingClientRect(), tous = [...document.querySelectorAll('#runModal .rn-cartes-p > .rn-carte-p')];
        // Rien ne dépasse ni ne s'écrase : chaque carte tient son texte dans sa hauteur, et aucune ne chevauche sa voisine.
        return { n: c.length, chez: c.filter(x => /Chez toi : \S/.test(x.textContent)).length, deborde: tous.filter((x, i) => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1 || (i && r(x).top < r(tous[i - 1]).bottom - 1)).map(x => x.textContent.slice(0, 30)) }; });
      await mesurer(page, 'la pochette ouverte · bêta');
      // Alignement › Cartes, le deck, une place touchée : ses cartes, et le visage de qui porte celle qui est posée.
      if (await geste(page, 'rien-signer') && await geste(page, 'onglet', 'alignement') && await geste(page, 'seg-a', 'paquet')) {
        await page.waitForSelector('#runModal .dk-grille');
        await mesurer(page, 'Alignement, le deck · bêta');
        // Au plus petit téléphone, le deck défile jusqu'à sa dernière ligne.
        await page.setViewportSize({ width: 360, height: 640 }); await page.waitForTimeout(300);
        beta.bout = await page.evaluate(() => { const m = document.querySelector('#runModal .pm-milieu'), l = [...m.querySelectorAll('.dk-reste, .dk-ligne')].pop(); m.scrollTop = 1e4; const v = l.getBoundingClientRect().bottom <= m.getBoundingClientRect().bottom + 1; m.scrollTop = 0; return v; });
        await page.setViewportSize({ width: LARGEUR, height: HAUTEUR }); await page.waitForTimeout(300);
        await geste(page, 'deck-place', '1');
        beta.plan = await page.evaluate(() => { const f = document.querySelector('#runModal .pm-feuille'), c = f && [...f.querySelectorAll('.pm-choix > .pm-carte')]; if (!f) return null;
          return { places: document.querySelectorAll('#runModal .dk-carte').length, cartes: c.length, chez: !!f.querySelector('.pm-carte .pm-vis'), deborde: c.filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.dataset.v) }; });
        // La séquence, sous les six cartes : ses trois cartes, un porteur, « Lancer », et la place dit qui est en feu.
        await page.locator('#runModal .pm-x').click(); await page.waitForTimeout(450);
        if (beta.plan && await geste(page, 'sequence-ouvrir')) {
          beta.sequence = await page.evaluate(() => { const f = document.querySelector('#runModal .pm-feuille'); return f && { cartes: f.querySelectorAll('.pm-choix > .pm-carte').length, coupe: [...f.querySelectorAll('.pm-carte')].some(x => x.scrollWidth > x.clientWidth + 1) }; });
          await geste(page, 'sequence-lancer');
          if (beta.sequence) beta.sequence.court = await page.evaluate(() => (document.querySelector('#runModal .dk-ligne') || {}).textContent || '');
        }
      }
    }
    await page.close();
  }
}
await browser.close();
exiger('la bêta : la pochette ouverte dit sous chaque carte qui la porte chez toi, et rien n\'en dépasse', !!beta.pochette && beta.pochette.n >= 1 && beta.pochette.chez === beta.pochette.n && !beta.pochette.deborde.length,
  beta.pochette ? `${beta.pochette.chez} cartes sur ${beta.pochette.n} le disent${beta.pochette.deborde.length ? ` ; dépassent : ${beta.pochette.deborde.join(', ')}` : ''}` : 'la pochette bêta ne s\'est pas ouverte');
exiger('la bêta : une séquence se choisit parmi trois et se lance, la place dit qui est en feu', !!beta.sequence && beta.sequence.cartes === 3 && !beta.sequence.coupe && /en feu/.test(beta.sequence.court), beta.sequence ? `${beta.sequence.cartes} cartes ; « ${beta.sequence.court} »` : 'la séquence ne s\'est pas ouverte');
exiger('la bêta : au plus petit téléphone, le deck défile jusqu\'à sa dernière ligne', beta.bout === true, beta.bout ? 'à 360 × 640' : 'le bas du deck ne se rejoint pas');
exiger('la bêta : le deck montre ses six cartes, et une place touchée ses cartes et leur porteur, sans rien couper', !!beta.plan && beta.plan.places === 6 && beta.plan.cartes >= 1 && beta.plan.chez && !beta.plan.deborde.length,
  beta.plan ? `${beta.plan.places} places, ${beta.plan.cartes} cartes à la deuxième${beta.plan.deborde.length ? ` ; dépassent : ${beta.plan.deborde.join(', ')}` : ''}` : 'le deck ne s\'est pas ouvert');

const VOULUES = ['le départ', ...Object.keys(SUITES).filter(k => !FACULTATIVES.includes(k)).flatMap(k => [NOMS[k], ...SUITES[k].map(x => x[0])]),
  'le départ, ses crans', 'le Club : la variété', 'ton club', 'ton club : les couleurs', 'l\'Album', 'l\'Album, la page suivante', 'l\'Album : les gravées', 'l\'Album : les entraîneurs', 'le palmarès', 'le solde', 'le départ, une run d\'avant arrêtée'];
exiger('chaque scène du devis s\'ouvre', VOULUES.every(n => vues.includes(n)), VOULUES.filter(n => !vues.includes(n)).join(', ') || `${vues.length} scènes`);
exiger('entre deux runs : les crans et la philosophie neuve au départ, le Club qui se ferme d\'où on vient, le solde puis le départ, une run d\'avant arrêtée', meta.present.every(x => x[1]), meta.present.filter(x => !x[1]).map(x => x[0]).join(' · ') || `${meta.present.length} gestes`);
exiger('aucune scène ne fait défiler la page ; à 390 × 844, 820 × 1180 et 1440 × 900, aucun milieu ne défile hors d\'un tableau (Ce soir excepté, un matin de deux nouvelles ou plus)', !fautes.defile.length, fautes.defile.slice(0, 4).join(' · '));
exiger('chaque bouton se nomme au lecteur d\'écran', !fautes.muets.length, fautes.muets.slice(0, 4).join(' · '));
exiger('rien du site ne dépasse : ni en-tête, ni barre du site', !fautes.dehors.length, fautes.dehors.slice(0, 4).join(' · '));
exiger('une boîte qui défile reste à sa place, jamais dans une autre ; de côté, seulement un tableau de stats', !fautes.cadre.length, fautes.cadre.slice(0, 4).join(' · ') || `${Object.keys(tableaux).length} tableaux`);
const C = tableaux['le classement'];
exiger('le classement montre les trente-deux clubs et la ligne des séries, et s\'ouvre sur ton club', !!C && C.lignes === 32 && C.coupe && C.moiVu === true, C ? `${C.lignes} clubs, la ligne ${C.coupe ? 'tracée' : 'absente'}, ton club ${C.moiVu ? 'à l\'écran' : 'hors du cadre'}` : 'pas de tableau');
const GL = ['le classement', 'les meneurs', 'les meneurs, triés par le +/−', 'les gardiens de la ligue', 'la page d\'un club', 'mon club', 'mon club, trié par les buts', 'mes gardiens', 'l\'alignement, tous les chiffres'].map(n => [n, tableaux[n]]);
exiger('un tableau de stats glisse de côté dans son cadre, le nom figé à gauche et la tête en haut', GL.every(([, t]) => t && t.glisse && t.fige === true), GL.map(([n, t]) => `${n} : ${t && t.glisse ? (t.fige ? 'figé' : 'le nom ou la tête bouge') : 'ne glisse pas'}`).join(' · '));
const FM = tableaux['le résultat, la feuille'];
exiger('le résultat est le sommaire du match : sa feuille dit les patineurs des deux clubs', !!FM && FM.patineurs.length === 2 && FM.patineurs.every(n => n >= 15), FM ? `${FM.patineurs.join(' et ')} patineurs` : 'pas de feuille');
const MP = tableaux['un match passé, sa feuille'], MM = tableaux['mes matchs'];
exiger('un match passé se rouvre de Mon club : sa feuille de match gardée dit encore les patineurs des deux clubs', !!MP && MP.patineurs.length === 2 && MP.patineurs.every(n => n >= 15) && !!MM && MM.lignes >= 1, MP ? `${MP.patineurs.join(' et ')} patineurs` : 'pas de feuille');
exiger('« Effectif » montre les mêmes vingt-trois, en tableau', !!tableaux['l\'alignement, tous les chiffres'] && tableaux['l\'alignement, tous les chiffres'].lignes === tableaux['l\'alignement'].lignes, tableaux['l\'alignement, tous les chiffres'] ? `${tableaux['l\'alignement, tous les chiffres'].lignes} lignes` : 'pas de tableau');
exiger('l\'alignement montre tes vingt-trois', !!tableaux['l\'alignement'] && tableaux['l\'alignement'].lignes >= 23, tableaux['l\'alignement'] ? `${tableaux['l\'alignement'].lignes} lignes` : 'pas de tableau');
exiger('aucun bloc ni aucune cible ne passe sous les boutons du bas ni sous les onglets, aucune réponse d\'histoire n\'est coupée', !fautes.couvert.length, fautes.couvert.slice(0, 4).join(' · '));
exiger('l\'en-tête dit où tu en es sans le couper, à chaque écran et à 320 × 568', !fautes.acte.length && !etroit.coupe.length && etroit.vu === 2, [...etroit.coupe, ...fautes.acte].slice(0, 4).join(' · ') || `à 320 × 568 : ${etroit.vu} scène(s) lue(s)`);
const taillesDuHud = new Set([[LARGEUR, HAUTEUR], ...ECRANS, ...ECRANS_DU_SOIR, ...ECRANS_DU_PLAN, ...ECRANS_DES_LIGNES].map(t => t.join(' × ')));
exiger('l\'en-tête est toujours au même endroit : son écusson et ses cœurs au même pixel, à chaque écran', !fautes.hud.length && huds.size === taillesDuHud.size && [...taillesDuHud].every(e => huds.has(e)), fautes.hud.slice(0, 4).join(' · ') || [...huds].map(([e, h]) => `${e} : ${h.slice(0, 2).join(',')}`).join(' · '));
// ---- Ce soir (V34, docs/refonte-v34.md § 9) ----
{
  const a = (nom, ecran) => accueils[`${nom} à ${ecran}`] || null, dit = x => (x ? `${x.nouv} nouvelle${x.nouv > 1 ? 's' : ''}, ${x.defile ? 'défile' : 'sans défiler'}` : 'pas mesuré');
  const SOIRS = [['Ce soir', 'un soir ordinaire', 0], ['Ce soir, l\'affiche posée', 'un duel', 0], ['Ce soir, un matin d\'une nouvelle', 'une nouvelle', 1]];
  const T = SOIRS.map(([nom, mot, n]) => [mot, a(nom, '390 × 844'), n]);
  exiger('à 390 × 844, Ce soir tient sans défiler un soir ordinaire, un soir de duel et un matin d\'une nouvelle', T.every(([, x, n]) => x && x.nouv === n && !x.defile), T.map(([mot, x]) => `${mot} : ${dit(x)}`).join(' · '));
  const haut = x => !!x && x.chance === true && x.filet === true && x.geste === true, plis = x => (x ? ['chance', 'filet', 'geste'].filter(k => x[k] !== true).map(k => ({ chance: 'ta chance', filet: 'le filet', geste: 'le geste du match' }[k])).join(', ') || 'tout au-dessus du pli' : 'pas mesuré');
  const AV = soir.avant || [], attendus = saves.resultat ? Math.min(5, saves.resultat.matchs.length) : 0;
  exiger('au téléphone, Ce soir montre ton dernier match, les cinq derniers et quatre mesures des deux clubs (sans défiler à 390 × 844, sous le geste du match à 360 × 640), et chacun s\'ouvre d\'un toucher',
    AV.length === 2 && AV.every(([, x], i) => /^(Gagné|Perdu) \d+-\d+/.test(x.dernier) && x.lettres.length === 2 && x.lettres[0] === attendus && x.lettres[1] >= 1 && x.mesures === 4 && !x.invite && x.feuille && x.clubs === 7 && (i ? x.sous : !x.sous && !x.defile)),
    AV.map(([e, x]) => `${e} : ${JSON.stringify(x)}`).join(' · '));
  const D = a('Ce soir, un matin de deux nouvelles', '390 × 844');
  exiger('… un matin de deux nouvelles, ta chance, le filet et le geste du match restent au-dessus du pli', !!D && D.nouv === 2 && haut(D), D ? `${dit(D)} ; sous le pli : ${plis(D) === 'tout au-dessus du pli' ? 'rien' : plis(D)}` : 'pas mesuré');
  const P = SOIRS.map(([nom, mot]) => [mot, a(nom, '360 × 640')]);
  exiger('à 360 × 640, ta chance, le filet et le geste du match sont au-dessus du pli : un soir ordinaire, un duel, un matin d\'une nouvelle', P.every(([, x]) => haut(x)), P.map(([mot, x]) => `${mot} : ${plis(x)}`).join(' · '));
  informer('les matins chargés', [['deux nouvelles à 360 × 640', a('Ce soir, un matin de deux nouvelles', '360 × 640')], ['cinq blessés à 390 × 844', a('Ce soir, un matin de cinq blessés', '390 × 844')], ['cinq blessés à 360 × 640', a('Ce soir, un matin de cinq blessés', '360 × 640')]].map(([mot, x]) => `${mot} : ${dit(x)}, ${plis(x)}`).join(' · '));
  // Ta chance : à l'accueil (et sous la pause, qui le couvre), nulle part ailleurs.
  const ailleurs = [...chances].filter(n => !/^(Ce soir|la pause$)/.test(n));
  exiger('ta chance ne se montre qu\'à l\'accueil : dans aucune autre scène', chances.has('Ce soir') && !ailleurs.length, ailleurs.join(' · ') || `${chances.size} scènes la portent, toutes Ce soir`);
  const PO = soir.pochettes || [], portes = soir.portes || [];
  exiger('la ligne des pochettes est à la Masse, sans limite par quart, chacune à son prix, jamais à Ce soir, et l\'étal s\'ouvre de là et de tes jetons', PO.length === 3 && PO.every(([, vues, accueil]) => vues === Object.keys(RUN.MIXTE).filter(k => k !== 'PAS').length && accueil === 0) && portes.length === 2 && portes.every(x => x[1]),
    `${PO.map(([reste, vues]) => `${reste} à l'étal : ${vues == null ? 'pas mesuré' : vues ? `la ligne, ${vues} prix` : 'pas de ligne'}`).join(' · ')} ; ${portes.map(([mot, ok]) => `${mot} : ${ok ? 'ouvre' : 'n\'ouvre pas'}`).join(' · ') || 'aucune porte essayée'}`);
  // Aucune liste coupée en silence.
  const L = soir.leurs || [], trios = L.filter(x => /^\d/.test(x.rang)), paires = L.filter(x => /^D\d$/.test(x.rang)), gardiens = L.filter(x => x.rang === 'G');
  exiger('« Les deux clubs » porte leur alignement au complet à 390 × 844 : quatre trios, trois paires, leur gardien, aucune ligne coupée', trios.length === 4 && trios.every(x => x.noms === 3) && paires.length === 3 && paires.every(x => x.noms === 2) && gardiens.length === 1 && L.every(x => !x.coupe),
    L.length ? `${trios.length} trios (${trios.map(x => x.noms).join(', ')} joueurs), ${paires.length} paires (${paires.map(x => x.noms).join(', ')}), ${gardiens.length} gardien, ${L.filter(x => x.coupe).length} coupée(s)` : 'pas lu');
  const B = (soir.blesses || []).filter(([k]) => k === 'Infirmerie'), reste = B.map(([, d]) => d.match(/^et (\d+) autres? blessés? hier/)).filter(Boolean).reduce((s, m) => s + Number(m[1]), 0), nommes = B.filter(([, d]) => !/^et \d+ autres? blessés? hier/.test(d) && !(/personne ne peut tenir sa case/.test(d) && !/, \d+ matchs? · /.test(d))).length; // la ligne du trou ne compte que si sa case est celle d'un blessé
  exiger('cinq blessés la veille : quatre lignes de nouvelles au plus, chacun nommé ou compté dans « et N autres »', (soir.blesses || []).length >= 1 && (soir.blesses || []).length <= 4 && nommes + reste === 5, soir.blesses ? `${soir.blesses.length} lignes : ${nommes} nommés, ${reste} dans « et N autres »` : 'pas lu');
}
// ---- les autres écrans (V31) ----
{
  const e = (ecran, nom) => (E[ecran] || {})[nom] || null, bas = (x, k) => Math.max(0, ...x.panneaux.map(p => p[k]));
  exiger('le soir s\'ouvre à cinq autres écrans, du petit téléphone à l\'ordinateur, Ce soir et ses vues à deux de plus', !fautes.ecrans.length && ECRANS.every(([l, h]) => PARCOURS.every(([nom]) => (E[`${l} × ${h}`] || {})[nom])) && ECRANS_DU_SOIR.every(([l, h]) => PARCOURS_COURT.every(([nom]) => (E[`${l} × ${h}`] || {})[nom])),
    fautes.ecrans.slice(0, 4).join(' · ') || `${ECRANS.map(x => x.join(' × ')).join(' · ')} : ${PARCOURS.length + 1} scènes chacun ; ${ECRANS_DU_SOIR.map(x => x.join(' × ')).join(' · ')} : ${PARCOURS_COURT.length + 1}`);
  exiger('une scène neuve ne pose rien au pixel, et son bouton qui avance est dans le bas, à l\'écran', !fautes.neuf.length, fautes.neuf.slice(0, 4).join(' · '));
  const place = (E['360 × 640'] || {}).place;
  exiger('un tableau garde sa place : défilé au bas des lignes, le dernier joueur tenu, la boîte n\'a pas bougé', !!place && place[0] > 0 && Math.abs(place[0] - place[1]) <= 1, place ? `${Math.round(place[0])} px, puis ${Math.round(place[1])}` : 'pas mesuré');
  const T = e('820 × 1180', 'Ce soir');
  exiger('à la tablette, Ce soir tient en deux colonnes — ce que tu décides, « Les deux clubs » déjà ouvert à côté — et ses panneaux descendent à la moitié du milieu', !!T && T.colonnes === 2 && bas(T, 'b') - T.milieu.h >= 0.5 * (T.milieu.b - T.milieu.h), T ? `${T.colonnes} colonnes, jusqu'à ${Math.round((100 * (bas(T, 'b') - T.milieu.h)) / (T.milieu.b - T.milieu.h))} % du milieu` : 'pas de Ce soir');
  const G = e('1440 × 900', 'Ce soir');
  exiger('à l\'ordinateur, Ce soir s\'étale : trois colonnes (toi, les clubs, les joueurs), cinq panneaux dont le haut est à l\'écran, jusqu\'à 85 % de la largeur et 60 % de la hauteur', !!G && G.colonnes === 3 && G.panneaux.length >= 5 && G.panneaux.every(p => p.h < G.milieu.b) && bas(G, 'd') >= 0.85 * 1440 && bas(G, 'b') - G.milieu.h >= 0.6 * (G.milieu.b - G.milieu.h),
    G ? `${G.colonnes} colonnes, ${G.panneaux.length} panneaux, jusqu'à ${Math.round(bas(G, 'd'))} px de large et ${Math.round((100 * (bas(G, 'b') - G.milieu.h)) / (G.milieu.b - G.milieu.h))} % du milieu` : 'pas de Ce soir');
  const larges = ECRANS_DU_SOIR.map(([l, h]) => `${l} × ${h}`).map(k => [k, (e(k, 'Ce soir') || {}).colonnes]);
  exiger('… et à 1280 × 720 comme à 1920 × 1080, les trois colonnes', larges.every(([, n]) => n === 3), larges.map(([k, n]) => `${k} : ${n == null ? 'pas mesuré' : `${n} colonnes`}`).join(' · '));
  const A = e('1440 × 900', 'l\'alignement'), M = e('1440 × 900', 'mon club');
  exiger('… tes vingt-trois se lisent à l\'Alignement sans défiler', !!A && !!A.boites.avants && !!A.boites.arriere && !A.boites.avants.haut && !A.boites.arriere.haut && A.boites.avants.lignes + A.boites.arriere.lignes >= 23, A && A.boites.avants ? `${A.boites.avants.lignes} avants et ${A.boites.arriere.lignes} à l'arrière` : 'pas deux boîtes');
  exiger('… et le tableau de Mon club montre ses quatorze colonnes sans glisser, tes matchs à côté', !!M && !!M.boites.patineurs && !M.boites.patineurs.cote && M.boites.patineurs.colonnes === 15 && !!M.boites.matchs, M && M.boites.patineurs ? `${M.boites.patineurs.colonnes - 1} colonnes` : 'pas de tableau');
  const survol = (E['1440 × 900'] || {}).survol;
  exiger('… à la souris, une ligne qu\'on survole répond', !!survol && survol[0] !== survol[1], survol ? survol.join(' → ') : 'pas mesuré');
  const coupes = ECRANS.map(([l, h]) => `${l} × ${h}`).map(k => [k, (e(k, 'le classement') || {}).coupes, (e(k, 'l\'alignement') || {}).coupes]);
  exiger('aucun nom de club coupé au classement, à aucun écran', coupes.every(([, c]) => c === 0), coupes.map(([k, c]) => `${k} : ${c}`).join(' · '));
  informer('les noms et les points coupés à l\'Alignement', coupes.map(([k, , a]) => `${k} : ${a}`).join(' · '));
}
// ---- ce qui s'ouvre du soir (V31, tranche 2) ----
{
  const ecrans = ECRANS.map(([l, h]) => `${l} × ${h}`), e = (ecran, nom) => (E[ecran] || {})[nom] || null;
  const scenes = ['les pochettes', 'la pochette ouverte', ...OUVERTS.filter(([save]) => saves[save]).flatMap(([, l]) => l.map(x => x[0]))], manquent = ecrans.flatMap(k => scenes.filter(n => !e(k, n)).map(n => `${n} à ${k}`));
  exiger('ce qui s\'ouvre du soir s\'ouvre aux cinq autres écrans : les pochettes, une pochette ouverte, les trois joueurs, l\'échange, la pièce gagnée, le repêchage', ['les pochettes', 'la pochette ouverte', 'les trois portes', 'l\'échange', 'la pièce gagnée', 'le repêchage'].every(n => scenes.includes(n)) && !manquent.length, manquent.slice(0, 4).join(' · ') || `${scenes.length} scènes à ${ecrans.length} écrans`);
  // Le comptoir : côte à côte quand l'écran est large ou couché (la règle du rail), d'un trait sinon.
  const COMPTOIRS = scenes.filter(n => n !== 'le Club'), cote = x => x.blocs.length < 2 || x.blocs[1].g >= x.blocs[0].d - 1, trait = x => x.blocs.length < 2 || x.blocs[1].h >= x.blocs[0].b - 1;
  const faux = ecrans.flatMap(k => COMPTOIRS.filter(n => {
    const x = e(k, n), ensemble = !['360 × 640', '820 × 1180'].includes(k) || (n === 'le marché' && k === '820 × 1180');
    if (x && ['les trois portes', 'la pochette ouverte', 'l\'échange'].includes(n)) {
      const l = parseInt(k), confirmation = n === 'l\'échange', [offres, departs, effets] = x.blocs;
      if (x.blocs.length !== (confirmation || l < 700 ? 2 : 3)) return true;
      if (confirmation || l < 700) return !(l >= 700 ? cote : trait)(x);
      return !(l >= 1200 ? cote : trait)(x) || effets.g < Math.max(offres.d, departs.d) - 1;
    }
    return x && ((n === 'le marché' && x.blocs.length !== 2) || !(ensemble ? cote : trait)(x));
  }).map(n => `${n} à ${k}`));
  exiger('… les comptoirs côte à côte quand l’écran est large ou couché, le marché aussi sur tablette debout', !faux.length, faux.slice(0, 4).join(' · ') || `${COMPTOIRS.length} scènes`);
  // Trois joueurs, un par vestiaire : trois tuiles de front, à chaque écran.
  const trois = ecrans.filter(k => e(k, 'les trois portes')).map(k => [k, e(k, 'les trois portes').offres]);
  exiger('… après un gros match gagné : trois joueurs de front, un par vestiaire, à chaque écran', trois.length === ecrans.length && trois.every(([, n]) => n === 3), trois.map(([k, n]) => `${k} : ${n}`).join(' · '));
  const G = e('1440 × 900', 'le repêchage'), g0 = e('360 × 640', 'le repêchage');
  exiger('… le repêchage montre plus de joueurs quand il y a la place : six tuiles au plus au téléphone, davantage à l\'ordinateur', !!G && !!g0 && g0.joueurs.length <= 6 && G.joueurs.length > g0.joueurs.length, G && g0 ? `${g0.joueurs.length} au téléphone, ${G.joueurs.length} à l'ordinateur` : 'pas de repêchage');
  const tour = (E['360 × 640'] || {}).tour;
  exiger('… la tuile qui mène aux autres passe par chaque page et revient à la première', !!tour && tour.pages > 1 && tour.autres === tour.pages && tour.retour, tour ? `${tour.pages} pages, ${tour.autres} différentes, ${tour.retour ? 'revenue' : 'pas revenue'} au début` : 'une seule page à 360 × 640');
  const larges = ecrans.flatMap(k => scenes.filter(n => e(k, n) && e(k, n).carte > 190).map(n => `${n} à ${k} : ${Math.round(e(k, n).carte)} px`));
  exiger('… aucune carte ne passe 190 px de large', !larges.length, larges.slice(0, 4).join(' · ') || `la plus large : ${Math.round(Math.max(0, ...ecrans.flatMap(k => scenes.map(n => (e(k, n) || {}).carte || 0))))} px`);
  // Ce qu'on consulte du bureau (la page d'un club, un match passé) garde le rail quand l'écran en a un, et n'a pas d'onglets sinon ; ce qui engage (les pochettes, une histoire) n'en a jamais.
  const DU_BUREAU = ['la page d\'un club', 'un match passé'], SANS = ['les pochettes', 'la pochette ouverte', 'une histoire'];
  const rails = [...['360 × 640', '820 × 1180'].flatMap(k => DU_BUREAU.filter(n => e(k, n) && e(k, n).onglets).map(n => `${n} à ${k} : des onglets`)), ...['844 × 390', '1366 × 650', '1440 × 900'].flatMap(k => DU_BUREAU.filter(n => e(k, n) && !e(k, n).onglets).map(n => `${n} à ${k} : pas de rail`)),
    ...ecrans.flatMap(k => SANS.filter(n => e(k, n) && e(k, n).onglets).map(n => `${n} à ${k} : des onglets`))];
  exiger('… ce qu\'on consulte du bureau garde le rail quand l\'écran en a un ; ce qui engage (les pochettes, une histoire) n\'a pas d\'onglets', !rails.length, rails.slice(0, 4).join(' · ') || [...DU_BUREAU, ...SANS].join(' · '));
  // Ce qui décide est à l'écran, sans défiler.
  const caches = [...ecrans.flatMap(k => ['le repêchage', 'la pochette ouverte'].filter(n => e(k, n) && e(k, n).tuileVue === false).map(n => `${n} à ${k} : la tuile des autres sous le pli`)),
    ...ecrans.filter(k => e(k, 'une histoire') && (e(k, 'une histoire').reponses[0] !== e(k, 'une histoire').reponses[1] || !e(k, 'une histoire').reponses[0])).map(k => `une histoire à ${k} : ${e(k, 'une histoire').reponses.join(' « Prendre » dans le bas pour ')} réponses`),
    ...ecrans.filter(k => e(k, 'l\'échange') && !/(\d \$ \/ .*\d|Il manque .*\d) \$/.test(e(k, 'l\'échange').signer)).map(k => `l'échange à ${k} : « Signer » ne dit pas le plafond`)];
  exiger('… ce qui décide est à l\'écran sans défiler : la tuile des autres joueurs, les « Prendre » d\'une histoire dans le bas, le plafond d\'après sur « Signer »', !caches.length, caches.slice(0, 4).join(' · ') || `${ecrans.length} écrans`);
  const echap = ecrans.map(k => [k, (E[k] || {}).echap]);
  exiger('… Échap à une pochette payée ouvre la pause : il n\'y renonce pas', echap.every(([, x]) => x === true), echap.map(([k, x]) => `${k} : ${x === true ? 'la pause, puis la pochette' : x === false ? 'la pochette est perdue' : 'pas essayé'}`).join(' · '));
  const focus = ['1366 × 650', '1440 × 900'].map(k => [k, (E[k] || {}).focus]);
  exiger('… au clavier, on arrive aux trois joueurs sur un joueur, jamais sur « Passer »', focus.every(([, f]) => f === 'voir-joueur'), focus.map(([k, f]) => `${k} : ${f || 'rien'}`).join(' · '));
}
exiger('chaque cible fait 44 × 44', !fautes.cibles.length, fautes.cibles.slice(0, 5).join(' · '));
exiger('chaque cible tient dans l\'écran', !fautes.bord.length, fautes.bord.slice(0, 4).join(' · '));
exiger('aucune erreur de page', !erreurs.length, [...new Set(erreurs)].slice(0, 3).join(' · '));
informer('les scènes', vues.join(' · '));
verdict('Les scènes du Rogue, du téléphone à l\'ordinateur');
