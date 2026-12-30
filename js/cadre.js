/*
 * LE CADRE DES MENUS (JP, 30 déc. 2026 : *uniformiser les ui et ux de tous les modes […] comme les menus d'un nhl, différents d'un mode à
 * l'autre mais cohérents* ; sur carte : « Oui, l'hybride » ; docs/refonte-v46-un-match.md). Les mêmes morceaux pour chaque mode : ‹ à
 * gauche, le titre et le mode, ? à droite ; l'image du mode, qui prend la place qui reste ; les deux clubs et leurs flèches ; les lignes
 * d'options ; un seul bouton plein au bas. À plat : ni dégradé, ni ombre, ni relief. Le cadre ne sait rien du mode : `at` nomme l'attribut
 * que ce mode écoute (`data-exh`, `data-sg`, `data-a`, `data-np`), `data-cote` et `data-v` disent le reste.
 */
import { esc } from './util.js';
import { actionSrc, cadreAction, meilleurEnPhoto } from './actions.js';

export const eq = b => `--eq-bg:${b.bg};--eq-ink:${b.ink}`;

/* L'image d'un mode : une seule, coupée net ; `ou`, ce qu'elle garde au centre. */
export const imageDuMode = (src, ou = '50% 30%') => `<div class="cd-image" aria-hidden="true"><span><img src="${src}" alt="" decoding="sync" style="object-position:${ou}"></span></div>`;

/* L'image d'un match à deux clubs : leur meilleur pointeur en photo, côte à côte, coupées net. Un club sans photo garde sa couleur. */
export const imageDesClubs = camps => `<div class="cd-image" aria-hidden="true">${camps.map(({ joueurs, vif }) => {
  const p = meilleurEnPhoto(joueurs), c = p && cadreAction(p.id, p.s, p.t);
  return `<span style="--vif:${vif}">${p ? `<img src="${actionSrc(p.id, p.s, p.t)}" alt="" decoding="sync"${c ? ` style="object-position:${Math.round(100 * c[0])}% ${Math.round(60 * c[1])}%"` : ''}>` : ''}</span>`;
}).join('')}</div>`;

/* La page d'un menu : l'image, puis le menu sous le pouce ; `suite` attend dessous, son titre dépasse. Couché, l'image va à gauche. */
export const page = (image, menu, suite = '') => `<div class="cd-page">${image}<div class="cd-menu">${menu}</div></div>${suite ? `<div class="cd-suite">${suite}</div>` : ''}`;

/* Peindre un écran du mode. Le même écran garde son défilement ; le même geste, à sa nouvelle place, garde le focus. */
export function peindre(el, pas, html) {
  const la = el.contains(document.activeElement) ? document.activeElement.dataset.focus : null, haut = el.dataset.pas === pas ? el.querySelector('.cd-corps')?.scrollTop || 0 : 0;
  el.dataset.pas = pas;
  el.innerHTML = html;
  const corps = el.querySelector('.cd-corps');
  if (corps) corps.scrollTop = haut;
  if (la) el.querySelector(`[data-focus="${CSS.escape(la)}"]`)?.focus({ preventScroll: true });
}

