/*
 * LES ÉCUSSONS DE SUR GLACE GARDENT LEURS PROPORTIONS (JP, 17 déc. 2026 : *pas squash le logo central* ; le 22 : *pas squish le
 * logo dans le milieu* ; docs/decisions.md). Un vrai Chromium en téléphone, un vrai match. On mesure des pixels, pas le code :
 *
 *   1. l'écusson du centre : la glace telle qu'elle est posée à l'écran, une fois avec l'écusson, une fois avec le même SVG
 *      vidé ; la différence est l'écusson, en px CSS. Debout et couché, les caméras de chaque écran, trois densités, et après
 *      un tour du téléphone en plein match ;
 *   2. l'écusson du chandail : le geste du jeu qui le peint sur chaque planche de joueur, refait sur du blanc (en Pixels : Lisse a son propre gabarit) ;
 *   3. chaque `<img>` d'écusson à l'écran (l'avant-match, le tableau, la pause) : sa boîte, ou `object-fit`.
 *
 * Le rapport : l'écart type en largeur sur l'écart type en hauteur de l'encre, contre celui du fichier. À la différence d'une
 * boîte, il ne saute pas d'un pixel entier. Le SVG est noirci (le blanc sur la glace ne se verrait pas), son dessin intact.
 *
 *   node scripts/essai_glace_ecussons.mjs http://localhost:8000 [dossier]     (Playwright ; `CHROMIUM` : un autre ; `TOUT=1` :
 *   cinq clubs et trois densités partout, sinon le tour court du CI)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';
import { USURE } from '../js/glace-lumiere.js';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null, TOUT = process.env.TOUT === '1';
if (DOSSIER) mkdirSync(DOSSIER, { recursive: true });
const ECART = 0.03;   // l'écart de proportions permis
const DEBOUT = { width: 390, height: 844 }, COUCHE = { width: 844, height: 390 };
const CLUBS = { MTL: '1976-77', NSH: '2017-18', BOS: '2010-11', DET: '1997-98', TOR: '2021-22' };
const b = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const erreurs = [];

const noirci = s => s.replace(/(<svg[^>]*>)/, '$1<style>*{fill:#000!important;stroke:none!important;opacity:1!important}</style>');
const vide = s => s.replace(/(<svg[^>]*>)[\s\S]*<\/svg>/, '$1</svg>');

/* Dans la page : l'encre d'une image (son centre, son rapport), et ce que le jeu peint, retenu au passage. */
const mesureur = usure => {
  // Les marques des lames (js/glace-lumiere.js) diffèrent d'un match à l'autre : la mesure compare deux glaces, elles comptaient
  // pour de l'encre. Elles seules ne se tracent pas ici.
  const trait = CanvasRenderingContext2D.prototype.stroke, t0 = document.createElement('canvas').getContext('2d');
  const marques = usure.map(c => { t0.strokeStyle = c; return t0.strokeStyle; });
  CanvasRenderingContext2D.prototype.stroke = function (...a) { if (!marques.includes(this.strokeStyle)) trait.apply(this, a); };
  globalThis.__encre = (d, w, h, poids) => {
    let n = 0, sx = 0, sy = 0, xx = 0, yy = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = poids(d, (y * w + x) * 4); if (p) { n += p; sx += p * x; sy += p * y; xx += p * x * x; yy += p * y * y; } }
    if (!n) return null;
    const mx = sx / n, my = sy / n, ex = Math.sqrt(xx / n - mx * mx), ey = Math.sqrt(yy / n - my * my);
    return { n, x: mx + 0.5, y: my + 0.5, ex, ey, rapport: ex / ey };
  };
  // ce que le noir a mangé du pixel d'avant, de 0 à 1 : un bord à moitié couvert compte à moitié
  globalThis.__noir = (a, d, k) => { const t = d[k] + d[k + 1] + d[k + 2], v = 1 - (a[k] + a[k + 1] + a[k + 2]) / t; return t > 90 && v > 0.04 ? v : 0; };
  const vrai = CanvasRenderingContext2D.prototype.drawImage;
  globalThis.__chandails = [];
  CanvasRenderingContext2D.prototype.drawImage = function (im, ...a) {
    // la glace, posée d'un bloc sur le canevas du jeu
    if (this.canvas.classList.contains('sg-canvas') && im instanceof HTMLCanvasElement && im.width > 250 && im.height > 250 && a.length === 2) globalThis.__glace = { im, a };
    // L'écusson sur une planche en relief (96 px) ou en Pixels HD (192 px).
    const n = this.canvas.width;
    const planche = (n === 96 || n === 192) && this.canvas.height === n && globalThis.__chandails.length < 60 && im instanceof HTMLImageElement;
    const r = vrai.call(this, im, ...a);
    if (planche) {   // le même geste, refait sur du blanc : sur le chandail, les gants et l'encre en cacheraient un bout
      const c = document.createElement('canvas'); c.width = c.height = n;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, n, n);
      const blanc = g.getImageData(0, 0, n, n).data;
      g.setTransform(this.getTransform()); g.imageSmoothingEnabled = this.imageSmoothingEnabled; g.imageSmoothingQuality = this.imageSmoothingQuality;
      vrai.call(g, im, ...a);
      globalThis.__chandails.push({ taille: im.naturalWidth, src: im.dataset.ecusson ? new URL(`img/logos/${im.dataset.ecusson}.svg`, location.href).href : im.src, e: globalThis.__encre(g.getImageData(0, 0, n, n).data, n, n, (d, k) => globalThis.__noir(d, blanc, k)) });
    }
    return r;
  };
};

