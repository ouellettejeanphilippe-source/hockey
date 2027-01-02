/**
 * Test de fumée du mode bonus « Sur table », à 390 px.
 *
 *   python3 -m http.server 8000 &
 *   node scripts/smoke_table.mjs http://localhost:8000
 *
 * 0. l'exhibition : deux matchs sur table sans repêchage, depuis l'écran
 *    « Nouvelle partie », et zéro joueur signé après
 * 1. la page démarre, l'option « Sur table » se choisit dans les options
 * 2. auto-draft jusqu'à 23/23 (le repêchage est le même : c'est le but)
 * 3. #mainBtn mène au tournoi (#hubModal), pas à la saison
 * 4. le plateau s'ouvre (#tableModal) : on touche une pièce, la glace
 *    s'allume, on joue des gestes, le dé se montre, le match va au bout
 * 5. le tournoi se finit, le bilan sort et le champion est nommé
 * 6. zéro erreur console, et rien ne déborde à 390 px
 */

import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { LANCER, RAPIDE, auTournoi, tourner, valeur } from './lib/nouvelle_partie.mjs';
import '../js/greffes.js';   // V25 : les greffes du Rogue se branchent sur le moteur

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;

const base = process.argv[2] || 'http://localhost:8000';
// La glace vient du moteur : le test lit la même source que le jeu.
const { COLS: COLS_ATTENDU, RANGS: RANGS_ATTENDU, FILET_HAUT, FILET_BAS, BUT_COL } = await import('../js/table.js');
/* CHROMIUM : le chemin d'un Chromium déjà installé (un poste où la version
   de Playwright ne correspond pas à celle du navigateur). Vide dans
   l'Action, qui installe le sien. */
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
/*
 * LENT=n : TOUT CE QUI GLISSE (les pièces, la rondelle) n FOIS PLUS LENTEMENT, les minuteurs du jeu à leur vitesse — ce qu'une machine
 * chargée fait au hasard. Une pièce qui patine vers une rondelle libre arrive alors au pas qui la lui donne encore deux
 * cases en arrière ; l'image rare du CI (le point du porteur à 2,1 cases de la rondelle, une fois en cinq passages, sur
 * main comme ailleurs, déc. 2026) se montre à chaque match. C'est la reproduction de « le point du porteur suit la rondelle ».
 * Une rondelle libre qui ne bouge pas n'a pas de glissade : la pièce qui l'atteint arrive en retard sur le pas qui la lui donne.
 * Toutes les glissades passent par `style.transition` (js/plateau.js) : on en multiplie la durée au vol.
 */
const LENT = Number(process.env.LENT || 1);
if (LENT > 1) await page.addInitScript(n => {
  new MutationObserver(ms => {
    for (const { target: el } of ms) {
      // Les pièces ET la rondelle : un porteur qui patine avec elle glisse au même pas qu'elle, ralentis ensemble. Ne
      // ralentir que les pièces les séparait (1,9 case au CI de #674) : un écart que le jeu ne fait pas.
      if (!el.classList || !(el.classList.contains('t-jeton') || el.classList.contains('t-rondelle-libre-jeton')) || el.style.transition === el.dataset.lent) continue;
      const t = el.style.transition.replace(/transform (\d+)ms/, (_, d) => `transform ${d * n}ms`);
      el.dataset.lent = t;
      el.style.transition = t;
    }
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ['style'] });
}, LENT);
const errors = [];
page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (/Failed to load resource/.test(m.text())) return;
  errors.push(`console: ${m.text()}`);
});
await page.route(u => !u.href.startsWith(base), r => r.abort());

/*
 * UN TEST DE FUMÉE QUI DÉPEND DU TIRAGE N'EST PAS UN TEST, C'EST UNE LOTERIE.
 * C'est la leçon que `check_table.mjs` porte déjà — sa première version tirait
 * ses clubs avec `Math.random` et rougissait une fois sur quinze, sur main. Ce
 * script avait le même défaut à deux étages : la roulette du repêchage tire
 * avec `Math.random` DANS LA PAGE, et le joueur scripté choisit ses cases avec
 * `Math.random` ICI. Deux couches de hasard, donc un parcours différent à
 * chaque exécution — et l'assertion sur la variété des gestes offerts a fini
 * par tomber à deux sur cinq dans l'Action, sans qu'une ligne du plateau ait
 * bougé.
 *
 * Les deux étages prennent donc le MÊME générateur déterministe (un sfc32
 * comme celui de js/sim.js), semé par `GRAINE` : le parcours est reproductible
 * d'une exécution à l'autre, et `GRAINE=... node scripts/smoke_table.mjs`
 * rejoue exactement le même match quand il faut comprendre un échec.
 */
const GRAINE = process.env.GRAINE || 'fumee';
const semer = graine => {
  let a = 0x9e3779b9, b = 0x243f6a88, c = 0xb7e15162, d = 0;
  for (const ch of String(graine)) { d = (d * 31 + ch.charCodeAt(0)) >>> 0; }
  a ^= d; b ^= d; c ^= d;
  return function () {
    a >>>= 0; b >>>= 0; c >>>= 0; d = (d + 1) >>> 0;
    let t = (a + b) >>> 0;
    a = b ^ (b >>> 9); b = (c + (c << 3)) >>> 0;
    c = ((c << 21) | (c >>> 11)) >>> 0; c = (c + t) >>> 0;
    t = (t + d) >>> 0;
    return (t >>> 0) / 4294967296;
  };
};
const dé = semer(GRAINE);
await page.addInitScript(`(${semer.toString()})(${JSON.stringify(GRAINE + '-page')}) && (Math.random = (${semer.toString()})(${JSON.stringify(GRAINE + '-page')}));`);

/* Quitter le plateau : la pause, « Quitter », puis « Oui » à la question quand le match n'est pas fini (S75). */
const quitterTable = async () => {
  await page.click('#tableModal .table-pause');
  await page.click('#tableModal .table-quitter');
  const oui = await page.waitForSelector('#choixModal:not([hidden]) [data-choix="quitter"]', { timeout: 1500 }).catch(() => null);
  if (oui) await oui.click();
};

await page.goto(base + '/', { waitUntil: 'networkidle' });
await page.evaluate(() => { try { localStorage.clear(); } catch {} });
await page.reload({ waitUntil: 'networkidle' });
/* LE MENU AU DÉPART (S77) : le premier lancement d'une session ouvre le menu.
   « La saison · Nouvelle partie » bâtit la partie et ouvre l'écran « Nouvelle
   partie » par-dessus, exactement comme la première visite d'avant. */
await page.waitForSelector('#menuDepart', { state: 'visible', timeout: 30000 });
const modesAuMenu = await page.$$eval('#menuDepart .placard', l => l.map(x => x.dataset.affiche).join(','));
// V35 : trois affiches, La saison en premier ; Sur table est une façon de jouer « Un match ».
if (modesAuMenu !== 'rogue,saison,match') errors.push(`le menu au départ n'offre pas ses trois affiches, La saison en premier : ${modesAuMenu}`);
// L'essai sur table ne s'offre que dans « Nouvelle partie » de Sur table : c'est elle qu'on ouvre.
await page.click('#menuDepart [data-facon="table"]');
await page.click('#menuDepart .placard[data-affiche="match"] [data-menu="nouvelle"]');
await page.waitForSelector('#game', { state: 'visible', timeout: 30000 });
console.log('1. #game visible');

/* ---------- l'exhibition : le plateau sans repêchage ----------
   JP : *créer exhibition pour jeu de table pour plus facile de tester ?*. Le
   bouton est sur l'écran « Nouvelle partie » (déjà ouvert : le localStorage
   vient d'être vidé), il tire deux vrais clubs et ouvre le plateau tout de
   suite ; fermer le match le laisse se finir, et le mot du résultat offre un
   autre match. La partie en cours n'est pas touchée : zéro signé après. */
