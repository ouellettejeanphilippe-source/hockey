/*
 * LES LEÇONS DE L'ENTRAÎNEMENT (JP, 21 déc. 2026, après une revue jouée : *leçons à l'entraînement + rappel*). Cinq leçons
 * de 20 s, chacune réussie par le geste lui-même, jamais par un texte lu :
 *
 *   patiner      passer dans les trois cercles, dans l'ordre (la rondelle sur ta lame)
 *   passer       une passe qui part vers ton coéquipier (le geste : qu'il la reçoive tient aussi à la cote du passeur ;
 *                mesuré le 22 déc. 2026, sans direction, 4 à 8 sur 8 reçues selon les clubs : on ne juge pas la chance)
 *   tirer        un tir au filet ; puis le tir sur réception : tu passes à ton coéquipier dans l'enclave et tu tiens Tir
 *                pendant que la passe roule (le jeu te donne celui qui la reçoit, comme NHL 94) : il tire sans la garder
 *   échec        une mise en échec voulue sur le porteur adverse, qui remonte la glace
 *   mise au jeu  ton appui sur le plateau (`MEJ.plateau`), quand le cercle qui se referme touche la rondelle (gagner dépend aussi
 *                de la force des centres et du dé : on juge le geste)
 *
 * Une leçon est une scène posée dans un vrai match (js/physique.js `nouveauMatch`, sans IA) : seuls les joueurs de la scène
 * sont sur la glace, les autres au banc, comme une ronde (`placerRonde`). Le moteur ne sait rien des leçons ; ce module pose
 * la scène, joue l'adversaire qu'elle demande (`iaDeLaLecon`), et lit les événements du moteur pour dire
 * si le geste est fait (`suivreLaLecon`). Pur : scripts/check_lecons.mjs rejoue chaque leçon, un robot qui fait le geste la
 * réussit, un joueur qui ne touche à rien ne la réussit pas.
 */
import { lame, LIGNE_BUT, W, GARDIEN, MEJ } from './physique.js';

export const DUREE_LECON = 20;   // s de jeu (le temps du moteur : la pause l'arrête)
export const LECONS = [
  { cle: 'patiner', titre: 'Patiner', but: 'Traverse les cercles' },
  { cle: 'passer', titre: 'Passer', but: 'Passe à ton coéquipier' },
  { cle: 'tirer', titre: 'Tirer', but: 'Un tir au filet', but2: 'Passe, puis tiens Tir' },
  { cle: 'echec', titre: 'La mise en échec', but: 'Fonce et frappe le porteur' },
  { cle: 'mej', titre: 'La mise au jeu', but: 'Appuie quand le cercle touche la rondelle' },
];
const PORTEUR = { vitesse: 4, perdue: 0.8, passe: 4 };   // m/s qu'il ne dépasse pas ; s sans la rondelle, ou m derrière toi, avant que la scène se repose
const MEJ_LECON = MEJ.plateau;   // s : l'appui à la mise au jeu, au plus à ça de la chute : le plateau du plein bonus (0,1 jusqu'au 24 déc. 2026)
export const CERCLE_LECON = 2;       // m : le rayon d'un cercle de la leçon de patinage

const hyp = (x, y) => Math.sqrt(x * x + y * y);
const parId = (e, id) => e.patineurs.find(s => s.id === id) || null;
const avants = (e, eq) => e.patineurs.filter(s => s.equipe === eq && s.poste !== 'D');

