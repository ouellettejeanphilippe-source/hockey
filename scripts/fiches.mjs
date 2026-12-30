/*
 * LA VRAIE FICHE DE CHAQUE CLUB, saison par saison (JP, 25 déc. 2026 : *comparer fiches des équipes cette année là*) → data/fiches.json.
 *   { saison: { TAG: [victoires, défaites, nulles, défaites en prolongation, points, buts pour, buts contre, rang dans la ligue] } }
 * Le classement du dernier jour de la saison (de la veille, pour celle qui se joue encore), dans l'API publique de la LNH. Se lance à la main : node scripts/fiches.mjs
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

/* Les étiquettes que nos données écrivent autrement que la LNH. */
const AUSSI = { CLE: 'CBN' };
const API = 'https://api-web.nhle.com/v1', racine = new URL('../data/', import.meta.url);
async function lire(url) {
  for (let i = 0; ; i++) {
    const r = await fetch(url).catch(() => null);
    if (r && r.ok) return r.json();
    if (i === 4) throw new Error(`${url} : ${r ? r.status : 'sans réponse'}`);
    await new Promise(ok => setTimeout(ok, 1500 * 2 ** i));
  }
}
const HIER = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
const fins = Object.fromEntries((await lire(`${API}/standings-season`)).seasons.map(s => [String(s.id), s.standingsEnd < HIER ? s.standingsEnd : HIER]));
const fiches = {}, manque = [];
for (const f of readdirSync(new URL('seasons/', racine)).sort()) {
  const saison = f.replace('.json', ''), an = Number(saison.slice(0, 4)), fin = fins[`${an}${an + 1}`];
  if (!fin) { manque.push(saison); continue; }
  const rangs = (await lire(`${API}/standings/${fin}`)).standings, S = JSON.parse(readFileSync(new URL(`seasons/${f}`, racine)));
  const ici = Object.fromEntries(rangs.map(s => [s.teamAbbrev.default, [s.wins, s.losses, s.ties ?? 0, s.otLosses ?? 0, s.points, s.goalFor, s.goalAgainst, s.leagueSequence]]));
  for (const t of new Set(S.players.map(p => p.t))) if (!ici[t] && ici[AUSSI[t]]) { ici[t] = ici[AUSSI[t]]; delete ici[AUSSI[t]]; } else if (!ici[t]) manque.push(`${saison} ${t}`);
  fiches[saison] = ici;
}
writeFileSync(new URL('fiches.json', racine), `{\n${Object.entries(fiches).map(([s, t]) => `${JSON.stringify(s)}:${JSON.stringify(t)}`).join(',\n')}\n}\n`);
console.log(`${Object.keys(fiches).length} saisons ; sans fiche : ${manque.join(', ') || 'aucune'}`);
