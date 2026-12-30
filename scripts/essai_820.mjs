/*
 * LE 82-0 RELU (la revue du 82-0, 21 déc. 2026) : ce qu'un critique a vu à 390 px, et qui ne doit pas revenir.
 *
 *   1. Le format d'un mode ne déteint pas sur l'autre : un Sur table réglé en Express, puis la Nouvelle partie du 82-0
 *      s'ouvre en Complet (elle s'ouvrait en Express, js/partie.js `modePour`).
 *   2. Au repêchage, « Ce choix » dit ce que son chiffre est : le plus qu'on peut mettre sur ce joueur-ci (« au plus »).
 *   3. Les sigles de la fiche (« MÉ/M », « PUN »…) se touchent, et leur chiffre aussi : le toucher en montre le mot entier.
 *   4. Aucun nombre à point (« 0.85 ») à l'écran : la virgule, partout.
 *
 *   node scripts/essai_820.mjs http://localhost:8000 [dossier-des-captures]
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';
import { LANCER, valeur, tourner, auTournoi } from './lib/nouvelle_partie.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;

const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
if (DOSSIER) fs.mkdirSync(DOSSIER, { recursive: true });
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const erreurs = [];
page.on('pageerror', e => erreurs.push(e.message));
const attendre = ms => page.waitForTimeout(ms);
const capture = async n => { if (DOSSIER) await page.screenshot({ path: `${DOSSIER}/${n}.png` }); };
const formatAllume = () => valeur(page, 'format');

await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'networkidle' });
await page.waitForSelector('#menuDepart', { state: 'visible', timeout: 30000 });

/* ---------- 1. Sur table en Express, puis le 82-0 ---------- */
await page.click('#menuDepart .placard[data-affiche="match"] [data-facon="table"]').catch(() => {});
await attendre(300);
await page.click('#menuDepart [data-menu="nouvelle"][data-genre="table"]');
await page.waitForSelector('#partieModal', { state: 'visible' });
await auTournoi(page);
await tourner(page, 'format', 'Express');
const table = await formatAllume();
await page.click(LANCER);
await attendre(2500);
{ const ch = page.locator('#choixModal button', { hasText: /PRENDRE/i }).first(); if (await ch.isVisible().catch(() => false)) { await ch.click(); await attendre(2000); } }
// Le menu de pause, « Quitter vers le titre », puis l'affiche du 82-0.
await page.click('#menuBtn');
await attendre(800);
await page.click('[data-menu="titre"]');
await attendre(1500);
await page.waitForSelector('#menuDepart .placard[data-affiche="saison"] [data-menu]', { state: 'visible', timeout: 15000 });
await page.click('#menuDepart .placard[data-affiche="saison"] [data-menu]');
await page.waitForSelector('#partieModal', { state: 'visible' });
const huitDeuxZero = await formatAllume();
await capture('1-nouvelle-partie-82-0');
exiger('1. après un Sur table en Express, la Nouvelle partie du 82-0 s\'ouvre en Complet', table === 'Express' && huitDeuxZero === 'Complet', `Sur table : ${table} ; le 82-0 : ${huitDeuxZero}`);

/* ---------- 2. le tableau de bord du repêchage ---------- */
await page.click(LANCER);
await page.waitForSelector('#pool .pcard', { timeout: 60000 });
await attendre(800);
await capture('2-repechage');
const choix = await page.evaluate(() => [...document.querySelectorAll('.dash-card')].map(c => c.textContent.replace(/\s+/g, ' ').trim()).find(t => /^Ce choix/.test(t)) || '');
exiger('2. « Ce choix » dit que son chiffre est un maximum (« au plus »)', /^Ce choix [\d,]+ M\$ ?au plus$/.test(choix), choix);

