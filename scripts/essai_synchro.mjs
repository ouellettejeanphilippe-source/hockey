/*
 * LA SAUVEGARDE D'UN APPAREIL À L'AUTRE, AU DOIGT (js/synchro.js, js/menu.js ; JP, 25 nov. 2026 : *Github sync*, *toute
 * seule*). Dans Chromium, deux appareils — un téléphone à 390 × 844 et un ordinateur à 1280 × 800, chacun son stockage — et
 * un faux GitHub tenu par ce script (aucun appel ne sort d'ici) :
 *
 *   1. le menu porte « D'un appareil à l'autre » ; tant qu'on n'a rien branché, rien ne part chez GitHub ;
 *   2. la fenêtre du jeton : un champ étiqueté, un refus de GitHub dit sous le champ, la fenêtre reste ouverte ;
 *   3. le bon jeton crée la sauvegarde (un Gist secret, sans le jeton dedans) et le menu se dit à jour ;
 *   4. l'ordinateur, vierge, la reçoit dès qu'on le branche, et sa page se recharge sur elle ;
 *   5. ce qu'on joue là-bas arrive ici à l'ouverture du jeu, sans rien toucher ;
 *   6. les deux ont avancé : le menu montre les deux et rien ne s'écrase avant qu'on choisisse ;
 *   7. quitter la page envoie ce qui a bougé ; débrancher oublie le jeton ;
 *   9. la saison de Sur glace et ses bannières suivent, jamais en coupant un match, et un soir ne compte qu'une fois ;
 *   8. rien ne déborde ni au téléphone ni à l'ordinateur, chaque cible fait 44, aucune erreur de page.
 *
 * La règle elle-même (qui gagne, le réseau qui tombe, une version plus récente) a son juge sans navigateur : `check_synchro`.
 *
 *   node scripts/essai_synchro.mjs http://localhost:8000 [dossier]       (une quinzaine de secondes ; deux captures dans le dossier)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { exiger, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;

const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || 'scripts';
const FICHIER = 'cap82-sauvegarde.json', JETON = 'ghp_essai';

/* ---------- le faux GitHub ---------- */
const github = { gists: new Map(), appels: [], no: 0 };
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, PATCH, OPTIONS' };
async function repondre(route) {
  const req = route.request(), methode = req.method(), chemin = new URL(req.url()).pathname;
  const rendre = (status, data) => route.fulfill({ status, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify(data) });
  if (methode === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
  github.appels.push(`${methode} ${chemin}`);
  if (req.headers().authorization !== `Bearer ${JETON}`) return rendre(401, { message: 'Bad credentials' });
  const corps = req.postData() ? JSON.parse(req.postData()) : null;
  if (methode === 'GET' && chemin === '/gists') return rendre(200, [...github.gists.values()].map(g => ({ id: g.id, files: Object.fromEntries(Object.keys(g.files).map(n => [n, { filename: n }])) })));
  if (methode === 'POST' && chemin === '/gists') {
    const g = { id: `g${++github.no}`, public: corps.public, files: Object.fromEntries(Object.entries(corps.files).map(([n, f]) => [n, { content: f.content, truncated: false }])) };
    github.gists.set(g.id, g);
    return rendre(201, g);
  }
  const g = github.gists.get(chemin.replace('/gists/', ''));
  if (!g) return rendre(404, { message: 'Not Found' });
  if (methode === 'PATCH') for (const [n, f] of Object.entries(corps.files)) g.files[n] = { content: f.content, truncated: false };
  return rendre(200, g);
}
/* La sauvegarde en ligne, lue comme le jeu la lit : ses clés compressées (`gz`) rendues en clair. */
const enLigne = () => {
  const g = [...github.gists.values()][0];
  if (!g) return null;
  const s = JSON.parse(g.files[FICHIER].content);
  return s.gz ? { ...s, cles: JSON.parse(gunzipSync(Buffer.from(s.gz, 'base64')).toString('utf8')) } : s;
};
const runsEnLigne = () => { const s = enLigne(); return s ? JSON.parse(s.cles.cap82_rogue).runs : null; };

/* ---------- deux appareils ---------- */
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const erreurs = [];
async function appareil(viewport, userAgent) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, userAgent });
  await ctx.route('https://api.github.com/**', repondre);
  const page = await ctx.newPage();
  page.on('pageerror', e => erreurs.push(e.message));
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#menuDepart .menu-synchro-corps');
  return page;
}
/* « Jouer » : une run de plus au méta, écrit comme le jeu l'écrit (ses autres champs restent : une clé réécrite à sa façon se
   relirait au démarrage, et l'appareil se croirait changé). */
