/*
 * QUI SE FAIT METTRE AU SOL, ET QUELLE PART DE SA SAISON IL A JOUÉE (V38 ; JP, 19 déc. 2026, sur carte : *Blessures
 * selon matchs joués par le joueur*). La moyenne doit rester 1 sur 12 PAR CONTACT QUI MET AU SOL : c'est donc sur les
 * joueurs vraiment mis au sol qu'on étalonne la courbe, pas sur les alignements. Rend la distribution de la part de
 * saison jouée (`gp` sur la longueur de la saison de son époque), et la moyenne de chaque courbe candidate.
 *
 *   node fragilite.mjs [matchs]     (300 par défaut)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { batir } from './adaptateur.mjs';
import { autoRoster, registerHiddenRatings } from '../../js/sim.js';
import { longueurDeSaison } from './saisons.mjs';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(ICI, '..', '..');
const T = await import(pathToFileURL(batir()).href);

const clubs = [];
for (const f of fs.readdirSync(path.join(ROOT, 'data', 'seasons')).filter(x => x.endsWith('.json')).sort()) {
  const shard = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'seasons', f), 'utf8'));
  const par = {};
  for (const p of shard.players) (par[p.t] = par[p.t] || []).push(p);
  for (const [t, ps] of Object.entries(par)) {
    if (ps.length < 20) continue;
    const pool = ps.map(p => ({ ...p }));
    pool.forEach(registerHiddenRatings);
    const roster = autoRoster(pool);
    if (Object.keys(roster).length >= 20) clubs.push({ nom: `${t} ${shard.season}`, tag: t, roster });
  }
}
const N = Number(process.argv[2] || 300);
const parts = [];
globalThis.__fil = { auSol: (m, cible) => { if (cible.p && !cible.gardien) parts.push(Math.min(1, (cible.p.gp || 0) / longueurDeSaison(cible.p.s))); } };
for (let i = 0; i < N; i++) {
  const a = clubs[(i * 37) % clubs.length], b = clubs[(i * 53 + 11) % clubs.length];
  T.jouerMatchAuto(T.equipeDeTable(a.nom, a.tag, a.roster, 'A'), T.equipeDeTable(b.nom, b.tag, b.roster, 'B'), `fragile-${i}`);
}
globalThis.__fil = null;
parts.sort((x, y) => x - y);
const q = f => parts[Math.floor(f * (parts.length - 1))].toFixed(2);
const moyenne = c => parts.reduce((s, r) => s + c(r), 0) / parts.length;
const borne = (x, a, b) => Math.max(a, Math.min(b, x));
// Les courbes : bornées entre 1 sur 24 et 1 sur 6 ; la pente k se cherche pour que la moyenne fasse 1 sur 12.
const lineaire = k => r => borne(1 / 6 - k * r, 1 / 24, 1 / 6);
let lo = 0, hi = 1;
for (let i = 0; i < 60; i++) { const k = (lo + hi) / 2; if (moyenne(lineaire(k)) > 1 / 12) lo = k; else hi = k; }
const k = (lo + hi) / 2;
const c = lineaire(k);
console.log(JSON.stringify({
  contacts: parts.length,
  part: { min: q(0), p10: q(0.1), p25: q(0.25), mediane: q(0.5), p75: q(0.75), p90: q(0.9), max: q(1) },
  courbe: `1/6 − ${k.toFixed(4)} × part, bornée de 1/24 à 1/6`,
  moyenne: `1 sur ${(1 / moyenne(c)).toFixed(2)}`,
  exemples: Object.fromEntries([0.1, 0.3, 0.5, 0.7, 0.9, 1].map(r => [r, `1 sur ${(1 / c(r)).toFixed(1)}`])),
}, null, 1));
