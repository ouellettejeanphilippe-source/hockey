/*
 * LES GESTES DU CORPS ENTIER, dessin Nouveau (JP, 1er janv. 2027 : *plus d'animation, plus réalistes et lisibles* ; *ajouter beaucoup
 * d'animation* ; puis, devant la vidéo : *ça bouge aucunement naturellement, ça a des limites des membres, tout peut pas 360*). Rien que de
 * l'image : on lit l'état, le moteur n'en sait rien. Un geste dit où va le corps, `articuler` (js/glace-squelette.js) en fait un corps possible :
 *   `bassin` [avance, côté, haut] : d'où il est au repos ; `dos`, `cote`, `vrille`, `roulis` (rad) ; `nuque` (-1 au ciel, 1 au sol) ;
 *   la main du haut du manche : `main`, un écart portée par l'épaule, ou `tient`, depuis le cou ;
 *   la palette : `lame`, un écart de là où elle est, `glace` [avance, côté], sur la glace, ou `pointe`, où regarde le manche dans les airs ;
 *   `seule` (0 à 1) : la main du bas lâche, et va à `libre` [devant, dehors, haut] depuis son épaule ;
 *   `piedG`, `piedD` [avance, côté, haut], `ouvre` ; `vif` : il part d'un coup ; `raide` : sa vigueur, dite au chiffre. Le côté + est celui de sa palette.
 */
import { BATON } from './physique.js';

const doux = u => u * u * (3 - 2 * u);
/* Des images clés : [ms, geste]. Entre deux, tout se fond ; passé la dernière, elle reste. */
function film(ms, ...cles) {
  let k = 1;
  while (k < cles.length - 1 && ms > cles[k][0]) k++;
  return { entre: [cles[k - 1][1], cles[k][1]], part: doux(Math.max(0, Math.min(1, (ms - cles[k - 1][0]) / (cles[k][0] - cles[k - 1][0])))), vif: true };
}
/* De sa posture à un geste, à moitié ou au complet. */
const aMoitie = (geste, part) => ({ entre: [{}, geste], part });
const ELANCE = { bassin: [-4, 3, -6], dos: 0.55, vrille: 0.62, tient: [9, 3, -15], pointe: [-0.6, 0.6, 0.52] };   // le bâton armé, à la hauteur de l'épaule, jamais plus loin derrière
const TIR = [   // les épaules se chargent, les mains partent, le manche finit vers la cible, la jambe arrière se lève
  [0, { bassin: [-4, 3, -7], dos: 0.66, vrille: 0.42, lame: [-15, 5, 0], piedG: [12, -11, 0], piedD: [-10, 14, 0] }],
  [55, { bassin: [4, 0, -7], dos: 0.74, vrille: 0.05, lame: [8, 0, 0], piedG: [14, -11, 0], piedD: [-14, 14, 0] }],
  [140, { bassin: [10, -2, -4], dos: 0.6, vrille: -0.5, tient: [15, -9, -21], pointe: [0.96, 0.1, 0.02], piedG: [15, -11, 0], piedD: [-20, 15, 6] }],
  [230, { bassin: [10, -2, -3], dos: 0.55, vrille: -0.45, tient: [14, -10, -19], pointe: [0.96, 0.04, 0.14], piedG: [15, -11, 0], piedD: [-18, 14, 5] }], [380, {}]];
const SEC = [   // le tir sec : les poignets seuls, le bâton reste bas
  [0, { bassin: [0, 0, -6], dos: 0.64, vrille: 0.15, lame: [-5, 0, 0] }], [55, { bassin: [4, 0, -7], dos: 0.7, vrille: -0.05, lame: [10, 0, 0] }],
  [150, { bassin: [6, 0, -4], dos: 0.6, vrille: -0.3, tient: [13, -9, -21], pointe: [0.92, 0.12, -0.3], piedG: [12, -11, 0], piedD: [-14, 13, 2] }], [310, {}]];
const FRAPPE = [
  [0, ELANCE], [55, { bassin: [6, 0, -9], dos: 0.8, vrille: 0.1, lame: [0, 0, 0], piedG: [16, -11, 0], piedD: [-12, 14, 0] }],
  [165, { bassin: [13, -3, -5], dos: 0.6, vrille: -0.66, tient: [15, -12, -11], pointe: [0.82, -0.28, 0.5], piedG: [18, -11, 0], piedD: [-19, 17, 8] }],
  [240, { bassin: [12, -3, -4], dos: 0.55, vrille: -0.6, tient: [14, -12, -12], pointe: [0.85, -0.28, 0.42], piedG: [18, -11, 0], piedD: [-17, 16, 6] }], [400, {}]];
