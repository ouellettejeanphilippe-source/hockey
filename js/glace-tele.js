/*
 * SUR GLACE À LA TÉLÉ (JP, 22 déc. 2026 : « logos dans gameclock, visage et nom lors de but », « que ce soit la carte du
 * joueur » ; docs/decisions.md, docs/glace-immersion.md). Le tableau, l'écran d'un but, les casquettes d'un tour du chapeau.
 *
 * Ici, aucun dé et rien du moteur : l'écran (js/sur-glace.js) donne les buts du journal et les événements, et le hasard des
 * casquettes est `hache` ; ce qui se pose sur la glace ne s'y pose qu'à l'arrêt. Les fonctions pures se rejouent en
 * Node (`check_tele`) ; la vraie carte (`cartonDe`, js/repechage.js) se charge à part, jamais attendue.
 */
import { L, W, LIGNE_BUT } from './physique.js';
import { horsGlace } from './glace-foule.js';
import { esc, hache, poser } from './util.js';
import { fondDeClub } from './glace-encadres.js';

/* ---------- le tableau ---------- */
/* Bâti une fois : les écussons ne se redemandent pas chaque seconde, seuls les chiffres changent. `clubs` : { A, B }, chacun
   { tag, bg, ecusson } ; rend la fonction qui le met à jour. */
export function tableauDeTele(T, clubs) {
  const cote = eq => { const c = clubs[eq]; return `<span class="sg-pointage" style="--eq:${c.bg}">${c.ecusson ? `<img src="${esc(c.ecusson)}" alt="">` : ''}<span class="sg-club">${esc(c.tag)}</span><b></b></span>`; };
  T.innerHTML = `<span class="sg-clubs">${cote('A')}${cote('B')}</span><span class="sg-temps"><b></b><small></small></span><span class="sg-tirs"><b></b><span>Tirs</span><b></b></span>`;
  const [a, b, heure, tA, tB] = T.querySelectorAll('b'), per = T.querySelector('small');
  return m => { poser(a, String(m.A)); poser(b, String(m.B)); poser(heure, m.heure); poser(per, m.periode); poser(tA, String(m.tirs.A)); poser(tB, String(m.tirs.B)); };
}

/* ---------- l'après-but, en trois plans ---------- */
/*
 * COMME UNE VRAIE DIFFUSION (JP, 24 déc. 2026 : *faire l'animation post but plus comme la vraie télé* ; docs/decisions.md) : la
 * célébration de près et le nom du marqueur, la reprise au ralenti et de près, puis sa carte et le pointage. Le balayage à
 * l'écusson passe entre les plans ; un bouton passe tout.
 */
export const DUREE_CARTE = 3.3;
/* LE PLAN SERRÉ : `attend` s après le but (la rondelle dans le filet et la lumière se voient), l'image se rapproche du marqueur en
   `monte` s, jusqu'à `fois`. C'est le canevas déjà peint qu'on agrandit : aucun dessin de plus. */
const SERRE = { attend: 0.45, monte: 0.45, fois: 2.1 };
const doux = u => { const k = Math.min(1, Math.max(0, u)); return k * k * (3 - 2 * k); };
export const planSerre = (t, sansMouvement = false) => (sansMouvement ? 1 : 1 + (SERRE.fois - 1) * doux((t - SERRE.attend) / SERRE.monte));
export const bandeSortie = t => t >= SERRE.attend;
/* Le cadre d'une image agrandie `z` fois : le point `p` de l'écran va au milieu de ce que la bande du bas laisse voir (`bas` px), sans
   jamais découvrir le bord du canevas. Rend [x, y], la translation. */
