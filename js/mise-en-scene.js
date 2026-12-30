/*
 * LA MISE EN SCÈNE D'UN BUT (JP, 30 déc. 2026 : *je veux pas que sur glace ait aucun impact sur la simulation, juste
 * permettre de faire variété infinie de buts différents qui montrent comment chaque joueur serait placé* ; *si joueur cause
 * but par mauvais positionnement, erreur, etc, je veux le voir* ; *un but peut aussi être dû à un joueur qui va le chercher*).
 *
 * Le moteur de saison a déjà décidé : qui marque, qui passe, contre quel gardien, à combien contre combien. Ici, la physique de
 * Sur glace rejoue ce but-là, pour l'œil. LA RÈGLE DE CE FICHIER : rien n'en sort que l'image. Il reçoit une fiche de tournage
 * en texte pur (js/reprises.js) et rend un état de départ figé ; il n'importe ni le moteur de saison ni le Rogue
 * (scripts/check_reprises.mjs).
 *
 * COMMENT ON TOURNE. Les joueurs sont placés, la chaîne (passeurs, marqueur) et le fautif suivent leur rôle, l'IA du jeu mène
 * les autres, et on recommence la prise jusqu'à ce que le bon marqueur compte, avec les bonnes passes, du bon endroit, et que
 * la glace ait montré ce que l'étiquette dit. Au TOURNANT (la dernière passe part, le marqueur a la rondelle), l'état est figé :
 * de là, plusieurs fins s'essaient sans rejouer le début.
 */
import { nouveauMatch, avancer, figer, degeler, surGlace, lame, LIGNE_BUT, W } from './physique.js';
import { decisionIA } from './glace-ia.js';
import { borne, adverse, generateur } from './util.js';

const h = Math.hypot;
/* `prises` débuts, `fins` fins par début ; à `large` de ses prises, l'endroit du tir se desserre. `mou` : ce que le gardien perd par fin (il doit être battu). */
const TOURNAGE = { prises: 36, fins: 7, finsAuFilet: 14, pas: 1 / 60, debut: 4, fin: 3.2, pres: 3.5, large: 0.5, mou: 0.3 };
/* Les rôles, l'étiquette de celui qu'on montre, et ce que la glace doit avoir montré (`vu`, lu dans les événements de la prise). */
export const GENRES = {
  place: { faute: true, mot: 'mal placé' },
  vitesse: { faute: true, mot: 'pris de vitesse' },
  perdue: { faute: true, mot: 'perd la rondelle' },
  feinte: { mot: 'la feinte', vu: J => J.battu },
  bataille: { mot: 'gagne sa bataille' },
  retour: { mot: 'saute sur le retour', vu: J => J.arret },
  deviation: { mot: 'fait dévier', vu: J => J.devie },
  passes: { mot: 'le beau jeu' },
  tir: { mot: 'le tir parfait' },
};

