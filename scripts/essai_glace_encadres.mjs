/*
 * LES ENCADRÉS ET LA PRÉSENTATION À L'ÉCRAN, SUR GLACE (JP, 22 déc. 2026 ; docs/decisions.md). Un vrai Chromium en téléphone,
 * le vrai jeu : un match gardé est avancé par l'IA jusqu'à un arrêt (ou jusqu'à un moment de jeu), puis repris.
 *
 *   1. la présentation : les deux écussons chargés, les deux gardiens, rien ne sort ni ne déborde ; elle se ferme seule, plus
 *      vite la deuxième fois, et un toucher la passe sans geste de jeu ;
 *   2. une ligne en jeu, debout et couché : à chaque image, elle ne touche ni un joueur, ni la rondelle, ni un bouton ; rien ne se
 *      coupe ; 14 px au moins ; un toucher à sa place arrive au jeu ;
 *   3. à un arrêt, un plateau (JP, 24 déc. 2026 : *ça remplace le jeu, comme à la télé*) : il couvre tout l'écran, plus rien du jeu
 *      par-dessus, tout se lit en entier, le balayage avant et après ; le match attend, puis reprend ; « Passer » le ferme ;
 *   4. l'entracte (JP, 24 déc. 2026) : le bilan, l'analyse, puis les stats et le bouton ; « Passer » mène droit au bouton ;
 *   5. le réglage « Encadrés » fermé : ni ligne, ni plateau, l'entracte à ses stats tout de suite.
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
    let avant = null;
    for (let k = 0; k < 60 * 900 && !M.fini; k++) {
      avancer(e, {}, 1 / 60);
      const neuf = e.arret && !avant; avant = e.arret;
      if (fin) { if (M.periode === 2 && M.reste < 0.8 && !e.arret && !e.mej) break; continue; }
      if (k < 60 * 45 || M.reste < 20) continue;
      if (arret ? neuf && /^(gel|degagement)$/.test(e.arret.genre || '') && M.tirs.A + M.tirs.B >= 4 : !e.arret && !e.mej && k > 60 * (50 + 7 * essai)) break;
    }
    if (!arret) for (const G of e.gardiens) { G.arrets = 10; G.contre = 0; }   // de quoi dire, à coup sûr : « 10 arrêts, aucun but »
    M.humain = H; g.etat = figer(e);
    return JSON.stringify(g);
  }, { arret, essai, fin });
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
        const T = de(document.querySelector('.sg-tableau')), dedans = innerHeight > innerWidth;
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
      V.push({ plateau: m.plateau || null, horloge: h, balai: !document.querySelector('.sg-balai').hidden, arret: /arrêt/.test(h), e: m.encadre && { ...m.encadre, texte: n.innerText.replace(/\s+/g, ' ') }, f, gestes: m.gestes });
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
      const l = (await p.evaluate(() => globalThis.__vus)).filter(v => v.e), fautes = [...new Set(l.flatMap(v => v.f))];
      informer(`${ou}, la ligne`, `${l[0].e.texte} (${l.length} images)`);
      exiger(`${ou}, la ligne : rien de touché, rien de coupé, 14 px au moins`, !fautes.length, fautes.slice(0, 4).join(' ; '));
      if (ecran === DEBOUT) exiger(`${ou} : la stat reste au tableau plus d'une seconde`, l.length > 30, `${l.length} images`);
    }
    await ctx.close();
  }
  exiger(`${ou} : une ligne est sortie`, vu);
}

/* ---------- le plateau ---------- */
/* Ce que le plateau montre : ce qui sort de l'écran, se coupe ou s'écrit trop petit ; ce qui reste du jeu par-dessus. */
const lirePlateau = (p, ou = '.sg-plateau') => p.evaluate(ou => {
  const P = document.querySelector(ou), r = P.getBoundingClientRect(), fautes = [], bt = document.querySelector('.sg-passer').getBoundingClientRect();
  for (const n of P.querySelectorAll('h3, h3 *, .sg-pl-score *, .sg-pl-rangs *, .sg-pl-tuiles *, .sg-pl-trio *, .sg-pl-lignes *, .sg-pl-nom')) {
    const q = n.getBoundingClientRect();
    if (n.closest('.sg-pl-photo') || !q.width) continue;
    if (q.left < -1 || q.top < -1 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1) fautes.push(`« ${n.textContent} » sort de l'écran`);
    if (n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== 'inline') fautes.push(`« ${n.textContent} » déborde`);
    if (n.textContent.trim() && parseFloat(getComputedStyle(n).fontSize) < 14) fautes.push(`« ${n.textContent} » sous 14 px`);
    if (n.matches('b') && q.left < bt.right && q.right > bt.left && q.top < bt.bottom && q.bottom > bt.top) fautes.push(`« ${n.textContent} » sous le bouton`);
  }
  return { fautes, texte: P.innerText.replace(/\s+/g, ' '), plein: r.left === 0 && r.top === 0 && r.width === innerWidth && r.height === innerHeight && getComputedStyle(P).visibility === 'visible',
    heros: [...P.querySelectorAll('[data-heros]')].map(c => c.width > 50 && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(v => v)),
    reste: ['.sg-haut', '.sg-punis', '.sg-flash', '.sg-bas', '.sg-doigt'].filter(s => { const n = document.querySelector(s); return n && getComputedStyle(n).visibility !== 'hidden'; }) };
}, ou);
const GENRES = ['vedette', 'clubs', 'trio', 'gardiens', 'bilan', 'analyse'];
await Promise.all([['debout', DEBOUT], ['debout à 320', { width: 320, height: 568 }], ['couché', COUCHE]].map(async ([ou, ecran]) => {
  const { ctx, p } = await repris(ecran, { arret: true });
  exiger(`${ou} : à l'arrêt, un plateau`, await attend(p, () => globalThis.__vus.some(v => v.plateau), 25000));
  await p.waitForTimeout(1700); await photo(p, `plateau-${ou.replace(/ à /, '-')}`);
  const L = await lirePlateau(p);
  informer(`${ou}, le plateau`, L.texte);
  exiger(`${ou} : il couvre tout l'écran, plus rien du jeu`, L.plein && !L.reste.length, JSON.stringify(L.reste));
  exiger(`${ou} : les joueurs y sont, dessinés`, L.heros.length > 0 && L.heros.every(Boolean), JSON.stringify(L.heros));
  exiger(`${ou} : tout se lit en entier`, !L.fautes.length, L.fautes.slice(0, 4).join(' ; '));
  await attend(p, () => globalThis.__vus.some(v => v.plateau) && !globalThis.__vus.at(-1).plateau, 20000);
  const V = await p.evaluate(() => globalThis.__vus), i = V.findIndex(v => v.plateau), l = V.slice(i).filter((v, k, t) => v.plateau && t.slice(0, k).every(x => x.plateau));
  exiger(`${ou} : le balayage avant et après, le match attend dessous`, V[i - 1].balai && l.at(-1).balai && l.some(v => !v.balai) && new Set(l.map(v => v.horloge)).size === 1, `${V[i - 1].balai} ${l.at(-1).balai} ${new Set(l.map(v => v.horloge)).size}`);
  // chaque genre, posé à la même place par la même fonction, avec les plus longs noms de la base
  for (const g of GENRES) {
    const M = await (async () => {
      await p.evaluate(async g => {
        const { plateau } = await import('/js/glace-encadres.js'), long = ['Letourneau-Leblond', 'Bernard-Docker', 'Brandsegg-Nygård'];
        const q = { vedette: { eq: 'A', ids: ['a'], titre: long[0], chiffres: [['But', 3], ['Passe', 2], ['Tir', 12], ['Mise en échec', 11]] }, trio: { eq: 'B', ids: ['0', '1', '2'], titre: `Trio de ${long[0]}` },
          clubs: { ids: ['0', '1'], titre: 'Ce match', rangs: [['Tirs', 31, 28], ['Mises en échec', 24, 19], ['Temps en zone', 100, 0, '%'], ['Mises en jeu', 22, 18]] }, gardiens: { ids: ['G:A', 'G:B'], titre: 'Les gardiens', rangs: [['Arrêts', 28, 31], ['Tirs arrêtés', 100, 92, '%'], ['Buts accordés', 0, 3]] },
          bilan: { ids: ['0', '1'], titre: 'Fin de la prolongation', rangs: [['Tirs, cette période', 21, 18], ['Tirs, ce match', 45, 38], ['Mises en échec', 24, 19]] },
          analyse: { eq: 'A', ids: ['0'], titre: 'L\'analyse', lignes: [{ eq: 'A', gros: '10 – 10', dit: 'Les Maple Leafs renversent le match : 4 buts sans réplique dans la période.' }, { eq: null, gros: '21 – 18', dit: `Les Golden Knights dominent les tirs, mais ${long[0]} tient bon : 38 arrêts.` }, { eq: 'B', gros: '5 points', dit: `${long[0]} mène l'attaque : 3 buts, 2 passes.` }] } }[g];
        document.querySelector('.sg').classList.add('sg-decor');
        document.querySelector('.sg-plateau').innerHTML = plateau({ genre: g, ...q }, { bg: e => (e === 'A' ? '#003087' : '#fcb514'), ink: () => '#fff', ecusson: () => 'img/logos/MTL.svg', points: () => 10, quand: 'prol. · 4:12', visage: () => '', cote: () => 100, nom: i => long[+i] || long[0], stats: () => '3 buts, 2 passes', buts: () => 1, gaucher: () => false });
      }, g);
      await p.waitForTimeout(g === 'analyse' ? 4400 : 1500); await photo(p, `plateau-${g}-${ou.replace(/ à /, '-')}`);
      return lirePlateau(p);
    })();
    exiger(`${ou}, ${g} : les plus longs noms, tout en entier`, !M.fautes.length, M.fautes.slice(0, 4).join(' ; '));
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
/* ---------- l'écusson du gaucher ---------- */
{
  // vu dans la vidéo du 25 déc. 2026 : « OILERS » à l'envers sur le chandail d'un gaucher. Un écusson rouge à gauche, vert à droite : dans le même ordre pour les deux
  const { ctx, p } = await page(DEBOUT);
  await ouvrir(p, reglages(DEBOUT));
  const X = await p.evaluate(async () => {
    const { heros } = await import('/js/glace-heros.js'), c = document.createElement('canvas'); c.width = 200; c.height = 160;
    const g = c.getContext('2d'); g.fillStyle = '#ff0000'; g.fillRect(0, 0, 100, 160); g.fillStyle = '#00ff00'; g.fillRect(100, 0, 100, 160);
    const D = document.createElement('div'); D.style.cssText = 'position:fixed;inset:0;z-index:99;background:#000';
    D.innerHTML = ['', 'data-miroir'].map(m => `<canvas data-heros data-eq="A" data-geste="fete" data-vite ${m} style="width:300px;height:400px"></canvas>`).join(''); document.body.append(D);
    const bleu = '#0000c0', tenue = { seconde: bleu, bg: bleu, ink: '#ffffff', epaule: bleu, casque: bleu, pantalon: bleu, tribune: [bleu, bleu] };   // la forme d'`enCouleur`, js/sur-glace.js
    const S = heros(D, { A: tenue }, { ecusson: () => c.toDataURL() });
    S.lancer(); await new Promise(r => setTimeout(r, 2500)); S.arreter();
    return [...D.querySelectorAll('canvas')].map(n => {
      const v = n.getContext('2d').getImageData(0, 0, n.width, n.height).data, r = [0, 0], q = [0, 0];
      for (let k = 0; k < v.length; k += 4) { const x = (k / 4) % n.width; if (v[k] > 200 && v[k + 1] < 60 && v[k + 2] < 60) { r[0] += x; r[1]++; } if (v[k + 1] > 200 && v[k] < 60 && v[k + 2] < 60) { q[0] += x; q[1]++; } }
      return { rouge: Math.round(r[0] / r[1]), vert: Math.round(q[0] / q[1]) };
    });
  });
  exiger('l\'écusson se lit à l\'endroit, même sur un gaucher', X.length === 2 && X.every(x => x.rouge < x.vert), JSON.stringify(X));
  await ctx.close();
}

/* ---------- l'entracte ---------- */
await Promise.all([['debout', DEBOUT, {}], ['debout à 320', { width: 320, height: 568 }, { passe: true }], ['couché', COUCHE, { passe: true }], ['sans encadrés', DEBOUT, { encadres: false }]].map(async ([ou, ecran, { passe, ...plus }]) => {
  const { ctx, p } = await repris(ecran, { fin: true, ...plus }), quel = ou.replace(/ à | /, '-');
  if (plus.encadres !== false) {
    exiger(`l'entracte, ${ou} : le bilan de la période`, await attend(p, () => globalThis.__vus.at(-1)?.plateau?.startsWith('bilan'), 25000));
    await p.waitForTimeout(1800); await photo(p, `entracte-bilan-${quel}`);
    const B = await lirePlateau(p);
    exiger('… un joueur de chaque club, tout en entier', B.heros.length === 2 && B.heros.every(Boolean) && B.plein && !B.reste.length && !B.fautes.length && /FIN DE LA DEUXIÈME/i.test(B.texte), B.fautes.join(' ; ') || B.texte);
    if (passe) await p.tap('.sg-passer', { timeout: 5000 }).catch(() => {});
    else {
      exiger('… puis l\'analyse', await attend(p, () => globalThis.__vus.at(-1)?.plateau?.startsWith('analyse') && !globalThis.__vus.at(-1).balai, 12000));
      await p.waitForTimeout(4500); await photo(p, `entracte-analyse-${quel}`);
      const A = await lirePlateau(p);
      informer('l\'analyse', A.texte);
      exiger('… deux ou trois phrases, son joueur, tout en entier', A.heros.length === 1 && A.heros[0] && !A.fautes.length && (await p.$$('.sg-pl-lignes p')).length >= 2, A.fautes.join(' ; '));
    }
  }
  exiger(`l'entracte, ${ou} : ${passe ? '« Passer » mène droit aux stats et au bouton' : 'les stats et le bouton'}`, await p.waitForSelector('.sg-entracte:not([hidden]) [data-rideau]', { timeout: passe ? 1500 : 25000 }).then(() => true, () => false));
  await p.waitForTimeout(1800); await photo(p, `entracte-stats-${quel}`);
  const S = await lirePlateau(p, '.sg-entracte'), bouton = await p.evaluate(() => { const r = document.querySelector('.sg-entracte [data-rideau]').getBoundingClientRect(); return r.top > 0 && r.bottom <= innerHeight && r.height >= 44; });
  exiger('… tout en entier, le bouton à portée du pouce', !S.fautes.length && bouton, S.fautes.slice(0, 4).join(' ; '));
  await p.tap('.sg-entracte [data-rideau]'); await p.waitForTimeout(400);
  exiger('… et la troisième commence', await p.evaluate(() => document.querySelector('.sg-rideau').hidden && !document.querySelector('.sg').matches('.sg-decor')));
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
verdict('Les encadrés et la présentation (Sur glace)');
