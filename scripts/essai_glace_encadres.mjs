/*
 * LES ENCADRÉS ET LA PRÉSENTATION À L'ÉCRAN, SUR GLACE (JP, 22 déc. 2026 ; docs/decisions.md). Un vrai Chromium en téléphone,
 * le vrai jeu : un match gardé est avancé par l'IA jusqu'à un arrêt (ou jusqu'à un moment de jeu), puis repris.
 *
 *   1. la présentation : les deux écussons chargés, les deux gardiens, rien ne sort ni ne déborde ; elle se ferme seule, plus
 *      vite la deuxième fois, et un toucher la passe sans geste de jeu ;
 *   2. un gros encadré à l'arrêt, debout à une main, debout à deux mains, couché ; une ligne en jeu : à chaque image, il ne
 *      touche ni un joueur, ni la rondelle, ni le radar, ni un bouton, ni le tableau ; rien ne se coupe ; 14 px au moins ;
 *   3. le gros est parti quand la rondelle tombe ; un toucher sur la place d'un encadré arrive au jeu ;
 *   4. le réglage « Encadrés » fermé : aucun ; les boutons déplacés sur sa place : aucun gros.
 *
 *   node scripts/essai_glace_encadres.mjs http://localhost:8000 [dossier]     (deux minutes ; Playwright ; `CHROMIUM` : un autre)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8000', DOSSIER = process.argv[3] || null;
if (DOSSIER) mkdirSync(DOSSIER, { recursive: true });
const b = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const erreurs = [], DEBOUT = { width: 390, height: 844 }, COUCHE = { width: 844, height: 390 };
const CLUBS = { A: { saison: '1984-85', club: 'EDM' }, B: { saison: '1976-77', club: 'MTL' } };

async function ouvrir(p, reglages) {
  await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(r => { localStorage.setItem('cap82_glace', JSON.stringify(r)); document.querySelector('[data-menu="glace"]').click(); }, reglages);
  await p.waitForSelector('.sg-accueil', { timeout: 30000 });
  await p.waitForTimeout(300);
}
async function lancer(p) {
  for (const pas of ['trios', 'match']) { await p.evaluate(() => document.querySelector('[data-sg="avance"]').click()); await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`); }
  await p.evaluate(() => document.querySelector('[data-sg="match"]').click());
  await p.waitForTimeout(200);
  await p.evaluate(() => { const n = document.querySelector('[data-sg="match"][data-v="efface"]'); if (n) n.click(); });   // un match gardé d'avant
  await p.waitForSelector('.sg-rideau:not([hidden]) [data-rideau]', { timeout: 30000 });
}
async function page(ecran) {
  const ctx = await b.newContext({ viewport: ecran, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { globalThis.__sgMesure = []; globalThis.__sgEncadres = true; });
  const p = await ctx.newPage();
  p.on('pageerror', e => erreurs.push(String(e)));
  return { ctx, p };
}
const reglages = (ecran, plus) => ({ camera: ecran.width > ecran.height ? 'tele' : '94', periode: 120, deuxMinutes: true, domicile: 'eux', mains: 'une', ...CLUBS, ...plus });
const photo = (p, nom) => (DOSSIER ? p.screenshot({ path: `${DOSSIER}/${nom}.png` }) : null);

/* ---------- la présentation ---------- */
for (const [ou, ecran] of [['debout', DEBOUT], ['debout à 320', { width: 320, height: 568 }], ['couché', COUCHE], ['couché à 640', { width: 640, height: 360 }]]) {
  const { ctx, p } = await page(ecran);
  await ouvrir(p, reglages(ecran));
  await lancer(p);
  const debut = Date.now();
  await p.waitForTimeout(700); await photo(p, `presentation-${ou.replace(/ à /, '-')}`);
  const S = await p.evaluate(() => {
    const R = document.querySelector('.sg-rideau'), fautes = [], r = n => n.getBoundingClientRect();
    for (const n of R.querySelectorAll('section, h2, .sg-pres-ecu, .sg-pres-g b, .sg-pres small, .sg-pres-trio, .btn')) {
      const q = r(n);
      if (q.left < -1 || q.top < -1 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1) fautes.push(`${n.className || n.tagName} sort de l'écran`);
      if (n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== 'inline') fautes.push(`« ${n.textContent} » déborde`);
      if (n.matches('small, p, b, h2') && parseFloat(getComputedStyle(n).fontSize) < 14) fautes.push(`« ${n.textContent} » sous 14 px`);
    }
    const s = [...R.querySelectorAll('section')].map(r), bt = r(R.querySelector('.btn'));
    if (s.some(q => q.bottom > bt.top + 1 && q.top < bt.bottom - 1)) fautes.push('un club sur le bouton');
    return { fautes, ecussons: [...R.querySelectorAll('.sg-pres-ecu img')].filter(i => i.naturalWidth).length, texte: R.innerText.replace(/\s+/g, ' ') };
  });
  exiger(`présentation, ${ou} : deux écussons, deux gardiens, rien ne sort ni ne déborde`, S.ecussons === 2 && S.texte.split('Gardien ·').length === 3 && !S.fautes.length, S.fautes.slice(0, 3).join(' ; ') || S.texte);
  if (ou === 'debout') {
    const ferme = () => p.waitForFunction(() => document.querySelector('.sg-rideau').hidden, null, { timeout: 15000, polling: 'raf' });
    await ferme();
    const un = (Date.now() - debut) / 1000;
    // la deuxième, dans la même visite : très courte
    await p.evaluate(() => document.querySelector('[data-sg="pause"]').click());
    await p.waitForSelector('[data-pause="reprendre"]');
    await p.evaluate(() => document.querySelector('[data-pause="quitter"]').click());
    await p.waitForTimeout(500);
    await p.evaluate(() => { if (!document.querySelector('.sg-accueil')) document.querySelector('[data-menu="glace"]').click(); });
    await p.waitForSelector('.sg-accueil'); await p.waitForTimeout(300);
    await lancer(p);
    const d = Date.now(); await ferme();
    exiger('elle se ferme seule, et plus vite la deuxième fois', un > 3 && (Date.now() - d) / 1000 < un - 1, `${un.toFixed(1)} s, puis ${((Date.now() - d) / 1000).toFixed(1)} s`);
  }
  if (ou === 'couché') {
    await p.touchscreen.tap(420, 200); await p.waitForTimeout(250);
    const T = await p.evaluate(() => ({ cache: document.querySelector('.sg-rideau').hidden, gestes: globalThis.__sgMesure.slice(-20).flatMap(m => m.gestes || []) }));
    exiger('un toucher la passe, sans geste de jeu', T.cache && !T.gestes.length, JSON.stringify(T));
  }
  await ctx.close();
}

