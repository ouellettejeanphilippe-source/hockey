/*
 * CE QUI CACHE LE JEU, SUR GLACE AU TÉLÉPHONE (la revue du 21 déc. 2026, cinq matchs au doigt). Un vrai Chromium en téléphone,
 * de vrais matchs ; l'écran dit, image par image, ce qu'il a posé (`globalThis.__sgMesure`, js/sur-glace.js `mesurerLEcran`) :
 *
 *   1. debout (390 × 844, La 94) : le radar ne couvre jamais un filet (son enclave, la hauteur de son gardien) ni la rondelle,
 *      et il se voit encore le plus souvent ; à La télé couchée (844 × 390), les boutons du doigt restent hors de la glace ;
 *   2. pendant la reprise d'un but : ni le radar, ni les boutons, ni l'anneau du pouce ;
 *   3. une punition (« Linseman 0:24 ») se lit en entier, debout et couché : rien ne la coupe, rien ne la couvre ;
 *   4. le sommaire d'après-match est opaque, et son onglet garde au moins `CORPS_MIN` px de haut, debout et couché.
 *
 *   node scripts/essai_glace_ecran.mjs http://localhost:8000 [dossier]     (sept minutes ; Playwright ; `CHROMIUM` : un autre)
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
const PERIODE = 60;          // s par période : trois minutes de match
const CORPS_MIN = 240;       // px : huit lignes de 30 px de l'onglet du sommaire
const RADAR_VU = 0.3;        // le radar se voit au moins dans cette part des images où la vue le demande… (s'il s'efface toujours, il ne sert plus)
const b = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const erreurs = [];
const croise = (a, c) => a.x0 < c.x1 && c.x0 < a.x1 && a.y0 < c.y1 && c.y0 < a.y1;

async function ouvrir(viewport, camera) {
  const ctx = await b.newContext({ viewport, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => {
    globalThis.__sgMesure = [];
    // tout texte écrit sur la glace (le canevas) : seuls les noms d'une seconde y ont droit (`essai_glace_nom` juge leur place)
    globalThis.__textes = [];
    const ft = CanvasRenderingContext2D.prototype.fillText;
    // les annonces de la bande (JP, 28 déc. 2026, sur carte : « Pousser, avec le texte ») : ces mots-là seulement, et seulement sur leur panneau, hors de la page
    const ANNONCE = /^(CAP 82-0|SUR GLACE|82-0|82 MATCHS|SHARKS DE SAN JOSE|CANADIENS DE MONTR[EÉ]AL)$/;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...r) { if (this.canvas.isConnected || !ANNONCE.test(t)) globalThis.__textes.push(String(t)); return ft.call(this, t, ...r); };
  });
  const p = await ctx.newPage();
  p.on('pageerror', e => erreurs.push(String(e)));
  await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(([c, per]) => {
    localStorage.removeItem('cap82_glace_match');
    // ton club ne joue pas (personne ne tient le téléphone) : le plus faible de la base du CI contre le plus fort, l'IA en
    // « difficile », pour que le match ait des buts (leurs reprises) et une fin ; 12 minutes, la prolongation comprise
    localStorage.setItem('cap82_glace', JSON.stringify({ ...JSON.parse(localStorage.getItem('cap82_glace') || '{}'), camera: c, versLeHaut: false, periode: per, deuxMinutes: true, mains: 'boutons', difficulte: 'difficile',
      A: { saison: '1992-93', club: 'SJS' }, B: { saison: '1976-77', club: 'MTL' } }));
    document.querySelector('[data-menu="glace"]').click();
  }, [camera, PERIODE]);
  await p.waitForSelector('.sg-accueil', { timeout: 30000 });
  await p.waitForTimeout(300);
  for (const pas of ['clubs']) { await p.evaluate(() => document.querySelector('[data-sg="clubs"]').click()); await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`, { timeout: 10000 }); }
  await p.evaluate(() => document.querySelector('[data-sg="match"]').click());
  // au tout premier match d'un profil neuf, « Ton premier match » offre d'abord les leçons (js/sur-glace.js `pasDuPremier`) : on joue
  await p.waitForSelector('[data-sg="jouer-premier"], .sg-canvas', { timeout: 30000 });
  await p.evaluate(() => { const j = document.querySelector('[data-sg="jouer-premier"]'); if (j) j.click(); });
  return { ctx, p };
}
/*
 * UN BUT EN TEMPS RÉGLEMENTAIRE, À COUP SÛR (22 déc. 2026). Le match laissé au hasard finissait parfois 0-1 en prolongation :
 * ce but-là finit le match et ne se rejoue pas (js/sur-glace.js : pas de reprise quand le match est fini), et la vérification
 * de la reprise rougissait sans faute du jeu. On garde le match à son début, on y lance la rondelle vers le filet des
 * visiteurs (la recette d'essai_glace_but), on recharge et on reprend : la reprise de ce but se juge à chaque passage,
 * le reste du match se joue comme avant, jusqu'à sa fin.
 */
