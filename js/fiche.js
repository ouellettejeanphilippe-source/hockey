/*
 * LA FICHE D'UN JOUEUR (sortie de js/game.js en 1.0) : la carte recto verso,
 * ses rôles, l'impact sur l'alignement, le profil mesuré et les liens.
 */

import { TRAITS } from './traits.js';
import { MT } from './charge-table.js';
import { esc, estD, glyphe, money, pct3, ord, pmMatch, virgule, points as pts, matchsPleins } from './util.js';
import { ovDe } from './niveaux.js';
import { seasonLancers, passesRelatives, ageAtSeason } from './ratings.js';
import { compterFeuilles, getPlayerKey, getPositionPenalty, SLOTS, badgesDe, EFFET_ROLE, COUP_JAMBES, coutDuCoup, maitrise, fragiliteDe, FRAGILE_DES, matchsDeSaSaison, netBadgeGardien, suiteLibreDe, plafondGardien, GAIN_GARDIEN_MAX, blessureDuPhysique, paliersGagnes, EFFET_PALIER, CANAL_DU_BADGE, PALIERS, AFFINITES, PROFILS } from './sim.js';
import { teamLabel, cleDeSommaire, ficheReelleDe } from './bilan.js';
import { nhlPlayerUrl, getTeamLogoHtml, teamSeasonUrl } from './logos.js';
import { barresProfils, motDuBadge, raisonDuBadge, carrureDe, courbeJambes, courbeJambesHtml } from './gerant.js';
import { sensRarete, tirageLimite, TAILLE_SERIE, serieDe, SERIES, photoAction, photoCouchee, dosDeCarton } from './cartes.js';
import { creditPhoto } from './actions.js';
import { NOM_VARIANTE, numeroEdition } from './rarete.js';
import { motDeClub } from './equipes.js';
import { axesDe, surTable, tableStats, tagsTableHtml } from './alignement.js';
import { passifDe, texteDuMode } from './passifs.js';
import { adresseDe } from './passifs-histoires.js';
import { LEGENDES, legendesDe } from './cartable.js';
import { cartonDe, imprimeDe, destinationFor, identiteTag, mesure, rareteJoueur, sectionMods, signPlayer, slotShort, traitsAEdition, varsEquipe, lesCotes } from './repechage.js';
import { glisserDedans } from './mouvement.js';
import { $, G, capLeft, chiffreCle, closeModal, displayStats, formatName, ico, isPicked, maxForPick, openModal, ouvrirModale, positionLabel, realTag, slotsLeft, traitTags, zoneEcart, zoneTag, coachTag } from './game.js';

/* =====================================================================
   L'hexagone et le profil mesuré
   ===================================================================== */

/*
 * L'HEXAGONE (30 oct. 2026 ; JP : *un genre de chart à la FIFA, comme leurs hexagones, pour les patineurs*) : ses cotes
 * en polygone — six pointes pour un patineur, trois pour un gardien (`AXES`, js/niveaux.js), chacune une chose que le moteur
 * joue de lui. L'attaque à droite (les passes, l'avantage), la défense à gauche (le désavantage, la défense), le tir en haut,
 * la robustesse en bas ; quatre anneaux, celui du milieu (74, le régulier typique) en pointillé. Le mot et le
 * chiffre à chaque pointe ; la forme, aux couleurs de son club.
 */
