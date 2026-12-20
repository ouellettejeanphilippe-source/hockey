/*
 * LES ARRÊTS SANS CARTE JOUABLE (V36, tranche 3, docs/refonte-v36-banque-de-cartes.md, partie 9). Le harnais de l'inventaire du
 * 18 déc. 2026 : le robot bâtisseur joue des runs · bêta (huit graines depuis le 19 déc., deux avant ; scripts/lib/run_robot.mjs) ;
 * leurs soirs se rejouent au match à cartes avec le paquet de la run à ce soir-là, deux fois : les dix premiers soirs de chacune
 * (le lot de départ, à peine nourri) et dix soirs de son quart IV (le paquet bâti) ; 80 matchs par période. À chaque arrêt : ta main offre-t-elle au moins une carte
 * jouable (une option `carte`), une décision (une carte jouable, ou un geste : tourner la page ; les options de base et le coach
 * sont toujours là, elles n'en sont pas), et à quel moment de hockey (le genre de l'arrêt) ?
 *
 * LES ARRÊTS JOUABLES (docs/refonte-v36-banque-de-cartes.md, partie 11 ; 19 déc. 2026). Sans eux, l'épuration laissait 65 % des
 * arrêts sans carte jouable (37 % avant elle). Les bornes, jugées au lot de départ et au quart IV : 25 % au plus des arrêts sans
 * décision, 40 % au plus sans carte jouable, 50 % au plus sans carte jouable en désavantage, 25 % à la mi-période.
 *
 *   node scripts/mesure_main.mjs              # GRAINES (huit), SOIRS (dix par run) ; dans tout.mjs ; ROBOT=lit (le robot qui lit, celui du devis) ou hasard
 *   REGLAGE='{"PIGE":1}' LOT='deuxun,…' node scripts/mesure_main.mjs      # une combinaison, sans toucher au code
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun, auHasard, enLisant, DONNEES } from './lib/run_robot.mjs';
import { ouvrirSeance, figer, entamerLeMatch, matchACartes, noterLeGeste, paquetDuMatch } from '../js/run.js';
import { avancer, REGLE } from '../js/combat.js';
import { paquetDeDepart } from '../js/collection.js';

// Un levier s'essaie sans toucher au code : REGLAGE='{"MAIN_DEPART":4,"PIGE":2}' ; LOT='deuxun,deuxun,…' remplace le lot de départ.
if (process.env.REGLAGE) Object.assign(REGLE, JSON.parse(process.env.REGLAGE));
const LOT = process.env.LOT ? process.env.LOT.split(',') : null;
const compte = l => l.reduce((o, k) => ({ ...o, [k]: (o[k] || 0) + 1 }), {});
function autreLot(R0) {
  if (!LOT) return R0;
  const p = { ...(R0.paquet || {}) };
  for (const [k, n] of Object.entries(paquetDeDepart())) { p[k] = (p[k] || 0) - n; if (p[k] <= 0) delete p[k]; }
  for (const [k, n] of Object.entries(compte(LOT))) p[k] = (p[k] || 0) + n;
  return { ...R0, paquet: p, achetees: { ...(R0.achetees || {}), ...Object.fromEntries(Object.entries(compte(LOT)).map(([k, n]) => [k, Math.max(n, (R0.achetees || {})[k] || 0)])) } };
}

// LE HASARD D'UNE RUN NE DÉCIDE PAS (19 déc. 2026) : le paquet du quart IV dépend de tout ce que la run a vécu, et deux runs
// (7 et 11) faisaient d'une borne au bord une loterie : vert à 7 et 11, rouge à 13 et 21 ou à 3 et 5, sans rien changer aux cartes.
// Les mêmes 80 matchs par période, pris sur huit runs (dix soirs chacune) ; les mêmes bornes, jugées sur la part de tous leurs arrêts.
const GRAINES = (process.env.GRAINES || '7,11,13,21,3,5,17,29').split(',').map(Number), SOIRS = Number(process.env.SOIRS || 10), ROBOT = process.env.ROBOT || 'lit', FINI = new Error('fini');
const BORNES = { decision: 0.25, tout: 0.4, desavantage: 0.5, mi: 0.25 };
const NOMS = { ouverture: 'Ouverture', mi: 'Mi-période', avantage: 'Avantage', desavantage: 'Désavantage', reponse: 'Réponse', clou: 'Après ton but', zone: 'Zone adverse', tenir: 'Ta zone', garder: 'Tenir la dernière minute', coup: 'Coup', finserree: 'Fin serrée', derniere: 'Dernière minute', prolongation: 'Prolongation', echappee: 'Échappée' };

/* Les soirs gardés : les `SOIRS` premiers, et `SOIRS` du quart IV (à partir du 62e match). */
const soirs = { depart: [], quart4: [] };
for (const g of GRAINES) {
  let d = 0, q = 0;
  try { await jouerLaRun('malin', g, { beta: true, espion: (m, S) => {
    if (m !== 'soir') return;
    const n = S.R.matchs.length, R0 = JSON.parse(JSON.stringify(figer(S)));
    if (d < SOIRS) { soirs.depart.push([g, R0]); d++; }
    else if (n >= 61 && q < SOIRS) { soirs.quart4.push([g, R0]); q++; }
    if (d >= SOIRS && q >= SOIRS) throw FINI;
  } }); } catch (e) { if (e !== FINI) throw e; }
}