/* `tourne` : gauche-droite tourne la ligne qui a le focus (Sur glace lit la manette lui-même) ; les flèches n'ont alors pas de focus à elles. */
export function cadre(at, { tourne = false } = {}) {
  const geste = (g, k, v, focus = g) => `data-${at}="${g}"${k ? ` data-cote="${k}"` : ''}${v == null ? '' : ` data-v="${esc(v)}"`} data-focus="${esc(focus)}"`;
  const fleche = (g, k, v, mot, focus = `${g}-${k}-${v}`) => `<button type="button" class="cd-fleche" ${geste(g, k, v, focus)}${tourne ? ' tabindex="-1"' : ''} aria-label="${esc(mot)}">${v < 0 ? '‹' : '›'}</button>`;
  const gd = (quoi, k) => (tourne ? ` data-gd="${quoi}" data-cote="${k}"` : '');

  const tete = ({ retour, dit, titre, sous = '', aide = null }) => `<header class="cd-tete">
      <button type="button" ${geste(retour, '', null, 'recule')} aria-label="${esc(dit)}">‹</button>
      <h2>${esc(titre)}${sous ? `<small>${esc(sous)}</small>` : ''}</h2>
      ${aide ? `<button type="button" ${geste(aide.geste)} aria-label="${esc(aide.dit)}">?</button>` : ''}
    </header>`;

  const saison = (k, qui, ici, saisons) => `<div class="cd-tourne">${fleche('annee', k, -1, 'La saison d\'avant')}
      <select data-saison="${k}"${gd('annee', k)} data-focus="saison-${k}" aria-label="La saison de ${esc(qui)}">${saisons.map(x => `<option value="${x}"${x === ici ? ' selected' : ''}>${x}</option>`).join('')}</select>
      ${fleche('annee', k, 1, 'La saison suivante')}</div>`;

  /* LES DEUX CLUBS : toucher un club les montre tous, ses flèches passent au voisin. `c` : { k, qui, nom, ecu, ov, dit, band, saison }. */
  const clubs = (cotes, saisons = null) => cotes.map(c => `<section class="cd-club" style="${eq(c.band)}" aria-label="${esc(c.qui)}">
      <button type="button" class="cd-club-b" ${geste('choisir', c.k, null, `club-${c.k}`)}${tourne ? ' data-gd="club"' : ''} aria-label="${esc(`${c.qui} : ${c.nom} ${c.saison}${c.ov ? `, ${c.ov}` : ''}. Changer de club`)}">
        <span class="cd-ecu"><span>${c.ecu}</span></span><span class="cd-mots"><b>${esc(c.nom)}</b><small>${esc(c.dit)}</small></span><b class="cd-ov">${c.ov || ''}</b></button>
      <div class="cd-tours"><div class="cd-tourne">${fleche('voisin', c.k, -1, 'Le club d\'avant')}<button type="button" class="cd-tous" ${geste('choisir', c.k, null, `tous-${c.k}`)} tabindex="-1">Les clubs</button>${fleche('voisin', c.k, 1, 'Le club suivant')}</div>${saisons ? saison(c.k, c.qui, c.saison, saisons) : ''}</div>
    </section>`).join('');

  /* L'année d'un club : les décennies, d'un saut (1984, puis 1994, ou la plus proche), puis la saison. */
  const epoque = (k, qui, ici, saisons) => {
    const dix = x => Math.floor(parseInt(x, 10) / 10) * 10, an = parseInt(ici, 10) % 10;
    return `<div class="cd-epoque"><div class="cd-dix" role="group" aria-label="La décennie">${[...new Set(saisons.map(dix))].sort((a, b) => a - b).map(d => {
      const v = saisons.filter(x => dix(x) === d).reduce((a, b) => (Math.abs(parseInt(b, 10) - d - an) < Math.abs(parseInt(a, 10) - d - an) ? b : a));
      return `<button type="button" ${geste('saut', k, v, `saut-${d}`)} aria-pressed="${d === dix(ici)}">${d}</button>`;
    }).join('')}</div>${saison(k, qui, ici, saisons)}</div>`;
  };

  /* Tous les clubs, leur cote ; un toucher prend. `L` : [{ v, nom, dit, ov, ecu, ici, pris }]. */
  const grille = (k, L, titre) => `<div class="cd-grille" role="group" aria-label="${esc(titre)}">${L.map(c => `<button type="button" ${geste('prendre', k, c.v, `prendre-${c.v}`)}${c.ici ? ' data-focus-premier' : ''} aria-pressed="${!!c.ici}"${c.pris ? ' disabled' : ''}>${c.ecu}<small>${esc(c.nom)}</small><b>${c.ov || ''}</b>${c.dit ? `<em>${esc(c.dit)}</em>` : ''}</button>`).join('')}</div>`;

  /* Une ligne : ce que c'est, ce que ça fait, et sa valeur entre deux flèches ; sans valeur, elle se lit. `liste` ([[valeur, mot]]) : plusieurs
     dizaines de choix, la valeur s'ouvre aussi en liste. */
  const ligne = (mot, dit, valeur = null, g = '', liste = null) => `<div class="cd-ligne"><span>${esc(mot)}<small>${esc(dit)}</small></span>${valeur == null ? '' : `<div class="cd-tourne">${fleche(g, '', -1, `${mot} : le choix d'avant`)}${liste ? `<select data-liste="${g}" data-focus="liste-${g}" aria-label="${esc(mot)}">${liste.map(([v, dire]) => `<option value="${v}"${v === valeur ? ' selected' : ''}>${esc(dire)}</option>`).join('')}</select>` : `<b aria-live="polite">${esc(valeur)}</b>`}${fleche(g, '', 1, `${mot} : le choix suivant`)}</div>`}</div>`;
  const porte = (g, mot, dit) => `<button type="button" class="cd-ligne" ${geste(g)}><span>${esc(mot)}<small>${esc(dit)}</small></span><i aria-hidden="true">›</i></button>`;

  /* Une rangée de choix : le choisi est souligné. `L` : [[geste, valeur, mot, choisi ?]]. */
  const rangee = (L, titre) => `<div class="cd-rangee" role="group" aria-label="${esc(titre)}">${L.map(([g, v, mot, ici]) => `<button type="button" ${geste(g, '', v, v == null ? g : `${g}-${v}`)}${ici == null ? '' : ` aria-pressed="${ici}"`}>${esc(mot)}</button>`).join('')}</div>`;
  const bouton = (g, mot, { plein = false, eteint = false, note = '' } = {}) => `<button type="button" class="btn${plein ? ' go' : ''}" ${geste(g, '', null, plein ? 'avance' : g)}${eteint ? ' disabled' : ''}><span>${esc(mot)}${note ? `<small>${esc(note)}</small>` : ''}</span></button>`;
  const pied = (...boutons) => `<div class="cd-pied">${boutons.join('')}</div>`;

  return { tete, clubs, epoque, grille, ligne, porte, rangee, bouton, pied };
}
