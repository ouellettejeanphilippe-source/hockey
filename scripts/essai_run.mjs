/*
 * UNE SAISON AU DOIGT (V30, docs/refonte-v30-2.md § 9 ; V34, docs/refonte-v34.md § 9 : l'accueil est le match). Chromium, à
 * 390 × 844, joue le Rogue par ses boutons, sans jamais lire autre chose que l'écran ; le hasard de la page est semé
 * (`GRAINE`), le parcours se rejoue au toucher près.
 *
 *   LE DÉBUT, d'une page vide, mouvement réduit (le direct ne s'ouvre pas : « Au match » mène au résultat) : ton coach, les
 *   tours du repêchage, la vue du premier quart qui s'ouvre toute seule, puis le premier quart joué soir par soir — Ce soir,
 *   une affiche posée, le match, le résultat, les portes d'un gros match gagné, le bilan du proprio, le marché, la vue du
 *   deuxième quart.
 *   LE DIRECT, mouvement permis, de cette sauvegarde : les touchers d'un soir comptés pour vrai.
 *   LA FIN, d'une sauvegarde de robot au 80e match (une saison entière au doigt prendrait dix minutes) : les derniers
 *   matchs, le dernier bilan, les séries match par match s'il y en a, l'écran de fin.
 *
 *   1. le repêchage donne vingt-trois joueurs et ouvre la vue du quart, puis Ce soir ;
 *   2. un soir ordinaire tient en trois touchers (« Au match », « Passer à la fin », « Continuer »), comptés au direct ;
 *      quatre le premier soir d'un quart (sa vue) et un soir de trou (« Au match » ouvre le ballottage, la réponse lance
 *      le match) ; mouvement réduit, un de moins ;
 *   2 bis. « Au match » est éteint tant que ta chance n'est pas écrite, et le dit ; allumé, elle est dans la sauvegarde ;
 *      deux touchers rapprochés sur « Continuer » ne lancent pas le match suivant ;
 *   2 ter. LE SOIR PORTE SES GESTES : une affiche posée et l'auxiliaire choisi survivent à un tour des cinq onglets, aux
 *      pochettes (l'étal s'ouvre de sa ligne, de tes jetons et de la Masse ; une pochette ouverte, rien signé) et à
 *      quitter-reprendre ; ta chance n'a pas bougé ;
 *   3. le match vu est le match joué : le pointage du résultat (son sommaire) est celui que la run garde ;
 *   3 bis. LE DIRECT : « Au match » l'ouvre par-dessus la scène, son horloge tourne ; un soir ordinaire, « Passer à la fin »
 *      mène droit au résultat ; un gros match va au bout, « Continuer » mène au résultat, au même pointage que le direct et
 *      que la run ; les trois vues du résultat s'ouvrent ; quitter la page pendant le direct reprend au résultat ;
 *   3 ter. LA FICHE D'UN JOUEUR : un nom du direct, un nom du sommaire, une ligne de Mon club l'ouvrent par-dessus (sa
 *      carte, sa saison chez toi, son salaire de la run, ses derniers matchs) ; fermée, on est où on était ;
 *   4. une affiche posée à Ce soir est jouée en affiche ;
 *   5. quitter au menu et rouvrir reprend la run où elle était ;
 *   6. le premier quart finit par son bilan, son marché, et la vue du deuxième ;
 *   7. la run va à son écran de fin, verse ses médailles une fois ; le Club s'ouvre de l'écran de fin et une philosophie
 *      s'y paie une fois (ou dit ce qui manque) ; « Une run neuve » rouvre le départ ; aucune erreur de page.
 *
 *   node scripts/essai_run.mjs http://localhost:8000 [dossier]      (trois minutes ; `GRAINE=…` un autre tirage)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun } from './lib/run_robot.mjs';
import { figer, trouDuSoir, RUN } from '../js/run.js';
import { PRIX_PIECE } from '../js/actes.js';
import { CASES_DU_BANC, poserLaPiece } from '../js/pieces.js';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;

const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
const GRAINE = process.env.GRAINE || 'v30-essai';
/* Un soir ordinaire : « Au match », « Passer à la fin », « Continuer ». Un de plus le premier soir d'un quart et un soir de trou ; un de moins en mouvement réduit. */
const TOUCHERS_MAX = 3, PAS_MAX = 700, BAS = '.rn-bas';
// Le bouton du match : « Simuler » un soir ordinaire, « Au combat » (ton deck) un gros match.
const JOUER = ':is([data-a="jouer"], [data-a="jouer-cartes"])';

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: 'reduce' });
const erreurs = [];
page.on('pageerror', e => erreurs.push(e.message));
// Le hasard de la page, semé : la graine de la run, le loto des coachs.
await page.addInitScript(g => {
  let x = 2166136261;
  for (const c of String(g)) x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0;
  Math.random = () => { x = (x + 0x6D2B79F5) >>> 0; let t = x; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}, GRAINE);
if (DOSSIER) fs.mkdirSync(DOSSIER, { recursive: true });

/* Le doigt sur une page : ce qu'elle garde, un bouton s'il est là et allumé (`ou` : dans le bas, dans le milieu…), le toucher (compté). */
const doigtSur = p => {
  const d = { n: 0 };
  d.run = () => p.evaluate(() => { try { return JSON.parse(localStorage.getItem('cap82_beta') || 'null'); } catch { return null; } });
  d.la = (a, v = null, ou = '') => p.$(`#runModal ${ou} [data-a="${a}"]${v == null ? '' : `[data-v="${v}"]`}:not([disabled])`);
  // Le bouton se cherche au moment du toucher, comme un doigt : ta chance qui s'écrit redessine la scène, et un bouton trouvé juste avant n'y est plus.
  d.toucher = async (a, v = null, attente = 220, ou = '') => { if (!await d.la(a, v, ou)) return false; await p.locator(`#runModal ${ou} [data-a="${a}"]${v == null ? '' : `[data-v="${v}"]`}:not([disabled])`).first().click(); d.n++; await p.waitForTimeout(attente); return true; };
  d.ouvrir = async () => { await p.click('#menuDepart [data-menu="rogue"]'); await p.waitForSelector('#runModal .rn-plan [data-a]', { timeout: 90000 }); };
  // Une sauvegarde posée sur une page neuve, puis le Rogue ouvert.
  d.poser = async R => {
    await p.goto(BASE, { waitUntil: 'networkidle' });
    await p.evaluate(r => { localStorage.clear(); localStorage.setItem('cap82_beta', JSON.stringify(r)); }, R);
    await d.rouvrir();
  };
  d.rouvrir = async () => { await p.reload({ waitUntil: 'networkidle' }); await p.waitForSelector('#menuDepart', { state: 'visible', timeout: 30000 }); await d.ouvrir(); };
  // Un soir ordinaire se simule ; un gros match ouvre ton deck, puis se joue aux cartes.
  d.jouer = async attente => { if (await d.la('jouer', null, BAS)) return d.toucher('jouer', null, attente, BAS); return (await d.toucher('jouer-cartes', null, 300, BAS)) && d.toucher('jouer-plan', null, attente); };
  // « Au match » allumé : ta chance est écrite. S'il ne vient pas, l'erreur dit ce que l'écran montrait.
  d.auMatch = () => p.waitForSelector(`#runModal ${BAS} ${JOUER}:not([disabled])`, { timeout: 30000 }).catch(async e => {
    if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/essai-bloque.png` });
    const R = await d.run(), bas = await p.$$eval(`#runModal ${BAS} button`, l => l.map(x => `${x.dataset.a}${x.disabled ? ' (éteint)' : ''} « ${x.textContent} »`).join(' | ')).catch(() => '');
    throw new Error(`« Au match » ne s'allume pas : phase ${R && R.phase}, match ${R ? R.matchs.length + 1 : '?'}, le bas : ${bas || 'vide'} — ${e.message.split('\n')[0]}`);
  });
  // Le ballottage ouvert : l'offre choisie d'avance, réclamée (compté).
  d.reclamer = async () => { const offre = await p.$('#runModal [data-a="reclamer"][data-v]:not([data-v=""]):not([disabled])'); if (offre) { await offre.click(); d.n++; await p.waitForTimeout(300); return true; } return d.toucher('reclamer', null, 300); };
  /*
   * CE QUI SORT SE RÉVÈLE (js/ouverture.js ; JP, 12 déc. 2026) : la pochette glissée du doigt se déchire, une carte touchée
   * se retourne, « Tout retourner » fait le reste, puis le bas mène où l'on allait. Hors compte : un rituel, pas un soir.
   * Rend null s'il n'y a pas d'ouverture, sinon ce qu'on a vu à chaque geste (et la sauvegarde, qui ne doit pas bouger).
   */
  d.ouverture = async (nom = null) => {
    if (!(await p.$('#runModal .ov'))) return null;
    const garde = JSON.stringify(await d.run()), compte = sel => p.$$eval(`#runModal ${sel}`, l => l.length);
    const r = { scellee: !!(await p.$('#runModal .ov-pochette[data-glisse]')) };
    if (nom && DOSSIER) await p.screenshot({ path: `${DOSSIER}/essai-${nom}-1-scellee.png` });
    if (r.scellee) {
      const b = await (await p.$('#runModal .ov-pochette')).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
      // Un vrai doigt (CDP) : il se pose, glisse de 80 px, se lève.
      const cdp = await p.context().newCDPSession(p);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let k = 1; k <= 6; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + k * 14, y: y - k * 2 }] }); await p.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach();
      await p.waitForTimeout(900);
    }
    r.n = await compte('.ov-carte');
    r.cachees = await compte('button.ov-carte[data-a="ouvrir-retourner"]');
    if (nom && DOSSIER) await p.screenshot({ path: `${DOSSIER}/essai-${nom}-2-dechiree.png` });
    if (r.cachees) { await p.locator('#runModal button.ov-carte[data-a="ouvrir-retourner"]').first().click(); await p.waitForTimeout(800); }
    r.une = await compte('.ov-carte.ov-vue');
    if (nom && DOSSIER) await p.screenshot({ path: `${DOSSIER}/essai-${nom}-3-une.png` });
    if (await d.la('ouvrir-tout', null, BAS)) { await p.locator(`#runModal ${BAS} [data-a="ouvrir-tout"]`).click(); await p.waitForTimeout(1500); }
    r.toutes = await compte('.ov-carte.ov-vue');
    if (nom && DOSSIER) await p.screenshot({ path: `${DOSSIER}/essai-${nom}-4-toutes.png` });
    r.suite = !!(await d.la('ouvrir-suite', null, BAS));
    if (r.suite) { await p.locator(`#runModal ${BAS} [data-a="ouvrir-suite"]`).click(); await p.waitForTimeout(400); }
    r.partie = !(await p.$('#runModal .ov'));
    r.garde = JSON.stringify(await d.run()) === garde;
    return r;
  };
  return d;
};
const D = doigtSur(page), { run, la, toucher } = D;
const meta = () => page.evaluate(() => { try { return JSON.parse(localStorage.getItem('cap82_rogue') || 'null'); } catch { return null; } });
const photo = async nom => { if (DOSSIER) await page.screenshot({ path: `${DOSSIER}/essai-${nom}.png` }); };
/* Le pointage que le résultat montre (son sommaire : le club qui jouait chez lui d'abord), et celui que la run garde. */
const pointageVu = p => p.$$eval('#runModal .som-lignes .som-ligne > span:nth-child(2)', l => l.map(el => el.textContent.trim()).join(' · ')).catch(() => null);
const pointageGarde = R => { const m = R && R.matchs.at(-1); return m ? (m.visiteur ? `${m.ga} · ${m.gf}` : `${m.gf} · ${m.ga}`) : null; };

