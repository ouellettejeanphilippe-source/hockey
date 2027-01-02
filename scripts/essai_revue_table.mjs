/*
 * CE QUE LE CRITIQUE A VU EN JOUANT SUR TABLE, À 390 × 844 (la revue du 21 déc. 2026, 4.243.0 et 4.244.0 en ligne :
 * deux matchs rapides et un tournoi). Chaque bogue qu'il a trouvé et qui se juge a sa scène ici, posée sans tirage
 * quand elle peut l'être ; chacune rougissait sur main avant la correction.
 *
 *   le tour qui finit         un raté de l'adversaire ne dit pas « Ton tour finit » : le moteur dit le camp (`finTour`),
 *                              l'écran écrit « Ton tour finit » ou « Le tour de BOS finit »
 *   la bataille               une bataille armée ne peint pas les autres tuiles « en jeu » : perdue, le tour continue
 *   la feuille                « 1 lancer », « 1 mise en échec », « 1 revirement » ; « Continuer » fait 44 px
 *   le verdict du contact     une mise en échec réussie ne se dit pas « ÉCHEC ! » (qui se lit « raté »)
 *   le repêchage              à 390 px, aucun nom de joueur coupé, ni une étiquette ni un chiffre du bandeau
 *
 * Puis ce qui ne se lisait pas (la PR « lire le jeu », aucune règle ne change) :
 *
 *   le dé                     le duel au complet (1er janv. 2027) : deux visages, deux dés, deux totaux ; rien avant l'arrêt du dé
 *   le but                    sa carte prend le panneau, le filet s'allume, la vue va au filet ; toucher la glace passe (1er janv. 2027)
 *   la punition               sa carte dit qui sort, pour combien de tours, et à combien on joue (1er janv. 2027)
 *   le tour adverse           chaque geste dit qui fait quoi et son compte, puis son dé décomposé
 *   les camps                 Tampa - Los Angeles 1997-98 : le visiteur cerné de tirets ; la rondelle à 11 px
 *   le tournoi                le hub dit l'enjeu et un rapport d'éclaireur ; le bilan, ton parcours en une phrase
 *   les onglets               pendant le tournoi : Meneurs et Équipes ont leurs visages et toute la page, Lignes montre les lignes
 *                              du prochain match, Joueurs ce que tes joueurs font au tournoi (31 déc. 2026)
 *   Nouvelle partie           « Jouer un match rapide » se voit sans défiler
 *
 *   node scripts/essai_revue_table.mjs http://localhost:8000 [dossier-de-captures]
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exiger, informer, verdict } from './verdict.mjs';
import { autoRoster, registerHiddenRatings } from '../js/sim.js';
import { equipeDeTable, nouveauMatch, eqDe, appliquerVol, appliquerEchec, iaTour, porteur } from '../js/table.js';
import { LANCER, RAPIDE, tourner, auTournoi } from './lib/nouvelle_partie.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;
const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || null;
if (DOSSIER) fs.mkdirSync(DOSSIER, { recursive: true });

/* ---------- 1. Le tour qui finit, au moteur : le raté dit son camp ---------- */
{
  const shard = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'seasons', '1976-77.json'), 'utf8'));
  const club = t => { const pool = shard.players.filter(p => p.t === t).map(p => ({ ...p })); pool.forEach(registerHiddenRatings); return autoRoster(pool); };
  const nouveau = g => nouveauMatch(equipeDeTable('MTL 1976-77', 'MTL', club('MTL'), 'A'), equipeDeTable('BOS 1976-77', 'BOS', club('BOS'), 'B'), g);
  const lus = [];
  for (const [geste, appliquer, jet] of [['harponnage', appliquerVol, { reussi: false, de: 3 }], ['mise en échec', appliquerEchec, { issue: 'rate', reussi: false, de: 3 }]]) {
    const m = nouveau(`revue-${geste}`);
    if (m.tour !== 'B') iaTour(m);
    const [x, cible] = [eqDe(m, 'B').pieces.find(p => !p.gardien && p !== porteur(m)), eqDe(m, 'A').pieces.find(p => !p.gardien)];
    appliquer(m, x, cible, jet);
    const e = m.fil.find(f => f.genre === 'rate');
    lus.push({ geste, e });
  }
  exiger('le tour qui finit : un raté de l\'adversaire porte son camp, et le moteur n\'écrit pas « Ton tour »',
    lus.every(({ e }) => e && e.finTour === 'B' && !/ton tour/i.test(e.texte)),
    lus.map(({ geste, e }) => `${geste} : ${e ? `« ${e.texte} » (${e.finTour || 'sans camp'})` : 'aucune ligne'}`).join(' · '));
}

