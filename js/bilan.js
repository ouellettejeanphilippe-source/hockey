/**
 * Le bilan de saison — les onglets, les palmarès, le calendrier, les séries
 * et leurs sommaires. C'est la moitié « après le match » de l'interface, à
 * part du contrôleur, comme `js/direct.js` (le direct) et `js/recit.js` (les
 * mots) le sont déjà.
 *
 * Ce module ne tient aucun état de partie : ce qu'il lui faut du contrôleur
 * (l'état `G`, les outils d'affichage, les liens vers les fiches, les deux
 * actions « Nouvelle partie » et « Rejouer ») lui est branché une fois, au
 * démarrage, par `brancherBilan` — le même patron de contexte que le direct.
 */

import { SLOTS, getPlayerKey, creerSeries, jouerMatchSeries, jouerSeriesVues, tirsTotal, periodeDe, compterFeuilles, SITUATIONS } from './sim.js';
import { passifsDesButs, motDuPassif } from './passifs.js';
import { causesDuMatch, causeDuBut, causesDeSaison } from './causes.js';
import { glaceDuMatchHtml } from './glace.js';
import { recitDeBut, recitDeSerie, tempsRestant, NOM_PERIODE, conseilDuBilan, ceQuiADecide, filsDeSaison, FIL_MARQUANT, motDeBlessure } from './recit.js';
import { apresMatch } from './apres-match.js';
import { panelDe } from './panel-tv.js';
import { deck, liste, cartesDeSaison, cartesDeMatch, brancherEntractes } from './entracte.js';
import { matchsJoues, profilDuClub, profilDeLigue, buildDuSoir, buildVide, ecartsDuSoir, dire } from './profil-style.js';
import { getTeamBand, getTeamLogoHtml, teamSeasonUrl } from './logos.js';
import { nomDuClub, courtDuClub } from './club.js';
import { uniteNom } from './repechage.js';
import { ouvrirSeries, saisonDesFeuilles } from './saison.js';
import { hubActif } from './coquille.js';
import { sensRarete } from './cartes.js';
import { cleDEquipe, premiereSaison, estRejouee, entreeDeLaSaison } from './palmares.js';
import { animerComptes } from './mouvement.js';
// La fiche RECONSTITUÉE d'un club : la même méthode que l'écran des équipes
// et que `check_ratings.mjs`. Une seule définition, un seul propriétaire.
import { ficheDeClub, tauxDeClub } from './equipes.js';
import { cap, ord, ordF, pct3, pmMatch, signe, mouvementReduit, pythagore, varsEquipe, estD, pluriel, nomCourt, phraseDeClubs } from './util.js';

/* Ce que le contrôleur branche au démarrage (voir `brancherBilan`). */
let $, G, TEAMFULL, capMax, capUsed, esc, formatName, headshotHtml, ico, lienEquipe, lienJoueur, porteeRevele, money, openModal, ouvrirNouvellePartie, picked, rejouerSaison, renderMain, saveLeaderboard, majLeaderboard, lireSeriesHistorique, lireHistorique, saveGame, montrerPage, statsSim, toast, getShard;

export function brancherBilan(c) {
  ({ $, G, TEAMFULL, capMax, capUsed, esc, formatName, headshotHtml, ico, lienEquipe, lienJoueur, porteeRevele, money, openModal, ouvrirNouvellePartie, picked, rejouerSaison, renderMain, saveLeaderboard, majLeaderboard, lireSeriesHistorique, lireHistorique, saveGame, montrerPage, statsSim, toast, getShard } = c);
}

/* =====================================================================
   Résultat — noms d'équipe, statistiques de ligue, sommaires de match
   ===================================================================== */

/**
 * Le nom court pour un récit : « Bruins 1970-71 ». Le nom complet porte la
 * ville, ce qui donne « Bruins de Boston 1997-98 s'en tire contre Bruins de
 * Boston 1990-91 » — vrai, mais illisible.
 */
