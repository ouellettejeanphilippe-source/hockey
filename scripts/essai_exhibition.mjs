/*
 * ESSAI DE L'EXHIBITION ET DU « AU HASARD » (S78) — à la main, pas un
 * garde-fou. Le menu montre le carton Exhibition ; on choisit deux clubs
 * (Oilers 1983-84 à Montréal 1976-77), on joue un match, une série, cent
 * matchs, on regarde le match en direct, et rien de la partie n'a bougé.
 * Puis « Nouvelle partie » : la saison et la franchise au hasard.
 *   node scripts/essai_exhibition.mjs http://localhost:8000 [dossier-captures]
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { LANCER, valeur, tourner, choisirLaLigue } from './lib/nouvelle_partie.mjs';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;
const BASE = process.argv[2] || 'http://localhost:8000';
const DOSSIER = process.argv[3] || 'scripts';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const erreurs = [], problemes = [];
page.on('pageerror', e => erreurs.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) erreurs.push(m.text()); });
const verifier = (ok, mot) => { if (!ok) problemes.push(mot); };

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForSelector('#menuDepart', { timeout: 20000 });
// V35 : l'exhibition est une façon de jouer « Un match » (« Simulé »), une pastille de son affiche.
verifier(!!(await page.$('#menuDepart [data-facon="exhibition"]')), 'l\'affiche « Un match » n\'offre pas « Simulé »');
await page.click('#menuDepart [data-facon="exhibition"]');
await page.screenshot({ path: `${DOSSIER}/exh-menu.png` });
const cles = () => page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('cap82_partie')).map(k => `${k}:${(localStorage.getItem(k) || '').length}`).sort().join(','));
const avant = await cles();

await page.click('[data-menu="exhibition"]');
await page.waitForSelector('#exhibitionModal .cd-club', { timeout: 20000 });
console.log('1. exhibition ouverte, affiche de départ :', await page.$$eval('.cd-club .cd-mots b', l => l.map(x => x.textContent).join(' @ ')));

// Les visiteurs : les Oilers de 1983-84.
const choisir = async (cote, saison, club) => {
  await page.click(`.cd-club-b[data-cote="${cote}"]`);
  await page.waitForSelector('.cd-epoque select');
  await page.selectOption('.cd-epoque select', saison);
  await page.waitForFunction(v => document.querySelector('.cd-epoque select')?.value === v && !document.querySelector('.exh.occupe'), saison);
  await page.waitForSelector(`.cd-grille [data-v="${club}"]`);
};
const affichee = () => page.$$eval('.cd-club', l => l.map(x => `${x.querySelector('.cd-mots b').textContent} ${x.querySelector('select').value}`).join(' @ '));
const jouer = async v => {
  if (await page.$('[data-exh="recule"]')) await page.click('[data-exh="recule"]');
  await page.click(`[data-exh="quoi"][data-v="${v}"]`);
  await page.waitForSelector(`[data-exh="quoi"][data-v="${v}"][aria-pressed="true"]`);
  await page.click('.cd-pied [data-exh="jouer"]');
};
await choisir('vis', '1983-84', 'EDM');
// Les écussons viennent du réseau : on attend qu'ils soient là avant la capture.
await page.waitForFunction(() => [...document.querySelectorAll('.cd-grille img')].every(i => i.complete), null, { timeout: 8000 }).catch(() => null);
await page.screenshot({ path: `${DOSSIER}/exh-choix.png` });
const nClubs = await page.$$eval('.cd-grille button', l => l.length);
console.log('2. le sélecteur de 1983-84 :', nClubs, 'clubs');
verifier(nClubs >= 20, `1983-84 devrait offrir ses 21 clubs (${nClubs})`);
verifier(await page.$$eval('.cd-grille b', l => l.every(b => /^\d\d$/.test(b.textContent))), 'un club ne dit pas sa cote');
await page.click('.cd-grille [data-v="EDM"]');
await page.waitForSelector('.cd-club');
await choisir('loc', '1976-77', 'MTL');
await page.click('.cd-grille [data-v="MTL"]');
await page.waitForSelector('.cd-club');
await page.waitForTimeout(200);
const affiche = await affichee();
console.log('3. l\'affiche :', affiche);
verifier(/Oilers/.test(affiche) && /Canadiens/.test(affiche), `l'affiche choisie n'est pas là (${affiche})`);

// Un match.
/* Le face-à-face (lot 47) : quatre chiffres en miroir, l'or à celui qui mène, quatre joueurs par côté. */
const duel = await page.evaluate(() => ({
  lignes: [...document.querySelectorAll('.exh-duel li')].map(l => { const [x, y] = [...l.querySelectorAll('b')].map(b => parseFloat(b.textContent.replace(',', '.'))), [g, d] = [...l.querySelectorAll('i')].map(i => i.classList.contains('mene')); return { x, y, g, d }; }),
  joueurs: [...document.querySelectorAll('.exh-vedette')].map(v => v.textContent.replace(/\s+/g, ' ').trim()),
}));
console.log('   face-à-face :', JSON.stringify(duel));
verifier(duel.lignes.length === 4 && duel.lignes.every(l => Number.isFinite(l.x) && Number.isFinite(l.y) && !(l.g && l.d) && (l.x === l.y || l.g === l.x > l.y)), 'le face-à-face ne met pas l\'or au club qui mène');
verifier(duel.joueurs.length === 8 && duel.joueurs.every(t => /\d/.test(t) && !/NaN|undefined/.test(t)), 'le face-à-face ne nomme pas quatre joueurs par club');
/* Les flèches, sur place : le club voisin et l'année d'à côté, puis retour. */
const fleche = async (g, v) => { const la = await affichee(); await page.click(`[data-exh="${g}"][data-cote="vis"][data-v="${v}"]`); await page.waitForFunction(x => [...document.querySelectorAll('.cd-club')].map(c => `${c.querySelector('.cd-mots b').textContent} ${c.querySelector('select').value}`).join(' @ ') !== x, la); return affichee(); };
const autre = await fleche('voisin', 1), pareil = await fleche('voisin', -1), an = await fleche('annee', 1), revenu0 = await fleche('annee', -1);
verifier(autre !== affiche && pareil === affiche && /Oilers 1984-85/.test(an) && revenu0 === affiche, `les flèches ne tournent pas le club et l'année (${autre} · ${an} · ${revenu0})`);
await jouer('match');
await page.waitForSelector('.exh-boite .exh-tableau', { timeout: 20000 });
const match = await page.evaluate(() => {
  const s = [...document.querySelectorAll('.exh-final b')].map(b => Number(b.textContent));
  return { score: s, buts: document.querySelectorAll('.exh-buts li').length, rangs: document.querySelectorAll('.exh-tableau tbody tr').length, etoiles: document.querySelectorAll('.exh-etoiles li').length, gardiens: document.querySelectorAll('.exh-gardiens li').length, mot: document.querySelector('.exh-mot').textContent, barrage: [...document.querySelectorAll('.exh-per')].some(x => x.textContent === 'Tirs de barrage') };
});
console.log('4. un match :', JSON.stringify(match));
verifier(match.score.length === 2 && match.score[0] !== match.score[1], 'le match n\'a pas de gagnant');
// Aux tirs de barrage, le but de plus n'a pas de marqueur : le mot et une ligne le disent.
verifier(match.barrage === /aux tirs de barrage/.test(match.mot), 'le mot final et la ligne des tirs de barrage ne disent pas la même chose');
verifier(match.buts + (match.barrage ? 1 : 0) === match.score[0] + match.score[1], `les buts listés (${match.buts}) ne font pas le pointage`);
verifier(match.rangs === 2 && match.gardiens === 2 && match.etoiles === 3, 'le tableau, les gardiens ou les étoiles manquent');
await page.$eval('.exh-resultat', e => e.scrollIntoView());
await page.screenshot({ path: `${DOSSIER}/exh-match.png` });

