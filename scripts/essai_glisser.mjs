/*
 * UN GLISSEMENT N'EST JAMAIS UN TOUCHER (JP, 21 déc. 2026, au téléphone : *je joue des cartes par accident en swipant dans les matchs du
 * Rogue bêta*). À l'arrêt, la rangée des cartes défile de côté ; un toucher choisit une carte, un second la joue. Chromium, à 390 × 844 et
 * au doigt (de vrais événements tactiles, `Input.dispatchTouchEvent` : les mêmes gestes, le même défilement et les mêmes clics qu'un
 * téléphone), ouvre le match à cartes du menu et, à l'arrêt :
 *
 *   1. GLISSE SUR LA RANGÉE : 20, 60 et 150 px, vite et lentement, à gauche et à droite, chaque glissement parti d'une carte et fini sur
 *      une carte, puis le même glissement une seconde fois (une carte déjà choisie, un second glissement la jouerait) : aucune carte
 *      choisie, aucune jouée ;
 *   2. ARRÊTE L'INERTIE : un glissement rapide lance la rangée, un toucher pendant qu'elle file l'arrête — il ne choisit rien ;
 *   3. UN VRAI TOUCHER CHOISIT, UN SECOND JOUE : sur une carte jouable, un toucher la choisit (et rien d'autre), un second la joue ;
 *   4. LE LANCER EST NETTEMENT VERTICAL : une diagonale qui monte (30/70, 60/80) ou un doigt parti de côté défile ; 10/60 joue la carte ;
 *   5. aucune erreur de page.
 *
 *   node scripts/essai_glisser.mjs http://localhost:8000 [dossier]     (une minute ; `GRAINE` essai-glisser)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;

const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
const GRAINE = process.env.GRAINE || 'essai-glisser';
if (DOSSIER) fs.mkdirSync(DOSSIER, { recursive: true });

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const erreurs = [];
page.on('pageerror', e => erreurs.push(e.message));
await page.addInitScript(g => {
  let x = 2166136261;
  for (const c of String(g)) x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0;
  Math.random = () => { x = (x + 0x6D2B79F5) >>> 0; let t = x; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { localStorage.setItem('cap82_direct_vitesse', '2'); } catch { /* le stockage est plein */ }
}, GRAINE);
const cdp = await page.context().newCDPSession(page);
const attendre = ms => page.waitForTimeout(ms);

/* Un doigt : posé en (x, y), mené de `dx` en `pas` mouvements espacés de `ms`, levé ; `tenir` : le temps posé avant de bouger. */
async function glisser(x, y, dx, { pas = 4, ms = 8, tenir = 0 } = {}) {
  const point = px => [{ x: px, y, radiusX: 4, radiusY: 4, force: 1, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(x) });
  if (tenir) await attendre(tenir);
  for (let i = 1; i <= pas; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(x + (dx * i) / pas) }); await attendre(ms); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
const toucher = (x, y) => glisser(x, y, 0, { pas: 0, tenir: 60 });

