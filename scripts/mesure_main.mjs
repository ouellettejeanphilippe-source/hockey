/*
 * LES ARRÊTS SANS CARTE JOUABLE (V36, tranche 3, docs/refonte-v36-banque-de-cartes.md, partie 9). Le harnais de l'inventaire du
 * 18 déc. 2026 : le robot bâtisseur joue deux runs · bêta (graines 7 et 11, scripts/lib/run_robot.mjs) ; ses soirs se
 * rejouent au match à cartes avec le paquet de la run à ce soir-là, deux fois : ses vingt premiers soirs (le lot de départ,
 * à peine nourri) et vingt soirs du quart IV (le paquet bâti). À chaque arrêt : ta main offre-t-elle au moins une carte
 * jouable (une option `carte`), et à quel moment de hockey (le genre de l'arrêt) ?
 *
 * Les bornes du devis (posées sur la mesure du 18 déc., à reposer si elles mentent) : 35 % au plus en tout, 60 % au plus en
 * désavantage, 15 % au plus à la mi-période. Elles se jugent au lot de départ et au quart IV.
 *
 *   node scripts/mesure_main.mjs              # deux minutes ; ROBOT=hasard (le robot de l'inventaire) ou lit
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun, auHasard, enLisant, DONNEES } from './lib/run_robot.mjs';
import { ouvrirSeance, figer, entamerLeMatch, matchACartes, noterLeGeste, paquetDuMatch } from '../js/run.js';
import { avancer } from '../js/combat.js';

const GRAINES = (process.env.GRAINES || '7,11').split(',').map(Number), SOIRS = Number(process.env.SOIRS || 20), ROBOT = process.env.ROBOT || 'hasard', FINI = new Error('fini');
const BORNES = { tout: 0.35, desavantage: 0.6, mi: 0.15 };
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
  const par = {}, tout = { n: 0, vides: 0 };
  let matchs = 0, mains = 0;
  liste.forEach(([g, R0], i) => {
    const S = ouvrirSeance(DONNEES, JSON.parse(JSON.stringify(R0)));
    if (!entamerLeMatch(S, paquetDuMatch(S.R), S.R.charges || {})) return;
    const M = matchACartes(S), h = M.humain, choisir = ROBOT === 'lit' ? enLisant(`main:${g}:${i}`) : auHasard(`main:${g}:${i}`);
    matchs++;
    for (let k = 0; !M.fini && k < 300; k++) {
      const x = M.attente, genre = x.genres[h], vide = !x.m[h].options.some(o => o.sorte === 'carte');
      const c = (par[genre] = par[genre] || { n: 0, vides: 0 });
      c.n++; tout.n++; mains += M[h].main.length;
      if (vide) { c.vides++; tout.vides++; }
      const v = choisir(M, k);
      noterLeGeste(S, M, { carte: v }); avancer(M, v);
    }
  });
  return { par, tout, matchs, main: mains / Math.max(1, tout.n) };
}
const pc = x => `${Math.round(100 * x)} %`, un = x => x.toFixed(2).replace('.', ',');
for (const [cle, mot] of [['depart', 'Au lot de départ (les vingt premiers soirs)'], ['quart4', 'Au paquet du quart IV']]) {
  const r = mesurer(soirs[cle]), part = c => (c && c.n ? c.vides / c.n : 0);
  informer(mot, `${r.matchs} matchs · ${un(r.tout.n / Math.max(1, r.matchs))} arrêts par match · ${pc(part(r.tout))} sans carte jouable · ${un(r.main)} cartes en main (robot ${ROBOT})`);
  for (const [g, c] of Object.entries(r.par).sort((a, b) => b[1].n - a[1].n)) informer(`  ${NOMS[g] || g}`, `${un(c.n / Math.max(1, r.matchs))} par match · ${pc(part(c))} sans carte jouable`);
  exiger(`${mot} : ${pc(BORNES.tout)} au plus des arrêts sans carte jouable`, part(r.tout) <= BORNES.tout, pc(part(r.tout)));
  exiger(`${mot} : ${pc(BORNES.desavantage)} au plus en désavantage`, part(r.par.desavantage) <= BORNES.desavantage, pc(part(r.par.desavantage)));
  exiger(`${mot} : ${pc(BORNES.mi)} au plus à la mi-période`, part(r.par.mi) <= BORNES.mi, pc(part(r.par.mi)));
}
verdict('Les arrêts sans carte jouable');
