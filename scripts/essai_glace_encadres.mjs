/*
 * LES ENCADRÉS ET LA PRÉSENTATION À L'ÉCRAN, SUR GLACE (JP, 22 déc. 2026 ; docs/decisions.md). Un vrai Chromium en téléphone,
 * le vrai jeu : un match gardé est avancé par l'IA jusqu'à un arrêt (ou jusqu'à un moment de jeu), puis repris.
 *
 *   1. l'avant-match (JP, 29 déc. 2026 : *un full broadcast package* ; 1er janv. 2027, sur carte : *Pousser, un écran de plus*) : quatre plans, les deux écussons d'abord, les joueurs à passif ensuite, les dix partants à la fin ;
 *      rien ne sort ni ne déborde ; il se ferme seul, plus vite la deuxième fois ; un toucher change de plan, le bouton le passe, sans geste de jeu ;
 *   2. une ligne en jeu, debout et couché : à chaque image, elle ne touche ni un joueur, ni la rondelle, ni un bouton ; rien ne se
 *      coupe ; 14 px au moins ; un toucher à sa place arrive au jeu ;
 *   3. à un arrêt, une bande au bas (JP, 25 déc. 2026 : *des visuels plus simples, qu'on voit la glace en dessous* ; *face du
 *      joueur, nom, plus clean* ; avant, le plein écran) : la glace et le tableau restent visibles ; tout se lit en entier ; le match
 *      attend, puis reprend ; « Passer » la ferme ;
 *   4. l'entracte (JP, 24 déc. 2026) : deux ou trois plans, la glace et le tableau visibles, les stats si on les demande, le bouton de la suite ;
 *   5. le réglage « Encadrés » fermé : ni ligne, ni plateau.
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
  for (const pas of ['clubs']) { await p.evaluate(() => document.querySelector('[data-sg="clubs"]').click()); await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`); }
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

/* ---------- l'avant-match ---------- */
/* Un plan à l'écran : ce qui sort, déborde, s'écrit trop petit ou passe sur le bouton. */
const TEXTES = 'h2, h3, h4, p, b, small, figcaption, td, th, .btn, .sg-photo, .sg-pres-ecu, .sg-stat-tele > span';
const lireLePlan = p => p.evaluate(T => {
  const R = document.querySelector('.sg-rideau'), E = R.querySelector('.sg-ecran'), fautes = [], r = n => n.getBoundingClientRect(), bt = r(R.querySelector('.btn[data-rideau]'));
  for (const n of R.querySelectorAll(T)) {
    const q = r(n);
    if (!q.width) continue;
    if (q.left < -1 || q.top < -1 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1) fautes.push(`« ${n.textContent || n.className} » sort de l'écran`);
    if (n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== 'inline') fautes.push(`« ${n.textContent} » déborde`);
    if (n.textContent.trim() && parseFloat(getComputedStyle(n).fontSize) < 14) fautes.push(`« ${n.textContent} » sous 14 px`);
    if (E.contains(n) && q.bottom > bt.top + 1 && q.top < bt.bottom - 1 && q.right > bt.left + 1 && q.left < bt.right - 1) fautes.push(`« ${n.textContent || n.className} » sur le bouton`);
  }
  return { fautes, ecussons: [...E.querySelectorAll('.sg-pres-ecu img')].filter(i => i.naturalWidth).length, partants: E.querySelectorAll('.sg-s-depart div > b').length, points: R.querySelectorAll('.sg-points i').length, passifs: E.querySelectorAll('.sg-insigne').length, texte: E.innerText.replace(/\s+/g, ' ') };
}, TEXTES);
for (const [ou, ecran] of [['debout', DEBOUT], ['debout à 320', { width: 320, height: 568 }], ['couché', COUCHE], ['couché à 640', { width: 640, height: 360 }]]) {
  const { ctx, p } = await page(ecran), quel = ou.replace(/ à /, '-'), vus = [];
  await ouvrir(p, reglages(ecran));
  await lancer(p);
  const debut = Date.now();
  for (let i = 0; i < 4; i++) {
    await p.waitForTimeout(700); await photo(p, `avant-match-${i + 1}-${quel}`);
    vus.push(await lireLePlan(p));
    if (ou !== 'debout' && i < 3) { await p.touchscreen.tap(ecran.width / 2, ecran.height * 0.4); await p.waitForTimeout(200); }
    else if (i < 3) await p.waitForFunction(t => document.querySelector('.sg-rideau .sg-ecran').innerText.replace(/\s+/g, ' ') !== t, vus[i].texte, { timeout: 8000, polling: 'raf' }).catch(() => {});
  }
  const fautes = vus.flatMap(v => v.fautes);
  informer(`avant-match, ${ou}`, vus.map(v => v.texte).join(' | '));
  exiger(`avant-match, ${ou} : quatre plans, les deux écussons d'abord, six joueurs à passif, les douze partants à la fin ; rien ne sort ni ne déborde`, new Set(vus.map(v => v.texte)).size === 4 && vus[0].ecussons === 2 && vus[0].points === 4 && vus[1].passifs === 6 && vus[3].partants === 12 && !fautes.length, fautes.slice(0, 3).join(' ; ') || JSON.stringify(vus.map(v => [v.ecussons, v.passifs, v.partants])));
  if (ou === 'debout') {
    const ferme = () => p.waitForFunction(() => document.querySelector('.sg-rideau').hidden, null, { timeout: 15000, polling: 'raf' });
    await ferme();
    const un = (Date.now() - debut) / 1000;
    // le deuxième, dans la même visite : très court
    await p.evaluate(() => document.querySelector('[data-sg="pause"]').click());
    await p.waitForSelector('[data-pause="reprendre"]');
    await p.evaluate(() => document.querySelector('[data-pause="quitter"]').click());
    await p.waitForTimeout(500);
    await p.evaluate(() => { if (!document.querySelector('.sg-accueil')) document.querySelector('[data-menu="glace"]').click(); });
    await p.waitForSelector('.sg-accueil'); await p.waitForTimeout(300);
    await lancer(p);
    const d = Date.now(); await ferme();
    const deux = (Date.now() - d) / 1000;
    exiger('il se ferme seul, en 19 s au plus ; dans la même visite, bien plus vite', un > 3 && un < 19 && deux < un - 1 && deux < un * 0.6, `${un.toFixed(1)} s, puis ${deux.toFixed(1)} s`);
  } else {
    await p.tap('.sg-rideau [data-rideau].btn'); await p.waitForTimeout(250);
    const T = await p.evaluate(() => ({ cache: document.querySelector('.sg-rideau').hidden, gestes: globalThis.__sgMesure.slice(-20).flatMap(m => m.gestes || []) }));
    exiger(`avant-match, ${ou} : un toucher change de plan, le bouton le passe, sans geste de jeu`, T.cache && !T.gestes.length, JSON.stringify(T));
  }
  await ctx.close();
}

