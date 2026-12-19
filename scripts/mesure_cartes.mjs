/*
 * CE QUE VAUT UNE CARTE, EN PAIRES (V36, tranche 3, docs/refonte-v36-banque-de-cartes.md, parties 4 et 9 ; JP, 18 déc. 2026 :
 * *+0,05 but par carte jouée*, la borne des cartes à 35 % des buts tenue). Le harnais de la mesure du 12 déc.
 * (docs/refonte-v35-paquet.md, « Comment on a mesuré ») réécrit dans le dépôt : deux robots (`robotChoisit`, le moteur des
 * deux bancs), treize vrais clubs, et pour chaque carte `N` matchs joués deux fois sur la même graine — le club A avec le lot
 * de départ et deux exemplaires de la carte, puis le même lot et deux cartes mortes (deux maudites) ; une maudite de plus
 * des deux côtés (l'aumônier a de quoi bénir). La différence de différentiel (ses buts moins ceux d'en face) entre les deux,
 * divisée par ce que la carte a été jouée, est ce qu'elle vaut. Une carte qui ne se joue qu'à un soir (le rival, la barbe) a
 * son soir posé aux deux matchs de la paire ; une carte qui grandit part d'un compte de trois ; les origines des joueurs (le
 * pays, la carrière) sont chargées, comme au match de la run.
 *
 * LE BRUIT : une carte jouée une fois par match a une erreur type d'environ 0,1 but par carte jouée à 200 paires ; la cible
 * de JP (+0,05) ne se lit donc pas carte par carte, mais sur la banque entière (« la banque, mise en commun »), et une carte
 * n'est jugée piège ou dominante qu'à deux erreurs types.
 *
 *   node scripts/mesure_cartes.mjs                   # toutes les cartes de pochette ; N=200, FILS=3 (une heure ou plus)
 *   CARTES=riposte,feu N=100 node scripts/mesure_cartes.mjs
 *
 * Les bornes (partie 9) : aucune carte sous zéro à deux erreurs types (aucun piège), aucune au-dessus de trois fois la médiane
 * (aucune dominante), la médiane à +0,05 but par carte jouée au moins, les cartes sous 35 % des buts.
 */
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { exiger, informer, verdict } from './verdict.mjs';
import { SAISONS, shard } from './lib/shards.mjs';
import { autoRoster, copieDeJoueur } from '../js/sim.js';
import { creerMatch, avancer, CARTES } from '../js/combat.js';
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
const LOT = Object.entries(paquetDeDepart()).flatMap(([cle, n]) => Array.from({ length: n }, () => ({ cle })));
/* Le soir où une carte se joue : le rival contre son rival, la barbe en séries. */
const SOIR = { rival: { soir: 'rivalite' }, barbe: { mortSubite: true } };
await chargerOrigines(JSON.parse(fs.readFileSync(new URL('../data/origines.json', import.meta.url), 'utf8')));

/* Un match du harnais : le club A reçoit `deux` (deux cartes) en plus du lot. */
function jouer(g, cle, deux) {
  const a = g % 13, b = (a + 1 + ((g * 5) % 12)) % 13, ctx = SOIR[cle] || {};
  const M = creerMatch({ clubA: club(a), clubB: club(b), graine: `mc:${cle}:${g}`, aMort: false, local: g % 2 ? 'B' : 'A', humain: null, paquets: { A: base => [...LOT, ...deux.map(k => ({ cle: k, ...(CARTES[k].grandit ? { compte: 3 } : {}) })), { cle: 'crampe' }, ...base.filter(x => !A_COLLECTIONNER.includes(x.cle))] }, ...ctx });
  avancer(M);
  const buts = M.journal.buts.filter(x => !x.fusillade);
  return { d: M.pointage.A - M.pointage.B, jouee: M.A.jouees[cle] || 0, cartes: buts.filter(x => x.origine === 'carte').length, buts: buts.length };
}

if (process.env.TACHE) {
  for (const cle of process.env.TACHE.split(',')) {
    const r = { cle, n: 0, s: 0, s2: 0, jouee: 0, cartes: 0, buts: 0 };
    for (let g = 0; g < N; g++) {
      const avec = jouer(g, cle, [cle, cle]), sans = jouer(g, cle, ['mauvaisbond', 'mauvaisbond']), d = avec.d - sans.d;
      r.n++; r.s += d; r.s2 += d * d; r.jouee += avec.jouee; r.cartes += avec.cartes; r.buts += avec.buts;
    }
    console.log(JSON.stringify(r));
  }
  process.exit(0);
}

