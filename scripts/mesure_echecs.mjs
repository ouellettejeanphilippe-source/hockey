/*
 * CE QUE VALENT LES MISES EN ÉCHEC (JP, 25 déc. 2026 : *mises en échec trop puissantes*). La même main simulée que `mesure_appui` tient le
 * club A, et charge le porteur dès qu'il est à portée ; l'IA tient B. Pour chaque club : ses charges qui touchent le porteur, la part qui
 * le renverse, la part qui lui ôte la rondelle, la part que son club ramasse dans les deux secondes.
 *   MATCHS=16 node scripts/mesure_echecs.mjs (une minute, à lancer à la main quand `ECHEC`, `DELOGE` ou `CHUTE` bouge)
 */
import { shard } from './lib/shards.mjs';
import { clubDeGlace } from './lib/clubs_glace.mjs';
import { joueurHumain } from './lib/joueur_glace.mjs';
import { nouveauMatch, avancer, DELOGE, ECHEC, VISEE_ECHEC } from '../js/physique.js';
import { decisionIA, ECHEC_IA } from '../js/glace-ia.js';
import { exiger, informer, verdict } from './verdict.mjs';

const MATCHS = +(process.env.MATCHS || 16), DEPART = +(process.env.DEPART || 0), DT = 1 / 60;
const PAIRES = [['2021-22', 'PIT', '1998-99', 'DAL'], ['1984-85', 'EDM', '1976-77', 'MTL'], ['1992-93', 'PIT', '1993-94', 'NYR'], ['2009-10', 'CHI', '2006-07', 'ANA']];
// REGLAGE='{"DELOGE":{"chance":0.4}}' : un essai, sans toucher au jeu
for (const [k, v] of Object.entries(JSON.parse(process.env.REGLAGE || '{}'))) Object.assign({ DELOGE, ECHEC, VISEE_ECHEC, ECHEC_IA }[k], v);
// POUCE=0.4 : le pouce vise de travers, à cet écart-type en rad (0 : une main parfaite)
const POUCE = +(process.env.POUCE || 0);
let semence = 1;
const hasard = () => (semence = semence * 16807 % 2147483647) / 2147483647, alea = () => Math.sqrt(-2 * Math.log(hasard())) * Math.cos(2 * Math.PI * hasard());
const club = (saison, t) => { const e = shard(saison); return clubDeGlace(t, e.byTeam[t], e.players); };
const C = { A: { touche: 0, fort: 0, perd: 0, prend: 0, ailleurs: 0 }, B: { touche: 0, fort: 0, perd: 0, prend: 0, ailleurs: 0 } };
const compte = { A: 0, B: 0 };
let buts = [0, 0], poss = [0, 0];
for (let g = DEPART; g < DEPART + MATCHS; g++) {
  const [s1, t1, s2, t2] = PAIRES[g % PAIRES.length];
  const e = nouveauMatch({ graine: `c${g}`, A: club(s1, t1), B: club(s2, t2), periode: 120, humain: 'A', ia: decisionIA });
  const main = joueurHumain(`h${g}`, 'jp'), suite = [];
  for (let i = 0; i < 60 * 1500 && !e.match.fini; i++) {
    const en = main(e, 'A'), ctl = e.controles.A, moi = e.patineurs.find(s => s.id === ctl), R = e.rondelle, p = R.porteur && e.patineurs.find(s => s.id === R.porteur);
    if (moi && p && p.equipe === 'B' && !e.arret && !e.mej) {
      const dx = p.x + p.vx * 0.25 - moi.x, dy = p.y + p.vy * 0.25 - moi.y, d = Math.hypot(dx, dy) || 1;
      const z = POUCE * alea(), c = Math.cos(z), t = Math.sin(z);
      en[ctl] = { x: (dx * c - dy * t) / d, y: (dx * t + dy * c) / d, echec: d < 2.6 && moi.elanRepos <= 0 };
    }
    if (p) poss[p.equipe === 'A' ? 0 : 1]++;
    const porteur = R.porteur;
    for (const v of avancer(e, en, DT)) {
      if (v.type !== 'echec' || !v.voulue || e.match.ronde) continue;
      const c = C[v.qui[0]];
      if (v.sur !== porteur) { c.ailleurs++; continue; }
      c.touche++; c.fort += v.fort; if (e.rondelle.porteur !== v.sur) { c.perd++; suite.push({ t: e.t, eq: v.qui[0] }); }
    }
    for (let k = suite.length - 1; k >= 0; k--) {
      const q = suite[k], qui = e.rondelle.porteur && e.patineurs.find(s => s.id === e.rondelle.porteur);
      if (qui || e.t - q.t > 2) { if (qui && qui.equipe === q.eq) C[q.eq].prend++; suite.splice(k, 1); }
    }
  }
  compte.A += e.match.echecs.A; compte.B += e.match.echecs.B;
  buts[0] += e.match.pointage.A; buts[1] += e.match.pointage.B;
}
const p100 = (a, b) => `${Math.round(100 * a / (b || 1))} %`;
for (const [eq, nom] of [['A', 'la main'], ['B', 'l\'IA']]) {
  const c = C[eq];
  informer(`${nom}, par match`, `${(c.touche / MATCHS).toFixed(1)} sur le porteur, ${(c.ailleurs / MATCHS).toFixed(1)} ailleurs ; renverse ${p100(c.fort, c.touche)}, fait perdre la rondelle ${p100(c.perd, c.touche)}, la reprend ${p100(c.prend, c.touche)}`);
}
informer('au sommaire, par match', `${(compte.A / MATCHS).toFixed(1)} à ${(compte.B / MATCHS).toFixed(1)}`);
informer('buts, possession de la main', `${(buts[0] / MATCHS).toFixed(1)} à ${(buts[1] / MATCHS).toFixed(1)} ; ${p100(poss[0], poss[0] + poss[1])}`);
exiger('la main frappe assez pour que ça se mesure', C.A.touche >= 5 * MATCHS, `${C.A.touche} charges`);
verdict('Ce que valent les mises en échec');
