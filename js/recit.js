/**
 * Le récit d'un match : ce que la feuille de pointage ne raconte pas.
 *
 * LA RÈGLE DE CE FICHIER : il ne décide de RIEN. Le moteur a déjà joué le
 * match, lancer par lancer ; ici on met des mots sur ce qui est arrivé, sans
 * jamais changer un but, un tir ou un arrêt. Si une phrase et la feuille de
 * match se contredisent, c'est la feuille qui a raison et la phrase qui est
 * à corriger.
 *
 * Ce qui décide de la tournure, dans l'ordre :
 *
 *   LE MARQUEUR    un défenseur marque de la ligne bleue, un franc-tireur
 *                  d'un lancer, un fabricant en se présentant devant le filet
 *   SES TRAITS     💣 Lancer et ⚡ Vitesse sont exactement ce que le sommaire
 *                  ne dit pas, donc ils méritent leur phrase
 *   LES PASSES     deux passes = une séquence, aucune = un jeu individuel
 *   LE MOMENT      un but en prolongation ne se raconte pas comme un but en
 *                  début de première
 *
 * Le tirage est DÉTERMINISTE, sur le nom du marqueur et l'instant du but :
 * rouvrir un sommaire redonne exactement le même récit. Un texte qui change
 * quand on le relit fait douter du reste.
 */

import { getTraits } from './traits.js';
import { seasonLancers } from './ratings.js';
import { avecArticle, cap, deNom, estElide, nomCourt, phraseDeClubs, pct3, estD as est_D, pluriel, pige, graineDeTexte as graine, matchsPleins } from './util.js';
import { BLESSURES } from './sim.js';


