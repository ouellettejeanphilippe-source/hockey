/*
 * LA TAILLE DES JOUEURS SUR LA PATINOIRE (JP, 22 déc. 2026 : « Joueurs plus gros », « Grossir Les joueurs sur la taille de
 * patinoire » ; docs/decisions.md). Un vrai Chromium en téléphone, un vrai match arrêté ; chaque joueur est dessiné par le code
 * du jeu, seul sur un canevas vide, et on mesure son encre, en Pixels et en Lisse, dans huit directions :
 *
 *   1. un patineur a grossi de `GROSSEUR.joueur` contre le même dessin à 1, autant en Pixels qu'en Lisse, et d'au moins 20 % ;
 *   2. ses patins n'ont pas bougé : le bas du corps reste où le moteur le met ;
 *   3. la lame du moteur, où se tient la rondelle du porteur, est sur le bâton dessiné ; au tir armé, le bâton recule (le
 *      dessin le veut) : il n'en est pas plus loin qu'à 1 ;
 *   4. le gardien en garde n'a pas l'air plus large que ce qu'il couvre (deux fois `GARDIEN.demi`) ;
 *   5. (informé, pas jugé) ce que coûte une image, le processeur freiné quatre fois, à 1 et à la taille du jeu.
 *
 *   node scripts/essai_glace_grosseur.mjs http://localhost:8000     (Playwright ; `CHROMIUM` : un autre ; une minute)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';
import { GARDIEN } from '../js/physique.js';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8000';
const SOURCE = readFileSync(new URL('../js/sur-glace.js', import.meta.url), 'utf8');
const GROS = Number((SOURCE.match(/const GROSSEUR = \{ joueur: ([\d.]+)/) || [])[1]) || 1;
const ECART = 0.06;   // un pixel de l'appareil sur une quinzaine de large

/* Ajouté à la fin du module servi : dessiner un joueur seul, par la fonction du jeu, et lire son encre en mètres. */
const SONDE = `
;globalThis.__sonde = {
  pret: () => !!(etat && cx && cam && cam.k),
  lisse: () => !!lisse,
  seul(quoi, i, charge = 0) {
    const c = document.createElement('canvas'), garde = cx; c.width = canvas.width; c.height = canvas.height;
    const s = quoi === 'gardien' ? etat.gardiens[0] : etat.patineurs.filter(q => q.surGlace)[0];
    const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(garde.getTransform()); cx = g;
    const avant = { ...s }, R = etat.rondelle, porteur = R.porteur, ici = { x: cam.x / G.cos * G.sens, y: cam.y }; let p, l;
    try {
      if (quoi === 'gardien') { Object.assign(s, ici, { pose: i ? 'papillon' : 'garde' }); gardien(s, performance.now()); }
      else { R.porteur = s.id; Object.assign(s, ici, { cap: i * Math.PI / 4, vx: 0, vy: 0, auSol: 0, couche: 0, elan: 0, charge, anim: {} }); patineur(s, performance.now()); l = lame(s); }
      p = ecran(s.x, s.y); if (l) l = ecran(l.x, l.y);
    } finally { cx = garde; R.porteur = porteur; for (const k in s) if (!(k in avant)) delete s[k]; Object.assign(s, avant); }
    const dpr = taille.dpr, d = g.getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, pres = 1e9;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 200) {
      if (l) pres = Math.min(pres, Math.hypot(x + .5 - l.x * dpr, y + .5 - l.y * dpr));
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    if (x1 < 0) throw new Error(quoi + " : pas une goutte d’encre, il est hors de l’écran");
    const m = cam.k * dpr;
    return { haut: (p.y * dpr - y0) / m, large: (x1 - x0 + 1) / m, bas: (y1 - p.y * dpr) / m, lame: pres / dpr, px: (p.y * dpr - y0) / dpr };
  },
  cout(n) { const t = performance.now(); for (let i = 0; i < n; i++) { dessiner(performance.now()); } cx.getImageData(0, 0, 1, 1); return (performance.now() - t) / n; },
};`;

