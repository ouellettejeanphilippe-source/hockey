/*
 * LE PATINEUR LISSE DE SUR GLACE (JP, 22 déc. 2026 : « Le b est le mieux à date », « je préfère que ça jure et que
 * ça anime clair », « Essaie b » ; d'office depuis le 23 : « Lisse d'office, tout au complet »). Un dessin animé aux contours d'encre, à la place des planches en pixels, quand le réglage
 * « Dessin des joueurs » est à Lisse. Chargé seulement là ; rien que de l'image : il lit ce que le moteur écrit déjà
 * (`foulee`, `charge`, `auSol`, `anim`…) et n'y touche jamais. Les gardiens et l'arbitre ont leurs planches et leur palette à eux.
 *
 * Les planches (data/glace-lisse.bin, écrites par scripts/sprites/lisse/rendu.mjs) ne portent que des numéros, une matière et un ton, un
 * octet par pixel : un seul fichier pour tous les clubs et tous les visages, teint ici. Le corps se garde par club, sa tête à part, par allure
 * (JP, 25 déc. 2026 : *que les sprites aient plus l'air de vraies personnes*). Tout y est dessiné droitier, en huit vues (seize pour ce qui patine) ; un gaucher est
 * le miroir de la vue d'en face. Le bâton n'y est pas dans la plupart des gestes : on le trace des gants à la lame DU MOTEUR.
 */
import { imageDePlus } from './glace-gestes.js';
import { LUMIERE } from './glace-lumiere.js';
/* Les matières ; un pixel vaut `matière × 8 + ton`. Les `DE_LA_TETE` premières changent d'un joueur à l'autre, ou partent avec le casque. */
export const MATIERES = ['rien', 'peau', 'peauV', 'oreille', 'oeil', 'blancOeil', 'sourcil', 'levre', 'bouche', 'cheveux', 'nuque', 'meche', 'barbe', 'sangle', 'reflet', 'bord', 'casque', 'event', 'chandail', 'epaule', 'blanc', 'lisere', 'ecusson', 'dos', 'bas', 'pantalon', 'gant', 'botte', 'porte', 'manche', 'ruban', 'cuir'];
export const DE_LA_TETE = 18;
export const INDICES = { traine: [1, 2], efface: 7, numero: 256 };   // la traînée d'une lame ; un pixel du casque que la tête nue découvre ; les huit tons du numéro
export const VUES16 = ['E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO', 'N', 'NNE', 'NE', 'ENE'];   // ce qui patine en a seize : un virage saute de 22°, plus de 45
export const VUES = ['E', 'SE', 'S', 'SO', 'O', 'NO', 'N', 'NE'];   // dans l'ordre des directions de l'écran (0 = la droite, puis horaire)
const CASE = 320, APPUI = [160, 200], PAR_METRE = 3.9;   // la case d'une planche, les patins dedans, sa taille en m de glace
const ENCRE = '#161222', BATON = { cerne: '#5b3a34', manche: '#cf9a55', lame: '#2b2e3c' };
const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const vers = (c, cible, k) => c.map((v, i) => v + (cible[i] - v) * k);
const lum = ([r, v, b]) => (0.3 * r + 0.59 * v + 0.11 * b) / 255;
/*
 * Une couleur en huit tons : 0 le contour, 1 à 4 l'ombre qui tourne au bleu nuit, 5 la couleur, 6 et 7 la lumière ; un blanc s'ombre plus
 * pâle. Un chandail presque noir monte : ses plis et ses bras s'y perdaient.
 */
