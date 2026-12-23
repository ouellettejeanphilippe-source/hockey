/*
 * SUR GLACE - LE CERCLE QUI SE REFERME, AU DOIGT (JP, 24 déc. 2026, sur carte : *Un cercle rétrécit autour de la rondelle,
 * sans texte. Tu appuies quand il la touche* ; avant, JP : *Je sais pas quand la puck tombe*, 1 mise en jeu sur 13).
 *
 * À 390 × 844, un robot qui ne LIT QUE L'ÉCRAN : à chaque image, les pixels du jaune de l'anneau (js/sur-glace.js
 * `COULEURS.passe`), regroupés en taches : l'anneau est la plus petite qui soit un cercle fermé (l'arc du souffle sous ton
 * joueur, du même jaune, est plus grand et ne rétrécit pas). À la première mise en jeu il regarde sans toucher et apprend le rayon où l'anneau touche la rondelle ; ensuite,
 * à la mise en jeu qui ouvre chaque match neuf, il
 * prolonge la course de l'anneau et touche à l'instant prévu du contact - le bouton Mise aux boutons, un toucher levé à une
 * main. Le moteur dit où tombait son appui (`globalThis.__sgMesure`, la ligne `mejFin` ; js/physique.js `partDuBonus`).
 *
 *   sur le plateau      chaque appui lu à l'écran tombe à `MEJ.plateau` de la chute ou moins (le plein bonus) ;
 *   jamais caché        à chaque image où il est dessiné, l'anneau ne passe sous aucun bouton ni sous le pouce ;
 *   debout, couché      en Pixels et en Lisse.
 *
 *   node scripts/essai_mej_cercle.mjs http://localhost:8000    (ESSAIS=3 par façon ; DOSSIER=… : les captures ; Playwright)
 */
import { chromium } from 'playwright';
import { exiger, informer, verdict } from './verdict.mjs';

const BASE = process.argv[2] || 'http://localhost:8000', ESSAIS = Number(process.env.ESSAIS || 3), DOSSIER = process.env.DOSSIER || null;
const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});

/* Comme un pouce, le robot part un peu avant l'instant qu'il vise : de l'image lue au toucher compté par le moteur, il passe
   une image ou deux et le protocole de l'appareil (mesuré ici : 83 ms de retard en partant 8 ms avant). */
const AVANCE = 35;

