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
 * LES TOUCHES, dans le dessin Nouveau (JP, 31 déc. 2026 : *améliorer animation bâton pour réception et contrôle de rondelle* ; le porteur
 * y patinait le bâton figé). La rondelle glisse du coup droit au revers, la palette passe par-dessus et l'attend de l'autre côté. Libre, il en
 * fait `serie`, puis la pousse au coup droit pendant `pose` s ; un adversaire à trois mètres, des touches courtes et vives, sans
 * pause ; lancé (`file` m/s), il la pousse devant et la rattrape. Sa cote Jeu fait la cadence et l'ampleur.
 * Rend, en m : `cote` (du coup droit vers le revers) et `loin` (devant) de la palette, `leve` (0 à 1), et ce que la rondelle a d'avance sur elle.
 */
const TOUCHES = { large: 0.85, cadence: [1.05, 1.6], serie: 2, pose: 0.9, file: 8, pousse: 0.4, avance: 0.55 };
const touches = new WeakMap();   // par patineur : { t, phi, ampleur, devant, repos }
export function toucher(s, now, presse, tient) {
  const m = touches.get(s) || touches.set(s, { t: now, phi: 0, ampleur: 0, devant: 0, repos: 0.25 }).get(s), T = TOUCHES, jeu = s.p?.maniement ?? 0.5;
  let dt = (now - m.t) / 1000;
  if (dt < 0 || dt > 0.25) { Object.assign(m, { phi: 0, ampleur: 0, devant: 0, repos: 0.25 }); dt = 0; }   // il vient de la prendre : il la regarde une fraction de seconde
  m.t = now;
  const file = Math.hypot(s.vx, s.vy) > T.file, tour = 2 * Math.PI;
  if (m.repos > 0) m.repos -= dt;
  else {
    const avant = m.phi;
    m.phi += dt * tour * (T.cadence[0] + (T.cadence[1] - T.cadence[0]) * jeu) * (presse ? 1.25 : file ? 0.7 : 1);
    if (!presse && !file && Math.floor(m.phi / tour) > Math.floor(avant / tour) && Math.floor(m.phi / tour) % T.serie === 0) { m.phi = 0; m.repos = T.pose; }
  }
  const suit = 1 - Math.exp(-dt * 7);
  m.ampleur += ((tient ? 0 : (presse ? 0.6 : file ? 0.5 : 1) * (0.8 + 0.35 * jeu)) - m.ampleur) * suit;
  m.devant += ((file && !tient ? 1 : 0) - m.devant) * suit;
  const onde = phi => (1 - Math.cos(phi)) / 2, large = T.large * m.ampleur, pousse = T.pousse * m.devant, traverse = Math.sin(m.phi) ** 2;
  return { cote: large * onde(m.phi), loin: pousse * onde(m.phi), leve: traverse * m.ampleur, avance: large * (onde(m.phi + T.avance * traverse) - onde(m.phi)), devance: pousse * 0.6 * Math.max(0, Math.sin(m.phi)) };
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
