/*
 * FILMER LE MOUVEMENT DANS LE VRAI JEU (docs/cahier-sprites-glace.md § 11) : Edge sans tête au protocole (CDP), Sur glace en
 * entraînement (un patineur seul), piloté au clavier — patiner, virer, freiner —, une image toutes les `PAS` ms. Les images
 * (PNG) vont dans le dossier ; `monter.mjs` en fait les GIF. Aucune porte de test dans le jeu : le clavier, comme un joueur.
 *
 *   node prototypes/glace-mouvement/filmer.mjs <url> <dossier> [scenario]     ORDI=1 : 1440 × 900 ; sinon 390 × 844 à 3 ×
 *   scénarios : virage (monte, puis vire à droite), frein (monte, puis plante les lames), poignet, frappe (le tir)
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [, , URL_, DOSSIER, SCENARIO = 'virage'] = process.argv;
const ORDI = !!process.env.ORDI, PAS = Number(process.env.PAS || 60);
fs.mkdirSync(DOSSIER, { recursive: true });
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/chromium'].find(f => fs.existsSync(f));
const port = 9300 + Math.floor(Math.random() * 500), profil = fs.mkdtempSync(path.join(os.tmpdir(), 'cap82-film-'));
const nav = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const dormir = ms => new Promise(r => setTimeout(r, ms));
let cibles = null;
for (let k = 0; k < 50 && !cibles; k++) { try { cibles = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await dormir(200); } }
const ws = new WebSocket(cibles.find(c => c.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let n = 0; const attente = new Map();
ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && attente.has(m.id)) { attente.get(m.id)(m); attente.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') console.error('erreur :', m.params.exceptionDetails.exception?.description); });
const envoyer = (method, params = {}) => new Promise(r => { const id = ++n; attente.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const evaluer = async e => (await envoyer('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value;
await envoyer('Emulation.setDeviceMetricsOverride', ORDI ? { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false } : { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
await envoyer('Page.enable'); await envoyer('Runtime.enable');
await envoyer('Page.navigate', { url: URL_ });
const attendre = async sel => { for (let k = 0; k < 150; k++) { if (await evaluer(`!!document.querySelector(${JSON.stringify(sel)})`)) return; await dormir(200); } throw new Error('jamais vu : ' + sel); };
const clic = sel => evaluer(`document.querySelector(${JSON.stringify(sel)}).click()`);
await attendre('[data-menu="glace"]');
await clic('[data-menu="glace"]'); await attendre('.sg-accueil'); await dormir(300);
if (SCENARIO === 'match') {   // un vrai match, l'IA des deux côtés (ton joueur ne bouge que si tu le pilotes)
  for (const pas of ['trios', 'match']) { if (await evaluer(`!!document.querySelector('[data-sg="avance"]')`)) { await clic('[data-sg="avance"]'); await attendre(`.sg-accueil[data-pas="${pas}"]`); } }
  await clic('[data-sg="match"]'); await attendre('.sg-rideau:not([hidden]) [data-rideau]'); await clic('.sg-rideau [data-rideau]');
} else { await attendre('[data-sg="entrainement"]'); await clic('[data-sg="entrainement"]'); }
await dormir(2500);
const TOUCHES = { haut: ['ArrowUp', 38], bas: ['ArrowDown', 40], gauche: ['ArrowLeft', 37], droite: ['ArrowRight', 39], tir: ['k', 75, 'KeyK'] };
const touche = (t, bas) => envoyer('Input.dispatchKeyEvent', { type: bas ? 'keyDown' : 'keyUp', key: TOUCHES[t][0], code: TOUCHES[t][2] || TOUCHES[t][0], windowsVirtualKeyCode: TOUCHES[t][1] });
let k = 0;
const filmer = async ms => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    const { result } = await envoyer('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(DOSSIER, `i${String(k++).padStart(3, '0')}.png`), Buffer.from(result.data, 'base64'));
    await dormir(PAS);
  }
};
// le scénario : monter la glace, puis virer (ou freiner) ; ou tirer, du poignet (un appui bref) ou frappé (tenu)
if (SCENARIO === 'match') await filmer(Number(process.env.DUREE || 8000));
else if (SCENARIO === 'poignet' || SCENARIO === 'frappe') {
  const axe = process.env.AXE || 'haut';   // AXE=droite : de profil
  await touche(axe, true); await filmer(Number(process.env.ELAN || 500)); await touche(axe, false);   // ELAN : la durée de l'élan, ms
  await touche('tir', true);
  if (SCENARIO === 'frappe') await filmer(800); else await dormir(60);
  await touche('tir', false); await filmer(1100);
} else {
  await touche('haut', true); await filmer(1600);
  if (SCENARIO === 'virage') { await touche('droite', true); await filmer(1400); await touche('droite', false); await filmer(400); }
  else { await touche('haut', false); await touche('bas', true); await filmer(1400); await touche('bas', false); await filmer(300); }
  await touche('haut', false);
}console.log(DOSSIER, k, 'images');
ws.close(); nav.kill(); await dormir(300);
try { fs.rmSync(profil, { recursive: true, force: true }); } catch { /* verrou d'Edge */ }
process.exit(0);
