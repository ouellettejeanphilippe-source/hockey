/*
 * CE QUE LE CRITIQUE A VU EN JOUANT SUR TABLE, À 390 × 844 (la revue du 21 déc. 2026, 4.243.0 et 4.244.0 en ligne :
 * deux matchs rapides et un tournoi). Chaque bogue qu'il a trouvé et qui se juge a sa scène ici, posée sans tirage
 * quand elle peut l'être ; chacune rougissait sur main avant la correction.
 *
 *   le tour qui finit         un raté de l'adversaire ne dit pas « Ton tour finit » : le moteur dit le camp (`finTour`),
 *                              l'écran écrit « Ton tour finit » ou « Le tour de BOS finit »
 *   la bataille               une bataille armée ne peint pas les autres tuiles « en jeu » : perdue, le tour continue
 *   la feuille                « 1 lancer », « 1 mise en échec », « 1 revirement » ; « Continuer » fait 44 px
 *   le verdict du contact     une mise en échec réussie ne se dit pas « ÉCHEC ! » (qui se lit « raté »)
 *   le repêchage              à 390 px, aucun nom de joueur coupé, ni une étiquette ni un chiffre du bandeau
 *
 *   node scripts/essai_revue_table.mjs http://localhost:8000 [dossier-de-captures]
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exiger, informer, verdict } from './verdict.mjs';
import { autoRoster, registerHiddenRatings } from '../js/sim.js';
import { equipeDeTable, nouveauMatch, eqDe, appliquerVol, appliquerEchec, iaTour, porteur } from '../js/table.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;
const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
if (DOSSIER) fs.mkdirSync(DOSSIER, { recursive: true });

/* ---------- 1. Le tour qui finit, au moteur : le raté dit son camp ---------- */
{
  const shard = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'seasons', '1976-77.json'), 'utf8'));
  const club = t => { const pool = shard.players.filter(p => p.t === t).map(p => ({ ...p })); pool.forEach(registerHiddenRatings); return autoRoster(pool); };
  const nouveau = g => nouveauMatch(equipeDeTable('MTL 1976-77', 'MTL', club('MTL'), 'A'), equipeDeTable('BOS 1976-77', 'BOS', club('BOS'), 'B'), g);
  const lus = [];
  for (const [geste, appliquer, jet] of [['harponnage', appliquerVol, { reussi: false, de: 3 }], ['mise en échec', appliquerEchec, { issue: 'rate', reussi: false, de: 3 }]]) {
    const m = nouveau(`revue-${geste}`);
    if (m.tour !== 'B') iaTour(m);
    const [x, cible] = [eqDe(m, 'B').pieces.find(p => !p.gardien && p !== porteur(m)), eqDe(m, 'A').pieces.find(p => !p.gardien)];
    appliquer(m, x, cible, jet);
    const e = m.fil.find(f => f.genre === 'rate');
    lus.push({ geste, e });
  }
  exiger('le tour qui finit : un raté de l\'adversaire porte son camp, et le moteur n\'écrit pas « Ton tour »',
    lus.every(({ e }) => e && e.finTour === 'B' && !/ton tour/i.test(e.texte)),
    lus.map(({ geste, e }) => `${geste} : ${e ? `« ${e.texte} » (${e.finTour || 'sans camp'})` : 'aucune ligne'}`).join(' · '));
}

