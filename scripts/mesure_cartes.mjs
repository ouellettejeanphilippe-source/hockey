/*
 * CE QUE VAUT UNE CARTE, EN PAIRES (V36, tranche 3, docs/refonte-v36-banque-de-cartes.md, parties 4 et 9 ; JP, 18 déc. 2026 :
 * *+0,05 but par carte jouée*, la borne des cartes à 35 % des buts tenue). Le harnais de la mesure du 12 déc.
 * (docs/refonte-v35-paquet.md, « Comment on a mesuré ») réécrit dans le dépôt : deux robots (le plan d'office des
 * deux bancs), treize vrais clubs, et pour chaque carte `N` matchs joués deux fois sur la même graine — le club A avec le lot
 * de départ et deux exemplaires de la carte, puis le même lot et deux cartes mortes (deux maudites) ; une maudite de plus
 * des deux côtés (l'aumônier a de quoi bénir). La différence de différentiel (ses buts moins ceux d'en face) entre les deux,
 * divisée par ce que la carte a été jouée, est ce qu'elle vaut. Une carte qui ne se joue qu'à un soir (le rival, la barbe) a
 * son soir posé aux deux matchs de la paire ; une carte qui grandit part d'un compte de trois ; les origines des joueurs (le
 * pays, la carrière) sont chargées, comme au match de la run.
 *
 * DEUX LECTURES. En paires, une carte se mesure contre ce que le lot aurait joué à sa place : le lot remplit déjà la plupart
 * des arrêts, et une ◆◆◆◆ prend tout le budget de l'arrêt (`prixDe`, deux cartes) ; c'est là qu'on lit le piège (une carte
 * qui vaut moins que ce qu'elle déplace) et la dominante. En absolu, le lot entier contre autant de maudites, sur trois fois
 * plus de paires : ce que vaut une carte jouée, la lecture de la cible de JP (+0,05 ; mesuré le 19 déc., la banque épurée
 * et le robot qui garde son option d'office avec ses cartes : en paires, +0,056, en absolu, +0,067 ±0,021). Le robot d'avant
 * perdait son option d'office dès qu'il jouait une carte : en paires, une carte se mesurait moins cette option (le temps
 * d'arrêt, à l'arrêt réponse, −0,32 : il coûtait « ton meilleur trio, tout de suite »). Une carte jouée une fois par match a une erreur type d'environ 0,1 but par carte jouée
 * à 300 paires : une carte n'est jugée piège ou dominante qu'à deux erreurs types ; une carte jouée moins de cinq fois (un
 * moment rare, une condition de club : le décalage, la chimie) ne se lit pas en paires, et le dit.
 *
 * LA CONFIRMATION : soixante-six cartes à deux erreurs types, c'est une ou deux cartes signalées par le seul hasard (mesuré
 * le 18 déc. : la barbe à −0,35 sur un tirage, −0,02 sur le suivant). Une carte signalée se rejoue sur des graines neuves
 * (`mc2:`), et n'est piège ou dominante que si les deux tirages mis ensemble le disent encore.
 *
 *   node scripts/mesure_cartes.mjs                   # toutes les cartes de pochette ; N=200, FILS=3 (une heure ou plus)
 *   CARTES=riposte,feu N=100 node scripts/mesure_cartes.mjs
 *
 * Les bornes (partie 9) : aucune carte sous zéro à deux erreurs types (aucun piège), aucune au-dessus de trois fois la cible
 * à deux erreurs types (aucune dominante), la banque à +0,05 but par carte jouée en absolu (à deux erreurs types), les
 * cartes sous 35 % des buts.
 */
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { exiger, informer, verdict } from './verdict.mjs';
import { SAISONS, shard } from './lib/shards.mjs';
import { autoRoster, copieDeJoueur } from '../js/sim.js';
import { creerMatch, jouerLeMatchACartes, CARTES, REGLE } from '../js/combat.js';
// Un levier s'essaie sans toucher au code : REGLAGE='{"Q_CQ":1.5}' (les fils le reçoivent aussi).
if (process.env.REGLAGE) Object.assign(REGLE, JSON.parse(process.env.REGLAGE));
import { A_COLLECTIONNER, paquetDeDepart } from '../js/collection.js';
import { chargerOrigines } from '../js/origines.js';
import fs from 'node:fs';