const PASSE = [
  [0, { bassin: [-2, 2, -6], dos: 0.6, vrille: 0.3, lame: [-11, 3, 0] }], [60, { bassin: [3, 0, -6], dos: 0.68, vrille: 0, lame: [7, 0, 0] }],
  [140, { bassin: [7, -1, -4], dos: 0.62, vrille: -0.35, main: [6, 0, 0], lame: [15, -6, 8], piedG: [13, -11, 0], piedD: [-14, 14, 2] }], [270, {}]];
const revers = fort => [   // il roule l'épaule par-dessus la rondelle, la palette part de l'autre bord
  [0, { bassin: [-2, -3, -7], dos: 0.7, vrille: -0.45, glace: [30, -28], piedG: [9, -13, 0], piedD: [-8, 12, 0] }], [70, { bassin: [4, -1, -7], dos: 0.74, vrille: -0.1, glace: [44, -12] }],
  [170, { bassin: [9 * fort, 1, -4], dos: 0.6, vrille: 0.4 * fort, tient: [15, -9, -20], pointe: [0.9, 0.34, fort < 1 ? -0.3 : 0.1], piedG: [-12, -13, 4 * fort], piedD: [13, 11, 0] }], [340, {}]];
const A_GENOU = { bassin: [0, 0, -18], piedG: [17, -11, 0], piedD: [-25, 13, 3] };
const BLOC = [   // il se met devant : un genou sur la glace, le bâton couché, puis il se relève
  [0, {}], [120, { ...A_GENOU, dos: 0.35, glace: [44, 44], seule: 1, libre: [13, 7, -28] }], [340, { ...A_GENOU, dos: 0.4, glace: [44, 44], seule: 1, libre: [13, 7, -28] }], [560, {}]];
const SUR_SES_GENOUX = souffle => ({ bassin: [-7, 0, -6 - souffle], dos: 0.98 + 0.03 * souffle, vrille: 0, nuque: 0.5, tient: [-2, -15, -24], pointe: [0.1, 0.98, -0.08], piedG: [5, -14, 0], piedD: [-2, 14, 0] });   // le bâton en travers des cuisses, le poids dessus

const PRES = { corps: 2.6, libre: 3 };   // m
const voisin = (s, etat, loin, memeClub = false) => {
  let mieux = null, d = loin;
  for (const q of etat.patineurs) {
    if (q === s || !q.surGlace || q.auSol > 0 || (q.equipe === s.equipe) !== memeClub) continue;
    const e = Math.hypot(q.x - s.x, q.y - s.y);
    if (e < d) { d = e; mieux = q; }
  }
  return mieux;
};
/* Chacun son heure : où l'on est dans sa fenêtre de `duree` ms, une fois par `tour` ; -1 en dehors. */
const fenetre = (s, now, tour, de, duree) => { const x = (now + (s.numero || 0) * 613) % tour - de; return x >= 0 && x < duree ? x : -1; };
const monte = (x, duree, bord = 160) => doux(Math.max(0, Math.min(1, x / bord, (duree - x) / bord)));

