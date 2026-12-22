/*
 * LES ÉCRANS SIMPLES (V41, docs/refonte-v41-interfaces-simples.md ; JP, 22 déc. 2026 : « Aussi, interfaces, tous modes, plus simples,
 * a la nhl 26 »). Chromium ouvre chaque écran refait, à quatre tailles (360 × 640, 390 × 844, 844 × 390, 1280 × 800), et y tient les règles :
 *
 *   1. une seule action principale, son milieu à 80 % de la hauteur de l'écran (ou de l'affiche, au grand écran) ou plus bas ;
 *   2. neuf choix au plus ;        3. soixante mots au plus ;      4. chaque cible fait 44 px ;
 *   5. aucun texte sous 14 px, et quatre tailles au plus ;         6. des coins droits, sauf les vraies cartes ;
 *   7. rien ne défile ni ne se coupe.
 *
 * Un écran qu'une ligne ouvre (une liste, des réglages) se consulte : 2, 3 et 7 ne l'obligent pas. Et ce qui est passé « un toucher
 * plus loin » s'ouvre vraiment, au complet. Les écrans pas encore refaits (le Rogue, l'accueil, Sur table, le 82-0) ne sont pas lus ici.
 *
 *   node scripts/check_simple.mjs http://localhost:8000 [dossier]     (deux minutes ; Playwright ; `CHROMIUM` : un autre)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { exiger, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8000', DOSSIER = process.argv[3] || null;
if (DOSSIER) mkdirSync(DOSSIER, { recursive: true });
const TAILLES = [['petit', 360, 640], ['debout', 390, 844], ['couche', 844, 390], ['grand', 1280, 800]];
const b = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});

/* Ce qu'un écran montre : ses choix, ses mots, ses tailles, ses coins, ce qui dépasse. */
const lire = (p, racine) => p.evaluate(sel => {
  const F = document.querySelector(sel), W = innerWidth, H = innerHeight, R = e => e.getBoundingClientRect(), cadre = R(F.querySelector('.une') || F);
  const visible = e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && R(e).width > 1;
  const nom = e => (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 30);
  const choix = [...F.querySelectorAll('button, a[href], input, select, [role="button"]')].filter(e => visible(e) && !e.disabled);
  const tailles = {}, petits = new Set(), coupes = []; let mots = 0;
  for (const w = document.createTreeWalker(F, NodeFilter.SHOW_TEXT); w.nextNode();) {
    const t = w.currentNode.data.trim(), e = w.currentNode.parentElement;
    if (!/[\p{L}\p{N}]/u.test(t) || e.closest('.carton, option') || !visible(e)) continue;
    const px = Math.round(parseFloat(getComputedStyle(e).fontSize) * 10) / 10;
    mots += t.split(/\s+/).filter(m => /[\p{L}\p{N}]/u.test(m)).length; tailles[px] = t.slice(0, 20); if (px < 14) petits.add(`${t.slice(0, 20)} (${px})`);
    const g = document.createRange(); g.selectNodeContents(w.currentNode); const r = g.getBoundingClientRect();
    let haut = 0, bas = H, x0 = 0, x1 = W;
    for (let a = e; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowY !== 'visible') { const q = R(a); haut = Math.max(haut, q.top); bas = Math.min(bas, q.bottom); x0 = Math.max(x0, q.left); x1 = Math.min(x1, q.right); }
    if (r.top < haut - 2 || r.bottom > bas + 2 || r.left < x0 - 2 || r.right > x1 + 2) coupes.push(t.slice(0, 24));
  }
  // les morceaux d'un écran ne se marchent pas dessus : deux textes frères qui se croisent
  const T = [...F.querySelectorAll('.une-ecu, .une-n, .une-nom, .une-club small, .une-chiffres > div, .une-ligne b, .une-ligne span, .une-phrase')].filter(e => visible(e) && e.textContent + e.innerHTML).map(e => ({ e, r: R(e) })), croises = [];
  T.forEach((a, i) => T.slice(i + 1).forEach(c => { if (Math.min(a.r.right, c.r.right) - Math.max(a.r.left, c.r.left) > 3 && Math.min(a.r.bottom, c.r.bottom) - Math.max(a.r.top, c.r.top) > 3) croises.push(`${nom(a.e)} / ${nom(c.e)}`); }));
  const barres = [...F.querySelectorAll('.une-barre, .btn.go')].filter(visible).map(e => ({ mot: nom(e), y: Math.round(((R(e).top + R(e).bottom) / 2 - cadre.top) / cadre.height * 100) }));
  return { choix: choix.length, mots, tailles: Object.keys(tailles).map(Number), petits: [...petits], coupes, croises, barres,
    cibles: choix.filter(e => R(e).width < 43.5 || R(e).height < 43.5).map(e => `${nom(e)} (${Math.round(R(e).width)} × ${Math.round(R(e).height)})`),
    ronds: [...F.querySelectorAll('*')].filter(e => visible(e) && !e.closest('.carton, svg') && parseFloat(getComputedStyle(e).borderTopLeftRadius) > 0 && !/^(I|IMG)$/.test(e.tagName)).map(e => e.className || e.tagName),
    defile: [F, ...F.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 2 && /auto|scroll|hidden/.test(getComputedStyle(e).overflowY) && e.clientHeight && !e.closest('.carton')).map(e => e.className || e.tagName),
    glisse: [F, ...F.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(e).overflowX) && e.clientWidth).map(e => e.className || e.tagName) };
}, racine);
const dit = l => [...new Set(l)].slice(0, 4).join(', ');
async function juger(p, ou, racine, { consulte = false } = {}) {
  await p.waitForTimeout(250);
  const m = await lire(p, racine);
  if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/${ou.replace(/[^\p{L}\p{N}]+/gu, '-')}.png` });
  exiger(`${ou} : une action principale, au bas de l'écran`, m.barres.length === 1 && m.barres[0].y >= 80, m.barres.map(x => `${x.mot} à ${x.y} %`).join(', ') || 'aucune');
  exiger(`${ou} : des cibles de 44 px`, !m.cibles.length, dit(m.cibles));
  exiger(`${ou} : aucun texte sous 14 px, quatre tailles au plus`, !m.petits.length && m.tailles.length <= 4, dit(m.petits) || m.tailles.join(', '));
  exiger(`${ou} : des coins droits`, !m.ronds.length, dit(m.ronds));
  exiger(`${ou} : aucun texte coupé ni croisé, rien ne glisse de côté`, (consulte || !m.coupes.length) && !m.croises.length && !m.glisse.length, dit([...(consulte ? [] : m.coupes), ...m.croises, ...m.glisse]));
  if (consulte) return;
  exiger(`${ou} : neuf choix, soixante mots au plus`, m.choix <= 9 && m.mots <= 60, `${m.choix} choix, ${m.mots} mots`);
  exiger(`${ou} : tient sans défiler`, !m.defile.length, dit(m.defile));
}