await page.waitForSelector(RAPIDE, { state: 'visible', timeout: 30000 });
await page.click(RAPIDE);
await page.waitForSelector('#tableModal .t-glace', { timeout: 30000 });
{
  // Au téléphone couché, la glace prend la hauteur à gauche : empilée sous l'en-tête, elle n'avait que 47 px de large (25 déc. 2026).
  const vp = page.viewportSize();
  for (const [l, h, min] of [[844, 390, 180], [1024, 768, 380]]) {   // la tablette : 236 px avant le 26 déc. 2026
    await page.setViewportSize({ width: l, height: h });
    await page.waitForTimeout(300);
    const c = await page.evaluate(() => { const b = q => document.querySelector(`#tableModal ${q}`).getBoundingClientRect(), g = b('.t-glace'), p = b('.t-panneau'); return { l: Math.round(g.width), h: Math.round(g.height), bas: Math.max(g.bottom, p.bottom), croise: g.right > p.left + 1 }; });
    if (c.l < min || c.bas > h + 1 || c.croise) errors.push(`Sur table, l'écran couché (${l} × ${h}) : une glace de ${c.l} × ${c.h} px${c.croise ? ', sous le panneau' : ''}`);
    else console.log(`   Sur table couché (${l} × ${h}) : une glace de ${c.l} × ${c.h} px`);
  }
  await page.setViewportSize(vp);
  await page.waitForTimeout(300);
}
{
  // Le nom du match se lit à la pause, la même que dans les autres modes ; elle se lève par ‹.
  const lireTitre = async () => {
    await page.click('#tableModal .table-pause');
    const mot = (await page.textContent('#tableModal .t-titre')).replace(/\s+/g, ' ').trim();
    const onglets = await page.$$eval('#tableModal [role="tab"]', l => l.map(x => x.textContent).join(', '));
    if (onglets !== 'Match, Joueurs, Le fil, Réglages') errors.push(`la pause de Sur table a pour onglets : ${onglets}`);
    await page.click('#tableModal .table-pause');
    await page.waitForSelector('#tableModal .t-glace', { state: 'visible', timeout: 5000 });
    return mot;
  };
  const titre = await lireTitre();
  const casesEx = await page.$$eval('#tableModal .t-case', l => l.length);
  console.log(`0. exhibition ouverte : « ${titre} », ${casesEx} cases`);
  if (!/match rapide/i.test(titre)) errors.push(`le plateau du match rapide titre « ${titre} »`);   // « exhibition » est le mot de Simulé (l'audit des modes, 19 déc. 2026)
  if (!/contre/.test(titre)) errors.push('l\'exhibition ne nomme pas ses deux clubs');
  if (casesEx !== COLS_ATTENDU * RANGS_ATTENDU) errors.push(`l'exhibition montre ${casesEx} cases au lieu de ${COLS_ATTENDU * RANGS_ATTENDU}`);
  // Au lecteur d'écran (26 déc. 2026) : aucune case lue sans nom, aucun nom en double, les douze sur la glace nommés.
  const lues = await page.$$eval('#tableModal .t-case:not([aria-hidden="true"])', l => l.map(x => x.getAttribute('aria-label') || ''));
  if (lues.length < 12 || lues.some(x => !/rangée \d+, colonne \d+$/.test(x)) || new Set(lues).size !== lues.length) errors.push(`Sur table au lecteur d'écran : ${lues.length} case(s) lue(s), ${lues.filter(x => !x).length} sans nom, ${lues.length - new Set(lues).size} en double`);
  const debordeEx = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (debordeEx > 1) errors.push(`l'exhibition déborde de ${debordeEx} px à 390 px`);
  // LE VISAGE (V37, tranche 2) : chaque pièce est un visage cerclé, sans un mot ; les deux gardiens portent leur anneau.
  const pieces = await page.$$eval('#tableModal .t-piece', l => l.map(p => ({ gardien: p.classList.contains('gardien'), visage: !!p.querySelector('.t-visage'), texte: p.innerText.trim() })));
  if (pieces.filter(p => p.gardien).length !== 2) errors.push('les deux gardiens doivent se distinguer des patineurs');
  if (pieces.some(p => !p.visage)) errors.push('une pièce sans visage à 390 px');
  const bavarde = pieces.find(p => p.texte);
  if (bavarde) errors.push(`du texte sur une pièce : « ${bavarde.texte} »`);
  /* « QUITTER » DEMANDE AVANT DE LAISSER FILER LE MATCH (S75). Un match pas fini ne
     se ferme plus d'un toucher : la question vient, « Non, je reste » garde
     le plateau ouvert, « Oui » le laisse se jouer. */
  await page.click('#tableModal .table-pause');
  await page.click('#tableModal .table-quitter');
  const question = await page.waitForSelector('#choixModal:not([hidden]) [data-choix="rester"]', { timeout: 5000 }).catch(() => null);
  if (!question) errors.push('« Quitter » ferme le match sans demander');
  else {
    await question.click();
    await page.waitForTimeout(200);
    if (!(await page.isVisible('#tableModal .t-glace'))) errors.push('« Non, je reste » a quand même fermé le plateau');
    await quitterTable();
  }
  await page.waitForSelector('#gameModal', { state: 'visible', timeout: 30000 });
  const mot = (await page.textContent('#gameModal .tr-verdict')).replace(/\s+/g, ' ').trim();
  console.log(`   résultat : « ${mot} »`);
  if (!/\d+ – \d+/.test(mot)) errors.push(`le mot de l'exhibition ne porte pas de pointage : « ${mot} »`);
  /* « Un autre match » : deux clubs neufs, le plateau se rouvre sur la même
     modale — c'est ici qu'une minuterie du match d'avant repeignait la glace
     neuve avec un match fini. On vérifie que le titre a changé ET que la glace
     est vierge de résultat. */
  await page.click('#exhibitionEncore');
  await page.waitForSelector('#tableModal .t-glace', { timeout: 30000 });
  await page.waitForTimeout(900);
  const titre2 = await lireTitre();
  const resultatFantome = await page.$('#tableModal .t-resultat');
  if (titre2 === titre) errors.push('« Un autre match » a rejoué les mêmes clubs');
  if (resultatFantome) errors.push('la glace du deuxième match d\'exhibition porte le résultat du premier');
  console.log(`   un autre match : « ${titre2} »`);
  await quitterTable();
  await page.waitForSelector('#gameModal', { state: 'visible', timeout: 30000 });
  await page.click('#exhibitionFin');
  await page.waitForSelector('#gameModal', { state: 'hidden', timeout: 5000 });
  const signesEx = parseInt((await page.textContent('#cnt')).trim(), 10) || 0;
  if (signesEx !== 0) errors.push(`l'exhibition a touché la partie : ${signesEx} signé(s)`);

  /*
   * LES TIRS DE BARRAGE SE VOIENT (S75b). Le passage de vérification a vu un
   * 0-0 finir « Prolongation · Terminé », une feuille à 0-0, puis une défaite
   * au tournoi : la fusillade était jouée par le moteur et montrée nulle part.
   * On ouvre le plateau sur un match qui y va — Floride contre Toronto
   * 2013-14, Pro contre Pro — par la couture `preparer`, et on exige le
   * panneau, la barre et la feuille.
   *
   * LA GRAINE SE CHERCHE, ELLE NE S'ÉCRIT PAS (S75b). `tb-50` allait en
   * fusillade à douze possessions ; à treize (JP : *go*), plus du tout. Une
   * graine écrite en dur casse au prochain réglage du tempo sans qu'une ligne
   * de l'écran ait bougé. Le test joue donc les graines `tb-0`, `tb-1`…
   * dans le moteur jusqu'à la première qui va en fusillade, et c'est le
   * MOTEUR qui dit ce que l'écran doit montrer : le nombre de tours, le
   * vainqueur et son compte.
   */
  await page.evaluate(async () => {
    const [sim, table, logos, plateau] = await Promise.all([import('/js/sim.js'), import('/js/table.js'), import('/js/logos.js'), import('/js/plateau.js')]);
    const shard = await (await fetch('/data/seasons/2013-14.json')).json();
    const club = t => { const pool = shard.players.filter(p => p.t === t).map(p => ({ ...p })); pool.forEach(sim.registerHiddenRatings); return sim.autoRoster(pool); };
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    window.__tb = null;
    const equipes = () => ({ A: table.equipeDeTable('FLA 2013-14', 'FLA', club('FLA'), 'A'), B: table.equipeDeTable('TOR 2013-14', 'TOR', club('TOR'), 'B') });
    let graine = null, attendu = null;
    for (let k = 0; k < 600 && !graine; k++) {
      const { A, B } = equipes();
      const m = table.nouveauMatch(A, B, `tb-${k}`);
      let g = 0; while (!m.fini && g++ < 4000) table.iaTour(m);
      if (m.fusillade) {
        graine = `tb-${k}`;
        const v = m.fusillade.A > m.fusillade.B ? 'A' : 'B';
        attendu = { graine, tours: m.fusillade.tours.length, vainqueur: v, tag: v === 'A' ? 'FLA' : 'TOR',
          compte: `${Math.max(m.fusillade.A, m.fusillade.B)}-${Math.min(m.fusillade.A, m.fusillade.B)}` };
      }
    }
    window.__tbAttendu = attendu;
    if (!graine) return;
    plateau.ouvrirTable({
      ...equipes(),
      graine, titre: 'Essai', sousTitre: 'Les tirs de barrage',
      ctx: {
        esc, band: logos.getTeamBand, vive: logos.couleurVive, logo: logos.getTeamLogoHtml, court: (await import('/js/bilan.js')).teamShort, niveau: () => 'PRO',
        preparer: m => { let g = 0; while (!m.fini && g++ < 4000) table.iaTour(m); },
      },
      onTermine: r => { window.__tb = r; },
    });
  });
  const attendu = await page.evaluate(() => window.__tbAttendu);
  const panneau = attendu ? await page.waitForSelector('#tableModal .t-barrage:not([hidden])', { timeout: 5000 }).catch(() => null) : null;
  if (!attendu) errors.push('aucune des 600 graines ne va en fusillade entre la Floride et Toronto : la prolongation règle tout ?');
  else if (!panneau) errors.push('un match réglé aux tirs de barrage ne montre pas la fusillade sous la glace');
  else {
    const tb = await page.evaluate(() => ({
      tours: document.querySelectorAll('#tableModal .t-barrage-tours li').length,
      fin: document.querySelector('#tableModal .t-barrage-fin')?.textContent || '',
      mot: document.querySelector('#tableModal .t-panneau .t-fin-carte')?.textContent || '',
      periode: document.querySelector('#tableModal .pt-per')?.textContent || '',
    }));
    await page.click('#tableModal .t-barrage');   // toucher montre tout
    await page.screenshot({ path: 'scripts/smoke-table-barrage.png' });
    await page.click('#tableModal .t-resultat');
    const feuilleTB = await page.waitForSelector('#tableModal .tf-barrage', { timeout: 5000 }).catch(() => null);
    const rangsTB = feuilleTB ? await page.$$eval('#tableModal .tf-barrage tr', l => l.length) : 0;
    await page.click('#tableModal .t-feuille-suite');
    const r = await page.evaluate(() => window.__tb);
    console.log(`   tirs de barrage (graine ${attendu.graine}) : ${tb.tours} tours, « ${tb.fin.trim()} », la carte dit « ${tb.mot.replace(/\s+/g, ' ').trim()} », la feuille en montre ${rangsTB}`);
    if (tb.tours !== attendu.tours || !tb.fin.includes(attendu.tag) || !tb.fin.includes(attendu.compte)) errors.push(`le panneau de la fusillade dit ${tb.tours} tours et « ${tb.fin} » au lieu de ${attendu.tours} et ${attendu.tag} ${attendu.compte}`);
    if (!/barrage/i.test(tb.periode)) errors.push(`le tableau indicateur dit « ${tb.periode} » après une fusillade`);
    if (!tb.mot.startsWith(attendu.vainqueur === 'A' ? 'Victoire' : 'Défaite') || !tb.mot.includes(`${attendu.compte.replace(/\D+/, ' à ')} aux tirs`)) errors.push(`la carte de la fin dit « ${tb.mot} » après une fusillade ${attendu.compte}`);
    if (rangsTB !== attendu.tours) errors.push(`la feuille du match montre ${rangsTB} tour(s) de fusillade au lieu de ${attendu.tours}`);
    if (!r || r.vainqueur !== attendu.vainqueur || !r.fusillade) errors.push('le match de la fusillade ne rend pas son vainqueur');
  }

  /*
   * LE TIR SE PROPOSE, MIS EN SCÈNE (S77). Le joueur scripté du tournoi ne
   * s'approche du filet qu'au hasard de ses gestes et du minutage : depuis que
   * la zone neutre a grandi (S75c), la zone de tir a rapetissé d'une rangée,
   * et « le tir n'a jamais été offert » rougissait une exécution sur trois ou
   * quatre, sans qu'une ligne de la carte ait bougé. Un test qui dépend du
   * tirage n'est pas un test. Ici, l'IA joue les deux camps (`ctx.preparer`)
   * jusqu'à ce que ce soit TA main, ton porteur à portée ; on touche le porteur,
   * et la carte doit offrir « Tirer ».
   */
  await page.evaluate(async () => {
    const [sim, table, logos, plateau] = await Promise.all([import('/js/sim.js'), import('/js/table.js'), import('/js/logos.js'), import('/js/plateau.js')]);
    const shard = await (await fetch('/data/seasons/2013-14.json')).json();
    const club = t => { const pool = shard.players.filter(p => p.t === t).map(p => ({ ...p })); pool.forEach(sim.registerHiddenRatings); return sim.autoRoster(pool); };
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    window.__tirPret = false;
    plateau.ouvrirTable({
      A: table.equipeDeTable('PIT 2013-14', 'PIT', club('PIT'), 'A'), B: table.equipeDeTable('BUF 2013-14', 'BUF', club('BUF'), 'B'),
      graine: 'tir-scene', titre: 'Essai', sousTitre: 'Le tir',
      ctx: {
        esc, band: logos.getTeamBand, vive: logos.couleurVive, logo: logos.getTeamLogoHtml, court: (await import('/js/bilan.js')).teamShort, niveau: () => 'PRO',
        preparer: m => {
          for (let g = 0; !m.fini && g < 4000; g++) {
            const p = table.porteur(m);
            if (m.tour === 'A' && p && p.eq === 'A' && table.peutTirer(m, p)) { window.__tirPret = true; return; }
            table.iaTour(m);
          }
        },
      },
      onTermine: () => {},
    });
  });
  let tirScene = false;
  if (await page.evaluate(() => window.__tirPret)) {
    await page.waitForSelector('#tableModal .t-glace', { timeout: 10000 });
    await page.waitForTimeout(900);
    const caseP = await page.evaluate(() => {
      const j = [...document.querySelectorAll('#tableModal .t-jeton.mienne')].find(e => e.querySelector('.t-rondelle'));
      return j ? `${j.style.getPropertyValue('--tr')},${j.style.getPropertyValue('--tc')}` : null;
    });
    if (caseP) {
      // Un toucher pendant la LECTURE du plateau l'accélère ou la saute (S75) : on touche jusqu'à ce que
      // le porteur soit choisi, comme un joueur qui tape deux fois — quatre fois au plus.
      for (let k = 0; k < 4; k++) {
        if (await page.$('#tableModal .t-jeton.mienne.choisie .t-rondelle')) break;
        await page.click(`#tableModal .t-case[data-r="${caseP.split(',')[0]}"][data-c="${caseP.split(',')[1]}"]`);
        await page.waitForTimeout(500);
      }
      tirScene = !!(await page.$('#tableModal [data-geste="tir"]'));
    }
    console.log(`   le tir mis en scène : porteur en ${caseP || '?'}, « Tirer » ${tirScene ? 'offert' : 'ABSENT'}`);
    if (!tirScene) errors.push('ton porteur à portée de tir ne se voit pas offrir « Tirer » sur la carte');
    await quitterTable();
    await page.waitForTimeout(600);
    // Ce qu'un match fermé laisse à l'écran (le mot du résultat) se referme aussi.
    const fermer = await page.$('#gameModal:not([style*="display: none"]) .close-btn, #gameModal:not([style*="display: none"]) [data-close]');
    if (fermer && await fermer.isVisible()) await fermer.click();
  } else errors.push('la mise en scène du tir n\'a jamais amené ton porteur à portée en 4000 présences');

  // L'exhibition a fermé l'écran « Nouvelle partie » pour laisser la glace.
}

