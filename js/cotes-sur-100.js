/**
 * LES COTES SUR 100 (19 déc. 2026). JP : *faire sélection d'équipe et cie plus comme NHL, avec OV, ATT, DEF, etc* ; sur
 * carte : pour chaque club OV, ATT, DEF, GAR, PP, PK, VIT et ROB, *sur 100, comme EA NHL* ; les cotes des joueurs se
 * voient à l'alignement d'avant-match et dans la pause. Rien de neuf : tout se tire des cotes sur 20 (js/niveaux.js, le
 * rang du joueur dans sa saison, à son poste) que Sur glace joue déjà, et des vraies stats d'équipe pour l'avantage.
 *
 * UN JOUEUR — `lireLeJoueur` lit ce que le moteur de Sur glace reçoit (js/physique.js `parametresDuPatineur` et
 * `parametresDuGardien`) : sa cote générale (le patin : la pointe et le départ), Tir, Jeu, Défense, Robustesse, son poids,
 * les Arrêts d'un gardien ; sans lecture (un joueur qui a peu joué), ce que le moteur prend aussi (8 pour la cote, 10
 * ailleurs). Son OV est celui de tous les modes (`ovDe`, js/niveaux.js). Ses
 * cotes passent par `surCent` (js/util.js) : 48 + 2,6 × la cote sur 20, de 51 (un 1) à 99 (un 20) — un régulier ordinaire (10) vers 74, comme une
 * carte de joueur d'EA, où un joueur de la LNH a rarement moins de 60.
 *
 * UN CLUB — l'alignement que Sur glace fait jouer (`alignementDeGlace` : trois trios, deux paires, le partant, comme la
 * ligue bâtit ses adversaires, `autoRoster`), chaque trio et chaque paire pesé selon son temps de glace (`POIDS_TRIOS`,
 * `POIDS_PAIRES`). Huit mesures sur 20 (`brutesDuClub`) :
 *   ATT   l'attaque de ses avants (×0,85) et de ses défenseurs (×0,15) : les cotes offensives de `POIDS_JOUEUR`, à leur poids
 *   DEF   la défense de ses avants et de ses défenseurs, de même (les cotes défensives), moitié-moitié
 *   GAR   les Arrêts du partant
 *   PP    CELUI DES JOUEURS (JP, 21 déc. 2026, sur carte : « Celui des joueurs ») : la moyenne de l'Avantage de ses deux
 *         unités d'avantage, ses six meilleurs avants et ses quatre meilleurs défenseurs à l'Avantage — ce que la glace joue
 *         (`enSituation`, js/physique.js) ; avant, les vraies stats du club dès 1977-78, qui ne se jouaient pas
 *   PK    de même, la moyenne du Désavantage de ses deux unités de désavantage : ses quatre meilleurs avants et ses
 *         quatre meilleurs défenseurs au Désavantage (avant, les Arrêts du partant y pesaient 25 %)
 *   VIT   la cote (le patin) des treize, pesée par le temps de glace
 *   ROB   la Robustesse des treize, plus un point par 4 lb au-dessus du patineur moyen de sa saison
 *   OV    0,45 ATT + 0,25 DEF + 0,30 GAR, en écarts types (`POIDS_OV`) : ce que pèse chaque cote dans un match de Sur glace, à peu près
 * Chacune devient un écart type par rapport aux 1396 clubs-saisons des 55 saisons (`CALIBRE`, mesuré par
 * scripts/check_cotes100.mjs, qui refuse une constante périmée), puis une cote : 77 + 6,5 écarts types au-dessus, 4,3
 * au-dessous (`ECHELLE`), bornée de 50 à 99. Le club médian vers 77, le 1 % du haut vers 91, le meilleur de l'histoire
 * vers 98, le pire vers 61 : un club moyen vers 75-80, les meilleurs dans les 90, les pires dans les 60. Les cotes sur 20
 * sont des rangs dans la saison : un club se lit contre son époque, et le meilleur d'une saison faible reste sous le
 * meilleur d'une saison forte seulement par ce que ses joueurs sont, pas par l'écart de la ligue.
 *
 * Pur : les joueurs d'une saison (le tableau du shard) et ses stats d'équipe entrent, des nombres sortent ; le même
 * module sert l'écran (js/sur-glace.js), le moteur de Sur glace (les paramètres de chaque joueur) et le juge.
 */