export function serrerSur(p, z, { w, h }, bas = 0) {
  const un = (v, taille, milieu) => Math.min(0, Math.max(taille * (1 - z), milieu - v * z));
  return [un(p.x, w, w / 2), un(p.y, h, (h - bas) / 2)];
}
/* Combien de buts le marqueur du but `i` du journal a dans ce match, celui-là compris (les tirs de barrage n'en sont pas). */
export const totalDuMarqueur = (journal, i) => (journal[i] && journal[i].qui ? journal.slice(0, i + 1).filter(j => j.qui === journal[i].qui && !j.fusillade).length : 0);
const ecu = c => (c.ecusson ? `<img src="${esc(c.ecusson)}" alt="${esc(c.tag)}">` : `<i>${esc(c.tag)}</i>`);
const enMots = n => `<b>${esc(n).split(' ').map(m => `<span>${m}</span>`).join(' ')}</b>`;   // un nom composé change de ligne en entier, jamais à son trait d'union
const auClub = b => `--eq:${b.bg};--eq-ink:${b.ink};--eq-stripe:${b.stripe}`;
/*
 * L'écran d'un but. `b` : { tag, bg, ink, stripe, ecusson, quand, pile: [{ tag, ecusson, points, bg, ink }], total, marqueur,
 * passes: [noms] }. La bande du plan serré, puis la carte et le pointage. Sans marqueur connu, l'écusson du club prend la
 * place de la carte.
 */
