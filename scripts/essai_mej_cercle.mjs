/* Sur glace : le robot vise le milieu de la zone verte sur le canevas.
 * Seul le verdict consulte le moteur. ESSAIS=3 par façon ; DOSSIER pour les captures.
 * node scripts/essai_mej_cercle.mjs http://localhost:8000
 */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { exiger, informer, verdict } from './verdict.mjs';

const BASE = process.argv[2] || 'http://localhost:8000', ESSAIS = Number(process.env.ESSAIS || 3), DOSSIER = process.env.DOSSIER || null;
const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});

/* Le robot, dans la page : il lit le canevas après chaque image. */
const ROBOT = () => {
  globalThis.__sgMesure = [];
  const L = globalThis.__robot = { mi:false, touche:false };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = f => raf(t => { f(t); try { lire(); } catch (e) { L.erreur = String(e); } });
  function lire() {
    const c = document.querySelector('.sg-canvas');
    if (!c || !c.width || L.touche) return;
    const g = c.getContext('2d', { willReadFrequently: true }), W = c.width, H = c.height, d = g.getImageData(0, 0, W, H).data;
    // Au centre de la bande, repérer la cible sombre entourée de vert,
    // puis la rayure blanche entre ses deux traits noirs.
    const k=W/c.clientWidth;
    const couleur=(x,y,r,v,b)=>{
      const i=(y*W+Math.round(x))*4;
      return d[i]===r && d[i+1]===v && d[i+2]===b;
    };
    for(let y=0;y<H;y+=4)for(let x=0;x<W;x+=2) {
      if(!couleur(x,y,72,236,152))continue;
      // Le curseur cache la cible en la traversant. Lire le bord droit
      // encore visible et toucher dès que la rayure entre dans le vert.
      while(x<W && couleur(x,y,72,236,152))x++;
      if(!couleur(x+2*k,y,99,117,140))continue;
      if (!L.cible) {
        for(let a=x-1;a>0 && couleur(a,y,72,236,152);a--) {
          if(couleur(a-1,y,18,80,57))L.cible=a-k;
        }
      }
      for(let u=x;u>4*k;u--) {
        if(!couleur(u,y,255,255,255) || !couleur(u-3*k,y,9,18,37) || !couleur(u+3*k,y,9,18,37))continue;
        L.mi=true;
        // Anticiper d'une image le bord du vert : le toucher traverse
        // le protocole de Chromium avant la prochaine lecture des entrées.
        if(L.cible && u>=L.cible-1.35*(x-L.cible))L.touche=true;
        return;
      }
    }
  }
};