/* LA FÊTE : le marqueur change de façon à chaque but. 0 : le saut, dans sa planche (js/glace-poses.js) ; les autres, ici. */
export function enFete(s, pose, etat) {
  const F = etat.arret?.fete;
  if (!F || F.pas || !/^fete/.test(pose)) return 0;   // la Coupe a sa propre fête (js/glace-coupe.js)
  const a = s.anim ||= {};
  if (a.feteVue !== F) { a.feteVue = F; a.fetes = (a.fetes ?? (s.numero || 0)) + 1; }
  return a.fetes % 4;
}
function feter(s, pose, etat, now) {
  const bat = Math.sin(now * 0.011 + (s.numero || 0)), haut = Math.abs(bat), debout = { raide: 11, piedG: [3, -9, 0], piedD: [-3, 9, 0] };
  if (etat.arret.fete.qui !== s.id) {
    if (pose === 'fete') return { ...debout, bassin: [2, 0, -2 - 2 * haut], dos: 0.3, nuque: -0.2, seule: 1, libre: [29, -3, 12 + 7 * haut], tient: [8, -24, -27], pointe: [0.5, -0.1, -0.85] };   // il tape sur le casque du marqueur
    return { raide: 11, bassin: [0, 0, -3 * haut], dos: 0.16, nuque: -0.5, seule: 1, libre: [9, 9, 31 + 3 * bat], tient: [9, -25, 27 + 3 * bat], pointe: [0.1, -0.35, 0.93] };   // il arrive les deux bras en l'air
  }
  switch (enFete(s, pose, etat)) {
    case 1: return { ...A_GENOU, dos: 0.02, nuque: -0.5, seule: 1, libre: [15, 7, -18 + 42 * haut], tient: [8, -29, -12], pointe: [0.15, -0.5, 0.85] };   // un genou sur la glace, le poing qui pompe
    case 2: return { raide: 8, bassin: [-3, 0, -2], dos: -0.04, vrille: 0.1 * bat, nuque: -0.7, seule: 1, libre: [9, 31, 12 + 2 * bat], tient: [4, -46, 10 + 2 * bat], pointe: [0.1, -0.6, 0.8], piedG: [9, -6, 0], piedD: [-9, 7, 0] };   // il glisse, les bras grands ouverts
    default: return { ...debout, bassin: [0, 0, -2 * haut], dos: 0.04, nuque: -0.9, seule: 1, libre: [7, 4, 35 + bat], tient: [7, -22, -31], pointe: [0.55, -0.15, -0.82] };   // le doigt vers le ciel
  }
}
/* LA DÉCEPTION : plié sur ses genoux, la tête vers le plafond, ou le bâton qui claque la glace. */
function decevoir(s, now, souffle) {
  const sorte = (s.numero || 0) % 3, bas = { bassin: [0, 0, -4], dos: 0.62, nuque: 0.6, lame: [0, 0, 0] };
  if (sorte === 1) return { bassin: [-2, 0, -1 - souffle], dos: -0.1, vrille: 0, nuque: -1, tient: [9, -15, -36], pointe: [0.15, 0.97, -0.12], piedG: [3, -11, 0], piedD: [-3, 11, 0] };
  if (sorte === 2) return { ...film(now % 1700, [0, bas], [380, { bassin: [-3, 2, -1], dos: 0.2, vrille: 0.3, tient: [12, -1, -9], pointe: [0.3, 0.4, 0.86] }], [480, { bassin: [2, 0, -9], dos: 0.85, vrille: -0.1, nuque: 0.5, lame: [0, 0, 0] }], [1000, { ...bas, dos: 0.75 }], [1700, bas]), raide: 30 };
  return SUR_SES_GENOUX(souffle);
}
/* ENTRE DEUX JEUX, debout au sifflet : chacun sa manie, à son heure. */
function patienter(s, now) {
  const tir = s.anim?.tir, rage = tir ? now - tir : Infinity;
  if (rage < 2600 && rage > 350) return aMoitie({ bassin: [-2, 0, 0], dos: -0.06, nuque: -1, tient: [9, -15, -35], pointe: [0.15, 0.97, -0.12] }, monte(rage - 350, 2250, 260));   // arrêté : la tête en arrière
  const tape = fenetre(s, now, 7600, 1500, 1300);
  if (tape >= 0) return { bassin: [0, 0, -2], dos: 0.42, lame: [0, 0, 14 * Math.abs(Math.sin(tape * 0.0097))], main: [1, 0, 1] };   // trois petits coups de palette sur la glace
  return null;
}
/* EN JEU, sans la rondelle : il demande la passe le bras levé, ou il balaie la ligne de passe devant le porteur. */
function sansRondelle(s, etat, now) {
  const p = etat.rondelle.porteur && etat.patineurs.find(q => q.id === etat.rondelle.porteur);
  if (!p || p === s) return null;
  const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy) || 1;
  if (p.equipe === s.equipe) {
    // Parti, le bras reste levé jusqu'au bout : un défenseur qui approche ne le fait pas retomber d'un coup.
    const a = s.anim ||= {}, x = fenetre(s, now, 4200, 0, 1200), debut = now - x;
    if (x < 0) return null;
    if (!(Math.abs(a.bras - debut) < 20)) {
      if (x > 250 || d < 5 || d > 24 || s.x * etat.equipes[s.equipe].attaque < 4 || voisin(s, etat, PRES.libre)) return null;
      a.bras = debut;
    }
    const q = monte(x, 1200, 220);
    return { dos: 0.5 - 0.22 * q, nuque: -0.2 * q, seule: q, libre: [7 + 3 * Math.sin(now * 0.013), 8, 34] };
  }
  const devant = (dx * Math.cos(s.cap) + dy * Math.sin(s.cap)) / d;
  if (d > 7 || d < 1.6 || devant < 0.55 || etat.patineurs.some(q => q !== s && q.surGlace && q.equipe === s.equipe && Math.hypot(q.x - p.x, q.y - p.y) < d)) return null;
  const b = Math.sin(now * 0.0062 + (s.numero || 0));
  return aMoitie({ bassin: [2, 0, -8], dos: 0.78, vrille: 0.3 + 0.12 * b, nuque: -0.3, glace: [70, 4 + 17 * b], seule: 1, libre: [-4, 20, -25] }, Math.min(1, (7 - d) / 1.5));
}

