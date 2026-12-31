/*
 * LA TAILLE DES JOUEURS SUR LA PATINOIRE (JP, 22 déc. 2026 : « Joueurs plus gros », « Grossir Les joueurs sur la taille de
 * patinoire » ; docs/decisions.md). Un vrai Chromium en téléphone, un vrai match arrêté ; chaque joueur est dessiné par le code
 * du jeu, seul sur un canevas vide, et on mesure son encre, en Pixels et en Lisse, dans huit directions :
 *
 *   1. un patineur a grossi de `GROSSEUR.joueur` contre le même dessin à 1, autant en Pixels qu'en Lisse, et d'au moins 20 % ;
 *   2. ses patins n'ont pas bougé : le bas du corps reste où le moteur le met ;
 *   3. la lame du moteur, où se tient la rondelle du porteur, est sur le bâton dessiné ; au tir armé, le bâton recule (le
 *      dessin le veut) : il n'en est pas plus loin qu'à 1 ;
 *   4. le gardien en garde n'a pas l'air plus large que ce qu'il couvre (deux fois `GARDIEN.demi`) ;
 *   5. (informé, pas jugé) ce que coûte une image, le processeur freiné quatre fois, à 1 et à la taille du jeu ;
 *   6. LA TAILLE ET LE POIDS (JP, 23 déc. 2026 ; `GABARIT`) : le plus petit de la base (Nathan Gerbe, 5 pi 4 po, 176 lb) et le
 *      plus grand (Matt Rempe, 6 pi 9 po, 268 lb) se distinguent à l'œil (le grand au moins 25 % plus haut), dans le rapport
 *      que dit `gabaritDessine` ; leurs patins restent au sol, la rondelle sur leur palette ; une capture des deux côte à côte
 *      par dessin (`CAPTURES`, un dossier : par défaut, aucune).
 *
 *   node scripts/essai_glace_grosseur.mjs http://localhost:8000     (Playwright ; `CHROMIUM` : un autre ; une minute)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';
import { GARDIEN } from '../js/physique.js';
import { gabaritDessine } from '../js/sur-glace.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8000';
const SOURCE = readFileSync(new URL('../js/sur-glace.js', import.meta.url), 'utf8');
const GROS = Number((SOURCE.match(/const GROSSEUR = \{ joueur: ([\d.]+)/) || [])[1]) || 1;
const ECART = 0.06;   // un pixel de l'appareil sur une quinzaine de large

/* Ajouté à la fin du module servi : dessiner un joueur seul, par la fonction du jeu, et lire son encre en mètres. */
const SONDE = `
;globalThis.__sonde = {
  pret: () => !!(etat && cx && cam && cam.k),
  lisse: () => !!lisse,
  gestes() {
    const c = document.createElement('canvas'), garde = cx, remue = calme;
    c.width = c.height = 200;
    const ici = { x: cam.x / G.cos * G.sens, y: cam.y };
    const p = ecran(ici.x, ici.y), R = etat.rondelle, avant = { x: R.x, y: R.y };
    const s = etat.patineurs.find(q => q.surGlace), now = performance.now();
    try {
      cx = c.getContext('2d');
      cx.translate(100-p.x,100-p.y);
      const compter = (poses, tracer) => new Set(poses.map((pose,i) => {
        cx.clearRect(p.x-100,p.y-100,200,200);
        tracer(pose,i);
        return c.toDataURL();
      })).size;
      return [true,false].every(reduit => {
        calme = reduit;
        // La 94 regarde le long de la glace. Une rondelle en travers donne le profil.
        R.x = ici.x; R.y = ici.y + 3;
        return compter(['tombe1','tombe1','chute','releve','fete'], (pose,i) =>
          patineur({ ...s, ...ici, pose, vx: 0, vy: 0, couche: 0, ageChute: i*80 },now)) === 5 &&
          compter(['garde','papillon2','mitaine2','bloqueur2','plongeD2','joue1'], pose =>
          gardien({ ...etat.gardiens[0], ...ici, pose }, now)) === 6 &&
          compter([null,7,8], signal => officielIllustre(cx,'arbitre',2,signal,false,null,p,cam.k)) === 3;
      });
    } finally { cx = garde; calme = remue; Object.assign(R,avant); }
  },
  seul(quoi, i, charge = 0, gabarit = undefined, main = 0) {
    const c = document.createElement('canvas'), garde = cx; c.width = canvas.width; c.height = canvas.height;
    const s = quoi === 'gardien' ? etat.gardiens[0] : etat.patineurs.filter(q => q.surGlace)[0];
    const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(garde.getTransform()); cx = g;
    const avant = { ...s }, R = etat.rondelle, porteur = R.porteur, ici = { x: cam.x / G.cos * G.sens, y: cam.y }; let p, l;
    const remue = calme; calme = true;   // sans le maniement, qui promène la rondelle : une machine lente le mesurait en route
    try {
      if (main) Object.assign(s, { cote: main, lat: main*.35, foulee: i/8, pose: 'patin'+(1+i) });
      if (quoi === 'gardien') { Object.assign(s, ici, { pose: i ? 'papillon' : 'garde' }); gardien(s, performance.now()); }
      else { R.porteur = s.id; Object.assign(s, ici, { cap: i * Math.PI / 4, vx: 0, vy: 0, auSol: 0, couche: 0, elan: 0, charge, anim: {} }, gabarit === undefined ? {} : { gabarit }); patineur(s, performance.now()); l = lame(s); }
      p = ecran(s.x, s.y); if (l) l = ecran(l.x, l.y);
    } finally { cx = garde; calme = remue; R.porteur = porteur; for (const k in s) if (!(k in avant)) delete s[k]; Object.assign(s, avant); }
    const dpr = taille.dpr, d = g.getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, pres = 1e9, bois = 0;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 200) {
      if (l) pres = Math.min(pres, Math.hypot(x + .5 - l.x * dpr, y + .5 - l.y * dpr));
      const a = (y*c.width+x)*4;
      // le manche tracé par le jeu (#e99a56) ou les quatre tons de bois des planches (le bout du manche à côté du casque, de dos)
      if ([0xe99a56, 0x874338, 0xbf6848, 0xeb9856, 0xffcd82].includes(d[a] * 65536 + d[a+1] * 256 + d[a+2])) bois++;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    if (x1 < 0) throw new Error(quoi + " : pas une goutte d’encre, il est hors de l’écran");
    const m = cam.k * dpr;
    return { haut: (p.y * dpr - y0) / m, large: (x1 - x0 + 1) / m, bas: (y1 - p.y * dpr) / m, lame: pres / dpr, bois, px: (p.y * dpr - y0) / dpr };
  },
  /* deux patineurs côte à côte, arrêtés, chacun son gabarit : pour la capture (rien n'est remis, la page se ferme ensuite) */
  cote(a, b, L, H) {
    const tous = etat.patineurs.filter(q => q.surGlace), s = tous[0], t = tous.find(q => q !== s && q.equipe === s.equipe), x = cam.x / G.cos * G.sens, R = etat.rondelle;
    R.porteur = null; R.x = x + 30; R.y = 30;
    // les autres loin de la caméra ; les deux côte à côte À L'ÉCRAN (la glace peut y être tournée), de face
    tous.forEach((q, i) => { if (q !== s && q !== t) Object.assign(q, { x: x + (i % 2 ? 22 : -22), y: 10 }); });
    const ex = ecran(x + 1, cam.y), ey = ecran(x, cam.y + 1), o = ecran(x, cam.y), surX = Math.abs(ex.x - o.x) > Math.abs(ey.x - o.x);
    for (const [q, d, gabarit] of [[s, -0.8, a], [t, 0.8, b]]) Object.assign(q, { x: x + (surX ? d : 0), y: cam.y + (surX ? 0 : d), cap: Math.atan2(ey.y - o.y, ex.y - o.y), vx: 0, vy: 0, auSol: 0, couche: 0, elan: 0, charge: 0, anim: {}, gabarit });
    const ps = ecran(s.x, s.y), pt = ecran(t.x, t.y); if (ps.x > pt.x) { [s.gabarit, t.gabarit] = [t.gabarit, s.gabarit]; }
    dessiner(performance.now());
    const dpr = taille.dpr, k = cam.k, c = document.createElement('canvas'); c.width = L * k * dpr; c.height = H * k * dpr;
    c.getContext('2d').drawImage(canvas, (o.x - L * k / 2) * dpr, (o.y - (H - 0.5) * k) * dpr, c.width, c.height, 0, 0, c.width, c.height);
    return { zoom: c.toDataURL('image/png'), ecran: canvas.toDataURL('image/png') };
  },
  cout(n) { const t = performance.now(); for (let i = 0; i < n; i++) { dessiner(performance.now()); } cx.getImageData(0, 0, 1, 1); return (performance.now() - t) / n; },
};`;

