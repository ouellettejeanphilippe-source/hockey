/*
 * LES IMAGES ENTRE LES IMAGES (JP, 23 déc. 2026 : *ajouter frames aux joueurs, gardiens, arbitre, foule*). Les planches de
 * Sur glace ont peu de poses : ce module en tire des images neuves, au pixel, comme on anime un pantin. Une image est une
 * liste de rangées (un caractère par pixel, `.` pour le vide). Pur, sans DOM : l'écran (js/sur-glace.js) les cuit comme les
 * autres, `check_pantin` les juge en Node. Aucun pixel n'est mélangé : chacun vient tel quel de la planche.
 */
const decaler = (l, dx) => (dx > 0 ? '.'.repeat(dx) + l.slice(0, -dx) : dx < 0 ? l.slice(-dx) + '.'.repeat(-dx) : l);
/* Le haut du corps descend de `n` pixels : les genoux plient, les patins ne bougent pas (des rangées de la hanche se cachent). */
export const plier = (rangs, hanche, n = 1) => [...Array(n).fill('.'.repeat(rangs[0].length)), ...rangs.slice(0, hanche - n), ...rangs.slice(hanche)];
/* La tête (tout ce qui est au-dessus de `cou`) regarde d'un côté. */
const regarder = (rangs, cou, dx) => rangs.map((l, y) => (y < cou ? decaler(l, dx) : l));
/* Le tronc penche de `dx` pixels aux épaules, de la moitié au ventre, de rien à la hanche. */
const pencher = (rangs, hanche, dx) => rangs.map((l, y) => (y < hanche - 14 ? decaler(l, dx) : y < hanche - 5 ? decaler(l, Math.trunc(dx / 2)) : l));
/* Une jambe, celle du côté `cote` (-1 : à gauche de l'image) du `pivot`, plus ouverte (`k` > 1) ou plus serrée ; elle se plie à partir de la hanche. */
function ouvrir(rangs, hanche, pivot, cote, k) {
  return rangs.map((l, y) => {
    if (y <= hanche) return l;
    const kk = 1 + (k - 1) * Math.min(1, (y - hanche) / 6);
    let o = '';
    for (let x = 0; x < l.length; x++) o += (x - pivot) * cote <= 0 ? l[x] : l[Math.round(pivot + (x - pivot) / kk)] ?? '.';
    return o;
  });
}
/* Un patin levé de `n` pixels, du même côté : la jambe qui revient. */
const lever = (rangs, hanche, pivot, cote, n) => rangs.map((l, y) => {
  if (y <= hanche + 14) return l;
  const s = rangs[y + n] ?? '';
  let o = '';
  for (let x = 0; x < l.length; x++) o += (x - pivot) * cote <= 0 ? l[x] : s[x] ?? '.';
  return o;
});
const bords = (rangs, y0) => rangs.slice(y0).reduce(([a, b], l) => { const g = l.search(/[^.]/); return g < 0 ? [a, b] : [Math.min(a, g), Math.max(b, l.search(/\.*$/) - 1)]; }, [Infinity, -1]);
const milieu = l => { const g = l.search(/[^.]/); return Math.round((g + l.search(/\.*$/) - 1) / 2); };

/*
 * LA FOULÉE EN SEIZE TEMPS. Une planche a six images : les pieds joints, la jambe qui part, la jambe tendue, puis pareil de
 * l'autre jambe. Entre elles : la jambe à mi-chemin, le patin levé au retour, les genoux pliés au départ de la poussée, le
 * tronc qui passe sur la jambe d'appui. Douze images par vue (`IMAGES`), seize temps par tour (`TEMPS`).
 */
export const HANCHES = [40, 48, 51, 46, 49];   // par vue : la rangée de la hanche, dans les planches de la foulée
export const IMAGES = 12;
export const TEMPS = [0, 1, 2, 3, 4, 3, 5, 1, 6, 7, 8, 9, 10, 9, 11, 7];
/*
 * LA JAMBE QUI MANQUAIT : de face (0), la poussée de la gauche n'avait qu'une jambe ; de dos (1), la même perdait son patin.
 * Ses jambes sont celles de l'autre poussée, retournées autour de l'appui, sous les gants (`y`) ; le haut du corps reste.
 */
