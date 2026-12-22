/*
 * SUR GLACE - L'AIMANT (JP, 22 déc. 2026, tel quel : *Aussi, la puck devrait légèrement s'aimanter aux joueurs, passes ou rondelle
 * libre, sans trop le faire* ; js/physique.js `AIMANT`). Des scènes réglées : la même rondelle, la même glace, l'aimant au réglage du
 * jeu puis coupé (`AIMANT.passe` et `AIMANT.libre` à 0) ; l'écart entre les deux routes, au plus, jusqu'à ce qu'on la prenne.
 *
 *   ce qui dévie     une rondelle libre lente qui passe à 2,5 m de la lame d'un joueur seul ; une passe qui arrive à 1,5 m de
 *                    côté de la palette de son receveur : elles dévient, et moins que `AIMANT_MAX` m ;
 *   ce qui ne dévie  un tir, un retour encore rapide, un lancer de chez soi (le dégagement), la mise au jeu, un gardien, un joueur
 *                    tombé, un joueur qui vient de la perdre (`lachee`), deux adversaires à la même distance, un adversaire près de
 *                    la ligne d'une passe qui ne lui est pas faite : pas d'un millimètre ;
 *   en match         sur AIMANT_MATCHS matchs (4 par défaut ; l'humain simulé, le fonceur) : la déviation de chaque épisode,
 *                    en moyenne et au plus, sous `AIMANT_MAX`.
 *
 *   node scripts/check_aimant.mjs
 */
import { borne, exiger, informer, verdict } from './verdict.mjs';
import { nouveauMatch, avancer, surGlace, lame, parametresDuPatineur, parametresDuGardien, AIMANT, AIMANT_MESURE } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { joueurHumain } from './lib/joueur_glace.mjs';

const AIMANT_MAX = 0.6;   // m : ce que le réglage du jeu ne dépasse jamais (le léger, mesuré au plus à ... m sur 60 matchs)
const PAS = 1 / 120, hyp = Math.hypot, JEU = { passe: AIMANT.passe, libre: AIMANT.libre };
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + i, nom: `${tag} ${poste}`, poste, ligne: 0, p: parametresDuPatineur() })),
  ...[0, 1].map(i => ({ id: k0 + 20 + i, nom: `${tag} D${i}`, poste: 'D', ligne: 0, p: parametresDuPatineur() })),
], gardien: { nom: `${tag} G`, p: parametresDuGardien() } });