/* ---------- « Sur table » se choisit au CHOIX DU MODE (S79 ; 1.0, R1) ----------
   JP : *« Nouvelle » devrait ramener aux choix des modes*. Le Menu de l'en-tête
   est le menu pause ; « Quitter vers le titre » ramène aux cartons des modes
   (pause distincte du titre), et « Nouvelle partie » sur la table ouvre
   l'écran « Nouvelle partie » déjà réglé sur la table. Rien ne s'applique
   avant le clic sur le pied. */
await page.click('#menuBtn');
await page.waitForSelector('#menuDepart [data-menu="titre"]', { timeout: 10000 });
await page.click('#menuDepart [data-menu="titre"]');
await page.waitForSelector('#menuDepart [data-facon="table"]', { timeout: 10000 });
await page.click('#menuDepart [data-facon="table"]');
await page.click('#menuDepart .placard[data-affiche="match"] [data-menu="nouvelle"]');
await page.waitForSelector('#partieModal', { state: 'visible', timeout: 30000 });
const choisi = /^Sur table/.test(await page.textContent('#partieModal h2'));
await auTournoi(page);
/*
 * LE FORMAT : ÉCLAIR PAR DÉFAUT, ET CE TOURNOI-CI EN COMPLET, CHOISI (JP, 21 déc. 2026 : Éclair d'office). Un appareil neuf arrive en Éclair
 * (essai_eclair le prouve aussi, sauvegardes comprises). Puis on tourne à « Complet » : les lancers de la Recrue plus bas (« il attaque
 * encore », au moins 3) sont pensés pour un match de trois périodes, et la borne ne bouge pas.
 */
{
  const lireFormat = async () => ({ format: await page.evaluate(async () => (await import('/js/game.js')).G.formatTable), dit: await valeur(page, 'taille') });
  const d = await lireFormat();
  if (d.format !== 'ECLAIR' || d.dit !== 'Éclair') errors.push(`un appareil neuf ne joue pas le tournoi sur table en Éclair : ${JSON.stringify(d)}`);
  await tourner(page, 'taille', 'Complet');
  const c = await lireFormat();
  if (c.format !== 'COMPLET') errors.push(`choisir « Complet » ne donne pas Complet : ${JSON.stringify(c)}`);
  console.log(`   le format : ${d.format} d'office, ${c.format} choisi pour ce tournoi`);
}
if (!choisi) errors.push('« Sur table » choisi au menu n\'arrive pas réglé dans l\'écran « Nouvelle partie »');
await page.click(LANCER);
// L'identité de départ (S73) : trois cartes avant la première roulette ; on prend la première.
await page.waitForSelector('#choixModal:not([hidden]) .choix-sheet[data-genre="identite"] .tc', { timeout: 10000 });
await page.click('#choixModal .tc [data-choix]');
await page.waitForSelector('#partieModal', { state: 'hidden', timeout: 30000 });
console.log(`   option « Sur table » choisie : ${choisi}`);

/* ---------- l'auto-draft, identique au test de fumée principal ---------- */
const MIN_SAL = 0.95;
/*
 * LIRE UN NOMBRE DE L'ÉCRAN (1.0, gel des chaînes) : « 95,5 M$ », « 0,78 M$ »,
 * « −1,2 M$ », « ,912 », « 46 PTS ». La virgule est décimale, le moins est
 * typographique, l'espace avant M$ est insécable. L'ancien lecteur gardait les
 * chiffres et les POINTS : « 95,5 M$ » y serait devenu 955, « ,912 » 912.
 */
const lireNombre = t => {
  const m = String(t || '').replace(/\u00a0/g, ' ').match(/[−-]?\d*[.,]?\d+/);
  return m ? parseFloat(m[0].replace('−', '-').replace(',', '.')) || 0 : 0;
};
const parseM = lireNombre;
const lireSignes = async () => parseInt((await page.textContent('#cnt')).trim(), 10) || 0;
let signed = 0, guard = 0;
while (signed < 23 && guard++ < 320) {
  // La roulette se pose avant qu'on lise les cartes : signer pendant qu'elle tourne, c'est signer dans l'ancien vestiaire.
  await page.waitForFunction(() => !/La roulette tourne/.test(document.querySelector('#spin')?.textContent || ''), null, { timeout: 60000 }).catch(() => {});
  const rem = parseM(await page.textContent('#capAmt'));
  const maxPick = rem - Math.max(0, 23 - signed - 1) * MIN_SAL;
  const cards = await page.$$('.pcard');
  const infos = await page.$$eval('.pcard', els => els.map(el => ({
    price: (((t) => { const m = t.replace(/\u00a0/g, ' ').match(/[−-]?\d*[.,]?\d+/); return m ? parseFloat(m[0].replace('−', '-').replace(',', '.')) || 0 : 0; })(el.querySelector('.pcard-price')?.textContent || '')),
    // Un bouton « Signer · bloque la fin » (1.0, J1-Q) demande deux touchers : l'auto-draft ne le prend jamais d'un seul.
    ok: !!el.querySelector('.btn-sign:not([disabled]):not(.risque)'),
  })));
  let idx = infos.findIndex(c => c.ok && c.price <= maxPick);
  if (idx < 0) {
    const rr = await page.$('#rrP:not([disabled])') || await page.$('#rrT:not([disabled])') || await page.$('#rrS:not([disabled])');
    if (rr) { await rr.click(); await page.waitForTimeout(240); signed = await lireSignes(); continue; }
    let best = -1, bp = Infinity;
    infos.forEach((c, i) => { if (c.ok && c.price < bp) { best = i; bp = c.price; } });
    idx = best;
  }
  if (idx < 0) { const f = await page.$('#freeCapBtn'); if (f) { await f.click(); await page.waitForTimeout(200); signed = await lireSignes(); continue; } break; }
  await cards[idx].$eval('.btn-sign', b => b.click());
  await page.waitForTimeout(180);
  signed = await lireSignes();
}
console.log(`2. ${signed}/23 signés`);

