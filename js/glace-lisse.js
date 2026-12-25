/*
 * LE PATINEUR LISSE DE SUR GLACE (JP, 22 déc. 2026 : « Le b est le mieux à date », « je préfère que ça jure et que
 * ça anime clair », « Essaie b » ; d'office depuis le 23 : « Lisse d'office, tout au complet »). Un dessin animé aux contours d'encre, à la place des planches en pixels, quand le réglage
 * « Dessin des joueurs » est à Lisse. Chargé seulement là ; rien que de l'image : il lit ce que le moteur écrit déjà
 * (`foulee`, `charge`, `auSol`, `anim`…) et n'y touche jamais. Les gardiens et l'arbitre ont leurs planches et leur palette à eux.
 *
 * Les planches (data/glace-lisse.bin, écrites par scripts/sprites/lisse/rendu.mjs) ne portent que des numéros de matière, un
 * octet par pixel : un seul fichier pour tous les clubs, teint ici. Tout y est dessiné droitier, en huit vues (seize pour ce qui patine) ; un gaucher est
 * le miroir de la vue d'en face. Le bâton n'y est pas dans la plupart des gestes : on le trace des gants à la lame DU MOTEUR.
 */
import { imageDePlus } from './glace-gestes.js';
import { LUMIERE } from './glace-lumiere.js';
export const MATIERES = ['peau', 'visiere', 'botte', 'event', 'porte', 'acier', 'manche', 'ruban', 'pli', 'chandail', 'bas', 'blanc', 'pantalon', 'casque', 'gant', 'lisere', 'epaule', 'ecusson'];
export const INDICES = { encre: 120, fonce: 121, traine: [122, 123] };
export const VUES16 = ['E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO', 'N', 'NNE', 'NE', 'ENE'];   // ce qui patine en a seize : un virage saute de 22°, plus de 45
export const VUES = ['E', 'SE', 'S', 'SO', 'O', 'NO', 'N', 'NE'];   // dans l'ordre des directions de l'écran (0 = la droite, puis horaire)
const CASE = 320, APPUI = [160, 200], PAR_METRE = 3.9;   // la case d'une planche, les patins dedans, sa taille en m de glace
const ENCRE = '#161222', BATON = { manche: '#e2a551', lame: '#262a42' };
/* Les couleurs qui ne changent pas d'un club à l'autre : ombre, moyen, clair. */
const COMMUNES = {
  peau: ['#c98663', '#f0bd95', '#f8d2ae'], visiere: ['#6f8fae', '#a5c8de', '#e8f6fd'], botte: ['#1b1e33', '#30354f', '#58618a'], event: ['#0e1020', '#15182b', '#15182b'],
  porte: ['#aab3cc', '#e9ecf4', '#ffffff'], acier: ['#8793ad', '#c3ccdd', '#ffffff'], manche: ['#a8662c', '#e2a551', '#f8cd80'], ruban: ['#15172a', '#262a42', '#454c6c'], pli: ['#0e1020', '#171a2e', '#171a2e'],
};
const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const vers = (c, cible, k) => c.map((v, i) => Math.round(v + (cible[i] - v) * k));
const lum = ([r, v, b]) => (0.3 * r + 0.59 * v + 0.11 * b) / 255;
/* Une couleur de club en trois tons : l'ombre tire vers le bleu nuit, le clair vers le blanc ; un blanc s'ombre plus pâle. Un
   chandail presque noir monte : l'encre du contour et les bras s'y perdaient. */
const tons = h => { let c = rvb(h), l = lum(c); if (l < 0.2) { c = vers(c, [122, 134, 170], 0.3 * (1 - l / 0.2) + 0.06); l = lum(c); } return [vers(c, l > 0.75 ? [96, 116, 170] : [16, 12, 44], l > 0.75 ? 0.42 : 0.38), c, vers(c, [255, 255, 255], l < 0.24 ? 0.3 : 0.22)]; };
/*
 * LA TENUE (JP, 22 déc. 2026 : « Fusionne, puis corrige » ; Boston était presque tout jaune). Le club a une couleur et une
 * SECONDE couleur (`club.seconde`, le liseré du bandeau) : elle prend les larges bandes et l'écusson ; pâle, elle
 * prend aussi les épaules ; foncée, la culotte, le casque et les gants, comme sur la glace (Boston, Chicago, Montréal). Une seconde trop proche de la
 * première (Toronto, Detroit) cède au blanc. Blanche ou presque (Detroit,
 * Toronto, Los Angeles), elle reste en bandes : aux épaules, le chandail foncé passait pour le blanc. En blanc, le
 * chandail et ses épaules sont blancs (des épaules de couleur, vues de face et penchées, cachaient tout le blanc : Edmonton en
 * blanc passait pour Vancouver) et les deux couleurs font le reste.
 */