// Le direct, puis retour.
await page.click('[data-exh="regarder"]');
await page.waitForSelector('#liveModal', { state: 'visible', timeout: 10000 });
await page.waitForTimeout(1200);
await page.screenshot({ path: `${DOSSIER}/exh-direct.png` });
await page.click('#liveModal .live-pause'); await page.click('#liveModal .live-quitter');
await page.waitForTimeout(300);
const revenu = await page.isVisible('#exhibitionModal .exh-boite');
console.log('5. le direct s\'ouvre et rend la main :', revenu);
verifier(revenu, 'après le direct, l\'exhibition n\'est pas revenue');

// Une série.
await jouer('serie');
await page.waitForSelector('.exh-matchs li', { timeout: 20000 });
const serie = await page.evaluate(() => ({ n: document.querySelectorAll('.exh-matchs li').length, tete: document.querySelector('.exh-serie-tete').textContent.replace(/\s+/g, ' ').trim(), dernier: [...document.querySelectorAll('.exh-etat')].pop().textContent }));
console.log('6. une série :', JSON.stringify(serie));
verifier(serie.n >= 4 && serie.n <= 7 && /4/.test(serie.dernier), 'la série ne finit pas à quatre victoires');
await page.click('.exh-matchs li:first-child .exh-match');
await page.waitForSelector('.exh-matchs li.ouverte .exh-boite');
await page.$eval('.exh-serie', e => e.scrollIntoView());
await page.screenshot({ path: `${DOSSIER}/exh-serie.png` });