async function ouvrir({ couche = false, lisse = false, uneMain = false, nouveau = false } = {}) {
  const ctx = await b.newContext({ viewport: couche ? { width: 844, height: 390 } : { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await ctx.addInitScript(ROBOT);
  const p = await ctx.newPage(), erreurs = [];
  p.on('pageerror', e => erreurs.push(String(e)));
  const cdp = await ctx.newCDPSession(p);
  await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(o => { localStorage.removeItem('cap82_glace_match'); localStorage.setItem('cap82_glace', JSON.stringify({ ...JSON.parse(localStorage.getItem('cap82_glace') || '{}'), periode: 300, nouveau:o.nouveau, lisse: o.lisse, lisseDOffice: true, nouveauDOffice: true, mains: o.uneMain ? 'une' : 'boutons' })); document.querySelector('[data-menu="glace"]').click(); }, { lisse, uneMain, nouveau });
  await p.waitForSelector('.sg-accueil', { timeout: 30000 });
  await p.waitForTimeout(300);
  for (const pas of ['trios', 'match']) { await p.evaluate(() => document.querySelector('[data-sg="avance"]').click()); await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`, { timeout: 10000 }); }
  await p.evaluate(() => document.querySelector('[data-sg="match"]').click());
  await p.waitForSelector('[data-sg="jouer-premier"], .sg-rideau:not([hidden]) [data-rideau]', { timeout: 30000 });
  await p.evaluate(() => { const j = document.querySelector('[data-sg="jouer-premier"]'); if (j) j.click(); });
  await p.waitForSelector('.sg-rideau:not([hidden]) [data-rideau]', { timeout: 30000 });
  return { ctx, p, cdp, erreurs };
}
const derniere = p => p.evaluate(() => { const m = globalThis.__sgMesure, l = m[m.length - 1] || null; if (m.length > 400) m.splice(0, m.length - 50); return l && { mejFin: l.mejFin, cercle: l.cercleMej }; });
const caches = p => p.evaluate(() => {
  const dedans = (a, q) => a.x0 < q.x1 && a.x1 > q.x0 && a.y0 < q.y1 && a.y1 > q.y0;
  let vus = 0, sous = 0;
  for (const l of globalThis.__sgMesure) {
    if (!l.cercleMej) continue;
    vus++;
    const a = l.cercleMej;
    if (l.boutons.some(q => dedans(a, q)) || (l.pouce && dedans(a, l.anneau))) sous++;
  }
  return { vus, sous };
});
async function toucherA(cdp, x, y) {
  const t0 = Date.now() / 1000, pt = { id: 7, x, y, radiusX: 6, radiusY: 6, force: 1 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt], timestamp: t0 });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [pt], timestamp: t0 + 0.03 });
}
/* Une façon : `n` mises en jeu lues à l'écran. Chacune est celle qui ouvre un
   match neuf : en laissant jouer, il n'en vient qu'une aux deux minutes. La façon de jouer se choisit à l'affiche, avant. */
async function serie(nom, { nouveau=false, uneMain = false, lisse = false, couche = false, n = ESSAIS, captures = false }) {
  console.log(`  … ${nom}`);
  const appuis = [], erreurs = [], C = { vus: 0, sous: 0 };
  let plateau = null, prises = { mi: false, eclat: false };
  for (let k = 0; k < n; k++) {
    const o = await ouvrir({ couche, lisse, uneMain, nouveau }), { ctx, p, cdp } = o;
    if (plateau == null) plateau = await p.evaluate(async () => (await import('/js/physique.js')).MEJ.plateau);
    await p.evaluate(() => document.querySelector('.sg-rideau [data-rideau]').click());
    if(!uneMain)await p.waitForSelector('[data-doigt="passe"]',{state:'visible'});
    const ou = uneMain ? { x: 200, y: 520 } : await p.evaluate(() => { const r = document.querySelector('[data-doigt="passe"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    const fin = Date.now() + 20000;
    let fait = false;
    while (!fait && Date.now() < fin) {
      const R = await p.evaluate(() => globalThis.__robot);
      if (R.erreur) { informer('le robot', R.erreur); break; }
      if (captures && DOSSIER && R.mi && !prises.mi) { prises.mi = true; await p.screenshot({ path: `${DOSSIER}/cercle-mi-course.png` }); }
      if (R.touche) {
        await toucherA(cdp, ou.x, ou.y);
        if (captures && DOSSIER && !prises.eclat) { await p.waitForTimeout(40); prises.eclat = true; await p.screenshot({ path: `${DOSSIER}/cercle-bon-appui.png` }); }
        for (let q = 0; q < 40; q++) { const f = await derniere(p); if (f && f.mejFin) { appuis.push(f.mejFin); break; } await p.waitForTimeout(25); }
        fait = true;
        continue;
      }
      await p.waitForTimeout(4);
    }
    const c = await caches(p);
    C.vus += c.vus; C.sous += c.sous; erreurs.push(...o.erreurs);
    await ctx.close();
  }
  const ms = appuis.map(a => (a.t == null ? 'aucun' : `${Math.round(a.t * 1000)} ms`));
  exiger(`${nom} : chaque appui lu à l'écran tombe sur le plateau (à ${Math.round(plateau * 1000)} ms de la chute ou moins)`, appuis.length === n && appuis.every(a => a.t != null && Math.abs(a.t) <= plateau + 1e-9), `${appuis.length} sur ${n} : ${ms.join(', ')}`);
  exiger(`${nom} : la jauge n’est jamais sous un bouton ni sous le pouce`, C.vus > 0 && C.sous === 0, `${C.sous} images sur ${C.vus}`);
  exiger(`${nom} : aucune erreur dans la page`, !erreurs.length, erreurs.slice(0, 2).join(' | '));
}

console.log('Sur glace - la jauge, au doigt (390 × 844)');
await serie('Pixels, debout, aux boutons', { captures: true });
await serie('Pixels, debout, à une main', { uneMain: true });
await serie('Lisse, debout, aux boutons', { lisse: true, n: 2 });
await serie('Pixels, couché, aux boutons', { couche: true, n: 1 });
await serie('Nouveau, debout, aux boutons', { nouveau:true });
await b.close();
verdict();
