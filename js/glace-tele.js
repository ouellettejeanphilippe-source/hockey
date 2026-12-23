/*
 * SUR GLACE À LA TÉLÉ (JP, 22 déc. 2026 : « logos dans gameclock, visage et nom lors de but », « que ce soit la carte du
 * joueur » ; docs/decisions.md, docs/glace-immersion.md). Le tableau, l'écran d'un but, les casquettes d'un tour du chapeau.
 *
 * L'IMAGE RECULE : à l'arrêt, le canevas rapetisse vers le coin du haut à gauche et découvre l'écran du but, posé DESSOUS :
 * rien n'est jamais écrit sur la glace, et rien ne bouge que le canevas. Ici, aucun dé et rien du moteur : l'écran
 * (js/sur-glace.js) donne les buts du journal, et le hasard des casquettes est `hache`. Les fonctions pures se rejouent en
 * Node (`check_tele`) ; la vraie carte (`cartonDe`, js/repechage.js) se charge à part, jamais attendue.
 */
import { L, W, LIGNE_BUT } from './physique.js';
import { horsGlace } from './glace-foule.js';
import { esc, hache, poser } from './util.js';

/* ---------- le tableau ---------- */
/* Bâti une fois : les écussons ne se redemandent pas chaque seconde, seuls les chiffres changent. `clubs` : { A, B }, chacun
   { tag, bg, ecusson } ; rend la fonction qui le met à jour. */
export function tableauDeTele(T, clubs) {
  const cote = eq => { const c = clubs[eq]; return `<span class="sg-pointage" style="--eq:${c.bg}">${c.ecusson ? `<img src="${esc(c.ecusson)}" alt="">` : ''}<span class="sg-club">${esc(c.tag)}</span><b></b></span>`; };
  T.innerHTML = `<span class="sg-clubs">${cote('A')}${cote('B')}</span><span class="sg-temps"><b></b><small></small></span><span class="sg-tirs"></span>`;
  const [a, b, heure] = T.querySelectorAll('b'), per = T.querySelector('small'), tirs = T.querySelector('.sg-tirs');
  return m => { poser(a, String(m.A)); poser(b, String(m.B)); poser(heure, m.heure); poser(per, m.periode); poser(tirs, m.tirs); };
}

/* ---------- l'écran du but ---------- */
/* L'image recule, la carte se lit, l'image revient, en secondes : pris au début de la reprise, l'arrêt ne s'allonge pas. */
const CARTE = { recul: 0.4, lire: 2.7, retour: 0.4 };
export const DUREE_CARTE = CARTE.recul + CARTE.lire + CARTE.retour;
/* La part du recul (0 : plein écran, 1 : dans son coin), `t` s après son début ; sans mouvement, elle saute de l'un à l'autre. */
export function recul(t, sansMouvement = false) {
  if (t <= 0 || t >= DUREE_CARTE) return 0;
  if (sansMouvement) return 1;
  const k = Math.min(1, t / CARTE.recul, (DUREE_CARTE - t) / CARTE.retour);
  return k * k * (3 - 2 * k);
}
/* La taille de l'image reculée, en part de l'écran : debout, la carte tient dessous ; couché, à droite. */
const FENETRE = { debout: 0.6, couche: 0.6825 };
export const fenetre = ({ w, h }) => (w > h ? FENETRE.couche : FENETRE.debout);
/* Combien de buts le marqueur du but `i` du journal a dans ce match, celui-là compris (les tirs de barrage n'en sont pas). */
export const totalDuMarqueur = (journal, i) => (journal[i] && journal[i].qui ? journal.slice(0, i + 1).filter(j => j.qui === journal[i].qui && !j.fusillade).length : 0);
/*
 * L'écran d'un but. `b` : { tag, bg, ink, stripe, ecusson, quand, pile: [{ tag, ecusson, points }], total, marqueur,
 * passes: [noms] }. Sans marqueur connu, l'écusson du club prend la place de la carte.
 */
