/*
 * SUR GLACE, LES STATS DE TES JOUEURS (JP, 31 déc. 2026, sur carte : « Les stats de tes joueurs » : buts, passes et arrêts s'additionnent sur
 * ta saison, avec tes meneurs et des trophées à la fin). Après chaque match compté, le moteur donne les siens (`etat.patineurs`, les
 * gardiens) ; la saison et les séries se comptent à part. Tout vit dans la saison gardée, `S.joueurs` — check_glace_stats.
 *
 * Un patineur : { n, p, saison, series : [matchs, buts, passes, tirs], chaud : ses matchs de suite avec un but, vrai }. Un gardien, `p` : 'G' :
 * [matchs, arrêts, buts contre, blanchissages]. `vrai` : sa vraie année, [matchs, buts, points], quand on l'a.
 */
import { ord, pluriel, virgule } from './util.js';

export const CHAUD = 3;   // matchs de suite avec un but avant que l'écran le dise
const plus = (x, quand, L) => { x[quand] = (x[quand] || [0, 0, 0, 0]).map((n, i) => n + L[i]); };

/* Le match qui vient d'entrer dans la saison (`jouerLeSoir`) : ton club est `eq`. `vrai(id)` : la ligne de sa vraie année, ou null. */
export function noterLesJoueurs(S, etat, eq, vrai = () => null) {
  const J = S.joueurs ||= { compte: 0, gens: {} }, quand = S.tiens.at(-1).ronde ? 'series' : 'saison', autre = eq === 'A' ? 'B' : 'A';
  const lui = (id, n, p) => { const v = J.gens[id]?.vrai || vrai(id); return Object.assign(J.gens[id] ||= {}, { n, p }, v && { vrai: v }); };
  J.compte++;
  for (const s of etat.patineurs) {
    if (s.equipe !== eq || !s.visage) continue;
    const x = lui(s.visage, s.nom, s.poste === 'D' ? 'D' : 'F'), { buts, aides, tirs } = s.stats;
    plus(x, quand, [1, buts, aides, tirs]);
    x.chaud = buts ? (x.chaud || 0) + 1 : 0;
  }
  const devant = [etat.gardiens.find(g => g.equipe === eq), etat.equipes[eq].auxiliaire].filter((g, i) => g?.visage && (!i || g.arrets || g.contre));
  const zero = !etat.match.journal.some(j => j.equipe === autre && !j.fusillade) && devant.length === 1;
  for (const g of devant) plus(lui(g.visage, g.nom, 'G'), quand, [1, g.arrets || 0, g.contre || 0, +zero]);
}

const points = L => L[1] + L[2];
/* Les patineurs, du plus de points au moins, puis les gardiens : [{ id, n, p, l }]. */
export function meneurs(S, quand) {
  const L = Object.entries(S.joueurs?.gens || {}).filter(([, x]) => x[quand]).map(([id, x]) => ({ id, ...x, l: x[quand] }));
  return {
    patineurs: L.filter(x => x.p !== 'G').sort((a, b) => points(b.l) - points(a.l) || b.l[1] - a.l[1] || b.l[3] - a.l[3]),
    gardiens: L.filter(x => x.p === 'G').sort((a, b) => b.l[0] - a.l[0]),
  };
}
export const efficacite = ([, arrets, contre]) => (arrets + contre ? `${virgule((100 * arrets / (arrets + contre)).toFixed(1))} %` : '—');

/* Le plus chaud de ton club, en une phrase ; null si personne ne l'est. */
export function motDuChaud(S) {
  const x = Object.values(S.joueurs?.gens || {}).filter(q => q.chaud >= CHAUD).sort((a, b) => b.chaud - a.chaud)[0];
  return x ? `${x.n} a compté à ses ${x.chaud} derniers matchs.` : null;
}

/*
 * LES TROPHÉES DE TON CLUB, à la fin : [{ nom, id, n, dit, vrai : sa vraie année, ou '' }]. Chacun va à celui que les chiffres désignent ; personne n'en prend deux de la
 * saison, le suivant le reçoit. Le héros des séries se juge à part. Un trophée sans raison (aucun but, aucun match) ne se donne pas.
 */
export function trophees(S) {
  const { patineurs: P, gardiens: G } = meneurs(S, 'saison'), pris = new Set(), T = [];
  const donner = (nom, L, note, dit, { vrai = () => '', unSeul = true } = {}) => {
    const x = L.filter(q => note(q) > 0 && !(unSeul && pris.has(q.id))).sort((a, b) => note(b) - note(a))[0];
    if (!x) return;
    if (unSeul) pris.add(x.id);
    T.push({ nom, id: x.id, n: x.n, dit: dit(x), vrai: vrai(x) });
  };
  const rang = (x, note) => 1 + P.filter(q => note(q) > note(x)).length, enVrai = i => ({ vrai: x => (x.vrai ? `En vrai, ${x.vrai[i]} en ${pluriel(x.vrai[0], 'match')}.` : '') });
  donner('Le moteur', P, x => points(x.l), x => `${pluriel(points(x.l), 'point')} en ${pluriel(x.l[0], 'match')}.`, enVrai(2));
  donner('La gâchette', P, x => x.l[1], x => `${pluriel(x.l[1], 'but')}${rang(x, q => q.l[1]) > 1 ? `, ${ord(rang(x, q => q.l[1]))} du club` : ''}.`, enVrai(1));
  donner('Le général', P.filter(x => x.p === 'D'), x => points(x.l), x => `${pluriel(points(x.l), 'point')} de la ligne bleue.`);
  donner('Le mur', G, x => x.l[0] * 1000 + x.l[1], x => `${efficacite(x.l)} des tirs arrêtés${x.l[3] ? `, ${pluriel(x.l[3], 'blanchissage')}` : ''}.`);
  const E = meneurs(S, 'series');
  donner('Le héros des séries', E.patineurs, x => points(x.l) + x.l[1] / 100, x => `${pluriel(x.l[1], 'but')}, ${pluriel(x.l[2], 'passe')} en ${pluriel(x.l[0], 'match')}.`, { unSeul: false });
  return T;
}
/* Ce qui manque quand la saison était commencée avant que les stats se comptent ; null sinon. */
export const motDuManque = S => { const n = S.joueurs?.compte || 0; return n < S.tiens.length ? `Compté sur ${n} de tes ${S.tiens.length} matchs : ta saison était déjà partie.` : null; };
