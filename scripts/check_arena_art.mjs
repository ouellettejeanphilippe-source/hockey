/* Les pixels de tissu changent de club, le reste du dessin ne change pas. */
import { ATLAS_FOULE, RONDELLE_PIXELS, paletteDeFoule, grainDeGlace } from '../js/arena-art.js';
import { exiger, verdict } from './verdict.mjs';
const rampeA = [[48, 0, 0], [120, 0, 0], [200, 0, 0], [255, 128, 128]];
const rampeB = [[0, 0, 48], [0, 0, 120], [0, 0, 200], [128, 128, 255]];
const a = paletteDeFoule(rampeA), b = paletteDeFoule(rampeB);
for (const direction of ['face', 'profil', 'dos']) {
  const groupes = ATLAS_FOULE[direction], sprites = groupes.flat();
  exiger(direction + ' : huit dessins de 10 × 13', groupes.length === 2 && groupes.every(g => g.length === 4) && sprites.every(s => s.length === 13 && s.every(r => r.length === 10)));
  exiger(direction + ' : des variations', new Set(sprites.map(s => s.join(''))).size >= 5);
  exiger(direction + ' : le color swap ne touche que le tissu',
    sprites.every(s => {
      const indices = [...s.join('')], tissus = indices.filter(k => '0123'.includes(k));
      return tissus.length >= 4 && indices.every(k => Array.isArray(a[k]) && Array.isArray(b[k]) &&
        ('0123'.includes(k) ? a[k] !== b[k] : a[k] === b[k]));
    }));
}
const grains = new Set();
let miroir = true;
for (let i = 0; i < 96; i++) for (let j = 0; j < 96; j++) {
  const g = grainDeGlace(i, j); grains.add(g);
  if (g !== grainDeGlace(191 - i, j) || g !== grainDeGlace(i, 191 - j) || g !== grainDeGlace(i - 192, j)) miroir = false;
}
exiger('glace : quatre valeurs, sans raccord abrupt', miroir && grains.size === 4 && [...grains].every(g => Number.isInteger(g) && g >= 0 && g <= 3));
exiger('rondelle : 4 × 3, coins transparents, reflet et tranche', RONDELLE_PIXELS.length === 3 && RONDELLE_PIXELS.every(r => r.length === 4) &&
  RONDELLE_PIXELS[0][0] === '.' && RONDELLE_PIXELS[0][3] === '.' && RONDELLE_PIXELS[2][0] === '.' && RONDELLE_PIXELS[2][3] === '.' &&
  ['r', 'c', 'n'].every(k => RONDELLE_PIXELS.join('').includes(k)));
verdict('Sur glace — planches indexées de l’aréna');
