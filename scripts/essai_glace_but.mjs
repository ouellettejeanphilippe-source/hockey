/*
 * LE BUT À LA TÉLÉ, SUR GLACE (JP, 22 déc. 2026 : « logos dans gameclock, visage et nom lors de but » ; « Oui, code-la » ;
 * « Reprise plus courte » ; docs/decisions.md). Un vrai Chromium en téléphone, le vrai jeu : un match gardé est retouché (la
 * rondelle lancée vers un filet désert, tout le monde tombé), puis repris ; le but, l'arrêt et la reprise sont ceux du jeu.
 *
 *   1. le tableau : une rangée par club, son écusson chargé, sigle et pointage entiers, sans déborder ;
 *   2. l'après-but (JP, 25 déc. 2026 : *des visuels plus simples, qu'on voit la glace en dessous* ; *face du joueur, nom, plus clean*) : la
 *      célébration de près, « But ! » au tableau, la photo et le nom du marqueur, son combientième ; la reprise au ralenti, de près ;
 *      puis sa photo devant l'aréna au complet (JP, 25 déc. 2026 : *mettre face avec whole arena en background comme à la télé*), son nom sur du ruban (JP, 29 déc. : *le ruban et le crayon*),
 *      ses passeurs et sa vraie saison ; le tout en 11,5 s au plus ; le balayage à l'écusson autour de la reprise ;
 *   3. « Passer la reprise » passe la carte et la reprise d'un coup ; un toucher à côté ne passe rien, sans geste de jeu : court ou tenu, sur un rond, sur ॥, à une main ;
 *      un nom long et deux passeurs : rien ne déborde, rien ne se coupe ;
 *   4. sans photo (le réseau coupé), l'écusson dans son cadre ; sans un nom de marqueur, le club et son écusson ;
 *   5. au troisième but d'un local, des casquettes, parties à la mise en jeu ; jamais pour un visiteur ;
 *   6. en prolongation, le but qui gagne a sa carte et sa reprise, puis l'après-match en deux à quatre plans, puis le sommaire.
 *
 *   node scripts/essai_glace_but.mjs http://localhost:8000 [dossier]     (deux minutes ; Playwright ; `CHROMIUM` : un autre)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { borne, exiger, informer, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
if (DOSSIER) mkdirSync(DOSSIER, { recursive: true });
const b = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
let copies = 0;
const erreurs = [], DEBOUT = { width: 390, height: 844 }, COUCHE = { width: 844, height: 390 };

/*
 * Un match SJS chez MTL, gardé, retouché, repris. `eq` compte (B : Montréal, le local), son marqueur en a déjà `deja` ;
 * `qui` : un bout de son nom (sinon, le premier centre) ; `inconnu` : personne n'a touché la rondelle ; `sansPhotos` : coupées.
 */