export function teamShort(t) {
  if (!t) return '—';
  if (t.isPlayer) return nomDuClub();
  const full = TEAMFULL[t.tag] || t.tag;
  const nom = full.split(/ (?:de |des |du |d')/)[0];
  return t.season ? `${nom} ${t.season}` : nom;
}

/** « Bruins de Boston 1970-71 » plutôt que « BOS 1970-71 ». */
export function teamLabel(t) {
  if (!t) return '—';
  if (t.isPlayer) return t.name;
  const full = TEAMFULL[t.tag] || t.tag;
  return t.season ? `${full} ${t.season}` : full;
}

/**
 * Le nom d'une équipe historique, cliquable vers SA saison sur
 * Hockey-Reference (`teamSeasonUrl`, js/logos.js) : une adresse par
 * équipe-saison, pas la page de la ligue où il fallait ensuite la chercher.
 */
function teamCell(t, taille = 15, texte = teamLabel(t)) {
  const label = esc(texte);
  const url = t.isPlayer ? null : teamSeasonUrl(t.tag, t.season);
  const nom = url
    ? `<a class="team-link" href="${url}" target="_blank" rel="noopener" title="La saison ${esc(t.season)} de cette équipe sur Hockey-Reference">${label}</a>`
    : `<span>${label}</span>`;
  return `<div class="team-cell">${getTeamLogoHtml(t.tag, taille, t)}${nom}</div>`;
}

/**
 * Les meneurs de la ligue, toutes équipes confondues. Le classement seul ne
 * dit pas qui a marqué : après 1 312 matchs, c'est la première chose qu'on
 * veut lire.
 */
/**
 * TOUS LES JOUEURS, PAS DIX. Chaque palmarès range la ligue entière (ceux
 * qui ont joué) : après 1 312 matchs on veut pouvoir vérifier n'importe qui,
 * pas seulement le podium. Les gardiens des deux premiers palmarès exigent
 * un quart des matchs, comme la vraie ligue (25 départs sur 82).
 */
export function leagueStats(teams, mode = 'saison') {
  const patineurs = [], gardiens = [];
  for (const t of teams) {
    for (const s of SLOTS) {
      const p = t.roster[s.i];
      const S = p && statsSim(p, mode);
      if (!S || !S.GP) continue;
      (p.p === 'G' ? gardiens : patineurs).push({ p, t, S });
    }
  }
  const matchs = Math.max(1, ...teams.map(t => (mode === 'series' && t.po ? t.po.games : t.games) || 0));
  const seuilG = Math.max(1, Math.round(matchs * 25 / 82));
  const top = (list, cle) => list.slice().sort((a, b) => cle(b) - cle(a));
  return {
    points: top(patineurs, x => x.S.PTS * 1000 + x.S.G),
    buts: top(patineurs, x => x.S.G * 1000 + x.S.PTS),
    passes: top(patineurs, x => x.S.A * 1000 + x.S.PTS),
    plusmoins: top(patineurs.filter(x => x.S.GP >= Math.max(1, Math.round(matchs * 20 / 82))), x => x.S.PM / x.S.GP),
    avantage: top(patineurs, x => (x.S.PPG || 0) * 1000 + x.S.G),
    punitions: top(patineurs, x => (x.S.PIM || 0) * 1000 + x.S.PTS),
    arrets: top(gardiens.filter(x => x.S.GP >= seuilG), x => (x.S.SA ? x.S.SV / x.S.SA : 0)),
    moyenne: top(gardiens.filter(x => x.S.GP >= seuilG), x => -(x.S.GA / Math.max(1, x.S.GP))),
    victoires: top(gardiens, x => x.S.W * 1000 + x.S.SO),
  };
}

/*
 * LES TROPHÉES DE LA SAISON — et la règle qui décide lesquels existent.
 *
 * Le jeu jouait 82 matchs, couronnait un champion, et ne consacrait AUCUN
 * joueur : les neuf palmarès étaient là, personne ne les gagnait.
 *
 * ON NE DÉCERNE QUE CE QUE LES COLONNES DÉCIDENT, JAMAIS CE QU'UN VOTE
 * DÉCIDERAIT. C'est le miroir exact de la règle des traits (« un trait
 * n'existe que là où le sommaire est aveugle ») : ici, un trophée n'existe
 * que là où le sommaire tranche tout seul. L'Art Ross va au meilleur
 * pointeur et le Maurice-Richard au meilleur buteur — ce sont des comptes,
 * pas des scrutins, et ils portent donc leur vrai nom. Le Hart, le Norris,
 * le Selke et le Vezina sont des VOTES : le moteur n'a pas d'électeurs, donc
 * il ne les décerne pas. Les deux autres récompenses portent le nom de ce
 * qu'elles mesurent, sans emprunter celui d'un trophée voté.
 *
 * Le seuil de départs des gardiens est celui de `leagueStats` — 25 sur 82,
 * comme la vraie ligue, mis à l'échelle de la saison jouée.
 */
const TROPHEES = [
  { cle: 'points', nom: 'Trophée Art-Ross', quoi: 'meilleur pointeur',
    val: x => `${x.S.PTS} pts`, sous: x => `${x.S.G} B · ${x.S.A} A` },
  { cle: 'buts', nom: 'Trophée Maurice-Richard', quoi: 'meilleur buteur',
    val: x => pluriel(x.S.G, 'but'), sous: x => pluriel(x.S.SH || 0, 'lancer') },
  { cle: 'passes', nom: 'Meilleur passeur', quoi: 'le plus de passes',
    val: x => pluriel(x.S.A, 'passe'), sous: x => `${x.S.PTS} pts` },
  { cle: 'arrets', nom: 'Meilleur gardien', quoi: 'pourcentage d\'arrêts',
    val: x => (x.S.SA ? pct3(x.S.SV / x.S.SA) : '—'), sous: x => `${x.S.W} V · ${x.S.SO} BL` },
  { cle: 'plusmoins', nom: 'Meilleur différentiel', quoi: 'le plus haut +/- par match',
    val: x => pmMatch(x.S.PM, x.S.GP), sous: x => `${x.S.PTS} pts` },
];

/**
 * LA PREMIÈRE ÉQUIPE D'ÉTOILES, par la case où chacun a joué. On ne devine
 * pas une position « naturelle » : le rôle de la case dit à quel poste le
 * joueur a passé sa saison, ce qui est justement ce qu'une équipe d'étoiles
 * récompense. Les défenseurs se prennent les deux meilleurs des deux côtés,
 * comme dans la vraie ligue, et le gardien passe par le seuil de départs.
 */
function equipeEtoiles(teams) {
  const parRole = {}, defenseurs = [], gardiens = [];
  let matchs = 1;
  for (const t of teams) matchs = Math.max(matchs, t.games || 0);
  const seuilG = Math.max(1, Math.round(matchs * 25 / 82));
  for (const t of teams) {
    for (const s of SLOTS) {
      const p = t.roster[s.i];
      if (!p || s.scratch) continue;
      const S = statsSim(p, 'saison');
      if (!S || !S.GP) continue;
      const e = { p, t, S, role: s.role };
      if (s.group === 'G') { if (S.GP >= seuilG) gardiens.push(e); continue; }
      if (s.group === 'D') { defenseurs.push(e); continue; }
      if (!parRole[s.role] || S.PTS > parRole[s.role].S.PTS) parRole[s.role] = e;
    }
  }
  defenseurs.sort((a, b) => b.S.PTS - a.S.PTS);
  gardiens.sort((a, b) => (b.S.SA ? b.S.SV / b.S.SA : 0) - (a.S.SA ? a.S.SV / a.S.SA : 0));
  // Les deux meilleurs défenseurs quel que soit le CÔTÉ, comme la vraie ligue :
  // afficher « DG » deux fois ferait croire à un doublon plutôt qu'à une paire.
  const d1 = defenseurs[0] && { ...defenseurs[0], role: 'D' };
  const d2 = defenseurs[1] && { ...defenseurs[1], role: 'D' };
  const g = gardiens[0] && { ...gardiens[0], role: 'G' };
  return [parRole.AG, parRole.C, parRole.AD, d1, d2, g].filter(Boolean);
}

/* Les gagnants des trophées, ce que les colonnes décident : [{ d, x }] (V9, tranche 7 : le panthéon les garde). */
const gagnantsDesTrophees = stats => TROPHEES.map(d => {
  const x = (stats[d.cle] || [])[0];
  return x ? { d, x } : null;
}).filter(Boolean);
function tropheesHtml(stats, teams) {
  const gagnants = gagnantsDesTrophees(stats);
  if (!gagnants.length) return '';
  // Toute la tuile ouvre la fiche du gagnant : son visage, ce qu'il gagne, ce qui le décide.
  const visage = x => `<span class="tro-visage">${headshotHtml(x.p)}</span>`;
  const carte = ({ d, x }) => `<div class="tro-carte${x.t.isPlayer ? ' tien' : ''}">${lienJoueur(x.p, x.t, 'saison', `${visage(x)}
    <span class="tro-nom">${esc(d.nom)}</span>
    <span class="tro-joueur">${getTeamLogoHtml(x.t.tag, 16, x.t)}<b>${esc(x.p.n)}</b></span>
    <span class="tro-val">${esc(d.val(x))}</span>
    <span class="tro-sous">${esc(d.quoi)} · ${esc(d.sous(x))}</span>`)}</div>`;
  const etoiles = equipeEtoiles(teams);
  const etoile = x => `<div class="tro-etoile${x.t.isPlayer ? ' tien' : ''}">${lienJoueur(x.p, x.t, 'saison', `${visage(x)}
    <span class="tro-qui"><b>${esc(nomCourt(x.p.n))}</b><small>${esc(x.role)} · ${esc(x.t.isPlayer ? courtDuClub() : `${x.t.tag} ${(x.t.season || '').slice(2)}`)}</small><em>${x.p.p === 'G' ? (x.S.SA ? pct3(x.S.SV / x.S.SA) : '—') : `${x.S.PTS} pts`}</em></span>`)}</div>`;
  // Des PERSONNES : qui gagne deux trophées et entre à l'équipe d'étoiles ne compte qu'une fois.
  const miens = new Set([...gagnants.map(g => g.x), ...etoiles].filter(x => x.t.isPlayer).map(x => x.p)).size;
  return `<div class="result-section">
    <h3>${ico('i-cup')}Les trophées de la saison</h3>
    <div class="trophees">${gagnants.map(carte).join('')}</div>
    <h4 class="tro-titre">Première équipe d'étoiles</h4>
    <div class="tro-etoiles">${etoiles.map(etoile).join('')}</div>
    <p class="series-legende">${miens ? `<strong>${miens === 1 ? 'Un de tes joueurs y est' : `${miens} de tes joueurs y sont`}.</strong> ` : ''}Le Hart, le Norris, le Selke et le Vézina sont des votes : le moteur n'a pas d'électeurs.</p>
  </div>`;
}

/*
 * Les neuf palmarès, chacun avec ses colonnes. `heros` est l'indice de la
 * COLONNE QUI DONNE SON NOM AU PALMARÈS — les points chez les pointeurs, les
 * buts chez les buteurs. Elle est écrite ici plutôt que devinée à la dernière
 * colonne parce qu'elle n'y est pas toujours, et c'est la seule que le
 * téléphone garde : à 390 px un tableau de sept colonnes défilait
 * horizontalement, si bien qu'un palmarès des pointeurs s'ouvrait sans
 * montrer les points.
 */
const PALMARES = [
  { cle: 'points', titre: 'Pointeurs', cols: ['PJ', 'B', 'A', 'PTS'], heros: 3,
    vals: S => [S.GP, S.G, S.A, `<b>${S.PTS}</b>`] },
  { cle: 'buts', titre: 'Buteurs', cols: ['PJ', 'B', 'L', '%'], heros: 1,
    vals: S => [S.GP, `<b>${S.G}</b>`, S.SH || 0, S.SH ? (100 * S.G / S.SH).toFixed(1).replace('.', ',') : '—'] },
  { cle: 'passes', titre: 'Passeurs', cols: ['PJ', 'A', 'PTS'], heros: 1,
    vals: S => [S.GP, `<b>${S.A}</b>`, S.PTS] },
  { cle: 'plusmoins', titre: 'Différentiel', cols: ['PJ', 'PTS', '+/M'], heros: 2,
    vals: S => [S.GP, S.PTS, `<b>${pmMatch(S.PM, S.GP)}</b>`] },
  { cle: 'avantage', titre: 'Avantage numérique', cols: ['PJ', 'B', 'BAN'], heros: 2,
    vals: S => [S.GP, S.G, `<b>${S.PPG || 0}</b>`] },
  { cle: 'punitions', titre: 'Punitions', cols: ['PJ', 'PTS', 'PUN'], heros: 2,
    vals: S => [S.GP, S.PTS, `<b>${S.PIM || 0}</b>`] },
  { cle: 'moyenne', titre: 'Gardiens · MBA', cols: ['PJ', 'V', 'BL', 'MBA'], heros: 3,
    vals: S => [S.GP, S.W, S.SO, `<b>${(S.GA / Math.max(1, S.GP)).toFixed(2).replace('.', ',')}</b>`] },
  { cle: 'arrets', titre: 'Gardiens · %ARR', cols: ['PJ', 'ARR', 'TIRS', '%ARR'], heros: 3,
    vals: S => [S.GP, S.SV || 0, S.SA || 0, `<b>${S.SA ? pct3(S.SV / S.SA) : '—'}</b>`] },
  { cle: 'victoires', titre: 'Gardiens · victoires', cols: ['PJ', 'V', 'D', 'BL'], heros: 1,
    vals: S => [S.GP, `<b>${S.W}</b>`, S.L, S.SO] },
];

/*
 * Les tables se construisent À LA DEMANDE, onglet par onglet : neuf tables de
 * sept cents rangées d'un coup, c'est six mille lignes de DOM pour en lire
 * une. Le premier onglet est construit tout de suite, les autres au clic.
 */
function palmaresHtml(stats, mode = 'saison') {
  const id = `palm-${mode}`;
  const onglets = PALMARES.map((d, i) =>
    `<button class="stat-tab${i === 0 ? ' on' : ''}" data-stat="${d.cle}">${esc(d.titre)}</button>`).join('');
  const tables = PALMARES.map((d, i) =>
    `<div class="stat-table" data-stat="${d.cle}"${i === 0 ? '' : ' hidden'}>${i === 0 ? tablePalmares(d, stats, mode) : ''}</div>`).join('');
  return `<div class="palmares" data-mode="${mode}" id="${id}"><div class="stat-tabs" role="tablist">${onglets}</div>${tables}</div>`;
}
/*
 * TOUS LES JOUEURS, MAIS PAS D'UN COUP. Sept cents rangées figeaient un téléphone lent neuf secondes à l'ouverture
 * des Meneurs. Le tableau pose les premières, et la suite s'ajoute bien avant que le doigt y arrive.
 */
const RANGEES_A_LA_FOIS = 60;
const rangeesPalmares = (d, stats, mode, de) => stats[d.cle].slice(de, de + RANGEES_A_LA_FOIS).map((x, k) => `
    <tr class="${x.t.isPlayer ? 'you' : ''}">
      <td>${de + k + 1}</td>
      <td class="left"><div class="team-cell">${getTeamLogoHtml(x.t.tag, 14, x.t)}${lienJoueur(x.p, x.t, mode, `<span>${esc(x.p.n)}</span>`)}</div></td>
      <td class="sub-cell">${lienEquipe(x.t, mode, esc(x.t.isPlayer ? courtDuClub() : `${x.t.tag} ${(x.t.season || '').slice(2)}`))}</td>
      ${d.vals(x.S).map((v, c) => `<td class="stat${c === d.heros ? ' heros' : ''}">${v}</td>`).join('')}
    </tr>`).join('');
function tablePalmares(d, stats, mode) {
  const rows = rangeesPalmares(d, stats, mode, 0);
  return `<div class="table-wrap haute"><table class="data" aria-rowcount="${stats[d.cle].length + 1}">
      <thead><tr><th>#</th><th class="left">Joueur</th><th>Éq.</th>${d.cols.map((c, i) => `<th class="stat${i === d.heros ? ' heros' : ''}">${c}</th>`).join('')}</tr></thead>
      <tbody>${rows || '<tr><td colspan="8">Aucun joueur admissible.</td></tr>'}</tbody>
    </table></div>`;
}
function brancherPalmares(host, stats, mode) {
  // Le défilement ne remonte pas : on l'écoute à la descente, pour les neuf tableaux à la fois.
  host.addEventListener('scroll', e => {
    const w = e.target, table = w.closest('.stat-table'), corps = table && w.querySelector('tbody');
    if (!corps || w.scrollHeight - w.scrollTop > 3 * w.clientHeight) return;
    const d = PALMARES.find(x => x.cle === table.dataset.stat);
    if (corps.rows.length < stats[d.cle].length) corps.insertAdjacentHTML('beforeend', rangeesPalmares(d, stats, mode, corps.rows.length));
  }, { capture: true, passive: true });
  host.querySelectorAll('.stat-tab').forEach(b => {
    b.onclick = () => {
      host.querySelectorAll('.stat-tab').forEach(x => x.classList.toggle('on', x === b));
      host.querySelectorAll('.stat-table').forEach(t => {
        t.hidden = t.dataset.stat !== b.dataset.stat;
        if (!t.hidden && !t.innerHTML) t.innerHTML = tablePalmares(PALMARES.find(d => d.cle === t.dataset.stat), stats, mode);
      });
    };
  });
}

/**
 * LE CALENDRIER, CONSULTABLE. Une journée à la fois, ses seize matchs, et
 * un curseur pour aller à n'importe quel jour. C'est la preuve que la ligue
 * a vraiment joué : chaque pointage est là, chaque équipe est cliquable.
 */
function calendrierHtml(calendrier, jour) {
  const j = calendrier[jour];
  if (!j) return '';
  const carte = (m, k) => {
    const gagneA = m.gfA > m.gfB;
    const eq = (t, buts, gagne) => `<div class="cal-eq ${gagne ? 'win' : 'lose'}${t.isPlayer ? ' toi' : ''}">${getTeamLogoHtml(t.tag, 16, t)}${lienEquipe(t, 'saison', `<span>${esc(tagCourt(t))}</span>`)}<b>${buts}</b></div>`;
    // Chaque match de saison a sa feuille : la carte ouvre son sommaire.
    const somm = m.feuille ? ` data-sommaire="saison|${jour}|${k}" role="button" tabindex="0" title="Sommaire du match"` : '';
    return `<div class="cal-match${m.A.isPlayer || m.B.isPlayer ? ' toi' : ''}${m.feuille ? ' ouvrable' : ''}"${somm}>${eq(m.A, m.gfA, gagneA)}${eq(m.B, m.gfB, !gagneA)}${m.ot ? '<span class="cal-ot">P</span>' : ''}</div>`;
  };
  return `<div class="cal-grille">${j.map(carte).join('')}</div>`;
}

/*
 * LES SECTIONS DU BILAN — ET CE SONT DES ONGLETS DE LA BARRE DU BAS, pas une
 * deuxième barre à elles. JP : *picks, alignement, match du jour/calendrier,
 * standings, leaders, C'EST TOUS DES ONGLETS DIFFÉRENTS*. Le pointage, la
 * bande de six chiffres et les trois boutons restent en tête de chaque
 * section ; le reste est un volet par onglet. « Séries » n'a pas d'onglet
 * tant que son volet est vide, et c'est le DOM qui le dit (`ongletsCourants`,
 * js/game.js) — un drapeau de plus serait une deuxième vérité.
 */
// L'histoire d'abord, juste sous la fiche (la revue du 82-0, 21 déc. 2026 : son meilleur morceau était sous le rapport de saison, au 2e écran).
const BILAN_SAUTS = [['histoire', 'Histoire'], ['resume', 'Résumé'], ['chiffres', 'Chiffres'], ['rythme', 'Rythme'], ['forces', 'Forces'], ['impact', 'Ton impact'], ['vestiaire', 'Vestiaire']];
const ONGLETS_BILAN = [
  { cle: 'bilan', ico: 'i-target', titre: 'Bilan' },
  { cle: 'classement', ico: 'i-chart', titre: 'Classement' },
  { cle: 'calendrier', ico: 'i-cal', titre: 'Calendrier' },
  { cle: 'stats', ico: 'i-star', titre: 'Meneurs' },
  { cle: 'alignement', ico: 'i-list', titre: 'Alignement' },
  { cle: 'ligue', ico: 'i-cols', titre: 'La ligue' },
  { cle: 'series', ico: 'i-cup', titre: 'Séries' },
];
/* =====================================================================
   LE NIVEAU DE LA LIGUE, ET CE QUE TA SAISON VALAIT DEDANS

   JP : *je veux avoir un onglet à la fin de la saison qui montre la force
   relative de la ligue et comment x performe versus l'attente du niveau de
   la ligue*.

   La question est réelle : les 31 adversaires sont tirés au hasard dans
   55 saisons, donc une partie t'oppose au Canadien de 1976-77 et aux Oilers
   de 1983-84, la suivante à des clubs d'expansion. Quarante-huit victoires
   ne valent pas la même chose dans les deux cas, et rien ne le disait.

   TROIS MESURES, ET AUCUNE N'INVENTE DE NOMBRE.

   1. LE NIVEAU : le vrai palmarès des clubs que tu as affrontés. Un shard
      porte des joueurs, pas un classement, donc leur fiche se reconstitue
      des gardiens — la méthode de `check_ratings.mjs` et de l'écran des
      équipes (`ficheDeClub`), et l'écran le dit.

   2. LE CALENDRIER : la moyenne des points des adversaires que tu as
      VRAIMENT rencontrés, match par match (le journal porte l'adversaire de
      chacun). Dans une ligue de 32, personne ne joue le même calendrier.

   3. L'ATTENTE : ce que ton différentiel de buts méritait. C'est Pythagore,
      la mesure standard du hasard d'une saison — un club qui gagne ses
      matchs serrés et perd ses raclées finit au-dessus de ce que ses buts
      annoncent. On NORMALISE les attentes pour que leur somme fasse celle
      des points réellement distribués : sans ça, le point de la défaite en
      prolongation rendrait tout le monde chanceux, et l'écart ne voudrait
      plus rien dire. Ainsi la somme des écarts est nulle, et « +7 » veut
      dire sept points de plus que la ligue n'en devait à ces buts-là.
   ===================================================================== */

/*
 * LES VRAIES FICHES, GARDÉES AU MODULE. Elles se reconstituent des shards,
 * donc en asynchrone : le volet se dessine tout de suite avec des points de
 * suspension et se refait quand elles arrivent. Le cache survit à un
 * « Rejouer » — un club de 1976-77 a la même vraie saison d'une partie à
 * l'autre.
 */
const FICHES_REELLES = new Map();

/** Reconstitue la vraie fiche des adversaires, puis redessine le volet. */
/*
 * LA VRAIE SAISON D'UN CLUB, à un seul propriétaire.
 *
 * `FICHES_REELLES` est le cache de la reconstitution (la méthode de
 * `check_ratings.mjs` : un shard porte des joueurs, pas un classement, donc
 * la fiche V-D vient des GARDIENS). L'onglet « La ligue » le remplit déjà ;
 * la page d'une équipe en a besoin aussi, et recopier la boucle en ferait
 * une seconde définition qui dérive. Rendue ici, elle est chargée à la
 * demande et gardée — un club de 1976-77 a la même vraie saison d'une
 * partie à l'autre.
 */
export async function ficheReelleDe(t) {
  if (!t || t.isPlayer || !t.season || !getShard) return null;
  const cle = `${t.season}|${t.tag}`;
  if (FICHES_REELLES.has(cle)) return FICHES_REELLES.get(cle);
  try {
    const club = (await getShard(t.season)).byTeam[t.tag];
    if (club && club.length) FICHES_REELLES.set(cle, ficheDeClub(club));
  } catch { /* hors ligne : la page d'équipe se passe de la vraie saison */ }
  return FICHES_REELLES.get(cle) || null;
}

async function chargerNiveau(teams) {
  if (!getShard) return;
  let bouge = false;
  for (const t of teams) {
    if (t.isPlayer || !t.season) continue;
    const cle = `${t.season}|${t.tag}`;
    if (FICHES_REELLES.has(cle)) continue;
    try {
      const club = (await getShard(t.season)).byTeam[t.tag];
      if (club && club.length) { FICHES_REELLES.set(cle, ficheDeClub(club)); bouge = true; }
    } catch { /* hors ligne : le volet garde ses points de suspension */ }
  }
  const volet = document.querySelector('#resultHost .result-pane[data-volet="ligue"]');
  if (bouge && volet) volet.innerHTML = voletNiveau(teams, FICHES_REELLES);
}


/**
 * Les trois mesures, pour toutes les équipes de la ligue. `reelles` est une
 * Map `saison|tag` -> fiche reconstituée, remplie à la demande : le volet se
 * dessine sans elle et se complète quand les shards sont là.
 */
function niveauDeLigue(teams, reelles) {
  const total = teams.reduce((a, t) => a + t.PTS, 0);
  const brut = teams.map(t => pythagore(t.GF, t.GA));
  const sommeBrut = brut.reduce((a, x) => a + x, 0) || 1;
  return teams.map((t, i) => {
    // Le calendrier : la moyenne des points des adversaires rencontrés.
    const j = t.journal || [];
    const sos = j.length ? j.reduce((a, m) => a + ((m.adv && m.adv.PTS) || 0), 0) / j.length : 0;
    const attendu = brut[i] * total / sommeBrut;
    const reelle = t.season ? reelles.get(`${t.season}|${t.tag}`) : null;
    // Le vrai pourcentage de victoires du club, les nuls comptant pour moitié
    // — sur les matchs qu'on sait attribuer, jamais sur le calendrier entier
    // (voir `tauxDeClub`, js/equipes.js : un gardien échangé sort du total).
    const vrai = reelle ? tauxDeClub(reelle) : null;
    return { t, sos, attendu, ecart: t.PTS - attendu, reelle, vrai };
  });
}

/** Le volet « La ligue ». `reelles` peut être vide : le texte le dit. */
function voletNiveau(teams, reelles) {
  if (teams.length < 2) return '<div class="result-section"><h3>La ligue</h3><p class="series-legende">Une saison en solo n\'a pas de ligue à mesurer.</p></div>';
  const lignes = niveauDeLigue(teams, reelles);
  const moi = lignes.find(x => x.t.isPlayer) || lignes[0];
  const adversaires = lignes.filter(x => !x.t.isPlayer && x.vrai != null);
  const nivMoyen = adversaires.length ? adversaires.reduce((a, x) => a + x.vrai, 0) / adversaires.length : null;
  const gros = adversaires.filter(x => x.vrai >= 0.60).length;
  const petits = adversaires.filter(x => x.vrai < 0.45).length;

  // Le rang du calendrier : 1 = le plus dur de la ligue.
  const parSos = lignes.slice().sort((a, b) => b.sos - a.sos);
  const rangSos = parSos.findIndex(x => x === moi) + 1;
  const sosMoyen = lignes.reduce((a, x) => a + x.sos, 0) / lignes.length;

  const mot = nivMoyen == null ? ''
    : nivMoyen >= 0.56 ? 'Une ligue RELEVÉE : toute l\'année, tu as croisé des clubs qui gagnaient pour vrai.'
    : nivMoyen >= 0.52 ? 'Une ligue un peu au-dessus de la moyenne.'
    : nivMoyen >= 0.48 ? 'Une ligue ordinaire : tes adversaires valaient la moyenne de leur époque.'
    : 'Une ligue TENDRE : beaucoup de tes adversaires perdaient pour vrai.';

  const signe = x => `${x >= 0 ? '+' : ''}${x.toFixed(1).replace('.', ',')}`;
  const parEcart = lignes.slice().sort((a, b) => b.ecart - a.ecart);

  return `
    <div class="result-section">
      <h3>Le niveau de ta ligue</h3>
      <div class="niv-tuiles">
        <div class="niv-tuile"><span class="k">Vrai % de victoires des 31</span><b>${nivMoyen == null ? '…' : (100 * nivMoyen).toFixed(1).replace('.', ',') + ' %'}</b></div>
        <div class="niv-tuile"><span class="k">Clubs à 60 % et plus</span><b>${nivMoyen == null ? '…' : gros}</b></div>
        <div class="niv-tuile"><span class="k">Clubs sous 45 %</span><b>${nivMoyen == null ? '…' : petits}</b></div>
      </div>
      <p class="series-legende">${nivMoyen == null ? 'On reconstitue les vraies saisons de tes adversaires…' : esc(mot)} Fiches <strong>reconstituées</strong> des colonnes de chaque saison.</p>
    </div>

    <div class="result-section">
      <h3>Ton calendrier</h3>
      <div class="niv-tuiles">
        <div class="niv-tuile"><span class="k">Points moyens de tes adversaires</span><b>${moi.sos.toFixed(1).replace('.', ',')}</b></div>
        <div class="niv-tuile"><span class="k">La ligue</span><b>${sosMoyen.toFixed(1).replace('.', ',')}</b></div>
        <div class="niv-tuile"><span class="k">Calendrier le plus dur</span><b>${rangSos}<small>/${lignes.length}</small></b></div>
      </div>
      <p class="series-legende">La moyenne des points des clubs que tu as <strong>vraiment rencontrés</strong> — dans une ligue de ${lignes.length}, personne ne joue le même calendrier.</p>
    </div>

    <div class="result-section">
      <h3>Ce que tes buts méritaient</h3>
      <div class="niv-tuiles">
        <div class="niv-tuile"><span class="k">Points obtenus</span><b>${moi.t.PTS}</b></div>
        <div class="niv-tuile"><span class="k">Points attendus</span><b>${moi.attendu.toFixed(1).replace('.', ',')}</b></div>
        <div class="niv-tuile"><span class="k">Écart</span><b class="${moi.ecart >= 0 ? 'pm-pos' : 'pm-neg'}">${signe(moi.ecart)}</b></div>
      </div>
      <p class="series-legende">Pythagore : ce que ton différentiel de buts annonçait. Au-dessus, tu as gagné tes matchs serrés ; en dessous, tu as perdu des matchs que tes buts méritaient.</p>
      <div class="table-wrap"><table class="std niv-table">
        <thead><tr><th class="left">Équipe</th><th>PTS</th><th>Attendus</th><th class="heros">Écart</th><th>Calendrier</th><th>Vraie saison</th></tr></thead>
        <tbody>${parEcart.map(x => `<tr class="${x.t.isPlayer ? 'you' : ''}">
          <td class="left"><div class="team-cell">${getTeamLogoHtml(x.t.tag, 15, x.t)}${lienEquipe(x.t, 'saison', `<span>${esc(teamLabel(x.t))}</span>`)}</div></td>
          <td>${x.t.PTS}</td>
          <td>${x.attendu.toFixed(1).replace('.', ',')}</td>
          <td class="heros ${x.ecart >= 0 ? 'pm-pos' : 'pm-neg'}">${signe(x.ecart)}</td>
          <td>${x.sos.toFixed(1).replace('.', ',')}</td>
          <td>${x.vrai == null ? (x.t.isPlayer ? '—' : '…') : (100 * x.vrai).toFixed(0) + ' %'}</td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>`;
}

/*
 * LES FORCES DU CLUB, EN VRAIES STATS (1.0, oct.). JP : *j'avais des super
 * gardiens lol* — la barre « Gardien 53 » était une cote cachée (la règle :
 * jamais dans le DOM), prise au jour 0 sur l'alignement du repêchage : un
 * gardien arrivé en route, ou « la passoire » de Rask, n'y comptaient pas.
 * Chaque force est maintenant une vraie stat de la saison entière, et la
 * barre suit ton rang dans la ligue.
 */
function forcesHtml(you, calendrier) {
  const S = saisonDesFeuilles(calendrier);
  const moi = S.get(you);
  if (!moi || !moi.n) return '';
  const clubs = [...S.values()].filter(x => x.n);
  const v = (x, d) => x.toFixed(d).replace('.', ',');
  const FORCES = [
    ['Attaque', x => x.GF / x.n, 1, x => `${v(x.GF / x.n, 2)} buts par match`],
    ['Défense', x => x.GA / x.n, -1, x => `${v(x.GA / x.n, 2)} buts accordés par match`],
    ['Devant le filet', x => (x.SA ? 1 - x.GA / x.SA : 0), 1, x => `${pct3(x.SA ? 1 - x.GA / x.SA : 0)} d'arrêts`],
    ['Avantage numérique', x => (x.ANO ? x.ANB / x.ANO : 0), 1, x => `${x.ANB} but${x.ANB > 1 ? 's' : ''} en ${x.ANO} avantage${x.ANO > 1 ? 's' : ''} (${pctEntier(x.ANB, x.ANO)})`],
    ['Infériorité numérique', x => (x.PKO ? 1 - x.INB / x.PKO : 0), 1, x => `${x.PKO - x.INB} punitions tuées sur ${x.PKO} (${pctEntier(x.PKO - x.INB, x.PKO)})`],
    ['Robustesse', x => x.CO / x.n, 1, x => `${v(x.CO / x.n, 1)} mises en échec par match`],
    ['Clutch', x => x.serresV / Math.max(1, x.serresV + x.serresD), 1, x => `${x.serresV}-${x.serresD} dans les matchs d'un but`],
  ];
  const barres = FORCES.map(([nomF, val, sens, mot]) => {
    const rang = 1 + clubs.filter(x => sens * (val(x) - val(moi)) > 1e-9).length;
    const pct = clubs.length > 1 ? 100 * (clubs.length - rang) / (clubs.length - 1) : 100;
    return `<div class="bar"><div class="bl">${esc(nomF)}</div><div class="bt"><div class="bf" style="width:${pct.toFixed(0)}%"></div></div><div class="bv">${rang === 1 ? '1er' : `${rang}e`}</div><div class="bm">${esc(mot(moi))}</div></div>`;
  }).join('');
  return `<div class="result-section"><h3>Forces des ${esc(nomDuClub())}</h3><div class="bars">${barres}</div></div>`;
}
/*
 * TON IMPACT (oct., js/causes.js). Ce que tes choix ont fait de ta saison, lancer par lancer : l'écart de buts de
 * chaque groupe à toi, les résultats qu'il a fait tourner, et ce qui a le plus souvent décidé pour toi ou contre toi.
 */
/*
 * LA BARRE DES CHAPITRES MONTRE QU'ELLE DÉFILE (la revue du 82-0, 21 déc. 2026 : sept chapitres, deux hors de l'écran, « Ton im… » coupé) :
 * un fondu du côté où il en reste (`plus-g`, `plus-d`), et le chapitre qu'on lit allumé (`aria-current`) et ramené dans la barre.
 */
function suivreLesChapitres(nav) {
  if (!nav) return;
  const bords = () => { nav.classList.toggle('plus-g', nav.scrollLeft > 2); nav.classList.toggle('plus-d', nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 2); };
  nav.addEventListener('scroll', bords, { passive: true });
  requestAnimationFrame(bords);
  const boutons = [...nav.querySelectorAll('[data-bl-saut]')], hote = nav.parentElement.parentElement;
  const allumer = k => {
    const b = boutons.find(x => x.dataset.blSaut === k);
    if (!b || b.getAttribute('aria-current') === 'true') return;
    boutons.forEach(x => x.setAttribute('aria-current', String(x === b)));
    const g = b.offsetLeft - nav.offsetLeft, d = g + b.offsetWidth;
    if (g < nav.scrollLeft + 8 || d > nav.scrollLeft + nav.clientWidth - 40) nav.scrollTo({ left: Math.max(0, g - 16), behavior: mouvementReduit() ? 'auto' : 'smooth' });
  };
  allumer(boutons[0] && boutons[0].dataset.blSaut);
  // Au bout du défilement, les derniers chapitres ne montent plus jusqu'à la barre : c'est celui qu'on a touché qui s'allume, sinon le dernier (30 déc. 2026).
  let vise = null;
  nav.addEventListener('click', e => { const b = e.target.closest('[data-bl-saut]'); if (b) { vise = b.dataset.blSaut; allumer(vise); } });
  // Le chapitre lu : le dernier dont le haut a passé le bas de la barre, à chaque défilement (en capture : la page ou le volet qui défile).
  const lire = e => {
    if (!nav.isConnected) { document.removeEventListener('scroll', lire, true); return; }
    if (e && e.target === nav) return;
    const bas = nav.getBoundingClientRect().bottom, chapitres = [...hote.querySelectorAll('[data-bl]')];
    const page = !e || e.target === document ? document.scrollingElement : e.target;
    if (page.contains(hote) && page.scrollTop > 0 && page.scrollTop + page.clientHeight >= page.scrollHeight - 2) {
      const touche = chapitres.find(x => x.dataset.bl === vise);
      allumer((touche && touche.getBoundingClientRect().top >= bas - 40 ? touche : chapitres[chapitres.length - 1]).dataset.bl);
      return;
    }
    const passes = chapitres.filter(x => x.getBoundingClientRect().top <= bas + 80), dernier = passes[passes.length - 1];
    // Deux chapitres côte à côte : celui qu'on a touché.
    const lu = passes.find(x => x.dataset.bl === vise && Math.abs(x.getBoundingClientRect().top - dernier.getBoundingClientRect().top) < 8) || dernier;
    if (lu) allumer(lu.dataset.bl);
  };
  document.addEventListener('scroll', lire, { capture: true, passive: true });
}

/* Une barre d'impact : ce que c'est, son mot en gris, son chiffre signé, et sa longueur sur le plus gros des trois listes. */
const EN_BUTS = { but: 'buts marqués', arret: 'buts empêchés', rate: 'buts ratés', passe: 'buts accordés' };
function impactHtml(you, calendrier) {
  const r = causesDeSaison(calendrier, you);
  if (!r) return '';
  const pour = r.pour.slice(0, 5), contre = r.contre.slice(0, 5);
  const max = Math.max(1, ...r.groupes.map(x => Math.abs(x.ecart)), ...pour.map(x => x.n), ...contre.map(x => x.n));
  const barre = (mot, petit, n) => `<li class="${n < 0 ? 'prix' : 'bon'}"><span>${esc(cap(mot))}${petit ? ` <small>${petit}</small>` : ''}</span><b>${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}</b><i style="--part:${Math.round(100 * Math.abs(n) / max)}%"></i></li>`;
  const bloc = (titre, unite, lignes) => (lignes.length ? `<div><h4><span>${titre}</span><span>${unite}</span></h4><ul>${lignes.join('')}</ul></div>` : '');
  const tournes = x => [x.tournes ? `${pluriel(x.tournes, 'résultat')} pour toi` : '', x.perdus ? `${x.perdus} contre toi` : ''].filter(Boolean).join(' · ');
  return `<div class="result-section" data-bl="impact"><h3>Ton impact · ${r.n} matchs</h3><div class="bl-impact">
    ${bloc('Tes choix', "buts d'écart", r.groupes.map(x => barre(x.mot, tournes(x), x.ecart)))}
    ${bloc('Ce qui a décidé pour toi', 'buts', pour.map(x => barre(x.sujet, EN_BUTS[x.mot], x.n)))}
    ${bloc('Ce qui a décidé contre toi', 'buts', contre.map(x => barre(x.sujet, EN_BUTS[x.mot], -x.n)))}</div></div>`;
}
const pctEntier = (a, b) => (b ? `${Math.round((100 * a) / b)} %` : '—');
const fiche3 = f => `${f.W}-${f.L}-${f.OTL}`;
/*
 * TA SAISON EN CHIFFRES (1.0, oct.). JP : *refaire le rapport de saison pour meilleure navigation et
 * plus d'information*. Tout se relit aux feuilles de tes matchs — ce que le moteur a écrit, but par but —
 * jamais à une cote : chez toi et sur la route, les matchs serrés, la prolongation, après deux périodes,
 * le premier but, les buts par période, les tirs ; puis le rythme : la courbe, les tranches de dix, les
 * séquences, la plus belle victoire et la pire défaite.
 */
function tesMatchs(you, calendrier) {
  const out = [];
  calendrier.forEach((jour, j) => (jour || []).forEach((m, k) => {
    if (!m || !m.joue || (m.A !== you && m.B !== you)) return;
    const c = m.A === you ? 'A' : 'B', o = c === 'A' ? 'B' : 'A';
    const pour = c === 'A' ? m.gfA : m.gfB, contre = c === 'A' ? m.gfB : m.gfA;
    out.push({ m, j, k, c, o, dom: c === 'A', adv: c === 'A' ? m.B : m.A, pour, contre, issue: pour > contre ? 'W' : m.ot ? 'OTL' : 'L', f: m.feuille || null });
  }));
  return out;
}
/* TES MATCHS D'UN COUP D'ŒIL (JP, 30 déc. 2026, sur maquette) : une case par match, dans l'ordre ; la toucher ouvre son sommaire. */
const MOT_ISSUE = { W: 'gagné', L: 'perdu', OTL: 'perdu en prolongation' };
const mesMatchsHtml = M => `<div class="cal-toi">${M.map((x, n) => `<button type="button" class="${x.issue}"${x.f ? ` data-sommaire="saison|${x.j}|${x.k}"` : ' disabled'} aria-label="Match ${n + 1}, ${x.dom ? 'contre' : 'chez'} ${esc(teamLabel(x.adv))}, ${MOT_ISSUE[x.issue]} ${x.pour}-${x.contre}">${getTeamLogoHtml(x.adv.tag, 18, x.adv)}<b>${x.pour}-${x.contre}</b></button>`).join('')}</div>`;
const vide = () => ({ W: 0, L: 0, OTL: 0 });
function chiffresHtml(you, calendrier) {
  const M = tesMatchs(you, calendrier);
  if (!M.length) return '';
  const dom = vide(), route = vide(), serres = vide(), prol = vide(), mene2 = vide(), egal2 = vide(), traine2 = vide(), premier = vide(), second = vide();
  const parPer = { pour: [0, 0, 0, 0, 0], contre: [0, 0, 0, 0, 0] };
  let SF = 0, SA = 0, nf = 0, dn = 0;
  for (const x of M) {
    (x.dom ? dom : route)[x.issue]++;
    if (Math.abs(x.pour - x.contre) === 1) serres[x.issue]++;
    if (x.m.ot) prol[x.issue]++;
    if (!x.f) continue;
    nf++;
    SF += tirsTotal(x.f, x.c); SA += tirsTotal(x.f, x.o);
    dn += x.f.buts.filter(b => b.cote === x.c && b.dn).length;
    for (const b of x.f.buts) parPer[b.cote === x.c ? 'pour' : 'contre'][Math.min(4, periodeDe(b.instant))]++;
    const a40 = x.f.buts.filter(b => periodeDe(b.instant) <= 2);
    const d40 = a40.filter(b => b.cote === x.c).length - a40.filter(b => b.cote !== x.c).length;
    (d40 > 0 ? mene2 : d40 < 0 ? traine2 : egal2)[x.issue]++;
    const p1 = x.f.buts.slice().sort((a, b) => a.instant - b.instant)[0];
    if (p1) (p1.cote === x.c ? premier : second)[x.issue]++;
  }
  const tuile = (k, v, sous = '') => `<div class="bl-tuile"><span class="k">${esc(k)}</span><b>${v}</b>${sous ? `<small>${sous}</small>` : ''}</div>`;
  const v2 = x => x.toFixed(1).replace('.', ',');
  const fiches = [
    tuile('À domicile', fiche3(dom)), tuile('Sur la route', fiche3(route)),
    tuile("Matchs d'un but", fiche3(serres)), tuile('Prolongation', `${prol.W}-${prol.OTL + prol.L}`),
    ...(nf ? [
      tuile('Premier but à toi', fiche3(premier)), tuile("Premier but à l'autre", fiche3(second)),
      tuile('En avance après 2', fiche3(mene2)), tuile('Égalité après 2', fiche3(egal2)),
      tuile('En retard après 2', fiche3(traine2), traine2.W ? `${traine2.W} remontée${traine2.W > 1 ? 's' : ''}` : ''),
      tuile('Tirs par match', `${v2(SF / nf)} – ${v2(SA / nf)}`, `pour – contre`),
      tuile('Efficacité', pctEntier(M.reduce((a, x) => a + (x.f ? x.pour : 0), 0), SF), 'des tirs au fond'),
      tuile('En infériorité', `${dn} but${dn > 1 ? 's' : ''}`, 'marqués en désavantage'),
    ] : []),
  ].join('');
  const PER = ['1re', '2e', '3e', 'Prol.'];
  const maxP = Math.max(1, ...parPer.pour.slice(1), ...parPer.contre.slice(1));
  const periodes = nf ? `<div class="bl-per">${PER.map((nom, i) => {
    const a = parPer.pour[i + 1], b = parPer.contre[i + 1];
    if (i === 3 && !a && !b) return '';
    return `<div class="bl-per-r"><span class="k">${nom}</span><span class="bl-per-b pour" style="width:${(100 * a / maxP).toFixed(0)}%"></span><b>${a}</b><span class="bl-per-b contre" style="width:${(100 * b / maxP).toFixed(0)}%"></span><b>${b}</b></div>`;
  }).join('')}<div class="bl-per-leg"><span class="pour"></span>pour <span class="contre"></span>contre</div></div>` : '';
  return `<div class="result-section" data-bl="chiffres"><h3>Tes chiffres</h3><div class="bl-tuiles">${fiches}</div></div>
    ${periodes ? `<div class="result-section"><h3>Les buts par période</h3>${periodes}</div>` : ''}`;
}
function rythmeHtml(you, calendrier) {
  const M = tesMatchs(you, calendrier);
  if (M.length < 2) return '';
  // La courbe : tes points moins un par match joué — au-dessus de zéro, tu joues mieux que .500.
  let cumul = 0;
  const pts = M.map((x, i) => { cumul += x.issue === 'W' ? 2 : x.issue === 'OTL' ? 1 : 0; return cumul - (i + 1); });
  const hi = Math.max(2, ...pts), lo = Math.min(-2, ...pts), W = 320, H = 96;
  const X = i => (i * W) / (M.length - 1), Y = v => (H * (hi - v)) / (hi - lo);
  const ligne = pts.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  const courbe = `<svg class="bl-courbe" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
    <line x1="0" x2="${W}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" class="zero"/>
    <polygon points="0,${Y(0).toFixed(1)} ${ligne} ${W},${Y(0).toFixed(1)}" class="aire"/>
    <polyline points="${ligne}" class="trait"/></svg>
    <div class="bl-courbe-leg"><span>Match 1</span><span>${pts[pts.length - 1] >= 0 ? '+' : ''}${pts[pts.length - 1]} au-dessus de .500</span><span>Match ${M.length}</span></div>`;
  // Par tranches de dix matchs.
  const tranches = [];
  for (let i = 0; i < M.length; i += 10) {
    const T = M.slice(i, i + 10), f = vide();
    T.forEach(x => f[x.issue]++);
    tranches.push({ de: i + 1, a: i + T.length, f, p: 2 * f.W + f.OTL, max: 2 * T.length });
  }
  const tr = `<div class="bl-tranches">${tranches.map(t => `<div class="bl-tr" title="Matchs ${t.de} à ${t.a}"><span class="bl-tr-b" style="height:${(100 * t.p / t.max).toFixed(0)}%"></span><b>${fiche3(t.f)}</b><small>${t.de}–${t.a}</small></div>`).join('')}</div>`;
  // Les séquences.
  const plusLongue = test => { let best = 0, n = 0; for (const x of M) { n = test(x) ? n + 1 : 0; best = Math.max(best, n); } return best; };
  const sV = plusLongue(x => x.issue === 'W'), sP = plusLongue(x => x.issue !== 'L'), sD = plusLongue(x => x.issue !== 'W');
  const dix = vide(); M.slice(-10).forEach(x => dix[x.issue]++);
  const lien = x => `<span class="ouvrable d-un-bloc" data-sommaire="saison|${x.j}|${x.k}" role="button" tabindex="0">${x.pour}–${x.contre}${x.m.ot ? ' P' : ''} ${getTeamLogoHtml(x.adv.tag, 14, x.adv)} ${esc(phraseDeClubs(x.dom ? 'contre {le N}' : 'chez {le N}', { N: teamShort(x.adv) }))}</span>`;
  const ecart = x => x.pour - x.contre;
  const belle = M.filter(x => x.issue === 'W').sort((a, b) => ecart(b) - ecart(a) || b.pour - a.pour)[0];
  const pire = M.filter(x => x.issue !== 'W').sort((a, b) => ecart(a) - ecart(b) || b.contre - a.contre)[0];
  const faits = [
    ['📈 Plus longue séquence de victoires', `${sV} match${sV > 1 ? 's' : ''}`],
    ['✅ Plus longue séquence avec un point', `${sP} match${sP > 1 ? 's' : ''}`],
    ['🧊 Plus longue séquence sans victoire', `${sD} match${sD > 1 ? 's' : ''}`],
    ['🔟 Les dix derniers', fiche3(dix)],
    ...(belle ? [['🏒 La plus belle victoire', lien(belle)]] : []),
    ...(pire ? [['💥 La pire défaite', lien(pire)]] : []),
  ];
  return `<div class="result-section" data-bl="rythme"><h3>Le rythme de la saison</h3>${courbe}${tr}
    <ul class="bl-faits">${faits.map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('')}</ul></div>`;
}
export function renderResult(r, you, teams, leaders, calendrier = []) {
  const nTeams = teams.length;
  const rank = teams.findIndex(t => t.isPlayer) + 1;
  const enSeries = nTeams > 1 ? nombreEnSeries(nTeams) : 0;
  const perfect = (r.L + r.OTL) === 0;

  // Le conseil nomme ce qui a coûté, avec ses chiffres (1.0, J2-18, js/recit.js).
  const note = conseilDuBilan(r, you, teams, calendrier);

  /*
   * LA FEUILLE DE LA SAISON, LIGNE PAR LIGNE. Chaque unité est une rangée de tuiles sous son total de points
   * (JP, 30 déc. 2026, sur maquettes, au téléphone puis à l'ordinateur : *Oui, les deux*) ; à l'ordinateur, la défense et les
   * gardiens à droite des trios. Le même gabarit : la feuille de style le pose.
   */
  const rangee = s => {
    const p = G.roster[s.i], pm = p.simPM || 0;
    const inj = p.simInj ? `<span class="inj" title="${p.simInj} PJ ratés">🩹 ${p.simInj}</span>` : '';
    const stats = p.p === 'G'
      ? `<span class="rr-plus">${p.simGP || 0} PJ · ${esc(s.role.toLowerCase())}</span><b class="rr-cle">${p.simW || 0}-${p.simL || 0}-${p.simOTL || 0}</b><span class="rr-ba">${((p.simGA || 0) / Math.max(1, p.simGP || 1)).toFixed(2).replace('.', ',')} MBA · ${p.simSO || 0} BL</span>${inj}`
      : `<span class="rr-plus">${p.simGP || 0} PJ · ${pluriel(p.simSH || 0, 'lancer')}</span><span class="rr-ba"><span class="sub">${esc(s.role)} · </span><b>${p.simG || 0} B</b> · ${p.simA || 0} A</span><b class="rr-cle">${p.simPTS || 0} <small>PTS</small></b><span class="rr-pm${pm ? (pm > 0 ? ' pm-pos' : ' pm-neg') : ''}">${signe(pm)}</span>${inj}`;
    // LA FEUILLE DE MATCH EST UN CARTABLE (S76) : chaque rangée commence par la
    // carte du joueur en vignette — son visage, le métal de sa variante (S78,
    // js/rarete.js : la carte que la saison a posée sur lui).
    const rar = (p._carte && p._carte.rar) || 'commune';
    // Un nom de onze lettres et plus se plie sur deux lignes au lieu de se couper.
    const long = p.n.split(' ').slice(1).join(' ').length > 10;
    return `<div class="rrow${long ? ' nom-long' : ''}">
      <span class="rr-carte cj-mini tc-${rar}" style="--team-band:${getTeamBand(p.t, p).bg}" title="${esc(sensRarete(rar))}">${headshotHtml(p)}</span>
      <div class="rn">${getTeamLogoHtml(p.t, 15, p)} ${lienJoueur(p, you, 'saison', `<span>${formatName(p.n)}</span>`)}</div>
      <div class="rs">${stats}</div>
    </div>`;
  };
  const unites = new Map();
  SLOTS.filter(s => G.roster[s.i]).forEach(s => { const nom = uniteNom(s); unites.set(nom, [...(unites.get(nom) || []), s]); });
  const rows = [...unites].map(([nom, cases]) => {
    const pts = cases.reduce((n, s) => n + (G.roster[s.i].simPTS || 0), 0);
    return `<div class="rr-unite${cases[0].scratch ? ' rr-large' : cases[0].group === 'F' ? '' : ' rr-droite'}"><h4><span>${esc(nom)}</span>${cases[0].group === 'G' ? '' : `<b>${pluriel(pts, 'point')}</b>`}</h4><div class="rr-rang">${cases.map(rangee).join('')}</div></div>`;
  }).join('');

  // Chaque rangée du classement ouvre l'équipe : son alignement, ses 82
  // matchs. Le lien vers Hockey-Reference reste dans la cellule.
  const standings = teams.map((t, i) => `
    <tr class="${t.isPlayer ? 'you' : ''}${i === enSeries - 1 ? ' cut' : ''}">
      <td>${i + 1}</td>
      <td class="left"><div class="team-cell">${getTeamLogoHtml(t.tag, 15, t)}${lienEquipe(t, 'saison', `<span class="rang-long">${esc(teamLabel(t))}</span><span class="rang-court">${esc(teamShort(t).replace(/ \d\d(\d\d-\d\d)$/, ' $1'))}</span>`)}${t.isPlayer || !teamSeasonUrl(t.tag, t.season) ? '' : `<a class="team-ext" href="${teamSeasonUrl(t.tag, t.season)}" target="_blank" rel="noopener" title="La saison ${esc(t.season)} de cette équipe sur Hockey-Reference">${ico('i-ext')}</a>`}</div></td>
      <td>${t.W + t.L + t.OTL}</td><td>${t.W}</td><td>${t.L}</td><td>${t.OTL}</td>
      <td class="pts">${t.PTS}</td><td>${t.GF}</td><td>${t.GA}</td>
      <td>${t.GF - t.GA > 0 ? '+' : ''}${t.GF - t.GA}</td>
    </tr>`).join('');

  const stats = teams.length > 1 ? leagueStats(teams) : null;
  /*
   * LE RAPPORT D'ENTRACTE REMPLACE LE RÉCIT. JP : *au lieu de résumé en
   * phrases, trop répétitives, fait un genre de tableau de stats, des
   * tableaux même, style ce qu'on voit pendant les entractes*. Les cartons
   * se balaient du doigt (js/entracte.js) et sortent des compteurs.
   */
  const cartons = teams.length > 1 ? deck(cartesDeSaison({
    you, teams, rang: rank,
    // Au bilan, la saison est finie : un nom peut dire toute son année.
    ctx: { teamShort, fiche: (p, t, html) => lienJoueur(p, t || you, 'saison', html) },
  }), { cle: 'saison' }) : '';

  /*
   * L'ANNÉE DU VESTIAIRE. Les situations ne sont pas des décisions — on ne
   * les choisit pas — donc elles se relisent au MOTEUR (`you.situations`),
   * comme les cartes, et jamais à une liste tenue par l'écran. C'est la
   * chronique de la saison : qui a porté le club et qui l'a traversée dans
   * le dur, dans l'ordre où c'est arrivé.
   */
  const fenetres = you.situations || [];
  const vestiaire = fenetres.length
    ? `<div class="result-section"><h3>L'année du vestiaire</h3>
        <ul class="inj-list">${fenetres.map(f => {
          const cp = SITUATIONS[f.porte.cle], cs = SITUATIONS[f.pese.cle];
          if (!cp || !cs) return '';
          return `<li><span class="d-un-bloc">${cp.ico} <strong>${lienJoueur(f.porte.p, you, 'saison', esc(f.porte.p.n))}</strong></span> — ${esc(cp.nom.toLowerCase())} ·
            <span class="d-un-bloc">${cs.ico} <strong>${lienJoueur(f.pese.p, you, 'saison', esc(f.pese.p.n))}</strong></span> — ${esc(cs.nom.toLowerCase())}</li>`;
        }).join('')}</ul>
      </div>`
    : '';

  /*
   * L'HISTOIRE DE TA SAISON, PAR FILS (V3.2) : où chaque fil a fini — la
   * course, le Cheechoo, le duo, le jalon —, lu dans tes feuilles
   * (`filsDeSaison`, js/recit.js ; check_fils). Les six plus lourds.
   */
  const fils = filsDeSaison(calendrier, you).fils.filter(a => a.poids >= FIL_MARQUANT).slice(0, 6);
  // V25 C1 : les verdicts des promesses de la saison (js/greffes.js `verdictsDuMatin`), après les fils.
  const retours = you.retours || [];
  const histoire = fils.length || retours.length
    ? `<div class="result-section" data-bl="histoire"><h3>L'histoire de ta saison</h3>
        <ul class="inj-list">${fils.map(a => `<li>${esc(a.texte)}</li>`).join('')}${retours.map(a => `<li><strong>${esc(a.titre)}</strong> — ${esc(a.texte)}</li>`).join('')}</ul>
      </div>`
    : '';

  const injuries = you.injuriesLog && you.injuriesLog.length
    ? `<ul class="inj-list">${you.injuriesLog.map(i => `<li><strong>${lienJoueur(i.player, you, 'saison', esc(i.player.n))}</strong> — ${esc(motDeBlessure(i.genre))} · ${i.games} match${i.games > 1 ? 's ratés' : ' raté'} à partir du match ${i.at}</li>`).join('')}</ul>`
    : `<div class="dash-note">Aucune blessure de la saison. Le physio a eu la paix.</div>`;

  /*
   * SEULE LA PREMIÈRE SAISON COMPTE (JP, 21 déc. 2026, js/palmares.js). Une saison rejouée (« Rejouer la saison », ou une
   * équipe déjà au palmarès sous une autre entrée) ne s'y écrit pas : le bilan la dit « rejouée, hors palmarès ». La
   * première s'écrit avec la clé de son équipe (son alignement de départ, ses 31 clubs) et sous la règle.
   */
  const equipe = cleDEquipe(G.ligue && G.ligue.decisions && G.ligue.decisions[0] ? G.ligue.decisions[0].cases : null, G.ligue && G.ligue.cles);
  if (!G.lbId && !(G.ligue && G.ligue.rejouee)) { const ici = entreeDeLaSaison(lireHistorique(), equipe, G.ligue && G.ligue.graine); if (ici) G.lbId = ici.id; }
  const rejouee = estRejouee({ rejouee: G.ligue && G.ligue.rejouee, liste: lireHistorique(), equipe, idCourant: G.lbId });
  const premiere = rejouee ? premiereSaison(lireHistorique(), equipe, G.lbId) : null;
  if (rejouee) G.lbId = null;
  else G.lbId = saveLeaderboard({
    equipe, regle: 1,
    W: r.W, L: r.L, OTL: r.OTL, points: r.points, GF: r.GF, GA: r.GA,
    capUsed: capUsed(), rank, nTeams, date: new Date().toLocaleDateString('fr-CA'),
    // De quoi rouvrir et rejouer cette équipe : la clé de chaque joueur-
    // saison (légère), le mode, et la graine de la saison jouée.
    mode: (G.ligue && G.ligue.mode) || G.mode,
    repechage: (G.ligue && G.ligue.repechage) || G.repechage,
    bonus: (G.ligue && G.ligue.bonus) || G.bonus,
    epoque: G.ligue && G.ligue.epoque || null,
    graine: G.ligue && G.ligue.graine || null,
    alignement: SLOTS.map(s => {
      const p = G.roster[s.i];
      return p ? { i: s.i, s: p.s, k: getPlayerKey(p), n: p.n, t: p.t, p: p.p, r: p._renfort ? 1 : 0 } : null;
    }),
    // L'identité de départ et la franchise de la saison (l'album du S74 les lisait ; il est parti en V18-5).
    identite: G.identite || null,
    franchise: G.repechage === 'FRANCHISE' ? G.franchise : null,
  // L'identifiant de la saison en cours, s'il y en a un : une reprise
  // réécrit SON entrée, elle n'en empile pas une deuxième.
  }, G.lbId);

  // LE BILAN EST UN TABLEAU DE BORD À ONGLETS, PAS UNE LONGUE PAGE. JP :
  // *better season tabs for information instead of long page, like a manager
  // game*. Le pointage et les trois boutons restent en tête ; tout le reste
  // vit dans un volet à la fois. Les volets sont tous dans le DOM (les
  // palmarès restent construits onglet par onglet), seul l'affichage change.
  // Le volet Bilan se lit par chapitres, et une barre collée en haut y saute (comme les rangées de l'alignement).
  const sections = {
    resume: `<div data-bl="resume"><div class="note">${note}</div>${cartons ? `<div class="result-section"><h3>Le rapport de saison</h3>${cartons}</div>` : ''}</div>`,
    histoire,
    chiffres: chiffresHtml(you, calendrier),
    rythme: rythmeHtml(you, calendrier),
    forces: forcesHtml(you, calendrier).replace('<div class="result-section">', '<div class="result-section" data-bl="forces">'),
    impact: impactHtml(you, calendrier),
    vestiaire: `<div data-bl="vestiaire">${vestiaire}<div class="result-section"><h3>Infirmerie</h3>${injuries}</div></div>`,
  };
  const mesMatchs = tesMatchs(you, calendrier);
  const volets = {
    bilan: `<div class="bl-sauts-fond"><nav class="aln-sauts bl-sauts" aria-label="Le bilan">${BILAN_SAUTS.filter(([k]) => sections[k]).map(([k, mot]) => `<button type="button" class="aln-saut" data-bl-saut="${k}">${mot}</button>`).join('')}</nav></div>
      ${BILAN_SAUTS.filter(([k]) => sections[k]).map(([k]) => sections[k]).join('')}`,
    classement: `<div class="result-section">
        <h3>Classement général · ${nTeams} équipes, ${(nTeams * 82 / 2).toLocaleString('fr-CA')} matchs</h3>
        <div class="table-wrap classement-general"><table class="data">
          <thead><tr><th>Rang</th><th class="left">Équipe</th><th>PJ</th><th>V</th><th>D</th><th>DP</th><th>PTS</th><th>BP</th><th>BC</th><th>Diff</th></tr></thead>
          <tbody>${standings}</tbody>
        </table></div>
      </div>`,
    calendrier: calendrier.length ? `<div class="result-section" id="calendrierSection">
        <div class="seg cal-vues">${[['toi', `Tes ${mesMatchs.length} matchs`], ['ligue', 'La ligue, jour par jour']].map(([k, t], n) => `<button type="button" data-cal="${k}" class="${n ? '' : 'on'}" aria-pressed="${!n}">${t}</button>`).join('')}</div>
        <div data-cal-vue="toi">${mesMatchsHtml(mesMatchs)}</div>
        <div data-cal-vue="ligue" hidden>
          <div class="cal-barre">
            <button class="btn small" id="calPrev" title="Journée précédente" aria-label="Journée précédente">‹</button>
            <input type="range" id="calJour" min="1" max="${calendrier.length}" value="${calendrier.length}" aria-label="Journée">
            <span class="cal-titre" id="calTitre">Journée ${calendrier.length}</span>
            <button class="btn small" id="calNext" title="Journée suivante" aria-label="Journée suivante">›</button>
          </div>
          <div id="calHost">${calendrierHtml(calendrier, calendrier.length - 1)}</div>
        </div>
      </div>` : '',
    stats: stats ? `${tropheesHtml(stats, teams)}
      <div class="result-section">
        <h3>Statistiques de la ligue · tous les joueurs</h3>
        ${palmaresHtml(stats, 'saison')}
      </div>` : '',
    alignement: `<div class="result-section">
        <h3>Feuille de match des ${esc(nomDuClub())}</h3>
        ${rows}
      </div>`,
    ligue: voletNiveau(teams, FICHES_REELLES),
    series: `<div id="playoffsSection"></div>`,
  };

  /*
   * LE BILAN PREND L'ÉCRAN. JP : *jamais longue pages* ; *vraiment assurer
   * interface clean, facile à naviguer*. Le bilan est un frère du repêchage
   * DANS `#game`, et rien ne cachait le repêchage : on finissait sa saison et
   * la roulette, le tableau de bord et le vestiaire restaient au-dessus. Le
   * bilan mesurait 4,2 écrans à 390 px — dont 2,8 de repêchage qu'on
   * remontait pour revenir à rien. La classe suit le patron de `.banc-soir`, qui
   * cache déjà la roulette quand on passe derrière le banc.
   */
  document.getElementById('game')?.classList.add('bilan');
  $('resultHost').style.display = '';
  $('resultHost').innerHTML = `
    <div class="result">
      <div class="result-hero">
        <div class="hero-band ${rank === 1 ? 'or' : rank <= enSeries ? '' : 'out'}">
          ${rank === 1 ? '1er de la ligue' : rank <= enSeries ? `${rank}e de ${nTeams} · en séries` : `${rank}e de ${nTeams} · éliminé`}
        </div>
        ${rejouee ? `<div class="hero-rejouee" data-rejouee>Rejouée, hors palmarès${premiere ? ` · ta première saison avec cette équipe : ${premiere.W}-${premiere.L}-${premiere.OTL}, ${premiere.points} pts` : ''}</div>` : ''}
        <div class="score ${perfect ? 'perfect' : ''}"><span data-compte="bilan-v" data-compte-depart="0">${r.W}</span>-<span data-compte="bilan-d" data-compte-depart="0">${r.L}</span>-<span data-compte="bilan-dp" data-compte-depart="0">${r.OTL}</span></div>
        <div class="result-strip">
          <div class="rs-cell"><span class="k">PTS</span><b data-compte="bilan-pts" data-compte-depart="0">${r.points}</b></div>
          <div class="rs-cell"><span class="k">Rang</span><b><span data-compte="bilan-rang" data-compte-depart="${nTeams}">${rank}</span><small>/${nTeams}</small></b></div>
          <div class="rs-cell"><span class="k">BP</span><b data-compte="bilan-bp" data-compte-depart="0">${r.GF}</b></div>
          <div class="rs-cell"><span class="k">BC</span><b data-compte="bilan-bc" data-compte-depart="0">${r.GA}</b></div>
          <div class="rs-cell"><span class="k">Diff</span><b class="${r.GF - r.GA >= 0 ? 'pm-pos' : 'pm-neg'}">${r.GF - r.GA > 0 ? '+' : ''}${r.GF - r.GA}</b></div>
          <div class="rs-cell"><span class="k">Masse</span><b>${money(capUsed())}</b></div>
        </div>
      </div>

      <div class="result-actions">
        ${rank <= enSeries ? `<button class="btn gold" id="playoffsBtn">${ico('i-cup')}Jouer les séries</button>` : ''}
        <button class="btn" id="shareBtn" aria-label="Copier le résultat">${ico('i-copy')}<span>Copier<span class="mot-long"> le résultat</span></span></button>
        <button class="btn" id="replayBtn" aria-label="Rejouer la saison" title="Le même alignement, les mêmes clubs, d'autres dés">${ico('i-dice')}<span>Rejouer<span class="mot-long"> la saison</span></span></button>
        <button class="btn${rank <= enSeries ? '' : ' go'}" id="againBtn">Nouvelle partie</button>
      </div>

      ${ONGLETS_BILAN.map(o => `<div class="result-pane" data-volet="${o.cle}"${o.cle === 'bilan' ? '' : ' hidden'}>${volets[o.cle] || ''}</div>`).join('')}
    </div>`;

  brancherEntractes($('resultHost'));
  let rattrapage = 0;
  $('resultHost').querySelectorAll('[data-bl-saut]').forEach(b => { b.onclick = () => {
    const cible = $('resultHost').querySelector(`[data-bl="${b.dataset.blSaut}"]`);
    if (!cible) return;
    cible.scrollIntoView({ block: 'start', behavior: mouvementReduit() ? 'auto' : 'smooth' });
    // Ce qui arrive en retard au-dessus (un portrait, une fiche de la ligue) pousse le chapitre pendant le saut :
    // le saut fini, on rattrape d'un coup s'il n'est plus en haut (CI, graine dgj6wu : la machine lente l'y laissait en bas).
    // Un seul rattrapage à la fois : celui du chapitre d'avant ramenait la page sur lui quand on en touchait deux de suite.
    clearTimeout(rattrapage);
    rattrapage = setTimeout(() => { const r = cible.getBoundingClientRect(); if (r.top < -2 || r.top > innerHeight / 3) cible.scrollIntoView({ block: 'start' }); }, 900);
  }; });
  // LA FICHE SE COMPTE (S77) : la saison se révèle en 400 ms, du zéro à la
  // fiche finale, le rang du dernier au sien. Le texte du DOM est déjà le
  // vrai (js/mouvement.js) — seul ce qu'on voit roule.
  animerComptes($('resultHost'));
  suivreLesChapitres($('resultHost').querySelector('.bl-sauts'));
  // Les vraies fiches des adversaires arrivent des shards : le volet « La
  // ligue » se complète tout seul.
  if (teams.length > 1) chargerNiveau(teams);
  if (stats) brancherPalmares($('palm-saison'), stats, 'saison');

  if (calendrier.length) {
    const vues = $('calendrierSection');
    vues.querySelectorAll('[data-cal]').forEach(b => { b.onclick = () => {
      vues.querySelectorAll('[data-cal]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      vues.querySelectorAll('[data-cal-vue]').forEach(v => { v.hidden = v.dataset.calVue !== b.dataset.cal; });
    }; });
    const range = $('calJour');
    const montrerJour = j => {
      j = Math.max(1, Math.min(calendrier.length, j));
      range.value = j;
      $('calTitre').textContent = `Journée ${j}`;
      $('calHost').innerHTML = calendrierHtml(calendrier, j - 1);
    };
    range.oninput = () => montrerJour(Number(range.value));
    $('calPrev').onclick = () => montrerJour(Number(range.value) - 1);
    $('calNext').onclick = () => montrerJour(Number(range.value) + 1);
  }

  $('shareBtn').onclick = () => {
    const top = picked().slice().sort((a, b) => (b.pt ?? b.w ?? 0) - (a.pt ?? a.w ?? 0))[0];
    // Le texte se compose à l'INSTANT du clic, pas au rendu du bilan : les
    // séries se jouent après, et il dirait sinon toujours « pas de séries ».
    // LE PARTAGE DIT LA PREMIÈRE SAISON (JP, 21 déc. 2026) : sur une saison rejouée, la fiche de la première, si le
    // palmarès la garde encore ; sinon celle-ci, dite rejouée.
    const f = premiere || { W: r.W, L: r.L, OTL: r.OTL, points: r.points, rank, nTeams, series: null };
    const po = premiere ? (premiere.series || null) : G.lbId ? (lireSeriesHistorique(G.lbId)) : null;
    const txt = `🏒 Cap 82-0\n`
      + `Fiche : ${f.W}-${f.L}-${f.OTL} (${f.points} pts)${premiere ? ' · première saison de cette équipe' : rejouee ? ' · saison rejouée, hors palmarès' : ''}\n`
      + `Rang : ${f.rank === 1 ? '1er' : `${f.rank}e`} de ${f.nTeams}\n`
      + (po ? (po.coupe ? `🏆 Coupe Stanley — séries ${po.V}-${po.D}\n` : `Séries : ${po.ronde} (${po.V}-${po.D})\n`) : '')
      + (G.ligue && G.ligue.epoque ? `Saison : ${G.ligue.epoque}\n` : '')
      + `Masse salariale : ${money(capUsed())} / ${money(capMax())}\n`
      + `Vedette : ${top ? `${top.n} (${top.t} ${top.s})` : '—'}\n`
      + (po && po.coupe ? `Bats ça.` : `À ton tour de viser la Coupe.`);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(txt)
        .then(() => toast('Fiche copiée dans le presse-papier.'))
        .catch(() => toast('Copie impossible sur ce navigateur.', 'bad'));
    } else {
      toast('Copie impossible sur ce navigateur.', 'bad');
    }
  };

  if (rank <= enSeries) $('playoffsBtn').onclick = () => runPlayoffs(teams.slice(0, enSeries));
  // C'est LE moment où on change de format : le bouton ouvre l'écran.
  $('againBtn').onclick = () => ouvrirNouvellePartie();
  $('replayBtn').onclick = () => rejouerSaison();

  renderMain();
  // LE BILAN EST UN ONGLET, PAS UN BAS DE PAGE : on y VA, on n'y descend pas.
  // La barre du bas vient de changer d'entrées — la saison est jouée, donc on
  // la LIT : Bilan · Classement · Calendrier · Meneurs · Alignement.
  montrerPage('bilan');
}

/* =====================================================================
   Séries — match par match, avec sommaire
   ===================================================================== */

/* Les noms des rondes, selon combien il y en a : seize équipes en font quatre,
   huit en font trois (les ligues d'avant 1980 n'ont pas seize clubs). */
const RONDES_PAR_N = {
  4: ['Premier tour', 'Deuxième tour', 'Demi-finales', 'Finale de la Coupe Stanley'],
  3: ['Quarts de finale', 'Demi-finales', 'Finale de la Coupe Stanley'],
  2: ['Demi-finales', 'Finale de la Coupe Stanley'],
  1: ['Finale de la Coupe Stanley'],
};
let RONDES = RONDES_PAR_N[4];
/** Combien d'équipes vont en séries : seize, ou la plus grande puissance de deux qui tient dans la ligue. */
export function nombreEnSeries(nTeams) {
  return Math.min(16, 2 ** Math.floor(Math.log2(Math.max(2, nTeams))));
}

/**
 * Les séries, jouées match par match. Chaque match garde sa feuille — buts
 * avec leur instant, tirs par période, arrêts — et le sommaire s'ouvre d'un
 * clic.
 *
 * RIEN D'AVANCE (S79). JP : *tu devrais jamais simuler d'avance*. Le moteur
 * des séries (`creerSeries`, js/sim.js) ne joue un match qu'au moment où
 * l'écran le montre ; la ronde suivante naît quand la dernière série de la
 * ronde est décidée ; les statistiques des séries s'inscrivent à part match
 * après match. Une reprise (`opts.depuis`) rejoue jusqu'où on avait regardé,
 * pas plus.
 */
export function runPlayoffs(top16, opts = {}) {
  const host = $('playoffsSection');
  if (!host) return;
  RONDES = RONDES_PAR_N[Math.round(Math.log2(top16.length))] || RONDES_PAR_N[4];
  const decsSeries = (G.ligue && G.ligue.decisionsSeries) || [];
  const graineSeries = (G.ligue && G.ligue.graine) || 0;
  const S = creerSeries(top16, { ligue: (G.ligue && G.ligue.moteur) || null, graine: graineSeries, decisions: decsSeries, equipes: G.ligue ? G.ligue.teams : top16, des: G.ligue && G.ligue.des ? G.ligue.des.series : null });
  G.seriesMoteur = S;
  G.series = S.toutes;
  const vus = opts.depuis && opts.depuis.revele;
  if (vus) jouerSeriesVues(S, vus);
  const btn = $('playoffsBtn');
  // Les séries commencées, leur bouton s'efface et « Nouvelle partie » redevient le bouton principal (S74).
  if (btn) { btn.disabled = true; btn.hidden = true; }
  const encore = $('againBtn');
  if (encore) encore.classList.add('go');
  /*
   * UNE REPRISE QUI A DÉJÀ TOUT VU VA DROIT AU TABLEAU, comme une saison
   * reprise après sa dernière journée va droit au bilan.
   */
  if (vus && S.fini && S.toutes.every(x => (vus[x.i] || 0) >= x.feuilles.length)) {
    finDesSeries(S, host);
    return;
  }
  ouvrirEcranSeries(opts.depuis || null);
}

/*
 * LA FIN DES SÉRIES : le champion connu, la Coupe entre dans l'historique, le
 * tableau se dessine. Appelée quand le dernier match est joué ET montré — jamais
 * avant. La Coupe a déjà sonné, à l'écran du champion (js/saison.js).
 */
function finDesSeries(S, host) {
  while (!S.fini) jouerMatchSeries(S);
  const champion = S.champion;
  const n = S.nRondes;
  const toi = S.toi;
  if (toi && G.lbId) {
    const miennes = G.series.filter(x => x.A === toi || x.B === toi);
    let V = 0, D = 0;
    for (const x of miennes) {
      const mien = x.A === toi ? x.wA : x.wB, autre = x.A === toi ? x.wB : x.wA;
      V += mien; D += autre;
    }
    const derniere = miennes[miennes.length - 1];
    const coupe = champion === toi;
    majLeaderboard(G.lbId, {
      series: {
        coupe, V, D,
        rondes: miennes.length,
        // Le nom de la ronde où ça s'est arrêté, tel que le tableau l'appelle.
        ronde: coupe ? 'Coupe'
          : derniere ? `Éliminé — ${RONDES[derniere.ronde] || `ronde ${derniere.ronde + 1}`}`
          : 'Éliminé',
        contre: !coupe && derniere ? tagCourt(derniere.winner) : null,
      },
    });
  }
  dessinerTableauDesSeries(host, n, champion);
  // Le haut du bilan dit la fin de ton printemps : la Coupe en or, ou la ronde où ça s'est arrêté.
  const band = document.querySelector('#resultHost .hero-band');
  if (band && toi) {
    const miennes = (G.series || []).filter(x => x.A === toi || x.B === toi), derniere = miennes[miennes.length - 1];
    const coupe = champion === toi;
    if (coupe || derniere) {
      band.textContent = coupe ? '🏆 Champion de la Coupe Stanley' : `Éliminé — ${RONDES[derniere.ronde] || `ronde ${derniere.ronde + 1}`}`;
      band.classList.toggle('or', coupe);
      band.classList.toggle('out', !coupe);
    }
  }
}

/* L'écran des séries, sur le moteur EN MÉMOIRE : ouvrir, rouvrir après une décision, reprendre. */
function ouvrirEcranSeries(depuis = null) {
  const S = G.seriesMoteur, host = $('playoffsSection');
  if (!S || !host) return;
  ouvrirSeries({
    series: S.toutes, moteur: S, nRondes: S.nRondes, rondes: RONDES, you: S.toi,
    // Les compteurs de saison ne bougent pas pendant les séries (`cumulerSeries`) : l'écran peut la montrer.
    saison: { teams: (G.ligue ? G.ligue.teams : S.equipes), enSeries: 2 ** S.nRondes, calendrier: G.ligue ? G.ligue.calendrier : null },
    ctx: {
      esc, formatName, teamLabel, teamShort, tagCourt, logo: getTeamLogoHtml, band: getTeamBand, mug: headshotHtml,
      // Les séries se révèlent match par match, comme la saison : un nom
      // cliqué ne dit que les matchs déjà vus (mode 'jourSeries').
      fiche: (p, t, html) => lienJoueur(p, t, porteeRevele('series'), html),
    },
    depuis,
    onRevele: etat => { G.seriesVues = etat; saveGame(); },
    // Le tableau dessiné, on y va : il était en bas d'un bilan de 8 800 px (S74, l'agent de test).
    onTermine: () => {
      finDesSeries(S, host);
      requestAnimationFrame(() => host.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    },
  });
}

/** Le tableau complet des séries, toutes rondes, tous les matchs cliquables. */
/*
 * L'ARBRE DES SÉRIES. Un vrai tableau : les seize équipes aux deux bords,
 * les rondes qui convergent vers la finale au centre, le champion au-dessus.
 * Chaque nœud est une petite carte de pointage (deux rangées, le gagnant en
 * clair, ses victoires en or) et mène au détail de sa série, dessous. La
 * structure ne suppose rien de l'ordre des séries : on part de la finale et
 * on remonte, pour chaque équipe, la série qu'elle a gagnée à la ronde
 * d'avant. Sur téléphone l'arbre se balaie en largeur, comme un tableau.
 */
function arbreHtml(n, champion) {
  const finale = G.series.find(s => s.ronde === n - 1);
  if (!finale) return '';
  const nourrit = (s, t) => G.series.find(x => x.ronde === s.ronde - 1 && x.winner === t) || null;
  // Les colonnes d'un côté : [ronde n-2, ..., ronde 0], chacune dans l'ordre
  // vertical qui met les deux séries mères sous leur fille.
  const cote = (s, t) => {
    const colonnes = Array.from({ length: n - 1 }, () => []);
    const descendre = (x) => {
      if (!x) return;
      colonnes[n - 2 - x.ronde].push(x);
      descendre(nourrit(x, x.A));
      descendre(nourrit(x, x.B));
    };
    descendre(nourrit(s, t));
    return colonnes;
  };
  const gauche = cote(finale, finale.A), droite = cote(finale, finale.B);
  const noeud = (s, pos) => {
    const rangee = (t, w, vain) => `<span class="bk-row ${vain ? 'win' : 'lose'}">${getTeamLogoHtml(t.tag, 16, t)}<span class="bk-nom">${esc(tagCourt(t))}</span><b>${w}</b></span>`;
    const gagne = s.winner === s.A;
    return `<button type="button" class="bk-serie ${pos}${s.A.isPlayer || s.B.isPlayer ? ' you' : ''}" data-serie="${s.i}" aria-haspopup="dialog" title="${esc(teamShort(s.A))} — ${esc(teamShort(s.B))} : le détail de la série">
      ${rangee(s.A, s.wA, gagne)}${rangee(s.B, s.wB, !gagne)}</button>`;
  };
  const colonne = (liste, pos, r) => `<div class="bk-col ${pos}" data-ronde="${r}"><div class="bk-ronde">${esc(RONDES[r] ? RONDES[r].replace('Finale de la Coupe Stanley', 'Finale') : `Ronde ${r + 1}`)}</div><div class="bk-noeuds">${liste.map(s => noeud(s, pos)).join('')}</div></div>`;
  const colsG = gauche.slice().reverse().map((l, k) => colonne(l, 'g', k)).join('');
  const colsD = droite.map((l, k) => colonne(l, 'd', n - 2 - k)).join('');
  return `<div class="bracket-scroll"><div class="bracket" style="--rondes:${n}">
    ${colsG}
    <div class="bk-col finale"><div class="bk-ronde">Finale</div><div class="bk-noeuds">
      <div class="bk-champion">${getTeamLogoHtml(champion.tag, 34, champion)}<span class="bk-champ-mot">Champion</span><b>${esc(teamShort(champion))}</b></div>
      ${noeud(finale, 'f')}</div></div>
    ${colsD}
  </div></div>`;
}

function dessinerTableauDesSeries(host, n, champion) {
  let html = `<div class="result-section"><h3>${ico('i-cup')}Séries éliminatoires</h3>
    ${arbreHtml(n, champion)}
    <div class="champion">
      <h3>Champion de la Coupe Stanley</h3>
      <div class="champ-name">${getTeamLogoHtml(champion.tag, 30, champion)} ${esc(teamLabel(champion))}</div>
      <p>${champion.isPlayer ? `Les ${esc(nomDuClub())} soulèvent la Coupe${G.ligue && G.ligue.epoque ? ` de ${esc(G.ligue.epoque)}` : ''}. 🏆` : `Les ${esc(nomDuClub())} sont tombés en chemin${G.ligue && G.ligue.epoque ? ` en ${esc(G.ligue.epoque)}` : ''}. Retour à la planche à dessin.`}</p>
    </div>`;
  for (let r = 0; r < n; r++) {
    const dedans = G.series.filter(s => s.ronde === r);
    html += `<div class="series-round"><h4>${esc(RONDES[r] || `Ronde ${r + 1}`)}</h4><div class="series-grid">`;
    for (const s of dedans) html += serieHtml(s);
    html += '</div></div>';
  }
  html += '</div>';

  // Les statistiques des séries, à part de celles de la saison : les seize
  // équipes, tous ceux qui ont joué un match. Le titre dit lesquelles.
  const equipes = [...new Set(G.series.flatMap(s => [s.A, s.B]))];
  const statsSeries = leagueStats(equipes, 'series');
  html += `<div class="result-section">
    <h3>Statistiques des séries · à part de la saison</h3>
    <div class="cal-grille equipes-series">${equipes.map(t => `<div class="cal-match"><div class="cal-eq${t.isPlayer ? ' toi' : ''}">${getTeamLogoHtml(t.tag, 16, t)}${lienEquipe(t, 'series', `<span>${esc(teamLabel(t))}</span>`)}<b>${t.po ? `${t.po.W}-${t.po.L + t.po.OTL}` : ''}</b></div></div>`).join('')}</div>
    ${palmaresHtml(statsSeries, 'series')}
  </div>`;

  host.innerHTML = html;
  // Au téléphone l'arbre se balaie en largeur : il s'ouvrait sur la moitié de
  // gauche, même quand ta formation jouait à droite (QA S74b). Il s'ouvre sur
  // TA moitié — en x seulement, la page reste où elle est.
  const balai = host.querySelector('.bracket-scroll');
  const tienne = balai && balai.querySelector('.bk-serie.you');
  if (tienne) requestAnimationFrame(() => {
    if (balai.scrollWidth <= balai.clientWidth) return;
    const a = balai.getBoundingClientRect(), b = tienne.getBoundingClientRect();
    balai.scrollLeft += (b.left + b.width / 2) - (a.left + a.width / 2);
  });
  // L'arbre et les rangées ouvrent la même fenêtre.
  host.querySelectorAll('.bk-serie, .series').forEach(b => {
    b.onclick = () => montrerSerie(Number(b.dataset.serie));
  });
  brancherPalmares($('palm-series'), statsSeries, 'series');
  // Le volet des séries vient de se remplir, donc son onglet existe : la
  // barre le découvre en se rebâtissant, et on l'ouvre.
  montrerPage('series');
}

/** Le tag et l'année courte : « MTL '76 », ce qui tient dans une carte. */
export const tagCourt = t => t.isPlayer ? courtDuClub() : `${t.tag}${t.season ? ` '${t.season.slice(2, 4)}` : ''}`;

/**
 * Une carte de match, dans le langage des cartes de pointage : un bandeau
 * coloré qui dit ce qu'on regarde, les deux écussons, puis les deux lignes
 * de pointage — le gagnant en clair, le perdant en gris. Le bandeau porte
 * la couleur, jamais le texte de la carte : c'est la même règle que pour
 * les couleurs d'équipe.
 */
function matchCardHtml(s, f, i) {
  // Le bandeau porte une information, pas une décoration : l'or marque le
  // match qui a réglé la série, le rose celui qui est allé en prolongation.
  const decisif = i === s.feuilles.length - 1;
  const ton = decisif ? 'or' : f.ot ? 'ot' : '';
  const titre = f.ot ? `M${i + 1} · prolongation` : `Match ${i + 1}`;
  const ligne = (t, buts, gagne) => `<span class="mcard-row ${gagne ? 'win' : 'lose'}">
      <span class="mcard-eq">${esc(tagCourt(t))}</span><b>${buts}</b></span>`;
  return `<button class="mcard ${ton}${f.ot ? ' ot' : ''}" data-match="${i}"
    title="Sommaire du match ${i + 1}">
    <span class="mcard-top">${esc(titre)}</span>
    <span class="mcard-body">
      <span class="mcard-logos">${getTeamLogoHtml(s.A.tag, 34, s.A)}${getTeamLogoHtml(s.B.tag, 34, s.B)}</span>
      <span class="mcard-rows">
        ${ligne(s.A, f.gfA, f.vainqueur === 'A')}
        ${ligne(s.B, f.gfB, f.vainqueur === 'B')}
      </span>
      <span class="mcard-foot">${tirsTotal(f, 'A')} — ${tirsTotal(f, 'B')} tirs</span>
    </span>
  </button>`;
}

/** Une série, une rangée : les deux clubs et le compte. La toucher ouvre sa fenêtre (`montrerSerie`). */
function serieHtml(s) {
  // Le nom peut passer à la ligne, jamais au milieu de l'année.
  const club = t => `<span class="serie-club${t === s.winner ? '' : ' lose'}">${getTeamLogoHtml(t.tag, 22, t)}<span>${esc(teamShort(t)).replace(/\d{4}-\d{2}$/, '<span class="serie-an">$&</span>')}</span></span>`;
  return `<button type="button" class="series${s.A.isPlayer || s.B.isPlayer ? ' you' : ''}" data-serie="${s.i}" aria-haspopup="dialog">${club(s.A)}<b>${s.wA}–${s.wB}</b>${club(s.B)}</button>`;
}

/** Une série dans la fenêtre : les noms complets, son récit, et chaque match cliquable vers son sommaire. */
function montrerSerie(i) {
  const s = G.series[i];
  const gagne = s.winner === s.A, wM = Math.max(s.wA, s.wB), wR = Math.min(s.wA, s.wB);
  const nomV = teamShort(s.winner), nomP = teamShort(gagne ? s.B : s.A);
  // Mené 3-1 puis gagnant : la feuille dit la série après chaque match, vue du club A.
  const mene31 = s.feuilles.some(f => f.serie === (gagne ? '1-3' : '3-1'));
  const { bulletin } = panelDe({ serie: { meneur: nomV, retard: nomP, wM, wR, joues: s.feuilles.length, ot: !!s.feuilles.at(-1).ot, fini: true, remonte31: mene31 } }, `${s.i}|${nomV}|${nomP}`);
  const corps = $('gameModalBody');
  $('gameModalTitle').textContent = RONDES[s.ronde] || `Ronde ${s.ronde + 1}`;
  const rangee = (t, w) => `<div class="series-row ${t === s.winner ? 'win' : 'lose'}">${teamCell(t, 22)}<b>${w}</b></div>`;
  corps.innerHTML = `${rangee(s.A, s.wA)}${rangee(s.B, s.wB)}
    <div class="serie-recit">${esc(recitDeSerie(wM, wR, nomV, nomP, s.feuilles))}</div>
    ${bulletin ? `<div class="serie-bulletin">${esc(bulletin)}</div>` : ''}
    <p class="series-legende"><span class="lg lg-or">or</span> le match qui a réglé la série ·
      <span class="lg lg-ot">rose</span> réglé en prolongation</p>
    <div class="serie-games">${s.feuilles.map((f, k) => matchCardHtml(s, f, k)).join('')}</div>`;
  corps.scrollTop = 0;
  openModal('gameModal');
  corps.querySelectorAll('.mcard').forEach(b => {
    b.onclick = () => showGameModal(i, Number(b.dataset.match));
  });
}

/** Le sommaire d'un match de séries : le compte d'avant vient des rondes d'avant et des matchs d'avant. */
function showGameModal(iSerie, iMatch) {
  const s = G.series[iSerie];
  if (!s) return;
  const avant = compterFeuilles(G.series.filter(x => x.ronde < s.ronde).flatMap(x => x.feuilles));
  compterFeuilles(s.feuilles.slice(0, iMatch), avant);
  sommaireDeMatch({
    f: s.feuilles[iMatch], A: s.A, B: s.B, mode: porteeRevele('series'), avant,
    titre: `Match ${iMatch + 1}`, pied: `après ${iMatch + 1} match${iMatch ? 's' : ''} : ${s.feuilles[iMatch].serie}`,
  });
  const retour = document.createElement('button');
  retour.type = 'button'; retour.className = 'btn serie-retour'; retour.textContent = '‹ Toute la série';
  retour.onclick = () => montrerSerie(iSerie);
  $('gameModalBody').prepend(retour);
}

/** Le sommaire d'un match de saison, depuis le calendrier : le compte d'avant, ce sont les journées d'avant. */
function sommaireDeSaison(jour, k, soir = {}) {
  const cal = G.ligue && G.ligue.calendrier;
  const m = cal && cal[jour] && cal[jour][k];
  if (!m || !m.feuille) return;
  const avant = compterFeuilles(cal.slice(0, jour).flat().map(x => x.feuille));
  // La fiche du club suivi (ou de A) après ce match : les feuilles jusqu'à ce jour, lues sur leur vainqueur.
  const suivi = m.B.isPlayer ? m.B : m.A;
  const fiche = { v: 0, d: 0, pr: 0 };
  for (const x of cal.slice(0, jour + 1).flat()) {
    if (!x || !x.feuille || (x.A !== suivi && x.B !== suivi)) continue;
    const gagne = x.feuille.vainqueur === (x.A === suivi ? 'A' : 'B');
    if (gagne) fiche.v++; else if (x.feuille.ot) fiche.pr++; else fiche.d++;
  }
  sommaireDeMatch({ f: m.feuille, A: m.A, B: m.B, mode: porteeRevele('saison'), avant, titre: `Journée ${jour + 1}`, pied: 'saison régulière', fiche, jour, ...soir });
}

// Tout ce qui porte `data-sommaire` ouvre un sommaire : « saison|jour|k »
// ou « series|iSerie|iMatch ». Un seul écouteur, comme pour les fiches.
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-sommaire]');
  if (!el || ev.target.closest('.lien-joueur, .lien-equipe')) return;
  const [quoi, a, b] = el.dataset.sommaire.split('|');
  if (quoi === 'saison') sommaireDeSaison(Number(a), Number(b));
  else if (quoi === 'series') showGameModal(Number(a), Number(b));
});
// « Plus de détails » : un bouton montre ou cache ce que le sommaire garde dessous (`.som-extra`).
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-som-plus]');
  const racine = b && b.closest('.som-racine');
  if (!racine) return;
  const ouvert = racine.classList.toggle('som-plus');
  b.setAttribute('aria-expanded', String(ouvert));
  b.textContent = ouvert ? 'Moins de détails' : 'Plus de détails';
  racine.querySelectorAll('.entracte').forEach(d => d._ajuster && d._ajuster());
});
document.addEventListener('keydown', ev => {
  if (ev.key !== 'Enter' && ev.key !== ' ') return;
  const el = ev.target.closest && ev.target.closest('[data-sommaire]');
  if (!el) return;
  ev.preventDefault();
  el.click();
});

