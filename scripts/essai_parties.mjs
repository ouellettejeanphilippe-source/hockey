/*
 * LES PARTIES NE NAISSENT PAS TOUTES SEULES (la revue du 21 déc. 2026, jouée en ligne à 390 × 844, profil neuf). Un vrai
 * Chromium en téléphone, un profil vide, le vrai parcours :
 *
 *   1. « Un match › Sur table › Commencer », quatre fois, une nouvelle session chaque fois (l'appli qu'on rouvre) : le menu
 *      comptait « Parties · 4 », des « Le 82-0 · Repêchage » jamais touchés, et au-delà de 24 la plus vieille vraie partait.
 *      Ce qu'on exige : le menu ne compte aucune partie, et le stockage n'en garde qu'une, vide.
 *   5. Son résumé (« Repêchage · 17/6 signés · Express ») : le renfort de l'Express se comptait. Aucune case n'est à toi : 0.
 *   4. Rechargé en plein match rapide de Sur table : on tombait dans un repêchage Express jamais demandé. Le menu, et aucune
 *      partie de plus.
 *  10. Le Rogue : quitter « Le départ » par « Menu » et revenir retirait l'entraîneur « tiré pour toi », gratis. Il reste.
 *
 * (6, « +87 buts » en tête contre « Diff +88 » au bilan, se juge sans navigateur : check_prolongation.)
 *
 *   node scripts/essai_parties.mjs http://localhost:8000 [dossier]      (une à deux minutes ; captures dans le dossier)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { exiger, informer, verdict } from './verdict.mjs';
import { RAPIDE } from './lib/nouvelle_partie.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;

const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage();
const erreurs = [];
p.on('pageerror', e => erreurs.push(String(e)));
const capture = async nom => { if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/parties-${nom}.png` }); };

/* L'appli qu'on rouvre : une session neuve, le menu au départ. */
async function rouvrir() {
  await p.evaluate(() => { try { sessionStorage.clear(); } catch { /* rien */ } });
  await p.goto(BASE + '/');
  await p.waitForSelector('#menuDepart', { state: 'visible', timeout: 30000 });
}
const index = () => p.evaluate(() => JSON.parse(localStorage.getItem('cap82_parties') || '{"parties":[]}'));
const auMenu = () => p.evaluate(() => { const b = document.querySelector('#menuDepart [data-menu="parties"]'); const m = b && b.textContent.match(/(\d+)/); return m ? Number(m[1]) : 0; });
async function commencerSurTable() {
  await p.click('#menuDepart [data-facon="table"]');
  await p.click('#menuDepart .placard[data-affiche="match"] [data-menu="nouvelle"]');
  await p.waitForSelector(RAPIDE, { state: 'visible', timeout: 30000 });
}

await p.goto(BASE + '/');
// Le profil de la revue venait de jouer un 82-0 Express : le mode reste aux préférences, et c'est l'Express (son renfort
// de dix-sept cases) que « Commencer » bâtit derrière l'écran de Sur table. En Vestiaire, rien ne se voyait.
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('cap82_opts', JSON.stringify({ mode: 'EXPRESS' })); });

/* ---------- 1 et 5 : quatre « Commencer » sans rien piger ---------- */
for (let k = 0; k < 4; k++) { await rouvrir(); await commencerSurTable(); }
const resumes = (await index()).parties.map(x => x.resume && x.resume.etape).filter(Boolean);
await rouvrir();
const n = (await index()).parties.length, compte = await auMenu();
await capture('menu-apres-quatre');
exiger('quatre « Commencer » de Sur table sans piger : le menu ne compte aucune partie, le stockage en garde une seule', compte === 0 && n === 1, `« Parties · ${compte} » au menu, ${n} au stockage`);
const signes = resumes.map(r => (r.match(/(\d+)\/(\d+) signés/) || []).slice(1).map(Number)).filter(x => x.length);
exiger('son résumé compte les cases que tu signes, pas le renfort : 0 signé, jamais plus que les cases', signes.length > 0 && signes.every(([a, t]) => a === 0 && a <= t), resumes.join(' | '));

/* ---------- 4 : rechargé en plein match rapide ---------- */
await commencerSurTable();
await p.click(RAPIDE);
await p.waitForSelector('#tableModal .t-glace', { timeout: 30000 });
const avant = (await index()).parties.length;
await p.reload();
await p.waitForFunction(() => { const vis = id => { const e = document.getElementById(id); return !!e && e.checkVisibility(); }; return vis('menuDepart') || vis('game'); }, null, { timeout: 30000 });
await p.waitForTimeout(500);
const vu = await p.evaluate(() => ({ menu: !!document.getElementById('menuDepart')?.checkVisibility(), jeu: !!document.getElementById('game')?.checkVisibility(), tete: (document.getElementById('teteEtat') || {}).textContent || '' }));
await capture('recharge-match-rapide');
exiger('rechargé en plein match rapide de Sur table : le menu, pas un repêchage, et aucune partie de plus', vu.menu && !vu.jeu && (await index()).parties.length === avant && (await auMenu()) === 0, `${vu.menu ? 'le menu' : vu.jeu ? `le jeu (« ${vu.tete.trim()} »)` : 'rien'} · ${(await index()).parties.length} partie(s), ${avant} avant`);

/* ---------- 10 : le tirage du départ du Rogue ---------- */
const coach = async () => {
  await p.click('#menuDepart [data-menu="rogue"]');
  await p.waitForSelector('#runModal [data-a="prendre-coach"]', { timeout: 60000 });
  return p.locator('#runModal .rn-depart [data-coach][data-ici]').getAttribute('data-coach');
};
// « Menu » se touche une fois la scène posée (elle se redessine sous le doigt avant : `refaireQuandLibre`).
const quitterLeDepart = async () => { await p.waitForTimeout(1200); await p.tap('#runModal [data-a="quitter"]'); };
const tires = [];
for (let k = 0; k < 3; k++) {
  await rouvrir();
  tires.push(await coach());
  if (k === 0) await capture('rogue-depart');
  await quitterLeDepart();
  await p.waitForSelector('#menuDepart', { state: 'visible', timeout: 30000 });
  // une fois par le Menu sans recharger, puis en rouvrant l'appli
  if (k === 0) tires.push(await coach()), await quitterLeDepart();
}
exiger('quitter « Le départ » et revenir garde l\'entraîneur tiré pour toi', !!tires[0] && new Set(tires).size === 1, tires.join(' · '));

exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));
informer('Le parcours', `${resumes.length} résumés lus, ${tires.length} retours au départ`);
await b.close();
verdict('Les parties ne naissent pas toutes seules');
