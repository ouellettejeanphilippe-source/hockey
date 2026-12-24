/**
 * LES SONS DE SUR GLACE. JP (1er nov. 2026) : *bruits de foule, plus de sons, meilleurs sons* ; (24 déc. 2026) : *Faut vraiment
 * améliorer le son*. Les coups et la foule sont de vrais enregistrements libres (js/sons-banque.js, sons/SOURCES.txt) ; la
 * sirène, le sifflet, l'orgue et le frein restent synthétisés.
 *
 *   l'aréna       chaque coup part de l'endroit où il arrive (`x`, de -1 à 1, la gauche et la droite de l'écran) et résonne
 *                 dans l'aréna (`ARENA`) : un écho calculé d'avance, pas un fichier ; la rondelle dans la bande résonne plus
 *                 qu'une passe sur la lame
 *   la foule      trois couches réelles tout le match : le murmure, la rumeur (la clameur d'un stade, étouffée) et la clameur,
 *                 pilotées par UNE intensité de 0 à 1 que le match pose ; des vagues tirées au hasard, jamais un LFO
 *   les voix      le « ohhh » et les huées : la même foule réelle dans les formants d'une voyelle, qui glissent
 *   les coups     chaque coup a deux ou trois prises, jamais la même deux fois de suite, à ±8 % de hauteur
 *   le but        la sirène et l'orgue sont préparés d'avance pendant le jeu (`PIECES`)
 *   au téléphone  chaque coup porte au-dessus de 300 Hz (19 déc. 2026, `essai_sons_glace`)
 *   les patins    le frein seulement (JP, 19 déc. : « Le frein seulement »)
 *
 * Tout passe par un compresseur de sortie. Le hasard d'ici ne touche pas au moteur.
 */
import { contexte, souffle, filtre, enveloppe, sonsActifs, bruit as bruitVers, note as noteVers } from './sons.js';
import { coupReel, fouleReelle } from './sons-banque.js';

const al = (p = 0.08) => 1 + (Math.random() * 2 - 1) * p;   // ±p autour de 1 : chaque coup un peu différent
/* L'écho d'un aréna : `duree` s, un court retard avant (la bande est loin), les aigus qui meurent avant les graves. */
const ARENA = { duree: 1.9, avant: 0.022, retour: 0.55 };
let maitre = null;        // { c, comp, gain, echo }
let prise = null;         // la sortie du coup en cours : placée à gauche ou à droite, avec sa part d'écho
let foule = null;         // le graphe de la foule
let voixEnCours = null;   // le « ohhh » ou les huées du moment
let atelier = null;       // le son du but qu'on prépare : { nom, c, etapes, image, rend }

