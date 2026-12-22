/*
 * UNE SEULE RONDELLE À L'ÉCRAN (déc. 2026). Le jeton de la rondelle et le point d'or de son porteur ne doivent jamais
 * être à deux cases différentes : `rondelleVue` (js/plateau.js) les donne tous deux, et le point vaut la case du jeton
 * ou rien. Ce juge rejoue 200 matchs au moteur, IA contre IA, et demande à l'écran, à chaque état hors lecture et à la
 * fin du match, où il dessine la rondelle et où il pose le point.
 *
 *   le point est sur la rondelle      jamais un point sur une autre case que celle du jeton
 *   le point ne disparaît pas         chaque fois que le porteur du moteur est sur la case du jeton, le point y est
 *   la fin du match                   un but qui finit le match laisse la rondelle au fond du filet, sans point
 *
 * Sur main, la règle n'existe pas : le juge lit alors l'écran d'avant tel qu'il est écrit (js/plateau.js, la rondelle à
 * `m.ici`, le point sur `porteur(m)`), et il rougit à la fin d'un match sur cinq. Déterministe, une minute environ.
 *   node scripts/check_rondelle_vue.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { autoRoster, registerHiddenRatings } from '../js/sim.js';
import { exiger, informer, verdict } from './verdict.mjs';
import * as T from '../js/table.js';
import * as P from '../js/plateau.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const N = Number(process.env.MATCHS || 200);
// L'écran d'avant (js/plateau.js jusqu'à 4.304.0) : la rondelle où le trajet l'a laissée, le point sur le porteur du moteur.
const avant = (m, pilote = null) => {
  const p = T.porteur(m), l = T.libre(m);
  return { pos: pilote || m.ici || l || (p ? { r: p.r, c: p.c } : null), tenue: pilote ? (pilote.tenue ? pilote : null) : p };
};
const vue = P.rondelleVue || avant;
informer('la règle lue', P.rondelleVue ? 'rondelleVue (js/plateau.js)' : 'aucune : l\'écran d\'avant, deux sources');

const clubs = [];
for (const f of fs.readdirSync(path.join(ROOT, 'data', 'seasons')).filter(x => x.endsWith('.json')).sort()) {
  const shard = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'seasons', f), 'utf8'));
  const par = {};
  for (const p of shard.players) (par[p.t] = par[p.t] || []).push(p);
  for (const [t, ps] of Object.entries(par)) {
    if (ps.length < 20) continue;
    const pool = ps.map(p => ({ ...p })); pool.forEach(registerHiddenRatings);
    const roster = autoRoster(pool);
    if (Object.keys(roster).length >= 20) clubs.push({ nom: `${t} ${shard.season}`, tag: t, roster });
  }
}
const eq = (c, cote) => T.equipeDeTable(c.nom, c.tag, c.roster, cote);

const S = { etats: 0, ailleurs: 0, perdu: 0, fins: 0, finsSansPorteurSurLaRondelle: 0, finsAilleurs: 0, ex: null };
const meme = (a, b) => a && b && a.r === b.r && a.c === b.c;
const juger = (m, fin) => {
  const { pos, tenue } = vue(m);
  const p = T.porteur(m);
  S.etats++;
  if (tenue && !meme(tenue, pos)) {
    S.ailleurs++; if (fin) S.finsAilleurs++;
    if (!S.ex) S.ex = `${m.A.nom} – ${m.B.nom} : rondelle dessinée en ${pos.r},${pos.c}, point en ${tenue.r},${tenue.c} (${(m.fil[0] || {}).texte || ''})`;
  }
  if (p && meme(p, pos) && !tenue) S.perdu++;
  if (fin) { S.fins++; if (p && !meme(p, pos)) S.finsSansPorteurSurLaRondelle++; }
};
for (let i = 0; i < N; i++) {
  const a = clubs[(i * 53) % clubs.length], b = clubs[(i * 149 + 7) % clubs.length];
  const m = T.nouveauMatch(eq(a, 'A'), eq(b, 'B'), `rondelle-vue-${i}`);
  let garde = 0;
  while (!m.fini && garde++ < 8000) { T.iaTour(m); if (!m.fini) juger(m, false); }
  juger(m, true);
}
informer('les états jugés', `${S.etats} (${N} matchs)`);
informer('fins de match où le porteur du moteur n\'est pas sur la rondelle', `${S.finsSansPorteurSurLaRondelle} sur ${S.fins} (le but qui finit le match : la rondelle au fond du filet)`);
exiger('le point n\'est jamais ailleurs que sur la rondelle dessinée', S.ailleurs === 0, `${S.ailleurs} état(s), dont ${S.finsAilleurs} en fin de match${S.ex ? ` ; le premier : ${S.ex}` : ''}`);
exiger('le point est là chaque fois que le porteur est sur la case de la rondelle', S.perdu === 0, `${S.perdu} état(s) sans point`);
exiger('le juge a vu des fins de match où les deux sources se contredisent', S.finsSansPorteurSurLaRondelle > 0, `${S.finsSansPorteurSurLaRondelle}`);
verdict('Une seule rondelle à l\'écran');