const ICI = fileURLToPath(import.meta.url), N = Number(process.env.N || 200), FILS = Math.min(3, Number(process.env.FILS || 3));
const CIBLE = 0.05, PART_MAX = 0.35;
/* Treize clubs, un par saison espacée, au milieu de leur ligue (le club du rang médian à la fiche). */
const clubs = (() => {
  const s = SAISONS.filter(x => x >= '1975' && x < '2025'), pas = (s.length - 1) / 12, l = [];
  for (let i = 0; i < 13; i++) {
    const saison = s[Math.round(i * pas)], par = shard(saison).byTeam, tags = Object.keys(par).filter(t => par[t].length >= 20).sort();
    l.push({ saison, tag: tags[(i * 7) % tags.length] });
  }
  return l;
})();
const club = k => { const c = clubs[k]; return { nom: c.tag, tag: c.tag, saison: c.saison, roster: autoRoster(shard(c.saison).byTeam[c.tag].map(copieDeJoueur)) }; };
// `LOT='deuxun,…'` : un autre lot de départ ; `LOT_SEUL=1` : seulement la banque en absolu (le lot contre autant de maudites).
const LOT = process.env.LOT ? process.env.LOT.split(',').map(cle => ({ cle })) : Object.entries(paquetDeDepart()).flatMap(([cle, n]) => Array.from({ length: n }, () => ({ cle })));
/* Le soir où une carte se joue : le rival contre son rival, la barbe en séries. */
const SOIR = { rival: { soir: 'rivalite' }, barbe: { mortSubite: true } };
await chargerOrigines(JSON.parse(fs.readFileSync(new URL('../data/origines.json', import.meta.url), 'utf8')));

/* Un match du harnais : le club A reçoit `deux` (deux cartes) en plus du lot. */
function jouer(g, cle, deux, lot = LOT) {
  const a = g % 13, b = (a + 1 + ((g * 5) % 12)) % 13, ctx = SOIR[cle] || {};
  const M = creerMatch({ clubA: club(a), clubB: club(b), graine: `${process.env.PREFIXE || 'mc'}:${cle}:${g}`, aMort: false, local: g % 2 ? 'B' : 'A', humain: null, paquets: { A: base => [...lot, ...deux.map(k => ({ cle: k, ...(CARTES[k].grandit ? { compte: 3 } : {}) })), { cle: 'crampe' }, ...base.filter(x => !A_COLLECTIONNER.includes(x.cle))] }, ...ctx });
  jouerLeMatchACartes(M);
  const buts = M.journal.buts.filter(x => !x.fusillade);
  return { d: M.pointage.A - M.pointage.B, jouee: cle === LE_LOT ? Object.entries(M.A.jouees).filter(([k]) => A_COLLECTIONNER.includes(k)).reduce((x, [, n]) => x + n, 0) : M.A.jouees[cle] || 0, cartes: buts.filter(x => x.origine === 'carte').length, buts: buts.length };
}
/* L'absolu : le lot contre autant de maudites. */
const LE_LOT = '(le lot)', MORTES = LOT.map(() => ({ cle: 'mauvaisbond' }));

