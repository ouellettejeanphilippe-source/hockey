/*
 * SANS RÉSEAU, LE VISITEUR NEUF N'EST JAMAIS COINCÉ (la revue du 21 déc. 2026, jouée en ligne à 390 × 844, profil neuf). Le
 * menu chargé, le réseau coupé, puis un mode qu'on ouvre :
 *   — le Rogue, « Commencer » : il restait sur « 6 saisons sur 55… » sans bouton, et ne repartait pas au retour du réseau ;
 *   — Sur glace et Simulé : leur module, chargé au clic, ne venait pas, et l'écran restait noir.
 * Ce qu'on exige, pour chacun, dans un vrai Chromium (un profil neuf par cas) : en moins de dix secondes, un mot qui dit
 * le réseau, « Réessayer » et « Menu » ; « Menu » ramène au menu ; et, rouvert hors réseau, le mode repart SEUL quand le
 * réseau revient.
 *
 * DEUX ISSUES, CHACUNE FORCÉE (22 déc. 2026). Le service worker garde les modules quelques instants après le premier
 * chargement. S'il finissait avant la coupure et que les saisons tirées au sort étaient parmi les dix de data/seed.json, Sur
 * glace s'ouvrait normalement, et ce juge, qui attendait « Pas de réseau », rougissait au hasard. Le module absent se juge
 * donc sans service worker (`module`) ; l'autre issue a son propre cas : le module et toutes les saisons gardés, on coupe, et
 * le mode doit s'ouvrir. Le Rogue garde son service worker : ce sont les saisons qui lui manquent, et il ne les garde jamais.
 *
 *   node scripts/essai_hors_reseau.mjs http://localhost:8000 [dossier]      (une à deux minutes)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { exiger, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;
const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
const b = await chromium.launch();

const CAS = [
  { nom: 'le Rogue, à « Commencer »', cle: 'rogue',
    avant: async p => { await p.click('#menuDepart [data-menu="rogue"]'); await p.waitForSelector('#runModal [data-a="prendre-coach"]', { timeout: 60000 }); await p.waitForTimeout(1200); },
    geste: p => p.tap('#runModal [data-a="prendre-coach"]'),
    reprise: '#runModal .rn-hud, #runModal [data-a]:not([data-a="quitter"]):not([data-a="reessayer"])', sansMot: '#runModal .rn-hors-reseau' },
  { nom: 'Sur glace', cle: 'glace',
    avant: async p => { await p.click('#menuDepart [data-facon="glace"]'); },
    geste: p => p.click('#menuDepart .placard[data-affiche="match"] [data-menu="glace"]'),
    reprise: '#glaceModal', sansMot: '#horsReseau', module: 'js/sur-glace.js' },
  { nom: 'Simulé', cle: 'simule',
    avant: async p => { await p.click('#menuDepart [data-facon="exhibition"]'); },
    geste: p => p.click('#menuDepart .placard[data-affiche="match"] [data-menu="exhibition"]'),
    reprise: '#exhibitionModal', sansMot: '#horsReseau', module: 'js/exhibition.js' },
];
/* La fenêtre du réseau (sansMot, ou le Rogue entier) : visible, elle dit le réseau et porte ses deux boutons. */
const lireMot = (p, sel) => p.evaluate(s => {
  const d = [...document.querySelectorAll(s)].find(x => x.checkVisibility()), ici = d && (d.closest('#runModal') || d);
  const vis = ici ? [...ici.querySelectorAll('button')].filter(x => x.checkVisibility()).map(x => x.textContent.trim()) : [];
  return { fenetre: !!d, reessayer: vis.includes('Réessayer'), menu: vis.includes('Menu'), reseau: !!d && /réseau/i.test(d.innerText) };
}, sel);
const ouvrirLeMenu = async p => { await p.goto(BASE + '/'); await p.waitForSelector('#menuDepart', { state: 'visible', timeout: 30000 }); await p.waitForTimeout(1500); };

