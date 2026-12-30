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
 * LA PHRASE DU SOMMAIRE COMMANDE (JP, 30 déc. 2026 : *tu dois refaire ce qui est dans le texte du sommaire* ; *ça doit respecter
 * les règles, genre offside*). Elle arrive en mots (`BANQUE`, js/recit.js) : « pointe frappe haut », « course deborde bas ». Chacun
 * place les joueurs ou commande un geste ici, et chacun a sa PREUVE, lue sur la glace pendant la prise. Les règles sont en marche :
 * un hors-jeu, une punition, un but refusé coupent la prise.
 *
 * COMMENT ON TOURNE. Ceux de la feuille se touchent la rondelle dans l'ordre (`suite`), l'IA du jeu mène les autres, et on
 * recommence jusqu'à ce que le bon marqueur compte, avec les bonnes passes et toutes ses preuves. Au TOURNANT (la rondelle s'en
 * vient au marqueur), l'état est figé : de là, plusieurs fins s'essaient sans rejouer le début.
 */
import { nouveauMatch, avancer, figer, degeler, lame, plier, BATON, BLEUE, FILET, LIGNE_BUT, POINT, RONDELLE, SNIPER, VISEE, W } from './physique.js';
import { decisionIA } from './glace-ia.js';
import { borne, adverse, generateur } from './util.js';

const h = Math.hypot;
/* `prises` débuts, `fins` fins par début. `mou` : ce que le gardien perd par fin (il doit être battu). `pres` : m, du point du sommaire.
 * `mains` : passé ce nombre de prises (tout de suite au filet), leurs bâtons laissent filer la rondelle libre : le but est déjà écrit. */
const TOURNAGE = { prises: 90, mains: 8, fins: 8, pas: 1 / 60, debut: 7, fin: 3.6, pres: 3, mou: 0.3 };

/*
 * LES PREUVES, une par mot. `T` : le tir du but (`u` m de la ligne des buts, `v` m de l'axe, du côté du tireur : la gauche en
 * négatif) ; `B` : la rondelle à la ligne (`z` sa hauteur, `y` son côté, `g` celui du gardien) ; `J` : la prise.
 */
const PREUVES = {
  pointe: ({ T }) => T.u >= 11.5, entree: ({ T }) => T.u >= 11, cercle: ({ T }) => h(T.u - (LIGNE_BUT - POINT.x), Math.abs(T.v) - POINT.y) <= POINT.r,
  hautenclave: ({ T }) => T.u >= 6.5 && T.u <= 13 && Math.abs(T.v) <= 4.5, enclave: ({ T }) => T.u <= 9.5 && Math.abs(T.v) <= 4.5, devant: ({ T }) => T.u <= 6 && Math.abs(T.v) <= 3.5,
  pres: ({ T }) => T.u <= 4 && Math.abs(T.v) <= 3.5, aile: ({ T }) => Math.abs(T.v) >= 4.5, angle: ({ T }) => Math.abs(T.v) >= 1.7 * T.u, gauche: ({ T }) => T.v < 0,
  frappe: ({ T }) => T.uneTemps || T.charge >= 0.45, armer: ({ T }) => !T.uneTemps && T.charge >= 0.45, poignet: ({ T }) => !T.uneTemps && T.charge < 0.45, reception: ({ T }) => T.uneTemps, revers: ({ T }) => T.revers,
  haut: ({ B }) => B.z >= 0.8, lucarne: ({ B }) => B.z >= 1.1 && Math.abs(B.y) >= 0.5, barre: ({ B }) => B.z >= 1.35, milieu: ({ B }) => B.z >= 0.35 && B.z <= 1.15, bas: ({ B }) => B.z <= 0.5,
  jambieres: ({ B }) => B.z <= 0.5 && Math.abs(B.y - B.g) <= 0.4, petit: ({ T, B }) => T.v * B.y > 0 && Math.abs(B.y) >= 0.25,
  course: ({ J, T }) => J.entree != null && (T.vit >= 3.5 || J.vague), depasse: ({ J, T }) => J.croises.length > 0 && !T.entre, seul: ({ T }) => !T.entre && T.proche >= 1,
  deborde: ({ J }) => J.croises.some(c => c.dedans && c.d < 4), entredeux: ({ J }) => [-1, 1].every(k => J.croises.some(c => c.cote === k && c.d < 3.5)),
  coupe: ({ T }) => T.u <= 4.5 && T.vit >= 3.5, vague: ({ J }) => J.vague, neutre: ({ J }) => Math.abs(J.pris.x) <= BLEUE, toute: ({ J }) => J.pris.x <= -BLEUE + 1,
  bleue: ({ J }) => J.pris.u >= 11, porte: ({ J, T }) => J.pris.u - T.u >= 4, contour: ({ J, T }) => J.derriere && T.u <= 1.5,
  feinte: ({ J, T }) => T.t - J.feinte <= 1.5, attend: ({ J, T }) => T.t - J.pris.t >= 1.1, pivote: ({ J, T }) => Math.abs(plier(T.cap - J.pris.cap)) >= 1.6,
  attire: ({ T, B }) => Math.abs(T.g) >= 0.15 && (B.y - T.g) * T.g < 0, demarque: ({ T }) => T.proche >= 1.6, ecran: ({ T }) => T.ecran, baton: ({ J }) => J.baton,
  melee: ({ T }) => T.foule >= 4, retour: ({ J }) => J.arret, acharne: ({ J }) => J.arret && J.sien, devie: ({ J }) => J.devie, lance: ({ J, C }) => J.touches[0] === C.S && J.touches.length > 2,
  libre: ({ J }) => J.libre >= 0.3, bande: ({ J }) => J.libre >= 0.3 && Math.abs(J.pris.y) >= 7.5, revirement: ({ J }) => J.vol, vole: ({ J, C }) => J.vol && J.touches[0] === C.S,
  intouche: ({ J }) => !J.frappe, tricote: ({ J }) => J.passes.every(p => p.d <= 13), montee: ({ J }) => J.entree >= 3, massive: ({ J }) => J.siege, siege: ({ J }) => J.siege,
  triangle: ({ J }) => J.passes.length === 2 && Math.abs((J.passes[0].dx * J.passes[1].dy - J.passes[0].dy * J.passes[1].dx) / 2) >= 6, transversale: ({ J }) => { const p = J.passes.at(-1); return !!p && Math.abs(p.dy) >= 4.5 && Math.abs(p.dy) >= Math.abs(p.dx) * 0.8; },
};
export const MOTS = new Set(Object.keys(PREUVES));