const mmss = x => {
  const m = Math.floor(x);
  const s = Math.floor((x - m) * 60 + 1e-6);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

/**
 * `07:26` — le temps qu'il RESTE à la période, celui du tableau indicateur.
 * C'est ce que le direct affiche : une horloge de hockey descend, et JP a
 * dit qu'une horloge qui monte ne ressemble pas à un match. C'est la SEULE
 * horloge du jeu (S79) : le sommaire du match et l'entracte donnaient le temps
 * écoulé, et JP lisait deux heures différentes pour le même but.
 */
export function tempsRestant(instant, longue = false) {
  const enProlongation = instant >= 60;
  // En séries (`longue`), la prolongation est de périodes de vingt minutes, autant qu'il en faut.
  const dansPeriode = enProlongation ? (longue ? (instant - 60) % 20 : instant - 60) : instant % 20;
  const duree = enProlongation && !longue ? 5 : 20;
  return mmss(Math.max(0, duree - dansPeriode));
}

export const NOM_PERIODE = { 1: '1re période', 2: '2e période', 3: '3e période', 4: 'Prolongation' };


/** Le penchant du marqueur : finit-il, ou sert-il ? */
export function profil(p) {
  if (!p) return 'neutre';
  if (est_D(p)) return 'defenseur';
  const cles = getTraits(p).map(t => t.cle);
  if (cles.includes('TIR')) return 'canonnier';
  if (cles.includes('VITESSE')) return 'rapide';
  if ((p.pt || 0) >= 15) {
    const part = (p.g || 0) / p.pt - (seasonLancers(p.s)[6] || 0.4);
    if (part >= 0.06) return 'tireur';
    if (part <= -0.08) return 'fabricant';
  }
  return 'neutre';
}

/*
 * Une phrase complète par manière de marquer, {G} étant le gardien battu.
 * Complètes plutôt qu'assemblées de morceaux : coller un geste et un verbe
 * donnait « file en échappée et ne rate pas et déjoue Dryden », qui n'est
 * pas du français.
 *
 * CHAQUE PHRASE DIT CE QUI SE VOIT (JP, 30 déc. 2026 : *tu dois refaire ce qui est dans le texte du sommaire*). Les mots devant
 * elle sont ses preuves : d'où il tire, comment, ce qui se passe avant. La reprise (js/mise-en-scene.js, `PREUVES`) ne se montre
 * que si la glace les a toutes données, et une phrase sans preuve n'entre pas — scripts/check_reprises.mjs.
 */
const BANQUE = {
  defenseur: [['pointe frappe haut', 'décoche de la ligne bleue et bat {G} dans le haut'], ['pointe', 's\'avance à la pointe et prend {G} à froid d\'un tir sec'],
    ['course vague', 'surgit en deuxième vague et surprend {G}'], ['bleue porte enclave', 'se faufile jusque dans l\'enclave et loge la rondelle derrière {G}'],
    ['ecran', 'lance à travers une forêt de jambes et trompe {G}'], ['bande aile poignet', 'pince le long de la bande et bat {G} du poignet'],
    ['pointe baton', 'tire de la pointe, la rondelle ricoche sur un bâton et déjoue {G}'], ['course aile bas', 'monte en vitesse sur l\'aile et bat {G} d\'un tir bas'],
    ['course toute', 'remonte toute la patinoire et déjoue {G}'], ['bleue porte pres', 'quitte la ligne bleue au bon moment et pousse la rondelle derrière {G}']],
  canonnier: [['armer', 'dégaine son lancer frappé et foudroie {G}'], ['lucarne', 'loge la rondelle dans la lucarne et laisse {G} sans réaction'],
    ['reception', 'décoche sur réception, sans arrêter la rondelle, et bat {G}'], ['poignet petit', 'surprend {G} au petit côté d\'un tir des poignets'],
    ['armer hautenclave', 'arme son tir du haut de l\'enclave et bat {G} avant qu\'il se place'], ['frappe milieu', 'décoche un boulet qui passe sous le bras de {G}'],
    ['barre', 'lève la rondelle juste sous la barre horizontale et bat {G}'], ['attend', 'prend son temps, vise et loge son tir derrière {G}'],
    ['entree frappe', 'canonne de l\'entrée de zone et prend {G} à froid'], ['cercle', 'décoche de son cercle favori et fusille {G}']],
  rapide: [['course depasse', 'prend la défensive de vitesse et déjoue {G}'], ['course seul', 'file seul en échappée et ne rate pas {G}'],
    ['course deborde bas', 'déborde son couvreur par l\'extérieur et glisse la rondelle sous {G}'], ['libre', 'gagne la course à la rondelle libre et trompe {G}'],
    ['course neutre feinte', 'explose en zone neutre et déjoue {G} d\'une feinte'], ['course coupe', 'coupe au filet à toute vitesse et pousse la rondelle derrière {G}'],
    ['contour', 'contourne le filet en trombe et surprend {G} au poteau'], ['libre revers', 'ramasse une rondelle libre en pleine course et bat {G} du revers'],
    ['course entredeux', 'se faufile entre les deux défenseurs et déjoue {G}'], ['course aile petit', 'accélère sur l\'aile et bat {G} au petit côté']],
  tireur: [['cercle', 'décoche du cercle des mises en jeu et bat {G}'], ['devant poignet', 'fait mouche d\'un tir des poignets devant {G}'],
    ['jambieres', 'faufile la rondelle entre les jambières et bat {G}'], ['enclave demarque', 'se démarque dans l\'enclave et ne laisse aucune chance à {G}'],
    ['pres', 'lance à bout portant et bat {G}'], ['enclave reception', 'cueille la rondelle dans l\'enclave et trompe {G} sur réception'],
    ['cercle gauche milieu', 'tire du cercle gauche et bat {G} juste au-dessus de la jambière'], ['devant demarque', 'se libère devant le filet et loge la rondelle derrière {G}'],
    ['enclave pivote', 'pivote dans l\'enclave et surprend {G}'], ['course revers', 'fait mouche du revers, en pleine course, sur {G}']],
  fabricant: [['course seul devant', 'se présente seul devant et déjoue {G}'], ['attire', 'attire {G} d\'un côté et glisse la rondelle de l\'autre'],
    ['lance', 'termine lui-même le jeu qu\'il a lancé, aux dépens de {G}'], ['devant attend haut', 'patiente devant le filet, puis soulève la rondelle par-dessus {G}'],
    ['feinte', 'feinte un défenseur et surprend {G} d\'un tir'], ['attend poignet', 'garde la rondelle, attend, et bat {G} du poignet'],
    ['lance', 'orchestre le jeu et le conclut lui-même devant {G}'], ['contour bas', 'contourne le filet et glisse la rondelle sous {G}'],
    ['bande', 'gagne sa bataille sur la bande et déjoue {G}'], ['course feinte', 'remonte la rondelle et trompe {G} d\'une feinte']],
  neutre: [['pres melee', 'pousse la rondelle derrière {G} dans la cohue'], ['devant melee', 'marque dans la mêlée devant {G}'],
    ['retour', 'saute sur le retour que {G} a laissé traîner'], ['devie', 'fait dévier la rondelle devant {G}'],
    ['enclave bas', 'bat {G} d\'un tir bas de l\'enclave'], ['ecran', 'lance à travers la circulation et surprend {G}'],
    ['revirement', 'profite d\'un revirement et déjoue {G}'], ['acharne bas', 's\'acharne devant le filet et pousse la rondelle sous {G}'],
    ['angle', 'tire d\'un angle fermé, et la rondelle se faufile derrière {G}'], ['retour revers', 'cueille un retour et trompe {G} du revers']],
};
const phrases = l => l.map(([, t]) => t);
export const GESTES = Object.fromEntries(Object.entries(BANQUE).map(([k, l]) => [k, phrases(l)]));

const SOLO = [['', 'en solo'], ['', 'sans aide'], ['', 'sur un jeu individuel'], ['revirement', 'à la suite d\'un revirement'],
  ['vole', 'après avoir volé la rondelle'], ['intouche', 'sans que personne le touche'], ['', 'tout seul comme un grand'], ['', 'sur un effort individuel']];
const SEQUENCE = [['', 'au bout d\'une belle séquence de passes'], ['tricote', 'sur un jeu de passes tricoté serré'],
  ['montee', 'après une montée à trois'], ['massive', 'sur une attaque massive'], ['triangle', 'au bout d\'un échange en triangle'],
  ['transversale', 'sur une passe transversale parfaite'], ['siege', 'après un long siège en zone adverse']];
/* CE QUI NE VA PAS ENSEMBLE : « fait dévier la rondelle, en solo », « file seul en échappée, après un long siège ». */
const SANS_AIDE_NON = /reception|devie|lance|vague|demarque/, VOL_NON = /retour|baton|acharne|melee|libre|toute|neutre|bleue|bande|revirement|contour/;
const APPUI_NON = { revirement: VOL_NON, vole: VOL_NON, montee: /^(?!course)|toute/, massive: /course|libre|revirement/, siege: /course|libre|revirement/,
  triangle: /course|libre|lance|revirement|contour|bande|retour|devie|acharne/, transversale: /course|libre|lance|revirement|contour|retour|devie|bande/, tricote: /toute|libre|revirement|bande/ };

/* La prolongation a ses propres mots : c'est le but qui met fin au match. */
export const FIN = ['fait pencher la balance', 'donne la victoire aux siens', 'marque le but qui décide',
  'règle la question', 'fait la différence', 'signe le but vainqueur', 'met fin au débat'];

/**
 * Le geste d'un but et ce qui l'a amené : { geste, appui, preuves }. Le sommaire, le commentateur du direct et la reprise lisent
 * le même (30 déc. 2026 : le direct en tirait un autre au hasard). null pour un but de prolongation ou dans un filet désert, qui ont leurs propres mots.
 */
export function gesteDuBut(but) {
  const m = but.marqueur, n = (but.passeurs || []).length;
  if (but.gagnant || but.instant >= 60 || but.desert) return null;
  const [mots, geste] = pige(BANQUE[profil(m)].filter(([x]) => n || !SANS_AIDE_NON.test(x)), graine(`${m?.n || '?'}|${but.instant.toFixed(3)}`));
  const va = l => l.filter(([x]) => !APPUI_NON[x]?.test(mots));
  const [motsAppui, appui] = n >= 2 ? pige(va(SEQUENCE), graine(`s${m?.n}${but.instant}`)) : n ? ['', ''] : pige(va(SOLO), graine(`o${m?.n}${but.instant}`));
  return { geste, appui, preuves: `${mots} ${motsAppui}`.trim().split(' ') };
}

/**
 * Une phrase pour un but. `but` vient du journal du moteur
 * (`feuilleVierge` dans js/sim.js) ; rien ici ne le modifie.
 */
export function recitDeBut(but) {
  const m = but.marqueur, nomG = but.gardien ? nomCourt(but.gardien.n) : 'le gardien', G = gesteDuBut(but);
  if (but.desert) return `${nomCourt(m.n)} marque dans un filet désert.`;
  if (!G) return `${nomCourt(m.n)} ${pige(FIN, graine(`${m?.n || '?'}|${but.instant.toFixed(3)}`))} face à ${nomG}.`;
  const geste = G.geste.replace(/\b(d|qu)e \{G\}/, (x, mot) => (estElide(nomG) ? `${mot}'${nomG}` : `${mot}e ${nomG}`)).replace('{G}', nomG);
  return `${nomCourt(m.n)} ${geste}${G.appui ? `, ${G.appui}` : ''}.`;
}

/** Le résumé d'une série une fois qu'elle est jouée. */
export function recitDeSerie(wV, wP, nomV, nomP, feuilles) {
  const prolongations = feuilles.filter(f => f.ot).length;
  const g = graine(`s${nomV}${nomP}${wV}${wP}${feuilles.length}`);
  let banque;
  if (wP === 0) banque = ['{le V} {V:balaie|balaient} {le P} en quatre matchs.', '{le V} ne {V:laisse|laissent} rien {à P} : quatre matchs, quatre victoires.',
    '{le V} {V:expédie|expédient} {le P} en quatre matchs.'];
  else if (wV === 4 && wP === 3) banque = ['{le V} {V:survit|survivent} à un septième match contre {le P}.',
    "Sept matchs, et {V:c'est|ce sont} {le V} qui {V:a|ont} le dernier mot contre {le P}.", 'Tout se joue au septième match, et {le V} {V:sort|sortent} {le P}.'];
  else banque = [`{le V} {V:élimine|éliminent} {le P} en ${wV + wP} matchs.`, `{le V} {V:a|ont} besoin de ${wV + wP} matchs pour écarter {le P}.`,
    `{le V} {V:vient|viennent} à bout {de P} en ${wV + wP} matchs.`];
  let phrase = cap(phraseDeClubs(pige(banque, g), { V: nomV, P: nomP }));
  if (prolongations >= 2) phrase += ` ${prolongations} matchs se sont décidés en prolongation.`;
  else if (prolongations === 1) phrase += ' Un des matchs s\'est décidé en prolongation.';
  return phrase;
}

/*
 * LE CONSEIL DU BILAN (1.0, J2-18). « Regarde tes trois derniers trios » ne
 * disait rien que le joueur puisse vérifier. Le conseil nomme maintenant ce
 * qui a le plus coûté, avec ses chiffres — les mêmes que le rapport du
 * dépisteur au bureau : tes lignes à forces égales (buts et tirs), ou tes buts
 * pour et contre et leur rang dans la ligue. Pur : `calendrier` est celui du
 * moteur (une journée = une liste de matchs `{ A, B, feuille }`), `teams` le
 * classement final.
 */
/* Tes trios à forces égales (`moi`), et ceux de toute la ligue au même rang (`ligue`) : tirs et buts. */
function lignesAForcesEgales(calendrier, you) {
  const vide = () => [0, 1, 2, 3].map(() => ({ t: 0, b: 0 })), moi = vide(), ligue = vide();
  for (const jour of calendrier || []) for (const m of jour || []) {
    if (!m || !m.feuille) continue;
    for (const l of m.feuille.lancers || []) {
      if (l.ligne == null || l.mode !== 'FE' || !ligue[l.ligne]) continue;
      const a = (l.cote === 'A' ? m.A : m.B) === you ? [moi, ligue] : [ligue];
      for (const L of a) { L[l.ligne].t++; if (l.but) L[l.ligne].b++; }
    }
  }
  return { moi, ligue };
}
const rangDans = (teams, you, cle, bas) => teams.slice().sort((a, b) => (bas ? a[cle] - b[cle] : b[cle] - a[cle]))
  .findIndex(t => t === you || t.isPlayer) + 1;
export function conseilDuBilan(r, you, teams = [], calendrier = []) {
  if ((r.L + r.OTL) === 0) return '82-0-0. Saison parfaite. Les Bruins de 2022-23, meilleure saison de l\'histoire, ont fini 65-12-5.';
  if (r.W >= 65) return `${r.W} victoires : mieux que le record réel de la LNH (65, Bruins de 2022-23).`;
  const n = teams.length;
  const rGF = n > 1 ? rangDans(teams, you, 'GF', false) : 0;
  const rGA = n > 1 ? rangDans(teams, you, 'GA', true) : 0;
  // Une bonne saison portée par un côté de la glace se dit comme une force, pas comme un reproche.
  if (r.W >= 41 && rGF && rGF <= 3) return `Ton attaque a marqué ${r.GF} buts, ${rGF === 1 ? '1re' : `${rGF}e`} de la ligue : c'est elle qui a porté ta saison.`;
  if (r.W >= 41 && rGA && rGA <= 3) return `Ta défense n'a accordé que ${r.GA} buts, ${rGA === 1 ? '1re' : `${rGA}e`} de la ligue : c'est elle qui a porté ta saison.`;
  /*
   * Le trio qui a coûté le plus de buts, parmi ceux qui ont assez tiré pour qu'on le juge : ses buts sous ce qu'un trio de la ligue AU MÊME RANG
   * aurait marqué sur ses tirs (la revue du 82-0, 21 déc. 2026). Le plus bas % tout court nommait le 3e trio 23 saisons sur 32, même quand il
   * convertissait mieux que les 3es trios de la ligue : un 3e trio tire moins bien qu'un 1er. Le 4e n'est pas jugé.
   */
  const NOMS = ['1er', '2e', '3e', '4e'];
  const { moi, ligue } = lignesAForcesEgales(calendrier, you);
  const pire = moi.map((x, u) => ({ ...x, u, manque: ligue[u].t ? (x.t * ligue[u].b) / ligue[u].t - x.b : 0 }))
    .filter(x => x.t >= 30 && x.u < 3 && ligue[x.u].t > x.t && x.manque >= 1).sort((a, b) => b.manque - a.manque)[0];
  if (r.W >= 41 && pire) return `Ton ${NOMS[pire.u]} trio a marqué ${pire.b} but${pire.b > 1 ? 's' : ''} en ${pire.t} tirs à forces égales, ${Math.round(pire.manque)} de moins qu'un ${NOMS[pire.u]} trio de la ligue sur autant de tirs : c'est là que ça se joue.`;
  if (rGA && rGA >= rGF) return `Ta défense a accordé ${r.GA} buts, ${rGA === 1 ? '1re' : `${rGA}e`} de la ligue sur ${n} : c'est là que ça se joue.`;
  if (rGF) return `Ton attaque a marqué ${r.GF} buts, ${rGF === 1 ? '1re' : `${rGF}e`} de la ligue sur ${n} : c'est là que ça se joue.`;
  return r.W >= 41 ? 'Saison au-dessus de la moyenne.' : 'Une saison sous la moyenne.';
}

/*
 * CE QUI A DÉCIDÉ (1.0, oct.). JP : *résumé textuel post match … qui décrit ce qui est arrivé dans le
 * match, les stats ou lancers de dés qui font la différence*. Toujours lu sur la feuille, jamais une
 * cote : chaque lancer y porte sa chance d'entrer (`p`), donc leur somme est le nombre de buts ATTENDUS
 * — l'écart avec les vrais buts, c'est le dé du soir. Puis les tirs, l'avantage numérique, le gardien,
 * les actions spéciales des lignes qui s'accordent. Les trois faits les plus lourds, puis le but gagnant : { cle, txt, nom? }.
 */
export function ceQuiADecide(f, nomA, nomB) {
  const nom = c => (c === 'A' ? nomA : nomB), autre = c => (c === 'A' ? 'B' : 'A');
  const v = (x, d = 1) => x.toFixed(d).replace('.', ',');
  const buts = c => f.buts.filter(b => b.cote === c).length;
  const tirs = c => (f.tirs[c] || []).reduce((a, b) => a + b, 0);
  const lancers = f.lancers || [];
  const faits = [];
  // Le dé : les buts marqués contre les buts attendus (une feuille sans chances n'en dit rien).
  if (lancers.length && lancers.filter(l => l.p != null).length >= 0.8 * lancers.length) {
    for (const c of ['A', 'B']) {
      const attendu = lancers.filter(l => l.cote === c && l.p != null).reduce((a, l) => a + l.p, 0), g = buts(c), d = g - attendu;
      if (Math.abs(d) >= 1) faits.push({ cle: 'de', poids: Math.abs(d), txt: `${nom(c)} : ${pluriel(g, 'but')} sur ${v(attendu)} attendus — ${d > 0 ? 'ses tirs ont trouvé le fond du filet' : 'ses tirs ont buté sur le gardien d\'en face'}.` });
    }
  }
  const dt = tirs('A') - tirs('B');
  if (Math.abs(dt) >= 8) {
    const c = dt > 0 ? 'A' : 'B';
    faits.push({ cle: 'tirs', poids: Math.abs(dt) / 8, txt: cap(phraseDeClubs(`{le C} {C:a|ont} dominé aux tirs, ${tirs(c)}–${tirs(autre(c))}${buts(c) < buts(autre(c)) ? ', sans en profiter' : ''}.`, { C: nom(c) })) });
  }
  const an = c => f.buts.filter(b => b.cote === c && b.an).length, occ = c => (f.punitions || []).filter(x => x.cote === autre(c)).length;
  if (an('A') !== an('B')) {
    const c = an('A') > an('B') ? 'A' : 'B';
    faits.push({ cle: 'an', poids: 1.2 * Math.abs(an('A') - an('B')), txt: `Avantage numérique : ${nom(c)} ${an(c)} en ${occ(c)}, ${nom(autre(c))} ${an(autre(c))} en ${occ(autre(c))}.` });
  }
  for (const c of ['A', 'B']) {
    const g = f[c === 'A' ? 'gardienA' : 'gardienB'], recus = tirs(autre(c)), arrets = recus - buts(autre(c));
    if (g && recus >= 25 && arrets / recus >= 0.94) faits.push({ cle: 'gardien', nom: g.n, poids: (arrets / recus - 0.9) * 25, txt: `${g.n} a fermé la porte : ${arrets} arrêts sur ${recus} tirs (${pct3(arrets / recus)}).` });
  }
  for (const c of ['A', 'B']) {
    const n = lancers.filter(l => l.cote === c && l.special === 'reussie').length;
    if (n >= 2) faits.push({ cle: 'affinite', poids: 0.5 * n, txt: `Les lignes ${avecArticle('de', nom(c))} se sont trouvées : ${n} actions spéciales réussies.` });
  }
  const lignes = faits.sort((x, y) => y.poids - x.poids).slice(0, 3);
  // Le but gagnant : celui qui a mis le vainqueur devant pour de bon.
  const vainqueur = buts('A') > buts('B') ? 'A' : 'B';
  const gagnant = f.buts.slice().sort((x, y) => x.instant - y.instant).filter(b => b.cote === vainqueur)[buts(autre(vainqueur))];
  if (gagnant && gagnant.marqueur) lignes.push({ cle: 'gagnant', nom: gagnant.marqueur.n, txt: `Le but gagnant : ${gagnant.marqueur.n}, ${gagnant.instant >= 60 ? 'en prolongation' : `en ${NOM_PERIODE[Math.floor(gagnant.instant / 20) + 1]}`}.` });
  return lignes;
}

/*
 * LES FILS DE LA SAISON (V3.2). JP : *il ne raconte pas vraiment d'histoire*,
 * *une saison bizarre où un joueur de troisième trio est en feu, comme les 56
 * buts de Cheechoo*. Le moteur fait déjà naître ces saisons-là (la chance au
 * tir, le passeur qui fait mieux finir son trio) ; personne ne les disait.
 * Ici, on les repère, match après match, dans les feuilles DÉJÀ JOUÉES de ton
 * club, et rien d'autre : un fil cite les feuilles qui le prouvent (`preuves`,
 * des `{ j, k }` du calendrier), ne regarde jamais une journée à venir, et ne
 * lit aucune cote — que des buts, des passes, des matchs habillés, et la
 * vraie saison du joueur (`p.g`, `p.gp`), qui est une vraie statistique.
 * `check_fils` recompte chaque chiffre dit à partir de ses seules preuves.
 *
 * Les sortes, et le seuil qui les fait naître (`FILS`) :
 *   course    un rythme de 40 buts ou de 100 points, après 20 matchs
 *   jalon     30, 40, 50, 60 buts ; 60, 80, 100 points
 *   sequence  un point dans six matchs de suite, ou plus ; sa fin, à huit
 *   disette   un marqueur (0,3 but par match dans sa vraie saison)
 *             sans but depuis douze matchs ; la fin de la disette
 *   feu       le Cheechoo : 8 buts et plus, à 1,6 fois son vrai rythme
 *   duo       60 % de ses buts (au moins 7 sur 10) sur la passe du même joueur
 *   recrue    une vraie recrue (`p.rk`) à 0,6 point par match, après 10 matchs
 *   retour    un point dès son retour, après 5 matchs ou plus d'absence
 *
 * Le rendu : `journal`, journée par journée, les fils qui ont BOUGÉ ce
 * soir-là (le plus lourd d'abord : la une) ; `fils`, l'état final de chaque
 * fil, pour le bilan.
 */
export const FILS = {
  course: { buts: 40, points: 100, matchs: 20 },
  jalon: { buts: [30, 40, 50, 60], points: [60, 80, 100] },
  sequence: { min: 6, fin: 8 },
  disette: { min: 12, vrai: 0.3 },
  feu: { buts: 8, matchs: 15, facteur: 1.6, plancher: 0.12 },
  duo: { buts: 10, passes: 7, part: 0.6 },
  recrue: { matchs: 10, rythme: 0.6 },
  retour: { absence: 5 },
};

/** Le poids d'un fil qui entre dans ton histoire et au bilan : la course, le Cheechoo, le jalon, le duo, une longue séquence. */
export const FIL_MARQUANT = 5;

/* Cinq fils se disent au compte d'un moment, dans le journal comme au bilan : [la phrase, son poids, ses preuves, ses chiffres], ou rien. */
// LE FEU : le Cheechoo, plus loin que sa vraie saison.
function leFeu(e) {
  const { p, g, gp } = e, vrai = (p.gp || 0) > 0 ? (p.g || 0) / p.gp : 0;
  if (gp < FILS.feu.matchs || g < FILS.feu.buts || g / gp < FILS.feu.facteur * Math.max(vrai, FILS.feu.plancher)) return null;
  return [`${nomCourt(p.n)} enfile ${pluriel(g, 'but')} en ${gp} matchs ; sa vraie saison : ${pluriel(p.g || 0, 'but')} en ${p.gp || 0}.`, 5 + g / 5, e.joues.slice(), { g, n: gp }];
}
// LA COURSE aux buts.
function laCourse(e) {
  const { p, g, gp } = e, r = Math.round(g / gp * 82);
  if (gp < FILS.course.matchs || r < FILS.course.buts) return null;
  return [`${nomCourt(p.n)} marque à un rythme de ${r} buts : ${pluriel(g, 'but')} en ${gp} matchs.`, 3 + r / 10, e.joues.slice(), { g, n: gp, rythme: r }];
}
// La course aux points, quand celle des buts ne la dit pas déjà.
function laCourseAuxPoints(e) {
  const { p, pts, gp } = e, r = Math.round(pts / gp * 82);
  if (gp < FILS.course.matchs || r < FILS.course.points) return null;
  return [`${nomCourt(p.n)} produit à un rythme de ${r} points : ${pluriel(pts, 'point')} en ${gp} matchs.`, 3 + r / 25, e.joues.slice(), { pts, n: gp, rythme: r }];
}
// LA RECRUE.
function laRecrue(e) {
  const { p, pts, gp } = e;
  if (!p.rk || gp < FILS.recrue.matchs || pts / gp < FILS.recrue.rythme) return null;
  return [`La recrue ${nomCourt(p.n)} s'impose : ${pluriel(pts, 'point')} en ${gp} matchs.`, 2.5 + pts / 10, e.joues.slice(), { pts, n: gp }];
}
// LE DUO : le passeur qui fait la saison du marqueur.
function leDuo(e) {
  let meilleur = null;
  for (const [a, refs] of e.passes) if (!meilleur || refs.length > meilleur[1].length) meilleur = [a, refs];
  if (!meilleur || e.g < FILS.duo.buts || meilleur[1].length < FILS.duo.passes || meilleur[1].length / e.g < FILS.duo.part) return null;
  const n = meilleur[1].length;
  return [`${nomCourt(e.p.n)} doit ${n} de ses ${e.g} buts aux passes ${deNom(nomCourt(meilleur[0].n))}.`, 3 + n / 3, [...new Set(meilleur[1])], { passeur: meilleur[0], n, g: e.g }];
}

const oublier = (e, sorte) => { for (const c of [...e.crans]) if (c.startsWith(`${sorte}:`)) e.crans.delete(c); };

export function filsDeSaison(calendrier, you, jusqua = Infinity) {
  const etat = new Map();
  const de = p => {
    let e = etat.get(p);
    if (!e) {
      e = { p, gp: 0, g: 0, a: 0, pts: 0, joues: [], serie: [], sansBut: [], absent: 0, passes: new Map(), jalons: new Set(), crans: new Set() };
      etat.set(p, e);
    }
    return e;
  };
  const journal = [], fils = new Map();
  const fin = Math.min(jusqua, (calendrier || []).length);
  for (let j = 0; j < fin; j++) {
    const k = (calendrier[j] || []).findIndex(m => m && (m.A === you || m.B === you));
    if (k < 0) continue;
    const m = calendrier[j][k], f = m.feuille;
    if (!f || !f.alignes) continue;
    const cote = m.A === you ? 'A' : 'B', ref = { j, k };
    const habilles = f.alignes[cote] || [];
    const bougent = [];
    // Un fil qui dure ne refait la une qu'à un nouveau cran (`cran`) : le cinquième but d'une course, pas chacun.
    const pose = (arc, persiste = true, cran = null) => {
      const e = etat.get(arc.joueur);
      // NEUF : le fil naît ce soir (son premier cran de la saison, ou un fil d'un soir : le jalon, le retour, une fin).
      arc.neuf = cran == null || ![...e.crans].some(c => c.startsWith(`${arc.sorte}:`));
      if (cran == null || !e.crans.has(`${arc.sorte}:${cran}`)) bougent.push(arc);
      if (cran != null) e.crans.add(`${arc.sorte}:${cran}`);
      if (persiste) {
        const cle = `${arc.sorte}|${arc.joueur.n}`;
        const avant = fils.get(cle);
        if (!avant || arc.sorte !== 'sequence' || arc.n >= avant.n) fils.set(cle, arc);
      }
    };
    // Les absents de ce soir : ceux qu'on a déjà vus, et qui ne sont pas habillés.
    const ce = new Set(habilles);
    for (const e of etat.values()) if (!ce.has(e.p)) e.absent++;
    for (const p of habilles) {
      const e = de(p);
      const sesButs = f.buts.filter(b => b.cote === cote && b.marqueur === p);
      const sesPasses = f.buts.filter(b => b.cote === cote && (b.passeurs || []).includes(p));
      const avantG = e.g, avantPts = e.pts, revient = e.gp > 0 && e.absent >= FILS.retour.absence ? e.absent : 0;
      e.gp++; e.g += sesButs.length; e.a += sesPasses.length; e.pts += sesButs.length + sesPasses.length; e.absent = 0;
      e.joues.push(ref);
      const nc = nomCourt(p.n), but = sesButs[sesButs.length - 1] || null, point = sesButs.length + sesPasses.length > 0;
      const arc = (sorte, texte, poids, preuves, extra = {}) => ({ sorte, joueur: p, texte, poids, jour: j, preuves, but, ...extra });
      for (const b of sesButs) for (const a of b.passeurs || []) e.passes.set(a, (e.passes.get(a) || []).concat([ref]));
      // LE JALON
      for (const s of FILS.jalon.buts) if (avantG < s && e.g >= s && !e.jalons.has(`g${s}`)) {
        e.jalons.add(`g${s}`);
        pose(arc('jalon', `${nc} atteint le plateau des ${s} buts, à son ${e.gp}e match.`, 4 + s / 10, e.joues.slice(), { seuil: s, unite: 'buts', n: e.gp }));
      }
      for (const s of FILS.jalon.points) if (avantPts < s && e.pts >= s && !e.jalons.has(`p${s}`)) {
        e.jalons.add(`p${s}`);
        pose(arc('jalon', `${nc} franchit le cap des ${s} points, à son ${e.gp}e match.`, 3 + s / 25, e.joues.slice(), { seuil: s, unite: 'points', n: e.gp }));
      }
      // LA SÉQUENCE, et sa fin
      if (point) {
        e.serie.push(ref);
        if (e.serie.length >= FILS.sequence.min) pose(arc('sequence', `${nc} récolte un point pour un ${e.serie.length}e match de suite.`, 2 + e.serie.length / 3, e.serie.slice(), { n: e.serie.length }), true, Math.floor(e.serie.length / 2));
      } else {
        if (e.serie.length >= FILS.sequence.fin) pose(arc('sequence', `${nc} est blanchi : sa séquence s'arrête à ${e.serie.length} matchs.`, 1.5, e.serie.concat([ref]), { n: e.serie.length, fini: true }), false);
        e.serie = [];
        oublier(e, 'sequence');
      }
      // LA DISETTE d'un vrai marqueur, et sa fin
      const marqueur = matchsPleins(p) >= 20 && (p.g || 0) / p.gp >= FILS.disette.vrai;
      if (sesButs.length) {
        if (marqueur && e.sansBut.length >= FILS.disette.min) fils.delete(`disette|${p.n}`);
        if (marqueur && e.sansBut.length >= FILS.disette.min) pose(arc('disette', `${nc} trouve enfin le fond du filet, après ${e.sansBut.length} matchs de disette.`, 3 + e.sansBut.length / 6, e.sansBut.concat([ref]), { n: e.sansBut.length, fini: true }), false);
        e.sansBut = [];
        oublier(e, 'disette');
      } else {
        e.sansBut.push(ref);
        if (marqueur && e.sansBut.length >= FILS.disette.min) pose(arc('disette', `${nc} cherche son but depuis ${e.sansBut.length} matchs.`, 1 + e.sansBut.length / 8, e.sansBut.slice(), { n: e.sansBut.length }), true, Math.floor(e.sansBut.length / 4));
      }
      if (sesButs.length) {
        const feu = leFeu(e), course = laCourse(e), duo = leDuo(e);
        if (feu) pose(arc('feu', ...feu), true, Math.floor(e.g / 4));
        if (course) pose(arc('course', ...course), true, Math.floor(e.g / 5));
        if (duo && sesButs.some(b => (b.passeurs || []).includes(duo[3].passeur))) pose(arc('duo', ...duo), true, Math.floor(duo[3].n / 4));
      }
      const points = point && !laCourse(e) && laCourseAuxPoints(e), recrue = point && laRecrue(e);
      if (points) pose(arc('course', ...points), true, `p${Math.floor(e.pts / 10)}`);
      if (recrue) pose(arc('recrue', ...recrue), true, Math.floor(e.pts / 10));
      // LE RETOUR
      if (revient && point) {
        pose(arc('retour', `Absent ${revient} matchs, ${nc} ${sesButs.length ? 'marque' : 'récolte un point'} dès son retour au jeu.`, 2.5, [ref], { n: revient }), false);
      }
    }
    if (bougent.length) journal.push({ j, k, fils: bougent.sort((x, y) => y.poids - x.poids) });
  }
  // L'état final se redit au compte du dernier match : un fil né au 75e ne garde pas ses 54 buts quand il en a 57. Celui qui ne
  // tient plus s'efface, et la course aux buts se tait quand le feu dit déjà ces buts-là (30 déc. 2026).
  const REDIRE = { feu: leFeu, duo: leDuo, recrue: laRecrue, course: e => (leFeu(e) ? null : laCourse(e) || laCourseAuxPoints(e)) };
  for (const [cle, a] of fils) {
    if (!REDIRE[a.sorte]) continue;
    const { sorte, joueur, jour, but } = a, neuf = REDIRE[sorte](etat.get(joueur));
    if (neuf) fils.set(cle, { sorte, joueur, jour, but, texte: neuf[0], poids: neuf[1], preuves: neuf[2], ...neuf[3] }); else fils.delete(cle);
  }
  return { journal, fils: [...fils.values()].sort((x, y) => y.poids - x.poids) };
}

/* La blessure en mots : « une commotion cérébrale après un coup marquant ». */
export const motDeBlessure = genre => { const B = BLESSURES[genre]; return B ? `${B.nom}${B.cause ? ` ${B.cause}` : ''}` : 'une blessure'; };
