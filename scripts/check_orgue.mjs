/*
 * L'ORGANISTE DE SUR GLACE (js/orgue.js ; JP, 24 déc. 2026 : *Plus de tounes d'orgue*), sans navigateur : chaque air tient dans
 * sons/orgue.mp3 sans mordre sur un autre, chaque air sert, un moment ne nomme que des airs qui existent et en a au moins trois,
 * un air ne revient pas avant que son moment ait vidé son sac, ni deux fois de suite d'un moment à l'autre.
 *
 *   node scripts/check_orgue.mjs      (instantané)
 */
import { statSync } from 'node:fs';
import { AIRS, MOMENTS, MAISON, prochainAir } from '../js/orgue.js';
import { exiger, verdict } from './verdict.mjs';

const airs = Object.entries(AIRS).sort((a, b) => a[1][0] - b[1][0]), moments = Object.entries(MOMENTS);
const duree = statSync(new URL('../sons/orgue.mp3', import.meta.url)).size * 8 / 64000;   // 64 kbit/s, débit fixe (scripts/sons_orgue.py)
const mordus = airs.filter(([, [d, n]], i) => d + n > (airs[i + 1] ? airs[i + 1][1][0] : duree)).map(x => x[0]);
exiger('chaque air tient dans le fichier, à sa place', !mordus.length, mordus.join(', ') || `${airs.length} airs, ${Math.round(duree)} s`);
const nommes = [...moments.flatMap(([, l]) => l), ...Object.values(MAISON)], inconnus = nommes.filter(a => !AIRS[a]), muets = airs.map(x => x[0]).filter(a => !nommes.includes(a));
exiger('un moment ne nomme que des airs qui existent', !inconnus.length, inconnus.join(', ') || 'tous connus');
exiger('chaque air se joue à un moment au moins', !muets.length, muets.join(', ') || 'aucun oublié');
exiger('chaque moment a trois airs ou plus', moments.every(([, l]) => l.length >= 3), moments.map(([m, l]) => `${m} ${l.length}`).join(', '));
let suite = 0, repris = 0, avant = null;
for (let k = 0; k < 400; k++) for (const [m, l] of moments) {
  const tour = new Set();
  for (let i = 0; i < l.length; i++) { const a = prochainAir(m); if (a === avant) suite++; tour.add(a); avant = a; }
  if (tour.size < l.length) repris++;
}
exiger('un sac se vide avant de recommencer', !repris, `${repris} reprises`);
exiger('jamais le même air deux fois de suite', !suite, `${suite} fois`);
exiger('Hartford chez lui : sa fanfare à l\'ouverture, au but et à la victoire, pas aux arrêts', ['ouverture', 'but', 'victoire'].every(m => prochainAir(m, 'HFD') === 'fanfare') && prochainAir('arret', 'HFD') !== 'fanfare', '');
verdict('L\'organiste de Sur glace');