const BLANC = '#f6f5f2', NUIT = '#26304e';
const loin = (a, b) => Math.hypot(...rvb(a).map((v, i) => v - rvb(b)[i])) / 441;   // 0 pareil, 1 noir contre blanc
const CULOTTE_VIVE = new Set(['NYR', 'COL']);   // leur culotte est de la seconde couleur, même plus pâle que le chandail
export function tenueLisse(club) {
  const enBlanc = !!club.club, une = club.club || club.bg, dite = club.seconde || club.epaule, deux = dite && loin(une, dite) > 0.22 ? dite : lum(rvb(une)) > 0.6 ? NUIT : BLANC;
  const sombre = lum(rvb(deux)) < 0.2, culotte = sombre || CULOTTE_VIVE.has(club.code) ? deux : club.pantalon;
  const bande = enBlanc ? une : deux, fond = enBlanc ? club.bg : une;
  const filet = [enBlanc ? deux : BLANC, BLANC].find(c => loin(c, bande) > 0.36 && loin(c, fond) > 0.15) || une;
  return { chandail: fond, bas: fond, blanc: bande, lisere: filet, epaule: !enBlanc && !sombre && loin(deux, BLANC) > 0.36 ? bande : fond, ecusson: bande, pantalon: culotte, casque: sombre ? deux : une, gant: sombre || CULOTTE_VIVE.has(club.code) ? deux : club.pantalon };
}
/* La palette d'un club : quatre octets par numéro. `club` : { bg, epaule, casque, pantalon, seconde, club, code }, en hexadécimal. */
export const paletteLisse = club => paletteDe(tenueLisse(club));
/* Le gardien (scripts/sprites/lisse/officiels.mjs) : les jambières, le masque et les gants blancs, bordés des couleurs du club. */
const CUIR = '#f3efe4', GRILLE = '#39415c';
export function paletteDuGardien(club) {
  const t = tenueLisse(club), vif = [t.blanc, t.chandail, t.pantalon].find(c => loin(c, CUIR) > 0.3) || NUIT;
  return paletteDe({ ...t, bas: CUIR, casque: CUIR, gant: CUIR, event: vif, visiere: GRILLE, blanc: vif });
}
/* L'arbitre : le blanc et le noir, le brassard orange, les mains nues. */
const RAYE = { chandail: '#f4f3ef', blanc: '#1d1f2b', epaule: '#1d1f2b', lisere: '#ee7a1d', pantalon: '#20222e', bas: '#20222e', casque: '#20222e', ecusson: '#1d1f2b', gant: '#f0bd95' };
export const PALETTE_ARBITRE = paletteDe(RAYE);
const PALETTE_JUGE = paletteDe({ ...RAYE, lisere: '#f4f3ef' });   // le juge de lignes : pas de brassard orange
function paletteDe(eq) {
  const p = new Uint8ClampedArray(128 * 4), met = (i, c, a = 255) => p.set([...c, a], i * 4);
  MATIERES.forEach((m, i) => {
    const t = eq[m] ? tons(eq[m]) : COMMUNES[m].map(rvb);
    t.forEach((c, k) => { met(1 + i * 3 + k, c); met(1 + (i + MATIERES.length) * 3 + k, vers(c, [24, 24, 56], 0.44)); });   // la jambe du fond, enfoncée
  });
  if (!eq.event) tons(eq.casque).forEach((c, k) => met(1 + MATIERES.indexOf('event') * 3 + k, vers(c, [16, 12, 44], 0.45)));   // les évents : l'ombre du casque (noirs sur un casque jaune, on lisait des yeux)
  met(INDICES.encre, rvb(ENCRE)); met(INDICES.fonce, vers(rvb(eq.chandail), [16, 12, 44], 0.62));
  met(INDICES.traine[0], [150, 182, 220], 130); met(INDICES.traine[1], [200, 220, 244], 190);
  return p;
}

/* Le fichier des planches : { nom-vue : [plages, x, y, largeur, hauteur, gants…] }, puis les valeurs de toutes les plages, puis leurs
   longueurs. Une image reste en plages, cinq fois plus petite en mémoire : elle ne se déplie qu'en la teignant. */
