/*
 * SUR GLACE — LE TEMPS DE LECTURE SE MESURE (20 déc. 2026 ; JP, sur carte : *un court temps de lecture*). Mesuré avant :
 * à la réception d'une passe, un adversaire était sur le receveur en 0,28 s, et une possession durait 2,4 s (≈ 4,8 s dans
 * NHL 94). Des matchs de l'IA contre l'IA (deux clubs inventés égaux, ceux de check_possession), sur les mêmes graines,
 * sans le temps de lecture (`LECTURE.duree` à 0) puis avec ; et la même chose avec un joueur humain simulé au club A
 * (le joueur qu'il tient joue les décisions de l'IA, revues toutes les `REACTION` s : un pouce, pas un ordinateur).
 *
 *   la pression     à chaque passe reçue, le temps jusqu'à ce qu'un adversaire debout soit à `PRES` m du receveur qui
 *                   la tient encore (la médiane, et la part sous 0,5 s) ;
 *   la possession   la durée d'une possession, de la prise à la prise de l'autre club ou au sifflet ;
 *   le reste        les buts, les tirs et les échappées par match, pour voir ce que le réglage dérange.
 *
 * JP : *vise pas trop la perfection, ça doit feel right, pas l'être* — une fourchette crédible, pas un chiffre exact.
 *
 *   node scripts/mesure_lecture.mjs      (GLACE_MATCHS, 16 par défaut et par cas ; quelques minutes)
 */
import { informer, exiger, verdict } from './verdict.mjs';
import { nouveauMatch, avancer, surGlace, parametresDuPatineur, parametresDuGardien, LIGNE_BUT } from '../js/physique.js';
import { decisionIA, LECTURE } from '../js/glace-ia.js';

const DT = 1 / 60, N = +(process.env.GLACE_MATCHS || 16), PRES = 1.5, REACTION = 0.25;
const hyp = Math.hypot;
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 14, poidsLb: 210 }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });

/* Le joueur humain simulé : le joueur tenu joue la décision de l'IA, revue toutes les `REACTION` s. */
function pouce() {
  let memo = null, t0 = -Infinity;
  return e => {
    const id = e.controles.A, s = id && e.patineurs.find(p => p.id === id);
    if (!s) return {};
    if (!memo || memo.id !== id || e.t - t0 >= REACTION) { memo = { id, d: decisionIA(e, s) || {} }; t0 = e.t; }
    return { [id]: memo.d };
  };
}
function jouer(graine, humain) {
  const S = { pressions: [], libres: 0, poss: [], buts: 0, tirs: 0, echappees: 0 };
  const e = nouveauMatch({ graine, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: humain ? 'A' : null, ia: decisionIA });
  const main = humain ? pouce() : () => ({});
  let recue = null, P = null, echap = null, k = 0;
  const par = id => e.patineurs.find(p => p.id === id);
  while (!e.match.fini && k++ < 120 * 60 * 20) {
    for (const v of avancer(e, main(e), DT)) {
      if (v.type === 'but') S.buts++;
      if (v.type === 'prise') {
        const s = par(v.qui); if (!s) continue;
        if (recue && !recue.fini) { S.libres++; recue.fini = true; }
        recue = v.passe ? { id: s.id, t: e.t, eq: s.equipe } : null;
        if (!P || P.eq !== s.equipe) { if (P) S.poss.push(e.t - P.t); P = { eq: s.equipe, t: e.t }; }
      }
      if (['but', 'gel', 'horsjeu', 'degagement', 'vitre', 'punition', 'periode', 'fin'].includes(v.type)) { if (P) S.poss.push(e.t - P.t); P = null; recue = null; }
    }
    if (!e.enJeu || e.mej || e.arret || e.match.ronde) { echap = null; continue; }
    const R = e.rondelle;
    if (recue && !recue.fini) {
      if (R.porteur !== recue.id) { S.libres++; recue.fini = true; }
      else {
        const s = par(recue.id);
        if (surGlace(e, recue.eq === 'A' ? 'B' : 'A').some(o => o.auSol <= 0 && hyp(o.x - s.x, o.y - s.y) < PRES)) { S.pressions.push(e.t - recue.t); recue.fini = true; }
      }
    }
    const p = R.porteur ? par(R.porteur) : null;
    if (p) {
      const a = e.equipes[p.equipe].attaque, adv = surGlace(e, p.equipe === 'A' ? 'B' : 'A');
      if (p.x * a > 0 && p.x * a < LIGNE_BUT - 3 && !adv.some(o => o.x * a > p.x * a - 0.5) && Math.min(...adv.map(o => hyp(o.x - p.x, o.y - p.y))) > 3) { if (echap !== p.id) { S.echappees++; echap = p.id; } }
      else if (p.x * a <= 0) echap = null;
    }
  }
  S.tirs = e.match.tirs.A + e.match.tirs.B;
  return S;
}
const med = xs => { const t = xs.slice().sort((p, q) => p - q); return t.length ? t[Math.floor(t.length / 2)] : 0; };
const moy = xs => xs.reduce((t, x) => t + x, 0) / Math.max(1, xs.length);
const resultats = {};
const neuf = LECTURE.duree;
for (const humain of [false, true]) {
  for (const [mot, duree] of [['sans', 0], ['avec', neuf]]) {
    LECTURE.duree = duree;
    const T = { pressions: [], libres: 0, poss: [], buts: 0, tirs: 0, echappees: 0 };
    for (let g = 0; g < N; g++) {
      const S = jouer(`lecture-${g}`, humain);
      T.pressions.push(...S.pressions); T.libres += S.libres; T.poss.push(...S.poss.filter(x => x > 0.05)); T.buts += S.buts; T.tirs += S.tirs; T.echappees += S.echappees;
    }
    const cle = `${humain ? 'humain' : 'IA'} ${mot}`;
    resultats[cle] = T;
    informer(`${humain ? 'un humain simulé contre l\'IA' : 'l\'IA contre l\'IA'}, ${mot} le temps de lecture (${duree} s ; ${N} matchs de 3 × 2 min)`,
      `la pression à la réception : médiane ${med(T.pressions).toFixed(2)} s, ${Math.round(100 * T.pressions.filter(x => x < 0.5).length / Math.max(1, T.pressions.length))} % sous 0,5 s (${T.pressions.length} passes pressées, ${T.libres} perdues ou repassées avant) ; la possession : ${moy(T.poss).toFixed(2)} s en moyenne, médiane ${med(T.poss).toFixed(2)} s ; par match ${(T.buts / N).toFixed(2)} buts, ${(T.tirs / N).toFixed(1)} tirs, ${(T.echappees / N).toFixed(1)} échappées`);
  }
}
LECTURE.duree = neuf;
exiger('chaque cas a joué ses matchs', Object.values(resultats).every(T => T.poss.length > 20 * N), Object.keys(resultats).join(', '));
verdict('Sur glace — le temps de lecture');