/* Les gestes que l'étiquette nomme, du plus parlant au plus simple : [le mot, ce qu'on lit au-dessus du joueur]. */
const ETIQUETTES = [['retour', 'saute sur le retour'], ['acharne', 's\'acharne'], ['devie', 'fait dévier'], ['vole', 'vole la rondelle'], ['revirement', 'profite du revirement'], ['contour', 'contourne le filet'], ['libre', 'gagne la course'], ['bande', 'gagne sa bataille'],
  ['entredeux', 'passe entre les deux'], ['deborde', 'déborde'], ['feinte', 'la feinte'], ['seul', 'seul devant'], ['depasse', 'de vitesse'], ['attire', 'attire le gardien'], ['pivote', 'pivote'], ['attend', 'prend son temps'], ['demarque', 'se démarque'], ['bleue', 'monte de la pointe'], ['lance', 'lance le jeu'], ['vague', 'deuxième vague'],
  ['coupe', 'coupe au filet'], ['toute', 'remonte la glace'], ['course', 'en pleine course'], ['reception', 'sur réception'], ['melee', 'dans la mêlée'], ['ecran', 'à travers la circulation'], ['armer', 'le frappé'], ['frappe', 'le boulet'], ['poignet', 'du poignet'], ['pointe', 'de la pointe']];
/* La faute que cette scène-là peut montrer : la rondelle perdue, la course perdue, ou le marqueur laissé seul. */
export function etiquette(F) {
  const mots = F.preuves;
  if (F.faute) return ['revirement', 'vole'].some(m => mots.includes(m)) ? 'perd la rondelle' : ['course', 'libre'].some(m => mots.includes(m)) ? 'pris de vitesse' : 'mal placé';
  return (ETIQUETTES.find(([m]) => mots.includes(m)) || [0, F.chaine.length > 2 ? 'le beau jeu' : 'le but'])[1];
}

