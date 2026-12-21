/*
 * LE BÂTON QUI FEINTE LE GARDIEN, MESURÉ AVEC UN HUMAIN SIMULÉ (JP, 20 déc. 2026 : *séparer bâton et patinage légèrement* ;
 * *je veux pouvoir feinter le gardien avec mouvement du stick* ; puis, sur carte : la direction elle-même, pas de commande
 * neuve ; le gardien qui pousse, oui ; un gardien un peu moins large). Principe de JP : *feel right, pas l'être*.
 *
 * L'ÉCHAPPÉE : ton porteur part de la ligne bleue adverse, seul, lancé au filet. Il la finit de trois façons, avec la main
 * d'un humain moyen (il voit en retard, il vise au jugé) :
 *
 *   droit        il fonce et tire à un coin au hasard, de 5 à 9 m ;
 *   feinte       le bouton Y d'un côté, de 6 à 9 m, puis le tir de l'autre, de 0,15 à 0,35 s plus tard ;
 *   maniement    de 7 à 10 m, la direction poussée d'un côté (0,2 à 0,45 s), puis de l'autre (0,1 à 0,3 s) : la lame part
 *                avant le corps (`MANIEMENT`) ; et le tir de ce côté-là.
 *
 * Avant (le gardien de 1,0 m sans poussée, la lame qui ne part pas) et après. Les cotes tirées au sort : Arrêts 8 à 16, Tir et
 * Jeu 6 à 18. Sous un bâton collé, la rondelle perdue au maniement. LA CONDUITE : en ligne droite la lame ne bouge pas ; au
 * virage, le corps tourne aussi vite qu'avant (rien de plus mou), la rondelle part plus tôt de côté, et elle reste sur la lame.
 *
 *   node scripts/mesure_maniement.mjs        (MANIEMENT_ESSAIS, 300 par façon ; une quinzaine de secondes)
 */
import { borne, exiger, informer, verdict } from './verdict.mjs';
import { nouvelleGlace, avancer, lame, parametresDuPatineur, parametresDuGardien, LIGNE_BUT, BLEUE, BATON, GARDIEN, MANIEMENT, L } from '../js/physique.js';
import { generateur } from '../js/util.js';

const N = +(process.env.MANIEMENT_ESSAIS || 300), DT = 1 / 60, BOUT = L / 2;
const pc = x => `${Math.round(x * 100)} %`;
const AUJOURD = { demi: GARDIEN.demi, vite: GARDIEN.poussee.vite, mort: MANIEMENT.mort };
/* Le jeu d'avant (le 20 déc. 2026, avant les réponses de JP) ou d'aujourd'hui. */
const regler = avant => { GARDIEN.demi = avant ? 1.0 : AUJOURD.demi; GARDIEN.poussee.vite = avant ? Infinity : AUJOURD.vite; MANIEMENT.mort = avant ? 2 : AUJOURD.mort; };

/* Une glace, ton porteur `toi` à (x, y) lancé à `v` m/s vers +x ; le plot (l'adversaire) loin dans un coin, ou collé à lui. */
function porteur(graine, { x = BLEUE + 1, y = 0, v = 7, arrets = 10, tir = 10, jeu = 10 } = {}) {
  const e = nouvelleGlace(graine), [toi, plot] = e.patineurs;
  toi.p = parametresDuPatineur({ tir, jeu });
  e.gardien.p = parametresDuGardien({ arrets });
  Object.assign(toi, { x, y, cap: 0, vx: v, vy: 0 });
  Object.assign(plot, { x: -(BOUT - 4.5), y: -10, poste0: null });
  const lm = lame(toi); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: v, vy: 0, porteur: toi.id });
  return { e, toi, plot };
}
function jouer(e, entrees, s, fin = () => false) {
  const ev = [];
  for (let t = 0; t < s - 1e-9 && !fin(e); t += DT) ev.push(...avancer(e, entrees(e), DT));
  return ev;
}

