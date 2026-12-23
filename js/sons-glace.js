/**
 * LES SONS DE SUR GLACE (1er nov. 2026). JP : *bruits de foule, plus de sons, meilleurs sons ; il y a sûrement du
 * monde qui font des sons avec rien*. Tout est synthétisé avec l'API Web Audio, à partir des briques de js/sons.js
 * (le souffle, les filtres, l'enveloppe), avec ce que la recherche a rapporté (docs/decisions.md) : les recettes de
 * ZzFX et de sfxr (un clic plus un corps, un peu de hasard sur chaque coup), les mesures de vrais arénas (le poteau à
 * 3 000 Hz, la sirène Kahlenberg à 254 et 322 Hz, le sifflet qui bat), le bruit rose et brun de Kellet pour la foule.
 *
 *   la foule      un graphe vivant tout le match : le grave (brun), la rumeur (rose en passe-bande), les voix (trois
 *                 formants), l'éclat (le rose aigu quand ça crie) et les claques, le tout piloté par UNE intensité
 *                 de 0 à 1 que le match pose (la base de la soirée, la zone offensive, un tir, un but) ; des vagues
 *                 tirées au hasard, jamais un LFO ; trois boucles de longueurs qui ne se divisent pas (5,3, 7,1 et
 *                 11,3 s) pour qu'aucun motif ne revienne
 *   les voix      le « ohhh » d'un tir dangereux ou d'un poteau, les huées d'une punition : des dents de scie
 *                 graves avec un vibrato (sans lui, ça sonne machine), dans les formants d'une voyelle
 *   les coups     le tir (le frottement, le clic, le corps), la passe, la rondelle contre la bande (trois modes
 *                 inharmoniques, le bois), le poteau (la cloche), la mise en échec, la mise en jeu, le harpon,
 *                 le coup de poing d'une bagarre (et la foule qui se lève)
 *   la célébration  après un but, pendant que les joueurs se regroupent (le lot 5) : la foule tape des mains en
 *                 cadence, trois fois trois coups ; chaque coup, des centaines de mains étalées sur 40 ms, dans les médiums
 *                 (1 à 2,5 kHz : un téléphone les rend) ; pour les visiteurs, une poignée de partisans, plus bas
 *   le but        ses sons sont préparés d'avance pendant le jeu (`PIECES`) : au but, on joue des tampons, sans rien construire
 *   l'arbitre     le sifflet (deux sinus qui battent, du souffle, du plastique), la sirène de but (deux cornes)
 *   au téléphone  chaque coup porte dans les médiums, au-dessus de 300 Hz, ce qu'un haut-parleur de téléphone rend ; le grave
 *                 s'ajoute pour les écouteurs, il ne porte jamais un coup seul (19 déc. 2026, `essai_sons_glace`)
 *   les patins    le frein seulement (JP, 19 déc. : « Le frein seulement ») : les lames de ton joueur qui raclent la glace quand
 *                 il s'arrête ; le chuintement de la course et le coup de patin restent partis (JP, 1er nov. : *pas le bruit de patinage*)
 *
 * Tout passe par un compresseur de sortie : la foule et un coup de bande ne saturent jamais. Le hasard d'ici ne
 * touche pas au moteur : il ne fait que varier la hauteur et le gain d'un coup à l'autre.
 */
import { contexte, souffle, filtre, enveloppe, bruit, note, sonsActifs } from './sons.js';

const al = (p = 0.08) => 1 + (Math.random() * 2 - 1) * p;   // ±p autour de 1 : chaque coup un peu différent
let maitre = null;        // { comp, gain, c }
let foule = null;         // le graphe de la foule
let voixEnCours = null;   // le « ohhh » ou les huées du moment
let atelier = null;       // le son du but qu'on prépare : { nom, c, etapes, image, rend }
let tamponRose = null, tamponBrun = null, tamponClaques = null;