/* La glace, les dix, la rondelle et leurs rôles, pour la prise `n`. */
function preparer(F, n) {
  const de = generateur(`${F.cle}|${n}`), e = (a, c) => a + (c - a) * de(), pile = () => (de() < 0.5 ? -1 : 1), { at } = F, df = adverse(at), a_ = m => F.preuves.includes(m);
  const M = nouveauMatch({ graine: `${F.cle}|${n}`, A: F.clubs.A, B: F.clubs.B, periode: 1200, prolongation: 300, humain: null, ia: decisionIA }), R = M.rondelle;
  // LE BORD DE LA GLACE : en deuxième, les clubs ont changé de côté, comme sur la glace du sommaire
  if (F.periode === 2) { for (const eq of ['A', 'B']) M.equipes[eq].attaque *= -1; for (const g of M.gardiens) { g.sens *= -1; g.x *= -1; g.cap = Math.PI - (g.cap || 0); g.memoire = []; } }
  const a = M.equipes[at].attaque;
  M.arret = null; M.enJeu = true; Object.assign(M.match, { periode: F.periode, reste: 600, prolongation: F.prolongation, series: F.series, pointage: { ...F.pointage } });
  // LE REPÈRE DU TIREUR : `u` m devant la ligne des buts, `v` m à sa droite
  const P = (u, v) => ({ x: a * borne(LIGNE_BUT - u, -LIGNE_BUT + 3, LIGNE_BUT + 2.2), y: a * borne(v, -W / 2 + 1.1, W / 2 - 1.1) }), net = P(0, 0), corps = (eq, id) => M.patineurs.find(s => s.id === `${eq}:${id}`);
  const uv = s => [LIGNE_BUT - s.x * a, s.y * a];
  const poser = (s, q, vers, vit) => { const d = h(vers.x - q.x, vers.y - q.y) || 1; Object.assign(s, { surGlace: true, x: q.x, y: q.y, vx: (vers.x - q.x) / d * vit, vy: (vers.y - q.y) / d * vit, cap: Math.atan2(vers.y - q.y, vers.x - q.x) }); };
  const tous = F.chaine.map(id => corps(at, id)), S = tous.at(-1), p1 = tous.at(-2), p2 = tous.at(-3), libres = F.pour.filter(id => !F.chaine.includes(id)).map(id => corps(at, id));
  const jeu = ['retour', 'acharne', 'devie', 'contour', 'lance', 'libre', 'bande', 'course'].find(a_) || 'zone', vol = a_('revirement') || a_('vole'), course = jeu === 'course';
  let [u, v] = F.point;
  if (a_('haut') || a_('lucarne')) u = Math.max(u, 4.5);
  if (a_('barre') || a_('hautenclave')) u = Math.max(u, 7);
  const cote = Math.sign(v) || 1, sg = -cote, Z = P(u, v), main = (S.p.main || -1) * 1, route = {}, porte = [];
  /* LE MARQUEUR : d'où il part, par où il passe avec la rondelle, où il tire */
  let q = null, vit = 2.5;
  if (course) {
    const long = a_('toute') ? e(33, 38) : a_('vague') ? e(23, 26) : e(18.5, 23);
    q = P(long, borne(v * 0.6 + e(-3, 3), -9, 9)); vit = a_('toute') ? 2.5 : 6.5;
    if (a_('deborde') || a_('aile')) { q = P(long, cote * e(7, 10)); porte.push(P(e(11, 13), cote * e(8.5, 10.5))); }
    if (a_('coupe')) porte.push(P(e(7, 9), cote * e(5, 8)));
  } else if (jeu === 'contour') { q = P(e(5, 9), sg * e(6, 9)); vit = 5; porte.push(P(e(0.6, 1.4), sg * e(3, 3.6)), P(-1.75, sg * 1.6), P(-1.75, cote * 1.2), P(-0.7, cote * e(2.5, 2.9))); }
  else if (jeu === 'retour' || jeu === 'devie') { q = P(borne(u, 1.6, 3.4), borne(v, -1.8, 1.8)); vit = 0.4; }
  else if (jeu === 'acharne') { q = P(e(5, 8), v + e(-2, 2)); vit = 4; }
  else if (a_('bleue')) { q = P(e(12.8, 14.2), borne(v + e(-5, 5), -9, 9)); vit = 3; }
  else if (a_('attire')) { q = P(e(4.5, 7), sg * e(2.5, 4.5)); vit = 4; porte.push(P(e(3, 4), cote * e(0.6, 1.6))); }
  else if (a_('feinte')) q = P(borne(u + e(5, 7), 0, 14.2), v * 0.7 + e(-2, 2));
  else if (a_('pivote')) { q = P(u - e(0, 1), v + e(-1, 1)); vit = 1; }
  else if (jeu === 'libre' || jeu === 'bande') q = null;
  else { const k = p1 ? (a_('reception') ? e(0.3, 1.5) : e(1, 4)) : e(4, 7), t = e(-1, 1); q = P(borne(u + k * Math.cos(t), 1.5, 14.4), v + k * Math.sin(t)); }
  if (jeu === 'contour') porte.push(P(0.1, cote * 2.1));
  else if (a_('revers')) {
    // du revers : il coupe en travers, le filet du côté de son revers
    const c = Math.atan2(net.y - Z.y, net.x - Z.x) + 1.45 * main, dir = k => ({ x: Z.x + Math.cos(c) * k, y: borne(Z.y + Math.sin(c) * k, -W / 2 + 1, W / 2 - 1) });
    if (jeu !== 'retour') porte.push(dir(-e(2.5, 4)));
    porte.push(dir(1));
  } else if (!a_('attire')) porte.push(Z);
  /* SES PASSEURS */
  const libreA = (jeu === 'libre' || jeu === 'bande') && (jeu === 'bande' ? P(e(3, 9), cote * e(9, 10.6)) : P(borne(u + e(4, 7), 5, 13.5), v + e(-3, 3)));
  if (libreA) { const [lu, lv] = uv(libreA); q = jeu === 'bande' ? P(lu + e(1.6, 2.8), lv - cote * e(1, 2.4)) : P(borne(lu + e(4, 6), 0, 14.4), lv + e(-2, 2)); vit = 5; }
  poser(S, q, jeu === 'libre' || jeu === 'bande' ? libreA : porte[0], vit);
  if (a_('pivote')) { S.cap = Math.atan2(S.y - net.y, S.x - net.x) + e(-0.6, 0.6); S.vx = Math.cos(S.cap); S.vy = Math.sin(S.cap); }
  const [su, sv] = uv(S), passeur = (s, q0, w, vv) => { poser(s, q0, w, vv); route[s.id] = w; };
  if (course) {
    const av = a_('vague');
    if (p1) { const x = av ? e(17, 19) : su + e(-1, 4), y = sv > 0 ? e(-8, -3) : e(3, 8); passeur(p1, P(Math.max(16.5, x), y), P(av ? e(8, 10) : x - 8, y * 0.9), 5.5); }
    if (p2) { const x = av ? e(20, 23) : su + e(3, 9), y = e(-7, 7); passeur(p2, P(Math.max(17, x), y), P(x - 6, y), 4.5); }
  } else if (jeu === 'retour' || jeu === 'devie') {
    if (p1) { const y = e(-6.5, 6.5), x = p1.poste === 'D' ? e(11, 14) : e(8, 12); passeur(p1, P(x, y), P(x - 1.5, y), 1); }
    if (p2) { const y = -Math.sign(uv(p1)[1]) * e(3, 9), x = p2.poste === 'D' ? e(11, 14) : e(5, 12); passeur(p2, P(x, y), P(x - 1, y), 1); }
  } else {
    const tr = a_('transversale');
    if (p1 && jeu === 'bande') { const x = Math.min(uv(libreA)[0] + e(5, 9), 14.3), y = cote * e(8.5, 10.6); passeur(p1, P(x, y), P(x + 1, y), 1); }   // il la fait glisser le long de la bande
    else if (p1) { const loin = p1.poste === 'D' && !tr, x = loin ? e(11.5, 14.2) : tr ? borne(u + e(-2.5, 2.5), 2, 14) : e(-0.8, 10), y = tr ? borne(sv + sg * e(6, 12), -10.5, 10.5) : loin ? sg * e(0, 7) : sg * e(3, 9.5); passeur(p1, P(x, y), P(x + e(-1.5, 1.5), y + e(-1.5, 1.5)), 1.5); }
    if (p2) { const D = p2.poste === 'D', x = D ? e(11, 14.2) : e(2, 12), y = pile() * e(2, 9.5); passeur(p2, P(x, y), P(x + e(-1, 1), y + e(-1, 1)), 1); }
  }
  if (jeu === 'devie' && p1) {
    // sa lame dans la route du tir, son corps à côté, du bord où il tient son bâton
    const c = Math.atan2(p1.y - S.y, p1.x - S.x) + pile() * e(1.2, 1.7), L = { x: S.x, y: S.y };
    Object.assign(S, { x: L.x - Math.cos(c), y: L.y - Math.sin(c), cap: c, vx: 0, vy: 0 });
  }
  /* LES AUTRES DES DEUX CLUBS ; `foule` : ceux qui restent plantés devant le filet */
  const foule = [], auFilet = ['retour', 'acharne', 'devie'].includes(jeu);
  libres.forEach((s, i) => {
    const D = s.poste === 'D', k = i % 2 ? 1 : -1;
    if (course) poser(s, P(a_('montee') ? borne(su + e(-1.5, 2), 16.2, 40) : su + (D ? e(5, 10) : e(2, 6)), k * e(4, 9)), net, 5);
    else if (!D && a_('melee')) { poser(s, P(e(0.8, 3.4), v + pile() * e(1.2, 2.8)), net, 0.2); foule.push(s); }
    else if (!D && a_('ecran') && !foule.length) { const t = e(0.3, 0.6); poser(s, P(u * t, v * t + pile() * e(0.3, 0.8)), Z, 0.1); foule.push(s); }
    else poser(s, D ? P(e(11.5, 14.2), k * e(3, 7)) : P(e(3, 9), e(-8, 8)), net, 1);
  });
  // `gars[0]` est celui de l'action : le fautif, le déjoué, celui qui perd la rondelle ou sa bataille
  const gars = F.contre.map(id => corps(df, id)), k0 = gars.findIndex(s => s.id === `${df}:${F.fautif}`);
  if (k0 > 0) gars.unshift(...gars.splice(k0, 1));
  const suite = jeu === 'lance' ? [S, ...tous] : tous, c0 = suite[0], hommes = [S, ...tous.slice(0, -1).reverse(), ...libres];
  const entre = (m, k) => { const d = h(net.x - m.x, net.y - m.y) || 1, r = Math.min(k, d * 0.6); return { x: m.x + (net.x - m.x) / d * r, y: m.y + (net.y - m.y) / d * r }; };
  gars.forEach((s, i) => {
    const m = hommes[i];
    if (course) {
      // la course : ceux qui reculent devant lui, et ceux qui reviennent derrière
      const seul = a_('seul'), recule = (uu, vv, vx = 5) => { poser(s, P(uu, vv), net, vx); };
      if (a_('entredeux') && i < 2) recule(e(9, 13), v * 0.5 + (i ? 1 : -1) * e(1.5, 2.3), 2);
      else if (i === 0) recule(seul ? su + e(-0.5, 1.5) : su - e(3, 6), a_('deborde') || a_('aile') ? sv - cote * e(1.2, 2.4) : sv + pile() * e(1.2, 2.8), F.faute || seul ? 3.5 : 5);
      else if (i === 1 && !seul && !a_('depasse')) recule(su - e(5, 8), sg * e(2, 6));
      else recule(su + (seul || a_('depasse') ? e(0.5, 5) : e(-3, 4)), pile() * e(2, 8), 4.5);
      return;
    }
    if (i === 0) {
      if (libreA) { const [lu, lv] = uv(libreA); poser(s, P(lu - e(0.5, 3), lv - cote * e(2, 4)), libreA, F.faute ? 1 : 3); }
      else if (jeu === 'contour') poser(s, P(e(2, 4), sg * e(2, 4)), S, 1);
      else if (a_('baton')) {
        // sa lame dans la route du tir, son corps à côté
        const t = e(0.15, 0.3), L = P(u * t, v * t + e(-0.4, 0.4)), c = Math.atan2(Z.y - L.y, Z.x - L.x) + pile() * e(1.2, 1.7);
        poser(s, { x: L.x - Math.cos(c), y: L.y - Math.sin(c) }, L, 0); s.cap = c;
      }
      else if (a_('feinte') || a_('bleue')) poser(s, entre(S, e(2.5, 4)), S, 1);
      else if (F.faute || a_('demarque') || a_('attend')) poser(s, P(borne(u - e(0, 3), 1.5, 13), v + sg * e(2.8, 5)), p1 || S, 1.5);   // laissé seul : il regarde la rondelle
      else if (jeu === 'retour' || jeu === 'devie' || jeu === 'acharne') poser(s, P(borne(u + e(-0.5, 1), 1, 6), v + pile() * e(1, 1.7)), S, 0.3);
      else poser(s, entre(S, e(1.8, 3.4)), S, 0.5);
      return;
    }
    if (a_('melee') && i < 4) { poser(s, P(e(0.8, 3.4), v + pile() * e(1.1, 2.8)), Z, 0.2); foule.push(s); }
    else if (a_('ecran') && i === 1) { const t = e(0.3, 0.6); poser(s, P(u * t, v * t + pile() * e(0.3, 0.9)), Z, 0.1); foule.push(s); }
    else if (!m) poser(s, P(e(2.5, 6), e(-3, 3)), c0, 0.5);
    else { const q1 = entre(m, e(1.5, 3.5)); if (auFilet || a_('ecran')) q1.y += pile() * e(0.8, 2.2); poser(s, q1, m, 0.5); }
  });
  for (const s of libres) s.lachee = 30;   // la feuille ne les nomme pas : la rondelle ne passe pas par eux
  if (!a_('baton') && (auFilet || a_('melee') || n > TOURNAGE.mains)) for (const s of gars) s.lachee = 30;
  if (a_('jambieres')) S.p = { ...S.p, sniper: 0, adresse: -(VISEE.ouvert - 0.12) / SNIPER.pente / SNIPER.bas };   // il vise au milieu, entre les jambières
  /* LA RONDELLE */
  if (vol) {
    // elle est à eux : le premier de la suite va la chercher du bâton
    const g = gars[0], [cu, cv] = uv(c0); poser(g, P(cu - e(1.8, 3), cv + e(-1.2, 1.2)), c0, 1.5); poser(c0, { x: c0.x, y: c0.y }, g, course ? 3 : 2); Object.assign(R, { x: g.x, y: g.y, porteur: g.id, dernier: { id: g.id, equipe: df, t: 0 } });
  } else if (libreA && !p1) {
    const dir = e(-3, 3), vr = e(0, 1.5);
    Object.assign(R, { x: libreA.x, y: borne(libreA.y, -W / 2 + 0.6, W / 2 - 0.6), vx: Math.cos(dir) * vr, vy: Math.sin(dir) * vr, dernier: { id: gars[0].id, equipe: df, t: 0 } });
  } else { Object.assign(R, { x: c0.x, y: c0.y, porteur: c0.id, dernier: { id: c0.id, equipe: at, t: 0 } }); M.match.touches[at] = [{ id: c0.id, t: 0 }]; }
  for (const g of M.gardiens) { g.y = g.equipe === df ? borne(R.y * 0.1, -0.7, 0.7) : 0; if (F.sorti[g.equipe]) g.retire = true; }
  // LES PUNIS : au cachot, pour que l'IA joue sa boîte ou son avantage
  for (const eq of ['A', 'B']) for (const id of F.punis[eq]) { Object.assign(corps(eq, id), { surGlace: false, boxe: true, x: (eq === 'A' ? -1 : 1) * 3, y: -(W / 2 + 1.2), vx: 0, vy: 0 }); M.match.penalites.push({ id: `${eq}:${id}`, equipe: eq, genre: 'mineure', reste: 99, avantage: 99 }); }
  const dela = k => a_('poignet') || a_('revers') || a_('acharne') || a_('retour') || a_('contour') ? 0 : ['pres', 'devant', 'coupe', 'attire'].some(a_) ? 0.12 * k : a_('frappe') || a_('armer') ? 0.5 + 0.3 * k : 0.6 * k;
  M.scene = {
    preuves: F.preuves, jeu, at, a, libreA, suite: suite.map(s => s.id), S: S.id, aides: tous.slice(0, -1).reverse().map(s => s.id), route, porte, Z, but: net.x, course, vol, faute: F.faute, gars: gars[0].id, k: 0, pas: 0, prises: [], tour: null, fin: null, feint: false,
    foule: foule.map(s => s.id), premier: jeu === 'acharne' || (jeu === 'retour' && !p1), tient: suite.map(() => e(0.2, 0.7)), reagit: e(0.9, 1.5), ecart: e(2.1, 2.7), attend: a_('attend') ? e(1.2, 1.6) : 0,
    uneTemps: a_('reception') || (!course && !!p1 && jeu === 'zone' && !['armer', 'poignet', 'attend', 'revers', 'attire', 'feinte', 'pivote', 'bleue', 'bande'].some(a_) && de() < 0.4),
    charge: dela(de()), debut: F.preuves.some(m => m === 'massive' || m === 'siege'),
  };
  return M;
}