import { axes20, cote20, niveauDe, ovDe } from './niveaux.js';
import { getTraits, TRAITS } from './traits.js';
import { FORCES, traitDeGlace } from './glace-traits.js';
import { effetDuPassif } from './glace-passifs.js';
import { passifDe, genreDuPassif, momentDit } from './passifs.js';
import { autoRoster, SLOTS, finitionDeSaison, coupsDe, COUP_MOYEN, badgesDe, profilsDe, PALIERS, copieDeJoueur } from './sim.js';
import { auBonPoste } from './impact.js';
import { passesRelatives } from './ratings.js';
import { statsDeTable } from './table.js';
import { borne, estD, matchsPleins, surCent } from './util.js';

/* ---------- un joueur ---------- */
/*
 * SES TRAITS SUR LA GLACE (JP, 28 déc. 2026, sur carte : *à tous ceux qui se démarquent, 3 max*) : ceux du Rogue, les mêmes. Ses badges
 * (`badgesDe`), dès l'Argent, ou en Bronze si son rôle vaut `BRONZE_NET` sur 100 ; puis ses réputations que son badge ne dit pas déjà
 * (`trait`, la raison du badge). Les plus forts d'abord, `TRAITS_MAX` au plus. Chacun : { cle, g, nom, ico, palier, force, joue }.
 */
const TRAITS_MAX = 3, BRONZE_NET = 68;
export function traitsDeGlace(p) {
  const g = p.p === 'G' ? 'G' : estD(p) ? 'D' : 'F', bs = badgesDe(p) || [], roles = profilsDe(p) || {};
  const badges = bs.filter(b => b.palier >= 2 || (g !== 'G' && roles[b.cle] >= BRONZE_NET) || (g === 'G' && b.palier === 1))
    .map(b => ({ cle: b.cle, nom: b.court || b.nom, ico: b.ico, palier: PALIERS[b.palier].nom, force: FORCES[b.palier] }));
  const dits = new Set(bs.map(b => b.trait));
  const reputations = (getTraits(p) || []).filter(t => !dits.has(t.cle)).map(t => ({ cle: t.cle, nom: TRAITS[t.cle].short, ico: TRAITS[t.cle].icon, palier: null, force: t.niveau ? 0.5 : 1 }));
  return [...badges, ...reputations].filter(t => traitDeGlace(t.cle, g)).sort((a, b) => b.force - a.force).slice(0, TRAITS_MAX)
    .map(t => ({ ...t, g, joue: traitDeGlace(t.cle, g).joue }));
}
/* Son passif du Rogue, tel que la glace le joue (js/glace-passifs.js) : des mots et des noms, rien du joueur. */
function passifDeGlace(p) {
  const x = passifDe(p);
  return x && { nom: x.nom, quand: x.quand, moment: momentDit(x), genre: genreDuPassif(x, p.p === 'G'), legende: !!x.legende };
}
/** Ce que le moteur de Sur glace lit d'un vrai joueur (js/sur-glace.js le donne à `parametresDuPatineur`). */
export function lireLeJoueur(p, tous) {
  if (p.p === 'G') return { arrets: (axes20(p, tous) || {}).arrets || 10, ov: ovDe(p, tous), traits: traitsDeGlace(p), passif: passifDeGlace(p) };
  const ax = axes20(p, tous) || {};
  return {
    cote: (niveauDe(p, tous) >= 0 && cote20(p, tous)) || 8, tir: ax.tir || 10, jeu: ax.jeu || 10, defense: ax.defense || 10, robustesse: ax.robustesse || 10,
    avantage: ax.avantage || 10, desavantage: ax.desavantage || 10, poidsLb: p.wgt || null,
    ov: ovDe(p, tous),   // le chiffre que l'écran montre, le même dans tous les modes ; le moteur ne le lit pas
    traits: traitsDeGlace(p), passif: passifDeGlace(p),
    // SA MAIN : la LNH la dit — un défenseur droitier est « RD », un avant lance de « R » ; sans donnée, gaucher.
    main: p.np === 'RD' || p.sc === 'R' || p.shootsCatches === 'R' ? 'D' : 'G',
    // SA RUDESSE : ses vraies minutes de punition par match à la LNH, si le shard les a (la bagarre).
    pim: p.gp > 0 && p.pim != null ? p.pim / p.gp : null,
    // LES COTES DU MOTEUR DE SAISON (JP, 21 déc. 2026 : *T'as littéralement déjà des cotes pour ça*) : la même cote pour le même
    // geste dans les trois modes. La finition (`finitionDeSaison`, js/sim.js : ses buts sur ses tirs, rapportés à sa ligue) fait la
    // précision du lancer ; la création (`passesRelatives`, js/ratings.js : ses passes par match, rapportées à son poste et sa
    // saison) fait la précision de la passe. Sur 20 par son RANG dans sa saison, à son poste (`rangDeSaison`, comme les autres
    // cotes : 23 déc. 2026, JP : *des joueurs différents* ; avant, `surVingt`, 10 plus 5 par doublement : la finition bornée à
    // 2,2 fois la ligue plafonnait à 15,7 et la création à 17,9, et l'attaque d'élite ne se distinguait pas) ; sans mesure (moins
    // de 20 tirs), la moyenne, 10.
    finition: rangDeSaison(p, tous, 'finition'), creation: rangDeSaison(p, tous, 'creation'),
    // SON GABARIT (`gb`, js/ratings.js : sa taille et son poids, en tiers de sa saison ; JP, 21 déc. 2026 : *Par le profil*) : son départ.
    gabarit: p.gb === 0 || p.gb === 1 || p.gb === 2 ? p.gb : null,
    // SES MISES EN ÉCHEC (JP, 21 déc. 2026 : *T'as littéralement déjà des cotes pour ça*) : ses coups par match, la cote du moteur
    // de saison (`coupsDe`, js/sim.js : comptés dès 2005-06, estimés avant de ses punitions, ses minutes et son gabarit), rapportés à
    // la moyenne de la ligue (`COUP_MOYEN`), sur 20 : 10 à la moyenne, 5 points par doublement.
    coups: surVingt(coupsDe(p) / COUP_MOYEN),
    // LES MISES AU JEU ET LE SOUFFLE DE SUR TABLE (JP, 21 déc. 2026, sur carte : « La force (FO) », « le souffle de Sur table ») :
    // les mêmes chiffres que son pion (`statsDeTable`, js/table.js) ; FO, 1 à 6 (sa Robustesse, son gabarit, le trait Colosse),
    // fait ses mises au jeu ; SO, 2 à 6 (l'usure `r` du moteur de saison, son gabarit), l'usure de ses jambes.
    ...(() => { const t = statsDeTable(p); return { fo: t.FO, so: t.SO }; })(),
  };
}
/*
 * LE RANG DANS SA SAISON, À SON POSTE, d'une mesure du moteur de saison (`finition` : ses buts sur ses tirs, `finitionDeSaison` ;
 * `creation` : ses passes, `passesRelatives`), déroulé de 1 à 20 en cloche comme les cotes de js/niveaux.js (`axes20`) : le
 * milieu s'étale autour de 10, un 19 ou un 20 est rare. Parmi les patineurs de la saison qui ont la mesure et 20 matchs ; sans
 * mesure, 10.
 */
