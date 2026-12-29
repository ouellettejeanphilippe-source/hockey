/*
 * SUR GLACE À LA TÉLÉ (JP, 22 déc. 2026 ; docs/decisions.md) — js/glace-tele.js, les fonctions mêmes que l'écran appelle,
 * sans navigateur : le plan serré, le cadre, les gestes revus aux arrêts, le compte des buts d'un marqueur, l'écran du but,
 * les casquettes. Ce qui se voit
 * (le tableau, la carte, la reprise) est à `essai_glace_but.mjs`.
 *
 *   node scripts/check_tele.mjs      (instantané ; dans tout.mjs)
 */
import { emission } from '../js/glace-segments.js';
import { DUREE_CARTE, planSerre, bandeSortie, serrerSur, RALENTI, gesteARevoir, gesteDeLArret, totalDuMarqueur, bandeDuBut, bandeDesPasses, CASQUETTES, CASQUETTE, tourDuChapeau, lancerLesCasquettes, casquetteA, BALAI, balai, approche, bandeDeReprise, PRESENTATION, presentation } from '../js/glace-tele.js';
import { horsGlace } from '../js/glace-foule.js';
import { MATCH, CELEBRATION, LIGNE_BUT, FILET } from '../js/physique.js';
import { anglesDuBut, angleDEnBas } from '../js/glace-angles.js';
import { surLePlan } from '../js/glace-arene.js';
import { exiger, verdict } from './verdict.mjs';

/* ---------- le plan serré, le cadre ---------- */
const pas = Array.from({ length: 251 }, (_, i) => planSerre(i / 100));
exiger('au but, l\'image se rapproche du marqueur, sans saut ni recul, au moins deux fois', pas[0] === 1 && pas.at(-1) >= 2 && pas.every((v, i) => !i || (v >= pas[i - 1] && v - pas[i - 1] < 0.06)));
exiger('… la rondelle dans le filet se voit d\'abord ; la bande sort avec le plan serré', planSerre(0.4) === 1 && !bandeSortie(0.4) && bandeSortie(0.5));
exiger('… et le plan tient au moins une seconde et demie avant la reprise', pas.filter(v => v === pas.at(-1)).length > 150 * (CELEBRATION.duree / 2.5) * 0.99, `${pas.filter(v => v === pas.at(-1)).length / 100} s`);
exiger('le mouvement réduit : le plan serré ne bouge pas', [0, 0.6, 2].every(t => planSerre(t, true) === 1));
const ecran = { w: 390, h: 844 };
exiger('le cadre ne découvre jamais le bord du canevas, où que soit le point', [-50, 0, 100, 195, 390, 500].every(x => [-80, 0, 300, 844, 1000].every(y => [1.2, 2.1].every(z => { const [a, b] = serrerSur({ x, y }, z, ecran, 200); return a <= 0 && b <= 0 && a + 390 * z >= 390 - 1e-9 && b + 844 * z >= 844 - 1e-9; }))));
exiger('… et le met au milieu quand il le peut', (([a, b]) => Math.abs(200 * 2 + a - 195) < 1e-9 && Math.abs(420 * 2 + b - 322) < 1e-9)(serrerSur({ x: 200, y: 420 }, 2, ecran, 200)));

