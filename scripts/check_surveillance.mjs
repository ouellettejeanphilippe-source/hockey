/*
 * LA VEDETTE SURVEILLÉE (V35, docs/refonte-v35-maths-a.md ; le paradoxe de Braess). JP, 14 déc. 2026 : *une équipe variée et
 * complète* ; 16 déc., sur carte : *30 % des buts sur dix matchs*. `SURVEILLE`, `surveilleDe` (js/sim.js). Dans des ligues
 * du Rogue de 32 clubs, la même ligue rejouée avec et sans l'effet, l'état de chacun relu sur ses feuilles d'avant :
 *   1. le 82-0 n'en a pas : aucun joueur ne porte la marque ;
 *   2. la même graine rejoue la même saison ;
 *   3. un joueur surveillé marque moins qu'à état égal sans l'effet ;
 *   4. c'est rare : une petite part des soirs, jamais deux surveillés dans un club le même soir ;
 *   5. la règle étale : moins de dizaines de matchs où un seul joueur fait 30 % des buts ;
 *   6. le total de buts d'un club bouge peu.
 *
 *   node scripts/check_surveillance.mjs          # trois minutes, dix-huit saisons
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exiger, borne, informer, verdict } from './verdict.mjs';
import { equipeReelle } from './lib/vestiaires.mjs';
import { autoRoster, registerHiddenRatings, createTeam, creerLigue, jouerJusqua, surveilleDe, SURVEILLE } from '../js/sim.js';
import '../js/greffes.js';

const DIR = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'data', 'seasons');
const SAISONS = fs.readdirSync(DIR).filter(f => f.endsWith('.json')).sort(), LUS = new Map();
const shard = f => { if (!LUS.has(f)) LUS.set(f, JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'))); return LUS.get(f); };
function ligue(seed, n = 32) {
  let x = seed; const rnd = () => (x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const out = [], vus = new Set();
  while (out.length < n) {
    const sh = shard(SAISONS[Math.floor(rnd() * SAISONS.length)]), tags = [...new Set(sh.players.map(p => p.t))], tag = tags[Math.floor(rnd() * tags.length)];
    if (vus.has(`${sh.season}|${tag}`)) continue;
    let un; try { un = equipeReelle(sh.season, tag); } catch { continue; }
    if (un[0].length < 12 || un[1].length < 6 || un[2].length < 2) continue;
    vus.add(`${sh.season}|${tag}`);
    const p = un.flat().map(y => ({ ...y })); p.forEach(registerHiddenRatings);
    // un club du Rogue, bâti comme le Rogue le bâtit (`batir`, js/run.js) : sans la règle des matchs au club (JP, 20 déc. 2026 : « Non, pas dans le Rogue »)
    const t = createTeam(`${tag} ${sh.season}`, tag, autoRoster(p, new Set(), { parClub: false }), { season: sh.season }); t.sansParClub = true; out.push(t);
  }
  return out;
}
/* Une saison ; chaque soir de chaque club, qui serait surveillé (relu sur les feuilles d'avant) et ce qu'il marque ce soir-là. */
function saison(seed, courbe, effet = true) {
  const garde = SURVEILLE.finition;
  if (!effet) SURVEILLE.finition = 1;
  const teams = ligue(seed), L = creerLigue(teams, 82, { graine: `surveille:${seed}`, courbe });
  jouerJusqua(L, Infinity);
  SURVEILLE.finition = garde;
  const recents = new Map(), vus = [];
  let soirs = 0, buts = 0;
  for (const jour of L.calendrier) for (const m of jour) for (const cote of ['A', 'B']) {
    const A = m.feuille.alignes[cote], Lx = A.map(p => ({ p: p.p, _recents: recents.get(p) || [], vrai: p }));
    const vu = surveilleDe(Lx), compte = p => m.feuille.buts.filter(b => b.cote === cote && b.marqueur === p).length;
    soirs++;
    if (vu) vus.push(compte(vu.p.vrai));
    for (const p of A) { const r = recents.get(p) || [], n = compte(p); r.push(n); if (r.length > SURVEILLE.matchs) r.shift(); recents.set(p, r); buts += n; }
  }
  const marques = teams.reduce((a, t) => a + Object.values(t.roster).filter(p => p && p._surveille).length, 0);
  return { vus, soirs, buts, marques, fiche: teams.map(t => `${t.W}-${t.L}-${t.OTL}`).join(' '), parClub: teams.map(t => Object.values(t.roster).filter(p => p && p._surveille).length) };
}
const SEEDS = [11, 23, 37, 41, 53, 67, 71, 83, 97, 51, 52, 60, 54, 55, 56, 57, 58, 59], moy = l => l.reduce((a, x) => a + x, 0) / Math.max(1, l.length), d = x => x.toFixed(3).replace('.', ',');
const avec = SEEDS.map(s => saison(s, true)), sans = SEEDS.map(s => saison(s, true, false)), classique = saison(SEEDS[0], false), encore = saison(SEEDS[0], true);
exiger('le 82-0 n\'a pas de vedette surveillée : aucun joueur ne porte la marque', classique.marques === 0, `${classique.marques}`);
exiger('la même graine rejoue la même saison', encore.fiche === avec[0].fiche && encore.buts === avec[0].buts, `${encore.buts} buts`);
const bA = moy(avec.flatMap(x => x.vus)), bS = moy(sans.flatMap(x => x.vus)), nA = avec.reduce((a, x) => a + x.vus.length, 0), nS = sans.reduce((a, x) => a + x.vus.length, 0), soirs = avec.reduce((a, x) => a + x.soirs, 0);
informer('surveillé : buts par soir', `avec l'effet ${d(bA)} (${nA} soirs) · sans ${d(bS)} (${nS} soirs)`);
borne('surveillé, il marque moins qu\'à état égal sans l\'effet (rapport)', bA / bS, 0.7, 0.97);
borne('soirs où un club a un joueur surveillé : rare', nA / soirs, 0.01, 0.12);
exiger('jamais deux surveillés dans un club', avec.every(x => x.parClub.every(n => n <= 1)), `au plus ${Math.max(...avec.flatMap(x => x.parClub))}`);
exiger('la règle étale : moins de soirs au-dessus de 30 % qu\'en la coupant', nA < nS, `${nA} contre ${nS}`);
const tA = moy(avec.map(x => x.buts)) / 32, tS = moy(sans.map(x => x.buts)) / 32;
borne('buts par club par saison, ce que la règle retire', tS - tA, -1.5, 3);
informer('buts par saison', `${tA.toFixed(1)} par club avec · ${tS.toFixed(1)} sans`);
verdict('La vedette surveillée : celui par qui tout passe finit moins bien');
