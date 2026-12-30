/*
 * LES ÉCRANS DE LA REVUE (21 déc. 2026, jouée en ligne, profil neuf), dans un vrai Chromium :
 *   — le titre tient à l'écran : au téléphone couché (844 × 390), « Continuer » et « Jouer » tombaient sous l'écran ; à la
 *     tablette (820 × 1180), l'affiche s'étirait et le mur des visages n'en couvrait que le haut ;
 *   — l'avant-match de Sur glace ne déborde pas de côté sous 354 px (à 320, « Les trios › » et les flèches étaient hors écran) ;
 *   — un match gardé de Sur glace : « ▶ Reprendre » sur une ligne, et la mise au jeu ne l'efface pas sans le dire ;
 *   — la bande du repêchage du 82-0 ne coupe aucun mot à 390 px ;
 *   — les choix de « Nouvelle partie » (24 déc. 2026) : le texte au milieu de sa case, pas collé en haut, et le choisi lisible sur la
 *     couleur du club (4,5 pour 1 au moins) : un club rouge portait une encre noire.
 * (L'en-tête du Rogue à 320 px : `check_scene`.)
 *
 *   node scripts/essai_ecrans.mjs http://localhost:8000 [dossier]      (une à deux minutes)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { exiger, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;
const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const tel = (width, height) => ({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
async function page(opts, avant = null) {
  const ctx = await b.newContext(opts);
  if (avant) await ctx.addInitScript(avant);
  const p = await ctx.newPage();
  p.erreurs = [];
  p.on('pageerror', e => p.erreurs.push(String(e).slice(0, 160)));
  await p.goto(BASE + '/');
  await p.waitForSelector('#menuDepart', { state: 'visible', timeout: 30000 });
  await p.waitForTimeout(1200);
  return [ctx, p];
}
const photo = (p, nom) => DOSSIER ? p.screenshot({ path: `${DOSSIER}/ecrans-${nom}.png` }) : null;
const versAffiche = (p, id) => p.evaluate(i => document.querySelector(`#menuDepart .placard[data-affiche="${i}"]`).scrollIntoView({ inline: 'center', behavior: 'instant' }), id);

/* ---------- 1. le titre ---------- */
for (const [nom, w, h] of [['téléphone', 390, 844], ['téléphone couché', 844, 390], ['grand téléphone couché', 915, 412], ['tablette', 820, 1180]]) {
  const [ctx, p] = await page(tel(w, h));
  const marque = await p.evaluate(async () => {
    const titre = document.querySelector('#menuDepart .menu-logo'), r = titre.getBoundingClientRect();
    const logo = getComputedStyle(titre, '::before'), icone = document.querySelector('link[rel=icon]').href;
    const svg = new Image();
    svg.src = icone;
    return logo.backgroundImage.includes(icone) && await svg.decode().then(() => true, () => false)
      && r.top + (r.height - parseFloat(logo.height)) / 2 >= 0 && r.bottom <= innerHeight;
  });
  exiger(`le titre (${nom}) : la rondelle est visible et sert aussi d’icône à l’onglet`, marque);
  if (nom === 'téléphone') {
    const icones = await p.evaluate(async () => {
      const manifeste = await (await fetch(document.querySelector('link[rel=manifest]').href)).json();
      const masquee = manifeste.icons.find(x => x.purpose === 'maskable');
      const chemins = [document.querySelector('link[rel=apple-touch-icon]').href, manifeste.icons.find(x => x.sizes === '192x192').src, masquee.src];
      for (const [i, src] of chemins.entries()) {
        const img = new Image(), n = [180, 192, 512][i];
        img.src = src;
        await img.decode();
        if (img.naturalWidth !== n || img.naturalHeight !== n) return false;
        if (src !== masquee.src) continue;
        // L'écran d'accueil peut découper tout ce qui dépasse le cercle central de diamètre 80 %.
        const toile = document.createElement('canvas');
        toile.width = toile.height = n;
        const ctx = toile.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const pixels = ctx.getImageData(0, 0, n, n).data;
        for (let j = 0; j < pixels.length; j += 4) {
          if (pixels[j + 3] !== 255) return false;
          if (Math.hypot(j / 4 % n + .5 - n / 2, Math.floor(j / 4 / n) + .5 - n / 2) <= .4 * n) continue;
          if ([0, 1, 2].some(c => pixels[j + c] !== pixels[c])) return false;
        }
      }
      return true;
    });
    exiger('les icônes de 180, 192 et 512 px se chargent ; la rondelle tient dans le masque Android', icones);
  }
  const m = await p.evaluate(() => {
    const H = innerHeight, W = innerWidth, r = e => e.getBoundingClientRect();
    return [...document.querySelectorAll('#menuDepart .placard')].map(pl => {
      const c = pl.querySelector('.placard-carton'), bas = pl.querySelector('.placard-bas'), bt = pl.querySelector('.placard-actions .btn.gold');
      const imgs = [...pl.querySelectorAll('.placard-image img')].map(r).filter(x => x.height > 0);
      return { affiche: pl.dataset.affiche, visible: r(pl).left >= -1 && r(pl).right <= W + 1, entiere: r(c).top >= 0 && r(c).bottom <= H,
        bouton: bt ? r(bt).bottom <= H + 0.5 && r(bt).top >= 0 : false, texte: bas ? r(bas).top >= r(c).top - 0.5 : true,
        couvre: imgs.length ? (Math.max(...imgs.map(x => x.bottom)) - r(c).top) / r(c).height : 1, haut: Math.round(r(c).height) };
    });
  });
  await photo(p, `titre-${w}x${h}`);
  const vues = m.filter(x => x.visible);
  exiger(`le titre (${nom}, ${w} × ${h}) : le bouton de chaque affiche à l'écran se voit sans défiler`, vues.length && vues.every(x => x.bouton), vues.map(x => `${x.affiche} ${x.bouton ? 'vu' : 'SOUS L\'ÉCRAN'}`).join(' · '));
  if (w > h) exiger(`le titre (${nom}, ${w} × ${h}) : les trois affiches entières à l'écran (JP, 28 déc. 2026 : *trop grands*)`, vues.length === 3 && m.every(x => x.entiere), m.map(x => `${x.affiche} ${x.haut} px${x.entiere ? '' : ' COUPÉE'}`).join(' · '));
  exiger(`le titre (${nom}, ${w} × ${h}) : ce que l'affiche dit tient dans l'affiche`, vues.every(x => x.texte), vues.filter(x => !x.texte).map(x => x.affiche).join(', '));
  const mur = m.find(x => x.affiche === 'saison');
  exiger(`le titre (${nom}, ${w} × ${h}) : le mur des visages du 82-0 couvre son affiche (55 % au moins)`, mur && mur.couvre >= 0.55, mur ? `${Math.round(mur.couvre * 100)} % de ${mur.haut} px` : 'absente');
  await ctx.close();
}