/* ---------- 2. Le verdict du contact, à sa source ---------- */
{
  const src = fs.readFileSync(path.join(ROOT, 'js', 'plateau.js'), 'utf8');
  const mot = (src.match(/^\s*echec:\s*\['([^']+)'/m) || [])[1] || '';
  exiger('le verdict d\'une mise en échec réussie ne se dit pas « échec »', mot && !/ÉCHEC/i.test(mot), `« ${mot} »`);
  // L'égalité dit à qui elle va et pourquoi : la règle de `gagneAuxTotaux` (à qui joue la rondelle, sinon à qui défend).
  const egalite = (src.match(/`Égalité : elle va à qui \$\{j\.rondelle \? '([^']+)' : '([^']+)'\}/) || []).slice(1);
  exiger('une égalité au dé dit à qui elle va : à qui joue la rondelle, sinon à qui défend',
    egalite.length === 2 && /joue la rondelle/.test(egalite[0]) && /défend/.test(egalite[1]), egalite.length ? egalite.join(' / ') : 'la ligne ne le dit pas');
}

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
const erreurs = [];
page.on('pageerror', e => erreurs.push(e.message));
const capture = async nom => { if (DOSSIER) await page.screenshot({ path: path.join(DOSSIER, `${nom}.png`) }); };

/* Ouvre le plateau sur Canadiens - Bruins 1976-77, la scène posée par `scene` (son nom, lu dans la page). */
async function ouvrir(scene, [saison, ta, tb] = ['1976-77', 'MTL', 'BOS']) {
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.evaluate(async ([scene, saison, ta, tb]) => {
    const [sim, table, logos, plateau, game] = await Promise.all([import('/js/sim.js'), import('/js/table.js'), import('/js/logos.js'), import('/js/plateau.js'), import('/js/game.js')]);
    const shard = await (await fetch(`/data/seasons/${saison}.json`)).json();
    const club = t => { const pool = shard.players.filter(p => p.t === t).map(p => ({ ...p })); pool.forEach(sim.registerHiddenRatings); return sim.autoRoster(pool); };
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const menu = document.getElementById('menuDepart');
    if (menu) menu.style.display = 'none';
    const T = table;
    const libre = (m, r, c) => r >= 1 && r < T.RANGS - 1 && c >= 1 && c < T.COLS - 1 && !T.surLaGlace(m).some(x => x.r === r && x.c === c) && !T.estFilet(r, c);
    const SCENES = {
      /* La bataille : la rondelle libre sur la case voisine, un adversaire collé à elle ET à ta pièce (ta pièce peut donc
         aussi le frapper : un pari qui finirait le tour). Armer la bataille ne doit pas peindre les autres « en jeu ». */
      bataille: m => {
        if (m.tour !== 'A') T.iaTour(m);
        const p = T.eqDe(m, 'A').pieces.find(x => !x.gardien && x !== T.porteur(m));
        const x = T.eqDe(m, 'B').pieces.find(y => !y.gardien && y !== T.porteur(m));
        for (let r = 3; r < T.RANGS - 3; r++) for (let c = 2; c < T.COLS - 2; c++) {
          if (![[r, c], [r, c - 1], [r - 1, c]].every(([a, b]) => libre(m, a, b))) continue;
          m.rondelle = { libre: { r, c } };
          p.r = r; p.c = c - 1; x.r = r - 1; x.c = c;
          if (T.bataillePossible(m, p, { r, c }) && T.deplacementsDe(m, p).some(v => v.r === r && v.c === c)) { window.__scene = { piece: p.role, r, c }; return; }
        }
        window.__scene = null;
      },
      /* Le tir : ton centre porte la rondelle sur une case d'où il peut tirer. Le dé doit se décomposer des deux côtés. */
      tir: m => {
        if (m.tour !== 'A') T.iaTour(m);
        const p = T.eqDe(m, 'A').pieces.find(x => x.role === 'C');
        for (let r = 1; r < T.RANGS - 1; r++) for (let c = 2; c < T.COLS - 2; c++) {
          if (!libre(m, r, c)) continue;
          p.r = r; p.c = c; m.rondelle = { piece: p };
          if (T.peutTirer(m, p)) { window.__scene = { piece: p.role }; return; }
        }
        window.__scene = null;
      },
      /* Le but : le même tir, le tireur jette un 6 et le gardien un 1. */
      but: m => { SCENES.tir(m); const de = m.de, forces = [0.99, 0]; m.de = () => (forces.length ? forces.shift() : de()); },
      /* La punition : ta pièce collée à un adversaire le frappe, sort un 1, et l'arbitre siffle. */
      punition: m => {
        if (m.tour !== 'A') T.iaTour(m);
        const p = T.eqDe(m, 'A').pieces.find(x => x !== T.porteur(m)), x = T.eqDe(m, 'B').pieces.find(y => y !== T.porteur(m));
        for (let r = 10; r < T.RANGS - 3; r++) for (let c = 2; c < T.COLS - 2; c++) {
          if (!libre(m, r, c) || !libre(m, r - 1, c)) continue;
          p.r = r; p.c = c; x.r = r - 1; x.c = c;
          const de = m.de, forces = [0, 0.9, 0];
          m.de = () => (forces.length ? forces.shift() : de());
          window.__scene = { piece: p.role, nom: p.p.n }; return;
        }
        window.__scene = null;
      },
      /* La fin : le moteur joue jusqu'au dernier tour de la 1re période, ou du match, et c'est à toi de le finir. */
      periode: m => { const dernier = m.toursParPeriode - 1; let g = 0; while (!(m.toursJoues.A >= dernier && m.toursJoues.B >= dernier && m.tour === 'A') && g++ < 4000) T.iaTour(m); window.__m = m; },
      fin: m => { const dernier = m.toursParPeriode - 1; let g = 0; while (!m.fini && !(m.periode === m.periodes && m.toursJoues.A >= dernier && m.toursJoues.B >= dernier && m.tour === 'A') && g++ < 4000) T.iaTour(m); m.A.buts += 3; window.__m = m; },
      perdu: m => { SCENES.fin(m); m.B.buts += 6; },
      /* Le même tour, à égalité : la prolongation s'annonce. */
      egalite: m => { SCENES.fin(m); m.A.buts = m.B.buts; },
      /* Le tour adverse : ton tour, prêt à finir ; on regarde ce que dit la ligne pendant le sien. */
      adverse: m => { if (m.tour !== 'A') T.iaTour(m); window.__scene = { ok: true }; },
      /* La feuille : le match joué jusqu'au bout, et un club à un lancer, une mise en échec, un revirement. */
      feuille: m => {
        let g = 0;
        while (!m.fini && g++ < 4000) T.iaTour(m);
        window.__m = m;
        Object.assign(m.A, { tirs: 1, echecs: 1, revirements: 1 });
        window.__scene = { fini: m.fini };
      },
    };
    plateau.ouvrirTable({
      A: table.equipeDeTable(`${ta} ${saison}`, ta, club(ta), 'A'),
      B: table.equipeDeTable(`${tb} ${saison}`, tb, club(tb), 'B'),
      graine: `revue-${scene}`, titre: 'Essai', sousTitre: 'La revue',
      ctx: { esc, band: logos.getTeamBand, vive: logos.couleurVive, logo: logos.getTeamLogoHtml, mug: game.headshotHtml, court: (await import('/js/bilan.js')).teamShort, niveau: () => 'PRO', preparer: SCENES[scene] },
      onTermine: () => {},
    });
  }, [scene, saison, ta, tb]);
  await page.waitForTimeout(900);
}

/* ---------- 3. La bataille armée : le tour continue, aucune tuile « en jeu » ---------- */
await ouvrir('bataille');
const sb = await page.evaluate(() => window.__scene);
if (sb) {
  await page.click(`#tableModal .t-tuile[data-tuile="${sb.piece}"]`);
  await page.waitForTimeout(250);
  await page.click(`#tableModal .t-case[data-r="${sb.r}"][data-c="${sb.c}"]`, { force: true });
  await page.waitForTimeout(300);
}
const lb = await page.evaluate(() => ({ ligne: (document.querySelector('#tableModal .t-ligne') || {}).innerText || '', enJeu: document.querySelectorAll('#tableModal .t-tuile.etat-enjeu').length }));
await capture('revue-1-bataille');
exiger('la bataille armée : « ton tour continue », et aucune autre tuile « en jeu »',
  !!sb && /Bataille/.test(lb.ligne) && /ton tour continue/.test(lb.ligne) && lb.enJeu === 0,
  sb ? `« ${lb.ligne.replace(/\s+/g, ' ').slice(0, 90)} » · ${lb.enJeu} tuile(s) en jeu` : 'la scène ne s\'est pas posée');

/* ---------- 4. La feuille : les pluriels, « Continuer » de 44 px ---------- */
await ouvrir('feuille');
await page.click('#tableModal .t-resultat').catch(() => {});
await page.waitForTimeout(400);
const lf = await page.evaluate(() => {
  const b = document.querySelector('#tableModal .t-feuille-suite');
  const r = b && b.getBoundingClientRect();
  return { rangs: document.querySelectorAll('#tableModal .mt-cmp tr').length, chiffres: [...document.querySelectorAll('#tableModal .mt-etoiles small')].flatMap(s => s.textContent.split(/ · |, /)).map(s => s.trim()), bouton: r ? [Math.round(r.width), Math.round(r.height)] : null };
});
await capture('revue-2-feuille');
const fautes = lf.chiffres.filter(t => /^[01] \S+s\b/.test(t) || /^(?:[2-9]|\d\d+) (?:but|passe|lancer|arrêt|revirement|mise|punition)\b(?!s)/.test(t));
exiger('la feuille : sept stats côte à côte, et aux étoiles « 1 but », « 1 lancer » (le pluriel suit le nombre)', lf.rangs === 7 && lf.chiffres.length >= 3 && !fautes.length, fautes.length ? fautes.join(' · ') : lf.chiffres.slice(0, 4).join(' · '));
exiger('la feuille : « Continuer » fait 44 px au moins', !!lf.bouton && Math.min(...lf.bouton) >= 44, lf.bouton ? `${lf.bouton[0]} × ${lf.bouton[1]} px` : 'introuvable');

/* ---------- 4 bis. Le résumé raconte chaque but, et chaque joueur n'a qu'une rangée (JP, 2 janv. 2027, sur maquette) ---------- */
for (const [width, height] of [[1366, 768], [844, 390], [360, 640], [390, 844]]) {
  await page.setViewportSize({ width, height });
  const lus = {};
  for (const o of ['etoiles', 'joueurs']) {
    await page.click(`#tableModal [data-onglet="${o}"]`);
    await page.waitForTimeout(150);
    if (width === 390 || width === 1366) await capture(`revue-2-${o}-${width}`);
    lus[o] = await page.evaluate(o => {
      const P = document.querySelector(`#mt-p-${o}`), m = window.__m, T = [...P.querySelectorAll('.tf-table')];
      const coupe = [...P.querySelectorAll('b, small, em, h4, th, td')].filter(e => e.scrollWidth > e.clientWidth + 1).length + (P.scrollWidth > P.clientWidth + 1 ? 1 : 0);
      if (o === 'etoiles') {
        const buts = [...P.querySelectorAll('.tf-buts li')];
        return { buts: buts.length, attendus: m.A.buts + m.B.buts, dernier: (buts.at(-1) || { querySelector: () => ({}) }).querySelector('em').textContent, final: `${m.A.buts} – ${m.B.buts}`, periodes: P.querySelectorAll('h5').length, visages: buts.every(b => b.querySelector('.t-visage')), coupe };
      }
      const rang = t => [...t.querySelectorAll('tbody tr')].map(x => [x.querySelector('th').textContent, ...[...x.querySelectorAll('td')].map(y => +y.textContent)]);
      return { titres: T.map(t => t.querySelector('thead').innerText.replace(/\s+/g, ' ').trim()), buts: T.map(t => rang(t).reduce((n, x) => n + x[1], 0)), attendus: [m.A.buts, m.B.buts], rangs: T.map(t => rang(t).length), fiches: [m.A, m.B].map(e => [...e.fiches.values()].filter(f => f.buts || f.passes || f.echecs || f.vols).length), coupe };
    }, o);
  }
  const { etoiles: e, joueurs: j } = lus;
  exiger(`le résumé à ${width} × ${height} : chaque but, sa période, et le pointage finit au final`, e.buts > 0 && e.buts === e.attendus && e.dernier === e.final && e.periodes >= 3 && e.visages && !e.coupe, JSON.stringify(e));
  exiger(`les joueurs à ${width} × ${height} : un tableau par club, ses quatre titres, chacun une fois`, j.titres.length === 2 && j.titres.every(t => t === 'Joueur Buts Passes Échecs Vols') && `${j.buts}` === `${j.attendus}` && `${j.rangs}` === `${j.fiches}` && !j.coupe, JSON.stringify(j));
}

/* ---------- 6. Le dé se décompose : « dé 4 + TI 5 = 9 contre dé 3 + AR 6 = 9 » ---------- */
// Pendant un jet, [ce que le duel dit au lecteur d'écran, le mot qui suit] ; sinon les deux lignes sous la glace.
const lireLigne = () => page.evaluate(() => {
  const d = document.querySelector('#tableModal .t-duel');
  if (d) return [d.querySelector('.t-duel-totaux').getAttribute('aria-label'), [...d.querySelector('.apres').children].map(e => e.textContent).join(' ').replace(/\s+/g, ' ').trim()];
  return [...(document.querySelector('#tableModal .t-ligne') || { children: [] }).children].map(e => e.innerText.replace(/\s+/g, ' ').trim());
});
/* Le duel tel qu'on le voit : les visages, les totaux et le mot à l'écran, les dés sur la glace, et la part d'un visage qu'un dé couvre. */
const voirLeDuel = () => page.evaluate(() => {
  const vus = s => [...document.querySelectorAll(`#tableModal ${s}`)].filter(e => e.checkVisibility({ checkVisibilityCSS: true })), boite = e => e.getBoundingClientRect();
  const sur = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) / (b.width * b.height);
  const des = vus('.t-de-glace:not([hidden]) .t-dg').map(boite), tetes = vus('.t-jeton').map(boite);
  return { visages: vus('.t-duel .t-visage').length, totaux: vus('.t-duel-totaux .roule > span').map(e => e.textContent), mot: vus('.t-duel-mot b').map(e => e.textContent).join(' · '), des: des.length,
    couvre: Math.max(0, ...des.flatMap(a => tetes.map(b => sur(a, b)))), perdu: vus('.t-tuile').length, coupe: vus('.t-duel :is(b, small)').filter(e => e.scrollWidth > e.clientWidth + 1).length };
});
const DECOMPOSE = /dé \d \+ (?:[A-Z]{2} )?\d+(?: [+−] \d+)? = \d+/;
await ouvrir('tir');
const st = await page.evaluate(() => window.__scene);
const serre = [];
let lt = [], roule = null, arrete = null;
if (st) {
  await page.click(`#tableModal .t-tuile[data-tuile="${st.piece}"]`);
  await page.waitForTimeout(250);
  await page.click('#tableModal [data-geste="tir"]').catch(() => {});
  roule = await voirLeDuel();
  await page.waitForTimeout(1300);
  arrete = await voirLeDuel();
  // Le pire jet tient : deux totaux à deux chiffres et un ajout de plus, du petit téléphone au grand, sans toucher les dés.
  for (const w of [360, 390, 430]) {
    await page.setViewportSize({ width: w, height: 844 }); await page.waitForTimeout(150);
    serre.push(await page.evaluate(() => {
      const d = document.querySelector('#tableModal .t-duel'); if (!d) return -99;
      d.querySelectorAll('.t-duel-totaux .roule > span:last-child').forEach(e => { e.textContent = '12'; });
      d.querySelectorAll('.t-duel-camp small').forEach(e => { e.lastChild.textContent = '+6 DE −3'; });
      const t = d.querySelector('.t-duel-totaux').getBoundingClientRect(), txt = [...d.querySelectorAll('.t-duel-camp small')].map(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); });
      return Math.round(Math.min(t.left - txt[0].right, txt[1].left - t.right));
    }));
  }
  await page.setViewportSize({ width: 390, height: 844 });
  lt = await lireLigne();
}
await capture('revue-4-de');
const deux = lt.join(' ').split(' contre ');
exiger('le dé se décompose des deux côtés : le dé, le nombre de la fiche, le total — le tien et celui d\'en face',
  !!st && deux.length === 2 && DECOMPOSE.test(deux[0]) && DECOMPOSE.test(deux[1]),
  st ? `« ${lt.join(' / ')} »` : 'la scène ne s\'est pas posée');

