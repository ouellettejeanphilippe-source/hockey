/*
 * LE MOTEUR DU JEU, AVEC QUATRE CROCHETS POUR LE FIL (V38, le devis : docs/refonte-v38-sur-table-le-fil.md).
 *
 * Le prototype ne recopie pas les règles : il lit js/table.js tel qu'il est, y pose quatre crochets par texte, et
 * écrit table-fil.mjs à côté. Sans `globalThis.__fil`, les crochets ne font rien : le moteur copié joue au but près
 * comme le vrai (`node fil.mjs --verifier`). Chaque crochet s'applique une fois exactement, sinon tout s'arrête :
 * un moteur qui a bougé sous le prototype se dit, il ne se devine pas.
 *
 *   la force d'une pièce neuve   `pieceNeuve` : la cote d'un joueur qui a progressé (+1 à un nombre)
 *   le bonus d'une habileté      `bonusDe` : une habileté gagnée en plus de la sienne
 *   la dépense d'une habileté    `userHabilete` : une deuxième utilisation dans la période
 *   le contact qui met au sol    `appliquerEchec` : la victime, pour le jet de blessure
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const SOURCE = path.join(ICI, '..', '..', 'js', 'table.js');

export function batir() {
  let s = fs.readFileSync(SOURCE, 'utf8').replace(/\r\n/g, '\n');
  const poser = (a, b) => {
    const n = s.split(a).length - 1;
    if (n !== 1) throw new Error(`le crochet ne s'applique pas (${n} fois) : ${a.slice(0, 70)}`);
    s = s.replace(a, () => b);
  };
  s = s.replace(/from '\.\//g, "from '../../js/");
  // Les quatre appels, sans effet quand le fil est absent.
  poser("import { getHiddenRatings,", `const FIL = () => globalThis.__fil || null;
const FIL_st = (st, p) => (FIL() && FIL().st ? FIL().st(st, p) : st);
const FIL_habs = p => (FIL() && FIL().habs ? FIL().habs(p) : []);
const FIL_encore = (m, piece) => !!(FIL() && FIL().encore && FIL().encore(m, piece));
const FIL_auSol = (m, cible, piece) => { if (FIL() && FIL().auSol) FIL().auSol(m, cible, piece); };
import { getHiddenRatings,`);
  poser(`function pieceNeuve(eq, role, p, r, c) {
  const st = statsDeTable(p);`, `function pieceNeuve(eq, role, p, r, c) {
  const st = FIL_st(statsDeTable(p), p);`);
  poser(`const bonusDe = (piece, geste) => (HABILETES_DU_GESTE[geste].includes(piece.hab) && piece.habDispo ? 2 : 0);`,
    `const bonusDe = (piece, geste) => ((HABILETES_DU_GESTE[geste].includes(piece.hab) || FIL_habs(piece.p).some(h => HABILETES_DU_GESTE[geste].includes(h))) && piece.habDispo ? 2 : 0);`);
  poser(`  if (!bonusDe(piece, geste)) return;
  piece.habDispo = false;`, `  if (!bonusDe(piece, geste)) return;
  if (FIL_encore(m, piece)) return;
  piece.habDispo = false;`);
  poser(`    cible.etourdi = avaitLaRondelle ? (cible.st.gb === GABARIT_PETIT ? 3 : 2) : 1;`,
    `    cible.etourdi = avaitLaRondelle ? (cible.st.gb === GABARIT_PETIT ? 3 : 2) : 1;
    FIL_auSol(m, cible, piece);`);
  const sortie = path.join(ICI, 'table-fil.mjs');
  fs.writeFileSync(sortie, `// FABRIQUÉ par adaptateur.mjs depuis js/table.js : ne pas modifier à la main, ne pas versionner.\n${s}`);
  return sortie;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(batir());
