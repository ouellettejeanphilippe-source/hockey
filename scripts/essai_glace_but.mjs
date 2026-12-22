/*
 * LE BUT À LA TÉLÉ, SUR GLACE (JP, 22 déc. 2026 : « logos dans gameclock, visage et nom lors de but » ; « Oui, code-la » ;
 * « Reprise plus courte » ; docs/decisions.md). Un vrai Chromium en téléphone, le vrai jeu : un match gardé est retouché (la
 * rondelle lancée vers un filet désert, tout le monde tombé), puis repris ; le but, l'arrêt et la reprise sont ceux du jeu.
 *
 *   1. le tableau : une rangée par club, son écusson chargé, sigle et pointage entiers, sans déborder ;
 *   2. au but, l'image recule : l'écran du but ne couvre jamais le canevas ; la vraie carte, le total du match, les passeurs,
 *      le pointage à jour, chacun lisible en entier ; puis la reprise en grand ; la carte et la reprise en 11,5 s au plus ;
 *   3. un toucher passe la carte et la reprise d'un coup, sans geste de jeu ;
 *   4. sans photo (le réseau coupé), la carte vient quand même, à la silhouette ; sans un nom de marqueur, l'écusson ;
 *   5. au troisième but d'un local, des casquettes, parties à la mise en jeu ; jamais pour un visiteur.
 *
 *   node scripts/essai_glace_but.mjs http://localhost:8000 [dossier]     (deux minutes ; Playwright ; `CHROMIUM` : un autre)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
if (DOSSIER) mkdirSync(DOSSIER, { recursive: true });
const b = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const erreurs = [], DEBOUT = { width: 390, height: 844 }, COUCHE = { width: 844, height: 390 };

/*
 * Un match SJS chez MTL, gardé, retouché, repris. `eq` compte (B : Montréal, le local), son marqueur en a déjà `deja` ;
 * `qui` : un bout de son nom (sinon, le premier centre) ; `inconnu` : personne n'a touché la rondelle ; `sansPhotos` : coupées.
 */
