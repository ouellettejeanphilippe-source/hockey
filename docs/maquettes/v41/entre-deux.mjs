/*
 * L'ENTRE-DEUX (V41, JP, 22 déc. 2026 : « Je veux une entre deux, plus clean, mais pas nécessairement tout différent le ui »).
 * Chromium ouvre le VRAI jeu à 390 × 844, en prend l'image (« aujourd'hui »), puis retouche la même page sur place (entre-deux.css et
 * les gestes de entre-deux-retouches.mjs : raccourcir, replier, jamais redessiner) et reprend l'image (« entre-deux »).
 *   node docs/maquettes/v41/entre-deux.mjs http://localhost:PORT <dossier de travail> [écrans, ex. avant,pause,bureau,accueil]
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { jouerLaRun } from '../../../scripts/lib/run_robot.mjs';
import { figer } from '../../../js/run.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const [,, BASE, D, Q] = process.argv, ICI = 'docs/maquettes/v41', ECRANS = (Q || 'accueil,avant,pause,bureau').split(',');
fs.mkdirSync(D, { recursive: true });
import { RETOUCHES as RET, DERRIERE, LISTES } from './entre-deux-retouches.mjs';
const CSS = fs.readFileSync(`${ICI}/entre-deux.css`, 'utf8');
const LIRE = fs.readFileSync(`${ICI}/inventaire.mjs`, 'utf8').replace(/\r\n/g, '\n').match(/const lire = p => p\.evaluate\((\(\) => \{[\s\S]*?\n\})\);\n/)[1];
const b = await chromium.launch(), bilan = {};
async function neuve(calme) {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, ...(calme ? { reducedMotion: 'reduce' } : {}) })).newPage();
  p.on('pageerror', e => console.log('  ! page :', String(e).slice(0, 200)));
  await p.goto(BASE + '/'); await p.waitForSelector('#menuDepart', { state: 'visible', timeout: 60000 }); await p.waitForTimeout(1500);
  return p;
}
const clic = (p, s) => p.evaluate(q => { const e = document.querySelector(q); if (!e) throw new Error('absent : ' + q); e.click(); }, s);
async function noter(p, cle, racine) {
  await p.waitForTimeout(700);
  bilan[cle] = { avant: await p.evaluate(`(${LIRE})()`) };
  await p.screenshot({ path: `${D}/${cle}-avant.png` });
  fs.writeFileSync(`${D}/${cle}.html`, await p.evaluate(q => document.querySelector(q).outerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '<svg/>').replace(/data:[^"')]+/g, 'data:'), racine));
  if (!RET[cle]) return;
  const nu = await p.evaluate(q => document.querySelector(q).innerHTML, racine);
  const st = await p.addStyleTag({ content: CSS });
  await p.evaluate(`(${RET[cle]})(document.querySelector(${JSON.stringify(racine)}))`); await p.waitForTimeout(400);
  bilan[cle].apres = await p.evaluate(`(${LIRE})()`);
  await p.screenshot({ path: `${D}/${cle}-apres.png` });
  if (cle === 'bureau') console.log('  petits :', await p.evaluate(() => [...document.querySelectorAll('#runModal button')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 44); }).map(e => e.className + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)).join(', ')), await p.evaluate(() => [...document.querySelectorAll('#runModal *')].filter(e => e.childNodes[0]?.nodeType === 3 && getComputedStyle(e).fontSize === '13.5px').map(e => e.className + e.textContent.slice(0, 20)).join(' | ')));
  if (DERRIERE[cle]) {
    await p.evaluate(([q, h]) => { document.querySelector(q).innerHTML = h; }, [racine, nu]);
    if (cle === 'pause-match') await p.evaluate(`(${RET[cle]})(document.querySelector(${JSON.stringify(racine)}))`);
    await p.evaluate(`(${DERRIERE[cle]})(document.querySelector(${JSON.stringify(racine)}))`); await p.waitForTimeout(300);
    await p.screenshot({ path: `${D}/${cle}-derriere.png` }); await p.evaluate(() => document.querySelector('.ed-voile').remove());
  }
  if (cle.startsWith('pause')) { await st.evaluate(e => e.remove()); await p.evaluate(([q, h]) => { document.querySelector(q).innerHTML = h; }, [racine, nu]); }
}
if (ECRANS.includes('accueil')) { const p = await neuve(); await p.evaluate(() => document.querySelector('#menuDepart .placard[data-affiche="match"]').scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' })); await noter(p, 'accueil', '#menuDepart'); await p.context().close(); }
if (ECRANS.includes('avant') || ECRANS.includes('pause')) {
  const p = await neuve();
  await p.evaluate(() => { localStorage.setItem('cap82_glace', JSON.stringify({ ...JSON.parse(localStorage.getItem('cap82_glace') || '{}'), camera: '94', versLeHaut: false, periode: 60, deuxMinutes: true, uneMain: false, difficulte: 'difficile', A: { saison: '1976-77', club: 'MTL' }, B: { saison: '1976-77', club: 'BOS' } })); document.querySelector('[data-menu="glace"]').click(); });
  await p.waitForSelector('.sg-accueil', { timeout: 60000 }); await p.waitForTimeout(800);
  if (ECRANS.includes('avant')) { await noter(p, 'avant', '.sg-accueil'); const q = p; if (RET.avant) { await q.context().close(); } }
  if (ECRANS.includes('pause')) {
    let q = p;
    if (p.isClosed()) { q = await neuve(); await q.evaluate(() => { localStorage.setItem('cap82_glace', JSON.stringify({ camera: '94', periode: 60, deuxMinutes: true, uneMain: false, difficulte: 'difficile', A: { saison: '1976-77', club: 'MTL' }, B: { saison: '1976-77', club: 'BOS' } })); document.querySelector('[data-menu="glace"]').click(); }); await q.waitForSelector('.sg-accueil', { timeout: 60000 }); await q.waitForTimeout(600); }
    for (const k of ['trios', 'match']) { await clic(q, '[data-sg="avance"]'); await q.waitForSelector(`.sg-accueil[data-pas="${k}"]`); }
    await clic(q, '[data-sg="match"]'); await q.waitForSelector('.sg-canvas', { timeout: 60000 }); await q.waitForTimeout(1500);
    for (let i = 0; i < 26; i++) { await q.evaluate(() => { const r = document.querySelector('.sg-rideau:not([hidden]) [data-rideau]'); if (r) r.click(); }); await q.waitForTimeout(1000); }
    for (let i = 0; i < 20 && !(await q.$('.sg-pause:not([hidden])')); i++) { await q.evaluate(() => { const r = document.querySelector('.sg-rideau:not([hidden]) [data-rideau]'); if (r) r.click(); }); await clic(q, '.sg-haut [data-sg="pause"]'); await q.waitForTimeout(300); }
    for (const o of ['match', 'joueurs', 'trios', 'strategie', 'commandes']) { await clic(q, `.sg-pause [data-onglet="${o}"]`); await noter(q, `pause-${o}`, '.sg-pause .sg-feuille'); }
  }
  if (!p.isClosed()) await p.context().close();
}
if (ECRANS.includes('bureau')) {
  const F = `${D}/run.json`;
  if (!fs.existsSync(F)) { let save = null; const ASSEZ = new Error('assez'); await jouerLaRun('malin', 7, { beta: true, espion: (m, S) => { if (m === 'soir' && S.R.matchs.length >= 12) { save = JSON.parse(JSON.stringify(figer(S))); throw ASSEZ; } } }).catch(e => { if (e !== ASSEZ) throw e; }); fs.writeFileSync(F, JSON.stringify(save)); }
  const p = await neuve(true);
  await p.evaluate(r => { localStorage.clear(); localStorage.setItem('cap82_beta', r); }, fs.readFileSync(F, 'utf8')); await p.reload(); await p.waitForSelector('#menuDepart', { state: 'visible' }); await p.waitForTimeout(900);
  await clic(p, '#menuDepart [data-menu="beta"]'); await p.waitForSelector('#runModal .rn-plan [data-a]', { timeout: 90000 }); await p.waitForTimeout(6000);
  await noter(p, 'bureau', '#runModal'); await p.context().close();
}
fs.writeFileSync(`${D}/bilan.json`, JSON.stringify({ ...(fs.existsSync(`${D}/bilan.json`) ? JSON.parse(fs.readFileSync(`${D}/bilan.json`, 'utf8')) : {}), ...bilan }, null, 1));
for (const [k, v] of Object.entries(bilan)) console.log(k, ['avant', 'apres'].filter(x => v[x]).map(x => { const m = v[x]; return `${x} : ${m.actions} choix (${m.petites} petites), ${m.blocs} blocs, ${m.mots} mots, tailles ${Object.keys(m.tailles).join('/')}, défile ${m.defile}`; }).join(' | '));
/* Les planches : aujourd'hui et l'entre-deux, côte à côte, à 390 × 844. */
const tout = JSON.parse(fs.readFileSync(`${D}/bilan.json`, 'utf8')), img = n => 'data:image/png;base64,' + fs.readFileSync(`${D}/${n}.png`).toString('base64');
const NOM = { 'pause-match': 'Match', 'pause-commandes': 'Commandes', 'pause-joueurs': 'Joueurs', 'pause-trios': 'Trios', 'pause-strategie': 'Stratégie' };
const STYLE = `<style>body{margin:0}.pl{display:inline-block;padding:32px;background:#e9e7e2;color:#15171b;font:16px/1.5 'Segoe UI',sans-serif}h1{margin:0 0 20px;font-size:30px}.r{display:flex;gap:40px}.d{display:grid;grid-template-columns:390px 390px;gap:8px 20px}h2{margin:0;font-size:18px}h2 small{font-weight:400;color:#555;font-size:16px}img{width:390px;display:block}ul{max-width:800px;margin:22px 0 0;padding-left:20px}li{margin:5px 0}</style>`;
const pl = await (await b.newContext({ viewport: { width: 2700, height: 1400 }, deviceScaleFactor: 1.5 })).newPage();
const planche = async (nom, html) => { await pl.setContent(STYLE + `<div class="pl">${html}</div>`); await pl.waitForTimeout(300); await (await pl.$('.pl')).screenshot({ path: `${ICI}/entre-deux-${nom}.png` }); };
const nb = t => t.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»');
const dit = m => `<small>${m.actions} choix, ${m.mots} mots</small>`;
for (const [k, [titre, cles, liste]] of Object.entries(LISTES)) if (cles.every(c => tout[c]?.apres)) await planche(k, nb(`<h1>${titre}</h1><div class="r">${cles.map(c => `<div class="d"><h2>${NOM[c] ? NOM[c] + ', a' : 'A'}ujourd'hui ${dit(tout[c].avant)}</h2><h2>Entre-deux ${dit(tout[c].apres)}</h2><img src="${img(c + '-avant')}"><img src="${img(c + '-apres')}"></div>`).join('')}</div><ul>${liste.map(l => `<li>${l}</li>`).join('')}</ul>`));
if (['avant', 'pause-commandes', 'pause-match'].every(c => fs.existsSync(`${D}/${c}-derriere.png`))) await planche('derriere', `<h1>Ce qui s'ouvre d'un toucher</h1><div class="r">${[['avant', "L'avant-match, « Plus »"], ['pause-commandes', 'La pause, Commandes, « Plus »'], ['pause-match', 'La pause, « Quitter »']].map(([c, t]) => `<div><h2>${t}</h2><img style="margin-top:8px" src="${img(c + '-derriere')}"></div>`).join('')}</div>`);
await b.close();
