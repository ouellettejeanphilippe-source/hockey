/*
 * LA VIBRATION SE SENT (JP, 20 déc. 2026 : « Vibration marche pas sur mobile », sur Android, dans tous les navigateurs).
 * Un vrai Chromium en téléphone (390 × 844, le doigt, des touchers envoyés au protocole de l'appareil), `navigator.vibrate`
 * espionné (chaque appel et son heure), Sur glace en entraînement, aux boutons :
 *
 *   1. Échec touché la rondelle sur ta lame : le refus se sent ;
 *   2. Tir touché : le piton, puis le tir ;
 *   3. Échec touché sans la rondelle : l'élan de la mise en échec.
 *
 * Une manette que personne ne touche reste dans `getGamepads()` tout l'essai : elle ne doit pas faire taire le téléphone.
 * Et « Essayer » (l'accueil, la pause) : l'appel direct [400, 100, 400] et ses trois réponses. `CAPTURES` : un dossier.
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
await ctx.addInitScript(() => { const p = { index: 0, id: 'fantome', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), vibrationActuator: null }; navigator.getGamepads = () => [p]; });
const page = await ctx.newPage(), erreurs = [];
page.on('pageerror', e => erreurs.push(e.message));
// les touchers et les touches passent au protocole de l'appareil (CDP), comme un doigt
const cdp = await ctx.newCDPSession(page);
const envoyer = (method, params = {}) => cdp.send(method, params);
const dormir = ms => new Promise(r => setTimeout(r, ms));
const pareil = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const evaluer = e => page.evaluate(e);
const attendre = sel => page.waitForSelector(sel, { state: 'attached', timeout: 30000 });
const clic = sel => evaluer(`document.querySelector(${JSON.stringify(sel)}).click()`);

await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await attendre('[data-menu="glace"]');
await clic('[data-menu="glace"]'); await attendre('.sg-accueil'); await dormir(300);
// « Essayer » : ce que rend le navigateur (faux, vrai, pas de fonction), la phrase, et l'appel
const reponses = { refuse: 'refusé', envoye: 'Envoyé', absent: 'ne fait pas vibrer' };
async function essayer(sel, nom) {
  const dits = {};
  for (const cas of Object.keys(reponses)) {
    await evaluer(`(() => { window.__vrai ||= navigator.vibrate; window.__direct = null; Object.defineProperty(navigator, 'vibrate', { configurable: true, value: ${cas === 'absent' ? 'undefined' : `p => { window.__direct = p; return ${cas === 'envoye'}; }`} }); })()`);
    await page.locator(sel).tap();
    dits[cas] = await evaluer(`({ mot: document.querySelector('.sg-essai-dit').textContent, appel: window.__direct, deborde: document.documentElement.scrollWidth > innerWidth, vu: (r => { const x = document.elementFromPoint(r.x + r.width / 2, r.bottom - 12); return !!x && x.closest('.sg-essai-dit') !== null; })(document.querySelector('.sg-essai-dit').getBoundingClientRect()) })`);
    if (process.env.CAPTURES) await page.screenshot({ path: `${process.env.CAPTURES}/essayer-${nom}-${cas}.png` });
  }
  await evaluer(`Object.defineProperty(navigator, 'vibrate', { configurable: true, value: window.__vrai })`);
  exiger(`« Essayer » (${nom}) : l'appel direct, et une phrase par réponse, à la vue`, Object.entries(reponses).every(([c, m]) => dits[c].mot.includes(m) && !dits[c].deborde && dits[c].vu && (c === 'absent' ? !dits[c].appel : pareil(dits[c].appel, [400, 100, 400]))), JSON.stringify(dits));
}
await attendre('[data-sg="entrainement"]');
for (const _ of [1, 2]) { await attendre('[data-sg="avance"]'); await clic('[data-sg="avance"]'); await dormir(800); }
await attendre('[data-sg="essayer"]'); await essayer('[data-sg="essayer"]', 'accueil');
for (const _ of [1, 2]) { await attendre('[data-sg="recule"]'); await clic('[data-sg="recule"]'); await dormir(800); }
await attendre('[data-sg="entrainement"]'); await clic('[data-sg="entrainement"]');
// l'Entraînement ouvre les cinq leçons (21 déc. 2026) ; la glace libre est l'ancien terrain d'un seul patineur
await attendre('[data-sg="glace-libre"]'); await clic('[data-sg="glace-libre"]');
await dormir(2500);
// la pause ne s'ouvre pas tant que le rideau est là : on réessaie
async function ouvrirLaPause() {
  for (let k = 0; k < 30 && !(await evaluer(`!!document.querySelector('.sg-pause:not([hidden]) [data-pause="reprendre"]')`)); k++) { await clic('.sg-haut [data-sg="pause"]'); await dormir(400); }
}
// aux boutons (le losange) : la pause le règle si l'entraînement s'ouvre à un ou deux doigts
if (!(await evaluer(`!!document.querySelector('.sg-doigt:not([hidden]) [data-doigt="echec"]')`))) {
  await ouvrirLaPause();
  for (let k = 0; k < 3 && await evaluer(`(b => !!b && b.dataset.mains !== 'boutons')(document.querySelector('[data-pause="mains"]'))`); k++) await clic('[data-pause="mains"]');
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
// (25 déc. 2026, rouge une fois au CI : le tir entré arrête le jeu, un toucher là ne fait rien et ne compte pas : on attend la reprise, `__sgMesure`)
await evaluer('globalThis.__sgMesure = []; 0');
const auJeu = () => evaluer('(m => !m || !m.arret)(globalThis.__sgMesure.at(-1))');
let arretes = 0;
for (let essai = 0; essai < 4 && !v3.some(v => pareil(v.p, MOTIFS.elan)); essai++) {
  for (let i = 0; i < 50 && !(await auJeu()); i++) await dormir(200);
  await evaluer('globalThis.__sgMesure.length = 0; 0');
  await toucher('echec'); await dormir(700); v3 = await depuis(k);
  if (!v3.some(v => pareil(v.p, MOTIFS.elan)) && arretes < 6 && await evaluer('globalThis.__sgMesure.some(m => m.arret)')) { arretes++; essai--; continue; }
  if (v3.some(v => pareil(v.p, MOTIFS.refus)) && !v3.some(v => pareil(v.p, MOTIFS.elan))) { await toucher('passe'); await dormir(600); k = (await vibs()).length; v3 = []; }
}
const tout = await vibs();
await ouvrirLaPause();
if (await evaluer(`!!document.querySelector('.sg-pause [data-onglet="commandes"]')`)) await clic('.sg-pause [data-onglet="commandes"]');
await attendre('[data-pause="essayer"]'); await essayer('[data-pause="essayer"]', 'pause');

informer('les appels', tout.map(v => `${Math.round(v.t)} ms : [${v.p.join(', ')}]`).join(' · ') || 'aucun');
informer('les touchers d\'Échec tombés pendant un arrêt, refaits', String(arretes));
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