/* ---------- Sur glace : la pause ---------- */
const PAUSE = '.sg-pause';
const clic = (p, s) => p.evaluate(q => { const e = document.querySelector(q); if (e) e.click(); return !!e; }, s);
const la = (p, s) => p.evaluate(q => { const e = document.querySelector(q); return !!e && e.checkVisibility(); }, s);
/* Ce que chaque ligne ouvre, au complet (rien n'est parti avec les cinq onglets du 20 décembre). */
const DERRIERE = {
  match: { lit: ['Tirs', 'Mises en échec', 'Mises en jeu', 'Avantage'], a: ['.sg-cmp', '[data-pause="auxiliaire"]'] },
  joueurs: { lit: ['OV'], a: ['[data-pause="fiche"]', '[data-pause="joueurs"]'] },
  trios: { lit: ['trio'], a: ['.sg-trio-j'] },
  strategie: { lit: [], a: ['[data-pause="strategie"]'] },
  commandes: { lit: [], a: ['[data-pause="camera"]', '[data-pause="haut"]', '[data-pause="mains"]', '[data-pause="vibration"]', '[data-pause="dessin"]', '[data-pause="regles"]'] },
};
async function ouvrirLeJeu(p, entrainement = false) {
  await p.goto(BASE); await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 60000 });
  await p.evaluate(() => { localStorage.removeItem('cap82_glace_match'); localStorage.setItem('cap82_glace', JSON.stringify({ camera: '94', periode: 300, deuxMinutes: true, uneMain: false, A: { saison: '1976-77', club: 'MTL' }, B: { saison: '1976-77', club: 'BOS' } })); document.querySelector('[data-menu="glace"]').click(); });
  await p.waitForSelector('.sg-accueil', { timeout: 60000 }); await p.waitForTimeout(400);
  if (entrainement) await clic(p, '[data-sg="entrainement"]');
  else { for (const pas of ['trios', 'match']) if (await clic(p, '[data-sg="avance"]')) await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`); await clic(p, '[data-sg="match"]'); }
  await p.waitForSelector('.sg-canvas', { timeout: 60000 });
  for (let i = 0; i < 30 && !(await la(p, PAUSE)); i++) { await clic(p, '.sg-rideau:not([hidden]) [data-rideau]'); await p.waitForTimeout(600); if (i > 2) await clic(p, '.sg-haut [data-sg="pause"]'); await p.waitForTimeout(100); }
}
for (const [t, width, height] of TAILLES) {
  const tel = t !== 'grand', ctx = await b.newContext({ viewport: { width, height }, ...(tel ? { deviceScaleFactor: 2, hasTouch: true, isMobile: true } : {}) }), p = await ctx.newPage(), erreurs = [];
  p.on('pageerror', e => erreurs.push(String(e)));
  await ouvrirLeJeu(p);
  await juger(p, `La pause ${t}`, PAUSE);
  exiger(`La pause ${t} : « Reprendre » est le premier geste`, await p.evaluate(() => document.activeElement?.dataset.pause === 'reprendre'));
  exiger(`La pause ${t} : « Quitter » loin de « Reprendre »`, await p.evaluate(() => { const R = s => document.querySelector(`.sg-pause [data-pause="${s}"]`).getBoundingClientRect(); return R('reprendre').top - R('quitter').bottom > innerHeight * 0.4; }));
  for (const [v, { lit, a }] of Object.entries(DERRIERE)) {
    const ouvre = await clic(p, `${PAUSE} [data-pause="vue"][data-v="${v}"]`);
    if (!ouvre) { exiger(`La pause ${t}, ${v} : s'ouvre d'un toucher`, false, 'aucune ligne'); continue; }
    await juger(p, `La pause ${t}, ${v}`, PAUSE, { consulte: true });
    const manque = await p.evaluate(([L, A, tactile]) => { const F = document.querySelector('.sg-pause'); return [...L.filter(m => !F.textContent.includes(m)), ...A.filter(s => !F.querySelector(s) && (tactile || !/mains|vibration/.test(s)))]; }, [lit, a, tel]);
    exiger(`La pause ${t}, ${v} : tout y est`, !manque.length, dit(manque));
    if (v === 'joueurs') { await clic(p, `${PAUSE} [data-pause="fiche"]`); exiger(`La pause ${t} : la fiche s'ouvre et se referme`, await la(p, '[data-pause="fiche-fermer"]') && await clic(p, '[data-pause="fiche-fermer"]') && await la(p, `${PAUSE} [data-pause="fiche"]`)); }
    // Échap recule d'un écran ; « Retour » aussi
    if (v === 'match') await p.keyboard.press('Escape'); else await clic(p, `${PAUSE} [data-pause="retour"]`);
    await p.waitForTimeout(120);
    exiger(`La pause ${t}, ${v} : ${v === 'match' ? 'Échap' : '« Retour »'} ramène à la une`, await la(p, `${PAUSE} [data-pause="vue"]`));
  }
  const filet = () => p.evaluate(() => document.querySelector('.sg-pause [data-pause="gardien"]')?.textContent || ''), avant = await filet();
  await clic(p, `${PAUSE} [data-pause="gardien"]`); const apres = await filet(); await clic(p, `${PAUSE} [data-pause="gardien"]`);
  exiger(`La pause ${t} : le gardien se retire et se remet d'un toucher`, /Retirer/.test(avant) && /Remettre/.test(apres) && await filet() === avant, `${avant} / ${apres}`);
  await clic(p, `${PAUSE} [data-pause="quitter"]`); await p.waitForTimeout(150);
  const demande = await la(p, `${PAUSE} [data-pause="quitter"][data-v="oui"]`);
  exiger(`La pause ${t} : « Quitter » demande d'abord`, demande);
  if (demande) {
    await juger(p, `La pause ${t}, quitter`, PAUSE);
    await clic(p, `${PAUSE} [data-pause="retour"]`); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    exiger(`La pause ${t} : à la une, Échap reprend le match`, !(await la(p, PAUSE)));
  }
  exiger(`La pause ${t} : aucune erreur de page`, !erreurs.length, dit(erreurs));
  await ctx.close();
}
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), p = await ctx.newPage();
  await ouvrirLeJeu(p, true);
  await juger(p, 'La pause de l\'entraînement', PAUSE, { consulte: true });
  await clic(p, `${PAUSE} [data-pause="quitter"]`); await p.waitForTimeout(300);
  exiger('L\'entraînement : « Quitter » part sans question', !(await la(p, '.sg-canvas')));
  await ctx.close();
}
await b.close();
verdict('Les écrans simples');
