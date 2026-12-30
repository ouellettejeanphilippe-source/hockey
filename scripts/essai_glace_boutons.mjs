/*
 * LES BOUTONS OÙ TU LES VEUX, AU VRAI DOIGT (JP, 22 déc. 2026 : « boutons deplacables et peuvent changer d'action,
 * redimensionnable » ; js/glace-boutons.js). Un Chromium en téléphone (390 × 844 puis 844 × 390), des touchers envoyés au
 * protocole de l'appareil, un vrai match aux boutons :
 *
 *   sans réglage   le losange d'origine, rien de placé ;
 *   l'écran        « Placer les boutons » s'ouvre de Commandes à la pause (et existe à l'avant-match) ; le match reste figé
 *                  (l'horloge ne bouge pas) et aucun toucher n'y fait un geste (aucune vibration) ;
 *   glisser        le rond Tir glissé au doigt va où on le lâche ; la taille monte au +, jamais sous 44 px au − ;
 *   les limites    à l'ouverture, aucun rond en faute (l'origine tient) ; lâché sur un autre rond, il s'écarte ou revient ;
 *                  poussé hors de l'écran, il reste dedans, sous la bande du haut (la pause) ; lâché sur le radar, il n'y reste
 *                  pas ; en jeu, aucun rond sur la barre du nom ;
 *   l'échange      le rond choisi prend l'action Passe, l'autre prend Tir : leurs places s'échangent, aucune ne disparaît ;
 *   en jeu         les vrais ronds sont où on les a mis ; un toucher sur le rond Tir, déplacé puis réassigné, fait son geste
 *                  (le harpon ou le tir) ;
 *   la rotation    couché, sa propre disposition (d'abord l'origine) ; placée couché, elle ne touche pas celle debout ;
 *   la mémoire     au rechargement, la disposition revient ; abîmée, l'origine revient, sans erreur.
 *
 *   node scripts/essai_glace_boutons.mjs http://localhost:8000 [dossier]     (trois minutes ; captures dans le dossier)
 *   FREIN=4 node scripts/essai_glace_boutons.mjs …                            (le processeur freiné 4×, un téléphone lent)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
if (DOSSIER) mkdirSync(DOSSIER, { recursive: true });
const b = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
await ctx.addInitScript(() => {
  window.__vib = []; navigator.vibrate = m => { window.__vib.push(m); return true; };
  // le journal des touchers sur l'écran de placement : ce qui est arrivé, si l'échange rougit
  window.__evs = [];
  for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'click', 'touchstart', 'touchend']) addEventListener(t, ev => {
    const e = ev.target && ev.target.closest ? ev.target.closest('[data-pion],[data-sgb]') : null;
    window.__evs.push(`${Math.round(ev.timeStamp)} ${t} ${e ? (e.dataset.pion || e.dataset.sgb + (e.dataset.v ? ':' + e.dataset.v : '')) : (ev.target && ev.target.className) || '?'}`);
    if (window.__evs.length > 40) window.__evs.shift();
    if (t === 'click' && e && e.dataset.sgb) window.__clics = (window.__clics || 0) + 1;
  }, true);
});
const p = await ctx.newPage();
const cdp = await ctx.newCDPSession(p);
const FREIN = Number(process.env.FREIN) || 1;
if (FREIN > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: FREIN });
const erreurs = [];
p.on('pageerror', e => erreurs.push(e.message));
const attendre = ms => p.waitForTimeout(ms);
const photo = async nom => { if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/${nom}.png` }); };

/* Les doigts, au protocole (comme essai_glace_doigt). */
const pt = (x, y) => [{ id: 1, x, y, radiusX: 6, radiusY: 6, force: 1 }];
async function toucher(x, y, ms = 60) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x, y) }); await attendre(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await attendre(120); }
// LE CLIC D'UN BOUTON ARRIVE APRÈS LE DOIGT LEVÉ (29 déc. 2026) : sur une machine lente, plus de 120 ms après, et l'essai lisait l'écran d'avant
// (« Terminé » pas encore gardé au CI, l'échange pas encore fait ici, freiné 3 fois). On attend ce clic, 3 s au plus ; jamais venu, l'essai rougit
// encore : c'est lui qui a montré que le navigateur avale parfois le toucher qui suit un glissé (js/glace-boutons.js, `touchend`)
async function appuyer(q, ms) {
  const n = await p.evaluate(() => window.__clics || 0);
  await toucher(q.x, q.y, ms);
  await p.waitForFunction(k => (window.__clics || 0) > k, n, { timeout: 3000 }).catch(() => {});
}
async function glisser(x0, y0, x1, y1) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x0, y0) });
  for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(x0 + (x1 - x0) * i / 12, y0 + (y1 - y0) * i / 12) }); await attendre(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await attendre(150);
}
const rect = sel => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }; }, sel);
const pion = a => rect(`.sgb-placeur [data-pion="${a}"]`);
const rond = a => rect(`.sg-doigt [data-doigt="${a}"]`);
const clic = sel => p.evaluate(s => document.querySelector(s).click(), sel);
const garde = () => p.evaluate(() => JSON.parse(localStorage.getItem('cap82_glace') || '{}').boutons || null);
const horloge = () => p.evaluate(() => (document.querySelector('.sg-tableau') || {}).textContent || '');
const libre = () => p.evaluate(() => { const d = document.querySelector('.sg-doigt'); return !!d && d.classList.contains('sgb-libre'); });

