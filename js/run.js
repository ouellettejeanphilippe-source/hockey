/*
 * LA SAISON, ET TU EN ES LE DG (V30, docs/refonte-v30.md, docs/refonte-v30-2.md ; JP, 16 nov. 2026 : *un EHM, mais avec un
 * côté rogue*). Le cœur du Rogue, PUR et sans DOM : le jeu (js/run-jeu.js) et les robots (scripts/lib/run_robot.mjs) jouent
 * par ces mêmes fonctions, jamais une copie.
 *
 *   LA RUN : un coach (sa pièce de départ sur le banc), deux pièces choisies, puis le repêchage de 23 dans des clubs du bas
 *   de l'échelle. Une ligue de 32 (toi et 31 vrais clubs de toutes les époques), sa cédule de 82 matchs, son classement.
 *   Chaque soir : la feuille, ton gardien, le match. Quatre quarts ; à chacun, les trois objectifs du proprio, un rival, une
 *   élite (dès le deuxième), et trois affiches que tu poses toi-même à la feuille d'un soir ordinaire (JP, 17 nov. 2026) :
 *   les gros matchs se jouent en duel ; gagnés, ils ouvrent trois portes, à la hauteur du club battu. Deux
 *   objectifs manqués coûtent un cœur ; à zéro, la run finit. Au bout, les seize premiers font les vraies séries : quatre
 *   rondes en 4 de 7.
 *
 *   L'ÉTAT : `R`, un objet JSON (la sauvegarde) ; la séance `S` le porte avec ce qui ne se garde pas (les clubs classés de
 *   toutes les saisons, la cédule relue de la graine, ton club bâti, les feuilles). `figer(S)` écrit l'effectif dans `R` ;
 *   `ouvrirSeance` le relit, sans rejouer un seul match.
 *
 *   LES PHASES (`R.phase`) : repechage → bureau (⇄ ballottage) → resultat → (piece) (portes) → bureau … → bilan → marche
 *   → bureau … → series ⇄ feuille → resultat → fin ; du bureau : une histoire, portes (une pochette).
 *   EN SAISON, LE BUREAU PORTE LE SOIR (V34, docs/refonte-v34.md) : `R.soir` naît dès que la run arrive au bureau (après le
 *   repêchage, un résultat, le marché, le ballottage) et vit jusqu'à ce que son match soit conclu ; il porte ce qu'on y
 *   décide (l'affiche, l'enjeu, le gardien, ta chance), donc la sauvegarde aussi. La feuille n'est plus une phase qu'en
 *   séries ; l'ouverture d'un quart non plus : le quart dit seulement s'il a été lu (`R.quart.lu`).
 *
 * Chaque tirage est un hachage de la graine et de son moment (`hache`) : rien ne dépend de l'ordre des appels. Les matchs
 * des autres clubs ont leurs propres dés (la graine, le jour, l'affiche) : ce que tu fais de ton club ne les déplace pas.
 */
import {
  SLOTS, CAP, SONNE, SONNES_ELITE, ENERGIE_REF, ENERGIE_RECUP_JOUR, createTeam, autoRoster, trioAuMieux, trioAuMieuxASaPosition, registerHiddenRatings, getHiddenRatings, getPersonKey, getPlayerKey, teamStrength,
  avecHasardIsole, feuilleVierge, playGame, simulerGrosMatch, activeLineup, depenserEnergie, recupererEnergie, energieDe, jambesGardien, fits, getPositionPenalty, accordsDeLigne, tirsTotal, effetsDesJoueurs, remettreAZero,
  ceduleDe, noterDepart, suiteLibreDe, compterFeuilles, unitesIdeales, joueEnBas, penaliteAdaptee, lanceeDe, gardienPartant, photoAlignement,
  momentsDuSoir, poserLancees, surveilleDe, compterLaDette, compterLaDetteDuGardien, avanceDuGardien, rythmeVrai, DETTE, effetsActifs, MOMENTS_SI, BLESSURE_EREINTANT } from './sim.js';
import { leurJeuDuDuel, appliquerChoix, deDuChoix, intentionDeLaPeriode, ditDeLIntention, INTENTIONS } from './greffes.js';
import { creerMatch, avancer, brasserAuMatch, sauterAuMatch, nomCourt, REGLE, CARTES, ADJOINTS, porteursDe, tenantsDe, lettresDe, nomDuBadge, momentsSansCarte, couvreUnDe } from './combat.js';
import { badgesDe } from './sim.js';
import { origineDe, europeen } from './origines.js';
import { A_COLLECTIONNER, COLLECTION, collectionNeuve, tirerLesCartes, paquetDeDepart, resumeDuMatch, grandir } from './collection.js';
import { HISTOIRES, tirer } from './histoires.js';
import { faitsDe } from './faits.js';
import { PIECES, PIECE_DU_COACH, CASES_DU_BANC, piecesOffertes, poserLaPiece, bancDuMatch, persoAdverse, apportDe, compteDe, marcheDe, seuilSuivant, MARCHES } from './pieces.js';
import { JETONS, habillerLaLigue, editionDansLaLigue, chiffresDuSoirDe, ecussonsDesSeries, exigencesDe } from './rogue.js';
import { REGLES_DU_COACH } from './coachs.js';
import { MEDAILLES_ACTE, PRIX_PIECE, jeuDuRival, dominanteDe, recompenseDeLElite, perteDeLElite } from './actes.js';
import { chanceDUnSoir } from './pronostic.js';
import { seasonGames } from './ratings.js';
import { groupeDuJoueur as groupeDe, niveauDe, cote20 } from './niveaux.js';
import { EDITIONS, NOM_VARIANTE } from './rarete.js';
import { hache, borne, generateur, money } from './util.js';

/* ---------- les réglages (docs/refonte-v30-2.md § 8) ---------- */
export const RUN = {
  // LA NUIT DE LA BÊTA (JP, 14 déc. 2026, sur carte : *il perd 45, la nuit rend plus*) : entre deux matchs, les trois quarts du manque reviennent (la moitié hors bêta) ;
  // par jour, pour que deux soirs de suite rendent moins qu'une pause : 1 − 0,25^(82/186).
  NUIT_BETA: 1 - 0.25 ** (82 / 186), NUIT_SERIE_BETA: 0.75,
  COEURS: 2,                      // JP, 7 nov.
  PORTES: 3,
  PIECES_DU_DEPART: 2,            // les pièces de banc tirées au départ, après celle du coach (imposées : JP, 25 nov. 2026)
  RARETE: [8, 5, 3, 2, 1],        // le poids d'une carte du cartable au tirage, par niveau, de Soutien à ★ Phénomène (JP, 26 nov. 2026 : *piger selon rareté des cartes*)
  RARETE_DES_OFFERTS: [2, 4, 5, 4, 2], // le poids des trois joueurs tendus après un gros match gagné : un peu plus de bons joueurs que dans ton cartable (JP, 26 nov. 2026)
  IMPOSES: { F: 10, D: 5, G: 2 }, // les dix-sept joueurs imposés de ton cartable (JP, 25 nov. 2026 : *plus de cartes imposées du cartable*) ; le reste se repêche
  RACHAT: 0.5,
  ECOLE: 0.5,
  SIECLE: 30,
  // Le pont des jetons vers le plafond (V35 ; JP, 12 déc. : alléger un salaire, jamais le plafond)
  BONI: { JETONS: 6, PART: 0.75 },  // le boni de signature : ces jetons, et l'arrivant ne compte que cette part de son salaire (12 jetons avant le 12 déc. 2026)
  ADOUCIR: { JETONS: 8, RESTE: 0.25 }, // l'adoucissant : ces jetons, et celui qui sort ne laisse que cette part de son salaire au plafond (JP, 12 déc. 2026 : 75 % libéré ; avant, rien ne restait, le rachat à 100 %)
  TRIO: 5,                          // Le trio de l'heure : les matchs d'avance de chacun des trois
  SUBSTITUT: 5,                     // Le substitut qui vole le filet : ses départs d'avance (`DETTE_G`, js/sim.js)
  SEQUENCE: 10,                     // La séquence de sa vie : les matchs habillés de l'avance (`DETTE`, js/sim.js)
  BONIS: { PART: 0.5, JETONS: 3 },  // le gars des bonis : ton mieux payé compte cette part ; chacun de ses buts coûte ces jetons
  AVANCE: { JETONS: 40, RETENUE: 3_000_000 }, // l'avance sur salaire : ces jetons au départ, cet espace retenu toute la saison                     // la caisse de jetons de L'échange du siècle (V35)                     // la part du salaire d'un réserviste au club-école qui compte au plafond (La navette de Laval, V35)                    // la part du salaire de celui qui sort qui se libère (JP, 10 nov. ; pas retranchée le 16 nov.)
  ESPACE: 4_000_000,              // l'espace gardé sous le plafond au repêchage (JP, 16 nov.)
  REPECHAGE: { BANDE: [0, 1], PLANCHER: 800_000, RELANCES: 5 },
  DEPART: { BANDE: [0, 0.25] },   // le cartable de départ d'un cartable vide : un club-saison modeste, sous la bande de la ligue (JP, 19 déc. 2026)   // toute la ligue, en rang centile (JP, 25 nov. 2026 : il reste six tours, sous ton budget)
  LIGUE: { CLUBS: 31, MATCHS: 82, PLACES: 16, BANDE: [0.25, 0.95], USURE_DOS_A_DOS: 3 },
  // LE BUDGET QUI MONTE (JP, 14 déc. 2026 : *un budget de 2 points au départ, qui monte dans la run* ; 19 déc. : *à choisir pour progression naturelle
  // pas brisée*, la forme déléguée, choisie sur mesure à 256 graines ; *budget + une carte à la pige*, le même soir : docs/decisions.md) : les points de cartes
  // du joueur à chaque arrêt, quart par quart, et autant de cartes pigées (`pigeDe`, js/combat.js) ; les séries gardent ceux du dernier quart. Le club d'en
  // face garde REGLE.BUDGET. Les robots le lisent comme toi (`m.budget`).
  BUDGET_DU_QUART: [2, 3, 3, 4],
  QUARTS: [21, 20, 21, 20],       // les matchs de chaque quart
  ETAPES: [1, 3, 6, 12, 10],      // les étapes d'édition des adversaires, par quart puis en séries (JP, 17 déc. 2026, sur carte : 10 en séries ; à 12, la Coupe sortait 1,5 fois sur 64)
  PORTES_AUTOUR: [-0.3, 0.1],     // les vestiaires des portes : autour de la hauteur du club battu, en rang centile (JP, 17 nov.)
  PORTES_PLANCHER: 0.1,
  PORTES_HAUTES: [0.8, 1],        // après un rival battu
  ELITE_RANGS: 4,                 // l'élite du quart : un des premiers du classement
  FIN_DU_QUART: 5,                // le rival est un adversaire des derniers matchs du quart
  AFFICHES: 3,                    // par quart : tu les poses toi-même, le soir même ou d'avance à la cédule (JP, 17 nov. ; 7 déc.)
  OBJECTIFS: { TAUX: [1.38, 0.84], MARGE: 1, PLACE_MARGE: 3, PLACE_BORNES: [4, 24], HOCKEY_SOIRS: 7 },
  PASSER: 6,                      // les jetons d'une porte passée
  RELANCE: 8,                     // une relance des portes payée ; le double à chaque relance du même soir (JP, 14 nov.)
  RELANCES_PAYEES: 3,
  JETONS_DU_MATCH: [2, 4],        // une victoire ordinaire, du bas au haut du classement
  JETONS_PERDU: [1, 2],           // une défaite, une défaite en prolongation
  JETONS_DE_L_AFFICHE: [12, 20],
  JETONS_DU_RIVAL: 24,
  PRIME_DU_QUART: 13,             // la règle du coach, au plus par quart
  POCHETTES: { 'j:bronze': 14, 'j:epoque': 26 },   // au bureau, une de chaque par quart
  // La pochette mixte de la bêta (docs/refonte-v35-paquet.md ; JP, 12 déc. 2026) : des joueurs et des cartes ; sans limite, son
  // prix monte de `PAS` à chaque pochette de la même sorte ouverte dans le quart. `plancher` : le niveau le plus bas de ses cartes.
  MIXTE: { 'j:bronze': { base: 25, joueurs: 2, plancher: 1 }, 'j:epoque': { base: 40, joueurs: 1, plancher: 2 }, PAS: 0.5 },
  MONTER: 20,                     // une carte montée au marché du quart (JP, 14 nov.)
  // LE COMPTOIR D'APRÈS-MATCH (V42, docs/refonte-v42-petit-marche.md ; JP, 21 déc. 2026 : un petit marché après chaque gros match gagné ;
  // les prix et la forme, l'assistant, par délégation de JP le 22 déc.) : deux cartes à `CARTE` jetons, ou une maudite chassée à `MAUDITE`.
  // `AFFICHES` : une affiche gagnée l'ouvre aussi (sinon le rival et l'élite à enjeu seulement, environ trois par run).
  COMPTOIR: { CARTE: 14, MAUDITE: 20, CARTES: 2, TIRAGE: 6, AFFICHES: false },
  JETONS_PAR_MEDAILLE: 10,
  MEDAILLES_QUART_JOUE: 5,
  REPOS_HISTOIRE: 5,              // les matchs entre deux histoires du bureau
  SERIE: 4,                       // les victoires d'une série ; quatre rondes
};
const RONDES = 4;
/* Les matchs de chez soi du mieux classé, dans une série (de 0) : 1, 2, 5 et 7. */
const CHEZ_LE_MIEUX_CLASSE = [0, 1, 4, 6];
/* Le tableau des séries : les têtes de série de chaque duel de la première ronde, dans l'ordre du tableau. */
const TABLEAU = [[1, 16], [8, 9], [4, 13], [5, 12], [2, 15], [7, 10], [3, 14], [6, 11]];
/* La composition d'un club de 23 : au moins, au plus, par groupe. */
const COMPOSITION = { F: [13, 14], D: [7, 8], G: [2, 3] }, EFFECTIF = 23;

/* ---------- les petits outils ---------- */
const v = p => getHiddenRatings(p).v;
/*
 * UN JOUEUR QUI ENTRE DANS TON EFFECTIF est une copie, remise à zéro (js/sim.js `remettreAZero`) : l'original, celui de sa
 * saison, joue dans la ligue ou dans une run d'avant de la même session (11 nov. 2026, docs/decisions.md).
 */
const copie = p => { const c = { ...p }; remettreAZero(c); delete c._carte; registerHiddenRatings(c); return c; };
const force = t => { const f = teamStrength(t); return f.att + f.def + f.g; };
const cleDuClub = c => `${c.s}:${c.t}`;
const pigeDans = (liste, ...mots) => liste[Math.min(liste.length - 1, Math.floor(hache(...mots) * liste.length))];
const CASES = SLOTS.filter(s => !s.extra);
const HABILLES = CASES.filter(s => !s.scratch);
const PRETS = SLOTS.filter(s => s.extra);

/* ---------- le salaire de la run (11 nov. 2026, docs/decisions.md ; les vrais salaires, 30 nov. 2026) ---------- */
/*
 * LE VRAI SALAIRE QUAND IL EXISTE (JP, 30 nov. 2026 : *je veux les vrais salaires, lorsque possible* ; *mais relatif, pour
 * les 90s, faire que la courbe soit plus proche que celle actuelle*). Un joueur au salaire publié (`isReal` : 1989-90 et
 * après) coûte son vrai salaire au prorata du plafond de son année, celui du jeu (`$`) ; sous le plafond (2005-06 et
 * après), tel quel ; avant, à moitié ramené vers ce que son rang coûte aujourd'hui (`VERS_AUJOURD_HUI`) : les aubaines et
 * les contrats trop chers restent, le niveau se rapproche. Sans salaire publié (avant 1989, ou un joueur que la source
 * n'a pas), le salaire de la run reste le RANG du salaire du joueur parmi les réguliers de sa saison, lu sur l'échelle
 * d'aujourd'hui (`ECHELLE`) : Lafleur 1976-77 coûte ce que coûte aujourd'hui le mieux payé de la ligue.
 */
const VERS_AUJOURD_HUI = 0.5, SOUS_PLAFOND = 2005;
const ECHELLE = [[0, 0.775], [0.05, 0.875], [0.1, 0.875], [0.15, 0.925], [0.2, 0.975], [0.25, 1.025], [0.3, 1.075], [0.35, 1.2], [0.4, 1.575], [0.45, 2.05], [0.5, 2.6],
  [0.55, 3.15], [0.6, 3.625], [0.65, 4.35], [0.7, 4.975], [0.75, 5.7], [0.8, 6.25], [0.85, 6.95], [0.9, 8.1], [0.95, 9.675], [0.98, 11], [1, 14.65]];
const REGULIERS = new Map();   // saison → les salaires de ses réguliers, triés
function rangDeSalaire(donnees, p) {
  if (!REGULIERS.has(p.s)) REGULIERS.set(p.s, donnees.shard(p.s).players.filter(x => (x.gp || 0) >= (x.p === 'G' ? 10 : 30)).map(x => x.$ || 0).sort((a, b) => a - b));
  const t = REGULIERS.get(p.s), x = p.$ || 0;
  let bas = 0, haut = t.length;
  while (bas < haut) { const m = (bas + haut) >> 1; if (t[m] < x) bas = m + 1; else haut = m; }
  let fin = bas;
  while (fin < t.length && t[fin] === x) fin++;
  return t.length > 1 ? Math.min(1, ((bas + Math.max(bas, fin - 1)) / 2) / (t.length - 1)) : 0.5;
}
/* Un joueur fourni par le cartable de départ (JP, 19 déc. 2026 : *fournis au plancher*) : avant le repêchage, tout son club ; ensuite, ceux qui sont entrés. */
const estFourni = (R, k) => !!R.depart && (R.imposes.includes(k) || (!R.rep && R.depart.cles.includes(k)));
export function prixDe(S, p) {
  if (!p) return 0;
  const k = getPlayerKey(p);
  if (estFourni(S.R, k)) return RUN.REPECHAGE.PLANCHER;
  if (!S.prix.has(k)) {
    const r = rangDeSalaire(S.donnees, p), i = Math.max(1, ECHELLE.findIndex(([q]) => q >= r));
    const [q0, m0] = ECHELLE[i - 1], [q1, m1] = ECHELLE[i];
    const auRang = (m0 + (m1 - m0) * ((r - q0) / ((q1 - q0) || 1))) * 1e6, part = !p.isReal ? 1 : parseInt(p.s, 10) >= SOUS_PLAFOND ? 0 : VERS_AUJOURD_HUI;
    S.prix.set(k, Math.round((part * auRang + (1 - part) * (p.$ || 0)) / 25_000) * 25_000);
  }
  return S.prix.get(k);
}
/* Tes vingt-trois, sans les prêts du ballottage. */
export const effectifDe = S => CASES.map(s => S.roster[s.i]).filter(Boolean);
/*
 * TA MASSE : chaque joueur de tes vingt-trois à son salaire, sauf ceux que la carte de ta run descend au club-école (après le
 * repêchage) ; plus ce que les joueurs sortis laissent au plafond.
 */
export function masseDe(S) {
  const k = carteDeRun(S.R), ecole = k && S.R.phase !== 'repechage' && (k === 'navette' || k === 'deuxvolets');
  const cs = CASES.filter(s => S.roster[s.i]);
  const civils = ecole ? cs.filter(s => s.scratch) : [], cher = civils.reduce((m, s) => (!m || prixDe(S, S.roster[s.i]) > prixDe(S, S.roster[m.i]) ? s : m), null);
  const partEcole = s => (!civils.includes(s) ? 1 : k === 'navette' ? RUN.ECOLE : s === cher ? 0 : 1);
  // Les jetons qui allègent un salaire (V35) : le boni de signature (`R.allege`), le gars des bonis ; le plafond, lui, ne bouge pas.
  const allege = S.R.allege || {}, bonis = k === 'bonis' && S.R.phase !== 'repechage' ? gars(S) : null;
  const part = s => { const p = S.roster[s.i]; return partEcole(s) * (allege[getPlayerKey(p)] || 1) * (p === bonis ? RUN.BONIS.PART : 1); };
  return cs.reduce((a, s) => a + prixDe(S, S.roster[s.i]) * part(s), 0) + (S.R.mort || 0) + (S.R.avance || 0);
}
/* Le gars des bonis : ton joueur le mieux payé (le premier en cas d'égalité). */
const gars = S => effectifDe(S).reduce((m, p) => (!m || prixDe(S, p) > prixDe(S, m) ? p : m), null);
/* Le geste qu'une carte de ta run ajoute à une signature (V35) : { cle, jetons }, ou rien. */
export const gesteDeSignature = S => { const k = carteDeRun(S.R); return k === 'boni' ? { cle: k, jetons: RUN.BONI.JETONS } : k === 'adoucissant' ? { cle: k, jetons: RUN.ADOUCIR.JETONS } : null; };
const gesteOk = (S, geste) => !!geste && !!gesteDeSignature(S) && S.R.jetons >= gesteDeSignature(S).jetons;
/* Ce que le club-école retranche de ta masse, ce soir. */
export const ecoleDe = S => effectifDe(S).reduce((a, p) => a + prixDe(S, p), 0) + (S.R.mort || 0) - masseDe(S);
export const espaceDe = S => S.R.plafond - masseDe(S);

/* ---------- le monde d'une run : toutes les années ensemble (JP, 11 nov. 2026) ---------- */
/* Une saison finie : son joueur le plus assidu (jamais échangé) a joué 90 % du calendrier. La saison en cours ne donne ni club ni porte. */
const saisonFinie = (s, joueurs) => joueurs.reduce((m, p) => (p.x ? m : Math.max(m, p.gp || 0)), 0) >= 0.9 * seasonGames(s);
/*
 * LES CLUBS DU MONDE, classés par leur force (le moins fort d'abord) : chaque vrai club de chaque saison finie, ses douze
 * meilleurs avants, ses six meilleurs défenseurs, ses deux gardiens les plus utilisés. `rang` : son rang centile.
 * `donnees.shard(s)` rend { players, byTeam }, déjà chargé ; `donnees.forces` (facultatif) : les forces d'une visite d'avant
 * (`forcesDuMonde`), pour ne pas rebâtir 1 400 clubs.
 */
const MONDES = new WeakMap();
// Les clubs du Rogue gardent leurs vestiaires d'avant les matchs par club (JP, 20 déc. 2026 : « Non, pas dans le Rogue » ; `PART_DU_CLUB`, js/sim.js).
const batir = (s, t, pool) => { const team = createTeam(t, t, autoRoster(pool, new Set(), { parClub: false }), { season: s }); team.courbe = true; team.luck = 0; team.sansParClub = true; return team; };
function classerLesClubs(donnees) {
  let monde = MONDES.get(donnees.shard);
  if (!monde || monde.n !== donnees.saisons.length) {
    const tous = [];
    for (const s of donnees.saisons) {
      const sh = donnees.shard(s);
      if (!sh || !saisonFinie(s, sh.players)) continue;
      for (const [t, ps] of Object.entries(sh.byTeam)) {
        const ok = ps.filter(p => (p.gp || 0) >= 10);
        const F = ok.filter(p => groupeDe(p) === 'F').sort((a, b) => v(b) - v(a)).slice(0, 12);
        const D = ok.filter(p => groupeDe(p) === 'D').sort((a, b) => v(b) - v(a)).slice(0, 6);
        const G = ok.filter(p => groupeDe(p) === 'G').sort((a, b) => (b.gp || 0) - (a.gp || 0)).slice(0, 2);
        if (F.length < 12 || D.length < 6 || G.length < 2) continue;
        const pool = [...F, ...D, ...G];
        const connue = donnees.forces ? donnees.forces[`${s}:${t}`] : null;
        tous.push({ s, t, pool, force: Number.isFinite(connue) ? connue : force(batir(s, t, pool)) });
      }
    }
    tous.sort((a, b) => a.force - b.force || (cleDuClub(a) < cleDuClub(b) ? -1 : 1));
    tous.forEach((c, i) => { c.rang = i / Math.max(1, tous.length - 1); });
    monde = { n: donnees.saisons.length, tous };
    MONDES.set(donnees.shard, monde);
  }
  // Chaque séance a ses clubs à elle : un club ne se bâtit qu'à son premier match.
  return monde.tous.map(c => { let team = null; return { ...c, get team() { return team || (team = batir(c.s, c.t, c.pool)); } }; });
}
export const forcesDuMonde = S => Object.fromEntries(S.clubs.map(c => [cleDuClub(c), c.force]));
const dansLaBande = (clubs, [a, b]) => clubs.filter(c => c.rang >= a && c.rang <= b);
const clubDe = (S, x) => (x ? S.clubs.find(c => c.s === x.s && c.t === x.t) || null : null);
/*
 * LES RÈGLES QU'UNE RUN PORTE : celles de `RUN`, durcies par son cran d'exigence (js/rogue.js `exigencesDe`) — les points
 * que le proprio demande, les étapes d'édition des adversaires, le multiple de ses médailles. Écrites à sa création.
 */
export const reglesDe = R => (R && R.regles) || { exigence: 0, cible: 0, etapes: RUN.ETAPES, prime: 1 };
/*
 * LA RÈGLE DE SAISON (V35, mécanique neuve 3 ; js/refonte-v35-cartes-concepts.md, famille 22) : une vraie règle de la ligue
 * d'un autre temps, ou d'une autre ligue, posée sur les 32 clubs de la run pour toute la saison. Elle compte les points d'un
 * match (`points` : victoire en temps réglementaire, victoire en prolongation, défaite en prolongation), le classement (`tri`)
 * et l'objectif de points du proprio, recompté dans la même règle (`facteur` sur ce qu'un club de ta force fait).
 */