export function bandeDuBut(b) {
  return `<div class="sg-bande-but" style="${auClub(b)}"><h3><span class="sg-bande-ecu">${ecu(b)}</span><strong>But !</strong></h3>
    <p>${b.marqueur ? enMots(b.marqueur) : ''}<span>${b.total > 1 ? `Son ${b.total}e but ce match` : esc(b.quand)}</span></p></div>`;
}
export function ecranDuBut(b) {
  const passes = b.passes.length ? `Passe${b.passes.length > 1 ? 's' : ''} : ${b.passes.map(enMots).join(' ')}` : b.marqueur ? 'Sans aide' : '';
  return `${fondDeClub(b.bg, b.ecusson)}<div class="sg-but-carte"><span class="sg-but-ecu">${ecu(b)}</span></div>
    <div class="sg-but-dit" style="${auClub(b)}"><p class="sg-but-quand">${esc(b.quand)}</p>${b.total ? `<p><b class="sg-but-total">${b.total}</b> <span>but${b.total > 1 ? 's' : ''} ce match</span></p>` : ''}<p class="sg-but-passes">${passes}</p></div>
    <div class="sg-but-pile">${b.pile.map(c => `<span class="${c.tag === b.tag ? 'sg-compte' : ''}" style="--eq:${c.bg};--eq-ink:${c.ink}">${ecu(c)}<em>${esc(c.tag)}</em><b>${c.points}</b></span>`).join('')}</div>`;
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

/* Les photos d'action d'un plateau (js/glace-encadres.js), sur chaque `[data-photo]` : le visage tient la place d'ici là, et reste s'il n'y en a pas. */
export async function poserLesPhotos(ou, joueur) {
  try {
    const [, { photoAction }] = await gabarit();
    for (const n of ou.querySelectorAll('[data-photo]')) {
      const p = joueur(n.dataset.photo), im = new Image(), src = p && photoAction(p);
      if (src) { im.src = src; im.alt = ''; im.decode().then(() => { n.replaceChildren(im); }).catch(() => {}); }
    }
  } catch { /* les visages restent */ }
}

/* ---------- la reprise habillée ---------- */
/* LE BALAYAGE À L'ÉCUSSON, avant et après la reprise : un panneau à la couleur du club traverse l'écran et le couvre en entier
   `couvre` s après son départ ; l'image change dessous. La reprise commence d'autant plus tard : l'arrêt ne s'allonge pas. */
export const BALAI = { couvre: 0.3, duree: 0.6 };
/* AU BUT, LE GRAND : il couvre `couvre` s après son départ, tient `tenu` s, puis découvre la reprise : le mot en plein écran, le marqueur
   devant, les bras en l'air (`eq`, js/glace-heros.js). */
export const GRAND_BALAI = { couvre: 0.3, tenu: 1.5 };
const lames = '<i></i><i></i><i></i>';
export const grandBalai = b => `<div class="but" style="--eq:${b.bg};--eq-ink:${b.ink};--eq-stripe:${b.stripe};--dure:${2 * GRAND_BALAI.couvre + GRAND_BALAI.tenu}s">${lames}${b.ecusson ? `<img src="${esc(b.ecusson)}" alt="">` : ''}<strong>${[...'But !'].map((c, i) => `<b style="--i:${i}">${c === ' ' ? '\u00a0' : c}</b>`).join('')}</strong><canvas class="sg-pl-heros" data-heros data-vite data-eq="${b.eq}" data-geste="fete"></canvas></div>`;
export const balai = b => `<div style="--eq:${b.bg};--eq-stripe:${b.stripe};--dure:${BALAI.duree}s">${lames}${b.ecusson ? `<span><img src="${esc(b.ecusson)}" alt=""></span>` : ''}</div>`;
/* LA CAMÉRA PART DE PRÈS ET SE RAPPROCHE ENCORE (JP, 24 déc. 2026 : *replays zoomed in*) : le grossissement de l'image, `k` de 0 (le
   début de la reprise) à 1 (sa fin). */
const APPROCHE = { depart: 1.5, plus: 0.8, des: 0.25 };
export const approche = (k, sansMouvement = false) => (sansMouvement ? 1 : APPROCHE.depart + APPROCHE.plus * doux((k - APPROCHE.des) / (1 - APPROCHE.des)));
/* `b` : { bg, stripe, ecusson, titre, dit, quand } : en haut, la marque de la reprise ; en bas, ce qu'elle montre. */
export const bandesDeReprise = b => `<div style="--eq:${b.bg}">${b.ecusson ? `<img src="${esc(b.ecusson)}" alt="">` : ''}<b>Reprise</b><span>${esc(b.quand || '')}</span></div>
  <div style="--eq:${b.bg}">${b.ecusson ? `<img src="${esc(b.ecusson)}" alt="">` : ''}<p><b>${esc(b.titre || '')}</b><span>${esc(b.dit || '')}</span></p></div>`;

/* ---------- les reprises aux arrêts de jeu ---------- */
/*
 * AU SIFFLET, LE PLUS BEAU GESTE DES DERNIÈRES SECONDES REVIENT (JP, 24 déc. 2026 : *tous les arrêts de jeu, replays zoomed in et ou
 * stats avec transition*) : un arrêt, un poteau, une grosse mise en échec, la punition. De `avant` à `apres` s autour du geste,
 * à `vitesse` ; jamais deux arrêts de suite (les stats prennent l'autre), rien de plus vieux que `frais`. Aucun dé.
 */
export const RALENTI = { avant: 1.5, apres: 0.45, vitesse: 0.45, frais: 3.6, attente: 0.5 };
const POIDS = { punition: 5, plongeon: 4, poteau: 4, arret: 2, echec: 3 }, ARRETS_REVUS = /^(gel|horsjeu|degagement|vitre|punition)$/;
/* Le geste d'un événement, ou null : { t, poids, genre, eq, sujet : l'id que la caméra suit (null : la rondelle), titre, dit }. */
export function gesteARevoir(v, { t, nom, gardien, tireur }) {
  const de = tireur ? `${nom(tireur)} tirait` : '';
  if (v.type === 'arret' && v.equipe) { const g = gardien(v.equipe); return { t, genre: 'arret', poids: v.plongeon ? POIDS.plongeon : POIDS.arret, eq: v.equipe, sujet: null, titre: `${g.nom}, l'arrêt`, dit: [`Son ${g.arrets}${g.arrets > 1 ? 'e' : 'er'} arrêt`, de].filter(Boolean).join(' · ') }; }
  if (v.type === 'poteau' && tireur) return { t, genre: 'poteau', poids: POIDS.poteau, eq: tireur[0], sujet: null, titre: 'Le poteau !', dit: nom(tireur) };
  if (v.type === 'echec' && v.fort) return { t, genre: 'echec', poids: POIDS.echec, eq: v.qui[0], sujet: v.sur, titre: nom(v.qui), dit: `Sa mise en échec sur ${nom(v.sur)}` };
  if (v.type === 'punition' && v.qui) return { t, genre: 'punition', poids: POIDS.punition, eq: v.equipe, sujet: v.qui, titre: `${nom(v.qui)}, puni`, dit: String(v.genre || '') };
  return null;
}
export function gesteDeLArret(gestes, genre, t, dernierRevu) {
  if (dernierRevu || !ARRETS_REVUS.test(genre || '')) return null;
  return gestes.filter(g => t - g.t <= RALENTI.frais).reduce((m, g) => (!m || g.poids >= m.poids ? g : m), null);
}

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