/* `t`, `nom` : où en est l'action notée (`noterAction`, js/glace-actions.js). Rien à dire : undefined, et le bâton fait le reste. */
/*
 * LE POKE CHECK : il se fend (JP, 1er janv. 2027 : *pokecheck étire pas le bâton, mais animation que le joueur s'étire*). Le pied du haut du manche
 * part devant, l'autre traîne sur la glace, le bassin avance entre les deux et le dos se couche ; l'épaule suit la main, l'autre bras balance derrière.
 */
const borne = (x, a, b) => Math.max(a, Math.min(b, x));
const PAR_METRE = 45, FENTE = { debut: 18, plein: 90 };   // pixels de planche
function fendre(s, main) {
  const loin = s.tendu ? Math.hypot(s.tendu.av, s.tendu.lat) * PAR_METRE : 0;
  if (loin < FENTE.debut) return null;
  const q = doux(Math.min(1, (loin - FENTE.debut) / (FENTE.plein - FENTE.debut))), a = (s.av || 0) * PAR_METRE, l = (s.lat || 0) * PAR_METRE * main, d = Math.hypot(a, l) || 1, vers = borne(l / d, -1, 1), k = (d - 8) / d;   // 8 : du talon au milieu de la palette
  return { raide: s.harpon > 0 || s.garde ? 27 : 13, fendu: q, bassin: [25 * q, 9 * vers * q, -15 * q], dos: 0.55 + 0.53 * q, cote: 0.4 * vers * q, vrille: 0.12 + 0.55 * q, nuque: -0.5 * q, glace: [a * k, l * k],
    seule: doux(borne((loin - 20) / 18, 0, 1)), libre: [17, 11, -19], piedG: [7 + 33 * q, -11 + 4 * q + 8 * vers * q, 0], piedD: [-7 - 8 * q, 12 - 5 * q, 0], ouvreG: 0, ouvreD: 0.3 + 0.5 * q };
}
export function gesteDuCorps(s, pose, etat, now, t, nom) {
  const a = s.anim || {}, k = Number(pose.at(-1)) || 1, souffle = Math.sin(now * 0.006 + (s.numero || 0)), main = s.p?.main || -1;   // `main` : de la gauche et de la droite du joueur au côté de sa palette
  if (pose.startsWith('fete')) return enFete(s, pose, etat) || etat.arret?.fete?.qui !== s.id ? etat.arret?.fete && feter(s, pose, etat, now) : undefined;
  const enCours = t >= 0 && t < 1;
  if (enCours && nom === 'vacille' && !/^(tir|frappe|passe|charge|epaule)/.test(pose)) {
    // IL ENCAISSE : le coup le plie d'un trait, un bras lâche le bâton, puis il rattrape son équilibre et dépasse un peu.
    const c = Math.cos(s.cap), n = Math.sin(s.cap), d = a.coupRecu, av = d.x * c + d.y * n, co = d.y * c - d.x * n;
    const w = d.force * (t < 0.14 ? t / 0.14 : Math.cos(Math.PI * 0.62 * (t - 0.14) / 0.86) * (1 - (t - 0.14) / 0.86) ** 0.6), fort = Math.max(0, w), x = av * w, y = co * main * w, pas = Math.sin(Math.PI * Math.min(1, t * 2.2));
    return { bassin: [12 * x, 12 * y, -3 - 6 * fort], dos: 0.45 + 0.68 * x, cote: 0.42 * y, vrille: -0.6 * y, roulis: 0.3 * y, nuque: -0.4 * fort * Math.sign(av), main: [-2 * fort, -6 * fort, 6 * fort], lame: [-4 * fort, 6 * fort, 12 * fort],
      seule: fort, libre: [6 - 6 * x, 26, 3], piedG: [7 + 12 * x, -11 + 9 * y, y < 0 ? 5 * pas : 0], piedD: [-7 + 12 * x, 12 + 9 * y, y > 0 ? 5 * pas : 0], vif: true };
  }
  if (enCours && nom === 'proteste' && !(s.charge > 0)) {   // LA PUNITION : moi ? les bras ouverts, la tête qui dit non
    const b = Math.sin(now * 0.009);
    return aMoitie({ bassin: [-2, 0, -1], dos: 0.02, vrille: 0.12 * b, nuque: -0.3, seule: 1, libre: [16, 21, -13 + 3 * b], tient: [16, -35, -17 + 3 * b], pointe: [0.5, -0.1, -0.86], piedG: [3, -11, 0], piedD: [-3, 11, 0] }, monte(t * 1900, 1900, 220));
  }
  if (enCours && nom === 'bloc' && !/^(tir|frappe|passe|charge)/.test(pose)) return film(t * 560, ...BLOC);
  const geste = /^[a-zA-Z]*/.exec(pose)[0], fente = !/^(tir|frappe|passe|charge)/.test(pose) && fendre(s, main);
  if (fente) return fente;
  // Sans la rondelle, même en virant ou en freinant.
  const seul = !etat.mej && !etat.arret && !enCours && !s.tendu && etat.rondelle.passeVers !== s.id && /^(repos|glisse|patin|virage|freinage|appel)/.test(pose) && sansRondelle(s, etat, now);
  if (seul) return seul;
  switch (geste) {
    case 'epaule':   // LA MISE EN ÉCHEC : il se ramasse, il rentre l'épaule, il suit
      return { vif: true, ...(k === 1 ? { bassin: [-4, 0, -12], dos: 0.7, vrille: 0.25, tient: [13, -13, -22], pointe: [0.35, 0.75, -0.55], piedG: [10, -12, 0], piedD: [-10, 13, 0] } :
        k === 2 ? { bassin: [14, -2, -4], dos: 0.8, vrille: 0.62, roulis: -0.06, tient: [12, -12, -19], pointe: [0.2, 0.85, -0.45], piedG: [19, -11, 0], piedD: [-18, 14, 2] } :
        { bassin: [9, 0, -5], dos: 0.66, vrille: 0.4, tient: [12, -12, -20], pointe: [0.3, 0.8, -0.5], piedG: [15, -11, 0], piedD: [-12, 14, 0] }) };
    case 'freinage': {   // L'ARRÊT : les lames en travers, assis contre son erre
      const q = [0, 0.6, 1, 0.45][k];
      return { bassin: [-7 * q, 0, -13 * q], dos: 0.5 + 0.12 * q, vrille: 0.15 * q, piedG: [6 * q, -14, 0], piedD: [6 * q, 13, 0], ouvreG: 0, ouvreD: 0 };
    }
    case 'tir': if (enCours && nom === 'sec') return film(t * 320, ...SEC); if (nom !== 'receptionTir' && a.tir) return film(now - a.tir, ...TIR); break;
    case 'frappe': if (a.tir) return film(now - a.tir, ...FRAPPE); break;
    case 'charge': return { ...aMoitie(ELANCE, doux(Math.min(1, (s.charge || 0) / BATON.charge))), vif: true };
    case 'passe': if (a.passe) return film(now - a.passe, ...PASSE); break;
    case 'tirRevers': if (a.tir) return film(now - a.tir, ...revers(1)); break;
    case 'passeRevers': if (a.passe) return film(now - a.passe, ...revers(0.7)); break;
    case 'feinteD': case 'feinteG': {   // tout le corps part d'un bord, la rondelle de l'autre
      const q = Math.sin(Math.PI * Math.max(0, Math.min(1, (0.3 - (s.feinte || 0)) / 0.3))), c = geste === 'feinteD' ? 1 : -1;
      return { bassin: [2, 8 * c * q, -5 - 4 * q], dos: 0.56, cote: 0.3 * c * q, vrille: -0.4 * c * q, roulis: 0.08 * c * q, lame: [5 * q, -13 * c * q, 0], piedG: [7, -12 - (c < 0 ? 12 * q : 0), 0], piedD: [-5, 12 + (c > 0 ? 12 * q : 0), 0], vif: true };
    }
    case 'fige': return { ...aMoitie({ bassin: [-4, -5, -6], dos: 0.18, cote: -0.25, vrille: -0.35, nuque: -0.3, seule: 1, libre: [10, 27, 2], main: [-4, -4, 5], lame: [-9, 6, 5], piedG: [5, -19, 0], piedD: [2, 15, 3] }, [0, 0.7, 1, 0.5][k]), vif: true };   // battu : les bras cherchent l'équilibre
    case 'protege': {   // LA PROTECTION : le dos au défenseur, le bras libre qui le tient loin s'il est de ce bord-là
      const o = voisin(s, etat, PRES.corps), cote = o ? main * Math.sign((o.y - s.y) * Math.cos(s.cap) - (o.x - s.x) * Math.sin(s.cap)) || 1 : 0, pousse = o ? Math.sin(now * 0.012) : 0;
      return { bassin: [-3, 3 * cote, -9 + pousse], dos: 0.74, cote: 0.12 * cote, vrille: -0.35 * cote, lame: [4, -9 * cote, 0], piedG: [8, -16, 0], piedD: [-6, 16, 0], ...(cote > 0 && { seule: 1, libre: [-5, 29, -9 + 2 * pousse] }) };
    }
    case 'leve': { const q = Math.max(0, 1 - (now - (a.leve ?? now)) / 240); return { ...aMoitie({ ...A_GENOU, dos: 0.75, nuque: 0.3, seule: 1, libre: [17, -6, -27] }, doux(q)), net: true }; }   // il pousse sur son genou
    case 'mej': return { bassin: [-7, 0, -13 - souffle], dos: 1.02, vrille: 0.1, nuque: -0.3, tient: [17, -8, -22], glace: [62, 10], piedG: [5, -20, 0], piedD: [-3, 20, 0] };   // LA MISE AU JEU : le nez au-dessus du point
    case 'mejTape': return { bassin: [[-7, -4, 0, -3][k], 0, -13], dos: 1.04, vrille: [0.1, 0.35, -0.35, -0.1][k], tient: [24, -9, -24], glace: [[62, 10], [64, 19], [60, -8], [54, -3]][k], piedG: [5, -20, 0], piedD: [-3, 20, 0], vif: true };
    case 'souffle': return SUR_SES_GENOUX(souffle);
    case 'decu': return decevoir(s, now, souffle);
    case 'appel': { const u = Math.abs(Math.sin(now * 0.0115)); return { dos: 0.45, nuque: -0.3, main: [1, 0, 2 * u], lame: [0, 0, 15 * u], vif: true }; }   // la palette se lève et claque sur la glace
    case 'ajuste': return { bassin: [0, 0, -1], dos: 0.2, seule: 1, libre: [15, -7, 15 + Math.sin(now * 0.014)], piedG: [3, -10, 0], piedD: [-3, 10, 0] };   // la main au casque
    case 'etire': return { raide: 7, dos: 0.02, cote: 0.2 * Math.sin(now * 0.0022), vrille: 0, nuque: -0.1, tient: [1, -18, 33], pointe: [0, 1, 0.03], piedG: [2, -12, 0], piedD: [-2, 12, 0] };   // le bâton au bout des bras, au-dessus de la tête
  }
  if (!/^(repos|glisse|patin|virage)/.test(pose) || etat.rondelle.porteur === s.id) return undefined;
  if (etat.mej) return geste === 'repos' || geste === 'glisse' ? { bassin: [-5, 0, -8 - souffle], dos: 0.76, nuque: -0.3, piedG: [6, -15, 0], piedD: [-6, 15, 0] } : undefined;   // les ailiers et les défenseurs attendent, prêts à partir
  return (etat.arret && !etat.arret.fete && !/^(virage|patin)/.test(pose) && patienter(s, now)) || undefined;
}