/* ---------- les gestes revus aux arrêts ---------- */
{
  const c = { t: 10, nom: id => ({ 'B:1': 'Lemieux', 'A:4': 'Lowe' })[id], gardien: () => ({ nom: 'Moog', arrets: 11 }), tireur: 'B:1' };
  const A = gesteARevoir({ type: 'arret', equipe: 'A', gele: true }, c), P = gesteARevoir({ type: 'poteau' }, c), E = gesteARevoir({ type: 'echec', fort: true, qui: 'A:4', sur: 'B:1' }, c), U = gesteARevoir({ type: 'punition', qui: 'A:4', equipe: 'A', genre: 'rudesse' }, c);
  exiger('un arrêt, un poteau, une grosse mise en échec, une punition se revoient, chacun à son club et par son nom', A.eq === 'A' && A.titre === "Moog, l'arrêt" && /11e arrêt · Lemieux/.test(A.dit) && P.eq === 'B' && P.dit === 'Lemieux' && E.eq === 'A' && E.sujet === 'B:1' && /sur Lemieux/.test(E.dit) && U.sujet === 'A:4', JSON.stringify([A, P, E, U]));
  exiger('… une petite mise en échec, une passe : non', !gesteARevoir({ type: 'echec', fort: false, qui: 'A:4', sur: 'B:1' }, c) && !gesteARevoir({ type: 'passe' }, c));
  exiger('au sifflet, le plus gros geste des dernières secondes', gesteDeLArret([A, P, E], 'gel', 11) === P && gesteDeLArret([A, U], 'punition', 11) === U);
  exiger('… rien de vieux, rien après un but ni entre deux périodes', !gesteDeLArret([P], 'gel', 10 + RALENTI.frais + 0.1) && !gesteDeLArret([P], 'but', 11) && !gesteDeLArret([P], 'periode', 11));
  exiger('… et la reprise d\'un arrêt dure moins de cinq secondes', RALENTI.attente + (RALENTI.avant + RALENTI.apres) / RALENTI.vitesse < 5, `${(RALENTI.attente + (RALENTI.avant + RALENTI.apres) / RALENTI.vitesse).toFixed(1)} s`);
}

/* ---------- le compte ---------- */
const but = (qui, equipe = 'B', plus = {}) => ({ t: 1, qui, equipe, aides: [], fusillade: false, punition: false, ...plus });
const J = [but('a'), but('b', 'A'), but('a'), but(null), but('a', 'B', { fusillade: true }), but('b', 'A'), but('b', 'A'), but('a'), but('a')];
exiger('le total du marqueur compte ses buts, jamais ceux des tirs de barrage', [0, 1, 2, 5, 6, 7, 8].map(i => totalDuMarqueur(J, i)).join() === '1,1,2,2,3,3,4');
exiger('un but sans marqueur connu n\'a pas de total', totalDuMarqueur(J, 3) === 0);
exiger('le tour du chapeau : au troisième but d\'un local, une fois', J.map((_, i) => tourDuChapeau(J, i, 'B')).join() === J.map((_, i) => i === 7).join());

/* ---------- les bandes du but ---------- */
const deBut = f => plus => f({ bg: 'red', ink: 'white', visage: '', club: 'Canadiens de Montréal', quand: '2e · 4:12', total: 1, marqueur: 'Lafleur', passes: [], ...plus }), E = deBut(bandeDesPasses), B = deBut(bandeDuBut);
exiger('au but : le marqueur, son combientième', /Lafleur/.test(B()) && /Son 1er but du match/.test(B()) && /Son 2e but/.test(B({ total: 2 })));
exiger('après la reprise : ses passeurs, ou « Sans aide »', E().includes('Sans aide') && /Passe : Shutt</.test(E({ passes: ['Shutt'] }).replace(/<\/?span>/g, '')));
exiger('… devant l\'aréna, sa vraie saison dessous, et pas de deuxième photo', /<i>1976-77<\/i> 56 buts/.test(E({ visage: '<img>', saison: { an: '1976-77', dit: '56 buts' } })) && !E({ visage: '<img src=x>' }).includes('<img'));
exiger('deux passeurs, au pluriel', /Passes : Shutt, Jacques Lemaire</.test(E({ passes: ['Shutt', 'Jacques Lemaire'] }).replace(/<\/?span>/g, '')));
exiger('sans marqueur connu : le club, l\'heure, ni compte, ni « Sans aide »', [E, B].every(f => (h => /Canadiens de Montréal/.test(h) && /2e · 4:12/.test(h) && !/Son |Sans aide/.test(h))(f({ total: 0, marqueur: null }))));
exiger('un nom ne s\'écrit jamais en HTML', !E({ passes: ['<img>'] }).includes('<img>') && !B({ marqueur: '<img>' }).includes('<img>'));

