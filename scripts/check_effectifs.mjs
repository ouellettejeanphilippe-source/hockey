/*
 * SUR GLACE — L'ALIGNEMENT D'UN VRAI MATCH SE JUGE (20 déc. 2026 ; JP, sur carte : *4 trios, 3 paires, 2 gardiens* et
 * *unités spéciales*). Deux vrais clubs complets (scripts/lib/clubs_glace.mjs), l'IA contre l'IA :
 *
 *   l'alignement     quatre trios, trois paires, un auxiliaire et des unités par club (5 en avantage, 4 en désavantage) ;
 *   les unités       à chaque mise en jeu en avantage numérique, ceux qui sont sur la glace sont l'unité d'avantage en
 *                    poste (moins ses punis) ; en désavantage, celle du désavantage. Après son propre
 *                    dégagement refusé, le club garde les joueurs du lancer, même en avantage ;
 *   la relève        un partant de l'IA qui a accordé `RELEVE.buts` buts à moins de `RELEVE.pct` d'arrêts en 1re période
 *                    sort au prochain arrêt : l'auxiliaire est au filet, ses arrêts et ses buts à lui ;
 *   les vraies positions (JP, 23 déc. 2026 : *Joueurs à leurs vraies positions*) : sur tous les clubs-saisons, la part des
 *                    habillés hors de leur position (`getPositionPenalty`) ; à la mise en jeu, le défenseur de gauche à gauche ;
 *   le temps de glace  sur quatre matchs, le 4e trio et la 3e paire jouent moins que les autres, mais jouent (`ROTATION`).
 *
 *   node scripts/check_effectifs.mjs      (vingt secondes)
 */
import { exiger, borne, informer, verdict } from './verdict.mjs';
import { shard, SAISONS } from './lib/shards.mjs';
import { clubDeGlace, habilleUnMatch } from './lib/clubs_glace.mjs';
import { nouveauMatch, avancer, surGlace, droitSurGlace, penalisesDe, RELEVE } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { copieDeJoueur, getPositionPenalty } from '../js/sim.js';
import { alignementDeGlace } from '../js/cotes-sur-100.js';

const DT = 1 / 60;
const club = (saison, tag) => { const e = shard(saison); return clubDeGlace(tag, e.byTeam[tag], e.players); };
const A = club('1984-85', 'EDM'), B = club('1976-77', 'MTL');
exiger('un club complet : 12 avants en 4 trios, 6 défenseurs en 3 paires, un auxiliaire, 2 unités d\'avantage de 5 et 2 de désavantage de 4',
  A.patineurs.filter(p => p.poste !== 'D').length === 12 && Math.max(...A.patineurs.map(p => p.ligne)) === 3 && A.patineurs.filter(p => p.poste === 'D').length === 6 && !!A.auxiliaire
  && A.unites.an.length === 2 && A.unites.an.every(u => u.length === 5) && A.unites.dn.length === 2 && A.unites.dn.every(u => u.length === 4),
  `${A.patineurs.length} patineurs, ${A.unites.an.map(u => u.length).join('+')} en avantage, ${A.unites.dn.map(u => u.length).join('+')} en désavantage`);

// LES VRAIES POSITIONS, sur tous les clubs-saisons (avant le 24 déc. 2026 : AG 29 %, C 17 %, AD 39 %, DG 22 %, DD 35 %). Ce qui
// reste vient des clubs qui n'ont pas assez d'ailiers droits ou de droitiers en défense.
{
  const hors = { AG: 0, C: 0, AD: 0, DG: 0, DD: 0 }, mis = { ...hors };
  const lire = (p, role) => { mis[role]++; if (getPositionPenalty(p, { group: role[0] === 'D' ? 'D' : 'F', role }) > 0) hors[role]++; };
  for (const s of SAISONS) for (const pool of Object.values(shard(s).byTeam)) {
    if (!habilleUnMatch(pool)) continue;
    const al = alignementDeGlace(pool.map(copieDeJoueur));
    al.trios.forEach(t => t.forEach((p, i) => lire(p, ['AG', 'C', 'AD'][i])));
    al.paires.forEach(t => t.forEach((p, i) => lire(p, ['DG', 'DD'][i])));
  }
  for (const [role, max] of [['AG', 0.08], ['C', 0.03], ['AD', 0.14], ['DG', 0.04], ['DD', 0.1]]) borne(`hors de sa position, les ${role} de tous les clubs`, hors[role] / mis[role], 0, max);
}