const MESURES = { finition: finitionDeSaison, creation: p => passesRelatives(p) };
const RANGS = new WeakMap();
export function rangDeSaison(p, tous, k) {
  const v = MESURES[k](p);
  if (v == null || !tous) return 10;
  if (!RANGS.has(tous)) RANGS.set(tous, {});
  const g = estD(p) ? 'D' : 'F', c = RANGS.get(tous), cle = k + g;
  if (!c[cle]) c[cle] = tous.filter(q => q && q.p !== 'G' && (estD(q) ? 'D' : 'F') === g && matchsPleins(q) >= 20).map(MESURES[k]).filter(x => x != null).sort((a, b) => a - b);
  const L = c[cle];
  if (!L.length) return 10;
  let n = 0; while (n < L.length && L[n] < v) n++;
  const u = 2 * (n / L.length - 0.5), q = 0.5 + 0.5 * Math.sign(u) * Math.abs(u) ** 2;
  return Math.max(1, Math.min(20, 1 + Math.round(19 * q)));
}
/** Un rapport à la ligue (1 = la moyenne) sur 20 : 10 à la moyenne, 5 points par doublement, de 1 à 20. */
export const surVingt = r => (r > 0 ? Math.round(Math.max(1, Math.min(20, 10 + 5 * Math.log2(r))) * 10) / 10 : 10);
/*
 * CE QUE CHAQUE COTE RAPPORTE, PAR POSTE (JP, 23 déc. 2026 : *l'OV : tout ce qui se joue y pèse, par poste, avec des poids tirés
 * d'une mesure*). scripts/mesure_cotes_glace.mjs : deux clubs pareils, toutes les cotes à 10 sauf une, à un poste, 20 contre 4,
 * 40 matchs de l'IA contre l'IA ; l'écart de buts par match (± 0,55 environ), puis la part de chacune. Mesuré le 23 déc. 2026,
 * après le tir, la passe et le sniper de ce jour :
 *   avants        Vitesse +1,8, Tir +2,0, Précision +1,8, Passe +2,0, Jeu +0,1, Défense +1,8, Mise en échec +0,9, Robustesse −0,1
 *   défenseurs    Vitesse −1,4, Tir +0,5, Précision +0,5, Passe +1,1, Jeu +0,1, Défense −0,1, Mise en échec +0,2, Robustesse −1,0
 * Une cote qui joue mais dont la mesure ne se distingue pas de zéro (ou passe dessous) garde `plancher` : elle se joue (le Jeu,
 * le maniement de ton porteur ; la Défense, le harpon), la mesure ne la voit pas gagner. Aujourd'hui un défenseur de l'IA gagne
 * par sa passe et son lancer, pas par sa Défense : c'est ce que l'OV dit, jusqu'à ce que la glace la fasse payer (la suite de C).
 * Avant (jusqu'au 23 déc. 2026), à la main : un avant 0,30 Tir + 0,30 Jeu + 0,25 la cote + 0,15 Défense ; un défenseur 0,35
 * Défense + 0,25 la cote + 0,20 Jeu + 0,20 Robustesse — la Précision et la Passe, qui se jouent, n'y pesaient pas.
 */
