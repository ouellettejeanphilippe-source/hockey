/**
 * LES NIVEAUX DE JOUEUR (S80) — ce qu'un joueur a VALU dans sa vraie saison,
 * lu dans ses vraies statistiques, jamais dans une cote.
 *
 * JP : *packs selon les niveaux de joueurs, genre joueur moins bons plus
 * fréquents, du moins, joueurs brisés moins fréquents*.
 *
 * Un pack pigeait presque uniformément dans la moitié productive d'une
 * saison : Gretzky à 212 points sortait aussi souvent qu'un joueur de soutien.
 * Une vraie boîte de cartes ne marche pas comme ça — ni une boîte de hockey,
 * ni un booster Pokémon : les joueurs ordinaires sortent souvent, les
 * vedettes rarement, et la carte qui casse tout, presque jamais. Pour tirer
 * comme ça, il faut d'abord savoir qui est ordinaire et qui est hors normes.
 *
 * LE NIVEAU EST UN RANG. Parmi les RÉGULIERS de sa saison — ceux de l'étoile
 * de S78 : 40 matchs, ou la moitié d'une saison écourtée ; 30 pour un
 * gardien, ou 35 % de la saison —, à son POSTE (avants, défenseurs,
 * gardiens) : aux points par match pour un patineur, aux buts évités pour un
 * gardien. Le rang se prend à son poste parce qu'un défenseur à 60 points
 * est une vedette sans jamais approcher le 4 % du haut de TOUS les pointeurs
 * (avant S80, 51 défenseurs étoiles en 55 saisons ; 388 maintenant).
 *
 * OU À SA DÉFENSE (27 oct. 2026 ; JP, devant une run de « Soutien » qui
 * finit 12e : *clarifier la défense*). Un patineur vaut aussi ce qu'il
 * défend : le même rang, à son poste, sur sa mesure défensive de saison
 * (`mesuresDeSaison`, js/ratings.js — le +/- relatif à son club, les points
 * en désavantage, les minutes ; les mêmes mots que la fiche), et il garde
 * LE MEILLEUR des deux rangs. Jason Smith 2007-08, 10 points et 22 minutes
 * de désavantage par soir, lisait « Soutien » et jouait comme un Pilier ;
 * Craig Ramsay 1974-75, Régulier aux points, est une Étoile à la défense.
 * Un niveau gagné à la défense se dit (`niveauParDefense`, la pastille
 * « déf. ») ; les packs, le classeur et le ballottage le rangent où il joue.
 *
 *   Phénomène   le 1 % du haut      le « brisé » : Orr 1970-71, Gretzky 1981-82
 *   Étoile      le 4 % du haut      l'étoile de S78 (le ruban ★ de la carte)
 *   Pilier      le 20 % du haut
 *   Régulier    la moitié du haut
 *   Soutien     la moitié du bas
 *
 * Une seule définition : l'ÉTOILE du ruban (`estEtoile`, js/game.js), le pack
 * Étoiles et le niveau sont la même chose. Avant S80, l'étoile se lisait aux
 * points TOTAUX de tous les patineurs ensemble et au 8 % des gardiens ; deux
 * définitions de « vedette » côte à côte se seraient contredites sur la même
 * carte. Pas de « Premier trio » : un joueur ne se nomme jamais par une case
 * d'alignement, et un défenseur ou un gardien n'en a pas.
 *
 * Un joueur qui n'est pas un régulier n'a pas de niveau (−1) : il ne sort
 * d'aucun pack par niveau. Un joueur échangé (`x:1`) est dans le vestiaire de
 * chaque club où il a passé, avec les totaux de sa saison : il ne compte
 * qu'une fois dans le rang.
 *
 * TOUT EST PUR : le niveau ne dépend que des joueurs de la saison, calculé
 * une fois par saison (le tableau des joueurs d'un shard sert de clé).
 */

import { mesuresDeSaison } from './ratings.js';
import { estD, points, matchsPleins } from './util.js';
import { famillesBrutes, FAMILLES, clesSpeciales, joueursDeLaSaison, getPlayerKey, estUneListeDeSaison } from './sim.js';

