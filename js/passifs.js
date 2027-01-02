/*
 * UN PASSIF PAR JOUEUR (docs/refonte-v50-passifs.md ; JP, 31 déc. 2026 : *dans rogue, ajouter des passifs à chaque joueur* ; *ça pourrait remplacer
 * les adjoints* ; *une douzaine de passifs par catégorie* ; *choisis par sa vraie saison*). Un passif part tout seul au match à cartes quand son
 * moment vient (js/combat.js `passifsDuMoment`) : rien à choisir, rien à dépenser. Pur : ni DOM, ni dé, ni moteur.
 *
 *   SA CATÉGORIE (le badge)   dit de quoi il a l'air : le sniper tire, le défensif ferme, l'énergie réveille le banc. Douze passifs chacune.
 *   SA VRAIE SAISON           choisit lequel : de ses douze stats, celle où il est le plus haut parmi ceux de sa catégorie, cette saison-là. Un argmax
 *                             de rangs, comme l'avantage comparatif de Ricardo : pas où il est bon, où il est le MEILLEUR des siens. Aucun dé :
 *                             le même joueur, la même saison, toujours le même passif, et la fiche dit la stat.
 *   UNE LÉGENDE (un trait)    a le passif de son trait, plus fort et plus fréquent ; un joueur qui a sa vraie histoire cette saison-là
 *                             (js/passifs-histoires.js) porte celle-là, avec le fait et sa source.
 *
 * La force est la même pour tous les paliers (97 % des plombiers sont Bronze) : seule la fréquence monte.
 */
import { badgesDe, joueursDeLaSaison, getPlayerKey } from './sim.js';
import { getTraits, TRAITS } from './traits.js';
import { ageAtSeason } from './ratings.js';
import { estD, virgule, pct3 } from './util.js';
import { HISTOIRES, SURNOMS } from './passifs-histoires.js';

/* QUAND : le moment, en clair, et combien de fois par match il vient à un club (mesuré, scripts/mesure_passifs.mjs) : un moment rare part plus souvent. */
export const MOMENTS = {
  avantage: { dit: 'En avantage', fois: 4.3 }, desavantage: { dit: 'En désavantage', fois: 4.3 }, egal: { dit: 'À égalité', fois: 1 }, traine: { dit: 'En retard', fois: 1.5 },
  mene: { dit: 'Quand tu mènes', fois: 1.5 }, domine: { dit: 'Quand ils te dominent', fois: 0.9 }, sanstir: { dit: 'Quand tu n\'as plus un tir', fois: 0.8 },
  grostrio: { dit: 'Quand leur gros trio saute', fois: 3 }, zone: { dit: 'À une mise en jeu dans leur zone', fois: 1.2 }, tenir: { dit: 'À une mise en jeu dans ta zone', fois: 1.1 },
  brasse: { dit: 'Quand ça brasse', fois: 0.5 }, coupdur: { dit: 'Après un coup dur', fois: 0.9 }, fin: { dit: 'En fin de match serrée ou en prolongation', fois: 0.8 },
  entracte: { dit: 'Au retour de l\'entracte', fois: 2 }, apres: { dit: 'Après leur but', fois: 3 }, clou: { dit: 'Après ton but', fois: 3 }, rate: { dit: 'Quand une de tes cartes ne marque pas', fois: 3 },
};
/* CE QU'IL FAIT : chaque effet pose dans le match quelque chose que le moteur joue déjà (js/combat.js `FAIRE`). */
export const EFFETS = {
  tir: 'il décoche un tir dangereux.', echappee: 'il part seul devant le gardien.', passe: 'il sert le meilleur tireur du trio.', plus: 'tu tires plus pendant quatre minutes.',
  moins: 'ils tirent moins pendant quatre minutes.', jambes: 'son trio ou sa paire reprend des jambes.', club: 'tout ton club reprend des jambes.', coup: 'le trio qu\'ils envoient y laisse des jambes.',
  ombre: 'leur gros trio tire moins, quatre minutes de sa glace.', forte: 'ta prochaine carte de tir est plus dangereuse.', surveille: 'leur prochaine carte de tir est moins dangereuse.',
  mur: 'leur prochaine carte de tir ne part pas.', bulle: 'il peut voler leur prochain but, une fois sur deux, pendant trois minutes.', elan: 'l\'élan passe de ton côté.', calme: 'leur élan tombe, et ils tirent moins deux minutes.',
  punition: 'une fois sur trois, il leur fait prendre une punition.',
};

