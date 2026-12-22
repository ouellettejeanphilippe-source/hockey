/*
 * LES TROIS GESTES DESSINÉS DU PREMIER MATCH, AU VRAI DOIGT (js/glace-premiers-gestes.js ; docs/decisions.md, « Apprendre les
 * gestes »). Un Chromium en téléphone (390 × 844), des touchers envoyés au protocole de l'appareil, un navigateur neuf qui
 * choisit « Jouer » à « Ton premier match » :
 *
 *   aux boutons, Passe et Tir déplacés d'avance (js/glace-boutons.js) :
 *     la mise au jeu   avant la chute, un seul dessin, celui de la mise au jeu, sur le vrai rond Passe ; la rondelle tombée, il
 *                      part (sa réussite, l'appui à 0,1 s de la chute, se juge au moteur : `check_lecons`) ;
 *     patiner          ensuite, sans la rondelle, le dessin de patiner sur l'anneau du manche ; le pouce qui patine l'efface ;
 *     le tir           ton joueur avec la rondelle, le dessin du tir sur le vrai rond Tir ; un tir l'efface ;
 *     après            les trois réussis, plus aucun dessin ;
 *   à une main         la mise au jeu se dessine sur la glace, à la façon d'une main ;
 *   déjà joué          aucun dessin.
 *
 *   node scripts/essai_glace_premiers_gestes.mjs http://localhost:8000 [dossier]     (trois à cinq minutes ; captures)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
if (DOSSIER) mkdirSync(DOSSIER, { recursive: true });
const W = 390, H = 844;
const b = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const erreurs = [];

/* Une disposition déplacée : Passe en haut à gauche du losange, Tir en bas, l'anneau plus haut (valide à 390 × 844). */
const PLACES = { passe: { x: 0.3, y: 0.55, d: 72 }, tir: { x: 0.78, y: 0.82, d: 76 }, echec: { x: 0.86, y: 0.66, d: 64 }, changer: { x: 0.62, y: 0.66, d: 64 }, manche: { x: 0.25, y: 0.8 } };

async function ouvrir(reglages) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  p.on('pageerror', e => erreurs.push(e.message));
  const cdp = await ctx.newCDPSession(p);
  await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(r => { localStorage.removeItem('cap82_glace_match'); localStorage.setItem('cap82_glace', JSON.stringify({ periode: 300, vibration: true, camera: '94', ...r })); document.querySelector('[data-menu="glace"]').click(); }, reglages);
  await p.waitForSelector('.sg-accueil', { timeout: 30000 });
  await p.waitForTimeout(300);
  const clic = s => p.evaluate(x => document.querySelector(x).click(), s);
  for (const pas of ['trios', 'match']) { await clic('[data-sg="avance"]'); await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`, { timeout: 10000 }); }
  await clic('[data-sg="match"]');
  await p.waitForSelector('[data-sg="jouer-premier"], .sg-rideau:not([hidden]) [data-rideau]', { timeout: 30000 });
  const offre = !!(await p.$('[data-sg="jouer-premier"]'));
  if (offre) await clic('[data-sg="jouer-premier"]');
  await p.waitForSelector('.sg-rideau:not([hidden]) [data-rideau]', { timeout: 30000 });
  await clic('.sg-rideau [data-rideau]');
  const pt = (x, y) => [{ id: 1, x, y, radiusX: 6, radiusY: 6, force: 1 }];
  const D = {
    p, ctx, offre,
    async toucher(x, y, ms = 60) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x, y) }); await p.waitForTimeout(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); },
    async patiner(x, y, ms) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x, y) });
      for (let k = 1; k <= 6; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(x + 6 * k, y - 8 * k) }); await p.waitForTimeout(16); }
      await p.waitForTimeout(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    },
    geste: () => p.evaluate(() => { const g = document.querySelector('.sgp-geste:not([hidden])'); if (!g) return null; const r = g.getBoundingClientRect(); return { quoi: g.dataset.geste, x: r.x + r.width / 2, y: r.y + r.height / 2 }; }),
    rond: a => p.evaluate(s => { const r = document.querySelector(`.sg-doigt [data-doigt="${s}"]`).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, a),
    photo: async nom => { if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/${nom}.png` }); },
  };
  /* Attendre (au plus `s` s) que le dessin visible soit `quoi` ; rend ce qu'on a vu en chemin. */
  D.attendre = async (quoi, s = 30) => { const vus = new Set(); for (let k = 0; k < s * 10; k++) { const g = await D.geste(); vus.add(g ? g.quoi : '-'); if (g && g.quoi === quoi) return { g, vus }; await p.waitForTimeout(100); } return { g: null, vus }; };
  return D;
}
const pres = (a, c) => !!a && !!c && Math.hypot(a.x - c.x, a.y - c.y) < 3;