/* Pose une scène : `places` { id: { x, y, cap } } sur la glace, les autres au banc ; la rondelle sur la lame de `porteur`. */
function placer(e, places, toi, porteur) {
  for (const s of e.patineurs) {
    const q = places[s.id];
    s.surGlace = !!q;
    if (q) { s.x = q.x; s.y = q.y; s.cap = q.cap; } else { s.x = (s.equipe === 'A' ? -1 : 1) * 8; s.y = W / 2 + 1.2; }
    Object.assign(s, { vx: 0, vy: 0, auSol: 0, charge: 0, lachee: 0, ia: null, elan: 0, elanRepos: 0, tenaitTir: false, tenaitPasse: false, tenaitEchec: false });
  }
  for (const g of e.gardiens) { g.retire = false; Object.assign(g, { x: g.sens * (LIGNE_BUT - GARDIEN.sortie), y: 0, vx: 0, vy: 0, memoire: [], harponRepos: 0, papillon: 0, obstrue: null }); }
  const R = e.rondelle, p = porteur ? parId(e, porteur) : null, b = p ? lame(p) : { x: 0, y: 0 };
  Object.assign(R, { x: b.x, y: b.y, z: 0, vx: 0, vy: 0, vz: 0, porteur: null, dernier: null, passeDe: null, passeVers: null });
  e.arret = null; e.mej = null; e.enJeu = true;
  if (e.match) Object.assign(e.match, { penalites: [], enAttente: null, tirDePunition: null, bagarre: null, ronde: null });   // une obstruction d'un essai ne suit pas le suivant
  e.controles = { A: toi, B: null };
}

/*
 * La leçon `cle`, à sa `phase`, posée dans `e` (un match tout neuf : il commence par la mise au jeu du centre, que la leçon
 * de mise au jeu garde telle quelle). `debut` : l'heure où ce geste a commencé (un essai repris garde ses 20 s). Rend son
 * état : { cle, phase, debut, t0, toi, ami, rival, cibles, reussie, ms }.
 */
export function poserLaLecon(e, cle, phase = 0, debut = null) {
  const a = e.equipes.A.attaque, nous = avants(e, 'A'), eux = avants(e, 'B');
  const toi = nous[0].id, ami = nous[1].id, rival = eux[0].id;
  const L = { cle, phase, debut: debut ?? e.t, t0: e.t, toi, ami, rival, cibles: [], reussie: false, ms: null, rate: false, passeT: null, porteT: e.t };
  const vers = (x, y) => ({ x: a * x, y, cap: a > 0 ? 0 : Math.PI });
  const face = (q, r) => ({ ...q, cap: Math.atan2(r.y - q.y, r.x - q.x) });   // le passeur tourné vers celui qui reçoit : la passe sans visée lui va
  if (cle === 'patiner') {
    placer(e, { [toi]: vers(-12, 0) }, toi, toi);
    // à ±4 m du centre : au téléphone debout, la glace en montre une dizaine de chaque côté
    L.cibles = [[-2, 4], [8, -4], [-4, -4]].map(([x, y]) => ({ x: a * x, y, faite: false }));
  } else if (cle === 'passer') {
    placer(e, { [toi]: face(vers(-4, -4), vers(6, 4)), [ami]: vers(6, 4) }, toi, toi);
  } else if (cle === 'tirer' && phase === 0) {
    placer(e, { [toi]: vers(13, -4) }, toi, toi);
  } else if (cle === 'tirer') {
    placer(e, { [toi]: face(vers(12, 8), vers(15, -4)), [ami]: vers(15, -4) }, toi, toi);
  } else if (cle === 'echec') {
    const r = vers(6, 4); r.cap = a > 0 ? Math.PI : 0;
    placer(e, { [toi]: vers(-5, -3), [rival]: r }, toi, rival);
  } else if (cle === 'mej') {
    L.toi = e.controles.A;   // le centre que le moteur te donne à la mise au jeu (`placerMiseEnJeu`)
  }
  return L;
}

/*
 * Les joueurs de la scène que tu ne tiens pas : à la leçon de mise en échec, le porteur adverse remonte la glace, sans se
 * presser (`PORTEUR.vitesse`, la vitesse d'une montée tranquille). Les autres ne font rien (ton coéquipier attend la passe).
 */
export function iaDeLaLecon(L) {
  return (e, s) => (L.cle === 'echec' && s.id === L.rival && hyp(s.vx, s.vy) < PORTEUR.vitesse ? { x: -e.equipes.A.attaque * 0.45, y: 0 } : null);
}