/* L'arrêt, lu à l'écran : ouvert ou non, les cartes choisies, le défilement de la rangée, et le centre de la carte jouable la plus au centre. */
const lire = () => page.evaluate(() => {
  const f = document.querySelector('#cartesModal .feuille.moment'), r = f && f.querySelector('.cj-rangee');
  if (!f || !r) return { ouvert: false };
  const box = r.getBoundingClientRect(), mid = (box.left + box.right) / 2;
  const cartes = [...f.querySelectorAll('.cj-rang > .cj-carte[data-a="toucher"]')].map(b => [b, b.getBoundingClientRect()]).filter(([, q]) => q.left >= box.left && q.right <= box.right);
  const jouables = cartes.filter(([b]) => b.closest('.cj-groupe.main, .cj-groupe.office'));
  const c = (jouables.length ? jouables : cartes).sort((a, b) => Math.abs((a[1].left + a[1].right) / 2 - mid) - Math.abs((b[1].left + b[1].right) / 2 - mid))[0];
  return { ouvert: true, choisies: f.querySelectorAll('.cj-rangee .cj-carte[aria-pressed="true"]').length, defile: Math.round(r.scrollLeft), large: r.scrollWidth > r.clientWidth + 1,
    x: c ? Math.round((c[1].left + c[1].right) / 2) : null, y: c ? Math.round(c[1].top + c[1].height * 0.55) : null, v: c ? c[0].dataset.v : null, max: r.scrollWidth - r.clientWidth };
});
/* Où est une carte maintenant (une carte choisie se soulève ; la rangée a pu bouger) : le point qu'un doigt toucherait. */
const ouEst = v => page.evaluate(v => { const c = document.querySelector(`#cartesModal .feuille.moment .cj-carte[data-v="${CSS.escape(v)}"]`); if (!c) return { x: 0, y: 0 }; const q = c.getBoundingClientRect(); return { x: Math.round(q.left + q.width / 2), y: Math.round(q.top + q.height * 0.55) }; }, v);
/* Le défilement de la rangée, mis à `x` sans geste (pour que chaque glissement ait de la place des deux côtés). */
const placer = x => page.evaluate(x => { const r = document.querySelector('#cartesModal .feuille.moment .cj-rangee'); if (r) r.scrollLeft = x; }, x);

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForSelector('#menuDepart', { state: 'visible', timeout: 30000 });
await page.click('#menuDepart [data-facon="cartes"]');
await page.click('#menuDepart [data-menu="cartes"]');
await page.waitForSelector('#cartesModal [data-a="partir"]:not([disabled])', { timeout: 60000 });
await page.click('#cartesModal [data-a="partir"]');
// Le premier arrêt dont la rangée défile (plus de cartes que l'écran n'en tient).
let a = { ouvert: false };
for (let k = 0; k < 6; k++) {
  await page.waitForSelector('#cartesModal .feuille.moment .cj-rangee', { timeout: 120000 });
  await attendre(400);
  a = await lire();
  if (a.large && a.x != null) break;
  await page.click('#cartesModal .feuille.moment [data-a="jouer"]');
  await page.waitForSelector('#cartesModal .feuille.moment', { state: 'detached', timeout: 30000 }).catch(() => {});
}
exiger('le match à cartes s\'ouvre et s\'arrête sur une rangée qui défile', a.ouvert && a.large && a.x != null, a.ouvert ? `${a.max} px à défiler` : 'pas d\'arrêt');

/* 1. Les glissements : 20, 60, 150 px, vite et lentement, à gauche et à droite ; chacun deux fois (le second, sur une carte qu'un premier aurait choisie). */
const fautes = [], vus = [];
for (const dist of [20, 60, 150]) for (const [vitesse, o] of [['vite', { pas: 4, ms: 8 }], ['lent', { pas: 16, ms: 40 }]]) for (const sens of [1, -1]) for (const fois of [1, 2]) {
  if (!(await lire()).ouvert) break;
  if (fois === 1) { await placer(Math.round((await lire()).max / 2)); await attendre(250); }
  const l = await lire();
  // Parti d'une carte, fini sur une carte : le doigt part du centre d'une carte jouable et y revient presque.
  await glisser(l.x - (sens * dist) / 2, l.y, sens * dist, o);
  await attendre(700);
  const apres = await lire(), nom = `${dist} px ${vitesse} ${sens > 0 ? '→' : '←'}${fois === 2 ? ' (2e)' : ''}`;
  vus.push(`${nom} : ${apres.ouvert ? `${apres.choisies} choisie(s), défilé ${l.defile}→${apres.defile}` : 'JOUÉE'}`);
  if (!apres.ouvert || apres.choisies) fautes.push(`${nom} : ${apres.ouvert ? 'une carte choisie' : 'une carte jouée'}`);
  if (!apres.ouvert) break;
  if (apres.choisies) { await page.keyboard.press('Escape'); await attendre(200); }
}
exiger('un glissement sur la rangée ne choisit ni ne joue jamais une carte (20, 60, 150 px, vite et lentement, deux fois)', fautes.length === 0 && vus.length >= 24, fautes.slice(0, 4).join(' ; ') || `${vus.length} glissements`);
if (DOSSIER) fs.writeFileSync(`${DOSSIER}/glissements.txt`, vus.join('\n'));

