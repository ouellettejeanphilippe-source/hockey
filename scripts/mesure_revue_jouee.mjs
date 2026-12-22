/*
 * DEUX MESURES POUR LES QUESTIONS DE JP, APRÈS LA REVUE JOUÉE (21 déc. 2026). Rien du jeu ne change : la variante (a) se joue ici,
 * dans le harnais, jamais dans js/.
 *
 *   (a) LA MAIN QUI SE BLOQUE. Le malin de la bêta joue ses runs ; trois de ses soirs par run (au 5e, au 35e, au 65e match) se
 *       rejouent au match à cartes avec le paquet de la run ce soir-là, le robot qui lit aux commandes. À chaque arrêt : aucune
 *       carte jouable ? et la main est-elle pleine (`REGLE.MAIN_MAX`, la pige qui s'arrête, js/combat.js `pigerLArret`) ? Puis les
 *       mêmes matchs, avec la règle à l'essai : à la fin de chaque arrêt, les cartes de ta main qui ne se jouaient pas à cet
 *       arrêt retournent sous le paquet, sauf deux gardées (les deux de plus haut niveau). La part des arrêts sans carte jouable,
 *       et les victoires, en paires.
 *   (b) LA RUN 2. Pour chaque graine, une première run (le cartable vide : dix-sept fournis au plancher), puis une deuxième, son
 *       cartable fait des vingt-trois joueurs de la première, le même contrôle d'un club neuf (`controleDuMeta`) : « Ta chance »
 *       aux cinq premiers soirs de chacune (`chanceCeSoir`), et les tours du repêchage de la run 2 (ce que le tour peut dépenser,
 *       combien de joueurs y tiennent).
 *
 *   GRAINES=64 node scripts/mesure_revue_jouee.mjs a
 *   GRAINES=32 node scripts/mesure_revue_jouee.mjs b
 */
import { informer, verdict } from './verdict.mjs';
import { jouerLaRun, enLisant, DONNEES } from './lib/run_robot.mjs';
import { ouvrirSeance, figer, entamerLeMatch, matchACartes, noterLeGeste, paquetDuMatch, chanceCeSoir, budgetDuTour, vestiaireDuRepechage, effectifDe } from '../js/run.js';
import { avancer, REGLE, CARTES } from '../js/combat.js';
import { controleDuMeta } from '../js/rogue.js';
import { getPlayerKey } from '../js/sim.js';

const QUOI = process.argv[2] || 'a', GRAINES = Number(process.env.GRAINES || (QUOI === 'b' ? 32 : 64)), G0 = Number(process.env.GRAINE0 || 0);
const pc = (a, b) => `${b ? Math.round((100 * a) / b) : 0} %`, un = x => x.toFixed(1).replace('.', ','), FINI = new Error('fini');
const moyenne = l => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);

/* ---------- (a) ---------- */
function rejouer(R0, cle, variante) {
  const S = ouvrirSeance(DONNEES, JSON.parse(JSON.stringify(R0)));
  if (!entamerLeMatch(S, paquetDuMatch(S.R), S.R.charges || {})) return null;
  const M = matchACartes(S), h = M.humain, choisir = enLisant(cle), r = { n: 0, vides: 0, pleines: 0, videsPleines: 0, renvoyees: 0 };
  for (let k = 0; !M.fini && k < 300; k++) {
    const x = M.attente, os = x.m[h].options, ids = new Set(os.filter(o => o.sorte === 'carte').map(o => o.carte.id)), Sx = M[h];
    const pleine = REGLE.MAIN_MAX > 0 && Sx.main.length >= REGLE.MAIN_MAX, vide = ids.size === 0;
    r.n++; if (vide) r.vides++; if (pleine) r.pleines++; if (vide && pleine) r.videsPleines++;
    const v = choisir(M, k);
    noterLeGeste(S, M, { carte: v });
    if (variante) {
      // La règle à l'essai : les cartes qui ne se jouaient pas ici retournent sous le paquet, sauf les deux de plus haut niveau.
      const hors = Sx.main.filter(c => !ids.has(c.id)).sort((a, b) => ((CARTES[b.cle] || {}).niveau || 0) - ((CARTES[a.cle] || {}).niveau || 0));
      const parties = new Set(hors.slice(2));
      if (parties.size) { Sx.main = Sx.main.filter(c => !parties.has(c)); Sx.pioche.unshift(...parties); r.renvoyees += parties.size; }
    }
    avancer(M, v);
  }
  return { ...r, gagne: M.vainqueur === h };
}
if (QUOI === 'a') {
  const soirs = [];
  for (let g = G0; g < G0 + GRAINES; g++) {
    const voulus = [4, 34, 64]; let k = 0;
    try { await jouerLaRun('malin', g, { beta: true, espion: (m, S) => { if (m !== 'soir' || S.R.matchs.length !== voulus[k]) return; soirs.push([g, JSON.parse(JSON.stringify(figer(S))), voulus[k]]); if (++k >= voulus.length) throw FINI; } }); } catch (e) { if (e !== FINI) throw e; }
  }
  const tot = { base: { n: 0, vides: 0, pleines: 0, videsPleines: 0, g: 0, m: 0, parQuart: {} }, essai: { n: 0, vides: 0, pleines: 0, videsPleines: 0, g: 0, m: 0, renvoyees: 0, parQuart: {} } };
  let pairesPlus = 0, pairesMoins = 0;
  soirs.forEach(([g, R0, n], i) => {
    const a = rejouer(R0, `revue:${g}:${i}`, false), b = rejouer(R0, `revue:${g}:${i}`, true);
    if (!a || !b) return;
    for (const [T, x] of [[tot.base, a], [tot.essai, b]]) {
      T.n += x.n; T.vides += x.vides; T.pleines += x.pleines; T.videsPleines += x.videsPleines; T.m++; if (x.gagne) T.g++; if (x.renvoyees) T.renvoyees += x.renvoyees;
      const q = (T.parQuart[n] = T.parQuart[n] || { n: 0, vides: 0 }); q.n += x.n; q.vides += x.vides;
    }
    if (b.gagne && !a.gagne) pairesPlus++; if (a.gagne && !b.gagne) pairesMoins++;
  });
  for (const [cle, mot] of [['base', 'La règle d\'aujourd\'hui'], ['essai', 'À l\'essai : les cartes hors moment sous le paquet, deux gardées']]) {
    const T = tot[cle];
    informer(mot, `${T.m} matchs, ${T.n} arrêts · sans carte jouable ${pc(T.vides, T.n)} (${T.vides}) · main pleine ${pc(T.pleines, T.n)} des arrêts · des arrêts sans carte, main pleine ${pc(T.videsPleines, T.vides)} · victoires ${pc(T.g, T.m)}${cle === 'essai' ? ` · ${un(T.renvoyees / Math.max(1, T.m))} cartes renvoyées par match` : ''}`);
    informer('  par moment de la run', Object.entries(T.parQuart).map(([n, q]) => `au ${Number(n) + 1}e match ${pc(q.vides, q.n)}`).join(' · '));
  }
  informer('Les victoires, en paires (les mêmes matchs)', `${pairesPlus} gagnées de plus, ${pairesMoins} de moins, sur ${tot.base.m}`);
}

/* ---------- (b) ---------- */
if (QUOI === 'b') {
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
}
verdict();
