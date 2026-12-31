/*
 * SIX CARTES, UNE IDÉE (docs/refonte-v49-petit-deck.md ; JP, 30 déc. 2026 : *c'est trop d'options et de choix là, simplifier le système* ; *le petit
 * deck de Marvel Snap force à avoir une stratégie pour vrai* ; sur maquettes, *Six cartes, une idée*). Sans navigateur : les soirs du
 * malin à la bêta (scripts/lib/run_robot.mjs), leurs gros matchs compris, rejoués au match à cartes.
 *
 *   LE DECK       une idée et six cartes différentes, pour les deux clubs ; six cartes n'arrivent jamais à couvrir les douze situations ;
 *   LES SITUATIONS (JP, 30 déc. 2026 : *des vraies situations où un coach réagirait*) sont vraies quand une carte part ; l'effet suit les cotes ;
 *   IL SE JOUE    chaque carte partie est du deck et sert à sa situation, la moins jouée d'abord ; « une fois », c'est une fois ; celle qui ne part pas dit pourquoi ;
 *   L'IDÉE        ne grandit que des cartes de sa couleur, chacune à sa façon, et le match la joue pour vrai ;
 *   LE JOUEUR     (JP : *un moyen de privilégier un joueur*) celui que tu nommes joue sa carte, sauf blessé ou puni ;
 *   IL RESTE      ton deck tient d'un match à l'autre et dans la sauvegarde ; une carte brisée laisse sa place au choix d'office ;
 *   LE MATCH      le même soir et le même deck donnent le même match ; lire le deck ne tire aucun dé ; rien de la run ne bouge avant le sifflet ;
 *   LES MAUDITES  chacune prend une place du soir, montrée avant le match, et la carte de cette place ne joue pas ;
 *   LEUR DECK     leur idée se lit toujours ; leurs cartes, seulement si quelqu'un les a vues ;
 *   LE LOCAL      répond à ce qu'il a vu : son banc ferme ou envoie son monde contre une attaque plus souvent que le visiteur ;
 *   LE SOIR       a les mêmes moments et les mêmes lancées, simulé ou aux cartes ; un dos-à-dos est éreintant, un gros match jamais ;
 *   L'ÉLAN        perd la moitié à chaque demi-vie, reste entre −100 et 100, et un but le pousse vers celui qui marque ;
 *   À L'ÉCRAN     six places et chaque feuille de choix sans trou ; un geste se prend tout de suite, une autre idée refait le deck et le retrouve au retour.
 *
 *   node scripts/check_deck.mjs          # GRAINES=7,11,13 ; SOIRS=14 par run
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { soirsDuMalin, rouvrir, deckAuHasard } from './lib/run_robot.mjs';
import { figer, preparerAuxCartes, matchACartes, resDuMatchACartes, conclure, jouerLeMatch, estUnDuel, classement } from '../js/run.js';
import { CARTES, REGLE, SITUATIONS_DU_MATCH, IDEES, IDEE, TAILLE_DU_DECK, ELAN, elanDe, sertA, laisseAller, porteursDeLaCarte, leursCartesVues, jouerLeMatchACartes, usageDe } from '../js/combat.js';
import { deckHtml, placeHtml, gestesDuDeck } from '../js/deck.js';
import { getPlayerKey } from '../js/sim.js';

const GRAINES = (process.env.GRAINES || '7,11,13').split(',').map(Number), SOIRS = Number(process.env.SOIRS || 14);
const MOMENTS = Object.keys(SITUATIONS_DU_MATCH), CLES = Object.keys(CARTES).filter(k => CARTES[k].sorte !== 'maudite');
const autre = c => (c === 'A' ? 'B' : 'A'), dire = (l, bon) => l.slice(0, 4).join(' ; ') || bon;
const soirs = [];
for (const g of GRAINES) soirs.push(...await soirsDuMalin(g, SOIRS), ...await soirsDuMalin(g, 1, S => estUnDuel(S.R.soir)), ...await soirsDuMalin(g, 1, S => !estUnDuel(S.R.soir) && S.R.soir.dos));

/* ---------- les règles ---------- */
{
  const nulle = CLES.filter(c => !MOMENTS.some(k => sertA(c, k))), couleurs = Object.values(IDEES).map(i => [i.nom, CLES.filter(c => CARTES[c].famille === i.famille).length]);
  exiger('chaque carte du jeu sert à au moins une situation', !nulle.length, dire(nulle, `${CLES.length} cartes`));
  exiger('chaque idée a sa couleur, et de quoi remplir un deck de cette couleur', new Set(Object.values(IDEES).map(i => i.famille)).size === 4 && couleurs.every(([, n]) => n >= TAILLE_DU_DECK), couleurs.map(([i, n]) => `${i} ${n}`).join(' · '));
}

