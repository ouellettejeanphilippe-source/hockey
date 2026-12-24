/*
 * LES IMAGES ENTRE LES IMAGES (js/glace-pantin.js ; JP, 23 déc. 2026 : *ajouter frames aux joueurs, gardiens, arbitre, foule*),
 * jugées sur les vraies planches, sans navigateur : autant d'images neuves qu'on le dit, aucune déchirée, les deux jambes qui
 * poussent, les patins qui restent sur la glace.
 *
 *   node scripts/check_pantin.mjs      (une seconde ; dans tout.mjs)
 */
import { FOULEES_GLACE } from '../js/foulees.js';
import { GESTES_GLACE } from '../js/gestes-glace.js';
import { ATLAS_ARBITRE } from '../js/arena-props.js';
import { PLUS } from '../js/glace-gestes.js';
import { HANCHES, IMAGES, TEMPS, imageDeFoulee, gesteQuiVit, pasDArbitre } from '../js/glace-pantin.js';
import { exiger, informer, verdict } from './verdict.mjs';

const aPlat = d => d.split('|').map(l => l.replace(/\d+/g, n => '.'.repeat(+n)).padEnd(96, '.'));
const VUES = ['de face', 'de dos', 'de profil', '3/4 face', '3/4 dos'];
const encre = r => r.reduce((n, l) => n + l.replace(/\./g, '').length, 0);
const bas = r => r.findLastIndex(l => /[^.]/.test(l));
/* Les morceaux de plus de `min` pixels : une image d'un seul tenant n'en a qu'un. */
function morceaux(r, min = 12) {
  const vu = r.map(l => new Uint8Array(l.length)); let n = 0;
  r.forEach((l, y) => [...l].forEach((c, x) => {
    if (c === '.' || vu[y][x]) return;
    const pile = [[y, x]]; let k = 0; vu[y][x] = 1;
    while (pile.length) { const [a, b] = pile.pop(); k++; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if ((r[a + i]?.[b + j] ?? '.') !== '.' && !vu[a + i][b + j]) { vu[a + i][b + j] = 1; pile.push([a + i, b + j]); } }
    if (k >= min) n++;
  }));
  return n;
}

/* ---------- la foulée ---------- */
exiger('un tour de foulée : seize temps, toutes les images servent', TEMPS.length === 16 && new Set(TEMPS).size === IMAGES);
exiger('aucun temps ne répète le précédent, le tour se referme', TEMPS.every((n, i) => n !== TEMPS[(i + 1) % TEMPS.length]));
FOULEES_GLACE.forEach((v, vue) => {
  const p = v.slice(0, 6).map(aPlat), I = Array.from({ length: IMAGES }, (_, n) => imageDeFoulee(p, vue, n)), ou = VUES[vue];
  exiger(`${ou} : douze images différentes de 96 × 96`, new Set(I.map(r => r.join())).size === IMAGES && I.every(r => r.length === 96 && r.every(l => l.length === 96)));
  exiger(`${ou} : aucune n'est déchirée`, I.every(r => morceaux(r) === 1), I.map(r => morceaux(r)).join(' '));
  exiger(`${ou} : aucune n'enfle ni ne fond`, I.every(r => Math.abs(encre(r) / encre(p[0]) - 1) < 0.22), I.map(r => (encre(r) / encre(p[0])).toFixed(2)).join(' '));
  exiger(`${ou} : les patins restent sur la glace`, I.every(r => Math.abs(bas(r) - bas(p[0])) <= 6), I.map(bas).join(' '));
  // d'un temps à l'autre, le pied qui pousse avance : jamais un saut plus grand que celui des planches seules
  const pied = r => { const l = r.slice(HANCHES[vue] + 14), g = Math.min(...l.map(x => x.search(/[^.]/)).filter(x => x >= 0)), d = Math.max(...l.map(x => x.search(/\.*$/))); return [g, d]; };
  const saut = (a, b) => Math.max(...pied(a).map((x, i) => Math.abs(x - pied(b)[i])));
  const neuf = Math.max(...TEMPS.map((n, i) => saut(I[n], I[TEMPS[(i + 1) % 16]]))), vieux = Math.max(...[0, 1, 2, 1, 3, 4, 5, 4].map((n, i, t) => saut(p[n], p[t[(i + 1) % 8]])));
  exiger(`${ou} : le plus grand saut d'une jambe raccourcit`, neuf < vieux, `${vieux} → ${neuf} px`);
  if (vue < 2) {   // de face et de dos, une jambe puis l'autre s'écarte autant
    const gauche = pied(I[0])[0] - Math.min(...I.map(r => pied(r)[0])), droite = Math.max(...I.map(r => pied(r)[1])) - pied(I[0])[1];
    exiger(`${ou} : les deux jambes poussent autant`, Math.min(gauche, droite) / Math.max(gauche, droite) > 0.7, `${gauche} et ${droite} px`);
  }
});

