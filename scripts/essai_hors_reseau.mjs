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
 * LA COUPURE EST CELLE DU SERVEUR (22 déc. 2026). `setOffline` et `ctx.route` ne touchent pas les demandes du service worker en
 * Playwright 1.47.2, celui du CI (en 1.62, oui) : la page était coupée, lui non. Les pages passent donc par un relais, ouvert
 * ici devant le serveur donné ; `couper` lui fait fermer toute connexion, pour la page comme pour le service worker.
 * `setOffline` reste, pour `navigator.onLine` et l'évènement `online`. Chaque coupure se prouve avant qu'on juge la suite.
 *
 *   node scripts/essai_hors_reseau.mjs http://localhost:8000 [dossier]      (deux à cinq minutes)
 */
import http from 'node:http';
import https from 'node:https';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { exiger, verdict } from './verdict.mjs';
import { LANCER, RAPIDE, auTournoi } from './lib/nouvelle_partie.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;
const SERVEUR = new URL(process.argv[2] || 'http://localhost:8000');
const DOSSIER = process.argv[3] || null;

/* Le relais : tout passe au serveur donné, ou rien. */
let ferme = false;
const fils = new Set();
const relais = http.createServer((q, r) => {
  const vers = (SERVEUR.protocol === 'https:' ? https : http).request(new URL(q.url, SERVEUR), { method: q.method, headers: { ...q.headers, host: SERVEUR.host } }, x => { r.writeHead(x.statusCode, x.headers); x.pipe(r); x.on('error', () => r.destroy()); });
  vers.on('error', () => r.destroy());
  r.on('close', () => vers.destroy());
  q.pipe(vers);
});
relais.on('connection', k => { if (ferme) { k.destroy(); return; } fils.add(k); k.on('error', () => {}); k.on('close', () => fils.delete(k)); });
await new Promise(r => relais.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${relais.address().port}${SERVEUR.pathname.replace(/\/$/, '')}`;
/* Coupe, et le prouve : deux adresses que rien ne garde, l'une par le service worker (s'il tient la page), l'autre, une saison,
   qu'il laisse à la page. Une réponse, même 404, et le réseau n'est pas coupé. */
async function couper(ctx, p, nom) {
  ferme = true; for (const k of fils) k.destroy();
  await ctx.setOffline(true);
  const e = await p.evaluate(async () => {
    const coupe = u => fetch(new URL(u, document.baseURI)).then(() => false, () => true);
    return { parLeServiceWorker: !!navigator.serviceWorker?.controller, page: await coupe('data/seasons/rien-ici.json'), autre: await coupe('rien-ici-hors-reseau') };
  });
  exiger(`${nom} : le réseau est vraiment coupé`, e.page && e.autre, JSON.stringify(e));
}
const rouvrir = async ctx => { ferme = false; await ctx.setOffline(false); };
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
  // LE TITRE SEUL (JP, 24 déc. 2026 : *Charge juste le menu?*) : le jeu ne vient qu'au bouton, et le bouton le dit.
  await p.waitForTimeout(1000);
  const jeu = () => p.evaluate(() => performance.getEntriesByType('resource').filter(r => /\/js\/(game|sim)\.js|\/data\//.test(r.name)).map(r => r.name.split('/').pop()));
  const avant = await jeu();
  exiger('le titre ne charge ni le jeu, ni le moteur, ni les données', menu && !avant.length, avant.join(' · '));
  await p.click('#menuDepart [data-menu="options"]');
  const occupe = await p.waitForSelector('#menuDepart [data-menu="options"][aria-busy="true"]', { timeout: 1500 }).then(() => true).catch(() => false);
  exiger('le bouton touché dit qu\'il charge', occupe);
  const ouvert = await p.waitForFunction(() => !document.querySelector('[aria-busy="true"]') && [...document.querySelectorAll('[role="dialog"], .modal')].some(x => x.checkVisibility()), null, { timeout: 20000 }).then(() => true).catch(() => false);
  exiger('le jeu venu, le geste se fait : les options s\'ouvrent', ouvert);
  await ctx.close();
}

for (const c of CAS) {
  // 1. coupé : le mot, Réessayer, Menu ; Menu ramène au menu. Un module absent : sans service worker, qui l'aurait peut-être gardé
  let ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: c.module ? 'block' : 'allow' });
  let p = await ctx.newPage();
  await ouvrirLeMenu(p); await c.avant(p);
  await couper(ctx, p, `${c.nom}, sans réseau`);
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
  await rouvrir(ctx); await ctx.close();

  // 2. coupé, puis le réseau revient : ça repart seul
  ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  p = await ctx.newPage();
  await ouvrirLeMenu(p); await c.avant(p);
  await couper(ctx, p, `${c.nom}, avant le retour du réseau`);
  await c.geste(p);
  await p.waitForTimeout(4000);
  // ce que la coupure a donné : le mot du réseau, ou le mode, si le service worker avait déjà tout gardé ; le Rogue, lui, n'a jamais ses saisons
  const pendant = { mot: (await lireMot(p, c.sansMot)).fenetre, ouvert: !!c.module && await p.evaluate(sel => !!document.querySelector(sel)?.checkVisibility(), c.reprise) };
  exiger(`${c.nom}, avant le retour du réseau : ${c.module ? 'le mot du réseau, ou le mode déjà gardé' : 'le mot du réseau'}`, pendant.mot || pendant.ouvert, JSON.stringify(pendant));
  await rouvrir(ctx);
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
    const { loadSeason, loadIndex, state } = await import(new URL('js/data.js', document.baseURI).href);
    if (!state.index) await loadIndex();   // au titre, le jeu n'est pas encore là
    const s = state.index.seasons;
    let n = 0; for (const x of s) n += await loadSeason(x).then(() => 1, () => 0);
    return { n, sur: s.length };
  });
  await lesSaisons(); await lesSaisons();
  await c.avant(p);
  await couper(ctx, p, `${c.nom}, tout gardé`);
  const saisons = await lesSaisons();
  exiger(`${c.nom} : réseau coupé, toutes les saisons se relisent de l'appareil`, saisons.n > 0 && saisons.n === saisons.sur, `${saisons.n} sur ${saisons.sur}`);
  await c.geste(p);
  const ouvert = await p.waitForFunction(sel => { const x = document.querySelector(sel); return !!x && x.checkVisibility() && [...x.querySelectorAll('button')].filter(y => y.checkVisibility()).length > 1; }, c.reprise, { timeout: 10000 }).then(() => true).catch(() => false);
  await p.waitForTimeout(500);
  const dit = (await lireMot(p, c.sansMot)).fenetre;
  if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/hors-reseau-${c.cle}-garde.png` });
  exiger(`${c.nom}, module et saisons gardés, réseau coupé : le mode s'ouvre, sans le mot du réseau`, garde && ouvert && !dit, JSON.stringify({ garde, ouvert, motDuReseau: dit }));
  await rouvrir(ctx); await ctx.close();
}
/*
 * 4. LE MODULE N'ÉTAIT PAS VENU, LE RÉSEAU REVIENT (22 déc. 2026). Le navigateur garde l'échec d'un `import()` : « Réessayer » et le
 * retour du réseau ne faisaient rien, il fallait recharger la page à la main. Sans service worker, qui cachait le défaut une
 * fois sur deux, chaque mode chargé à la demande doit s'ouvrir, et rien de gardé ne doit bouger. `seul` : par l'évènement du
 * réseau ; sinon par « Réessayer », l'évènement tu ; touché une fois encore hors réseau, il ne perd pas la page.
 */