/* LA BLEUE : tant que la rondelle n'est pas dans la zone, un des siens qui ne l'a pas freine avant la ligne. */
function tenirLaBleue(etat, s, e) {
  const { at, a } = etat.scene, R = etat.rondelle;
  return e && s.equipe === at && R.porteur !== s.id && R.x * a < BLEUE + 0.3 && s.x * a + Math.max(0, s.vx * a) * 0.45 > BLEUE - 0.6 ? { ...e, x: -a * 0.9 } : e;
}
/* LES FIGURANTS : l'IA du jeu les place et les fait patiner ; ceux d'en face ne vont pas arracher la rondelle à la suite (le but est déjà écrit). */
function figurant(etat, s) {
  const e = decisionIA(etat, s), C = etat.scene;
  if (!e || s.equipe === C.at) return tenirLaBleue(etat, s, e);
  const k = (C.jeu === 'retour' || C.jeu === 'devie' || C.jeu === 'acharne') && C.k >= C.suite.length - 1 ? 0.45 : 1;
  return { ...e, x: (e.x || 0) * k, y: (e.y || 0) * k, harpon: false, echec: false, leve: false };
}

/*
 * Qui suit son rôle : la suite et `gars[0]` ; les autres, et ceux qui n'ont rien à faire, l'IA du jeu. Un état dégelé avec
 * cette IA rejoue la prise au pas près : tout ce qu'elle lit est dans `etat.scene`.
 */
