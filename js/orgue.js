/**
 * L'ORGANISTE DE SUR GLACE (JP, 24 déc. 2026 : *Plus de tounes d'orgue* ; le 29 : *Garder juste orgues qui font hockey*). Douze airs d'aréna et une fanfare dans un fichier, `sons/orgue.mp3`,
 * joués par un orgue synthétisé d'avance (scripts/sons_orgue.py) : des airs du domaine public, ou écrits pour le jeu.
 * La fanfare de cuivres (JP : *Brass bonanza est mon pref*) est à nous : Brass Bonanza a un auteur. Hartford chez lui la joue d'office.
 * Ici, où est chaque air dans le fichier, et lequel se joue à quel moment.
 */

/* Chaque air dans le fichier : [début, durée] en secondes (la table que scripts/sons_orgue.py imprime). */
export const AIRS = {
  ouverture: [0.1, 3.4],
  but: [3.65, 2.7],
  appel: [6.5, 5.36],
  toreador: [12.01, 9.2],
  'guillaume-tell': [21.36, 7.22],
  cucaracha: [28.73, 6.18],
  montagne: [35.06, 10.19],
  'marche-funebre': [45.4, 6.9],
  toccata: [52.45, 7.77],
  cancan: [60.37, 6.61],
  saints: [67.13, 9.84],
  'au-revoir': [77.12, 16.9],
  fanfare: [94.17, 14.85],
};
/* La foule tape des mains sur ces airs : [une claque aux tant de secondes, la première]. Et sur l'appel, elle répond (`REPONSE`). */
export const MESURE = { cancan: [0.652, 0.326], saints: [0.577, 1.154], cucaracha: [0.682, 0.51], 'guillaume-tell': [0.789, 0], fanfare: [0.769, 0.385] };
export const REPONSE = { cris: [0.71, 2.14, 3.93], mains: [1.07, 1.25, 2.5, 2.68] };
/* Le moment du match, et ce que l'organiste a sous la main. Les airs mineurs gardent leur moment : la tension, l'autre club puni. */
export const MOMENTS = {
  ouverture: ['ouverture', 'toreador', 'guillaume-tell'],
  arret: ['appel', 'toreador', 'guillaume-tell', 'cucaracha', 'cancan'],
  tension: ['appel', 'montagne', 'toccata'],
  punition: ['marche-funebre', 'montagne', 'toccata'],
  but: ['but', 'cancan', 'saints', 'guillaume-tell'],
  entracte: ['cucaracha', 'toreador', 'cancan'],
  victoire: ['au-revoir', 'saints', 'but'],
};
const sacs = new Map();
let dernier = null;
/* L'air d'une maison, à ses grands moments, et nulle part ailleurs : la fanfare n'est pas un orgue. */
export const MAISON = { HFD: 'fanfare' };
const GRANDS = ['ouverture', 'but', 'victoire'];
/** Le prochain air du moment, chez le club `chez` : chaque moment vide son sac avant de recommencer, et jamais deux fois le même air de suite. */
export function prochainAir(moment, chez) {
  if (MAISON[chez] && GRANDS.includes(moment)) return (dernier = MAISON[chez]);
  let sac = sacs.get(moment);
  if (!sac || !sac.length) sacs.set(moment, sac = MOMENTS[moment].map(a => [Math.random(), a]).sort((a, b) => a[0] - b[0]).map(x => x[1]));
  if (sac[0] === dernier && sac.length > 1) sac.push(sac.shift());
  return (dernier = sac.shift());
}
