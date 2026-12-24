/*
 * LE BUT À LA TÉLÉ, SUR GLACE (JP, 22 déc. 2026 : « logos dans gameclock, visage et nom lors de but » ; « Oui, code-la » ;
 * « Reprise plus courte » ; docs/decisions.md). Un vrai Chromium en téléphone, le vrai jeu : un match gardé est retouché (la
 * rondelle lancée vers un filet désert, tout le monde tombé), puis repris ; le but, l'arrêt et la reprise sont ceux du jeu.
 *
 *   1. le tableau : une rangée par club, son écusson chargé, sigle et pointage entiers, sans déborder ;
 *   2. au but, l'image recule : l'écran du but ne couvre jamais le canevas ; la vraie carte, le total du match, les passeurs,
 *      le pointage à jour, chacun lisible en entier ; puis la reprise en grand ; la carte et la reprise en 11,5 s au plus ;
 *      la reprise a ses bandes noires, se rapproche du tir, et le balayage à l'écusson passe avant et après ;
 *   3. « Passer la reprise » passe la carte et la reprise d'un coup ; un toucher à côté ne passe rien, sans geste de jeu : court ou tenu, sur un rond, sur ॥, à une main ;
 *      un nom long et deux passeurs : rien ne déborde, rien ne se coupe ;
 *   4. sans photo (le réseau coupé), la carte vient quand même, à la silhouette ; sans un nom de marqueur, l'écusson ;
 *   5. au troisième but d'un local, des casquettes, parties à la mise en jeu ; jamais pour un visiteur ;
 *   6. en prolongation, le but qui gagne a sa carte et sa reprise, puis le sommaire.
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
async function auBut({ ecran = DEBOUT, eq = 'B', deja = 0, qui = '', inconnu = false, sansPhotos = false, calme = false, passeurs = [], clubs = { A: { saison: '1992-93', club: 'SJS' }, B: { saison: '1976-77', club: 'MTL' } }, uneMain = false, lisse = false, prolongation = false }) {
  const ctx = await b.newContext({ viewport: ecran, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: calme ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(() => { globalThis.__sgMesure = []; });
  if (sansPhotos) await ctx.route(/img\/(mugs|actions)\//, r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => erreurs.push(String(e)));
  const ouvrir = async () => {
    await p.goto(BASE);
    await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
    await p.evaluate(({ couche, clubs, uneMain, lisse }) => {
      localStorage.setItem('cap82_glace', JSON.stringify({ camera: couche ? 'tele' : '94', periode: 120, deuxMinutes: true, mains: uneMain ? 'une' : 'boutons', lisse, lisseDOffice: true, domicile: 'eux', ...clubs }));
      document.querySelector('[data-menu="glace"]').click();
    }, { couche: ecran.width > ecran.height, clubs, uneMain, lisse });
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
  const marqueur = await p.evaluate(async ({ eq, deja, qui, inconnu, passeurs, prolongation }) => {
    const { figer, degeler, LIGNE_BUT, L } = await import('/js/physique.js');
    const g = JSON.parse(localStorage.getItem('cap82_glace_match')), e = degeler(g.etat, () => ({})), M = e.match, R = e.rondelle;
    const miens = e.patineurs.filter(s => s.equipe === eq), s = miens.find(x => qui && x.nom.includes(qui)) || miens.find(x => x.poste === 'C'), aides = passeurs.length ? passeurs.map(n => miens.find(x => x.nom.includes(n))) : [miens.find(x => x !== s && x.surGlace)];
    const vers = e.equipes[eq].attaque;
    e.mej = null; e.arret = null;
    for (const x of e.patineurs) x.auSol = 6;
    const but = e.gardiens.find(x => x.sens === vers); but.x = 0; but.y = 11;
    e.patineurs.forEach((x, i) => { if (x.surGlace) { x.x = -vers * (4 + i % 5 * 2); x.y = (i % 2 ? 1 : -1) * (5 + i % 3); } });
    Object.assign(R, { x: vers * (LIGNE_BUT - 20), y: 0, z: 0, vx: vers * 17, vy: 0, vz: 0, porteur: null, dernier: inconnu ? null : { id: s.id, equipe: eq }, parEquipe: {}, passeDe: null, passeVers: null });
    M.touches[eq] = inconnu ? [] : aides.map(a => ({ id: a.id, t: e.t }));
    for (let i = 0; i < deja; i++) { M.journal.push({ t: e.t - 20 + i, periode: 1, reste: M.reste + 20 - i, equipe: eq, qui: s.id, aides: [], fusillade: false, punition: false }); M.pointage[eq]++; s.stats.buts++; }
    if (prolongation) Object.assign(M, { prolongation: true, periode: 4, reste: 60 });
    g.etat = figer(e);
    globalThis.__match = JSON.stringify(g);
    return { nom: s.nom, aide: aides[0].nom, aides: aides.map(a => a.nom) };
  }, { eq, deja, qui, inconnu, passeurs, prolongation });
  const garde = await p.evaluate(() => globalThis.__match);
  await ctx.addInitScript(m => { if (!sessionStorage.getItem('__mis')) { localStorage.setItem('cap82_glace_match', m); sessionStorage.setItem('__mis', '1'); } }, garde);
  await ouvrir();
  await p.evaluate(() => document.querySelector('[data-sg="reprendre"]').click());
  await p.waitForSelector('[data-pause="reprendre"]', { timeout: 30000 });
  await p.evaluate(() => {
    // chaque image : la phase (la carte, la reprise, le jeu), l'heure, les casquettes
    const P = globalThis.__phases = [], T = globalThis.__sgMesure = [];
    T.push = m => { P.push({ z: +(/scale\(([\d.]+)/.exec(document.querySelector('.sg-canvas').style.transform) || [0, 1])[1], balai: !document.querySelector('.sg-balai').hidden, bandes: getComputedStyle(document.querySelector('.sg-bandes')).display !== 'none', t: performance.now(), phase: m.carte != null ? 'carte' : m.reprise ? 'reprise' : /mise en jeu/.test(m.horloge) ? 'mej' : /arrêt but/.test(m.horloge) ? 'fete' : 'autre', casquettes: m.casquettes, gestes: m.gestes, pause: /, pause/.test(m.horloge) }); T.dernier = m; return 1; };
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
  // couché, le texte s'arrête avant les rayures du bas (22 px)
  if (innerWidth > innerHeight && r(B.querySelector('.sg-but-dit p:last-child')).bottom > innerHeight - 22) fautes.push('le texte touche les rayures');
  // les noms : un mot ne se coupe pas ; sur la carte, le nom tient dans sa place et dans la carte
  for (const n of B.querySelectorAll('.sg-but-passes b span')) if (n.getClientRects().length > 1) fautes.push(`« ${n.textContent} » se coupe`);
  for (const n of B.querySelectorAll('.carton .fname, .carton .lname')) {
    const q = r(n), k = r(n.closest('.carton'));
    if (n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 4 || q.left < k.left - 1 || q.right > k.right + 1 || q.top < k.top - 1 || q.bottom > k.bottom + 1) fautes.push(`« ${n.textContent} » déborde de la carte`);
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
  exiger(`${ou} : le tableau tient dans sa boîte, gros (66 px debout, 58 couché)`, !T.deborde && T.h === (ou === 'debout' ? 66 : 58) && T.w <= 240, `${T.w} × ${T.h}`);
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
  await p.waitForFunction(() => globalThis.__phases.at(-1).z > 1.2 || globalThis.__phases.at(-1).phase !== 'reprise', null, { polling: 'raf' }); await photo(p, `${ou}-reprise-pres`);
  await p.waitForFunction(() => globalThis.__phases.at(-1).balai || globalThis.__phases.at(-1).phase !== 'reprise', null, { polling: 'raf' }); if (DOSSIER) await p.waitForTimeout(170); await photo(p, `${ou}-balayage`);
  await phase(p, 'fete'); await p.waitForTimeout(100); await photo(p, `${ou}-casquettes`);
  await phase(p, 'mej'); await p.waitForTimeout(200);
  const F = await p.evaluate(() => globalThis.__phases);
  const duree = x => { const l = F.filter(q => q.phase === x); return l.length ? (l.at(-1).t - l[0].t) / 1000 : 0; };
  exiger(`${ou} : la carte dure 3,5 s, la carte et la reprise 11,5 s au plus`, Math.abs(duree('carte') - 3.5) < 0.4 && duree('carte') + duree('reprise') < 12, `${duree('carte').toFixed(1)} s, puis ${duree('reprise').toFixed(1)} s`);
  const Q = F.filter(q => q.phase === 'reprise'), apres = F.filter(q => q.phase === 'mej');
  exiger(`${ou} : la reprise a ses bandes noires, et l'image se rapproche du tir`, Q.every(q => q.bandes) && Math.max(...Q.map(q => q.z)) > 1.2 && Q[1].z === 1, `${Math.max(...Q.map(q => q.z)).toFixed(2)}`);
  exiger(`${ou} : le balayage à l'écusson passe avant et après elle`, F.some(q => q.phase === 'carte' && q.balai) && Q[0].balai && Q.at(-1).balai && Q.some(q => !q.balai));
  exiger(`${ou} : à la mise en jeu, plus de bandes, de balayage ni de gros plan`, apres.length > 0 && apres.every(q => !q.bandes && !q.balai && q.z === 1));
  exiger(`${ou} : le troisième but d'un local lance les casquettes, parties à la mise en jeu`, F.some(q => q.phase === 'fete' && q.casquettes > 20) && F.filter(q => q.phase === 'mej').every(q => !q.casquettes), `${Math.max(...F.map(q => q.casquettes || 0))}`);
  await ctx.close();
}

/* Le but qui gagne en prolongation : la célébration, la carte, la reprise, puis le sommaire (JP, 24 déc. 2026). */
for (const passer of [false, true]) {
  const { ctx, p, nom } = await auBut({ prolongation: true, lisse: true });
  const quand = passer ? 'passé d\'un toucher' : 'regardé';
  await p.waitForFunction(() => document.querySelector('.sg-but') && !document.querySelector('.sg-but').hidden, null, { timeout: 20000 }); await p.waitForTimeout(1500); await photo(p, `prolongation-fete-${passer}`);   // le match est fini : son arrêt n'est plus « but »
  const tot = await p.evaluate(() => !document.querySelector('.sg-fin').hidden);
  const vue = await phase(p, 'carte'); await p.waitForTimeout(900);
  const E = await lireLEcran(p);
  exiger(`le but en prolongation, ${quand} : la carte du marqueur d'abord, pas le sommaire`, vue && !tot && !!E.carte && majuscules(E.carte).includes(majuscules(nom)) && !E.fautes.length, `${E.carte} ; ${E.fautes.join(' ; ')}`);
  if (passer) await p.tap('.sg-passer');
  else { const joue = await phase(p, 'reprise'); await p.waitForTimeout(1500); await photo(p, 'prolongation-reprise'); exiger('le but en prolongation : sa reprise se joue', joue); }
  const fini = await p.waitForSelector('.sg-fin:not([hidden]) .sg-final', { timeout: 15000 }).then(() => true, () => false);
  const S = await p.evaluate(() => ({ texte: document.querySelector('.sg-final')?.innerText.replace(/\s+/g, ' ') || '', garde: !!localStorage.getItem('cap82_glace_match') }));
  await photo(p, `prolongation-fin-${passer}`);
  exiger(`le but en prolongation, ${quand} : puis le sommaire, et le match n'est plus à reprendre`, fini && /prolongation/i.test(S.texte) && !S.garde, JSON.stringify(S));
  await ctx.close();
}
/* Le visiteur : pas de casquettes. Son bouton pendant la carte passe tout, un toucher à côté rien, et ton joueur ne tire ni ne passe. */
{
  const { ctx, p } = await auBut({ eq: 'A', deja: 2 });
  await phase(p, 'carte'); await p.waitForTimeout(900); await photo(p, 'visiteur-but');
  const E = await lireLEcran(p);
  exiger('le but d\'un visiteur : son écran, lisible', !E.fautes.length && E.pile.join('-') === '3-0', E.fautes.join(' ; ') || E.texte);
  await p.touchscreen.tap(200, 700); await p.waitForTimeout(150);
  exiger('un toucher à côté ne passe rien', await p.evaluate(() => globalThis.__phases.at(-1).phase === 'carte'));
  await p.tap('.sg-passer');
  await p.waitForTimeout(150);
  const S = await p.evaluate(() => ({ phase: globalThis.__phases.at(-1).phase, traine: ['z', 'balai', 'bandes'].map(k => globalThis.__phases.at(-1)[k]).join(), reprises: globalThis.__phases.filter(q => q.phase === 'reprise').length, casquettes: Math.max(...globalThis.__phases.map(q => q.casquettes || 0)), cache: !!document.querySelector('.sg-but')?.hidden, tenus: document.querySelectorAll('.sg-rond:active').length }));
  exiger('« Passer la reprise » passe la carte et la reprise d\'un coup', S.phase === 'fete' && !S.reprises && S.cache && S.traine === '1,false,false', JSON.stringify(S));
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
/* Un nom long, deux passeurs aux noms composés ; puis les plus longs de la base, posés à leur place. */
for (const [ou, ecran] of [['debout à 390', DEBOUT], ['debout à 360', { width: 360, height: 740 }], ['couché', COUCHE], ['couché à 740', { width: 740, height: 360 }]]) {
  const { ctx, p, nom, aides } = await auBut({ ecran, deja: 1, qui: 'Brandsegg', passeurs: ['Bernard-Docker', 'Sandin'], clubs: { A: { saison: '1992-93', club: 'SJS' }, B: { saison: '2025-26', club: 'DET' } } });
  await phase(p, 'carte'); await p.waitForTimeout(1000);
  const E = await lireLEcran(p);
  exiger(`${ou} : un nom long et deux passeurs tiennent en entier`, /Brandsegg/.test(nom) && majuscules(E.carte).includes(majuscules(nom)) && aides.length === 2 && aides.every(a => majuscules(E.texte).includes(majuscules(a))) && !E.fautes.length, `${E.fautes.join(' ; ')} ${E.texte}`);
  await p.evaluate(() => ['Pierre-Luc Letourneau-Leblond', 'Pierre-Edouard Bellemare'].forEach((n, i) => { document.querySelectorAll('.sg-but-passes b')[i].innerHTML = n.split(' ').map(m => `<span>${m}</span>`).join(' '); }));
  const F = await lireLEcran(p);
  exiger(`${ou} : les deux noms les plus longs de la base aussi`, !F.fautes.length, F.fautes.join(' ; '));
  await photo(p, `noms-longs-${ecran.width}`);   // après les lectures : la carte ne reste que 3,5 s
  await ctx.close();
}
/* Le doigt posé pendant la carte ou la reprise ne passe rien (JP, 24 déc. 2026) et ne joue rien au retour : ni geste donné au moteur, ni bouton cliqué, ni pause. Un autre
   but de l'IA juste après (la carte revient) n'y change rien. */
for (const [ou, o, quand, ici, ms] of [
  ['un toucher sur le rond du tir, à la carte', {}, 'carte', '.sg-rond-tir', 80],
  ['le rond Changer tenu jusqu\'au jeu, à la carte', {}, 'carte', '.sg-rond-changer', 6000],
  ['un toucher là où est ॥, à la carte', {}, 'carte', '[data-sg="pause"]', 80],
  ['le rond de la passe tenu jusqu\'au jeu, à la reprise', {}, 'reprise', '.sg-rond-passe', 6000],
  ['à une main, un toucher tenu, à la reprise', { uneMain: true }, 'reprise', null, 6000],
]) {
  const { ctx, p } = await auBut(o);
  const cdp = await ctx.newCDPSession(p);
  const doigt = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const [x, y] = await p.evaluate(s => { globalThis.__clics = []; addEventListener('click', e => { if (e.target.closest('button')) globalThis.__clics.push(e.target.className); }, true); if (!s) return [200, 600]; const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, ici);
  await phase(p, quand); await p.waitForTimeout(800);
  const n = await p.evaluate(() => globalThis.__phases.length);
  await doigt('touchStart', [{ x, y }]); await p.waitForTimeout(ms); await doigt('touchEnd', []);
  await phase(p, 'autre'); await p.waitForTimeout(500);
  const S = await p.evaluate(n => { const l = globalThis.__phases.slice(n); return { phases: [...new Set(l.map(q => q.phase))].join(' '), gestes: [...new Set(l.flatMap(q => q.gestes))], pause: l.some(q => q.pause), clics: globalThis.__clics, images: l.length }; }, n);
  exiger(`${ou} : ne passe rien, aucun geste au retour`, S.phases.startsWith(`${quand === 'carte' ? 'carte ' : ''}reprise fete mej autre`) && !S.gestes.length && !S.pause && !S.clics.length, JSON.stringify(S));
  if (ici === '.sg-rond-tir') {   // le témoin : au jeu, le même toucher est bien un geste
    await doigt('touchStart', [{ x, y }]); await p.waitForTimeout(80); await doigt('touchEnd', []); await p.waitForTimeout(100);
    exiger('au jeu, le même toucher est un geste', await p.evaluate(() => globalThis.__phases.slice(-60).some(q => q.gestes.includes('tir'))));
  }
  await ctx.close();
}
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));
await b.close();
verdict('Le but à la télé (Sur glace, au doigt)');