async function auBut({ ecran = DEBOUT, eq = 'B', deja = 0, qui = '', inconnu = false, sansPhotos = false, calme = false, passeurs = [], clubs = { A: { saison: '1992-93', club: 'SJS' }, B: { saison: '1976-77', club: 'MTL' } }, uneMain = false, lisse = false, prolongation = false }) {
  const ctx = await b.newContext({ viewport: ecran, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: calme ? 'reduce' : 'no-preference' });
  await ctx.exposeBinding('__copies', (_, n) => { copies = Math.max(copies, n); });
  await ctx.addInitScript(() => {
    globalThis.__sgMesure = [];
    // la planche de la foule (50 cases de 20 px) : combien de fois elle est recopiée dans une même image
    let n = 0, pire = 0; const put = CanvasRenderingContext2D.prototype.putImageData, raf = requestAnimationFrame.bind(window);
    CanvasRenderingContext2D.prototype.putImageData = function (...a) { if (this.canvas.width === 1000 && this.canvas.height > 1000 && ++n > pire) globalThis.__copies(pire = n); return put.apply(this, a); };
    window.requestAnimationFrame = fn => raf(t => { n = 0; fn(t); });
  });
  if (sansPhotos) await ctx.route(/img\/(mugs|faces|actions)\//, r => r.abort());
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
    T.push = m => { P.push({ z: +(/scale\(([\d.]+)/.exec(document.querySelector('.sg-canvas').style.transform) || [0, 1])[1], balai: !document.querySelector('.sg-balai').hidden, angle: !document.querySelector('.sg-angle').hidden && document.querySelector('.sg-angle canvas').width > 1 ? document.querySelector('.sg-angle canvas').getContext('2d').getImageData(20, Math.round(innerHeight * 0.6), 1, 1).data.join() : '', bandes: /Reprise/.test(document.querySelector('.sg-tele').textContent), t: performance.now(), phase: m.carte != null ? 'carte' : m.reprise ? 'reprise' : /mise en jeu/.test(m.horloge) ? 'mej' : /arrêt but/.test(m.horloge) ? 'fete' : 'autre', casquettes: m.casquettes, gestes: m.gestes, pause: /, pause/.test(m.horloge) }); T.dernier = m; return 1; };
    document.querySelector('[data-pause="reprendre"]').click();
  });
  return { ctx, p, ...marqueur };
}
const phase = (p, f, ms = 20000) => p.waitForFunction(x => globalThis.__phases.length && globalThis.__phases.at(-1).phase === x, f, { timeout: ms, polling: 'raf' }).then(() => true, () => false);
const photo = (p, nom) => (DOSSIER ? p.screenshot({ path: `${DOSSIER}/${nom}.png` }) : null);
/* Ce que la bande du but montre, et ce qui déborde. */
const lireLEcran = p => p.evaluate(() => {
  const r = n => n.getBoundingClientRect(), B = document.querySelector('.sg-tele'), c = r(document.querySelector('.sg-canvas')), fautes = [], n0 = B.firstElementChild;
  if (!n0) return { fautes: ['aucune bande'], canevas: [], texte: '', photos: 0, visages: 0, arene: false, silhouette: false, ecu: false, habillage: [] };
  for (const n of B.querySelectorAll('.sg-ruban, .sg-ruban span, .sg-photo')) {
    const q = r(n);
    if (q.left < -1 || q.top < -1 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1) fautes.push(`« ${n.textContent} » sort de l'écran`);
    if (!n.matches('.sg-photo') && n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== 'inline') fautes.push(`« ${n.textContent} » déborde`);
  }
  // un nom ne se coupe pas au milieu d'un mot : le plus long mot tient dans sa ligne (le débordement, plus haut)
  const V = [...B.querySelectorAll('.sg-photo img')];
  const h = r(n0), T = document.querySelector('.sg-tableau'), au = getComputedStyle(document.querySelector('.sg-tirs'), '::after');
  if (h.height > innerHeight * 0.45) fautes.push('la bande cache la glace');
  const visible = s => { const n = document.querySelector(s); return !!n && getComputedStyle(n).visibility !== 'hidden' && r(n).width > 0; };
  return { fautes, canevas: [c.width / innerWidth, c.left, c.top], texte: B.innerText.replace(/\s+/g, ' '), photos: V.length,
    visages: V.filter(i => /img\/(mugs|faces)\//.test(i.src) && i.naturalWidth).length, arene: !!document.querySelector('.sg-arene:not([hidden]) canvas'),
    silhouette: getComputedStyle(B.querySelector('.headshot-fallback') || document.body).display !== 'none' && !!B.querySelector('.headshot-fallback'), ecu: V.some(i => i.src.endsWith('.svg') && i.naturalWidth),
    auBut: au.content.includes('But'), pile: [...T.querySelectorAll('.sg-pointage b')].map(x => x.textContent), tableau: visible('.sg-tableau'), habillage: ['.sg-bas', '.sg-doigt', '[data-sg="pause"]'].filter(visible) };
});
const majuscules = s => String(s).toUpperCase();

for (const [ou, ecran] of [['debout', DEBOUT], ['couché', COUCHE]]) {
  const { ctx, p, nom, aide } = await auBut({ ecran, deja: 2, lisse: true });
  const T = await p.evaluate(() => {
    const t = document.querySelector('.sg-tableau'), r = t.getBoundingClientRect(), rangs = [...t.querySelectorAll('.sg-pointage')];
    return { rangs: rangs.length, ecussons: rangs.filter(x => { const i = x.querySelector('img'); return i && i.complete && i.naturalWidth; }).length, textes: rangs.map(x => x.innerText.replace(/\s+/g, ' ')), w: Math.round(r.width), h: Math.round(r.height), deborde: [...t.querySelectorAll('*')].some(n => { const q = n.getBoundingClientRect(); return q.width && (q.right > r.right + 1 || q.bottom > r.bottom + 1 || q.left < r.left - 1); }) };
  });
  exiger(`${ou} : le tableau a une rangée par club, l'écusson chargé`, T.rangs === 2 && T.ecussons === 2, JSON.stringify(T));
  exiger(`${ou} : le tableau tient dans sa boîte, gros, les tirs dessous (100 px debout, 58 couché)`, !T.deborde && T.h === (ou === 'debout' ? 100 : 58) && T.w <= (ou === 'debout' ? 240 : 320), `${T.w} × ${T.h}`);
  await phase(p, 'fete');
  await p.waitForTimeout(1500); await photo(p, `${ou}-fete`);
  const S = await lireLEcran(p), Z = await p.evaluate(() => globalThis.__phases.at(-1));
  exiger(`${ou} : la célébration de près, « But ! » au tableau, sa photo, son nom, son combientième ; rien d'autre`, Z.phase === 'fete' && Z.z >= 2 && S.auBut && S.tableau && S.visages === 1 && !S.fautes.length && !S.habillage.length && /Son 3e but/.test(S.texte) && majuscules(S.texte).includes(majuscules(nom.split(' ').pop())), JSON.stringify(S));
  await phase(p, 'reprise'); await p.waitForTimeout(700); await photo(p, `${ou}-reprise`);
  const R = await lireLEcran(p), K = await p.evaluate(() => { const c = document.querySelector('.sg-canvas').getBoundingClientRect(); return c.left <= 0.5 && c.top <= 0.5 && c.right >= innerWidth - 0.5 && c.bottom >= innerHeight - 0.5; });
  exiger(`${ou} : la reprise se nomme, le tableau reste ; l'image couvre tout l'écran`, K && R.tableau && !R.auBut && !R.fautes.length && /Reprise/.test(R.texte) && majuscules(R.texte).includes(majuscules(nom.split(' ').pop())), JSON.stringify(R));
  await p.waitForFunction(() => globalThis.__phases.at(-1).z > 2 || globalThis.__phases.at(-1).phase !== 'reprise', null, { polling: 'raf' }); await photo(p, `${ou}-reprise-pres`);
  const vue = await phase(p, 'carte');
  exiger(`${ou} : après la reprise, sa bande`, vue);
  if (!vue) { await ctx.close(); continue; }
  await p.waitForTimeout(1300);
  const E = await lireLEcran(p); await photo(p, `${ou}-but`);
  informer(`${ou} : l'écran du but`, E.texte);
  exiger(`${ou} : l'aréna au complet derrière la bande ; tout se lit en entier`, E.arene && !E.fautes.length, E.fautes.join(' ; ') || E.canevas.join(' '));
  exiger(`${ou} : le visage du marqueur, son nom, le passeur, sa saison, le pointage à jour au tableau`, E.visages === 1 && E.photos === 1 && /En 1976-77 : \d+ buts?/.test(E.texte.replace(/\u00a0/g, ' ')) && majuscules(E.texte).includes(majuscules(nom.split(' ').pop())) && majuscules(E.texte).includes(majuscules(aide)) && E.tableau && E.pile.join('-') === '0-3', `${aide} : ${E.texte} ${E.pile}`);
  exiger(`${ou} : ni nom, ni boutons par-dessus`, !E.habillage.length, E.habillage.join(', '));
  await phase(p, 'fete'); await p.waitForTimeout(100); await photo(p, `${ou}-casquettes`);
  await phase(p, 'mej'); await p.waitForTimeout(200);
  const F = await p.evaluate(() => globalThis.__phases);
  const duree = x => { const l = F.filter(q => q.phase === x); return l.length ? (l.at(-1).t - l[0].t) / 1000 : 0; };
  exiger(`${ou} : la bande dure 3,3 s, elle et la reprise 11,5 s au plus`, Math.abs(duree('carte') - 3.3) < 0.4 && duree('carte') + duree('reprise') < 12, `${duree('carte').toFixed(1)} s, puis ${duree('reprise').toFixed(1)} s`);
  const Q = F.filter(q => q.phase === 'reprise'), apres = F.filter(q => q.phase === 'mej');
  exiger(`${ou} : la reprise a sa bande, part de près et se rapproche encore`, Q.slice(1).every(q => q.bandes && q.z >= 1.5) && Math.max(...Q.map(q => q.z)) > 2, `${Math.max(...Q.map(q => q.z)).toFixed(2)}`);
  // JP, 25 déc. 2026 : *plusieurs angles de caméra replay* : la même action, de derrière le filet puis du plafond ; un angle parti ne revient pas
  const vues = Q.map(q => q.angle).filter((v, i, t) => v !== t[i - 1]);
  exiger(`${ou} : le but revient sous deux autres angles, coupés net, avant la bande`, vues.length === 3 && !vues[0] && vues[1] && vues[2] && F.filter(q => q.phase !== 'reprise').every(q => !q.angle), vues.map(v => v || 'le jeu').join(' → '));
  exiger(`${ou} : le balayage à l'écusson passe avant et après elle`, F.some(q => q.phase === 'fete' && q.balai) && Q[0].balai && Q.at(-1).balai && Q.some(q => !q.balai) && F.filter(q => q.phase === 'carte').at(-1).balai);
  exiger(`${ou} : à la mise en jeu, plus de bandes, de balayage ni de gros plan`, apres.length > 0 && apres.every(q => !q.bandes && !q.balai && q.z === 1));
  exiger(`${ou} : le troisième but d'un local lance les casquettes, parties à la mise en jeu`, F.some(q => q.phase === 'fete' && q.casquettes > 20) && F.filter(q => q.phase === 'mej').every(q => !q.casquettes), `${Math.max(...F.map(q => q.casquettes || 0))}`);
  await ctx.close();
}

/* Le but qui gagne en prolongation : la célébration, la carte, la reprise, puis le sommaire (JP, 24 déc. 2026). */
for (const passer of [false, true]) {
  const { ctx, p, nom } = await auBut({ prolongation: true, lisse: true });
  const quand = passer ? 'passé d\'un toucher' : 'regardé';
  await p.waitForSelector('.sg.sg-au-but', { timeout: 20000 }); await p.waitForTimeout(900); await photo(p, `prolongation-fete-${passer}`);   // le match est fini : son arrêt n'est plus « but »
  const tot = await p.evaluate(() => !document.querySelector('.sg-fin').hidden);
  const joue = await phase(p, 'reprise');
  exiger(`le but en prolongation, ${quand} : sa reprise d'abord, pas le sommaire`, joue && !tot);
  if (passer) { await p.waitForTimeout(700); await p.tap('.sg-passer'); }
  else {
    const vue = await phase(p, 'carte'); await p.waitForTimeout(900); await photo(p, 'prolongation-carte');
    const E = await lireLEcran(p);
    exiger('le but en prolongation : puis la bande du marqueur', vue && E.visages === 1 && majuscules(E.texte).includes(majuscules(nom.split(' ').pop())) && !E.fautes.length, `${E.texte} ; ${E.fautes.join(' ; ')}`);
  }
  const diffuse = await p.waitForSelector('.sg-rideau.sg-final:not([hidden]) .sg-mur', { timeout: 15000 }).then(() => true, () => false);
  await p.waitForTimeout(700); await photo(p, `prolongation-apres-${passer}`);
  const A = await p.evaluate(() => ({ texte: document.querySelector('.sg-ecran')?.innerText.replace(/\s+/g, ' ') || '', n: document.querySelectorAll('.sg-points i').length }));
  exiger(`le but en prolongation, ${quand} : l'après-match, le pointage d'abord, deux à quatre plans`, diffuse && /final/i.test(A.texte) && A.n >= 2 && A.n <= 4, JSON.stringify(A));
  await p.tap('.sg-rideau .btn[data-rideau]');
  const fini = await p.waitForSelector('.sg-fin:not([hidden]) .sg-final', { timeout: 15000 }).then(() => true, () => false);
  const S = await p.evaluate(() => ({ texte: document.querySelector('.sg-final')?.innerText.replace(/\s+/g, ' ') || '', garde: !!localStorage.getItem('cap82_glace_match') }));
  await photo(p, `prolongation-fin-${passer}`);
  exiger(`le but en prolongation, ${quand} : puis le sommaire, et le match n'est plus à reprendre`, fini && /prolongation/i.test(S.texte) && !S.garde, JSON.stringify(S));
  await ctx.close();
}
/* Le visiteur : pas de casquettes. Son bouton pendant la carte passe tout, un toucher à côté rien, et ton joueur ne tire ni ne passe. */
{
  const { ctx, p } = await auBut({ eq: 'A', deja: 2 });
  await phase(p, 'reprise'); await p.waitForTimeout(700);
  await p.touchscreen.tap(200, 700); await p.waitForTimeout(150);
  exiger('un toucher à côté ne passe rien', await p.evaluate(() => globalThis.__phases.at(-1).phase === 'reprise'));
  await p.tap('.sg-passer');
  await p.waitForTimeout(150);
  await photo(p, 'passee');
  const S = await p.evaluate(() => ({ phase: globalThis.__phases.at(-1).phase, traine: ['z', 'balai', 'bandes'].map(k => globalThis.__phases.at(-1)[k]).join(), cartes: globalThis.__phases.filter(q => q.phase === 'carte').length, casquettes: Math.max(...globalThis.__phases.map(q => q.casquettes || 0)), cache: !document.querySelector('.sg-tele').innerHTML, tenus: document.querySelectorAll('.sg-rond:active').length }));
  exiger('« Passer la reprise » passe la carte et la reprise d\'un coup', S.phase === 'fete' && !S.cartes && S.cache && S.traine === '1,false,false', JSON.stringify(S));
  exiger('le troisième but d\'un visiteur : aucune casquette', !S.casquettes);
  await ctx.close();
}
{
  const { ctx, p } = await auBut({ eq: 'A', deja: 2 });
  await phase(p, 'carte'); await p.waitForTimeout(900); await photo(p, 'visiteur-but');
  const E = await lireLEcran(p);
  exiger('le but d\'un visiteur : sa bande, lisible', !E.fautes.length && E.pile.join('-') === '3-0', E.fautes.join(' ; ') || E.texte);
  await p.tap('.sg-passer'); await p.waitForTimeout(150);
  exiger('… et le bouton la passe aussi', await p.evaluate(() => globalThis.__phases.at(-1).phase === 'fete' && !document.querySelector('.sg-tele').innerHTML));
  await ctx.close();
}
/* Le réseau coupé, un nom long, et le mouvement réduit : l'image saute, la carte est là, à l'écusson. */
{
  const { ctx, p, nom } = await auBut({ qui: 'Boxmeer', sansPhotos: true, calme: true });
  await phase(p, 'carte');
  const tailles = await p.evaluate(async () => { await new Promise(r => setTimeout(r, 100)); const s = new Set(); for (let i = 0; i < 40; i++) { s.add(Math.round(document.querySelector('.sg-canvas').getBoundingClientRect().width)); await new Promise(r => requestAnimationFrame(r)); } return [...s]; });
  await p.waitForTimeout(400); await photo(p, 'sans-photo');
  const E = await lireLEcran(p);
  exiger('sans photo, la bande vient quand même, à l\'écusson', majuscules(E.texte).includes(majuscules(nom.split(' ').pop())) && !E.visages && E.ecu && !E.fautes.length, `${nom} : ${E.texte} ; ${E.fautes.join(' ; ')}`);
  exiger('le mouvement réduit : l\'image saute, elle ne glisse pas', tailles.length === 1, tailles.join(', '));
  await ctx.close();
}
{
  const { ctx, p } = await auBut({ inconnu: true, ecran: { width: 320, height: 568 } });
  await phase(p, 'carte'); await p.waitForTimeout(700); await photo(p, 'sans-marqueur-320');
  const E = await lireLEcran(p);
  exiger('sans marqueur connu, l\'écusson du club, à 320 px de large', E.ecu && !/du match|Sans aide/.test(E.texte) && !E.fautes.length, `${E.fautes.join(' ; ')} ${E.texte}`);
  await ctx.close();
}
/* Un nom long, deux passeurs aux noms composés ; puis les plus longs de la base, posés à leur place. */
for (const [ou, ecran] of [['debout à 390', DEBOUT], ['debout à 360', { width: 360, height: 740 }], ['couché', COUCHE], ['couché à 740', { width: 740, height: 360 }]]) {
  const { ctx, p, nom, aides } = await auBut({ ecran, deja: 1, qui: 'Brandsegg', passeurs: ['Bernard-Docker', 'Sandin'], clubs: { A: { saison: '1992-93', club: 'SJS' }, B: { saison: '2025-26', club: 'DET' } } });
  await phase(p, 'carte'); await p.waitForTimeout(1000);
  const E = await lireLEcran(p);
  exiger(`${ou} : un nom long et deux passeurs tiennent en entier`, /Brandsegg/.test(nom) && majuscules(E.texte).includes(majuscules(nom)) && aides.length === 2 && aides.every(a => majuscules(E.texte).includes(majuscules(a))) && !E.fautes.length, `${E.fautes.join(' ; ')} ${E.texte}`);
  await p.evaluate(async () => {   // le même plan, par la même fonction, avec les deux passeurs aux noms les plus longs
    const { planDesPasses } = await import('/js/glace-tele.js'), { plan } = await import('/js/glace-ruban.js');
    document.querySelector('.sg-tele').innerHTML = plan(planDesPasses({ eq: 'B', id: 'x', club: '', quand: '', total: 2, marqueur: 'Michael Brandsegg-Nygård', passes: ['Pierre-Luc Letourneau-Leblond', 'Pierre-Edouard Bellemare'], pointage: [2, 0], saison: { an: '2025-26', dit: '10 buts · 12 passes · 22 points' } }), { visage: () => ({ src: 'img/logos/DET.svg', cadre: true, bg: '#ce1126', eq: 'B' }) });
  });
  await p.waitForTimeout(450);   // la photo se colle, le ruban se déroule
  const F = await lireLEcran(p);
  exiger(`${ou} : les deux noms les plus longs de la base aussi`, !F.fautes.length, F.fautes.join(' ; '));
  await photo(p, `noms-longs-${ecran.width}`);   // après les lectures : la bande ne reste que 3,3 s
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
  exiger(`${ou} : ne passe rien, aucun geste au retour`, S.phases.startsWith(`${quand === 'reprise' ? 'reprise ' : ''}carte fete mej autre`) && !S.gestes.length && !S.pause && !S.clics.length, JSON.stringify(S));
  if (ici === '.sg-rond-tir') {   // le témoin : au jeu, le même toucher est bien un geste
    await doigt('touchStart', [{ x, y }]); await p.waitForTimeout(80); await doigt('touchEnd', []); await p.waitForTimeout(100);
    exiger('au jeu, le même toucher est un geste', await p.evaluate(() => globalThis.__phases.slice(-60).some(q => q.gestes.includes('tir'))));
  }
  await ctx.close();
}
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));
// Sur un téléphone, une copie par spectateur figeait l'image une demi-seconde (JP, 28 déc. 2026 : *sur glace à des freeze*).
borne('la foule recopiée dans une même image', copies, 1, 3);
await b.close();
verdict('Le but à la télé (Sur glace, au doigt)');