/* ---------- 2. l'avant-match de Sur glace, étroit ---------- */
const ouvrirLaGlace = async p => {
  await versAffiche(p, 'match');
  await p.click('#menuDepart [data-facon="glace"]');
  await p.click('#menuDepart .placard[data-affiche="match"] [data-menu="glace"]');
  await p.waitForSelector('#glaceModal .sg-accueil[data-pas="menu"]', { timeout: 60000 });
  await p.waitForTimeout(600);
};
const debord = p => p.evaluate(() => {
  const W = innerWidth, m = document.getElementById('glaceModal');
  const hors = [...m.querySelectorAll('button')].filter(x => x.checkVisibility()).filter(x => { const r = x.getBoundingClientRect(); return r.right > W + 1 || r.left < -1; }).map(x => (x.textContent.trim() || x.getAttribute('aria-label') || '').slice(0, 20));
  const large = [...m.querySelectorAll('*')].filter(x => x.getBoundingClientRect().right > W + 1).sort((a, c) => c.getBoundingClientRect().right - a.getBoundingClientRect().right)[0];
  return { cote: document.documentElement.scrollWidth > W + 1 || m.scrollWidth > m.clientWidth + 1, hors, large: large ? `${large.className || large.tagName} → ${Math.round(large.getBoundingClientRect().right)} px` : '' };
});
for (const w of [320, 354]) {
  const [ctx, p] = await page(tel(w, 640));
  await ouvrirLaGlace(p);
  const pas = {};
  // l'accueil, puis chaque écran où on s'en va d'un toucher ; `recule` ramène
  for (const [nom, vers] of [['menu', 'clubs'], ['clubs', 'trios'], ['trios', 'recule'], ['clubs', 'regles'], ['regles', 'recule'], ['clubs', 'choisir'], ['choix', 'recule'], ['clubs', 'recule'], ['menu', 'saison'], ['choix', '']]) {
    pas[`${nom}, vers ${vers || 'la saison'}`] = await debord(p);
    // les deux clubs sont tirés au sort : le nom et le jeu les plus longs, à chaque passage (30 déc. 2026 : rouge une fois au CI, selon le tirage)
    if (nom === 'regles') {
      await p.evaluate(() => { for (const s of document.querySelectorAll('#glaceModal .sg-strat')) { s.querySelector('span').firstChild.data = 'Hurricanes'; s.querySelector('.sg-strat-v b').textContent = 'Échec avant agressif'; } });
      await photo(p, `glace-regles-long-${w}`);
      pas['regles, les mots les plus longs'] = await debord(p);
    }
    await photo(p, `glace-${nom}-${vers}-${w}`);
    if (vers) { await p.click(`#glaceModal [data-sg="${vers}"] >> nth=0`); await p.waitForTimeout(700); }
  }
  const fautes = Object.entries(pas).filter(([, x]) => x.cote || x.hors.length);
  exiger(`Sur glace à ${w} px : aucun pas de l'avant-match ne déborde de côté, chaque bouton à l'écran`, !fautes.length, fautes.map(([n, x]) => `${n} : ${x.hors.join(', ') || 'défile'} (${x.large})`).join(' · '));
  await ctx.close();
}

