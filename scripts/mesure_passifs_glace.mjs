/*
 * LES PASSIFS SUR LA GLACE, AVEC ET SANS (js/glace-passifs.js). Deux vrais clubs d'une même saison, l'IA contre l'IA, le même match joué deux fois :
 * avec les passifs, puis sans. Jugé : combien partent par club, et que le match reste le même jeu (buts, tirs).
 *
 *   node scripts/mesure_passifs_glace.mjs     (SANS_RELAIS=1 : chacun pour soi ; MATCHS 12, PERIODE 120 s, DEBUT 0 ; environ 9 s par match en paires)
 */
import { shard } from './lib/shards.mjs';
import { clubDeGlace, habilleUnMatch } from './lib/clubs_glace.mjs';
import { nouveauMatch, avancer } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { borne, verdict } from './verdict.mjs';

const MATCHS = +(process.env.MATCHS || 12), PERIODE = +(process.env.PERIODE || 120), DEBUT = +(process.env.DEBUT || 0), DT = 1 / 60;
const SAISONS = ['1984-85', '1992-93', '2006-07', '2023-24'];
const T = { avec: { buts: 0, tirs: 0 }, sans: { buts: 0, tirs: 0 } }, partis = [], genres = {}, moments = {}; let servis = 0;
const clubs = {};
for (let m = DEBUT; m < DEBUT + MATCHS; m++) {
  const s = SAISONS[m % SAISONS.length], e = shard(s), L = clubs[s] ||= Object.keys(e.byTeam).sort().filter(t => habilleUnMatch(e.byTeam[t]));
  const a = L[(m * 7) % L.length], b = L[(m * 7 + 3) % L.length];
  for (const passifs of [true, false]) {
    const x = nouveauMatch({ graine: `pg-${m}`, A: clubDeGlace(a, e.byTeam[a], e.players), B: clubDeGlace(b, e.byTeam[b], e.players), periode: PERIODE, humain: null, ia: decisionIA, passifs });
    if (process.env.SANS_RELAIS) for (const s of x.patineurs) if (s.p.passif) delete s.p.passif.metier;
    const n = { A: 0, B: 0 };
    for (let k = 0; !x.match.fini && k < 60 * 60 * 40; k++) for (const v of avancer(x, {}, DT) || []) if (v.type === 'passif') { n[v.equipe]++; servis += !!v.servi; genres[v.genre] = (genres[v.genre] || 0) + 1; }
    const o = passifs ? T.avec : T.sans;
    o.buts += x.match.pointage.A + x.match.pointage.B; o.tirs += x.match.tirs.A + x.match.tirs.B;
    if (passifs) { partis.push(n.A, n.B); for (const eq of ['A', 'B']) for (const q of x.match.passifs[eq].moments) moments[q] = (moments[q] || 0) + 1; }
  }
}
const moy = partis.reduce((a, b) => a + b, 0) / partis.length, f = v => (v / MATCHS).toFixed(2).replace('.', ',');
console.log(`${MATCHS} matchs de 3 x ${PERIODE} s : ${moy.toFixed(2).replace('.', ',')} passifs par club, ${f(servis / 2)} servis par un autre (de ${Math.min(...partis)} à ${Math.max(...partis)})`);
console.log(`  buts ${f(T.avec.buts)} avec, ${f(T.sans.buts)} sans ; tirs ${f(T.avec.tirs)} avec, ${f(T.sans.tirs)} sans`);
console.log(`  genres ${JSON.stringify(genres)} ; moments ${JSON.stringify(moments)}`);
borne('passifs par club et par match', moy, 1.5, 4);
borne('tirs, avec sur sans', T.avec.tirs / T.sans.tirs, 0.85, 1.15);
verdict('Les passifs sur la glace');
