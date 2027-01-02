/*
 * LE TOURNOI TIENT EN ÉCLAIR (JP, 21 déc. 2026, sur carte : *Éclair par défaut*). Le tournoi sur table se joue
 * maintenant d'office en une période par match. Ce juge joue des tournois entiers au moteur, Éclair et Complet, les
 * mêmes clubs et les mêmes graines, comme js/tournoi.js les joue (la reprise rejoue chaque match à vide), et exige :
 *
 *   chaque match a un gagnant              la prolongation et les tirs de barrage tranchent un match d'une période
 *   le classement se tient                  cinq matchs chacun, autant de victoires que de défaites, deux points par victoire
 *   les séries suivent le classement        1 contre 4, 2 contre 3 ; la finale, les deux gagnants ; le champion, son gagnant
 *   la même graine, le même tournoi         rejoué deux fois, pareil
 *   les buts                                 par équipe et par match, en Éclair, dans la cible de trois périodes ramenée à une
 *
 *   node scripts/check_tournoi.mjs            60 tournois de chaque format (une minute environ)
 *   TOURNOIS=10 node scripts/check_tournoi.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { autoRoster, registerHiddenRatings } from '../js/sim.js';
import { gagnantDuMatch, PERIODES, PERIODES_ECLAIR } from '../js/table.js';
import { relireTournoi, classement, statsDuTournoi, CLUBS } from '../js/tournoi.js';
import { exiger, borne, informer, verdict } from './verdict.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const TOURNOIS = Number(process.env.TOURNOIS || 60);

/* Les clubs : six vrais clubs d'une saison, tirés à pas fixe. */
const saisons = fs.readdirSync(path.join(ROOT, 'data', 'seasons')).filter(x => x.endsWith('.json')).sort();
const cache = new Map();
function clubsDe(n) {
  const f = saisons[(n * 7) % saisons.length];
  if (!cache.has(f)) {
    const shard = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'seasons', f), 'utf8'));
    const par = {};
    for (const p of shard.players) (par[p.t] = par[p.t] || []).push(p);
    cache.set(f, Object.entries(par).filter(([, ps]) => ps.length >= 20).map(([t, ps]) => {
      const pool = ps.map(p => ({ ...p })); pool.forEach(registerHiddenRatings);
      return { nom: `${t} ${shard.season}`, tag: t, roster: autoRoster(pool), season: shard.season };
    }));
  }
  const tous = cache.get(f);
  return Array.from({ length: CLUBS }, (_, k) => tous[(n * 5 + k * 3) % tous.length]);
}
/* Un tournoi entier joué à vide : la reprise rejoue chaque match marqué « à vide » (1), le calendrier puis les séries. */
function jouer(n, periodes) {
  const cles = [];
  for (let j = 0; j < CLUBS - 1; j++) for (let k = 0; k < CLUBS / 2; k++) cles.push(`j${j}-${k}`);
  const matchs = Object.fromEntries([...cles, 'd0', 'd1', 'f'].map(k => [k, 1]));
  return relireTournoi({ graine: `tournoi-${n}`, periodes, jour: CLUBS - 1, ronde: 1, champion: null, matchs }, clubsDe(n));
}

