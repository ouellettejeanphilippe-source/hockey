/*
 * OUVRIR UNE POCHETTE (V35 ; JP, 12 déc. 2026 : *je veux des vraies ouvertures de pack avec juice*). Le rituel, tranché par
 * JP : déchirer, puis retourner. La pochette scellée au centre ; on la glisse du pouce (ou on la touche, ou A) et le papier
 * part ; les cartes sortent en pile, face cachée, et chaque toucher en retourne une. La rareté se devine avant : le dos luit
 * à la couleur de son palier, et une rare tremble ; elle se retourne en `pic`, les autres en `notable` ou en rien (js/mouvement.js).
 * « Tout retourner » va vite. Sous `prefers-reduced-motion`, rien ne bouge : les cartes sont là, face visible.
 *
 * UN SEUL COMPOSANT pour toutes les ouvertures : les pochettes de joueurs et les récompenses du Rogue (js/run-scenes.js
 * `sceneOuverture`), les pochettes de cartes de la bêta. Le glisser qui déchire vit chez l'hôte (js/run-jeu.js). Il ne sait rien
 * de ce qui sort : l'hôte lui tend ses cartes, chacune { face (la vraie carte du jeu, telle quelle), dos, palier (0 à 4), mot }.
 * L'état vit dans la vue de l'hôte, jamais dans la sauvegarde : { dechiree, vues (les cartes retournées), anime (ce que le
 * dernier geste fait bouger) }. L'ouverture n'écrit rien : fermer en plein rituel et rouvrir montre ce qui est sorti.
 *
 * LE DOM PORTE TOUJOURS LE VRAI CONTENU : une carte face cachée a sa face dans le DOM, tournée ; le jus se pose par-dessus.
 */
import { CARTES, FAMILLE, ADJOINTS } from './combat.js';
import { CHANCES_DU_BANC } from './collection.js';
import { carteHtml, dosDeJeu } from './cartes.js';
import { jouerSon } from './sons.js';
import { notable, pic } from './mouvement.js';
import { esc } from './util.js';

/* Le palier à partir duquel une carte est rare : elle tremble face cachée, et se retourne en `pic`. */
const RARE = 3;

/* Une ouverture neuve, de `n` cartes ; `reduit` (le mouvement réduit) : tout est déjà ouvert. */
export const ouvertureNeuve = (n, reduit) => ({ dechiree: !!reduit, vues: reduit ? Array.from({ length: n }, (_, i) => i) : [], anime: null });
export const ouvertureFinie = (O, n) => O.dechiree && O.vues.length >= n;

/*
 * UN GESTE DU RITUEL, pur : `ouvrir-dechirer`, `ouvrir-retourner` (la carte `v`), `ouvrir-tout` (déchire s'il le faut, puis
 * retourne ce qui reste). Rend ce qui s'est passé ({ dechire, vient : les cartes retournées }), ou null si rien n'a bougé.
 */
export function gesteDOuverture(O, a, v, n) {
  let vient = [], dechire = false;
  if (a === 'ouvrir-dechirer' && !O.dechiree) dechire = true;
  else if (a === 'ouvrir-retourner' && O.dechiree) { const i = Number(v); if (i >= 0 && i < n && !O.vues.includes(i)) vient = [i]; }
  else if (a === 'ouvrir-tout') { dechire = !O.dechiree; vient = Array.from({ length: n }, (_, i) => i).filter(i => !O.vues.includes(i)); }
  if (!dechire && !vient.length) return null;
  O.dechiree = true;
  O.vues.push(...vient);
  O.anime = { dechire, vient };
  return O.anime;
}

/*
 * LA SCÈNE DU RITUEL : la pochette scellée (un bouton qu'on glisse, `data-glisse`), puis le papier qui part et les cartes
 * en pile ; ce qui se lit dessous dit le geste d'après. `pochette` : la pochette de l'hôte, telle qu'il la vend ; `dit` :
 * la ligne quand tout est retourné. Une carte face cachée est un bouton ; retournée, elle se lit.
 */
