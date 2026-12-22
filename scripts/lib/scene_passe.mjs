/*
 * UNE PASSE RÉGLÉE (check_passe) : toi au centre, immobile, la rondelle sur ta lame ; ton receveur lancé à `v` m/s, à `d` m,
 * sa course à `theta` degrés de la ligne de la passe (0 : il s'éloigne dans ton sens ; 90 : en travers ; 180 : il vient vers
 * toi). Les autres sont loin. Ton pouce pointe le receveur, tu passes, puis le pouce reste figé pendant le vol (un vrai pouce ne
 * va pas chercher la rondelle). Le receveur garde sa course jusqu'au départ de la passe. Rend, ou `null` si la passe n'est pas
 * partie : `pres` (au plus près de sa palette pendant le vol, m), `devant` (là, devant + ou derrière - elle sur sa course),
 * `recue`, `dos` (où elle était sur son axe, du corps, à l'image d'avant la prise ; < 0 : derrière lui), `nette` (prise sans
 * perdre plus de 20 % de sa vitesse ni tourner de plus de 45°).
 */
import { nouveauMatch, avancer, surGlace, parametresDuPatineur, parametresDuGardien, lame } from '../../js/physique.js';
import { decisionIA } from '../../js/glace-ia.js';

const hyp = Math.hypot, PAS = 1 / 120;
const club = (tag, k0, jeu) => ({ nom: tag, tag, patineurs: [
  ...['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + i, nom: `${tag} ${poste}`, poste, ligne: 0, p: parametresDuPatineur(poste === 'C' ? { jeu } : {}) })),
  ...[0, 1].map(i => ({ id: k0 + 20 + i, nom: `${tag} D${i}`, poste: 'D', ligne: 0, p: parametresDuPatineur() })),
], gardien: { nom: `${tag} G`, p: parametresDuGardien() } });

export function scenePasse({ theta, d, v, graine = 0, jeu = 10 }) {
  const e = nouveauMatch({ graine: `sc-${theta}-${d}-${v}-${graine}`, A: club('TOI', 100, jeu), B: club('EUX', 200, 10), periode: 120, humain: 'A', ia: decisionIA });
  for (let t = 0; t < 10 && (e.mej || e.arret || !e.enJeu); t += PAS) avancer(e, {}, PAS);
  const a = e.equipes.A.attaque, A = surGlace(e, 'A'), B = surGlace(e, 'B');
  const P = A.find(s => s.poste === 'C'), Rc = A.find(s => s.poste === 'AG');
  const dirP = a > 0 ? Math.PI : 0, course = dirP + theta * Math.PI / 180;
  A.forEach((s, i) => Object.assign(s, { x: a * 20, y: -9 + 4 * i, vx: 0, vy: 0, cap: 0, priseT: -10 }));
  B.forEach((s, i) => Object.assign(s, { x: a * 24, y: -9 + 4 * i, vx: 0, vy: 0, cap: 0, priseT: -10 }));
  const P0 = { x: a * 4, y: 0, vx: 0, vy: 0, cap: dirP };
  const R0 = { x: P0.x + Math.cos(dirP) * d, y: 0, vx: Math.cos(course) * v, vy: Math.sin(course) * v, cap: course };
  Object.assign(P, P0); Object.assign(Rc, R0);
  const lm = lame(P);
  Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, z: 0, vz: 0, porteur: P.id, dernier: { equipe: 'A', id: P.id, t: e.t }, passeDe: null, passeVers: null });
  e.controles.A = P.id;
  const bx = Rc.x - P.x, by = Rc.y - P.y, bn = hyp(bx, by), pouce = { x: bx / bn, y: by / bn };
  let parti = false, essais = 0, pres = null, cap0 = 0, v0 = 0, avant = null;
  for (let k = 0; k < 480; k++) {
    if (!parti) { Object.assign(Rc, R0); Object.assign(P, P0); const l = lame(P); Object.assign(e.rondelle, { x: l.x, y: l.y, vx: 0, vy: 0 }); }
    const ev = avancer(e, { [e.controles.A]: { ...pouce, passe: !parti && essais % 2 === 0 } }, PAS);
    if (!parti) {
      if (ev.some(x => x.type === 'passe')) { parti = true; cap0 = Rc.cap; v0 = hyp(Rc.vx, Rc.vy); }
      else if (++essais > 60 || e.rondelle.porteur !== P.id) return null;
      else continue;
    }
    const R = e.rondelle;
    if (R.porteur) {
      if (R.porteur !== Rc.id) return { pres: pres?.d ?? NaN, devant: pres?.devant ?? NaN, recue: false };
      const tourne = Math.abs(Math.atan2(Math.sin(Rc.cap - cap0), Math.cos(Rc.cap - cap0)));
      return { pres: pres?.d ?? NaN, devant: pres?.devant ?? NaN, recue: true, dos: avant ?? 0, nette: hyp(Rc.vx, Rc.vy) >= 0.8 * v0 && tourne < Math.PI / 4 };
    }
    if (ev.some(x => ['arret', 'but', 'gel', 'horsjeu', 'degagement', 'vitre'].includes(x.type))) break;
    const pal = lame(Rc), dp = hyp(R.x - pal.x, R.y - pal.y), vv = hyp(Rc.vx, Rc.vy) || 1;
    if (!pres || dp < pres.d) pres = { d: dp, devant: ((R.x - pal.x) * Rc.vx + (R.y - pal.y) * Rc.vy) / vv };
    avant = (R.x - Rc.x) * Math.cos(Rc.cap) + (R.y - Rc.y) * Math.sin(Rc.cap);
  }
  return { pres: pres?.d ?? NaN, devant: pres?.devant ?? NaN, recue: false };
}
