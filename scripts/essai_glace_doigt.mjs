/*
 * CHAQUE TOUCHER COMPTE (JP, 19 déc. 2026, au téléphone : *les contrôles register pas toujours* ; *c'est comme si c'est pas
 * tous les inputs qui passent* ; la mise en échec, le changement de joueur, le tir, *tout*). Un vrai Chromium en téléphone
 * (390 × 844, le doigt, des touchers envoyés au protocole de l'appareil, comme un écran les envoie), un vrai match de Sur
 * glace, dans les deux façons de jouer au doigt :
 *
 *   AUX BOUTONS   le pouce gauche tient le bâton sur la glace ; le droit touche Échec, Tir (sans la rondelle : le harpon) et
 *                 Changer — un toucher qui commence et finit dans la même image, en 16 ms, en 30 ms, et un toucher de 30 ms
 *                 juste à côté du rond dessiné ;
 *   À UNE MAIN    un toucher seul (posé et levé dans la même image, 16 ms, 30 ms), et un deuxième doigt qui touche pendant
 *                 que le premier patine.
 *
 * Chaque geste doit produire son effet dans le moteur — l'élan d'une mise en échec, le harpon, un autre joueur à toi (la
 * rondelle dans tes patins : le coup de patin qui la pousse), la rondelle qui part — ou, s'il est refusé à cet instant
 * (l'élan qui repose, la rondelle sur ta lame…), un retour que le joueur sent : la vibration du refus. Jamais rien. L'état se lit dans la sauvegarde que la pause écrit (js/physique.js
 * `figer`) : aucune porte de test dans le jeu. Un essai dont la situation ne permet pas le geste (la rondelle sur ta lame
 * pour une mise en échec aux boutons, un arrêt de jeu) se refait plus tard ; il ne compte pas. Un raté pendant qu'une passe
 * roule vers ton joueur s'imprime à part sans se juger : la prise, le tir sur réception et le une-deux s'y croisent au même
 * instant (un sur une trentaine d'essais le 19 déc. 2026, une prise perdue puis reprise pendant le toucher). Un raté après que
 * le jeu t'a changé de joueur sans que tu le demandes (un coéquipier prend la rondelle, la mise en jeu) se refait aussi : le
 * geste est parti du nouveau joueur, pas de celui qu'on avait lu.
 *
 * Mesuré le 19 déc. 2026 (6 essais par ligne), sur main avant la correction : Échec et Tir touchés dans la même image 0 sur 3
 * et 0 sur 5, Changer 1 sur 6, le rond touché à 8 px 0 sur 5, à une main 4 et 5 sur 6, le deuxième doigt 3 sur 6. Après : tous.
 *
 *   node scripts/essai_glace_doigt.mjs http://localhost:8000 [dossier]       (deux à trois minutes ; captures dans le dossier)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { exiger, informer, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;

const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
const ESSAIS = Number(process.env.ESSAIS || 4);
const SEUL = process.env.SEUL ? new RegExp(process.env.SEUL) : null;   // `SEUL='tenu|posé'` : seulement ces gestes, pour itérer
const REFUS = JSON.stringify([30, 50, 30]), TIR = '40';   // les motifs de la vibration du refus et du tir (js/sur-glace.js `HAPTIQUE`)

// CE QUE LE JEU A LU DU DOIGT, image par image, quand ça change : un raté du CI ne se refaisait pas ici (« garder posé harponne », un élan de trop,
// 0 raté sur 290 essais le 30 déc. 2026) ; imprimé avec le raté, il dit d'où vient le geste. Ton joueur, le pouce droit ou le deuxième doigt (fait, poke, tient, tenu), le geste en route, les élans
const JOURNAL = `
globalThis.__lu = [];
{ const doigtDe = d => d ? ['fait', 'poke', 'tient', 'tenu'].filter(k => d[k]).join('+') || 'posé' : '';
  const lire = () => { if (etat && !pause) { const l = [etat.controles[etat.humains[0]], doigtDe(droit), doigtDe(second), relachement ? Object.keys(relachement).filter(k => relachement[k] === true).join('+') : '', etat.patineurs.filter(q => q.elan > 0 && q.equipe === etat.humains[0]).map(q => q.id).join('+')].join('/'), L = globalThis.__lu; if (!L.length || L[L.length - 1][1] !== l) L.push([+etat.t.toFixed(2), l]); if (L.length > 60) L.shift(); } requestAnimationFrame(lire); };
  requestAnimationFrame(lire); }`;

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
// l'état du match, tendu au juge (`poserLaRondelle`) : une ligne ajoutée au module servi, le jeu publié n'en sait rien
await ctx.route('**/js/sur-glace.js*', async route => { const r = await route.fetch(); await route.fulfill({ response: r, body: `${await r.text()}\nglobalThis.__sg = () => etat;${JOURNAL}` }); });
await ctx.addInitScript(() => {
  // Le vibreur du téléphone, écouté : chaque motif demandé s'inscrit.
  window.__vib = [];
  Object.defineProperty(navigator, 'vibrate', { configurable: true, value: p => { window.__vib.push(JSON.stringify(p)); return true; } });
});
const p = await ctx.newPage();
const erreurs = [];
p.on('pageerror', e => erreurs.push(String(e)));
const cdp = await ctx.newCDPSession(p);
// `LENT=4` : le processeur ralenti d'autant, comme une machine de CI chargée
if (process.env.LENT) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.LENT) });
/* `n` images dessinées : le moteur avance à chaque image, une machine lente en dessine moins en un même temps. */
const images = n => p.evaluate(k => new Promise(r => { let i = 0; const f = () => (++i >= k ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
const attendre = ms => p.waitForTimeout(ms);

/* Les doigts, au protocole : `touchStart` et `touchMove` portent les doigts posés ; `touchEnd` nomme celui qui se lève. */
const poses = new Map();
const pointDe = (id, q) => ({ id, x: q.x, y: q.y, radiusX: 6, radiusY: 6, force: 1 });
/*
 * DATÉS COMME UN ÉCRAN LES DATE (22 déc. 2026) : un écran dit au navigateur quand le doigt s'est posé et levé ; le protocole,
 * lui, date un toucher à son arrivée. Le processeur freiné 4×, un toucher de 30 ms arrivait daté de 345 à 466 ms, passait
 * pour « pas un toucher voulu » (`TOUCHER.ms`, js/sur-glace.js) et l'essai rougissait sur ce qu'aucun téléphone ne fait.
 * `toucher` donne donc sa date à l'appui et au relâché (`timestamp`) : un toucher de 30 ms en dure 30.
 */
const envoyer = (type, timestamp) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...poses.entries()].map(([id, q]) => pointDe(id, q)), ...(timestamp ? { timestamp } : {}) });
async function poser(id, x, y, timestamp) { poses.set(id, { x, y }); await envoyer('touchStart', timestamp); }
async function glisser(id, x, y, timestamp) { poses.set(id, { x, y }); await envoyer('touchMove', timestamp); }
async function lever(id, timestamp) { const q = poses.get(id); poses.delete(id); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [pointDe(id, q)], ...(timestamp ? { timestamp } : {}) }); }
/* Un toucher de `ms` : 0, posé et levé dans la même image (les deux messages partent l'un derrière l'autre, sans attendre). */
async function toucher(id, x, y, ms) {
  const t0 = Date.now() / 1000;
  if (!ms) { await Promise.all([poser(id, x, y, t0), lever(id, t0)]); return; }
  await poser(id, x, y, t0); await attendre(ms); await lever(id, t0 + ms / 1000);
}