/* ---------- les soirs joués ---------- */
const mal = { vide: [], place: [], fois: [], muette: [], pareil: [], lire: [], run: [], maudites: [], ecran: [], soir: [], dos: [], elan: [], but: [], situation: [], cotes: [], idee: [], tour: [], servi: [] };
let surveilles = 0; const etales = [0, 0];
const SITUATIONS = ['mene', 'traine', 'egal', 'coupdur', 'domine', 'sanstir', 'grostrio'], situations = {}, heures = [];
const departs = Object.fromEntries(MOMENTS.map(k => [k, 0])), suivis = { bon: 0, mal: [] }, SUIVEURS = ['ombre', 'couvrir', 'hommeconfiance'].map(k => CARTES[k].nom);
const nourries = Object.fromEntries(Object.keys(IDEES).map(i => [i, 0])); let laissees = 0, forces = 0;
let parties = 0, retenues = 0, uneFois = 0, duels = 0, dos = 0, buts = 0;
const banc = { local: [0, 0], visiteur: [0, 0] }, REPONSES = ['ombre', 'bloc', 'ferme', 'unite'];
const issue = M => JSON.stringify([M.pointage, M.des.length, M.horloge, M.lignes.length]);
const laRun = S => JSON.stringify([S.R.matchs.length, S.R.jetons, classement(S), S.R.stats, S.R.deck || null]);
soirs.forEach((R0, n) => {
  const S = rouvrir(R0), avant = laRun(S), P = preparerAuxCartes(S), h = P.humain;
  for (const c of ['A', 'B']) { const l = P[c].deck.cartes.map(x => x.cle), r = laisseAller(l).length; laissees += r; if (!IDEES[P[c].deck.idee] || l.length !== TAILLE_DU_DECK || new Set(l).size !== l.length || !r) mal.vide.push(`soir ${n} : ${l.join(', ')}`); }
  // L'écran lit tout le deck, chaque feuille ouverte ; le match qui suit est celui du même soir jamais lu.
  const html = [deckHtml(P, () => ''), ...P[h].deck.cartes.map((_, i) => placeHtml(P, i, () => ''))];
  if ((html[0].match(/data-a="deck-place"/g) || []).length !== TAILLE_DU_DECK || !html[0].includes('Leur idée ce soir') || html.some(x => /undefined|NaN|\[object/.test(x))) mal.ecran.push(`soir ${n}`);
  const M = jouerLeMatchACartes(P), N = matchACartes(rouvrir(R0));
  if (laRun(S) !== avant) mal.run.push(`soir ${n}`);
  if (issue(M) !== issue(N)) mal.lire.push(`soir ${n}`);
  if (issue(N) !== issue(matchACartes(rouvrir(R0)))) mal.pareil.push(`soir ${n}`);
  for (const c of ['A', 'B']) {
    const jouees = {};
    const deck = M[c].deck.cartes, tours = {};
    for (const x of M[c].cartesDuSoir) {
      if (!deck.some(y => y.id === x.carte.id) || !sertA(x.cle, x.moment)) mal.place.push(`${x.cle} à ${x.moment}`);
      if (x.raison !== undefined && !x.raison) mal.muette.push(x.cle);
      if (x.raison) { retenues++; continue; }
      if (deck.some(y => sertA(y.cle, x.moment) && usageDe(y.cle) !== 'unefois' && (tours[y.cle] || 0) < (tours[x.cle] || 0))) mal.tour.push(`soir ${n} : ${x.cle}`);
      tours[x.cle] = (tours[x.cle] || 0) + 1;
      parties++; departs[x.moment]++;
      if (!x.rendue && usageDe(x.cle) === 'unefois') { uneFois++; jouees[x.carte.id] = (jouees[x.carte.id] || 0) + 1; if (jouees[x.carte.id] > 1 && !(M[c].jouees.polissage > 0)) mal.fois.push(`soir ${n} : ${x.cle} ${jouees[x.carte.id]} fois`); }
    }
  }
  // L'idée : autant de pas que de cartes de sa couleur parties (le feu : que de chances tentées, et un but l'éteint), et ses effets sont au moteur.
  for (const c of ['A', 'B']) {
    const S2 = M[c], i = S2.deck.idee, couleur = S2.cartesDuSoir.filter(x => !x.raison && CARTES[x.cle].famille === IDEES[i].famille), effets = M.effets.filter(e => e.nom === IDEES[i].nom && e.cible === (i === 'trappe' ? autre(c) : c));
    nourries[i] += S2.ideeAu.length;
    if (i !== 'feu' && S2.ideeAu.length !== couleur.length) mal.idee.push(`soir ${n} : ${i}, ${S2.ideeAu.length} pas pour ${couleur.length} cartes`);
    if (i === 'souffle' && effets.length !== couleur.length) mal.idee.push(`soir ${n} : le souffle ne pousse pas`);
    if (i === 'trappe') { const k = effets.reduce((p, e) => p * e.k, 1), d = S2.ideeAu.at(-1)?.k ?? 1; if (Math.abs(k - d) > 1e-9 || (couleur.length && k > (1 - IDEE.TRAPPE) ** couleur.length + 1e-9)) mal.idee.push(`soir ${n} : la trappe dit ${d}, joue ${k}`); }
    if (i === 'feu') { const buts2 = M.journal.buts.filter(b => b.cote === c && !b.fusillade); for (const p of S2.ideeAu) if (p.n === 0 && !buts2.some(b => b.instant === p.t) && !M.lignes.some(l => l.annule === c && l.t >= p.t - 1e-9)) mal.idee.push(`soir ${n} : le feu s'éteint sans but`); }
  }
  // Le dernier changement : contre une carte d'attaque, quand la situation se présente aux deux bancs (le pointage), l'option d'office du banc local (il a vu) et celle du
  // visiteur (il n'a rien vu). Ailleurs, l'office de la situation (tuer la punition, tenir) est déjà une réponse pour les deux.
  for (const A of M.arrets) for (const [qui, c] of [['local', M.local], ['visiteur', autre(M.local)]]) {
    if (!['mene', 'traine', 'egal'].includes(A.genres[c]) || REPONSES.includes(A.cartes[c].classe) || ![A.cartes[autre(c)].classe, ...A.cartes[autre(c)].plus.map(y => y.classe)].includes('att')) continue;
    banc[qui][1]++; if ([A.cartes[c], ...A.cartes[c].plus].some(y => y.sorte !== 'carte' && REPONSES.includes(y.classe))) banc[qui][0]++;
  }
  // Une situation : elle tient quand sa carte part, une fois par période, jamais à la mise en jeu ni dans les cinq dernières minutes.
  const deja = new Set();
  for (const A of M.arrets) for (const c of ['A', 'B']) {
    const g = A.genres[c], buts = q => M.journal.buts.filter(b => b.cote === q && b.instant <= A.t + 1e-9 && !b.fusillade).length, d = buts(c) - buts(autre(c)), tirs = (q, min) => M.journal.lancers.filter(l => l.cote === q && l.instant > A.t - min && l.instant <= A.t + 1e-9).length;
    if (!SITUATIONS.includes(g)) continue;
    const vraie = { mene: d > 0, traine: d < 0, egal: d === 0, domine: tirs(autre(c), REGLE.DOMINE.min) >= REGLE.DOMINE.eux && tirs(c, REGLE.DOMINE.min) <= REGLE.DOMINE.toi, sanstir: !tirs(c, REGLE.SANS_TIR),
      coupdur: M.journal.buts.filter(b => b.cote !== c && b.instant > A.t - REGLE.COUP_DUR && b.instant <= A.t + 1e-9).length > 1 || M.blessures.some(b => b.cote === c && b.instant > A.t - REGLE.COUP_DUR && b.instant <= A.t + 1e-9), grostrio: true }[g];
    const k = `${c}${g}${Math.floor((A.t + 1e-9) / 20)}`;
    if (!vraie || deja.has(k) || A.t % 20 < 0.5 || A.t >= 55) mal.situation.push(`soir ${n} : ${g} à ${A.t.toFixed(1)}`);
    deja.add(k); situations[g] = (situations[g] || 0) + 1; if (g === 'egal') heures.push(A.t % 20);
  }
  // Déjà servi : la même carte sur le même tireur vaut moins, et le deck d'office étale ses chances.
  { P[h].servis.clear();   // P a déjà joué : on relit comme avant le match
    const o = P[h].deck.cartes.map(x => porteursDeLaCarte(P, h, x.cle).find(y => getPlayerKey(y.p) === x.qui)?.op).filter(y => y && y.tireur && y.but);
    if (o.length > 1) { etales[1]++; if (new Set(o.map(y => y.tireur)).size > 1) etales[0]++; }
    for (const y of o) { P[h].servis.set(y.tireur, 1); const z = porteursDeLaCarte(P, h, y.carte.cle).find(w => w.op.tireur === y.tireur && w.p === y.porteur); P[h].servis.clear(); if (z) { surveilles++; if (!(Math.abs(z.op.but / y.but - REGLE.DEJA_SERVI) < 0.02)) mal.servi.push(`soir ${n} : ${y.carte.cle}`); } } }
  // L'effet selon les cotes : du même deck, celui qui défend le mieux pèse au moins autant avec L'ombre.
  { const L = porteursDeLaCarte(P, h, 'ombre').map(x => [x.op.lecture[0][1], x.op.effets[0].k]).sort((a, b) => a[0] - b[0]); L.forEach((x, i) => { if (i && x[1] > L[i - 1][1]) mal.cotes.push(`soir ${n}`); if (i && x[0] > L[i - 1][0] && x[1] < L[i - 1][1]) forces++; }); }
  // Celui qu'on suit : ces cartes pèsent sur le trio de leur vedette, pas sur le tien.
  for (const e of M.effets) if (e.unite && SUIVEURS.includes(e.nom)) { if (e.unite.cote === e.cible && e.unite.g === 'F') suivis.bon++; else suivis.mal.push(`soir ${n} : ${e.nom}`); }
  for (const e of M.elans) if (!(Math.abs(e.v) <= 100)) mal.elan.push(`soir ${n} : ${e.v}`);
  for (const b of M.journal.buts) { const i = M.elans.findIndex(e => e.t === b.instant); if (i < 0) continue; buts++; const d = M.elans[i].v - (i ? M.elans[i - 1].v * 0.5 ** ((M.elans[i].t - M.elans[i - 1].t) / ELAN.DEMI_VIE) : 0); if ((b.cote === 'A' ? d : -d) < -1e-9) mal.but.push(`soir ${n}`); }
  // Le même soir, simulé.
  const f = jouerLeMatch(rouvrir(R0)).feuille, soirDe = x => JSON.stringify(['A', 'B'].map(c => [[...(x.moments || {})[c] || []].sort(), ((x.lancees || {})[c] || []).map(getPlayerKey).sort()]));
  if (soirDe(f) !== soirDe(M.journal)) mal.soir.push(`soir ${n}`);
  const c = R0.soir, duel = estUnDuel(c); if (duel) duels++; else if (c.dos) dos++;
  if (!!M.ereintant !== (!duel && !!c.dos) || (M.ereintant && !M.ceSoir.some(x => x.mot === 'Dos-à-dos'))) mal.dos.push(`soir ${n}`);
});
exiger('un joueur déjà servi est surveillé : sa prochaine chance de carte vaut 40 % de moins, comme les règles le disent', surveilles >= 10 && !mal.servi.length, dire(mal.servi, `${surveilles} chances relues`));
exiger('le deck d\'office étale ses chances sur plus d\'un tireur, la moitié des soirs au moins', etales[1] > 0 && 2 * etales[0] >= etales[1], `${etales[0]} soirs sur ${etales[1]}`);
exiger('avant chaque match, les deux clubs ont une idée et six cartes différentes, et en laissent toujours aller', !mal.vide.length, dire(mal.vide, `${soirs.length} soirs, ${(laissees / soirs.length / 2).toFixed(1)} situations laissées sur ${MOMENTS.length}`));
exiger('chaque carte qui part est du deck et sert à sa situation', !mal.place.length && parties > 0, dire(mal.place, `${parties} cartes parties, ${(parties / soirs.length / 2).toFixed(1)} par club et par match`));
exiger('de deux cartes qui servent, la moins jouée part', !mal.tour.length, dire(mal.tour));
exiger('une idée ne grandit que des cartes de sa couleur, et le match la joue comme l\'écran la dit', !mal.idee.length && Object.values(nourries).every(n => n > 0), dire(mal.idee, Object.entries(nourries).map(([i, n]) => `${i} ${n}`).join(' · ')));
exiger('chacune des douze situations voit partir des cartes', MOMENTS.every(k => departs[k] > 0), MOMENTS.map(k => `${k} ${(departs[k] / soirs.length / 2).toFixed(1)}`).join(' · '));
exiger('L\'ombre, Couvrir et Le Two-way pèsent sur le trio de celui qu\'ils suivent', suivis.bon > 20 && !suivis.mal.length, dire(suivis.mal, `${suivis.bon} posées`));
exiger('une carte « une fois » ne part qu\'une fois par match', !mal.fois.length && uneFois > 0, dire(mal.fois, `${uneFois} parties`));
exiger('chaque situation est vraie quand sa carte part, une fois par période, jamais à la mise en jeu', !mal.situation.length && SITUATIONS.every(g => situations[g] > 0), dire(mal.situation, SITUATIONS.map(g => `${g} ${(situations[g] / soirs.length / 2).toFixed(1)}`).join(' · ')));
exiger('l\'heure du pointage n\'est jamais la même : étalée sur cinq minutes au moins', Math.max(...heures) - Math.min(...heures) >= 5, `de ${Math.min(...heures).toFixed(1)} à ${Math.max(...heures).toFixed(1)} min`);
exiger('L\'ombre d\'un meilleur défenseur pèse plus, jamais moins', !mal.cotes.length && forces > 20, dire(mal.cotes, `${forces} fois plus fort`));
exiger('une carte qui ne part pas dit pourquoi', !mal.muette.length, dire(mal.muette, `${retenues} retenues`));
exiger('le même soir et le même deck donnent le même match', !mal.pareil.length, dire(mal.pareil));
exiger('lire le deck et ouvrir ses six places ne change rien au match', !mal.lire.length, dire(mal.lire));
exiger('rien de la run ne bouge avant que le match se conclue', !mal.run.length, dire(mal.run));
exiger('le deck et ses six feuilles se dessinent sans trou', !mal.ecran.length, dire(mal.ecran));
exiger('un même soir a les mêmes moments et les mêmes lancées, simulé ou aux cartes', !mal.soir.length, dire(mal.soir));
exiger('un dos-à-dos ordinaire est éreintant et le dit ; un gros match ne l\'est jamais', !mal.dos.length && duels > 0 && dos > 0, dire(mal.dos, `${duels} gros matchs, ${dos} dos-à-dos`));
{
  const t = q => banc[q][0] / Math.max(1, banc[q][1]);
  exiger('le banc local, qui a vu la carte d\'attaque, y répond plus souvent que le visiteur (10 points au moins)', banc.local[1] >= 30 && banc.visiteur[1] >= 30 && t('local') >= t('visiteur') + 0.10, `local ${Math.round(100 * t('local'))} % de ${banc.local[1]} · visiteur ${Math.round(100 * t('visiteur'))} % de ${banc.visiteur[1]}`);
}
const E0 = { elans: [{ t: 10, v: 80 }], horloge: 10 };
exiger('l\'élan perd la moitié de ce qu\'il vaut à chaque demi-vie, et reste entre −100 et 100', Math.abs(elanDe(E0, 10 + ELAN.DEMI_VIE) - 40) < 1e-9 && elanDe(E0, 5) === 0 && !mal.elan.length, dire(mal.elan, `80 devient ${elanDe(E0, 10 + ELAN.DEMI_VIE)}`));
exiger('un but pousse l\'élan vers le club qui marque', buts > 10 && !mal.but.length, dire(mal.but, `${buts} buts`));

/* ---------- le joueur que tu nommes ---------- */
{
  let nommes = 0, lui = 0; const faux = [];
  soirs.forEach((R0, n) => {
    const S = rouvrir(R0), P = preparerAuxCartes(S), h = P.humain, voulus = {};
    S.R.deck = { idee: P[h].deck.idee, cartes: P[h].deck.cartes.map(({ cle }) => { const l = porteursDeLaCarte(P, h, cle); if (l.length < 2) return { cle }; voulus[cle] = getPlayerKey(l.at(-1).p); return { cle, qui: voulus[cle] }; }) };
    const M = matchACartes(S), absents = new Set([...M.blessures.map(b => b.joueur), ...M.cachot.map(b => b.joueur), ...M.journal.punitions.flatMap(p => [p.joueur, p.coupable])].filter(Boolean).map(getPlayerKey));
    for (const x of M[h].cartesDuSoir) if (!x.raison && x.qui && voulus[x.cle]) { nommes++; if (getPlayerKey(x.qui) === voulus[x.cle]) lui++; else if (!absents.has(voulus[x.cle])) faux.push(`soir ${n}, ${x.moment} : ${x.cle}`); }
  });
  exiger('le joueur que tu nommes joue sa carte, sauf blessé ou puni ce soir-là', nommes > 50 && !faux.length, dire(faux, `${lui} fois sur ${nommes}`));
}

/* ---------- les gestes ---------- */
{
  const S = rouvrir(soirs[0]), V = {}, mug = () => ''; let M = preparerAuxCartes(S), gardes = 0;
  const h = M.humain, G = gestesDuDeck(() => V, () => M, () => S.R, () => { gardes++; M = preparerAuxCartes(S); }), cles = () => M[h].deck.cartes.map(x => x.cle).join();
  const depart = M[h].deck.idee, une = Object.keys(IDEES).find(i => i !== depart), tablee = cles();
  G['deck-place'](1); const neuve = M[h].paquet.map(x => x.cle).find(c => !cles().split(',').includes(c) && CARTES[c].sorte !== 'maudite');
  G['deck-carte'](neuve);
  const prise = M[h].deck.cartes[1].cle === neuve && gardes === 1 && S.R.deck.cartes.length === TAILLE_DU_DECK, mienne = cles();
  G['deck-idee'](une); const autreDeck = M[h].deck.idee === une && !V.vu, html = deckHtml(M, mug);
  G['deck-idee'](depart);
  exiger('une carte touchée entre tout de suite à sa place ; une autre idée refait le deck, et la première retrouve le sien', prise && autreDeck && html.includes(IDEES[une].dit) && cles() === mienne && mienne !== tablee, `${CARTES[neuve].nom} entre ; ${IDEES[une].nom}, puis ${IDEES[depart].nom}`);
  const i = M[h].deck.cartes.findIndex(x => porteursDeLaCarte(M, h, x.cle).length > 1), cle = M[h].deck.cartes[i].cle, qui = getPlayerKey(porteursDeLaCarte(M, h, cle).at(-1).p);
  G['deck-place'](i); G['deck-qui'](qui);
  exiger('nommer un joueur le garde sur cette carte, et sur elle seule', M[h].deck.cartes[i].qui === qui && S.R.deck.cartes.filter(x => x.qui).length === 1, qui);
}

/* ---------- il reste ---------- */
{
  const S = rouvrir(soirs[0]), P = preparerAuxCartes(S), h = P.humain, x = P[h].deck.cartes.find(y => porteursDeLaCarte(P, h, y.cle).length > 1), deck = { idee: 'usure', cartes: P[h].deck.cartes.map(({ cle }) => ({ cle, ...(cle === x.cle ? { qui: getPlayerKey(porteursDeLaCarte(P, h, cle)[1].p) } : {}) })) };
  S.R.deck = deck;
  conclure(S, resDuMatchACartes(S, matchACartes(S)));
  const R1 = JSON.parse(JSON.stringify(figer(S)));
  exiger('ton deck reste d\'un match à l\'autre et dans la sauvegarde', JSON.stringify(R1.deck) === JSON.stringify(deck) && !('plan' in R1), JSON.stringify(R1.deck));
  // Une carte que tu n'as plus, une carte en double : la place revient au choix d'office.
  const absente = CLES.find(c => !P[h].paquet.some(y => y.cle === c)), T = rouvrir(soirs[0]); T.R.deck = { idee: 'trappe', cartes: [{ cle: x.cle }, { cle: x.cle }, { cle: absente }] };
  const l = preparerAuxCartes(T)[h].deck;
  exiger('une carte brisée ou en double laisse sa place au choix d\'office', l.idee === 'trappe' && l.cartes.length === TAILLE_DU_DECK && new Set(l.cartes.map(y => y.cle)).size === TAILLE_DU_DECK && !l.cartes.some(y => y.cle === absente) && l.cartes[0].cle === x.cle, `${CARTES[absente].nom} n'y est plus`);
  let casse = 0; for (const [n, R0] of soirs.entries()) { const T2 = rouvrir(R0); deckAuHasard(T2, `deck:${n}`); if (!matchACartes(T2).fini) casse++; }
  exiger('n\'importe quel deck se joue jusqu\'au sifflet', !casse, `${soirs.length} decks au hasard`);
}

/* ---------- Six patineurs : le gardien sort pour vrai, deux minutes, à un but de retard ---------- */
{
  let parties = 0, egalite = 0, deserts = 0; const fautes = [];
  for (let k = 0; k < 40 && parties < 60; k++) for (const R0 of soirs) {
    const P = preparerAuxCartes(rouvrir(R0)), h = P.humain; P.graine += `:six${k}`; P[h].deck.cartes = [{ id: `${h}:six`, cle: 'gardiensorti', compte: 3 }];
    const M = jouerLeMatchACartes(P), x = M[h].cartesDuSoir.find(y => y.moment === 'fin' && !y.raison); if (!x) continue;
    parties++;
    const ecart = M.journal.buts.filter(b => b.instant < x.t).reduce((n, b) => n + (b.cote === h ? 1 : -1), 0);
    if (ecart >= 0) egalite++;
    if (M.journal.buts.some(b => b.desert && b.cote !== h && b.instant < Math.min(58.9, x.t + 3))) deserts++;
    if (M.journal.buts.some(b => b.desert && b.cote !== h && b.instant > x.t + 3 && b.instant < 58.9)) fautes.push(`soir ${R0.graine} : désert trop longtemps`);
  }
  exiger('Six patineurs : seulement quand tu tires de l\'arrière, ton filet est désert deux minutes, puis ton gardien revient', parties >= 20 && !egalite && deserts > 0 && !fautes.length, dire(fautes, `${parties} départs, ${egalite} sans retard, ${deserts} buts dans le filet désert`));
}

/* ---------- les maudites, et leur deck ---------- */
{
  const maudites = Object.keys(CARTES).filter(k => CARTES[k].sorte === 'maudite'), fautes = [];
  soirs.slice(0, 12).forEach((R0, n) => {
    const S = rouvrir(R0); S.R.maudites = { [maudites[n % maudites.length]]: 1, [maudites[(n + 1) % maudites.length]]: 1 };
    const P = preparerAuxCartes(S), h = P.humain, html = deckHtml(P, () => ''), assises = P[h].deck.cartes.slice(TAILLE_DU_DECK - 2).map(x => x.cle), M = jouerLeMatchACartes(P);
    if ((html.match(/dk-prise/g) || []).length !== 2) fautes.push(`soir ${n} : l'écran ne montre pas les deux`);
    if (M[h].maudites.length === 2) for (const x of M[h].cartesDuSoir) if (assises.includes(x.cle)) fautes.push(`soir ${n} : ${x.cle} joue à une place prise`);
  });
  exiger('chaque maudite prend une place, montrée avant le match, et la carte de cette place ne joue pas', !fautes.length, dire(fautes, '12 soirs à deux maudites'));
  const M = preparerAuxCartes(rouvrir(soirs[0])), S = M[M.humain], X = M[autre(M.humain)], ceinture = { ...S.ceinture }, mien = S.deck.cartes, ecarts = [];
  // Leur deck, une carte par situation, pour lire chaque éclaireur.
  const SEULES = { mene: 'djarena', traine: 'riposte', egal: 'hymne', domine: 'presenceenergie', grostrio: 'hommeconfiance', avantage: 'deviation', desavantage: 'degagement', zone: 'miseenjeu', brasse: 'coudetete', coupdur: 'aumonier', fin: 'couvercle' };
  const vus = (mot, attendus, { lecture = {}, aide = null, carte = false } = {}) => {
    M.lecture = { connu: 0, coach: null, ...lecture }; S.ceinture = { ...ceinture, video: 0, eclaireur: 0, ...(aide ? { [aide]: 1 } : {}) }; S.deck.cartes = carte ? [{ id: 'x', cle: 'coachchiffres' }] : mien.filter(x => x.cle !== 'coachchiffres');
    const lus = Object.entries(SEULES).filter(([, cle]) => { X.deck.cartes = [{ id: 'y', cle }]; return leursCartesVues(M).length; }).map(([k]) => k);
    if (lus.join() !== Object.keys(SEULES).filter(k => attendus.includes(k)).join() || !deckHtml(M, () => '').includes(`Leur idée ce soir : <b>${IDEES[X.deck.idee].nom.replace('\'', '&#39;')}</b>`)) ecarts.push(`${mot} : ${lus.join(', ') || 'rien'}`);
  };
  vus('personne', []);
  vus('Le vidéo', ['avantage', 'desavantage'], { aide: 'video' });
  vus('L\'éclaireur', ['fin'], { aide: 'eclaireur' });
  vus('La Tortue', ['mene', 'traine'], { lecture: { coach: 'tortue' } });
  vus('L\'Aigle', ['zone', 'fin'], { lecture: { coach: 'rapaces' } });
  vus('Le Contremaître', ['brasse', 'zone'], { lecture: { coach: 'profondeur' } });
  vus('un club déjà affronté', ['mene', 'traine', 'egal'], { lecture: { connu: 1 } });
  vus('ton rival déjà affronté', MOMENTS, { lecture: { connu: 2 } });
  vus('Le coach des chiffres', MOMENTS, { carte: true });
  exiger('leur idée se lit toujours ; leurs cartes, seulement si quelqu\'un les a vues', !ecarts.length, dire(ecarts, 'neuf façons de savoir'));
}
informer('la mesure', `${soirs.length} soirs, graines ${GRAINES.join(', ')}`);
verdict('Six cartes, une idée');