export function roles(etat, s) {
  const C = etat.scene;
  if (!C || etat.arret || etat.mej) return decisionIA(etat, s);
  // LA FIN ESSAYÉE part au tournant : son dé, le gardien, où et comment il tire
  if (C.fin && !C.fin.partie && etat.tic > C.tour) { C.fin.partie = true; etat.de = generateur(`${etat.graine}|${C.fin.n}`); }
  if (C.fin?.partie && !C.fin.battu) {
    // … et le gardien : battu, sauf avant l'arrêt d'où vient le retour
    const g = etat.gardiens.find(x => x.equipe !== C.at);
    if (g.arrets > 0 || !(C.premier || C.jeu === 'retour')) { C.fin.battu = true; g.p = { ...g.p, reaction: g.p.reaction * C.fin.mou, demi: g.p.demi / C.fin.mou }; }
  }
  const R = etat.rondelle, i = C.suite.indexOf(s.id, C.k), dernier = C.suite.length - 1, fin = C.fin?.partie ? C.fin : { cote: 1, haut: 'milieu', charge: C.charge };
  const parId = id => etat.patineurs.find(p => p.id === id), S = parId(C.S);
  if (i < 0 && s.equipe === C.at) s.lachee = Math.max(s.lachee || 0, 0.5);   // il a fait sa part : elle ne lui revient pas
  const vers = (x, y, k = 1) => { const dx = x - s.x, dy = y - s.y, d = h(dx, dy) || 1, m = Math.min(1, d / 1.2) * k; return dehors({ x: dx / d * m, y: dy / d * m }); };
  const dehors = e => tenirLaBleue(etat, s, e);
  // LE TIR au coin choisi : le bâton en travers, du côté voulu (`viseeAssistee`)
  const viser = cote => { if (!cote) return { x: (C.but - s.x) / 40, y: -s.y / 40 }; const dx = C.but - s.x, d = h(dx, s.y) || 1, t = C.a * cote * 0.92; return { x: s.y / d * t + dx / d * 0.35, y: dx / d * t - s.y / d * 0.35 }; };
  if (s.id === C.gars) {
    if (C.preuves.includes('baton')) return { x: 0, y: 0 };
    const d = h(S.x - s.x, S.y - s.y);
    const lui = parId(C.suite[0]);
    // le coup de bâton la lui sort des mains : elle roule vers celui qui est venu la chercher
    if (C.vol && R.porteur === s.id && etat.t > 0.3 && h(lui.x - s.x, lui.y - s.y) < 2.3) { const d2 = h(lui.x - R.x, lui.y - R.y) || 1; R.porteur = null; s.lachee = 2; R.vx = (lui.x - R.x) / d2 * 3 + lui.vx * 0.5; R.vy = (lui.y - R.y) / d2 * 3 + lui.vy * 0.5; return vers(s.x, s.y); }
    if (R.porteur === s.id) return vers(lui.x, lui.y, 0.35);
    if (C.vol && C.k === 0 && !C.prises.length) return vers(s.x, s.y);
    if (C.preuves.includes('feinte') && R.porteur === S.id && !(s.fige > 0)) return { ...vers(S.x, S.y, 0.5), harpon: d < C.ecart && !(s.harpon > 0) };
    if (C.course) return C.faute || C.preuves.includes('seul') ? vers(S.x - C.a, S.y, 0.8) : figurant(etat, s);
    if (C.faute && R.porteur !== S.id && etat.t < 4) return vers(R.x, R.y, 0.35);
    return figurant(etat, s);
  }
  if (i < 0) return C.foule.includes(s.id) ? vers(C.but - C.a * 1.8, s.y * 0.9, 0.12) : figurant(etat, s);
  if (R.porteur === s.id) {
    if (C.prises.at(-1)?.id !== s.id || C.prises.length - 1 < i) { C.prises.push({ id: s.id, t: etat.t }); C.k = i; }
    const tenu = etat.t - C.prises.at(-1).t;
    if (i < dernier) {
      const w = C.route[s.id] || C.Z, lui = parId(C.suite[i + 1]), tire = i === dernier - 1 && (C.jeu === 'retour' || C.jeu === 'devie');
      if (tenu < C.tient[i] || (C.preuves.includes('vague') && i === dernier - 1 && s.x * C.a < BLEUE + 1.5)) return vers(w.x, w.y, 0.8);
      if (tire) { const l = C.jeu === 'devie' ? lame(S) : { x: C.but, y: fin.cote * 0.35 }, x = l.x - s.x, y = l.y - s.y, n = h(x, y) || 1; return { x: x / n, y: y / n, tir: s.charge < 0.5 * fin.dur * BATON.charge, haut: false }; }
      if (C.libreA && i === dernier - 1) {
        // il la pousse dans l'espace libre : à qui la course
        const d = h(C.libreA.x - R.x, C.libreA.y - R.y) || 1, v = Math.sqrt(2 * RONDELLE.frottement * 9.81 * d) + 1;
        R.porteur = null; s.lachee = 1.5; R.vx = (C.libreA.x - R.x) / d * v; R.vy = (C.libreA.y - R.y) / d * v;
        return vers(w.x, w.y, 0.5);
      }
      const k = h(lui.x - s.x, lui.y - s.y) / 20, x = lui.x + lui.vx * k - s.x, y = lui.y + lui.vy * k - s.y, n = h(x, y) || 1;
      return { x: x / n, y: y / n, passe: !s.tenaitPasse };
    }
    // LE MARQUEUR : son premier tir, sur le gardien, quand il doit sauter sur son propre retour
    if (C.premier && !C.tire) { if (tenu < 0.3) return vers(C.porte.at(-1).x, C.porte.at(-1).y); if (s.charge > 0) C.tire = true; const g = etat.gardiens.find(x => x.equipe !== C.at), x = g.x - s.x, y = g.y - s.y, n = h(x, y) || 1; return { x: x / n, y: y / n, tir: !(s.charge > 0), haut: false }; }
    if (C.preuves.includes('feinte') && !C.feint) {
      const g = parId(C.gars), d = h(g.x - s.x, g.y - s.y);
      if (((g.x - s.x) * C.a > 0 && d < C.ecart) || (C.course && (C.but - s.x) * C.a < 8)) { C.feint = true; return { x: C.a * 0.6, y: (g.y > s.y ? -1 : 1) * 0.8, feinte: true }; }
      if (!C.course && (g.x - s.x) * C.a > 0 && tenu < 2.5) return vers(g.x, g.y);
    }
    while (C.pas < C.porte.length - 1 && h(s.x - C.porte[C.pas].x, s.y - C.porte[C.pas].y) < 1.3) C.pas++;
    const w = C.porte[C.pas], loin = h(s.x - w.x, s.y - w.y), v = h(s.vx, s.vy), arme = Math.max(0.02, fin.charge * BATON.charge), au = C.pas === C.porte.length - 1;
    if (C.jeu === 'contour') { const l = lame(s), du = (C.but - l.x) * C.a, dy = Math.abs(l.y) - FILET.large / 2; if (au && du > 0.02 && du < 0.55 && dy < 0.7) return { ...vers(w.x, 0), tir: !(s.charge > 0) }; return vers(w.x, w.y, C.pas > 1 ? 0.75 : 1); }
    if (s.charge === 0 && tenu < 5 && (!au || loin > 0.7 + v * arme) && !(au && C.passe)) { if (au && loin < 1.4) C.passe = true; return vers(w.x, w.y); }
    if (s.charge === 0 && tenu < C.attend) return vers(w.x, w.y, 0.4);
    return { ...viser(fin.cote), tir: s.charge < arme, haut: fin.haut };
  }
  const porteur = R.porteur && parId(R.porteur);
  if (C.vol && !C.prises.length && i === 0) return { ...vers(R.x, R.y, 0.9), harpon: !!porteur && porteur.equipe !== C.at && h(porteur.x - s.x, porteur.y - s.y) < 2.6 };
  if (i === dernier && (C.jeu === 'retour' || C.jeu === 'devie' || C.jeu === 'acharne') && !porteur && (C.k === dernier - 1 || C.tire)) {
    // au filet : le bâton tenu pour la faire dévier, ou le nez sur le retour
    if (C.jeu === 'devie') {
      // le tir parti, il est redressé d'un rien vers sa palette
      if (R.dernier?.tir && !C.redresse) { C.redresse = true; const l = lame(s), v = h(R.vx, R.vy), d = h(l.x - R.x, l.y - R.y) || 1; R.vx = (l.x - R.x) / d * v; R.vy = (l.y - R.y) / d * v; R.vz = Math.min(R.vz, 1.5); }
      return R.dernier?.equipe === C.at ? { x: 0, y: 0, tir: true } : vers(R.x, R.y);
    }
    return R.dernier?.equipe !== C.at ? vers(R.x + R.vx * 0.15, R.y + R.vy * 0.15) : vers(C.Z.x, C.Z.y, 0.3);
  }
  if (C.libreA && i === dernier) return !porteur && C.k >= dernier - 1 ? vers(R.x + R.vx * 0.3, R.y + R.vy * 0.3) : { x: 0, y: 0 };
  const aLui = R.passeVers === s.id || (!porteur && i === C.k + 1 && C.prises.length && R.dernier?.id === C.suite[C.k]);
  if (aLui) {
    if (i === dernier && C.uneTemps && h(R.x - s.x, R.y - s.y) < 4) return { ...viser(fin.cote), tir: true, haut: fin.haut };
    const e = decisionIA(etat, s) || {};
    return dehors({ x: e.x || 0, y: e.y || 0 });
  }
  if (!porteur && i === 0 && !C.prises.length) return vers(R.x + R.vx * 0.2, R.y + R.vy * 0.2);
  if (i === dernier) { const w = C.course ? { x: C.Z.x, y: s.y } : C.uneTemps || C.k >= dernier - 1 ? C.Z : S; return C.preuves.includes('pivote') || C.preuves.includes('bleue') || C.jeu === 'retour' || C.jeu === 'devie' ? { x: 0, y: 0 } : vers(w.x, w.y, C.course ? 0.8 : 0.3); }
  const w = C.route[s.id] || C.Z;
  return vers(w.x, w.y, C.course ? 0.85 : 0.5);
}

