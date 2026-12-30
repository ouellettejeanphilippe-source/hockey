/*
 * LE PLEIN ÉCRAN (JP, 20 déc. 2026 : « Aussi, mode fullscreen pour tout le jeu », sur Android). Deux chemins :
 *   — installé sur l'écran d'accueil, le jeu s'ouvre déjà en plein écran (site.webmanifest, `display: fullscreen`) : rien à faire ;
 *   — dans le navigateur, le réglage « Plein écran » des Options. Le navigateur n'y entre que sur un geste de l'utilisateur :
 *     réglage allumé, le jeu y entre au premier toucher (ou à la première touche) de la séance, et y revient au toucher qui
 *     suit une sortie (le geste retour d'Android). Un refus du navigateur n'est jamais redemandé de la séance.
 * Sur iPhone, Safari n'a pas `requestFullscreen` pour une page : le réglage ne s'y montre pas ; le plein écran passe par
 * « Sur l'écran d'accueil ». L'orientation n'est jamais verrouillée.
 */
let voulu = false, refuse = false, branche = false;

/** Le navigateur sait mettre la page en plein écran (faux sur iPhone, et hors du navigateur). */
export const pleinEcranPossible = () => typeof document !== 'undefined'
  && typeof document.documentElement.requestFullscreen === 'function' && document.fullscreenEnabled !== false;

/** Le jeu installé s'est ouvert en plein écran : le réglage n'a rien à faire. Une page mise en plein écran répond aussi
 *  `display-mode: fullscreen` : elle a un `fullscreenElement`, le jeu installé n'en a pas. */
export const installeEnPleinEcran = () => typeof matchMedia === 'function' && matchMedia('(display-mode: fullscreen)').matches
  && !(typeof document !== 'undefined' && document.fullscreenElement);

function entrer(ev) {
  if (!voulu || refuse || document.fullscreenElement) return;
  // le geste qui active la page : un doigt ou un stylet qui se lève, la souris qui appuie, une touche
  if (ev && ev.type === 'pointerup' && ev.pointerType === 'mouse') return;
  if (ev && ev.type === 'pointerdown' && ev.pointerType !== 'mouse') return;
  document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => { refuse = true; });
}

/**
 * Allume ou éteint le plein écran voulu. `geste` : appelé dans un toucher (le bouton des Options), il y entre tout de suite ;
 * au chargement, il attend le premier toucher (une demande sans geste serait refusée, et compterait pour un refus).
 */
export function pleinEcran(allume, geste = false) {
  if (!pleinEcranPossible() || installeEnPleinEcran()) return;
  voulu = !!allume;
  if (voulu && !branche) {
    branche = true;
    for (const type of ['pointerup', 'pointerdown', 'keydown']) document.addEventListener(type, entrer, { capture: true, passive: true });
  }
  if (voulu && geste) { refuse = false; entrer(); }
  else if (!voulu && document.fullscreenElement) document.exitFullscreen().catch(() => { /* déjà sorti */ });
}
