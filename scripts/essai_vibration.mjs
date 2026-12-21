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
 *   node scripts/essai_vibration.mjs http://localhost:8000      (une demi-minute ; Playwright, ou Edge / Chrome installés)
 *
 * Sans dépendance : le navigateur est piloté au protocole (CDP) par le WebSocket de Node. Le navigateur : `NAVIGATEUR`, sinon
 * le Chromium de Playwright s'il est installé (le CI), sinon Edge ou Chrome.
 */
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { exiger, informer, verdict } from './verdict.mjs';

const BASE = process.argv[2] || 'http://localhost:8000';
const COUP_MIN = 20;
const MOTIFS = { refus: [30, 50, 30], tir: [40], elan: [30] };   // js/sur-glace.js `HAPTIQUE`, après `VIBRE` (js/util.js)

function navigateur() {
  if (process.env.NAVIGATEUR) return process.env.NAVIGATEUR;
  const require = createRequire(import.meta.url);
  for (const p of ['playwright', () => execSync('npm root -g').toString().trim() + '/playwright']) {
    try { const f = require(typeof p === 'function' ? p() : p).chromium.executablePath(); if (fs.existsSync(f)) return f; } catch { /* pas là */ }
  }
  return ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(f => fs.existsSync(f));
}
const exe = navigateur();
if (!exe) { console.error('aucun navigateur'); process.exit(1); }
const port = 9300 + Math.floor(Math.random() * 500), profil = fs.mkdtempSync(path.join(os.tmpdir(), 'cap82-vib-'));
const nav = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, '--no-first-run', '--no-sandbox', 'about:blank'], { stdio: 'ignore' });
const dormir = ms => new Promise(r => setTimeout(r, ms));
let cibles = null;
for (let k = 0; k < 60 && !cibles; k++) { try { cibles = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await dormir(250); } }
const ws = new WebSocket(cibles.find(c => c.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let n = 0; const attente = new Map(), erreurs = [];
ws.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && attente.has(m.id)) { attente.get(m.id)(m); attente.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') erreurs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
});
const envoyer = (method, params = {}) => new Promise(r => { const id = ++n; attente.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const evaluer = async e => (await envoyer('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value;
const attendre = async sel => { for (let k = 0; k < 150; k++) { if (await evaluer(`!!document.querySelector(${JSON.stringify(sel)})`)) return; await dormir(200); } throw new Error('jamais vu : ' + sel); };
const clic = sel => evaluer(`document.querySelector(${JSON.stringify(sel)}).click()`);

await envoyer('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
await envoyer('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await envoyer('Page.enable'); await envoyer('Runtime.enable');
// le vibreur espionné : chaque appel, son motif et son heure
await envoyer('Page.addScriptToEvaluateOnNewDocument', { source: `window.__vib = []; Object.defineProperty(navigator, 'vibrate', { configurable: true, value: p => { window.__vib.push({ t: performance.now(), p: Array.isArray(p) ? p : [p] }); return true; } });` });
await envoyer('Page.navigate', { url: BASE });
await attendre('[data-menu="glace"]');
await clic('[data-menu="glace"]'); await attendre('.sg-accueil'); await dormir(300);
await attendre('[data-sg="entrainement"]'); await clic('[data-sg="entrainement"]');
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
await toucher('echec'); await dormir(700);
const v3 = await depuis(k);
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

ws.close(); nav.kill(); await dormir(300);
try { fs.rmSync(profil, { recursive: true, force: true }); } catch { /* verrou du navigateur */ }
verdict('La vibration se sent (Sur glace, au doigt)');
