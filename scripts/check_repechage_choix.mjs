/*
 * LE CHOIX AU REPÊCHAGE (JP, 22 déc. 2026 : *garder le handicap, rendre le choix*). Pour chaque graine, une run 1 (le
 * cartable vide : dix-sept fournis au plancher) puis une run 2 (son cartable fait des vingt-trois de la run 1, à plein
 * salaire), jouées par le malin (scripts/lib/run_robot.mjs), dans La saison et dans la bêta. À chaque tour du repêchage :
 * au moins deux joueurs que tu peux vraiment payer, sous le budget du tour (`budgetDuTour`), le
 * secours compris. « Ta chance » aux cinq premiers soirs se lit (la run 2 reste sous la run 1 : mesuré sur 32 graines le
 * 22 déc., 44 % contre 51 % ; ici, trop peu de graines pour le juger).
 *
 *   node scripts/check_repechage_choix.mjs            (GRAINES=2 par mode)
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun } from './lib/run_robot.mjs';
import { chanceCeSoir, budgetDuTour, vestiaireDuRepechage, effectifDe, prixDe } from '../js/run.js';
import { controleDuMeta } from '../js/rogue.js';
import { getPlayerKey } from '../js/sim.js';

const GRAINES = Number(process.env.GRAINES || 2), CHOIX = 2;   // la règle de JP, pas une valeur lue du jeu
for (const beta of [false, true]) {
  const mode = beta ? 'la bêta' : 'La saison', T = { 1: { tours: 0, courts: [], secours: 0, chances: [] }, 2: { tours: 0, courts: [], secours: 0, chances: [] } };
  for (let g = 0; g < GRAINES; g++) {
    const espion = run => (m, S) => {
      const R = S.R;
      if (m === 'soir' && R.matchs.length < 5 && R.soir) { const c = chanceCeSoir(S, { n: 60 }); T[run].chances.push(c.v / c.n); }
      if (m !== 'repeche' || R.phase !== 'repechage' || !R.rep) return;
      const max = budgetDuTour(S), payables = vestiaireDuRepechage(S).filter(x => x.tient && prixDe(S, x.p) <= max).length;
      T[run].tours++; if (R.rep.secours) T[run].secours++;
      if (payables < CHOIX) T[run].courts.push(`graine ${g}, tour ${R.rep.tour + 1} : ${payables}`);
    };
    const r1 = await jouerLaRun('malin', g, { beta, depart: true, controle: controleDuMeta({}), espion: espion(1) });
    await jouerLaRun('malin', g, { beta, depart: true, controle: controleDuMeta({ runs: 1 }), cartable: effectifDe(r1.S).map(getPlayerKey), numero: 2, espion: espion(2) });
  }
  for (const run of [1, 2]) {
    const x = T[run], moy = x.chances.length ? Math.round(100 * x.chances.reduce((a, b) => a + b, 0) / x.chances.length) : 0;
    exiger(`${mode}, run ${run} : chaque tour du repêchage offre au moins ${CHOIX} joueurs que tu peux payer`, x.tours > 0 && !x.courts.length, `${x.tours - x.courts.length} tours sur ${x.tours}${x.secours ? ` (${x.secours} au secours)` : ''}${x.courts.length ? ` ; ${x.courts[0]}` : ''}`);
    informer(`${mode}, run ${run} : « Ta chance » aux cinq premiers soirs`, `${moy} % en moyenne sur ${x.chances.length} soirs`);
  }
}
verdict();
