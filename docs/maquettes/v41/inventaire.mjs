/*
 * L'INVENTAIRE DES ÉCRANS (V41, docs/refonte-v41-interfaces-simples.md). Chromium ouvre chaque écran de chaque mode à
 * 390 × 844, en prend une image et compte ce qu'on y voit sans défiler : les actions touchables, les blocs, les mots, les
 * tailles de texte, le bouton principal et sa place, les cibles sous 44 px, les mots sous 12 px, ce qui défile encore.
 * Un outil de mesure du devis, pas un juge : il ne rend aucun verdict.
 *
 *   node docs/maquettes/v41/inventaire.mjs http://localhost:PORT <dossier> [parties, ex. accueil,glace,table,820,rogue]
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { jouerLaRun } from '../../../scripts/lib/run_robot.mjs';
import { figer } from '../../../js/run.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.argv[2], DOSSIER = process.argv[3], PARTIES = (process.argv[4] || 'accueil,glace,table,820,rogue').split(',');
fs.mkdirSync(DOSSIER, { recursive: true });
const FICHIER = `${DOSSIER}/inventaire.json`;
const mesures = fs.existsSync(FICHIER) ? JSON.parse(fs.readFileSync(FICHIER, 'utf8')) : {};
const b = await chromium.launch();
const copie = x => JSON.parse(JSON.stringify(x));

async function neuve(calme = false) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, ...(calme ? { reducedMotion: 'reduce' } : {}) });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('  ! page :', String(e).slice(0, 140)));
  await p.goto(BASE + '/');
  await p.waitForSelector('#menuDepart', { state: 'visible', timeout: 60000 });
  await p.waitForTimeout(1500);
  return p;
}
/* Ce que l'œil et le pouce trouvent sans défiler. Une chose couverte (par une modale, par un voisin) ne compte
   pas ; ni ce qui est imprimé sur une vraie carte (.carton), ni les cases de la glace de Sur table. */
