/*
 * L'ÉCRAN DU TOUR, À L'ÉCRAN (V37, tranche 2 : la maquette A, La porte du banc ; JP, 19 déc. 2026, sur carte : *A*).
 * Chromium ouvre un match sur table au même moment que la maquette — Canadiens contre Bruins 1976-77, une graine fixe —
 * à trois tailles (390 × 844, 360 × 640, 1440 × 900), et regarde trois états : le début du tour, le porteur choisi, et un
 * contact posé exprès (un patineur collé à un adversaire, un coéquipier en soutien).
 *
 *   1. RIEN D'ÉCRIT SUR LA GLACE (JP, 18 déc. : *pas de texte par dessus le jeu*) : aucune lettre ni aucun chiffre dans
 *      la patinoire, ni posé par-dessus ;
 *   2. DES CIBLES DE 44 PX AU MOINS au téléphone (l'audit du 19 déc. : une case faisait 26 à 29 px, sous les 44 pt
 *      d'Apple et les 48 dp de Google) : chaque tuile, chaque geste, chaque bouton du pied, et chaque case offerte qu'un
 *      doigt peut toucher dans la loupe ; à l'ordinateur, la patinoire entière, mesurée sans être jugée (la souris) ;
 *   3. RIEN NE DÉFILE, RIEN NE SORT : la page ne défile pas, le panneau finit dans l'écran, aucun texte sous 12 px ;
 *   4. LE CONTACT se lit avant le dé : ses trois issues et ses soutiens, sous les tuiles ; et les autres tuiles sont « en jeu » ;
 *   5. aucune erreur de page ;
 *   6. LA PIÈCE RESTE OUVERTE (JP, 21 déc. : *Elle reste ouverte*) : à 390 × 844, le porteur patine, un coéquipier
 *      patine, la tuile du porteur dit encore « en cours » et se touche ; son geste ferme le coéquipier.
 *
 *   node scripts/essai_tour.mjs http://localhost:8000 [dossier des captures]     (une demi-minute)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;

const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
const GRAINE = process.env.GRAINE || 'essai-tour';
const CIBLE = 44;
if (DOSSIER) fs.mkdirSync(DOSSIER, { recursive: true });
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});

/* Ouvre le plateau sur Canadiens - Bruins 1976-77 ; `contact` pose un patineur collé à un adversaire, un coéquipier en soutien ; `rondelle` la donne à notre centre si l'autre club l'a. */
async function ouvrir(page, contact, rondelle = false) {
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.evaluate(async ({ graine, contact, rondelle }) => {
    const [sim, table, logos, plateau, game] = await Promise.all([import('/js/sim.js'), import('/js/table.js'), import('/js/logos.js'), import('/js/plateau.js'), import('/js/game.js')]);
    const shard = await (await fetch('/data/seasons/1976-77.json')).json();
    const club = t => { const pool = shard.players.filter(p => p.t === t).map(p => ({ ...p })); pool.forEach(sim.registerHiddenRatings); return sim.autoRoster(pool); };
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    // Le menu du départ couvre la page tant qu'on n'a rien choisi : le plateau s'ouvre ici sans lui.
    const menu = document.getElementById('menuDepart');
    if (menu) menu.style.display = 'none';
    plateau.ouvrirTable({
      A: table.equipeDeTable('MTL 1976-77', 'MTL', club('MTL'), 'A'),
      B: table.equipeDeTable('BOS 1976-77', 'BOS', club('BOS'), 'B'),
      graine, titre: 'Essai', sousTitre: "L'écran du tour",
      ctx: {
        esc, band: logos.getTeamBand, vive: logos.couleurVive, logo: logos.getTeamLogoHtml, mug: game.headshotHtml, court: (await import('/js/bilan.js')).teamShort, niveau: () => 'PRO',
        // LE CONTACT POSÉ : l'ailier gauche collé à un défenseur d'en face, le centre collé lui aussi (son soutien).
        preparer: m => {
          if (m.tour !== 'A') table.iaTour(m);
          // La mise en jeu se tire au sort : la rondelle va à notre centre quand l'essai demande un porteur à nous.
          const A = table.eqDe(m, 'A').pieces;
          if (rondelle && !A.includes(table.porteur(m))) { m.rondelle = { piece: A.find(x => x.role === 'C') }; m.possesseur = 'A'; m.ici = null; }
          if (!contact) return;
          const libre = (r, c) => r >= 1 && r < table.RANGS - 1 && c >= 0 && c < table.COLS && !table.surLaGlace(m).some(x => x.r === r && x.c === c) && !table.estFilet(r, c);
          const vise = table.eqDe(m, 'B').pieces.find(x => !x.gardien && x !== table.porteur(m));
          const autour = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([dr, dc]) => ({ r: vise.r + dr, c: vise.c + dc })).filter(v => libre(v.r, v.c));
          // Ni l'un ni l'autre ne porte la rondelle : un porteur ne frappe pas, et il ne soutient pas.
          const [frappeur, soutien] = table.eqDe(m, 'A').pieces.filter(x => !x.gardien && x !== table.porteur(m));
          if (autour[0] && frappeur) { frappeur.r = autour[0].r; frappeur.c = autour[0].c; }
          const deux = autour.slice(1).find(v => libre(v.r, v.c));
          if (deux && soutien) { soutien.r = deux.r; soutien.c = deux.c; }
          window.__contact = { frappeur: frappeur && frappeur.role, vise: vise && vise.role };
        },
      },
      onTermine: () => {},
    });
  }, { graine: GRAINE, contact, rondelle });
  // Le tour d'en face se joue devant nous : on attend nos tuiles.
  for (let i = 0; i < 120 && !(await page.$('#tableModal .t-tuile[data-tuile]')); i++) {
    const s = await page.$('#tableModal .t-suite'); if (s) await s.click().catch(() => {});
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(500);
}