function mesurer(liste) {
  const par = {}, tout = { n: 0, vides: 0, sans: 0, jouables: 0 };
  let matchs = 0, mains = 0, jouees = 0, tournees = 0;
  liste.forEach(([g, R0], i) => {
    const S = ouvrirSeance(DONNEES, JSON.parse(JSON.stringify(autreLot(R0))));
    if (!entamerLeMatch(S, paquetDuMatch(S.R), S.R.charges || {})) return;
    const M = matchACartes(S), h = M.humain, choisir = ROBOT === 'lit' ? enLisant(`main:${g}:${i}`) : auHasard(`main:${g}:${i}`);
    matchs++;
    for (let k = 0; !M.fini && k < 300; k++) {
      // Une décision : une carte jouable, ou un geste (tourner la page). Les options de base et le coach sont toujours là : elles n'en sont pas.
      const x = M.attente, genre = x.genres[h], os = x.m[h].options, n = new Set(os.filter(o => o.sorte === 'carte').map(o => o.carte.id)).size, vide = n === 0, sans = vide && !os.some(o => o.sorte === 'geste');
      const c = (par[genre] = par[genre] || { n: 0, vides: 0, sans: 0 });
      c.n++; tout.n++; mains += M[h].main.length; tout.jouables += n;
      if (vide) { c.vides++; tout.vides++; }
      if (sans) { c.sans++; tout.sans++; }
      const v = choisir(M, k);
      noterLeGeste(S, M, { carte: v }); avancer(M, v);
    }
    jouees += M[h].cartesJouees; tournees += M[h].tournees || 0;
  });
  return { par, tout, matchs, main: mains / Math.max(1, tout.n), jouees: jouees / Math.max(1, matchs), tournees: tournees / Math.max(1, matchs) };
}
const pc = x => `${Math.round(100 * x)} %`, un = x => x.toFixed(2).replace('.', ',');
for (const [cle, mot] of [['depart', 'Au lot de départ (les premiers soirs de chaque run)'], ['quart4', 'Au paquet du quart IV']]) {
  const r = mesurer(soirs[cle]), part = c => (c && c.n ? c.vides / c.n : 0), sans = c => (c && c.n ? c.sans / c.n : 0);
  informer(mot, `${r.matchs} matchs · ${un(r.tout.n / Math.max(1, r.matchs))} arrêts par match · ${pc(sans(r.tout))} sans décision · ${pc(part(r.tout))} sans carte jouable · ${un(r.tout.jouables / Math.max(1, r.tout.n))} cartes jouables par arrêt · ${un(r.jouees)} jouées et ${un(r.tournees)} pages tournées par match · ${un(r.main)} cartes en main (robot ${ROBOT})`);
  for (const [g, c] of Object.entries(r.par).sort((a, b) => b[1].n - a[1].n)) informer(`  ${NOMS[g] || g}`, `${un(c.n / Math.max(1, r.matchs))} par match · ${pc(sans(c))} sans décision · ${pc(part(c))} sans carte jouable`);
  console.log(`#LIGNE ${cle} sansDecision=${pc(sans(r.tout))} sansCarte=${pc(part(r.tout))} desavDecision=${pc(sans(r.par.desavantage))} desavCarte=${pc(part(r.par.desavantage))} mi=${pc(part(r.par.mi))} ouverture=${pc(part(r.par.ouverture))} jouables=${un(r.tout.jouables / Math.max(1, r.tout.n))} jouees=${un(r.jouees)} tournees=${un(r.tournees)} main=${un(r.main)}`);
  exiger(`${mot} : ${pc(BORNES.decision)} au plus des arrêts sans décision`, sans(r.tout) <= BORNES.decision, pc(sans(r.tout)));
  exiger(`${mot} : ${pc(BORNES.tout)} au plus des arrêts sans carte jouable`, part(r.tout) <= BORNES.tout, pc(part(r.tout)));
  exiger(`${mot} : ${pc(BORNES.desavantage)} au plus sans carte jouable en désavantage`, part(r.par.desavantage) <= BORNES.desavantage, pc(part(r.par.desavantage)));
  exiger(`${mot} : ${pc(BORNES.mi)} au plus sans carte jouable à la mi-période`, part(r.par.mi) <= BORNES.mi, pc(part(r.par.mi)));
}
verdict('Les arrêts jouables');
