/*
 * LE BÂTON QUI FEINTE LE GARDIEN, MESURÉ AVEC UN HUMAIN SIMULÉ (JP, 20 déc. 2026 : *séparer bâton et patinage légèrement* ;
 * *je veux pouvoir feinter le gardien avec mouvement du stick*). Une échappée : ton porteur part de la ligne bleue adverse,
 * seul, lancé au filet ; personne ne le rattrape. Il la finit de quatre façons, avec la main d'un humain moyen (il voit en
 * retard, il vise au jugé, il ne choisit pas toujours le bon côté) :
 *
 *   droit        il fonce et tire à un coin au hasard, de 5 à 9 m ;
 *   feinte       le bouton Y d'un côté, de 6 à 9 m, puis le tir de l'autre, de 0,15 à 0,35 s plus tard ;
 *   patin        il patine de biais d'un côté (le jeu du bâton d'avant : c'est le corps qui porte la rondelle), puis le tir de l'autre ;
 *   maniement    le patin droit au filet, la rondelle portée sur la lame d'un côté (`lame`, 0,2 à 0,45 s), ramenée de
 *                l'autre, et le tir de ce côté-là, de 0,1 à 0,3 s plus tard (`MANIEMENT`).
 *
 * Le gardien, le tireur et le manieur ont des cotes tirées au sort (Arrêts 8 à 16, Tir et Jeu 6 à 18). La part des
 * échappées qui finissent au but, par façon ; et sous un bâton adverse, la part des rondelles perdues au maniement.
 *
 *   node scripts/mesure_maniement.mjs        (MANIEMENT_ESSAIS, 300 par façon ; une minute)
 */
import { borne, exiger, informer, verdict } from './verdict.mjs';
import { nouvelleGlace, avancer, lame, parametresDuPatineur, parametresDuGardien, LIGNE_BUT, BLEUE, FEINTE, GARDIEN, MANIEMENT, L } from '../js/physique.js';
import { generateur } from '../js/util.js';

const N = +(process.env.MANIEMENT_ESSAIS || 300), DT = 1 / 60, BOUT = L / 2;
const pc = x => `${Math.round(x * 100)} %`;

/* Une échappée : ton porteur à la bleue, lancé ; le plot (l'adversaire) loin dans un coin, ou collé à lui (`colle`). */
function echappee(graine, { arrets, tir, jeu, colle = false }) {
  const e = nouvelleGlace(graine), [toi, plot] = e.patineurs;
  toi.p = parametresDuPatineur({ tir, jeu });
  e.gardien.p = parametresDuGardien({ arrets });
  Object.assign(toi, { x: BLEUE + 1, y: 0, cap: 0, vx: 7, vy: 0 });
  Object.assign(plot, colle ? { x: BLEUE + 0.3, y: 1.0, cap: 0, vx: 7, vy: 0, poste0: null } : { x: -(BOUT - 4.5), y: -10, poste0: null });
  const lm = lame(toi); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 7, vy: 0, porteur: toi.id });
  return { e, toi, plot };
}
/* Jouer jusqu'à ce que `fin(e)` dise oui (au plus `s` s), les entrées rendues par `entrees(e)` à chaque pas. */
function jouer(e, entrees, s, fin = () => false) {
  const ev = [];
  for (let t = 0; t < s - 1e-9 && !fin(e); t += DT) ev.push(...avancer(e, entrees(e), DT));
  return ev;
}

function essai(facon, i, colle = false) {
  const de = generateur(`maniement-${facon}-${i}`), entre = (a, b) => a + de() * (b - a);
  const cotes = { arrets: Math.round(entre(8, 16)), tir: Math.round(entre(6, 18)), jeu: Math.round(entre(6, 18)) };
  const { e, toi, plot } = echappee(`ech-${facon}-${i}`, { ...cotes, colle });
  const id = toi.id, R = e.rondelle;
  const dBut = () => LIGNE_BUT - toi.x;
  const vers = (y = 0) => ({ x: 1, y: (y - toi.y) * 0.25 });   // le bâton au filet, au jugé
  const cote = de() < 0.5 ? 1 : -1;                            // le côté où il ira (le tir)
  const ev = [];
  // collé, le défenseur est son ombre, à 1,2 m de côté, à sa vitesse, debout, sans harponner : on mesure ce que le maniement coûte seul
  const suit = () => { if (colle) Object.assign(plot, { x: toi.x, y: toi.y - 1.2, vx: toi.vx, vy: toi.vy, cap: toi.cap, auSol: 0 }); return {}; };
  const go = (f, s, fin) => ev.push(...jouer(e, () => ({ [id]: f(), ...suit() }), s, fin));
  const tirer = c => { const y = c * entre(0.5, 1); go(() => ({ x: 1, y, tir: true }), DT); go(() => ({ x: 1, y }), 1.5); };
  const tient = () => R.porteur === id;
  if (facon === 'droit') {
    const D = entre(5, 9);
    go(() => vers(), 6, () => dBut() < D || !tient());
    if (tient()) tirer(cote);
  } else if (facon === 'feinte') {
    const D = entre(6, 9);
    go(() => vers(), 6, () => dBut() < D || !tient());
    if (tient()) {
      go(() => ({ x: 1, y: -cote * 0.6, feinte: true }), DT);
      go(() => vers(), FEINTE.duree * 0.5 + entre(0.15, 0.35), () => !tient());
      if (tient()) tirer(cote);
    }
  } else if (facon === 'patin') {
    const D = entre(7, 10);
    go(() => vers(), 6, () => dBut() < D || !tient());
    if (tient()) { go(() => ({ x: 1, y: -cote * 0.8 }), entre(0.3, 0.5), () => !tient()); if (tient()) tirer(cote); }
  } else if (facon === 'maniement') {
    const D = entre(7, 10);
    go(() => vers(), 6, () => dBut() < D || !tient());
    if (tient()) {
      // la rondelle portée d'un côté (le bâton droit poussé), puis ramenée de l'autre, et le tir de ce côté ; il lève un peu le
      // pied le temps de la feinte (le bâton gauche à 0,3) : lancé à fond, il arrive sur le gardien avant de l'avoir finie
      go(() => ({ ...vers(), x: 0.3, lame: -cote }), entre(0.2, 0.45), () => !tient());
      go(() => ({ ...vers(), x: 0.3, lame: cote }), entre(0.1, 0.3), () => !tient());
      if (tient()) tirer(cote);
    }
  }
  if (!ev.some(x => x.type === 'but' || x.type === 'arret')) ev.push(...jouer(e, () => ({}), 1.5));
  return { cotes, but: ev.some(x => x.type === 'but'), perdue: ev.some(x => x.type === 'perdue' && x.maniement), tire: ev.some(x => x.type === 'tir') };
}

