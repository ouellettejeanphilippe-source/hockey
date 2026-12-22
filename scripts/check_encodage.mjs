/*
 * AUCUN TEXTE RÉENCODÉ DE TRAVERS (22 déc. 2026). Un fichier UTF-8 relu en CP850 (la page de code de la console
 * PowerShell en français) puis réécrit fait « ├® » d'un « é », « ┬½ » d'un « « », « ÔÇö » d'un « — » : c'est arrivé à
 * sw.js (la ligne de la version et son historique, avec #649), à LIVRAISON.md et à deux mesures de prototypes. Le juge
 * lit chaque fichier texte suivi (js, mjs, md, html, css, json, yml) : aucune séquence de ce genre. Les traits d'arbre de
 * dossiers (« ├── », « ─┐ ») ne sont pas des séquences (scripts/lib/mojibake.mjs). Il empêche aussi qu'une PR ouverte
 * qui porte encore le texte abîmé sur sa branche le ramène à la fusion. La réparation : scripts/repare_encodage.mjs.
 *
 *   node scripts/check_encodage.mjs     (dans tout.mjs)
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { sequences, reparer } from './lib/mojibake.mjs';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Les trois fichiers qui en parlent (leurs exemples et leurs tests sont des séquences, exprès).
const SOI = new Set(['scripts/lib/mojibake.mjs', 'scripts/check_encodage.mjs', 'scripts/repare_encodage.mjs']);
export function fichiersJuges() {
  return execSync('git ls-files', { cwd: RACINE }).toString().split('\n')
    .filter(f => /\.(js|mjs|md|html|css|json|ya?ml)$/.test(f) && !SOI.has(f)).map(f => path.join(RACINE, f)).filter(f => fs.existsSync(f));
}
/* Le texte qu'on juge : dans un Markdown, le code entre accents graves (« `├®` ») est un exemple cité, pas du texte abîmé. */
export const texteJuge = (f, t) => (/\.md$/.test(f) ? t.replace(/`[^`\n]*`/g, m => ' '.repeat(m.length)) : t);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { exiger, verdict } = await import('./verdict.mjs');
  // Le juge mord, et il laisse les arbres tranquilles.
  exiger('le juge reconnaît « ├® », « ├á », « ┬½ », « ┬╗ », « ÔÇö » et les redécode', reparer('caf├® ├á ┬½ ok ┬╗ ÔÇö fin') === 'café à « ok » — fin' && sequences('├®').length === 1);
  exiger('et la même chose relue en CP437 : « ├⌐ » (é), « ΓÇö » (—), « pi├¿ce »', reparer('caf├⌐ ΓÇö pi├¿ce') === 'café — pièce');
  exiger('un arbre de dossiers n\'est pas du texte abîmé', sequences('docs/\n├── a.md\n│   └── b.md\n├─┐\n─┤ ┘│ ┬─┬').length === 0);
  exiger('un exemple cité entre accents graves dans un Markdown n\'est pas une faute ; hors des accents, si', !sequences(texteJuge('a.md', 'on lit `├®` pour é')).length && sequences(texteJuge('a.md', 'caf├®')).length === 1 && sequences(texteJuge('a.js', '`caf├®`')).length === 1);
  const juste = 'Élan « ok » — l’été, ½ œuvre, Ôtez, à 3 × 2 min, ├── a';
  exiger('un texte juste ne bouge pas', reparer(juste) === juste && sequences(juste).length === 0);
  const fautes = [];
  for (const f of fichiersJuges()) {
    const t = texteJuge(f, fs.readFileSync(f, 'utf8'));
    const s = sequences(t);
    if (s.length) fautes.push(`${path.relative(RACINE, f).replace(/\\/g, '/')} : ${s.length} (« ${s[0].lu} » pour « ${s[0].vrai} », ligne ${t.slice(0, s[0].i).split('\n').length})`);
  }
  exiger('aucun fichier texte suivi ne porte de texte réencodé de travers (node scripts/repare_encodage.mjs le répare)', fautes.length === 0, fautes.slice(0, 6).join(' ; ') || `${fichiersJuges().length} fichiers`);
  verdict('L\'encodage');
}
