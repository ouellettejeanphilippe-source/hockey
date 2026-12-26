/*
 * LA MAIN DE LA MITAINE (JP, 26 déc. 2026 : *avoir deux côtés de gardiens selon*) → data/mitaines.js : les gardiens du jeu qui attrapent de la droite,
 * par leur numéro de la LNH. Presque tous attrapent de la gauche : seuls les autres s'écrivent. La fiche de chaque gardien, dans l'API publique de la LNH.
 * Se lance à la main, deux minutes : node scripts/mitaines.mjs
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const API = 'https://api-web.nhle.com/v1/player', racine = new URL('../data/', import.meta.url), FILS = 4;
async function lire(url) {
  for (let i = 0; ; i++) {
    const r = await fetch(url).catch(() => null);
    if (r && r.ok) return r.json();
    if (r && r.status === 404) return {};
    if (i === 4) throw new Error(`${url} : ${r ? r.status : 'sans réponse'}`);
    await new Promise(ok => setTimeout(ok, 1500 * 2 ** i));
  }
}
const gardiens = new Map();
for (const f of readdirSync(new URL('seasons/', racine))) for (const p of JSON.parse(readFileSync(new URL(`seasons/${f}`, racine))).players) if (p.p === 'G') gardiens.set(p.id, p.n);
const file = [...gardiens].sort((a, b) => a[0] - b[0]), droite = [], inconnus = [];
await Promise.all(Array.from({ length: FILS }, async () => {
  for (let g; (g = file.shift());) {
    const main = (await lire(`${API}/${g[0]}/landing`)).shootsCatches;
    if (main === 'R') droite.push(g); else if (!main) inconnus.push(g);
  }
}));
writeFileSync(new URL('mitaines.js', racine), `/* Les gardiens qui attrapent de la droite, d'après la LNH. Fait par scripts/mitaines.mjs. */
export const ATTRAPE_DE_LA_DROITE = new Set([
${droite.sort((a, b) => a[0] - b[0]).map(([id, n]) => `  ${id}, // ${n}`).join('\n')}
]);
`);
console.log(`${gardiens.size} gardiens, ${droite.length} attrapent de la droite ; main inconnue (comptés à gauche) : ${inconnus.length}${inconnus.length ? ` (${inconnus.slice(0, 12).map(x => x[1]).join(', ')})` : ''}`);