/* ---------- l'état, lu de la sauvegarde que la pause écrit ---------- */
const clic = sel => p.evaluate(s => document.querySelector(s).click(), sel);
async function pauser() {
  for (let k = 0; k < 20; k++) {
    if (await p.$('.sg-pause:not([hidden])')) return;
    // l'entracte ou la reprise d'un but : on les passe (la pause ne s'ouvre pas par-dessus un rideau)
    await p.evaluate(() => { const r = document.querySelector('.sg-rideau:not([hidden]) [data-rideau]'); if (r) r.click(); });
    await clic('.sg-haut [data-sg="pause"]');
    await attendre(60);
    if (await p.$('.sg-pause:not([hidden])')) return;
    await attendre(400);
  }
  throw new Error('la pause ne s\'ouvre pas');
}
async function lireEtat() {
  await pauser();
  return p.evaluate(async () => {
    const { degeler, premiersArrives } = await import('/js/physique.js');
    const g = JSON.parse(localStorage.getItem('cap82_glace_match'));
    const e = degeler(g.etat), eq = e.humains[0], ctl = e.controles[eq], R = e.rondelle;
    const moi = e.patineurs.find(s => s.id === ctl);
    const porteur = R.porteur ? e.patineurs.find(s => s.id === R.porteur) : null;
    const nous = Object.fromEntries(e.patineurs.filter(s => s.equipe === eq).map(s => [s.id, { elanRepos: s.elanRepos, harponRepos: s.harponRepos, harponT: s.harponT ?? null, arme: s.tamponTir > e.t || s.tamponPasse > e.t }]));
    const tirs = e.patineurs.filter(q => q.equipe === eq).reduce((n, q) => n + q.stats.tirs, 0);
    return { t: e.t, tirs, priseT: moi ? moi.priseT ?? -1 : -1, feinteT: moi ? moi.feinteT : null, demandes: (e.changesDemandes || {})[eq] || 0, jeu: e.enJeu && !e.arret && !e.mej && !(e.match && (e.match.bagarre || e.match.ronde)), ctl, porteur: R.porteur, passeDe: R.passeDe,
      monPorteur: !!porteur && porteur.equipe === eq, leurPres: !!porteur && porteur.equipe !== eq && moi && Math.hypot(porteur.x - moi.x, porteur.y - moi.y) < 5,
      recoit: R.passeVers === ctl, botte: R.patin && R.patin.equipe === eq ? { t: R.patin.t, id: R.patin.id } : null, auSol: moi ? Math.round(moi.auSol * 100) / 100 : null, harponRepos: moi ? Math.round(moi.harponRepos * 100) / 100 : null,
      libre: !!moi && moi.elanRepos <= 0 && moi.harponRepos <= 0 && moi.auSol <= 0 && !moi.aBout, premier: premiersArrives(e, eq)[0] === ctl, nous, vib: window.__vib.length };
  });
}
const reprendre = () => clic('.sg-pause [data-pause="reprendre"]');
/* En jeu, rondelle sur aucune lame à toi si `sansRondelle` : on laisse le match aller jusque-là. */
// `tours` : 90, 33 s de jeu ; 240 pour la rondelle sur ta lame, que l'autre club peut garder plus longtemps que ça (24 déc. 2026, au CI : 0 et 1 essai sur 4)
/*
 * LA RONDELLE POSÉE SUR TA LAME (24 déc. 2026). Ton joueur attend sans patiner pendant que l'IA joue : l'autre club, ou un
 * coéquipier, la gardait parfois plus de 88 s de jeu, et l'essai se jugeait sur rien (0 sur 0 au CI, PR 736). Après `ATTENTE`
 * lectures, le juge la pose devant ton joueur, libre et à sa vitesse, une lecture sur trois ; c'est le moteur qui la lui donne,
 * comme n'importe quelle rondelle. Ce qu'on juge est le toucher, pas la façon dont la rondelle est venue.
 */
