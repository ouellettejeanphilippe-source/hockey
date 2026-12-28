/*
 * LE DOS LISIBLE, CARTE PAR CARTE (V36, tranche 2, docs/refonte-v36-main-lisible.md ; JP, 18 déc. 2026 : *le UI pour les cartes, c'est épouvantable
 * comme joueur* — 150 noms sur 193 rétrécissaient sous 8 px). Chaque carte du jeu et chaque adjoint, tels que la rangée de l'arrêt les dessine :
 *
 *   1. le robot bâtisseur joue des soirs de la run bêta (graine fixe) ; dans chacun, ta main tient TOUTES les cartes de `CARTES` et ta ceinture tous
 *      les adjoints, et le match roule d'un arrêt à l'autre : chaque carte s'y montre jouable (son option) ou, si elle attend
 *      son moment, choisie pour tourner la page (« Changer », dans « Mon paquet ») ;
 *   2. Chromium pose chaque dos dans la feuille du jeu, à 128 px (390 × 844) et à 150 px (1440 × 900), et mesure : aucun texte sous 12 px ; le nom
 *      entier, sur trois lignes au plus, jamais coupé ; la ligne d'effet sur deux lignes au plus ; rien ne sort du carton ;
 *   3. chaque carte de `CARTES` a été vue, et chaque adjoint offert.
 *
 * Une carte jouable a toujours sa ligne d'effet : ses chiffres ou, sans chiffre, ses mots courts (26 déc. 2026 ; dix cartes n'en avaient pas).
 *
 *   node scripts/check_dos.mjs http://localhost:8000      (une minute ; `SOIRS` 3, `GRAINE` 7)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun, enLisant, DONNEES } from './lib/run_robot.mjs';
import { ouvrirSeance, figer, entamerLeMatch, matchACartes, paquetDuMatch } from '../js/run.js';
import { avancer, CARTES, ADJOINTS } from '../js/combat.js';
import { brancherLArret, feuilleHtml } from '../js/arret.js';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;

const BASE = process.argv[2] || 'http://localhost:8000', DOSSIER = process.argv[3] || null;
const SOIRS = Number(process.env.SOIRS || 6), GRAINE = Number(process.env.GRAINE || 7), ASSEZ = new Error('assez de soirs');
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const X = { esc, mug: () => '', court: c => c, vif: () => '#000', E: null };
brancherLArret(X);

/* 1. Les arrêts, ta main pleine de toutes les cartes. */
const gardes = [];
try { await jouerLaRun('malin', GRAINE, { beta: true, espion: (m, S) => { if (m !== 'soir') return; gardes.push(JSON.parse(JSON.stringify(figer(S)))); if (gardes.length >= SOIRS) throw ASSEZ; } }); } catch (e) { if (e !== ASSEZ) throw e; }
const vivants = new Map(), morts = new Map(), noms = new Map(Object.values(CARTES).map(d => [d.nom, d]));
/* Les adjoints qu'un arrêt offre (js/combat.js `construire`) ; les autres se jouent ailleurs (la pochette, le soir). */
const OFFERTS = ['physio', 'video', 'contesteur', 'motivateur', 'replacement', 'defenseurs', 'avants', 'habiletes', 'tableau', 'medecin', 'avantage', 'desavantage', 'mises', 'gardiens', 'eclaireur'];
const NOMS_ADJ = new Set(OFFERTS.map(k => ADJOINTS[k].nom));
/* Celles qui attendent sans pouvoir se tourner (les maudites) : jamais de dos dans la rangée, leur nom et leur raison dans « Mon paquet ». */
const gelees = new Set();
let arrets = 0;
gardes.forEach((R0, n) => {
  const S0 = ouvrirSeance(DONNEES, JSON.parse(JSON.stringify(R0))); entamerLeMatch(S0, paquetDuMatch(S0.R, null));
  const M = matchACartes(S0), h = M.humain, S = M[h], lire = enLisant(`dos:${n}`);
  S.main = Object.keys(CARTES).map((cle, i) => ({ id: `dos${i}`, cle }));
  for (let k = 0; !M.fini && k < 300; k++) {
    if (k > 0 && M.attente) { X.E = { feuille: { sorte: 'main' } }; for (const [, nm] of feuilleHtml(M).matchAll(/<li><span><b>([^<]*)<\/b>[^<]+<\/span><\/li>/g)) gelees.add(nm.replace(/&#39;/g, '\'')); }
    // Un arrêt n'offre qu'un adjoint : la ceinture n'en porte qu'un à la fois, chacun son tour.
    for (const a of Object.keys(ADJOINTS)) S.ceinture[a] = a === OFFERTS[(k + n * 7) % OFFERTS.length] ? 3 : 0;
    if (k > 0 && M.attente) {
      arrets++;
      X.E = { feuille: { sorte: 'moment', pris: [] } };
      // Une carte qui attend n'est plus dans la rangée (JP, 28 déc. 2026) : son dos s'y voit quand on la choisit pour tourner la page.
      const nomDe = g => CARTES[g.carteTournee].nom, attendent = M.attente.m[h].options.filter(g => g.sorte === 'geste' && !vivants.has(nomDe(g)) && !morts.has(nomDe(g)));
      const html = [[], ...attendent.map(g => [g.cle])].map(pris => { X.E.feuille.pris = pris; return feuilleHtml(M); }).join('');
      for (const b of html.match(/<button type="button" class="cj-carte[^"]*"[\s\S]*?<\/button>/g) || []) {
        const nom = (b.match(/<span class="cjd-nom">([^<]*)<\/span>/) || [])[1]; if (!nom) continue;
        const nu = nom.replace(/&#39;/g, '\'').replace(/&amp;/g, '&').replace(/ ★$/, ''), mort = /class="cj-dos [^"]*morte|Touche : tourner la page/.test(b);
        const L = mort ? morts : vivants; if (!L.has(nu)) L.set(nu, b);
      }
    }
    avancer(M, M.attente ? 'coach' : lire(M));
  }
});
const tous = [...new Set([...vivants.keys(), ...morts.keys()])];
const manquent = Object.values(CARTES).map(d => d.nom).filter(nm => !vivants.has(nm) && !morts.has(nm) && !gelees.has(nm));
exiger('chaque carte du jeu se montre : son dos dans la rangée, ou son nom et ce qu\'elle attend dans « Mon paquet »', !manquent.length, `${Object.keys(CARTES).length - manquent.length} sur ${Object.keys(CARTES).length} en ${arrets} arrêts, dont ${[...gelees].filter(nm => !vivants.has(nm) && !morts.has(nm)).length} au paquet seulement${manquent.length ? ` ; manquent : ${manquent.slice(0, 5).join(', ')}` : ''}`);
const adjVus = [...vivants.keys()].filter(nm => NOMS_ADJ.has(nm));
informer('les adjoints offerts', `${adjVus.length} sur ${NOMS_ADJ.size} : ${adjVus.join(', ')}`);
const sansLigne = [...vivants.entries()].filter(([, b]) => !b.includes('class="cjd-fx"')).map(([nm]) => nm);
exiger('chaque carte jouable dit ce qu\'elle fait : ses chiffres, ou ses mots courts (`bref`)', !sansLigne.length, sansLigne.length ? `${sansLigne.length} muettes : ${sansLigne.join(', ')}` : `${vivants.size} cartes`);
exiger('« Le policier » dit ce que rapporte une bagarre gagnée (il ne montrait que Vise, Coûte et Durée)', !sansLigne.includes('Le policier') && (!vivants.has('Le policier') || /Gagnée : leurs tirs −\d+/.test(vivants.get('Le policier'))), vivants.has('Le policier') ? 'sa ligne d\'effet est là' : 'pas offerte ici');
const mortsSans = [...morts.entries()].filter(([nm, b]) => !vivants.has(nm) && !b.includes('class="cjd-fx"') && noms.get(nm)?.sorte !== 'maudite').map(([nm]) => nm);
informer('jamais jouables ici, et sans ligne d\'effet', `${mortsSans.length} : ${mortsSans.join(', ')}`);


/* 2. Chaque dos, mesuré dans la feuille du jeu. */
const cartes = [...vivants.values(), ...morts.values()].join('');
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [largeur, hauteur, l] of [[390, 844, 128], [1440, 900, 150]]) {
  const page = await browser.newPage({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: 1 });
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(html => {
    const el = document.createElement('div'); el.id = 'cartesModal'; el.style.cssText = 'position:static;overflow:visible;display:block';
    el.innerHTML = `<div class="cj-rangee" style="overflow:visible;flex-wrap:wrap"><div class="cj-rang" style="flex-wrap:wrap">${html}</div></div>`;
    document.body.replaceChildren(el);
  }, cartes);
  // Le dos se mesure et cède comme à l'arrêt (`ajusterLesDos`, js/carte-jeu.js), une fois ses polices là.
  await page.evaluate(async () => { await document.fonts.ready; const { ajusterLesDos } = await import('/js/carte-jeu.js'); ajusterLesDos(document.querySelector('#cartesModal')); });
  if (DOSSIER) await page.screenshot({ path: `${DOSSIER}/dos-${l}.png` });
  const r = await page.evaluate(() => {
    const out = { n: 0, largeurs: new Set(), petits: [], coupes: [], noms3: [], fx2: [] };
    for (const dos of document.querySelectorAll('#cartesModal .cj-dos')) {
      out.n++; const b = dos.getBoundingClientRect(), nom = dos.querySelector('.cjd-nom'), qui = nom ? nom.textContent : '?';
      out.largeurs.add(Math.round(b.width));
      for (const w = document.createTreeWalker(dos, NodeFilter.SHOW_TEXT); w.nextNode();) {
        if (!/\S/.test(w.currentNode.data)) continue;
        const px = parseFloat(getComputedStyle(w.currentNode.parentElement).fontSize); if (px < 12) out.petits.push(`${qui} (${px} px)`);
      }
      for (const e of dos.querySelectorAll('*')) { const r = e.getBoundingClientRect(); if (r.width && (r.bottom > b.bottom - 1 || r.right > b.right - 1 || r.left < b.left || e.scrollWidth > e.clientWidth + 1)) { out.coupes.push(`${qui} : ${e.className} [${[...dos.children].map(c => `${c.className.split(' ')[0].slice(4)} ${Math.round(c.getBoundingClientRect().height)}`).join(', ')} / ${Math.round(b.height)} px]`); break; } }
      const lignes = e => { const s = getComputedStyle(e); return Math.round(e.getBoundingClientRect().height / parseFloat(s.lineHeight)); };
      if (nom && lignes(nom) > 3) out.noms3.push(`${qui} (${lignes(nom)} lignes)`);
      const fx = dos.querySelector('.cjd-fx'); if (fx && lignes(fx) > 2) out.fx2.push(`${qui} : ${fx.textContent}`);
    }
    out.cede = `${document.querySelectorAll('#cartesModal .cj-dos.serre').length} dos`;
    return { ...out, largeurs: [...out.largeurs] };
  });
  exiger(`à ${l} px : chaque dos a sa largeur`, r.n === vivants.size + morts.size && r.largeurs.length === 1 && r.largeurs[0] === l, `${r.n} dos, ${r.largeurs.join(', ')} px`);
  exiger(`à ${l} px : aucun texte sous 12 px`, !r.petits.length, r.petits.slice(0, 4).join(' | '));
  exiger(`à ${l} px : aucun nom de plus de trois lignes (le plus long du jeu compris)`, !r.noms3.length, r.noms3.slice(0, 4).join(' | '));
  exiger(`à ${l} px : rien ne sort du carton, rien de coupé`, !r.coupes.length, `${r.coupes.length} ${r.coupes.slice(0, process.env.TOUT ? 999 : 4).join(' | ')}`);
  exiger(`à ${l} px : la ligne d'effet tient sur deux lignes`, !r.fx2.length, r.fx2.slice(0, 4).join(' | '));
  informer(`à ${l} px : les dos qui disent leur chiffre plus petit pour tenir`, r.cede);
  await page.close();
}
await browser.close();
verdict('Le dos lisible, carte par carte');
