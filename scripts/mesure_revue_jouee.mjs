/*
 * LA RUN 2, APRÈS LA REVUE JOUÉE (21 déc. 2026). Pour chaque graine, une première run (le cartable vide : dix-sept fournis au plancher), puis
 * une deuxième, son cartable fait des vingt-trois joueurs de la première, le même contrôle d'un club neuf (`controleDuMeta`) : « Ta chance »
 * aux cinq premiers soirs de chacune (`chanceCeSoir`), et les tours du repêchage de la run 2 (ce que le tour peut dépenser, combien de
 * joueurs y tiennent). La mesure (a), la main qui se bloque, est partie avec la main (V43).
 *
 *   GRAINES=32 node scripts/mesure_revue_jouee.mjs
 */
import { informer, verdict } from './verdict.mjs';
import { jouerLaRun } from './lib/run_robot.mjs';
import { chanceCeSoir, budgetDuTour, vestiaireDuRepechage, effectifDe } from '../js/run.js';
import { controleDuMeta } from '../js/rogue.js';
import { getPlayerKey } from '../js/sim.js';

const GRAINES = Number(process.env.GRAINES || 32), G0 = Number(process.env.GRAINE0 || 0);
const pc = (a, b) => `${b ? Math.round((100 * a) / b) : 0} %`, un = x => x.toFixed(1).replace('.', ',');
const moyenne = l => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);

const chances = { 1: [], 2: [] }, tours = [];
for (let g = G0; g < G0 + GRAINES; g++) {
  const lire = run => (m, S) => { if (m === 'soir' && S.R.matchs.length < 5 && S.R.soir && S.R.soir.sorte !== 'repos') { const c = chanceCeSoir(S, { n: 100 }); if (c) chances[run].push(c.v / c.n); } };
  const r1 = await jouerLaRun('malin', g, { beta: true, depart: true, controle: controleDuMeta({}), espion: lire(1) });
  const cartable = effectifDe(r1.S).map(getPlayerKey);
  let tour = 0;
  await jouerLaRun('malin', g, { beta: true, depart: true, controle: controleDuMeta({ runs: 1 }), cartable, numero: 2, espion: (m, S) => {
    lire(2)(m, S);
    if (m === 'repeche' && S.R.phase === 'repechage' && S.R.rep) { tour++; tours.push({ g, tour, budget: budgetDuTour(S), tient: vestiaireDuRepechage(S).filter(x => x.tient).length, debut: S.R.rep.debut }); }
  } });
}
const p = l => l.map(x => Math.round(100 * x));
for (const run of [1, 2]) { const l = p(chances[run]).sort((a, b) => a - b); informer(`Run ${run} : « Ta chance » aux cinq premiers soirs`, `${l.length} soirs · moyenne ${Math.round(moyenne(l))} % · médiane ${l[l.length >> 1]} % · de ${l[0]} à ${l[l.length - 1]} % · 10e-90e centile ${l[Math.floor(l.length * 0.1)]}-${l[Math.floor(l.length * 0.9)]} %`); }
const bas = tours.filter(t => t.budget <= 850_000), seul = tours.filter(t => t.tient <= 1);
informer('Run 2 : le repêchage', `${tours.length} tours vus (après le premier) · ${un(moyenne([...new Set(tours.map(t => t.g))].map(g => 23 - tours.find(t => t.g === g).debut)))} tours par run · au plancher (0,85 M$ ou moins) ${pc(bas.length, tours.length)} · un seul joueur qui tient ${pc(seul.length, tours.length)} · budget médian ${un([...tours].sort((a, b) => a.budget - b.budget)[tours.length >> 1].budget / 1e6)} M$`);
verdict();
