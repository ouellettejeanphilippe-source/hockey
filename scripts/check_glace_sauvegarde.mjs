/*
 * LA SAUVEGARDE AU SIFFLET DE SUR GLACE (19 déc. 2026 ; un rechargement ou un onglet fermé perdait le match). Un match
 * de l'IA contre l'IA se joue jusqu'au bout ; à quelques sifflets choisis en route (le troisième, le premier avec une
 * punition en cours, le premier de la deuxième période, un des tirs de barrage), son état s'écrit (`figer`,
 * js/physique.js) sans qu'on y touche. Chaque copie se relit (`degeler`) et finit le match aux mêmes `dt` : elle doit
 * finir au bit près comme l'original — le pointage, l'horloge, les punitions, les jambes, les stats, le dé, tout l'état.
 * Les `dt` varient d'une image à l'autre comme ceux d'un écran : le reste de l'accumulateur du pas fixe se garde aussi.
 * Puis le stockage de l'écran (js/sur-glace.js) sur un faux `localStorage` : gardé, relu, refusé à une autre version,
 * jamais gardé fini, effacé.
 *
 *   node scripts/check_glace_sauvegarde.mjs
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { nouveauMatch, avancer, figer, degeler, parametresDuPatineur, parametresDuGardien, MATCH } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';

const memoire = new Map();
globalThis.localStorage = { getItem: k => (memoire.has(k) ? memoire.get(k) : null), setItem: (k, v) => { memoire.set(k, String(v)); }, removeItem: k => { memoire.delete(k); } };
const { garderLeMatch, lireLeMatch, effacerLeMatch } = await import('../js/sur-glace.js');
const { VERSION } = await import('../js/version.js');

// Deux clubs inventés, des durs qui vont au cachot (`pim`) : il faut des punitions en cours à un sifflet.
const club = (tag, k0) => ({ nom: tag, tag, annee: 1987, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9, robustesse: 12 + i, pim: 3 }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 14, poidsLb: 210, pim: 3 }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });
const dt = k => 1 / 60 + (k % 3) / 1000;   // la cadence d'un écran, jamais tout à fait la même
const MAX = 120 * 60 * 20;

/* Joue jusqu'au bout ; à chaque nouvel arrêt de jeu, `garder(e, n)` dit s'il faut écrire l'état. Rend l'état final et les copies. */
function jouer(e, garder, k0 = 0) {
  const copies = [];
  let vu = e.arret, k = k0;
  while (!e.match.fini && k < MAX) {
    avancer(e, {}, dt(k++));
    if (e.arret && e.arret !== vu) { vu = e.arret; const quoi = garder(e); if (quoi) copies.push({ quoi, k, texte: figer(e) }); }
  }
  return { e, copies, k };
}
/* Chaque copie, relue, finit le match : au bit près comme l'original. */
function rejouer(nom, original) {
  const fin = figer(original.e);
  for (const c of original.copies) {
    const relu = degeler(c.texte, decisionIA);
    exiger(`${nom}, ${c.quoi} : relu puis récrit, l'état est le même texte`, figer(relu) === c.texte, `${Math.round(c.texte.length / 1024)} Ko`);
    const suite = jouer(relu, () => null, c.k).e;
    exiger(`${nom}, ${c.quoi} : la suite relue finit comme le match jamais arrêté, au bit près`, figer(suite) === fin,
      `${suite.match.pointage.A}–${suite.match.pointage.B} (l'original ${original.e.match.pointage.A}–${original.e.match.pointage.B}), t ${suite.t.toFixed(3)} s`);
  }
}