exiger('pendant que les dés roulent, le duel tait le résultat : « ? » contre « ? », aucune tuile',
  !!roule && roule.totaux.join('') === '??' && !roule.perdu && !/arrêté|but/i.test(roule.mot), JSON.stringify(roule));
exiger('les dés arrêtés : deux visages, deux dés sur la glace qui ne couvrent personne, les deux totaux, aucun mot coupé',
  !!arrete && arrete.visages === 2 && arrete.des === 2 && arrete.couvre < 0.2 && arrete.totaux.every(t => /^\d+$/.test(t)) && arrete.totaux.length === 2 && !arrete.coupe, JSON.stringify(arrete));

exiger('le pire jet tient sur la ligne du duel : « 12 contre 12 » ne touche aucun dé à 360, 390 et 430 px', serre.length === 3 && serre.every(x => x >= 2), serre.join(' · '));

/* ---------- 6 bis. Couché (31 déc. 2026) : la glace élargie, les cinq noms, rien sous le pli, le tableau sans chevauchement ---------- */
{
  const lus = [];
  for (const [width, height] of [[667, 375], [844, 390], [932, 430]]) {
    await page.setViewportSize({ width, height });
    await ouvrir('tir');
    const s = await page.evaluate(() => window.__scene);
    await page.click(`#tableModal .t-tuile[data-tuile="${s.piece}"]`);
    await page.waitForTimeout(400);
    lus.push(await page.evaluate(() => {
      const b = q => document.querySelector(`#tableModal ${q}`).getBoundingClientRect(), noms = [...document.querySelectorAll('#tableModal .t-tuile b')];
      return { glace: b('.t-plateau').width / innerWidth, noms: noms.filter(n => n.offsetWidth).length, bas: b('.t-finir').bottom <= innerHeight, haut: b('.t-ligne').top >= b('.t-sous').bottom - 1,
        score: [...document.querySelectorAll('#tableModal .pt > *')].every(c => c.scrollWidth <= c.clientWidth + 1) };
    }));
  }
  await capture('revue-4b-couche');
  exiger('couché, la glace prend au moins 44 % de la largeur, les cinq noms se lisent et le panneau tient à l\'écran', lus.every(l => l.glace >= 0.44 && l.noms === 5 && l.bas && l.haut && l.score), JSON.stringify(lus));
  await page.setViewportSize({ width: 390, height: 844 });
}

