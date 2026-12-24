/*
 * LE DOIGT PLUS JUSTE (JP, 24 déc. 2026 : *améliorer les contrôles gestes et sur écran* ; js/glace-doigt.js). Le bâton suit le
 * pouce, le coup de doigt vise où il file, le deuxième doigt glissé en travers feinte. Des doigts inventés, sans navigateur ;
 * les vrais touchers : `essai_glace_doigt`.
 *
 *   node scripts/check_doigt.mjs      (une seconde ; dans tout.mjs)
 */
import { DOIGT, suivreLePouce, courseDuDoigt, viser, feinteDuDoigt, glissade, versLeFilet, axeDuBaton, poserLeBaton, bougerLeBaton, mainsDuBaton } from '../js/glace-doigt.js';
import { exiger, verdict } from './verdict.mjs';

const pose = (x, y) => ({ x0: x, y0: y, x, y }), aller = (d, x, y) => { d.x = x; d.y = y; suivreLePouce(d); return d; };
const sens = d => Math.sign(d.x - d.x0), presque = (a, b) => a && Math.hypot(a.x - b.x, a.y - b.y) < 0.02;
/* Un doigt qui va de (x, y) vers (x + dx, y + dy) en `ms`, un point aux 8 ms. */
const trace = (x, y, dx, dy, ms) => Array.from({ length: Math.round(ms / 8) + 1 }, (_, i) => { const u = Math.min(1, i * 8 / ms); return { t: i * 8, x: x + dx * u, y: y + dy * u }; });
const fin = T => T[T.length - 1];

{ const d = aller(pose(100, 600), 130, 600); exiger('dans l\'anneau, le centre reste où le pouce s\'est posé', d.x0 === 100 && d.y0 === 600); }
{ const d = aller(pose(100, 600), 260, 600); exiger('plus loin, l\'anneau suit le pouce', Math.abs(d.x - d.x0 - DOIGT.rayon - DOIGT.mou) < 1e-9 && d.y0 === 600, `${d.x0}`);
  aller(d, 260 - DOIGT.rayon - DOIGT.mou - 10, 600); exiger('pour repartir dans l\'autre sens, il revient d\'un rayon, pas de toute la course', sens(d) < 0, `${d.x - d.x0}`); }
{ const d = pose(100, 600); for (let a = 0; a < 7; a += 0.1) aller(d, 200 + 90 * Math.cos(a), 600 + 90 * Math.sin(a)); exiger('un grand cercle du pouce : le bâton reste à fond, jamais plus loin', Math.hypot(d.x - d.x0, d.y - d.y0) <= DOIGT.rayon + DOIGT.mou + 1e-9); }

const enHaut = { x0: 100, y0: 600, x: 100, y: 560 };
{ const T = trace(100, 560, 60, 0, 80); exiger('le doigt qui file vise où il va, pas où le bâton pointait', presque(viser(enHaut, T, fin(T)), { x: 1, y: 0 })); }
{ const T = trace(100, 560, 5, 0, 80); exiger('un pouce qui tremble en se levant ne change pas la visée', presque(viser(enHaut, T, fin(T)), { x: 0, y: -1 })); }
{ const T = trace(100, 560, 20, 0, 400).slice(-12); exiger('un pouce qui glisse lentement non plus', presque(viser(enHaut, T, fin(T)), { x: 0, y: -1 })); }
exiger('posé sans glisser, il ne vise personne : le mieux placé', viser(pose(100, 600), [{ t: 0, x: 100, y: 600 }], { t: 20, x: 100, y: 600 }) === null);
{ const lent = trace(0, 0, 30, 0, 80), vif = trace(0, 0, 90, 0, 80); exiger('plus le doigt file, plus le tir est fort', courseDuDoigt(vif, fin(vif)).vitesse > 2 * courseDuDoigt(lent, fin(lent)).vitesse); }

const monte = { x: 0, y: -1 };
{ const g = feinteDuDoigt(trace(290, 480, -40, 0, 60), monte), d = feinteDuDoigt(trace(290, 480, 40, 5, 60), monte); exiger('un deuxième doigt glissé en travers : la feinte de ce côté', g && g.x < -0.9 && d && d.x > 0.9); }
exiger('dans la course, ou trop court : pas une feinte', feinteDuDoigt(trace(290, 480, 0, -60, 60), monte) === null && feinteDuDoigt(trace(290, 480, 12, 0, 40), monte) === null);
// À DEUX DOIGTS (JP, 24 déc. 2026) : toucher passe, glisser tire. Le filet en haut de l'écran.
exiger('à deux doigts, un pouce qui tremble (10 px) reste un toucher', glissade(trace(290, 600, 8, -6, 80)) === null);
{ const v = glissade(trace(290, 600, 4, -40, 60)); exiger('… glissé de 40 px, il dit sa direction, unitaire', !!v && Math.abs(Math.hypot(v.x, v.y) - 1) < 1e-9 && v.y < -0.9); }
{ const net = { x: 0, y: -1 }, vers = d => { const a = d * Math.PI / 180; return versLeFilet({ x: Math.sin(a), y: -Math.cos(a) }, net); };
  exiger('vers le filet, c\'est à 50° près', [0, 30, -50, 50].every(vers) && ![70, 90, -90, 180].some(vers)); }