/*
 * LE RELAIS (JP, 1er janv. 2027 : *certains synergisent, mais d'autres se nuisent, genre quatre passeurs qui se cherchent et tirent pas* ; sur carte : *le
 * relais et les vrais trios*). Le MÉTIER d'un passif se lit sur ce qu'il fait, pas sur le badge : une légende et une histoire comptent comme les autres.
 * Dans un trio, celui qui récupère appelle celui qui passe, qui appelle celui qui tire (une chaîne de Markov : la rondelle change de mains) ; deux du même
 * métier se partagent la même rondelle, chacun part moins souvent (`1 / n`, la congestion). Réveiller le banc ne sert ni ne nuit à personne.
 */
const METIERS = { tir: 'tire', echappee: 'tire', forte: 'tire', passe: 'passe', plus: 'recupere', moins: 'recupere', ombre: 'recupere', surveille: 'recupere', mur: 'recupere', bulle: 'recupere', calme: 'recupere',
  coup: 'recupere', punition: 'recupere' };
export const SUIVANT = { recupere: 'passe', passe: 'tire' }, RELAIS = 0.5;
/* Ce qu'un avant fait dans son trio, en une phrase pour sa fiche ; un défenseur et un gardien jouent seuls. */
export const metierDit = p => (p.p === 'F' ? ` Dans son trio, il ${METIER_DIT[metierDe(p)]}.` : '');
export const METIER_DIT = { tire: 'tire', passe: 'passe', recupere: 'récupère', reveille: 'réveille' };
const PLURIEL = { tire: 'tireurs', passe: 'passeurs', recupere: 'récupérateurs' };
export const metierDe = p => { const x = passifDe(p); return x && (METIERS[x.fait] || 'reveille'); };
/* De vrais coéquipiers : le même club, la même saison. */
const vraisCoequipiers = (p, q) => p !== q && p.s === q.s && p.t === q.t;
/* Le trio, lu une fois pour l'écran et le match : { sorte : 'vrais' | 'relais' | 'doublon' | null, dit, de(p) : « aide », « nuit » ou rien }. `reunis` : de vrais coéquipiers s'entendent (ton club seulement). */
export function lireLeTrio(trio, reunis = true) {
  const ici = trio.filter(Boolean), lies = p => reunis && ici.some(q => vraisCoequipiers(p, q)), memes = p => doublonsDe(ici, p, reunis);
  const gene = ici.filter(p => memes(p) > 1), relais = ['recupere', 'passe', 'tire'].every(m => ici.some(p => metierDe(p) === m)), vrais = ici.filter(lies);
  const sorte = vrais.length ? 'vrais' : relais ? 'relais' : gene.length ? 'doublon' : null;
  const dit = { vrais: vrais.length > 2 ? 'Vrai trio réuni' : 'Vrais coéquipiers', relais: 'Relais complet', doublon: gene.length && `${gene.length > 2 ? 'Trois' : 'Deux'} ${PLURIEL[metierDe(gene[0])]} se nuisent` }[sorte] || 'Pas de relais';
  return { sorte, dit, de: p => (lies(p) || relais ? 'aide' : memes(p) > 1 ? 'nuit' : '') };
}
/* Combien font le même métier que lui dans son trio, lui compris ; un vrai coéquipier ne nuit pas, réveiller non plus. */
export function doublonsDe(trio, p, reunis = true) {
  const m = metierDe(p);
  return !trio.includes(p) || !METIERS[passifDe(p)?.fait] ? 1 : trio.filter(q => q && (q === p || (metierDe(q) === m && !(reunis && vraisCoequipiers(p, q))))).length;
}
/*
 * LES TYPES DE TRIOS (JP, 2 janv. 2027 : *permettre plusieurs types de trio différents, avec avantages et inconvénients* ; sur carte : *les cinq types*). Deux du
 * même métier suffisent, un de chaque fait le relais ; le reste n'a pas de type. Chacun échange une chose contre une autre (un front de Pareto : aucun ne
 * domine, mesuré) : `tirs` les siens, `eux` les leurs quand il est sur la glace, `danger` de ses tirs, `fatigue` d'une présence. Aucun dé : tous les modes lisent la même table.
 */