const lire = p => p.evaluate(() => {
  const W = innerWidth, H = innerHeight, R = e => e.getBoundingClientRect();
  const dessus = (e, x, y) => { const d = document.elementFromPoint(Math.min(W - 1, Math.max(0, x)), Math.min(H - 1, Math.max(0, y))); return !!d && (e === d || e.contains(d) || d.contains(e)); };
  const vu = e => { if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return null; const r = R(e); if (r.width < 2 || r.height < 2 || r.bottom <= 2 || r.top >= H - 2 || r.right <= 2 || r.left >= W - 2) return null;
    return dessus(e, (Math.max(0, r.left) + Math.min(W, r.right)) / 2, (Math.max(0, r.top) + Math.min(H, r.bottom)) / 2) ? r : null; };
  const SEL = 'button, a[href], input, select, textarea, summary, [role="button"], [role="tab"], [role="switch"], [data-a], .t-case.offre';
  const actions = [...document.querySelectorAll(SEL)].filter(e => !e.disabled && !e.closest('.t-glace')).map(e => ({ e, r: vu(e) })).filter(x => x.r && (Math.min(W, x.r.right) - Math.max(0, x.r.left)) >= x.r.width / 2 && !x.e.parentElement.closest(SEL));
  const mots = [], tailles = {}, graisses = new Set();
  for (const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); w.nextNode();) {
    const t = w.currentNode.data.trim(), e = w.currentNode.parentElement;
    if (!t || e.closest('.carton') || !/[\p{L}\p{N}]/u.test(t) || /^(SCRIPT|STYLE|OPTION)$/.test(e.tagName) || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const g = document.createRange(); g.selectNodeContents(w.currentNode);
    const r = [...g.getClientRects()].find(q => q.width > 1 && q.height > 1 && q.top >= -2 && q.bottom <= H + 2 && q.left >= -2 && q.right <= W + 2);
    if (!r || !dessus(e, r.left + r.width / 2, r.top + r.height / 2)) continue;
    const n = t.split(/\s+/).filter(m => /[\p{L}\p{N}]/u.test(m)).length, px = Math.round(parseFloat(getComputedStyle(e).fontSize) * 10) / 10;
    mots.push(t); tailles[px] = (tailles[px] || 0) + n; graisses.add(getComputedStyle(e).fontWeight);
  }
  // Un bloc : une boîte qui se détache (un fond ou une bordure à elle), assez grande pour que l'œil s'y arrête, et pas l'écran entier.
  const clair = c => !c || c === 'transparent' || /, 0\)$/.test(c);
  const blocs = [...document.body.querySelectorAll('*')].filter(e => { const r = R(e); if (e.closest('.carton, .t-glace') || r.width < 60 || r.height < 28 || r.height * r.width > W * H * 0.8 || /^(IMG|SVG|CANVAS|PATH|OPTION)$/i.test(e.tagName)) return false;
    const s = getComputedStyle(e), bord = ['Top', 'Left', 'Bottom'].filter(k => parseFloat(s[`border${k}Width`]) > 0 && !clair(s[`border${k}Color`])).length >= 2;
    return (bord || !clair(s.backgroundColor) || /gradient/.test(s.backgroundImage)) && vu(e); }).length;
  const or = actions.filter(({ e }) => e.matches('.btn.go, .btn.gold, .rn-bt.go, .rn-combat, .go, .gold, .hub-jouer')).map(({ e, r }) => ({ mot: (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 40), bas: Math.round(r.bottom), y: Math.round((r.top + r.height / 2) / H * 100), h: Math.round(r.height) }));
  const defile = [...document.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY) && vu(e) && e.contains(document.elementFromPoint(W / 2, Math.min(H - 1, Math.max(0, (R(e).top + R(e).bottom) / 2))))).map(e => e.scrollHeight - e.clientHeight).sort((a, c) => c - a)[0] || (document.elementFromPoint(W / 2, H / 2).closest('#game, #resultHost, .page') ? Math.max(0, document.scrollingElement.scrollHeight - H) : 0);
  const ronds = actions.filter(({ e }) => parseFloat(getComputedStyle(e).borderTopLeftRadius) > 4).length;
  return { actions: actions.length, petites: actions.filter(({ r }) => r.width < 43.5 || r.height < 43.5).length, blocs, mots: mots.join(' ').split(/\s+/).filter(m => /[\p{L}\p{N}]/u.test(m)).length,
    tailles, min: Math.min(...Object.keys(tailles).map(Number)), sous12: Object.entries(tailles).filter(([k]) => Number(k) < 12).reduce((s, [, n]) => s + n, 0), nTailles: Object.keys(tailles).length,
    principal: or, defile: Math.round(defile), ronds, liste: actions.map(({ e }) => (e.getAttribute('aria-label') || e.innerText || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 34)), texte: mots.join(' | ').slice(0, 1400) };
});
async function noter(p, cle, nom) {
  await p.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 5000 }).catch(() => {});
  await p.waitForTimeout(500);
  const m = await lire(p);
  mesures[cle] = { nom, ...m };
  await p.screenshot({ path: `${DOSSIER}/${cle}.png` });
  fs.writeFileSync(FICHIER, JSON.stringify(mesures, null, 1));
  console.log(`${cle} · ${nom} : ${m.actions} actions (${m.petites} petites), ${m.blocs} blocs, ${m.mots} mots, ${m.nTailles} tailles dès ${m.min} px (${m.sous12} mots sous 12), défile ${m.defile}, or : ${m.principal.map(x => `${x.mot}@${x.y}%`).join(' / ') || 'aucun'}`);
}
const tenter = async (nom, f) => { try { return await f(); } catch (e) { console.log(`  × ${nom} : ${String(e).split('\n')[0].slice(0, 200)}`); return null; } };
const affiche = (p, id) => p.evaluate(i => document.querySelector(`#menuDepart .placard[data-affiche="${i}"]`).scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }), id);
const jsclic = (p, s) => p.evaluate(q => { const e = document.querySelector(q); if (!e) throw new Error('absent : ' + q); e.click(); }, s);

/* ---------- l'accueil, les réglages ---------- */
if (PARTIES.includes('accueil')) {
  const p = await neuve();
  await noter(p, 'accueil-1-saison', 'Accueil · La saison');
  await affiche(p, 'saison'); await p.waitForTimeout(500); await noter(p, 'accueil-2-820', 'Accueil · Le 82-0');
  await affiche(p, 'match'); await p.waitForTimeout(500); await noter(p, 'accueil-3-match', 'Accueil · Un match');
  for (const [k, n] of [['options', 'Réglages'], ['regles', 'Règles'], ['parties', 'Parties gardées'], ['synchro', 'Synchro']]) await tenter(n, async () => {
    const q = await neuve(); await q.click(`#menuDepart [data-menu="${k}"]`); await q.waitForTimeout(900); await noter(q, `accueil-4-${k}`, n); await q.context().close();
  });
  await tenter('exhibition', async () => {
    await p.click('#menuDepart [data-facon="exhibition"]'); await p.click('[data-menu="exhibition"]'); await p.waitForSelector('#exhibitionModal .exh-bandeau', { timeout: 30000 });
    await noter(p, 'simule-1-avant', 'Simulé · l\'affiche');
    await p.click('.exh-actions [data-exh="match"]'); await p.waitForSelector('.exh-boite .exh-tableau', { timeout: 30000 }); await noter(p, 'simule-2-apres', 'Simulé · le résultat');
  });
  await p.context().close();
}