export const REGLES_DE_SAISON = {
  aucune: { nom: 'Les règles d\'aujourd\'hui', ico: '📖', texte: 'Deux points la victoire, un point la défaite en prolongation.', points: [2, 2, 1], facteur: 1 },
  troisPoints: { nom: 'La victoire à trois points', ico: '➕', texte: 'Trois points en temps réglementaire, deux en prolongation, un pour la défaite en prolongation. Comme la LPHF depuis 2024.', points: [3, 2, 1], facteur: 1.4 },
  sansPointDefaite: { nom: 'Pas de point de défaite', ico: '🚫', texte: 'Une défaite en prolongation ne vaut rien, comme avant 1999-2000.', points: [2, 2, 0], facteur: 0.98 },
  pourcentage: { nom: 'Le classement au pourcentage', ico: '📊', texte: 'Le classement se lit au pourcentage de points, pas au total, comme la saison interrompue de 2019-20.', points: [2, 2, 1], facteur: 1, tri: 'pourcentage' },
};
/* Les trois règles offertes au départ de la bêta, tirées de la graine ; « aucune » reste toujours offerte à côté. */
export const reglesDuDepart = graine => Object.keys(REGLES_DE_SAISON).filter(k => k !== 'aucune').map(k => [k, hache(String(graine), 'saison', k)]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(x => x[0]);
export const regleDeSaison = R => REGLES_DE_SAISON[(R && R.regles && R.regles.saison) || 'aucune'] || REGLES_DE_SAISON.aucune;
/*
 * LA CARTE DE TA RUN (V35, mécanique neuve 7 ; JP, 12 déc. 2026 : *une case de run au départ*) : une carte posée pour toute la
 * run, choisie au départ parmi trois, comme la règle de saison. Le club-école d'abord : tes réservistes descendent à la
 * filiale et ne comptent qu'en partie au plafond ; ils remontent sans ballottage, s'il y a l'espace. Le plafond ne bouge pas,
 * et il n'est jamais dépassé : remonter un joueur qui le ferait déborder est refusé.
 */
export const CARTES_DE_RUN = {
  aucune: { nom: 'Aucune carte', ico: '📖', texte: 'Ta run sans carte posée.' },
  navette: { nom: 'La navette de Laval', ico: '🚍', texte: 'Tes réservistes sont au club-école : chacun ne compte que la moitié de son salaire au plafond. Remonter l\'un d\'eux demande l\'espace.' },
  deuxvolets: { nom: 'Le contrat à deux volets', ico: '📑', texte: 'Ton réserviste le plus cher ne compte pas au plafond tant qu\'il est en civil. Le remonter demande l\'espace.' },
  dechire: { nom: 'Le contrat déchiré', ico: '✂', texte: 'Une fois dans la run, au bureau : ton dernier joueur sorti revient, et celui qui l\'avait remplacé repart.' },
  siecle: { nom: 'L\'échange du siècle', ico: '📦', texte: 'Une fois dans la run, aux portes : ton meilleur joueur sort et les trois joueurs tendus entrent d\'un coup, avec une caisse de jetons.' },
  boni: { nom: 'Le boni de signature', ico: '💸', texte: `À chaque signature, tu peux payer ${RUN.BONI.JETONS} jetons : l'arrivant ne compte alors que les trois quarts de son salaire au plafond.` },
  adoucissant: { nom: 'L\'adoucissant', ico: '🍬', texte: `À chaque signature, tu peux payer ${RUN.ADOUCIR.JETONS} jetons : celui qui sort ne laisse que le quart de son salaire au plafond, au lieu de la moitié.` },
  bonis: { nom: 'Le gars des bonis', ico: '🤑', texte: `Ton joueur le mieux payé ne compte que la moitié de son salaire au plafond, mais chacun de ses buts chez toi coûte ${RUN.BONIS.JETONS} jetons.` },
  avance: { nom: 'L\'avance sur salaire', ico: '🏧', texte: `${RUN.AVANCE.JETONS} jetons tout de suite ; 3 M$ de ton espace restent retenus toute la saison.` },
  sequence: { nom: 'La séquence de sa vie', ico: '🔥', texte: `Une fois dans la run, à l'Alignement : un de tes patineurs marque ${RUN.SEQUENCE} matchs au rythme d'un premier trio. Ce qu'il marque en trop, il le doit ensuite : il finit à moitié tant que sa dette n'est pas rendue, séries comprises.` },
  trio: { nom: 'Le trio de l\'heure', ico: '⏱', texte: `Une fois dans la run, à l'Alignement : les attaquants d'un de tes trios marquent ${RUN.TRIO} matchs au rythme d'un premier trio. Chacun doit ensuite ce qu'il a marqué en trop, séries comprises.` },
  substitut: { nom: 'Le substitut qui vole le filet', ico: '🧤', texte: `Une fois dans la run, à l'Alignement : un de tes gardiens garde ${RUN.SUBSTITUT} départs comme un bon partant. Les buts qu'il épargne, il les doit ensuite : il en accorde plus tant que sa dette n'est pas rendue, séries comprises.` },
  directeur: { nom: 'Le directeur du club-école', ico: '🗂', texte: 'Un joueur prêté par le ballottage reste un match de plus après le retour de celui qu\'il remplaçait.' },
};
export const cartesDuDepart = graine => Object.keys(CARTES_DE_RUN).filter(k => k !== 'aucune').map(k => [k, hache(String(graine), 'posee', k)]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(x => x[0]);
export const carteDeRun = R => (R && R.regles && R.regles.posee) || null;
/* Les points d'un match dans la règle de la run : gagné (en prolongation ou non), ou perdu en prolongation. */
const pointsDuMatch = (R, gagne, ot) => { const [v, vp, dp] = regleDeSaison(R).points; return gagne ? (ot ? vp : v) : ot ? dp : 0; };
/*
 * LE CONTRÔLE D'UNE RUN (V33, docs/refonte-v33.md ; JP, 26 nov. 2026 : *d'autres types d'upgrade qui ne rendent pas meilleurs,
 * mais permettent un meilleur contrôle*) : ses relances de repêchage, ses affiches par quart, les joueurs tendus après un gros
 * match, les cartes de ton cartable verrouillées. Sans rien dire, celui d'aujourd'hui.
 */
export const controleDe = R => ({ relances: RUN.REPECHAGE.RELANCES, affiches: RUN.AFFICHES, offerts: RUN.PORTES, verrous: [], retenue: 0, coeurs: RUN.COEURS, relanceOfferte: false, retirage: false, retire: false, voir: false, tenir: 2, ...((R && R.regles && R.regles.controle) || {}) });

/* ---------- la séance : créer, garder, rouvrir ---------- */
/* La version d'une run gardée : 4, la saison et sa ligue (V30) ; une run d'avant ne se relit pas, elle s'arrête à l'ouverture. */
export const VERSION_DE_LA_RUN = 5;
/* Un joueur par sa clé, lu dans le shard de sa saison (une table par saison, bâtie à la première demande). */
function chercheurDe(donnees) {
  const parCle = new Map();
  return k => {
    const s = k.slice(0, k.indexOf('_'));
    if (!parCle.has(s)) parCle.set(s, new Map(((donnees.shard(s) || {}).players || []).map(p => [getPlayerKey(p), p])));
    return parCle.get(s).get(k) || null;
  };
}
const seanceVide = (donnees, R) => ({ R, donnees, clubs: classerLesClubs(donnees), trouver: chercheurDe(donnees), roster: {}, prix: new Map(), blesses: new Map(), journal: [], effets: [], absents: new Map(), toi: null, ligue: [], cedule: [], jours: [] });
/*
 * CRÉER LA RUN : `coach` est une carte de coach ({ id, n, saison, tag, cle, rang, maitrise }, js/coachs-reels.js) ou une
 * simple philosophie ({ cle }) pour un robot. Rend la séance, à ses deux pièces de banc : avant le repêchage, pour savoir
 * quoi repêcher.
 */
/*
 * LE CLUB IMPOSÉ (JP, 25 nov. 2026 : *moins de choix de cartes, plus de cartes imposées du cartable*). Une run ne se choisit
 * plus carte par carte : ton entraîneur est tiré pour toi (la coquille), ses deux pièces de banc aussi, et dix-sept de tes
 * vingt-trois joueurs sortent de ton cartable (`cartable` : ses clés), au hasard de la run, selon leur rareté — à l'édition Base et à plein
 * salaire : le cartable donne de la variété, pas de la force. Il reste six tours de repêchage. Un cartable trop petit (une
 * première run), un groupe qui manque, une carte qui ne tiendrait pas sous le plafond : autant de tours de plus.
 */
function imposerLeCartable(S, cles) {
  // Le tirage selon la rareté : chaque carte court avec le poids de son niveau (un Soutien sort huit fois plus qu'un ★ Phénomène).
  const R = S.R, quota = { ...RUN.IMPOSES }, poids = k => { const p = S.trouver(k), n = p ? niveauDe(p, S.donnees.shard(p.s).players) : 0; return RUN.RARETE[Math.max(0, n)] || 1; };
  const rang = new Map([...new Set(cles)].map(k => [k, -Math.log(Math.max(1e-9, hache(R.graine, controleDe(R).retire ? 'cartable:2' : 'cartable', k))) / poids(k)]));
  // Les cartes verrouillées passent d'abord, dans l'ordre où on les a verrouillées.
  const verrous = controleDe(R).verrous.filter(k => rang.has(k)), ordre = [...verrous, ...[...rang.keys()].filter(k => !verrous.includes(k)).sort((a, b) => rang.get(a) - rang.get(b) || (a < b ? -1 : 1))];
  for (const k of ordre) {
    const p = S.trouver(k), g = p && groupeDe(p), n = effectifDe(S).length;
    if (!p || !quota[g] || R.vus.includes(getPersonKey(p)) || !groupeOuvert(S, g) || !positionOuverte(S, p)) continue;
    if (masseDe(S) + prixDe(S, p) > R.plafond - RUN.ESPACE - controleDe(R).retenue - RUN.REPECHAGE.PLANCHER * (EFFECTIF - n - 1)) continue;
    asseoir(S, p); quota[g]--;
    R.imposes.push(getPlayerKey(p));
  }
  rebatir(S);
}
/*
 * LE CARTABLE DE DÉPART (JP, 19 déc. 2026, sur carte : *cartable de départ*). Un cartable vide (la toute première run) ne fait
 * plus repêcher vingt-trois joueurs : un club-saison modeste, tiré de la graine sous la bande de la ligue (`RUN.DEPART`), sert
 * de cartable, et ses joueurs s'imposent comme ceux d'un cartable, à l'édition Base, **au salaire du plancher** (JP, 19 déc.
 * 2026 : *fournis au plancher* ; à plein salaire, sous la retenue du club poche, dix à treize tenaient et la première run
 * faisait les séries 1 fois sur 64 : `estFourni`, `prixDe`). Six tours restent.
 */
function cartableDeDepart(S) {
  const c = pigeDans(dansLaBande(S.clubs, RUN.DEPART.BANDE), S.R.graine, 'depart'), cles = c.pool.map(getPlayerKey);
  S.R.depart = { s: c.s, t: c.t, cles };
  return cles;
}
/* Les trois pièces parmi lesquelles la première du départ se choisit (V33 : « Une pièce de départ au choix »), avant la run. */
export const piecesDuDepart = (coach, graine) => piecesOffertes({ banc: [PIECE_DU_COACH[coach]] }, String(graine), 'depart:0');
/* Refaire le tirage (V33) : une fois par run, avant le premier tour repêché. La coquille recrée la run, `retire` posé. */
export const peutRetirer = S => { const R = S.R, X = controleDe(R); return X.retirage && !X.retire && R.phase === 'repechage' && R.imposes.length > 0 && R.rep.tour === R.rep.debut; };
export function creerLaRun(donnees, { graine, coach, jetons = JETONS.depart, numero = 1, exigence = 0, cartable = [], controle = null, piece = null, cartes = false, saison = null, posee = null, depart = false }) {
  if (posee === 'avance') jetons += RUN.AVANCE.JETONS;
  const E = exigencesDe(exigence);
  const S = seanceVide(donnees, {
    v: VERSION_DE_LA_RUN, graine: String(graine), numero,
    regles: { exigence: E.n, cible: E.cible, etapes: RUN.ETAPES.map(e => e + E.etapes), prime: E.medailles, ...(controle ? { controle } : {}), ...(saison && REGLES_DE_SAISON[saison] ? { saison } : {}), ...(posee && CARTES_DE_RUN[posee] && posee !== 'aucune' ? { posee } : {}) },
    coach: { maitrise: 1, ...coach }, banc: [PIECE_DU_COACH[coach.cle]],
    jetons, coeurs: controle && controle.coeurs || RUN.COEURS, plafond: CAP, mort: 0, ...(posee === 'avance' ? { avance: RUN.AVANCE.RETENUE } : {}),
    joueurs: [], vus: [], anciens: [], prets: [], stats: {}, imposes: [],
    phase: 'repechage', rep: null, ligue: null, quart: null, quarts: [], soir: null, apres: null, suite: [], portes: null, marche: null, ballottage: null,
    relances: 0, sonnes: 0, matchs: [], series: null, histoires: [], hRepos: -RUN.REPOS_HISTOIRE, achats: 0, fin: null, ...(numero === 1 ? { missions: [] } : {}), ...(cartes ? { cartes: true, paquet: paquetDeDepart(), achetees: {}, ...forceVide() } : {}),
  });
  rebatir(S);
  // Ses deux pièces de banc, tirées pour toi : la première offerte de chaque tirage ; la première, choisie parmi trois quand le contrôle le permet.
  for (let k = 0; k < RUN.PIECES_DU_DEPART; k++) { const o = piecesOffertes(S.toi.perso, S.R.graine, `depart:${k}`); S.R.banc = poserLaPiece(S.R.banc, !k && o.includes(piece) ? piece : o[0]); rebatir(S); }
  imposerLeCartable(S, cartable.length ? cartable : depart ? cartableDeDepart(S) : []);
  const n = effectifDe(S).length;
  S.R.rep = { tour: n, debut: n, relances: controleDe(S.R).relances, k: 0 };
  tirerLeVestiaire(S);
  figer(S);
  return S;
}
/* Rouvrir une run gardée : les mêmes clubs, la même cédule, ton effectif relu de ses clés, ses jambes, ses éditions, ses blessés. */
export function ouvrirSeance(donnees, R) {
  const S = seanceVide(donnees, R), trouver = S.trouver;
  for (const x of R.joueurs) {
    const p0 = trouver(x.k);
    if (!p0) continue;
    const p = copie(p0);
    p.energie = x.e ?? 100;
    if (x.r) p._reserve = x.r;
    if (x.su) p._suite = x.su;
    if (x.ad) p._adapt = { ...x.ad };
    if (x.rc) p._recents = [...x.rc];
    if (x.dt) p._dette = { ...x.dt };
    if (x.ed) p._carte = { rar: x.ed };
    S.roster[x.i] = p;
    if (x.bl > 0) S.blesses.set(p, x.bl);
  }
  // Un joueur relu : le tien d'abord (le même objet que ton alignement), sinon celui de sa saison.
  const miens = new Map(Object.values(S.roster).map(p => [getPlayerKey(p), p])), relu = k => (k ? miens.get(k) || trouver(k) : null);
  if (R.ligue) { separerDesTiens(R); poserLaLigue(S); }
  // Le journal : les `GARDES` dernières feuilles de match gardées, et la feuille complète du dernier match par-dessus la sienne.
  const autre = k => (k ? trouver(k) : null), club = c => clubDe(S, c);
  if (!R.archives) archiverLeVieuxJournal(S, (R.journal || []).map(e => relire(e, relu, autre, club)));
  S.journal = R.archives.slice(-GARDES).filter(Boolean).map(a => relireLArchive(S, a, relu));
  const dernier = (R.journal || []).at(-1);
  if (dernier && dernier.F) { const e = relire(dernier, relu, autre, club), i = S.journal.findIndex(x => x.n === e.n); if (i >= 0) S.journal[i] = e; else S.journal.push(e); }
  S.effets = (R.effets || []).map(e => ({ ...e, joueur: relu(e.joueur) })).filter(e => e.joueur);
  for (const [k, j] of R.absents || []) { const p = relu(k); if (p) S.absents.set(p, j); }
  S.blessures = (R.blessures || []).map(b => ({ ...b, player: relu(b.k), run: true })).filter(b => b.player);
  // Une pochette ouverte, pas encore réglée : ses joueurs se relisent de leur saison.
  if (R.portes && R.portes.pochette) S.pochette = (R.portes.joueurs || []).map(trouver).filter(Boolean);
  rebatir(S);
  // Une run gardée devant ses pièces du départ (avant le club imposé) : ses pièces sont tirées pour elle, et elle repêche ses vingt-trois.
  if (R.phase === 'pieces') {
    for (let k = R.pieces || 0; k < RUN.PIECES_DU_DEPART; k++) { R.banc = poserLaPiece(R.banc, piecesOffertes(S.toi.perso, R.graine, `depart:${k}`)[0]); rebatir(S); }
    Object.assign(R, { phase: 'repechage', apres: null, rep: { tour: 0, debut: 0, relances: RUN.REPECHAGE.RELANCES, k: 0 } });
    tirerLeVestiaire(S);
  }
  R.imposes = R.imposes || [];
  // Une run gardée avant la V34 : en saison, l'ouverture du quart et la feuille du soir ne sont plus des phases, et le soir naît au bureau.
  if (R.phase === 'quart') { R.phase = 'bureau'; R.quart.lu = false; } else if (R.quart && R.quart.lu == null) R.quart.lu = true;
  if (R.phase === 'feuille' && R.soir && R.soir.sorte !== 'serie') R.phase = 'bureau';
  naitreLeSoir(S);
  if (R.soir && R.soir.filet === 'aux') S.toi._filetMatch = 'aux';
  // Des portes gardées avant « trois joueurs » : chacune tire le sien.
  if (R.portes && !R.portes.pochette && !R.portes.offerts) tirerLesOfferts(S);
  return S;
}
/* Écrire l'effectif dans `R` : la clé de chacun, sa case, ses jambes, ses matchs joués à chaque rôle, son édition, ses matchs à l'infirmerie ; un gardien, ses départs de suite. */
export function figer(S) {
  S.R.joueurs = SLOTS.filter(s => S.roster[s.i]).map(s => {
    const p = S.roster[s.i], bl = S.toi.injured.get(p) || 0, ed = p._carte && p._carte.rar;
    return { k: getPlayerKey(p), i: s.i, e: energieDe(p), ...(p._reserve ? { r: p._reserve } : {}), ...(p._suite ? { su: p._suite } : {}), ...(p._adapt ? { ad: p._adapt } : {}), ...(p._recents && p._recents.length ? { rc: p._recents } : {}), ...(p._dette ? { dt: p._dette } : {}), ...(ed ? { ed } : {}), ...(bl ? { bl } : {}) };
  });
  S.R.effets = (S.toi.effetsCibles || []).filter(e => e.joueur).map(e => ({ ...e, joueur: getPlayerKey(e.joueur) }));
  S.R.absents = [...(S.toi.absents || [])].map(([p, j]) => [getPlayerKey(p), j]);
  // Du journal, la sauvegarde ne garde que la feuille complète du dernier match : les autres sont aux archives (`archiver`).
  S.R.journal = S.journal.length ? [resumer(S.journal.at(-1), new Set(Object.values(S.roster)))] : [];
  S.R.blessures = (S.toi.injuriesLog || []).filter(b => b.player).map(b => ({ k: getPlayerKey(b.player), games: b.games, genre: b.genre || null, at: b.at, jour: b.jour }));
  return S.R;
}
/*
 * CE QUE LA SAUVEGARDE GARDE DES MATCHS JOUÉS.
 *
 * LE JOURNAL, en mémoire : les `GARDES` derniers matchs, que les faits d'une histoire lisent (js/faits.js) — ils ne lisent
 * pas plus loin qu'une séquence.
 *
 * LA FEUILLE DE MATCH DE CHAQUE MATCH (`R.archives[k]`, k l'indice du match dans `R.matchs` ; JP, 25 nov. 2026 : *la
 * feuille de match, partout*) : ce qu'une feuille de match imprime — le pointage, les buts et qui était sur la glace, les
 * punitions, les bagarres, les blessures, les tirs par période, les arrêts, les pièces de banc qui ont joué, et la ligne de
 * chaque patineur (sa glace, ses tirs, ses mises en échec, ses blocs). Ni chaque lancer ni chaque coup : la feuille complète
 * pèse 30 Ko, celle-ci moins de 2. Chaque joueur y est son numéro dans `R.cles` (la table des clés de la run). Elle se
 * rouvre de Mon club et de la cédule (`matchPasse`), et le journal se relit d'elle.
 *
 * LE DERNIER MATCH GARDE SA FEUILLE AU COMPLET (`R.journal`, une seule entrée ; JP, 25 nov. 2026 : le direct et le sommaire
 * reviennent ; une trentaine de kilo-octets) : le résultat en fait le sommaire en quatre vues, et quitter pendant le direct
 * y revient. Chaque joueur y devient sa clé, marquée `m` s'il est des tiens ce jour-là : un joueur signé depuis chez le club
 * affronté n'était pas le tien ce soir-là.
 */
const GARDES = 30;
const COTES = ['A', 'B'], autreCote = c => (c === 'A' ? 'B' : 'A');
/* Le numéro d'un joueur dans la table des clés de la run (−1 : personne). */
function numeroDe(S, p) {
  if (!p) return -1;
  const R = S.R, k = getPlayerKey(p);
  R.cles = R.cles || [];
  if (!S.numeros) S.numeros = new Map(R.cles.map((c, i) => [c, i]));
  if (!S.numeros.has(k)) { S.numeros.set(k, R.cles.length); R.cles.push(k); }
  return S.numeros.get(k);
}
/*
 * ARCHIVER un match du journal : sa tête et sa feuille de match (`b`). `avant` : les buts et les passes de chacun avant ce
 * match, pour dire « (12e) » après un marqueur ; on n'en garde que ceux qui ont un point ce soir. Une feuille relue d'une
 * run gardée avant le 26 nov. 2026 n'a ni tirs ni arrêts : elle s'archive `vieux`, pour le journal, et ne se rouvre pas.
 */
function archiver(S, e, avant = null) {
  const f = e.feuille, no = p => numeroDe(S, p), c01 = c => (c === 'A' ? 0 : 1), complet = !!f.tirs && !f.reduite;
  const cpt = complet ? compterFeuilles([f]) : new Map(), pointeurs = new Set(f.buts.flatMap(b => [b.marqueur, ...(b.passeurs || [])]).filter(Boolean));
  return { jour: e.jour, n: e.n, cote: e.cote, win: e.win, gf: e.gf, ga: e.ga, adv: e.adv ? { s: e.adv.season, t: e.adv.tag } : null, gardien: no(e.gardien),
    b: {
      ...(complet ? {} : { vieux: 1 }),
      a: COTES.map(c => ((f.alignes || {})[c] || []).map(no)),
      // Par patineur, dans l'ordre de `a` : sa glace en dixièmes de minute, ses tirs, ses mises en échec, ses blocs.
      c: COTES.map(c => ((f.alignes || {})[c] || []).flatMap(p => { const x = cpt.get(p) || {}; return [Math.round((((f.minutes || {})[c] || {})[getPlayerKey(p)] || 0) * 10), x.sh || 0, x.coups || 0, x.blocs || 0]; })),
      g: [no(f.gardienA), no(f.gardienB)],
      // Un but : son côté, son instant, le marqueur, les passeurs, le gardien, ses drapeaux (1 en avantage, 2 en désavantage, 4 aux tirs de barrage), qui était sur la glace pour et contre.
      b: f.buts.map(b => [c01(b.cote), b.instant, no(b.marqueur), (b.passeurs || []).map(no), no(b.gardien), (b.an ? 1 : 0) | (b.dn ? 2 : 0) | (b.fusillade ? 4 : 0), (b.pour || []).map(no), (b.contre || []).map(no)]),
      p: (f.punitions || []).map(x => [c01(x.cote), x.instant, no(x.joueur), x.minutes || 2, x.butAN ? 1 : 0]),
      x: (f.physique || []).filter(x => x.minutes).map(x => [x.type, c01(x.cote), x.instant ?? 0, no(x.joueur), no(x.cible), x.minutes, x.gagnant || 0]),
      i: (f.blessures || []).map(x => [c01(x.cote), x.instant, no(x.joueur), x.matchs, x.genre || 0]),
      s: complet ? [f.tirs.A, f.tirs.B, f.arrets.A || 0, f.arrets.B || 0] : [],
      v: [c01(f.vainqueur), (f.ot ? 1 : 0) | (f.fusillade ? 2 : 0) | (f.prolongation ? 4 : 0) | (f.otLongue ? 8 : 0), f.periodesOT || 0],
      k: (f.pieces || []).map(x => [c01(x.cote), x.k, x.cle, x.buts, x.contre, x.marche, x.n]),
      w: avant ? [...avant].filter(([p]) => pointeurs.has(p)).map(([p, x]) => [f.alignes.A.includes(p) || p === f.gardienA ? 0 : 1, no(p), x.g, x.a]) : [],
    } };
}
/*
 * RELIRE une feuille de match gardée : une entrée du journal, sa feuille réduite (`reduite`). Chaque joueur se relit de
 * SON côté de la feuille (le tien d'abord s'il est encore chez toi, sinon celui de sa saison) ; ce que la feuille ne garde
 * pas événement par événement, elle le porte compté (`comptes`, que `compterFeuilles` lit, js/sim.js).
 */
function relireLArchive(S, a, mien = null) {
  const R = S.R, x = a.b, AB = i => COTES[i];
  const miens = mien ? null : new Map(Object.values(S.roster).map(p => [getPlayerKey(p), p]));
  const leMien = mien || (k => miens.get(k) || S.trouver(k));
  const J = (cote, i) => (i >= 0 && R.cles[i] ? (cote === a.cote ? leMien : S.trouver)(R.cles[i]) : null);
  const alignes = { A: x.a[0].map(i => J('A', i)).filter(Boolean), B: x.a[1].map(i => J('B', i)).filter(Boolean) };
  const minutes = { A: {}, B: {} }, comptes = new Map();
  COTES.forEach((c, k) => x.a[k].forEach((i, j) => {
    const p = J(c, i);
    if (!p) return;
    const [tg, sh, coups, blocs] = x.c[k].slice(j * 4, j * 4 + 4);
    minutes[c][getPlayerKey(p)] = tg / 10;
    comptes.set(p, { sh, coups, blocs });
  }));
  const club = a.adv ? clubDe(S, a.adv) : null, gfA = a.cote === 'A' ? a.gf : a.ga, gfB = a.cote === 'A' ? a.ga : a.gf;
  const feuille = { reduite: true, ...(x.vieux ? { vieux: true } : {}), alignes, minutes, comptes, gfA, gfB,
    gardienA: J('A', x.g[0]), gardienB: J('B', x.g[1]),
    buts: x.b.map(([c, instant, m, pa, g, d, pour, contre]) => { const cote = AB(c); return { cote, instant, marqueur: J(cote, m), passeurs: pa.map(i => J(cote, i)).filter(Boolean), gardien: J(autreCote(cote), g), an: !!(d & 1), dn: !!(d & 2), ...(d & 4 ? { fusillade: true } : {}), ...(pour.length ? { pour: pour.map(i => J(cote, i)).filter(Boolean), contre: contre.map(i => J(autreCote(cote), i)).filter(Boolean) } : {}) }; }),
    punitions: x.p.map(([c, instant, j, minutes, butAN]) => ({ cote: AB(c), instant, joueur: J(AB(c), j), minutes, butAN: !!butAN })),
    // Une bagarre, une mêlée : `joueur` est celui du club A, `cible` celui du club B, quel que soit le côté noté (js/sim.js).
    physique: x.x.map(([type, c, instant, j, cible, minutes, gagnant]) => ({ type, cote: AB(c), instant, joueur: J('A', j), cible: J('B', cible), minutes, gagnant: gagnant || null })),
    blessures: x.i.map(([c, instant, j, matchs, genre]) => ({ cote: AB(c), instant, joueur: J(AB(c), j), matchs, genre: genre || null })),
    tirs: x.s.length ? { A: x.s[0], B: x.s[1] } : null, arrets: x.s.length ? { A: x.s[2], B: x.s[3] } : {},
    vainqueur: AB(x.v[0]), ot: !!(x.v[1] & 1), fusillade: !!(x.v[1] & 2), prolongation: !!(x.v[1] & 4), otLongue: !!(x.v[1] & 8), periodesOT: x.v[2],
    pieces: x.k.map(([c, k, cle, buts, contre, marche, n]) => ({ cote: AB(c), k, cle, nom: (PIECES[cle] || {}).nom, ico: (PIECES[cle] || {}).ico, buts, contre, marche, n })),
    avant: new Map(x.w.map(([c, i, g, pa]) => [J(AB(c), i), { g, a: pa, pts: g + pa }])) };
  return { jour: a.jour, n: a.n, cote: a.cote, win: a.win, gf: a.gf, ga: a.ga, adv: club ? club.team : null, gardien: J(a.cote, a.gardien), feuille };
}
/* Une run gardée avant le 26 nov. 2026 n'a pas d'archives : son journal (trente matchs, le dernier au complet) en devient. */
function archiverLeVieuxJournal(S, journal) {
  const R = S.R;
  R.archives = Array.from({ length: (R.matchs || []).length }, () => null);
  for (const e of journal) if (e.jour >= 0 && e.jour < R.archives.length) R.archives[e.jour] = archiver(S, e);
}
const estUnJoueur = x => typeof x.n === 'string' && typeof x.p === 'string';
function garderLaFeuille(x, miens) {
  if (Array.isArray(x)) return x.map(y => garderLaFeuille(y, miens));
  if (!x || typeof x !== 'object') return x;
  if (estUnJoueur(x)) return miens.has(x) ? { $: getPlayerKey(x), m: 1 } : { $: getPlayerKey(x) };
  // Les deux clubs que le moteur accroche à sa feuille ne se gardent pas : la run les connaît.
  return Object.fromEntries(Object.entries(x).filter(([, v]) => !(v && v.roster)).map(([k, v]) => [k, garderLaFeuille(v, miens)]));
}
function relireLaFeuille(x, mien, autre) {
  if (Array.isArray(x)) return x.map(y => relireLaFeuille(y, mien, autre));
  if (!x || typeof x !== 'object') return x;
  if (typeof x.$ === 'string') return (x.m ? mien : autre)(x.$);
  return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, relireLaFeuille(v, mien, autre)]));
}
/* Le dernier match du journal, tel que la sauvegarde le garde : sa tête, et sa feuille au complet (`F`). */
function resumer(e, miens) {
  return { jour: e.jour, n: e.n, cote: e.cote, win: e.win, gf: e.gf, ga: e.ga, adv: e.adv ? { s: e.adv.season, t: e.adv.tag } : null, gardien: e.gardien ? getPlayerKey(e.gardien) : null, F: garderLaFeuille(e.feuille, miens) };
}
/* Une entrée du journal gardé : sa feuille complète (`F`), ou, d'une run gardée avant les archives, sa feuille résumée (`f`). */
function relire(e, mien, autre, club) {
  const f = e.f, c = e.adv ? club(e.adv) : null;
  const tete = { jour: e.jour, n: e.n, cote: e.cote, win: e.win, gf: e.gf, ga: e.ga, adv: c ? c.team : null, gardien: mien(e.gardien) };
  if (e.F) return { ...tete, feuille: relireLaFeuille(e.F, mien, autre) };
  // Chaque joueur se relit de SON côté de la feuille : un joueur signé depuis chez le club affronté n'était pas le tien ce soir-là.
  const de = cote => (cote === e.cote ? mien : autre), contre = cote => (cote === e.cote ? autre : mien);
  return { ...tete,
    feuille: { buts: f.buts.map(b => ({ ...b, marqueur: de(b.cote)(b.marqueur), passeurs: b.passeurs.map(de(b.cote)), gardien: contre(b.cote)(b.gardien) })),
      punitions: f.punitions.map(x => ({ ...x, joueur: de(x.cote)(x.joueur) })), physique: f.physique.map(x => ({ ...x, joueur: de(x.cote)(x.joueur), cible: contre(x.cote)(x.cible) })),
      pieces: f.pieces, alignes: { A: f.alignes.A.map(de('A')), B: f.alignes.B.map(de('B')) }, gardienA: de('A')(f.gardienA), gardienB: de('B')(f.gardienB),
      // Les lancers d'une run gardée avant le 25 nov. 2026 (son dernier match seulement : qui gardait).
      lancers: (f.lancers || []).map(([cote, g]) => ({ cote, gardien: contre(cote)(g) })) } };
}
/* Le sigle de ton club à l'écran (le code « YOU » ne sert qu'aux couleurs et au logo). */
export const SIGLE_DU_CLUB = 'TOI';
/* Ton club, rebâti de l'effectif : la même infirmerie, le même journal, ton coach et son banc, sa fiche au classement. */
function rebatir(S) {
  const R = S.R, avant = S.toi;
  const toi = createTeam('Ton club', 'YOU', S.roster, { isPlayer: true });
  toi.sansParClub = true;   // pas dans le Rogue (`PART_DU_CLUB`, js/sim.js)
  toi.courbe = true;
  toi.luck = 0;
  toi.perso = { cle: R.coach.cle, banc: R.banc.slice(), maitrise: R.coach.maitrise || 1, ...(R.coach.n ? { chef: R.coach } : {}) };
  toi.comptes = () => signesDe(S);
  toi.injured = avant ? avant.injured : S.blesses;
  toi.journal = S.journal;
  // Ce qu'une histoire a posé (js/greffes.js `appliquerChoix`) suit le club : ses effets sur un joueur, ses absents, ses paris.
  for (const k of ['effetsCibles', 'paris', 'suivis', 'retours', 'injuriesLog']) toi[k] = (avant && avant[k]) || (k === 'effetsCibles' ? S.effets : k === 'injuriesLog' ? S.blessures || [] : []);
  toi.absents = (avant && avant.absents) || S.absents;
  toi._filetMatch = (avant && avant._filetMatch) || 'partant';
  // Le club compte ses matchs comme la run : les effets d'une histoire, le registre des blessures, les sonnés s'y datent.
  toi.jourCourant = toi.games = R.matchs.length;
  toi.effets = R.sonnes > 0 ? [{ debut: 0, fin: R.matchs.length + R.sonnes, source: 'miniboss', nom: SONNE.nom, ico: SONNE.ico, finition: SONNE.finition }] : [];
  S.toi = toi;
  if (S.equipes) { S.equipes[0] = toi; poserLesFiches(S); }
  return toi;
}

/* ---------- le banc ---------- */
/*
 * TES SIGNÉS (JP, 14 nov. 2026 : « seulement tes signés ») : les vingt-trois de ton effectif, repêchés ou signés par une
 * porte ou une pochette, où qu'ils soient (habillés, en civil, blessés). Un prêt du ballottage n'en est pas.
 */
export const signesDe = effectifDe;
/* TON BANC, COMPTÉ : chaque pièce, son compte chez tes signés, sa marche, son multiplicateur (js/pieces.js `bancDuMatch`). `joueurs` : un autre effectif (l'échange qu'on regarde). */
export const tonBanc = (S, joueurs = signesDe(S)) => bancDuMatch(S.toi.perso, joueurs);
/* Une pièce gagnée ou choisie entre sur le banc ; plein, `sort` part. */
export function prendreLaPiece(S, cle, sort = null) {
  const R = S.R;
  if (!PIECES[cle] || (R.banc.length >= CASES_DU_BANC && !R.banc.includes(sort))) return false;
  R.banc = poserLaPiece(R.banc, cle, sort);
  rebatir(S); figer(S);
  return true;
}
/* La pièce offerte (un rival battu, une élite gagnée) est prise ou passée. */
export function pieceReglee(S) {
  const R = S.R;
  R.apres = { ...R.apres, offertes: [] };
  return continuer(S);
}

/* ---------- le repêchage de 23 (docs/refonte-v30-2.md § 3.1) ---------- */
const compositionDe = S => { const n = { F: 0, D: 0, G: 0 }; for (const p of Object.values(S.roster)) if (p) n[groupeDe(p)]++; return n; };
/* Un joueur de ce groupe peut-il encore entrer ? Son groupe a de la place, et les tours qui restent suffisent aux minimums des autres. */
function groupeOuvert(S, g) {
  const n = compositionDe(S), total = n.F + n.D + n.G;
  if (n[g] >= COMPOSITION[g][1]) return false;
  n[g]++;
  return Object.keys(COMPOSITION).reduce((a, k) => a + Math.max(0, COMPOSITION[k][0] - n[k]), 0) <= EFFECTIF - total - 1;
}
/* Ce qu'un tour peut dépenser : ce qui reste sous le plafond moins l'espace gardé, moins le plancher de chaque case encore à remplir. */
/*
 * LA COULEUR DU RANG au résultat : vert s'il monte ; rouge s'il descend après une défaite ; neutre autrement — après une victoire, un
 * rang qui glisse vient des autres soirs (les clubs à égalité, ceux qui ont joué plus), pas de ton match. Sans rang d'hier (le premier
 * match : tous à égalité), rien.
 */
export const tonDuRang = (rang, gagne) => (!rang || rang[0] == null ? '' : rang[1] < rang[0] ? 'vert' : rang[1] > rang[0] && !gagne ? 'rouge' : '');
export function budgetDuTour(S) {
  const R = S.R, reste = R.plafond - RUN.ESPACE - controleDe(R).retenue - masseDe(S);
  return reste - RUN.REPECHAGE.PLANCHER * (EFFECTIF - R.rep.tour - 1);
}
/*
 * CHACUN À SA POSITION (JP, 13 déc. 2026 : *la pige initiale devrait toujours donner exactement des joueurs aux bonnes
 * positions, pas de hors position (mauvais niveau de trio ok)*). Un joueur n'entre au départ (imposé du cartable ou repêché)
 * que si tes dix-huit cases de patineur habillé peuvent encore toutes avoir un titulaire à sa position (aucune pénalité de
 * position, `getPositionPenalty` ; une position secondaire compte) : les cases sans titulaire possible, et les gardiens qui
 * manquent, ne dépassent jamais les tours qui restent. Le trio où il joue, lui, reste libre.
 */
