/* Les pixels de tissu changent de club, le reste du dessin ne change pas. */
import { grainDeGlace } from '../js/arena-art.js';
import { CHEVEUX, GESTES, PARTISAN, PEAUX, TETES, partisan, teintes } from '../js/glace-partisans.js';
import { COTE, TOURS, PENTES, A_PLAT, imageDeRondelle, suiviDeRondelle, animerLaRondelle } from '../js/glace-rondelle.js';
import { exiger, verdict } from './verdict.mjs';
const habit = (chandail, seconde) => teintes({ chandail, seconde, siege: [60, 60, 70], peau: 0, cheveux: 0 }), a = habit([200, 0, 0], [240, 240, 240]), b = habit([0, 0, 200], [250, 200, 0]);
const TISSU = [1, 2, 3, 4, 5, 6, 7, 12, 13];
for (const vue of ['face', 'profil', 'dos']) {
  const sprites = GESTES.flatMap(g => Array.from({ length: TETES }, (_, t) => partisan(vue, g, t)));
  exiger(vue + ' : vingt-huit dessins de 20 × 34', sprites.length === 28 && sprites.every(s => s.length === PARTISAN.l * PARTISAN.h));
  exiger(vue + ' : tous différents', new Set(sprites.map(s => s.join())).size === 28);
  exiger(vue + ' : le color swap ne touche que le tissu', sprites.every(s => TISSU.filter(c => s.includes(c)).length >= 5 && s.every(c => c < 17)) && a.every((c, i) => !c || String(c) !== String(b[i]) === TISSU.includes(i)));
}
exiger('quatre peaux et cinq chevelures, toutes différentes', new Set(PEAUX.map(String)).size === 4 && new Set(CHEVEUX.map(String)).size === 5);
const grains = new Set();
let miroir = true;
for (let i = 0; i < 96; i++) for (let j = 0; j < 96; j++) {
  const g = grainDeGlace(i, j); grains.add(g);
  if (g !== grainDeGlace(191 - i, j) || g !== grainDeGlace(i, 191 - j) || g !== grainDeGlace(i - 192, j)) miroir = false;
}
exiger('glace : quatre valeurs, sans raccord abrupt', miroir && grains.size === 4 && [...grains].every(g => Number.isInteger(g) && g >= 0 && g <= 3));
// LA RONDELLE (js/glace-rondelle.js ; JP, 23 déc. 2026 : *puck aussi, améliorer et ajouter animation*)
{
  const images = Array.from({ length: PENTES }, (_, p) => Array.from({ length: TOURS }, (_, t) => imageDeRondelle(p, t))), plat = images[A_PLAT];
  exiger('rondelle : carrée, les coins transparents, dans toutes ses poses', images.flat().every(im => im.length === COTE && im.every(r => r.length === COTE) && [im[0][0], im[0][COTE - 1], im[COTE - 1][0], im[COTE - 1][COTE - 1]].every(x => x === '.')));
  exiger('rondelle à plat : son reflet, son écusson, sa face et sa tranche', plat.every(im => ['r', 'm', 'c', 'n'].every(k => im.join('').includes(k))));
  exiger('rondelle : son écusson la montre tourner', new Set(plat.map(im => im.join(''))).size === TOURS, `${new Set(plat.map(im => im.join(''))).size} poses`);
  // un tir de 25 m/s, puis la bande : la traînée, le choc, la culbute, et à plat au repos
  const jouer = (calme, z = 0) => {
    const S = suiviDeRondelle(), vus = [];
    for (let i = 0, x = 0, v = 25; i < 90; i++) { if (i === 20) v = -8; if (i > 60) v = 0; x += v / 60; vus.push(animerLaRondelle(S, { x, y: 0, z: i < 60 ? z : 0, porteur: null }, 1000 + i * 1000 / 60, calme)); }
    return vus;
  };
  const vus = jouer(false), haut = jouer(false, 0.8), calme = [...jouer(true), ...jouer(true, 0.8)], pentes = l => new Set(l.map(v => v.pente)).size;
  // au sol, presque rien ; dans les airs, tout (JP, 24 déc. 2026 : *animée plus subtilement au sol, moins subtilement lorsque dans les airs*)
  exiger('rondelle : un tir laisse une traînée, courte et pâle au sol, longue en l\'air ; au repos, aucune', vus[10].copies.length >= 1 && vus[10].copies.length <= 2 && haut[10].copies.length >= 5 && haut[10].copies[0].alpha > 2 * vus[10].copies[0].alpha && !vus[89].copies.length, `${vus[10].copies.length} copies au sol, ${haut[10].copies.length} en l'air`);
  exiger('rondelle : au sol, à la bande, un seul choc, un cran de balance puis à plat', vus.filter(v => v.neige).length === 1 && vus[20].neige && pentes(vus.slice(0, 20)) === 1 && vus.every(v => Math.abs(v.pente - A_PLAT) <= 1) && pentes(vus.slice(20, 40)) === 3 && vus[60].pente === A_PLAT, `${vus.filter(v => v.neige).length} choc, ${pentes(vus)} inclinaisons`);
  exiger('rondelle : en l\'air, elle culbute par toutes ses inclinaisons, rebondit en retombant, puis à plat', pentes(haut.slice(1, 40)) === PENTES && haut[62].pente !== A_PLAT && haut[89].pente === A_PLAT, `${pentes(haut.slice(1, 40))} inclinaisons`);
  exiger('rondelle : en mouvement réduit, ni culbute ni traînée', calme.every(v => v.pente === A_PLAT && !v.copies.length));
}
verdict('Sur glace — planches indexées de l’aréna');