{
  // Un match de trois périodes d'une minute : le troisième sifflet, la première punition en cours, la deuxième période. Une
  // punition en cours à un sifflet dépend du match : la première de quelques graines fixes qui en a une (la même à chaque fois).
  let m = null, graine = null, puni = false, deuxieme = false;
  for (let g = 0; g < 12 && !(m && puni && deuxieme); g++) {
    let n = 0; puni = false; deuxieme = false; graine = g ? `sauve-sifflet-${g}` : 'sauve-sifflet';
    m = jouer(nouveauMatch({ graine, A: club('AAA', 100), B: club('BBB', 200), periode: 60, humain: null, ia: decisionIA }), e => {
      n++;
      // un sifflet qui n'est pas une fin de période (20 déc. 2026) : au début d'une période, les jambes viennent d'être remises à 100
      // ni à l'horloge à zéro (la fin du temps réglementaire siffle sous un autre genre) ; et un tir déjà lancé (21 déc. 2026 : la
      // première punition tombait parfois avant le premier tir, et « les stats y sont » se jugeait sur des stats vides)
      if (!puni && e.match.penalites.length && e.arret.genre !== 'periode' && e.match.reste > 0 && e.patineurs.some(s => s.stats.tirs > 0)) { puni = true; return `la première punition en cours (${e.match.penalites.map(p => p.genre).join(', ')}, au sifflet ${n})`; }
      if (!deuxieme && e.match.periode >= 2 && e.arret.genre !== 'periode') { deuxieme = true; return `le premier sifflet de la ${e.match.periode}e période (le ${n}e)`; }
      return n === 3 ? 'le troisième sifflet' : null;
    });
  }
  exiger('le match se finit, et ses copies couvrent une punition en cours et une deuxième période', m.e.match.fini && puni && deuxieme && m.copies.length >= 2,   // le 3e sifflet peut être le premier de la 2e période : une copie pour les deux
    `${graine} : ${m.copies.map(c => c.quoi).join(' · ')}`);
  const t = m.copies.find(c => /punition/.test(c.quoi));
  if (t) {
    const r = degeler(t.texte, decisionIA), M = r.match;
    exiger('relu au sifflet : le pointage, l\'horloge, la période, les punitions, les jambes, les stats, les clubs et les règles y sont',
      M.penalites.length > 0 && M.reste > 0 && M.reste < Math.max(M.duree, M.prolongation ? MATCH.prolongation : 0) + 1e-9 && r.patineurs.some(s => s.jambes < 100) && r.patineurs.some(s => s.stats.tirs > 0) && r.equipes.A.tag === 'AAA' && r.regles.horsjeu === true && r.graine === graine,
      `${M.pointage.A}–${M.pointage.B}, P${M.periode} ${M.reste.toFixed(1)} s, ${M.penalites.length} puni(s), jambes ${Math.min(...r.patineurs.map(s => Math.round(s.jambes)))} au plus bas`);
  }
  rejouer('Le match', m);
}

{
  // Des périodes de cinq secondes et une prolongation de cinq : les tirs de barrage viennent vite. Le sifflet d'une ronde.
  let m = null;
  for (let i = 0; i < 12 && !(m && m.copies.length); i++) {
    m = jouer(nouveauMatch({ graine: `sauve-barrage-${i}`, A: club('AAA', 100), B: club('BBB', 200), periode: 5, prolongation: 5, humain: null, ia: decisionIA }),
      e => (e.match.fusillade && e.match.fusillade.essais.A + e.match.fusillade.essais.B === 1 ? 'les tirs de barrage, après la première ronde' : null));
  }
  exiger('un match va aux tirs de barrage, et s\'arrête après une ronde', m.copies.length === 1, m.copies.length ? m.copies[0].quoi : 'aucun en douze graines');
  rejouer('Les tirs de barrage', m);
}

{
  // LE STOCKAGE DE L'ÉCRAN : une seule place, à l'appareil, à la version du jeu.
  const e = nouveauMatch({ graine: 'sauve-ecran', A: club('AAA', 100), B: club('BBB', 200), periode: 60, humain: 'A', ia: decisionIA });
  for (let k = 0; k < 600; k++) avancer(e, {}, dt(k));
  const reglages = { A: { saison: '1986-87', club: 'MTL' }, B: { saison: '1984-85', club: 'EDM' }, periode: 60, horsjeu: true, degagement: true, series: false, deux: false, difficulte: 'normal', strategie: 'equilibree' };
  garderLeMatch(e, reglages);
  const g = lireLeMatch();
  exiger('gardé, le match se relit : ses réglages, un résumé pour l\'affiche, l\'état entier', g && JSON.stringify(g.reglages) === JSON.stringify(reglages) && g.resume.tags.B === 'BBB' && g.resume.periode === e.match.periode && g.etat === figer(e) && [...memoire.keys()].join() === 'cap82_glace_match',
    g ? `${Math.round(memoire.get('cap82_glace_match').length / 1024)} Ko sous cap82_glace_match` : 'rien');
  const ia = degeler(g.etat, decisionIA);
  exiger('relu, ton club reste à toi et l\'autre à l\'IA', JSON.stringify(ia.humains) === '["A"]' && ia.ia === decisionIA);
  memoire.set('cap82_glace_match', JSON.stringify({ ...JSON.parse(memoire.get('cap82_glace_match')), version: `${VERSION}-autre` }));
  exiger('écrit par une autre version du jeu, il ne se relit pas', lireLeMatch() === null);
  effacerLeMatch();
  e.match.fini = true;
  garderLeMatch(e, reglages);
  exiger('effacé, il n\'y est plus ; un match fini ne se garde pas', lireLeMatch() === null && !memoire.size);
  informer('Le poids d\'une sauvegarde', `${Math.round(figer(e).length / 1024)} Ko pour un match de 23 patineurs`);
}

verdict('La sauvegarde au sifflet');