export const TYPES = {
  relais: { nom: 'Relais', plus: 'un passif en appelle un autre', moins: '', k: {} },
  tire: { nom: 'Feu roulant', plus: '+18 % de tirs', moins: 'eux +12 %', k: { tirs: 1.18, eux: 1.12 } },
  passe: { nom: 'Tic-tac-toe', plus: '+18 % de danger', moins: '−18 % de tirs', k: { tirs: 0.82, danger: 1.18 } },
  recupere: { nom: 'Cadenas', plus: 'eux −18 % de tirs', moins: 'toi −13 %', k: { tirs: 0.87, eux: 0.82 } },
  reveille: { nom: 'Tannants', plus: '−40 % de fatigue', moins: '−3 % de danger', k: { fatigue: 0.6, danger: 0.97 } },
};
/* La clé de son type (`TYPES`), ou null : les trois joueurs, rien d'autre. Un trio à deux (un cachot, un blessé) se lit tel qu'il saute. */
export const typeDeTrio = trio => typeDesMetiers(trio.filter(Boolean).map(metierDe));
/* Le même, de leurs métiers seulement : Sur glace, le moteur n'a pas les joueurs (js/glace-passifs.js). */
export const typeDesMetiers = l => (['recupere', 'passe', 'tire'].every(m => l.includes(m)) ? 'relais' : l.find((m, i) => m && l.indexOf(m) !== i) || null);
/* Qui il appelle : un vrai coéquipier d'abord, puis le métier qui suit le sien. [le joueur, sa chance] ; rien : personne. */
export function appelDe(trio, p, libre, reunis = true) {
  const ami = reunis && trio.find(q => q && vraisCoequipiers(p, q) && libre(q));
  if (ami) return [ami, 1];
  const q = SUIVANT[metierDe(p)] && trio.find(y => y && y !== p && metierDe(y) === SUIVANT[metierDe(p)] && libre(y));
  return q ? [q, passifDe(p).legende ? 1 : RELAIS] : null;
}

/* La couleur d'un passif, celle des cartes du match (attaque, défense, robuste, jeu). */
const FAMILLES = { att: ['tir', 'echappee', 'passe', 'plus', 'forte'], def: ['moins', 'ombre', 'surveille', 'mur', 'bulle', 'calme'], rob: ['coup', 'punition'], jeu: ['jambes', 'club', 'elan'] };
const familleDe = fait => Object.keys(FAMILLES).find(k => FAMILLES[k].includes(fait));

