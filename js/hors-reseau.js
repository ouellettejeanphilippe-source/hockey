/**
 * CE QUI NE VIENT PAS, FAUTE DE RÉSEAU : le mot, « Réessayer » et « Menu ». Sorti de js/game.js le 24 déc. 2026, pour que l'écran
 * titre (js/titre.js), qui n'attend plus le jeu, le dise aussi.
 */
import { fermerMenu } from './menu.js';

/*
 * UN MODE QUI NE S'OUVRE PAS (la revue du 21 déc. 2026 : un visiteur neuf qui perd le réseau touchait Sur glace ou Simulé, et
 * l'écran restait noir ; le module, chargé au clic, n'était jamais venu). Un mot court, « Réessayer » et « Menu » ; le réseau
 * revenu, ça repart seul.
 */
export function ouvrirLeMode(nom, charger, ouvrir, { retour, vierge }) {
  fermerMenu();
  let venu = false;
  charger().then(m => { venu = true; return ouvrir(m); }).catch(() => direHorsReseau(venu
    ? { encore: () => ouvrirLeMode(nom, charger, ouvrir, { retour, vierge }), retour }
    : { apres: ['cap82_mode', JSON.stringify({ nom, vierge })], retour }));
}
/*
 * UN MODULE QUI N'EST PAS VENU NE REVIENT PLUS (22 déc. 2026) : le navigateur garde l'échec d'un `import()` jusqu'au prochain
 * chargement de la page. « Réessayer » et le retour du réseau n'y faisaient rien ; il fallait recharger à la main. Alors la page
 * se recharge, et le démarrage rouvre ce qu'on demandait (`apres` : la clé de session et sa valeur) ; mais seulement quand le
 * serveur répond : hors réseau, recharger perdrait la page. (L'adresse du module avec un numéro au bout en ferait deux copies.)
 * `encore` : le module est là, c'est une saison qui manque ; elle se redemande sur place.
 */
export function direHorsReseau({ encore = null, apres = null, retour }) {
  const vieux = document.getElementById('horsReseau');
  if (vieux) vieux.fin();
  const el = document.createElement('div');
  el.id = 'horsReseau'; el.className = 'hors-reseau'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'horsReseauMot');
  el.innerHTML = `<p id="horsReseauMot"><b>Pas de réseau.</b> Ce mode ne s'est pas chargé.</p><small role="status">Ça repart seul quand le réseau revient.</small>
    <div class="hors-reseau-bas"><button type="button" class="btn" data-hr="menu">Menu</button><button type="button" class="btn go" data-hr="encore">Réessayer</button></div>`;
  document.body.append(el);
  const bouton = el.querySelector('[data-hr="encore"]'), mot = el.querySelector('small');
  let occupe = false, revenu = false;
  const fin = el.fin = () => { window.removeEventListener('online', auRetour); el.remove(); };
  const essayer = async attentes => {
    if (encore) { fin(); encore(); return; }
    if (occupe) return;
    occupe = true; revenu = false; mot.textContent = 'On réessaie…';
    const repond = await leServeurRepond(attentes);
    occupe = false;
    if (!el.isConnected) return;   // « Menu » entre-temps
    if (!repond && revenu) { auRetour(); return; }   // le réseau est revenu pendant l'essai
    if (!repond) { mot.textContent = 'Toujours pas de réseau. Ça repart seul quand il revient.'; return; }
    try { if (apres) sessionStorage.setItem(...apres); } catch { /* sans stockage : la page neuve s'ouvre au menu */ }
    location.reload();
  };
  const auRetour = () => { revenu = true; return essayer([0, 500, 1500, 4000]); };   // ms : le réseau se dit revenu un peu avant de répondre
  window.addEventListener('online', auRetour);
  bouton.onclick = () => essayer([0]);
  el.querySelector('[data-hr="menu"]').onclick = () => { fin(); retour(); };
  bouton.focus({ preventScroll: true });
}
/* Le serveur du jeu répond-il ? sw.js, que le travailleur de service ne garde jamais ; le numéro passe les autres caches. */
async function leServeurRepond(attentes) {
  for (const ms of attentes) {
    if (ms) await new Promise(r => setTimeout(r, ms));
    try { if ((await fetch(`sw.js?v=${Date.now()}`, { cache: 'no-store' })).ok) return true; } catch { /* pas encore */ }
  }
  return false;
}
