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
 * La forme, et rien d'autre : { cartes: { cle: { n (exemplaires), niv (son niveau), compte (une carte qui grandit) } }, adjoints: { cle: charges },
 * jetons, bonus: { plus, garantie }, paquet: { cle: exemplaires au paquet }, maudites: { cle: exemplaires } }. Une carte maudite
 * (V35) n'est pas à collectionner : elle entre par un pacte, part par l'aumônier, et va toujours au paquet.
 */
import { CARTES, ADJOINTS, REGLE, DU_BADGE } from './combat.js';
import { generateur } from './util.js';

/* Les chiffres : les cartes d'une pochette, la chance qu'une des cartes soit une charge d'adjoint, le plancher du coup de pouce. */
export const COLLECTION = { JETONS_DE_DEPART: 40, PAR_CARTE: 2, PAR_POCHETTE: 3, P_CHARGE: 0.25, GARANTIE_NIVEAU: 3, PAQUET_MAX: 20 };
/* Tout ce qui sort d'une pochette : les cartes de jeu, à condition, et les huit cartes de badge (JP, 14 déc. 2026 : *par les pochettes, comme les autres*). */
export const A_COLLECTIONNER = Object.keys(CARTES).filter(k => CARTES[k].sorte === 'jeu' || CARTES[k].sorte === 'cond' || DU_BADGE.has(k));
/* Le niveau de chaque carte d'une pochette : ◆ à ◆◆◆◆◆, dans cet ordre. */
const CHANCES_DE_NIVEAU = [0.45, 0.30, 0.17, 0.06, 0.02];
/* La charge d'adjoint d'une pochette : l'adjoint et sa chance. */
export const CHANCES_DU_BANC = [['physio', 0.12], ['gardiens', 0.12], ['avantage', 0.10], ['desavantage', 0.10], ['mises', 0.10], ['video', 0.08], ['eclaireur', 0.04], ['contesteur', 0.06], ['motivateur', 0.05], ['replacement', 0.05], ['defenseurs', 0.04], ['avants', 0.04], ['habiletes', 0.04], ['tableau', 0.03], ['medecin', 0.03]];
/* Les deux bonus, gagnés en jouant (JP, 13 déc. 2026 : ils ne se vendent plus) ; chacun sert à ta prochaine pochette. */
export const BONUS = {
  plus: { nom: 'Une carte de plus', dit: 'Ta prochaine pochette a une carte de plus.', gagne: 'Gagné en gagnant un gros match aux cartes.' },
  garantie: { nom: 'Le coup de pouce', dit: `Ta prochaine pochette a une carte ${'◆'.repeat(COLLECTION.GARANTIE_NIVEAU)} ou mieux.`, gagne: 'Gagné en tenant un objectif du proprio à la fin d\'un quart.' },
};
/* Le lot de départ, donné une fois : quatorze cartes de niveau ◆ et ◆◆, des doublons compris, de quoi bâtir un premier paquet. */
const LOT_DE_DEPART = ['deuxun', 'deuxun', 'sortie', 'sortie', 'entree', 'pointe', 'pointe', 'miseenjeu', 'degagement', 'transversale', 'echecavant', 'premiere', 'relais', 'egal'];

/* Le paquet de départ d'une run · bêta (JP, 12 déc. 2026) : le lot de départ, le même pour toutes les runs, deux au plus de la même carte. */
export const paquetDeDepart = () => LOT_DE_DEPART.reduce((p, cle) => ({ ...p, [cle]: Math.min(COLLECTION.PAR_CARTE, (p[cle] || 0) + 1) }), {});

