/*
 * L'ARRÊT ET LA GLACE, À L'ÉCRAN (V36, docs/refonte-v36-main-lisible.md ; JP, 18 déc. 2026 : *le UI pour les cartes, c'est épouvantable
 * comme joueur* ; *pas de texte par dessus le jeu, visuel plus clean et lisible*). Chromium ouvre le match à cartes du menu (« Un match »,
 * « À cartes »), le hasard de la page semé (`GRAINE`), et suit le direct d'un arrêt à l'autre, une carte posée quand il y en a une.
 *
 *   1. SUR LA GLACE, RIEN D'ÉCRIT : à chaque instant regardé, aucun texte (une lettre, un chiffre) dans le cadre de la patinoire
 *      (`.live-glace .gl-cadre`), et aucun texte du direct posé par-dessus (la bannière d'un but glisse sous la glace) ;
 *   2. LA LIGNE DE LA GLACE PARLE : ce qui s'y passe se dit dessous (`.gl-dit`), qui fait quoi en tête ; elle garde la même
 *      hauteur d'un moment à l'autre, pour que la glace ne saute pas ;
 *   3. LA RANGÉE (tranche 2) : à chaque arrêt, les cartes qui se jouent ici, chacune par son dos lisible, deux entières au moins à l'écran ; celles
 *      qui attendent sont dans « Mon paquet », avec « Changer » (JP, 28 déc. 2026) ; aucun texte sous 12 px ;
 *   4. LES COMMANDES RESTENT À L'ÉCRAN : pendant le direct, rien ne déborde sous le bas, même quand le tableau s'allonge (l'avantage
 *      numérique) : la glace raccourcit d'autant ;
 *   5. aucune erreur de page.
 *
 * Le sort d'une carte posée se lit dans la ligne quand le direct le croise (« But · … », « Arrêt · … ») : compté, pas jugé (le
 * regard tombe entre deux échantillons).
 *
 *   node scripts/essai_arret.mjs http://localhost:8000 [dossier]     (une minute ; `ARRETS` 3, `GRAINE` essai-arret)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;

const salon = { hors: 0 };
const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
const GRAINE = process.env.GRAINE || 'essai-arret';
const ARRETS = Number(process.env.ARRETS || 3);
if (DOSSIER) fs.mkdirSync(DOSSIER, { recursive: true });

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});

/* Ce que l'œil voit de la glace à cet instant : les textes dans son cadre, les textes du direct qui le recouvrent, la ligne dessous. */
const regarder = (p, feuille = true) => p.evaluate(feuille => {
  const cadre = document.querySelector('#liveModal .live-glace .gl-cadre');
  if (!cadre || !cadre.offsetParent) return null;
  const lettre = /[\p{L}\p{N}]/u, b = cadre.getBoundingClientRect();
  const dedans = [], dessus = [];
  for (const w = document.createTreeWalker(cadre, NodeFilter.SHOW_TEXT); w.nextNode();) {
    const el = w.currentNode.parentElement;
    if (lettre.test(w.currentNode.data) && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden') dedans.push(w.currentNode.data.trim());
  }
  // Le direct, et la feuille de l'arrêt par-dessus lui (depuis la tranche 3, plus rien d'elle ne se pose sur la glace).
  for (const racine of document.querySelectorAll(feuille ? '#liveModal, #cartesModal' : '#liveModal')) for (const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT); w.nextNode();) {
    const el = w.currentNode.parentElement;
    if (!lettre.test(w.currentNode.data) || cadre.contains(el)) continue;
    const s = getComputedStyle(el); if (s.visibility === 'hidden' || Number(s.opacity) === 0) continue;
    for (const r of el.getClientRects()) if (r.width > 1 && r.height > 1 && r.left < b.right - 1 && r.right > b.left + 1 && r.top < b.bottom - 1 && r.bottom > b.top + 1) { dessus.push(`${el.className || el.tagName} « ${w.currentNode.data.trim().slice(0, 30)} »`); break; }
  }
  const dit = document.querySelector('#liveModal .gl-dit');
  return { dedans, dessus, fort: dit && dit.querySelector('strong') ? dit.querySelector('strong').textContent : '', haut: dit ? Math.round(dit.getBoundingClientRect().height) : 0 };
}, feuille);
/* Ce qui dépasse sous le bas de l'écran pendant le direct, en pixels : tel quel, puis le tableau allongé de 40 px comme le fait un avantage numérique. */
const sousLeBas = p => p.evaluate(async () => {
  const s = document.querySelector('#liveModal .live-sheet'), c = s.querySelector('.live-controls'), t = s.querySelector('.live-board'), deux = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const bas = () => Math.round(c.getBoundingClientRect().bottom - innerHeight), tel = bas();
  t.style.minHeight = `${t.getBoundingClientRect().height + 40}px`; await deux(); const long = bas();
  t.style.minHeight = ''; await deux();
  return document.querySelector('#cartesModal .feuille.moment') ? [] : [tel, long];
});
/* L'arrêt, lu à l'écran : la situation au-dessus de la glace, la feuille sous elle, l'aperçu d'une carte choisie, la ligne, chaque cible de 44 px. */
const lireLArret = () => {
  const cadre = document.querySelector('#liveModal .gl-cadre'), f = document.querySelector('#cartesModal .feuille.moment'), sit = document.querySelector('#liveModal .gl-sit');
  if (!cadre || !f) return null;
  const b = cadre.getBoundingClientRect(), dit = document.querySelector('#liveModal .gl-dit strong'), col = f.querySelector('.cj-colonne'), vu = e => !!e && e.getClientRects().length > 0;
  const cibles = [...f.querySelectorAll('button')].filter(x => x.getClientRects().length && !x.closest('.cj-grand')).map(x => [x, x.getBoundingClientRect()]).filter(([, r]) => r.width < 43.5 || r.height < 43.5).map(([x]) => x.className || x.textContent.trim());
  return { sit: sit && !sit.hidden ? sit.textContent : '', sitDessus: !!sit && sit.getBoundingClientRect().bottom <= b.top + 1, sous: f.getBoundingClientRect().top >= b.bottom - 1,
    apercu: !!document.querySelector('#liveModal .gl-jeu.apercu'), vises: document.querySelectorAll('#liveModal .gl-face.vise').length, fleche: !!document.querySelector('#liveModal .gl-fleche'),
    fort: dit ? dit.textContent : '', choisies: f.querySelectorAll('.cj-rangee .cj-carte[aria-pressed="true"]').length, cibles, deborde: f.scrollWidth > f.clientWidth + 1, haut: Math.round(b.height),
    // Les tailles (tranche 5) : la glace couchée, « Saute » plié, la colonne entre le tableau et la feuille, la largeur d'un dos, la ligne centrée.
    couchee: !cadre.classList.contains('debout'), unites: !!f.querySelector('.cj-pli, .cj-u'), pli: vu(f.querySelector('.cj-pli')) && !vu(f.querySelector('.cj-unites')), dosL: Math.round((f.querySelector('.cj-dos') || cadre).getBoundingClientRect().width),
    colonne: vu(col) ? col.querySelector('.cj-k').textContent : '', colDans: vu(col) && col.getBoundingClientRect().top >= document.querySelector('#liveModal .live-board').getBoundingClientRect().bottom - 1 && col.getBoundingClientRect().bottom <= f.getBoundingClientRect().top + 1 && col.getBoundingClientRect().right <= b.left,
    centre: getComputedStyle(document.querySelector('#liveModal .gl-dit')).textAlign };
};

