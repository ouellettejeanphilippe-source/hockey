/**
 * LES SONS DE SUR GLACE. JP (1er nov. 2026) : *bruits de foule, plus de sons, meilleurs sons* ; (24 déc. 2026) : *Faut vraiment
 * améliorer le son* ; (29 déc.) : *Meilleur son*. Les coups et la foule sont de vrais enregistrements libres (js/sons-banque.js,
 * sons/SOURCES.txt), la rondelle, le tir, la bande, le sifflet et la grosse mise en échec pris dans du vrai hockey ; le klaxon
 * et le frein restent synthétisés, l'orgue l'est d'avance (js/orgue.js).
 *
 *   l'aréna       chaque coup part de l'endroit où il arrive (`x`, de -1 à 1, la gauche et la droite de l'écran) et résonne
 *                 dans l'aréna (`ARENA`) : un écho calculé d'avance, pas un fichier ; la rondelle dans la bande résonne plus
 *                 qu'une passe sur la lame
 *   la foule      trois couches réelles tout le match : le murmure, la rumeur (la clameur d'un stade, étouffée) et la clameur,
 *                 pilotées par UNE intensité de 0 à 1 que le match pose ; des vagues tirées au hasard, jamais un LFO
 *                 des locaux en danger, l'aréna monte ; chaude, elle tape des mains et crie d'une voix (`chant`), et elle embarque
 *                 dans les airs de l'organiste (`embarquer`)
 *   les voix      le « ohhh » et les huées : la même foule réelle dans les formants d'une voyelle, qui glissent
 *   le mélange    un gros coup creuse la foule et l'orgue le temps qu'il sonne (`CREUX`)
 *   les coups     104 prises en dix-neuf groupes, jamais la même deux fois de suite, à ±8 % de hauteur ; la force (un tir, un
 *                 choc) change les couches, pas seulement le volume
 *   la vie        entre les jeux, un partisan : une cloche, un sifflet entre les doigts, des mains (`partisan`) ; quand les
 *                 locaux entrent en zone, la foule monte parfois (`foule-montee`)
 *   le but        un seul klaxon, le même pour tous (JP, 29 déc. : *garde s'en un*), préparé d'avance pendant le jeu (`PIECES`)
 *   au téléphone  chaque coup porte au-dessus de 300 Hz (19 déc. 2026, `essai_sons_glace`)
 *   les patins    le frein seulement (JP, 19 déc. : « Le frein seulement »)
 *
 * Tout passe par un compresseur de sortie. Le hasard d'ici ne touche pas au moteur.
 */
import { contexte, filtre, enveloppe, sonsActifs, bruit as bruitVers, note as noteVers } from './sons.js';
import { coupReel, fouleReelle, prochaineClameur, chargerLesEffets, dureeDeLEffet } from './sons-banque.js';
import { AIRS, MESURE, REPONSE, prochainAir } from './orgue.js';