const ATTENTE = 20;
let posees = 0;
async function poserLaRondelle() {
  posees += await p.evaluate(async () => {
    const { lame } = await import('/js/physique.js'), e = globalThis.__sg(), R = e.rondelle, s = e.patineurs.find(q => q.id === e.controles[e.humains[0]]);
    if (!s || !s.surGlace || (R.porteur && !e.patineurs.some(q => q.id === R.porteur))) return 0;   // le gardien la tient : on attend
    const l = lame(s), porteur = e.patineurs.find(q => q.id === R.porteur);
    if (porteur) porteur.lachee = 0.4;
    Object.assign(R, { porteur: null, passeDe: null, passeVers: null, x: l.x, y: l.y, z: 0, vx: s.vx, vy: s.vy, vz: 0 });
    s.lachee = 0;
    return 1;
  });
}
const maLame = s => s.monPorteur && s.porteur === s.ctl && s.libre;   // la rondelle sur la lame de celui que tu diriges
async function enJeu(cond = () => true, tours = cond === maLame ? 240 : 90) {
  for (let k = 0; k < tours; k++) {   // la situation voulue peut tarder (un joueur au sol, un élan qui repose, la rondelle chez eux longtemps)
    const s = await lireEtat();
    if (s.jeu && cond(s)) return s;
    if (cond === maLame && s.jeu && s.libre && !s.monPorteur && k >= ATTENTE && k % 3 === 0) await poserLaRondelle();
    await reprendre();
    // la rondelle sur ta lame et il faut les mains libres : une passe (le bouton, ou le doigt levé à une main), tenue 80 ms
    if (s.jeu && s.monPorteur && s.porteur === s.ctl) { if (await p.$('.sg-doigt:not([hidden]) [data-doigt="passe"]')) { const r = await rond('passe'); await toucher(3, r.x, r.y, 80); } else await toucher(3, 200, 520, 80); }
    await attendre(250 + (k % 3) * 120);
    if (k === tours - 1) { informer('une situation jamais trouvée', JSON.stringify({ ...s, nous: undefined })); if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/essai-glace-doigt-coince.png` }); }
  }
  return null;
}
/* Ce que le geste a fait : un élan, un harpon, un autre joueur à toi, la rondelle qui part de ta lame, ou le refus senti. */
/*
 * LU SUR CE QUI NE RETOMBE PAS, ET SUR TON JOUEUR (22 déc. 2026). Le processeur freiné 4×, 1,3 à 1,6 s de jeu passaient
 * entre le geste et la lecture : le repos du harpon (0,7 s) était fini, et le harpon fait passait pour raté (Tir 0 à 2 sur 4,
 * huit passages sur huit) ; et l'élan d'un coéquipier de l'IA passait pour le tien. Le harpon se lit à `harponT` (l'instant
 * où ton joueur l'a lancé, gardé), l'élan sur ton joueur ou à sa vibration, la passe partie à sa vibration (`HAPTIQUE`, que
 * le jeu ne fait que pour ton joueur) : ton joueur a pu prendre la rondelle entre la lecture et le toucher, et sa passe
 * partie ne se lisait pas.
 */
const VIB = { elan: '31', passe: '28', frappe: '33' };   // js/sur-glace.js `HAPTIQUE`, au téléphone
function effet(avant, apres, vibsDepuis) {
  const tien = id => id === avant.ctl || id === apres.ctl;
  const elan = Object.entries(apres.nous).some(([id, x]) => tien(id) && x.elanRepos > ((avant.nous[id] || {}).elanRepos ?? 0) + 0.001) || vibsDepuis.includes(VIB.elan);
  const harpon = Object.entries(apres.nous).some(([id, x]) => tien(id) && x.harponT != null && x.harponT > avant.t);
  // UN CHANGEMENT DEMANDÉ, pas un autre joueur : entre la lecture et le geste, le jeu peut te changer tout seul (en défense) ; ton
  // « Changer » rendait alors parfois le joueur de départ, et l'essai passait pour raté (3 sur 4 au CI, 20 déc. 2026)
  const change = apres.demandes > avant.demandes;
  const partie = (avant.porteur === avant.ctl && (apres.porteur !== avant.ctl || !!apres.passeDe)) || vibsDepuis.includes(VIB.passe);
  // la rondelle qui roulait vers toi : poussée du patin sur ta lame (Changer), ou le tir armé pour la réception (Tir)
  // (reperdue aussitôt, `priseT` le dit encore : Changer 3 sur 4 au CI, 24 déc. 2026, le vibreur avait bien senti la prise)
  const prise = avant.porteur !== avant.ctl && (apres.porteur === apres.ctl || (apres.ctl === avant.ctl && apres.priseT > avant.t)), arme = Object.values(apres.nous).some(x => x.arme);
  // LE COUP DE PATIN : la rondelle dans tes patins, Changer la pousse du patin au lieu de changer (`dansLesPatins`, js/sur-glace.js) ;
  // le juge ne le comptait pas, et le geste fait passait pour raté (Changer dans la même image 3 sur 4, 21 déc. 2026)
  const pied = !!apres.botte && apres.botte.t > avant.t && (apres.botte.id === avant.ctl || apres.botte.id === apres.ctl);
  const refus = vibsDepuis.includes(REFUS);
  // le tir parti à la prise (le tir sur réception armé pendant le vol) : compté au but, ou la vibration du tir (`HAPTIQUE.tir`) pour un tir d'ailleurs
  const tir = apres.tirs > avant.tirs || vibsDepuis.includes(TIR);
  const feinte = apres.feinteT > avant.t;
  // LE FRAPPÉ : le tir, après la vibration qui dit que la charge a dépassé le poignet (`HAPTIQUE.frappe`)
  const iFrappe = vibsDepuis.indexOf(VIB.frappe), frappe = iFrappe >= 0 && vibsDepuis.indexOf(TIR) > iFrappe;
  return { feinte, elan, harpon, change, partie, prise, pied, arme, tir, frappe, refus };
}
const vibsDepuis = n => p.evaluate(k => window.__vib.slice(k), n);

let ouvertures = 0;
async function ouvrirLeMatch(mains) {
  console.log(`  … le match (${{ deux: 'à deux doigts', une: 'à une main', boutons: 'aux boutons' }[mains]})`);
  await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  // des périodes de 5 min : le match ne finit pas pendant les essais
  await p.evaluate(() => { localStorage.removeItem('cap82_glace_match'); localStorage.setItem('cap82_glace', JSON.stringify({ ...JSON.parse(localStorage.getItem('cap82_glace') || '{}'), periode: 300 })); });
  await clic('[data-menu="glace"]');
  await p.waitForSelector('.sg-accueil', { timeout: 30000 });
  await attendre(300);
  // l'avant-match en trois pas (19 déc. 2026) : les clubs, les trios, puis « Mise au jeu »
  for (const pas of ['clubs']) { await clic('[data-sg="clubs"]'); await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`, { timeout: 10000 }); }
  await clic('[data-sg="match"]');
  // LE TOUT PREMIER MATCH (les leçons, 21 déc. 2026) : un navigateur neuf voit d'abord « Ton premier match » (Apprendre d'abord /
  // Jouer) ; un vrai nouveau venu touche « Jouer », qui mène au rideau des partants. Au match suivant, l'offre ne revient pas.
  await p.waitForSelector('[data-sg="jouer-premier"], .sg-canvas', { timeout: 30000 });
  const offre = await p.evaluate(() => document.querySelector('.sg-accueil') && document.querySelector('.sg-accueil').dataset.pas === 'premier' && !!document.querySelector('[data-sg="jouer-premier"]'));
  if (offre) await clic('[data-sg="jouer-premier"]');
  await p.waitForSelector('.sg-rideau:not([hidden]) [data-rideau]', { timeout: 30000 });
  if (++ouvertures === 1) exiger('un navigateur neuf : « Ton premier match » paraît, et « Jouer » mène au rideau des partants', offre);
  else exiger('le match d\'après : l\'offre des leçons ne revient pas, « Mise au jeu » mène droit au rideau', !offre);
  await clic('.sg-rideau [data-rideau]');
  await attendre(400);
  await pauser();
  for (let k = 0; k < 3 && await p.evaluate(() => document.querySelector('[data-pause="mains"]').dataset.mains) !== mains; k++) await clic('[data-pause="mains"]');
  await reprendre();
  await attendre(2500);
}
const rond = q => p.evaluate(s => { const r = document.querySelector(`[data-doigt="${s}"]`).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, r: r.width / 2 }; }, q);

