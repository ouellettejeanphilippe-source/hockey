/*
 * UN SEUL ROGUE, À CARTES (JP, 31 déc. 2026 : *garder juste le bêta*), au doigt, à 390 × 844 :
 *   1. une page neuve : l'affiche de La saison n'a qu'un bouton, « Commencer », et la run qu'il ouvre est à cartes ;
 *   2. cette run se retrouve sous « Continuer » ;
 *   3. une run d'avant, sans cartes (JP, 22 déc. 2026 : *elle se finit avec ses règles*) : son bouton à elle la rouvre telle quelle,
 *      sans toucher à la run à cartes ; finie, elle s'efface, la suivante est à cartes et le bouton s'en va.
 *
 *   node scripts/essai_un_rogue.mjs http://localhost:8000 [dossier]      (une minute)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { exiger, verdict } from './verdict.mjs';
import { jouerLaRun } from './lib/run_robot.mjs';
import { figer } from '../js/run.js';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8000', DOSSIER = process.argv[3] || null;
if (DOSSIER) fs.mkdirSync(DOSSIER, { recursive: true });
const saves = {}, ASSEZ = {}, garde = S => JSON.parse(JSON.stringify(figer(S)));
try { await jouerLaRun('chiffre', 7, { espion: (m, S) => { if (m === 'soir') { saves.soir = garde(S); throw ASSEZ; } } }); } catch (e) { if (e !== ASSEZ) throw e; }
await jouerLaRun('chiffre', 7, { espion: (m, S) => { if (m === 'fin') saves.fin = garde(S); } });

const browser = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: 'reduce' });
const erreurs = [], AFFICHE = '#menuDepart .placard[data-affiche="rogue"]';
page.on('pageerror', e => erreurs.push(e.message));
const lire = cle => page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), cle);
const boutons = () => page.$$eval(`${AFFICHE} .btn`, l => l.map(b => `${b.dataset.menu} ${b.textContent.trim()}`).join(' | '));
const menu = async () => { await page.goto(BASE, { waitUntil: 'networkidle' }); await page.waitForSelector('#menuDepart', { state: 'visible', timeout: 30000 }); };
const ouvrir = async nom => { await page.click(`#menuDepart [data-menu="${nom}"]`); await page.waitForSelector('#runModal .rn-plan [data-a]', { timeout: 90000 }); };
const poser = async (cle, R) => { await page.evaluate(([k, r]) => localStorage.setItem(k, JSON.stringify(r)), [cle, R]); await menu(); };

await menu();
const neuf = await boutons();
if (DOSSIER) await page.screenshot({ path: `${DOSSIER}/un-rogue-menu.png` });
exiger('une page neuve : un seul bouton à La saison, « Commencer »', neuf === 'rogue Commencer', neuf);
await ouvrir('rogue');
await page.click('#runModal [data-a="prendre-coach"]');
await page.waitForFunction(() => !!localStorage.getItem('cap82_beta'), null, { timeout: 90000 });
const mienne = await lire('cap82_beta');
exiger('la run qu\'il ouvre est à cartes, aucune ne s\'écrit à l\'ancienne clé', mienne.cartes && !(await lire('cap82_run')));
await menu();
exiger('elle se retrouve sous « Continuer »', (await boutons()) === 'rogue Continuer', await boutons());

await poser('cap82_run', saves.soir);
const deux = await boutons();
if (DOSSIER) await page.screenshot({ path: `${DOSSIER}/un-rogue-ancienne.png` });
exiger('une run d\'avant en cours a son bouton', deux === 'rogue Continuer | ancienne Finir ton ancienne run', deux);
await ouvrir('ancienne');
await page.waitForSelector('#runModal .rn-bas [data-a="jouer"]:not([disabled])', { timeout: 60000 });
const meme = await lire('cap82_run');
exiger('… qui la rouvre avec ses règles, sans toucher à l\'autre', !meme.cartes && meme.graine === saves.soir.graine && !(await page.$('#runModal [data-a="jouer-cartes"]')) && (await lire('cap82_beta')).graine === mienne.graine);
await page.evaluate(() => localStorage.removeItem('cap82_beta'));
await poser('cap82_run', { ...saves.soir, phase: 'fin', fin: saves.fin.fin });
exiger('finie, elle n\'a plus de bouton', (await boutons()) === 'rogue Commencer', await boutons());
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));
await browser.close();
verdict('Un seul Rogue');