const CASES_DE_PATINEUR = CASES.filter(s => !s.scratch && s.group !== 'G');
/* Le plus grand nombre de cases d'habillé tenues chacune par un patineur à sa position (un couplage), et qui tient quoi. */
function titulaires(joueurs) {
  const peut = CASES_DE_PATINEUR.map(s => joueurs.map((p, k) => (fits(p, s) && !getPositionPenalty(p, s) ? k : -1)).filter(k => k >= 0)), tenue = new Array(joueurs.length).fill(-1);
  const prendre = (i, vus) => { for (const k of peut[i]) { if (vus[k]) continue; vus[k] = 1; if (tenue[k] < 0 || prendre(tenue[k], vus)) { tenue[k] = i; return true; } } return false; };
  let n = 0;
  for (let i = 0; i < CASES_DE_PATINEUR.length; i++) if (prendre(i, new Array(joueurs.length).fill(0))) n++;
  return { n, tenue };
}
function positionOuverte(S, p) {
  const tous = [...effectifDe(S), p], reste = EFFECTIF - tous.length, { tenue } = titulaires(tous.filter(x => x.p !== 'G'));
  // Ce qui manque encore à chaque groupe pour tenir ses cases et son minimum : jamais plus que ce que ce groupe peut encore recevoir, ni, au total, que les tours qui restent.
  const manque = g => { const n = tous.filter(x => groupeDe(x) === g).length, cases = g === 'G' ? COMPOSITION.G[0] : CASES_DE_PATINEUR.filter(s => s.group === g).length;
    const tenues = g === 'G' ? Math.min(n, cases) : tenue.filter(i => i >= 0 && CASES_DE_PATINEUR[i].group === g).length;
    const besoin = Math.max(cases - tenues, COMPOSITION[g][0] - n, 0);
    return besoin <= COMPOSITION[g][1] - n ? besoin : Infinity; };
  return manque('F') + manque('D') + manque('G') <= reste;
}
/*
 * L'alignement du départ, chacun à sa position. Il part des meilleurs trios (`trioAuMieux`, qui tolère un hors-position) :
 * chaque habillé hors position change de case avec celui, habillé ou en civil, qui règle les deux — l'échange qui laisse le
 * club le plus fort (`teamStrength`). `repecher` refait ensuite les meilleurs trios sans sortir personne de sa position.
 */
function rangerAuxPositions(S) {
  const r = S.roster, mal = s => r[s.i] && getPositionPenalty(r[s.i], s) > 0, force = () => { const t = teamStrength(S.toi, r); return t.att + t.def; };
  const patineurs = CASES.filter(s => s.group !== 'G' && (!r[s.i] || r[s.i].p !== 'G'));
  for (let tour = 0; tour < CASES_DE_PATINEUR.length; tour++) {
    const fautifs = CASES_DE_PATINEUR.filter(mal);
    if (!fautifs.length) return true;
    let mieux = null;
    for (const s of fautifs) for (const t of patineurs) {
      const p = r[s.i], q = r[t.i];
      if (t === s || !q || !fits(q, s) || !fits(p, t) || getPositionPenalty(q, s) || (!t.scratch && getPositionPenalty(p, t))) continue;
      r[s.i] = q; r[t.i] = p;
      const v = force();
      r[s.i] = p; r[t.i] = q;
      if (!mieux || v > mieux.v) mieux = { s, t, v };
    }
    if (!mieux) break;
    [r[mieux.s.i], r[mieux.t.i]] = [r[mieux.t.i], r[mieux.s.i]];
  }
  return CASES_DE_PATINEUR.every(s => r[s.i] && !mal(s)) || rangerParLeCouplage(S);
}
/*
 * Le secours, quand un échange de deux cases ne suffit pas. Qui s'habille : les meilleurs d'abord, chacun tant que ceux déjà
 * pris et lui gardent tous une case à leur position (le glouton d'un couplage rend les dix-huit qui valent le plus). Le
 * couplage les place, les autres vont en civil.
 */
function rangerParLeCouplage(S) {
  const tous = effectifDe(S), val = p => getHiddenRatings(p).v, pris = [];
  for (const p of tous.filter(x => x.p !== 'G').sort((a, b) => val(b) - val(a) || (getPlayerKey(a) < getPlayerKey(b) ? -1 : 1))) if (titulaires([...pris, p]).n > pris.length) pris.push(p);
  if (pris.length < CASES_DE_PATINEUR.length) return false;
  const { tenue } = titulaires(pris), civils = CASES.filter(x => x.scratch), assis = new Set(pris);
  for (const x of CASES) if (x.group !== 'G') S.roster[x.i] = null;
  for (const x of CASES) if (S.roster[x.i]) assis.add(S.roster[x.i]);
  pris.forEach((p, k) => { S.roster[CASES_DE_PATINEUR[tenue[k]].i] = p; });
  // En civil : le gardien de trop d'abord (une seule case le prend), puis les patineurs.
  for (const p of tous.filter(x => !assis.has(x)).sort((a, b) => (b.p === 'G') - (a.p === 'G'))) { const x = civils.find(y => !S.roster[y.i] && fits(p, y)); if (x) S.roster[x.i] = p; }
  return true;
}
const offrable = (S, p, vus) => !vus.has(getPersonKey(p)) && groupeOuvert(S, groupeDe(p)) && positionOuverte(S, p);
/* La roulette : un vestiaire de la bande où au moins un joueur s'offre et tient ; sinon, le secours (les moins chers de la bande). */
function tirerLeVestiaire(S) {
  const R = S.R, rep = R.rep, bande = dansLaBande(S.clubs, RUN.REPECHAGE.BANDE), vus = new Set(R.vus), max = budgetDuTour(S);
  rep.club = null; rep.secours = false;
  for (let essai = 0; essai < 40 && !rep.club; essai++) {
    const c = pigeDans(bande, R.graine, 'roulette', rep.tour, rep.k, essai);
    if (c.pool.some(p => offrable(S, p, vus) && prixDe(S, p) <= max)) rep.club = { s: c.s, t: c.t };
  }
  if (!rep.club) rep.secours = true;
}
/*
 * LE VESTIAIRE DU TOUR : ses joueurs qui peuvent encore entrer (jamais deux fois la même personne, un groupe plein ne
 * s'offre plus), les plus forts d'abord ; `tient` dit qui passe sous le budget du tour. Le secours : les douze moins chers
 * de la bande qui peuvent entrer — le repêchage ne se coince jamais.
 */
export function vestiaireDuRepechage(S) {
  const R = S.R, rep = R.rep, vus = new Set(R.vus), max = budgetDuTour(S);
  if (rep.secours) {
    const tous = dansLaBande(S.clubs, RUN.REPECHAGE.BANDE).flatMap(c => c.pool).filter(p => offrable(S, p, vus));
    return tous.sort((a, b) => prixDe(S, a) - prixDe(S, b) || v(b) - v(a) || (getPlayerKey(a) < getPlayerKey(b) ? -1 : 1)).slice(0, 12).map(p => ({ p, tient: true }));
  }
  return clubDe(S, rep.club).pool.filter(p => offrable(S, p, vus)).sort((a, b) => v(b) - v(a)).map(p => ({ p, tient: prixDe(S, p) <= max }));
}
/* Un joueur entre : dans la première case libre qui lui convient ; la même personne ne s'offrira plus. */
function asseoir(S, p) {
  const libre = CASES.find(s => !S.roster[s.i] && fits(p, s)) || CASES.find(s => !S.roster[s.i]);
  S.roster[libre.i] = copie(p);
  S.R.vus.push(getPersonKey(p));
}
/* Repêcher : il entre dans la première case libre qui lui convient ; au vingt-troisième, l'alignement se range et la saison s'ouvre. */
export function repecher(S, p) {
  const R = S.R, x = vestiaireDuRepechage(S).find(y => y.p === p);
  if (R.phase !== 'repechage' || !x || !x.tient) return false;
  asseoir(S, p);
  R.rep.tour++; R.rep.k = 0;
  if (R.rep.tour < EFFECTIF) { rebatir(S); tirerLeVestiaire(S); figer(S); return true; }
  const range = trioAuMieux(effectifDe(S), { parClub: false });
  for (const s of CASES) S.roster[s.i] = range[s.i] || null;
  if (rangerAuxPositions(S)) { const mieux = trioAuMieuxASaPosition(S.roster); for (const s of CASES) S.roster[s.i] = mieux[s.i] || null; }
  R.rep = null;
  rebatir(S);
  ouvrirLaLigue(S);
  ouvrirLeQuart(S, 0);
  figer(S);
  return true;
}
/* Un autre vestiaire, le même tour : `RELANCES` pour tout le repêchage. */
export function relancerLaRoulette(S) {
  const rep = S.R.rep;
  if (!rep || rep.relances <= 0 || rep.secours) return false;
  rep.relances--; rep.k++;
  tirerLeVestiaire(S);
  figer(S);
  return true;
}

/* ---------- la ligue (docs/refonte-v30-2.md § 3.2) ---------- */
/* Trente et un clubs, un par franchise, tirés de la bande de la ligue ; la cédule, la même que celle du 82-0 ; les fiches à zéro. */
function ouvrirLaLigue(S) {
  const R = S.R, bande = dansLaBande(S.clubs, RUN.LIGUE.BANDE), pris = new Set(), clubs = [];
  // Aucun club-saison d'où vient un de tes joueurs (ton cartable, tes tours dans toute la ligue) : il jouerait contre lui-même, compté deux fois.
  const chezToi = new Set(effectifDe(S).map(p => getPlayerKey(p).split('_').slice(0, 2).join(':')));
  for (let k = 0; clubs.length < RUN.LIGUE.CLUBS && k < 4000; k++) {
    const c = pigeDans(bande, R.graine, 'ligue', k);
    if (pris.has(c.t) || chezToi.has(`${c.s}:${c.t}`)) continue;
    pris.add(c.t); clubs.push({ s: c.s, t: c.t });
  }
  R.ligue = { v: 2, clubs, fiches: Array.from({ length: clubs.length + 1 }, () => [0, 0, 0, 0, 0]), jour: 0, pts: {}, gardiens: {} };
  poserLaLigue(S);
}
/*
 * CE QUI NE SE GARDE PAS, relu de la graine : les clubs (`S.ligue`), les équipes dans l'ordre des fiches (`S.equipes`, toi
 * d'abord), la cédule en indices (`S.cedule[jour]` : [{ a, b }], `a` chez lui), les jours de chacun (`S.jours[i]`).
 */
function poserLaLigue(S) {
  const R = S.R;
  S.ligue = R.ligue.clubs.map(x => clubDe(S, x));
  S.equipes = [S.toi, ...S.ligue.map(c => c.team)];
  const idx = S.equipes.map((_, i) => ({ i }));
  S.cedule = ceduleDe(idx, RUN.LIGUE.MATCHS, `run:${R.graine}`).map(jour => jour.map(m => ({ a: m.A.i, b: m.B.i })));
  for (const x of R.destin || []) deplacer(S.cedule, x);
  poserLesJours(S);
  S.styles = new Map();
  poserLesFiches(S);
}
const poserLesJours = S => { S.jours = S.equipes.map(() => []); S.cedule.forEach((jour, d) => { for (const m of jour) { S.jours[m.a].push(d); S.jours[m.b].push(d); } }); };
/*
 * LE DESTIN, PETIT (V35, mécanique neuve 12 ; JP, 12 déc. 2026 : *Bâtir le destin, petit*) : le maître du jeu, jamais nommé,
 * pige une petite chance chaque matin (`DESTIN.CHANCE`, au plus `PAR_QUART` tuile par quart, en bêta), et sa tuile s'annonce
 * aux nouvelles de Ce soir par une voix qui existe. Ses trois premières tuiles déplacent ton match dans la cédule, et tout ce
 * qu'elles causent se recompte : la cédule de la run se relit de la graine, puis de `R.destin`. Un match déplacé garde sa
 * place avant ton match suivant ; sinon il change de place avec lui, jamais avec un gros match, jamais d'un quart à l'autre.
 */
export const DESTIN = {
  CHANCE: 0.015, PAR_QUART: 1, SEMAINE: 7,   // 0,05 avant le 12 déc. 2026 : 2,5 tuiles par run, dont 56 % d'inondations
  TUILES: {
    tempete: { nom: 'La tempête', ico: '🌨', voix: 'Le responsable des voyages', texte: c => `La tempête ferme les routes : ton match contre ${c} est reporté, rejoué plus tard en dos-à-dos.` },
    panne: { nom: 'La panne du Garden', ico: '🔦', voix: 'La ligue', texte: c => `Le courant saute à ton aréna : ton match contre ${c} est reporté, et rejoué chez eux.` },
    inonde: { nom: 'L\'aréna inondé', ico: '🛶', voix: 'La ligue', texte: () => 'Ton aréna est inondé : tes matchs à domicile de la semaine se jouent chez l\'adversaire.' },
  },
};
/* Une tuile du destin posée sur la cédule : le match `{0, i}` du jour `d` passe au jour `v` (chez eux pour la panne) ; l'inondation retourne tes matchs à domicile des jours `d` à `f`. */
function deplacer(cedule, x) {
  if (x.cle === 'inonde') {
    for (let d = x.d; d < x.f && d < cedule.length; d++) for (const m of cedule[d]) if (m.a === 0) { m.a = m.b; m.b = 0; }
    return;
  }
  const j = cedule[x.d].findIndex(m => (m.a === 0 && m.b === x.i) || (m.b === 0 && m.a === x.i));
  if (j < 0) return;
  const [m] = cedule[x.d].splice(j, 1);
  cedule[x.v].push(x.cle === 'panne' ? { a: x.i, b: 0 } : m);
}
/* La tuile que le destin pige ce matin pour ton match `k`, si sa chance tombe et qu'une tuile s'y pose : { cle, k, i, s, t, d, v|f }. */
function tuileDuDestin(S, k) {
  const R = S.R, Q = R.quart;
  if (!R.cartes || R.series || !Q || k >= RUN.LIGUE.MATCHS - 1 || hache(R.graine, 'destin', k) >= DESTIN.CHANCE) return null;
  if ((R.destin || []).filter(x => x.q === Q.n).length >= DESTIN.PAR_QUART) return null;
  const m = matchNo(S, k), c = clubNo(S, m.i), J = S.jours[0];
  const tuiles = Object.keys(DESTIN.TUILES).sort((a, b) => hache(R.graine, 'tuile', k, a) - hache(R.graine, 'tuile', k, b));
  for (const cle of tuiles) {
    const x = { cle, k, q: Q.n, i: m.i, s: c.s, t: c.t, d: m.jour };
    if (cle === 'inonde') {
      x.f = m.jour + DESTIN.SEMAINE;
      if (S.cedule.slice(m.jour, x.f).some(jour => jour.some(y => y.a === 0))) return x;
      continue;
    }
    if (cle === 'panne' && m.visiteur) continue;
    // Reporté à un jour où ni toi ni eux ne jouez : avant ton match suivant, il garde sa place ; après lui (le lendemain), il
    // change de place avec lui, s'ils sont du même quart et deux soirs ordinaires. La tempête le veut en dos-à-dos.
    const libre = v => v > m.jour && v < S.cedule.length && !J.includes(v) && !S.jours[m.i].includes(v);
    const avant = cle === 'tempete' ? [J[k + 1] - 1] : Array.from({ length: Math.max(0, J[k + 1] - m.jour - 1) }, (_, n) => J[k + 1] - 1 - n);
    const v = [...avant, ...(k + 1 < Q.fin && !Q.gros[k] && !Q.gros[k + 1] ? [J[k + 1] + 1] : [])].find(libre);
    if (v != null) return { ...x, v };
  }
  return null;
}
/* La tuile de ce matin, s'il y en a une : posée sur la cédule, gardée dans la run. */
function pigerLeDestin(S) {
  const R = S.R, x = tuileDuDestin(S, R.matchs.length);
  if (!x) return;
  // Un match reporté après ton suivant change de place avec lui : un soir posé d'avance suit son adversaire.
  const k = x.k, e = R.quart.encercles;
  if (e && x.v > S.jours[0][k + 1]) R.quart.encercles = e.map(j => (j === k ? k + 1 : j === k + 1 ? k : j)).sort((a, b) => a - b);
  R.destin = [...(R.destin || []), x];
  deplacer(S.cedule, x);
  poserLesJours(S);
}
/* La tuile que le destin a pigée ce matin (les nouvelles la disent), ou rien. */
export const destinDuJour = S => (S.R.destin || []).find(x => x.k === S.R.matchs.length) || null;
/* La fiche de chacun sur son équipe (W, L, OTL, GF, GA, PTS) : ce que les faits d'une histoire et le jeu d'un club lisent. */
function poserLesFiches(S) {
  S.R.ligue.fiches.forEach(([w, l, o, gf, ga], i) => { if (S.equipes[i]) Object.assign(S.equipes[i], { W: w, L: l, OTL: o, GF: gf, GA: ga, PTS: pointsDe(S.R.ligue.fiches[i], S.R) }); });
}
/* Les points d'une fiche dans la règle de la run ; `f[CLUB.VP]`, ses victoires en prolongation (absent d'une run d'avant : 0). */
export const pointsDe = (f, R) => { const [v, vp, dp] = regleDeSaison(R).points, x = f[CLUB.VP] || 0; return v * (f[0] - x) + vp * x + dp * f[2]; };
const cleDuTri = (f, R) => (regleDeSaison(R).tri === 'pourcentage' ? pointsDe(f, R) / Math.max(1, f[0] + f[1] + f[2]) : pointsDe(f, R));
/* LE CLASSEMENT : les indices des clubs (0, c'est toi), le premier d'abord — les points, les victoires, l'écart de buts, les buts. */
export function classement(S) {
  const F = S.R.ligue.fiches;
  const R = S.R;
  return F.map((_, i) => i).sort((a, b) => cleDuTri(F[b], R) - cleDuTri(F[a], R) || F[b][0] - F[a][0] || (F[b][3] - F[b][4]) - (F[a][3] - F[a][4]) || F[b][3] - F[a][3] || a - b);
}
export const rangDe = (S, i = 0) => classement(S).indexOf(i) + 1;
/* Le club d'un indice ({ s, t, pool, force, team }) ; 0, c'est toi : null. */
export const clubNo = (S, i) => (i > 0 ? S.ligue[i - 1] : null);
/* Ton rang de force parmi les trente-deux, sans les éditions ni le banc (1, le plus fort) : ce que le proprio lit. */
function rangDeForce(S) {
  const f = forceDe(S);
  return 1 + S.ligue.filter(c => c.force > f).length;
}
/* La hauteur d'un adversaire, de 0 (le dernier) à 1 (le premier) : au classement dès que la ligue a joué, à la force avant. */
function hauteurDe(S, i) {
  const n = S.R.ligue.fiches.length;
  if (S.R.ligue.jour >= 20) return 1 - (rangDe(S, i) - 1) / (n - 1);
  const c = clubNo(S, i);
  return S.ligue.filter(x => x.force <= c.force).length / S.ligue.length;
}
const jouaitHier = (S, i, jour) => S.jours[i].includes(jour - 1);
/*
 * UN CLUB DE LA LIGUE ARRIVE SAIN, À JAMBES ORDINAIRES, à chaque match (11 nov. 2026 : une run ne dépend pas des autres ;
 * ses joueurs sont ceux de leur saison, partagés par toutes les runs d'une session) : tout se remet à zéro, puis ses
 * habillés prennent les jambes d'un matin ordinaire (`ENERGIE_REF`), moins `USURE_DOS_A_DOS` s'il a joué la veille. Son
 * gardien tourne au nombre de ses matchs joués, comme le moteur le fait.
 */
/*
 * LEUR FILET (JP, 7 déc. 2026 : *corriger*) : en saison, la rotation du club, chacun à sa vraie part des départs
 * (`pickGoalie`, js/sim.js) ; en séries, leur numéro un garde chaque match (leur compte de matchs n'y bouge plus : la
 * rotation y enverrait le même gardien toute la série, parfois l'auxiliaire).
 */
const poserLeurFilet = (t, serie) => { t._filetMatch = serie ? 'partant' : null; return t; };
function preparer(S, i, jour) {
  const t = S.equipes[i], e = ENERGIE_REF - (jouaitHier(S, i, jour) ? RUN.LIGUE.USURE_DOS_A_DOS : 0), F = S.R.ligue.fiches[i];
  const M = (S.R.ligue.recents || [])[i] || [], pool = S.ligue[i - 1].pool;
  for (const s of SLOTS) {
    const p = t.roster[s.i];
    if (!p) continue;
    remettreAZero(p); p.energie = e;
    // Sa lancée ou son doute (JP, 4 déc. 2026 : *des deux côtés*) : ses buts aux dix derniers matchs que la ligue garde de son club.
    if (!s.scratch && p.p !== 'G' && M.length) { const k = pool.indexOf(p); p._recents = M.map(m => m.filter(x => x === k).length); }
  }
  if (t.injured) t.injured.clear();
  t.games = F[0] + F[1] + F[2];
  poserLeurFilet(t, jour < 0);
  t._jours = jouaitHier(S, i, jour) ? [0, 1] : [1];
  return t;
}
/*
 * LA LANCÉE ET LE DOUTE, DES DEUX CÔTÉS (JP, 4 déc. 2026 ; `LANCEE`, `lanceeDe`, js/sim.js : un joueur qui vient de marquer
 * beaucoup finit mieux, un vrai marqueur sans but depuis dix matchs finit moins bien). Le moteur les lit dans `p._recents`,
 * ses buts match par match. Tes joueurs gardent les leurs (`jouerLeMatch`, `figer`). Un club de la ligue arrive remis à
 * zéro : la run garde donc les marqueurs de ses `RECENTS` derniers matchs (`R.ligue.recents[i]` : par match, l'indice dans
 * son vestiaire de chaque marqueur) et les lui rend à chaque match (`preparer`). SES MATCHS CONTRE TOI Y ENTRENT (JP,
 * 5 déc. 2026 : *ça doit compter*) : les dés des autres ne bougent pas, mais un club que tu as tenu à zéro doute pour vrai
 * à son match d'après. Ton match se joue avant ceux que la ligue rattrape ce soir-là : il entre le premier dans la liste.
 */
const RECENTS = 10;
function noterLesButs(S, i, f, cote) {
  const L = S.R.ligue, pool = S.ligue[i - 1].pool;
  if (!L.recents) L.recents = [];
  const M = L.recents[i] || (L.recents[i] = []);
  M.push((f.buts || []).filter(b => b.cote === cote && !b.fusillade && b.marqueur).map(b => pool.indexOf(b.marqueur)));
  if (M.length > RECENTS) M.shift();
}
/* Le pointage d'une feuille, sans le but des tirs de barrage (personne ne l'a marqué). */
const butsDe = (f, cote) => (f.buts || []).filter(b => b.cote === cote && !b.fusillade).length;
/*
 * COMPTER UN MATCH À LA LIGUE (`a` jouait chez lui : le côté A de la feuille) : le classement, et ce que la ligue garde de
 * chacun (JP, 25 nov. 2026 : *la ligue*, détaillée), lu par le compte du moteur. La fiche d'un club → `CLUB` : ses victoires,
 * défaites, défaites en prolongation, buts pour et contre, puis ses tirs pour et contre, ses buts et ses occasions en
 * avantage, ceux qu'il accorde et ses occasions en désavantage, ses minutes de punition. Un patineur d'un autre club
 * (`ligue.pts`) → `LIGUEUR` : ses buts, passes, matchs, tirs, son +/−, ses minutes de punition ; un de leurs gardiens
 * (`ligue.gardiens`) → `STATS_G` jusqu'aux blanchissages.
 * TES JOUEURS N'Y SONT PAS : ce qu'ils font chez toi a une seule maison, `R.stats`. Un joueur signé depuis un club de la
 * ligue y joue encore sous la même clé (les clubs arrivent tels que leur saison les a faits) : compter le tien avec lui
 * gonflait sa ligne. Une run gardée avant ce jour-là les avait mêlés : `separerDesTiens` les démêle une fois.
 */
export const CLUB = { V: 0, P: 1, DP: 2, BP: 3, BC: 4, TP: 5, TC: 6, BAN: 7, OAN: 8, BDN: 9, ODN: 10, PUN: 11, VP: 12 };
export const LIGUEUR = { B: 0, A: 1, PJ: 2, T: 3, PM: 4, PUN: 5 };
function compterAuClassement(S, a, b, r, f) {
  const L = S.R.ligue, F = L.fiches, gagneA = r.gfA > r.gfB, C = compterFeuilles([f]);
  const [w, l] = gagneA ? [a, b] : [b, a];
  F[w][0]++; if (r.ot) { F[l][2]++; F[w][CLUB.VP] = (F[w][CLUB.VP] || 0) + 1; } else F[l][1]++;
  // Les dix derniers de chacun (3 déc. 2026 : la forme, à la feuille du soir) : V, D, ou P pour une défaite en prolongation.
  L.dix = L.dix || [];
  for (const [i, x] of [[w, 'V'], [l, r.ot ? 'P' : 'D']]) L.dix[i] = ((L.dix[i] || '') + x).slice(-10);
  const ga = butsDe(f, 'A'), gb = butsDe(f, 'B');
  F[a][3] += ga; F[a][4] += gb; F[b][3] += gb; F[b][4] += ga;
  L.gardiens = L.gardiens || {};
  for (const [cote, i] of [['A', a], ['B', b]]) {
    const autre = cote === 'A' ? 'B' : 'A', plus = (k, v) => { F[i][k] = (F[i][k] || 0) + v; }, an = x => (f.buts || []).filter(y => y.cote === x && y.an).length, occ = x => (f.punitions || []).filter(y => y.cote !== x).length;
    plus(CLUB.TP, tirsTotal(f, cote)); plus(CLUB.TC, tirsTotal(f, autre)); plus(CLUB.BAN, an(cote)); plus(CLUB.OAN, occ(cote)); plus(CLUB.BDN, an(autre)); plus(CLUB.ODN, occ(autre));
    for (const p of (f.alignes || {})[cote] || []) plus(CLUB.PUN, C.get(p).pim);
    if (i === 0) continue;
    compterLesPointeurs(L.pts, f, cote);
    for (const p of (f.alignes || {})[cote] || []) { const c = C.get(p), x = ligneDeStats(L.pts, p, 6); x[LIGUEUR.PJ] += c.gp; x[LIGUEUR.T] += c.sh; x[LIGUEUR.PM] += c.pm; x[LIGUEUR.PUN] += c.pim; }
    const g = cote === 'A' ? f.gardienA : f.gardienB;
    if (g) { const x = ligneDeStats(L.gardiens, g, 7); x[STATS_G.D]++; x[i === w ? STATS_G.V : r.ot ? STATS_G.DP : STATS_G.P]++; x[STATS_G.BC] += cote === 'A' ? gb : ga; x[STATS_G.TR] += tirsTotal(f, autre); x[STATS_G.BL] += C.get(g).bl; }
  }
}
/*
 * UNE RUN GARDÉE AVANT LE 25 NOV. 2026 comptait tes pointeurs à la ligue, sous la même clé que le joueur d'un club de la
 * ligue quand tu l'y avais signé. Une fois, à l'ouverture : tes buts et tes passes (`R.stats`, quatre chiffres alors) en
 * sortent ; ce qui reste est à l'autre.
 */
function separerDesTiens(R) {
  const L = R.ligue;
  if (!L || L.v >= 2) return;
  for (const [k, x] of Object.entries(R.stats || {})) { const l = L.pts[k]; if (l && x.length === 4) { l[0] = Math.max(0, l[0] - x[1]); l[1] = Math.max(0, l[1] - x[2]); } }
  L.v = 2;
}
/* Les pointeurs d'une feuille (ceux d'un côté, ou des deux), ajoutés à un compte (la clé du joueur → [buts, passes]) : celui de la ligue, celui de tes séries. */
function compterLesPointeurs(P, f, cote = null) {
  for (const x of f.buts || []) {
    if (x.fusillade || (cote && x.cote !== cote)) continue;
    for (const [p, k] of [[x.marqueur, 0], ...(x.passeurs || []).map(q => [q, 1])]) if (p) { const c = P[getPlayerKey(p)] = P[getPlayerKey(p)] || [0, 0]; c[k]++; }
  }
}
/*
 * LES AUTRES MATCHS DE LA LIGUE, jusqu'au jour `fin` compris : chacun sur ses propres dés (la graine, le jour, l'affiche).
 * Rien n'est joué d'avance : ils se jouent quand ton soir se conclut. Rend les pointages de ce jour-là.
 */
function jouerLaLigueJusqua(S, fin) {
  const R = S.R, L = R.ligue, soir = [];
  for (let d = L.jour; d <= fin && d < S.cedule.length; d++) {
    for (const m of S.cedule[d]) {
      if (m.a === 0 || m.b === 0) continue;
      const A = preparer(S, m.a, d), B = preparer(S, m.b, d), f = feuilleVierge();
      const r = avecHasardIsole(`ligue:${R.graine}:${d}:${m.a}-${m.b}`, () => playGame(A, B, 1, false, false, f, 0, true));
      compterAuClassement(S, m.a, m.b, r, f);
      noterLesButs(S, m.a, f, 'A'); noterLesButs(S, m.b, f, 'B');
      if (d === fin) soir.push({ a: m.a, b: m.b, gfA: r.gfA, gfB: r.gfB, ot: !!r.ot });
    }
  }
  L.jour = Math.max(L.jour, Math.min(fin + 1, S.cedule.length));
  poserLesFiches(S);
  return soir;
}
/* À qui est chaque joueur d'un autre club : sa clé → l'indice de son club. */
function clubsDesJoueurs(S) {
  const club = new Map();
  S.ligue.forEach((c, i) => { for (const p of c.pool) club.set(getPlayerKey(p), i + 1); });
  return club;
}
/*
 * LES MENEURS DE LA LIGUE : les patineurs des autres clubs (`ligue.pts`) et les tiens (`R.stats`), les `n` premiers selon
 * `valeur` (les points, sinon ce qu'on trie), puis les points, puis les buts. Rend [{ k, i, g, a, pj, t, pm, pun }], `i`
 * l'indice du club (0, c'est toi).
 */
export function meneursDe(S, n = 10, valeur = x => x.g + x.a) {
  const R = S.R, club = clubsDesJoueurs(S), s = (p, k) => (R.stats[getPlayerKey(p)] || [])[k] || 0;
  const eux = Object.entries(R.ligue.pts).filter(([k]) => club.has(k)).map(([k, [g = 0, a = 0, pj = 0, t = 0, pm = 0, pun = 0]]) => ({ k, i: club.get(k), g, a, pj, t, pm, pun }));
  const miens = effectifDe(S).filter(p => p.p !== 'G').map(p => ({ k: getPlayerKey(p), i: 0, g: s(p, STATS.B), a: s(p, STATS.A), pj: s(p, STATS.PJ), t: s(p, STATS.T), pm: s(p, STATS.PM), pun: s(p, STATS.PUN) }));
  return [...eux, ...miens].sort((x, y) => valeur(y) - valeur(x) || (y.g + y.a) - (x.g + x.a) || y.g - x.g || (x.k < y.k ? -1 : 1)).slice(0, n);
}
/* LES GARDIENS DE LA LIGUE, les tiens compris, qui ont pris au moins le quart des départs de leur club : [{ k, i, x }], `x` leur ligne `STATS_G`. */
export function gardiensDe(S) {
  const R = S.R, club = clubsDesJoueurs(S), F = R.ligue.fiches, mj = i => F[i][0] + F[i][1] + F[i][2];
  const eux = Object.entries(R.ligue.gardiens || {}).filter(([k]) => club.has(k)).map(([k, x]) => ({ k, i: club.get(k), x }));
  const miens = effectifDe(S).filter(p => p.p === 'G').map(p => ({ k: getPlayerKey(p), i: 0, x: Array.from({ length: 7 }, (_, j) => (R.stats[getPlayerKey(p)] || [])[j] || 0) }));
  return [...eux, ...miens].filter(g => g.x[STATS_G.D] > 0 && g.x[STATS_G.D] * 4 >= mj(g.i));
}

/* ---------- le quart : les objectifs du proprio, le rival, les gros matchs (§ 3.4) ---------- */
const debutDuQuart = n => RUN.QUARTS.slice(0, n).reduce((a, x) => a + x, 0);
/* Ton k-ième match de la saison : son jour, l'adversaire (son indice), le lieu, les dos-à-dos. */
export function matchNo(S, k) {
  const jour = S.jours[0][k], m = S.cedule[jour].find(x => x.a === 0 || x.b === 0), i = m.a === 0 ? m.b : m.a;
  return { k, jour, i, visiteur: m.b === 0, dos: jouaitHier(S, 0, jour), leurDos: jouaitHier(S, i, jour) };
}
/* À quelle distance de toi est ce club : au classement dès que la ligue a joué, à la force avant. */
function ecartAvec(S, i) {
  if (S.R.ligue.jour >= 20) return Math.abs(rangDe(S, i) - rangDe(S, 0));
  return Math.abs(clubNo(S, i).force - forceDe(S));
}
/*
 * OUVRIR UN QUART : le rival (parmi tes adversaires de ses derniers matchs, le plus près de toi), l'élite dès le deuxième
 * (ton match du cœur du quart contre le mieux classé de la ligue), tes trois affiches à poser, puis les trois objectifs
 * du proprio.
 */
