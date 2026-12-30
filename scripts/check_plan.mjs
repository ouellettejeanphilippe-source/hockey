/*
 * LE PLAN DE MATCH (docs/refonte-v43-plan-de-match.md ; JP, 28 déc. 2026 : *sélectionner les « cartes du match » en amont, car c'est pas
 * compréhensible pour le joueur in the game* ; sur cartes : *un plan de match*, *les 10 moments tout de suite*). Sans navigateur : les soirs du
 * malin à la bêta (scripts/lib/run_robot.mjs), leurs gros matchs compris, rejoués au match à cartes.
 *
 *   LE PLAN       douze moments ; chacun a sa carte de base, qui rejoue ; chaque carte du jeu a au moins un moment ; douze cartes posées d'office ;
 *   LES SITUATIONS (JP, 30 déc. 2026 : *des vraies situations où un coach réagirait*) sont vraies quand leur carte part ; l'effet suit les cotes ;
 *   IL SE JOUE    chaque carte partie est celle posée à son moment ; « une fois », c'est une fois ; celle qui ne part pas dit pourquoi ;
 *   LE JOUEUR     (JP : *un moyen de privilégier un joueur*) celui que tu nommes la joue, sauf blessé ou puni ;
 *   IL RESTE      ton choix tient d'un match à l'autre et dans la sauvegarde ; une carte à la mauvaise place est refusée ;
 *   LE MATCH      le même soir et le même plan donnent le même match ; lire le plan ne tire aucun dé ; rien de la run ne bouge avant le sifflet ;
 *   LES MAUDITES  chacune prend un moment du soir, montré avant le match, et ta carte n'y part pas ;
 *   LEUR PLAN     se lit seulement si quelqu'un l'a vu : chaque éclaireur montre ses moments, et rien d'autre ;
 *   LE LOCAL      répond à ce qu'il a vu : son banc ferme ou envoie son monde contre une attaque plus souvent que le visiteur ;
 *   LE SOIR       a les mêmes moments et les mêmes lancées, simulé ou aux cartes ; un dos-à-dos est éreintant, un gros match jamais ;
 *   LES DOUZE     moments voient tous partir des cartes ; une carte qui suit quelqu'un pèse sur SON trio (30 déc. 2026) ;
 *   L'ÉLAN        perd la moitié à chaque demi-vie, reste entre −100 et 100, et un but le pousse vers celui qui marque ;
 *   À L'ÉCRAN     douze rangées et chaque feuille de choix sans trou, la plus forte en premier.
 *
 *   node scripts/check_plan.mjs          # GRAINES=7,11,13 ; SOIRS=14 par run
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { soirsDuMalin, rouvrir, planAuHasard } from './lib/run_robot.mjs';
import { figer, preparerAuxCartes, matchACartes, resDuMatchACartes, conclure, jouerLeMatch, estUnDuel, classement } from '../js/run.js';
import { CARTES, REGLE, MOMENTS_DU_PLAN, poserAuPlan, CARTE_DU_MOMENT, ELAN, elanDe, vaAuMoment, momentsMaudits, porteursAuPlan, leurCarte, jouerLeMatchACartes, usageDe, nomCourt } from '../js/combat.js';
import { planHtml, choixHtml, gestesDuPlan, colonnesDuPlan } from '../js/plan.js';
import { esc } from '../js/util.js';
import { getPlayerKey } from '../js/sim.js';

const GRAINES = (process.env.GRAINES || '7,11,13').split(',').map(Number), SOIRS = Number(process.env.SOIRS || 14);
const MOMENTS = Object.keys(MOMENTS_DU_PLAN), CLES = Object.keys(CARTES).filter(k => CARTES[k].sorte !== 'maudite');
const autre = c => (c === 'A' ? 'B' : 'A'), dire = (l, bon) => l.slice(0, 4).join(' ; ') || bon;
const soirs = [];
for (const g of GRAINES) soirs.push(...await soirsDuMalin(g, SOIRS), ...await soirsDuMalin(g, 1, S => estUnDuel(S.R.soir)), ...await soirsDuMalin(g, 1, S => !estUnDuel(S.R.soir) && S.R.soir.dos));

/* ---------- le plan ---------- */
{
  const sans = MOMENTS.filter(k => !vaAuMoment(CARTE_DU_MOMENT[k], k) || (k !== 'fin' && usageDe(CARTE_DU_MOMENT[k]) === 'unefois')), nulle = CLES.filter(c => !MOMENTS.some(k => vaAuMoment(c, k)));
  exiger('douze moments, chacun avec une carte de base, qui rejoue (sauf la fin, qui vient une fois)', MOMENTS.length === 12 && !sans.length, dire(sans, MOMENTS.map(k => `${MOMENTS_DU_PLAN[k].nom} : ${CARTES[CARTE_DU_MOMENT[k]].nom}`).join(' · ')));
  exiger('chaque carte du jeu a au moins un moment où se poser', !nulle.length, dire(nulle, `${CLES.length} cartes`));
}

