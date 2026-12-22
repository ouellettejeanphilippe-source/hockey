import { nouveauMatch, avancer, surGlace, parametresDuPatineur, parametresDuGardien, BLEUE } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { joueurHumain } from './lib/joueur_glace.mjs';
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 14, poidsLb: 210 }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });
const P = {}; let pas = 0, presse = 0, uMoi = 0, nSurGlace = 0;
for (let g = 0; g < 8; g++) {
  const e = nouveauMatch({ graine: `arcade-${g}`, A: club('TOI', 100), B: club('EUX', 200), periode: 120, humain: 'A', ia: decisionIA });
  const robot = joueurHumain(`humain-${g}`, process.env.HUMAIN || 'patient');
  let depuis = null;
  for (let k = 0; !e.match.fini && k < 120 * 60 * 25; k++) {
    avancer(e, robot(e, 'A'), 1 / 120);
    const a = e.equipes.A.attaque, R = e.rondelle, p = R.porteur ? e.patineurs.find(s => s.id === R.porteur) : null;
    const moi = e.enJeu && !e.arret && !e.mej && p && p.id === e.controles.A && p.x * a > BLEUE;
    depuis = moi ? (depuis ?? e.t) : null;
    if (!moi || k % 12 || e.t - depuis < 1) continue;
    pas++; uMoi += p.x * a; if (surGlace(e, 'B').some(o => Math.hypot(o.x - p.x, o.y - p.y) < 2)) presse++;
    const L = surGlace(e, 'A'); nSurGlace += L.length;
    for (const s of L) {
      if (s === p) continue;
      const q = P[s.poste === 'D' ? 'D' : 'F'] || (P[s.poste === 'D' ? 'D' : 'F'] = { n: 0, u: 0, dedans: 0, banc: 0 });
      q.n++; q.u += s.x * a; if (s.x * a > BLEUE) q.dedans++; if (s.memo && s.memo.banc) q.banc++;
    }
  }
}
console.log('pas', pas, 'moi u moyen', (uMoi / pas).toFixed(1), 'pressé à 2 m', (presse / pas * 100).toFixed(0) + ' %', 'sur la glace', (nSurGlace / pas).toFixed(2));
for (const [k, q] of Object.entries(P)) console.log(k, 'par pas', (q.n / pas).toFixed(2), 'u moyen', (q.u / q.n).toFixed(1), 'dans la zone', (q.dedans / q.n * 100).toFixed(0) + ' %', 'au banc', (q.banc / q.n * 100).toFixed(0) + ' %');
