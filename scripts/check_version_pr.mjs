/*
 * LA VERSION D'UNE PR DÉPASSE CELLE DE MAIN (21 déc. 2026, une faille trouvée par l'intégrateur). Le CI fusionne seul une PR
 * verte (`fusionner`, verifier.yml) ; une PR au numéro périmé (la même version que main, ou plus vieille) partait quand
 * même, et les téléphones, qui comparent le sw.js du serveur au leur (js/mise-a-jour.js `versionNeuve`), ne voyaient
 * jamais la mise à jour. Au CI, sur une PR seulement (pas sur une poussée dans main, ni sur l'Action des données du
 * lundi, qui pousse dans main) : la version de sw.js ici est STRICTEMENT plus haute que celle de la branche visée.
 *
 *   node scripts/check_version_pr.mjs origin/main    au CI (verifier.yml, travail `terrain`), sur une PR
 *   node scripts/check_version_pr.mjs                la règle seule, sans git (dans tout.mjs)
 */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { exiger, verdict } from './verdict.mjs';
import { versionDe, plusRecente } from '../js/mise-a-jour.js';

/* Le verdict d'une PR : `null` si elle passe, sinon ce qu'il faut faire. */
export function jugerLaVersion(pr, base) {
  if (!pr) return 'La version de la PR ne se lit pas dans sw.js (const VERSION = \'cap82-X.Y.Z\').';
  if (!base) return null;   // une branche visée sans sw.js lisible : rien à comparer
  if (plusRecente(pr, base)) return null;
  return `La version de la PR (${pr}) n'est pas plus haute que celle de la branche visée (${base}) : les téléphones ne verraient pas la mise à jour. `
    + 'Monte-la au moment de pousser : le plus haut chiffre du milieu entre main et les PR ouvertes, plus un, dans sw.js et js/version.js ensemble (CLAUDE.md, « Avant de pousser »), puis `node scripts/check_maj.mjs`.';
}

const ref = process.argv[2];
if (ref) {
  const ici = versionDe(fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8'));
  let la = null;
  try { la = versionDe(execFileSync('git', ['show', `${ref}:sw.js`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch { /* la référence n'existe pas */ }
  exiger(`la branche visée (${ref}) se lit`, !!la, la || 'introuvable : le CI doit la chercher (fetch-depth: 0)');
  const faute = jugerLaVersion(ici, la);
  exiger(`la version de la PR dépasse celle de ${ref}`, !faute, faute || `${ici} > ${la}`);
} else {
  exiger('une version plus haute passe (4.257.0 sur 4.256.0, 4.10.0 sur 4.9.3)', !jugerLaVersion('4.257.0', '4.256.0') && !jugerLaVersion('4.10.0', '4.9.3'));
  exiger('la même version ne passe pas, et le message dit quoi faire', /n'est pas plus haute.*Monte-la/.test(jugerLaVersion('4.256.0', '4.256.0') || ''));
  exiger('une plus vieille ne passe pas (4.255.0 sur 4.256.0, 4.9.0 sur 4.10.0)', !!jugerLaVersion('4.255.0', '4.256.0') && !!jugerLaVersion('4.9.0', '4.10.0'));
  exiger('une version illisible ne passe pas', !!jugerLaVersion(null, '4.256.0'));
}
verdict('La version d\'une PR dépasse celle de main');