const libelle = await page.$eval('#mainBtn', b => b.textContent.trim());
console.log(`3. le bouton dit : « ${libelle} »`);
if (!/table/i.test(libelle)) errors.push('le bouton ne mène pas au tournoi sur table');

/* ---------- le tournoi ---------- */
await page.click('#mainBtn');
await page.waitForSelector('#hubModal .hub-jouer', { timeout: 60000 });
const tete = (await page.textContent('#hubModal .hub-head')).replace(/\s+/g, ' ').trim();
console.log(`4. tournoi ouvert : ${tete}`);

/* ---------- le plateau : on joue vraiment un match ---------- */
await page.click('#hubModal .hub-jouer');
await page.waitForSelector('#tableModal .t-glace', { timeout: 20000 });
/* LES RÈGLES SE LISENT PENDANT QU'ON JOUE : c'est un jeu de table, et un jeu
   de table dont il faut sortir pour lire les règles n'en est pas un. */
await page.click('#tableModal .table-regles');
await page.waitForSelector('#tableModal .t-regles', { timeout: 5000 });
const sections = await page.$$eval('#tableModal .t-regles section h4', l => l.map(e => e.textContent.trim()));
const gestesEcrits = await page.$$eval('#tableModal .t-regles .t-regle-nom', l => l.length);
console.log(`   règles : ${sections.length} sections (${sections.join(', ')}), ${gestesEcrits} gestes décrits`);
if (sections.length < 8) errors.push(`la page des règles n'a que ${sections.length} sections`);
if (gestesEcrits < 6) errors.push(`la page des règles ne décrit que ${gestesEcrits} gestes`);
const debordeRegles = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
if (debordeRegles > 1) errors.push(`les règles débordent de ${debordeRegles} px à 390 px`);
await page.screenshot({ path: 'scripts/smoke-table-regles.png' });
await page.click('#tableModal .t-regles-fermer');
await page.waitForSelector('#tableModal .t-glace', { timeout: 5000 });

const cases = await page.$$eval('#tableModal .t-case', l => l.length);
console.log(`   la glace : ${cases} cases (attendu ${COLS_ATTENDU * RANGS_ATTENDU})`);
if (cases !== COLS_ATTENDU * RANGS_ATTENDU) errors.push(`la glace compte ${cases} cases`);
/* DERRIÈRE LE FILET : deux filets d'une case, et du terrain derrière chacun. */
const filets = await page.$$eval('#tableModal .t-case.t-but', l => l.length);
const derriere = await page.$$eval('#tableModal .t-case.t-derriere', l => l.length);
console.log(`   ${filets} filets, ${derriere} cases derrière ou sur la ligne des buts`);
if (filets !== 2) errors.push(`${filets} cases de filet au lieu de deux`);
if (derriere < 2 * (COLS_ATTENDU - 1)) errors.push(`seulement ${derriere} cases derrière les filets`);

/*
 * LE POINTAGE NE COURT PAS DEVANT LA RONDELLE, ET LA GLACE NE SAUTE PAS (S75).
 * Le tableau lisait le moteur : le but y était pendant que le dé adverse
 * roulait encore et que la rondelle n'avait pas quitté la palette. Chaque
 * fois que le pointage change à l'écran, la rondelle MONTRÉE doit être au
 * fond d'un filet — ou déjà au point de mise au jeu, sifflet posé, quand un
 * toucher a fini la lecture d'un coup. Et le haut de la glace ne bouge
 * jamais : la bannière du but et la pastille d'une punition s'y inséraient
 * et la poussaient de 39 et 20 px. Les deux se lisent dans le DOM, à chaque
 * réécriture du tableau, par un observateur posé avant le premier geste.
 * Prouvé en remettant le pointage sur le moteur : le premier but rougit.
 */
await page.evaluate(({ haut, bas, col }) => {
  const S = window.__plateau = { enAvance: [], changements: 0, hauts: [] };
  const tete = document.querySelector('#tableModal .t-tete');
  const glace = document.querySelector('#tableModal .t-glace');
  const score = () => [...tete.querySelectorAll('.pt-buts b')].map(b => b.textContent).join('-');
  let avant = score();
  new MutationObserver(() => {
    const plat = document.querySelector('#tableModal .t-plateau');
    if (glace.offsetParent) { const h = Math.round(plat.getBoundingClientRect().top); if (!S.hauts.includes(h)) S.hauts.push(h); }
    const s = score();
    if (!s || s === avant) return;
    S.changements++;
    const j = document.querySelector('#tableModal .t-rondelle-libre-jeton');
    const r = +j.style.getPropertyValue('--tr'), c = +j.style.getPropertyValue('--tc');
    const auFilet = (r === haut || r === bas) && c === col;
    const siffle = !document.querySelector('#tableModal .t-sifflet').hidden;
    if (!auFilet && !siffle) S.enAvance.push(`${avant} → ${s}, rondelle en ${r},${c}`);
    avant = s;
  }).observe(tete, { subtree: true, childList: true, characterData: true });
  /*
   * LE POINT DU PORTEUR N'ARRIVE PAS AVANT LA RONDELLE (S75b). Le receveur
   * d'une passe portait son point dès le départ, pendant que la rondelle
   * volait encore : deux rondelles à l'écran, jusqu'à onze cases l'une de
   * l'autre. À chaque image, là où elles sont DESSINÉES (la transition en
   * cours comprise), le jeton qui porte le point et la rondelle ne sont
   * jamais à plus d'une case et demie l'un de l'autre.
   *
   * ET ÇA NE DÉPEND PAS DE LA MACHINE (nov. 2026). Il a échoué une fois en CI (8 images, 8,1 cases) : sur une machine
   * chargée, la glissade de la rondelle partait après le minuteur du pas qui donne le point. Le jeu attend maintenant
   * la rondelle dessinée (js/plateau.js, `pointRetenu`) ; relu avec le processeur freiné quatre fois (CDP
   * `Emulation.setCPUThrottlingRate`) : 17 963 images, aucun écart.
   */
  /*
   * LA RONDELLE PORTÉE GLISSE AVEC SON PORTEUR (déc. 2026). Le patin d'un porteur pose sa pièce et la rondelle sur la même
   * case, au même instant, avec la même glissade : c'est ce qui les garde ensemble à l'écran, et c'est l'hypothèse de
   * `LENT` (qui ralentit les deux pareil). Chaque glissade de la rondelle est notée, avec les pièces posées sur sa case
   * dans la même milliseconde ; le compte se lit après le match.
   */
  // « Voir le résultat » ne se remplace pas : chaque bouton posé est compté ; un seul par match (déc. 2026).
  const R = window.__resultat = { poses: 0 };
  new MutationObserver(ms => {
    for (const x of ms) for (const n of x.addedNodes) {
      if (n.nodeType !== 1) continue;
      R.poses += (n.matches('.t-resultat') ? 1 : 0) + n.querySelectorAll('.t-resultat').length;
    }
  }).observe(document.getElementById('tableModal'), { subtree: true, childList: true });
  const G = window.__glisse = { rondelle: [], pieces: [], vu: new WeakMap() };
  new MutationObserver(ms => {
    const t = performance.now();
    for (const { target: el } of ms) {
      if (!el.classList) continue;
      const rond = el.classList.contains('t-rondelle-libre-jeton');
      if (!rond && !el.classList.contains('t-jeton')) continue;
      const x = { t, cell: `${el.style.getPropertyValue('--tr')},${el.style.getPropertyValue('--tc')}`, tr: el.style.transition || '' };
      /*
       * SEULEMENT CE QUI CHANGE (le CI de #674, 22 déc. 2026). Chaque redessin réécrit le style de chaque pièce ; le
       * Chromium du CI (129, Playwright 1.47.2) en fait une mutation même quand rien ne change, celui d'ici (151) non. Le
       * receveur immobile d'une passe passait alors pour un porteur « à la glissade différente », 333 fois dans un match.
       * Une pièce n'est notée que si sa case ou sa glissade change : sans ça, rien n'a glissé. Un porteur qui part avec
       * une autre glissade que sa rondelle change de case, il est noté et il rougit comme avant.
       */
      const avant = G.vu.get(el);
      if (avant && avant.cell === x.cell && avant.tr === x.tr) continue;
      G.vu.set(el, x);
      (rond ? G.rondelle : G.pieces).push(x);
    }
  }).observe(document.getElementById('tableModal'), { subtree: true, attributes: true, attributeFilter: ['style'] });
  const P = window.__point = { images: 0, ecarts: 0, pire: 0 };
  const cellule = document.querySelector('#tableModal .t-case');
  const regarder = () => {
    const modal = document.getElementById('tableModal');
    if (modal && modal.style.display !== 'none' && glace.offsetParent) {
      const rond = modal.querySelector('.t-rondelle-libre-jeton');
      const point = modal.querySelector('.t-jeton .t-rondelle');
      if (rond && point && !rond.hidden) {
        const a = rond.getBoundingClientRect(), b = point.closest('.t-jeton').getBoundingClientRect(), cote = cellule.getBoundingClientRect().width || 1;
        const d = Math.hypot(a.left + a.width / 2 - b.left - b.width / 2, a.top + a.height / 2 - b.top - b.height / 2) / cote;
        P.images++;
        if (d > 1.5) { P.ecarts++; P.pire = Math.max(P.pire, d); if (!P.ex) P.ex = `rondelle en ${rond.style.getPropertyValue('--tr')},${rond.style.getPropertyValue('--tc')} (${Math.round(a.left)},${Math.round(a.top)}), le point en ${point.closest('.t-jeton').style.getPropertyValue('--tr')},${point.closest('.t-jeton').style.getPropertyValue('--tc')} (${Math.round(b.left)},${Math.round(b.top)}), une case de ${cote.toFixed(0)} px ; jeton ${point.closest('.t-jeton').className} (${point.closest('.t-jeton').getAnimations().length} anim., transition ${point.closest('.t-jeton').style.transition || 'css'}), rondelle ${rond.className} (${rond.getAnimations().length} anim.)`; }
      }
    }
    requestAnimationFrame(regarder);
  };
  requestAnimationFrame(regarder);
}, { haut: FILET_HAUT, bas: FILET_BAS, col: BUT_COL });