/* ---------- ce que le doigt fait de chaque scène ---------- */
const vu = { soirs: [], pointages: [], allumes: [], eteints: [], affiches: 0, portes: 0, signes: 0, bilans: 0, marches: 0, quarts: 0, ballottages: 0 };
let soir = null;     // le soir en cours : où ses touchers commencent, ce qui le sort de l'ordinaire
let gestes = null;   // ce que « le soir porte ses gestes » a mesuré, une fois

/*
 * LE SOIR PORTE SES GESTES (V34 ; docs/refonte-v34.md § 9), à Ce soir, un soir ordinaire : l'affiche posée, l'auxiliaire
 * devant le filet ; puis un tour des cinq onglets, l'étal des pochettes ouvert de ses deux portes, une pochette ouverte
 * sans rien signer (si la caisse la paie), quitter au menu et rouvrir. Après chacun, le soir est le même, à la sauvegarde
 * comme à l'écran, et ta chance n'a pas bougé.
 */
async function leSoirPorteSesGestes() {
  const etat = async () => {
    await D.auMatch();
    const R = await run();
    const ecran = await page.evaluate(() => {
      const aux = document.querySelector('#runModal .rn-filet button[data-v="aux"][aria-pressed="true"] b');
      return { affiche: !!document.querySelector('#runModal .rn-geste.rn-on[data-a="affiche"]'),
        aux: !!aux && document.querySelector('#runModal .rn-bas :is([data-a="jouer"], [data-a="jouer-cartes"])').textContent.includes(aux.textContent.split(' · ')[0]),
        chance: document.querySelector('#runModal .rn-chance b')?.textContent || '' };
    });
    return JSON.stringify([R.soir.sorte, R.soir.filet || 'partant', R.soir.chance, ecran]);
  };
  const R0 = await run(), avant = JSON.parse(await etat());
  exiger('Ce soir : les trois comptes du quart et deux gardiens dont un choisi', await page.$eval('#runModal', e =>
    e.querySelectorAll('.rn-proprio > span').length === 3 && e.querySelectorAll('.rn-filet button').length === 2 && e.querySelectorAll('.rn-filet [aria-pressed="true"]').length === 1));
  await toucher('affiche', '1', 500);
  const aux = await toucher('filet', 'aux', 300);
  const pose = await etat(), [sorte, filet, chance, ecran] = JSON.parse(pose);
  const r = { pose: sorte === 'affiche' && ecran.affiche && (!aux || (filet === 'aux' && ecran.aux)), aux, chance: JSON.stringify(chance) === JSON.stringify(avant[2]) && ecran.chance === avant[3].chance && /^\d+%$/.test(ecran.chance) };
  // Un tour des cinq onglets.
  for (const v of ['alignement', 'masse', 'ligue', 'club', 'bureau']) await toucher('onglet', v, 250);
  r.onglets = (await etat()) === pose;
  // À 360 px de large, les points du classement restent dans la boîte, hors de l'estompe de son bord (26 déc. 2026).
  await page.setViewportSize({ width: 360, height: 640 });
  await toucher('onglet', 'ligue', 300);
  r.points = await page.evaluate(() => { const c = [...document.querySelectorAll('#runModal .rn-large .rn-tete > *')].find(x => x.textContent.trim() === 'Pts'); return c ? Math.round(c.closest('.rn-boite').getBoundingClientRect().right - c.getBoundingClientRect().right) : null; });
  await page.setViewportSize({ width: 390, height: 844 });
  await toucher('onglet', 'bureau', 250);
  // L'étal des pochettes, de ses deux portes : tes jetons dans l'en-tête, sa ligne à la Masse.
  const etal = async ou => { const ok = (await toucher('etal', null, 300, ou)) && !!(await la('pochette', 'j:bronze')); await toucher('fermer-etal', null, 250); return ok; };
  r.etals = [await etal('.rn-hud'), (await toucher('onglet', 'masse', 250)) && await etal('.rn-milieu')];
  await toucher('onglet', 'bureau', 250);
  // Une pochette ouverte pour vrai, rien signé : on revient à Ce soir, le soir intact.
  r.pochette = null;
  if (R0.jetons >= RUN.MIXTE['j:bronze'].base && await toucher('etal', null, 300, '.rn-hud') && await toucher('pochette', 'j:bronze', 200)) {
    await page.waitForSelector('#runModal [data-a="rien-signer"]:not([disabled])', { timeout: 60000 });
    await photo('pochette');
    await toucher('rien-signer', null, 400);
    const R1 = await run();
    r.pochette = (await etat()) === pose && R1.phase === 'bureau' && R1.jetons === R0.jetons - RUN.MIXTE['j:bronze'].base;
  }
  // Quitter au menu, rouvrir : la run où elle était, le soir avec.
  const R2 = await run(), garde = R => JSON.stringify([R.phase, R.matchs, R.jetons, R.joueurs.map(j => j.k)]);
  await toucher('pause'); await toucher('menu', null, 500);
  await page.waitForSelector('#menuDepart', { state: 'visible', timeout: 20000 });
  await D.ouvrir();
  r.reprise = (await etat()) === pose && garde(await run()) === garde(R2);
  r.matchs = R2.matchs.length;
  await photo('gestes');
  return r;
}