/*
 * Lit les événements d'un pas : la leçon est-elle réussie ? Met à jour `L` (les cercles faits, `reussie`, l'appui à la mise
 * au jeu en ms, `rate` quand la mise au jeu est tombée sans un bon appui) et rend 'phase' quand le tir est fait et que vient
 * le tir sur réception, 'encore' quand la passe du tir sur réception est perdue (elle a sautillé sur la lame, elle est
 * partie ailleurs), ou que le porteur à frapper n'a plus la rondelle (un contact sans élan te la donne) ou t'a dépassé : la
 * scène se repose, avec sa distance pour prendre ton élan, dans le temps qui reste ; 'reussie' à la réussite, sinon null.
 */
export function suivreLaLecon(L, e, evs) {
  if (L.reussie) return null;
  if (L.cle === 'mej' && e.mej) L.toi = e.controles.A;
  if (L.cle === 'patiner') {
    const t = parId(e, L.toi), c = L.cibles.find(x => !x.faite);
    if (t && c && hyp(t.x - c.x, t.y - c.y) < CERCLE_LECON) c.faite = true;
    if (L.cibles.every(x => x.faite)) { L.reussie = true; return 'reussie'; }
    return null;
  }
  if (L.cle === 'tirer' && L.phase === 1) {
    if (L.passeT == null && evs.some(v => v.type === 'passe')) L.passeT = e.t;
    if (L.passeT != null && e.t - L.passeT > 1.5 && !evs.some(v => v.type === 'tir')) return 'encore';
  }
  for (const v of evs) {
    if (L.cle === 'passer' && v.type === 'passe' && v.qui === L.toi && v.vers === L.ami) L.reussie = true;
    else if (L.cle === 'tirer' && v.type === 'tir' && (v.qui === L.toi || v.qui === L.ami)) {
      if (L.phase === 0) return 'phase';
      if (v.uneTemps) L.reussie = true;
    } else if (L.cle === 'echec' && v.type === 'echec' && v.qui === L.toi && v.voulue) L.reussie = true;
    else if (L.cle === 'mej' && v.type === 'mej') {
      const t = v.timing && v.timing.A;
      L.ms = t == null ? null : Math.round(t * 1000);
      if (t != null && Math.abs(t) <= MEJ_LECON) L.reussie = true; else L.rate = true;
    }
    if (L.reussie) return 'reussie';
  }
  if (L.cle === 'echec') {
    const q = parId(e, L.rival), t = parId(e, L.toi);
    if (e.rondelle.porteur === L.rival) L.porteT = e.t;
    if (e.t - L.porteT > PORTEUR.perdue || (q && t && (t.x - q.x) * e.equipes.A.attaque > PORTEUR.passe)) return 'encore';
  }
  return null;
}

/* Le temps qui reste à la leçon, en s. */
export const resteALaLecon = (L, e) => Math.max(0, DUREE_LECON - (e.t - L.debut));

/*
 * DÉJÀ VENU ? (JP, 22 déc. 2026 : un match gardé prouve qu'il a déjà joué ; ne pas offrir « Ton premier match » à JP.) Ce qui
 * le dit, de l'affiche gardée `m` : son drapeau `dejaJoue` ; une leçon réussie ; un match gardé (de cette version ou d'une autre :
 * `matchGarde`) ; sans drapeau (une affiche d'avant les leçons), un club choisi. Un drapeau à faux avec un club choisi, c'est
 * quelqu'un de neuf qui a tiré ses clubs sans jouer : l'offre reste. Sur glace ne garde rien d'autre (ni matchs finis, ni
 * tournoi ; la fiche se lit des données) ; ce qu'on a fait dans les autres modes ne dit pas qu'on a joué au doigt.
 */
export function dejaJoueDe(m, matchGarde = false) {
  const a = m || {};
  if (a.dejaJoue === true || matchGarde) return true;
  if (a.lecons && typeof a.lecons === 'object' && Object.values(a.lecons).some(v => v === true)) return true;
  return a.dejaJoue == null && !!a.A;
}