function ouvrirLeQuart(S, n) {
  const R = S.R, debut = debutDuQuart(n), fin = debut + RUN.QUARTS[n], gros = {};
  const ms = Array.from({ length: fin - debut }, (_, j) => matchNo(S, debut + j));
  const pres = (a, b) => ecartAvec(S, a.i) - ecartAvec(S, b.i) || b.k - a.k;
  // Le rival : son dernier match contre toi dans la fin du quart.
  const derniers = ms.slice(-RUN.FIN_DU_QUART), rival = derniers.slice().sort(pres)[0];
  const duRival = derniers.filter(m => m.i === rival.i).at(-1);
  gros[duRival.k] = 'rival';
  if (n > 0) {
    const tete = classement(S).filter(i => i !== 0), rangAdv = m => tete.indexOf(m.i);
    const coeur = ms.slice(4, -RUN.FIN_DU_QUART - 1).filter(m => m.i !== rival.i).sort((a, b) => rangAdv(a) - rangAdv(b) || a.k - b.k)[0];
    if (coeur) gros[coeur.k] = 'elite';
  }
  if (controleDe(R).relanceOfferte) R.relances++;   // V33 : la sixième marche des relances, une relance gratuite des joueurs tendus par quart
  R.quart = { n, debut, fin, rival: rival.i, gros, affiches: controleDe(R).affiches, pts: 0, hockey: 0, prime: 0, grosJoues: 0, grosGagnes: 0, rivalBattu: null, pochettes: [], objectifs: [] };
  R.quart.objectifs = objectifsDuQuart(S, n);
  R.quart.lu = false;
  R.phase = 'bureau';
  naitreLeSoir(S);
}
/* Ce qu'un club de ce rang de force fait par match dans une ligue de 32, en points. */
const tauxAttendu = r => { const [haut, bas] = RUN.OBJECTIFS.TAUX; return haut - (haut - bas) * (r - 1) / 31; };
/*
 * LES TROIS OBJECTIFS (JP, 16 nov. 2026 : *plusieurs objectifs, variables selon force de l'équipe, de la ligue*) : les points
 * du quart qu'un club de ta force fait, le rival à battre, et un troisième tiré de la graine — ta place à la fin du quart,
 * deux affiches gagnées sur tes trois, ou le hockey de ton coach. Au quatrième quart, la place est la ligne des séries.
 */
function objectifsDuQuart(S, n) {
  const R = S.R, O = RUN.OBJECTIFS, r = rangDeForce(S), m = RUN.QUARTS[n];
  const points = Math.round(m * tauxAttendu(r) * regleDeSaison(R).facteur) - O.MARGE + (reglesDe(R).cible || 0);
  const sortes = REGLES_DU_COACH[R.coach.cle] ? ['place', 'gros', 'hockey'] : ['place', 'gros'];
  const tiers = n === RUN.QUARTS.length - 1 ? 'place' : pigeDans(sortes, R.graine, 'objectif', n);
  const troisieme = tiers === 'place' ? { sorte: 'place', cible: n === RUN.QUARTS.length - 1 ? RUN.LIGUE.PLACES : borne(r + O.PLACE_MARGE, ...O.PLACE_BORNES) }
    : tiers === 'gros' ? { sorte: 'gros', cible: Math.ceil(controleDe(R).affiches / 2) } : { sorte: 'hockey', cible: O.HOCKEY_SOIRS };
  return [{ sorte: 'points', cible: points }, { sorte: 'rival', cible: 1 }, troisieme];
}
/* Où en est un objectif : sa valeur lue dans le quart en cours, et s'il est tenu. La place se lit au classement du moment. */
export function etatDeLObjectif(S, o) {
  const Q = S.R.quart;
  const valeur = o.sorte === 'points' ? Q.pts : o.sorte === 'rival' ? (Q.rivalBattu ? 1 : 0) : o.sorte === 'place' ? rangDe(S, 0) : o.sorte === 'gros' ? Q.grosGagnes : Q.hockey;
  return { valeur, tenu: o.sorte === 'place' ? valeur <= o.cible : valeur >= o.cible };
}
/* Le quart est lu (ses demandes, son rival, son élite) : sa vue ne s'ouvre plus d'elle-même. */
export function lireLeQuart(S) { S.R.quart.lu = true; figer(S); }

/* ---------- la première run : les missions du proprio, les invites (V34, tranche 4, docs/refonte-v34-4.md) ---------- */
/*
 * LES MISSIONS (JP, 7 déc. 2026 : *une demande à la fois, celle qui fait jouer une fonction quand elle sert* ; 19 déc. : le
 * Rogue et ses missions guident le débutant). À la première run seulement (`R.missions`, les clés faites), dans l'ordre de
 * la revue : chacune dit quand sa fonction sert (`sert`) et se fait par le geste même (`faireLaMission`). Elles ne paient
 * rien et ne cachent rien : la même graine joue la même run, avec ou sans elles.
 */
const soirAuBureau = S => S.R.phase === 'bureau' && !S.R.series && !!S.R.soir;
const partantDe = S => { const s = SLOTS.find(x => x.group === 'G' && !x.scratch); return s ? S.roster[s.i] : null; };
export const MISSIONS = [
  { cle: 'gagner', dit: 'Gagne un match', sert: soirAuBureau },
  { cle: 'filet', dit: 'Repose ton partant, il s\'use', sert: S => { const g = partantDe(S), e = g && etatDuFilet(g); return soirAuBureau(S) && !!e && e.depart >= e.use; } },
  { cle: 'pochette', dit: 'Ouvre une pochette', sert: S => soirAuBureau(S) && Object.keys(RUN.POCHETTES).some(k => pochetteLibre(S, k) && S.R.jetons >= prixDeLaPochette(S, k)) },
  { cle: 'ballottage', dit: 'Réponds au ballottage', sert: S => !!trouDuSoir(S) },
  { cle: 'affiche', dit: 'Pose une affiche ce quart', sert: S => soirAuBureau(S) && S.R.soir.sorte === 'match' && S.R.quart.affiches > 0 },
  { cle: 'rival', dit: 'Joue le rival du quart', sert: S => soirAuBureau(S) && S.R.soir.sorte === 'rival' },
  { cle: 'signer', dit: 'Signe un des trois joueurs', sert: S => S.R.phase === 'portes' && !!S.R.portes && !S.R.portes.pochette },
  { cle: 'marche', dit: 'Prends une pièce ou monte une carte', sert: S => S.R.phase === 'marche' },
  { cle: 'elite', dit: 'Mets l\'enjeu de l\'élite', sert: S => soirAuBureau(S) && S.R.soir.sorte === 'elite' },
];
/* La mission du moment : la première pas encore faite dont la fonction sert là ; aucune hors de la première run. */
export const missionDuMoment = S => (S.R.missions ? MISSIONS.find(m => !S.R.missions.includes(m.cle) && m.sert(S)) || null : null);
function faireLaMission(R, cle) { if (R.missions && !R.missions.includes(cle)) R.missions.push(cle); }
/*
 * LES INVITES (une fois par joueur : « Compris » les range au carnet) : deux phrases et un vrai chiffre, celui de la constante
 * que le jeu lit. Le carnet, à la pause, les relit ; il remplace la page des règles pour le Rogue. Pur : `texte(R)`.
 */
export const INVITES = {
  repechage: { nom: 'Le repêchage', texte: () => `Ton club fait vingt-trois joueurs sous le plafond de ${money(CAP)}, moins ${money(RUN.ESPACE)} d'espace gardé ; chaque tour, tu en repêches un d'un vestiaire. Ton banc compte leurs badges : un joueur qu'il compte le fait monter.` },
  proprio: { nom: 'Le proprio et tes cœurs', texte: R => `Chaque quart, il pose trois demandes et veut en voir ${controleDe(R).tenir} tenue${controleDe(R).tenir > 1 ? 's' : ''}. Sinon il te retire un cœur ; à zéro, il te congédie.` },
  filet: { nom: 'Devant le filet', texte: () => `Ton partant garde ses jambes trois départs de suite ; ensuite, il en perd à chaque départ. Le reposer le bon soir vaut de 2,6 à 5,4 points sur la saison.` },
  affiche: { nom: 'Les affiches', texte: R => `${controleDe(R).affiches} par quart : un soir que tu veux gagner devient un duel. Gagnée, elle paie de ${RUN.JETONS_DE_L_AFFICHE[0]} à ${RUN.JETONS_DE_L_AFFICHE[1]} jetons au lieu de ${RUN.JETONS_DU_MATCH[0]} à ${RUN.JETONS_DU_MATCH[1]}, et trois clubs te tendent un joueur.` },
  pochettes: { nom: 'Les pochettes', texte: R => `Une pochette tend des joueurs ; tu en signes un par l'échange, sous ton plafond. Le Bronze coûte ${prixDeBase(R, 'j:bronze')} jetons, l'Époque ${prixDeBase(R, 'j:epoque')}${R && R.cartes ? ', un peu plus à chaque pochette de la même sorte dans le quart' : ''}.` },
  ballottage: { nom: 'Le ballottage', texte: () => 'Personne chez toi ne peut tenir la case d\'un blessé : tu réclames un des trois joueurs offerts, ou personne. Il joue sans salaire au plafond, le temps de la blessure.' },
  rival: { nom: 'Le rival du quart', texte: () => `Le battre est une des trois demandes du proprio, et un duel en trois périodes. Battu, il paie ${RUN.JETONS_DU_RIVAL} jetons, une pièce de banc parmi trois et trois joueurs tendus.` },
  elite: { nom: 'L\'élite et son enjeu', texte: () => `Avec l'enjeu, l'élite se joue en duel : gagnée, une pièce et de ${recompenseDeLElite(0.99)} à ${recompenseDeLElite(0.01)} jetons ; perdue, ${SONNES_ELITE} matchs sonnés et la moitié en moins, jamais un cœur. Sans l'enjeu, un soir ordinaire.` },
  portes: { nom: 'Les trois joueurs', texte: () => `Après un gros match gagné, ${RUN.PORTES} clubs te tendent un joueur chacun ; tu en signes un par l'échange. Celui qui sort ne libère que ${Math.round(RUN.RACHAT * 100)} % de son salaire ; passer paie ${RUN.PASSER} jetons.` },
  marche: { nom: 'Le marché du quart', texte: () => `Une pièce de banc parmi trois, ${PRIX_PIECE} jetons, et une carte montée d'une édition, ${RUN.MONTER} jetons. À la fin de la run, ${RUN.JETONS_PAR_MEDAILLE} jetons qui restent valent une médaille.` },
  banc: { nom: 'Ton banc', texte: () => `Chaque pièce compte un genre de joueur chez toi, ${CASES_DU_BANC} pièces au plus. À ses marches, tes tirs ou ta précision montent de ${MARCHES.join(', ')} %, ou les leurs baissent d'autant.` },
};
/* L'invite d'un écran : la première de `cles` (dans l'ordre de lecture) que le carnet n'a pas ; une par soir (`deja`). */
export const inviteDe = (cles, carnet, deja = false) => (deja ? null : cles.find(k => k && INVITES[k] && !carnet.includes(k)) || null);

/* ---------- les clubs lus : son jeu, son intention ---------- */
/*
 * LE JEU D'UN CLUB (js/actes.js `jeuDuRival`) : trois lignes de vraies stats, son rang et le tien parmi les clubs de SA
 * saison ; son style en un mot (`cle`, `mot`) : sa ligne au meilleur rang parmi les clubs de sa saison, SANS toi.
 */
const saisonDe = (S, club) => S.clubs.filter(c => c.s === club.s).map(c => c.team);
function styleDe(S, club) {
  const k = cleDuClub(club);
  if (!S.styles) S.styles = new Map();
  if (!S.styles.has(k)) { const { cle, mot } = jeuDuRival(saisonDe(S, club), null, club.team); S.styles.set(k, { cle, mot }); }
  return S.styles.get(k);
}
export function jeuDe(S, x) {
  const club = clubDe(S, x);
  if (!club) return null;
  const jeu = { ...jeuDuRival([...saisonDe(S, club), S.toi], S.toi, club.team), ...styleDe(S, club) };
  return { ...jeu, dominante: dominanteDe(jeu, S.R.graine, S.R.quart ? S.R.quart.n : 0, club.team) };
}

/* ---------- le soir (§ 3.3) ---------- */
/* Le soir qui vient : ton prochain match de la saison, sa sorte (un soir ordinaire, l'élite, le rival ; une affiche si tu la poses), ce qu'il paie. */
function prochainSoir(S) {
  const R = S.R, k = R.matchs.length;
  if (R.series || k >= RUN.LIGUE.MATCHS) return null;
  const m = matchNo(S, k), c = clubNo(S, m.i), sorte = R.quart.gros[k] || 'match';
  return { ...m, sorte, s: c.s, t: c.t, jetons: sorte === 'rival' ? RUN.JETONS_DU_RIVAL : jetonsEntre(S, m.i, RUN.JETONS_DU_MATCH) };
}
const jetonsEntre = (S, i, [a, b]) => Math.round(a + (b - a) * hauteurDe(S, i));
/* Ce que ce soir paierait en affiche : le chiffre que l'écran promet avant qu'on la pose. */
export const jetonsDeLAffiche = S => jetonsEntre(S, S.R.soir.i, RUN.JETONS_DE_L_AFFICHE);
/*
 * LE SOIR NAÎT À L'ARRIVÉE (V34) : chaque fois que la run arrive au bureau en saison et qu'aucun soir n'est en cours, ton
 * prochain match devient le soir. Rien n'est tiré : sa sorte se lit du quart, ses dés sont ceux de son numéro.
 */
function naitreLeSoir(S) {
  const R = S.R;
  if (R.phase !== 'bureau' || R.series || R.soir) return;
  if (!destinDuJour(S)) pigerLeDestin(S);
  R.soir = prochainSoir(S);
  // Un soir posé d'avance à la cédule arrive en affiche : sa réserve devient le soir même (« Ne plus » la défait).
  const Q = R.quart, e = Q.encercles || [];
  if (R.soir && e.includes(R.soir.k)) {
    if (e.length > 1) Q.encercles = e.filter(k => k !== R.soir.k); else delete Q.encercles;
    if (R.soir.sorte === 'match') Object.assign(R.soir, { sorte: 'affiche', jetons: jetonsEntre(S, R.soir.i, RUN.JETONS_DE_L_AFFICHE) });
  }
}
/* Tes affiches encore libres ce quart : ni jouées, ni posées ce soir, ni posées d'avance à la cédule. */
export const affichesLibres = R => R.quart.affiches - (R.soir && R.soir.sorte === 'affiche' ? 1 : 0) - (R.quart.encercles || []).length;
/*
 * POSER UNE AFFICHE (JP, 17 nov. 2026 : *tu les poses*) : un soir ordinaire, tant qu'il t'en reste ce quart-ci.
 * Le match devient un duel en trois périodes ; gagné, il paie plus et ouvre trois portes à la hauteur du club battu. `oui`
 * faux : la retirer, tant que le match n'est pas joué. Une affiche pas posée à la fin du quart est perdue.
 */
export function poserLAffiche(S, oui) {
  const R = S.R, c = R.soir;
  if (!c || R.enCours || R.phase !== 'bureau' || !['match', 'affiche'].includes(c.sorte) || (oui && c.sorte === 'match' && affichesLibres(R) <= 0)) return false;
  c.sorte = oui ? 'affiche' : 'match';
  c.jetons = jetonsEntre(S, c.i, oui ? RUN.JETONS_DE_L_AFFICHE : RUN.JETONS_DU_MATCH);
  figer(S);
  return true;
}
/*
 * LES SOIRS À POSER, À LA CÉDULE (V34, tranche 2 bis ; JP, 7 déc. 2026 : *encercler d'avance, à la cédule*) : chaque soir
 * ordinaire qui reste au quart, ce soir compris, ce qu'il paierait en affiche au classement d'aujourd'hui (le soir venu, le
 * chiffre se relit), et s'il est posé. Ni le rival, ni l'élite, ni un match d'un autre quart.
 */
export function soirsAPoser(S) {
  const R = S.R, Q = R.quart, c = R.soir, e = Q.encercles || [];
  if (R.series || !c || R.phase !== 'bureau') return [];
  const out = [];
  for (let k = c.k; k < Q.fin; k++) {
    if (Q.gros[k] || (k === c.k && !['match', 'affiche'].includes(c.sorte))) continue;
    const m = matchNo(S, k);
    out.push({ ...m, jetons: jetonsEntre(S, m.i, RUN.JETONS_DE_L_AFFICHE), pose: k === c.k ? c.sorte === 'affiche' : e.includes(k) });
  }
  return out;
}
/*
 * POSER D'AVANCE, OU DÉFAIRE (`oui` faux), le soir `k` de la cédule : il réserve une de tes affiches du quart ; le soir venu,
 * il arrive en affiche. Ce soir lui-même se pose comme à l'accueil (`poserLAffiche`). Aucune force de plus : le même nombre,
 * jusqu'à sa mise au jeu. Défaire rend l'affiche, et la sauvegarde redevient la même.
 */
export function encercler(S, k, oui) {
  const R = S.R, Q = R.quart;
  if (R.enCours || !soirsAPoser(S).some(m => m.k === k)) return false;
  if (k === R.soir.k) return poserLAffiche(S, oui);
  const e = Q.encercles || [], dedans = e.includes(k);
  if (oui === dedans) return true;
  if (oui && affichesLibres(R) <= 0) return false;
  const neuf = oui ? [...e, k].sort((a, b) => a - b) : e.filter(x => x !== k);
  if (neuf.length) Q.encercles = neuf; else delete Q.encercles;
  figer(S);
  return true;
}
/* Les cases d'habillé qu'aucun de tes réservistes ne peut tenir ce soir. */
const trousDe = S => { const L = activeLineup(S.toi); return HABILLES.filter(s => !L[s.i]); };
const cleDuTrou = (S, s) => `${s.i}:${S.roster[s.i] ? getPlayerKey(S.roster[s.i]) : ''}`;
/*
 * LE TROU DE CE SOIR (§ 3.6 ; V34 : on voit son match d'abord) : une case d'habillé que personne chez toi ne peut tenir, pas
 * encore refusée, quand une case de prêt est libre et que le ballottage a quelqu'un à tendre. Rend { trou, offres }, ou rien.
 */
export function trouDuSoir(S) {
  const R = S.R;
  if (R.phase !== 'bureau' || R.series || !R.soir) return null;
  const refuses = new Set(R.refuses || []), trou = trousDe(S).find(s => !refuses.has(cleDuTrou(S, s))), pret = PRETS.find(s => !S.roster[s.i]);
  const offres = trou && pret ? offresDuBallottage(S, trou) : [];
  return offres.length ? { trou, offres } : null;
}
/*
 * OUVRIR LE BALLOTTAGE, s'il y a un trou à ce soir : de sa ligne rouge, ou de « Au match » (`match` : sa réponse lance le
 * match). Faux : rien à réclamer, le match peut partir.
 */
export function ouvrirLeBallottage(S, { match = false } = {}) {
  const R = S.R, x = trouDuSoir(S);
  R.refuses = (R.refuses || []).filter(k => trousDe(S).some(t => cleDuTrou(S, t) === k));
  if (!x) return false;
  R.ballottage = { i: x.trou.i, cle: cleDuTrou(S, x.trou), offres: x.offres.map(getPlayerKey), ...(match ? { match: true } : {}) };
  S.ballottage = x.offres; R.phase = 'ballottage';
  figer(S);
  return true;
}
/* Revenir de la feuille d'un match de série à son tableau : rien n'est joué. */
export function retourAuTableau(S) { const R = S.R; if (R.phase === 'feuille') { R.soir = null; R.phase = 'series'; figer(S); } }
/* L'élite : l'enjeu se prend ou non à sa feuille ; sa récompense se fixe sur ta chance (`recompenseDeLElite`). */
export function mettreLEnjeu(S, oui) { const c = S.R.soir; if (c && c.sorte === 'elite' && !S.R.enCours) { c.enjeu = !!oui; figer(S); } }
export function fixerLElite(S, chance) { const c = S.R.soir; if (c && c.sorte === 'elite' && c.J == null) { c.J = recompenseDeLElite(chance); figer(S); } }
/*
 * TA CHANCE S'ÉCRIT UNE FOIS dans le soir (V34 ; JP, 7 déc. 2026 : *elle reste fixe*), quand l'écran a fini de la compter, et
 * ne bouge plus : ni au gardien, ni à un échange de cases (refaite, elle bouge de 0,9 point en moyenne avec un écart-type de
 * 7,5 : du bruit qu'on lirait comme l'effet du geste). La récompense de l'élite se fixe sur elle.
 */
export function ecrireLaChance(S, { v, n }) { const c = S.R.soir; if (!c || c.chance) return; c.chance = { v, n }; fixerLElite(S, v / n); figer(S); }
/* Ton gardien du soir : le partant ou l'auxiliaire (js/sim.js `pickGoalie` lit `_filetMatch`) ; écrit dans le soir (la sauvegarde le garde), il revient au partant après le match. */
export function choisirLeFilet(S, qui) { if (S.R.enCours) return; S.toi._filetMatch = qui === 'aux' ? 'aux' : 'partant'; if (S.R.soir) S.R.soir.filet = S.toi._filetMatch; }
/*
 * OÙ EN EST UN DE TES GARDIENS, ce soir (V34 : pourquoi le reposer ou non) : `depart`, le rang de ce départ dans sa suite
 * (1 : il est reposé) ; `use`, le départ où il s'use (`suiteLibreDe` + 1) ; `jambes`, celles qu'il aurait ce soir
 * (`jambesGardien`). Ce que le moteur lira, rien de plus : il ne compte que la suite des départs, pas la veille.
 */
export const etatDuFilet = g => ({ depart: (g._suite || 0) + 1, use: suiteLibreDe(g) + 1, jambes: Math.round(jambesGardien(g)) });
export const estUnDuel = c => c.sorte === 'rival' || c.sorte === 'affiche' || c.sorte === 'serie' || (c.sorte === 'elite' && !!c.enjeu);
/*
 * LE CRAN DE LA LIGUE (la revue jouée, 21 déc. 2026 : la ligue montait sans que rien ne le dise). L'étape d'édition des
 * adversaires d'un quart (`n` : 0 à 3, ou 4 pour les séries ; RUN.ETAPES, plus l'exigence), dite en éditions du haut de
 * chaque club à son bas (js/rogue.js `editionDansLaLigue`, celle que `habillerLaLigue` leur met). `court` tient sous Ce soir.
 */
export function cranDeLaLigue(R, n = R.series ? RUN.QUARTS.length : R.quart.n) {
  const e = reglesDe(R).etapes[n] ?? 0, [h, m, b] = [0, 1, 2].map(k => NOM_VARIANTE[editionDansLaLigue(e, k, 3)]);
  const court = h === b ? `tous en ${h}` : h === m ? `deux tiers en ${h}, le reste en ${b}` : m === b ? `leur tiers du haut en ${h}, le reste en ${m}` : `en ${h}, ${m} et ${b}, du haut au bas`;
  return { e, n, court, dit: h === b ? `tous leurs joueurs en ${h}` : `dans chaque club, ${court}` };
}
/* Ta fiche aux cartes (la bêta) : les matchs de la run joués au match à cartes, gagnés et perdus. */
export const ficheAuxCartes = R => { const l = (R.matchs || []).filter(m => m.cartes); return { v: l.filter(m => m.gagne).length, d: l.filter(m => !m.gagne).length, n: l.length }; };
/* Les étapes d'édition de l'adversaire de ce soir : celles du quart, ou des séries. */
const etapeDe = R => reglesDe(R).etapes[R.series ? RUN.QUARTS.length : R.quart.n];
const habiller = (t, e) => { if (e > 0) habillerLaLigue([t], e, v); };
const deshabiller = t => { for (const p of Object.values(t.roster)) if (p) delete p._carte; };
/* La clé des dés de ton match : son numéro dans la saison, ou sa ronde et son numéro dans la série. */
const cleDuMatch = R => (R.soir.sorte === 'serie' ? `s${R.series.ronde}g${R.series.moi.w + R.series.moi.l}` : `m${R.soir.k}`);
/*
 * LE SOIR, DIT AU MOTEUR : ce qu'une réponse d'histoire attend (js/sim.js `MOMENTS_SI`) se pose sur les deux clubs le temps
 * du match — le rival du quart, le jeu de l'adversaire, ta suite, ta bête noire, l'infirmerie, le dos-à-dos lu dans la
 * cédule, et en séries leur banc.
 */
const suiteDe = R => { let n = 0; for (let i = R.matchs.length - 1; i >= 0; i--) { const g = R.matchs[i].gagne; if (n && (n > 0) !== g) break; n += g ? 1 : -1; } return n; };
function beteNoireDe(R) {
  const perdus = new Map();
  let bete = null;
  for (const m of R.matchs) {
    const k = cleDuClub(m);
    if (m.gagne) { perdus.delete(k); if (bete === k) bete = null; } else { perdus.set(k, (perdus.get(k) || 0) + 1); if (!bete && perdus.get(k) >= 2) bete = k; }
  }
  return bete;
}
/*
 * LES FAITS DU SOIR (JP, 3 déc. 2026 : *plus d'infos d'avant-match sur ce qui est à prévoir, style chaîne de sport*) : ce
 * que la feuille du soir dit des deux clubs, tout lu dans ce qui est déjà joué — jamais un pronostic (ta chance reste à la
 * jauge). `lignes` : le comparatif (`MESURES` : par match, ou en % ; le rang parmi les trente-deux, 1 le meilleur) ;
 * `forme` : les dix derniers de chacun (V, D, P) et la séquence en cours (+3, −2) ; `contre` : vos matchs de la run ;
 * `eux` et `moi` : leur meneur, le tien, ton joueur le plus chaud à ses cinq derniers, leur gardien le plus utilisé ;
 * `cles` : trois faits au plus, les plus parlants d'abord, que la scène fait dire à l'analyste (`sorte`, et ses chiffres).
 */
export function mesuresDuClub(f) {
  const n = k => f[k] || 0, mj = n(CLUB.V) + n(CLUB.P) + n(CLUB.DP), par = x => (mj ? x / mj : null), pc = (a, b) => (b ? (100 * a) / b : null);
  return { mj, bp: par(n(CLUB.BP)), bc: par(n(CLUB.BC)), tp: par(n(CLUB.TP)), tc: par(n(CLUB.TC)), an: pc(n(CLUB.BAN), n(CLUB.OAN)), dn: pc(n(CLUB.ODN) - n(CLUB.BDN), n(CLUB.ODN)), pun: par(n(CLUB.PUN)) };
}
/* [la mesure, son sens : 1 quand plus grand est mieux] */
const MESURES = [['bp', 1], ['bc', -1], ['tp', 1], ['tc', -1], ['an', 1], ['dn', 1], ['pun', -1]];
const CLES = { MATCHS: 10, HAUT: 8, BAS: 20, SUITE: 3, TIRS: 5, LIGNE: [55, 4], MENEURS: 15, GARDIENS: 5 };
const suiteDeLaForme = x => { let n = 0; for (let j = x.length - 1; j >= 0 && (x[j] === 'V') === (x.at(-1) === 'V'); j--) n++; return x.at(-1) === 'V' ? n : -n; };
export function faitsDuSoir(S) {
  const R = S.R, c = R.soir, L = R.ligue, i = c.i, club = clubNo(S, i), M = L.fiches.map(mesuresDuClub), serie = c.sorte === 'serie';
  const rang = (j, k, sens) => (M[j][k] == null ? null : 1 + M.filter(m => m[k] != null && (m[k] - M[j][k]) * sens > 0).length);
  const lignes = MESURES.map(([k, sens]) => ({ k, sens, moi: M[0][k], eux: M[i][k], rangMoi: rang(0, k, sens), rangEux: rang(i, k, sens) }));
  const de = k => lignes.find(x => x.k === k);
  const dix = { moi: R.matchs.slice(-10).map(m => (m.gagne ? 'V' : m.ot ? 'P' : 'D')).join(''), eux: (L.dix || [])[i] || '' };
  const forme = { ...dix, suiteMoi: suiteDe(R), suiteEux: suiteDeLaForme(dix.eux) };
  const contre = R.matchs.filter(m => m.i === i && m.s === c.s && m.t === c.t);
  // Leur meneur dans ta ligue ; le tien ; ton joueur le plus chaud à ses cinq derniers matchs (quatre points au moins).
  const ligne = (p, x) => ({ p, g: x[0] || 0, a: x[1] || 0, pj: x[2] || 0 }), parPts = (x, y) => (y.g + y.a) - (x.g + x.a) || y.g - x.g;
  const leurs = club.pool.filter(p => p.p !== 'G').map(p => ligne(p, L.pts[getPlayerKey(p)] || [])).filter(x => x.pj).sort(parPts);
  const miens = effectifDe(S).filter(p => p.p !== 'G').map(p => { const x = R.stats[getPlayerKey(p)] || []; return ligne(p, [x[STATS.B], x[STATS.A], x[STATS.PJ]]); }).filter(x => x.pj).sort(parPts);
  const chauds = effectifDe(S).filter(p => p.p !== 'G').map(p => { const J = derniersMatchsDe(S, p, 5); return { p, n: J.length, pts: J.reduce((a, m) => a + m.b + m.a, 0) }; }).filter(x => x.n === 5 && x.pts >= 4).sort((x, y) => y.pts - x.pts);
  // Leur gardien : celui de ce soir (`leurFilet`), avec sa fiche dans ta ligue s'il y a déjà gardé.
  const ceSoir = leurFilet(S), sien = ceSoir && (L.gardiens || {})[getPlayerKey(ceSoir)], gardien = sien ? { p: ceSoir, x: sien } : null;
  // Les clés : chacune un fait compté, dans l'ordre de ce qui pèse le plus sur ce match-là.
  const K = CLES, assez = M[0].mj >= K.MATCHS && M[i].mj >= K.MATCHS, cles = [], cle = (sorte, x = {}) => cles.push({ sorte, ...x });
  if (beteNoireDe(R) === cleDuClub(c)) { let n = 0; for (let j = contre.length - 1; j >= 0 && !contre[j].gagne; j--) n++; cle('bete', { n }); }
  if (!serie && R.matchs.length >= K.LIGNE[0]) {
    const C = classement(S), F = L.fiches, moi = C.indexOf(0), ecart = pointsDe(F[0], R) - pointsDe(F[C[moi < 16 ? 16 : 15]], R);
    if (Math.abs(ecart) <= K.LIGNE[1]) cle('ligne', { ecart, reste: RUN.LIGUE.MATCHS - R.matchs.length });
  }
  if (assez && de('an').rangEux <= K.HAUT && de('dn').rangMoi >= K.BAS) cle('anEux', { a: de('an').rangEux, b: de('dn').rangMoi });
  if (assez && de('an').rangMoi <= K.HAUT && de('dn').rangEux >= K.BAS) cle('anToi', { a: de('an').rangMoi, b: de('dn').rangEux });
  if (!serie && Math.abs(forme.suiteEux) >= K.SUITE) cle('suiteEux', { n: forme.suiteEux });
  // Leur meneur, s'il est des quinze premiers marqueurs de la ligue ; leur gardien, s'il est des cinq premiers ou des cinq derniers.
  const rangM = leurs[0] && assez ? meneursDe(S, K.MENEURS).findIndex(x => x.k === getPlayerKey(leurs[0].p)) + 1 : 0;
  if (rangM) cle('meneur', { ...leurs[0], r: rangM });
  if (gardien && assez) {
    const sv = x => 1 - x[STATS_G.BC] / x[STATS_G.TR], tous = gardiensDe(S).filter(g => g.x[STATS_G.TR]).sort((x, y) => sv(y.x) - sv(x.x)), r = tous.findIndex(g => g.k === getPlayerKey(gardien.p)) + 1;
    if (r && (r <= K.GARDIENS || r > tous.length - K.GARDIENS)) cle(r <= K.GARDIENS ? 'gardienFort' : 'gardienFaible', { p: gardien.p, sv: sv(gardien.x), r, sur: tous.length });
  }
  if (c.dos && !serie) cle('dos');
  if (c.leurDos && !serie) cle('leurDos');
  if (Math.abs(forme.suiteMoi) >= K.SUITE) cle('suiteToi', { n: forme.suiteMoi });
  if (assez && de('tp').rangEux <= K.TIRS) cle('tirs', { v: de('tp').eux, r: de('tp').rangEux });
  // Toujours une clé : leur jeu, que la scène dit du style qu'elle montre déjà (le lire ici, avant le match, déplacerait un robot).
  cle('jeu');
  return { mj: [M[0].mj, M[i].mj], lignes, forme, contre, eux: { meneur: leurs[0] || null, gardien }, moi: { meneur: miens[0] || null, chaud: chauds[0] || null }, cles: cles.slice(0, 3) };
}
/* Le registre des blessures suit l'infirmerie : un joueur soigné (une histoire) ou parti n'y compte plus. */
function accorderLeRegistre(S) {
  const n = S.R.matchs.length, dernier = new Map();
  for (const b of S.toi.injuriesLog || []) if (b.player && (!dernier.has(b.player) || dernier.get(b.player).at <= b.at)) dernier.set(b.player, b);
  for (const [p, b] of dernier) b.games = Math.min(b.games, (S.toi.injured.get(p) || 0) + n - b.at);
}
function poserLeSoir(S, adv) {
  const R = S.R, c = R.soir, toi = S.toi;
  accorderLeRegistre(S);
  toi._suite = suiteDe(R);
  toi.rivaux = c.sorte === 'rival' ? [adv] : null;
  toi.beteNoire = beteNoireDe(R) === cleDuClub(c) ? adv : null;
  adv.sonJeu = [styleDe(S, clubDe(S, c)).cle];
  toi._jours = c.dos ? [0, 1] : [1];
  if (c.sorte === 'serie') adv.persoSeries = persoAdverse(adv, R.series.ronde);
  toi.jourCourant = toi.games = R.matchs.length;
  effetsDesJoueurs(toi, R.matchs.length);
}
function leverLeSoir(S, adv) { delete S.toi._jours; adv.sonJeu = null; adv.persoSeries = null; }
/* Leur gardien de ce soir : celui que le match enverra, au compte de leurs matchs (`preparer`), lu sans rien jouer. */
// Il arrive sain (`preparer`) : un gardien blessé dans un match de la ligue est guéri avant de l'annoncer, sinon l'écran nommait un rappel et le match envoyait le partant.
export const leurFilet = S => { const c = S.R.soir, F = S.R.ligue.fiches[c.i], t = S.equipes[c.i]; if (t.injured) t.injured.clear(); return gardienPartant(poserLeurFilet(t, c.sorte === 'serie'), F[0] + F[1] + F[2]); };
/* L'adversaire de ce soir, prêt : sain, ses jambes du jour, habillé de ses étapes. */
function adversaireDuSoir(S) {
  const R = S.R, c = R.soir, adv = c.sorte === 'serie' ? preparer(S, c.i, -1) : preparer(S, c.i, c.jour);
  if (c.sorte === 'serie') adv._jours = [1];
  habiller(adv, etapeDe(R));
  poserLeSoir(S, adv);
  return adv;
}
/*
 * LEUR BANC, EN SÉRIES : la philosophie de leur coach et ses pièces, chacune comptée sur tout son club, habillé comme il
 * jouera (l'écran le montre sur la feuille du soir ; le moteur joue le même, `poserLeSoir`).
 */