/* La glace, les dix, la rondelle et leurs rôles, pour la prise `n`. */
function preparer(F, n) {
  const de = generateur(`${F.cle}|${n}`), e = (a, c) => a + (c - a) * de(), { at, genre } = F, df = adverse(at);
  const M = nouveauMatch({ graine: `${F.cle}|${n}`, A: F.clubs.A, B: F.clubs.B, periode: 1200, humain: null, ia: decisionIA, regles: { horsjeu: false, degagement: false } });
  const a = M.equipes[at].attaque, R = M.rondelle;
  M.arret = null; M.enJeu = true; Object.assign(M.match, { periode: F.periode, reste: F.reste, prolongation: F.prolongation, series: F.series, pointage: { ...F.pointage } });
  const net = { x: a * LIGNE_BUT, y: 0 }, P = (u, v) => ({ x: a * borne(LIGNE_BUT - u, -18, LIGNE_BUT + 1.5), y: borne(v, -W / 2 + 1.2, W / 2 - 1.2) });
  const loin = s => LIGNE_BUT - s.x * a, corps = (eq, id) => M.patineurs.find(s => s.id === `${eq}:${id}`);
  const poser = (s, q, vers, vit) => { const d = h(vers.x - q.x, vers.y - q.y) || 1; Object.assign(s, { surGlace: true, x: q.x, y: q.y, vx: (vers.x - q.x) / d * vit, vy: (vers.y - q.y) / d * vit, cap: Math.atan2(vers.y - q.y, vers.x - q.x) }); };
  const course = genre === 'vitesse' || genre === 'perdue' || (F.course && genre !== 'retour' && genre !== 'deviation' && genre !== 'bataille');
  const auFilet = genre === 'retour' || genre === 'deviation';
  const cote = F.cote || (de() < 0.5 ? -1 : 1), u = auFilet ? e(1.8, 3.2) : Math.max(1.8, e(...F.u)), v = auFilet ? e(-1.6, 1.6) : e(...F.v) * cote;
  // CE QU'ON FILME : la fin du jeu. La feinte commence la rondelle déjà sur sa lame ; la bataille et le filet, au dernier passeur.
  const tous = F.chaine.map(id => corps(at, id)), S = tous.at(-1), garde = genre === 'feinte' ? 1 : auFilet || genre === 'bataille' ? 2 : 3, chaine = tous.slice(-garde), p1 = tous.at(-2), p2 = tous.at(-3);
  const Z = P(u, v), sg = -Math.sign(v) || 1, route = {};
  // LE MARQUEUR arrive sur sa zone ; ses passeurs, de l'autre côté puis derrière
  const solo = !p1 && !auFilet;
  if (course) poser(S, P(u + (solo ? e(13, 17) : e(11, 14)), v * 0.6 + e(-1, 1)), Z, 6);
  else if (genre === 'feinte') poser(S, P(u + e(8, 11), v * 0.7 + e(-2, 2)), Z, 4.5);
  else poser(S, auFilet ? P(u + e(0.2, 1.2), v + e(-1, 1)) : P(u + e(3, 5.5), v + e(-2, 2)), Z, auFilet ? 0.5 : 2.5);
  route[S.id] = Z;
  if (p1) {
    const D = p1.poste === 'D';
    const q = course ? P(u + e(12, 15), sg * e(5, 8)) : auFilet ? P(D ? e(13, 16) : e(8, 13), sg * e(1, D ? 7 : 8)) : genre === 'feinte' ? P(u + e(12, 16), sg * e(2, 7)) : D ? P(e(14, 16), sg * e(1, 6)) : de() < 0.3 ? P(-1, sg * e(2.5, 4)) : P(e(3, 9), sg * e(6, 10));
    const w = course ? P(e(6, 9), sg * e(4, 7)) : auFilet ? P(loin(q) - 1.5, q.y) : P(loin(q) + e(-2, 2), q.y + e(-2, 2));
    poser(p1, q, w, course ? 6 : 1.5); route[p1.id] = w;
  }
  if (p2) { const q = course ? P(u + e(19, 23), e(-5, 5)) : p2.poste === 'D' ? P(e(14, 16), -sg * e(1, 7)) : P(e(10, 14), -sg * e(5, 9)), w = P(loin(q) + e(1, 3), q.y); poser(p2, q, w, course ? 5 : 1); route[p2.id] = w; }
  const [c0] = chaine, mur = Math.sign(c0 !== S ? c0.y || sg : v || 1) || 1;
  // LA BATAILLE : la rondelle libre près de la bande, le premier de la chaîne et un défenseur dessus
  const libre = genre === 'bataille' && P(e(1.5, 7), mur * e(8, 11));
  if (libre) { const w = { x: libre.x - a * e(1.6, 2.3), y: libre.y - mur * e(0.5, 1.5) }; poser(c0, w, libre, 2.5); if (c0 !== S) route[c0.id] = P(loin(libre) + 1, libre.y - mur * 2); }
  const libres = F.pour.filter(id => !F.chaine.includes(id)).map(id => corps(at, id));
  libres.forEach((s, i) => poser(s, s.poste === 'D' ? P(course ? e(24, 28) : e(14, 16), (i % 2 ? 1 : -1) * e(4, 7)) : P(course ? u + e(14, 18) : e(3, 8), e(-8, 8)), net, course ? 4 : 1));
  // CHACUN COUVRE SON HOMME, du côté du filet ; `gars[0]` est celui de l'action : le fautif, le déjoué, le perdant de la bataille
  const gars = F.contre.map(id => corps(df, id)), k0 = F.fautif ? gars.findIndex(s => s.id === `${df}:${F.fautif}`) : -1;
  if (k0 > 0) gars.unshift(...gars.splice(k0, 1));
  const hommes = [S, ...tous.slice(0, -1).reverse(), ...libres], entre = (m, k, d = h(net.x - m.x, net.y - m.y) || 1) => ({ x: m.x + (net.x - m.x) / d * Math.min(k, d * 0.6), y: m.y + (net.y - m.y) / d * Math.min(k, d * 0.6) });
  gars.forEach((s, i) => {
    const m = hommes[i];
    if (i) { if (!m) { poser(s, P(e(3, 6), e(-3, 3)), c0, 0.5); return; } poser(s, entre(m, (course ? e(3, 5) : e(1.5, 3)) + (genre === 'tir' && m === S ? 1.5 : 0)), m, 0.5); if (course) { s.vx = a * 5; s.vy = 0; s.cap = a > 0 ? 0 : Math.PI; } return; }
    if (genre === 'vitesse') poser(s, { x: m.x - a * e(0.3, 1.6), y: m.y + sg * e(1.5, 3) }, Z, 5);
    else if (genre === 'perdue') poser(s, { x: c0.x + a * e(3, 4.5), y: borne(c0.y + e(-2, 2), -11, 11) }, c0, 2.5);
    else if (genre === 'place') poser(s, { x: m.x + (net.x - m.x) * 0.35, y: m.y + (p1 ? (p1.y - m.y) * 0.4 : 1.8 * sg) }, p1 || m, 2);
    else if (genre === 'feinte') poser(s, entre(m, h(Z.x - m.x, Z.y - m.y) * e(0.5, 0.7)), m, 1);
    else if (libre) poser(s, { x: libre.x + a * e(0.3, 1.2), y: libre.y - mur * e(2.6, 3.4) }, libre, 2);
    else if (auFilet) poser(s, { x: m.x - a * e(0.6, 1.4), y: m.y + (de() < 0.5 ? -1 : 1) * e(1, 1.6) }, m, 0.3);
    else poser(s, entre(m, e(1.8, 3.2) + (genre === 'tir' ? 1.5 : 0)), m, 0.5);
  });
  if (libre) Object.assign(R, libre);
  else if (genre === 'perdue') { const g = gars[0], d = h(c0.x - g.x, c0.y - g.y); Object.assign(R, { x: g.x + (c0.x - g.x) / d, y: g.y + (c0.y - g.y) / d, vx: (c0.x - g.x) / d * 8, vy: (c0.y - g.y) / d * 8, dernier: { id: g.id, equipe: df, t: 0 } }); g.lachee = 1; }
  else Object.assign(R, { x: c0.x, y: c0.y, porteur: c0.id, dernier: { id: c0.id, equipe: at, t: 0 } });
  if (genre !== 'perdue') M.match.touches[at] = tous.slice(0, tous.length - chaine.length + (libre ? 0 : 1)).map(s => ({ id: s.id, t: 0 }));
  for (const g of M.gardiens) { g.y = g.equipe === df ? borne(c0.y * 0.1, -0.7, 0.7) : 0; if (g.equipe === df && F.desert) g.retire = true; }
  // LES PUNIS : au cachot, pour que l'IA joue sa boîte ou son avantage
  for (const eq of ['A', 'B']) for (const id of F.punis[eq]) { Object.assign(corps(eq, id), { surGlace: false, boxe: true, x: (eq === 'A' ? -1 : 1) * 3, y: -(W / 2 + 1.2), vx: 0, vy: 0 }); M.match.penalites.push({ id: `${eq}:${id}`, equipe: eq, genre: 'mineure', reste: 99, avantage: 99 }); }
  M.scene = {
    genre, at, chaine: chaine.map(s => s.id), aides: tous.slice(0, -1).reverse().map(s => s.id), route, a, but: net.x, Z, course, fautif: k0 >= 0 ? gars[0].id : null, prises: {}, tour: null, fin: null,
    tient: chaine.map(() => (genre === 'passes' ? e(0.1, 0.3) : e(0.35, 0.8))), reagit: e(0.7, 1.2), uneTemps: genre === 'passes' || (genre !== 'tir' && genre !== 'feinte' && de() < 0.35), ecart: e(2.1, 2.7),
  };
  return M;
}

