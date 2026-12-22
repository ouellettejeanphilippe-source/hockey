/*
 * LA VIBRATION SE SENT (JP, 20 déc. 2026 : « Vibration marche pas sur mobile », sur Android, dans tous les navigateurs).
 * Un vrai Chromium en téléphone (390 × 844, le doigt, des touchers envoyés au protocole de l'appareil), `navigator.vibrate`
 * espionné (chaque appel et son heure), Sur glace en entraînement, aux boutons :
 *
 *   1. Échec touché la rondelle sur ta lame : le refus se sent ;
 *   2. Tir touché : le piton, puis le tir ;
 *   3. Échec touché sans la rondelle : l'élan de la mise en échec.
 *
 * Exigé : chaque geste appelle `vibrate` avec son motif (js/sur-glace.js `HAPTIQUE`) ; chaque coup dure au moins
 * `COUP_MIN` ms (sous ~20 ms, le vibreur de beaucoup d'Android ne bouge pas) ; aucune vibration n'est annulée par la
 * suivante (un `vibrate` coupe celui qui joue : le suivant attend la fin du précédent, à 2 ms près).
 *
 *   node scripts/essai_vibration.mjs http://localhost:8000      (une demi-minute ; Playwright, comme essai_glace_doigt ;
 *                                                                `CHROMIUM` : un autre Chromium, Edge par exemple)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { exiger, informer, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;

const BASE = process.argv[2] || 'http://localhost:8000';
const COUP_MIN = 20;
const MOTIFS = { refus: [30, 50, 30], tir: [40], elan: [30] };   // js/sur-glace.js `HAPTIQUE`, après `VIBRE` (js/util.js)

const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
// le vibreur espionné : chaque appel, son motif et son heure
await ctx.addInitScript(() => { window.__vib = []; Object.defineProperty(navigator, 'vibrate', { configurable: true, value: p => { window.__vib.push({ t: performance.now(), p: Array.isArray(p) ? p : [p] }); return true; } }); });
const page = await ctx.newPage(), erreurs = [];
page.on('pageerror', e => erreurs.push(e.message));
// les touchers et les touches passent au protocole de l'appareil (CDP), comme un doigt
const cdp = await ctx.newCDPSession(page);
const envoyer = (method, params = {}) => cdp.send(method, params);
const dormir = ms => new Promise(r => setTimeout(r, ms));
const evaluer = e => page.evaluate(e);
const attendre = sel => page.waitForSelector(sel, { state: 'attached', timeout: 30000 });
const clic = sel => evaluer(`document.querySelector(${JSON.stringify(sel)}).click()`);

await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await attendre('[data-menu="glace"]');
await clic('[data-menu="glace"]'); await attendre('.sg-accueil'); await dormir(300);
await attendre('[data-sg="entrainement"]'); await clic('[data-sg="entrainement"]');
// l'Entraînement ouvre les cinq leçons (21 déc. 2026) ; la glace libre est l'ancien terrain d'un seul patineur
await attendre('[data-sg="glace-libre"]'); await clic('[data-sg="glace-libre"]');
await dormir(2500);
// aux boutons (le losange) : la pause le règle si l'entraînement s'ouvre à une main
if (!(await evaluer(`!!document.querySelector('.sg-doigt:not([hidden]) [data-doigt="echec"]')`))) {
  await clic('.sg-haut [data-sg="pause"]'); await dormir(300);
  if (await evaluer(`!!document.querySelector('[data-pause="mains"]')`)) await clic('[data-pause="mains"]');
  await clic('.sg-pause [data-pause="reprendre"]'); await dormir(600);
}
const rond = q => evaluer(`(() => { const r = document.querySelector('[data-doigt="${q}"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
async function toucher(q, ms = 40) {
  const c = await rond(q), pt = { x: c.x, y: c.y, radiusX: 6, radiusY: 6, force: 1, id: 1 };
  await envoyer('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] });
  await dormir(ms);
  await envoyer('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
const vibs = () => evaluer('window.__vib');
const depuis = async k => (await vibs()).slice(k);
const pareil = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// la rondelle attend devant : il patine jusqu'à elle (la flèche du haut, comme un joueur au clavier)
const fleche = type => envoyer('Input.dispatchKeyEvent', { type, key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 });
for (let essai = 0; essai < 6 && !(await evaluer(`(() => { const t = document.querySelector('.sg-doigt:not([hidden]) [data-doigt="echec"]'); return !!t; })()`)); essai++) await dormir(300);
await fleche('keyDown'); await dormir(600); await fleche('keyUp'); await dormir(300);
// 1. Échec, la rondelle sur ta lame : le refus
let k = (await vibs()).length;
await toucher('echec'); await dormir(500);
const v1 = await depuis(k);
// 2. Tir : le piton, puis le tir
k = (await vibs()).length;
await toucher('tir'); await dormir(900);
const v2 = await depuis(k);
// 3. Échec sans la rondelle : l'élan de la mise en échec
k = (await vibs()).length;
// jusqu'à quatre touchers : le rebond du tir peut revenir sur ta lame (l'échec rend alors le refus) ; une passe s'en défait
let v3 = [];
for (let essai = 0; essai < 4 && !v3.some(v => pareil(v.p, MOTIFS.elan)); essai++) {
  await toucher('echec'); await dormir(700); v3 = await depuis(k);
  if (v3.some(v => pareil(v.p, MOTIFS.refus)) && !v3.some(v => pareil(v.p, MOTIFS.elan))) { await toucher('passe'); await dormir(600); k = (await vibs()).length; v3 = []; }
}
const tout = await vibs();

informer('les appels', tout.map(v => `${Math.round(v.t)} ms : [${v.p.join(', ')}]`).join(' · ') || 'aucun');
exiger('le refus se sent (Échec, la rondelle sur ta lame)', v1.some(v => pareil(v.p, MOTIFS.refus)), JSON.stringify(v1.map(v => v.p)));
exiger('le tir se sent', v2.some(v => pareil(v.p, MOTIFS.tir)), JSON.stringify(v2.map(v => v.p)));
exiger('la mise en échec se sent (son élan)', v3.some(v => pareil(v.p, MOTIFS.elan)), JSON.stringify(v3.map(v => v.p)));
const courts = tout.filter(v => v.p.some((d, i) => i % 2 === 0 && d < COUP_MIN));
exiger(`chaque coup dure au moins ${COUP_MIN} ms`, tout.length > 0 && !courts.length, courts.map(v => `[${v.p.join(', ')}]`).join(' '));
const coupes = [];
for (let i = 1; i < tout.length; i++) {
  const avant = tout[i - 1], dure = avant.p.reduce((a, b) => a + b, 0);
  if (tout[i].t - avant.t < dure - 2) coupes.push(`[${avant.p.join(', ')}] coupé ${Math.round(tout[i].t - avant.t)} ms après par [${tout[i].p.join(', ')}]`);
}
exiger('aucune vibration annulée par la suivante', !coupes.length, coupes.slice(0, 2).join(' ; '));
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));

await b.close();
verdict('La vibration se sent (Sur glace, au doigt)');
