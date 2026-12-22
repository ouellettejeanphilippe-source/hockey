/*
 * CE QU'UNE CARTE VISE (V35, tranche 2b, docs/refonte-v35-paquet.md § 3.8 ; JP, 13 déc. 2026 : *les trios et paires sont pas
 * toujours comptabilisés comme il faut, peut-être viser unité, trios ou whole squad*). Sans navigateur : le robot bâtisseur
 * joue une run bêta (scripts/lib/run_robot.mjs) ; ses premiers soirs se rejouent au match à cartes, au hasard de leur graine.
 *
 *   chaque carte offerte dit sa cible : un joueur, une unité (« ton 2e trio ») ou
 *   tout ton club ;
 *   un effet d'unité ne se dépense que quand son trio ou sa paire est sur la glace à forces égales : ce qu'il a dépensé
 *   est, à la seconde, la glace de cette unité depuis qu'il est posé, jamais plus que ses minutes ;
 *   les trois cibles se voient dans les soirs joués.
 *
 *   node scripts/check_cible.mjs          # SOIRS=14, GRAINE=7
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun, auHasard, DONNEES } from './lib/run_robot.mjs';
import { ouvrirSeance, figer, entamerLeMatch, matchACartes, noterLeGeste, paquetDuMatch } from '../js/run.js';
import { avancer, prixDe, CARTES } from '../js/combat.js';

const SOIRS = Number(process.env.SOIRS || 14), GRAINE = Number(process.env.GRAINE || 7), ASSEZ = new Error('assez de soirs');
const gardes = [];
try { await jouerLaRun('malin', GRAINE, { beta: true, espion: (m, S) => { if (m !== 'soir') return; gardes.push(JSON.parse(JSON.stringify(figer(S)))); if (gardes.length >= SOIRS) throw ASSEZ; } }); } catch (e) { if (e !== ASSEZ) throw e; }

const vues = { joueur: 0, unite: 0, club: 0 }, muettes = [], comptes = [], horsMain = [], perdues = [], cessions = [];
let cessionsLues = 0;
let gardees = 0, arrets = 0, cedeesVues = 0;
let effets = 0, depenses = 0;
gardes.forEach((R0, n) => {
  const S = ouvrirSeance(DONNEES, JSON.parse(JSON.stringify(R0))), choisir = auHasard(`cible:${GRAINE}:${n}`);
  entamerLeMatch(S, paquetDuMatch(S.R), S.R.charges || {});
  const M = matchACartes(S);
  let avant = null, cedeesAvant = 0;
  for (let k = 0; !M.fini && k < 300; k++) {
    // TOUT SE PIGE, ET LA MAIN SE GARDE (JP, 14 déc. 2026) : une carte offerte est dans ta main ; ce que tu n'as pas joué y est encore à l'arrêt suivant.
    // Sauf une (JP, 22 déc. 2026, la règle A) : la main à sept, la pige ciblée cède à la défausse une carte qui ne se joue pas (`S.cedees`).
    const S0 = M[M.humain], main = S0.main; arrets++;
    let cedees = (S0.cedees || 0) - cedeesAvant; cedeesAvant = S0.cedees || 0;
    // LA CARTE CÉDÉE (la règle A) : le moteur l'annonce (`S.cedee`), le juge la relit. Une seule par arrêt ; à la défausse ;
    // la plus vieille de la main d'avant la pige qui n'est ni maudite ni jouable à cet arrêt ; la piochée est en main ; et ce
    // que le moteur dit jouable est ce que l'arrêt offre (les cartes de la main, offertes si et seulement si jouables).
    const C = S0.cedee, ici = M.attente.m[M.humain].options;
    if (cedees > 1) cessions.push(`${cedees} cartes cédées au même arrêt`);
    if (cedees === 1) {
      cessionsLues++;
      const de = new Map([...main, ...S0.defausse, ...S0.pioche].map(c => [c.id, c])), y = de.get(C.carte), jou = new Set(C.jouables);
      const i = C.avant.indexOf(C.carte), plusVieilles = C.avant.slice(0, i).map(id => de.get(id));
      if (!y || !S0.defausse.includes(y)) cessions.push(`la carte cédée ${C.carte} n'est pas à la défausse`);
      else if (CARTES[y.cle].sorte === 'maudite') cessions.push(`${y.cle} cédée : une maudite`);
      else if (jou.has(C.carte)) cessions.push(`${y.cle} cédée : elle se jouait à cet arrêt`);
      else if (i < 0) cessions.push(`${y.cle} cédée : elle n'était pas dans la main d'avant la pige`);
      else if (plusVieilles.some(c => !c || (CARTES[c.cle].sorte !== 'maudite' && !jou.has(c.id)))) cessions.push(`${y.cle} cédée : une plus vieille ne se jouait pas non plus`);
      if (!main.some(c => c.id === C.piochee)) cessions.push(`la carte piochée ${C.piochee} n'est pas en main`);
      for (const c of main) if (ici.some(o => o.sorte === 'carte' && o.carte === c) !== jou.has(c.id)) cessions.push(`${c.cle} : ${jou.has(c.id) ? 'dite jouable, pas offerte' : 'offerte, dite injouable'}`);
    }
    if (avant) for (const c of avant) { if (main.includes(c)) gardees++; else if (cedees === 1 && c.id === C.carte) cedeesVues++; else perdues.push(`${c.cle} a quitté la main sans être jouée`); }
    for (const o of M.attente.m[M.humain].options) {
      if (o.sorte !== 'carte') continue;
      if (!main.includes(o.carte)) horsMain.push(o.nom);
      if (o.vise) { vues[o.vise.sorte]++; if (!['joueur', 'unite', 'club'].includes(o.vise.sorte) || !o.vise.nom) muettes.push(`${o.nom} : ${JSON.stringify(o.vise)}`); }
      else muettes.push(`${o.nom} : aucune cible`);
    }
    const v = choisir(M, k), jouee = M.attente.m[M.humain].options.find(o => o.cle === v);
    // Une carte quitte la main jouée, ou tournée (V36, tourner la page : la plus vieille qui n'est pas à son moment va à la défausse).
    avant = main.filter(c => !jouee || (c !== jouee.carte && !(jouee.sorte === 'geste' && jouee.cle === `tourner:${c.id}`)));
    noterLeGeste(S, M, { carte: v }); avancer(M, v);
  }
  // La glace d'un trio depuis l'instant où l'effet est posé, à forces égales.
  for (const e of M.effets.filter(x => x.unite)) {
    effets++;
    const glace = M.presences.filter(P => P.t1 != null && P.t0 >= e.de - 1e-6 && P[e.unite.cote].sit === 'FE' && (e.unite.g === 'D' ? P[e.unite.cote].pd : P[e.unite.cote].u) === e.unite.u).reduce((a, P) => a + P.t1 - P.t0, 0);
    const depense = e.minutes - e.glace;
    if (depense > 0) depenses++;
    // L'effet s'arrête dans la présence où il s'épuise : il a dépensé toute sa glace, ou toute celle que le trio a jouée.
    if (depense < -1e-6 || depense > e.minutes + 1e-6 || (e.glace > 1e-6 && Math.abs(depense - glace) > 1e-3) || (e.glace <= 1e-6 && glace < e.minutes - 1e-3)) comptes.push(`${e.nom} : ${depense.toFixed(2)} dépensées pour ${glace.toFixed(2)} min de glace (${e.minutes} permises)`);
  }
});
exiger('chaque carte offerte dit sa cible', muettes.length === 0, muettes.slice(0, 4).join(' ; ') || `${vues.joueur + vues.unite + vues.club} options lues`);
exiger('les trois cibles se voient : un joueur, une unité, tout le club', vues.joueur > 0 && vues.unite > 0 && vues.club > 0, `joueur ${vues.joueur} · unité ${vues.unite} · club ${vues.club}`);
exiger('un effet d\'unité ne se dépense que sur la glace de son unité, jamais plus que ses minutes', comptes.length === 0 && depenses > 0, comptes.slice(0, 4).join(' ; ') || `${effets} effets d'unité posés, ${depenses} dépensés`);
exiger('tout se pige : aucune carte du paquet ne s\'offre sans être dans ta main', horsMain.length === 0, horsMain.slice(0, 4).join(' ; ') || `${arrets} arrêts lus`);
exiger('la carte cédée est celle que le moteur annonce : à la défausse, la plus vieille de la main qui ne se joue pas, jamais une maudite', cessions.length === 0 && cessionsLues > 0, cessions.slice(0, 4).join(' ; ') || `${cessionsLues} cessions relues`);
exiger('la main se garde d\'un arrêt à l\'autre', perdues.length === 0 && gardees > 0, perdues.slice(0, 4).join(' ; ') || `${gardees} cartes gardées d'un arrêt au suivant, ${cedeesVues} cédées par la pige ciblée`);
// LE BUDGET DE L'ARRÊT (JP, 14 déc. 2026 : *un budget par arrêt* ; *2 points*) : on tend TOUTES ses cartes jouables à chaque arrêt ;
// le moteur n'en joue que ce que le budget paie, une option par carte, et les autres restent en main.
{ const depasse = []; let deux = 0, soirs = 0, croisees = 0;
  for (const R0 of gardes.slice(0, 6)) {
    const S = ouvrirSeance(DONNEES, JSON.parse(JSON.stringify(R0))); entamerLeMatch(S, paquetDuMatch(S.R), S.R.charges || {});
    const M = matchACartes(S), h = M.humain; soirs++;
    for (let k = 0; !M.fini && k < 300; k++) {
      const m = M.attente.m[h], toutes = m.options.filter(o => o.sorte === 'carte').map(o => o.cle), n = M.arrets.length, main0 = M[h].main.length;
      noterLeGeste(S, M, { carte: toutes.length ? toutes : 'coach' }); avancer(M, toutes.length ? toutes : 'coach');
      const A = M.arrets[n].cartes[h], jouees = [A, ...A.plus].filter(x => x.carte), prix = jouees.reduce((a, x) => a + prixDe(x.carte), 0);
      if (prix > m.budget || new Set(jouees.map(x => x.cle)).size !== jouees.length) depasse.push(`arrêt ${n} : ${prix} points pour ${m.budget}`);
      if (jouees.length >= 2) deux++;
      if (M.arrets[n].rencontres.length >= 2) croisees++;
      if (!M.fini && M.attente && M[h].main.length < main0 - jouees.length) depasse.push(`arrêt ${n} : la main a perdu plus que les cartes jouées`);
    }
  }
  exiger('le budget de l\'arrêt borne les cartes jouées, et plusieurs cartes se jouent au même arrêt', depasse.length === 0 && deux > 0, depasse.slice(0, 3).join(' ; ') || `${deux} arrêts à deux cartes ou plus, sur ${soirs} soirs`);
  exiger('chaque carte rencontre : un arrêt à plusieurs cartes peut porter plus d\'une rencontre', croisees > 0, `${croisees} arrêts à deux rencontres ou plus`); }
informer('la mesure', `${gardes.length} soirs de la graine ${GRAINE}`);
verdict();