/* ---------- les briques de plus ---------- */
function sortie(c) {
  if (atelier && atelier.c === c) return c.destination;   // un son préparé d'avance : le compresseur passe quand il joue
  if (maitre && maitre.c === c) return maitre.gain;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -18; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.15;
  const gain = c.createGain(); gain.gain.value = 0.9;
  gain.connect(comp); comp.connect(c.destination);
  maitre = { comp, gain, c };
  return gain;
}
/* Le bruit rose de Kellet et le brun, des tampons de longueurs qui ne se divisent pas. */
function rose(c, secondes) {
  const n = Math.floor(c.sampleRate * secondes), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
    d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
  }
  return b;
}
function brun(c, secondes) {
  const n = Math.floor(c.sampleRate * secondes), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  let o = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; o = (o + 0.02 * w) / 1.02; d[i] = o * 3.5; }
  return b;
}
/* Les claques : des claquements au hasard dans un résonateur, vingt par seconde, dix secondes. */
function claques(c) {
  const n = Math.floor(c.sampleRate * 10), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  const nb = 200;
  for (let k = 0; k < nb; k++) {
    const t0 = Math.floor(Math.random() * (n - 2000));
    const f = 775 + Math.random() * 785, bw = 140 + Math.random() * 235, g = 0.4 + Math.random() * 0.6;
    const w = 2 * Math.PI * f / c.sampleRate, r = Math.exp(-Math.PI * bw / c.sampleRate);
    let y1 = 0, y2 = 0;
    for (let i = 0; i < 1800; i++) {
      const x = i < 90 ? (Math.random() * 2 - 1) * (1 - i / 90) : 0;
      const y = x + 2 * r * Math.cos(w) * y1 - r * r * y2;
      y2 = y1; y1 = y;
      d[t0 + i] += y * g * 0.08;
    }
  }
  return b;
}
function boucle(c, tampon, decalage = Math.random()) {
  const s = c.createBufferSource();
  s.buffer = tampon; s.loop = true;
  s.start(c.currentTime, decalage * tampon.duration);
  return s;
}
function doux(c, k) {
  const ws = c.createWaveShaper(), n = 1024, courbe = new Float32Array(n), tk = Math.tanh(k);
  for (let i = 0; i < n; i++) courbe[i] = Math.tanh(k * (i / (n - 1) * 2 - 1)) / tk;
  ws.curve = courbe; ws.oversample = '2x';
  return ws;
}
/* Un sinus qui s'éteint : un mode de cloche ou de bois. */
function mode(c, t, freq, gain, dec) {
  const o = c.createOscillator(), g = enveloppe(c, t, gain, 0.001, dec);
  o.frequency.setValueAtTime(freq, t);
  o.connect(g); g.connect(sortie(c));
  o.start(t); o.stop(t + dec + 0.05);
}

