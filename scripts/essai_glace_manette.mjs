/*
 * SUR GLACE À LA MANETTE (JP, 29 déc. 2026 : *meilleur contrôle manette*). Un vrai Chromium, une manette simulée
 * (`navigator.getGamepads`, avec ses événements de branchement), un appareil fantôme rangé devant elle, comme Android en garde :
 *
 *   les menus    le A qui ouvre Sur glace n'appuie pas deux fois ; une direction tenue se répète ; le B qui en sort ne sort que d'un cran
 *   le match     la manette fantôme ne prend pas la place de la vraie ; reprendre avec A ne fait ni passe ni changement ;
 *                débranchée, le match se met en pause ; un petit coup de bâton patine doucement, un bâton usé au repos ne patine pas
 *   le bâton droit   vers le filet, le poignet ; reculé puis poussé, le frappé ; de côté, la rondelle suit, d'un coup sec la feinte ;
 *                    sans la rondelle, la mise en échec ; avec RB, il pointe le poke check
 *
 *   node scripts/essai_glace_manette.mjs http://localhost:8000      (une minute ; Playwright ; `CAPTURES` : un dossier)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { exiger, informer, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8000';
const A = 0, B = 1, RB = 5, RT = 7, START = 9, BAS = 13, DROITE = 15;

const b = await pw.chromium.launch();
async function ouvrir(options) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...options });
  // l'état du match, tendu au juge : une ligne ajoutée au module servi, le jeu publié n'en sait rien
  await ctx.route('**/js/sur-glace.js*', async route => { const r = await route.fetch(); await route.fulfill({ response: r, body: `${await r.text()}\nglobalThis.__sg = () => etat; globalThis.__pause = () => pause;` }); });
  await ctx.addInitScript(() => {
    const pad = (index, id) => ({ index, id, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), vibrationActuator: null });
    window.__pads = [pad(0, 'fantome'), pad(1, 'Xbox Wireless Controller (STANDARD GAMEPAD)')];
    navigator.getGamepads = () => window.__pads.map(p => (p && p.connected ? p : null));
    window.__pad = (boutons, axes) => { const p = window.__pads[1]; p.buttons.forEach((q, i) => { q.pressed = q.touched = boutons.includes(i); q.value = q.pressed ? 1 : 0; }); if (axes) p.axes = axes; };
    window.__brancher = oui => { window.__pads[1].connected = oui; const e = new Event(oui ? 'gamepadconnected' : 'gamepaddisconnected'); e.gamepad = window.__pads[1]; window.dispatchEvent(e); };
  });
  const p = await ctx.newPage();
  p.on('pageerror', e => erreurs.push(String(e)));
  await p.goto(BASE);
  await p.evaluate(() => { localStorage.setItem('cap82_glace', JSON.stringify({ periode: 300, encadres: false })); });
  await p.reload();
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(() => { document.querySelector('[data-menu="glace"]').focus(); window.__brancher(true); });   // au titre, le jeu pas encore chargé
  return p;
}
const erreurs = [];
let p = await ouvrir({ viewport: { width: 1280, height: 720 } });
const dormir = ms => p.waitForTimeout(ms);
const pad = (boutons = [], axes = [0, 0, 0, 0]) => p.evaluate(([x, y]) => window.__pad(x, y), [boutons, axes]);
const presser = async (i, ms = 80) => { await pad([i]); await dormir(ms); await pad(); await dormir(120); };
const clic = s => p.evaluate(x => document.querySelector(x).click(), s);
const voir = async nom => { if (process.env.CAPTURES) await p.screenshot({ path: `${process.env.CAPTURES}/${nom}.png` }); };