async function match({ ecran, dpr, camera, club, ecusson = noirci }) {
  const ctx = await b.newContext({ viewport: ecran, deviceScaleFactor: dpr, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await ctx.addInitScript(mesureur, [USURE.creux, USURE.frein]);
  if (ecusson) await ctx.route(/img\/logos\/.*\.svg/, r => r.fulfill({ contentType: 'image/svg+xml', body: ecusson(readFileSync(new URL(`..${new URL(r.request().url()).pathname}`, import.meta.url), 'utf8')) }));
  const p = await ctx.newPage();
  p.on('pageerror', e => erreurs.push(String(e)));
  await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 60000 });
  await p.evaluate(({ camera, club, saison }) => {
    localStorage.setItem('cap82_glace', JSON.stringify({ camera, lisse: false, lisseDOffice: true, nouveauDOffice: true, periode: 120, deuxMinutes: true, mains: 'boutons', domicile: 'eux', A: { saison: '1992-93', club: 'SJS' }, B: { saison, club } }));
    document.querySelector('[data-menu="glace"]').click();
  }, { camera, club, saison: CLUBS[club] });
  await p.waitForSelector('.sg-accueil', { timeout: 60000 });
  await p.waitForTimeout(400);
  const images = [await etirees(p, 'les clubs')];
  for (const pas of ['trios', 'match']) { await p.evaluate(() => document.querySelector('[data-sg="avance"]').click()); await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`); images.push(await etirees(p, pas)); }
  await p.evaluate(() => document.querySelector('[data-sg="match"]').click());
  await p.waitForSelector('.sg-rideau:not([hidden]) [data-rideau]', { timeout: 60000 });
  images.push(await etirees(p, 'le rideau'));
  await p.evaluate(() => document.querySelector('[data-rideau]').click());
  await p.waitForFunction(() => globalThis.__glace, null, { timeout: 60000 });
  await p.waitForTimeout(700);
  images.push(await etirees(p, 'le tableau'));
  return { ctx, p, images: images.flat() };
}
/* Chaque écusson en `<img>` à l'écran : étiré si sa boîte n'a pas le rapport du fichier et que rien ne le contient. */
const etirees = (p, ou) => p.evaluate(ou => [...document.querySelectorAll('.sg img')].filter(i => /logos\//.test(i.src) && i.naturalWidth && i.offsetWidth).map(i => {
  const s = getComputedStyle(i), w = i.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), h = i.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom);
  return { ou, ecart: /contain|cover|scale-down/.test(s.objectFit) ? 0 : (w / h) / (i.naturalWidth / i.naturalHeight) - 1, w, h, ou2: i.parentElement.className };
}), ou);
/* La glace posée à l'écran, en pixels, et ce qu'un pixel du canevas fait en px CSS dans chaque sens. */
const LIRE = () => {
  const { im } = globalThis.__glace, c = document.querySelector('.sg-canvas'), r = c.getBoundingClientRect();
  return { w: im.width, h: im.height, px: r.width / c.width, py: r.height / c.height, data: im.getContext('2d').getImageData(0, 0, im.width, im.height).data };
};
/* L'encre de l'écusson du centre : la glace avec lui, contre la glace sans lui (`q`, la même vue au SVG vidé). */
async function auCentre(p, q) {
  const sans = await q.evaluate(`(() => { const g = (${LIRE})(); let s = ''; const c = document.createElement('canvas'); c.width = g.w; c.height = g.h; c.getContext('2d').putImageData(new ImageData(g.data, g.w, g.h), 0, 0); return c.toDataURL(); })()`);
  return p.evaluate(`(async () => { const g = (${LIRE})(); const i = new Image(); i.src = ${JSON.stringify(sans)}; await i.decode();
    if (i.width !== g.w || i.height !== g.h) return { tailles: [i.width, i.height, g.w, g.h] };
    const c = document.createElement('canvas'); c.width = g.w; c.height = g.h; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, g.w, g.h).data;
    // seulement le centre : la foule a sa pose du moment
    const e = __encre(g.data, g.w, g.h, (a, k) => { const px = k / 4 % g.w, py = Math.floor(k / 4 / g.w); return Math.abs(px - g.w / 2) < g.w * 0.3 && Math.abs(py - g.h / 2) < g.h * 0.3 ? __noir(a, d, k) : 0; });
    return e && { rapport: e.rapport * g.px / g.py, etire: g.px / g.py, l: e.ex * g.px, h: e.ey * g.py }; })()`);
}
/* Le rapport du fichier lui-même, dessiné à sa taille. */
const duFichier = (p, src) => p.evaluate(async src => {
  const i = new Image(); i.src = src; await i.decode();
  const c = document.createElement('canvas'); c.width = 960; c.height = 640; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 960, 640);
  return { ...__encre(x.getImageData(0, 0, 960, 640).data, 960, 640, (d, k) => d[k + 3] / 255), nat: [i.naturalWidth, i.naturalHeight] };
}, src);

const pc = v => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(1)} %`;
const cas = [];
for (const club of TOUT ? Object.keys(CLUBS) : ['MTL', 'NSH']) for (const dpr of TOUT ? [1, 2.625, 3] : [club === 'MTL' ? 2.625 : 1]) for (const [ecran, cameras] of [[DEBOUT, ['94', 'large']], [COUCHE, ['94', 'large', 'tele']]]) for (const camera of cameras) cas.push({ club, dpr, ecran, camera });

let pireCentre = 0, pireChandail = 0, nChandails = 0, sansTaille = new Set(); const images = [], fautes = [], fautesChandail = [], rapports = {};
for (const c of cas) {
  const A = await match(c), B = await match({ ...c, ecusson: vide });
  const ou = `${c.club}, ${c.ecran.width} × ${c.ecran.height}, ${c.camera}, densité ${c.dpr}`;
  images.push(...A.images);
  const src = await A.p.evaluate(() => performance.getEntriesByType('resource').map(r => r.name).find(n => /logos\//.test(n) && !/SJS/.test(n)));
  const F = await duFichier(A.p, src);
  const juger = async quand => {
    let m = await auCentre(A.p, B.p);
    for (let i = 0; i < 10 && m && m.tailles; i++) { await A.p.waitForTimeout(500); m = await auCentre(A.p, B.p); }   // l'une des deux n'a pas fini de tourner
    const e = m && m.rapport ? m.rapport / F.rapport - 1 : NaN;
    pireCentre = Math.max(pireCentre, Number.isNaN(e) ? 9 : Math.abs(e));
    if (!(Math.abs(e) <= ECART)) fautes.push(`${ou}${quand} : ${m && m.rapport ? pc(e) : JSON.stringify(m)}`);
    informer(`le centre, ${ou}${quand}`, m && m.rapport ? `${m.rapport.toFixed(3)} contre ${F.rapport.toFixed(3)} (${pc(e)}), le canevas ${m.etire.toFixed(3)}, fichier ${F.nat.join(' × ')}` : JSON.stringify(m));
  };
  await juger('');
  // le téléphone tourné, en plein match : la glace et la caméra se refont
  if (c.camera !== 'large') {
    for (const X of [A, B]) { await X.p.setViewportSize({ width: c.ecran.height, height: c.ecran.width }); await X.p.waitForTimeout(900); }
    await juger(', puis tourné');
  }
  for (const s of await A.p.evaluate(() => globalThis.__chandails)) {
    if (!s.e) continue;
    const R = rapports[s.src] ||= await duFichier(A.p, s.src), e = s.e.rapport / R.rapport - 1;
    nChandails++; if (s.taille !== 960) sansTaille.add(`${s.src.split('/').pop()} ${s.taille}`); pireChandail = Math.max(pireChandail, Math.abs(e));
    if (Math.abs(e) > ECART) fautesChandail.push(`${s.src.split('/').pop()} ${pc(e)}`);
  }
  await A.ctx.close(); await B.ctx.close();
}
exiger(`l'écusson du centre garde ses proportions, ${ECART * 100} % au plus`, !fautes.length, fautes.slice(0, 6).join(' ; ') || `au pire ${pc(pireCentre)}`);
exiger(`l'écusson du chandail garde ses proportions, ${ECART * 100} % au plus`, nChandails > 0 && !fautesChandail.length, [...new Set(fautesChandail)].slice(0, 6).join(' ; ') || `${nChandails} planches, au pire ${pc(pireChandail)}`);
// JP, 25 déc. 2026 : *Logo écrasé*, sur son téléphone : le fichier sans `width` ni `height` s'y dessinait aux trois quarts de sa largeur. Ici, Chromium
// le lit bien ; ce qu'on juge, c'est que l'image chargée porte la taille de son `viewBox`.
exiger('l\'écusson chargé porte sa taille, pour tous les navigateurs', nChandails > 0 && !sansTaille.size, [...sansTaille].slice(0, 4).join(' ; ') || 'la largeur du viewBox');
const tirees = images.filter(i => Math.abs(i.ecart) > ECART);
exiger('aucun écusson étiré à l\'avant-match, au rideau, au tableau', images.length > 0 && !tirees.length, tirees.length ? JSON.stringify(tirees.slice(0, 4)) : `${images.length} écussons, ${[...new Set(images.map(i => i.ou))].join(', ')}`);

if (DOSSIER) for (const [club, ecran, nom, camera] of [['MTL', DEBOUT, 'debout', '94'], ['MTL', COUCHE, 'couche', '94'], ['MTL', COUCHE, 'tele', 'tele'], ['NSH', DEBOUT, 'debout', '94'], ['NSH', COUCHE, 'tele', 'tele']]) {
  const { ctx, p } = await match({ ecran, dpr: 3, camera, club, ecusson: null });
  await p.screenshot({ path: `${DOSSIER}/${club}-${nom}.png` });
  await ctx.close();
}
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));
await b.close();
verdict('Les écussons de Sur glace');
