/*
 * LES PASSIFS, SUR LA GLACE (js/passifs.js ; JP, 1er janv. 2027, sur carte : *Ils jouent, sauf au 82-0*). Le passif du Rogue, au même moment. Le jeu ne
 * joue jamais à ta place : pendant `PASSIFS.duree` secondes, le joueur devient meilleur dans ce que son passif fait, par les mêmes paramètres que ses
 * traits (js/glace-traits.js), posés par-dessus et rendus ensuite. Une fois par match chacun, un seul à la fois par club et un seul par moment ; entre
 * deux, son club attend (`repos`, en parts de période). Dans un trio, LE RELAIS du Rogue (js/passifs.js ; JP, 2 janv. 2027, sur carte : *Oui, dans les deux*) : celui qui
 * récupère appelle celui qui passe, qui appelle celui qui tire. L'anneau saute à l'autre à mi-temps, sans attendre son moment. Un vrai club a
 * de vrais trios : ils n'ont pas le bonus des vrais coéquipiers, que le Rogue ne donne qu'au tien. Aucun dé : la même partie se rejoue pareil (`empreinte`, js/physique.js).
 *
 * Le passif voyage dans les paramètres du joueur (`p.passif` : { nom, quand, genre, legende }, js/cotes-sur-100.js) ; sans lui (un robot, une scène),
 * rien ne part. Ce que le match doit retenir pour reconnaître un moment vit dans `etat.match.passifs`, en nombres simples : il se sauve avec le match.
 */
import { appliquer } from './glace-traits.js';
import { adverse } from './util.js';
import { SUIVANT, typeDesMetiers } from './passifs.js';

const x = v => [0, v], plus = v => [1, v];
const PASSIFS = { duree: 20, relais: 10, repos: 1.2, premier: 0.2, legende: 1.5, jambes: 20 };
/* Ce que fait chaque genre : aux paramètres de celui qui l'a, et en mots. `legende` : une fois et demie. */
const GENRES_GLACE = {
  tir: { ico: '🎯', dit: 'tir plus juste et plus lourd', params: { precision: x(-0.3), tir: x(0.08), sniper: plus(0.3) } },
  passe: { ico: '🅰', dit: 'passes plus justes', params: { passe: x(-0.4) } },
  echec: { ico: '💥', dit: 'frappe plus fort', params: { echec: x(0.5), equilibre: x(0.4) } },
  defense: { ico: '🧱', dit: 'harponne et revient mieux', params: { defense: plus(0.2), 'cotes.defense': plus(4) } },
  souffle: { ico: '⚡', dit: 'redonne des jambes aux siens', params: { usure: x(-0.6), accel: x(0.08) } },
  arret: { ico: '🧤', dit: 'réagit plus vite', params: { reaction: x(-0.06), demi: x(0.012) } },
};
/*
 * LE TYPE DU TRIO (JP, 2 janv. 2027, sur carte : *les cinq types*, `TYPES` de js/passifs.js) : tout le match, un plus et un moins aux paramètres de ses trois
 * avants (`poserLesTypes`, au début du match). `dit` : [le plus, le moins].
 */
export const TYPES_GLACE = {
  relais: { dit: ['un passif en appelle un autre', ''] },
  tire: { params: { precision: x(-0.15), tir: x(0.05), defense: x(-0.25), 'cotes.defense': x(-0.25) }, dit: ['tirent mieux', 'défendent moins bien'] },
  passe: { params: { passe: x(-0.25), maniement: plus(0.15), equilibre: x(-0.25), echec: x(-0.25) }, dit: ['passent mieux', 'plus faciles à renverser'] },
  recupere: { params: { defense: plus(0.12), 'cotes.defense': plus(3), precision: x(0.15), tir: x(-0.04) }, dit: ['défendent mieux', 'tirent moins bien'] },
  reveille: { params: { usure: x(-0.25), passe: x(0.25) }, dit: ['se fatiguent moins', 'passent moins bien'] },
};
/** Chaque trio du match reçoit son type. Un joueur sans passif (un robot, une scène) n'a pas de métier. */
export function poserLesTypes(etat) {
  for (const s of etat.patineurs) s.typeTrio = s.poste === 'D' ? null : typeDesMetiers(trioDe(etat, s).map(y => y.p.passif && y.p.passif.metier));
  for (const s of etat.patineurs) { const t = TYPES_GLACE[s.typeTrio]; if (t && t.params) s.p = appliquer(s.p, t.params, 1); }
}
/* Les fenêtres, en secondes de jeu : un moment qui vient d'arriver, sans un tir, dominé, un coup dur. */
const F = { recent: 15, sansTir: 40, domine: { eux: 4, toi: 0, s: 40 }, coupDur: 60, entracte: 20 };
const MINUTE = 60;

