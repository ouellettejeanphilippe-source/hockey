/*
 * FINIR LA SAISON (JP, 22 déc. 2026, sur carte : *comme « Simuler » chaque soir*). Des runs jouées par le robot « chiffre »
 * (scripts/lib/run_robot.mjs), dans La saison et dans la bêta, gardées en route et rouvertes de leur sauvegarde :
 *
 *   le saut     js/run.js `pasDuSaut` (`finirLaSaison` quand les séries sont hors d'atteinte) ;
 *   les gestes  ce que l'écran fait (js/run-jeu.js, ses GESTES) quand on touche soir après soir le bouton qui ne prend rien
 *               — la vue du quart lue, ta chance comptée en tranches comme « Ce soir » la compte, « Simuler » (« Au
 *               combat » ; un gros match de la bêta : « Mise en jeu » sans carte à chaque arrêt), « Personne » au
 *               ballottage, « Continuer », « Passer » à la pièce et aux portes (« Ne rien garder » à une pochette), le
 *               bilan, « Continuer » au marché. Écrits d'après les gestes, pas d'après le saut.
 *
 * 1. De la mi-saison (match 41) jusqu'aux séries ou à la fin, les deux donnent la même sauvegarde, octet pour octet : deux
 *    quarts entiers, leurs bilans, leurs marchés, leurs portes. 2. À ce soir-là, une place encore possible : `finirLaSaison`
 *    ne fait rien. 3. Les séries hors d'atteinte : un club du robot les rate rarement sans être congédié (2 runs du malin sur
 *    256, le 22 déc. 2026), alors la sauvegarde du match 66 est rouverte avec ta fiche à zéro point — `seriesPerdues` le
 *    voit, le saut va au bout de la run et rend la même sauvegarde que les gestes. 4. Sur chaque run jouée jusqu'au bout par
 *    le robot, jamais le saut n'est offert à un club qui finit dans les seize.
 *
 *   node scripts/check_finir.mjs            (GRAINES=3 par mode)
 */
import fs from 'node:fs';
import { jouerLaRun, DONNEES } from './lib/run_robot.mjs';
import {
  RUN, CLUB, ouvrirSeance, figer, seriesPerdues, finirLaSaison, pasDuSaut, lireLeQuart, chanceCeSoir, ecrireLaChance, ouvrirLeBallottage, reclamer,
  jouerLeMatch, conclure, continuer, pieceReglee, passerLesPortes, apresLesPortes, apresLeBilan, quitterLeMarche, estUnDuel,
  entamerLeMatch, paquetDuMatch, matchACartes, noterLeGeste, resDuMatchACartes,
} from '../js/run.js';
import { avancer } from '../js/combat.js';
import { chargerOrigines } from '../js/origines.js';

const GRAINES = Number(process.env.GRAINES || 3);
let echecs = 0, faites = 0;
const dire = (ok, quoi, detail = '') => { faites++; if (!ok) echecs++; console.log(`  ${ok ? '✓' : '✗'} ${quoi.padEnd(96)} ${detail}`); };
const copie = x => JSON.parse(JSON.stringify(x));
const ecart = (a, b) => { let k = 0; while (a[k] === b[k]) k++; return `« ${a.slice(Math.max(0, k - 50), k + 30)} »`; };