/* « 1er », « 12e » : le rang d'un but ou d'une passe. */

/** La clé `data-sommaire` d'une feuille, qu'elle vienne du calendrier ou des séries ; null sinon. */
export function cleDeSommaire(feuille) {
  if (!feuille) return null;
  const cal = G.ligue && G.ligue.calendrier;
  if (cal) for (let j = 0; j < cal.length; j++) {
    const k = cal[j].findIndex(m => m.feuille === feuille);
    if (k >= 0) return `saison|${j}|${k}`;
  }
  for (const s of G.series || []) {
    const k = s.feuilles.indexOf(feuille);
    if (k >= 0) return `series|${s.i}|${k}`;
  }
  return null;
}

/**
 * Le sommaire d'un match : buts période par période, tirs, gardiens, récit.
 * `avant` est le compte des feuilles d'avant ce match (compterFeuilles), pour
 * dire « (12e) » après le marqueur et chaque passeur — le rang du but ou de
 * la passe dans la saison ou dans les séries, comme au tableau indicateur.
 */
/**
 * « TON BUILD CE SOIR » : ce qui jouait ta formation ce soir-là (les événements d'une vieille partie)
 * et ce que le match a donné, contre ta moyenne d'avant et contre la ligue.
 * Ce que chaque carte a fait se dit juste dessous (`saillantsHtml`).
 */
