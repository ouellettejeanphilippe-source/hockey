/*
 * CE QU'UN TÉLÉPHONE ENTEND DES SONS DE SUR GLACE (JP, 19 déc. 2026 : *améliorer sfx*, après avoir joué au téléphone). Un
 * haut-parleur de téléphone ne rend presque rien sous ≈ 300 Hz : un coup fait de graves (la mise en échec à 80 → 30 Hz)
 * y est muet. Chaque coup de js/sons-glace.js est rendu hors ligne dans Chromium (un `OfflineAudioContext` à la place du
 * contexte du jeu, rien ne joue), puis mesuré : son niveau au-dessus de 300 Hz (un filtre passe-haut d'ordre 2, en dB
 * sous la pleine échelle, la crête sur 10 ms) et la part de son énergie qu'il y garde.
 *
 *   node scripts/essai_sons_glace.mjs http://localhost:8000      (une quinzaine de secondes)
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { exiger, informer, verdict } from './verdict.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); }
catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;
const BASE = process.argv[2] || 'http://localhost:8000';

// Les coups qu'on entend au téléphone, et la barre : au-dessus de 300 Hz, au moins `PLANCHER` dB sous la pleine échelle (le
// sifflet y fait −16, le poteau −9, la bande −17) et au moins `PART` de son énergie — sinon c'est un coup de graves qu'un
// téléphone ne rend pas. Mesuré le 19 déc. 2026 avant la retouche : la mise en échec 1 à 2 % (la douce −33 dB), la réception
// d'une passe −40 dB, le coup de poing 7 %, le refus −33 dB.
const MAISONS = [['CBJ', 'but'], ['TBL', 'but'], ['FLA', 'but'], ['ARI', 'but'], ['CGY', 'but'], ['WSH', 'but'], ['SEA', 'klaxon'], ['CAR', 'periode'], ['OTT', 'entree'], ['VGK', 'entree'], ['MTL', 'but'], ['CAR', 'but']];   // les deux derniers : rien à dire à ce moment, donc le silence
const MUETS = 2;
const COUPS = [['tir', { v: 30 }], ['tir', { v: 15 }], ['passe', {}], ['reception', {}], ['arret', {}], ['arret', { mitaine: true }], ['filet', {}], ['plonge', {}], ['bande', { v: 10 }], ['echec', { poids: 900 }], ['echec', { poids: 350 }], ['echec', { poids: 900, bande: true }], ['poteau', {}], ['sifflet', {}], ['harpon', {}], ['miseEnJeu', {}], ['refus', {}], ['poing', {}], ['frein', { v: 8 }], ['frein', { v: 4 }], ['orgue', { moment: 'ouverture' }], ['orgue', { moment: 'arret' }], ['orgue', { moment: 'punition' }], ['orgue', { moment: 'but' }], ['bravo', {}], ['chant', {}], ['clameur', {}], ...MAISONS.map(([chez, moment]) => moment === 'klaxon' ? ['sirene', { chez }] : ['maison', { chez, moment }])];
const PLANCHER = -26, PART = 0.15, FENETRE = 1.5, LONGUE = 8;   // un effet de maison dure jusqu'à 5,5 s, plus l'écho : la fenêtre suivante ne doit pas l'entendre
const DEBUTS = COUPS.map((_, i) => { const n = Math.max(0, i - (COUPS.length - MAISONS.length)); return (i - n) * FENETRE + n * LONGUE; });

const b = await chromium.launch();
const p = await b.newPage();
await p.addInitScript(({ duree }) => {
  // Le contexte du jeu, remplacé par un rendu hors ligne de toute la série : un coup toutes les `fen` s.
  const Vrai = OfflineAudioContext;
  class HorsLigne extends Vrai {
    constructor() { super(1, Math.ceil(44100 * duree), 44100); }
    get state() { return 'running'; }
    resume() { return Promise.resolve(); }
  }
  window.AudioContext = HorsLigne; window.webkitAudioContext = HorsLigne;
  // le hasard de chaque coup (sa hauteur, son gain, ±15 %), semé : la même mesure à chaque passage
  let a = 0x9e3779b9, b2 = 0x243f6a88, c2 = 0xb7e15162, d2 = 7;
  Math.random = () => { a |= 0; b2 |= 0; c2 |= 0; d2 |= 0; const t = (a + b2 | 0) + d2 | 0; d2 = d2 + 1 | 0; a = b2 ^ (b2 >>> 9); b2 = c2 + (c2 << 3) | 0; c2 = (c2 << 21) | (c2 >>> 11); c2 = c2 + t | 0; return (t >>> 0) / 4294967296; };
}, { duree: DEBUTS.at(-1) + LONGUE });
await p.goto(`${BASE}/index.html`);
const r = await p.evaluate(async ({ coups, debuts, fen }) => {
  const sons = await import('/js/sons.js'), glace = await import('/js/sons-glace.js');
  await (await import('/js/sons-banque.js')).chargerLaBanque();
  await glace.preparerLaMaison('CBJ');
  sons.activerSons(true);
  const c = sons.contexte();
  coups.forEach(([nom, o], i) => glace.coupDeGlace(nom, debuts[i] + 0.1, o));   // 0,1 s plus tard : le frappé part 40 ms avant son instant
  const buf = await c.startRendering(), d = buf.getChannelData(0), sr = buf.sampleRate;
  // Le passe-haut de 300 Hz, ordre 2 (Butterworth, formules de RBJ).
  const w = 2 * Math.PI * 300 / sr, al = Math.sin(w) / Math.SQRT2, cw = Math.cos(w), a0 = 1 + al;
  const b0 = (1 + cw) / 2 / a0, b1 = -(1 + cw) / a0, b2 = b0, a1 = -2 * cw / a0, a2 = (1 - al) / a0;
  return coups.map((_, i) => {
    const deb = Math.floor(debuts[i] * sr), fin = Math.floor((debuts[i] + fen) * sr), N = Math.floor(0.01 * sr);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, tout = 0, haut = 0, crete = 0, fenetre = 0, k = 0;
    for (let j = deb; j < fin; j++) {
      const x = d[j], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = x; y2 = y1; y1 = y;
      tout += x * x; haut += y * y; fenetre += y * y;
      if (++k === N) { crete = Math.max(crete, Math.sqrt(fenetre / N)); fenetre = 0; k = 0; }
    }
    return { db: 20 * Math.log10(Math.max(1e-9, crete)), part: tout ? haut / tout : 0 };
  });
}, { coups: COUPS, debuts: DEBUTS, fen: FENETRE });
await b.close();

const nom = i => `${COUPS[i][0]}${Object.keys(COUPS[i][1]).length ? ` ${JSON.stringify(COUPS[i][1]).replace(/[{}"]/g, '')}` : ''}`;
informer('Au-dessus de 300 Hz (ce qu\'un téléphone rend) : la crête sur 10 ms, la part de l\'énergie', r.map((x, i) => `${nom(i)} ${x.db.toFixed(1)} dB (${Math.round(x.part * 100)} %)`).join(' · '));
for (const [i, x] of r.slice(-MUETS).entries()) exiger(`${nom(r.length - MUETS + i)} : le silence`, x.db < -60, `${x.db.toFixed(1)} dB`);
for (const [i, x] of r.slice(0, -MUETS).entries()) exiger(`${nom(i)} s'entend au téléphone : au moins ${PLANCHER} dB et ${PART * 100} % de son énergie au-dessus de 300 Hz`, x.db >= PLANCHER && x.part >= PART, `${x.db.toFixed(1)} dB, ${Math.round(x.part * 100)} % de son énergie`);
verdict('Les sons de Sur glace, au téléphone');