/* 2. L'inertie : un glissement rapide lance la rangée ; un toucher pendant qu'elle file l'arrête, sans rien choisir. */
let inertie = 'pas fait';
if ((await lire()).ouvert) {
  await placer(0); await attendre(250);
  const l = await lire();
  await glisser(l.x + 60, l.y, -120, { pas: 3, ms: 6 });
  await attendre(40);
  const pendant = await lire();
  await toucher(pendant.x ?? l.x, l.y);
  await attendre(500);
  const fin = await lire();
  inertie = `lancée ${l.defile}→${pendant.defile} px, puis touchée : ${fin.ouvert ? `${fin.choisies} choisie(s)` : 'JOUÉE'}`;
  exiger('un toucher qui arrête la rangée lancée ne choisit rien', fin.ouvert && fin.choisies === 0, inertie);
  if (fin.ouvert && fin.choisies) { await page.keyboard.press('Escape'); await attendre(200); }
}
informer('l\'inertie', inertie);

/*
 * 1b. CE QU'UN TÉLÉPHONE ENVOIE (le Chromium d'ici avale le clic après un défilement ; le téléphone de JP, non) : la suite d'événements
 * d'un doigt qui glisse — posé sur une carte, mené de 20, 60 ou 150 px pendant que la rangée défile sous lui, levé sur une carte — puis
 * le clic sur la carte où il s'est levé ; vite (60 ms) et lentement (600 ms), deux fois. Et l'inertie : la rangée file encore quand un
 * toucher propre l'arrête. Aucune carte choisie, aucune jouée.
 */
