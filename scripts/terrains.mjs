/*
 * CE QUE LA PR TOUCHE, donc les groupes de juges à lancer (scripts/lib/terrains.mjs ; JP, 24 déc. 2026).
 *
 *   node scripts/terrains.mjs origin/main    ce que la branche touche par rapport à main
 *   node scripts/terrains.mjs                tout (la nuit, ou à la main)
 *
 * Au CI (verifier.yml, travail `terrain`), chaque groupe s'écrit dans GITHUB_OUTPUT : `glace-ecran=true`.
 */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { GROUPES } from './lib/groupes.mjs';
import { RACINE, LES_GROUPES, terrainsDuFichier, groupesPour, groupesChanges } from './lib/terrains.mjs';

const ref = process.argv[2];
const git = (...a) => execFileSync('git', a, { cwd: RACINE, encoding: 'utf8', maxBuffer: 1 << 28 });
const terrains = new Set(), enPlus = new Set();
/* La liste des juges de la branche visée ; `null` si elle n'y est pas encore (alors tout). */
async function lesGroupesDe(ref) {
  try { return (await import(`data:text/javascript,${encodeURIComponent(git('show', `${ref}:${LES_GROUPES}`))}`)).GROUPES; } catch { return null; }
}
if (!ref) terrains.add('tout');
else {
  /* Dans sw.js et js/version.js : le numéro, un commentaire entier ou un fichier de la liste, rien d'autre. */
  const memeCode = f => git('diff', '-U0', `${ref}...HEAD`, '--', f).split('\n').filter(l => /^[+-](?![+-]{2} )/.test(l))
    .every(l => /^[+-]\s*((export )?const VERSION = '[^']*';\s*(\/\/.*)?|\/\/.*|('[^']+',\s*)+(\/\/.*)?)?$/.test(l));
  for (const f of git('diff', '--name-only', '--no-renames', `${ref}...HEAD`).split('\n').filter(Boolean)) {
    const avant = f === LES_GROUPES ? await lesGroupesDe(ref) : null;
    if (avant) { for (const g of groupesChanges(avant)) enPlus.add(g); console.log(`${[...enPlus].join('+').padEnd(12)} ${f} (les groupes changés)`); continue; }
    const T = terrainsDuFichier(f, memeCode);
    console.log(`${[...T].join('+').padEnd(12)} ${f}`);
    for (const t of T) terrains.add(t);
  }
}
const groupes = [...new Set([...groupesPour(terrains), ...enPlus])];
console.log(`\nÀ juger : ${groupes.join(', ')}`);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, Object.keys(GROUPES).map(g => `${g}=${groupes.includes(g)}\n`).join(''));