/* ---------- Sur glace ---------- */
if (PARTIES.includes('glace')) {
  const p = await neuve();
  await p.evaluate(() => { localStorage.setItem('cap82_glace', JSON.stringify({ ...JSON.parse(localStorage.getItem('cap82_glace') || '{}'), camera: '94', versLeHaut: false, periode: 60, deuxMinutes: true, uneMain: false, difficulte: 'difficile', A: { saison: '1976-77', club: 'MTL' }, B: { saison: '1976-77', club: 'BOS' } })); document.querySelector('[data-menu="glace"]').click(); });
  await p.waitForSelector('.sg-accueil', { timeout: 60000 }); await p.waitForTimeout(800);
  await noter(p, 'glace-1-clubs', 'Sur glace · les clubs');
  for (const [k, n] of [['trios', 'Sur glace · les trios'], ['match', 'Sur glace · le match']]) { await jsclic(p, '[data-sg="avance"]'); await p.waitForSelector(`.sg-accueil[data-pas="${k}"]`); await noter(p, `glace-${k === 'trios' ? 2 : 3}-${k}`, n); }
  await jsclic(p, '[data-sg="match"]'); await p.waitForSelector('.sg-canvas', { timeout: 60000 }); await p.waitForTimeout(1500);
  await noter(p, 'glace-4-partants', 'Sur glace · les partants');
  const rideau = () => p.evaluate(() => { const r = document.querySelector('.sg-rideau:not([hidden]) [data-rideau]'); if (r) r.click(); return !!r; });
  await rideau(); await p.waitForTimeout(4000); await noter(p, 'glace-5-jeu', 'Sur glace · le jeu');
  await jsclic(p, '[data-sg="pause"]'); await p.waitForSelector('.sg-pause:not([hidden])');
  const onglets = await p.evaluate(() => [...new Set([...document.querySelectorAll('.sg-pause [data-pause="vue"]')].map(o => o.dataset.v))]);
  for (const o of onglets) { await jsclic(p, `.sg-pause [data-pause="vue"][data-v="${o}"]`); await noter(p, `glace-6-pause-${o}`, `Sur glace · la pause, ${o}`); await jsclic(p, '.sg-pause [data-pause="retour"]'); }
  await jsclic(p, '[data-sg="pause"], .sg-pause [data-pause="reprendre"]').catch(() => {}); await p.waitForTimeout(400);
  if (await p.$('.sg-pause:not([hidden])')) await jsclic(p, '.sg-pause .btn.go').catch(() => {});
  let entracte = false;
  for (let i = 0; i < 900; i++) {
    const e = await p.evaluate(() => ({ r: !!document.querySelector('.sg-rideau:not([hidden]) [data-rideau]'), f: !!document.querySelector('.sg-fin:not([hidden])') }));
    if (e.f) { await p.waitForTimeout(800); await noter(p, 'glace-8-sommaire', 'Sur glace · le sommaire'); break; }
    if (e.r) { if (!entracte) { entracte = true; await p.waitForTimeout(700); await noter(p, 'glace-7-entracte', 'Sur glace · l\'entracte'); } await rideau(); }
    await p.waitForTimeout(700);
  }
  await p.context().close();
}