export function ecranDuBut(b) {
  const ec = c => (c.ecusson ? `<img src="${esc(c.ecusson)}" alt="${esc(c.tag)}">` : `<i>${esc(c.tag)}</i>`);
  const nom = n => `<b>${esc(n).split(' ').map(m => `<span>${m}</span>`).join(' ')}</b>`;   // un nom composé change de ligne en entier, jamais à son trait d'union
  const passes = b.passes.length ? `Passe${b.passes.length > 1 ? 's' : ''} : ${b.passes.map(nom).join(' ')}` : b.marqueur ? 'Sans aide' : '';
  return `<div class="sg-but-bande" style="--eq:${b.bg};--eq-ink:${b.ink};--eq-stripe:${b.stripe}">
      <div><strong>But !</strong><span>${esc(b.quand)}</span></div>
      <div class="sg-but-pile">${b.pile.map(c => `<span>${ec(c)}<b>${c.points}</b></span>`).join('')}</div>
    </div>
    <div class="sg-but-carte"><span class="sg-but-ecu">${ec(b)}</span></div>
    <div class="sg-but-dit" style="--eq-ink:${b.ink}">${b.total ? `<p><b class="sg-but-total">${b.total}</b> <span>but${b.total > 1 ? 's' : ''} ce match</span></p>` : ''}<p class="sg-but-passes">${passes}</p></div>`;
}
/*
 * LA VRAIE CARTE (`cartonDe`, édition de base : aucune cote, rien qui contredise Sur glace), posée quand ses images sont là ;
 * d'ici là, ou sans réseau, l'écusson du club. Sa photo manque : le portrait, puis la silhouette du jeu, à la couleur du club.
 * La carte reste debout, même quand sa photo est couchée dans le classeur : l'écran du but n'a qu'une place.
 */
const gabarit = () => Promise.all([import('./repechage.js'), import('./cartes.js')]);
const ATTENTE_PHOTO = 1500;   // ms : une photo plus lente que ça laisse la carte à la silhouette
const demandees = new Set();
/* La photo d'un tireur, demandée dès son tir : au but, elle est déjà là. Sans photo, l'image de `visage` (`headshotHtml`, js/game.js :
   son portrait s'il en a un, sinon la silhouette ; un portrait absent ne se demande pas). Sans joueur, le gabarit seul. */
