/*
 * SUR GLACE EST-IL FLUIDE ? (JP, 20 déc. 2026, au téléphone : *visuellement c'est pas fluide*). Un vrai Chromium en téléphone
 * (390 × 844, deux pixels d'appareil par pixel CSS), le processeur ralenti comme un téléphone (`RALENTI`, ×1, ×4 et ×6), et
 * une scène qui se rejoue pareille : l'Entraînement, ton joueur lancé au clavier vers le haut puis vers le bas, à sa pointe.
 * Ce qu'on lit de dehors, sans porte de test dans le jeu (on enveloppe `requestAnimationFrame` et `drawImage`) :
 *
 *   la régularité   à sa pointe (de 1,2 à 2,8 s de chaque lancée), la vitesse À L'ÉCRAN de ton joueur — sa position sur la
 *                   glace dessinée, d'une image à l'autre, divisée par le temps entre les deux images — et celle du défilement
 *                   de la glace : leur coefficient de variation (l'écart-type sur la moyenne). Une vitesse constante, dessinée
 *                   sans saccade, donne près de 0 ;
 *   les images      l'écart entre deux rappels de `requestAnimationFrame` ; « ratée » au-delà de 25 ms ; par minute ;
 *   le dessin       le temps d'un rappel (le moteur, la caméra, le dessin, le tableau), médiane et 95e centile ;
 *   le fil          le temps du fil principal, par seconde : les tâches, notre script.
 *
 *   node scripts/essai_glace_fluide.mjs http://localhost:8000      (RALENTI=1,4,6 ; une minute et demie)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { informer, borne, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8000';
const RALENTIS = (process.env.RALENTI || '1,4,6').split(',').map(Number);
// Pixels à chaque vitesse, puis Lisse (d'office depuis le 24 déc. 2026) au processeur d'un ordinateur
const ESSAIS = [...RALENTIS.map(ralenti => ({ ralenti, lisse: false })), { ralenti: 1, lisse: true }, { ralenti: 1, nouveau: true }];
const LANCEE = 3.2, FENETRE = [1.2, 2.8];   // s : chaque lancée, et sa part à la pointe
const f = (x, k = 1) => (Number.isFinite(x) ? x.toFixed(k).replace('.', ',') : '-');
// la saccade : d'une image à l'autre, l'écart d'une vitesse à la moyenne de ses deux voisines, sur la vitesse moyenne (la foulée,
// lente, n'y entre pas ; un pas du moteur de plus ou de moins dans une image, si)
const saccade = series => { let s = 0, n = 0, m = 0; for (const v of series) for (let i = 1; i < v.length - 1; i++) { if (v[i - 1] == null || v[i] == null || v[i + 1] == null) continue; s += Math.abs(v[i] - (v[i - 1] + v[i + 1]) / 2); m += v[i]; n++; } return n ? s / m : NaN; };
const cv = a => { if (a.length < 5) return NaN; const m = a.reduce((s, x) => s + x, 0) / a.length; return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length) / Math.abs(m); };

const b = await pw.chromium.launch();
const resultats = {}; let enPause = 60;
for (const { ralenti, lisse = false, nouveau = false } of ESSAIS) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(nouveau => {
    const M = window.__fluide = { images: [], actif: false };
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = fn => raf(t => {
      if (!M.actif) return fn(t);
      // l'heure de l'image : celle que le navigateur donne au rappel (le début de l'image, calé sur l'écran), la même que le jeu lit
      const im = { t, fond: null, sprites: [] }, t0 = performance.now();
      M.courante = im; fn(t); im.duree = performance.now() - t0; M.courante = null;
      if (im.fond) M.images.push(im);
    });
    const di = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (...a) {
      const im = M.courante;
      if (im && this.canvas.isConnected) {
        // en Pixels, un patineur aux épaules décalées se pose en trois bandes de la même image (`EPAULES`) : chacune dit le corps ENTIER,
        // sinon la chaîne sautait du corps à une bande et comptait 15 px de saccade que personne ne voit (24 déc. 2026, au rythme Posé)
        const [src] = a, x = a.length >= 9 ? a[5] : a[1], bande = a.length >= 9 && src.width <= 600 && a[3] === src.width, y = bande ? a[6] - a[2] * a[8] / a[4] : a.length >= 9 ? a[6] : a[2], w = a.length >= 9 ? a[7] : a.length >= 5 ? a[3] : src.width;
        const h = bande ? src.height * a[8] / a[4] : a.length >= 9 ? a[8] : a.length >= 5 ? a[4] : src.height;
        // en pixels de l'appareil, pour tous : la glace, son coin ; un sprite, son centre, par la transformation entière (le patineur
        // penché tourne autour de ses patins depuis les lots « le mouvement d'abord » : son coin, lu à l'échelle seule, sautait de 300 px)
        const T = this.getTransform(), cx = src.width > 600 ? x : x + w / 2, cy = src.width > 600 ? y : y + h / 2;
        // en lisse, une image est rognée à son encre : son centre bouge avec le bâton et la jambe. Le dessin pose son repère aux patins : on lit ceux-là.
        // Nouveau superpose le corps et les gants autour du même appui,
        // y compris en rotation. Le centre des deux découpes est différent.
        const appui = src.width <= 600 && this.imageSmoothingEnabled && (T.e || T.f) && (nouveau || !T.b && !T.c) && x < 0 && y < 0;
        const q = appui ? { x: T.e, y: T.f } : { x: T.a * cx + T.c * cy + T.e, y: T.b * cx + T.d * cy + T.f };
        if (!im.fond && src.width > 600) im.fond = q;
        // un patineur de face, les jambes jointes, est plus étroit que 20 px depuis que la caméra recule (#837) : il compte par sa hauteur,
        // sinon la chaîne le perdait au milieu d'une lancée et la mesure n'avait plus rien à lire (NaN)
        else if ((w > 20 || h > 50) && w < 400) im.sprites.push({ x: q.x, y: q.y, w });
      }
      return di.apply(this, a);
    };
  }, nouveau);
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(({lisse,nouveau}) => { localStorage.removeItem('cap82_glace_match'); localStorage.setItem('cap82_glace', JSON.stringify({ ...JSON.parse(localStorage.getItem('cap82_glace') || '{}'), camera: '94', lisse, nouveau, lisseDOffice: true, nouveauDOffice: true })); document.querySelector('[data-menu="glace"]').click(); }, {lisse,nouveau});
  await p.waitForSelector('.sg-accueil', { timeout: 30000 });
  await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('[data-sg="entrainement"]').click());
  // l'Entraînement ouvre les cinq leçons (21 déc. 2026) ; la glace libre est l'ancien terrain d'un seul patineur
  await p.waitForSelector('[data-sg="glace-libre"]', { timeout: 10000 });
  await p.evaluate(() => document.querySelector('[data-sg="glace-libre"]').click());
  await p.waitForTimeout(1500);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: ralenti });
  await cdp.send('Performance.enable');
  const met = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  // on recule d'abord tout en bas, puis les lancées mesurées : vers le haut, vers le bas
  await p.keyboard.down('ArrowDown'); await p.waitForTimeout(2500); await p.keyboard.up('ArrowDown'); await p.waitForTimeout(800);
  const m0 = await met(), lancees = [];
  for (const touche of ['ArrowUp', 'ArrowDown', 'ArrowUp']) {
    await p.evaluate(() => { window.__fluide.images = []; window.__fluide.actif = true; });
    await p.keyboard.down(touche); await p.waitForTimeout(LANCEE * 1000); await p.keyboard.up(touche);
    lancees.push(await p.evaluate(() => { window.__fluide.actif = false; return window.__fluide.images; }));
    await p.waitForTimeout(600);
  }
  const m1 = await met(), duree = (m1.Timestamp - m0.Timestamp), md = k => (m1[k] - m0[k]) / duree * 1000;
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  if (nouveau) {   // la pause : rien ne bouge, la glace ne se repeint presque pas
    await p.evaluate(() => { document.querySelector('[data-sg="pause"]').click(); window.__fluide.images = []; window.__fluide.actif = true; });
    await p.waitForTimeout(2000); enPause = await p.evaluate(() => window.__fluide.images.length / 2);
  }
  await ctx.close();

  const toutes = lancees.flat(), dts = [], vJoueur = [], vFond = [], seriesJ = [];
  for (const images of lancees) {
    const t0 = images[0].t;
    // ton joueur : la chaîne de sprites qui bouge le plus sur la glace dessinée (sa position moins celle du fond)
    let meilleure = null;
    for (let k = 0; k < images[0].sprites.length; k++) {
      let q = images[0].sprites[k]; const pts = [q];
      for (let i = 1; i < images.length; i++) {
        if (!q) { pts.push(null); continue; }
        const c = images[i].sprites.map(s => ({ s, d: Math.hypot(s.x - q.x, s.y - q.y) })).sort((x, y) => x.d - y.d)[0];
        q = c && c.d < 60 ? c.s : null; pts.push(q);
      }
      const rel = pts.map((s, i) => (s ? { x: s.x - images[i].fond.x, y: s.y - images[i].fond.y } : null));
      const ok = rel.filter(Boolean), course = ok.length > 1 ? Math.hypot(ok.at(-1).x - ok[0].x, ok.at(-1).y - ok[0].y) : 0;
      if (!meilleure || course > meilleure.course) meilleure = { course, rel };
    }
    const serie = []; seriesJ.push(serie);
    for (let i = 1; i < images.length; i++) {
      const dt = images[i].t - images[i - 1].t, t = (images[i].t - t0) / 1000;
      dts.push(dt);
      if (t < FENETRE[0] || t > FENETRE[1]) continue;
      const a = meilleure.rel[i - 1], c = meilleure.rel[i];
      const v = a && c ? Math.hypot(c.x - a.x, c.y - a.y) / dt : null;
      serie.push(v); if (v != null) vJoueur.push(v);
      vFond.push(Math.hypot(images[i].fond.x - images[i - 1].fond.x, images[i].fond.y - images[i - 1].fond.y) / dt);
    }
  }
  const tri = [...dts].sort((x, y) => x - y), durees = toutes.map(im => im.duree).sort((x, y) => x - y);
  const R = { saccade: saccade(seriesJ), joueur: cv(vJoueur), fond: cv(vFond), pas: tri[Math.floor(tri.length / 2)], ratees: dts.filter(d => d > 25).length / (dts.reduce((s, d) => s + d, 0) / 60000), med: durees[Math.floor(durees.length / 2)], p95: durees[Math.floor(durees.length * 0.95)] };
  resultats[(nouveau ? 'nouveau' : lisse ? 'lisse' : '') + ralenti] = R;
  informer(`${nouveau ? 'Nouveau' : lisse ? 'Lisse' : 'Pixels'}, processeur ×${ralenti} : ton joueur à sa pointe, à l'écran : la saccade d'une image à l'autre ; la variation de sa vitesse`, `${f(R.saccade, 3)} ; ${f(R.joueur, 3)}`);
  informer(`. les images : intervalle médian ; ratées par minute`, `${f(R.pas)} ms ; ${f(R.ratees, 0)}`);
  informer(`. le temps d'un rappel (médiane, 95e centile) ; le fil principal (tâches, script), ms par seconde`, `${f(R.med)} ms, ${f(R.p95)} ms ; ${f(md('TaskDuration'), 0)}, ${f(md('ScriptDuration'), 0)}`);
}
// Un écran à 120 Hz, son horloge simulée (un rappel tous les 1/120 s) : 60 images par seconde, 120 quand on les demande
const cadences = {};
for (const vite of [false, true]) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => {
    const M = window.__cadence = { rappels: 0, images: 0 }; let t = 0, dessinee = false;
    window.requestAnimationFrame = fn => setTimeout(() => { t = Math.max(t + 1000 / 120, performance.now() - 40); M.rappels++; dessinee = false; fn(t); if (dessinee) M.images++; }, 4);
    const di = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (...a) { if (a[0].width > 600 && this.canvas.isConnected) dessinee = true; return di.apply(this, a); };
  });
  const p = await ctx.newPage(); await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(vite => { localStorage.setItem('cap82_glace', JSON.stringify({ camera: '94', lisse: false, lisseDOffice: true, nouveauDOffice: true, vite })); document.querySelector('[data-menu="glace"]').click(); }, vite);
  await p.waitForSelector('.sg-accueil', { timeout: 30000 }); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('[data-sg="entrainement"]').click());
  await p.waitForSelector('[data-sg="glace-libre"]', { timeout: 10000 }); await p.evaluate(() => document.querySelector('[data-sg="glace-libre"]').click());
  await p.waitForTimeout(2500); await p.evaluate(() => { __cadence.rappels = __cadence.images = 0; }); await p.waitForTimeout(2000);
  cadences[vite] = await p.evaluate(() => __cadence.images / __cadence.rappels * 120);
  await ctx.close();
}
// Un vrai match en Nouveau, dix patineurs (JP, 29 déc. 2026 : *moins de lag sur tablette ou cell*) : les canevas fabriqués par image, et la
// part des images où l'on raie une surface plus grande que l'écran, qu'une carte graphique recopie alors au complet
const match = await (async () => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => {
    const M = window.__neufs = { canevas: 0, images: 0, rayees: 0 }; let raye = false, faits = 0, joue = false;
    window.__sgMesure = { length: 0, push: m => { joue = !/arrêt|mise en jeu|pause|rideau/.test(m.horloge) && !m.reprise; } };   // on ne compte que les images où ça joue
    const creer = Document.prototype.createElement, trait = CanvasRenderingContext2D.prototype.stroke, raf = window.requestAnimationFrame.bind(window);
    Document.prototype.createElement = function (n, ...a) { if (String(n).toLowerCase() === 'canvas') faits++; return creer.call(this, n, ...a); };
    CanvasRenderingContext2D.prototype.stroke = function (...a) { if (!this.canvas.isConnected && this.canvas.width > 600) raye = true; return trait.apply(this, a); };
    window.requestAnimationFrame = fn => raf(t => { raye = joue = false; faits = 0; fn(t); if (joue) { M.images++; M.canevas += faits; if (raye) M.rayees++; } });
  });
  const p = await ctx.newPage(); await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(() => { localStorage.setItem('cap82_glace', JSON.stringify({ camera: '94', lisse: false, nouveau: true, lisseDOffice: true, nouveauDOffice: true, A: { saison: '1984-85', club: 'EDM' }, B: { saison: '1985-86', club: 'MTL' } })); document.querySelector('[data-menu="glace"]').click(); });
  await p.waitForSelector('.sg-accueil', { timeout: 30000 });
  await p.evaluate(() => document.querySelector('[data-sg="clubs"]').click()); await p.waitForSelector('.sg-accueil[data-pas="clubs"]');   // les menus dans l'aréna (29 déc. 2026) : le menu, les deux clubs, « Au jeu »
  await p.evaluate(() => document.querySelector('[data-sg="match"]').click());
  await p.waitForSelector('.sg-rideau:not([hidden]) [data-rideau]', { timeout: 30000 });
  await p.evaluate(() => document.querySelector('[data-rideau]').click());
  // une demi-seconde de jeu pour les premiers dessins, puis quatre secondes de jeu, en une minute au plus
  const joue = n => p.waitForFunction(n => window.__neufs.images >= n, n, { timeout: 60000 });
  await joue(30); await p.evaluate(() => Object.assign(window.__neufs, { canevas: 0, images: 0, rayees: 0 })); await joue(240);
  const m = await p.evaluate(() => window.__neufs); await ctx.close(); return m;
})();
borne('en match, les canevas fabriqués par image (9 à 10 avant le 29 déc. 2026)', match.canevas / match.images, 0, 1);
borne('… et la part des images où l\'on raie la glace au complet (70 à 90 % avant)', match.rayees / match.images, 0, 0.1);
borne('à 120 Hz, les images dessinées par seconde (JP, 29 déc. 2026 : « 60, avec 120 au choix »)', cadences.false, 55, 65);
borne('… et 120 quand on les demande', cadences.true, 110, 120);
// La borne : au processeur d'un ordinateur, ton joueur à sa pointe avance d'une image à l'autre d'un pas régulier, à un pixel
// de l'appareil près. Mesuré le 20 déc. 2026 : 0,119 avant (la glace et les sprites calés au pixel CSS, deux pixels d'appareil :
// des pas de 8 ou de 10 px), 0,068 après (calés au pixel de l'appareil : 9 ou 10 px ; le reste est la foulée et le pixel).
if (resultats[1]) borne('au processeur ×1, la saccade de ton joueur à sa pointe, d\'une image à l\'autre (0,119 avant le 20 déc. 2026)', resultats[1].saccade, 0, 0.09);
borne('en Lisse aussi, au processeur ×1 : la saccade de ton joueur à sa pointe', resultats.lisse1.saccade, 0, 0.09);
borne('en pause, la glace repeinte par seconde (60 avant le 29 déc. 2026 : la pause coûtait autant que le match)', enPause, 0, 6);
borne('en Nouveau, la saccade à pleine vitesse (0,075 quand les patins étaient arrondis au pixel)', resultats.nouveau1.saccade, 0, 0.05);
await b.close();
verdict('Sur glace - fluide');
