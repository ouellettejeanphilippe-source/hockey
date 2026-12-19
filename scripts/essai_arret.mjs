/*
 * L'ARRÊT ET LA GLACE, À L'ÉCRAN (V36, docs/refonte-v36-main-lisible.md ; JP, 18 déc. 2026 : *le UI pour les cartes, c'est épouvantable
 * comme joueur* ; *pas de texte par dessus le jeu, visuel plus clean et lisible*). Chromium ouvre le match à cartes du menu (« Un match »,
 * « À cartes »), le hasard de la page semé (`GRAINE`), et suit le direct d'un arrêt à l'autre, une carte posée quand il y en a une.
 *
 *   1. SUR LA GLACE, RIEN D'ÉCRIT : à chaque instant regardé, aucun texte (une lettre, un chiffre) dans le cadre de la patinoire
 *      (`.live-glace .gl-cadre`), et aucun texte du direct posé par-dessus (la bannière d'un but glisse sous la glace) ;
 *   2. LA LIGNE DE LA GLACE PARLE : ce qui s'y passe se dit dessous (`.gl-dit`), qui fait quoi en tête ; elle garde la même
 *      hauteur d'un moment à l'autre, pour que la glace ne saute pas ;
 *   3. LA RANGÉE (tranche 2) : à chaque arrêt, chaque carte par son dos lisible, deux entières au moins à l'écran, « Pas à cet arrêt » au
 *      bout, aucun texte sous 12 px ;
 *   4. aucune erreur de page.
 *
 * Le sort d'une carte posée se lit dans la ligne quand le direct le croise (« But · … », « Arrêt · … ») : compté, pas jugé (le
 * regard tombe entre deux échantillons).
 *
 *   node scripts/essai_arret.mjs http://localhost:8000 [dossier]     (une minute ; `ARRETS` 3, `GRAINE` essai-arret)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;

const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
const GRAINE = process.env.GRAINE || 'essai-arret';
const ARRETS = Number(process.env.ARRETS || 3);
if (DOSSIER) fs.mkdirSync(DOSSIER, { recursive: true });

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});

/* Ce que l'œil voit de la glace à cet instant : les textes dans son cadre, les textes du direct qui le recouvrent, la ligne dessous. */
const regarder = p => p.evaluate(() => {
  const cadre = document.querySelector('#liveModal .live-glace .gl-cadre');
  if (!cadre || !cadre.offsetParent) return null;
  const lettre = /[\p{L}\p{N}]/u, b = cadre.getBoundingClientRect();
  const dedans = [], dessus = [];
  for (const w = document.createTreeWalker(cadre, NodeFilter.SHOW_TEXT); w.nextNode();) {
    const el = w.currentNode.parentElement;
    if (lettre.test(w.currentNode.data) && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden') dedans.push(w.currentNode.data.trim());
  }
  for (const w = document.createTreeWalker(document.querySelector('#liveModal'), NodeFilter.SHOW_TEXT); w.nextNode();) {
    const el = w.currentNode.parentElement;
    if (!lettre.test(w.currentNode.data) || cadre.contains(el)) continue;
    const s = getComputedStyle(el); if (s.visibility === 'hidden' || Number(s.opacity) === 0) continue;
    for (const r of el.getClientRects()) if (r.width > 1 && r.height > 1 && r.left < b.right - 1 && r.right > b.left + 1 && r.top < b.bottom - 1 && r.bottom > b.top + 1) { dessus.push(`${el.className || el.tagName} « ${w.currentNode.data.trim().slice(0, 30)} »`); break; }
  }
  const dit = document.querySelector('#liveModal .gl-dit');
  return { dedans, dessus, fort: dit && dit.querySelector('strong') ? dit.querySelector('strong').textContent : '', haut: dit ? Math.round(dit.getBoundingClientRect().height) : 0 };
});

async function suivre({ largeur, hauteur, arrets, nom }) {
  const page = await browser.newPage({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: 1, hasTouch: true });
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  await page.addInitScript(g => {
    let x = 2166136261;
    for (const c of String(g)) x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0;
    Math.random = () => { x = (x + 0x6D2B79F5) >>> 0; let t = x; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    try { localStorage.setItem('cap82_direct_vitesse', '2'); } catch { /* le stockage est plein */ }
  }, GRAINE);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#menuDepart', { state: 'visible', timeout: 30000 });
  await page.click('#menuDepart [data-facon="cartes"]');
  await page.click('#menuDepart [data-menu="cartes"]');
  await page.waitForSelector('#cartesModal [data-a="partir"]:not([disabled])', { timeout: 60000 });
  await page.click('#cartesModal [data-a="partir"]');
  await page.waitForSelector('#liveModal .live-glace', { state: 'attached', timeout: 30000 });
  const r = { vus: 0, dedans: [], dessus: [], forts: new Set(), hauts: new Set(), sorts: [], arrets: 0, rangees: [] };
  const noter = v => {
    if (!v) return;
    r.vus++; r.dedans.push(...v.dedans); r.dessus.push(...v.dessus);
    if (v.fort) { r.forts.add(v.fort); r.hauts.add(v.haut); }
    if (/^(But|Arrêt|Bloquée|Pas partie|Gagnée|Ratée|Contré) · /.test(v.fort) && !r.sorts.includes(v.fort)) r.sorts.push(v.fort);
  };
  for (let k = 0; k < arrets; k++) {
    // Le direct roule jusqu'à l'arrêt : un regard toutes les 150 ms.
    for (let t = 0; t < 400 && !(await page.$('#cartesModal .feuille.moment')); t++) { noter(await regarder(page)); await page.waitForTimeout(150); }
    if (!(await page.$('#cartesModal .feuille.moment'))) break;
    r.arrets++;
    await page.waitForTimeout(700);
    noter(await regarder(page));
    // LA RANGÉE (tranche 2) : des dos à plat, deux entiers au moins à l'écran, « Pas à cet arrêt » au bout, rien sous 12 px.
    r.rangees.push(await page.evaluate(() => {
      const c = [...document.querySelectorAll('#cartesModal .cj-rangee .cj-carte')], W = innerWidth;
      const textes = [...document.querySelectorAll('#cartesModal .cj-rangee *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && /\S/.test(n.data)));
      return { n: c.length, dos: document.querySelectorAll('#cartesModal .cj-rangee .cj-dos').length, entieres: c.filter(e => { const b = e.getBoundingClientRect(); return b.left >= 0 && b.right <= W; }).length,
        ordre: [...document.querySelectorAll('#cartesModal .cj-rangee .cj-groupe')].map(g => g.classList[1]).join(','), petits: textes.filter(e => parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.textContent.trim()).slice(0, 3) };
    }));
    if (DOSSIER) await page.screenshot({ path: `${DOSSIER}/arret-${nom}-${k + 1}.png` });
    // Une carte de la main posée quand il y en a une (la flèche du haut la pose), puis le match reprend.
    const carte = await page.$('#cartesModal .cj-groupe.main .cj-carte');
    if (carte) { await carte.focus(); await page.keyboard.press('ArrowUp'); await page.waitForTimeout(250); }
    await page.click('#cartesModal [data-a="jouer"]');
    await page.waitForTimeout(300);
    if (await page.$('#cartesModal [data-a="continuer"]')) await page.click('#cartesModal [data-a="continuer"]');
    if (DOSSIER) { await page.waitForTimeout(1600); await page.screenshot({ path: `${DOSSIER}/direct-${nom}-${k + 1}.png` }); }
  }
  await page.close();
  r.erreurs = erreurs;
  return r;
}

const tel = await suivre({ largeur: 390, hauteur: 844, arrets: ARRETS, nom: '390x844' });
exiger('le match à cartes s\'ouvre du menu et s\'arrête', tel.arrets === ARRETS, `${tel.arrets} arrêts sur ${ARRETS}, ${tel.vus} regards sur la glace`);
exiger('sur la glace, rien d\'écrit', tel.vus > 50 && !tel.dedans.length, tel.dedans.length ? [...new Set(tel.dedans)].slice(0, 5).join(' | ') : `${tel.vus} regards`);
exiger('rien d\'écrit par-dessus la glace pendant le direct', !tel.dessus.length, [...new Set(tel.dessus)].slice(0, 4).join(' | '));
exiger('la ligne sous la glace dit ce qui s\'y passe', tel.forts.size >= 5, [...tel.forts].slice(0, 4).join(' | '));
exiger('la ligne garde sa hauteur d\'un moment à l\'autre', tel.hauts.size === 1, `${[...tel.hauts].join(', ')} px`);
informer('les sorts lus dans la ligne (un tir, une carte)', tel.sorts.length ? tel.sorts.join(' | ') : 'aucun croisé');
const rangees = t => t.rangees.map(x => `${x.entieres}/${x.n} [${x.ordre}]`).join(' · ');
exiger('à l\'arrêt, la rangée : chaque carte par son dos, deux entières au moins à 390 px', tel.rangees.length && tel.rangees.every(x => x.dos === x.n && x.entieres >= Math.min(2, x.n)), rangees(tel));
exiger('« Pas à cet arrêt » au bout de la rangée, et rien sous 12 px', tel.rangees.every(x => !x.ordre.includes('pas') || x.ordre.endsWith('pas')) && tel.rangees.every(x => !x.petits.length), tel.rangees.flatMap(x => x.petits).join(' | '));

// L'ordinateur : la même glace, la même règle (le premier arrêt tombe à 0:00 : le direct roule après lui).
const grand = await suivre({ largeur: 1440, hauteur: 900, arrets: 2, nom: '1440x900' });
exiger('à 1440 × 900, rien d\'écrit sur la glace ni par-dessus', grand.vus > 10 && !grand.dedans.length && !grand.dessus.length, `${grand.vus} regards ${[...new Set([...grand.dedans, ...grand.dessus])].slice(0, 3).join(' | ')}`);
// L'écran court : la glace debout y tient encore (la tranche 5 la couchera) ; elle ne porte rien non plus.
const court = await suivre({ largeur: 360, hauteur: 640, arrets: 2, nom: '360x640' });
exiger('à 360 × 640, rien d\'écrit sur la glace ni par-dessus', court.vus > 10 && !court.dedans.length && !court.dessus.length, `${court.vus} regards ${[...new Set([...court.dedans, ...court.dessus])].slice(0, 3).join(' | ')}`);
exiger('à 360 × 640 et 1440 × 900, la rangée : deux dos entiers au moins, rien sous 12 px', [...court.rangees, ...grand.rangees].every(x => x.dos === x.n && x.entieres >= Math.min(2, x.n) && !x.petits.length), `${rangees(court)} | ${rangees(grand)}`);
const erreurs = [...tel.erreurs, ...grand.erreurs, ...court.erreurs];
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 3).join(' | '));
await browser.close();
verdict('L\'arrêt et la glace, à l\'écran');
