/*
 * LA COLLECTION DU MATCH À CARTES (V35, partie 5, P0 ; JP, 10 déc. 2026 : *jouer, gagner des jetons, acheter des packs,
 * espérer avoir qqchose de bon, monter son deck, gagner des bonus qui permettent d'avoir plus de cartes ou des meilleures* ;
 * tranché le même soir : la collection se garde d'une partie à l'autre, dans le cartable ; depuis le 13 déc. 2026, elle est
 * l'album de ce que tes pochettes ont montré, le paquet se bâtit dans la run (js/run.js) et les bonus ne se gagnent qu'en
 * jouant). Pur : aucun DOM, aucun stockage. L'objet vit au cartable (`jeuDuCartable`, `garderLeJeu`, js/cartable.js).
 *
 * Ce qui se collectionne : les cartes de jeu sur glace et les cartes à conditions. Les cartes de base sont à tout le monde ;
 * les cartes de badge viennent de tes joueurs, comme le temps d'arrêt, la mise en place et le réservoir viennent de ton club.
 *
 * La forme, et rien d'autre : { cartes: { cle: { n (exemplaires), niv (son niveau) } }, jetons }. L'ALBUM, ET RIEN QUI REND PLUS
 * FORT (V36, tranche 2 ; JP, 18 déc. 2026 : *la force ne passe pas d'une run à l'autre : tout repart à zéro*) : les charges
 * d'adjoint, les cartes maudites, le compte des cartes qui grandissent et les deux bonus vivent dans la run (js/run.js
 * `R.charges`, `R.maudites`, `R.comptes`, `R.bonus`) ; une collection d'avant se relit sans eux (`relireLaCollection`), et une
 * run entamée avant les reçoit une fois (`heriterDeLaCollection`, js/run.js). Le paquet d'avant le 12 déc. 2026 part aussi.
 */
import { CARTES, REGLE, DU_BADGE } from './combat.js';

/* Les chiffres : les cartes d'une pochette, la chance qu'une des cartes soit une charge d'adjoint, le plancher du coup de pouce. */
export const COLLECTION = { JETONS_DE_DEPART: 40, PAR_CARTE: 1, PAR_POCHETTE: 3, P_CHARGE: 0.25, GARANTIE_NIVEAU: 3 };
/* Tout ce qui sort d'une pochette : les cartes de jeu, à condition, et les huit cartes de badge (JP, 14 déc. 2026 : *par les pochettes, comme les autres*). */
export const A_COLLECTIONNER = Object.keys(CARTES).filter(k => CARTES[k].sorte === 'jeu' || CARTES[k].sorte === 'cond' || DU_BADGE.has(k));
/* Le niveau de chaque carte d'une pochette : ◆ à ◆◆◆◆◆, dans cet ordre. */
const CHANCES_DE_NIVEAU = [0.45, 0.30, 0.17, 0.06, 0.02];
/*
 * L'ÉTAGE PAR QUART (V36, docs/refonte-v36-banque-de-cartes.md § 3.6 ; la tranche 3 de la V35) : la part de chaque étage dans une pochette,
 * quart par quart (les séries tirent comme le quart IV) ; dans l'étage, le niveau se tire comme avant. Une pointue ne sort jamais au quart I.
 */
export const ETAGES = ['generale', 'club', 'pointue'];
export const ETAGES_DU_QUART = [[0.80, 0.20, 0], [0.55, 0.35, 0.10], [0.35, 0.40, 0.25], [0.20, 0.40, 0.40]];
/*
 * LES FAMILLES POINTUES (V36, § 3.6, la tranche 6 ; JP, 18 déc. 2026 : *les exploits, dans l'ordre*) : les treize pointues en cinq familles, chacune
 * ouverte par un exploit de ta carrière (le méta : `jalons`, `coupes` ; `famillesOuvertes`, js/rogue.js), le vestiaire dès la première run.
 * Fermée, une famille ne sort pas des pochettes ; la page Variété du Club dit l'exploit qui l'ouvre. De la variété, pas de la force. Les maudites
 * du pacte ne sortent d'aucune pochette (elles viennent de ses cartes).
 */
