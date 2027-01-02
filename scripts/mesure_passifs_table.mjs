/*
 * LES PASSIFS SUR TABLE, MESURÉS EN PAIRES : les mêmes clubs, la même graine, avec et sans (js/table.js `avecLesSiens`). Rend, par match : combien partent
 * par club, les buts avec et sans, l'écart du favori, puis les moments et les genres. `MATCHS=60` en Éclair ; `COMPLET=1` en trois périodes ; `SANS_RELAIS=1`, les passifs d'avant le relais.
 */
import { SAISONS, shard } from './lib/shards.mjs';
import { autoRoster, copieDeJoueur, SLOTS } from '../js/sim.js';
import * as T from '../js/table.js';
import { passifDe, genreDuPassif, MOMENTS } from '../js/passifs.js';
import { informer, borne, verdict } from './verdict.mjs';

const N = Number(process.env.MATCHS || 60), periodes = process.env.COMPLET ? T.PERIODES : T.PERIODES_ECLAIR;
const clubs = [];
for (let i = 2; i < SAISONS.length; i += 9) for (const [t, l] of Object.entries(shard(SAISONS[i]).byTeam)) { const r = autoRoster(l.map(copieDeJoueur)); if (SLOTS.every((s, k) => s.scratch || r[k])) clubs.push([t, r]); }
const jouer = (k, passifs) => {
  const a = clubs[(k * 37) % clubs.length], b = clubs[(k * 91 + 5) % clubs.length], m = T.nouveauMatch(T.equipeDeTable(a[0], a[0], a[1], 'A'), T.equipeDeTable(b[0], b[0], b[1], 'B'), `passifs-${k}`, { periodes, passifs });
  let garde = 0; while (!m.fini && garde++ < 4000) T.iaTour(m);
  return m;
};
const quand = {}, genre = {}; let partis = 0, servis = 0, avec = 0, sans = 0, tirs = 0, tirsSans = 0;
for (let k = 0; k < N; k++) {
  const M = jouer(k, process.env.SANS_RELAIS ? true : 'relais'), S = jouer(k, false);
  avec += M.A.buts + M.B.buts; sans += S.A.buts + S.B.buts; tirs += M.A.tirs + M.B.tirs; tirsSans += S.A.tirs + S.B.tirs;
  servis += M.fil.filter(e => e.genre === 'passif' && /, servi par /.test(e.texte)).length;
  for (const c of ['A', 'B']) for (const p of M.suivi[c].partis) { const x = passifDe(p), g = genreDuPassif(x, p.p === 'G'); partis++; quand[x.quand] = (quand[x.quand] || 0) + 1; genre[g] = (genre[g] || 0) + 1; }
}
const dit = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${(n / N / 2).toFixed(2)}`).join(' · ');
borne('passifs par club et par match', partis / N / 2, 1.5, periodes === T.PERIODES ? 7 : 4);
informer('servis par un autre (le relais)', `${(servis / N / 2).toFixed(2)} par club et par match`);
informer('buts par match', `${(avec / N).toFixed(2)} avec, ${(sans / N).toFixed(2)} sans ; tirs ${(tirs / N).toFixed(1)} et ${(tirsSans / N).toFixed(1)}`);
informer('par moment', dit(quand)); informer('par genre', dit(genre));
informer('jamais partis', Object.keys(MOMENTS).filter(k => !quand[k]).join(', ') || 'aucun');
verdict('Les passifs sur table');