// LES UNITÉS, sur quatre matchs au moins (jusqu'à douze, tant qu'aucune punition n'a donné deux mises en jeu à forces inégales :
// le 20 déc. 2026, les quatre premiers matchs n'en avaient plus aucune) : chaque mise en jeu jouée à forces inégales
let vues = 0, fautes = [], paires = 0, croisees = 0, imposes = 0;
const tg = { F: [0, 0, 0, 0], D: [0, 0, 0] };
let g = 0;
for (; g < 4 || (vues < 2 && g < 12); g++) {
  const e = nouveauMatch({ graine: `effectifs-${g}`, A, B, periode: 120, humain: null, ia: decisionIA });
  let mej = null, k = 0, dernier = null, auLancer = [];
  while (!e.match.fini && k++ < 120 * 60 * 20) {
    avancer(e, {}, DT);
    const d = e.rondelle.dernier;
    if (d?.lance && d !== dernier) {
      dernier = d;
      auLancer = surGlace(e, d.equipe).map(p => p.id);
    }
    if (e.mej && e.mej !== mej && !e.match.fusillade && !(e.match.prolongation && !e.match.series)) {
      mej = e.mej;
      for (const eq of ['A', 'B']) {
        const D = surGlace(e, eq).filter(s => s.poste === 'D'), gauche = D.find(s => s.cote === 'DG'), droite = D.find(s => s.cote === 'DD'), a = e.equipes[eq].attaque;
        if (D.length === 2 && gauche && droite) { paires++; if (gauche.y * a >= droite.y * a) croisees++; }
        const nous = penalisesDe(e, eq), eux = penalisesDe(e, eq === 'A' ? 'B' : 'A');
        if (nous === eux || e.gardiens.find(x => x.equipe === eq).retire) continue;
        const E = e.equipes[eq], genre = eux > nous ? 'an' : 'dn', boxe = new Set(e.match.penalites.map(p => p.id));
        const unite = E.unites[genre][E.enPoste[genre]].filter(id => !boxe.has(id));
        const sur = surGlace(e, eq).map(s => s.id);
        if (mej.fautif === eq) {
          // Comparer aux présences observées dans le match, indépendamment
          // de la liste que le moteur a conservée pour la remise.
          imposes++;
          if (dernier?.equipe !== eq || sur.length !== droitSurGlace(e, eq) || !sur.every(id => auLancer.includes(id)))
            fautes.push(`${eq} : dégagement refusé, ${auLancer} au lancer, ${sur} à la remise`);
          continue;
        }
        vues++;
        if (!unite.every(id => sur.includes(id))) fautes.push(`${eq} ${genre} : ${sur.length} sur la glace, ${unite.filter(id => !sur.includes(id)).length} de l'unité au banc`);
      }
    }
  }
  for (const p of e.patineurs) tg[p.poste === 'D' ? 'D' : 'F'][p.ligne] += p.stats.tg;
}
exiger('à forces inégales, unité spéciale à la remise ou mêmes joueurs après son dégagement refusé', vues > 0 && !fautes.length, `unités : ${vues}, alignements imposés : ${imposes}${fautes.length ? ` ; ${fautes.slice(0, 3).join(' ; ')}` : ''}`);
exiger('à la mise en jeu, le défenseur de gauche est à gauche, celui de droite à droite', paires > 0 && !croisees, `${croisees} paires croisées sur ${paires}`);
const part = L => { const t = L.reduce((a, x) => a + x, 0) || 1; return L.map(x => x / t); };
const pF = part(tg.F), pD = part(tg.D);
informer(`le temps de glace : les trios, les paires (${g} matchs)`, `${pF.map(x => `${Math.round(100 * x)} %`).join(' · ')} ; ${pD.map(x => `${Math.round(100 * x)} %`).join(' · ')}`);
borne('le 4e trio joue, moins que les trois autres (part du temps des avants)', pF[3], 0.08, Math.min(...pF.slice(0, 3)));
borne('la 3e paire joue, moins que les deux autres (part du temps des défenseurs)', pD[2], 0.15, Math.min(...pD.slice(0, 2)));

// LA RELÈVE : le partant de B (l'IA) a accordé trois buts sur quatre tirs ; au prochain arrêt, l'auxiliaire entre
{
  const e = nouveauMatch({ graine: 'releve', A, B, periode: 120, humain: null, ia: decisionIA });
  for (let k = 0; k < 120; k++) avancer(e, {}, DT);
  const Gd = e.gardiens.find(x => x.equipe === 'B'), partant = Gd.nom, aux = e.equipes.B.auxiliaire.nom;
  Object.assign(Gd, { contre: RELEVE.buts, arrets: 1 });
  let k = 0, vu = false;
  while (!vu && k++ < 120 * 60 * 3) { avancer(e, {}, DT); vu = !!e.mej && e.equipes.B.releve; }
  exiger('la relève : après un mauvais début, l\'IA envoie l\'auxiliaire au filet au prochain arrêt de jeu, et le partant au banc avec ses chiffres',
    vu && Gd.nom === aux && e.equipes.B.auxiliaire.nom === partant && e.equipes.B.auxiliaire.contre >= RELEVE.buts && Gd.contre === 0,
    `${partant} (${e.equipes.B.auxiliaire.contre} buts, le but qui a arrêté le jeu compris s'il y en a un) → ${Gd.nom} au filet`);
}
verdict('Sur glace — l\'alignement d\'un vrai match');
