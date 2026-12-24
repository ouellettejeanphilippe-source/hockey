/*
 * SUR GLACE - LES LEÇONS, DANS UN VRAI NAVIGATEUR (21 déc. 2026 ; JP : *leçons à l'entraînement + rappel*). Un Chromium en
 * téléphone (390 × 844, le doigt) :
 *
 *   le premier match   une affiche toute neuve : « Mise au jeu » offre d'abord les leçons (« Apprendre d'abord » / « Jouer »),
 *                      l'écran tient sans défiler ;
 *   une leçon ratée    « Apprendre d'abord » ouvre la leçon 1 (le bandeau dit « 1/5 Patiner ») ; sans rien toucher, ses 20 s
 *                      passent et l'écran d'après dit « pas encore », avec « Encore » et « La suivante » ;
 *   une leçon réussie  « La suivante » : Passer ; Espace au clavier fait la passe, la leçon est réussie et la suivante des
 *                      cinq (Tirer) s'ouvre seule ; la réussite se garde ;
 *   la liste           « Entraînement » : les cinq leçons, Passer cochée, la glace libre ; elle tient sans défiler ;
 *   aux boutons        à la leçon de mise en échec, le bouton Échec pulse.
 *
 * Le moteur des leçons (le geste qui les réussit, pour chacune) est jugé par scripts/check_lecons.mjs.
 *
 *   node scripts/essai_glace_lecons.mjs http://localhost:8000 [dossier]       (une minute ; captures dans le dossier)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import { exiger, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;
const BASE = (process.argv[2] || 'http://localhost:8000').replace(/\/?$/, '/');
const DOSSIER = process.argv[3] || os.tmpdir();
const attendre = ms => new Promise(r => setTimeout(r, ms));

const b = await chromium.launch();
const erreurs = [];
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage();
p.on('pageerror', e => erreurs.push(e.message));
await p.goto(BASE);
await p.evaluate(() => { localStorage.removeItem('cap82_glace_match'); localStorage.removeItem('cap82_glace'); });
await p.reload();
const ouvrir = async () => {
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(() => document.querySelector('[data-menu="glace"]').click());
  await p.waitForSelector('.sg-accueil[data-pas="clubs"] .sg-duel', { timeout: 30000 });
};
const clic = async sel => { await p.locator(sel).first().tap(); await attendre(400); };
const tableau = () => p.evaluate(() => (document.querySelector('.sg-tableau') || {}).textContent || '');
const defile = () => p.evaluate(() => { const m = document.querySelector('.sg-milieu'); return m ? m.scrollHeight - m.clientHeight : 0; });
await ouvrir();

// le premier match
await clic('[data-sg="avance"]'); await clic('[data-sg="avance"]');
await clic('[data-sg="match"]');
exiger('une affiche neuve : « Mise au jeu » offre d\'abord les leçons', await p.evaluate(() => document.querySelector('.sg-accueil').dataset.pas === 'premier' && !!document.querySelector('[data-sg="jouer-premier"]')));
exiger('l\'offre tient sans défiler', (await defile()) <= 0, `${await defile()} px`);
await p.screenshot({ path: path.join(DOSSIER, 'glace-lecons-premier-390.png') });

// une leçon ratée
await clic('[data-sg="lecon"][data-v="0"]');
await p.waitForSelector('.sg-lecon', { timeout: 30000 });
await attendre(1500);
exiger(`« Apprendre d'abord » ouvre la leçon 1 (« ${await tableau()} »)`, /1\/5\s*Patiner/.test(await tableau()));
await p.screenshot({ path: path.join(DOSSIER, 'glace-lecons-patiner-390.png') });
await p.waitForSelector('.sg-accueil[data-pas="lecon-fin"]', { timeout: 40000 });
const fin = await p.evaluate(() => document.querySelector('.sg-premier').textContent);
exiger(`sans rien toucher, 20 s passent : « ${fin} »`, /pas encore/.test(fin) && !!(await p.$('[data-sg="lecon"][data-focus="suivante"]')) && !!(await p.$('[data-sg="lecon"][data-focus="avance"]')));
await p.screenshot({ path: path.join(DOSSIER, 'glace-lecons-ratee-390.png') });

// une leçon réussie, au clavier
await clic('[data-sg="lecon"][data-focus="suivante"]');
await p.waitForSelector('.sg-lecon', { timeout: 30000 });
await attendre(1200);
exiger(`« La suivante » : Passer (« ${await tableau()} »)`, /2\/5\s*Passer/.test(await tableau()));
// une passe qui sautille sur la lame se perd et la scène se repose (`suivreLaLecon` rend 'encore') : on repasse
let suite = '';
for (let i = 0; i < 60 && !/3\/5/.test(suite); i++) {
  if (i % 15 === 0) { await p.keyboard.down(' '); await attendre(80); await p.keyboard.up(' '); }
  await attendre(150); suite = await tableau();
}
exiger(`Espace fait la passe : la leçon est réussie, Tirer s'ouvre seule (« ${suite} »)`, /3\/5\s*Tirer/.test(suite));
const garde = await p.evaluate(() => JSON.parse(localStorage.getItem('cap82_glace')).lecons);
exiger('la réussite se garde (Passer)', garde.passer === true && garde.patiner === false);

// la liste
await p.evaluate(() => { localStorage.removeItem('cap82_glace_match'); });
await p.reload();
await ouvrir();
await clic('[data-sg="entrainement"]');
const liste = await p.evaluate(() => [...document.querySelectorAll('[data-sg="lecon"].sg-reglage')].map(x => x.querySelector('i').textContent));
exiger(`« Entraînement » : les cinq leçons, Passer cochée (${liste.join(' ')})`, liste.length === 5 && liste[1] === '✓' && liste[0] !== '✓' && !!(await p.$('[data-sg="glace-libre"]')));
exiger('la liste tient sans défiler', (await defile()) <= 0, `${await defile()} px`);
await p.screenshot({ path: path.join(DOSSIER, 'glace-lecons-liste-390.png') });

// aux boutons : le bouton du geste pulse
await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('cap82_glace')); c.mains = 'boutons'; localStorage.setItem('cap82_glace', JSON.stringify(c)); });
await p.reload();
await ouvrir();
await clic('[data-sg="entrainement"]');
await clic('[data-sg="lecon"][data-v="3"]');
await p.waitForSelector('.sg-lecon', { timeout: 30000 });
await attendre(1200);
exiger('aux boutons, à la mise en échec : le bouton Échec pulse', await p.evaluate(() => !!document.querySelector('.sg-rond-echec.sg-a-faire') && document.querySelectorAll('.sg-a-faire').length === 1));
await p.screenshot({ path: path.join(DOSSIER, 'glace-lecons-boutons-390.png') });

// la pause : les commandes de l'appareil, en haut de l'onglet Commandes
await p.keyboard.press('Escape'); await attendre(500);
const cmd = await p.evaluate(() => { const c = document.querySelector('.sg-pause:not([hidden]) .sg-commandes'); if (!c) return null; const r = c.getBoundingClientRect(); return { mot: c.querySelector('h4').textContent, lignes: c.querySelectorAll('dt').length, bas: Math.round(r.bottom) }; });
exiger(`la pause : « ${cmd && cmd.mot} », ${cmd && cmd.lignes} commandes, en haut (bas à ${cmd && cmd.bas} px)`, !!cmd && cmd.mot === 'Au doigt, aux boutons' && cmd.lignes >= 5 && cmd.bas <= 844);
await p.screenshot({ path: path.join(DOSSIER, 'glace-lecons-commandes-390.png') });

exiger('aucune erreur de page', erreurs.length === 0, erreurs.join(' | '));
await b.close();
verdict('Les leçons de Sur glace, au doigt');