async function marquerTot(ctx, p) {
  await p.waitForSelector('.sg-rideau:not([hidden]) [data-rideau]', { timeout: 30000 });
  await p.evaluate(() => document.querySelector('[data-rideau]').click());
  await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('[data-sg="pause"]').click());
  await p.waitForFunction(() => { const g = JSON.parse(localStorage.getItem('cap82_glace_match') || 'null'); return !!(g && g.etat); }, null, { timeout: 10000 });
  const garde = await p.evaluate(async () => {
    const { figer, degeler, LIGNE_BUT } = await import('/js/physique.js');
    const g = JSON.parse(localStorage.getItem('cap82_glace_match')), e = degeler(g.etat, () => ({})), R = e.rondelle;
    const eq = 'B', vers = e.equipes[eq].attaque, s = e.patineurs.find(x => x.equipe === eq && x.surGlace && x.poste === 'C') || e.patineurs.find(x => x.equipe === eq && x.surGlace);
    e.mej = null; e.arret = null;
    for (const x of e.patineurs) x.auSol = 6;
    const but = e.gardiens.find(x => x.sens === vers); but.x = 0; but.y = 11;
    e.patineurs.forEach((x, i) => { if (x.surGlace) { x.x = -vers * (4 + i % 5 * 2); x.y = (i % 2 ? 1 : -1) * (5 + i % 3); } });
    Object.assign(R, { x: vers * (LIGNE_BUT - 20), y: 0, z: 0, vx: vers * 17, vy: 0, vz: 0, porteur: null, dernier: { id: s.id, equipe: eq }, parEquipe: {}, passeDe: null, passeVers: null });
    g.etat = figer(e);
    return JSON.stringify(g);
  });
  await ctx.addInitScript(m => { if (!sessionStorage.getItem('__mis')) { localStorage.setItem('cap82_glace_match', m); sessionStorage.setItem('__mis', '1'); } }, garde);
  await p.goto(BASE);
  await p.waitForSelector('[data-menu="glace"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(() => document.querySelector('[data-menu="glace"]').click());
  await p.waitForSelector('[data-sg="reprendre"]', { timeout: 30000 });
  await p.evaluate(() => document.querySelector('[data-sg="reprendre"]').click());
  await p.waitForSelector('[data-pause="reprendre"]', { timeout: 30000 });
  await p.evaluate(() => document.querySelector('[data-pause="reprendre"]').click());
}
/* Les images depuis la dernière lecture ; les rideaux (les partants, les entractes) se ferment au fil. */
async function lire(p) {
  return p.evaluate(() => {
    const r = document.querySelector('.sg-rideau:not([hidden]) [data-rideau]');
    if (r) r.click();
    return { images: globalThis.__sgMesure.splice(0), textes: globalThis.__textes.splice(0), fin: !!document.querySelector('.sg-fin:not([hidden])') };
  });
}
function juger({ images, textes }, bilan) {
  for (const t of textes) bilan.textes.add(t);
  for (const m of images) {
    bilan.n++; bilan.horloge = m.horloge;
    for (const n of m.noms || []) { bilan.permis.add(n.mot); if (n.badge) bilan.permis.add(n.badge); }
    for (const n of m.equipiers || []) bilan.permis.add(n.mot);
    if (m.cercleMej) bilan.permis.add(m.cercleMej.texte);
    // la foule (JP, 21 et 22 déc. 2026) : au but des locaux, la fête ; à celui des visiteurs, figée
    bilan.canevas = Math.max(bilan.canevas, m.foule.prets);
    if (m.foule.but) { bilan.buts++; if (m.foule.but === m.foule.locaux ? !m.foule.pose.startsWith('fete') : m.foule.pose !== 'figee') bilan.foule.push(`but de ${m.foule.but}, ${m.foule.pose}`); }
    // le porteur dans la barre du bas : son nom (une image de retard permise au changement), hors du losange et de l'anneau du pouce
    if (m.porteur && m.porteur === bilan.avant && !m.reprise) {
      bilan.porteur++;
      if (!m.barre || !m.barre.mot.toUpperCase().includes(m.porteur.toUpperCase())) bilan.porteurAbsent++;
      else if (m.boutons.some(o => croise(m.barre, o)) || (m.pouce && croise(m.barre, m.anneau))) bilan.barreCache.push(`${m.w}×${m.h}`);
    }
    bilan.avant = m.porteur;
    if (m.reprise) {
      bilan.reprise++;
      if (m.radar || m.boutons.length || m.pouce) bilan.repriseCouverte.push(`radar ${!!m.radar}, ${m.boutons.length} boutons, pouce ${m.pouce}`);
      continue;
    }
    if (m.radar) {
      bilan.radar++;
      const r = m.rondelle, rond = { x0: r.x - 3, y0: r.y - 3, x1: r.x + 3, y1: r.y + 3 };
      if (m.filets.some(f => croise(m.radar, f))) bilan.radarFilet++;
      if (croise(m.radar, rond)) bilan.radarRondelle++;
    } else bilan.sansRadar++;
    if (m.camera === 'tele' && m.boutons.length) {
      bilan.tele++;
      const sur = m.boutons.filter(o => o.x0 < m.glace.x1 && o.x1 > m.glace.x0);
      if (sur.length) bilan.boutonsSurGlace.push(Math.round(m.glace.x1 - Math.min(...sur.map(o => o.x0))));
    }
  }
}
const bilanNeuf = () => ({ canevas: 0, buts: 0, foule: [], textes: new Set(), permis: new Set(), avant: null, porteur: 0, porteurAbsent: 0, barreCache: [], n: 0, reprise: 0, repriseCouverte: [], radar: 0, sansRadar: 0, radarFilet: 0, radarRondelle: 0, tele: 0, boutonsSurGlace: [] });