export function preparerLaCarte(p, visage = '') {
  if (p && demandees.has(p.id)) return;
  if (p) demandees.add(p.id);
  gabarit().then(([, { photoAction }]) => { const src = p && (photoAction(p) || (/src="([^"]+)"/.exec(visage) || [])[1]); if (src) new Image().src = src; }).catch(() => {});
}
export async function poserLaCarte(ou, p) {
  try {
    const [{ cartonDe, varsEquipe }, { photoAction, photoCouchee }] = await gabarit();
    const d = document.createElement('div');
    d.className = 'sg-but-carton'; d.style.cssText = varsEquipe(p);
    d.innerHTML = cartonDe(photoCouchee(p) ? { ...p, actionSrc: photoAction(p) } : p, { rar: 'commune' });
    const images = [...d.querySelectorAll('img')];
    for (const im of images) im.loading = 'eager';
    await Promise.race([Promise.all(images.map(im => im.decode().catch(() => {}))), new Promise(r => setTimeout(r, ATTENTE_PHOTO))]);
    for (const im of images) if (im.matches('.carton-action') && !im.naturalWidth) im.remove();
    ou.replaceChildren(d);
  } catch { /* le gabarit ne s'est pas chargé : l'écusson reste */ }
}

/* ---------- la reprise habillée ---------- */
/* LE BALAYAGE À L'ÉCUSSON, avant et après la reprise : un panneau à la couleur du club traverse l'écran et le couvre en entier
   `couvre` s après son départ ; l'image change dessous. La reprise commence d'autant plus tard : l'arrêt ne s'allonge pas. */
export const BALAI = { couvre: 0.3, duree: 0.6 };
export const balai = b => `<div style="--eq:${b.bg};--eq-stripe:${b.stripe};animation-duration:${BALAI.duree}s">${b.ecusson ? `<span><img src="${esc(b.ecusson)}" alt=""></span>` : ''}</div>`;
/* LA CAMÉRA SE RAPPROCHE du tir : le grossissement de l'image, `k` de 0 (le début de la reprise) à 1 (le but). C'est le
   canevas déjà peint qu'on agrandit autour de la rondelle : aucun dessin de plus. */
const APPROCHE = { des: 0.35, plus: 0.3 };
export function approche(k, sansMouvement = false) {
  const u = sansMouvement ? 0 : Math.min(1, Math.max(0, (k - APPROCHE.des) / (1 - APPROCHE.des)));
  return 1 + APPROCHE.plus * u * u * (3 - 2 * u);
}
export const bandesDeReprise = b => `<div style="--eq:${b.bg}">${b.ecusson ? `<img src="${esc(b.ecusson)}" alt="">` : ''}<b>Reprise</b><span>${esc([b.marqueur, b.quand].filter(Boolean).join(' · '))}</span></div><i></i>`;

/* ---------- la présentation d'avant-match ---------- */
/* L'aréna dans le noir, deux projecteurs, les deux écussons et les gardiens partants, en secondes ; ensuite, la courte. Un
   toucher la passe ; sinon elle se ferme seule et le match commence. */
export const PRESENTATION = { pleine: 4.5, courte: 1.6 };
/* `clubs` : { A, B }, chacun { nom, saison, bg, ink, ecusson, tag, gardien, visage (html), arr : sa cote, trio }. */
export function presentation(clubs) {
  const un = c => `<section style="--eq:${c.bg};--eq-ink:${c.ink}"><span class="sg-pres-ecu">${c.ecusson ? `<img src="${esc(c.ecusson)}" alt="">` : `<b>${esc(c.tag)}</b>`}</span>
      <div><h2>${esc(c.nom)}</h2><small>${esc(c.saison)}</small>
      <p class="sg-pres-g">${c.visage}<span><b>${esc(c.gardien)}</b><small>Gardien${c.arr ? ` · Arrêts ${c.arr}` : ''}</small></span></p><p class="sg-pres-trio">${esc(c.trio)}</p></div></section>`;
  return `<i class="sg-projo"></i><i class="sg-projo"></i><div class="sg-pres">${un(clubs.A)}${un(clubs.B)}</div><button type="button" class="btn go" data-rideau>▶ Au jeu</button>`;
}

/* ---------- les casquettes ---------- */
/*
 * LE TOUR DU CHAPEAU D'UN LOCAL : à son troisième but, la foule lance ses casquettes autour du filet où il a compté. Elles
 * tombent pendant la célébration, restent à l'arrêt et s'effacent avant la mise en jeu. Des dessins : la rondelle ni personne
 * ne les touche.
 */
const CHAPEAU = 3;
export const CASQUETTES = { nombre: 34, lancers: 1.6, vol: 0.75, haut: 4, fondu: 0.4, avant: 0.35 };
/* Une casquette, en pixels de sprite : k contour, c le tissu, l son reflet, o son ombre, v la visière, de l'autre couleur :
   assez grande et assez claire pour ne jamais passer pour une rondelle. */
export const CASQUETTE = ['...kkkkk....', '..kllcccok...', '..klccccok...', '.kcccccccok..', '.kooooooovkkk', '.kkkkkkvvvvvk', '......kkkkkk.'].map(l => l.padEnd(13, '.'));
export const tourDuChapeau = (journal, i, locaux) => !!journal[i] && journal[i].equipe === locaux && !journal[i].fusillade && totalDuMarqueur(journal, i) === CHAPEAU;
/* Où elles tombent : { x, y } sur la glace, { x0, y0 } d'où elles partent dans les gradins, `t` s après le but, `teinte` 0 à 2.
   `cle` : l'instant du but, en secondes ; `cote` : le bout de la glace (1 ou -1) où il a compté. */
export function lancerLesCasquettes(cle, cote) {
  const l = [];
  for (let i = 0; l.length < CASQUETTES.nombre && i < 400; i++) {
    const de = k => hache(Math.round(cle * 60) + i, k);
    const x = cote * (LIGNE_BUT + 2.5 - 17 * de(1)), y = (de(2) - 0.5) * W;
    if (horsGlace(x, y) > -0.8) continue;
    const parLeBout = L / 2 - Math.abs(x) < W / 2 - Math.abs(y);
    l.push({ x, y, x0: parLeBout ? cote * (L / 2 + 2) : x, y0: parLeBout ? y : Math.sign(y || 1) * (W / 2 + 2), t: CASQUETTES.lancers * de(3), teinte: Math.floor(de(4) * 3) });
  }
  return l;
}
/* Une casquette `t` s après le but, quand il reste `reste` s d'arrêt : { x, y, z, alpha }, ou null (pas encore lancée, partie). */
export function casquetteA(c, t, reste, sansMouvement = false) {
  const alpha = Math.min(1, (reste - CASQUETTES.avant) / CASQUETTES.fondu), k = sansMouvement ? 1 : (t - c.t) / CASQUETTES.vol;
  if (alpha <= 0 || t < c.t) return null;
  if (k >= 1) return { x: c.x, y: c.y, z: 0, alpha };
  return { x: c.x0 + (c.x - c.x0) * k, y: c.y0 + (c.y - c.y0) * k, z: CASQUETTES.haut * (1 - k) * (0.5 + k), alpha };
}