/* LES STATS : comment les lire, et la phrase de la fiche. `null` : ce joueur n'en a pas assez pour compter. */
const m = (p, k) => (p[k] || 0) / Math.max(1, p.gp), age = p => ageAtSeason(p.bd, p.s) || 27, r1 = x => virgule(Math.round(10 * x) / 10);
const pieds = h => `${Math.floor(h / 12)} pi ${h % 12} po`, pl = (n, mot, mots = `${mot}s`) => `${n} ${n > 1 ? mots : mot}`;
const STATS = {
  but: [p => m(p, 'g'), p => `${pl(p.g || 0, 'but')} en ${pl(p.gp, 'match')}`],
  ppg: [p => (p.g >= 8 ? p.ppg / p.g : p.gp >= 20 ? (p.ppg || 0) / 40 : null), p => `${p.ppg || 0} de ses ${pl(p.g || 0, 'but')} en avantage`],
  ppp: [p => (p.pt >= 15 ? p.ppp / p.pt : (p.ppp || 0) / 60), p => `${p.ppp || 0} de ses ${pl(p.pt || 0, 'point')} en avantage`],
  sh: [p => m(p, 'shp'), p => `${pl(p.shp, 'point')} en désavantage`, p => p.shp > 0],
  precis: [p => (p.sh >= 40 ? p.g / p.sh : null), p => `${r1(100 * p.g / p.sh)} % de ses tirs dans le but`],
  tirs: [p => m(p, 'sh'), p => `${r1(m(p, 'sh'))} tirs par match`],
  pim: [p => m(p, 'pim'), p => `${pl(p.pim, 'minute')} de punition`],
  lourd: [p => p.wgt || null, p => `${p.wgt} livres`], leger: [p => (p.wgt ? -p.wgt : null), p => `${p.wgt} livres seulement`],
  grand: [p => p.hgt || null, p => pieds(p.hgt)], petit: [p => (p.hgt ? -p.hgt : null), p => `${pieds(p.hgt)} seulement`],
  jeune: [p => -age(p), p => `${age(p)} ans`], vieux: [p => age(p), p => `${age(p)} ans`],
  plus: [p => p.pm ?? null, p => `+${p.pm} cette saison-là`, p => p.pm > 0], moins: [p => (p.pm == null ? null : -p.pm), p => `−${-p.pm} cette saison-là`, p => p.pm < 0],
  passe: [p => (p.pt >= 8 ? p.a / p.pt : null), p => `${p.a} de ses ${p.pt} points sont des passes`],
  toi: [p => p.toi || null, p => `${Math.round(p.toi)} minutes par match`],
  md: [p => p.md ?? null, () => 'son jeu défensif'], mr: [p => p.mr ?? null, () => 'son jeu robuste'],
  // Les gardiens.
  win: [p => m(p, 'w'), p => `${pl(p.w || 0, 'victoire')} en ${pl(p.gp, 'match')}`], perd: [p => m(p, 'l'), p => `${pl(p.l || 0, 'défaite')}, et il garde quand même`, p => p.l > 0],
  sv: [p => p.sv || null, p => `${pct3(p.sv)} d'arrêts`], so: [p => m(p, 'so'), p => pl(p.so, 'blanchissage'), p => p.so > 0], gpG: [p => p.gp, p => `${pl(p.gp, 'match')} devant le filet`],
  sa: [p => m(p, 'sa'), p => `${Math.round(m(p, 'sa'))} tirs par match`], ga: [p => (p.ga ? -p.ga : null), p => `${virgule(p.ga.toFixed(2))} but${p.ga >= 2 ? 's' : ''} accordé${p.ga >= 2 ? 's' : ''} par match`],
};
/* Le rang, en mots : « plus léger que 93 % des snipers ». Sans mot à elle, une stat dit « plus que ». */
const PLUS = { leger: 'plus léger que', lourd: 'plus lourd que', grand: 'plus grand que', petit: 'plus petit que', jeune: 'plus jeune que', vieux: 'plus vieux que', moins: 'pire que', plus: 'mieux que', md: 'meilleur que', ga: 'moins que', sv: 'mieux que' };
const SIENS = { sniper: 'des snipers', passeur: 'des passeurs', deuxsens: 'des two-ways', power: 'des power forwards', checker: 'des checkers', energie: 'des plombiers', bagarreur: 'des bagarreurs', defensif: 'des défensifs', offensif: 'des offensifs', manieur: 'des puck movers', physique: 'des physiques', mur: 'des murs', acrobate: 'des acrobates', constant: 'des constants', fer: 'des gardiens de fer' };
/* LES SEIZE CATÉGORIES, douze passifs chacune : stat | moment | effet | nom. */
const lire = t => t.trim().split('\n').map(l => { const [stat, quand, fait, nom] = l.trim().split('|'); return { stat, quand, fait, nom }; });
export const CATEGORIES = {
  'F:sniper': lire(`ppg|avantage|tir|Dans son bureau
    sh|desavantage|echappee|Rondelle volée
    precis|egal|forte|Une seule suffit
    tirs|sanstir|tir|Il tire de partout
    pim|brasse|tir|Pique-moi pas
    lourd|zone|tir|Le gros lancer
    leger|grostrio|tir|Entre deux chandails
    jeune|traine|tir|Rien à perdre
    vieux|fin|tir|Il a déjà vu ça
    plus|mene|tir|Un de plus
    moins|domine|echappee|Seul contre tous
    passe|rate|passe|La feinte de tir`),
  'F:passeur': lire(`ppp|avantage|passe|Il voit tout
    sh|desavantage|passe|La passe par la bande
    precis|egal|tir|Tout le monde attendait la passe
    tirs|sanstir|tir|Bon, je tire
    pim|brasse|forte|Fâché, il voit mieux
    lourd|zone|passe|Dos au défenseur
    leger|domine|passe|Attrape-moi si tu peux
    jeune|traine|passe|Des yeux derrière la tête
    vieux|fin|passe|Il ralentit le jeu
    plus|mene|plus|La rondelle colle
    moins|coupdur|passe|Il porte l'équipe
    passe|rate|passe|Reprends-la`),
  'F:deuxsens': lire(`ppg|avantage|plus|Il fait le sale ouvrage
    sh|desavantage|moins|Premier sur la rondelle
    precis|traine|tir|Là quand il faut
    tirs|sanstir|plus|Il ramène la rondelle
    pim|brasse|coup|Poli, mais pas trop
    lourd|tenir|moins|Personne devant le filet
    leger|grostrio|surveille|Dans toutes les lignes de passe
    jeune|entracte|jambes|Il patine encore
    vieux|fin|moins|On panique pas
    plus|mene|moins|Les deux bords de la glace
    moins|domine|calme|Il éteint le feu
    passe|zone|passe|Gagnée, servie`),
  'F:power': lire(`ppg|avantage|tir|Planté devant
    sh|desavantage|coup|Passe pas par ici
    precis|zone|tir|Dans la peinture
    tirs|sanstir|tir|Tête première au filet
    pim|brasse|punition|Il les fait sortir de leurs gonds
    lourd|grostrio|coup|Le train de marchandises
    leger|coupdur|elan|Plus petit, plus baveux
    jeune|traine|tir|Défonce la porte
    vieux|fin|tir|Le dernier retour
    plus|mene|plus|Dans leur coin toute la soirée
    moins|domine|punition|Accrochez-vous
    passe|rate|passe|Le retour est à nous`),
  'F:checker': lire(`but|clou|moins|On remet le couvercle
    sh|desavantage|moins|Le bâton dans la ligne
    precis|traine|tir|Il choisit son moment
    tirs|sanstir|plus|On garroche ça au filet
    pim|brasse|coup|Dans la face
    lourd|tenir|coup|Colle à la bande
    leger|grostrio|ombre|La mouche
    jeune|entracte|jambes|Trois poumons
    vieux|fin|surveille|Vieux renard
    plus|mene|moins|Pas de cadeau
    moins|domine|calme|Dans le coin, merci
    passe|egal|passe|Surprise, il passe`),
  'F:energie': lire(`but|clou|elan|Le banc debout
    sh|desavantage|moins|Il se garroche devant
    precis|egal|tir|Son tir de l'année
    tirs|sanstir|tir|Tire, on verra
    pim|brasse|coup|Il finit ses mises en échec
    lourd|grostrio|coup|Quarante secondes de misère
    leger|domine|calme|L'achalant
    jeune|entracte|club|Réveillez-vous
    vieux|coupdur|elan|Pas le choix, on y va
    plus|mene|jambes|Encore un tour
    moins|apres|coup|On se tasse pas
    passe|rate|jambes|Retourne en chercher une`),
  'F:bagarreur': lire(`but|clou|elan|Les gants, pis le but
    sh|desavantage|coup|Quatre contre cinq, m'en fous
    precis|traine|tir|Les mains aussi
    tirs|sanstir|elan|Il brasse la cage
    pim|brasse|elan|Tasse-toi
    lourd|grostrio|coup|Le garde du corps
    leger|domine|punition|Grande gueule
    jeune|entracte|elan|Il veut sa place
    vieux|fin|club|La voix du vestiaire
    plus|mene|calme|Personne touche à personne
    moins|apres|coup|Ça va se payer
    passe|avantage|plus|Devant, pis il bouge pas`),
  'D:defensif': lire(`sh|desavantage|moins|Ça passe pas
    md|grostrio|ombre|Dans sa poche
    mr|brasse|coup|Le long de la bande
    grand|tenir|moins|Le grand bâton
    leger|egal|surveille|Vite en arrière
    pim|apres|coup|Ça restera pas là
    jeune|coupdur|jambes|Des jambes neuves
    vieux|fin|moins|Du sang-froid
    plus|mene|moins|On ferme la shop
    moins|domine|moins|La digue
    toi|entracte|jambes|Il sort jamais
    passe|sanstir|plus|La première passe`),
  'D:offensif': lire(`ppg|avantage|tir|Le boulet de la pointe
    sh|desavantage|echappee|Parti avec
    precis|egal|tir|Juste sous la barre
    tirs|sanstir|tir|Garroche au filet
    pim|brasse|punition|Il joue avec leurs nerfs
    lourd|zone|tir|Tassez-vous
    leger|domine|echappee|D'un bout à l'autre
    jeune|traine|tir|Permission de monter
    vieux|fin|passe|Le général
    plus|mene|plus|On lâche pas
    moins|apres|tir|Œil pour œil
    passe|rate|passe|On recommence par la pointe`),
  'D:manieur': lire(`ppp|avantage|passe|La clé de la zone
    sh|desavantage|moins|Il tue le temps
    precis|egal|tir|Personne l'a vu venir
    tirs|sanstir|plus|Il traverse tout
    pim|brasse|calme|Donne-moi ça
    lourd|tenir|jambes|Rien pour l'énerver
    leger|domine|echappee|Trois feintes plus tard
    jeune|traine|passe|Comme dans la ruelle
    vieux|fin|moins|Il garde la rondelle
    plus|mene|plus|C'est sa rondelle
    moins|coupdur|calme|On se calme
    passe|rate|passe|On repart`),
  'D:physique': lire(`but|clou|coup|Un but, pis une épaule
    sh|desavantage|moins|Il bloque tout
    mr|zone|coup|Pas au centre
    grand|tenir|moins|Touche pas à mon gardien
    leger|egal|coup|Petit, mais ça fesse
    pim|brasse|coup|Vous l'avez cherché
    lourd|grostrio|coup|Le mur de briques
    jeune|entracte|coup|Bonsoir, c'est moi
    vieux|fin|surveille|Il les entend venir
    plus|mene|moins|On passe pas
    moins|domine|punition|Assez, c'est assez
    passe|sanstir|plus|Ça sort de la zone`),
  'D:deuxsens': lire(`ppg|avantage|tir|Le tir voilé
    sh|desavantage|moins|Toujours au bon poste
    precis|traine|tir|Il monte une fois
    toi|entracte|jambes|Trente minutes, facile
    pim|brasse|coup|Pas juste gentil
    lourd|tenir|moins|Rien dans l'enclave
    leger|egal|echappee|Il saute dans le jeu
    jeune|coupdur|jambes|Envoie le jeune
    vieux|fin|moins|Tranquille
    plus|mene|surveille|Il lit la passe
    moins|domine|moins|Un homme, deux jobs
    passe|rate|passe|Tête haute`),
  'G:mur': lire(`win|mene|moins|L'avance est bonne
    sv|domine|bulle|Rien ne passe
    so|egal|moins|Zéro, c'est zéro
    gpG|entracte|club|Dormez tranquilles
    sa|grostrio|bulle|Envoyez-en
    ga|fin|mur|Fermé à clé
    perd|traine|moins|Il garde ça serré
    grand|tenir|mur|Tout le filet
    petit|brasse|surveille|Au ras de la glace
    jeune|coupdur|calme|Quel âge, déjà ?
    vieux|apres|calme|Ça arrive, un but
    lourd|desavantage|moins|Dans le chemin`),
  'G:acrobate': lire(`win|fin|bulle|Le voleur de points
    sv|domine|bulle|La mitaine
    so|mene|mur|Pas ce soir
    gpG|entracte|club|Il en redemande
    leger|desavantage|bulle|Il rebondit partout
    ga|egal|surveille|Il devine
    perd|traine|bulle|Il les garde dedans
    grand|tenir|mur|Les jambières partout
    petit|grostrio|bulle|Comme un chat
    jeune|coupdur|elan|T'as-tu vu ça ?
    vieux|apres|calme|Le vieux tour
    lourd|brasse|moins|Couché sur la rondelle`),
  'G:constant': lire(`win|mene|moins|Deux points, merci
    sv|domine|moins|Comme une horloge
    so|egal|mur|Bien placé
    gpG|entracte|club|Toujours au poste
    sa|desavantage|moins|Une à la fois
    ga|fin|moins|Pas d'émotion
    perd|traine|moins|Y'a rien de fini
    grand|tenir|surveille|Debout, au centre
    petit|grostrio|moins|Un pas d'avance
    jeune|coupdur|calme|Même pas nerveux
    vieux|apres|calme|Une gorgée d'eau
    lourd|brasse|mur|Il bouge pas`),
  'G:fer': lire(`win|fin|moins|Un autre soir au bureau
    sv|domine|moins|Il tient le fort
    so|mene|moins|Le rideau
    gpG|entracte|club|Encore lui
    sa|desavantage|moins|Bombardé, debout
    ga|egal|mur|Rien de gratuit
    perd|traine|club|Il lâche pas
    grand|tenir|mur|La grande porte
    petit|grostrio|bulle|Le petit bonhomme
    jeune|coupdur|club|L'avenir garde
    vieux|apres|calme|Il en a vu d'autres
    lourd|brasse|surveille|Le déménageur`),
};
/* LES LÉGENDES : le passif de chaque trait, dans l'ordre où l'on choisit quand un joueur en a plusieurs (le plus rare de sa position d'abord). */
export const DES_TRAITS = {
  F: [['SELKE', 'grostrio', 'ombre', 'Le voleur de soirées'], ['BIDIR', 'mene', 'moins', 'Deux joueurs en un'], ['CREATEUR', 'egal', 'passe', 'Il l\'a vu avant tout le monde'], ['TIR', 'avantage', 'tir', 'Tout le monde le sait'], ['VITESSE', 'domine', 'echappee', 'Adieu'], ['COLOSSE', 'brasse', 'coup', 'Regardez-moi pas'], ['MENEUR', 'traine', 'elan', 'Suivez-moi'], ['SMYTHE', 'fin', 'forte', 'Quand ça compte']],
  D: [['NORRIS', 'avantage', 'passe', 'Le patron de la ligne bleue'], ['TIR', 'zone', 'tir', 'On l\'entend jusque dans les hauteurs'], ['VITESSE', 'domine', 'echappee', 'Personne l\'a rattrapé'], ['CREATEUR', 'rate', 'passe', 'Le cinquième attaquant'], ['COLOSSE', 'grostrio', 'coup', 'L\'ombre de la montagne'], ['BIDIR', 'fin', 'moins', 'Toutes les grosses présences'], ['MENEUR', 'coupdur', 'elan', 'Il lève le banc'], ['SMYTHE', 'egal', 'forte', 'Son printemps']],
  G: [['VEZINA', 'fin', 'mur', 'Le dernier mot'], ['VOLEUR', 'domine', 'bulle', 'Il vole le match'], ['SMYTHE', 'traine', 'bulle', 'La Coupe dans la mitaine']],
};
/* Ce que valent les siens : un passif d'histoire ou de trait pèse et part plus que celui d'une catégorie. */
export const FORCE_LEGENDE = 1.5, TAUX = [0.2, 0.25, 1 / 3, 0.4], TAUX_LEGENDE = 0.5;

