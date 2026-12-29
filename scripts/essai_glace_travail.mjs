/*
 * LE TRAVAIL D'UNE IMAGE, SUR GLACE (JP, 22 déc. 2026 : « 60 images par seconde » ; docs/decisions.md). On compte ce que le jeu
 * fait, jamais des millisecondes : le même match (le hasard semé, une heure de 1/60 s par image), les mêmes images à chaque
 * fois, donc les mêmes nombres sur un PC lent. En Pixels et en Lisse, debout et couché, après la mise en jeu, par image :
 *
 *   les rectangles     `fillRect`, à l'écran comme sur un canevas caché (le bâton, une pose peinte au pixel) ;
 *   les canevas neufs  une image fabriquée en plein jeu : elle se prépare quand la rondelle est arrêtée ;
 *   les pixels copiés  `drawImage`, en écrans pleins.
 *
 *   node scripts/essai_glace_travail.mjs http://localhost:8000      (une minute ; Playwright ; `CHROMIUM` : un autre)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { exiger, borne, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8000', IMAGES = 240;
const b = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});

async function compter(couche, lisse) {
  const ctx = await b.newContext({ viewport: couche ? { width: 844, height: 390 } : { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    let g = 12345, t = 1000;
    Math.random = () => { g = (g * 1664525 + 1013904223) >>> 0; return g / 4294967296; };
    crypto.getRandomValues = a => { for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 4294967296); return a; };
    performance.now = () => t;
    const M = globalThis.__travail = { compte: false, images: 0, rectangles: 0, canevas: 0, pixels: 0 }, raf = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = f => raf(() => {
      t += 1000 / 60; f(t);
      if (M.compte && ++M.images >= M.combien) { M.compte = false; M.fini(); }
    });
    M.passer = n => new Promise(r => Object.assign(M, { images: 0, rectangles: 0, canevas: 0, pixels: 0, combien: n, fini: r, compte: true }));
    const P = CanvasRenderingContext2D.prototype, { fillRect, drawImage } = P, creer = document.createElement.bind(document);
    P.fillRect = function (...a) { if (M.compte) M.rectangles++; return fillRect.apply(this, a); };
    P.drawImage = function (...a) {
      if (M.compte) {
        const T = this.getTransform(), [w, h] = a.length >= 9 ? [a[7], a[8]] : a.length >= 5 ? [a[3], a[4]] : [a[0].width, a[0].height];
        M.pixels += Math.min(Math.abs(w * h * (T.a * T.d - T.b * T.c)), this.canvas.width * this.canvas.height);
      }
      return drawImage.apply(this, a);
    };
    document.createElement = (quoi, o) => { if (M.compte && String(quoi).toLowerCase() === 'canvas') M.canevas++; return creer(quoi, o); };
  });
  const p = await ctx.newPage(), erreurs = [];
  p.on('pageerror', e => erreurs.push(String(e)));
  await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(({ couche, lisse }) => {
    localStorage.setItem('cap82_glace', JSON.stringify({ lisse, lisseDOffice: true, nouveauDOffice: true, camera: couche ? 'tele' : '94', periode: 120, deuxMinutes: true, difficulte: 'difficile', domicile: 'eux', A: { saison: '1992-93', club: 'SJS' }, B: { saison: '1976-77', club: 'MTL' } }));
    document.querySelector('[data-menu="glace"]').click();
  }, { couche, lisse });
  await p.waitForSelector('.sg-accueil', { timeout: 30000 });
  await p.waitForTimeout(300);
  for (const pas of ['trios', 'match']) { await p.evaluate(() => document.querySelector('[data-sg="avance"]').click()); await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`); }
  await p.evaluate(() => document.querySelector('[data-sg="match"]').click());
  await p.waitForSelector('.sg-rideau:not([hidden]) [data-rideau]', { timeout: 30000 });
  await p.evaluate(() => globalThis.__travail.passer(240));   // le rideau, quatre secondes : le temps de lire les alignements
  await p.evaluate(() => document.querySelector('[data-rideau]').click());
  await p.evaluate(() => globalThis.__travail.passer(90));    // la mise en jeu
  const R = await p.evaluate(async n => { const M = globalThis.__travail, c = document.querySelector('.sg-canvas'); await M.passer(n); return { rectangles: M.rectangles / n, canevas: M.canevas / n, ecrans: M.pixels / n / (c.width * c.height) }; }, IMAGES);
  await ctx.close();
  return { ...R, erreurs };
}
const BORNES = { rectangles: { false: 400, true: 60 }, canevas: { false: 0.2, true: 0.6 }, ecrans: 2.5 };
for (const lisse of [false, true]) for (const couche of [false, true]) {
  const R = await compter(couche, lisse), ou = `${lisse ? 'Lisse' : 'Pixels'}, ${couche ? 'couché' : 'debout'}`;
  exiger(`${ou} : le match se joue sans erreur`, !R.erreurs.length, R.erreurs[0] || '');
  borne(`${ou} : les rectangles peints par image`, R.rectangles, 0, BORNES.rectangles[lisse]);
  borne(`${ou} : les canevas neufs par image`, R.canevas, 0, BORNES.canevas[lisse]);
  borne(`${ou} : les pixels copiés par image, en écrans`, R.ecrans, 0, BORNES.ecrans);
}
await b.close();
verdict('Sur glace - le travail d\'une image');
