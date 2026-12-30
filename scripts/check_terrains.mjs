/*
 * LE TRI PAR MODE NE LAISSE RIEN PASSER (scripts/lib/terrains.mjs ; JP, 24 déc. 2026). Une seconde.
 *
 *   les fichiers   Sur glace, Sur table, le Rogue, l'écran, les docs ; le moteur, un inconnu ou un effacé : tout ;
 *   les juges      un juge qui lit un module d'un mode tourne quand ce mode change (ses `import`, jusqu'au bout) ;
 *   les groupes    chaque juge existe et n'est lancé qu'une fois ; verifier.yml a un travail par groupe, chacun sur toutes ses
 *                  parts, et son verdict les lit tous.
 *
 *   node scripts/check_terrains.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { GROUPES } from './lib/groupes.mjs';
import { MODULES, RACINE, importsDe, jugesDe, terrainsDuFichier, terrainsDuModule, groupesPour, groupesChanges } from './lib/terrains.mjs';
import { exiger, informer, verdict } from './verdict.mjs';

const dit = (f, meme) => [...terrainsDuFichier(f, () => meme)].sort().join('+');
const attendre = (quoi, cas) => {
  const fautes = Object.entries(cas).filter(([f, t]) => dit(f, true) !== t).map(([f, t]) => `${f} : ${dit(f, true)}, attendu ${t}`);
  exiger(quoi, !fautes.length, fautes.join(' ; ') || `${Object.keys(cas).length} fichiers`);
};
attendre('Sur glace seule', { 'js/sur-glace.js': 'glace', 'js/physique.js': 'glace', 'js/glace-ia.js': 'glace', 'js/sons-glace.js': 'glace', 'data/glace-lisse.bin': 'glace', 'sons/coups.mp3': 'glace', 'scripts/check_physique.mjs': 'glace', 'scripts/essai_glace_nom.mjs': 'glace' });
// js/table.js et js/formation.js : la cote d'un club les lit, et Simulé et À cartes la montrent depuis le 30 déc. 2026 ; y toucher lance tout.
attendre('Sur table, et ce que la cote d\'un club en lit', { 'js/plateau.js': 'table', 'js/tournoi.js': 'table', 'js/table.js': 'tout', 'js/formation.js': 'tout' });
attendre('le Rogue', { 'js/run.js': 'rogue', 'js/run-scenes.js': 'rogue', 'js/packs.js': 'rogue', 'scripts/check_scene.mjs': 'rogue' });
attendre('l\'écran', { 'style.css': 'ecran', 'index.html': 'ecran', 'favicon.svg': 'ecran' });
attendre('rien de plus que le commun', { 'docs/decisions.md': 'rien', 'CLAUDE.md': 'rien', 'sw.js': 'rien', 'js/version.js': 'rien', 'scripts/check_mort.mjs': 'rien' });
attendre('tout : le moteur, le partagé, l\'inconnu, l\'effacé, le tri', { 'js/sim.js': 'tout', 'js/util.js': 'tout', 'js/game.js': 'tout', 'js/ratings.js': 'tout', 'js/pieces.js': 'tout', 'data/index.json': 'tout', 'js/un-module-efface.js': 'tout', 'un-inconnu.txt': 'tout', '.github/workflows/verifier.yml': 'tout', 'scripts/verdict.mjs': 'tout', 'scripts/tout.mjs': 'tout' });
exiger('sw.js et js/version.js, plus que leur numéro : tout', dit('sw.js', false) === 'tout' && dit('js/version.js', false) === 'tout');
exiger('« tout » lance chaque groupe ; les docs, le commun seulement', groupesPour(new Set(['tout'])).length === Object.keys(GROUPES).length && groupesPour(new Set(['rien'])).join() === 'commun', groupesPour(new Set(['rien'])).join());

exiger('un juge ajouté à la liste ne relance que son groupe', groupesChanges({ ...GROUPES, glace: { ...GROUPES.glace, juges: 'check_physique' } }).join() === 'glace' && !groupesChanges(GROUPES).length);

/* ---------- les juges ---------- */
function toutLu(f, vus = new Set()) {
  for (const d of importsDe(f, true)) if (!vus.has(d) && fs.existsSync(path.join(RACINE, d))) { vus.add(d); toutLu(d, vus); }
  return vus;
}
const compte = {}, absents = [], aveugles = [];
for (const [g, G] of Object.entries(GROUPES)) for (const { nom, env } of jugesDe(g)) {
  const cle = JSON.stringify([nom, env]), f = `scripts/${nom}.mjs`;
  compte[cle] = (compte[cle] || 0) + 1;
  if (!fs.existsSync(path.join(RACINE, f))) { absents.push(nom); continue; }
  if (G.quand.includes('toujours')) continue;
  for (const m of toutLu(f)) {
    if (!MODULES.includes(m)) continue;
    const T = terrainsDuModule(m);
    // un module d'un seul mode que ce juge lit, et que son groupe ne surveille pas
    if (T.size === 1 && !T.has('tout') && !groupesPour(T).includes(g)) aveugles.push(`${nom} (${g}) lit ${m} (${[...T]})`);
  }
}
exiger('chaque juge a son script', !absents.length, absents.join(', '));
const doubles = Object.entries(compte).filter(([, n]) => n > 1).map(([c]) => c);
exiger('aucun juge lancé deux fois', !doubles.length, doubles.join(', ') || `${Object.keys(compte).length} juges`);
exiger('un juge tourne quand le mode qu\'il lit change', !aveugles.length, aveugles.join(' ; '));

/* ---------- verifier.yml ---------- */
const yml = fs.readFileSync(path.join(RACINE, '.github/workflows/verifier.yml'), 'utf8').replace(/\r\n/g, '\n');
const besoins = (yml.match(/\n {2}verifier:\n {4}needs: \[([^\]]+)\]/) || [, ''])[1].split(',').map(x => x.trim());
const manque = [];
for (const [g, G] of Object.entries(GROUPES)) {
  const bloc = (yml.match(new RegExp(`\\n {2}${g}:\\n([\\s\\S]*?)(?=\\n {2}[a-z-]+:\\n|$)`)) || [, ''])[1];
  if (!bloc.includes(`tout.mjs ${g}`)) manque.push(`${g} : aucun travail ne le lance`);
  if (!G.quand.includes('toujours') && !bloc.includes(`needs.terrain.outputs.${g} == 'true'`)) manque.push(`${g} : pas branché au tri`);
  if (!yml.includes(`${g}: \${{ steps.terrain.outputs.${g} }}`)) manque.push(`${g} : le tri ne le dit pas`);
  if (!besoins.includes(g)) manque.push(`${g} : le verdict ne l'attend pas`);
  if ((G.parts || []).length > 1 && !bloc.includes(`part: [${G.parts.map((_, k) => k + 1).join(', ')}]`)) manque.push(`${g} : ses ${G.parts.length} parts`);
}
exiger('verifier.yml lance chaque groupe, toutes ses parts, et son verdict les attend', !manque.length, manque.join(' ; ') || `${Object.keys(GROUPES).length} groupes`);
const parMode = {};
for (const f of MODULES) { const t = dit(f, true); (parMode[t] ||= []).push(path.basename(f, '.js')); }
for (const [t, l] of Object.entries(parMode)) if (t !== 'tout') informer(t, l.join(', '));
verdict('Le tri par mode');
