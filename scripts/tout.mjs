/*
 * LES VÉRIFICATIONS RAPIDES, D'UN COUP (1.0, jalon 3). Vingt-sept `check_*`
 * étaient écrits et ne tournaient nulle part : une couverture qui ne tourne
 * pas ne couvre rien. Celui-ci lance ceux qui prennent moins de quinze
 * secondes, l'un après l'autre, et sort en échec si un seul échoue. La CI
 * (`verifier.yml`) l'appelle ; en local :
 *
 *   node scripts/tout.mjs                    # la liste rapide
 *   node scripts/tout.mjs check_atelier check_packs  # seulement ceux-là
 *
 * Aucun `npm test`, aucune dépendance : le jeu n'en a pas (règle ferme).
 * Les lents (feuilles, gros matchs, robot, Rogue, calibration) gardent leur
 * étape à eux dans la CI, ou se lancent à la main — voir CLAUDE.md.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
// Mesurés sous quinze secondes chacun (1.0, 29 septembre 2026) : deck 8 s, fils 6 s (V3.2), événements 4 s (V3.4), identité 2 s, atelier 4 s,
// dépistage 11 s, totaux 5 s, blessures 11 s, impact 11 s, dilemmes 14 s (oct. 2026). check_coquille, check_clarte et check_mort ont leur propre étape dans la CI.
// Trop lents pour cette liste, et lancés à part : check_packs 18 s, check_gardiens 23 s,
// check_jambes 65 s, check_chiffres 55 s, check_graine 116 s (sa propre étape). Les juges qui ne tournent ni ici ni au CI,
// leur temps et leur verdict du 19 déc. 2026 : .claude/rules/tests.md, « Les juges à la main ».
const RAPIDES = ['check_glace', 'check_arena_art', 'check_foule', 'check_arena_props', 'check_camera', 'check_physique', 'check_formation', 'check_cotes100', 'check_effectifs', 'check_fiche', 'check_glace_des', 'check_lecons', 'check_prolongation', 'check_cotes', 'check_incidents', 'check_lisibilite', 'check_lexique', 'check_verite', 'check_emojis', 'check_speciales', 'check_fils', 'check_histoires', 'check_mots', 'check_metiers', 'check_au_mieux', 'check_identite', 'check_atelier', 'check_pronostic', 'check_totaux', 'check_profil', 'check_sauvegardes', 'check_choix', 'check_vie', 'check_blessures', 'check_impact', 'check_causes', 'check_positions', 'check_empreinte', 'check_familles', 'check_gestes', 'check_css', 'check_maj', 'check_couches', 'check_elites', 'check_neuf', 'check_run', 'check_meta', 'check_packs', 'check_synchro', 'check_garde', 'check_reprise', 'check_jeux', 'check_repart',
const RAPIDES = ['check_glace', 'check_arena_art', 'check_foule', 'check_tele', 'check_encadres', 'check_arena_props', 'check_camera', 'check_physique', 'check_formation', 'check_cotes100', 'check_effectifs', 'check_fiche', 'check_glace_des', 'check_prolongation', 'check_cotes', 'check_incidents', 'check_lisibilite', 'check_lexique', 'check_verite', 'check_emojis', 'check_speciales', 'check_fils', 'check_histoires', 'check_mots', 'check_metiers', 'check_au_mieux', 'check_identite', 'check_atelier', 'check_pronostic', 'check_totaux', 'check_profil', 'check_sauvegardes', 'check_choix', 'check_vie', 'check_blessures', 'check_impact', 'check_causes', 'check_positions', 'check_empreinte', 'check_familles', 'check_gestes', 'check_css', 'check_maj', 'check_couches', 'check_elites', 'check_neuf', 'check_run', 'check_meta', 'check_packs', 'check_synchro', 'check_garde', 'check_reprise', 'check_jeux', 'check_repart',
  // Vertes, semées, et qui ne tournaient nulle part (l'audit du 19 déc. 2026) : le brouillard 5 s, la cible 6 s, les séries au match le match 15 s,
  // la banque 10 s (rouge depuis la V25 A1 sans que personne le voie : elle jouait le coach, les pièces et le soin sans les greffes).
  'check_brouillard', 'check_cible', 'check_series_pas', 'check_banque',
  // Une fiche par joueur-saison (22 déc. 2026) : une run du robot, puis les listes de saison et leurs cotes relues, une minute.
  'check_saison_unique',
  // La sauvegarde au sifflet de Sur glace (19 déc. 2026), sept secondes.
  'check_glace_sauvegarde',
  // Le dessin lisse de Sur glace (22 déc. 2026, un essai) : chaque geste a son image, le contact à l'instant du tir, Pixels d'office.
  'check_glace_lisse',
  // Les arrêts jouables (V36, tranche 3, docs/refonte-v36-banque-de-cartes.md partie 11), une minute.
  'mesure_main',
  // Le bâton qui feinte le gardien (20 déc. 2026), l'échappée à l'humain simulé, six secondes.
  'mesure_maniement',
  // Les accords que la revue du 82-0 a relevés (21 déc. 2026), une seconde.
  'check_accords',
  // La revue jouée du Rogue à cartes (21 déc. 2026) : ses bogues qui se jugent sans navigateur, cinq secondes.
  'check_revue_jouee',
  // Aucun texte réencodé de travers (l'UTF-8 relu en CP850, 22 déc. 2026), une seconde.
  'check_encodage',
  // La version d'une PR dépasse celle de main (21 déc. 2026).
  'check_version_pr',
  // Le 82-0 : seule la première saison compte (21 déc. 2026).
  'check_palmares',
  // Dire vrai et dire plus (21 déc. 2026) : le cran, ta fiche aux cartes, le bouton des premiers matchs, le carton de fin ; la chance de but au dos d'une carte (deux minutes).
  'check_dire_plus', 'check_chance_dite'];

const liste = process.argv.slice(2).length ? process.argv.slice(2) : RAPIDES;
let echecs = 0;
for (const nom of liste) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [path.join(ICI, `${nom.replace(/\.mjs$/, '')}.mjs`)], { encoding: 'utf8', env: process.env });
  const sortie = `${r.stdout || ''}${r.stderr || ''}`;
  const dernier = sortie.split('\n').map(l => l.trim()).filter(Boolean).filter(l => /vérification|rejoue|✗|Error/.test(l)).pop() || '';
  const ok = r.status === 0;
  if (!ok) echecs++;
  console.log(`${ok ? '✓' : '✗'} ${nom.padEnd(18)} ${String(((Date.now() - t0) / 1000).toFixed(1)).padStart(5)} s  ${dernier}`);
  if (!ok) console.log(sortie.split('\n').filter(l => /✗|Error|at /.test(l)).slice(0, 8).map(l => `    ${l}`).join('\n'));
}
console.log(echecs ? `\n${echecs} script(s) en échec.` : `\n${liste.length} scripts, tous verts.`);
process.exitCode = echecs ? 1 : 0;

