/*
 * LE MÊME MATCH PARTOUT (JP, 30 déc. 2026 : *je veux aussi que les in games soient plus proches* ; sur carte, maquette à l'appui : « Oui,
 * partout » ; docs/refonte-v47-le-meme-match.md). Le direct (82-0, Rogue, Simulé, À cartes), Sur table et Sur glace prennent ici leur
 * pointage, leurs onglets et leurs tableaux : la pause et la fin se lisent pareil, seuls la glace et ses gestes sont à chaque mode. À plat,
 * comme le cadre des menus (js/cadre.js). Ce module ne sait rien du mode : du HTML, aucun écouteur.
 */
import { esc, poser } from './util.js';

/* Un club : { tag, nom, bg, ink, ecu (en HTML), an (sa saison, si elle aide à le reconnaître), buts }. */
const cote = (c, k) => {
  const morceaux = [`<span class="pt-ecu" aria-hidden="true">${c.ecu}</span>`, `<span class="pt-tag" aria-label="${esc(c.nom)}">${esc(c.tag)}${c.an ? `<small>${esc(c.an)}</small>` : ''}</span>`, `<span class="pt-buts" data-cote="${k}"><b>${c.buts ?? 0}</b></span>`];
  return `<span class="pt-eq" style="--eq-bg:${c.bg};--eq-ink:${c.ink}">${(k === 'A' ? morceaux : morceaux.reverse()).join('')}</span>`;
};
/* Le pointage : 48 px, un club de chaque bord, l'heure (ou le tour) au milieu et la période dessous. */
export const pointage = (A, B, { temps = '', per = '' } = {}) => `<div class="pt" role="group" aria-label="Le pointage">${cote(A, 'A')}<span class="pt-heure"><b class="pt-temps">${esc(temps)}</b><small class="pt-per">${esc(per)}</small></span>${cote(B, 'B')}</div>`;
/* Bâti une fois ; rend ce qui le met à jour, sans récrire ce qui n'a pas changé. */
export function poserLePointage(el, A, B) {
  el.innerHTML = pointage(A, B);
  const [a, b, temps, per] = ['[data-cote="A"] > b', '[data-cote="B"] > b', '.pt-temps', '.pt-per'].map(s => el.querySelector(s));
  return m => { poser(a, String(m.A)); poser(b, String(m.B)); poser(temps, m.temps); poser(per, m.per); };
}

export const motDePeriode = n => `${n}${n === 1 ? 're' : 'e'}`;

/* La rangée du haut à la pause et à la fin : ‹ qui ramène, le pointage. `gauche`, `droite` : des boutons ; vide, la place reste. */
export const haut = (gauche, centre, droite = '<i></i>') => `<header class="mt-haut">${gauche}${centre}${droite}</header>`;
/* `L` : [[clé, mot]]. Le choisi est souligné. */
export const onglets = (L, ici) => L.map(([k, mot]) => `<button type="button" role="tab" id="mt-o-${k}" data-onglet="${k}" data-focus="o-${k}" aria-selected="${k === ici}" aria-controls="mt-p-${k}">${esc(mot)}</button>`).join('');
/* Une stat par ligne, un club de chaque bord. `L` : [[la leur, le mot, l'autre]] ; en HTML quand un nom se touche. */
export const comparer = L => `<table class="mt-cmp"><tbody>${L.map(([a, mot, b]) => `<tr><td>${a}</td><th scope="row">${mot}</th><td>${b}</td></tr>`).join('')}</tbody></table>`;
/* Par période : `mots` les colonnes, `L` : [{ mot (en HTML), n: [par période], total }]. */
export const parPeriode = (mots, L) => `<table class="mt-per"><thead><tr><th>Par période</th>${mots.map(m => `<th>${m}</th>`).join('')}<th>T</th></tr></thead><tbody>${L.map(x => `<tr><td>${x.mot}</td>${x.n.map(v => `<td>${v}</td>`).join('')}<td class="mt-tot">${x.total}</td></tr>`).join('')}</tbody></table>`;
/* Les trois étoiles. `L` : [{ visage, nom, dit }], en HTML. */
export const etoiles = L => (L.length ? `<ol class="mt-etoiles">${L.map(x => `<li><span class="mt-visage">${x.visage}</span><span><b>${x.nom}</b><small>${x.dit}</small></span></li>`).join('')}</ol>` : '');
/* La fin : qui gagne, puis un mot. */
export const titreDeFin = (mot, dit) => `<h2>${esc(mot)}</h2><p>${esc(dit)}</p>`;
/* Une bascule de la pause : ce que c'est, ce que ça fait, et son état. */
export const bascule = (geste, mot, dit, oui) => `<button type="button" class="mt-ligne" role="switch" data-mt="${geste}" aria-checked="${oui}"><span>${esc(mot)}<small>${esc(dit)}</small></span><b>${oui ? 'Oui' : 'Non'}</b></button>`;
export const porte = (geste, mot, dit) => `<button type="button" class="mt-ligne" data-mt="${geste}"><span>${esc(mot)}<small>${esc(dit)}</small></span><b aria-hidden="true">›</b></button>`;