/*
 * LES FIGURANTS : l'IA du jeu les place et les fait patiner ; ceux d'en face ne vont pas arracher la rondelle à la chaîne (le but
 * est déjà écrit), et ils regardent la rondelle un instant de trop quand elle traîne devant leur filet.
 */
function figurant(etat, s) {
  const e = decisionIA(etat, s), C = etat.scene;
  if (!e || s.equipe === C.at) return e;
  const k = (C.genre === 'retour' || C.genre === 'deviation') && C.prises[C.chaine.at(-2)] != null ? 0.45 : 1;
  return { ...e, x: (e.x || 0) * k, y: (e.y || 0) * k, harpon: false, echec: false, leve: false };
}

/*
 * Qui suit son rôle : la chaîne et le fautif ; les autres, et ceux qui n'ont rien à faire, l'IA du jeu. Un état dégelé avec
 * cette IA rejoue la prise au pas près : tout ce qu'elle lit est dans `etat.scene`.
 */
export function roles(etat, s) {
  const C = etat.scene;
  if (!C || etat.arret || etat.mej) return decisionIA(etat, s);
  // LA FIN ESSAYÉE part au tournant : son dé, le gardien, où et comment il tire
  if (C.fin && !C.fin.partie && etat.tic > C.tour) { C.fin.partie = true; etat.de = generateur(`${etat.graine}|${C.fin.n}`); const g = etat.gardiens.find(x => x.equipe !== C.at); g.p = { ...g.p, reaction: g.p.reaction * C.fin.mou, demi: g.p.demi / C.fin.mou }; }
  const R = etat.rondelle, i = C.chaine.indexOf(s.id), dernier = C.chaine.length - 1, fin = C.fin?.partie ? C.fin : { vise: 0.65, charge: 0.2 };
  const vers = (x, y, k = 1) => { const dx = x - s.x, dy = y - s.y, d = h(dx, dy) || 1, m = Math.min(1, d / 1.5) * k; return { x: dx / d * m, y: dy / d * m }; };
  const auFilet = C.genre === 'retour' || C.genre === 'deviation', parId = id => etat.patineurs.find(p => p.id === id), S = parId(C.chaine[dernier]);
  if (s.id === C.fautif) {
    const d = h(S.x - s.x, S.y - s.y);
    if (C.genre === 'vitesse') return vers(S.x - C.a, S.y, 0.85);
    if (C.genre === 'feinte') return R.porteur === S.id && !(s.fige > 0) ? { ...vers(S.x, S.y, 0.5), harpon: d < C.ecart && !(s.harpon > 0) } : decisionIA(etat, s);
    if (C.genre === 'place') return etat.t > C.reagit + 0.6 || R.porteur === S.id ? decisionIA(etat, s) : vers(R.x, R.y, 0.8);
    if (C.genre === 'perdue') return etat.t < C.reagit ? vers(s.x, s.y) : decisionIA(etat, s);
    return !R.porteur ? vers(R.x, R.y, 0.6) : decisionIA(etat, s);
  }
  if (i < 0) return figurant(etat, s);
  if (R.porteur === s.id) {
    const tenu = etat.t - (C.prises[s.id] ??= etat.t), auBut = y => { const x = C.but - s.x, n = h(x, y - s.y) || 1; return { x: x / n, y: (y - s.y) / n }; };
    if (i < dernier) {
      const w = C.route[s.id], tirer = i === dernier - 1 && auFilet;
      if (tenu < C.tient[i] || (C.course && i === dernier - 1 && (C.but - s.x) * C.a > 11)) return vers(w.x, w.y, 0.7);
      if (tirer) { const l = C.genre === 'deviation' ? lame(S) : null, x = l ? l.x - s.x : C.but - s.x, y = (l ? l.y : fin.vise) - s.y, n = h(x, y) || 1; return { x: x / n, y: y / n, tir: s.charge < fin.charge }; }
      const m = parId(C.chaine[i + 1]), k = h(m.x - s.x, m.y - s.y) / 15, x = m.x + m.vx * k - s.x, y = m.y + m.vy * k - s.y, n = h(x, y) || 1;
      return { x: x / n, y: y / n, passe: !s.tenaitPasse };
    }
    if (C.genre === 'feinte' && s.charge === 0) {
      const g = parId(C.fautif), devant = (g.x - s.x) * C.a, d = h(g.x - s.x, g.y - s.y);
      if (devant > 0 && d < C.ecart && !C.feint) { C.feint = true; const y = g.y > s.y ? -1 : 1; return { x: C.a * 0.6, y: y * 0.8, feinte: true }; }
      if (devant > -0.3 && tenu < 2.5) return C.feint ? vers(s.x + C.a * 4, s.y + (g.y > s.y ? -2.5 : 2.5)) : vers(g.x, g.y);
    }
    const reste = h(s.x - C.Z.x, s.y - C.Z.y);
    if (!auFilet && reste > 1.6 && tenu < 2.6 && (C.but - s.x) * C.a > (C.but - C.Z.x) * C.a - 0.5 && s.charge === 0) return vers(C.Z.x, C.Z.y);
    return { ...auBut(fin.vise), tir: s.charge < (auFilet ? 0.02 : fin.charge) };
  }
  const porteur = R.porteur && parId(R.porteur), aLui = R.passeVers === s.id || (i > 0 && !porteur && R.dernier?.id === C.chaine[i - 1]);
  if (i === dernier && auFilet && !porteur) {
    // au filet : le bâton tenu pour la faire dévier, ou le nez sur le retour
    if (C.genre === 'deviation' && R.dernier?.equipe === C.at) return { x: 0, y: 0, tir: true };
    return C.genre === 'retour' && R.dernier?.equipe !== C.at ? vers(R.x + R.vx * 0.15, R.y + R.vy * 0.15) : vers(C.Z.x, C.Z.y, 0.3);
  }
  if (aLui) {
    if (i === dernier && C.uneTemps && h(R.x - s.x, R.y - s.y) < 5) { const x = C.but - s.x, y = fin.vise - s.y, n = h(x, y) || 1; return { x: x / n * 0.3, y: y / n * 0.3, tir: true }; }
    return { ...decisionIA(etat, s), passe: false };
  }
  if (!porteur && i === 0 && C.prises[s.id] == null) return vers(R.x + R.vx * 0.2, R.y + R.vy * 0.2);
  const w = C.route[s.id];
  return i === dernier && C.course && porteur && h(w.x - s.x, w.y - s.y) < 4 ? vers(w.x, w.y, 0.5) : vers(w.x, w.y, C.course ? 1 : 0.7);
}