const bilan = [], enVol = [], changes = [], perdues = [], prises = [], patins = [], tombes = [];
/* Un essai : la situation voulue, le geste, puis ce qu'il a fait. */
// `volable` : un geste long, pendant lequel un adversaire peut t'enlever la rondelle ; volée (même reprise aussitôt, `priseT`), l'essai se refait
async function essai(nom, cond, geste, attendu, volable = false) {
  if (SEUL && !SEUL.test(nom)) return;
  console.log(`  … ${nom}`);   // au fur et à mesure : un essai qui fige dit où (23 déc. 2026)
  let faits = 0, ok = 0, rate = [], reprises = 0;
  for (let i = 0; i < ESSAIS; i++) {
    const avant = await enJeu(cond);
    if (!avant) break;
    await reprendre();
    await geste();
    // une passe en route vers toi : le geste armé pour la prise se joue à la prise, ou se dit refusé un peu après
    await attendre(avant.recoit ? 600 : 180); await images(4);
    const apres = await lireEtat();
    const vibs = await vibsDepuis(avant.vib), f = effet(avant, apres, vibs);
    // un sifflet entre le geste et la lecture : l'essai ne compte pas, il se refait
    if (!apres.jeu && !attendu(f, avant) && reprises++ < 8) { i--; await reprendre(); for (const id of [...poses.keys()]) await lever(id); await attendre(800); continue; }
    // une passe en route vers toi avant ou après : la prise, le tir sur réception et le une-deux se croisent au même instant ;
    // un raté là s'imprime à part (`enVol`), il ne juge pas la lecture des touchers
    if (!attendu(f, avant) && (avant.recoit || apres.recoit)) { enVol.push(`${nom} : ${JSON.stringify({ ...f, vibs })}`); if (reprises++ < 8) i--; await reprendre(); for (const id of [...poses.keys()]) await lever(id); await attendre(1300); continue; }
    // LE JEU T'A CHANGÉ DE JOUEUR entre la lecture et le geste, sans que tu le demandes (un coéquipier prend la rondelle, la
    // mise en jeu, ton joueur au banc : ce que #608 permet) : le geste est parti du nouveau, et on le lisait sur l'ancien
    // (à une main, la passe du nouveau porteur passait pour rien, 3 sur 4 au CI, 21 déc. 2026). L'essai se refait.
    if (!attendu(f, avant) && apres.ctl !== avant.ctl && apres.demandes === avant.demandes && reprises++ < 8) { i--; changes.push(`${nom} : ${avant.ctl} puis ${apres.ctl}`); await reprendre(); for (const id of [...poses.keys()]) await lever(id); await attendre(1300); continue; }
    // LA RONDELLE PERDUE AVANT LE GESTE : lue sur ta lame, elle n'est plus à personne et rien n'a vibré, donc ni ta passe ni ton tir
    // (une feinte lue comme une passe, elle, vibre et reste un raté). Le geste voulait la rondelle : il se refait (24 déc. 2026, au CI)
    if (cond === maLame && !attendu(f, avant) && (volable ? !vibs.some(v => v === TIR || v === VIB.passe) && (apres.porteur !== avant.ctl || apres.priseT > avant.t) : !vibs.length && !apres.porteur) && !f.tir && reprises++ < 8) { i--; perdues.push(nom); await reprendre(); for (const id of [...poses.keys()]) await lever(id); await attendre(1300); continue; }
    // … et l'inverse : LA RONDELLE PRISE PENDANT LE GESTE, lu sans elle (garder posé harponne ; avec elle, ça ne fait rien, au CI le 24 déc.)
    // prise puis passée pendant le geste, le vibreur le dit (la prise 25, la passe 28), même si `priseT` est celui du coéquipier d'un instant (au CI, 29 déc. 2026)
    if (cond === sansRondelle && (f.prise || f.partie) && !attendu(f, avant) && reprises++ < 8) { i--; prises.push(nom); await reprendre(); for (const id of [...poses.keys()]) await lever(id); await attendre(1300); continue; }
    // TOMBÉ PENDANT LE GESTE : debout à la lecture, sur la glace à la fin, une mise en échec l'a coupé (25 déc. 2026, au CI de la PR 749) : il se refait
    if (!attendu(f, avant) && !(avant.auSol > 0) && apres.auSol > 0 && reprises++ < 8) { i--; tombes.push(nom); await reprendre(); for (const id of [...poses.keys()]) await lever(id); await attendre(1300); continue; }
    faits++;
    if (attendu(f, avant) && f.pied && !f.change && !f.prise) patins.push(nom);
    if (attendu(f, avant)) ok++; else rate.push(JSON.stringify({ ...f, avant: { ctl: avant.ctl, recoit: avant.recoit, auSol: avant.auSol }, apres: { ctl: apres.ctl, recoit: apres.recoit, auSol: apres.auSol, harponRepos: apres.harponRepos, porteur: apres.porteur, jeu: apres.jeu, t: +(apres.t - avant.t).toFixed(2) }, vibs, lu: await p.evaluate(t => globalThis.__lu.filter(l => l[0] >= t - 0.3), avant.t) }));
    await reprendre();
    for (const id of [...poses.keys()]) await lever(id);
    await attendre(1300);   // l'élan et le harpon reposent (`ECHEC.repos` 1,2 s, `HARPON.repos` 0,7 s)
  }
  bilan.push({ nom, faits, ok });
  exiger(`${nom} : chaque toucher fait son geste, ou le refus se sent`, faits >= Math.min(2, ESSAIS) && ok === faits, `${ok} sur ${faits}${rate.length ? ` · raté : ${rate[0]}` : ''}`);
}

