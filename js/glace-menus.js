/*
 * SUR GLACE, LES MENUS DANS L'ARÉNA (JP, 29 déc. 2026, sur maquettes : « A : dans l'aréna » ; docs/refonte-v45-sur-glace-menus.md). Le
 * menu est posé sur la vraie glace, déjà peinte aux couleurs du club choisi. Ici, le HTML de chaque écran, à partir de ce qu'on lui donne ;
 * l'état, les gestes et l'aréna derrière restent à js/sur-glace.js. Chaque bouton porte `data-sg`, ce qui se tourne porte `data-gd`.
 */
import { avecArticle, cap, esc, ord, pluriel } from './util.js';
import { cadre, eq, page } from './cadre.js';
import { SAISON, SERIES, classement, formatDesSeries, gagner, matchsDe, prochain } from './glace-saison.js';
import { compteARegler } from './glace-rivaux.js';
import { efficacite, meneurs, motDuChaud, motDuManque, trophees } from './glace-stats.js';

/* Le cadre des menus (js/cadre.js), à l'écoute de `data-sg` ; la fenêtre sur l'aréna tient la place de l'image. */
export const C = cadre('sg', { tourne: true });
const ARENE = '<div class="cd-image" aria-hidden="true"></div>', lien = (g, mot) => [g, null, mot];

/* L'ACCUEIL : un match, une saison, l'entraînement ; un match gardé passe devant. `band` : les couleurs du club choisi. */
export function ecranDuMenu({ affiche, band, garde, saison, lecons }) {
  const entrees = [
    ...(garde ? [['reprendre', 'Reprendre', garde]] : []),
    ['clubs', 'Un match', affiche], ['saison', 'Une saison', saison], ['entrainement', 'L\'entraînement', lecons],
  ];
  return page(ARENE, `<nav class="sg-entrees" aria-label="Sur glace">${entrees.map(([sg, mot, dit], i) => `<button type="button" class="sg-entree${i ? '' : ' sg-devant'}" data-sg="${sg}" data-focus="${sg}"${i ? '' : ` data-focus-premier style="${eq(band)}"`}><b>${mot}</b><small>${esc(dit)}</small></button>`).join('')}</nav>${C.rangee([lien('commandes', 'Commandes'), lien('image', 'Caméra et image')], 'L\'appareil')}`);
}
/* LES DEUX CLUBS, sur le cadre commun : ses flèches changent de club et de saison sur place (JP, 30 déc. 2026 : *plus tough choisir équipe avec nouveau menu*). */
export const ecranDesClubs = cotes => page(ARENE, C.clubs(cotes, saisons) + C.rangee([lien('trios', 'Tes trios'), lien('regles', 'Réglages')], 'Avant le match'));
let saisons = [];
export const poserLesSaisons = L => { saisons = L; };
/* LE CHOIX D'UN CLUB : la saison, tous ses clubs, le dé et ce qu'il garde. un toucher le prend et revient. `clubs` : [{ code, nom, ov, ecu, ici }]. */
export function ecranDuChoix({ k, qui, saison, clubs, verrous, memeAnnee, series }) {
  const tenu = (sg, v, mot, oui) => `<button type="button" class="sg-verrou${oui ? ' sg-clos' : ''}" data-sg="${sg}" data-cote="${k}" data-v="${v}" data-focus="${sg}-${v}" aria-pressed="${oui}">${mot}</button>`;
  return `${C.epoque(k, qui, saison, saisons)}${C.grille(k, clubs, `Les clubs de ${saison}`)}
    ${series ? `<div class="sg-hasard"><span id="sg-longueur">Les séries</span><div class="sg-verrous" role="group" aria-labelledby="sg-longueur">${Object.entries(SERIES).map(([v, [mot, dit]]) => tenu('longueur', v, `${mot}<small>${dit}</small>`, v === series)).join('')}</div><span>${motDuFormat(formatDesSeries(saison, series))}</span></div>` : `<div class="sg-hasard"><span id="sg-garde">Le hasard garde</span><div class="sg-verrous" role="group" aria-labelledby="sg-garde">${verrous.map(([v, mot, oui]) => tenu('verrou', v, mot, oui)).join('')}${tenu('meme-annee', '', 'Même année', memeAnnee)}</div></div>`}`;
}

