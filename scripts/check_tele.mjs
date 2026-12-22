/*
 * SUR GLACE À LA TÉLÉ (JP, 22 déc. 2026 ; docs/decisions.md) — js/glace-tele.js, les fonctions mêmes que l'écran appelle,
 * sans navigateur : le recul de l'image, le compte des buts d'un marqueur, l'écran du but, les casquettes. Ce qui se voit
 * (le tableau, la carte, la reprise) est à `essai_glace_but.mjs`.
 *
 *   node scripts/check_tele.mjs      (instantané ; dans tout.mjs)
 */
import { DUREE_CARTE, recul, fenetre, totalDuMarqueur, ecranDuBut, CASQUETTES, CASQUETTE, tourDuChapeau, lancerLesCasquettes, casquetteA } from '../js/glace-tele.js';
import { horsGlace } from '../js/glace-foule.js';
import { MATCH, CELEBRATION, LIGNE_BUT } from '../js/physique.js';
import { exiger, verdict } from './verdict.mjs';

/* ---------- le recul ---------- */
const pas = Array.from({ length: 421 }, (_, i) => recul(i * DUREE_CARTE / 420));
exiger('l\'image part du plein écran et y revient', recul(0) === 0 && recul(DUREE_CARTE) === 0 && Math.max(...pas) === 1);
exiger('elle glisse, sans saut', pas.every((v, i) => !i || Math.abs(v - pas[i - 1]) < 0.05));
exiger('la carte se lit au moins 2,5 s, la carte dure 3,5 s', pas.filter(v => v === 1).length / 420 * DUREE_CARTE > 2.5 && Math.abs(DUREE_CARTE - 3.5) < 1e-9, `${DUREE_CARTE} s`);
exiger('le mouvement réduit : elle saute de l\'un à l\'autre', Array.from({ length: 50 }, (_, i) => recul(i / 14, true)).every(v => v === 0 || v === 1));
exiger('debout et couché, l\'image reculée reste plus grande que la moitié de l\'écran', fenetre({ w: 390, h: 844 }) > 0.5 && fenetre({ w: 844, h: 390 }) > 0.5);

/* ---------- le compte ---------- */
const but = (qui, equipe = 'B', plus = {}) => ({ t: 1, qui, equipe, aides: [], fusillade: false, punition: false, ...plus });
const J = [but('a'), but('b', 'A'), but('a'), but(null), but('a', 'B', { fusillade: true }), but('b', 'A'), but('b', 'A'), but('a'), but('a')];
exiger('le total du marqueur compte ses buts, jamais ceux des tirs de barrage', [0, 1, 2, 5, 6, 7, 8].map(i => totalDuMarqueur(J, i)).join() === '1,1,2,2,3,3,4');
exiger('un but sans marqueur connu n\'a pas de total', totalDuMarqueur(J, 3) === 0);
exiger('le tour du chapeau : au troisième but d\'un local, une fois', J.map((_, i) => tourDuChapeau(J, i, 'B')).join() === J.map((_, i) => i === 7).join());

/* ---------- l'écran du but ---------- */
const club = (tag, points) => ({ tag, points, ecusson: '' });
const E = plus => ecranDuBut({ tag: 'MTL', bg: 'red', ink: 'white', stripe: 'blue', ecusson: '', quand: '2e · 4:12', pile: [club('SJS', 1), club('MTL', 2)], total: 1, marqueur: 'Lafleur', passes: [], ...plus });
exiger('un but : « 1 but ce match », « Sans aide »', E().includes('>1</b> <span>but ce match') && E().includes('Sans aide'));
exiger('deux buts, deux passeurs, au pluriel', /buts ce match/.test(E({ total: 2 })) && /Passes : Shutt Jacques Lemaire</.test(E({ passes: ['Shutt', 'Jacques Lemaire'] }).replace(/<\/?(b|span)>/g, '')));
exiger('sans marqueur connu : ni total, ni « Sans aide »', !/ce match|Sans aide/.test(E({ total: 0, marqueur: null })));
exiger('un nom ne s\'écrit jamais en HTML', !E({ passes: ['<img>'] }).includes('<img>'));

/* ---------- les casquettes ---------- */
exiger('le dessin tient dans son cadre', CASQUETTE.every(l => l.length === CASQUETTE[0].length));
for (const cote of [1, -1]) for (const t of [3.2, 61.73, 1204.9]) {
  const l = lancerLesCasquettes(t, cote), ou = `but à ${t} s, bout ${cote}`;
  exiger(`${ou} : toutes tombent sur la glace, autour du filet où il a compté`, l.length === CASQUETTES.nombre && l.every(c => horsGlace(c.x, c.y) < 0 && c.x * cote > LIGNE_BUT - 16 && horsGlace(c.x0, c.y0) > 0), `${l.length}`);
  exiger(`${ou} : dispersées, trois teintes`, Math.max(...l.map(c => c.y)) - Math.min(...l.map(c => c.y)) > 12 && new Set(l.map(c => c.teinte)).size === 3);
  exiger(`${ou} : tombées avant la fin de la célébration`, l.every(c => casquetteA(c, CELEBRATION.duree, MATCH.pauses.but - CELEBRATION.duree).z === 0));
  exiger(`${ou} : parties avant la reprise du jeu, jamais sur la glace en jeu`, l.every(c => !casquetteA(c, MATCH.pauses.but, 0) && !casquetteA(c, 3.4, 0.1)));
}
exiger('le même but lance les mêmes casquettes', JSON.stringify(lancerLesCasquettes(9, 1)) === JSON.stringify(lancerLesCasquettes(9, 1)) && JSON.stringify(lancerLesCasquettes(9, 1)) !== JSON.stringify(lancerLesCasquettes(12, 1)));
verdict('Sur glace à la télé : le but et le tour du chapeau');