/* Le tournant est-il là ? La rondelle a quitté le dernier passeur (ou il la tient, quand c'est lui qui tire) ; seul, le marqueur l'a. */
function auTournant(etat) {
  const C = etat.scene, R = etat.rondelle, n = C.suite.length;
  if (n > 1 && (C.jeu === 'retour' || C.jeu === 'devie')) return R.porteur === C.suite[n - 2] && C.k === n - 2;
  return n > 1 ? C.k === n - 2 && C.prises.length >= n - 1 && !R.porteur && R.dernier?.id === C.suite[n - 2] : R.porteur === C.S;
}

const COUPE = new Set(['punition', 'butRefuse', 'gel', 'vitre', 'periode', 'fin', 'bagarre', 'horsjeu', 'horsjeuDiffere', 'degagement', 'gants']);
/* Ce que la glace a montré, au départ. */
const vierge = M => ({ touches: [], passes: [], croises: [], libre: 0, feinte: -9, siege: M.patineurs.filter(p => p.surGlace && p.equipe === M.scene.at).every(p => p.x * M.scene.a > BLEUE), entree: null, devant: {}, x0: M.rondelle.x * M.scene.a });

/* UN PAS DE PLUS, LU : qui l'a, qui l'a passée d'où, qui est entré avec elle, qui il a dépassé. */
function lire(M, J) {
  const C = M.scene, R = M.rondelle, a = C.a, S = M.patineurs.find(p => p.id === C.S), x = R.x * a, siens = M.patineurs.filter(p => p.surGlace && p.equipe === C.at), eux = M.patineurs.filter(p => p.surGlace && p.equipe !== C.at);
  if (J.x0 <= BLEUE && x > BLEUE) {
    J.entree = siens.filter(p => p.x * a > BLEUE - 6).length;
    J.vague = R.porteur !== S.id && S.x * a < x - 2;
    if (siens.some(p => p.id !== R.porteur && p.x * a > BLEUE + 0.25)) return 'hors-jeu';
  }
  J.x0 = x; if (x <= BLEUE) J.siege = false;
  if (!R.porteur) J.libre += R.dernier?.passe || R.passeVers ? 0 : TOURNAGE.pas;
  else if (R.porteur[0] !== C.at) { if (!C.vol || C.prises.length) return 'à eux'; J.eux = true; }
  else if (J.tient !== R.porteur || J.lachee) {
    const p = siens.find(q => q.id === R.porteur);
    if (J.touches.at(-1) !== p.id) {
      if (J.depart && J.touches.length) J.passes.push({ dx: p.x - J.depart.x, dy: p.y - J.depart.y, d: h(p.x - J.depart.x, p.y - J.depart.y) });
      J.touches.push(p.id);
      if (J.eux && J.touches.length === 1) J.vol = true;
      if (p === S) { J.pris = { x: S.x * a, y: S.y, u: LIGNE_BUT - S.x * a, t: M.t, cap: S.cap }; }
      if (p !== S) J.libre = 0;
    }
    J.tient = R.porteur; J.lachee = false;
  }
  if (R.porteur) { J.depart = { x: R.x, y: R.y }; } else J.lachee = true;
  if (R.porteur === S.id) {
    if (R.x * a > LIGNE_BUT + 0.3) J.derriere = true;
    for (const g of eux) {
      const dev = (g.x - S.x) * a > 0, y = (g.y - S.y) * a;
      if (J.devant[g.id] && !dev && h(g.x - S.x, g.y - S.y) < 5) J.croises.push({ cote: Math.sign(y) || 1, d: Math.abs(y), dedans: y * S.y * a < 0 });
      J.devant[g.id] = dev;
    }
  }
  return null;
}
/* LE TIR, tel qu'il part. */
function leTir(M, J, x) {
  const C = M.scene, a = C.a, s = M.patineurs.find(p => p.id === x.qui), eux = M.patineurs.filter(p => p.surGlace && p.equipe !== C.at), net = { x: C.but, y: 0 }, d = h(net.x - s.x, s.y) || 1, Gd = M.gardiens.find(g => g.equipe !== C.at);
  const devant = g => { const t = ((g.x - s.x) * (net.x - s.x) + (g.y - s.y) * -s.y) / d; return t > 0.3 && t < d && Math.abs((g.x - s.x) * -s.y - (g.y - s.y) * (net.x - s.x)) / d < 1.6; };
  J.pris ||= { x: s.x * a, y: s.y, u: LIGNE_BUT - s.x * a, t: M.t, cap: s.cap };   // sur réception, il ne l'a jamais tenue
  return { qui: s.id, x: s.x, y: s.y, u: LIGNE_BUT - s.x * a, v: s.y * a, t: M.t, cap: s.cap, vit: h(s.vx, s.vy), revers: !!x.revers, uneTemps: !!x.uneTemps, charge: x.uneTemps ? 1 : x.snap ? 0 : x.charge, ecran: !!x.ecran, g: Gd.y * a,
    entre: eux.some(devant), proche: Math.min(...eux.map(g => h(g.x - s.x, g.y - s.y))), foule: M.patineurs.filter(p => p.surGlace && p !== s && h(p.x - net.x, p.y) < 4).length };
}