/* Le tournant est-il là ? La rondelle a quitté le dernier passeur (ou il la tient, quand c'est lui qui tire) ; seul, le marqueur l'a. */
function auTournant(etat) {
  const C = etat.scene, R = etat.rondelle, S = C.chaine.at(-1), p1 = C.chaine.at(-2);
  if (C.genre === 'retour' || C.genre === 'deviation') return R.porteur === p1;
  return p1 && C.prises[S] == null && C.genre !== 'feinte' ? C.prises[p1] != null && !R.porteur && R.dernier?.id === p1 : R.porteur === S;
}

const COUPE = new Set(['punition', 'butRefuse', 'gel', 'vitre', 'periode', 'fin', 'bagarre']);
/* Roule jusqu'au but, à la coupe ou à `max` s. `J` : ce que la glace a montré. */
function rouler(M, J, max, avant = null) {
  const C = M.scene, S = C.chaine.at(-1), bout = M.t + max;
  while (M.t < bout) {
    for (const x of avancer(M, {}, TOURNAGE.pas)) {
      if (x.type === 'tir') { const p = M.patineurs.find(q => q.id === x.qui); J.tir = { qui: x.qui, x: p.x, y: p.y, t: M.t }; if (x.qui !== S && C.genre !== 'retour' && C.genre !== 'deviation') return 'autre tireur'; }
      else if (x.type === 'feinte' && x.qui === S) J.feinte = true;
      else if (x.type === 'deviation' && x.qui === S) J.devie = true;
      else if (x.type === 'deviation' && C.genre === 'retour') return 'deviation';
      else if (x.type === 'arret') { if (C.genre !== 'retour' || x.gele || J.tir?.qui === S) return 'arret'; J.arret = true; }
      else if (x.type === 'but') { J.but = { qui: x.qui, aides: x.aides, t: M.t }; return 'but'; }
      else if (COUPE.has(x.type)) return x.type;
    }
    if (M.arret) return 'arrêté';
    const tenue = M.rondelle.porteur;
    if (tenue && tenue[0] !== C.at) return 'à eux';
    // déjoué : après la feinte, le défenseur est derrière le marqueur, qui a encore la rondelle
    if (J.feinte && tenue === S && !J.battu) { const [s, g] = [S, C.fautif].map(id => M.patineurs.find(p => p.id === id)); J.battu = (g.x - s.x) * C.a < -0.2; }
    if (avant && avant(M)) return 'tournant';
  }
  return 'temps';
}

