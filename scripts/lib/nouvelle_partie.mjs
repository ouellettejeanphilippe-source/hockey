/*
 * L'ÉCRAN « NOUVELLE PARTIE » DU 82-0 ET DE SUR TABLE, sous la main d'un essai (js/partie.js, docs/refonte-v48-nouvelle-partie.md) : chaque
 * ligne tourne par ses vraies flèches jusqu'au choix voulu ; `valeur` relit ce que l'écran dit.
 */
export const LANCER = '#partieModal [data-np="lancer"]', RAPIDE = '#partieModal [data-np="rapide"]';

/* La valeur d'une ligne telle qu'elle s'affiche : « Express », « Loto », « 1970-71 »… ; '' si la ligne n'est pas à l'écran. */
export const valeur = (page, g) => page.evaluate(g => {
  const f = document.querySelector(`#partieModal .cd-ligne [data-np="${g}"]`), s = f && f.parentElement.querySelector('select');
  return !f ? '' : s ? s.selectedOptions[0].textContent : f.parentElement.querySelector('b').textContent;
}, g);

export async function tourner(page, g, voulu) {
  for (let k = 0; k < 8 && await valeur(page, g) !== voulu; k++) await page.click(`#partieModal [data-np="${g}"][data-v="1"]`);
  const lu = await valeur(page, g);
  if (lu !== voulu) throw new Error(`Nouvelle partie : la ligne « ${g} » dit « ${lu} » au lieu de « ${voulu} »`);
}

export const choisirLaLigue = (page, v) => page.selectOption('#partieModal [data-liste="ligue"]', v);

/* Sur table s'ouvre sur le match rapide : l'onglet du tournoi montre le repêchage. */
export const auTournoi = page => page.click('#partieModal [data-np="facon"][data-v="tournoi"]');