const telephone = (o) => page.evaluate(async ({ dx: d0, ms, pas, file }) => {
  const r = document.querySelector('#cartesModal .feuille.moment .cj-rangee'); if (!r) return 'fermé';
  const box = r.getBoundingClientRect(), mid = (box.left + box.right) / 2;
  const sous = (x, y) => document.elementFromPoint(x, y);
  const entieres = s => [...r.querySelectorAll(s)].map(b => [b, b.getBoundingClientRect()]).filter(([, q]) => q.left >= box.left && q.right <= box.right);
  const attendre = t => new Promise(f => setTimeout(f, t));
  // La carte choisie s'il y en a une (le second glissement, qui la jouerait), ramenée au centre de la rangée puis la rangée au repos ; sinon la jouable la plus au centre.
  const choisie = r.querySelector('.cj-rang > .cj-carte[aria-pressed="true"]');
  if (choisie) { const c = choisie.getBoundingClientRect(); r.scrollLeft += (c.left + c.right) / 2 - mid; await attendre(400); }
  const jouables = entieres('.cj-groupe.main .cj-carte, .cj-groupe.office .cj-carte');
  const carte = choisie ? [choisie, choisie.getBoundingClientRect()] : (jouables.length ? jouables : entieres('.cj-rang > .cj-carte')).sort((a, b) => Math.abs((a[1].left + a[1].right) / 2 - mid) - Math.abs((b[1].left + b[1].right) / 2 - mid))[0];
  if (!carte) return 'aucune carte';
  // La rangée suit le doigt : posé au centre d'une carte, il s'y lève encore.
  const q = carte[1], y = q.top + q.height * 0.55, x0 = (q.left + q.right) / 2;
  // Le doigt reste à l'écran : il glisse vers la gauche si la droite n'a pas la place.
  const dx = (q.left + q.right) / 2 + d0 > box.right - 10 ? -d0 : d0;
  const ptr = (type, x, cible) => cible.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, buttons: type === 'pointerup' ? 0 : 1 }));
  if (file) { r.scrollBy({ left: 220, behavior: 'smooth' }); await attendre(60); }
  const depart = sous(x0, y); ptr('pointerdown', x0, depart);
  for (let i = 1; i <= pas; i++) { await attendre(ms / Math.max(1, pas)); const x = x0 + (dx * i) / pas; r.scrollLeft -= dx / pas; ptr('pointermove', x, sous(x, y) || depart); }
  if (!pas) await attendre(ms);
  // Sur un téléphone, la rangée suit le doigt au pixel près : il se lève sur la carte où il s'est posé.
  const x1 = x0 + dx, fin = (depart && depart.closest('.cj-carte')) || sous(x1, y) || depart; ptr('pointerup', x1, fin);
  fin.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, detail: 1, clientX: x1, clientY: y }));
  const levee = fin.closest('.cj-carte');
  return levee ? `levé sur ${levee.dataset.v}${choisie ? ', la choisie' : ''}` : 'levé ailleurs';
}, o);
const fautesT = [], vusT = [];
for (const dist of [20, 60, 150]) for (const [vitesse, ms] of [['vite', 60], ['lent', 600]]) for (const fois of [1, 2]) {
  if (!(await lire()).ouvert) break;
  if (fois === 1) { await placer(Math.round((await lire()).max / 2)); await attendre(200); }
  const ou = await telephone({ dx: dist, ms, pas: 6, file: false });
  await attendre(500);
  const apres = await lire(), nom = `${dist} px ${vitesse}${fois === 2 ? ' (2e)' : ''}`;
  vusT.push(`${nom} (${ou}) : ${apres.ouvert ? `${apres.choisies} choisie(s)` : 'JOUÉE'}`);
  if (!apres.ouvert || apres.choisies) fautesT.push(`${nom} : ${apres.ouvert ? 'une carte choisie' : 'une carte jouée'}`);
  if (!apres.ouvert) break;
  if (apres.choisies && fois === 2) { await page.keyboard.press('Escape'); await attendre(200); }
}
exiger('au doigt d\'un téléphone, un glissement qui finit sur une carte ne la choisit ni ne la joue (20, 60, 150 px, vite et lentement, deux fois)', fautesT.length === 0 && vusT.length >= 12, fautesT.slice(0, 4).join(' ; ') || `${vusT.length} glissements`);
if (DOSSIER) fs.writeFileSync(`${DOSSIER}/telephone.txt`, vusT.join('\n'));
if ((await lire()).ouvert) {
  await placer(0); await attendre(200);
  const ou = await telephone({ dx: 0, ms: 50, pas: 0, file: true });
  await attendre(600);
  const fin = await lire();
  exiger('au doigt d\'un téléphone, le toucher qui arrête la rangée qui file ne choisit rien', fin.ouvert && fin.choisies === 0, `${ou} : ${fin.ouvert ? `${fin.choisies} choisie(s)` : 'JOUÉE'}`);
  if (fin.ouvert && fin.choisies) { await page.keyboard.press('Escape'); await attendre(200); }
  // Le toucher propre d'un téléphone (posé 50 ms, sans bouger, la rangée immobile) choisit toujours.
  await attendre(400);
  const net = await telephone({ dx: 0, ms: 50, pas: 0, file: false });
  await attendre(400);
  const choisi = await lire();
  exiger('au doigt d\'un téléphone, un toucher propre choisit toujours', choisi.ouvert && choisi.choisies === 1, `${net} : ${choisi.ouvert ? `${choisi.choisies} choisie(s)` : 'JOUÉE'}`);
  if (choisi.ouvert && choisi.choisies) { await page.keyboard.press('Escape'); await attendre(300); }
}

