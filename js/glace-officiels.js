/*
 * LES OFFICIELS DE SUR GLACE (JP, 25 déc. 2026 : *arbitres et juges de lignes réaliste* ; docs/decisions.md) : deux juges de lignes à leurs lignes
 * bleues, un arbitre qui suit le jeu et, depuis 1999-2000, un deuxième qui reste à l'autre bout. Au sifflet, le juge de lignes le plus près
 * va chercher la rondelle, la porte au point de la mise en jeu, la laisse tomber et retourne à sa ligne.
 * Du dessin seulement : ils ne sont jamais des corps du moteur, qui n'en sait rien. Pur, sans dé — `check_officiels`.
 */
import { L, W, COIN, BLEUE, LIGNE_BUT } from './physique.js';

const O = { vite: 7, reprise: 2.6, bord: 1.4, place: 2.2, point: 1.15, prise: 0.7, ligne: 0.6 };   // m/s, 1/s, m de la bande, m entre lui et un joueur, m du point, m, m
const X = L / 2, Y = W / 2, borne = (v, m) => Math.max(-m, Math.min(m, v));
/* Dans la glace arrondie, à `O.bord` m de la bande. */
function dedans(p) {
  const r = COIN - O.bord, ex = Math.abs(p.x) - (X - COIN), ey = Math.abs(p.y) - (Y - COIN), d = Math.hypot(ex, ey);
  if (ex > 0 && ey > 0) { if (d > r) { p.x = Math.sign(p.x) * (X - COIN + ex / d * r); p.y = Math.sign(p.y) * (Y - COIN + ey / d * r); } return p; }
  p.x = borne(p.x, X - O.bord); p.y = borne(p.y, Y - O.bord);
  return p;
}
/* Ceux du match : `annee`, « 1984-85 ». */
export function lesOfficiels(annee) {
  const un = (role, x, y, plus) => ({ role, x, y, vx: 0, vy: 0, cap: y > 0 ? -Math.PI / 2 : Math.PI / 2, vitesse: 0, ...plus });
  return [un('arbitre', -7, Y - 3, { cote: 1, bout: 0 }), ...(annee >= '1999' ? [un('arbitre', 12, 3 - Y, { cote: -1, bout: 1 })] : []),
    un('juge', -BLEUE - O.ligne, 1.6 - Y, { ligne: -1, cote: -1 }), un('juge', BLEUE + O.ligne, Y - 1.6, { ligne: 1, cote: 1 })];
}
/* Où chacun veut être. `m` : { rondelle, arret : { point } ou null, mej : { point } ou null, porteur : le juge qui a la rondelle }. */
function placeVoulue(o, m) {
  const R = m.rondelle, P = (m.mej || m.arret)?.point;
  if (o === m.porteur && P) {
    if (!o.tient && !m.mej) return { x: R.x, y: R.y };
    return { x: P.x, y: P.y + (P.y > 0 ? 1 : -1) * O.point };   // entre les deux centres, du côté de la bande
  }
  if (o.role === 'juge') {
    // à sa ligne ; le jeu dans l'autre zone, il monte jusqu'au centre pour lire le dégagement
    const loin = R.x * o.ligne < -BLEUE && !P;
    return { x: o.ligne * (loin ? 2.5 : BLEUE + O.ligne), y: o.cote * (Y - 1.6) };
  }
  if (P) return { x: P.x + (Math.abs(P.x) > BLEUE ? -Math.sign(P.x) * 4 : 5 * (o.bout ? 1 : -1)), y: (P.y > 0 ? -1 : 1) * (o.bout ? Y - 2 : Math.max(2, Y - 5)) };
  // en zone, l'arbitre du bas de la patinoire est à la ligne de but, du bord opposé à la rondelle ; ailleurs, il suit de derrière
  const s = Math.sign(R.x) || 1, fond = Math.abs(R.x) > BLEUE;
  if (o.bout) return { x: borne(R.x - s * 17, LIGNE_BUT - 3), y: o.cote * (Y - 2) };
  return { x: fond ? s * Math.min(LIGNE_BUT - 0.5, Math.abs(R.x) + 4) : R.x - 6 * s, y: o.cote * (Y - 2) };
}
/*
 * Un pas de `dt` s : ils patinent, avec de l'élan, contournent les joueurs, regardent la rondelle une fois rendus. `corps` : les joueurs et les
 * gardiens. Rend le juge qui tient la rondelle, ou null : elle est dans sa main, pas sur la glace.
 */
export function menerLesOfficiels(l, { rondelle, arret, mej }, corps, dt) {
  if (!l || !(dt > 0)) return null;
  dt = Math.min(dt, 0.05);
  const point = (mej || arret)?.point, juges = l.filter(o => o.role === 'juge');
  if (point && !l.some(o => o.va)) juges.reduce((a, b) => (Math.abs(b.x - point.x) < Math.abs(a.x - point.x) ? b : a)).va = true;
  if (!point) for (const o of l) { o.va = false; o.tient = false; }
  const porteur = l.find(o => o.va) || null;
  for (const o of l) {
    if (o.role === 'arbitre' && !o.bout && !point && Math.abs(rondelle.x) < BLEUE && rondelle.y * o.cote > 5) o.cote = -o.cote;   // il change de bord au centre, quand la rondelle vient sur lui
    const c = dedans(placeVoulue(o, { rondelle, arret, mej, porteur })), dx = c.x - o.x, dy = c.y - o.y, d = Math.hypot(dx, dy) || 1e-9, v = Math.min(O.vite, d * 1.8);
    let ax = dx / d * v, ay = dy / d * v;
    if (!(o === porteur && d < 2.5)) for (const q of [...corps, ...l]) {
      if (q === o) continue;
      const ex = o.x - q.x, ey = o.y - q.y, e = Math.hypot(ex, ey) || 1e-9;
      if (e < O.place) { const k = 4.5 * (1 - e / O.place) / e; ax += (ex - ey * 0.5) * k; ay += (ey + ex * 0.5) * k; }
    }
    const k = Math.min(1, O.reprise * dt); o.vx += (ax - o.vx) * k; o.vy += (ay - o.vy) * k;
    const s = Math.hypot(o.vx, o.vy); if (s > O.vite) { o.vx *= O.vite / s; o.vy *= O.vite / s; }
    const x = o.x, y = o.y; o.x += o.vx * dt; o.y += o.vy * dt; dedans(o);
    o.vitesse = Math.hypot(o.x - x, o.y - y) / dt;
    if (o === porteur && !mej && Math.hypot(rondelle.x - o.x, rondelle.y - o.y) < O.prise + 0.2) o.tient = true;
    // il file, il regarde où il va ; rendu, il regarde le jeu (celui de la mise en jeu, le point)
    const vers = o.vitesse > 1.2 ? Math.atan2(o.vy, o.vx) : Math.atan2((point && porteur === o ? point.y : rondelle.y) - o.y, (point && porteur === o ? point.x : rondelle.x) - o.x);
    const e = Math.atan2(Math.sin(vers - o.cap), Math.cos(vers - o.cap)); o.cap += e * Math.min(1, 7 * dt);
  }
  return !mej && porteur?.tient ? porteur : null;
}
/* Rendus d'un coup, l'image cachée par une coupe : assez de pas pour que chacun soit à sa place. */
export function rendreLesOfficiels(l, m, corps) { for (let i = 0; i < 600; i++) menerLesOfficiels(l, m, corps, 1 / 30); }