/* Ce que l'œil et le pouce trouvent à l'écran, maintenant. */
const regarder = page => page.evaluate(() => {
  const q = s => document.querySelector(`#tableModal ${s}`), qa = s => [...document.querySelectorAll(`#tableModal ${s}`)];
  const lettre = /[\p{L}\p{N}]/u;
  const glace = q('.t-glace'), plat = q('.t-plateau'), pan = q('.t-panneau');
  const cadre = plat.getBoundingClientRect();
  // 1. Les textes dans la glace, et ceux qui se posent par-dessus le plateau.
  const dedans = [], dessus = [];
  for (const w = document.createTreeWalker(glace, NodeFilter.SHOW_TEXT); w.nextNode();) {
    const el = w.currentNode.parentElement;
    if (lettre.test(w.currentNode.data) && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden') dedans.push(w.currentNode.data.trim().slice(0, 20));
  }
  for (const w = document.createTreeWalker(document.getElementById('tableModal'), NodeFilter.SHOW_TEXT); w.nextNode();) {
    const el = w.currentNode.parentElement;
    if (!lettre.test(w.currentNode.data) || glace.contains(el) || plat.contains(el)) continue;
    const s = getComputedStyle(el); if (s.visibility === 'hidden' || Number(s.opacity) === 0) continue;
    for (const r of el.getClientRects()) if (r.width > 1 && r.height > 1 && r.left < cadre.right - 1 && r.right > cadre.left + 1 && r.top < cadre.bottom - 1 && r.bottom > cadre.top + 1) { dessus.push(w.currentNode.data.trim().slice(0, 20)); break; }
  }
  // 2. Les cibles : ce qu'un doigt touche vraiment (l'élément au centre est la cible elle-même).
  const touchable = e => {
    const b = e.getBoundingClientRect();
    if (!b.width || !b.height || b.bottom < 0 || b.top > innerHeight) return false;
    const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    return !!t && (t === e || e.contains(t));
  };
  const taille = e => { const b = e.getBoundingClientRect(); return Math.round(Math.min(b.width, b.height)); };
  const offertes = qa('.t-case.t-offre');
  const visibles = offertes.filter(touchable);
  const boutons = qa('.t-tuile[data-tuile], .t-panneau button').filter(e => e.getClientRects().length);
  // 3. Le texte le plus petit du tableau et du panneau ; le défilement ; le panneau dans l'écran.
  let plusPetit = 99, ou = '';
  for (const racine of [q('.mt-haut'), q('.t-sous'), pan]) for (const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT); w.nextNode();) {
    const el = w.currentNode.parentElement;
    if (!lettre.test(w.currentNode.data) || !el.getClientRects().length || getComputedStyle(el).visibility === 'hidden') continue;
    const px = parseFloat(getComputedStyle(el).fontSize);
    if (px < plusPetit) { plusPetit = px; ou = w.currentNode.data.trim().slice(0, 20); }
  }
  const contact = q('.t-geste.contact');
  return {
    dedans, dessus,
    tuiles: qa('.t-tuile').length, tuilesMin: Math.min(...qa('.t-tuile[data-tuile]').map(taille)),
    boutonsMin: boutons.length ? Math.min(...boutons.map(taille)) : 0, boutonPetit: (boutons.find(b => taille(b) === Math.min(...boutons.map(taille))) || {}).className || '',
    offertes: offertes.length, visibles: visibles.length, caseMin: visibles.length ? Math.min(...visibles.map(taille)) : 0,
    caseAvant: Math.round(glace.getBoundingClientRect().width / 13),
    loupe: glace.classList.contains('t-loupe'),
    plusPetit, ou,
    defile: document.scrollingElement.scrollHeight > innerHeight + 1,
    panneauBas: Math.round(pan.getBoundingClientRect().bottom), hauteur: innerHeight,
    aDroite: pan.getBoundingClientRect().left >= cadre.right - 1,
    entiere: (() => { const g = glace.getBoundingClientRect(); return g.top >= cadre.top - 1 && g.bottom <= cadre.bottom + 1 && g.left >= cadre.left - 1 && g.right <= cadre.right + 1; })(),
    ligne: (q('.t-ligne') || {}).innerText || '',
    contact: contact ? { issues: contact.querySelectorAll('.t-issues i').length, texte: contact.innerText.replace(/\s+/g, ' ') } : null,
    enJeu: qa('.t-tuile.etat-enjeu').length,
  };
});

