/*
 * RÉPARER LE TEXTE RÉENCODÉ DE TRAVERS (22 déc. 2026 ; scripts/lib/mojibake.mjs). Redécode, segment par segment, les
 * séquences UTF-8 relues en CP850 (« ├® » → « é ») dans les fichiers nommés ; le texte sain autour ne bouge pas, les
 * fins de ligne non plus. Sans argument : tous les fichiers que check_encodage juge.
 *
 *   node scripts/repare_encodage.mjs [fichier…]
 */
import fs from 'node:fs';
import { reparer, sequences } from './lib/mojibake.mjs';
import { fichiersJuges } from './check_encodage.mjs';

const noms = process.argv.slice(2).length ? process.argv.slice(2) : fichiersJuges();
for (const f of noms) {
  const t = fs.readFileSync(f, 'utf8');
  const n = sequences(t).length;
  if (!n) continue;
  fs.writeFileSync(f, reparer(t), 'utf8');
  console.log(`${f} : ${n} séquence${n > 1 ? 's' : ''} redécodée${n > 1 ? 's' : ''}`);
}
