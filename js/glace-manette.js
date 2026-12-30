/*
 * LE BÂTON DROIT DE LA MANETTE (JP, 29 déc. 2026 : *meilleur contrôle manette*). Il ne faisait rien. C'est le bâton de hockey, comme
 * le pouce droit au téléphone (js/glace-doigt.js, JP : *un genre de control stick*) : poussé vers le filet, le poignet ; reculé, il
 * arme, et poussé ensuite (ou lâché), il frappe ; de côté, la rondelle le suit, et un coup sec de ce côté fait la feinte. Sans la
 * rondelle, la mise en échec de ce côté. Pur : rien du DOM, rien du moteur.
 *
 * Un bâton a un ressort, un pouce n'en a pas : il se lit d'où il EST, un geste par sortie du centre (`fait`), et il doit y revenir
 * avant le suivant ; la feinte et le frappé seuls se suivent d'un côté à l'autre.
 */
/* `mort`, `plein` : la course utile d'un bâton usé ; `pousse` : la part de la course qui fait un geste ; `sens` : à quel point il va vers
   le filet (cosinus) ; `coup`, `vif` : d'un coup sec, à cette part de la course en moins de `vif` ms ; `lache` : ms au centre avant qu'un
   frappé armé parte (en le poussant, le bâton ne fait qu'y passer). */
const MANETTE = { mort: 0.15, plein: 0.92, centre: 0.3, pousse: 0.6, sens: 0.6, coup: 0.8, vif: 70, lache: 110 };

/* La course utile, de 0 à 1 : sous `mort`, rien (il patinait d'un coup à 0,15) ; à `plein`, tout. */
export function course(x, y) {
  const m = Math.hypot(x, y), k = m <= MANETTE.mort ? 0 : Math.min(1, (m - MANETTE.mort) / (MANETTE.plein - MANETTE.mort)) / m;
  return { x: x * k, y: y * k };
}
/* Au repos ; `fait` : il doit revenir au centre avant de rien faire. */
export const droitNeuf = (fait = false) => ({ fait, arme: false, sorti: 0, cote: 0, centre: 0, avec: false });
/*
 * Le bâton est rendu en `q` (`course`) à `t` ms ; `axe` : vers le filet, à l'écran, unitaire (`axeDuBaton`) ; `avec` : la rondelle est
 * sur ta lame. Rend 'arme', 'tir', 'feinte', 'pousse' (sans la rondelle), ou null.
 */
export function bougerLeDroit(d, q, t, axe, avec) {
  const m = Math.hypot(q.x, q.y);
  // la rondelle arrive ou s'en va pendant qu'il est tenu : ce geste-là est fini
  if (avec !== d.avec) { d.avec = avec; d.arme = false; d.cote = 0; d.fait = m >= MANETTE.centre; }
  if (m < MANETTE.centre) {
    d.centre = d.centre || t; d.sorti = 0;
    if (d.arme) { if (t - d.centre < MANETTE.lache) return null; d.arme = false; return 'tir'; }
    d.fait = false; d.cote = 0;
    return null;
  }
  d.centre = 0;
  const u = (q.x * axe.x + q.y * axe.y) / m, cote = Math.sign(axe.x * q.y - axe.y * q.x);
  if (!d.sorti || (d.sens && cote !== d.sens)) d.sorti = t;   // passé d'un côté à l'autre entre deux images : il repart du centre
  d.sens = cote;
  if (d.fait) return null;
  if (d.arme) { if (u < MANETTE.sens / 2) return null; d.arme = false; d.fait = true; return 'tir'; }
  if (m < MANETTE.pousse) return null;
  if (!avec) { d.fait = true; return 'pousse'; }
  if (u >= MANETTE.sens) { d.fait = true; return 'tir'; }
  if (u <= -MANETTE.sens) { d.arme = true; return 'arme'; }
  if (m < MANETTE.coup || cote === d.cote || t - d.sorti > MANETTE.vif) return null;
  d.cote = cote;
  return 'feinte';
}
/* Où les mains mènent la rondelle : de côté seulement, à l'écran ; null au centre (c'est alors le patin qui la porte) ou pendant un geste. */
export function mainsDuDroit(d, q, axe) {
  if (d.arme || d.fait || Math.hypot(q.x, q.y) < MANETTE.centre) return null;
  const t = axe.x * q.y - axe.y * q.x;
  return { x: -axe.y * t, y: axe.x * t };
}

/* LE NOM DES BOUTONS, CEUX QUE TU VOIS : une manette de PlayStation n'a pas de X ni de RT, celle de Nintendo a son A à droite. */
const NOMS = {
  sony: { A: '✕', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', Start: 'Options' },
  nintendo: { A: 'B', B: 'A', X: 'Y', Y: 'X', LB: 'L', RB: 'R', LT: 'ZL', RT: 'ZR', Start: '+' },
};
const marque = id => (/054c|dualsense|dualshock|playstation/i.test(id || '') ? 'sony' : /057e|nintendo|joy-con|pro controller/i.test(id || '') ? 'nintendo' : null);
export const nommer = (mot, id) => { const N = NOMS[marque(id)]; return N ? mot.replace(/\b(LB|RB|LT|RT|Start|A|B|X|Y)\b/g, b => N[b]) : mot; };