const MESURE_JOUEUR = {
  F: { cote: 1.77, tir: 2.02, finition: 1.80, creation: 2.02, jeu: 0.07, defense: 1.80, coups: 0.93, robustesse: -0.07 },
  D: { cote: -1.43, tir: 0.47, finition: 0.53, creation: 1.05, jeu: 0.07, defense: -0.10, coups: 0.23, robustesse: -1.00 },
};
const PLANCHER_COTE = 0.03;
const normer = m => { const w = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, Math.max(0, v)])), s = Object.values(w).reduce((t, x) => t + x, 0);
  const p = Object.fromEntries(Object.entries(w).map(([k, v]) => [k, Math.max(PLANCHER_COTE, v / s)])), s2 = Object.values(p).reduce((t, x) => t + x, 0);
  return Object.fromEntries(Object.entries(p).map(([k, v]) => [k, Math.round(1000 * v / s2) / 1000])); };
const POIDS_JOUEUR = { F: normer(MESURE_JOUEUR.F), D: normer(MESURE_JOUEUR.D) };
const OFFENSIVES = ['cote', 'tir', 'finition', 'creation', 'jeu'], DEFENSIVES = ['defense', 'coups', 'robustesse'];
const pese = (j, poste, cles) => { const w = POIDS_JOUEUR[poste === 'D' ? 'D' : 'F']; let t = 0, s = 0; for (const k of cles) { t += w[k] * (j[k] ?? 10); s += w[k]; } return t / s; };
const attaqueDe = (j, poste = 'F') => pese(j, poste, OFFENSIVES);
const defenseDuJoueur = (j, poste = 'F') => pese(j, poste, DEFENSIVES);
/*
 * L'OV d'un joueur et les cotes qui comptent à son poste (`poste` : 'F', 'D' ou 'G') : { ov, cotes: [[mot, n]…] }. Un avant :
 * Tir, Jeu, Vitesse, Défense ; un défenseur : Défense, Robustesse, Jeu, Vitesse ; un gardien : ses Arrêts (sa fiche : `ficheDuJoueur`).
 */
export function joueurSur100(j, poste) {
  const cotes = poste === 'G' ? [['ARR', surCent(j.arrets)]]
    : poste === 'D' ? [['DÉF', surCent(j.defense)], ['ROB', surCent(j.robustesse)], ['JEU', surCent(j.jeu)], ['VIT', surCent(j.cote)]]
      : [['TIR', surCent(j.tir)], ['JEU', surCent(j.jeu)], ['VIT', surCent(j.cote)], ['DÉF', surCent(j.defense)]];
  return { ov: j.ov ?? surCent(10), cotes };
}
/*
 * LA FICHE D'UN JOUEUR (20 déc. 2026 ; JP : *les stats des joueurs plus complètes que les trois côtés, faut passe, etc*,
 * comme les cotes de NHL 94 et d'EA NHL). RÈGLE FERME : une cote affichée est jouée. Chaque ligne dit ce qu'elle joue et
 * les paramètres du moteur qu'elle fait bouger (`params` : js/physique.js `parametresDuPatineur`, `parametresDuGardien`) ;
 * scripts/check_fiche.mjs vérifie qu'ils bougent, que le moteur les lit, et que rien de ce qu'il lit n'est caché. Une cote
 * sur 20 qui joue plusieurs gestes est UNE ligne (Jeu : la passe, le maniement, les mises au jeu) : trois lignes au même
 * chiffre feraient croire à trois cotes. Les faits (le poids, la main, le trait, les punitions) jouent aussi, sans être
 * des cotes sur 100.
 */