/*
 * LE JOUEUR AUTOMATIQUE DE L'ÉCRAN DU TOUR (V37, tranche 2 : la maquette A).
 * Il fait ce qu'un pouce ferait, et il doit toucher à TOUT : une tuile choisit
 * la pièce ; le porteur tire quand il peut, monte vers le filet, passe une
 * fois sur trois ; les autres patinent, visent un adversaire collé (ses gestes
 * passent sous les tuiles) ; une case hachurée s'arme puis se joue. Quand plus
 * aucune tuile ne se touche, il finit son tour.
 */
/* Le volet (fiche, banc, fil) : fermé par défaut sur téléphone. On ne l'ouvre que pour changer de trio. */
const ouvrirVolet = async () => {
  if (await page.$('#tableModal .t-bas.ouvert')) return;
  const b = await page.$('#tableModal .t-volet-btn');
  if (b && await b.isVisible()) { await b.click(); await page.waitForTimeout(300); }
};
let gestes = 0, tours = 0, relances = 0, changements = 0, pieces = 0, occasionsDuel = 0;
let sauts = 0, armees = 0, activationsFinies = 0;
let patinsAuBouton = 0;
let activationsVues = 0;   // le une-deux ouvert à l'écran (S35) : le bouton « Tirer sur réception » est là
// LES TOURS ALTERNENT : l'adversaire joue après mon tour ; on compte les fois où il a joué juste après un de mes gestes.
let alternances = 0, gesteAvant = false;
let captureModes = false;
const vus = new Set();
const motsFin = new Set();
let passerMal = null;
let texteSurGlace = null;      // V37, tranche 2 : rien d'écrit sur la glace (JP, 18 déc.)
let enJeuVu = 0;               // des tuiles « en jeu » devant un pari
const caseDe = (rc) => `#tableModal .t-case[data-r="${rc.split(',')[0]}"][data-c="${rc.split(',')[1]}"]`;
/* LE PANNEAU NE MORD PAS SUR LE PLATEAU (S75b) : mesuré à chaque tour du joueur scripté. */
const barreSurGlace = { n: 0, pire: 0, ou: '' };
const essaisCeTour = new Map();   // les touchers d'une même tuile dans ce tour : jamais en rond
let tourVu = '';
while (tours++ < 4000) {
  if (!(await page.$('#tableModal .t-glace'))) break;
  // La loupe glisse (260 ms) : on vise quand la glace est posée, comme un pouce qui attend qu'elle s'arrête.
  if (await page.evaluate(() => (document.querySelector('#tableModal .t-glace')?.getAnimations() || []).some(a => a.playState === 'running'))) { await page.waitForTimeout(80); continue; }
  const etat = await page.evaluate(() => {
    const q = s => document.querySelector(`#tableModal ${s}`), qa = s => [...document.querySelectorAll(`#tableModal ${s}`)];
    // UNE CASE QU'ON NE PEUT PAS TOUCHER N'EST PAS UNE OPTION (S46) : l'élément au centre doit être la case elle-même.
    const touchable = e => {
      const b = e.getBoundingClientRect();
      if (!b.width || !b.height) return false;
      const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return !!t && (t === e || e.contains(t));
    };
    const cases = s => qa(s).filter(touchable).map(e => `${e.dataset.r},${e.dataset.c}`);
    const porte = qa('.t-jeton.mienne').find(e => e.querySelector('.t-rondelle'));
    const sien = qa('.t-jeton.sienne').find(e => e.querySelector('.t-rondelle'));
    const plat = q('.t-plateau'), pan = q('.t-panneau');
    return {
      suite: !!q('.t-suite'), relance: !!q('.t-relancer'), fin: !!q('.t-resultat'),
      mien: !!q('.t-finir'),
      tour: (q('.pt-temps') || {}).textContent || '',
      tuiles: qa('.t-tuile[data-tuile]').map(b => b.dataset.tuile),
      choisie: (q('.t-tuile.choisie') || {}).dataset?.tuile || null,
      porteur: porte ? porte.dataset.jeton.slice(2) : null,
      porteurAdverse: sien ? `${sien.style.getPropertyValue('--tr')},${sien.style.getPropertyValue('--tc')}` : null,
      gestes: qa('[data-geste]').map(b => ({ g: b.dataset.geste, i: b.dataset.i || '' })),
      offres: cases('.t-case.t-offre-deplacer'), paris: cases('.t-case.t-offre-pari'), cibles: cases('.t-case.t-offre-echec'),
      arme: !!q('[data-geste="arme"]'), annuler: !!q('.t-annuler'), enJeu: qa('.t-tuile.etat-enjeu').length,
      motFin: ((q('.t-ligne b') || {}).textContent || '').trim(),
      finir: (q('.t-finir') || {}).textContent || '',
      trios: !!q('.t-trios'),
      texte: (q('.t-glace') || {}).innerText?.trim() || '',
      recouvre: plat && pan ? Math.round(plat.getBoundingClientRect().bottom - pan.getBoundingClientRect().top) : 0,
    };
  });
  if (etat.recouvre > 1) { barreSurGlace.n++; barreSurGlace.pire = Math.max(barreSurGlace.pire, etat.recouvre); }
  if (etat.texte && !texteSurGlace) texteSurGlace = etat.texte.slice(0, 60);
  if (etat.enJeu) enJeuVu++;
  if (etat.fin) break;
  if (etat.suite) {
    if (etat.relance && relances < 3) { await page.click('#tableModal .t-relancer'); relances++; await page.waitForTimeout(50); }
    // LE VERDICT SE SAUTE EN TOUCHANT LA GLACE (JP : *skip automatique de message*) : une fois sur deux.
    if (sauts < 6 && dé() < 0.5) {
      // Au centre du plateau, là où le doigt tombe : la loupe peut avoir poussé la première case hors de l'écran.
      await page.click('#tableModal .t-plateau'); await page.waitForTimeout(60);
      if (await page.$('#tableModal .t-suite')) errors.push('toucher la glace pendant un jet en attente ne l\'a pas accepté');
      sauts++;
      continue;
    }
    await page.click('#tableModal .t-suite'); await page.waitForTimeout(50); continue;
  }
  if (!etat.mien) { if (gesteAvant) alternances++; gesteAvant = false; if (etat.motFin) motsFin.add(etat.motFin); await page.waitForTimeout(180); continue; }
  if (etat.tour !== tourVu) { tourVu = etat.tour; essaisCeTour.clear(); }
  for (const g of etat.gestes) vus.add(g.g);
  if (etat.gestes.some(g => g.g === 'reception')) activationsVues++;
  const geste = async quoi => {
    const g = etat.gestes.find(x => x.g === quoi);
    await page.click(g.i ? `#tableModal [data-geste="${quoi}"][data-i="${g.i}"]` : `#tableModal [data-geste="${quoi}"]`);
    gestes++; gesteAvant = true; await page.waitForTimeout(60);
  };
  // Une capture en plein match, une pièce choisie et ses gestes à l'écran : c'est ce que JP regarde.
  if (etat.choisie && etat.gestes.length >= 2 && !captureModes) {
    await page.screenshot({ path: 'scripts/smoke-table-modes.png' });
    await ouvrirVolet();
    await page.screenshot({ path: 'scripts/smoke-table-volet.png' });
    const fermer = await page.$('#tableModal .t-volet-fermer');
    if (fermer && await fermer.isVisible()) { await fermer.click(); await page.waitForTimeout(260); }
    captureModes = true;
    continue;
  }
  // Changer de trio deux fois dans le match, au début d'un tour : c'est la mécanique de fatigue.
  if (etat.trios && !etat.choisie && changements < 2 && dé() < 0.2) {
    await page.click('#tableModal .t-trios'); await page.waitForTimeout(300);
    const b = await page.$('#tableModal .t-seg button:not(.on):not([disabled])');
    if (b) { await b.click(); changements++; await page.waitForTimeout(80); }
    continue;
  }
  if (etat.arme) { await geste('arme'); armees++; continue; }
  if (etat.gestes.some(g => g.g === 'tir' || g.g === 'reception' || g.g === 'reprise')) { await geste(['tir', 'reception', 'reprise'].find(q => etat.gestes.some(g => g.g === q))); continue; }
  // Un adversaire visé : ses gestes (frapper, harponner, feinter) sont sous les tuiles ; on en joue un.
  if (etat.annuler && etat.gestes.some(g => ['echec', 'vol', 'dejouer'].includes(g.g))) {
    const choix = etat.gestes.filter(g => ['echec', 'vol', 'dejouer'].includes(g.g));
    await geste(choix[Math.floor(dé() * choix.length)].g); continue;
  }
  if (etat.annuler) { await page.click('#tableModal .t-annuler'); await page.waitForTimeout(50); continue; }
  if (etat.choisie) {
    const n = (essaisCeTour.get(etat.choisie) || 0) + 1;
    essaisCeTour.set(etat.choisie, n);
    const porte = etat.choisie === etat.porteur;
    if (n > 6) { await page.click('#tableModal .t-reposer'); await page.waitForTimeout(50); continue; }
    if (porte && etat.gestes.some(g => g.g === 'passe') && dé() < 0.35) { await geste('passe'); continue; }
    // LE DUEL SE CHERCHE EXPRÈS (S46) : le porteur adverse à portée, on le vise toujours ; un autre adversaire, une fois sur deux.
    const surPorteur = !!etat.porteurAdverse && etat.cibles.includes(etat.porteurAdverse);
    if (!porte && etat.cibles.length && (surPorteur || dé() < 0.5)) { if (surPorteur) occasionsDuel++; await page.click(caseDe(surPorteur ? etat.porteurAdverse : etat.cibles[0])); await page.waitForTimeout(50); continue; }
    // Une case hachurée s'arme au premier toucher (sa chance se lit dans la ligne), et se joue au second.
    if (etat.paris.length && dé() < 0.25) { await page.click(caseDe(etat.paris[Math.floor(dé() * etat.paris.length)])); await page.waitForTimeout(50); continue; }
    if (etat.offres.length) {
      // LE PORTEUR MONTE (S41) : la case la plus proche du filet du haut.
      let quoi = etat.offres[Math.floor(dé() * etat.offres.length)];
      if (porte) for (const rc of etat.offres) if (+rc.split(',')[0] < +quoi.split(',')[0]) quoi = rc;
      // « PATINER » PUIS UNE CASE (25 déc. 2026) : la pièce arrivée restait en mode patin, sans rien d'autre à l'écran qu'« Annuler ».
      const parLeBouton = patinsAuBouton < 4 && etat.gestes.some(g => g.g === 'patin');
      if (parLeBouton) { await geste('patin'); patinsAuBouton++; if (!(await page.$(caseDe(quoi) + '.t-offre'))) continue; }
      await page.click(caseDe(quoi)); gestes++; gesteAvant = true; await page.waitForTimeout(60);
      if (parLeBouton && await page.evaluate(() => !!document.querySelector('#tableModal .t-annuler') && !document.querySelector('#tableModal [data-geste]'))) errors.push('après « Patiner » et une case, il ne reste qu\'« Annuler » : la pièce est restée en mode patin');
      continue;
    }
    const autres = etat.gestes.filter(g => g.g !== 'patin');
    if (autres.length) { await geste(autres[Math.floor(dé() * autres.length)].g); continue; }
    await page.click('#tableModal .t-reposer'); await page.waitForTimeout(50); continue;
  }
  // AVEC LA RONDELLE, ON PREND LE PORTEUR (S75b) ; sinon la première tuile qu'on n'a pas usée.
  const libres = etat.tuiles.filter(r => (essaisCeTour.get(r) || 0) <= 6);
  if (libres.length) {
    const r = libres.includes(etat.porteur) ? etat.porteur : libres[0];
    await page.click(`#tableModal .t-tuile[data-tuile="${r}"]`); pieces++; await page.waitForTimeout(320); continue;   // la loupe glisse 260 ms
  }
  // LE TOUR D'ÉQUIPE (V37) : quand plus aucune tuile ne se touche, on finit son tour.
  if (etat.finir && etat.finir.trim() !== 'Finir mon tour') passerMal = etat.finir.trim();
  await page.click('#tableModal .t-finir'); activationsFinies++; await page.waitForTimeout(60);
}