export const FAMILLES_POINTUES = {
  vestiaire: { nom: 'Le vestiaire', cartes: ['polissage', 'oxygene'], exploit: null, dit: 'dès la première run' },
  triche: { nom: 'La triche', cartes: ['palette93', 'jambieres', 'chronomaison', 'mesurepalette'], exploit: 'series', dit: 'jouer les séries' },
  superstitions: { nom: 'Les superstitions', cartes: ['gloria', 'batonchanceux', 'barbe'], exploit: 'ronde', dit: 'gagner une ronde' },
  violence: { nom: 'La violence', cartes: ['coudetete', 'echecderriere'], exploit: 'finale', dit: 'jouer la finale' },
  pacte: { nom: 'Le pacte', cartes: ['pacte', 'aumonier'], exploit: 'coupe', dit: 'gagner la Coupe' },
};
/* La famille pointue d'une carte, ou null. */
export const familleDe = cle => Object.keys(FAMILLES_POINTUES).find(f => FAMILLES_POINTUES[f].cartes.includes(cle)) || null;
/* La charge d'adjoint d'une pochette : l'adjoint et sa chance. */
export const CHANCES_DU_BANC = [['physio', 0.12], ['gardiens', 0.12], ['avantage', 0.10], ['desavantage', 0.10], ['mises', 0.10], ['video', 0.08], ['eclaireur', 0.04], ['contesteur', 0.06], ['motivateur', 0.05], ['replacement', 0.05], ['defenseurs', 0.04], ['avants', 0.04], ['habiletes', 0.04], ['tableau', 0.03], ['medecin', 0.03]];
/* Les deux bonus, gagnés en jouant (JP, 13 déc. 2026 : ils ne se vendent plus) ; chacun sert à ta prochaine pochette de la run. */
export const BONUS = {
  plus: { nom: 'Une carte de plus', dit: 'Ta prochaine pochette a une carte de plus.', gagne: 'Gagné en gagnant un gros match aux cartes.' },
  garantie: { nom: 'Le coup de pouce', dit: `Ta prochaine pochette a une carte ${'◆'.repeat(COLLECTION.GARANTIE_NIVEAU)} ou mieux.`, gagne: 'Gagné en tenant un objectif du proprio à la fin d\'un quart.' },
};
/* Le lot de départ, donné une fois : quinze cartes différentes de niveau ◆ et ◆◆. */
// Un deck de six cartes différentes (30 déc. 2026) : six dorées, et trois de chaque autre couleur, pour que les quatre idées se jouent dès le premier soir.
const LOT_DE_DEPART = ['deuxun', 'entree', 'sortie', 'pointe', 'deviation', 'riposte', 'relais', 'premiere', 'miseenjeu', 'couvrir', 'degagement', 'decalage', 'echecavant', 'plombier', 'bousculer'];

/* Le paquet de départ d'une run · bêta (JP, 12 déc. 2026) : le lot de départ, le même pour toutes les runs. */
export const paquetDeDepart = () => LOT_DE_DEPART.reduce((p, cle) => ({ ...p, [cle]: Math.min(COLLECTION.PAR_CARTE, (p[cle] || 0) + 1) }), {});

