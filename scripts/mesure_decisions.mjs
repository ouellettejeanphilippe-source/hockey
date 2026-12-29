/*
 * mesure_decisions — les choix du porteur de l'IA en zone offensive (Sur glace), contre ce qu'ils valent (`valeursDe`, js/glace-ia.js).
 * Pour chaque tir : un coéquipier avait-il nettement mieux ? À chaque dixième où il garde la rondelle, prêt : gardait-il une vraie chance ? Par force
 * du porteur (son Jeu et son Tir). `MATCHS=24` ; environ sept secondes par match.
 */
import { nouveauMatch, avancer, surGlace, BLEUE, LIGNE_BUT } from '../js/physique.js';
import { decisionIA, valeursDe } from '../js/glace-ia.js';
import { shard } from './lib/shards.mjs';
import { clubDeGlace } from './lib/clubs_glace.mjs';
import { borne, informer, verdict } from './verdict.mjs';

const PAIRES = [['2021-22', 'PIT', '1998-99', 'DAL'], ['1984-85', 'EDM', '1976-77', 'MTL'], ['1992-93', 'PIT', '1993-94', 'NYR'], ['2009-10', 'CHI', '2006-07', 'ANA']];
const club = (s, t) => { const e = shard(s); return clubDeGlace(t, e.byTeam[t], e.players); };
const MATCHS = Number(process.env.MATCHS || 24), DT = 1 / 60, CHANCE = 0.11, MIEUX = 1.3;
const S = {}, noter = (quoi, force, mal) => { for (const f of [force, 'tous']) { const q = (S[`${quoi} ${f}`] ??= [0, 0]); q[0]++; if (mal) q[1]++; } };
let buts = 0;
for (let g = 0; g < MATCHS; g++) {
  const [s1, t1, s2, t2] = PAIRES[g % PAIRES.length], e = nouveauMatch({ graine: `decisions-${g}`, A: club(s1, t1), B: club(s2, t2), periode: 120, ia: decisionIA });
  let X = null;
  for (let i = 0; i < 144e3 && !e.match.fini && !e.match.ronde; i++) {
    for (const v of avancer(e, {}, DT)) {
      if (v.type === 'but') buts++;
      if (v.type === 'tir' && !v.uneTemps && X && X.id === v.qui) noter('tir', X.force, X.passe > X.tir * MIEUX + 0.02);
    }
    const s = e.rondelle.porteur && e.patineurs.find(q => q.id === e.rondelle.porteur); X = null;
    if (!s || e.arret || e.mej) continue;
    const a = e.equipes[s.equipe].attaque, u = x => x * a;
    if (u(s.x) < BLEUE + 0.3) continue;
    const c = (s.p.cotes.jeu * 2 + s.p.cotes.tir) / 3;
    X = { ...valeursDe(e, s, { x: a * LIGNE_BUT, y: 0 }, a, u, surGlace(e, s.equipe), surGlace(e, s.equipe === 'A' ? 'B' : 'A').filter(q => !q.auSol)), id: s.id, force: c >= 14 ? 'fort' : c <= 8 ? 'faible' : 'moyen' };
    if (i % 6 === 0 && e.t - s.priseT > 0.8 && !s.charge) noter('garde', X.force, Math.max(X.tir, X.passe) > CHANCE);
  }
}
const part = k => (S[k] ? S[k][1] / S[k][0] : 0), dire = q => ['faible', 'moyen', 'fort'].map(f => `${f} ${(100 * part(`${q} ${f}`)).toFixed(1)} % de ${(S[`${q} ${f}`] || [0])[0]}`).join(', ');
console.log(`\nLes choix du porteur (${MATCHS} matchs, ${(buts / MATCHS).toFixed(2)} buts par match)`);
informer('un tir forcé, un coéquipier nettement mieux placé', dire('tir'));
informer('une vraie chance gardée pour rien', dire('garde'));
borne('un tir forcé (23,6 % avant le 29 déc. 2026)', part('tir tous'), 0, 0.19);
borne('une chance gardée pour rien (5,9 % avant)', part('garde tous'), 0, 0.02);
verdict('Les choix du porteur');