export function leurBanc(S) {
  const c = S.R.soir;
  if (!c || c.sorte !== 'serie') return null;
  const adv = clubDe(S, c).team;
  habiller(adv, etapeDe(S.R));
  const perso = persoAdverse(adv, S.R.series.ronde), banc = bancDuMatch(perso, Object.values(adv.roster).filter(Boolean));
  deshabiller(adv);
  return { cle: perso.cle, banc };
}
/*
 * TA CHANCE CE SOIR (la jauge de la feuille du soir, le seul endroit où elle se montre) : `n` matchs du moteur, tes jambes,
 * ton gardien et ton infirmerie tels quels, l'adversaire prêt. Rend { v, n } ; l'écran l'appelle par tranches (`tranche`).
 */
export function chanceCeSoir(S, { n = 40, tranche = 0 } = {}) {
  const R = S.R, adv = adversaireDuSoir(S);
  const A = R.soir.visiteur ? adv : S.toi, B = R.soir.visiteur ? S.toi : adv;
  const vA = chanceDUnSoir({ A, B, n, graine: `chance:${R.graine}:${cleDuMatch(R)}:${tranche}` });
  deshabiller(adv); leverLeSoir(S, adv);
  return { v: R.soir.visiteur ? n - vA : vA, n };
}
/* L'intention dominante de ce soir : celle que le rival, l'affiche ou l'élite montre ; en séries, aucune. La même pour l'écran, le match et les robots. */
const dominanteCeSoir = S => (S.R.soir.sorte === 'serie' ? null : jeuDe(S, S.R.soir).dominante);
export const intentionCeSoir = S => leurJeuDuDuel(S.toi, clubDe(S, S.R.soir).team, { graine: `run:${S.R.graine}`, cle: cleDuMatch(S.R), dominante: dominanteCeSoir(S) });
/*
 * JOUER LE MATCH de ce soir : un soir ordinaire par `playGame`, un gros match en duel (`simulerGrosMatch`, contre leur
 * intention dominante). Rien n'est encore compté : `conclure` le fait, et l'écran l'appelle tout de suite (un match lancé
 * est joué). Rend { gagne, ot, gf, ga, feuille, cote, adv }.
 */
export function jouerLeMatch(S) {
  const R = S.R, c = R.soir, cle = cleDuMatch(R), duel = estUnDuel(c), dominante = duel ? dominanteCeSoir(S) : null;
  if (R.enCours) throw new Error('un match à cartes est en cours : il se finit d\'abord');
  laisserTomberLHistoire(S);
  const adv = adversaireDuSoir(S), habilles = activeLineup(S.toi);
  let res;
  if (duel) {
    const moment = c.sorte === 'serie' ? { serie: true, ronde: R.series.ronde } : null;
    const r = avecHasardIsole(`run:${R.graine}:${cle}`, () => simulerGrosMatch(S.toi, adv, { graine: `run:${R.graine}`, cle, moment, dominante, visiteur: !!c.visiteur, frais: false }));
    res = { gagne: r.gagne, ot: !!r.feuille.ot, gf: r.gf, ga: r.ga, feuille: r.feuille };
  } else {
    const f = feuilleVierge();
    const r = avecHasardIsole(`run:${R.graine}:${cle}`, () => playGame(c.visiteur ? adv : S.toi, c.visiteur ? S.toi : adv, 1, false, false, f, 0, true));
    res = { gagne: r.winner === S.toi, ot: !!r.ot, gf: c.visiteur ? r.gfB : r.gfA, ga: c.visiteur ? r.gfA : r.gfB, feuille: f };
  }
  deshabiller(adv); leverLeSoir(S, adv);
  return apresLeSifflet(S, res, habilles);
}
/* Une histoire pas ouverte tombe quand le match part, et la suivante attend son repos comme si on avait répondu (V34 : elle revenait chaque matin). */
function laisserTomberLHistoire(S) { const R = S.R, h = histoireDuJour(S); if (h && h.H.moment === 'lundi') R.hRepos = R.matchs.length; }
/* Au sifflet, quel que soit le moteur : chacun se fait à sa case, les buts nourrissent la lancée ; rend le résultat que `conclure` compte. */
function apresLeSifflet(S, res, habilles) {
  const c = S.R.soir;
  // Chacun se fait à sa case (JP, 4 déc. 2026 : *la faire fondre*, comme au 82-0) : un match de plus à ce rôle, et sa pénalité de position fond (`penaliteAdaptee`, js/sim.js).
  const buts = (res.feuille.buts || []).filter(b => !b.fusillade);
  for (const s of HABILLES) {
    const p = habilles[s.i];
    if (!p) continue;
    (p._adapt = p._adapt || {})[s.role] = (p._adapt[s.role] || 0) + 1;
    // Ses buts de ce soir, pour sa lancée ou son doute des prochains matchs.
    if (p.p !== 'G') { const n = buts.filter(b => b.marqueur === p).length; (p._recents = p._recents || []).push(n); if (p._recents.length > RECENTS) p._recents.shift(); compterLaDette(p, n); }
  }
  noterLesButs(S, c.i, res.feuille, c.visiteur ? 'A' : 'B');
  return { ...res, cote: c.visiteur ? 'B' : 'A', adv: clubDe(S, c), duel: estUnDuel(c) };
}

/* ---------- le match à cartes (V35, la bêta : docs/refonte-v35-beta.md § 3.3 à 3.5) ---------- */
/*
 * ENTAMER LE MATCH À CARTES : rien ne compte encore. `R.enCours` garde ce qui le rejoue au même arrêt, d'un appareil à
 * l'autre : la clé du match, sa graine, le paquet de ta collection (une copie : le paquet du match ne bouge plus), et
 * chaque geste à mesure (`noterLeGeste`), avec de quoi vérifier l'arrêt où il a été fait (`verif`). Tant qu'il existe, Ce
 * soir ne joue rien d'autre (l'affiche, le filet, l'enjeu, « Simuler » attendent) ; le sifflet le retire (`conclure`).
 */
export function entamerLeMatch(S, paquet = [], adjoints = {}) {
  const R = S.R;
  if (R.enCours || !R.soir) return false;
  const cle = cleDuMatch(R);
  // Le paquet entier (son plafond se tient à la run : `placesDeRun`) et les charges d'adjoint de la run (`R.charges`).
  R.enCours = { cle, graine: `run:${R.graine}:${cle}:cartes`, paquet: paquet.map(x => ({ cle: x.cle, ...(x.compte ? { compte: x.compte } : {}) })), gestes: [], verif: [],
    ...(Object.keys(adjoints).length ? { adjoints: { ...adjoints } } : {}) };
  return true;
}
/* Les charges d'adjoint d'un match à cartes de la run : celles du club (`CEINTURE`), plus celles de la run (`R.charges`). */
const chargesDuMatch = (adjoints = {}) => { const c = { ...REGLE.CEINTURE }; for (const [k, n] of Object.entries(adjoints)) c[k] = (c[k] || 0) + n; return c; };
/* L'arrêt tel qu'il est, en peu de chiffres : l'horloge, le pointage, les tirs, les options du côté joué, les dés tirés. */
const empreinteDe = M => { const x = M.attente; return x ? { a: M.arrets.length, t: Math.round(M.horloge * 1e4), p: [M.pointage.A, M.pointage.B], d: M.des.length, o: x.m[M.humain].options.map(o => o.cle).join(',') } : null; };
/* Garder un geste du match à cartes (une carte jouée à un arrêt, ou un brassage) AVANT de le jouer, avec l'arrêt où il se fait : la reprise le vérifie. */
export function noterLeGeste(S, M, geste) {
  const E = S.R.enCours;
  if (!E) return;
  E.gestes.push(geste);
  E.verif.push(empreinteDe(M));
}
/*
 * CE SOIR, À L'ARRÊT (JP : chaque situation du soir avec un effet qu'on lit) : ce qui change ce match-ci, et rien d'autre —
 * le dos-à-dos éreintant, leur dos-à-dos (leurs jambes), chaque réponse d'histoire que son moment allume ce soir (`si`), chez
 * toi ou chez eux, et qui est sur sa lancée ou en panne. Un moment qui n'allume rien ne se dit pas : il ne change rien.
 */
const virgule = x => String(x).replace('.', ',');
function ceSoirDuMatch({ c, toi, eux, habilles, ereintant, serie }) {
  const out = [], noms = l => l.map(nomCourt).join(', '), mot = k => MOMENTS_SI[k].mot;
  if (ereintant) out.push({ mot: 'Dos-à-dos', texte: `tu as joué hier : la robustesse pèse à plein, et une carte qui use un joueur le blesse ×${virgule(BLESSURE_EREINTANT)} plus souvent.` });
  if (c.leurDos && !serie) out.push({ mot: 'Ils ont joué hier', texte: `leurs habillés partent à ${ENERGIE_REF - RUN.LIGUE.USURE_DOS_A_DOS} de jambes, pas ${ENERGIE_REF}.` });
  for (const [T, chez] of [[toi, ''], [eux, ' (chez eux)']]) {
    for (const e of effetsActifs(T)) if (e.si && e.nom) out.push({ mot: mot(e.si), texte: `${e.nom}${chez} joue ce soir.` });
    for (const p of habilles.get(T)) for (const e of p._arcSi || []) if (T._soir[e.si] && e.nom) out.push({ mot: mot(e.si), texte: `${e.nom} : ${nomCourt(p)}${chez} en profite ce soir.` });
  }
  for (const [T, qui] of [[toi, 'chez toi'], [eux, 'chez eux']]) {
    const L = habilles.get(T), sur = L.filter(p => p._lancee && !p._lancee.panne), panne = L.filter(p => p._lancee && p._lancee.panne);
    if (sur.length) out.push({ mot: `Sur sa lancée, ${qui}`, texte: `${noms(sur)} ${sur.length > 1 ? 'finissent' : 'finit'} mieux ce soir.` });
    if (panne.length) out.push({ mot: `En panne, ${qui}`, texte: `${noms(panne)} ${panne.length > 1 ? 'finissent' : 'finit'} moins bien ce soir.` });
    // La vedette surveillée (`SURVEILLE`, js/sim.js) : celui par qui tout passe est couvert, et il finit moins bien.
    const vu = surveilleDe(Object.fromEntries(L.map((p, k) => [k, p])));
    if (vu) out.push({ mot: `Surveillé, ${qui}`, texte: `${nomCourt(vu.p)} a marqué ${Math.round(vu.part * 100)} % des buts des dix derniers matchs : l'adversaire le couvre, il finit moins bien ce soir.` });
  }
  return out;
}
/*
 * LE MATCH À CARTES DE CE SOIR, au même arrêt : l'adversaire prêt comme pour `jouerLeMatch` (sain, habillé de ses étapes, le
 * soir posé), puis les deux clubs en COPIES (le moteur à cartes use ses joueurs ; rien ne touche ton effectif avant le
 * sifflet) : leurs jambes, leur infirmerie, leur filet (`gardienPartant`, ton choix compris), ton banc et le leur en
 * séries (`_effetMatch`, comme `poserLeBanc` : ses pièces qui comptent, tout le match) ; aux gros matchs, leur intention
 * devient leur carte d'ouverture de chaque période (`intentionDeLaPeriode`). Puis chaque geste gardé se rejoue ; si un
 * arrêt ne retombe pas sur son empreinte, la reprise s'arrête au dernier qui y retombe (`M.ecart`).
 */
/* Le budget de cartes du joueur ce soir : celui de son quart, le dernier en séries (RUN.BUDGET_DU_QUART). */
export const budgetDuQuart = R => { const b = RUN.BUDGET_DU_QUART; return b[R.series || !R.quart ? b.length - 1 : Math.min(R.quart.n, b.length - 1)]; };
export function matchACartes(S) {
  const R = S.R, c = R.soir, E = R.enCours, h = c.visiteur ? 'B' : 'A';
  const adv = adversaireDuSoir(S), copies = new Map();
  const copier = T => {
    const C = { ...T }, de = p => (p ? copies.get(p) || p : p);
    for (const p of Object.values(T.roster)) if (p && !copies.has(p)) copies.set(p, { ...p });
    C.roster = Object.fromEntries(Object.entries(T.roster).map(([k, p]) => [k, de(p)]));
    C.injured = new Map([...(T.injured || [])].map(([p, n]) => [de(p), n]));
    if (T.absents) C.absents = new Map([...T.absents].map(([p, j]) => [de(p), j]));
    if (T.effetsCibles) C.effetsCibles = T.effetsCibles.map(e => ({ ...e, joueur: de(e.joueur) }));
    if (T.blessesQuiJouent) C.blessesQuiJouent = T.blessesQuiJouent.map(x => ({ ...x, p: de(x.p) }));
    // Le registre des blessures, copié : l'infirmerie de ce soir (`momentsDuSoir`) s'y lit ; ceux de ce match s'écrivent au sifflet, dans le vrai.
    C.injuriesLog = (T.injuriesLog || []).map(b => ({ ...b, player: de(b.player) }));
    copies.set(T, C);
    return C;
  };
  const toi = copier(S.toi), eux = copier(adv);
  for (const T of [toi, eux]) {
    if (T.rivaux) T.rivaux = T.rivaux.map(x => copies.get(x) || x);
    if (T.beteNoire) T.beteNoire = copies.get(T.beteNoire) || T.beteNoire;
    for (const e of T.effetsCibles || []) if (e.contre) e.contre = copies.get(e.contre) || e.contre;
    T._partant = gardienPartant(T, T.games);
  }
  // Leur gardien est celui que « Leur alignement » annonce (`leurFilet`) : le même compte de matchs que l'écran, pas celui de la copie.
  { const g = leurFilet(S); if (g) eux._partant = copies.get(g) || g; }
  // LE SOIR, COMME `playGame` LE POSE : les moments de ce soir sur chaque club et ses habillés (`momentsDuSoir` : ce qu'une
  // réponse d'histoire attend), leur lancée et leur doute — sinon les copies garderaient ceux du dernier match simulé.
  const serie = c.sorte === 'serie', habilles = new Map();
  for (const [T, O, chez] of c.visiteur ? [[eux, toi, true], [toi, eux, false]] : [[toi, eux, true], [eux, toi, false]]) {
    const Lx = activeLineup(T), m = momentsDuSoir(T, O, Lx, { chez, series: serie, jour: serie ? 0 : 1 });
    T._soir = m;
    for (const p of Object.values(Lx)) if (p) p._soir = m;
    poserLancees(T, Lx);
    habilles.set(T, Object.values(Lx).filter(Boolean));
  }
  // LE BANC DES DEUX CLUBS, tout le match (V29 ; JP, question 2 : il joue aussi au match à cartes) : ta perso et tes signés ; en séries, la leur et tout leur club.
  const bancs = { toi: S.toi.perso ? bancDuMatch(S.toi.perso, S.toi.comptes()) : [], eux: adv.persoSeries ? bancDuMatch(adv.persoSeries, Object.values(adv.roster).filter(Boolean)) : [] };
  const poser = (x, sur, contre) => { if (!x.marche) return; if (x.canaux) sur.push({ source: 'piece', nom: x.P.nom, ico: x.P.ico, ...x.canaux }); if (x.adv) contre.push({ source: 'piece', nom: x.P.nom, ico: x.P.ico, ...x.adv }); };
  toi._effetMatch = [...(toi._effetMatch || [])]; eux._effetMatch = [...(eux._effetMatch || [])];
  for (const x of bancs.toi) poser(x, toi._effetMatch, eux._effetMatch);
  for (const x of bancs.eux) poser(x, eux._effetMatch, toi._effetMatch);
  // LEUR INTENTION, aux gros matchs : relue à chaque période sur ce qui s'est passé avant (les mêmes règles que le duel).
  const duel = estUnDuel(c), dominante = duel ? dominanteCeSoir(S) : null, autre = h === 'A' ? 'B' : 'A';
  let M = null;
  const histDe = k => {
    const J = M.journal, out = [];
    for (let q = 0; q < k; q++) {
      const dans = x => x.instant >= 20 * q && x.instant < 20 * (q + 1), jusqu = x => x.instant < 20 * (q + 1);
      const buts = J.buts.filter(b => !b.fusillade), pp = buts.filter(dans), fin = buts.filter(jusqu);
      out.push({ intention: M.intentionsJouees[q] || { cle: 'centre' }, pointage: { moi: pp.filter(b => b.cote === h).length, lui: pp.filter(b => b.cote === autre).length },
        fin: { moi: fin.filter(b => b.cote === h).length, lui: fin.filter(b => b.cote === autre).length },
        buts: pp.filter(b => b.cote === h).map(b => { const u = M[h].U.F.findIndex(js => js.includes(b.marqueur)); return { marqueur: b.marqueur, unite: u >= 0 ? u : null }; }),
        punitions: J.punitions.filter(x => x.cote === h && dans(x)).length });
    }
    return out;
  };
  const intentions = duel ? { [autre]: per => {
    const x = intentionDeLaPeriode({ toi, adv: eux, L: M[h].L, Ladv: M[autre].L, k: per, hist: histDe(per), graine: `run:${R.graine}`, cle: E.cle, dominante });
    M.intentionsJouees[per] = x.I;
    const J = INTENTIONS[x.I.cle];
    return { nom: J.nom, ico: J.ico, texte: `${ditDeLIntention(x.I.cle, x.I.cible ? x.I.cible.n : 'ta vedette')}, toute la période.`, poser: x.poser };
  } } : null;
  const clubs = { toi: { nom: toi.name, tag: SIGLE_DU_CLUB, saison: toi.season || null, chef: (R.coach && R.coach.saison) || null, ville: (R.coach && R.coach.tag) || null }, eux: { nom: eux.name, tag: eux.tag, saison: clubDe(S, c).s } };
  // Un soir ordinaire de dos-à-dos est éreintant, comme au moteur (`soirEreintant` : ton dos-à-dos, lu dans la cédule ; jamais un gros match).
  const ereintant = !duel && !!c.dos;
  // Le brouillard : un club déjà affronté cette saison se lit plus net ; ton rival du quart, en clair après un premier match.
  // LE SOIR DE RIVALITÉ (V36, la carte Le rival) : contre ton rival du quart, hors des séries ; il allonge aussi la bagarre gagnée du policier (SOIRS.rivalite).
  const rivalite = !serie && R.quart && R.quart.rival === c.i ? 'rivalite' : null;
  const deja = R.matchs.filter(m => m.i === c.i).length, brouillard = { connu: !deja ? 0 : R.quart && R.quart.rival === c.i ? 2 : 1, coach: (R.coach && R.coach.cle) || null };
  M = creerMatch({ clubA: c.visiteur ? clubs.eux : clubs.toi, clubB: c.visiteur ? clubs.toi : clubs.eux, graine: E.graine, aMort: false, local: 'A', soir: rivalite, humain: h, mortSubite: serie, ereintant, brouillard, budgets: R.cartes ? { [h]: budgetDuQuart(R) } : null,
    equipes: { A: c.visiteur ? eux : toi, B: c.visiteur ? toi : eux }, intentions,
    // Ton paquet : tes cartes choisies, puis celles de ton club (ses badges, la mise en place, le temps d'arrêt, le réservoir), hors du plafond ;
    // avant le 12 déc. 2026, le tout coupé à vingt chassait les cartes du club, et les dernières choisies quand une maudite entrait.
    paquets: { [h]: base => [...E.paquet, ...base.filter(x => !A_COLLECTIONNER.includes(x.cle))] },
    // La ceinture : les charges du club, chaque match, plus celles de la run (ses pochettes) ; le sifflet retire de la run ce qui a servi au-delà de celles du club (`nourrirLaRun`).
    ceintures: { [h]: chargesDuMatch(E.adjoints) } });
  M.intentionsJouees = [];
  M.copies = copies; M.bancs = bancs;
  M.ceSoir = ceSoirDuMatch({ c, toi, eux, habilles, ereintant, serie });
  // La feuille garde les moments et les lancées du soir, comme celle de `playGame`.
  const AB = c.visiteur ? [eux, toi] : [toi, eux], vrais = T => Object.keys(T._soir).filter(k => T._soir[k]), lances = T => habilles.get(T).filter(p => p._lancee && !p._lancee.panne);
  M.journal.moments = { A: vrais(AB[0]), B: vrais(AB[1]) };
  M.journal.lancees = { A: lances(AB[0]), B: lances(AB[1]) };
  deshabiller(adv); leverLeSoir(S, adv);
  avancer(M);
  // LA REPRISE : chaque geste gardé, dans l'ordre, à l'arrêt qui porte son empreinte.
  for (let i = 0; i < E.gestes.length && !M.fini; i++) {
    const g = E.gestes[i], v = E.verif[i], e = empreinteDe(M);
    if (v && JSON.stringify(v) !== JSON.stringify(e)) { M.ecart = { geste: i, attendu: v, vu: e }; break; }
    if (g.carte != null) avancer(M, g.carte); else if (g.sauter) sauterAuMatch(M, g.sauter[0], g.sauter[1]); else brasserAuMatch(M, g.brasser[0], g.brasser[1]);
  }
  return M;
}
/*
 * AU SIFFLET (le match à cartes fini) : sa feuille dans les objets de la run (chaque copie rendue à son joueur), le banc noté
 * aux trois périodes comme au duel, l'infirmerie (un match de plus pour les blessés d'avant, puis ceux de ce soir ; « fini
 * pour la run » : jusqu'au bout de la saison et des séries), et ce que `jouerLeMatch` rend.
 */
export function resDuMatchACartes(S, M) {
  const R = S.R, h = M.humain, autre = h === 'A' ? 'B' : 'A';
  const retour = new Map([...M.copies].map(([o, k]) => [k, o])), vus = new Map();
  const rendre = x => {
    if (!x || typeof x !== 'object') return x;
    if (retour.has(x)) return retour.get(x);
    if (vus.has(x)) return vus.get(x);
    if (x instanceof Map || x instanceof Set) return x;
    const y = Array.isArray(x) ? [] : {};
    vus.set(x, y);
    for (const [k, v] of Object.entries(x)) y[k] = rendre(v);
    return y;
  };
  const f = rendre(M.journal);
  // Une bagarre du match à cartes se note du côté de qui la lance ; la feuille de match du jeu met celui du club A en `joueur` (`relireLArchive`).
  for (const x of f.physique || []) if (x.minutes && x.cote === 'B') { [x.joueur, x.cible] = [x.cible, x.joueur]; x.cote = 'A'; }
  // LE BANC À LA FEUILLE (comme `poserLeBanc`) : chaque pièce allumée, aux trois périodes, avec les buts de chacune.
  const buts = (f.buts || []).filter(b => !b.fusillade), per = (k, q) => buts.filter(b => b.cote === q && b.instant >= 20 * k && (k === 2 || b.instant < 20 * (k + 1))).length;
  f.pieces = [];
  for (const [cote, banc] of [[h, M.bancs.toi], [autre, M.bancs.eux]]) for (const x of banc) if (x.marche) for (let k = 0; k < 3; k++)
    f.pieces.push({ cote, k, cle: x.cle, nom: x.P.nom, ico: x.P.ico, buts: per(k, cote), contre: per(k, cote === 'A' ? 'B' : 'A'), marche: x.marche, n: x.n });
  if (M.intentionsJouees.length) f.duel = { periodes: M.intentionsJouees.map(I => ({ intention: rendre(I) })), toi: h };
  // L'INFIRMERIE : un match de plus pour les blessés d'avant (comme `applyInjuries`), puis ceux de ce soir, datés en matchs de la run.
  const toi = S.toi, reste = RUN.LIGUE.MATCHS + RONDES * 7 - R.matchs.length;
  for (const [p, n] of toi.injured) { if (n <= 1) toi.injured.delete(p); else toi.injured.set(p, n - 1); }
  for (const b of M.blessures) {
    if (b.cote !== h) continue;
    const p = retour.get(b.joueur) || b.joueur, n = b.fini ? reste : b.matchs;
    toi.injured.set(p, n);
    toi.injuriesLog.push({ player: p, games: n, genre: b.genre, at: toi.games + 1, jour: Number.isFinite(toi.jourCourant) ? toi.jourCourant : null, avant: photoAlignement(toi.roster), ...(b.fini ? { fini: true } : {}) });
  }
  laisserTomberLHistoire(S);
  const gagne = M.vainqueur === h, ot = !!(M.prolongation || M.barrage);
  // Tes cartes de ce soir, pour le résultat (JP, 14 déc. 2026 : *clairement identifier si carte effet, et si oui, impact, dans le sommaire*).
  // UNE SEULE BARRE (JP, 14 déc. 2026 : *une seule barre* ; *il perd 45, la nuit rend plus*) : les jambes laissées sur la glace ce soir
  // sont celles de ta saison ; elles reviennent des copies du match à tes joueurs, et `conclure` ne compte pas le soir une deuxième fois.
  for (const [o, k] of M.copies) if (k && typeof k.energie === 'number' && Object.values(S.toi.roster).includes(o)) o.energie = k.energie;
  const cartes = Object.entries(M[h].donne).filter(([, d]) => d.n > 0).map(([cle, d]) => ({ cle, ...d }));
  // Ce que la run garde du match (`nourrirLaRun`, au compte) : son résumé et les charges qui restent à la ceinture.
  const force = { r: resumeDuMatch(M, h), ceinture: { ...M[h].ceinture } };
  return apresLeSifflet(S, { gagne, ot, gf: M.pointage[h], ga: M.pointage[autre], feuille: f, cartes, jambes: true, force }, rendre(Object.fromEntries(Object.entries(M[h].L))));
}

/* ---------- les stats de ta saison, les galons ---------- */
/*
 * CE QUE CHACUN A FAIT CHEZ TOI (`R.stats`, la saison et les séries ; JP, 25 nov. 2026 : *stats super détaillées*), lu dans
 * chaque feuille par le compte du moteur (`compterFeuilles`, le même que le sommaire du match). La clé d'un patineur →
 * `STATS` : ses matchs, buts, passes, tirs, son +/−, ses minutes de punition, mises en échec, tirs bloqués, minutes de glace,
 * points en avantage et en désavantage, buts gagnants. Celle d'un gardien → `STATS_G` : ses départs, victoires, défaites,
 * défaites en prolongation, buts contre, tirs reçus, blanchissages, départs de qualité. Une run gardée avant ce jour-là n'a
 * que les quatre (et les six) premiers : le reste s'y compte de zéro.
 */
export const STATS = { PJ: 0, B: 1, A: 2, T: 3, PM: 4, PUN: 5, ME: 6, BL: 7, TG: 8, PAN: 9, PDN: 10, BG: 11 };
export const STATS_G = { D: 0, V: 1, P: 2, DP: 3, BC: 4, TR: 5, BL: 6, DQ: 7 };
const ligneDeStats = (T, p, n) => { const k = getPlayerKey(p), x = T[k] = T[k] || []; while (x.length < n) x.push(0); return x; };
function compterLesStats(T, f, cote, gagne, ot) {
  const autre = cote === 'A' ? 'B' : 'A', C = compterFeuilles([f]);
  // Les tiens ce soir : tes habillés, et quiconque a marqué, aidé ou tiré de ton côté (le remplaçant de la ligue qui tient une case).
  const miens = new Set([...((f.alignes || {})[cote] || []), ...(f.buts || []).filter(b => b.cote === cote && !b.fusillade).flatMap(b => [b.marqueur, ...(b.passeurs || [])]), ...(f.lancers || []).filter(l => l.cote === cote).map(l => l.tireur)]);
  for (const p of miens) {
    const c = p && p.p !== 'G' && C.get(p);
    if (!c) continue;
    const x = ligneDeStats(T, p, 12);
    [c.gp, c.g, c.a, c.sh, c.pm, c.pim, c.coups, c.blocs, c.toi, c.ppp, c.shp, c.gwg].forEach((v, i) => { x[i] += v; });
    x[STATS.TG] = Math.round(x[STATS.TG] * 100) / 100;
  }
  const g = cote === 'A' ? f.gardienA : f.gardienB;
  if (g) { const x = ligneDeStats(T, g, 8), c = C.get(g); x[0]++; x[gagne ? 1 : ot ? 3 : 2]++; x[4] += butsDe(f, autre); x[5] += tirsTotal(f, autre); x[6] += c.bl; x[7] += c.dq; }
}
/*
 * LA SAISON ET LES SÉRIES À PART (JP, 3 déc. 2026). `R.stats` les additionne, et reste la seule chose gardée : les galons
 * de la saison s'y lisent. Les séries se recomptent de leurs feuilles de match (`R.archives`), par le même compte ; la
 * saison est ce qui reste. Rien de plus à la sauvegarde, et une run gardée avant ce jour-là se sépare aussi. `part` :
 * 'saison' ou 'series' ; autre chose, le tout. Recompté une fois par match joué.
 */
