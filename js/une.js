/**
 * LA UNE (V41, 22 déc. 2026 ; docs/refonte-v41-interfaces-simples.md, la direction A). JP : « Aussi, interfaces, tous modes,
 * plus simples, a la nhl 26 ». Un écran dit une chose : les deux clubs, deux à six lignes (un mot, sa valeur), une barre
 * blanche sous le pouce. Ce qui se lit ou se règle en détail s'ouvre d'une ligne (`vueHtml`), et « Retour » en revient.
 *
 * Des chaînes, sans état ni écoute : le mode garde les siens (js/sur-glace.js, le premier). Chaque chose touchée porte
 * `data-pause`, ce que le mode lit ; `data-focus` rend le focus quand l'écran se refait. Les règles : `check_simple`.
 */
import { esc } from './util.js';

const attributs = o => Object.entries(o).filter(([, v]) => v != null && v !== false).map(([k, v]) => ` data-${k}="${esc(String(v))}"`).join('');

/* Les deux clubs côte à côte, chacun sur sa couleur : `{ band, logo, n, nom, mot, attr }` (`logo` est du HTML, `attr` : il se touche). */
function duelHtml(clubs) {
  return `<div class="une-duel">${clubs.map(c => {
    const e = c.attr ? 'button' : 'div';
    return `<${e}${c.attr ? ` type="button"${attributs(c.attr)}` : ''} class="une-club" style="--eq-bg:${c.band.bg};--eq-ink:${c.band.ink};--eq-raie:${c.band.stripe || c.band.ink}"><span class="une-ecu" aria-hidden="true">${c.logo.replace(/ style="[^"]*"/, '')}</span><b class="une-n">${esc(String(c.n))}</b><span class="une-nom">${esc(c.nom)}</span>${c.mot ? `<small>${esc(c.mot)}</small>` : ''}</${e}>`;
  }).join('')}</div>`;
}
/* Trois chiffres au plus, un club de chaque côté : `[à gauche, le mot, à droite]`. */
const chiffresHtml = L => (L.length ? `<dl class="une-chiffres">${L.map(([a, mot, b]) => `<div><dd>${esc(String(a))}</dd><dt>${esc(mot)}</dt><dd>${esc(String(b))}</dd></div>`).join('')}</dl>` : '');
/* Une ligne : le mot, sa valeur, le chevron si elle ouvre un écran ; sans `ouvre`, elle agit sur place. */
const ligneHtml = l => `<button type="button" class="une-ligne${l.ouvre ? ' une-ouvre' : ''}"${attributs(l.attr)}><b>${esc(l.mot)}</b><span>${esc(l.valeur || '')}</span></button>`;
const barreHtml = b => `<button type="button" class="une-barre"${attributs(b.attr)}>${esc(b.mot)}</button>`;
const teteHtml = ({ gauche, titre, droite }) => `<header class="une-tete">${gauche ? `<button type="button" class="une-coin"${attributs(gauche.attr)}>${gauche.retour ? '<i aria-hidden="true">‹</i>' : ''}${esc(gauche.mot)}</button>` : ''}<h2>${esc(titre)}</h2>${typeof droite === 'string' ? `<span class="une-droite">${esc(droite)}</span>` : droite ? `<button type="button" class="une-coin"${attributs(droite.attr)}>${esc(droite.mot)}</button>` : ''}</header>`;

/* L'écran : la tête (un coin, le titre, un mot à droite), les clubs, trois chiffres ou une phrase, les lignes, la barre. */
export const uneHtml = ({ gauche, titre, droite, clubs, chiffres = [], phrase = '', lignes, barre }) => `<div class="une">${teteHtml({ gauche, titre, droite })}
  <div class="une-haut">${duelHtml(clubs)}${chiffresHtml(chiffres)}${phrase ? `<p class="une-phrase">${esc(phrase)}</p>` : ''}</div>
  <nav class="une-lignes" aria-label="${esc(titre)}">${lignes.map(ligneHtml).join('')}</nav>
  ${barreHtml(barre)}</div>`;
/* Ce qu'une ligne ouvre : la même tête, le détail (le seul qui défile), la même barre au même endroit. */
export const vueHtml = ({ gauche, titre, droite, corps, barre }) => `<div class="une une-vue">${teteHtml({ gauche, titre, droite })}
  <div class="une-corps">${corps}</div>
  ${barreHtml(barre)}</div>`;