/* ---------- la sortie ---------- */
function reponse(c) {
  const n = Math.floor(c.sampleRate * ARENA.duree), b = c.createBuffer(2, n, c.sampleRate), d0 = Math.floor(c.sampleRate * ARENA.avant);
  for (let k = 0; k < 2; k++) {
    const d = b.getChannelData(k); let bas = 0;
    for (let i = d0; i < n; i++) {
      const u = (i - d0) / (n - d0), mou = 0.75 - 0.6 * u;   // le filtre se ferme avec le temps
      bas += mou * ((Math.random() * 2 - 1) - bas);
      d[i] = bas * Math.exp(-6.5 * u);
    }
    for (const [ms, g] of [[31, 0.8], [47, 0.6], [68, 0.5], [93, 0.35]]) d[Math.floor(c.sampleRate * (ms + k * 5) / 1000)] += g * (k ? -1 : 1);   // les premières réflexions : la baie, la bande d'en face
  }
  return b;
}
function laConsole(c) {
  if (maitre && maitre.c === c) return maitre;
  const comp = c.createDynamicsCompressor(), gain = c.createGain(), echo = c.createConvolver(), retour = c.createGain(), coupe = filtre(c, 'highpass', 180);
  comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
  gain.gain.value = 0.9; retour.gain.value = ARENA.retour;
  echo.buffer = reponse(c);
  gain.connect(comp); comp.connect(c.destination);
  echo.connect(coupe); coupe.connect(retour); retour.connect(gain);
  return (maitre = { c, comp, gain, echo });
}
/* Une prise : à `x` (-1 à gauche, 1 à droite), `loin` la part qui part dans l'écho. */
function ouvrirUnePrise(c, x, loin) {
  const M = laConsole(c), g = c.createGain(), envoi = c.createGain(), pan = c.createStereoPanner();
  pan.pan.value = Math.max(-1, Math.min(1, x)) * 0.6; envoi.gain.value = loin;
  g.connect(pan); pan.connect(M.gain); pan.connect(envoi); envoi.connect(M.echo);
  return g;
}
function sortie(c) {
  if (atelier && atelier.c === c) return c.destination;   // un son préparé d'avance : la console passe quand il joue
  return prise || laConsole(c).gain;
}
const bruit = (c, t, o) => bruitVers(c, t, { ...o, ou: sortie(c) });
const note = (c, t, o) => noteVers(c, t, { ...o, ou: sortie(c) });
const reel = (c, t, nom, o) => coupReel(c, sortie(c), t, nom, { ...o, vitesse: (o.vitesse || 1) * al(0.08), gain: o.gain * al(0.15) });
/* Une prise parmi plusieurs, jamais la même deux fois de suite. */
const derniere = new Map();
function parmi(...noms) {
  const cle = noms[0], reste = noms.filter(n => n !== derniere.get(cle)), n = reste[Math.floor(Math.random() * reste.length)];
  derniere.set(cle, n);
  return n;
}
function doux(c, k) {
  const ws = c.createWaveShaper(), n = 1024, courbe = new Float32Array(n), tk = Math.tanh(k);
  for (let i = 0; i < n; i++) courbe[i] = Math.tanh(k * (i / (n - 1) * 2 - 1)) / tk;
  ws.curve = courbe; ws.oversample = '2x';
  return ws;
}
/* Un sinus qui s'éteint : un mode de cloche. */
function mode(c, t, freq, gain, dec) {
  const o = c.createOscillator(), g = enveloppe(c, t, gain, 0.001, dec);
  o.frequency.setValueAtTime(freq, t);
  o.connect(g); g.connect(sortie(c));
  o.start(t); o.stop(t + dec + 0.05);
}