/* ---------- 2. Le verdict du contact, à sa source ---------- */
{
  const src = fs.readFileSync(path.join(ROOT, 'js', 'plateau.js'), 'utf8');
  const mot = (src.match(/^\s*echec:\s*\['([^']+)'/m) || [])[1] || '';
  exiger('le verdict d\'une mise en échec réussie ne se dit pas « échec »', mot && !/ÉCHEC/i.test(mot), `« ${mot} »`);
}

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
const erreurs = [];
page.on('pageerror', e => erreurs.push(e.message));
const capture = async nom => { if (DOSSIER) await page.screenshot({ path: path.join(DOSSIER, `${nom}.png`) }); };

/* Ouvre le plateau sur Canadiens - Bruins 1976-77, la scène posée par `scene` (son nom, lu dans la page). */
async function ouvrir(scene) {
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.evaluate(async scene => {
    const [sim, table, logos, plateau, game] = await Promise.all([import('/js/sim.js'), import('/js/table.js'), import('/js/logos.js'), import('/js/plateau.js'), import('/js/game.js')]);
    const shard = await (await fetch('/data/seasons/1976-77.json')).json();
    const club = t => { const pool = shard.players.filter(p => p.t === t).map(p => ({ ...p })); pool.forEach(sim.registerHiddenRatings); return sim.autoRoster(pool); };
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const menu = document.getElementById('menuDepart');
    if (menu) menu.style.display = 'none';
    const T = table;
    const libre = (m, r, c) => r >= 1 && r < T.RANGS - 1 && c >= 1 && c < T.COLS - 1 && !T.surLaGlace(m).some(x => x.r === r && x.c === c) && !T.estFilet(r, c);
    const SCENES = {
      /* La bataille : la rondelle libre sur la case voisine, un adversaire collé à elle ET à ta pièce (ta pièce peut donc
         aussi le frapper : un pari qui finirait le tour). Armer la bataille ne doit pas peindre les autres « en jeu ». */
      bataille: m => {
        if (m.tour !== 'A') T.iaTour(m);
        const p = T.eqDe(m, 'A').pieces.find(x => !x.gardien && x !== T.porteur(m));
        const x = T.eqDe(m, 'B').pieces.find(y => !y.gardien && y !== T.porteur(m));
        for (let r = 3; r < T.RANGS - 3; r++) for (let c = 2; c < T.COLS - 2; c++) {
          if (![[r, c], [r, c - 1], [r - 1, c]].every(([a, b]) => libre(m, a, b))) continue;
          m.rondelle = { libre: { r, c } };
          p.r = r; p.c = c - 1; x.r = r - 1; x.c = c;
          if (T.bataillePossible(m, p, { r, c }) && T.deplacementsDe(m, p).some(v => v.r === r && v.c === c)) { window.__scene = { piece: p.role, r, c }; return; }
        }
        window.__scene = null;
      },
      /* La feuille : le match joué jusqu'au bout, et un club à un lancer, une mise en échec, un revirement. */
      feuille: m => {
        let g = 0;
        while (!m.fini && g++ < 4000) T.iaTour(m);
        Object.assign(m.A, { tirs: 1, echecs: 1, revirements: 1 });
        window.__scene = { fini: m.fini };
      },
    };
    plateau.ouvrirTable({
      A: table.equipeDeTable('MTL 1976-77', 'MTL', club('MTL'), 'A'),
      B: table.equipeDeTable('BOS 1976-77', 'BOS', club('BOS'), 'B'),
      graine: `revue-${scene}`, titre: 'Essai', sousTitre: 'La revue',
      ctx: { esc, band: logos.getTeamBand, vive: logos.couleurVive, logo: logos.getTeamLogoHtml, mug: game.headshotHtml, niveau: () => 'PRO', preparer: SCENES[scene] },
      onTermine: () => {},
    });
  }, scene);
  await page.waitForTimeout(900);
}

/* ---------- 3. La bataille armée : le tour continue, aucune tuile « en jeu » ---------- */
await ouvrir('bataille');
const sb = await page.evaluate(() => window.__scene);
if (sb) {
  await page.click(`#tableModal .t-tuile[data-tuile="${sb.piece}"]`);
  await page.waitForTimeout(250);
  await page.click(`#tableModal .t-case[data-r="${sb.r}"][data-c="${sb.c}"]`, { force: true });
  await page.waitForTimeout(300);
}
const lb = await page.evaluate(() => ({ ligne: (document.querySelector('#tableModal .t-ligne') || {}).innerText || '', enJeu: document.querySelectorAll('#tableModal .t-tuile.etat-enjeu').length }));
await capture('revue-1-bataille');
exiger('la bataille armée : « ton tour continue », et aucune autre tuile « en jeu »',
  !!sb && /Bataille/.test(lb.ligne) && /ton tour continue/.test(lb.ligne) && lb.enJeu === 0,
  sb ? `« ${lb.ligne.replace(/\s+/g, ' ').slice(0, 90)} » · ${lb.enJeu} tuile(s) en jeu` : 'la scène ne s\'est pas posée');

/* ---------- 4. La feuille : les pluriels, « Continuer » de 44 px ---------- */
await ouvrir('feuille');
await page.click('#tableModal .t-resultat').catch(() => {});
await page.waitForTimeout(400);
const lf = await page.evaluate(() => {
  const b = document.querySelector('#tableModal .t-feuille-suite');
  const r = b && b.getBoundingClientRect();
  return { chiffres: [...document.querySelectorAll('#tableModal .tf-chiffres span')].map(s => s.innerText.replace(/\s+/g, ' ').trim()), bouton: r ? [Math.round(r.width), Math.round(r.height)] : null };
});
await capture('revue-2-feuille');
const fautes = lf.chiffres.filter(t => /^[01] \S+s\b/.test(t) || /^(?:[2-9]|\d\d+) (?:lancer|revirement|mise|punition)\b(?!s)/.test(t));
exiger('la feuille : « 1 lancer », « 1 mise en échec », « 1 revirement » (le pluriel suit le nombre)', lf.chiffres.length >= 8 && !fautes.length, fautes.length ? fautes.join(' · ') : lf.chiffres.slice(0, 4).join(' · '));
exiger('la feuille : « Continuer » fait 44 px au moins', !!lf.bouton && Math.min(...lf.bouton) >= 44, lf.bouton ? `${lf.bouton[0]} × ${lf.bouton[1]} px` : 'introuvable');

/* ---------- 5. Le repêchage de Sur table, en Express, à 390 px : rien de coupé ---------- */
await page.goto('about:blank');
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await page.goto('about:blank');
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await page.evaluate(() => document.querySelector('#menuDepart .placard[data-affiche="match"]').scrollIntoView({ inline: 'center' }));
await page.waitForTimeout(500);
await page.click('#menuDepart [data-facon="table"]');
await page.waitForTimeout(300);
await page.click('#menuDepart .placard[data-affiche="match"] button.gold');
await page.waitForSelector('#partieModal [data-opt="format"] button[data-val="EXPRESS"]', { timeout: 20000 });
await page.click('#partieModal [data-opt="format"] button[data-val="EXPRESS"]');
await page.click('#npGo');
await page.waitForTimeout(1500);
const prendre = page.locator('#choixModal button:has-text("Prendre")');
if (await prendre.count()) { await prendre.first().click(); await page.waitForTimeout(1500); }
await page.waitForSelector('.pcard-nom', { timeout: 30000 });
await page.waitForTimeout(800);
const lr = await page.evaluate(() => {
  const coupe = e => e.scrollWidth > e.clientWidth + 1;
  const vus = s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length);
  return {
    noms: vus('.pcard-nom').slice(0, 10).map(e => ({ t: e.textContent.trim(), coupe: coupe(e) })),
    bandeau: vus('#dash .dash-card h3, #dash .dash-card .dash-big').map(e => ({ t: e.textContent.trim(), coupe: coupe(e) })),
  };
});
await capture('revue-3-repechage');
const nomsCoupes = lr.noms.filter(x => x.coupe), bandeauCoupe = lr.bandeau.filter(x => x.coupe);
exiger('le repêchage à 390 px : aucun nom de joueur coupé', lr.noms.length >= 3 && !nomsCoupes.length, nomsCoupes.length ? nomsCoupes.map(x => x.t).slice(0, 4).join(' · ') : `${lr.noms.length} noms entiers`);
exiger('le repêchage à 390 px : le bandeau se lit en entier (étiquettes et chiffres)', lr.bandeau.length >= 4 && !bandeauCoupe.length, (bandeauCoupe.length ? bandeauCoupe : lr.bandeau).map(x => x.t).join(' · '));

exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' · '));
informer('les scènes', 'la bataille et la feuille sur Canadiens - Bruins 1976-77 ; le repêchage en Express, Sur table');
await browser.close();
process.exit(verdict('Ce que la revue de Sur table a vu') ? 0 : 1);