/* Roule jusqu'au but, à la coupe ou à `max` s. `J` : ce que la glace a montré. */
function rouler(M, J, max, avant = null) {
  const C = M.scene, S = C.S, bout = M.t + max, Gd = M.gardiens.find(g => g.equipe !== C.at), aussi = C.jeu === 'retour' || C.jeu === 'devie';
  while (M.t < bout) {
    const R = M.rondelle, B = { z: R.z, y: R.y * C.a, g: Gd.y * C.a, vz: R.vz };
    for (const x of avancer(M, {}, TOURNAGE.pas)) {
      if (x.type === 'tir') {
        if (x.qui !== S && !aussi) return 'autre tireur';
        if (x.fond) return 'au fond';
        if (x.qui === S && J.touches.at(-1) !== S) { const s = M.patineurs.find(p => p.id === S); if (J.depart) J.passes.push({ dx: s.x - J.depart.x, dy: s.y - J.depart.y, d: h(s.x - J.depart.x, s.y - J.depart.y) }); J.touches.push(S); }
        J.sien = J.T?.qui === S; J.T = leTir(M, J, x); J.arrete = false;
      } else if (x.type === 'feinte' && x.qui === S) J.feinte = M.t;
      else if (x.type === 'echec' && x.sur === S) J.frappe = true;
      else if (x.type === 'deviation') {
        if (x.qui === S) { J.devie = true; J.T = leTir(M, J, { qui: S, charge: 0 }); if (J.touches.at(-1) !== S) J.touches.push(S); } else if (x.qui[0] === C.at) return 'dévié par un autre'; else if (J.T?.qui === S) J.baton = true; else return 'dévié';
        if (C.jeu !== 'devie' && !C.preuves.includes('baton')) return 'dévié';
      } else if (x.type === 'bloc') return 'bloqué';
      else if (x.type === 'arret') { if ((!aussi && !C.premier) || x.gele || J.arret) return 'arret'; J.arret = true; }
      else if (x.type === 'but') { J.but = { qui: x.qui, aides: x.aides, t: M.t }; J.B = B; return 'but'; }
      else if (COUPE.has(x.type)) return x.type;
    }
    if (M.arret) return 'arrêté';
    const non = lire(M, J);
    if (non) return non;
    if (avant && avant(M)) return 'tournant';
  }
  return 'temps';
}

