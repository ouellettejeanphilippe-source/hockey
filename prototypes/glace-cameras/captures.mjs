/*
 * LES CAPTURES DU DEVIS V39 : le vrai jeu d'aujourd'hui (son rendu, sa caméra) et le prototype sous chaque caméra, au même
 * instant d'un même match, au téléphone debout (390 × 844), à l'ordinateur (1440 × 900) et au téléphone couché (844 × 390).
 * Un serveur statique à la racine du dépôt d'abord.
 *
 *   node prototypes/glace-cameras/captures.mjs http://localhost:8000      (une minute ; les images dans captures/)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = new URL('./captures/', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
mkdirSync(DOSSIER, { recursive: true });

const VUES = {
  tel: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
  ordi: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  couche: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
};
const b = await pw.chromium.launch();
const erreurs = [];
for (const [nv, opts] of Object.entries(VUES)) {
  const ctx = await b.newContext(opts);
  const p = await ctx.newPage();
  p.on('pageerror', x => erreurs.push(`${nv}: ${x}`));
  // le vrai jeu : l'affiche de Sur glace, le match, les partants, six secondes de jeu
  await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(() => { localStorage.removeItem('cap82_glace_match'); document.querySelector('[data-menu="glace"]').click(); });
  await p.waitForSelector('.sg-accueil', { timeout: 30000 });
  await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('[data-sg="match"]').click());
  await p.waitForSelector('.sg-rideau:not([hidden]) [data-rideau]', { timeout: 30000 });
  await p.evaluate(() => document.querySelector('.sg-rideau [data-rideau]').click());
  for (const s of [2, 9]) { await p.waitForTimeout(s === 2 ? 2000 : 7000); await p.screenshot({ path: `${DOSSIER}jeu-${nv}-${s}s.png` }); }
  // le prototype, la même image du même match sous chaque caméra
  for (const cam of ['actuelle', '94', '94-loin', 'tele']) for (const t of [38, 71]) {
    await p.goto(`${BASE}/prototypes/glace-cameras/index.html?cam=${cam}&t=${t}&gel=1&nu=1&doigt=${opts.hasTouch ? 1 : 0}`);
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${DOSSIER}proto-${nv}-${cam}-${t}s.png` });
  }
  await ctx.close();
}
// LES PLANCHES : une par taille d'écran, le vrai jeu puis les quatre caméras au même instant, à lire au téléphone
// dans l'ordre (un objet mettrait la clé « 94 » en tête)
const NOMS = [['actuelle', "L'actuelle (le cadrage du jeu)"], ['94', 'La 94'], ['94-loin', 'La 94, un cran plus loin'], ['tele', 'La télé']];
const PLANCHES = { tel: { large: 300, t: [38, 71] }, ordi: { large: 560, t: [38] }, couche: { large: 520, t: [38] } };
const pp = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
for (const [nv, P] of Object.entries(PLANCHES)) for (const t of P.t) {
  const tuile = (src, mot) => `<figure><img src="${BASE}/prototypes/glace-cameras/captures/${src}" width="${P.large}"><figcaption>${mot}</figcaption></figure>`;
  await pp.setContent(`<body style="margin:0;background:#10131b;color:#e8ecf3;font:600 18px system-ui;display:flex;flex-wrap:wrap;gap:12px;padding:12px;width:max-content;max-width:${P.large * (nv === 'tel' ? 5 : 3) + 80}px">
    <style>figure{margin:0}figcaption{padding:6px 2px}img{display:block;border-radius:6px}</style>
    ${tuile(`jeu-${nv}-9s.png`, 'Le vrai jeu aujourd\'hui')}${NOMS.map(([c, m]) => tuile(`proto-${nv}-${c}-${t}s.png`, m)).join('')}</body>`);
  await pp.waitForLoadState('networkidle');
  await pp.locator('body').screenshot({ path: `${DOSSIER}planche-${nv}-${t}s.png` });
}
await b.close();
console.log(erreurs.length ? erreurs.join('\n') : 'captures faites, aucune erreur de page');