export const suiviDesPassifs = () => ({ t: 0, A: duClub(), B: duClub() });
const duClub = () => ({ partis: [], moments: [], quand: {}, tirs: [], buts: 0, butsT: [], coups: 0, attend: 0, actif: null });
/* La mise en jeu du début d'une présence : dans la zone de qui. */
export function miseEnJeuVue(etat, xPoint, bleue) {
  const S = etat.match && etat.match.passifs;
  if (!S || Math.abs(xPoint) < bleue) return;
  for (const eq of ['A', 'B']) S[eq].quand[xPoint * etat.equipes[eq].attaque > 0 ? 'zone' : 'tenir'] = S.t;
}
function noter(M, S, eq) {
  const C = S[eq], A = S[adverse(eq)], t = S.t;
  if (M.pointage[eq] > C.buts) { C.quand.clou = t; A.quand.apres = t; A.butsT.push(t); if (A.butsT.filter(y => y > t - F.coupDur).length >= 2) A.quand.coupdur = t; }
  const tirs = M.tirs[eq] - C.tirs.length;
  if (tirs > 0) { for (let i = 0; i < tirs; i++) C.tirs.push(t); if (M.pointage[eq] === C.buts) C.quand.rate = t; }
  C.buts = M.pointage[eq];
  const coups = M.renverses[eq] + M.bagarres.length;
  if (coups > C.coups) { C.quand.brasse = t; A.quand.brasse = t; }
  C.coups = coups;
}
function estLeMoment(etat, S, eq, quand, situation) {
  const M = etat.match, e = M.pointage[eq] - M.pointage[adverse(eq)], C = S[eq], A = S[adverse(eq)], depuis = (l, s) => l.filter(y => y > S.t - s).length;
  switch (quand) {
    case 'avantage': return situation === 'an';
    case 'desavantage': return situation === 'dn';
    case 'egal': return e === 0;
    case 'mene': return e > 0;
    case 'traine': return e < 0;
    case 'fin': return Math.abs(e) <= 1 && (M.prolongation || (M.periode >= 3 && M.reste <= Math.min(5 * MINUTE, M.duree / 2)));
    case 'entracte': return !M.prolongation && M.periode > 1 && M.duree - M.reste < F.entracte;
    case 'grostrio': return etat.equipes[adverse(eq)].enPoste.F === 0;
    case 'sanstir': return S.t > F.sansTir && !depuis(C.tirs, F.sansTir);
    case 'domine': return depuis(A.tirs, F.domine.s) >= F.domine.eux && depuis(C.tirs, F.domine.s) <= F.domine.toi;
    default: return S.t - (C.quand[quand] ?? -Infinity) <= F.recent;
  }
}
/* Ses paramètres avec son passif, à sa force. */
export const avecPassif = p => appliquer(p, GENRES_GLACE[p.passif.genre].params, p.passif.legende ? PASSIFS.legende : 1);
/** Ce que fait un passif de ce genre, en mots, pour la fiche. */
export const effetDuPassif = genre => `${GENRES_GLACE[genre].dit}, ${PASSIFS.duree} s`;
/* Le moment, en mots qui valent pour les deux clubs : les fiches et l'avant-match montrent aussi ceux d'en face. */
const MOMENTS_DITS = { avantage: 'En avantage', desavantage: 'En désavantage', egal: 'À égalité', traine: 'En retard', mene: 'En avance', domine: 'Quand les siens sont dominés', sanstir: 'Après une panne de tirs',
  grostrio: 'Contre le premier trio', zone: 'Mise en jeu en zone adverse', tenir: 'Mise en jeu dans sa zone', brasse: 'Quand ça brasse', coupdur: 'Après deux buts contre', fin: 'En fin de match serrée',
  entracte: 'Au retour de l\'entracte', apres: 'Après un but contre', clou: 'Après un but des siens', rate: 'Après un tir arrêté' };
export const momentDeGlace = quand => MOMENTS_DITS[quand];
/*
 * LES TROIS GARS DE CHAQUE CLUB À CONNAÎTRE AVANT LE MATCH (JP, 1er janv. 2027 : *montrer avant match style x factor*) : les légendes d'abord, puis la
 * plus haute cote. `l` : [{ id, nom, ov, passif }], ses habillés.
 */
const A_CONNAITRE = 3;
export const aConnaitre = l => l.filter(q => q.passif).sort((a, b) => b.passif.legende - a.passif.legende || b.ov - a.ov).slice(0, A_CONNAITRE)
  .map(({ id, nom, passif: x }) => ({ id, nom, passif: x.nom, quand: momentDeGlace(x.quand), fait: GENRES_GLACE[x.genre].dit, ico: GENRES_GLACE[x.genre].ico, legende: x.legende }));
