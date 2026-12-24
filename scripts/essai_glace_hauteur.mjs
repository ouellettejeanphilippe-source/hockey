/*
 * LA HAUTEUR AU DOIGT (23 déc. 2026, la PR des tirs : *faut plus de façon de tirer vers le but* ; js/physique.js `HAUTEUR`).
 * Le geste neuf joué pour de vrai : un Chromium en téléphone (390 × 844, des touchers envoyés au protocole de l'appareil), le
 * vrai jeu. Un match gardé est retouché avant chaque essai (ton joueur dans leur zone, la rondelle sur sa lame, les autres
 * loin, le gardien à sa place), repris, puis le geste ; la pause aussitôt, et la rondelle se lit dans la sauvegarde.
 *
 *   AUX BOUTONS   Tir tapé (40 ms), le poignet, et Tir tenu (700 ms), le frappé : les deux montent, le frappé part plus vite (JP,
 *                 24 déc. 2026 : *tir poignet, c'est le tir sans charge* ; tapé, il rasait la glace).
 *   À DEUX DOIGTS le pouce droit glissé vers le filet, le poignet ; gardé posé puis glissé, le frappé.
 *   À UNE MAIN    le doigt posé patine, le lever tire (js/sur-glace.js `gesteAuLever`) : lever lent, le poignet ;
 *                 coup vif, le frappé.
 *
 * Chaque fois : un tir est parti de ton joueur, et rien d'autre à la place (ni passe, ni mise en échec, ni feinte). La hauteur
 * jugée : celle où la rondelle passera la ligne des buts, d'après sa position et sa vitesse à la pause (la gravité comptée).
 *
 *   node scripts/essai_glace_hauteur.mjs http://localhost:8000 [dossier]     (deux minutes ; Playwright)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { exiger, informer, verdict } from './verdict.mjs';
import { BATON } from '../js/physique.js';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8000', DOSSIER = process.argv[3] || null, ESSAIS = Number(process.env.ESSAIS || 2);
const dire = m => console.log(`  … ${m}`);   // au fur et à mesure : un essai qui fige dit où

const b = await pw.chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
await ctx.addInitScript(() => {
  window.__vib = [];
  Object.defineProperty(navigator, 'vibrate', { configurable: true, value: q => { window.__vib.push(JSON.stringify(q)); return true; } });
  // le match retouché, posé avant que le jeu ne lise sa sauvegarde
  const m = sessionStorage.getItem('__mettre');
  if (m) { localStorage.setItem('cap82_glace_match', m); sessionStorage.removeItem('__mettre'); }
});
const p = await ctx.newPage();
const erreurs = [];
p.on('pageerror', e => erreurs.push(String(e)));
const cdp = await ctx.newCDPSession(p);
const attendre = ms => p.waitForTimeout(ms);
const clic = sel => p.evaluate(s => document.querySelector(s).click(), sel);

const poses = new Map();
const pointDe = (id, q) => ({ id, x: q.x, y: q.y, radiusX: 6, radiusY: 6, force: 1 });
const envoyer = (type, timestamp) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...poses.entries()].map(([id, q]) => pointDe(id, q)), ...(timestamp ? { timestamp } : {}) });
async function poser(id, x, y, ts) { poses.set(id, { x, y }); await envoyer('touchStart', ts); }
async function glisser(id, x, y, ts) { poses.set(id, { x, y }); await envoyer('touchMove', ts); }
async function lever(id, ts) { const q = poses.get(id); poses.delete(id); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [pointDe(id, q)], ...(ts ? { timestamp: ts } : {}) }); }
const maintenant = () => Date.now() / 1000;

async function pauser() {
  for (let k = 0; k < 20; k++) {
    if (await p.$('.sg-pause:not([hidden])')) return;
    await p.evaluate(() => { const r = document.querySelector('.sg-rideau:not([hidden]) [data-rideau]'); if (r) r.click(); document.querySelector('.sg-haut [data-sg="pause"]').click(); });
    await attendre(50);
  }
  throw new Error('la pause ne s\'ouvre pas');
}

/* Le premier match : l'avant-match, puis la façon de jouer au doigt choisie à la pause. */
async function ouvrirLeMatch(mains) {
  dire(`le match (${{ deux: 'à deux doigts', une: 'à une main', boutons: 'aux boutons' }[mains]})`);
  await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(() => { localStorage.removeItem('cap82_glace_match'); localStorage.setItem('cap82_glace', JSON.stringify({ ...JSON.parse(localStorage.getItem('cap82_glace') || '{}'), periode: 300 })); });
  await clic('[data-menu="glace"]');
  await p.waitForSelector('.sg-accueil', { timeout: 30000 });
  await attendre(300);
  for (const pas of ['trios', 'match']) { await clic('[data-sg="avance"]'); await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`, { timeout: 10000 }); }
  await clic('[data-sg="match"]');
  await p.waitForSelector('[data-sg="jouer-premier"], .sg-rideau:not([hidden]) [data-rideau]', { timeout: 30000 });
  if (await p.$('[data-sg="jouer-premier"]')) await clic('[data-sg="jouer-premier"]');
  await p.waitForSelector('.sg-rideau:not([hidden]) [data-rideau]', { timeout: 30000 });
  await clic('.sg-rideau [data-rideau]');
  await attendre(400);
  await pauser();
  for (let k = 0; k < 3 && await p.evaluate(() => document.querySelector('[data-pause="mains"]').dataset.mains) !== mains; k++) await clic('[data-pause="mains"]');
}

/* Le match gardé, retouché : toi dans leur zone, à `D` m de leur ligne, la rondelle sur ta lame ; puis repris. */
async function placer(D = 12) {
  await pauser();
  await p.evaluate(async D => {
    const { figer, degeler, lame, LIGNE_BUT } = await import('/js/physique.js');
    const g = JSON.parse(localStorage.getItem('cap82_glace_match')), e = degeler(g.etat, () => ({}));
    const eq = e.humains[0], a = e.equipes[eq].attaque, ctl = e.controles[eq], s = e.patineurs.find(q => q.id === ctl), R = e.rondelle;
    e.mej = null; e.arret = null; e.enJeu = true;
    e.patineurs.forEach((q, i) => { if (q.surGlace && q !== s) Object.assign(q, { x: -a * (8 + (i % 5) * 2), y: (i % 2 ? 1 : -1) * (4 + (i % 3) * 2), vx: 0, vy: 0, auSol: 0 }); });
    Object.assign(s, { x: a * (LIGNE_BUT - D), y: 0, vx: 0, vy: 0, cap: a > 0 ? 0 : Math.PI, charge: 0, tenaitTir: false, tenaitPasse: false, priseT: -99, lachee: 0, auSol: 0, elanRepos: 0, harponRepos: 0 });
    const lm = lame(s);
    Object.assign(R, { x: lm.x, y: lm.y, z: 0, vx: 0, vy: 0, vz: 0, porteur: s.id, dernier: { id: s.id, equipe: eq, t: e.t }, passeDe: null, passeVers: null });
    g.etat = figer(e);
    sessionStorage.setItem('__mettre', JSON.stringify(g));
  }, D);
  await p.reload();
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await clic('[data-menu="glace"]');
  await p.waitForSelector('[data-sg="reprendre"]', { timeout: 30000 });
  await clic('[data-sg="reprendre"]');
  await p.waitForSelector('.sg-pause:not([hidden]) [data-pause="reprendre"]', { timeout: 30000 });
  await clic('.sg-pause [data-pause="reprendre"]');
  await attendre(250);
}

/* Après le geste : la pause aussitôt, et ce que la rondelle fait. */
async function lire() {
  await pauser();
  return p.evaluate(async () => {
    const { degeler, LIGNE_BUT } = await import('/js/physique.js');
    const g = JSON.parse(localStorage.getItem('cap82_glace_match')), e = degeler(g.etat, () => ({}));
    const eq = e.humains[0], a = e.equipes[eq].attaque, ctl = e.controles[eq], s = e.patineurs.find(q => q.id === ctl), R = e.rondelle, d = R.dernier || {};
    const tir = !!d.tir && d.equipe === eq && !R.porteur;
    // la hauteur à la ligne des buts : en vol droit, la gravité en l'air
    let z = null;
    if (tir && R.vx * a > 0.5 && R.x * a < LIGNE_BUT) { const t = (a * LIGNE_BUT - R.x) / R.vx; z = R.z > 0.01 || R.vz > 0 ? Math.max(0, R.z + R.vz * t - 9.81 / 2 * t * t) : 0; }
    return { tir, v: tir ? Math.hypot(R.vx, R.vy) : 0, z, rz: R.z, rvz: R.vz, passe: !!R.passeDe || !!R.passeVers, porteur: R.porteur, elan: !!s && (s.elan > 0 || s.elanRepos > 0), feinte: !!s && (s.feinte > 0), vib: window.__vib.slice(-3), t: e.t };
  });
}

const VIB_PASSE = '28', VIB_ELAN = '30';
const resultats = [];
const POIGNET_MAX = BATON.tirMax * 0.98;   // m/s : le poignet, l'élan du tireur compris, reste dessous (88 à 106 km/h) ; le frappé, dessus (121 à 127)
async function essai(nom, geste, voulu) {
  let ok = 0, faits = 0; const notes = [];
  for (let i = 0; i < ESSAIS; i++) {
    await placer();
    await p.evaluate(() => { window.__vib = []; });
    await geste();
    const r = await lire();
    for (const id of [...poses.keys()]) await lever(id);
    faits++;
    const autre = r.passe || r.vib.includes(VIB_PASSE) || r.elan || r.vib.includes(VIB_ELAN) || r.feinte;
    const bon = r.tir && !autre && r.z != null && r.z > 0.9 && (voulu === 'poignet' ? r.v <= POIGNET_MAX : r.v > POIGNET_MAX);
    if (bon) ok++;
    notes.push(`${r.tir ? 'tir' : 'pas de tir'}${r.z != null ? ` à ${r.z.toFixed(2)} m, ${(r.v * 3.6).toFixed(0)} km/h` : ` (z ${r.rz.toFixed(2)}, vz ${r.rvz.toFixed(2)})`}${autre ? ' + autre chose' : ''}`);
    dire(`${nom} ${i + 1} : ${notes.at(-1)}`);
  }
  resultats.push(`${nom} ${ok}/${faits}`);
  exiger(`${nom} : le tir part ${voulu === 'poignet' ? 'du poignet' : 'frappé'}, en haut, et rien d'autre`, faits >= 1 && ok === faits, notes.join(' ; '));
}

/* ---------- aux boutons ---------- */
await ouvrirLeMatch('boutons');
const rond = q => p.evaluate(s => { const r = document.querySelector(`[data-doigt="${s}"]`).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, q);
const tir = async ms => { const r = await rond('tir'), t0 = maintenant(); await poser(2, r.x, r.y, t0); await attendre(ms); await lever(2, t0 + ms / 1000); await attendre(60); };
await essai('Aux boutons, Tir tapé (40 ms)', () => tir(40), 'poignet');
await essai('Aux boutons, Tir tenu (700 ms)', () => tir(700), 'frappe');
if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/essai-glace-hauteur-boutons.png` });

/* ---------- à une main ---------- */
await ouvrirLeMatch('une');
// la direction de l'écran qui pointe leur filet : essayée une fois (la caméra peut tourner la glace)
let dir = null;
const lever1 = async (dx, dy, vif) => {
  const x0 = 200, y0 = 560, t0 = maintenant();
  await poser(1, x0, y0, t0);
  if (vif) { await glisser(1, x0 + dx * 0.5, y0 + dy * 0.5, t0 + 0.02); await glisser(1, x0 + dx, y0 + dy, t0 + 0.04); await lever(1, t0 + 0.05); }
  else { for (let k = 1; k <= 6; k++) { await glisser(1, x0 + dx * k / 6, y0 + dy * k / 6, t0 + k * 0.05); await attendre(50); } await attendre(160); await lever(1, maintenant()); }
  await attendre(60);
};
for (const [dx, dy] of [[0, -70], [70, 0], [0, 70], [-70, 0]]) {
  await placer(); await lever1(dx, dy, false); const r = await lire();
  dire(`à une main, la direction ${dx},${dy} : ${r.tir ? 'un tir' : r.passe ? 'une passe' : 'rien'}`);
  if (r.tir) { dir = [dx, dy]; break; }
}
exiger('à une main, une direction de l\'écran tire vers leur filet', !!dir, dir ? `${dir}` : 'aucune des quatre');
if (dir) {
  await essai('À une main, lever lent', () => lever1(dir[0], dir[1], false), 'poignet');
  await essai('À une main, coup vif', () => lever1(dir[0], dir[1], true), 'frappe');
}
if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/essai-glace-hauteur-une-main.png` });

/* ---------- à deux doigts ---------- */
await ouvrirLeMatch('deux');
if (dir) {
  const droit = async tenu => {
    const x0 = 290, y0 = 600, t0 = maintenant();
    await poser(2, x0, y0, t0);
    if (tenu) await attendre(tenu);
    const t1 = maintenant();
    await glisser(2, x0 + dir[0] * 0.3, y0 + dir[1] * 0.3, t1 + 0.02); await glisser(2, x0 + dir[0] * 0.7, y0 + dir[1] * 0.7, t1 + 0.04); await lever(2, t1 + 0.05);
    await attendre(60);
  };
  await essai('À deux doigts, glisser vers le filet', () => droit(0), 'poignet');
  await essai('À deux doigts, garder posé puis glisser', () => droit(900), 'frappe');
}
if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/essai-glace-hauteur-deux-doigts.png` });

informer('Les essais', resultats.join(' · '));
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));
await b.close();
verdict('La hauteur au doigt (Sur glace)');