/*
 * Le nom du porteur dans la barre du bas (JP, 21 déc. 2026 : « dans la barre du bas » ; le 22 déc. : « On les garde aussi »),
 * sans rien cacher. Sur la glace, rien d'écrit sauf le nom d'une seconde et son badge (JP, 22 déc. 2026 : « Remettre le nom du
 * porteur de rondelles et joueur actif et les badges », « Une seconde »), et celui de tes
 * coéquipiers quand ton club a la rondelle (30 déc. 2026, sur carte : « Nom, quand on a la rondelle ») ; leur place est jugée par scripts/essai_glace_nom.mjs.
 */
function porteur(ou, B) {
  const autres = [...B.textes].filter(t => !B.permis.has(t));
  exiger(`${ou} : seuls les noms permis, leurs badges et la jauge de mise en jeu sont écrits`, !autres.length, autres.slice(0, 4).join(', '));
  exiger(`${ou} : le nom du porteur est dans la barre du bas`, B.porteur > 0 && !B.porteurAbsent, `absent de ${B.porteurAbsent} images sur ${B.porteur}`);
  exiger(`${ou} : la barre du porteur ne cache ni le losange ni l'anneau du pouce`, !B.barreCache.length, `${B.barreCache.length} images (${B.barreCache[0] || ''})`);
}
/* La puce d'une punition, posée là où le jeu les pose, la boucle arrêtée ; et l'annonce de l'arbitre sous le tableau. */
async function puce(p) {
  return p.evaluate(async () => {
    // l'image ne se refait plus : le DOM posé reste ; les images demandées attendent, relâchées après la mesure
    const raf = window.requestAnimationFrame, tenues = [];
    window.requestAnimationFrame = f => { tenues.push(f); return 0; };
    const relacher = () => { window.requestAnimationFrame = raf; for (const f of tenues) raf(f); };
    await new Promise(r => setTimeout(r, 100));
    const ici = document.querySelector('.sg-punis') || document.querySelector('.sg-tableau');
    ici.insertAdjacentHTML('beforeend', '<span class="sg-puni" style="--eq:#c8102e" data-essai>Linseman 0:24</span>');
    const f = document.querySelector('.sg-flash'); f.textContent = 'Linseman · avoir fait trébucher · 24 s à retardement';
    await new Promise(r => setTimeout(r, 50));
    const c = document.querySelector('[data-essai]'), r = c.getBoundingClientRect(), fautes = [];
    if (c.scrollWidth > c.clientWidth + 1) fautes.push('son texte déborde');
    for (let a = c.parentElement; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a); if (s.overflow === 'visible' && s.overflowX === 'visible') continue;
      const q = a.getBoundingClientRect(); if (r.left < q.left - 1 || r.right > q.right + 1 || r.top < q.top - 1 || r.bottom > q.bottom + 1) fautes.push(`coupée par .${a.className.split(' ')[0]} (${Math.round(r.right - q.right)} px)`);
    }
    if (r.left < 0 || r.right > innerWidth || r.top < 0) fautes.push('hors de l\'écran');
    for (const o of document.querySelectorAll('.sg-haut .sg-btn, .sg-flash')) { const q = o.getBoundingClientRect(); if (q.width && r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom) fautes.push(`sous ${o.dataset.sg ? `le bouton ${o.dataset.sg}` : 'l\'annonce'}`); }
    globalThis.__relacher = relacher;   // après la photo
    return fautes;
  });
}
async function sommaire(p) {
  return p.evaluate(() => {
    // l'alpha du fond, quelle que soit son écriture (rgb, color-mix, oklab) : peint sur un pixel, relu
    const F = document.querySelector('.sg-fin'), fond = getComputedStyle(F).backgroundColor;
    const g = document.createElement('canvas').getContext('2d'); g.fillStyle = fond; g.fillRect(0, 0, 1, 1);
    const alpha = g.getImageData(0, 0, 1, 1).data[3];
    const corps = F.querySelector('.mt-corps').getBoundingClientRect();
    return { opaque: alpha === 255, fond: `${fond} (alpha ${alpha}/255)`, corps: Math.round(Math.max(0, Math.min(corps.bottom, innerHeight) - Math.max(corps.top, 0))) };
  });
}

