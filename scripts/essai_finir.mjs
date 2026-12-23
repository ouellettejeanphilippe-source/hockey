/*
 * FINIR LA SAISON, AU DOIGT (JP, 22 déc. 2026). Dans La saison puis dans la bêta, à 390 × 844, des sauvegardes de robot
 * (« chiffre », scripts/lib/run_robot.mjs) posées sur une page neuve :
 *
 *   1. au match 41, une place encore possible : Ce soir n'offre pas « Finir la saison » ;
 *   2. au match 66, ta fiche mise à zéro point (seize clubs hors d'atteinte) : la ligne du proprio est là, en tête des
 *      nouvelles ; elle ouvre ce que le saut fera, qui tient à l'écran avec ses deux boutons de 44 px ; « Retour » ramène à
 *      Ce soir sans rien changer ;
 *   3. « Finir la saison » mène à l'écran de fin, et la sauvegarde que la page garde est celle que js/run.js
 *      `finirLaSaison` rend de la même sauvegarde (scripts/check_finir.mjs prouve qu'elle est celle de « Simuler » touché
 *      soir après soir) ; aucune erreur de page.
 *
 *   node scripts/essai_finir.mjs http://localhost:8000 [dossier]      (deux minutes ; le dossier reçoit les captures)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun, DONNEES } from './lib/run_robot.mjs';
import { figer, ouvrirSeance, finirLaSaison, seriesPerdues, CLUB } from '../js/run.js';
import { chargerOrigines } from '../js/origines.js';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;

const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
if (DOSSIER) fs.mkdirSync(DOSSIER, { recursive: true });
const copie = x => JSON.parse(JSON.stringify(x));
/*
 * Deux sauvegardes, champ par champ. Un nombre peut différer au dernier bit entre Chromium et Node (un « instant » du
 * match à cartes, le 22 déc. 2026 : …933 contre …928) : à moins de 1e-9 près, il est compté, pas jugé. Tout le reste est égal.
 */
function comparer(a, b, ou = '', r = { ecart: '', flottants: 0 }) {
  if (r.ecart) return r;
  if (typeof a === 'number' && typeof b === 'number') { if (a !== b) { if (Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a))) r.flottants++; else r.ecart = `${ou} : page ${b}, attendu ${a}`; } return r; }
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') { if (a !== b) r.ecart = `${ou} : page ${JSON.stringify(b)}, attendu ${JSON.stringify(a)}`.slice(0, 200); return r; }
  const cles = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of cles) { if (!(k in a) || !(k in b)) { r.ecart = `${ou}.${k} : ${k in a ? 'absent de la page' : 'en trop dans la page'}`; return r; } comparer(a[k], b[k], `${ou}.${k}`, r); }
  return r;
}
await chargerOrigines(JSON.parse(fs.readFileSync(new URL('../data/origines.json', import.meta.url), 'utf8')));

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: 'reduce' });
const erreurs = [];
page.on('pageerror', e => erreurs.push(e.message));
const capture = async nom => { if (DOSSIER) await page.screenshot({ path: `${DOSSIER}/${nom}.png` }); };