const b = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const erreurs = [];
async function mesurer(facteur, lisse) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await ctx.route(/\/js\/sur-glace\.js/, r => r.fulfill({ contentType: 'text/javascript', body: SOURCE.replace(/(const GROSSEUR = \{ joueur: )[\d.]+/, `$1${facteur}`) + SONDE }));
  const p = await ctx.newPage();
  p.on('pageerror', e => erreurs.push(String(e)));
  await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 60000 });
  await p.evaluate(lisse => {
    localStorage.setItem('cap82_glace', JSON.stringify({ camera: '94', lisse, lisseDOffice: true, nouveauDOffice: true, periode: 120, deuxMinutes: true, mains: 'boutons', domicile: 'eux', A: { saison: '1992-93', club: 'SJS' }, B: { saison: '1976-77', club: 'MTL' } }));
    document.querySelector('[data-menu="glace"]').click();
  }, lisse);
  await p.waitForSelector('.sg-accueil', { timeout: 60000 });
  for (const pas of ['clubs']) { await p.evaluate(() => document.querySelector('[data-sg="clubs"]').click()); await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`); }
  await p.evaluate(() => document.querySelector('[data-sg="match"]').click());
  await p.waitForSelector('.sg-rideau:not([hidden]) [data-rideau]', { timeout: 60000 });
  await p.evaluate(() => document.querySelector('[data-rideau]').click());
  await p.waitForFunction(() => globalThis.__sonde.pret(), null, { timeout: 60000 });
  await p.waitForTimeout(600);
  await p.evaluate(() => document.querySelector('[data-sg="pause"]').click());
  await p.waitForTimeout(lisse ? 2500 : 500);   // le lisse charge ses images
  if (lisse && !await p.evaluate(() => globalThis.__sonde.lisse())) throw new Error('le dessin lisse ne s\'est pas chargé');
  const vues = [];
  for (let i = 0; i < 8; i++) vues.push(await p.evaluate(i => globalThis.__sonde.seul('patineur', i), i));
  const armes = [];
  for (let i = 0; i < 8; i++) armes.push(await p.evaluate(i => globalThis.__sonde.seul('patineur', i, 0.3), i));
  const gardien = await p.evaluate(() => globalThis.__sonde.seul('gardien', 0));
  if (!lisse && facteur !== 1) {
    const batons = await p.evaluate(async () => {
      const {teindre,decalages} = await import('/js/glace-planches.js');
      const bois = new Set([0x874338,0xbf6848,0xeb9856,0xffcd82]);
      const absents = [];
      let total = 0;
      for (const [nom,poses] of Object.entries(decalages)) for (const i of poses.keys()) {
        if (nom === 'garde' && i >= 8) continue; // les officiels
        // De dos, le corps cache le manche : l'illustration n'en montre que la poignée, le jeu trace le reste.
        if (nom === 'foulee' || (nom === 'angles' && i === 0) || (nom === 'virage' && i < 2)) continue;
        const dessin = teindre(nom,i,{palette:['#af1e2d','#192168','#ffffff'],motif:0,numero:'26'});
        const {width:w,height:h} = dessin, {data} = dessin.getContext('2d').getImageData(0,0,w,h);
        // Un segment continu du manche, même s'il ne dépasse que de l'épaule.
        const points = new Set();
        for (let k=0;k<data.length;k+=4)
          if (bois.has(data[k]*65536+data[k+1]*256+data[k+2])) points.add(k/4);
        let longueur = 0;
        for (const debut of points) {
          const suite = [debut];
          points.delete(debut);
          for (const a of suite) for (const d of [-w-1,-w,-w+1,-1,1,w-1,w,w+1])
            if (points.delete(a+d)) suite.push(a+d);
          const x = suite.map(a => a%w), y = suite.map(a => Math.floor(a/w));
          longueur = Math.max(longueur,Math.max(...x)-Math.min(...x),Math.max(...y)-Math.min(...y));
        }
        total++;
        if (longueur < 6) absents.push(`${nom} ${i} : ${longueur}`);
      }
      return {total,absents};
    });
    exiger('Pixels : le manche est dessiné sur chaque pose de face, de profil et de gardien (de dos, le jeu le trace)', batons.total === 77 && !batons.absents.length, batons.absents.join(', ') || `${batons.total} poses`);
    exiger('Pixels : chute en quatre temps, fête, arrêts de profil et signaux distincts, mouvement réduit ou non', await p.evaluate(() => globalThis.__sonde.gestes()));
    const foulees = await p.evaluate(() => [-1,1].flatMap(main => Array.from({length:8}, (_,i) => globalThis.__sonde.seul('patineur',i,0,undefined,main))));
    const ecarts = foulees.map(f => f.lame);
    exiger('Pixels : manche visible en match pour les deux mains et les huit directions', foulees.every(f => f.bois > 0), `${Math.min(...foulees.map(f => f.bois))} pixels de bois au minimum`);
    exiger('Pixels : la lame suit les deux mains dans les huit directions en foulée', Math.max(...ecarts) <= 1.5, `${Math.max(...ecarts).toFixed(1)} px au pire`);
    const papillon = await p.evaluate(() => globalThis.__sonde.seul('gardien', 1));
    exiger('Pixels : le papillon ne dépasse pas la couverture du gardien', papillon.large <= 2*GARDIEN.demi + .05, `${papillon.large.toFixed(2)} m`);
  }
  const gab = {};
  if (facteur !== 1) for (const [nom, g] of Object.entries(GABARITS)) {
    gab[nom] = { vues: [], armes: [] };
    for (let i = 0; i < 8; i++) gab[nom].vues.push(await p.evaluate(([i, g]) => globalThis.__sonde.seul('patineur', i, 0, g), [i, g]));
    for (let i = 0; i < 8; i++) gab[nom].armes.push(await p.evaluate(([i, g]) => globalThis.__sonde.seul('patineur', i, 0.3, g), [i, g]));
  }
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.evaluate(() => globalThis.__sonde.cout(30));
  const couts = []; for (let i = 0; i < 5; i++) couts.push(await p.evaluate(() => globalThis.__sonde.cout(40)));
  if (facteur !== 1 && process.env.CAPTURES) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const png = await p.evaluate(([a, b]) => globalThis.__sonde.cote(a, b, 4.5, 3.6), [GABARITS.petit, GABARITS.grand]);
    mkdirSync(process.env.CAPTURES, { recursive: true });
    for (const [quoi, url] of Object.entries(png)) writeFileSync(join(process.env.CAPTURES, `gabarits-${lisse ? 'lisse' : 'pixels'}-${quoi}.png`), Buffer.from(url.split(',')[1], 'base64'));
  }
  if (lisse && facteur !== 1) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const ok = await p.evaluate(async () => {
      const {ouvrirNouveau} = await import('/js/glace-nouveau.js');
      const rendu = await ouvrirNouveau();
      const s={vx:5,vy:0,p:{vMax:10,main:1},foulee:0,anim:{},pousse:1};
      const cycle=new Set(), hauteurs=new Set(), vues=new Set();
      for(let i=0;i<240;i++) {
        const dir=Math.max(0,(i-60)/24), porte=i>=120;
        s.cap=dir*Math.PI/4;
        s.foulee=i/60%1;
        const k=rendu.choisir(s,'patin1',dir,porte,i/60,false);
        const a=rendu.angle(k,dir,1,s);
        if(k>=864 || !rendu.contact(k,a)?.pixels.length || (porte && a.leve!==0))return false;
        cycle.add(a.cle%25); hauteurs.add(Math.floor(k%108/24)); vues.add(Math.floor(k/108));
      }
      s.vx=s.pousse=0;
      let fin;
      for(let i=240;i<330;i++)fin=rendu.choisir(s,'repos',0,false,i/60,false);
      return cycle.size===24 && hauteurs.size===4 && vues.size===8 && fin%108>=96 &&
        typeof rendu.auSol==='function';
    });
    exiger('Nouveau : une série dans huit directions, 24 temps, quatre hauteurs et bâton au sol à la prise',ok);
    // à chacun sa tête (JP, 30 déc. 2026) : deux allures ne donnent pas le même visage, et rien d'autre du corps ne bouge
    const tetes=await p.evaluate(async()=>{
      const {ouvrirNouveau}=await import('/js/glace-nouveau.js'),rendu=await ouvrirNouveau(),club={code:'MTL',saison:'2023-24',bg:'#af1e2d',ink:'#ffffff'};
      const voir=(id,allure)=>{const c=document.createElement('canvas');c.width=c.height=240;const g=c.getContext('2d',{willReadFrequently:true});rendu.peindre(g,96,{x:120,y:200},club,14,1,1,0,rendu.angle(96,2,-1,{id,allure}));return g.getImageData(0,0,240,240).data;};
      const a=voir('a',{peau:0,cheveux:3,barbe:0}),b=voir('b',{peau:4,cheveux:0,barbe:2}),c=voir('c',{peau:0,cheveux:3,barbe:0});
      let tete=0,corps=0,pareil=0;for(let i=0;i<a.length;i+=4){const d=a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2];if(d)(i/960<138 ? tete++ : corps++);if(a[i]!==c[i])pareil++;}
      return {tete,corps,pareil};
    });
    exiger('Nouveau : deux allures, deux visages ; le corps pareil ; la même allure, le même dessin',tetes.tete>40 && !tetes.corps && !tetes.pareil,JSON.stringify(tetes));
  }
  await ctx.close();
  return { vues, armes, gardien, gab, cout: couts.sort((x, y) => x - y)[2] };
}

/* le plus petit et le plus grand patineur de la base (les shards, 20 matchs ou plus) */
const GABARITS = { petit: gabaritDessine(64, 176), grand: gabaritDessine(81, 268) };
const moyenne = (l, f) => l.reduce((n, x) => n + f(x), 0) / l.length, pc = v => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(0)} %`;
const grossi = {};
for (const lisse of [false, true]) {
  const nom = lisse ? 'Lisse' : 'Pixels', un = await mesurer(1, lisse), jeu = await mesurer(GROS, lisse);
  const h = moyenne(jeu.vues, v => v.haut) / moyenne(un.vues, v => v.haut);
  grossi[nom] = h;
  exiger(`${nom} : le porteur a grossi de ce que dit le jeu, au moins 20 %`, h >= 1.2 - ECART / 2 && Math.abs(h / GROS - 1) <= ECART, `${pc(h - 1)} (${moyenne(un.vues, v => v.px).toFixed(0)} px de haut à 1, ${moyenne(jeu.vues, v => v.px).toFixed(0)} dans le jeu)`);
  const pied = Math.max(...jeu.vues.map((v, i) => Math.abs(v.bas - un.vues[i].bas)));
  exiger(`${nom} : les patins restent où le moteur les met`, pied <= 0.2, `au pire ${(pied * 100).toFixed(0)} cm d'écart sous le point du joueur`);
  const loin = l => Math.max(...l.map(v => v.lame));
  exiger(`${nom} : la rondelle du porteur est sur la palette`, loin(jeu.vues) <= 1.5, `le bâton passe à ${loin(jeu.vues).toFixed(1)} px au pire de la lame du moteur (${loin(un.vues).toFixed(1)} à 1)`);
  exiger(`${nom} : le tir armé, le bâton en arrière, n'est pas plus loin de la rondelle qu'à 1`, loin(jeu.armes) <= loin(un.armes) + 1, `${loin(jeu.armes).toFixed(1)} px au pire, ${loin(un.armes).toFixed(1)} à 1`);
  exiger(`${nom} : le gardien n'a pas l'air plus large que ce qu'il couvre`, jeu.gardien.large <= 2 * GARDIEN.demi + 0.05, `${jeu.gardien.large.toFixed(2)} m dessinés, ${(2 * GARDIEN.demi).toFixed(2)} m couverts`);
  const hp = moyenne(jeu.gab.petit.vues, v => v.haut), hg = moyenne(jeu.gab.grand.vues, v => v.haut), voulu = GABARITS.grand.sy / GABARITS.petit.sy;
  exiger(`${nom} : le plus grand de la base se voit plus grand que le plus petit, dans le rapport de \`GABARIT\` (au moins 25 %)`, hg / hp >= 1.25 && Math.abs(hg / hp / voulu - 1) <= ECART, `${(hg / hp).toFixed(2)} fois (voulu ${voulu.toFixed(2)}) : ${moyenne(jeu.gab.petit.vues, v => v.px).toFixed(0)} px contre ${moyenne(jeu.gab.grand.vues, v => v.px).toFixed(0)}`);
  const lp = moyenne(jeu.gab.petit.vues, v => v.large), lg = moyenne(jeu.gab.grand.vues, v => v.large);
  informer(`${nom} : la largeur dessinée, le petit et le grand`, `${lp.toFixed(2)} m et ${lg.toFixed(2)} m (${(lg / lp).toFixed(2)} fois)`);
  for (const g of ['petit', 'grand']) {
    const v = jeu.gab[g];
    const pied = Math.max(...v.vues.map((x, i) => Math.abs(x.bas - un.vues[i].bas)));
    exiger(`${nom} : le ${g}, ses patins au sol et la rondelle sur sa palette (tir armé : pas plus loin qu'à 1)`, pied <= 0.2 && loin(v.vues) <= 1.5 && loin(v.armes) <= loin(un.armes) + 1,
      `patins à ${(pied * 100).toFixed(0)} cm au pire ; le bâton à ${loin(v.vues).toFixed(1)} px de la lame, ${loin(v.armes).toFixed(1)} armé`);
  }
  informer(`${nom} : une image, processeur freiné 4 fois`, `${un.cout.toFixed(1)} ms à 1, ${jeu.cout.toFixed(1)} ms à la taille du jeu`);
}
exiger('le même grossissement en Pixels et en Lisse', Math.abs(grossi.Pixels / grossi.Lisse - 1) <= ECART, `${pc(grossi.Pixels - 1)} et ${pc(grossi.Lisse - 1)}`);
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));
await b.close();
verdict('La taille des joueurs sur la patinoire');