/* ---------- 3. un match gardé de Sur glace ---------- */
{
  const [ctx, p] = await page(tel(390, 844));
  // Un match gardé, tel que `garderLeMatch` l'écrit (js/sur-glace.js) : l'affiche ne lit que sa version et son résumé.
  await p.evaluate(async () => {
    const { VERSION } = await import('./js/version.js');
    localStorage.setItem('cap82_glace_match', JSON.stringify({ version: VERSION, reglages: {}, resume: { tags: { A: 'ANA', B: 'VGK' }, pointage: { A: 0, B: 0 }, periode: 1, prolongation: false, fusillade: false }, etat: { garde: true }, suivi: null }));
  });
  await ouvrirLaGlace(p);
  const rep = await p.evaluate(() => {
    const bt = document.querySelector('#glaceModal [data-sg="reprendre"]');
    if (!bt) return null;
    // les lignes du mot « Reprendre » (le triangle et le mot), et celles du pointage dessous
    const lignes = noeud => { const r = document.createRange(); r.selectNodeContents(noeud); return new Set([...r.getClientRects()].filter(x => x.width > 0).map(x => Math.round(x.top))).size; };
    const mot = [...bt.childNodes].find(n => /Reprendre/.test(n.textContent));
    return { mot: mot ? lignes(mot) : 0, resume: bt.querySelector('small') ? lignes(bt.querySelector('small')) : 0, haut: Math.round(bt.getBoundingClientRect().height) };
  });
  await photo(p, 'glace-reprendre-390');
  exiger('Sur glace, un match gardé : « ▶ Reprendre » tient sur une ligne, son pointage sur une autre', rep && rep.mot === 1 && rep.resume === 1, JSON.stringify(rep));
  // la mise au jeu : d'abord le mot, le match gardé toujours là
  await p.click('#glaceModal [data-sg="clubs"]'); await p.waitForTimeout(600);
  await p.click('#glaceModal .cd-pied [data-sg="match"]');
  await p.waitForTimeout(1500);
  const apres = await p.evaluate(() => ({ garde: !!localStorage.getItem('cap82_glace_match'), mot: (document.querySelector('#glaceModal .sg-avertir') || {}).textContent || '', glace: !!document.querySelector('#glaceModal .cd-pied') }));
  await photo(p, 'glace-mise-au-jeu-390');
  exiger('Sur glace, un match gardé : « Mise au jeu » ne l\'efface pas sans le dire (un mot, le match toujours gardé)', apres.garde && /efface/i.test(apres.mot), JSON.stringify(apres));
  if (apres.mot) {
    await p.click('#glaceModal [data-sg="garder"]');
    await p.waitForTimeout(700);
    const garde = await p.evaluate(() => !!localStorage.getItem('cap82_glace_match') && !!document.querySelector('#glaceModal [data-sg="reprendre"]'));
    exiger('Sur glace, un match gardé : « Le garder » ramène à l\'accueil, « Reprendre » toujours là', garde);
    await p.click('#glaceModal [data-sg="clubs"]'); await p.waitForTimeout(600);
    await p.click('#glaceModal .cd-pied [data-sg="match"]'); await p.waitForTimeout(600);
    await p.click('#glaceModal .cd-pied [data-sg="match"][data-v="efface"]'); await p.waitForTimeout(2500);
    const efface = await p.evaluate(() => { const g = JSON.parse(localStorage.getItem('cap82_glace_match') || 'null'); return !g || !g.etat || !g.etat.garde; });
    exiger('Sur glace, un match gardé : « Effacer et jouer » l\'efface, et le nouveau match commence', efface);
  }
  await ctx.close();
}

