/*
 * LE PLAN DE MATCH, AU DOIGT ET À LA SOURIS (docs/refonte-v43-plan-de-match.md ; JP, 28 déc. 2026). Le mode d'essai du menu,
 * à 390 × 844 puis à 1280 × 800 :
 *
 *   1. les douze moments sont là, une carte chacun, sans rien qui dépasse de côté, et « Jouer le match » reste à l'écran ;
 *   2. un moment touché ouvre ses cartes ; un glissement les défile sans rien choisir ; une autre carte, puis un autre
 *      joueur, se prennent, et le plan les montre ;
 *   3. le match va au bout sans un geste : douze pastilles, la carte partie en grand, rien qui dépasse du direct, aucun mot sur la glace ;
 *   4. « Passer à la fin » mène au résultat ; aucun texte sous 12 px, aucune erreur de page.
 *
 *   node scripts/essai_plan.mjs http://localhost:8000 [dossier]      (moins d'une minute ; le dossier reçoit les captures)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { exiger, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }

const BASE = process.argv[2] || 'http://localhost:8000', DOSSIER = process.argv[3] || null;
if (DOSSIER) fs.mkdirSync(DOSSIER, { recursive: true });
const browser = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});

/* Les textes visibles sous 12 px, et ce qui sort de l'écran par le côté, dans une couche. */
const lire = (page, ou) => page.evaluate(ou => {
  const petits = new Set(), dehors = new Set(), racine = document.querySelector(ou), L = innerWidth;
  for (const e of racine.querySelectorAll('*')) {
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height || e.closest('svg')) continue;
    const mot = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data.trim()).join('');
    if (mot && parseFloat(getComputedStyle(e).fontSize) < 12) petits.add(`${e.className || e.tagName} « ${mot.slice(0, 20)} »`);
    if ((r.right > L + 1 || r.left < -1) && !e.closest('.pm-qui')) dehors.add(e.className || e.tagName);
  }
  return { petits: [...petits], dehors: [...dehors] };
}, ou);