/* ---------- le premier match, aux boutons déplacés ---------- */
{
  const D = await ouvrir({ uneMain: false, boutons: { debout: PLACES, couche: null } });
  exiger('un navigateur neuf : « Ton premier match » est offert, et « Jouer » lance le match', D.offre);
  const m = await D.attendre('mej', 20);
  const passe = await D.rond('passe');
  exiger('la mise au jeu : avant la chute, un seul dessin, celui de la mise au jeu, sur le vrai rond Passe (déplacé)', !!m.g && pres(m.g, passe) && passe.x < W / 2,
    m.g ? `dessin (${Math.round(m.g.x)}, ${Math.round(m.g.y)}), Passe (${Math.round(passe.x)}, ${Math.round(passe.y)})` : `vus : ${[...m.vus].join(', ')}`);
  await D.photo('debout-mej');
  await D.toucher(passe.x, passe.y, 60);
  const apres = await D.attendre('patiner', 20);
  exiger('la rondelle tombée, le dessin de la mise au jeu part ; patiner vient ensuite, sans la rondelle', !!apres.g || apres.vus.has('tir'), `vus : ${[...apres.vus].join(', ')}`);
  if (apres.g) {
    const manche = { x: PLACES.manche.x * W, y: PLACES.manche.y * H };
    exiger('patiner : le dessin sur l\'anneau du manche (déplacé)', pres(apres.g, manche), `dessin (${Math.round(apres.g.x)}, ${Math.round(apres.g.y)}), anneau (${manche.x}, ${manche.y})`);
    await D.photo('debout-patiner');
    await D.patiner(manche.x, manche.y, 1200);
  }
  // le tir : attendre que ton joueur ait la rondelle (au plus 90 s de jeu)
  const t = await D.attendre('tir', 90);
  const tir = await D.rond('tir');
  exiger('le tir : ton joueur avec la rondelle, le dessin du tir sur le vrai rond Tir (déplacé)', !!t.g && pres(t.g, tir), t.g ? `dessin (${Math.round(t.g.x)}, ${Math.round(t.g.y)}), Tir (${Math.round(tir.x)}, ${Math.round(tir.y)})` : `vus : ${[...t.vus].join(', ')}`);
  exiger('patiner, une fois réussi, ne revient pas', !(apres.g && t.vus.has('patiner')), `vus : ${[...t.vus].join(', ')}`);
  if (t.g) {
    await D.photo('debout-tir');
    let parti = false;
    for (let k = 0; k < 6 && !parti; k++) { const g = await D.geste(); if (g && g.quoi === 'tir') { await D.toucher(tir.x, tir.y, 350); await D.p.waitForTimeout(600); } parti = !(await D.geste()); if (!parti) await D.attendre('tir', 30); }
    // les trois réussis : plus rien, 8 s
    const fin = await D.attendre('jamais', 8);
    exiger('le tir l\'efface : ni le tir ni patiner ne reviennent', ![...fin.vus].some(v => v === 'tir' || v === 'patiner'), `vus : ${[...fin.vus].join(', ')}`);
  }
  await D.ctx.close();
}
/* ---------- à une main ---------- */
{
  const D = await ouvrir({ uneMain: true });
  const m = await D.attendre('mejMain', 20);
  exiger('à une main : la mise au jeu se dessine sur la glace, à la façon d\'une main', !!m.g, `vus : ${[...m.vus].join(', ')}`);
  await D.photo('debout-une-main');
  await D.ctx.close();
}
/* ---------- déjà joué ---------- */
{
  const D = await ouvrir({ uneMain: false, dejaJoue: true, lecons: { patiner: true } });
  const vu = await D.attendre('jamais', 10);
  exiger('déjà joué (ou les leçons faites) : aucun dessin', !D.offre && [...vu.vus].every(v => v === '-'), `offre ${D.offre}, vus : ${[...vu.vus].join(', ')}`);
  await D.ctx.close();
}
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));
informer('ce qui n\'est pas joué', 'couché (La télé) : pas joué ici ; la manette et le clavier n\'ont pas de dessins');
await b.close();
verdict('Les trois gestes dessinés du premier match (Sur glace, au doigt)');
