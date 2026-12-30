/*
 * CE QUI EST FAUX À L'ÉCRAN DE SUR GLACE, AU TÉLÉPHONE (la revue du 21 déc. 2026, cinq matchs au doigt). Un vrai Chromium en
 * téléphone debout (390 × 844, au doigt), Vancouver 2007-08 (Daniel et Henrik Sedin) contre Anaheim 2007-08 (Rob et Scott
 * Niedermayer) :
 *
 *   8. la pause parle au doigt : aucune touche du clavier ni de la manette (« (V) », « Y (« Trio ») », Espace, LB…) ;
 *   9. deux noms pareils se distinguent : dans chaque onglet de la pause, aucun nom écrit deux fois pour deux joueurs ;
 *  10. le bâton est au pixel, comme le dessin : aucun trait vectoriel (le `stroke` noir arrondi), des pixels du manche.
 *
 *   node scripts/essai_glace_feuille.mjs http://localhost:8000 [dossier]     (une minute ; Playwright ; `CHROMIUM` : un autre)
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
// ce qu'un téléphone n'a pas : les touches du clavier et les boutons de la manette, nommés
// (les lettres A, B, X, Y seules : un bouton de la manette ; le reste du texte n'en écrit jamais une seule)
const TOUCHES = /\((?:V|F|E|Y)\)|(?<![\p{L}\d'’.-])[ABXY](?![\p{L}\d'’.-])|\bEspace\b|\bMaj\b|\bCtrl\b|\bWASD\b|\bfl[èe]ches\b|\b[LR][BT]\b|\bStart\b|\bÉchap\b/u;

const b = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
await ctx.addInitScript(() => {
  // le bâton : un trait vectoriel (le `stroke` arrondi, de la couleur du contour) ou des pixels du manche (`fillRect`)
  globalThis.__baton = { traits: 0, pixels: 0 };
  const P = CanvasRenderingContext2D.prototype, st = P.stroke, fr = P.fillRect;
  P.stroke = function (...r) { if (this.lineCap === 'round' && String(this.strokeStyle).toLowerCase() === '#101014') globalThis.__baton.traits++; return st.apply(this, r); };
  // sur la glace même (les planches des poses peignent ce manche sur leurs propres canevas)
  P.fillRect = function (...r) { if (String(this.fillStyle).toLowerCase() === '#e99a56' && this.canvas.classList && this.canvas.classList.contains('sg-canvas')) globalThis.__baton.pixels++; return fr.apply(this, r); };
});
const p = await ctx.newPage();
const erreurs = [];
p.on('pageerror', e => erreurs.push(String(e)));
await p.goto(BASE);
await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
await p.evaluate(() => {
  localStorage.removeItem('cap82_glace_match');
  localStorage.setItem('cap82_glace', JSON.stringify({ ...JSON.parse(localStorage.getItem('cap82_glace') || '{}'), lisse: false, lisseDOffice: true, nouveauDOffice: true, camera: '94', versLeHaut: false, periode: 120, deuxMinutes: true, mains: 'boutons',
    A: { saison: '2007-08', club: 'VAN' }, B: { saison: '2007-08', club: 'ANA' } }));
  document.querySelector('[data-menu="glace"]').click();
});
await p.waitForSelector('.sg-accueil', { timeout: 30000 });
await p.waitForTimeout(300);
for (const pas of ['clubs']) { await p.evaluate(() => document.querySelector('[data-sg="clubs"]').click()); await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`, { timeout: 10000 }); }
await p.evaluate(() => document.querySelector('[data-sg="match"]').click());
// au tout premier match d'un profil neuf, « Ton premier match » offre d'abord les leçons (js/sur-glace.js `pasDuPremier`) : on joue
await p.waitForSelector('[data-sg="jouer-premier"], .sg-canvas', { timeout: 30000 });
await p.evaluate(() => { const j = document.querySelector('[data-sg="jouer-premier"]'); if (j) j.click(); });
await p.waitForSelector('.sg-canvas', { timeout: 30000 });
// les partants, puis quelques secondes de jeu : les patineurs se dessinent avec leur bâton
for (let i = 0; i < 16; i++) { await p.waitForTimeout(500); await p.evaluate(() => { const r = document.querySelector('.sg-rideau:not([hidden]) [data-rideau]'); if (r) r.click(); }); }
await p.evaluate(() => { globalThis.__baton = { traits: 0, pixels: 0 }; });
await p.waitForTimeout(3000);
// un but ou un sifflet dans ces 3 s : ceux qui fêtent ou attendent ont le bâton dans leur planche, pas tracé ; on regarde jusqu'à
// ce que quelqu'un patine (24 déc. 2026 : 0 pixel au CI, 5 700 à 7 800 ailleurs)
await p.waitForFunction(() => globalThis.__baton.pixels > 0, null, { timeout: 30000 }).catch(() => {});
const baton = await p.evaluate(() => globalThis.__baton);
if (DOSSIER) {
  await p.screenshot({ path: `${DOSSIER}/baton-ecran.png` });
  await p.screenshot({ path: `${DOSSIER}/baton-centre.png`, clip: { x: 95, y: 280, width: 200, height: 200 } });
}

// L'HORLOGE (JP, 27 déc. 2026 : *toujours avoir le temps en 20 minutes accélère*) : un match de 2 min par période se lit sur 20:00
const heure = await p.evaluate(() => document.querySelector('.sg-tableau .pt-temps').textContent);
exiger('l\'horloge compte des périodes de vingt minutes, en accéléré', /^1\d:\d\d$/.test(heure), heure);

// la pause : chaque onglet, son texte et ses noms ; « Ce que la glace fait » ouvert
await p.evaluate(() => document.querySelector('[data-sg="pause"]').click());
await p.waitForSelector('.sg-pause:not([hidden])', { timeout: 10000 });
const onglets = await p.evaluate(() => [...document.querySelectorAll('.sg-pause [data-onglet]')].map(o => o.dataset.onglet));
const lus = [];
for (const o of onglets) {
  await p.evaluate(k => document.querySelector(`.sg-pause [data-onglet="${k}"]`).click(), o);
  await p.waitForTimeout(150);
  await p.evaluate(() => { const r = document.querySelector('.sg-pause [data-pause="regles"]'); if (r && r.getAttribute('aria-expanded') === 'false') r.click(); });
  await p.waitForTimeout(100);
  lus.push(await p.evaluate(k => {
    const F = document.querySelector(`.sg-pause #mt-p-${k}`) || document.querySelector('.sg-pause .sg-feuille');
    // les noms d'une liste de joueurs : le premier gras de chaque joueur (une ligne de tableau, un joueur d'un trio)
    const noms = [...F.querySelectorAll('.sg-trio-j b, tbody tr td:first-child, .sg-j-nom')].map(n => n.textContent.trim()).filter(Boolean);
    // le texte, sans les en-têtes de colonnes (B, A, T : buts, aides, tirs)
    const sans = F.cloneNode(true); sans.querySelectorAll('th').forEach(t => t.remove());
    return { k, texte: sans.textContent, noms };
  }, o));
  if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/pause-${o}.png` });
}
await ctx.close();
await b.close();

for (const { k, texte } of lus) {
  const m = texte.replace(/\s+/g, ' ').match(new RegExp(`.{0,40}(?:${TOUCHES.source}).{0,20}`, 'u'));
  exiger(`8. la pause (« ${k} ») parle au doigt`, !m, m ? `« ${m[0].replace(/\s+/g, ' ')} »` : '');
}
const tous = lus.flatMap(l => l.noms);
informer('9. les noms lus', `${tous.length} ; ${[...new Set(tous)].filter(n => /Sedin|Niedermayer/.test(n)).join(', ') || 'aucun Sedin ni Niedermayer'}`);
exiger('9. les homonymes sont dans la pause (Sedin, Niedermayer)', tous.some(n => /Sedin/.test(n)) && tous.some(n => /Niedermayer/.test(n)), '');
for (const { k, noms } of lus) {
  // les deux frères dans l'onglet (deux mentions au moins) : deux écritures, pas une
  const pareils = ['Sedin', 'Niedermayer'].filter(f => noms.filter(n => n.includes(f)).length >= 2 && new Set(noms.filter(n => n.includes(f))).size < 2);
  if (noms.some(n => /Sedin|Niedermayer/.test(n))) exiger(`9. la pause (« ${k} ») : deux homonymes ne s'écrivent pas pareil`, !pareils.length, pareils.map(f => `« ${noms.find(n => n.includes(f))} » pour les deux`).join(', '));
}
informer('10. le bâton, en 3 s de jeu ou plus', `${baton.traits} traits vectoriels, ${baton.pixels} pixels du manche`);
exiger('10. le bâton n\'est jamais un trait vectoriel', !baton.traits, `${baton.traits} traits`);
exiger('10. le bâton est fait des pixels du dessin', baton.pixels > 0, `${baton.pixels} pixels`);
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));
verdict('Ce qui est faux à l\'écran (Sur glace, au doigt)');