const A_LA_DEMANDE = [
  { nom: 'Sur glace', facon: 'glace', module: 'sur-glace.js', la: '#glaceModal', deuxFois: true },
  { nom: 'Simulé', facon: 'exhibition', module: 'exhibition.js', la: '#exhibitionModal' },
  { nom: 'À cartes', facon: 'cartes', module: 'match-cartes.js', la: '#cartesModal' },
  { nom: 'le Rogue', bouton: '#menuDepart [data-menu="rogue"]', module: 'run-jeu.js', la: '#runModal' },
  { nom: 'le Rogue bêta', bouton: '#menuDepart [data-menu="beta"]', module: 'run-jeu.js', la: '#runModal' },
  // Sur table : l'écran « Nouvelle partie » d'abord, le réseau là ; c'est ensuite que ses modules se demandent
  { nom: 'Sur table, le match rapide', facon: 'table', module: 'table.js', la: '#tableModal .t-finir',
    dabord: async p => { await p.click('#menuDepart .placard[data-affiche="match"] [data-menu="nouvelle"]'); await p.waitForSelector('#partieModal', { state: 'visible', timeout: 60000 }); }, bouton: RAPIDE },
  // le repêchage demande une saison avant ses modules : eux seuls manquent (`coupe`)
  { nom: 'Sur table, le repêchage', facon: 'table', module: 'table.js', la: '.btn-sign', coupe: /\/js\/(table|tournoi|modes-table)\.js/,
    dabord: async p => { await p.click('#menuDepart .placard[data-affiche="match"] [data-menu="nouvelle"]'); await p.waitForSelector('#partieModal', { state: 'visible', timeout: 60000 }); await auTournoi(p); await p.click(LANCER); await p.waitForSelector('.choix-fermer[aria-label="Pas de préférence"]', { timeout: 60000 }); }, bouton: '.choix-fermer[aria-label="Pas de préférence"]' },
];
for (const c of A_LA_DEMANDE) for (const seul of c.deuxFois ? [true, false] : [!/table|exhibition/.test(c.facon)]) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  if (!seul) await ctx.addInitScript(() => window.addEventListener('online', e => e.stopImmediatePropagation(), true));
  const p = await ctx.newPage(), dit = `${c.nom}, module absent, ${seul ? 'le réseau revient' : '« Réessayer »'}`;
  await ouvrirLeMenu(p);
  // une partie du 82-0 commencée, gardée : elle doit se retrouver telle quelle
  await p.evaluate(async () => {
    const s = await import(new URL('js/sauvegardes.js', document.baseURI).href);
    s.nouvellePartie('saison'); s.ecrirePartieActive({ bonus: 'SAISON', roster: { C1: { id: 1, name: 'Témoin' } }, tirage: [] }, { etape: 'Repêchage 1/23' });
    globalThis.__premiere = true;
  });
  const parties = () => p.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k, v]) => /Témoin/.test(v)).sort()));
  const avant = await parties();
  if (c.facon) await p.click(`#menuDepart [data-facon="${c.facon}"]`);
  if (c.dabord) await c.dabord(p);
  if (c.coupe) await ctx.route(c.coupe, r => r.abort()); else await couper(ctx, p, dit);
  await p.click(c.bouton || `#menuDepart .placard[data-affiche="match"] [data-menu="${c.facon}"]`);
  const mot = await p.waitForSelector('#horsReseau [data-hr="encore"]', { timeout: 10000 }).then(() => true).catch(() => false);
  exiger(`${dit} : le mot du réseau d'abord`, mot);
  let reste = true;
  if (!seul && mot && !c.coupe) { await p.click('#horsReseau [data-hr="encore"]'); await p.waitForTimeout(1500); reste = await p.evaluate(() => !!globalThis.__premiere && !!document.querySelector('#horsReseau [data-hr="encore"]')).catch(() => false); }
  if (!seul && !c.coupe) exiger(`${dit} : touché encore hors réseau, la page et le mot restent`, reste);
  if (c.coupe) await ctx.unroute(c.coupe); else await rouvrir(ctx);
  if (!seul && mot && reste) await p.click('#horsReseau [data-hr="encore"]');
  const ouvert = await p.waitForFunction(sel => !document.querySelector('#horsReseau') && [...document.querySelectorAll(sel)].some(x => x.checkVisibility()), c.la, { timeout: 45000 }).then(() => true).catch(() => false);
  if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/hors-reseau-absent-${c.nom.replace(/\W+/g, '-')}-${seul ? 'seul' : 'bouton'}.png` });
  const copies = await p.evaluate(m => new Set(performance.getEntriesByType('resource').map(x => x.name).filter(x => x.includes('/js/' + m))).size, c.module);
  exiger(`${dit} : le mode s'ouvre, son module une seule fois`, ouvert && copies === 1, JSON.stringify({ ouvert, copies }));
  exiger(`${dit} : la partie commencée n'a pas bougé`, avant.length > 10 && await parties() === avant);
  await ctx.close();
}
await b.close();
relais.closeAllConnections(); relais.close();
verdict('Sans réseau, le visiteur neuf n\'est jamais coincé');