const RETOURNEES = { 0: { de: [1, 2], vers: [4, 5], axe: 48, y: 54 }, 1: { de: [4, 5], vers: [1, 2], axe: 51, y: 51 } };
function completer(planches, vue) {
  const M = RETOURNEES[vue];
  if (!M) return planches;
  const r = [...planches];
  M.vers.forEach((k, i) => {
    const source = planches[M.de[i]];
    r[k] = planches[k].map((l, y) => (y < M.y ? l : Array.from(l, (_, x) => source[y][2 * M.axe - x] ?? '.').join('')));
  });
  return r;
}
/*
 * LES CROISÉS (JP, 23 déc. 2026 : « des animations quand ça tourne ») : dans une courbe, quand c'est la jambe du dedans qui
 * pousserait, celle de dehors passe par-dessus l'autre. `interieur` : le côté du centre de la courbe dans l'image (-1 à gauche).
 * La jambe de dehors, de la cuisse au patin, traverse de `CROISE[temps]` pixels au patin, et se peint par-dessus.
 */
const CROISE = [4, 9, 13, 17, 15, 7];
function croiser(rangs, hanche, vue, interieur, temps) {
  const haut = hanche + (vue ? 3 : 13), fin = bords(rangs, hanche + 14), pivot = Math.round((fin[0] + fin[1]) / 2), bas = rangs.reduce((b, l, y) => (/[^.]/.test(l) ? y : b), 0);
  return rangs.map((l, y) => {
    if (y <= haut) return l;
    const d = Math.round(CROISE[temps] * Math.min(1, (y - haut) / (bas - haut - 6))) * interieur, o = [...l], jambe = [];
    for (let x = 0; x < l.length; x++) if ((x - pivot) * interieur < 0 && l[x] !== '.') { jambe.push([x + d, l[x]]); o[x] = '.'; }
    for (const [x, c] of jambe) if (o[x] !== undefined) o[x] = c;
    return o.join('');
  });
}
/* Cette image de la foulée se croise-t-elle ? De profil, jamais ; de trois quarts, les deux poussées partent du même côté de l'image
   (vers l'arrière) : c'est la moitié du tour qui dit la jambe ; de face et de dos, la première moitié pousse vers la droite de l'image, ou vers la gauche. */
export const secroise = (vue, n, interieur) => !!interieur && vue !== 2 && (n < 6) === (interieur * [1, -1, 0, -1, -1][vue] > 0);
export function imageDeFoulee(brutes, vue, n, interieur = 0) {
  const planches = completer(brutes, vue);
  const h = HANCHES[vue], [joint, part, tendu] = planches.slice(n < 6 ? 0 : 3, n < 6 ? 3 : 6), e = n % 6;
  const pied = r => bords(r, h + 14), [j, p, t] = [joint, part, tendu].map(pied), pivot = milieu(tendu[h]);
  const cote = Math.abs(t[0] - j[0]) >= Math.abs(t[1] - j[1]) ? -1 : 1, i = cote < 0 ? 0 : 1;
  if (secroise(vue, n, interieur)) return plier(croiser(joint, h, vue, interieur, e), h);
  if (!e) return joint;
  // de face, les gants pendent plus bas que la hanche : la jambe ne s'ouvre qu'en dessous ; et jamais au-delà de la planche
  const amid = (de, vers, image, but) => ouvrir(image, h + (vue ? 0 : 12), pivot, cote, Math.max(0.5, Math.min(1, ((de[i] + vers[i]) / 2 - pivot) / (but[i] - pivot) || 1)));
  if (e === 1) return plier(amid(j, p, part, p), h);
  if (e === 2) return plier(pencher(part, h, -cote), h);
  if (e === 3) return pencher(amid(p, t, tendu, t), h, -cote);
  if (e === 4) return pencher(tendu, h, -2 * cote);
  return lever(part, h, pivot, cote, 2);
}