const TAILLES = [[390, 844], [360, 640], [1440, 900]];
for (const [w, h] of TAILLES) {
  const tel = w < 1000;
  const nom = `${w} × ${h}`;
  const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: tel, isMobile: false });
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  const capture = async etat => { if (DOSSIER) await page.screenshot({ path: `${DOSSIER}/${etat}-${w}x${h}.png` }); };
  const attendrePosee = async () => { for (let i = 0; i < 20 && await page.evaluate(() => (document.querySelector('#tableModal .t-glace')?.getAnimations() || []).some(a => a.playState === 'running')); i++) await page.waitForTimeout(60); };

  /* Le début du tour : les cinq tuiles, la glace entière, rien de choisi. */
  await ouvrir(page, false);
  let v = await regarder(page);
  await capture('debut');
  exiger(`${nom} · début : rien d'écrit sur la glace`, !v.dedans.length && !v.dessus.length, [...v.dedans, ...v.dessus].slice(0, 4).join(' · '));
  exiger(`${nom} · début : cinq tuiles de ${CIBLE} px au moins`, v.tuiles === 5 && v.tuilesMin >= CIBLE, `${v.tuiles} tuiles, la plus petite ${v.tuilesMin} px`);
  exiger(`${nom} · début : chaque bouton du panneau fait ${CIBLE} px au moins`, v.boutonsMin >= CIBLE, `${v.boutonsMin} px (${v.boutonPetit})`);
  exiger(`${nom} · début : la page ne défile pas, le panneau finit dans l'écran`, !v.defile && v.panneauBas <= v.hauteur + 1, `défile ${v.defile}, panneau jusqu'à ${v.panneauBas} sur ${v.hauteur}`);
  exiger(`${nom} · début : aucun texte sous 12 px`, v.plusPetit >= 12, `${v.plusPetit} px (« ${v.ou} »)`);
  informer(`${nom} · début : une case sans loupe`, `${v.caseAvant} px (on ne la touche pas : on choisit par les tuiles)`);
  if (!tel) {
    exiger(`${nom} · à l'ordinateur : le panneau à droite de la glace, la patinoire entière`, v.aDroite && v.entiere && !v.loupe, `à droite ${v.aDroite}, entière ${v.entiere}, loupe ${v.loupe}`);
  }

  /* Le porteur choisi (ou la première tuile) : la loupe, ses cases, ses gestes, le coût d'un raté. */
  const porteur = await page.evaluate(() => { const j = [...document.querySelectorAll('#tableModal .t-jeton.mienne')].find(e => e.querySelector('.t-rondelle')); return j ? j.dataset.jeton.slice(2) : null; });
  const tuile = porteur && await page.$(`#tableModal .t-tuile[data-tuile="${porteur}"]`) ? porteur : await page.$eval('#tableModal .t-tuile[data-tuile]', b => b.dataset.tuile);
  await page.click(`#tableModal .t-tuile[data-tuile="${tuile}"]`);
  await page.waitForTimeout(100); await attendrePosee();
  v = await regarder(page);
  await capture('choisie');
  exiger(`${nom} · une pièce choisie : rien d'écrit sur la glace`, !v.dedans.length && !v.dessus.length, [...v.dedans, ...v.dessus].slice(0, 4).join(' · '));
  if (tel) {
    exiger(`${nom} · une pièce choisie : la loupe, chaque case offerte touchable de ${CIBLE} px au moins`, v.loupe && v.visibles > 0 && v.caseMin >= CIBLE, `loupe ${v.loupe}, ${v.visibles} cases touchables, la plus petite ${v.caseMin} px`);
    informer(`${nom} · les cases offertes dans la loupe`, `${v.visibles} sur ${v.offertes} (les autres sont hors du cadre de sept colonnes)`);
  } else informer(`${nom} · une case, à la souris`, `${v.caseMin} px, ${v.visibles} sur ${v.offertes} cases offertes à l'écran`);
  exiger(`${nom} · une pièce choisie : chaque bouton fait ${CIBLE} px au moins`, v.boutonsMin >= CIBLE, `${v.boutonsMin} px (${v.boutonPetit})`);
  exiger(`${nom} · une pièce choisie : la page ne défile pas, le panneau finit dans l'écran`, !v.defile && v.panneauBas <= v.hauteur + 1, `défile ${v.defile}, panneau jusqu'à ${v.panneauBas} sur ${v.hauteur}`);
  exiger(`${nom} · une pièce choisie : aucun texte sous 12 px`, v.plusPetit >= 12, `${v.plusPetit} px (« ${v.ou} »)`);
  informer(`${nom} · la ligne`, v.ligne.replace(/\s+/g, ' ').slice(0, 110));

  /* Le contact : l'adversaire visé sur la glace, ses gestes sous les tuiles, ses trois issues et ses soutiens. */
  await ouvrir(page, true);
  const posee = await page.evaluate(() => window.__contact);
  await page.click(`#tableModal .t-tuile[data-tuile="${posee.frappeur}"]`).catch(() => {});
  await page.waitForTimeout(100); await attendrePosee();
  const viseCase = await page.evaluate(() => { const e = [...document.querySelectorAll('#tableModal .t-case.t-offre-echec')][0]; return e ? `${e.dataset.r},${e.dataset.c}` : null; });
  if (viseCase) { const [r, c] = viseCase.split(','); await page.click(`#tableModal .t-case[data-r="${r}"][data-c="${c}"]`); await page.waitForTimeout(200); }
  v = await regarder(page);
  await capture('contact');
  exiger(`${nom} · le contact : ses trois issues et ses soutiens sous les tuiles, avant le dé`, !!v.contact && v.contact.issues === 3 && /au sol \d+ · poussé \d+ · raté \d+/.test(v.contact.texte) && /\+\d|sans soutien/.test(v.contact.texte), v.contact ? v.contact.texte.slice(0, 120) : `aucun contact offert (${posee.frappeur} contre ${posee.vise}, case visée ${viseCase})`);
  exiger(`${nom} · le contact : les autres tuiles sont « en jeu »`, v.enJeu > 0, `${v.enJeu} tuile(s) en jeu`);
  exiger(`${nom} · le contact : rien d'écrit sur la glace, aucun texte sous 12 px, chaque bouton de ${CIBLE} px`, !v.dedans.length && !v.dessus.length && v.plusPetit >= 12 && v.boutonsMin >= CIBLE, `${[...v.dedans, ...v.dessus].slice(0, 3).join(' · ')} · ${v.plusPetit} px · ${v.boutonsMin} px`);

  exiger(`${nom} · aucune erreur de page`, !erreurs.length, erreurs.slice(0, 2).join(' · '));
  await page.close();
}