/* ---------- le repêchage, commun au 82-0 et à Sur table ---------- */
const lireNombre = t => { const m = String(t || '').replace(/\u00a0/g, ' ').match(/[−-]?\d*[.,]?\d+/); return m ? parseFloat(m[0].replace('−', '-').replace(',', '.')) || 0 : 0; };
async function repecher(p) {
  const signes = async () => parseInt((await p.textContent('#cnt')).trim(), 10) || 0;
  let n = await signes(), garde = 0;
  while (n < 23 && garde++ < 320) {
    await p.waitForFunction(() => !/La roulette tourne/.test(document.querySelector('#spin')?.textContent || ''), null, { timeout: 60000 }).catch(() => {});
    const reste = lireNombre(await p.textContent('#capAmt')), max = Math.min(reste - Math.max(0, 22 - n) * 0.95, reste / (23 - n) * 1.6);
    const l = (await p.$$eval('.pcard', x => x.map(e => ({ t: e.querySelector('.pcard-price')?.textContent || '', ok: !!e.querySelector('.btn-sign:not([disabled]):not(.risque)') })))).map(c => ({ ok: c.ok, prix: lireNombre(c.t) }));
    let i = l.findIndex(c => c.ok && c.prix <= max);
    if (i < 0) { const r = await p.$('#rrP:not([disabled])') || await p.$('#rrT:not([disabled])') || await p.$('#rrS:not([disabled])'); if (r) { await p.evaluate(e => e.click(), r); await p.waitForTimeout(250); continue; } i = l.map((c, k) => [c.ok ? c.prix : 99, k]).sort((a, c) => a[0] - c[0])[0]?.[1] ?? -1; if (i >= 0 && !l[i].ok) i = -1; }
    if (i < 0) { const f = await p.$('#freeCapBtn'); if (!f) break; await p.evaluate(e => e.click(), f); await p.waitForTimeout(200); continue; }
    await (await p.$$('.pcard'))[i].$eval('.btn-sign', x => x.click()); await p.waitForTimeout(200); n = await signes();
  }
  return n;
}
const sections = async (p, prefixe, mode) => {
  for (const s of await p.$$eval('#navbar .navtab', l => l.filter(x => !x.classList.contains('mort')).map(x => [x.dataset.section, x.innerText.trim()]))) await tenter(s[1], async () => {
    await jsclic(p, `#navbar .navtab[data-section="${s[0]}"]`); await p.waitForTimeout(700); await noter(p, `${prefixe}-${s[0]}`, `${mode} · ${s[1]}`);
  });
};
if (PARTIES.includes('table') || PARTIES.includes('820')) for (const [quoi, genre] of [['table', 'table'], ['820', 'saison']]) {
  if (!PARTIES.includes(quoi)) continue;
  const p = await neuve(true), mode = quoi === 'table' ? 'Sur table' : 'Le 82-0';
  await tenter(mode, async () => {
    if (quoi === 'table') { await affiche(p, 'match'); await p.click('#menuDepart [data-facon="table"]'); await p.click('#menuDepart .placard[data-affiche="match"] [data-menu="nouvelle"]'); }
    else { await affiche(p, 'saison'); await p.click('#menuDepart .placard[data-affiche="saison"] [data-menu="nouvelle"]'); }
    await p.waitForSelector('#partieModal', { state: 'visible' }); await noter(p, `${quoi}-1-nouvelle`, `${mode} · Nouvelle partie`);
    await p.click('#npGo'); await p.waitForTimeout(2500);
    if (await p.$('#choixModal:not([hidden]) [data-choix]')) { await noter(p, `${quoi}-2-identite`, `${mode} · l'identité`); await jsclic(p, '#choixModal .tc [data-choix], #choixModal [data-choix]'); await p.waitForTimeout(1500); }
    await p.waitForSelector('#pool .pcard', { timeout: 60000 }); await p.waitForTimeout(1500); await noter(p, `${quoi}-3-repechage`, `${mode} · le repêchage`);
    if (quoi === '820') { await jsclic(p, '#pool .pcard .pcard-photo, #pool .pcard'); await p.waitForTimeout(900); await noter(p, '820-3b-fiche', 'La fiche d\'un joueur'); await jsclic(p, '#closeHockeyCardBtn'); }
    console.log('  signés :', await repecher(p));
    await sections(p, `${quoi}-4-pret`, `${mode}, prêt`);
    await jsclic(p, '#navbar .navtab[data-section="bureau"]').catch(() => {}); await p.waitForTimeout(500);
    await jsclic(p, '#mainBtn');
    if (quoi === 'table') {
      await p.waitForSelector('#hubModal .hub-jouer', { timeout: 60000 }); await p.waitForTimeout(800); await sections(p, 'table-5-tournoi', 'Sur table, le tournoi');
      await jsclic(p, '#navbar .navtab[data-section="bureau"]'); await p.waitForTimeout(400); await jsclic(p, '#hubModal .hub-jouer'); await p.waitForSelector('#tableModal .t-glace');
      for (let i = 0; i < 120 && !(await p.$('#tableModal .t-tuile[data-tuile]')); i++) { const s = await p.$('#tableModal .t-suite'); if (s) await s.click().catch(() => {}); await p.waitForTimeout(250); }
      await noter(p, 'table-6-match', 'Sur table · le match'); await jsclic(p, '#tableModal .t-tuile[data-tuile]'); await noter(p, 'table-6b-geste', 'Sur table · un joueur choisi');
      await jsclic(p, '#tableModal .table-regles'); await p.waitForTimeout(500); await noter(p, 'table-7-regles', 'Sur table · les règles');
    } else { await p.waitForTimeout(6000); await noter(p, '820-5-saison', 'Le 82-0 · la saison'); await sections(p, '820-6-saison', 'Le 82-0, la saison'); }
    await tenter('pause', async () => { if (quoi === '820') { await jsclic(p, '#menuBtn'); await p.waitForTimeout(700); await noter(p, '820-7-pause', 'Le 82-0 · la pause'); } });
  });
  await p.context().close();
}