export const FICHE = {
  patineur: [
    { cle: 'cote', mot: 'Vitesse', joue: 'sa pointe', params: ['vMax'] },
    // `cotes.<clé>` : ce que l'IA lit du joueur (js/glace-ia.js, le lot 5 : le placement) ; check_fiche le cherche là
    { cle: 'tir', mot: 'Tir', joue: 'la force du lancer ; d\'où il tire ; avec la Précision, le sniper ; le placement d\'en face : chez nous, on le prend en premier', params: ['tir', 'sniper', 'cotes.tir'] },
    { cle: 'finition', mot: 'Précision', joue: 'ses buts sur ses tirs : l\'étalement, où il vise ; avec le Tir, le sniper', params: ['precision', 'adresse', 'sniper'] },
    { cle: 'creation', mot: 'Passe', joue: 'ses passes par match : leur justesse, la réception, le duel de la passe coupée', params: ['passe'] },
    { cle: 'jeu', mot: 'Jeu', joue: 'le maniement ; le placement : il se démarque de son couvreur', params: ['maniement', 'cotes.jeu'] },
    { cle: 'defense', mot: 'Défense', joue: 'le harpon, couper une passe ; le placement : faible, il se fait prendre de vitesse', params: ['defense', 'cotes.defense'] },
    { cle: 'coups', mot: 'Mise en échec', joue: 'ses mises en échec par match', params: ['echec'] },
    { cle: 'robustesse', mot: 'Robustesse', joue: 'l\'équilibre en échec, la bagarre', params: ['equilibre', 'robuste'] },
    { cle: 'avantage', mot: 'Avantage', joue: 'sa passe, son lancer en avantage', params: ['an'] },
    { cle: 'desavantage', mot: 'Désavantage', joue: 'harpon, passes coupées, tirs bloqués ; le placement : la boîte', params: ['dn', 'cotes.dn'] },
  ],
  gardien: [
    { cle: 'arrets', mot: 'Arrêts', joue: 'la réaction, la largeur, les rebonds, le harpon, les sorties, la passe en travers', params: ['reaction', 'demi', 'controle', 'harpon', 'defi', 'mord', 'suivi', 'traverse'] },
  ],
  faits: [
    { cle: 'poidsLb', mot: 'Poids', joue: 'masse, pointe, virage', params: ['masse', 'vMax', 'agilite'] },
    { cle: 'gabarit', mot: 'Gabarit', joue: 'son départ', params: ['accel'] },
    { cle: 'main', mot: 'Main', joue: 'le côté de sa lame', params: ['main'] },
    { cle: 'pim', mot: 'Punitions', joue: 'la bagarre', params: ['pim'] },
    { cle: 'fo', mot: 'Mises au jeu', joue: 'la force de Sur table', params: ['mej'] },
    { cle: 'so', mot: 'Souffle', joue: 'ses jambes', params: ['usure'] },
  ],
};
const texteDuFait = {
  poidsLb: j => (j.poidsLb ? `${j.poidsLb} lb` : null),
  gabarit: j => (j.gabarit == null ? null : ['Petit', 'Moyen', 'Matador'][j.gabarit]),
  main: j => (j.main === 'D' ? 'Droitier' : 'Gaucher'),
  pim: j => (j.pim == null ? null : `${j.pim.toFixed(1).replace('.', ',')} par match`),
  fo: j => (j.fo == null ? null : `FO ${j.fo}`),
  so: j => (j.so == null ? null : `SO ${j.so}`),
};
/** La fiche d'un joueur lu (`lireLeJoueur`) à son poste : { ov, cotes: [{ mot, n, joue }…], faits: [{ mot, v, joue }…] }. */
export function ficheDuJoueur(j, poste) {
  const cotes = (poste === 'G' ? FICHE.gardien : FICHE.patineur).map(l => ({ mot: l.mot, n: surCent(j[l.cle]), joue: l.joue }));
  const traits = (j.traits || []).map(t => ({ mot: `${t.ico} ${t.nom}`, v: t.palier || 'Réputé', joue: t.joue }));
  const faits = poste === 'G' ? [] : FICHE.faits.map(f => ({ mot: f.mot, v: texteDuFait[f.cle](j), joue: f.joue })).filter(f => f.v);
  const passif = j.passif ? [{ mot: `Son passif : ${j.passif.nom}`, v: '1 fois', joue: `${j.passif.moment} : ${effetDuPassif(j.passif.genre)}` }] : [];
  return { ov: joueurSur100(j, poste).ov, cotes, faits: [...passif, ...traits, ...faits] };
}

