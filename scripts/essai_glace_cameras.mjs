/*
 * LES CAMÉRAS DE SUR GLACE, DANS LE VRAI JEU (V39, tranche 1 ; JP, 20 déc. 2026). Un vrai Chromium, un vrai match, sous
 * chaque caméra que l'écran offre (La 94, La large, les deux en relief ; La télé seulement couché), au téléphone debout (390 × 844), au téléphone
 * couché (844 × 390) et à l'ordinateur (1440 × 900), et « vers le haut » allumé une fois. Chaque image doit avoir sa glace
 * (assez de pixels clairs), aucune erreur de page ; le choix d'une caméra survit au rechargement (`cap82_glace`), et au
 * téléphone debout La télé n'est jamais offerte. Les captures vont dans le dossier donné.
 *
 *   node scripts/essai_glace_cameras.mjs http://localhost:8000 [dossier]      (deux minutes)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
if (DOSSIER) mkdirSync(DOSSIER, { recursive: true });

const VUES = {
  'tel-debout': { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
  'tel-couche': { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
  ordi: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
};
const ESSAIS = [['94', false], ['large', false], ['tele', false], ['94', true], ['derriere', false], ['cote', false]];
const b = await pw.chromium.launch();
for (const [nv, opts] of Object.entries(VUES)) {
  const ctx = await b.newContext(opts);
  const p = await ctx.newPage();
  const erreurs = [];
  p.on('pageerror', e => erreurs.push(String(e)));
  for (const [cam, haut] of ESSAIS) {
    if (cam === 'tele' && nv === 'tel-debout') continue;
    await p.goto(BASE);
    await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
    await p.evaluate(([c, h]) => {
      localStorage.removeItem('cap82_glace_match');
      localStorage.setItem('cap82_glace', JSON.stringify({ ...JSON.parse(localStorage.getItem('cap82_glace') || '{}'), camera: c, versLeHaut: h, periode: 300 }));
      document.querySelector('[data-menu="glace"]').click();
    }, [cam, haut]);
    await p.waitForSelector('.sg-accueil', { timeout: 30000 });
    await p.waitForTimeout(300);
    // l'avant-match en trois pas : les clubs, les trios, puis « Mise au jeu »
    for (const pas of ['trios', 'match']) { await p.evaluate(() => document.querySelector('[data-sg="avance"]').click()); await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`, { timeout: 10000 }); }
    await p.evaluate(() => document.querySelector('[data-sg="match"]').click());
    // au tout premier match d'un profil neuf, « Ton premier match » offre d'abord les leçons (js/sur-glace.js `pasDuPremier`) : on joue
    await p.waitForSelector('[data-sg="jouer-premier"], .sg-canvas', { timeout: 30000 });
    await p.evaluate(() => { const j = document.querySelector('[data-sg="jouer-premier"]'); if (j) j.click(); });
    await p.waitForSelector('.sg-rideau:not([hidden]) [data-rideau]', { timeout: 30000 });
    await p.evaluate(() => document.querySelector('.sg-rideau [data-rideau]').click());
    await p.waitForTimeout(7000);
    const clair = await p.evaluate(() => {
      const c = document.querySelector('.sur-glace canvas, canvas');
      const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data;
      let n = 0, t = 0;
      for (let i = 0; i < d.length; i += 4 * 97) { t++; if (d[i] > 200 && d[i + 1] > 200 && d[i + 2] > 200) n++; }
      return n / t;
    });
    const nom = `${nv}-${cam}${haut ? '-haut' : ''}`;
    exiger(`${nom} : la glace se dessine`, clair > 0.15, `${Math.round(clair * 100)} % de pixels clairs`);
    if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/${nom}.png` });
    // la pause dit la caméra qu'on voit
    await p.evaluate(() => document.querySelector('.sg-haut [data-sg="pause"]').click());
    await p.waitForTimeout(300);
    await p.evaluate(() => { const o = document.querySelector('.sg-pause [data-onglet="commandes"]'); if (o) o.click(); });
    const mot = await p.evaluate(() => { const x = document.querySelector('.sg-pause [data-pause="camera"]'); return x ? x.textContent : ''; });
    const attendu = { 94: 'La 94', large: 'La large', tele: 'La télé', derriere: 'Derrière ton joueur', cote: 'De côté, comme à la télé' }[cam];
    exiger(`${nom} : la pause dit « ${attendu} »`, mot.includes(attendu), mot.trim().slice(0, 60));
  }
  // au téléphone debout, le bouton de la pause fait le tour des quatre autres, jamais de La télé
  if (nv === 'tel-debout') {
    const vus = [];
    for (let i = 0; i < 5; i++) {
      await p.evaluate(() => document.querySelector('.sg-pause [data-pause="camera"]').click());
      await p.waitForTimeout(150);
      vus.push(await p.evaluate(() => document.querySelector('.sg-pause [data-pause="camera"]').textContent));
    }
    exiger('au téléphone debout, La télé n\'est pas offerte', vus.every(v => !v.includes('La télé')), vus.map(v => v.split(':')[1]?.slice(0, 10)).join(' / '));
    const garde = await p.evaluate(() => JSON.parse(localStorage.getItem('cap82_glace')).camera);
    exiger('le choix de la caméra est gardé', ['94', 'large', 'derriere', 'cote'].includes(garde), garde);
  }
  exiger(`${nv} : aucune erreur de page`, !erreurs.length, erreurs.slice(0, 2).join(' | '));
  await ctx.close();
}
await b.close();
if (DOSSIER) informer('les captures', DOSSIER);
verdict('Sur glace - les caméras dans le vrai jeu');