const pointage = await page.textContent('#tableModal .pt').catch(() => '');
console.log(`   ${gestes} gestes joués, ${relances} relance(s) d'équipe, ${changements} changement(s) de trio, ${pieces} changements de pièce, ${alternances} fois l'adversaire a joué juste après mon geste, ${activationsVues} une-deux offert(s), ${activationsFinies} activation(s) finie(s) au bouton`);
if (!alternances) errors.push('l\'adversaire n\'a jamais joué après mon tour : les tours d\'équipe n\'alternent pas');
console.log(`   gestes offerts par la carte : ${[...vus].sort().join(', ') || 'aucun'}`);
/* LE TOUR SE LIT (S42, V37). JP : *je comprends définitivement pas comment se
   jouent les mains*. Pendant le tour adverse, la barre dit pourquoi le mien
   a fini ; et le bouton qui le finit dit « Finir mon tour ». */
console.log(`   fins de tour lues pendant le tour adverse : ${[...motsFin].join(' · ') || 'aucune'}`);
if (!motsFin.size) errors.push('la barre ne dit jamais pourquoi mon tour a fini pendant le tour adverse');
if (passerMal) errors.push(`le bouton qui finit le tour dit « ${passerMal} » au lieu de « Finir mon tour »`);
console.log(`   ${armees} case(s) hachurée(s) armée(s) puis jouée(s), ${sauts} verdict(s) sautés en touchant la glace, des tuiles « en jeu » ${enJeuVu} fois`);
if (!vus.has('patin') || !vus.has('passe')) errors.push(`Patiner et Passer n'ont pas tous deux été offerts : ${[...vus].join(', ')}`);
/* RIEN D'ÉCRIT SUR LA GLACE (V37, tranche 2 ; JP, 18 déc. : *pas de texte par dessus le jeu*) : lu à chaque tour du joueur scripté. */
if (texteSurGlace) errors.push(`du texte sur la glace : « ${texteSurGlace} »`);
/*
 * CE QU'ON AFFIRME, ET CE QU'ON SE CONTENTE DE RAPPORTER.
 *
 * Chaque geste de la carte a une condition : « tirer » demande de porter la
 * rondelle, le tir sur réception qu'une passe vienne de réussir, le duel d'être collé au porteur
 * adverse. Ces conditions dépendent du match, pas du code — exiger les cinq
 * à tous les coups faisait rougir le test au hasard, exactement comme
 * l'assertion sur les passes de check_table.mjs a fait rougir main.
 *
 * On affirme donc ce que le PLATEAU doit garantir quoi qu'il arrive : le
 * TIR, et le HARPONNAGE dès qu'un duel s'est ouvert, puisque là c'est nous
 * qui avons cliqué le porteur exprès. Les gestes sont NOMMÉS plutôt que
 * comptés — un compte ne dit pas lesquels manquent, et il a caché une vraie
 * cause pendant tout un chantier (voir l'assertion en bas de fichier). Le
 * reste est rapporté, pas exigé.
 *
 * ET LE PARCOURS EST DÉTERMINISTE (voir `GRAINE` en tête) : sous la graine
 * par défaut le joueur scripté voit les mêmes gestes à chaque exécution, sur
 * ce poste comme dans l'Action — vérifié en S42, où le même parcours a rendu
 * les mêmes 360 gestes et le même champion des deux côtés.
 */
/*
 * ON EXIGE CE QUE LE PLATEAU GARANTIT, ET ON NOMME LES GESTES (S42). Le
 * seuil était « au moins trois des quatre », un COMPTE qui ne disait pas
 * lesquels ; il est devenu infaisable pour une raison de jeu, pas de carte.
 *
 * ON NE FRAPPE PAS EN PLEINE COURSE (S41) : la carte n'offre « Frapper »
 * qu'à une pièce qui n'a pas patiné cette main-ci. Le joueur scripté ferme
 * sur le porteur puis ouvre le duel dans la MÊME main, donc il le demande
 * toujours au seul joueur qui ne peut pas y répondre — et depuis que la
 * main achète aussi un placement (S42), la pièce qu'il a sous la main est
 * encore plus souvent celle qui vient de patiner. Le geste reste parfaitement
 * joignable pour un humain : mesuré dans le moteur, 30 % des mains
 * défensives commencent avec une pièce qui PEUT frapper, et `check_table`
 * compte 13,9 mises en échec par équipe par match. Exiger ici qu'un
 * parcours scripté tombe dessus, ce serait une loterie — exactement ce que
 * ce fichier s'interdit.
 *
 * On exige donc les deux gestes que la carte doit offrir quoi qu'il arrive :
 * le TIR, et le HARPONNAGE dès qu'un duel s'est ouvert (le bâton, lui, ne
 * demande pas d'être à l'arrêt). Le reste est rapporté, pas exigé.
 */