export function ouvertureHtml(O, cartes, { pochette, dit = '' }) {
  const n = cartes.length, an = O.anime || { dechire: false, vient: [] }, reste = n - O.vues.length;
  const premiere = cartes.findIndex((_, i) => !O.vues.includes(i));
  const carte = (c, i) => {
    const vue = O.vues.includes(i), k = an.vient.indexOf(i);
    const cls = `ov-carte ov-p${c.palier}${!vue && c.palier >= RARE ? ' ov-rare' : ''}${vue ? ' ov-vue' : ''}${k >= 0 ? ' ov-vient' : ''}`;
    const dedans = `<span class="ov-pivot"><span class="ov-dos">${c.dos}</span><span class="ov-face">${c.face}</span></span><span class="ov-mot">${c.mot || ''}</span>`;
    return vue ? `<div class="${cls}" data-i="${i}" data-p="${c.palier}" style="--i:${i};--k:${Math.max(0, k)}">${dedans}</div>`
      : `<button type="button" class="${cls}" data-a="ouvrir-retourner" data-v="${i}" data-i="${i}" data-p="${c.palier}" style="--i:${i}" aria-label="Retourner la carte ${i + 1} de ${n}"${i === premiere ? ' data-ici' : ''}>${dedans}</button>`;
  };
  if (!O.dechiree) return `<div class="ov"><button type="button" class="ov-pochette" data-a="ouvrir-dechirer" data-glisse data-ici aria-label="Déchirer la pochette">${pochette}<span class="ov-fil" aria-hidden="true"></span></button><p class="ov-dit">Glisse-la pour la déchirer</p></div>`;
  return `<div class="ov ov-ouverte${an.dechire ? ' ov-entre' : ''}">${an.dechire ? `<span class="ov-papier" aria-hidden="true"><span class="ov-bout">${pochette}</span><span class="ov-reste">${pochette}</span></span>` : ''}
    <div class="ov-tas" style="--n:${n};--col:${n > 4 ? Math.ceil(n / 2) : n}">${cartes.map(carte).join('')}</div>
    <p class="ov-dit" aria-live="polite">${reste ? `Touche une carte pour la retourner · ${n - reste} de ${n}` : dit}</p></div>`;
}

/*
 * LE JUS D'UN GESTE, une fois la scène redessinée (`racine` la porte) : le papier qui se déchire, la carte qui se retourne ;
 * la plus haute retournée donne le palier — rare : `pic` sur elle (la secousse de 4 px, douze particules), une fois sa face
 * tournée ; un palier de plus que l'ordinaire : `notable` ; l'ordinaire ne vibre pas.
 */
const FACE_TOURNEE = 260;
export function jusDeLOuverture(r, racine) {
  if (!r || !racine) return;
  if (r.dechire) { jouerSon('dechire'); notable(); }
  if (!r.vient.length) return;
  const els = r.vient.map(i => racine.querySelector(`.ov-carte[data-i="${i}"]`)).filter(Boolean);
  const haute = els.reduce((a, el) => (Number(el.dataset.p) > Number(a.dataset.p) ? el : a), els[0]), p = haute ? Number(haute.dataset.p) : 0;
  const delai = r.dechire ? 0.35 : 0;
  jouerSon('retourne', delai);
  if (p >= RARE) { jouerSon('recompense', delai + 0.2); setTimeout(() => pic(haute), FACE_TOURNEE + delai * 1000); }
  else if (p > 0 && !r.dechire) notable();
}

/*
 * LES CARTES D'UNE POCHETTE MIXTE (js/collection.js `tirerLesCartes`) : une carte de jeu, au format carte de hockey
 * (`carteHtml`), son niveau pour palier ; ou une charge d'adjoint, son palier tiré de sa chance (la plus rare, la plus haute).
 */
const GENRE = { att: 'attaque', def: 'defense', rob: 'tactique', jeu: 'synergie' };
const palierDeChance = p => (p <= 0.04 ? 3 : p <= 0.06 ? 2 : p <= 0.1 ? 1 : 0);
export function carteDeLaPochette(x) {
  if (x.adjoint) {
    const A = ADJOINTS[x.adjoint], chance = (CHANCES_DU_BANC.find(([k]) => k === x.adjoint) || [0, 1])[1], palier = palierDeChance(chance), c = { niveau: palier, genreCarte: 'synergie' };
    return { palier, mot: `Une charge · ×${x.n}`, dos: dosDeJeu(c), face: carteHtml({ cle: x.adjoint, ...c, ico: A.ico, nomHtml: esc(A.nom), typeHtml: 'Adjoint', lecture: true, statique: true }) };
  }
  const C = CARTES[x.cle], c = { niveau: (x.niv || C.niveau || 1) - 1, genreCarte: GENRE[FAMILLE[x.cle]] || 'tactique' };
  return { palier: c.niveau, mot: `${x.sort === 'nouvelle' ? 'Nouvelle' : `Doublon · ×${x.n}`}${x.auPaquet ? ' · au paquet' : ''}`, dos: dosDeJeu(c),
    face: carteHtml({ cle: x.cle, ...c, ico: C.ico, nomHtml: esc(C.nom), typeHtml: C.sorte === 'cond' ? 'À conditions' : 'Jeu sur glace', lecture: true, statique: true }) };
}