/* ---------- les croisés d'une courbe ---------- */
for (const [vue, sens] of [0, 1, 3, 4].flatMap(v => [[v, -1], [v, 1]])) {
  const p = FOULEES_GLACE[vue].slice(0, 6).map(aPlat), droit = Array.from({ length: IMAGES }, (_, n) => imageDeFoulee(p, vue, n).join()), I = Array.from({ length: IMAGES }, (_, n) => imageDeFoulee(p, vue, n, sens));
  const croisees = I.filter((r, n) => r.join() !== droit[n]);
  exiger(`${VUES[vue]}, la courbe vers ${sens < 0 ? 'la gauche' : 'la droite'} : une jambe pousse, l'autre passe par-dessus`, croisees.length === 6 && new Set(croisees.map(x => x.join())).size === 6 && croisees.every(r => morceaux(r) <= Math.max(...p.map(morceaux)) + 1 && bas(r) >= Math.min(...p.map(bas)) && bas(r) <= Math.max(...p.map(bas))), `${croisees.length} images croisées, ${Math.max(...croisees.map(morceaux))} morceau`);
}

/* ---------- ceux qui attendent, le gardien ---------- */
// ce que l'écran demande : le souffle et la tête pour tous ; les petits pas à la garde ; les jambières à moitié au papillon
for (const [geste, vues, pas] of [['repos', 5, []], ['garde', 3, [-1, 1]], ['papillon', 3, [2]]]) for (let vue = 0; vue < vues; vue++) {
  const r = aPlat(GESTES_GLACE[geste][vue][2]), I = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, -1, 0], ...pas.map(j => [0, 0, j])].map(m => gesteQuiVit(r, geste, vue, ...m));
  exiger(`${geste}, ${VUES[vue]} : que des images différentes, le corps d'un seul tenant, les patins à leur place`, new Set(I.map(x => x.join())).size === I.length && I.every(x => morceaux(x) <= morceaux(r) && bas(x) === bas(r)), I.map(x => `${morceaux(x)}/${bas(x)}`).join(' '));
}

/* ---------- les gestes de plus : une planche pliée ---------- */
for (const [geste, { planche, temps }] of Object.entries(PLUS)) {
  const fautes = [];
  temps.forEach(([, , , , corps], k) => { if (corps) GESTES_GLACE[planche].forEach((d, vue) => {
    const r = aPlat(d[2]), I = [1, -1].map(m => gesteQuiVit(r, planche, vue, 0, corps[1] * m, 0, corps[0], corps[2], corps[3] * m));
    for (const x of I) if (x.length !== r.length || x.some(l => l.length !== 96) || morceaux(x) > morceaux(r) || bas(x) !== bas(r)) fautes.push(`${geste}${k + 1}/${vue} ${morceaux(r)}→${morceaux(x)} ${bas(r)}→${bas(x)}`);
  }); });
  exiger(`${geste}, plié au pixel : d'un seul tenant, les patins à leur place`, !fautes.length, fautes.slice(0, 3).join(', '));
}

/* ---------- l'arbitre ---------- */
for (let pose = 0; pose < 5; pose++) {
  const I = [0, 1, 2, 3].map(t => pasDArbitre(ATLAS_ARBITRE, pose, t)), vues = new Set(I.map(i => i.retourne + i.rangs.join()));
  exiger(`l'arbitre, vue ${pose} : il patine, d'un seul tenant`, vues.size >= 3 && I.every(i => morceaux(i.rangs) === 1), `${vues.size} images`);
}
informer('les images neuves', `foulée ${IMAGES} par vue au lieu de 6 ; repos, garde et papillon de 4 à 6 au lieu d'une ; arbitre 3 ou 4 par vue`);
verdict('Sur glace — les images entre les images');
