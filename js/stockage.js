/**
 * LA SAUVEGARDE QUI NE PASSE PAS (25 déc. 2026). Le stockage du navigateur plein, ou fermé, l'écriture échouait sans un mot : la
 * partie continuait en mémoire, et se perdait à la fermeture. L'échec se dit une fois, par-dessus tout ; une écriture qui
 * repasse retire le mot, et il pourra revenir.
 */
let dit = false;

/** Écrire, ou le dire. Rend vrai si c'est gardé. */
export function garderOuDire(cle, texte) {
  try { localStorage.setItem(cle, texte); } catch { direPlein(); return false; }
  if (dit) { dit = false; document.getElementById('stockagePlein')?.remove(); }
  return true;
}
function direPlein() {
  if (dit || typeof document === 'undefined') return;
  dit = true;
  const el = document.createElement('div');
  el.id = 'stockagePlein'; el.className = 'stockage-plein'; el.setAttribute('role', 'alert');
  el.innerHTML = `<p><b>Ta partie ne se garde plus.</b> Le navigateur n'a plus de place pour le jeu. Supprime une vieille partie au menu, sous Parties.</p>
    <button type="button" class="btn">Compris</button>`;
  el.querySelector('button').onclick = () => el.remove();
  document.body.append(el);
}