/* ---------- 4. la bande du repêchage du 82-0, à 390 px : le Vestiaire, et l'Express (le profil de la revue, son renfort) ---------- */
for (const mode of ['VESTIAIRE', 'EXPRESS']) {
  const [ctx, p] = await page(tel(390, 844), mode === 'EXPRESS' ? () => { if (!localStorage.getItem('cap82_opts')) localStorage.setItem('cap82_opts', JSON.stringify({ mode: 'EXPRESS' })); } : null);
  await versAffiche(p, 'saison');
  await p.click('#menuDepart .placard[data-affiche="saison"] [data-menu="nouvelle"]');
  await p.waitForSelector('#partieModal', { state: 'visible', timeout: 30000 });
  if (mode === 'VESTIAIRE') {
    await p.waitForTimeout(600);
    const choix = await p.evaluate(async () => {
      const { encreSur, couleurVive } = await import('./js/logos.js');
      const vive = couleurVive('MTL', '1976-77'), R = document.documentElement.style;   // un club rouge, comme js/game.js le pose
      R.setProperty('--team-line', vive); R.setProperty('--sur-club-vif', encreSur(vive));
      const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).map(x => x / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      await new Promise(r => setTimeout(r, 700));
      return [...document.querySelectorAll('#partieModal .seg-wrap button')].filter(x => x.checkVisibility()).map(x => {
        const g = document.createRange(); g.selectNodeContents(x);
        const t = g.getBoundingClientRect(), r = x.getBoundingClientRect(), s = getComputedStyle(x), a = lum(s.color), f = lum(s.backgroundColor);
        return { mot: x.textContent.slice(0, 22), ecart: Math.abs((t.top + t.bottom - r.top - r.bottom) / 2), deborde: t.left < r.left || t.right > r.right || t.top < r.top || t.bottom > r.bottom, on: x.classList.contains('on'), contraste: (Math.max(a, f) + 0.05) / (Math.min(a, f) + 0.05) };
      });
    });
    await photo(p, 'nouvelle-partie-390');
    const mal = choix.filter(x => x.ecart > 3 || x.deborde), pale = choix.filter(x => x.on && x.contraste < 4.5);
    exiger('Nouvelle partie : le texte de chaque choix est au milieu de sa case', choix.length >= 6 && !mal.length, mal.map(x => `${x.mot} à ${x.ecart.toFixed(0)} px`).join(' · ') || `${choix.length} choix`);
    exiger('Nouvelle partie : le choix pris se lit sur la couleur d\'un club rouge (4,5 pour 1)', choix.some(x => x.on) && !pale.length, choix.filter(x => x.on).map(x => x.contraste.toFixed(1)).join(' · '));
  }
  await p.click('#npGo');
  await p.waitForSelector('#spin .rerolls', { timeout: 60000 });
  await p.waitForTimeout(1200);
  const coupes = await p.evaluate(() => {
    const out = [];
    for (const e of document.querySelectorAll('#spin *, #dash *')) {
      const c = getComputedStyle(e), r = e.getBoundingClientRect();
      if (!r.width || !e.checkVisibility() || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1)) continue;
      if (e.scrollWidth > e.clientWidth + 1 && (c.overflow === 'hidden' || c.overflowX === 'hidden' || c.textOverflow === 'ellipsis')) out.push(e.textContent.trim().replace(/\s+/g, ' ').slice(0, 24));
    }
    return out;
  });
  await photo(p, `repechage-bande-390-${mode.toLowerCase()}`);
  exiger(`le repêchage du 82-0 (${mode.toLowerCase()}) à 390 px : la bande et le tableau de bord ne coupent aucun mot`, !coupes.length, coupes.slice(0, 6).join(' · '));
  await ctx.close();
}
/* ---------- 5. le retour d'Android dans un match rapide de Sur table : il fait ce que fait ✕ (la question), puis « Rester » ---------- */
{
  const [ctx, p] = await page(tel(390, 844));
  await versAffiche(p, 'match');
  await p.tap('#menuDepart [data-facon="table"]');
  await p.tap('#menuDepart .placard[data-affiche="match"] [data-menu="nouvelle"]');
  await p.waitForSelector('#partieModal #npExhibition', { state: 'visible', timeout: 30000 });
  await p.tap('#npExhibition');
  await p.waitForSelector('#tableModal .t-glace', { timeout: 30000 });
  await p.waitForTimeout(1200);
  await p.tap('#tableModal .t-glace', { position: { x: 5, y: 5 } }).catch(() => {});   // un doigt sur la glace : la butée du retour se pose (js/pile.js)
  await p.waitForTimeout(300);
  const question = () => p.evaluate(() => [...document.querySelectorAll('.choix-modal')].some(x => x.checkVisibility() && /Quitter le match/.test(x.textContent)));
  await p.goBack({ waitUntil: 'commit' }).catch(() => {});
  await p.waitForTimeout(900);
  const q1 = await question(), surTable = await p.evaluate(() => document.getElementById('tableModal').style.display === 'flex');
  await photo(p, 'table-retour-390');
  exiger('un match sur table, le retour d\'Android : la question de ✕ (« Quitter le match ? »), le match toujours là', q1 && surTable, `question ${q1 ? 'posée' : 'absente'} · match ${surTable ? 'là' : 'fermé'}`);
  await p.goBack({ waitUntil: 'commit' }).catch(() => {});
  await p.waitForTimeout(900);
  const q2 = await question(), encore = await p.evaluate(() => document.getElementById('tableModal').style.display === 'flex');
  exiger('… et un second retour referme la question (« Rester »), le match continue', !q2 && encore);
  await ctx.close();
}
await b.close();
verdict('Les écrans de la revue tiennent');
