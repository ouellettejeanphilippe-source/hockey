/*
 * ÉCLAIR PAR DÉFAUT, ET LE CHOIX QUI SE GARDE (JP, 21 déc. 2026, sur carte : *Éclair par défaut*). Dans Chromium, à
 * 390 × 844, quatre appareils, chacun son stockage :
 *
 *   1. un appareil neuf : le tournoi sur table se joue en Éclair, et la ligne « Format » dit « Éclair » ;
 *   2. une sauvegarde d'avant (Complet écrit d'office, jamais choisi) : Éclair quand même ;
 *   3. toucher « Complet » : Complet, et il le reste au rechargement ;
 *   4. une sauvegarde où Complet a été choisi : Complet ; puis toucher « Éclair » le garde aussi.
 *
 * Le tournoi lui-même (les matchs d'une période, le classement, les séries) a son juge sans navigateur : `check_tournoi`.
 *
 *   node scripts/essai_eclair.mjs http://localhost:8000       (une dizaine de secondes)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { valeur } from './lib/nouvelle_partie.mjs';
import { exiger, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;
const BASE = process.argv[2] || 'http://localhost:8000';

const b = await chromium.launch();
const erreurs = [];
async function appareil(sauvegarde) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  if (sauvegarde) await ctx.addInitScript(s => { if (!sessionStorage.getItem('__pose')) { localStorage.setItem('cap82_opts', s); sessionStorage.setItem('__pose', '1'); } }, JSON.stringify(sauvegarde));
  const page = await ctx.newPage();
  page.on('pageerror', e => erreurs.push(e.message));
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  return { ctx, page };
}
/* L'écran de Sur table s'ouvre, comme au menu : sa ligne « Format » dit la préférence. */
const lire = async page => {
  const format = await page.evaluate(async () => {
    const { G, pret } = await import('/js/game.js');
    await pret;   // au titre, le jeu ne se charge pas seul (js/titre.js)
    (await import('/js/partie.js')).ouvrirNouvellePartie('TABLE');
    return G.formatTable;
  });
  return { format, dit: await valeur(page, 'taille') };
};
const toucher = page => page.evaluate(() => document.querySelector('#partieModal [data-np="taille"][data-v="1"]').click());

{
  const { ctx, page } = await appareil(null);
  const e = await lire(page);
  exiger('un appareil neuf joue le tournoi sur table en Éclair', e.format === 'ECLAIR', JSON.stringify(e));
  exiger('la ligne « Format » dit « Éclair »', e.dit === 'Éclair', JSON.stringify(e));
  await ctx.close();
}
{
  const { ctx, page } = await appareil({ formatTable: 'COMPLET', niveauTable: 'PRO' });
  const e = await lire(page);
  exiger('une sauvegarde d\'avant (Complet écrit d\'office) passe à Éclair', e.format === 'ECLAIR' && e.dit === 'Éclair', JSON.stringify(e));
  await toucher(page);
  const f = await lire(page);
  exiger('toucher « Complet » donne Complet', f.format === 'COMPLET' && f.dit === 'Complet', JSON.stringify(f));
  await page.reload({ waitUntil: 'networkidle' });
  const g = await lire(page);
  exiger('Complet choisi le reste au rechargement', g.format === 'COMPLET' && g.dit === 'Complet', JSON.stringify(g));
  await ctx.close();
}
{
  const { ctx, page } = await appareil({ formatTable: 'COMPLET', formatTableChoisi: true });
  const e = await lire(page);
  exiger('une sauvegarde où Complet a été choisi reste en Complet', e.format === 'COMPLET', JSON.stringify(e));
  await toucher(page);
  await page.reload({ waitUntil: 'networkidle' });
  const f = await lire(page);
  exiger('Éclair choisi le reste au rechargement', f.format === 'ECLAIR' && f.dit === 'Éclair', JSON.stringify(f));
  await ctx.close();
}
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 3).join(' | '));
await b.close();
process.exit(verdict('Éclair par défaut, le choix gardé') ? 0 : 1);