await Promise.all([[390, 844], [1280, 800]].map(async ([L, H]) => {
  const page = await browser.newPage({ viewport: { width: L, height: H }, deviceScaleFactor: DOSSIER ? 2 : 1, hasTouch: L < 600, serviceWorkers: 'block' });
  page.setDefaultTimeout(9000);
  const erreurs = [], taille = `${L} × ${H}`;
  page.on('pageerror', e => erreurs.push(e.message));
  const capture = async nom => { if (DOSSIER) { await page.waitForTimeout(500); await page.screenshot({ path: `${DOSSIER}/${L}-${nom}.png` }); } };
  try {
    await page.goto(BASE);
    await page.click('#menuDepart [data-facon="cartes"]');
    await page.click('#menuDepart [data-menu="cartes"]');
    await page.click('#cartesModal [data-a="partir"]:not([disabled])');
    await page.waitForSelector('.pm-plan');
    await capture('plan');
    const plan = await page.evaluate(() => ({ n: document.querySelectorAll('.pm-rang .pm-carte:not(.pm-vide)').length, fond: [...document.querySelectorAll('.pm-carte')].every(e => getComputedStyle(e).backgroundImage !== 'none' || e.matches('.pm-prise')), bas: document.querySelector('[data-a="jouer-plan"]').getBoundingClientRect().bottom }));
    const vuPlan = await lire(page, '#cartesModal');
    exiger(`${taille} : douze moments, une carte chacun, « Jouer le match » à l'écran, rien ne dépasse`, plan.n === 12 && plan.fond && plan.bas <= H && !vuPlan.dehors.length, `${plan.n} cartes${plan.fond ? '' : ' sans leur fond'}, le bouton finit à ${Math.round(plan.bas)} px${vuPlan.dehors.length ? ` ; dehors : ${vuPlan.dehors.slice(0, 3)}` : ''}`);

    await page.click('[data-a="plan-moment"][data-v="egal"]');
    await page.waitForSelector('.pm-choix .pm-ici');
    const ici = () => page.evaluate(() => document.querySelector('.pm-choix .pm-ici').dataset.v);
    const avant = await ici(), cdp = await page.context().newCDPSession(page), avantQui = () => page.evaluate(() => { const b = document.querySelector('.pm-qui [aria-pressed="true"]'); return b ? b.dataset.v : null; });
    // Le doigt défile les joueurs, puis les cartes : ce qui est choisi ne bouge pas.
    const glisser = async (sel, dx, dy) => {
      const e = await page.$(sel); if (!e || !await e.evaluate(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)) return null;
      const r = await e.boundingBox();
      const x = r.x + r.width * 0.75, y = r.y + r.height * 0.6;
      if (L < 600) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / 12, y: y + dy * i / 12 }] }); await page.waitForTimeout(16); }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else { await page.mouse.move(x, y); await page.mouse.wheel(-dx, -dy); }
      await page.waitForTimeout(400);
      return e.evaluate(e => Math.round(e.scrollTop + e.scrollLeft));
    };
    const porte = await avantQui(), dq = await glisser('.pm-qui', -160, 0), dc = await glisser('.pm-choix', 0, -200);
    exiger(`${taille} : un glissement défile les joueurs et les cartes sans rien choisir`, dq !== 0 && dc !== 0 && await ici() === avant && await avantQui() === porte, `joueurs ${dq === null ? 'tous à l\'écran' : `défilés de ${dq} px`}, cartes ${dc === null ? 'toutes à l\'écran' : `défilées de ${dc} px`}, toujours « ${avant} »`);

    await page.click('.pm-choix > .pm-carte:not(.pm-ici)');
    const voulue = await ici();
    const second = await page.$('.pm-qui button[aria-pressed="false"]');
    const nom = second ? await second.$eval('b', b => b.textContent) : null;
    if (second) await second.click();
    await capture('choix');
    const vuChoix = await lire(page, '.pm-feuille'), eux = await page.textContent('.pm-eux');
    await page.click('.pm-garder');
    await page.waitForSelector('.pm-feuille', { state: 'detached' });
    const rang = await page.textContent('[data-a="plan-moment"][data-v="egal"]'), dite = await page.evaluate(async cle => (await import('./js/combat.js')).CARTES[cle].nom, voulue);
    exiger(`${taille} : une autre carte et un autre joueur se prennent, le plan les montre`, voulue !== avant && rang.includes(dite) && (!nom || rang.includes(nom)), `${avant} → ${rang.trim()}${nom ? ` (${nom} nommé)` : ''}`);
    exiger(`${taille} : la feuille dit leur carte, connue ou cachée`, /Leur carte : \S/.test(eux), eux);

    await page.click('[data-a="jouer-plan"]');
    await page.waitForSelector('.pm-grande', { timeout: 30000 });
    await page.waitForTimeout(4000);
    await capture('direct');
    const direct = await page.evaluate(() => {
      const s = document.querySelector('#liveModal .live-sheet'), glace = document.querySelector('.gl-cadre').getBoundingClientRect();
      const dessus = [...document.querySelectorAll('.pm-grande, .pm-suite, .pm-banc')].filter(e => { const r = e.getBoundingClientRect(); return r.height && r.top < glace.bottom - 1 && r.bottom > glace.top + 1 && r.left < glace.right - 1 && r.right > glace.left + 1; });
      // Au Rogue, la tête du direct a un ✕ de 44 px : 30 px de plus qu'ici, à garder libres.
      const libre = s.clientHeight - [...s.children].reduce((a, e) => a + e.offsetHeight, 0);
      return { libre, pastilles: document.querySelectorAll('.pm-suite li').length, trop: Math.max(s.scrollHeight - s.clientHeight, Math.round(document.querySelector('#liveModal .live-controls').getBoundingClientRect().bottom - innerHeight)), dessus: dessus.map(e => e.className) };
    });
    const vuDirect = await lire(page, '.live-etat');
    exiger(`${taille} : au direct, douze pastilles et la carte partie, sous la glace, rien ne dépasse`, direct.pastilles === 12 && direct.trop <= 1 && direct.libre >= 30 && !direct.dessus.length && !vuDirect.dehors.length, `${direct.pastilles} pastilles, ${direct.libre} px libres${direct.dessus.length ? `, sur la glace : ${direct.dessus}` : ''}`);

    await page.click('.live-fin');
    const suite = await page.waitForSelector('#cartesModal .fin, #liveModal .live-suite', { state: 'visible' });
    if (!await suite.evaluate(e => e.matches('.fin'))) await suite.click();
    await page.waitForSelector('#cartesModal .fin .rend li');
    await capture('fin');
    const n = await page.$$eval('#cartesModal .rend li', l => l.length);
    exiger(`${taille} : « Passer à la fin » mène au résultat et à ce que tes cartes ont donné`, n > 0, `${n} lignes`);
    const petits = [vuPlan, vuChoix, vuDirect].flatMap(v => v.petits);
    exiger(`${taille} : aucun texte sous 12 px`, !petits.length, petits.slice(0, 4).join(', '));
  } catch (e) {
    await capture('panne');
    exiger(`${taille} : le parcours va au bout`, false, e.message.split('\n')[0]);
  }
  exiger(`${taille} : aucune erreur de page`, !erreurs.length, erreurs.slice(0, 2).join(' | '));
  await page.close();
}));
await browser.close();
verdict();