/* ---------- la foule ---------- */
function demarrerFoule(c) {
  if (foule && foule.c === c) return foule;
  const t = c.currentTime, murmureS = fouleReelle(c, 'foule-murmure', t, { vitesse: 0.92 }), rumeurS = fouleReelle(c, 'foule-clameur', t, { vitesse: 0.86 }), clameurS = fouleReelle(c, 'foule-clameur', t);
  if (!murmureS || !rumeurS || !clameurS) return null;   // pas encore décodée
  const g = c.createGain(), M = laConsole(c), envoi = c.createGain(); g.gain.value = 0.0001; envoi.gain.value = 0.35;
  g.connect(M.gain); g.connect(envoi); envoi.connect(M.echo);
  const couche = (src, f) => { const gg = c.createGain(); gg.gain.value = 0.0001; src.connect(f); f.connect(gg); gg.connect(g); return gg; };
  const fRumeur = filtre(c, 'lowpass', 900, 0.5);
  const murmure = couche(murmureS, filtre(c, 'lowpass', 2600, 0.5)), rumeur = couche(rumeurS, fRumeur), clameur = couche(clameurS, filtre(c, 'highpass', 250, 0.5));
  foule = { c, g, sources: [murmureS, rumeurS, clameurS], intensite: 0.2, bosse: 0, bosseJusqua: 0, minuterie: null };
  // LES VAGUES : pas de LFO ; toutes les 300 à 900 ms, une cible au hasard par couche, suivie en douceur.
  const vague = () => {
    if (!foule) return;
    const now = c.currentTime, i = foule.intensite;
    murmure.gain.setTargetAtTime((0.55 - 0.3 * i) * al(0.25), now, 0.9);
    rumeur.gain.setTargetAtTime((0.35 + 0.5 * i) * al(0.25), now, 0.8);
    fRumeur.frequency.setTargetAtTime((700 + 2600 * i) * al(0.15), now, 1.1);
    clameur.gain.setTargetAtTime(Math.max(0, i - 0.35) * 1.3 * al(0.15), now, 0.5);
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
  if (F) {
    const t = c.currentTime;
    if (t > F.bosseJusqua) F.bosse = Math.max(0, F.bosse - dt * 0.4);
    const cible = Math.min(1, base + F.bosse);
    F.intensite += (cible - F.intensite) * (1 - Math.exp(-dt / (cible > F.intensite ? 0.45 : 3)));
    F.g.gain.setTargetAtTime(0.06 + 0.5 * F.intensite * F.intensite, t, 0.3);
  }
  preparerLeBut(c);
}
function bosse(quantite, secondes) {
  const c = contexte(), F = c && demarrerFoule(c);
  if (!F) return;
  F.bosse = Math.max(F.bosse, quantite); F.bosseJusqua = c.currentTime + secondes;
}
/*
 * LES VOIX : la foule réelle, passée dans les deux formants d'une voyelle qui glissent (`de` vers `a`, en Hz) ; une à la fois,
 * celle d'avant s'éteint. Le « ohhh » monte puis retombe ; les huées restent basses.
 */
function voix(c, t, { de, a, att, tenue, rel, gain, vitesse = 1 }) {
  const s = fouleReelle(c, 'foule-clameur', t, { vitesse });
  if (!s) return;
  const g = c.createGain(), fin = t + att + tenue + rel;
  if (voixEnCours && voixEnCours.c === c) { voixEnCours.g.gain.cancelScheduledValues(t); voixEnCours.g.gain.setTargetAtTime(0.0001, t, 0.08); }
  voixEnCours = { c, g };
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + att); g.gain.setValueAtTime(gain, t + att + tenue); g.gain.exponentialRampToValueAtTime(0.0001, fin);
  de.forEach((f, i) => { const b = filtre(c, 'bandpass', f, 3.2), k = c.createGain(); k.gain.value = i ? 1.4 : 2.2; b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(a[i], fin); s.connect(b); b.connect(k); k.connect(g); });
  g.connect(sortie(c)); s.stop(fin + 0.1);
}
/* Un bout de foule : `nom`, sa montée, sa tenue, sa descente. */
function eclatDeFoule(c, t, nom, { gain, att, tenue, rel, vitesse = 1, passeBas = 12000 }) {
  const s = fouleReelle(c, nom, t, { boucle: false, vitesse });
  if (!s) return;
  const f = filtre(c, 'lowpass', passeBas), g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + att); g.gain.setValueAtTime(gain, t + att + tenue); g.gain.exponentialRampToValueAtTime(0.0001, t + att + tenue + rel);
  s.connect(f); f.connect(g); g.connect(sortie(c)); s.stop(t + att + tenue + rel + 0.1);
}
/* La foule tape des mains en cadence, trois fois trois coups : à chaque coup, un éclat de vrais applaudissements. */
function mains(c, t, force) {
  for (let serie = 0; serie < 3; serie++) for (let k = 0; k < 3; k++) {
    const t0 = t + serie * 0.75 + k * 0.17 * al(0.05), s = fouleReelle(c, 'foule-mains', t0, { boucle: false, debut: 0.5 + Math.random() * 5, vitesse: al(0.05) });
    if (!s) return;
    const g = enveloppe(c, t0, 1.5 * force * al(0.15), 0.012, 0.13);
    s.connect(g); g.connect(sortie(c)); s.stop(t0 + 0.2);
  }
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
 * LE SON DU BUT SE PRÉPARE PENDANT LE JEU (JP, 22 déc. 2026 : « 60 images par seconde » ; docs/decisions.md) : la sirène et
 * l'orgue, des dizaines de nœuds, sont rendus d'avance dans un `OfflineAudioContext`, une étape (un `yield`) toutes les deux
 * images. Au but, le tampon joue ; pas prêt, la même recette se construit sur place. `dure` : s de tampon.
 */
const PIECES = {
  // LA SIRÈNE : trois cornes à air (254, 322 et 381 Hz), chacune deux tuyaux qui battent ; l'air monte, le cuivre s'ouvre, la note s'affaisse à la fin.
  sirene: { dure: 3.5, * faire(c, t) {
    const ws = doux(c, 4), corps = filtre(c, 'peaking', 750, 0.9), lp = filtre(c, 'lowpass', 700, 0.8), g = c.createGain();
    corps.gain.value = 7;
    lp.frequency.setValueAtTime(700, t); lp.frequency.exponentialRampToValueAtTime(3200, t + 0.16); lp.frequency.setValueAtTime(3200, t + 2.7); lp.frequency.exponentialRampToValueAtTime(600, t + 3.1);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.26, t + 0.07); g.gain.setValueAtTime(0.26, t + 2.7); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
    ws.connect(corps); corps.connect(lp); lp.connect(g); g.connect(sortie(c));
    yield;
    for (const [f, a] of [[127, 0.16], [254, 0.24], [255.6, 0.24], [322, 0.2], [320.2, 0.2], [381, 0.13], [383, 0.13]]) {
      const o = c.createOscillator(), ga = c.createGain(); o.type = 'sawtooth'; ga.gain.value = a;
      o.frequency.setValueAtTime(f * 0.88, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.14); o.frequency.setValueAtTime(f, t + 2.7); o.frequency.exponentialRampToValueAtTime(f * 0.93, t + 3.2);
      o.connect(ga); ga.connect(ws); o.start(t); o.stop(t + 3.3);
    }
  } },
  orgueDuBut: { dure: 2.1, * faire(c, t) {
    for (const [k, demi] of [0, 4, 7, 12].entries()) { tuyau(c, t + k * 0.11, 523.25 * 2 ** (demi / 12), 0.16, 0.09); yield; }
    for (const [t0, base, duree] of [[0.5, 523.25, 0.3], [0.88, 698.46, 0.22], [1.16, 783.99, 0.8]]) for (const demi of [0, 4, 7]) { tuyau(c, t + t0, base * 2 ** (demi / 12), duree, 0.07); yield; }
  } },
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
      atelier = { nom, c: h, etapes: p.faire(h, 0), image: 0, rend: false };
    } else if (!a.rend && ++a.image % 2 === 0 && a.etapes.next().done) {
      a.rend = true;
      a.c.startRendering().then(b => { if (atelier === a) { pretes.set(a.nom, b); atelier = null; } }, () => { sansAtelier = true; atelier = null; });
    }
  } catch { sansAtelier = true; atelier = null; }   // un navigateur sans rendu hors ligne : le son se construit au but
}
/** Une pièce du but, à `t` : son tampon s'il est prêt, sinon sa recette. */
function piece(c, nom, t) {
  const b = pretes.get(nom);
  if (!b || b.sampleRate !== c.sampleRate) { for (const _ of PIECES[nom].faire(c, t)); return; }
  pretes.delete(nom); repos = c.currentTime + REPOS_BUT;
  const s = c.createBufferSource(); s.buffer = b; s.connect(sortie(c)); s.start(t);
}

