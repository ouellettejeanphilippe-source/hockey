/**
 * LE PAYS ET LA CARRIÈRE DE CHAQUE JOUEUR (V35, mécanique 10 : les données d'un joueur qu'on ne lisait pas) → data/origines.json
 *
 * Les shards gardent la saison d'un joueur, son côté de bâton (`sc`), pas son pays ni sa carrière. L'API publique de la LNH
 * (api-web.nhle.com, la fiche `player/{id}/landing`) les donne : le pays de naissance (code à trois lettres) et les matchs
 * de saison régulière en carrière. Une requête par joueur des shards, six à la fois ; un joueur que l'API ne rend pas
 * s'ignore (le jeu le lit comme inconnu).
 *
 * Sortie : { "8471675": ["CAN", 1352], … }
 *
 *   node scripts/origines.mjs          (quelques minutes ; FILS, 6 ; derrière un mandataire, NODE_USE_ENV_PROXY=1)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exiger, informer, verdict } from './verdict.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DIR = path.join(ROOT, 'data', 'seasons');
const SORTIE = path.join(ROOT, 'data', 'origines.json');
const FILS = Number(process.env.FILS) || 6;

const ids = new Set();
for (const f of fs.readdirSync(DIR).filter(x => x.endsWith('.json'))) for (const p of JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).players) if (p.id != null) ids.add(p.id);
const avant = fs.existsSync(SORTIE) ? JSON.parse(fs.readFileSync(SORTIE, 'utf8')) : {};
// Un joueur déjà lu se garde (REFAIRE=1 relit tout) : une reprise ne demande que ceux qui manquent.
const out = process.env.REFAIRE ? {} : { ...avant };
const file = [...ids].sort((a, b) => a - b).slice(0, Number(process.env.MAX) || Infinity).filter(id => !out[id]);
let rates = 0;
async function lire(id) {
  for (let essai = 0; essai < 3; essai++) {
    try {
      const r = await fetch(`https://api-web.nhle.com/v1/player/${id}/landing`, { signal: AbortSignal.timeout(15000) });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(String(r.status));
      const x = await r.json(), gp = x.careerTotals && x.careerTotals.regularSeason ? x.careerTotals.regularSeason.gamesPlayed : null;
      return x.birthCountry ? [x.birthCountry, gp ?? 0] : null;
    } catch { await new Promise(ok => setTimeout(ok, 1000 * (essai + 1))); }
  }
  return avant[id] || null;
}
let k = 0;
await Promise.all(Array.from({ length: FILS }, async () => {
  while (k < file.length) {
    const id = file[k++]; const v = await lire(id); if (v) out[id] = v; else rates++;
    if (k % 500 === 0) { process.stderr.write(`${k} / ${file.length}\n`); fs.writeFileSync(SORTIE, JSON.stringify(out)); }
  }
}));
fs.writeFileSync(SORTIE, JSON.stringify(out));
const n = [...ids].filter(id => out[id]).length;
exiger('presque chaque joueur a son pays et sa carrière', n >= ids.size * 0.95, `${n} sur ${ids.size}`);
informer('sans réponse de l\'API', String(rates));
verdict('Le pays et la carrière des joueurs');