/* ---------- les menus ---------- */
await dormir(2500);   // le jeu se charge
await pad([A]);                                               // tenu pendant que l'avant-match s'ouvre
await p.waitForSelector('.sg-accueil', { timeout: 30000 }); await dormir(700);
const focus = () => p.evaluate(() => document.activeElement?.dataset?.focus || document.activeElement?.tagName);
const pasVu = () => p.evaluate(() => document.querySelector('.sg-accueil')?.dataset.pas || null);
exiger('le A qui ouvre Sur glace, encore tenu, ne choisit rien au menu', (await pasVu()) === 'menu', await pasVu());
await pad(); await dormir(100);
await p.evaluate(() => { window.__vus = new Set(); document.addEventListener('focusin', e => window.__vus.add(e.target.dataset.focus)); });
await presser(BAS);
await p.evaluate(() => window.__vus.clear());
await pad([BAS]); await dormir(1100); await pad(); await dormir(80);
const vus = await p.evaluate(() => [...window.__vus]);
exiger('une direction tenue continue d\'avancer dans le menu', vus.length >= 2, vus.join(', ') || 'rien');
await voir('menu');
await pad([B]); await dormir(900); await pad(); await dormir(300);
exiger('le B tenu sort de Sur glace, d\'un cran seulement', await p.evaluate(() => !document.querySelector('.sg-accueil') && !!document.querySelector('#menuDepart')?.firstElementChild), await focus());

/* ---------- le match ---------- */
async function auMatch() {
  await clic('[data-menu="glace"]'); await p.waitForSelector('.sg-accueil', { timeout: 30000 }); await dormir(500);
  for (let i = 0; i < 8 && !(await p.evaluate(() => !!globalThis.__sg?.())); i++) { if (await p.$('[data-sg="jouer-premier"]')) await clic('[data-sg="jouer-premier"]'); else await clic((await p.$('.sg-bas-menu .go')) ? '.sg-bas-menu .go' : '[data-sg="clubs"]'); await dormir(900); }
  await p.waitForSelector('.sg-rideau:not([hidden]) [data-rideau]', { timeout: 30000 });
  await clic('.sg-rideau [data-rideau]'); await dormir(500);
}
await auMatch();
/*
 * LA SCÈNE : le jeu en marche, ton joueur seul à 16 m de leur filet, les autres loin ; la rondelle sur sa lame, ou au centre, libre.
 * Posée au même endroit chaque fois : rien ici ne dépend du tirage.
 */
// (tirées de 3 m passé le centre : à 14 m, le tir entrait avant la scène d'après, et la reprise du but arrêtait le jeu)
const scene = (avec, x = 14) => p.evaluate(async ([avecElle, ou]) => {
  const { lame } = await import('/js/physique.js'), e = globalThis.__sg(), eq = e.humains[0], a = e.equipes[eq].attaque, R = e.rondelle;
  Object.assign(e, { arret: null, mej: null, enJeu: true });
  const moi = e.patineurs.find(s => s.id === e.controles[eq]) || e.patineurs.find(s => s.equipe === eq && s.surGlace);
  e.controles[eq] = moi.id;
  let i = 0;
  for (const s of e.patineurs.filter(q => q.surGlace)) { i++; Object.assign(s, { x: -a * (12 + i), y: (i % 2 ? 1 : -1) * 9, vx: 0, vy: 0, auSol: 0, elan: 0, elanRepos: 0, harpon: 0, harponRepos: 0, feinteRepos: 0, feinte: 0, fige: 0, charge: 0, lachee: 0 }); }
  Object.assign(moi, { x: a * ou, y: 0, cap: a > 0 ? 0 : Math.PI, vx: 0, vy: 0, souffle: 100 });
  const l = lame(moi);
  Object.assign(R, { porteur: avecElle ? moi.id : null, passeDe: null, passeVers: null, x: avecElle ? l.x : -a * 20, y: avecElle ? l.y : 0, z: 0, vx: 0, vy: 0, vz: 0 });
  globalThis.__moi = moi.id; globalThis.__t0 = e.t; globalThis.__tirs0 = moi.stats.tirs;
  return { t: e.t };
}, [avec, x]).then(() => dormir(60));   // le bâton était déjà au centre quand la rondelle est arrivée
const lire = () => p.evaluate(() => {
  const e = globalThis.__sg(), s = e.patineurs.find(q => q.id === globalThis.__moi), R = e.rondelle;
  return { t: e.t, ctl: e.controles[e.humains[0]] === s.id, porte: R.porteur === s.id, charge: s.charge, elan: s.elan, elanRepos: s.elanRepos, feinteT: s.feinteT ?? -1, lat: s.lat, v: Math.hypot(s.vx, s.vy), rv: Math.hypot(R.vx, R.vy), x: s.x, garde: !!s.garde, harponT: s.harponT ?? -1, passeDe: R.passeDe, pause: globalThis.__pause(), demandes: (e.changesDemandes || {})[e.humains[0]] || 0 };
});
// où est le filet à l'écran : la télé met la glace en long, l'attaque à droite ou à gauche
const vers = await p.evaluate(async () => { const e = globalThis.__sg(); return e.equipes[e.humains[0]].attaque; });
const cam = await (async () => {   // le bâton gauche poussé à droite : où va le joueur ? la vue le dit, l'essai ne la suppose pas
  await scene(false); const d = await p.evaluate(() => { const s = globalThis.__sg().patineurs.find(q => q.id === globalThis.__moi); return [s.x, s.y]; });
  await pad([], [1, 0, 0, 0]); await dormir(500); await pad();
  return p.evaluate(([x, y, a]) => { const s = globalThis.__sg().patineurs.find(q => q.id === globalThis.__moi); const dx = s.x - x, dy = s.y - y; return Math.abs(dx) > Math.abs(dy) ? { vraie: Math.abs(dx) > 0.5, filet: [Math.sign(dx) * a, 0] } : { vraie: Math.abs(dy) > 0.5, filet: [0, 0] }; }, [...d, vers]);
})();
exiger('la vraie manette patine, même rangée derrière un appareil fantôme', cam.vraie);
const F = cam.filet[0] ? cam.filet : [0, -1], baton = (u, t = 0) => [0, 0, F[0] * u - F[1] * t, F[1] * u + F[0] * t];