/* ---------- les soirs joués ---------- */
const mal = { vide: [], place: [], fois: [], muette: [], pareil: [], lire: [], run: [], maudites: [], ecran: [], soir: [], dos: [], elan: [], but: [], situation: [], cotes: [] };
const SITUATIONS = ['mene', 'traine', 'egal', 'coupdur', 'domine', 'sanstir', 'grostrio'], situations = {}, heures = [];
const departs = Object.fromEntries(MOMENTS.map(k => [k, 0])), suivis = { bon: 0, mal: [] }, SUIVEURS = ['ombre', 'couvrir', 'hommeconfiance'].map(k => CARTES[k].nom);
let forces = 0;
let parties = 0, retenues = 0, uneFois = 0, duels = 0, dos = 0, buts = 0;
const banc = { local: [0, 0], visiteur: [0, 0] }, REPONSES = ['ombre', 'bloc', 'ferme', 'unite'];
const issue = M => JSON.stringify([M.pointage, M.des.length, M.horloge, M.lignes.length]);
const laRun = S => JSON.stringify([S.R.matchs.length, S.R.jetons, classement(S), S.R.stats, S.R.plan || null]);
soirs.forEach((R0, n) => {
  const S = rouvrir(R0), avant = laRun(S), P = preparerAuxCartes(S), h = P.humain;
  if (MOMENTS.some(k => !P[h].plan[k] || !P[autre(h)].plan[k])) mal.vide.push(`soir ${n}`);
  // L'écran lit tout le plan, chaque feuille ouverte ; le match qui suit est celui du même soir jamais lu.
  const html = [planHtml(P, () => ''), ...MOMENTS.map(k => choixHtml(P, { k }, () => ''))];
  if ((html[0].match(/class="pm-rang"/g) || []).length !== 12 || html.some(x => /undefined|NaN|\[object/.test(x))) mal.ecran.push(`soir ${n}`);
  const M = jouerLeMatchACartes(P), N = matchACartes(rouvrir(R0));
  if (laRun(S) !== avant) mal.run.push(`soir ${n}`);
  if (issue(M) !== issue(N)) mal.lire.push(`soir ${n}`);
  if (issue(N) !== issue(matchACartes(rouvrir(R0)))) mal.pareil.push(`soir ${n}`);
  for (const c of ['A', 'B']) {
    const jouees = {};
    for (const x of M[c].planJoue) {
      const posee = P[c].plan[x.moment];
      if (!posee || posee.cle !== x.cle) mal.place.push(`${x.cle} à ${x.moment}`);
      if (x.raison !== undefined && !x.raison) mal.muette.push(x.cle);
      if (x.raison) { retenues++; continue; }
      parties++; departs[x.moment]++;
      if (!x.rendue && usageDe(x.cle) === 'unefois') { uneFois++; jouees[x.carte.id] = (jouees[x.carte.id] || 0) + 1; if (jouees[x.carte.id] > 1 && !(M[c].jouees.polissage > 0)) mal.fois.push(`soir ${n} : ${x.cle} ${jouees[x.carte.id]} fois`); }
    }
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
  // L'effet selon les cotes : du même plan, celui qui défend le mieux pèse au moins autant avec L'ombre.
  { const L = porteursAuPlan(P, h, 'ombre').map(x => [x.op.lecture[0][1], x.op.effets[0].k]).sort((a, b) => a[0] - b[0]); L.forEach((x, i) => { if (i && x[1] > L[i - 1][1]) mal.cotes.push(`soir ${n}`); if (i && x[0] > L[i - 1][0] && x[1] < L[i - 1][1]) forces++; }); }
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
exiger('avant chaque match, les deux clubs ont une carte à chacun des douze moments', !mal.vide.length, dire(mal.vide, `${soirs.length} soirs`));
exiger('chaque carte qui part est celle posée à son moment', !mal.place.length && parties > 0, dire(mal.place, `${parties} cartes parties, ${(parties / soirs.length / 2).toFixed(1)} par club et par match`));
exiger('chacun des douze moments voit partir des cartes', MOMENTS.every(k => departs[k] > 0), MOMENTS.map(k => `${k} ${(departs[k] / soirs.length / 2).toFixed(1)}`).join(' · '));
exiger('L\'ombre, Couvrir et Le Two-way pèsent sur le trio de celui qu\'ils suivent', suivis.bon > 20 && !suivis.mal.length, dire(suivis.mal, `${suivis.bon} posées`));
exiger('une carte « une fois » ne part qu\'une fois par match', !mal.fois.length && uneFois > 0, dire(mal.fois, `${uneFois} parties`));
exiger('chaque situation est vraie quand sa carte part, une fois par période, jamais à la mise en jeu', !mal.situation.length && SITUATIONS.every(g => situations[g] > 0), dire(mal.situation, SITUATIONS.map(g => `${g} ${(situations[g] / soirs.length / 2).toFixed(1)}`).join(' · ')));
exiger('l\'heure du pointage n\'est jamais la même : étalée sur cinq minutes au moins', Math.max(...heures) - Math.min(...heures) >= 5, `de ${Math.min(...heures).toFixed(1)} à ${Math.max(...heures).toFixed(1)} min`);
exiger('L\'ombre d\'un meilleur défenseur pèse plus, jamais moins', !mal.cotes.length && forces > 20, dire(mal.cotes, `${forces} fois plus fort`));
exiger('une carte qui ne part pas dit pourquoi', !mal.muette.length, dire(mal.muette, `${retenues} retenues`));
exiger('le même soir et le même plan donnent le même match', !mal.pareil.length, dire(mal.pareil));
exiger('lire le plan et ouvrir ses douze feuilles ne change rien au match', !mal.lire.length, dire(mal.lire));
exiger('rien de la run ne bouge avant que le match se conclue', !mal.run.length, dire(mal.run));
exiger('le plan et ses douze feuilles se dessinent sans trou', !mal.ecran.length, dire(mal.ecran));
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
    for (const k of MOMENTS) { const x = P[h].plan[k], l = porteursAuPlan(P, h, x.cle); if (l.length < 2) continue; const p = l[l.length - 1].p; voulus[k] = getPlayerKey(p); poserAuPlan(S, k, x.cle, voulus[k], 2); }
    const M = matchACartes(S), absents = new Set([...M.blessures.map(b => b.joueur), ...M.cachot.map(b => b.joueur), ...M.journal.punitions.flatMap(p => [p.joueur, p.coupable])].filter(Boolean).map(getPlayerKey));
    for (const x of M[h].planJoue) if (!x.raison && x.qui && voulus[x.moment] && M[h].plan[x.moment].cle === x.cle) { nommes++; if (getPlayerKey(x.qui) === voulus[x.moment]) lui++; else if (!absents.has(voulus[x.moment])) faux.push(`soir ${n}, ${x.moment} : ${x.cle}`); }
  });
  exiger('le joueur que tu nommes joue sa carte, sauf blessé ou puni ce soir-là', nommes > 50 && !faux.length, dire(faux, `${lui} fois sur ${nommes}`));
}

/* ---------- le plan de gauche est celui qui partira ---------- */
{
  const S = rouvrir(soirs[0]), V = { largeur: 'large' }, mug = () => '';
  S.R.plan = { marque: { cle: 'sortie' }, egal: { cle: 'entree' } };
  let M = preparerAuxCartes(S), gardes = 0;
  const h = M.humain, G = gestesDuPlan(() => V, () => M, () => S.R, () => { gardes++; M = preparerAuxCartes(S); });
  const avant = laRun(S), premier = JSON.stringify(M[h].plan);
  G['plan-moment']('egal'); G['plan-carte']('sortie');
  const vue = colonnesDuPlan(M, V, mug), apres = JSON.stringify(V.vu.apres);
  const annonce = `Change aussi : Tu mènes (${esc(CARTES[V.vu.apres.marque.cle].nom)})`;
  const dit = vue.choix.includes(annonce) && choixHtml(M, V.vu, mug).includes(annonce) && vue.liste.includes('Modifié') && !V.vu.poses.marque;
  G['plan-fermer']();
  exiger('La sortie reprise à égalité annonce son départ de « Tu mènes » ; annuler ne touche ni au match ni à la run', dit && !gardes && !V.vu && laRun(S) === avant && JSON.stringify(M[h].plan) === premier, vue.choix.match(/Change aussi : [^<]*/)?.[0] || 'avertissement absent');
  G['plan-carte']('sortie'); G['plan-garder']();
  exiger('chaque carte et chaque porteur annoncés sont ceux du match préparé de nouveau', gardes === 1 && apres === JSON.stringify(M[h].plan) && !S.R.plan.marque && S.R.plan.egal.cle === 'sortie', JSON.stringify(S.R.plan));
  const k = MOMENTS.find(m => porteursAuPlan(M, h, M[h].plan[m].cle).length > 1), x = M[h].plan[k];
  const qui = getPlayerKey(porteursAuPlan(M, h, x.cle).find(y => getPlayerKey(y.p) !== x.qui).p);
  G['plan-moment'](k); G['plan-qui'](qui); G['plan-carte'](x.cle); G['plan-garder'](); G['plan-carte'](x.cle);
  exiger('retoucher la carte laisse le joueur nommé et ne redemande pas de confirmer', !V.vu && gardes === 2 && S.R.plan[k].qui === qui && M[h].plan[k].qui === qui, qui);
  const c = autre(h), eux = M[c], m = MOMENTS.find(k => eux.plan[k].qui);
  const p = [...eux.U.F.flat(), ...eux.U.D.flat()].find(p => getPlayerKey(p) === eux.plan[m].qui);
  M.intentions = null; M.lecture = { connu: 2 };
  const ligne = choixHtml(M, { k: m }, mug, true).match(/class="pm-eux">(.+?)<\/small>/)?.[1];
  M.intentions = { [c]: () => { throw new Error('Lire le plan ne doit pas jouer leur intention'); } };
  const duel = ['marque', 'contre', 'egal'].every(k => choixHtml(M, { k }, mug, true).includes('Leur intention remplace leur carte'));
  exiger('leur porteur vient de leur club ; en duel, leur intention remplace leurs trois cartes de pointage, et la lire ne la joue pas', duel && ligne === `Leur carte : <b>${esc(CARTES[eux.plan[m].cle].nom)}</b> · ${esc(nomCourt(p))}`, ligne);
  // Sans porteur pour L'ombre, le coach peut laisser « Tu mènes » vide.
  delete M[h].plan.marque;
  G['plan-moment']('marque');
  const vide = colonnesDuPlan(M, V, mug), feuille = choixHtml(M, { k: 'marque' }, mug);
  G['plan-carte'](CARTE_DU_MOMENT.marque);
  exiger('Un moment vide s’ouvre des deux côtés et permet de proposer la carte de base sans la signer', vide.liste.includes('Choisir une carte')
    && vide.choix.includes('Tu mènes') && feuille.includes('Retour au plan') && V.vu?.apres.marque.cle === CARTE_DU_MOMENT.marque && gardes === 2);
  G['plan-fermer']();
  const maudite = Object.keys(CARTES).find(cle => CARTES[cle].sorte === 'maudite');
  M[h].maudits = { marque: maudite };
  const libre = colonnesDuPlan(M, {}, mug).actif;
  M[h].maudits = Object.fromEntries(MOMENTS.map(k => [k, maudite]));
  const prises = colonnesDuPlan(M, V, mug);
  exiger('la première carte libre s’ouvre, même si « Tu mènes » est prise ; douze maudites laissent le plan lisible', libre === 'contre' && !prises.actif && (prises.liste.match(/pm-prise/g) || []).length === 12, libre);
}

/* ---------- il reste ---------- */
{
  const S = rouvrir(soirs[0]), P = preparerAuxCartes(S), h = P.humain, k = MOMENTS.find(m => porteursAuPlan(P, h, P[h].plan[m].cle).length > 1), cle = P[h].plan[k].cle, qui = getPlayerKey(porteursAuPlan(P, h, cle)[1].p);
  const mauvaise = CLES.find(c => !vaAuMoment(c, 'marque')), refus = !poserAuPlan(S, 'marque', mauvaise) && !poserAuPlan(S, 'nullepart', cle);
  poserAuPlan(S, k, cle, qui, 2);
  conclure(S, resDuMatchACartes(S, matchACartes(S)));
  const R1 = JSON.parse(JSON.stringify(figer(S)));
  exiger('ton choix reste d\'un match à l\'autre et dans la sauvegarde ; une carte à la mauvaise place est refusée', refus && JSON.stringify(R1.plan) === JSON.stringify({ [k]: { cle, qui } }) && !('enCours' in R1), JSON.stringify(R1.plan));
  // Un exemplaire de trop quitte l'autre moment où il était.
  const deux = CLES.find(c => vaAuMoment(c, 'marque') && vaAuMoment(c, 'contre')); S.R.plan = {}; poserAuPlan(S, 'marque', deux, null, 1); poserAuPlan(S, 'contre', deux, null, 1);
  exiger('une carte que tu n\'as qu\'une fois quitte son ancien moment', !S.R.plan.marque && S.R.plan.contre.cle === deux, `${CARTES[deux].nom}`);
  let casse = 0; for (const [n, R0] of soirs.entries()) { const T = rouvrir(R0); planAuHasard(T, `plan:${n}`); if (!matchACartes(T).fini) casse++; }
  exiger('n\'importe quel plan se joue jusqu\'au sifflet', !casse, `${soirs.length} plans au hasard`);
}

/* ---------- Six patineurs : le gardien sort pour vrai, deux minutes, à un but de retard ---------- */
{
  let parties = 0, egalite = 0, deserts = 0; const fautes = [];
  for (let k = 0; k < 40 && parties < 60; k++) for (const R0 of soirs) {
    const P = preparerAuxCartes(rouvrir(R0)), h = P.humain; P.graine += `:six${k}`; P[h].plan.fin = { id: `${h}:fin`, cle: 'gardiensorti', compte: 3 };
    const M = jouerLeMatchACartes(P), x = M[h].planJoue.find(y => y.moment === 'fin' && !y.raison); if (!x) continue;
    parties++;
    const ecart = M.journal.buts.filter(b => b.instant < x.t).reduce((n, b) => n + (b.cote === h ? 1 : -1), 0);
    if (ecart >= 0) egalite++;
    if (M.journal.buts.some(b => b.desert && b.cote !== h && b.instant < Math.min(58.9, x.t + 3))) deserts++;
    if (M.journal.buts.some(b => b.desert && b.cote !== h && b.instant > x.t + 3 && b.instant < 58.9)) fautes.push(`soir ${R0.graine} : désert trop longtemps`);
  }
  exiger('Six patineurs : seulement quand tu tires de l\'arrière, ton filet est désert deux minutes, puis ton gardien revient', parties >= 20 && !egalite && deserts > 0 && !fautes.length, dire(fautes, `${parties} départs, ${egalite} sans retard, ${deserts} buts dans le filet désert`));
}

/* ---------- les maudites, et leur plan ---------- */
{
  const maudites = Object.keys(CARTES).filter(k => CARTES[k].sorte === 'maudite'), fautes = [];
  soirs.slice(0, 12).forEach((R0, n) => {
    const S = rouvrir(R0); S.R.maudites = { [maudites[n % maudites.length]]: 1, [maudites[(n + 1) % maudites.length]]: 1 };
    const P = preparerAuxCartes(S), h = P.humain, pris = Object.keys(P[h].maudits), html = planHtml(P, () => ''), avant = { ...P[h].maudits }, M = jouerLeMatchACartes(P);
    if (pris.length !== 2 || (html.match(/pm-prise/g) || []).length !== 2) fautes.push(`soir ${n} : ${pris.length} moments pris`);
    for (const x of M[h].planJoue) if (avant[x.moment] && M[h].maudits[x.moment]) fautes.push(`soir ${n} : ${x.cle} part à un moment pris`);
  });
  const g = momentsMaudits('essai', [maudites[0]]);
  exiger('chaque maudite prend un moment, montré avant le match, et ta carte n\'y part pas', !fautes.length && JSON.stringify(g) === JSON.stringify(momentsMaudits('essai', [maudites[0]])), dire(fautes, '12 soirs à deux maudites'));
  const M = preparerAuxCartes(rouvrir(soirs[0])), S = M[M.humain], ceinture = { ...S.ceinture }, plan = S.plan, ecarts = [];
  const vus = (mot, attendus, { lecture = {}, aide = null, carte = false } = {}) => {
    M.lecture = { connu: 0, coach: null, ...lecture }; S.ceinture = { ...ceinture, video: 0, eclaireur: 0, ...(aide ? { [aide]: 1 } : {}) }; S.plan = { ...plan, egal: { cle: carte ? 'coachchiffres' : CARTE_DU_MOMENT.egal } };
    const lus = MOMENTS.filter(k => leurCarte(M, k)); if (lus.join() !== MOMENTS.filter(k => attendus.includes(k)).join()) ecarts.push(`${mot} : ${lus.join(', ') || 'rien'}`);
  };
  vus('personne', []);
  vus('Le vidéo', ['avantage', 'desavantage'], { aide: 'video' });
  vus('L\'éclaireur', ['fin'], { aide: 'eclaireur' });
  vus('La Tortue', ['marque', 'contre'], { lecture: { coach: 'tortue' } });
  vus('L\'Aigle', ['zone', 'fin'], { lecture: { coach: 'rapaces' } });
  vus('Le Contremaître', ['brasse', 'zone'], { lecture: { coach: 'profondeur' } });
  vus('un club déjà affronté', ['marque', 'contre', 'egal'], { lecture: { connu: 1 } });
  vus('ton rival déjà affronté', MOMENTS, { lecture: { connu: 2 } });
  vus('Le coach des chiffres', MOMENTS, { carte: true });
  exiger('leur plan se lit seulement si quelqu\'un l\'a vu, chacun ses moments', !ecarts.length, dire(ecarts, 'neuf façons de savoir'));
}
informer('la mesure', `${soirs.length} soirs, graines ${GRAINES.join(', ')}`);
verdict('Le plan de match');