export function statsDe(S, part) {
  const R = S.R, n = `${R.graine}:${R.matchs.length}`;
  if (part !== 'saison' && part !== 'series') return R.stats;
  if (!S.parts || S.parts.n !== n) {
    const series = {}, saison = {};
    R.matchs.forEach((m, k) => {
      const a = m.sorte === 'serie' && (R.archives || [])[k];
      if (!a || a.b.vieux) return;
      const e = relireLArchive(S, a);
      compterLesStats(series, e.feuille, e.cote, e.win, e.feuille.ot);
    });
    for (const [k, x] of Object.entries(R.stats)) {
      // Un patineur a douze chiffres (quatre avant le 25 nov. 2026), un gardien huit (ou six) : seul le +/− descend sous zéro.
      const s = series[k] || [], patineur = x.length !== 8 && x.length !== 6;
      saison[k] = x.map((v, i) => { const d = Math.round((v - (s[i] || 0)) * 100) / 100; return patineur && i === STATS.PM ? d : Math.max(0, d); });
    }
    S.parts = { n, series, saison };
  }
  return S.parts[part];
}
/*
 * LES GALONS (V28, tranche 5b ; docs/refonte-v30-2.md § 3.10) : ce qu'un joueur fait chez toi se grave sur sa carte, au
 * cartable. Le cœur les lit dans la feuille du soir et dans ses stats de la saison ; la coquille les écrit
 * (js/cartable.js `graverAuCartable`). Aucun effet au moteur.
 * QUAND ÇA COMPTE (JP, 17 nov. 2026). Sur 82 matchs, un tour du chapeau se gravait dans 99 % des runs, un jeu blanc dans
 * 96 % : un galon que chaque run grave ne dit plus rien. L'exploit d'un match garde son sens de hockey (trois buts font un
 * chapeau), mais ne se grave que dans un GROS MATCH — le rival, une affiche, une élite avec son enjeu, les séries ; ceux de
 * la saison sont les deux repères du hockey, cinquante buts et cent points. Mesuré sur 128 saisons du bâtisseur : 7,9
 * gravures par run, chaque sorte dans 39 à 73 % des runs (la borne : 4 à 14, et 5 à 85 %).
 */
export const GALONS = { CHAPEAU: 3, GRAND_SOIR: 5, MUR: 40, BUTS: 50, POINTS: 100 };
function galonsDuSoir(S, res, avant) {
  const R = S.R, f = res.feuille, cote = res.cote, miens = new Set(effectifDe(S)), gros = estUnDuel(R.soir);
  const pour = (f.buts || []).filter(x => !x.fusillade && x.cote === cote), contre = butsDe(f, cote === 'A' ? 'B' : 'A');
  const b = new Map(), p = new Map(), plus = (m, j) => { if (j && miens.has(j)) m.set(j, (m.get(j) || 0) + 1); };
  for (const x of pour) { plus(b, x.marqueur); plus(p, x.marqueur); for (const a of x.passeurs || []) plus(p, a); }
  const out = [], graver = (j, type, extra) => out.push({ k: getPlayerKey(j), n: j.n, type, extra });
  for (const [j, n] of p) {
    const nb = b.get(j) || 0, [, b0 = 0, a0 = 0] = avant[getPlayerKey(j)] || [], [, b1, a1] = R.stats[getPlayerKey(j)];
    if (gros && nb >= GALONS.CHAPEAU) graver(j, 'chapeau', nb);
    if (gros && n >= GALONS.GRAND_SOIR) graver(j, 'grandMatch', n);
    if (b0 < GALONS.BUTS && b1 >= GALONS.BUTS) graver(j, 'cinquanteButs', b1);
    if (b0 + a0 < GALONS.POINTS && b1 + a1 >= GALONS.POINTS) graver(j, 'centPoints', b1 + a1);
  }
  // Le but gagnant contre le rival du dernier quart : celui qui met ton club un but devant leur compte final.
  const gagnant = R.soir.sorte === 'rival' && R.quart.n === RUN.QUARTS.length - 1 && res.gagne && pour[contre] ? pour[contre].marqueur : null;
  if (gagnant && miens.has(gagnant)) graver(gagnant, 'bourreau', R.soir.t);
  const g = cote === 'A' ? f.gardienA : f.gardienB, arrets = tirsTotal(f, cote === 'A' ? 'B' : 'A') - contre;
  if (gros && res.gagne && g && miens.has(g)) {
    if (contre === 0) graver(g, 'jeuBlanc', arrets);
    if (arrets >= GALONS.MUR) graver(g, 'mur', arrets);
  }
  return out;
}
/* Les pièces de ton banc qui ont joué ce soir (celles qui ont atteint une marche). */
const piecesJouees = (f, cote) => [...new Set((f.pieces || []).filter(x => x.cote === cote && PIECES[x.cle]).map(x => x.cle))];

/* ---------- conclure : le match compte ---------- */
/*
 * CONCLURE : le classement, les points du quart, les jetons (la victoire, la règle du coach), l'usure des
 * jambes, le départ de ton gardien, les stats, les galons, le journal ; puis les autres matchs de la ligue jusqu'à ce soir,
 * et les jours de repos jusqu'à ton prochain match. Ce qui suit se met en file (`R.suite`) : la pièce d'un rival ou d'une
 * élite battus, les portes d'un gros match gagné, le bilan à la fin du quart. La phase : 'resultat'.
 */
export function conclure(S, res) {
  const R = S.R, c = R.soir, f = res.feuille, serie = c.sorte === 'serie', Q = R.quart, gros = res.duel && !serie;
  const rangAvant = serie || !R.matchs.length ? null : rangDe(S, 0), n = R.matchs.length;
  const pts = serie ? 0 : pointsDuMatch(R, res.gagne, res.ot);
  let jetons = serie ? 0 : res.gagne ? c.jetons : RUN.JETONS_PERDU[res.ot ? 1 : 0];
  // L'élite jouée avec son enjeu (js/actes.js) : gagnée, sa récompense ; perdue, la moitié en jetons et les sonnés.
  const enjeu = c.sorte === 'elite' && !!c.enjeu;
  if (enjeu) jetons = res.gagne ? c.J : -Math.min(R.jetons, perteDeLElite(c.J));
  const regle = REGLES_DU_COACH[R.coach.cle], hockey = !serie && !!regle && regle.lit(chiffresDuSoirDe(f, res.cote));
  const prime = hockey && Q.prime < RUN.PRIME_DU_QUART ? Math.min(regle.jetons, RUN.PRIME_DU_QUART - Q.prime) : 0;
  R.jetons += jetons + prime;
  if (R.sonnes > 0) R.sonnes--;
  if (!serie) for (const [cle, oui] of [['gagner', res.gagne], ['filet', c.filet === 'aux'], ['affiche', c.sorte === 'affiche'], ['rival', c.sorte === 'rival'], ['elite', enjeu]]) if (oui) faireLaMission(R, cle);
  if (enjeu && !res.gagne) R.sonnes = SONNES_ELITE;
  if (!serie) {
    Q.pts += pts; Q.prime += prime;
    if (hockey) Q.hockey++;
    // Le rival ne compte qu'à son propre objectif : ni double aux points, ni parmi « les gros matchs » (la revue du 17 nov.).
    if (gros && !res.gagne) R.relances++;
    if (gros && c.sorte !== 'rival') { Q.grosJoues++; if (res.gagne) Q.grosGagnes++; }
    if (c.sorte === 'affiche') Q.affiches--;
    if (c.sorte === 'rival') Q.rivalBattu = res.gagne;
    compterAuClassement(S, c.visiteur ? c.i : 0, c.visiteur ? 0 : c.i, { gfA: c.visiteur ? res.ga : res.gf, gfB: c.visiteur ? res.gf : res.ga, ot: res.ot }, f);
  }
  // Les jambes : ceux qui ont joué paient leur soir ; ton gardien compte un départ de plus, l'autre souffle.
  if (!res.jambes) depenserEnergie(S.toi, activeLineup(S.toi));
  const gardien = res.cote === 'A' ? f.gardienA : f.gardienB;
  compterLaDetteDuGardien(gardien, res.ga);
  noterDepart(S.toi, gardien);
  S.toi._filetMatch = 'partant';
  const avant = JSON.parse(JSON.stringify(R.stats));
  compterLesStats(R.stats, f, res.cote, res.gagne, res.ot);
  const marqueurs = new Map();
  for (const b of f.buts || []) if (b.cote === res.cote && !b.fusillade && b.marqueur) marqueurs.set(b.marqueur, (marqueurs.get(b.marqueur) || 0) + 1);
  const [etoile, buts] = [...marqueurs].sort((a, b) => b[1] - a[1])[0] || [];
  // Le gars des bonis (V35) : chacun de ses buts chez toi coûte ses jetons ; la caisse jamais sous zéro.
  if (carteDeRun(R) === 'bonis' && !serie) { const g = gars(S), n = g ? [...marqueurs].filter(([p]) => getPlayerKey(p) === getPlayerKey(g)).reduce((t, [, b]) => t + b, 0) : 0; if (n) R.jetons = Math.max(0, R.jetons - n * RUN.BONIS.JETONS); }
  S.journal.push({ feuille: f, jour: n, n: n + 1, cote: res.cote, win: res.gagne, gf: res.gf, ga: res.ga, adv: res.adv.team, gardien });
  if (S.journal.length > GARDES) S.journal.splice(0, S.journal.length - GARDES);
  R.matchs.push({ s: c.s, t: c.t, i: c.i, sorte: c.sorte, q: serie ? RUN.QUARTS.length : Q.n, gagne: res.gagne, ot: res.ot, gf: res.gf, ga: res.ga, visiteur: !!c.visiteur, ...(enjeu ? { enjeu: true } : {}), ...(res.force ? { cartes: true } : {}) });
  // Une blessure de ce soir se date en matchs de la run : les faits d'une histoire la lisent.
  for (const b of S.toi.injuriesLog || []) if (!b.run) { b.at = R.matchs.length; b.run = true; }
  const galons = galonsDuSoir(S, res, avant);
  if (galons.length) R.galons = [...(R.galons || []), ...galons];
  rendreLesPrets(S);
  // La ligue joue jusqu'à ce soir ; puis les jours passent jusqu'à ton prochain match (en séries : deux soirs, un repos).
  let autres = [];
  if (serie) { compterLesPointeurs(R.series.pts = R.series.pts || {}, f); if (R.cartes) recupererEnergie(S.toi, RUN.NUIT_SERIE_BETA); else if ((R.series.moi.w + R.series.moi.l) % 2 === 1) recupererEnergie(S.toi); }
  else {
    const dernier = R.matchs.length >= RUN.LIGUE.MATCHS;
    autres = jouerLaLigueJusqua(S, c.jour);
    if (dernier) jouerLaLigueJusqua(S, S.cedule.length - 1);
    else for (let d = c.jour; d < S.jours[0][R.matchs.length]; d++) recupererEnergie(S.toi, R.cartes ? RUN.NUIT_BETA : ENERGIE_RECUP_JOUR);
  }
  // La feuille de match de ce soir aux archives, à l'indice du match : elle se rouvrira telle quelle, d'un appareil à l'autre.
  R.archives = R.archives || [];
  R.archives[R.matchs.length - 1] = archiver(S, S.journal.at(-1), dernierMatch(S).avant);
  R.apres = { gagne: res.gagne, ot: res.ot, gf: res.gf, ga: res.ga, pts, jetons, prime, s: c.s, t: c.t, sorte: c.sorte, duel: res.duel, visiteur: !!c.visiteur,
    pieces: piecesJouees(f, res.cote), tirs: [tirsTotal(f, res.cote), tirsTotal(f, res.cote === 'A' ? 'B' : 'A')], rang: serie ? null : [rangAvant, rangDe(S, 0)], autres,
    ...(etoile && buts >= 2 ? { etoile: { n: etoile.n, buts } } : {}), ...(galons.length ? { galons } : {}), ...(res.cartes ? { cartes: res.cartes } : {}), offertes: [] };
  rebatir(S);
  // La suite : en séries, la série ; sinon la pièce, les portes, le bilan.
  R.suite = [];
  if (serie) conclureLeMatchDeSerie(S, res);
  else {
    if (res.gagne && (c.sorte === 'rival' || enjeu)) { R.apres.offertes = piecesOffertes(S.toi.perso, R.graine, `${c.sorte}${Q.n}`); R.suite.push('piece'); }
    if (gros && res.gagne) {
      ouvrirLesPortes(S, { bande: c.sorte === 'rival' ? RUN.PORTES_HAUTES : bandeAutourDe(res.adv), affronte: c, cle: `m${c.k}` });
      R.suite.push('portes');
    }
    if (R.cartes && gros && res.gagne && (RUN.COMPTOIR.AFFICHES || c.sorte !== 'affiche')) { R.comptoir = offreDuComptoir(S); R.suite.push('comptoir'); }
    if (R.matchs.length >= Q.fin) { faireLeBilan(S); R.suite.push('bilan'); }
  }
  // LA BÊTA (V35, question 15) : « Une carte de plus » pour un gros match gagné aux cartes ; à la run, jamais à la collection.
  if (R.cartes && res.duel && res.gagne) gagnerLeBonus(R, 'plus');
  // Le match à cartes nourrit la run : ses charges jouées, ses maudites, ses cartes qui grandissent.
  if (res.force) nourrirLaRun(R, res.force);
  R.hVue = null; S.histoire = undefined; delete R.conversion;
  R.soir = null; delete R.enCours;
  R.phase = 'resultat';
  figer(S);
  return R.phase;
}
/*
 * TON DERNIER MATCH, tel qu'il s'est joué (JP, 25 nov. 2026 : le direct le rejoue, le résultat en fait le sommaire) : sa
 * feuille, les deux clubs dans l'ordre de la feuille (A jouait chez lui), et `avant` — les buts et les passes de chacun
 * avant ce match (dans la saison ; en séries, dans les séries), pour dire « (12e) » après un marqueur. Rien pour une run
 * gardée avant ce jour-là, dont la feuille n'est pas au complet.
 */
export function dernierMatch(S) {
  const R = S.R, e = S.journal.at(-1);
  if (!e || !e.feuille.tirs || e.feuille.reduite || !e.adv) return null;
  const f = e.feuille, serie = R.matchs.at(-1).sorte === 'serie', avant = new Map();
  // Les buts et les passes de chacun jusqu'à ce match compris : en séries, ceux des séries ; en saison, les tiens dans tes stats, les leurs à la ligue.
  const jusquIci = (p, mien) => { const k = getPlayerKey(p), x = R.stats[k] || []; return serie ? (R.series.pts || {})[k] || [] : mien ? [x[STATS.B], x[STATS.A]] : R.ligue.pts[k] || []; };
  for (const cote of ['A', 'B']) for (const p of [...f.alignes[cote], cote === 'A' ? f.gardienA : f.gardienB]) if (p && p.p !== 'G') { const [g = 0, a = 0] = jusquIci(p, cote === e.cote); avant.set(p, { g, a, pts: g + a }); }
  for (const b of f.buts) if (!b.fusillade) for (const [p, k] of [[b.marqueur, 'g'], ...(b.passeurs || []).map(q => [q, 'a'])]) { const c = avant.get(p); if (c) { c[k]--; c.pts--; } }
  return { f, A: e.cote === 'A' ? S.toi : e.adv, B: e.cote === 'A' ? e.adv : S.toi, avant };
}
/*
 * UN MATCH PASSÉ, par son indice dans `R.matchs` (JP, 25 nov. 2026 : *la feuille de match, partout*) : sa feuille de match
 * relue des archives, les deux clubs dans l'ordre de la feuille, `avant` comme au dernier match, et `e` (sa tête : le
 * numéro du match, ton côté, le pointage). Rien pour un match d'une run gardée avant les archives.
 */
export function matchPasse(S, k) {
  const a = (S.R.archives || [])[k];
  if (!a || a.b.vieux || !a.adv) return null;
  const e = relireLArchive(S, a);
  return e.adv ? { e, f: e.feuille, A: e.cote === 'A' ? S.toi : e.adv, B: e.cote === 'A' ? e.adv : S.toi, avant: e.feuille.avant } : null;
}
/*
 * UN JOUEUR DE LA RUN, PAR SA CLÉ (JP, 25 nov. 2026 : la fiche qu'un nom ouvre) : le tien d'abord, un prêt compris, sinon
 * celui d'un club de la ligue. Rend { p, club } — `club` : 0 chez toi, l'indice de son club sinon.
 */
export function joueurDeLaRun(S, cle) {
  const mien = Object.values(S.roster).find(p => p && getPlayerKey(p) === cle);
  if (mien) return { p: mien, club: 0 };
  for (let i = 0; i < S.ligue.length; i++) { const p = S.ligue[i].pool.find(q => getPlayerKey(q) === cle); if (p) return { p, club: i + 1 }; }
  return null;
}
/*
 * SES DERNIERS MATCHS CHEZ TOI, lus dans le journal gardé (ses `GARDES` derniers), le plus récent d'abord : le numéro du
 * match, l'adversaire, le pointage, ses buts et ses passes ; pour un gardien, les buts que ton club a accordés.
 */
export function derniersMatchsDe(S, p, n = 10) {
  const G = p.p === 'G';
  return S.journal.filter(e => (G ? e.gardien === p : e.feuille.alignes[e.cote].includes(p))).slice(-n).reverse().map(e => {
    const buts = e.feuille.buts.filter(b => !b.fusillade);
    return { n: e.n, adv: e.adv, gf: e.gf, ga: e.ga, gagne: e.win, b: buts.filter(b => b.marqueur === p).length, a: buts.filter(b => (b.passeurs || []).includes(p)).length, bc: buts.filter(b => b.cote !== e.cote).length };
  });
}
/*
 * CONTINUER : la phase d'après, dans l'ordre de la file ; vide, le bureau (ou le tableau des séries, ou la fin). Du
 * résultat, d'une pièce réglée, des portes réglées.
 */
export function continuer(S) {
  const R = S.R;
  if (R.fin) R.phase = 'fin';
  else if (R.suite.length) {
    R.phase = R.suite.shift();
    if (R.phase === 'piece' && !(R.apres.offertes || []).length) return continuer(S);
    if (R.phase === 'comptoir' && !comptoirPayable(R)) { R.comptoir = null; return continuer(S); }
  }
  else R.phase = R.series ? 'series' : 'bureau';
  naitreLeSoir(S);
  figer(S);
  return R.phase;
}

/* ---------- le bilan du quart, le marché (§ 3.4) ---------- */
/*
 * LE BILAN : les trois objectifs, tenus ou non ; deux manqués coûtent un cœur ; à zéro, le proprio te congédie. Les
 * médailles du quart : l'avoir joué, le bilan tenu, le rival battu.
 */
function faireLeBilan(S) {
  const R = S.R, Q = R.quart, objectifs = Q.objectifs.map(o => ({ ...o, ...etatDeLObjectif(S, o) }));
  // Au dernier quart, être des seize suffit : le proprio ne congédie pas un club qui fait les séries.
  const qualifie = Q.n === RUN.QUARTS.length - 1 && rangDe(S, 0) <= RUN.LIGUE.PLACES;
  // Un proprio « lousse » (V33, la première run ; JP : *club poche, mais proprio lousse*) se contente de `tenir` objectifs sur trois.
  const tenus = objectifs.filter(o => o.tenu).length, tenu = tenus >= controleDe(R).tenir || qualifie;
  const medailles = (tenu ? MEDAILLES_ACTE.passe : RUN.MEDAILLES_QUART_JOUE) + (Q.rivalBattu ? MEDAILLES_ACTE.rival : 0);
  if (!tenu) R.coeurs--;
  const rival = R.ligue.clubs[Q.rival - 1];
  // LA BÊTA (V35, question 15) : « Le coup de pouce » pour un objectif tenu à la fin du quart.
  if (R.cartes && tenu) gagnerLeBonus(R, 'garantie');
  R.quarts.push({ n: Q.n, objectifs, tenus, tenu, coeur: !tenu, pts: Q.pts, rang: rangDe(S, 0), rival: !!Q.rivalBattu, s: rival.s, t: rival.t, medailles });
}
/* Après le bilan : congédié, la run finit ; sinon le marché du quart (une pièce parmi trois, une carte à monter). */
export function apresLeBilan(S) {
  const R = S.R;
  if (R.coeurs <= 0) return finir(S, 'congedie');
  R.marche = { pieces: piecesOffertes(S.toi.perso, R.graine, `marche${R.quart.n}`), piece: false, montee: false };
  R.phase = 'marche';
  figer(S);
  return R.phase;
}
/* La pièce de banc du marché : une seule, une parmi trois ; banc plein, `sort` part. */
export function acheterLaPiece(S, cle, sort = null) {
  const R = S.R, M = R.marche;
  if (!M || M.piece || !M.pieces.includes(cle) || R.jetons < PRIX_PIECE || (R.banc.length >= CASES_DU_BANC && !R.banc.includes(sort))) return false;
  R.jetons -= PRIX_PIECE; M.piece = true; faireLaMission(R, 'marche');
  R.banc = poserLaPiece(R.banc, cle, sort);
  rebatir(S); figer(S);
  return true;
}
/* Monter une carte d'une édition (js/rarete.js `EDITIONS`) : le moteur la lit dès ce soir. */
export const editionDe = p => (p._carte && p._carte.rar) || EDITIONS[0];
/*
 * AU MARCHÉ, MONTER UNE CARTE (V29, tranche 1 ter ; JP, 14 nov. 2026 : « 20 jetons, une par marché »). `aMonter` : tes
 * signés qui peuvent encore monter, ceux qui avancent le plus ton banc d'abord — une marche gagnée, puis le chemin fait
 * vers le seuil d'après, puis la cote ; pour chacun, ce que sa carte montée ajoute à chaque pièce (`gains`). Pur.
 */
export function aMonter(S) {
  const R = S.R, signes = signesDe(S), comptes = R.banc.map(cle => [cle, compteDe(cle, signes)]);
  return signes.filter(p => EDITIONS.indexOf(editionDe(p)) < EDITIONS.length - 1).map(p => {
    const avant = R.banc.map(cle => apportDe(cle, p)), avait = '_carte' in p, sauve = p._carte;
    p._carte = { rar: EDITIONS[EDITIONS.indexOf(editionDe(p)) + 1] };
    const apres = R.banc.map(cle => apportDe(cle, p));
    if (avait) p._carte = sauve; else delete p._carte;
    const gains = comptes.map(([cle], i) => ({ cle, d: apres[i] - avant[i] })).filter(x => x.d > 0);
    const note = comptes.reduce((a, [cle, n], i) => { const d = apres[i] - avant[i], suivant = seuilSuivant(cle, n); return a + (marcheDe(cle, n + d) - marcheDe(cle, n)) * 100 + (suivant != null && d > 0 ? d / (suivant - n) : 0); }, 0);
    return { p, gains, note };
  }).sort((a, b) => b.note - a.note || v(b.p) - v(a.p));
}
export function monterAuMarche(S, p) {
  const R = S.R, M = R.marche, k = EDITIONS.indexOf(editionDe(p));
  if (!M || M.montee || R.jetons < RUN.MONTER || !signesDe(S).includes(p) || k >= EDITIONS.length - 1) return false;
  R.jetons -= RUN.MONTER; M.montee = true; faireLaMission(R, 'marche');
  p._carte = { rar: EDITIONS[k + 1] };
  rebatir(S); figer(S);
  return true;
}
/*
 * LE RENFORT ENTRE LES RONDES (JP, 19 déc. 2026, sur carte : *un renfort entre les rondes*) : à la feuille du premier match
 * de chaque ronde après la première, après l'histoire de ronde, le marché du quart se rouvre une fois — une pièce de banc
 * parmi trois, une carte à monter, payées des jetons qui restent (ceux qui restent encore à la fin deviennent des médailles,
 * comme avant). « Au combat » l'ouvre d'abord ; le quitter ramène à la feuille.
 */
export const renfortDu = S => { const R = S.R, X = R.series; return !!X && R.phase === 'feuille' && X.ronde > 0 && !X.moi.w && !X.moi.l && X.renfort !== X.ronde; };
export function ouvrirLeRenfort(S) {
  const R = S.R, X = R.series;
  if (!renfortDu(S)) return false;
  R.marche = { pieces: piecesOffertes(S.toi.perso, R.graine, `renfort${X.ronde}`), piece: false, montee: false, ronde: X.ronde };
  R.phase = 'marche';
  figer(S);
  return true;
}
/*
 * LE COMPTOIR D'APRÈS-MATCH (V42, docs/refonte-v42-petit-marche.md ; JP, 21 déc. 2026 : *un petit marché après chaque gros match
 * gagné* ; le choix 1 du devis, retenu par l'assistant par délégation de JP le 22 déc.). Dans la bêta, après un gros match gagné
 * en saison (le rival, une affiche, l'élite jouée avec son enjeu), après les portes : deux cartes de la banque au niveau de ton
 * quart (le tirage de la pochette Bronze, `etageDeLaPochette`), la première couvrant un moment de hockey que ton paquet n'a pas
 * quand le tirage en a une, à `COMPTOIR.CARTE` jetons ; ou une maudite de ton paquet chassée, à `COMPTOIR.MAUDITE`. Un seul
 * achat, facultatif : « Continuer » ne coûte rien. La carte achetée est à la run (`R.achetees`), au paquet s'il a de la place.
 * Rien ne va à la collection : le tirage passe par une collection jetable, et aucun bonus de la run ne s'y consomme.
 */
function offreDuComptoir(S) {
  const R = S.R, C = RUN.COMPTOIR, p = paquetDe(R);
  const tires = tirerLesCartes(collectionNeuve(), generateur(`run:${R.graine}:comptoir:${R.matchs.length}`), { n: C.TIRAGE, plancher: 1, ...etageDeLaPochette(R, 'j:bronze') });
  // Une carte que la run a déjà en deux exemplaires ne s'achète pas : elle ne pourrait pas entrer au paquet.
  const cles = [...new Set(tires.filter(x => x.cle).map(x => x.cle))].filter(k => (p[k] || 0) < COLLECTION.PAR_CARTE);
  const vides = momentsSansCarte(cartesAuPaquet(R)), couvre = cles.find(k => couvreUnDe(k, vides));
  const cartes = [...(couvre ? [couvre] : []), ...cles.filter(k => k !== couvre)].slice(0, C.CARTES);
  const maudite = Object.keys(R.maudites || {}).find(k => R.maudites[k] > 0) || null;
  return { cartes, maudite, pris: null };
}
/* Le comptoir s'ouvre-t-il ? Un article à vendre, et tes jetons paient le moins cher (jamais un écran à fermer pour rien). */
const comptoirPayable = R => { const O = R.comptoir, C = RUN.COMPTOIR; if (!O) return false; const prix = [...(O.cartes.length ? [C.CARTE] : []), ...(O.maudite ? [C.MAUDITE] : [])]; return prix.length > 0 && R.jetons >= Math.min(...prix); };
/* Acheter au comptoir : `quoi`, l'indice d'une carte offerte, ou 'maudite'. Un seul achat. */
export function acheterAuComptoir(S, quoi) {
  const R = S.R, O = R.comptoir, C = RUN.COMPTOIR;
  if (R.phase !== 'comptoir' || !O || O.pris) return false;
  if (quoi === 'maudite') {
    if (!O.maudite || !(R.maudites || {})[O.maudite] || R.jetons < C.MAUDITE) return false;
    const m = { ...R.maudites }; if (--m[O.maudite] <= 0) delete m[O.maudite]; R.maudites = m;
    R.jetons -= C.MAUDITE; O.pris = 'maudite';
  } else {
    const cle = O.cartes[Number(quoi)];
    if (!cle || R.jetons < C.CARTE) return false;
    const A = { ...(R.achetees || {}) }; A[cle] = (A[cle] || 0) + 1; R.achetees = A;
    O.auPaquet = ajouterAuPaquet(R, cle);
    R.jetons -= C.CARTE; O.pris = cle;
  }
  figer(S);
  return true;
}
/* Quitter le comptoir : la suite d'après-match reprend (le bilan, ou le bureau). */
export function quitterLeComptoir(S) {
  S.R.comptoir = null;
  return continuer(S);
}
/* Quitter le marché : le quart suivant s'ouvre ; après le quatrième, les séries si tu es des seize, sinon la run finit. Le renfort, lui, ramène au match. */
export function quitterLeMarche(S) {
  const R = S.R, n = R.quart.n;
  if (R.marche && R.marche.ronde != null) { R.series.renfort = R.marche.ronde; R.marche = null; allerAuMatchDeSerie(S); return R.phase; }
  R.marche = null;
  if (n < RUN.QUARTS.length - 1) ouvrirLeQuart(S, n + 1);
  else if (rangDe(S, 0) <= RUN.LIGUE.PLACES) ouvrirLeTableauDesSeries(S);
  else return finir(S, 'saison');
  figer(S);
  return R.phase;
}

/* ---------- finir la saison (JP, 22 déc. 2026) ---------- */
/*
 * LES SÉRIES PERDUES D'AVANCE : seize clubs ont déjà plus que tout ce que tu peux encore faire, chaque match qui te reste
 * gagné au meilleur prix. Les points d'un club ne descendent jamais : ce qu'il a ce soir, il l'aura au bout. Une égalité
 * ne compte pas (le bris pourrait te sourire) ; au pourcentage, chacun est lu sur ses 82 matchs. Pur.
 */
export function seriesPerdues(S) {
  const R = S.R;
  if (!R.ligue || R.series || R.fin) return false;
  const F = R.ligue.fiches, N = RUN.LIGUE.MATCHS, regle = regleDeSaison(R), [v, vp] = regle.points, sur = regle.tri === 'pourcentage' ? N : 1;
  const joues = F[0][0] + F[0][1] + F[0][2], max = (pointsDe(F[0], R) + Math.max(v, vp) * (N - joues)) / sur;
  return F.slice(1).filter(f => pointsDe(f, R) / sur > max).length >= RUN.LIGUE.PLACES;
}
/* Ta chance de ce soir telle que « Ce soir » la compte (js/run-jeu.js `compterLaChance`) : `TRANCHES` tranches de `TRANCHE` matchs. */
export const CHANCE_DU_SOIR = { TRANCHES: 4, TRANCHE: 30 };
function chanceComptee(S) {
  let v = 0, n = 0;
  for (let k = 0; k < CHANCE_DU_SOIR.TRANCHES; k++) { const r = chanceCeSoir(S, { n: CHANCE_DU_SOIR.TRANCHE, tranche: k }); v += r.v; n += r.n; }
  return { v, n };
}
/*
 * UN PAS DU SAUT (JP, 22 déc. 2026, sur carte : *comme « Simuler » chaque soir*) : ce que l'écran ferait si on touchait,
 * soir après soir, le bouton qui ne prend rien. La vue du quart, lue ; ta chance, comptée comme Ce soir la compte ; le
 * match simulé (« Simuler », « Au combat » ; un gros match de la bêta, aux cartes, laissé au coach à chaque arrêt, comme
 * « Mise en jeu » sans carte) — l'histoire du matin tombe sans réponse, comme quand le match part sans qu'on l'ouvre ; un
 * trou, « Personne » au ballottage ; la pièce, « Passer » ; les portes, « Passer » (ses jetons), une pochette « Ne rien
 * garder » ; le bilan du proprio, tel quel (un cœur peut tomber, le congédiement finit la run) ; le marché, « Continuer ».
 * Les affiches posées d'avance se jouent, puisque le soir naît en affiche. Rend faux quand il n'y a plus rien à sauter.
 */
export function pasDuSaut(S) {
  const R = S.R;
  if (R.phase === 'fin' || R.series || R.enCours) return false;
  switch (R.phase) {
    case 'bureau': {
      if (R.quart && !R.quart.lu) { lireLeQuart(S); return true; }
      if (!R.soir) return false;
      if (!R.soir.chance) ecrireLaChance(S, chanceComptee(S));
      if (ouvrirLeBallottage(S, { match: true })) return true;
      if (R.cartes && estUnDuel(R.soir)) {
        if (!entamerLeMatch(S, paquetDuMatch(R), R.charges || {})) return false;
        const M = matchACartes(S);
        for (let garde = 0; !M.fini && garde < 200; garde++) { noterLeGeste(S, M, { carte: 'coach' }); avancer(M, 'coach'); }
        conclure(S, resDuMatchACartes(S, M));
      } else conclure(S, jouerLeMatch(S));
      return true;
    }
    case 'ballottage': reclamer(S, null); return true;
    case 'resultat': continuer(S); return true;
    case 'piece': pieceReglee(S); return true;
    case 'portes': if (!R.portes.pochette) passerLesPortes(S); apresLesPortes(S); return true;
    case 'bilan': apresLeBilan(S); return true;
    case 'marche': quitterLeMarche(S); return true;
    case 'comptoir': quitterLeComptoir(S); return true;
    default: return false;
  }
}
/* Tout le saut, d'un trait (les juges ; l'écran, lui, avance pas à pas pour se redessiner). Rend le nombre de pas. */
export function finirLaSaison(S) {
  if (!seriesPerdues(S)) return 0;
  let n = 0;
  while (n < 4000 && pasDuSaut(S)) n++;
  return n;
}

