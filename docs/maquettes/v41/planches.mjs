/*
 * LES PLANCHES V41 : rend maquettes.html en PNG, et mesure les maquettes (ce qui déborde, le contraste, les cibles, les mots).
 *   node docs/maquettes/v41/planches.mjs http://localhost:PORT [dossier des captures de l'inventaire, pour refaire auj-*.webp]
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const ICI = 'docs/maquettes/v41', [BASE, CAPTURES] = process.argv.slice(2);
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1300, height: 1100 }, deviceScaleFactor: 1.5 });
p.on('pageerror', e => console.log('! page :', String(e)));
if (CAPTURES) for (const k of ['accueil-3-match', 'glace-1-clubs', 'rogue-1-bureau', 'table-5-tournoi-bureau', 'glace-6-pause-joueurs', 'rogue-2-alignement', '820-6-saison-joueurs', 'rogue-2-ligue', 'table-5-tournoi-joueurs']) {
  const url = 'data:image/png;base64,' + fs.readFileSync(`${CAPTURES}/${k}.png`).toString('base64');
  const w = await p.evaluate(async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', 0.86); }, url);
  fs.writeFileSync(`${ICI}/auj-${k}.webp`, Buffer.from(w.split(',')[1], 'base64'));
}
for (const [i, k] of ['accueil', 'glace', 'rogue', 'table', 'pause', 'pauses', 'charges'].entries()) {
  await p.goto(`${BASE}/${ICI}/maquettes.html?p=${k}`); await p.waitForSelector('body[data-pret]', { timeout: 60000 }); await p.waitForTimeout(300);
  await (await p.$('.planche')).screenshot({ path: `${ICI}/planche-${i + 1}-${k}.png` });
  console.log(k, JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.ecran')].map(E => {
    const R = e => e.getBoundingClientRect(), T = R(E), lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const fond = e => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x).backgroundColor; if (!/, 0\)$/.test(c)) return c; } return 'rgb(0,0,0)'; };
    const deborde = [], pale = [], tailles = new Set(); let mots = 0;
    for (const w = document.createTreeWalker(E, NodeFilter.SHOW_TEXT); w.nextNode();) { const t = w.currentNode.data.trim(), e = w.currentNode.parentElement; if (!t || e.closest('.carton, svg')) continue;
      tailles.add(parseFloat(getComputedStyle(e).fontSize)); mots += t.split(/\s+/).filter(m => /[\p{L}\p{N}]/u.test(m)).length; const g = document.createRange(); g.selectNodeContents(w.currentNode); const r = R(g), boite = R(e.closest('.case, .ligne, .duel > div, .principal, .second, .haut, .sur, .titre') || E);
      if (r.left < boite.left - 1 || r.right > boite.right + 1 || r.top < boite.top - 1 || r.bottom > boite.bottom + 1 || r.bottom > T.bottom) deborde.push(t);
      const [x, y] = [lum(getComputedStyle(e).color), lum(fond(e))].sort((m, n) => n - m), c = (x + 0.05) / (y + 0.05); if (c < 4.5) pale.push(`${t} ${c.toFixed(1)}`); }
    const cibles = [...E.querySelectorAll('.ligne, .case, .principal, .second, .menu, .carre, .duel > .band')];
    for (const e of E.querySelectorAll('.pousse')) if (e.scrollHeight > e.clientHeight + 2) deborde.push(`${e.className} ${e.scrollHeight}>${e.clientHeight}`);
    return { m: E.dataset.m, cibles: cibles.length, mots, petites: cibles.filter(e => R(e).height < 44 || R(e).width < 44).length, tailles: [...tailles].sort((m, n) => m - n), deborde, pale };
  }))));
}
await b.close();