/* ---------- aux boutons ---------- */
await ouvrirLeMatch('boutons');
const BATON = { x: 90, y: 640 };
const tenirLeBaton = async () => { await poser(1, BATON.x, BATON.y); await glisser(1, BATON.x, BATON.y - 30); };
const sansRondelle = s => !s.monPorteur && s.libre;
for (const [ms, mot] of [[0, 'dans la même image'], [16, 'en 16 ms'], [30, 'en 30 ms']]) {
  await essai(`Aux boutons, Échec ${mot}, le pouce gauche sur le bâton`, sansRondelle, async () => { await tenirLeBaton(); const r = await rond('echec'); await toucher(2, r.x, r.y, ms); }, f => f.elan || f.refus);
  await essai(`Aux boutons, Tir sans la rondelle (le harpon) ${mot}`, sansRondelle, async () => { await tenirLeBaton(); const r = await rond('tir'); await toucher(2, r.x, r.y, ms); }, f => f.harpon || f.arme || f.tir || f.refus);
  await essai(`Aux boutons, Changer ${mot}`, s => !s.monPorteur, async () => { await tenirLeBaton(); const r = await rond('changer'); await toucher(2, r.x, r.y, ms); }, f => f.change || f.prise || f.pied || f.refus);
}
{
  // Le pouce qui tombe juste à côté du rond dessiné (8 px hors du cercle, vers l'extérieur du losange).
  await essai('Aux boutons, Échec touché à 8 px du rond', sansRondelle, async () => { await tenirLeBaton(); const r = await rond('echec'); await toucher(2, r.x - r.r - 8, r.y, 30); }, f => f.elan || f.refus);
}
if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/essai-glace-doigt-boutons.png` });

/* ---------- à une main ---------- */
await ouvrirLeMatch('une');
const unGeste = f => f.elan || f.change || f.partie || f.prise || f.pied || f.arme || f.tir || f.harpon || f.refus;
for (const [ms, mot] of [[0, 'dans la même image'], [16, 'en 16 ms'], [30, 'en 30 ms']]) {
  await essai(`À une main, un toucher ${mot}`, () => true, () => toucher(1, 200, 520, ms), unGeste);
}
await essai('À une main, un deuxième doigt touche pendant que le premier patine', () => true,
  async () => { await poser(1, 120, 620); await glisser(1, 120, 580); await attendre(80); await toucher(2, 290, 480, 30); }, unGeste);
// En travers de sa course À CET INSTANT : tourné vers la bande, un glissé vers la droite suit sa course, et c'est un tir (le jeu a raison ; rouge au CI le 25 déc. 2026). Volée pendant le geste, l'essai se refait
// … et il tourne encore : lu de côté, tourné vers le haut (où le bâton pousse) le temps que le doigt se pose, son glissé suivait sa course et tirait
// (3 sur 4 au CI de la PR 749 ; 8 sur 10 ici avec 250 ms de retard, 30 sur 30 une fois le virage fini). On attend qu'il ait fini de tourner
const tourne = () => p.waitForFunction(() => { const e = globalThis.__sg(), s = e.patineurs.find(q => q.id === e.controles[e.humains[0]]); return !s || Math.cos(s.cap) >= 0.95; }, null, { timeout: 2000 }).catch(() => {});
const enTravers = () => p.evaluate(() => { const e = globalThis.__sg(), s = e.patineurs.find(q => q.id === e.controles[e.humains[0]]); return !s || Math.abs(Math.cos(s.cap)) >= Math.SQRT1_2 ? { x: 1, y: 0 } : { x: 0, y: 1 }; });
// la rondelle sur ta lame, un deuxième doigt glisse de côté : la feinte (js/glace-doigt.js). Volée
// entre la lecture et le geste, la rondelle est au porteur adverse : le même doigt fait la mise en échec (`elan`)
await essai('À une main, un deuxième doigt glissé de côté feinte', maLame,
  async () => { await poser(1, 120, 620); await glisser(1, 120, 560); await attendre(120); await tourne(); const travers = await enTravers(); await poser(2, 250, 480); for (const n of [15, 30, 50]) await glisser(2, 250 + n * travers.x, 480 + n * travers.y); await lever(2); }, f => f.feinte || f.elan || f.harpon, true);
if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/essai-glace-doigt-une-main.png` });