/* ---------- 6 ter. Un but se regarde (JP, 1er janv. 2027, sur maquette) ---------- */
for (const [width, height] of [[390, 844], [360, 640], [844, 390], [1366, 768]]) {
  await page.setViewportSize({ width, height });
  await ouvrir('but');
  const s = await page.evaluate(() => window.__scene);
  await page.click(`#tableModal .t-tuile[data-tuile="${s.piece}"]`);
  await page.waitForTimeout(250);
  await page.click('#tableModal [data-geste="tir"]');
  await page.click('#tableModal .t-suite');
  const vue = await page.waitForSelector('#tableModal .t-but-carte', { timeout: 4000 }).catch(() => null);
  await page.waitForTimeout(400);
  const b = vue && await page.evaluate(() => {
    const q = x => document.querySelector(`#tableModal ${x}`), c = q('.t-but-carte'), p = q('.t-plateau').getBoundingClientRect(), l = q('.t-lumiere').getBoundingClientRect();
    return c && { dit: c.innerText.replace(/\s+/g, ' '), visage: !!c.querySelector('.t-visage'), coupe: [...c.querySelectorAll('strong, b, small, em')].filter(e => e.scrollWidth > e.clientWidth + 1).length,
      tient: c.getBoundingClientRect().bottom <= innerHeight, lumiere: l.width > 0 && l.left >= p.left && l.right <= p.right && l.bottom > p.top && l.top < p.bottom,
      des: document.querySelectorAll('#tableModal .t-de-glace:not([hidden])').length, loupe: q('.t-glace').classList.contains('t-loupe') };
  });
  if (width === 390) await capture('revue-4c-but');
  exiger(`un but à ${width} × ${height} : la carte dit qui, son compte, l'aide et le pointage ; le filet s'allume à l'écran, rien de coupé`,
    !!b && /^BUT ! 1 – 0 \S+ mène \S+ Son 1er du match, (sans aide|sur une passe d(e |').+) \d+ contre \d+ devant /.test(b.dit) && b.visage && !b.coupe && b.tient && b.lumiere && !b.des && b.loupe === (width < 1000), JSON.stringify(b));
  if (width !== 390) continue;
  await page.click('#tableModal .t-plateau');
  await page.waitForTimeout(60);
  const apres = await page.evaluate(() => ({ carte: !!document.querySelector('#tableModal .t-but-carte'), duel: !!document.querySelector('#tableModal .t-duel') }));
  exiger('toucher la glace devant un but passe tout de suite à la suite, et le duel du tir ne revient pas', !apres.carte && !apres.duel, JSON.stringify(apres));
}
await page.setViewportSize({ width: 390, height: 844 });

/* ---------- 6 quater. Une punition dit qui, combien de temps, et à combien on joue (JP, 1er janv. 2027, sur maquette) ---------- */
for (const [width, height] of [[390, 844], [360, 640], [844, 390], [1366, 768]]) {
  await page.setViewportSize({ width, height });
  await ouvrir('punition');
  const s = await page.evaluate(() => window.__scene);
  await page.click(`#tableModal .t-tuile[data-tuile="${s.piece}"]`);
  await page.waitForTimeout(300);
  await page.click('#tableModal [data-geste="echec"]');
  await page.click('#tableModal .t-suite');
  await page.waitForSelector('#tableModal .t-puni-carte', { timeout: 4000 }).catch(() => null);
  await page.waitForTimeout(350);
  const b = await page.evaluate(() => {
    const q = x => document.querySelector(`#tableModal ${x}`), c = q('.t-puni-carte');
    return c && { dit: c.innerText.replace(/\s+/g, ' '), pastille: (q('.tb-cachot') || {}).innerText || '', visage: !!c.querySelector('.t-visage'), tient: c.getBoundingClientRect().bottom <= innerHeight,
      coupe: [...c.querySelectorAll('strong, b, small, em')].filter(e => e.scrollWidth > e.clientWidth + 1).length };
  });
  if (width === 390) await capture('revue-4d-punition');
  const lu = b && b.dit.match(/^PUNITION (\d) tours? (\S+) au cachot Tu joues à 4 contre 5\. Un but contre toi le libère\.$/);
  exiger(`une punition à ${width} × ${height} : la carte dit qui sort, le même compte que la pastille, et à combien on joue`,
    !!lu && s.nom.endsWith(lu[2]) && b.pastille.includes(`${lu[2]} · ${lu[1]}`) && b.visage && b.tient && !b.coupe, JSON.stringify(b));
}
await page.setViewportSize({ width: 390, height: 844 });

/* ---------- 6 quinquies. La fin d'une période se résume, la fin du match dit gagné ou perdu (JP, 2 janv. 2027, sur maquette) ---------- */
const TAILLES = [[390, 844], [360, 640], [844, 390], [1366, 768]];
for (const [scene, carte, tailles] of [['periode', '.t-periode-carte', TAILLES], ['egalite', '.t-periode-carte', [[360, 640]]], ['fin', '.t-fin-carte', TAILLES], ['perdu', '.t-fin-carte', [[390, 844]]]]) {
  for (const [width, height] of tailles) {
    await page.setViewportSize({ width, height });
    await ouvrir(scene);
    // Finir le tour, puis toucher la glace jusqu'à la carte : ce que fait un joueur pressé.
    const b = await page.evaluate(async carte => {
      const q = x => document.querySelector(`#tableModal ${x}`);
      for (let i = 0; i < 300 && !q(carte); i++) { (q('.t-suite') || q('.t-finir'))?.click(); await new Promise(f => setTimeout(f, 50)); }
      await new Promise(f => setTimeout(f, 300));
      const c = q(carte), m = window.__m, suite = q('.t-resultat');
      return c && { dit: c.innerText.replace(/\s+/g, ' ').trim(), buts: `${m.A.buts} – ${m.B.buts}`, tirs: [m.A.tirs, m.B.tirs], visage: !!c.querySelector('.t-visage'), gagne: m.A.buts > m.B.buts,
        tient: (suite || c).getBoundingClientRect().bottom <= innerHeight, coupe: [...c.querySelectorAll('strong, b, small, em')].filter(e => e.scrollWidth > e.clientWidth + 1).length };
    }, carte);
    if (width === 390 || scene === 'egalite') await capture(`revue-4e-${scene}`);
    const fini = carte === '.t-fin-carte';
    const juste = b && (fini ? b.dit.startsWith(`${b.gagne ? 'Victoire' : 'Défaite'} ${b.buts} `) && b.gagne === (scene === 'fin') && b.dit.endsWith(`Lancers ${b.tirs[0]} à ${b.tirs[1]}`) && b.visage
      : /^Fin de la \de période \d+ lancers \d+ \d+ mises en échec \d+ Ton meilleur : /.test(b.dit.replace('1re', '1e')) && b.dit.includes('prolongation') === (scene === 'egalite'));
    exiger(`${fini ? 'la fin du match' : 'la fin d’une période'} (${scene}) à ${width} × ${height} : la carte dit ${fini ? 'gagné ou perdu, le pointage et le meilleur' : 'les lancers, les mises en échec et ton meilleur'}`,
      !!juste && b.tient && !b.coupe, JSON.stringify(b));
  }
}
await page.setViewportSize({ width: 390, height: 844 });

/* ---------- 7. Le tour adverse parle : qui fait quoi, et son dé ---------- */
await ouvrir('adverse');
await page.click('#tableModal .t-finir');
const vus = [];
for (let i = 0; i < 60 && vus.length < 12; i++) {
  await page.waitForTimeout(250);
  const l = await lireLigne();
  if (l.length && !vus.some(x => x[0] === l[0])) vus.push(l);
  if (l.length && DECOMPOSE.test(l[0]) && !vus.capture) { vus.capture = true; await capture('revue-5-adverse'); }
  if (await page.$('#tableModal .tb-tour.mien') && i > 4) break;
}
const parle = vus.filter(([h, b]) => /^[A-ZÀ-Ý][\p{L}'’ .-]* : /u.test(h) && DECOMPOSE.test(h) && / (?:contre [^:]+ : dé \d|· il faut \d)/.test(h) && b);
exiger('le tour adverse montre chaque jet : le duel, ses deux dés décomposés, puis ce qui arrive',
  parle.length >= 1, (parle.length ? parle : vus).slice(0, 3).map(x => x.join(' / ')).join(' · ') || 'rien lu');

/* ---------- 8. Les camps : Tampa contre Los Angeles 1997-98, deux anneaux pâles ---------- */
await ouvrir('adverse', ['1997-98', 'TBL', 'LAK']);
const lc = await page.evaluate(() => {
  const s = document.querySelector('#tableModal .t-jeton.sienne'), mi = document.querySelector('#tableModal .t-jeton.mienne');
  const rd = document.querySelector('#tableModal .t-rondelle');
  return { sienne: s ? getComputedStyle(s).outlineStyle : '', mienne: mi ? getComputedStyle(mi).outlineStyle : '', rondelle: rd ? Math.round(rd.getBoundingClientRect().width) : 0 };
});
await capture('revue-6-camps');
exiger('les camps proches : les pièces du visiteur portent un contour en tirets, les tiennes non',
  lc.sienne === 'dashed' && lc.mienne !== 'dashed', `visiteur : ${lc.sienne || '?'} · toi : ${lc.mienne || '?'}`);
exiger('la rondelle se voit en vue entière : 11 px au moins', lc.rondelle >= 11, `${lc.rondelle} px`);

/* ---------- 8 bis. L'accueil du tournoi, ancré comme dans le jeu (31 déc. 2026) : les visages, les boutons à l'écran couché, le classement à l'ordinateur ---------- */
{
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    const [sim, { G }, { lancerTournoi }] = await Promise.all(['sim', 'game', 'modes-table'].map(m => import(`/js/${m}.js`)));
    const pool = (await (await fetch('/data/seasons/1976-77.json')).json()).players.filter(p => p.t === 'MTL').map(p => ({ ...p, season: '1976-77' }));
    pool.forEach(sim.registerHiddenRatings);
    Object.assign(G, { roster: sim.autoRoster(pool), bonus: 'TABLE' });
    document.getElementById('menuDepart').style.display = 'none';
    await lancerTournoi();
  });
  await page.waitForSelector('#hubModal .hub-jouer');
  const lus = [];
  for (const [width, height] of [[320, 640], [390, 844], [667, 375], [844, 390], [1366, 768]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
    lus.push(await page.evaluate(() => {
      const barre = document.querySelector('#navbar').getBoundingClientRect(), bas = barre.width > barre.height ? barre.top : innerHeight, vu = q => { const e = document.querySelector(`#hubModal ${q}`), r = e && e.getBoundingClientRect(); return !!r && r.width > 0 && r.bottom <= bas; };
      return { w: innerWidth, boutons: ['.hub-jouer', '.hub-sauter', '.hub-niveau'].every(vu), cibles: [...document.querySelectorAll('#hubModal .hub-niveau button')].every(b => b.offsetHeight >= 44),
        visages: document.querySelectorAll('#hubModal .eclaireur-visage img').length, classement: vu('.tr-cote'), journee: document.querySelectorAll('#hubModal .hub-volet .tr-match').length };
    }));
    if (width === 844) await capture('revue-7a-tournoi-couche');
  }
  exiger('l\'accueil du tournoi : jouer, passer et le niveau à l\'écran, deux visages, la journée gardée, le classement à côté à l\'ordinateur seulement',
    lus.every(l => l.boutons && l.cibles && l.visages === 2 && l.journee === 3 && l.classement === (l.w === 1366)), JSON.stringify(lus));

  /* ---------- 8 ter. Les onglets pendant le tournoi (31 déc. 2026), deux matchs joués et un blessé dans tes trios ---------- */
  for (let i = 0; i < 2; i++) {
    await page.click('#hubModal .hub-sauter');
    await page.waitForTimeout(300);
    const prendre = await page.$('#trChoix .tr-choix-prendre');
    if (prendre) await prendre.click();
  }
  await page.evaluate(async () => {
    const [{ G }, { getPlayerKey }] = await Promise.all(['game', 'sim'].map(m => import(`/js/${m}.js`)));
    const p = G.tournoi.clubs[0].roster[3];
    // Un seul absent, le nôtre : les deux matchs joués sont au hasard, et un blessé de plus (le seul réserviste avant) laissait sa case sans remplaçant.
    G.tournoi.fil.blesses.clear(); G.tournoi.fil.morts.clear();
    G.tournoi.fil.blesses.set(getPlayerKey(p), 1);
    window.__blesse = p.n;
  });
  const onglets = [];
  for (const [width, height] of [[360, 640], [390, 844], [844, 390], [1366, 768]]) {
    await page.setViewportSize({ width, height });
    const l = { w: width };
    for (const [cle, section] of [['meneurs', 'ligue'], ['equipes', 'ligue'], ['alignement', 'lignes'], ['joueurs', 'joueurs']]) {
      await page.click(`#navbar [data-section="${section}"]`);
      if (section === 'ligue') await page.click(`#sousNav .soustab[data-page="${cle}"]`);
      await page.waitForTimeout(250);
      if (width === 390) await capture(`revue-7b-${cle}`);
      l[cle] = await page.evaluate(() => {
        const vus = q => [...document.querySelectorAll(q)].filter(e => e.getClientRects().length);
        const droite = Math.max(0, ...vus('.tr-club, .tr-meneurs section, .tr-lignes .slot').map(e => e.getBoundingClientRect().right));
        return { bord: innerWidth - droite >= 8, carte: vus('#hubModal .hub-carte').length, visages: vus('.tr-meneur .rond-visage').length, clubs: vus('.tr-club').length,
          tuiles: vus('.tr-lignes .slot[data-k]').length, petites: vus('.tr-lignes .slot').filter(e => e.offsetHeight < 44).length, venu: vus('.tr-lignes .venu').length,
          absent: vus('.tr-lignes .absent').map(e => e.textContent).join(' '), colonnes: vus('.jr-table.au-tournoi th').map(e => e.textContent).join(' '), deborde: document.documentElement.scrollWidth - innerWidth };
      });
    }
    onglets.push(l);
  }
  const nomBlesse = (await page.evaluate(() => window.__blesse)).split(' ').pop();
  exiger('les onglets du tournoi : dix visages au moins aux meneurs, six clubs en cartes, rien ne déborde ni ne touche le bord, la carte du match au Bureau seulement',
    onglets.every(l => l.meneurs.visages >= 10 && l.equipes.clubs === 6 && [l.meneurs, l.equipes, l.alignement, l.joueurs].every(x => !x.carte && x.deborde <= 0 && x.bord)), JSON.stringify(onglets.map(l => [l.w, l.meneurs, l.equipes])));
  exiger('Lignes pendant le tournoi : tes 20 du prochain match en cibles de 44 px, le blessé nommé, son remplaçant cerclé',
    onglets.every(l => l.alignement.tuiles >= 20 && !l.alignement.petites && l.alignement.venu >= 1 && l.alignement.absent.includes(nomBlesse)), JSON.stringify(onglets.map(l => [l.w, l.alignement])));
  exiger('Joueurs pendant le tournoi : les buts, les passes, les mises en échec et les vols du tournoi', onglets.every(l => /^Joueur B A PTS.* MÉ Vols/.test(l.joueurs.colonnes)), onglets[0].joueurs.colonnes);
  await page.click('#navbar [data-section="lignes"]');
  await page.click('.tr-lignes .slot[data-k]');
  await page.waitForTimeout(400);
  exiger('Lignes pendant le tournoi : une tuile ouvre la fiche', await page.evaluate(() => [...document.querySelectorAll('.modal-backdrop:not(#hubModal)')].some(m => m.getClientRects().length && /Shutt/.test(m.textContent))), 'la fiche de Shutt');
  await page.setViewportSize({ width: 390, height: 844 });
}

/* ---------- 9. Le hub du tournoi : l'enjeu, l'éclaireur ; le bilan : ton parcours en une phrase ---------- */
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
const lh = await page.evaluate(async () => {
  const [sim, tournoi, logos] = await Promise.all([import('/js/sim.js'), import('/js/tournoi.js'), import('/js/logos.js')]);
  const shard = await (await fetch('/data/seasons/1976-77.json')).json();
  const club = t => { const pool = shard.players.filter(p => p.t === t).map(p => ({ ...p })); pool.forEach(sim.registerHiddenRatings); return { nom: t, tag: t, season: '1976-77', roster: sim.autoRoster(pool) }; };
  const menu = document.getElementById('menuDepart');
  if (menu) menu.style.display = 'none';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T = tournoi.nouveauTournoi(['MTL', 'BOS', 'PHI', 'NYI', 'BUF', 'TOR'].map(club), 'revue-hub');
  let fini = null;
  tournoi.ouvrirTournoi({ T, ctx: { esc, mug: () => '', logo: logos.getTeamLogoHtml, niveau: () => 'PRO' }, onTermine: t => { fini = t; } });
  const lire = () => ({ enjeu: (document.querySelector('#hubModal .hub-enjeu') || {}).innerText || '', eclaireur: (document.querySelector('#hubModal .hub-eclaireur') || {}).innerText || '' });
  window.__T = T;
  return { avant: lire() };
});
await page.waitForTimeout(300);
await capture('revue-7-hub');
Object.assign(lh, await page.evaluate(async () => {
  const tournoi = await import('/js/tournoi.js'), T = window.__T;
  for (let k = 0; k < 12 && T.champion == null; k++) { const b = document.querySelector('#hubModal .hub-sauter'); if (!b) break; b.click(); await new Promise(r => setTimeout(r, 150)); }
  return { champion: T.champion, parcours: tournoi.parcoursDuTournoi ? tournoi.parcoursDuTournoi(T) : '' };
}));
exiger('le hub dit l\'enjeu (« Les 4 premiers sur 6 vont en séries ») et un rapport d\'éclaireur sur l\'adversaire du jour',
  /4 premiers sur 6/.test(lh.avant.enjeu) && /éclaireur/i.test(lh.avant.eclaireur) && /Son gardien/.test(lh.avant.eclaireur),
  `« ${lh.avant.enjeu} » · « ${lh.avant.eclaireur.replace(/\s+/g, ' ').slice(0, 110)} »`);
exiger('le bilan dit ton parcours en une phrase : ta place, ta fiche, où les séries t\'ont arrêté',
  /^Tu finis \d+(?:er|e) de la saison \(\d+-\d+\), (?:hors des séries|champion|battu \d+-\d+ en (?:demi-)?finale par )/.test(lh.parcours),
  `« ${lh.parcours} »`);

/* ---------- 5. Le repêchage de Sur table, en Express, à 390 px : rien de coupé ---------- */
await page.goto('about:blank');
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await page.goto('about:blank');
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await page.evaluate(() => document.querySelector('#menuDepart .placard[data-affiche="match"]').scrollIntoView({ inline: 'center' }));
await page.waitForTimeout(500);
await page.click('#menuDepart [data-facon="table"]');
await page.waitForTimeout(300);
await page.click('#menuDepart .placard[data-affiche="match"] button.gold');
await page.waitForSelector(RAPIDE, { timeout: 20000 });
await page.waitForTimeout(400);
const pleins = () => page.evaluate(() => [...document.querySelectorAll('#partieModal .cd-pied .go')].map(b => { const r = b.getBoundingClientRect(); return { mot: b.textContent.trim(), bas: Math.round(r.bottom), pli: innerHeight }; }));
const lx = await pleins();
await capture('revue-8-nouvelle-partie');
await auTournoi(page);
const auTour = await pleins();
exiger('Nouvelle partie de Sur table : le match rapide d\'abord, le tournoi à côté, un seul bouton plein chaque fois, au pied',
  lx.length === 1 && lx[0].mot === 'Au jeu' && auTour.length === 1 && auTour[0].mot === 'Repêcher ton équipe' && [...lx, ...auTour].every(x => x.bas <= x.pli), [...lx, ...auTour].map(x => `« ${x.mot} » finit à ${x.bas} px sur ${x.pli}`).join(' ; '));
await tourner(page, 'format', 'Express');
await page.click(LANCER);
await page.waitForTimeout(1500);
const prendre = page.locator('#choixModal button:has-text("Prendre")');
if (await prendre.count()) { await prendre.first().click(); await page.waitForTimeout(1500); }
await page.waitForSelector('.pcard-nom', { timeout: 30000 });
await page.waitForTimeout(800);
const lr = await page.evaluate(() => {
  const coupe = e => e.scrollWidth > e.clientWidth + 1;
  const vus = s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length);
  return {
    noms: vus('.pcard-nom').slice(0, 10).map(e => ({ t: e.textContent.trim(), coupe: coupe(e) })),
    bandeau: vus('#dash .dash-card h3, #dash .dash-card .dash-big').map(e => ({ t: e.textContent.trim(), coupe: coupe(e) })),
  };
});
await capture('revue-3-repechage');
const nomsCoupes = lr.noms.filter(x => x.coupe), bandeauCoupe = lr.bandeau.filter(x => x.coupe);
exiger('le repêchage à 390 px : aucun nom de joueur coupé', lr.noms.length >= 3 && !nomsCoupes.length, nomsCoupes.length ? nomsCoupes.map(x => x.t).slice(0, 4).join(' · ') : `${lr.noms.length} noms entiers`);
exiger('le repêchage à 390 px : le bandeau se lit en entier (étiquettes et chiffres)', lr.bandeau.length >= 4 && !bandeauCoupe.length, (bandeauCoupe.length ? bandeauCoupe : lr.bandeau).map(x => x.t).join(' · '));

exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' · '));
informer('les scènes', 'la bataille et la feuille sur Canadiens - Bruins 1976-77 ; le repêchage en Express, Sur table');
await browser.close();
process.exit(verdict('Ce que la revue de Sur table a vu') ? 0 : 1);
