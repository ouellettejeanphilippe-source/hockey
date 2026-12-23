/*
 * SUR GLACE - LE BÂTON QUI VA CHERCHER LA RONDELLE (JP, 22 déc. 2026, « oui » ; js/sur-glace.js `lameVue`). Un vrai Chromium
 * au téléphone debout (390 × 844, deux pixels d'appareil par pixel CSS), un match que l'IA joue, en Pixels puis en Lisse ;
 * chacun sans le geste (`__sgSansCherche`, l'avant) puis avec.
 *
 * LA MÊME PRISE AVANT ET APRÈS (JP : *avant/après ne sont pas la même prise, donc on ne compare rien*). Le hasard est à graine
 * fixe (`Math.random`) et l'horloge est virtuelle (1/60 s par image, `performance.now` et `requestAnimationFrame`) : le match
 * se rejoue pareil, et le geste, au dessin seulement, ne le change pas. On le vérifie : les prises des deux passages, même
 * instant, même joueur. Les prises « de loin » se choisissent par la lame DU MOTEUR (la même dans les deux passages).
 *
 *   l'écart        la distance à l'écran, en px CSS, entre la lame dessinée du porteur et la rondelle, en moyenne sur les
 *                  0,2 s après chaque prise de loin, avec le geste contre sans : au plus `BAISSE` ;
 *   le coup droit  le geste seulement quand la rondelle arrive du côté de la lame : au revers, la lame tracée ne bouge pas ;
 *   le bâton       tracé du gant à la lame, au plus `LONG` fois sa longueur au repos à la même image (pas élastique) ;
 *   le compte      combien de prises de loin montrent le geste (la lame tracée à plus de `VU` px de celle du moteur) ;
 *   le diagnostic  pour les prises montrées : la rondelle, la lame du moteur et la lame dessinée, par rapport au joueur ;
 *   la planche     une passe reçue de face ou de côté, et une rondelle libre : six images, 100 px CSS entre le joueur et
 *                  la rondelle, qui suivent la caméra, sans le halo jaune (`__sgSansHalo`), avant et après.
 *
 *   node scripts/essai_glace_baton.mjs http://localhost:8000 [dossier]     (quatre parties de JEU_S s, cinq minutes environ)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { informer, borne, exiger, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8000', DOSSIER = process.argv[3] || null;
if (DOSSIER) mkdirSync(DOSSIER, { recursive: true });
const LONG = 1.2, VU = 4;
const JEU = +(process.env.JEU_S || 150), GRAINE = +(process.env.GRAINE || 7), BAISSE = 0.7, LOIN = 30;
const IMAGES = [0, 2, 4, 6, 9, 12], COTE = 100, AGRANDI = 2.5;
const b = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const erreurs = [];

async function jouer(lisse, sans) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.addInitScript(({ sans, GRAINE, IMAGES, COTE, LOIN }) => {
    let g = GRAINE >>> 0;
    Math.random = () => { g = (g + 0x6D2B79F5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    let v = 0, vu = null;
    performance.now = () => v;
    const raf = window.requestAnimationFrame.bind(window);
    globalThis.__sgMesure = []; globalThis.__sgSansCherche = sans; globalThis.__sgSansHalo = true; globalThis.__images = {};
    const suivies = [];
    window.requestAnimationFrame = fn => raf(reel => {
      if (reel !== vu) { vu = reel; v += 1000 / 60; }
      fn(v);
      const m = globalThis.__sgMesure, d = m[m.length - 1];
      if (!d || d.__vu) return;
      d.__vu = true;
      const L = d.lameVue;
      if (L && !d.arret && !d.reprise && d.t - L.priseT < 0.02 && Math.hypot(L.mx - L.rx, L.my - L.ry) > LOIN && !suivies.some(s => s.cle === d.porteurId + '@' + L.priseT.toFixed(3)))
        suivies.push({ id: d.porteurId, cle: d.porteurId + '@' + L.priseT.toFixed(3), x: (L.px + L.rx) / 2, y: (L.py + L.ry) / 2, n: 0 });
      for (const s of suivies) {
        if (s.n > IMAGES[IMAGES.length - 1]) continue;
        if (L && d.porteurId === s.id) { s.x = (L.px + L.rx) / 2; s.y = (L.py + L.ry) / 2; }   // le cadre suit le joueur et la rondelle (la caméra bouge)
        if (IMAGES.includes(s.n)) {
          const c = document.querySelector('canvas.sg-canvas'), r = window.devicePixelRatio, o = document.createElement('canvas');
          o.width = o.height = COTE * r;
          o.getContext('2d').drawImage(c, (s.x - COTE / 2) * r, (s.y - COTE / 2) * r, COTE * r, COTE * r, 0, 0, COTE * r, COTE * r);
          (globalThis.__images[s.cle] ||= []).push(o.toDataURL('image/png'));
        }
        s.n++;
      }
    });
  }, { sans, GRAINE, IMAGES, COTE, LOIN });
  const p = await ctx.newPage();
  p.on('pageerror', e => erreurs.push(String(e)));
  await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 60000 });
  await p.evaluate(l => {
    localStorage.removeItem('cap82_glace_match');
    localStorage.setItem('cap82_glace', JSON.stringify({ ...JSON.parse(localStorage.getItem('cap82_glace') || '{}'), versLeHaut: false, periode: 300, uneMain: false, difficulte: 'difficile', lisse: l,
      A: { saison: '1992-93', club: 'SJS' }, B: { saison: '1976-77', club: 'MTL' }, dejaJoue: true }));
    document.querySelector('[data-menu="glace"]').click();
  }, lisse);
  await p.waitForSelector('.sg-accueil', { timeout: 30000 });
  await p.waitForTimeout(300);
  for (const pas of ['trios', 'match']) { await p.evaluate(() => document.querySelector('[data-sg="avance"]').click()); await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`, { timeout: 10000 }); }
  await p.evaluate(() => document.querySelector('[data-sg="match"]').click());
  await p.waitForSelector('[data-sg="jouer-premier"], .sg-canvas', { timeout: 30000 });
  await p.evaluate(() => { const j = document.querySelector('[data-sg="jouer-premier"]'); if (j) j.click(); });
  const images = [];
  // jusqu'à JEU s de jeu (le temps du moteur), le rideau d'un but levé
  for (let fin = false; !fin;) {
    await p.waitForTimeout(1000);
    const lot = await p.evaluate(() => { const r = document.querySelector('.sg-rideau:not([hidden]) [data-rideau]'); if (r) r.click(); return globalThis.__sgMesure.splice(0); });
    images.push(...lot);
    fin = images.length && images[images.length - 1].t >= JEU;
  }
  const planche = await p.evaluate(() => globalThis.__images);
  await ctx.close();
  return { images: images.filter(m => m.t <= JEU), planche };
}

// chaque prise de loin : la clé (le joueur, l'instant), passe ou libre, le cap à l'écran, puis image par image pendant 0,5 s
function prises(images) {
  const out = new Map();
  for (let i = 0; i < images.length; i++) {
    const m = images[i], L = m.lameVue;
    if (!L || m.arret || m.reprise || m.t - L.priseT > 0.02 || Math.hypot(L.mx - L.rx, L.my - L.ry) <= LOIN) continue;
    const cle = m.porteurId + '@' + L.priseT.toFixed(3);
    if (out.has(cle)) continue;
    const suite = [];
    for (let j = i; j < images.length && images[j].t - L.priseT <= 0.5; j++) {
      const q = images[j], Q = q.lameVue;
      if (q.porteurId !== m.porteurId || !Q || q.arret || q.reprise) break;
      const T = Q.baton && Math.abs(Q.baton.t - q.t) < 0.02 ? Q.baton : null;   // la lame tracée à cette image (sinon : la lame visée)
      suite.push({ dt: q.t - L.priseT, d: T ? Math.hypot(T.x - Q.rx, T.y - Q.ry) : Math.hypot(Q.x - Q.rx, Q.y - Q.ry), trace: T ? [T.x, T.y] : null, longueur: T ? T.long / T.repos : null, ecartMoteur: T ? Math.hypot(T.x - Q.mx, T.y - Q.my) : 0, coupDroit: Q.coupDroit, dm: Math.hypot(Q.mx - Q.rx, Q.my - Q.ry),
        lame: [Q.x - Q.px, Q.y - Q.py], moteur: [Q.mx - Q.px, Q.my - Q.py], rondelle: [Q.rx - Q.px, Q.ry - Q.py] });
    }
    const passe = (m.prises || []).find(p => p.id === m.porteurId)?.passe ?? false;
    if (suite.length >= 3) out.set(cle, { cle, passe, cap: L.cap, equipe: L.equipe, suite, coupDroit: suite.find(x => x.coupDroit !== null && x.coupDroit !== undefined)?.coupDroit ?? null });
  }
  return out;
}
const moy = a => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
const r0 = v => v.map(x => Math.round(x)).join(', ');
// de face (vers le bas de l'écran) ou de côté : pas de dos
const deFaceOuCote = c => Math.sin(c) > -0.35;
const lignes = [];
for (const lisse of [false, true]) {
  const nom = lisse ? 'Lisse' : 'Pixels';
  const avant = await jouer(lisse, true), apres = await jouer(lisse, false);
  const A = prises(avant.images), B = prises(apres.images);
  const communes = [...A.keys()].filter(k => B.has(k));
  exiger(`${nom} : le match se rejoue pareil (les mêmes prises de loin, au même instant, au même joueur)`, communes.length >= 3 && communes.length === A.size && A.size === B.size, `${A.size} avant, ${B.size} après, ${communes.length} communes`);
  const moyenne = (M, k) => moy(M.get(k).suite.filter(x => x.dt <= 0.2).map(x => x.d));
  const ra = moy(communes.map(k => moyenne(A, k))), rb = moy(communes.map(k => moyenne(B, k)));
  const a01 = moy(communes.map(k => (A.get(k).suite.find(x => x.dt >= 0.1) || A.get(k).suite.at(-1)).d)), b01 = moy(communes.map(k => (B.get(k).suite.find(x => x.dt >= 0.1) || B.get(k).suite.at(-1)).d));
  informer(`${nom} : ${communes.length} prises de loin, les mêmes ; lame dessinée - rondelle, en moyenne sur 0,2 s ; à 0,1 s`, `sans ${ra.toFixed(0)} px, avec ${rb.toFixed(0)} px ; sans ${a01.toFixed(0)}, avec ${b01.toFixed(0)}`);
  borne(`${nom} : l'écart lame-rondelle à l'écran sur les 0,2 s après une prise de loin, avec le geste contre sans (au plus ${BAISSE})`, rb / ra, 0, BAISSE);
  // le coup droit seulement, le bâton tenu, et le compte
  const vues = communes.map(k => B.get(k));
  const revers = vues.filter(p => p.coupDroit === false), montrent = vues.filter(p => Math.max(...p.suite.map(x => x.ecartMoteur)) > VU);
  const pire = Math.max(0, ...vues.flatMap(p => p.suite.map(x => x.longueur || 0)));
  borne(`${nom} : au revers, la lame tracée ne bouge pas (px, au plus, sur ${revers.length} prises)`, Math.max(0, ...revers.flatMap(p => p.suite.map(x => x.ecartMoteur))), 0, 0.5);
  borne(`${nom} : le bâton tracé, du gant à la lame, contre sa longueur au repos à la même image (au plus)`, pire, 0, LONG + 0.01);
  informer(`${nom} : prises de loin qui montrent le geste (la lame tracée à plus de ${VU} px de celle du moteur)`, `${montrent.length} sur ${vues.length} (au revers : ${revers.length} ; au coup droit : ${vues.filter(p => p.coupDroit).length})`);
  // les deux prises montrées : une au coup droit (la plus visible), une au revers (inchangée)
  const prete = p => avant.planche[p.cle]?.length === IMAGES.length && apres.planche[p.cle]?.length === IMAGES.length;
  const ecart = p => Math.max(...p.suite.map(x => x.ecartMoteur));
  const cd = vues.filter(p => p.coupDroit && prete(p)).sort((x, y) => ecart(y) - ecart(x))[0], rv = revers.filter(prete).sort((x, y) => y.suite[0].dm - x.suite[0].dm)[0];
  for (const [genre, p] of [['Coup droit', cd], ['Revers', rv]]) {
    if (!p) { informer(`${nom}, ${genre}`, 'aucune prise de loin de cette sorte'); continue; }
    const pa = A.get(p.cle);
    informer(`${nom}, ${genre} (${p.cle}, club ${p.equipe}, cap à l'écran ${Math.round(p.cap * 180 / Math.PI)}°) : px CSS par rapport au joueur, [x, y]`, '');
    for (const n of IMAGES) {
      const x = p.suite[n], y = pa.suite[n];
      if (!x || !y) continue;
      informer(`  ${Math.round(x.dt * 1000)} ms`, `rondelle [${r0(x.rondelle)}] ; lame du moteur [${r0(x.moteur)}] ; tracée après à ${x.ecartMoteur.toFixed(0)} px de celle du moteur ; bâton ${x.longueur ? x.longueur.toFixed(2) : '-'} fois sa longueur ; écart à la rondelle, avant ${y.d.toFixed(0)}, après ${x.d.toFixed(0)} px`);
    }
    lignes.push({ titre: `${nom}, ${genre.toLowerCase()} (${p.passe ? 'passe reçue' : 'rondelle libre'}, club ${p.equipe})`, avant: avant.planche[p.cle], apres: apres.planche[p.cle], ms: IMAGES.map(n => Math.round(n * 1000 / 60)) });
  }
}
borne('aucune erreur de page', erreurs.length, 0, 0);
if (erreurs.length) informer('erreurs', erreurs.slice(0, 3).join(' | '));
if (DOSSIER && lignes.length) {
  const T = COTE * AGRANDI, rang = (t, u, ms) => `<div style="font:bold 15px sans-serif;color:#fff;margin:8px 4px 2px">${t}</div><div style="display:flex;gap:4px">${u.map((x, i) => `<div style="color:#ccc;font:12px sans-serif;text-align:center"><img src="${x}" width="${T}" height="${T}" style="image-rendering:pixelated"><br>${ms[i]} ms</div>`).join('')}</div>`;
  writeFileSync(`${DOSSIER}/planche.html`, `<body style="margin:0;background:#222;padding:6px;width:max-content">${lignes.map(l => rang(l.titre + ' - main', l.avant, l.ms) + rang(l.titre + ' - avec le geste, la même prise', l.apres, l.ms)).join('')}<div style="color:#aaa;font:12px sans-serif;margin:8px 4px">390 × 844, deux pixels d'appareil par pixel CSS ; ${COTE} px CSS autour du joueur et de la rondelle, montrés ${AGRANDI} fois plus grands ; le match rejoué pareil (graine ${GRAINE}, horloge virtuelle) ; sans le halo jaune de la rondelle.</div></body>`);
}
await b.close();
verdict('Sur glace - le bâton qui va chercher la rondelle');