/* ---------- les angles d'une reprise (JP, 25 déc. 2026 : *plusieurs angles de caméra replay*) ---------- */
for (const [ou, e] of [['debout', { w: 390, h: 844 }], ['couché', { w: 844, h: 390 }]]) for (const s of [1, -1]) {
  const dans = (a, x, y, z, m = 0) => { const p = surLePlan(a.C, x, y, z); return p.k > 0 && p.x >= -m && p.x <= e.w + m && p.y >= 0 && p.y <= e.h; };
  const but = anglesDuBut(s, e), bas = [-8, 8].map(y => angleDEnBas(s, { x: s * 18, y }, e));
  exiger(`${ou}, bout ${s} : un but revient de derrière le filet, puis du plafond`, but.map(a => a.genre).join() === 'filet,plafond' && s * but[0].C.o[0] > LIGNE_BUT + FILET.profond && but[1].C.o[2] > 10);
  exiger(`${ou}, bout ${s} : la rondelle dans le filet et l'enclave sont à l'image, sous chaque angle`, [...but, ...bas].every(a => dans(a, s * (LIGNE_BUT + 0.4), 0, 0.3, 20) && dans(a, s * (LIGNE_BUT - 3), 0, 0.3, 20)));
  exiger(`${ou}, bout ${s} : d'en bas, à hauteur d'homme, du bord opposé à la rondelle`, bas.every((a, i) => a.C.o[2] < 2.5 && Math.sign(a.C.o[1]) === (i ? -1 : 1)));
}
{
  const partout = [-25, -14, 0, 9, 24].flatMap(x => [-12, -4, 0, 7, 12].map(y => [x, y])), l = partout.map(([x, y]) => [x, y, angleDEnBas(0, { x, y }, ecran)]);
  exiger('une mise en échec, n\'importe où : la caméra reste en dedans de la bande et voit le contact', l.every(([x, y, a]) => horsGlace(a.C.o[0], a.C.o[1]) < -0.4 && Math.hypot(a.C.o[0] - x, a.C.o[1] - y) > 3 && (p => p.k > 0 && p.x > 0 && p.x < ecran.w && p.y > 0 && p.y < ecran.h)(surLePlan(a.C, x, y, 1))), l.filter(([x, y, a]) => !(horsGlace(a.C.o[0], a.C.o[1]) < -0.4) || !(Math.hypot(a.C.o[0] - x, a.C.o[1] - y) > 3)).map(v => v.slice(0, 2)).join(' ; '));
}

/* ---------- la reprise habillée, la présentation ---------- */
const zs = Array.from({ length: 401 }, (_, i) => approche(i / 400));
exiger('la reprise part de près et se rapproche encore (JP, 24 déc. 2026 : *replays zoomed in*) : sans saut, jamais en reculant, le plus près au but', zs[0] >= 1.5 && zs.every((z, i) => !i || (z >= zs[i - 1] && z - zs[i - 1] < 0.006)) && zs[400] > 2 && approche(1.4) === zs[400], String(zs[400]));
exiger('le mouvement réduit : elle ne bouge pas', [0, 0.5, 1].every(k => approche(k, true) === 1));
exiger('le balayage couvre au milieu de sa course', BALAI.couvre * 2 === BALAI.duree && BALAI.couvre < DUREE_CARTE / 4);
exiger('la reprise se nomme : le mot, ce qu\'elle montre, jamais en HTML', (h => /Reprise/.test(h) && /Lafleur/.test(h) && !h.includes('<img>'))(bandeDeReprise({ bg: 'red', ink: 'white', titre: 'Lafleur', dit: '<img>' })));
const duClub = plus => ({ nom: 'Montréal', saison: '1976-77', bg: 'red', ink: 'white', ecusson: '', tag: 'MTL', gardien: 'Ken Dryden', visage: '', arr: 91, trio: 'Shutt – Lemaire – Lafleur', ...plus });
const pres = presentation({ A: duClub(), B: duClub({ nom: 'San Jose', gardien: '<b>', arr: '' }) }) + emission({ nombre: 3, suite: 'Au jeu' });
exiger('la présentation : courte, puis très courte ; les gardiens, un bouton pour passer', PRESENTATION.pleine <= 5 && PRESENTATION.courte <= 2 && pres.includes('Ken Dryden') && pres.includes('Arrêts 91') && pres.split('Arrêts').length === 2 && pres.includes('data-rideau') && pres.includes('&lt;b&gt;'));
exiger('le balayage porte l\'écusson, ou la couleur seule', balai({ bg: 'red', stripe: 'blue', ecusson: 'x.svg' }).includes('x.svg') && !balai({ bg: 'red', stripe: 'blue', ecusson: '' }).includes('<img'));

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
