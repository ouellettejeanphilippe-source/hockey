/*
 * UNE FICHE PAR JOUEUR-SAISON (22 déc. 2026). Un joueur qui entre dans l'effectif d'une run est une copie (js/run.js
 * `copie`) ; elle entrait aussi dans la liste de sa saison (js/sim.js `joueursDeLaSaison`), que les cotes sur 20, les
 * niveaux, les étoiles et le % d'arrêts de la ligue prennent pour population (js/niveaux.js `saisonDe`). Le joueur signé
 * comptait deux fois dans sa saison, les rangs de tous ses voisins bougeaient, et ces listes, gardées le temps de la page,
 * grossissaient d'une run à l'autre : une deuxième run dans la même page ne se jouait plus comme une run neuve (la graine
 * 34 du malin : 112 points après les graines 0 à 33, 90 seule, sur la branche de #678).
 *
 * Une run de la bêta jouée par le robot « malin », puis :
 *   1. chaque liste de saison n'a qu'une fiche par joueur-saison, celle du shard ;
 *   2. les cotes sur 20 (l'hexagone et la cote) et le niveau des joueurs de chaque saison touchée n'ont pas bougé ;
 *   3. un joueur signé (une copie) a la cote, le niveau et l'hexagone de sa fiche.
 *
 *   node scripts/check_saison_unique.mjs     (GRAINE=3)
 */
import { jouerLaRun, DONNEES } from './lib/run_robot.mjs';
import { joueursDeLaSaison, getPlayerKey } from '../js/sim.js';
import { axes20, cote20, niveauDe } from '../js/niveaux.js';
import { exiger, informer, verdict } from './verdict.mjs';

const GRAINE = Number(process.env.GRAINE || 3);
const lire = p => JSON.stringify([axes20(p), cote20(p), niveauDe(p, joueursDeLaSaison(p.s))]);

// Avant la run : les saisons chargées, et ce que chaque joueur y vaut.
for (const s of DONNEES.saisons) DONNEES.shard(s);
const avant = new Map();
for (const s of DONNEES.saisons) for (const p of joueursDeLaSaison(s) || []) avant.set(p, lire(p));

let signes = [];
const r = await jouerLaRun('malin', GRAINE, { beta: true, espion: (m, S) => { if (m === 'match') signes = Object.values(S.roster).filter(Boolean); } });
informer('La run', `graine ${GRAINE} du malin : ${r.pts} points, ${signes.length} joueurs à ton effectif au dernier match`);

const doubles = [];
for (const s of DONNEES.saisons) {
  const vus = new Map();
  for (const p of joueursDeLaSaison(s) || []) { const k = getPlayerKey(p); vus.set(k, (vus.get(k) || 0) + 1); }
  for (const [k, n] of vus) if (n > 1) doubles.push(`${k} ×${n}`);
}
exiger(`Une fiche par joueur-saison dans la liste de sa saison, après une run (${doubles.length} en double)`, !doubles.length, doubles.slice(0, 5).join(', '));

const bouges = [];
for (const [p, v] of avant) { const w = lire(p); if (w !== v) bouges.push(`${getPlayerKey(p)} ${v} → ${w}`); }
exiger(`Les cotes et les niveaux des ${avant.size} joueurs des saisons n'ont pas bougé après la run (${bouges.length} ont bougé)`, !bouges.length, bouges.slice(0, 3).join(' ; '));

const tous = new Map(); for (const s of DONNEES.saisons) for (const p of joueursDeLaSaison(s) || []) if (!tous.has(getPlayerKey(p))) tous.set(getPlayerKey(p), p);   // la fiche : la première, celle du shard
const copies = signes.filter(p => tous.get(getPlayerKey(p)) && tous.get(getPlayerKey(p)) !== p);
const faux = copies.filter(p => lire(p) !== lire(tous.get(getPlayerKey(p))));
exiger(`Un joueur signé (${copies.length} copies) a la cote, le niveau et l'hexagone de sa fiche`, copies.length > 0 && !faux.length, faux.slice(0, 3).map(p => `${getPlayerKey(p)} ${lire(p)} ≠ ${lire(tous.get(getPlayerKey(p)))}`).join(' ; '));

verdict();
