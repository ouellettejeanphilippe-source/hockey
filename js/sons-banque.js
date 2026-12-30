/**
 * LA BANQUE DE SONS DE SUR GLACE (24 déc. 2026). JP : *Faut vraiment améliorer le son*. De vrais enregistrements, CC0 ou du domaine public
 * (sons/SOURCES.txt), montés par scripts/sons_glace.py : une planche de coups (`coups.mp3`, `PRISES` dit où est chacun), une planche
 * d'effets de maison (`maison.mp3`, `EFFETS`), six foules ; et l'orgue (`orgue.mp3`, scripts/sons_orgue.py). Tout se décode une fois, sans attendre un geste ; un son pas encore décodé se tait.
 */
import { filtre } from './sons.js';

/* Les prises de chaque groupe dans la planche : [début, durée] en secondes (la table que scripts/sons_glace.py imprime). */
const PRISES = {
  bois: [[0.1, 0.28], [0.5, 0.28], [0.9, 0.28], [1.3, 0.28], [1.7, 0.28], [2.1, 0.28], [2.5, 0.28]],
  lame: [[2.9, 0.2], [3.22, 0.2], [3.54, 0.2], [3.86, 0.2], [4.18, 0.2], [4.5, 0.189], [4.809, 0.2]],
  mat: [[5.129, 0.2], [5.449, 0.2], [5.769, 0.2], [6.089, 0.2], [6.409, 0.2], [6.729, 0.2]],
  sourd: [[7.049, 0.29], [7.459, 0.3], [7.879, 0.3], [8.299, 0.3], [8.719, 0.3], [9.139, 0.3]],
  corps: [[9.559, 0.4], [10.079, 0.4], [10.599, 0.4], [11.119, 0.4], [11.639, 0.4], [12.159, 0.4], [12.679, 0.4], [13.199, 0.4]],
  cuir: [[13.719, 0.25], [14.089, 0.25], [14.459, 0.25], [14.829, 0.25]],
  bande: [[15.199, 0.437], [15.756, 0.5], [16.376, 0.429], [16.925, 0.465], [17.51, 0.343], [17.973, 0.5], [18.593, 0.5], [19.213, 0.5]],
  baie: [[19.833, 0.4], [20.353, 0.265], [20.738, 0.4], [21.258, 0.397], [21.775, 0.4]],
  verre: [[22.295, 0.295], [22.71, 0.33]],
  fer: [[23.16, 1.3], [24.58, 0.628], [25.328, 1.3], [26.748, 1.3]],
  fouet: [[28.168, 0.362], [28.65, 0.341], [29.111, 0.342], [29.573, 0.366], [30.059, 0.329], [30.508, 0.389]],
  neige: [[31.017, 0.3], [31.437, 0.3], [31.857, 0.3], [32.277, 0.3], [32.697, 0.3]],
  porte: [[33.117, 0.3], [33.537, 0.3], [33.957, 0.3]],
  cloche: [[34.377, 0.4], [34.897, 0.242]],
  // le vrai hockey, pris dans des matchs et une pratique : la rondelle sur la lame, le tir, la bande, le sifflet, une grosse mise en échec
  palet: [[35.259, 0.16], [35.539, 0.16], [35.819, 0.16], [36.099, 0.16], [36.379, 0.16], [36.659, 0.16], [36.939, 0.16], [37.219, 0.16], [37.499, 0.16]],
  claque: [[37.779, 0.3], [38.199, 0.3], [38.619, 0.3], [39.039, 0.3], [39.459, 0.3], [39.879, 0.3]],
  rampe: [[40.299, 0.7], [41.119, 0.7], [41.939, 0.7], [42.759, 0.7], [43.579, 0.7], [44.399, 0.7], [45.219, 0.7], [46.039, 0.7], [46.859, 0.7], [47.679, 0.7], [48.499, 0.7]],
  sifflet: [[49.319, 1], [50.439, 1], [51.559, 1], [52.679, 0.7]],
  choc: [[53.499, 0.9]],
};
/* Les effets de maison (`DE_LA_MAISON`, js/sons-glace.js), sur leur planche à eux (`maison.mp3`) : seul un match chez un de ces clubs la décode. */
const EFFETS = {
  canon: [[0.1, 2.4], [2.62, 2.4]],
  foudre: [[5.14, 3.056], [8.316, 3.119]],
  sireneAMain: [[11.555, 5.5]],
  sirenePolice: [[17.175, 4.8], [22.095, 4.8]],
  fauve: [[27.015, 3.9], [31.035, 4.4]],
  coyotes: [[35.555, 4.4], [40.075, 4.2]],
  flammes: [[44.395, 3.1], [47.615, 3.2]],
  bourdon: [[50.935, 5.0], [56.055, 4.6]],
  epees: [[60.775, 4.8]],
  traversier: [[65.695, 4.15]],
};
/* Les clameurs de `foule-but.mp3`, 7 s chacune : où commence chacune, s. */
const CLAMEURS = [0, 7, 14];
let clameur = 0;
const FICHIERS = ['coups', 'foule-murmure', 'foule-clameur', 'foule-but', 'foule-mains', 'foule-montee', 'foule-partisans', 'orgue'];
const tampons = new Map();
let demande = null, demandeMaison = null;

