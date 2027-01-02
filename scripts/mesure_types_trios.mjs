/*
 * LES TYPES DE TRIOS, UN PAR UN, SUR TABLE ET SUR GLACE (js/table.js `TYPES_TABLE`, js/glace-passifs.js `TYPES_GLACE`) : les mêmes clubs, la même graine ; le
 * premier club joue avec ce type à ses quatre trios, l'autre sans type. Jugé : aucun type ne domine, aucun n'est une punition.
 *
 *   node scripts/mesure_types_trios.mjs     (MODE=table ou glace ; MATCHS 60 ou 12 ; DEBUT 0 ; BRUT=1 imprime les sommes, pour additionner des morceaux)
 */
import { SAISONS, shard } from './lib/shards.mjs';
import { clubDeGlace, habilleUnMatch } from './lib/clubs_glace.mjs';
import { autoRoster, copieDeJoueur, SLOTS } from '../js/sim.js';
import * as T from '../js/table.js';
import { TYPES } from '../js/passifs.js';
import { nouveauMatch, avancer } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { informer, borne, verdict } from './verdict.mjs';

const MODE = process.env.MODE || 'table', N = +(process.env.MATCHS || (MODE === 'table' ? 60 : 12)), DEBUT = +(process.env.DEBUT || 0);
const ESSAIS = (process.env.TYPES || ['aucun', ...Object.keys(TYPES).filter(t => t !== 'relais')].join()).split(',');
const clubs = [];
if (MODE === 'table') for (let i = 2; i < SAISONS.length; i += 9) for (const [t, l] of Object.entries(shard(SAISONS[i]).byTeam)) { const r = autoRoster(l.map(copieDeJoueur)); if (SLOTS.every((s, k) => s.scratch || r[k])) clubs.push([t, r]); }
function surTable(k, type) {
  const a = clubs[(k * 37) % clubs.length], b = clubs[(k * 91 + 5) % clubs.length], m = T.nouveauMatch(T.equipeDeTable(a[0], a[0], a[1], 'A'), T.equipeDeTable(b[0], b[0], b[1], 'B'), `types-${k}`, { periodes: T.PERIODES_ECLAIR });
  m.suivi.A.type = l => (l.length && type !== 'aucun' ? type : null); m.suivi.B.type = () => null;
  for (let g = 0; !m.fini && g < 4000; g++) T.iaTour(m);
  return [m.A.buts, m.B.buts, m.A.tirs, m.B.tirs];
}
const ANNEES = ['1984-85', '1992-93', '2006-07', '2023-24'];
function surGlace(k, type) {
  const s = ANNEES[k % ANNEES.length], e = shard(s), L = Object.keys(e.byTeam).sort().filter(t => habilleUnMatch(e.byTeam[t])), a = L[(k * 7) % L.length], b = L[(k * 7 + 3) % L.length];
  const A = clubDeGlace(a, e.byTeam[a], e.players), B = clubDeGlace(b, e.byTeam[b], e.players);
  for (const j of A.patineurs) if (j.p.passif) j.p.passif.metier = type === 'aucun' ? undefined : type;
  for (const j of B.patineurs) if (j.p.passif) j.p.passif.metier = undefined;
  const x = nouveauMatch({ graine: `types-${k}`, A, B, periode: 120, humain: null, ia: decisionIA });
  for (let i = 0; !x.match.fini && i < 60 * 60 * 40; i++) avancer(x, {}, 1 / 60);
  return [x.match.pointage.A, x.match.pointage.B, x.match.tirs.A, x.match.tirs.B];
}
const sommes = {};
for (const t of ESSAIS) { const S = sommes[t] = [0, 0, 0, 0]; for (let k = DEBUT; k < DEBUT + N; k++) (MODE === 'table' ? surTable : surGlace)(k, t).forEach((v, i) => { S[i] += v; }); }
if (process.env.BRUT) { console.log(JSON.stringify(sommes)); process.exit(0); }
const part = S => S[0] / (S[0] + S[1]), f = v => (v / N).toFixed(2).replace('.', ',');
for (const [t, S] of Object.entries(sommes)) informer(TYPES[t]?.nom || 'Sans type', `buts ${f(S[0])} contre ${f(S[1])} ; tirs ${f(S[2])} contre ${f(S[3])}`);
for (const t of ESSAIS) if (t !== 'aucun' && sommes.aucun) borne(`${TYPES[t].nom} : sa part des buts, moins celle sans type`, part(sommes[t]) - part(sommes.aucun), -0.08, 0.08);
verdict(`Les types de trios, ${MODE}`);
