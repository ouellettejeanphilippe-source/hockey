/*
 * LE DOIGT PLUS JUSTE (JP, 24 déc. 2026 : *améliorer les contrôles gestes et sur écran*). Pur : rien du DOM, rien du moteur.
 *
 *   LE BÂTON SUIT LE POUCE   son centre restait où le pouce s'était posé : glissé 120 px plus loin, il fallait en revenir 120
 *                            avant de tourner. Passé `mou` px du bord, l'anneau se fait tirer : revenir de quelques pixels tourne.
 *   LE GESTE VISE OÙ LE DOIGT FILE   lever le doigt visait où pointait le bâton, le patin donc ; un coup de doigt vers le coin
 *                            opposé partait tout droit. Au-dessus de `vite` px/ms sur `course` px au moins, c'est sa course qui vise.
 *   LE DEUXIÈME DOIGT GLISSÉ   à une main : en travers de ta course, la feinte de ce côté, sans attendre qu'il se lève ; dans
 *                            ta course, le geste habituel, visé par lui.
 *
 * À DEUX DOIGTS (JP, 24 déc. 2026 : *mode à deux doigts serait mieux*) : le pouce gauche patine, le droit fait les gestes. Toucher
 * passe ; sans la rondelle, glisser met en échec et tenir posé (`DROIT.tenir` ms) harponne, tant qu'il reste là ; à une main,
 * le deuxième doigt tenu fait pareil (JP, 28 déc. 2026 ; `tenirLeHarpon`, js/sur-glace.js).
 *
 * LE BÂTON DE CONTRÔLE (JP, 24 déc. 2026, au téléphone : *le deux doigts permet pas slap shots présentement*, puis *faire un genre de
 * control stick, mais que tap passe*). Tout glissé de 26 px, même lent, tirait du poignet ou passait : un vrai pouce, qui tremble,
 * n'avait jamais le temps d'armer un frappé. La rondelle sur ta lame, le pouce droit EST le bâton (`bougerLeBaton`) : poussé vers le
 * filet, le poignet ; reculé, il arme, et poussé ensuite (ou levé), il frappe ; de côté, la rondelle suit le pouce, et un coup sec
 * de ce côté fait la feinte. Il se lit d'où il est rendu, pas d'où il s'est posé : après un maniement, pousser tire quand même.
 */
export const DROIT = { glisse: 26, tenir: 180, vers: 0.6 };
/* `recul`, `pousse` : les px qui arment, puis qui frappent ; `sens` : à quel point le mouvement est vers le filet (cosinus) ; `vif` : px/ms de la feinte ; `tape` : ms d'un toucher. */
export const MANCHE = { recul: 20, pousse: 18, sens: 0.6, bouge: 5, mene: 8, vif: 0.45, feinte: 24, tape: 400, penche: 0.45 };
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
/* Le pouce droit a glissé de `DROIT.glisse` px d'où il s'est posé : sa direction à l'écran, unitaire ; sinon null. */
export function glissade(trace) {
  const a = trace[0], b = trace[trace.length - 1], dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy);
  return m < DROIT.glisse ? null : { x: dx / m, y: dy / m };
}
/* Vers le filet ? `v` la glissade, `but` la direction du filet (unitaires, sur la glace). */
export const versLeFilet = (v, but) => v.x * but.x + v.y * but.y >= DROIT.vers;

/*
 * L'axe du bâton : `devant` (le sens de l'attaque, à l'écran, unitaire), penché vers le filet (`filet`, unitaire), de `MANCHE.penche` rad
 * au plus. Le filet tout droit ne va pas : au coin, il est de côté, et reculer le pouce n'armait plus rien.
 */
export function axeDuBaton(devant, filet) {
  const t = Math.atan2(devant.x * filet.y - devant.y * filet.x, devant.x * filet.x + devant.y * filet.y), a = Math.max(-MANCHE.penche, Math.min(MANCHE.penche, t));
  return { x: devant.x * Math.cos(a) - devant.y * Math.sin(a), y: devant.x * Math.sin(a) + devant.y * Math.cos(a) };
}
/* Le bâton de contrôle naît sous le pouce, en `p` ; `but` : son axe (`axeDuBaton`), gardé tant que le pouce travaille. */
export const poserLeBaton = (p, but) => ({ but, x0: p.x, y0: p.y, x: p.x, y: p.y, haut: 0, bas: 0, arme: false, cote: 0, mene: false });
/*
 * Le pouce est rendu à la fin de `trace` : 'arme' (il a reculé), 'tir' (il a poussé : le poignet, ou le frappé s'il était armé),
 * 'feinte' (un coup sec de côté), ou null. `haut`, `bas` : le plus près et le plus loin du filet depuis son dernier mouvement de côté.
 */
export function bougerLeBaton(b, trace) {
  // … le point d'avant quand l'image tarde plus que la fenêtre (24 déc. 2026) : seul dans sa fenêtre, le pouce n'allait nulle part, et ni le
  // recul ni la poussée ne se voyaient (0 frappé sur 5 au téléphone simulé huit fois plus lent)
  const n = trace.length, p = trace[n - 1], course = courseDuDoigt(trace, p), vu = trace.find(q => p.t - q.t <= DOIGT.fenetre), d0 = vu && vu !== p ? vu : trace[n - 2] || p;
  b.x = p.x; b.y = p.y; suivreLePouce(b);
  const u = (p.x - trace[0].x) * b.but.x + (p.y - trace[0].y) * b.but.y;
  const dx = p.x - d0.x, dy = p.y - d0.y, m = Math.hypot(dx, dy), c = m >= MANCHE.bouge ? (dx * b.but.x + dy * b.but.y) / m : 0;
  b.haut = Math.max(b.haut, u); b.bas = Math.min(b.bas, u);
  if (b.arme) return c >= MANCHE.sens && u - b.bas >= MANCHE.pousse ? 'tir' : null;
  if (c >= MANCHE.sens && u - b.bas >= DROIT.glisse) return 'tir';
  if (c <= -MANCHE.sens && b.haut - u >= MANCHE.recul) { b.arme = true; b.bas = u; return 'arme'; }
  if (m >= MANCHE.mene && Math.abs(c) < MANCHE.sens) {   // de côté : la rondelle le suit, et le bâton repart d'ici
    b.haut = u; b.bas = u; b.mene = true;
    const cote = Math.sign(b.but.x * dy - b.but.y * dx);
    if (m >= MANCHE.feinte && course.vitesse >= MANCHE.vif && cote !== b.cote) { b.cote = cote; return 'feinte'; }
  }
  return null;
}
/* Où les mains mènent la rondelle : de côté seulement, à l'écran, de 0 à 1 (le bord de l'anneau). */
export function mainsDuBaton(b) {
  const t = Math.max(-1, Math.min(1, (b.but.x * (b.y - b.y0) - b.but.y * (b.x - b.x0)) / DOIGT.rayon));
  return { x: -b.but.y * t, y: b.but.x * t };
}