/* ---------- les encadrés ---------- */
/* Reprend un match avancé par l'IA : au début d'un arrêt (`arret`), un gel ou un dégagement, ou en plein jeu. */
async function repris(ecran, { arret, essai = 0, avant, fin, ...plus }) {
  const { ctx, p } = await page(ecran), R = reglages(ecran, plus);
  await ouvrir(p, R); await lancer(p);
  await p.evaluate(() => document.querySelector('[data-rideau]').click());
  await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('[data-sg="pause"]').click());
  const garde = await p.evaluate(async ({ arret, essai, fin }) => {
    const { figer, degeler, avancer } = await import('/js/physique.js'), { decisionIA } = await import('/js/glace-ia.js');
    const g = JSON.parse(localStorage.getItem('cap82_glace_match')), e = degeler(g.etat, decisionIA), M = e.match, H = M.humain;
    M.humain = null;
    let avant = null, autre = null;   // `autre` : le dernier sifflet de n'importe quel arrêt ; un match sur six finit sans gel ni dégagement au bon moment (PR 886)
    for (let k = 0; k < 60 * 900 && !M.fini; k++) {
      avancer(e, {}, 1 / 60);
      const neuf = e.arret && !avant; avant = e.arret;
      if (arret && neuf && M.reste >= 20 && /^(gel|degagement|horsjeu|vitre)$/.test(e.arret.genre || '')) { M.humain = H; autre = JSON.stringify(figer(e)); M.humain = null; }
      if (fin) { if (M.periode === 2 && M.reste < 0.8 && !e.arret && !e.mej) break; continue; }
      if (k < 60 * 45 || M.reste < 20) continue;
      if (arret ? neuf && /^(gel|degagement)$/.test(e.arret.genre || '') && M.tirs.A + M.tirs.B >= 4 : !e.arret && !e.mej && k > 60 * (50 + 7 * essai)) break;
    }
    if (!arret) for (const G of e.gardiens) { G.arrets = 10; G.contre = 0; }   // de quoi dire, à coup sûr : « 10 arrêts, aucun but »
    if (arret && M.fini && !autre) return null;   // aucun sifflet du tout, deux matchs sur trente (PR 890) : un autre match
    M.humain = H; g.etat = arret && M.fini && autre ? JSON.parse(autre) : figer(e);
    return JSON.stringify(g);
  }, { arret, essai, fin });
  if (!garde) { await ctx.close(); return repris(ecran, { arret, essai, avant, fin, ...plus }); }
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
        // debout, la ligne est collée sous le tableau, et finit plus haut que l'ancien tableau de 100 px : elle ne prend pas de glace de plus
        const T = de(document.querySelector('.sg-tableau')), sous = innerHeight > innerWidth;
        if (sous && (r.left < T.x0 - 0.5 || r.right > T.x1 + 0.5 || Math.abs(r.top - T.y1) > 0.5)) f.push('pas collée sous le tableau');
        if (sous && r.bottom - T.y0 > 100.5) f.push('plus basse que l\'ancien tableau');
        (m.mobiles || []).forEach((q, i, l) => { if (!sous && touche(q)) f.push(i === l.length - 1 ? 'la rondelle' : 'un joueur'); });
        for (const s of ['.sg-rond', '.sg-haut > *', '.sg-punis', '.sg-flash', '.sg-bas > *']) for (const x of document.querySelectorAll(s)) if (x.offsetWidth && getComputedStyle(x).visibility !== 'hidden' && touche(de(x))) f.push(s);
        if (m.radar && m.radar.x0 != null && touche(m.radar)) f.push('le radar');
        if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) f.push('hors de l\'écran');
        if (n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1) f.push('déborde');
        for (const x of n.querySelectorAll('b, i, p, h4, span')) {
          if (x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline') f.push(`« ${x.textContent} » coupé`);
          if (x.textContent.trim() && !x.closest('.sg-mug') && parseFloat(getComputedStyle(x).fontSize) < 14) f.push(`« ${x.textContent} » sous 14 px`);
        }
      }
      V.push({ coupe: m.arret || m.seul, plateau: m.plateau || null, horloge: h, balai: !document.querySelector('.sg-balai').hidden, arret: /arrêt/.test(h), e: m.encadre && { ...m.encadre, texte: n.innerText.replace(/\s+/g, ' ') }, f, gestes: m.gestes });
      return 0;
    };
    document.querySelector('[data-pause="reprendre"]').click();
  });
  return { ctx, p };
}
const attend = (p, f, ms) => p.waitForFunction(f, null, { timeout: ms, polling: 'raf' }).then(() => true, () => false);