const nivDe = cle => CARTES[cle].niveau || 1;
/* L'étage d'une carte qui sort des pochettes : le sien ; une carte de badge est de club. */
export const etageDe = cle => CARTES[cle].etage || 'club';
/* L'étage tiré d'une carte, à la table de son quart (0 à 3). */
function etageTire(de, quart) {
  const t = ETAGES_DU_QUART[Math.max(0, Math.min(ETAGES_DU_QUART.length - 1, quart))], r = de(); let a = 0;
  for (let i = 0; i < t.length; i++) { a += t[i]; if (r < a && t[i] > 0) return ETAGES[i]; }
  return ETAGES[t.findLastIndex(p => p > 0)];
}
/* Une carte de plus à la collection : rend « nouvelle » ou « doublon ». */
function ajouter(J, cle) {
  const x = J.cartes[cle];
  if (x) { x.n++; return 'doublon'; }
  J.cartes[cle] = { n: 1, niv: nivDe(cle) };
  return 'nouvelle';
}
/* La collection neuve : le lot de départ à l'album, et les jetons de départ. */
export function collectionNeuve() {
  const J = { cartes: {}, jetons: COLLECTION.JETONS_DE_DEPART };
  for (const cle of LOT_DE_DEPART) ajouter(J, cle);
  return J;
}
/*
 * Une collection relue du cartable : l'album et les jetons, rien d'autre ; une carte qui n'existe plus s'ignore. Ce qu'une
 * collection d'avant portait de force (`adjoints`, `maudites`, `bonus`, `paquet`, le `compte` d'une carte) ne se relit pas :
 * le prochain `garderLeJeu` l'efface (une run en cours l'a reçu d'abord : `heriterDeLaCollection`, js/run.js).
 */
export function relireLaCollection(x) {
  if (!x || typeof x !== 'object' || typeof x.cartes !== 'object') return null;
  const J = { cartes: {}, jetons: Math.max(0, Number(x.jetons) || 0) };
  for (const [cle, c] of Object.entries(x.cartes)) if (A_COLLECTIONNER.includes(cle) && c && c.n > 0) J.cartes[cle] = { n: c.n, niv: nivDe(cle) };
  return J;
}

/*
 * LA CARTE QUI GRANDIT (V35, mécanique neuve 2) : une carte au paquet de la run garde un compte d'un match à l'autre
 * (`R.comptes`, js/run.js `nourrirLaRun` ; à la collection avant le 18 déc. 2026), nourri par ce qui arrive à ton club (une
 * victoire, un blanchissage, un match sur la route), et la carte le relit au match. Certaines se brisent : le compte retombe à
 * zéro (une défaite lave les bas), ou la carte part (le bâton chanceux casse).
 * `r` : { gagne, ot, gf, ga, local } ; chaque règle rend le compte d'après, ou `null` si la carte part.
 */
const GRANDIT = {
  victoires: (n, r) => (r.gagne ? n + 1 : 0),
  sansDefaite: (n, r) => (r.gagne || r.ot ? n + 1 : 0),
  blanchissages: (n, r) => (r.ga === 0 ? n + 1 : 0),
  buts: (n, r, de) => (de() < REGLE.BATON_CASSE ? null : n + r.gf),
  prolongations: (n, r) => (r.gagne && r.ot ? n + 1 : n),
  route: (n, r) => (r.local ? 0 : n + 1),
  domicile: (n, r) => (r.local ? n + 1 : 0),
  tirs: (n, r) => (r.tf > r.ta ? n + 1 : n),
};
/* Le compte d'après d'une carte qui grandit selon sa règle (`g`), ou `null` si elle se brise. */
export const grandir = (g, n, r, de) => GRANDIT[g](n, r, de);
const tirsDe = (M, c) => ((M.journal && M.journal.lancers) || []).filter(y => y.cote === c).length;
/* Ce que la run lit d'un match à cartes fini, du côté `c`. */
export const resumeDuMatch = (M, c) => { const o = c === 'A' ? 'B' : 'A'; return { gagne: M.vainqueur === c, ot: !!(M.prolongation || M.barrage), gf: M.pointage[c], ga: M.pointage[o], local: M.local === c, tf: tirsDe(M, c), ta: tirsDe(M, o), collection: M[c].collection || null }; };