function essai(facon, i, colle = false) {
  const de = generateur(`maniement-${facon}-${i}`), entre = (a, b) => a + de() * (b - a);
  const cotes = { arrets: Math.round(entre(8, 16)), tir: Math.round(entre(6, 18)), jeu: Math.round(entre(6, 18)) };
  const { e, toi, plot } = porteur(`ech-${facon}-${i}`, cotes);
  const id = toi.id, R = e.rondelle;
  const dBut = () => LIGNE_BUT - toi.x;
  const vers = () => ({ x: 1, y: -toi.y * 0.25 });   // la direction au filet, au jugé
  const cote = de() < 0.5 ? 1 : -1;                   // le côté où il ira (le tir)
  const ev = [];
  // collé, le défenseur est son ombre, à 1 m de côté, debout, sans harponner : on mesure ce que le maniement coûte seul
  const suit = () => { if (colle) Object.assign(plot, { x: toi.x, y: toi.y - 1.0, vx: toi.vx, vy: toi.vy, cap: toi.cap, auSol: 0 }); return {}; };
  const go = (f, s, fin) => ev.push(...jouer(e, () => ({ [id]: f(), ...suit() }), s, fin));
  const tirer = c => { const y = c * entre(0.5, 1); go(() => ({ x: 1, y, tir: true }), DT); go(() => ({ x: 1, y }), 1.5); };
  const tient = () => R.porteur === id;
  if (facon === 'droit') {
    const D = entre(5, 9);
    go(vers, 6, () => dBut() < D || !tient());
    if (tient()) tirer(cote);
  } else if (facon === 'feinte') {
    const D = entre(6, 9);
    go(vers, 6, () => dBut() < D || !tient());
    if (tient()) {
      go(() => ({ x: 1, y: -cote * 0.6, feinte: true }), DT);
      go(vers, 0.15 + entre(0.15, 0.35), () => !tient());
      if (tient()) tirer(cote);
    }
  } else {
    const D = entre(7, 10);
    go(vers, 6, () => dBut() < D || !tient());
    if (tient()) {
      // la direction poussée d'un côté (le corps commence à tourner, la lame y est déjà), puis de l'autre, et le tir de ce côté
      go(() => ({ x: 0.45, y: -cote * 0.9 }), entre(0.2, 0.45), () => !tient());
      go(() => ({ x: 0.45, y: cote * 0.9 }), entre(0.1, 0.3), () => !tient());
      if (tient()) tirer(cote);
    }
  }
  if (!ev.some(x => x.type === 'but' || x.type === 'arret')) ev.push(...jouer(e, () => ({}), 1.5));
  return { cotes, but: ev.some(x => x.type === 'but'), perdue: ev.some(x => x.type === 'perdue' && x.maniement), tire: ev.some(x => x.type === 'tir') };
}

const NOMS = { droit: 'droit, le tir à un coin', feinte: 'par la feinte (Y), le tir de l\'autre côté', maniement: 'au maniement (la direction d\'un côté puis de l\'autre), le tir de ce côté' };
const part = l => (l.length ? l.filter(r => r.but).length / l.length : NaN);
const mesurer = () => {
  const M = {};
  for (const facon of Object.keys(NOMS)) {
    const rs = Array.from({ length: N }, (_, i) => essai(facon, i));
    M[facon] = { buts: part(rs), tirs: rs.filter(r => r.tire).length, arrets: [part(rs.filter(r => r.cotes.arrets <= 11)), part(rs.filter(r => r.cotes.arrets >= 13))] };
  }
  const colles = Array.from({ length: N }, (_, i) => essai('maniement', i, true)), perdue = l => l.filter(r => r.perdue).length / l.length;
  M.perdue = perdue(colles);
  M.perdueJeu = [perdue(colles.filter(r => r.cotes.jeu <= 11)), perdue(colles.filter(r => r.cotes.jeu >= 13))];
  return M;
};
regler(true); const avant = mesurer();
regler(false); const apres = mesurer();
informer('la lame (`MANIEMENT`) : sa portée de côté ; sa vitesse, Jeu 1 à 20 ; le gardien : sa demi-largeur', `${MANIEMENT.portee} m ; ${MANIEMENT.vite[0]} à ${MANIEMENT.vite[1]} m/s ; ${GARDIEN.demi} m`);
for (const facon of Object.keys(NOMS)) informer(`l'échappée finie ${NOMS[facon]} : avant ; aujourd'hui`, `${pc(avant[facon].buts)} ; ${pc(apres[facon].buts)} (${apres[facon].tirs} tirs sur ${N})`);
const m = apres.maniement;
informer('. Arrêts 8-11 contre 13-16 : droit ; feinte (Y) ; maniement', ['droit', 'feinte', 'maniement'].map(k => `${pc(apres[k].arrets[0])} contre ${pc(apres[k].arrets[1])}`).join(' ; '));
informer('le maniement sous un bâton collé : la rondelle perdue ; Jeu 6-11 contre 13-18', `${pc(apres.perdue)} ; ${pc(apres.perdueJeu[0])} contre ${pc(apres.perdueJeu[1])}`);