/* ---------- 3. les sigles de la fiche se touchent ---------- */
await page.click('#pool .pcard .pcard-photo, #pool .pcard');
await page.waitForSelector('#hockeyCardModal', { state: 'visible', timeout: 10000 });
await attendre(600);
const sigles = await page.$$eval('#hockeyCardModal .cjv-table th[scope="col"]', ths => ths.filter(t => /^[A-ZÉ%+/]+$/.test(t.textContent.trim())).map(t => ({ k: t.textContent.trim(), mot: t.title })));
const muets = sigles.filter(s => !s.mot).map(s => s.k);
const sansMot = await page.$$eval('#hockeyCardModal .cjv-table', ts => ts.flatMap(t => { const h = [...t.querySelectorAll('thead th')]; return [...t.querySelectorAll('tbody tr')].flatMap(r => [...r.children].filter((c, i) => c.title !== (h[i] ? h[i].title : '')).map(c => c.textContent)); }));
exiger('3. le chiffre sous un sigle porte le même mot que lui', !sansMot.length, sansMot.join(', '));
exiger('3. chaque sigle des tableaux de la fiche porte son mot entier', sigles.length >= 6 && muets.length === 0, muets.length ? `sans mot : ${muets.join(', ')}` : `${sigles.length} sigles : ${sigles.map(s => s.k).join(' ')}`);
// Le toucher montre la bulle (« Un mot se touche », js/game.js) : on retourne la carte pour voir le verso, puis on touche un sigle.
const verso = await page.$('#hockeyCardModal .cj-retourner');
// Le tour fini avant de mesurer (js/fiche.js `retourner` : deux moitiés, `tourne-1` puis `tourne-2`) : mesuré pendant qu'elle pivote, le
// sigle n'est plus au même endroit au toucher, et le doigt tombe à côté (le CI du lot 3, le 22 déc. 2026 : « PJ » touché, la carte a tourné).
// Au téléphone, « Verso » agrandit la carte au lieu de la tourner (30 déc. 2026, `carte-grandit`, 0,22 s) : on attend ça aussi.
if (verso) {
  await verso.click();
  await page.waitForFunction(() => { const c = document.querySelector('#hockeyCardModal .au-verso'); return !!c && !c.classList.contains('tourne-1') && !c.classList.contains('tourne-2') && !c.getAnimations({ subtree: true }).some(a => a.animationName === 'carte-grandit' && a.playState !== 'finished'); }, null, { timeout: 10000 }).catch(() => {});
  await attendre(200);
}
const pt = await page.evaluate(() => {
  const t = [...document.querySelectorAll('#hockeyCardModal .cjv-table th[title]')].find(x => x.getBoundingClientRect().width > 0);
  if (!t) return null;
  t.scrollIntoView({ block: 'center' });
  const q = t.getBoundingClientRect();
  const x = q.left + q.width / 2, y = q.top + q.height / 2;
  // Le sigle est à l'écran, pas sous une face cachée de la carte : c'est lui que le doigt touche.
  const dessus = document.elementFromPoint(x, y);
  const carte = document.querySelector('#hockeyCardModal .au-verso');
  return { x, y, k: t.textContent.trim(), mot: t.title, vu: !!dessus && t.contains(dessus), tourne: !carte || carte.classList.contains('tourne-1') || carte.classList.contains('tourne-2') };
});
if (pt) { await page.touchscreen.tap(pt.x, pt.y); await attendre(400); }
const bulle = await page.evaluate(() => document.querySelector('.bulle-def')?.textContent || '');
// La carte n'a pas tourné sous le doigt : le sigle touché est encore à l'écran.
await attendre(900);
const resteVu = pt ? await page.evaluate(({ x, y }) => { const e = document.elementFromPoint(x, y); return !!e && !!e.closest('.cjv-table'); }, pt) : false;
await capture('3-sigle-touche');
exiger('3. toucher un sigle en montre le mot, et la carte ne tourne pas sous le doigt', !!pt && pt.vu && !pt.tourne && bulle.includes(pt.mot) && resteVu, pt ? `« ${pt.k} » → « ${bulle} »${resteVu ? '' : ', mais la carte a tourné'}${pt.vu ? '' : ' ; le sigle n\'était pas sous le doigt'}${pt.tourne ? ' ; touché pendant le tour' : ''}` : 'aucun sigle à l\'écran');

/* ---------- 4. la virgule ---------- */
/*
 * LES NOMS DE LICENCE NE SONT PAS DES NOMBRES (JP, sur carte, 21 déc. 2026 : « Oui, il ignore les noms de licence »). Le
 * crédit d'une photo (« Photo : mark6mauno · CC BY-SA 2.0 ») porte le nom de sa licence, et le joueur affiché change à
 * chaque partie : le « 2.0 » faisait rougir le juge au hasard. On retire du texte lu SEULEMENT les noms de licence
 * Creative Commons (« CC BY 2.0 », « CC BY-NC-SA 2.0 », « CC0 1.0 ») ; tout autre nombre à point reste une faute, même
 * dans un crédit. Une fonction autonome : Node la juge (la preuve qu'il mord encore), la page la reçoit en texte.
 */
function nombresAPoint(texte) {
  const sans = String(texte).replace(/\bCC(?:0| BY(?:-(?:NC|ND|SA))*) \d\.\d\b/g, ' ');
  return [...sans.matchAll(/(?<![\w.])\d+\.\d+(?![\w.])/g)].map(m => m[0]);
}
{
  const f = nombresAPoint('3.5 M$ · CC BY-SA 2.0');
  exiger('4a. le juge mord encore : « 3.5 M$ · CC BY-SA 2.0 » rend exactement une faute, le 3.5', f.length === 1 && f[0] === '3.5', JSON.stringify(f));
  exiger('4b. les noms de licence ne sont pas des fautes (CC BY 2.0, CC BY-NC-SA 2.0, CC0 1.0)', nombresAPoint('Photo : x · CC BY 2.0 · CC BY-NC-SA 2.0 · CC0 1.0').length === 0);
}
const aPoint = await page.evaluate(src => {
  const nombres = new Function(`return ${src}`)();
  const r = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const e = n.parentElement;
    if (!e || !e.getClientRects().length || e.closest('script, style, svg, [hidden]')) continue;
    for (const x of nombres(n.textContent)) r.push(`${x} (${n.textContent.trim().slice(0, 40)})`);
  }
  return r;
}, nombresAPoint.toString());
exiger('4. aucun nombre à point à l\'écran (le repêchage et la fiche)', aPoint.length === 0, aPoint.slice(0, 5).join(' ; ') || 'aucun');

informer('erreurs de la page', erreurs.join(' | ') || 'aucune');
exiger('aucune erreur JavaScript', erreurs.length === 0, erreurs.slice(0, 3).join(' | '));
await browser.close();
verdict();