/* Le bâton gauche : au repos usé, un petit coup, à fond. */
const allure = async m => { await scene(false, 0); await pad([], [F[0] * m, F[1] * m, 0, 0]); await dormir(900); const s = await lire(); await pad(); return s.v; };
const v14 = await allure(0.14), v30 = await allure(0.3), v100 = await allure(0.95);
exiger('un bâton usé qui repose à 0,14 ne patine pas', v14 < 0.3, `${v14.toFixed(1)} m/s`);
exiger('un petit coup (0,3) patine doucement, à fond il file', v30 > 0.3 && v30 < v100 * 0.45, `${v30.toFixed(1)} contre ${v100.toFixed(1)} m/s`);

/* Reprendre avec A, la rondelle sur la lame. */
await scene(true); await presser(START); await dormir(200);
exiger('Start ouvre la pause', (await lire()).pause);
await p.evaluate(() => document.querySelector('.sg-pause [data-pause="reprendre"]').focus());
await pad([A]); await dormir(350);
let s = await lire();
exiger('reprendre avec A, encore tenu, ne passe pas la rondelle', !s.pause && s.porte && !s.passeDe, JSON.stringify(s));
await pad(); await dormir(100);
await scene(true); await presser(A, 40); await dormir(150); s = await lire();
exiger('relâché puis pressé, A passe', !s.porte || !s.ctl || !!s.passeDe);

await scene(true); await presser(RT, 60); s = await lire();
exiger('RT passe', !s.porte || !s.ctl || !!s.passeDe);
await scene(true); await presser(RB, 60); s = await lire();
exiger('RB, la rondelle sur la lame, ne tire ni ne passe', s.porte && s.ctl);