/* ---------- la saison ---------- */
/* « 16 clubs, quatre tours : 4 de 7. » */
function motDuFormat({ clubs, exempts, gagner: g }) {
  const de = n => `${n} de ${2 * n - 1}`;
  return `${clubs} clubs, ${['', '', 'deux', 'trois', 'quatre'][g.length]} tours : ${g.every(n => n === g[0]) ? de(g[0]) : `le premier ${de(g[0])}, puis ${de(g[1])}`}${exempts ? `. Les ${exempts} premiers sautent le premier tour` : ''}.`;
}
const RONDES = ['finale', 'demi-finale', 'quart de finale', 'premier tour'];   // par ce qu'il reste de rondes après
const rondeDe = S => RONDES[S.format.gagner.length - S.series.ronde];
/* « 12-5-3 » : les victoires, les défaites, les défaites après la troisième. */
const fiche = f => `${f.v}-${f.d}-${f.dp}`;
/* Où en est une saison, en une ligne, pour l'accueil. */
export function motDeLaSaison(S) {
  if (!S) return `${SAISON.matchs} matchs, puis les séries`;
  const rang = classement(S).find(l => l.code === S.toi).rang;
  if (S.fin) return S.fin.coupe === S.toi ? 'Tu as gagné la Coupe' : 'Terminée, la prochaine t\'attend';
  if (S.series) return `En séries, ${rondeDe(S)}`;
  return `Match ${S.tiens.length + 1} de ${SAISON.matchs}${S.tiens.length ? `, ${ord(rang)} au classement` : ''}`;
}
/*
 * CE QUI SE JOUE CE SOIR, une phrase tirée de ta saison : la ligne des séries, le dernier match contre eux, ta série en cours, le meneur.
 * La plus grosse d'abord, jamais inventée. `nu(code)` : « Bruins ».
 */