// LA CONDUITE. Ton porteur lancé à 7 m/s vers +x : tout droit 2 s ; puis la direction tournée de 90° (vers +y), 1 s.
const conduite = avecLaLame => {
  MANIEMENT.mort = avecLaLame ? AUJOURD.mort : 2;
  const { e, toi } = porteur('conduite', { x: -10, y: -5 });
  let bouge = 0;
  const lat0 = toi.lat;
  jouer(e, () => ({ [toi.id]: { x: 1, y: 0 } }), 2, () => { bouge = Math.max(bouge, Math.abs(toi.lat - lat0)); return false; });
  const R = e.rondelle, y0 = R.y - toi.y;
  let tCap = null, tRondelle = null, t = 0, perdue = false;
  jouer(e, () => ({ [toi.id]: { x: 0, y: 1 } }), 1, () => {
    t += DT;
    if (tCap == null && toi.cap > Math.PI / 4) tCap = t;
    if (tRondelle == null && R.y - toi.y - y0 > 0.3) tRondelle = t;
    if (R.porteur !== toi.id) perdue = true;
    return false;
  });
  MANIEMENT.mort = AUJOURD.mort;
  return { bouge, tCap, tRondelle, vy: toi.vy, perdue };
};
const sans = conduite(false), avec = conduite(true);
const ms = x => (x == null ? '-' : `${Math.round(x * 1000)} ms`);
informer('la conduite, au virage de 90° : le corps à 45° ; la rondelle à 0,3 m de côté ; la vitesse dans la nouvelle direction après 1 s (sans la lame ; avec)',
  `${ms(sans.tCap)} ; ${ms(avec.tCap)} — ${ms(sans.tRondelle)} ; ${ms(avec.tRondelle)} — ${sans.vy.toFixed(2)} ; ${avec.vy.toFixed(2)} m/s`);

// Les fourchettes (crédibles, pas des cibles ; JP : *moins arcade*, *feel right*) : une échappée à la LNH finit au but de 25
// à 35 % du temps (tirs de pénalité et fusillades). Le maniement RAPPORTE, jamais un but sûr ; le tir droit marque parfois
// (JP : *gardien large comme avant*), bien moins qu'au maniement ; un grand gardien et un manieur s'y sentent.
borne('l\'échappée finie au maniement', m.buts, 0.2, 0.45);
// JP, 20 déc. 2026, sur carte : *gardien large comme avant* : le tir droit passe rarement, c'est la feinte qui le bat
borne('. finie droit : rarement, bien moins qu\'à la feinte', apres.droit.buts, 0, m.buts / 2);
borne('. finie par la feinte (Y), jamais un but sûr', apres.feinte.buts, 0, 0.5);
exiger('. un grand gardien (Arrêts 13 et plus) s\'y laisse moins prendre', m.arrets[1] < m.arrets[0], `${pc(m.arrets[0])} → ${pc(m.arrets[1])}`);
borne('sous un bâton collé, le maniement coûte parfois la rondelle', apres.perdue, 0.03, 0.25);
exiger('. et un manieur (Jeu 13 et plus) la perd nettement moins', apres.perdueJeu[1] < 0.7 * apres.perdueJeu[0], `${pc(apres.perdueJeu[0])} → ${pc(apres.perdueJeu[1])}`);
exiger('tout droit, sans toucher à la direction, la lame ne bouge pas', avec.bouge < 0.01, `${avec.bouge.toFixed(3)} m`);
exiger('au virage, le corps tourne aussi vite qu\'avant (rien de plus mou) et garde sa vitesse', avec.tCap <= sans.tCap + 1e-9 && avec.vy >= sans.vy - 0.05, `${ms(avec.tCap)} contre ${ms(sans.tCap)} ; ${avec.vy.toFixed(2)} contre ${sans.vy.toFixed(2)} m/s`);
exiger('. la rondelle part de côté avant le corps, plus tôt qu\'avant, et reste sur la lame', avec.tRondelle != null && (sans.tRondelle == null || avec.tRondelle < sans.tRondelle) && !avec.perdue, `${ms(avec.tRondelle)} contre ${ms(sans.tRondelle)}`);
void BATON;
verdict('Le maniement du bâton');
