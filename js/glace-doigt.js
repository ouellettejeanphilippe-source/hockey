/*
 * LE DOIGT PLUS JUSTE (JP, 24 déc. 2026 : *améliorer les contrôles gestes et sur écran*). Pur : rien du DOM, rien du moteur.
 *
 *   LE BÂTON SUIT LE POUCE   son centre restait où le pouce s'était posé : glissé 120 px plus loin, il fallait en revenir 120
 *                            avant de tourner. Passé `mou` px du bord, l'anneau se fait tirer : revenir de quelques pixels tourne.
 *   LE GESTE VISE OÙ LE DOIGT FILE   lever le doigt visait où pointait le bâton, le patin donc ; un coup de doigt vers le coin
 *                            opposé partait tout droit. Au-dessus de `vite` px/ms sur `course` px au moins, c'est sa course qui vise.
 *   LE DEUXIÈME DOIGT GLISSÉ   à une main : en travers de ta course, la feinte de ce côté, sans attendre qu'il se lève ; dans
 *                            ta course, le geste habituel, visé par lui.
 */
export const DOIGT = { rayon: 48, mou: 6, fenetre: 100, vite: 0.35, course: 14, feinte: 26, travers: 0.6 };
export function suivreLePouce(d) {
  const dx = d.x - d.x0, dy = d.y - d.y0, m = Math.hypot(dx, dy), trop = m - DOIGT.rayon - DOIGT.mou;
  if (trop > 0) { d.x0 += dx / m * trop; d.y0 += dy / m * trop; }
}
/* La course du doigt juste avant `fin` { t, x, y } : { x, y } unitaire à l'écran s'il file, et sa vitesse en px/ms. */
export function courseDuDoigt(trace, fin) {
  const d0 = trace.find(q => fin.t - q.t <= DOIGT.fenetre) || trace[trace.length - 1];
  const dx = fin.x - d0.x, dy = fin.y - d0.y, m = Math.hypot(dx, dy), vitesse = m / Math.max(1, fin.t - d0.t);
  return { vitesse, vers: m >= DOIGT.course && vitesse >= DOIGT.vite ? { x: dx / m, y: dy / m } : null };
}
/* Où vise un geste : la course du doigt s'il file, sinon le bâton, sinon nulle part (null). À l'écran, unitaire. */
export function viser(baton, trace, fin) {
  const bx = baton.x - baton.x0, by = baton.y - baton.y0, m = Math.hypot(bx, by);
  return courseDuDoigt(trace, fin).vers || (m > 0.3 * DOIGT.rayon ? { x: bx / m, y: by / m } : null);
}
/* Le deuxième doigt a glissé en travers de la course (`cap` : son cap à l'écran, unitaire) : la feinte, de ce côté ; sinon null. */
export function feinteDuDoigt(trace, cap) {
  const a = trace[0], b = trace[trace.length - 1], dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy);
  if (m < DOIGT.feinte || Math.abs(cap.x * dy - cap.y * dx) / m < DOIGT.travers) return null;
  return { x: dx / m, y: dy / m };
}