if (process.env.TACHE) {
  for (const cle of process.env.TACHE.split(',')) {
    const r = { cle, n: 0, s: 0, s2: 0, jouee: 0, cartes: 0, buts: 0 };
    for (let g = 0; g < (cle === LE_LOT ? 3 * N : N); g++) {
      const avec = cle === LE_LOT ? jouer(g, cle, [], LOT) : jouer(g, cle, [cle, cle]), sans = cle === LE_LOT ? jouer(g, cle, [], MORTES) : jouer(g, cle, ['mauvaisbond', 'mauvaisbond']), d = avec.d - sans.d;
      r.n++; r.s += d; r.s2 += d * d; r.jouee += avec.jouee; r.cartes += avec.cartes; r.buts += avec.buts;
    }
    console.log(JSON.stringify(r));
  }
  process.exit(0);
}

const cles = process.env.LOT_SEUL ? [] : (process.env.CARTES ? process.env.CARTES.split(',') : [...A_COLLECTIONNER, ...Object.keys(CARTES).filter(k => !CARTES[k].sorte && !A_COLLECTIONNER.includes(k))]).filter(k => CARTES[k] && CARTES[k].sorte !== 'maudite');
const lancer = (l, prefixe = 'mc') => new Promise((ok, non) => {
  const p = spawn(process.execPath, [ICI], { env: { ...process.env, TACHE: l.join(','), PREFIXE: prefixe }, stdio: ['ignore', 'pipe', 'inherit'] });
  let s = ''; p.stdout.on('data', x => { s += x; });
  p.on('close', c => (c ? non(new Error(`code ${c}`)) : ok(s.trim().split('\n').filter(Boolean).map(x => JSON.parse(x)))));
});
const t0 = Date.now(), paquets = Array.from({ length: FILS }, (_, i) => cles.filter((_, j) => j % FILS === i)).filter(l => l.length);
if (process.env.LOT_SEUL) paquets.push([LE_LOT]); else if (!process.env.CARTES) paquets[paquets.length - 1].unshift(LE_LOT);
const tout = (await Promise.all(paquets.map(lancer))).flat(), lot = tout.find(x => x.cle === LE_LOT);
const res = tout.filter(x => x !== lot).sort((a, b) => cles.indexOf(a.cle) - cles.indexOf(b.cle));

