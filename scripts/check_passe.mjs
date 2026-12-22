/*
 * SUR GLACE - LA PASSE AU POUCE (JP, 22 déc. 2026, sur son Android, tel quel : *Les passes se ramassent toujours dans le dos du
 * joueur sauf si vers l'avant* et *Passer en zone offensive réussi jamais*). L'humain simulé (scripts/lib/joueur_glace.mjs, le
 * fonceur) tient ton club ; mais pendant le vol de sa passe, son pouce reste où il était - un vrai pouce ne va pas chercher la
 * rondelle (le robot, lui, patinait son receveur droit sur elle et cachait le défaut). On juge, sur PASSE_MATCHS matchs :
 *
 *   dans le dos    la part des passes que ton receveur visé prend avec la rondelle derrière son corps (dans son repère, au
 *                  dernier pas avant la prise) - main (4.307.0) : 58 à 62 % ; la cause : la passe visait son corps à 80 % de
 *                  sa course, ton pouce le faisait tourner sur la ligne de la passe, et sa lame la prenait à 2,3 m de tous les côtés ;
 *   l'entrée       de la zone neutre vers un receveur à moins de 4 m de leur bleue ou dedans : la part sifflée hors-jeu - main
 *                  (24 matchs) : 12 % (16 % sur 20 matchs de la sonde) ; la cause : la passe menait ton receveur au-delà de
 *                  la bleue, il y entrait avant elle. Sa réussite s'affiche : 73 % sur main et 75 % après sur 24 matchs, dans le
 *                  bruit - le robot la réussissait déjà ; c'est ton receveur que tu tiens qui la perdait.
 *
 *   node scripts/check_passe.mjs     (PASSE_MATCHS, 24 par défaut, environ six minutes)
 */
import { borne, informer, verdict } from './verdict.mjs';
import { nouveauMatch, avancer, parametresDuPatineur, parametresDuGardien, recoitUnePasse, BLEUE } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { joueurHumain } from './lib/joueur_glace.mjs';

const N = +(process.env.PASSE_MATCHS || 24), PAS = 1 / 120;
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 14, poidsLb: 210 }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });
const hyp = Math.hypot;
let recues = 0, dos = 0, entrees = 0, entreesOk = 0, horsjeu = 0;
for (let g = 0; g < N; g++) {
  const e = nouveauMatch({ graine: `passe-${g}`, A: club('TOI', 100), B: club('EUX', 200), periode: 120, humain: 'A', ia: decisionIA });
  const robot0 = joueurHumain(`pouce-${g}`, 'fonceur');
  let pouce = null, cur = null, k = 0;
  // le pouce figé : pendant le vol de ta passe, ton bâton reste où il était
  const robot = () => {
    const x = robot0(e, 'A'), ctl = e.controles.A, q = x[ctl], s = e.patineurs.find(p => p.id === ctl);
    if (!q) return x;
    if (s && recoitUnePasse(e, s) && pouce) return { [ctl]: { ...q, x: pouce.x, y: pouce.y } };
    if (e.rondelle.porteur === ctl) pouce = { x: q.x, y: q.y };
    return x;
  };
  while (!e.match.fini && k++ < 120 * 60 * 25) {
    const ctl = e.controles.A;
    const ev = avancer(e, robot(), PAS);
    const R = e.rondelle;
    for (const v of ev) {
      if (v.type === 'passe') {
        cur = null;
        const s = e.patineurs.find(p => p.id === v.qui), m = v.vers && e.patineurs.find(p => p.id === v.vers);
        if (!s || s.equipe !== 'A' || s.id !== ctl || !m || v.laissee) continue;
        const a = e.equipes.A.attaque;
        cur = { m, entree: Math.abs(s.x * a) <= BLEUE && m.x * a > BLEUE - 4, t: e.t, dernier: null };
      } else if (cur && (v.type === 'horsjeu' || v.type === 'horsjeuDiffere')) { if (cur.entree) { entrees++; horsjeu++; } cur = null; }
      else if (cur && ['but', 'gel', 'vitre', 'punition', 'periode', 'fin', 'degagement', 'arret'].includes(v.type)) { if (cur.entree) entrees++; cur = null; }
    }
    if (!cur) continue;
    const m = cur.m;
    if (!R.porteur) { cur.dernier = (R.x - m.x) * Math.cos(m.cap) + (R.y - m.y) * Math.sin(m.cap); if (e.t - cur.t > 4) { if (cur.entree) entrees++; cur = null; } continue; }
    const p = e.patineurs.find(q => q.id === R.porteur);
    if (p.id === m.id && cur.dernier != null) { recues++; if (cur.dernier < 0) dos++; }
    if (cur.entree) { entrees++; if (p.equipe === 'A') entreesOk++; }
    cur = null;
  }
}
informer(`${N} matchs au pouce figé : tes passes reçues par celui que tu vises ; tes passes d'entrée de zone (dont hors-jeu)`, `${recues} ; ${entrees} (${horsjeu})`);
borne('tes passes reçues avec la rondelle dans le dos de ton receveur (main 4.307.0 : 58 à 62 %)', dos / Math.max(1, recues), 0, 0.42);
borne('tes passes de la zone neutre vers leur zone, sifflées hors-jeu (main 4.307.0 : 12 à 16 %)', horsjeu / Math.max(1, entrees), 0, 0.09);
informer('tes passes de la zone neutre vers leur zone, réussies (main 4.307.0 : 73 % sur 24 matchs ; de la neutre à la neutre : environ 80 %)', `${Math.round(100 * entreesOk / Math.max(1, entrees))} %`);
verdict('Sur glace - la passe au pouce');