/* Pourquoi ce but-là n'est pas celui de la feuille, ou null. */
function pasLeBon(F, C, J, serre) {
  if (J.but.qui !== C.chaine.at(-1)) return 'autre marqueur';
  if (J.but.aides.join() !== C.aides.join()) return 'autres passes';
  const vu = GENRES[F.genre].vu;
  if (vu && !vu(J)) return 'pas montré';
  const loin = J.tir ? h(J.tir.x - C.Z.x, J.tir.y - C.Z.y) : 0;
  return F.genre !== 'deviation' && loin > (serre ? TOURNAGE.pres : 2 * TOURNAGE.pres) ? 'pas de là' : null;
}

/**
 * Tourne le but de la fiche : { debut, but, genre, prise, rates } (`debut` : l'état figé, à dégeler avec `roles`), ou
 * { rates } si aucune prise n'a marché.
 */
export function filmer(F, prises = TOURNAGE.prises) {
  const fins = F.genre === 'retour' || F.genre === 'deviation' ? TOURNAGE.finsAuFilet : TOURNAGE.fins, rates = {}, rate = m => { rates[m] = (rates[m] || 0) + 1; };
  for (let n = 1; n <= prises; n++) {
    const M = preparer(F, n), debut = figer(M), J = {};
    M.ia = roles;
    const r = rouler(M, J, TOURNAGE.debut, auTournant);
    if (r !== 'tournant') { rate(`avant : ${r}`); continue; }
    const ici = figer(M), tour = M.tic, de = generateur(`${F.cle}|fins|${n}`);
    for (let k = 0; k < fins; k++) {
      const N = degeler(ici, roles), K = { ...J }, fin = { n: k, mou: 1 + TOURNAGE.mou * k * 7 / fins, vise: (de() < 0.5 ? -1 : 1) * 0.65, charge: F.genre === 'tir' ? 0.25 + 0.35 * de() : 0.03 + 0.4 * de() };
      N.scene.tour = tour; N.scene.fin = { ...fin };
      const q = rouler(N, K, TOURNAGE.fin), non = q === 'but' ? pasLeBon(F, N.scene, K, n < prises * TOURNAGE.large) : q;
      if (non) { rate(non); continue; }
      const D = degeler(debut, roles); D.scene.tour = tour; D.scene.fin = fin;
      return { debut: figer(D), but: K.but, tir: K.tir, genre: F.genre, prise: n, fin: k, rates };
    }
  }
  return { rates };
}