for (const [ou, ecran, plus] of [['debout, une main', DEBOUT, {}], ['debout, les boutons', DEBOUT, { mains: 'boutons' }], ['couché', COUCHE, { mains: 'boutons' }]]) {
  let vu = false;
  for (let essai = 0; essai < 4 && !vu; essai++) {   // couché, l'endroit peut être pris : un autre moment du match
    const { ctx, p } = await repris(ecran, { ...plus, arret: false, essai });
    vu = await attend(p, () => globalThis.__vus.some(v => v.e), 12000);
    if (vu) {
      await p.waitForTimeout(500); await photo(p, `ligne-${ou.replace(/, | /g, '-')}`);
      if (ecran === DEBOUT && !plus.mains) exiger('un toucher sur la ligne arrive au jeu', await p.evaluate(() => { const r = document.querySelector('.sg-encadre').getBoundingClientRect(), n = r.width && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !n || !n.closest('.sg-encadre'); }));
      await p.waitForTimeout(3000);
      const V = await p.evaluate(() => globalThis.__vus), l = V.filter(v => v.e), fautes = [...new Set(l.flatMap(v => v.f))];
      informer(`${ou}, la ligne`, `${l[0].e.texte} (${l.length} images)`);
      exiger(`${ou}, la ligne : rien de touché, rien de coupé, 14 px au moins`, !fautes.length, fautes.slice(0, 4).join(' ; '));
      // le sifflet et une échappée la font partir, c'est voulu : le moment ne prouve rien, on en prend un autre (jamais au dernier)
      if (ecran === DEBOUT && l.length <= 30 && essai < 3 && V[V.findLastIndex(v => v.e) + 1]?.coupe) { informer(`${ou} : le jeu a coupé la stat, un autre moment`, `${l.length} images`); vu = false; }
      else if (ecran === DEBOUT) exiger(`${ou} : la stat reste au tableau plus d'une seconde`, l.length > 30, `${l.length} images`);
    }
    await ctx.close();
  }
  exiger(`${ou} : une ligne est sortie`, vu);
}