/*
 * UNE SEULE ÉCHELLE DE RANG (V25 B1, docs/refonte-v25.md § 4 B) : le joueur, le coach, l'adjoint et la carte de jeu se rangent
 * sur les mêmes cinq niveaux. Chaque niveau porte ce que le jeu en lit : `maitrise`, la force des pouvoirs d'un entraîneur de ce
 * niveau (×0,9 au Soutien, ×1,3 au ★ Phénomène ; c'était `MAITRISE`) ; `borneV`, ce qu'une carte de jeu ou un adjoint de ce
 * niveau a le droit de valoir en victoires sur ses soirs (1 · 1 · 1,5 · 2,5 · 4 ; c'étaient `BORNE_NIV` et la borne par
 * rareté) ; `cadre`, le métal du carton d'une carte de jeu de ce niveau (les quatre cadres de style.css : la commune, le
 * cadre, l'or, le prisme ; c'était `RARETE_NIV`) ; `tirage`, sa part dans la carte rare d'un pack (55 · 30 · 12 · 3, le
 * Soutien n'en sort pas ; c'était `COTES_CARTES`). Les raretés (commune, peu commune, rare, légendaire) sont parties.
 */
export const NIVEAUX = [
  { cle: 'soutien', nom: 'Soutien', haut: 1, rang: 'la moitié du bas', maitrise: 0.9, borneV: 1, cadre: 'commune', tirage: 0 },
  { cle: 'regulier', nom: 'Régulier', haut: 0.5, rang: 'la moitié du haut', maitrise: 1, borneV: 1, cadre: 'commune', tirage: 55 },
  { cle: 'pilier', nom: 'Pilier', haut: 0.2, rang: 'le 20 % du haut', maitrise: 1.1, borneV: 1.5, cadre: 'peu', tirage: 30 },
  { cle: 'etoile', nom: 'Étoile', haut: 0.04, rang: 'le 4 % du haut', maitrise: 1.2, borneV: 2.5, cadre: 'rare', tirage: 12 },
  { cle: 'phenomene', nom: 'Phénomène', haut: 0.01, rang: 'le 1 % du haut', maitrise: 1.3, borneV: 4, cadre: 'legendaire', tirage: 3 },
];
/* Le nom d'un niveau tel que l'écran le dit : l'étoile devant les deux du haut (« ★ Étoile », « ★ Phénomène »). */
export const nomDuNiveau = k => `${k >= ETOILE ? '★ ' : ''}${(NIVEAUX[k] || NIVEAUX[0]).nom}`;
/* Un niveau sûr, de 0 à 4 ; sans niveau, Régulier. */
export const niveauSur = k => (Number.isInteger(k) && NIVEAUX[k] ? k : REGULIER);
const REGULIER = 1;
export const ETOILE = 3;
export const PHENOMENE = 4;

/* Le groupe du rang : avants, défenseurs, gardiens. */
export const groupeDuJoueur = p => (p.p === 'G' ? 'G' : estD(p) ? 'D' : 'F');
/*
 * LES BUTS ÉVITÉS D'UN GARDIEN (1.0, oct.). JP : *Soutien ?* — Rask (64 matchs, ,915) et
 * Kiprusoff, partants, lisaient « Soutien » : au % d'arrêts seul, le travail ne comptait pas, et un
 * auxiliaire de 30 matchs à ,920 passait devant un partant de 65 à ,915. La mesure est maintenant
 * ce qu'il a évité à son club : ses tirs reçus × (son % d'arrêts − celui de la ligue, pondéré par
 * les tirs). Un partant solide monte ; un auxiliaire chanceux descend. Sans tirs reçus (une vieille
 * fiche), son % d'arrêts contre la ligue, sur des tirs estimés à trente par match.
 */
const SV_LIGUE = new WeakMap();
function svLigue(joueurs) {
  let v = SV_LIGUE.get(joueurs);
  if (v === undefined) {
    let tirs = 0, arrets = 0;
    for (const x of joueurs) if (x.p === 'G' && x.sa && x.sv != null) { tirs += x.sa; arrets += x.sa * x.sv; }
    v = tirs ? arrets / tirs : 0.9;
    SV_LIGUE.set(joueurs, v);
  }
  return v;
}
/* Ce qui se range : les points par match d'un patineur, les buts évités d'un gardien (dans SA saison : `joueurs`). */
export const mesureDuNiveau = (p, joueurs) => (p.p === 'G'
  ? ((p.sa || 30 * (p.gp || 0)) * ((p.sv || 0) - svLigue(joueurs)))
  : points(p) / Math.max(1, p.gp || 0));