const S = {};
for (const [nom, periodes] of [['Éclair', PERIODES_ECLAIR], ['Complet', PERIODES]]) {
  const s = S[nom] = { tournois: 0, sansGagnant: 0, classementFaux: 0, seriesFausses: 0, matchs: 0, buts: 0, prol: 0, tb: 0, rejoue: 0 };
  for (let n = 0; n < TOURNOIS; n++) {
    const T = jouer(n, periodes);
    if (!T) { s.classementFaux++; continue; }
    s.tournois++;
    const tous = [...T.journees.flat(), ...T.series.rondes.flat()];
    for (const mt of tous) {
      if (!mt.r || !['A', 'B'].includes(gagnantDuMatch(mt.r))) { s.sansGagnant++; continue; }
      s.matchs++; s.buts += mt.r.gfA + mt.r.gfB;
      if (mt.r.prolongation) s.prol++;
      if (mt.r.vainqueur || mt.r.fusillade) s.tb++;
    }
    const f = T.fiches;
    const v = f.reduce((a, x) => a + x.V, 0), d = f.reduce((a, x) => a + x.D, 0);
    if (f.some(x => x.PJ !== CLUBS - 1 || x.V + x.D !== x.PJ || x.PTS !== 2 * x.V) || v !== d || v !== T.journees.flat().length) s.classementFaux++;
    const cl = classement(T).map(x => x.i), [d0, d1] = T.series.rondes[0], fin = T.series.rondes[1][0];
    const gagnant = mt => (gagnantDuMatch(mt.r) === 'A' ? mt.a : mt.b);
    if (d0.a !== cl[0] || d0.b !== cl[3] || d1.a !== cl[1] || d1.b !== cl[2] || fin.a !== gagnant(d0) || fin.b !== gagnant(d1) || !fin.r) s.seriesFausses++;
    if (n < 5) {
      const U = jouer(n, periodes);
      const sig = X => JSON.stringify([...X.journees.flat(), ...X.series.rondes.flat()].map(mt => [mt.a, mt.b, mt.r.gfA, mt.r.gfB]));
      if (!U || sig(U) !== sig(T)) s.rejoue++;
    }
  }
}
{ // un club à qui il manque un homme (le tirage en retire un, échangé cette année-là) : sa case joue en « Rappel », et l'écran du tournoi plantait
  let T, rappels = 0;
  for (let n = 0; n < 6 && !rappels; n++) {
    const clubs = clubsDe(n).map((c, i) => (i === 1 ? { ...c, roster: { ...c.roster, 2: null } } : c));
    T = relireTournoi({ graine: `trou-${n}`, periodes: PERIODES_ECLAIR, jour: 3, ronde: 0, champion: null, matchs: Object.fromEntries([0, 1, 2].flatMap(j => [0, 1, 2].map(k => [`j${j}-${k}`, 1]))) }, clubs);
    rappels = T ? T.journees.slice(0, 3).flat().flatMap(mt => [mt.r.A, mt.r.B]).flatMap(f => [...f.marqueurs, ...f.physique]).filter(x => !x.p).length : 0;
  }
  exiger('un club à qui il manque un homme joue, et sa case vide n\'est pas un meneur', rappels > 0 && [...statsDuTournoi(T).keys()].every(Boolean), `${rappels} ligne(s) de feuille sans joueur`);
}
for (const [nom, s] of Object.entries(S)) {
  exiger(`${nom} · chaque match du tournoi a un gagnant (la prolongation et les tirs de barrage tranchent)`, !s.sansGagnant && s.tournois === TOURNOIS, `${s.matchs} matchs, ${s.sansGagnant} sans gagnant, ${s.tournois} tournois sur ${TOURNOIS}`);
  exiger(`${nom} · le classement se tient (cinq matchs chacun, V = D, deux points par victoire)`, !s.classementFaux, `${s.classementFaux} tournoi(s) faux`);
  exiger(`${nom} · les séries suivent le classement : 1-4, 2-3, la finale entre les gagnants`, !s.seriesFausses, `${s.seriesFausses} tournoi(s) faux`);
  exiger(`${nom} · la même graine rejoue le même tournoi`, !s.rejoue, `${s.rejoue} sur 5`);
  informer(`${nom} · prolongations, tirs de barrage`, `${(100 * s.prol / s.matchs).toFixed(1)} % des matchs en prolongation, ${(100 * s.tb / s.matchs).toFixed(1)} % aux tirs de barrage`);
}
const butsE = S['Éclair'].buts / S['Éclair'].matchs / 2, butsC = S.Complet.buts / S.Complet.matchs / 2;
informer('buts par équipe et par match', `Éclair ${butsE.toFixed(2)} · Complet ${butsC.toFixed(2)}`);
// Une période, c'est un tiers des tours : la cible des buts de trois périodes (2,6 à 4,2, check_table) ramenée à une.
borne('Éclair · buts par équipe et par match (le tiers de 2,6 à 4,2)', butsE, 2.6 / 3, 4.2 / 3);
process.exit(verdict('Le tournoi, en Éclair et en Complet') ? 0 : 1);