async function auBut({ ecran = DEBOUT, eq = 'B', deja = 0, qui = '', inconnu = false, sansPhotos = false, calme = false }) {
  const ctx = await b.newContext({ viewport: ecran, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: calme ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(() => { globalThis.__sgMesure = []; });
  if (sansPhotos) await ctx.route(/img\/(mugs|actions)\//, r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => erreurs.push(String(e)));
  const ouvrir = async () => {
    await p.goto(BASE);
    await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
    await p.evaluate(couche => {
      localStorage.setItem('cap82_glace', JSON.stringify({ camera: couche ? 'tele' : '94', periode: 120, deuxMinutes: true, uneMain: false, domicile: 'eux', A: { saison: '1992-93', club: 'SJS' }, B: { saison: '1976-77', club: 'MTL' } }));
      document.querySelector('[data-menu="glace"]').click();
    }, ecran.width > ecran.height);
    await p.waitForSelector('.sg-accueil', { timeout: 30000 });
    await p.waitForTimeout(300);
  };
  await ouvrir();
  for (const pas of ['trios', 'match']) { await p.evaluate(() => document.querySelector('[data-sg="avance"]').click()); await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`); }
  await p.evaluate(() => document.querySelector('[data-sg="match"]').click());
  await p.waitForSelector('.sg-rideau:not([hidden]) [data-rideau]', { timeout: 30000 });
  await p.evaluate(() => document.querySelector('[data-rideau]').click());
  await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('[data-sg="pause"]').click());
  const marqueur = await p.evaluate(async ({ eq, deja, qui, inconnu }) => {
    const { figer, degeler, LIGNE_BUT, L } = await import('/js/physique.js');
    const g = JSON.parse(localStorage.getItem('cap82_glace_match')), e = degeler(g.etat, () => ({})), M = e.match, R = e.rondelle;
    const miens = e.patineurs.filter(s => s.equipe === eq), s = miens.find(x => qui && x.nom.includes(qui)) || miens.find(x => x.poste === 'C'), aide = miens.find(x => x !== s && x.surGlace);
    const vers = e.equipes[eq].attaque;
    e.mej = null; e.arret = null;
    for (const x of e.patineurs) x.auSol = 6;
    const but = e.gardiens.find(x => x.sens === vers); but.x = 0; but.y = 11;
    e.patineurs.forEach((x, i) => { if (x.surGlace) { x.x = -vers * (4 + i % 5 * 2); x.y = (i % 2 ? 1 : -1) * (5 + i % 3); } });
    Object.assign(R, { x: vers * (LIGNE_BUT - 20), y: 0, z: 0, vx: vers * 17, vy: 0, vz: 0, porteur: null, dernier: inconnu ? null : { id: s.id, equipe: eq }, parEquipe: {}, passeDe: null, passeVers: null });
    M.touches[eq] = inconnu ? [] : [{ id: aide.id, t: e.t }];
    for (let i = 0; i < deja; i++) { M.journal.push({ t: e.t - 20 + i, periode: 1, reste: M.reste + 20 - i, equipe: eq, qui: s.id, aides: [], fusillade: false, punition: false }); M.pointage[eq]++; s.stats.buts++; }
    g.etat = figer(e);
    globalThis.__match = JSON.stringify(g);
    return { nom: s.nom, aide: aide.nom };
  }, { eq, deja, qui, inconnu });
  const garde = await p.evaluate(() => globalThis.__match);
  await ctx.addInitScript(m => { if (!sessionStorage.getItem('__mis')) { localStorage.setItem('cap82_glace_match', m); sessionStorage.setItem('__mis', '1'); } }, garde);
  await ouvrir();
  await p.evaluate(() => document.querySelector('[data-sg="reprendre"]').click());
  await p.waitForSelector('[data-pause="reprendre"]', { timeout: 30000 });
  await p.evaluate(() => {
    // chaque image : la phase (la carte, la reprise, le jeu), l'heure, les casquettes
    const P = globalThis.__phases = [], T = globalThis.__sgMesure = [];
    T.push = m => { P.push({ t: performance.now(), phase: m.carte != null ? 'carte' : m.reprise ? 'reprise' : /mise en jeu/.test(m.horloge) ? 'mej' : /arrêt but/.test(m.horloge) ? 'fete' : 'autre', casquettes: m.casquettes }); T.dernier = m; return 1; };
    document.querySelector('[data-pause="reprendre"]').click();
  });
  return { ctx, p, ...marqueur };
}
const phase = (p, f, ms = 20000) => p.waitForFunction(x => globalThis.__phases.length && globalThis.__phases.at(-1).phase === x, f, { timeout: ms, polling: 'raf' }).then(() => true, () => false);
const photo = (p, nom) => (DOSSIER ? p.screenshot({ path: `${DOSSIER}/${nom}.png` }) : null);
/* Ce que l'écran du but montre, et ce qui déborde ou passe sous l'image reculée. */
const lireLEcran = p => p.evaluate(() => {
  const r = n => n.getBoundingClientRect(), B = document.querySelector('.sg-but'), c = r(document.querySelector('.sg-canvas')), fautes = [];
  if (!B || B.hidden) return { fautes: ['aucun écran du but'], canevas: [], texte: '', carte: null, photos: 0, silhouette: false, ecu: false, pile: [], habillage: [] };
  for (const s of ['.sg-but-bande strong', '.sg-but-bande div span', '.sg-but-pile', '.sg-but-carte', '.sg-but-dit p', '.sg-but-passes b']) for (const n of B.querySelectorAll(s)) {
    if (!n.textContent && !n.querySelector('img')) continue;
    const q = r(n);
    if (q.left < -1 || q.top < -1 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1) fautes.push(`${s} sort de l'écran`);
    if (q.left < c.right - 1 && q.right > c.left + 1 && q.top < c.bottom - 1 && q.bottom > c.top + 1) fautes.push(`${s} passe sous l'image`);
    if (n.scrollWidth > n.clientWidth + 2 && getComputedStyle(n).display !== 'inline') fautes.push(`${s} déborde`);
  }
  const boites = [...B.querySelectorAll('.sg-but-bande > div, .sg-but-carte, .sg-but-dit')].map(n => [n.className || 'titre', r(n)]);
  boites.forEach(([a, x], i) => boites.slice(i + 1).forEach(([d, y]) => { if (x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1) fautes.push(`${a} sur ${d}`); }));
  const carte = B.querySelector('.carton'), im = carte && [...carte.querySelectorAll('.carton-photo img')].filter(i => i.naturalWidth);
  const visible = s => { const n = document.querySelector(s); return !!n && getComputedStyle(n).visibility !== 'hidden' && r(n).width > 0; };
  return { fautes, canevas: [c.width / innerWidth, c.left, c.top], texte: B.innerText.replace(/\s+/g, ' '), carte: carte ? carte.innerText.replace(/\s+/g, ' ') : null, photos: im ? im.length : 0,
    silhouette: !!carte && !!carte.querySelector('.headshot-fallback') && getComputedStyle(carte.querySelector('.headshot-fallback')).display !== 'none', ecu: !!B.querySelector('.sg-but-ecu img'),
    pile: [...B.querySelectorAll('.sg-but-pile b')].map(x => x.textContent), habillage: ['.sg-haut', '.sg-bas', '.sg-doigt'].filter(visible) };
});
const majuscules = s => String(s).toUpperCase();

for (const [ou, ecran] of [['debout', DEBOUT], ['couché', COUCHE]]) {
  const { ctx, p, nom, aide } = await auBut({ ecran, deja: 2 });
  const T = await p.evaluate(() => {
    const t = document.querySelector('.sg-tableau'), r = t.getBoundingClientRect(), rangs = [...t.querySelectorAll('.sg-pointage')];
    return { rangs: rangs.length, ecussons: rangs.filter(x => { const i = x.querySelector('img'); return i && i.complete && i.naturalWidth; }).length, textes: rangs.map(x => x.innerText.replace(/\s+/g, ' ')), w: Math.round(r.width), h: Math.round(r.height), deborde: [...t.querySelectorAll('*')].some(n => { const q = n.getBoundingClientRect(); return q.width && (q.right > r.right + 1 || q.bottom > r.bottom + 1 || q.left < r.left - 1); }) };
  });
  exiger(`${ou} : le tableau a une rangée par club, l'écusson chargé`, T.rangs === 2 && T.ecussons === 2, JSON.stringify(T));
  exiger(`${ou} : le tableau tient dans sa boîte, 44 px de haut`, !T.deborde && T.h === 44 && T.w <= 240, `${T.w} × ${T.h}`);
  await phase(p, 'fete');
  await p.waitForTimeout(1500); await photo(p, `${ou}-fete`);
  const pret = await p.evaluate(() => { const c = document.querySelector('.sg-but .carton'), t = document.elementFromPoint(innerWidth / 2, innerHeight * 0.8); return { phase: globalThis.__phases.at(-1).phase, haut: c ? c.getBoundingClientRect().height : 0, dessus: !!t && !!t.closest('.sg-but') }; });
  exiger(`${ou} : pendant la célébration, la carte est déjà mise en page, sous la glace`, pret.phase === 'fete' && pret.haut > 50 && !pret.dessus, JSON.stringify(pret));
  const vue = await phase(p, 'carte');
  exiger(`${ou} : après la célébration, l'image recule`, vue);
  if (!vue) { await ctx.close(); continue; }
  await p.waitForTimeout(1300);
  const E = await lireLEcran(p); await photo(p, `${ou}-but`);
  informer(`${ou} : l'écran du but`, E.texte);
  exiger(`${ou} : l'image reculée garde le coin du haut à gauche, rien ne la couvre`, E.canevas[0] < 0.75 && Math.abs(E.canevas[1]) < 1 && Math.abs(E.canevas[2]) < 1 && !E.fautes.length, E.fautes.join(' ; ') || E.canevas.join(' '));
  exiger(`${ou} : la vraie carte du marqueur, sa photo`, !!E.carte && majuscules(E.carte).includes(majuscules(nom)) && E.photos > 0, `${nom} : ${E.carte}, ${E.photos} photo`);
  exiger(`${ou} : le total du match, le passeur, le pointage à jour`, /3 buts ce match/.test(E.texte) && majuscules(E.texte).includes(majuscules(aide)) && E.pile.join('-') === '0-3', `${aide} : ${E.texte}`);
  exiger(`${ou} : ni tableau, ni nom, ni boutons par-dessus`, !E.habillage.length, E.habillage.join(', '));
  await phase(p, 'reprise'); await p.waitForTimeout(400); await photo(p, `${ou}-reprise`);
  const R = await p.evaluate(() => { const c = document.querySelector('.sg-canvas').getBoundingClientRect(); return { plein: Math.abs(c.width - innerWidth) < 1, cache: !!document.querySelector('.sg-but')?.hidden }; });
  exiger(`${ou} : la reprise se joue en grand`, R.plein && R.cache);
  await phase(p, 'fete'); await p.waitForTimeout(100); await photo(p, `${ou}-casquettes`);
  await phase(p, 'mej'); await p.waitForTimeout(200);
  const F = await p.evaluate(() => globalThis.__phases);
  const duree = x => { const l = F.filter(q => q.phase === x); return l.length ? (l.at(-1).t - l[0].t) / 1000 : 0; };
  exiger(`${ou} : la carte dure 3,5 s, la carte et la reprise 11,5 s au plus`, Math.abs(duree('carte') - 3.5) < 0.4 && duree('carte') + duree('reprise') < 12, `${duree('carte').toFixed(1)} s, puis ${duree('reprise').toFixed(1)} s`);
  exiger(`${ou} : le troisième but d'un local lance les casquettes, parties à la mise en jeu`, F.some(q => q.phase === 'fete' && q.casquettes > 20) && F.filter(q => q.phase === 'mej').every(q => !q.casquettes), `${Math.max(...F.map(q => q.casquettes || 0))}`);
  await ctx.close();
}

/* Le visiteur : pas de casquettes. Un toucher pendant la carte passe tout, et ton joueur ne tire ni ne passe. */
{
  const { ctx, p } = await auBut({ eq: 'A', deja: 2 });
  await phase(p, 'carte'); await p.waitForTimeout(900); await photo(p, 'visiteur-but');
  const E = await lireLEcran(p);
  exiger('le but d\'un visiteur : son écran, lisible', !E.fautes.length && E.pile.join('-') === '3-0', E.fautes.join(' ; ') || E.texte);
  await p.touchscreen.tap(200, 700);
  await p.waitForTimeout(150);
  const S = await p.evaluate(() => ({ phase: globalThis.__phases.at(-1).phase, reprises: globalThis.__phases.filter(q => q.phase === 'reprise').length, casquettes: Math.max(...globalThis.__phases.map(q => q.casquettes || 0)), cache: !!document.querySelector('.sg-but')?.hidden, tenus: document.querySelectorAll('.sg-rond:active').length }));
  exiger('un toucher passe la carte et la reprise d\'un coup', S.phase === 'fete' && !S.reprises && S.cache, JSON.stringify(S));
  exiger('le troisième but d\'un visiteur : aucune casquette', !S.casquettes);
  await ctx.close();
}
/* Le réseau coupé, un nom long, et le mouvement réduit : l'image saute, la carte est là, à la silhouette. */
{
  const { ctx, p, nom } = await auBut({ qui: 'Boxmeer', sansPhotos: true, calme: true });
  await phase(p, 'carte');
  const tailles = await p.evaluate(async () => { await new Promise(r => setTimeout(r, 100)); const s = new Set(); for (let i = 0; i < 40; i++) { s.add(Math.round(document.querySelector('.sg-canvas').getBoundingClientRect().width)); await new Promise(r => requestAnimationFrame(r)); } return [...s]; });
  await p.waitForTimeout(400); await photo(p, 'sans-photo');
  const E = await lireLEcran(p);
  exiger('sans photo, la carte vient quand même, à la silhouette', !!E.carte && majuscules(E.carte).includes(majuscules(nom.split(' ').pop())) && !E.photos && E.silhouette && !E.fautes.length, `${nom} : ${E.carte} ; ${E.fautes.join(' ; ')}`);
  exiger('le mouvement réduit : l\'image saute, elle ne glisse pas', tailles.length === 1, tailles.join(', '));
  await ctx.close();
}
{
  const { ctx, p } = await auBut({ inconnu: true, ecran: { width: 320, height: 568 } });
  await phase(p, 'carte'); await p.waitForTimeout(700); await photo(p, 'sans-marqueur-320');
  const E = await lireLEcran(p);
  exiger('sans marqueur connu, l\'écusson du club, à 320 px de large', !E.carte && E.ecu && !/ce match|Sans aide/.test(E.texte) && !E.fautes.length, `${E.fautes.join(' ; ')} ${E.texte}`);
  await ctx.close();
}
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));
await b.close();
verdict('Le but à la télé (Sur glace, au doigt)');