/* ---------- les encadrés ---------- */
/*
 * Reprend un match avancé par l'IA : au début d'un arrêt (`arret`) où il y a de quoi dire, ou en plein jeu. L'arrêt est un gel ou
 * un dégagement, le premier du match : à un hors-jeu, les joueurs sont sur la place du gros encadré, qui se retire (c'est voulu) ;
 * et à chercher le deuxième ou le troisième arrêt, l'essai reprenait des matchs finis.
 */
async function repris(ecran, { arret, essai = 0, avant, ...plus }) {
  const { ctx, p } = await page(ecran), R = reglages(ecran, plus);
  await ouvrir(p, R); await lancer(p);
  await p.evaluate(() => document.querySelector('[data-rideau]').click());
  await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('[data-sg="pause"]').click());
  const garde = await p.evaluate(async ({ arret, essai }) => {
    const { figer, degeler, avancer } = await import('/js/physique.js'), { decisionIA } = await import('/js/glace-ia.js');
    const g = JSON.parse(localStorage.getItem('cap82_glace_match')), e = degeler(g.etat, decisionIA), M = e.match, H = M.humain;
    M.humain = null;
    let avant = null;
    for (let k = 0; k < 60 * 900 && !M.fini; k++) {
      avancer(e, {}, 1 / 60);
      const neuf = e.arret && !avant; avant = e.arret;
      if (k < 60 * 45 || M.reste < 20) continue;
      if (arret ? neuf && /^(gel|degagement)$/.test(e.arret.genre || '') && M.tirs.A + M.tirs.B >= 4 : !e.arret && !e.mej && k > 60 * (50 + 7 * essai)) break;
    }
    if (!arret) for (const G of e.gardiens) { G.arrets = 10; G.contre = 0; }   // de quoi dire, à coup sûr : « 10 arrêts, aucun but »
    M.humain = H; g.etat = figer(e);
    return JSON.stringify(g);
  }, { arret, essai });
  await ctx.addInitScript(m => { if (!sessionStorage.getItem('__mis')) { localStorage.setItem('cap82_glace_match', m); sessionStorage.setItem('__mis', '1'); } }, garde);
  await ouvrir(p, R);
  await p.evaluate(() => document.querySelector('[data-sg="reprendre"]').click());
  await p.waitForSelector('[data-pause="reprendre"]', { timeout: 30000 });
  if (avant) await p.evaluate(avant);
  await p.evaluate(() => {
    const V = globalThis.__vus = [], T = globalThis.__sgMesure = [];
    T.push = m => {
      const n = document.querySelector('.sg-encadre'), h = m.horloge, f = [];
      if (m.encadre) {
        const r = n.getBoundingClientRect(), touche = q => q.x0 < r.right - 0.5 && q.x1 > r.left + 0.5 && q.y0 < r.bottom - 0.5 && q.y1 > r.top + 0.5;
        const de = x => { const q = x.getBoundingClientRect(); return { x0: q.left, y0: q.top, x1: q.right, y1: q.bottom }; };
        // debout, la ligne vit dans le tableau, à la place des tirs : elle ne couvre ni le pointage ni l'horloge et ne prend pas de glace de plus
        const T = de(document.querySelector('.sg-tableau')), dedans = m.encadre.forme === 'ligne' && innerHeight > innerWidth;
        if (dedans && (r.left < T.x0 - 0.5 || r.right > T.x1 + 0.5 || r.top < de(document.querySelector('.sg-tirs')).y0 - 2 || r.bottom > T.y1 + 0.5)) f.push('hors de sa place au tableau');
        (m.mobiles || []).forEach((q, i, l) => { if (!dedans && touche(q)) f.push(i === l.length - 1 ? 'la rondelle' : 'un joueur'); });
        for (const s of ['.sg-rond', '.sg-haut > *', '.sg-punis', '.sg-flash', '.sg-bas > *']) for (const x of document.querySelectorAll(s)) if (x.offsetWidth && !(dedans && x.matches('.sg-tableau')) && getComputedStyle(x).visibility !== 'hidden' && touche(de(x))) f.push(s);
        if (m.radar && m.radar.x0 != null && touche(m.radar)) f.push('le radar');
        if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) f.push('hors de l\'écran');
        if (n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1) f.push('déborde');
        for (const x of n.querySelectorAll('b, i, p, h4, span')) {
          if (x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline') f.push(`« ${x.textContent} » coupé`);
          if (x.textContent.trim() && !x.closest('.sg-mug') && parseFloat(getComputedStyle(x).fontSize) < 14) f.push(`« ${x.textContent} » sous 14 px`);
        }
      }
      V.push({ arret: /arrêt/.test(h), e: m.encadre && { ...m.encadre, texte: n.innerText.replace(/\s+/g, ' ') }, f, jeu: !/arrêt|mise en jeu/.test(h), manche: !!m.pouce, gestes: m.gestes });
      return 0;
    };
    document.querySelector('[data-pause="reprendre"]').click();
  });
  return { ctx, p };
}
const sorti = (p, forme, ms) => p.waitForFunction(f => globalThis.__vus.some(v => v.e && v.e.forme === f), forme, { timeout: ms, polling: 'raf' }).then(() => true, () => false);