const ORDRE_RADAR = ['tir', 'jeu', 'avantage', 'robustesse', 'desavantage', 'defense', 'arrets', 'charge', 'presence'];
function radarHtml(cotes) {
  const C = ORDRE_RADAR.map(k => cotes.find(c => c.cle === k)).filter(Boolean);
  if (C.length < 3) return '';
  const n = C.length, R = 62, cx = 150, cy = 100;
  const angle = i => -Math.PI / 2 + 2 * Math.PI * i / n;
  const pt = (i, r) => [cx + r * Math.cos(angle(i)), cy + r * Math.sin(angle(i))].map(v => v.toFixed(1));
  const poly = r => C.map((_, i) => pt(i, r).join(',')).join(' ');
  const anneaux = [5, 10, 15, 20].map(v => `<polygon class="radar-anneau${v === 10 ? ' milieu' : ''}" points="${poly(R * v / 20)}"/>`).join('');
  const rayons = C.map((_, i) => { const [x, y] = pt(i, R); return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/>`; }).join('');
  const forme = C.map((c, i) => pt(i, R * c.part).join(',')).join(' ');
  const mots = C.map((c, i) => {
    const [x, y] = pt(i, R + 12), cos = Math.cos(angle(i)), sin = Math.sin(angle(i));
    const ancre = Math.abs(cos) < 0.1 ? 'middle' : cos > 0 ? 'start' : 'end', dy = sin > 0.1 ? '0.9em' : sin < -0.1 ? '0' : '0.35em';
    return `<text x="${x}" y="${y}" text-anchor="${ancre}" dy="${dy}">${esc(c.mot)} <tspan>${c.v}</tspan></text>`;
  }).join('');
  return `<svg class="radar" viewBox="0 0 300 200" role="img" aria-label="${esc(C.map(c => `${c.mot} ${c.v}`).join(', '))}">${anneaux}${rayons}<polygon class="radar-forme" points="${forme}"/>${mots}</svg>`;
}

/* Les mêmes cotes en barres, à côté de la carte au téléphone (l'hexagone reste sur les écrans plus larges) ; le trait du milieu est le régulier typique, 74. */
const barresCotes = cotes => `<div class="fc-cotes">${ORDRE_RADAR.map(k => cotes.find(c => c.cle === k)).filter(Boolean)
  .map(c => `<span>${esc(c.mot)}<i style="--v:${Math.round(100 * c.part)}%"></i><b>${c.v}</b></span>`).join('')}</div>`;

/**
 * Le profil mesuré : les mêmes axes que ceux qui décident de l'archétype et
 * de la valeur, exprimés en écart au régulier moyen de la saison du joueur.
 * 1,00 = exactement le régulier moyen ; 2,00 = le double.
 */
/* La fiche en mode Sur table : les nombres du plateau dans la grille du
   profil, un axe par cellule, le laiton sur celui qu'un trait majore. */
function ficheTable(p) {
  const st = tableStats(p);
  const cell = k => {
    const tr = (st.traits || {})[k], T = tr && TRAITS[tr];
    return `<div class="profil-cell${T ? ' majore' : ''}" title="${esc(MT.AXE_MOT[k])}${T ? ` — ${T.icon} ${T.label} : +1` : ''}"><div class="k">${k}</div><div class="v">${st[k]}<span class="profil-sur">/6</span></div></div>`;
  };
  return `<div class="profil-grid">${axesDe(p).map(cell).join('')}</div>
  <div class="tags fiche-table-tags">${tagsTableHtml(p, true)}</div>`;
}

/*
 * SUR LA GLACE (1.0, les badges en refonte 1). JP : *pas nécessairement une cote, mais quelque chose qui me dit comment
 * le joueur va jouer et impacter le jeu* ; puis *mets juste pas de stats*. Des mots, tirés de ce que le moteur fera de
 * lui : l'effet de chacun de ses badges À SON PALIER, avec le chiffre NET que le moteur joue (V2.2) : EFFET_ROLE × son
 * badge moins le badge moyen de la ligue (`maitrise`) — un Checker Platine étouffe 7,6 %, pas 8 —, et ce qu'un coup lui coûte selon sa carrure (`coutDuCoup`, son physique). Les mots du moteur,
 * jamais ses cotes, et aucune statistique de plus.
 */
const pctMot = x => `${String(Math.round(x * 1000) / 10).replace('.', ',')} %`;
const EFFETS_GLACE = {
  sniper: x => `en avantage numérique, c'est lui qui tire — ${(1 + x).toFixed(1).replace('.', ',')} fois plus souvent`,
  passeur: () => 'il fait jouer son trio : chacun de ses accords monte la chimie de sa ligne',
  manieur: () => 'il fait jouer sa ligne : chacun de ses accords monte la chimie de sa ligne',
  deuxsens: x => `il étouffe les lancers adverses pendant ses présences (−${pctMot(x)})`,
  checker: x => `il étouffe les lancers adverses pendant ses présences (−${pctMot(x)})`,
  defensif: x => `il étouffe les lancers adverses pendant ses présences (−${pctMot(x)})`,
  physique: x => `il étouffe les lancers adverses pendant ses présences (−${pctMot(x)})`,
  bagarreur: x => `il intimide le trio d'en face : sa finition tombe de ${pctMot(x)} pendant ses présences`,
  power: x => `devant le filet, ses coéquipiers de trio finissent ${pctMot(x)} mieux`,
  energie: x => `il garde ses jambes : son match lui coûte ${pctMot(x)} de moins`,
  offensif: x => `il lance de la pointe : sa paire tire ${pctMot(x)} de plus`,
};
/*
 * L'AFFINITÉ (V18) : les badges avec qui le sien s'accorde dans une ligne (`AFFINITES`, js/sim.js) — un avant du trio, un
 * défenseur de la paire. L'accord vaut le plus petit des deux badges.
 */
function accordsDuBadge(groupe, role) {
  const avec = AFFINITES.flatMap(a => (a.a[0] === groupe && a.a[1] === role ? [a.b] : a.b[0] === groupe && a.b[1] === role ? [a.a] : []));
  return avec.map(([g, r]) => `${PROFILS[g][r].ico} ${PROFILS[g][r].court || PROFILS[g][r].nom}${g !== groupe ? (g === 'D' ? ' de la paire' : ' du trio') : ''}`).join(', ');
}
/* Un net négatif se dit aussi : un Bronze est sous le badge moyen de la ligue. */
const moinsPlus = x => (x >= 0 ? `${pctMot(x)} de buts de moins` : `${pctMot(-x)} de buts de plus`);
const EFFETS_GLACE_G = {
  mur: g => `à forces égales, il accorde ${moinsPlus(netBadgeGardien(g))}`,
  acrobate: g => `un soir moyen, il accorde ${moinsPlus(netBadgeGardien(g))} ; le soir où on le bombarde (deux fois les lancers), ${moinsPlus(netBadgeGardien(g, { charge: 2 }))}`,
  constant: g => `chaque soir, il accorde ${moinsPlus(netBadgeGardien(g))} ; en séries, ${moinsPlus(netBadgeGardien(g, { series: true }))}`,
  fer: (g, n) => (n > 3 ? `il enchaîne ${n} départs avant de s'user, au lieu de trois` : 'il joue tous les soirs ; à l\'Or, il enchaîne un départ de plus avant de s\'user'),
};
/*
 * UN PALIER GAGNÉ REND DU TALENT (oct., js/sim.js `EFFET_PALIER`) : la variante de sa carte ou la carte
 * d'entraînement lui ont monté son badge, et ça se joue dans le canal du badge — la fiche dit ce que ça lui donne.
 */
/* Une vraie stat d'abord (JP : *au lieu de dire 14 %, passé de 10 % à 11,4 %*) : sa saison, puis ce qu'elle devient. */
const pct1 = x => `${(x * 100).toFixed(1).replace('.', ',')} %`;
const MOTS_GAGNES = {
  finition: (x, p) => (p.sh > 0 ? `son % de tir passe de ${pct1(p.g / p.sh)} à ${pct1(p.g / p.sh * (1 + x))}` : `il finit ${pctMot(x)} mieux`),
  creation: x => `il fait ${pctMot(x)} plus de jeux`,
  lancers: (x, p) => (p.sh > 0 && p.gp > 0 ? `il passe de ${virgule((p.sh / p.gp).toFixed(1))} à ${virgule((p.sh / p.gp * (1 + x)).toFixed(1))} lancers par match` : `il lance ${pctMot(x)} plus`),
  defense: x => `les lancers adverses passent ${pctMot(x)} moins pendant ses présences`,
  // Le gardien : son badge naturel contre son badge monté (`netBadgeGardien`, un soir moyen à forces égales), et les arrêts gagnés.
  arrets: (x, p) => {
    if (!(p.sv > 0)) return `il accorde ${pctMot(x)} de buts de moins sur chaque lancer`;
    const nat = { ...p, _carte: null, _palier: 0 };
    const buts = (1 - p.sv) * Math.max(1 - GAIN_GARDIEN_MAX, (1 - x) * (1 - netBadgeGardien(p)) / (1 - netBadgeGardien(nat)));
    return `son % d'arrêts joue comme ${pct3(1 - buts)} au lieu de ${pct3(p.sv)}`;
  },
};
function lignesGagnees(p, li) {
  const gagnes = paliersGagnes(p);
  return badgesDe(p).filter(b => b.gagne > 0).map(b => {
    const k = p.p === 'G' ? 'arrets' : CANAL_DU_BADGE[b.cle], n = b.gagne * (b.second && !b.plein ? 0.5 : 1);
    const mot = MOTS_GAGNES[k] && gagnes[k] ? ` : ${esc(MOTS_GAGNES[k](Math.min(0.5, EFFET_PALIER[k] * n), p))}` : '';
    // Un second rôle qu'une variante éveille (V5) part de rien : il est gagné, pas monté.
    const avant = PALIERS[b.palier - b.gagne];
    return li(`<b>${glyphe(b.ico)} ${esc(b.nom)} ${avant ? `monté : ${avant.nom} →` : 'gagné :'} ${PALIERS[b.palier].nom}</b>${mot}.`, 'bon');
  });
}
/*
 * LES SIGLES SE TOUCHENT (la revue du 82-0, 21 déc. 2026 : « MÉ/M » sans explication) : chaque en-tête des tableaux de la
 * fiche porte son mot entier en `title`, que le toucher montre (« Un mot se touche », js/game.js).
 */
const MOT_DU_SIGLE = {
  PJ: 'Parties jouées', B: 'Buts', A: 'Passes', PTS: 'Points', '+/M': 'Plus-moins par match', PUN: 'Minutes de punition',
  'MÉ/M': 'Mises en échec par match', 'TB/M': 'Tirs bloqués par match', 'PTS/M': 'Points par match', 'TG/M': 'Temps de glace par match, en minutes',
  'BL/M': 'Tirs bloqués par match', 'VOL/M': 'Vols de rondelle par match', 'REV/M': 'Revirements par match', 'PT/M': 'Punitions tirées par match',
  V: 'Victoires', D: 'Défaites', BL: 'Blanchissages', '%ARR': 'Pourcentage d\'arrêts', MBA: 'Moyenne de buts accordés par match',
};
/* Le mot est sur toute la colonne : au dos d'une carte serrée, le sigle n'a que 17 px de haut, et le doigt tombait sur le chiffre dessous. */
const motDuSigle = k => (MOT_DU_SIGLE[k] ? ` title="${esc(MOT_DU_SIGLE[k])}"` : '');
const teteSigle = (k, cls = '') => `<th scope="col"${cls}${motDuSigle(k)}>${k}</th>`;
function surLaGlaceHtml(p) {
  if (surTable()) return '';
  const li = (txt, cls = '') => `<li${cls ? ` class="${cls}"` : ''}>${txt}</li>`;
  const lignes = [];
  // FRAGILE (V2.2) : ce que sa vraie saison a de matchs manqués pèse sur ses blessures — le moteur le lit, la fiche le dit.
  const fr = fragiliteDe(p);
  if (fr >= FRAGILE_DES) lignes.push(li(`Il n'a joué que ${p.gp || 0} match${(p.gp || 0) > 1 ? 's' : ''} sur ${matchsDeSaSaison(p)} dans sa vraie saison : il se blesse environ ${Math.round(fr)} fois plus qu'un joueur qui les a tous joués.`, 'prix'));
  if (p.p === 'G') {
    // SON BADGE (V2.3) : le canal que son % d'arrêts ne porte pas, avec le chiffre net que le moteur joue (`netBadgeGardien`).
    const b = badgesDe(p)[0], n = suiteLibreDe(p);
    lignes.push(li('Son % d\'arrêts est le chiffre que le moteur lit sur chaque lancer.'));
    if (b && EFFETS_GLACE_G[b.cle]) lignes.push(li(`<b class="badge pal-${b.palier}">${glyphe(b.ico)} ${esc(motDuBadge(b))}</b> : ${esc(EFFETS_GLACE_G[b.cle](p, n))}.`));
    lignes.push(...lignesGagnees(p, li));
    if (plafondGardien(p) > 1) lignes.push(li(`Au plafond du gardien : ses cartes ne lui retirent pas plus de ${Math.round(GAIN_GARDIEN_MAX * 100)} % de ses buts accordés, une de plus n'ajoute rien.`, 'prix'));
    lignes.push(li(`Il garde ses jambes ${n} départs de suite ; au suivant, elles baissent et il accorde plus.`));
    return `<ul class="glace">${lignes.join('')}</ul>`;
  }
  for (const b of badgesDe(p)) {
    const E = EFFETS_GLACE[b.cle], x = (EFFET_ROLE[b.cle] || 0) * maitrise(p, b.cle);
    const raison = raisonDuBadge(b);
    const acc = accordsDuBadge(estD(p) ? 'D' : 'F', b.cle);
    lignes.push(li(`<b class="badge pal-${b.palier}">${glyphe(b.ico)} ${esc(motDuBadge(b))}${raison ? ` · ${esc(raison)}` : ''}</b>${E ? ` : ${esc(E(x))}${b.second ? (b.plein ? ' — son second badge, plein (sa carte brille)' : ' — son second badge, à moitié') : ''}.` : '.'}${acc ? ` S'accorde avec ${esc(acc)}.` : ''}`));
  }
  lignes.push(...lignesGagnees(p, li));
  // SANS BADGE QUI DÉFEND (V2.2) : le moteur centre chaque badge sur la ligue, donc un joueur qui n'en a pas tire son unité
  // un peu sous zéro. Ça se dit, avec le chiffre net, plutôt que de se cacher.
  const defR = estD(p) ? ['defensif', 'physique'] : ['checker', 'deuxsens'];
  if (!badgesDe(p).some(b => defR.includes(b.cle))) {
    const net = defR.reduce((a, r) => a + (EFFET_ROLE[r] || 0) * maitrise(p, r), 0);
    if (net < -0.0005) lignes.push(li(`Sans badge qui défend (ni ${estD(p) ? 'Défensif ni Physique' : 'Checker ni Two-way'}), il est un peu sous le joueur moyen : les lancers adverses passent ${pctMot(-net)} mieux pendant ses présences.`, 'prix'));
  }
  const c = carrureDe(p);
  if (c) {
    // SON coût, pas l'extrême de sa carrure (V2.2) : le moteur le lit en continu sur son physique (`coutDuCoup`).
    const cout = coutDuCoup(p).toFixed(2).replace('.', ',');
    // SES BLESSURES AUSSI (V2.3) : le moteur les lit sur cette même carrure (`blessureDuPhysique`).
    const bl = Math.round(Math.abs(blessureDuPhysique(p) - 1) * 100);
    lignes.push(li(c.ico === '🪨' ? `<b>${c.ico} ${c.mot}</b> : un coup reçu ne lui retire que ${cout} point${coutDuCoup(p) >= 2 ? 's' : ''} de jambes sur 100 (${String(COUP_JAMBES).replace('.', ',')} à un joueur moyen), il se blesse ${bl} % moins, et le jeu physique de sa ligne rapporte.` : `<b>${c.ico} ${c.mot}</b> : un coup reçu lui retire ${cout} point${coutDuCoup(p) >= 2 ? 's' : ''} de jambes sur 100 (${String(COUP_JAMBES).replace('.', ',')} à un joueur moyen), il se blesse ${bl} % plus, et sa ligne prend des punitions en rentre-dedans.`, c.ico === '🪨' ? 'bon' : 'prix'));
  }
  return lignes.length ? `<ul class="glace">${lignes.join('')}</ul>` : '';
}

function profilMesure(p) {
  const gp = Math.max(1, p.gp || 1);
  const [, pctTir, shF, shD, , , , pimF] = seasonLancers(p.s);
  const cell = (k, v, t) =>
    `<div class="profil-cell" title="${esc(t)}"><div class="k">${esc(k)}</div><div class="v">${v}</div></div>`;

  if (p.p === 'G') {
    const svLigue = 1 - (pctTir || 10.5) / 100;
    const ecart = ((p.sv ?? svLigue) - svLigue) * 1000;
    return `<div class="profil-grid">
      ${cell('ARRÊTS', (ecart >= 0 ? '+' : '') + ecart.toFixed(1).replace('.', ','), `Millièmes d'arrêts au-dessus de sa ligue en ${p.s} (${(svLigue * 1000).toFixed(0)}).`)}
      ${cell('CHARGE', ((p.sa || 0) / gp).toFixed(1).replace('.', ','), 'Lancers vus par match.')}
      ${cell('DÉPARTS', p.gp, 'Matchs joués — un partant se reconnaît autant à sa charge qu\'à son pourcentage.')}
    </div>`;
  }

  const est_D = p.p === 'D';
  const r = (x) => x.toFixed(2).replace('.', ',');
  const vol = (p.sh || 0) / gp / (est_D ? (shD || 1.35) : (shF || 1.75));
  const dur = (p.pim || 0) / gp / (pimF || 0.90);

  // Avec la rondelle, puis sans. 1.0 (C2) : seulement ce que le moteur lit —
  // PRODUCTION (les points, déjà sur la carte) et PENCHANT (l'ancienne chimie
  // de trio, retirée en S72) sont partis.
  const m = mesure(p);
  return `<div class="profil-titre">Avec la rondelle</div>
  <div class="profil-grid">
    ${cell('LANCERS', r(vol), `Lancers par match, sur le régulier moyen de ${p.s}.`)}
    ${cell('CRÉATION', r(passesRelatives(p)), `Passes par match, sur le régulier moyen de ${p.s} à sa position. C'est ce qu'il apporte aux lancers des autres : ses coéquipiers finissent mieux à ses côtés.`)}
  </div>
  <div class="profil-titre">Sans la rondelle${m ? ` · défensive ${Math.round(m.def * 100)}e centile, jeu physique ${Math.round(m.rob * 100)}e` : ''}</div>
  <div class="profil-grid">
    ${m ? cell('DIFFÉRENTIEL', pmMatch(m.diff82, 82), `Son +/- par match, corrigé à moitié de celui de son club — un bon joueur d'un mauvais club n'est pas puni deux fois.`) : ''}
    ${m && m.dn82 != null ? cell('DÉSAVANTAGE', Math.round(m.dn82), `Points en désavantage numérique par 82 matchs : qui tue les punitions.`) : ''}
    ${p.toi ? cell('MINUTES', `${p.toiE ? '≈ ' : ''}${Number(p.toi).toFixed(1).replace('.', ',')}`, p.toiE ? 'Temps de glace par match, en minutes, estimé : la ligue ne le comptait pas avant 1997-98.' : 'Temps de glace par match, en minutes.') : ''}
    ${cell('PUN / MATCH', r(dur), `Minutes de punition par match, sur le régulier moyen de ${p.s} : c'est ce qui décide de ses punitions${p.ht != null ? ` · ${p.ht} mises en échec par match` : ''}.`)}
  </div>`;
}


/* =====================================================================
   Fiche complète du joueur
   ===================================================================== */

/*
 * LES STATISTIQUES SIMULÉES D'UN JOUEUR, saison ou séries, sous une même
 * forme. La saison vit dans les compteurs `sim*` que le moteur écrit ; les
 * séries dans `p.po`, posé par `separerSeries` une fois les séries jouées.
 */
export function statsSim(p, mode = 'saison') {
  if (mode === 'series') return p.po || null;
  if (p.simGP === undefined) return null;
  const o = {};
  for (const k of ['GP', 'G', 'A', 'PTS', 'PM', 'Inj', 'SH', 'PIM', 'PPG', 'W', 'L', 'OTL', 'GA', 'SO', 'SA', 'SV']) {
    if (p['sim' + k] !== undefined) o[k] = p['sim' + k];
  }
  return o;
}

/*
 * CE QUE `compterFeuilles` COMPTE, DANS LA FORME DE LA GRILLE. Deux tables
 * existent pour de bonnes raisons — le moteur écrit `simG` sur le joueur, les
 * feuilles cumulent `g` dans une Map — et la fiche n'en sait lire qu'une.
 * Ce qu'une feuille ne porte pas (la défaite en prolongation, le but en
 * avantage) n'est PAS posé à zéro : une case absente se tait, un zéro ment.
 */
const compteEnGrille = c => c && {
  GP: c.gp, G: c.g, A: c.a, PTS: c.pts, PM: c.pm, SH: c.sh, PIM: c.pim,
  W: c.w, L: c.l, GA: c.ga, SO: c.bl, SA: c.sa, SV: c.sv,
  // Oct. 2026 : les minutes, les points en avantage et en désavantage, le but gagnant, les coups, les blocs, les bagarres, les départs de qualité.
  TOI: c.toi, PPP: c.ppp, SHP: c.shp, GWG: c.gwg, HT: c.coups, BL: c.blocs, BAG: c.bagarres, BAGG: c.bagarresG, DQ: c.dq,
};

/*
 * LES COMPTEURS À CE JOUR, cumulés des feuilles RÉVÉLÉES — jamais des
 * compteurs `sim*`, qui portent les 82 matchs dès que `simulateLeague` a
 * joué (la leçon de `G.done`, S49). C'est la même lecture que « Derrière le
 * banc » et que les meneurs de l'écran de saison : on ne montre rien que le
 * joueur n'ait déjà vu.
 *
 * Mémorisé sur la journée (et sur l'état des séries) parce qu'un tableau de
 * meneurs porte sept cents noms : recompter 1312 feuilles par nom serait
 * une seconde par rendu. La clé change à chaque révélation, donc le cache
 * ne peut pas servir un chiffre périmé.
 */
let COMPTE_JOUR = { cle: null, map: null };
export function compteRevele(portee = 'jour') {
  const L = G.ligue;
  const vues = G.seriesVues;
  const cle = portee === 'jourSeries'
    ? `s|${vues ? (vues.revele || []).join(',') : ''}`
    : `j|${G.journee || 0}`;
  if (COMPTE_JOUR.cle === cle) return COMPTE_JOUR.map;
  let map = new Map();
  if (portee === 'jourSeries') {
    const rev = (vues && vues.revele) || [];
    for (const s of (G.series || [])) compterFeuilles(s.feuilles.slice(0, rev[s.i] || 0), map);
  } else if (L && L.calendrier) {
    map = compterFeuilles(L.calendrier.slice(0, G.journee || 0).flat().map(m => m.feuille));
  }
  COMPTE_JOUR = { cle, map };
  return map;
}

/*
 * JUSQU'OÙ UN NOM A LE DROIT DE PARLER. La règle tient en une ligne — tant
 * qu'il reste une journée ou un match à révéler, une fiche ne dit que ce qui
 * est joué DEVANT le joueur — et elle n'a qu'UN propriétaire : l'écran de
 * saison, le bilan, le sommaire d'un match et l'onglet des équipes la lisent
 * tous ici plutôt que d'en garder chacun sa version.
 */
export function porteeRevele(quoi = 'saison') {
  if (quoi === 'series') {
    const vues = (G.seriesVues && G.seriesVues.revele) || null;
    if (!vues) return 'series';
    return (G.series || []).some(s => (vues[s.i] || 0) < s.feuilles.length) ? 'jourSeries' : 'series';
  }
  const cal = G.ligue && G.ligue.calendrier;
  return cal && (G.journee || 0) < cal.length ? 'jour' : 'saison';
}

/*
 * UN NOM CLIQUABLE OUVRE LA FICHE. Partout où un joueur est nommé après la
 * simulation — feuille de match, palmarès, sommaire, alignement d'une
 * équipe — son nom est un bouton qui ouvre sa fiche avec ses statistiques
 * SIMULÉES, saison ou séries. Le registre relie l'identifiant du DOM à
 * l'objet joueur ; un seul écouteur délégué sert tout le document.
 */
const MOT_MODE = {
  saison: 'de la saison simulée', series: 'des séries',
  jour: 'à ce jour', jourSeries: 'des séries, à ce jour',
};
const FICHES = new Map();
export function lienJoueur(p, t, mode = 'saison', html = null) {
  if (!p) return html ?? '';
  const cle = `${getPlayerKey(p)}|${mode}`;
  FICHES.set(cle, { p, t, mode });
  return `<button type="button" class="lien-joueur" data-fiche="${esc(cle)}" title="Fiche et statistiques ${MOT_MODE[mode] || MOT_MODE.saison}">${html ?? formatName(p.n)}</button>`;
}
const EQUIPES = new Map();
export function lienEquipe(t, mode = 'saison', html = null) {
  if (!t) return html ?? '';
  const cle = `${t.tag}|${t.season || ''}|${mode}`;
  EQUIPES.set(cle, { t, mode });
  return `<button type="button" class="lien-equipe" data-equipe="${esc(cle)}" title="L'alignement et la saison complète de cette équipe">${html ?? esc(teamLabel(t))}</button>`;
}
document.addEventListener('click', ev => {
  const bj = ev.target.closest('[data-fiche]');
  if (bj && FICHES.has(bj.dataset.fiche)) {
    ev.preventDefault(); ev.stopPropagation();
    const { p, t, mode } = FICHES.get(bj.dataset.fiche);
    ouvrirFiche(p, t, mode);
    return;
  }
  const be = ev.target.closest('[data-equipe]');
  if (be && EQUIPES.has(be.dataset.equipe)) {
    ev.preventDefault(); ev.stopPropagation();
    const { t, mode } = EQUIPES.get(be.dataset.equipe);
    showTeamModal(t, mode);
  }
});

/*
 * LA FICHE D'UN JOUEUR, BORNÉE À CE QU'IL A VU. Les modes 'saison' et
 * 'series' lisent les compteurs du moteur — toute l'année ; les modes en
 * cours lisent les feuilles révélées.
 *
 * LE COMPTE SE FAIT AU CLIC, pas au rendu. Un tableau de meneurs porte sept
 * cents noms et se refait à chaque journée : cumuler les feuilles pour
 * chacun coûterait une seconde par rendu, pour une fiche sur mille qu'on
 * ouvre. Et au clic, le compte est forcément à jour.
 */
export function ouvrirFiche(p, t, mode = 'saison', extra = {}) {
  if (mode !== 'jour' && mode !== 'jourSeries') { showPlayerModal(p, { sim: mode, team: t, ...extra }); return; }
  showPlayerModal(p, {
    sim: compteEnGrille(compteRevele(mode).get(p)) || {}, team: t,
    titreSim: mode === 'jourSeries' ? 'Ses séries, à ce jour' : 'Sa saison, à ce jour',
    // La courbe des jambes s'arrête au matin de la journée révélée : rien d'un soir pas encore vu.
    jambesJusqua: mode === 'jour' ? (G.journee || 0) : Infinity, ...extra,
  });
}

const cellStat = (k, v, hl = false) => `<div class="stat-cell${hl ? ' hl' : ''}"><div class="k">${k}</div><div class="v">${v}</div></div>`;

/** La grille de statistiques simulées d'un joueur (patineur ou gardien). */
function grilleSim(p, S) {
  if (!S) return '<div class="dash-note">Aucun match joué.</div>';
  if (p.p === 'G') {
    const pct = S.SA ? pct3(S.SV / S.SA) : '—';
    return cellStat('PJ', S.GP || 0) + cellStat('V', S.W || 0, true) + cellStat('D', S.L || 0)
      + (S.OTL === undefined ? '' : cellStat('DP', S.OTL))
      + cellStat('BL', S.SO || 0) + cellStat('MBA', virgule(((S.GA || 0) / Math.max(1, S.GP || 1)).toFixed(2))) + cellStat('%ARR', pct)
      + cellStat('ARR', S.SV || 0) + cellStat('TIRS', S.SA || 0) + (S.DQ === undefined ? '' : cellStat('DQ', S.DQ));
  }
  return cellStat('PJ', S.GP || 0) + cellStat('B', S.G || 0) + cellStat('A', S.A || 0) + cellStat('PTS', S.PTS || 0, true)
    + cellStat('PTS/M', S.GP ? ((S.PTS || 0) / S.GP).toFixed(2).replace('.', ',') : '—') + cellStat('+/M', pmMatch(S.PM || 0, S.GP || 0))
    + cellStat('PUN', S.PIM || 0) + cellStat('L', S.SH || 0) + cellStat('%', S.SH ? (100 * (S.G || 0) / S.SH).toFixed(1).replace('.', ',') : '—')
    + (S.PPG === undefined ? '' : cellStat('BAN', S.PPG)) + (S.Inj ? cellStat('RATÉS', S.Inj) : '')
    // Oct. 2026 : ce que les feuilles comptent de plus (les compteurs sim* d'une saison d'un coup ne les ont pas).
    + (S.TOI === undefined ? '' : cellStat('TG/M', S.GP && S.TOI ? virgule((S.TOI / S.GP).toFixed(1)) : '—'))
    + (S.PPP === undefined ? '' : cellStat('PTS AN', S.PPP)) + (S.SHP === undefined ? '' : cellStat('PTS DN', S.SHP))
    + (S.GWG === undefined ? '' : cellStat('BG', S.GWG)) + (S.HT === undefined ? '' : cellStat('MÉ', S.HT)) + (S.BL === undefined ? '' : cellStat('BL', S.BL))
    + (S.BAG === undefined || !S.BAG ? '' : cellStat('BAGARRES', `${S.BAGG}-${S.BAG - S.BAGG}`));
}

/* SON PASSIF (js/passifs.js) : son nom, ce qu'il fait Sur table, pourquoi c'est le sien et la source de son histoire. Le Rogue donne le sien (`texte`). */
export function passifDeLaFiche(p, texte = x => texteDuMode(x, p.p === 'G')) {
  const x = passifDe(p);
  return x ? `<div class="section-label">Son passif</div><div class="ps-ligne fam-${x.famille}"><span><b>${esc(x.nom)}</b><span>${esc(texte(x))}</span><small>${esc(x.dit)}${x.source ? ` <a href="${esc(adresseDe(x.source))}" target="_blank" rel="noopener">Source</a>` : ''}</small></span></div>` : '';
}

/**
 * La fiche. Sans option, c'est celle du bassin : la vraie saison, le profil,
 * l'impact sur ton alignement et le bouton Signer. Avec `sim`, c'est la
 * fiche d'APRÈS : les statistiques simulées d'abord (saison ou séries),
 * la vraie saison dessous pour comparer, et ni destination ni signature.
 */
export function showPlayerModal(p, opts = {}) {
  const modal = $('hockeyCardModal');
  const body = $('hockeyCardBody');
  if (!modal || !body) return;

  /*
   * `opts.sim` dit CE QU'ON MONTRE, et il a trois formes.
   *
   * 'saison' et 'series' lisent les compteurs du moteur — la saison ENTIÈRE.
   * C'est juste au bilan, et c'est un SPOILER en cours de saison : `simG` et
   * ses voisins portent les 82 matchs dès que `simulateLeague` a joué, bien
   * avant que l'écran ne les révèle (la leçon de `G.done`, S49). Un nom
   * cliqué à la journée 20 annoncerait donc la fin de l'année.
   *
   * La troisième forme est un OBJET de compteurs déjà cumulés — ce que
   * `compterFeuilles` rend pour les journées révélées, exactement ce que
   * « Derrière le banc » affiche déjà. `titreSim` dit alors jusqu'où on
   * compte, sinon la fiche ne se distingue pas de celle de fin d'année.
   */
  // `opts.suite` : ce que l'appelant ajoute sous les stats (le Rogue : ses derniers matchs chez toi) ; `opts.salaire` : [le montant, sa
  // légende], quand le salaire n'est pas celui du 82-0 (le salaire de la run).
  const sim = opts.sim ? (typeof opts.sim === 'object' ? opts.sim : statsSim(p, opts.sim)) : null;
  const apres = !!opts.sim;
  // L'APERÇU (S78) : la fiche d'un joueur OFFERT (un pack, le ballottage, une recrue), par-dessus le choix,
  // sans « Signer » ni « où il irait » — c'est le bouton de sa carte qui le prend.
  const apercu = !!opts.apercu;
  const already = isPicked(p);
  const slot = apres ? null : destinationFor(p);
  const rem = capLeft();
  const over = p.$ > rem;
  const pen = slot ? getPositionPenalty(p, slot) : 0;
  const st = displayStats(p);

  const pmStr = pmMatch(st.pm, st.gp);
  // Ses saisons se lisent au VERSO de la carte (`statsCarte`, plus bas), avec le reste de sa vraie saison.

  /*
   * Plus de cotes sur la fiche. Un joueur se juge sur ce qu'il a fait, et
   * « ce qu'il a fait » se lit en écart au régulier moyen de SA saison —
   * sinon 60 points en 1981 et 60 points en 2003 auraient l'air pareils.
   */
  const ratings = profilMesure(p);
  // LE DÉTAIL SE REPLIE (S71) : le profil mesuré, le temps de glace, les
  // mises en échec, les mises au jeu — là pour qui les cherche.
  // Le reste de sa vraie saison (1.0, C2 : le MJ % ne joue pas dans la saison ; il est parti), au verso avec ses saisons.
  const reste = p.p === 'G' ? [] : [['PTS/M', virgule(st.ppgStr)], ['TG/M', p.toi ? `${p.toiE ? '≈ ' : ''}${virgule(Number(p.toi).toFixed(1))}` : '—'], ...(p.ht != null ? [['MÉ/M', virgule(p.ht)]] : []),
    // Ce que la ligue compte depuis 2005-06 (les blocs, les vols, les revirements) et 2009-10 (les punitions tirées) ; rien avant, jamais l'estimation du moteur.
    ...(p.bl != null ? [['BL/M', virgule(p.bl)]] : []), ...(p.tk != null ? [['VOL/M', virgule(p.tk)]] : []), ...(p.gv != null ? [['REV/M', virgule(p.gv)]] : []), ...(p.pd != null ? [['PT/M', virgule(Number(p.pd).toFixed(2))]] : [])];
  // 1.0 (J2-5) : au bureau, la colonne de droite était vide sous deux lignes ; le détail s'y ouvre de lui-même.
  const cotes = lesCotes(p);
  const coteHtml = cotes ? `<div class="fiche-hexagone"><div class="section-label">Ses cotes, dans sa saison${ovDe(p) ? ` · OV ${ovDe(p)}` : ''}</div><div class="radar-boite">${radarHtml(cotes)}</div></div>` : '';
  const plusDeDetails = `${coteHtml}<div class="section-label">Profil mesuré, en écart au régulier moyen de sa saison</div>
       ${ratings}`;

  const risky = !already && !over && !!slot && p.$ > maxForPick();
  const label = already ? '✓ Déjà signé' : !slot ? 'Aucune case libre' : over ? 'Hors budget' : risky ? 'Signer · bloque la fin' : `Signer · ${slot.role}`;
  const destNote = already ? ''
    : !slot ? `<div class="dash-note dash-bad">Toutes les cases compatibles sont prises. Déplace un joueur ou vise une autre position.</div>`
    : over ? `<div class="dash-note dash-bad">${money(p.$)} pour ${money(rem)} restants.</div>`
    : surTable() ? `<div class="dash-note">Ira au <strong>${esc(slotShort(slot))}</strong>. Sur table, ni zone ni pénalité de position : il joue sur ses nombres, où qu'on le mette. Il resterait ${money(rem - p.$)} pour ${slotsLeft() - 1} case${slotsLeft() - 1 > 1 ? 's' : ''}.</div>`
    : `<div class="dash-note${zoneEcart(p, slot) === 'sous' ? ' dash-bad' : ''}">Ira au <strong>${esc(slotShort(slot))}</strong>${pen > 0 ? ', <strong>hors de sa position</strong> : il y rend moins, et s\'y fera en jouant là' : ', à sa position'}${zoneEcart(p, slot) === 'sous' ? `, <strong>sous sa zone</strong> : son talent y est gaspillé et l'unité porte un malus. Vise une autre case ou déplace quelqu'un.` : zoneEcart(p, slot) === 'dessus' ? ', au-dessus de sa zone : un léger malus, faute de mieux.' : ', dans sa zone.'} Il resterait ${money(rem - p.$)} pour ${slotsLeft() - 1} case${slotsLeft() - 1 > 1 ? 's' : ''}.</div>`;

  const nhlUrl = nhlPlayerUrl(p.id) || `https://www.nhl.com/search?q=${encodeURIComponent(p.n)}`;
  const hdbUrl = `https://www.hockeydb.com/ihdb/stats/findplayer.php?full_name=${encodeURIComponent(p.n)}`;

  const equipeSim = opts.team ? `<span class="pcard-full-club">${getTeamLogoHtml(opts.team.tag, 14, opts.team)} ${esc(teamLabel(opts.team))}</span>` : '';
  // SES RÔLES (1.0, C2) : sa maîtrise de chaque rôle, qui décide de ses accords, à un toucher.
  // LE PROFIL EN CRANS (1.0) : d'un coup d'oeil, où il se range dans sa saison sur ce que le moteur lit — avant ses rôles.
  const glace = surLaGlaceHtml(p);
  // GRAVÉ SUR SA CARTE (V2.2) : les moments légendaires d'une run se relisent ici, pas seulement dans un toast.
  const legendes = surTable() ? [] : legendesDe(getPlayerKey(p));
  const grave = legendes.length ? `<div class="section-label">Gravé sur sa carte</div><ul class="glace">${legendes.map(l => `<li class="bon">${LEGENDES[l.type].ico} <b>${esc(LEGENDES[l.type].nom)}</b> · ${esc(LEGENDES[l.type].recit(l))}</li>`).join('')}</ul>` : '';
  const profil = (surTable() ? opts.passif ?? passifDeLaFiche(p) : '') + grave + (glace ? `<div class="section-label">Sur la glace</div>${glace}` : '');
  // SES JAMBES, JOURNÉE PAR JOURNÉE (1.0, le suivi des jambes) : l'instantané du moteur de son club.
  const courbe = apres && opts.team ? courbeJambesHtml(courbeJambes(opts.team, p, opts.jambesJusqua ?? Infinity), { large: true }) : '';
  /*
   * LA CARTE SEULEMENT (JP, oct. : *je veux pas de détails si possible […] si nécessaire d'infos en dessous, faire
   * qqchose qu'on doit « ouvrir »*) : tout ce qui n'est pas sur la carte se range sous « Détails », un bloc toujours visible
   * (JP, 28 oct. : *j'hais les accordéons*), sans pli.
   */
  const ouvrir = html => `<section class="fiche-plus"><div class="section-label">Détails</div>${html}</section>`;
  const corps = apercu ? ouvrir((opts.suite || '') + profil + plusDeDetails) : apres
    ? ouvrir(`<div class="section-label">${esc(opts.titreSim || (opts.sim === 'series' ? 'Statistiques des séries' : 'Statistiques de la saison simulée'))} ${equipeSim}</div>
       <div class="stat-grid">${grilleSim(p, sim)}</div>
       ${opts.suite || ''}
       ${opts.sim === 'series' && statsSim(p, 'saison') ? `<div class="section-label">Saison régulière simulée</div><div class="stat-grid">${grilleSim(p, statsSim(p, 'saison'))}</div>` : ''}
       ${courbe ? `<div class="section-label">Ses jambes, journée par journée</div>${courbe}` : ''}
       ${profil}
       ${plusDeDetails}`)
    : surTable()
    ? `<div class="section-label">Sur la glace de table</div>
       ${ficheTable(p)}
       ${passifDeLaFiche(p)}
       <div class="section-label">Impact sur ton alignement</div>
       ${destNote}`
    : `${destNote}${ouvrir(profil + plusDeDetails)}`;

  /*
   * LA FICHE EST UNE CARTE, RECTO ET VERSO (S78). JP : *devant de carte
   * vertical, pour stats et face complète car portraits* ; puis *les cartes
   * devraient être verticales, pis recto verso même style, avec largeur
   * pleine*. Une seule carte debout, sur toute la largeur de la fiche (400 px
   * au plus, au bureau), dans le dessin de sa SÉRIE et aux couleurs de son
   * CLUB (1.0, `cartonDe`, style.css « LES SÉRIES ») ; la variante en est la
   * parallèle, la même sur les deux faces. Les deux faces s'empilent dans la
   * même case, LA MÊME TAILLE DES DEUX CÔTÉS (oct., JP : *même taille des deux
   * côtés*) : le carton 5:7 du recto la décide, le verso la remplit et défile
   * en dedans s'il déborde.
   *   RECTO — le carton (le visage, le poste, le niveau, la gemme, le nom, le
   *     club, les petits caractères).
   *   SOUS LA CARTE — la plaque : la vraie saison (six nombres), le salaire,
   *     et « ↻ », qui la retourne ; elle reste là sur les deux faces.
   *   VERSO — le nom et le poste ; les mensurations ;
   *     ce qu'il sait faire ; les traits, les mesures et la zone ; ce que sa
   *     carte JOUE (la variante et son bonus, en toutes lettres) ; l'échange
   *     et le tirage d'une or.
   * Chaque fait a UNE place (JP : *jamais dédoubler information*) : la fiche
   * sous la carte ne dit plus la vraie saison, seulement ce qui DÉCIDE (où il
   * ira, ou sa saison simulée).
   */
  // Un joueur offert (un pack) se montre à l'édition tirée, celle qu'on signerait (`opts.rar`, `opts.num`).
  const rarete = opts.rar || rareteJoueur(p);
  const serie = serieDe(p.s);
  const joue = traitsAEdition(p, opts.rar);
  const roles = p.p === 'G' ? '' : barresProfils(p);
  // Son édition, en toutes lettres (oct. 2026 : plus de diamants), puis ce qu'elle et ses autres traits jouent.
  const saCarte = `<div class="cj-sa-carte"><span class="cj-sa-rarete" title="${esc(sensRarete(rarete))}">Édition ${numeroEdition(rarete)} · ${esc(NOM_VARIANTE[rarete] || 'Base')}</span>${joue.length
    ? joue.map(t => (t.nom === NOM_VARIANTE[rarete] ? `<span class="cj-sa-trait">${esc(t.mot)}</span>` : `<span class="cj-sa-trait"><b>${t.ico} ${esc(t.nom)}</b> — ${esc(t.mot)}</span>`)).join('')
    : ''}</div>`;
  // La vraie saison, sur la carte : six nombres, comme au dos d'une vraie carte… mais au recto, où on les cherche.
  // Le nombre en évidence est son chiffre clé (`chiffreCle`) : les punitions d'un bagarreur, les mises en échec d'un checker.
  const cle = chiffreCle(p);
  /*
   * SES SAISONS AU VERSO, COMME AU DOS D'UNE VIEILLE CARTE (JP, oct. : *stats on back* — le verso seulement, le recto
   * reste la photo) : une rangée par saison — la vraie, puis celle qu'il joue chez toi quand elle existe —, mêmes
   * colonnes, son chiffre clé à l'encre de la série ; dessous, le reste de sa vraie saison, puis ses badges (« Ce qu'il sait faire »).
   */
  const G_ = p.p === 'G';
  const sixieme = cle.u === 'MÉ/M' || cle.u === 'TB/M' ? cle.u : '+/M';
  const tetes = G_ ? ['PJ', 'V', 'D', 'BL', '%ARR', 'MBA'] : ['PJ', 'B', 'A', 'PTS', sixieme, 'PUN'];
  const vraie = G_
    ? [st.gp, st.w, st.l, st.so, p.sv != null ? pct3(Number(p.sv)) : '—', p.ga != null ? String(p.ga).replace('.', ',') : '—']
    : [st.gp, st.g, st.a, st.pt, sixieme === '+/M' ? pmStr : cle.v, p.pim ?? '—'];
  const chezToi = !sim ? null : G_
    ? [sim.GP || 0, sim.W || 0, sim.L || 0, sim.SO || 0, sim.SA ? pct3(sim.SV / sim.SA) : '—', ((sim.GA || 0) / Math.max(1, sim.GP || 1)).toFixed(2).replace('.', ',')]
    : [sim.GP || 0, sim.G || 0, sim.A || 0, sim.PTS || 0, sixieme === '+/M' ? pmMatch(sim.PM || 0, sim.GP || 0) : '—', sim.PIM || 0];
  const enOr = G_ ? 1 : tetes.indexOf(cle.u);
  const td = (v, i) => `<td${i === enOr ? ' class="hl"' : ''}${motDuSigle(tetes[i])}>${v}</td>`;
  const statsCarte = `<div class="cjv-table-wrap"><table class="cjv-table cjv-saisons"><thead><tr><th scope="col">Saison</th>${tetes.map((t, i) => teteSigle(t, i === enOr ? ' class="hl"' : '')).join('')}</tr></thead><tbody>
    <tr><th scope="row">${esc([p.s, p.t].filter(Boolean).join(' '))}</th>${vraie.map(td).join('')}</tr>
    ${chezToi ? `<tr><th scope="row">${esc(opts.team ? teamLabel(opts.team) : opts.sim === 'series' ? 'Séries' : 'Chez toi')}</th>${chezToi.map(td).join('')}</tr>` : ''}
  </tbody></table></div>${reste.length ? `<div class="cjv-table-wrap"><table class="cjv-table"><thead><tr>${reste.map(([k]) => teteSigle(k)).join('')}</tr></thead><tbody><tr>${reste.map(([k, v]) => `<td${motDuSigle(k)}>${v}</td>`).join('')}</tr></tbody></table></div>` : ''}`;
  const etiquettes = `${traitTags(p, true)}${surTable() && !apres ? '' : identiteTag(p, true) + zoneTag(p) + coachTag(p)}${realTag(p)}`;
  const milieuVerso = `${statsCarte}
    ${roles ? `<div class="fc-sec">Ce qu'il sait faire</div><div class="fiche-profils">${roles}</div>` : ''}
    ${etiquettes.trim() ? `<div class="tags fc-tags">${etiquettes}</div>` : ''}
    ${saCarte}
    ${sectionMods(p)}`;
  const verso = versoDeCarte(p, rarete, milieuVerso, serie, opts.num);
  const liens = `<div class="ext-links">
          <a class="ext-link" href="${nhlUrl}" target="_blank" rel="noopener">Fiche LNH ${ico('i-ext')}</a>
          <a class="ext-link" href="${hdbUrl}" target="_blank" rel="noopener">HockeyDB ${ico('i-ext')}</a>
          ${teamSeasonUrl(p.t, p.s) ? `<a class="ext-link" href="${teamSeasonUrl(p.t, p.s)}" target="_blank" rel="noopener" title="La saison ${esc(p.s)} de son équipe sur Hockey-Reference">La saison du club ${ico('i-ext')}</a>` : ''}
        </div>`;
  const signer = apres || apercu ? '' : `<button class="btn go${risky ? ' risque' : ''}" id="modalSignBtn" ${already || !slot || over ? 'disabled' : ''}>${label}</button>`;
  body.innerHTML = `
    <div class="pcard-full" style="${varsEquipe(p)}">
      <div class="fiche-carte">
        <div class="fc-faces">
          <div class="fc-face fc-recto ${photoCouchee(p) ? '' : `cs-${serie} `}tc-${rarete}">
            ${cartonDe(p, { nomClasse: 'pcard-full-name', rar: opts.rar, num: opts.num, debout: true })}
          </div>
          ${verso}
        </div>
        <div class="fc-plaque">
          ${G.statsProrata ? '<div class="fc-legende">Prorata 82 matchs, ajusté à l\'époque</div>' : ''}
          <div class="fc-pied">
            <span class="fc-salaire"><b>${opts.salaire ? opts.salaire[0] : st.salaryMain}</b><small>${opts.salaire ? opts.salaire[1] : [st.salarySub, G.salaryMode === 'ERA' ? '' : `${p.s} : ${money(st.eraSal)}`].filter(Boolean).join(' · ')}</small></span>
            ${cotes ? barresCotes(cotes) : ''}
            <button type="button" class="cj-retourner fc-tourner" aria-label="Retourner la carte">↻ Verso</button>
            <button type="button" class="cj-retourner fc-reduire">Réduire</button>
          </div>
        </div>
      </div>
      <div class="modal-body">${corps}${liens}</div>
      ${signer ? `<div class="pcard-full-foot">${signer}</div>` : ''}
    </div>`;

  // La tête de la fenêtre (Jalon U) : la même que partout, son nom et sa saison, le ✕.
  $('ficheTitre').textContent = p.n || 'Fiche du joueur';
  $('ficheSous').textContent = [p.s, p.t].filter(Boolean).join(' · ');

  const btn = $('modalSignBtn');
  if (btn) {
    btn.onclick = () => {
      // Deux touchers pour une signature qui bloque la fin : le premier dit ce qu'il restera, le second signe.
      if (btn.classList.contains('risque') && btn.dataset.confirme !== '1') {
        btn.dataset.confirme = '1';
        btn.textContent = `Confirmer ? ${money(capLeft() - p.$)} pour ${slotsLeft() - 1} case${slotsLeft() - 1 > 1 ? 's' : ''}`;
        return;
      }
      closeModal('hockeyCardModal');
      signPlayer(p);
    };
  }
  const carte = body.querySelector('.fiche-carte');
  brancherRetournement(carte);
  modal.classList.toggle('au-dessus', apercu || !!opts.auDessus);
  ouvrirModale(modal);
  brancherVoisins(modal, carte, opts.voisins);
}
/*
 * D'UN JOUEUR À L'AUTRE SANS FERMER (JP, 2 janv. 2027 : *pouvoir swipe entre les joueurs*). `voisins` : { rang, total, avant,
 * apres } où `avant` et `apres` sont { nom, ouvrir }. Deux flèches à la tête de la fiche, que le doigt balaie (js/glisser.js).
 * La fiche d'après garde la face et la taille qu'on lisait, pour comparer deux dos.
 */
function brancherVoisins(modal, carte, voisins) {
  if (voisins) $('ficheSous').textContent += ` · ${voisins.rang} de ${voisins.total}`;
  for (const b of modal.querySelectorAll('.fiche-voisin')) {
    const sens = Number(b.dataset.voisin), v = voisins && (sens < 0 ? voisins.avant : voisins.apres);
    b.hidden = !v;
    if (!v) continue;
    b.dataset.nom = v.nom;
    b.setAttribute('aria-label', `${sens < 0 ? 'Joueur précédent' : 'Joueur suivant'} : ${v.nom}`);
    b.onclick = () => {
      const grande = carte.classList.contains('grande'), verso = carte.classList.contains('au-verso');
      v.ouvrir();
      const neuve = $('hockeyCardBody').querySelector('.fiche-carte');
      neuve.classList.toggle('grande', grande);
      if (verso) montrerFace(neuve, true);
      b.focus({ preventScroll: true });
      $('hockeyCardBody').scrollTop = 0;
      glisserDedans(neuve.parentElement, sens);
    };
  }
}

/*
 * RETOURNER LA CARTE. Toucher la carte (ailleurs que sur un lien) ou « ↻ » la
 * fait tourner d'un quart, change de face sur la tranche — là où elle est
 * invisible — et finit son tour. Un faux 3D (`rotateY` sur la carte elle-même,
 * sans `preserve-3d`) : la carte porte `isolation` et `overflow`, qui aplatissent
 * les enfants, et deux faces superposées en vrai 3D demanderaient de les
 * enlever. Sous `prefers-reduced-motion`, la face change sans tourner.
 *
 * « ↻ RECTO NE MARCHAIT PAS » (S78, JP : *Sur une carte, bouton recto marche
 * pas*). Le tour se chaînait sur `animationend`, et la seconde moitié
 * (`tourne-2`) prenait sa courbe dans `var(--ressort)` — une propriété posée
 * sur les cartes, PAS sur `.fiche-carte` : la déclaration `animation` devenait
 * invalide, aucune animation ne partait, aucun `animationend` n'arrivait, et
 * la carte restait « en cours » pour toujours — le premier tour passait, plus
 * rien ensuite. Le tour se règle maintenant à la MINUTERIE (les deux durées
 * sont connues) : une animation absente, coupée ou refusée par la feuille ne
 * peut plus bloquer la carte ; et la courbe est écrite en toutes lettres.
 */
const TOUR_1 = 200, TOUR_2 = 340;
/* Une face ou l'autre. Les deux restent dans la case (`visibility`, pas `hidden`) ; « ↻ », sous la carte, dit l'autre face. */
function montrerFace(carte, auVerso) {
  const recto = carte.querySelector('.fc-recto'), dos = carte.querySelector('.fc-verso'), bouton = carte.querySelector('.fc-tourner');
  if (!recto || !dos) return;
  carte.classList.toggle('au-verso', auVerso);
  recto.classList.toggle('fc-cachee', auVerso);
  dos.classList.toggle('fc-cachee', !auVerso);
  recto.setAttribute('aria-hidden', String(auVerso));
  dos.setAttribute('aria-hidden', String(!auVerso));
  if (bouton) { bouton.textContent = auVerso ? '↻ Recto' : '↻ Verso'; bouton.setAttribute('aria-label', auVerso ? 'Revenir au recto' : 'Retourner la carte'); }
  if (auVerso) serrerVerso(dos);
}
/*
 * LE DOS TIENT DANS SA CARTE (oct. 2026, JP : *améliorer un peu les arrières de cartes pour que ça fitte plus*). Le dos
 * a la taille du recto, 5:7 ; ce qu'il porte varie (une Holo, une carte qui joue, ses saisons de run). Trop plein, il
 * descend ses tailles d'un cran, puis d'un autre (`serre-1`, `serre-2`, style.css) ; au-delà, il défile.
 */
function serrerVerso(dos) {
  const panneau = dos.querySelector('.cjv-panneau') || dos;
  dos.classList.remove('serre-1', 'serre-2');
  for (const k of ['serre-1', 'serre-2']) {
    if (panneau.scrollHeight <= panneau.clientHeight + 1) return;
    dos.classList.remove('serre-1');
    dos.classList.add(k);
  }
}   // les deux moitiés du tour, en ms (style.css, `cj-tourne-1/2`)
/*
 * AU TÉLÉPHONE, LA CARTE COMMENCE PETITE (JP, 30 déc. 2026, sur maquette) : à côté de son salaire et de ses cotes. La toucher
 * l'agrandit ; « Verso » l'agrandit et la retourne (un dos ne se lit pas à 176 px) ; « Réduire » la ramène, sur son recto.
 */
const TELEPHONE = matchMedia('(max-width: 679.98px), (orientation: landscape) and (max-height: 500px)');
function brancherRetournement(carte) {
  if (!carte) return;
  carte.addEventListener('dos-imprime', ev => {
    if (carte.classList.contains('au-verso')) serrerVerso(ev.target);
  });
  if (!carte.querySelector('.fc-recto') || !carte.querySelector('.fc-verso')) return;
  let enCours = false;
  const changer = () => montrerFace(carte, !carte.classList.contains('au-verso'));
  const retourner = () => {
    if (enCours) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { changer(); return; }
    enCours = true;
    carte.classList.add('tourne-1');
    setTimeout(() => {
      carte.classList.remove('tourne-1');
      changer();
      carte.classList.add('tourne-2');
      setTimeout(() => { carte.classList.remove('tourne-2'); enCours = false; }, TOUR_2);
    }, TOUR_1);
  };
  // Toucher la carte, l'une ou l'autre face, ou « ↻ » : elle tourne ; petite, elle grandit d'abord.
  carte.addEventListener('click', ev => {
    if (ev.target.closest('a, details, summary') || (ev.target.closest('button') && !ev.target.closest('.cj-retourner'))) return;
    // Un sigle du verso, ou son chiffre, se touche pour son mot (« Un mot se touche », js/game.js) : la carte ne tourne pas sous le doigt.
    if (ev.target.closest('.cjv-table [title]')) return;
    if (!ev.target.closest('.fc-face, .cj-retourner')) return;
    if (ev.target.closest('.fc-reduire')) {
      if (enCours) return;
      carte.classList.remove('grande');
      montrerFace(carte, false);
      carte.querySelector('.fc-tourner').focus({ preventScroll: true });
      return;
    }
    if (TELEPHONE.matches && !carte.classList.contains('grande')) {
      carte.classList.add('grande');
      carte.closest('#hockeyCardBody').scrollTop = 0;
      if (ev.target.closest('.fc-face')) return;
      montrerFace(carte, true);
      return;
    }
    retourner();
  });
}

/* Le poste en mots, pour le dos d'une carte. */
const POSTE_MOT = { AG: 'Ailier gauche', AD: 'Ailier droit', C: 'Centre', DG: 'Défenseur gauche', DD: 'Défenseur droit', G: 'Gardien', F: 'Attaquant' };
/*
 * LE VERSO NE DIT QUE CE QUE LE RECTO NE DIT PAS (S78). JP : *jamais dédoubler
 * information dans l'interface*. Le verso de S77 portait le tableau de la
 * saison — que les tuiles « Statistiques » de la fiche répétaient juste
 * dessous — et une notice faite de ce que les étiquettes du recto disaient
 * déjà (le trophée, la réputation, l'échange, le salaire publié), plus sa
 * traduction anglaise. Chaque fait a maintenant UNE place :
 *   — au recto et dans la fiche, ce qui DÉCIDE : la production (les tuiles),
 *     les traits, les mesures, la zone, le salaire, ce que la carte joue ;
 *   — au verso, ce qui dit QUI il est : son nom et son
 *     poste en toutes lettres, la taille, le poids, la naissance et l'âge (qui
 *     ont quitté les étiquettes du recto), l'échange de la saison, et le
 *     tirage d'une légendaire (qui a quitté sa photo : « 71/99 » s'y lisait
 *     comme une cote).
 */
/*
 * SA LIGUE EN UNE LIGNE (1.0), comme la bio d'un vrai verso : son rang dans sa
 * vraie saison — aux points parmi les patineurs, au % d'arrêts parmi les
 * gardiens de 25 matchs et plus. Le recto dit ses nombres ; le verso, ce
 * qu'ils valaient dans la ligue. Rien au-delà du 30e (du 10e gardien).
 */
function rangDansLaLigue(p) {
  const e = G.shards.get(p.s);
  if (!e) return '';
  if (p.p === 'G') {
    if (p.sv == null || matchsPleins(p) < 25) return '';
    const r = 1 + e.players.filter(x => x.p === 'G' && matchsPleins(x) >= 25 && x.sv != null && Number(x.sv) > Number(p.sv)).length;
    return r <= 10 ? `${ord(r)} % d'arrêts de la ligue en ${p.s}, parmi les gardiens de ${p.ge ? 'la rotation' : '25 matchs et plus'}.` : '';
  }
  const r = 1 + e.players.filter(x => x.p !== 'G' && pts(x) > pts(p)).length;
  return r <= 30 ? `${ord(r)} pointeur de la ligue en ${p.s}.` : '';
}
/*
 * LA MISE EN PAGE DU DOS SUIT SON ÉPOQUE (oct. 2026, JP : *changer aussi le layout selon les époques*). Le même contenu,
 * rangé comme les dos de sa décennie : le vintage des années 70, la grille des années 80, la bande des années 90, les
 * tuiles des années 2000, l'épuré d'après (style.css, « LES DOS PAR ÉPOQUE »).
 */
const dosDeLEpoque = saison => {
  const an = Number(String(saison || '').slice(0, 4)) || 2010;
  return `dos-${String(Math.min(2010, Math.max(1970, an - an % 10))).slice(2)}`;
};
/*
 * LES ANECDOTES (V25 C1) : les faits vrais que les avant-matchs du gros match racontaient (`AVANT_GROS`, parti) vont au verso
 * de la carte du joueur qui les a vécus — Messier 1994 chez Messier, pas chez un club de 1975. Par identifiant de la LNH ;
 * `s`, la saison de la carte qui le porte (sans elle, toutes ses cartes).
 */
const ANECDOTES = {
  8449573: [{ s: '1993-94', texte: 'Mai 1994 : il garantit une victoire au 6e match contre les Devils, puis marque trois buts en troisième.' }],
  8451033: [{ texte: 'Il parlait à ses poteaux pendant les matchs ; il disait qu\'ils étaient ses amis.' },
    { s: '1995-96', texte: 'À Jeremy Roenick, en séries : « Je ne l\'entends pas, j\'ai mes deux bagues de la Coupe dans les oreilles. »' }],
  8450978: [{ s: '1995-96', texte: 'En séries, il dit que Patrick Roy n\'arrêterait pas une échappée ; Roy répond qu\'il ne l\'entend pas, ses bagues dans les oreilles.' }],
  8449545: [{ s: '1995-96', texte: 'Il tue un rat d\'un coup de bâton dans le vestiaire, marque deux buts — le « rat trick » — et les partisans en lancent des centaines en plastique.' }],
};
const anecdotesDe = p => (ANECDOTES[p.id] || []).filter(a => !a.s || a.s === p.s).map(a => a.texte);
function versoDeCarte(p, rarete, milieu, serie, num = null) {
  const prim = positionLabel(p).split(' / ')[0];
  const vit = [];
  if (p.hgt) vit.push(['Taille', `${Math.floor(p.hgt / 12)}′${p.hgt % 12}″`]);
  if (p.wgt) vit.push(['Poids', `${p.wgt} lb`]);
  if (p.bd) { const [a, m, j] = String(p.bd).split('-').map(Number); if (a && m && j) vit.push(['Naissance', `${String(j).padStart(2, '0')}-${String(m).padStart(2, '0')}-${a}`]); }
  const age = ageAtSeason(p.bd, p.s);
  if (age) vit.push(['Âge', `${age} ans`]);
  const faits = [rangDansLaLigue(p), ...anecdotesDe(p)].filter(Boolean);
  if (p.x) faits.push('Échangé en cours de saison : deux chandails cette année-là.');
  // Le tirage d'une Holo se lit au pied, à droite, comme le numéro estampé d'une vraie carte numérotée.
  const tirage = rarete === 'legendaire' ? tirageLimite(getPlayerKey(p), num || (G.variantes.numeros || {})[getPlayerKey(p)] || '/99') : '';
  /*
   * LE PIED D'UN VRAI VERSO (S80) : la ligne légale de l'imprimeur, en petits
   * caractères — « © 1985 O-Pee-Chee » disait l'année de la série sans la
   * nommer. Ici : l'année où la série sort (le début de la saison), la marque,
   * le nombre de cartes. Rien que le recto dise déjà en toutes lettres.
   */
  const anneeSerie = String(p.s || '').slice(0, 4);
  /*
   * LE CRÉDIT DE LA PHOTO (oct. 2026, JP : *un mini lien qui crédite l'auteur dans l'app*). Une photo libre (Commons,
   * Flickr) se crédite comme sa licence le demande : l'auteur, la licence, un lien vers l'œuvre — au dos, où une vraie
   * carte imprime le sien. Une photo de la LNH n'en porte pas.
   */
  const credit = photoAction(p) && creditPhoto(p.id, p.s, p.t);
  // Une carte couchée (`photoCouchee`) a un dos couché, de sa série : le texte en deux colonnes sur sa coque.
  const couchee = !!photoCouchee(p);
  return `<div class="fc-face fc-verso cj-verso cs-${serie} ${couchee ? 'couchee' : SERIES[serie].dos || ''} tc-${rarete} ${dosDeLEpoque(p.s)} fc-cachee" aria-hidden="true">
    ${dosDeCarton(serie, rarete, couchee, imprimeDe(p))}
    <div class="cjv-panneau">
    <div class="cjv-tete"><span class="cjv-nom">${esc(p.n)}</span><span class="cjv-pos">${esc(POSTE_MOT[prim] || 'Joueur')}</span><span class="cjv-logo">${getTeamLogoHtml(p.t, 22, p)}</span></div>
    ${vit.length ? `<div class="cjv-table-wrap"><table class="cjv-table"><thead><tr>${vit.map(([k]) => `<th scope="col">${k}</th>`).join('')}</tr></thead><tbody><tr>${vit.map(([, v]) => `<td>${esc(v)}</td>`).join('')}</tr></tbody></table></div>` : ''}
    ${milieu}
    ${faits.map(f => `<p class="cjv-bio">${esc(f)}</p>`).join('')}
    <div class="fc-filigrane" aria-hidden="true">${getTeamLogoHtml(p.t, 120, p)}</div>
    ${credit ? `<a class="cjv-credit" href="${esc(credit.url)}" target="_blank" rel="noopener">Photo : ${esc(credit.auteur)} · ${esc(credit.licence)}</a>` : ''}
    <div class="cjv-pied"><span class="cjv-legal">© ${anneeSerie} Cap 82-0 · ${TAILLE_SERIE} cartes</span>${tirage ? `<span class="cjv-tirage" title="Tirage limité">Tirage ${tirage}</span>` : ''}</div>
    </div>
  </div>`;
}

/*
 * L'ALIGNEMENT COMPLET D'UNE ÉQUIPE, ET SA SAISON. Ce que la ligue a joué
 * se vérifie ici, équipe par équipe : les 23 fiches simulées (patineurs par
 * points, gardiens à part), puis les 82 résultats dans l'ordre du calendrier.
 * En mode séries, ce sont les statistiques et les matchs des séries.
 */
function showTeamModal(t, mode = 'saison') {
  const joueurs = SLOTS.map(s => t.roster[s.i]).filter(Boolean);
  const pat = joueurs.filter(p => p.p !== 'G').map(p => [p, statsSim(p, mode)]).filter(([, S]) => S)
    .sort((a, b) => (b[1].PTS || 0) - (a[1].PTS || 0) || (b[1].G || 0) - (a[1].G || 0));
  const gar = joueurs.filter(p => p.p === 'G').map(p => [p, statsSim(p, mode)]).filter(([, S]) => S)
    .sort((a, b) => (b[1].GP || 0) - (a[1].GP || 0));
  const ligneP = ([p, S]) => `<tr>
    <td class="left"><div class="team-cell">${lienJoueur(p, t, mode, `<span>${esc(p.n)}</span>`)}</div></td>
    <td class="sub-cell">${esc(positionLabel(p).split(' / ')[0])}</td>
    <td class="stat">${S.GP || 0}</td><td class="stat">${S.G || 0}</td><td class="stat">${S.A || 0}</td>
    <td class="stat heros">${S.PTS || 0}</td><td class="stat">${pmMatch(S.PM || 0, S.GP || 0)}</td><td class="stat">${S.PIM || 0}</td>
    <td class="stat">${S.SH || 0}</td><td class="stat">${S.PPG || 0}</td></tr>`;
  const ligneG = ([p, S]) => `<tr>
    <td class="left"><div class="team-cell">${lienJoueur(p, t, mode, `<span>${esc(p.n)}</span>`)}</div></td>
    <td class="sub-cell">G</td>
    <td class="stat">${S.GP || 0}</td><td class="stat heros">${S.W || 0}</td><td class="stat">${S.L || 0}</td><td class="stat">${S.OTL || 0}</td>
    <td class="stat">${((S.GA || 0) / Math.max(1, S.GP || 1)).toFixed(2).replace('.', ',')}</td><td class="stat">${S.SA ? pct3(S.SV / S.SA) : '—'}</td>
    <td class="stat">${S.SO || 0}</td></tr>`;

  const journal = mode === 'series' ? (t.poJournal || []) : (t.journal || []);
  // Chaque match de la liste ouvre son sommaire, quand sa feuille existe.
  const resultats = journal.map(m => { const cle = cleDeSommaire(m.feuille); return `<tr class="${m.win ? 'gagne' : 'perdu'}${cle ? ' ouvrable' : ''}"${cle ? ` data-sommaire="${esc(cle)}" title="Sommaire du match"` : ''}>
    <td class="sub-cell">${m.n}</td>
    <td class="left"><div class="team-cell">${getTeamLogoHtml(m.adv.tag, 14, m.adv)}${lienEquipe(m.adv, mode, `<span>${esc(teamLabel(m.adv))}</span>`)}</div></td>
    <td class="stat ${m.win ? 'v' : 'd'}">${m.win ? 'V' : m.ot ? 'DP' : 'D'}</td>
    <td class="stat">${m.gf}-${m.ga}${m.ot ? ' <small>P</small>' : ''}</td>
    <td class="sub-cell">${m.gardien ? esc(m.gardien.n) : ''}</td></tr>`; }).join('');

  const bilan = mode === 'series' && t.po ? t.po : t;
  /*
   * LE LIEN EXTERNE, comme sur la fiche d'un joueur : la vraie saison du
   * club chez Hockey-Reference (`teamSeasonUrl`, adresse vérifiée sur les 44
   * codes). Ta propre formation n'en a pas — les NHL Stars n'ont pas de
   * saison 1976-77 à consulter.
   */
  const urlClub = t.isPlayer ? null : teamSeasonUrl(t.tag, t.season);
  $('gameModalTitle').innerHTML = `${getTeamLogoHtml(t.tag, 20, t)} ${esc(teamLabel(t))} <span class="som-ot">${mode === 'series' ? 'séries' : `${bilan.W}-${bilan.L}-${bilan.OTL} · ${bilan.PTS} pts`}</span>`
    + (urlClub ? ` <a class="modal-lien" href="${esc(urlClub)}" target="_blank" rel="noopener" title="La saison du club sur Hockey-Reference">${ico('i-ext')}</a>` : '');
  $('gameModalBody').innerHTML = `
    <div class="section-label">${mode === 'series' ? 'Statistiques des séries' : 'Alignement et statistiques de la saison'}</div>
    <div class="table-wrap haute"><table class="data">
      <thead><tr><th class="left">Joueur</th><th>Pos</th><th>PJ</th><th>B</th><th>A</th><th class="heros">PTS</th><th>+/M</th><th>PUN</th><th>L</th><th>BAN</th></tr></thead>
      <tbody>${pat.map(ligneP).join('') || '<tr><td colspan="10">Aucun patineur.</td></tr>'}</tbody>
    </table></div>
    <div class="table-wrap" style="margin-top:8px"><table class="data">
      <thead><tr><th class="left">Gardien</th><th>Pos</th><th>PJ</th><th class="heros">V</th><th>D</th><th>DP</th><th>MBA</th><th>%ARR</th><th>BL</th></tr></thead>
      <tbody>${gar.map(ligneG).join('') || '<tr><td colspan="9">Aucun gardien.</td></tr>'}</tbody>
    </table></div>
    <div class="section-label" style="margin-top:14px">${mode === 'series' ? 'Les matchs des séries' : `Les ${journal.length} matchs de la saison`}</div>
    <div class="table-wrap haute"><table class="data calendrier-equipe">
      <thead><tr><th>#</th><th class="left">Adversaire</th><th>R</th><th>Pointage</th><th class="left">Gardien</th></tr></thead>
      <tbody>${resultats || '<tr><td colspan="5">Aucun match.</td></tr>'}</tbody>
    </table></div>
    <div class="section-label" id="eqVraieTitre">Sa vraie saison ${esc(t.season || '')} · reconstituée</div>
    <div class="stat-grid" id="eqVraie"><div class="dash-note eq-vraie-attente">On reconstitue la vraie saison…</div></div>`;
  /*
   * LA VRAIE SAISON ARRIVE EN ASYNCHRONE, comme dans l'onglet « La ligue » :
   * elle sort du shard du club, pas de la ligue en cours. Ce qui est
   * RECONSTITUÉ est dit comme tel — un shard porte des joueurs et pas un
   * classement, donc la fiche V-D vient des gardiens et le troisième nombre
   * est ce qui reste.
   *
   * UNE CASE ABSENTE SE TAIT (la règle de `grilleSim`, S60) : un club dont
   * un gardien a été échangé n'a pas de nuls déductibles, et quatre clubs
   * sur 1396 n'ont aucun gardien à eux. `motDeClub` dit alors pourquoi,
   * plutôt que de laisser un zéro l'affirmer.
   */
  if (t.isPlayer || !t.season) { $('eqVraie')?.remove(); $('eqVraieTitre')?.remove(); }
  else ficheReelleDe(t).then(f => {
    const h = $('eqVraie');
    if (!h) return;
    if (!f) { h.innerHTML = '<div class="dash-note eq-vraie-attente">Sa vraie saison n\'a pas pu être lue.</div>'; return; }
    const mot = motDeClub(f);
    h.innerHTML = cellStat('PJ', f.mj)
      + (f.V == null ? '' : cellStat('V', f.V, true) + cellStat('D', f.D))
      + (f.N == null ? '' : cellStat('N', f.N))
      + cellStat('BP', f.BP) + (f.BC == null ? '' : cellStat('BC', f.BC))
      + (mot ? `<div class="dash-note eq-vraie-mot">${esc(mot)}</div>` : '');
  });
  openModal('gameModal');
}