/* ---------- les coups ---------- */
const COUPS = {
  tir(c, t, { v = 25 } = {}) {   // le frappé : la glace, la lame, puis le corps du bâton ; le poignet : la lame seule
    const frappe = v > 22, k = Math.min(1.3, 0.5 + v / 40);
    if (frappe) bruit(c, t - 0.04, { gain: 0.16 * k, att: 0.005, dec: 0.04, freq: 3000, q: 2 });
    reel(c, t, parmi('bois1', 'bois4'), { gain: (frappe ? 0.95 : 0.55) * k, vitesse: frappe ? 0.9 : 1.1 });
    reel(c, t, 'mat3', { gain: (frappe ? 0.7 : 0.3) * k, vitesse: 0.9 });
    if (frappe) note(c, t, { freq: 120 * al(), vers: 45, gain: 0.35 * k, att: 0.002, dec: 0.12 });
  },
  passe(c, t) { reel(c, t, parmi('bois2', 'bois3', 'mat1'), { gain: 0.42, passeBas: 6000 }); },
  reception(c, t) { reel(c, t, parmi('mat1', 'mat2'), { gain: 0.36, vitesse: 0.92, passeBas: 4500 }); },
  arret(c, t) {   // la rondelle dans la jambière : mat, creux, tout près
    reel(c, t, parmi('sourd1', 'sourd2'), { gain: 0.8, vitesse: 1.15 }); reel(c, t, 'mat2', { gain: 0.4, vitesse: 0.75 });
  },
  bande(c, t, { v = 8 } = {}) {   // la bande de plastique qui tonne, la baie vitrée qui tremble quand ça frappe fort
    const k = Math.min(1, 0.3 + v / 20);
    reel(c, t, parmi('bande1', 'bande2', 'bande3'), { gain: 0.9 * k, vitesse: 1.1 });
    reel(c, t, 'mat3', { gain: 0.35 * k });
    if (v > 14) reel(c, t + 0.012, parmi('baie1', 'baie2'), { gain: 0.3 * k, vitesse: 0.8 });
  },
  vitre(c, t) {
    reel(c, t, 'baie1', { gain: 0.8 }); reel(c, t, 'bande4', { gain: 0.5, vitesse: 1.2 });
    for (const [f, dec, g] of [[1200, 0.3, 0.08], [2600, 0.2, 0.05]]) mode(c, t, f * al(), g, dec);
  },
  poteau(c, t) {   // le fer qui sonne, et qui traîne dans l'aréna
    reel(c, t, 'poteau1', { gain: 0.85, vitesse: 1.12 }); reel(c, t, 'poteau2', { gain: 0.4, vitesse: 1.5 });
    mode(c, t, 3000, 0.1, 0.6); mode(c, t, 3012, 0.1, 0.6);
  },
  echec(c, t, { fort = true, bande = false } = {}) {   // l'épaulière, le corps ; dans la bande, elle tonne et la baie tremble
    const k = fort ? 1 : 0.65;
    reel(c, t, parmi('sourd1', 'sourd2'), { gain: 0.95 * k, vitesse: 0.95 }); reel(c, t + 0.008, 'sourd3', { gain: 0.6 * k });
    reel(c, t + 0.005, 'mat2', { gain: 0.45 * k, vitesse: 0.8 });
    note(c, t, { freq: 80 * al(), vers: 34, gain: 0.25 * k, att: 0.002, dec: 0.18 });
    if (bande) { reel(c, t + 0.02, parmi('bande2', 'bande4'), { gain: 0.95, vitesse: 0.85 }); reel(c, t + 0.035, parmi('baie1', 'baie2'), { gain: 0.5, vitesse: 0.75 }); }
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
  miseEnJeu(c, t) {   // la rondelle sur la glace, puis les deux bâtons qui se croisent
    reel(c, t, 'mat2', { gain: 0.5, vitesse: 0.9 });
    reel(c, t + 0.06, 'bois2', { gain: 0.48, vitesse: 1.1 }); reel(c, t + 0.12, 'bois3', { gain: 0.45, vitesse: 1.15 });
  },
  poing(c, t) { reel(c, t, parmi('sourd1', 'sourd2'), { gain: 0.75, vitesse: 1.25 }); reel(c, t, 'mat2', { gain: 0.45, vitesse: 0.7 }); },
  // LE FREIN : les lames en travers qui raclent la glace (« chhhk ») — un souffle aigu qui part fort et s'éteint en un quart de
  // seconde, la neige qui gicle dessous, plus long et plus fort plus il allait vite ; tout au-dessus de 1 kHz, qu'un téléphone le rende.
  frein(c, t, { v = 6 } = {}) {
    const k = Math.min(1, 0.55 + v / 16);
    bruit(c, t, { gain: 0.62 * k * al(0.15), att: 0.008, dec: 0.18 + 0.1 * k, freq: 2600 * al(0.12), q: 1.6 });
    bruit(c, t + 0.03, { gain: 0.22 * k, att: 0.02, dec: 0.22 + 0.1 * k, freq: 1300 * al(0.1), q: 1.2 });
    bruit(c, t, { gain: 0.12 * k, att: 0.005, dec: 0.12, type: 'highpass', freq: 5000 });
  },
  refus(c, t) {   // ton geste n'est pas permis à cet instant : un toc de bois mat, deux fois, court (jamais un bip d'interface)
    for (const d of [0, 0.08]) coupReel(c, sortie(c), t + d, 'mat2', { gain: 0.4, vitesse: 0.85 });
  },
  harpon(c, t, { discret = false } = {}) {   // discret : le petit harpon (`PETIT_HARPON`), le bâton qui frôle
    reel(c, t, parmi('bois2', 'bois3'), { gain: discret ? 0.2 : 0.55, vitesse: 1.25 });
  },
  ohhh(c, t, { double = false, grave = false } = {}) {
    if (grave) voix(c, t + 0.15, { de: [430, 800], a: [300, 620], att: 0.3, tenue: 0.3, rel: 1.5, gain: 0.75, vitesse: 0.85 });
    else voix(c, t + 0.12, { de: [560, 980], a: [400, 760], att: double ? 0.12 : 0.2, tenue: double ? 0.5 : 0.2, rel: double ? 1.4 : 0.8, gain: double ? 1.1 : 0.7 });
  },
  huees(c, t) { voix(c, t, { de: [330, 700], a: [300, 640], att: 0.5, tenue: 2.4, rel: 1.3, gain: 0.8, vitesse: 0.72 }); },
  ovation(c, t, { fort = true } = {}) {
    mains(c, t, fort ? 1 : 0.3);
    if (fort) eclatDeFoule(c, t + 2.2, 'foule-mains', { gain: 0.45, att: 0.3, tenue: 1.6, rel: 2 });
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
  clameur(c, t) { eclatDeFoule(c, t, 'foule-but', { gain: 0.85, att: 0.18, tenue: 3.6, rel: 3 }); },
};
/* La part de chaque coup qui part dans l'écho de l'aréna : ce qui se passe loin ou fort résonne ; le reste, 0,22. */
const LOIN = { bande: 0.5, vitre: 0.5, poteau: 0.65, echec: 0.4, tir: 0.35, sifflet: 0.6, sirene: 0.7, orgue: 0.6, ohhh: 0.4, huees: 0.4, clameur: 0.4, ovation: 0.5, refus: 0 };
/** Un coup : `nom` de COUPS, `delai` secondes plus tard, avec ses options (`x` : où il arrive, de -1 à 1). Silence si coupé. */
export function coupDeGlace(nom, delai = 0, opts = {}) {
  if (!sonsActifs() || !COUPS[nom]) return;
  try {
    const c = contexte();
    if (!c || c.state !== 'running') return;
    prise = ouvrirUnePrise(c, opts.x || 0, LOIN[nom] ?? 0.22);
    COUPS[nom](c, c.currentTime + Math.max(0, delai), opts);
  } catch { /* un son qui casse ne casse pas le match */ } finally { prise = null; }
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
/** Au départ de l'écran : la foule se tait, et ses boucles s'arrêtent. */
export function couperLaGlace() {
  pretes.clear(); atelier = null; repos = 0;
  if (!foule) return;
  const F = foule, t = F.c.currentTime;
  foule = null; clearTimeout(F.minuterie);
  F.g.gain.setTargetAtTime(0.0001, t, 0.3);
  for (const x of F.sources) x.stop(t + 1.5);
}