function buildDuSoirHtml(f, A, B, jour) {
  const toi = A.isPlayer ? A : B.isPlayer ? B : null;
  if (!toi || !Number.isFinite(jour) || !G.ligue) return '';
  const matchs = matchsJoues(G.ligue.calendrier);
  const moi = profilDuClub(matchs, toi, { avant: jour }), lig = profilDeLigue(matchs, toi, { avant: jour });
  const b = buildDuSoir(toi, jour);
  const groupes = b.effets.length ? `<p><b>Événements</b> : ${b.effets.map(esc).join(' · ')}</p>` : '';
  const lignes = ecartsDuSoir(f, A.isPlayer ? 'A' : 'B', moi, lig).map(r => ({
    k: r.nom, v: `${dire(r.soir, 0)}${r.moyenne != null ? ` · toi ${dire(r.moyenne)}` : ''}${r.ligue != null ? ` · ligue ${dire(r.ligue)}` : ''}`,
  }));
  return `<div class="som-build"><div class="som-per-head"><span>Tes choix ce soir</span>${moi ? `<span class="som-tirs">moyenne : ${moi.n} match${moi.n > 1 ? 's' : ''} d'avant</span>` : ''}</div>
    ${buildVide(b) ? '<p>Rien de réglé de ta part ce soir.</p>' : groupes}${liste(lignes)}
    </div>`;
}

/*
 * LES FAITS SAILLANTS (JP, 23 oct. : *la section résumé, décidé, différences, plus en texte style SportsCenter*). Un
 * segment, comme à la télé : la manchette, le récit, puis la clé — ce qui a décidé (js/recit.js) sans redire le récit,
 * et ce que tes choix ont changé (js/causes.js : le pointage sans chacun de tes groupes, quand il l'aurait changé).
 * Le tir par tir et le fil complet suivent dessous, toujours visibles. Chaque chiffre se recompte dans la feuille.
 */
const MAX_TIRS = 8;
function saillantsHtml(f, A, B, pm, court = false) {
  const dit = pm.resume.join(' ');
  const neuf = x => (x.cle === 'tirs' ? !/aux tirs|tiré|lancé/i.test(dit)
    : x.cle === 'an' ? !/avantage|jeu de puissance/i.test(dit)
      : x.nom ? !dit.includes(nomCourt(x.nom)) : true);
  const decide = ceQuiADecide(f, teamShort(A), teamShort(B)).filter(neuf).map(x => x.txt);
  const moi = A.isPlayer ? 'A' : B.isPlayer ? 'B' : null;
  const r = moi && causesDuMatch(f, moi);
  const reel = moi ? `${moi === 'A' ? f.gfA : f.gfB}-${moi === 'A' ? f.gfB : f.gfA}` : '';
  const buts = n => `${Math.abs(n)} but${Math.abs(n) > 1 ? 's' : ''}`;
  const sans = (r ? r.sans.filter(x => x.ecart && (!court || x.change)) : []).map(x => (x.change
    ? `Sans ${x.mot}, c'était ${x.moi}-${x.eux} au lieu de ${reel} : ${x.ecart > 0 ? 'ils ont fait le résultat' : 'ils ont coûté le résultat'}.`
    : `Sans ${x.mot}, c'était ${x.moi}-${x.eux} : ${x.ecart > 0 ? 'un coup de pouce' : 'un frein'} de ${buts(x.ecart)}.`));
  const cle = (court ? [...decide, ...sans].slice(0, 2) : [...decide, ...sans]).join(' ');
  // Les tirs changés : les buts d'abord si la liste déborde, puis dans l'ordre du match.
  const tirs = !r ? [] : r.tirs.length > MAX_TIRS ? r.tirs.filter(t => t.but).concat(r.tirs.filter(t => !t.but)).slice(0, MAX_TIRS).sort((a, b) => a.instant - b.instant) : r.tirs;
  const parTir = tirs.map(t => `<li class="${t.aide ? 'bon' : 'prix'}">${esc(t.texte)}.</li>`).join('');
  // EN COURT (le Rogue ; JP, 3 déc. 2026 : *réduire à ce qui est vraiment pertinent et fun*) : la manchette et la clé, en deux
  // phrases au plus, le « Sans… » seulement quand il change le résultat. Le tir par tir et le fil complet, le direct les a montrés.
  if (court) return pm.resume.length || cle ? `<div class="som-saillants">${pm.resume.length ? `<p class="som-manchette">${esc(pm.resume[0])}</p>` : ''}${cle ? `<p class="som-cle">${esc(cle)}</p>` : ''}</div>` : '';
  if (!pm.resume.length && !cle && !parTir) return '';
  return `<div class="som-saillants"><div class="som-per-head"><span>Les faits saillants</span></div>
    ${pm.resume.length ? `<p class="som-manchette">${esc(pm.resume[0])}</p>${pm.resume.length > 1 ? `<p>${esc(pm.resume.slice(1).join(' '))}</p>` : ''}` : ''}
    ${cle ? `<p class="som-cle">${esc(cle)}</p>` : ''}
    ${parTir ? `<div class="som-detail"><div class="som-per-head"><span>Tir par tir</span></div><ul>${parTir}</ul></div>` : ''}
    ${pm.sections.length ? `<div class="som-detail"><div class="som-per-head"><span>Le fil complet du match</span></div>${pm.sections.map(sec => `<div class="som-per-head"><span>${esc(sec.titre)}</span></div>${sec.lignes.map(x => `<p>${esc(x)}</p>`).join('')}`).join('')}</div>` : ''}
  </div>`;
}