/* Un pas : la première chose à faire que la scène offre. Rend son nom, ou null si rien ne se touche. */
async function pas({ affiches = true } = {}) {
  if (await D.ouverture()) { if (soir) soir.autre = true; return 'ouverture'; }
  if (await la('prendre-coach')) return (await toucher('prendre-coach', null, 600)) && 'coach';
  if (await la('repecher')) return (await toucher('repecher')) && 'repêchage';
  if (await la('relancer-roulette')) return (await toucher('relancer-roulette')) && 'roulette';
  if (await la('prendre-piece') || await la('piece-passee')) {
    // Banc plein : « Prendre » attend celle qui sort (la première) ; sinon on passe.
    if (!(await la('prendre-piece'))) await toucher('piece-sort');
    if (!(await toucher('prendre-piece'))) await toucher('piece-passee');
    return 'pièce';
  }
  // Le premier soir d'un quart : sa vue s'est ouverte toute seule, « Ce soir » mène au match.
  if (await la('vue', null, BAS)) { vu.quarts++; await photo(`quart-${vu.quarts}`); soir = { debut: D.n, quart: true }; return (await toucher('vue', null, 300, BAS)) && 'quart'; }
  if (await la('reclamer')) { vu.ballottages++; if (soir) { soir.ballottage = true; soir.reclames = (soir.reclames || 0) + 1; } await D.reclamer(); return 'ballottage'; }
  if (await la('continuer')) {
    vu.pointages.push([await pointageVu(page), pointageGarde(await run())]);
    await toucher('continuer', null, 0);
    // Le soir d'après naît : tant que ta chance n'est pas écrite, « Au match » est éteint et le dit.
    const e = await page.evaluate(sel => { const b = document.querySelector(sel); let R = null; try { R = JSON.parse(localStorage.getItem('cap82_beta') || 'null'); } catch { /* illisible : rien à juger */ } return b ? { eteint: b.disabled, mot: b.textContent, ecrite: !!(R && R.soir && R.soir.chance) } : null; }, `#runModal ${BAS} ${JOUER}`);
    if (e && !e.ecrite) vu.eteints.push(e.eteint && /Ta chance se calcule/.test(e.mot));
    await page.waitForTimeout(300);
    if (soir) {
      const suite = !!(await page.$(`#runModal ${BAS} ${JOUER}, #runModal ${BAS} [data-a="vue"]`));
      if (suite && !soir.autre) vu.soirs.push({ n: D.n - soir.debut, sorte: soir.ballottage ? 'trou' : soir.quart ? 'quart' : 'ordinaire', reclames: soir.reclames || 0 });
      soir = null;
    }
    return 'résultat';
  }
  if (await la('passer')) {
    vu.portes++;
    if (await toucher('vers-echange', null, 450)) { if (await toucher('signer', null, 450)) { vu.signes++; return 'signé'; } await toucher('fermer-echange', null, 450); }
    await toucher('passer', null, 300);
    return 'portes';
  }
  if (await la('apres-bilan')) { vu.bilans++; await photo(`bilan-${vu.bilans}`); return (await toucher('apres-bilan', null, 300)) && 'bilan'; }
  if (await la('quitter-marche')) {
    vu.marches++;
    const avant = await run(), piece = avant.marche.pieces[0], sort = avant.banc.length === CASES_DU_BANC ? avant.banc.at(-1) : null;
    await toucher('voir-piece', piece);
    if (sort) {
      if (!await la('piece-sort')) await toucher('banc-marche');
      await toucher('piece-sort', sort);
    }
    const joueur = await page.locator('#runModal [data-a=choix-montee]').first().getAttribute('data-v');
    await toucher('choix-montee', joueur);
    const gratuit = JSON.stringify(await run()) === JSON.stringify(avant);
    const piecePayee = await toucher('acheter-piece'), apres = await run();
    const montee = await toucher('monter-au-marche', joueur), fin = await run();
    exiger('Au marché, essayer la pièce et la montée ne coûte rien, chaque achat se paie à part', gratuit
      && piecePayee === (avant.jetons >= PRIX_PIECE) && apres.marche.piece === piecePayee && apres.jetons === avant.jetons - (piecePayee ? PRIX_PIECE : 0)
      && apres.banc.join() === (piecePayee ? poserLaPiece(avant.banc, piece, sort) : avant.banc).join()
      && montee === (apres.jetons >= RUN.MONTER) && fin.marche.montee === montee && fin.jetons === apres.jetons - (montee ? RUN.MONTER : 0),
    `${avant.jetons} → ${apres.jetons} → ${fin.jetons} jetons`);
    return (await toucher('quitter-marche', null, 400)) && 'marché';
  }
  if (await page.$(`#runModal ${BAS} ${JOUER}:not([disabled])`)) {
    const R = await run(), c = R.soir, ordinaire = c.sorte === 'match' && R.phase === 'bureau';
    vu.allumes.push(!!c.chance);
    if (!soir) soir = { debut: D.n };
    if (!ordinaire) soir.autre = true;
    // Le soir porte ses gestes : une fois, un soir ordinaire passé le huitième match, quand la caisse paie une pochette (au seizième, sans elle).
    if (affiches && !gestes && ordinaire && R.quart.affiches > 0 && R.matchs.length >= 8 && (R.jetons >= RUN.MIXTE['j:bronze'].base || R.matchs.length >= 16) && await page.$('#runModal .rn-filet button[data-v="aux"]:not([disabled])')) { soir.autre = true; gestes = await leSoirPorteSesGestes(); vu.affiches++; return 'gestes'; }
    // Une affiche, le premier soir ordinaire (le début seulement).
    if (affiches && !vu.affiches && ordinaire && await toucher('affiche', '1', 500)) { vu.affiches++; soir.autre = true; await photo('affiche'); }
    // Mouvement réduit : le direct d'un match simulé ne s'ouvre pas, on arrive au résultat — ou au ballottage, un soir de trou.
    // Un gros match, aux cartes, s'ouvre au direct : on passe à la fin, puis au sommaire.
    await D.jouer(300);
    for (const sel of ['.live-fin', '.live-suite']) { const b = page.locator(`#liveModal ${sel}`); if (await b.isVisible().catch(() => false)) { await b.click(); D.n++; await page.waitForTimeout(500); } }
    return 'match';
  }
  if (await la('match-de-serie')) { soir = null; return (await toucher('match-de-serie', null, 300)) && 'séries'; }
  return null;
}

