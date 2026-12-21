/*
 * SUR GLACE — CE QUE CHAQUE STRATÉGIE CHANGE AU JEU (19 déc. 2026 ; JP : *voir avoir stratégies selon équipes* ; le 20 déc.,
 * sur carte : *4 stratégies*, mesurées IA contre IA ET avec un joueur humain simulé). Deux clubs inventés égaux (ceux de
 * check_possession), les mêmes graines pour chaque stratégie (des paires) :
 *
 *   IA contre IA       le club A joue la stratégie mesurée, B l'équilibrée ;
 *   contre un humain   le club A est un joueur humain simulé (le joueur qu'il tient joue les décisions de l'IA, revues
 *                      tous les `REACTION` s ; ses coéquipiers jouent l'équilibrée), B joue la stratégie mesurée : ce que
 *                      le joueur rencontre en face.
 *
 * On lit, pour le club qui joue la stratégie : ses buts et ses tirs pour et contre, sa part de la possession (la rondelle
 * portée), les échappées qu'il accorde et celles qu'il obtient.
 *
 *   node scripts/mesure_strategies.mjs      (GLACE_MATCHS, 24 par défaut, par stratégie et par cas ; une quinzaine de minutes)
 */
import { informer, exiger, verdict } from './verdict.mjs';
import { nouveauMatch, avancer, surGlace, parametresDuPatineur, parametresDuGardien, LIGNE_BUT } from '../js/physique.js';
import { decisionIA, STRATEGIES } from '../js/glace-ia.js';

const DT = 1 / 60, N = +(process.env.GLACE_MATCHS || 24), REACTION = 0.25;
const SEULES = process.env.STRATS ? process.env.STRATS.split(',') : null;   // STRATS=trappe,echecAvant : seulement celles-là
const CAS = process.env.HUMAIN === 'non' ? [false] : [false, true];          // HUMAIN=non : l'IA contre l'IA seulement
const hyp = Math.hypot;
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 14, poidsLb: 210 }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });
/* Le joueur humain simulé du club A : le joueur tenu joue la décision de l'IA, revue toutes les `REACTION` s. */
function pouce() {
  let memo = null, t0 = -Infinity;
  return e => {
    const id = e.controles.A, s = id && e.patineurs.find(p => p.id === id);
    if (!s) return {};
    if (!memo || memo.id !== id || e.t - t0 >= REACTION) { memo = { id, d: decisionIA(e, s) || {} }; t0 = e.t; }
    return { [id]: memo.d };
  };
}
function jouer(graine, strat, humain) {
  const X = humain ? 'B' : 'A', Y = X === 'A' ? 'B' : 'A';
  const e = nouveauMatch({ graine, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: humain ? 'A' : null, ia: decisionIA });
  e.equipes[X].strategie = strat; e.equipes[Y].strategie = 'equilibree';
  const main = humain ? pouce() : () => ({});
  const S = { poss: { A: 0, B: 0 }, echap: { A: 0, B: 0 } };
  let echap = null, k = 0;
  while (!e.match.fini && k++ < 120 * 60 * 20) {
    avancer(e, main(e), DT);
    if (!e.enJeu || e.mej || e.arret || e.match.ronde) { echap = null; continue; }
    const R = e.rondelle, p = R.porteur ? e.patineurs.find(s => s.id === R.porteur) : null;
    if (!p) continue;
    S.poss[p.equipe] += DT;
    const a = e.equipes[p.equipe].attaque, adv = surGlace(e, p.equipe === 'A' ? 'B' : 'A');
    if (p.x * a > 0 && p.x * a < LIGNE_BUT - 3 && !adv.some(o => o.x * a > p.x * a - 0.5) && Math.min(...adv.map(o => hyp(o.x - p.x, o.y - p.y))) > 3) { if (echap !== p.id) { S.echap[p.equipe]++; echap = p.id; } }
    else if (p.x * a <= 0) echap = null;
  }
  const M = e.match;
  return { bp: M.pointage[X], bc: M.pointage[Y], tp: M.tirs[X], tc: M.tirs[Y], possX: S.poss[X], possY: S.poss[Y], echapPour: S.echap[X], echapContre: S.echap[Y] };
}
const MOTS = { equilibree: 'Équilibrée', echecAvant: 'Échec avant agressif', trappe: 'La trappe', defensive: 'Défensive' };
const lignes = {};
for (const humain of CAS) {
  for (const strat of Object.keys(STRATEGIES).filter(k => !SEULES || SEULES.includes(k))) {
    const T = { bp: 0, bc: 0, tp: 0, tc: 0, possX: 0, possY: 0, echapPour: 0, echapContre: 0 };
    for (let g = 0; g < N; g++) { const r = jouer(`strategie-${g}`, strat, humain); for (const k in T) T[k] += r[k]; }
    lignes[`${humain}-${strat}`] = T;
    const m = x => (x / N).toFixed(2);
    informer(`${MOTS[strat]}, ${humain ? 'l\'IA contre un humain simulé' : 'contre l\'IA en Équilibrée'} (${N} matchs de 3 × 2 min)`,
      `buts ${m(T.bp)} – ${m(T.bc)} ; tirs ${m(T.tp)} – ${m(T.tc)} ; possession ${(100 * T.possX / (T.possX + T.possY)).toFixed(1)} % ; échappées obtenues ${m(T.echapPour)}, accordées ${m(T.echapContre)}`);
  }
}
exiger('chaque stratégie a joué ses matchs, dans les deux cas', Object.values(lignes).every(T => T.possX > 0), Object.keys(lignes).join(', '));
verdict('Sur glace — ce que les stratégies changent');