/* Le robot, dans la page : il lit le canevas après chaque image. */
const ROBOT = () => {
  globalThis.__sgMesure = [];
  const L = globalThis.__robot = { vus: [], rFin: globalThis.__rFin ?? null, apprend: globalThis.__rFin == null, prevu: null, vide: 0, n: 0, mi: false, r: null };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = f => raf(t => { f(t); try { lire(); } catch (e) { L.erreur = String(e); } });
  function lire() {
    const c = document.querySelector('.sg-canvas');
    if (!c || !c.width) return;
    const g = c.getContext('2d', { willReadFrequently: true }), W = c.width, H = c.height, d = g.getImageData(0, 0, W, H).data;
    // Les points jaunes, un sur deux, regroupés en taches qui se touchent (en Lisse, à deux points près : le trait lissé a des trous).
    const w2 = (W + 1) >> 1, pts = new Map();
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const i = (y * W + x) * 4; if (d[i] === 255 && d[i + 1] === 225 && d[i + 2] === 77) pts.set((y >> 1) * w2 + (x >> 1), 0); }
    // L'anneau : la plus petite tache qui est un cercle FERMÉ et vide. L'arc du souffle sous ton joueur est du même jaune :
    // entamé, il n'est pas fermé ; plein, il est plus grand que l'anneau qui se referme, et lui ne rétrécit pas. La cible
    // d'une passe est pleine. Tant que l'anneau croise l'arc (au tout début), les deux ne font qu'une tache : rien n'est lu.
    let r = null;
    const LIEN = globalThis.__lisse ? 2 : 1;
    for (const [k0, vu] of pts) {
      if (vu) continue;
      const tache = [k0]; pts.set(k0, 1);
      for (let q = 0; q < tache.length; q++) {
        const k = tache[q], kx = k % w2, ky = (k - kx) / w2;
        for (let dy = -LIEN; dy <= LIEN; dy++) for (let dx = -LIEN; dx <= LIEN; dx++) { const nx = kx + dx; if (nx < 0 || nx >= w2) continue; const n = (ky + dy) * w2 + nx; if (pts.get(n) === 0) { pts.set(n, 1); tache.push(n); } }
      }
      if (tache.length < 16) continue;
      let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
      for (const k of tache) { const kx = k % w2, ky = (k - kx) / w2; if (kx < x0) x0 = kx; if (kx > x1) x1 = kx; if (ky < y0) y0 = ky; if (ky > y1) y1 = ky; }
      const lw = (x1 - x0) * 2, lh = (y1 - y0) * 2, rc = (lw + lh) / 4, cxm = x0 + x1, cym = y0 + y1;   // en pixels du canevas
      if (rc < 8 || Math.abs(lw - lh) > 0.3 * Math.max(lw, lh) + 4) continue;
      let sur = 0, huit = 0;
      for (const k of tache) { const kx = k % w2, ky = (k - kx) / w2, ex = kx * 2 - cxm, ey = ky * 2 - cym; if (Math.abs(Math.hypot(ex, ey) - rc) < 0.3 * rc + 4) sur++; huit |= 1 << (Math.floor((Math.atan2(ey, ex) + Math.PI) / (Math.PI / 4)) & 7); }
      if (sur < 0.9 * tache.length || huit !== 255) continue;
      if (r == null || rc < r) r = rc;
    }
    if (r == null) { if (++L.vide > 6 && L.vus.length) fin(); return; }
    // un saut de rayon : ce n'est plus le même cercle (l'arc plein, puis l'anneau qui s'en détache) ; la course d'avant est finie
    if (L.vus.length && Math.abs(r - L.r) > 0.25 * L.r + 4) fin();
    L.vide = 0;
    const t = performance.now();
    L.vus.push({ t, r }); L.r = r;
    if (L.apprend) return;
    // la course de l'anneau, sur la dernière demi-seconde : droite, à vitesse régulière ; relue à chaque image
    const S = L.vus.filter(v => v.t > t - 500);
    if (S.length >= 12 && S[0].r > 1.15 * r && r > L.rFin) {
      const [a, pente] = droite(S);
      if (pente < -0.002) L.prevu = Date.now() + ((L.rFin - a) / pente - t);   // à l'horloge du robot ; il touche à cet instant
    }
    if (L.rDebut == null) L.rDebut = r;
    if (!L.mi && L.prevu != null && r < (L.rDebut + L.rFin) / 2) L.mi = true;
  }
  function droite(S) {   // r = a + pente × t, aux moindres carrés
    const mt = S.reduce((q, v) => q + v.t, 0) / S.length, mr = S.reduce((q, v) => q + v.r, 0) / S.length;
    const pente = S.reduce((q, v) => q + (v.t - mt) * (v.r - mr), 0) / S.reduce((q, v) => q + (v.t - mt) ** 2, 0);
    return [mr - pente * mt, pente];
  }
  function fin() {
    // On n'apprend que d'un anneau vu se refermer : parti d'au moins 1,6 fois son rayon d'arrivée. Le rayon du contact est
    // celui que sa course, prolongée, donne à l'image où il cesse de rétrécir (au pixel, le rayon lu avance par marches).
    const rMin = Math.min(...L.vus.map(v => v.r)), arrive = L.vus.findIndex(v => v.r <= rMin + 0.5);
    if (L.apprend && L.vus.length > 20 && arrive >= 12 && L.vus[0].r > 1.6 * rMin) {
      const [a, pente] = droite(L.vus.slice(Math.max(0, arrive - 30), arrive));
      L.rFin = pente < 0 ? a + pente * L.vus[arrive].t : rMin; L.apprend = false;
    }
    L.vus = []; L.prevu = null; L.rDebut = null; L.mi = false; L.n++;
  }
};