const groupe = p => (p.p === 'G' ? 'G' : estD(p) ? 'D' : 'F');
/* La catégorie d'un joueur : son badge ; sans badge (trop peu de matchs), le plombier, le deux bouts de glace ou le gardien de fer. */
const categorieDe = p => { const g = groupe(p), k = `${g}:${(badgesDe(p)[0] || {}).cle}`; return CATEGORIES[k] ? k : { F: 'F:energie', D: 'D:deuxsens', G: 'G:fer' }[g]; };
const parHistoire = new Map(HISTOIRES.map(h => [`${h[0]}|${h[1]}`, h]));
/*
 * CE QUI SORT DU LOT CHEZ LUI CETTE SAISON-LÀ (data/histoires.json, scripts/build_histoires.mjs ; JP, 1er janv. 2027 : *statistiquement visible même si
 * pas vu par les médias*) : la tendance donne le nom, le moment et le fait ; l'effet et la force restent ceux de son style. Chargé une fois avec le
 * monde de la run ; sans le fichier, le joueur garde le passif de sa catégorie. `donnees` : la table déjà lue (les scripts).
 */
const EXPLOITS = new Map();
export async function chargerExploits(donnees = null) {
  if (EXPLOITS.size) return;
  let table = donnees;
  if (!table) try { const r = await fetch('data/histoires.json'); table = r.ok ? await r.json() : {}; } catch { return; }
  for (const [saison, l] of Object.entries(table)) for (const [id, club, ...x] of l) EXPLOITS.set(`${id}|${saison}|${club}`, x);
  RANGS.clear();
}
/*
 * LES RANGS D'UNE SAISON : pour chaque catégorie, ses porteurs d'au moins dix matchs et, par stat, leurs valeurs triées. Moins de huit porteurs, le
 * rang se lit parmi toute la position. Gardés le temps de la page, refaits si la liste de la saison a grossi.
 */
