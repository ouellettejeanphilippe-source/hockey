import { nouveauMatch, avancer, surGlace, parametresDuPatineur, parametresDuGardien, BLEUE } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { joueurHumain } from './lib/joueur_glace.mjs';
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + i, nom: `${tag} ${poste}`, poste, ligne: 0, p: parametresDuPatineur() })),
  ...[0, 1].map(i => ({ id: k0 + 20 + i, nom: `${tag} D${i}`, poste: 'D', ligne: 0, p: parametresDuPatineur() })),
], gardien: { nom: `${tag} G`, p: parametresDuGardien() } });
const cas = {};
for (let g = 0; g < 20; g++) {
  const e = nouveauMatch({ graine: `arcade-${g}`, A: club('TOI', 100), B: club('EUX', 200), periode: 120, humain: 'A', ia: decisionIA });
  const robot = joueurHumain(`humain-${g}`), hist = [];
  for (let k = 0; !e.match.fini && k < 120 * 60 * 25; k++) {
    const ev = avancer(e, robot(e, 'A'), 1 / 120);
    const a = e.equipes.A.attaque, R = e.rondelle, p = R.porteur ? e.patineurs.find(s => s.id === R.porteur) : null;
    if (k % 6 === 0) { hist.push({ t: e.t, rx: R.x * a, p: p ? (p.id === e.controles.A ? 'moi' : p.equipe === 'A' ? 'nous' : 'eux') : 'libre', nous: Object.fromEntries(surGlace(e, 'A').map(s => [s.id, +(s.x * a).toFixed(1)])) }); if (hist.length > 30) hist.shift(); }
    for (const v of ev) if (v.type === 'horsjeu' && v.equipe === 'A' && v.qui !== e.controles.A) {
      const f = e.patineurs.find(s => s.id === v.qui);
      // le fautif était-il dans la zone quand la rondelle y était déjà, avant (il n'en est pas ressorti) ?
      const vu = hist.map(h => `${h.t.toFixed(1)}:R${h.rx.toFixed(1)}/${h.p}/F${h.nous[v.qui]}`);
      const avant = hist.some(h => h.rx > BLEUE) ? 'rondelle déjà entrée dans les 3 s' : 'jamais entrée';
      const genre = `${f.poste} ${avant}`;
      cas[genre] = (cas[genre] || 0) + 1;
      if ((cas[genre] || 0) <= 2) console.log(genre, '|', vu.filter((_, i) => i % 3 === 0).join(' '));
    }
  }
}
console.log(cas);