const rampe = (h, { nuit = [18, 16, 46], jour = [255, 252, 240], fort = 1 } = {}) => {
  let c = rvb(h), l = lum(c); if (l < 0.16) { c = vers(c, [96, 106, 140], 0.22); l = lum(c); }
  const pale = l > 0.75, ombre = pale ? [92, 108, 150] : vers(nuit, c, 0.12);
  return (pale ? [0.8, 0.72, 0.56, 0.4, 0.25, 0.12, 0.02, -0.6] : [0.72, 0.64, 0.5, 0.35, 0.18, 0.02, -0.08, -0.18]).map(k => (k >= 0 ? vers(c, ombre, k * fort) : vers(c, jour, -k * (l < 0.3 ? 1.2 : 1))));
};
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
const LU = 4.5, clarte = c => c.reduce((a, v, i) => a + [0.2126, 0.7152, 0.0722][i] * ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), 0);
export const contraste = (a, b) => { const [x, y] = [clarte(a), clarte(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };   // 1 pareil, 21 noir contre blanc
const CULOTTE_VIVE = new Set(['NYR', 'COL']);   // leur culotte est de la seconde couleur, même plus pâle que le chandail
export function tenueLisse(club) {
  if(club.uniforme) {
    const {fond,bande,filet,epaule,numero,pantalon,casque,gant}=club.uniforme;
    const lisible=contraste(rampe(numero)[5],rampe(fond)[5])>=LU;
    return {numero:lisible ? numero : lum(rvb(fond))>.55 ? NUIT : BLANC,
      dos:fond,chandail:fond,bas:fond,blanc:bande,lisere:filet,epaule,ecusson:bande,pantalon,casque,gant};
  }
  const enBlanc = !!club.club, une = club.club || club.bg, dite = club.seconde || club.epaule, deux = dite && loin(une, dite) > 0.22 ? dite : lum(rvb(une)) > 0.6 ? NUIT : BLANC;
  const sombre = lum(rvb(deux)) < 0.2, culotte = sombre || CULOTTE_VIVE.has(club.code) ? deux : club.pantalon;
  const bande = enBlanc ? une : deux, fond = enBlanc ? club.bg : une;
  const filet = [enBlanc ? deux : BLANC, BLANC].find(c => loin(c, bande) > 0.36 && loin(c, fond) > 0.15) || une;
  /* Le numéro : la deuxième couleur du club si elle se lit sur le chandail (le contraste des textes, `LU` pour un), sinon ce qui s'y lit le mieux. */
  const sur = c => contraste(rampe(c)[5], rampe(fond)[5]), numero = [bande, filet, deux].find(c => sur(c) >= LU) || [BLANC, NUIT].sort((a, b) => sur(b) - sur(a))[0];
  return { numero, dos: fond, chandail: fond, bas: fond, blanc: bande, lisere: filet, epaule: !enBlanc && !sombre && loin(deux, BLANC) > 0.36 ? bande : fond, ecusson: bande, pantalon: culotte, casque: sombre ? deux : une, gant: sombre || CULOTTE_VIVE.has(club.code) ? deux : club.pantalon };
}
/*
 * L'ALLURE D'UN JOUEUR (js/sur-glace.js la pose, d'après son portrait et sa saison) : `peau` 0 (pâle) à 5 (foncée), `cheveux` 0 noir, 1 brun,
 * 2 châtain, 3 blond, 4 roux, `longs`, `barbe` 0 rasé, 1 de quelques jours, 2 pleine, `visiere`, `casque` (faux : tête nue). Rien de connu : la neutre.
 */
const NEUTRE = { peau: 1, cheveux: 1, longs: false, barbe: 0, visiere: false, casque: true };
const PEAUX = ['#f6cfae', '#eab88f', '#d39a6c', '#b27a4d', '#86552f', '#5b3821'], CHEVEUX = ['#231c1c', '#4d3322', '#7a5230', '#c59a55', '#a34c20'];
const allureDe = a => { const q = { ...NEUTRE, ...a }; return { ...q, peau: PEAUX[q.peau] ? q.peau : NEUTRE.peau, cheveux: CHEVEUX[q.cheveux] ? q.cheveux : NEUTRE.cheveux }; };
/* La palette d'un club et d'un joueur : quatre octets par numéro. `club` : { bg, epaule, casque, pantalon, seconde, club, code }, en hexadécimal. */
export const paletteLisse = (club, allure) => paletteDe(tenueLisse(club), allure);
/* Le gardien (scripts/sprites/lisse/officiels.mjs) : les jambières, le masque et les gants de cuir blanc, bordés d'une couleur du club. */
const CUIR = '#f1ece0';
export function paletteDuGardien(club, allure) {
  const t = tenueLisse(club), vif = [t.blanc, t.chandail, t.pantalon].find(c => loin(c, CUIR) > 0.3) || NUIT;
  return paletteDe({ ...t, blanc: vif }, allure);
}
/* L'arbitre : le blanc et le noir, le brassard orange, les mains nues. */
const RAYE = { numero: '#1d1f2b', dos: '#f4f3ef', chandail: '#f4f3ef', blanc: '#1d1f2b', epaule: '#1d1f2b', lisere: '#ee7a1d', pantalon: '#20222e', bas: '#20222e', casque: '#20222e', ecusson: '#1d1f2b', gant: '#20222e' };
export const PALETTE_ARBITRE = paletteDe(RAYE);
const PALETTE_JUGE = paletteDe({ ...RAYE, lisere: '#f4f3ef' });   // le juge de lignes : pas de brassard orange
function paletteDe(eq, allure) {
  const q = allureDe(allure), p = new Uint8ClampedArray((MATIERES.length + 1) * 32), met = (i, c, a = 255) => p.set([...c, a], i * 4), melange = (a, b, k) => a.map((c, i) => vers(c, b[i], k)), plat = c => Array(8).fill(c);
  const chair = { fort: 0.92, nuit: lum(rvb(PEAUX[q.peau])) < 0.45 ? [28, 12, 22] : [104, 38, 40], jour: [255, 236, 214] }, peau = rampe(PEAUX[q.peau], chair), poil = rampe(CHEVEUX[q.cheveux], { nuit: [14, 8, 16], jour: [255, 226, 180] });
  const vitre = c => (q.visiere ? c.map(x => vers(x, [176, 208, 226], 0.1)) : c), casque = rampe(eq.casque);
  const M = {
    peau, peauV: vitre(peau), oreille: melange(peau, rampe('#b8503c', chair), 0.12), oeil: vitre(plat([34, 24, 28])), blancOeil: vitre(plat(vers([239, 230, 222], rvb(PEAUX[q.peau]), 0.35))), sourcil: vitre(melange(poil, peau, 0.12)),
    levre: melange(peau, rampe('#a8433f', chair), 0.38), bouche: plat(vers(peau[0], [60, 16, 20], 0.5)), cheveux: poil, nuque: q.longs ? poil : melange(peau, poil, 0.12), meche: q.longs ? poil : rampe(eq.epaule), barbe: melange(peau, poil, [0, 0.42, 0.92][q.barbe] || 0),
    sangle: q.casque ? rampe('#20222e') : peau, casque: q.casque ? casque : poil, event: (q.casque ? casque : poil).map(c => vers(c, [10, 10, 30], 0.5)),   // les évents : l'ombre du casque
    reflet: q.visiere ? peau.map(c => vers(c, [240, 250, 255], 0.5)) : peau, bord: q.visiere ? peau.map(c => vers(c, [120, 150, 176], 0.6)) : peau,
    botte: rampe('#23263a'), porte: rampe('#e6eaf2'), manche: rampe(BATON.manche, { nuit: [70, 30, 20] }), ruban: rampe('#23252f'), cuir: rampe(CUIR),
  };
  MATIERES.forEach((m, i) => { if (i) (M[m] || rampe(eq[m])).forEach((c, k) => met(i * 8 + k, c)); });
  rampe(eq.numero).forEach((c, k) => met(INDICES.numero + k, c));
  met(INDICES.traine[0], [150, 182, 220], 130); met(INDICES.traine[1], [200, 220, 244], 190);
  return p;
}

/* Le fichier des planches : { nom-vue : [plages, x, y, largeur, hauteur, les gants (quatre nombres, le bâton libre) ou 0, la place du numéro (six, le dos se
   voit) ou 0, la tête nue ([plages, x, y, largeur, hauteur]) ou 0, 1 si la tête ou le dos passe derrière le bâton] }, puis bout à bout les valeurs, les longueurs, les bits de ce qui passe devant le
   bâton, et les plages des têtes nues. Une image reste en plages, cinq fois plus petite en mémoire : elle ne se déplie qu'en la teignant. */
export async function lirePlanches(reponse) {
  const o = new Uint8Array(await new Response(reponse.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  let ou = 4 + new DataView(o.buffer).getUint32(0, true);
  const dites = Object.entries(JSON.parse(new TextDecoder().decode(o.subarray(4, ou)))), images = new Map(), prendre = n => o.subarray(ou, ou += n);
  for (const [nom, [, x, y, w, h, g, dos, nu, derriere]] of dites) images.set(nom, { x, y, w, h, gants: g ? [[g[0], g[1]], [g[2], g[3]]] : null, dos: dos || null, nu: nu ? { x: nu[1], y: nu[2], w: nu[3], h: nu[4] } : null, derriere: !!derriere });
  for (const k of ['v', 'n']) for (const [nom, t] of dites) images.get(nom)[k] = prendre(t[0]);
  for (const [nom, t] of dites) images.get(nom).avant = t[5] ? prendre(Math.ceil(t[0] / 8)) : null;
  for (const k of ['v', 'n']) for (const [nom, t] of dites) if (t[7]) images.get(nom).nu[k] = prendre(t[7][0]);
  return images;
}
/* Le cadre des pixels de la tête, dans l'image rognée ; cherché une fois. */
function ouEstLaTete({ v, n, w }) {
  let x0 = 1e4, y0 = 1e4, x1 = -1, y1 = -1;
  for (let r = 0, k = 0; r < v.length; k += n[r++]) if (v[r] >= 8 && v[r] < DE_LA_TETE * 8) { const y = (k / w) | 0, fin = k + n[r] - 1, yf = (fin / w) | 0; if (y < y0) y0 = y; if (yf > y1) y1 = yf; x0 = Math.min(x0, yf > y ? 0 : k % w); x1 = Math.max(x1, yf > y ? w - 1 : fin % w); }
  return { x0, y0, x1, y1 };
}
const devantLeBaton = (im, r) => im.avant !== null && (im.avant[r >> 3] >> (r & 7)) & 1;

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
  // LE COUP : frappé ou frappeur, il se lit avant tout le reste, la feinte comprise (31 déc. 2026 : frappé en pleine feinte, il continuait de feinter ; 1er janv. 2027 : il frappait au coup de sifflet et s'étirait)
  const coup = (() => {
    if (!(s.auSol > 0) && a.encaisse && now - a.encaisse < 220 && now >= a.encaisse && !(a.tir >= a.encaisse) && !(a.contact > a.encaisse)) return 'encaisse' + dansLeTemps(TEMPS.encaisse, now - a.encaisse);   // frappé, resté debout ; s'il tire quand même, c'est le tir qu'on voit
    // la rondelle qui part l'emporte sur un contact donné juste avant (23 déc. 2026 : un tir 100 ms après sa mise en échec se dessinait de l'épaule)
    if (!(s.auSol > 0) && a.contact && now - a.contact < 250 && now >= a.contact && !(a.tir && now - a.tir < 40 && now >= a.tir)) return 'epaule' + (2 + dansLeTemps(TEMPS.contact, now - a.contact));   // le coup se lit au vrai contact, tenu
    return null;
  })();
  const nom = (/^(feinte|etire|ajuste|souffle|appel)/.test(geste) && coup) || imageDePlus(pose, false, main < 0) || coup || (() => {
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
      if (!coulee) m.sens = m.veut = m.sensVu = '';   // presque arrêté, le voilà debout : le virage d'avant est oublié (30 déc. 2026 : il s'y recouchait en repartant)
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

// Nouveau emprunte uniquement le mouvement. Il garde ses propres dessins et ses propres appuis.
export function mouvementDeFoulee(s,pose,now,porte) {
  const {nom} = imageLisse(s,pose,now,1,s.lat,porte);
  const u = memo(s).u;
  return { phase:u===null ? null : tour(u-POSE_PASSIVE), courbe:/^(mi[DG]|virage)/.test(nom), depart:nom.startsWith('depart') };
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

/*
 * LE NUMÉRO DU DOS (JP, 25 déc. 2026 : « Oui, tous, avec leur numéro »), écrit au moment du jeu : la planche dit où est le dos et
 * comment il est tourné (`im.dos`, scripts/sprites/lisse/rendu.mjs `placeDuNumero`). Chaque chiffre, quatre cases sur six.
 */
const DOS = MATIERES.indexOf('dos');
const CHIFFRES = ['F9999F', '622227', 'F11F8F', 'F1711F', '999F11', 'F8F11F', 'F8F99F', 'F11222', 'F9F99F', 'F99F1F'].map(c => [...c].map(x => parseInt(x, 16)));
export const numeroDe = s => (Number.isInteger(s.numero) && s.numero >= 1 && s.numero <= 99 ? String(s.numero) : '');   // sans numéro connu, le dos reste nu
/*
 * Les pixels d'une image où l'encre du numéro tombe : `peindre(x, y, part, ton, devant)`. Seulement sur le dos qu'on voit : un bras, un
 * pli de contour passent devant. `miroir` : l'image d'un gaucher se retourne au dessin ; ses chiffres s'écrivent d'avance à l'envers, et s'y lisent à l'endroit.
 */
export function encreDuNumero(im, texte, miroir, peindre) {
  if (!im.dos || !texte) return;
  const [a, b, c, d, e, f] = im.dos, sens = miroir ? -1 : 1, large = texte.length * 5 - 1;
  const C = [...texte].map(c => CHIFFRES[c]), plein = (x, y) => { const v = d * x + e * y + f + 3; if (v < 0 || v >= 6) return 0; const u = sens * (a * x + b * y + c) + large / 2; if (u < 0 || u >= large) return 0; const q = (u / 5) | 0, i = (u - q * 5) | 0; return i < 4 ? C[q][v | 0] >> (3 - i) & 1 : 0; };
  for (let r = 0, k = 0; r < im.v.length; k += im.n[r++]) {
    if (im.v[r] >> 3 !== DOS) continue;
    for (let p = k; p < k + im.n[r]; p++) {
      const x = p % im.w, y = (p / im.w) | 0, part = (plein(x + 0.25, y + 0.25) + plein(x + 0.75, y + 0.25) + plein(x + 0.25, y + 0.75) + plein(x + 0.75, y + 0.75)) / 4;
      if (part) peindre(x, y, part, im.v[r] & 7, im.avant ? devantLeBaton(im, r) : 0);
    }
  }
}

/* La tête d'une image, découpée une fois pour tous ceux qui la portent. Autour, `marge` points du corps : sans ce liséré, une couture claire se voyait. */
function decoupeDeLaTete(im, nu, marge) {
  const W = im.w, V = im.v, N = im.n; let { x0, y0, x1, y1 } = ouEstLaTete(im);
  if (nu) { const a = nu.x - im.x, b = nu.y - im.y; x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, a + nu.w - 1); y1 = Math.max(y1, b + nu.h - 1); }
  if (x1 < 0) return { L: 0, marge };
  x0 -= marge; y0 -= marge; x1 += marge; y1 += marge;
  const L = x1 - x0 + 1, H = y1 - y0 + 1, tout = new Uint8Array(L * H), garde = new Uint8Array(L * H), px = new Uint8Array(L * H), avant = new Uint8Array(L * H); let devant = null;
  for (let r = 0, k = 0; r < V.length && k <= y1 * W + x1; k += N[r++]) {
    const v = V[r]; if (!v || k + N[r] <= y0 * W) continue;
    const lui = v >= 8 && v < DE_LA_TETE * 8, av = lui && devantLeBaton(im, r); if (av) devant = avant;
    for (let p = k, fin = k + N[r]; p < fin;) { const y = (p / W) | 0, bout = Math.min(fin, (y + 1) * W), a = Math.max(p - y * W, x0), b = Math.min(bout - y * W - 1, x1); if (y >= y0 && y <= y1) for (let o = (y - y0) * L - x0 + a, z = o + b - a; o <= z; o++) { tout[o] = v; garde[o] = +lui; avant[o] = +!!av; } p = bout; }
  }
  if (nu) for (let r = 0, k = 0; r < nu.v.length; k += nu.n[r++]) if (nu.v[r]) for (let p = k; p < k + nu.n[r]; p++) { const o = (((p / nu.w) | 0) + nu.y - im.y - y0) * L + p % nu.w + nu.x - im.x - x0; tout[o] = nu.v[r] === INDICES.efface ? 0 : nu.v[r]; garde[o] = 1; }
  for (let o = marge * L; o < px.length - marge * L; o++) if (garde[o]) {   // le cadre laisse `marge` points autour de la tête
    px[o] = tout[o];
    if (!garde[o - 1] || !garde[o + 1] || !garde[o - L] || !garde[o + L]) for (let j = o - marge * L; j <= o + marge * L; j += L) for (let e = j - marge; e <= j + marge; e++) px[e] = tout[e];
  }
  return { L, H, x: x0, y: y0, px, devant, marge };
}

/* ---------- le dessin ---------- */
/* Plus trapus (JP, 25 déc. 2026 : *Joueurs moins sur le long*, puis *selon l'angle, sont pas le même trapu*) : la planche a les corps épais (`CARRURE`, scripts/sprites/lisse/humain.mjs), le jeu les pose un peu plus petits. Jamais un étirement : il s'épaississait debout et s'allongeait penché. Le gardien non, sa largeur est celle qu'il couvre. */
const TRAPU = 0.93;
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
// Le 24 déc. 2026, les gardiens, l'arbitre et le maniement en ajoutent 30 : 135 Mo préparés au plus (`PREPARE`), 150 en tout, les têtes à part.
const MEMOIRE = 150e6, PREPARE = 0.9, SIENS = 60e6;   // `SIENS` : les octets des têtes et des numéros
const DAVANCE = [/^g(Garde|Pas|Papillon|Mitaine|Bouclier|Releve|Glisse|Poteau)/, /^a(File|Debout)/, /^foulee/, /^depart/, /^mi/, /^virage/, /^frein/, /^glisse/, /^repos/, /^porte/, /^manie/, /^passe/, /^recoit/];   // ce qui se prépare d'avance, le plus vu d'abord : tout n'entre pas dans `MEMOIRE`
function peintreLisse(images, pleineCharge) {
  let palettes = {}, clubs = {}, teintes = new Map(), pese = 0, taille = 0, file = [], attente = 0, siens = new Map(), peseSiens = 0, prets = {};
  const suites = ['foulee', 'depart', 'repos', 'glisse', 'mi', 'virage', 'frein'].flatMap(g => [...images.keys()].filter(k => k.startsWith(g) && /\D0-/.test(k)));   // le premier temps : `sien` peint les autres avec
  const visages = new Map();   // la palette de chaque allure, par club
  const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  let somme = new Float32Array(0);
  /*
   * Une image teinte, à sa taille : chaque plage verse sa couleur dans les points qu'elle couvre, au prorata. Pas de brouillon à
   * pleine taille réduit par le navigateur : sur un téléphone lent, chaque image neuve coûtait cinq fois plus.
   */
  function couche(im, P, n, devant) {
    const W = im.w, bon = r => { const v = im.v[r]; return v && (v < 8 || v >= DE_LA_TETE * 8) && (!devant || devantLeBaton(im, r)); };   // la tête se pose à part (`sien`)
    let x0 = W, x1 = -1, y0 = im.h, y1 = -1;   // le cadre de ce qu'on peint : les gants devant le bâton n'en sont qu'un coin
    for (let r = 0, k = 0; r < im.v.length; r++) {
      const fin = k + im.n[r];
      if (bon(r)) {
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
      if (bon(r)) {
        const p = im.v[r] * 4, a = P[p + 3] / 255, R = P[p] * a, V = P[p + 1] * a, B = P[p + 2] * a;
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
    return { d, L: w, H: h, x: im.x + x0 - 1, y: im.y + y0 - 1, w: w * CASE / taille, h: h * CASE / taille };
  }
  /*
   * CE QUI EST À LUI dans une image : son numéro et sa tête, posés sur le corps du club, qui n'en a pas ; [ce qu'on voit, ce qui passe devant le
   * bâton]. La tête sert à tous ceux du club qui ont la même, le numéro aux seules vues de dos. Tous les temps du geste d'un coup, l'un sous l'autre
   * dans la même toile : le jeu demande les suivants aussitôt, et c'est la toile qui coûte en plein match, pas les points.
   */
  function sien(eq, nom, allure, no, miroir) {
    const q = allureDe(allure), qui = `${eq} ${q.peau}${q.cheveux}${+!!q.longs}${q.barbe}${+!!q.visiere}${+!!q.casque}`, [, geste, k, vue] = /^(\D+)(\d+)-(\w+)$/.exec(nom), suite = geste + '-' + vue;
    let P = visages.get(qui); if (!P) visages.set(qui, P = new Uint32Array((OFFICIEL.has(eq) ? palettes[eq] : eq[0] === 'g' ? paletteDuGardien(clubs[eq.slice(1)], q) : paletteLisse(clubs[eq], q)).buffer));
    const tete = tousSesTemps(qui + suite, geste, vue, im => tetePeinte(im, P, !q.casque && im.nu))[k], dos = no && images.get(nom).dos && tousSesTemps(`${eq} ${no}${miroir ? '<' : ' '}${suite}`, geste, vue, im => numeroPeint(im, P, no, miroir))[k];
    return dos ? [[dos[0], tete[0]], [dos[1], tete[1]]] : [[tete[0]], [tete[1]]];
  }
  function tousSesTemps(cle, geste, vue, peindre) {
    let t = siens.get(cle); if (t) { siens.delete(cle); siens.set(cle, t); return t; }
    const cases = []; let L = 1, H = 0;
    t = [];
    for (let i = 0, im; (im = images.get(`${geste}${i}-${vue}`)); i++) {
      const d = peindre(im); if (!d) { t.push([null, null]); continue; }
      const poser = D => { const e = { D, w: d.L, h: d.H, L: d.L, H: d.H, x: im.x + d.x, y: im.y + d.y, sy: H, c: null }; cases.push(e); H += d.H + 1; L = Math.max(L, d.L); return e; }, tout = poser(d.D);   // un point vide entre deux : le lissage n'y mord pas
      t.push([tout, !d.devant ? null : im.derriere ? poser(d.D.map((c, o) => (d.devant[o] ? c : 0))) : tout]);   // rien de lui n'est derrière le bâton : la même, reposée par-dessus
    }
    if (H) { const c = toile(L, H), d = new ImageData(L, H), D = new Uint32Array(d.data.buffer); for (const e of cases) { for (let y = 0; y < e.h; y++) D.set(e.D.subarray(y * e.w, (y + 1) * e.w), (e.sy + y) * L); e.c = c; e.D = null; } c.getContext('2d').putImageData(d, 0, 0); }
    siens.set(cle, t); peseSiens += t.poids = L * H * 4;
    for (const [vieille, x] of siens) { if (peseSiens <= SIENS) break; peseSiens -= x.poids; siens.delete(vieille); }
    return t;
  }
  const tetePeinte = (im, P, nu) => { const marge = Math.ceil(1.5 * CASE / taille), c = nu ? 'teteNue' : 'tete', t = im[c]?.marge === marge ? im[c] : im[c] = decoupeDeLaTete(im, nu, marge); if (!t.L) return null; const D = new Uint32Array(t.px.length); for (let o = 0; o < D.length; o++) D[o] = P[t.px[o]]; return { ...t, D }; };
  function numeroPeint(im, P, no, miroir) {
    const E = []; let x0 = im.w, y0 = im.h, x1 = -1, y1 = -1; encreDuNumero(im, no, miroir, (x, y, ...e) => { E.push(x, y, ...e); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; });
    if (x1 < 0) return null;
    const L = x1 - x0 + 1, H = y1 - y0 + 1, D = new Uint32Array(L * H), C = new Uint8Array(D.buffer), Q = new Uint8Array(P.buffer), avant = new Uint8Array(L * H); let devant = null;
    for (let e = 0; e < E.length; e += 5) { const o = (E[e + 1] - y0) * L + E[e] - x0, part = E[e + 2], a = (DOS * 8 + E[e + 3]) * 4, b = (INDICES.numero + E[e + 3]) * 4; for (let i = 0; i < 3; i++) C[o * 4 + i] = Q[a + i] + (Q[b + i] - Q[a + i]) * part; C[o * 4 + 3] = 255; if (E[e + 4]) { avant[o] = 1; devant = avant; } }
    return { D, L, H, x: x0, y: y0, devant };
  }
  /* Une image teinte, son point `de` posé à l'origine ; `f` : px CSS par point de planche. */
  const poserImage = (cx, q, de, f) => cx.drawImage(q.c, 0, q.sy, q.L, q.H, (q.x - de[0]) * f, (q.y - de[1]) * f, q.w * f, q.h * f);
  function teinte(eq, nom) {
    const cle = eq + nom; let t = teintes.get(cle);
    if (!t) {
      const im = images.get(nom), corps = couche(im, palettes[eq], taille, false), devant = im.gants && couche(im, palettes[eq], taille, true), deux = [corps, devant].filter(Boolean);
      // les gants sous le corps, dans la même toile : c'est la toile neuve qui coûte en plein jeu (un point vide entre les deux, le lissage n'y mord pas)
      const L = Math.max(1, ...deux.map(q => q.L)), H = deux.reduce((h, q) => h + q.H + 1, 0) || 1, c = toile(L, H), g = c.getContext('2d'); let sy = 0;
      for (const q of deux) { g.putImageData(q.d, 0, sy); Object.assign(q, { c, sy, d: null }); sy += q.H + 1; }
      pese += (t = { corps, devant, poids: L * H * 4 }).poids;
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
    n = Math.min(Math.round(n * TRAPU), CASE);   // à la taille où un patineur se pose ; jamais plus fin que les planches
    if (Math.abs(n / taille - 1) < 0.08) return;   // la caméra bouge d'un rien : la même image, à peine étirée
    taille = n; teintes = new Map(); siens = new Map(); prets = {}; pese = peseSiens = 0;
    if (typeof requestIdleCallback !== 'function') return;
    file = DAVANCE.flatMap(g => [...images.keys()].filter(k => g.test(k))).flatMap(k => Object.keys(palettes).filter(eq => (/^g[A-Z]/.test(k) ? eq[0] === 'g' : /^a[A-Z]/.test(k) ? OFFICIEL.has(eq) : eq[0] !== 'g' && !OFFICIEL.has(eq))).map(eq => [eq, k])).reverse();   // `chauffer` prend par la fin
    if (!attente) attente = requestIdleCallback(chauffer);
  }
  return {
    fermer() { file = []; },   // remplacé : il n'a plus rien à préparer
    habiller(couleurs) { clubs = couleurs; visages.clear(); palettes = { arbitre: PALETTE_ARBITRE, juge: PALETTE_JUGE, ...Object.fromEntries(Object.entries(couleurs).flatMap(([eq, c]) => [[eq, paletteLisse(c)], ['g' + eq, paletteDuGardien(c)]])) }; taille = 0; },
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
    /* La tête et le numéro de ceux qui sont sur la glace, d'avance eux aussi, pendant `ms` : au premier élan, dix d'un coup coûtaient une image. */
    avancerLesTetes(ms, joueurs) {
      const fin = performance.now() + ms, eux = joueurs.map(s => [s, numeroDe(s), ((s.p && s.p.main) || s.cote || -1) < 0]), qui = eux.map(([s, no]) => s.equipe + no + s.nom).join(); if (!taille) return;
      if (prets.qui !== qui) prets = { qui, n: 0 };   // la même suite pour tous avant la suivante : chacun a sa foulée d'abord
      for (; prets.n < suites.length * eux.length; prets.n++) { if (performance.now() > fin || peseSiens > SIENS * PREPARE) return; const [s, no, miroir] = eux[prets.n % eux.length]; sien(s.equipe, suites[(prets.n / eux.length) | 0], s.allure, no, miroir); }
    },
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
      const vue = nom + '-' + VUES[o.miroir ? (12 - dir) % 8 : dir], { corps } = teinte(eq, vue), [lui] = sien(eq, vue, qui.allure, numeroDe(qui), o.miroir), f = PAR_METRE * o.k / CASE;
      cx.save();
      cx.fillStyle = 'rgba(8,20,48,.22)'; cx.beginPath(); cx.ellipse(o.p.x, o.p.y, (OFFICIEL.has(eq) ? 40 : 64) * f, (OFFICIEL.has(eq) ? 12 : 18) * f, 0, 0, 2 * Math.PI); cx.fill();
      cx.imageSmoothingEnabled = true; cx.translate(o.p.x, o.p.y); if (o.miroir) cx.scale(-1, 1); if (OFFICIEL.has(eq)) cx.scale(TRAPU, TRAPU);
      for (const q of [corps, ...lui]) if (q) poserImage(cx, q, APPUI, f);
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
      const p = o.ecran(s.x, s.y); if (o.cadre && (p.x < -3 * o.k || p.y < -3 * o.k || p.x > o.cadre.w + 3 * o.k || p.y > o.cadre.h + 3 * o.k)) return;   // hors de l'écran : rien à teindre
      const nom = image.nom + '-' + vue, im = images.get(nom), t = teinte(s.equipe, nom);
      // `o.sx`, `o.sy` : la carrure et la hauteur du joueur (js/sur-glace.js `GABARIT`), étirées au dessin autour des patins : rien ne se recuit
      const sx = (o.sx || 1) * TRAPU, sy = (o.sy || 1) * TRAPU;
      const f = PAR_METRE * o.k / CASE, sens = miroir ? -1 : 1, X = x => p.x + sens * (x - APPUI[0]) * f * sx, Y = y => p.y + (y - APPUI[1]) * f * sy;
      const couche = /^(couche|tombe4)/.test(image.nom);
      const [lui, luiDevant] = sien(s.equipe, nom, s.allure, numeroDe(s), miroir);
      cx.save();
      cx.fillStyle = 'rgba(8,20,48,.22)';
      cx.beginPath(); cx.ellipse(p.x, p.y, (couche ? 62 : 44) * f * sx, (couche ? 26 : 13) * f, 0, 0, 2 * Math.PI); cx.fill();
      cx.imageSmoothingEnabled = true;
      if (o.reflet && !couche) {   // son reflet dans la glace, sous ses patins (js/glace-lumiere.js)
        cx.save(); cx.globalAlpha = LUMIERE.reflet; cx.translate(p.x, p.y); cx.scale(sens * sx, -sy * LUMIERE.refletHaut); for (const q of [t.corps, lui[lui.length - 1]]) if (q) poserImage(cx, q, APPUI, f);   // sans le numéro : pâle et à l'envers, il ne s'y lit pas
        cx.restore();
      }
      const poser = q => { cx.save(); cx.translate(p.x, p.y); cx.scale(sens * sx, sy); poserImage(cx, q, APPUI, f); cx.restore(); };
      for (const q of [t.corps, ...lui]) if (q) poser(q);
      if (im.gants) {
        // LE BÂTON : du gant du haut à celui du bas, puis jusqu'au talon ; la lame autour du point où le moteur tient la rondelle
        const [haut, bas] = im.gants.map(([x, y]) => ({ x: X(x), y: Y(y) }));
        const a = Math.atan2(o.lame.y - s.y, o.lame.x - s.x) - image.main * 0.5, dx = Math.cos(a), dy = Math.sin(a);
        const talon = o.ecran(o.lame.x - dx * 0.14, o.lame.y - dy * 0.14), bout = o.ecran(o.lame.x + dx * 0.14, o.lame.y + dy * 0.14);
        const trait = (l, c, ...pts) => { cx.strokeStyle = c; cx.lineWidth = l * f; cx.beginPath(); pts.forEach((q, i) => (i ? cx.lineTo(q.x, q.y) : cx.moveTo(q.x, q.y))); cx.stroke(); };
        cx.lineCap = cx.lineJoin = 'round';
        trait(5.2, BATON.cerne, haut, bas, talon); trait(7.4, ENCRE, talon, bout);   // un pixel de contour, comme celui des planches
        trait(3.2, BATON.manche, haut, bas, talon); trait(5.4, BATON.lame, talon, bout);
        if (t.devant) poser(t.devant);
        const sommet = Math.min(haut.y, bas.y, talon.y) - 4 * f; for (const q of luiDevant) if (q && Y(q.y + q.h) > sommet) poser(q);   // le bâton passe plus bas : rien à reposer dessus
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
    buste(cx, eq, versLaGauche, p, k, dpr, allure) {
      preparer(Math.round(PAR_METRE * k * dpr));
      const nom = 'repos0-' + (versLaGauche ? 'O' : 'E'), im = images.get(nom), f = PAR_METRE * k / CASE, haut = 0.56 * im.h * f;
      cx.save(); cx.imageSmoothingEnabled = true; cx.translate(p.x - im.w * f / 2, p.y - haut); cx.beginPath(); cx.rect(-9, -9, im.w * f + 18, haut + 9); cx.clip();
      for (const q of [teinte(eq, nom).corps, ...sien(eq, nom, allure, '')[0]]) if (q) poserImage(cx, q, [im.x, im.y], f);
      cx.restore();
    },
  };
}