function enjeu(S, nu) {
  const p = prochain(S), L = classement(S), moi = L.find(l => l.code === S.toi), eux = L.find(l => l.code === p.contre), reste = SAISON.matchs - S.tiens.length, places = S.format.clubs;
  if (p.ronde) {
    const { duel } = p, haut = duel.haut === S.toi, a = haut ? duel.vh : duel.vb, b = haut ? duel.vb : duel.vh, finale = S.series.ronde === S.format.gagner.length, au = gagner(S), bout = finale ? 'la Coupe est à toi' : 'tu passes au tour suivant';
    if (a === b && a === au - 1) return `${a} à ${a}. Celui qui gagne ce soir ${finale ? 'soulève la Coupe' : 'passe'}.`;
    if (a === b && a) return `Égalité, ${a} à ${a}. Il en faut ${au}.`;
    if (a > b) return `Tu mènes ${a} à ${b}. ${a === au - 1 ? `Gagne, et ${bout}` : `Il en faut ${au}`}.`;
    if (b > a) return `Ils mènent ${b} à ${a}. ${b === au - 1 ? 'Perds, et c\'est fini' : `Il en faut ${au}`}.`;
    return `Le premier à ${au} victoires. ${haut ? 'Tu as fini devant eux.' : 'Ils ont fini devant toi.'}`;
  }
  const dernier = S.tiens.filter(t => t.contre === p.contre).at(-1), ligne = L[places - 1], poursuit = L[places];
  let suite = 0; while (suite < S.tiens.length && (S.tiens.at(-1 - suite).bp > S.tiens.at(-1 - suite).bc) === (S.tiens.at(-1).bp > S.tiens.at(-1).bc)) suite++;
  const gagne = suite && S.tiens.at(-1).bp > S.tiens.at(-1).bc;
  if (reste <= 5 && moi.rang > places) { const e = ligne.pts - moi.pts; return e > 2 * reste ? 'Les séries sont hors de portée. Il reste l\'honneur.' : `${e ? `Tu es à ${pluriel(e, 'point')} des séries` : 'Tu es à égalité pour la dernière place des séries'}, ${reste > 1 ? `avec ${reste} matchs à jouer` : 'et c\'est ton dernier match'}.`; }
  if (reste <= 5 && moi.rang === places && poursuit) return `Tu tiens la dernière place des séries, ${moi.pts > poursuit.pts ? `${pluriel(moi.pts - poursuit.pts, 'point')} devant` : 'à égalité avec'} ${avecArticle('le', nu(poursuit.code))}.`;
  const compte = compteARegler(S, p.contre);
  if (compte) return compte.dit;
  if (dernier && dernier.bc > dernier.bp) return `Ils t'ont battu ${dernier.bc} à ${dernier.bp} la dernière fois.`;
  const chaud = motDuChaud(S);
  if (chaud) return chaud;
  if (suite >= 3) return gagne ? `Tu as gagné tes ${suite} derniers matchs.` : `Tu as perdu tes ${suite} derniers matchs.`;
  if (S.tiens.length > 2 && eux.rang === 1) return `Ils sont en tête, avec ${pluriel(eux.pts, 'point')}.`;
  if (dernier) return `Tu les as battus ${dernier.bp} à ${dernier.bc} la dernière fois.`;
  if (!S.tiens.length) return `Les ${places} premiers sur ${S.clubs.length} iront en séries.`;
  return `Ils sont ${ord(eux.rang)}, toi ${ord(moi.rang)}.`;
}
/* Tes vingt soirs en barres : gagné, perdu, perdu après la troisième, ce soir, à venir ; le match dehors est plus haut. */
function bandeDesSoirs(S) {
  const barre = i => {
    const t = S.tiens[i], c = t ? (t.bp > t.bc ? 'gagne' : t.dp ? 'point' : 'perdu') : i === S.tiens.length && !S.series ? 'ce-soir' : 'venir';
    return `<i class="sg-soir-${c}${i + 1 === SAISON.dehors ? ' sg-soir-dehors' : ''}"></i>`;
  };
  const moi = S.fiches[S.toi];
  return `<div class="sg-soirs" role="img" aria-label="Ta fiche : ${fiche(moi)}">${Array.from({ length: SAISON.matchs }, (_, i) => barre(i)).join('')}</div>`;
}
const rangee = (S, l, nom) => `<li class="${l.code === S.toi ? 'sg-toi' : ''}${l.rang === S.format.clubs ? ' sg-ligne-series' : ''}"><span>${l.rang}</span><b>${esc(nom(l.code))}</b><small>${fiche(l)}</small><strong>${l.pts}</strong></li>`;
/* Le classement en court : la tête, puis toi et tes voisins ; au complet, tout le monde. */
function tableauDuClassement(S, nom, entier = false) {
  const L = classement(S), i = L.findIndex(l => l.code === S.toi), d = Math.max(1, Math.min(L.length - 3, i - 1));
  return `<ol class="sg-classement" aria-label="Le classement">${(entier ? L : i < 4 ? L.slice(0, 4) : [L[0], ...L.slice(d, d + 3)]).map(l => rangee(S, l, nom)).join('')}</ol>`;
}
const duel = (S, x, nom) => `<li class="${[x.haut, x.bas].includes(S.toi) ? 'sg-toi' : ''}"><b>${esc(nom(x.haut))}</b><strong>${x.vh}</strong><span aria-hidden="true">–</span><strong>${x.vb}</strong><b>${esc(nom(x.bas))}</b></li>`;
const tableauDesSeries = (S, nom) => `<ol class="sg-duels" aria-label="Les séries">${[...S.series.duels].sort((a, b) => [b.haut, b.bas].includes(S.toi) - [a.haut, a.bas].includes(S.toi)).map(x => duel(S, x, nom)).join('')}</ol>`;
/* TES MENEURS : chaque joueur, ses matchs, buts, passes et points ; les gardiens dessous. En séries, les séries d'abord. */
function tableauDesMeneurs(S) {
  const th = L => L.map(([c, mot]) => `<th><abbr title="${mot}">${c}</abbr></th>`).join(''), td = L => L.map(v => `<td>${v}</td>`).join('');
  const un = (quand, titre) => {
    const { patineurs, gardiens } = meneurs(S, quand);
    if (!patineurs.length) return '';
    return `<table class="sg-joueurs sg-meneurs"><thead><tr><th>${titre}</th>${th([['MJ', 'Matchs joués'], ['B', 'Buts'], ['A', 'Passes'], ['PTS', 'Points']])}</tr></thead>
      <tbody>${patineurs.map(({ n, l: [m, b, a] }) => `<tr><td>${esc(n)}</td>${td([m, b, a, b + a])}</tr>`).join('')}</tbody>
      <thead><tr><th>Devant le filet</th>${th([['MJ', 'Matchs joués'], ['BL', 'Blanchissages'], ['BC', 'Buts contre'], ['ARR', 'Part des tirs arrêtés']])}</tr></thead>
      <tbody>${gardiens.map(({ n, l }) => `<tr><td>${esc(n)}</td>${td([l[0], l[3], l[2], efficacite(l)])}</tr>`).join('')}</tbody></table>`;
  }, manque = motDuManque(S);
  return `${manque ? `<p class="sg-dit">${manque}</p>` : ''}${un('series', 'En séries')}${un('saison', 'En saison')}`;
}
/* Une vue ouverte (le classement au complet, tes meneurs) prend la place de la phrase et des soirs, ses boutons au-dessus : la refermer ne demande pas de défiler. */
const saisonEnPage = (vue, tete, soirs, milieu, liens) => page(ARENE, vue ? `<div class="sg-saison sg-vue-ouverte">${tete}</div>${C.rangee(liens, 'Ta saison')}<div class="sg-saison sg-vue-pleine">${milieu}</div>` : `<div class="sg-saison">${tete}${soirs}${milieu}</div>${C.rangee(liens, 'Ta saison')}`);
/* `mug(id)` : son visage. */
const tableauDesTrophees = (S, mug) => { const T = trophees(S); return T.length ? `<ol class="sg-trophees" aria-label="Les trophées de ton club">${T.map(t => `<li>${mug(t.id)}<span><small>${t.nom}</small><b>${esc(t.n)}</b></span><p>${esc(t.dit)}${t.vrai ? `<br>${esc(t.vrai)}` : ''}</p></li>`).join('')}</ol>` : ''; };
/*
 * LA SAISON, l'écran d'entre deux matchs : qui tu joues, ce qui se joue, tes soirs, le classement ou les séries. `nu(code)` : « Bruins ».
 * `vue` : '' en court, 'classement' au complet, 'meneurs'.
 */
