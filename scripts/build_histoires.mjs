/*
 * CE QUI SORT DU LOT SUR UNE SAISON → data/histoires.json (JP, 1er janv. 2027 : *genre quelqu'un qui en score dix en prolongation, ou Charbonneau qui score
 * presque sur demande quand son équipe perd* ; un seul but, un seul match, ce n'est pas une histoire). Chaque but de la LNH depuis 1970-71, lu dans ses
 * feuilles de match, dit quand chacun marque : en retard, en prolongation, contre qui, avec qui, en mars. Chaque compte se compare à ce que le hasard
 * donnerait (loi binomiale, loi de Poisson) : la SURPRISE est −log10 de la chance d'en voir autant. Le joueur garde la sienne quand elle dépasse son seuil.
 * Rien d'inventé : le compte est celui des feuilles, et le lien mène à sa fiche de la LNH. Le moment du passif suit la tendance ; son effet reste celui de son
 * style (js/passifs.js `passifDe`).
 *   node scripts/build_histoires.mjs            tout (une demi-heure la première fois ; `CACHE=dossier` garde les buts lus)
 *   node scripts/build_histoires.mjs 2026-27    une saison, les autres gardées telles quelles
 * Une ligne : [joueur, club, nom, moment, le fait].
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SAISONS, shard } from './lib/shards.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), SORTIE = path.join(ROOT, 'data', 'histoires.json'), CACHE = process.env.CACHE || '';
if (CACHE) fs.mkdirSync(CACHE, { recursive: true });
const pause = ms => new Promise(ok => setTimeout(ok, ms));
async function lire(adresse) {
  for (let essai = 1; ; essai++) {
    try { const r = await fetch(adresse, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return await r.json(); }
    catch (e) { if (essai === 8) throw new Error(`${adresse} : ${e.message}`); await pause(6000 * essai); }
  }
}
const garder = async (cle, faire) => { const f = CACHE && path.join(CACHE, `${cle}.json`); if (f && fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8')); const x = await faire(); if (f) fs.writeFileSync(f, JSON.stringify(x)); return x; };
const secondes = t => { const [m, s] = t.split(':').map(Number); return 60 * m + s; }, numero = s => `${s.slice(0, 4)}${Number(s.slice(0, 4)) + 1}`;

/* TOUS LES MATCHS D'UNE SAISON, jour par jour : { id, d (date), s (2 la saison, 3 les séries), A, H, pa, ph, b } ; un but : [période, prolongation, seconde, joueur, club, force, pointage A, pointage H, passes, filet désert]. */
const matchsDe = s => garder(`buts-${numero(s)}`, async () => {
  const S = (await lire(`https://api.nhle.com/stats/rest/en/season?cayenneExp=id=${numero(s)}`)).data[0], jours = [], M = new Map(), fin = Math.min(Date.parse(S.endDate.slice(0, 10)) + 5 * 864e5, Date.now());
  for (let t = Date.parse(S.startDate.slice(0, 10)); t <= fin; t += 864e5) jours.push(new Date(t).toISOString().slice(0, 10));
  let i = 0;
  await Promise.all(Array.from({ length: 5 }, async () => { while (i < jours.length) for (const g of (await lire(`https://api-web.nhle.com/v1/score/${jours[i++]}`)).games || []) if ([2, 3].includes(g.gameType) && String(g.season) === numero(s) && ['OFF', 'FINAL'].includes(g.gameState))
    M.set(g.id, { id: g.id, d: g.gameDate, s: g.gameType, A: g.awayTeam.abbrev, H: g.homeTeam.abbrev, pa: g.awayTeam.score, ph: g.homeTeam.score, b: (g.goals || []).filter(b => b.periodDescriptor.periodType !== 'SO')
      .map(b => [b.period, b.periodDescriptor.periodType === 'OT' ? 1 : 0, secondes(b.timeInPeriod), b.playerId, b.teamAbbrev.default || b.teamAbbrev, b.strength, b.awayScore, b.homeScore, (b.assists || []).map(a => a.playerId), b.goalModifier === 'empty-net' ? 1 : 0]) }); }));
  return [...M.values()].sort((a, b) => a.id - b.id);
});
/* Chaque match de chaque gardien, la forme que l'API exige depuis décembre 2026 (scripts/build_shards.py `api`). */
const CHAMPS = 'playerId teamAbbrev opponentTeamAbbrev gameId gameDate homeRoad gamesStarted wins losses ties otLosses saves shotsAgainst goalsAgainst shutouts timeOnIce ser assists points'.split(' ');
const gardiensDe = s => garder(`gardiens-${numero(s)}`, async () => {
  const L = [];
  for (const ser of [2, 3]) for (let n = 0, total = 1; n < total;) {
    const d = await lire(`https://api.nhle.com/stats/rest/en/goalie/summary?${new URLSearchParams({ isAggregate: 'false', isGame: 'true', start: n, limit: 100, sort: '[{"property":"playerId","direction":"ASC"}]', cayenneExp: `gameTypeId=${ser} and seasonId<=${numero(s)} and seasonId>=${numero(s)}` })}`);
    L.push(...d.data.map(r => CHAMPS.map(k => (k === 'ser' ? ser : r[k] ?? null)))); total = d.total; n += Math.max(1, d.data.length); await pause(250);
  }
  return L;
});

