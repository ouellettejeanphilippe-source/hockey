/*
 * LES CAPTURES DE L'ÉTUDE (docs/etude-animations-glace.md) : Edge ou Chrome sans tête, piloté au protocole (CDP) par le
 * WebSocket de Node, sans Playwright. Un téléphone de 390 × 844 à 3 pixels par point, le doigt.
 *
 *   node prototypes/glace-animations/capturer.mjs <url> <sortie.png> [attente ms] [jeu]
 *
 * « jeu » ouvre Sur glace (le menu, un match, le rideau) avant la capture ; sinon la page est capturée telle quelle.
 * Un serveur statique d'abord (python -m http.server 8731).
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [, , URL_, SORTIE, ATTENTE = '1500', MODE = ''] = process.argv;
const NAVIGATEURS = [process.env.NAVIGATEUR, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/chromium', '/usr/bin/google-chrome'].filter(Boolean);
const exe = NAVIGATEURS.find(f => fs.existsSync(f));
if (!exe) { console.error('aucun navigateur'); process.exit(1); }
const port = 9300 + Math.floor(Math.random() * 500);
const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'cap82-capture-'));
const nav = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, '--no-first-run', '--disable-gpu-sandbox', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
const dormir = ms => new Promise(r => setTimeout(r, ms));

let cibles = null;
for (let k = 0; k < 50 && !cibles; k++) { try { cibles = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await dormir(200); } }
const page = cibles.find(c => c.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let n = 0; const attente = new Map();
ws.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && attente.has(m.id)) { attente.get(m.id)(m); attente.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') console.error('erreur :', m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
});
const envoyer = (method, params = {}) => new Promise(r => { const id = ++n; attente.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const evaluer = async expr => (await envoyer('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;

const ORDI = process.env.ORDI;   // ORDI=1 : un écran d'ordinateur de 1440 × 900, sans le doigt
await envoyer('Emulation.setDeviceMetricsOverride', ORDI ? { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false } : { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
if (!ORDI) await envoyer('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await envoyer('Page.enable');
await envoyer('Runtime.enable');
await envoyer('Page.navigate', { url: URL_ });
await dormir(2500);
if (MODE === 'jeu') {
  const attendre = async sel => { for (let k = 0; k < 150; k++) { if (await evaluer(`!!document.querySelector(${JSON.stringify(sel)})`)) return; await dormir(200); } throw new Error('jamais vu : ' + sel); };
  const clic = sel => evaluer(`document.querySelector(${JSON.stringify(sel)}).click()`);
  await attendre('[data-menu="glace"]');
  await evaluer(`localStorage.removeItem('cap82_glace_match')`);
  await clic('[data-menu="glace"]');
  await attendre('.sg-accueil'); await dormir(300);
  // l'avant-match en trois pas (19 déc. 2026) : les clubs, les trios, puis « Mise au jeu »
  for (const pas of ['trios', 'match']) { if (await evaluer(`!!document.querySelector('[data-sg="avance"]')`)) { await clic('[data-sg="avance"]'); await attendre(`.sg-accueil[data-pas="${pas}"]`); } }
  await clic('[data-sg="match"]');
  await attendre('.sg-rideau:not([hidden]) [data-rideau]');
  await clic('.sg-rideau [data-rideau]');
}
await dormir(Number(ATTENTE));
if (process.env.LIRE) console.log(JSON.stringify(await evaluer(process.env.LIRE)));
const { result } = await envoyer('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(SORTIE, Buffer.from(result.data, 'base64'));
console.log(SORTIE);
ws.close(); nav.kill();
await dormir(300);
try { fs.rmSync(profil, { recursive: true, force: true }); } catch { /* Edge garde parfois un verrou */ }
process.exit(0);
