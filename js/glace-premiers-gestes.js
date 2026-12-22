/*
 * SUR GLACE — LES TROIS GESTES DESSINÉS DU PREMIER MATCH (docs/decisions.md, « Apprendre les gestes », JP le 21 déc. 2026 :
 * *leçons à l'entraînement + rappel* ; au premier match, à la première mise au jeu, des pictogrammes et pas de phrases, pour les
 * deux façons de jouer au doigt). Le devis ne nomme pas les trois : le choix de l'assistant, accepté le 22 déc., est la mise au
 * jeu, patiner, le tir, chacun effacé à sa première réussite.
 *
 *   Un seul à la fois, celui qui sert à l'instant : la mise au jeu avant la chute, patiner ensuite, le tir quand ton joueur a la
 *   rondelle. Aux boutons, le dessin se pose sur le vrai rond de l'action (déplacé ou échangé par js/glace-boutons.js, il le
 *   suit) et sur l'anneau du manche ; à une main, sur la glace, là où le doigt fait le geste.
 *   Seulement au tout premier match joué de « Ton premier match » (« Jouer »), au doigt : qui a fait les leçons, ou déjà joué,
 *   ne les voit pas. Un match repris ne les montre plus.
 *
 *   La réussite   la mise au jeu : ton appui à `MEJ_LECON` s au plus de la chute, comme la leçon (l'écran dit « trop tôt »
 *                 au-delà de 40 ms : un appui à 600 ms n'efface pas le dessin) ; patiner : `PREMIERS.patine` s de pouce
 *                 sur le bâton ; le tir : un tir de ton joueur.
 */
import { MEJ_LECON } from './glace-lecons.js';

const PREMIERS = { patine: 0.6 };
export const premiersGestes = () => ({ mej: false, patiner: false, tir: false, patine: 0 });

/* Le geste utile à cet instant, un seul : 'mej', 'patiner', 'tir', ou null. */
export function gesteUtile(P, etat, eq) {
  if (!P || !etat) return null;
  if (etat.mej) return P.mej ? null : 'mej';
  const ctl = etat.controles[eq];
  if (!etat.enJeu || etat.arret || !ctl) return null;
  if (etat.rondelle.porteur === ctl) return P.tir ? null : 'tir';
  return P.patiner ? null : 'patiner';
}
/* Ce qu'un pas du moteur a réussi. `entree` : ce que ton joueur a reçu ; `tiens` : qui est à toi (au début de l'image et après). */
export function suivreLesGestes(P, eq, ev, entree, dt, tiens) {
  if (!P) return;
  for (const v of ev) {
    if (v.type === 'mej' && v.timing && v.timing[eq] != null && Math.abs(v.timing[eq]) <= MEJ_LECON) P.mej = true;
    if (v.type === 'tir' && tiens(v.qui)) P.tir = true;
  }
  if (entree && entree.doigt && (P.patine += dt) >= PREMIERS.patine) P.patiner = true;
}

/*
 * Le dessin, posé dans `racine` (un calque qui ne prend aucun doigt) : `quoi` (ou null, rien), `ou` { x, y, d } en px — le
 * centre et la taille de la cible —, `main` (à une main). Des traits et des flèches ; aucun mot.
 */
const TRAIT = 'fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"';
const DESSINS = {
  // le rond qui pulse et la rondelle qui tombe dessus
  mej: () => `<svg viewBox="-60 -60 120 120"><circle r="44" ${TRAIT} class="sgp-pouls"/><path d="M0 -104 V-74 M-10 -84 L0 -74 L10 -84" ${TRAIT}/><ellipse cy="-62" rx="12" ry="5" fill="currentColor"/></svg>`,
  // à une main : le doigt qui touche (deux ondes)
  mejMain: () => `<svg viewBox="-60 -60 120 120"><circle r="12" fill="currentColor"/><circle r="28" ${TRAIT} class="sgp-pouls"/><circle r="44" ${TRAIT} opacity=".5" class="sgp-pouls"/></svg>`,
  // quatre chevrons autour de l'anneau du manche
  patiner: () => `<svg viewBox="-80 -80 160 160"><circle r="20" fill="currentColor" class="sgp-glisse"/>${[0, 90, 180, 270].map(a => `<path transform="rotate(${a})" d="M-12 -58 L0 -70 L12 -58" ${TRAIT}/>`).join('')}</svg>`,
  // à une main : le doigt posé qui glisse
  patinerMain: () => `<svg viewBox="-80 -80 160 160"><circle cx="-30" cy="20" r="14" fill="currentColor" class="sgp-glisse"/><path d="M-30 20 Q 0 -10 40 -30 M28 -40 L40 -30 L26 -20" ${TRAIT}/></svg>`,
  // le rond du tir qui pulse, la rondelle qui part vers le haut (le filet adverse)
  tir: () => `<svg viewBox="-60 -60 120 120"><circle r="44" ${TRAIT} class="sgp-pouls"/><ellipse cy="-58" rx="12" ry="5" fill="currentColor"/><path d="M0 -68 V-112 M-12 -100 L0 -112 L12 -100" ${TRAIT}/></svg>`,
  // à une main : le doigt qui file vers le haut et se lève
  tirMain: () => `<svg viewBox="-60 -80 120 160"><circle cy="50" r="12" fill="currentColor"/><path d="M0 38 V-60 M-14 -46 L0 -60 L14 -46" ${TRAIT}/><path d="M-22 -10 H22" ${TRAIT} opacity=".5"/></svg>`,
};
export function poserLeGeste(racine, quoi, ou, main) {
  let g = racine.querySelector('.sgp-geste');
  if (!quoi || !ou) { if (g) g.hidden = true; return; }
  if (!g) { g = document.createElement('div'); g.className = 'sgp-geste'; g.setAttribute('aria-hidden', 'true'); racine.appendChild(g); }
  const cle = main ? `${quoi}Main` : quoi;
  if (g.dataset.geste !== cle) { g.innerHTML = DESSINS[cle](); g.dataset.geste = cle; }
  const d = Math.round(ou.d);
  Object.assign(g.style, { left: `${Math.round(ou.x - d / 2)}px`, top: `${Math.round(ou.y - d / 2)}px`, width: `${d}px`, height: `${d}px` });
  g.hidden = false;
}