/* ---------- l'alignement de Sur glace ---------- */
/*
 * L'ALIGNEMENT D'UN VRAI MATCH (20 déc. 2026 ; JP, sur carte : *4 trios, 3 paires, 2 gardiens*) : quatre trios (AG, C, AD),
 * trois paires, le partant et l'auxiliaire, comme la ligue bâtit ses adversaires (`autoRoster`, sur le `pool` déjà
 * copié) ; le reste du vestiaire attend au banc. Rend { trios: [[p, p, p]…], paires: [[p, p]…], gardien, auxiliaire,
 * banc: { F, D, G } }. (Avant : trois trios, deux paires, le partant.)
 */
export const NB_TRIOS = 4, NB_PAIRES = 3;
export function alignementDeGlace(pool) {
  const roster = auBonPoste(autoRoster(pool));
  const trios = Array.from({ length: NB_TRIOS }, () => []), paires = Array.from({ length: NB_PAIRES }, () => []), pris = new Set();
  for (const s of SLOTS) {
    const p = roster[s.i];
    if (!p || s.scratch || s.group === 'G') continue;
    if (s.group === 'F' && s.unit < NB_TRIOS) { trios[s.unit].push(p); pris.add(p); }
    if (s.group === 'D' && s.unit < NB_PAIRES) { paires[s.unit].push(p); pris.add(p); }
  }
  const gardien = roster[SLOTS.find(s => s.group === 'G' && s.unit === 0).i] || pool.find(p => p.p === 'G') || null;
  if (gardien) pris.add(gardien);
  const auxiliaire = roster[SLOTS.find(s => s.group === 'G' && s.unit === 1).i] || pool.find(p => p.p === 'G' && !pris.has(p)) || null;
  if (auxiliaire) pris.add(auxiliaire);
  const reste = pool.filter(p => !pris.has(p));
  return { trios, paires, gardien, auxiliaire, banc: { F: reste.filter(p => p.p !== 'G' && !estD(p)), D: reste.filter(estD), G: reste.filter(p => p.p === 'G') } };
}
/*
 * LES UNITÉS SPÉCIALES PAR DÉFAUT (JP : *unités spéciales*, comme NHL 94 ; *formées par défaut des meilleurs selon les
 * cotes*) : parmi les habillés, deux unités d'avantage numérique (`UNITES.an` : 3 avants et 2 défenseurs), les meilleurs
 * à l'Avantage, puis les suivants ; deux de désavantage (`UNITES.dn` : 2 et 2), les meilleurs au Désavantage. Un joueur
 * peut être des deux. Rend { an: [[p…], [p…]], dn: [[p…], [p…]] } (des joueurs ; `lireLeJoueur` donne les cotes).
 */
const UNITES = { an: { F: 3, D: 2 }, dn: { F: 2, D: 2 }, nombre: 2 };
export function unitesParDefaut(al, tous) {
  const F = al.trios.flat(), D = al.paires.flat(), lu = new Map([...F, ...D].map(p => [p, lireLeJoueur(p, tous)]));
  const rang = (js, k) => js.slice().sort((p, q) => lu.get(q)[k] - lu.get(p)[k]);
  const unites = (k, axe) => {
    const f = rang(F, axe), d = rang(D, axe), n = UNITES[k];
    return Array.from({ length: UNITES.nombre }, (_, i) => [...f.slice(i * n.F, (i + 1) * n.F), ...d.slice(i * n.D, (i + 1) * n.D)]).filter(u => u.length);
  };
  return { an: unites('an', 'avantage'), dn: unites('dn', 'desavantage') };
}

/* ---------- un club ---------- */
// Le poids de chaque trio et de chaque paire, selon son temps de glace (le 4e trio et la 3e paire jouent moins : js/physique.js `ROTATION`).
const POIDS_TRIOS = [0.34, 0.28, 0.23, 0.15];
const POIDS_PAIRES = [0.42, 0.34, 0.24];
/* La moyenne de `f` sur des unités (trios ou paires), chacune à son poids. */
const parUnite = (unites, poids, f) => unites.reduce((t, u, k) => t + (u.length ? poids[k] * u.reduce((s, j) => s + f(j), 0) / u.length : 0), 0) / poids.slice(0, unites.length).reduce((t, x, k) => t + (unites[k].length ? x : 0), 0);
const meilleurs = (js, f, n) => { const v = js.map(f).sort((a, b) => b - a).slice(0, n); return v.reduce((t, x) => t + x, 0) / Math.max(1, v.length); };
const POIDS_MOYEN = new WeakMap();
function poidsMoyen(tous) {
  if (!POIDS_MOYEN.has(tous)) { const w = tous.filter(p => p.p !== 'G' && p.wgt > 0); POIDS_MOYEN.set(tous, w.length ? w.reduce((t, p) => t + p.wgt, 0) / w.length : 190); }
  return POIDS_MOYEN.get(tous);
}
/*
 * Les huit mesures d'un club sur 20 (ou en écarts types pour le PP réel), de l'alignement lu (`lu` : { trios, paires }
 * de joueurs lus par `lireLeJoueur`, et `gardien`). `tag` et `an` : son code et les stats d'équipe de sa saison.
 */
