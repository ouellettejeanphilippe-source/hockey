/*
 * LE NUMÉRO DE VERSION SE POSE À LA FUSION (JP, 25 déc. 2026, sur carte : « Oui, à la fusion »). Chaque PR choisissait son
 * numéro ; dès qu'une autre passait avant, elle tombait en conflit et refaisait tous ses tests. Une PR ne touche plus au
 * numéro (`check_version_pr`) : une fois fusionnée, le travail `fusionner` (verifier.yml) lance ce script dans main, qui
 * monte le chiffre du milieu dans sw.js et js/version.js ensemble, et pousse le commit.
 *
 *   node scripts/poser_version.mjs        monte la version des deux fichiers, et l'imprime (« 4.395.0 »)
 */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { versionDe } from '../js/mise-a-jour.js';

/* La version d'après : le chiffre du milieu, plus un. */
export function versionSuivante(v) {
  const [majeure, milieu] = v.split('.').map(Number);
  return `${majeure}.${milieu + 1}.0`;
}

/* Les deux fichiers avec la version d'après, rien d'autre de changé. Une erreur plutôt qu'un fichier à moitié posé. */
export function poserLaVersion(sw, js) {
  const avant = versionDe(sw);
  if (!avant) throw new Error('la version ne se lit pas dans sw.js (const VERSION = \'cap82-X.Y.Z\')');
  const version = versionSuivante(avant);
  const pose = { sw: sw.replace(/(const VERSION = 'cap82-)[^']+/, `$1${version}`), js: js.replace(/(export const VERSION = ')[^']+/, `$1${version}`) };
  if (versionDe(pose.sw) !== version || !pose.js.includes(`export const VERSION = '${version}';`)) throw new Error(`la version ${version} ne s'est pas posée dans les deux fichiers`);
  return { version, ...pose };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const SW = new URL('../sw.js', import.meta.url), JS = new URL('../js/version.js', import.meta.url);
  const pose = poserLaVersion(fs.readFileSync(SW, 'utf8'), fs.readFileSync(JS, 'utf8'));
  fs.writeFileSync(SW, pose.sw);
  fs.writeFileSync(JS, pose.js);
  console.log(pose.version);
}