/*
 * LES GESTES QUI VIVENT, `geste~souffle,tete,jambe` : le souffle (0 ou 1, les épaules descendent d'un pixel), la tête vers la
 * rondelle (-1, 0, 1, dans le sens de l'image), la jambe (-1, 1 : le petit pas de ce côté ; 2 : les deux à moitié ouvertes).
 */
const CORPS = {   // par vue : la hanche, le cou
  repos: [[48, 22], [46, 21], [43, 21], [41, 22], [42, 22]],
  garde: [[53, 34], [53, 33], [50, 33]],
  papillon: [[59, 37], [62, 36], [60, 37]],
};
export const vit = geste => !!CORPS[geste];
/* Une planche sans repères (`passe`, `protege`, `echec`) : la hanche et le cou à leur part de la hauteur, du casque aux patins. */
const reperer = rangs => { const plein = l => l.replace(/\./g, '').length > 5, haut = rangs.findIndex(plein), bas = rangs.findLastIndex(plein); return [Math.round(haut + 0.55 * (bas - haut)), Math.round(haut + 0.19 * (bas - haut))]; };
/* La tête basse de `n` pixels, par-dessus les épaules. */
const baisser = (rangs, cou, n) => rangs.map((l, y) => { const t = y - n < cou && y >= n ? rangs[y - n] : '', s = y < cou ? '' : l; return Array.from(l, (_, x) => (t[x] && t[x] !== '.' ? t[x] : s[x] || '.')).join(''); });
/* `pli` : les genoux, `baisse` : la tête, `epaules` : le tronc de côté, en pixels : les gestes de js/glace-gestes.js. */
export function gesteQuiVit(rangs, geste, vue, souffle = 0, tete = 0, jambe = 0, pli = 0, baisse = 0, epaules = 0) {
  const [hanche, cou] = CORPS[geste]?.[vue] || reperer(rangs), pivot = milieu(rangs[hanche]);
  let r = rangs;
  if (jambe === 2) r = ouvrir(ouvrir(r, hanche, pivot, -1, 0.72), hanche, pivot, 1, 0.72);
  else if (jambe) r = ouvrir(r, hanche, pivot, jambe, 0.8);
  if (tete) r = regarder(r, cou, tete);
  if (baisse) r = baisser(r, cou, baisse);
  if (epaules) r = pencher(r, hanche, epaules);
  return souffle + pli ? plier(r, hanche, souffle + pli) : r;
}

/*
 * L'ARBITRE EN QUATRE TEMPS. Ses planches n'ont qu'un pas de face (5) et un de profil (6) : ailleurs, une jambe puis l'autre
 * revient sous lui. `pose` : son image ; `temps` : de 0 à 3 ; rend les rangées, et si l'image se retourne.
 */
const TAILLE_ARBITRE = 32;   // la rangée de sa ceinture
const PAS = [];   // calculés une fois
export const pasDArbitre = (atlas, pose, temps) => PAS[pose * 4 + temps] ||= unPas(atlas, pose, temps);
function unPas(atlas, pose, temps) {
  const de = p => { const large = Math.max(...atlas[p].map(l => l.length)); return atlas[p].map(l => l.padEnd(large, '.')); };
  if (pose === 0) { const r = de(5), m = milieu(r[TAILLE_ARBITRE]); return { rangs: temps % 2 ? ouvrir(r, TAILLE_ARBITRE, m, -1, 0.5) : r, retourne: temps > 1 }; }
  if (pose === 2) { const r = de(6), m = milieu(r[TAILLE_ARBITRE]); return { rangs: ouvrir(r, TAILLE_ARBITRE, m, -1, [1, 0.7, 0.35, 0.7][temps]), retourne: false }; }
  const r = de(pose), m = milieu(r[TAILLE_ARBITRE]);
  return { rangs: temps % 2 ? plier(ouvrir(r, TAILLE_ARBITRE, m, temps === 1 ? -1 : 1, 0.55), TAILLE_ARBITRE) : r, retourne: false };
}