const personne = p => (p.id != null ? p.id : `${p.n}_${p.p}`);
/*
 * LES AXES DE L'HEXAGONE (30 oct. 2026 ; JP : *un genre de chart à la FIFA, comme leurs hexagones* ; *hexagone si tu peux avoir
 * des stats pertinentes* ; *les pp, les pk*). Chaque axe est une chose que le moteur JOUE de lui, jamais un chiffre inventé :
 *   un patineur   Tir, Jeu, Défense, Robustesse (les quatre familles, `famillesBrutes`) ; l'Avantage et le Désavantage, les
 *                 clés sur lesquelles le moteur range ses unités spéciales (`clesSpeciales`, js/sim.js : les points en
 *                 avantage et la création, les points en désavantage et la défense — tenus depuis 1970-71) ;
 *   un gardien    les Arrêts (son % d'arrêts, ce que chaque lancer lui demande), la Charge (les lancers reçus par match :
 *                 un % égal sous deux fois les lancers, c'est l'Acrobate et les buts évités) et la Présence (ses matchs :
 *                 la rotation du filet et De fer). Un gardien à ,920 derrière un mur et un à ,920 sous le bombardement
 *                 se distinguent enfin (JP : *ceux qui ont un excellent % ou une MBA, et ceux qui ont les deux*).
 */
export const AXES = {
  F: [...Object.keys(FAMILLES), 'avantage', 'desavantage'],
  D: [...Object.keys(FAMILLES), 'avantage', 'desavantage'],
  G: ['arrets', 'charge', 'presence'],
};
function valeursDesAxes(p, defVue) {
  if (p.p === 'G') return { arrets: p.sv != null ? p.sv : null, charge: p.sa > 0 && p.gp > 0 ? p.sa / p.gp : null, presence: matchsPleins(p) };
  const b = famillesBrutes(p, defVue);
  if (!b) return {};
  const c = clesSpeciales(p);
  return { ...b, avantage: c.an, desavantage: c.dn };
}

/*
 * L'OV, LA MÊME DANS TOUS LES MODES (JP, 31 déc. 2026 : *Utiliser mêmes stats partout* ; docs/decisions.md), SUR TOUTES SES STATS (JP,
 * le même jour : *les ov des joueurs devraient être sur toutes leurs Stats*) : ses cotes (`AXES`), puis ce qu'elles ne lisent pas
 * (`STATS_DE_PLUS`), chacune son rang sur 20 à son poste. Les poids, en %, de trois régressions sur 1354 clubs-saisons : la différence de
 * buts de la saison, celle d'après, et surtout ce que gagne ou perd un club quand ses joueurs changent (JP, 2 janv. 2027 : *assurer qu'ils
 * prédisent bien l'impact d'un joueur*) : là, le +/- suit le club et pesait trop (15 %, à 10), le temps de glace et le tir d'un défenseur,
 * pas assez. Chaque stat pèse au moins 3 % ; ce qu'un gardien doit à son club (victoires, moyenne, blanchissages), 15 % au plus.
 * Une stat que la ligue ne tenait pas (les mises en échec avant 2005-06…) ne pèse pas : les autres prennent sa part.
 */
const POIDS_DU_JOUEUR = {
  F: { jeu: 17, tir: 15, avantage: 14, plusMoins: 10, minutes: 8, provoquees: 7, defense: 5, vols: 5, desavantage: 4, robustesse: 3, echecs: 3, blocs: 3, revirements: 3, misesAuJeu: 3 },
  D: { tir: 17, defense: 16, jeu: 11, plusMoins: 10, minutes: 10, desavantage: 9, avantage: 6, vols: 4, revirements: 4, provoquees: 4, robustesse: 3, echecs: 3, blocs: 3 },
  G: { arrets: 75, moyenne: 9, presence: 7, charge: 3, victoires: 3, blanchissages: 3 },
};
/*
 * L'ATTAQUANT DÉFENSIF (JP, 1er janv. 2027 : *un attaquant défensif comme Danault et autres […] les rapprocher des vedettes sans trop
 * les rapprocher*). Ses stats de défense, à part : meilleures que sa moyenne, elles lui rendent `PART_DEFENSE` de l'écart (sur
 * carte : « Plus franchement », 40 % ; un quart proposé).
 */
