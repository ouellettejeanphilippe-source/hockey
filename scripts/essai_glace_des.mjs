/*
 * SUR GLACE - LE DÉ, SES VERROUS ET LE CÔTÉ, AU DOIGT (21 déc. 2026 ; JP : *possible de random les deux ou juste un et
 * choisir side* ; *pouvoir bloquer année, club, décennie*). Un vrai Chromium en téléphone (390 × 844, le doigt), au pas des
 * clubs : il tient sans défiler, chaque cible fait 44 px, aucun mot n'est coupé ; le dé des deux, le dé de chaque club, chaque
 * verrou (dix tirages chacun), le club d'une franchise déménagée, le dé éteint qui le dit, le côté, « même année », D et X au
 * clavier, les verrous gardés au rechargement. L'état se lit dans l'affiche gardée (`cap82_glace`) : aucune porte de test.
 *
 *   node scripts/essai_glace_des.mjs http://localhost:8000 [dossier]       (une minute ; captures dans le dossier)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import { exiger, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;
const BASE = (process.argv[2] || 'http://localhost:8000').replace(/\/?$/, '/');
const DOSSIER = process.argv[3] || os.tmpdir();
const attendre = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  const erreurs = [], R = [];
  const ok = (mot, v) => exiger(mot, !!v);
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  p.on('pageerror', e => erreurs.push(e.message));
  const allerAuxClubs = async () => { await p.waitForSelector('.sg-accueil[data-pas="menu"]', { timeout: 30000 }); await p.locator('[data-sg="clubs"]').tap(); await p.waitForSelector('.sg-accueil[data-pas="clubs"]'); await attendre(350); };
  // les menus de l'aréna (29 déc. 2026) : le dé et les verrous d'un club sont à son écran, le côté est aux règles ; on s'y rend avant de toucher
  const seRendre = async sel => {
    const ou = await p.evaluate(() => document.querySelector('.sg-accueil').dataset.pas), k = (/data-cote="(\w)"/.exec(sel) || [])[1] || 'A';
    const veut = /"(de|verrou|meme-annee)"/.test(sel) ? 'choix' : /"cote"\]/.test(sel) ? 'regles' : 'clubs';
    if (veut === ou && (await p.locator(sel).count())) return;
    if (ou !== 'clubs') { await p.locator('.sg-tete [data-sg="recule"]').tap(); await p.waitForSelector('.sg-accueil[data-pas="clubs"]'); await attendre(250); }
    if (veut !== 'clubs') { await p.locator(veut === 'choix' ? `[data-sg="choisir"][data-cote="${k}"]` : '[data-sg="regles"]').first().tap(); await p.waitForSelector(`.sg-accueil[data-pas="${veut}"]`); await attendre(250); }
  };
  await p.goto(BASE);
  await p.evaluate(() => { localStorage.removeItem('cap82_glace_match'); localStorage.setItem('cap82_glace', JSON.stringify({ A: { saison: '1984-85', club: 'EDM' }, B: { saison: '1976-77', club: 'MTL' }, periode: 60, strategieB: null })); });
  await p.reload();
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(() => document.querySelector('[data-menu="glace"]').click());
  await allerAuxClubs();
  const lire = () => p.evaluate(() => JSON.parse(localStorage.getItem('cap82_glace')));
  const paire = async () => { const c = await lire(); return `${c.A.club} ${c.A.saison} / ${c.B.club} ${c.B.saison}`; };
  const toucher = async sel => { await seRendre(sel); await p.locator(sel).first().tap(); await attendre(350); };
  // la place : rien ne défile, chaque cible a 44 px
  const geo = await p.evaluate(() => {
    const m = document.querySelector('.sg-milieu');
    const petits = [...document.querySelectorAll('.sg-accueil button, .sg-accueil select')].filter(x => x.getClientRects().length && !x.closest('.sg-pas')).map(x => [x.dataset.focus || x.dataset.sg || x.className, Math.round(x.getBoundingClientRect().width), Math.round(x.getBoundingClientRect().height)]).filter(([, w, h]) => w < 44 || h < 44);
    return { defile: m.scrollHeight - m.clientHeight, petits };
  });
  ok(`le pas des clubs tient sans défiler (${geo.defile} px de trop)`, geo.defile <= 0);
  ok(`chaque cible fait 44 px (${JSON.stringify(geo.petits)})`, geo.petits.length === 0);
  await p.screenshot({ path: path.join(DOSSIER, 'glace-des-clubs-390.png') });
  // le dé des deux
  let avant = await paire();
  await toucher('[data-sg="hasard"]');
  let apres = await paire(); let c = await lire();
  ok(`le dé des deux change les deux (${avant} → ${apres})`, c.A.club + c.A.saison !== 'EDM1984-85' && c.B.club + c.B.saison !== 'MTL1976-77');
  // le dé d'un club garde l'autre
  avant = await lire();
  await toucher('[data-sg="de"][data-cote="B"]');
  c = await lire();
  ok(`le dé d'Eux garde ton club (${avant.A.club} ${avant.A.saison} → ${c.A.club} ${c.A.saison})`, c.A.club === avant.A.club && c.A.saison === avant.A.saison && (c.B.club !== avant.B.club || c.B.saison !== avant.B.saison));
  avant = c;
  await toucher('[data-sg="de"][data-cote="A"]');
  c = await lire();
  ok('le dé de Toi garde leur club', c.B.club === avant.B.club && c.B.saison === avant.B.saison && (c.A.club !== avant.A.club || c.A.saison !== avant.A.saison));
  // l'année tenue : un autre club de cette saison, dix fois
  await toucher('[data-sg="verrou"][data-cote="A"][data-v="annee"]');
  c = await lire(); const an = c.A.saison; let tient = true, clubs = new Set();
  for (let i = 0; i < 10; i++) { await toucher('[data-sg="de"][data-cote="A"]'); c = await lire(); tient = tient && c.A.saison === an; clubs.add(c.A.club); }
  ok(`l'année tenue (${an}) : dix tirages dans cette saison, ${clubs.size} clubs`, tient && clubs.size > 1);
  ok('Année se voit tenue', await p.evaluate(() => !!document.querySelector('[data-sg="verrou"][data-cote="A"][data-v="annee"].sg-clos[aria-pressed="true"]')));
  // la décennie enlève l'année
  await toucher('[data-sg="verrou"][data-cote="A"][data-v="decennie"]');
  c = await lire();
  ok('poser la décennie enlève l\'année', c.verrous.A.decennie && !c.verrous.A.annee);
  const dec = Math.floor(parseInt(c.A.saison) / 10) * 10; tient = true; const vus = new Set();
  for (let i = 0; i < 10; i++) { await toucher('[data-sg="de"][data-cote="A"]'); c = await lire(); tient = tient && Math.floor(parseInt(c.A.saison) / 10) * 10 === dec; vus.add(c.A.saison); }
  ok(`la décennie tenue (${dec}) : dix tirages dedans, ${vus.size} saisons`, tient && vus.size > 1);
  await toucher('[data-sg="verrou"][data-cote="A"][data-v="decennie"]');
  // le club tenu : une franchise déménagée (Québec → Colorado)
  await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('cap82_glace')); c.A = { saison: '1985-86', club: 'QUE' }; localStorage.setItem('cap82_glace', JSON.stringify(c)); });
  await p.reload();
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(() => document.querySelector('[data-menu="glace"]').click());
  await allerAuxClubs();
  await toucher('[data-sg="verrou"][data-cote="A"][data-v="club"]');
  const codes = new Set(); tient = true;
  for (let i = 0; i < 14; i++) { await toucher('[data-sg="de"][data-cote="A"]'); c = await lire(); codes.add(c.A.club); tient = tient && ['QUE', 'COL'].includes(c.A.club) && (c.A.club === 'QUE' ? parseInt(c.A.saison) <= 1994 : parseInt(c.A.saison) >= 1995); }
  ok(`le club tenu (Nordiques) : quatorze tirages dans la franchise, sous ses noms (${[...codes].join(', ')})`, tient);
  // l'année et le club : le dé s'éteint et le dit
  await toucher('[data-sg="verrou"][data-cote="A"][data-v="annee"]');
  const eteint = await p.evaluate(() => { const b = document.querySelector('[data-sg="de"][data-cote="A"]'); return [b.disabled, b.textContent]; });
  ok(`l'année et le club tenus : le dé s'éteint (« ${eteint[1]} »)`, eteint[0] && /Rien à tirer/.test(eteint[1]));
  const coupes = async () => p.evaluate(() => [...document.querySelectorAll('.sg-verrou, .sg-lien')].filter(x => x.scrollWidth > x.clientWidth + 0.5).map(x => x.textContent));
  ok(`aucun mot coupé, Année et Club tenus (${JSON.stringify(await coupes())})`, (await coupes()).length === 0);
  await p.screenshot({ path: path.join(DOSSIER, 'glace-des-verrous-390.png') });
  await toucher('[data-sg="verrou"][data-cote="A"][data-v="decennie"]');
  ok(`aucun mot coupé, Club et Décennie tenus (${JSON.stringify(await coupes())})`, (await coupes()).length === 0);
  await toucher('[data-sg="verrou"][data-cote="A"][data-v="annee"]');
  // le côté
  avant = await lire();
  await toucher('[data-sg="cote"]');
  c = await lire();
  ok(`changer de côté : Toi passe à ${c.A.club} ${c.A.saison}, ses verrous suivent le club`, c.A.club === avant.B.club && c.A.saison === avant.B.saison && c.B.club === avant.A.club && c.verrous.B.annee && c.verrous.B.club && !c.verrous.A.club);
  await toucher('[data-sg="cote"]');
  for (const v of ['annee', 'club']) await toucher(`[data-sg="verrou"][data-cote="A"][data-v="${v}"]`);
  // même année
  await toucher('[data-sg="meme-annee"]');
  c = await lire();
  ok(`même année : les deux dans ${c.A.saison}`, c.memeAnnee && c.A.saison === c.B.saison);
  tient = true;
  for (let i = 0; i < 6; i++) { await toucher('[data-sg="hasard"]'); c = await lire(); tient = tient && c.A.saison === c.B.saison && c.A.club !== c.B.club; }
  ok(`même année : six tirages des deux, toujours une saison commune, deux clubs (${c.A.club}, ${c.B.club} ${c.A.saison})`, tient);
  await toucher('[data-sg="de"][data-cote="B"]'); c = await lire();
  ok('même année : le dé d\'Eux tire dans ta saison', c.A.saison === c.B.saison);
  await toucher('[data-sg="annee"][data-cote="A"][data-v="1"]'); c = await lire();
  ok(`même année : ta saison tourne, la leur suit (${c.A.saison} / ${c.B.saison})`, c.A.saison === c.B.saison);
  await p.screenshot({ path: path.join(DOSSIER, 'glace-des-meme-annee-390.png') });
  // le clavier : D sur ta plaque, X le côté
  avant = await lire();
  await seRendre('[data-sg="hasard"]'); await p.focus('[data-focus="club-B"]'); await p.keyboard.press('d'); await attendre(400); c = await lire();
  ok('D sur leur plaque : leur dé seulement', c.A.club === avant.A.club && c.A.saison === avant.A.saison && (c.B.club !== avant.B.club));
  avant = c; await p.keyboard.press('x'); await attendre(400); c = await lire();
  ok('X : changer de côté', c.A.club === avant.B.club && c.B.club === avant.A.club);
  // les verrous se gardent d'un match à l'autre (relu au rechargement)
  await toucher('[data-sg="verrou"][data-cote="B"][data-v="decennie"]');
  await p.reload();
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(() => document.querySelector('[data-menu="glace"]').click());
  await allerAuxClubs();
  await seRendre('[data-sg="verrou"][data-cote="B"]');
  ok('les verrous et « même année » se gardent', await p.evaluate(() => !!document.querySelector('[data-sg="verrou"][data-cote="B"][data-v="decennie"].sg-clos') && !!document.querySelector('[data-sg="meme-annee"].sg-clos')));
  exiger('aucune erreur de page', erreurs.length === 0, erreurs.join(' | '));
  await b.close();
  verdict('Le dé de Sur glace, au doigt');
})();