// TENIR LE DEUXIÈME DOIGT HARPONNE (JP, 28 déc. 2026 : *tenir deuxième doigt égal poke check*), même s'il tremble ou glisse ; levé, plus rien
const tenir = (x, y) => async () => { await attendre(80); await poser(2, x, y); await attendre(300); for (const n of [6, 14, 30]) await glisser(2, x, y - n); await attendre(200); await lever(2); };
const harponne = f => (f.harpon || f.arme || f.tir || f.refus) && !f.elan;
await essai('À une main, un deuxième doigt tenu sans la rondelle harponne', sansRondelle, async () => { await poser(1, 120, 620); await glisser(1, 120, 580); await tenir(290, 480)(); }, harponne);

/* ---------- à deux doigts : le pouce gauche patine, le droit touche, glisse ou reste posé ---------- */
await ouvrirLeMatch('deux');
const DROITE = { x: 290, y: 600 };
const gauche = async () => { await poser(1, BATON.x, BATON.y); await glisser(1, BATON.x, BATON.y - 30); await attendre(60); };
const glisse = async (dx, dy) => { await gauche(); const t0 = Date.now() / 1000; await poser(2, DROITE.x, DROITE.y, t0); for (const k of [0.4, 0.7, 1]) { await attendre(20); await glisser(2, DROITE.x + dx * k, DROITE.y + dy * k, t0 + 0.06 * k); } await lever(2, t0 + 0.07); };   // un coup sec de 60 ms, daté comme un écran
for (const [ms, mot] of [[0, 'dans la même image'], [30, 'en 30 ms']]) {
  await essai(`À deux doigts, toucher à droite sans la rondelle change, ${mot}`, s => !s.monPorteur, async () => { await gauche(); await toucher(2, DROITE.x, DROITE.y, ms); }, f => f.change || f.prise || f.pied || f.partie || f.refus);
}
// une passe en route vers toi, ou la rondelle prise entre la lecture et le geste : le même geste la passe (`partie`) ;
// volée entre la lecture et le geste, la rondelle n'est plus sur ta lame : le même geste change, met en échec ou harponne
await essai('À deux doigts, toucher à droite passe', maLame, async () => { await gauche(); await toucher(2, DROITE.x, DROITE.y, 30); }, f => f.partie || f.change);
await essai('À deux doigts, glisser de côté feinte', maLame, () => glisse(60, 0), f => f.feinte || f.elan || f.partie);
// LE BÂTON DE CONTRÔLE (JP, 24 déc. 2026 : *le deux doigts permet pas slap shots présentement* ; *un genre de control stick, mais que tap passe*)
const promener = async (pas, ms) => { for (const [dx, dy] of pas) { await glisser(2, DROITE.x + dx, DROITE.y + dy); if (ms) await attendre(ms); } };
const TREMBLE = Array.from({ length: 6 }, (_, i) => [i % 2 ? 5 : -5, 40 + (i % 3 ? 4 : -4)]);
await essai('À deux doigts, reculer et pousser d\'un trait frappe', maLame, async () => { await gauche(); await poser(2, DROITE.x, DROITE.y); await promener([[0, 14], [0, 28], [0, 40], [0, 26], [0, 8], [0, -20]], 16); await lever(2); await attendre(400); }, f => f.frappe, true);
await essai('À deux doigts, reculer, trembler, puis lever le pouce frappe', maLame, async () => { await gauche(); await poser(2, DROITE.x, DROITE.y); await promener([[0, 14], [0, 28], [0, 40], ...TREMBLE], 40); await lever(2); await attendre(200); }, f => f.frappe, true);
await essai('À deux doigts, pousser vers le filet tire du poignet, ou passe avant le centre', maLame, () => glisse(0, -60), f => (f.tir || f.partie) && !f.frappe, true);   // volée, le même glissé met en échec ou harponne (au CI le 25 déc. 2026)
// LE FRAPPÉ ARMÉ PENDANT QUE TON JOUEUR CHANGE (29 déc. 2026, au CI de la PR 827 : 0 tir sur 4, le même porteur) : le tir tenu est éteint, et
// levé, il ne doit pas rester tenu. On arme, un coéquipier prend la rondelle, on lève ; un peu après, le moteur ne voit plus aucun tir tenu
let changesArmes = 0, prisesDuTir = 0;
await essai('À deux doigts, ton joueur changé pendant que tu armes : le tir se relâche au lever', maLame, async () => {
  await gauche(); await poser(2, DROITE.x, DROITE.y); await promener([[0, 14], [0, 28], [0, 40]], 16); await attendre(60);
  const lui = await p.evaluate(async () => {
    const { lame } = await import('/js/physique.js'), e = globalThis.__sg(), R = e.rondelle, eq = e.humains[0], moi = e.patineurs.find(q => q.id === e.controles[eq]);
    const s = e.patineurs.find(q => q.equipe === eq && q.surGlace && q !== moi && q.auSol <= 0);
    if (!moi || !s || R.porteur !== moi.id) return null;
    const l = lame(s); moi.lachee = 0.4; s.lachee = 0;
    Object.assign(R, { porteur: null, passeDe: null, passeVers: null, x: l.x, y: l.y, z: 0, vx: s.vx, vy: s.vy, vz: 0 });
    return s.id;
  });
  const mien = () => p.evaluate(id => { const e = globalThis.__sg(), eq = e.humains[0]; return { a: e.controles[eq] === id && e.rondelle.porteur === id, tir: !!e.mains[eq].tenus.tir }; }, lui);
  await images(4); const a = await mien(); await lever(2); await images(12); const b = await mien();
  if (!lui || !a.a || !b.a) return;
  changesArmes++; if (b.tir) prisesDuTir++;
}, () => true);
if (!SEUL || changesArmes) exiger('… et le tir n\'est pas resté pris', changesArmes > 0 && !prisesDuTir, `${prisesDuTir} pris sur ${changesArmes} changements`);
await essai('À deux doigts, glisser sans la rondelle met en échec', sansRondelle, () => glisse(0, -60), f => f.elan || f.partie || f.refus);
await essai('À deux doigts, garder posé sans la rondelle harponne', sansRondelle, async () => { await gauche(); await tenir(DROITE.x, DROITE.y)(); }, harponne);
// l'image gelée un tiers de seconde entre le doigt posé et sa glissade : l'heure du doigt le dit tenu, il harponne (au CI, 29 déc. 2026)
await essai('À deux doigts, garder posé pendant que l\'image gèle harponne', sansRondelle, async () => {
  await gauche();
  await p.evaluate(({ x, y }) => {
    const c = document.querySelector('.sg-canvas'), ev = (t, py) => c.dispatchEvent(new PointerEvent(t, { pointerId: 77, pointerType: 'touch', clientX: x, clientY: py, bubbles: true }));
    ev('pointerdown', y); const t0 = performance.now(); while (performance.now() - t0 < 330);
    for (const n of [6, 14, 30]) ev('pointermove', y - n);
    setTimeout(() => ev('pointerup', y - 30), 250);
  }, DROITE);
  await attendre(300);
}, harponne);
// … et l'inverse : un geste court que l'image reçoit en retard reste un geste court
const enRetard = glisse => async () => {
  await gauche();
  await p.evaluate(async ({ x, y, glisse }) => {
    const c = document.querySelector('.sg-canvas'), t0 = performance.now(), ev = (t, py, dt) => { const e = new PointerEvent(t, { pointerId: 78, pointerType: 'touch', clientX: x, clientY: py, bubbles: true }); Object.defineProperty(e, 'timeStamp', { value: t0 + dt }); c.dispatchEvent(e); };
    ev('pointerdown', y, 0); await new Promise(f => setTimeout(f, 300));
    if (glisse) ev('pointermove', y - 60, 40);
    ev('pointerup', glisse ? y - 60 : y, 60);
  }, { ...DROITE, glisse });
};
await essai('À deux doigts, un toucher reçu en retard change', s => !s.monPorteur, enRetard(false), f => f.change || f.prise || f.pied || f.partie || f.refus);
await essai('À deux doigts, une glissade reçue en retard met en échec', sansRondelle, enRetard(true), f => f.elan || f.partie || f.refus);
// la rondelle gagnée pendant qu'on tient encore : elle reste sur ta lame, au lever aussi (ni frappé, ni passe)
let gagnees = 0, parties = 0;
await essai('À deux doigts, la rondelle gagnée en tenant ne part pas au lever', sansRondelle, async () => {
  await gauche(); await poser(2, DROITE.x, DROITE.y); await attendre(500);
  const recoit = await p.evaluate(async () => { const { recoitUnePasse } = await import('/js/physique.js'), e = globalThis.__sg(); return !!recoitUnePasse(e, e.patineurs.find(q => q.id === e.controles[e.humains[0]])); });
  const v0 = await p.evaluate(() => window.__vib.length); await poserLaRondelle(); await attendre(150);
  const a = await p.evaluate(() => { const e = globalThis.__sg(); return { mien: e.rondelle.porteur === e.controles[e.humains[0]], vib: window.__vib.length }; });
  await attendre(250); await lever(2); await attendre(150);
  // partie aussitôt prise, elle n'était déjà plus à toi à la lecture, et l'essai ne la comptait pas (29 déc. 2026)
  if (!recoit && !a.mien && (await vibsDepuis(v0)).includes(TIR)) { gagnees++; parties++; }
  if (!a.mien || recoit) return;
  gagnees++; if ((await vibsDepuis(a.vib)).some(v => [TIR, VIB.passe, VIB.frappe].includes(v))) parties++;
}, () => true);
if (!SEUL || gagnees) exiger('… et aucun tir ni passe n\'est parti', gagnees > 0 && !parties, `${parties} sur ${gagnees} rondelles gagnées`);
// et le bâton repart sans relever le pouce : un porteur adverse tenu à sa portée, image par image, 3 s de jeu. La rondelle gagnée au premier
// coup, ce doigt a fini et la suite ne se voyait plus ; posée à l'heure du mur, elle ratait le moment sur une machine lente (1 à 4 coups, au CI le 30 déc. 2026)
let coups = 0;
await essai('À deux doigts, le pouce tenu harponne encore', sansRondelle, async () => {
  await gauche(); await poser(2, DROITE.x, DROITE.y);
  const vus = await p.evaluate(() => new Promise(fini => {
    const e = globalThis.__sg(), eq = e.humains[0], s = e.patineurs.find(q => q.id === e.controles[eq]), a = e.patineurs.find(q => q.surGlace && q.equipe !== eq && !q.auSol);
    const t0 = e.t, mur = performance.now(), vus = new Set([s.harponT]);
    const image = () => {
      vus.add(s.harponT);
      if (e.t - t0 > 3 || e.arret || e.mej || performance.now() - mur > 20000) { fini(vus.size - 1); return; }
      const R = e.rondelle, c = Math.cos(s.cap), d = Math.sin(s.cap);
      e.controles[eq] = s.id; s.auSol = 0;
      if (s.harponRepos <= 0 || R.porteur !== a.id) { Object.assign(a, { x: s.x + 2.6 * c, y: s.y + 2.6 * d, vx: s.vx, vy: s.vy, cap: s.cap + Math.PI, lachee: 0, auSol: 0 }); Object.assign(R, { porteur: a.id, passeDe: null, passeVers: null, x: s.x + 1.3 * c, y: s.y + 1.3 * d, z: 0 }); }
      requestAnimationFrame(image);
    };
    requestAnimationFrame(image);
  }));
  await lever(2); coups = Math.max(coups, vus);
  informer('… coups de bâton, un seul pouce posé', `${vus}`);
}, () => true);
if (!SEUL || coups) exiger('… au moins deux coups de bâton pour un seul pouce posé', coups >= 2, `${coups} coups`);
if (DOSSIER) { await gauche(); await poser(2, DROITE.x, DROITE.y); await glisser(2, DROITE.x + 14, DROITE.y - 14); await attendre(80); await p.screenshot({ path: `${DOSSIER}/essai-glace-doigt-deux-doigts.png` }); for (const id of [...poses.keys()]) await lever(id); }

informer('Les ratés pendant une passe en route vers toi (à part, pas jugés)', enVol.length ? enVol.join(' | ') : 'aucun');
informer('Les essais refaits : tombé pendant le geste', tombes.length ? tombes.join(' | ') : 'aucun');
informer('Les essais refaits : la rondelle perdue avant le geste', perdues.length ? perdues.join(' | ') : 'aucun');
informer('… la rondelle prise pendant le geste', prises.length ? prises.join(' | ') : 'aucun');
informer('La rondelle posée sur ta lame par le juge, après une longue attente', `${posees} fois`);
informer('Les essais refaits : le jeu t\'a changé de joueur entre la lecture et le geste', changes.length ? changes.join(' | ') : 'aucun');
informer('Les gestes lus comme le coup de patin (la rondelle dans tes patins)', patins.length ? patins.join(' | ') : 'aucun');
informer('Les essais', bilan.map(x => `${x.nom.replace(/^(Aux boutons|À une main|À deux doigts), /, '')} ${x.ok}/${x.faits}`).join(' · '));
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));
await b.close();
verdict('Chaque toucher compte (Sur glace, au doigt)');