const DEFENSE_D_UN_AVANT = { defense: 35, desavantage: 35, misesAuJeu: 10, blocs: 10, vols: 10 }, PART_DEFENSE = 0.4;
/* Les stats que les cotes ne lisent pas, le plus haut le mieux. Le +/- et les victoires d'une courte saison se retiennent vers zéro. */
const parMatch = (x, p, de = 0) => (x != null ? x / Math.max(1, (p.gp || 0) + de) : null);
const moins = x => (x != null ? -x : null);
const STATS_PATINEUR = {
  plusMoins: p => parMatch(p.pm, p, 15), minutes: p => p.toi, echecs: p => p.ht, blocs: p => p.bl, vols: p => p.tk,
  revirements: p => moins(p.gv), provoquees: p => p.pd, misesAuJeu: p => p.fo,
};
const STATS_DE_PLUS = {
  F: STATS_PATINEUR, D: STATS_PATINEUR,
  G: { victoires: p => parMatch(p.w, p, 5), moyenne: p => moins(p.ga), blanchissages: p => parMatch(p.so, p) },
};
/* Le rang d'une valeur dans une liste montante, sur 20, en cloche. */
const rangSurVingt = (L, v) => {
  let n = 0; while (n < L.length && L[n] < v) n++;
  const u = 2 * (n / L.length - 0.5);
  return Math.max(1, Math.min(20, 1 + Math.round(19 * (0.5 + 0.5 * Math.sign(u) * u * u))));
};

