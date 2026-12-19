/*
 * LA MESURE — code jetable (voir LISEZ-MOI).
 *
 *   node mesurer.mjs                 toutes les variantes de variantes.mjs, 100 paires (200 matchs) chacune
 *   node mesurer.mjs V0 V2 -- 50     quelques variantes, 50 paires
 *
 * Jamais plus de trois processus à la fois. Chaque variante laisse resultats/<nom>.json ;
 * resultats.md est refait de TOUS les fichiers de resultats/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { VARIANTES } from './variantes.mjs';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const RES = path.join(ICI, 'resultats');
fs.mkdirSync(RES, { recursive: true });
const args = process.argv.slice(2);
const sep = args.indexOf('--');
const PAIRES = sep >= 0 ? Number(args[sep + 1]) : 100;
const noms = (sep >= 0 ? args.slice(0, sep) : args).filter(Boolean);
const liste = noms.length ? noms : Object.keys(VARIANTES);
const FILS = 3;

function lancer(nom) {
  return new Promise((ok, ko) => {
    const p = spawn(process.execPath, [path.join(ICI, 'match.mjs'), nom, String(PAIRES)], { cwd: ICI });
    let out = '', err = '';
    p.stdout.on('data', d => { out += d; });
    p.stderr.on('data', d => { err += d; });
    p.on('close', code => {
      if (code) return ko(new Error(`${nom} : ${err.slice(-600)}`));
      const ligne = out.trim().split('\n').pop();
      fs.writeFileSync(path.join(RES, `${nom}.json`), ligne + '\n');
      console.log(`${nom} fini (${(JSON.parse(ligne).S.ms / 1000).toFixed(0)} s)`);
      ok();
    });
  });
}

const file = [...liste];
await Promise.all(Array.from({ length: Math.min(FILS, file.length) }, async () => {
  while (file.length) await lancer(file.shift());
}));

/* ---------- le tableau ---------- */
const v = (x, d = 1) => x.toFixed(d).replace('.', ',');
const pc = x => `${Math.round(100 * x)} %`;
const lignes = [];
const ordre = Object.keys(VARIANTES);
const fichiers = fs.readdirSync(RES).filter(f => f.endsWith('.json'))
  .map(f => JSON.parse(fs.readFileSync(path.join(RES, f), 'utf8')))
  .sort((a, b) => (ordre.indexOf(a.cfg.nom) + 1 || 99) - (ordre.indexOf(b.cfg.nom) + 1 || 99));
lignes.push('| variante | matchs | buts / éq. | tirs / éq. | échecs tentés / éq. (réussis) | revirements / match | tours coupés | activations / tour | à dé | gestes de ton camp / match | tours d\'équipe / match | prolongation | 1er à jouer gagne | le plus fort gagne | pointages fréquents |');
lignes.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const { cfg, S } of fichiers) {
  const m = S.matchs, e = 2 * m;
  const top = Object.entries(S.pointages).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k} (${pc(n / m)})`).join(', ');
  lignes.push(`| ${cfg.nom} | ${m} | ${v(S.buts / e, 2)} | ${v(S.tirs / e)} | ${v(S.echecs / e)} (${v(S.echecsReussis / e)}) | ${v(S.revirements / m)} | ${pc(S.toursCoupes / S.tours)} | ${v(S.acts / S.tours, 2)} | ${pc(S.de / S.gestes)} | ${v(S.decisionsA / m, 0)} | ${v(S.tours / m, 0)} | ${pc(S.prolong / m)} | ${pc(S.victoiresA / m)} | ${pc(S.victoiresFort / m)} | ${top} |`);
}
const detail = fichiers.map(({ cfg, S }) => `- **${cfg.nom}** \`${JSON.stringify(cfg)}\` — activations par tour (0 à 5+) : ${S.histActs.join(' / ')} ; contacts à trois issues (au sol / poussé / raté) : ${S.contacts.sol} / ${S.contacts.pousse} / ${S.contacts.rate} ; tours finis par un contact raté : ${S.revContact} ; esquives ratées sans la rondelle : ${S.esquivesRatees} ; blanchissages ${pc(S.blanchissages / (2 * S.matchs))}, plus de six buts ${pc(S.plusDe6 / (2 * S.matchs))}.`);
fs.writeFileSync(path.join(ICI, 'resultats.md'), `# Les mesures\n\nRefait par \`node mesurer.mjs\`. Chaque ligne : les mêmes 100 paires de vrais clubs, jouées deux fois (les côtés échangés), les mêmes graines.\n\n${lignes.join('\n')}\n\n${detail.join('\n')}\n`);
console.log(lignes.join('\n'));
