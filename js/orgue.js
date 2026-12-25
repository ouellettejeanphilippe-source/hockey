/**
 * L'ORGANISTE DE SUR GLACE (JP, 24 déc. 2026 : *Plus de tounes d'orgue*). Dix-neuf airs dans un fichier, `sons/orgue.mp3`,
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
  alouette: [28.73, 7.86],
  cucaracha: [36.74, 6.18],
  nuit: [43.07, 7.64],
  donna: [50.86, 8.04],
  walkyries: [59.05, 12.8],
  montagne: [72.0, 10.19],
  'marche-funebre': [82.34, 6.9],
  destin: [89.39, 4.71],
  toccata: [94.25, 7.77],
  cancan: [102.17, 6.61],
  saints: [108.93, 9.84],
  joie: [118.92, 7.22],
  'au-revoir': [126.29, 16.9],
  fanfare: [143.34, 14.85],
};
/* La foule tape des mains sur ces airs : [une claque aux tant de secondes, la première]. Et sur l'appel, elle répond (`REPONSE`). */
export const MESURE = { cancan: [0.652, 0.326], joie: [0.789, 0.395], alouette: [0.87, 0.435], saints: [0.577, 1.154], cucaracha: [0.682, 0.51], 'guillaume-tell': [0.789, 0], fanfare: [0.769, 0.385] };
export const REPONSE = { cris: [0.71, 2.14, 3.93], mains: [1.07, 1.25, 2.5, 2.68] };
/* Le moment du match, et ce que l'organiste a sous la main. Les airs mineurs gardent leur moment : la tension, l'autre club puni. */
export const MOMENTS = {
  ouverture: ['ouverture', 'toreador', 'guillaume-tell', 'walkyries', 'nuit', 'fanfare'],
  arret: ['appel', 'toreador', 'guillaume-tell', 'alouette', 'cucaracha', 'nuit', 'donna', 'walkyries'],
  tension: ['appel', 'montagne', 'destin', 'toccata'],
  punition: ['marche-funebre', 'destin', 'toccata'],
  but: ['but', 'cancan', 'saints', 'joie', 'alouette', 'fanfare'],
  entracte: ['donna', 'cucaracha', 'toreador', 'cancan'],
  victoire: ['au-revoir', 'joie', 'saints', 'fanfare'],
};
const sacs = new Map();
let dernier = null;
/* L'air d'une maison, à ses grands moments : l'ouverture, le but, la victoire. */
const MAISON = { HFD: 'fanfare' };
/** Le prochain air du moment, chez le club `chez` : chaque moment vide son sac avant de recommencer, et jamais deux fois le même air de suite. */
export function prochainAir(moment, chez) {
  if (MAISON[chez] && MOMENTS[moment].includes(MAISON[chez])) return (dernier = MAISON[chez]);
  let sac = sacs.get(moment);
  if (!sac || !sac.length) sacs.set(moment, sac = MOMENTS[moment].map(a => [Math.random(), a]).sort((a, b) => a[0] - b[0]).map(x => x[1]));
  if (sac[0] === dernier && sac.length > 1) sac.push(sac.shift());
  return (dernier = sac.shift());
}