/* ---------- debout, La 94 : un match entier ---------- */
{
  const { ctx, p } = await ouvrir({ width: 390, height: 844 }, '94');
  await marquerTot(ctx, p);
  const B = bilanNeuf(), t0 = Date.now();
  let fin = false, k = 0;
  while (!fin && Date.now() - t0 < 12 * 60000) {
    await p.waitForTimeout(500);
    const l = await lire(p); juger(l, B); fin = l.fin;
    if (DOSSIER && l.images.some(m => m.reprise) && !k++) await p.screenshot({ path: `${DOSSIER}/debout-reprise.png` });
  }
  informer('debout : les images', `${B.horloge} ; ${B.n} (${B.reprise} en reprise) ; le radar dessiné dans ${B.radar}, effacé dans ${B.sansRadar}`);
  exiger('debout : le radar ne couvre jamais un filet', B.radar > 0 && !B.radarFilet, `${B.radarFilet} images sur ${B.radar}`);
  exiger('debout : le radar ne couvre jamais la rondelle', B.radar > 0 && !B.radarRondelle, `${B.radarRondelle} images sur ${B.radar}`);
  exiger(`debout : le radar se voit encore (au moins ${RADAR_VU * 100} % des images)`, B.radar >= RADAR_VU * (B.radar + B.sansRadar), `${Math.round(100 * B.radar / Math.max(1, B.radar + B.sansRadar))} %`);
  exiger('la reprise d\'un but se voit seule (ni radar, ni boutons, ni pouce)', B.reprise > 0 && !B.repriseCouverte.length, B.reprise ? `${B.repriseCouverte.length} images couvertes sur ${B.reprise} : ${B.repriseCouverte[0] || ''}` : 'aucun but rejoué dans ce match');
  exiger('la foule suit le but : la fête aux locaux, figée aux visiteurs', B.buts > 0 && !B.foule.length, B.buts ? `${B.foule.length} images sur ${B.buts} : ${B.foule[0] || ''}` : 'aucun but dans ce match');
  exiger('la foule tient dans trois canevas d\'écran, comme avant', B.canevas > 0 && B.canevas <= 3, `${B.canevas}`);
  porteur('debout', B);
  exiger('le match s\'est fini', fin, B.horloge);
  if (fin) {
    await p.waitForTimeout(600);
    const d = await sommaire(p);
    if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/fin-debout.png` });
    await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(600);
    const c = await sommaire(p);
    if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/fin-couche.png` });
    exiger('le sommaire est opaque', d.opaque, d.fond);
    exiger(`le sommaire debout : l'onglet a au moins ${CORPS_MIN} px`, d.corps >= CORPS_MIN, `${d.corps} px`);
    exiger(`le sommaire couché : l'onglet a au moins ${CORPS_MIN} px`, c.corps >= CORPS_MIN, `${c.corps} px`);
  }
  await ctx.close();
}

