/*
 * LANCER DES JUGES, PLUSIEURS À LA FOIS. Les groupes et leurs juges vivent dans scripts/lib/groupes.mjs ; le CI
 * (`verifier.yml`) lance un groupe par travail, avec cette commande. En local :
 *
 *   node scripts/tout.mjs                            le commun, ce que chaque PR passe (deux à trois minutes)
 *   node scripts/tout.mjs glace                      un groupe
 *   node scripts/tout.mjs check_atelier check_packs  seulement ceux-là
 *   node scripts/tout.mjs glace-ecran 2 http://localhost:8000   la part 2 d'un groupe, dans Chromium
 *
 * `FILS` : combien à la fois (quatre au CI, trois ici) ; un groupe à l'écran se joue toujours un à la fois, ses
 * juges lisent des temps d'image. Aucune dépendance : le jeu n'en a pas (règle ferme).
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { GROUPES } from './lib/groupes.mjs';
import { RACINE, jugesDe, lireJuge } from './lib/terrains.mjs';

const mots = process.argv.slice(2);
const url = mots.find(m => /^https?:/.test(m)), part = Number(mots.find(m => /^\d+$/.test(m)) || 0);
const noms = mots.filter(m => m !== url && !/^\d+$/.test(m));
const choisis = noms.length ? noms : ['commun'];
const liste = choisis.flatMap(n => (GROUPES[n] ? jugesDe(n, part) : [lireJuge(n.replace(/\.mjs$/, ''))]));
const unParUn = !!url || choisis.some(n => GROUPES[n] && (GROUPES[n].page || GROUPES[n].seul));
const FILS = unParUn ? 1 : Math.max(1, Number(process.env.FILS ?? (process.env.CI ? 4 : 3)));

const jouer = ({ nom, env }) => new Promise(fini => {
  const t0 = Date.now();
  // `FILS` est à nous : un juge qui ouvre ses propres fils garde les siens, sauf si sa ligne le dit.
  const { FILS: _, ...ici } = process.env;
  const p = spawn(process.execPath, [path.join(RACINE, 'scripts', `${nom}.mjs`), ...(url ? [url] : [])], { env: { ...ici, ...env } });
  let sortie = '';
  for (const s of [p.stdout, p.stderr]) { s.setEncoding('utf8'); s.on('data', d => { sortie += d; }); }
  p.on('close', code => {
    const dernier = sortie.split('\n').map(l => l.trim()).filter(l => /vérification|rejoue|✗|Error/.test(l)).pop() || '';
    const dit = [...Object.entries(env).map(([k, v]) => `${k}=${v}`), nom].join(' ');
    console.log(`${code === 0 ? '✓' : '✗'} ${dit.padEnd(24)} ${((Date.now() - t0) / 1000).toFixed(1).padStart(6)} s  ${dernier}`);
    fini({ dit, code, sortie });
  });
});

const t0 = Date.now(), rouges = [];
let i = 0;
await Promise.all(Array.from({ length: Math.min(FILS, liste.length) }, async () => {
  while (i < liste.length) { const r = await jouer(liste[i++]); if (r.code !== 0) rouges.push(r); }
}));
// Un rouge se lit au complet, à la fin, sans fouiller parmi les verts.
for (const r of rouges) console.log(`\n=== ${r.dit} (code ${r.code})\n${r.sortie.trimEnd()}`);
console.log(`\n${rouges.length ? `${rouges.length} en échec sur ${liste.length} : ${rouges.map(r => r.dit).join(', ')}.` : `${liste.length} juges, tous verts.`} (${Math.round((Date.now() - t0) / 1000)} s)`);
process.exitCode = rouges.length ? 1 : 0;