async function ouvrirLeMatch() {
  await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(() => {
    localStorage.removeItem('cap82_glace_match');
    localStorage.setItem('cap82_glace', JSON.stringify({ ...JSON.parse(localStorage.getItem('cap82_glace') || '{}'), periode: 300, mains: 'boutons', vibration: true, camera: '94', dejaJoue: true }));
    document.querySelector('[data-menu="glace"]').click();
  });
  await p.waitForSelector('.sg-accueil', { timeout: 30000 });
  await attendre(300);
  await clic('[data-sg="commandes"]'); await p.waitForSelector('.sg-accueil[data-pas="commandes"]');
  const avantMatch = !!(await p.$('[data-sg="placer"]')); await clic('[data-sg="recule"]'); await p.waitForSelector('.sg-accueil[data-pas="menu"]');
  for (const pas of ['clubs']) { await clic('[data-sg="clubs"]'); await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`, { timeout: 10000 }); }
  await clic('[data-sg="match"]');
  await p.waitForSelector('[data-sg="jouer-premier"], .sg-canvas', { timeout: 30000 });
  await p.evaluate(() => { const j = document.querySelector('[data-sg="jouer-premier"]'); if (j) j.click(); });
  await p.waitForSelector('.sg-rideau:not([hidden]) [data-rideau]', { timeout: 30000 });
  await clic('.sg-rideau [data-rideau]');
  await attendre(800);
  return avantMatch;
}
async function pauser() {
  for (let k = 0; k < 20 && !(await p.$('.sg-pause:not([hidden])')); k++) {
    await p.evaluate(() => { const r = document.querySelector('.sg-rideau:not([hidden]) [data-rideau]'); if (r) r.click(); });
    await clic('.sg-haut [data-sg="pause"]'); await attendre(300);
  }
}
async function ouvrirLePlaceur() {
  await pauser();
  if (!(await p.$('[data-pause="placer"]'))) return false;
  await clic('[data-pause="placer"]');
  await p.waitForSelector('.sgb-placeur', { timeout: 5000 });
  await attendre(200);
  return true;
}
const croise = (a, c) => a.x0 < c.x1 && c.x0 < a.x1 && a.y0 < c.y1 && c.y0 < a.y1;
const rondsCroises = async () => {
  const q = await Promise.all(['passe', 'tir', 'echec', 'changer', 'manche'].map(pion));
  for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) if (Math.hypot(q[i].x - q[j].x, q[i].y - q[j].y) < (q[i].w + q[j].w) / 2) return true;
  return false;
};

/* ---------- debout ---------- */
const avantMatch = await ouvrirLeMatch();
exiger('sans réglage, le losange d\'origine : rien de placé', !(await libre()) && !(await garde() || {}).debout);
const tirOrigine = await rond('tir'), passeOrigine = await rond('passe');
const ouvert = await ouvrirLePlaceur();
exiger('« Placer les boutons » s\'ouvre de Commandes, à la pause, et existe à l\'avant-match', ouvert && avantMatch, `pause ${ouvert}, avant-match ${avantMatch}`);
if (!ouvert) { exiger('aucune erreur de page', !erreurs.length, erreurs.join(' | ')); await b.close(); verdict('Les boutons où tu les veux (Sur glace, au doigt)'); process.exit(); }
const h0 = await horloge(), v0 = await p.evaluate(() => window.__vib.length);
exiger('à l\'ouverture, aucun rond en faute : l\'origine tient dans ses limites', !(await p.$('.sgb-placeur .sgb-faute')));
const W = 390, H = 844;

// glisser
const t0 = await pion('tir');
await glisser(t0.x, t0.y, 0.72 * W, 0.62 * H);
const t1 = await pion('tir');
exiger('glisser : le rond Tir va où le doigt le lâche', Math.hypot(t1.x - 0.72 * W, t1.y - 0.62 * H) < 6, `(${Math.round(t1.x)}, ${Math.round(t1.y)}) pour (${Math.round(0.72 * W)}, ${Math.round(0.62 * H)})`);
// la taille
await toucher(t1.x, t1.y);
const choisi = await p.evaluate(() => !!document.querySelector('[data-pion="tir"].sgb-choisi'));
for (let i = 0; i < 3; i++) { const plus = await rect('[data-sgb="plus"]'); await appuyer(plus); }
const t2 = await pion('tir');
exiger('toucher choisit le rond ; « + » le grandit (trois fois 4 px)', choisi && Math.round(t2.w) === Math.round(t1.w) + 12, `${Math.round(t1.w)} → ${Math.round(t2.w)} px`);
await photo('debout-placer');
// les limites : jamais sous 44 px
for (let i = 0; i < 30; i++) { const m = await rect('[data-sgb="moins"]'); if (await p.evaluate(() => document.querySelector('[data-sgb="moins"]').disabled)) break; await appuyer(m, 30); }
const t3 = await pion('tir');
exiger('« − » s\'arrête à 44 px', Math.round(t3.w) === 44, `${Math.round(t3.w)} px`);
for (let i = 0; i < 4; i++) { const plus = await rect('[data-sgb="plus"]'); await appuyer(plus, 30); }
// lâché sur un autre rond : il s'écarte ou revient
const e0 = await pion('echec'), t4 = await pion('tir');
await glisser(e0.x, e0.y, t4.x, t4.y);
const e1 = await pion('echec');
exiger('lâché sur un autre rond, il s\'écarte ou revient : aucun chevauchement', !(await rondsCroises()), `Échec à (${Math.round(e1.x)}, ${Math.round(e1.y)})`);
// poussé hors de l'écran, et vers la pause
const c0 = await pion('changer');
await glisser(c0.x, c0.y, W + 60, H + 60);
const c1 = await pion('changer'), pa = await rect('.sg-haut [data-sg="pause"]');
await glisser(c1.x, c1.y, pa ? pa.x : 40, pa ? pa.y : 40);
const c2 = await pion('changer');
const dedans = q => q.x0 >= 0 && q.y0 >= 0 && q.x1 <= W && q.y1 <= H;
exiger('poussé hors de l\'écran ou sur la pause, il reste dedans et hors de la bande du haut', dedans(c1) && dedans(c2) && (!pa || !croise(c2, pa)) && c2.y0 > (pa ? pa.y1 : 0), `(${Math.round(c1.x)}, ${Math.round(c1.y)}) puis (${Math.round(c2.x)}, ${Math.round(c2.y)})`);
// lâché sur le radar (en haut à droite, sous le plein écran), il n'y reste pas
const ra0 = await pion('echec');
await glisser(ra0.x, ra0.y, W - 40, 130);
const ra1 = await pion('echec');
exiger('lâché sur le radar, il n\'y reste pas', !(ra1.x1 > W - 145 && ra1.y0 < 199), `(${Math.round(ra1.x)}, ${Math.round(ra1.y)})`);
// lâché sur la barre du nom (en bas à gauche), il n'y reste pas
const ba0 = await pion('changer');
await glisser(ba0.x, ba0.y, 70, H - 20);
const ba1 = await pion('changer');
exiger('lâché sur la barre du nom, il n\'y reste pas', !(ba1.x0 < 208 && ba1.y1 > H - 52), `(${Math.round(ba1.x)}, ${Math.round(ba1.y)})`);
// l'échange : le rond choisi (Tir) prend Passe
const avantEch = { tir: await pion('tir'), passe: await pion('passe') };
const ch = await p.evaluate(() => !!document.querySelector('[data-pion="tir"].sgb-choisi'));
if (!ch) { const t = await pion('tir'); await toucher(t.x, t.y); }
const bp = await rect('[data-sgb="action"][data-v="passe"]'); await appuyer(bp);
const apresEch = { tir: await pion('tir'), passe: await pion('passe') };
const apresTap = await p.evaluate(() => { const c = document.querySelector('.sgb-choisi'); const b = document.querySelector('[data-sgb="action"][aria-pressed="true"]'); return `choisi ${c && c.dataset.pion}, action ${b && b.dataset.v} ; ${window.__evs.slice(-10).join(' · ')}`; });
informer('le toucher sur « Passe »', `${FREIN > 1 ? `processeur freiné ${FREIN}× ; ` : ''}le journal des touchers, lu après : il dit ce qui était choisi et où le doigt est tombé`);
informer('après le toucher', apresTap);
exiger('l\'échange : le rond choisi prend Passe, l\'autre prend Tir (leurs places et leurs tailles)', Math.hypot(apresEch.passe.x - avantEch.tir.x, apresEch.passe.y - avantEch.tir.y) < 2 && Math.hypot(apresEch.tir.x - avantEch.passe.x, apresEch.tir.y - avantEch.passe.y) < 2 && Math.round(apresEch.passe.w) === Math.round(avantEch.tir.w));
// rien du jeu n'a bougé
exiger('le match reste figé et aucun toucher n\'y fait un geste', (await horloge()) === h0 && (await p.evaluate(() => window.__vib.length)) === v0, `horloge « ${h0} » → « ${await horloge()} »`);
const fini = await rect('[data-sgb="fini"]'); await appuyer(fini);
const D = await garde();
exiger('« Terminé » garde la disposition debout, la pause revient', !!(D && D.debout && D.debout.passe) && !!(await p.$('.sg-pause:not([hidden])')));
// en jeu
await clic('.sg-pause [data-pause="reprendre"]'); await attendre(500);
const rp = await rond('passe'), rt = await rond('tir');
exiger('en jeu, les vrais ronds sont où on les a mis', (await libre()) && Math.hypot(rp.x - apresEch.passe.x, rp.y - apresEch.passe.y) < 2 && Math.hypot(rt.x - apresEch.tir.x, rt.y - apresEch.tir.y) < 2, `Passe (${Math.round(rp.x)}, ${Math.round(rp.y)}), Tir (${Math.round(rt.x)}, ${Math.round(rt.y)}) ; d'origine Tir (${Math.round(tirOrigine.x)}, ${Math.round(tirOrigine.y)}), Passe (${Math.round(passeOrigine.x)}, ${Math.round(passeOrigine.y)})`);
await photo('debout-jeu');

// le rond Tir, déplacé puis réassigné, fait son geste : le harpon sans la rondelle, le tir avec
async function lire() {
  await pauser();
  return p.evaluate(async () => {
    const { degeler } = await import('/js/physique.js');
    const e = degeler(JSON.parse(localStorage.getItem('cap82_glace_match')).etat), eq = e.humains[0], ctl = e.controles[eq], moi = e.patineurs.find(s => s.id === ctl);
    return { jeu: e.enJeu && !e.arret && !e.mej, porte: e.rondelle.porteur === ctl, tirs: e.patineurs.filter(q => q.equipe === eq).reduce((n, q) => n + q.stats.tirs, 0), harpon: moi ? moi.harponRepos : 0, libre: !!moi && moi.harponRepos <= 0 && moi.auSol <= 0 };
  });
}
let fait = null;
for (let k = 0; k < 40 && !fait; k++) {
  const s = await lire();
  await clic('.sg-pause [data-pause="reprendre"]'); await attendre(80);
  if (!s.jeu || !s.libre) { await attendre(400); continue; }
  const r = await rond('tir');
  await toucher(r.x, r.y, s.porte ? 400 : 60);
  await attendre(150);
  const a = await lire(); await clic('.sg-pause [data-pause="reprendre"]');
  if (a.tirs > s.tirs) fait = 'le tir'; else if (a.harpon > s.harpon + 0.001) fait = 'le harpon'; else if (s.porte && !a.porte) fait = 'la rondelle partie';
  await attendre(300);
}
exiger('un toucher sur le rond Tir déplacé puis réassigné fait son geste', !!fait, fait || 'rien en 40 essais');
// la barre du nom (en bas à gauche) : attendue pleine, au plus 6 s de jeu
let nomBas = null;
for (let k = 0; k < 30 && !(nomBas && nomBas.w); k++) { await p.evaluate(() => { const r = document.querySelector('.sg-pause [data-pause="reprendre"]'); if (r && r.offsetParent) r.click(); }); await attendre(200); nomBas = await rect('.sg-porteur'); }
const surLeNom = nomBas && nomBas.w ? (await Promise.all(['passe', 'tir', 'echec', 'changer'].map(rond))).filter(q => croise(q, nomBas)).length : 0;
exiger('en jeu, aucun rond sur la barre du nom', !!(nomBas && nomBas.w) && !surLeNom, nomBas && nomBas.w ? `${surLeNom} ronds sur « ${await p.evaluate(() => document.querySelector('.sg-porteur').textContent)} »` : 'la barre restée vide');

/* ---------- couché ---------- */
await p.setViewportSize({ width: 844, height: 390 }); await attendre(800);
exiger('couché : sa propre disposition, l\'origine tant qu\'elle n\'est pas placée', !(await libre()));
await ouvrirLePlaceur();
const k0 = await pion('changer');
await glisser(k0.x, k0.y, 0.62 * 844, 0.55 * 390);
await photo('couche-placer');
const fk = await rect('[data-sgb="fini"]'); await appuyer(fk);
await clic('.sg-pause [data-pause="reprendre"]'); await attendre(500);
const D2 = await garde();
exiger('placée couché, elle est gardée à part ; celle debout ne bouge pas', !!(D2 && D2.couche) && JSON.stringify(D2.debout) === JSON.stringify(D.debout) && (await libre()));
await photo('couche-jeu');
await p.setViewportSize({ width: 390, height: 844 }); await attendre(800);
const rp2 = await rond('passe');
exiger('debout de nouveau : la disposition debout revient', Math.hypot(rp2.x - rp.x, rp2.y - rp.y) < 2, `Passe (${Math.round(rp2.x)}, ${Math.round(rp2.y)})`);

/* ---------- la mémoire ---------- */
await ouvrirLeMatch();
const rp3 = await rond('passe');
exiger('au rechargement, la disposition revient', (await libre()) && Math.hypot(rp3.x - rp.x, rp3.y - rp.y) < 2);
await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('cap82_glace')); c.boutons.debout = { passe: { x: 7, y: 'z' } }; localStorage.setItem('cap82_glace', JSON.stringify(c)); });
await ouvrirLeMatch();
const ro = await rond('tir');
exiger('une disposition abîmée : l\'origine revient', !(await libre()) && Math.hypot(ro.x - tirOrigine.x, ro.y - tirOrigine.y) < 2);
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));
informer('ce qui n\'est pas joué', 'la manette et le clavier ne changent pas (rien ne les touche dans ce module)');
await b.close();
verdict('Les boutons où tu les veux (Sur glace, au doigt)');