const b = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const erreurs = [];
async function mesurer(facteur, lisse) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await ctx.route(/\/js\/sur-glace\.js/, r => r.fulfill({ contentType: 'text/javascript', body: SOURCE.replace(/(const GROSSEUR = \{ joueur: )[\d.]+/, `$1${facteur}`) + SONDE }));
  const p = await ctx.newPage();
  p.on('pageerror', e => erreurs.push(String(e)));
  await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 60000 });
  await p.evaluate(lisse => {
    localStorage.setItem('cap82_glace', JSON.stringify({ camera: '94', lisse, periode: 120, deuxMinutes: true, uneMain: false, domicile: 'eux', A: { saison: '1992-93', club: 'SJS' }, B: { saison: '1976-77', club: 'MTL' } }));
    document.querySelector('[data-menu="glace"]').click();
  }, lisse);
  await p.waitForSelector('.sg-accueil', { timeout: 60000 });
  for (const pas of ['trios', 'match']) { await p.evaluate(() => document.querySelector('[data-sg="avance"]').click()); await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`); }
  await p.evaluate(() => document.querySelector('[data-sg="match"]').click());
  await p.waitForSelector('.sg-rideau:not([hidden]) [data-rideau]', { timeout: 60000 });
  await p.evaluate(() => document.querySelector('[data-rideau]').click());
  await p.waitForFunction(() => globalThis.__sonde.pret(), null, { timeout: 60000 });
  await p.waitForTimeout(600);
  await p.evaluate(() => document.querySelector('[data-sg="pause"]').click());
  await p.waitForTimeout(lisse ? 2500 : 500);   // le lisse charge ses images
  if (lisse && !await p.evaluate(() => globalThis.__sonde.lisse())) throw new Error('le dessin lisse ne s\'est pas chargé');
  const vues = [];
  for (let i = 0; i < 8; i++) vues.push(await p.evaluate(i => globalThis.__sonde.seul('patineur', i), i));
  const armes = [];
  for (let i = 0; i < 8; i++) armes.push(await p.evaluate(i => globalThis.__sonde.seul('patineur', i, 0.3), i));
  const gardien = await p.evaluate(() => globalThis.__sonde.seul('gardien', 0));
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.evaluate(() => globalThis.__sonde.cout(30));
  const couts = []; for (let i = 0; i < 5; i++) couts.push(await p.evaluate(() => globalThis.__sonde.cout(40)));
  await ctx.close();
  return { vues, armes, gardien, cout: couts.sort((x, y) => x - y)[2] };
}

const moyenne = (l, f) => l.reduce((n, x) => n + f(x), 0) / l.length, pc = v => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(0)} %`;
const grossi = {};
for (const lisse of [false, true]) {
  const nom = lisse ? 'Lisse' : 'Pixels', un = await mesurer(1, lisse), jeu = await mesurer(GROS, lisse);
  const h = moyenne(jeu.vues, v => v.haut) / moyenne(un.vues, v => v.haut);
  grossi[nom] = h;
  exiger(`${nom} : le porteur a grossi de ce que dit le jeu, au moins 20 %`, h >= 1.2 - ECART / 2 && Math.abs(h / GROS - 1) <= ECART, `${pc(h - 1)} (${moyenne(un.vues, v => v.px).toFixed(0)} px de haut à 1, ${moyenne(jeu.vues, v => v.px).toFixed(0)} dans le jeu)`);
  const pied = Math.max(...jeu.vues.map((v, i) => Math.abs(v.bas - un.vues[i].bas)));
  exiger(`${nom} : les patins restent où le moteur les met`, pied <= 0.2, `au pire ${(pied * 100).toFixed(0)} cm d'écart sous le point du joueur`);
  const loin = l => Math.max(...l.map(v => v.lame));
  exiger(`${nom} : la rondelle du porteur est sur la palette`, loin(jeu.vues) <= 1.5, `le bâton passe à ${loin(jeu.vues).toFixed(1)} px au pire de la lame du moteur (${loin(un.vues).toFixed(1)} à 1)`);
  exiger(`${nom} : le tir armé, le bâton en arrière, n'est pas plus loin de la rondelle qu'à 1`, loin(jeu.armes) <= loin(un.armes) + 1, `${loin(jeu.armes).toFixed(1)} px au pire, ${loin(un.armes).toFixed(1)} à 1`);
  exiger(`${nom} : le gardien n'a pas l'air plus large que ce qu'il couvre`, jeu.gardien.large <= 2 * GARDIEN.demi + 0.05, `${jeu.gardien.large.toFixed(2)} m dessinés, ${(2 * GARDIEN.demi).toFixed(2)} m couverts`);
  informer(`${nom} : une image, processeur freiné 4 fois`, `${un.cout.toFixed(1)} ms à 1, ${jeu.cout.toFixed(1)} ms à la taille du jeu`);
}
exiger('le même grossissement en Pixels et en Lisse', Math.abs(grossi.Pixels / grossi.Lisse - 1) <= ECART, `${pc(grossi.Pixels - 1)} et ${pc(grossi.Lisse - 1)}`);
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));
await b.close();
verdict('La taille des joueurs sur la patinoire');
