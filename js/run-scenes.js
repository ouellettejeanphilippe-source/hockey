/*
 * LES SCÈNES DU ROGUE (V30, docs/refonte-v30-2.md § 3.8 ; JP, 16 nov. 2026 : *bureau EHM, match illustré* ; 17 nov. : les
 * écrans se codent sans tour de maquettes). Chaque scène est une fonction pure : la séance `S` (js/run.js) et la vue `V` (ce
 * que l'écran regarde : l'onglet, le joueur tenu, la porte ouverte, la place dont il dispose) rendent le HTML de la scène.
 * Un bouton porte `data-a` (son geste) et `data-v` (sa valeur) ; js/run-jeu.js les joue. Les cartes sont celles du jeu,
 * telles quelles.
 *
 *   EN FLUIDE   (V31, docs/refonte-v31.md ; JP, 25 nov. 2026 : *tout le Rogue en fluide*) : une scène rend ses morceaux dans
 *               l'ordre où on les lit (l'en-tête, les onglets, le milieu, le bas) et aucune position ; la feuille les range,
 *               du téléphone à l'ordinateur. Plus aucune scène ne pose un bloc au pixel (tranche 3).
 *   LE BUREAU   l'accueil : cinq onglets (Ce soir, Alignement, Masse, Ligue, Mon club). EN SAISON, L'ACCUEIL EST LE MATCH
 *               (V34, docs/refonte-v34.md ; JP, 7 déc. 2026) : « Ce soir » porte le proprio, l'affrontement et ta chance, les
 *               nouvelles du matin, tes deux gestes et « Au match » ; « Les deux clubs » est à un toucher au téléphone, déjà
 *               ouvert dès deux colonnes. Les quatre autres onglets sont des tableaux denses ; un tableau plus long que sa
 *               boîte défile DANS sa boîte.
 *   LE MATCH    les portes, l'échange : illustrés, comme à la V28. Le match lui-même se suit au direct du jeu (js/direct.js,
 *               que js/run-jeu.js ouvre) ; son résultat est son sommaire complet (JP, 25 nov. 2026).
 *   L'ALLURE    celle du 82-0 (JP, 17 nov. 2026 : *interface plus proche du 82-0*, *seulement l'allure*) : son en-tête (ton
 *               écusson, l'état, les chiffres en cellules, le menu), ses boutons (`.btn`), ses icônes aux onglets, ses
 *               visages à la tête des lignes de joueurs ; les couleurs sont les jetons du jeu (style.css).
 */
import { CAP, SLOTS, activeLineup, badgesDe, energieDe, jambesGardien, getHiddenRatings, getPlayerKey, lanceeDe, PALIERS } from './sim.js';
import { INTENTIONS, ditDeLIntention } from './greffes.js';
import { PIECES, PIECE_DU_COACH, CASES_DU_BANC, apportDe, compteDe, marcheDe, seuilSuivant, forceDeLaPiece, poserLaPiece } from './pieces.js';
import { COACHS, REGLES_DU_COACH, VOIES } from './coachs.js';
import { rayonsDuClub, projeterTenue } from './club.js';
import { sceneDe } from './histoires.js';
import { PRESTIGES, EXIGENCES, JETONS, voiesOuvertes, prixDeLaVoie, ecussonsAVie, rangsDePrestige, cranOuvert, exigencesDe, ecussonsDesSeries, AMELIORATIONS, marcheDeLAmelioration, prixDeLAmelioration, projeterAmelioration, controleDuMeta, casesDe, activesDe, prochaineCase, verrousDe, famillesOuvertes } from './rogue.js';
import { LEGENDES } from './cartable.js';
import { motDuRang, niveauDuCoach } from './coachs-reels.js';
import { nomDuNiveau, niveauDe, groupeDuJoueur as groupeDe } from './niveaux.js';
import { PRIX_PIECE } from './actes.js';
import { lignesDeLaPiece, motsDeStats } from './impact.js';
import { cartonDe, imprimeDe, varsEquipe } from './repechage.js';
import { carteHtml, carteDePiece, pochetteHtml, dosDeJeu, dosDeCarton, serieDe, photoAction, photoCouchee, cadrePhoto, cadrePhotoCouchee } from './cartes.js';
import { troisEtoiles } from './entracte.js';
import { getTeamBand, getTeamLogoHtml, couleurVive, fondEquipe } from './logos.js';
import { eq } from './cadre.js';
import { faceAFaceHtml } from './actions.js';
import { NOM_VARIANTE, EDITIONS } from './rarete.js';
import { PACKS_TOUS } from './packs.js';
import { ouvertureHtml, ouvertureFinie, carteDeLaPochette } from './ouverture.js';
import { TEAMFULL, headshotHtml, ico, positionLabel } from './game.js';
import { sommaireHtml } from './bilan.js';
import { avecArticle, deNom, estElide, esc, money, pct3, ord, ordF, ord as rangTxt, varsCarton, pluriel, nomCourt, phraseDeClubs } from './util.js';
import {
  RUN, peutRetirer, ceQuIlTendrait, masseDe, espaceDe, prixDe, masseApres, vestiaireDe, sortantsPour, accordsDe, siTenu, editionDe, jeuDe, leurBanc, signesDe, effectifDe, prixDeLaRelance, reglesDe, controleDe, aMonter,
  COMPOSITION, EFFECTIF, budgetDuTour, vestiaireDuRepechage, classement, rangDe, clubNo, meneursDe, matchNo, etatDeLObjectif, histoireDuJour, pochetteLibre, gratuitsDe, sejourDe, peutDonner, offresVues, dernierMatch, matchPasse, STATS, STATS_G,
  joueurDeLaRun, derniersMatchsDe, statsDe, faitsDuSoir, mesuresDuClub, caseApresSignature, remplacantsDuSoir, retoursDuJour, ceQuiCloche, coteDe, refusDe, SEQUENCES, sequencesPour, sequenceEnCours, gardiensDe, CLUB, pointsDe, REGLES_DE_SAISON, regleDeSaison, reglesDuDepart, CARTES_DE_RUN, cartesDuDepart, carteDeRun, chargeParCase, gesteDeSignature, resteDe, DESTIN, destinDuJour, dechirable, echangeDuSiecle, nombreDeCartes, estUnDuel as estDuel,
  trouDuSoir, jetonsDeLAffiche, affichesLibres, soirsAPoser, etatDuFilet, leurFilet, prixDeLaPochette,
  porteurChezToi, tonDuRang, cartesDUnePochette, cranDeLaLigue, ficheAuxCartes, missionDuMoment, INVITES, inviteDe, renfortDu, seriesPerdues,
} from './run.js';
import { BONUS as BONUS_JEU, COLLECTION as COL_JEU, FAMILLES_POINTUES } from './collection.js';
import { passifDe, metierDe, lireLeTrio, METIER_DIT } from './passifs.js';
import { passifDeLaFiche } from './fiche.js';
import { CARTES as CARTES_JEU } from './combat.js';
import { deckHtml, placeHtml, placeOuverte } from './deck.js';
import { bilanDeLaCarte } from './carte-jeu.js';