/** La fin d'un passif : le gardien reprend ses paramètres ; ceux d'un patineur, le moteur les rend (`enSituation`). */
export function finDuPassif(etat, eq) {
  const C = etat.match && etat.match.passifs && etat.match.passifs[eq];
  if (!C || !C.actif) return;
  const g = etat.gardiens.find(y => y.equipe === eq), s = etat.patineurs.find(y => y.id === C.actif.id);
  if (C.actif.pG) g.p = C.actif.pG;
  if (s) s.passifActif = false;
  C.actif = null;
}
/** À chaque quart de seconde de jeu : l'actif finit, ou un autre part. `dt` : le temps de jeu passé depuis la dernière fois. */
export function suivreLesPassifs(etat, dt, situationDe, ev) {
  const M = etat.match, S = M.passifs;
  if (!S) return;
  S.t += dt;
  noter(M, S, 'A'); noter(M, S, 'B');
  for (const eq of ['A', 'B']) {
    const C = S[eq], g = etat.gardiens.find(y => y.equipe === eq);
    if (C.actif) {
      const s = etat.patineurs.find(y => y.id === C.actif.id);
      if (S.t < C.actif.fin && (s ? s.surGlace : !g.retire)) continue;
      const suite = C.actif.suite && etat.patineurs.find(y => y.id === C.actif.suite);
      finDuPassif(etat, eq); C.attend = S.t + PASSIFS.repos * M.duree;
      if (suite && peutRelayer(C, suite)) allumer(etat, S, eq, { id: suite.id, s: suite, p: suite.p }, ev, s.id);
      continue;
    }
    if (S.t < Math.max(C.attend, PASSIFS.premier * M.duree)) continue;
    const situ = situationDe(etat, eq), idG = `G:${eq}:${g.nom}`;
    const pret = (p, id, s) => p.passif && GENRES_GLACE[p.passif.genre] && !C.partis.includes(id) && !C.moments.includes(p.passif.quand) && estLeMoment(etat, S, eq, p.passif.quand, situ);
    // Les légendes d'abord, puis l'ordre de la feuille.
    const prets = [...etat.patineurs.filter(s => s.equipe === eq && s.surGlace && s.auSol <= 0 && pret(s.p, s.id, s)).map(s => ({ id: s.id, s, p: s.p })), ...(!g.retire && pret(g.p, idG) ? [{ id: idG, p: g.p }] : [])];
    const q = prets.find(y => y.p.passif.legende) || prets[0];
    if (!q) continue;
    C.moments.push(q.p.passif.quand);
    allumer(etat, S, eq, q, ev);
  }
}
/* Son trio : sa ligne, les avants. */
const trioDe = (etat, s) => etat.patineurs.filter(y => y.equipe === s.equipe && y.poste !== 'D' && y.ligne === s.ligne);
const peutRelayer = (C, s) => s.surGlace && s.auSol <= 0 && !C.partis.includes(s.id);
/* Il part ; s'il a quelqu'un à servir sur la glace, il ne garde que la moitié du temps et lui laisse l'anneau. `servi` : celui qui l'a appelé. */
function allumer(etat, S, eq, q, ev, servi = null) {
  const C = S[eq], g = etat.gardiens.find(y => y.equipe === eq), suivant = q.s && SUIVANT[q.p.passif.metier];
  const suite = suivant && trioDe(etat, q.s).find(y => y.p.passif && y.p.passif.metier === suivant && GENRES_GLACE[y.p.passif.genre] && peutRelayer(C, y));
  C.partis.push(q.id);
  C.actif = { id: q.id, fin: S.t + (suite ? PASSIFS.relais : PASSIFS.duree), pG: q.s ? null : g.p, ...(suite ? { suite: suite.id } : {}) };
  if (q.s) q.s.passifActif = true; else g.p = avecPassif(g.p);
  if (q.p.passif.genre === 'souffle') for (const s of etat.patineurs) if (s.equipe === eq && s.surGlace) s.jambes = Math.min(100, s.jambes + PASSIFS.jambes);
  ev.push({ type: 'passif', equipe: eq, qui: q.s ? q.id : `G:${eq}`, nom: q.p.passif.nom, genre: q.p.passif.genre, ...(servi ? { servi } : {}) });
}
/** Celui qui a son passif allumé, pour l'écran : { id, reste (0 à 1) }, ou null. */
export function passifAllume(etat, eq) {
  const S = etat.match && etat.match.passifs, a = S && S[eq].actif;
  return a ? { id: a.id.startsWith('G:') ? `G:${eq}` : a.id, reste: Math.max(0, (a.fin - S.t) / PASSIFS.duree) } : null;
}