/* ---------- le plateau ---------- */
/* Ce que la bande montre : ce qui sort de l'écran, se coupe ou s'écrit trop petit ; la part de l'écran au-dessus d'elle ; ce qui reste du jeu. */
const lirePlateau = (p, ou = '.sg-tele', quoi = ou) => p.evaluate(([ou, quoi, T0]) => {
  const P = document.querySelector(ou), fautes = [], A = document.querySelector('.sg-arene'), c = A.hidden || A.querySelector('.sg-plan').hidden ? document.querySelector('.sg-canvas') : A.querySelector('canvas'), T = document.querySelector('.sg-tableau').getBoundingClientRect(), r = document.querySelector(quoi).firstElementChild.getBoundingClientRect();
  for (const n of P.querySelectorAll(T0)) {
    const q = n.getBoundingClientRect();
    if (!q.width) continue;
    if (q.left < -1 || q.top < -1 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1) fautes.push(`« ${n.textContent} » sort de l'écran`);
    if (n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== 'inline') fautes.push(`« ${n.textContent} » déborde`);
    if (n.textContent.trim() && parseFloat(getComputedStyle(n).fontSize) < 14) fautes.push(`« ${n.textContent} » sous 14 px`);
  }
  if (r.top < T.bottom && r.left < T.right) fautes.push('la bande sur le tableau');
  for (const i of A.hidden ? [] : A.querySelectorAll('.sg-visages img')) { const q = i.getBoundingClientRect(); if (q.left < -1 || q.right > innerWidth + 1 || (q.top < T.bottom - 1 && q.left < T.right - 1 && q.right > T.left + 1)) fautes.push('un visage hors de l\'écran ou sur le tableau'); if (q.height > innerHeight * 0.4) fautes.push('un visage qui cache l\'aréna'); }
  const pose = c.getContext('2d').getImageData(0, 0, c.width, Math.round(c.height / 2)).data;
  return { fautes, texte: P.innerText.replace(/\s+/g, ' '), glace: 1 - r.width * r.height / (innerWidth * innerHeight), tableau: getComputedStyle(document.querySelector('.sg-tableau')).visibility === 'visible',
    peinte: pose.some((v, k) => k % 4 < 3 && v > 200), faces: [...document.querySelectorAll('.sg-arene:not([hidden]) .sg-visages img')].map(i => i.naturalWidth > 0),
    reste: ['.sg-punis', '.sg-flash', '.sg-bas', '.sg-doigt', '[data-sg="pause"]'].filter(s => { const n = document.querySelector(s); return n && getComputedStyle(n).visibility !== 'hidden'; }) };
}, [ou, quoi, TEXTES]);
const GENRES = ['vedette', 'clubs', 'trio', 'gardiens', 'fiche'], libre = quoi => (/ (Fiche|Matchs|Victoires|Gardien) /.test(quoi) ? 0.55 : 0.75);   // un tableau (l'année, les alignements du premier arrêt) a cinq ou six rangs, une bande n'en a qu'un
await Promise.all([['debout', DEBOUT], ['debout à 320', { width: 320, height: 568 }], ['couché', COUCHE]].map(async ([ou, ecran]) => {
  const { ctx, p } = await repris(ecran, { arret: true });
  exiger(`${ou} : à l'arrêt, un plateau`, await attend(p, () => globalThis.__vus.some(v => v.plateau), 25000));
  await p.waitForTimeout(1700); await photo(p, `plateau-${ou.replace(/ à /, '-')}`);
  const L = await lirePlateau(p);
  informer(`${ou}, le plateau`, L.texte);
  exiger(`${ou} : la bande prend moins du quart de l'écran (un tableau de l'année, moins de la moitié), l'aréna et le tableau restent ; ni boutons, ni annonce`, L.glace >= libre(L.texte) && L.peinte && L.tableau && !L.reste.length, `${L.glace.toFixed(2)} ${JSON.stringify(L.reste)}`);
  exiger(`${ou} : chaque visage est chargé`, L.faces.every(Boolean), JSON.stringify(L.faces));
  exiger(`${ou} : tout se lit en entier`, !L.fautes.length, L.fautes.slice(0, 4).join(' ; '));
  await attend(p, () => globalThis.__vus.some(v => v.plateau) && !globalThis.__vus.at(-1).plateau, 20000);
  const V = await p.evaluate(() => globalThis.__vus), i = V.findIndex(v => v.plateau), l = V.slice(i).filter((v, k, t) => v.plateau && t.slice(0, k).every(x => x.plateau));
  exiger(`${ou} : un balayage du club avant et à la fin, le match attend dessous`, V.slice(Math.max(0, i - 20), i + 5).some(v => v.balai) && l.slice(-20).some(v => v.balai) && new Set(l.map(v => v.horloge)).size === 1, `${new Set(l.map(v => v.horloge)).size}`);
  // chaque genre, posé à la même place par la même fonction, avec les plus longs noms de la base
  for (const g of GENRES) {
    const M = await (async () => {
      await p.evaluate(async g => {
        const { plateau } = await import('/js/glace-encadres.js'), long = ['Pierre-Luc Letourneau-Leblond', 'Jacob Bernard-Docker', 'Michael Brandsegg-Nygård'];
        const q = { vedette: { eq: 'A', ids: ['0'], chiffres: [['But', 3], ['Passe', 2], ['Tir', 12], ['Mise en échec', 11]] }, trio: { eq: 'B', ids: ['0', '1', '2'] },
          clubs: { mot: 'Avantages numériques', a: 100, b: 0, u: ' %' }, gardiens: { eq: 'A', ids: ['0'], chiffres: [['Arrêt', 38], ['But contre', 11]] },
          fiche: { ids: ['0', '1'], rangs: [['49-20-11-10', 'Fiche', '60-8-12-10'], [109, 'Points', 132], [401, 'Buts pour', 387], [298, 'Buts contre', 171], ['12e', 'Rang', '1er']] } }[g];
        document.querySelector('.sg').classList.add('sg-habille');
        document.querySelector('.sg-tele').innerHTML = plateau({ genre: g, ...q }, { bg: e => (e === 'A' ? '#003087' : '#fcb514'), ink: e => (e === 'A' ? '#fff' : '#000'), ecusson: () => 'img/logos/MTL.svg', nom: i => long[i], an: () => '1984-85', saison: () => ({ an: '1984-85', dit: '73 buts · 135 passes · 208 points' }) });
      }, g);
      await p.waitForTimeout(600); await photo(p, `plateau-${g}-${ou.replace(/ à /, '-')}`);
      return lirePlateau(p);
    })();
    exiger(`${ou}, ${g} : les plus longs noms, tout en entier, la glace visible`, !M.fautes.length && M.glace >= (g === 'fiche' ? 0.5 : 0.7), `${M.glace.toFixed(2)} ${M.fautes.slice(0, 4).join(' ; ')}`);
  }
  await ctx.close();
}));
{
  let ctx, p;
  for (let essai = 0; essai < 3; essai++) {   // l'arrêt peut montrer une reprise plutôt qu'un plateau : un autre match
    ({ ctx, p } = await repris(DEBOUT, { arret: true }));
    if (await attend(p, () => globalThis.__vus.some(v => v.plateau), 15000) || essai === 2) break;
    await ctx.close();
  }
  await p.waitForTimeout(700);
  await p.touchscreen.tap(200, 500); await p.waitForTimeout(150);
  const reste = await p.evaluate(() => !!globalThis.__vus.at(-1).plateau);
  await p.tap('.sg-passer', { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(200);
  const F = await p.evaluate(() => ({ plateau: globalThis.__vus.at(-1).plateau, decor: document.querySelector('.sg').className, gestes: globalThis.__vus.slice(-20).flatMap(v => v.gestes || []) }));
  exiger('un toucher à côté ne passe rien ; « Passer » le ferme, sans geste de jeu', reste && !F.plateau && F.decor === 'sg' && !F.gestes.length, JSON.stringify({ reste, ...F }));
  await ctx.close();
}
/* ---------- l'entracte ---------- */
await Promise.all([['debout', DEBOUT, {}], ['debout à 320', { width: 320, height: 568 }, {}], ['couché', COUCHE, {}], ['couché à 640, sans encadrés', { width: 640, height: 360 }, { encadres: false }]].map(async ([ou, ecran, plus]) => {
  const { ctx, p } = await repris(ecran, { fin: true, ...plus }), quel = ou.replace(/ à |, | /g, '-');
  exiger(`l'entracte, ${ou} : l'analyse et le bouton`, await p.waitForSelector('.sg-entracte:not([hidden]) [data-rideau]', { timeout: 25000 }).then(() => true, () => false));
  await p.waitForTimeout(2500); await photo(p, `entracte-${quel}`);
  const bouton = () => p.evaluate(() => { const r = document.querySelector('.sg-entracte .btn[data-rideau]').getBoundingClientRect(); return r.top > 0 && r.bottom <= innerHeight && r.height >= 44; });
  const lus = [];
  for (let i = 0, n = await p.evaluate(() => document.querySelectorAll('.sg-points i').length); i < n; i++) {
    if (i) { await p.touchscreen.tap(ecran.width / 2, ecran.height * 0.35); await p.waitForTimeout(1500); await photo(p, `entracte-${i + 1}-${quel}`); }
    lus.push(await lirePlateau(p, '.sg-entracte', '.sg-entracte .sg-ecran'));
  }
  informer(`l'entracte, ${ou}`, lus.map(l => l.texte).join(' | '));
  const F = lus.flatMap(l => l.fautes);
  exiger('… deux ou trois plans, la glace et le tableau au-dessus, tout en entier, le bouton à portée du pouce', lus.length >= 2 && lus.length <= 3 && new Set(lus.map(l => l.texte)).size === lus.length && lus.every(l => l.peinte && l.tableau && !l.reste.length && l.glace >= 0.45) && !F.length && /fin de la deuxième/i.test(lus[0].texte) && await bouton(), `${lus.map(l => l.glace.toFixed(2))} ${lus[0].reste} ${F.slice(0, 4).join(' ; ')}`);
  await p.tap('.sg-vers-stats'); await p.waitForTimeout(300); await photo(p, `entracte-stats-${quel}`);
  const D = await lirePlateau(p, '.sg-entracte', '.sg-entracte .sg-ecran');
  exiger('… un toucher ouvre toutes les stats, en entier', /Tirs bloqués/.test(D.texte) && /Minutes de punition/.test(D.texte) && !D.fautes.length && await bouton(), D.fautes.slice(0, 4).join(' ; '));
  await p.tap('.sg-entracte .btn[data-rideau]'); await p.waitForTimeout(400);
  exiger('… et la troisième commence', await p.evaluate(() => document.querySelector('.sg-rideau').hidden));
  await ctx.close();
}));
{
  const { ctx, p } = await repris(DEBOUT, { arret: true, encadres: false });
  await p.waitForTimeout(5000);
  exiger('le réglage fermé : ni ligne, ni plateau', await p.evaluate(() => globalThis.__vus.length > 20 && globalThis.__vus.some(v => v.arret) && globalThis.__vus.every(v => !v.e && !v.plateau)));
  await ctx.close();
}
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));
await b.close();
verdict('Les encadrés et la diffusion (Sur glace)');