export async function lirePlanches(reponse) {
  const o = new Uint8Array(await new Response(reponse.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = new DataView(o.buffer).getUint32(0, true), images = new Map();
  let ou = 4 + n;
  const dites = Object.entries(JSON.parse(new TextDecoder().decode(o.subarray(4, ou)))), loin = dites.reduce((a, [, t]) => a + t[0], 0);
  for (const [nom, [q, x, y, w, h, ...g]] of dites) {
    images.set(nom, { x, y, w, h, gants: g.length ? [[g[0], g[1]], [g[2], g[3]]] : null, v: o.subarray(ou, ou + q), n: o.subarray(ou + loin, ou + loin + q) });
    ou += q;
  }
  return images;
}

/* ---------- quelle image ---------- */
export const TEMPS = {   // ms, chaque image ; la première commence à l'instant où la rondelle part
  frappe: [45, 30, 35, 45, 70, 55], poignet: [40, 40, 45, 65, 60], passe: [45, 45, 60, 45], tombe: [45, 45, 45, 45], contact: [90, 80], encaisse: [70, 80],
  freine: [50, 60, 170], pique: [50, 50, 90], tenue: 85,   // `tenue` : une image de la courbe à demi couché, à l'entrée et à la sortie, ms
};
const CHARGE = [0.06, 0.16, 0.28, 0.42, 0.57, 0.74];   // la part de la charge où l'élan change d'image
const dansLeTemps = (T, t) => { let k = 0; while (k < T.length && t >= T[k]) t -= T[k++]; return k; };
const tour = x => ((x % 1) + 1) % 1;
const PHASE = 0.56;   // la foulée des planches part à la glisse de la droite ; celle du moteur, à la poussée de la gauche
const POSE_PASSIVE = 0.38;   // là, dans chaque demi-tour, les deux lames sont sur la glace : la foulée peut s'y arrêter
const CADENCE = 1.3;   // les tours par seconde de la foulée qui se finit, quand il ne pousse plus
const TOURS = { foulee: 24, depart: 8, virageD: 12, virageG: 12, miD: 8, miG: 8, recule: 16, revers: 12, porte: 12 };   // les images d'un tour de foulée
const DEPART = [2.6, 3.4];   // m/s : les petits pas du départ sous le premier, la foulée au-dessus du second
const LENT = { repos: 380, glisse: 260 };   // ms, chaque appui au repos et sur l'erre
const memoire = new WeakMap();   // ce que le dessin retient d'un patineur : la phase montrée, sa direction (le moteur n'en sait rien)
const memo = s => { let m = memoire.get(s); if (!m) memoire.set(s, m = { u: null, t: 0 }); return m; };
/*
 * LE SENS DU VIRAGE MONTRÉ ('D', 'G', '' tout droit). Le moteur hésite au bord d'un virage, d'une image à l'autre : le dessin
 * attend `TENUE` ms avant de se coucher, un peu plus avant de se redresser, et repasse debout entre deux virages contraires.
 */
const TENUE = { couche: 70, redresse: 130, frein: 100 };
function sensMontre(m, veut, now) {
  if (m.sens === undefined || now - m.vu > 250) { m.sens = m.veut = veut; m.depuis = now; }
  m.vu = now;
  if (veut !== m.veut) { m.veut = veut; m.depuis = now; }
  if (m.sens && veut && veut !== m.sens && now - m.depuis >= TENUE.couche) { m.sens = ''; m.depuis = now; }
  if (veut !== m.sens && now - m.depuis >= (veut ? TENUE.couche : TENUE.redresse)) m.sens = veut;
  return m.sens;
}
/* Le numéro d'un patineur, brouillé : deux joueurs ne respirent pas ensemble et ne fêtent pas pareil. */
const brouille = s => { let h = 7; for (const c of String(s.id)) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
/*
 * L'image d'un patineur : { nom, main }. `pose` est celle du dessin en pixels (`poseDe`), qui dit le geste ; les temps fins
 * se lisent de `s`. Un geste qu'on ne connaît pas prend le repos : jamais un trou.
 */
export function imageLisse(s, pose, now, pleineCharge, lat = s.lat ?? 0, porte = false) {
  const m = memo(s), a = s.anim || {}, main = (s.p && s.p.main) || s.cote || -1, v = Math.hypot(s.vx, s.vy);
  const geste = pose.replace(/\d+$/, ''), temps = Number(pose.replace(/\D/g, '')) || 0;
  const foulee = s.foulee ?? (temps - 0.5) / 8, depuis = t0 => (t0 ? now - t0 : (temps - 1) * 100);   // une reprise gardée sans ces temps : ceux de la pose
  const envers = lat * main < -0.1, devant = porte && lat * main < 0.12, coule = v > 1 && s.vx * Math.cos(s.cap) + s.vy * Math.sin(s.cap) < -0.3 * v;
  if (m.geste !== geste || now < m.gesteA) { m.geste = geste; m.gesteA = now; }
  const age = now - m.gesteA, lent = n => Math.floor(now / LENT[n] + brouille(s) * 0.37) % 4;
  /* Une image de la foulée ou de la courbe, à la phase `u` ; `net` : l'image déjà atteinte, jamais la prochaine. Entre les deux, à demi couché. */
  const phase = (g, u, net) => g + Math.floor(u * TOURS[g] + (net ? 1e-6 : 0.5)) % TOURS[g];
  const enCourse = (sens, u, net) => {
    if (sens !== m.sensVu) { if (m.sensVu !== undefined && now - m.couA < 250) { m.mi = sens || m.sensVu; m.miA = now; } m.sensVu = sens; }
    m.couA = now;
    if (m.mi && now - m.miA < TEMPS.tenue && now >= m.miA) return phase('mi' + cote(m.mi, main), u, net);
    m.mi = '';
    if (sens) return phase('virage' + cote(sens, main), u, net);
    if (envers) return phase('revers', u, net);
    if (devant) return phase('porte', u, net);
    if (geste === 'patin') m.depart = v < DEPART[m.depart ? 1 : 0];
    return phase(m.depart ? 'depart' : 'foulee', u, net);
  };
  const plus = imageDePlus(pose, false, main < 0);
  const nom = plus || (() => {
    if (!(s.auSol > 0) && a.encaisse && now - a.encaisse < 220 && now >= a.encaisse && !(a.tir >= a.encaisse) && !(a.contact > a.encaisse)) return 'encaisse' + dansLeTemps(TEMPS.encaisse, now - a.encaisse);   // frappé, resté debout ; s'il tire quand même, c'est le tir qu'on voit
    // la rondelle qui part l'emporte sur un contact donné juste avant (23 déc. 2026 : un tir 100 ms après sa mise en échec se dessinait de l'épaule)
    if (!(s.auSol > 0) && a.contact && now - a.contact < 250 && now >= a.contact && !(a.tir && now - a.tir < 40 && now >= a.tir)) return 'epaule' + (2 + dansLeTemps(TEMPS.contact, now - a.contact));   // le coup se lit au vrai contact, tenu
    if (geste === 'freinage' && m.u !== null && a.frein && now - a.frein < 60) return enCourse(m.sens, m.u, true);   // un coup de frein d'une image ou deux ne fait pas sauter la foulée, ni la courbe
    if (geste !== 'freinage' && m.freinDe) {   // montré, l'arrêt se tient `TENUE.frein` ms : une image ou deux ne faisaient qu'un tressaut
      if (now - m.freinDe < TENUE.frein && now >= m.freinDe && /^(patin|virage|glisse)/.test(geste)) return m.frein;
      m.freinDe = 0;
    }
    const enCourbe = geste.startsWith('virage'), coulee = geste === 'glisse' || (geste === 'repos' && v > 0.5), sens = enCourbe || geste === 'patin' || coulee ? sensMontre(m, enCourbe ? geste[6] : '', now) : '';
    if (sens && !coule && (coulee || (enCourbe && !temps))) {   // il tourne sans pousser : la jambe finit son geste, puis la courbe tenue
      const u = m.u ?? 0.25, but = Math.ceil((u - 0.25) * 2 - 1e-6) / 2 + 0.25;
      m.u = tour(Math.min(but, u + Math.min(0.1, Math.max(0, now - m.t) / 1000) * CADENCE)); m.t = now;
      return enCourse(sens, m.u, true);
    }
    if (geste === 'patin' || enCourbe) {
      const u = m.u = tour(foulee + PHASE);
      m.t = now;
      return coule ? phase('recule', u) : enCourse(sens, u);
    }
    const u = m.u; m.u = null;
    if (geste === 'glisse' || geste === 'repos') {
      if (u !== null && v > 0.5) {   // la jambe qui poussait revient sous lui avant qu'il glisse
        const suite = u + Math.min(0.1, Math.max(0, now - m.t) / 1000) * CADENCE, but = Math.ceil((u - POSE_PASSIVE) * 2) / 2 + POSE_PASSIVE;
        if (suite < but) { m.u = tour(suite); m.t = now; return coule ? phase('recule', m.u, true) : enCourse('', m.u, true); }
      }
      if (porte && !coule) return 'manie' + Math.max(0, Math.min(4, Math.round((lat * main + 0.5) * 4)));   // le maniement : les épaules et les mains suivent la rondelle
      return coule ? 'recule4' : envers ? 'glisseR0' : geste === 'glisse' || v > 0.5 ? 'glisse' + lent('glisse') : 'repos' + lent('repos');
    }
    if (geste === 'tir' || geste === 'frappe') { const g = geste === 'tir' ? 'poignet' : 'frappe'; return g + dansLeTemps(TEMPS[g], depuis(a.tir)); }
    if (geste === 'charge') return 'charge' + CHARGE.filter(k => s.charge / pleineCharge >= k).length;
    if (geste === 'passe') return 'passe' + dansLeTemps(TEMPS.passe, depuis(a.passe));
    if (geste === 'recoit') { if (temps === 2) { const t = a.recu ? now - a.recu : 0; return 'recoit' + (t < 45 ? 2 : t < 105 ? 3 : 4); } return 'recoit' + (age < 90 ? 0 : 1); }
    if (geste === 'epaule') return 'epaule' + (temps === 1 ? (age < 45 ? 0 : 1) : temps === 2 ? 2 : 4);
    if (geste === 'echec') return 'epaule2';
    if (geste === 'freinage') {
      if (!m.freinDe) { m.freinDe = m.freinA = now; m.freinG = !m.freinG; }   // une fois les hanches à gauche, une fois à droite
      const k = temps === 1 ? dansLeTemps(TEMPS.freine.slice(0, 1), now - m.freinA) : temps === 2 ? 2 + (now - m.freinA > TEMPS.freine[2] ? 1 : 0) : 4 + (now - (m.sortA ||= now) > 90 ? 1 : 0);
      if (temps !== 3) m.sortA = 0;
      return m.frein = (m.freinG ? 'freinG' : 'freine') + k;
    }
    if (geste === 'tombe' || geste === 'chute' || geste === 'releve') {
      if (s.couche > 0) return 'couche0';
      const t = a.tombe ? now - a.tombe : 1000, k = dansLeTemps(TEMPS.tombe, t);
      return k < 4 ? 'tombe' + k : t < 260 ? 'tombe4' : s.auSol < 0.1 ? 'releve3' : s.auSol < 0.22 ? 'releve2' : s.auSol < 0.32 ? 'releve1' : s.auSol < 0.48 ? 'releve0' : 'couche' + Math.floor(t / 420) % 2;
    }
    if (geste === 'leve') return 'releve4';
    if (geste === 'harpon') return 'harpon' + (s.harpon > 0.21 ? 0 : s.harpon > 0.1 ? 1 : s.harpon > 0.05 ? 2 : 3);
    if (geste === 'pique') return 'pique' + dansLeTemps(TEMPS.pique, age);   // le harpon à une main : le dessin est prêt, le geste viendra du moteur
    if (geste === 'protege') return 'protege' + ((envers ? 2 : 0) + Math.floor(now / 240 + brouille(s) * 0.37) % 2);
    if (geste === 'fete') { if (m.feteA !== m.gesteA) { m.feteA = m.gesteA; m.fete = ['fete', 'fetePoing', 'feteGenou', 'feteSaut', 'feteGlissade'][(brouille(s) + Math.floor(now / 1000)) % 5]; } return m.fete + [0, 1, 2, 3, 3, 2, 1, 0][Math.floor(age / 70) % 8]; }
    return 'repos0';
  })();
  return { nom, main };
}
/*
 * L'image du gardien, d'après la pose de l'écran (`poseDuGardien`) ; `versSaDroite` : sa vitesse de côté, m/s. Les petits pas
 * suivent le chemin fait, un temps tous les `PAS_GARDIEN` m.
 */
const PAS_GARDIEN = 0.16;
export function imageDuGardien(Gd, pose, now, versSaDroite) {
  const m = memo(Gd), geste = pose.replace(/\d+$/, ''), temps = Number(pose.replace(/\D/g, '')) || 1, dt = Math.min(100, Math.max(0, now - m.t));
  m.t = now;
  if (m.pose !== pose || now < m.poseA) { m.pose = pose; m.poseA = now; }
  const age = now - m.poseA, souffle = Math.floor(now / 340 + (Gd.equipe === 'B' ? 1.6 : 0)) % 4;
  if (geste === 'gglisse') { m.pas = ((m.pas || 0) + Math.abs(versSaDroite) * dt / 1000 / PAS_GARDIEN) % 4; return (versSaDroite > 0 ? 'gPasD' : 'gPasG') + Math.floor(m.pas); }
  if (geste === 'papillon') return 'gPapillon' + (temps === 1 ? (age < 45 ? 0 : 1) : temps === 3 ? (age < 60 ? 1 : 0) : 2 + souffle);
  if (geste === 'mitaine' || geste === 'bloqueur') return (geste === 'mitaine' ? 'gMitaine' : 'gBouclier') + (temps === 1 ? (age < 35 ? 0 : 1) : temps);
  return imageDePlus(pose, true) || 'gGarde' + souffle;
}
/* L'image de l'arbitre : il file, il attend, il lève le bras (`signal` 7) ou montre le côté (8) ; `age` : ms depuis le signal. */
export function imageDeLArbitre(a, now, signal, age) {
  if (signal) return (signal === 8 ? 'aPointe' : 'aLeve') + (age < 70 ? 0 : 1 + Math.floor(age / 260) % 2);
  return a.vitesse > 0.8 ? 'aFile' + Math.floor(now / (a.vitesse > 4 ? 55 : 80)) % 12 : 'aDebout' + Math.floor(now / 420) % 4;
}
const cote = (sens, main) => (main > 0 ? sens : sens === 'D' ? 'G' : 'D');   // le miroir d'un gaucher retourne aussi son virage

/* ---------- le dessin ---------- */
const OFFICIEL = new Set(['arbitre', 'juge']);
let planches = null;   // le fichier déplié (sa promesse), gardé d'un match à l'autre
/* Le fichier, demandé dès l'accueil : arrivé pendant le match, ses images se fabriquaient en plein jeu. Manqué, on le redemandera. */
export function chargerLesPlanches() {
  planches ||= fetch('data/glace-lisse.bin').then(r => { if (!r.ok) throw new Error('planches'); return lirePlanches(r); }).catch(e => { planches = null; throw e; });
  return planches;
}
/* Le peintre : les planches d'un match, teintes à la demande et gardées à la taille de l'écran. `pleineCharge` : `BATON.charge`, s. */
export async function ouvrirLeDessin(pleineCharge) {
  return peintreLisse(await chargerLesPlanches(), pleineCharge);
}
// Octets d'images teintes gardées, au plus. Les joueurs 25 % plus gros (`GROSSEUR`) pèsent 1,56 fois plus : à 64 Mo, la préparation
// s'arrêtait à la moitié et un match jetait des images pour les refaire (1 238 en une minute). Tout préparer en demande 100.
// Le 24 déc. 2026, les gardiens, l'arbitre et le maniement en ajoutent 30 : 144 Mo préparés au plus (`PREPARE`), 160 en tout.
const MEMOIRE = 160e6, PREPARE = 0.9;
const DAVANCE = [/^g(Garde|Pas|Papillon|Mitaine|Bouclier|Releve|Glisse|Poteau)/, /^a(File|Debout)/, /^foulee/, /^porte/, /^manie/, /^glisse/, /^repos/, /^passe/, /^recoit/, /^virage/, /^frein/, /^depart/, /^mi/];   // ce qui se prépare d'avance, le plus vu d'abord
function peintreLisse(images, pleineCharge) {
  let palettes = {}, teintes = new Map(), pese = 0, taille = 0, file = [], attente = 0;
  const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  let somme = new Float32Array(0);
  /*
   * Une image teinte, à sa taille : chaque plage verse sa couleur dans les points qu'elle couvre, au prorata. Pas de brouillon à
   * pleine taille réduit par le navigateur : sur un téléphone lent, chaque image neuve coûtait cinq fois plus.
   */
  function couche(im, P, n, devant) {
    const W = im.w, bon = v => v && !(devant && v < 128);
    let x0 = W, x1 = -1, y0 = im.h, y1 = -1;   // le cadre de ce qu'on peint : les gants devant le bâton n'en sont qu'un coin
    for (let r = 0, k = 0; r < im.v.length; r++) {
      const fin = k + im.n[r];
      if (bon(im.v[r])) {
        const y = (k / W) | 0, yf = ((fin - 1) / W) | 0, x = yf > y ? 0 : k % W, xf = yf > y ? W - 1 : (fin - 1) % W;
        if (x < x0) x0 = x; if (xf > x1) x1 = xf; if (y < y0) y0 = y; if (yf > y1) y1 = yf;
      }
      k = fin;
    }
    if (x1 < 0) return null;
    const f = n / CASE, w = Math.ceil((x1 - x0 + 3) * f), h = Math.ceil((y1 - y0 + 3) * f), q = w * h * 4;
    if (somme.length < q) somme = new Float32Array(q); else somme.fill(0, 0, q);
    const A = somme;
    for (let r = 0, k = 0; r < im.v.length; r++) {
      const fin = k + im.n[r];
      if (bon(im.v[r])) {
        const p = (im.v[r] & 127) * 4, a = P[p + 3] / 255, R = P[p] * a, V = P[p + 1] * a, B = P[p + 2] * a;
        for (let d = k; d < fin;) {   // une plage peut passer à la ligne
          const y = (d / W) | 0, bout = Math.min(fin, (y + 1) * W), g = (d - y * W - x0 + 1) * f, e = (bout - y * W - x0 + 1) * f, haut = (y - y0 + 1) * f, bas = haut + f;
          for (let j = haut | 0; j < bas && j < h; j++) {
            const py = Math.min(bas, j + 1) - Math.max(haut, j);
            for (let i = g | 0, o = (j * w + i) * 4; i < e && i < w; i++, o += 4) {
              const s = py * ((e < i + 1 ? e : i + 1) - (g > i ? g : i));
              A[o] += R * s; A[o + 1] += V * s; A[o + 2] += B * s; A[o + 3] += a * s;
            }
          }
          d = bout;
        }
      }
      k = fin;
    }
    const d = new ImageData(w, h), D = d.data;
    for (let o = 0; o < q; o += 4) { const a = A[o + 3]; if (a > 0.002) { D[o] = A[o] / a; D[o + 1] = A[o + 1] / a; D[o + 2] = A[o + 2] / a; D[o + 3] = a * 255; } }
    const c = toile(w, h); c.getContext('2d').putImageData(d, 0, 0);
    return { c, x: im.x + x0 - 1, y: im.y + y0 - 1 };
  }
  function teinte(eq, nom) {
    const cle = eq + nom; let t = teintes.get(cle);
    if (!t) {
      const im = images.get(nom), poids = c => (c ? c.c.width * c.c.height * 4 : 0);
      t = { corps: couche(im, palettes[eq], taille, false), devant: im.gants && couche(im, palettes[eq], taille, true) };
      pese += t.poids = poids(t.corps) + poids(t.devant);
      for (const [vieux, x] of teintes) { if (pese <= MEMOIRE) break; pese -= x.poids; teintes.delete(vieux); }   // la plus vieille montrée part la première
    } else teintes.delete(cle);
    teintes.set(cle, t);
    return t;
  }
  /* D'avance, dans les temps morts, les deux clubs ensemble : l'un après l'autre, le second restait sans images quand la place manquait. */
  const unDePlus = () => { const [eq, nom] = file.pop(); if (!teintes.has(eq + nom)) teinte(eq, nom); };
  function chauffer(reste) {
    attente = 0;
    while (file.length && pese < MEMOIRE * PREPARE && reste.timeRemaining() > 3) unDePlus();
    if (pese >= MEMOIRE * PREPARE) file = [];
    if (file.length) attente = requestIdleCallback(chauffer);
  }
  function preparer(n) {
    n = Math.min(n, CASE);   // jamais plus fin que les planches
    if (Math.abs(n / taille - 1) < 0.08) return;   // la caméra bouge d'un rien : la même image, à peine étirée
    taille = n; teintes = new Map(); pese = 0;
    if (typeof requestIdleCallback !== 'function') return;
    file = DAVANCE.flatMap(g => [...images.keys()].filter(k => g.test(k))).flatMap(k => Object.keys(palettes).filter(eq => (/^g[A-Z]/.test(k) ? eq[0] === 'g' : /^a[A-Z]/.test(k) ? OFFICIEL.has(eq) : eq[0] !== 'g' && !OFFICIEL.has(eq))).map(eq => [eq, k])).reverse();   // `chauffer` prend par la fin
    if (!attente) attente = requestIdleCallback(chauffer);
  }
  return {
    habiller(couleurs) { palettes = { arbitre: PALETTE_ARBITRE, juge: PALETTE_JUGE, ...Object.fromEntries(Object.entries(couleurs).flatMap(([eq, c]) => [[eq, paletteLisse(c)], ['g' + eq, paletteDuGardien(c)]])) }; taille = 0; },
    /*
     * Un patineur. `o` : { k (px CSS par m), dpr, angle (son cap à l'écran), ecran (x, y → px), lame, cuit : la taille où l'image se cuit, si ce n'est pas `k` (à chaque joueur la sienne, en perspective, tout se recuirait) }. `s.lisse` : l'image
     * gardée par la reprise ; elle revoit ce qu'on a vu.
     */
    image: (s, pose, now, lat, porte) => imageLisse(s, pose, now, pleineCharge, lat, porte),
    gardien(Gd, ...o) { return memo(Gd).nom = imageDuGardien(Gd, ...o); },
    vuDuGardien: Gd => memo(Gd).nom,   // l'image qu'on vient de montrer, gardée par la reprise
    arbitre: imageDeLArbitre,
    /* `n` images de plus, sans attendre un temps mort (un appareil lent n'en a pas) : 20 par tour derrière le rideau, les 4 200 du match en quatre
       secondes ; quelques-unes à chaque arrêt. */
    avancer(n) { while (n-- > 0 && file.length && pese < MEMOIRE * PREPARE) unDePlus(); },
    /*
     * Le gardien ou l'arbitre : une image entière, sans bâton à tracer. `eq` : sa palette ; `o` : { k, dpr, angle, p (ses patins à
     * l'écran), miroir }. Huit vues ; un cap au bord de deux vues ne clignote pas.
     */
    officiel(cx, qui, eq, nom, o) {
      preparer(Math.round(PAR_METRE * (o.cuit || o.k) * o.dpr));
      const m = memo(qui);
      let dir = tour(o.angle / (2 * Math.PI)) * 8;
      if (m.dir !== undefined && Math.abs(((dir - m.dir + 12) % 8) - 4) < 0.62) dir = m.dir;
      m.dir = dir = Math.round(dir) % 8;
      const { corps: { c, x, y } } = teinte(eq, nom + '-' + VUES[o.miroir ? (12 - dir) % 8 : dir]), f = PAR_METRE * o.k / CASE, g = PAR_METRE * o.k / taille;
      cx.save();
      cx.fillStyle = 'rgba(8,20,48,.22)'; cx.beginPath(); cx.ellipse(o.p.x, o.p.y, (OFFICIEL.has(eq) ? 40 : 64) * f, (OFFICIEL.has(eq) ? 12 : 18) * f, 0, 0, 2 * Math.PI); cx.fill();
      cx.imageSmoothingEnabled = true; cx.translate(o.p.x, o.p.y); if (o.miroir) cx.scale(-1, 1);
      cx.drawImage(c, (x - APPUI[0]) * f, (y - APPUI[1]) * f, c.width * g, c.height * g);
      cx.restore();
    },
    dessiner(cx, s, pose, now, o) {
      const image = s.lisse || imageLisse(s, pose, now, pleineCharge, o.lat, o.porte);
      preparer(Math.round(PAR_METRE * (o.cuit || o.k) * o.dpr));
      const m = memo(s);
      const n = images.has(image.nom + '-ESE') ? 16 : 8, vues = n === 16 ? VUES16 : VUES, garde = 'dir' + n;
      let dir = tour(o.angle / (2 * Math.PI)) * n;
      if (m[garde] !== undefined && Math.abs(((dir - m[garde] + n * 1.5) % n) - n / 2) < 0.6) dir = m[garde];   // un cap au bord de deux vues ne clignote pas
      if (m.dir8 !== undefined && m.bas && /^(tombe|couche|releve)/.test(image.nom)) dir = m.dir8;   // par terre, il garde la vue de sa chute : elle sautait d'un côté à l'autre
      m.bas = /^(tombe|couche|releve)/.test(image.nom);
      dir = m[garde] = Math.round(dir) % n;
      const miroir = image.main < 0, vue = vues[miroir ? (n * 1.5 - dir) % n : dir];
      const nom = image.nom + '-' + vue, im = images.get(nom), t = teinte(s.equipe, nom), p = o.ecran(s.x, s.y);
      // `o.sx`, `o.sy` : la carrure et la hauteur du joueur (js/sur-glace.js `GABARIT`), étirées au dessin autour des patins : rien ne se recuit
      const sx = o.sx || 1, sy = o.sy || 1;
      const f = PAR_METRE * o.k / CASE, sens = miroir ? -1 : 1, X = x => p.x + sens * (x - APPUI[0]) * f * sx, Y = y => p.y + (y - APPUI[1]) * f * sy;
      const couche = /^(couche|tombe4)/.test(image.nom);
      cx.save();
      cx.fillStyle = 'rgba(8,20,48,.22)';
      cx.beginPath(); cx.ellipse(p.x, p.y, (couche ? 62 : 44) * f * sx, (couche ? 26 : 13) * f, 0, 0, 2 * Math.PI); cx.fill();
      cx.imageSmoothingEnabled = true;
      if (o.reflet && !couche) {   // son reflet dans la glace, sous ses patins (js/glace-lumiere.js)
        const { c, x, y } = t.corps, g = PAR_METRE * o.k / taille;
        cx.save(); cx.globalAlpha = LUMIERE.reflet; cx.translate(p.x, p.y); cx.scale(sens * sx, -sy * LUMIERE.refletHaut); cx.drawImage(c, (x - APPUI[0]) * f, (y - APPUI[1]) * f, c.width * g, c.height * g); cx.restore();
      }
      const poser = ({ c, x, y }) => { cx.save(); cx.translate(p.x, p.y); cx.scale(sens * sx, sy); cx.drawImage(c, (x - APPUI[0]) * f, (y - APPUI[1]) * f, c.width * PAR_METRE * o.k / taille, c.height * PAR_METRE * o.k / taille); cx.restore(); };
      poser(t.corps);
      if (im.gants) {
        // LE BÂTON : du gant du haut à celui du bas, puis jusqu'au talon ; la lame autour du point où le moteur tient la rondelle
        const [haut, bas] = im.gants.map(([x, y]) => ({ x: X(x), y: Y(y) }));
        const a = Math.atan2(o.lame.y - s.y, o.lame.x - s.x) - image.main * 0.5, dx = Math.cos(a), dy = Math.sin(a);
        const talon = o.ecran(o.lame.x - dx * 0.14, o.lame.y - dy * 0.14), bout = o.ecran(o.lame.x + dx * 0.14, o.lame.y + dy * 0.14);
        const trait = (l, c, ...pts) => { cx.strokeStyle = c; cx.lineWidth = l * f; cx.beginPath(); pts.forEach((q, i) => (i ? cx.lineTo(q.x, q.y) : cx.moveTo(q.x, q.y))); cx.stroke(); };
        cx.lineCap = cx.lineJoin = 'round';
        trait(9, ENCRE, haut, bas, talon); trait(11, ENCRE, talon, bout);
        trait(4, BATON.manche, haut, bas, talon); trait(6, BATON.lame, talon, bout);
        if (t.devant) poser(t.devant);
      }
      cx.restore();
    },
    /* Le choc : des traits d'encre autour des deux corps, dessinés AVANT eux ; en pixels, l'éclat cachait le contact. `t` : 0 à 1. */
    choc(cx, p, t, k, accent) {
      cx.save(); cx.lineCap = 'round'; cx.globalAlpha = Math.min(1, 2 * (1 - t));
      for (const [l, c] of [[0.17, ENCRE], [0.09, accent]]) {
        cx.strokeStyle = c; cx.lineWidth = l * k * (1 - 0.6 * t);
        cx.beginPath();
        for (let i = 0; i < 9; i++) {
          const a = i * 2 * Math.PI / 9 + 0.2, long = i % 2 ? 0.3 : 0.55, r = (1.05 + 0.45 * t) * k, R = r + long * k * (1 - t);
          cx.moveTo(p.x + Math.cos(a) * r, p.y - 0.5 * k + Math.sin(a) * r * 0.85); cx.lineTo(p.x + Math.cos(a) * R, p.y - 0.5 * k + Math.sin(a) * R * 0.85);
        }
        cx.stroke();
      }
      cx.restore();
    },
    /* Un joueur assis au banc : le haut du corps, tourné vers la glace ; `p` : le bas du buste à l'écran. */
    buste(cx, eq, versLaGauche, p, k, dpr) {
      preparer(Math.round(PAR_METRE * k * dpr));
      const nom = 'repos0-' + (versLaGauche ? 'O' : 'E'), im = images.get(nom), { c } = teinte(eq, nom).corps, f = PAR_METRE * k / CASE, haut = 0.56, g = PAR_METRE * k / taille;
      cx.save(); cx.imageSmoothingEnabled = true;
      cx.drawImage(c, 0, 0, c.width, c.height * haut, p.x - im.w * f / 2, p.y - c.height * haut * g, c.width * g, c.height * haut * g);
      cx.restore();
    },
  };
}