/*
 * LA PIÈCE RESTE OUVERTE, ET LA TUILE LE DIT (JP, 21 déc. 2026 : *Elle reste ouverte*). À 390 × 844 : le porteur
 * patine (une case sûre), puis un coéquipier patine. Le porteur garde sa passe : sa tuile dit « en cours » et se
 * touche encore. Puis il fait son geste : le coéquipier ouvert est fermé (« a joué »), le porteur aussi.
 */
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  await ouvrir(page, false, true);
  const q = await page.evaluate(() => { const j = [...document.querySelectorAll('#tableModal .t-jeton.mienne')].find(e => e.querySelector('.t-rondelle')); return j ? j.dataset.jeton.slice(2) : null; });
  const autres = (await page.$$eval('#tableModal .t-tuile[data-tuile]', bs => bs.map(b => b.dataset.tuile))).filter(r => r !== q);
  const ordre = await page.$$eval('#tableModal .t-tuile', bs => bs.map(b => b.dataset.tuile || ''));
  // L'état d'une tuile par sa place (une tuile qui ne se touche plus perd son `data-tuile`).
  const etat = r => page.$$eval('#tableModal .t-tuile', (bs, n) => { const b = bs[n]; return b ? `${(b.className.match(/etat-(\w+)/) || [])[1] || ''}${b.dataset.tuile ? '' : ' (pas touchable)'}` : '?'; }, ordre.indexOf(r));
  // Patiner une pièce : sa tuile, puis une case offerte sans dé (ni hachurée, ni un contact) qu'un doigt touche vraiment.
  const patiner = async r => {
    await page.click(`#tableModal .t-tuile[data-tuile="${r}"]`); await page.waitForTimeout(250);
    const ok = await page.evaluate(() => {
      const c = [...document.querySelectorAll('#tableModal .t-case.t-offre-deplacer:not(.t-offre-pari)')].find(e => { const b = e.getBoundingClientRect(); const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return b.width && (t === e || e.contains(t)); });
      if (!c) return false; c.click(); return true;
    });
    await page.waitForTimeout(800);
    return ok;
  };
  const p1 = autres[0];
  const a1 = q && await patiner(q), a2 = await patiner(p1);
  const apres = await etat(q);
  if (DOSSIER) await page.screenshot({ path: `${DOSSIER}/ouverte-390x844.png` });
  exiger('la pièce ouverte · le porteur a patiné, un coéquipier a patiné : le porteur garde son geste, sa tuile dit « en cours » et se touche',
    !!q && a1 && a2 && apres === 'encours', `${q} : ${apres} (patins ${a1}/${a2})`);
  // Le porteur fait son geste : le plus sûr qu'on lui offre.
  let fait = false, ferme = '', porteurApres = '';
  if (apres === 'encours') {
    await page.click(`#tableModal .t-tuile[data-tuile="${q}"]`); await page.waitForTimeout(300);
    const best = await page.$$eval('#tableModal .t-geste[data-geste]:not([data-geste="patin"])', bs => {
      const v = bs.map((b, i) => ({ i, p: Number((b.innerText.match(/(\d+)\s*%/) || [])[1] || 100) })).sort((x, y) => y.p - x.p)[0];
      return v ? v.i : -1;
    });
    if (best >= 0) {
      await (await page.$$('#tableModal .t-geste[data-geste]:not([data-geste="patin"])'))[best].click();
      await page.waitForTimeout(800);
      // Le duel prend la place des tuiles le temps du jet (1er janv. 2027) : on le ferme pour les relire.
      const suite = await page.$('#tableModal .t-suite');
      if (suite) { await suite.click(); await page.waitForTimeout(700); }
      fait = true;
      ferme = await etat(p1); porteurApres = await etat(q);
    }
  }
  const mien = await page.$('#tableModal .tb-tour.mien');
  exiger('la pièce ouverte · le porteur a fait son geste : le coéquipier ouvert est fermé (« a joué »)',
    fait && (!mien || /^joue/.test(ferme)), !fait ? 'aucun geste joué' : mien ? `${p1} : ${ferme} · ${q} : ${porteurApres}` : 'le geste a fini le tour');
  exiger('la pièce ouverte · aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' · '));
  await page.close();
}
await browser.close();
process.exit(verdict("L'écran du tour") ? 0 : 1);