// `place(e)` pose la scène (les joueurs qu'elle veut, la rondelle) ; tous les autres restent au loin, immobiles. Rend la route.
function route(place, avecAimant, jusque = null) {
  Object.assign(AIMANT, avecAimant ? JEU : { passe: 0, libre: 0 });
  const e = nouveauMatch({ graine: 'aimant', A: club('A', 100), B: club('B', 200), periode: 120, humain: null, ia: decisionIA });
  for (let t = 0; t < 10 && (e.mej || e.arret || !e.enJeu); t += PAS) avancer(e, {}, PAS);
  e.apresMej = -99;
  const tous = [...surGlace(e, 'A'), ...surGlace(e, 'B')];
  tous.forEach((s, i) => Object.assign(s, { x: -24 + (i % 6) * 0.9, y: i < 5 ? 12 : -12, vx: 0, vy: 0, cap: 0, lachee: 0 }));
  place(e, surGlace(e, 'A'), surGlace(e, 'B'));
  const pose = tous.map(s => ({ s, x: s.x, y: s.y, vx: s.vx, vy: s.vy, cap: s.cap, auSol: s.auSol, lachee: s.lachee, av: s.av, lat: s.lat }));
  const R = e.rondelle, out = [];
  for (let k = 0; k < 240 && !R.porteur; k++) {
    for (const p of pose) Object.assign(p.s, { x: p.x + p.vx * k * PAS, y: p.y + p.vy * k * PAS, vx: p.vx, vy: p.vy, cap: p.cap, auSol: p.auSol, lachee: p.lachee, av: p.av, lat: p.lat });
    avancer(e, {}, PAS);
    out.push({ x: R.x, y: R.y });
    if (!e.enJeu || (jusque && jusque(R, e))) break;
  }
  Object.assign(AIMANT, JEU);
  return out;
}
const ecart = (place, jusque) => { const a = route(place, true, jusque), b = route(place, false, jusque); let m = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) m = Math.max(m, hyp(a[i].x - b[i].x, a[i].y - b[i].y)); return m; };
// une rondelle libre lente, de gauche à droite, qui passe à `cote` m de la lame de `s` posé au centre, lui face à elle
const libre = (e, s, cote, v = 5, extra = {}) => {
  Object.assign(s, { x: 0, y: 0, vx: 0, vy: 0, cap: Math.PI, lachee: 0, auSol: 0 });
  const l = lame(s);
  Object.assign(e.rondelle, { x: l.x - 5, y: l.y + cote, vx: v, vy: 0, z: 0, vz: 0, porteur: null, passeDe: null, passeVers: null, dernier: { equipe: 'B', id: 'B:999', t: e.t, x: 5, lance: false }, ...extra });
};
const cas = {
  'une rondelle libre lente passe à 2,5 m de sa lame': (e, A) => { libre(e, A[0], 2.5); },
  'une passe arrive à 1,5 m de côté de sa palette': (e, A) => {
    const m = A[0]; Object.assign(m, { x: 0, y: 0, vx: 0, vy: 0, cap: 0, lachee: 0 });
    const l = lame(m);
    // de haut en bas, sa route à 1,5 m de côté de la palette
    Object.assign(e.rondelle, { x: l.x + 1.5, y: l.y + 12, vx: 0, vy: -16, z: 0, vz: 0, porteur: null, passeDe: A[1].id, passeVers: m.id, passeVive: true, dernier: { equipe: 'A', id: A[1].id, t: e.t, x: l.x, lance: true } });
  },
};
const jamais = {
  'un tir': (e, A) => { libre(e, A[0], 2.5, 5, { dernier: { equipe: 'B', id: 'B:999', t: e.t, x: 5, lance: true, tir: true } }); },
  'un retour encore rapide (12 m/s)': (e, A) => { libre(e, A[0], 2.5, 12); },
  'un lancer de chez soi (le dégagement)': (e, A) => { const a = e.equipes.B.attaque; libre(e, A[0], 2.5, 5, { dernier: { equipe: 'B', id: 'B:999', t: e.t, x: -a * 20, lance: true } }); },
  'la mise au jeu (0,5 s après la chute)': (e, A) => { libre(e, A[0], 2.5); e.apresMej = e.t - 0.5; },
  // la rondelle lente devant le filet de A, personne d'autre que son gardien près d'elle
  'un gardien seul': (e, A) => { const a = e.equipes.A.attaque; Object.assign(e.rondelle, { x: -a * 21, y: 3, vx: 0, vy: -2.5, z: 0, vz: 0, porteur: null, passeDe: null, passeVers: null, dernier: { equipe: 'B', id: 'B:999', t: e.t, x: 0, lance: false } }); },
  'un joueur tombé': (e, A) => { libre(e, A[0], 2.5); A[0].auSol = 3; },
  'un joueur qui vient de la perdre': (e, A) => { libre(e, A[0], 2.5); A[0].lachee = 3; },
  // au même endroit, même main, même cap : la même lame (elle suit la rondelle pendant le pas ; posée à côté, la sienne s'en approchait de 0,5 m)
  'deux adversaires à la même distance': (e, A, B) => { libre(e, A[0], 2.5); Object.assign(B[0], { x: 0, y: 0, vx: 0, vy: 0, cap: Math.PI, lachee: 0, auSol: 0 }); B[0].av = A[0].av; B[0].lat = A[0].lat; },
  'un adversaire près de la ligne d\'une passe qui ne lui est pas faite': (e, A, B) => {
    const m = A[0]; Object.assign(m, { x: -16, y: 0, vx: 0, vy: 0, cap: 0, lachee: 0 });
    Object.assign(B[0], { x: 0, y: 2, vx: 0, vy: 0, cap: -Math.PI / 2, lachee: 0 });
    Object.assign(e.rondelle, { x: 10, y: 0, vx: -16, vy: 0, z: 0, vz: 0, porteur: null, passeDe: A[1].id, passeVers: m.id, passeVive: true, dernier: { equipe: 'A', id: A[1].id, t: e.t, x: 10, lance: true } });
  },
};
informer('le réglage du jeu : la force à la lame (passe ; libre), m/s² ; les rayons, m', `${AIMANT.passe} ; ${AIMANT.libre} · ${AIMANT.rayonPasse} ; ${AIMANT.rayonLibre}`);
for (const [nom, place] of Object.entries(cas)) borne(`${nom} : elle dévie (m, au plus ${AIMANT_MAX})`, ecart(place), 0.005, AIMANT_MAX);
// la passe à un autre : jugée jusqu'à ce qu'elle ait passé l'adversaire (au bout, son receveur l'attire, c'est permis)
const JUSQUE = { 'la mise au jeu (0,5 s après la chute)': (R, e) => e.t - e.apresMej > AIMANT.mej, 'un adversaire près de la ligne d\'une passe qui ne lui est pas faite': R => R.x < -6 };
for (const [nom, place] of Object.entries(jamais)) borne(`jamais : ${nom} (m)`, ecart(place, JUSQUE[nom]), 0, 0);

// en match
const N = +(process.env.AIMANT_MATCHS || 4);
for (const k of ['passe', 'libre']) Object.assign(AIMANT_MESURE[k], { n: 0, somme: 0, max: 0, A: 0, B: 0 });
for (let g = 0; g < N; g++) {
  const e = nouveauMatch({ graine: `aimant-${g}`, A: club('TOI', 100), B: club('EUX', 200), periode: 120, humain: 'A', ia: decisionIA });
  const robot = joueurHumain(`aimant-${g}`, 'fonceur');
  for (let k = 0; !e.match.fini && k < 120 * 60 * 25; k++) avancer(e, robot(e, 'A'), PAS);
}
for (const k of ['passe', 'libre']) {
  const M = AIMANT_MESURE[k];
  informer(`${N} matchs, ${k === 'passe' ? 'les passes' : 'les rondelles libres'} : épisodes par match ; déviation moyenne ; au plus`, `${(M.n / N).toFixed(1)} ; ${(M.somme / Math.max(1, M.n)).toFixed(3)} m ; ${M.max.toFixed(2)} m`);
  borne(`en match, ${k === 'passe' ? 'une passe' : 'une rondelle libre'} ne dévie jamais plus de ${AIMANT_MAX} m`, M.max, 0, AIMANT_MAX);
}
exiger('en match, l\'aimant a servi', AIMANT_MESURE.passe.n + AIMANT_MESURE.libre.n > 0);
verdict('Sur glace - l\'aimant');
