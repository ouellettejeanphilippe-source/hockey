/**
 * LA BANQUE DE SONS DE SUR GLACE (24 déc. 2026). JP : *Faut vraiment améliorer le son*. De vrais enregistrements, tous CC0
 * (sons/SOURCES.txt), montés par scripts/sons_glace.py : une planche de coups (`coups.mp3`, `PLANCHE` dit où est chacun) et
 * quatre foules. Tout se décode une fois, sans attendre un geste ; un son pas encore décodé se tait.
 */
import { filtre } from './sons.js';

/* Le coup dans la planche : [début, durée] en secondes. */
const PLANCHE = {
  bois1: [0.1, 0.25], bois2: [0.47, 0.2], bois3: [0.79, 0.25], bois4: [1.16, 0.25],
  mat1: [1.53, 0.2], mat2: [1.85, 0.2], mat3: [2.17, 0.25], sourd1: [2.54, 0.29],
  sourd2: [2.95, 0.3], sourd3: [3.37, 0.281], bande1: [3.771, 0.4], bande2: [4.291, 0.5],
  bande3: [4.911, 0.4], bande4: [5.431, 0.465], baie1: [6.016, 0.4], baie2: [6.536, 0.265],
  poteau1: [6.921, 1.3], poteau2: [8.341, 0.628],
};
const FICHIERS = ['coups', 'foule-murmure', 'foule-clameur', 'foule-but', 'foule-mains'];
const tampons = new Map();
let demande = null;

/** Charge et décode la banque, une fois. */
export function chargerLaBanque() {
  demande ||= (async () => {
    const h = new OfflineAudioContext(2, 1, 44100);
    await Promise.all(FICHIERS.map(async nom => {
      const r = await fetch(new URL(`../sons/${nom}.mp3`, import.meta.url));
      if (r.ok) tampons.set(nom, await h.decodeAudioData(await r.arrayBuffer()));
    }));
  })().catch(() => { demande = null; });   // hors ligne sans la coquille, ou un navigateur sans décodeur : le match se joue sans elle
  return demande;
}
/** Un coup de la planche à `t`, vers `ou`. */
export function coupReel(c, ou, t, nom, { gain = 1, vitesse = 1, passeBas = null } = {}) {
  const b = tampons.get('coups');
  if (!b) return;
  const [debut, duree] = PLANCHE[nom], s = c.createBufferSource(), g = c.createGain();
  s.buffer = b; s.playbackRate.value = vitesse; g.gain.value = gain;
  if (passeBas) { const f = filtre(c, 'lowpass', passeBas); s.connect(f); f.connect(g); } else s.connect(g);
  g.connect(ou);
  s.start(t, debut, duree);
}
/** Une foule, à un endroit au hasard si elle tourne en boucle ; `null` tant qu'elle n'est pas décodée. */
export function fouleReelle(c, nom, t, { boucle = true, vitesse = 1, debut = null } = {}) {
  const b = tampons.get(nom);
  if (!b) return null;
  const s = c.createBufferSource();
  s.buffer = b; s.loop = boucle; s.playbackRate.value = vitesse;
  s.start(t, debut ?? (boucle ? Math.random() * b.duration : 0));
  return s;
}
