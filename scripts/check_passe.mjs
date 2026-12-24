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
 *
 * Puis LA PASSE MENÉE, réglée (scripts/lib/scene_passe.mjs ; JP, 22 déc. 2026 : *Les passes doivent aller où le joueur va, pas
 * où il est, c'est pour ça que ça marche juste quand on passe vers un joueur qui va dans la direction de la passe*) : ton
 * receveur lancé à 3 et 7 m/s, à 6, 12 et 20 m, sa course en travers de la passe (90°) puis à contresens (180°), SCENE_GRAINES
 * graines par case. La visée seule d'abord, sans l'écart de la cote Passe (`PASSE.etale` à 0) :
 *
 *   en travers     reçues ; prises la rondelle à plus de 0,5 m derrière son corps (main 4.307.0 : toutes) ; au plus près de
 *                  sa palette, devant ou derrière elle (main : 2,3 m derrière, la portée de la passe tendue) ;
 *   à contresens   reçues ; prises à plus de 0,5 m derrière son corps (main : 4 cases sur 6, il se retournait).
 *
 * Et la cote Passe garde son effet : en travers, à 12 m et 7 m/s, un passeur de Jeu 4 s'écarte plus de la palette qu'un passeur
 * de Jeu 18 (avec `PASSE.etale`).
 *
 *   node scripts/check_passe.mjs     (PASSE_MATCHS, 24 par défaut, environ six minutes)
 */
import { borne, informer, verdict } from './verdict.mjs';
import { nouveauMatch, avancer, parametresDuPatineur, parametresDuGardien, recoitUnePasse, BLEUE } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { joueurHumain } from './lib/joueur_glace.mjs';
import { scenePasse } from './lib/scene_passe.mjs';
import { PASSE } from '../js/physique.js';

const N = +(process.env.PASSE_MATCHS || 24), PAS = 1 / 120;
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 14, poidsLb: 210 }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });
const hyp = Math.hypot;
let recues = 0, dos = 0, entrees = 0, entreesOk = 0, horsjeu = 0, coupees = 0, manquees = 0;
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
      else if (cur && ['but', 'gel', 'vitre', 'punition', 'periode', 'fin', 'degagement', 'arret'].includes(v.type)) { if (cur.entree) { entrees++; manquees++; } cur = null; }
    }
    if (!cur) continue;
    const m = cur.m;
    if (!R.porteur) { cur.dernier = (R.x - m.x) * Math.cos(m.cap) + (R.y - m.y) * Math.sin(m.cap); if (e.t - cur.t > 4) { if (cur.entree) { entrees++; manquees++; } cur = null; } continue; }
    const p = e.patineurs.find(q => q.id === R.porteur);
    if (p.id === m.id && cur.dernier != null) { recues++; if (cur.dernier < 0) dos++; }
    if (cur.entree) { entrees++; if (p.equipe === 'A') entreesOk++; else coupees++; }
    cur = null;
  }
}
informer(`${N} matchs au pouce figé : tes passes reçues par celui que tu vises ; tes passes d'entrée de zone (dont hors-jeu)`, `${recues} ; ${entrees} (${horsjeu})`);
borne('tes passes reçues avec la rondelle dans le dos de ton receveur (main 4.307.0 : 58 à 62 %)', dos / Math.max(1, recues), 0, 0.42);
borne('tes passes de la zone neutre vers leur zone, sifflées hors-jeu (main 4.307.0 : 12 à 16 %)', horsjeu / Math.max(1, entrees), 0, 0.09);
informer('tes passes de la zone neutre vers leur zone ratées : prises par eux (coupées, ou manquées puis ramassées) ; mortes ou arrêtées ; sifflées hors-jeu', `${Math.round(100 * coupees / Math.max(1, entrees))} % ; ${Math.round(100 * manquees / Math.max(1, entrees))} % ; ${Math.round(100 * horsjeu / Math.max(1, entrees))} %`);
informer('tes passes de la zone neutre vers leur zone, réussies (main 4.307.0 : 73 % sur 24 matchs ; de la neutre à la neutre : environ 80 %)', `${Math.round(100 * entreesOk / Math.max(1, entrees))} %`);

// LA PASSE MENÉE, RÉGLÉE
const SG = +(process.env.SCENE_GRAINES || 48), med = l => { const s = l.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const scenes = (theta, etale, { ds = [6, 12, 20], vs = [3, 7], jeu = 10, n = SG } = {}) => {
  const sauve = PASSE.etale; PASSE.etale = etale;
  const out = [];
  for (const d of ds) for (const v of vs) for (let g = 0; g < n; g++) { const r = scenePasse({ theta, d, v, graine: g, jeu }); if (r) out.push(r); }
  PASSE.etale = sauve;
  return out;
};
for (const [theta, nom] of [[90, 'en travers'], [180, 'à contresens']]) {
  const L = scenes(theta, 0), pris = L.filter(r => r.recue);
  informer(`${nom} (${theta}°), la visée seule : ${L.length} passes ; reçues ; nettes (sans ralentir ni se retourner) ; au plus près de sa palette, médiane (devant +)`,
    `${Math.round(100 * pris.length / Math.max(1, L.length))} % ; ${Math.round(100 * pris.filter(r => r.nette).length / Math.max(1, L.length))} % ; ${med(L.map(r => r.pres)).toFixed(2)} m (${med(L.map(r => r.devant)).toFixed(2)})`);
  borne(`${nom} : tes passes prises la rondelle à plus de 0,5 m dans le dos du receveur (main 4.307.0 : ${theta === 90 ? 'toutes' : 'environ la moitié'})`, pris.filter(r => r.dos < -0.5).length / Math.max(1, pris.length), 0, 0.05);
  borne(`${nom} : tes passes reçues (main 4.307.0 : ${theta === 90 ? '79' : '88'} %)`, pris.length / Math.max(1, L.length), 0.85, 1);
  if (theta === 90) borne('en travers : la rondelle au plus près de sa palette, devant ou derrière elle, en valeur absolue, médiane (main 4.307.0 : 2,3 m derrière)', Math.abs(med(L.map(r => r.devant))), 0, 0.8);
}
const ecartDe = jeu => { const L = scenes(90, PASSE.etale, { ds: [12], vs: [7], jeu, n: 4 * SG }); return { e: L.reduce((s, r) => s + (Number.isFinite(r.devant) ? Math.abs(r.devant) : 0), 0) / Math.max(1, L.length), r: L.filter(r => r.recue).length / Math.max(1, L.length) }; };
const bon = ecartDe(18), mauvais = ecartDe(4);
informer('la cote Passe, en travers à 12 m : écart moyen à la palette et passes reçues, Jeu 18 contre Jeu 4', `${bon.e.toFixed(2)} m, ${Math.round(100 * bon.r)} % · ${mauvais.e.toFixed(2)} m, ${Math.round(100 * mauvais.r)} %`);
borne('la cote Passe garde son effet : le passeur de Jeu 4 s\'écarte plus de la palette que celui de Jeu 18 (m)', mauvais.e - bon.e, 0.1, 99);
verdict('Sur glace - la passe au pouce');
