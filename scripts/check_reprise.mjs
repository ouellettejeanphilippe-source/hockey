/*
 * LA REPRISE D'UN MATCH À CARTES (V35, tranche 1, docs/refonte-v35-beta.md § 3.6 ; JP : « Un match à cartes ne compte
 * qu'à son coup de sifflet. La graine et chaque geste se gardent à mesure dans `R.enCours`, et fermer puis rouvrir ramène
 * au même arrêt. ») Sans navigateur : le robot bâtisseur joue une run bêta (scripts/lib/run_robot.mjs) jusqu'à son premier
 * gros match ; là, la séance est copiée, et ce match se joue deux fois, au hasard de sa graine :
 *
 *   d'un trait — la suite de ses arrêts et la feuille gardée au sifflet ;
 *   coupé à chaque arrêt — la run gardée (JSON), la séance jetée, rouverte (`ouvrirSeance`), le match rejoué de `R.enCours` :
 *   le même arrêt (l'horloge, le pointage, les tirs, les cartes offertes dans leur ordre, les dés tirés) ; tant que le
 *   match est en cours, rien de la run ne bouge (ses matchs, ses jetons, le classement, les stats de tes joueurs), les
 *   gestes de Ce soir (l'affiche, le filet, l'enjeu) n'agissent pas et « Simuler » refuse ; une coupure entre le geste
 *   gardé et son tirage retombe sur l'arrêt d'après ; au sifflet, la même feuille que d'un trait.
 *
 * Et le juge se juge : une graine changée dans la sauvegarde ne retombe pas sur le même match.
 *
 *   node scripts/check_reprise.mjs          # GRAINES=2 (les graines 7 et 8 ; GRAINE0)
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun, auHasard, DONNEES } from './lib/run_robot.mjs';
import { ouvrirSeance, figer, estUnDuel, entamerLeMatch, matchACartes, noterLeGeste, resDuMatchACartes, conclure, poserLAffiche, choisirLeFilet, mettreLEnjeu, jouerLeMatch, classement } from '../js/run.js';
import { avancer } from '../js/combat.js';

const GRAINES = Number(process.env.GRAINES || 2), GRAINE0 = Number(process.env.GRAINE0 || 7);
const ARRET = new Error('le gros match est là');
const geler = S => JSON.parse(JSON.stringify(figer(S)));
const rouvrir = R => ouvrirSeance(DONNEES, JSON.parse(JSON.stringify(R)));
/* L'arrêt tel que le joueur le voit : l'horloge, le pointage, les tirs, les cartes offertes (leur clé, dans l'ordre), les dés tirés. */
const tirsDe = (M, c) => [].concat(M.journal.tirs[c]).flat(Infinity).reduce((a, b) => a + (Number(b) || 0), 0);
const arretDe = M => (M.fini ? { fini: true, p: [M.pointage.A, M.pointage.B] } : {
  h: Math.round(M.horloge * 1e4), p: [M.pointage.A, M.pointage.B], tirs: [tirsDe(M, 'A'), tirsDe(M, 'B')], o: M.attente.m[M.humain].options.map(o => o.cle), d: M.des.length,
});
/* Ce que la run compte et qu'un match en cours ne doit pas toucher. */
const laRun = S => JSON.stringify({ m: S.R.matchs.length, j: S.R.jetons, c: classement(S), st: S.R.stats, a: (S.R.archives || []).length });
/* Ce que le sifflet laisse : la dernière fiche, la dernière feuille de match gardée, les stats, les jetons. */
const auSifflet = S => JSON.stringify({ m: S.R.matchs.at(-1), a: (S.R.archives || []).at(-1), st: S.R.stats, j: S.R.jetons });

let soirs = 0, arretsVus = 0, coupures = 0;
const fautes = { arret: [], run: [], gestes: [], simuler: [], entre: [], feuille: [], graine: [] };

