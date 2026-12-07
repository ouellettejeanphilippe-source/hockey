/*
 * LES ROBOTS JOUENT-ILS LA MÊME SAISON QU'AVANT ? (V34, tranche 1, docs/refonte-v34.md § 9.) Une refonte de l'écran et des
 * phases ne change aucune règle de match : à graine égale, un robot fait les mêmes points, finit au même rang, avec les
 * mêmes jetons, la même fin et les mêmes signatures, dans l'arbre de travail et à `BASE` (origin/main).
 *
 * Le script sort js/ et scripts/ de `BASE` dans un dossier temporaire (les données, qui ne bougent pas, y sont un lien),
 * s'y copie, et joue les mêmes runs des deux côtés, un processus par arbre. Il n'appelle que `jouerLaRun`
 * (scripts/lib/run_robot.mjs), qui existe des deux côtés.
 *
 *   node scripts/check_pareil.mjs
 *   GRAINES=8 (les graines 1 à 8) · ROBOTS=malin,distrait · BASE=origin/main
 *
 * À la main, comme `check_refonte` : il juge une branche contre main, pas le dépôt (une fois fusionné, les deux arbres sont
 * le même). Quatre minutes.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ICI = fileURLToPath(import.meta.url), ROOT = path.dirname(path.dirname(ICI));
const GRAINES = Number(process.env.GRAINES || 8), ROBOTS = (process.env.ROBOTS || 'malin,distrait').split(','), BASE = process.env.BASE || 'origin/main';

/* Ce qu'une run laisse, en une ligne : ce que le joueur aurait vécu. */
if (process.argv[2] === '--jouer') {
  const { jouerLaRun } = await import('./lib/run_robot.mjs');
  const runs = {};
  for (const robot of ROBOTS) for (let g = 1; g <= GRAINES; g++) {
    const r = await jouerLaRun(robot, g);
    runs[`${robot} ${g}`] = { pts: r.pts, rang: r.rang, jetons: r.jetons, coeurs: r.coeurs, rondes: r.rondes, coupe: r.coupe, signatures: r.signatures, pochettes: r.pochettes, montees: r.montees,
      matchs: r.R.matchs.map(m => `${m.gf}-${m.ga}`).join(' '), banc: r.banc.map(x => `${x.cle}:${x.n}`).join(' '), joueurs: r.R.joueurs.map(j => j.k).sort().join(' ') };
  }
  process.stdout.write(`\n@@pareil@@${JSON.stringify(runs)}\n`);
  process.exit(0);
}

const { exiger, informer, verdict } = await import('./verdict.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pareil-'));
execFileSync('sh', ['-c', `git -C "${ROOT}" archive ${BASE} js scripts | tar -x -C "${tmp}"`]);
fs.symlinkSync(path.join(ROOT, 'data'), path.join(tmp, 'data'));
fs.copyFileSync(ICI, path.join(tmp, 'scripts', 'check_pareil.mjs'));

const jouer = racine => new Promise((oui, non) => {
  const p = spawn(process.execPath, [path.join(racine, 'scripts', 'check_pareil.mjs'), '--jouer'], { cwd: racine, env: { ...process.env, GRAINES: String(GRAINES), ROBOTS: ROBOTS.join(',') } });
  let sortie = '', erreurs = '';
  p.stdout.on('data', d => { sortie += d; });
  p.stderr.on('data', d => { erreurs += d; });
  p.on('close', code => { const m = sortie.match(/@@pareil@@(.*)\n/); if (code !== 0 || !m) non(new Error(`${racine} : ${erreurs.slice(-600) || sortie.slice(-300)}`)); else oui(JSON.parse(m[1])); });
});
const [avant, apres] = await Promise.all([jouer(tmp), jouer(ROOT)]);
fs.rmSync(tmp, { recursive: true, force: true });

const cles = Object.keys(avant), champs = Object.keys(avant[cles[0]] || {});
informer(`${cles.length} runs comparées`, `${ROBOTS.join(', ')} · graines 1 à ${GRAINES} · contre ${BASE}`);
for (const c of champs) {
  const autres = cles.filter(k => JSON.stringify(avant[k][c]) !== JSON.stringify((apres[k] || {})[c]));
  const dit = k => { const a = String(avant[k][c]), b = String((apres[k] || {})[c]); return `${k} : ${a.length > 40 ? 'autre' : `${a} › ${b}`}`; };
  exiger(`à graine égale, ${{ pts: 'les mêmes points', rang: 'le même rang', jetons: 'les mêmes jetons', coeurs: 'les mêmes cœurs', rondes: 'les mêmes rondes de séries', coupe: 'la même Coupe', signatures: 'les mêmes signatures', pochettes: 'les mêmes pochettes', montees: 'les mêmes cartes montées', matchs: 'le même pointage à chaque match', banc: 'le même banc à la fin', joueurs: 'le même effectif à la fin' }[c] || c}`, autres.length === 0, autres.slice(0, 4).map(dit).join(' ; '));
}
verdict('Les robots jouent la même saison');