const al = (p = 0.08) => 1 + (Math.random() * 2 - 1) * p;   // ±p autour de 1 : chaque coup un peu différent
/* L'écho d'un aréna : `duree` s, un court retard avant (la bande est loin), les aigus qui meurent avant les graves. */
const ARENA = { duree: 1.9, avant: 0.022, retour: 0.55 };
let maitre = null;        // { c, comp, gain, gradins, echo }
let prise = null;         // la sortie du coup en cours : placée à gauche ou à droite, avec sa part d'écho
let foule = null;         // le graphe de la foule
let voixEnCours = null;   // le « ohhh » ou les huées du moment
let orgue = null;         // l'air en cours : { c, g, s, fin }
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
  comp.threshold.value = -12; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.18;
  gain.gain.value = 0.9; retour.gain.value = ARENA.retour;
  echo.buffer = reponse(c);
  // LE PLAFOND : au-dessus de 0,7, la crête s'arrondit et ne dépasse jamais 0,98 ; un but et un gros choc ensemble craquaient au téléphone
  const demi = c.createGain(), plafond = c.createWaveShaper(), n = 2048, courbe = new Float32Array(n);
  for (let i = 0; i < n; i++) { const y = (i / (n - 1) * 2 - 1) * 2, m = Math.abs(y); courbe[i] = m < 0.7 ? y : Math.sign(y) * (0.7 + 0.28 * Math.tanh((m - 0.7) / 0.28)); }
  demi.gain.value = 0.5; plafond.curve = courbe;
  gain.connect(comp); comp.connect(demi); demi.connect(plafond); plafond.connect(c.destination);
  echo.connect(coupe); coupe.connect(retour); retour.connect(gain);
  const gradins = c.createGain(); gradins.connect(gain);   // la foule et l'orgue : ce qui s'efface sous un gros coup (`CREUX`)
  return (maitre = { c, comp, gain, gradins, echo });
}
/* LE CREUX : un gros coup creuse la foule et l'orgue le temps qu'il sonne, à cette part de leur volume ; sinon l'aréna le noie. */
const CREUX = { tir: 0.6, arret: 0.65, poteau: 0.4, echec: 0.45, bande: 0.7, vitre: 0.6, sifflet: 0.6, sirene: 0.7, maison: 0.5 };
function creuser(M, t, part) {
  const g = M.gradins.gain;
  g.cancelScheduledValues(t); g.setTargetAtTime(part, t, 0.012); g.setTargetAtTime(1, t + 0.14, 0.16);
}
const DES_GRADINS = new Set(['partisan', 'montee', 'bravo', 'chant', 'clameur', 'ovation', 'ohhh', 'huees', 'orgue']);
/* Une prise : à `x` (-1 à gauche, 1 à droite), `loin` la part qui part dans l'écho, `ou` son bus. */
function ouvrirUnePrise(c, x, loin, ou = 'gain') {
  const M = laConsole(c), g = c.createGain(), envoi = c.createGain(), pan = c.createStereoPanner();
  pan.pan.value = Math.max(-1, Math.min(1, x)) * 0.6; envoi.gain.value = loin;
  g.connect(pan); pan.connect(M[ou]); pan.connect(envoi); envoi.connect(M.echo);
  return g;
}
function sortie(c) {
  if (atelier && atelier.c === c) return c.destination;   // un son préparé d'avance : la console passe quand il joue
  return prise || laConsole(c).gain;
}
const bruit = (c, t, o) => bruitVers(c, t, { ...o, ou: sortie(c) });
const note = (c, t, o) => noteVers(c, t, { ...o, ou: sortie(c) });
const reel = (c, t, nom, o) => coupReel(c, sortie(c), t, nom, { ...o, vitesse: (o.vitesse || 1) * al(0.08), gain: o.gain * al(0.15) });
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
  g.connect(M.gradins); g.connect(envoi); envoi.connect(M.echo);
  const couche = (src, f) => { const gg = c.createGain(); gg.gain.value = 0.0001; src.connect(f); f.connect(gg); gg.connect(g); return gg; };
  const fRumeur = filtre(c, 'lowpass', 900, 0.5);
  const murmure = couche(murmureS, filtre(c, 'lowpass', 2600, 0.5)), rumeur = couche(rumeurS, fRumeur), clameur = couche(clameurS, filtre(c, 'highpass', 250, 0.5));
  foule = { c, g, sources: [murmureS, rumeurS, clameurS], intensite: 0.2, bosse: 0, bosseJusqua: 0, minuterie: null, base: 0, vie: t + 6, montee: t + 5 };
  // LES VAGUES : pas de LFO ; toutes les 300 à 900 ms, une cible au hasard par couche, suivie en douceur.
  const vague = () => {
    if (!foule) return;
    const now = c.currentTime, i = foule.intensite;
    murmure.gain.setTargetAtTime((0.55 - 0.3 * i) * al(0.25), now, 0.9);
    rumeur.gain.setTargetAtTime((0.35 + 0.5 * i) * al(0.25), now, 0.8);
    fRumeur.frequency.setTargetAtTime((700 + 2600 * i) * al(0.15), now, 1.1);
    clameur.gain.setTargetAtTime(Math.max(0, i - 0.35) * 1.3 * al(0.15), now, 0.5);
    if (now > foule.vie) { const chaude = i > 0.45; foule.vie = now + (chaude ? 16 : 7) + Math.random() * 13; coupDeGlace(chaude ? 'chant' : 'partisan', 0, { x: chaude ? 0 : Math.random() * 2 - 1 }); }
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
    if (base - F.base > 0.1 && t > F.montee) { F.montee = t + 14 + Math.random() * 14; coupDeGlace('montee'); }   // les locaux entrent en zone : la foule se lève parfois
    F.base = base;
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
function eclatDeFoule(c, t, nom, { gain, att, tenue, rel, vitesse = 1, passeBas = 12000, debut = 0, x = 0 }) {
  const s = fouleReelle(c, nom, t, { boucle: false, vitesse, debut });
  if (!s) return;
  const f = filtre(c, 'lowpass', passeBas), g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + att); g.gain.setValueAtTime(gain, t + att + tenue); g.gain.exponentialRampToValueAtTime(0.0001, t + att + tenue + rel);
  const cote = c.createStereoPanner(); cote.pan.value = x;
  s.connect(f); f.connect(g); g.connect(cote); cote.connect(sortie(c)); s.stop(t + att + tenue + rel + 0.1);
}
/* « HÉ ! » : toute l'aréna d'une seule voix, la clameur dans les formants d'un « é », un tiers de seconde. */
function cri(c, t, force) {
  const s = fouleReelle(c, 'foule-clameur', t, { vitesse: al(0.06) });
  if (!s) return;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(force, t + 0.035); g.gain.setValueAtTime(force, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
  for (const [f, k] of [[480, 2.4], [1750, 1.9], [2500, 1]]) { const b = filtre(c, 'bandpass', f, 3.5), a = c.createGain(); a.gain.value = k; b.frequency.setValueAtTime(f * 1.08, t); b.frequency.linearRampToValueAtTime(f * 0.92, t + 0.35); s.connect(b); b.connect(a); a.connect(g); }
  g.connect(sortie(c)); s.stop(t + 0.45);
}
/* La foule embarque dans l'air de l'organiste : elle tape la mesure, ou elle répond à l'appel. */
function embarquer(c, t, air, duree, force) {
  if (air === 'appel') { for (const d of REPONSE.cris) cri(c, t + d, 0.9 * force); for (const d of REPONSE.mains) claque(c, t + d, force); return; }
  const [pas, debut] = MESURE[air] || [];
  if (pas) for (let d = debut; d < duree; d += pas) claque(c, t + d * al(0.004), force);
}
/* L'orgue : la rondelle tombée, il baisse à `jeu`, puis sa phrase s'éteint `queue` secondes plus tard. */
const ORGUE = { gain: 1.1, jeu: 0.4, queue: 3.5 };
/* L'air en cours s'éteint à `t`, en à peu près trois fois `pente` secondes. */
function taireLOrgue(t, pente) {
  if (!orgue) return;
  orgue.g.gain.cancelScheduledValues(t); orgue.g.gain.setTargetAtTime(0.0001, t, pente);
  orgue.s.stop(Math.min(orgue.fin, t + pente * 6)); orgue = null;
}
/** La rondelle tombe : l'organiste se retire sous le jeu. */
export function rangerLOrgue() {
  if (!orgue || orgue.c.currentTime > orgue.fin) return;
  const t = orgue.c.currentTime;
  orgue.g.gain.setTargetAtTime(ORGUE.gain * ORGUE.jeu, t, 0.25);
  orgue.g.gain.setTargetAtTime(0.0001, t + ORGUE.queue, 0.5);
  orgue.fin = Math.min(orgue.fin, t + ORGUE.queue + 3); orgue.s.stop(orgue.fin);
}
/* La foule tape des mains en cadence, trois fois trois coups : à chaque coup, un éclat de vrais applaudissements. */
function claque(c, t, force) {
  const s = fouleReelle(c, 'foule-mains', t, { boucle: false, debut: 0.5 + Math.random() * 5, vitesse: al(0.05) });
  if (!s) return;
  const g = enveloppe(c, t, 1.5 * force * al(0.15), 0.012, 0.13);
  s.connect(g); g.connect(sortie(c)); s.stop(t + 0.2);
}
/* Deux cadences, au hasard : trois fois trois coups, ou deux longs et trois courts. */
function mains(c, t, force) {
  const C = Math.random() < 0.5 ? [0, 0.17, 0.34, 0.75, 0.92, 1.09, 1.5, 1.67, 1.84] : [0, 0.4, 0.8, 1, 1.2, 1.7, 2.1];
  for (const d of C) claque(c, t + d * al(0.01), force);
}
/* ---------- le but, préparé d'avance ---------- */
/*
 * LE SON DU BUT SE PRÉPARE PENDANT LE JEU (JP, 22 déc. 2026 : « 60 images par seconde » ; docs/decisions.md) : la sirène,
 * des dizaines de nœuds, est rendue d'avance dans un `OfflineAudioContext`, une étape (un `yield`) toutes les deux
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
/*
 * Les clubs qui ont un effet à eux dans leur vrai aréna, au moment où le vrai le joue (JP, 30 déc. 2026 : *vrais effets, genre
 * le canon des jackets* ; *Ajouter effets sonores d'autres équipes* ; les sources : docs/decisions.md). `entree` : les équipes sautent sur
 * la glace ; `periode` : au retour de l'entracte ; `but` : un but des locaux ; `klaxon` : leur vrai klaxon, à la place du nôtre.
 */
const DE_LA_MAISON = {
  CBJ: { son: 'canon', quand: ['entree', 'but'] }, TBL: { son: 'foudre', quand: ['entree', 'but'] },
  FLA: { son: 'fauve', quand: ['entree', 'but'] }, PHX: { son: 'coyotes', quand: ['entree', 'but'] }, ARI: { son: 'coyotes', quand: ['entree', 'but'] },
  CGY: { son: 'flammes', quand: ['but'] }, WSH: { son: 'sirenePolice', quand: ['but'] }, SEA: { son: 'traversier', quand: ['klaxon'] },
  CAR: { son: 'sireneAMain', quand: ['entree', 'periode'] }, OTT: { son: 'bourdon', quand: ['entree'] }, VGK: { son: 'epees', quand: ['entree'] },
};
const effetDe = (chez, moment) => DE_LA_MAISON[chez]?.quand.includes(moment) ? DE_LA_MAISON[chez].son : null;
/** L'effet du club `chez` décodé, s'il en a un ; rend les secondes que dure son entrée. */
export async function preparerLaMaison(chez) {
  if (!DE_LA_MAISON[chez]) return 0;
  await chargerLesEffets();
  const e = effetDe(chez, 'entree');
  return e ? dureeDeLEffet(e) : 0;
}
const COUPS = {
  tir(c, t, { v = 25 } = {}) {   // le frappé : le bâton fend l'air, la vraie claque, son corps dessous ; le poignet : la lame et un souffle
    const frappe = v > 22, k = Math.min(1.3, 0.5 + v / 40);
    reel(c, Math.max(c.currentTime, t - (frappe ? 0.09 : 0.03)), 'fouet', { gain: (frappe ? 0.4 : 0.18) * k, vitesse: frappe ? 1.1 : 1.5 });
    if (frappe) { reel(c, t, 'claque', { gain: 1.35 * k, vitesse: 0.92 }); reel(c, t, 'bois', { gain: 0.4 * k, vitesse: 0.85 }); note(c, t, { freq: 120 * al(), vers: 45, gain: 0.4 * k, att: 0.002, dec: 0.12 }); }
    else { reel(c, t, 'palet', { gain: 1 * k, vitesse: 0.95 }); reel(c, t, 'mat', { gain: 0.25 * k }); }
  },
  passe(c, t) { reel(c, t, 'palet', { gain: 0.5 }); reel(c, t, 'mat', { gain: 0.12, passeBas: 2000 }); },
  reception(c, t) { reel(c, t, 'palet', { gain: 0.36, vitesse: 0.85, passeBas: 5000 }); reel(c, t, 'mat', { gain: 0.16, vitesse: 0.95, passeBas: 2500 }); },
  arret(c, t, { mitaine = false } = {}) {   // la jambière, mate et creuse ; la mitaine, le cuir qui claque
    if (mitaine) { reel(c, t, 'cuir', { gain: 0.85, vitesse: 1.3 }); reel(c, t, 'mat', { gain: 0.25, vitesse: 1.2 }); }
    else { reel(c, t, 'sourd', { gain: 0.85, vitesse: 1.12 }); reel(c, t, 'mat', { gain: 0.35, vitesse: 0.75 }); }
  },
  filet(c, t) { reel(c, t, 'fouet', { gain: 0.5, vitesse: 0.75 }); reel(c, t, 'mat', { gain: 0.4, vitesse: 0.7, passeBas: 1800 }); },   // la rondelle dans les mailles
  bande(c, t, { v = 8 } = {}) {   // un frôlement, un coup, puis la bande qui tonne et la baie qui tremble
    const k = Math.min(1, 0.3 + v / 20);
    if (v <= 5) { reel(c, t, 'palet', { gain: 0.5 * k, vitesse: 0.8 }); return; }
    reel(c, t, 'rampe', { gain: 1.05 * k, vitesse: v > 14 ? 0.92 : 1.08 }); reel(c, t, 'bande', { gain: 0.3 * k, vitesse: 0.9 });
    if (v > 14) reel(c, t + 0.012, 'baie', { gain: 0.16 * k, vitesse: 0.8 });
  },
  vitre(c, t) {
    reel(c, t, 'baie', { gain: 0.7 }); reel(c, t, 'verre', { gain: 0.3, vitesse: 0.6 }); reel(c, t, 'rampe', { gain: 0.6, vitesse: 1.15 });
  },
  poteau(c, t) {   // le fer qui sonne, et qui traîne dans l'aréna
    reel(c, t, 'fer', { gain: 1.25, vitesse: 1.12 }); reel(c, t, 'palet', { gain: 0.6 }); reel(c, t, 'fer', { gain: 0.5, vitesse: 1.5 });
    mode(c, t, 3000, 0.1, 0.6); mode(c, t, 3012, 0.1, 0.6);
  },
  echec(c, t, { poids = 700, bande = false } = {}) {   // le corps, l'épaulière ; un gros choc couche l'autre sur la glace ; dans la bande, elle tonne et la baie tremble
    const k = Math.max(0.5, Math.min(1.15, poids / 750));
    reel(c, t, 'corps', { gain: 0.95 * k }); reel(c, t + 0.006, 'sourd', { gain: 0.5 * k, vitesse: 0.95 });
    if (k > 0.85) { reel(c, t + 0.03, 'fouet', { gain: 0.25, vitesse: 0.7 }); reel(c, t + 0.38, 'corps', { gain: 0.35, vitesse: 0.85 }); }
    if (bande) { reel(c, t + 0.01, k > 0.85 ? 'choc' : 'rampe', { gain: 1.1 * k, vitesse: 0.92 }); reel(c, t + 0.02, 'bande', { gain: 0.45 * k, vitesse: 0.85 }); reel(c, t + 0.035, 'baie', { gain: 0.25 * k, vitesse: 0.75 }); }
  },
  sifflet(c, t, { duree = 0.35, coups = 1 } = {}) {   // un vrai arbitre ; court ou long selon ce qu'il siffle
    for (let k = 0; k < coups; k++) reel(c, t + k * (duree + 0.14), 'sifflet', { gain: 0.75, duree });
  },
  sirene(c, t, { chez } = {}) { const e = effetDe(chez, 'klaxon'); if (e) reel(c, t, e, { gain: 1.5 }); else piece(c, 'sirene', t); },
  // L'EFFET DE LA MAISON, au `moment` où leur vrai aréna le joue ; rien chez les autres
  maison(c, t, { chez, moment } = {}) { const e = effetDe(chez, moment); if (e) reel(c, t, e, { gain: 1.5 }); },
  miseEnJeu(c, t) {   // la rondelle sur la glace, puis deux ou trois coups de bâtons qui se croisent
    reel(c, t, 'mat', { gain: 0.5, vitesse: 0.9 });
    const n = Math.random() < 0.5 ? 2 : 3;
    for (let k = 0; k < n; k++) reel(c, t + 0.06 + k * 0.06 * al(0.3), k % 2 ? 'lame' : 'palet', { gain: 0.5, vitesse: 1.05 });
  },
  poing(c, t) { reel(c, t, 'cuir', { gain: 0.8 }); reel(c, t, 'sourd', { gain: 0.3, vitesse: 1.25 }); },
  feinte(c, t) { reel(c, t, 'palet', { gain: 0.24, vitesse: 1.15 }); reel(c, t + 0.09, 'palet', { gain: 0.3 }); },   // la rondelle d'un côté, de l'autre
  elan(c, t) { reel(c, t, 'fouet', { gain: 0.3, vitesse: 0.8 }); },
  plonge(c, t) { reel(c, t, 'corps', { gain: 0.45, vitesse: 1.1 }); reel(c, t + 0.05, 'neige', { gain: 0.5, vitesse: 1.2 }); },   // couché sur la glace, qui glisse
  porte(c, t) { reel(c, t, 'porte', { gain: 0.3 }); },
  // UN PARTISAN, seul dans les gradins : une cloche, un sifflet entre les doigts, ou quelques mains qui partent
  partisan(c, t) {
    const de = Math.random();
    if (de < 0.35) for (const d of [0, 0.22, 0.44, 0.58, 0.72]) reel(c, t + d * al(0.03), 'cloche', { gain: 0.1 });
    else if (de < 0.65) for (const d of Math.random() < 0.5 ? [0] : [0, 0.35]) { const f = 1900 * al(0.15); note(c, t + d, { freq: f, vers: f * 1.45, gain: 0.035, att: 0.03, dec: 0.28 }); }
    else for (const d of [0, 0.36, 0.72, 0.9, 1.08]) claque(c, t + d, 0.25);
  },
  // LE FREIN : les lames en travers qui raclent la glace (« chhhk ») — un souffle aigu qui part fort et s'éteint en un quart de
  // seconde, la neige qui gicle dessous, plus long et plus fort plus il allait vite ; tout au-dessus de 1 kHz, qu'un téléphone le rende.
  frein(c, t, { v = 6 } = {}) {
    const k = Math.min(1, 0.55 + v / 16);
    bruit(c, t, { gain: 0.62 * k * al(0.15), att: 0.008, dec: 0.18 + 0.1 * k, freq: 2600 * al(0.12), q: 1.6 });
    bruit(c, t + 0.03, { gain: 0.22 * k, att: 0.02, dec: 0.22 + 0.1 * k, freq: 1300 * al(0.1), q: 1.2 });
    reel(c, t + 0.02, 'neige', { gain: 0.4 * k, vitesse: 1.25 });
    bruit(c, t, { gain: 0.12 * k, att: 0.005, dec: 0.12, type: 'highpass', freq: 5000 });
  },
  refus(c, t) {   // ton geste n'est pas permis à cet instant : un toc de bois mat, deux fois, court (jamais un bip d'interface)
    for (const d of [0, 0.08]) note(c, t + d, { forme: 'triangle', freq: 260, vers: 190, gain: 0.55, att: 0.002, dec: 0.05, passeBas: 1200 }), bruit(c, t + d, { gain: 0.5, att: 0.001, dec: 0.025, freq: 650, q: 1.5 });
  },
  harpon(c, t, { discret = false } = {}) {   // discret : le petit harpon (`PETIT_HARPON`), le bâton qui frôle
    reel(c, t, 'lame', { gain: discret ? 0.2 : 0.55, vitesse: 1.25 });
  },
  ohhh(c, t, { double = false, grave = false } = {}) {
    if (grave) voix(c, t + 0.15, { de: [430, 800], a: [300, 620], att: 0.3, tenue: 0.3, rel: 1.5, gain: 0.75, vitesse: 0.85 });
    else voix(c, t + 0.12, { de: [560, 980], a: [400, 760], att: double ? 0.12 : 0.2, tenue: double ? 0.5 : 0.2, rel: double ? 1.4 : 0.8, gain: double ? 1.1 : 0.7 });
  },
  huees(c, t) { voix(c, t, { de: [330, 700], a: [300, 640], att: 0.5, tenue: 2.4, rel: 1.3, gain: 0.8, vitesse: 0.72 }); },
  ovation(c, t, { fort = true } = {}) {
    if (fort) mains(c, t, 1); else eclatDeFoule(c, t, 'foule-partisans', { gain: 0.45, att: 0.15, tenue: 2.6, rel: 1.8 });   // les visiteurs : une poignée des leurs, seuls à crier
    if (fort) eclatDeFoule(c, t + 2.2, 'foule-mains', { gain: 0.45, att: 0.3, tenue: 1.6, rel: 2 });
  },
  // L'ORGANISTE (js/orgue.js), un air du `moment` : à un arrêt il finit d'abord celui qu'il joue ; aux autres moments il en change.
  orgue(c, t, { moment = 'ouverture', chez } = {}) {
    if (orgue && orgue.c === c && orgue.fin > t) { if (moment === 'arret' || moment === 'tension') return; taireLOrgue(t, 0.12); }
    const air = prochainAir(moment, chez), [debut, duree] = AIRS[air], s = fouleReelle(c, 'orgue', t, { boucle: false, debut }), g = c.createGain();
    if (!s) return;
    g.gain.setValueAtTime(ORGUE.gain, t); s.connect(g); g.connect(sortie(c)); s.stop(t + duree);
    orgue = { c, g, s, fin: t + duree };
    const fete = moment === 'but' || moment === 'victoire';
    embarquer(c, t, air, Math.min(duree - 1, fete ? 9 : 5), fete ? 0.9 : 0.6);
  },
  montee(c, t) { eclatDeFoule(c, t, 'foule-montee', { gain: 0.38, att: 0.8, tenue: 2.6, rel: 2.5, vitesse: al(0.06) }); },
  // LE BUT DES LOCAUX : deux clameurs différentes, à gauche et à droite, la seconde qui embarque ; puis l'aréna qui crie d'une voix
  clameur(c, t) {
    eclatDeFoule(c, t, 'foule-but', { gain: 0.8, att: 0.1, tenue: 3.4, rel: 3, vitesse: al(0.05), debut: prochaineClameur(), x: -0.6 });
    eclatDeFoule(c, t + 0.25, 'foule-but', { gain: 0.7, att: 0.35, tenue: 3.2, rel: 3, vitesse: 1.06 * al(0.04), debut: prochaineClameur(), x: 0.6 });
  },
  // UN GROS JEU DES LOCAUX (une mise en échec, un arrêt, une punition tirée) : l'aréna se lève d'un coup, puis applaudit
  bravo(c, t, { force = 1 } = {}) {
    eclatDeFoule(c, t + 0.08, 'foule-but', { gain: 0.5 * force, att: 0.12, tenue: 0.7, rel: 1.3, vitesse: 1.05 * al(0.05), debut: prochaineClameur() });
    eclatDeFoule(c, t + 0.5, 'foule-mains', { gain: 0.3 * force, att: 0.4, tenue: 0.8, rel: 1.4, debut: Math.random() * 3 });
  },
  // LA FOULE CHAUDE, d'elle-même : « tac, tac, tac-tac-tac, HÉ ! » deux fois, ou des mains qui s'accélèrent
  chant(c, t) {
    if (Math.random() < 0.6) for (const k of [0, 2.1]) { for (const d of [0, 0.4, 0.8, 1, 1.2]) claque(c, t + (k + d) * al(0.006), 0.7); cri(c, t + k + 1.6, 0.75); }
    else for (let d = 0, pas = 0.55; pas > 0.17; d += pas, pas *= 0.9) claque(c, t + d, 0.45 + 0.5 * (0.55 - pas));
  },
};
/* La part de chaque coup qui part dans l'écho de l'aréna : ce qui se passe loin ou fort résonne ; le reste, 0,22. */
const LOIN = { partisan: 1, filet: 0.15, porte: 0.4, montee: 0.5, bande: 0.5, vitre: 0.5, poteau: 0.65, echec: 0.4, tir: 0.35, sifflet: 0.6, sirene: 0.7, maison: 0.9, orgue: 0.6, bravo: 0.45, chant: 0.5, ohhh: 0.4, huees: 0.4, clameur: 0.4, ovation: 0.5, refus: 0 };
/** Un coup : `nom` de COUPS, `delai` secondes plus tard, avec ses options (`x` : où il arrive, de -1 à 1). Silence si coupé. */
export function coupDeGlace(nom, delai = 0, opts = {}) {
  if (!sonsActifs() || !COUPS[nom]) return;
  try {
    const c = contexte();
    if (!c || c.state !== 'running') return;
    const t = c.currentTime + Math.max(0, delai);
    prise = ouvrirUnePrise(c, opts.x || 0, LOIN[nom] ?? 0.22, DES_GRADINS.has(nom) ? 'gradins' : 'gain');
    COUPS[nom](c, t, opts);
    if (CREUX[nom] && (nom !== 'maison' || effetDe(opts.chez, opts.moment))) creuser(maitre, t, nom === 'bande' && !(opts.v > 10) ? 0.9 : CREUX[nom]);
  } catch { /* un son qui casse ne casse pas le match */ } finally { prise = null; }
}
/* Ce que le match fait à la foule : une bosse d'intensité qui retombe. */
export function fouleReagit(quoi) {
  if (!sonsActifs()) return;
  try {
    if (quoi === 'tir') bosse(0.3, 2);
    else if (quoi === 'butLocaux') bosse(0.85, 10);
    else if (quoi === 'butVisiteurs') bosse(-0.1, 4);
    else if (quoi === 'echec') bosse(0.3, 2);
    else if (quoi === 'punition') bosse(0.15, 3);
    else if (quoi === 'bagarre') bosse(0.75, 6);   // les gants tombent : toute l'aréna debout
  } catch { /* rien */ }
}
/** Au départ de l'écran : la foule se tait, et ses boucles s'arrêtent. */
export function couperLaGlace() {
  pretes.clear(); atelier = null; repos = 0;
  if (orgue) taireLOrgue(orgue.c.currentTime, 0.2);
  if (!foule) return;
  const F = foule, t = F.c.currentTime;
  foule = null; clearTimeout(F.minuterie);
  F.g.gain.setTargetAtTime(0.0001, t, 0.3);
  for (const x of F.sources) x.stop(t + 1.5);
}