async function suivre({ largeur, hauteur, arrets, nom }) {
  const page = await browser.newPage({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: 1, hasTouch: true });
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  await page.addInitScript(g => {
    let x = 2166136261;
    for (const c of String(g)) x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0;
    Math.random = () => { x = (x + 0x6D2B79F5) >>> 0; let t = x; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    try { localStorage.setItem('cap82_direct_vitesse', '2'); } catch { /* le stockage est plein */ }
  }, GRAINE);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#menuDepart', { state: 'visible', timeout: 30000 });
  await page.click('#menuDepart [data-facon="cartes"]');
  await page.click('#menuDepart [data-menu="cartes"]');
  await page.waitForSelector('#cartesModal [data-a="partir"]:not([disabled])', { timeout: 60000 });
  // Au salon, Tab à reculons ne passe pas dans la page derrière (25 déc. 2026 : six fois sur douze).
  for (let i = 0; i < 12; i++) { await page.keyboard.press('Shift+Tab'); if (!await page.evaluate(() => !!document.activeElement.closest('#cartesModal'))) salon.hors++; }
  await page.click('#cartesModal [data-a="partir"]');
  await page.waitForSelector('#liveModal .live-glace', { state: 'attached', timeout: 30000 });
  const r = { vus: 0, dedans: [], dessus: [], forts: new Set(), hauts: new Set(), sorts: [], arrets: 0, rangees: [], arret: [], choix: [], touchers: [], defait: [], repose: [], tirs: [], enjeu: [], plie: [], bas: [], tab: [] };
  const noter = v => {
    if (!v) return;
    r.vus++; r.dedans.push(...v.dedans); r.dessus.push(...v.dessus);
    if (v.fort) { r.forts.add(v.fort); r.hauts.add(v.haut); }
    if (/^(But|Arrêt|Bloquée|Pas partie|Gagnée|Ratée|Contré) · /.test(v.fort) && !r.sorts.includes(v.fort)) r.sorts.push(v.fort);
  };
  let joue = null;   // la dernière reprise : avec une carte jouée, ou sans
  for (let k = 0; k < arrets; k++) {
    // Le direct roule jusqu'à l'arrêt : un regard toutes les 150 ms ; après une carte jouée, ses cartes en jeu sous la glace (tranche 4).
    for (let t = 0; t < 400 && !(await page.$('#cartesModal .feuille.moment')); t++) {
      noter(await regarder(page, nom !== '360x640'));
      if (joue !== null && t % 3 === 0) r.enjeu.push({ carte: joue, ...(await page.evaluate(() => ({ joue: document.querySelectorAll('#liveModal .live-etat .cj-enjeu .cj-joue').length, faces: document.querySelectorAll('#liveModal .live-etat .cj-joue .cj').length,
        banc: !!document.querySelector('#liveModal .live-etat .cartes-banc'), anneau: (document.querySelector('#liveModal .cj-anneau span') || {}).textContent || null, sort: (document.querySelector('#liveModal .cj-sort') || {}).textContent || null }))) });
      await page.waitForTimeout(150);
    }
    if (!(await page.$('#cartesModal .feuille.moment'))) break;
    r.arrets++;
    await page.waitForTimeout(700);
    noter(await regarder(page, nom !== '360x640'));
    // LA RANGÉE (tranche 2) : des dos à plat, deux entiers au moins à l'écran, ta main puis les gratuites, rien sous 12 px.
    r.rangees.push(await page.evaluate(() => {
      const c = [...document.querySelectorAll('#cartesModal .cj-rangee .cj-carte')], W = innerWidth;
      const textes = [...document.querySelectorAll('#cartesModal .cj-rangee *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && /\S/.test(n.data)));
      return { n: c.length, dos: document.querySelectorAll('#cartesModal .cj-rangee .cj-dos').length, entieres: c.filter(e => { const b = e.getBoundingClientRect(); return b.left >= 0 && b.right <= W; }).length,
        ordre: [...document.querySelectorAll('#cartesModal .cj-rangee .cj-groupe')].map(g => g.classList[1]).join(','), petits: textes.filter(e => parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.textContent.trim()).slice(0, 3) };
    }));
    r.arret.push(await page.evaluate(lireLArret));
    if (DOSSIER) await page.screenshot({ path: `${DOSSIER}/arret-${nom}-${k + 1}.png` });
    // « Sur la glace » déplie les jetons sans monter sur la glace (à l'écran court, à la place de la rangée) ; retouché, il les replie.
    if (await page.$('#cartesModal .cj-pli:visible')) {
      await page.click('#cartesModal .cj-pli'); await page.waitForTimeout(300);
      r.plie.push(await page.evaluate(() => { const f = document.querySelector('#cartesModal .feuille.moment'), vu = s => !!f.querySelector(s) && f.querySelector(s).getClientRects().length > 0, c = document.querySelector('#liveModal .gl-cadre').getBoundingClientRect();
        return { jetons: f.querySelectorAll('.cj-unites .cj-u').length * vu('.cj-unites'), rangee: vu('.cj-rangee'), sous: f.getBoundingClientRect().top >= c.bottom - 1 }; }));
      if (DOSSIER) await page.screenshot({ path: `${DOSSIER}/saute-${nom}-${k + 1}.png` });
      await page.click('#cartesModal .cj-pli'); await page.waitForTimeout(300);
      r.plie[r.plie.length - 1].replie = await page.evaluate(() => !document.querySelector('#cartesModal .cj-unites').getClientRects().length && !!document.querySelector('#cartesModal .cj-rangee').getClientRects().length);
    }
    // LES DEUX TOUCHERS (tranche 3) : un toucher choisit la première carte de ta main, un second la joue, et le direct reprend ; sans carte, « Mise en jeu » seul.
    // Au premier arrêt, choisir puis Échap défait le choix ; au clavier (l'ordinateur), Entrée choisit puis joue.
    const avant = await page.$eval('#liveModal .live-temps', e => e.textContent).catch(() => '');
    // La carte choisie : une carte à durée quand l'arrêt en offre une, de ta main ou d'office (son anneau se suit après l'arrêt), sinon la première de ta main.
    const cle = await page.evaluate(() => { const l = [...document.querySelectorAll('#cartesModal .cj-groupe.main .cj-carte')], d = [...l, ...document.querySelectorAll('#cartesModal .cj-groupe.office .cj-carte')].find(e => /^Pendant .*min$/.test((e.querySelector('.cjd-qui') || {}).textContent || '')); return (d || l[0] || {}).dataset?.v || null; }), carte = cle && `#cartesModal .cj-carte[data-v="${cle}"]`;
    let n = 0;
    if (carte && !r.defait.length) {
      // AU CLAVIER, Tab reste dans la feuille et le direct sous elle (25 déc. 2026 : il quittait la feuille, puis la fenêtre) ; Maj+Tab revient à la carte.
      await page.focus(carte);
      r.tab.push(await page.evaluate(() => !!document.activeElement.closest('#cartesModal')));
      await page.keyboard.press('Tab');
      r.tab.push(await page.evaluate(() => !!document.activeElement.closest('#cartesModal .feuille')));
      await page.keyboard.press('Shift+Tab');
      r.tab.push(await page.evaluate(s => document.activeElement === document.querySelector(s), carte));
      for (let q = 0; q < 40; q++) { await page.keyboard.press('Tab'); if (!await page.evaluate(() => !!document.activeElement.closest('#cartesModal, #liveModal'))) { r.tab.push(false); break; } }
      // La rangée finit de défiler : un toucher qui l'arrête ne choisit rien (`defileAu`, js/arret.js).
      await page.focus(carte); await page.waitForTimeout(500);
      await page.click(carte); await page.waitForTimeout(300);
      r.defait.push(await page.$eval(carte, e => e.getAttribute('aria-pressed')).catch(() => '?'));
      await page.keyboard.press('Escape'); await page.waitForTimeout(250);
      r.defait.push(await page.$eval(carte, e => e.getAttribute('aria-pressed')).catch(() => '?'));
      // REPOSER AU DOIGT (les retouches de l'arrêt) : choisie, puis un toucher au milieu de la glace, hors de tout bouton : elle se repose, rien n'est joué.
      await page.click(carte); await page.waitForTimeout(300);
      r.repose.push(await page.$eval(carte, e => e.getAttribute('aria-pressed')).catch(() => '?'));
      const g = await page.$eval('#liveModal .gl-cadre', e => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }).catch(() => null);
      if (g) { await page.mouse.click(g[0], g[1]); await page.waitForTimeout(300); }
      r.repose.push(await page.$eval(carte, e => e.getAttribute('aria-pressed')).catch(() => '?'), !!(await page.$('#cartesModal .feuille.moment')));
      if (DOSSIER) await page.screenshot({ path: `${DOSSIER}/reposee-${nom}-${k + 1}.png` });
    }
    // CELLES QUI ATTENDENT (JP, 28 déc. 2026) : dans « Mon paquet », leur raison et « Changer », qui revient à l'arrêt, la page à tourner choisie ; Échap la repose.
    if (!r.attend && nom !== '1024x768') {
      await page.click('#cartesModal [data-a="main"]'); await page.waitForTimeout(300);
      const l = await page.$$eval('#cartesModal .cj-attendent li', x => x.map(e => ({ dit: e.textContent.trim().length > 0 && !!e.querySelector('b'), bouton: !!e.querySelector('[data-a="tourner"]'), haut: e.querySelector('button') ? e.querySelector('button').getBoundingClientRect().height : 44 })));
      if (DOSSIER) await page.screenshot({ path: `${DOSSIER}/paquet-${nom}-${k + 1}.png` });
      if (l.some(x => x.bouton)) {
        await page.click('#cartesModal .cj-attendent [data-a="tourner"]'); await page.waitForTimeout(300);
        r.attend = { n: l.length, dits: l.every(x => x.dit && x.haut >= 43.5), tourne: await page.$$eval('#cartesModal .cj-rangee .cj-carte[aria-pressed="true"]', x => x.map(e => e.textContent).join('|')) };
        await page.keyboard.press('Escape');
      } else await page.click('#cartesModal .feuille [data-a="fermer"]');
      await page.waitForTimeout(300);
      if (r.attend) r.attend.repose = await page.$$eval('#cartesModal .feuille.moment .cj-carte[aria-pressed="true"]', x => x.length);
    }
    if (carte) {
      if (nom === '1440x900') { await page.focus(carte); await page.keyboard.press('Enter'); } else await page.click(carte);
      n++; await page.waitForTimeout(400);
      noter(await regarder(page, nom !== '360x640'));
      r.choix.push(await page.evaluate(lireLArret));
      if (DOSSIER) await page.screenshot({ path: `${DOSSIER}/choisie-${nom}-${k + 1}.png` });
      if (await page.$(carte)) { if (nom === '1440x900') await page.keyboard.press('Enter'); else await page.click(carte); n++; }
    } else { await page.click('#cartesModal [data-a="jouer"]'); n++; }
    await page.waitForTimeout(1200);
    const ouverte = !!(await page.$('#cartesModal .feuille.moment')), apres = await page.$eval('#liveModal .live-temps', e => e.textContent).catch(() => '');
    r.touchers.push({ n, carte: !!carte, reprend: !ouverte || apres !== avant });
    joue = !!carte;
    if (!ouverte) r.bas.push(...await sousLeBas(page));
    if (DOSSIER) { await page.waitForTimeout(600); await page.screenshot({ path: `${DOSSIER}/direct-${nom}-${k + 1}.png` }); }
    // LE VERDICT D'UNE CARTE DE TIRS (les retouches de l'arrêt) : l'anneau fini, « Tirs 4–2 » sous la carte, si le prochain arrêt n'est pas venu avant.
    if (nom === '390x844' && !r.tirs.length) for (let i = 0; i < 30; i++) {
      const t = await page.$$eval('#liveModal .cj-enjeu .cj-sort', l => l.map(e => e.textContent).find(x => /^Tirs \d+–\d+/.test(x)) || null).catch(() => null);
      if (t) { r.tirs.push(t); if (DOSSIER) await page.screenshot({ path: `${DOSSIER}/verdict-tirs-${nom}.png` }); break; }
      if (await page.$('#cartesModal .feuille.moment') || !(await page.$('#liveModal .cj-enjeu .cj-anneau'))) break;
      noter(await regarder(page, true)); await page.waitForTimeout(300);
    }
  }
  await page.close();
  r.erreurs = erreurs;
  return r;
}

const tel = await suivre({ largeur: 390, hauteur: 844, arrets: ARRETS, nom: '390x844' });
exiger('le match à cartes s\'ouvre du menu et s\'arrête', tel.arrets === ARRETS, `${tel.arrets} arrêts sur ${ARRETS}, ${tel.vus} regards sur la glace`);
exiger('sur la glace, rien d\'écrit', tel.vus > 50 && !tel.dedans.length, tel.dedans.length ? [...new Set(tel.dedans)].slice(0, 5).join(' | ') : `${tel.vus} regards`);
exiger('rien d\'écrit par-dessus la glace pendant le direct', !tel.dessus.length, [...new Set(tel.dessus)].slice(0, 4).join(' | '));
exiger('la ligne sous la glace dit ce qui s\'y passe', tel.forts.size >= 5, [...tel.forts].slice(0, 4).join(' | '));
exiger('la ligne garde sa hauteur d\'un moment à l\'autre', tel.hauts.size === 1, `${[...tel.hauts].join(', ')} px`);
informer('les sorts lus dans la ligne (un tir, une carte)', tel.sorts.length ? tel.sorts.join(' | ') : 'aucun croisé');
const rangees = t => t.rangees.map(x => `${x.entieres}/${x.n} [${x.ordre}]`).join(' · ');
exiger('à l\'arrêt, la rangée : chaque carte par son dos, deux entières au moins à 390 px', tel.rangees.length && tel.rangees.every(x => x.dos === x.n && x.entieres >= Math.min(2, x.n)), rangees(tel));
exiger('dans la rangée, seulement ce qui se joue ici : ta main, puis les gratuites ; rien sous 12 px', tel.rangees.every(x => ['', 'main', 'office', 'main,office'].includes(x.ordre)) && tel.rangees.every(x => !x.petits.length), tel.rangees.flatMap(x => x.petits).join(' | '));

// L'ordinateur : la même glace, la même règle (le premier arrêt tombe à 0:00 : le direct roule après lui).
const grand = await suivre({ largeur: 1440, hauteur: 900, arrets: 2, nom: '1440x900' });
exiger('à 1440 × 900, rien d\'écrit sur la glace ni par-dessus', grand.vus > 10 && !grand.dedans.length && !grand.dessus.length, `${grand.vus} regards ${[...new Set([...grand.dedans, ...grand.dessus])].slice(0, 3).join(' | ')}`);
// L'écran court : la glace s'y couche (tranche 5) ; elle ne porte rien non plus.
const court = await suivre({ largeur: 360, hauteur: 640, arrets: 2, nom: '360x640' });
const tablette = await suivre({ largeur: 1024, hauteur: 768, arrets: 1, nom: '1024x768' });
exiger('à 360 × 640, rien d\'écrit sur la glace ni par-dessus', court.vus > 10 && !court.dedans.length && !court.dessus.length, `${court.vus} regards ${[...new Set([...court.dedans, ...court.dessus])].slice(0, 3).join(' | ')}`);
exiger('à 360 × 640 et 1440 × 900, la rangée : deux dos entiers au moins, rien sous 12 px', [...court.rangees, ...grand.rangees].every(x => x.dos === x.n && x.entieres >= Math.min(2, x.n) && !x.petits.length), `${rangees(court)} | ${rangees(grand)}`);
// LES DEUX TOUCHERS (tranche 3).
const toutes = [...tel.touchers, ...grand.touchers, ...court.touchers];
exiger('lire puis jouer une carte tient en deux touchers jusqu\'à la reprise ; sans carte, « Mise en jeu » en un', toutes.length >= 5 && toutes.every(x => x.reprend && x.n === (x.carte ? 2 : 1)),
  toutes.map(x => `${x.n}${x.carte ? '' : ' sans carte'}${x.reprend ? '' : ' (pas reparti)'}`).join(' · '));
exiger('choisir puis Échap défait le choix', tel.defait.join() === 'true,false', tel.defait.join(' → ') || 'pas de carte au premier arrêt');
exiger('au salon du match à cartes, Tab reste dans la fenêtre', salon.hors === 0, `${salon.hors} sorties`);
exiger('au clavier, Tab garde le focus dans la feuille et le direct, et Maj+Tab revient à la carte', tel.tab.length === 3 && tel.tab.every(Boolean), tel.tab.join(', ') || 'pas de carte au premier arrêt');
informer('le verdict d\'une carte de tirs, vu sous la glace', tel.tirs.join(' ; ') || 'pas vu : le prochain arrêt est venu avant la fin de son effet');
exiger('choisir puis toucher la glace repose la carte, et l\'arrêt attend toujours', tel.repose.join() === 'true,false,true', tel.repose.join(' → ') || 'pas de carte au premier arrêt');
const arrets = [...tel.arret, ...grand.arret].filter(Boolean), choix = [...tel.choix, ...grand.choix, ...court.choix].filter(Boolean);
exiger('la situation en une ligne au-dessus de la glace, la feuille sous elle (390 et 1440 px)', arrets.length >= 3 && arrets.every(a => a.sit && a.sitDessus && a.sous), arrets.map(a => `« ${a.sit.slice(0, 44)} »${a.sous ? '' : ' (la feuille couvre la glace)'}`).slice(0, 3).join(' | '));
// LES TAILLES (tranche 5). L'écran court : la glace couchée, sous la situation, la feuille sous elle ; qui saute en une ligne, qui déplie les jetons.
const ca = court.arret.filter(Boolean), ga = grand.arret.filter(Boolean), gc = grand.choix.filter(Boolean);
exiger('à 360 × 640, la glace couchée, la feuille sous elle, ses 120 px au moins', ca.length >= 2 && ca.every(a => a.couchee && a.sous && a.sitDessus && a.haut >= 120), ca.map(a => `${a.couchee ? 'couchée' : 'debout'} ${a.haut} px${a.sous ? '' : ', la feuille la couvre'}`).join(' · '));
// En désavantage ou en avantage, tes unités spéciales sautent : aucun trio à choisir, aucune ligne.
const dePlie = (t, place) => t.arret.filter(Boolean).every(a => a.pli || !a.unites) && t.plie.length >= 1 && t.plie.every(p => p.jetons >= 5 && p.rangee === !place && p.sous && p.replie);
exiger('qui saute tient en une ligne qui déplie les jetons sans couvrir la glace, et les replie ; à 360 × 640, à la place de la rangée', dePlie(court, true) && dePlie(tel, false) && dePlie(grand, false),
  [court, tel, grand].map(t => t.plie.map(p => `${p.jetons} jetons${p.rangee ? ', la rangée reste' : ''}${p.sous ? '' : ', la glace couverte'}${p.replie ? '' : ', pas replié'}`).join(' · ') || 'pas de bouton').join(' | '));
exiger('les cartes qui attendent disent quand elles se jouent dans « Mon paquet » ; « Changer » choisit la page à tourner, Échap la repose', [tel, grand, court].every(t => t.attend && t.attend.dits && /tourner la page/.test(t.attend.tourne) && t.attend.repose === 0),
  [tel, grand, court].map(t => (t.attend ? `${t.attend.n} attendent, « ${t.attend.tourne} »` : 'aucune')).join(' | '));
// La tablette couchée (26 déc. 2026) : debout, la glace n'y avait que 66 px de large à l'arrêt.
const ta = tablette.arret.filter(Boolean);
exiger('à 1024 × 768, la glace couchée, la feuille sous elle, ses 140 px au moins, la colonne à côté', ta.length >= 1 && ta.every(a => a.couchee && a.sous && a.sitDessus && a.haut >= 140 && a.colDans), ta.map(a => `${a.couchee ? 'couchée' : 'debout'} ${a.haut} px${a.sous ? '' : ', la feuille la couvre'}`).join(' · '));
exiger('à 390 × 844 et 1440 × 900, la glace debout', [...tel.arret.filter(Boolean), ...ga].every(a => !a.couchee), '');
// Le grand écran : la colonne de gauche entre le tableau et la feuille (l'arrêt, puis la carte choisie), les dos de 150 px, la ligne centrée.
exiger('à 1440 × 900, la colonne de gauche : l\'arrêt au repos, la carte choisie en entier, entre le tableau et la feuille, à côté de la glace', ga.length >= 2 && gc.length >= 1 && ga.every(a => a.colonne === 'L\'arrêt' && a.colDans) && gc.every(a => a.colonne === 'La carte choisie' && a.colDans),
  [...ga, ...gc].map(a => `« ${a.colonne} »${a.colDans ? '' : ' (hors de sa place)'}`).join(' · '));
exiger('à 1440 × 900, les dos font 150 px et la ligne de la glace est centrée ; au téléphone, 128 px et pas de colonne', ga.every(a => a.dosL === 150 && a.centre === 'center') && [...tel.arret.filter(Boolean), ...ca].every(a => a.dosL === 128 && !a.colonne),
  `${[...new Set(ga.map(a => `${a.dosL} px, ${a.centre}`))].join(' | ')} · ${[...new Set([...tel.arret.filter(Boolean), ...ca].map(a => `${a.dosL} px${a.colonne ? ', une colonne' : ''}`))].join(' | ')}`);
exiger('une carte choisie se soulève, l\'aperçu s\'allume sur la glace (son joueur, s\'il y est) et la ligne dit son chiffre', choix.length >= 3 && choix.every(a => a.choisies === 1 && a.apercu && a.fort), choix.map(a => `${a.fort} (${a.vises} allumé${a.vises > 1 ? 's' : ''}${a.fleche ? ', la flèche' : ''})`).slice(0, 4).join(' | '));
exiger('à l\'arrêt, chaque cible fait 44 px, rien ne déborde', [...arrets, ...court.arret.filter(Boolean)].every(a => !a.cibles.length && !a.deborde), [...new Set([...arrets, ...court.arret.filter(Boolean)].flatMap(a => a.cibles))].join(' | '));
// APRÈS L'ARRÊT (tranche 4) : tes cartes jouées restent, retournées, à la place du banc jusqu'au prochain arrêt ; l'anneau d'une durée suit l'horloge du direct.
const enjeu = [...tel.enjeu, ...grand.enjeu, ...court.enjeu], avec = enjeu.filter(x => x.carte), sans = enjeu.filter(x => !x.carte);
exiger('après l\'arrêt, tes cartes jouées restent, retournées (leur recto), jusqu\'au prochain arrêt', avec.length >= 5 && avec.every(x => x.joue >= 1 && x.faces === x.joue && !x.banc), `${avec.length} regards, ${avec.filter(x => x.joue >= 1).length} avec la carte · ${[...new Set(avec.map(x => x.sort || x.anneau).filter(Boolean))].slice(0, 4).join(' | ')}`);
exiger('sans carte jouée, le banc reste sous la glace', !sans.length || sans.every(x => x.banc && !x.joue), `${sans.length} regards`);
const secondes = s => { const m = String(s).match(/^(\d+):(\d\d)$/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const anneaux = avec.map(x => secondes(x.anneau)).filter(x => x != null);
if (anneaux.length >= 2) exiger('l\'anneau d\'une durée suit l\'horloge du direct', anneaux.some((x, i) => i && x < anneaux[i - 1]) && anneaux.every((x, i) => !i || x <= anneaux[i - 1] || x > anneaux[i - 1] + 30), anneaux.slice(0, 8).map(x => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`).join(' → '));
else informer('l\'anneau d\'une durée', 'aucune carte à durée jouée dans ces arrêts');
const bas = [tel, grand, court].map(x => x.bas);
exiger('pendant le direct, les commandes restent à l\'écran, même quand le tableau s\'allonge', bas[0].length >= 2 && bas.flat().every(x => x <= 0), bas.map(l => l.join(', ')).join(' | '));
const erreurs = [...tel.erreurs, ...grand.erreurs, ...court.erreurs];
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 3).join(' | '));
await browser.close();
verdict('L\'arrêt et la glace, à l\'écran');