/** Charge et décode la banque, une fois. */
export function chargerLaBanque() {
  demande ||= (async () => {
    // décodé, un son pèse sa durée, pas son mp3 : l'orgue et la foule n'ont rien d'utile si haut, et un téléphone manque vite de mémoire
    const h = new OfflineAudioContext(1, 1, 44100), leger = new OfflineAudioContext(2, 1, 32000);
    await Promise.all(FICHIERS.map(async nom => {
      const r = await fetch(new URL(`../sons/${nom}.mp3`, import.meta.url));
      if (r.ok) tampons.set(nom, await (nom === 'coups' ? h : leger).decodeAudioData(await r.arrayBuffer()));
    }));
  })().catch(() => { demande = null; });   // hors ligne sans la coquille, ou un navigateur sans décodeur : le match se joue sans elle
  return demande;
}
/** La planche des effets de maison, une fois, au premier match qui en a besoin. */
export function chargerLesEffets() {
  demandeMaison ||= (async () => {
    const r = await fetch(new URL('../sons/maison.mp3', import.meta.url));
    if (r.ok) tampons.set('maison', await new OfflineAudioContext(1, 1, 32000).decodeAudioData(await r.arrayBuffer()));
  })().catch(() => { demandeMaison = null; });
  return demandeMaison;
}
/** La plus longue prise d'un effet, s. */
export const dureeDeLEffet = nom => Math.max(...EFFETS[nom].map(q => q[1]));
/* Les deux dernières prises de chaque groupe : le même coup ne revient jamais deux fois de suite, ni un coup sur deux. */
const dernieres = new Map();
/** Un coup du groupe `nom`, une de ses prises au hasard, à `t`, vers `ou`. */
export function coupReel(c, ou, t, nom, { gain = 1, vitesse = 1, passeBas = null, duree = null } = {}) {
  const b = tampons.get(EFFETS[nom] ? 'maison' : 'coups'), prises = EFFETS[nom] || PRISES[nom];
  if (!b) return;
  const vues = dernieres.get(nom) || [], choix = prises.filter(q => !vues.includes(q)), prise = choix[Math.floor(Math.random() * choix.length)];
  dernieres.set(nom, [prise, ...vues].slice(0, Math.min(2, prises.length - 1)));
  const s = c.createBufferSource(), g = c.createGain();
  s.buffer = b; s.playbackRate.value = vitesse; g.gain.value = gain;
  if (passeBas) { const f = filtre(c, 'lowpass', passeBas); s.connect(f); f.connect(g); } else s.connect(g);
  g.connect(ou);
  if (duree) { g.gain.setValueAtTime(gain, t + duree); g.gain.exponentialRampToValueAtTime(0.0001, t + duree + 0.12); }   // coupé avant sa fin
  s.start(t, ...prise);
}
/** Où commence la prochaine clameur, jamais celle d'avant. */
export const prochaineClameur = () => CLAMEURS[clameur = (clameur + 1 + Math.floor(Math.random() * (CLAMEURS.length - 1))) % CLAMEURS.length];
/** Une foule (ou l'orgue, `debut` à son air), à un endroit au hasard si elle tourne en boucle ; `null` tant qu'elle n'est pas décodée. */
export function fouleReelle(c, nom, t, { boucle = true, vitesse = 1, debut = null } = {}) {
  const b = tampons.get(nom);
  if (!b) return null;
  const s = c.createBufferSource();
  s.buffer = b; s.loop = boucle; s.playbackRate.value = vitesse;
  s.start(t, debut ?? (boucle ? Math.random() * b.duration : 0));
  return s;
}