/* ---------- les petites briques ---------- */
const ROMAINS = ['I', 'II', 'III', 'IV'];
const coeur = plein => `<svg class="rn-co${plein ? '' : ' rn-vide'}" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21.2 2.6 11.6a6.1 6.1 0 0 1 8.6-8.6l.8.8.8-.8a6.1 6.1 0 0 1 8.6 8.6z"/></svg>`;
const bt = (mot, a, { cls = '', v = '', petit = '', off = false, dit = '' } = {}) => `<button type="button" class="btn rn-bt${cls ? ` ${cls}` : ''}" data-a="${a}"${v !== '' ? ` data-v="${esc(v)}"` : ''}${dit ? ` aria-label="${esc(dit)}"` : ''}${off ? ' disabled' : ''}>${mot}${petit ? `<small>${petit}</small>` : ''}</button>`;
const bas = (...boutons) => `<footer class="rn-bas">${boutons.join('')}</footer>`;
const logo = (t, n = 46, saison) => getTeamLogoHtml(t, n, saison);
/* « Bruins de Boston » : son surnom, sa ville. */
const surnom = t => String(TEAMFULL[t] || t).split(/ (?:de |du |des |d['’])/)[0];
/* Un club dans une phrase du Rogue : « contre les Blues », « contre l'Avalanche » ; un code (« contre STL ») ne se dit pas. */
export const leClub = t => avecArticle('le', surnom(t));
/* « à Montréal », « au Minnesota », « en Floride » : la préposition se lit dans le nom du club. */
const aLaVille = t => {
  const [, prep, lieu] = String(TEAMFULL[t] || '').replace(/ \(.*$/, '').match(/ (de la |de l'|du |de |d')(.+)$/) || [null, 'de ', surnom(t)];
  return `${prep === 'du ' ? 'au' : /^de l/.test(prep) || lieu === 'Californie' ? 'en' : 'à'} ${lieu}`;
};
const clubMot = c => `${surnom(c.t)} ${c.s}`;
const clubCourt = c => `${surnom(c.t)} ${c.s.slice(2, 4)}-${c.s.slice(5)}`;
const court = p => nomCourt(p && p.n);
const maj = s => s.charAt(0).toUpperCase() + s.slice(1);
const jambes = ps => (ps.length ? Math.round(ps.reduce((a, p) => a + energieDe(p), 0) / ps.length) : 100);
const jambesDe = p => Math.round(p.p === 'G' ? jambesGardien(p) : energieDe(p));
const carteJ = p => `<span class="rn-c rn-cj" style="${varsEquipe(p)}">${cartonDe(p, { rar: editionDe(p) })}</span>`;
const carteP = (cle, texteHtml = '') => `<span class="rn-c">${carteDePiece(cle, { lecture: true, statique: true, texteHtml })}</span>`;
/* Les trois marches d'une pièce, en points. */
const points = marche => `<span class="rn-or">${'●'.repeat(marche)}</span><span class="rn-gris">${'○'.repeat(3 - marche)}</span>`;
/* Le même compte au demi-point, du premier choix au résultat. */
function etatPiece(S, k) {
  const n = compteDe(k, signesDe(S)), marche = marcheDe(k, n), seuil = seuilSuivant(k, n);
  const compte = `${compteDuBanc(n)}${seuil == null ? ' · max.' : ` / ${seuil}`}`;
  const effet = () => `${marche ? '' : `À ${seuil} : `}${esc(lignesDeLaPiece(k, marche || 1, forceDeLaPiece(S.toi.perso, k))[0]?.txt || '')}`;
  return { n, marche, seuil, compte, effet };
}
function ligneCourte(S, k, sep = '<br>') {
  const { compte, marche, effet } = etatPiece(S, k);
  return `${compte} ${points(marche)}${sep}${effet()}`;
}
const badgeMot = p => { const b = badgesDe(p)[0]; return b ? `${b.ico} ${esc(b.nom)} ${PALIERS[b.palier].nom}` : ''; };
const badgesHtml = p => badgesDe(p).slice(0, 2).map(b => `<i class="pal-${b.palier}" title="${esc(b.nom)} ${PALIERS[b.palier].nom}">${b.ico}</i>`).join('');
const compteDuBanc = n => String(n).replace('.', ',');
const apportsHtml = (S, p) => S.R.banc.map(k => [k, apportDe(k, p)]).filter(x => x[1] > 0).map(([k, n]) => `${PIECES[k].ico} +${compteDuBanc(n)}`).join(' · ');
/* Le visage d'un joueur à la tête de sa ligne de tableau : le rond des listes du 82-0 (`.rond-visage`), sa photo recadrée, sa silhouette sinon. */
const visage = p => `<span class="rond-visage rn-vis" aria-hidden="true">${headshotHtml(p)}</span>`;
/* Un écart avec son signe (« +12 », « −3 »), un nombre à virgule. */
const signe = n => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const virgule = (x, d = 1) => x.toFixed(d).replace('.', ',');
const ficheMot = f => `${f[0]}-${f[1]}-${f[2]}`;
/*
 * L'EN-TÊTE, toujours au même endroit, bâti comme celui du 82-0 (JP, 17 nov. 2026) : ton écusson, où tu en es (le quart, le
 * match), puis tes chiffres en cellules — ton rang et tes points, tes jetons, tes cœurs dessinés — et le menu. Rien de ce
 * qu'il dit ne se répète dans la scène. `etal` (V34) : aux onglets du bureau, tes jetons sont un bouton qui ouvre les pochettes.
 */
const entete = (titre, petit = '', droite = '') => `<header class="rn-hud"><div class="rn-insigne">${logo('YOU', 34)}</div><span class="rn-acte">${titre}${petit ? `<small>${petit}</small>` : ''}</span>${droite}</header>`;
function hud(S, { titre = null, petit = null, rang = true, bourse = true, pause = true, etal = false } = {}) {
  const R = S.R, L = R.ligue, enSerie = !!R.series, n = R.matchs.length;
  const nom = titre || (enSerie ? 'Les séries' : R.quart ? `Quart ${ROMAINS[R.quart.n]}` : 'Le départ');
  const sous = petit != null ? petit : enSerie || !R.quart ? '' : `Match ${Math.min(RUN.LIGUE.MATCHS, n + (R.phase === 'resultat' || R.phase === 'bilan' || R.phase === 'marche' ? 0 : 1))} de ${RUN.LIGUE.MATCHS}`;
  const place = rang && L && !enSerie ? rangDe(S, 0) : null;
  return entete(nom, sous, `
    ${place ? `<span class="rn-cible${n && place <= RUN.LIGUE.PLACES ? ' rn-on' : ''}"><b>${n ? rangTxt(place) : '—'}</b><small>${pointsDe(L.fiches[0], S.R)} pts</small></span>` : ''}
    ${!bourse ? '' : etal ? `<button type="button" class="rn-jt" data-a="etal" aria-label="${pluriel(R.jetons, 'jeton')} : les pochettes"><i class="rn-piece"></i>${R.jetons}</button>` : `<span class="rn-jt"><i class="rn-piece"></i>${R.jetons}</span>`}
    <span class="rn-coeurs" role="img" aria-label="${R.coeurs} cœur${R.coeurs > 1 ? 's' : ''} sur ${controleDe(R).coeurs}">${Array.from({ length: controleDe(R).coeurs }, (_, i) => coeur(i < R.coeurs)).join('')}</span>
    ${pause ? `<button type="button" class="rn-pause" data-a="pause" aria-label="Pause"><i>${ico('i-menu')}</i></button>` : ''}`);
}
const banc = (S, { joue = null, libre = false } = {}) => `<div class="rn-banc">${
  S.R.banc.map(k => `<span class="${joue ? (joue.includes(k) ? 'rn-joue' : 'rn-eteinte') : ''}">${carteP(k)}</span>`).join('')
}${Array.from({ length: CASES_DU_BANC - S.R.banc.length }, (_, i) => `<span class="rn-vide${libre && i === 0 ? ' rn-on' : ''}"></span>`).join('')}</div>`;
/* La jauge du plafond : `masse` (la tienne, ou celle d'après un échange), dont ce qui arrive (`neuf`) et ce que les joueurs sortis y laissent (`mort`). */
const plafond = (S, { masse = masseDe(S), neuf = 0, mort = 0 } = {}) => {
  const pc = x => `${Math.max(0, Math.min(100, (100 * x) / S.R.plafond)).toFixed(1)}%`, base = masse - neuf - mort;
  return `<div class="rn-plaf"><i style="width:${pc(base)}"></i>${neuf ? `<i class="rn-neuf" style="left:${pc(base)};width:${pc(neuf)}"></i>` : ''}${mort ? `<i class="rn-mort" style="left:${pc(base + neuf)};width:${pc(mort)}"></i>` : ''}</div>`;
};
const panneauDuPlafond = S => `<section class="rn-panneau"><div class="rn-entete"><span class="rn-k">Ton plafond</span><span class="rn-t">${money(masseDe(S))} / ${money(S.R.plafond)} · <span class="rn-or">Espace ${money(espaceDe(S))}</span></span></div>${plafond(S, { mort: S.R.mort || 0 })}</section>`;
/* Un tableau : ses colonnes (`cols`, une grille), sa tête, ses lignes ; une ligne qu'on touche est un bouton de 44 px. */
const tableau = (cols, tete, lignes, cls = '') => `<div class="rn-tab${cls ? ` ${cls}` : ''}" style="--cols:${cols}"><div class="rn-l rn-tete">${tete.map(x => `<span>${x}</span>`).join('')}</div>${lignes.join('')}</div>`;
const ligne = (cellules, { cls = '', a = '', v = '', pressee = null } = {}) => (a ? `<button type="button" class="rn-l${cls ? ` ${cls}` : ''}" data-a="${a}" data-v="${esc(v)}"${pressee == null ? '' : ` aria-pressed="${pressee}"`}>` : `<div class="rn-l${cls ? ` ${cls}` : ''}">`) + cellules.map(x => `<span>${x}</span>`).join('') + (a ? '</button>' : '</div>');

/* ---------- l'attente, le départ ---------- */
/* Ton écusson, un mot, une jauge : `fait` (0 à 1) quand on sait où on en est, sinon un trait qui court. */
export const sceneAttente = (mot, fait = null) => `<main class="rn-milieu rn-attente" role="status">${logo('YOU', 72)}<span>${esc(mot)}</span><div class="rn-jauge${fait == null ? ' rn-court' : ''}" style="--fait:${fait ?? 1}"><i></i></div></main>`;
/* Sans réseau, une saison qui ne vient pas (js/run-jeu.js `charger`) : le mot, et deux portes ; le réseau revenu, ça repart seul. */
export const sceneHorsReseau = () => `<main class="rn-milieu rn-attente rn-hors-reseau" role="alert"><span>Pas de réseau : des saisons manquent pour ouvrir les vestiaires.</span><small class="rn-gris">Ça repart seul quand le réseau revient.</small></main>${bas(bt('Menu', 'quitter'), bt('Réessayer', 'reessayer', { cls: 'go' }))}`;
/* La même carte au départ, dans le tirage du Club et à l'Album. */
const clubDuCoach = x => esc(clubMot({ t: x.tag, s: x.saison }));
// Portraits d’archives de ces entraîneurs comme joueurs. Aucun rapprochement
// de noms à l’affichage. Les autres cartes gardent le dessin de la philosophie.
const PHOTOS_DU_BANC = {
  "Adam Foote": 8456283,
  "Adam Oates": 8449951,
  "Al Arbour": 8444955,
  "Al Sims": 8451364,
  "Alex Delvecchio": 8445865,
  "Andrew Brunette": 8459596,
  "Barclay Plager": 8448155,
  "Barry Melrose": 8449555,
  "Bill Barber": 8445252,
  "Bill White": 8449389,
  "Bob Berry": 8445072,
  "Bob Boughner": 8455666,
  "Bob Gainey": 8446998,
  "Bob Pulford": 8448227,
  "Brad Park": 8450206,
  "Brent Sutter": 8451794,
  "Brian Sutter": 8451799,
  "Bryan Trottier": 8451965,
  "Butch Goring": 8447296,
  "Charlie Burns": 8445289,
  "Colin Campbell": 8445893,
  "Craig Berube": 8445440,
  "Craig Hartsburg": 8447667,
  "Craig MacTavish": 8449020,
  "Craig Patrick": 8448093,
  "Craig Ramsay": 8450640,
  "Curt Fraser": 8446957,
  "Dale Hunter": 8448117,
  "Dan Bylsma": 8455763,
  "Dan Maloney": 8449104,
  "Darryl Sutter": 8451801,
  "Dave Lewis": 8448811,
  "Dave Lowry": 8448834,
  "Dave Tippett": 8451911,
  "Dean Evason": 8446743,
  "Denis Savard": 8451146,
  "Derek King": 8448489,
  "Dirk Graham": 8447345,
  "Doug Risebrough": 8450845,
  "Doug Weight": 8458361,
  "Duane Sutter": 8451800,
  "Eddie Johnston": 8450005,
  "Eddie Olczyk": 8449973,
  "Floyd Smith": 8449074,
  "George Armstrong": 8444971,
  "Gerard Gallant": 8447001,
  "Gerry Cheevers": 8449853,
  "Glen Hanlon": 8447505,
  "Glen Sather": 8448788,
  "Greg Gilbert": 8447169,
  "Guy Carbonneau": 8446036,
  "Guy Charron": 8446044,
  "Jacques Lemaire": 8448756,
  "Jean-Guy Talbot": 8449214,
  "Jim Schoenfeld": 8451241,
  "Joe Sacco": 8451093,
  "Joel Quenneville": 8450633,
  "John Anderson": 8444944,
  "Keith Magnuson": 8449032,
  "Ken Schinkel": 8448923,
  "Kevin Dineen": 8446423,
  "Kevin Lowe": 8448884,
  "Kirk Muller": 8449740,
  "Larry Robinson": 8450936,
  "Lindy Ruff": 8451053,
  "Lorne Henning": 8447740,
  "Lou Angotti": 8444952,
  "Luke Richardson": 8450824,
  "Manny Malhotra": 8467334,
  "Marco Sturm": 8464979,
  "Mario Tremblay": 8451959,
  "Martin St. Louis": 8466378,
  "Mike Kitchen": 8448498,
  "Mike Milbury": 8449617,
  "Mike Murphy": 8449744,
  "Mike Sullivan": 8458155,
  "Orland Kurtenbach": 8447252,
  "Pat Quinn": 8448240,
  "Patrick Roy": 8451033,
  "Paul Holmgren": 8447934,
  "Paul MacLean": 8448981,
  "Phil Esposito": 8446722,
  "Phil Goyette": 8446623,
  "Phil Housley": 8447989,
  "Randy Carlyle": 8445938,
  "Randy Cunneyworth": 8446261,
  "Red Berenson": 8445067,
  "Rick Kehoe": 8448420,
  "Rick Tocchet": 8451925,
  "Robbie Ftorek": 8446978,
  "Rod Brind'Amour": 8445735,
  "Ron Low": 8448891,
  "Ron Stewart": 8449192,
  "Ryan Craig": 8470065,
  "Scott Arniel": 8445088,
  "Scott Gordon": 8447291,
  "Steve Kasper": 8448411,
  "Steve Ludzik": 8448859,
  "Ted Green": 8447406,
  "Ted Harris": 8446717,
  "Terry Crisp": 8445816,
  "Terry O'Reilly": 8450075,
  "Tom Rowe": 8451028,
  "Tony Granato": 8447350,
  "Travis Green": 8456430,
  "Trent Yawney": 8452556,
  "Wayne Cashman": 8446002,
  "Wayne Gretzky": 8447400
};
const carteDuCoachHtml = (x, lire = false) => carteHtml({ cle: 'coach', illustration: x.cle, portrait: PHOTOS_DU_BANC[x.n],
  texteHtml: lire ? esc([COACHS[x.cle].mot, motDuRang(x.cle, x.rang), PHOTOS_DU_BANC[x.n] ? 'Photo comme joueur' : 'Illustration du style de jeu'].join(' · ')) : '', niveau: niveauDuCoach(x.rang) - 1, genreCarte: 'synergie', ico: COACHS[x.cle].ico, nomHtml: esc(x.n), typeHtml: clubDuCoach(x),
  statique: true, lecture: true, style: varsCarton(getTeamBand(x.tag, x)) });
/* Une lecture d'un trait : le bilan et le solde. */
const trait = (nom, html) => milieu(html, 'rn-lecture rn-trait', nom);
/* Budget avant les joueurs imposés. L'avance est déjà retenue au premier tour, même à budget plein. */
const budgetDuDepart = (x, posee) => CAP - RUN.ESPACE - x.retenue - (posee === 'avance' ? RUN.AVANCE.RETENUE : 0);
/* Le départ et le Palmarès lisent les mêmes crans. Seul le départ interdit les crans fermés. */
function tableauDuClub(classe, action, choix, titres, lignes) {
  const cellules = l => l.map(x => `<span${x === 'Ouvert' || x === 'Ton rang' ? ' class="rn-vert"' : ''}>${esc(x)}</span>`).join('');
  const ligne = ([v, l, ferme]) => {
    const ici = v === choix, dit = l.map((x, i) => `${titres[i]} : ${x}`).join(', ');
    return `<button type="button" class="ct-ligne" data-a="${action}" data-v="${esc(v)}" aria-label="${esc(dit)}" aria-pressed="${ici}"${ici ? ' data-ici' : ''}${ferme ? ' disabled' : ''}>${cellules(l)}</button>`;
  };
  return `<div class="${classe}"><div class="ct-ligne">${cellules(titres)}</div>${lignes.map(ligne).join('')}</div>`;
}
const primeDuCran = e => `×${virgule(e.medailles, 2)}`;
const crans = Array.from({ length: EXIGENCES.length + 1 }, (_, i) => exigencesDe(i));
const etatDuCran = (n, ouvert, gagne) => !n ? 'Sans exigence' : n > ouvert ? 'Fermé' : n <= gagne ? 'Gagné' : 'Ouvert';
function tableauDesCrans(choix, ouvert, gagne, depart = false) {
  const lignes = crans.map(e => [depart ? e.n : `cran:${e.n}`, [e.n, e.cible ? signe(e.cible) : '—', e.etapes ? signe(e.etapes) : '—', primeDuCran(e), depart && !e.n ? 'Libre' : etatDuCran(e.n, ouvert, gagne)], depart && e.n > ouvert]);
  return titreDuClub('Exigences') + tableauDuClub('pa-cran', depart ? 'cran' : 'voir-palmares', choix, ['Cran', depart ? 'Pts/quart' : 'Pts par quart', 'Éditions', 'Médailles', 'État'], lignes);
}
function bancDuDepart({ loto, coach, offertes, piece }) {
  const c = loto[coach], k = PIECE_DU_COACH[c.cle], p = PIECES[k], regle = REGLES_DU_COACH[c.cle], seul = loto.length === 1;
  const carte = x => `<span class="rn-c">${carteDuCoachHtml(x)}</span>`, nom = x => `<b>${esc(x.n)}</b><small>${esc(COACHS[x.cle].nom)}</small>`;
  const choix = (a, v, ici, html, id) => `<button type="button" data-a="${a}" data-v="${v}" aria-pressed="${ici}"${ici ? ' data-ici' : ''}${id ? ` data-coach="${esc(id)}"` : ''}>${html}</button>`;
  const offre = seul ? '' : `<div class="dp-cartes">${loto.map((x, i) => choix('choisir-coach', i, i === coach, carte(x) + nom(x), x.id)).join('')}</div>`;
  const fiche = `<p>${clubDuCoach(c)} · ${c.fiche.v}-${c.fiche.d}-${c.fiche.n}${c.coupe ? ' · la Coupe' : ''} · ${esc(motDuRang(c.cle, c.rang))}</p>
    <div class="dp-regle"><b>${esc(maj(regle.dit))}</b><b class="rn-vert">+${regle.jetons} jetons</b></div><small>En saison régulière, jusqu’à ${RUN.PRIME_DU_QUART} jetons par quart.</small>`;
  const entraineur = seul ? `<div class="rn-vignette" data-coach="${esc(c.id)}" data-ici tabindex="-1">${carte(c)}<div>${nom(c)}${fiche}</div></div>` : offre + fiche;
  const marches = cle => PIECES[cle].seuils.join(' · ');
  const autre = !piece ? '<p>Deux autres pièces seront tirées pour toi.</p>' : `${titreDuClub('Ta pièce au choix', 'Marches sous chaque carte')}
    <div class="dp-cartes">${offertes.map(x => choix('piece-depart', x, x === piece, `${carteP(x)}<b>${esc(PIECES[x].nom)}</b><small>${marches(x)}</small>`)).join('')}</div>
    <p>Compte ${esc(PIECES[piece].qui)}. La dernière pièce sera tirée pour toi.</p>`;
  const niveau = [seul && 'Tiré pour toi', esc(nomDuNiveau(c.niv - 1))].filter(Boolean).join(' · ');
  return `${titreDuClub('Ton entraîneur', niveau)}${entraineur}
    <div class="rn-vignette">${carteP(k)}<div>${titreDuClub(esc(p.nom), `Maîtrise ×${virgule(c.maitrise)}`)}Compte ${esc(p.qui)}.<small>Marches à ${marches(k)}</small></div></div>${autre}`;
}
function saisonDuDepart(V) {
  const saison = V.saison || 'aucune', posee = V.posee || 'aucune';
  const regles = ['aucune', ...reglesDuDepart(V.graine)].map(k => [k, [REGLES_DE_SAISON[k].court, ...REGLES_DE_SAISON[k].points]]);
  const cartes = ['aucune', ...cartesDuDepart(V.graine)].map(k => [k, [CARTES_DE_RUN[k].nom, CARTES_DE_RUN[k].court]]);
  return `${titreDuClub('Règle de la saison', 'Les 32 clubs')}${tableauDuClub('dp-points', 'saison', saison, ['Règle', 'V', 'VP', 'DP'], regles)}
    <p>${esc(REGLES_DE_SAISON[saison].texte)} Le proprio suit la même règle.</p>
    ${titreDuClub('Carte de ta run', 'Ton club seulement')}${tableauDuClub('dp-posee', 'posee', posee, ['Carte', 'Effet'], cartes)}<p>${esc(CARTES_DE_RUN[posee].texte)}</p>`;
}
function conditionsDuDepart(V) {
  const x = V.controle, avance = V.posee === 'avance', n = x.verrous.length, e = crans[V.cran];
  const avantApres = (a, b) => avance ? `${a} → <strong class="rn-or">${b}</strong>` : a;
  const budget = compteDuClub('Budget', avantApres(money(budgetDuDepart(x)), money(budgetDuDepart(x, V.posee))));
  const jetons = compteDuClub('Jetons', avantApres(JETONS.depart, JETONS.depart + RUN.AVANCE.JETONS));
  const maximum = Object.values(RUN.IMPOSES).reduce((s, v) => s + v, 0);
  const source = V.fourni ? `Un vrai club d'une autre saison te fournit jusqu'à ${maximum === 17 ? 'dix-sept' : maximum} joueurs au plus bas salaire.` : `Ton cartable en fournit jusqu’à ${maximum}.${n ? ` Priorité aux cartes verrouillées (${n}).` : ''}`;
  const suite = V.cranMax < EXIGENCES.length ? ` Gagne la Coupe au cran ${V.cranMax} pour ouvrir le ${V.cranMax + 1}.` : '';
  const exigence = e.n ? `${e.cible} points de plus par quart.${e.etapes ? ` Adversaires : +${pluriel(e.etapes, 'étape')} d’édition.` : ''}` : 'Aucune exigence de plus.';
  return `${titreDuClub('Au repêchage', avance ? 'Avec l’avance' : '')}${ecartsDuClub(budget, jetons, compteDuClub('Relances', x.relances))}
    <p>Budget avant les joueurs imposés. ${source} Tu repêches le reste.</p>
    ${titreDuClub('Le proprio', 'Chaque quart')}${ecartsDuClub(compteDuClub('Objectifs à tenir', `${x.tenir} sur 3`), compteDuClub('Cœurs au départ', x.coeurs))}
    ${V.cranMax ? tableauDesCrans(V.cran, V.cranMax, V.cranGagne, true) + `<p>${exigence}${suite}</p>` : ''}`;
}
export function sceneDepart(V) {
  const haut = entete('Le départ', `Run ${V.numero}`, `<button type="button" class="rn-bande" data-a="club" aria-label="Le Club, ${V.medailles} médailles">Le Club${medailles(V.medailles)}</button>`);
  const banc = (V.arret != null ? `<p>Ta run d’avant s’arrête. +${pluriel(V.arret, 'médaille')}</p>` : '') + bancDuDepart(V);
  const saison = saisonDuDepart(V), conditions = conditionsDuDepart(V);
  const colonnes = etroit(V) ? boite('depart', banc + saison + conditions) : boite('depart', banc + (large(V) ? '' : saison)) +
    (large(V) ? boite('regles', saison) : '') + boite('conditions', conditions);
  return haut + milieu(cote(colonnes), 'rn-tables ct-controle rn-depart') + bas(bt('Menu', 'quitter'), bt('Commencer', 'prendre-coach', { cls: 'go' }));
}
/* Un titre de scène : son étiquette, puis sa ligne. */
/* Une rangée, celle de la pause et de la fin de tous les modes (`.mt-ligne`, js/pointage.js) : ce que c'est, son détail, sa valeur ; avec un geste, elle s'ouvre. */
const rangee = (mot, valeur, { petit = '', a = '', v = '', cls = '' } = {}) => { const t = a ? 'button' : 'div'; return `<${t} class="mt-ligne${cls ? ` ${cls}` : ''}"${a ? ` type="button" data-a="${a}" data-v="${v}"` : ''}><span>${mot}${petit ? `<small>${petit}</small>` : ''}</span><b>${valeur}</b></${t}>`; };
const partie = (titre, valeur, html) => `<section><h3 class="rn-partie">${titre}${valeur ? `<b>${valeur}</b>` : ''}</h3>${html}</section>`;
/* Le titre d'une page qui conclut (le bilan, la fin, le solde) : à gauche, puis sa phrase. */
const conclusion = (titre, dit) => `<div><h2 class="rn-titre">${titre}</h2><div class="rn-t rn-gris">${dit}</div></div>`;
const chapeau = (k, h) => `<div class="rn-chapo"><div class="rn-k">${k}</div><div class="rn-h">${h}</div></div>`;
/* Une pièce offerte (le départ, le rival battu, l'élite gagnée) : trois cartes, chacune avec ce qu'elle compte chez toi. */
function etalDePieces(S, V, ici = false) {
  const R = S.R, o = R.apres.offertes, choisie = o.includes(V.piece) ? V.piece : o[0];
  const ligneDeLaPiece = k => (R.ligue ? ligneCourte(S, k) : `Compte ${esc(PIECES[k].qui)}<br>à ${PIECES[k].seuils.join(', ')}`);
  return `<div class="rn-etal">${o.map(k => `<button type="button" class="${k === choisie ? 'rn-on' : ''}" aria-pressed="${k === choisie}" data-a="voir-piece" data-v="${k}"${ici && k === choisie ? ' data-ici' : ''}>${carteP(k)}<p${k === choisie ? ' class="rn-or"' : ''}>${ligneDeLaPiece(k)}</p></button>`).join('')}</div>`;
}
/* Une case libre ou, quand le banc est plein, le choix de la pièce à remplacer. */
function bancQuiRecoit(S, V, ferme = false) {
  const libres = CASES_DU_BANC - S.R.banc.length, choisir = !libres && !ferme;
  const tete = `<div class="rn-k">Ton banc${choisir ? ' · plein : touche celle qui sort' : libres ? ` · ${pluriel(libres, 'case')} libre${libres > 1 ? 's' : ''}` : ''}</div>`;
  return pile(tete, choisir ? bancEnLignes(S, V) : banc(S, { libre: !ferme }));
}
const bancEnLignes = (S, V) => S.R.banc.map(k => {
  const { compte, marche } = etatPiece(S, k), sort = V?.sort === k;
  const texte = `${PIECES[k].ico} ${esc(PIECES[k].nom)}`;
  return V ? `<button type="button" class="rn-sortie${sort ? ' rn-on' : ''}" aria-pressed="${sort}" data-a="piece-sort" data-v="${k}"><span>${texte}</span><b>${compte}</b>${points(marche)}${sort ? '<em>Elle sort</em>' : ''}</button>`
    : `<span>${texte} <b>${compte}</b> ${points(marche)}</span>`;
}).join('');
/* ---------- le repêchage : ce qui manque à ton club imposé ---------- */
const vraie = p => (p.p === 'G' ? `${pluriel(p.w || 0, 'victoire')} · ${pct3(p.sv || 0)} d'efficacité en ${pluriel(p.gp || 0, 'match')}` : `${pluriel(p.g || 0, 'but')}, ${pluriel(p.pt ?? (p.g || 0) + (p.a || 0), 'point')} en ${pluriel(p.gp || 0, 'match')}`);
const panneauDuBanc = S => (S.R.banc.length ? `<section class="rn-panneau"><div class="rn-k">Ton banc</div><div class="rn-enlignes">${bancEnLignes(S)}</div></section>` : '');
/* La carte retenue détermine sa page, même après une comparaison ou une rotation. */
const DE_FRONT = { etroit: 3, moyen: 4, large: 6 }, RANGEES = { court: 1, moyen: 2, haut: 3 };
export const tuilesDe = V => (DE_FRONT[V.largeur] || 3) * (etroit(V) ? 2 : RANGEES[V.hauteur] || 2);
function vestiaireVu(S, V, dedans, mot, ici = false) {
  const tuiles = tuilesDe(V), n = dedans.length <= tuiles ? tuiles : tuiles - 1;
  const pages = Math.max(1, Math.ceil(dedans.length / n)), index = dedans.findIndex(x => getPlayerKey(x.p) === V.joueur);
  const page = index < 0 ? (V.page || 0) % pages : Math.floor(index / n), vus = dedans.slice(page * n, (page + 1) * n);
  const choisi = dedans[index] || vus[0] || null;
  const tuile = x => {
    const a = apportsHtml(S, x.p), hors = mot === 'espace' && !x.tient;
    const minimum = hors ? Math.min(...sortantsPour(S, x.p).map(q => masseApres(S, x.p, q, { geste: true }))) - S.R.plafond : 0;
    const nom = mot === 'espace' && (etroit(V) || V.hauteur === 'court') ? `<b>${esc(court(x.p))}</b><br>` : '';
    return `<button type="button" class="${choisi === x ? 'rn-on' : ''}" aria-pressed="${choisi === x}" data-a="voir-joueur" data-v="${getPlayerKey(x.p)}"${ici && choisi === x ? ' data-ici' : ''}>${carteJ(x.p)}${a ? `<span class="rn-coin">${a}</span>` : ''}<span class="rn-sousc">${nom}${(mot === 'espace' ? dollars : money)(prixDe(S, x.p))}</span>${hors ? `<span class="rn-rg">Il manque au moins ${dollars(minimum)}</span>` : ''}</button>`;
  };
  const autres = pages > 1 ? `<button type="button" class="rn-plie" data-a="page-porte" data-v="${(page + 1) % pages}">${pluriel(dedans.length - vus.length, 'autre')}<br>${mot === 'espace' ? 'à voir' : 'dans ton budget'}<small>Page ${page + 1} de ${pages}</small></button>` : '';
  const colonnes = mot === 'espace' && large(V) ? 3 : DE_FRONT[V.largeur] || 3;
  return { choisi, grille: `<div class="rn-grille" style="--n:${colonnes}">${vus.map(tuile).join('')}${autres}</div>` };
}
/* Le banc compte tous les signés. Les lignes définitives ne sont rangées qu'au dernier choix. */
function effetDuChoix(S, p, tour) {
  const accord = accordQuIlAllume(S, p), pieces = [];
  if (tour) for (const k of S.R.banc) {
    const ajout = apportDe(k, p);
    if (!ajout) continue;
    const avant = compteDe(k, signesDe(S)), apres = avant + ajout, seuil = seuilSuivant(k, avant);
    const suite = seuil == null ? ' · maximum' : apres >= seuil ? ` · marche ${marcheDe(k, apres)}` : ` / ${seuil}`;
    pieces.push(`${esc(PIECES[k].nom)} : ${compteDuBanc(avant)} → ${compteDuBanc(apres)}${suite}`);
  }
  const banc = tour ? pieces.join(' · ') : apportsHtml(S, p);
  return `${banc ? `<span class="rn-vert">${banc}</span>` : tour ? 'Aucune pièce ne monte' : ''}${accord ? `${banc || tour ? ' · ' : ''}Accord possible : ${esc(accord)}` : ''}`;
}
function ficheDuChoix(S, x, vide, tour = false) {
  if (!x) return `<section class="rn-panneau"><div class="rn-t rn-gris">${vide}</div></section>`;
  const p = x.p, effet = effetDuChoix(S, p, tour);
  return `<section class="rn-panneau"><div class="rn-entete"><b class="rn-h">${esc(positionLabel(p))} · ${esc(p.n)}</b><span class="rn-h rn-or">${money(prixDe(S, p))}</span></div>
    <div class="rn-t rn-gris">${vraie(p)} · ${badgeMot(p)}${effet ? `<br>${effet}` : ''}</div></section>`;
}
const GROUPES_DU_TOUR = { F: 'Avants', D: 'Défenseurs', G: 'Gardiens' };
function faceDuTour(S, V, tous, paire, suite, groupes) {
  const retenu = paire.find(p => getPlayerKey(p) === V.joueur);
  const ligne = (mot, lire) => {
    const [a, b] = paire.map(lire);
    return `${mot ? `<div class="rn-k">${mot}</div>` : ''}${a === b ? `<span class="rn-commun">${a}</span>` : `<span>${a}</span><span>${b}</span>`}`;
  };
  const cartes = paire.map(p => `<button type="button" data-a="voir-joueur" data-v="${getPlayerKey(p)}" aria-pressed="${p === retenu}"${p === retenu ? ' data-ici' : ''}>${carteJ(p)}<b>${p === retenu ? '✓ ' : ''}${esc(court(p))} · ${money(prixDe(S, p))}</b></button>`).join('');
  const autres = tous.filter(x => !paire.includes(x.p)), pages = Math.ceil(autres.length / 4), page = V.pageDuo || 0;
  const noms = autres.slice(page * 4, page * 4 + 4).map(({ p }) => bt(esc(court(p)), 'face-au-choix', { v: getPlayerKey(p), petit: esc(positionLabel(p)) })).join('');
  const choix = autres.length ? `<div class="rn-k">Comparer ${esc(court(retenu))} avec…</div><div class="rn-rivaux">${noms}${pages > 1 ? bt('Autres ›', 'autres-noms', { v: (page + 1) % pages, petit: `${page + 1} / ${pages}` }) : ''}</div>` : '';
  return milieu(`<div class="rn-paire">${cartes}</div><div class="rn-paire rn-t">
    ${ligne('Cette saison-là', vraie)}${ligne('', badgeMot)}
    ${ligne('Après ton choix', p => groupes(p, groupeDe(p)))}
    ${ligne('Ton banc et tes lignes', p => effetDuChoix(S, p, true))}
    ${ligne(S.R.rep.tour + 1 === EFFECTIF ? 'Ton club' : 'Maximum au prochain tour', suite)}</div>${choix}`, 'rn-lecture rn-comparaison', 'comparer');
}
export function sceneRepechage(S, V) {
  const R = S.R, rep = R.rep, debut = rep.debut || 0, budget = budgetDuTour(S), miens = effectifDe(S);
  const titre = entete('Le repêchage', `Tour ${rep.tour - debut + 1} de ${EFFECTIF - debut}`, `<span class="rn-cible"><b>${money(Math.max(0, budget))}</b><small>ce tour, au plus</small></span>`);
  const retour = bt('Retour', 'fermer-tour'), groupes = Object.keys(GROUPES_DU_TOUR), chezToi = g => miens.filter(p => groupeDe(p) === g);
  if (V.effectif) {
    const origine = R.imposes.length ? ` · ${R.imposes.length} ${R.depart ? `fournis par ${esc(clubMot(R.depart))}` : 'de ton cartable'}` : '';
    const liste = groupes.map(g => `<div class="rn-panneau"><div class="rn-k">${GROUPES_DU_TOUR[g]} · ${chezToi(g).length}</div><div class="rn-t">${chezToi(g).map(p => esc(court(p))).join(', ') || '—'}</div></div>`).join('');
    return titre + comptoir('effectif', `<div class="rn-h">Ton club${origine}</div>${liste}`, panneauDuBanc(S)) + bas(retour);
  }
  const tous = vestiaireDuRepechage(S).filter(x => x.tient), dernier = rep.tour + 1 === EFFECTIF;
  const suite = p => dernier ? `${EFFECTIF} joueurs` : money(Math.max(0, budget - prixDe(S, p) + RUN.REPECHAGE.PLANCHER));
  const besoin = (p, g) => {
    const n = chezToi(g).length, monte = p && groupeDe(p) === g;
    return `${GROUPES_DU_TOUR[g]}<br><b${monte ? ' class="rn-vert"' : ''}>${n}${monte ? ` → ${n + 1}` : ''} / ${COMPOSITION[g][0]} min.</b>`;
  };
  const signer = p => bt(p ? `Repêcher ${esc(court(p))}` : 'Repêcher', 'repecher', { cls: 'go', v: p ? getPlayerKey(p) : '', off: !p, petit: p ? `${esc(positionLabel(p))} · ${money(prixDe(S, p))}` : '' });
  if (V.duo) {
    const paire = V.duo.map(k => tous.find(x => getPlayerKey(x.p) === k).p);
    return titre + faceDuTour(S, V, tous, paire, suite, besoin) + bas(retour, signer(paire[V.duo.indexOf(V.joueur)]));
  }
  const { choisi, grille } = vestiaireVu(S, V, tous, 'budget', true), p = choisi?.p;
  const comparer = tous.length > 1 ? bt('Comparer', 'comparer', { v: getPlayerKey(p) }) : '';
  const offre = `<div class="rn-plaque">${rep.secours ? '' : logo(rep.club.t, 46, rep.club)}<div class="rn-nom">${rep.secours ? 'Les joueurs autonomes' : esc(clubMot(rep.club))}</div>${comparer}</div>${grille}`;
  const club = `<button type="button" class="rn-besoins" data-a="mon-effectif" data-v="${p ? getPlayerKey(p) : ''}"><span class="rn-k">Ton club · ${miens.length} sur ${EFFECTIF} ›</span>${groupes.map(g => `<span>${besoin(p, g)}</span>`).join('')}</button>`;
  const apres = p ? `<div class="rn-entete rn-t">${dernier ? 'Ton club après ce choix' : 'Maximum au prochain tour'}<b class="rn-or">${suite(p)}</b></div>` : '';
  const aide = inviteDe(['repechage'], V.carnet || []) ? inviteHtml(S, 'repechage') : '';
  const toi = ficheDuChoix(S, choisi, 'Personne ici ne tient dans le budget de ce tour. Relance la roulette.', true) + club + apres + aide;
  return titre + comptoir('repechage', offre, toi) + bas(peutRetirer(S) ? bt('Refaire le tirage', 'retirer', { petit: 'Une fois par run' }) : '', rep.relances > 0 ? bt('Relancer', 'relancer-roulette', { petit: rep.secours ? 'Plus de vestiaire' : `Il t'en reste ${rep.relances}`, off: !!rep.secours }) : '', signer(p));
}

/* ---------- le quart : ce que le proprio demande, le rival, l'élite ---------- */
/* Ce qu'un objectif demande, en une ligne : le chiffre, et où tu en es. */
function objectifDit(S, o) {
  const R = S.R, Q = R.quart, rival = clubNo(S, Q.rival);
  return { points: `${o.cible} points en ${Q.fin - Q.debut} matchs`, rival: `Battre ${esc(leClub(rival.t))}, au match ${Number(Object.keys(Q.gros).find(k => Q.gros[k] === 'rival')) + 1}`,
    place: `Finir ${o.cible === 1 ? 'premier' : `dans les ${o.cible} premiers`}`, gros: `Gagner ${o.cible} de tes ${controleDe(R).affiches} affiches`,
    hockey: `${maj((REGLES_DU_COACH[R.coach.cle] || { dit: 'jouer son hockey' }).dit)}, ${o.cible} soirs` }[o.sorte];
}
const etatDit = (o, fini) => (o.sorte === 'place' ? rangTxt(o.valeur) : o.sorte === 'rival' ? (o.tenu ? 'Battu' : fini ? 'Perdu' : 'À battre') : `${o.valeur} / ${o.cible}`);
const objectifsHtml = (S, fini = null) => (fini || S.R.quart.objectifs.map(o => ({ ...o, ...etatDeLObjectif(S, o) }))).map(o => `<div class="rn-obj${o.tenu ? ' rn-on' : ''}"><span>${objectifDit(S, o)}</span><em${fini && !o.tenu ? ' class="rn-rg"' : ''}>${etatDit(o, !!fini)}</em></div>`).join('');
const lieuDe = c => (c.visiteur ? esc(aLaVille(c.t)) : `contre ${esc(leClub(c.t))}`);
/* Ce que le proprio demande, en un titre : deux de ses trois demandes, ou une seule tant qu'il est patient. */
const titreDuProprio = R => `Le proprio veut ${controleDe(R).tenir} de ces 3`;
/* La barre d'une vue ouverte de l'accueil : « ‹ Ce soir » y ramène ; à droite, où l'on est, ou le segment de ses vues. */
const retour = droite => `<div class="rn-retour"><button type="button" data-a="vue" data-v=""><i>‹</i>Ce soir</button>${droite}</div>`;
/*
 * LA VUE DU QUART (V34, docs/refonte-v34.md ; JP, 7 déc. 2026). Ce que le proprio demande, le rival, l'élite, tes affiches :
 * elle s'ouvre d'elle-même le premier soir d'un quart (c'est le moment où le proprio parle), puis de la rangée du proprio,
 * quand on veut. « Ce soir » ramène au match.
 */
/*
 * CE QUART (la revue jouée, 21 déc. 2026 : la ligue montait sans que rien ne le dise) : le cran de la ligue (`cranDeLaLigue`), « monte »
 * en entrant dans un quart ; puis ce qui vient. À la bêta, un panneau ; La saison n'en a pas la place : son cran va à l'en-tête de la
 * vue (`cranDuQuart`).
 */
const cranDuQuart = R => { const n = R.quart.n, ici = cranDeLaLigue(R), avant = n ? cranDeLaLigue(R, n - 1) : null; return `<span class="rn-cran" title="${esc(`La ligue au cran ${ici.e} : ${ici.dit}`)}">cran ${ici.e}${avant && ici.e > avant.e ? ' ↑' : ''}</span>`; };
function ceQuartHtml(R) {
  const n = R.quart.n, ici = cranDeLaLigue(R), avant = n ? cranDeLaLigue(R, n - 1) : null, apres = cranDeLaLigue(R, n + 1), fin = cranDeLaLigue(R, RUN.QUARTS.length + 1);
  const ligue = `<b>${avant && ici.e > avant.e ? 'La ligue monte au cran' : 'La ligue au cran'} ${ici.e}</b> : ${ici.dit}.`;
  const suite = n + 1 < RUN.QUARTS.length ? `Au quart ${ROMAINS[n + 1]}, cran ${apres.e}.` : `En séries, cran ${apres.e}${fin.e > apres.e ? `, puis ${fin.e} dès la ${RUN.RONDE_QUI_MONTE + 1}e ronde` : ''}.`;
  return R.cartes ? `<section class="rn-panneau"><div class="rn-k">Ce quart</div><div class="rn-t">${ligue} <span class="rn-gris">${suite}</span></div></section>` : '';
}
/* Un club du quart : le bloc des clubs de tous les menus (`.cd-club-b`, js/cadre.js), et au bout ce qui se gagne contre lui. */
const clubDuQuart = (c, qui, dit, prix) => `<div class="cd-club-b" style="${eq(getTeamBand(c.t, c))}"><span class="cd-ecu"><span>${logo(c.t, 38, c)}</span></span><span class="cd-mots"><small>${qui}</small><b>${esc(clubMot(c))}</b><small>${dit}</small></span><em>${prix}</em></div>`;
function vueDuQuart(S) {
  const R = S.R, Q = R.quart, c = R.soir, rival = clubNo(S, Q.rival), kRival = Number(Object.keys(Q.gros).find(k => Q.gros[k] === 'rival')), mRival = matchNo(S, kRival), jeu = jeuDe(S, rival), I = INTENTIONS[jeu.dominante];
  const kElite = Object.keys(Q.gros).find(k => Q.gros[k] === 'elite'), mElite = kElite != null ? matchNo(S, Number(kElite)) : null, elite = mElite ? clubNo(S, mElite.i) : null;
  const chez = m => (m.visiteur ? 'chez eux' : 'chez toi');
  return `${milieu(`${retour(`<span>Quart ${ROMAINS[Q.n]} · matchs ${Q.debut + 1} à ${Q.fin}${R.cartes ? '' : ` · ${cranDuQuart(R)}`}</span>`)}
  <section class="rn-panneau"><div class="rn-k">${titreDuProprio(R)}</div>${objectifsHtml(S)}
    <div class="rn-t rn-gris rn-pied">${controleDe(R).tenir < 2 ? 'Il est patient cette saison : tous manqués, il te retire un cœur.' : 'Deux manqués sur trois : il te retire un cœur.'} ${R.coeurs === 1 ? '<span class="rn-rg">C\'est ton dernier.</span>' : `Il t'en reste ${R.coeurs}.`}</div></section>
  ${R.regles.saison ? `<section class="rn-panneau"><div class="rn-k">${regleDeSaison(R).ico} La règle de la saison</div><div class="rn-t"><b>${esc(regleDeSaison(R).nom)}</b>. <span class="rn-gris">${esc(regleDeSaison(R).texte)}</span></div></section>` : ''}
  ${carteDeRun(R) ? `<section class="rn-panneau"><div class="rn-k">${CARTES_DE_RUN[carteDeRun(R)].ico} La carte de ta run</div><div class="rn-t"><b>${esc(CARTES_DE_RUN[carteDeRun(R)].nom)}</b>. <span class="rn-gris">${esc(CARTES_DE_RUN[carteDeRun(R)].texte)}</span></div></section>` : ''}
  ${clubDuQuart(rival, 'Le rival du quart', `Match ${kRival + 1}, ${chez(mRival)} · ${rangTxt(rangDe(S, Q.rival))} · ${esc(jeu.mot)}${I ? ` · ${I.ico} ${esc(I.nom)}` : ''}`, 'Une pièce')}
  ${elite ? clubDuQuart(elite, 'L\'élite', `Match ${Number(kElite) + 1}, ${chez(mElite)} · ${rangTxt(rangDe(S, mElite.i))} · au choix`, 'L\'enjeu') : ''}
  ${ceQuartHtml(R)}
  <section class="rn-panneau"><div class="rn-k">Tes affiches</div>
    <div class="rn-t"><b>${Q.affiches} à poser ce quart</b>, ce soir ou à la cédule. <span class="rn-gris">Gagnée : plus de jetons et ${controleDe(R).offerts} joueurs au choix. Non posées, elles se perdent à la fin du quart.</span></div></section>`, 'rn-lecture', 'quart')}
  ${bas(bt('Ce soir', 'vue', { cls: 'go', petit: `Match ${c.k + 1} · ${lieuDe(c)}` }))}`;
}

/* ---------- le bureau : l'accueil, en cinq onglets ---------- */
/* Les cinq onglets du bureau, chacun son icône : celles de la barre du 82-0 (la maison, les lignes, le classement, le chandail), et la pièce pour la masse. */
const ONGLETS = [['bureau', 'Ce soir', 'i-club'], ['alignement', 'Alignement', 'i-list'], ['masse', 'Masse', 'i-masse'], ['ligue', 'Ligue', 'i-chart'], ['club', 'Mon club', 'i-jersey']];
/*
 * Les cinq onglets du bureau : en bas, ou en rail à gauche quand l'écran le permet (la feuille). `seul` : à une page ouverte
 * du bureau, le rail seulement. En séries, le premier est leur tableau ; l'Alignement porte le compte de tes blessés, tant
 * qu'il y en a (V34 : tes lignes ne sont plus recopiées à l'accueil).
 */
const onglets = (S, V, seul = false) => {
  const ici = V.onglet || 'bureau', mot = (k, m) => (k === 'bureau' && S.R.series ? 'Séries' : m), blesses = S.toi.injured.size;
  return `<nav class="rn-onglets${seul ? ' rn-rail-seul' : ''}" aria-label="Le bureau">${ONGLETS.map(([k, m, icone]) => `<button type="button" class="${ici === k ? 'rn-on' : ''}"${ici === k ? ' aria-current="page"' : ''} data-a="onglet" data-v="${k}">${ico(icone)}<span>${mot(k, m)}</span>${k === 'alignement' && blesses ? `<em aria-label="${pluriel(blesses, 'blessé')}">${blesses}</em>` : ''}${k === 'masse' && gratuitsDe(S.R) > 0 ? `<em class="on-pack" aria-label="${pluriel(gratuitsDe(S.R), 'pack gratuit', '')}">${gratuitsDe(S.R)}</em>` : ''}</button>`).join('')}</nav>`;
};
const segment = (a, choix, liste) => `<div class="rn-seg">${liste.map(([k, mot]) => `<button type="button" class="${choix === k ? 'rn-on' : ''}" aria-pressed="${choix === k}" data-a="${a}" data-v="${k}">${mot}</button>`).join('')}</div>`;
/* Le jeu d'un club, en un mot : lu une fois par séance (son style ne dépend pas de ton club). */
function styleDe(S, c) { if (!S.jeux) S.jeux = new Map(); const k = `${c.s}:${c.t}`; if (!S.jeux.has(k)) S.jeux.set(k, jeuDe(S, c)); return S.jeux.get(k); }
const nomDuClubNo = (S, i) => (i === 0 ? 'Ton club' : esc(clubCourt(clubNo(S, i))));
const logoNo = (S, i, n = 18) => logo(i === 0 ? 'YOU' : clubNo(S, i).t, n, i === 0 ? null : clubNo(S, i));
/*
 * LA MISE EN PAGE (V31, docs/refonte-v31.md ; JP, 25 nov. 2026 : *tout le Rogue en fluide*). Une scène rend ses morceaux
 * dans l'ordre où on les lit — l'en-tête (`hud`), les onglets, le milieu, le bas — et aucune position : la feuille les range
 * en grille, à toutes les tailles d'écran. `V.largeur` dit la place dont la scène dispose (étroit, moyen, large :
 * js/run-jeu.js), et elle rend le contenu qui va avec : pas de bloc caché en double.
 * UN SEUL DÉFILEMENT DE HAUT EN BAS PAR COLONNE : le milieu d'une lecture (`rn-lecture`), une colonne de panneaux (`colonne`),
 * ou la boîte d'un tableau (`boite`). Chacune porte un nom (`data-defile`) : la coquille garde sa place quand la même page
 * se redessine.
 */
const etroit = V => !V.largeur || V.largeur === 'etroit', large = V => V.largeur === 'large';
const milieu = (html, cls = '', nom = 'milieu') => `<main class="rn-milieu${cls ? ` ${cls}` : ''}" data-defile="${nom}">${html}</main>`;
const boite = (nom, html) => `<div class="rn-boite" data-defile="${nom}">${html}</div>`;
const colonne = (nom, ...blocs) => `<div class="rn-col" data-defile="${nom}">${blocs.join('')}</div>`;
/* Des vues côte à côte ; `pile` : ce qui s'empile dans une d'elles, au-dessus de sa boîte. */
const cote = (...vues) => `<div class="rn-cote">${vues.join('')}</div>`;
const pile = (...blocs) => `<div class="rn-pilier">${blocs.join('')}</div>`;
const rien = mot => `<div class="rn-t rn-gris rn-rien">${mot}</div>`;
/*
 * LE COMPTOIR (V31, tranche 2, docs/refonte-v31-2.md) : une scène où la run te tend quelque chose — un joueur, une pièce,
 * une pochette, une réponse. Deux blocs, dans l'ordre où on les lit : ce qu'on te tend (`offre`, avec en tête pourquoi on est
 * là), puis ton côté (`toi` : celui que tu choisis, qui sort, ton plafond, tes réponses). La feuille les met d'un trait, ou
 * côte à côte quand l'écran est large ou couché (la règle du rail) : le même contenu à toutes les largeurs.
 */
const comptoir = (nom, offre, toi) => milieu(`${colonne(`${nom}-offre`, offre)}${colonne(`${nom}-toi`, toi)}`, 'rn-comptoir', nom);
/*
 * LE BUREAU (JP, 16 nov. 2026 : *un EHM, mais avec un côté rogue*). L'accueil du Rogue pendant la saison, et pendant les
 * séries (son premier onglet devient le tableau des séries). L'en-tête en haut, les onglets en bas, au même endroit partout.
 * EN SAISON, L'ACCUEIL EST LE MATCH (V34 ; JP, 7 déc. 2026) : son premier onglet, « Ce soir », est la feuille du soir ; les
 * onglets ne sont qu'une vue, ils ne changent rien à la run. Tes jetons, dans l'en-tête, y ouvrent les pochettes.
 */
export function sceneBureau(S, V) {
  const R = S.R, ici = V.onglet || 'bureau', page = { alignement: alignementDuSoir, masse: bilanDesContrats, ligue: ligueDuSoir, club: pageMonClub }[ici];
  const corps = page ? page(S, V) : R.series ? pageSeries(S, V) : !R.quart.lu || V.vue === 'quart' ? vueDuQuart(S) : accueilDuSoir(S, V);
  return `${hud(S, { etal: !R.series })}${onglets(S, V)}${corps}`;
}
const MARQUE = { rival: '<span class="rn-puce rn-r">Le rival</span>', elite: '<span class="rn-puce rn-o">◆ L\'élite</span>', affiche: '<span class="rn-puce rn-o">Affiche</span>' };
/*
 * L'ONGLET ALIGNEMENT. « Lignes » : tes vingt-trois dans l'ordre de la glace (les trios, les paires, le filet, les
 * réservistes), l'accord de chaque ligne à sa tête ; en tuiles pour le coup d'œil, ou en tableau, tous les chiffres. Le visage d'un joueur ouvre sa fiche, d'un toucher (JP, 30 nov.
 * 2026 : *plus facile de consulter les cartes et stats des joueurs, pour meilleure gestion des lignes*) ; le reste de la
 * case le tient. La fiche suit le joueur entre les lignes et l'effectif ; toucher un autre joueur le met en face, et
 * « Échanger » confirme. « Banc » : ton coach, sa règle, tes pièces et leur compte.
 */
/* Ce qu'on compare pour ranger ses lignes : ce qu'il fait chez toi, ce que sa carte dit, ses jambes. [le mot, la valeur, comment la dire] */
function chiffresDuTenu(S, p) {
  const x = S.R.stats[getPlayerKey(p)] || [], n = i => x[i] || 0;
  if (p.p === 'G') return [['OV', coteDe(S, p), v => v], ['Victoires chez toi', n(STATS_G.V), v => v], ['% arr. chez toi', n(STATS_G.TR) ? 1 - n(STATS_G.BC) / n(STATS_G.TR) : 0, v => (v ? pct3(v) : '—')], ['% arr., sa carte', p.sv || 0, pct3], ['Jambes', jambesDe(p), v => v]];
  return [['OV', coteDe(S, p), v => v], ['Points chez toi', n(STATS.B) + n(STATS.A), v => v], ['+/− chez toi', n(STATS.PM), signe], ['Glace par match', n(STATS.PJ) ? n(STATS.TG) / n(STATS.PJ) : 0, v => (v ? virgule(v) : '—')], ['Pts / m, sa carte', ...statsDuJoueur(p)[0].slice(1)], ['Jambes', jambesDe(p), v => v]];
}
/* Les trios que touche un échange de deux cases : [son rang, son relais après, son relais avant] (`lireLeTrio`, js/passifs.js). */
function triosApres(S, i, j) {
  const apres = { ...S.roster, [i]: S.roster[j], [j]: S.roster[i] }, lire = (r, u) => lireLeTrio(SLOTS.filter(s => !s.scratch && s.group === 'F' && s.unit === u).map(s => r[s.i]));
  return [...new Set([i, j].map(k => SLOTS[k]).filter(s => !s.scratch && s.group === 'F').map(s => s.unit))].sort().map(u => [u, lire(apres, u), lire(S.roster, u)]);
}
const relaisGagnes = (S, i, j) => triosApres(S, i, j).reduce((n, [, a, b]) => n + (['relais', 'vrais'].includes(a.sorte)) - (['relais', 'vrais'].includes(b.sorte)), 0);
/* Les quatre comptes viennent de la même permutation que la liste par trio. Un déplacement ne paie pas deux fois. */
function apercuDesCases(S, V, p, si) {
  if (si) {
    const { plus, moins, deplaces, modifies } = si, trios = S.R.cartes ? triosApres(S, V.tenu, V.vise).map(([u, apres]) => `${ord(u + 1)} trio : ${apres.dit}`) : [];
    return [...trios, plus.length && `+${pluriel(plus.length, 'accord')}`, moins.length && `−${pluriel(moins.length, 'accord')}`,
      deplaces.length && `${pluriel(deplaces.length, 'accord')} déplacé${deplaces.length > 1 ? 's' : ''}`,
      modifies.length && `${pluriel(modifies.length, 'duo')} modifié${modifies.length > 1 ? 's' : ''}`].filter(Boolean).join(' · ') || 'Aucun accord ne change.';
  }
  if (V.tenu == null) return signesDe(S).includes(p) ? 'Touche un joueur pour le déplacer.' : 'Prêt · sa case est réservée.';
  const refus = V.refus != null && refusDe(S, V.tenu, V.refus);
  if (refus) {
    const raison = refus.plafond ? 'dépasserait le plafond en remontant du club-école' : `ne joue pas ${{ F: 'à l’avant', D: 'à la défense', G: 'devant le filet' }[refus.groupe] || 'là'}`;
    return `<span class="rn-rg">${esc(court(refus.p))} ${raison}.</span>`;
  }
  if (S.toi.injured.has(p)) return 'Blessé · touche son remplaçant.';
  return SLOTS[V.tenu].scratch ? 'Touche un joueur habillé.' : 'Choisis un autre joueur.';
}
function accordsApresEchange(V, si) {
  const place = i => { const s = SLOTS[i]; return s.scratch ? 'en civil' : s.group === 'G' ? s.role : `${s.role} ${s.unit + 1}`; };
  const groupes = new Map();
  for (const [liste, signe, cls] of [[si.deplaces, '→', 'rn-or'], [si.plus, '+', 'rn-vert'], [si.moins, '−', 'rn-rg'], [si.modifies, 'Duo', 'rn-gris']]) {
    for (const x of liste) {
      const titre = x.de == null ? `${signe} T${x.u + 1}` : `T${x.de + 1} → T${x.u + 1}`;
      if (!groupes.has(titre)) groupes.set(titre, { cls, noms: [] });
      groupes.get(titre).noms.push(esc(x.nom) + (signe === 'Duo' ? ` (${esc(court(x.a))} et ${esc(court(x.b))})` : ''));
    }
  }
  const detail = [...groupes].map(([titre, g]) => `<span class="${g.cls}">${titre} : ${g.noms.join(' · ')}</span>`).join('<br>');
  return `${place(V.tenu)} ↔ ${place(V.vise)} · Banc inchangé<br>${detail || 'Aucun accord ne change.'}`;
}
/* Ce qui cloche chez un habillé (`ceQuiCloche`, js/run.js), en deux ou trois mots sous son nom. */
const CLOCHE_DITE = {
  position: () => 'hors position', haut: () => 'trop haut pour lui', bas: () => 'trop bas pour lui', jambes: () => 'jambes lourdes',
  panne: x => `en panne · ${x.n} m sans but`, surveille: x => `surveillé · ${x.n} %`, dette: x => `doit ${String(Math.round(x.n * 10) / 10).replace('.', ',')} but${x.n >= 2 ? 's' : ''}`, mieux: x => `${court(x.p)} fait mieux`,
};
/* Les demi-paliers comptent aussi. Le détail explique le total avec tous les signés. */
function pieceDuPlan(S, k, { n, marche, compte, seuil, effet }, retenue) {
  const P = PIECES[k], chiffre = compteDuBanc;
  const manque = seuil == null ? 'Dernière marche atteinte' : `Encore ${chiffre(seuil - n)} pour la marche ${marche + 1}`;
  const impact = `<span class="${marche ? 'rn-vert' : 'rn-or'}">${effet()}</span>`;
  const bouton = `<button type="button" class="rn-plan-piece" data-a="piece-du-plan" data-v="${k}" aria-pressed="${retenue}"${retenue ? ' data-ici' : ''}>${carteP(k)}<span>
    <span><b>${esc(P.nom)}</b><span class="rn-gris">${compte}</span></span>
    ${marche ? '' : `<span class="rn-gris">Compte ${esc(P.qui)} · il manque ${chiffre(seuil - n)}</span>`}${impact}</span></button>`;
  if (!retenue) return { bouton };
  const joueurs = signesDe(S).map(p => [p, apportDe(k, p)]).filter(([, a]) => a > 0).sort((a, b) => b[1] - a[1]);
  const liste = joueurs.map(([p, a]) => `<span>${esc(p.n)}<b>+${chiffre(a)}</b></span>`).join('');
  const fiche = `<section class="rn-detail-plan rn-t" aria-live="polite"><div>${carteP(k, `${compte} · ${manque}<br>${impact}`)}<div><h2>${esc(P.nom)}</h2>${impact}
    <div>${compte} · ${manque}</div></div></div><h3>Compte ${esc(P.qui)}</h3>${liste || 'Personne chez toi ne compte encore.'}</section>`;
  return { bouton, fiche };
}
function planDeMatch(S, V) {
  const R = S.R, c = R.soir, coach = COACHS[R.coach.cle], regle = !R.series && REGLES_DU_COACH[R.coach.cle];
  const adv = c || (R.series && clubNo(S, R.series.moi.adv)), leur = c && leurJeuDit(V), actives = [], autres = [];
  const choix = R.banc.includes(V.piecePlan) ? V.piecePlan : R.banc[0];
  let detail = '';
  for (const k of R.banc) {
    const etat = etatPiece(S, k), { bouton, fiche } = pieceDuPlan(S, k, etat, k === choix);
    (etat.marche ? actives : autres).push(bouton);
    if (fiche) detail = fiche;
  }
  const groupe = (titre, pieces) => pieces.length ? `<section><h3>${titre}</h3>${pieces.join('')}</section>` : '';
  const libres = CASES_DU_BANC - R.banc.length;
  const liste = `<div class="rn-plan-match rn-t">
    <header><div class="rn-gris">Plan de match${c ? ` · ${c.visiteur ? 'Chez eux' : 'Chez toi'}` : R.series ? ` · ${RONDES[R.series.ronde]}` : ''}</div>
    ${adv ? `${logo(adv.t, 46, adv)}<h2>Contre ${esc(leClub(adv.t))}</h2>` : ''}
    ${leur ? `<div>Leur jeu : ${leur}</div>` : ''}
    <div class="rn-gris">${esc(R.coach.n || coach.nom)}${R.coach.n ? ` · ${esc(coach.nom)}` : ''}${regle ? ` · +${regle.jetons} jetons pour ${esc(regle.dit)}` : ''}</div></header>
    ${groupe('Tes avantages ce soir', actives)}${groupe('À activer', autres)}
    ${libres ? rien(`${pluriel(libres, 'case')} libre${libres > 1 ? 's' : ''} : un rival battu, une élite, le marché du quart.`) : ''}
    ${sousLeBanc(S)}${inviteDe(['banc'], V.carnet || []) ? inviteHtml(S, 'banc') : ''}</div>`;
  const plan = boite('banc', liste), fiche = boite(`apports-${choix}`, detail);
  if (etroit(V) && V.ficheBanc && detail) return milieu(fiche, 'rn-tables') + bas(bt(V.detailBureau ? 'Retour aux joueurs' : 'Retour au plan de match', 'fermer-plan'));
  return milieu(vuesDAlignement(R, 'banc') + (etroit(V) || !detail ? plan : cote(plan, fiche)), 'rn-tables rn-banc-plan');
}
/* Les trois vues d'Alignement ; la troisième, dans la run aux cartes seulement. */
const vuesDAlignement = (R, seg) => segment('seg-a', seg, [['lignes', 'Lignes'], ['banc', 'Banc'], ...(R.cartes ? [['paquet', 'Cartes']] : [])]);
/*
 * TA SÉQUENCE, sous tes six cartes (V43 ; JP, 28 déc. 2026, sur carte : *une séquence à la fois*) : celle qui court et ce qu'il en reste, ou la
 * place libre, qui ouvre les trois cartes. Le chiffre vient de js/run.js `sequencesPour`, ce que le moteur donnera par match.
 */
const enFeu = x => x.eux.map(p => esc(court(p))).join(', ');
const gainDe = x => (x.cle === 'substitut' ? `−${Math.round(x.gain * 100)} %` : `+${virgule(x.gain, 2)}`);
const cartonDeSequence = (cle, p, dit, fx, { cls = '', attr = '' } = {}, balise = 'button') => `<${balise}${balise === 'button' ? ' type="button"' : ''} class="pm-carte fam-${SEQUENCES[cle].famille}${cls}" ${attr}>${p ? `<span class="pm-vis">${headshotHtml(p)}</span>` : ''}<span class="pm-nom"><b>${esc(SEQUENCES[cle].nom)}</b><small>${dit}</small></span>${fx ? `<em>${fx}</em>` : ''}</${balise}>`;
function sequenceHtml(S) {
  const x = sequenceEnCours(S), offre = !x && Object.keys(SEQUENCES).some(cle => sequencesPour(S, cle).length);
  if (!x && !offre) return '';
  const dit = x ? `<b>${esc(SEQUENCES[x.cle].nom)}</b> : ${enFeu(x)} en feu, encore ${pluriel(x.reste, x.cle === 'substitut' ? 'départ' : 'match')}` : '<b>Séquence</b> : lancer un joueur en feu';
  return x ? `<p class="dk-ligne fam-${SEQUENCES[x.cle].famille}">${dit}</p>` : `<button type="button" class="dk-ligne" data-a="sequence-ouvrir">${dit}<span>›</span></button>`;
}
function choixSequenceHtml(S, vu, pc) {
  const offres = Object.keys(SEQUENCES).map(cle => ({ cle, L: sequencesPour(S, cle) })), cle = vu.cle;
  const mot = x => (x.cle === 'substitut' ? `${enFeu(x)} · buts accordés, ${x.matchs} départs` : `${enFeu(x)} · but${x.gain >= 2 ? 's' : ''} par match, ${x.matchs} matchs`);
  const detail = x => (x.cle === 'substitut' ? `${esc(court(x.p))} garde comme un bon partant pendant ${x.matchs} départs. Ensuite, il en accorde plus qu'à son habitude, tant qu'il n'a pas rendu les buts épargnés.`
    : `${x.eux.length > 1 ? 'Chacun marque' : `${esc(court(x.p))} marque`} au rythme d'un premier trio pendant ${x.matchs} matchs. Ensuite, ${x.eux.length > 1 ? 'chacun' : 'il'} refroidit tant qu'il n'a pas rendu les buts en trop, séries comprises.`);
  const { L } = offres.find(o => o.cle === cle), choisi = L.find(y => getPlayerKey(y.p) === vu.qui) || L[0];
  const joueurs = L.map(y => `<button type="button" data-a="sequence-qui" data-v="${esc(getPlayerKey(y.p))}" aria-pressed="${y === choisi}"><span class="pm-vis">${headshotHtml(y.p)}</span><b>${y.u != null ? `${y.u ? `${y.u + 1}e` : '1er'} trio` : esc(court(y.p))}</b><small>${gainDe(y)}</small></button>`).join('');
  const suite = `<p class="pm-detail" aria-live="polite">${detail(choisi)}</p>${pc ? '<h3>Qui part en feu</h3>' : ''}<div class="pm-qui" role="group" aria-label="Qui part en feu"${pc ? '' : ` data-defile="sequence-${cle}"`}>${joueurs}</div>`;
  const liste = offres.map(({ cle: c, L }) => {
    const ici = c === cle, x = ici ? choisi : L[0];
    if (!x) return cartonDeSequence(c, null, c === 'substitut' ? 'Tes gardiens sont déjà bons, blessés ou en dette' : 'Ne sert à personne chez toi en ce moment', '', { attr: 'disabled' });
    return cartonDeSequence(c, x.p, mot(x), gainDe(x), { cls: ici ? ' pm-ici' : '', attr: `data-a="sequence-choisir" data-v="${c}" aria-pressed="${ici}"` }) + (ici && !pc ? suite : '');
  }).join('');
  const regle = 'Une à la fois. Lancée, elle ne s’arrête plus.';
  const lancer = `<button type="button" class="btn gold pm-garder" data-a="sequence-lancer">Lancer ${esc(SEQUENCES[cle].nom)}</button>`;
  if (pc) return `<h3>Séquence<small>${regle}</small></h3><div class="pm-choix">${liste}</div>${suite}${lancer}`;
  return `<div class="pm-voile" data-a="deck-fermer"></div><section class="pm-feuille" role="dialog" aria-modal="true" aria-label="Séquence"><header><h3>Séquence</h3><button type="button" class="pm-x" data-a="deck-fermer" aria-label="Fermer">✕</button><p>${regle}</p></header>
    <div class="pm-choix" data-defile="deck-choix">${liste}</div>${lancer}</section>`;
}
/* Le même deck dans Alignement › Cartes et juste avant de jouer. Seule cette deuxième entrée lance le match. */
export function scenePlan(S, V, M = V.plan) {
  const soir = V.ecran === 'plan', c = S.R.soir, vues = soir ? '' : vuesDAlignement(S.R, 'paquet');
  if (!M) return milieu(vues + rien('Ton deck se prépare…'), 'pm-milieu', 'plan');
  const eux = M[M.humain === 'A' ? 'B' : 'A'], sequence = V.vu?.k === 'sequence', seq = sequenceHtml(S), i = placeOuverte(M, V);
  const tete = soir ? `<header class="pm-tete"><button type="button" data-a="quitter-plan" aria-label="Retour à Ce soir">‹</button><span><b>Ce soir · contre ${esc(leClub(eux.tag))}</b><small>Une idée, six cartes. Elles partent toutes seules.</small></span>${logo(eux.tag, 38, c.s)}</header>` : '';
  const jouer = soir ? bas(bt(estDuel(c) ? 'Au combat' : 'Jouer le match', 'jouer-plan', { cls: 'go', petit: 'Le deck reste pour les prochains matchs' })) : '';
  if (etroit(V)) {
    const feuille = sequence ? choixSequenceHtml(S, V.vu, false) : V.vu ? placeHtml(M, i, headshotHtml) : '';
    return tete + milieu(vues + deckHtml(M, headshotHtml) + seq, 'pm-milieu', 'plan') + jouer + feuille;
  }
  const choix = sequence ? choixSequenceHtml(S, V.vu, true) : placeHtml(M, i, headshotHtml, true);
  return tete + milieu(vues + cote(colonne('plan', deckHtml(M, headshotHtml, sequence ? -1 : i), seq), colonne(`choix-${sequence ? 'sequence' : i}`, choix)), 'rn-plan-cartes') + jouer;
}
/* UN PASSIF PAR JOUEUR (js/passifs.js) : sur sa ligne, son nom, quand il part et ce qu'il fait ; sur sa fiche, pourquoi c'est le sien, et la source de son histoire. */
const lignePassif = (p, x) => `<li class="ps-ligne fam-${x.famille}"><span class="pm-vis">${headshotHtml(p)}</span><span><small>${nomQuiOuvre(p, esc(court(p)))} ${esc(p.s)}</small><b>${esc(x.nom)}</b><span>${esc(x.texte)}</span></span></li>`;
function passifsHtml(S) {
  const L = SLOTS.filter(s => !s.scratch && S.roster[s.i]).map(s => S.roster[s.i]).map(p => [p, passifDe(p)]).filter(([, x]) => x);
  return L.length ? `<section class="ps"><h3>Tes passifs</h3><p>Ils partent tout seuls quand leur moment arrive. Dans un trio, celui qui récupère appelle celui qui passe, qui appelle celui qui tire. Deux pareils se nuisent.</p><ul>${L.map(([p, x]) => lignePassif(p, x)).join('')}</ul></section>` : '';
}
/* Ce qui joue hors du deck, sous ton banc : les passifs de tes habillés, ta règle de saison, ta carte de run et tes bonis. */
function sousLeBanc(S) {
  const R = S.R, regle = R.regles.saison ? regleDeSaison(R) : null, run = R.cartes && carteDeRun(R) ? CARTES_DE_RUN[carteDeRun(R)] : null;
  const dits = [regle ? `${regle.ico} <b>${esc(regle.nom)}</b> · la saison` : '', run ? `${run.ico} <b>${esc(run.nom)}</b> · ta run` : '', ...Object.entries(R.bonus || {}).filter(([, n]) => n > 0).map(([cle, n]) => `<span class="rn-vert">${esc(BONUS_JEU[cle].nom)} ×${n}</span>`)].filter(Boolean);
  return (dits.length ? `<div class="rn-panneau rn-t rn-regles">${dits.map(r => `<span>${r}</span>`).join('')}</div>` : '') + (R.cartes ? passifsHtml(S) : '');
}
/* Ce qu'il a fait chez toi, en un chiffre : ses points ; un gardien, ses victoires. */
const pointsChezToi = (S, p) => { const x = S.R.stats[getPlayerKey(p)] || [], n = i => x[i] || 0; return p.p === 'G' ? `${n(STATS_G.V)} v` : n(STATS.B) + n(STATS.A); };
/* La couleur du club de sa carte, à l'année de sa carte, en léger fond sous son visage (JP, 2 janv. 2027 : *légère couleur de l'équipe du joueur*). */
const auClub = p => { const c = fondEquipe(p.t, 0.035, p); return c ? ` style="--eq:${c}"` : ''; };
/* Une sélection pour les deux vues. Les cases sont toujours celles de la glace, même après un tri. */
function effectifTrie(S, V, cases, liens, etat, versSaFiche, alerte) {
  const titres = ['Joueur', 'Pos', 'OV', 'PJ', 'B', 'A', 'Pts', '+/−', 'T', 'Jambes', 'Salaire', 'Accords', 'MÉ', 'BL', 'TG'];
  const lignes = cases.map(s => {
    const p = S.roster[s.i], x = S.R.stats[getPlayerKey(p)] || [], n = i => x[i] || 0;
    const stats = p.p === 'G' ? [n(STATS_G.D), n(STATS_G.V), n(STATS_G.P), n(STATS_G.DP), n(STATS_G.TR) ? pct3(1 - n(STATS_G.BC) / n(STATS_G.TR)) : '—', n(STATS_G.TR)]
      : [n(STATS.PJ), n(STATS.B), n(STATS.A), n(STATS.B) + n(STATS.A), n(STATS.PM), n(STATS.T)];
    const fin = p.p === 'G' ? ['—', n(STATS_G.BL), '—'] : [n(STATS.ME), n(STATS.BL), n(STATS.PJ) ? n(STATS.TG) / n(STATS.PJ) : 0];
    return { s, p, valeurs: [p.n, s.scratch ? 'Rés' : p.p === 'G' ? 'G' : `${s.role} ${s.unit + 1}`, coteDe(S, p), ...stats, jambesDe(p), prixDe(S, p), liens(p).length, ...fin] };
  });
  const tri = V.triEffectif, sens = V.sensEffectif || 1;
  const tete = titres.map((t, i) => `<button type="button" data-a="tri-effectif" data-v="${i}" aria-pressed="${i === tri}" aria-label="Trier par ${t}">${t}${tri === i ? (sens > 0 ? ' ↑' : ' ↓') : ''}</button>`);
  const corps = gardiens => {
    const liste = lignes.filter(x => (x.p.p === 'G') === gardiens);
    if (tri != null) liste.sort((a, b) => {
      if (tri === 1) return sens * (a.s.i - b.s.i);
      const x = a.valeurs[tri], y = b.valeurs[tri];
      return sens * (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'fr-CA'));
    });
    return liste.map(({ s, p, valeurs }) => {
      const cellules = valeurs.map(esc), m = alerte(s, p);
      cellules[0] = `${visage(p)}<span class="rn-qui"><span>${esc(p.n)}</span>${m ? `<small class="${m[0]}">${m[1]}</small>` : ''}</span>`;
      cellules[10] = money(valeurs[10]);
      if (!gardiens) { cellules[7] = signe(valeurs[7]); cellules[14] = valeurs[3] ? virgule(valeurs[14]) : '—'; }
      return `<div class="al-rang"${auClub(p)}>${ligne(cellules, { a: s.extra ? '' : 'case', v: s.i, cls: etat(s), pressee: [V.tenu, V.vise].includes(s.i) })}${versSaFiche(p)}</div>`;
    }).join('');
  };
  const filet = `<div class="rn-l al-groupe">${['Gardiens', '', '', 'D', 'V', 'P', 'DP', '% arr.', 'TR', '', '', '', '', 'BL', ''].map(t => `<span>${t}</span>`).join('')}</div>`;
  return boite('chiffres', tableau('minmax(162px,1fr) 48px 46px repeat(6,44px) 59px 72px 62px repeat(3,44px)', tete, [corps(false), filet, corps(true)], 'rn-alig rn-large rn-tri al-effectif'));
}
// Le blessé garde sa case même si son remplaçant fait gagner un accord.
function nomDuDuo(S, p) {
  const matchs = S.toi.injured.get(p);
  return esc(court(p)) + (matchs ? ` <span class="rn-rg">(blessé · ${matchs})</span>` : '');
}
/* Le comparatif ouvre les deux cartes. En dessous, les partenaires actuels du premier joueur, avant l’échange. */
function ficheDesCases(S, V, p, liens, si, resume) {
  const q = si && S.roster[V.vise], stats = chiffresDuTenu(S, p);
  const carte = j => `<button type="button" data-a="fiche" data-v="${esc(getPlayerKey(j))}" aria-label="La fiche ${deNom(esc(j.n))}${S.toi.injured.has(j) ? ', blessé' : ''}">${visage(j)}<b>${nomDuDuo(S, j)}</b></button>`;
  const accords = liens.map(x => {
    const autre = x.a === p ? x.b : x.a, s = SLOTS.find(c => S.roster[c.i] === autre);
    const noms = `<span>${esc(x.aff.nom)}</span><b>${esc(autre.n)}</b>`;
    return s ? `<button type="button" data-a="examiner" data-v="${s.i}">${noms} ›</button>` : `<div>${noms}</div>`;
  }).join('');
  const identite = `${esc(positionLabel(p))} · ${esc(p.s)} · ${signesDe(S).includes(p) ? money(prixDe(S, p)) : 'Prêt'}`;
  const badges = badgesDe(p).map(b => `${esc(b.nom)} ${PALIERS[b.palier].nom}`).join(' · ');
  let haut;
  if (q) {
    const autres = chiffresDuTenu(S, q);
    const chiffres = stats.map(([nom, x, dire], i) => {
      const [, y, direY] = autres[i];
      return `<span${x > y ? ' class="rn-mieux"' : ''}>${dire(x)}</span><em>${nom}</em><span${y > x ? ' class="rn-mieux"' : ''}>${direY(y)}</span>`;
    }).join('');
    haut = `<section class="rn-tenu"><div class="rn-face">${carte(p)}<div class="rn-cmp">${chiffres}</div>${carte(q)}</div>
      <div aria-live="polite">${accordsApresEchange(V, si)}</div></section><h3>${esc(p.n)}</h3><div>${identite}</div><div class="rn-gris">${badges}</div>`;
  } else {
    haut = `<button class="al-identite"${auClub(p)} type="button" data-a="fiche" data-v="${esc(getPlayerKey(p))}">${visage(p)}<span><b>${esc(p.n)} ›</b><br>${identite}</span></button>
      <div aria-live="polite" class="rn-gris">${resume}</div><div class="rn-gris">${badges}</div>${stats.map(([nom, n, dire]) => `<div>${nom}<b>${dire(n)}</b></div>`).join('')}`;
  }
  return `<section class="al-portrait rn-t">${haut}<h3>Accords sur la glace</h3>${accords || 'Aucun accord dans cette case.'}</section>`;
}
function alignementDuSoir(S, V) {
  const R = S.R, seg = V.segA || 'lignes';
  if (seg === 'paquet' && R.cartes) return scenePlan(S, V);
  if (seg === 'banc') return planDeMatch(S, V);
  const tenu = V.tenu, pc = large(V), tel = etroit(V), cases = SLOTS.filter(s => S.roster[s.i]);
  const joueurs = cases.map(s => S.roster[s.i]);
  const joueur = S.roster[tenu] || joueurs.find(p => getPlayerKey(p) === V.observe) || joueurs.find(p => p === V.intention?.cible) || joueurs[0];
  if (!joueur) return milieu(vuesDAlignement(R, seg) + rien('Aucun joueur à afficher.'), 'rn-tables');
  const unites = accordsDe(S), accords = unites.flat(), essais = new Map();
  const essai = i => {
    if (tenu == null || i == null || i === tenu) return null;
    if (!essais.has(i)) essais.set(i, siTenu(S, tenu, i));
    return essais.get(i);
  };
  const liens = p => accords.filter(x => x.a === p || x.b === p);
  const proches = new Set(liens(joueur).map(x => x.a === joueur ? x.b : x.a));
  // Qui joue pour qui ce soir : le blessé garde sa case, le jeu dit son remplaçant ; mettre un autre joueur à sa case, c'est le choisir.
  const subs = remplacantsDuSoir(S), pourLui = new Map(subs.map(x => [x.blesse, x.pour])), ilRemplace = new Map(subs.filter(x => x.pour).map(x => [x.pour, x.blesse]));
  const cloche = ceQuiCloche(S);
  const mot = (s, p) => {
    const bl = S.toi.injured.get(p), c = cloche.get(s.i), pour = pourLui.get(p), si = essai(s.i);
    if (bl) return ['rn-rg', `blessé · ${bl}${pourLui.has(p) ? ` · ${pour ? `${esc(court(pour))} joue` : 'un remplaçant'}` : ''}`];
    if (s.extra) return ['rn-gris', `Prêt${ilRemplace.has(p) ? ` · pour ${esc(court(ilRemplace.get(p)))}` : ''}`];
    if (ilRemplace.has(p)) return ['rn-or', `joue pour ${esc(court(ilRemplace.get(p)))}`];
    // À la run à cartes, tenir un avant dit les relais que l'échange fait ou défait ; les accords se lisent dans « Comparer ».
    if (si && S.R.cartes && s.group === 'F' && SLOTS[V.tenu].group === 'F') { const d = relaisGagnes(S, V.tenu, s.i); return d ? [d > 0 ? 'rn-vert' : 'rn-rg', `${d > 0 ? '+' : '−'}${Math.abs(d)} relais`] : metier(s, p); }
    if (si?.moins.length) return ['rn-rg', `${si.plus.length ? `<span class="rn-vert">+${si.plus.length}</span> ` : ''}−${pluriel(si.moins.length, 'accord')}`];
    if (si?.plus.length) return ['rn-vert', `+ ${esc(si.plus[0].nom)}${si.plus.length > 1 ? ` +${si.plus.length - 1}` : ''}`];
    if (c) return ['rn-rg', esc(CLOCHE_DITE[c.sorte](c))];
    // Sur sa lancée (`lanceeDe`, js/sim.js) : le moteur le fait mieux finir tant que ça dure ; la seule marque verte.
    if (!s.scratch && p._dette && p._dette.n > 0) return ['rn-vert', p.p === 'G' ? `vole le filet · ${p._dette.n} d` : `séquence · ${p._dette.n} m`];
    return !s.scratch && lanceeDe(p, p._recents) === 'lancee' ? ['rn-vert', 'sur sa lancée'] : null;
  };
  // LE RELAIS (js/passifs.js) : à la run à cartes, un avant dit le métier de son passif et son trio dit s'il tient ; le remplaçant du soir y compte pour son blessé.
  const ceSoir = p => (pourLui.has(p) ? pourLui.get(p) : p), trioDuSoir = u => lireLeTrio(SLOTS.filter(s => !s.scratch && s.group === 'F' && s.unit === u).map(s => ceSoir(S.roster[s.i])));
  const metier = (s, p) => (S.R.cartes && !s.scratch && s.group === 'F' ? [{ aide: 'rn-vert', nuit: 'rn-rg' }[trioDuSoir(s.unit).de(p)] || '', METIER_DIT[metierDe(p)]] : null);
  const poste = s => (s.scratch ? 'Rés' : s.group === 'G' ? 'G' : s.role);
  const etat = s => {
    if (tenu === s.i || V.vise === s.i || V.bouge?.includes(s.i)) return 'rn-on';
    if (tenu != null && !essai(s.i)) return 'rn-non';
    return proches.has(S.roster[s.i]) ? 'al-partenaire' : S.roster[s.i] === joueur ? 'al-observe' : '';
  };
  // Le reste de la case tient le joueur ; par-dessus son visage, un bouton à lui ouvre sa fiche (deux boutons ne s'emboîtent pas).
  const versSaFiche = p => `<button type="button" class="rn-vers-fiche" data-a="fiche" data-v="${esc(getPlayerKey(p))}" aria-label="La fiche ${deNom(esc(p.n))}"></button>`;
  const enCase = s => (s.extra ? 'disabled' : `data-a="case" data-v="${s.i}" aria-pressed="${tenu === s.i || V.vise === s.i}"`);
  const tuile = s => {
    const p = S.roster[s.i];
    if (!p) return `<span class="al-case al-vide">${poste(s)} · case vide</span>`;
    const m = mot(s, p) || metier(s, p), n = coteDe(S, p), j = jambesDe(p);
    return `<div class="al-case ${etat(s)}"${auClub(p)}><button type="button" class="al-joueur" ${enCase(s)}>${visage(p)}<span class="al-nom">${esc(court(p))}</span><span class="al-pts"><i class="al-place">${poste(s)} · </i>${pointsChezToi(S, p)}${p.p === 'G' ? '' : ' pts'}</span><b class="${n >= 84 ? 'rn-vert' : n >= 74 ? '' : 'rn-gris'}">${n || '—'}</b>${m ? `<span class="al-mot ${m[0]}">${m[1]}</span>` : `<span class="al-mot">${badgesHtml(p)}</span>`}<i class="al-jambes${j < 70 ? ' al-lourdes' : j < 85 ? ' al-usees' : ''}" style="width:${j}%" role="img" aria-label="jambes ${j}"></i></button>${versSaFiche(p)}</div>`;
  };
  const enTuiles = !V.chiffres;
  const unite = (nom, groupe, u) => {
    const places = SLOTS.filter(s => groupe ? !s.scratch && s.group === groupe && (u == null || s.unit === u) : s.scratch && (!s.extra || S.roster[s.i]));
    const acc = unites[u] || [];
    const relais = S.R.cartes && groupe === 'F' ? trioDuSoir(u) : null;
    const dit = relais ? `<em class="${relais.sorte ? (relais.sorte === 'doublon' ? 'rn-rg' : 'rn-vert') : ''}">${relais.dit}</em>` : acc.length ? `<em>${esc(acc[0].aff.nom)}${acc.length > 1 ? ` +${acc.length - 1}` : ''}</em>` : '';
    return `<section class="al-unite"><h5><span>${nom}</span>${dit}</h5><div style="--n:${Math.min(3, places.length)}">${places.map(tuile).join('')}</div></section>`;
  };
  const glace = () => {
    const devant = [0, 1, 2, 3].map(u => unite(`${ord(u + 1)} trio`, 'F', u)).join('');
    const derriere = [0, 1, 2].map(u => unite(`${u + 1}${u ? 'e' : 're'} paire`, 'D', u)).join('') + unite('Le filet', 'G') + unite('En civil');
    return pc ? `<div class="al-glace">${boite('avants', devant)}${boite('arriere', derriere)}</div>` : boite('lignes', devant + derriere);
  };
  const detail = tel && V.detailBureau, si = essai(V.vise), resume = apercuDesCases(S, V, joueur, si);
  const lignes = detail ? '' : enTuiles ? glace() : effectifTrie(S, V, cases, liens, etat, versSaFiche, mot);
  // « Ranger au mieux » refait tout, alors il se confirme d'un second toucher.
  const tete = `<div class="al-tete">${[['', 'Plan de match'], ['tout', 'Effectif']].map(([k, nom]) => `<button type="button" class="${(V.chiffres ? 'tout' : '') === k ? 'rn-on' : ''}" aria-pressed="${(V.chiffres ? 'tout' : '') === k}" data-a="chiffres" data-v="${k}">${nom}</button>`).join('')}<button type="button" class="al-ranger${V.ranger ? ' rn-arme' : ''}" data-a="ranger">${V.ranger ? 'Tout refaire ?' : 'Ranger au mieux'}</button></div>`;
  const menu = detail ? `<div class="al-voisins">${retourListe(enTuiles ? 'Plan de match' : 'Effectif')}${flechesDuDetail(S, V, joueur)}</div>` : `<div class="al-menu">${vuesDAlignement(R, seg)}${tete}</div>`;
  // Après un échange : ce qui a bougé reste allumé, une ligne le dit, « Défaire » y ramène (un seul niveau).
  const ou = i => { const c = SLOTS[i]; return c.scratch ? 'en civil' : c.group === 'G' ? (c.unit ? 'auxiliaire' : 'devant le filet') : c.group === 'F' ? `au ${ord(c.unit + 1)} trio` : `à la ${c.unit + 1}${c.unit ? 'e' : 're'} paire`; };
  const bouge = tenu == null && V.bouge ? `<section class="rn-panneau rn-bouge"><div class="rn-t">${V.bouge.filter(i => S.roster[i]).map(i => `<b>${esc(court(S.roster[i]))}</b> ${ou(i)}`).join(' · ')}</div>${bt('Défaire', 'defaire')}</section>` : '';
  const gestes = tenu == null ? bouge : `<div class="rn-gestes">${bt('Lâcher', 'lacher')}${bt('Échanger', 'echanger', { cls: 'gold', off: !si })}</div>`;
  if (tel && !detail) {
    const nom = si ? `${nomDuDuo(S, joueur)} ↔ ${nomDuDuo(S, S.roster[V.vise])}` : esc(joueur.n);
    const bas = bouge || apercuListe('', nom, resume, si ? 'Comparer' : 'Détail') + (si || V.refus != null ? gestes : '');
    return milieu(`${menu}${lignes}<div class="al-bas">${bas}</div>`, 'rn-tables al-bureau');
  }
  const leur = leurJeuDit(V), signe = signesDe(S).includes(joueur);
  const banc = `<div class="al-pieces">${R.banc.map(k => {
    const { compte, effet } = etatPiece(S, k), apport = signe && apportDe(k, joueur);
    return `<button type="button" data-a="apport" data-v="${k}"><b>${esc(PIECES[k].nom)}${apport ? ` <span class="rn-vert">+${compteDuBanc(apport)}</span>` : ''}</b> · ${compte}<br><span class="rn-gris">${effet()}</span></button>`;
  }).join('')}</div>`;
  const contexte = `<div class="al-contexte rn-t">${R.soir ? `Contre ${esc(leClub(R.soir.t))} · ` : ''}${leur || 'Plan de match'}<span>Masse ${money(masseDe(S))} · Espace ${money(espaceDe(S))}</span></div>`;
  const pieces = `<h3 class="rn-t">Ton banc · apport ${esc(deNom(court(joueur)))}</h3>${banc}`;
  const fiche = boite('joueurs-alignement', ficheDesCases(S, V, joueur, liens(joueur), si, resume) + (pc && enTuiles ? '' : pieces) + (pc ? '' : contexte));
  return milieu(menu + (pc ? contexte + (enTuiles ? banc : '') : '') + (detail ? fiche + gestes : cote(lignes, pile(fiche, gestes))), 'rn-tables al-bureau');
}
/* MASSE. Deux façons de classer les mêmes joueurs : par salaire ou par espace disponible après leur départ. */
/* Le contrat déchiré (V35), quand ta carte de run le permet : qui revient, qui repart, d'un toucher. */
function panneauDechire(S) {
  const d = dechirable(S);
  if (!d) return '';
  const C = CARTES_DE_RUN.dechire;
  return `<section class="rn-panneau"><div class="rn-k">${C.ico} ${esc(C.nom)}</div><div class="rn-t"><b>${esc(court(d.revient))}</b> revient, ${esc(court(d.repart))} repart. <span class="rn-gris">Une fois dans la run.</span></div><div class="rn-gestes">${bt('Déchirer le contrat', 'dechirer', { cls: 'gold' })}</div></section>`;
}
/* À deux colonnes on lit la fiche en choisissant. Au téléphone on garde la liste et son aperçu jusqu’à « Détail ». */
const retourListe = nom => `<button type="button" class="rn-retour-liste" data-a="fermer-detail" data-ici>‹ ${nom}</button>`;
const apercuListe = (image, nom, chiffre, action = 'Détail') => `<button type="button" class="rn-apercu-bas" data-a="detail-bureau">${image}<span aria-live="polite"><b>${nom}</b><br>${chiffre}</span><b>${action} ›</b></button>`;
function comparaisonDuBureau(V, liste, fiche, retour, image, nom, chiffre) {
  if (!etroit(V)) return cote(liste, fiche);
  return V.detailBureau ? retourListe(retour) + fiche : liste + apercuListe(image, nom, chiffre);
}
/* Le joueur d'avant et celui d'après, dans l'ordre de l'écran ; la liste fait le tour. */
export function voisinsDe(S, V, cle) {
  const tous = SLOTS.filter(s => S.roster[s.i]).map(s => getPlayerKey(S.roster[s.i])), vus = (V.ordre || []).filter(k => tous.includes(k));
  const ordre = vus.length === tous.length ? vus : tous, i = ordre.indexOf(cle), n = ordre.length;
  if (i < 0 || n < 2) return null;
  const de = j => { const k = ordre[(j + n) % n]; return { cle: k, nom: court(Object.values(S.roster).find(p => p && getPlayerKey(p) === k)) }; };
  return { rang: i + 1, total: n, avant: de(i - 1), apres: de(i + 1) };
}
function flechesDuDetail(S, V, p) {
  const v = V.vise == null && voisinsDe(S, V, getPlayerKey(p));
  return v ? [[-1, v.avant, 'précédent'], [1, v.apres, 'suivant']].map(([sens, x, mot]) => `<button type="button" data-a="voisin" data-v="${sens} ${esc(x.cle)}" data-voisin="${sens}" data-nom="${esc(x.nom)}" aria-label="Joueur ${mot} : ${esc(x.nom)}">${sens < 0 ? '‹' : '›'}</button>`).join('') : '';
}
/* L'arrivant peut lui-même changer les allègements. Ici on libère la case ; à l'échange on y met le vrai joueur. */
function contratsEtDeparts(S) {
  const charge = chargeParCase(S), espace = espaceDe(S);
  return SLOTS.filter(s => !s.extra && S.roster[s.i]).map(s => {
    const p = S.roster[s.i], k = getPlayerKey(p), reste = resteDe(S, p), montant = charge(s);
    const disponible = espaceDe({ ...S, roster: { ...S.roster, [s.i]: null } }) - reste;
    return { p, s, k, salaire: prixDe(S, p), montant, reste, disponible, libere: disponible - espace,
      poste: s.scratch ? 'Rés' : s.group === 'G' ? 'G' : s.role, part: `${virgule(100 * montant / S.R.plafond)} %`,
      matchs: S.R.stats[k]?.[p.p === 'G' ? STATS_G.D : STATS.PJ] || 0 };
  }).sort((a, b) => b.salaire - a.salaire);
}
function tableauDesContrats(lignes, elu, sorties, pc) {
  const retenue = sorties && pc && lignes.some(x => x.reste !== x.libere);
  const titres = [...(pc ? ['Pos'] : []), 'Joueur', ...(sorties
    ? [...(pc ? ['Salaire'] : []), ...(retenue ? ['Retenue'] : []), 'Libéré', 'Disponible']
    : [...(pc ? ['Saison', 'PJ'] : []), pc ? 'Part du plafond' : '% plafond', 'Salaire'])];
  const colonnes = pc ? `44px 1fr ${sorties ? `repeat(${retenue ? 4 : 3},116px)` : '84px 48px 116px 116px'}` : `minmax(0,1.45fr) ${sorties ? '1fr' : '0.82fr'} 1fr`;
  return tableau(colonnes, titres, lignes.map(x => {
    const nom = pc ? [x.poste, esc(x.p.n)] : [`<b>${esc(x.p.n)}</b><small>${x.poste}${sorties ? '' : ` · ${x.matchs} ${x.p.p === 'G' ? 'D' : 'PJ'} · ${esc(x.p.s)}`}</small>`];
    const valeurs = sorties ? [...(pc ? [x.salaire] : []), ...(retenue ? [x.reste] : []), x.libere, x.disponible].map(dollars)
      : [...(pc ? [esc(x.p.s), x.matchs] : []), x.part, dollars(x.salaire)];
    return ligne([...nom, ...valeurs], { a: 'contrat', v: x.k, pressee: x === elu });
  }), pc ? '' : 'mc-court');
}
function bilanDesContrats(S, V) {
  const R = S.R, lignes = contratsEtDeparts(S), sorties = V.contrats === 'sorties', espace = espaceDe(S);
  const elu = lignes.find(x => x.k === V.contrat) || lignes[0];
  if (!elu) return milieu(rien('Aucun contrat à afficher.') + lignePochettes(S), 'rn-tables mc-bureau');
  if (sorties) lignes.sort((a, b) => b.disponible - a.disponible);
  const { p, s, salaire, montant, reste, disponible, libere, poste, part, matchs } = elu;
  const compte = (t, n, cls = '') => `<div class="rn-entete ${cls}"><span>${t}</span><b>${typeof n === 'number' ? dollars(n) : n}</b></div>`;
  const total = lignes.reduce((a, x) => a + x.salaire, 0), masse = masseDe(S), ecart = masse - total - (R.mort || 0) - (R.avance || 0);
  const rabais = ['navette', 'deuxvolets'].includes(carteDeRun(R)) ? 'Club-école' : 'Allègements';
  const plafondDuClub = `<section><h3>Ton plafond</h3>${compte('Plafond', R.plafond)}${compte(`${lignes.length} contrats`, total)}${ecart ? compte(rabais, ecart) : ''}${R.avance ? compte('Avance', R.avance) : ''}${compte('Joueurs sortis', R.mort || 0)}${compte('Masse', masse)}${compte('Espace libre', espace, 'rn-vert')}</section>`;
  const couleur = disponible < 0 ? 'rn-rg' : 'rn-vert';
  const fiche = `<section class="mc-fiche"><button type="button" data-a="fiche" data-v="${esc(elu.k)}">${visage(p)}<span><b>${esc(p.n)} ›</b><br>${esc(NOM_VARIANTE[editionDe(p)])} · ${esc(p.s)} · ${poste} · ${matchs} ${p.p === 'G' ? 'D' : 'PJ'}</span></button>
    ${compte('Salaire', salaire)}${montant !== salaire ? compte('Au plafond', montant) : ''}${compte('Part du plafond', part)}
    ${compte('Reste au plafond', reste)}${reste !== libere ? compte('Espace libéré', libere) : ''}${compte('Espace actuel', espace)}${compte('Après son départ', disponible, couleur)}
    <p>${ecart ? 'Espace avant l’arrivée du remplaçant. Les allègements se recalculent à l’échange.' : 'La moitié du salaire reste au plafond.'} Tu peux le remplacer par un ${s.group === 'G' ? 'gardien' : s.group === 'D' ? 'défenseur' : 'avant'}.${gesteDeSignature(S) ? ' Calcul sans jetons.' : ''}</p>
    ${bt('Voir dans tes lignes', 'contrat-lignes', { v: s.i })}</section>`;
  const menu = segment('contrats', sorties ? 'sorties' : 'salaires', [['salaires', 'Contrats'], ['sorties', 'Remplacements']]);
  const court = etroit(V) ? `<button type="button" class="mc-libre" data-a="detail-bureau"><span>Masse · ${dollars(masse)}</span><b>Libre · ${dollars(espace)} ›</b></button>` : '';
  const liste = pile(menu, court, boite('masse', tableauDesContrats(lignes, elu, sorties, large(V))), etroit(V) ? lignePochettes(S) : '');
  const detail = boite('comptes', (large(V) && !sorties ? plafondDuClub + fiche : fiche + plafondDuClub) + panneauDechire(S) + (etroit(V) ? '' : lignePochettes(S)));
  const resume = sorties ? `Reste au plafond · <b>${dollars(reste)}</b>` : `Après son départ · <b class="${couleur}">${dollars(disponible)}</b>`;
  return milieu(comparaisonDuBureau(V, liste, detail, sorties ? 'Remplacements' : 'Contrats', visage(p), esc(p.n), resume), 'rn-tables mc-bureau');
}
/*
 * L'ONGLET LIGUE (JP, 25 nov. 2026 : *la ligue*, détaillée). « Classement » : les trente-deux, la ligne des séries tracée
 * sous le seizième, ton club allumé ; au premier coup d'œil ce qu'il a toujours dit (les matchs, la fiche, l'écart, les
 * points), et en glissant ce que chaque club fait — ses buts, ses tirs, son avantage, son désavantage, ses punitions ;
 * toucher un club le compare au tien. « Meneurs » : les trente premiers patineurs de la colonne qu'on touche. « Gardiens » : ceux
 * qui tiennent le filet de leur club, triés de même. « Cédule » : tes prochains matchs, le rival et l'élite marqués, tes
 * dos-à-dos ; puis les derniers joués.
 */
const chiffresDuClub = f => { const m = mesuresDuClub(f), v = x => (x == null ? '—' : virgule(x)); return { mj: m.mj, bp: v(m.bp), bc: v(m.bc), tp: v(m.tp), tc: v(m.tc), an: v(m.an), dn: v(m.dn), pun: v(m.pun) }; };
/* Tes matchs contre un club, en mots : « 2 gagnés, 1 perdu · 4-2, 1-3, 5-4 P ». */
const contreToi = contre => { const v = contre.filter(m => m.gagne).length; return contre.length ? `${v} gagné${v > 1 ? 's' : ''}, ${contre.length - v} perdu${contre.length - v > 1 ? 's' : ''} <span class="rn-gris">· ${contre.map(m => `${m.gf}-${m.ga}${m.ot ? ' P' : ''}`).join(', ')}</span>` : '<span class="rn-gris">Pas encore affronté</span>'; };
const sigleNo = (S, i) => (i === 0 ? 'Toi' : esc(clubNo(S, i).t));
const joueurNo = (S, x) => { const p = (x.i === 0 ? effectifDe(S) : clubNo(S, x.i).pool).find(q => getPlayerKey(q) === x.k); return p ? `${visage(p)}${esc(court(p))}` : '…'; };
/* Une tête de colonne se touche pour trier : son sigle à l'écran, son mot au lecteur d'écran et sous la souris (26 déc. 2026). */
const MOTS_DU_TRI = {
  pj: 'matchs joués', b: 'buts', a: 'passes', pts: 'points', pm: 'plus-moins', t: 'tirs', pct: 'pourcentage de tir', tg: 'temps de glace', pun: 'punitions', me: 'mises en échec', bl: 'tirs bloqués',
  pan: 'points en avantage numérique', pdn: 'points en désavantage numérique', bg: 'buts gagnants',
};
const MOTS_DU_TRI_G = { d: 'départs', v: 'victoires', p: 'défaites', dp: 'défaites en prolongation', pct: "pourcentage d'arrêts", moy: 'moyenne', bl: 'blanchissages', bc: 'buts contre', tr: 'tirs reçus' };
const tetesDeTri = (a, cols, tri) => cols.map(([k, mot]) => { const m = `Trier par ${(a === 'tri-g' ? MOTS_DU_TRI_G : MOTS_DU_TRI)[k]}`; return `<button type="button" class="${tri[0] === k ? 'rn-on' : ''}" data-a="${a}" data-v="${k}" aria-pressed="${tri[0] === k}" aria-label="${m}" title="${m}">${mot}</button>`; });
const largeurs = cols => cols.map(c => (c[1].length > 3 ? '50px' : '34px')).join(' ');
const MENEURS = [
  ['pj', 'PJ', x => x.pj], ['b', 'B', x => x.g], ['a', 'A', x => x.a], ['pts', 'PTS', x => x.g + x.a, v => `<b>${v}</b>`], ['pm', '+/−', x => x.pm, signe],
  ['t', 'T', x => x.t], ['pct', '% tir', x => (x.t ? (100 * x.g) / x.t : -1), v => (v < 0 ? '—' : virgule(v))], ['pun', 'PUN', x => x.pun],
];
/* Un gardien de la ligue, sa ligne `STATS_G` : la moyenne se trie à l'envers (la plus basse d'abord). */
const GARDIENS = [
  ['d', 'D', x => x[STATS_G.D]], ['v', 'V', x => x[STATS_G.V], v => `<b>${v}</b>`], ['p', 'P', x => x[STATS_G.P]], ['dp', 'DP', x => x[STATS_G.DP]],
  ['pct', '% arr.', x => (x[STATS_G.TR] ? 1 - x[STATS_G.BC] / x[STATS_G.TR] : 0), v => pct3(v)], ['moy', 'Moy.', x => (x[STATS_G.D] ? -x[STATS_G.BC] / x[STATS_G.D] : -99), v => virgule(-v, 2)],
  ['bl', 'BL', x => x[STATS_G.BL]], ['bc', 'BC', x => x[STATS_G.BC]], ['tr', 'TR', x => x[STATS_G.TR]],
];
const COLONNES_LIGUE = [
  ['mj', 'MJ', 'Matchs joués'], ['v', 'V-D-DP', 'Victoires'], ['diff', 'Diff', 'Différence de buts'], ['pts', 'Pts', 'Classement officiel'],
  ['bp', 'BP', 'Buts pour'], ['bc', 'BC', 'Buts contre'], ['tp', 'T/M', 'Tirs par match'], ['tc', 'TC/M', 'Tirs contre par match'],
  ['an', 'AN %', 'Avantage numérique'], ['dn', 'DN %', 'Désavantage numérique'], ['pun', 'PUN/M', 'Minutes de punition par match'],
];
function classementTriable(S, V, adversaire) {
  const R = S.R, tri = V.triClubs || 'pts', officiel = tri === 'pts';
  const clubs = classement(S).map((i, r) => {
    const f = R.ligue.fiches[i], bp = f[CLUB.BP], bc = f[CLUB.BC];
    return { i, r, f, ...mesuresDuClub(f), bp, bc, diff: bp - bc, v: f[CLUB.V], pts: -r };
  });
  const sens = (['bc', 'tc', 'pun'].includes(tri) ? 1 : -1) * (V.inverseClubs ? -1 : 1);
  if (!officiel) clubs.sort((a, b) => a[tri] == null || b[tri] == null ? Number(a[tri] == null) - Number(b[tri] == null) : sens * (a[tri] - b[tri]));
  const titres = COLONNES_LIGUE.map(([k, mot, nom]) => `<button type="button" data-a="tri-clubs" data-v="${k}" aria-pressed="${tri === k}" class="${tri === k ? 'rn-on' : ''}" title="${nom}" aria-label="Trier : ${nom}">${mot}</button>`);
  const rangs = clubs.map(({ i, r, f, diff, bp, bc }) => {
    const c = chiffresDuClub(f);
    return ligne([`<b class="rn-rang">${r + 1}</b>${logoNo(S, i)} <span>${nomDuClubNo(S, i)}</span>`, c.mj, ficheMot(f), signe(diff), `<b>${pointsDe(f, R)}</b>`, bp, bc, c.tp, c.tc, c.an, c.dn, c.pun],
      { cls: !i ? 'rn-moi' : '', a: i ? 'comparer-club' : 'club-vu', v: i, pressee: i ? i === adversaire : null })
      + (officiel && r === RUN.LIGUE.PLACES - 1 ? '<div class="rn-l rn-coupe"><span>La ligne des séries</span></div>' : '');
  });
  return boite('classement', tableau('var(--club-ligue) 26px 62px 34px 32px 34px 34px 40px 40px 44px 44px 50px', ['Club', ...titres], rangs, 'rn-large rn-tri'));
}
function chiffresFaceAFace(S, a, i, score = '') {
  const F = S.R.ligue.fiches, nous = chiffresDuClub(F[a]), eux = chiffresDuClub(F[i]);
  const nom = j => `<b>${logoNo(S, j)} ${nomDuClubNo(S, j)}</b>`;
  const stats = COLONNES_LIGUE.slice(4).map(([k, , mot]) => `<span>${nous[k]}</span><span>${mot}${['bp', 'bc'].includes(k) ? ' par match' : ['an', 'dn'].includes(k) ? ' (%)' : ''}</span><span>${eux[k]}</span>`).join('');
  return `<div class="lg-face">${nom(a)}<span></span>${nom(i)}${score}<b>${rangTxt(rangDe(S, a))}</b><span>Rang</span><b>${rangTxt(rangDe(S, i))}</b><span>${ficheMot(F[a])}</span><span>Fiche</span><span>${ficheMot(F[i])}</span>${stats}</div>`;
}
/* La même cédule au complet ou contre un club. Le numéro de l'archive reste celui de la run, même en séries. */
function ceduleDuClub(S, contre = null) {
  const R = S.R, n = R.matchs.length, aPoser = new Map(soirsAPoser(S).map(m => [m.k, m])), libres = aPoser.size ? affichesLibres(R) : 0;
  const rencontres = [], lieu = m => m.visiteur ? 'Chez eux' : 'Chez toi';
  const groupe = (titre, mot = '') => rencontres.push(`<div class="rn-l rn-unite"><span>${titre}</span><span>${mot}</span></div>`);
  for (let k = n; !R.series && k < RUN.LIGUE.MATCHS; k++) {
    const m = matchNo(S, k);
    if (contre != null && m.i !== contre) continue;
    const x = aPoser.get(k), dos = m.dos ? '<span class="rn-puce rn-r">Dos-à-dos</span>' : '';
    if (!rencontres.length) {
      const choix = [...aPoser.values()].some(y => contre == null || y.i === contre);
      groupe('À venir', choix ? (libres ? `Touche un soir : ${pluriel(libres, 'affiche')} à poser` : 'Tes affiches sont posées') : '');
    }
    const cases = [k + 1, `${logoNo(S, m.i)} ${nomDuClubNo(S, m.i)} <small class="rn-gris">${rangTxt(rangDe(S, m.i))}</small>`, lieu(m)];
    if (x && (x.pose || libres > 0)) rencontres.push(ligne([...cases, `<span class="rn-puce${x.pose ? ' rn-o' : ''}">${x.pose ? '● Affiche' : '◯'} ${x.jetons}</span>${dos}`], { cls: x.pose ? 'rn-on' : '', a: 'poser-soir', v: `${k}:${x.pose ? '' : '1'}`, pressee: x.pose }));
    else rencontres.push(ligne([...cases, `${MARQUE[R.quart.gros[k]] || ''}${dos}`]));
  }
  let section;
  const numeros = new Map();
  for (let k = n - 1; k >= 0; k--) {
    const m = R.matchs[k];
    if (contre != null && m.i !== contre) continue;
    const serie = m.sorte === 'serie';
    if (section !== serie) { groupe(serie ? 'Séries' : 'Déjà joués'); section = serie; }
    if (serie && !numeros.has(m.i)) numeros.set(m.i, R.matchs.filter(x => x.sorte === 'serie' && x.i === m.i).length);
    const no = serie ? numeros.get(m.i) : k + 1;
    if (serie) numeros.set(m.i, no - 1);
    rencontres.push(ligne([no, `${logo(m.t, 18, m)} ${esc(clubCourt(m))}`, lieu(m), `<b class="${m.gagne ? 'rn-vert' : 'rn-rg'}">${m.gf}-${m.ga}${m.ot ? ' P' : ''}</b>`], quiRouvre(S, k)));
  }
  return tableau('26px 1fr 62px 96px', ['', 'Adversaire', 'Lieu', ''], rencontres, 'lg-cedule');
}
function ligueDuSoir(S, V) {
  const R = S.R, seg = V.segL || 'classement', vide = rien('Personne n\'a encore joué : la saison commence ce soir.');
  const vues = {
    meneurs: () => {
      const tri = MENEURS.find(c => c[0] === V.triL) || MENEURS[3], l = meneursDe(S, 30, tri[2]).filter(x => x.pj);
      return boite('meneurs', l.length ? tableau(`150px 44px ${largeurs(MENEURS)}`, ['Joueur', 'Club', ...tetesDeTri('tri-l', MENEURS, tri)], l.map(x => ligne([joueurNo(S, x), sigleNo(S, x.i), ...MENEURS.map(c => { const v = c[2](x); return c[3] ? c[3](v) : v; })], { cls: x.i === 0 ? 'rn-moi' : '', a: 'fiche', v: x.k })), 'rn-tri rn-large') : vide);
    },
    gardiens: () => {
      const tri = GARDIENS.find(c => c[0] === V.triG) || GARDIENS[1], l = gardiensDe(S).sort((a, b) => tri[2](b.x) - tri[2](a.x) || b.x[STATS_G.V] - a.x[STATS_G.V] || (a.k < b.k ? -1 : 1));
      return boite('gardiens', l.length ? tableau(`150px 44px ${largeurs(GARDIENS)}`, ['Gardien', 'Club', ...tetesDeTri('tri-g', GARDIENS, tri)], l.map(g => ligne([joueurNo(S, g), sigleNo(S, g.i), ...GARDIENS.map(c => { const v = c[2](g.x); return c[3] ? c[3](v) : v; })], { cls: g.i === 0 ? 'rn-moi' : '', a: 'fiche', v: g.k })), 'rn-tri rn-large') : vide);
    },
    cedule: () => boite('cedule', ceduleDuClub(S)),
    classement: () => {
      const i = V.adversaire || R.series?.moi?.adv || R.soir?.i || 1;
      const nom = nomDuClubNo(S, i), f = R.ligue.fiches[i];
      const detail = boite('adversaire', pile(chiffresFaceAFace(S, 0, i), bt(`Voir les joueurs · ${nom}`, 'club-vu', { v: i }), ceduleDuClub(S, i)));
      return comparaisonDuBureau(V, classementTriable(S, V, i), detail, 'Classement', logoNo(S, i, 40), nom, `${rangTxt(rangDe(S, i))} · ${ficheMot(f)} · ${pointsDe(f, R)} pts`);
    },
  };
  const ensemble = large(V) && ['meneurs', 'gardiens'].includes(seg);
  const choix = large(V) ? [['classement', 'Classement et adversaire'], ['cedule', 'Cédule complète'], ['meneurs', 'Meneurs et gardiens']]
    : [['classement', 'Classement'], ['meneurs', 'Meneurs'], ['gardiens', 'Gardiens'], ['cedule', 'Cédule']];
  const menu = etroit(V) && V.detailBureau ? '' : segment('seg-l', ensemble ? 'meneurs' : seg, choix);
  return milieu(menu + (ensemble ? cote(vues.meneurs(), vues.gardiens()) : vues[seg]()), 'rn-tables lg-ligue');
}
/* La page du club garde le comparatif à côté des patineurs et des gardiens. */
export function sceneClubVu(S, V) {
  const R = S.R, i = V.clubVu, c = clubNo(S, i), F = R.ligue.fiches[i], x = chiffresDuClub(F), P = R.ligue.pts, Gd = R.ligue.gardiens || {};
  const contre = R.matchs.filter(m => m.i === i && m.s === c.s && m.t === c.t);
  const ps = c.pool.filter(p => p.p !== 'G').map(p => { const [g = 0, a = 0, pj = 0, t = 0, pm = 0, pun = 0] = P[getPlayerKey(p)] || []; return { p, g, a, pj, t, pm, pun }; }).filter(y => y.pj).sort((a, b) => (b.g + b.a) - (a.g + a.a) || b.g - a.g || b.pj - a.pj);
  const gs = c.pool.filter(p => p.p === 'G' && Gd[getPlayerKey(p)]).map(p => ({ p, g: Gd[getPlayerKey(p)] })).sort((a, b) => b.g[STATS_G.D] - a.g[STATS_G.D]);
  const patineurs = tableau('150px 30px 30px 30px 34px 34px 34px 34px', ['Joueur', 'PJ', 'B', 'A', 'PTS', '+/−', 'T', 'PUN'], ps.map(y => ligne([`${visage(y.p)}${esc(court(y.p))} ${badgesHtml(y.p)}`, y.pj, y.g, y.a, `<b>${y.g + y.a}</b>`, signe(y.pm), y.t, y.pun], { a: 'fiche', v: getPlayerKey(y.p) })), 'rn-large');
  const gardiens = gs.length ? tableau('150px 30px 62px 48px 44px', ['Gardien', 'D', 'V-D-DP', '% arr.', 'Moy.'], gs.map(({ p, g }) => ligne([`${visage(p)}${esc(court(p))}`, g[STATS_G.D], `${g[STATS_G.V]}-${g[STATS_G.P]}-${g[STATS_G.DP]}`, g[STATS_G.TR] ? pct3(1 - g[STATS_G.BC] / g[STATS_G.TR]) : '—', g[STATS_G.D] ? virgule(g[STATS_G.BC] / g[STATS_G.D], 2) : '—'], { a: 'fiche', v: getPlayerKey(p) })), 'rn-large') : '';
  const joueurs = ps.length ? patineurs + gardiens : rien('Il n\'a pas encore joué.');
  const nom = `<div class="rn-plaque">${logo(c.t, 54, c)}<div class="rn-nom">${esc(clubMot(c))}<small>${rangTxt(rangDe(S, i))} · ${ficheMot(F)} · ${esc(maj(styleDe(S, c).mot))}</small></div></div>`;
  const serie = contre.filter(m => m.sorte === 'serie');
  const bilan = `<div class="rn-fl"><b>${serie.length ? 'En saison' : 'Contre toi'}</b><span>${contreToi(contre.filter(m => m.sorte !== 'serie'))}</span></div>`
    + (serie.length ? `<div class="rn-fl"><b>En séries</b><span>${contreToi(serie)}</span></div>` : '');
  const fiche = !etroit(V) ? cote(boite('adversaire', pile(chiffresFaceAFace(S, 0, i), nom, bilan)), boite('club', joueurs))
    : boite('club', `<div class="lg-bilan">${nom}<div class="rn-panneau rn-fil2">
    <div class="rn-fl"><b>Buts</b><span>${x.bp} pour · ${x.bc} contre par match</span></div>
    <div class="rn-fl"><b>Tirs</b><span>${x.tp} pour · ${x.tc} contre par match</span></div>
    <div class="rn-fl"><b>Unités</b><span>AN ${x.an} % · DN ${x.dn} %</span></div>
    <div class="rn-fl"><b>Punitions</b><span>${x.pun} min par match</span></div>
    ${bilan}</div></div>${joueurs}`);
  return `${hud(S)}${onglets(S, V, true)}${milieu(fiche, 'rn-tables lg-ligue')}${bas(bt('Retour', 'fermer-club-vu'))}`;
}
/*
 * L'ONGLET MON CLUB : ce que chacun a fait chez toi. « Patineurs » et « Gardiens » : tout ce que les feuilles comptent (JP,
 * 25 nov. 2026 : *stats super détaillées*), dans un tableau qui glisse de côté, le nom figé à gauche (*glisser de côté*).
 * Les colonnes vont de ce qu'on cherche d'abord à ce qu'on fouille : le pointage, le +/−, le tir, la glace, le jeu
 * physique, les unités spéciales, les buts gagnants ; toucher un en-tête trie par lui. « Matchs » : ta séquence, puis
 * chaque match de la run, le dernier en tête ; en toucher un rouvre sa feuille de match (`sceneMatchVu`).
 */
/* [la clé du tri, l'en-tête, la valeur qu'on trie, ce qu'on lit] */
const COLONNES = [
  ['pj', 'PJ', x => x[STATS.PJ]], ['b', 'B', x => x[STATS.B]], ['a', 'A', x => x[STATS.A]], ['pts', 'PTS', x => x[STATS.B] + x[STATS.A], v => `<b>${v}</b>`], ['pm', '+/−', x => x[STATS.PM], signe],
  ['t', 'T', x => x[STATS.T]], ['pct', '% tir', x => (x[STATS.T] ? (100 * x[STATS.B]) / x[STATS.T] : -1), v => (v < 0 ? '—' : virgule(v))], ['tg', 'TG', x => (x[STATS.PJ] ? x[STATS.TG] / x[STATS.PJ] : 0), v => virgule(v)],
  ['pun', 'PUN', x => x[STATS.PUN]], ['me', 'MÉ', x => x[STATS.ME]], ['bl', 'BL', x => x[STATS.BL]], ['pan', 'PTS AN', x => x[STATS.PAN]], ['pdn', 'PTS DN', x => x[STATS.PDN]], ['bg', 'BG', x => x[STATS.BG]],
];
function pageMonClub(S, V) {
  // En séries, la saison et les séries se lisent à part (JP, 3 déc. 2026) ; les séries d'abord, c'est ce qui se joue.
  const R = S.R, seg = V.segC || 'patineurs', part = R.series ? V.part || 'series' : null, T = statsDe(S, part), st = (p, n) => Array.from({ length: n }, (_, i) => (T[getPlayerKey(p)] || [])[i] || 0);
  const parts = v => `${part ? segment('seg-p', part, [['saison', 'Saison'], ['series', 'Séries']]) : ''}${v}`;
  const vues = {
    gardiens: () => {
      const gs = effectifDe(S).filter(p => p.p === 'G'), G = STATS_G;
      return boite('gardiens', tableau('150px 30px 30px 30px 30px 48px 44px 30px 30px 34px 40px 30px', ['Gardien', 'D', 'V', 'P', 'DP', '% arr.', 'Moy.', 'BL', 'DQ', 'BC', 'TR', 'J'], gs.map(p => { const x = st(p, 8); return ligne([`${visage(p)}${esc(court(p))}`, x[G.D], x[G.V], x[G.P], x[G.DP], x[G.TR] ? pct3(1 - x[G.BC] / x[G.TR]) : '—', x[G.D] ? virgule(x[G.BC] / x[G.D], 2) : '—', x[G.BL], x[G.DQ], x[G.BC], x[G.TR], jambesDe(p)], { a: 'fiche', v: getPlayerKey(p) }); }), 'rn-large'));
    },
    matchs: () => {
      let suite = 0;
      for (let i = R.matchs.length - 1; i >= 0 && R.matchs[i].gagne === R.matchs.at(-1).gagne; i--) suite++;
      const f = R.ligue.fiches[0], dix = R.matchs.slice(-10);
      const lignes = R.matchs.slice().reverse().map((m, j) => ligne([R.matchs.length - j, `${logo(m.t, 18, m)} ${esc(clubCourt(m))}`, MARQUE[m.sorte] || (m.sorte === 'serie' ? '<span class="rn-puce">Séries</span>' : ''), `<b class="${m.gagne ? 'rn-vert' : 'rn-rg'}">${m.gf}-${m.ga}${m.ot ? ' P' : ''}</b>`], quiRouvre(S, R.matchs.length - j - 1)));
      const gagne = R.matchs.at(-1)?.gagne;
      return pile(R.matchs.length ? `<p class="rn-t">Ta fiche <b>${ficheMot(f)}</b> · dix derniers <b>${dix.filter(m => m.gagne).length}-${dix.filter(m => !m.gagne).length}</b>${suite > 1 ? ` · <b class="${gagne ? 'rn-vert' : 'rn-rg'}">${suite} ${gagne ? 'victoires' : 'défaites'} de suite</b>` : ''}</p>` : '',
        boite('matchs', lignes.length ? tableau('26px 1fr 84px 66px', ['', 'Adversaire', '', 'Pointage'], lignes) : rien('Aucun match joué encore.')));
    },
    patineurs: () => {
      const tri = COLONNES.find(c => c[0] === V.tri) || COLONNES[3], val = p => tri[2](st(p, 12));
      const ps = effectifDe(S).filter(p => p.p !== 'G').sort((a, b) => val(b) - val(a) || st(b, 12)[STATS.B] - st(a, 12)[STATS.B] || getHiddenRatings(b).v - getHiddenRatings(a).v);
      return boite('patineurs', tableau(`150px ${largeurs(COLONNES)}`, ['Joueur', ...tetesDeTri('tri', COLONNES, tri)], ps.map(p => { const x = st(p, 12); return ligne([`${visage(p)}${esc(court(p))} ${badgesHtml(p)}`, ...COLONNES.map(c => { const v = c[2](x); return c[3] ? c[3](v) : v; })], { a: 'fiche', v: getPlayerKey(p) }); }), 'rn-tri rn-large'));
    },
  };
  // En large, les patineurs et tes matchs côte à côte ; les gardiens gardent leur segment.
  if (large(V)) return milieu(`${segment('seg-c', seg === 'gardiens' ? 'gardiens' : 'patineurs', [['patineurs', 'Patineurs et matchs'], ['gardiens', 'Gardiens']])}${parts(seg === 'gardiens' ? vues.gardiens() : cote(vues.patineurs(), vues.matchs()))}`, 'rn-tables');
  return milieu(`${segment('seg-c', seg, [['patineurs', 'Patineurs'], ['gardiens', 'Gardiens'], ['matchs', 'Matchs']])}${seg === 'matchs' ? vues.matchs() : parts((vues[seg] || vues.patineurs)())}`, 'rn-tables');
}
/* ---------- la fiche d'un joueur ---------- */
/* Un nom qui ouvre sa fiche : le bouton des noms du jeu (`.lien-joueur`, sa cible de 44 px), le geste du Rogue. */
export const nomQuiOuvre = (p, html) => `<button type="button" class="lien-joueur" data-a="fiche" data-v="${esc(getPlayerKey(p))}">${html}</button>`;
/*
 * LA FICHE QU'UN NOM OUVRE (JP, 25 nov. 2026 : *la fiche d'un joueur*) : celle du jeu (js/fiche.js `showPlayerModal`), sa
 * carte recto verso telle quelle. La run y dit ce qu'elle sait de lui, rien de plus : chez toi, sa saison (`R.stats`), à
 * son édition et à son salaire de la run, puis ses dix derniers matchs ; dans un autre club, sa saison dans ta ligue. Rend
 * { p, opts }, ou rien si la clé n'est à personne.
 */
export function ficheDuJoueur(S, cle) {
  const x = joueurDeLaRun(S, cle);
  if (!x) {
    // Un prêt rendu ou un joueur parti peut encore figurer sur une feuille de match.
    const p = S.trouver(cle);
    return p ? { p, opts: { apercu: true } } : null;
  }
  const { p, club } = x, R = S.R, s = (statsDe(S, R.series ? 'saison' : null) || {})[cle] || [], n = i => s[i] || 0, td = v => `<td>${v}</td>`;
  const G = p.p === 'G', passif = R.cartes ? passifDeLaFiche(p, x => `${x.texte}${groupeDe(p) === 'F' ? ` Dans son trio, il ${METIER_DIT[metierDe(p)]}.` : ''}`) : '';
  if (club) {
    // Dans un autre club : ce que la ligue compte de lui (`LIGUEUR` ; un gardien, `STATS_G`), sous le nom de son club.
    const [b = 0, a = 0, pj = 0, t = 0, pm = 0, pun = 0] = (R.ligue && R.ligue.pts[cle]) || [], g = (R.ligue && (R.ligue.gardiens || {})[cle]) || [], ng = i => g[i] || 0;
    const sim = G ? { GP: ng(STATS_G.D), W: ng(STATS_G.V), L: ng(STATS_G.P), OTL: ng(STATS_G.DP), GA: ng(STATS_G.BC), SA: ng(STATS_G.TR), SV: ng(STATS_G.TR) - ng(STATS_G.BC), SO: ng(STATS_G.BL) } : { GP: pj, G: b, A: a, PTS: b + a, PM: pm, SH: t, PIM: pun };
    return { p, opts: { sim, team: clubNo(S, club).team, titreSim: 'Sa saison dans ta ligue', rar: editionDe(p), suite: passif } };
  }
  const J = derniersMatchsDe(S, p);
  const sim = G ? { GP: n(STATS_G.D), W: n(STATS_G.V), L: n(STATS_G.P), OTL: n(STATS_G.DP), GA: n(STATS_G.BC), SA: n(STATS_G.TR), SV: n(STATS_G.TR) - n(STATS_G.BC), SO: n(STATS_G.BL), DQ: n(STATS_G.DQ) }
    : { GP: n(STATS.PJ), G: n(STATS.B), A: n(STATS.A), PTS: n(STATS.B) + n(STATS.A), PM: n(STATS.PM), SH: n(STATS.T), PIM: n(STATS.PUN), TOI: n(STATS.TG), PPP: n(STATS.PAN), SHP: n(STATS.PDN), GWG: n(STATS.BG), HT: n(STATS.ME), BL: n(STATS.BL) };
  // En séries, ses séries à part, sous sa saison : une ligne, les mêmes chiffres que le tableau de Mon club.
  const e = R.series ? statsDe(S, 'series')[cle] : null, m = i => (e || [])[i] || 0;
  const series = e ? `<div class="section-label">Ses séries chez toi</div>
    <div class="jr-scroll"><table class="jr-table"><thead><tr>${(G ? ['D', 'V', 'P', '% arr.', 'Moy.', 'BL'] : ['PJ', 'B', 'A', 'PTS', '+/−', 'T', 'PUN']).map(k => `<th>${k}</th>`).join('')}</tr></thead>
    <tbody><tr>${(G ? [m(STATS_G.D), m(STATS_G.V), m(STATS_G.P) + m(STATS_G.DP), m(STATS_G.TR) ? pct3(1 - m(STATS_G.BC) / m(STATS_G.TR)) : '—', m(STATS_G.D) ? virgule(m(STATS_G.BC) / m(STATS_G.D), 2) : '—', m(STATS_G.BL)] : [m(STATS.PJ), m(STATS.B), m(STATS.A), `<b>${m(STATS.B) + m(STATS.A)}</b>`, signe(m(STATS.PM)), m(STATS.T), m(STATS.PUN)]).map(td).join('')}</tr></tbody></table></div>` : '';
  const c = SLOTS.find(s => S.roster[s.i] === p), avec = c && !G ? accordsDe(S).flat().filter(x => x.a === p || x.b === p) : [];
  const place = c ? `<div class="section-label">Dans tes lignes</div>
    <div class="jr-scroll"><table class="jr-table"><thead><tr><th class="jr-col-nom">Accord</th><th>Jambes</th></tr></thead>
    <tbody><tr><td class="jr-col-nom">${avec.map(x => `${esc(x.aff.nom)}, avec ${esc(court(x.a === p ? x.b : x.a))}`).join('<br>') || 'Aucun'}</td>${td(jambesDe(p))}</tr></tbody></table></div>` : '';
  const suite = passif + place + series + (J.length ? `<div class="section-label">Ses ${J.length > 1 ? `${J.length} derniers matchs` : 'derniers matchs'} chez toi</div>
    <div class="jr-scroll"><table class="jr-table"><thead><tr><th class="jr-col-nom">Match</th><th>Pointage</th>${(G ? ['BC'] : ['B', 'A', 'PTS']).map(k => `<th>${k}</th>`).join('')}</tr></thead>
    <tbody>${J.map(m => `<tr><td class="jr-col-nom">${m.n} · ${logo(m.adv.tag, 16, m.adv)} ${esc(surnom(m.adv.tag))}</td>${td(`<b class="${m.gagne ? 'rn-vert' : 'rn-rg'}">${m.gf}-${m.ga}</b>`)}${(G ? [m.bc] : [m.b, m.a, m.b + m.a]).map(td).join('')}</tr>`).join('')}</tbody></table></div>` : '');
  return { p, opts: { sim, team: S.toi, titreSim: 'Sa saison chez toi', rar: editionDe(p), salaire: [money(prixDe(S, p)), `Son salaire dans ta run · ${p.isReal && p.realSal ? `${esc(p.s)} : ${money(p.realSal)}` : `${esc(p.s)} : aucun salaire publié`}`], suite } };
}

/* ---------- ce soir : l'accueil est le match ---------- */
/*
 * COMME À LA TÉLÉ (JP, 3 déc. 2026 : *plus d'infos d'avant-match sur ce qui est à prévoir, style chaîne de sport*). Quatre
 * blocs, tous lus dans `faitsDuSoir` (js/run.js) : le comparatif des deux clubs, leur forme et vos matchs, les joueurs à
 * surveiller, et les clés du match, que l'analyste dit — un fait compté, puis son opinion. Jamais un pronostic.
 */
const MOTS_DES_MESURES = { bp: 'Buts pour', bc: 'Buts contre', tp: 'Tirs pour', tc: 'Tirs contre', an: 'Avantage %', dn: 'Désavantage %', pun: 'Punitions (min)' };
/* Une mesure des deux clubs, chacune avec son rang dans la ligue : le meilleur des deux en vert. */
function mesureHtml(x) {
  const v = n => (n == null ? '—' : virgule(n)), r = n => (n == null ? '' : `<small>${ord(n)}</small>`);
  const mieux = x.rangMoi != null && x.rangEux != null && x.rangMoi !== x.rangEux ? (x.rangMoi < x.rangEux ? 0 : 1) : -1;
  return `<div class="rn-mesure"><b${mieux === 0 ? ' class="rn-vert"' : ''}>${v(x.moi)}${r(x.rangMoi)}</b><span>${MOTS_DES_MESURES[x.k]}</span><b${mieux === 1 ? ' class="rn-vert"' : ''}>${r(x.rangEux)}${v(x.eux)}</b></div>`;
}
/* Les sept chiffres par match, toi et eux. */
const comparatifHtml = (S, T) => `<section class="rn-panneau"><div class="rn-k rn-entete"><span>Par match · le rang dans la ligue</span><span>Toi · ${esc(S.R.soir.t)}</span></div>
    ${T.mj[0] && T.mj[1] ? T.lignes.map(mesureHtml).join('') : '<div class="rn-t rn-gris">Rien à comparer avant un premier match de chacun.</div>'}</section>`;
/* Une forme en lettres : V, D, ou P pour une défaite en prolongation. */
const lettresDe = x => (x ? [...x].map(l => `<span class="${l === 'V' ? 'rn-vert' : l === 'D' ? 'rn-rg' : 'rn-gris'}">${l}</span>`).join(' ') : '<span class="rn-gris">—</span>');
/*
 * L'AVANT-MATCH, à Ce soir au téléphone (JP, 30 déc. 2026 : *Je vois pas mon dernier match, ma forme récente, les stats des
 * équipes?*) : ton dernier match, qui rouvre sa feuille ; les cinq derniers et quatre mesures des deux clubs, qui ouvrent
 * « Les deux clubs ». Dès deux colonnes, tout ça est déjà ouvert à côté. Avant un premier match, rien.
 */
const MESURES_DU_SOIR = ['bp', 'bc', 'an', 'dn'];
function avantMatchHtml(S, T) {
  const R = S.R, m = R.matchs.at(-1);
  if (!m) return '';
  const vu = R.series ? {} : quiRouvre(S, R.matchs.length - 1);
  const dit = `<small>Ton dernier match</small><span><b class="${m.gagne ? 'rn-vert' : 'rn-rg'}">${m.gagne ? 'Gagné' : 'Perdu'} ${m.gf}-${m.ga}${m.ot ? ' P' : ''}</b> ${m.visiteur ? 'chez' : 'contre'} ${esc(leClub(m.t))}</span>`;
  return `<section class="rn-avant">${vu.a ? `<button type="button" class="rn-dernier" data-a="${vu.a}" data-v="${vu.v}">${dit}<i>›</i></button>` : `<div class="rn-dernier">${dit}</div>`}
    <button type="button" class="rn-comparer" data-a="vue" data-v="clubs"><div class="rn-mesures"><div class="rn-mesure"><b>${lettresDe(T.forme.moi.slice(-5))}</b><span>5 derniers</span><b>${lettresDe(T.forme.eux.slice(-5))}</b></div>
      ${T.mj[0] && T.mj[1] ? T.lignes.filter(x => MESURES_DU_SOIR.includes(x.k)).map(mesureHtml).join('') : ''}</div><em>Toutes les stats, l'analyste et leurs lignes ›</em></button></section>`;
}
function formeHtml(S, T) {
  const c = S.R.soir, fc = S.R.cartes && ficheAuxCartes(S.R);
  const suite = n => (Math.abs(n) >= 2 ? ` <span class="rn-gris">· ${Math.abs(n)} ${n > 0 ? 'victoires' : 'défaites'} de suite</span>` : '');
  return `<section class="rn-panneau rn-fil2"><div class="rn-k">Les dix derniers${fc && fc.n ? ` · aux cartes, ${fc.v}-${fc.d}` : ''}</div>
    <div class="rn-fl"><b>Toi</b><span>${lettresDe(T.forme.moi)}${suite(T.forme.suiteMoi)}</span></div>
    <div class="rn-fl"><b>${esc(c.t)}</b><span>${lettresDe(T.forme.eux)}${suite(T.forme.suiteEux)}</span></div></section>`;
}
/* Ce que l'analyste dit d'une clé : le fait et son chiffre, puis son opinion. */
const CLES_DITES = {
  bete: x => `Ils t'ont battu ${x.n} fois de suite sans réponse. C'est ta bête noire, et ils le savent.`,
  ligne: x => (x.ecart > 0 ? `Tu tiens la ligne des séries par ${pluriel(x.ecart, 'point')}, et il reste ${pluriel(x.reste, 'match')}. Rien n'est gagné.` : x.ecart < 0 ? `Tu es à ${pluriel(-x.ecart, 'point')} de la ligne des séries, et il reste ${pluriel(x.reste, 'match')}. Chaque point pèse.` : `Tu es à égalité sur la ligne des séries, et il reste ${pluriel(x.reste, 'match')}. Chaque point pèse.`),
  anEux: x => `Leur avantage est le ${ord(x.a)} de la ligue, ton désavantage le ${ord(x.b)}. Reste loin du banc des punitions.`,
  anToi: x => `Ton avantage est le ${ord(x.a)} de la ligue, leur désavantage le ${ord(x.b)}. Chaque punition qu'ils prennent est une chance.`,
  suiteEux: x => (x.n > 0 ? `Ils ont gagné leurs ${x.n} derniers matchs. Ils arrivent en confiance.` : `Ils ont perdu leurs ${-x.n} derniers matchs. Un club qui doute.`),
  meneur: x => `${court(x.p)} a ${pluriel(x.g + x.a, 'point')} en ${pluriel(x.pj, 'match')}, ${ord(x.r)} marqueur de la ligue. C'est par lui que ça passe.`,
  gardienFort: x => `${court(x.p)} arrête ${pct3(x.sv)} des tirs, ${ord(x.r)} gardien de la ligue. Il faudra du trafic devant lui.`,
  gardienFaible: x => `${court(x.p)} n'arrête que ${pct3(x.sv)} des tirs, ${ord(x.r)} sur ${x.sur} gardiens. Lance de partout.`,
  dos: () => 'Ton club a joué hier. Les jambes ne seront pas neuves en troisième.',
  leurDos: () => 'Ils ont joué hier. Fais-les patiner tôt.',
  suiteToi: x => (x.n > 0 ? `Ton club a gagné ses ${x.n} derniers matchs.` : `Ton club a perdu ses ${-x.n} derniers matchs.`),
  tirs: x => `Ils lancent ${virgule(x.v)} fois par match, ${ord(x.r)} de la ligue. Ton gardien aura du travail.`,
  jeu: (x, jeu) => ({ tirs: 'C\'est un club de tireurs. Ça va lancer de partout.', durs: 'C\'est un club de durs. Ça va frapper.', gardien: 'Leur force est devant le filet. Chaque chance compte.' }[jeu] || ''),
};
const clesHtml = (T, jeu) => `<section class="rn-panneau"><div class="rn-k">L'analyste · les clés du match</div>
  <div class="rn-cles">${T.cles.length ? T.cles.map((x, j) => `<div><b>${j + 1}</b><span class="rn-t">${esc(CLES_DITES[x.sorte](x, jeu))}</span></div>`).join('') : '<span class="rn-t rn-gris">Il n\'a rien à comparer avant un premier match.</span>'}</div></section>`;
/* Qui surveiller, des deux côtés : leur meneur dans ta ligue (sinon leur vedette) et leur gardien, ton meneur et ton joueur chaud ; puis vos matchs de la saison. */
function surveillerHtml(S, T, vedette) {
  const nom = p => nomQuiOuvre(p, esc(court(p))), pts = x => `${x.g} B · ${x.a} A · <b>${x.g + x.a} PTS</b> en ${pluriel(x.pj, 'match')}`;
  const filet = x => (x[STATS_G.D] ? `${x[STATS_G.V] || 0}-${x[STATS_G.P] || 0}-${x[STATS_G.DP] || 0} · ${x[STATS_G.TR] ? pct3(1 - x[STATS_G.BC] / x[STATS_G.TR]) : '—'} · ${virgule(x[STATS_G.BC] / x[STATS_G.D], 2)} par match` : 'Aucun départ encore');
  const rangee = (mot, p, dit) => (p ? `<div class="rn-fl rn-vu"><b>${mot}</b><span>${nom(p)}<small>${dit}</small></span></div>` : '');
  const e = T.eux, m = T.moi;
  return `<section class="rn-panneau rn-fil2"><div class="rn-k rn-entete"><span>À surveiller</span><span>Eux · toi</span></div>
    ${e.meneur ? rangee('Leur meneur', e.meneur.p, pts(e.meneur)) : rangee('Leur vedette', vedette, 'Aucun match dans ta ligue encore')}
    ${e.gardien ? rangee('Leur filet', e.gardien.p, filet(e.gardien.x)) : ''}
    ${m.meneur ? rangee('Ton meneur', m.meneur.p, pts(m.meneur)) : '<div class="rn-t rn-gris">Aucun match joué chez toi encore.</div>'}
    ${m.chaud ? rangee('Ton joueur chaud', m.chaud.p, `${pluriel(m.chaud.pts, 'point')} à ses 5 derniers matchs`) : ''}
    <div class="rn-fl"><b>Vos matchs</b><span>${contreToi(T.contre)}</span></div></section>`;
}
const lignesDuClub = t => {
  const L = activeLineup(t), de = (g, u) => SLOTS.filter(s => !s.scratch && s.group === g && s.unit === u).map(s => L[s.i]).filter(Boolean);
  return { trios: [0, 1, 2, 3].map(u => de('F', u)), paires: [0, 1, 2].map(u => de('D', u)) };
};
const noms = ps => ps.map(p => esc(court(p))).join(' · ');
const vedettesDe = club => { const ps = club.pool.filter(p => groupeDe(p) !== 'G').sort((a, b) => getHiddenRatings(b).v - getHiddenRatings(a).v); const g = club.pool.filter(p => groupeDe(p) === 'G')[0]; return [ps[0], g].filter(Boolean); };
/*
 * LEUR ALIGNEMENT AU COMPLET (JP, 7 déc. 2026 : *comment ça je vois juste une paire de Def de l'adversaire*) : quatre trios,
 * trois paires, leur gardien de ce soir (`leurFilet` : celui que le match enverra), la ligne de leur vedette en or et sa
 * carte. Sa têtière ouvre la page du club.
 */
function leurAlignement(S, club, jeu) {
  const c = S.R.soir, eux = lignesDuClub(club.team), g = leurFilet(S), vedette = vedettesDe(club)[0], or = ps => (ps.includes(vedette) ? ' class="rn-etoile"' : '');
  return `<section class="rn-panneau rn-leurs">${carteJ(vedette)}<div>${c.sorte === 'serie' ? `<div class="rn-k">Leur alignement · ${esc(jeu.mot)}</div>` : `<button type="button" class="rn-k rn-tetiere" data-a="club-vu" data-v="${c.i}">Leur alignement · ${esc(jeu.mot)}<i>›</i></button>`}
    <div class="rn-lignes">${eux.trios.map((ps, u) => `<div${or(ps)}><b>${ord(u + 1)}</b><span>${noms(ps)}</span></div>`).join('')}
    ${eux.paires.map((ps, u) => `<div${or(ps)}><b>D${u + 1}</b><span>${noms(ps)}</span></div>`).join('')}
    ${g ? `<div><b>G</b><span>${esc(court(g))} · ${pct3(g.sv || 0)}</span></div>` : ''}</div></div></section>`;
}
/* L'intention déjà annoncée au gérant : jamais de cible inventée un soir ordinaire. */
function leurJeuDit(V) {
  const I = V.intention && INTENTIONS[V.intention.cle], vise = V.intention && V.intention.cible ? court(V.intention.cible) : 'ta vedette';
  return I ? `${I.ico} ${esc(ditDeLIntention(V.intention.cle, vise))}` : '';
}
/* Ce que leur jeu te coûte, en vraies stats ; en une ligne (`n` 1, la porte de l'accueil), ce qu'il te coûte d'abord, sinon ce qu'il te laisse. */
const coutDuJeu = (V, n = 3) => { const ms = motsDeStats(V.leurJeu, 3); return (n === 1 ? [ms.find(m => !m.bon) || ms[0]].filter(Boolean) : ms).map(m => `<span class="${m.bon ? 'rn-vert' : 'rn-rg'}">${esc(m.txt)}</span>`).join(' · '); };
function joueurVise(S, p) {
  const s = p && SLOTS.find(x => S.roster[x.i] === p);
  if (!s) return '';
  const x = S.R.stats[getPlayerKey(p)] || [], liens = accordsDe(S).flat().filter(a => a.a === p || a.b === p);
  const ou = s.scratch ? 'Réserve' : s.group === 'G' ? 'Gardien' : s.group === 'F' ? `${ord(s.unit + 1)} trio` : `${ordF(s.unit + 1)} paire`;
  const chiffres = p.p === 'G' ? pluriel(x[STATS_G.V] || 0, 'victoire') : `${pluriel(x[STATS.B] || 0, 'but')} · ${pluriel(x[STATS.A] || 0, 'aide')}`;
  const banc = s.extra ? [] : S.R.banc.filter(k => apportDe(k, p)).map(k => `${esc(PIECES[k].nom)} : +${compteDuBanc(apportDe(k, p))} sur ${compteDuBanc(etatPiece(S, k).n)}`);
  const fiche = S.R.series || s.extra;
  return `<button type="button" class="rn-vise" data-a="${fiche ? 'fiche' : 'viser-lignes'}" data-v="${fiche ? esc(getPlayerKey(p)) : s.i}">
    ${visage(p)}<span><b>${esc(p.n)} · ${ou}</b><br>${chiffres} · Jambes ${jambesDe(p)}</span>
    ${liens.length ? `<span class="rn-vert">${[...new Set(liens.map(a => esc(a.aff.nom)))].join(' · ')}</span>` : ''}
    ${banc.length ? `<span>${banc.join(' · ')}</span>` : ''}<span class="rn-or">${fiche ? 'Voir sa fiche' : 'Essayer un échange'} ›</span></button>`;
}
function duelDuSoir(S, V, jeu) {
  const dit = leurJeuDit(V), leur = leurBanc(S);
  return `<section class="rn-panneau rn-duel-soir"><div class="rn-k">Leur jeu ce soir · ${esc(jeu.mot)}</div>
      <div class="rn-t rn-pied">${dit ? `<span class="rn-rg">${dit}</span><br>${coutDuJeu(V) || '<span class="rn-gris">Rien qui se voie à la feuille</span>'}` : '<span class="rn-gris">Ils ne montrent rien avant le match.</span>'}</div>${dit ? joueurVise(S, V.intention.cible) : ''}</section>
    ${leur ? `<section class="rn-panneau"><div class="rn-k">Leur banc · il compte leurs joueurs${` · leur coach : ${esc(COACHS[leur.cle].nom)}`}</div>${leur.banc.length ? `<div class="rn-banc rn-petit">${leur.banc.map(x => `<span class="${x.marche ? 'rn-joue' : 'rn-eteinte'}">${carteP(x.cle)}</span>`).join('')}</div>` : '<div class="rn-t rn-gris rn-pied">Aucune pièce à cette ronde.</div>'}</section>` : ''}`;
}
const tonBancCeSoir = S => `<section class="rn-panneau"><div class="rn-k">Ton banc ce soir</div>
  <div class="rn-pieces">${S.R.banc.map(k => `<div>${carteP(k)}<div class="rn-t"><b>${esc(PIECES[k].nom)}</b> <span class="rn-gris">· ${ligneCourte(S, k)}</span></div></div>`).join('')}</div></section>`;
const RONDES = ['Première ronde', 'Deuxième ronde', 'Demi-finale', 'La finale'];
const etatDeLaSerie = ({ w, l }) => (w === l ? (w ? `Série égale ${w}-${l}` : 'La série commence') : w > l ? `Tu mènes ${w}-${l}` : `Tu tires de l'arrière ${l}-${w}`);
/* Les trois comptes se lisent ensemble. Une place au classement peut encore se perdre. */
function feuilleDuQuart(S) {
  const { series: X, quart: Q } = S.R;
  if (X) return `<div class="rn-proprio"><em>${RONDES[X.ronde]} · match ${X.moi.w + X.moi.l + 1}</em><b>${etatDeLaSerie(X.moi)}</b></div>`;
  let gagnes = 0;
  const lignes = Q.objectifs.map(o => {
    const etat = etatDeLObjectif(S, o), fixe = etat.tenu && o.sorte !== 'place';
    if (fixe) gagnes++;
    const compte = o.sorte === 'place' && !S.R.matchs.length ? '—' : etatDit({ ...o, ...etat }, Q.rivalBattu != null);
    return `<span><span>${objectifDit(S, o)}</span><b${fixe ? ' class="rn-vert"' : ''}>${fixe ? '✓ ' : ''}${compte}</b></span>`;
  });
  const acquis = gagnes >= controleDe(S.R).tenir;
  return `<button type="button" class="rn-proprio" data-a="vue" data-v="quart"><em${acquis ? ' class="rn-vert"' : ''}>${acquis ? 'Le quart est acquis' : titreDuProprio(S.R)} ›</em>${lignes.join('')}</button>`;
}
/* La mission guide la première run, sans compter dans les demandes du quart. */
function ligneDeMission(S) {
  const m = missionDuMoment(S);
  if (!m) return '';
  const c = S.R.soir;
  if ((m.cle === 'filet' && c.filet === 'aux') || (m.cle === 'affiche' && c.sorte === 'affiche') || (m.cle === 'elite' && c.enjeu)) return '';
  return `<div class="rn-mission"><small>Tutoriel</small><span>${esc(m.dit)}</span></div>`;
}
const inviteHtml = (S, k) => `<div class="rn-invite" role="note"><b>Nouveau · ${esc(INVITES[k].nom)}</b><p>${esc(INVITES[k].texte(S.R))}</p><button type="button" data-a="compris" data-v="${k}">Compris</button></div>`;
/*
 * L'AFFRONTEMENT : les deux écussons, leurs fiches, et TA CHANCE, le seul gros chiffre de l'écran. Elle s'écrit une fois par
 * soir et ne bouge plus (`ecrireLaChance`, js/run.js). Sous chaque écusson, sa porte : tes lignes à l'Alignement ; les leurs
 * à « Les deux clubs » au téléphone, et à la page du club dès que « Les deux clubs » est déjà ouvert à côté. La page d'un
 * match de série n'a pas d'onglets : aucune porte n'y mène à l'un d'eux. Leur saison va sous leur nom, avec leur rang (20 déc. 2026 :
 * « Golden Knights 21-22 » prenait deux lignes, et Ce soir d'une élite défilait de 5 px à 390 × 844).
 */
function affrontement(S, V) {
  const R = S.R, c = R.soir, serie = c.sorte === 'serie', F = R.ligue.fiches, pc = c.chance ? Math.round((100 * c.chance.v) / c.chance.n) : null;
  const cran = cranDeLaLigue(R), fc = R.cartes;
  const dos = serie ? '' : c.dos && c.leurDos ? ' · dos-à-dos pour les deux clubs' : c.dos ? ' · ton dos-à-dos' : c.leurDos ? ' · ils ont joué hier' : '';
  const marque = { rival: 'Le rival · ', elite: '◆ L\'élite · ', affiche: 'Une affiche · ' }[c.sorte] || '';
  const club = (t, nom, sous, porte) => { const dedans = `${logo(t, 52, t === 'YOU' ? null : c)}<b>${nom}</b><small>${sous}</small>`; return porte ? `<button type="button" data-a="${porte[0]}" data-v="${porte[1]}">${dedans}<span>${porte[2]} ›</span></button>` : `<div>${dedans}</div>`; };
  const lui = S.clubs.find(x => x.s === c.s && x.t === c.t), photos = faceAFaceHtml([{ joueurs: Object.values(S.roster).filter(p => p && !S.toi.injured.has(p)), vif: 'var(--club-vif)' }, { joueurs: lui.pool, vif: couleurVive(c.t, c.s) }]);
  return `<section class="rn-affront">${photos}<div class="rn-k">${marque}${c.visiteur ? 'Chez eux' : 'Chez toi'}${dos}</div>
    <div class="rn-vs">${club('YOU', 'Ton club', ficheMot(F[0]), serie ? null : ['onglet', 'alignement', 'Tes lignes'])}
      <div class="rn-chance" role="img" aria-label="${pc == null ? 'Ta chance se calcule' : `Ta chance avant tes choix : ${pc} %${fc ? ', simulée sans les cartes' : ''}`}, la ligue au cran ${cran.e}"><b>${pc == null ? '…' : pc}<span>%</span></b><small>Ta chance<br>avant tes choix${fc ? '<br>sans cartes' : ''}</small></div>
      ${club(c.t, esc(surnom(c.t)), `${esc(`${c.s.slice(2, 4)}-${c.s.slice(5)}`)} · ${serie || !R.matchs.length ? '' : `${rangTxt(rangDe(S, c.i))} · `}${ficheMot(F[c.i])}`, etroit(V) ? ['vue', 'clubs', 'Leurs lignes'] : serie ? null : ['club-vu', c.i, 'Leur page'])}</div></section>`;
}
/*
 * LES NOUVELLES (JP, 7 déc. 2026 : *une ligne s'il y a du neuf*) : une ligne par nouvelle, le matin où elle est neuve — une
 * histoire (elle tombe quand le match part), ceux qui se sont blessés au dernier match et qui joue pour eux, ceux qui
 * reviennent. Un trou (personne chez toi ne peut tenir la case) est en rouge et mène au ballottage ; il reste tant qu'il n'a
 * pas sa réponse. Quatre lignes au plus, et la dernière dit combien il en reste ; un jour sans nouvelle, rien. Les blessés d'avant,
 * l'Alignement les porte (son onglet en dit le compte).
 */
function nouvelles(S) {
  const R = S.R, n = R.matchs.length;
  const h = histoireDuJour(S), x = trouDuSoir(S), retours = retoursDuJour(S), hier = new Set((S.toi.injuriesLog || []).filter(b => b.run && b.at === n).map(b => b.player));
  const blesses = remplacantsDuSoir(S).filter(b => hier.has(b.blesse) && !(x && S.roster[x.trou.i] === b.blesse));
  // En séries, la page n'a pas d'onglets : la ligne se lit, elle ne mène nulle part.
  const l = (cls, a, v, k, dit, agir = '') => { const dedans = `<small>${k}</small><span>${dit}</span>${agir ? `<em>${agir}</em>` : ''}`, c = `rn-nouv${cls ? ` ${cls}` : ''}`; return a === 'onglet' && R.series ? `<div class="${c}">${dedans}</div>` : `<button type="button" class="${c}" data-a="${a}"${v ? ` data-v="${v}"` : ''}>${dedans}<i>›</i></button>`; };
  const qui = ps => (ps.length > 3 ? `${ps.slice(0, 2).map(p => esc(court(p))).join(', ')} et ${ps.length - 2} autres` : ps.map(p => esc(court(p))).join(', '));
  const lignes = [], tuile = R.series ? null : destinDuJour(S);
  // Les séries hors d'atteinte (JP, 22 déc. 2026) : la saison peut se finir d'un trait ; la ligne y mène, en premier.
  if (!R.series && R.phase === 'bureau' && seriesPerdues(S)) lignes.push(l('rn-n-trou', 'voir-finir', '', 'Le proprio', '<b>Les séries sont hors d\'atteinte</b>', 'Finir la saison'));
  // Le destin (V35) : sa tuile de ce matin, dite par sa voix ; elle mène à la cédule.
  if (tuile) { const T = DESTIN.TUILES[tuile.cle]; lignes.push(l('rn-n-trou', 'onglet', 'ligue', esc(T.voix), `${T.ico} <b>${esc(T.nom)}</b> · ${esc(T.texte(avecArticle('le', clubCourt(tuile))))}`)); }
  // L'ÉPURATION (V36, § 3.8) : la run rouverte dit une fois ce que ses cartes parties sont devenues ; elle mène à ton deck.
  const cv = R.conversion;
  if (cv && (cv.n || cv.parties)) lignes.push(l('rn-n-bon', 'vers-paquet', '', 'Tes cartes', `${cv.n ? `${pluriel(cv.n, 'carte')} ${cv.n > 1 ? 'sont devenues' : 'est devenue'} <b>${cv.devenues.slice(0, 3).map(k => esc(CARTES_JEU[k].nom)).join(', ')}${cv.devenues.length > 3 ? '…' : ''}</b>` : ''}${cv.n && cv.parties ? ' · ' : ''}${cv.parties ? `${cv.parties > 1 ? `${cv.parties} cartes mortes ont` : 'une carte morte a'} quitté la banque` : ''}`));
  if (h) lignes.push(l('rn-n-hist', 'ouvrir-histoire', '', 'Histoire', `${esc(sceneDe(h.cle, h.f).de.nom)}, au sujet ${estElide(court(h.joueur)) ? 'd\'' : 'de '}<b>${esc(court(h.joueur))}</b>`));
  if (x) { const p = S.roster[x.trou.i], m = p && S.toi.injured.get(p); lignes.push(l('rn-n-trou', 'ballottage', '', 'Infirmerie', `${p ? `${esc(court(p))}${m ? `, ${pluriel(m, 'match')}` : ''} · ` : ''}<b>personne ne peut tenir sa case</b>`, 'Réclamer')); }
  const place = 4 - lignes.length - (retours.length ? 1 : 0), dits = blesses.length > place ? blesses.slice(0, Math.max(0, place - 1)) : blesses;
  for (const b of dits) lignes.push(l('', 'onglet', 'alignement', 'Infirmerie', `${esc(court(b.blesse))}, ${pluriel(b.matchs, 'match')} · ${b.pour ? `<b>${esc(court(b.pour))}</b> joue pour lui` : 'un remplaçant de la ligue joue pour lui'}`));
  if (blesses.length > dits.length) { const m = blesses.length - dits.length; lignes.push(l('', 'onglet', 'alignement', 'Infirmerie', `et ${m} ${m > 1 ? 'autres blessés' : 'autre blessé'} hier`)); }
  if (retours.length) lignes.push(l('rn-n-bon', 'onglet', 'alignement', 'De retour', qui(retours)));
  return lignes.join('');
}
/* Chaque bouton garde la même valeur après le choix, y compris au clavier. */
function choixDuFilet(S) {
  const gardiens = SLOTS.filter(s => s.group === 'G' && !s.scratch).map(s => S.roster[s.i]).filter(Boolean);
  const choisi = gardiens[S.toi._filetMatch === 'aux' ? 1 : 0];
  const boutons = gardiens.map((g, i) => {
    const blesse = S.toi.injured.has(g), e = etatDuFilet(g), actif = g === choisi && !blesse;
    const etat = blesse ? 'Blessé' : `${e.depart > 1 ? `${ord(e.depart)} de suite · ` : ''}jambes ${e.jambes}`;
    return `<button type="button" data-a="filet" data-v="${i ? 'aux' : 'partant'}" aria-pressed="${actif}"${blesse ? ' disabled' : ''}>
      ${visage(g)}<b>${esc(court(g))} · ${coteDe(S, g) || '—'}</b><em${blesse || e.jambes < 100 ? ' class="rn-rg"' : ''}>${etat}</em></button>`;
  }).join('');
  return { nom: choisi && !S.toi.injured.has(choisi) ? esc(court(choisi)) : '',
    html: boutons ? `<section class="rn-filet"><div class="rn-k">Devant le filet</div>${boutons}</section>` : '' };
}
/*
 * CE QUE TU FAIS DE CE MATCH, à la même place chaque soir : l'affiche à poser un soir ordinaire (ce qu'elle paie au chiffre,
 * ce qu'il t'en reste pour les soirs du quart), l'enjeu d'une élite (ce qui se gagne, ce qui se perd) ; un soir de rival,
 * la marque du soir ; en séries, rien à décider. `voir` (le Club) : ce que le club battu te tendrait.
 */
function gesteDuMatch(S) {
  const R = S.R, c = R.soir, Q = R.quart, n = R.matchs.length, tendrait = controleDe(R).voir && c.sorte !== 'serie' ? ceQuIlTendrait(S, c) : null;
  const avance = tendrait != null ? `<small>S'il tombe, il te tendrait jusqu'à : <b class="rn-or">${esc(nomDuNiveau(tendrait))}</b></small>` : '';
  if (c.sorte === 'serie') return '';
  const offres = `${controleDe(R).offerts} joueurs au choix`;
  if (c.sorte === 'rival') return `<div class="rn-geste rn-fixe"><span><b class="rn-rg">Le rival du quart</b><small>Battu : une pièce parmi trois, puis ${offres}</small>${avance}</span></div>`;
  if (c.sorte === 'elite') {
    // Ce qui se gagne et ce qui se perd, sur une ligne : avec une nouvelle du matin, Ce soir d'élite doit tenir à 390 × 844 (`check_scene`).
    const J = c.J != null ? `${c.J} jetons` : 'des jetons', perte = c.J != null ? `−${Math.round(c.J / 2)}` : 'des jetons de moins';
    return `<button type="button" class="rn-geste${c.enjeu ? ' rn-on' : ''}" aria-pressed="${!!c.enjeu}" data-a="enjeu" data-v="${c.enjeu ? '' : '1'}"><span><b>${c.enjeu ? 'L\'enjeu est mis' : 'Mettre l\'enjeu'}</b><small>Gagné : une pièce, ${J} · perdu : ${perte}, sonnés 5 matchs</small>${avance}</span><i></i></button>`;
  }
  // « 2 pour 14 soirs » : tes affiches libres, et les soirs ordinaires qui restent au quart, ce soir compris (ni le rival ni
  // l'élite) ; celles posées d'avance à la cédule se disent à part.
  const posee = c.sorte === 'affiche', reste = affichesLibres(R), davance = (Q.encercles || []).length, soirs = Array.from({ length: Q.fin - n }, (_, j) => n + j).filter(k => !Q.gros[k]).length;
  const dit = posee ? `Gagné : ${c.jetons} jetons et ${offres}` : reste > 0 ? `Gagné : ${jetonsDeLAffiche(S)} jetons et ${offres}, il t'en reste ${reste} pour ${pluriel(soirs, 'soir')}` : davance ? 'Tes affiches sont posées d\'avance' : 'Plus d\'affiche ce quart';
  return `<button type="button" class="rn-geste${posee ? ' rn-on' : ''}" aria-pressed="${posee}" data-a="affiche" data-v="${posee ? '' : '1'}"${!posee && reste <= 0 ? ' disabled' : ''}><span><b>${posee ? 'Affiche posée' : 'En faire une affiche'}</b><small>${dit}</small>${davance ? `<small>${davance} posée${davance > 1 ? 's' : ''} d'avance à la cédule</small>` : ''}${avance}</span><i></i></button>`;
}
/* Les pochettes (JP, 7 déc. 2026 : *chaque soir, tant qu'il en reste*) : une ligne, à la Masse (tes jetons, dans l'en-tête, ouvrent le même étal) ; un prix qu'on ne peut pas payer est en gris, et ce qui manque se dit. */
function lignePochettes(S) {
  const R = S.R, reste = R.series ? [] : Object.keys(RUN.POCHETTES).filter(k => R.cartes || !R.quart.pochettes.includes(k));
  if (!reste.length) return '';
  const prix = k => prixDeLaPochette(S, k), manque = Math.min(...reste.map(prix)) - R.jetons;
  return `<button type="button" class="rn-poch" data-a="etal"><small>Pochettes</small><span>${gratuitsDe(R) > 0 ? `<span class="rn-vert">Gratuit <b>${gratuitsDe(R)}</b></span>` : ''}${reste.map(k => `<span${R.jetons < prix(k) ? ' class="rn-gris"' : ''}>${k === 'j:bronze' ? 'Bronze' : 'Époque'} <b>${prix(k)}</b></span>`).join('')}${manque > 0 ? `<em>il te manque ${manque}</em>` : ''}</span><i>›</i></button>`;
}
/* « Les deux clubs », au téléphone, à un toucher de Ce soir (JP, 7 déc. 2026) : ses vues en segment, « ‹ Ce soir » y ramène. */
const VUES_DES_CLUBS = [['clubs', 'Les clubs'], ['surveiller', 'À surveiller']];
/*
 * CE SOIR (V34, docs/refonte-v34.md ; JP, 7 déc. 2026 : *l'accueil est le match* ; 28 déc. : *trop d'information différentes en même temps*). Au
 * téléphone : l'affrontement et ta chance, les comptes du proprio, les nouvelles du matin, tes gardiens, ce que tu fais du
 * match ; « Au match » sous le pouce, avec ce qu'il paie. Les pochettes sont à tes jetons et à la Masse, le banc et ton deck à l'Alignement, l'analyste à
 * « Leurs lignes » ; un soir de duel, leur jeu garde sa porte. DÈS DEUX COLONNES, « Les deux clubs » est déjà ouvert à côté ; en large, TOI · LES CLUBS · LES JOUEURS.
 */
function accueilDuSoir(S, V) {
  const R = S.R, c = R.soir, serie = c.sorte === 'serie', duel = estDuel(c), club = S.clubs.find(x => x.s === c.s && x.t === c.t), jeu = styleDe(S, c), T = faitsDuSoir(S), vedette = vedettesDe(club)[0];
  const trou = !serie && trouDuSoir(S), jetons = c.sorte === 'elite' && c.enjeu ? (c.J != null ? `${c.J} jetons` : 'des jetons') : `${c.jetons} jetons`;
  const paie = serie ? (renfortDu(S) ? 'D\'abord le renfort' : 'Quatre victoires pour passer') : `Gagné : 2 points, ${jetons}${c.sorte === 'rival' || (c.sorte === 'elite' && c.enjeu) ? ', une pièce' : ''}${duel ? `, ${controleDe(R).offerts} offres` : ''}`;
  const petit = p => (!c.chance ? 'Ta chance se calcule…' : trou ? 'D\'abord le ballottage' : p);
  // LA BÊTA (V35, § 3.3) : un soir ordinaire au choix, « Simuler » (le match d'aujourd'hui) ou « Au match » aux cartes ; un gros match, aux cartes seulement.
  const filet = choixDuFilet(S), avec = filet.nom && !trou && !serie ? ` avec ${filet.nom}` : '';
  const jouer = R.cartes && !duel
    ? [bt('Simuler', 'jouer', { off: !c.chance, petit: petit('sans cartes') }), bt('Au match', 'jouer-cartes', { cls: 'go', off: !c.chance, petit: petit(paie) })]
    : [bt((duel ? 'Au combat' : 'Au match') + avec, R.cartes ? 'jouer-cartes' : 'jouer', { cls: 'go', off: !c.chance, petit: petit(paie) })];
  const pied = bas(...(serie ? [bt('Le tableau', 'retour-tableau')] : []), ...jouer);
  const clubs = () => comparatifHtml(S, T) + formeHtml(S, T), leurs = () => leurAlignement(S, club, jeu);
  const cles = () => clesHtml(T, jeu.cle), joueurs = () => surveillerHtml(S, T, vedette);
  const intention = () => duel ? duelDuSoir(S, V, jeu) : '', banc = () => duel ? tonBancCeSoir(S) : '';
  const vues = duel ? [...VUES_DES_CLUBS, ['duel', 'Le duel']] : VUES_DES_CLUBS;
  if (etroit(V) && vues.some(([k]) => k === V.vue)) {
    const contenu = V.vue === 'surveiller' ? cles() + joueurs() : V.vue === 'duel' ? intention() + banc() : clubs() + leurs();
    return milieu(retour(segment('vue', V.vue, vues)) + contenu, 'rn-lecture', `clubs-${V.vue}`) + pied;
  }
  const geste = c.sorte === 'match' ? 'affiche' : c.sorte;
  const inv = !serie && inviteDe(['proprio', trou ? 'ballottage' : null, 'filet', geste, 'pochettes'], V.carnet || [], V.compris === R.matchs.length);
  const aide = inv ? inviteHtml(S, inv) : '';
  // Au téléphone, l'avant-match suit ta chance ; sur un petit écran, il passe sous ce qui se décide.
  const avant = etroit(V) ? avantMatchHtml(S, T) : '', dessous = etroit(V) && (V.hauteur === 'petit' || V.hauteur === 'court');
  const decide = affrontement(S, V) + (dessous ? '' : avant) + feuilleDuQuart(S) + nouvelles(S) + filet.html + gesteDuMatch(S) + (dessous ? avant : '') + ligneDeMission(S);
  if (!etroit(V)) {
    const pc = large(V);
    const gauche = colonne('toi', decide, pc ? aide : joueurs() + banc());
    const centre = colonne('clubs', intention(), clubs(), pc ? '' : leurs(), cles(), pc ? '' : aide);
    const droite = pc ? colonne('joueurs', leurs(), joueurs(), banc()) : '';
    return milieu(gauche + centre + droite, 'rn-colonnes rn-c-soir') + pied;
  }
  const cout = duel ? coutDuJeu(V, 1) : '', dit = duel ? leurJeuDit(V) : '';
  const porte = duel ? `<button type="button" class="rn-porte" data-a="vue" data-v="duel"><small>Leur jeu ce soir · le duel</small><span>${dit ? `${dit}${cout ? ` : ${cout}` : ''}` : 'Ils ne montrent rien avant le match.'}</span><i>›</i></button>` : '';
  return milieu(decide + porte + aide, 'rn-lecture rn-accueil', 'soir') + pied;
}
/* Le match de série : la même page que Ce soir, en duel, sans onglets ; « Le tableau » ramène à celui des séries. */
export const sceneDuSoir = (S, V) => hud(S) + accueilDuSoir(S, V);
/* ---------- le match au direct, son résultat ---------- */
/*
 * CE QUE LE BANDEAU DU DIRECT DIT DE CE SOIR (js/direct.js : `titre`, `sousTitre`, `etat`, et `tally`, les victoires de la
 * série en pastilles), lu AVANT que le match compte : la sorte du soir, le match, ton rang et ta fiche — en séries, la ronde
 * et où en est la série. Les deux clubs sont dans l'ordre de la feuille : celui qui joue chez lui d'abord.
 */
export function afficheDuDirect(S) {
  const R = S.R, c = R.soir, X = R.series;
  if (c.sorte !== 'serie') return { titre: { rival: 'Le rival du quart', affiche: 'Une affiche', elite: c.enjeu ? 'L\'élite, avec son enjeu' : 'Saison régulière' }[c.sorte] || 'Saison régulière', sousTitre: `Match ${c.k + 1}`, etat: `${ficheMot(R.ligue.fiches[0])} · ${rangTxt(rangDe(S, 0))}` };
  const { w, l } = X.moi;
  return { titre: RONDES[X.ronde], sousTitre: `Match ${w + l + 1}`, etat: etatDeLaSerie(X.moi), tally: c.visiteur ? { wA: l, wB: w } : { wA: w, wB: l } };
}
/*
 * À SURVEILLER CE SOIR (JP, 25 déc. 2026, sur maquettes) : au coup d'envoi du direct, les deux gardiens, puis le meilleur
 * pointeur à l'avant et à la ligne bleue de chaque club, face à face, du côté où le bandeau les met ; la saison de leur carte.
 */
export function duelsDuSoirHtml(M) {
  const { f } = M, points = p => (p.g || 0) + (p.a || 0), dit = p => (p.p !== 'G' ? `${p.g || 0} B · ${p.a || 0} A` : p.sv ? `${pct3(p.sv)} d'arrêts` : pluriel(p.w || 0, 'victoire'));
  const meneur = (c, arriere) => f.alignes[c].filter(p => p && p.p !== 'G' && (p.p === 'D') === arriere).sort((a, b) => points(b) - points(a))[0];
  const cote = p => `<span class="ds-visage">${headshotHtml(p)}</span><span class="ds-nom"><b>${nomQuiOuvre(p, esc(court(p)))}</b><small>${dit(p)}</small></span>`;
  const duel = (mot, a, b) => (a && b ? `<div class="ds-duel"><div>${cote(a)}</div><i>${mot}</i><div class="b">${cote(b)}</div></div>` : '');
  return `<section class="duels-du-soir"><h4><span>À surveiller ce soir</span><small>La saison de leur carte</small></h4>
    ${duel('Devant le filet', f.gardienA, f.gardienB)}${duel('À l\'attaque', meneur('A', false), meneur('B', false))}${duel('À la ligne bleue', meneur('A', true), meneur('B', true))}</section>`;
}
/* ---------- le résultat : le sommaire du match, la ligue qui bouge ---------- */
/* Le galon du soir (js/run.js `galonsDuSoir`) : « 🎩 Le Chapeau, Lafleur », et « +1 » s'il y en a d'autres. */
const galonsDuSoirHtml = a => { const l = a.galons || [], g = l[0]; return g ? `<span class="rn-or">${LEGENDES[g.type].ico} ${esc(LEGENDES[g.type].nom)}, ${esc(court(g))}${l.length > 1 ? ` +${l.length - 1}` : ''}</span>` : ''; };
/* La ronde a pu changer depuis le dernier but. Recompter jusqu'à ce match, y compris dans la cédule. */
function serieAuMatch(R, k) {
  const m = R.matchs[k];
  if (m.sorte !== 'serie') return null;
  const joues = R.matchs.slice(0, k + 1).filter(x => x.sorte === 'serie');
  const duel = joues.filter(x => x.i === m.i), w = duel.filter(x => x.gagne).length, l = duel.length - w;
  const ronde = new Set(joues.map(x => x.i)).size - 1;
  const etat = w === RUN.SERIE ? (ronde === RONDES.length - 1 ? 'Coupe gagnée' : 'Série gagnée') : l === RUN.SERIE ? 'Série perdue' : '';
  return { titre: `Match ${duel.length}`, petit: RONDES[ronde], bilan: etat ? `${etat} ${Math.max(w, l)}-${Math.min(w, l)}` : etatDeLaSerie({ w, l }) };
}
function enjeuDuMatch(a, fiche, serie) {
  const jetons = a.jetons + a.prime, ton = { vert: 'rn-vert', rouge: 'rn-rg' }[tonDuRang(a.rang, a.gagne)] || '';
  const rang = a.rang ? `<span>${a.rang[0] == null ? '—' : rangTxt(a.rang[0])} → <b class="${ton}">${rangTxt(a.rang[1])}</b></span>` : '';
  const gain = jetons ? `<b class="${jetons > 0 ? 'rn-or' : 'rn-rg'}">${signe(jetons)} jeton${Math.abs(jetons) > 1 ? 's' : ''}</b>` : '';
  return `<div class="rn-enjeu">${serie ? serie.bilan : `${rang}<span>Fiche ${ficheMot(fiche)}</span>`}${gain}</div>`;
}
/* Une seule boîte par vue, défilant dans les deux sens pour la feuille. Sur PC les buts restent ouverts avec les chiffres. */
function lectureDuMatch(S, V, k, M, bouton, soir = null) {
  const R = S.R, m = R.matchs[k], serie = serieAuMatch(R, k), passe = soir === null, F = R.ligue.fiches[0];
  const entete = serie || (passe ? { titre: `Match ${k + 1}`, petit: 'Saison régulière' } : {});
  const haut = hud(S, { ...entete, rang: !passe }) + (passe ? onglets(S, V, true) : '');
  const fin = M?.f.fusillade ? ' en tirs de barrage' : m.ot ? ' en prolongation' : '';
  const verdict = `<div class="rn-issue">${m.gagne ? 'Gagné' : 'Perdu'}${fin} ${esc(m.visiteur ? aLaVille(m.t) : `contre ${leClub(m.t)}`)}</div>`;
  const enjeu = !passe ? enjeuDuMatch(R.apres, F, serie) : serie ? `<div class="rn-enjeu">${serie.bilan}</div>` : '';
  if (!M) {
    const toi = `Toi ${m.gf}`, eux = `${esc(clubCourt(m))} ${m.ga}`;
    return haut + milieu(boite('resume', `${verdict}<div class="rn-t">${m.visiteur ? `${eux} · ${toi}` : `${toi} · ${eux}`}</div>${enjeu}${soir || ''}`), 'rn-resultat') + bas(bouton);
  }
  const vise = !passe && V.cibleDuSoir && getPlayerKey(V.cibleDuSoir);
  const lien = (p, t, html) => nomQuiOuvre(p, vise && getPlayerKey(p) === vise ? `${html}<small class="rn-cible-match">Visé</small>` : html);
  const fiche = passe || serie ? null : { v: F[0], d: F[1], pr: F[2] };
  const { parts: P } = sommaireHtml({ ...M, premierClub: S.toi, pied: serie ? 'séries' : 'saison régulière', fiche, lien, court: true });
  const tel = etroit(V), pc = large(V), separe = passe && !tel;
  const vue = (passe ? V.segM : V.segR) || 'sommaire', feuille = vue === 'feuille', stats = pc || vue === 'chiffres';
  const choix = pc ? [['chiffres', 'Buts et chiffres']] : [['sommaire', tel ? 'Match' : 'Buts'], ['chiffres', 'Chiffres']];
  const tabs = segment(passe ? 'seg-m' : 'seg-r', pc && !feuille ? 'chiffres' : vue, [...choix, ['feuille', 'Feuille']]);
  const score = `<div class="rn-pointage">${P.lignes}<div>${verdict}${enjeu}</div></div>`;
  const bloc = (nom, html, cls = '') => boite(nom, `<div class="som-racine${cls}">${html}</div>`);
  const bilan = separe ? P.etoiles + P.gardiens : laUne(M) + P.saillants + (soir || '');
  const buts = (separe ? '' : P.etoiles) + P.periodes + (M.f.fusillade ? '<p>Le but décisif aux tirs de barrage compte seulement au pointage du club.</p>' : '');
  const chiffres = P.tableau + P.glace + (separe ? '' : P.gardiens) + P.incidents;
  const detail = feuille ? bloc('feuille', P.feuille, ' som-plus rn-large') : stats ? bloc('chiffres', chiffres, ' som-plus') : bloc('buts', buts + (tel ? bilan : ''));
  const contenu = tel ? detail : cote(bloc('bilan', bilan), pc && !feuille ? bloc('buts', buts) : '', pile(tabs, detail));
  return haut + milieu(score + contenu, 'rn-resultat') + bas(tel ? tabs : '', bouton);
}
const quiRouvre = (S, k) => { const a = S.R.archives?.[k]; return a?.adv && a.b?.s?.length && !a.b.vieux ? { a: 'match-vu', v: k } : {}; };
export function sceneMatchVu(S, V) {
  return lectureDuMatch(S, V, V.matchVu, matchPasse(S, V.matchVu), bt('Retour', 'fermer-match-vu'));
}
/* La première étoile qui a sa photo, dans le bilan du soir. */
function laUne(M) {
  const e = M && troisEtoiles(M.f, M.A, M.B).find(x => photoAction(x.p));
  if (!e) return '';
  const large = photoCouchee(e.p), c = large ? cadrePhotoCouchee(e.p) : cadrePhoto(e.p);
  return `<div class="rn-une"><img src="${large || photoAction(e.p)}" alt="" decoding="sync"${c ? ` style="object-position:${Math.round(100 * c[0])}% ${Math.round(100 * c[1])}%"` : ''}></div>`;
}
export function sceneResultat(S, V) {
  const R = S.R, a = R.apres, serie = a.sorte === 'serie';
  const autres = (a.autres || []).slice(0, 10).map(m => `<div><span>${logoNo(S, m.a, 16)} ${nomDuClubNo(S, m.a)}</span><b>${m.gfA}-${m.gfB}${m.ot ? ' P' : ''}</b><span>${nomDuClubNo(S, m.b)} ${logoNo(S, m.b, 16)}</span></div>`).join('');
  const distinction = galonsDuSoirHtml(a) || (a.etoile ? `${esc(court(a.etoile))} ${pluriel(a.etoile.buts, 'but')}` : '');
  const gains = [serie ? '' : a.pts ? `+${pluriel(a.pts, 'point')}` : 'Aucun point', distinction].filter(Boolean).join(' · ');
  const pieces = a.pieces.length ? `<div class="rn-k">Ton banc ce soir</div>${banc(S, { joue: a.pieces })}<div class="rn-t">${a.pieces.map(k => `<span class="rn-vert">${esc(PIECES[k].nom)}</span> <span class="rn-gris">· ${ligneCourte(S, k, ' · ')}</span>`).join('<br>')}</div>` : '';
  // Tes cartes de ce soir : chacune dit ce qu'elle a donné, un but en vert, rien en gris ; celles qui ont marqué d'abord.
  const cartes = a.cartes && a.cartes.length ? `<div class="rn-k">Tes cartes ce soir</div><div class="rn-t">${a.cartes.map(d => ({ d, b: bilanDeLaCarte(d) })).sort((x, y) => y.b.marque - x.b.marque || x.b.rien - y.b.rien).map(({ d, b }) => `<b>${esc((CARTES_JEU[d.cle] || { nom: d.cle }).nom)}</b>${d.n > 1 ? ` ×${d.n}` : ''} <span class="${b.marque ? 'rn-vert' : 'rn-gris'}">· ${esc(b.texte)}</span>`).join('<br>')}</div>` : '';
  const ailleurs = autres ? `<div class="rn-k">Ailleurs dans la ligue</div><div class="rn-ailleurs">${autres}</div>` : '';
  const soir = `<div class="rn-soir">${gains ? `<div class="rn-t">${gains}</div>` : ''}${pieces}${cartes}${ailleurs}</div>`;
  const suite = R.fin ? 'Voir la fin' : R.suite[0] === 'piece' ? 'Ta pièce' : R.suite[0] === 'portes' ? `Tes ${controleDe(R).offerts} offres` : R.suite[0] === 'bilan' ? 'Le bilan du proprio' : serie ? 'Le tableau' : 'Continuer';
  return lectureDuMatch(S, V, R.matchs.length - 1, dernierMatch(S), bt(suite, 'continuer', { cls: 'go' }), soir);
}

/* ---------- les portes, la porte ouverte, l'échange ---------- */
/* Le match gagné qui ouvre la scène : son pointage, ce qu'on a battu, ce que ça donne. Les portes et la pièce gagnée le disent du même bloc. */
const verdict = (S, donne) => { const a = S.R.apres; return a && a.gf != null ? `<section class="rn-panneau rn-verdict"><b class="rn-titre rn-vert">${a.gf}-${a.ga}</b><div class="rn-t"><b>${{ rival: 'Le rival est battu', elite: 'L\'élite est battue', affiche: 'L\'affiche est gagnée' }[a.sorte] || 'Gagné'}</b><br><span class="rn-gris">${donne}</span></div></section>` : ''; };
const dollars = n => `${n.toLocaleString('fr-CA', { maximumFractionDigits: 2 })} $`;
/* Une seule sélection, du tirage à la signature. Le premier départ admissible épargne le banc. */
export function choixDeSignature(S, V) {
  const R = S.R, P = R.portes, offres = P.clubs.map(c => ({ c, x: vestiaireDe(S, c).find(y => y.tient) }));
  const tous = P.pochette && !P.signe ? vestiaireDe(S, null).sort((a, b) => b.tient - a.tient) : [];
  const { choisi, grille } = P.pochette ? vestiaireVu(S, V, tous, 'espace', true)
    : { choisi: (offres.find(o => o.x && getPlayerKey(o.x.p) === V.joueur) || offres.find(o => o.x))?.x };
  const tirage = { offres, choisi, grille, tous };
  if (!choisi) return tirage;
  const p = choisi.p, groupe = groupeDe(p), G = gesteDeSignature(S), geste = !!(G && (!choisi.tient || V.geste) && R.jetons >= G.jetons);
  const lignes = sortantsPour(S, p).map(q => ({ q, cle: getPlayerKey(q), compte: R.banc.some(k => apportDe(k, q) > 0), espace: R.plafond - masseApres(S, p, q, { geste }) }));
  lignes.sort((a, b) => (!choisi.tient && b.espace - a.espace) || a.compte - b.compte || getHiddenRatings(a.q).v - getHiddenRatings(b.q).v);
  const depart = lignes.find(x => x.cle === V.departs?.[groupe]) || lignes.find(x => x.espace >= 0) || lignes[0];
  return { ...tirage, groupe, lignes, depart, G, geste };
}
/* Chaque offre garde son club et son apport, même en présence du quatrième joueur du Contrôle. */
function joueursTendus(S, V, { offres, choisi }) {
  const { portes: P, apres: a } = S.R;
  const cartes = offres.map(({ c, x }) => {
    const club = `<p>${logo(c.t, 16, c)} ${esc(clubCourt(c))}${P.affronte === `${c.s}:${c.t}` ? ' · Battu' : ''}</p>`;
    if (!x) return `<div>${club}Aucun joueur admissible</div>`;
    const apport = apportsHtml(S, x.p), nom = esc(court(x.p));
    return `<button type="button" class="${x === choisi ? 'rn-on' : ''}" aria-pressed="${x === choisi}" data-a="voir-joueur" data-v="${getPlayerKey(x.p)}"${x === choisi ? ' data-ici' : ''}>${carteJ(x.p)}${apport ? `<span class="rn-coin">${apport}</span>` : ''}${etroit(V) || V.hauteur === 'court' || offres.length > 3 ? `<b>${nom}</b>` : ''}<b>${dollars(prixDe(S, x.p))}</b>${club}</button>`;
  });
  const gain = a?.gf == null ? '' : `<div class="pt-entete"><span><b class="rn-vert">${a.gf}-${a.ga}</b> · ${{ rival: 'Le rival est battu', elite: 'L’élite est battue', affiche: 'L’affiche est gagnée' }[a.sorte] || 'Victoire'}</span><span class="rn-gris">${a.sorte === 'rival' ? 'Les meilleurs clubs' : `Du rang ${esc(avecArticle('de', surnom(a.t)))}`}</span></div>`;
  const aide = inviteDe(['portes'], V.carnet || []) ? inviteHtml(S, 'portes') : '';
  return `${gain}<div class="rn-etal">${cartes.join('')}</div>${ligneDeMission(S)}${aide}${panneauDuSiecle(S)}`;
}
/* L'échange du siècle (V35), quand ta carte de run le permet ce soir : qui sort pour qui, la caisse, d'un toucher. */
function panneauDuSiecle(S) {
  const e = echangeDuSiecle(S);
  if (!e) return '';
  const C = CARTES_DE_RUN.siecle;
  return `<section class="rn-panneau"><div class="rn-k">${C.ico} ${esc(C.nom)}</div><div class="rn-t">${e.paires.map(([p, q]) => `<b>${esc(court(p))}</b> <span class="rn-gris">pour</span> ${esc(court(q))}`).join('<br>')}<br><span class="rn-or">+${pluriel(e.jetons, 'jeton')}</span> <span class="rn-gris">· une fois dans la run</span></div><div class="rn-gestes">${bt(`Les ${e.paires.length === 4 ? 'quatre' : 'trois'} d’un coup`, 'siecle', { cls: 'gold' })}</div></section>`;
}
/* Essayer aussi le quatrième trio pour la troisième paire. */
function accordQuIlAllume(S, p) {
  const g = groupeDe(p);
  if (g === 'G') return null;
  const avant = accordsDe(S);
  for (const s of SLOTS.filter(c => !c.scratch && c.group === g)) {
    const apres = accordsDe(S, { ...S.roster, [s.i]: p });
    for (const [u, liste] of apres.entries()) {
      const neuf = liste.find(x => (x.a === p || x.b === p) && !avant[u].some(y => y.aff === x.aff));
      if (neuf) return neuf.aff.nom;
    }
  }
  return null;
}
/* La pochette est déjà payée. Ses cartes restent accessibles après la signature. */
function pochetteOuverte(S, V, { tous, grille }) {
  const P = S.R.portes, signe = P.signe && S.trouver(P.signe);
  const joueurs = signe ? `<b>${esc(signe.n)} est signé.</b> Un joueur par pochette.` : `${tous.filter(x => x.tient).length} sur ${tous.length} sous le plafond`;
  if (P.donne) return `<div class="pt-entete"><b>Qui prend la place ${deNom(esc(S.trouver(P.donne).n))}</b></div>${grille}`;
  return `<div class="pt-entete"><b>Ta pochette</b>${dollars(espaceDe(S))} d’espace</div>${joueurs}${signe ? '' : grille}${P.cartes ? cartesDeLaPochette(S) : ''}`;
}
function commandesDesOffres(S, choisi) {
  const R = S.R, P = R.portes, n = P.gardees?.length || 0, prix = prixDeLaRelance(S);
  const voir = P.signe ? '' : bt(choisi?.tient ? 'Voir l’échange' : choisi ? 'Hors plafond' : 'Aucun joueur', 'vers-echange', { cls: 'go', v: choisi ? getPlayerKey(choisi.p) : '', off: !choisi?.tient });
  if (P.donne) return bas(voir);
  if (P.pochette) return bas(P.cartes ? bt(P.signe || n ? 'Continuer' : 'Ne rien garder', 'rien-signer', { cls: P.signe ? 'go' : '', petit: n ? `${pluriel(n, 'carte')} gardée${n > 1 ? 's' : ''}` : 'Aucune carte gardée' })
    : bt('Ne rien signer', 'rien-signer', { petit: P.prix === 0 ? 'Le pack est fini' : `${P.prix ?? RUN.POCHETTES[P.pochette] ?? 0} jetons perdus` }), voir);
  const petit = prix === 0 ? `Gratuite · reste ${R.relances}` : prix == null ? 'Plus ce soir' : prix > R.jetons ? `Il te manque ${prix - R.jetons}` : `${prix} jetons`;
  return bas(bt('Passer', 'passer', { petit: `+${RUN.PASSER} jetons` }), bt('Relancer', 'relancer', { petit, off: prix == null || prix > R.jetons }), voir);
}
/*
 * LES CARTES D'UNE POCHETTE MIXTE (docs/refonte-v35-paquet.md § 3.5) : chacune dit ce qu'elle fait et se touche pour la garder
 * ou la laisser ; gardée, elle est à toi jusqu'à la fin de la run, et peut entrer dans ton deck.
 */
function cartesDeLaPochette(S) {
  const P = S.R.portes;
  const une = (c, i) => {
    const C = CARTES_JEU[c.cle], g = P.gardees.includes(i), q = porteurChezToi(S, c.cle);
    return `<button type="button" class="rn-carte-p${g ? ' rn-on' : ''}" aria-pressed="${g}" data-a="garder-carte" data-v="${i}"><span class="rn-entete"><b>${C.ico} ${esc(C.nom)}</b><span class="rn-or">${'◆'.repeat(C.niveau || 1)}</span></span><span class="rn-t">${esc(C.texte)}</span>${q ? `<span class="rn-t ${q.personne ? 'rn-gris' : 'rn-vert'}">Chez toi : ${esc(q.texte)}</span>` : ''}<em class="${g ? 'rn-vert' : 'rn-gris'}">${g ? 'Gardée · à toi' : 'Touche pour la garder'}</em></button>`;
  };
  return `<div class="pt-entete"><b>Ses cartes</b><span>${pluriel(nombreDeCartes(S.R), 'carte')} à toi</span></div><div class="rn-cartes-p">${P.cartes.map(une).join('')}</div>`;
}
const statsDuJoueur = p => (p.p === 'G' ? [['Victoires', p.w || 0, x => x], ['% d\'arrêts', p.sv || 0, pct3], ['Matchs', p.gp || 0, x => x]]
  : [['Points / match', (p.pt ?? (p.g || 0) + (p.a || 0)) / Math.max(1, p.gp), x => x.toFixed(2).replace('.', ',')], ['Tirs / match', (p.sh || 0) / Math.max(1, p.gp), x => x.toFixed(1).replace('.', ',')], ['% au tir', p.sh ? (100 * (p.g || 0)) / p.sh : 0, x => `${x.toFixed(1).replace('.', ',')} %`]]);
function sortiesPossibles({ lignes, depart, G, geste }) {
  const boutons = lignes.map(({ q, cle, compte, espace }) => {
    const dit = `${positionLabel(q)} · ${q.n}${compte ? ', ton banc le compte' : ''} · ${espace < 0 ? 'Dépassement' : 'Espace'} : ${dollars(Math.abs(espace))}`;
    return `<button type="button" data-a="sortant" data-v="${esc(cle)}" aria-label="${esc(dit)}" aria-pressed="${cle === depart.cle}"><span>${esc(positionLabel(q))}</span><b>${esc(q.n)}${compte ? ' <span class="rn-vert">●</span>' : ''}</b><span class="${espace < 0 ? 'rn-rg' : ''}">${dollars(espace)}</span></button>`;
  });
  return pile(`<div class="pt-entete"><b>Qui sort · ${lignes.length}</b><span>${geste ? `Avec ${esc(CARTES_DE_RUN[G.cle].nom)}` : 'Espace après signature'}</span></div>`,
    boite('departs', boutons.join('')), '<div class="pt-legende"><span class="rn-vert">●</span> Ton banc le compte</div>');
}
/* Les mêmes chiffres pour la liste, le comparatif et la confirmation. Aucune signature en consultant. */
export function sceneSignature(S, V, choix) {
  const R = S.R, { choisi, depart, G, geste } = choix, confirme = V.ecran === 'echange', petit = etroit(V);
  const offres = confirme ? '' : R.portes.pochette ? pochetteOuverte(S, V, choix) : joueursTendus(S, V, choix);
  const commandes = confirme ? '' : commandesDesOffres(S, choisi);
  if (!choisi) return hud(S) + milieu(boite('offres', offres + panneauDuBanc(S) + panneauDuPlafond(S)), 'pt-portes') + commandes;
  const { p } = choisi, { q: sortant, espace } = depart, apres = R.plafond - espace, ok = espace >= 0, reste = resteDe(S, sortant, { geste });
  const A = statsDuJoueur(p), B = statsDuJoueur(sortant);
  // Où il jouera, dit d'avance : l'arrivant prend la case de celui qui sort, rien d'autre ne bouge.
  const { cas, avec } = caseApresSignature(S, p, sortant), ou = cas.scratch ? 'en civil' : cas.group === 'G' ? (cas.unit ? 'auxiliaire' : 'partant') : cas.group === 'F' ? `${ord(cas.unit + 1)} trio` : `${ordF(cas.unit + 1)} paire`;
  const jouera = cas.scratch ? `${esc(court(p))} sera <b class="rn-or">en civil</b> : habille-le à l'Alignement.` : `${esc(court(p))} jouera <b class="rn-or">${cas.group === 'G' ? ou : cas.group === 'F' ? `au ${ou}` : `à la ${ou}`}</b>${avec.length ? `, avec ${avec.map(x => esc(court(x))).join(' et ')}` : ''}.`;
  // Ton banc, avant et après : chaque pièce dont le compte bouge, sa marche d'après en points (une marche perdue en rouge).
  const tonBanc = R.banc.map(k => {
    const { n, marche } = etatPiece(S, k), m = n - apportDe(k, sortant) + apportDe(k, p), suite = marcheDe(k, m);
    return m === n ? '' : `<span class="${suite < marche ? 'rn-rg' : suite > marche ? 'rn-vert' : ''}">${esc(PIECES[k].nom)} ${compteDuBanc(n)} › ${compteDuBanc(m)} ${points(suite)}</span>`;
  }).filter(Boolean).join('<br>');
  const entree = prixDe(S, p), sortie = prixDe(S, sortant);
  const chiffres = `<section class="rn-panneau rn-cmp">${A.map(([nom, a, dire], i) => `<span${a > B[i][1] ? ' class="rn-mieux"' : ''}>${dire(a)}</span><em>${nom}</em><span${B[i][1] > a ? ' class="rn-mieux"' : ''}>${dire(B[i][1])}</span>`).join('')}
    <span${entree < sortie ? ' class="rn-mieux"' : ''}>${dollars(entree)}</span><em>Salaire</em><span${sortie < entree ? ' class="rn-mieux"' : ''}>${dollars(sortie)}</span></section>`;
  const montant = `<b class="${ok ? 'rn-vert' : 'rn-rg'}">${ok ? 'Espace' : 'Dépassement'} : ${dollars(Math.abs(espace))}</b>`;
  const passe = !ok && !geste && G && masseApres(S, p, sortant, { geste: true }) <= R.plafond;
  const carte = G ? `${esc(CARTES_DE_RUN[G.cle].nom)} · ${G.jetons} jetons` : '';
  const option = !G ? '' : confirme ? `<button type="button" class="pt-option" data-a="geste" aria-pressed="${geste}"${R.jetons < G.jetons ? ' disabled' : ''}><b>${geste ? '✓ ' : ''}${carte}</b><br>${R.jetons < G.jetons ? `Il te manque ${pluriel(G.jetons - R.jetons, 'jeton')}` : esc(CARTES_DE_RUN[G.cle].texte)}</button>`
    : `<div>${carte} · ${geste ? 'inclus dans les montants' : passe ? 'nécessaire pour ce duo' : 'à la confirmation'}</div>`;
  const duo = `<div class="pt-entete"><b>${esc(p.n)} arrive</b><b>${esc(sortant.n)} sort</b></div>`;
  const budget = `<div>Espace avant : ${dollars(espaceDe(S))}<br>Retenue : ${dollars(reste)}<br>Masse : ${dollars(apres)} / ${dollars(R.plafond)}<br>${montant}</div>`;
  const effets = pile(duo, option, chiffres, `<div>${jouera}</div>`, `<div><b>Ton banc</b><br>${tonBanc || 'Aucun changement'}</div>`, budget);
  const liste = sortiesPossibles(choix);
  if (confirme) {
    const face = `<div class="rn-face">${carteJ(p)}<i>›‹</i>${carteJ(sortant)}</div>`;
    const colonnes = boite('confirmer', effets + face) + liste;
    return hud(S, { titre: 'Signer', petit: esc(ou), rang: false }) + milieu(colonnes, 'pt-portes pt-confirmer')
      + bas(bt('Retour', 'fermer-echange'), bt(`Signer ${esc(court(p))}`, 'signer', { cls: 'gold', off: !ok, v: depart.cle, petit: ok ? `${dollars(apres)} / ${dollars(R.plafond)}` : `Il manque ${dollars(-espace)}` }));
  }
  const apercu = `<button type="button" class="pt-apercu" data-a="comparer-depart"><span><b>${esc(court(p))} pour ${esc(court(sortant))} · ${esc(ou)}</b><br>${montant}${passe ? `<br>Possible : ${carte}` : ''}</span><strong>Comparer ›</strong></button>`;
  const retour = petit ? '<button type="button" class="pt-retour" data-a="fermer-depart">‹ Retour aux départs</button>' : '';
  const fiche = ficheDuChoix(S, choisi), bancActuel = panneauDuBanc(S), pc = large(V);
  const detail = boite('effets', (pc ? '' : fiche) + effets + (pc ? '' : bancActuel));
  const gauche = boite('offres', offres + (pc ? fiche + bancActuel : ''));
  const contenu = petit ? gauche + (V.detailDepart ? pile(retour, detail) : liste + apercu) : gauche + liste + detail;
  return hud(S) + milieu(contenu, 'pt-portes') + commandes;
}
/*
 * UN RIVAL OU UNE ÉLITE BATTUS : leur pièce, avant leurs portes. Ce qu'on te tend : le match gagné, trois pièces, chacune avec
 * ce qu'elle compte chez toi. Ton côté : ton banc — la case libre, ou celle qui sort.
 */
export const scenePieceGagnee = (S, V) => `${hud(S)}${comptoir('piece',
  `${verdict(S, `${esc(maj(phraseDeClubs('{le N} te {N:laisse|laissent}', { N: surnom(S.R.apres.t) })))} une pièce de banc : une parmi trois.`)}${etalDePieces(S, V, true)}`, bancQuiRecoit(S, V))}
  ${bas(bt('Passer', 'piece-passee'), bt('Prendre', 'prendre-piece', { cls: 'gold', off: S.R.banc.length >= CASES_DU_BANC && !V.sort }))}`;

/* ---------- le bilan du quart, le marché du quart ---------- */
/*
 * LE BILAN. Le verdict en tête (c'est la question : est-ce que je perds un cœur ?), puis les trois objectifs avec leur
 * chiffre, puis ce que le quart laisse : tes cœurs, tes médailles, ton rang.
 */
export function sceneBilan(S) {
  const R = S.R, x = R.quarts.at(-1), congedie = R.coeurs <= 0, dernier = x.n === RUN.QUARTS.length - 1, seize = x.rang <= RUN.LIGUE.PLACES;
  const titre = congedie ? 'Congédié' : x.tenu ? 'Le proprio est content' : 'Le proprio grogne';
  const apres = congedie ? 'Le proprio te remercie. La saison s\'arrête ici.' : dernier ? (seize ? 'Tu es des seize : les séries commencent.' : 'Hors des seize : la saison s\'arrête après le marché.') : `Ensuite : le marché, puis le quart ${ROMAINS[x.n + 1]}.`;
  return `${hud(S, { petit: 'Le bilan' })}${trait('bilan', `${conclusion(titre, `<span class="${x.tenu ? 'rn-vert' : 'rn-rg'}">${x.tenus} objectif${x.tenus > 1 ? 's tenus' : ' tenu'} sur trois</span>`)}
  ${partie('Ce qu\'il voulait', '', objectifsHtml(S, x.objectifs))}
  ${partie('Ce que ça donne', '', rangee(x.coeur ? 'Un cœur perdu' : 'Tes cœurs gardés', Array.from({ length: controleDe(R).coeurs }, (_, i) => coeur(i < R.coeurs)).join(''))
    + rangee('Au classement', `<span class="${seize ? 'rn-vert' : 'rn-rg'}">${rangTxt(x.rang)}</span>`) + rangee('Médailles', `+${x.medailles}`))}
  <div class="rn-t rn-gris">${apres}</div>`)}
  ${bas(bt(congedie ? 'Voir la fin' : 'Le marché du quart', 'apres-bilan', { cls: 'go' }))}`;
}
/* Marché et renfort : essayer une pièce reclasse les joueurs. Celui qu'on a touché garde la priorité. */
function monteesDuMarche(S, candidats, joueur, titre, detail, aide) {
  const gain = ({ cle, d }) => {
    const { n, marche } = etatPiece(S, cle), apres = marcheDe(cle, n + d);
    const effet = apres > marche && lignesDeLaPiece(cle, apres, forceDeLaPiece(S.toi.perso, cle))[0]?.txt;
    return `<span${effet ? ' class="rn-vert"' : ''}>${esc(PIECES[cle].nom)} : ${compteDuBanc(n)} → ${compteDuBanc(n + d)}${effet ? ` · ${esc(effet)}` : ''}</span>`;
  };
  const ligne = ({ p, gains }) => {
    const e = editionDe(p), apres = EDITIONS[EDITIONS.indexOf(e) + 1];
    return `<button type="button" data-a="choix-montee" data-v="${esc(getPlayerKey(p))}" aria-pressed="${p === joueur}">${visage(p)}
      <span><b>${esc(p.n)}</b><small>${esc(NOM_VARIANTE[e])} → ${esc(NOM_VARIANTE[apres])}</small></span>
      <span>${gains.map(gain).join('<br>') || 'Aucun gain au banc'}</span></button>`;
  };
  const compte = joueur ? `${pluriel(candidats.length, 'montée')} · ${RUN.MONTER} jetons` : S.R.marche.montee ? 'Carte montée' : 'Toutes tes cartes sont au sommet.';
  const liste = joueur ? `<div class="mq-liste">${candidats.map(ligne).join('')}</div>` : S.R.banc.map(k =>
    `<div class="mq-ligne"><b>${esc(PIECES[k].nom)}</b><span>${ligneCourte(S, k, ' · ')}</span></div>`).join('');
  return pile(detail, `<div class="mq-ligne"><b>${titre}</b><span>${compte}</span></div>`, boite('montees', aide + liste));
}
function achatsDuMarche(R, piece, attente, joueur) {
  const M = R.marche, cout = (joueur ? RUN.MONTER : 0) + (piece ? PRIX_PIECE : 0), reste = R.jetons - cout;
  const achats = piece && joueur ? 'Les deux achats' : piece ? 'La pièce' : 'La montée';
  const total = cout ? `${achats} · ${cout} jetons` : M.piece ? 'Achats terminés' : 'Une pièce au choix';
  const solde = `<div class="mq-ligne" role="status" tabindex="-1"><span>${total}</span><b class="${reste < 0 ? 'rn-rg' : 'rn-vert'}">${reste < 0 ? `Il manque ${-reste}` : `Il reste ${reste}`}</b></div>`;
  const prix = n => R.jetons < n ? `Il te manque ${n - R.jetons}` : `${n} jetons`;
  const monter = joueur && R.jetons >= RUN.MONTER, prendre = piece && !attente && R.jetons >= PRIX_PIECE;
  return bas(solde, bt('Continuer', 'quitter-marche', { cls: prendre || monter ? '' : 'go' }),
    bt(joueur ? `Monter ${esc(court(joueur))}` : 'Monter', 'monter-au-marche', { cls: 'gold', v: joueur ? getPlayerKey(joueur) : '', off: !monter,
      petit: M.montee ? 'Déjà montée' : !joueur ? 'Tout est au sommet' : prix(RUN.MONTER) }),
    bt('Prendre la pièce', 'acheter-piece', { cls: 'gold', v: piece || '', off: !prendre,
      petit: M.piece ? 'Déjà prise' : R.jetons < PRIX_PIECE ? prix(PRIX_PIECE) : !piece ? 'Touche une pièce' : attente ? 'Choisis qui sort' : prix(PRIX_PIECE) }));
}
export function sceneMarche(S, V) {
  const R = S.R, M = R.marche, petit = etroit(V), detail = petit && V.bancMarche;
  const piece = !M.piece && M.pieces.includes(V.piece) ? V.piece : null;
  const plein = R.banc.length >= CASES_DU_BANC, sortie = plein && R.banc.includes(V.sort) ? V.sort : null;
  const attente = piece && plein && !sortie, choix = !attente && piece;
  const projection = choix ? { ...S, R: { ...R, banc: poserLaPiece(R.banc, choix, sortie) } } : S;
  const candidats = M.montee ? [] : aMonter(projection);
  const joueur = (candidats.find(x => getPlayerKey(x.p) === V.montee) || candidats[0])?.p;
  const nom = k => esc(PIECES[k].nom);
  const offre = (k, i) => {
    const { compte, marche, effet } = etatPiece(S, k), ici = k === piece;
    return `<button type="button" data-a="voir-piece" data-v="${k}" aria-pressed="${ici}"${ici || (!piece && !i) ? ' data-ici' : ''}>
      ${carteP(k)}<b>${nom(k)}</b><span>${compte} ${points(marche)}</span>${petit && !detail ? '' : `<span>${effet()}</span>`}</button>`;
  };
  const bancOuvert = !petit || detail;
  const mot = detail ? 'Retour au marché' : attente ? 'Qui sort ?' : sortie ? `Sortie : ${nom(sortie)} ›` : `Ton banc · ${R.banc.length} / ${CASES_DU_BANC}`;
  const voir = petit ? `<button type="button" data-a="${detail ? 'fermer-banc-marche' : 'banc-marche'}"${detail || M.piece ? ' data-ici' : ''}>${mot}</button>` : '';
  const prise = M.piece && M.pieces.find(k => R.banc.includes(k));
  const pieces = prise ? `Pièce prise · ${nom(prise)}` : `Pièces · ${PRIX_PIECE} jetons`;
  const aide = !M.montee && !M.piece && inviteDe(['marche'], V.carnet || []) ? inviteHtml(S, 'marche') : ligneDeMission(S);
  const cases = bancOuvert ? bancQuiRecoit(S, V, M.piece) : '';
  const offres = boite('offres', `<div class="mq-ligne"><b>${pieces}</b>${voir}</div>
    ${detail ? cases : ''}${M.piece ? '' : `<div class="rn-etal">${M.pieces.map(offre).join('')}</div>`}
    ${petit ? '' : cases}${bancOuvert ? aide : ''}`);
  const titre = choix ? `Avec ${nom(choix)}` : 'Avec ton banc actuel';
  const effet = petit && piece ? `<div class="mq-effet">${attente ? 'Banc plein · choisis qui sort' : etatPiece(S, piece).effet()}</div>` : '';
  const liste = detail ? '' : monteesDuMarche(projection, candidats, joueur, titre, effet, !bancOuvert && !piece ? aide : '');
  const contenu = milieu(offres + liste, 'mq-marche');
  const entete = M.ronde != null ? { titre: 'Le renfort', petit: RONDES[M.ronde] } : { titre: 'Le marché', petit: `Quart ${ROMAINS[R.quart.n]}` };
  return hud(S, entete) + contenu + achatsDuMarche(R, piece, attente, joueur);
}
/*
 * LES POCHETTES, au bureau : le Bronze et l'Époque, une de chaque par quart. Ce qu'on te tend : les deux pochettes, leur prix,
 * ce qu'elles donnent ; toucher l'une la paie et l'ouvre. Ton côté : ce qu'est une pochette, ton plafond (ce qu'on y signe doit
 * tenir dans ton espace). Sans rail, comme la pochette qu'on y ouvre : d'ici à « Signer », rien ne saute.
 */
/* Les cartes que la prochaine pochette tirera : trois, une de plus après un duel gagné (`R.bonus.plus`, js/collection.js `tirerLesCartes`). */
const cartesDeLaProchaine = R => { const n = cartesDUnePochette(R); return `${['', 'une', 'deux', 'trois', 'quatre', 'cinq'][n] || n} cartes`; };
export function sceneEtal(S) {
  const R = S.R;
  const pochette = (cle, quoi) => { const prix = prixDeLaPochette(S, cle), prise = !R.cartes && R.quart.pochettes.includes(cle), ok = pochetteLibre(S, cle); return `<button type="button" data-a="pochette" data-v="${cle}"${ok ? '' : ' disabled'}>${scellee(cle)}<span class="rn-prix${ok ? '' : ' rn-non'}">${prise ? 'Ouverte ce quart' : `<i class="rn-piece"></i>${prix}`}</span><p>${quoi}${!prise && R.jetons < prix ? `<br><span class="rn-rg">Il te manque ${prix - R.jetons}</span>` : ''}</p></button>`; };
  return `${hud(S, { titre: 'Les pochettes', petit: `Quart ${ROMAINS[R.quart.n]}` })}${comptoir('etal',
    `<section class="rn-panneau"><div class="rn-t">${R.cartes ? 'Des joueurs et des cartes : tu signes un joueur au plus, et tu gardes les cartes que tu veux.<br><span class="rn-gris">Sans limite ; chaque pochette du quart coûte plus cher que la précédente.</span>' + (cartesDUnePochette(R) > COL_JEU.PAR_POCHETTE ? '<br><span class="rn-vert">Ton duel gagné : une carte de plus à la prochaine pochette.</span>' : '') : 'Une pochette s\'ouvre comme une porte : tu y signes un joueur, ou aucun.<br><span class="rn-gris">Une de chaque par quart.</span>'}</div></section>
      <div class="rn-etal rn-deux">${pochette('j:bronze', R.cartes ? `Deux joueurs et ${cartesDeLaProchaine(R)}` : 'Trois joueurs au hasard')}${pochette('j:epoque', R.cartes ? `Un pilier ou mieux, et ${cartesDeLaProchaine(R)} plus rares` : 'Un pilier ou mieux, d\'une époque au hasard')}</div>`,
    (R.cartes ? packsSansJetons(S) : '') + panneauDuPlafond(S))}
  ${bas(bt('Retour', 'fermer-etal', { cls: 'go' }))}`;
}
/* Le gratuit et l'échange, sous les deux pochettes : une ligne chacun, ce qu'on y met et quand. */
function packsSansJetons(S) {
  const R = S.R, n = gratuitsDe(R), dans = RUN.GRATUIT - (R.matchs.length % RUN.GRATUIT), libre = peutDonner(S);
  return `<section class="rn-gestes dn-packs">${bt(n > 1 ? `Ouvrir un pack gratuit · ${n} t'attendent` : 'Ouvrir ton pack gratuit', 'pack-gratuit', { off: n < 1, petit: n < 1 ? `Le prochain dans ${pluriel(dans, 'match')}` : 'Trois joueurs, tu en signes un' })}${bt('Un joueur contre un pack', 'vers-don', { off: !libre, petit: libre ? 'Trois de son niveau, tu en gardes un' : 'Un échange par soir' })}</section>`;
}
/*
 * DONNER UN JOUEUR (JP, 1er janv. 2027, sur carte : un de tes joueurs, trois de son niveau, on en garde un) : tes joueurs par groupe, son niveau dit ce que le
 * pack tend. Un arrivé de la semaine attend. Toucher le choisit, le bouton du bas le donne : il ne revient pas.
 */
export function sceneDon(S, V) {
  const tous = signesDe(S), don = tous.find(p => getPlayerKey(p) === V.don && !sejourDe(S, p)) || null, mot = p => nomDuNiveau(Math.max(0, niveauDe(p, S.donnees.shard(p.s).players)));
  const ligne = p => { const k = getPlayerKey(p), attend = sejourDe(S, p); return `<button type="button" class="dn-ligne${p === don ? ' rn-on' : ''}" aria-pressed="${p === don}" data-a="choisir-don" data-v="${esc(k)}"${attend ? ' disabled' : ''}>${visage(p)}<span><b>${esc(p.n)}</b><small>${attend ? `Arrivé, encore ${pluriel(attend, 'match')}` : `${esc(mot(p))} · ${money(prixDe(S, p))}`}</small></span><b>${coteDe(S, p) || '—'}</b></button>`; };
  const groupes = [['F', 'Avants'], ['D', 'Défenseurs'], ['G', 'Gardiens']].map(([g, nom]) => `<h3>${nom}</h3>${tous.filter(p => groupeDe(p) === g).sort((a, b) => coteDe(S, a) - coteDe(S, b)).map(ligne).join('')}`).join('');
  return `${hud(S, { titre: 'Qui tu donnes', petit: 'Il ne revient pas' })}${milieu(boite('don', groupes), 'dn-liste')}
  ${bas(bt('Retour', 'fermer-don'), bt(don ? `Donner ${court(don)}` : 'Choisis un joueur', 'donner', { cls: 'go', v: don ? getPlayerKey(don) : '', off: !don, petit: don ? `Trois ${{ F: 'avants', D: 'défenseurs', G: 'gardiens' }[groupeDe(don)]} · ${mot(don)}` : '' }))}`;
}
/* Les pochettes de joueurs telles qu'on les vend : leur mot, leur icône, leur métal. L'étal et l'ouverture montrent la même. */
const POCHETTES_DE_JOUEURS = { 'j:gratuit': { mot: 'Gratuit', ico: '📦', metal: '--bon' }, 'j:echange': { mot: 'Échange', ico: '🔁', metal: '--or' }, 'j:bronze': { mot: 'Bronze', ico: '🥉', metal: '--attention' }, 'j:epoque': { mot: 'Époque', ico: '🕰', metal: '--bleu' } };
const scellee = (cle, P = POCHETTES_DE_JOUEURS[cle]) => `<span class="rn-c" style="--pk-a:var(${P.metal})">${pochetteHtml({ mot: P.mot, ico: P.ico })}</span>`;

/* ---------- l'ouverture : ce qui sort se révèle ---------- */
/*
 * CE QUI SORT, carte par carte, pour l'ouverture (js/ouverture.js ; JP, 12 déc. 2026 : *des vraies ouvertures de pack avec
 * juice*) : la pochette scellée, puis les vraies cartes — les joueurs d'une pochette ou des trois portes (leur carte, celle
 * que la porte montrera), les pièces d'un rival battu, d'une élite ou du marché, et les cartes d'une
 * pochette mixte à la suite de ses joueurs. Le palier d'un joueur est son niveau ou son édition, le plus haut des deux ; celui d'une pièce, la marche où elle
 * entre chez toi. Rend { titre, quoi, pochette, cartes, suite }. Pur : la run ne bouge pas.
 */
const METAL_DU_GROS = { rival: '--mauvais', elite: '--or', affiche: '--club-vif' };
const enveloppe = (t, mot, metal, saison) => `<span class="rn-c rn-env" style="--pk-a:var(${metal})">${pochetteHtml({ mot, ico: logo(t, 64, saison) })}</span>`;
export function ceQuiSort(S, V) {
  const R = S.R, O = V.ouverture, a = R.apres;
  const joueur = p => { const ed = editionDe(p), niv = Math.max(0, niveauDe(p, S.donnees.shard(p.s).players));
    return { palier: Math.min(4, Math.max(EDITIONS.indexOf(ed), niv)), mot: `${esc(nomDuNiveau(niv))} · ${esc(NOM_VARIANTE[ed])}`, face: carteJ(p), dos: `<span class="rn-c rn-cj" style="${varsEquipe(p)}">${dosDeCarton(serieDe(p.s), ed, false, imprimeDe(p))}</span>` }; };
  const piece = k => { const m = marcheDe(k, compteDe(k, signesDe(S))), P = PIECES[k];
    return { palier: m ? m + 1 : 0, mot: m ? `Chez toi : ${points(m)}` : `Compte ${esc(P.qui)}`, face: carteP(k), dos: `<span class="rn-c">${dosDeJeu({ niveau: P.cadre, genreCarte: P.genre })}</span>` }; };
  if (R.phase === 'portes' && R.portes.pochette) {
    const k = R.portes.pochette;
    return { titre: 'Ta pochette', quoi: chapeau(esc(PACKS_TOUS[k].nom), R.portes.cartes ? 'Des joueurs et des cartes' : { 'j:echange': 'Trois joueurs de son niveau', 'j:epoque': 'Un pilier ou mieux' }[k] || 'Trois joueurs au hasard'), suite: R.portes.cartes ? 'Voir la pochette' : 'Voir les joueurs', pochette: scellee(k),
      cartes: [...(S.pochette || []).map(joueur), ...(R.portes.cartes || []).map(c => { const f = carteDeLaPochette(c); return { ...f, face: `<span class="rn-c">${f.face}</span>`, dos: `<span class="rn-c">${f.dos}</span>` }; })] };
  }
  if (R.phase === 'portes') {
    const offres = R.portes.clubs.map(c => (vestiaireDe(S, c).find(y => y.tient) || {}).p).filter(Boolean);
    return { titre: pluriel(offres.length, 'joueur'), quoi: chapeau(a && a.t ? `Victoire contre ${esc(leClub(a.t))}` : 'Les joueurs offerts', 'Un joueur par vestiaire'), suite: 'Voir les joueurs',
      pochette: enveloppe(a && a.t ? a.t : 'YOU', a && a.t ? surnom(a.t) : 'Les portes', METAL_DU_GROS[a && a.sorte] || '--club-vif', a), cartes: offres.map(joueur) };
  }
  if (R.phase === 'piece') return { titre: 'Ta pièce', quoi: chapeau(`Victoire contre ${esc(leClub(a.t))}`, 'Une pièce de banc parmi trois'), suite: 'Choisir ta pièce',
    pochette: enveloppe(a.t, surnom(a.t), METAL_DU_GROS[a.sorte] || '--or', a), cartes: a.offertes.map(piece) };
  return { titre: 'Le marché', quoi: chapeau(`Quart ${ROMAINS[R.quart.n]}`, 'Trois pièces de banc à vendre'), suite: 'Au marché',
    pochette: enveloppe('YOU', 'Le marché', '--bleu'), cartes: R.marche.pieces.map(piece) };
}
/*
 * L'OUVERTURE : la pochette au centre, puis ses cartes ; le décor reste celui du Rogue, le jus est sur la pochette et les
 * cartes. « Tout retourner » est dans le bas ; tout retourné, le bas mène où on allait (l'échange, la pièce, le marché).
 */
export function sceneOuverture(S, V) {
  const x = ceQuiSort(S, V), O = V.ouverture, n = x.cartes.length, reste = n - O.vues.length;
  return `${hud(S, { titre: x.titre, petit: '' })}${milieu(`${x.quoi}${ouvertureHtml(O, x.cartes, { pochette: x.pochette, dit: 'Tout est retourné' })}`, 'rn-ouverture', 'ouverture')}
  ${bas(ouvertureFinie(O, n) ? bt(x.suite, 'ouvrir-suite', { cls: 'go' }) : bt('Tout retourner', 'ouvrir-tout', { petit: O.dechiree ? pluriel(reste, 'carte') : 'La pochette aussi' }))}`;
}

/* ---------- finir la saison ---------- */
/*
 * FINIR LA SAISON (JP, 22 déc. 2026) : ce que le saut fera, dit avant qu'on le touche — chaque soir qui reste comme
 * « Simuler » sans un geste, et ce que ça veut dire pour le proprio, les jetons, les affiches, les histoires, les portes.
 */
export function sceneFinir(S) {
  const R = S.R, reste = RUN.LIGUE.MATCHS - R.matchs.length, cartes = R.cartes ? ' Un gros match se joue aux cartes, avec ton deck de six.' : '';
  return `${hud(S, { titre: 'Finir la saison', petit: '' })}${comptoir('finir',
    `<section class="rn-panneau"><div class="rn-t"><b>Les séries sont hors d'atteinte.</b><br><span class="rn-gris">Seize clubs ont déjà plus de points que tu ne peux en faire en gagnant ${pluriel(reste, 'match')}.</span></div></section>`,
    `<section class="rn-panneau"><div class="rn-t">Chaque soir qui reste se joue comme si tu touchais ${R.cartes ? '« Simuler »' : '« Au match » (« Au combat » un gros match)'}, sans un geste.${cartes}</div><div class="rn-t rn-gris rn-pied">Le proprio fait ses bilans : un cœur peut tomber, et un congédiement finit la run. Les jetons s'accumulent, tes affiches posées se jouent. Les histoires tombent sans réponse ; les portes, les pièces et le marché ne prennent rien.</div></section>`)}
  ${bas(bt('Retour', 'fermer-finir'), bt('Finir la saison', 'finir-saison', { cls: 'go', petit: `${pluriel(reste, 'match')} à jouer` }))}`;
}

/* ---------- le ballottage, une histoire ---------- */
/*
 * LE BALLOTTAGE, seulement s'il le faut (JP, 16 nov. 2026) : trois vrais joueurs pas chers, pour la case que personne chez
 * toi ne peut tenir. Ce qu'on te tend : la case à tenir et pourquoi, puis les trois. Ton côté : le joueur choisi.
 */
export function sceneBallottage(S, V) {
  const R = S.R, B = R.ballottage, cas = SLOTS.find(s => s.i === B.i), blesse = S.roster[B.i], offres = offresVues(S), choisi = offres.find(p => getPlayerKey(p) === V.joueur) || offres[0];
  const ou = cas.group === 'G' ? cas.role.toLowerCase() : `${cas.role}, ${ord(cas.unit + 1)} ${cas.group === 'F' ? 'trio' : 'paire'}`;
  return `${hud(S, { titre: 'Le ballottage', petit: '' })}${comptoir('ballottage',
    `<section class="rn-panneau"><div class="rn-t"><b>${blesse ? `${esc(court(blesse))} est à l'infirmerie` : 'Une case est vide'}</b> <span class="rn-gris">· ${esc(ou)}</span><br><span class="rn-gris">Personne chez toi ne peut tenir sa case. Réclame un joueur ${blesse && S.toi.injured.get(blesse) ? `pour ${pluriel(S.toi.injured.get(blesse), 'match')}` : 'le temps de la blessure'} : il ne compte ni à ton plafond ni à ton banc.</span></div></section>
      <div class="rn-etal">${offres.map(p => `<button type="button" class="${p === choisi ? 'rn-on' : ''}" aria-pressed="${p === choisi}" data-a="voir-joueur" data-v="${getPlayerKey(p)}">${carteJ(p)}<p>${esc(court(p))} · ${coteDe(S, p) ? `OV <b>${coteDe(S, p)}</b>` : '<span title="Trop peu de matchs pour un rang">sans cote</span>'}<br>${badgeMot(p)}</p></button>`).join('')}</div>`,
    choisi ? `<section class="rn-panneau"><b class="rn-h">${esc(choisi.n)}</b><div class="rn-t rn-gris rn-pied">Cette année-là : ${vraie(choisi)}.</div></section>` : '')}
  ${bas(bt('Personne', 'reclamer', { petit: 'Un remplaçant de la ligue' }), bt(choisi ? `Réclamer ${esc(court(choisi))}` : 'Réclamer', 'reclamer', { cls: 'go', v: choisi ? getPlayerKey(choisi) : '', off: !choisi }))}`;
}
/*
 * UNE HISTOIRE : quelqu'un du club vient te parler d'un de tes joueurs. Elle se lit avant de se répondre : ce qu'on te tend,
 * c'est la voix, sa réplique, le joueur et le fait ; ton côté, tes deux réponses en cartes de jeu, chacune avec ce qu'elle
 * change, et rien n'est coupé. Les deux « Prendre » sont dans le bas, au nom de leur carte : ce qui décide est à l'écran
 * avant tout défilement ; « Passer » la laisse au fil jusqu'au match. Répondu, la scène reste : la carte prise, ce qu'elle
 * a changé, le dé s'il y en a un, et « Au bureau ».
 */
export function sceneHistoire(S, V) {
  const H = V.histoire, prise = H.prise != null ? H.options[H.prise] : null;
  return `${hud(S, { titre: 'Une histoire', petit: '' })}${comptoir('histoire',
    `<div><span class="rn-voix">${esc(H.voix)}</span><div class="rn-bulle">${H.dit}</div></div>
      ${H.joueur ? `<div class="rn-vignette rn-fait">${carteJ(H.joueur)}<div><div class="rn-h">${esc(H.joueur.n)}</div><div class="rn-t rn-gris rn-pied">${H.fait}</div></div></div>` : ''}`,
    // Répondu : la carte prise et ce qu'elle a changé restent à l'écran (JP, 5 déc. 2026 : un bouton, plus de minuterie).
    prise ? `<section class="rn-panneau rn-vignette"><span class="rn-c">${prise.carte}</span><div><div class="rn-k">Ta réponse</div><div class="rn-h">${prise.nom}</div><div class="rn-t rn-pied">${prise.lignes}${H.de ? `<br><b class="${H.de.gagne ? 'rn-vert' : 'rn-rg'}">Le dé : ${H.de.face}. ${H.de.gagne ? 'Ça tourne pour lui.' : 'Ça ne tourne pas.'}</b>` : ''}</div></div></section>`
      : `<div class="rn-etal rn-deux">${H.options.map(o => `<div><span class="rn-c">${o.carte}</span><p>${o.lignes}</p></div>`).join('')}</div>`)}
  ${prise ? bas(bt('Ce soir', 'fermer-histoire', { cls: 'go' })) : bas(bt('Passer', 'fermer-histoire'), ...H.options.map((o, i) => bt('Prendre', 'reponse', { cls: 'gold', v: i, petit: o.nom })))}`;
}

/* ---------- les séries : les vraies, seize clubs, quatre rondes ---------- */
/* Le tableau reste consultable sans changer l’adversaire de « Ce soir ». */
function pageSeries(S, V) {
  const R = S.R, X = R.series, M = X.moi, ronde = X.rondes[X.ronde], tete = i => X.tetes.indexOf(i) + 1;
  const pied = bas(bt('Ce soir', 'match-de-serie', { cls: 'go', petit: `Match ${M.w + M.l + 1} · ${nomDuClubNo(S, M.adv)}` }));
  const [r, k] = (V.duelSerie || '').split(':').map(Number), choisi = X.rondes[r]?.[k], duel = choisi || ronde.find(x => !x.a || !x.b);
  const mienne = !duel.a || !duel.b, adversaire = duel.a || duel.b;
  const score = `<strong>${duel.w}</strong><span>Victoires</span><strong>${duel.l}</strong>`;
  const rencontres = mienne ? R.matchs.flatMap((m, j) => m.sorte === 'serie' && m.i === adversaire ? [{ m, j }] : []) : [];
  const feuilles = rencontres.map(({ m, j }, n) => ligne([`Match ${n + 1}`, m.visiteur ? 'Chez eux' : 'Chez toi', `<b class="${m.gagne ? 'rn-vert' : 'rn-rg'}">${m.gf}-${m.ga}${m.ot ? ' P' : ''}</b>`], quiRouvre(S, j)));
  const tour = RONDES[choisi ? r : X.ronde];
  const detail = boite('serie', pile(`<b>${tour} · quatre victoires pour passer</b>`, chiffresFaceAFace(S, duel.a, duel.b, score),
    feuilles.length ? tableau('1fr 90px 64px', ['Tes matchs', 'Lieu', 'Résultat'], feuilles) : '',
    mienne && adversaire === M.adv ? '' : bt(`Ta série · ${nomDuClubNo(S, M.adv)} ${M.w}–${M.l}`, 'duel-serie')));
  const club = (i, n, gagne) => `<span class="${i === 0 ? 'rn-moi' : ''}${gagne ? ' rn-gagne' : ''}"><i>${tete(i)}</i>${logoNo(S, i)} ${nomDuClubNo(S, i)}<b>${n}</b></span>`;
  const serie = (x, cle) => x ? `<button type="button" class="rn-duo" aria-pressed="${x === duel}" data-a="duel-serie" data-v="${cle}">${club(x.a, x.w, x.w >= RUN.SERIE)}${club(x.b, x.l, x.l >= RUN.SERIE)}</button>` : '<div class="rn-duo rn-attend"><span></span><span></span></div>';
  const arbre = `<section class="rn-arbre" aria-label="Le tableau des séries">${RONDES.map((nom, r) => !large(V) && !X.rondes[r]?.length ? '' : `<div><div class="rn-k">${nom}</div><div class="rn-branche">${Array.from({ length: 8 >> r }, (_, k) => serie(X.rondes[r]?.[k], `${r}:${k}`)).join('')}</div></div>`).join('')}</section>`;
  const liste = boite('arbre', arbre);
  const vues = large(V) ? cote(detail, liste) : comparaisonDuBureau(V, liste, detail, 'Les séries', logoNo(S, adversaire, 36),
    `${nomDuClubNo(S, duel.a)} · ${nomDuClubNo(S, duel.b)}`, `${tour} · ${duel.w}-${duel.l}`);
  return milieu(vues, 'rn-tables rn-c-series') + pied;
}
/* ---------- la fin, la pause ---------- */
const CAUSES = { congedie: 'Congédié', saison: 'Hors des séries', serie: 'Éliminé en séries', coupe: 'La Coupe', quitte: 'Run quittée' };
export function sceneFin(S, V) {
  const R = S.R, F = R.fin, x = R.series;
  const quarts = R.quarts.map(q => rangee(`Quart ${ROMAINS[q.n]} · ${q.tenus} objectif${q.tenus > 1 ? 's' : ''} sur trois`, `+${q.medailles}`, { petit: `${rangTxt(q.rang)} · ${q.rival ? 'rival battu' : 'rival perdu'}, ${esc(surnom(q.t))}${q.coeur ? ' · <span class="rn-rg">un cœur perdu</span>' : ''}` })).join('');
  const series = x ? rangee(`Séries · ${F.coupe ? 'la Coupe' : F.rondes ? `${F.rondes} ronde${F.rondes > 1 ? 's gagnées' : ' gagnée'}` : 'aucune ronde gagnée'}`, `+${F.medailles - (F.caisse || 0) - R.quarts.reduce((a, y) => a + y.medailles, 0)}`, { petit: x.faites.map(f => `${esc(surnom(f.t))} ${f.w}-${f.l}`).join(', ') || esc(clubMot(clubNo(S, x.moi.adv))) }) : '';
  const caisse = F.caisse ? rangee(`${R.jetons} jetons qui restent`, `+${F.caisse}`, { petit: `${RUN.JETONS_PAR_MEDAILLE} jetons, une médaille` }) : '';
  const etoile = V.etoile;
  // De combien la saison est ratée (`F.retard`) : la défaite dit « presque ».
  const presque = F.retard == null ? '' : F.retard ? ` · à ${pluriel(F.retard, 'point')} des séries` : ` · à égalité avec le ${RUN.LIGUE.PLACES}e`;
  // Ce que la run vient d'acheter (l'audit des modes, 19 déc. 2026) : ses joueurs neufs au cartable, et ce que tes médailles approchent au Contrôle.
  // Sans une ligne de plus (la page tient à 390 × 844, `check_scene`) : les joueurs neufs à la place de « Sa carte entre », le Contrôle dans la bande du Club, qui y mène.
  const A = V.approche, cartable = V.neufs > 1 ? `${pluriel(V.neufs, 'joueur')} entrent à ton cartable` : 'Sa carte entre à ton cartable';
  const controle = A ? `${esc(A.nom)}${A.marche > 1 ? ` ${A.marche}` : ''} · ${A.manque ? `encore ${A.manque}` : 'à prendre'}` : '';
  // Ce qu'on te tend : le verdict de la run et son récit, quart par quart. Ton côté : ce qu'elle te laisse — ton joueur de la saison, tes trois chiffres, ce qu'ils achètent, le Club où les dépenser.
  return `${entete('La fin', `Run ${R.numero} · ${esc(R.coach.n || COACHS[R.coach.cle].nom)}`)}${comptoir('fin',
    `${conclusion(`${CAUSES[F.cause]}${presque}`, `${F.rang ? `${rangTxt(F.rang)}, ` : ''}${F.pts} points en ${pluriel(F.matchs, 'match')}`)}
    ${partie('Ta run', `${pluriel(F.medailles, 'médaille')}${reglesDe(R).prime > 1 ? ` · ×${String(reglesDe(R).prime).replace('.', ',')}` : ''}`, `${quarts}${series}${caisse}` || '<div class="rn-t rn-gris">La saison n\'avait pas commencé.</div>')}`,
    `${etoile ? `<div class="rn-vignette">${carteJ(etoile.p)}<div><div class="rn-k">Ton joueur de la saison</div><div class="rn-h">${esc(etoile.p.n)}</div><div class="rn-t rn-gris rn-pied">${etoile.mot}<br><span class="rn-vert">${cartable}</span>${(R.galons || []).length ? `<br><span class="rn-or">🏵 ${R.galons.length} galon${R.galons.length > 1 ? 's gravés' : ' gravé'} cette saison</span>` : ''}</div></div></div>` : ''}
    ${rangee('Le Club', `${medailles(V.medailles)} ›`, { petit: controle, a: 'club' })}`)}
  ${bas(bt('Menu', 'quitter'), bt('Une run neuve', 'run-neuve', { cls: 'go' }))}`;
}
export function scenePause(S, V) {
  const R = S.R, L = R.ligue, vus = Object.keys(INVITES).filter(k => (V.carnet || []).includes(k)), avenir = Object.keys(INVITES).filter(k => !vus.includes(k));
  // LE CARNET (V34, tranche 4) : chaque notion vue, ses deux phrases aux vrais chiffres ; celles à venir, par leur nom seulement.
  const feuille = (geste, dit, titre, sous, corps, pied) => `<div class="rn-pauseur" role="dialog" aria-modal="true" aria-label="${dit}">
    <header class="cd-tete"><button type="button" data-a="${geste}" data-v="" aria-label="${pied}">‹</button><h2>${titre}<small>${sous}</small></h2></header>
    <div class="rn-lecture rn-trait" data-defile="${geste}">${corps}</div>${bas(bt(pied, geste, { cls: 'go' }))}</div>`;
  if (V.pause === 'carnet') return feuille('carnet', 'Le carnet', 'Le carnet', `${pluriel(vus.length, 'notion')} vue${vus.length > 1 ? 's' : ''} · ${avenir.length} à venir`,
    `${vus.length ? vus.map(k => `<div class="rn-panneau rn-t"><b>${esc(INVITES[k].nom)}</b><br><span class="rn-gris">${esc(INVITES[k].texte(R))}</span></div>`).join('') : '<div class="rn-panneau rn-t rn-gris">Rien encore : chaque chose s\'y range la première fois qu\'elle sert.</div>'}
    ${avenir.length ? partie('À venir', '', `<div class="rn-t rn-gris">${avenir.map(k => esc(INVITES[k].nom)).join(' · ')}</div>`) : ''}`, 'Retour');
  return feuille('reprendre', 'Pause', R.series ? 'Les séries' : R.quart ? `Quart ${ROMAINS[R.quart.n]}` : 'Le départ', `Pause · run ${R.numero}`,
    `<div class="rn-panneau rn-t">${L ? `${rangTxt(rangDe(S, 0))} · ${ficheMot(L.fiches[0])} · ` : ''}${pluriel(R.coeurs, 'cœur')} · ${pluriel(R.jetons, 'jeton')}</div>
    ${rangee('Le carnet', '›', { petit: `${vus.length} vue${vus.length > 1 ? 's' : ''} · ${avenir.length} à venir`, a: 'carnet', v: 1 })}
    ${rangee('Le menu du jeu', '›', { petit: 'La run est gardée', a: 'menu' })}
    ${rangee(V.sur ? 'Toucher encore : la run finit ici' : 'Quitter la run', '›', { petit: 'Elle finit ici pour de bon', a: 'abandonner', cls: 'rn-rg' })}`, 'Reprendre');
}
/* ---------- le Club : entre deux runs (V28, tranche 5, docs/refonte-v28-5.md § 3.1) ---------- */
/* Les médailles ont leur dessin, jamais la pièce des jetons. */
const medailles = n => `<span class="rn-jt rn-md"><i class="rn-medaille"></i>${n}</span>`;
const PAGES_DU_CLUB = [['controle', 'Contrôle'], ['variete', 'Variété'], ['club', 'Ton club'], ['album', 'Album'], ['palmares', 'Palmarès']];
const titreDuClub = (nom, note = '') => `<h2>${nom}<small>${note}</small></h2>`;
const compteDuClub = (mot, valeur) => `<div><dt>${mot}</dt><dd>${valeur}</dd></div>`;
const ecartsDuClub = (...lignes) => `<dl class="ct-ecarts">${lignes.join('')}</dl>`;
/* Deux boîtes indépendantes : sur téléphone la fiche reste au-dessus du choix qu'on touche. */
function comparerAuClub(V, pages, liste, fiche, pied, classe = '') {
  return milieu(pages + cote(etroit(V) ? fiche + liste : liste + fiche), `rn-tables ct-controle${classe}`) + pied;
}
export function sceneClub(C, V) {
  const haut = entete(esc(C.nom), esc(PRESTIGES[C.rang].nom), medailles(C.meta.ecussons || 0));
  const pages = `<div class="rn-seg">${PAGES_DU_CLUB.map(([k, mot]) => `<button type="button" class="${C.page === k ? 'rn-on' : ''}" aria-pressed="${C.page === k}" data-a="page" data-v="${k}">${mot}</button>`).join('')}</div>`;
  const comparer = { controle: controleDuClub, variete: varieteDuClub, club: tenueDuClub, palmares: palmaresDuClub, album: pageAlbum }[C.page];
  return haut + comparer(C, V, pages);
}
/* Le Contrôle (JP, A puis B) : les chiffres qui changent se lisent ensemble, les autres une seule fois. */
function controleDuClub(C, V, pages) {
  const { meta: m, atout: k, remplace: sort } = C, A = AMELIORATIONS, cles = Object.keys(A), actives = activesDe(m);
  const n = c => marcheDeLAmelioration(m, c), active = c => actives.includes(c), cases = casesDe(m), suite = prochaineCase(m);
  const plein = actives.length === cases, echange = sort != null, attente = !active(k) && plein, achat = projeterAmelioration(m, k, 'acheter');
  const places = `${actives.length} sur ${cases}`, prochaine = suite ? `<p>Une case de plus dans ${pluriel(suite, 'run')}.</p>` : '';
  const effet = c => {
    if (!n(c)) return 'À acheter';
    const x = active(c) ? maintenant : chiffres(projeterAmelioration(m, c, 'remplacer', actives[0]).apres);
    return { budget: `${money(x.budget)} pour repêcher`, relances: `${pluriel(x.relances, 'relance')} au repêchage${x.gratuite ? ' et une gratuite par quart aux portes' : ''}`,
      affiche: `${x.affiche} affiches par quart`, offert: `${x.offert} joueurs après un duel gagné`, coach: `${x.coach} entraîneurs au choix`,
      verrou: `${pluriel(x.verrou, 'verrou')} à l’Album`, piece: 'Une pièce parmi trois', retirage: 'Un nouveau tirage du club imposé', voir: 'Le meilleur niveau offert ce soir' }[c];
  };
  const ligne = c => {
    const nom = esc(A[c].nom), fait = `${n(c)} / ${A[c].prix.length}`, prix = prixDeLAmelioration(m, c) ?? 'Au bout';
    const a = !echange || !n(c) ? 'voir-atout' : active(c) ? 'choisir-sortie' : 'choisir-entree';
    const etat = active(c) ? 'Active' : n(c) ? 'Au repos' : 'À prendre';
    const suite = echange ? `<span>${prix}</span><small>${effet(c)} · ${fait}</small>` : `<span>${fait}</span><span>${prix}</span><span class="${active(c) ? 'rn-vert' : 'rn-gris'}">${etat}</span>`;
    const ici = echange ? c === (sort || actives[0]) : c === k;
    return `<button type="button" class="${echange ? 'ct-choix' : 'ct-ligne'}" data-a="${a}" data-v="${c}" aria-pressed="${c === k || c === sort}"${ici ? ' data-ici' : ''}><b>${nom}</b>${suite}</button>`;
  };
  const chiffres = meta => {
    const x = controleDuMeta(meta);
    return { budget: budgetDuDepart(x, C.retour === 'depart' && V.posee), coeurs: x.coeurs, tenir: x.tenir, coach: x.coachs, relances: x.relances,
      gratuite: +x.relanceOfferte, affiche: x.affiches, offert: x.offerts, verrou: activesDe(meta).includes('verrou') ? marcheDeLAmelioration(meta, 'verrou') : 0,
      imposees: x.verrous.length, piece: +x.piece, retirage: +x.retirage, voir: +x.voir, solde: meta.ecussons || 0 };
  };
  const noms = { budget: 'Budget', coeurs: 'Cœurs', tenir: 'Objectifs à tenir', coach: 'Entraîneurs au choix', relances: 'Relances au repêchage',
    gratuite: 'Relance gratuite par quart', affiche: 'Affiches par quart', offert: 'Joueurs après un duel gagné', verrou: 'Verrous disponibles', imposees: 'Cartes verrouillées au départ',
    piece: 'Pièce au choix', retirage: 'Refaire le tirage', voir: 'Voir d’avance', solde: 'Médailles' };
  const dire = (c, x) => c === 'budget' ? money(x) : c === 'tenir' ? `${x} sur 3` : ['piece', 'retirage', 'voir'].includes(c) ? (x ? 'Oui' : 'Non') : x < 0 ? `Manque ${-x}` : x;
  const maintenant = chiffres(m), colonnes = [['Actuel', maintenant]];
  if (!echange && achat.apres) colonnes.push(['Si tu achètes', chiffres(achat.apres)]);
  const action = projeterAmelioration(m, k, echange ? 'remplacer' : 'activer', sort);
  if (action.ok) colonnes.push([echange ? 'Après' : active(k) ? 'Si tu retires' : 'Si tu actives', chiffres(action.apres)]);
  const change = c => colonnes.some(([, x]) => x[c] !== maintenant[c]);
  const lignes = Object.keys(noms).filter(c => change(c) || (!echange && c === k));
  const cellule = (c, x) => {
    const diff = (x[c] - maintenant[c]) * (c === 'tenir' ? -1 : 1);
    return `<td${diff && c !== 'solde' ? ` class="${diff > 0 ? 'rn-vert' : 'rn-or'}"` : ''}>${dire(c, x[c])}</td>`;
  };
  const comparaison = !lignes.length ? '' : echange
    ? ecartsDuClub(...lignes.map(c => { const x = colonnes[1][1][c], gain = c === 'tenir' ? x < maintenant[c] : x > maintenant[c]; return compteDuClub(noms[c], `${dire(c, maintenant[c])} → <b class="${gain ? 'rn-vert' : 'rn-or'}">${dire(c, x)}</b>`); }))
    : `<table><thead><tr><th>Prochaine run</th>${colonnes.map(([mot]) => `<th>${mot}</th>`).join('')}</tr></thead><tbody>${lignes.map(c => `<tr><th scope="row">${noms[c]}</th>${colonnes.map(([, x]) => cellule(c, x)).join('')}</tr>`).join('')}</tbody></table>`;
  const reste = Object.keys(noms).filter(c => !lignes.includes(c) && c !== 'solde' && (maintenant[c] || c === 'relances'));
  const bilan = `<h3>Le reste de ton départ</h3><dl>${reste.map(c => compteDuClub(noms[c], dire(c, maintenant[c]))).join('')}</dl>`;
  const dit = echange ? sort ? `Tu retires <b>${esc(A[sort].nom)}</b> pour activer <b>${esc(A[k].nom)}</b>.` : `Choisis ce que tu retires pour activer <b>${esc(A[k].nom)}</b>.`
    : attente ? `Cases pleines. ${achat.apres ? 'Cet achat restera au repos. ' : ''}${esc(A[k].dit)}` : esc(A[k].dit);
  const note = echange ? `Tu gardes tes <b>${pluriel(m.ecussons, 'médaille')}</b>.${sort ? ` ${esc(A[sort].nom)} reste à toi, au repos.` : ''}`
    : active(k) ? 'Retirer libère une case. Tu peux réactiver cette marche sans repayer.' : n(k) ? 'Tu peux réactiver cette amélioration sans repayer.' : '';
  const court = !echange && (V.hauteur === 'court' || etroit(V)) && !attente;
  const fiche = titreDuClub(echange ? 'Si tu échanges' : esc(A[k].nom), echange ? '' : `Marche ${n(k)} sur ${A[k].prix.length}`) +
    `<div aria-live="polite">${court ? comparaison : ''}<p>${dit}</p>${court ? '' : comparaison}</div>${echange ? '' : bilan}${note ? `<p class="ct-note">${note}</p>` : ''}${echange ? bilan : ''}`;
  const gauche = echange ? titreDuClub('Dans ta prochaine run', places) + actives.map(ligne).join('') + prochaine
    : titreDuClub('Tes améliorations', `${places} cases occupées`) + '<div class="ct-ligne"><span>Amélioration</span><span>Marche</span><span>Prix suivant</span><span>État</span></div>' + cles.map(ligne).join('') + prochaine;
  const libres = cles.filter(c => !n(c)), repos = cles.filter(c => n(c) && !active(c));
  const centre = echange ? titreDuClub('Au repos', repos.length > 1 ? 'Déjà payées' : 'Déjà payée') + repos.map(ligne).join('')
    + (libres.length ? titreDuClub('À prendre', 'Prix en médailles') + libres.map(ligne).join('') : '') : '';
  const liste = boite(echange ? 'actives' : 'ameliorations', gauche + (large(V) ? '' : centre)) + (centre && large(V) ? boite('repos', centre) : '');
  const droite = boite(`effet-${k}-${sort ?? 'tableau'}-${n(k)}-${active(k)}`, fiche);
  const pied = echange ? bas(bt('Annuler', 'fermer-remplacement'), bt('Échanger les deux améliorations', 'remplacer-atout', { cls: 'gold', off: !action.ok }))
    : bas(bt('Retour', 'fermer-club'), n(k) ? attente ? bt('Remplacer', 'choisir-sortie') : bt(active(k) ? 'Retirer' : 'Activer', 'activer-atout', { v: k }) : '',
      achat.apres ? bt(achat.manque ? `Il te manque ${achat.manque}` : `Acheter${etroit(V) ? '' : ` la ${ordF(n(k) + 1)} marche`} · ${achat.prix}`, 'prendre-atout', { cls: 'gold', v: k, off: !achat.ok }) : '');
  return comparerAuClub(V, pages, liste, droite, pied);
}
/* Variété : chaque ligne dit ce que le coach paie. À droite, comparer les cartes par club et saison, jamais par nom. */
function philosophiesDuClub(m, voie) {
  const ouvertes = voiesOuvertes(m), prix = prixDeLaVoie(m), fam = famillesOuvertes(m);
  const ligne = k => {
    const r = REGLES_DU_COACH[k], nom = esc(COACHS[k].nom), dit = esc(maj(r.dit)), ok = ouvertes.includes(k);
    return `<button type="button" class="ct-ligne" data-a="voir-voie" data-v="${k}" aria-pressed="${k === voie}"${k === voie ? ' data-ici' : ''}
      aria-label="${nom}, ${dit}, ${pluriel(r.jetons, 'jeton')}, ${ok ? 'ouverte' : pluriel(prix, 'médaille')}"><b>${nom}</b><span>${dit}</span><span>+${r.jetons}</span>${ok ? '<span class="rn-vert">Ouverte</span>' : `<span>${prix}</span>`}</button>`;
  };
  const familles = Object.entries(FAMILLES_POINTUES).map(([k, f]) => `<div><b>${esc(f.nom)}</b>${fam.includes(k) ? '<small class="rn-vert">Ouverte</small>' : `<small>${esc(maj(f.dit))}</small>`}</div>`);
  return titreDuClub('Les philosophies', `${ouvertes.length} sur ${VOIES.length} ouvertes`) +
    `<div class="ct-ligne"><span>Philosophie</span><span>Ce qui paie en saison</span><span>Jetons</span><span>Prix</span></div>${VOIES.map(ligne).join('')}
    <h3>Cartes pointues</h3><div class="ct-familles">${familles.join('')}</div>`;
}
function tirageDuClub(C, choisi) {
  const { actuel, apres, voie, achat, exemples } = C, nom = esc(COACHS[voie].nom);
  const effet = x => `${esc(COACHS[x.cle].nom)} · ×${virgule(x.maitrise)}<br>${esc(PIECES[PIECE_DU_COACH[x.cle]].nom)}`;
  const carte = x => `<div class="ct-carte" data-coach="${esc(x.id)}"><span class="rn-c">${carteDuCoachHtml(x, true)}</span><div><b>${esc(x.n)}</b><small>${clubDuCoach(x)}<br>${effet(x)}</small></div></div>`;
  if (!actuel) {
    const exemple = exemples?.[voie]?.exemple;
    return titreDuClub(`Exemple · ${nom}`, 'Tirage au départ') + (exemple ? carte(exemple) : exemples === false
      ? `<p>Les cartes des entraîneurs n’ont pas chargé.</p>${bt('Réessayer', 'revoir-coachs')}` : '<p>On charge les entraîneurs…</p>');
  }
  const titre = titreDuClub(achat.apres ? `Ton tirage si tu ouvres ${nom}` : 'Ton tirage actuel', `${pluriel(apres.length, 'entraîneur')} au choix`);
  const contient = (liste, x) => liste.some(c => c.id === x.id);
  const sortent = actuel.filter(x => !contient(apres, x)), entrent = apres.filter(x => !contient(actuel, x));
  const reste = x => `<span data-coach="${esc(x.id)}"><b>${esc(x.n)}</b> · ${clubDuCoach(x)} reste ${x.id === choisi ? 'sélectionné' : 'au choix'}.</span>`;
  const duo = (mot, cartes, cls = '') => `<section><h3 class="${cls}">${mot}</h3>${cartes.map(carte).join('')}</section>`;
  const changement = achat.apres ? duo(sortent.length > 1 ? 'Sortent du tirage' : 'Sort du tirage', sortent)
    + duo(entrent.length > 1 ? 'Entrent au tirage' : 'Entre au tirage', entrent, 'rn-vert') : apres.map(carte).join('');
  const gardes = achat.apres ? apres.filter(x => contient(actuel, x)).map(reste).join(' ') : '';
  const retenu = apres.find(x => x.id === choisi) || apres[0];
  const retour = !retenu || (achat.apres && retenu.id === choisi) ? '' : `Au retour, <b>${esc(retenu.n)}</b> sera sélectionné.`;
  return `${titre}<div class="ct-duo">${changement}</div><p>${gardes} ${retour}</p>`;
}
function varieteDuClub(C, V, pages) {
  const { voie, meta: m, achat, exemples } = C, a = COACHS[voie], nom = esc(a.nom), x = exemples?.[voie];
  const piece = PIECE_DU_COACH[voie], p = PIECES[piece], coach = C.apres ? C.apres.find(c => c.cle === voie) : x?.exemple;
  const priorite = achat.apres ? 'La dernière philosophie ouverte aura une place au prochain départ.'
    : COACHS[m.nouvelle] ? `<b>${esc(COACHS[m.nouvelle].nom)}</b> a une place au prochain départ.` : '';
  const solde = achat.apres ? ecartsDuClub(compteDuClub(achat.ok ? 'Tes médailles après l’achat' : 'Médailles manquantes', achat.ok ? `${m.ecussons} → <span class="rn-or">${achat.apres.ecussons}</span>` : achat.manque)) : '';
  const fiche = `<div class="ct-piece"><div class="ct-carte">${carteP(piece)}<div><h3>${esc(p.nom)}</h3><p>Compte ${esc(p.qui)}.</p><p>Marches à <b>${p.seuils.join(' · ')}</b>.</p></div></div>
    <div><h3>${nom}${x ? ` · ${pluriel(x.n, 'carte')}` : ''}</h3><p>${esc(a.mot)}${coach ? `<br>${esc(coach.n)} : ${esc(motDuRang(voie, coach.rang))}.` : ''} La maîtrise s’applique seulement à cette pièce.</p></div></div>`;
  const info = `${tirageDuClub(C, V.loto?.[V.coach]?.id)}${solde}${fiche}<p>Prime en saison régulière seulement, jusqu’à ${RUN.PRIME_DU_QUART} jetons par quart.</p>`;
  const droite = boite(`tirage-${voie}-${!!achat.apres}`, `<div aria-live="polite">${info}${priorite ? `<p>${priorite}</p>` : ''}</div>`);
  const prix = etroit(V) || !achat.apres ? achat.prix : pluriel(achat.prix, 'médaille');
  const action = achat.apres ? bt(achat.manque ? `Il te manque ${achat.manque}` : `Ouvrir ${nom} · ${prix}`, 'ouvrir-voie', { cls: 'gold', v: voie, off: !achat.ok })
    : C.retour === 'fin' ? bt('Une run neuve', 'run-neuve', { cls: 'go' }) : '';
  return comparerAuClub(V, pages, boite('philosophies', philosophiesDuClub(m, voie)), droite, bas(bt('Retour', 'fermer-club'), action), ' ct-variete');
}
/* Ton club : la palette à l'essai teint tous les écussons, sauf celui qu'on porte dans le comparatif. */
const teintes = p => `<i aria-hidden="true" style="--a:${p.nuance[0]};--b:${p.nuance[1]}"></i>`;
function tenueDuClub(C, V, pages) {
  const [{ objets: clubs }, { objets: couleurs }] = rayonsDuClub(C.meta, C.tenue);
  const c = clubs.find(x => x.choisi), p = couleurs.find(x => x.choisi), porte = clubs.find(x => x.porte), teinte = couleurs.find(x => x.porte);
  const n = V.hauteur === 'haut' ? 13 : V.hauteur === 'court' ? 4 : 8, debut = C.debutCouleurs ?? Math.floor(couleurs.indexOf(p) / n) * n;
  const ici = couleurs.slice(debut, debut + n), fin = debut + ici.length, pc = large(V), duo = !c.porte && !p.porte, change = !c.porte || !p.porte;
  const ligne = x => {
    const etat = x.porte ? x.nuance ? 'Portées' : 'Porté' : x.acquis ? 'À toi' : `${x.verrou ? `${esc(x.verrou)} · ` : ''}${x.prix}`;
    const focus = C.rayon === (x.nuance ? 'palette' : 'club') && x.choisi;
    return `<button type="button" data-a="${x.nuance ? 'essayer-couleurs' : 'voir-objet'}" data-v="${x.cle}" aria-pressed="${x.choisi}"${focus ? ' data-ici' : ''}
      aria-label="${esc(x.nom)}, ${etat}${x.acquis ? '' : ' médailles'}">${x.nuance ? teintes(x) : x.apercu}<b>${esc(x.nom)}</b><small${x.acquis ? ' class="rn-vert"' : ''}>${etat}</small></button>`;
  };
  const compte = objets => `${objets.filter(x => x.acquis).length} sur ${objets.length} à toi`;
  const choix = pc ? '' : segment('rayon', C.rayon, [['club', 'Écussons'], ['palette', 'Couleurs']]);
  const titre = (mot, objets) => pc ? titreDuClub(mot, compte(objets)) : `<small>${compte(objets)}</small>`;
  const grille = boite('ecussons', titre('Écussons', clubs) + `<div class="tc-grille">${clubs.map(ligne).join('')}</div>`);
  const feuille = (i, mot) => `<button type="button" data-a="page-couleurs" data-v="${i}"${C.rayon === 'palette' && !ici.includes(p) && i === (fin < couleurs.length ? fin : debut - n) ? ' data-ici' : ''}>${mot}</button>`;
  const suite = `<div class="tc-pages">${debut ? feuille(debut - n, 'Précédentes') : ''}<span>${debut + 1} à ${fin} sur ${couleurs.length}</span>${fin < couleurs.length ? feuille(fin, 'Suivantes') : ''}</div>`;
  const liste = boite(`nuances-${debut}`, titre('Couleurs', couleurs) + `<div class="tc-nuances">${ici.map(ligne).join('')}</div>` + suite);
  const rayon = pc ? grille + liste : `<div class="tc-rayon">${choix}${C.rayon === 'club' ? grille : liste}</div>`;
  const face = (nom, x, y, dessin) => `<div><span>${nom}</span>${dessin}<b>${esc(x.nom)}</b><span>${esc(y.nom)}</span>${teintes(y)}</div>`;
  const faces = `<div class="tc-faces">${face('Maintenant', porte, teinte, porte.original)}${change ? face('À l’essai', c, p, c.apercu) : ''}</div>`;
  const total = projeterTenue(C.meta, { club: c.cle, palette: p.cle });
  const detail = (x, mot) => x.porte ? '' : compteDuClub(etroit(V) || V.hauteur === 'court' ? maj(mot) : `${esc(x.nom)} · ${mot}`, x.verrou ? `${esc(x.verrou)} · ${x.prix}` : x.prix || 'À toi');
  const solde = total.manque ? compteDuClub('Médailles manquantes', total.manque) : total.prix && !total.verrou ? compteDuClub('Tes médailles après l’achat', `${C.meta.ecussons} → ${total.apres.ecussons}`) : '';
  const note = duo && total.ok && pc && V.hauteur === 'haut' ? 'Si tu prends seulement l’écusson, les couleurs restent à l’essai.' : '';
  const comparaison = `<div aria-live="polite">${C.stockage ? '<p class="rn-or">Sauvegarde impossible. Libère de l’espace et réessaie.</p>' : ''}${titreDuClub('Ton club', 'Dans tous les modes')}${faces}${duo ? '<h3>Les deux ensemble</h3>' : ''}
    ${ecartsDuClub(detail(c, 'nom et écusson'), detail(p, 'couleurs'), solde)}${note ? `<p>${note}</p>` : ''}</div>`;
  const bouton = (club, palette, mot, principal) => {
    const r = club && palette ? total : projeterTenue(C.meta, club ? { club } : { palette });
    const sujet = club && palette ? 'Les deux' : club ? 'L’écusson' : 'Les couleurs';
    const refus = r.verrou || (r.manque ? `Manque ${r.manque}` : '');
    const texte = refus ? `${sujet} · ${r.verrou && !pc ? 'Rang requis' : refus}` : r.prix ? `${mot} · ${r.prix}` : `Porter ${sujet.toLowerCase()}`;
    return bt(texte, 'prendre-objet', { v: `${club}:${palette}`, cls: principal ? 'gold' : '', off: !r.ok, dit: r.verrou ? `${sujet} : rang ${r.verrou} requis` : '' });
  };
  const actions = bas(bt('Retour', 'fermer-club'), c.porte ? '' : bouton(c.cle, '', duo ? 'Écusson seul' : 'Acheter l’écusson', !duo),
    p.porte ? '' : bouton('', p.cle, duo ? 'Couleurs seules' : 'Acheter les couleurs', !duo), duo ? bouton(c.cle, p.cle, 'Acheter les deux', true) : '');
  return comparerAuClub(V, pages, rayon, boite(`tenue-${c.cle}-${p.cle}-${porte.cle}-${teinte.cle}`, comparaison), actions, ' tc-tenue');
}
/* Les filtres précèdent la pagination et gardent l'ordre du cartable. */
const nomAlbum = s => (s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
export function listeDeLAlbum(A, sansJoueur = false) {
  const f = A.filtres || {}, nom = nomAlbum(f.nom);
  if (A.seg === 'coachs') return A.coachs.filter(x => nomAlbum(x.n).includes(nom));
  return A.cartes.filter(x => {
    if ((A.seg === 'gravees' && !x.legendes.length) || (f.club && x.club !== f.club) || (f.ed && x.ed !== f.ed)) return false;
    if (sansJoueur || (!nom && !f.position)) return true;
    const p = A.joueurs.get(x.k);
    return p && nomAlbum(p.n).includes(nom) && (!f.position || positionLabel(p).split('/').includes(f.position));
  });
}
function filtresAlbum(A) {
  const f = A.filtres, choix = (k, titre, valeurs, mot = v => v) => `<select aria-label="${titre}" data-filtre="${k}"><option value="">${titre}</option>${valeurs.map(v => `<option value="${esc(v)}"${f[k] === v ? ' selected' : ''}>${esc(mot(v))}</option>`).join('')}</select>`;
  const clubs = [...new Set(A.cartes.map(x => x.club))].sort();
  return `<div class="ab-filtres"><input type="search" aria-label="Nom" data-filtre="nom" placeholder="Chercher un nom" value="${esc(f.nom)}">${A.seg === 'coachs' ? '' : choix('club', 'Tous les clubs', clubs) + choix('position', 'Position', ['C', 'AG', 'AD', 'DG', 'DD', 'G']) + choix('ed', 'Édition', EDITIONS, v => NOM_VARIANTE[v])}</div>`;
}
function pageAlbum(C, V, menu) {
  const A = C.album, liste = listeDeLAlbum(A), parPage = tuilesDe(V), pages = Math.max(1, Math.ceil(liste.length / parPage)), page = Math.min(A.page, pages - 1);
  const ici = liste.slice(page * parPage, (page + 1) * parPage), id = x => x.k || x.id, vue = ici.find(x => id(x) === A.vue) || ici[0];
  const carte = (x, p = A.joueurs.get(x.k)) => x.k ? (p ? `<span class="rn-c rn-cj" style="${varsEquipe(p)}">${cartonDe(p, { rar: x.ed })}</span>` : '<span class="rn-c rn-vide"></span>') : `<span class="rn-c">${carteDuCoachHtml(x)}</span>`;
  const tuile = x => `<button type="button" class="${x === vue ? 'rn-on' : ''}" aria-pressed="${x === vue}" data-a="voir-carte" data-v="${esc(id(x))}" aria-label="${esc(x.k ? A.joueurs.get(x.k)?.n || x.k : x.n)}">${carte(x)}${x.k && x.legendes.length ? `<span class="rn-tag">${x.legendes.length} 🏵</span>` : ''}</button>`;
  const max = marcheDeLAmelioration(C.meta, 'verrou'), verrous = verrousDe(C.meta);
  const verrou = k => (!max ? '' : `<div class="rn-pied">${bt(verrous.includes(k) ? 'Déverrouiller' : verrous.length >= max ? `${max} de ${max} verrouillées` : 'Verrouiller', 'verrou', { v: k, petit: `${verrous.length} de ${max} verrous`, off: !verrous.includes(k) && verrous.length >= max })}</div>`);
  const gravures = l => l.slice().reverse().map(g => `${LEGENDES[g.type].ico} <b>${esc(LEGENDES[g.type].nom)}</b> · ${esc(LEGENDES[g.type].recit(g))}`).join('<br>');
  const detail = x => {
    const nom = x.k ? A.joueurs.get(x.k)?.n || '…' : x.n, club = clubMot({ t: x.club || x.tag, s: x.saison });
    const quantite = x.k ? esc(NOM_VARIANTE[x.ed]) + (x.n > 1 ? ` · ${x.n} copies` : '') : pluriel(x.r || 1, 'run');
    const texte = !x.k ? `${COACHS[x.cle].ico} <b>${esc(COACHS[x.cle].nom)}</b> · ${esc(motDuRang(x.cle, x.rang))}` : x.legendes.length ? gravures(x.legendes) : '<span class="rn-gris">Rien de gravé encore : quatre buts ou un jeu blanc de 30 arrêts dans un gros match, 50 buts dans la saison s\'y graveront.</span>';
    return `<div class="rn-entete"><b class="rn-h">${esc(nom)}</b><span class="rn-puce rn-o">${quantite}</span></div><div class="rn-t rn-gris">${esc(club)}${x.fiche ? ` · ${esc(x.fiche)}` : ''}</div>${x.k ? verrou(x.k) : ''}<div class="rn-t rn-pied">${texte}</div>`;
  };
  const segs = [['joueurs', `Joueurs · ${A.cartes.length}`], ['gravees', `Gravées · ${A.cartes.filter(x => x.legendes.length).length}`], ['coachs', `Entraîneurs · ${A.coachs.length}`]];
  const vide = A.seg === 'gravees' ? 'Aucune carte gravée encore. Quatre buts ou un jeu blanc de 30 arrêts dans un gros match, 50 buts dans la saison se gravent sur la carte du joueur.' : A.seg === 'coachs' ? 'Aucun entraîneur encore : celui d\'une run entre ici.' : 'Ton album est vide. Un joueur de ton effectif y entre, à la fin de la run.';
  const grille = ici.length ? `<div class="rn-grille rn-album" style="--n:${DE_FRONT[V.largeur] || 3}">${ici.map(tuile).join('')}</div>`
    : rien(A.requete ? 'Recherche en cours…' : Object.values(A.filtres).some(Boolean) ? 'Aucun résultat avec ces filtres.' : vide);
  const cartes = boite('album', pile(`<div class="rn-gris">${pluriel(A.cartes.length, 'carte')} · ${A.clubs} ${A.clubs > 1 ? 'clubs-saisons' : 'club-saison'} · ${pluriel(A.galons, 'galon')}</div>`,
    segment('album-seg', A.seg, segs), filtresAlbum(A), grille));
  const fiche = vue ? boite(`carte-${id(vue)}`, `<section class="ab-fiche">${carte(vue)}${detail(vue)}</section>`) : '';
  const ouverte = etroit(V) && vue && A.detail;
  const pied = ouverte ? bas(bt('Retour à l’Album', 'fermer-album')) : bas(bt('Retour', 'fermer-club'), bt('‹', 'album-page', { v: '-1', off: page <= 0, dit: 'Page précédente' }),
    bt(`${page + 1} / ${pages} ›`, 'album-page', { v: '1', cls: 'go', off: page >= pages - 1, dit: `Page suivante, tu es à la ${page + 1} sur ${pages}` }));
  return milieu(menu + (etroit(V) ? ouverte ? fiche : cartes : cote(cartes, fiche)), 'rn-tables ab-album') + pied;
}
/* Palmarès : le solde du jour reste en tête. Le prestige, lui, compte toutes les médailles gagnées. */
const entier = n => Number(n || 0).toLocaleString('fr-CA');
function carriereDuClub(m) {
  const M = m.meilleur, titre = M?.coupe ? 'La Coupe' : M?.ronde ? `${pluriel(M.ronde, 'ronde')} gagnée${M.ronde > 1 ? 's' : ''}` : '';
  const record = M ? [titre, M.pts != null && `${M.pts} pts`].filter(Boolean).join(' · ') : m.coupes ? 'La Coupe' : m.runs ? 'Non consignée' : 'Aucune run finie';
  const solde = [m.solde?.rendu ? `${pluriel(m.solde.rendu, 'médaille')} remboursée${m.solde.rendu > 1 ? 's' : ''}` : '',
    m.arret ? `${pluriel(m.arret.verse || 0, 'médaille')} à l’arrêt` : ''].filter(Boolean);
  return `<dl class="pa-record">${compteDuClub('Runs', entier(m.runs))}${compteDuClub('Coupes', entier(m.coupes))}${compteDuClub('Meilleure run', esc(record))}${compteDuClub('Médailles à vie', entier(ecussonsAVie(m)))}</dl>${solde.length ? `<p>Ancien Rogue : ${esc(solde.join(', '))}.</p>` : ''}`;
}
function ficheDuRang(m, p, i, rang) {
  const achats = rayonsDuClub(m).flatMap(r => r.objets.filter(o => o.rang === i));
  const objet = o => `<div class="pa-article">${o.nuance ? teintes(o) : o.apercu}<div><b>${esc(o.nom)}</b><small>${o.nuance ? 'Couleurs' : 'Nom et écusson'}</small></div><b>${o.acquis ? 'À toi' : pluriel(o.prix, 'médaille')}</b></div>`;
  const exploits = p.exploits.map(x => compteDuClub(maj(x), 'À faire'));
  if (p.exploit && !p.exploits.includes(p.exploit)) exploits.push(compteDuClub(maj(p.exploit), 'Fait'));
  const bilan = ecartsDuClub(...exploits,
    compteDuClub('Médailles à vie', `${entier(ecussonsAVie(m))}${p.min ? ` sur ${entier(p.min)}` : ''}`));
  const etat = i === rang ? 'Ton rang' : p.acquis ? 'Acquis' : i === rang + 1 ? 'Prochain rang' : 'À atteindre';
  const reste = p.manque ? `<p class="pa-suite">Gagner encore ${pluriel(p.manque, 'médaille')}.</p>` : '';
  return `${titreDuClub(esc(p.nom), etat)}<p>${esc(p.texte)}</p>${bilan}${reste}
    <p>Dépenser tes médailles ne ralentit pas ta progression.</p><h3>${i ? 'En vente à ce rang' : 'Dès le départ'}</h3>${achats.map(objet).join('')}<p>Tu peux les essayer dans Ton club.</p>`;
}
function ficheDuCran(e, etat) {
  const n = e.n, exemple = ecussonsDesSeries(1, false), coupe = k => k ? `la Coupe au cran ${k}` : 'ta première Coupe';
  const suite = etat === 'Fermé' ? `Gagne ${coupe(n - 1)} pour ouvrir le cran ${n}.` : n < EXIGENCES.length
    ? etat === 'Gagné' ? `Le cran ${n + 1} est ouvert.` : `Gagne ${coupe(n)} pour ouvrir le cran ${n + 1}.`
    : etat === 'Gagné' ? 'Tu as gagné la Coupe au dernier cran.' : 'Gagne la Coupe au dernier cran.';
  return `${titreDuClub(`Cran ${n}`, etat)}<p>${n ? esc(EXIGENCES[n - 1].nom) : 'Les règles de départ'}</p>
    ${ecartsDuClub(compteDuClub('Objectif du proprio · points de plus par quart', e.cible), compteDuClub('Éditions des adversaires', e.etapes ? `+${pluriel(e.etapes, 'étape')}` : 'Inchangées'), compteDuClub('Médailles des quarts et des séries', primeDuCran(e)))}
    <p class="pa-suite">${suite}</p><h3>Pour ${exemple} médailles gagnées</h3>${ecartsDuClub(compteDuClub('Sans exigence', exemple), n ? compteDuClub(`Au cran ${n}`, Math.round(exemple * e.medailles)) : '')}
    <p>Les jetons qui restent en caisse sont convertis après la prime.</p><p>Tu choisis ton cran au départ de la run.</p>`;
}
function palmaresDuClub(C, V, pages) {
  const m = C.meta, rangs = rangsDePrestige(m), ouverts = cranOuvert(m);
  const vue = C.palmares || `rang:${Math.min(C.rang + 1, rangs.length - 1)}`, [type, cle] = vue.split(':'), i = Number(cle);
  const statut = (p, n) => n === C.rang ? 'Ton rang' : p.acquis ? 'Acquis' : p.manque ? `Il manque ${entier(p.manque)}` : 'Exploit à faire';
  const lignes = rangs.map((p, n) => [`rang:${n}`, [p.nom, entier(p.min), p.exploit ? maj(p.exploit) : '—', statut(p, n)]]);
  const prestige = titreDuClub('Prestige') + tableauDuClub('pa-rang', 'voir-palmares', vue, ['Rang', 'Médailles à vie', 'Exploit', 'État'], lignes);
  const exigences = tableauDesCrans(vue, ouverts, m.exigence);
  const fiche = type === 'rang' ? ficheDuRang(m, rangs[i], i, C.rang) : ficheDuCran(crans[i], !i && m.coupes ? 'Gagné' : etatDuCran(i, ouverts, m.exigence));
  return comparerAuClub(V, pages, boite('palmares', carriereDuClub(m) + prestige + exigences), boite(vue, `<div aria-live="polite">${fiche}</div>`), bas(bt('Retour', 'fermer-club')), ' ct-palmares');
}
/*
 * LE SOLDE DE L'ANCIEN ROGUE, une fois (`s` : { avant, rendu, familles, voies, arret, apres }) : ce que l'arrêt de la vieille
 * run a versé, chaque famille de déblocages remboursée, les philosophies gardées ; « tu avais, tu as ». D'un trait.
 */
export function sceneSolde(s) {
  const lignes = [
    ...(s.arret ? [rangee(`${s.arret.runs} run${s.arret.runs > 1 ? 's arrêtées' : ' arrêtée'}`, `+${s.arret.verse}`, { petit: 'Ses séries payées' })] : []),
    ...s.familles.map(f => rangee(`${esc(f.nom)}${f.n > 1 ? ` ×${f.n}` : ''}`, `+${f.prix}`, { cls: 'rn-serre' })),
    ...(s.voies.length ? [rangee(s.voies.length > 1 ? 'Philosophies gardées' : 'Philosophie gardée', 'À toi', { petit: s.voies.map(v => esc(COACHS[v].nom)).join(', ') })] : []),
  ];
  return `${entete('Le solde', 'Une fois')}${trait('solde', `${conclusion('L\'ancien Rogue est parti', `Tes médailles achetaient de la force. Elles ouvrent maintenant de la variété : ce que tu avais acheté t'est rendu, à son prix. Tu en avais ${Math.max(0, s.avant - (s.arret ? s.arret.verse : 0))}, <b class="rn-or">tu en as ${s.apres}</b>.`)}
  ${partie('Rendu', `+${s.rendu + (s.arret ? s.arret.verse : 0)}`, lignes.join(''))}`)}
  ${bas(bt('Au Club', 'solde-club'), bt('Continuer', 'solde-depart', { cls: 'go' }))}`;
}
