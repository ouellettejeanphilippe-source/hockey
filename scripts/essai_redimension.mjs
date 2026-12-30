/*
 * UN REDIMENSIONNEMENT NE FAIT RIEN GLISSER (déc. 2026). La taille d'une case (`--tcell`) suit la place que laisse le
 * panneau sous la glace. Les pièces et la rondelle étaient placées en pixels (`--tc × --tcell`) : quand la case changeait
 * de taille, chacune repartait dans une glissade à SA durée — la pièce à 85 ms, la rondelle à 240 ms — et le point du
 * porteur se retrouvait à deux cases de la rondelle (le smoke de Sur table : la case de 24 à 13 px, 2,1 cases). Placées
 * en pour cent de leur propre boîte, leur valeur ne dépend plus de la case : un redimensionnement les déplace d'un coup,
 * ensemble.
 *
 * Déterministe : un match rapide, la glace au repos, puis la fenêtre de 390 × 844 à 390 × 600 et retour.
 *   node scripts/essai_redimension.mjs http://localhost:8000      (une quinzaine de secondes)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { exiger, informer, verdict } from './verdict.mjs';
import { RAPIDE } from './lib/nouvelle_partie.mjs';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;
const BASE = process.argv[2] || 'http://localhost:8000';

const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
const erreurs = [];
page.on('pageerror', e => erreurs.push(e.message));
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await page.waitForSelector('#menuDepart', { state: 'visible', timeout: 30000 });
await page.click('#menuDepart [data-facon="table"]');
await page.click('#menuDepart .placard[data-affiche="match"] [data-menu="nouvelle"]');
await page.waitForSelector(RAPIDE, { state: 'visible', timeout: 30000 });
await page.click(RAPIDE);
await page.waitForSelector('#tableModal .t-glace', { timeout: 30000 });
await page.waitForTimeout(1500);

// Les glissades en cours sur les pièces et la rondelle, deux images après un changement de taille.
const lire = () => page.evaluate(() => new Promise(fin => requestAnimationFrame(() => requestAnimationFrame(() => {
  const els = [...document.querySelectorAll('#tableModal .t-jeton, #tableModal .t-rondelle-libre-jeton')];
  const glissent = els.filter(el => el.getAnimations().some(a => a.playState === 'running' && a.transitionProperty === 'transform'));
  fin({ elements: els.length, glissent: glissent.length, case: document.querySelector('#tableModal .t-case').offsetWidth });
}))));
const repos = await lire();
informer('au repos', `${repos.elements} pièces et rondelle, ${repos.glissent} en glissade, une case de ${repos.case} px`);
await page.setViewportSize({ width: 390, height: 600 });
const petit = await lire();
await page.waitForTimeout(600);
await page.setViewportSize({ width: 390, height: 844 });
const grand = await lire();
exiger('la glace a bien changé de taille (sinon le juge ne juge rien)', petit.case !== repos.case && grand.case === repos.case, `${repos.case} → ${petit.case} → ${grand.case} px`);
exiger('rapetisser la glace ne fait glisser aucune pièce ni la rondelle', petit.glissent === 0, `${petit.glissent} sur ${petit.elements} en glissade`);
exiger('l\'agrandir non plus', grand.glissent === 0, `${grand.glissent} sur ${grand.elements} en glissade`);
exiger('aucune erreur de page', !erreurs.length, erreurs[0] || 'aucune');
await b.close();
verdict('Un redimensionnement ne fait rien glisser');