const RANGS = new Map();
function rangsDe(saison) {
  const liste = joueursDeLaSaison(saison) || [], deja = RANGS.get(saison);
  if (deja && deja.n === liste.length) return deja;
  const parCat = {}, parPos = { F: [], D: [], G: [] };
  for (const p of liste) if (p.gp >= 10) { parPos[groupe(p)].push(p); (parCat[categorieDe(p)] ||= []).push(p); }
  const R = { n: liste.length, choix: new Map(), tries: {}, groupeDe: cle => (parCat[cle] && parCat[cle].length >= 8 ? parCat[cle] : parPos[cle[0]]) };
  RANGS.set(saison, R);
  return R;
}
/* La part de ceux qui font moins bien (les égaux comptent pour moitié) : le rang percentile, sans loi supposée. */
function rang(R, cle, stat, x) {
  const v = (R.tries[`${cle}|${stat}`] ||= R.groupeDe(cle).map(STATS[stat][0]).filter(y => y != null).sort((a, b) => a - b));
  const chercher = f => { let a = 0, b = v.length; while (a < b) { const k = (a + b) >> 1; if (f(v[k])) a = k + 1; else b = k; } return a; };
  return v.length ? (chercher(y => y < x) + chercher(y => y <= x)) / 2 / v.length : 0.5;
}
/*
 * LE PASSIF D'UN JOUEUR : { cle, nom, quand, fait, texte, dit (la stat ou le fait), legende, taux, source }. `texte` : la phrase entière. `dit` : pourquoi
 * lui. Le même objet pour la même saison ; null pour personne.
 */
