/*
 * SUR GLACE — CE QUE CHAQUE STRATÉGIE CHANGE AU JEU (19 déc. 2026 ; JP : *voir avoir stratégies selon équipes*). Avant de
 * proposer des stratégies neuves, on mesure celles qui existent (`STRATEGIES`, js/glace-ia.js) : des matchs de l'IA contre
 * l'IA, deux clubs inventés égaux (ceux de check_possession), le club A joue la stratégie mesurée, le club B joue
 * l'équilibrée ; les mêmes graines pour chaque stratégie (des paires). On lit, pour A : ses buts pour et contre, ses
 * tirs pour et contre, sa part de la possession (la rondelle portée), son temps en zone offensive par minute de jeu, et
 * les échappées qu'il accorde.
 *
 *   node scripts/mesure_strategies.mjs      (GLACE_MATCHS, 24 par défaut et par stratégie ; quelques minutes)
 */
import { informer, exiger, verdict } from './verdict.mjs';
import { nouveauMatch, avancer, surGlace, parametresDuPatineur, parametresDuGardien, BLEUE, LIGNE_BUT } from '../js/physique.js';
import { decisionIA, STRATEGIES } from '../js/glace-ia.js';

const DT = 1 / 60;
const N = +(process.env.GLACE_MATCHS || 24);
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 14, poidsLb: 210 }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });

const hyp = Math.hypot;
const lignes = {};
for (const strat of Object.keys(STRATEGIES)) {
  const S = { bp: 0, bc: 0, tp: 0, tc: 0, possA: 0, possB: 0, ozA: 0, jeu: 0, echapContre: 0 };
  for (let g = 0; g < N; g++) {
    const e = nouveauMatch({ graine: `strategie-${g}`, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
    e.equipes.A.strategie = strat; e.equipes.B.strategie = 'equilibree';
    let echap = null, k = 0;
    while (!e.match.fini && k < 120 * 60 * 20) {
      k++;
      avancer(e, {}, DT);
      if (!e.enJeu || e.mej || e.arret || e.match.ronde) { echap = null; continue; }
      S.jeu += DT;
      const R = e.rondelle, p = R.porteur ? e.patineurs.find(s => s.id === R.porteur) : null;
      if (!p) continue;
      if (p.equipe === 'A') { S.possA += DT; if (R.x * e.equipes.A.attaque > BLEUE) S.ozA += DT; }
      else {
        S.possB += DT;
        // l'échappée accordée : le porteur de B passé le centre, personne de A devant lui, le plus près à 3 m
        const a = e.equipes.B.attaque;
        if (p.x * a > 0 && p.x * a < LIGNE_BUT - 3) {
          const adv = surGlace(e, 'A');
          const seul = !adv.some(o => o.x * a > p.x * a - 0.5) && Math.min(...adv.map(o => hyp(o.x - p.x, o.y - p.y))) > 3;
          if (seul && echap !== p.id) { S.echapContre++; echap = p.id; }
        } else echap = null;
      }
    }
    S.bp += e.match.pointage.A; S.bc += e.match.pointage.B; S.tp += e.match.tirs.A; S.tc += e.match.tirs.B;
  }
  lignes[strat] = S;
  const m = x => (x / N).toFixed(2), min = S.jeu / 60;
  informer(`${strat} contre l'équilibrée (${N} matchs de 3 × 2 min)`, `buts ${m(S.bp)} – ${m(S.bc)} ; tirs ${m(S.tp)} – ${m(S.tc)} ; possession ${(100 * S.possA / (S.possA + S.possB)).toFixed(1)} % ; en zone offensive ${(S.ozA / min).toFixed(1)} s par minute ; échappées accordées ${m(S.echapContre)}`);
}
exiger('chaque stratégie a joué ses matchs', Object.values(lignes).every(S => S.jeu > 0), Object.keys(lignes).join(', '));
verdict('Sur glace — ce que les stratégies changent');