/* 3. Un vrai toucher choisit, un second joue. */
let propre = 'pas fait';
if ((await lire()).ouvert) {
  await attendre(400);
  const l = await lire();
  await toucher(l.x, l.y); await attendre(500);
  const un = await lire(), ici = await ouEst(l.v);
  await toucher(ici.x, ici.y); await attendre(900);
  const deux = await lire();
  propre = `un toucher : ${un.ouvert ? `${un.choisies} choisie(s)` : 'jouée d\'un coup'} ; le second : ${deux.ouvert ? `${deux.choisies} choisie(s), l'arrêt ouvert` : 'jouée'}`;
  exiger('un vrai toucher choisit la carte, un second la joue', un.ouvert && un.choisies === 1 && !deux.ouvert, propre);
}
/*
 * 4. LE LANCER EST NETTEMENT VERTICAL (JP, 21 déc. 2026 : « Ça devrait juste la mettre en jeu sans confirmer ») : à l'arrêt suivant, au doigt, une
 * diagonale qui monte (30 de côté pour 70, 60 pour 80, des deux côtés) et un doigt parti de 20 px de côté avant de monter de 70 défilent : rien de
 * choisi, rien de joué ; 10 de côté pour 60 de montée joue la carte d'un geste.
 */
async function trajet(x, y, points, ms = 12) {
  const t = ([px, py]) => [{ x: x + px, y: y + py, radiusX: 4, radiusY: 4, force: 1, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: t([0, 0]) });
  for (const p of points) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: t(p) }); await attendre(ms); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
const droite = (dx, dy, n = 6) => Array.from({ length: n }, (_, i) => [(dx * (i + 1)) / n, (dy * (i + 1)) / n]);
let lancers = 'pas fait';
await page.waitForSelector('#cartesModal .feuille.moment .cj-rangee', { timeout: 120000 }).catch(() => {});
await attendre(500);
if ((await lire()).ouvert) {
  const fautesL = [], vusL = [];
  for (const [nom, pts] of [['30/70 →', droite(30, -70)], ['30/70 ←', droite(-30, -70)], ['60/80 →', droite(60, -80)], ['60/80 ←', droite(-60, -80)],
    ['20 de côté, puis 70 vers le haut', [...droite(20, 0, 3), ...droite(0, -70, 6).map(([, y]) => [20, y])]]]) {
    await placer(Math.round((await lire()).max / 2)); await attendre(300);
    const l = await lire(); if (!l.ouvert) break;
    await trajet(l.x, l.y, pts); await attendre(700);
    const apres = await lire();
    vusL.push(`${nom} : ${apres.ouvert ? `${apres.choisies} choisie(s)` : 'JOUÉE'}`);
    if (!apres.ouvert || apres.choisies) fautesL.push(`${nom} : ${apres.ouvert ? 'une carte choisie' : 'une carte jouée'}`);
    if (!apres.ouvert) break;
    if (apres.choisies) { await page.keyboard.press('Escape'); await attendre(200); }
  }
  exiger('au doigt, une diagonale qui monte défile la rangée : ni choisie ni jouée (30/70, 60/80, partie de côté)', fautesL.length === 0 && vusL.length === 5, fautesL.join(' ; ') || vusL.join(' ; '));
  if ((await lire()).ouvert) {
    const l = await lire();
    await trajet(l.x, l.y, droite(10, -60)); await attendre(900);
    const fin = await lire();
    lancers = `${vusL.join(' ; ')} ; 10/60 : ${fin.ouvert ? `${fin.choisies} choisie(s), l'arrêt ouvert` : 'jouée'}`;
    exiger('au doigt, un lancer nettement vertical (10 de côté pour 60) joue la carte d\'un geste', !fin.ouvert, lancers);
  }
} else exiger('un second arrêt s\'ouvre pour les lancers', false, 'pas d\'arrêt');
informer('les lancers', lancers);
exiger('aucune erreur de page', erreurs.length === 0, erreurs.slice(0, 2).join(' ; '));
if (DOSSIER) await page.screenshot({ path: `${DOSSIER}/glisser-390.png` });
await browser.close();
verdict('Un glissement n\'est jamais un toucher (390 × 844, au doigt)');