export function passifDe(p) {
  if (!p || !p.s) return null;
  const R = rangsDe(p.s), k = getPlayerKey(p), deja = R.choix.get(k);
  if (deja) return deja;
  const palier = Math.max(1, (badgesDe(p)[0] || { palier: 1 }).palier || 1), poser = (x, plus) => {
    const y = { nom: x.nom, quand: x.quand, fait: x.fait, famille: familleDe(x.fait), legende: false, source: null, taux: TAUX[Math.min(4, palier) - 1], ...plus };
    y.texte = `${MOMENTS[y.quand].dit} : ${y.legende && y.fait === 'bulle' ? EFFETS.bulle.replace('une fois sur deux', 'trois fois sur quatre') : EFFETS[y.fait]}`;
    R.choix.set(k, y);
    return y;
  };
  const h = parHistoire.get(`${p.id}|${p.s}`), S = SURNOMS[p.id];
  if (h) return poser({ nom: h[2], quand: h[3], fait: h[4] }, { dit: h[5], source: h[6], legende: true, taux: TAUX_LEGENDE });
  const g = groupe(p), T = getTraits(p), t = DES_TRAITS[g].find(x => T.some(y => y.cle === x[0])), cat = categorieDe(p);
  // Un vote de fin de saison a un gagnant (niveau 2) et des finalistes (niveau 1) : la fiche dit lequel il est.
  const pourquoi = t && (['SELKE', 'NORRIS', 'VEZINA'].includes(t[0]) && T.find(y => y.cle === t[0]).niveau < 2 ? `Finaliste au trophée ${TRAITS[t[0]].short}` : TRAITS[t[0]].desc);
  if (t) return poser({ nom: S ? S[0] : t[3], quand: t[1], fait: t[2] }, { trait: t[0], dit: S ? `Son surnom. ${pourquoi}.` : `${pourquoi}.`, source: S ? S[1] : null, legende: true, taux: TAUX_LEGENDE });
  const [x, r] = CATEGORIES[cat].map(y => { const [val, , ok] = STATS[y.stat], v = !ok || ok(p) ? val(p) : null; return [y, v == null ? -1 : rang(R, cat, y.stat, v)]; }).reduce((a, b) => (b[1] > a[1] ? b : a));
  const e = EXPLOITS.get(`${p.id}|${p.s}|${p.t}`);
  if (e) return poser({ ...x, nom: e[0], quand: e[1] }, { exploit: true, stat: x.stat, categorie: cat, dit: e[2], source: `https://www.nhl.com/player/${p.id}` });
  return poser(S ? { ...x, nom: S[0] } : x, { stat: x.stat, categorie: cat, rang: r, dit: `${S ? 'Son surnom. ' : ''}${STATS[x.stat][1](p).replace(/^./, l => l.toUpperCase())} : ${PLUS[x.stat] || 'plus que'} ${Math.min(99, Math.max(50, Math.round(100 * r)))} % ${SIENS[cat.slice(2)]} en ${p.s}.`, source: S ? S[1] : null });
}