const RECRUES = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'recrues.json'), 'utf8'));

/* ---------- le hasard ---------- */
const LF = [0]; for (let i = 1; i < 400; i++) LF[i] = LF[i - 1] + Math.log(i);
const surprise = p => -Math.log10(Math.max(1e-30, p));
const auMoins = (k, n, p) => { let t = 0; for (let i = k; i <= n; i++) t += Math.exp(LF[n] - LF[i] - LF[n - i] + i * Math.log(p) + (n - i) * Math.log(1 - p)); return t; };
const poisson = (k, l) => { let t = 1; for (let i = 0; i < k; i++) t -= Math.exp(-l + i * Math.log(l) - LF[i]); return Math.max(1e-30, t); };

/* ---------- les mots ---------- */
const TEAMFULL = Object.fromEntries([...fs.readFileSync(path.join(ROOT, 'js', 'game.js'), 'utf8').split('export const TEAMFULL = {')[1].split('\n};')[0].matchAll(/([A-Z]{3}): (?:'([^']*)'|"([^"]*)")/g)].map(m => [m[1], m[2] || m[3]]));
const AVEC_ARTICLE = { MIN: 'le ', MNS: 'le ', COL: 'le ', CLR: 'le ', NJD: 'le ', CAR: 'la ', FLA: 'la ', CGS: 'la ', ARI: 'l\'', UTA: 'l\'', UTM: 'l\'' };
const entier = t => (TEAMFULL[t] || t).replace(/ \(.*\)/, ''), surnom = t => entier(t).split(/ (?:de |du |d')/)[0];
const club = t => { const n = surnom(t); return n === 'Utah' ? 'l\'Utah' : n === 'Avalanche' ? 'l\'Avalanche' : `${['Lightning', 'Wild', 'Kraken'].includes(n) ? 'le' : 'les'} ${n}`; };
const ville = t => (AVEC_ARTICLE[t] || '') + (entier(t).match(/ (?:de la |de l'|du |de |d')(.+)$/)?.[1] || entier(t));
const MOIS = 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split(' '), NOMBRES = 'zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize'.split(' ');
const nb = n => NOMBRES[n] || String(n), maj = s => s[0].toUpperCase() + s.slice(1), jour = d => `${Number(d.slice(8)) === 1 ? '1er' : Number(d.slice(8))} ${MOIS[d.slice(5, 7) - 1]}`, N = n => maj(nb(n));
const court = n => n.split(' ').slice(1).join(' ') || n, pl = (n, mot) => `${nb(n)} ${mot}${n > 1 ? 's' : ''}`, estD = p => p.p === 'D';

/*
 * LES TENDANCES : le moment du passif, le seuil de surprise, le fait, et ses noms (le premier de libre dans la ligue cette saison-là le prend). `x` : k (le
 * compte), g (ses buts), n (matchs), et ce que la tendance a de plus. Le premier de la LNH le dit.
 */
const de = x => (x.k === x.g ? `Tous ses buts, ${x.g} sur ${x.g},` : `${N(x.k)} de ses ${x.g} buts`), premier = x => (x.rang === 1 ? ' Personne n\'en a plus dans la LNH.' : '');
const TENDANCES = {
  prolongation: ['fin', 2, x => `${N(x.k)} buts en prolongation cette saison-là.${premier(x)}`, x => ['La prolongation, c\'est à lui', 'Garde-le pour la fin', 'Cinq minutes de trop', 'Du temps à lui', 'Le prochain but gagne', 'Il finit ça', 'Gardez vos manteaux']],
  perd: ['traine', 1.9, x => `${de(x)} quand son club tire de l'arrière.`, x => ['Quand ça va mal, c\'est lui', 'Perdant, moi ?', 'Il aime ça en retard', 'Sur demande', 'Il répond à l\'urgence', 'Jamais avant d\'être mené', 'Le feu au derrière']],
  loin: ['coupdur', 2.0, x => `${de(x)} quand son club perd par deux ou plus.`, x => ['Même à quatre à un', 'Il lâche pas', 'Le match est pas fini', 'Trop tard, mais pas pour lui', 'Le dernier à ranger son bâton']],
  avance: ['egal', 1.9, x => `${de(x)} donnent l'avance à son club.`, x => ['Il brise les égalités', 'Toujours le but de plus', 'À égalité, regarde-le', 'Il déteste les nulles']],
  premierBut: ['egal', 1.9, x => `${de(x)} sont le premier du match.`, x => ['Il ouvre la porte', 'Le premier, c\'est lui', 'Arrivez à l\'heure', 'Il brise la glace', 'Pas le temps de s\'asseoir']],
  tard: ['fin', 1.8, x => `${N(x.k)} buts dans les cinq dernières minutes d'un match serré.${premier(x)}`, x => ['Les cinq dernières minutes', 'Partez pas tout de suite', 'Il regarde l\'horloge', 'La dernière présence']],
  debut: ['entracte', 1.9, x => `${de(x)} dans les cinq premières minutes du match.`, x => ['La rondelle est encore froide', 'Pas encore assis', 'Parti sur les chapeaux de roue', 'L\'hymne vient de finir']],
  troisieme: ['entracte', 1.9, x => `${de(x)} en troisième période.`, x => ['Il se réveille en troisième', 'Vingt minutes lui suffisent', 'La troisième, sa période', 'Il garde ses jambes']],
  desert: ['mene', 2.3, x => `${N(x.k)} buts dans un filet désert.${premier(x)}`, x => ['Le filet est vide, lui aussi est là', 'Il ferme la porte en sortant', 'Du centre de la glace', 'Personne dans le filet ? Merci']],
  desavantage: ['desavantage', 2.4, x => `${N(x.k)} buts en désavantage numérique.${premier(x)}`, x => ['Un de moins, c\'est mieux', 'À quatre, il attaque', 'La punition, c\'est pour eux', 'Écoeurant à court d\'un homme', 'Il vole à quatre', 'Votre avantage, son but']],
  avantage: ['avantage', 3.4, x => `${de(x)} en avantage numérique.`, x => ['Donnez-lui une punition', 'À cinq contre quatre seulement', 'Il attend votre punition', 'Spécialiste', 'Deux minutes de trop']],
  reponse: ['apres', 1.9, x => `${N(x.k)} fois, il marque moins de deux minutes après un but de l'autre club.`, x => ['Du tac au tac', 'Vous avez fini de fêter ?', 'Il répond tout de suite', 'La fête est courte']],
  gagnant: ['fin', 1.8, x => `${de(x)} sont le but gagnant.${premier(x)}`, x => ['Le but qui compte', 'Il gagne des matchs', 'Un but, une victoire', 'Celui qu\'on retient', 'Il choisit ses buts']],
  bete: ['grostrio', 2.5, x => `${de(x)} contre ${club(x.contre)}${x.la ? `, en ${nb(x.matchs)} matchs` : ''}.`, x => [`La bête noire de ${ville(x.contre)}`.replace('de le ', 'du '), `Le cauchemar de ${ville(x.contre)}`.replace('de le ', 'du '), `${maj(ville(x.contre))} le voit dans sa soupe`]],
  ex: ['brasse', 1.6, x => `${N(x.k)} buts contre ${club(x.contre)}, son ancien club${x.la ? `, en ${nb(x.matchs)} matchs` : ''}.`, x => [`Merci, ${ville(x.contre)}`, `${maj(ville(x.contre))} aurait dû le garder`, `Il a pas oublié ${ville(x.contre)}`]],
  duo: ['zone', 3.0, x => `${x.avec} a une passe sur ${nb(x.k)} de ses ${x.g} buts.`, x => [`${court(x.avec)} à lui, but`, `Où est ${court(x.avec)} ?`, `Collé sur ${court(x.avec)}`]],
  passeur: ['zone', 3, x => `Il a une passe sur ${nb(x.k)} des ${x.g} buts de ${x.avec}.`, x => [`${court(x.avec)} te dit merci`, `Le facteur de ${court(x.avec)}`, `Où s'en va ${court(x.avec)}, il le sait`]],
  points: ['mene', 1.9, x => `Au moins un point dans ${nb(x.k)} matchs de suite, du ${jour(x.du)} au ${jour(x.au)}.${premier(x)}`, x => ['Un point chaque soir', `${N(x.k)} soirs de suite`, 'Jamais la feuille blanche', 'Il signe la feuille chaque soir', 'Le compteur arrête pas']],
  recrue: ['traine', 0, x => `${x.g} ${x.mot} à sa première saison.`, x => ['Déjà chez lui', 'La recrue demande pas la permission', 'Quel âge il a, lui ?', 'Il porte encore les rondelles', 'La visite reste à coucher']],
  chapeaux: ['clou', 3, x => `${N(x.k)} tours du chapeau dans la même saison.${premier(x)}`, x => ['Gardez vos casquettes', 'Jamais deux sans trois', 'Il pleut des casquettes', 'Trois, c\'est son chiffre', 'Le concierge ramasse encore', 'Un chapeau par mois']],
  suite: ['mene', 1.9, x => `Un but dans ${nb(x.k)} matchs de suite, du ${jour(x.du)} au ${jour(x.au)}.`, x => ['Chaque soir', 'Encore lui', `${N(x.k)} matchs de suite`, 'Il saute pas un soir', 'Comme une horloge', 'Le bâton est chaud', 'Changez rien']],
  mois: ['clou', 2.1, x => `${N(x.k)} de ses ${x.g} buts en ${MOIS[x.mois - 1]}, en ${x.n} matchs.`, x => [`Son mois ${/^[ao]/.test(MOIS[x.mois - 1]) ? 'd\'' : 'de '}${MOIS[x.mois - 1]}`, `En ${MOIS[x.mois - 1]}, touchez-y pas`, `${maj(MOIS[x.mois - 1])} au complet`]],
  samedi: ['zone', 1.9, x => `${de(x)} le samedi, en ${nb(x.n)} matchs.`, x => ['Il attend le samedi', 'La soirée du hockey', 'Le samedi, regarde-le', 'Son bain du samedi soir']],
  disette: ['rate', 2.0, x => `${maj(String(x.k))} matchs de suite sans un but, et il finit la saison à ${x.g}.`, x => ['Ça va finir par rentrer', 'La rondelle le boude', 'Il a serré son bâton', 'Cherchez pas, ça rentre pas', 'Le filet a rapetissé']],
  maison: ['mene', 1.9, x => `${de(x)} à la maison.`, x => ['Bien juste chez eux', 'Il dort dans son lit', 'La foule l\'aide', 'Il aime son vestiaire']],
  route: ['domine', 1.9, x => `${de(x)} sur la route.`, x => ['Il joue mieux à l\'hôtel', 'Les huées le réveillent', 'La valise toujours prête', 'Il fait taire les foules']],
  series: ['fin', 1.9, x => `${N(x.k)} buts en séries, après ${x.g ? `seulement ${x.g}` : 'aucun'} en ${x.gp} matchs de saison.`, x => ['Un autre homme en avril', 'Le printemps l\'appelle', 'Il attendait les séries', 'La barbe lui va bien', 'Personne l\'avait vu venir', 'Le héros du printemps']],
  eclosion: ['sanstir', 0, x => `${x.g} buts, lui qui n'en avait jamais marqué plus de ${x.k}.`, x => ['Sorti de nulle part', 'D\'où il sort, lui ?', 'L\'année de sa vie', 'Personne avait prévu ça', 'Une saison pis c\'est tout', 'Vérifiez son bâton', 'Le secret est sorti']],
  seul: ['domine', 0, x => `${x.g} des ${x.k} buts de son club, à lui tout seul.`, x => ['Tout seul dans sa gang', 'Un club d\'un seul homme', 'Et les autres ?', 'Il traîne le club sur son dos']],
  zero: ['sanstir', 0, x => `${x.n} matchs, aucun but.`, x => ['Le filet, il connaît pas', 'Zéro, pis fier de l\'être', 'Il est pas là pour ça', 'Un jour, peut-être', 'Son but s\'en vient', 'La rondelle, c\'est pour les autres']],
  vieux: ['entracte', 0, x => `${x.k} ans, et encore ${x.g} ${x.mot}.`, x => ['La retraite attendra', 'Il a vu neiger', 'Plus vieux que le coach', 'Le petit vieux patine encore', 'Son bâton est en bois']],
  punitions: ['brasse', 0, x => `${x.k} minutes de punition en ${x.n} matchs.${premier(x)}`, x => ['Sa chaise est au banc des punitions', 'Il connaît l\'arbitre par son nom', 'Réservé au cachot', 'Cinq minutes, encore', 'Il a son casier au cachot', 'Les gants à terre', 'Demandez-lui pas de s\'excuser', 'La porte du banc est usée']],
  plusSeul: ['tenir', 0, x => `+${x.k} dans un club qui a accordé ${x.trou} buts de plus qu'il en a marqué.`, x => ['Le seul dans le plus', 'Le navire coule, pas lui', 'Pas de sa faute']],
  /* Les gardiens. */
  gVictoires: ['mene', 0, x => `${N(x.k)} victoires de suite, du ${jour(x.du)} au ${jour(x.au)}.`, x => ['Il perd plus', 'Laissez-le devant le filet', `${N(x.k)} de suite`, 'Changez pas de gardien', 'Le filet est barré']],
  gAssiege: ['domine', 0, x => `${N(x.k)} victoires quand il reçoit 35 tirs ou plus.${premier(x)}`, x => ['Tirez encore', 'Plus vous tirez, pire c\'est', 'Il aime ça occupé', 'Seul contre la tempête', 'Encore des tirs ? Parfait']],
  gBete: ['grostrio', 0, x => `${N(x.k)} victoires en ${x.matchs} départs contre ${club(x.contre)}.`, x => [`${maj(ville(x.contre))} le bat jamais`, `Le mur contre ${ville(x.contre)}`, `${maj(ville(x.contre))} en rêve la nuit`]],
  gZero: ['tenir', 0, x => `${N(x.k)} blanchissages en ${x.n} départs.${premier(x)}`, x => ['Rien passe', 'Le zéro lui va bien', 'Porte fermée', 'Cadenas', 'Aucun but à signaler']],
  gTravail: ['entracte', 0, x => `${N(x.k)} départs de suite devant le filet.${premier(x)}`, x => ['Jamais de congé', 'Le deuxième gardien a froid', 'Encore lui devant le filet', 'Il connaît pas le repos']],
  gSeries: ['fin', 0, x => `${N(x.k)} victoires en séries avec ${x.pct} d'arrêts.`, x => ['Le printemps est à lui', 'Il porte le club sur ses jambières', 'Personne entre en avril', 'Le voleur de séries']],
  gMisere: ['coupdur', 0, x => `${x.k} défaites, et il arrête quand même ${x.pct} des tirs.`, x => ['Donnez-lui un club', 'Abandonné devant son filet', 'Il mérite mieux', 'Seul sur son île']],
};
const pct3 = x => `,${String(Math.round(1000 * x)).padStart(3, '0')}`;

/* ---------- les comptes d'une saison ---------- */
async function candidats(s, passe) {
  const M = await matchsDe(s), P = shard(s).players, J = new Map(P.map(p => [`${p.id}|${p.t}`, p])), nom = new Map(P.map(p => [p.id, p.n])), an = Number(s.slice(0, 4)), L = [];
  const C = new Map(), fiche = k => { if (!C.has(k)) C.set(k, { n: {}, contre: {}, avec: {}, parMatch: new Map(), points: new Set(), ser: 0, serN: new Set() }); return C.get(k); }, tous = {}, parClub = {}, calendrier = {}, chocs = {};
  for (const g of M) {
    g.samedi = new Date(`${g.d}T12:00Z`).getUTCDay() === 6;
    const gagne = g.pa > g.ph ? g.A : g.ph > g.pa ? g.H : null, perdu = Math.min(g.pa, g.ph); let a = 0, h = 0, avant = null; const compteur = {};
    for (const t of [g.A, g.H]) if (g.s === 2) { (calendrier[t] ||= []).push(g); } else (calendrier[`${t}s`] ||= []).push(g);
    if (g.s === 2) { chocs[`${g.A}|${g.H}`] = (chocs[`${g.A}|${g.H}`] || 0) + 1; chocs[`${g.H}|${g.A}`] = (chocs[`${g.H}|${g.A}`] || 0) + 1; }
    for (const [i, [per, pr, t, id, eq, force, av, ho, passes, vide]] of g.b.entries()) {
      const k = `${id}|${eq}`, f = fiche(k), e = eq === g.A ? a - h : h - a, adv = eq === g.A ? g.H : g.A, heure = (per - 1) * 1200 + t; compteur[eq] = (compteur[eq] || 0) + 1;
      if (g.s === 3) f.ser++;
      else {
        const T = ['tous', eq === g.H ? 'maison' : 'route'];
        if (pr) T.push('prolongation'); else if (e < 0) T.push('perd');
        if (e <= -2) T.push('loin'); if (e === 0) T.push('avance'); if (!i) T.push('premierBut'); if (vide) T.push('desert'); if (force === 'sh' && !vide) T.push('desavantage'); if (force === 'pp') T.push('avantage');
        if (per === 3 && !vide) { T.push('troisieme'); if (t >= 900 && Math.abs(e) <= 1) T.push('tard'); } if (per === 1 && t <= 300) T.push('debut');
        if (avant && avant[0] !== eq && heure - avant[1] <= 120) T.push('reponse'); if (eq === gagne && compteur[eq] === perdu + 1) T.push('gagnant');
        for (const x of T) { f.n[x] = (f.n[x] || 0) + 1; tous[x] = (tous[x] || 0) + 1; ((parClub[eq] ||= {})[x] = (parClub[eq][x] || 0) + 1); }
        f.contre[adv] = (f.contre[adv] || 0) + 1; for (const q of passes) { f.avec[q] = (f.avec[q] || 0) + 1; fiche(`${q}|${eq}`).points.add(g.id); } f.points.add(g.id); f.parMatch.set(g.id, (f.parMatch.get(g.id) || 0) + 1);
      }
      a = av; h = ho; avant = [eq, heure];
    }
  }
  const pose = (sorte, k, surp, x) => L.push({ sorte, k2: k, surp, x });
  const MIN = { prolongation: 4, perd: 9, loin: 7, avance: 10, premierBut: 8, tard: 4, debut: 6, troisieme: 11, desert: 5, desavantage: 4, avantage: 11, reponse: 5, gagnant: 7, maison: 14, route: 14 };
  for (const [k, f] of C) {
    const p = J.get(k); if (!p || p.p === 'G') continue;
    const [, t] = k.split('|'), g = f.n.tous || 0, base = { g, n: p.gp, gp: p.gp }, cal = calendrier[t] || [];
    // Contre ce que font ses coéquipiers quand le club compte (un club toujours en retard marque toujours en retard), sinon contre la ligue.
    for (const x of Object.keys(MIN)) if ((f.n[x] || 0) >= MIN[x]) { const c = parClub[t], autres = ['perd', 'loin', 'avance', 'premierBut'].includes(x) ? ((c[x] || 0) - f.n[x] + 20 * tous[x] / tous.tous) / (c.tous - g + 20) : tous[x] / tous.tous; pose(x, k, surprise(auMoins(f.n[x], g, Math.max(0.005, Math.min(0.95, autres)))), { ...base, k: f.n[x] }); }
    for (const [o, v] of Object.entries(f.contre)) { const m = chocs[`${t}|${o}`] || 1; if (v >= 6 && g >= 12) pose('bete', k, surprise(auMoins(v, g, m / cal.length)), { ...base, k: v, contre: o, matchs: m, la: p.gp >= cal.length - 3 });
      if (v >= 4 && (passe.clubs.get(p.id) || new Set()).has(o)) pose('ex', k, surprise(auMoins(v, g, m / cal.length)), { ...base, k: v, contre: o, matchs: m, la: p.gp >= cal.length - 3 }); }
    for (const [q, v] of Object.entries(f.avec)) if (g >= 20 && v >= 14 && v / g >= 0.62 && nom.has(Number(q))) { pose('duo', k, 6 * v / g - 1, { ...base, k: v, avec: nom.get(Number(q)) }); if (g >= 25) pose('passeur', `${q}|${t}`, 6 * v / g - 1.1, { k: v, g, avec: p.n }); }
    const ch = [...f.parMatch.values()].filter(n => n >= 3).length; if (ch >= 3) pose('chapeaux', k, ch, { ...base, k: ch });
    const joues = cal.length, attendu = g / Math.max(1, p.gp); let suite = 0, du = null, mieux = 0, D = null, A = null, vide = 0, pire = 0; const mois = {};
    for (const m of cal) { const v = f.parMatch.get(m.id); mois[Number(m.d.slice(5, 7))] = (mois[Number(m.d.slice(5, 7))] || [0, 0]); mois[Number(m.d.slice(5, 7))][0]++; mois[Number(m.d.slice(5, 7))][1] += v || 0;
      if (v) { if (!suite++) du = m.d; if (suite > mieux) { mieux = suite; D = du; A = m.d; } vide = 0; } else { suite = 0; pire = Math.max(pire, ++vide); } }
    let sp = 0, dp = null, mp = 0, DP, AP; for (const m of cal) { if (f.points.has(m.id)) { if (!sp++) dp = m.d; if (sp > mp) { mp = sp; DP = dp; AP = m.d; } } else sp = 0; }
    if (mp >= 13 && !p.x) pose('points', k, 1.9 + (mp - 13) * 0.25, { ...base, k: mp, du: DP, au: AP });
    if (mieux >= 7 && !p.x) pose('suite', k, surprise(Math.min(1, joues * (1 - Math.exp(-attendu)) ** mieux)) + (mieux - 7), { ...base, k: mieux, du: D, au: A });
    if (g >= 15 && p.gp === cal.length && !p.x) { if (pire >= 18) pose('disette', k, surprise(Math.min(1, joues * Math.exp(-attendu * pire))) + 0.8, { ...base, k: pire }); }
    for (const [m, [n, v]] of Object.entries(mois)) if (v >= 9 && n >= 8 && p.gp >= 50 && !p.x) pose('mois', k, surprise(poisson(v, n * attendu)), { ...base, k: v, mois: Number(m), n });
    const sam = cal.filter(m => m.samedi), vs = sam.reduce((a, m) => a + (f.parMatch.get(m.id) || 0), 0); if (vs >= 10) pose('samedi', k, surprise(auMoins(vs, g, sam.length / cal.length)), { ...base, k: vs, n: sam.length });
    const nSer = (calendrier[`${t}s`] || []).length; if (f.ser >= 5 && nSer && !p.x) pose('series', k, surprise(poisson(f.ser, nSer * Math.max(0.05, attendu))), { ...base, k: f.ser });
    const max = passe.buts.get(p.id); if (max && max.n >= 2 && max.g >= 3 && g >= 25 && g >= 2 * max.g && p.gp >= 50 && !p.x) pose('eclosion', k, 2 + g / max.g, { ...base, k: max.g });
    const duClub = parClub[t].tous; if (g >= 25 && g / duClub >= 0.2 && cal.length >= 40) pose('seul', k, 2 + 20 * (g / duClub - 0.2), { ...base, k: duClub });
  }
  const total = new Map(); for (const g of M) if (g.s === 2) { total.set(g.A, (total.get(g.A) || 0) + g.pa - g.ph); total.set(g.H, (total.get(g.H) || 0) + g.ph - g.pa); }
  for (const p of P) {
    const k = `${p.id}|${p.t}`; if (p.p === 'G') continue; const age = p.bd ? an + 1 - Number(p.bd.slice(0, 4)) - (p.bd.slice(5) > '02-01' ? 1 : 0) : 0, base = { g: p.g || 0, n: p.gp, gp: p.gp };
    if (RECRUES[s]?.includes(p.id) && !p.x && (p.g >= 28 || p.pt >= 65 || (estD(p) && p.pt >= 45))) pose('recrue', k, 2 + Math.max((p.g - 28) / 10, (p.pt - 65) / 20, estD(p) ? (p.pt - 45) / 12 : 0), { ...base, k: p.pt, g: p.g >= 28 ? p.g : p.pt, mot: p.g >= 28 ? 'buts' : 'points' });
    if (!p.g && p.gp >= 72) pose('zero', k, 1.5 + (p.gp - 72) / 10 + (estD(p) ? 0 : 1.5), base);
    if (age >= 38 && (p.g >= 15 || p.pt >= 40)) pose('vieux', k, 2 + (age - 38) / 2 + p.pt / 50, { ...base, k: age, g: p.g >= 15 ? p.g : p.pt, mot: p.g >= 15 ? 'buts' : 'points' });
    if (p.pim >= 230) pose('punitions', k, 1.6 + (p.pim - 230) / 60, { ...base, k: p.pim });
    if (p.pm >= 8 && (total.get(p.t) || 0) <= -40 && p.gp >= 50) pose('plusSeul', k, 1.5 + p.pm / 8, { ...base, k: p.pm, trou: -total.get(p.t) });
  }
  const parG = new Map(); for (const r of await gardiensDe(s)) { const x = Object.fromEntries(CHAMPS.map((c, i) => [c, r[i]])), k = `${x.playerId}|${x.teamAbbrev}`; if (!parG.has(k)) parG.set(k, []); parG.get(k).push(x); }
  for (const [k, l] of parG) {
    const p = J.get(k); if (!p) continue; l.sort((a, b) => a.gameId - b.gameId);
    const S = l.filter(x => x.ser === 2), dep = S.filter(x => x.gamesStarted), t = k.split('|')[1], somme = (L, c) => L.reduce((a, x) => a + (x[c] || 0), 0);
    let v = 0, mv = 0, du, D, A; for (const x of S) { if (x.wins) { if (!v++) du = x.gameDate; if (v > mv) { mv = v; D = du; A = x.gameDate; } } else if (x.losses || x.ties || x.otLosses) v = 0; }
    if (mv >= 9) pose('gVictoires', k, 1.8 + (mv - 9) * 0.5, { k: mv, du: D, au: A });
    const siege = S.filter(x => x.wins && x.shotsAgainst >= 35).length; if (siege >= 10) pose('gAssiege', k, 1.6 + (siege - 10) * 0.25, { k: siege });
    for (const o of new Set(dep.map(x => x.opponentTeamAbbrev))) { const c = dep.filter(x => x.opponentTeamAbbrev === o), w = c.filter(x => x.wins).length; if (w >= 5 && w === c.length) pose('gBete', k, surprise((somme(S, 'wins') / Math.max(1, S.length)) ** w) + 0.6, { k: w, matchs: c.length, contre: o }); }
    const so = somme(S, 'shutouts'); if (so >= 7) pose('gZero', k, 1.9 + (so - 7) * 0.4, { k: so, n: dep.length });
    const suiteDep = new Set(dep.map(x => x.gameId)); let c = 0, mc = 0; for (const g of calendrier[t] || []) { c = suiteDep.has(g.id) ? c + 1 : 0; mc = Math.max(mc, c); } if (mc >= 24) pose('gTravail', k, 1.5 + (mc - 24) / 12, { k: mc });
    const R = l.filter(x => x.ser === 3), tirs = somme(R, 'shotsAgainst'), w = somme(R, 'wins'); if (w >= 7 && tirs && somme(R, 'saves') / tirs >= 0.925) pose('gSeries', k, 2 + w / 8 + 40 * (somme(R, 'saves') / tirs - 0.925), { k: w, pct: pct3(somme(R, 'saves') / tirs) });
    const ts = somme(S, 'shotsAgainst'), sv = ts ? somme(S, 'saves') / ts : 0, pertes = somme(S, 'losses'), ligue = P.filter(q => q.p === 'G' && q.gp >= 20 && q.sv).map(q => q.sv), moy = ligue.reduce((a, b) => a + b, 0) / Math.max(1, ligue.length);
    if (pertes >= 28 && sv > moy + 0.004) pose('gMisere', k, 1.8 + 60 * (sv - moy), { k: pertes, pct: pct3(sv) });
  }
  for (const sorte of Object.keys(TENDANCES)) { const l = L.filter(c => c.sorte === sorte), m = Math.max(0, ...l.map(c => c.x.k)); for (const c of l) c.x.rang = c.x.k === m ? 1 : 2; }
  return L;
}
/* UNE SAISON : la plus grosse surprise de chacun ; une seule de chaque sorte par club, deux si la deuxième est énorme. */
async function saison(s, passe) {
  const L = (await candidats(s, passe)).filter(c => c.surp >= TENDANCES[c.sorte][1]).sort((a, b) => b.surp - a.surp || a.k2.localeCompare(b.k2)), eu = new Set(), parSorte = {}, pris = new Set(), sortie = [];
  for (const c of L) {
    const [id, t] = c.k2.split('|'), q = `${t}|${c.sorte}`; if (eu.has(c.k2) || (parSorte[q] || 0) >= (c.surp >= 4.5 ? 2 : 1)) continue;
    const [quand, , fait, noms] = TENDANCES[c.sorte], l = noms(c.x), d = (Number(id) + Number(s.slice(0, 4))) % l.length, n = [...l.slice(d), ...l.slice(0, d)].find(x => !pris.has(`${t}|${x}`)) || l[0];
    eu.add(c.k2); parSorte[q] = (parSorte[q] || 0) + 1; pris.add(`${t}|${n}`);
    sortie.push([Number(id), t, n, quand, fait(c.x)]);
    if (process.env.VOIR) console.log(`${shard(s).players.find(p => p.id === Number(id)).n} (${t} ${s}) « ${n} » ${fait(c.x)} [${c.sorte} ${c.surp.toFixed(1)}]`);
  }
  return sortie.sort((a, b) => a[1].localeCompare(b[1]) || a[0] - b[0]);
}

const voulues = process.argv.slice(2), tout = voulues.length && fs.existsSync(SORTIE) ? JSON.parse(fs.readFileSync(SORTIE, 'utf8')) : {};
const passe = { clubs: new Map(), buts: new Map() };   // ses clubs et son sommet d'avant : on remonte donc toutes les saisons
for (const s of SAISONS.slice().sort()) {
  if (!voulues.length || voulues.includes(s)) { tout[s] = await saison(s, passe); console.log(`${s} : ${tout[s].length}`); }
  const somme = new Map(); for (const p of shard(s).players) { if (!passe.clubs.has(p.id)) passe.clubs.set(p.id, new Set()); passe.clubs.get(p.id).add(p.t); somme.set(p.id, (somme.get(p.id) || 0) + (p.g || 0)); }
  for (const [id, g] of somme) { const b = passe.buts.get(id) || { g: 0, n: 0 }; passe.buts.set(id, { g: Math.max(b.g, g), n: b.n + 1 }); }
}
fs.writeFileSync(SORTIE, `{\n${Object.keys(tout).sort().map(s => `"${s}":[\n${tout[s].map(x => JSON.stringify(x)).join(',\n')}\n]`).join(',\n')}\n}\n`);
console.log(`${Object.values(tout).flat().length} histoires, ${(fs.statSync(SORTIE).size / 1e6).toFixed(2)} Mo`);
