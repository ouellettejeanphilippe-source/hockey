/**
 * LE PREMIER FICHIER DE LA PAGE (24 déc. 2026 ; JP : *Pourquoi le jeu commence en chargeant le vestiaire?*, *Charge juste le menu?*).
 *
 * L'ouverture n'a besoin que de l'écran titre : js/menu.js et la sauvegarde. Le jeu (js/game.js : le moteur, le 82-0, les données) se
 * charge au premier bouton qui le demande, une seule fois. Un rechargement en pleine partie, ou un mode que le réseau avait
 * retenu (js/hors-reseau.js), passe tout droit au jeu.
 */
import { afficherMenu, dessinerLaSynchro, poserLeJeu } from './menu.js';
import { migrer, nettoyerLesFantomes, lireIndex, partieActive, estVide } from './sauvegardes.js';
import { suivreLaSynchro, brancherParLeLien } from './synchro.js';
import { surveillerLaVersion } from './mise-a-jour.js';
import { direHorsReseau } from './hors-reseau.js';

const lu = cle => { try { return sessionStorage.getItem(cle); } catch { return null; } };
let palette = '', vierge = false;
try { palette = (JSON.parse(localStorage.getItem('cap82_opts') || '{}') || {}).palette || ''; } catch { /* stockage indisponible */ }
if (palette) document.documentElement.dataset.palette = palette;
migrer();
nettoyerLesFantomes();
try { vierge = !localStorage.getItem('cap82_opts') && !lireIndex().parties.length; } catch { /* stockage indisponible */ }

/*
 * LA SAUVEGARDE EN LIGNE (js/synchro.js) : ce qu'un autre appareil a envoyé se reçoit avant de JOUER, et la page se recharge sur
 * elle. Le titre n'attend pas ; le jeu, si, trois secondes au plus, puis la passe finit derrière.
 * Ouvert par le lien d'un code QR (js/synchro.js `lienPourBrancher`) : le jeton s'efface de l'adresse avant tout, puis cet
 * appareil se branche ; sa première passe est celle qu'on attend.
 */
const ancre = location.hash;
if (ancre.startsWith('#brancher=')) history.replaceState(null, '', location.pathname + location.search);
const enMatch = () => !!document.getElementById('glaceModal') && !document.querySelector('.sg-accueil');   // un match de Sur glace : pas de rechargement au milieu
const suivre = () => suivreLaSynchro({ recharger: () => location.reload(), occupe: enMatch, dire: dessinerLaSynchro });
const synchro = brancherParLeLien(ancre).then(r => { if (!r || r.etat !== 'recue') return suivre(); location.reload(); return r; });
const recue = Promise.race([synchro.catch(() => null), new Promise(r => setTimeout(r, 3000))]).then(r => !!r && r.etat === 'recue');

let enRoute = null;
const jeu = () => (enRoute = enRoute || recue.then(oui => (oui ? new Promise(() => {}) : import('./game.js').then(m => m.pret))));   // reçue, la page se recharge : rien ne s'ouvre

/*
 * LE MENU AU DÉPART (S77 ; JP : *un menu au départ pour choisir*) : à l'ouverture d'une session. Recharger la page pendant qu'on
 * joue retombe dans la partie ; sans rien à reprendre (la partie active est vide, et aucun écran n'attend), c'est le menu.
 */
const active = partieActive(), versLeJeu = lu('cap82_mode') || (lu('cap82_session') === '1' && (lu('cap82_apres') || (active && !estVide(active))));
function titre() {
  document.getElementById('boot').style.display = 'none';
  afficherMenu({
    vierge, enJeu: false, glace: true, cartes: true, exhibition: true, beta: true, charger: jeu,
    absent: b => {
      const nom = b.dataset.menu, mode = ['rogue', 'beta', 'glace', 'cartes', 'exhibition'].includes(nom);
      direHorsReseau({ apres: mode ? ['cap82_mode', JSON.stringify({ nom, vierge })] : null, retour: () => b.focus({ preventScroll: true }) });
    },
  });
  // Au clavier et à la manette, le jeu tient le focus et les flèches (js/game.js, js/manette.js) : le premier signe d'eux le charge.
  const venir = () => jeu().then(poserLeJeu).catch(() => { /* le bouton le dira */ });
  window.addEventListener('keydown', venir, { once: true });
  window.addEventListener('gamepadconnected', venir, { once: true });
}
// Sans réseau, une partie à reprendre le dit aussi : « Réessayer » la reprend, « Menu » ouvre le titre.
if (versLeJeu) jeu().catch(() => direHorsReseau({ retour: titre })); else titre();
// La version Web suit ce que le serveur publie, toute seule (js/mise-a-jour.js).
surveillerLaVersion();