for (const beta of [false, true]) {
  const mode = beta ? 'la bêta' : 'La saison', CLE = beta ? 'cap82_beta' : 'cap82_run', MENU = beta ? 'beta' : 'rogue', suffixe = beta ? '-beta' : '';
  // Une run qui passe le match 66 : dans la bêta, le robot est souvent congédié avant (la graine 7102, au lot 5). Comme
  // scripts/check_finir.mjs : la graine prévue, puis les suivantes, une à la fois, jusqu'à la première qui y arrive (au plus PLUS).
  const PLUS = 12;
  let mi = null, tard = null;
  for (let g = beta ? 7102 : 7101, fin = g + PLUS; g <= fin && !(mi && tard); g++) {
    mi = null; tard = null;
    await jouerLaRun('chiffre', g, { beta, espion: (m, S) => {
      const R = S.R;
      if (m !== 'bureau' || R.phase !== 'bureau' || !R.soir || R.enCours || R.series) return;
      if (!mi && R.matchs.length >= 41 && !seriesPerdues(S)) mi = copie(figer(S));
      if (!tard && R.matchs.length >= 66) tard = copie(figer(S));
    } });
  }
  if (!mi || !tard) { exiger(`${mode} : le robot a une run qui passe le match 66`, false); continue; }
  const save = copie(tard), f = save.ligue.fiches[0], joues = f[0] + f[1] + f[2];
  f[0] = 0; f[1] = joues; f[2] = 0; if (f[CLUB.VP] != null) f[CLUB.VP] = 0;
  const A = ouvrirSeance(DONNEES, copie(save));
  finirLaSaison(A);
  const attendu = copie(figer(A));

  const poser = async R => {
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.evaluate(([k, r]) => { localStorage.clear(); localStorage.setItem(k, JSON.stringify(r)); }, [CLE, R]);
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('#menuDepart', { state: 'visible', timeout: 30000 });
    await page.click(`#menuDepart [data-menu="${MENU}"]`);
    await page.waitForSelector('#runModal .rn-plan [data-a]', { timeout: 90000 });
    // Ta chance écrite : la scène de Ce soir est la dernière.
    await page.waitForSelector('#runModal .rn-bas [data-a="jouer"]:not([disabled]), #runModal .rn-bas [data-a="jouer-cartes"]:not([disabled])', { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(300);
  };
  const garde = () => page.evaluate(k => localStorage.getItem(k), CLE);

  // 1. une place encore possible
  await poser(mi);
  exiger(`${mode} : au match ${mi.matchs.length + 1}, une place encore possible, Ce soir n'offre pas « Finir la saison »`, !(await page.$('#runModal [data-a="voir-finir"]')) && !!(await page.$('#runModal .rn-bas [data-a="jouer"]')));

  // 2. hors d'atteinte : la ligne, puis ce que le saut fera
  await poser(save);
  const ligne = await page.$('#runModal .rn-nouv[data-a="voir-finir"]');
  const enTete = await page.evaluate(() => { const l = document.querySelector('#runModal .rn-nouv'); return !!l && l.dataset.a === 'voir-finir'; });
  exiger(`${mode} : au match ${save.matchs.length + 1}, seize clubs hors d'atteinte, la ligne du proprio mène à « Finir la saison », en tête des nouvelles`, !!ligne && enTete);
  await capture(`finir-ce-soir${suffixe}`);
  const avant = await garde();
  await page.click('#runModal [data-a="voir-finir"]');
  await page.waitForSelector('#runModal [data-a="finir-saison"]', { timeout: 10000 }).catch(() => {});
  const ecran = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#runModal .rn-bas button')].map(x => { const r = x.getBoundingClientRect(); return { a: x.dataset.a, h: Math.round(r.height), w: Math.round(r.width), bas: Math.round(r.bottom) }; });
    return { b, large: document.documentElement.scrollWidth, texte: (document.querySelector('#runModal .rn-plan') || {}).textContent || '' };
  });
  const deux = ['fermer-finir', 'finir-saison'].every(a => ecran.b.some(x => x.a === a && x.h >= 44 && x.w >= 44 && x.bas <= 844));
  exiger(`${mode} : ce que le saut fera tient à l'écran, « Retour » et « Finir la saison » de 44 px au moins`, deux && ecran.large <= 390, ecran.b.map(x => `${x.a} ${x.w}×${x.h}`).join(', '));
  exiger(`${mode} : il nomme le bouton qu'il touche pour toi (${beta ? '« Simuler »' : '« Au match »'}), le proprio, les jetons, les affiches, les histoires`, [beta ? 'Simuler' : 'Au match', 'proprio', 'jetons', 'affiches', 'histoires'].every(m => ecran.texte.includes(m)));
  await capture(`finir-saut${suffixe}`);
  await page.click('#runModal [data-a="fermer-finir"]');
  await page.waitForTimeout(300);
  exiger(`${mode} : « Retour » ramène à Ce soir, rien de changé`, !!(await page.$('#runModal [data-a="voir-finir"]')) && (await garde()) === avant);

  // 3. le saut
  await page.click('#runModal [data-a="voir-finir"]');
  await page.waitForSelector('#runModal [data-a="finir-saison"]', { timeout: 10000 });
  const t0 = Date.now();
  await page.click('#runModal [data-a="finir-saison"]');
  await page.waitForFunction(k => { try { return JSON.parse(localStorage.getItem(k)).phase === 'fin'; } catch { return false; } }, CLE, { timeout: 240000 }).catch(() => {});
  await page.waitForTimeout(800);
  const fin = JSON.parse(await garde());
  await capture(`finir-fin${suffixe}`);
  const { ecart, flottants } = comparer(attendu, fin);
  exiger(`${mode} : « Finir la saison » mène à la fin, et la page garde la sauvegarde que le saut rend`, fin.phase === 'fin' && !ecart,
    ecart || `${fin.fin && fin.fin.cause}, ${fin.matchs.length} matchs, ${Math.round((Date.now() - t0) / 1000)} s${flottants ? ` ; ${flottants} nombre${flottants > 1 ? 's' : ''} à moins de 1e-9 près` : ''}`);
  informer(`${mode} : le saut`, `${fin.matchs.length - save.matchs.length} matchs, ${save.coeurs - fin.coeurs} cœur perdu, ${fin.jetons - save.jetons} jetons, la fin : ${fin.fin && fin.fin.cause}`);
}
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));
await browser.close();
verdict();