/* Ce que l'écran fait, geste par geste, sans rien prendre, jusqu'aux séries ou à la fin. */
function auxGestes(S) {
  for (let garde = 0; garde < 4000; garde++) {
    const R = S.R;
    if (R.phase === 'fin' || R.series) return;
    if (R.phase === 'bureau') {
      if (!R.quart.lu) { lireLeQuart(S); continue; }          // la vue du quart, refermée (geste `vue`)
      if (!R.soir.chance) {                                     // compterLaChance : 4 tranches de 30
        let v = 0, n = 0;
        for (let k = 0; k < 4; k++) { const r = chanceCeSoir(S, { n: 30, tranche: k }); v += r.v; n += r.n; }
        ecrireLaChance(S, { v, n });
      }
      if (ouvrirLeBallottage(S, { match: true })) continue;    // `jouer` : le trou d'abord
      if (R.cartes && estUnDuel(R.soir)) {                      // `jouer-cartes` : « Mise en jeu » sans carte, chaque arrêt
        entamerLeMatch(S, paquetDuMatch(R), R.charges || {});
        const M = matchACartes(S);
        while (!M.fini) { noterLeGeste(S, M, { carte: 'coach' }); avancer(M, 'coach'); }
        conclure(S, resDuMatchACartes(S, M));
      } else conclure(S, jouerLeMatch(S));                       // `jouer` : lancerLeMatch
    } else if (R.phase === 'ballottage') reclamer(S, null);    // « Personne »
    else if (R.phase === 'resultat') continuer(S);
    else if (R.phase === 'piece') pieceReglee(S);              // `piece-passee`
    else if (R.phase === 'portes') { if (!R.portes.pochette) passerLesPortes(S); apresLesPortes(S); }   // `passer`, `rien-signer`
    else if (R.phase === 'bilan') apresLeBilan(S);              // `apres-bilan`
    else if (R.phase === 'marche') quitterLeMarche(S);          // `quitter-marche`
    else throw new Error(`phase ${R.phase}`);
  }
  throw new Error('les gestes ne finissent pas');
}
/* Les deux suites d'une même sauvegarde : rend [le saut, les gestes]. */
function lesDeux(save, saut) {
  const A = ouvrirSeance(DONNEES, copie(save)), B = ouvrirSeance(DONNEES, copie(save));
  const pas = saut(A);
  auxGestes(B);
  return { A, B, pas, a: JSON.stringify(figer(A)), b: JSON.stringify(figer(B)) };
}
/* Ta fiche à zéro point, les mêmes matchs joués : seize clubs devant toi, hors d'atteinte. */
function horsDAtteinte(save) {
  const s = copie(save), f = s.ligue.fiches[0], joues = f[0] + f[1] + f[2];
  f[0] = 0; f[1] = joues; f[2] = 0; if (f[CLUB.VP] != null) f[CLUB.VP] = 0;
  return s;
}