// LE BÂTON DE CONTRÔLE (JP, 24 déc. 2026 : *faire un genre de control stick, mais que tap passe*). `pas` : des bouts de geste [dx, dy, ms], à la suite.
const manche = (...pas) => {
  const T = [{ t: 0, x: 290, y: 600 }], b = poserLeBaton(T[0], { x: 0, y: -1 }), dits = [];
  let q = T[0];
  for (const [dx, dy, ms] of pas) {
    const de = q, n = Math.max(1, Math.round(ms / 8));
    for (let i = 1; i <= n; i++) { q = { t: de.t + ms * i / n, x: de.x + dx * i / n, y: de.y + dy * i / n }; T.push(q); if (T.length > 12) T.splice(1, 1); const d = bougerLeBaton(b, T); if (d) dits.push(d); if (d === 'tir') return { dits: dits.join(' '), b }; }
  }
  return { dits: dits.join(' '), b };
};
const dit = (...pas) => manche(...pas).dits;
exiger('pousser vers le filet, vite ou lentement : le poignet', dit([0, -40, 60]) === 'tir' && dit([4, -40, 400]) === 'tir', `${dit([0, -40, 60])}, ${dit([4, -40, 400])}`);
exiger('reculer arme, pousser frappe, vite ou lentement', dit([0, 40, 80], [0, -40, 60]) === 'arme tir' && dit([6, 40, 500], [-4, -40, 300]) === 'arme tir', `${dit([0, 40, 80], [0, -40, 60])} ; ${dit([6, 40, 500], [-4, -40, 300])}`);
{ const b = poserLeBaton({ t: 0, x: 290, y: 600 }, { x: 0, y: -1 }), T = [{ t: 0, x: 290, y: 600 }];   // une image aux 260 ms : chaque point seul dans sa fenêtre
  const dits = [614, 628, 640, 626, 608, 580].map((y, i) => { T.push({ t: 260 * (i + 1), x: 290, y }); return bougerLeBaton(b, T); }).filter(Boolean);
  exiger('sur un téléphone qui rame, reculer arme et pousser frappe encore', dits[0] === 'arme' && dits.includes('tir'), dits.join(' ')); }
{ const tremble = Array.from({ length: 20 }, (_, i) => [i % 2 ? 6 : -6, i % 3 ? 5 : -10, 50]);
  exiger('un pouce qui tremble (10 px) ne fait rien ; reculé, il ne lâche pas le frappé', dit(...tremble) === '' && dit([0, 40, 150], ...tremble) === 'arme', `« ${dit(...tremble)} », « ${dit([0, 40, 150], ...tremble)} »`); }
{ const m = manche([40, 0, 400]), h = mainsDuBaton(m.b); exiger('de côté, lentement : la rondelle suit le pouce, sans feinte ni tir', m.dits === '' && m.b.mene && h.x > 0.7 && Math.abs(h.y) < 1e-9, `« ${m.dits} », ${h.x.toFixed(2)}`); }
exiger('un coup sec de côté feinte, et un autre de l\'autre côté', dit([50, 0, 50]) === 'feinte' && dit([50, 0, 50], [0, 0, 150], [-60, 0, 60]) === 'feinte feinte', `${dit([50, 0, 50])} ; ${dit([50, 0, 50], [0, 0, 150], [-60, 0, 60])}`);
exiger('après un maniement en arc, pousser tire et reculer arme, d\'où le pouce est rendu', dit([50, 15, 300], [0, 0, 120], [0, -36, 120]) === 'tir' && dit([-50, -15, 300], [0, 0, 120], [0, 36, 120]) === 'arme', `${dit([50, 15, 300], [0, 0, 120], [0, -36, 120])} ; ${dit([-50, -15, 300], [0, 0, 120], [0, 36, 120])}`);
{ const haut = { x: 0, y: -1 }, coin = axeDuBaton(haut, { x: 1, y: 0 }), derriere = axeDuBaton(haut, { x: -0.6, y: 0.8 }), droit = axeDuBaton(haut, haut);
  exiger('au coin ou derrière le filet, vers l\'avant reste tirer et reculer reste armer', [coin, derriere, droit].every(b => -b.y > 0.85) && coin.x > 0.3 && derriere.x < -0.3 && droit.x === 0, [coin, derriere].map(b => `${b.x.toFixed(2)} ${b.y.toFixed(2)}`).join(', ')); }
verdict('Sur glace : le doigt plus juste');
