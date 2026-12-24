/*
 * SUR GLACE, LA LUMIÈRE, L'USURE ET LES COUPS (JP, 24 déc. 2026 : *je veux que ça feel plus qualité à tous les niveaux* ;
 * js/glace-lumiere.js). Ce que l'écran promet, sans navigateur : les lames ne marquent que là où l'on a patiné, la caméra part
 * du côté du coup et se pose, et ton joueur reste à l'écran sans la rondelle, qui passe toujours devant.
 *
 *   node scripts/check_glace_lumiere.mjs      (moins d'une seconde)
 */
import { USURE, tracer, ebranlement } from '../js/glace-lumiere.js';
import { cadrer, geometrie, poser, zoomPour } from '../js/glace-camera.js';
import { exiger, verdict } from './verdict.mjs';

const s = (x, y, plus) => ({ x, y, vx: 6, vy: 0, auSol: 0, foulee: 0.2, freine: false, ...plus });
exiger('la première image d\'un joueur ne marque rien', tracer(s(0, 0), null).traits.length === 0);
{ const t = tracer(s(0.3, 0), { x: 0, y: 0 }); exiger('lancé, une lame à la fois, d\'où il était à où il est', t.traits.length === 1 && Math.abs(t.traits[0][0]) < 0.01 && Math.abs(t.traits[0][2] - 0.3) < 0.01, JSON.stringify(t.traits)); }
exiger('au frein, les deux lames, en blanc', (t => t.traits.length === 2 && t.frein)(tracer(s(0.3, 0, { freine: true }), { x: 0, y: 0 })));
exiger('déplacé d\'un coup (la mise en jeu, le banc), aucun trait en travers de la glace', tracer(s(USURE.saut + 1, 0), { x: 0, y: 0 }).traits.length === 0);
exiger('couché ou arrêté, il ne marque rien', !tracer(s(0.3, 0, { auSol: 1 }), { x: 0, y: 0 }).traits.length && !tracer(s(0.3, 0, { vx: 0.2 }), { x: 0, y: 0 }).traits.length);
{ let ou = null, m = 0; for (let k = 0; k <= 1200; k++) { const t = tracer(s(k * 0.01, 0), ou); ou = t.ici; if (t.traits[0]) m += t.traits[0][2] - t.traits[0][0]; } exiger('douze mètres au ralenti, presque douze mètres de trait : aucun trou entre les images', m > 11.7 && m <= 12.01, m.toFixed(2)); }

const c = { t0: 0, dur: 260, amp: 7, dx: 1, dy: 0 };
exiger('le coup vers la droite pousse d\'abord la caméra à droite, de travers jamais', ebranlement(c, 1).x > 6 && Array.from({ length: 26 }, (_, k) => ebranlement(c, k * 10).y).every(y => y === 0));
exiger('… elle se pose : jamais plus que le coup, plus rien à la fin', Array.from({ length: 27 }, (_, k) => Math.abs(ebranlement(c, k * 10).x)).every(x => x <= 7) && ebranlement(c, 260).x === 0 && ebranlement(null, 5).x === 0);

// La 94 au téléphone debout : la rondelle au bout, toi derrière, puis elle traverse la glace
const V = { w: 390, h: 844, dpr: 2, tactile: true }, G = geometrie('debout', 1);
const cadre = (toi, R) => {
  const etat = { rondelle: { vx: 0, vy: 0, porteur: null, ...R }, patineurs: [], equipes: {}, mej: null }, cam = { k: 1, x: 0, y: 0, vx: 0, vy: 0, vp: 0, vq: 0 };
  poser(cam, G, etat);
  for (let k = 0; k < 240; k++) cadrer(cam, G, etat, V, 1 / 60, '94', { toi: { vx: 0, vy: 0, ...toi }, zoom: zoomPour(V) });
  const y = p => V.h / 2 + (cam.x - p.x * G.cos) * cam.k;
  return { toi: y(toi), rondelle: y(R) };
};
{ const a = cadre({ x: 8, y: 0 }, { x: -6, y: 0 }); exiger('la rondelle derrière toi : tu restes à l\'écran, sous le tableau', a.toi > 96 && a.rondelle < V.h, JSON.stringify(a)); }
{ const a = cadre({ x: 25, y: 0 }, { x: -25, y: 0 }); exiger('trop loin pour les deux : la rondelle gagne', a.rondelle > 0 && a.rondelle < V.h, JSON.stringify(a)); }
verdict('Sur glace : la lumière, l\'usure, les coups');