await chargerOrigines(JSON.parse(fs.readFileSync(new URL('../data/origines.json', import.meta.url), 'utf8')));
const t0 = Date.now();
for (const beta of [false, true]) {
  const mode = beta ? 'la bêta' : 'La saison';
  const r1 = { n: 0, pareils: 0, soirs: 0, ecarts: [] }, r2 = { n: 0, rien: 0 }, r3 = { n: 0, vus: 0, fins: {}, pareils: 0, soirs: 0, coeurs: 0, jetons: 0, ecarts: [] };
  let offertsDedans = 0, offerts = 0, jouees = 0;
  // Hors d'atteinte (3.) se lit sur une run qui atteint le match 66 : dans la bêta, le robot est souvent congédié avant (les 2 runs de
  // GRAINES=2, le 22 déc. 2026). Sans une, les graines suivantes, une à la fois, jusqu'à la première qui y arrive (au plus PLUS).
  const PLUS = 12;
  for (let g = 1; g <= GRAINES || (r3.n === 0 && g <= GRAINES + PLUS); g++) {
    let mi = null, tard = null, perdu = false; jouees++;
    const r = await jouerLaRun('chiffre', 7100 + g, { beta, espion: (m, S) => {
      const R = S.R;
      if (m !== 'bureau' || R.phase !== 'bureau' || !R.soir || R.enCours || R.series) return;
      if (seriesPerdues(S)) perdu = true;
      if (!mi && R.matchs.length >= 41 && !seriesPerdues(S)) mi = copie(figer(S));
      if (!tard && R.matchs.length >= 66) tard = copie(figer(S));
    } });
    if (perdu) { offerts++; if (r.fin.cause === 'serie' || r.fin.cause === 'coupe') offertsDedans++; }
    if (mi) {
      // 1. le saut pas à pas contre les gestes, de la mi-saison aux séries ou à la fin
      const x = lesDeux(mi, S => { let n = 0; while (n < 4000 && pasDuSaut(S)) n++; return n; });
      r1.n++; r1.soirs += x.A.R.matchs.length - mi.matchs.length;
      if (x.a === x.b) r1.pareils++; else r1.ecarts.push(`graine ${7100 + g} : ${ecart(x.a, x.b)}`);
      // 2. une place encore possible : rien
      const S = ouvrirSeance(DONNEES, copie(mi)), avant = JSON.stringify(figer(S));
      r2.n++; if (!seriesPerdues(S) && finirLaSaison(S) === 0 && JSON.stringify(figer(S)) === avant) r2.rien++;
    }
    if (tard) {
      // 3. hors d'atteinte : le saut entier
      const save = horsDAtteinte(tard), vu = seriesPerdues(ouvrirSeance(DONNEES, copie(save)));
      r3.n++; if (vu) r3.vus++;
      const c0 = save.coeurs, j0 = save.jetons, x = lesDeux(save, finirLaSaison);
      r3.fins[x.A.R.phase === 'fin' ? x.A.R.fin.cause : x.A.R.phase] = (r3.fins[x.A.R.phase === 'fin' ? x.A.R.fin.cause : x.A.R.phase] || 0) + 1;
      r3.soirs += x.A.R.matchs.length - save.matchs.length; r3.coeurs += c0 - x.A.R.coeurs; r3.jetons += x.A.R.jetons - j0;
      if (x.pas > 0 && x.a === x.b) r3.pareils++; else r3.ecarts.push(`graine ${7100 + g} : ${x.pas} pas ; ${ecart(x.a, x.b)}`);
    }
  }
  console.log(`\n${mode} : ${jouees} runs du robot « chiffre »`);
  dire(r1.n >= 1 && r1.pareils === r1.n, `${mode} : de la mi-saison au bout, le saut pas à pas donne la sauvegarde des gestes`, `${r1.pareils} sur ${r1.n}, ${r1.n ? Math.round(r1.soirs / r1.n) : 0} matchs chacune${r1.ecarts.length ? ` ; ${r1.ecarts[0]}` : ''}`);
  dire(r2.n >= 1 && r2.rien === r2.n, `${mode} : une place encore possible, « Finir la saison » ne fait rien`, `${r2.rien} sur ${r2.n}`);
  dire(r3.n >= 1 && r3.vus === r3.n, `${mode} : ta fiche à zéro au match 66, les séries sont dites hors d'atteinte`, `${r3.vus} sur ${r3.n}`);
  dire(r3.n >= 1 && r3.pareils === r3.n, `${mode} : hors d'atteinte, le saut entier donne la sauvegarde de « Simuler » touché soir après soir`, `${r3.pareils} sur ${r3.n}${r3.ecarts.length ? ` ; ${r3.ecarts[0]}` : ''}`);
  dire(Object.keys(r3.fins).every(k => k === 'saison' || k === 'congedie'), `${mode} : le saut va au bout de la run, jamais aux séries`, Object.entries(r3.fins).map(([k, n]) => `${k} ${n}`).join(', '));
  dire(offertsDedans === 0, `${mode} : jamais offert à une run qui finit dans les seize (le robot jouant la suite)`, `${offertsDedans} ; offert à ${offerts} run${offerts > 1 ? 's' : ''} sur ${jouees}`);
  console.log(`  · ${mode} : hors d'atteinte au match 66, ${r3.n ? Math.round(r3.soirs / r3.n) : 0} matchs sautés, ${r3.n ? (r3.coeurs / r3.n).toFixed(1) : 0} cœur perdu et ${r3.n ? Math.round(r3.jetons / r3.n) : 0} jetons gagnés par run`);
}
console.log(`\n  ${echecs ? `${echecs} vérification${echecs > 1 ? 's' : ''} en échec.` : `${faites} vérifications, toutes vertes.`} (${Math.round((Date.now() - t0) / 1000)} s)`);
process.exit(echecs ? 1 : 0);