const f = (x, d = 3) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(d).replace('.', ',')}`;
const ligne = r => {
  const m = r.s / r.n, et = Math.sqrt(Math.max(0, r.s2 / r.n - m * m) / r.n), j = r.jouee / r.n;
  return { ...r, m, et, j, v: r.jouee >= 5 ? m / j : null, ev: r.jouee >= 5 ? et / j : null };
};
const L = res.map(ligne), avecV = L.filter(x => x.v != null), med = (() => { const v = avecV.map(x => x.v).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : 0; })();
informer('la mesure', `${L.length} cartes · ${N} paires chacune · treize clubs (${clubs.map(c => `${c.tag} ${c.saison}`).join(', ')}) · ${Math.round((Date.now() - t0) / 1000)} s`);
informer('carte', 'jouée par match · différentiel par match (± erreur type) · par carte jouée (± erreur type)');
for (const x of L) informer(`  ${x.cle} (${CARTES[x.cle].nom}, ${'◆'.repeat(CARTES[x.cle].niveau || 1)})`, `${x.j.toFixed(2).replace('.', ',')} · ${f(x.m)} (±${x.et.toFixed(3).replace('.', ',')}) · ${x.v == null ? 'jamais jouée' : `${f(x.v)} (±${x.ev.toFixed(3).replace('.', ',')})`}`);
// La banque mise en commun : tout le différentiel gagné, sur toutes les cartes jouées.
const commun = L.reduce((a, x) => a + x.s, 0) / Math.max(1, L.reduce((a, x) => a + x.jouee, 0)), eCommun = Math.sqrt(L.reduce((a, x) => a + (x.n * x.et) ** 2, 0)) / Math.max(1, L.reduce((a, x) => a + x.jouee, 0));
informer('la banque en paires, mise en commun', `${f(commun)} but par carte jouée (±${eCommun.toFixed(3).replace('.', ',')}) par-dessus le lot ; médiane des cartes ${f(med)}`);
const A = lot ? ligne(lot) : null;
if (A) informer('la banque en absolu (le lot contre autant de maudites)', `${f(A.m)} but par match (±${A.et.toFixed(3).replace('.', ',')}) pour ${A.j.toFixed(2).replace('.', ',')} cartes du lot jouées : ${f(A.v)} (±${A.ev.toFixed(3).replace('.', ',')}) par carte jouée · ${A.n} paires`);
const estPiege = x => x.v + 2 * x.ev < 0, estDominante = x => x.v - 2 * x.ev > 3 * Math.max(med, CIBLE), mortes = L.filter(x => x.v == null);
// Les signalées, rejouées sur des graines neuves ; les deux tirages ensemble tranchent.
const signalees = avecV.filter(x => estPiege(x) || estDominante(x)).map(x => x.cle);
const encore = signalees.length ? (await Promise.all(Array.from({ length: FILS }, (_, i) => signalees.filter((_, j) => j % FILS === i)).filter(l => l.length).map(l => lancer(l, 'mc2')))).flat() : [];
const ensemble = cle => { const a = res.find(x => x.cle === cle), b = encore.find(x => x.cle === cle); return ligne(Object.fromEntries(Object.keys(a).map(k => [k, k === 'cle' ? cle : a[k] + b[k]]))); };
const deux = signalees.map(ensemble);
if (signalees.length) informer('signalées, rejouées sur des graines neuves', deux.map(x => `${x.cle} ${f(x.v)} (±${x.ev.toFixed(3).replace('.', ',')}) sur ${x.n} paires`).join(' ; '));
const pieges = deux.filter(estPiege), dominantes = deux.filter(estDominante);
// Le niveau se paie : dans un même moment, les ◆◆◆◆ et plus contre les ◆◆ et moins (partie 9 ; dit, pas jugé : trop peu de cartes par moment pour deux erreurs types).
const parMoment = {}; for (const x of avecV) { const g = CARTES[x.cle].moments.join('+') || 'office', n = CARTES[x.cle].niveau || 1; if (n === 3) continue; (parMoment[g] ||= { haut: [], bas: [] })[n >= 4 ? 'haut' : 'bas'].push(x.v); }
const moy = l => l.reduce((a, v) => a + v, 0) / l.length;
informer('◆◆◆◆ contre ◆◆, par moment', Object.entries(parMoment).filter(([, p]) => p.haut.length && p.bas.length).map(([g, p]) => `${g} ${f(moy(p.haut), 2)} contre ${f(moy(p.bas), 2)}`).join(' ; ') || 'aucun moment n\'a les deux');
const part = L.length ? L.reduce((a, x) => a + x.cartes, 0) / Math.max(1, L.reduce((a, x) => a + x.buts, 0)) : lot ? lot.cartes / Math.max(1, lot.buts) : 0;
exiger('aucun piège : chaque carte vaut au moins zéro à deux erreurs types près (sur deux tirages)', pieges.length === 0, pieges.map(x => `${x.cle} ${f(x.v)}`).join(' ; ') || `${avecV.length} cartes jouées`);
exiger('aucune dominante : aucune au-dessus de trois fois la cible, à deux erreurs types', dominantes.length === 0, dominantes.map(x => `${x.cle} ${f(x.v)}`).join(' ; ') || `médiane ${f(med)}`);
informer('trop rares pour être lues en paires (moins de cinq fois jouées)', mortes.map(x => x.cle).join(', ') || 'aucune');
if (A) exiger(`la banque vaut ${f(CIBLE, 2)} but par carte jouée, en absolu, à deux erreurs types près`, A.v + 2 * A.ev >= CIBLE, `${f(A.v)} (±${A.ev.toFixed(3).replace('.', ',')})`);
exiger(`les cartes font moins de ${Math.round(PART_MAX * 100)} % des buts`, part < PART_MAX, `${(100 * part).toFixed(1).replace('.', ',')} % des buts des matchs avec la carte`);
verdict('Ce que vaut une carte, en paires');
