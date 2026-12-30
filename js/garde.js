/*
 * LA SAUVEGARDE PROTÉGÉE (l'audit des modes, 19 déc. 2026). Tout le jeu vit dans le stockage du navigateur, et un
 * navigateur peut l'effacer de lui-même : Safari, en onglet, efface ce qu'un site a écrit après sept jours sans visite ;
 * tout navigateur vide un stockage « au mieux » quand le disque manque. Deux gardes, sans serveur :
 *
 *   - le stockage persistant (`navigator.storage.persist()`), demandé au titre quand il y a une partie à protéger, une
 *     fois par page : jamais à la première seconde d'un appareil neuf (Firefox le demande au joueur, et rien n'est à garder) ;
 *   - le jeu posé sur l'écran d'accueil, où Safari ne compte plus les sept jours : une ligne du titre le dit, sur iPhone et
 *     iPad par le geste de Safari (Partager, puis « Sur l'écran d'accueil » : Safari n'a pas d'invite), ailleurs par
 *     l'invite du navigateur (`beforeinstallprompt`), seulement s'il l'offre. Fermée, elle ne revient plus (`CLE`, à
 *     l'appareil : elle ne suit pas d'un appareil à l'autre).
 *
 * Fermée ou pas, « Installer le jeu » reste dans les Options (`rangeeInstaller` ; JP, 30 déc. 2026).
 *
 * Ce module ne lit pas les parties : js/menu.js lui dit s'il y a quelque chose à protéger.
 */
import { installeEnPleinEcran } from './plein-ecran.js';

const CLE = 'cap82_consigne';

let invite = null, demandee = false, installe = false;
const quandInvite = [];
const direLInvite = () => { for (const fn of quandInvite) fn(); };
if (typeof window !== 'undefined') {
  // Le navigateur offre l'installation : on garde son invite pour le bouton du titre, plutôt que sa bande à lui.
  window.addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); invite = ev; direLInvite(); });
  window.addEventListener('appinstalled', () => { invite = null; installe = true; direLInvite(); });
}

const estIos = (ua, tactile) => /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && tactile > 1);

/*
 * LA CONSIGNE À MONTRER, ou rien : 'ios' (le geste de Safari), 'invite' (le bouton qui installe) ou null. Rien sans partie à
 * protéger, rien dans le jeu déjà posé sur l'écran d'accueil, rien une fois fermée. Un iPad se dit Macintosh : il se
 * reconnaît à son écran tactile.
 */
export function consigneAMontrer({ ua = '', tactile = 0, autonome = false, invite = false, fermee = false, aProteger = false }) {
  if (!aProteger || autonome || fermee) return null;
  if (estIos(ua, tactile)) return 'ios';
  return invite ? 'invite' : null;
}

/* Ce que cet appareil dit de lui-même, pour `consigneAMontrer`. */
function ici(aProteger) {
  let fermee = false;
  try { fermee = localStorage.getItem(CLE) === '1'; } catch { /* stockage indisponible */ }
  const autonome = navigator.standalone === true || (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || installeEnPleinEcran();
  return { ua: navigator.userAgent || '', tactile: navigator.maxTouchPoints || 0, autonome, invite: !!invite, fermee, aProteger };
}

/* La ligne du titre, ou rien. Ses deux boutons passent par le menu (`data-menu`). */
export function consigneHtml(aProteger) {
  const quoi = consigneAMontrer(ici(aProteger));
  if (!quoi) return '';
  const fermer = '<button type="button" class="menu-consigne-x" data-menu="consigne-fermer" aria-label="Ne plus le dire">✕</button>';
  return quoi === 'ios'
    ? `<p class="menu-consigne">Safari efface une partie après sept jours sans visite. Pose le jeu sur ton écran d'accueil : Partager, puis « Sur l'écran d'accueil ».${fermer}</p>`
    : `<p class="menu-consigne">Installé, le jeu garde mieux ta partie.<button type="button" class="btn small" data-menu="installer">Installer</button>${fermer}</p>`;
}

/*
 * « INSTALLER LE JEU », DANS LES OPTIONS (JP, 30 déc. 2026, sur carte, au lieu d'un APK : même moteur, même vitesse). Toujours
 * là, avec ou sans partie : le bouton quand le navigateur offre son invite, sinon le geste à faire. Rend null dans le jeu
 * déjà installé, où il n'y a rien à dire.
 */
export function rangeeInstaller({ ua, tactile, autonome, invite: offerte, installe: posee } = { ...ici(false), installe }) {
  if (autonome) return null;
  if (posee) return { bouton: false, texte: 'C\'est installé. Ouvre le jeu de ton écran d\'accueil.' };
  if (offerte) return { bouton: true, texte: 'Comme une application, en plein écran. Tes parties restent.' };
  return { bouton: false, texte: estIos(ua, tactile) ? 'Dans Safari : Partager, puis « Sur l\'écran d\'accueil ».'
    : 'Dans le menu du navigateur : « Installer » ou « Ajouter à l\'écran d\'accueil ».' };
}

/* Fermée pour de bon, sur cet appareil. */
export function fermerLaConsigne() {
  try { localStorage.setItem(CLE, '1'); } catch { /* stockage indisponible : elle reviendra */ }
}

/* L'invite du navigateur ; acceptée ou refusée, elle ne resservira pas (le navigateur en refait une s'il le veut). */
export async function installer() {
  if (!invite) return;
  const i = invite;
  invite = null;
  i.prompt();
  const choix = await i.userChoice.catch(() => null);
  if (choix && choix.outcome === 'accepted') installe = true;
  direLInvite();
}

/* Le titre et les Options se redessinent quand l'invite arrive après eux (le navigateur l'offre quand il veut), ou part. */
export function surInvite(fn) { quandInvite.push(fn); }

/*
 * LE STOCKAGE PERSISTANT, demandé une fois par page s'il ne l'est pas déjà. Rend 'absent' (le navigateur ne le connaît
 * pas), 'deja', 'accorde' ou 'refuse' ; un navigateur qui lève une erreur compte pour un refus.
 */
export async function protegerLaSauvegarde(stockage = typeof navigator !== 'undefined' ? navigator.storage : null) {
  if (!stockage || typeof stockage.persist !== 'function') return 'absent';
  if (demandee) return 'deja';
  demandee = true;
  try {
    if (typeof stockage.persisted === 'function' && await stockage.persisted()) return 'deja';
    return (await stockage.persist()) ? 'accorde' : 'refuse';
  } catch { return 'refuse'; }
}