/* ---------- le début : d'une page vide à la vue du deuxième quart ---------- */
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.evaluate(() => { try { localStorage.clear(); } catch { /* rien à vider */ } });
await page.reload({ waitUntil: 'networkidle' });
await page.waitForSelector('#menuDepart', { state: 'visible', timeout: 30000 });
await D.ouvrir();
await photo('depart');
const auDepart = await page.$eval('#runModal', x => x.textContent);
exiger('la première run : « Le départ » dit qui fournit tes joueurs, sans parler d\'un cartable encore vide', /te fournit jusqu'à dix-sept joueurs/.test(auDepart) && !/cartable/.test(auDepart));
let relancesMortes = 0, tours = 0;
let apresRepechage = null;
async function comparerAuTour() {
  const avant = JSON.stringify(await run()), cartes = page.locator('#runModal [data-a="voir-joueur"]');
  const retenu = () => page.locator('#runModal [data-a="repecher"]').getAttribute('data-v');
  const premier = await retenu();
  await cartes.nth(1).click();
  await toucher('comparer');
  const noms = page.locator('#runModal [data-a="face-au-choix"]'), visAVis = page.locator('#runModal .rn-comparaison [data-a="voir-joueur"]:not([data-ici])');
  // Ce que dit la comparaison de celui qui n'est pas retenu, et si ce que les deux partagent tient sur une ligne. Le tirage choisit
  // les joueurs : on lit chacun, puis on en compare deux du même groupe au même effet sur le banc.
  const lire = () => page.$eval('#runModal .rn-comparaison', x => {
    const lignes = [...x.querySelectorAll('.rn-paire.rn-t > *')], k = [...x.querySelectorAll('[data-a="voir-joueur"]')].findIndex(e => !e.hasAttribute('data-ici'));
    const [groupe, banc] = ['Après ton choix', 'Ton banc et tes lignes'].map(mot => { const n = lignes.findIndex(e => e.textContent === mot) + 1, une = lignes[n].className === 'rn-commun'; return { une, dit: lignes[une ? n : n + k].textContent }; });
    return { groupe, banc };
  });
  const comparerA = async v => { for (let i = 0; i < 10 && !(await page.$(`#runModal [data-a="face-au-choix"][data-v="${v}"]`)); i++) await toucher('autres-noms'); await toucher('face-au-choix', v); };
  const lus = new Map();
  for (let i = 0; i < 10; i++) {
    const deLaPage = await noms.evaluateAll(l => l.map(x => x.dataset.v));
    if (deLaPage.every(v => lus.has(v))) break;
    for (const v of deLaPage) if (!lus.has(v)) { await toucher('face-au-choix', v); const { groupe, banc } = await lire(); lus.set(v, `${groupe.dit} · ${banc.dit}`); }
    if (await page.$('#runModal [data-a="autres-noms"]')) await toucher('autres-noms');
  }
  const pareils = [...lus].flatMap(([a, x], i) => [...lus].slice(i + 1).filter(([, y]) => x === y).map(([b]) => [a, b]))[0] || [];
  if (pareils.length) { await comparerA(pareils[0]); await visAVis.click(); await comparerA(pareils[1]); }
  const fixe = await retenu(), commun = pareils.length ? await lire() : null;
  exiger('deux joueurs du même groupe au même effet sur le banc : une seule ligne pour chacun', !!commun && commun.groupe.une && commun.banc.une, commun ? `${commun.groupe.dit} · ${commun.banc.dit}` : `aucune paire pareille sur ${lus.size} joueurs`);
  await photo('comparer');
  await toucher('autres-noms');
  const autre = await noms.first().getAttribute('data-v');
  await noms.first().click();
  exiger('feuilleter et remplacer le vis-à-vis garde le joueur retenu', fixe === await retenu() && autre === await visAVis.getAttribute('data-v'));
  await visAVis.click();
  await page.keyboard.press('Escape');
  await toucher('mon-effectif');
  await toucher('fermer-tour');
  exiger('retour sur la bonne page sans signer', autre === await retenu() && autre === await page.locator('#runModal .rn-grille [aria-pressed=true]').getAttribute('data-v') && JSON.stringify(await run()) === avant);
  // Reprendre le parcours de référence avec le premier joueur.
  for (let i = 0; i < 10 && !(await la('voir-joueur', premier)); i++) await toucher('page-porte');
  await toucher('voir-joueur', premier);
}
for (let k = 0; k < PAS_MAX; k++) {
  if (!tours && GRAINE === 'v30-essai' && await la('repecher')) await comparerAuTour();
  if (vu.quarts === 1 && await la('vue', null, BAS)) break;
  if (!apresRepechage && await page.$('#runModal [data-a="repecher"]')) { tours++; if (await page.$('#runModal [data-a="relancer-roulette"]') && !(await la('relancer-roulette'))) relancesMortes++; }
  const quoi = await pas();
  if (!quoi) { await page.waitForTimeout(300); continue; }
  if (quoi === 'quart' && vu.quarts === 1) { const R = await run(); apresRepechage = { joueurs: R.joueurs.length, phase: R.phase, banc: R.banc.length, lu: R.quart.lu, soir: !!R.soir && !!(await page.$(`#runModal ${BAS} ${JOUER}`)) }; await photo('ce-soir'); }
}
exiger('… et au repêchage, « Relancer » ne se montre pas quand il n\'en reste aucune', tours >= 5 && relancesMortes === 0, `${tours} tours`);
const debut = await run();
const deuxieme = !!(await la('vue', null, BAS));
const ordinaires = vu.soirs.filter(s => s.sorte === 'ordinaire').map(s => s.n), autres = vu.soirs.filter(s => s.sorte !== 'ordinaire');
exiger('le repêchage donne vingt-trois joueurs, trois pièces, et ouvre la vue du quart ; « Ce soir » la lit et mène au match', !!apresRepechage && apresRepechage.joueurs === 23 && apresRepechage.banc === 3 && apresRepechage.phase === 'bureau' && apresRepechage.lu === true && apresRepechage.soir, JSON.stringify(apresRepechage));
exiger(`mouvement réduit, un soir ordinaire tient en ${TOUCHERS_MAX - 1} touchers (« Au match », « Continuer ») ; ${TOUCHERS_MAX} le premier soir d'un quart et un soir de trou, un de plus par trou de plus`, ordinaires.length >= 5 && Math.max(...ordinaires) <= TOUCHERS_MAX - 1 && autres.every(s => s.n <= TOUCHERS_MAX + Math.max(0, s.reclames - 1)),   // un toucher de plus par trou de plus (JP, 20 déc. 2026 : « Un toucher par trou »)
  `${ordinaires.length} soirs ordinaires, de ${Math.min(...ordinaires)} à ${Math.max(...ordinaires)} touchers${autres.length ? ` ; ${autres.map(s => `${s.sorte} ${s.n}${s.reclames > 1 ? ` (${s.reclames} trous)` : ''}`).join(', ')}` : ''}`);
exiger('« Au match » naît éteint et le dit (« Ta chance se calcule… ») ; allumé, ta chance est dans la sauvegarde', vu.eteints.length >= 5 && vu.eteints.every(Boolean) && vu.allumes.length >= 15 && vu.allumes.every(Boolean), `${vu.eteints.filter(Boolean).length} fois éteint sur ${vu.eteints.length} soirs pris sans chance ; ${vu.allumes.filter(Boolean).length} fois écrite sur ${vu.allumes.length} « Au match » allumés`);
exiger('une affiche posée à Ce soir est jouée en affiche', vu.affiches >= 2 && debut.matchs.filter(m => m.sorte === 'affiche').length === vu.affiches, `${vu.affiches} posées, ${debut.matchs.filter(m => m.sorte === 'affiche').length} jouées`);
exiger('le soir porte ses gestes : l\'affiche posée et l\'auxiliaire tiennent, à la sauvegarde comme à l\'écran', !!gestes && gestes.pose && gestes.aux, gestes ? `au match ${gestes.matchs}${gestes.aux ? '' : ' ; l\'auxiliaire ne se touchait pas'}` : 'jamais essayé');
exiger('… après un tour des cinq onglets, le soir est le même', !!gestes && gestes.onglets);
exiger('… à 360 px de large, la colonne des points du classement se lit sans glisser', !!gestes && gestes.points >= 12, gestes ? `à ${gestes.points} px du bord` : '');
exiger('… l\'étal des pochettes s\'ouvre de tes jetons et de la Masse', !!gestes && gestes.etals.length === 2 && gestes.etals.every(Boolean), gestes ? gestes.etals.map(x => (x ? 'oui' : 'non')).join(' ') : '');
exiger('… une pochette ouverte, rien signé : de retour à Ce soir, le soir est le même, la pochette payée', !!gestes && gestes.pochette === true, gestes && gestes.pochette == null ? 'pas essayé : la caisse ne la payait pas' : '');
exiger('… ta chance n\'a pas bougé : ni l\'affiche ni le gardien ne la recomptent', !!gestes && gestes.chance);
exiger('quitter au menu et rouvrir reprend la run où elle était, le soir avec ses gestes', !!gestes && gestes.reprise, gestes ? `au match ${gestes.matchs}` : 'jamais essayé');
exiger('le premier quart finit par son bilan, son marché, et la vue du deuxième, qui s\'ouvre toute seule', vu.bilans === 1 && vu.marches === 1 && deuxieme && debut.quart.n === 1 && !debut.quart.lu && debut.matchs.length === 21, `${debut.matchs.length} matchs, quart ${debut.quart.n + 1}${debut.quart.lu ? ', déjà lu' : ''}`);
informer('le début', `${D.n} touchers ; ${vu.portes} fois trois portes, ${vu.signes} joueurs signés, ${vu.ballottages} ballottage(s)`);

/* ---------- deux sauvegardes de robot : devant un trou un soir ordinaire, et au 80e match ---------- */
let tardive = null, troue = null;
const ASSEZ = {};
for (let g = 1; g <= 6 && !(tardive && troue); g++) {
  try {
    await jouerLaRun('malin', g, { beta: true, espion: (m, S) => {
      if (m !== 'bureau') return;
      const R = S.R, copie = () => JSON.parse(JSON.stringify(figer(S)));
      if (!troue && !R.series && R.soir && R.soir.sorte === 'match' && trouDuSoir(S)) troue = copie();
      if (!tardive && R.matchs.length === 80 && R.coeurs > 0) tardive = copie();
      if (tardive && troue) throw ASSEZ;
    } });
  } catch (e) { if (e !== ASSEZ) throw e; }
}

/* ---------- la fin : de la sauvegarde au 80e match à l'écran de fin ---------- */
exiger('une saison de robot arrive au 80e match', !!tardive, tardive ? `graine ${tardive.graine}` : 'aucune en six graines');
if (tardive) {
  await toucher('pause'); await toucher('menu', null, 500);
  await page.evaluate(r => { localStorage.setItem('cap82_beta', JSON.stringify(r)); }, tardive);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('#menuDepart', { state: 'visible', timeout: 30000 });
  const avant = ((await meta()) || {}).ecussons || 0;
  await D.ouvrir();
  soir = null;
  let fini = false;
  for (let k = 0; k < PAS_MAX && !fini; k++) {
    if (await la('run-neuve')) { fini = true; break; }
    if (!(await pas({ affiches: false }))) await page.waitForTimeout(300);
  }
  await photo('fin');
  const R = await run(), m1 = await meta();
  exiger('la run va à son écran de fin', fini && !!R && !!R.fin, R && R.fin ? `${R.fin.cause}, ${R.fin.matchs} matchs, ${R.fin.rang}e` : 'pas finie');
  if (R && R.fin) {
    exiger('la fin verse ses médailles, une fois', ((m1 || {}).ecussons || 0) === avant + R.fin.medailles, `${avant} + ${R.fin.medailles} = ${(m1 || {}).ecussons}`);
    // Le Club, de l'écran de fin : une philosophie s'y paie une fois, ou le bouton dit ce qui manque.
    await toucher('club', null, 500);
    exiger('le Club s\'ouvre sur le contrôle : ses améliorations, ses cases', (await page.$$('#runModal [data-a="voir-atout"]')).length >= 4);
    await toucher('page', 'variete', 300);
    const bouton = await page.$('#runModal [data-a="ouvrir-voie"]'), mot = bouton ? (await bouton.textContent()).trim() : '';
    const peut = !!(await la('ouvrir-voie'));
    if (peut) { await toucher('ouvrir-voie', null, 400); await toucher('ouvrir-voie', null, 300); }
    const m2 = await meta();
    exiger('le Club s\'ouvre de l\'écran de fin ; une philosophie s\'y paie une fois, ou le bouton dit ce qui manque', !!bouton && (peut ? (m2.voies || []).length === 1 && m2.ecussons === m1.ecussons - 40 : /Il te manque \d+/.test(mot)), peut ? `${m1.ecussons} → ${m2.ecussons} médailles` : mot);
    await toucher('fermer-club', null, 300);
    exiger('le Club se ferme sur l\'écran de fin, et ne verse rien de plus', !!(await la('run-neuve')) && (await meta()).ecussons === m2.ecussons);
    await toucher('run-neuve', null, 800);
    await page.waitForSelector('#runModal [data-a="prendre-coach"]', { timeout: 30000 }).catch(() => {});
    exiger('« Une run neuve » rouvre le départ, la run gardée effacée', !!(await la('prendre-coach')) && (await run()) === null);
  }
}

/* ---------- le direct : le deuxième quart, mouvement permis — les touchers comptés pour vrai ---------- */
{
  const p2 = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  p2.on('pageerror', e => erreurs.push(e.message));
  const d2 = doigtSur(p2), lu = d2.run;
  const clic = async (sel, attente = 300) => { await p2.click(sel); await p2.waitForTimeout(attente); };
  let ouvertureVue = null;   // la première ouverture rencontrée au direct (des portes, une pièce, le marché), jugée plus bas
  const fiche = { visible: () => p2.$eval('#hockeyCardModal', el => getComputedStyle(el).display !== 'none' && document.elementFromPoint(195, 300) && el.contains(document.elementFromPoint(195, 300))), fermer: () => clic('#closeHockeyCardBtn', 300) };
  const directVisible = () => p2.$eval('#liveModal', el => getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 0).catch(() => false);
  /*
   * UN SOIR AU DIRECT, du premier toucher à Ce soir revenu. Chaque toucher est compté : la vue du quart s'il y en a une, ce
   * que `prepare` touche, « Au match », le ballottage s'il s'ouvre, « Passer à la fin », « Continuer » au direct si le match
   * va au bout (un gros match), « Continuer » au résultat. `auDirect`, `auBout`, `auResultat` regardent sans rien compter ;
   * `double` : le dernier « Continuer » touché deux fois de suite, au même endroit.
   */
  async function soirAuDirect({ prepare = null, auDirect = null, auBout = null, auResultat = null, double = false } = {}) {
    const t0 = d2.n, r = { quart: await d2.toucher('vue', null, 300, BAS), reclames: 0 };
    await d2.auMatch();
    if (prepare) await prepare();
    const R = await lu();
    Object.assign(r, { n0: R.matchs.length, petit: await p2.$eval(`#runModal ${BAS} ${JOUER} small`, el => el.textContent).catch(() => '') });
    await d2.jouer(200);
    while (r.reclames < 3 && await d2.la('reclamer')) { await d2.reclamer(); r.reclames++; }
    await p2.waitForSelector('#liveModal .live-fin', { state: 'visible', timeout: 20000 });
    r.sorte = (await lu()).matchs.at(-1).sorte;
    if (auDirect) r.direct = await auDirect();
    await p2.click('#liveModal .live-fin'); d2.n++;
    const el = await p2.waitForSelector('#liveModal .live-suite, #runModal [data-a="continuer"]:not([disabled])', { state: 'visible', timeout: 30000 });
    r.auBout = await el.evaluate(x => x.classList.contains('live-suite'));
    if (r.auBout) {
      await p2.waitForTimeout(400);
      if (auBout) r.bout = await auBout();
      await p2.click('#liveModal .live-suite'); d2.n++;
      await p2.waitForSelector('#runModal [data-a="continuer"]:not([disabled])', { state: 'visible', timeout: 20000 });
    }
    await p2.waitForTimeout(300);
    r.ferme = !(await directVisible());
    if (auResultat) r.resultat = await auResultat();
    if (double) {
      // Deux touchers rapprochés au même endroit : les onglets du bureau remplacent le bas du résultat.
      const b = await (await d2.la('continuer')).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
      await p2.touchscreen.tap(x, y); d2.n++;
      await p2.waitForTimeout(120);
      await p2.touchscreen.tap(x, y);
      await p2.waitForTimeout(1500);
      const R2 = await lu();
      r.double = { matchs: R2.matchs.length - r.n0, phase: R2.phase, direct: await directVisible(), ou: await p2.$eval('#runModal .rn-onglets .rn-on', el => el.dataset.v).catch(() => '') };
      if (!(await p2.$(`#runModal ${BAS} ${JOUER}`))) await clic('#runModal .rn-onglets [data-a="onglet"][data-v="bureau"]', 300);
    } else await d2.toucher('continuer', null, 400);
    r.n = d2.n - t0;
    // Ce que le match ouvre (une pièce, des portes) se règle sans rien prendre : hors compte.
    for (let k = 0; k < 6 && !(await p2.$(`#runModal ${BAS} ${JOUER}, #runModal ${BAS} [data-a="vue"]`)); k++) {
      const o = await d2.ouverture(ouvertureVue ? null : 'ouverture');
      if (o) { if (!ouvertureVue) ouvertureVue = o; continue; }
      const b = await p2.$('#runModal [data-a="piece-passee"]:not([disabled]), #runModal [data-a="passer"]:not([disabled])');
      if (b) { await b.click(); r.suite = true; }
      await p2.waitForTimeout(400);
    }
    return r;
  }
  await d2.poser(debut);
  // Le premier soir du deuxième quart : sa vue, puis le direct qui couvre la scène, son horloge qui tourne ; le résultat et ses trois vues.
  const A = await soirAuDirect({
    auDirect: async () => {
      const couvre = await p2.evaluate(() => { const m = document.getElementById('liveModal'); let n = 0; for (let x = 20; x < 390; x += 70) for (let y = 20; y < 844; y += 80) { const el = document.elementFromPoint(x, y); if (!el || !m.contains(el)) n++; } return n === 0 && document.scrollingElement.scrollWidth <= 391; });
      const mise = await p2.evaluate(() => { const l = document.getElementById('liveModal'), r = x => x.getBoundingClientRect(), b = [...l.querySelectorAll('.live-controls button')].map(r), duels = [...l.querySelectorAll('.duels-du-soir .ds-duel')], bas = r(l.querySelector('.live-feed'));
        return { duels: duels.length, visages: l.querySelectorAll('.duels-du-soir .ds-visage').length, vus: duels.filter(d => r(d).bottom <= bas.bottom).length, rangee: b.length > 5 && b.every(x => Math.abs((x.top + x.bottom) / 2 - (b[0].top + b[0].bottom) / 2) < 4) && b.every(x => x.left >= 0 && x.right <= innerWidth) }; });
      const tireur = await p2.waitForSelector('#liveModal .gl-tireur:not([hidden])', { state: 'visible', timeout: 15000 }).then(() => true).catch(() => false);
      const h0 = await p2.textContent('#liveModal .pt-temps');
      await p2.waitForTimeout(1600);
      const h1 = await p2.textContent('#liveModal .pt-temps');
      if (DOSSIER) await p2.screenshot({ path: `${DOSSIER}/essai-direct.png` });
      return { couvre, h0, h1, mise, tireur };
    },
    auResultat: async () => {
      const auResultat = await pointageVu(p2), garde = pointageGarde(await lu()), vues = [];
      for (const v of ['chiffres', 'feuille', 'sommaire']) {
        await clic(`#runModal [data-a="seg-r"][data-v="${v}"]`, 250);
        const boite = v === 'sommaire' ? 'buts' : v;
        const lisible = await p2.$eval('#runModal .rn-resultat', (el, nom) => {
          const b = el.querySelector(`[data-defile="${nom}"]`);
          return b && el.querySelectorAll('.som-racine').length === 1 && el.scrollWidth <= el.clientWidth + 1 &&
            (nom === 'feuille' ? b.querySelectorAll('.som-feuille-table').length === 2 : b.scrollWidth <= b.clientWidth + 1);
        }, boite);
        vues.push(lisible && await pointageVu(p2) === garde);
      }
      if (DOSSIER) await p2.screenshot({ path: `${DOSSIER}/essai-sommaire.png` });
      // Un nom du sommaire ouvre sa fiche, par-dessus la scène.
      await clic('#runModal .som-racine [data-a="fiche"]', 600);
      const ficheAuSommaire = await fiche.visible();
      await fiche.fermer();
      return { auResultat, garde, vues, ficheAuSommaire, fermee: !(await fiche.visible()) };
    },
  });
  exiger('« Au match » ouvre le direct par-dessus la scène, et son horloge tourne', A.direct.couvre && A.direct.h0 !== A.direct.h1, `${A.direct.h0} → ${A.direct.h1}`);
  exiger('au coup d\'envoi, trois duels à surveiller, un visage par joueur, au-dessus des commandes', A.direct.mise.duels === 3 && A.direct.mise.visages === 6 && A.direct.mise.vus === 3, JSON.stringify(A.direct.mise));
  exiger('au téléphone, la vitesse, la pause et la fin tiennent sur une rangée', A.direct.mise.rangee);
  exiger('un tir montre le visage de son tireur sur la glace', A.direct.tireur);
  exiger('le résultat dit le pointage que la run garde', !!A.resultat.garde && A.resultat.auResultat === A.resultat.garde, `le résultat ${A.resultat.auResultat}, la run ${A.resultat.garde}`);
  exiger('Chiffres, Feuille et Match gardent le pointage, seule la feuille peut glisser de côté', A.resultat.vues.length === 3 && A.resultat.vues.every(Boolean), A.resultat.vues.map(x => (x ? 'oui' : 'non')).join(' '));
  if (A.quart && !A.auBout && !A.reclames) exiger(`le premier soir d'un quart tient en ${TOUCHERS_MAX + 1} touchers, comptés au direct : sa vue, « Au match », « Passer à la fin », « Continuer »`, A.n === TOUCHERS_MAX + 1 && A.ferme, `${A.n} touchers`);
  else informer('le premier soir d\'un quart', `pas compté : ${A.quart ? '' : 'sa vue ne s\'est pas ouverte ; '}${A.auBout ? 'un gros match ; ' : ''}${A.reclames ? 'un trou' : ''}`);
  exiger('la vue du deuxième quart s\'ouvre toute seule, une fois', A.quart && (await lu()).quart.lu === true && !(await p2.$(`#runModal ${BAS} [data-a="vue"]`)));
  // Des soirs ordinaires, jusqu'à en compter deux : trois touchers chacun ; au premier, « Continuer » touché deux fois de suite.
  const comptes = [];
  let double = null;
  for (let k = 0; k < 6 && comptes.length < 2; k++) {
    await d2.auMatch();
    const sorte = (await lu()).soir.sorte;
    const r = await soirAuDirect({ double: sorte === 'match' && !double });
    if (r.double) double = r.double;
    if (sorte === 'match' && !r.reclames && !r.auBout) comptes.push(r);
  }
  exiger(`un soir ordinaire tient en ${TOUCHERS_MAX} touchers, comptés au direct : « Au match », « Passer à la fin » (qui mène droit au résultat), « Continuer »`, comptes.length === 2 && comptes.every(r => r.n === TOUCHERS_MAX && r.ferme), comptes.map(r => `${r.n} touchers`).join(', ') || 'aucun soir ordinaire en six soirs');
  exiger('deux touchers sur « Continuer » laissent Ce soir ouvert sans lancer le match suivant', !!double && double.matchs === 1 && double.phase === 'bureau' && double.ou === 'bureau' && !double.direct, double ? `${double.matchs} match joué, phase ${double.phase}${double.direct ? ', le direct ouvert' : ''} ; le second toucher : ${double.ou}` : 'jamais essayé');
  // Un gros match (une affiche posée, ou l'enjeu mis à l'élite, ou le rival) : il va au bout ; le direct, le résultat et la run disent le même pointage.
  let G = null;
  for (let k = 0; k < 6 && !G; k++) {
    const r = await soirAuDirect({
      prepare: async () => { if (!(await d2.toucher('affiche', '1', 500))) await d2.toucher('enjeu', '1', 500); },
      auBout: async () => {
        // La fin dit d'abord qui gagne, au-dessus des onglets (js/pointage.js).
        const denouement = await p2.$eval('#liveModal .live-titre', t => { const r = t.getBoundingClientRect(); return /gagne/.test(t.innerText) && r.top >= 0 && r.bottom < innerHeight / 2; });
        // Un nom des étoiles ou du fil ouvre sa fiche, par-dessus le direct ; fermée, le direct est encore là.
        // (Un nom qui passe à la ligne a son centre sur son voisin : on touche le bouton lui-même, pas son centre.)
        await p2.locator('#liveModal [data-a="fiche"]:visible').first().dispatchEvent('click'); await p2.waitForTimeout(600);
        const ficheAuDirect = await fiche.visible() && !!(await p2.textContent('#ficheTitre')).trim();
        await fiche.fermer();
        const directEncoreLa = !(await fiche.visible()) && !!(await p2.$('#liveModal .live-suite'));
        return { denouement, ficheAuDirect, directEncoreLa, auDirect: (await p2.$$eval('#liveModal .pt-buts > b', l => l.map(el => el.textContent.trim()))).join(' · ') };
      },
      auResultat: async () => ({ auResultat: await pointageVu(p2), garde: pointageGarde(await lu()) }),
    });
    if (r.auBout) G = r;
  }
  exiger('un gros match va au bout au direct ; le direct, le résultat et la run disent le même pointage', !!G && !!G.resultat.garde && G.bout.auDirect === G.resultat.garde && G.resultat.auResultat === G.resultat.garde, G ? `${G.sorte} : le direct ${G.bout.auDirect}, le résultat ${G.resultat.auResultat}, la run ${G.resultat.garde}` : 'aucun gros match en six soirs');
  exiger('à la fin d\'un gros match, le fil s\'ouvre sur le dénouement', !!G && G.bout.denouement);
  exiger('un nom du direct et un nom du sommaire ouvrent la fiche du joueur, par-dessus ; fermée, on est où on était', !!G && G.bout.ficheAuDirect && G.bout.directEncoreLa && A.resultat.ficheAuSommaire && A.resultat.fermee, `au direct ${G && G.bout.ficheAuDirect ? 'oui' : 'non'}, le direct encore là ${G && G.bout.directEncoreLa ? 'oui' : 'non'}, au sommaire ${A.resultat.ficheAuSommaire ? 'oui' : 'non'}`);
  // Ce qui sort se révèle : la pochette glissée se déchire, une carte touchée se retourne, « Tout retourner » fait le reste, puis on continue ; la run gardée ne bouge pas.
  if (ouvertureVue) {
    const o = ouvertureVue;
    exiger('ce qui sort se révèle : glissée, la pochette se déchire, les cartes face cachée ; une touchée se retourne ; « Tout retourner » fait le reste ; puis on continue, la run gardée intacte',
      o.scellee && o.n >= 1 && o.cachees === o.n && o.une === 1 && o.toutes === o.n && o.suite && o.partie && o.garde, JSON.stringify(o));
  } else informer('l\'ouverture', 'aucun gros match gagné au direct : pas jugée ici (check_scene la montre)');
  // À Ce soir : une ligne de Mon club ouvre la fiche de ton joueur — sa saison chez toi, ses derniers matchs.
  await d2.auMatch();
  if (await p2.$('#runModal [data-a="onglet"][data-v="club"]')) {
    await clic('#runModal [data-a="onglet"][data-v="club"]', 300);
    const nom = (await p2.textContent('#runModal .rn-boite [data-a="fiche"] > span')).trim();
    await clic('#runModal .rn-boite [data-a="fiche"]', 600);
    if (DOSSIER) await p2.screenshot({ path: `${DOSSIER}/essai-fiche.png` });
    const fi = await p2.evaluate(() => ({ titre: document.getElementById('ficheTitre').textContent, corps: document.getElementById('hockeyCardBody').textContent, matchs: document.querySelectorAll('#hockeyCardBody .jr-table tbody tr').length, carte: !!document.querySelector('#hockeyCardBody .fiche-carte') }));
    exiger('une ligne de Mon club ouvre la fiche de ton joueur : sa carte, sa saison chez toi, ses derniers matchs', await fiche.visible() && fi.carte && nom.includes(fi.titre.trim().split(' ').at(-1)) && /Sa saison chez toi/i.test(fi.corps) && /Son salaire dans ta run · \d{4}-\d\d : /i.test(fi.corps) && fi.matchs >= 1, `${fi.titre} : ${fi.matchs} matchs`);
    await fiche.fermer();
    // « Matchs » : le match qu'on vient de jouer se rouvre de sa feuille de match gardée (JP, 25 nov. 2026 : *la feuille de
    // match, partout*), au pointage que la run garde, puis « Retour » ramène à la liste.
    await clic('#runModal [data-a="seg-c"][data-v="matchs"]', 300);
    await clic('#runModal .rn-boite [data-a="match-vu"]', 500);
    const rouvert = await pointageVu(p2), vuesDuMatch = await p2.$$eval('#runModal [data-a="seg-m"]', l => l.length);
    await clic('#runModal [data-a="seg-m"][data-v="feuille"]', 300);
    const patineurs = await p2.$$eval('#runModal .som-feuille-table', l => l.map(t => t.querySelectorAll('tbody tr').length)), surFeuille = await pointageVu(p2);
    // D'un seul match : les minutes et les secondes, un +/− entier ; et aucun point de carrousel quand il n'y a qu'un carton.
    const cellules = await p2.$$eval('#runModal .som-feuille-table', l => l.flatMap(t => { const pm = [...t.querySelectorAll('th')].findIndex(x => x.textContent === '+/−'); return [...t.querySelectorAll('tbody tr')].map(r => [r.children[1].textContent, pm < 0 ? '0' : r.children[pm].textContent]); }));
    await clic('#runModal [data-a="seg-m"][data-v="chiffres"]', 300);
    const seuls = await p2.$$eval('#runModal .ent-points', l => l.filter(x => x.children.length < 2).length), surChiffres = await pointageVu(p2);
    exiger('la feuille d\'un match : le temps de glace en minutes et secondes, un +/− entier ; aucun point de carrousel isolé', cellules.length >= 30 && cellules.every(([tg, pm]) => /^(\d+:\d\d|—)$/.test(tg) && /^(0|[+−]\d+)$/.test(pm)) && !seuls, cellules.slice(0, 2).map(x => x.join(' ')).join(' · '));
    await clic('#runModal [data-a="fermer-match-vu"]', 300);
    exiger('un match passé se rouvre de « Matchs » : le pointage que la run garde, ses trois vues, la feuille des deux clubs ; « Retour » ramène à la liste', rouvert === pointageGarde(await lu()) && surFeuille === rouvert && surChiffres === rouvert && vuesDuMatch === 3 && patineurs.length === 2 && patineurs.every(n => n >= 15) && !!(await p2.$('#runModal .rn-boite [data-a="match-vu"]')), `${rouvert} ; ${patineurs.join(' et ')} patineurs`);
    await clic('#runModal [data-a="onglet"][data-v="bureau"]', 300);
  }
  // Quitter la page pendant le direct. Le match est compté ; rouvrir reprend à son résultat, le sommaire avec.
  {
    await d2.auMatch();
    const n0 = (await lu()).matchs.length;
    await d2.jouer(200);
    while (await d2.la('reclamer')) await d2.reclamer();
    await p2.waitForSelector('#liveModal .live-fin', { state: 'visible', timeout: 20000 });
    await d2.rouvrir();
    const R2 = await lu();
    exiger('quitter pendant le direct reprend au résultat du match, son sommaire avec', R2.matchs.length === n0 + 1 && R2.phase === 'resultat' && (await pointageVu(p2)) === pointageGarde(R2) && !(await directVisible()), `match ${R2.matchs.length}, phase ${R2.phase}`);
  }
  const gardee = await lu();
  /*
   * UN SOIR DE TROU (V34 ; JP, 7 déc. 2026 : *une ligne rouge, et « Au match » redemande*), d'une sauvegarde de robot devant
   * un trou, un soir ordinaire : la ligne rouge est aux nouvelles, « Au match » dit « D'abord le ballottage » et l'ouvre, la
   * réponse lance le match. Quatre touchers (un de plus par trou de plus).
   */
  exiger('une saison de robot arrive devant un trou, un soir ordinaire', !!troue, troue ? `graine ${troue.graine}, match ${troue.matchs.length + 1}` : 'aucune en six graines');
  if (troue) {
    await d2.poser(troue);
    await d2.auMatch();
    const rouge = !!(await p2.$('#runModal .rn-nouv.rn-n-trou[data-a="ballottage"]'));
    if (DOSSIER) await p2.screenshot({ path: `${DOSSIER}/essai-trou.png` });
    const T = await soirAuDirect();
    exiger(`un soir de trou tient en ${TOUCHERS_MAX + 1} touchers : « Au match » ouvre le ballottage (il le dit), la réponse lance le match`, rouge && /D'abord le ballottage/.test(T.petit) && T.reclames >= 1 && T.n === TOUCHERS_MAX + T.reclames && (await lu()).matchs.length === T.n0 + 1, `${T.n} touchers, ${T.reclames} réclamation(s) ; la ligne rouge ${rouge ? 'oui' : 'non'} ; « ${T.petit} »`);
  }
  await p2.close();
  /*
   * À L'ORDINATEUR, AU CLAVIER (V31, docs/refonte-v31.md § 3.6 ; JP, 25 nov. 2026 : *tout le Rogue en fluide*). La même run,
   * à 1440 × 900, mouvement réduit : le focus ne tombe pas d'un rendu à l'autre, il
   * revient au bouton qui avance — un soir ordinaire se joue en « Entrée » seulement ; l'en-tête ne bouge pas de Ce soir à
   * Ce soir ; Échap ferme d'abord ce qui est ouvert par-dessus (la page d'un club, la pause), et sous la pause la scène ne
   * se touche pas.
   */
  if (gardee) {
    const p3 = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    p3.on('pageerror', e => erreurs.push(e.message));
    await doigtSur(p3).poser(gardee);
    const etat = () => p3.evaluate(sel => { const R = JSON.parse(localStorage.getItem('cap82_beta') || 'null'), f = document.activeElement, c = document.querySelector('#runModal .rn-hud .rn-coeurs'), e = document.querySelector('#runModal .rn-hud > :first-child');
      return { phase: R && R.phase, matchs: R ? R.matchs.length : 0, tenu: f && f.dataset ? f.dataset.a || '' : '', ceSoir: !!document.querySelector(sel), hud: c && e ? [Math.round(c.getBoundingClientRect().left), Math.round(c.getBoundingClientRect().top), Math.round(e.getBoundingClientRect().left)].join() : '' }; }, `#runModal ${BAS} ${JOUER}:not([disabled])`);
    // « Entrée » ; devant une pièce gagnée ou des portes, le focus est sur un choix (jamais sur « Passer ») : on y passe à la souris.
    // Après elle, on laisse le soir d'après naître : « Au match » s'allume quand ta chance est écrite, et reprend le focus.
    const pose = async () => { await p3.waitForTimeout(300); await p3.waitForFunction(sel => !document.querySelector(sel), `#runModal ${BAS} ${JOUER}[disabled]`, { timeout: 10000 }).catch(() => {}); await p3.waitForTimeout(150); };
    const renoncer = async () => { const b = await p3.$('#runModal [data-a="piece-passee"]:not([disabled]), #runModal [data-a="passer"]:not([disabled])'); if (b) { await b.click(); await pose(); } return !!b; };
    const entree = async () => { if (await renoncer()) return false; const deck = (await etat()).tenu === 'jouer-plan'; await p3.keyboard.press('Enter'); if (deck) await p3.waitForSelector('#liveModal', { state: 'visible', timeout: 20000 }); await pose();
      // Aux cartes, le match s'ouvre au direct : au clavier aussi, « La fin », puis la suite.
      const direct = p3.locator('#liveModal .live-fin, #liveModal .live-suite');
      for (let i = 0; i < 20 && await p3.locator('#liveModal').isVisible(); i++) { if (await direct.count()) await direct.first().press('Enter', { timeout: 2000 }).catch(() => {}); await p3.waitForTimeout(300); }
      await pose(); return true; };
    // Jusqu'à Ce soir : le résultat gardé, puis ce qui le suit (un bilan, un marché : chacun a son bouton qui avance).
    await entree();
    for (let i = 0; i < 12 && !(await etat()).ceSoir; i++) await entree();
    let e = await etat();
    if (e.ceSoir && e.phase === 'bureau') {
      const n0 = e.matchs, huds = [e.hud], tenus = [e.tenu];
      let appuis = 0, tours = 0, detour = false;
      // Un soir : « Au match », « Jouer le match » (ton deck), « Continuer ». On s'arrête à Ce soir, un match de plus. Un détour à la souris (une pièce, des portes) : le focus ne se juge plus.
      do { const clavier = await entree(); if (clavier) appuis++; else detour = true; e = await etat(); huds.push(e.hud); if (!detour) tenus.push(e.tenu); } while (appuis < 8 && ++tours < 14 && !(e.ceSoir && e.matchs === n0 + 1));
      const ordinaire = appuis === TOUCHERS_MAX;
      exiger('à l\'ordinateur, un soir se joue au clavier en « Entrée » seulement : le focus revient au bouton qui avance', e.ceSoir && e.matchs === n0 + 1 && tenus.every(Boolean), `${appuis} « Entrée » de Ce soir à Ce soir${ordinaire ? ' (un soir ordinaire, aux cartes)' : ' (le soir ouvrait autre chose)'} ; tenu : ${tenus.join(' → ')}`);
      exiger('… et l\'en-tête ne bouge pas de Ce soir à Ce soir : son écusson et ses cœurs au même pixel', !!huds[0] && !!huds.at(-1) && new Set(huds.filter(Boolean)).size === 1, [...new Set(huds.filter(Boolean))].join(' | '));   // ton deck prend tout l'écran, sans en-tête
      // Échap ferme la page d'un club, puis ouvre la pause ; sous la pause la scène ne se touche pas ; Échap reprend.
      await p3.click('#runModal [data-a="club-vu"]');
      await p3.waitForTimeout(400);
      const ouverte = !!(await p3.$('#runModal [data-a="fermer-club-vu"]'));
      await p3.keyboard.press('Escape'); await p3.waitForTimeout(400);
      const fermee = !(await p3.$('#runModal [data-a="fermer-club-vu"]')) && !(await p3.$('#runModal .rn-pauseur'));
      await p3.keyboard.press('Escape'); await p3.waitForTimeout(400);
      const pause = await p3.evaluate(() => { const p = document.querySelector('#runModal .rn-pauseur'); return !!p && [...p.parentElement.children].every(el => el === p || el.inert); });
      await p3.keyboard.press('Escape'); await p3.waitForTimeout(400);
      const reprise = !(await p3.$('#runModal .rn-pauseur')) && (await etat()).ceSoir;
      exiger('… Échap ferme la page d\'un club, puis ouvre la pause (la scène dessous ne se touche pas), puis reprend', ouverte && fermee && pause && reprise, `ouverte ${ouverte ? 'oui' : 'non'}, fermée ${fermee ? 'oui' : 'non'}, la pause ${pause ? 'oui' : 'non'}, reprise ${reprise ? 'oui' : 'non'}`);
      // Un onglet du rail ferme ce qui est ouvert par-dessus le bureau (la page d'un club) et va à son onglet.
      await p3.click('#runModal [data-a="club-vu"]');
      await p3.waitForTimeout(400);
      const rail = !!(await p3.$('#runModal [data-a="fermer-club-vu"]')) && !!(await p3.$('#runModal .rn-onglets [data-a="onglet"][data-v="ligue"]'));
      if (rail) { await p3.click('#runModal .rn-onglets [data-a="onglet"][data-v="ligue"]'); await p3.waitForTimeout(400); }
      const ligue = rail && !(await p3.$('#runModal [data-a="fermer-club-vu"]')) && !!(await p3.$('#runModal [data-a="seg-l"]'));
      exiger('… un onglet du rail ferme la page d\'un club et ouvre son onglet', ligue, rail ? (ligue ? 'la Ligue' : 'la page est restée') : 'pas de rail à la page d\'un club');
    } else informer('le clavier à l\'ordinateur', `pas essayé : la run n'est pas revenue à Ce soir (${e.phase})`);
    await p3.close();
  }
}
/* ---------- le monde se prépare pendant qu'on lit « Le départ », et une run en cours ne reclasse pas après une mise à jour (24 déc. 2026) ---------- */
{
  const p4 = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: 'reduce' });
  p4.on('pageerror', e => erreurs.push(e.message));
  const monde = () => p4.evaluate(() => JSON.parse(localStorage.getItem('cap82_run_monde') || 'null'));
  const attentes = () => p4.evaluate(() => { window.__mots = []; new MutationObserver(() => { const m = document.querySelector('#runModal .rn-attente span'); if (m) window.__mots.push(m.textContent); }).observe(document.body, { childList: true, subtree: true }); });
  const ouvrirLeRogue = async () => { await p4.goto(BASE, { waitUntil: 'networkidle' }); await attentes(); await p4.click('#menuDepart [data-menu="rogue"]'); };
  await ouvrirLeRogue();
  await p4.waitForSelector('#runModal [data-a="prendre-coach"]', { timeout: 30000 });
  const pret = await p4.waitForFunction(() => localStorage.getItem('cap82_run_monde'), null, { timeout: 60000 }).then(() => true).catch(() => false);
  exiger('« Le départ » à l\'écran, les clubs se classent derrière, sans rien toucher', pret && !!(await p4.$('#runModal [data-a="prendre-coach"]')), pret ? `${Object.keys((await monde()).forces).length} clubs` : 'rien en une minute');
  await p4.evaluate(() => { window.__mots = []; });
  await p4.click('#runModal [data-a="prendre-coach"]');
  await p4.waitForFunction(() => localStorage.getItem('cap82_beta'), null, { timeout: 60000 }).catch(() => {});
  let mots = await p4.evaluate(() => window.__mots);
  exiger('… et le bouton ne classe plus rien', pret && !mots.some(m => /classe/.test(m)), [...new Set(mots)].join(' · '));
  // Une mise à jour du jeu, les mêmes cotes : la run en cours garde le classement de sa version.
  await p4.evaluate(() => { const m = JSON.parse(localStorage.getItem('cap82_run_monde')); m.v = m.v.replace(/^[^:]+/, '4.1.0'); localStorage.setItem('cap82_run_monde', JSON.stringify(m)); });
  await ouvrirLeRogue();
  const rouverte = await p4.waitForFunction(() => { const r = document.querySelector('#runModal'); return !!r && !r.querySelector('.rn-attente') && !!r.querySelector('[data-a]') && !r.querySelector('[data-a="prendre-coach"]'); }, null, { timeout: 60000 }).then(() => true).catch(() => false);
  mots = await p4.evaluate(() => window.__mots);
  exiger('une run en cours rouvre après une mise à jour sans reclasser les clubs', rouverte && !mots.some(m => /classe/.test(m)), [...new Set(mots)].join(' · '));
  await p4.close();
}
const faux = vu.pointages.filter(([a, b]) => !a || a !== b);
exiger('le match vu est le match joué : chaque pointage du résultat est celui que la run garde', vu.pointages.length >= 20 && !faux.length, faux.length ? faux.slice(0, 3).map(x => x.join(' ≠ ')).join(' · ') : `${vu.pointages.length} matchs`);
exiger('aucune erreur de page', !erreurs.length, [...new Set(erreurs)].slice(0, 3).join(' · '));
await browser.close();
verdict('Une saison au doigt');
