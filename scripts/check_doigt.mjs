/*
 * LE DOIGT PLUS JUSTE (JP, 24 déc. 2026 : *améliorer les contrôles gestes et sur écran* ; js/glace-doigt.js). Le bâton suit le
 * pouce, le coup de doigt vise où il file, le deuxième doigt glissé en travers feinte. Des doigts inventés, sans navigateur ;
 * les vrais touchers : `essai_glace_doigt`.
 *
 *   node scripts/check_doigt.mjs      (une seconde ; dans tout.mjs)
 */
import { DOIGT, suivreLePouce, courseDuDoigt, viser, feinteDuDoigt, glissade, gesteDuDroit } from '../js/glace-doigt.js';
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
{ const net = { x: 0, y: -1 }, vers = d => { const a = d * Math.PI / 180; return gesteDuDroit({ x: Math.sin(a), y: -Math.cos(a) }, net); };
  exiger('vers le filet, à 50° près, le tir', [0, 30, -50, 50].every(d => vers(d) === 'tir'), [0, 30, -50, 50].map(vers).join(', '));
  exiger('de côté, la feinte ; vers l\'arrière, la passe', [90, -90, 70].every(d => vers(d) === 'feinte') && [180, 150, -120].every(d => vers(d) === 'passe'), [90, -90, 70, 180, 150, -120].map(vers).join(', ')); }
verdict('Sur glace : le doigt plus juste');