/*
 * LE SOMMAIRE EN HTML : { enTete, corps, parts }. La fenêtre du 82-0 ouvre `corps` (`sommaireDeMatch`) ; le Rogue range ses
 * `parts` (le pointage, les trois étoiles, les périodes, les chiffres du match, la glace, les faits saillants, les gardiens,
 * la feuille) dans les vues de la scène du résultat (JP, 25 nov. 2026 : *je m'ennuie de l'ancien moteur de match, avec stats
 * super détaillées*). `lien(p, t, html)` : ce qu'un nom devient (sans lui, le bouton qui ouvre sa fiche).
 */
export function sommaireHtml({ f, A, B, mode = 'series', avant = new Map(), titre = '', pied = '', fiche = null, jour = null, apres = '', lien = null, court = false, premierClub = A, passifs = false }) {
  const sesPassifs = passifs ? passifsDesButs(f) : new Map();   // le 82-0 (js/passifs.js) : le nom, jamais le résultat
  const nomLie = (p, t, html = null) => (lien ? lien(p, t, html ?? formatName(p.n)) : lienJoueur(p, t, mode, html));
  const tirsA = tirsTotal(f, 'A'), tirsB = tirsTotal(f, 'B');
  const compte = new Map();
  const rang = (p, cle) => { const c = avant.get(p); const k = `${cle}|${getPlayerKey(p)}`; compte.set(k, (compte.get(k) || 0) + 1); return (c ? c[cle] : 0) + compte.get(k); };
  // Les buts se comptent dans l'ordre du temps, quelle que soit la période affichée.
  const rangs = new Map();
  let ptA = 0, ptB = 0;
  for (const b of f.buts.slice().sort((x, y) => x.instant - y.instant)) {
    if (b.cote === 'A') ptA++; else ptB++;
    rangs.set(b, { g: b.marqueur ? rang(b.marqueur, 'g') : 0, a: (b.passeurs || []).map(p => rang(p, 'a')), pt: `${ptA}-${ptB}` });
  }

  /*
   * UNE TOURNURE NE SE RÉPÈTE PAS DANS LE MÊME MATCH. Les phrases de but
   * sont tirées d'une banque finie : à six buts, deux d'entre eux tombaient
   * sur « sur une passe transversale parfaite », et la deuxième lecture
   * décrédibilisait la première. La deuxième s'efface donc — le but, lui,
   * garde sa ligne de sommaire.
   */
  const ditesDeja = new Set();
  const recitUnique = b => {
    const t = recitDeBut(b);
    if (ditesDeja.has(t)) return '';
    ditesDeja.add(t);
    return t;
  };

  /*
   * L'HEURE D'UN BUT EST CELLE DU DIRECT : le temps qu'il reste à la période
   * (`tempsRestant`). JP : *le sommaire post match et ce que je voyais dans
   * le match, les buts sont pas au même moment* — le sommaire donnait le temps
   * écoulé (07:26) du but que le direct avait montré à 12:34.
   */
  const incidents = [];
  const parPeriode = [1, 2, 3, 4].map(per => {
    const buts = f.buts.filter(b => periodeDe(b.instant) === per).map(b => ({ ...b, type: 'but', rang: rangs.get(b) }));
    const punitions = (f.punitions || []).filter(x => periodeDe(x.instant) === per).map(x => ({ ...x, type: 'punition' }));
    // Les blessures du soir (S80), au même moment que le direct les a racontées.
    const blessures = (f.blessures || []).filter(x => periodeDe(x.instant) === per).map(x => ({ ...x, type: 'blessure' }));
    // Le jeu physique (1.0) : coups marquants, bagarres, mêlées, aux mêmes instants que le direct. Les blocs (oct. 2026)
    // ne se racontent pas un à un : ils sont dans la feuille complète, dessous.
    const physique = (f.physique || []).filter(x => periodeDe(x.instant) === per && (x.type === 'coup' || x.type === 'bagarre' || x.type === 'melee'));
    if (per === 4 && !buts.length && !(court && f.ot)) return '';
    const items = [...buts, ...punitions, ...blessures, ...physique].sort((x, y) => x.instant - y.instant);
    const ligne = b => {
      const t = b.cote === 'A' ? A : B;
      // Chaque nom ouvre la fiche avec ses statistiques des SÉRIES.
      const lien = p => nomLie(p, t, `<strong>${formatName(p.n)}</strong>`);
      const r = b.rang || { g: 0, a: [] };
      if (b.type === 'blessure') {
        return `<div class="som-but som-pun som-bless som-extra">
          <span class="som-tps">${tempsRestant(b.instant, f.otLongue)}</span>
          <span class="som-eq">${getTeamLogoHtml(t.tag, 13, t)}</span>
          <span class="som-qui">🚑 Blessure${b.joueur ? ` : ${lien(b.joueur)}` : ''}, ${esc(motDeBlessure(b.genre))} · absent ${b.matchs} match${b.matchs > 1 ? 's' : ''}</span>
        </div>`;
      }
      if (b.type === 'coup' || b.type === 'bagarre' || b.type === 'melee') {
        const autre = b.cote === 'A' ? B : A;
        const lienAutre = p => nomLie(p, autre, `<strong>${formatName(p.n)}</strong>`);
        const texte = b.type === 'coup' ? `${lien(b.joueur)} écrase ${lienAutre(b.cible)}`
          : b.type === 'bagarre' ? `Bagarre ${nomLie(b.joueur, A, `<strong>${formatName(b.joueur.n)}</strong>`)} — ${nomLie(b.cible, B, `<strong>${formatName(b.cible.n)}</strong>`)}${b.gagnant ? ` · ${esc(phraseDeClubs("{le V} l'{V:emporte|emportent}", { V: teamShort(b.gagnant === 'A' ? A : B) }))}` : ' · match nul'} · ${b.minutes} min chacun`
          : `Mêlée ${nomLie(b.joueur, A, `<strong>${formatName(b.joueur.n)}</strong>`)} — ${nomLie(b.cible, B, `<strong>${formatName(b.cible.n)}</strong>`)} · ${b.minutes} min chacun`;
        return `<div class="som-but som-pun som-extra som-${b.type}${b.type === 'bagarre' && b.gagnant ? ` som-gagne-${b.gagnant.toLowerCase()}` : ''}">
          <span class="som-tps">${tempsRestant(b.instant, f.otLongue)}</span>
          <span class="som-eq">${b.type === 'coup' ? getTeamLogoHtml(t.tag, 13, t) : `${getTeamLogoHtml(A.tag, 13, A)}${getTeamLogoHtml(B.tag, 13, B)}`}</span>
          <span class="som-qui">${texte}</span>
        </div>`;
      }
      if (b.type === 'punition') {
        return `<div class="som-but som-pun som-extra">
          <span class="som-tps">${tempsRestant(b.instant, f.otLongue)}</span>
          <span class="som-eq">${getTeamLogoHtml(t.tag, 13, t)}</span>
          <span class="som-qui">Punition${b.joueur ? ` à ${lien(b.joueur)}` : ''} · ${b.minutes} min${b.butAN ? ' · écourtée par le but' : ''}</span>
        </div>`;
      }
      const aides = b.passeurs.length
        ? `<span class="som-aides">${b.passeurs.map((p, k) => `${nomLie(p, t, esc(p.n))} <span class="som-xe">(${ordF(r.a[k] || 0)})</span>`).join(', ')}</span>`
        : '<span class="som-aides sans">sans aide</span>';
      const situation = b.an ? '<span class="som-sit an">AN</span>' : b.dn ? '<span class="som-sit dn">DN</span>' : '';
      const pointage = `<span class="som-pt">${r.pt}</span>`;
      return `<div class="som-but but-eq" style="${varsEquipe(getTeamBand(t.tag, t))}">
        <span class="som-tps">${tempsRestant(b.instant, f.otLongue)}</span>
        <span class="som-eq">${getTeamLogoHtml(t.tag, 13, t)}</span>
        <span class="som-qui"><span class="rond-visage som-visage" aria-hidden="true">${headshotHtml(b.marqueur)}</span>${situation}${lien(b.marqueur)} <span class="som-xe">(${ord(r.g)})</span> ${aides}${court ? '' : pointage}</span>${court ? pointage : ''}
        <span class="som-recit som-extra">${esc(recitUnique(b))}</span>
        ${(c => (c ? `<span class="som-cause som-extra">Décisif : ${esc(c)}.</span>` : ''))(causeDuBut(b))}
        ${sesPassifs.has(b) ? `<span class="som-cause som-extra">${esc(motDuPassif(sesPassifs.get(b)))}.</span>` : ''}
      </div>`;
    };
    const periode = liste => `<div class="som-per">
      <div class="som-per-head"><span>${esc(NOM_PERIODE[per])}</span>
        <span class="som-tirs">tirs ${f.tirs.A[per]} — ${f.tirs.B[per]}</span></div>
      ${liste.map(ligne).join('') || '<div class="som-vide">Aucun but.</div>'}</div>`;
    if (!court) return periode(items);
    // Le Rogue ouvre les buts et les chiffres côte à côte : une seule occurrence de chaque nom et de chaque fait.
    const autres = items.filter(x => x.type !== 'but');
    if (autres.length) incidents.push(periode(autres));
    return periode(items.filter(x => x.type === 'but'));
  }).join('');

  const gard = (g, arrets, tirs, t) => g
    ? `<div class="som-gard"><span>${nomLie(g, t)}</span><span>${pluriel(arrets, 'arrêt')} sur ${tirs}</span></div>`
    : '';
  /*
   * LA FEUILLE DE MATCH COMPLÈTE (oct. 2026 ; JP : *rendre visible ce qu'on compte*). Les patineurs des deux clubs, ce
   * que la feuille compte de chacun ce soir-là : ses minutes, ses buts, ses passes, ses points, son +/−, ses tirs, ses
   * mises en échec, ses blocs, ses punitions. Comptés des événements de cette feuille seule (`compterFeuilles`), au
   * caractère près les mêmes que le direct. Une feuille d'avant (sans `alignes`) n'en a pas.
   */
  const feuilleDuMatch = () => {
    if (!f.alignes || !f.alignes.A || !f.alignes.B) return '';
    const cpt = compterFeuilles([f]);
    // Le +/− ne se montre que si la feuille le porte : un match du Rogue, que le moteur ne suit pas joueur par joueur, ne note pas qui était sur la glace à chaque but.
    const avecPM = f.buts.some(b => b.pour || b.contre);
    const table = (cote, t) => {
      const minutes = (f.minutes && f.minutes[cote]) || {};
      const rangs = (f.alignes[cote] || []).map(p => ({ p, c: cpt.get(p) || {}, tg: minutes[getPlayerKey(p)] || 0 }))
        .sort((x, y) => (estD(x.p) - estD(y.p)) || (y.tg - x.tg));
      // D'un seul match, comme à la LNH : les minutes et les secondes, un +/− entier (jamais la moyenne de `pmMatch`).
      const td = v => `<td>${v}</td>`, minutesSec = x => { const s = Math.round(x * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
      const club = `${getTeamLogoHtml(t.tag, 15, t)} <b>${esc(teamShort(t))}</b>`;
      const titreClub = court ? '' : `<div class="som-feuille-club" style="${varsEquipe(getTeamBand(t.tag, t))}">${club}</div>`;
      return `${titreClub}
        <div class="jr-scroll"><table class="jr-table som-feuille-table">
          <thead><tr><th class="jr-col-nom">${court ? `<span class="som-feuille-club">${club}</span>` : 'Joueur'}</th><th>TG</th><th>B</th><th>A</th><th>PTS</th>${avecPM ? '<th>+/−</th>' : ''}<th>T</th><th>MÉ</th><th>BL</th><th>PUN</th></tr></thead>
          <tbody>${rangs.map(({ p, c, tg }) => `<tr${estD(p) ? ' class="som-feuille-def"' : ''}><td class="jr-col-nom">${nomLie(p, t, formatName(p.n))}</td>${td(tg ? minutesSec(tg) : '—')}${td(c.g || 0)}${td(c.a || 0)}${td(c.pts || 0)}${avecPM ? td(signe(c.pm || 0).replace('-', '−')) : ''}${td(c.sh || 0)}${td(c.coups || 0)}${td(c.blocs || 0)}${td(c.pim || 0)}</tr>`).join('')}</tbody>
        </table></div>`;
    };
    return `<div class="som-per som-feuille">
      <div class="som-per-head"><span>La feuille</span><span class="som-tirs">patineurs · glisse pour tout voir</span></div>
      ${premierClub === B ? table('B', B) + table('A', A) : table('A', A) + table('B', B)}
    </div>`;
  };

  /* Le titre ne répète pas le pointage : les deux lignes juste dessous le
     donnent, avec les écusson et les tirs. Trois lignes de titre sur un
     téléphone repoussaient le sommaire sous le pli pour rien. */
  const enTete = `${esc(titre)} · ${esc(teamShort(A))} — ${esc(teamShort(B))}`
    + (f.fusillade ? ' <span class="som-ot">tirs de barrage</span>' : f.ot ? ` <span class="som-ot">${f.periodesOT > 1 ? `${f.periodesOT}e ` : ''}prolongation</span>` : '');
  // LES CARTONS D'ABORD, PAS UNE PHRASE. Le sommaire s'ouvrait sur un résumé
  // écrit ; les trois étoiles et le tableau du match disent la même chose en
  // chiffres, et ne se répètent pas d'un match à l'autre.
  const cartons = cartesDeMatch({ f, A, B, ctx: { teamShort, fiche: nomLie } });
  const etoiles = cartons.filter(c => c.kicker === 'Les trois étoiles'), tableauDuMatch = cartons.filter(c => c.kicker !== 'Les trois étoiles');
  /*
   * LE SOMMAIRE SIMPLE (JP, 31 oct. : *plus simple c'est mieux, quitte à jouter détails toggleable*) : le pointage, ce
   * que le soir a changé, les trois étoiles et les buts avec le pointage qui monte, comme à l'exhibition. Tout le
   * reste — le tableau du match, la glace, tes choix, les faits saillants, les récits et les causes, les punitions et
   * les blessures, les gardiens, la feuille — attend sous « Plus de détails » (`.som-extra`).
   */
  const pointage = (t, buts, tirs) => {
    const club = court ? teamCell(t, 36, teamShort(t).replace(/ (?:19|20)(\d\d-\d\d)$/, ' $1')) : teamCell(t);
    const bande = court ? 'class="som-ligne"' : `class="som-ligne som-ligne-eq" style="${varsEquipe(getTeamBand(t.tag, t))}"`;
    return `<div ${bande}><span>${club}</span><span>${buts}</span><span>${pluriel(tirs, 'tir')}</span></div>`;
  };
  const parts = {
    lignes: `<div class="som-lignes">${pointage(A, f.gfA, tirsA)}${pointage(B, f.gfB, tirsB)}</div>`,
    etoiles: deck(etoiles, { cle: 'match' }),
    periodes: parPeriode,
    incidents: incidents.join(''),
    tableau: deck(tableauDuMatch, { cle: 'match-tableau' }),
    // Une feuille de match gardée par le Rogue (`reduite`, js/run.js) n'a plus chaque lancer : ni carte des tirs, ni faits saillants.
    glace: f.reduite ? '' : glaceDuMatchHtml(f, { couleurs: { A: getTeamBand(A.tag, A).duel, B: getTeamBand(B.tag, B).duel } }),
    saillants: f.reduite ? '' : saillantsHtml(f, A, B, apresMatch(f, { eq: teamShort(B.isPlayer ? B : A), autre: teamShort(B.isPlayer ? A : B), cote: B.isPlayer ? 'B' : 'A', fiche }, `${teamShort(A)}|${teamShort(B)}|${f.gfA}-${f.gfB}|${f.buts.length}`), court),
    gardiens: `<div class="som-per">
        <div class="som-per-head"><span>Gardiens</span><span class="som-tirs">${esc(pied)}</span></div>
        ${gard(f.gardienA, f.arrets.A, tirsB, A)}
        ${gard(f.gardienB, f.arrets.B, tirsA, B)}
      </div>`,
    feuille: feuilleDuMatch(),
  };
  const corps = `<div class="som-racine">
    ${parts.lignes}
    ${apres}
    ${parts.etoiles}
    ${parts.periodes}
    <button type="button" class="btn som-bascule" data-som-plus aria-expanded="false">Plus de détails</button>
    <div class="som-extra">
      ${parts.tableau}
      ${parts.glace}
      ${f.reduite ? '' : buildDuSoirHtml(f, A, B, jour)}
      ${parts.saillants}
      ${parts.gardiens}
      ${parts.feuille}
    </div>
  </div>`;
  return { enTete, corps, parts };
}
function sommaireDeMatch({ boutons = '', onFerme = null, genre = 'sommaire-match', ...match }) {
  const { enTete, corps } = sommaireHtml({ ...match, passifs: true });
  // AU BUREAU, UNE PAGE DU CLUB (1.0, R3) ; ailleurs (le bilan, le calendrier de la Ligue), la fenêtre.
  const hub = hubActif();
  if (hub && hub.ouvrirPage && document.body.dataset.zone === 'hub') {
    brancherEntractes(hub.ouvrirPage({ genre, ico: '📋', titre: enTete, html: corps, ...(boutons ? { pied: boutons } : {}), ...(onFerme ? { onFerme } : {}) }));
    return;
  }
  $('gameModalTitle').innerHTML = enTete;
  $('gameModalBody').innerHTML = corps;
  openModal('gameModal');
  brancherEntractes($('gameModalBody'));
}
