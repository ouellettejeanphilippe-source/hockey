import { nouveauMatch, avancer, surGlace, parametresDuPatineur, parametresDuGardien, BLEUE } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { joueurHumain } from './lib/joueur_glace.mjs';
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + i, nom: `${tag} ${poste}`, poste, ligne: 0, p: parametresDuPatineur() })),
  ...[0, 1].map(i => ({ id: k0 + 20 + i, nom: `${tag} D${i}`, poste: 'D', ligne: 0, p: parametresDuPatineur() })),
], gardien: { nom: `${tag} G`, p: parametresDuGardien() } });
// à l'entrée (le porteur passe la bleue) : l'écart de chaque avant coéquipier au porteur (u), sa vitesse vers la zone ;
// d'où venait la possession (u de la prise)
const H = { moi: [], ia: [] }, prise = { moi: [], ia: [] };
for (let g = 0; g < 10; g++) {
  const e = nouveauMatch({ graine: `arcade-${g}`, A: club('TOI', 100), B: club('EUX', 200), periode: 120, humain: 'A', ia: decisionIA });
  const robot = joueurHumain(`humain-${g}`);
  let avant = {}, pris = {};
  for (let k = 0; !e.match.fini && k < 120 * 60 * 25; k++) {
    avancer(e, robot(e, 'A'), 1 / 120);
    const R = e.rondelle, p = R.porteur ? e.patineurs.find(s => s.id === R.porteur) : null;
    if (!p || !e.enJeu) { avant = {}; continue; }
    const a = e.equipes[p.equipe].attaque, u = p.x * a, cle = p.id === e.controles.A ? 'moi' : p.equipe === 'B' ? 'ia' : null;
    if (!cle) { avant = {}; continue; }
    if (pris.id !== p.id) pris = { id: p.id, u };
    if (avant.id === p.id && avant.u <= BLEUE && u > BLEUE) {
      prise[cle].push(pris.u);
      for (const s of surGlace(e, p.equipe)) if (s !== p && s.poste !== 'D') H[cle].push([s.x * a - u, s.vx * a]);
    }
    avant = { id: p.id, u };
  }
}
for (const c of ['moi', 'ia']) {
  const l = H[c], n = l.length, q = x => l.filter(([d]) => d >= x[0] && d < x[1]).length / n;
  const pr = prise[c].sort((x, y) => x - y);
  console.log(c, 'entrées', prise[c].length, '| la prise : médiane', pr[pr.length >> 1].toFixed(1), 'm, chez nous', (pr.filter(x => x < -BLEUE).length / pr.length * 100).toFixed(0) + ' %',
    '| avants : écart au porteur <-10', (q([-99, -10]) * 100).toFixed(0), '% ; -10..-4', (q([-10, -4]) * 100).toFixed(0), '% ; -4..0', (q([-4, 0]) * 100).toFixed(0), '% ; devant', (q([0, 99]) * 100).toFixed(0), '% ; vitesse moy', (l.reduce((t, x) => t + x[1], 0) / n).toFixed(1));
}