const cles = (process.env.CARTES ? process.env.CARTES.split(',') : [...A_COLLECTIONNER, ...Object.keys(CARTES).filter(k => !CARTES[k].sorte && !A_COLLECTIONNER.includes(k))]).filter(k => CARTES[k] && CARTES[k].sorte !== 'maudite');
const lancer = l => new Promise((ok, non) => {
  const p = spawn(process.execPath, [ICI], { env: { ...process.env, TACHE: l.join(',') }, stdio: ['ignore', 'pipe', 'inherit'] });
  let s = ''; p.stdout.on('data', x => { s += x; });
  p.on('close', c => (c ? non(new Error(`code ${c}`)) : ok(s.trim().split('\n').filter(Boolean).map(x => JSON.parse(x)))));
});
const t0 = Date.now(), paquets = Array.from({ length: FILS }, (_, i) => cles.filter((_, j) => j % FILS === i)).filter(l => l.length);
const res = (await Promise.all(paquets.map(lancer))).flat().sort((a, b) => cles.indexOf(a.cle) - cles.indexOf(b.cle));

const f = (x, d = 3) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(d).replace('.', ',')}`;
const ligne = r => {
  const m = r.s / r.n, et = Math.sqrt(Math.max(0, r.s2 / r.n - m * m) / r.n), j = r.jouee / r.n;
  return { ...r, m, et, j, v: r.jouee >= 5 ? m / j : null, ev: r.jouee >= 5 ? et / j : null };
};
const L = res.map(ligne), avecV = L.filter(x => x.v != null), med = (() => { const v = avecV.map(x => x.v).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : 0; })();
informer('la mesure', `${L.length} cartes · ${N} paires chacune · treize clubs (${clubs.map(c => `${c.tag} ${c.saison}`).join(', ')}) · ${Math.round((Date.now() - t0) / 1000)} s`);
informer('carte', 'jouée par match · différentiel par match (± erreur type) · par carte jouée (± erreur type)');
for (const x of L) informer(`  ${x.cle} (${CARTES[x.cle].nom})`, `${x.j.toFixed(2).replace('.', ',')} · ${f(x.m)} (±${x.et.toFixed(3).replace('.', ',')}) · ${x.v == null ? 'jamais jouée' : `${f(x.v)} (±${x.ev.toFixed(3).replace('.', ',')})`}`);
// La banque mise en commun : tout le différentiel gagné, sur toutes les cartes jouées.
const commun = L.reduce((a, x) => a + x.s, 0) / Math.max(1, L.reduce((a, x) => a + x.jouee, 0)), eCommun = Math.sqrt(L.reduce((a, x) => a + (x.n * x.et) ** 2, 0)) / Math.max(1, L.reduce((a, x) => a + x.jouee, 0));
informer('la banque, mise en commun', `${f(commun)} but par carte jouée (±${eCommun.toFixed(3).replace('.', ',')}) ; médiane des cartes ${f(med)}`);
const pieges = avecV.filter(x => x.v + 2 * x.ev < 0), dominantes = avecV.filter(x => x.v - 2 * x.ev > 3 * Math.max(med, CIBLE)), mortes = L.filter(x => x.v == null);
const part = L.reduce((a, x) => a + x.cartes, 0) / Math.max(1, L.reduce((a, x) => a + x.buts, 0));
exiger('aucun piège : chaque carte vaut au moins zéro à deux erreurs types près', pieges.length === 0, pieges.map(x => `${x.cle} ${f(x.v)}`).join(' ; ') || `${avecV.length} cartes jouées`);
exiger('aucune dominante : aucune au-dessus de trois fois la cible, à deux erreurs types', dominantes.length === 0, dominantes.map(x => `${x.cle} ${f(x.v)}`).join(' ; ') || `médiane ${f(med)}`);
exiger('aucune morte : chaque carte se joue cinq fois au moins en deux cents matchs', mortes.length === 0, mortes.map(x => x.cle).join(', ') || 'toutes jouées');
exiger(`la banque vaut ${f(CIBLE, 2)} but par carte jouée, à deux erreurs types près`, commun + 2 * eCommun >= CIBLE, `${f(commun)} (±${eCommun.toFixed(3).replace('.', ',')})`);
exiger(`les cartes font moins de ${Math.round(PART_MAX * 100)} % des buts`, part < PART_MAX, `${(100 * part).toFixed(1).replace('.', ',')} % des buts des matchs avec la carte`);
verdict('Ce que vaut une carte, en paires');