const nivDe = cle => CARTES[cle].niveau || 1;
/* Une carte de plus à la collection : rend « nouvelle » ou « doublon ». */
function ajouter(J, cle) {
  const x = J.cartes[cle];
  if (x) { x.n++; return 'doublon'; }
  J.cartes[cle] = { n: 1, niv: nivDe(cle) };
  return 'nouvelle';
}
/* La collection neuve : le lot de départ, tout au paquet, et les jetons de départ. */
export function collectionNeuve() {
  const J = { cartes: {}, adjoints: {}, jetons: COLLECTION.JETONS_DE_DEPART, bonus: { plus: 0, garantie: 0 }, paquet: {} };
  for (const cle of LOT_DE_DEPART) { ajouter(J, cle); J.paquet[cle] = Math.min(COLLECTION.PAR_CARTE, J.cartes[cle].n); }
  return J;
}
/* Une collection relue du cartable, complétée de ce qui lui manquerait ; une carte qui n'existe plus s'ignore. */
export function relireLaCollection(x) {
  if (!x || typeof x !== 'object' || typeof x.cartes !== 'object') return null;
  const J = { cartes: {}, adjoints: {}, jetons: Math.max(0, Number(x.jetons) || 0), bonus: { plus: 0, garantie: 0, ...(x.bonus || {}) }, paquet: {} };
  for (const [cle, n] of Object.entries(x.maudites || {})) if (CARTES[cle] && CARTES[cle].sorte === 'maudite' && n > 0) (J.maudites ||= {})[cle] = Math.floor(n);
  for (const [cle, c] of Object.entries(x.cartes)) if (A_COLLECTIONNER.includes(cle) && c && c.n > 0) J.cartes[cle] = { n: c.n, niv: nivDe(cle), ...(CARTES[cle].grandit && c.compte > 0 ? { compte: Math.floor(c.compte) } : {}) };
  for (const [cle, n] of Object.entries(x.adjoints || {})) if (ADJOINTS[cle] && n > 0) J.adjoints[cle] = n;
  for (const [cle, n] of Object.entries(x.paquet || {})) if (J.cartes[cle] && n > 0) J.paquet[cle] = Math.min(n, J.cartes[cle].n, COLLECTION.PAR_CARTE);
  tenirLePlafond(J);
  return J;
}
const tailleDuPaquet = J => Object.values(J.paquet).reduce((a, n) => a + n, 0);
/* Les places du paquet d'une collection d'avant : ses cartes choisies ET ses maudites ; `PAQUET_MAX` au plus. */
const placesPrises = J => tailleDuPaquet(J) + Object.values(J.maudites || {}).reduce((a, n) => a + n, 0);
/* Une maudite entrée dans un paquet plein y prend la place de ta dernière carte choisie, qui retourne à ta collection (rend ce qui sort). */
function tenirLePlafond(J) {
  const sorties = [];
  for (let cles = Object.keys(J.paquet); placesPrises(J) > COLLECTION.PAQUET_MAX && cles.length;) {
    const cle = cles[cles.length - 1];
    if (--J.paquet[cle] <= 0) { delete J.paquet[cle]; cles.pop(); }
    sorties.push(cle);
  }
  return sorties;
}

/*
 * LA CARTE QUI GRANDIT (V35, mécanique neuve 2) : une carte au paquet garde un compte d'un match à l'autre, nourri par ce
 * qui arrive à ton club (une victoire, un blanchissage, un match sur la route), et la carte le relit au match. Certaines se
 * brisent : le compte retombe à zéro (une défaite lave les bas), ou la carte part (le bâton chanceux casse).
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
const tirsDe = (M, c) => ((M.journal && M.journal.lancers) || []).filter(y => y.cote === c).length;
/* Ce que la collection lit d'un match à cartes fini, du côté `c`. */
export const resumeDuMatch = (M, c) => { const o = c === 'A' ? 'B' : 'A'; return { gagne: M.vainqueur === c, ot: !!(M.prolongation || M.barrage), gf: M.pointage[c], ga: M.pointage[o], local: M.local === c, tf: tirsDe(M, c), ta: tirsDe(M, o), collection: M[c].collection || null }; };
/*
 * Nourrir les cartes qui grandissent, au paquet, après un match ; rend ce qui a bougé : { cle, avant, apres } (apres null :
 * partie). `auPaquet` : les cartes du paquet joué — celui de la run (js/run.js `R.paquet`) depuis le 13 déc. 2026.
 */