export function brutesDuClub(lu, tous, tag = null, an = null) {
  const F = lu.trios, D = lu.paires, tousF = F.flat(), tousD = D.flat(), g = lu.gardien ? lu.gardien.arrets : 10;
  const att = 0.85 * parUnite(F, POIDS_TRIOS, j => attaqueDe(j, 'F')) + 0.15 * parUnite(D, POIDS_PAIRES, j => attaqueDe(j, 'D'));
  const def = 0.5 * parUnite(D, POIDS_PAIRES, j => defenseDuJoueur(j, 'D')) + 0.5 * parUnite(F, POIDS_TRIOS, j => defenseDuJoueur(j, 'F'));
  const patineurs = (f) => (tousF.length * parUnite(F, POIDS_TRIOS, f) + tousD.length * parUnite(D, POIDS_PAIRES, f)) / Math.max(1, tousF.length + tousD.length);
  const vit = patineurs(j => j.cote);
  const lourds = [...tousF, ...tousD].map(j => j.poidsLb || poidsMoyen(tous));
  const rob = patineurs(j => j.robustesse) + (lourds.reduce((t, x) => t + x, 0) / Math.max(1, lourds.length) - poidsMoyen(tous)) / 4;
  // le PP et le PK des joueurs (JP, 21 déc. 2026) : la moyenne de leurs deux unités (`UNITES` : 3 avants et 2 défenseurs, puis 2 et 2)
  const ppJoueurs = (6 * meilleurs(tousF, j => j.avantage, 6) + 4 * meilleurs(tousD, j => j.avantage, 4)) / 10;
  const pk = (meilleurs(tousF, j => j.desavantage, 4) + meilleurs(tousD, j => j.desavantage, 4)) / 2;
  return { att, def, gar: g, vit, rob, ppJoueurs, pk };
}
/*
 * LE CALIBRAGE : la moyenne et l'écart type de chaque mesure sur les 1396 clubs-saisons jouables de 1970-71 à 2025-26
 * (au moins 9 avants, 4 défenseurs et un gardien), et ceux de l'OV en écarts types. scripts/check_cotes100.mjs les
 * remesure et rougit s'ils ont dérivé (une saison neuve, une formule qui change).
 */
export const CALIBRE = {
  // remesuré le 20 déc. 2026 : les arrivés tard au banc (`PART_DU_CLUB`, js/sim.js) changent les alignements de 957 clubs-saisons
  // l'ATT et la DEF remesurées le 23 déc. 2026 : `POIDS_JOUEUR` (avant : att [11,36, 0,903], def [10,85, 1,068], ov [0, 0,741])
  att: [11.64, 0.939], def: [10, 0.928], gar: [11.36, 3.747], vit: [10.26, 0.956], rob: [10.14, 1.727], ppJoueurs: [13.58, 1.033], pk: [13.85, 1.913],   // le PP et le PK des unités de joueurs, 21 déc. 2026
  ov: [0, 0.694],
};
/*
 * L'OV DE GLACE DIT CE QUE LA GLACE JOUE (20 déc. 2026 ; JP, sur carte : un grand gardien vole les matchs, *Oui, comme
 * NHL 94* ; le moteur ne change pas, c'est l'OV qui doit le dire). Mesuré (scripts/mesure_ov_glace.mjs, 33 paires de
 * vrais clubs, 24 matchs chacune) : la victoire à Sur glace pèse ses écarts d'ATT, de DEF et de GAR 28, 21 et 51 % ;
 * l'agent de la physique, sur ses 33 paires, 29, 21 et 50 — ses poids. Avant (0,40, 0,35, 0,25), l'écart d'OV prédisait
 * la victoire à 0,84 ; maintenant à 0,90. Detroit 1993-94 (Essensa) contre Montréal (Roy) se lisait 89 contre 80, et
 * Detroit gagne 50 % ; il se lit 82 contre 84. Remesuré après #620 (le gardien qui pousse, un peu moins large) : 59, −3 et
 * 44 % ; le gardien pèse encore près de la moitié, l'ATT prend la place de la DEF ; 0,82 → 0,86, et Detroit gagne 67 %. UNE SEULE OV : aux menus de « Un match » (Simulé, À cartes et Sur glace ; JP, 30 déc. 2026), le même club dit la même ;
 * le Rogue, le 82-0 et Sur table jouent le moteur de saison (js/sim.js, où le gardien pèse environ 30 %) avec ses
 * propres cotes, que ce changement ne touche pas).
 */