/*
 * DANS LES AUTRES MODES (JP, 1er janv. 2027 : *Adapter ces traits aussi dans les autres modes*). Le même passif, le même moment ; ce qu'il fait se
 * range en six genres, que Sur table (js/table.js) et Sur glace (js/glace-passifs.js) savent jouer. Le 82-0 n'en a pas (*pas intégrer dans 82-0 standard*).
 */
const GENRES = { tir: ['tir', 'echappee', 'forte'], passe: ['passe', 'plus'], echec: ['coup', 'punition'], defense: ['moins', 'ombre', 'surveille', 'mur', 'bulle', 'calme'], souffle: ['jambes', 'club', 'elan'] };
export const genreDuPassif = (x, gardien = false) => { const g = Object.keys(GENRES).find(k => GENRES[k].includes(x.fait)); return gardien && g === 'defense' ? 'arret' : g; };
/* Le moment, sans parler de cartes ; et ce que le passif fait Sur table, sur sa fiche. */
export const momentDit = x => (x.quand === 'rate' ? 'Après un tir arrêté' : MOMENTS[x.quand].dit);
export function texteDuMode(x, p) {
  const g = genreDuPassif(x, p.p === 'G');
  return `${momentDit(x)} : ${g === 'souffle' ? '+2 de souffle aux siens' : `+2 à ${{ tir: 'son tir', passe: 'sa passe', echec: 'sa mise en échec', defense: 'sa défense', arret: 'son arrêt' }[g]}`}, une fois par match.${metierDit(p)}`;
}