export function nourrirLaCollection(J, r, graine, auPaquet = Object.keys(J.paquet)) {
  const de = generateur(`${graine}:grandit`), bouge = [];
  // La carte maudite (V35) : ce que le match a fait entrer (un pacte), sortir (l'aumônier) ou briser (le pacte signé).
  const C = r.collection || { entrees: [], sorties: [], brisees: [] };
  for (const cle of C.entrees) { (J.maudites ||= {})[cle] = (J.maudites[cle] || 0) + 1; bouge.push({ cle, maudite: 'entre' }); }
  for (const cle of tenirLePlafond(J)) bouge.push({ cle, horsDuPaquet: true });
  for (const cle of C.sorties) if (J.maudites && J.maudites[cle]) { if (--J.maudites[cle] <= 0) delete J.maudites[cle]; bouge.push({ cle, maudite: 'sort' }); }
  for (const cle of C.brisees) { const x = J.cartes[cle]; if (!x) continue; x.n--; if (x.n <= 0) { delete J.cartes[cle]; delete J.paquet[cle]; } else if (J.paquet[cle]) J.paquet[cle] = Math.min(J.paquet[cle], x.n); bouge.push({ cle, avant: x.n + 1, apres: null }); }
  for (const cle of auPaquet.slice().sort()) {
    const g = CARTES[cle] && CARTES[cle].grandit, x = J.cartes[cle]; if (!g || !x) continue;
    const avant = x.compte || 0, apres = GRANDIT[g](avant, r, de);
    if (apres === null) { x.n--; delete x.compte; if (x.n <= 0) { delete J.cartes[cle]; delete J.paquet[cle]; } else if (J.paquet[cle]) J.paquet[cle] = Math.min(J.paquet[cle], x.n); }
    else if (apres) x.compte = apres; else delete x.compte;
    if (apres !== avant) bouge.push({ cle, avant, apres });
  }
  return bouge;
}

/* Le niveau tiré d'une carte, au-dessus d'un plancher (le coup de pouce). */
function niveauTire(de, plancher = 1) {
  const r = de(); let a = 0;
  for (let i = 0; i < CHANCES_DE_NIVEAU.length; i++) { a += CHANCES_DE_NIVEAU[i]; if (r < a) return Math.max(plancher, i + 1); }
  return CHANCES_DE_NIVEAU.length;
}
/*
 * LES CARTES D'UNE POCHETTE (docs/refonte-v35-paquet.md § 3.5). `de` : un dé de [0, 1). `n` cartes, chacune à son niveau
 * (`plancher` : le niveau le plus bas qui sort) ; une d'elles, une fois sur quatre, est une charge d'adjoint. Les bonus en
 * réserve servent ici (une carte de plus ; la première au niveau du coup de pouce). Tout va à la collection, qui est l'album
 * de ce que tes pochettes ont montré. Rend ce qui est sorti : { cle, niv, sort, n } ou { adjoint, n }.
 */
export function tirerLesCartes(J, de, { n = COLLECTION.PAR_POCHETTE, plancher = 1 } = {}) {
  const total = n + (J.bonus.plus > 0 ? 1 : 0), garantie = J.bonus.garantie > 0;
  if (J.bonus.plus > 0) J.bonus.plus--;
  if (garantie) J.bonus.garantie--;
  const charge = de() < COLLECTION.P_CHARGE ? 1 + Math.floor(de() * (total - 1)) : -1;
  return Array.from({ length: total }, (_, i) => {
    if (i === charge) {
      let r = de(), cle = CHANCES_DU_BANC[CHANCES_DU_BANC.length - 1][0];
      for (const [k, p] of CHANCES_DU_BANC) { if (r < p) { cle = k; break; } r -= p; }
      J.adjoints[cle] = (J.adjoints[cle] || 0) + 1;
      return { adjoint: cle, n: J.adjoints[cle] };
    }
    const niv = niveauTire(de, garantie && i === 0 ? Math.max(plancher, COLLECTION.GARANTIE_NIVEAU) : plancher), du = A_COLLECTIONNER.filter(k => nivDe(k) === niv);
    const cle = du[Math.floor(de() * du.length)];
    return { cle, niv, sort: ajouter(J, cle), n: J.cartes[cle].n };
  });
}
/* Les charges d'adjoint dépensées au match : celles du club (la ceinture de départ) partent d'abord, puis celles de ta collection. */
export function apresLesCharges(J, restantes) {
  for (const cle of Object.keys(J.adjoints)) { J.adjoints[cle] = Math.min(J.adjoints[cle], restantes[cle] || 0); if (!J.adjoints[cle]) delete J.adjoints[cle]; }
}