/* ---------- le bâton droit ---------- */
await scene(true, 3); await pad([], baton(1)); await dormir(200); s = await lire();
exiger('poussé vers le filet : le poignet part', !s.porte && s.rv > 12, `rondelle à ${s.rv.toFixed(0)} m/s`);
const poignet = s.rv; await pad(); await dormir(100);
await scene(true, 3); await pad([], baton(-1)); await dormir(700); s = await lire();
exiger('reculé : le frappé s\'arme', s.porte && s.charge > 0.2, `charge ${s.charge.toFixed(2)}`);
await voir('arme');
await pad([], baton(1)); await dormir(120); s = await lire();
exiger('… puis poussé : il part, plus fort que le poignet', !s.porte && s.rv > poignet * 1.1, `${s.rv.toFixed(0)} contre ${poignet.toFixed(0)} m/s`);
await pad(); await dormir(100);
await scene(true); await pad([], baton(0, 0.9)); await dormir(260); s = await lire();
exiger('de côté, d\'un coup sec : la feinte', s.feinteT > await p.evaluate(() => globalThis.__t0), `feinteT ${s.feinteT.toFixed(1)}`);
await pad(); await dormir(100);
await scene(true);
for (const k of [0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85]) { await pad([], baton(0, k)); await dormir(60); }
const g1 = await lire();
for (const k of [0.6, 0.3, 0, -0.3, -0.5, -0.7, -0.85]) { await pad([], baton(0, k)); await dormir(60); }
const g2 = await lire();
exiger('de côté, doucement : la rondelle suit le bâton, sans feinte ni tir', g1.porte && g2.porte && g1.lat * g2.lat < 0 && g2.feinteT < await p.evaluate(() => globalThis.__t0), `lame à ${g1.lat.toFixed(2)} puis ${g2.lat.toFixed(2)} m`);
await pad(); await dormir(100);
await scene(false); await pad([], baton(1)); await dormir(120); s = await lire();
exiger('sans la rondelle : l\'élan de la mise en échec', s.elan > 0 || s.elanRepos > 0);
await pad(); await dormir(100);
await scene(false); await pad([RB]); await dormir(300);
const g0 = await lire(); await pad([RB], baton(0, 1)); await dormir(300); const gA = await lire(); await scene(false); await pad([RB], baton(0, -1));   // reposée : un coéquipier qui prend la rondelle fait rentrer le bâton
  await dormir(350); const gB = await lire();
exiger('RB tenu, le bâton droit pointe le poke check sans charger', g0.garde && gA.garde && gB.garde && gA.elan <= 0 && Math.abs(gA.lat - gB.lat) > 1, `lame à ${gA.lat.toFixed(1)} puis ${gB.lat.toFixed(1)} m`);
await pad(); await dormir(100);

/* ---------- débranchée ---------- */
await scene(true); await pad([], [F[0], F[1], 0, 0]); await dormir(150); await pad();
await p.evaluate(() => window.__brancher(false)); await dormir(200);
exiger('la manette débranchée en plein jeu : la pause', (await lire()).pause);
await clic('.sg-pause [data-onglet="commandes"]'); await dormir(100); await voir('pause');
await p.evaluate(() => window.__brancher(true)); await presser(START); await dormir(200);
exiger('rebranchée, Start reprend', !(await lire()).pause);

/* ---------- le téléphone avec une manette ---------- */
if (!process.env.SEUL_BUREAU) {
  await p.context().close();
  p = await ouvrir({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await p.evaluate(() => localStorage.setItem('cap82_glace', JSON.stringify({ ...JSON.parse(localStorage.getItem('cap82_glace')), mains: 'boutons' })));
  await auMatch(); await scene(true);
  const ronds = () => p.evaluate(() => { const d = document.querySelector('.sg-doigt'); return !!d && !d.hidden && getComputedStyle(d).display !== 'none' && getComputedStyle(d).visibility !== 'hidden'; });
  exiger('au téléphone, les boutons du doigt sont là tant que la manette ne joue pas', await ronds());
  await pad([], [0.6, 0, 0, 0]); await dormir(300); await pad(); await dormir(100);
  exiger('… et laissent la glace à la manette dès qu\'elle joue', !(await ronds()));
  await voir('telephone');
  await p.touchscreen.tap(200, 250); await dormir(200);
  exiger('… et reviennent au premier toucher', await ronds());
}
informer('les erreurs de la page', erreurs.join(' · ') || 'aucune');
exiger('aucune erreur', !erreurs.length);
await b.close();
verdict('essai_glace_manette');