/* ---------- le Rogue à cartes, celui qui reste après la bascule (docs/refonte-v40-bascule.md) ---------- */
if (PARTIES.includes('rogue')) {
  const saves = {}, ASSEZ = new Error('assez');
  for (let g = 7; g < 11 && !(saves.portes && saves.bilan && saves.soir && saves.duel && saves.quart && saves.fin); g++) await jouerLaRun('malin', g, { beta: true, espion: (m, S) => {
    const R = S.R, garde = k => { if (!saves[k]) saves[k] = copie(figer(S)); };
    if (m === 'repeche' && R.rep && R.rep.tour === 6) garde('repechage');
    else if (m === 'quart' && R.quart.n === 1) garde('quart');
    else if (m === 'soir' && R.matchs.length >= 12) { if (R.soir && R.soir.sorte && R.soir.sorte !== 'ordinaire') garde('duel'); garde('soir'); }
    else if (m === 'portes' && !R.portes.pochette) garde('portes');
    else if (m === 'bilan') garde('bilan');
    else if (m === 'match' && R.phase === 'resultat' && R.matchs.length > 20) garde('resultat');
    else if (m === 'fin') garde('fin');
  } }).catch(e => { if (e !== ASSEZ) throw e; });
  console.log('  sauvegardes :', Object.keys(saves).join(', '));
  const ouvrir = async R => {
    const p = await neuve(true);
    await p.evaluate(r => { localStorage.clear(); if (r) localStorage.setItem('cap82_beta', JSON.stringify(r)); }, R); await p.reload(); await p.waitForSelector('#menuDepart', { state: 'visible' }); await p.waitForTimeout(900);
    await jsclic(p, '#menuDepart [data-menu="beta"]'); await p.waitForSelector('#runModal .rn-plan [data-a]', { timeout: 90000 });
    await p.waitForFunction(() => { const x = JSON.parse(localStorage.getItem('cap82_beta') || 'null'); return !x || !x.soir || !!x.soir.chance || (x.phase !== 'bureau' && x.phase !== 'feuille'); }, null, { timeout: 40000 }).catch(() => {});
    return p;
  };
  const geste = async (p, a, v) => { await jsclic(p, v == null ? `#runModal [data-a="${a}"]:not([disabled])` : `#runModal [data-a="${a}"][data-v="${v}"]:not([disabled])`); await p.waitForTimeout(500); };
  await tenter('départ', async () => { const p = await ouvrir(null); await noter(p, 'rogue-0-depart', 'Rogue · le départ'); await tenter('le Club', async () => { await geste(p, 'club'); await noter(p, 'rogue-9-club', 'Rogue · le Club'); await geste(p, 'page', 'album'); await noter(p, 'rogue-9-album', 'Collection · l\'Album'); }); await p.context().close(); });
  for (const [k, n] of [['repechage', 'le repêchage'], ['quart', 'la vue du quart'], ['resultat', 'le résultat'], ['portes', 'les portes'], ['bilan', 'le bilan du quart'], ['fin', 'la fin de run']]) if (saves[k]) await tenter(n, async () => {
    const p = await ouvrir(saves[k]); await noter(p, `rogue-3-${k}`, `Rogue · ${n}`);
    if (k === 'bilan') { await geste(p, 'apres-bilan'); await noter(p, 'rogue-4-marche', 'Rogue · le marché'); }
    await p.context().close();
  });
  await tenter('le bureau', async () => {
    const p = await ouvrir(saves.soir); await noter(p, 'rogue-1-bureau', 'Rogue · le bureau, Ce soir');
    for (const o of ['alignement', 'masse', 'ligue', 'club']) await tenter(o, async () => { await geste(p, 'onglet', o); await noter(p, `rogue-2-${o}`, `Rogue · ${o}`); });
    await tenter('pause', async () => { await geste(p, 'pause'); await noter(p, 'rogue-8-pause', 'Rogue · la pause'); });
    await p.context().close();
  });
  await tenter('le match', async () => {
    const p = await ouvrir(saves.duel || saves.soir); await geste(p, 'jouer-cartes'); await p.waitForTimeout(4000);
    await noter(p, 'rogue-5-cartes', 'Rogue · le match à cartes');
    await p.context().close();
  });
}
await b.close();