/* ---------- les portes et la signature (§ 3.4, § 3.5) ---------- */
/*
 * OUVRIR LES PORTES : `PORTES` vrais vestiaires de la bande, dont toujours le club affronté ; jamais deux fois le même.
 * `R.portes` : { clubs: [{ s, t }], bande, cle, tour } ; `tour` monte à chaque relance.
 */
function ouvrirLesPortes(S, { bande, affronte = null, cle, tour = 0, payees = 0 }) {
  const R = S.R, a = affronte && tour === 0 ? clubDe(S, affronte) : null;
  const pris = new Set(a ? [cleDuClub(a)] : []), clubs = a ? [a] : [];
  const pool = dansLaBande(S.clubs, bande);
  for (let k = 0; clubs.length < controleDe(R).offerts && k < 40; k++) {
    const c = pigeDans(pool, R.graine, 'porte', cle, tour, k);
    if (c && !pris.has(cleDuClub(c))) { pris.add(cleDuClub(c)); clubs.push(c); }
  }
  R.portes = { clubs: clubs.map(c => ({ s: c.s, t: c.t })), bande, cle, tour, affronte: a ? cleDuClub(a) : null, ...(payees ? { payees } : {}) };
  tirerLesOfferts(S);
}
/*
 * TROIS JOUEURS, UN PAR VESTIAIRE (JP, 26 nov. 2026 : *trois joueurs au lieu de trois clubs*). Derrière chaque porte, un seul
 * joueur t'est tendu : tiré selon la rareté (`RUN.RARETE_DES_OFFERTS` : un peu plus de bons joueurs que dans ton cartable) parmi ceux du club qui tiennent dans ton espace
 * et que tu n'as jamais eus. Un club où personne ne tient ne tend personne.
 */
/* Voir d'avance (V33) : le plus haut niveau qu'un club te tendrait s'il tombait ce soir (son vestiaire, sous ton espace, sans ceux déjà vus). */
export function ceQuIlTendrait(S, c) {
  const club = clubDe(S, c), vus = new Set(S.R.vus);
  const l = club ? club.pool.filter(p => !vus.has(getPersonKey(p)) && tient(S, p)).map(p => niveauDe(p, S.donnees.shard(p.s).players)) : [];
  return l.length ? Math.max(...l) : null;
}
function tirerLesOfferts(S) {
  const R = S.R, P = R.portes, vus = new Set(R.vus);
  const course = p => -Math.log(Math.max(1e-9, hache(R.graine, 'offert', P.cle, P.tour, getPlayerKey(p)))) / (RUN.RARETE_DES_OFFERTS[Math.max(0, niveauDe(p, S.donnees.shard(p.s).players))] || 1);
  P.offerts = P.clubs.map(c => { const l = clubDe(S, c).pool.filter(p => !vus.has(getPersonKey(p)) && tient(S, p)).sort((a, b) => course(a) - course(b) || (getPlayerKey(a) < getPlayerKey(b) ? -1 : 1)); return l[0] ? getPlayerKey(l[0]) : null; });
}
/* La bande des portes d'un gros match gagné : autour de la hauteur du club battu parmi tous les clubs (un gros club battu ouvre de meilleurs vestiaires). */
const bandeAutourDe = club => { const [a, b] = RUN.PORTES_AUTOUR, bas = Math.max(RUN.PORTES_PLANCHER, Math.min(0.85, club.rang + a)); return [bas, Math.min(1, Math.max(bas + 0.15, club.rang + b))]; };
/* Qui peut sortir pour lui : ceux de son groupe (avant, défenseur, gardien), parmi tes vingt-trois. */
export const sortantsPour = (S, p) => effectifDe(S).filter(x => groupeDe(x) === groupeDe(p));
/* Ta masse si `p` entre et `sortant` part : la part `RACHAT` de son salaire se libère, le reste reste au plafond. */
export function masseApres(S, p, sortant, { geste = false } = {}) {
  const cas = CASES.find(s => S.roster[s.i] === sortant), g = gesteOk(S, geste) ? gesteDeSignature(S).cle : null;
  const reste = (g === 'adoucissant' ? RUN.ADOUCIR.RESTE : 1 - RUN.RACHAT) * prixDe(S, sortant);
  if (!cas) return masseDe(S) - prixDe(S, sortant) + reste + prixDe(S, p) * (g === 'boni' ? RUN.BONI.PART : 1);
  const A = S.R.allege, k = getPlayerKey(p);
  if (g === 'boni') S.R.allege = { ...(A || {}), [k]: RUN.BONI.PART };
  S.roster[cas.i] = p;
  const m = masseDe(S);
  S.roster[cas.i] = sortant;
  if (g === 'boni') { if (A) S.R.allege = A; else delete S.R.allege; }
  return m + reste;
}
/* Ce que celui qui sort laisse au plafond, le geste compris. */
export const resteDe = (S, sortant, { geste = false } = {}) => (gesteOk(S, geste) && gesteDeSignature(S).cle === 'adoucissant' ? RUN.ADOUCIR.RESTE : 1 - RUN.RACHAT) * prixDe(S, sortant);
/* Il tient dans ton espace s'il existe quelqu'un de son groupe dont la sortie le fait passer sous le plafond. */
export const tient = (S, p) => sortantsPour(S, p).some(x => masseApres(S, p, x) <= S.R.plafond || masseApres(S, p, x, { geste: true }) <= S.R.plafond);
/*
 * CE QU'UNE PORTE TEND : le joueur tiré de son club (`tirerLesOfferts`) ; `tient` dit s'il passe sous ton plafond. Sans club :
 * la pochette ouverte, ses joueurs que tu n'as jamais eus, les plus forts d'abord.
 */
export function vestiaireDe(S, x) {
  const club = clubDe(S, x), vus = new Set(S.R.vus), offerts = club && S.R.portes && S.R.portes.offerts;
  return (club ? club.pool.filter(p => !offerts || offerts.includes(getPlayerKey(p))) : S.pochette || []).filter(p => !vus.has(getPersonKey(p))).sort((a, b) => v(b) - v(a)).map(p => ({ p, tient: tient(S, p) }));
}
/*
 * SIGNER : l'arrivant prend la case de celui qui sort ; la part du salaire de celui-ci qui ne se libère pas reste au
 * plafond pour la run (`R.mort`). `auMieux` (les robots) : tout l'alignement refait. Rend faux si le plafond ne tient pas.
 * À L'ÉCRAN, RIEN D'AUTRE NE BOUGE (JP, 3 déc. 2026 : *je me sens pas vraiment en contrôle ou informé* ; défait « signer
 * range l'alignement au mieux » du 25 nov.) : l'échange dit d'avance où il jouera (`caseApresSignature`), et l'Alignement
 * garde « Ranger au mieux » (`rangerAuMieux`) pour qui le veut.
 */
export function signer(S, p, sortant, { auMieux = false, geste = false } = {}) {
  const R = S.R, cas = CASES.find(s => S.roster[s.i] === sortant), g = gesteOk(S, geste) ? gesteDeSignature(S) : null;
  if (!cas || groupeDe(p) !== groupeDe(sortant) || masseApres(S, p, sortant, { geste: !!g }) > R.plafond) return false;
  const neuf = copie(p);
  R.mort += resteDe(S, sortant, { geste: !!g });
  if (g) { R.jetons -= g.jetons; if (g.cle === 'boni') R.allege = { ...(R.allege || {}), [getPlayerKey(p)]: RUN.BONI.PART }; }
  S.roster[cas.i] = neuf;
  S.toi.injured.delete(sortant);
  R.vus.push(getPersonKey(p));
  R.anciens.push(getPlayerKey(sortant));
  R.derniere = { sort: getPlayerKey(sortant), entre: getPlayerKey(neuf) };
  if (R.phase === 'portes' && !(R.portes && R.portes.pochette)) faireLaMission(R, 'signer');
  if (auMieux) rangerSousLePlafond(S);
  rebatir(S);
  return true;
}
/*
 * LA SÉQUENCE DE SA VIE (V35, docs/refonte-v35-maths-a.md ; JP, 14 déc. 2026 : *Dale Weise premier buteur après dix matchs* ;
 * *tu dois choisir quand tu actives* ; 16 déc. : *une carte de run, au départ*). Une fois dans la run, sur un patineur que tu
 * tiens à l'Alignement : `RUN.SEQUENCE` matchs habillés d'avance, puis la dette (`DETTE`, js/sim.js). `sequencePour` dit ce
 * qu'elle lui donnerait : son vrai rythme, celui de l'avance, et si elle sert (un marqueur déjà à ce rythme n'y gagne rien).
 * Deux sœurs sur la même règle, chacune une carte de run : LE TRIO DE L'HEURE (`RUN.TRIO` matchs pour les attaquants d'un
 * trio, chacun sa dette) et LE SUBSTITUT QUI VOLE LE FILET (`RUN.SUBSTITUT` départs d'un gardien, `DETTE_G`, js/sim.js).
 * `R.sequence` dit que la carte a servi, quelle qu'elle soit ; `eux` : ceux qui reçoivent l'avance.
 */
export function sequencePour(S, i) {
  const R = S.R, p = i != null ? S.roster[i] : null, k = carteDeRun(R);
  if (!['sequence', 'trio', 'substitut'].includes(k) || R.sequence || R.enCours || !p || p._dette || (p.p === 'G') !== (k === 'substitut')) return null;
  const vrai = rythmeVrai(p);
  if (k === 'sequence') return { cle: k, p, vrai, rythme: DETTE.rythme, matchs: RUN.SEQUENCE, eux: [p], sert: vrai < DETTE.rythme };
  // Le substitut qui vole le filet : `gain`, la part de ses buts accordés que l'avance lui épargne.
  if (k === 'substitut') { const gain = 1 - avanceDuGardien(p); return { cle: k, p, gain, matchs: RUN.SUBSTITUT, eux: [p], sert: gain >= 0.02 }; }
  // Le trio de l'heure : les attaquants habillés de son trio à qui l'avance sert ; un marqueur déjà à ce rythme n'y gagne ni n'y doit rien.
  const s = SLOTS.find(c => c.i === i), eux = s && s.group === 'F' && !s.scratch ? SLOTS.filter(c => c.group === 'F' && !c.scratch && c.unit === s.unit).map(c => S.roster[c.i]).filter(q => q && q.p !== 'G' && !q._dette && rythmeVrai(q) < DETTE.rythme) : [];
  return s && s.group === 'F' && !s.scratch ? { cle: k, p, vrai, rythme: DETTE.rythme, matchs: RUN.TRIO, eux, sert: eux.length >= 2 } : null;
}
export function poserLaSequence(S, i) {
  const x = sequencePour(S, i);
  if (!x || !x.sert) return false;
  for (const q of x.eux) q._dette = { n: x.matchs, du: 0 };
  S.R.sequence = getPlayerKey(x.p);
  figer(S);
  return true;
}
/*
 * LA SIGNATURE DÉFAITE ET L'ÉCHANGE (V35, mécanique neuve 14 ; JP, 12 déc. 2026 : *par les portes, sans club*) : aucun club de
 * ta ligue ne reçoit personne. Le contrat déchiré ramène ton dernier sorti à la case de celui qui l'avait remplacé (une fois,
 * au bureau) : ce que le revenant laissait au plafond s'efface, celui qui repart y laisse sa part. L'échange du siècle fait
 * sortir ton meilleur joueur pour signer d'un coup les trois joueurs tendus aux portes (une fois) ; les deux autres places,
 * les plus faibles de leur groupe. Le plafond tient, sinon la carte ne se joue pas.
 */
export function dechirable(S) {
  const R = S.R, D = R.derniere;
  if (carteDeRun(R) !== 'dechire' || R.dechire || !D || R.phase !== 'bureau') return null;
  const cas = CASES.find(s => S.roster[s.i] && getPlayerKey(S.roster[s.i]) === D.entre), revient = S.trouver(D.sort);
  if (!cas || !revient) return null;
  const repart = S.roster[cas.i], gel = (1 - RUN.RACHAT);
  S.roster[cas.i] = revient;
  const masse = masseDe(S) - gel * prixDe(S, revient) + gel * prixDe(S, repart);
  S.roster[cas.i] = repart;
  return masse <= R.plafond ? { revient, repart, cas, masse } : null;
}
export function dechirer(S) {
  const R = S.R, d = dechirable(S);
  if (!d) return false;
  const gel = 1 - RUN.RACHAT;
  R.mort = Math.max(0, R.mort - gel * prixDe(S, d.revient)) + gel * prixDe(S, d.repart);
  S.roster[d.cas.i] = copie(d.revient);
  S.toi.injured.delete(d.repart);
  R.anciens.push(getPlayerKey(d.repart));
  R.dechire = true; R.derniere = null;
  rebatir(S); figer(S);
  return true;
}
/* Qui sort pour qui : le meilleur pour l'un des trois tendus de son groupe, les plus faibles de leur groupe pour les deux autres. */
export function echangeDuSiecle(S) {
  const R = S.R, P = R.portes;
  if (carteDeRun(R) !== 'siecle' || R.siecle || R.phase !== 'portes' || !P || P.pochette || !P.offerts) return null;
  const tendus = P.offerts.map(k => k && S.trouver(k)).filter(Boolean);
  if (tendus.length < 3) return null;
  const miens = effectifDe(S), meilleur = miens.reduce((m, p) => (!m || v(p) > v(m) ? p : m), null);
  const pourLui = tendus.find(p => groupeDe(p) === groupeDe(meilleur));
  if (!pourLui) return null;
  const paires = [[pourLui, meilleur]], pris = new Set([meilleur]);
  for (const p of tendus.filter(x => x !== pourLui)) {
    const q = miens.filter(x => !pris.has(x) && groupeDe(x) === groupeDe(p)).sort((a, b) => v(a) - v(b))[0];
    if (!q) return null;
    pris.add(q); paires.push([p, q]);
  }
  const cases = paires.map(([, q]) => CASES.find(s => S.roster[s.i] === q));
  paires.forEach(([p], n) => { S.roster[cases[n].i] = p; });
  const masse = masseDe(S) + paires.reduce((t, [, q]) => t + (1 - RUN.RACHAT) * prixDe(S, q), 0);
  paires.forEach(([, q], n) => { S.roster[cases[n].i] = q; });
  return masse <= R.plafond ? { paires, masse, jetons: RUN.SIECLE } : null;
}
export function faireLEchangeDuSiecle(S) {
  const R = S.R, e = echangeDuSiecle(S);
  if (!e) return false;
  for (const [p, q] of e.paires) {
    const cas = CASES.find(s => S.roster[s.i] === q);
    R.mort += (1 - RUN.RACHAT) * prixDe(S, q);
    S.roster[cas.i] = copie(p);
    S.toi.injured.delete(q);
    R.vus.push(getPersonKey(p));
    R.anciens.push(getPlayerKey(q));
  }
  R.jetons += e.jetons;
  R.siecle = true;
  rebatir(S);
  return true;
}
/* Où l'arrivant jouera, sans rien signer : la case de celui qui sort, et avec qui. */
export function caseApresSignature(S, p, sortant) {
  const cas = CASES.find(s => S.roster[s.i] === sortant);
  if (!cas) return null;
  const r = { ...S.roster, [cas.i]: p }, s = cas;
  return { cas: s, avec: s.scratch || s.group === 'G' ? [] : HABILLES.filter(x => x.group === s.group && x.unit === s.unit && x !== s).map(x => r[x.i]).filter(Boolean) };
}
/* Tout l'alignement refait, sauf si le club-école ferait alors déborder le plafond : on garde l'alignement d'avant. */
function rangerSousLePlafond(S) {
  const avant = CASES.map(s => S.roster[s.i]), r = autoRoster(effectifDe(S), new Set(), { parClub: false });
  for (const s of CASES) S.roster[s.i] = r[s.i] || null;
  if (masseDe(S) <= S.R.plafond) return true;
  CASES.forEach((s, n) => { S.roster[s.i] = avant[n]; });
  return false;
}
export function rangerAuMieux(S) {
  const ok = rangerSousLePlafond(S);
  rebatir(S);
  figer(S);
  return ok;
}
/*
 * QUI JOUE POUR QUI (JP, 3 déc. 2026) : ce que le moteur fera ce soir de tes blessés (`activeLineup`), dit avant le match —
 * [{ blesse, pour (son remplaçant ; rien : un remplaçant de la ligue), matchs }] ; et ceux qui reviennent au jeu ce matin.
 */
export function remplacantsDuSoir(S) {
  const L = activeLineup(S.toi);
  return HABILLES.filter(s => S.roster[s.i] && S.toi.injured.has(S.roster[s.i])).map(s => ({ blesse: S.roster[s.i], pour: L[s.i] || null, matchs: S.toi.injured.get(S.roster[s.i]) }));
}
export function retoursDuJour(S) {
  const n = S.R.matchs.length, miens = new Set(effectifDe(S));
  return [...new Set((S.toi.injuriesLog || []).filter(b => b.run && b.player && b.at + b.games === n && miens.has(b.player) && !S.toi.injured.has(b.player)).map(b => b.player))];
}
/*
 * CE QUI CLOCHE DANS TES LIGNES (JP, 3 déc. 2026 : *stats et infos plus claires sur les joueurs*) : au plus une marque par
 * habillé en santé, la plus grave d'abord, lue comme le moteur le jouera ce soir — la case → { sorte, … }. `position` : il
 * joue ailleurs qu'à sa position (`penaliteAdaptee`) ; `haut`, `bas` : à deux crans de sa zone (un cran passe, deux ne
 * passent plus : `malusZoneJoueur`) ; `jambes` : sous `CLOCHE.JAMBES` ; `panne` : le doute du moteur (`lanceeDe`), qui lui coûte de la finition ; `mieux` :
 * un réserviste en santé de son groupe, qui jouerait sa case sans y être hors position, le dépasse d'au moins `CLOCHE.MIEUX` à la cote sur 20 (`p`, ce réserviste).
 */
export const CLOCHE = { JAMBES: 70, POSITION: 2.5, CRANS: 2, MIEUX: 2 }; // POSITION : en points de cote ; l'aile opposée (2) passe, un centre à l'aile (3) et un ailier au centre (5) se disent tant qu'ils ne s'y sont pas faits
export const coteDe = (S, p) => cote20(p, S.donnees.shard(p.s).players) ?? 0;
export function ceQuiCloche(S) {
  const T = S.toi, r = S.roster, out = new Map(), sain = p => p && !T.injured.has(p), vu = surveilleDe(activeLineup(T));
  for (const s of HABILLES) {
    const p = r[s.i];
    if (!sain(p)) continue;
    const j = Math.round(p.p === 'G' ? jambesGardien(p) : energieDe(p));
    if (s.group !== 'G') {
      const ideal = unitesIdeales(p, getHiddenRatings(p).v), ecart = Math.min(...ideal.map(u => Math.abs(u - s.unit)));
      if (penaliteAdaptee(p, s) >= CLOCHE.POSITION) { out.set(s.i, { sorte: 'position' }); continue; }
      if (ecart >= CLOCHE.CRANS && !joueEnBas(p, s.group, s.unit)) { out.set(s.i, { sorte: s.unit < Math.min(...ideal) ? 'haut' : 'bas' }); continue; }
    }
    if (j < CLOCHE.JAMBES && (s.group !== 'G' || s.unit === 0)) { out.set(s.i, { sorte: 'jambes', n: j }); continue; }
    const etat = s.group !== 'G' ? lanceeDe(p, p._recents) : p._dette && p._dette.n <= 0 ? 'dette' : null;
    if (etat === 'dette') out.set(s.i, { sorte: 'dette', n: Math.max(0.1, p._dette.du) });
    else if (etat === 'doute') out.set(s.i, { sorte: 'panne', n: p._recents.length });
    else if (vu && vu.p === p) out.set(s.i, { sorte: 'surveille', n: Math.round(vu.part * 100) });
  }
  // Le réserviste qui dépasse un habillé : dit une fois, sur le plus faible de son groupe dont il peut jouer la case.
  for (const x of CASES.filter(s => s.scratch && sain(r[s.i]) && r[s.i].p !== 'G').map(s => r[s.i]).sort((a, b) => coteDe(S, b) - coteDe(S, a))) {
    const s = HABILLES.filter(q => sain(r[q.i]) && !out.has(q.i) && q.group !== 'G' && groupeDe(r[q.i]) === groupeDe(x) && penaliteAdaptee(x, q) < CLOCHE.POSITION).sort((a, b) => coteDe(S, r[a.i]) - coteDe(S, r[b.i]))[0];
    if (s && coteDe(S, x) - coteDe(S, r[s.i]) >= CLOCHE.MIEUX) out.set(s.i, { sorte: 'mieux', p: x });
  }
  return out;
}
/* Passer une porte paie. */
export function passerLesPortes(S) { S.R.jetons += RUN.PASSER; }
/*
 * RELANCER LES PORTES : trois autres vestiaires de la même bande. Un gros match perdu donne une relance ; sinon elle se paie
 * en jetons (JP, 14 nov. 2026), `RELANCE` puis le double à chaque relance payée du même soir, `RELANCES_PAYEES` au plus.
 * `prixDeLaRelance` : 0 (une relance gagnée), son prix, ou null (plus aucune ce soir, ou une pochette ouverte).
 */
export function prixDeLaRelance(S) {
  const R = S.R, P = R.portes;
  if (!P || P.pochette) return null;
  if (R.relances > 0) return 0;
  return (P.payees || 0) >= RUN.RELANCES_PAYEES ? null : RUN.RELANCE * 2 ** (P.payees || 0);
}
export function relancerLesPortes(S) {
  const R = S.R, P = R.portes, prix = prixDeLaRelance(S);
  if (prix == null || prix > R.jetons) return false;
  if (prix) R.jetons -= prix; else R.relances--;
  ouvrirLesPortes(S, { bande: P.bande, cle: P.cle, tour: P.tour + 1, payees: (P.payees || 0) + (prix ? 1 : 0) });
  figer(S);
  return true;
}
/* Après les portes (signé ou passé) : la suite de la file. */
export function apresLesPortes(S) { S.R.portes = null; S.pochette = null; return continuer(S); }
/*
 * UNE POCHETTE, AU BUREAU (JP, 16 nov. 2026 : *packs et portes*) : payée, ses joueurs (tirés par l'écran ou le robot,
 * js/packs.js `tirerJoueursDuPack`) s'ouvrent comme une porte : tu en signes un, ou tu passes. Une de chaque par quart.
 *
 * DANS LA BÊTA, ELLE EST MIXTE (docs/refonte-v35-paquet.md ; JP, 12 déc. 2026 : *pack mixé de joueurs et d'autres cartes. Max
 * un joueur gardé, mais le reste, comme tu veux*) : ses joueurs (`MIXTE[cle].joueurs`) et trois cartes (js/collection.js
 * `tirerLesCartes` : de jeu, ou une charge d'adjoint). Tu signes un joueur au plus ; chaque carte se garde ou se laisse
 * (`garderLaCarte`) : gardée, elle entre au paquet de la run s'il a de la place, sinon elle attend à l'atelier. Sans limite
 * par quart : le prix monte (`prixDeLaPochette`). Ce qu'elle montre va à ta collection (l'album, `J`) ; une charge va au
 * banc de la run, et les bonus de la run s'y consomment (`R.bonus`).
 */
/* L'étage d'une pochette (V36, § 3.6) : la table de ton quart, les séries comme le quart IV ; l'Époque tire un étage plus haut. La barbe, au quart IV et en séries.
   Les familles pointues ouvertes : celles que ta carrière avait au départ de la run (la tranche 6) ; une run d'avant les a toutes. */
export function etageDeLaPochette(R, cle) {
  const q = R.series || !R.quart ? 3 : R.quart.n;
  return { etage: Math.min(3, q + (cle === 'j:epoque' ? 1 : 0)), barbe: q >= 3, familles: controleDe(R).familles || null };
}
/* Le prix d'une pochette à la première du quart, celui de la run (la bêta : `MIXTE`). */
export const prixDeBase = (R, cle) => (R && R.cartes && RUN.MIXTE[cle] ? RUN.MIXTE[cle].base : RUN.POCHETTES[cle]);
/* Combien de cartes la prochaine pochette tire : `PAR_POCHETTE`, une de plus tant qu'un bonus de duel gagné attend (`tirerLesCartes`). */
export const cartesDUnePochette = R => COLLECTION.PAR_POCHETTE + ((R && R.bonus && R.bonus.plus) > 0 ? 1 : 0);
export function prixDeLaPochette(S, cle) {
  const R = S.R, M = R.cartes && RUN.MIXTE[cle];
  return M ? Math.round(M.base * (1 + RUN.MIXTE.PAS * R.quart.pochettes.filter(k => k === cle).length)) : RUN.POCHETTES[cle];
}
export const pochetteLibre = (S, cle) => S.R.phase === 'bureau' && !!RUN.POCHETTES[cle] && (!!S.R.cartes || !S.R.quart.pochettes.includes(cle)) && S.R.jetons >= prixDeLaPochette(S, cle);
export function acheterLaPochette(S, cle, joueurs, J = null) {
  const R = S.R, M = R.cartes && RUN.MIXTE[cle], prix = prixDeLaPochette(S, cle);
  if (!pochetteLibre(S, cle) || !joueurs.length) return false;
  if (M) joueurs = joueurs.slice(0, M.joueurs);
  // Les cartes : le dé vient de la graine et du rang de la pochette dans la run (deux pochettes le même soir ne sortent pas les mêmes).
  const cartes = M ? tirerLesCartes(J || collectionNeuve(), generateur(`run:${R.graine}:cartes:${R.achats}`), { plancher: M.plancher, bonus: R.bonus, ...etageDeLaPochette(R, cle) }) : null;
  // Une charge d'adjoint va au banc de la run (`R.charges`), jamais à la collection.
  for (const x of cartes || []) if (x.adjoint) { R.charges = { ...(R.charges || {}) }; R.charges[x.adjoint] = (R.charges[x.adjoint] || 0) + 1; x.n = R.charges[x.adjoint]; }
  R.jetons -= prix; R.quart.pochettes.push(cle); R.achats++; faireLaMission(R, 'pochette');
  S.pochette = joueurs;
  R.portes = { clubs: [], pochette: cle, prix, joueurs: joueurs.map(getPlayerKey), cle: `pochette:${R.matchs.length}:${cle}`, tour: 0, ...(cartes ? { cartes, gardees: [] } : {}) };
  R.suite = []; R.phase = 'portes';
  figer(S);
  return true;
}
/* Garder ou laisser une carte de la pochette ouverte (la toucher) : gardée, elle est à la run, au paquet s'il a de la place. */
export function garderLaCarte(S, i) {
  const R = S.R, P = R.portes, c = P && P.cartes && P.cartes[i];
  if (!c || !c.cle) return false;
  const k = P.gardees.indexOf(i), A = { ...(R.achetees || {}) };
  if (k < 0) {
    P.gardees.push(i); A[c.cle] = (A[c.cle] || 0) + 1; R.achetees = A;
    c.auPaquet = ajouterAuPaquet(R, c.cle);
  } else {
    P.gardees.splice(k, 1); if (--A[c.cle] <= 0) delete A[c.cle]; R.achetees = A;
    const p = { ...paquetDe(R) }, max = disponibles(R, c.cle);
    if ((p[c.cle] || 0) > max) { if (max) p[c.cle] = max; else delete p[c.cle]; R.paquet = p; }
    delete c.auPaquet;
  }
  return true;
}
/*
 * LE PAQUET DE LA RUN (JP, 12 déc. 2026 : la force ne passe pas d'une run à l'autre) : chaque run · bêta repart du lot de
 * départ (`paquetDeDepart`, le même pour toutes) et y ajoute ce qu'elle garde de ses pochettes ; à la fin, ces cartes restent à ta
 * collection, comme variété. `R.paquet` : { cle: exemplaires } ; `R.achetees` : ce que la run a gardé. Une run d'avant le
 * 12 déc. 2026 (sans `R.paquet`) repart du lot de départ. Les maudites de la run prennent leur place au paquet.
 *
 * LA FORCE DE LA RUN (V36, tranche 2 ; JP, 18 déc. 2026, sur carte : *la force ne passe pas d'une run à l'autre : tout repart à
 * zéro*). Ce qui rend plus fort naît et meurt avec la run : `R.charges` (les charges d'adjoint de ses pochettes), `R.maudites`
 * (entrées par un pacte), `R.comptes` (le compte des cartes qui grandissent), `R.bonus` (« Une carte de plus », « Le coup de
 * pouce »). Avant, ils vivaient à la collection et passaient d'une run à l'autre ; elle n'est plus que l'album.
 */
const forceVide = () => ({ charges: {}, maudites: {}, comptes: {}, bonus: { plus: 0, garantie: 0 } });
const gagnerLeBonus = (R, k) => { R.bonus = { plus: 0, garantie: 0, ...(R.bonus || {}) }; R.bonus[k]++; };
const paquetDe = R => R.paquet || paquetDeDepart();
const maudites = R => Object.values(R.maudites || {}).reduce((a, n) => a + n, 0);
export const placesDeRun = R => Object.values(paquetDe(R)).reduce((a, n) => a + n, 0) + maudites(R);
/* Ce que la run peut mettre au paquet d'une carte : le lot de départ plus ses achats, deux au plus. */
const disponibles = (R, cle) => Math.min(COLLECTION.PAR_CARTE, (paquetDeDepart()[cle] || 0) + ((R.achetees || {})[cle] || 0));
function ajouterAuPaquet(R, cle) {
  const p = paquetDe(R), k = p[cle] || 0;
  if (k >= disponibles(R, cle) || placesDeRun(R) >= COLLECTION.PAQUET_MAX) return false;
  R.paquet = { ...p, [cle]: k + 1 };
  return true;
}
/* Alignement › Paquet : la fiche d'une carte en met un exemplaire de plus au paquet, ou en sort un. */
export const mettreAuPaquet = (S, cle) => !!S.R.cartes && ajouterAuPaquet(S.R, cle);
export function sortirDuPaquet(S, cle) {
  const R = S.R, p = { ...paquetDe(R) };
  if (!R.cartes || !p[cle]) return false;
  if (--p[cle] <= 0) delete p[cle];
  R.paquet = p;
  return true;
}
/* Une carte du paquet qui se brise au match (le bâton chanceux qui casse, le pacte signé) : un exemplaire de moins à la run. */
function briser(R, cle) {
  const p = { ...paquetDe(R) }, A = { ...(R.achetees || {}) };
  if (!p[cle]) return;
  if (--p[cle] <= 0) delete p[cle];
  if (A[cle] && --A[cle] <= 0) delete A[cle];
  R.paquet = p; R.achetees = A;
}
/*
 * NOURRIR LA RUN, au compte d'un match à cartes (`conclure`, `res.force` : le résumé du match et sa ceinture au sifflet).
 * Les charges jouées en sortent, celles du club d'abord (JP, Q7) ; les maudites entrent (le pacte) ou sortent (l'aumônier) ;
 * le pacte signé se brise ; les cartes du paquet qui grandissent comptent (`grandir`, js/collection.js), et celle qui se
 * brise (le bâton chanceux) sort ; une maudite entrée dans un paquet plein prend la place de la dernière carte, qui attend à
 * l'atelier. Rien ne va à la collection.
 */
