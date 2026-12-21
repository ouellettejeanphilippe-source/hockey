/*
 * SUR GLACE — L'ALIGNEMENT D'UN VRAI MATCH SE MESURE (20 déc. 2026 ; JP, sur carte : *4 trios, 3 paires, 2 gardiens* et
 * *unités spéciales*). De vrais clubs, bâtis comme l'écran les bâtit (js/cotes-sur-100.js : `alignementDeGlace`,
 * `unitesParDefaut`, `lireLeJoueur`) : dans chaque saison tirée, le club au meilleur OV contre celui au pire, chacun des
 * deux côtés à tour de rôle, l'IA contre l'IA, les mêmes graines dans les deux cas :
 *
 *   avant   trois trios, deux paires, le partant (l'alignement de Sur glace jusqu'au 20 déc. 2026) ;
 *   après   quatre trios, trois paires, le partant et l'auxiliaire, les unités spéciales.
 *
 * On lit : la part du temps de glace de chaque trio et de chaque paire (`ROTATION`, js/physique.js), les buts par match,
 * la part des matchs que le fort gagne (≈ 73 % mesuré avant par l'audit), les jambes moyennes sur la glace (la fatigue),
 * les buts en avantage numérique, et les gardiens relevés (`RELEVE`).
 *
 *   node scripts/mesure_effectifs.mjs      (SAISONS_TIREES, 20 par défaut : 40 matchs par cas ; quelques minutes ; CAS=apres pour
 *                                          le seul alignement complet ; PART_F=0.32,0.28,0.24,0.16, PART_D, PRESENCE_F, PRESENCE_D
 *                                          essaient d'autres présences par ligne)
 */
import { informer, exiger, verdict } from './verdict.mjs';
import { shard, SAISONS } from './lib/shards.mjs';
import { nouveauMatch, avancer, penalisesDe, ROTATION, RELEVE } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { copieDeJoueur } from '../js/sim.js';
import { alignementDeGlace, lireLAlignement, clubSur100 } from '../js/cotes-sur-100.js';
import { clubDeGlace as club, habilleUnMatch as jouable } from './lib/clubs_glace.mjs';

const DT = 1 / 60, N = +(process.env.SAISONS_TIREES || 20);
const essai = (cle, t) => { if (process.env[cle]) process.env[cle].split(',').map(Number).forEach((x, i) => { t[i] = x; }); };
essai('PART_F', ROTATION.part.F); essai('PART_D', ROTATION.part.D); essai('PRESENCE_F', ROTATION.presence.F); essai('PRESENCE_D', ROTATION.presence.D);
// les saisons tirées : une sur deux ou trois, de 1970-71 à aujourd'hui ; dans chacune, le meilleur et le pire OV
const tirees = SAISONS.filter((_, i) => i % Math.max(1, Math.floor(SAISONS.length / N)) === 0).slice(0, N);
const duels = tirees.map(s => {
  const e = shard(s);
  const cotes = Object.entries(e.byTeam).filter(([, p]) => jouable(p)).map(([t, p]) => ({ t, p, ov: clubSur100(lireLAlignement(alignementDeGlace(p.map(copieDeJoueur)), e.players), e.players, t, e.an || null).ov }));
  cotes.sort((a, b) => b.ov - a.ov);
  return { s, e, fort: cotes[0], faible: cotes[cotes.length - 1] };
}).filter(d => d.fort && d.faible && d.fort.ov > d.faible.ov);
const ecartOV = duels.reduce((t, d) => t + d.fort.ov - d.faible.ov, 0) / Math.max(1, duels.length);

const R = {};
for (const [cas, complet] of [['avant', false], ['après', true]].filter(([, c]) => !(process.env.CAS === 'apres' && !c))) {
  const T = { matchs: 0, fort: 0, buts: 0, tg: { F: [0, 0, 0, 0], D: [0, 0, 0] }, jambes: 0, jeu: 0, butsAN: 0, avantage: 0, releves: 0 };
  duels.forEach((d, i) => {
    for (const cote of ['A', 'B']) {
      const fortIci = cote, autre = cote === 'A' ? 'B' : 'A';
      const clubs = { [fortIci]: club(d.fort.t, d.fort.p, d.e.players, complet), [autre]: club(d.faible.t, d.faible.p, d.e.players, complet) };
      const e = nouveauMatch({ graine: `effectifs-${i}-${cote}`, A: clubs.A, B: clubs.B, periode: 120, humain: null, ia: decisionIA });
      let k = 0;
      while (!e.match.fini && k++ < 120 * 60 * 20) {
        const av = e.match && !e.match.fini ? { A: penalisesDe(e, 'B') > penalisesDe(e, 'A'), B: penalisesDe(e, 'A') > penalisesDe(e, 'B') } : {};
        for (const v of avancer(e, {}, DT)) if (v.type === 'but' && v.equipe && av[v.equipe]) T.butsAN++;
        if (e.enJeu && !e.arret && !e.mej) {
          const sur = e.patineurs.filter(p => p.surGlace);
          T.jambes += sur.reduce((t, p) => t + p.jambes, 0) / Math.max(1, sur.length) * DT; T.jeu += DT;
          if (penalisesDe(e, 'A') !== penalisesDe(e, 'B')) T.avantage += DT;
        }
      }
      T.matchs++;
      if (e.match.vainqueur === fortIci) T.fort++;
      T.buts += e.match.pointage.A + e.match.pointage.B;
      for (const p of e.patineurs) { const g = p.poste === 'D' ? 'D' : 'F'; T.tg[g][p.ligne] += p.stats.tg; }
      for (const eq of ['A', 'B']) if (e.equipes[eq].releve) T.releves++;
    }
  });
  R[cas] = T;
  const part = L => { const t = L.reduce((a, x) => a + x, 0) || 1; return L.filter((x, j) => x > 0 || j < 2).map(x => `${Math.round(100 * x / t)} %`).join(' · '); };
  informer(`${cas} : ${complet ? '4 trios, 3 paires, 2 gardiens, les unités' : '3 trios, 2 paires, le partant'} (${T.matchs} matchs de 3 × 2 min, le meilleur OV contre le pire de ${duels.length} saisons, ${ecartOV.toFixed(0)} points d'écart en moyenne)`,
    `le fort gagne ${Math.round(100 * T.fort / T.matchs)} % ; ${(T.buts / T.matchs).toFixed(2)} buts par match, dont ${(T.butsAN / T.matchs).toFixed(2)} en avantage (${Math.round(100 * T.avantage / Math.max(1, T.jeu))} % du jeu en avantage) ; le temps de glace des trios ${part(T.tg.F)}, des paires ${part(T.tg.D)} ; les jambes sur la glace ${(T.jambes / Math.max(1, T.jeu)).toFixed(0)} en moyenne ; ${T.releves} gardien(s) relevé(s)`);
}
informer('les réglages', `ROTATION ${JSON.stringify(ROTATION)} ; RELEVE ${JSON.stringify(RELEVE)}`);
exiger('chaque cas a joué ses matchs', Object.values(R).every(T => T.matchs === 2 * duels.length), Object.entries(R).map(([c, T]) => `${c} ${T.matchs}`).join(', '));
verdict('Sur glace — l\'alignement d\'un vrai match');