async function ouvrir({ couche = false, lisse = false, uneMain = false, rFin = null } = {}) {
  const ctx = await b.newContext({ viewport: couche ? { width: 844, height: 390 } : { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await ctx.addInitScript(o => { globalThis.__lisse = o.lisse; globalThis.__rFin = o.rFin; }, { lisse, rFin });
  await ctx.addInitScript(ROBOT);
  const p = await ctx.newPage(), erreurs = [];
  p.on('pageerror', e => erreurs.push(String(e)));
  const cdp = await ctx.newCDPSession(p);
  await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(o => { localStorage.removeItem('cap82_glace_match'); localStorage.setItem('cap82_glace', JSON.stringify({ ...JSON.parse(localStorage.getItem('cap82_glace') || '{}'), periode: 300, lisse: o.lisse, uneMain: o.uneMain })); document.querySelector('[data-menu="glace"]').click(); }, { lisse, uneMain });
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
/* Chaque image où l'anneau se dessine : son carré, contre les boutons et l'anneau du pouce. */
const caches = p => p.evaluate(() => {
  const dedans = (a, q) => a.x0 < q.x1 && a.x1 > q.x0 && a.y0 < q.y1 && a.y1 > q.y0;
  let vus = 0, sous = 0;
  for (const l of globalThis.__sgMesure) {
    if (!l.cercleMej) continue;
    vus++;
    const c = l.cercleMej, a = { x0: c.x - c.r, x1: c.x + c.r, y0: c.y - c.r, y1: c.y + c.r };
    if (l.boutons.some(q => dedans(a, q)) || (l.pouce && dedans(a, l.anneau))) sous++;
  }
  return { vus, sous };
});
async function toucherA(cdp, x, y) {
  const t0 = Date.now() / 1000, pt = { id: 7, x, y, radiusX: 6, radiusY: 6, force: 1 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt], timestamp: t0 });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [pt], timestamp: t0 + 0.03 });
}
/* Une façon : `n` mises en jeu lues à l'écran, après une première regardée pour apprendre. Chacune est celle qui ouvre un
   match neuf : en laissant jouer, il n'en vient qu'une aux deux minutes. La façon de jouer se choisit à l'affiche, avant. */
async function serie(nom, { uneMain = false, lisse = false, couche = false, n = ESSAIS, captures = false }) {
  console.log(`  … ${nom}`);
  const appuis = [], erreurs = [], C = { vus: 0, sous: 0 };
  let rFin = null, plateau = null, prises = { mi: false, eclat: false };
  for (let k = 0; k <= n; k++) {
    const o = await ouvrir({ couche, lisse, uneMain, rFin }), { ctx, p, cdp } = o;
    if (plateau == null) plateau = await p.evaluate(async () => (await import('/js/physique.js')).MEJ.plateau);
    await p.evaluate(() => document.querySelector('.sg-rideau [data-rideau]').click());
    const fin = Date.now() + 20000;
    let fait = false;
    while (!fait && Date.now() < fin) {
      const R = await p.evaluate(() => { const L = globalThis.__robot; return { prevu: L.prevu, apprend: L.apprend, mi: L.mi, rFin: L.rFin, erreur: L.erreur }; });
      if (R.erreur) { informer('le robot', R.erreur); break; }
      if (rFin == null) { if (!R.apprend) { rFin = R.rFin; fait = true; } else await p.waitForTimeout(15); continue; }
      if (captures && DOSSIER && R.mi && !prises.mi) { prises.mi = true; await p.screenshot({ path: `${DOSSIER}/cercle-mi-course.png` }); }
      if (R.prevu && R.prevu - Date.now() - AVANCE <= 4) {
        const ou = uneMain ? { x: 200, y: 520 } : await p.evaluate(() => { const r = document.querySelector('[data-doigt="passe"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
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
    if (rFin == null) break;   // l'anneau n'a pas été lu : rien à viser
  }
  const ms = appuis.map(a => (a.t == null ? 'aucun' : `${Math.round(a.t * 1000)} ms`));
  exiger(`${nom} : chaque appui lu à l'écran tombe sur le plateau (à ${Math.round(plateau * 1000)} ms de la chute ou moins)`, appuis.length === n && appuis.every(a => a.t != null && Math.abs(a.t) <= plateau + 1e-9), `${appuis.length} sur ${n} : ${ms.join(', ')}${rFin == null ? " (l'anneau n'a pas été lu)" : ''}`);
  exiger(`${nom} : l'anneau n'est jamais sous un bouton ni sous le pouce`, C.vus > 0 && C.sous === 0, `${C.sous} images sur ${C.vus}`);
  exiger(`${nom} : aucune erreur dans la page`, !erreurs.length, erreurs.slice(0, 2).join(' | '));
}

console.log('Sur glace - le cercle qui se referme, au doigt (390 × 844)');
await serie('Pixels, debout, aux boutons', { captures: true });
await serie('Pixels, debout, à une main', { uneMain: true });
await serie('Lisse, debout, aux boutons', { lisse: true, n: 2 });
await serie('Pixels, couché, aux boutons', { couche: true, n: 1 });
await b.close();
verdict();