const SAISONS = new WeakMap();
function saisonDe(joueurs) {
  let s = SAISONS.get(joueurs);
  if (s) return s;
  let gpMax = 1;
  for (const x of joueurs) gpMax = Math.max(gpMax, x.gp || 0);
  // Les réguliers de l'étoile de S78 : une saison écourtée (ou en cours) abaisse le seuil.
  const minP = Math.min(40, Math.floor(gpMax * 0.5)), minG = Math.min(30, Math.floor(gpMax * 0.35));
  const regulier = p => (p.gp || 0) >= (p.p === 'G' ? minG : minP);
  const vus = new Set(), uniques = [];
  for (const p of joueurs) { const k = personne(p); if (!vus.has(k)) { vus.add(k); uniques.push(p); } }
  // Le seuil de chaque niveau, par groupe : la mesure du dernier joueur de sa part du haut — aux points
  // (`seuils`), et à la défense (`seuilsDef`, les patineurs seulement).
  const mes = mesuresDeSaison(joueurs);
  // Une copie (un joueur de ta run) n'est plus dans la liste de sa saison : elle y lit la mesure de sa fiche, mêmes stats. Une liste
  // passée à la main (un shard : Sur glace, ses calibrages) garde la lecture d'avant, par l'objet seulement.
  const parCle = estUneListeDeSaison(joueurs) ? new Map(joueurs.map(x => [getPlayerKey(x), x])) : null;
  const mesureDe = p => mes.get(p) || (parCle && mes.get(parCle.get(getPlayerKey(p)))) || null;
  const defDe = p => mesureDe(p)?.def ?? null, axesDe = p => valeursDesAxes(p, mesureDe(p)?.defVue ?? p.md ?? 0.5);
  const seuilsSur = (g, f) => {
    const r = uniques.filter(p => groupeDuJoueur(p) === g && regulier(p)).map(f).filter(x => x != null).sort((a, b) => b - a);
    return NIVEAUX.map(N => (r.length ? r[Math.max(0, Math.ceil(r.length * N.haut) - 1)] : Infinity));
  };
  const seuils = {}, seuilsDef = {};
  for (const g of ['F', 'D', 'G']) { seuils[g] = seuilsSur(g, p => mesureDuNiveau(p, joueurs)); seuilsDef[g] = g === 'G' ? null : seuilsSur(g, defDe); }
  const rang = (t, m) => { if (m == null || !t) return 0; for (let k = NIVEAUX.length - 1; k > 0; k--) if (m >= t[k]) return k; return 0; };
  const niveauAuxPoints = p => (regulier(p) ? rang(seuils[groupeDuJoueur(p)], mesureDuNiveau(p, joueurs)) : -1);
  const niveauALaDefense = p => (regulier(p) ? rang(seuilsDef[groupeDuJoueur(p)], defDe(p)) : -1);
  const niveau = p => Math.max(niveauAuxPoints(p), niveauALaDefense(p));
  const parDefense = p => regulier(p) && niveauALaDefense(p) > niveauAuxPoints(p);
  const parNiveau = NIVEAUX.map(() => []);
  for (const p of uniques) { const k = niveau(p); if (k >= 0) parNiveau[k].push(p); }
  // CEUX QUI N'ONT PAS DE NIVEAU (Jalon P2b, tout se pige) : sous le seuil d'un régulier, ou la seconde fiche d'un
  // joueur échangé. Les packs les donnent comme des Soutien, à petit poids (`PART_HORS_NIVEAU`, js/packs.js).
  const classes = new Set(parNiveau.flat());
  const horsNiveau = joueurs.filter(p => !classes.has(p));
  // LA COTE SUR 20 (docs/cotes-sur-20.md) : la même mesure que le niveau, déroulée entre ses seuils — le bas de Soutien est
  // à 1, le haut de Soutien à 8, Régulier 9 à 12, Pilier 13 à 16, Étoile 17 à 19, Phénomène 20. Le meilleur des points et de la défense.
  const ECHELLE = [1, 9, 13, 17, 20];
  const surVingt = (t, m) => {
    if (m == null || !t || !Number.isFinite(t[0])) return null;
    if (m >= t[4]) return 20;
    for (let k = 3; k >= 0; k--) {
      if (m < t[k]) continue;
      const a = ECHELLE[k], b = ECHELLE[k + 1], f = t[k + 1] > t[k] ? (m - t[k]) / (t[k + 1] - t[k]) : 0;
      return Math.min(b - 1, Math.floor(a + (b - a) * f));
    }
    return 1;
  };
  const cote = (p, aux_points = false) => {
    const g = groupeDuJoueur(p);
    // Qui a trop peu joué pour un niveau a quand même sa cote, à son rythme (JP, 28 déc. 2026, sur carte) : ses points par match tels
    // quels, les buts évités d'un gardien ramenés aux matchs d'un régulier. Sans elle, l'Alignement montrait un tiret et le comptait pour 0.
    if (!regulier(p)) return surVingt(seuils[g], mesureDuNiveau(p, joueurs) * (g === 'G' ? minG / Math.max(1, p.gp || 0) : 1));
    const a = surVingt(seuils[g], mesureDuNiveau(p, joueurs)), d = seuilsDef[g] && !aux_points ? surVingt(seuilsDef[g], defDe(p)) : null;
    return Math.max(a ?? 1, d ?? 1);
  };
  // LES COTES D'UN JOUEUR (`AXES`) : son rang dans sa saison, à son poste, sur ce que le moteur lit de chaque axe, déroulé
  // de 1 (le dernier) à 20 (le premier), en cloche (JP, 30 oct. : *des joueurs vraiment performants, c'est rare ; la
  // plupart sont bons, moyens ou poches*) : le milieu du rang s'étale sur 10, les bouts se resserrent — un 19 ou un 20 est
  // rare. Le rang d'un régulier, pour lui comme pour qui joue peu.
  // Les listes d'un poste se bâtissent à la première carte qui les demande : la moitié du temps de l'échelle, que le niveau seul ne lit pas.
  const listes = {};
  const listesDe = g => {
    if (listes[g]) return listes[g];
    const valeurs = uniques.filter(p => groupeDuJoueur(p) === g && regulier(p)).map(axesDe);
    listes[g] = Object.fromEntries(AXES[g].map(k => [k, valeurs.map(v => v[k]).filter(x => x != null).sort((a, b) => a - b)]));
    return listes[g];
  };
  const axes = p => {
    const g = groupeDuJoueur(p), v = axesDe(p), out = {}, duPoste = listesDe(g);
    for (const k of AXES[g]) {
      const L = duPoste[k];
      if (v[k] == null || !L.length) continue;
      out[k] = rangSurVingt(L, v[k]);
    }
    return Object.keys(out).length ? out : null;
  };
  // L'OV (`POIDS_DU_JOUEUR`) : la moyenne pesée de ses cotes et de ses autres stats, puis son rang parmi les réguliers de son poste, en
  // cloche lui aussi. Une stat que moins de dix réguliers ont ne se range pas.
  const deplus = {}, listeDePlus = (g, k) => (deplus[g + k] ||= uniques.filter(x => groupeDuJoueur(x) === g && regulier(x)).map(STATS_DE_PLUS[g][k]).filter(x => x != null).sort((a, b) => a - b));
  const moyenneDe = (p, g, w, a) => {
    let t = 0, n = 0;
    for (const k in w) {
      let c = a[k];
      if (STATS_DE_PLUS[g][k]) { const v = STATS_DE_PLUS[g][k](p), L = v != null ? listeDePlus(g, k) : []; c = L.length >= 10 ? rangSurVingt(L, v) : null; }
      if (c != null) { t += w[k] * c; n += w[k]; }
    }
    return n ? t / n : null;
  };
  const brutes = {}, brute = p => {
    const g = groupeDuJoueur(p), a = axes(p);
    if (!a) return null;
    const m = moyenneDe(p, g, POIDS_DU_JOUEUR[g], a);
    return g === 'F' && m != null ? m + PART_DEFENSE * Math.max(0, (moyenneDe(p, g, DEFENSE_D_UN_AVANT, a) ?? 0) - m) : m;
  };
  const ov = p => {
    const g = groupeDuJoueur(p), m = brute(p);
    if (m == null) return null;
    const L = brutes[g] ||= uniques.filter(x => groupeDuJoueur(x) === g && regulier(x)).map(brute).filter(x => x != null).sort((a, b) => a - b);
    let n = 0; while (n < L.length && L[n] < m) n++;
    const u = Math.min(1, 2 * (n / Math.max(1, L.length - 1) - 0.5));
    return Math.round(51 + 48 * (0.5 + 0.5 * Math.sign(u) * u * u));
  };
  s = { niveau, parDefense, seuils, parNiveau, horsNiveau, cote, axes, ov };
  SAISONS.set(joueurs, s);
  return s;
}
/* Le niveau d'un joueur (0 à 4, ou −1 s'il n'est pas un régulier) parmi les joueurs de SA saison. */
export const niveauDe = (p, joueurs) => (p && joueurs ? saisonDe(joueurs).niveau(p) : -1);
/* Vrai quand c'est sa défense, pas ses points, qui lui donne son niveau : la pastille le dit (« déf. »). */
export const niveauParDefense = (p, joueurs) => !!(p && joueurs && saisonDe(joueurs).parDefense(p));
/* Les réguliers d'une saison rangés par niveau (une personne une fois). */
export const joueursParNiveau = joueurs => saisonDe(joueurs).parNiveau;
export const joueursHorsNiveau = joueurs => saisonDe(joueurs).horsNiveau;
/* Ses cotes sur 20 (`AXES` : six pour un patineur, trois pour un gardien) dans SA saison, ou null (un joueur sans lecture).
   Sans liste, la saison est celle des joueurs enregistrés (`joueursDeLaSaison`, js/sim.js) : Sur table lit ainsi (V25 A2). */
export const axes20 = (p, joueurs = joueursDeLaSaison(p && p.s)) => (p && joueurs ? saisonDe(joueurs).axes(p) : null);
/* La cote sur 20 d'un joueur dans SA saison (1 à 20) ; sous le seuil d'un régulier, à son rythme (son niveau, lui, reste à −1). Un appui à lire après le niveau, jamais un tri. */
export const cote20 = (p, joueurs = joueursDeLaSaison(p && p.s), auxPointsSeulement = false) => (p && joueurs ? saisonDe(joueurs).cote(p, auxPointsSeulement) : null);
/* Son OV, de 51 à 99, dans SA saison, ou null : le chiffre qui le résume à l'écran, dans tous les modes. */
export const ovDe = (p, joueurs = joueursDeLaSaison(p && p.s)) => (p && joueurs ? saisonDe(joueurs).ov(p) : null);