/* ---------- la foule ---------- */
function demarrerFoule(c) {
  if (foule && foule.c === c) return foule;
  tamponRose = tamponRose || rose(c, 7.1); tamponBrun = tamponBrun || brun(c, 5.3); tamponClaques = tamponClaques || claques(c);
  const rose2 = rose(c, 11.3);
  const g = c.createGain(); g.gain.value = 0.05; g.connect(sortie(c));
  const couche = (src, f, gain) => { const gg = c.createGain(); gg.gain.value = gain; src.connect(f); f.connect(gg); gg.connect(g); return gg; };
  const grave = couche(boucle(c, tamponBrun), filtre(c, 'lowpass', 220), 0.12);
  const fRumeur = filtre(c, 'bandpass', 700, 0.6);
  const rumeur = couche(boucle(c, tamponRose), fRumeur, 0.2);
  const voix = [500, 1000, 1500].map((f, i) => ({ f: filtre(c, 'bandpass', f, 7), g: couche(boucle(c, tamponRose, 0.3 + i * 0.2), filtre(c, 'bandpass', f, 7), 0.15) }));
  const eclat = couche(boucle(c, rose2), filtre(c, 'highpass', 2500, 0.7), 0);
  const fClaques = filtre(c, 'bandpass', 1200, 0.8);
  const clq = couche(boucle(c, tamponClaques), fClaques, 0);
  foule = { c, g, grave, fRumeur, rumeur, voix, eclat, clq, fClaques, intensite: 0.2, cible: 0.2, bosse: 0, bosseJusqua: 0, minuterie: null };
  // LES VAGUES : pas de LFO ; toutes les 300 à 900 ms, une cible au hasard par couche, suivie en douceur.
  const vague = () => {
    if (!foule) return;
    const t = c.currentTime, i = foule.intensite;
    grave.gain.setTargetAtTime((0.05 + 0.15 * i) * al(0.25), t, 1.2);
    rumeur.gain.setTargetAtTime((0.1 + 0.35 * i) * al(0.25), t, 0.9);
    fRumeur.frequency.setTargetAtTime((500 + 900 * i) * al(0.1), t, 1.5);
    for (const v of voix) { v.g.gain.setTargetAtTime((0.08 + 0.4 * i) * al(0.3), t, 0.7); }
    eclat.gain.setTargetAtTime(Math.max(0, i - 0.5) * 0.5 * al(0.2), t, 0.6);
    clq.gain.setTargetAtTime(i > 0.55 ? (i - 0.55) * 0.9 : 0, t, 0.8);
    foule.minuterie = setTimeout(vague, 300 + Math.random() * 600);
  };
  vague();
  return foule;
}
/* L'intensité de la foule, 0 à 1 : la cible que le match pose, suivie vite en montée, lentement en descente ; une bosse passagère par-dessus. */
export function ambianceFoule(base, dt) {
  if (!sonsActifs()) return;
  const c = contexte();
  if (!c || c.state !== 'running') return;
  const F = demarrerFoule(c);
  const t = c.currentTime;
  if (t > F.bosseJusqua) F.bosse = Math.max(0, F.bosse - dt * 0.4);
  const cible = Math.min(1, base + F.bosse);
  F.intensite += (cible - F.intensite) * (1 - Math.exp(-dt / (cible > F.intensite ? 0.6 : 3.5)));
  F.g.gain.setTargetAtTime(0.05 + 0.45 * F.intensite * F.intensite, t, 0.3);
  preparerLeBut(c);
}
function bosse(quantite, secondes) {
  const c = contexte();
  if (!c) return;
  const F = demarrerFoule(c);
  F.bosse = Math.max(F.bosse, quantite); F.bosseJusqua = c.currentTime + secondes;
}
/* Une voix à la fois : celle d'avant s'éteint quand `g` commence. */
function uneVoix(c, t, g) {
  if (voixEnCours && voixEnCours.c === c) { voixEnCours.g.gain.cancelScheduledValues(t); voixEnCours.g.gain.setTargetAtTime(0.0001, t, 0.08); }
  voixEnCours = { c, g };
}
/* Les voix : des dents de scie graves qui vibrent, dans les formants d'une voyelle ; le « ohhh » et les huées. */
const voix = (c, t, o) => { for (const _ of voixParEtapes(c, t, o)); };
function* voixParEtapes(c, t, { n = 6, grave = 150, aigu = 250, formants = [[500, 6], [900, 5]], att = 0.25, tenue = 0.15, rel = 0.7, gain = 0.35, montee = null, etale = 0.12 }) {
  const prepare = atelier && atelier.c === c, g = c.createGain(); g.gain.setValueAtTime(0.0001, t);
  if (!prepare) uneVoix(c, t, g);
  g.gain.linearRampToValueAtTime(gain, t + att); g.gain.setValueAtTime(gain, t + att + tenue); g.gain.exponentialRampToValueAtTime(0.0001, t + att + tenue + rel);
  const fs = formants.map(([f, q]) => filtre(c, 'bandpass', f, q));
  if (montee) { fs[0].frequency.setValueAtTime(montee[0], t); fs[0].frequency.linearRampToValueAtTime(montee[1], t + att); fs[0].frequency.linearRampToValueAtTime(montee[2], t + att + tenue + rel); }
  const entree = c.createGain(); entree.gain.value = 1 / Math.sqrt(n);
  for (const f of fs) { entree.connect(f); f.connect(g); }
  yield;
  g.connect(sortie(c));
  const fin = t + att + tenue + rel + 0.1;
  for (let i = 0; i < n; i++) {
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = grave + Math.random() * (aigu - grave);
    const lfo = c.createOscillator(); lfo.frequency.value = 4 + Math.random() * 3; const prof = c.createGain(); prof.gain.value = o.frequency.value * 0.02;
    lfo.connect(prof); prof.connect(o.frequency);
    o.connect(entree);
    const t0 = t + Math.random() * etale;
    o.start(t0); lfo.start(t0); o.stop(fin); lfo.stop(fin);
    if (i % 2) yield;
  }
  const r = souffle(c), fr = filtre(c, 'bandpass', formants[0][0], 3), gr = c.createGain(); gr.gain.value = 0.25;
  r.connect(fr); fr.connect(gr); gr.connect(g); r.start(t); r.stop(fin);
}
/* Un tuyau d'orgue : la fondamentale, l'octave d'en dessous et trois harmoniques (les tirettes), un tremblement de 6 Hz, tenu `duree` s. */
function tuyau(c, t, freq, duree, gain) {
  const g = c.createGain(), trem = c.createOscillator(), prof = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.012); g.gain.setValueAtTime(gain, t + duree); g.gain.exponentialRampToValueAtTime(0.0001, t + duree + 0.07);
  trem.frequency.value = 6; prof.gain.value = gain * 0.18; trem.connect(prof); prof.connect(g.gain);
  g.connect(sortie(c)); trem.start(t); trem.stop(t + duree + 0.1);
  for (const [h, a] of [[0.5, 0.4], [1, 1], [2, 0.5], [3, 0.3], [4, 0.15]]) {
    const o = c.createOscillator(), ga = c.createGain(); o.frequency.value = freq * h; ga.gain.value = a;
    o.connect(ga); ga.connect(g); o.start(t); o.stop(t + duree + 0.1);
  }
}