for (const [ou, ecran, plus] of [['debout, une main', DEBOUT, {}], ['debout, deux mains', DEBOUT, { mains: 'boutons' }], ['couché', COUCHE, { mains: 'boutons' }]]) for (const forme of ['gros', 'ligne']) {
  let vu = false;
  for (let essai = 0; essai < 4 && !vu; essai++) {   // l'endroit peut être pris : un autre moment du match
    const { ctx, p } = await repris(ecran, { ...plus, arret: forme === 'gros', essai });
    vu = await sorti(p, forme, forme === 'gros' ? 8000 : 12000);
    if (vu) {
      await p.waitForTimeout(500); await photo(p, `${forme}-${ou.replace(/, | /g, '-')}`);
      if (forme === 'ligne' && ecran === DEBOUT && plus.mains !== 'boutons') { /* le toucher traverse */
        const T = await p.evaluate(() => { const r = document.querySelector('.sg-encadre').getBoundingClientRect(), n = r.width && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !n || !n.closest('.sg-encadre'); });
        exiger('un toucher sur un encadré arrive au jeu', T);
      }
      await p.waitForTimeout(3000);
      const V = await p.evaluate(() => globalThis.__vus), l = V.filter(v => v.e && v.e.forme === forme), fautes = [...new Set(l.flatMap(v => v.f))];
      informer(`${ou}, ${forme}`, `${l[0].e.texte} (${l.length} images)`);
      exiger(`${ou}, ${forme} : rien de touché, rien de coupé, 14 px au moins`, !fautes.length, fautes.slice(0, 4).join(' ; '));
      if (forme === 'ligne' && ecran === DEBOUT) exiger(`${ou} : la stat reste au tableau plus d'une seconde`, l.length > 30, `${l.length} images`);   // sous le tableau, le premier joueur qui passait la chassait après un quart de seconde
      if (forme === 'gros') exiger(`${ou} : parti avant que la rondelle tombe`, l.every(v => !v.jeu));
      if (forme === 'gros' && plus.mains === 'boutons' && ecran === DEBOUT) exiger(`${ou} : le manche s'efface dessous et revient`, l.every(v => !v.manche) && V.at(-1).manche);
    }
    await ctx.close();
  }
  exiger(`${ou} : un encadré « ${forme} » est sorti`, vu);
}
{
  const { ctx, p } = await repris(DEBOUT, { arret: true, encadres: false });
  await p.waitForTimeout(5000);
  exiger('le réglage fermé : aucun encadré', await p.evaluate(() => globalThis.__vus.length > 20 && globalThis.__vus.every(v => !v.e)));
  await ctx.close();
}
{
  const { ctx, p } = await repris(DEBOUT, { arret: true, mains: 'boutons', avant: () => { const s = document.createElement('style'); s.textContent = '.sg-doigt { right: auto !important; left: 8px !important; }'; document.head.append(s); } });
  await p.waitForTimeout(2600);
  const V = await p.evaluate(() => ({ arret: globalThis.__vus.some(v => v.arret), gros: globalThis.__vus.filter(v => v.e && v.e.forme === 'gros').length, x: Math.min(...[...document.querySelectorAll('.sg-rond')].filter(n => n.offsetWidth).map(n => n.getBoundingClientRect().left)) }));
  exiger('les boutons passés à gauche : aucun gros encadré', V.arret && V.x < 100 && !V.gros, JSON.stringify(V));
  await ctx.close();
}
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));
await b.close();
verdict('Les encadrés et la présentation (Sur glace)');
