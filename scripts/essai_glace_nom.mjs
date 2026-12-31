/*
 * LE NOM SUR LA GLACE, UNE SECONDE (JP, 22 déc. 2026 : « Remettre le nom du porteur de rondelles et joueur actif et les
 * badges » ; sur carte : « Une seconde »). Un vrai Chromium en téléphone, de vrais matchs que personne ne tient (ton joueur
 * change tout seul), debout (390 × 844, La 94) puis couché (844 × 390, La télé). L'écran dit, image par image, les noms qu'il a
 * posés et ce qu'ils évitent (`globalThis.__sgMesure`, js/sur-glace.js `mesurerLEcran`, `nomsSurLaGlace`) :
 *
 *   à la prise       chaque prise de la rondelle (les deux clubs) montre le nom de celui qui la prend dans les `DELAI` images ;
 *   la passe reçue   de même, la prise d'une passe ;
 *   ton joueur       quand le joueur que tu diriges change, son nom ; à la même image que sa prise, une seule étiquette ;
 *   la place         jamais sur la rondelle, un filet, un gardien ni un curseur ; deux noms ne se chevauchent pas ; dans l'écran
 *                    (hors de la colonne des boutons) ; près d'un filet aussi (des noms posés là, sans faute) ;
 *   tes coéquipiers  (JP, 30 déc. 2026, sur carte : « Nom, quand on a la rondelle ») leur nom quand ton club l'a, jamais quand l'autre la
 *                    porte ; à la même place permise que les autres, et jamais sur un autre joueur ;
 *   le sifflet       aucun nom à l'arrêt de jeu ni pendant la reprise d'un but ; rien d'autre écrit sur la glace.
 *
 * COMBIEN DE CAS (22 déc. 2026) : jamais moins de `ASSEZ` prises, passes reçues et changements avant de juger, vert ou rouge ;
 * `LIMITE` passée sans les avoir, l'essai échoue. À `RENFORT`, l'écran qui n'a pas ses cas ouvre un deuxième match à côté du
 * premier, et leurs cas s'ajoutent (24 déc. 2026 : 16 à 19 passes reçues en 600 s, une fois sur trois, à un moment ou l'autre). À vingt cas, une panne d'un nom sur dix rougit six fois sur dix à chaque taux.
 * Chaque nom manqué dit sa raison ; « aucune place libre » se compte à part, et reste dans les 95 %.
 * UN CHANGEMENT PENDANT UN ARRÊT compte à la reprise (22 déc. 2026 ; avant, il échappait à l'essai) : des images fabriquées le
 * prouvent à chaque passage (`casFabriques`). Le même joueur avant l'arrêt et à la reprise, un autre entre les deux : compté aussi,
 * et signalé à part.
 *
 *   node scripts/essai_glace_nom.mjs http://localhost:8000 [dossier]      (debout et couché ensemble ; captures dans le dossier)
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
const DELAI = 30;      // images (une demi-seconde à 60 Hz) : le nom attend une place libre, pas plus
const PART = 0.95;     // des prises et des changements qui montrent leur nom dans ce délai
const ASSEZ = 20;      // cas au moins, de chaque sorte, avant de juger
const LIMITE = 600000; // ms par écran pour les avoir ; passée, l'essai échoue
const RENFORT = 90000; // ms par écran : pas encore ses cas, un deuxième match se joue à côté (l'autre écran a souvent fini)
const b = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const erreurs = [];
const croise = (a, c) => a.x0 < c.x1 && c.x0 < a.x1 && a.y0 < c.y1 && c.y0 < a.y1;

async function ouvrir(viewport, camera) {
  const ctx = await b.newContext({ viewport, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => {
    const M = globalThis.__sgMesure = [];
    M.push = m => { m.t = performance.now(); return Array.prototype.push.call(M, m); };   // l'heure de chaque image : un nom ne vit qu'une seconde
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
  await p.evaluate(c => {
    localStorage.removeItem('cap82_glace_match');
    localStorage.setItem('cap82_glace', JSON.stringify({ ...JSON.parse(localStorage.getItem('cap82_glace') || '{}'), camera: c, versLeHaut: false, periode: 300, mains: 'boutons', difficulte: 'difficile',
      A: { saison: '1992-93', club: 'SJS' }, B: { saison: '1976-77', club: 'MTL' }, dejaJoue: true }));
    document.querySelector('[data-menu="glace"]').click();
  }, camera);
  await p.waitForSelector('.sg-accueil', { timeout: 30000 });
  await p.waitForTimeout(300);
  for (const pas of ['clubs']) { await p.evaluate(() => document.querySelector('[data-sg="clubs"]').click()); await p.waitForSelector(`.sg-accueil[data-pas="${pas}"]`, { timeout: 10000 }); }
  await p.evaluate(() => document.querySelector('[data-sg="match"]').click());
  // au tout premier match d'un profil neuf, l'offre des leçons (si elle existe) : on joue
  await p.waitForSelector('[data-sg="jouer-premier"], .sg-canvas', { timeout: 30000 });
  await p.evaluate(() => { const j = document.querySelector('[data-sg="jouer-premier"]'); if (j) j.click(); });
  return { ctx, p };
}
async function lire(p) {
  return p.evaluate(() => {
    const r = document.querySelector('.sg-rideau:not([hidden]) [data-rideau]');
    if (r) r.click();
    return { images: globalThis.__sgMesure.splice(0), textes: globalThis.__textes.splice(0) };
  });
}
const bilanNeuf = () => ({ manques: [], sansPlace: 0, coupes: 0, retours: 0, enArret: 0, enJeu: undefined, n: 0, attente: [], prises: 0, prisesNommees: 0, passes: 0, passesNommees: 0, changements: 0, changementsNommees: 0, doubles: 0,
  avecNom: 0, possede: 0, equipiers: 0, equipiersEux: 0, equipiersFautes: 0, couvreUnAutre: 0, sur: { rondelle: 0, filet: 0, gardien: 0, curseur: 0, tete: 0 }, chevauche: 0, dehors: 0, arretNomme: 0, arrets: 0, pres: 0, presFautes: 0, textes: new Set(), permis: new Set(), actif: undefined });
function juger({ images, textes }, B) {
  for (const t of textes) B.textes.add(t);
  for (const m of images) {
    const i = B.n++;
    if (!m.noms) continue;
    for (const n of m.noms) { B.permis.add(n.mot); if (n.badge) B.permis.add(n.badge); }
    if (m.cercleMej) B.permis.add(m.cercleMej.texte);
    const trou = m.t - B.t; B.t = m.t;
    // ce qui attend son nom : vu, il sort ; trop vieux, il compte comme manqué
    B.attente = B.attente.filter(a => {
      if (m.noms.some(n => n.id === a.id)) { B[a.quoi + 'Nommees'] = (B[a.quoi + 'Nommees'] || 0) + 1; return false; }
      a.sansPlace = (a.sansPlace || 0) + ((m.sansPlace || []).includes(a.id) ? 1 : 0); a.attendu = (a.attendu || 0) + ((m.attendus || []).includes(a.id) ? 1 : 0);
      a.trou = Math.max(a.trou || 0, trou || 0);
      const garde = i - a.i <= DELAI && !m.arret && !m.reprise;
      if (!garde && i - a.i > DELAI) {
        const plein = a.attendu > 0 && a.sansPlace >= a.attendu; if (plein) B.sansPlace++;
        B.manques.push(`${{ prises: 'prise', passes: 'passe reçue', changements: 'changement' }[a.quoi]}, ${plein ? 'aucune place libre' : a.attendu ? 'une place libre, mais pas de nom' : 'jamais attendu par le jeu'} (${a.attendu} images attendu, ${a.sansPlace} sans place, l'image la plus longue ${Math.round(a.trou)} ms${a.retour ? ', le même joueur qu\'avant l\'arrêt' : ''})`);
      } else if (!garde) { B[a.quoi]--; B.coupes++; }   // il était déjà compté : sans ce retrait, un sifflet passait pour un nom manqué
      return garde;   // un sifflet ou un but avant la place : il ne se montre plus, et ne compte pas
    });
    if (!m.arret && !m.reprise) {
      for (const q of m.prises || []) { const quoi = q.passe ? 'passes' : 'prises'; B[quoi]++; B.attente.push({ id: q.id, i, quoi }); }
      // comparé aussi au joueur de la dernière image DE JEU : un changement fait pendant un arrêt compte à la reprise
      if (B.enJeu !== undefined && m.actif && (m.actif !== B.enJeu || m.actif !== B.actif)) {
        const retour = m.actif === B.enJeu;
        B.changements++; B.attente.push({ id: m.actif, i, quoi: 'changements', retour });
        if (retour) B.retours++; else if (m.actif === B.actif) B.enArret++;
      }
      if (m.actif) B.enJeu = m.actif;
    }
    if (m.actif) B.actif = m.actif;
    const E = m.equipiers || []; for (const n of E) B.permis.add(n.mot);
    if (m.arret || m.reprise) { B.arrets++; if (m.noms.length || E.length) B.arretNomme++; continue; }
    if (m.porteurId && m.obstacles) {
      if (m.porteurId[0] === 'A') { B.possede++; B.equipiers += E.length; } else B.equipiersEux += E.length;
    }
    for (const [k, n] of E.entries()) {
      const O = m.obstacles;
      if ([O.rondelle, ...O.filets, ...O.gardiens, ...O.curseurs, ...m.noms, ...E.slice(k + 1), ...O.joueurs.filter(j => j.id !== n.id)].some(o => croise(n, o)) || n.x0 < 0 || n.y0 < 0 || n.x1 > m.w - (m.res || 0) || n.y1 > m.h) B.equipiersFautes++;
    }
    if (!m.noms.length) continue;
    B.avecNom++;
    const ids = m.noms.map(n => n.id); if (new Set(ids).size !== ids.length) B.doubles++;
    const O = m.obstacles, fautes = [];
    for (const n of m.noms) {
      if (croise(n, O.rondelle)) { B.sur.rondelle++; fautes.push('rondelle'); }
      if (O.filets.some(f => croise(n, f))) { B.sur.filet++; fautes.push('filet'); }
      if (O.gardiens.some(g => croise(n, g))) { B.sur.gardien++; fautes.push('gardien'); }
      if (O.curseurs.some(c => croise(n, c))) { B.sur.curseur++; fautes.push('curseur'); }
      const lui = (O.joueurs || []).find(j => j.id === n.id);
      if (lui && croise(n, lui.tete)) { B.sur.tete++; fautes.push('tête'); }
      if (n.x0 < 0 || n.y0 < 0 || n.x1 > m.w - (m.res || 0) || n.y1 > m.h) { B.dehors++; fautes.push('dehors'); }
    }
    if (m.noms.some(n => (O.joueurs || []).some(j => j.id !== n.id && croise(n, j)))) B.couvreUnAutre++;
    for (let a = 0; a < m.noms.length; a++) for (let c = a + 1; c < m.noms.length; c++) if (croise(m.noms[a], m.noms[c])) { B.chevauche++; fautes.push('chevauche'); }
    if (m.pres) { B.pres++; if (fautes.length) B.presFautes++; }
  }
}
const assez = B => Math.min(...['prises', 'passes', 'changements'].map(k => B[k] - B.attente.filter(a => a.quoi === k).length)) >= ASSEZ;
/* Les cas de deux matchs du même écran, ajoutés ; ce qui suit un seul match (`t`, `actif`, `enJeu`) ne se mêle pas. */
function ajouter(B, C) {
  const R = {};
  for (const k of new Set([...Object.keys(B), ...Object.keys(C)])) {
    const x = B[k], y = C[k];
    if (k === 't' || k === 'actif' || k === 'enJeu') continue;
    R[k] = Array.isArray(x) ? [...x, ...y] : x instanceof Set ? new Set([...x, ...y]) : x && typeof x === 'object' ? ajouter(x, y) : (x || 0) + (y || 0);
  }
  return R;
}
function conclure(ou, B) {
  const part = (a, t) => (t ? a / t : 0), pc = x => `${Math.round(100 * x)} %`;
  // ce qui attendait encore son nom quand l'essai s'arrête (moins de `DELAI` images avant la fin) n'est pas jugé
  for (const a of B.attente) B[a.quoi]--;
  B.attente = [];
  informer(`${ou} : les images`, `${B.n} ; un nom posé dans ${B.avecNom}, près d'un filet dans ${B.pres} ; ${B.arrets} à l'arrêt ou en reprise`);
  informer(`${ou} : les noms manqués, en ${DELAI} images`, `${B.manques.length}, dont ${B.sansPlace} sans place libre${B.manques.length ? ` : ${B.manques.join(' ; ')}` : ''} ; ${B.coupes} coupés par un sifflet, non comptés`);
  informer(`${ou} : les changements faits pendant un arrêt, comptés`, `${B.enArret} ; ${B.retours} retours au même joueur`);
  exiger(`${ou} : au moins ${ASSEZ} prises, ${ASSEZ} passes reçues et ${ASSEZ} changements jugés`, assez(B), `${B.prises}, ${B.passes}, ${B.changements} en ${B.duree} s`);
  exiger(`${ou} : à la prise, le nom de celui qui la prend (au moins ${pc(PART)})`, B.prises > 0 && part(B.prisesNommees, B.prises) >= PART, `${B.prisesNommees} sur ${B.prises}`);
  exiger(`${ou} : à la passe reçue, le nom de celui qui la reçoit (au moins ${pc(PART)})`, B.passes > 0 && part(B.passesNommees, B.passes) >= PART, `${B.passesNommees} sur ${B.passes}`);
  exiger(`${ou} : ton joueur change, son nom (au moins ${pc(PART)})`, B.changements > 0 && part(B.changementsNommees, B.changements) >= PART, `${B.changementsNommees} sur ${B.changements}`);
  exiger(`${ou} : une seule étiquette par joueur`, B.avecNom > 0 && !B.doubles, `${B.doubles} images`);
  informer(`${ou} : les images où un nom couvre un autre joueur`, `${B.couvreUnAutre} sur ${B.avecNom} (${pc(part(B.couvreUnAutre, B.avecNom))})`);
  exiger(`${ou} : jamais sur la tête du joueur nommé`, B.avecNom > 0 && !B.sur.tete, `${B.sur.tete} noms`);
  exiger(`${ou} : jamais sur la rondelle, un filet, un gardien ni un curseur`, B.avecNom > 0 && !Object.values(B.sur).some(Boolean), Object.entries(B.sur).map(([k, v]) => `${k} ${v}`).join(', '));
  exiger(`${ou} : deux noms ne se chevauchent pas ; ils restent dans l'écran`, !B.chevauche && !B.dehors, `${B.chevauche} chevauchements, ${B.dehors} dehors`);
  exiger(`${ou} : près d'un filet aussi, sans faute`, B.pres > 0 && !B.presFautes, `${B.presFautes} fautes sur ${B.pres} images`);
  exiger(`${ou} : tes coéquipiers ont leur nom quand ton club porte la rondelle (un à la fois, au moins, en moyenne)`, B.possede > 0 && B.equipiers / B.possede >= 1, `${part(B.equipiers, B.possede).toFixed(1).replace('.', ',')} par image, sur ${B.possede}`);
  exiger(`${ou} : … jamais quand l'autre club la porte, jamais sur un joueur, la rondelle, un filet ni un autre nom`, !B.equipiersEux && !B.equipiersFautes, `${B.equipiersEux} noms en défense, ${B.equipiersFautes} mal placés`);
  exiger(`${ou} : aucun nom à l'arrêt de jeu ni pendant la reprise`, B.arrets > 0 && !B.arretNomme, `${B.arretNomme} images sur ${B.arrets}`);
  const autres = [...B.textes].filter(t => !B.permis.has(t));
  exiger(`${ou} : seuls les noms, leurs badges et la jauge de mise en jeu sont écrits`, !autres.length, autres.slice(0, 4).join(', '));
}
async function jouer(viewport, camera, ou, duree, prefixe) {
  const t0 = Date.now(), matchs = [], total = () => matchs.map(m => m.B).reduce(ajouter);
  const entrer = async () => { matchs.push({ ...await ouvrir(viewport, camera), B: bilanNeuf() }); };
  await entrer();
  let vu = 0, vuPres = 0;
  while (Date.now() - t0 < duree || (!assez(total()) && Date.now() - t0 < LIMITE)) {
    if (matchs.length < 2 && Date.now() - t0 > RENFORT) await entrer();
    await matchs[0].p.waitForTimeout(400);
    for (const { p, B } of matchs) {
      const l = await lire(p); juger(l, B);
      const der = l.images[l.images.length - 1];
      if (DOSSIER && der && der.noms && der.noms.length && !der.arret) {
        // la capture ne se garde que si un nom est encore là juste après (la machine lente : il peut être parti pendant la photo)
        const quoi = der.pres && !vuPres ? 'filet' : !vu ? 'nom' : null;
        if (quoi) {
          await p.screenshot({ path: `${DOSSIER}/${prefixe}-${quoi}.png` });
          const apres = await lire(p); juger(apres, B);
          const vrai = apres.images.slice(0, 3).some(m => m.noms && m.noms.length && (quoi === 'nom' || m.pres));
          if (vrai) { if (quoi === 'filet') vuPres++; else vu++; }
        }
      }
    }
  }
  const B = total();
  B.duree = Math.round((Date.now() - t0) / 1000);
  for (const m of matchs) await m.ctx.close();
  return () => conclure(ou, B);
}
/* Des images fabriquées : vingt changements en jeu, dont deux suivis d'un arrêt où le joueur change : son nom tu rougit. */
function casFabriques() {
  const rien = { rondelle: { x0: 0, y0: 0, x1: 0, y1: 0 }, filets: [], gardiens: [], curseurs: [], joueurs: [] };
  const jeu = (actif, nomme) => Array.from({ length: DELAI + 5 }, () => ({ actif, arret: false, reprise: false, prises: [], w: 400, h: 800, obstacles: rien, sansPlace: [], attendus: [], noms: nomme ? [{ id: actif, mot: actif, x0: 10, y0: 10, x1: 50, y1: 26 }] : [] }));
  const arret = actif => jeu(actif, false).map(m => ({ ...m, arret: true }));
  const match = (apres, nomme) => {
    const B = bilanNeuf();
    juger({ textes: [], images: [...Array.from({ length: 19 }, (_, k) => jeu(`J${k}`, true)).flat(), ...[1, 2].flatMap(k => [...jeu(`X${k}`, true), ...arret('Y'), ...jeu(apres === 'même' ? `X${k}` : 'Y', nomme)])] }, B);
    return { retours: B.retours, vus: B.changementsNommees, sur: B.changements, vert: B.changementsNommees / B.changements >= PART };
  };
  const meme = match('même', false), tu = match('autre', false), dit = match('autre', true), dire = o => `${o.vus} sur ${o.sur}, ${o.retours} retours`;
  exiger('fabriqué : le même joueur avant et après l\'arrêt : compté, et signalé', meme.retours === 2 && meme.sur === 22, dire(meme));
  exiger('fabriqué : un autre joueur après l\'arrêt, son nom tu : il compte, rouge', !tu.retours && tu.sur === 22 && !tu.vert, dire(tu));
  exiger('fabriqué : un autre joueur après l\'arrêt, son nom dit : il compte, vert', !dit.retours && dit.sur === 22 && dit.vert, dire(dit));
}
casFabriques();
// les deux écrans ensemble : vingt cas de chaque en demandent plus qu'avant, et un match passe surtout son temps à attendre
for (const dire of await Promise.all([
  jouer({ width: 390, height: 844 }, '94', 'debout', 150000, 'debout'),
  jouer({ width: 844, height: 390 }, 'tele', 'couché (La télé)', 90000, 'couche'),
])) dire();
exiger('aucune erreur de page', !erreurs.length, erreurs.slice(0, 2).join(' | '));
await b.close();
verdict('Le nom sur la glace, une seconde (Sur glace)');