export function nourrirLaRun(R, { r, ceinture }) {
  const charges = {};
  for (const [k, n] of Object.entries(R.charges || {})) { const m = Math.min(n, ceinture[k] || 0); if (m > 0) charges[k] = m; }
  R.charges = charges;
  const C = r.collection || { entrees: [], sorties: [], brisees: [] }, m = { ...(R.maudites || {}) };
  for (const cle of C.entrees) m[cle] = (m[cle] || 0) + 1;
  for (const cle of C.sorties) if (m[cle] && --m[cle] <= 0) delete m[cle];
  R.maudites = m;
  for (const cle of C.brisees) briser(R, cle);
  const de = generateur(`${R.graine}:${R.matchs.length}:grandit`), comptes = { ...(R.comptes || {}) };
  for (const cle of cartesAuPaquet(R).slice().sort()) {
    const g = CARTES[cle] && CARTES[cle].grandit;
    if (!g) continue;
    const apres = grandir(g, comptes[cle] || 0, r, de);
    if (apres === null) { delete comptes[cle]; briser(R, cle); } else if (apres) comptes[cle] = apres; else delete comptes[cle];
  }
  R.comptes = comptes;
  for (let p = { ...paquetDe(R) }, cles = Object.keys(p); placesDeRun(R) > COLLECTION.PAQUET_MAX && cles.length;) {
    const cle = cles[cles.length - 1];
    if (--p[cle] <= 0) { delete p[cle]; cles.pop(); }
    R.paquet = { ...p };
  }
}
/*
 * LA MIGRATION (V36, tranche 2) : une run · bêta entamée avant le 18 déc. 2026 n'a pas de force à elle (ses charges, ses
 * maudites, ses comptes et ses bonus vivaient à la collection, `x` telle que le cartable la garde). Elle les reçoit une fois,
 * à sa réouverture, et finit avec ce qu'elle avait ; la collection les oublie (`relireLaCollection`), et la run suivante part
 * de zéro. Les bonus gagnés juste avant (`R.apres.bonusCarte`, `R.bonusBilan`) et pas encore versés la suivent aussi.
 * Rend vrai si la run a changé.
 */
export function heriterDeLaCollection(R, x) {
  if (!R || !R.cartes || R.phase === 'fin' || 'charges' in R) return false;
  const J = x && typeof x === 'object' ? x : {}, F = forceVide(), siens = new Set(atelierDe(R).map(c => c.cle));
  for (const [k, n] of Object.entries(J.adjoints || {})) if (ADJOINTS[k] && n > 0) F.charges[k] = Math.floor(n);
  for (const [k, n] of Object.entries(J.maudites || {})) if (CARTES[k] && CARTES[k].sorte === 'maudite' && n > 0) F.maudites[k] = Math.floor(n);
  for (const [k, c] of Object.entries(J.cartes || {})) if (siens.has(k) && CARTES[k] && CARTES[k].grandit && c && c.compte > 0) F.comptes[k] = Math.floor(c.compte);
  for (const k of ['plus', 'garantie']) F.bonus[k] = Math.max(0, Math.floor(Number((J.bonus || {})[k]) || 0));
  if (R.apres && R.apres.bonusCarte) { F.bonus.plus++; delete R.apres.bonusCarte; }
  if (R.bonusBilan) { F.bonus.garantie++; delete R.bonusBilan; }
  Object.assign(R, F);
  return true;
}
/* L'atelier en liste : chaque carte que la run peut mettre au paquet, avec combien y sont. */
export const atelierDe = R => Object.keys({ ...paquetDeDepart(), ...(R.achetees || {}) }).map(cle => ({ cle, n: paquetDe(R)[cle] || 0, max: disponibles(R, cle) }));
/*
 * QUI LA PORTE CHEZ TOI (V36, tranche 4, docs/refonte-v36-banque-de-cartes.md § 3.5 ; JP, 18 déc. 2026 : la pochette reste au hasard,
 * la carte le dit). Pure : parmi tes signés, par les calculs du match (`porteursDe`, `tenantsDe`, `lettresDe`, js/combat.js), le
 * joueur qui la porte, ou ceux qu'elle compte, ou « Tout ton club » ; personne, la carte se prend quand même (tu peux signer son joueur
 * plus tard). Rend { joueur, texte (la ligne de la fiche et de la pochette), court (la face), personne }. Ne change aucun dé.
 */
const PALIER_DIT = ['', 'Bronze', 'Argent', 'Or', 'Platine'];
const badgeDit = (p, badges) => { const b = badgesDe(p).filter(x => badges.includes(x.cle)).sort((x, y) => y.palier - x.palier)[0]; return b ? `${nomDuBadge(b.cle)} ${PALIER_DIT[b.palier] || ''}`.trim() : 'étoile'; };
/* Les cartes dont le porteur est un badge sans en exiger un pour se jouer (leur condition le nomme). */
const QUI_BADGE = { hommeconfiance: ['deuxsens'], quartarriere: ['offensif'], butenvol: ['offensif'], butdesav: ['checker', 'deuxsens'], presenceenergie: ['energie'] };
export function porteurChezToi(S, cle) {
  const d = CARTES[cle]; if (!d) return null;
  const J = signesDe(S), un = (joueur, texte, court = nomCourt(joueur)) => ({ joueur, texte, court, personne: false });
  const compte = (l, mot, mots) => (l.length ? { joueur: null, texte: `${l.length > 1 ? `${l.length} ${mots}` : `1 ${mot}`} chez toi : ${l.slice(0, 3).map(nomCourt).join(', ')}${l.length > 3 ? '…' : ''}`, court: `${l.length} ${l.length > 1 ? mots : mot}`, personne: false } : null);
  const personne = { joueur: null, texte: 'Personne chez toi', court: 'Personne chez toi', personne: true };
  if (d.sorte === 'maudite') return null;
  if (d.badges) { const p = porteursDe(J, cle)[0]; return p ? un(p, `${nomCourt(p)} · ${badgeDit(p, d.badges)}`) : personne; }
  if (QUI_BADGE[cle]) { const l = J.filter(p => badgesDe(p).some(b => QUI_BADGE[cle].includes(b.cle))); return l.length ? un(l[0], `${nomCourt(l[0])} · ${badgeDit(l[0], QUI_BADGE[cle])}${l.length > 1 ? ` (et ${l.length - 1} autre${l.length > 2 ? 's' : ''})` : ''}`) : personne; }
  if (['duelcapitaines', 'discours'].includes(cle)) { const [c] = lettresDe(J); return c ? un(c, `${nomCourt(c)}, ton capitaine`) : personne; }
  if (d.gardien || /gardien/.test(d.qui || '')) { const g = J.filter(p => p.p === 'G').sort((a, b) => (cote20(b) || 0) - (cote20(a) || 0))[0]; return g ? un(g, `${nomCourt(g)}, ton gardien`) : personne; }
  if (cle === 'europeens') return compte(J.filter(europeen), 'Européen', 'Européens') || personne;
  if (cle === 'vieuxrouteurs') return compte(J.filter(p => (origineDe(p) || {}).carriere >= 1000), 'vétéran', 'vétérans') || personne;
  if (cle === 'demonblond') return compte(J.filter(p => p.p !== 'G' && p.p !== 'D' && Math.floor((parseInt(p.s) || 0) / 10) * 10 === 1970), 'attaquant des années 1970', 'attaquants des années 1970') || personne;
  // Une carte de métier : celui qui la rend forte ; sans lui, elle se joue quand même, faible.
  if (d.metier) { const p = tenantsDe(J, cle)[0]; if (p) return un(p, `${nomCourt(p)} la rend forte · ${badgeDit(p, d.metier)}`, `★ ${nomCourt(p)}`); }
  if (d.etage === 'generale') return { joueur: null, texte: 'Tout ton club', court: 'Tout ton club', personne: false };
  return { joueur: null, texte: d.qui ? d.qui[0].toUpperCase() + d.qui.slice(1) : 'Ton club', court: d.qui ? d.qui[0].toUpperCase() + d.qui.slice(1) : 'Ton club', personne: false };
}

/*
 * LA CONVERSION (V36, l'épuration, docs/refonte-v36-banque-de-cartes.md § 3.8 ; JP, 18 déc. 2026 : *remplacées par celle qui
 * l'absorbe*). Une run · bêta entamée avant l'épuration peut nommer des cartes parties, à son paquet, à ses achats, au match
 * entamé ou à la pochette ouverte. `table` : { clé partie: clé gardée } (data/cartes-absorbees.json). Chaque clé partie devient
 * sa carte gardée ; les exemplaires s'additionnent, deux au plus par carte et vingt au paquet (le surplus attend à l'atelier) ;
 * une carte qu'aucune n'absorbe (les mortes par construction) quitte la run, sa place se libère. Pure ; rend ce qui a changé
 * ({ devenues: [clé gardée…], parties }), gardé dans `R.conversion` pour que Ce soir le dise une fois, ou null.
 */
export function convertirLaRun(R, table = {}) {
  if (!R || !R.cartes) return null;
  const vieille = k => !CARTES[k], vers = k => (CARTES[table[k]] ? table[k] : null);
  const E = R.enCours, P = R.portes && R.portes.cartes;
  const touchee = [...Object.keys(R.paquet || {}), ...Object.keys(R.achetees || {}), ...((E && E.paquet) || []).map(x => x.cle), ...(P || []).map(c => c.cle).filter(Boolean)].some(vieille);
  if (!touchee) return null;
  const devenues = [];
  let parties = 0;
  const convertir = (O, compter) => { const N = {}; for (const [k, n] of Object.entries(O || {})) { const a = vieille(k) ? vers(k) : k; if (a) N[a] = (N[a] || 0) + n; if (compter && vieille(k)) { if (a) devenues.push(...Array(n).fill(a)); else parties += n; } } return N; };
  R.achetees = convertir(R.achetees, false);
  const p = convertir(R.paquet, true);
  for (const k of Object.keys(p)) { p[k] = Math.min(p[k], disponibles(R, k)); if (p[k] <= 0) delete p[k]; }
  R.paquet = p;
  for (let cles = Object.keys(p); placesDeRun(R) > COLLECTION.PAQUET_MAX && cles.length;) { const k = cles[cles.length - 1]; if (--p[k] <= 0) { delete p[k]; cles.pop(); } R.paquet = { ...p }; }
  if (R.comptes) R.comptes = Object.fromEntries(Object.entries(R.comptes).filter(([k]) => !vieille(k)));
  if (E && E.paquet) E.paquet = E.paquet.map(x => (vieille(x.cle) ? (vers(x.cle) ? { cle: vers(x.cle) } : null) : x)).filter(Boolean);
  // La pochette ouverte : ses cartes parties deviennent leur carte gardée ; une sans absorbante sort (les cartes gardées gardent leur rang).
  if (P) { const garde = P.map(c => !c.cle || !vieille(c.cle) || !!vers(c.cle)), rang = P.map((_, i) => garde.slice(0, i).filter(Boolean).length);
    R.portes.gardees = (R.portes.gardees || []).filter(i => garde[i]).map(i => rang[i]);
    R.portes.cartes = P.filter((_, i) => garde[i]).map(c => (c.cle && vieille(c.cle) ? { ...c, cle: vers(c.cle) } : c)); }
  return (R.conversion = { devenues: [...new Set(devenues)], n: devenues.length, parties });
}
/* Le paquet d'un match : les maudites de la run d'abord (elles y sont toujours), puis son paquet, chaque carte avec son compte (la carte qui grandit). */
const cartesAuPaquet = R => Object.keys(paquetDe(R));
export const paquetDuMatch = R => [...Object.entries(R.maudites || {}).flatMap(([cle, n]) => Array.from({ length: n }, () => ({ cle }))),
  ...Object.entries(paquetDe(R)).flatMap(([cle, n]) => Array.from({ length: n }, () => ({ cle, ...((R.comptes || {})[cle] ? { compte: R.comptes[cle] } : {}) })))];

/* ---------- l'alignement ---------- */
/*
 * Échanger deux cases de ton alignement, si chacun convient à la case de l'autre. RIEN D'AUTRE NE BOUGE (JP, 5 déc. 2026 :
 * *tes trios restent où tu les mets* ; défait « l'ordre n'est pas un choix », qui reclassait les trios par force après
 * chaque échange) : le rang d'un trio est à toi, la marque « trop haut pour lui » dit quand il cloche.
 */
export function echangerDeuxCases(S, i, j) {
  const a = CASES.find(s => s.i === i), b = CASES.find(s => s.i === j), pa = S.roster[i], pb = S.roster[j];
  if (!a || !b || i === j || (pa && !fits(pa, b)) || (pb && !fits(pb, a))) return false;
  S.roster[i] = pb; S.roster[j] = pa;
  if (masseDe(S) > S.R.plafond) { S.roster[i] = pa; S.roster[j] = pb; return false; }
  rebatir(S);
  figer(S);
  return true;
}
/* Les accords d'une ligne (`u` : le trio, et la paire qui joue derrière lui), les plus forts d'abord. */
export const accordsDe = (S, u) => accordsDeLigne(S.roster, u);
/*
 * CE QU'UNE CARTE TENUE ALLUMERAIT à la case `j` : les accords de cette ligne si le joueur de la case `i` y était (et l'autre
 * à sa place), moins ceux qu'elle a déjà. Rend { plus, moins }, ou null si l'échange ne tient pas.
 */
export function siTenu(S, i, j) {
  const a = CASES.find(s => s.i === i), b = CASES.find(s => s.i === j), pa = S.roster[i], pb = S.roster[j];
  if (!a || !b || i === j || !pa || !fits(pa, b) || (pb && !fits(pb, a)) || refusDe(S, i, j)) return null;
  const essai = { ...S.roster, [i]: pb, [j]: pa };
  const noms = (r, s) => (s.scratch || s.group === 'G' ? [] : accordsDeLigne(r, s.group === 'F' ? s.unit : Math.min(2, s.unit)).map(x => x.aff));
  const avantB = noms(S.roster, b), apresB = noms(essai, b), avantA = noms(S.roster, a), apresA = noms(essai, a), sans = (l, m) => l.filter(x => !m.some(y => y.cle === x.cle));
  return { plus: sans(apresB, avantB), moins: sans(avantA, apresA) };
}
/* Pourquoi le joueur tenu ne peut pas viser cette case : { p (celui qui n'y joue pas), groupe (de la case refusée) }, ou rien. */
export function refusDe(S, i, j) {
  const a = CASES.find(s => s.i === i), b = CASES.find(s => s.i === j), pa = S.roster[i], pb = S.roster[j];
  if (!a || !b || !pa || i === j) return null;
  if (!fits(pa, b)) return { p: pa, groupe: b.group };
  if (pb && !fits(pb, a)) return { p: pb, groupe: a.group };
  // Le club-école : remonter un réserviste demande l'espace.
  S.roster[i] = pb; S.roster[j] = pa;
  const deborde = masseDe(S) > S.R.plafond;
  S.roster[i] = pa; S.roster[j] = pb;
  return deborde ? { p: a.scratch ? pa : pb, plafond: true } : null;
}

/* ---------- le ballottage, seulement s'il le faut (§ 3.6 ; JP, 16 nov. 2026) ---------- */
/* Trois vrais joueurs pas chers du bas de l'échelle, à ce poste, que tu n'as jamais eus. */
function offresDuBallottage(S, cas) {
  const R = S.R, vus = new Set(R.vus);
  const pool = dansLaBande(S.clubs, RUN.REPECHAGE.BANDE).flatMap(c => c.pool).filter(p => fits(p, cas) && !vus.has(getPersonKey(p)) && prixDe(S, p) <= RUN.REPECHAGE.PLANCHER * 1.5);
  const out = [];
  for (let k = 0; out.length < 3 && k < 40 && pool.length; k++) {
    const p = pigeDans(pool, R.graine, 'ballottage', R.matchs.length, cas.i, k);
    if (!out.some(x => getPersonKey(x) === getPersonKey(p))) out.push(p);
  }
  return out;
}
/* Ce que le ballottage offre, relu de la sauvegarde s'il le faut. */
export function offresVues(S) {
  if (!S.ballottage && S.R.ballottage) { const tous = new Map(dansLaBande(S.clubs, RUN.REPECHAGE.BANDE).flatMap(c => c.pool).map(p => [getPlayerKey(p), p])); S.ballottage = S.R.ballottage.offres.map(k => tous.get(k)).filter(Boolean); }
  return S.ballottage || [];
}
/* Réclamer : il tient une case de prêt le temps de la blessure, sans salaire au plafond ni compte au banc. `null` : passer. Rend où l'on va : 'bureau', 'ballottage' (un autre trou) ou 'match'. */
export function reclamer(S, p) {
  const R = S.R, B = R.ballottage, pret = PRETS.find(s => !S.roster[s.i]);
  if (R.phase !== 'ballottage' || !B) return false;
  if (p && pret && offresVues(S).includes(p)) {
    S.roster[pret.i] = copie(p);
    R.vus.push(getPersonKey(p));
    R.prets.push({ k: getPlayerKey(p) });
    rebatir(S);
  } else R.refuses = [...(R.refuses || []), B.cle];
  faireLaMission(R, 'ballottage');
  R.ballottage = null; S.ballottage = null;
  R.phase = 'bureau';
  naitreLeSoir(S);
  figer(S);
  // Ouvert de « Au match » : un autre trou, l'un après l'autre ; sinon le match part (la coquille le lance).
  return B.match ? (ouvrirLeBallottage(S, { match: true }) ? 'ballottage' : 'match') : 'bureau';
}
/* Un prêt repart dès que ton club tient toutes ses cases sans lui (celui qu'il remplaçait est revenu, ou un autre a pris la case). */
function rendreLesPrets(S) {
  const R = S.R;
  R.prets = R.prets.filter(x => {
    const cas = PRETS.find(s => S.roster[s.i] && getPlayerKey(S.roster[s.i]) === x.k);
    if (!cas) return false;
    const p = S.roster[cas.i];
    delete S.roster[cas.i];
    if (trousDe(S).length) { S.roster[cas.i] = p; return true; }
    // Le directeur du club-école : le prêt reste un match de plus.
    if (carteDeRun(R) === 'directeur' && !x.sursis) { S.roster[cas.i] = p; x.sursis = true; return true; }
    S.toi.injured.delete(p);
    return false;
  });
}

/* ---------- les histoires du bureau (§ 3.7) ---------- */
/* La ligue, comme les faits la lisent (js/faits.js) : les équipes et leur fiche, tes soirs à venir par numéro de match, le gros match du soir. */
function ligueLue(S) {
  const R = S.R, calendrier = [], grosAnnonces = {}, bete = beteNoireDe(R);
  for (let k = R.matchs.length; k < Math.min(RUN.LIGUE.MATCHS, R.matchs.length + 7); k++) {
    const m = matchNo(S, k), adv = S.equipes[m.i];
    calendrier[k] = [m.visiteur ? { A: adv, B: S.toi } : { A: S.toi, B: adv }];
    // Un gros match contre ta bête noire se dit (« La garantie ») ; sinon le rival, ou un gros match.
    if (R.quart.gros[k]) grosAnnonces[k] = { adv, raison: bete && bete === cleDuClub(clubNo(S, m.i)) ? 'nemesis' : R.quart.gros[k] === 'rival' ? 'rival' : 'gros' };
  }
  return { teams: S.equipes, calendrier, grosAnnonces };
}
/*
 * Ce que la run sait jouer d'une histoire : les jetons, ce qui va au joueur nommé, le dé, les gestes du jour, et les canaux
 * du club au gros match et à la ronde (la porte du jeu les pose pour le soir ou la série), et la suite qu'une réponse plante
 * (son épisode 2 se lit dans les faits, `suites` ; JP, 19 déc. 2026 : *brancher les épisodes 2*) ; ni échange, ni pièce
 * (JP, même jour : elles restent hors de la run). Trois histoires du lundi en tombent : la pièce du petit arrivé et de la
 * pièce qui fait gagner, l'échange de la date limite.
 */
const GESTES_JOUES = ['soin', 'absents', 'energie', 'energieTous', 'gardienAux'];
const jouable = k => HISTOIRES[k].options.every(o => (!o.canaux || HISTOIRES[k].moment !== 'lundi') && !o.adv && Object.keys(o.gestes || {}).every(g => GESTES_JOUES.includes(g)));
/*
 * LE MOMENT DE CE MATIN (l'audit des modes, 19 déc. 2026 : les douze histoires de gros match et de ronde, écrites, ne
 * sortaient jamais) : 'ronde' le matin du premier match d'une ronde des séries ; 'gros' le matin du rival (une affiche se
 * pose à Ce soir, après les nouvelles) ; sinon 'lundi', `REPOS_HISTOIRE` matchs après la dernière du lundi. Un matin de
 * rival sans histoire vraie retombe sur le lundi. Le matin d'une élite n'a pas d'histoire : il porte déjà l'enjeu, et avec
 * une nouvelle de plus Ce soir ne tient plus à 390 × 844 (`check_scene`) ; celle du lundi attend le lendemain.
 */
function momentsDuMatin(S) {
  const R = S.R, n = R.matchs.length, lundi = n >= RUN.REPOS_HISTOIRE && n - R.hRepos >= RUN.REPOS_HISTOIRE, gros = R.quart && R.quart.gros[n];
  if (R.series) return R.series.moi && !R.series.moi.w && !R.series.moi.l ? ['ronde'] : [];
  if (gros === 'elite') return [];
  return [...(gros === 'rival' ? ['gros'] : []), ...(lundi ? ['lundi'] : [])];
}
/* Ta série, comme les faits de la ronde la lisent : l'adversaire et ta ronde ; la ronde d'avant ; tes chiffres de séries, lus dans le journal. */
function serieLue(S) {
  const R = S.R, X = R.series, adv = S.equipes[X.moi.adv], avant = X.faites.at(-1), po = new Map();
  for (const e of S.journal) {
    if (!R.matchs[e.jour] || R.matchs[e.jour].sorte !== 'serie') continue;
    for (const p of (e.feuille.alignes && e.feuille.alignes[e.cote]) || []) { const x = po.get(p) || { PTS: 0, GP: 0 }; x.GP++; po.set(p, x); }
    for (const b of e.feuille.buts || []) if (b.cote === e.cote && !b.fusillade) for (const p of [b.marqueur, ...(b.passeurs || [])]) if (p && po.has(p)) po.get(p).PTS++;
  }
  return { k: X.ronde + 1, s: { A: S.toi, B: adv }, precedente: avant ? { matchs: avant.w + avant.l } : null, po: p => po.get(p) || {} };
}
/*
 * L'HISTOIRE DU JOUR (js/histoires.js `tirer`) : au bureau, celle du moment de ce matin (`momentsDuMatin`), la vraie qui tire
 * le plus haut, ou null. Rend { cle, H, f, joueur, joueurs } ; `joueur` est celui de ton club qu'elle nomme. Lue une fois par
 * soir (`S.histoire`) ; pas ouverte, elle tombe au prochain match.
 */
export function histoireDuJour(S) {
  const R = S.R, n = R.matchs.length;
  if (!R.ligue || R.hVue === n) return null;
  if (S.histoire !== undefined && S.histoire.n === n) return S.histoire.h;
  const moments = momentsDuMatin(S);
  if (!moments.length) return null;
  const toi = S.toi, serie = R.series ? serieLue(S) : null;
  // Leur coach en séries, le temps de la lecture : ses pièces, quand il en porte (`BANC_DES_SERIES`).
  const perso = serie && persoAdverse(serie.s.B, R.series.ronde);
  if (perso && (perso.banc || []).length) serie.s.B.persoSeries = perso;
  toi._jours = S.jours[0].slice(n).map((d, k) => n + k).filter((k, j, l) => j > 0 && S.jours[0][k] - S.jours[0][l[j - 1]] === 1).flatMap(k => [k - 1, k]);
  const f = faitsDe({ ligue: ligueLue(S), you: toi, jour: n, series: serie, run: { jetons: R.jetons, coach: R.coach.cle, sorties: R.histoires, places: RUN.LIGUE.PLACES, joues: n, shard: s => S.donnees.shard(s) } });
  delete toi._jours;
  if (serie) serie.s.B.persoSeries = null;
  let h = null;
  for (const moment of moments) {
    const cle = tirer(R.graine, moment, f, R.histoires, { permis: jouable });
    if (!cle) continue;
    const H = HISTOIRES[cle], cles = (H.joueurs ? H.joueurs(f) : [H.joueur(f)]).filter(Boolean).map(x => x.cle);
    const auClub = k => effectifDe(S).find(p => getPlayerKey(p) === k) || null;
    if (auClub(cles[0])) { h = { cle, H, f, joueur: auClub(cles[0]), joueurs: cles }; break; }
  }
  S.histoire = { n, h };
  return h;
}
/*
 * RÉPONDRE : la décision passe par la porte du jeu (js/greffes.js `appliquerChoix`), datée en matchs joués ; ses jetons vont
 * à la caisse. Rend le dé s'il y en a un ({ gagne, face }).
 */
export function repondre(S, h, choix) {
  const R = S.R, o = h.H.options.find(x => x.cle === choix), n = R.matchs.length;
  if (!o) return null;
  const d = { jour: n, moment: { famille: 'histoire', cle: h.cle, choix, joueur: h.joueurs[0], joueurs: h.joueurs } };
  appliquerChoix(S.toi, d, R.graine);
  R.jetons = Math.max(0, R.jetons + (o.jetons || 0));
  R.histoires.push({ cle: h.cle, choix, joueur: h.joueurs[0], joueurs: h.joueurs, j: n });
  // Seule une histoire du lundi fait attendre la suivante : un gros match et une ronde ont leurs matins à eux.
  if (h.H.moment === 'lundi') R.hRepos = n;
  R.hVue = n; S.histoire = { n, h: null };
  const de = o.pari ? deDuChoix(d, R.graine) : null;
  figer(S);
  return de ? { gagne: de.gagne, face: de.face } : null;
}

/* ---------- les vraies séries (§ 3.9 ; JP, 16 nov. 2026 : 16 clubs, 4 rondes) ---------- */
/* Une série du tableau : { a, b } (les indices des clubs, `a` le mieux classé), { w, l } les victoires de `a` et de `b`. */
const serieFinie = x => x.w >= RUN.SERIE || x.l >= RUN.SERIE;
const gagnantDe = x => (x.w >= RUN.SERIE ? x.a : x.b);
function ouvrirLeTableauDesSeries(S) {
  const R = S.R, tetes = classement(S).slice(0, RUN.LIGUE.PLACES);
  R.series = { tetes, ronde: 0, rondes: [TABLEAU.map(([a, b]) => ({ a: tetes[a - 1], b: tetes[b - 1], w: 0, l: 0 }))], moi: null, faites: [] };
  poserMaSerie(S);
  // Quelques jours de congé avant le premier match : les jambes reviennent.
  for (let d = 0; d < 4; d++) recupererEnergie(S.toi);
  Object.assign(R, { phase: 'series', soir: null, apres: null, suite: [], quart: { ...R.quart, gros: {} } });
}
/* Ta série de la ronde : ton adversaire, tes victoires et tes défaites, si tu es le mieux classé. */
function poserMaSerie(S) {
  const X = S.R.series, x = X.rondes[X.ronde].find(y => y.a === 0 || y.b === 0);
  X.moi = { adv: x.a === 0 ? x.b : x.a, w: 0, l: 0, haut: x.a === 0 };
}
/* Le prochain match de ta série : sa feuille du soir. Le mieux classé joue chez lui les matchs 1, 2, 5 et 7. */
export function allerAuMatchDeSerie(S) {
  const R = S.R, X = R.series, M = X.moi, c = clubNo(S, M.adv), n = M.w + M.l;
  R.soir = { sorte: 'serie', i: M.adv, s: c.s, t: c.t, visiteur: CHEZ_LE_MIEUX_CLASSE.includes(n) !== M.haut, jetons: 0, dos: n % 2 === 1, leurDos: n % 2 === 1 };
  R.phase = 'feuille';
  figer(S);
}
/* Un match d'une autre série : les deux clubs sains, sur leurs propres dés. */
function jouerUnMatchDeSerie(S, x, ronde) {
  const R = S.R, n = x.w + x.l, chezA = CHEZ_LE_MIEUX_CLASSE.includes(n);
  const A = preparer(S, x.a, -1), B = preparer(S, x.b, -1);
  A._jours = B._jours = [1];
  const f = feuilleVierge();
  const r = avecHasardIsole(`serie:${R.graine}:${ronde}:${x.a}-${x.b}:${n}`, () => playGame(chezA ? A : B, chezA ? B : A, 0, false, true, f, ronde));
  noterLesButs(S, x.a, f, chezA ? 'A' : 'B'); noterLesButs(S, x.b, f, chezA ? 'B' : 'A');
  if ((r.winner === A)) x.w++; else x.l++;
}
/*
 * TON MATCH DE SÉRIE EST JOUÉ : les autres séries de la ronde avancent d'un match. Ta série finie : perdue, la run finit ;
 * gagnée, les autres séries se finissent, la ronde suivante se bâtit dans l'ordre du tableau ; la quatrième gagnée, la Coupe.
 */
function conclureLeMatchDeSerie(S, res) {
  const R = S.R, X = R.series, M = X.moi, ronde = X.rondes[X.ronde], mienne = ronde.find(y => y.a === 0 || y.b === 0);
  if (res.gagne) M.w++; else M.l++;
  if (res.gagne === M.haut) mienne.w++; else mienne.l++;
  for (const x of ronde) if (x !== mienne && !serieFinie(x)) jouerUnMatchDeSerie(S, x, X.ronde);
  if (M.l >= RUN.SERIE) return void finir(S, 'serie', { garder: true });
  if (M.w < RUN.SERIE) return;
  const adv = R.ligue.clubs[M.adv - 1];
  X.faites.push({ s: adv.s, t: adv.t, w: M.w, l: M.l });
  for (const x of ronde) while (!serieFinie(x)) jouerUnMatchDeSerie(S, x, X.ronde);
  if (X.ronde === RONDES - 1) return void finir(S, 'coupe', { garder: true });
  const gagnants = ronde.map(gagnantDe), tete = i => X.tetes.indexOf(i);
  X.rondes.push(Array.from({ length: gagnants.length / 2 }, (_, k) => { const [a, b] = [gagnants[2 * k], gagnants[2 * k + 1]].sort((x, y) => tete(x) - tete(y)); return { a, b, w: 0, l: 0 }; }));
  X.ronde++;
  poserMaSerie(S);
  recupererEnergie(S.toi);
}

/* ---------- la fin ---------- */
/*
 * Ce qu'une run a gagné en médailles, là où elle en est : ses quarts joués et ses rondes de séries, au multiple de son cran,
 * plus sa caisse — les jetons qui restent deviennent des médailles, `JETONS_PAR_MEDAILLE` pour une (JP, 14 nov. 2026). Pur ;
 * une run d'avant la V30 (ses actes) s'y lit encore, pour être soldée à l'ouverture.
 */
const medaillesDeLaCaisse = R => Math.floor(Math.max(0, R.jetons || 0) / RUN.JETONS_PAR_MEDAILLE);
export const medaillesDe = (R, rondes = R.series ? R.series.faites.length : 0, coupe = false) => Math.round(((R.quarts || R.actes || []).reduce((a, x) => a + (x.medailles || 0), 0) + ecussonsDesSeries(rondes, coupe)) * reglesDe(R).prime) + medaillesDeLaCaisse(R);
/*
 * DE COMBIEN LA SAISON EST RATÉE (l'audit des modes, 19 déc. 2026 : la défaite ne disait jamais « presque ») : hors des
 * seize, les points qui te séparent du dernier club des séries (0 : à égalité, battu au bris) ; null en séries, dedans, ou
 * quand la règle de saison classe au pourcentage (des points n'y diraient pas l'écart).
 */
function retardDesSeries(S) {
  const R = S.R;
  if (!R.ligue || R.series || regleDeSaison(R).tri === 'pourcentage' || rangDe(S, 0) <= RUN.LIGUE.PLACES) return null;
  return Math.max(0, pointsDe(R.ligue.fiches[classement(S)[RUN.LIGUE.PLACES - 1]], R) - pointsDe(R.ligue.fiches[0], R));
}
/*
 * LA FIN DE LA RUN : sa cause ('congedie' — plus de cœur —, 'saison' — hors des seize —, 'serie', 'coupe', 'quitte'), ses
 * médailles. `garder` : la fin arrive pendant qu'un match se conclut ; son résultat se montre d'abord.
 */
export function finir(S, cause, { garder = false } = {}) {
  const R = S.R, rondes = R.series ? R.series.faites.length : 0, coupe = cause === 'coupe';
  // La Coupe se grave sur chaque carte de l'effectif qui la gagne.
  if (coupe) R.galons = [...(R.galons || []), ...effectifDe(S).map(j => ({ k: getPlayerKey(j), n: j.n, type: 'coupe' }))];
  R.fin = { cause, rondes, coupe, medailles: medaillesDe(R, rondes, coupe), caisse: medaillesDeLaCaisse(R), matchs: R.matchs.length, rang: R.ligue ? rangDe(S, 0) : null, pts: R.ligue ? pointsDe(R.ligue.fiches[0], R) : 0, retard: retardDesSeries(S) };
  if (!garder) R.phase = 'fin';
  figer(S);
  return R.phase;
}
export const forceDe = S => force(S.toi);