// Remesuré le 23 déc. 2026, après le tir, la passe, le sniper et `POIDS_JOUEUR` (264 matchs) : ATT 38 %, DEF −9 %, GAR 72 %. Pris :
// 0,33 · 0,20 · 0,47 (avant : 0,29 · 0,21 · 0,50), poussés vers l'attaque comme la mesure le dit ; la DEF, que la mesure ne distingue
// pas de zéro (déjà −3 % après #620), garde 0,20 : à 0,05, les Oilers des années 1980, la meilleure DEF de la décennie, sortaient du haut
// (check_cotes100, JP, 21 déc. 2026), et la suite de C (la défense) doit la faire payer sur la glace, puis remesurer. Choix de l'assistant.
// LE GARDIEN À 30 % (JP, 29 déc. 2026 : *les goaler comptent trop dans l'OV* ; sur carte : « En match et dans l'OV, vers 30 % ») : le moteur aussi a
// bougé (`GARDIEN.pese`, js/physique.js). Mesuré : 53 % de la victoire avant ; après, 29 % (le même club, un grand gardien contre un faible,
// 360 matchs) à 41 % (les 33 paires de vrais clubs, 792 matchs, ± 10 environ). L'ATT prend la place, la DEF un peu.
export const POIDS_OV = { att: 0.45, def: 0.25, gar: 0.3 };
const ECHELLE = { milieu: 77, haut: 6.5, bas: 4.3, min: 50, max: 99 };
const cote = z => borne(Math.round(ECHELLE.milieu + (z > 0 ? ECHELLE.haut : ECHELLE.bas) * z), ECHELLE.min, ECHELLE.max);
const ecart = (k, x) => (x - CALIBRE[k][0]) / CALIBRE[k][1];
/** Les écarts types d'un club, de ses mesures brutes : { att, def, gar, vit, rob, pp, pk, ov }. */
export function ecartsDuClub(b) {
  const z = { att: ecart('att', b.att), def: ecart('def', b.def), gar: ecart('gar', b.gar), vit: ecart('vit', b.vit), rob: ecart('rob', b.rob), pk: ecart('pk', b.pk) };
  z.pp = ecart('ppJoueurs', b.ppJoueurs);
  z.ov = ecart('ov', POIDS_OV.att * z.att + POIDS_OV.def * z.def + POIDS_OV.gar * z.gar);
  return z;
}
export const COTES_DU_CLUB = ['ov', 'att', 'def', 'gar', 'pp', 'pk', 'vit', 'rob'];
/** Les huit cotes sur 100 d'un club, de son alignement lu. */
export function clubSur100(lu, tous, tag = null, an = null) {
  const b = brutesDuClub(lu, tous, tag, an), z = ecartsDuClub(b);
  return Object.fromEntries(COTES_DU_CLUB.map(k => [k, cote(z[k])]));
}
/** L'alignement de Sur glace d'un club, lu : { trios, paires, gardien } de joueurs lus (chacun garde `p`, le joueur). */
export function lireLAlignement(al, tous) {
  const lire = p => ({ ...lireLeJoueur(p, tous), p });
  return { trios: al.trios.map(t => t.map(lire)), paires: al.paires.map(t => t.map(lire)), gardien: al.gardien ? lire(al.gardien) : null, auxiliaire: al.auxiliaire ? lire(al.auxiliaire) : null };
}
/** Un club d'une saison (`e`, son shard), lu : son meilleur alignement, sur des copies, et ses huit cotes sur 100. */
export function lireLeClub(e, code) {
  const tous = e.players || Object.values(e.byTeam).flat(), an = e.an || null, base = alignementDeGlace((e.byTeam[code] || []).map(copieDeJoueur));
  return { base, tous, an, cotes: clubSur100(lireLAlignement(base, tous), tous, code, an) };
}
/** Les clubs d'une saison qui ont de quoi remplir un alignement (`f` avants, `d` défenseurs, `g` gardiens), par nom. */
export const clubsGarnis = (e, nom, [f, d, g]) => Object.entries(e.byTeam)
  .filter(([, pool]) => pool.filter(p => p.p === 'F').length >= f && pool.filter(estD).length >= d && pool.filter(p => p.p === 'G').length >= g)
  .map(([t]) => t).sort((a, b) => nom(a).localeCompare(nom(b), 'fr'));
/** « Attaque 92, défense 83, filet 90 », sous le nom d'un club. */
export const motDesCotes = c => `attaque ${c.att}, défense ${c.def}, filet ${c.gar}`;