/* Le niveau tiré d'une carte, au-dessus d'un plancher (le coup de pouce). */
function niveauTire(de, plancher = 1) {
  const r = de(); let a = 0;
  for (let i = 0; i < CHANCES_DE_NIVEAU.length; i++) { a += CHANCES_DE_NIVEAU[i]; if (r < a) return Math.max(plancher, i + 1); }
  return CHANCES_DE_NIVEAU.length;
}
/*
 * LES CARTES D'UNE POCHETTE (docs/refonte-v35-paquet.md § 3.5). `de` : un dé de [0, 1). `n` cartes, chacune à son niveau
 * (`plancher` : le niveau le plus bas qui sort) ; une d'elles, une fois sur quatre, est une charge d'adjoint, que la run garde.
 * Les bonus de la run (`bonus`, `R.bonus`) servent ici (une carte de plus ; la première au niveau du coup de pouce). Les
 * cartes vont à la collection, qui est l'album de ce que tes pochettes ont montré. Rend ce qui est sorti : { cle, niv, sort, n }
 * ou { adjoint }.
 * L'ÉTAGE (V36, § 3.6) : chaque carte tire son étage à la table de `etage` (le quart de la run, 0 à 3 ; l'Époque, un de plus), puis son
 * niveau ; un niveau que l'étage n'a pas prend le plus proche qu'il a (une pointue est ◆◆◆ ou ◆◆◆◆). `barbe` : La barbe peut sortir
 * (le quart IV et les séries : elle ne se joue qu'en séries). Sans `etage` (hors de la run), toute la banque, comme avant.
 * `familles` : les familles pointues ouvertes (FAMILLES_POINTUES) ; une pointue d'une famille fermée ne sort pas. null : toutes.
 * `sauf` : les cartes que la run a déjà ; un deck en veut six différentes, donc la pochette n'offre que du neuf, tant qu'il en reste.
 */
export function tirerLesCartes(J, de, { n = COLLECTION.PAR_POCHETTE, plancher = 1, bonus = null, etage = null, barbe = true, familles = null, sauf = null } = {}) {
  const B = bonus || { plus: 0, garantie: 0 }, total = n + (B.plus > 0 ? 1 : 0), garantie = B.garantie > 0;
  if (B.plus > 0) B.plus--;
  if (garantie) B.garantie--;
  const charge = de() < COLLECTION.P_CHARGE ? 1 + Math.floor(de() * (total - 1)) : -1;
  const deja = sauf && new Set(sauf);
  return Array.from({ length: total }, (_, i) => {
    if (i === charge) {
      let r = de(), cle = CHANCES_DU_BANC[CHANCES_DU_BANC.length - 1][0];
      for (const [k, p] of CHANCES_DU_BANC) { if (r < p) { cle = k; break; } r -= p; }
      return { adjoint: cle };
    }
    const e = etage == null ? null : etageTire(de, etage);
    const permise = A_COLLECTIONNER.filter(k => (e == null || etageDe(k) === e) && (barbe || k !== 'barbe') && (!familles || !familleDe(k) || familles.includes(familleDe(k))));
    const neuves = deja ? permise.filter(k => !deja.has(k)) : [], banque = neuves.length ? neuves : permise;
    // Le niveau que l'étage a, le plus proche du tiré (à égalité, le plus haut) ; la banque épurée n'a plus de ◆◆◆◆◆.
    const voulu = niveauTire(de, garantie && i === 0 ? Math.max(plancher, COLLECTION.GARANTIE_NIVEAU) : plancher);
    const niv = [...new Set(banque.map(nivDe))].sort((a, b) => Math.abs(a - voulu) - Math.abs(b - voulu) || b - a)[0], du = banque.filter(k => nivDe(k) === niv);
    const cle = du[Math.floor(de() * du.length)];
    if (deja) deja.add(cle);
    return { cle, niv, sort: ajouter(J, cle), n: J.cartes[cle].n };
  });
}