const jouer = (page, runs) => page.evaluate(n => { const m = JSON.parse(localStorage.getItem('cap82_rogue') || '{}'); localStorage.setItem('cap82_rogue', JSON.stringify({ ...m, runs: n, ecussons: n * 10 })); }, runs);
const runsIci = page => page.evaluate(() => JSON.parse(localStorage.getItem('cap82_rogue') || '{}').runs);
const motDe = page => page.textContent('#menuDepart .menu-synchro-corps .ms-mot');
const geste = (page, quoi) => page.click(`#menuDepart [data-synchro="${quoi}"]`);
const aJour = page => page.waitForFunction(() => /À jour/.test((document.querySelector('#menuDepart .menu-synchro-corps .ms-mot') || {}).textContent || ''), null, { timeout: 10000 });
const brancher = async (page, jeton) => { await page.fill('#synchroJeton', jeton); await page.click('#synchroForm [type="submit"]'); };
/* Ce qui déborde de la page, et les cibles de la section et de la fenêtre qui font moins de 44. */
const mesures = page => page.evaluate(() => {
  const petites = [...document.querySelectorAll('.menu-synchro button, #synchroModal :is(button, a, input)')].filter(el => el.offsetParent).map(el => ({ r: el.getBoundingClientRect(), t: (el.textContent || el.id).trim().slice(0, 24) }))
    .filter(x => x.r.height < 43.5 || x.r.width < 43.5 || x.r.left < 0 || x.r.right > innerWidth + 0.5).map(x => `${x.t} ${Math.round(x.r.width)}×${Math.round(x.r.height)}`);
  return { deborde: document.documentElement.scrollWidth - innerWidth, petites };
});

