/*
 * LA RONDELLE NE SAUTE PAS (JP, 2 janv. 2027 : « La puck se teleporte, pis le magnétisme wdt weird »). Des matchs simulés, pas par pas :
 *   1. personne ne tire, et elle ne prend pas la vitesse d'un tir : la lame en garde la renvoyait parfois à des milliers de m/s ;
 *   2. libre, elle ne change pas de place sans que sa vitesse le dise (un corps qu'elle longe la poussait de 15 cm d'un coup) ;
 *   3. prise au bout du bâton, c'est la lame qui va la chercher : elle ne courbe pas vers lui avant d'être touchée.
 */
import { shard } from './lib/shards.mjs';
import { clubDeGlace } from './lib/clubs_glace.mjs';
import { nouveauMatch, avancer, lame } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { borne, verdict } from './verdict.mjs';

const MATCHS = Number(process.env.MATCHS) || 4, PAS = 1 / 120, E = shard('1995-96'), club = t => clubDeGlace(t, E.byTeam[t], E.players);
let vite = 0, sauts = 0;
const courbes = [];
for (let g = 0; g < MATCHS; g++) {
  const m = nouveauMatch({ graine: 'saut' + g, A: club('WIN'), B: club('LAK'), periode: 60, humain: 'A', ia: decisionIA });
  let courbe = null;
  for (let t = 0; t < 400 && !m.match.fini; t += PAS) {
    const R = m.rondelle, x = R.x, y = R.y, vx = R.vx, vy = R.vy, avant = R.porteur, ev = avancer(m, {}, PAS);
    if (m.mej || m.arret) { courbe = null; continue; }
    if (!ev.some(e => e.type === 'tir')) vite = Math.max(vite, Math.hypot(R.vx, R.vy) - Math.hypot(vx, vy));
    if (!ev.length && !avant && !R.porteur && Math.hypot(R.x - x - (vx + R.vx) * PAS / 2, R.y - y - (vy + R.vy) * PAS / 2) > 0.08) sauts++;
    const s = R.porteur && R.porteur === avant && m.patineurs.find(q => q.id === R.porteur);
    if (!s) { courbe = null; continue; }
    if (s.tend) { const b = lame(s); courbe = (courbe || 0) + (Math.hypot(R.x - b.x, R.y - b.y) > 0.45 ? Math.hypot(R.vx - vx, R.vy - vy) : 0); } else if (courbe != null) { courbes.push(courbe); courbe = null; }
  }
}
courbes.sort((a, b) => a - b);
borne('Le plus de vitesse qu\'elle prend d\'un coup sans qu\'on tire', vite, 5, 45, ' m/s');
borne('Libre, ce qu\'elle saute sans raison, par match', sauts / MATCHS, 0, 20, ' fois');
borne('Prise au bout du bâton, ce qu\'elle courbe avant que la lame la touche (médiane)', courbes[courbes.length >> 1] ?? NaN, 0, 1, ' m/s');
verdict('check_glace_saut');