/* ---------- le but, préparé d'avance ---------- */
/*
 * LE SON DU BUT SE PRÉPARE PENDANT LE JEU (JP, 22 déc. 2026 : « 60 images par seconde » ; docs/decisions.md). Construire la
 * sirène, la clameur, les mains et l'orgue d'un coup, des centaines de nœuds, figeait l'image du but. Chaque pièce est maintenant
 * rendue d'avance dans un `OfflineAudioContext` (hors du fil du jeu), bâtie une étape (un `yield`) toutes les deux images. Au
 * but, le tampon joue ; pas prêt, la même recette se construit sur place, comme avant. Un tampon ne sert qu'une fois : le but
 * suivant a son propre hasard.
 *
 *   dure      s de tampon, la recette au complet    avance    s de tampon avant l'instant de la pièce
 *   direct    sans le compresseur (`note`, `bruit`)  parole    une voix : la suivante l'éteint (`uneVoix`)
 */
const mains = (g, n) => function* (c, t) {
  for (let serie = 0; serie < 3; serie++) for (let k = 0; k < 3; k++) {
    const t0 = t + serie * 0.75 + k * 0.17 * al(0.05);
    for (let m = 0; m < n; m++) { bruit(c, t0 + Math.random() * 0.04, { gain: 0.07 * g * al(0.3), att: 0.001, dec: 0.03, type: 'bandpass', freq: 1000 + Math.random() * 1500, q: 1.5 }); if (m % 3 === 2) yield; }
  }
};
const PIECES = {
  sirene: { dure: 3.7, * faire(c, t) {
    const lp = filtre(c, 'lowpass', 1500, 2), ws = doux(c, 3), g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.22, t + 0.08); g.gain.setValueAtTime(0.22, t + 2.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
    ws.connect(lp); lp.connect(g); g.connect(sortie(c));
    const echo = c.createDelay(0.5); echo.delayTime.value = 0.12; const retour = c.createGain(); retour.gain.value = 0.25;
    g.connect(echo); echo.connect(retour); retour.connect(echo); retour.connect(sortie(c));
    yield;
    for (const f of [254, 257, 322, 319]) {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.85, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.12);
      const ga = c.createGain(); ga.gain.value = 0.25; o.connect(ga); ga.connect(ws); o.start(t); o.stop(t + 2.6);
    }
  } },
  // le souffle part tout de suite, avant l'instant de la clameur : 0,2 s, comme ses deux appels
  clameur: { dure: 5.7, avance: 0.2, * faire(c, t) {
    const r = boucle(c, tamponRose || (tamponRose = rose(c, 7.1))), f = filtre(c, 'highpass', 2500, 0.7), g = enveloppe(c, t, 0.25, 0.3, 5); r.connect(f); f.connect(g); g.connect(sortie(c)); r.stop(t + 5.5);
  } },
  cris: { dure: 3, direct: true, * faire(c, t) {
    for (let k = 0; k < 4; k++) { const t0 = t + 0.2 + Math.random() * 2.5, f0 = 2000 + Math.random() * 1200; note(c, t0, { freq: f0, vers: f0 + (Math.random() - 0.5) * 600, gain: 0.05, att: 0.02, dec: 0.15 }); }
  } },
  orgueDuBut: { dure: 2.1, * faire(c, t) {
    for (const [k, demi] of [0, 4, 7, 12].entries()) { tuyau(c, t + k * 0.11, 523.25 * 2 ** (demi / 12), 0.16, 0.09); yield; }
    for (const [t0, base, duree] of [[0.5, 523.25, 0.3], [0.88, 698.46, 0.22], [1.16, 783.99, 0.8]]) for (const demi of [0, 4, 7]) { tuyau(c, t + t0, base * 2 ** (demi / 12), duree, 0.07); yield; }
  } },
  mains: { dure: 2.1, direct: true, faire: mains(1, 6) },
  bravo: { dure: 1.85, parole: true, * faire(c, t) { yield* voixParEtapes(c, t, { n: 8, grave: 180, aigu: 300, formants: [[600, 5], [1700, 6]], att: 0.2, tenue: 0.6, rel: 0.9, gain: 0.22, etale: 0.3 }); } },
  gemissement: { dure: 1.85, parole: true, * faire(c, t) { yield* voixParEtapes(c, t, { grave: 120, aigu: 180, formants: [[350, 6], [700, 5]], att: 0.3, tenue: 0.2, rel: 1.2, gain: 0.3 }); } },
  partisans: { dure: 2.1, direct: true, faire: mains(0.3, 3) },
};
/** Les tampons prêts à jouer, par pièce. */
const pretes = new Map();
const REPOS_BUT = 6;   // s : rien ne se prépare pendant la célébration
let repos = 0, sansAtelier = false;
/** Une étape de plus vers le son du prochain but ; à chaque image du match. */
function preparerLeBut(c) {
  if (sansAtelier) return;
  const a = atelier;
  try {
    if (!a) {
      const nom = c.currentTime < repos ? null : Object.keys(PIECES).find(n => !pretes.has(n));
      if (!nom) return;
      const p = PIECES[nom], h = new OfflineAudioContext(1, Math.ceil(p.dure * c.sampleRate), c.sampleRate);
      atelier = { nom, c: h, etapes: p.faire(h, p.avance || 0), image: 0, rend: false };
    } else if (!a.rend && ++a.image % 2 === 0 && a.etapes.next().done) {
      a.rend = true;
      a.c.startRendering().then(b => { if (atelier === a) { pretes.set(a.nom, b); atelier = null; } }, () => { sansAtelier = true; atelier = null; });
    }
  } catch { sansAtelier = true; atelier = null; }   // un navigateur sans rendu hors ligne : le son se construit au but
}
/** Une pièce du but, à `t` : son tampon s'il est prêt, sinon sa recette. */
function piece(c, nom, t) {
  const p = PIECES[nom], b = pretes.get(nom), debut = t - (p.avance || 0);
  if (!b || b.sampleRate !== c.sampleRate || debut < c.currentTime - 1e-6) { for (const _ of p.faire(c, t)); return; }
  pretes.delete(nom); repos = c.currentTime + REPOS_BUT;
  const s = c.createBufferSource(); s.buffer = b;
  const vers = p.direct ? c.destination : sortie(c);
  if (p.parole) { const g = c.createGain(); uneVoix(c, t, g); s.connect(g); g.connect(vers); } else s.connect(vers);
  s.start(Math.max(0, debut));
}

