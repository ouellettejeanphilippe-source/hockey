/*
 * LE MANIEMENT DE LA RONDELLE, À L'ÉCRAN (JP, 23 déc. 2026 : « des animations quand ça tourne, de maniement de rondelles, de
 * tir, passe »). Le porteur que rien ne presse promène la rondelle du coup droit au revers : la lame et la rondelle dessinées
 * se déportent ensemble, au plus de `large` m. Rien que de l'image : le moteur garde sa lame et sa rondelle où elles sont, et
 * dès qu'il s'en sert (un tir qui se charge, une feinte, un corps qui protège, une rondelle qui part) le dessin l'y rejoint.
 * Pur, sans DOM ; partagé par les deux dessins des joueurs.
 */
export const MANIE = { large: 0.5, tours: 1.6, vite: 4, file: 7.5, reste: 0.45 };   // m, d'un bout à l'autre ; allers-retours par seconde ; m/s de la lame dessinée ; m/s : au-delà, il pousse la rondelle devant, `reste` de l'ampleur
const mains = new WeakMap();   // par patineur : { v, t, debut }
/* De combien la lame dessinée du patineur `s` s'écarte de celle du moteur, en m, + à sa droite (comme `s.lat`). */
export function maniement(s, porte, now, calme = false) {
  const m = mains.get(s) || mains.set(s, { v: 0, t: now, debut: null }).get(s), dt = now - m.t;
  if (!dt) return m.v;
  if (dt < 0 || dt > 250) { m.v = 0; m.debut = null; }
  m.t = now;
  const libre = porte && !calme && !(s.auSol > 0) && !(s.charge > 0) && !(s.feinte > 0) && !s.protege && !s.freine;
  if (!libre) m.debut = null; else m.debut ??= now;
  const cote = -((s.p && s.p.main) || s.cote || -1), ampleur = MANIE.large * (Math.hypot(s.vx, s.vy) > MANIE.file ? MANIE.reste : 1);
  const but = libre ? cote * ampleur * (1 - Math.cos((now - m.debut) / 1000 * MANIE.tours * 2 * Math.PI)) / 2 : 0;
  const pas = MANIE.vite * Math.min(100, Math.max(0, dt)) / 1000;
  return m.v += Math.max(-pas, Math.min(pas, but - m.v));
}
/*
 * LA PENCHE QUI COULE : un virage, un frein, un tir ou une passe disent où le corps doit pencher ; il y va en `COULE` ms au lieu
 * d'y sauter, et en revient de même. `cle` : le joueur, d'une image à l'autre (une reprise refait ses patineurs à chaque image).
 */
const COULE = 45, penches = new Map();
export function couler(cle, rot, tasse, now) {
  const p = penches.get(cle), dt = p ? now - p.t : -1;
  if (dt < 0 || dt > 250) { const n = { rot, tasse, t: now }; penches.set(cle, n); return n; }
  const k = 1 - Math.exp(-dt / COULE);
  p.rot += (rot - p.rot) * k; p.tasse += (tasse - p.tasse) * k; p.t = now;
  return p;
}