const liensDeLaVue = (S, vue, classe) => [...(classe ? [lien('classement', vue === 'classement' ? 'Fermer' : 'Classement')] : []), ...(S.joueurs ? [lien('meneurs', vue === 'meneurs' ? 'Fermer' : 'Meneurs')] : [])];
export function ecranDeLaSaison(S, nu, vue, mug) {
  if (S.fin) return ecranDeLaFin(S, nu, vue, mug);
  const p = prochain(S), contre = `contre ${avecArticle('le', nu(p.contre))}`;
  const compte = compteARegler(S, p.contre);
  const debut = !S.tiens.length;   // rien de joué : pas de classement à montrer
  const quand = p.ronde ? `${cap(rondeDe(S))}, match ${p.partie}` : `Match ${p.match} de ${SAISON.matchs}`;
  const tete = `<section class="sg-prochain"><small>${quand}, ${p.lieu === 'dehors' ? 'sous les étoiles' : p.chez ? 'chez toi' : 'chez eux'}</small>${compte ? `<b class="sg-compte">${compte.titre}</b>` : ''}
      <h2 tabindex="-1">${esc(p.lieu === 'dehors' ? `Dehors, ${contre}` : cap(contre))}</h2>${vue ? '' : `<p>${esc(enjeu(S, nu))}</p>`}</section>`;
  return saisonEnPage(vue, tete, p.ronde ? '' : bandeDesSoirs(S), vue === 'meneurs' ? tableauDesMeneurs(S) : p.ronde ? tableauDesSeries(S, nu) : debut ? '' : tableauDuClassement(S, nu, vue === 'classement'),
    [...(vue ? [] : [lien('trios', 'Tes trios')]), ...liensDeLaVue(S, vue, !p.ronde && !debut), ...(vue ? [] : [lien('nouvelle-saison', 'Recommencer')])]);
}
function ecranDeLaFin(S, nu, vue, mug) {
  const F = S.fin, moi = S.fiches[S.toi], gagne = F.coupe === S.toi;
  const titre = gagne ? 'La Coupe est à toi' : F.dedans ? `Sorti ${F.reste === 3 ? 'au' : 'en'} ${RONDES[F.reste]}` : 'Pas de séries';
  const buts = S.tiens.reduce((a, t) => a + t.bp, 0), series = S.tiens.filter(t => t.ronde);
  const dit = gagne ? `${series.filter(t => t.bp > t.bc).length} victoires et ${pluriel(series.filter(t => t.bp < t.bc).length, 'défaite')} en séries, ${buts} buts depuis le premier match.`
    : `${F.dedans ? '' : `${ord(F.place)} sur ${S.clubs.length}. `}La Coupe va ${avecArticle('à', nu(F.coupe))}.`;
  const tete = `<section class="sg-prochain"><small>${esc(S.annee)}, ${fiche(moi)} en ${matchsDe(moi)} matchs</small><h2 tabindex="-1">${titre}</h2>${vue ? '' : `<p>${esc(dit)}</p>`}</section>`;
  return saisonEnPage(vue, tete, bandeDesSoirs(S), vue === 'meneurs' ? tableauDesMeneurs(S) : `${vue ? '' : tableauDesTrophees(S, mug)}${tableauDuClassement(S, nu, vue === 'classement')}`, liensDeLaVue(S, vue, true));
}
