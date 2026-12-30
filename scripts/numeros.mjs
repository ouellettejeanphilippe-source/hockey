/*
 * LE NUMÉRO DE CHAQUE JOUEUR, saison par saison (JP, 25 déc. 2026 : « Oui, tous, avec leur numéro ») → data/numeros.json.
 *   { saison: { CLUB: { id: numéro } } }
 * L'API publique de la LNH, une requête à la fois. Son alignement de saison ne donne à un joueur qu'un numéro pour toute sa carrière (Coffey 74
 * à Edmonton, Bourque 77 dès 1979) : c'est la feuille de match qui dit le vrai. Dans l'ordre :
 *   1. des feuilles de match, `MATCHS` par saison, réparties du premier au dernier ; le numéro le plus porté dans ce club, cette saison ;
 *   2. celui qu'une feuille lui donne au même club, la saison la plus proche ;
 *   3. l'alignement de la saison, si aucun coéquipier ne porte ce numéro d'après une feuille.
 * Un numéro introuvable manque ici, et le dos reste nu : jamais un numéro inventé.
 * Se lance à la main : node scripts/numeros.mjs ; CACHE=<dossier> garde les réponses, pour reprendre sans rien redemander.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

/* Les étiquettes que nos données écrivent autrement que la LNH (comme scripts/fiches.mjs). */
const AUSSI = { CLE: 'CBN' }, NOTRE = { CBN: 'CLE' };
const API = 'https://api-web.nhle.com/v1', racine = new URL('../data/', import.meta.url), PAUSE = 60, MATCHS = 90, { CACHE } = process.env;   // ms ; feuilles par saison
const attendre = ms => new Promise(ok => setTimeout(ok, ms)), bon = n => n >= 1 && n <= 99;
/* Une réponse, réduite par `garder` ; null si la ligue ne l'a pas. */
async function demander(chemin, garder) {
  const cache = CACHE && `${CACHE}/${chemin.replaceAll('/', '_')}.json`;
  if (cache && existsSync(cache)) return JSON.parse(readFileSync(cache));
  for (let i = 0; ; i++) {
    const r = await fetch(`${API}/${chemin}`).catch(() => null);
    if (r && (r.ok || r.status === 404)) { const v = r.ok ? garder(await r.json()) : null; if (cache) writeFileSync(cache, JSON.stringify(v)); await attendre(PAUSE); return v; }
    if (i === 4) throw new Error(`${chemin} : ${r ? r.status : 'sans réponse'}`);
    await attendre(1500 * 2 ** i);
  }
}
const alignement = (club, an) => demander(`roster/${club}/${an}${an + 1}`, d => Object.values(d).flat().map(p => [p.id, p.sweaterNumber]));
const feuille = id => demander(`gamecenter/${id}/boxscore`, d => ['awayTeam', 'homeTeam'].flatMap(c => Object.values(d.playerByGameStats?.[c] || {}).flat().map(p => [d[c].abbrev, p.playerId, p.sweaterNumber])));
const calendrier = (club, an) => demander(`club-schedule-season/${club}/${an}${an + 1}`, d => d.games.filter(g => g.gameType === 2).map(g => g.id));

/* `node scripts/numeros.mjs 2026-27` : ces saisons seulement ; les autres gardent les numéros qu'elles ont. */
const seules = process.argv.slice(2), avant = seules.length ? JSON.parse(readFileSync(new URL('numeros.json', racine))) : {}, refaire = S => !seules.length || seules.includes(S.saison);
const saisons = readdirSync(new URL('seasons/', racine)).sort().map(f => {
  const clubs = {}; for (const p of JSON.parse(readFileSync(new URL(`seasons/${f}`, racine))).players) (clubs[p.t] ||= new Set()).add(Number(p.id));
  return { saison: f.replace('.json', ''), an: Number(f.slice(0, 4)), clubs, vus: {}, listes: {} };
});
for (const S of saisons) {
  if (!refaire(S)) { S.vus = avant[S.saison] || {}; continue; }
  const portes = {}; let dernier = 0;   // portes[club][id][numéro] : combien de feuilles
  for (const club of Object.keys(S.clubs)) S.listes[club] = await alignement(club, S.an) || (AUSSI[club] && await alignement(AUSSI[club], S.an)) || [];
  for (const club of Object.keys(S.clubs).slice(0, 3)) dernier = Math.max(dernier, ...(await calendrier(club, S.an) || []).map(id => id % 10000));
  for (let k = 0; k < MATCHS && dernier; k++) for (const [c, id, n] of await feuille(S.an * 1e6 + 20000 + 1 + Math.round(k * (dernier - 1) / (MATCHS - 1))) || []) {
    const club = S.clubs[c] ? c : NOTRE[c]; if (!S.clubs[club]?.has(id) || !bon(n)) continue;
    const lui = (portes[club] ||= {})[id] ||= {}; lui[n] = (lui[n] || 0) + 1;
  }
  for (const [club, eux] of Object.entries(portes)) S.vus[club] = Object.fromEntries(Object.entries(eux).map(([id, n]) => [id, Number(Object.entries(n).sort((a, b) => b[1] - a[1])[0][0])]));
  console.log(S.saison, dernier, 'matchs,', Object.values(S.vus).reduce((a, v) => a + Object.keys(v).length, 0), 'numéros lus sur', Object.values(S.clubs).reduce((a, v) => a + v.size, 0));
}
const compte = { feuille: 0, voisine: 0, alignement: 0, corriges: 0, manquent: 0 };
const tout = saisons.map(S => [S.saison, !refaire(S) ? S.vus : Object.fromEntries(Object.entries(S.clubs).sort().map(([club, ids]) => {
  const vus = S.vus[club] || {}, pris = new Set(Object.values(vus)), liste = new Map(S.listes[club]), eux = {};
  for (const id of [...ids].sort((a, b) => a - b)) {
    const proche = saisons.filter(T => T.vus[club]?.[id]).sort((a, b) => Math.abs(a.an - S.an) - Math.abs(b.an - S.an))[0]?.vus[club][id], l = liste.get(id);
    const d = vus[id] ? 'feuille' : proche ? 'voisine' : bon(l) && !pris.has(l) ? 'alignement' : 'manquent'; compte[d]++;
    if (d !== 'manquent') eux[id] = vus[id] || proche || l;
    if (vus[id] && bon(l) && l !== vus[id]) compte.corriges++;
  }
  return [club, eux];
}))]);
writeFileSync(new URL('numeros.json', racine), `{\n${tout.map(([s, t]) => `${JSON.stringify(s)}:${JSON.stringify(t)}`).join(',\n')}\n}\n`);
console.log(JSON.stringify(compte));