const NOMS = { droit: 'droit, le tir à un coin', feinte: 'par la feinte (Y), le tir de l\'autre côté', patin: 'par le patin de biais, le tir de l\'autre côté', maniement: 'au maniement, la rondelle portée puis ramenée, le tir de ce côté' };
const mesurer = () => {
  const R = {};
  for (const facon of Object.keys(NOMS)) {
    const rs = Array.from({ length: N }, (_, i) => essai(facon, i));
    const part = l => (l.length ? l.filter(r => r.but).length / l.length : NaN);
    R[facon] = { buts: part(rs), tirs: rs.filter(r => r.tire).length,
      jeu: [part(rs.filter(r => r.cotes.jeu <= 11)), part(rs.filter(r => r.cotes.jeu >= 13))],
      arrets: [part(rs.filter(r => r.cotes.arrets <= 11)), part(rs.filter(r => r.cotes.arrets >= 13))] };
  }
  const colles = Array.from({ length: N }, (_, i) => essai('maniement', i, true)), perdue = l => l.filter(r => r.perdue).length / l.length;
  R.perdue = perdue(colles);
  R.perdueJeu = [perdue(colles.filter(r => r.cotes.jeu <= 11)), perdue(colles.filter(r => r.cotes.jeu >= 13))];
  return R;
};
// LE GARDIEN D'AUJOURD'HUI, puis LE MÊME QUI POUSSE sur le premier mouvement de la rondelle (`GARDIEN.poussee`, le prototype).
informer('la lame (`MANIEMENT`) : sa portée de côté ; sa vitesse, Jeu 1 à 20', `${MANIEMENT.portee} m ; ${MANIEMENT.vite[0]} à ${MANIEMENT.vite[1]} m/s`);
const avant = mesurer();
GARDIEN.poussee.actif = true;
const apres = mesurer();
GARDIEN.poussee.actif = false;
for (const facon of Object.keys(NOMS)) {
  const a = avant[facon], b = apres[facon];
  informer(`l'échappée finie ${NOMS[facon]} : le gardien d'aujourd'hui ; celui qui pousse`, `${pc(a.buts)} ; ${pc(b.buts)} (${b.tirs} tirs sur ${N})`);
}
const m = apres.maniement;
informer('. au maniement, le gardien qui pousse : Jeu du porteur 6-11 contre 13-18 ; Arrêts 8-11 contre 13-16', `${pc(m.jeu[0])} contre ${pc(m.jeu[1])} ; ${pc(m.arrets[0])} contre ${pc(m.arrets[1])}`);
informer('le maniement sous un bâton collé : la rondelle perdue ; Jeu 6-11 contre 13-18', `${pc(apres.perdue)} ; ${pc(apres.perdueJeu[0])} contre ${pc(apres.perdueJeu[1])}`);
// Les fourchettes (crédibles, pas des cibles ; JP : *moins arcade*, *feel right*) : une échappée à la LNH finit au but de 25
// à 35 % du temps (tirs de pénalité et fusillades). Le gardien qui pousse : le maniement RAPPORTE (une feinte bien faite ouvre
// un côté), jamais un but sûr ; le tir droit ne marque pas plus que lui ; un manieur et un petit gardien s'y sentent.
borne('le gardien qui pousse : l\'échappée finie au maniement', m.buts, 0.2, 0.4);
borne('. et finie droit, pas plus qu\'au maniement', apres.droit.buts, 0, m.buts);
// La cote Jeu ne se lit pas au but à 300 essais (sa lame plus vive, dans le bruit) : elle se lit à la rondelle gardée sous un bâton.
exiger('. le meilleur gardien (Arrêts 13 et plus) s\'y laisse moins prendre', m.arrets[1] < m.arrets[0], `Arrêts ${pc(m.arrets[0])} → ${pc(m.arrets[1])}`);
exiger('. sous un bâton collé, le manieur (Jeu 13 et plus) perd moins la rondelle', apres.perdueJeu[1] < apres.perdueJeu[0], `${pc(apres.perdueJeu[0])} → ${pc(apres.perdueJeu[1])}`);
borne('le maniement sous un bâton collé coûte parfois la rondelle', apres.perdue, 0.03, 0.25);
verdict('Le maniement du bâton');