/* Pourquoi ce but-là n'est pas celui de la feuille ni de sa phrase, ou null. */
function pasLeBon(F, C, J) {
  if (J.but.qui !== C.S) return 'autre marqueur';
  if (J.but.aides.join() !== C.aides.join()) return 'autres passes';
  if (J.touches.filter((x, i, l) => x !== l[i - 1]).join() !== C.suite.join()) return 'pas dans l\'ordre';
  if (!J.T || J.T.qui !== C.S) return 'sans tir';
  const manque = F.preuves.find(m => m && !PREUVES[m]({ J, T: J.T, B: J.B, C }));
  if (manque) return `pas montré : ${manque}`;
  return !['contour', 'retour', 'devie', 'acharne'].includes(C.jeu) && !F.preuves.includes('attire') && h(J.T.x - C.Z.x, J.T.y - C.Z.y) > TOURNAGE.pres ? 'pas de là' : null;
}

/**
 * Tourne le but de la fiche : { debut, but, tir, preuves, prise, rates } (`debut` : l'état figé, à dégeler avec `roles`), ou
 * { rates } si aucune prise n'a montré tout ce que la phrase dit : ce but-là n'a pas de reprise.
 */
export function filmer(F, prises = TOURNAGE.prises) {
  const rates = {}, rate = m => { rates[m] = (rates[m] || 0) + 1; }, a_ = m => F.preuves.includes(m);
  const hauteurs = a_('haut') || a_('lucarne') || a_('barre') ? [true] : a_('milieu') ? ['milieu'] : a_('bas') || a_('jambieres') ? [false] : [true, 'milieu', false];
  for (let n = 1; n <= prises; n++) {
    const M = preparer(F, n), debut = figer(M), J = vierge(M);
    M.ia = roles;
    const r = lire(M, J) || rouler(M, J, TOURNAGE.debut, auTournant);
    if (r !== 'tournant') { rate(`avant : ${r}`); continue; }
    const ici = figer(M), dit = JSON.stringify(J), tour = M.tic, de = generateur(`${F.cle}|fins|${n}`), c = M.scene.a * (Math.sign(F.point[1]) || 1);
    for (let k = 0; k < TOURNAGE.fins; k++) {
      const N = degeler(ici, roles), K = JSON.parse(dit), fin = { n: k, mou: 1 + TOURNAGE.mou * k, cote: a_('petit') || a_('contour') ? c : a_('attire') ? -c : a_('jambieres') ? 0 : k % 2 ? 1 : -1, haut: hauteurs[Math.floor(k / 2) % hauteurs.length], charge: M.scene.charge, dur: 0.4 + de() };
      N.scene.tour = tour; N.scene.fin = { ...fin };
      const q = rouler(N, K, TOURNAGE.fin + (a_('toute') ? 3 : a_('course') ? 1.2 : 0)), non = q === 'but' ? pasLeBon(F, N.scene, K) : q;
      if (non) { rate(non); continue; }
      const D = degeler(debut, roles); D.scene.tour = tour; D.scene.fin = fin;
      D.match.reste = Math.max(0.05, F.reste) + K.but.t;   // l'horloge arrive à l'heure de la feuille quand la rondelle entre
      const pris = figer(D), V = degeler(pris, roles), L = vierge(V);   // … et l'IA, qui la lit, joue encore la même prise
      if ((lire(V, L) || rouler(V, L, 14)) !== 'but' || pasLeBon(F, V.scene, L)) { rate('à l\'heure de la feuille'); continue; }
      return { debut: pris, but: K.but, tir: K.T, preuves: F.preuves, prise: n, fin: k, rates };
    }
  }
  return { rates };
}
