/*
 * Sur glace, LES MENUS DANS L'ARÉNA ET LA SAISON COURTE, dans un vrai navigateur : chaque écran s'ouvre, tient et se referme, debout et
 * couché ; une saison commence, son premier match se joue, se ferme en plein jeu, se reprend et compte ; la suite, jusqu'à la Coupe.
 *
 *   node scripts/essai_glace_saison.mjs http://localhost:8000 [dossier]     (une minute ; Playwright)
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { exiger, verdict } from './verdict.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.argv[2] || 'http://localhost:8000', DOSSIER = process.argv[3];
if (DOSSIER) mkdirSync(DOSSIER, { recursive: true });
const nav = await chromium.launch(), erreurs = [];
const choix = { periode: 60, dejaJoue: true, vibration: false, A: { saison: '1976-77', club: 'MTL' }, B: { saison: '1976-77', club: 'BOS' } };

async function une(ou, viewport) {
  const ctx = await nav.newContext({ viewport, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), p = await ctx.newPage();
  p.on('pageerror', e => erreurs.push(`${ou} : ${e.message}`));
  await ctx.addInitScript(c => { if (!localStorage.getItem('cap82_glace')) localStorage.setItem('cap82_glace', c); }, JSON.stringify(choix));
  const cl = s => p.evaluate(x => { const b = document.querySelector(x); if (!b || b.disabled) throw new Error(`pas de bouton ${x}`); b.click(); }, s);
  const sur = x => p.waitForSelector(`.sg-accueil[data-pas="${x}"]`, { timeout: 30000 });
  const lire = () => p.evaluate(() => localStorage.getItem('cap82_glace_saison')).then(JSON.parse);
  const photo = async nom => { if (DOSSIER) { await p.waitForTimeout(1200); await p.screenshot({ path: `${DOSSIER}/${ou}-${nom}.png` }); } };
  const ouvrir = async () => { await p.goto(BASE); await p.waitForSelector('[data-menu="glace"]', { state: 'attached' }); await cl('[data-menu="glace"]'); await sur('menu'); };
  // rien ne sort de l'écran, chaque bouton se touche (44 px)
  const tient = async nom => {
    const f = await p.evaluate(() => {
      const m = document.querySelector('.cd-corps'), F = [];   // couché, les trios et les règles rangent le milieu en rail (display: contents)
      for (const b of document.querySelectorAll('.sg-accueil button, .sg-accueil h2, .sg-accueil select')) {
        const r = b.getBoundingClientRect(); if (!r.width) continue;
        if (r.left < -1 || r.right > innerWidth + 1) F.push(`« ${b.textContent.trim().slice(0, 20)} » sort de l'écran`);
        if (b.scrollWidth > b.clientWidth + 1) F.push(`« ${b.textContent.trim().slice(0, 20)} » déborde`);
      }
      return getComputedStyle(m).display !== 'contents' && m.clientHeight < 80 ? ['plus de place au milieu', ...F] : F;
    });
    exiger(`${ou}, ${nom} : tout tient`, !f.length, f.join(' ; '));
    await photo(nom);
  };
  const auJeu = async () => {
    await p.waitForSelector('.sg-rideau:not([hidden]) [data-rideau]', { timeout: 30000 }); await cl('[data-rideau]');
    await p.waitForTimeout(400); await cl('[data-sg="pause"]');
  };
  // le match gardé, à une seconde de la fin, puis la page rouverte
  const presqueFini = (a, b) => p.evaluate(async ([a, b]) => {
    const { figer, degeler } = await import('/js/physique.js'), g = JSON.parse(localStorage.getItem('cap82_glace_match')), e = degeler(g.etat, () => ({}));
    Object.assign(e.match, { periode: 3, reste: 0.5, pointage: { A: a, B: b } }); g.etat = figer(e);
    globalThis.addEventListener('pagehide', () => localStorage.setItem('cap82_glace_match', JSON.stringify(g)));
  }, [a, b]);

  await ouvrir(); await tient('menu');
  exiger(`${ou} : l'aréna se peint derrière le menu`, await p.waitForSelector('.sg-fond.sg-peint', { timeout: 20000 }).then(() => true, () => false));
  await cl('[data-sg="commandes"]'); await sur('commandes'); await tient('commandes'); await cl('[data-sg="recule"]'); await sur('menu');
  await cl('[data-sg="image"]'); await sur('image'); await tient('image'); await cl('[data-sg="recule"]'); await sur('menu');
  await cl('[data-sg="entrainement"]'); await sur('lecons'); await tient('lecons'); await cl('[data-sg="recule"]'); await sur('menu');
  await cl('[data-sg="clubs"]'); await sur('clubs'); await tient('clubs');
  // changer d'équipe (JP, 30 déc. 2026 : *plus tough choisir équipe*) : les flèches sur place, puis tous les clubs, une décennie, un toucher
  const affA = () => p.evaluate(() => JSON.parse(localStorage.getItem('cap82_glace')).A), attendA = f => p.waitForFunction(f, null, { timeout: 8000 }).then(() => true, () => false);
  await cl('[data-sg="voisin"][data-cote="A"][data-v="1"]');
  exiger(`${ou} : la flèche change de club sans quitter l'écran`, await attendA(() => JSON.parse(localStorage.getItem('cap82_glace')).A.club !== 'MTL' && document.querySelector('.sg-accueil').dataset.pas === 'clubs'));
  await cl('[data-sg="choisir"]'); await sur('choix'); await tient('choix');
  exiger(`${ou} : chaque club dit sa cote`, await p.evaluate(() => [...document.querySelectorAll('.cd-grille button')].every(x => /^\d\d$/.test(x.querySelector('b').textContent))));
  await cl('[data-sg="saut"][data-focus="saut-1980"]');
  exiger(`${ou} : une décennie d'un saut, la même année de l'autre`, await attendA(() => JSON.parse(localStorage.getItem('cap82_glace')).A.saison === '1986-87'));
  await p.waitForSelector('[data-focus="saut-1980"][aria-pressed="true"]'); await cl('[data-sg="prendre"][data-v="EDM"]'); await sur('clubs');
  exiger(`${ou} : un toucher prend le club et revient`, (await affA()).club === 'EDM');
  await cl('[data-sg="choisir"]'); await sur('choix'); await cl('[data-sg="saut"][data-focus="saut-1970"]'); await p.waitForSelector('[data-focus="saut-1970"][aria-pressed="true"]'); await cl('[data-sg="prendre"][data-v="MTL"]'); await sur('clubs');
  await cl('[data-sg="regles"]'); await sur('regles'); await tient('regles'); await cl('[data-sg="recule"]'); await sur('clubs');
  await cl('[data-sg="trios"]'); await sur('trios'); await tient('trios'); await cl('[data-sg="recule"]'); await sur('clubs');
  await cl('[data-sg="recule"]'); await sur('menu');

  await cl('[data-sg="saison"]'); await sur('choix'); await tient('choix-saison');
  await cl('[data-sg="longueur"][data-v="courtes"]'); await p.waitForSelector('[data-sg="longueur"][data-v="courtes"].sg-clos');
  await cl('[data-sg="commencer-saison"]'); await sur('saison'); await tient('saison-debut');
  let S = await lire();
  exiger(`${ou} : la ligue de 1976-77 au complet, les séries courtes`, S.clubs.length === 18 && S.format.gagner.every(n => n === 2) && S.toi === 'MTL');
  await cl('[data-sg="match"]'); await auJeu(); await presqueFini(3, 1);
  await ouvrir(); await photo('menu-match-garde');
  await cl('[data-sg="reprendre"]'); await p.waitForSelector('[data-pause="reprendre"]', { timeout: 30000 }); await cl('[data-pause="reprendre"]');
  await p.waitForSelector('[data-fin="saison"]', { timeout: 60000 }); await photo('sommaire');
  S = await lire();
  exiger(`${ou} : fermé en plein match, repris, le match compte une fois dans la saison`, S.tiens.length === 1 && S.tiens[0].bp === 3 && S.tiens[0].bc === 1 && S.fiches.MTL.v === 1);
  await cl('[data-fin="saison"]'); await sur('saison'); await tient('saison-apres-un');
  exiger(`${ou} : le classement te montre`, await p.evaluate(() => document.querySelectorAll('.sg-classement .sg-toi').length === 1));
  // tes meneurs (JP, 31 déc. 2026, sur carte : « Les stats de tes joueurs ») : le match joué compte pour dix-huit patineurs et ton gardien
  await cl('[data-sg="meneurs"]'); await p.waitForSelector('.sg-meneurs'); await tient('saison-meneurs');
  exiger(`${ou} : tes meneurs, chacun un match`, S.joueurs?.compte === 1 && await p.evaluate(() => { const T = [...document.querySelectorAll('.sg-meneurs tbody')].map(b => [...b.rows].map(r => r.cells[1].textContent)); return T[0].length === 18 && T[1].length >= 1 && T.flat().every(n => n === '1'); }));
  await cl('[data-sg="meneurs"]'); await p.waitForSelector('.sg-classement');
  await cl('[data-sg="recule"]'); await sur('menu');
  const affiche = await p.evaluate(() => JSON.parse(localStorage.getItem('cap82_glace')));
  exiger(`${ou} : revenu au menu, ton match à toi n'a pas bougé`, affiche.B.club === 'BOS' && !affiche.soir);
  // la saison avancée d'un coup : dehors, en séries, puis la fin
  const avance = async (jusqua, gagne = true) => {
    await p.evaluate(async ([f, g]) => {
      const { jouerLeSoir, prochain, relireLaSaison } = await import('/js/glace-saison.js'), T = relireLaSaison(localStorage.getItem('cap82_glace_saison'));
      const la = { dehors: () => prochain(T)?.lieu === 'dehors', series: () => T.series, fin: () => T.fin }[f];
      while (!la()) jouerLeSoir(T, g ? { pour: 4, contre: 2 } : { pour: 1, contre: 2 });
      const s = JSON.stringify(T); globalThis.addEventListener('pagehide', () => localStorage.setItem('cap82_glace_saison', s));
    }, [jusqua, gagne]);
    await ouvrir(); await cl('[data-sg="saison"]'); await sur('saison'); await tient(`saison-${jusqua}${gagne ? '' : '-perdue'}`);
  };
  await avance('dehors'); await avance('series'); await avance('fin');
  exiger(`${ou} : à la fin, les trophées de ton club`, await p.evaluate(() => document.querySelectorAll('.sg-trophees li .sg-mug').length >= 1));
  exiger(`${ou} : toutes gagnées, la Coupe est à toi`, /La Coupe est à toi/.test(await p.evaluate(() => document.querySelector('.sg-prochain').innerText)));
  await cl('[data-sg="nouvelle-saison"]'); await sur('choix'); await cl('[data-sg="commencer-saison"]'); await sur('saison');
  await avance('fin', false);
  exiger(`${ou} : toutes perdues, pas de séries`, /Pas de séries/.test(await p.evaluate(() => document.querySelector('.sg-prochain').innerText)));
  await ctx.close();
}
const finir = Promise.allSettled([une('debout', { width: 390, height: 844 }), une('couché', { width: 844, height: 390 })]);
for (const r of await finir) exiger('le parcours se rend au bout', r.status === 'fulfilled', String(r.reason || '').slice(0, 300));
exiger('aucune erreur dans la page', !erreurs.length, erreurs.slice(0, 3).join(' ; '));
await nav.close();
verdict();