// Le joueur scripté ne l'exige plus : c'est la mise en scène du tir (plus haut) qui le garantit.
if (!vus.has('tir')) console.log(`   (le joueur scripté ne s'est pas vu offrir de tir ce match-ci : vus ${[...vus].join(', ') || 'aucun'} — la mise en scène l'a éprouvé)`);
if (occasionsDuel) {
  if (!vus.has('vol')) errors.push(`le duel s'est présenté ${occasionsDuel} fois mais le geste « vol » n'a jamais été offert`);
  console.log(`   le duel épaule / bâton s'est présenté ${occasionsDuel} fois · frapper ${vus.has('echec') ? 'offert' : 'jamais offert (le porteur était fermé en pleine course)'}`);
} else {
  console.log('   aucune occasion de duel ce match-ci (le porteur adverse n\'est jamais venu à portée)');
}
console.log(`   ${pointage.replace(/\s+/g, ' ').trim()}`);
if (gestes < 15) errors.push(`seulement ${gestes} gestes joués sur le plateau : le match n'avance pas`);
{
  const P = await page.evaluate(() => window.__plateau);
  console.log(`   le pointage suit la rondelle : ${P.changements} but(s) au tableau, ${P.enAvance.length} en avance · le haut de la glace : ${P.hauts.join(', ')} px`);
  if (P.enAvance.length) errors.push(`le pointage a changé avant que la rondelle arrive : ${P.enAvance.slice(0, 3).join(' ; ')}`);
  if (P.hauts.length > 1) errors.push(`la glace a sauté pendant le match : son haut a pris ${P.hauts.join(', ')} px`);
  console.log(`   le panneau sur le plateau : ${barreSurGlace.n} fois${barreSurGlace.n ? `, jusqu'à ${barreSurGlace.pire} px` : ''}`);
  if (barreSurGlace.n) errors.push(`le panneau a couvert le plateau ${barreSurGlace.n} fois, jusqu'à ${barreSurGlace.pire} px`);
  {
    const g = await page.evaluate(() => {
      const G = window.__glisse; let jumeaux = 0, differents = 0; let ex = '';
      for (const r of G.rondelle.filter(x => /ms linear/.test(x.tr))) {
        const memeCase = G.pieces.filter(p => Math.abs(p.t - r.t) <= 1 && p.cell === r.cell);
        if (!memeCase.length) continue;   // une passe, un tir, un rebond : la rondelle voyage seule
        if (memeCase.some(p => p.tr === r.tr)) jumeaux++;
        else { differents++; if (!ex) ex = `rondelle en ${r.cell} « ${r.tr} », pièce « ${memeCase[0].tr} »`; }
      }
      return { jumeaux, differents, ex };
    });
    // À vitesse normale seulement : sous LENT, le ralenti réécrit les transitions après le jeu, et ce qu'on lit n'est plus
    // ce que le jeu a posé. C'est l'hypothèse de LENT qu'on vérifie ici, sur ce que le jeu fait.
    console.log(`   la rondelle portée glisse avec son porteur : ${g.jumeaux} glissade(s) jumelles, ${g.differents} différente(s)${LENT > 1 ? ' (sous LENT : rapporté, pas exigé)' : ''}`);
    if (LENT > 1) { /* rapporté */ } else if (g.differents) errors.push(`la rondelle portée et son porteur n'ont pas la même glissade ${g.differents} fois ; la première : ${g.ex}`);
    if (g.jumeaux < 10) errors.push(`seulement ${g.jumeaux} glissade(s) d'un porteur avec sa rondelle vue(s) : le contrôle ne contrôle rien`);
  }
  const Q = await page.evaluate(() => window.__point);
  console.log(`   le point du porteur suit la rondelle : ${Q.images} images regardées, ${Q.ecarts} avec un écart de plus d'une case et demie${Q.ecarts ? ` (jusqu'à ${Q.pire.toFixed(1)})` : ''}`);
  if (!Q.images) errors.push('le point du porteur n\'a jamais été regardé : le contrôle ne contrôle rien');
  if (Q.ecarts) errors.push(`le point du porteur a devancé la rondelle sur ${Q.ecarts} image(s), jusqu'à ${Q.pire.toFixed(1)} cases ; la première : ${Q.ex}`);
}
await page.screenshot({ path: 'scripts/smoke-table.png' });

/* ---------- rien ne déborde à 390 px ---------- */
const deborde = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
console.log(`   débordement horizontal : ${deborde} px`);
if (deborde > 1) errors.push(`le plateau déborde de ${deborde} px à 390 px`);

/* ---------- la feuille du match ----------
 * Le moteur comptait marqueurs, passeurs, mises en échec, vols et arrêts, et
 * l'écran allait droit à `fermer()` : deux des trois blocs de `resultatDe`
 * n'étaient lus par aucune ligne d'interface. « Voir le résultat » ouvre
 * maintenant la feuille, et c'est « Continuer » qui ferme.
 */
const fin = await page.$('#tableModal .t-resultat');
if (fin) {
  /*
   * LE BOUTON NE SE REMPLACE PAS (déc. 2026 ; le CI de #679 : « Element is not attached to the DOM »). Quand le tour
   * adverse finissait le match, la ligne changeait juste après que le bouton était apparu, et le réécrivait avec elle.
   * Une seconde et demie d'attente : le redessin, s'il vient, vient avant ; le bouton doit être le même, posé une fois.
   */
  await page.waitForTimeout(1500);
  const stable = await page.evaluate(b => ({ la: b.isConnected, poses: window.__resultat ? window.__resultat.poses : -1 }), fin);
  console.log(`   « Voir le résultat » : posé ${stable.poses} fois, ${stable.la ? 'toujours le même' : 'REMPLACÉ'}`);
  if (!stable.la || stable.poses !== 1) {
    console.log(`\n✗ « Voir le résultat » a été remplacé après être apparu (posé ${stable.poses} fois) : un doigt perdrait son toucher.`);
    await browser.close();
    process.exit(1);
  }
  await fin.click();
  // On DIT ce qui manque plutôt que de laisser expirer une attente : une
  // régression qui referme le match au lieu d'ouvrir la feuille rendait un
  // `TimeoutError` sur un sélecteur, illisible dans un journal d'Action.
  let ouverte = true;
  try { await page.waitForSelector('#tableModal .t-feuille', { timeout: 15000 }); }
  catch { ouverte = false; }
  if (!ouverte) {
    console.log('\n✗ « Voir le résultat » n\'ouvre pas la feuille du match.');
    await browser.close();
    process.exit(1);
  }
  const lu = await page.evaluate(() => ({
    etoiles: document.querySelectorAll('#tableModal .mt-etoiles li').length,
    cotes: document.querySelectorAll('#tableModal .tf-cote').length,
    rangees: document.querySelectorAll('#tableModal .tf-table tr').length,
    gardiens: [...document.querySelectorAll('#tableModal .mt-cmp tr')].filter(x => /Devant le filet/.test(x.textContent)).flatMap(x => [...x.querySelectorAll('td')]).filter(x => x.textContent.trim()).length,
    resume: (document.querySelector('#tableModal .mt-etoiles li') || {}).textContent || '',
    // Les lancers de l'adversaire (S75b) : la Recrue, par défaut, doit encore attaquer.
    tirsB: parseInt([...document.querySelectorAll('#tableModal .mt-cmp tr')].find(x => /Lancers/.test(x.textContent))?.lastElementChild.textContent, 10) || 0,
  }));
  console.log(`   feuille du match : ${lu.etoiles} étoile(s), ${lu.cotes} côtés, ${lu.rangees} rangées, ${lu.gardiens} gardiens · ${lu.resume.replace(/\s+/g, ' ').trim()}`);
  if (lu.cotes !== 2) errors.push(`la feuille du match montre ${lu.cotes} côté(s) au lieu de deux`);
  if (!lu.etoiles) errors.push('la feuille du match ne nomme aucune étoile');
  if (!lu.rangees) errors.push('la feuille du match ne montre aucun joueur');
  if (lu.gardiens !== 2) errors.push(`la feuille du match montre ${lu.gardiens} gardien(s) au lieu de deux`);
  console.log(`   l'adversaire (Recrue) a lancé ${lu.tirsB} fois`);
  if (lu.tirsB < 3) errors.push(`l'adversaire Recrue n'a lancé que ${lu.tirsB} fois : il n'attaque plus`);
  const deborde2 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (deborde2 > 1) errors.push(`la feuille du match déborde de ${deborde2} px à 390 px`);
  await page.click('#tableModal .t-feuille-suite');
} else await quitterTable();
await page.waitForTimeout(400);

/* ---------- le reste du tournoi ---------- */
await page.waitForSelector('#hubModal', { state: 'visible', timeout: 20000 });

/*
 * UNE RÉCOMPENSE PARMI TROIS (V38 ; JP, 21 déc. 2026, sur carte). Après ton match, l'écran du choix s'ouvre de lui-même :
 * trois cartes dans le même ordre (★ ✚ ⇄), au moins une offerte, des cibles de 44 px, rien qui déborde à 390 px. Le ✕
 * le remet à plus tard et le hub n'offre alors que « Choisir ta récompense » (on ne joue pas sans avoir choisi) ;
 * « Prendre » le ferme pour de bon, et le reste du tournoi s'en souvient (la reprise plus bas le relit).
 */
{
  let vu = true;
  try { await page.waitForSelector('#trChoix .tr-carte', { state: 'visible', timeout: 15000 }); } catch { vu = false; }
  if (!vu) errors.push('après ton match, l\'écran du choix (une récompense parmi trois) ne s\'ouvre pas');
  else {
    const c = await page.evaluate(() => {
      const cs = [...document.querySelectorAll('#trChoix .tr-carte')];
      const petites = [...document.querySelectorAll('#trChoix button')].filter(b => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).length;
      return { ordre: cs.map(x => x.dataset.choix).join(','), offertes: cs.filter(x => !x.disabled).length, petites,
        deborde: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        eux: (document.querySelector('#trChoix .tr-choix-eux') || {}).textContent || '' };
    });
    console.log(`   le choix : ${c.offertes} carte(s) offerte(s) sur 3 · ${c.eux.trim()}`);
    if (c.ordre !== 'habilete,guerir,reserviste') errors.push(`les cartes du choix ne sont pas dans l'ordre ★ ✚ ⇄ : ${c.ordre}`);
    if (c.offertes < 1) errors.push('l\'écran du choix n\'offre aucune carte');
    if (c.petites) errors.push(`${c.petites} bouton(s) du choix sous 44 px`);
    if (c.deborde > 1) errors.push(`l'écran du choix déborde de ${c.deborde} px à 390 px`);
    if (!/a pris|rien pris/.test(c.eux)) errors.push('l\'écran du choix ne dit pas ce que l\'adversaire a pris');
    if (process.env.CAPTURES) await page.screenshot({ path: `${process.env.CAPTURES}/choix-390x844.png` });
    // Couché, les trois choix et le bouton tiennent sans défiler, chacun avec son visage (31 déc. 2026).
    await page.setViewportSize({ width: 844, height: 390 });
    const couche = await page.evaluate(() => {
      const r = e => e.getBoundingClientRect(), cs = [...document.querySelectorAll('#trChoix .tr-carte')], b = r(document.querySelector('#trChoix .tr-choix-prendre'));
      return { hors: cs.filter(x => r(x).bottom > b.top || r(x).right > innerWidth).length, rangee: new Set(cs.map(x => Math.round(r(x).top))).size, bas: Math.round(b.bottom), haut: innerHeight,
        sansVisage: cs.filter(x => !x.disabled && !x.querySelector('.tr-visage img')).length };
    });
    if (couche.hors || couche.rangee !== 1 || couche.bas > couche.haut) errors.push(`couché, l'écran du choix ne tient pas : ${JSON.stringify(couche)}`);
    if (couche.sansVisage) errors.push(`${couche.sansVisage} choix sans le visage du joueur`);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('#trChoix .tr-choix-plustard');
    await page.waitForTimeout(250);
    const plusTard = await page.evaluate(() => ({ ouvert: !!document.getElementById('trChoix'), choisir: !!document.querySelector('#hubModal .hub-choisir'), jouer: !!document.querySelector('#hubModal .hub-jouer') }));
    if (plusTard.ouvert || !plusTard.choisir || plusTard.jouer) errors.push(`le ✕ du choix ne remet pas à plus tard (on pourrait jouer sans choisir) : ${JSON.stringify(plusTard)}`);
    await page.click('#hubModal .hub-choisir');
    await page.waitForSelector('#trChoix .tr-carte', { state: 'visible', timeout: 5000 });
    const offerte = await page.$('#trChoix .tr-carte:not([disabled])');
    await offerte.click();
    await page.waitForTimeout(150);
    await page.click('#trChoix .tr-choix-prendre');
    await page.waitForTimeout(300);
    const apres = await page.evaluate(() => ({ ouvert: !!document.getElementById('trChoix'), jouer: !!document.querySelector('#hubModal .hub-jouer, #hubModal .hub-suite') }));
    if (apres.ouvert || !apres.jouer) errors.push(`« Prendre » ne ferme pas le choix ou ne rend pas le match suivant : ${JSON.stringify(apres)}`);
    else console.log('   le choix : remis à plus tard, rouvert, pris');
  }
}

/*
 * UN TOURNOI EN COURS SURVIT À UN RAFRAÎCHISSEMENT. Sept matchs sur table,
 * c'est une soirée, et elle se perdait au premier rechargement.
 *
 * La reprise n'est qu'à MOITIÉ un rejeu, et c'est ce qu'on éprouve ici : les
 * matchs joués À VIDE repartent de leur graine, TON match — celui qu'on vient
 * de jouer geste par geste — est relu depuis sa feuille, puisque aucune
 * graine ne redonne tes décisions. Deux lectures le prouvent, chacune la
 * sienne : le CLASSEMENT (les matchs à vide ont rejoué pareil) et les MENEURS
 * (ta feuille est revenue entière, joueurs compris).
 */
/* LA COQUILLE (1.0, R1) : le classement et les meneurs sont des onglets internes de la Ligue. */
const aLaLigue = async cle => {
  await page.click('#navbar .navtab[data-section="ligue"]');
  await page.click(`#sousNav .soustab[data-page="${cle}"]`);
};
const litTournoi = async () => {
  await aLaLigue('classement');
  await page.waitForTimeout(250);
  const classement = (await page.textContent('#hubModal .hub-volet')).replace(/\s+/g, ' ').trim();
  await aLaLigue('meneurs');
  await page.waitForTimeout(250);
  const meneurs = (await page.textContent('#hubModal .hub-volet')).replace(/\s+/g, ' ').trim();
  const tete = (await page.textContent('#hubModal .hub-head')).replace(/\s+/g, ' ').trim();
  return { tete, classement, meneurs };
};
const avantT = await litTournoi();
const sauveT = await page.evaluate(() => {
  try {
    const brut = localStorage.getItem('cap82_partie_' + (JSON.parse(localStorage.getItem('cap82_parties') || '{}').actif)) || '';
    const d = JSON.parse(brut || '{}');
    const m = (d.tournoi && d.tournoi.matchs) || {};
    const cles = Object.keys(m);
    return {
      ko: Math.round(brut.length / 1024),
      vide: cles.filter(k => m[k] === 1).length,
      miens: cles.filter(k => m[k] !== 1).length,
      clubs: ((d.tournoi && d.tournoi.clubs) || []).length,
    };
  } catch { return { ko: 0, vide: -1, miens: -1, clubs: -1 }; }
});
if (sauveT.miens < 1) errors.push(`la sauvegarde du tournoi ne porte aucune feuille de TES matchs : ${JSON.stringify(sauveT)}`);
if (sauveT.vide < 1) errors.push(`la sauvegarde du tournoi ne marque aucun match joué à vide : ${JSON.stringify(sauveT)}`);
if (sauveT.clubs !== 5) errors.push(`la sauvegarde du tournoi porte ${sauveT.clubs} clés de clubs au lieu de cinq`);
await page.reload({ waitUntil: 'networkidle' });
let reprisT = true;
try { await page.waitForSelector('#hubModal .hub-head', { state: 'visible', timeout: 90000 }); }
catch { reprisT = false; }
if (!reprisT) {
  // On DIT ce qui manque plutôt que d'expirer trente lignes plus loin : un
  // test qui meurt sur un `TimeoutError` ne nomme pas ce qui est cassé.
  console.log('\n✗ le tournoi en cours ne survit pas à un rafraîchissement : l\'écran du tournoi ne rouvre pas.');
  await browser.close();
  process.exit(1);
}
await page.waitForTimeout(700);
// Ton choix pris avant le rafraîchissement est gardé : l'écran du choix ne revient pas le redemander.
if (await page.$('#trChoix')) errors.push('après un rafraîchissement, l\'écran du choix redemande une récompense déjà prise : la sauvegarde ne garde pas ton choix');
const apresT = await litTournoi();
if (avantT.tete !== apresT.tete) errors.push(`le tournoi ne reprend pas au même endroit : « ${avantT.tete} » puis « ${apresT.tete} »`);
else if (avantT.classement !== apresT.classement) errors.push('le classement du tournoi change après un rafraîchissement : les matchs joués à vide ne rejouent pas à l\'identique');
else if (avantT.meneurs !== apresT.meneurs) errors.push('les meneurs du tournoi changent après un rafraîchissement : la feuille de TON match n\'est pas relue');
else console.log(`   reprise du tournoi : ${apresT.tete} — ${sauveT.vide} match(s) rejoué(s), ${sauveT.miens} feuille(s) relue(s), ${sauveT.ko} ko`);

/* LES MENEURS DU TOURNOI. Le tournoi ne tenait que six nombres par club :
   rien ne s'accumulait d'un match à l'autre, donc l'ordre des matchs n'avait
   aucune importance. Le cumul se fait à l'affichage, en parcourant les matchs
   joués, et il inclut les séries. */
{
  await page.click('#navbar .navtab[data-section="ligue"]');
  const bouton = await page.$('#sousNav .soustab[data-page="meneurs"]');
  if (!bouton) errors.push('le tournoi n\'a pas d\'onglet « Meneurs »');
  else {
    await bouton.click();
    await page.waitForTimeout(300);
    const lu = await page.evaluate(() => ({
      tables: document.querySelectorAll('#hubModal .hub-volet table').length,
      rangees: document.querySelectorAll('#hubModal .hub-volet tbody tr').length,
      premier: (document.querySelector('#hubModal .hub-volet tbody tr') || {}).textContent || '',
    }));
    if (lu.tables < 2) errors.push(`les meneurs du tournoi ne montrent que ${lu.tables} tableau(x)`);
    if (!lu.rangees) errors.push('les meneurs du tournoi ne montrent aucun joueur');
    else console.log(`   meneurs du tournoi : ${lu.tables} tableaux, ${lu.rangees} rangées · ${lu.premier.replace(/\s+/g, ' ').trim()}`);
    const deborde3 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (deborde3 > 1) errors.push(`les meneurs du tournoi débordent de ${deborde3} px à 390 px`);
  }
}
// Les boutons du tournoi vivent au Club (S67 ; 1.0, R1).
await page.click('#navbar .navtab[data-section="bureau"]');
await page.waitForTimeout(250);
let tour = 0;
/*
 * UNE ÉGALITÉ AU TABLEAU EST UNE FUSILLADE, ET ELLE A UN GAGNANT (S75b). La
 * rangée d'un match nul disait « PROL. » et mettait en gras le club de
 * droite, gagnant ou non : le gagnant se lisait aux buts. Chaque rangée à
 * égalité dit « TB » et met UN club en gras.
 */
const egalites = { vues: 0, fausses: [] };
const lireEgalites = async () => {
  for (const r of await page.$$eval('#hubModal .tr-match', l => l.map(e => ({ p: e.querySelector('.tr-p')?.textContent || '', g: e.querySelectorAll('.tr-c.gagne').length })))) {
    const s = r.p.match(/(\d+) – (\d+)/);
    if (!s || s[1] !== s[2]) continue;
    egalites.vues++;
    if (!/TB/.test(r.p) || r.g !== 1) egalites.fausses.push(`${r.p.trim()} (${r.g} en gras)`);
  }
};
let recompenses = 0;
while (tour++ < 30) {
  // V38 : entre deux matchs, une récompense ; on prend la première carte offerte.
  if (await page.$('#trChoix')) {
    await page.click('#trChoix .tr-carte:not([disabled])');
    await page.click('#trChoix .tr-choix-prendre');
    recompenses++;
    await page.waitForTimeout(200);
    continue;
  }
  const choisirB = await page.$('#hubModal .hub-choisir');
  if (choisirB) { await choisirB.click(); await page.waitForTimeout(200); continue; }
  await lireEgalites();
  const sauter = await page.$('#hubModal .hub-sauter');
  if (!sauter) break;
  await sauter.click();
  await page.waitForTimeout(220);
}
console.log(`   égalités au tableau du tournoi : ${egalites.vues} vue(s), ${egalites.fausses.length} sans « TB » ou sans gagnant ; ${recompenses} récompense(s) prise(s) en chemin`);
if (egalites.fausses.length) errors.push(`une égalité au tableau ne dit pas sa fusillade : ${egalites.fausses.slice(0, 3).join(' ; ')}`);
const suite = await page.$('#hubModal .hub-suite');
if (suite) await suite.click(); else await page.click('#hubModal .hub-close');
await page.waitForSelector('#gameModal', { state: 'visible', timeout: 20000 });
const verdict = (await page.textContent('#gameModal .tr-verdict')).trim();
const rangees = await page.$$eval('#gameModal .tbl tbody tr', l => l.length);
console.log(`5. bilan : « ${verdict} » · ${rangees} rangées de tableau`);
if (!verdict) errors.push('le bilan du tournoi ne nomme pas de champion');
const tuiles = await page.$$eval('#gameModal .tr-tuiles > div', l => l.map(e => e.textContent.trim()));
if (tuiles.length !== 4 || !/^\d(?:er|e)ton rang$/.test(tuiles[0]) || !/^(?:Hors des séries|Champion|Demi-finale|Finale)/.test(tuiles[3])) errors.push(`les tuiles du bilan ne disent pas ton rang et ton parcours : ${tuiles.join(' | ')}`);
for (const [width, height] of [[844, 390], [390, 844]]) {
  await page.setViewportSize({ width, height });
  const b = await page.$eval('#tournoiNouveau', e => { const r = e.getBoundingClientRect(); return { vu: e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)), bas: r.bottom, h: r.height }; });
  if (!b.vu || b.bas > height || b.h < 44) errors.push(`« Nouvelle partie » n'est pas à l'écran du bilan à ${width} × ${height}`);
}
await page.screenshot({ path: 'scripts/smoke-table-bilan.png' });

console.log(errors.length ? `\n6. ÉCHEC — ${errors.length} erreur(s) :\n  ${errors.join('\n  ')}` : '\n6. zéro erreur console ✓');
await browser.close();
process.exit(errors.length ? 1 : 0);