// Cent matchs.
await jouer('fois');
await page.waitForSelector('.exh-barre', { timeout: 30000 });
const fois = await page.evaluate(() => ({ barre: [...document.querySelectorAll('.exh-barre span')].map(s => s.textContent), victoires: [...document.querySelectorAll('.exh-fois-noms small')].map(s => s.textContent) }));
console.log('7. cent matchs :', JSON.stringify(fois));
const v = fois.victoires.map(x => Number.parseInt(x, 10));
verifier(v.length === 2 && v[0] + v[1] === 100, `les victoires ne font pas cent (${v})`);
await page.$eval('.exh-fois', e => e.scrollIntoView());
await page.screenshot({ path: `${DOSSIER}/exh-fois.png` });

// Le hasard d'un côté.
await page.keyboard.press('Escape');   // du résultat aux deux clubs : un écran, pas la sortie
await page.waitForSelector('#exhibitionModal .cd-club');
await page.click('.cd-club-b[data-cote="loc"]');
await page.click('[data-exh="de"]');
await page.waitForSelector('.cd-club');
console.log('8. les locaux au hasard :', (await affichee()).split(' @ ')[0]);

await page.click('#exhibitionModal [data-exh="fermer"]');
await page.waitForSelector('#menuDepart', { timeout: 5000 });
const apres = await cles();
console.log('9. fermée : le menu revient ; les parties sauvegardées', avant === apres ? 'intactes' : `ONT BOUGÉ (${avant} → ${apres})`);
verifier(avant === apres, 'l\'exhibition a écrit dans une partie');
const memo = await page.evaluate(() => localStorage.getItem('cap82_exhibition'));
verifier(/1983-84/.test(memo || ''), 'l\'affiche n\'est pas retenue');

// « Au hasard » dans Nouvelle partie : la saison de la ligue, puis la franchise.
await page.click('.placard[data-affiche="saison"] [data-menu="nouvelle"]');
await page.waitForSelector('#partieModal', { state: 'visible', timeout: 30000 });
const hasard = async (preparer, attendu) => {
  await preparer();
  await page.waitForTimeout(150);
  const resume = [await valeur(page, 'ligue'), await valeur(page, 'repechage')].join(' · ');
  // Le toast de l'essai d'avant ne doit pas passer pour celui-ci.
  await page.evaluate(() => { const t = document.getElementById('toast'); if (t) t.textContent = ''; });
  await page.click(LANCER);
  // Le 82-0 ne demande plus d'identité : le mot vient tout de suite. L'attendre d'abord : un autre (« Le jeu marche hors ligne ») le remplace plus tard.
  await page.waitForFunction(() => /repart à zéro/.test(document.getElementById('toast')?.textContent || ''), null, { timeout: 30000 });
  const toast = await page.$eval('#toast', e => e.textContent);
  const etat = await page.evaluate(() => ({ epoque: window.cap82.G.epoque, franchise: window.cap82.G.franchise, repechage: window.cap82.G.repechage }));
  console.log(`   ${attendu} · pied : « ${resume} »\n   toast : « ${toast} » · partie : ${JSON.stringify(etat)}`);
  return { toast, etat };
};
const h1 = await hasard(async () => {
  await choisirLaLigue(page, 'HASARD');
}, '10. la saison au hasard');
verifier(/🎲 Le hasard a choisi la saison \d{4}-\d{2}/.test(h1.toast) && /^\d{4}-\d{2}$/.test(h1.etat.epoque || ''), 'la saison au hasard ne s\'est pas résolue');
await page.screenshot({ path: `${DOSSIER}/exh-hasard-saison.png` });
// En partie, le Menu de l'en-tête est la pause ; les affiches sont au titre, où l'on retourne.
await page.click('#menuBtn');
await page.click('#menuDepart [data-menu="titre"]');
await page.waitForSelector('#menuDepart .placard[data-affiche="saison"] [data-menu="nouvelle"]', { timeout: 10000 });
await page.click('#menuDepart .placard[data-affiche="saison"] [data-menu="nouvelle"]');
await page.waitForSelector('#partieModal', { state: 'visible', timeout: 30000 });
const h2 = await hasard(async () => {
  await tourner(page, 'repechage', 'Une franchise');
  await page.click('#partieModal [data-np="choisir"]');
  await page.click('#partieModal [data-np="de"]');
  await page.screenshot({ path: `${DOSSIER}/exh-hasard-franchise.png` });
}, '11. la franchise au hasard');
verifier(/🎲 Le hasard a choisi/.test(h2.toast) && h2.etat.repechage === 'FRANCHISE' && h2.etat.franchise && h2.etat.franchise !== 'HASARD', 'la franchise au hasard ne s\'est pas résolue');

console.log('erreurs :', erreurs.length ? erreurs.join(' | ') : 'aucune');
console.log('problèmes :', problemes.length ? problemes.join(' | ') : 'aucun');
await browser.close();
process.exit(erreurs.length || problemes.length ? 1 : 0);