for (let g = GRAINE0; g < GRAINE0 + GRAINES; g++) {
  let R0 = null;
  try {
    await jouerLaRun('malin', g, { beta: true, espion: (m, S) => { if (m === 'soir' && estUnDuel(S.R.soir)) { R0 = geler(S); throw ARRET; } } });
  } catch (e) { if (e !== ARRET) throw e; }
  if (!R0) { fautes.arret.push(`graine ${g} : aucun gros match`); continue; }
  soirs++;
  const choisir = auHasard(`reprise:${g}`);

  // D'un trait.
  const Sa = rouvrir(R0), suite = [];
  entamerLeMatch(Sa, []);
  let Ma = matchACartes(Sa);
  for (let k = 0; !Ma.fini && k < 200; k++) { suite.push(arretDe(Ma)); const v = choisir(Ma, k); noterLeGeste(Sa, Ma, { carte: v }); avancer(Ma, v); }
  suite.push(arretDe(Ma));
  conclure(Sa, resDuMatchACartes(Sa, Ma));
  const trait = auSifflet(Sa);
  arretsVus += suite.length - 1;

  // Coupé à chaque arrêt.
  let Sb = rouvrir(R0);
  const avant = laRun(Sb);
  entamerLeMatch(Sb, []);
  let Mb = matchACartes(Sb);
  for (let k = 0; !Mb.fini && k < 200; k++) {
    const vu = JSON.stringify(arretDe(Mb));
    if (vu !== JSON.stringify(suite[k])) fautes.arret.push(`graine ${g}, arrêt ${k} d'un trait : ${JSON.stringify(suite[k])} · vu ${vu}`);
    // On ferme, on rouvre.
    Sb = rouvrir(geler(Sb)); Mb = matchACartes(Sb); coupures++;
    const repris = JSON.stringify(arretDe(Mb));
    if (repris !== vu || Mb.ecart) fautes.arret.push(`graine ${g}, arrêt ${k} repris : ${repris}${Mb.ecart ? ' (écart)' : ''} · avant ${vu}`);
    if (laRun(Sb) !== avant) fautes.run.push(`graine ${g}, arrêt ${k}`);
    // Les gestes de Ce soir n'agissent pas tant que le match est en cours ; « Simuler » refuse.
    const fige = JSON.stringify(geler(Sb));
    poserLAffiche(Sb, true); choisirLeFilet(Sb, 'aux'); mettreLEnjeu(Sb, true); poserLAffiche(Sb, false);
    if (JSON.stringify(geler(Sb)) !== fige) fautes.gestes.push(`graine ${g}, arrêt ${k}`);
    let refuse = false;
    try { jouerLeMatch(Sb); } catch { refuse = true; }
    if (!refuse || JSON.stringify(geler(Sb)) !== fige) fautes.simuler.push(`graine ${g}, arrêt ${k}`);
    const v = choisir(Mb, k);
    noterLeGeste(Sb, Mb, { carte: v });
    if (k === 1) {
      // Coupé entre le geste gardé et son tirage : la reprise le joue, et retombe sur l'arrêt d'après.
      const Sc = rouvrir(geler(Sb)), Mc = matchACartes(Sc);
      if (JSON.stringify(arretDe(Mc)) !== JSON.stringify(suite[k + 1])) fautes.entre.push(`graine ${g} : ${JSON.stringify(arretDe(Mc))} · attendu ${JSON.stringify(suite[k + 1])}`);
    }
    avancer(Mb, v);
  }
  conclure(Sb, resDuMatchACartes(Sb, Mb));
  if (auSifflet(Sb) !== trait) fautes.feuille.push(`graine ${g}`);
  if (Sb.R.enCours) fautes.feuille.push(`graine ${g} : R.enCours reste après le sifflet`);

  // Le juge se juge : la même sauvegarde au deuxième arrêt, sa graine changée, ne retombe pas sur le même match.
  const Sd = rouvrir(R0);
  entamerLeMatch(Sd, []);
  let Md = matchACartes(Sd);
  for (let k = 0; k < 2 && !Md.fini; k++) { const v = choisir(Md, k); noterLeGeste(Sd, Md, { carte: v }); avancer(Md, v); }
  const Rd = geler(Sd);
  Rd.enCours.graine += ':autre';
  const Me = matchACartes(rouvrir(Rd));
  if (!Me.ecart && JSON.stringify(arretDe(Me)) === JSON.stringify(suite[2])) fautes.graine.push(`graine ${g}`);
}

informer('les gros matchs', `${soirs} match(s) à cartes, ${arretsVus} arrêts, ${coupures} coupures`);
exiger('un gros match bêta par graine', soirs === GRAINES, fautes.arret.filter(x => /aucun/.test(x)).join(' · '));
exiger('fermer puis rouvrir ramène au même arrêt (l\'horloge, le pointage, les tirs, les cartes offertes, les dés)', !fautes.arret.length && arretsVus > 0, fautes.arret.slice(0, 3).join(' · '));
exiger('tant que le match est en cours, la run ne bouge pas (matchs, jetons, classement, stats)', !fautes.run.length, fautes.run.slice(0, 3).join(' · '));
exiger('les gestes de Ce soir n\'agissent pas pendant un match à cartes (l\'affiche, le filet, l\'enjeu)', !fautes.gestes.length, fautes.gestes.slice(0, 3).join(' · '));
exiger('« Simuler » refuse pendant un match à cartes', !fautes.simuler.length, fautes.simuler.slice(0, 3).join(' · '));
exiger('coupé entre le geste gardé et son tirage, on retombe sur l\'arrêt d\'après', !fautes.entre.length, fautes.entre.join(' · '));
exiger('au sifflet, la même feuille, les mêmes stats et les mêmes jetons que d\'un trait ; R.enCours retiré', !fautes.feuille.length, fautes.feuille.join(' · '));
exiger('le juge se juge : une graine changée ne retombe pas sur le même match', !fautes.graine.length, fautes.graine.join(' · '));
verdict('La reprise d\'un match à cartes');