/* ---------- 1 à 3 : le téléphone ---------- */
const A = await appareil({ width: 390, height: 844 }, 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15');
exiger('le menu porte « D\'un appareil à l\'autre », et tant qu\'on n\'a rien branché rien ne part chez GitHub', /GitHub/.test(await motDe(A)) && await A.isVisible('#menuDepart [data-synchro="ouvrir"]') && github.appels.length === 0, `${github.appels.length} appel`);
await jouer(A, 2);
await A.reload({ waitUntil: 'networkidle' });
await A.waitForSelector('#menuDepart .menu-synchro-corps');
await A.locator('#menuDepart .menu-synchro').scrollIntoViewIfNeeded();
await geste(A, 'ouvrir');
await A.waitForSelector('#synchroModal', { state: 'visible' });
const champ = await A.evaluate(() => { const i = document.getElementById('synchroJeton'), l = document.querySelector('label[for="synchroJeton"]'); return { etiquette: !!l && l.textContent.trim().length > 0, type: i.type, corrige: i.spellcheck, taille: parseFloat(getComputedStyle(i).fontSize), lien: document.querySelector('#synchroForm a').href }; });
exiger('la fenêtre du jeton : un champ étiqueté, masqué, sans correcteur, à 16 px (le téléphone ne zoome pas), et le lien qui crée le jeton au seul droit « gist »', champ.etiquette && champ.type === 'password' && champ.corrige === false && champ.taille >= 16 && /github\.com\/settings\/tokens\/new\?scopes=gist/.test(champ.lien), JSON.stringify(champ));
let m = await mesures(A);
exiger('… au téléphone, rien ne déborde et chaque cible fait 44', m.deborde <= 0 && !m.petites.length, `déborde de ${m.deborde} px ; ${m.petites.join(', ') || 'toutes de 44'}`);
await A.waitForTimeout(400);                       // la feuille finit d'entrer
await A.screenshot({ path: `${DOSSIER}/essai-synchro-jeton.png` });
await brancher(A, 'ghp_faux');
await A.waitForFunction(() => /refuse/.test(document.querySelector('#synchroForm .synchro-mot').textContent));
exiger('un jeton que GitHub refuse : le mot sous le champ, la fenêtre reste ouverte, rien n\'est gardé ni créé', await A.isVisible('#synchroModal') && !github.gists.size && !(await A.evaluate(() => (localStorage.getItem('cap82_synchro') || '').includes('ghp_'))), await A.textContent('#synchroForm .synchro-mot'));
await brancher(A, JETON);
await A.waitForSelector('#synchroModal', { state: 'hidden' });
await aJour(A);
const g = [...github.gists.values()][0];
exiger('le bon jeton crée la sauvegarde : un Gist secret, sans le jeton dedans, et le menu se dit à jour', github.gists.size === 1 && g.public === false && !g.files[FICHIER].content.includes(JETON) && runsEnLigne() === 2 && /un iPhone/.test(enLigne().appareil.nom), await motDe(A));

/* ---------- 4 : l'ordinateur, vierge ---------- */
const B = await appareil({ width: 1280, height: 800 }, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36');
await geste(B, 'ouvrir');
await B.waitForSelector('#synchroModal', { state: 'visible' });
m = await mesures(B);
exiger('à l\'ordinateur non plus, rien ne déborde', m.deborde <= 0 && !m.petites.length, `déborde de ${m.deborde} px ; ${m.petites.join(', ') || 'toutes de 44'}`);
// le vrai rechargement (`load`) : la fenêtre qui s'ouvre pousse une entrée d'historique, que `waitForNavigation` prend pour lui
await Promise.all([B.waitForEvent('load'), brancher(B, JETON)]);
await B.waitForLoadState('networkidle');
await B.waitForSelector('#menuDepart .menu-synchro-corps');
exiger('l\'ordinateur, vierge, reçoit la sauvegarde dès qu\'on le branche : sa page se recharge sur elle, le menu dit d\'où elle vient', await runsIci(B) === 2 && /reçue d'un iPhone/.test(await motDe(B)) && /2 runs/.test(await B.textContent('#menuDepart .placard[data-affiche="rogue"]')), await motDe(B));
await B.screenshot({ path: `${DOSSIER}/essai-synchro-recue.png` });

/* ---------- 5 : on joue là-bas, on ouvre ici ---------- */
await jouer(B, 3);
await geste(B, 'synchroniser');
await aJour(B);
exiger('ce qu\'on joue à l\'ordinateur part en ligne', runsEnLigne() === 3, `${runsEnLigne()} runs en ligne`);
await A.reload();
await A.waitForFunction(() => JSON.parse(localStorage.getItem('cap82_rogue') || '{}').runs === 3 && !!document.querySelector('#menuDepart .placard[data-affiche="rogue"]'), null, { timeout: 15000 });
await A.waitForLoadState('networkidle');
exiger('… et arrive au téléphone à l\'ouverture du jeu, sans rien toucher : le menu montre la run reçue', /3 runs/.test(await A.textContent('#menuDepart .placard[data-affiche="rogue"]')), await motDe(A));

/* ---------- 6 : les deux avancent ---------- */
await jouer(A, 4);
await jouer(B, 5);
await geste(B, 'synchroniser');
await aJour(B);
await A.locator('#menuDepart .menu-synchro').scrollIntoViewIfNeeded();
await geste(A, 'synchroniser');
await A.waitForSelector('#menuDepart .ms-choix');
const choix = await A.$$eval('#menuDepart .ms-choix button', bs => bs.map(b => b.textContent.replace(/\s+/g, ' ').trim()));
exiger('les deux ont avancé : le menu montre les deux, ce que chacune porte et d\'où vient l\'autre, et rien ne s\'écrase', choix.length === 2 && /d'ici.*4 runs/.test(choix[0]) && /PC Windows.*5 runs/.test(choix[1]) && runsEnLigne() === 5 && await runsIci(A) === 4, choix.join(' | '));
m = await mesures(A);
exiger('… le choix tient au téléphone, chaque sauvegarde un bouton de 44 au moins', m.deborde <= 0 && !m.petites.length, `déborde de ${m.deborde} px ; ${m.petites.join(', ') || 'toutes de 44'}`);
await A.screenshot({ path: `${DOSSIER}/essai-synchro-conflit.png` });
await geste(A, 'ici');
await aJour(A);
exiger('« celle d\'ici » part en ligne', runsEnLigne() === 4 && await runsIci(A) === 4, `${runsEnLigne()} runs en ligne`);

/* ---------- 7 : quitter la page envoie ; débrancher ---------- */
await jouer(A, 6);
await A.evaluate(() => { Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
await A.waitForFunction(() => /À jour|Des changements/.test(document.querySelector('#menuDepart .ms-mot').textContent));
for (let i = 0; i < 50 && runsEnLigne() !== 6; i++) await A.waitForTimeout(100);
exiger('ce qui a bougé part tout seul quand la page se cache', runsEnLigne() === 6, `${runsEnLigne()} runs en ligne`);
/* ---------- 7 bis : le code QR qui branche l'appareil suivant (JP, 3 déc. 2026) ---------- */
await A.evaluate(() => { Object.defineProperty(document, 'visibilityState', { get: () => 'visible', configurable: true }); });
await aJour(A);
await geste(A, 'qr');
await A.waitForSelector('#synchroQrModal', { state: 'visible' });
await A.waitForTimeout(400);
const qr = await A.evaluate(() => {
  const b = document.getElementById('synchroQr'), r = b.getBoundingClientRect(), svg = b.querySelector('svg'), x = document.getElementById('closeSynchroQrBtn').getBoundingClientRect();
  return { svg: !!svg, nom: svg ? svg.getAttribute('aria-label') : '', modules: svg ? svg.viewBox.baseVal.width : 0, l: r.width, h: r.height, dedans: r.left >= 8 && r.right <= innerWidth - 8, fond: svg ? getComputedStyle(svg.querySelector('rect')).fill : '', fermer: Math.min(x.width, x.height), deborde: document.documentElement.scrollWidth - innerWidth };
});
exiger('branché, le menu offre le code QR : un carré blanc nommé, lisible au téléphone (4 px le module au moins), rien ne déborde, le ✕ fait 44', qr.svg && qr.nom.length > 0 && Math.abs(qr.l - qr.h) < 1 && qr.l / qr.modules >= 4 && qr.dedans && qr.fond === 'rgb(255, 255, 255)' && qr.fermer >= 43.5 && qr.deborde <= 0, JSON.stringify(qr));
await A.screenshot({ path: `${DOSSIER}/essai-synchro-qr.png` });
await A.click('#closeSynchroQrBtn');
await A.waitForSelector('#synchroQrModal', { state: 'hidden' });
exiger('… fermée, la fenêtre ne garde pas le code (il porte le jeton)', await A.evaluate(() => document.getElementById('synchroQr').childElementCount === 0));
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, userAgent: 'Mozilla/5.0 (Linux; Android 14)' });
  await ctx.route('https://api.github.com/**', repondre);
  const C = await ctx.newPage();
  C.on('pageerror', e => erreurs.push(e.message));
  await C.goto(`${BASE}/#brancher=${JETON}`, { waitUntil: 'networkidle' });
  await C.waitForSelector('#menuDepart .menu-synchro-corps');
  await aJour(C);
  exiger('un troisième appareil ouvre le lien du code : branché sans rien coller, la sauvegarde reçue, le jeton effacé de l\'adresse', await runsIci(C) === 6 && !C.url().includes('brancher') && !C.url().includes(JETON) && await C.evaluate(() => (localStorage.getItem('cap82_synchro') || '').includes('ghp_')), `${await runsIci(C)} runs ; ${C.url()}`);
  await ctx.close();
}
/* ---------- 9 : la saison de Sur glace et ses bannières (JP, 31 déc. 2026, sur carte : « Ta saison sur tous tes appareils ») ---------- */
{
  const cl = (p, s) => p.evaluate(x => { const b = document.querySelector(x); if (!b || b.disabled) throw new Error(`pas de bouton ${x}`); b.click(); }, s);
  const sur = (p, x) => p.waitForSelector(`.sg-accueil[data-pas="${x}"]`, { timeout: 30000 });
  const glace = async p => { await p.goto(BASE); await p.waitForSelector('[data-menu="glace"]', { state: 'attached' }); await cl(p, '[data-menu="glace"]'); await sur(p, 'menu'); };
  const tiens = p => p.evaluate(() => (JSON.parse(localStorage.getItem('cap82_glace_saison') || 'null') || { tiens: [] }).tiens.length);
  const soirs = (p, n) => p.evaluate(async n => {
    const { jouerLeSoir } = await import('./js/glace-saison.js'), T = JSON.parse(localStorage.getItem('cap82_glace_saison'));
    for (let i = 0; i < n; i++) jouerLeSoir(T, { pour: 4, contre: 2 });
    localStorage.setItem('cap82_glace_saison', JSON.stringify(T));
  }, n);
  const envoyer = async p => { await p.goto(BASE); await p.waitForSelector('#menuDepart .menu-synchro-corps'); await aJour(p); await geste(p, 'synchroniser').catch(() => {}); await aJour(p); };
  const prete = { periode: 60, dejaJoue: true, vibration: false, A: { saison: '1976-77', club: 'MTL' }, B: { saison: '1976-77', club: 'BOS' } };
  await A.evaluate(c => localStorage.setItem('cap82_glace', JSON.stringify(c)), { ...prete, bannieres: [{ club: 'MTL', annee: '1970-71', graine: 'vieille' }] });
  await B.evaluate(c => localStorage.setItem('cap82_glace', JSON.stringify(c)), { ...prete, A: { saison: '1984-85', club: 'EDM' } });
  await glace(A); await cl(A, '[data-sg="saison"]'); await sur(A, 'choix'); await cl(A, '[data-sg="commencer-saison"]'); await sur(A, 'saison');
  await soirs(A, 3); await envoyer(A);
  await B.goto(BASE); await B.waitForFunction(() => !!localStorage.getItem('cap82_glace_saison'), null, { timeout: 15000 }); await B.waitForLoadState('networkidle');
  await glace(B); await cl(B, '[data-sg="saison"]'); await sur(B, 'saison');
  const vu = await B.evaluate(() => ({ texte: document.querySelector('.sg-accueil').innerText, c: JSON.parse(localStorage.getItem('cap82_glace')) }));
  exiger('la saison commencée au téléphone continue à l\'ordinateur, au même soir, avec ton club et ta vieille bannière', await tiens(B) === 3 && /Match 4/i.test(vu.texte) && vu.c.A.club === 'MTL' && vu.c.avantSaison.A.club === 'EDM' && vu.c.bannieres.length === 1, vu.texte.replace(/\s+/g, ' ').slice(0, 90));
  await B.screenshot({ path: `${DOSSIER}/essai-synchro-saison.png` });
  // l'ordinateur est en plein match du 4e soir ; le téléphone le joue et l'envoie
  await cl(B, '[data-sg="match"]'); await B.waitForSelector('.sg-rideau:not([hidden]) [data-rideau]', { timeout: 30000 }); await cl(B, '[data-rideau]'); await B.waitForTimeout(400);
  await soirs(A, 1); await envoyer(A);
  await B.evaluate(() => { globalThis.pasRecharge = true; document.dispatchEvent(new Event('visibilitychange')); });
  await B.waitForTimeout(1500);
  exiger('… une saison reçue en plein match attend : la page ne se recharge pas', await B.evaluate(() => globalThis.pasRecharge === true && !!document.getElementById('glaceModal')) && await tiens(B) === 3);
  await cl(B, '[data-sg="pause"]');
  await B.evaluate(async () => {
    const { figer, degeler } = await import('./js/physique.js'), g = JSON.parse(localStorage.getItem('cap82_glace_match')), e = degeler(g.etat, () => ({}));
    Object.assign(e.match, { periode: 3, reste: 0.5, pointage: { A: 9, B: 1 } }); g.etat = figer(e);
    globalThis.addEventListener('pagehide', () => localStorage.setItem('cap82_glace_match', JSON.stringify(g)));
  });
  await B.goto(BASE); await B.waitForFunction(() => JSON.parse(localStorage.getItem('cap82_glace_saison')).tiens.length === 4, null, { timeout: 15000 }); await B.waitForLoadState('networkidle');
  await glace(B); await cl(B, '[data-sg="reprendre"]'); await B.waitForSelector('[data-pause="reprendre"]', { timeout: 30000 }); await cl(B, '[data-pause="reprendre"]');
  await B.waitForSelector('[data-fin="saison"]', { timeout: 60000 });
  exiger('… et ce soir-là, déjà joué au téléphone, ne compte pas deux fois', await tiens(B) === 4 && /Ta saison a avancé/.test(await B.textContent('[data-fin="saison"]')) && await B.evaluate(() => JSON.parse(localStorage.getItem('cap82_glace_saison')).tiens.every(x => x.bp !== 9)), `${await tiens(B)} soirs`);
  await B.goto(BASE); await B.waitForSelector('#menuDepart .menu-synchro-corps'); await aJour(B);
}

await geste(A, 'debrancher');
exiger('débrancher se confirme (un deuxième toucher)', /Débrancher \?/.test(await A.textContent('#menuDepart [data-synchro="debrancher"]')) && await A.evaluate(() => (localStorage.getItem('cap82_synchro') || '').includes('ghp_')));
await geste(A, 'debrancher');
await A.waitForSelector('#menuDepart [data-synchro="ouvrir"]');
exiger('… puis oublie le jeton ; la partie reste ici, la sauvegarde reste en ligne', !(await A.evaluate(() => (localStorage.getItem('cap82_synchro') || '').includes('ghp_'))) && await runsIci(A) === 6 && github.gists.size === 1);

exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 3).join(' | '));
await browser.close();
verdict();
