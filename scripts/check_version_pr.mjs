/*
 * UNE PR NE TOUCHE PAS AU NUMÉRO DE VERSION, IL SE POSE À LA FUSION (JP, 25 déc. 2026 ; scripts/poser_version.mjs). Avant (21
 * déc. 2026), une PR devait dépasser main : deux PR ouvertes se disputaient le numéro, et la deuxième refaisait ses tests. La
 * garantie reste la même : chaque fusion monte la version, donc les téléphones, qui comparent le sw.js du serveur au leur
 * (js/mise-a-jour.js `versionNeuve`), voient chaque mise à jour.
 *
 *   node scripts/check_version_pr.mjs origin/main    au CI (verifier.yml, travail `terrain`), sur une PR
 *   node scripts/check_version_pr.mjs                la règle seule, sans git (dans tout.mjs)
 */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { exiger, verdict } from './verdict.mjs';
import { versionDe, plusRecente } from '../js/mise-a-jour.js';
import { versionSuivante, poserLaVersion } from './poser_version.mjs';

const lire = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const ref = process.argv[2];
if (ref) {
  const git = (...a) => execFileSync('git', a, { cwd: new URL('..', import.meta.url), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 });
  // le point de départ de la branche, pas le bout de main : main a pu avancer d'un numéro pendant ce temps-là
  let depart = null;
  try { depart = git('merge-base', 'HEAD', ref).trim(); } catch { /* la référence n'existe pas */ }
  exiger(`la branche visée (${ref}) se lit`, !!depart, depart || 'introuvable : le CI doit la chercher (fetch-depth: 0)');
  if (depart) for (const [f, numero] of [['sw.js', versionDe], ['js/version.js', s => (s.match(/export const VERSION = '([^']+)'/) || [])[1]]]) {
    const avant = numero(git('show', `${depart}:${f}`)), ici = numero(lire(f));
    exiger(`la PR ne touche pas au numéro de ${f}`, !!ici && ici === avant, ici === avant ? ici : `${avant} → ${ici} : remets ${avant}, le numéro se pose tout seul à la fusion (scripts/poser_version.mjs)`);
  }
} else {
  exiger('le chiffre du milieu monte de un, le dernier repart à zéro', versionSuivante('4.394.0') === '4.395.0' && versionSuivante('4.9.3') === '4.10.0');
  const sw = lire('sw.js'), js = lire('js/version.js'), avant = versionDe(sw), pose = poserLaVersion(sw, js);
  exiger('la version posée dépasse celle d\'avant : les téléphones la voient', plusRecente(pose.version, avant), `${avant} → ${pose.version}`);
  exiger('… dans les deux fichiers, et rien d\'autre ne bouge', [[sw, pose.sw], [js, pose.js]].every(([a, b]) => a !== b && a.replace(avant, pose.version) === b));
  const refuse = (...a) => { try { poserLaVersion(...a); return false; } catch { return true; } };
  exiger('un fichier illisible arrête tout, rien n\'est posé à moitié', refuse('rien', js) && refuse(sw, 'rien'));
  const bloc = lire('.github/workflows/verifier.yml').replace(/\r\n/g, '\n').split('\n  fusionner:\n')[1] || '';
  exiger('le travail `fusionner` pose la version après la fusion', bloc.indexOf('gh pr merge') > 0 && bloc.indexOf('node scripts/poser_version.mjs') > bloc.indexOf('gh pr merge'));
}
verdict('Le numéro de version se pose à la fusion');