// 0. LE CHARGEMENT LENT (la 4G de la revue) : chaque donnée met deux secondes ; tant que le titre n'est pas là, ni l'en-tête
// du 82-0 (« 0 / 23 signés ») ni ses onglets ne se voient.
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.route(/\/data\//, async r => { await new Promise(x => setTimeout(x, 2000)); await r.continue(); });
  const p = await ctx.newPage();
  await p.goto(BASE + '/', { waitUntil: 'commit' });
  const vus = new Set(); let menu = false;
  for (const t0 = Date.now(); Date.now() - t0 < 40000 && !menu;) {
    const e = await p.evaluate(() => {
      const vu = id => { const x = document.getElementById(id); if (!x || !x.checkVisibility({ visibilityProperty: true })) return ''; const r = x.getBoundingClientRect(); return r.height > 0 && x.innerText.trim() ? x.innerText.replace(/\s+/g, ' ').slice(0, 60) : ''; };
      const m = document.getElementById('menuDepart');
      // avant la feuille de style, le navigateur ne peint rien (elle bloque le rendu) : rien à juger
      if (![...document.styleSheets].some(s => s.href && s.href.includes('style.css'))) return { menu: false, tete: '', nav: '' };
      return { menu: !!m && m.checkVisibility(), tete: vu('topbar'), nav: vu('navbar') };
    }).catch(() => ({}));
    menu = !!e.menu;
    if (!menu) { if (e.tete) vus.add('en-tête : ' + e.tete); if (e.nav) vus.add('onglets : ' + e.nav); }
    await p.waitForTimeout(150);
  }
  if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/hors-reseau-lent-titre.png` });
  exiger('chargement lent : le titre vient', menu);
  exiger('chargement lent : rien du 82-0 (en-tête, onglets) ne se voit avant le titre', menu && !vus.size, [...vus].slice(0, 2).join(' · '));
  await ctx.close();
}

for (const c of CAS) {
  // 1. coupé : le mot, Réessayer, Menu ; Menu ramène au menu. Un module absent : sans service worker, qui l'aurait peut-être gardé
  let ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: c.module ? 'block' : 'allow' });
  let p = await ctx.newPage();
  await ouvrirLeMenu(p); await c.avant(p);
  await ctx.setOffline(true);
  await c.geste(p);
  const t0 = Date.now();
  let mot = null;
  while (Date.now() - t0 < 10000) { mot = await lireMot(p, c.sansMot); if (mot.fenetre && mot.reessayer && mot.menu && mot.reseau) break; await p.waitForTimeout(400); }
  if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/hors-reseau-${c.cle}.png` });
  exiger(`${c.nom}, sans réseau : en moins de dix secondes, le mot du réseau, « Réessayer » et « Menu »`, mot.fenetre && mot.reessayer && mot.menu && mot.reseau, `${((Date.now() - t0) / 1000).toFixed(1)} s · ${JSON.stringify(mot)}`);
  let auMenu = false;
  if (mot.fenetre && mot.menu) {
    await p.evaluate(s => { const d = [...document.querySelectorAll(s)].find(x => x.checkVisibility()), ici = d.closest('#runModal') || d; [...ici.querySelectorAll('button')].find(y => y.textContent.trim() === 'Menu').click(); }, c.sansMot);
    auMenu = await p.waitForSelector('#menuDepart', { state: 'visible', timeout: 5000 }).then(() => true).catch(() => false);
  }
  exiger(`${c.nom}, sans réseau : « Menu » ramène au menu`, auMenu);
  await ctx.close();

  // 2. coupé, puis le réseau revient : ça repart seul
  ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  p = await ctx.newPage();
  await ouvrirLeMenu(p); await c.avant(p);
  await ctx.setOffline(true);
  await c.geste(p);
  await p.waitForTimeout(4000);
  await ctx.setOffline(false);
  const repart = await p.waitForFunction(([sel, sans]) => !!document.querySelector(sel) && !document.querySelector(sans) && ![...document.querySelectorAll('button')].some(x => x.checkVisibility() && x.textContent.trim() === 'Réessayer'), [c.reprise, c.sansMot], { timeout: 90000 }).then(() => true).catch(() => false);
  exiger(`${c.nom} : le réseau revenu, ça repart seul`, repart);
  await ctx.close();

  // 3. le module et les saisons déjà gardés, puis coupé : le mode s'ouvre, sans le mot du réseau
  if (!c.module) continue;
  ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  p = await ctx.newPage();
  await ouvrirLeMenu(p);
  // le service worker n'est actif qu'une fois tous ses fichiers demandés (sw.js, `install`) ; il tient la page, et le module est là
  const garde = await p.waitForFunction(async m => navigator.serviceWorker.controller?.state === 'activated' && !!(await caches.match(m)), c.module, { timeout: 60000, polling: 250 }).then(() => true).catch(() => false);
  exiger(`${c.nom} : le service worker garde ${c.module}`, garde);
  // toutes les saisons, par le chargeur du jeu (le mode en tire au sort) ; la seconde passe les relit, donc attend leur écriture
  const lesSaisons = () => p.evaluate(async () => {
    const { loadSeason, state } = await import(new URL('js/data.js', document.baseURI).href), s = state.index.seasons;
    let n = 0; for (const x of s) n += await loadSeason(x).then(() => 1, () => 0);
    return { n, sur: s.length };
  });
  await lesSaisons(); await lesSaisons();
  await c.avant(p);
  await ctx.setOffline(true);
  const saisons = await lesSaisons();
  exiger(`${c.nom} : réseau coupé, toutes les saisons se relisent de l'appareil`, saisons.n > 0 && saisons.n === saisons.sur, `${saisons.n} sur ${saisons.sur}`);
  // une adresse que rien ne garde passe par le service worker : si elle répond, même 404, le réseau n'est pas coupé
  const coupe = await p.evaluate(() => fetch('rien-ici-hors-reseau').then(() => false, () => true));
  await c.geste(p);
  const ouvert = await p.waitForFunction(sel => { const x = document.querySelector(sel); return !!x && x.checkVisibility() && [...x.querySelectorAll('button')].filter(y => y.checkVisibility()).length > 1; }, c.reprise, { timeout: 10000 }).then(() => true).catch(() => false);
  await p.waitForTimeout(500);
  const dit = (await lireMot(p, c.sansMot)).fenetre;
  if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/hors-reseau-${c.cle}-garde.png` });
  exiger(`${c.nom}, module et saisons gardés, réseau coupé : le mode s'ouvre, sans le mot du réseau`, garde && coupe && ouvert && !dit, JSON.stringify({ coupe, ouvert, motDuReseau: dit }));
  await ctx.close();
}
await b.close();
verdict('Sans réseau, le visiteur neuf n\'est jamais coincé');