/* ---------- couché, La télé : une minute de jeu, puis la punition, couché et debout ---------- */
{
  const { ctx, p } = await ouvrir({ width: 844, height: 390 }, 'tele');
  const B = bilanNeuf(), t0 = Date.now();
  while (Date.now() - t0 < 60000) { await p.waitForTimeout(500); juger(await lire(p), B); }
  if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/tele.png` });
  informer('La télé : les images', `${B.n} ; les boutons à l'écran dans ${B.tele}`);
  exiger('La télé : les boutons restent hors de la glace', B.tele > 0 && !B.boutonsSurGlace.length, B.tele ? `${B.boutonsSurGlace.length} images sur ${B.tele}, jusqu'à ${Math.max(0, ...B.boutonsSurGlace)} px sur la glace` : 'aucun bouton vu');
  exiger('couché : le radar ne couvre jamais un filet ni la rondelle', !B.radarFilet && !B.radarRondelle, `${B.radarFilet} et ${B.radarRondelle} images sur ${B.radar}`);
  porteur('couché (La télé)', B);
  const couche = await puce(p);
  if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/punition-couche.png` });
  // relâchée, la glace se redessine debout (la puce posée à la main part avec la première image)
  await p.evaluate(() => { document.querySelector('[data-essai]')?.remove(); globalThis.__relacher(); });
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(600);
  const debout = await puce(p);
  if (DOSSIER) await p.screenshot({ path: `${DOSSIER}/punition-debout.png` });
  exiger('une punition se lit en entier, couché', !couche.length, couche.join(' ; '));
  exiger('une punition se lit en entier, debout', !debout.length, debout.join(' ; '));
  await ctx.close();
}
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));
await b.close();
verdict('Ce qui cache le jeu (Sur glace, au doigt)');
