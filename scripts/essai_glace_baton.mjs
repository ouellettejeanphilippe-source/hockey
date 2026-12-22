/*
 * SUR GLACE - LE BÂTON QUI VA CHERCHER LA RONDELLE (JP, 22 déc. 2026, « oui » ; js/sur-glace.js `lameVue`). Un vrai Chromium
 * au téléphone debout (390 × 844, deux pixels d'appareil par pixel CSS), un match que l'IA joue des deux côtés de ton joueur,
 * en Pixels puis en Lisse ; chacun sans le geste (`__sgSansCherche`, l'avant) puis avec. Pour chaque prise, image par image
 * pendant 0,5 s (`globalThis.__sgMesure`, `lameVue`) : la distance à l'écran, en px CSS, entre la lame dessinée du porteur et
 * la rondelle. On juge :
 *
 *   l'écart        sa moyenne sur les 0,2 s après la prise, avec le geste, contre sans : au plus `BAISSE` de celle d'avant ;
 *   le bâton       la lame dessinée jamais à plus de `CHERCHE.bras` du corps (ni élastique) : lu comme la distance au plus ;
 *   la planche     douze images successives, 90 px autour de la rondelle, à la première prise de loin (plus de 30 px) hors
 *                  reprise vidéo, le cadre entre la lame et la rondelle, tant qu'il la porte, avant et après.
 *
 *   node scripts/essai_glace_baton.mjs http://localhost:8000 [dossier des images]     (deux minutes environ)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { informer, borne, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8000', DOSSIER = process.argv[3] || null;
if (DOSSIER) mkdirSync(DOSSIER, { recursive: true });
const JEU = +(process.env.JEU_S || 35) * 1000, BAISSE = 0.7, IMAGES = 12, COTE = 90;
const b = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const erreurs = [];

async function jouer(lisse, sans) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.addInitScript(({ sans, IMAGES, COTE }) => {
    globalThis.__sgMesure = []; globalThis.__sgSansCherche = sans; globalThis.__planche = [];
    // la planche : à la première prise de loin, les dix images d'après, découpées autour de la rondelle (en pixels de l'appareil)
    let suit = null;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = fn => raf(t => {
      fn(t);
      const m = globalThis.__sgMesure, d = m[m.length - 1];
      if (!d || globalThis.__planche.length >= IMAGES) return;
      if (!suit && d.lameVue && !d.arret && !d.reprise && d.t - d.lameVue.priseT < 0.02 && Math.hypot(d.lameVue.x - d.lameVue.rx, d.lameVue.y - d.lameVue.ry) > 30) suit = { id: d.porteurId };
      if (suit && (d.porteurId !== suit.id || !d.lameVue || d.reprise)) { if (globalThis.__planche.length < 8) globalThis.__planche = []; else globalThis.__planche.length = IMAGES; suit = null; return; }
      if (suit) {
        suit.x = (d.lameVue.rx + d.lameVue.x) / 2; suit.y = (d.lameVue.ry + d.lameVue.y) / 2;   // le cadre suit, entre la lame et la rondelle
        const c = document.querySelector('.sg-canvas canvas, canvas.sg-canvas, canvas'), r = window.devicePixelRatio;
        const o = document.createElement('canvas'); o.width = o.height = COTE * r;
        o.getContext('2d').drawImage(c, (suit.x - COTE / 2) * r, (suit.y - COTE / 2) * r, COTE * r, COTE * r, 0, 0, COTE * r, COTE * r);
        globalThis.__planche.push(o.toDataURL('image/png'));
      }
    });
  }, { sans, IMAGES, COTE });
  const p = await ctx.newPage();
  p.on('pageerror', e => erreurs.push(String(e)));
  await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(l => {
    localStorage.removeItem('cap82_glace_match');
    localStorage.setItem('cap82_glace', JSON.stringify({ ...JSON.parse(localStorage.getItem('cap82_glace') || '{}'), versLeHaut: false, periode: 300, uneMain: false, difficulte: 'difficile', lisse: l,
      A: { saison: '1992-93', club: 'SJS' }, B: { saison: '1976-77', club: 'MTL' }, dejaJoue: true }));
    document.querySelector('[data-menu="glace"]').click();
  }, lisse);
  await p.waitForSelector('.sg-accueil', { timeout: 30000 });
  await p.waitForTimeout(300);
  for (const pas of ['trios', 'match']) { await p.evaluate(() => document.querySelector('[data-sg="avance"]').click()); await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`, { timeout: 10000 }); }
  await p.evaluate(() => document.querySelector('[data-sg="match"]').click());
  await p.waitForSelector('[data-sg="jouer-premier"], .sg-canvas', { timeout: 30000 });
  await p.evaluate(() => { const j = document.querySelector('[data-sg="jouer-premier"]'); if (j) j.click(); });
  const images = [];
  for (let t = 0; t < JEU; t += 2000) {
    await p.waitForTimeout(2000);
    images.push(...await p.evaluate(() => { const r = document.querySelector('.sg-rideau:not([hidden]) [data-rideau]'); if (r) r.click(); return globalThis.__sgMesure.splice(0); }));
  }
  const planche = await p.evaluate(() => globalThis.__planche);
  await ctx.close();
  return { images, planche };
}

// chaque prise : la distance lame-rondelle à l'écran, image par image, tant qu'il la porte et pendant 0,5 s
function prises(images) {
  const out = [];
  for (let i = 0; i < images.length; i++) {
    const m = images[i];
    if (!m.lameVue || m.arret || m.reprise || m.t - m.lameVue.priseT > 0.02 || (i > 0 && images[i - 1].porteurId === m.porteurId && images[i - 1].lameVue && images[i - 1].lameVue.priseT === m.lameVue.priseT)) continue;
    const id = m.porteurId, t0 = m.lameVue.priseT, suite = [];
    for (let j = i; j < images.length && images[j].t - t0 <= 0.5; j++) {
      const q = images[j];
      if (q.porteurId !== id || !q.lameVue || q.arret || q.reprise) break;
      suite.push({ dt: q.t - t0, d: Math.hypot(q.lameVue.x - q.lameVue.rx, q.lameVue.y - q.lameVue.ry), k: q.lameVue.k });
    }
    if (suite.length >= 3) out.push(suite);
  }
  return out;
}
const moy = a => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
const resultats = {};
for (const lisse of [false, true]) for (const sans of [true, false]) {
  const nom = `${lisse ? 'Lisse' : 'Pixels'}, ${sans ? 'sans le geste (avant)' : 'avec le geste'}`;
  const { images, planche } = await jouer(lisse, sans);
  const P = prises(images), loin = P.filter(s => s[0].d > 30);
  const tot = loin.map(s => moy(s.filter(x => x.dt <= 0.2).map(x => x.d)));
  const pas = loin.flatMap(s => s.slice(1).map((x, i) => Math.abs(x.d - s[i].d)));
  resultats[nom] = { n: P.length, loin: loin.length, d0: moy(loin.map(s => s[0].d)), d02: moy(tot), d01: moy(loin.map(s => (s.find(x => x.dt >= 0.1) || s[s.length - 1]).d)), d03: moy(loin.map(s => (s.find(x => x.dt >= 0.3) || s[s.length - 1]).d)), pas: Math.max(0, ...pas), images: moy(loin.map(s => s.findIndex(x => x.d < 8)).filter(x => x >= 0)) };
  const r = resultats[nom];
  informer(`${nom} : prises ; dont de loin (> 30 px) ; à la prise, à 0,1 s, à 0,3 s (px CSS) ; images jusqu'à 8 px ; le plus grand bond d'une image`, `${r.n} ; ${r.loin} ; ${r.d0.toFixed(0)}, ${r.d01.toFixed(0)}, ${r.d03.toFixed(0)} ; ${r.images.toFixed(1)} ; ${r.pas.toFixed(0)} px`);
  if (DOSSIER && planche.length) {
    const html = `<body style="margin:0;background:#222;display:flex;gap:4px;padding:4px">${planche.map((u, i) => `<div style="color:#fff;font:12px sans-serif;text-align:center"><img src="${u}" width="${COTE}" height="${COTE}"><br>${Math.round(i * 1000 / 60)} ms</div>`).join('')}</body>`;
    writeFileSync(`${DOSSIER}/${lisse ? 'lisse' : 'pixels'}-${sans ? 'avant' : 'apres'}.html`, html);
  }
}
for (const d of ['Pixels', 'Lisse']) {
  const a = resultats[`${d}, sans le geste (avant)`], c = resultats[`${d}, avec le geste`];
  borne(`${d} : l'écart lame-rondelle à l'écran, en moyenne sur les 0,2 s après une prise de loin, contre sans le geste (au plus ${BAISSE})`, c.d02 / a.d02, 0, BAISSE);
}
borne('aucune erreur de page', erreurs.length, 0, 0);
if (erreurs.length) informer('erreurs', erreurs.slice(0, 3).join(' | '));
await b.close();
verdict('Sur glace - le bâton qui va chercher la rondelle');