/* ---------- les coups ---------- */
const COUPS = {
  tir(c, t, { v = 25 } = {}) {
    const frappe = v > 22, k = Math.min(1.3, 0.5 + v / 40);
    if (frappe) bruit(c, t - 0.04, { gain: 0.2 * k, att: 0.005, dec: 0.04, freq: 3000, q: 2 });
    bruit(c, t, { gain: (frappe ? 0.5 : 0.3) * k * al(0.15), att: 0.001, dec: 0.025, type: 'highpass', freq: 1500 });
    note(c, t, { freq: 120 * al(), vers: 45, gain: (frappe ? 0.5 : 0.25) * k, att: 0.002, dec: 0.12 });
    bruit(c, t, { gain: 0.3 * k, att: 0.002, dec: 0.08, type: 'lowpass', freq: 300 });
    // le corps que rend un téléphone : la lame qui fouette la rondelle, dans les médiums (19 déc. 2026, `essai_sons_glace`)
    bruit(c, t, { gain: (frappe ? 0.6 : 0.35) * k * al(0.15), att: 0.001, dec: 0.055, freq: 520 * al(0.1), q: 1.2 });
  },
  // LA PASSE QUI CLAQUE (19 déc. 2026, JP : *améliorer sfx*) : la lame frappe la rondelle, un claquement de bois — un éclat de
  // souffle en passe-bande et deux modes inharmoniques qui s'éteignent vite ; le « piou » d'un triangle qui glissait de 1 800 à
  // 900 Hz est parti (un bip d'interface plus qu'un bâton).
  passe(c, t) {
    bruit(c, t, { gain: 0.45 * al(0.15), att: 0.0008, dec: 0.018, freq: 2300 * al(0.1), q: 1.2 });
    note(c, t, { forme: 'triangle', freq: 760 * al(0.05), vers: 640, gain: 0.14, att: 0.001, dec: 0.045 });
    note(c, t, { freq: 1180 * al(0.05), gain: 0.07, att: 0.001, dec: 0.03 });
  },
  // la rondelle qui arrive sur la lame : un toc de bois mat (avant, un souffle sous 800 Hz, −40 dB au téléphone)
  reception(c, t) {
    bruit(c, t, { gain: 0.3 * al(0.15), att: 0.001, dec: 0.025, freq: 1500 * al(0.1), q: 1.4 });
    note(c, t, { forme: 'triangle', freq: 520 * al(0.06), vers: 380, gain: 0.18, att: 0.001, dec: 0.05 });
  },
  bande(c, t, { v = 8 } = {}) {
    const k = Math.min(1, 0.3 + v / 20);
    const ws = doux(c, 3); ws.connect(sortie(c));
    for (const [f, dec, g] of [[180, 0.18, 0.3], [310, 0.12, 0.2], [790, 0.07, 0.1]]) {
      const o = c.createOscillator(), e = enveloppe(c, t, g * k * 0.6 * al(0.15), 0.001, dec); o.frequency.value = f * al();
      o.connect(e); e.connect(ws); o.start(t); o.stop(t + dec + 0.05);
    }
    bruit(c, t, { gain: 0.3 * k, att: 0.001, dec: 0.06, freq: 600, q: 1 });
  },
  vitre(c, t) {
    for (const [f, dec, g] of [[1200, 0.3, 0.2], [2600, 0.2, 0.12], [4100, 0.12, 0.08]]) mode(c, t, f * al(), g, dec);
    bruit(c, t, { gain: 0.3, att: 0.001, dec: 0.01, type: 'highpass', freq: 3000 });
  },
  poteau(c, t) {
    mode(c, t, 3000, 0.3, 0.5); mode(c, t, 3012, 0.3, 0.5); mode(c, t, 1000, 0.12, 0.3); mode(c, t, 1420, 0.08, 0.2);
    bruit(c, t, { gain: 0.3, att: 0.001, dec: 0.01, type: 'highpass', freq: 3000 });
  },
  // LA MISE EN ÉCHEC : le grave du choc (pour les écouteurs et une télé), et ce qu'un téléphone rend — 98 % de son énergie
  // était sous 300 Hz, un haut-parleur de téléphone ne la rendait presque pas (19 déc. 2026, `essai_sons_glace`) : l'épaulière
  // contre le chandail, un choc mat dans les médiums, un corps qui tombe d'un demi-ton, le craquement de l'équipement.
  echec(c, t, { fort = true, bande = false } = {}) {
    const k = fort ? 1 : 0.7;
    note(c, t, { freq: 80 * al(), vers: 30, gain: 0.2 * k, att: 0.002, dec: 0.18 });
    bruit(c, t, { gain: 0.12 * k, att: 0.002, dec: 0.12, type: 'lowpass', freq: 250 });
    bruit(c, t, { gain: 0.8 * k * al(0.15), att: 0.002, dec: 0.1, freq: 420 * al(0.1), q: 1.1 });
    note(c, t, { forme: 'triangle', freq: 210 * al(0.08), vers: 95, gain: 0.45 * k, att: 0.002, dec: 0.12, passeBas: 1600 });
    bruit(c, t + 0.004, { gain: 0.3 * k, att: 0.001, dec: 0.035, freq: 1700 * al(0.15), q: 1.5 });
    if (bande) { COUPS.bande(c, t + 0.02, { v: 12 }); bruit(c, t + 0.02, { gain: 0.15, att: 0.005, dec: 0.15, freq: 2500, q: 4 }); }
  },
  sifflet(c, t, { duree = 0.35, coups = 1 } = {}) {
    for (let k = 0; k < coups; k++) {
      const t0 = t + k * (duree + 0.12);
      const ws = doux(c, 4), ph = filtre(c, 'highpass', 1200), g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.18, t0 + 0.015); g.gain.setValueAtTime(0.18, t0 + duree); g.gain.exponentialRampToValueAtTime(0.0001, t0 + duree + 0.06);
      ws.connect(ph); ph.connect(g); g.connect(sortie(c));
      for (const [f, a] of [[2080, 1], [2165, 1], [2550, 0.6]]) {
        const o = c.createOscillator(), ga = c.createGain(); ga.gain.value = a * 0.35; o.frequency.value = f;
        const lfo = c.createOscillator(); lfo.frequency.value = 6; const prof = c.createGain(); prof.gain.value = f * 0.005; lfo.connect(prof); prof.connect(o.frequency);
        o.connect(ga); ga.connect(ws); o.start(t0); lfo.start(t0); o.stop(t0 + duree + 0.1); lfo.stop(t0 + duree + 0.1);
      }
      const r = souffle(c), fr = filtre(c, 'bandpass', 2300, 6), gr = enveloppe(c, t0, 0.1, 0.015, duree + 0.05); r.connect(fr); fr.connect(gr); gr.connect(ws); r.start(t0); r.stop(t0 + duree + 0.15);
    }
  },
  sirene(c, t) { piece(c, 'sirene', t); },
  miseEnJeu(c, t) {
    bruit(c, t, { gain: 0.22, att: 0.002, dec: 0.025, type: 'lowpass', freq: 600 });
    note(c, t, { forme: 'triangle', freq: 240, vers: 140, gain: 0.16, att: 0.002, dec: 0.05, passeBas: 1500 });
    bruit(c, t + 0.05, { gain: 0.2, att: 0.001, dec: 0.02, type: 'highpass', freq: 2200 });
    bruit(c, t + 0.11, { gain: 0.18, att: 0.001, dec: 0.02, type: 'highpass', freq: 2600 });
  },
  poing(c, t) {   // la bagarre : un coup sourd, le gant sur l'épaule, dans les médiums (un petit haut-parleur ne rend pas les graves)
    note(c, t, { forme: 'triangle', freq: 180 * al(0.15), vers: 80, gain: 0.3, att: 0.002, dec: 0.09, passeBas: 1500 });
    bruit(c, t, { gain: 0.65 * al(0.2), att: 0.001, dec: 0.055, type: 'bandpass', freq: 700 * al(0.2), q: 1.2 });
  },
  // LE FREIN : les lames en travers qui raclent la glace (« chhhk ») — un souffle aigu qui part fort et s'éteint en un quart de
  // seconde, la neige qui gicle dessous, plus long et plus fort plus il allait vite ; tout au-dessus de 1 kHz, qu'un téléphone le rende.
  frein(c, t, { v = 6 } = {}) {
    const k = Math.min(1, 0.55 + v / 16);
    bruit(c, t, { gain: 0.5 * k * al(0.15), att: 0.008, dec: 0.18 + 0.1 * k, freq: 2600 * al(0.12), q: 1.6 });
    bruit(c, t + 0.03, { gain: 0.22 * k, att: 0.02, dec: 0.22 + 0.1 * k, freq: 1300 * al(0.1), q: 1.2 });
    bruit(c, t, { gain: 0.12 * k, att: 0.005, dec: 0.12, type: 'highpass', freq: 5000 });
  },
  refus(c, t) {   // ton geste n'est pas permis à cet instant : un toc de bois mat, deux fois, court (jamais un bip d'interface) ; dans les médiums, qu'un téléphone le rende
    for (const d of [0, 0.07]) { note(c, t + d, { forme: 'triangle', freq: 260 * al(0.04), vers: 190, gain: 0.28, att: 0.002, dec: 0.05, passeBas: 1200 }); bruit(c, t + d, { gain: 0.2, att: 0.001, dec: 0.025, freq: 650, q: 1.5 }); }
  },
  harpon(c, t, { discret = false } = {}) {   // discret : le petit harpon (`PETIT_HARPON`), le bâton qui frôle
    const k = discret ? 0.4 : 1;
    bruit(c, t, { gain: 0.25 * k * al(0.15), att: 0.001, dec: 0.018, type: 'highpass', freq: 2400 });
    note(c, t, { forme: 'triangle', freq: 1500 * al(), vers: 700, gain: 0.06 * k, att: 0.001, dec: 0.03 });
  },
  ohhh(c, t, { double = false, grave = false } = {}) {
    if (grave) piece(c, 'gemissement', t + 0.15); else voix(c, t + 0.15, { montee: [400, 600, 350] });
    if (double) voix(c, t + 0.55, { montee: [450, 650, 350], gain: 0.45, att: 0.18, rel: 0.9 });
  },
  huees(c, t) {
    voix(c, t, { n: 10, grave: 170, aigu: 260, formants: [[300, 6], [700, 5]], att: 0.4, tenue: 2.5, rel: 1.2, gain: 0.25, etale: 0.6 });
    const b = boucle(c, tamponBrun || (tamponBrun = brun(c, 5.3))), f = filtre(c, 'lowpass', 300), g = enveloppe(c, t, 0.15, 0.4, 3.5); b.connect(f); f.connect(g); g.connect(sortie(c)); b.stop(t + 4.2);
  },
  ovation(c, t, { fort = true } = {}) {
    piece(c, fort ? 'mains' : 'partisans', t);
    if (fort) piece(c, 'bravo', t + 2.2);
  },
  // L'ORGUE DE L'ARÉNA (JP, 18 déc. 2026 : *comme NHL 94*) : deux airs écrits ici, aucun emprunté. `ouverture`, des accords
  // majeurs qui montent d'un demi-ton en pressant, jusqu'à la tenue ; `but`, l'arpège qui grimpe et ses deux accords.
  orgue(c, t, { air = 'ouverture' } = {}) {
    if (air === 'but') piece(c, 'orgueDuBut', t);
    else {
      const accord = (t0, base, duree, gain = 0.07) => { for (const demi of [0, 4, 7]) tuyau(c, t0, base * 2 ** (demi / 12), duree, gain); };
      let t0 = t;
      for (let k = 0; k < 6; k++) { const pas = 0.3 - k * 0.03; accord(t0, 261.63 * 2 ** (k / 12), pas * 0.8); t0 += pas; }
      accord(t0, 392, 0.9, 0.08);
    }
  },
  clameur(c, t) { piece(c, 'clameur', t); piece(c, 'cris', t); },
};
/** Un coup : `nom` de COUPS, `delai` secondes plus tard, avec ses options. Silence si coupé. */
export function coupDeGlace(nom, delai = 0, opts = {}) {
  if (!sonsActifs() || !COUPS[nom]) return;
  try {
    const c = contexte();
    if (!c || c.state !== 'running') return;
    COUPS[nom](c, c.currentTime + Math.max(0, delai), opts);
  } catch { /* un son qui casse ne casse pas le match */ }
}
/* Ce que le match fait à la foule : une bosse d'intensité qui retombe. */
export function fouleReagit(quoi) {
  if (!sonsActifs()) return;
  try {
    if (quoi === 'tir') bosse(0.3, 2);
    else if (quoi === 'butLocaux') bosse(0.8, 7);
    else if (quoi === 'butVisiteurs') bosse(-0.1, 4);
    else if (quoi === 'echec') bosse(0.3, 2);
    else if (quoi === 'punition') bosse(0.15, 3);
    else if (quoi === 'bagarre') bosse(0.75, 6);   // les gants tombent : toute l'aréna debout
  } catch { /* rien */ }
}
/** Au départ de l'écran : la foule se tait. */
export function couperLaGlace() {
  pretes.clear(); atelier = null; repos = 0;
  try {
    if (foule) { clearTimeout(foule.minuterie); foule.g.gain.setTargetAtTime(0.0001, foule.c.currentTime, 0.3); setTimeout(() => { try { foule.g.disconnect(); } catch { /* déjà */ } }, 1500); foule = null; }
  } catch { /* rien */ }
}
